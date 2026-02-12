"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type {
  Task,
  TaskStatus,
  CreateTaskInput,
  UpdateTaskInput,
  TaskFilters,
  PaginatedResponse,
  ClaimTaskInput,
  ClaimNextTaskInput,
} from "@/lib/types";
import { tasksApi } from "@/lib/api";

export const taskKeys = {
  all: ["tasks"] as const,
  lists: () => [...taskKeys.all, "list"] as const,
  list: (filters?: TaskFilters) => [...taskKeys.lists(), filters] as const,
  details: () => [...taskKeys.all, "detail"] as const,
  detail: (id: string) => [...taskKeys.details(), id] as const,
};

export function useTasks(filters?: TaskFilters) {
  return useQuery({
    queryKey: taskKeys.list(filters),
    queryFn: () => tasksApi.list(filters),
    enabled: !!filters?.project_id,
    refetchInterval: 30_000,
  });
}

export function useTask(taskId: string) {
  return useQuery({
    queryKey: taskKeys.detail(taskId),
    queryFn: () => tasksApi.get(taskId),
    enabled: !!taskId,
  });
}

export function useCreateTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateTaskInput) => tasksApi.create(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: taskKeys.lists() });
    },
  });
}

export function useUpdateTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, input }: { taskId: string; input: UpdateTaskInput }) =>
      tasksApi.update(taskId, input),
    onSuccess: (data) => {
      queryClient.setQueryData(taskKeys.detail(data.id), data);
      queryClient.invalidateQueries({ queryKey: taskKeys.lists() });
    },
  });
}

export function useMoveTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, status }: { taskId: string; status: TaskStatus }) =>
      tasksApi.updateStatus(taskId, status),
    onMutate: async ({ taskId, status }) => {
      await queryClient.cancelQueries({ queryKey: taskKeys.lists() });

      const previousQueries = queryClient.getQueriesData<PaginatedResponse<Task>>({
        queryKey: taskKeys.lists(),
      });

      queryClient.setQueriesData<PaginatedResponse<Task>>(
        { queryKey: taskKeys.lists() },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            data: old.data.map((t) =>
              t.id === taskId ? { ...t, status } : t
            ),
          };
        }
      );

      return { previousQueries };
    },
    onError: (_err, _vars, context) => {
      if (context?.previousQueries) {
        for (const [queryKey, data] of context.previousQueries) {
          queryClient.setQueryData(queryKey, data);
        }
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: taskKeys.lists() });
    },
  });
}

export function useClaimTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: string | { taskId: string; payload?: ClaimTaskInput }) => {
      if (typeof input === "string") {
        return tasksApi.claim(input);
      }
      return tasksApi.claim(input.taskId, input.payload);
    },
    onSuccess: (data) => {
      queryClient.setQueryData(taskKeys.detail(data.id), data);
      queryClient.invalidateQueries({ queryKey: taskKeys.lists() });
    },
  });
}

export function useClaimNextTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ClaimNextTaskInput) => tasksApi.claimNext(input),
    onSuccess: (result) => {
      if (result.task) {
        queryClient.setQueryData(taskKeys.detail(result.task.id), result.task);
      }
      queryClient.invalidateQueries({ queryKey: taskKeys.lists() });
    },
  });
}

export function useAgentDemand(projectId?: string) {
  return useQuery({
    queryKey: [...taskKeys.all, "agent-demand", projectId],
    queryFn: () => tasksApi.agentDemand(projectId!),
    enabled: !!projectId,
    refetchInterval: 30_000,
  });
}

export function useDeleteTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (taskId: string) => tasksApi.delete(taskId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: taskKeys.lists() });
    },
  });
}
