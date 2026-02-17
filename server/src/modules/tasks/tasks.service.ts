import { type FastifyBaseLogger } from "fastify";
import { type Kysely, sql } from "kysely";
import type { Database } from "../../db/types.js";
import { AppError } from "../../shared/errors.js";
import {
  toMatrix,
  parseFields,
  applyFieldSelection,
  applyTruncation,
  type MatrixData,
  type MatrixOptions,
} from "../../shared/matrix-response.js";
import {
  parsePagination,
  buildPaginationMeta,
  escapeLike,
  type PaginationMeta,
} from "../../shared/pagination.js";
import type { JwtUser } from "../../plugins/auth.js";
import type { LockManager } from "../../plugins/lock-manager.js";
import type {
  CreateTasksInput,
  UpdateTaskInput,
  ListTasksQuery,
  ClaimTaskInput,
  ClaimNextTaskInput,
  AgentDemandQuery,
  BatchUpdateTasksInput,
  BatchDeleteTasksInput,
} from "./tasks.schema.js";

export interface TaskRow {
  id: string;
  project_id: string;
  endgoal_id: string | null;
  title: string;
  description: string | null;
  status: string;
  priority: number;
  agent: string | null;
  role: string | null;
  tags: string[];
  owns: string[];
  exit_criteria: string | null;
  test_steps: string | null;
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
  conversation_summaries?: {
    id: string;
    title: string;
    content: string;
    created_at: string;
    updated_at: string;
  }[];
}

interface TaskCompactView {
  id: string;
  project_id: string;
  endgoal_id: string | null;
  title: string;
  status: string;
  priority: number;
  role: string | null;
  tags: string[];
  agent: string | null;
  depends_on: string[];
  updated_at: string;
}

interface TaskAgentView {
  id: string;
  endgoal_id: string | null;
  title: string;
  status: string;
  priority: number;
  role: string | null;
  tags: string[];
  agent: string | null;
  description: string | null;
  exit_criteria: string | null;
  test_steps: string | null;
  summary: string | null;
  depends_on: string[];
  updated_at: string;
}

type TaskListObject = TaskRow | TaskCompactView | TaskAgentView;
type TaskListData = TaskListObject[] | MatrixData;

type TaskListView = "full" | "compact" | "agent";
const TASK_VIEW_COLUMNS: Record<TaskListView, string[]> = {
  full: [
    "id",
    "project_id",
    "endgoal_id",
    "title",
    "description",
    "status",
    "priority",
    "agent",
    "role",
    "tags",
    "owns",
    "exit_criteria",
    "test_steps",
    "summary",
    "metadata",
    "created_by",
    "claimed_at",
    "completed_at",
    "created_at",
    "updated_at",
    "depends_on",
  ],
  compact: [
    "id",
    "project_id",
    "endgoal_id",
    "title",
    "status",
    "priority",
    "role",
    "tags",
    "agent",
    "depends_on",
    "updated_at",
  ],
  agent: [
    "id",
    "endgoal_id",
    "title",
    "status",
    "priority",
    "role",
    "tags",
    "agent",
    "description",
    "exit_criteria",
    "test_steps",
    "summary",
    "depends_on",
    "updated_at",
  ],
};

const INDEX_PLACEHOLDER_RE = /^\{\{(\d+)\}\}$/;
const EXECUTABLE_FIELD_KEYS = [
  "description",
  "tags",
  "exit_criteria",
  "test_steps",
] as const;

type ExecutableFieldKey = (typeof EXECUTABLE_FIELD_KEYS)[number];

interface TaskServiceOptions {
  claimLockTtlMs: number;
  claimLockWaitMs: number;
}

export interface ClaimNextReadyResult {
  claimed: boolean;
  reason: "CLAIMED" | "NO_READY_TASKS" | "NO_UNCLAIMED_TASKS";
  task: TaskRow | null;
  endgoal_id?: string | null;
  brief?: AgentExecutionBrief | null;
  diagnostics?: TaskReadinessDiagnostics;
}

export interface TaskReadinessDiagnostics {
  ready_total: number;
  ready_executable: number;
  ready_missing_spec: number;
  missing_fields_required: readonly ExecutableFieldKey[];
}

export interface AgentBriefRule {
  id: string;
  content: string;
  category: string | null;
  severity: string;
}

export interface AgentBriefContextNote {
  id: string;
  task_id: string | null;
  title: string;
  note_type: string;
  content: string;
  tags: string[];
  updated_at: string;
}

export interface AgentBriefLearning {
  id: string;
  content: string;
  tags: string[];
  source: string | null;
  updated_at: string;
}

export interface AgentExecutionBrief {
  task: TaskRow;
  generated_at: string;
  quality: {
    executable: boolean;
    missing_fields: ExecutableFieldKey[];
  };
  active_rules: AgentBriefRule[];
  context_notes: AgentBriefContextNote[];
  learnings: AgentBriefLearning[];
  context_budget: {
    rules: number;
    context_notes: number;
    learnings: number;
  };
}

export interface AgentDemandRole {
  role: string;
  ready_count: number;
  ready_missing_spec_count: number;
  backlog_count: number;
  in_progress_count: number;
  active_agents: number;
  needed_agents: number;
  suggested_agent_templates: {
    id: string;
    name: string;
    display_name: string;
    default_role: string | null;
    usage_count: number;
  }[];
}

export interface AgentDemandResponse {
  project_id: string;
  generated_at: string;
  totals: {
    ready: number;
    backlog: number;
    in_progress: number;
    pending: number;
  };
  roles: AgentDemandRole[];
}

export class TaskService {
  constructor(
    private db: Kysely<Database>,
    private lockManager: LockManager,
    private logger: FastifyBaseLogger,
    private options: TaskServiceOptions,
  ) {}

  private async verifyProjectOwnership(
    projectId: string,
    userId: string,
  ): Promise<void> {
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

  private async ensureEndgoalInProject(
    endgoalId: string,
    projectId: string,
    userId: string,
  ): Promise<{ id: string; status: string }> {
    const endgoal = await this.db
      .selectFrom("endgoals as e")
      .innerJoin("projects as p", "p.id", "e.project_id")
      .select(["e.id as id", "e.status as status", "e.project_id as project_id"])
      .where("e.id", "=", endgoalId)
      .where("p.owner_id", "=", userId)
      .where("p.is_active", "=", true)
      .executeTakeFirst();

    if (!endgoal) {
      throw AppError.badRequest("endgoal_id is invalid or inaccessible");
    }

    if (endgoal.project_id !== projectId) {
      throw AppError.badRequest("endgoal_id must belong to project_id");
    }

    return { id: endgoal.id, status: endgoal.status };
  }

  private async ensureEndgoalAssignable(
    endgoalId: string,
    projectId: string,
    userId: string,
  ): Promise<{ id: string; status: string }> {
    const endgoal = await this.ensureEndgoalInProject(endgoalId, projectId, userId);
    if (endgoal.status === "DONE") {
      throw AppError.unprocessable("Cannot assign new work to a DONE endgoal");
    }
    return endgoal;
  }

  private async resolveClaimScopeEndgoalId(
    projectId: string,
    userId: string,
    requestedEndgoalId?: string,
  ): Promise<string | null> {
    if (requestedEndgoalId) {
      const endgoal = await this.ensureEndgoalAssignable(requestedEndgoalId, projectId, userId);
      if (endgoal.status === "FAILED" || endgoal.status === "PAUSED") {
        throw AppError.unprocessable("Cannot claim tasks for a non-active endgoal", {
          endgoal_status: endgoal.status,
        });
      }
      return endgoal.id;
    }

    const activeEndgoal = await this.db
      .selectFrom("endgoals")
      .select(["id"])
      .where("project_id", "=", projectId)
      .where("status", "=", "ACTIVE")
      .orderBy("updated_at", "desc")
      .executeTakeFirst();

    return activeEndgoal?.id ?? null;
  }

  private resolveAgentIdentity(user: JwtUser, input?: string): string {
    return input?.trim() || user.username;
  }

  private trimToNull(value: string | null | undefined): string | null {
    if (value === null || value === undefined) return null;
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }

  private normalizeTags(tags: string[] | null | undefined): string[] {
    if (!Array.isArray(tags)) return [];
    return tags.map((tag) => tag.trim()).filter(Boolean);
  }

  private getMissingExecutableFields(task: {
    description: string | null;
    tags: string[];
    exit_criteria: string | null;
    test_steps: string | null;
  }): ExecutableFieldKey[] {
    const missing: ExecutableFieldKey[] = [];

    if (!this.trimToNull(task.description)) {
      missing.push("description");
    }
    if (this.normalizeTags(task.tags).length === 0) {
      missing.push("tags");
    }
    if (!this.trimToNull(task.exit_criteria)) {
      missing.push("exit_criteria");
    }
    if (!this.trimToNull(task.test_steps)) {
      missing.push("test_steps");
    }

    return missing;
  }

  private isExecutableTask(task: {
    description: string | null;
    tags: string[];
    exit_criteria: string | null;
    test_steps: string | null;
  }): boolean {
    return this.getMissingExecutableFields(task).length === 0;
  }

  private toIsoString(value: string | Date): string {
    if (value instanceof Date) return value.toISOString();
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return new Date(0).toISOString();
    return date.toISOString();
  }

  private truncateText(value: string | null, maxLen: number): string {
    if (!value) return "";
    if (value.length <= maxLen) return value;
    return `${value.slice(0, Math.max(0, maxLen - 3))}...`;
  }

  private scoreByRecency(updatedAt: string): number {
    const diffMs = Math.max(0, Date.now() - new Date(updatedAt).getTime());
    const days = diffMs / 86_400_000;
    return Math.max(0, 12 - days);
  }

  private scoreTagOverlap(sourceTags: string[], taskTags: string[]): number {
    if (sourceTags.length === 0 || taskTags.length === 0) return 0;
    const taskTagSet = new Set(taskTags);
    let overlap = 0;
    for (const tag of sourceTags) {
      if (taskTagSet.has(tag)) overlap += 1;
    }
    return overlap;
  }

  private async getReadinessDiagnostics(
    projectId: string,
    endgoalId?: string | null,
    role?: string,
  ): Promise<TaskReadinessDiagnostics> {
    let query = this.db
      .selectFrom("tasks")
      .select(["description", "tags", "exit_criteria", "test_steps"])
      .where("project_id", "=", projectId)
      .where("status", "=", "READY")
      .where("agent", "is", null);

    if (endgoalId) {
      query = query.where("endgoal_id", "=", endgoalId);
    }

    if (role) {
      query = query.where("role", "=", role);
    }

    const rows = await query.execute();
    const readyTotal = rows.length;
    const readyExecutable = rows.filter((row) =>
      this.isExecutableTask({
        description: row.description,
        tags: row.tags as string[],
        exit_criteria: row.exit_criteria,
        test_steps: row.test_steps,
      }),
    ).length;

    return {
      ready_total: readyTotal,
      ready_executable: readyExecutable,
      ready_missing_spec: Math.max(0, readyTotal - readyExecutable),
      missing_fields_required: EXECUTABLE_FIELD_KEYS,
    };
  }

  private async buildAgentBrief(
    task: TaskRow,
    userId: string,
  ): Promise<AgentExecutionBrief> {
    const taskTags = this.normalizeTags(task.tags);

    const rules = await this.db
      .selectFrom("rules")
      .select(["id", "content", "category", "severity"])
      .where("user_id", "=", userId)
      .where("is_active", "=", true)
      .where((eb) =>
        eb.or([
          eb("project_id", "=", task.project_id),
          eb("project_id", "is", null),
        ]),
      )
      .orderBy(
        sql`CASE severity WHEN 'critical' THEN 0 WHEN 'warning' THEN 1 ELSE 2 END`,
        "asc",
      )
      .orderBy("updated_at", "desc")
      .limit(12)
      .execute();

    const rawNotes = await this.db
      .selectFrom("context_notes")
      .select([
        "id",
        "task_id",
        "title",
        "note_type",
        "content",
        "tags",
        "updated_at",
      ])
      .where("user_id", "=", userId)
      .where("project_id", "=", task.project_id)
      .orderBy("updated_at", "desc")
      .limit(120)
      .execute();

    const rawLearnings = await this.db
      .selectFrom("learnings")
      .select(["id", "content", "tags", "source", "updated_at"])
      .where("user_id", "=", userId)
      .where((eb) =>
        eb.or([
          eb("project_id", "=", task.project_id),
          eb("project_id", "is", null),
        ]),
      )
      .orderBy("updated_at", "desc")
      .limit(120)
      .execute();

    const noteTypeWeights: Record<string, number> = {
      DECISION: 14,
      BUSINESS_LOGIC: 12,
      IMPLEMENTATION: 9,
      CONVERSATION_SUMMARY: 7,
      CONTEXT: 5,
    };

    const contextNotes = rawNotes
      .map((note) => {
        const noteTags = this.normalizeTags(note.tags as string[]);
        const overlap = this.scoreTagOverlap(noteTags, taskTags);
        const isTaskLinked = note.task_id === task.id;
        const score =
          (isTaskLinked ? 24 : 0) +
          overlap * 10 +
          (noteTypeWeights[note.note_type] ?? 0) +
          this.scoreByRecency(this.toIsoString(note.updated_at));

        return {
          score,
          id: note.id,
          task_id: note.task_id,
          title: note.title,
          note_type: note.note_type,
          content: this.truncateText(note.content, 700),
          tags: noteTags,
          updated_at: this.toIsoString(note.updated_at),
        } as AgentBriefContextNote & { score: number };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 8)
      .map(({ score: _score, ...note }) => note);

    const learnings = rawLearnings
      .map((learning) => {
        const learningTags = this.normalizeTags(learning.tags as string[]);
        const overlap = this.scoreTagOverlap(learningTags, taskTags);
        const sourceBonus =
          learning.source === "task-completion"
            ? 8
            : learning.source === "incident-review"
              ? 6
              : 0;
        const score =
          overlap * 10 +
          sourceBonus +
          this.scoreByRecency(this.toIsoString(learning.updated_at));

        return {
          score,
          id: learning.id,
          content: this.truncateText(learning.content, 700),
          tags: learningTags,
          source: learning.source,
          updated_at: this.toIsoString(learning.updated_at),
        } as AgentBriefLearning & { score: number };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 8)
      .map(({ score: _score, ...learning }) => learning);

    const activeRules = rules.map((rule) => ({
      id: rule.id,
      content: this.truncateText(rule.content, 500),
      category: rule.category,
      severity: rule.severity,
    }));

    const missingFields = this.getMissingExecutableFields(task);

    return {
      task,
      generated_at: new Date().toISOString(),
      quality: {
        executable: missingFields.length === 0,
        missing_fields: missingFields,
      },
      active_rules: activeRules,
      context_notes: contextNotes,
      learnings,
      context_budget: {
        rules: activeRules.length,
        context_notes: contextNotes.length,
        learnings: learnings.length,
      },
    };
  }

  private async syncCompletionArtifacts(
    taskId: string,
    user: JwtUser,
  ): Promise<void> {
    const task = await this.db
      .selectFrom("tasks")
      .select([
        "id",
        "project_id",
        "title",
        "summary",
        "tags",
        "status",
        "exit_criteria",
        "test_steps",
      ])
      .where("id", "=", taskId)
      .executeTakeFirst();

    if (!task || task.status !== "DONE") return;

    const summary = this.trimToNull(task.summary);
    if (!summary) return;

    const taskTags = this.normalizeTags(task.tags as string[]);
    const conversationTitle = this.truncateText(
      `Completion Summary: ${task.title}`,
      255,
    );
    const conversationTags = [
      ...new Set(["task-completion", ...taskTags.slice(0, 10)]),
    ];
    const conversationMetadata = {
      source: "auto-task-completion",
      source_task_id: task.id,
    };

    const existingSummary = await this.db
      .selectFrom("context_notes")
      .select(["id"])
      .where("user_id", "=", user.id)
      .where("task_id", "=", task.id)
      .where("note_type", "=", "CONVERSATION_SUMMARY")
      .where(
        sql<boolean>`metadata ->> 'source' = 'auto-task-completion'`,
      )
      .executeTakeFirst();

    if (existingSummary) {
      await this.db
        .updateTable("context_notes")
        .set({
          title: conversationTitle,
          content: this.truncateText(summary, 20_000),
          tags: JSON.stringify(conversationTags) as any,
          metadata: JSON.stringify(conversationMetadata) as any,
          updated_at: sql`now()`,
        })
        .where("id", "=", existingSummary.id)
        .execute();
    } else {
      await this.db
        .insertInto("context_notes")
        .values({
          user_id: user.id,
          project_id: task.project_id,
          task_id: task.id,
          title: conversationTitle,
          note_type: "CONVERSATION_SUMMARY",
          content: this.truncateText(summary, 20_000),
          tags: JSON.stringify(conversationTags) as any,
          metadata: JSON.stringify(conversationMetadata) as any,
        })
        .execute();
    }

    const learningContentParts = [
      `Completed task "${task.title}"`,
      `Summary: ${summary}`,
      this.trimToNull(task.exit_criteria)
        ? `Exit criteria: ${task.exit_criteria}`
        : null,
      this.trimToNull(task.test_steps) ? `Tests: ${task.test_steps}` : null,
    ].filter((part): part is string => Boolean(part));
    const learningContent = this.truncateText(learningContentParts.join("\n"), 10_000);
    const learningTags = [
      ...new Set(["task-completion", ...taskTags.slice(0, 12)]),
    ];
    const learningMetadata = {
      source_task_id: task.id,
      source: "auto-task-completion",
    };

    const existingLearning = await this.db
      .selectFrom("learnings")
      .select(["id"])
      .where("user_id", "=", user.id)
      .where("project_id", "=", task.project_id)
      .where("source", "=", "task-completion")
      .where(
        sql<boolean>`metadata ->> 'source_task_id' = ${task.id}`,
      )
      .executeTakeFirst();

    if (existingLearning) {
      await this.db
        .updateTable("learnings")
        .set({
          content: learningContent,
          tags: JSON.stringify(learningTags) as any,
          metadata: JSON.stringify(learningMetadata) as any,
          updated_at: sql`now()`,
        })
        .where("id", "=", existingLearning.id)
        .execute();
    } else {
      await this.db
        .insertInto("learnings")
        .values({
          user_id: user.id,
          project_id: task.project_id,
          content: learningContent,
          tags: JSON.stringify(learningTags) as any,
          source: "task-completion",
          metadata: JSON.stringify(learningMetadata) as any,
        })
        .execute();
    }
  }

  async createTasks(
    input: CreateTasksInput,
    user: JwtUser,
  ): Promise<TaskRow[]> {
    await this.verifyProjectOwnership(input.project_id, user.id);

    const endgoalCache = new Map<string, string>();
    const resolveEndgoal = async (endgoalId?: string): Promise<string | null> => {
      if (!endgoalId) return null;
      if (endgoalCache.has(endgoalId)) return endgoalCache.get(endgoalId)!;
      const endgoal = await this.ensureEndgoalAssignable(endgoalId, input.project_id, user.id);
      endgoalCache.set(endgoalId, endgoal.id);
      return endgoal.id;
    };

    return this.db.transaction().execute(async (trx) => {
      const createdTasks: TaskRow[] = [];

      // Step 1: Insert all tasks
      for (const taskInput of input.tasks) {
        const endgoalId = await resolveEndgoal(taskInput.endgoal_id ?? input.endgoal_id);
        const task = await trx
          .insertInto("tasks")
          .values({
            project_id: input.project_id,
            endgoal_id: endgoalId,
            title: taskInput.title,
            description: taskInput.description || null,
            status: taskInput.status || "BACKLOG",
            priority: taskInput.priority || 3,
            role: taskInput.role || null,
            tags: JSON.stringify(taskInput.tags || []) as any,
            owns: JSON.stringify(taskInput.owns || []) as any,
            exit_criteria: taskInput.exit_criteria || null,
            test_steps: taskInput.test_steps || null,
            created_by: user.id,
          })
          .returningAll()
          .executeTakeFirstOrThrow();

        createdTasks.push({ ...task, depends_on: [] } as unknown as TaskRow);
      }

      // Step 2: Resolve dependencies and insert
      for (let i = 0; i < input.tasks.length; i++) {
        const taskInput = input.tasks[i];
        if (!taskInput.depends_on || taskInput.depends_on.length === 0)
          continue;

        const resolvedDeps: string[] = [];

        for (const dep of taskInput.depends_on) {
          const match = dep.match(INDEX_PLACEHOLDER_RE);
          if (match) {
            const index = parseInt(match[1], 10);
            if (index < 0 || index >= createdTasks.length) {
              throw AppError.badRequest(
                `Invalid dependency index {{${index}}} in task "${taskInput.title}"`,
                {
                  task_index: i,
                  dependency: dep,
                },
              );
            }
            if (index === i) {
              throw AppError.badRequest(
                `Task "${taskInput.title}" cannot depend on itself`,
                {
                  task_index: i,
                },
              );
            }
            resolvedDeps.push(createdTasks[index].id);
          } else {
            const exists = await trx
              .selectFrom("tasks")
              .select(["id", "project_id"])
              .where("id", "=", dep)
              .executeTakeFirst();

            if (!exists) {
              throw AppError.badRequest(`Dependency task ${dep} not found`, {
                task_index: i,
                dependency: dep,
              });
            }
            if (exists.project_id !== input.project_id) {
              throw AppError.badRequest(
                `Dependency task ${dep} must belong to the same project`,
                {
                  task_index: i,
                  dependency: dep,
                },
              );
            }
            resolvedDeps.push(dep);
          }
        }

        this.detectCycles(createdTasks, i, resolvedDeps);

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
  ): void {
    const adjMap = new Map<string, string[]>();

    for (let i = 0; i < createdTasks.length; i++) {
      const taskId = createdTasks[i].id;
      const deps =
        i === currentIndex ? newDeps : createdTasks[i].depends_on || [];
      adjMap.set(taskId, deps);
    }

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
        throw AppError.unprocessable(
          "Circular dependency detected in task batch",
          {
            task_index: currentIndex,
          },
        );
      }
    }
  }

  private toView(tasks: TaskRow[], view: TaskListView): TaskListObject[] {
    if (view === "compact") {
      return tasks.map((task) => ({
        id: task.id,
        project_id: task.project_id,
        endgoal_id: task.endgoal_id,
        title: task.title,
        status: task.status,
        priority: task.priority,
        role: task.role,
        tags: task.tags || [],
        agent: task.agent,
        depends_on: task.depends_on || [],
        updated_at: task.updated_at,
      }));
    }

    if (view === "agent") {
      return tasks.map((task) => ({
        id: task.id,
        endgoal_id: task.endgoal_id,
        title: task.title,
        status: task.status,
        priority: task.priority,
        role: task.role,
        tags: task.tags || [],
        agent: task.agent,
        description: task.description,
        exit_criteria: task.exit_criteria,
        test_steps: task.test_steps,
        summary: task.summary,
        depends_on: task.depends_on || [],
        updated_at: task.updated_at,
      }));
    }

    return tasks;
  }

  async getLatestUpdateTime(
    projectId: string,
    userId: string,
  ): Promise<Date | null> {
    await this.verifyProjectOwnership(projectId, userId);

    const result = await this.db
      .selectFrom("tasks")
      .select(this.db.fn.max("updated_at").as("latest"))
      .where("project_id", "=", projectId)
      .executeTakeFirst();

    if (!result?.latest) return null;
    return new Date(result.latest as unknown as string);
  }

  async list(
    filters: ListTasksQuery,
    userId: string,
  ): Promise<{ data: TaskListData; meta: PaginationMeta }> {
    await this.verifyProjectOwnership(filters.project_id, userId);

    const { offset, limit, page, perPage } = parsePagination(filters);
    const sortBy = filters.sort_by || "created_at";
    const sortOrder = filters.sort_order || "desc";
    const view = filters.view || "full";
    const format = filters.format || "objects";

    let query = this.db
      .selectFrom("tasks")
      .selectAll()
      .where("project_id", "=", filters.project_id);
    let countQuery = this.db
      .selectFrom("tasks")
      .select(this.db.fn.countAll().as("count"))
      .where("project_id", "=", filters.project_id);

    if (filters.endgoal_id) {
      await this.ensureEndgoalInProject(filters.endgoal_id, filters.project_id, userId);
      query = query.where("endgoal_id", "=", filters.endgoal_id);
      countQuery = countQuery.where("endgoal_id", "=", filters.endgoal_id);
    }

    if (filters.status) {
      const rawStatuses = Array.isArray(filters.status)
        ? filters.status
        : [filters.status];
      const statuses = rawStatuses
        .flatMap((value) => value.split(","))
        .map((s) => s.trim())
        .filter(Boolean);

      if (statuses.length > 0) {
        query = query.where("status", "in", statuses);
        countQuery = countQuery.where("status", "in", statuses);
      }
    }

    if (filters.role) {
      query = query.where("role", "=", filters.role);
      countQuery = countQuery.where("role", "=", filters.role);
    }

    if (filters.tag) {
      const rawTags = Array.isArray(filters.tag) ? filters.tag : [filters.tag];
      const tags = rawTags
        .flatMap((value) => value.split(","))
        .map((tag) => tag.trim())
        .filter(Boolean);

      for (const tag of tags) {
        const tagJson = JSON.stringify([tag]);
        query = query.where(sql<boolean>`tags @> ${tagJson}::jsonb`);
        countQuery = countQuery.where(sql<boolean>`tags @> ${tagJson}::jsonb`);
      }
    }

    if (filters.agent) {
      query = query.where("agent", "=", filters.agent);
      countQuery = countQuery.where("agent", "=", filters.agent);
    }

    if (filters.priority) {
      const parsedPriority = parseInt(filters.priority, 10);
      if (!Number.isNaN(parsedPriority)) {
        query = query.where("priority", "=", parsedPriority);
        countQuery = countQuery.where("priority", "=", parsedPriority);
      }
    }

    if (filters.search) {
      const search = `%${escapeLike(filters.search)}%`;
      query = query.where((eb) =>
        eb.or([
          eb("title", "ilike", search),
          eb("description", "ilike", search),
          eb("summary", "ilike", search),
          eb("role", "ilike", search),
          eb("agent", "ilike", search),
        ]),
      );
      countQuery = countQuery.where((eb) =>
        eb.or([
          eb("title", "ilike", search),
          eb("description", "ilike", search),
          eb("summary", "ilike", search),
          eb("role", "ilike", search),
          eb("agent", "ilike", search),
        ]),
      );
    }

    const countResult = await countQuery.executeTakeFirstOrThrow();
    const tasks = await query
      .orderBy(sortBy, sortOrder)
      .offset(offset)
      .limit(limit)
      .execute();

    const taskIds = tasks.map((t) => t.id);
    const deps =
      taskIds.length > 0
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

    const fullData = tasks.map((task) => ({
      ...task,
      depends_on: depsMap.get(task.id) || [],
    })) as unknown as TaskRow[];

    const objects = this.toView(fullData, view);
    const viewColumns = TASK_VIEW_COLUMNS[view];
    const selectedFields = parseFields(filters.fields, viewColumns);
    const truncateLen = filters.truncate
      ? parseInt(filters.truncate, 10)
      : undefined;

    let data: TaskListData;
    if (format === "matrix") {
      const matrixOpts: MatrixOptions = {
        fields: selectedFields,
        shortColumns: filters.short_columns === "true",
        truncate: truncateLen,
      };
      data = toMatrix(
        objects as unknown as Record<string, unknown>[],
        viewColumns,
        matrixOpts,
      );
    } else {
      let result = objects as unknown as Record<string, unknown>[];
      result = applyFieldSelection(result, selectedFields);
      if (truncateLen) {
        result = applyTruncation(result, truncateLen);
      }
      data = result as unknown as TaskListData;
    }

    return {
      data,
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

    const deps = await this.db
      .selectFrom("task_dependencies")
      .innerJoin("tasks", "tasks.id", "task_dependencies.depends_on_id")
      .select(["tasks.id", "tasks.title", "tasks.status"])
      .where("task_dependencies.task_id", "=", id)
      .execute();

    const blockedBy = deps.filter((dep) => dep.status !== "DONE");

    const blocks = await this.db
      .selectFrom("task_dependencies")
      .innerJoin("tasks", "tasks.id", "task_dependencies.task_id")
      .select(["tasks.id", "tasks.title", "tasks.status"])
      .where("task_dependencies.depends_on_id", "=", id)
      .execute();

    let summariesQuery = this.db
      .selectFrom("context_notes")
      .select(["id", "title", "content", "created_at", "updated_at"])
      .where("task_id", "=", id)
      .where("note_type", "=", "CONVERSATION_SUMMARY")
      .orderBy("created_at", "desc")
      .limit(20);

    if (userId) {
      summariesQuery = summariesQuery.where("user_id", "=", userId);
    }

    const conversationSummaries = await summariesQuery.execute();

    return {
      ...task,
      depends_on: deps.map((dep) => dep.id),
      blocked_by: blockedBy,
      blocks,
      conversation_summaries:
        conversationSummaries as unknown as TaskRow["conversation_summaries"],
    } as unknown as TaskRow;
  }

  async getAgentBrief(id: string, userId: string): Promise<AgentExecutionBrief> {
    const task = await this.getById(id, userId);
    return this.buildAgentBrief(task, userId);
  }

  async update(
    id: string,
    input: UpdateTaskInput,
    user: JwtUser,
  ): Promise<TaskRow> {
    const task = await this.db
      .selectFrom("tasks")
      .selectAll()
      .where("id", "=", id)
      .executeTakeFirst();

    if (!task) {
      throw AppError.notFound("Task");
    }

    await this.verifyProjectOwnership(task.project_id, user.id);

    if (
      task.agent &&
      task.agent !== user.username &&
      task.created_by !== user.id
    ) {
      throw AppError.forbidden(
        "Only the claiming agent or task creator can modify this task",
      );
    }

    if (input.status === "IN_PROGRESS" && !task.agent && !input.agent) {
      throw AppError.badRequest(
        "Cannot set status to IN_PROGRESS without an assigned agent",
      );
    }

    const updateData: Record<string, unknown> = {};
    if (input.title !== undefined) updateData.title = input.title;
    if (input.endgoal_id !== undefined) {
      if (input.endgoal_id === null) {
        updateData.endgoal_id = null;
      } else {
        const endgoal = await this.ensureEndgoalAssignable(input.endgoal_id, task.project_id, user.id);
        updateData.endgoal_id = endgoal.id;
      }
    }
    if (input.description !== undefined)
      updateData.description = input.description;
    if (input.status !== undefined) updateData.status = input.status;
    if (input.priority !== undefined) updateData.priority = input.priority;
    if (input.agent !== undefined) updateData.agent = input.agent;
    if (input.role !== undefined) updateData.role = input.role;
    if (input.tags !== undefined) updateData.tags = JSON.stringify(input.tags);
    if (input.owns !== undefined) updateData.owns = JSON.stringify(input.owns);
    if (input.exit_criteria !== undefined)
      updateData.exit_criteria = input.exit_criteria;
    if (input.test_steps !== undefined)
      updateData.test_steps = input.test_steps;
    if (input.summary !== undefined) updateData.summary = input.summary;
    if (input.metadata !== undefined)
      updateData.metadata = JSON.stringify(input.metadata);

    if (input.status === "DONE") {
      updateData.completed_at = sql`now()`;
    } else if (input.status !== undefined) {
      updateData.completed_at = null;
    }

    updateData.updated_at = sql`now()`;

    const updated = await this.db
      .updateTable("tasks")
      .set(updateData)
      .where("id", "=", id)
      .returningAll()
      .executeTakeFirstOrThrow();

    if (updated.status === "DONE") {
      await this.syncCompletionArtifacts(updated.id, user);
    }

    return this.getById(updated.id, user.id);
  }

  private async claimUnsafe(
    id: string,
    agentIdentity: string,
  ): Promise<TaskRow> {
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

    const result = await this.db
      .updateTable("tasks")
      .set({
        agent: agentIdentity,
        status: "IN_PROGRESS",
        claimed_at: sql`now()`,
        updated_at: sql`now()`,
      })
      .where("id", "=", id)
      .where("agent", "is", null)
      .returningAll()
      .execute();

    if (result.length === 0) {
      const exists = await this.db
        .selectFrom("tasks")
        .select(["id", "agent"])
        .where("id", "=", id)
        .executeTakeFirst();

      if (!exists) {
        throw AppError.notFound("Task");
      }
      throw AppError.conflict("Task is already claimed", {
        agent: exists.agent,
      });
    }

    this.logger.info({ taskId: id, agentIdentity }, "Task claimed");
    return this.getById(result[0].id);
  }

  async claim(
    id: string,
    user: JwtUser,
    input: ClaimTaskInput,
  ): Promise<TaskRow> {
    const task = await this.db
      .selectFrom("tasks")
      .select(["project_id"])
      .where("id", "=", id)
      .executeTakeFirst();

    if (!task) {
      throw AppError.notFound("Task");
    }
    await this.verifyProjectOwnership(task.project_id, user.id);

    const agentIdentity = this.resolveAgentIdentity(user, input.agent_identity);

    return this.lockManager.withLock(
      `task-claim:${id}`,
      {
        ttlMs: this.options.claimLockTtlMs,
        waitTimeoutMs: this.options.claimLockWaitMs,
      },
      async () => this.claimUnsafe(id, agentIdentity),
    );
  }

  private async findReadyCandidates(
    projectId: string,
    endgoalId?: string | null,
    role?: string,
  ): Promise<{ id: string }[]> {
    let query = this.db
      .selectFrom("tasks as t")
      .select(["t.id"])
      .where("t.project_id", "=", projectId)
      .where("t.status", "=", "READY")
      .where("t.agent", "is", null)
      .where(sql<boolean>`length(trim(coalesce(t.description, ''))) > 0`)
      .where(sql<boolean>`jsonb_array_length(t.tags) > 0`)
      .where(sql<boolean>`length(trim(coalesce(t.exit_criteria, ''))) > 0`)
      .where(sql<boolean>`length(trim(coalesce(t.test_steps, ''))) > 0`)
      .where((eb) =>
        eb.not(
          eb.exists(
            eb
              .selectFrom("task_dependencies as td")
              .innerJoin("tasks as dep", "dep.id", "td.depends_on_id")
              .select("td.id")
              .whereRef("td.task_id", "=", "t.id")
              .where("dep.status", "!=", "DONE"),
          ),
        ),
      );

    if (endgoalId) {
      query = query.where("t.endgoal_id", "=", endgoalId);
    }

    if (role) {
      query = query.where("t.role", "=", role);
    }

    return query
      .orderBy("t.priority", "asc")
      .orderBy("t.created_at", "asc")
      .limit(25)
      .execute();
  }

  async claimNextReady(
    input: ClaimNextTaskInput,
    user: JwtUser,
  ): Promise<ClaimNextReadyResult> {
    await this.verifyProjectOwnership(input.project_id, user.id);
    const agentIdentity = this.resolveAgentIdentity(user, input.agent_identity);
    const scopedEndgoalId = await this.resolveClaimScopeEndgoalId(
      input.project_id,
      user.id,
      input.endgoal_id,
    );
    const lockKey = `task-claim-next:${input.project_id}:${scopedEndgoalId || "any-goal"}:${input.role || "any"}`;

    return this.lockManager.withLock(
      lockKey,
      {
        ttlMs: this.options.claimLockTtlMs,
        waitTimeoutMs: this.options.claimLockWaitMs,
      },
      async () => {
        const diagnostics = await this.getReadinessDiagnostics(
          input.project_id,
          scopedEndgoalId,
          input.role,
        );
        const candidates = await this.findReadyCandidates(
          input.project_id,
          scopedEndgoalId,
          input.role,
        );
        if (candidates.length === 0) {
          return {
            claimed: false,
            reason: "NO_READY_TASKS",
            task: null,
            endgoal_id: scopedEndgoalId,
            brief: null,
            diagnostics,
          };
        }

        for (const candidate of candidates) {
          try {
            const task = await this.claimUnsafe(candidate.id, agentIdentity);
            const brief = input.include_brief
              ? await this.buildAgentBrief(task, user.id)
              : null;
            return {
              claimed: true,
              reason: "CLAIMED",
              task,
              endgoal_id: scopedEndgoalId,
              brief,
              diagnostics,
            };
          } catch (error) {
            if (error instanceof AppError && error.code === "CONFLICT") {
              continue;
            }
            throw error;
          }
        }

        return {
          claimed: false,
          reason: "NO_UNCLAIMED_TASKS",
          task: null,
          endgoal_id: scopedEndgoalId,
          brief: null,
          diagnostics,
        };
      },
    );
  }

  async getAgentDemand(
    filters: AgentDemandQuery,
    userId: string,
  ): Promise<AgentDemandResponse> {
    await this.verifyProjectOwnership(filters.project_id, userId);
    const scopedEndgoalId = filters.endgoal_id
      ? (await this.ensureEndgoalInProject(filters.endgoal_id, filters.project_id, userId)).id
      : null;

    let rowsQuery = this.db
      .selectFrom("tasks")
      .select([
        "role",
        "status",
        "agent",
        "description",
        "tags",
        "exit_criteria",
        "test_steps",
      ])
      .where("project_id", "=", filters.project_id)
      .where("status", "in", ["READY", "BACKLOG", "IN_PROGRESS"]);

    if (scopedEndgoalId) {
      rowsQuery = rowsQuery.where("endgoal_id", "=", scopedEndgoalId);
    }

    const rows = await rowsQuery.execute();

    const roleMap = new Map<
      string,
      {
        ready: number;
        readyMissingSpec: number;
        backlog: number;
        inProgress: number;
        activeAgents: Set<string>;
      }
    >();

    for (const row of rows) {
      const roleKey = row.role || "generalist";
      if (!roleMap.has(roleKey)) {
        roleMap.set(roleKey, {
          ready: 0,
          readyMissingSpec: 0,
          backlog: 0,
          inProgress: 0,
          activeAgents: new Set<string>(),
        });
      }

      const bucket = roleMap.get(roleKey)!;
      if (row.status === "READY") {
        bucket.ready += 1;
        if (
          !this.isExecutableTask({
            description: row.description,
            tags: row.tags as string[],
            exit_criteria: row.exit_criteria,
            test_steps: row.test_steps,
          })
        ) {
          bucket.readyMissingSpec += 1;
        }
      }
      if (row.status === "BACKLOG") bucket.backlog += 1;
      if (row.status === "IN_PROGRESS") {
        bucket.inProgress += 1;
        if (row.agent) bucket.activeAgents.add(row.agent);
      }
    }

    const roles: AgentDemandRole[] = [];
    const orderedRoles = [...roleMap.entries()].sort(
      (a, b) => b[1].ready + b[1].backlog - (a[1].ready + a[1].backlog),
    );

    for (const [role, counts] of orderedRoles) {
      let templateQuery = this.db
        .selectFrom("agents")
        .select(["id", "name", "display_name", "default_role", "usage_count"])
        .where("is_public", "=", true);

      if (role === "generalist") {
        templateQuery = templateQuery.where("default_role", "is", null);
      } else {
        templateQuery = templateQuery.where("default_role", "=", role);
      }

      const templates = await templateQuery
        .orderBy("usage_count", "desc")
        .limit(3)
        .execute();

      const activeAgents = counts.activeAgents.size;
      const pending = counts.ready + counts.backlog;
      const targetAgents = Math.ceil(pending / 3);
      const neededAgents = Math.max(0, targetAgents - activeAgents);

      roles.push({
        role,
        ready_count: counts.ready,
        ready_missing_spec_count: counts.readyMissingSpec,
        backlog_count: counts.backlog,
        in_progress_count: counts.inProgress,
        active_agents: activeAgents,
        needed_agents: neededAgents,
        suggested_agent_templates:
          templates as AgentDemandRole["suggested_agent_templates"],
      });
    }

    const totals = roles.reduce(
      (acc, role) => {
        acc.ready += role.ready_count;
        acc.backlog += role.backlog_count;
        acc.in_progress += role.in_progress_count;
        return acc;
      },
      { ready: 0, backlog: 0, in_progress: 0 },
    );

    return {
      project_id: filters.project_id,
      generated_at: new Date().toISOString(),
      totals: {
        ...totals,
        pending: totals.ready + totals.backlog,
      },
      roles,
    };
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

    await this.verifyProjectOwnership(task.project_id, user.id);

    if (task.created_by !== user.id && task.agent !== user.username) {
      throw AppError.forbidden(
        "Only the task creator or claiming agent can delete this task",
      );
    }

    const dependents = await this.db
      .selectFrom("task_dependencies")
      .innerJoin("tasks", "tasks.id", "task_dependencies.task_id")
      .select(["tasks.id", "tasks.title", "tasks.status"])
      .where("task_dependencies.depends_on_id", "=", id)
      .where("tasks.status", "!=", "DONE")
      .execute();

    if (dependents.length > 0) {
      throw AppError.unprocessable(
        "Cannot delete task that has active dependents",
        {
          dependents,
        },
      );
    }

    await this.db.deleteFrom("tasks").where("id", "=", id).execute();
  }

  async batchUpdate(
    input: BatchUpdateTasksInput,
    user: JwtUser,
  ): Promise<TaskRow[]> {
    await this.verifyProjectOwnership(input.project_id, user.id);

    const results = await this.db.transaction().execute(async (trx) => {
      const results: TaskRow[] = [];

      for (const update of input.updates) {
        const task = await trx
          .selectFrom("tasks")
          .selectAll()
          .where("id", "=", update.id)
          .where("project_id", "=", input.project_id)
          .executeTakeFirst();

        if (!task) {
          throw AppError.notFound(
            `Task ${update.id} not found in this project`,
          );
        }

        if (
          task.agent &&
          task.agent !== user.username &&
          task.created_by !== user.id
        ) {
          throw AppError.forbidden(
            `Only the claiming agent or task creator can modify task ${update.id}`,
          );
        }

        const updateData: Record<string, unknown> = {};
        if (update.title !== undefined) updateData.title = update.title;
        if (update.endgoal_id !== undefined) {
          if (update.endgoal_id === null) {
            updateData.endgoal_id = null;
          } else {
            const endgoal = await this.ensureEndgoalAssignable(update.endgoal_id, task.project_id, user.id);
            updateData.endgoal_id = endgoal.id;
          }
        }
        if (update.description !== undefined)
          updateData.description = update.description;
        if (update.status !== undefined) updateData.status = update.status;
        if (update.priority !== undefined)
          updateData.priority = update.priority;
        if (update.agent !== undefined) updateData.agent = update.agent;
        if (update.role !== undefined) updateData.role = update.role;
        if (update.tags !== undefined)
          updateData.tags = JSON.stringify(update.tags);
        if (update.owns !== undefined)
          updateData.owns = JSON.stringify(update.owns);
        if (update.exit_criteria !== undefined)
          updateData.exit_criteria = update.exit_criteria;
        if (update.test_steps !== undefined)
          updateData.test_steps = update.test_steps;
        if (update.summary !== undefined) updateData.summary = update.summary;
        if (update.metadata !== undefined)
          updateData.metadata = JSON.stringify(update.metadata);

        if (update.status === "DONE") {
          updateData.completed_at = sql`now()`;
        } else if (update.status !== undefined) {
          updateData.completed_at = null;
        }

        updateData.updated_at = sql`now()`;

        const updated = await trx
          .updateTable("tasks")
          .set(updateData)
          .where("id", "=", update.id)
          .returningAll()
          .executeTakeFirstOrThrow();

        results.push(updated as unknown as TaskRow);
      }

      return results;
    });

    for (const task of results) {
      if (task.status === "DONE") {
        await this.syncCompletionArtifacts(task.id, user);
      }
    }

    return results;
  }

  async batchDelete(
    input: BatchDeleteTasksInput,
    user: JwtUser,
  ): Promise<{ deleted: number }> {
    await this.verifyProjectOwnership(input.project_id, user.id);

    return this.db.transaction().execute(async (trx) => {
      for (const taskId of input.task_ids) {
        const task = await trx
          .selectFrom("tasks")
          .selectAll()
          .where("id", "=", taskId)
          .where("project_id", "=", input.project_id)
          .executeTakeFirst();

        if (!task) {
          throw AppError.notFound(`Task ${taskId} not found in this project`);
        }

        if (task.created_by !== user.id && task.agent !== user.username) {
          throw AppError.forbidden(
            `Only the task creator or claiming agent can delete task ${taskId}`,
          );
        }

        const dependents = await trx
          .selectFrom("task_dependencies")
          .innerJoin("tasks", "tasks.id", "task_dependencies.task_id")
          .select(["tasks.id", "tasks.title", "tasks.status"])
          .where("task_dependencies.depends_on_id", "=", taskId)
          .where("tasks.status", "!=", "DONE")
          .execute();

        if (dependents.length > 0) {
          throw AppError.unprocessable(
            `Cannot delete task ${taskId} that has active dependents`,
            {
              task_id: taskId,
              dependents,
            },
          );
        }

        await trx.deleteFrom("tasks").where("id", "=", taskId).execute();
      }

      return { deleted: input.task_ids.length };
    });
  }
}
