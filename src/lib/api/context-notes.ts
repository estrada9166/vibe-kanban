import type {
  ContextNote,
  CreateContextNoteInput,
  UpdateContextNoteInput,
  ContextNoteFilters,
  PaginatedResponse,
} from "@/lib/types";
import { apiClient } from "./client";

export const contextNotesApi = {
  list: (filters?: ContextNoteFilters) =>
    apiClient.get<PaginatedResponse<ContextNote>>(
      "/api/context-notes",
      filters as Record<string, string | string[] | number | boolean | undefined>
    ),

  get: (id: string) =>
    apiClient.get<{ data: ContextNote }>(`/api/context-notes/${id}`).then((res) => res.data),

  create: (input: CreateContextNoteInput) =>
    apiClient.post<{ data: ContextNote }>("/api/context-notes", input).then((res) => res.data),

  update: (id: string, input: UpdateContextNoteInput) =>
    apiClient.patch<{ data: ContextNote }>(`/api/context-notes/${id}`, input).then((res) => res.data),

  delete: (id: string) =>
    apiClient.delete<void>(`/api/context-notes/${id}`),
};
