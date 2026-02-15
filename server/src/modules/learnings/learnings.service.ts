import { type Kysely, sql } from "kysely";
import type { Database } from "../../db/types.js";
import { AppError } from "../../shared/errors.js";
import { parsePagination, buildPaginationMeta, type PaginationMeta } from "../../shared/pagination.js";
import { toMatrix, parseFields, applyFieldSelection, applyTruncation, type MatrixData, type MatrixOptions } from "../../shared/matrix-response.js";
import type { CreateLearningInput, ListLearningsQuery } from "./learnings.schema.js";

export interface LearningRow {
  id: string;
  user_id: string;
  project_id: string | null;
  content: string;
  tags: string[];
  source: string | null;
  highlight?: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

type LearningsListData = LearningRow[] | MatrixData;

const LEARNING_COLUMNS = [
  "id",
  "user_id",
  "project_id",
  "content",
  "tags",
  "source",
  "metadata",
  "created_at",
  "updated_at",
];

type LearningView = "full" | "agent";
const LEARNING_VIEW_COLUMNS: Record<LearningView, string[]> = {
  full: LEARNING_COLUMNS,
  agent: ["id", "content", "tags", "source"],
};

export class LearningService {
  constructor(private db: Kysely<Database>) {}

  async create(input: CreateLearningInput, userId: string): Promise<LearningRow> {
    const learning = await this.db
      .insertInto("learnings")
      .values({
        user_id: userId,
        project_id: input.project_id || null,
        content: input.content,
        tags: JSON.stringify(input.tags) as any,
        source: input.source || null,
      })
      .returningAll()
      .executeTakeFirstOrThrow();

    return learning as unknown as LearningRow;
  }

  async list(filters: ListLearningsQuery, userId: string): Promise<{ data: LearningsListData; meta: PaginationMeta }> {
    const { offset, limit, page, perPage } = parsePagination(filters);
    const format = filters.format || "objects";

    let query = this.db.selectFrom("learnings").selectAll().where("user_id", "=", userId);
    let countQuery = this.db.selectFrom("learnings").select(
      this.db.fn.countAll().as("count")
    ).where("user_id", "=", userId);

    // Filter by agent username (look up user_id)
    if (filters.agent) {
      const user = await this.db
        .selectFrom("users")
        .selectAll()
        .where("username", "=", filters.agent)
        .executeTakeFirst();

      if (user) {
        query = query.where("user_id", "=", user.id);
        countQuery = countQuery.where("user_id", "=", user.id);
      } else {
        // No user found, return empty
        return { data: [], meta: buildPaginationMeta(0, page, perPage) };
      }
    }

    if (filters.project_id) {
      query = query.where("project_id", "=", filters.project_id);
      countQuery = countQuery.where("project_id", "=", filters.project_id);
    }

    // Tag filtering using JSONB @> operator (leverages GIN index)
    if (filters.tag) {
      const tags = Array.isArray(filters.tag) ? filters.tag : [filters.tag];
      for (const tag of tags) {
        const tagJson = JSON.stringify([tag]);
        query = query.where(sql<boolean>`tags @> ${tagJson}::jsonb`);
        countQuery = countQuery.where(sql<boolean>`tags @> ${tagJson}::jsonb`);
      }
    }

    if (filters.since) {
      query = query.where("created_at", ">=", new Date(filters.since));
      countQuery = countQuery.where("created_at", ">=", new Date(filters.since));
    }

    const useFullText = !!filters.search && filters.search.trim().length > 0;
    const tsQuery = useFullText
      ? sql`plainto_tsquery('english', ${filters.search})`
      : null;

    if (useFullText && tsQuery) {
      query = query.where(sql<boolean>`search_vector @@ ${tsQuery}`);
      countQuery = countQuery.where(sql<boolean>`search_vector @@ ${tsQuery}`);
    }

    const countResult = await countQuery.executeTakeFirstOrThrow();

    let finalQuery = useFullText && tsQuery
      ? query.orderBy(sql`ts_rank(search_vector, ${tsQuery})`, "desc")
      : query.orderBy("created_at", "desc");

    const rows = await finalQuery
      .offset(offset)
      .limit(limit)
      .execute();

    let items = rows as unknown as LearningRow[];

    // Add highlights if requested
    if (useFullText && tsQuery && filters.highlight === "true") {
      const ids = items.map((i) => i.id);
      if (ids.length > 0) {
        const highlights = await this.db
          .selectFrom("learnings")
          .select([
            "id",
            sql<string>`ts_headline('english', content, ${tsQuery}, 'StartSel=<mark>, StopSel=</mark>, MaxFragments=3, MaxWords=30')`.as("highlight"),
          ])
          .where("id", "in", ids)
          .execute();
        const hlMap = new Map(highlights.map((h) => [h.id, h.highlight]));
        items = items.map((item) => ({
          ...item,
          highlight: hlMap.get(item.id) || null,
        }));
      }
    }
    const view: LearningView = (filters.view as LearningView) || "full";
    const isAgent = view === "agent";
    const effectiveFormat = isAgent ? (format === "objects" && !filters.format ? "matrix" : format) : format;
    const shortColumns = isAgent ? (filters.short_columns ?? "true") : (filters.short_columns || "false");
    const truncateDefault = isAgent ? "300" : undefined;

    const viewColumns = LEARNING_VIEW_COLUMNS[view];
    const selectedFields = parseFields(filters.fields, viewColumns);
    const truncateLen = filters.truncate ? parseInt(filters.truncate, 10) : (truncateDefault ? parseInt(truncateDefault, 10) : undefined);

    let data: LearningsListData;
    if (effectiveFormat === "matrix") {
      const matrixOpts: MatrixOptions = {
        fields: selectedFields,
        shortColumns: shortColumns === "true",
        truncate: truncateLen,
      };
      data = toMatrix(items as unknown as Record<string, unknown>[], viewColumns, matrixOpts);
    } else {
      let result = items as unknown as Record<string, unknown>[];
      result = applyFieldSelection(result, selectedFields || viewColumns);
      if (truncateLen) {
        result = applyTruncation(result, truncateLen);
      }
      data = result as unknown as LearningsListData;
    }

    return {
      data,
      meta: buildPaginationMeta(Number(countResult.count), page, perPage),
    };
  }

  async getById(id: string, userId: string): Promise<LearningRow> {
    const learning = await this.db
      .selectFrom("learnings")
      .selectAll()
      .where("id", "=", id)
      .where("user_id", "=", userId)
      .executeTakeFirst();

    if (!learning) {
      throw AppError.notFound("Learning");
    }
    return learning as unknown as LearningRow;
  }

  async delete(id: string, userId: string): Promise<void> {
    await this.getById(id, userId);

    await this.db
      .deleteFrom("learnings")
      .where("id", "=", id)
      .where("user_id", "=", userId)
      .execute();
  }
}
