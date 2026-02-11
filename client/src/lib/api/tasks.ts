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
    apiClient.get<Task>(`/api/tasks/${taskId}`),

  create: (input: CreateTaskInput) =>
    apiClient.post<Task>("/api/tasks", input),

  update: (taskId: string, input: UpdateTaskInput) =>
    apiClient.patch<Task>(`/api/tasks/${taskId}`, input),

  updateStatus: (taskId: string, status: TaskStatus) =>
    apiClient.patch<Task>(`/api/tasks/${taskId}`, { status }),

  claim: (taskId: string) =>
    apiClient.post<Task>(`/api/tasks/${taskId}/claim`),

  delete: (taskId: string) =>
    apiClient.delete<void>(`/api/tasks/${taskId}`),
};
