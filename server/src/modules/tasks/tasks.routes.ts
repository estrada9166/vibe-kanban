import type { FastifyInstance } from "fastify";
import { TaskService } from "./tasks.service.js";
import {
  createTasksSchema,
  updateTaskSchema,
  listTasksQuerySchema,
  createTasksJsonSchema,
  updateTaskJsonSchema,
} from "./tasks.schema.js";

export default async function taskRoutes(app: FastifyInstance) {
  const taskService = new TaskService(app.db);

  // All task routes require auth
  app.addHook("onRequest", app.authenticate);

  // POST /tasks — batch create
  app.post("/tasks", {
    schema: {
      tags: ["tasks"],
      summary: "Create tasks (batch)",
      description: "Create one or more tasks. Dependencies can reference other tasks in the batch using {{index}} syntax.",
      security: [{ bearerAuth: [] }],
      body: createTasksJsonSchema,
    },
  }, async (request, reply) => {
    const input = createTasksSchema.parse(request.body);
    const data = await taskService.createTasks(input, request.user);
    return reply.status(201).send({ data });
  });

  // GET /tasks
  app.get("/tasks", {
    schema: {
      tags: ["tasks"],
      summary: "List tasks",
      description: "List tasks for a project with filtering and sorting.",
      security: [{ bearerAuth: [] }],
      querystring: {
        type: "object",
        required: ["project_id"],
        properties: {
          project_id: { type: "string", format: "uuid" },
          status: { type: "string", description: "Comma-separated statuses" },
          role: { type: "string" },
          agent: { type: "string" },
          priority: { type: "string" },
          page: { type: "string" },
          per_page: { type: "string" },
          sort_by: { type: "string", enum: ["created_at", "updated_at", "priority", "status", "title"] },
          sort_order: { type: "string", enum: ["asc", "desc"] },
        },
      },
    },
  }, async (request) => {
    const query = listTasksQuerySchema.parse(request.query);
    return taskService.list(query, request.user.id);
  });

  // GET /tasks/:id
  app.get("/tasks/:id", {
    schema: {
      tags: ["tasks"],
      summary: "Get task details",
      description: "Get a task with its dependencies, blocked_by, and blocks relationships.",
      security: [{ bearerAuth: [] }],
      params: {
        type: "object",
        properties: { id: { type: "string", format: "uuid" } },
        required: ["id"],
      },
    },
  }, async (request) => {
    const { id } = request.params as { id: string };
    const data = await taskService.getById(id, request.user.id);
    return { data };
  });

  // PATCH /tasks/:id
  app.patch("/tasks/:id", {
    schema: {
      tags: ["tasks"],
      summary: "Update a task",
      security: [{ bearerAuth: [] }],
      params: {
        type: "object",
        properties: { id: { type: "string", format: "uuid" } },
        required: ["id"],
      },
      body: updateTaskJsonSchema,
    },
  }, async (request) => {
    const { id } = request.params as { id: string };
    const input = updateTaskSchema.parse(request.body);
    const data = await taskService.update(id, input, request.user);
    return { data };
  });

  // POST /tasks/:id/claim
  app.post("/tasks/:id/claim", {
    schema: {
      tags: ["tasks"],
      summary: "Claim a task",
      description: "Atomically claim an unclaimed task. Sets agent from JWT, status to IN_PROGRESS. Fails if dependencies are not DONE.",
      security: [{ bearerAuth: [] }],
      params: {
        type: "object",
        properties: { id: { type: "string", format: "uuid" } },
        required: ["id"],
      },
    },
  }, async (request) => {
    const { id } = request.params as { id: string };
    const data = await taskService.claim(id, request.user);
    return { data };
  });

  // DELETE /tasks/:id
  app.delete("/tasks/:id", {
    schema: {
      tags: ["tasks"],
      summary: "Delete a task",
      description: "Delete a task. Only the creator or claiming agent can delete. Cannot delete tasks with active dependents.",
      security: [{ bearerAuth: [] }],
      params: {
        type: "object",
        properties: { id: { type: "string", format: "uuid" } },
        required: ["id"],
      },
    },
  }, async (request, reply) => {
    const { id } = request.params as { id: string };
    await taskService.delete(id, request.user);
    return reply.status(204).send();
  });
}
