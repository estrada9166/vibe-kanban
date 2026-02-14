import type { FastifyInstance } from "fastify";
import { AgentService } from "./agents.service.js";
import {
  createAgentSchema,
  updateAgentSchema,
  listAgentsQuerySchema,
  spawnAgentSchema,
  createAgentJsonSchema,
  updateAgentJsonSchema,
  spawnAgentJsonSchema,
} from "./agents.schema.js";

export default async function agentRoutes(app: FastifyInstance) {
  const agentService = new AgentService(app.db);

  // GET /agents/gallery — public (must be before /:id)
  app.get("/agents/gallery", {
    schema: {
      tags: ["agents"],
      summary: "Browse public agent templates",
      description: "Returns all public agents ordered by popularity (usage_count).",
    },
  }, async () => {
    const data = await agentService.gallery();
    return { data };
  });

  // GET /agents — AUTH REQUIRED
  app.get("/agents", {
    onRequest: [app.authenticate],
    schema: {
      tags: ["agents"],
      summary: "List agents",
      description: "List agents with optional filtering by category, visibility, and search.",
      security: [{ bearerAuth: [] }],
    },
  }, async (request) => {
    const query = listAgentsQuerySchema.parse(request.query);
    const result = await agentService.list(query, request.user.id);
    return result;
  });

  // GET /agents/:id — AUTH REQUIRED
  app.get("/agents/:id", {
    onRequest: [app.authenticate],
    schema: {
      tags: ["agents"],
      summary: "Get agent details",
      security: [{ bearerAuth: [] }],
      params: {
        type: "object",
        properties: { id: { type: "string", format: "uuid" } },
        required: ["id"],
      },
    },
  }, async (request) => {
    const { id } = request.params as { id: string };
    const data = await agentService.getById(id, request.user.id);
    return { data };
  });

  // POST /agents — AUTH REQUIRED
  app.post("/agents", {
    onRequest: [app.authenticate],
    config: {
      rateLimit: {
        max: 300,
        timeWindow: "1 minute",
      },
    },
    schema: {
      tags: ["agents"],
      summary: "Create a new agent",
      security: [{ bearerAuth: [] }],
      body: createAgentJsonSchema,
    },
  }, async (request, reply) => {
    const input = createAgentSchema.parse(request.body);
    const data = await agentService.create(input, request.user.id);
    return reply.status(201).send({ data });
  });

  // PATCH /agents/:id — AUTH REQUIRED, ownership check
  app.patch("/agents/:id", {
    onRequest: [app.authenticate],
    schema: {
      tags: ["agents"],
      summary: "Update an agent",
      security: [{ bearerAuth: [] }],
      params: {
        type: "object",
        properties: { id: { type: "string", format: "uuid" } },
        required: ["id"],
      },
      body: updateAgentJsonSchema,
    },
  }, async (request) => {
    const { id } = request.params as { id: string };
    const input = updateAgentSchema.parse(request.body);
    const data = await agentService.update(id, input, request.user.id);
    return { data };
  });

  // DELETE /agents/:id — AUTH REQUIRED, ownership check
  app.delete("/agents/:id", {
    onRequest: [app.authenticate],
    schema: {
      tags: ["agents"],
      summary: "Delete an agent",
      security: [{ bearerAuth: [] }],
      params: {
        type: "object",
        properties: { id: { type: "string", format: "uuid" } },
        required: ["id"],
      },
    },
  }, async (request, reply) => {
    const { id } = request.params as { id: string };
    await agentService.delete(id, request.user.id);
    return reply.status(204).send();
  });

  // POST /agents/:id/pull — AUTH REQUIRED
  app.post("/agents/:id/pull", {
    onRequest: [app.authenticate],
    config: {
      rateLimit: {
        max: 600,
        timeWindow: "1 minute",
      },
    },
    schema: {
      tags: ["agents"],
      summary: "Pull a public agent",
      description: "Get the full agent definition including system prompt. Increments usage count.",
      security: [{ bearerAuth: [] }],
      params: {
        type: "object",
        properties: { id: { type: "string", format: "uuid" } },
        required: ["id"],
      },
    },
  }, async (request) => {
    const { id } = request.params as { id: string };
    const data = await agentService.pull(id, request.user.id);
    return { data };
  });

  // POST /agents/:id/spawn — AUTH REQUIRED
  app.post("/agents/:id/spawn", {
    onRequest: [app.authenticate],
    config: {
      rateLimit: {
        max: 600,
        timeWindow: "1 minute",
      },
    },
    schema: {
      tags: ["agents"],
      summary: "Spawn a runtime identity for an agent type",
      description: "Creates a role-ready runtime payload so you can run another worker instance of this agent on another machine.",
      security: [{ bearerAuth: [] }],
      params: {
        type: "object",
        properties: { id: { type: "string", format: "uuid" } },
        required: ["id"],
      },
      body: spawnAgentJsonSchema,
    },
  }, async (request) => {
    const { id } = request.params as { id: string };
    const input = spawnAgentSchema.parse(request.body);
    const data = await agentService.spawnRuntime(id, input, request.user.id);
    return { data };
  });
}
