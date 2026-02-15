import { z } from "zod";
import { zodToJsonSchema } from "zod-to-json-schema";

export const createLearningSchema = z.object({
  content: z.string().min(1).max(10_000),
  tags: z.array(z.string().trim().min(1).max(64)).max(20).default([]),
  project_id: z.string().uuid().optional(),
  source: z.string().max(255).optional(),
});

export const listLearningsQuerySchema = z.object({
  agent: z.string().optional(),
  tag: z.union([z.string(), z.array(z.string())]).optional(),
  project_id: z.string().uuid().optional(),
  since: z.string().optional(), // ISO date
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

export type CreateLearningInput = z.infer<typeof createLearningSchema>;
export type ListLearningsQuery = z.infer<typeof listLearningsQuerySchema>;

export const createLearningJsonSchema = zodToJsonSchema(createLearningSchema, "CreateLearningInput");
