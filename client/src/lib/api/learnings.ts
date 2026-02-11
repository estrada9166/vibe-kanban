import type {
  Learning,
  CreateLearningInput,
  Rule,
  CreateRuleInput,
  UpdateRuleInput,
  PaginatedResponse,
} from "@/lib/types";
import { apiClient } from "./client";

export const learningsApi = {
  list: (filters?: { project_id?: string; tags?: string[]; page?: number; limit?: number }) =>
    apiClient.get<PaginatedResponse<Learning>>("/api/learnings", filters as Record<string, string | string[] | number | boolean | undefined>),

  get: (id: string) =>
    apiClient.get<Learning>(`/api/learnings/${id}`),

  create: (input: CreateLearningInput) =>
    apiClient.post<Learning>("/api/learnings", input),

  delete: (id: string) =>
    apiClient.delete<void>(`/api/learnings/${id}`),
};

export const rulesApi = {
  list: (filters?: { project_id?: string; category?: string; severity?: string; is_active?: boolean; page?: number; limit?: number }) =>
    apiClient.get<PaginatedResponse<Rule>>("/api/rules", filters as Record<string, string | string[] | number | boolean | undefined>),

  get: (id: string) =>
    apiClient.get<Rule>(`/api/rules/${id}`),

  create: (input: CreateRuleInput) =>
    apiClient.post<Rule>("/api/rules", input),

  update: (id: string, input: UpdateRuleInput) =>
    apiClient.patch<Rule>(`/api/rules/${id}`, input),

  delete: (id: string) =>
    apiClient.delete<void>(`/api/rules/${id}`),
};
