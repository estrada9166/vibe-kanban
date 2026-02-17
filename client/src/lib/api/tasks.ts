import type {
  Task,
  TaskStatus,
  CreateTaskInput,
  UpdateTaskInput,
  TaskFilters,
  PaginatedResponse,
  ClaimTaskInput,
  ClaimNextTaskInput,
  ClaimNextTaskResult,
  AgentDemand,
  AgentExecutionBrief,
} from "@/lib/types";
import { apiClient } from "./client";

export const tasksApi = {
  list: (filters?: TaskFilters) =>
    apiClient.get<PaginatedResponse<Task>>("/api/tasks", filters as Record<string, string | string[] | number | boolean | undefined>),

  get: (taskId: string) =>
    apiClient.get<{ data: Task }>(`/api/tasks/${taskId}`).then((res) => res.data),

  create: (input: CreateTaskInput) => {
    const { project_id, ...taskFields } = input;
    return apiClient
      .post<{ data: Task[] }>("/api/tasks", { project_id, tasks: [taskFields] })
      .then((res) => res.data[0]);
  },

  update: (taskId: string, input: UpdateTaskInput) =>
    apiClient.patch<{ data: Task }>(`/api/tasks/${taskId}`, input).then((res) => res.data),

  updateStatus: (taskId: string, status: TaskStatus) =>
    apiClient.patch<{ data: Task }>(`/api/tasks/${taskId}`, { status }).then((res) => res.data),

  claim: (taskId: string, input?: ClaimTaskInput) =>
    apiClient.post<{ data: Task }>(`/api/tasks/${taskId}/claim`, input).then((res) => res.data),

  claimNext: (input: ClaimNextTaskInput) =>
    apiClient.post<{ data: ClaimNextTaskResult }>("/api/tasks/claim-next", input).then((res) => res.data),

  agentBrief: (taskId: string) =>
    apiClient.get<{ data: AgentExecutionBrief }>(`/api/tasks/${taskId}/agent-brief`).then((res) => res.data),

  agentDemand: (projectId: string) =>
    apiClient.get<{ data: AgentDemand }>("/api/tasks/agent-demand", { project_id: projectId }).then((res) => res.data),

  delete: (taskId: string) =>
    apiClient.delete<void>(`/api/tasks/${taskId}`),
};
