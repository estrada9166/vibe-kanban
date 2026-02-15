import { z } from "zod";
import { zodToJsonSchema } from "zod-to-json-schema";
import { CONTEXT_NOTE_TYPES } from "../../shared/constants.js";

export const createContextNoteSchema = z.object({
  title: z.string().trim().min(1).max(255),
  content: z.string().trim().min(1).max(20_000),
  note_type: z.enum(CONTEXT_NOTE_TYPES).default("CONTEXT"),
  project_id: z.string().uuid().optional(),
  task_id: z.string().uuid().optional(),
  tags: z.array(z.string().trim().min(1).max(50)).max(20).default([]),
  metadata: z.record(z.unknown()).optional(),
});

export const updateContextNoteSchema = z.object({
  title: z.string().trim().min(1).max(255).optional(),
  content: z.string().trim().min(1).max(20_000).optional(),
  note_type: z.enum(CONTEXT_NOTE_TYPES).optional(),
  project_id: z.string().uuid().nullable().optional(),
  task_id: z.string().uuid().nullable().optional(),
  tags: z.array(z.string().trim().min(1).max(50)).max(20).optional(),
  metadata: z.record(z.unknown()).optional(),
});

export const listContextNotesQuerySchema = z.object({
  project_id: z.string().uuid().optional(),
  task_id: z.string().uuid().optional(),
  note_type: z.enum(CONTEXT_NOTE_TYPES).optional(),
  tag: z.union([z.string(), z.array(z.string())]).optional(),
  search: z.string().optional(),
  highlight: z.enum(["true", "false"]).optional(),
  view: z.enum(["full", "agent"]).optional(),
  page: z.string().optional(),
  per_page: z.string().optional(),
  format: z.enum(["objects", "matrix"]).optional(),
  fields: z.string().optional(),
  short_columns: z.enum(["true", "false"]).optional(),
  truncate: z.string().optional(),
});

export type CreateContextNoteInput = z.infer<typeof createContextNoteSchema>;
export type UpdateContextNoteInput = z.infer<typeof updateContextNoteSchema>;
export type ListContextNotesQuery = z.infer<typeof listContextNotesQuerySchema>;

export const createContextNoteJsonSchema = zodToJsonSchema(createContextNoteSchema, "CreateContextNoteInput");
export const updateContextNoteJsonSchema = zodToJsonSchema(updateContextNoteSchema, "UpdateContextNoteInput");
