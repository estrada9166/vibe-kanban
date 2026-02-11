export type TaskStatus = "BACKLOG" | "READY" | "IN_PROGRESS" | "REVIEW" | "DONE";

export interface Task {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: number; // 1-5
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
  // Populated via joins
  dependencies?: TaskDependency[];
  dependents?: TaskDependency[];
}

export interface TaskDependency {
  id: string;
  task_id: string;
  depends_on_id: string;
  created_at: string;
}

export interface CreateTaskInput {
  project_id: string;
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: number;
  agent?: string;
  role?: string;
  owns?: string[];
  exit_criteria?: string;
  depends_on?: string[];
}

export interface UpdateTaskInput {
  title?: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: number;
  agent?: string | null;
  role?: string | null;
  owns?: string[];
  exit_criteria?: string | null;
  summary?: string | null;
  metadata?: Record<string, unknown>;
}

export interface TaskFilters {
  project_id?: string;
  status?: TaskStatus | TaskStatus[];
  priority?: number;
  agent?: string;
  role?: string;
  search?: string;
  page?: number;
  per_page?: number;
  sort_by?: "created_at" | "updated_at" | "priority" | "status" | "title";
  sort_order?: "asc" | "desc";
}
