import { type Kysely, sql } from "kysely";
import type { Database } from "../../db/types.js";
import { AppError } from "../../shared/errors.js";
import { parsePagination, buildPaginationMeta, type PaginationMeta } from "../../shared/pagination.js";
import { toMatrix, parseFields, applyFieldSelection, applyTruncation, type MatrixData, type MatrixOptions } from "../../shared/matrix-response.js";
import type { CreateRuleInput, UpdateRuleInput, ListRulesQuery } from "./rules.schema.js";

export interface RuleRow {
  id: string;
  user_id: string;
  project_id: string | null;
  content: string;
  category: string | null;
  severity: string;
  is_active: boolean;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

type RulesListData = RuleRow[] | MatrixData;

const RULE_COLUMNS = [
  "id",
  "user_id",
  "project_id",
  "content",
  "category",
  "severity",
  "is_active",
  "metadata",
  "created_at",
  "updated_at",
];

type RuleView = "full" | "agent";
const RULE_VIEW_COLUMNS: Record<RuleView, string[]> = {
  full: RULE_COLUMNS,
  agent: ["id", "content", "category", "severity", "is_active"],
};

export class RuleService {
  constructor(private db: Kysely<Database>) {}

  async create(input: CreateRuleInput, userId: string): Promise<RuleRow> {
    const rule = await this.db
      .insertInto("rules")
      .values({
        user_id: userId,
        project_id: input.project_id || null,
        content: input.content,
        category: input.category || null,
        severity: input.severity,
      })
      .returningAll()
      .executeTakeFirstOrThrow();

    return rule as unknown as RuleRow;
  }

  async list(filters: ListRulesQuery, userId: string): Promise<{ data: RulesListData; meta: PaginationMeta }> {
    const { offset, limit, page, perPage } = parsePagination(filters);
    const format = filters.format || "objects";

    let query = this.db.selectFrom("rules").selectAll().where("user_id", "=", userId);
    let countQuery = this.db.selectFrom("rules").select(
      this.db.fn.countAll().as("count")
    ).where("user_id", "=", userId);

    if (filters.project_id) {
      query = query.where("project_id", "=", filters.project_id);
      countQuery = countQuery.where("project_id", "=", filters.project_id);
    }

    if (filters.category) {
      query = query.where("category", "=", filters.category);
      countQuery = countQuery.where("category", "=", filters.category);
    }

    if (filters.severity) {
      query = query.where("severity", "=", filters.severity);
      countQuery = countQuery.where("severity", "=", filters.severity);
    }

    if (filters.is_active !== undefined) {
      const isActive = filters.is_active === "true";
      query = query.where("is_active", "=", isActive);
      countQuery = countQuery.where("is_active", "=", isActive);
    }

    const countResult = await countQuery.executeTakeFirstOrThrow();
    const rows = await query
      .orderBy("created_at", "desc")
      .offset(offset)
      .limit(limit)
      .execute();

    const items = rows as unknown as RuleRow[];
    const view: RuleView = (filters.view as RuleView) || "full";
    const isAgent = view === "agent";
    const effectiveFormat = isAgent ? (format === "objects" && !filters.format ? "matrix" : format) : format;
    const shortColumns = isAgent ? (filters.short_columns ?? "true") : (filters.short_columns || "false");
    const truncateDefault = isAgent ? "500" : undefined;

    const viewColumns = RULE_VIEW_COLUMNS[view];
    const selectedFields = parseFields(filters.fields, viewColumns);
    const truncateLen = filters.truncate ? parseInt(filters.truncate, 10) : (truncateDefault ? parseInt(truncateDefault, 10) : undefined);

    let data: RulesListData;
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
      data = result as unknown as RulesListData;
    }

    return {
      data,
      meta: buildPaginationMeta(Number(countResult.count), page, perPage),
    };
  }

  async getById(id: string, userId: string): Promise<RuleRow> {
    const rule = await this.db
      .selectFrom("rules")
      .selectAll()
      .where("id", "=", id)
      .where("user_id", "=", userId)
      .executeTakeFirst();

    if (!rule) {
      throw AppError.notFound("Rule");
    }
    return rule as unknown as RuleRow;
  }

  async update(id: string, input: UpdateRuleInput, userId: string): Promise<RuleRow> {
    const rule = await this.getById(id, userId);

    if (rule.user_id !== userId) {
      throw AppError.forbidden("You can only update rules you created");
    }

    const updateData: Record<string, unknown> = {};
    if (input.content !== undefined) updateData.content = input.content;
    if (input.category !== undefined) updateData.category = input.category;
    if (input.severity !== undefined) updateData.severity = input.severity;
    if (input.is_active !== undefined) updateData.is_active = input.is_active;
    updateData.updated_at = sql`now()`;

    const updated = await this.db
      .updateTable("rules")
      .set(updateData)
      .where("id", "=", id)
      .returningAll()
      .executeTakeFirstOrThrow();

    return updated as unknown as RuleRow;
  }

  async delete(id: string, userId: string): Promise<void> {
    const rule = await this.getById(id, userId);

    if (rule.user_id !== userId) {
      throw AppError.forbidden("You can only delete rules you created");
    }

    await this.db
      .deleteFrom("rules")
      .where("id", "=", id)
      .execute();
  }

  async toggleActive(id: string, userId: string): Promise<RuleRow> {
    const rule = await this.getById(id, userId);

    if (rule.user_id !== userId) {
      throw AppError.forbidden("You can only toggle rules you created");
    }

    const updated = await this.db
      .updateTable("rules")
      .set({
        is_active: !rule.is_active,
        updated_at: sql`now()`,
      })
      .where("id", "=", id)
      .returningAll()
      .executeTakeFirstOrThrow();

    return updated as unknown as RuleRow;
  }
}
