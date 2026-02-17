import { z } from "zod";
import { zodToJsonSchema } from "zod-to-json-schema";
import { ENDGOAL_STATUSES } from "../../shared/constants.js";

export const createEndgoalSchema = z.object({
  project_id: z.string().uuid(),
  title: z.string().trim().min(1).max(255),
  description: z.string().trim().max(20_000).optional(),
  status: z.enum(ENDGOAL_STATUSES).default("DRAFT"),
  acceptance_criteria: z.string().trim().max(20_000).optional(),
  verification_notes: z.string().trim().max(20_000).optional(),
  metadata: z.record(z.unknown()).optional(),
});

export const updateEndgoalSchema = z.object({
  title: z.string().trim().min(1).max(255).optional(),
  description: z.string().trim().max(20_000).nullable().optional(),
  status: z.enum(ENDGOAL_STATUSES).optional(),
  acceptance_criteria: z.string().trim().max(20_000).nullable().optional(),
  verification_notes: z.string().trim().max(20_000).nullable().optional(),
  metadata: z.record(z.unknown()).optional(),
});

export const listEndgoalsQuerySchema = z.object({
  project_id: z.string().uuid().optional(),
  status: z.union([z.string(), z.array(z.string())]).optional(),
  search: z.string().optional(),
  view: z.enum(["full", "agent"]).optional(),
  page: z.string().optional(),
  per_page: z.string().optional(),
  format: z.enum(["objects", "matrix"]).optional(),
  fields: z.string().optional(),
  short_columns: z.enum(["true", "false"]).optional(),
  truncate: z.string().optional(),
});

export type CreateEndgoalInput = z.infer<typeof createEndgoalSchema>;
export type UpdateEndgoalInput = z.infer<typeof updateEndgoalSchema>;
export type ListEndgoalsQuery = z.infer<typeof listEndgoalsQuerySchema>;

export const createEndgoalJsonSchema = zodToJsonSchema(createEndgoalSchema, "CreateEndgoalInput");
export const updateEndgoalJsonSchema = zodToJsonSchema(updateEndgoalSchema, "UpdateEndgoalInput");
