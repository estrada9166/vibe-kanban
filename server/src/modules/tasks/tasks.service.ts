import { type Kysely, sql } from "kysely";
import type { Database } from "../../db/types.js";
import { AppError } from "../../shared/errors.js";
import { parsePagination, buildPaginationMeta, type PaginationMeta } from "../../shared/pagination.js";
import type { CreateTasksInput, UpdateTaskInput, ListTasksQuery } from "./tasks.schema.js";
import type { JwtUser } from "../../plugins/auth.js";

interface TaskRow {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  status: string;
  priority: number;
  agent: string | null;
  role: string | null;
  owns: string[];
  exit_criteria: string | null;
  summary: string | null;
  metadata: Record<string, unknown>;
  created_by: string;
  claimed_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
  depends_on?: string[];
  blocked_by?: { id: string; title: string; status: string }[];
  blocks?: { id: string; title: string; status: string }[];
}

const INDEX_PLACEHOLDER_RE = /^\{\{(\d+)\}\}$/;

export class TaskService {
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

  async createTasks(input: CreateTasksInput, user: JwtUser): Promise<TaskRow[]> {
    await this.verifyProjectOwnership(input.project_id, user.id);

    return this.db.transaction().execute(async (trx) => {
      const createdTasks: TaskRow[] = [];

      // Step 1: Insert all tasks
      for (const taskInput of input.tasks) {
        const task = await trx
          .insertInto("tasks")
          .values({
            project_id: input.project_id,
            title: taskInput.title,
            description: taskInput.description || null,
            status: taskInput.status || "BACKLOG",
            priority: taskInput.priority || 3,
            role: taskInput.role || null,
            owns: JSON.stringify(taskInput.owns || []) as any,
            exit_criteria: taskInput.exit_criteria || null,
            created_by: user.id,
          })
          .returningAll()
          .executeTakeFirstOrThrow();

        createdTasks.push({ ...task, depends_on: [] } as unknown as TaskRow);
      }

      // Step 2: Resolve dependencies and insert
      for (let i = 0; i < input.tasks.length; i++) {
        const taskInput = input.tasks[i];
        if (!taskInput.depends_on || taskInput.depends_on.length === 0) continue;

        const resolvedDeps: string[] = [];

        for (const dep of taskInput.depends_on) {
          const match = dep.match(INDEX_PLACEHOLDER_RE);
          if (match) {
            const index = parseInt(match[1], 10);
            if (index < 0 || index >= createdTasks.length) {
              throw AppError.badRequest(`Invalid dependency index {{${index}}} in task "${taskInput.title}"`, {
                task_index: i,
                dependency: dep,
              });
            }
            if (index === i) {
              throw AppError.badRequest(`Task "${taskInput.title}" cannot depend on itself`, {
                task_index: i,
              });
            }
            resolvedDeps.push(createdTasks[index].id);
          } else {
            // Validate it's a real UUID that exists
            const exists = await trx
              .selectFrom("tasks")
              .selectAll()
              .where("id", "=", dep)
              .executeTakeFirst();

            if (!exists) {
              throw AppError.badRequest(`Dependency task ${dep} not found`, {
                task_index: i,
                dependency: dep,
              });
            }
            resolvedDeps.push(dep);
          }
        }

        // Cycle detection via DFS
        this.detectCycles(createdTasks, i, resolvedDeps, input.tasks);

        // Insert dependencies
        for (const depId of resolvedDeps) {
          await trx
            .insertInto("task_dependencies")
            .values({
              task_id: createdTasks[i].id,
              depends_on_id: depId,
            })
            .execute();
        }

        createdTasks[i].depends_on = resolvedDeps;
      }

      return createdTasks;
    });
  }

  private detectCycles(
    createdTasks: TaskRow[],
    currentIndex: number,
    newDeps: string[],
    inputTasks: CreateTasksInput["tasks"]
  ): void {
    // Build adjacency map from all batch tasks
    const adjMap = new Map<string, string[]>();

    for (let i = 0; i < createdTasks.length; i++) {
      const taskId = createdTasks[i].id;
      const deps = i === currentIndex ? newDeps : (createdTasks[i].depends_on || []);
      adjMap.set(taskId, deps);
    }

    // DFS cycle detection
    const visited = new Set<string>();
    const inStack = new Set<string>();

    const hasCycle = (nodeId: string): boolean => {
      if (inStack.has(nodeId)) return true;
      if (visited.has(nodeId)) return false;

      visited.add(nodeId);
      inStack.add(nodeId);

      const neighbors = adjMap.get(nodeId) || [];
      for (const neighbor of neighbors) {
        if (hasCycle(neighbor)) return true;
      }

      inStack.delete(nodeId);
      return false;
    };

    for (const taskId of adjMap.keys()) {
      if (hasCycle(taskId)) {
        throw AppError.unprocessable("Circular dependency detected in task batch", {
          task_index: currentIndex,
        });
      }
    }
  }

  async list(filters: ListTasksQuery, userId: string): Promise<{ data: TaskRow[]; meta: PaginationMeta }> {
    await this.verifyProjectOwnership(filters.project_id, userId);

    const { offset, limit, page, perPage } = parsePagination(filters);
    const sortBy = filters.sort_by || "created_at";
    const sortOrder = filters.sort_order || "desc";

    let query = this.db.selectFrom("tasks").selectAll().where("project_id", "=", filters.project_id);
    let countQuery = this.db.selectFrom("tasks").select(
      this.db.fn.countAll().as("count")
    ).where("project_id", "=", filters.project_id);

    if (filters.status) {
      const statuses = filters.status.split(",").map((s) => s.trim());
      query = query.where("status", "in", statuses);
      countQuery = countQuery.where("status", "in", statuses);
    }

    if (filters.role) {
      query = query.where("role", "=", filters.role);
      countQuery = countQuery.where("role", "=", filters.role);
    }

    if (filters.agent) {
      query = query.where("agent", "=", filters.agent);
      countQuery = countQuery.where("agent", "=", filters.agent);
    }

    if (filters.priority) {
      query = query.where("priority", "=", parseInt(filters.priority, 10));
      countQuery = countQuery.where("priority", "=", parseInt(filters.priority, 10));
    }

    const countResult = await countQuery.executeTakeFirstOrThrow();
    const tasks = await query
      .orderBy(sortBy, sortOrder)
      .offset(offset)
      .limit(limit)
      .execute();

    // Fetch dependencies for all returned tasks
    const taskIds = tasks.map((t) => t.id);
    const deps = taskIds.length > 0
      ? await this.db
          .selectFrom("task_dependencies")
          .selectAll()
          .where("task_id", "in", taskIds)
          .execute()
      : [];

    const depsMap = new Map<string, string[]>();
    for (const dep of deps) {
      if (!depsMap.has(dep.task_id)) depsMap.set(dep.task_id, []);
      depsMap.get(dep.task_id)!.push(dep.depends_on_id);
    }

    const data = tasks.map((t) => ({
      ...t,
      depends_on: depsMap.get(t.id) || [],
    }));

    return {
      data: data as unknown as TaskRow[],
      meta: buildPaginationMeta(Number(countResult.count), page, perPage),
    };
  }

  async getById(id: string, userId?: string): Promise<TaskRow> {
    const task = await this.db
      .selectFrom("tasks")
      .selectAll()
      .where("id", "=", id)
      .executeTakeFirst();

    if (!task) {
      throw AppError.notFound("Task");
    }

    if (userId) {
      await this.verifyProjectOwnership(task.project_id, userId);
    }

    // Get depends_on with task info
    const deps = await this.db
      .selectFrom("task_dependencies")
      .innerJoin("tasks", "tasks.id", "task_dependencies.depends_on_id")
      .select(["tasks.id", "tasks.title", "tasks.status"])
      .where("task_dependencies.task_id", "=", id)
      .execute();

    // Get blocked_by (depends_on that are not DONE)
    const blockedBy = deps.filter((d) => d.status !== "DONE");

    // Get blocks (tasks that depend on this one)
    const blocks = await this.db
      .selectFrom("task_dependencies")
      .innerJoin("tasks", "tasks.id", "task_dependencies.task_id")
      .select(["tasks.id", "tasks.title", "tasks.status"])
      .where("task_dependencies.depends_on_id", "=", id)
      .execute();

    return {
      ...task,
      depends_on: deps.map((d) => d.id),
      blocked_by: blockedBy,
      blocks,
    } as unknown as TaskRow;
  }

  async update(id: string, input: UpdateTaskInput, user: JwtUser): Promise<TaskRow> {
    const task = await this.db
      .selectFrom("tasks")
      .selectAll()
      .where("id", "=", id)
      .executeTakeFirst();

    if (!task) {
      throw AppError.notFound("Task");
    }

    await this.verifyProjectOwnership(task.project_id, user.id);

    // If task is claimed, only the claiming agent or the creator can modify
    if (task.agent && task.agent !== user.username && task.created_by !== user.id) {
      throw AppError.forbidden("Only the claiming agent or task creator can modify this task");
    }

    // If setting status to IN_PROGRESS, agent must be set
    if (input.status === "IN_PROGRESS" && !task.agent && !input.agent) {
      throw AppError.badRequest("Cannot set status to IN_PROGRESS without an assigned agent");
    }

    const updateData: Record<string, unknown> = {};
    if (input.title !== undefined) updateData.title = input.title;
    if (input.description !== undefined) updateData.description = input.description;
    if (input.status !== undefined) updateData.status = input.status;
    if (input.priority !== undefined) updateData.priority = input.priority;
    if (input.agent !== undefined) updateData.agent = input.agent;
    if (input.role !== undefined) updateData.role = input.role;
    if (input.owns !== undefined) updateData.owns = JSON.stringify(input.owns);
    if (input.exit_criteria !== undefined) updateData.exit_criteria = input.exit_criteria;
    if (input.summary !== undefined) updateData.summary = input.summary;
    if (input.metadata !== undefined) updateData.metadata = JSON.stringify(input.metadata);

    // Set completed_at when moving to DONE
    if (input.status === "DONE") {
      updateData.completed_at = sql`now()`;
    }

    updateData.updated_at = sql`now()`;

    const updated = await this.db
      .updateTable("tasks")
      .set(updateData)
      .where("id", "=", id)
      .returningAll()
      .executeTakeFirstOrThrow();

    return this.getById(updated.id);
  }

  async claim(id: string, user: JwtUser): Promise<TaskRow> {
    const taskForProject = await this.db
      .selectFrom("tasks")
      .select(["project_id"])
      .where("id", "=", id)
      .executeTakeFirst();

    if (!taskForProject) {
      throw AppError.notFound("Task");
    }
    await this.verifyProjectOwnership(taskForProject.project_id, user.id);

    // Check all dependencies are DONE
    const blockers = await this.db
      .selectFrom("task_dependencies")
      .innerJoin("tasks", "tasks.id", "task_dependencies.depends_on_id")
      .select(["tasks.id", "tasks.title", "tasks.status"])
      .where("task_dependencies.task_id", "=", id)
      .where("tasks.status", "!=", "DONE")
      .execute();

    if (blockers.length > 0) {
      throw AppError.unprocessable("Task has unresolved dependencies", {
        blocked_by: blockers,
      });
    }

    // Atomic claim: only succeeds if agent is null
    const result = await this.db
      .updateTable("tasks")
      .set({
        agent: user.username,
        status: "IN_PROGRESS",
        claimed_at: sql`now()`,
        updated_at: sql`now()`,
      })
      .where("id", "=", id)
      .where("agent", "is", null)
      .returningAll()
      .execute();

    if (result.length === 0) {
      // Check if task exists
      const exists = await this.db
        .selectFrom("tasks")
        .selectAll()
        .where("id", "=", id)
        .executeTakeFirst();

      if (!exists) {
        throw AppError.notFound("Task");
      }
      throw AppError.conflict("Task is already claimed", { agent: exists.agent });
    }

    return this.getById(result[0].id);
  }

  async delete(id: string, user: JwtUser): Promise<void> {
    const task = await this.db
      .selectFrom("tasks")
      .selectAll()
      .where("id", "=", id)
      .executeTakeFirst();

    if (!task) {
      throw AppError.notFound("Task");
    }

    if (task.created_by !== user.id && task.agent !== user.username) {
      throw AppError.forbidden("Only the task creator or claiming agent can delete this task");
    }

    const dependents = await this.db
      .selectFrom("task_dependencies")
      .innerJoin("tasks", "tasks.id", "task_dependencies.task_id")
      .select(["tasks.id", "tasks.title", "tasks.status"])
      .where("task_dependencies.depends_on_id", "=", id)
      .where("tasks.status", "!=", "DONE")
      .execute();

    if (dependents.length > 0) {
      throw AppError.unprocessable("Cannot delete task that has active dependents", {
        dependents,
      });
    }

    await this.db.deleteFrom("tasks").where("id", "=", id).execute();
  }
}
