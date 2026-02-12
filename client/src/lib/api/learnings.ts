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
  list: (filters?: {
    project_id?: string;
    agent?: string;
    tag?: string | string[];
    since?: string;
    search?: string;
    page?: number;
    per_page?: number;
  }) =>
    apiClient.get<PaginatedResponse<Learning>>("/api/learnings", filters as Record<string, string | string[] | number | boolean | undefined>),

  get: (id: string) =>
    apiClient.get<{ data: Learning }>(`/api/learnings/${id}`).then((res) => res.data),

  create: (input: CreateLearningInput) =>
    apiClient.post<{ data: Learning }>("/api/learnings", input).then((res) => res.data),

  delete: (id: string) =>
    apiClient.delete<void>(`/api/learnings/${id}`),
};

export const rulesApi = {
  list: (filters?: {
    project_id?: string;
    category?: string;
    severity?: string;
    is_active?: boolean;
    page?: number;
    per_page?: number;
  }) =>
    apiClient.get<PaginatedResponse<Rule>>("/api/rules", filters as Record<string, string | string[] | number | boolean | undefined>),

  get: (id: string) =>
    apiClient.get<{ data: Rule }>(`/api/rules/${id}`).then((res) => res.data),

  create: (input: CreateRuleInput) =>
    apiClient.post<{ data: Rule }>("/api/rules", input).then((res) => res.data),

  update: (id: string, input: UpdateRuleInput) =>
    apiClient.patch<{ data: Rule }>(`/api/rules/${id}`, input).then((res) => res.data),

  delete: (id: string) =>
    apiClient.delete<void>(`/api/rules/${id}`),
};
