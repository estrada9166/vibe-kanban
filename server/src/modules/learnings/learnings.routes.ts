import type { FastifyInstance } from "fastify";
import { LearningService } from "./learnings.service.js";
import { createLearningSchema, listLearningsQuerySchema, createLearningJsonSchema } from "./learnings.schema.js";

export default async function learningRoutes(app: FastifyInstance) {
  const learningService = new LearningService(app.db);

  // All routes require auth
  app.addHook("onRequest", app.authenticate);

  // POST /learnings
  app.post("/learnings", {
    config: {
      rateLimit: {
        max: 600,
        timeWindow: "1 minute",
      },
    },
    schema: {
      tags: ["learnings"],
      summary: "Create a learning",
      security: [{ bearerAuth: [] }],
      body: createLearningJsonSchema,
    },
  }, async (request, reply) => {
    const input = createLearningSchema.parse(request.body);
    const data = await learningService.create(input, request.user.id);
    return reply.status(201).send({ data });
  });

  // GET /learnings
  app.get("/learnings", {
    schema: {
      tags: ["learnings"],
      summary: "List learnings",
      description: "Filter by agent username, tags, project, date range, and full-text search.",
      security: [{ bearerAuth: [] }],
    },
  }, async (request) => {
    const query = listLearningsQuerySchema.parse(request.query);
    return learningService.list(query, request.user.id);
  });

  // GET /learnings/:id
  app.get("/learnings/:id", {
    schema: {
      tags: ["learnings"],
      summary: "Get learning details",
      security: [{ bearerAuth: [] }],
      params: {
        type: "object",
        properties: { id: { type: "string", format: "uuid" } },
        required: ["id"],
      },
    },
  }, async (request) => {
    const { id } = request.params as { id: string };
    const data = await learningService.getById(id, request.user.id);
    return { data };
  });

  // DELETE /learnings/:id
  app.delete("/learnings/:id", {
    schema: {
      tags: ["learnings"],
      summary: "Delete a learning",
      security: [{ bearerAuth: [] }],
      params: {
        type: "object",
        properties: { id: { type: "string", format: "uuid" } },
        required: ["id"],
      },
    },
  }, async (request, reply) => {
    const { id } = request.params as { id: string };
    await learningService.delete(id, request.user.id);
    return reply.status(204).send();
  });
}
