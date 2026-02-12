import { type Kysely, sql } from "kysely";
import type { Database } from "../../db/types.js";
import { AppError } from "../../shared/errors.js";
import { parsePagination, buildPaginationMeta, type PaginationMeta } from "../../shared/pagination.js";
import type { CreateLearningInput, ListLearningsQuery } from "./learnings.schema.js";

export interface LearningRow {
  id: string;
  user_id: string;
  project_id: string | null;
  content: string;
  tags: string[];
  source: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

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

  async list(filters: ListLearningsQuery, userId: string): Promise<{ data: LearningRow[]; meta: PaginationMeta }> {
    const { offset, limit, page, perPage } = parsePagination(filters);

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

    if (filters.search) {
      const search = `%${filters.search}%`;
      query = query.where("content", "ilike", search);
      countQuery = countQuery.where("content", "ilike", search);
    }

    const countResult = await countQuery.executeTakeFirstOrThrow();
    const data = await query
      .orderBy("created_at", "desc")
      .offset(offset)
      .limit(limit)
      .execute();

    return {
      data: data as unknown as LearningRow[],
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
