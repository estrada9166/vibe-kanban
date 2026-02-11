import type {
  Agent,
  CreateAgentInput,
  UpdateAgentInput,
  AgentFilters,
  PaginatedResponse,
} from "@/lib/types";
import { apiClient } from "./client";

export const agentsApi = {
  list: (filters?: AgentFilters) =>
    apiClient.get<PaginatedResponse<Agent>>("/api/agents", filters as Record<string, string | string[] | number | boolean | undefined>),

  get: (id: string) =>
    apiClient.get<Agent>(`/api/agents/${id}`),

  create: (input: CreateAgentInput) =>
    apiClient.post<Agent>("/api/agents", input),

  update: (id: string, input: UpdateAgentInput) =>
    apiClient.patch<Agent>(`/api/agents/${id}`, input),

  delete: (id: string) =>
    apiClient.delete<void>(`/api/agents/${id}`),

  pull: (id: string) =>
    apiClient.post<Agent>(`/api/agents/${id}/pull`),

  gallery: () =>
    apiClient.get<Agent[]>("/api/agents/gallery"),
};
