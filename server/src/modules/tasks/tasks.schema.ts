import { z } from "zod";
import { zodToJsonSchema } from "zod-to-json-schema";
import { TASK_STATUSES } from "../../shared/constants.js";

const taskItemSchema = z.object({
  title: z.string().min(1).max(500),
  endgoal_id: z.string().uuid().optional(),
  description: z.string().max(10_000).optional(),
  status: z.enum(TASK_STATUSES).optional(),
  priority: z.number().int().min(1).max(5).optional(),
  role: z.string().max(100).optional(),
  tags: z.array(z.string().trim().min(1).max(64)).max(30).optional(),
  owns: z.array(z.string()).optional(),
  exit_criteria: z.string().max(5_000).optional(),
  test_steps: z.string().max(5_000).optional(),
  depends_on: z.array(z.string()).max(20).optional(), // UUIDs or {{index}} placeholders
});

export const createTasksSchema = z.object({
  project_id: z.string().uuid(),
  endgoal_id: z.string().uuid().optional(),
  tasks: z.array(taskItemSchema).min(1).max(50),
});

export const updateTaskSchema = z.object({
  title: z.string().min(1).max(500).optional(),
  endgoal_id: z.string().uuid().nullable().optional(),
  description: z.string().max(10_000).optional(),
  status: z.enum(TASK_STATUSES).optional(),
  priority: z.number().int().min(1).max(5).optional(),
  agent: z.string().max(100).nullable().optional(),
  role: z.string().max(100).optional(),
  tags: z.array(z.string().trim().min(1).max(64)).max(30).optional(),
  owns: z.array(z.string()).optional(),
  exit_criteria: z.string().max(5_000).optional(),
  test_steps: z.string().max(5_000).optional(),
  summary: z.string().max(5_000).optional(),
  metadata: z.record(z.unknown()).optional(),
});

export const listTasksQuerySchema = z.object({
  project_id: z.string().uuid(),
  endgoal_id: z.string().uuid().optional(),
  status: z.union([z.string(), z.array(z.string())]).optional(), // comma-separated or repeated query param
  role: z.string().optional(),
  tag: z.union([z.string(), z.array(z.string())]).optional(),
  agent: z.string().optional(),
  priority: z.string().optional(),
  search: z.string().optional(),
  page: z.string().optional(),
  per_page: z.string().optional(),
  sort_by: z.enum(["created_at", "updated_at", "priority", "status", "title"]).optional(),
  sort_order: z.enum(["asc", "desc"]).optional(),
  view: z.enum(["full", "compact", "agent"]).optional(),
  format: z.enum(["objects", "matrix"]).optional(),
  fields: z.string().optional(), // comma-separated column names for field selection
  short_columns: z.enum(["true", "false"]).optional(), // abbreviated column names in matrix
  truncate: z.string().optional(), // max length for long text fields
});

export const claimTaskSchema = z.object({
  agent_identity: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "agent_identity must be a lowercase slug")
    .optional(),
});

export const claimNextTaskSchema = z.object({
  project_id: z.string().uuid(),
  endgoal_id: z.string().uuid().optional(),
  role: z.string().trim().min(1).max(100).optional(),
  include_brief: z.boolean().optional(),
  agent_identity: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "agent_identity must be a lowercase slug")
    .optional(),
});

export const agentDemandQuerySchema = z.object({
  project_id: z.string().uuid(),
  endgoal_id: z.string().uuid().optional(),
});

const batchUpdateItemSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(1).max(500).optional(),
  endgoal_id: z.string().uuid().nullable().optional(),
  description: z.string().max(10_000).optional(),
  status: z.enum(TASK_STATUSES).optional(),
  priority: z.number().int().min(1).max(5).optional(),
  agent: z.string().max(100).nullable().optional(),
  role: z.string().max(100).optional(),
  tags: z.array(z.string().trim().min(1).max(64)).max(30).optional(),
  owns: z.array(z.string()).optional(),
  exit_criteria: z.string().max(5_000).optional(),
  test_steps: z.string().max(5_000).optional(),
  summary: z.string().max(5_000).optional(),
  metadata: z.record(z.unknown()).optional(),
});

export const batchUpdateTasksSchema = z.object({
  project_id: z.string().uuid(),
  updates: z.array(batchUpdateItemSchema).min(1).max(50),
});

export const batchDeleteTasksSchema = z.object({
  project_id: z.string().uuid(),
  task_ids: z.array(z.string().uuid()).min(1).max(50),
});

export type CreateTasksInput = z.infer<typeof createTasksSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type ListTasksQuery = z.infer<typeof listTasksQuerySchema>;
export type ClaimTaskInput = z.infer<typeof claimTaskSchema>;
export type ClaimNextTaskInput = z.infer<typeof claimNextTaskSchema>;
export type AgentDemandQuery = z.infer<typeof agentDemandQuerySchema>;
export type BatchUpdateTasksInput = z.infer<typeof batchUpdateTasksSchema>;
export type BatchDeleteTasksInput = z.infer<typeof batchDeleteTasksSchema>;

export const createTasksJsonSchema = zodToJsonSchema(createTasksSchema, "CreateTasksInput");
export const updateTaskJsonSchema = zodToJsonSchema(updateTaskSchema, "UpdateTaskInput");
export const claimTaskJsonSchema = zodToJsonSchema(claimTaskSchema, "ClaimTaskInput");
export const claimNextTaskJsonSchema = zodToJsonSchema(claimNextTaskSchema, "ClaimNextTaskInput");
export const batchUpdateTasksJsonSchema = zodToJsonSchema(batchUpdateTasksSchema, "BatchUpdateTasksInput");
export const batchDeleteTasksJsonSchema = zodToJsonSchema(batchDeleteTasksSchema, "BatchDeleteTasksInput");
