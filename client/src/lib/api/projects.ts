import { apiClient } from "./client";
import type { PaginationMeta } from "@/lib/types";

export interface Project {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  business_context: string | null;
  llm_business_context: string | null;
  owner_id: string;
  is_active: boolean;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface CreateProjectInput {
  name: string;
  slug?: string;
  description?: string;
}

export interface UpdateProjectInput {
  name?: string;
  slug?: string;
  description?: string | null;
  business_context?: string | null;
  llm_business_context?: string | null;
  metadata?: Record<string, unknown>;
}

export const projectsApi = {
  list: () =>
    apiClient.get<{ data: Project[]; meta: PaginationMeta }>("/api/projects"),

  get: (projectId: string) =>
    apiClient.get<{ data: Project }>(`/api/projects/${projectId}`)
      .then((res) => res.data),

  create: (input: CreateProjectInput) =>
    apiClient.post<{ data: Project }>("/api/projects", input)
      .then((res) => res.data),

  update: (projectId: string, input: UpdateProjectInput) =>
    apiClient.patch<{ data: Project }>(`/api/projects/${projectId}`, input)
      .then((res) => res.data),

  delete: (projectId: string) =>
    apiClient.delete<void>(`/api/projects/${projectId}`),
};
