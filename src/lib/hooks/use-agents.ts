"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { CreateAgentInput, UpdateAgentInput, AgentFilters, SpawnAgentInput } from "@/lib/types";
import { agentsApi } from "@/lib/api";

export const agentKeys = {
  all: ["agents"] as const,
  lists: () => [...agentKeys.all, "list"] as const,
  list: (filters?: AgentFilters) => [...agentKeys.lists(), filters] as const,
  details: () => [...agentKeys.all, "detail"] as const,
  detail: (id: string) => [...agentKeys.details(), id] as const,
  gallery: () => [...agentKeys.all, "gallery"] as const,
};

export function useAgents(filters?: AgentFilters) {
  return useQuery({
    queryKey: agentKeys.list(filters),
    queryFn: () => agentsApi.list(filters),
  });
}

export function useAgent(id: string) {
  return useQuery({
    queryKey: agentKeys.detail(id),
    queryFn: () => agentsApi.get(id),
    enabled: !!id,
  });
}

export function useAgentGallery() {
  return useQuery({
    queryKey: agentKeys.gallery(),
    queryFn: () => agentsApi.gallery(),
  });
}

export function useCreateAgent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateAgentInput) => agentsApi.create(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: agentKeys.lists() });
    },
  });
}

export function useUpdateAgent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateAgentInput }) =>
      agentsApi.update(id, input),
    onSuccess: (data) => {
      queryClient.setQueryData(agentKeys.detail(data.id), data);
      queryClient.invalidateQueries({ queryKey: agentKeys.lists() });
    },
  });
}

export function usePullAgent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => agentsApi.pull(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: agentKeys.lists() });
      queryClient.invalidateQueries({ queryKey: agentKeys.gallery() });
    },
  });
}

export function useDeleteAgent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => agentsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: agentKeys.lists() });
    },
  });
}

export function useSpawnAgent() {
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: SpawnAgentInput }) =>
      agentsApi.spawn(id, input),
  });
}
