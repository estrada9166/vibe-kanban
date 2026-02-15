import { z } from "zod";
import { zodToJsonSchema } from "zod-to-json-schema";
import { SEVERITY_LEVELS } from "../../shared/constants.js";

export const createRuleSchema = z.object({
  content: z.string().min(1).max(5_000),
  category: z.string().max(100).optional(),
  severity: z.enum(SEVERITY_LEVELS).default("info"),
  project_id: z.string().uuid().optional(),
});

export const updateRuleSchema = z.object({
  content: z.string().min(1).max(5_000).optional(),
  category: z.string().max(100).optional(),
  severity: z.enum(SEVERITY_LEVELS).optional(),
  is_active: z.boolean().optional(),
});

export const listRulesQuerySchema = z.object({
  project_id: z.string().uuid().optional(),
  category: z.string().optional(),
  severity: z.enum(SEVERITY_LEVELS).optional(),
  is_active: z.enum(["true", "false"]).optional(),
  view: z.enum(["full", "agent"]).optional(),
  page: z.string().optional(),
  per_page: z.string().optional(),
  format: z.enum(["objects", "matrix"]).optional(),
  fields: z.string().optional(),
  short_columns: z.enum(["true", "false"]).optional(),
  truncate: z.string().optional(),
});

export type CreateRuleInput = z.infer<typeof createRuleSchema>;
export type UpdateRuleInput = z.infer<typeof updateRuleSchema>;
export type ListRulesQuery = z.infer<typeof listRulesQuerySchema>;

export const createRuleJsonSchema = zodToJsonSchema(createRuleSchema, "CreateRuleInput");
export const updateRuleJsonSchema = zodToJsonSchema(updateRuleSchema, "UpdateRuleInput");
