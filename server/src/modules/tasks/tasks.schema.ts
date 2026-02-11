import { z } from "zod";
import { zodToJsonSchema } from "zod-to-json-schema";
import { TASK_STATUSES, PRIORITIES } from "../../shared/constants.js";

const taskItemSchema = z.object({
  title: z.string().min(1).max(500),
  description: z.string().optional(),
  status: z.enum(TASK_STATUSES).optional(),
  priority: z.number().int().min(1).max(5).optional(),
  role: z.string().max(100).optional(),
  owns: z.array(z.string()).optional(),
  exit_criteria: z.string().optional(),
  depends_on: z.array(z.string()).optional(), // UUIDs or {{index}} placeholders
});

export const createTasksSchema = z.object({
  project_id: z.string().uuid(),
  tasks: z.array(taskItemSchema).min(1).max(50),
});

export const updateTaskSchema = z.object({
  title: z.string().min(1).max(500).optional(),
  description: z.string().optional(),
  status: z.enum(TASK_STATUSES).optional(),
  priority: z.number().int().min(1).max(5).optional(),
  agent: z.string().max(100).nullable().optional(),
  role: z.string().max(100).optional(),
  owns: z.array(z.string()).optional(),
  exit_criteria: z.string().optional(),
  summary: z.string().optional(),
  metadata: z.record(z.unknown()).optional(),
});

export const listTasksQuerySchema = z.object({
  project_id: z.string().uuid(),
  status: z.string().optional(), // comma-separated statuses
  role: z.string().optional(),
  agent: z.string().optional(),
  priority: z.string().optional(),
  page: z.string().optional(),
  per_page: z.string().optional(),
  sort_by: z.enum(["created_at", "updated_at", "priority", "status", "title"]).optional(),
  sort_order: z.enum(["asc", "desc"]).optional(),
});

export type CreateTasksInput = z.infer<typeof createTasksSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type ListTasksQuery = z.infer<typeof listTasksQuerySchema>;

export const createTasksJsonSchema = zodToJsonSchema(createTasksSchema, "CreateTasksInput");
export const updateTaskJsonSchema = zodToJsonSchema(updateTaskSchema, "UpdateTaskInput");
