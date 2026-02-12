import { type Kysely, sql } from "kysely";
import type { Database } from "../../db/types.js";
import { AppError } from "../../shared/errors.js";
import { parsePagination, buildPaginationMeta, type PaginationMeta } from "../../shared/pagination.js";
import { toMatrix, type MatrixData } from "../../shared/matrix-response.js";
import type {
  CreateContextNoteInput,
  UpdateContextNoteInput,
  ListContextNotesQuery,
} from "./context-notes.schema.js";

export interface ContextNoteRow {
  id: string;
  user_id: string;
  project_id: string | null;
  task_id: string | null;
  title: string;
  note_type: string;
  content: string;
  tags: string[];
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

type ContextNotesData = ContextNoteRow[] | MatrixData;

export class ContextNotesService {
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

  private async resolveTask(taskId: string, userId: string): Promise<{ id: string; project_id: string }> {
    const task = await this.db
      .selectFrom("tasks")
      .innerJoin("projects", "projects.id", "tasks.project_id")
      .select(["tasks.id as id", "tasks.project_id as project_id", "projects.owner_id as owner_id"])
      .where("tasks.id", "=", taskId)
      .where("projects.is_active", "=", true)
      .executeTakeFirst();

    if (!task) {
      throw AppError.notFound("Task");
    }

    if (task.owner_id !== userId) {
      throw AppError.forbidden("You do not have access to this task");
    }

    return {
      id: task.id,
      project_id: task.project_id,
    };
  }

  async create(input: CreateContextNoteInput, userId: string): Promise<ContextNoteRow> {
    let projectId = input.project_id ?? null;
    let taskId = input.task_id ?? null;

    if (projectId) {
      await this.verifyProjectOwnership(projectId, userId);
    }

    if (taskId) {
      const task = await this.resolveTask(taskId, userId);
      if (projectId && projectId !== task.project_id) {
        throw AppError.badRequest("task_id must belong to project_id");
      }
      projectId = task.project_id;
    }

    const created = await this.db
      .insertInto("context_notes")
      .values({
        user_id: userId,
        project_id: projectId,
        task_id: taskId,
        title: input.title,
        note_type: input.note_type,
        content: input.content,
        tags: JSON.stringify(input.tags || []) as any,
        metadata: JSON.stringify(input.metadata || {}) as any,
      })
      .returningAll()
      .executeTakeFirstOrThrow();

    return created as unknown as ContextNoteRow;
  }

  async list(filters: ListContextNotesQuery, userId: string): Promise<{ data: ContextNotesData; meta: PaginationMeta }> {
    const { offset, limit, page, perPage } = parsePagination(filters);

    if (filters.project_id) {
      await this.verifyProjectOwnership(filters.project_id, userId);
    }

    if (filters.task_id) {
      const task = await this.resolveTask(filters.task_id, userId);
      if (filters.project_id && task.project_id !== filters.project_id) {
        throw AppError.badRequest("task_id must belong to project_id");
      }
    }

    let query = this.db.selectFrom("context_notes").selectAll().where("user_id", "=", userId);
    let countQuery = this.db
      .selectFrom("context_notes")
      .select(this.db.fn.countAll().as("count"))
      .where("user_id", "=", userId);

    if (filters.project_id) {
      query = query.where("project_id", "=", filters.project_id);
      countQuery = countQuery.where("project_id", "=", filters.project_id);
    }

    if (filters.task_id) {
      query = query.where("task_id", "=", filters.task_id);
      countQuery = countQuery.where("task_id", "=", filters.task_id);
    }

    if (filters.note_type) {
      query = query.where("note_type", "=", filters.note_type);
      countQuery = countQuery.where("note_type", "=", filters.note_type);
    }

    if (filters.tag) {
      const tags = Array.isArray(filters.tag) ? filters.tag : [filters.tag];
      for (const tag of tags) {
        const tagJson = JSON.stringify([tag]);
        query = query.where(sql<boolean>`tags @> ${tagJson}::jsonb`);
        countQuery = countQuery.where(sql<boolean>`tags @> ${tagJson}::jsonb`);
      }
    }

    if (filters.search) {
      const search = `%${filters.search}%`;
      query = query.where((eb) =>
        eb.or([
          eb("title", "ilike", search),
          eb("content", "ilike", search),
        ])
      );
      countQuery = countQuery.where((eb) =>
        eb.or([
          eb("title", "ilike", search),
          eb("content", "ilike", search),
        ])
      );
    }

    const countResult = await countQuery.executeTakeFirstOrThrow();
    const data = await query
      .orderBy("created_at", "desc")
      .offset(offset)
      .limit(limit)
      .execute();

    const rows = data as unknown as ContextNoteRow[];
    if (filters.format === "matrix") {
      const columns = [
        "id",
        "project_id",
        "task_id",
        "title",
        "note_type",
        "content",
        "tags",
        "metadata",
        "created_at",
        "updated_at",
      ];
      return {
        data: toMatrix(rows as unknown as Record<string, unknown>[], columns),
        meta: buildPaginationMeta(Number(countResult.count), page, perPage),
      };
    }

    return {
      data: rows,
      meta: buildPaginationMeta(Number(countResult.count), page, perPage),
    };
  }

  async getById(id: string, userId: string): Promise<ContextNoteRow> {
    const note = await this.db
      .selectFrom("context_notes")
      .selectAll()
      .where("id", "=", id)
      .where("user_id", "=", userId)
      .executeTakeFirst();

    if (!note) {
      throw AppError.notFound("Context note");
    }

    return note as unknown as ContextNoteRow;
  }

  async update(id: string, input: UpdateContextNoteInput, userId: string): Promise<ContextNoteRow> {
    const current = await this.getById(id, userId);

    let projectId = input.project_id === undefined ? current.project_id : input.project_id;
    let taskId = input.task_id === undefined ? current.task_id : input.task_id;

    if (projectId) {
      await this.verifyProjectOwnership(projectId, userId);
    }

    if (taskId) {
      const task = await this.resolveTask(taskId, userId);
      if (projectId && projectId !== task.project_id) {
        throw AppError.badRequest("task_id must belong to project_id");
      }
      projectId = task.project_id;
    }

    const updateData: Record<string, unknown> = {
      updated_at: sql`now()`,
      project_id: projectId,
      task_id: taskId,
    };

    if (input.title !== undefined) updateData.title = input.title;
    if (input.content !== undefined) updateData.content = input.content;
    if (input.note_type !== undefined) updateData.note_type = input.note_type;
    if (input.tags !== undefined) updateData.tags = JSON.stringify(input.tags);
    if (input.metadata !== undefined) updateData.metadata = JSON.stringify(input.metadata);

    const updated = await this.db
      .updateTable("context_notes")
      .set(updateData)
      .where("id", "=", id)
      .where("user_id", "=", userId)
      .returningAll()
      .executeTakeFirstOrThrow();

    return updated as unknown as ContextNoteRow;
  }

  async delete(id: string, userId: string): Promise<void> {
    await this.getById(id, userId);

    await this.db
      .deleteFrom("context_notes")
      .where("id", "=", id)
      .where("user_id", "=", userId)
      .execute();
  }
}
