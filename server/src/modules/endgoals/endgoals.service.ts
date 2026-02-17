import { type Kysely, sql } from "kysely";
import type { Database } from "../../db/types.js";
import { AppError } from "../../shared/errors.js";
import { ENDGOAL_STATUSES } from "../../shared/constants.js";
import { parsePagination, buildPaginationMeta, escapeLike, type PaginationMeta } from "../../shared/pagination.js";
import { toMatrix, parseFields, applyFieldSelection, applyTruncation, type MatrixData, type MatrixOptions } from "../../shared/matrix-response.js";
import type { CreateEndgoalInput, ListEndgoalsQuery, UpdateEndgoalInput } from "./endgoals.schema.js";

export interface EndgoalRow {
  id: string;
  project_id: string;
  created_by: string;
  title: string;
  description: string | null;
  status: string;
  acceptance_criteria: string | null;
  verification_notes: string | null;
  metadata: Record<string, unknown>;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
  tasks_total?: number;
  tasks_done?: number;
  tasks_open?: number;
}

type EndgoalsListData = EndgoalRow[] | MatrixData;

const ENDGOAL_COLUMNS = [
  "id",
  "project_id",
  "created_by",
  "title",
  "description",
  "status",
  "acceptance_criteria",
  "verification_notes",
  "metadata",
  "completed_at",
  "created_at",
  "updated_at",
  "tasks_total",
  "tasks_done",
  "tasks_open",
] as const;

type EndgoalView = "full" | "agent";
const ENDGOAL_VIEW_COLUMNS: Record<EndgoalView, string[]> = {
  full: [...ENDGOAL_COLUMNS],
  agent: ["id", "project_id", "title", "status", "tasks_total", "tasks_done", "tasks_open", "updated_at"],
};

export class EndgoalService {
  constructor(private db: Kysely<Database>) {}

  private async verifyProjectOwnership(projectId: string, userId: string): Promise<void> {
    const project = await this.db
      .selectFrom("projects")
      .select(["id", "owner_id"])
      .where("id", "=", projectId)
      .where("is_active", "=", true)
      .executeTakeFirst();

    if (!project) {
      throw AppError.notFound("Project");
    }

    if (project.owner_id !== userId) {
      throw AppError.forbidden("You do not have access to this project");
    }
  }

  private async pauseActiveEndgoal(projectId: string, userId: string, exceptId?: string): Promise<void> {
    let query = this.db
      .updateTable("endgoals")
      .set({
        status: "PAUSED",
        updated_at: sql`now()`,
      })
      .where("project_id", "=", projectId)
      .where("created_by", "=", userId)
      .where("status", "=", "ACTIVE");

    if (exceptId) {
      query = query.where("id", "!=", exceptId);
    }

    await query.execute();
  }

  private async attachTaskProgress(rows: EndgoalRow[]): Promise<EndgoalRow[]> {
    const ids = rows.map((row) => row.id);
    if (ids.length === 0) return rows;

    const aggregates = await this.db
      .selectFrom("tasks")
      .select([
        "endgoal_id",
        sql<number>`count(*)::int`.as("tasks_total"),
        sql<number>`count(*) FILTER (WHERE status = 'DONE')::int`.as("tasks_done"),
      ])
      .where("endgoal_id", "in", ids)
      .groupBy("endgoal_id")
      .execute();

    const map = new Map<string, { tasks_total: number; tasks_done: number }>();
    for (const item of aggregates) {
      if (!item.endgoal_id) continue;
      map.set(item.endgoal_id, {
        tasks_total: Number(item.tasks_total || 0),
        tasks_done: Number(item.tasks_done || 0),
      });
    }

    return rows.map((row) => {
      const stats = map.get(row.id) || { tasks_total: 0, tasks_done: 0 };
      return {
        ...row,
        tasks_total: stats.tasks_total,
        tasks_done: stats.tasks_done,
        tasks_open: Math.max(0, stats.tasks_total - stats.tasks_done),
      };
    });
  }

  async create(input: CreateEndgoalInput, userId: string): Promise<EndgoalRow> {
    await this.verifyProjectOwnership(input.project_id, userId);

    return this.db.transaction().execute(async (trx) => {
      if (input.status === "ACTIVE") {
        await this.pauseActiveEndgoal(input.project_id, userId);
      }

      const created = await trx
        .insertInto("endgoals")
        .values({
          project_id: input.project_id,
          created_by: userId,
          title: input.title,
          description: input.description ?? null,
          status: input.status,
          acceptance_criteria: input.acceptance_criteria ?? null,
          verification_notes: input.verification_notes ?? null,
          metadata: JSON.stringify(input.metadata || {}) as any,
          completed_at: input.status === "DONE" ? sql`now()` : null,
        })
        .returningAll()
        .executeTakeFirstOrThrow();

      return created as unknown as EndgoalRow;
    });
  }

  async list(filters: ListEndgoalsQuery, userId: string): Promise<{ data: EndgoalsListData; meta: PaginationMeta }> {
    const { offset, limit, page, perPage } = parsePagination(filters);

    if (filters.project_id) {
      await this.verifyProjectOwnership(filters.project_id, userId);
    }

    let query = this.db
      .selectFrom("endgoals as e")
      .innerJoin("projects as p", "p.id", "e.project_id")
      .selectAll("e")
      .where("p.owner_id", "=", userId)
      .where("p.is_active", "=", true);

    let countQuery = this.db
      .selectFrom("endgoals as e")
      .innerJoin("projects as p", "p.id", "e.project_id")
      .select(this.db.fn.countAll().as("count"))
      .where("p.owner_id", "=", userId)
      .where("p.is_active", "=", true);

    if (filters.project_id) {
      query = query.where("e.project_id", "=", filters.project_id);
      countQuery = countQuery.where("e.project_id", "=", filters.project_id);
    }

    if (filters.status) {
      const rawStatuses = Array.isArray(filters.status) ? filters.status : [filters.status];
      const statuses = rawStatuses
        .flatMap((value) => value.split(","))
        .map((s) => s.trim())
        .filter((s): s is string => ENDGOAL_STATUSES.includes(s as typeof ENDGOAL_STATUSES[number]));

      if (statuses.length > 0) {
        query = query.where("e.status", "in", statuses);
        countQuery = countQuery.where("e.status", "in", statuses);
      }
    }

    if (filters.search) {
      const search = `%${escapeLike(filters.search)}%`;
      query = query.where((eb) => eb.or([
        eb("e.title", "ilike", search),
        eb("e.description", "ilike", search),
        eb("e.acceptance_criteria", "ilike", search),
        eb("e.verification_notes", "ilike", search),
      ]));

      countQuery = countQuery.where((eb) => eb.or([
        eb("e.title", "ilike", search),
        eb("e.description", "ilike", search),
        eb("e.acceptance_criteria", "ilike", search),
        eb("e.verification_notes", "ilike", search),
      ]));
    }

    const countResult = await countQuery.executeTakeFirstOrThrow();
    const rows = await query
      .orderBy("e.updated_at", "desc")
      .offset(offset)
      .limit(limit)
      .execute();

    const items = await this.attachTaskProgress(rows as unknown as EndgoalRow[]);

    const view: EndgoalView = (filters.view as EndgoalView) || "full";
    const isAgent = view === "agent";
    const format = isAgent ? (filters.format || "matrix") : (filters.format || "objects");
    const shortColumns = isAgent ? (filters.short_columns ?? "true") : (filters.short_columns || "false");
    const truncateDefault = isAgent ? "300" : undefined;

    const viewColumns = ENDGOAL_VIEW_COLUMNS[view];
    const selectedFields = parseFields(filters.fields, viewColumns);
    const truncateLen = filters.truncate ? parseInt(filters.truncate, 10) : (truncateDefault ? parseInt(truncateDefault, 10) : undefined);

    let data: EndgoalsListData;
    if (format === "matrix") {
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
      data = result as unknown as EndgoalsListData;
    }

    return {
      data,
      meta: buildPaginationMeta(Number(countResult.count), page, perPage),
    };
  }

  async getById(id: string, userId: string): Promise<EndgoalRow> {
    const row = await this.db
      .selectFrom("endgoals as e")
      .innerJoin("projects as p", "p.id", "e.project_id")
      .selectAll("e")
      .where("e.id", "=", id)
      .where("p.owner_id", "=", userId)
      .where("p.is_active", "=", true)
      .executeTakeFirst();

    if (!row) {
      throw AppError.notFound("Endgoal");
    }

    const [withStats] = await this.attachTaskProgress([row as unknown as EndgoalRow]);
    return withStats;
  }

  async update(id: string, input: UpdateEndgoalInput, userId: string): Promise<EndgoalRow> {
    const current = await this.getById(id, userId);

    if (input.status === "ACTIVE") {
      await this.pauseActiveEndgoal(current.project_id, userId, id);
    }

    const updateData: Record<string, unknown> = {
      updated_at: sql`now()`,
    };

    if (input.title !== undefined) updateData.title = input.title;
    if (input.description !== undefined) updateData.description = input.description;
    if (input.status !== undefined) updateData.status = input.status;
    if (input.acceptance_criteria !== undefined) updateData.acceptance_criteria = input.acceptance_criteria;
    if (input.verification_notes !== undefined) updateData.verification_notes = input.verification_notes;
    if (input.metadata !== undefined) updateData.metadata = JSON.stringify(input.metadata);

    if (input.status === "DONE") {
      updateData.completed_at = sql`now()`;
    } else if (input.status !== undefined) {
      updateData.completed_at = null;
    }

    await this.db
      .updateTable("endgoals")
      .set(updateData)
      .where("id", "=", id)
      .executeTakeFirstOrThrow();

    return this.getById(id, userId);
  }

  async delete(id: string, userId: string): Promise<void> {
    await this.getById(id, userId);

    await this.db
      .deleteFrom("endgoals")
      .where("id", "=", id)
      .execute();
  }
}
