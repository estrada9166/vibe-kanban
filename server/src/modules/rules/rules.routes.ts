import type { FastifyInstance } from "fastify";
import { RuleService } from "./rules.service.js";
import { createRuleSchema, updateRuleSchema, listRulesQuerySchema, createRuleJsonSchema, updateRuleJsonSchema } from "./rules.schema.js";

export default async function ruleRoutes(app: FastifyInstance) {
  const ruleService = new RuleService(app.db);

  // All routes require auth
  app.addHook("onRequest", app.authenticate);

  // POST /rules
  app.post("/rules", {
    config: {
      rateLimit: {
        max: 600,
        timeWindow: "1 minute",
      },
    },
    schema: {
      tags: ["rules"],
      summary: "Create a rule",
      security: [{ bearerAuth: [] }],
      body: createRuleJsonSchema,
    },
  }, async (request, reply) => {
    const input = createRuleSchema.parse(request.body);
    const data = await ruleService.create(input, request.user.id);
    return reply.status(201).send({ data });
  });

  // GET /rules
  app.get("/rules", {
    schema: {
      tags: ["rules"],
      summary: "List rules",
      description: "Filter by project, category, severity, and active status.",
      security: [{ bearerAuth: [] }],
    },
  }, async (request) => {
    const query = listRulesQuerySchema.parse(request.query);
    return ruleService.list(query, request.user.id);
  });

  // GET /rules/:id
  app.get("/rules/:id", {
    schema: {
      tags: ["rules"],
      summary: "Get rule details",
      security: [{ bearerAuth: [] }],
      params: {
        type: "object",
        properties: { id: { type: "string", format: "uuid" } },
        required: ["id"],
      },
    },
  }, async (request) => {
    const { id } = request.params as { id: string };
    const data = await ruleService.getById(id, request.user.id);
    return { data };
  });

  // PATCH /rules/:id
  app.patch("/rules/:id", {
    schema: {
      tags: ["rules"],
      summary: "Update a rule",
      security: [{ bearerAuth: [] }],
      params: {
        type: "object",
        properties: { id: { type: "string", format: "uuid" } },
        required: ["id"],
      },
      body: updateRuleJsonSchema,
    },
  }, async (request) => {
    const { id } = request.params as { id: string };
    const input = updateRuleSchema.parse(request.body);
    const data = await ruleService.update(id, input, request.user.id);
    return { data };
  });

  // DELETE /rules/:id
  app.delete("/rules/:id", {
    schema: {
      tags: ["rules"],
      summary: "Delete a rule",
      security: [{ bearerAuth: [] }],
      params: {
        type: "object",
        properties: { id: { type: "string", format: "uuid" } },
        required: ["id"],
      },
    },
  }, async (request, reply) => {
    const { id } = request.params as { id: string };
    await ruleService.delete(id, request.user.id);
    return reply.status(204).send();
  });

  // PATCH /rules/:id/toggle
  app.patch("/rules/:id/toggle", {
    schema: {
      tags: ["rules"],
      summary: "Toggle rule active status",
      security: [{ bearerAuth: [] }],
      params: {
        type: "object",
        properties: { id: { type: "string", format: "uuid" } },
        required: ["id"],
      },
    },
  }, async (request) => {
    const { id } = request.params as { id: string };
    const data = await ruleService.toggleActive(id, request.user.id);
    return { data };
  });
}
