import { z } from "zod";
import { zodToJsonSchema } from "zod-to-json-schema";

export const createProjectSchema = z.object({
  name: z.string().min(1).max(100),
  slug: z.string().min(1).max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).optional(),
  description: z.string().max(500).optional(),
});

export const updateProjectSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  slug: z.string().min(1).max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).optional(),
  description: z.string().max(500).nullable().optional(),
  business_context: z.string().max(10_000).nullable().optional(),
  llm_business_context: z.string().max(10_000).nullable().optional(),
  metadata: z.record(z.unknown()).optional(),
});

export const listProjectsQuerySchema = z.object({
  page: z.string().optional(),
  per_page: z.string().optional(),
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
export type ListProjectsQuery = z.infer<typeof listProjectsQuerySchema>;

export const createProjectJsonSchema = zodToJsonSchema(createProjectSchema, "CreateProjectInput");
export const updateProjectJsonSchema = zodToJsonSchema(updateProjectSchema, "UpdateProjectInput");
