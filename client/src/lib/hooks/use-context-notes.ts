"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ContextNoteFilters, CreateContextNoteInput, UpdateContextNoteInput } from "@/lib/types";
import { contextNotesApi } from "@/lib/api";
import { taskKeys } from "./use-tasks";

export const contextNoteKeys = {
  all: ["context-notes"] as const,
  lists: () => [...contextNoteKeys.all, "list"] as const,
  list: (filters?: ContextNoteFilters) => [...contextNoteKeys.lists(), filters] as const,
  detail: (id: string) => [...contextNoteKeys.all, "detail", id] as const,
};

export function useContextNotes(filters?: ContextNoteFilters) {
  return useQuery({
    queryKey: contextNoteKeys.list(filters),
    queryFn: () => contextNotesApi.list(filters),
  });
}

export function useCreateContextNote() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateContextNoteInput) => contextNotesApi.create(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: contextNoteKeys.lists() });
      queryClient.invalidateQueries({ queryKey: taskKeys.details() });
      queryClient.invalidateQueries({ queryKey: taskKeys.lists() });
    },
  });
}

export function useUpdateContextNote() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateContextNoteInput }) =>
      contextNotesApi.update(id, input),
    onSuccess: (data) => {
      queryClient.setQueryData(contextNoteKeys.detail(data.id), data);
      queryClient.invalidateQueries({ queryKey: contextNoteKeys.lists() });
      queryClient.invalidateQueries({ queryKey: taskKeys.details() });
    },
  });
}

export function useDeleteContextNote() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => contextNotesApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: contextNoteKeys.lists() });
      queryClient.invalidateQueries({ queryKey: taskKeys.details() });
    },
  });
}
