import { z } from "zod";
import { zodToJsonSchema } from "zod-to-json-schema";

export const createAgentSchema = z.object({
  name: z
    .string()
    .min(1)
    .max(100)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Must be a lowercase slug (e.g. 'my-agent')"),
  display_name: z.string().min(1).max(255),
  description: z.string().min(1).max(2_000),
  system_prompt: z.string().min(1).max(50_000),
  capabilities: z.array(z.string().max(100)).max(30).default([]),
  default_role: z.string().max(100).optional(),
  category: z.string().max(100).optional(),
  is_public: z.boolean().default(false),
  metadata: z.record(z.unknown()).optional(),
});

export const updateAgentSchema = createAgentSchema.partial();

export const listAgentsQuerySchema = z.object({
  category: z.string().optional(),
  is_public: z.enum(["true", "false"]).optional(),
  search: z.string().optional(),
  page: z.string().optional(),
  per_page: z.string().optional(),
  format: z.enum(["objects", "matrix"]).optional(),
  fields: z.string().optional(),
  short_columns: z.enum(["true", "false"]).optional(),
  truncate: z.string().optional(),
});

export const spawnAgentSchema = z.object({
  project_id: z.string().uuid(),
  instance_name: z
    .string()
    .trim()
    .min(3)
    .max(100)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "instance_name must be a lowercase slug")
    .optional(),
  role_override: z.string().trim().min(1).max(100).optional(),
  permissions: z.array(z.string().max(50)).max(20).optional(),
  expires_in_hours: z.number().int().min(1).max(720).optional(),
});

export type CreateAgentInput = z.infer<typeof createAgentSchema>;
export type UpdateAgentInput = z.infer<typeof updateAgentSchema>;
export type ListAgentsQuery = z.infer<typeof listAgentsQuerySchema>;
export type SpawnAgentInput = z.infer<typeof spawnAgentSchema>;

export const createAgentJsonSchema = zodToJsonSchema(createAgentSchema, "CreateAgentInput");
export const updateAgentJsonSchema = zodToJsonSchema(updateAgentSchema, "UpdateAgentInput");
export const listAgentsQueryJsonSchema = zodToJsonSchema(listAgentsQuerySchema, "ListAgentsQuery");
export const spawnAgentJsonSchema = zodToJsonSchema(spawnAgentSchema, "SpawnAgentInput");
