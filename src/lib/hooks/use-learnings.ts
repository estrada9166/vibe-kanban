"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { CreateLearningInput, CreateRuleInput, UpdateRuleInput } from "@/lib/types";
import { learningsApi, rulesApi } from "@/lib/api";

export const learningKeys = {
  all: ["learnings"] as const,
  lists: () => [...learningKeys.all, "list"] as const,
  list: (filters?: Record<string, unknown>) => [...learningKeys.lists(), filters] as const,
  detail: (id: string) => [...learningKeys.all, "detail", id] as const,
};

export const ruleKeys = {
  all: ["rules"] as const,
  lists: () => [...ruleKeys.all, "list"] as const,
  list: (filters?: Record<string, unknown>) => [...ruleKeys.lists(), filters] as const,
  detail: (id: string) => [...ruleKeys.all, "detail", id] as const,
};

export function useLearnings(filters?: {
  project_id?: string;
  agent?: string;
  tag?: string | string[];
  since?: string;
  search?: string;
  page?: number;
  per_page?: number;
}) {
  return useQuery({
    queryKey: learningKeys.list(filters),
    queryFn: () => learningsApi.list(filters),
  });
}

export function useCreateLearning() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateLearningInput) => learningsApi.create(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: learningKeys.lists() });
    },
  });
}

export function useDeleteLearning() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => learningsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: learningKeys.lists() });
    },
  });
}

export function useRules(filters?: {
  project_id?: string;
  category?: string;
  severity?: string;
  is_active?: boolean;
  page?: number;
  per_page?: number;
}) {
  return useQuery({
    queryKey: ruleKeys.list(filters),
    queryFn: () => rulesApi.list(filters),
  });
}

export function useCreateRule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateRuleInput) => rulesApi.create(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ruleKeys.lists() });
    },
  });
}

export function useUpdateRule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateRuleInput }) =>
      rulesApi.update(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ruleKeys.lists() });
    },
  });
}

export function useDeleteRule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => rulesApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ruleKeys.lists() });
    },
  });
}
