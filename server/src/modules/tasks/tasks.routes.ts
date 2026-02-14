import type { FastifyInstance } from "fastify";
import { TaskService } from "./tasks.service.js";
import {
  createTasksSchema,
  updateTaskSchema,
  listTasksQuerySchema,
  claimTaskSchema,
  claimNextTaskSchema,
  agentDemandQuerySchema,
  createTasksJsonSchema,
  updateTaskJsonSchema,
  claimNextTaskJsonSchema,
} from "./tasks.schema.js";
import { config } from "../../config/index.js";

export default async function taskRoutes(app: FastifyInstance) {
  const taskService = new TaskService(
    app.db,
    app.lockManager,
    app.log,
    {
      claimLockTtlMs: config.TASK_CLAIM_LOCK_TTL_MS,
      claimLockWaitMs: config.TASK_CLAIM_LOCK_WAIT_MS,
    }
  );

  // All task routes require auth
  app.addHook("onRequest", app.authenticate);

  // POST /tasks — batch create
  app.post("/tasks", {
    config: {
      rateLimit: {
        max: 600,
        timeWindow: "1 minute",
      },
    },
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
          status: { type: "string", description: "Comma-separated statuses or repeated query parameter" },
          role: { type: "string" },
          tag: { type: "string", description: "Comma-separated tags or repeated query parameter" },
          agent: { type: "string" },
          priority: { type: "string" },
          search: { type: "string" },
          page: { type: "string" },
          per_page: { type: "string" },
          sort_by: { type: "string", enum: ["created_at", "updated_at", "priority", "status", "title"] },
          sort_order: { type: "string", enum: ["asc", "desc"] },
          view: { type: "string", enum: ["full", "compact", "agent"] },
          format: { type: "string", enum: ["objects", "matrix"] },
        },
      },
    },
  }, async (request) => {
    const query = listTasksQuerySchema.parse(request.query);
    return taskService.list(query, request.user.id);
  });

  // GET /tasks/agent-demand
  app.get("/tasks/agent-demand", {
    schema: {
      tags: ["tasks"],
      summary: "Get role demand for READY work",
      description: "Returns role-by-role pending demand and recommended public agent templates to scale out.",
      security: [{ bearerAuth: [] }],
      querystring: {
        type: "object",
        required: ["project_id"],
        properties: {
          project_id: { type: "string", format: "uuid" },
        },
      },
    },
  }, async (request) => {
    const query = agentDemandQuerySchema.parse(request.query);
    const data = await taskService.getAgentDemand(query, request.user.id);
    return { data };
  });

  // POST /tasks/claim-next
  app.post("/tasks/claim-next", {
    config: {
      rateLimit: {
        max: 1200,
        timeWindow: "1 minute",
      },
    },
    schema: {
      tags: ["tasks"],
      summary: "Claim next READY task",
      description: "Claims the next highest-priority READY task for a project, optionally filtered by role and custom agent identity.",
      security: [{ bearerAuth: [] }],
      body: claimNextTaskJsonSchema,
    },
  }, async (request) => {
    const input = claimNextTaskSchema.parse(request.body);
    const data = await taskService.claimNextReady(input, request.user);
    return { data };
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
    config: {
      rateLimit: {
        max: 600,
        timeWindow: "1 minute",
      },
    },
    schema: {
      tags: ["tasks"],
      summary: "Claim a task",
      description: "Atomically claim an unclaimed task with Redis-backed lock. Sets status to IN_PROGRESS and agent identity.",
      security: [{ bearerAuth: [] }],
      params: {
        type: "object",
        properties: { id: { type: "string", format: "uuid" } },
        required: ["id"],
      },
    },
  }, async (request) => {
    const { id } = request.params as { id: string };
    const input = claimTaskSchema.parse(request.body ?? {});
    const data = await taskService.claim(id, request.user, input);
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
