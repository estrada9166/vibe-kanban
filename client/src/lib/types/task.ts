export type TaskStatus = "BACKLOG" | "READY" | "IN_PROGRESS" | "REVIEW" | "DONE";

export interface Task {
  id: string;
  project_id: string;
  endgoal_id: string | null;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: number; // 1-5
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
  // Populated via joins
  dependencies?: TaskDependency[];
  dependents?: TaskDependency[];
  conversation_summaries?: {
    id: string;
    title: string;
    content: string;
    created_at: string;
    updated_at: string;
  }[];
}

export interface TaskDependency {
  id: string;
  task_id: string;
  depends_on_id: string;
  created_at: string;
}

export interface CreateTaskInput {
  project_id: string;
  endgoal_id?: string;
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: number;
  agent?: string;
  role?: string;
  tags?: string[];
  owns?: string[];
  exit_criteria?: string;
  test_steps?: string;
  depends_on?: string[];
}

export interface UpdateTaskInput {
  title?: string;
  endgoal_id?: string | null;
  description?: string | null;
  status?: TaskStatus;
  priority?: number;
  agent?: string | null;
  role?: string | null;
  tags?: string[];
  owns?: string[];
  exit_criteria?: string | null;
  test_steps?: string | null;
  summary?: string | null;
  metadata?: Record<string, unknown>;
}

export interface TaskFilters {
  project_id?: string;
  endgoal_id?: string;
  status?: TaskStatus | TaskStatus[];
  priority?: number;
  agent?: string;
  role?: string;
  tag?: string | string[];
  search?: string;
  page?: number;
  per_page?: number;
  view?: "full" | "compact" | "agent";
  format?: "objects" | "matrix";
  sort_by?: "created_at" | "updated_at" | "priority" | "status" | "title";
  sort_order?: "asc" | "desc";
}

export interface ClaimTaskInput {
  agent_identity?: string;
}

export interface ClaimNextTaskInput {
  project_id: string;
  endgoal_id?: string;
  role?: string;
  agent_identity?: string;
  include_brief?: boolean;
}

export interface TaskReadinessDiagnostics {
  ready_total: number;
  ready_executable: number;
  ready_missing_spec: number;
  missing_fields_required: ("description" | "tags" | "exit_criteria" | "test_steps")[];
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
  task: Task;
  generated_at: string;
  quality: {
    executable: boolean;
    missing_fields: ("description" | "tags" | "exit_criteria" | "test_steps")[];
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

export interface ClaimNextTaskResult {
  claimed: boolean;
  reason: "CLAIMED" | "NO_READY_TASKS" | "NO_UNCLAIMED_TASKS";
  task: Task | null;
  endgoal_id?: string | null;
  brief?: AgentExecutionBrief | null;
  diagnostics?: TaskReadinessDiagnostics;
}

export interface AgentDemandRole {
  role: string;
  ready_count: number;
  ready_missing_spec_count?: number;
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

export interface AgentDemand {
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
