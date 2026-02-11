import type {
  Task,
  TaskStatus,
  CreateTaskInput,
  UpdateTaskInput,
  TaskFilters,
  PaginatedResponse,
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

  claim: (taskId: string) =>
    apiClient.post<{ data: Task }>(`/api/tasks/${taskId}/claim`).then((res) => res.data),

  delete: (taskId: string) =>
    apiClient.delete<void>(`/api/tasks/${taskId}`),
};
