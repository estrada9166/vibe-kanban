import type {
  Agent,
  CreateAgentInput,
  UpdateAgentInput,
  AgentFilters,
  PaginatedResponse,
  SpawnAgentInput,
  SpawnedAgentRuntime,
} from "@/lib/types";
import { apiClient } from "./client";

export const agentsApi = {
  list: (filters?: AgentFilters) =>
    apiClient.get<PaginatedResponse<Agent>>("/api/agents", filters as Record<string, string | string[] | number | boolean | undefined>),

  get: (id: string) =>
    apiClient.get<{ data: Agent }>(`/api/agents/${id}`).then((res) => res.data),

  create: (input: CreateAgentInput) =>
    apiClient.post<{ data: Agent }>("/api/agents", input).then((res) => res.data),

  update: (id: string, input: UpdateAgentInput) =>
    apiClient.patch<{ data: Agent }>(`/api/agents/${id}`, input).then((res) => res.data),

  delete: (id: string) =>
    apiClient.delete<void>(`/api/agents/${id}`),

  pull: (id: string) =>
    apiClient.post<{ data: Agent }>(`/api/agents/${id}/pull`).then((res) => res.data),

  spawn: (id: string, input: SpawnAgentInput) =>
    apiClient.post<{ data: SpawnedAgentRuntime }>(`/api/agents/${id}/spawn`, input).then((res) => res.data),

  gallery: () =>
    apiClient.get<{ data: Agent[] }>("/api/agents/gallery").then((res) => res.data),
};
