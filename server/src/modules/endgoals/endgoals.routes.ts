import type { FastifyInstance } from "fastify";
import { EndgoalService } from "./endgoals.service.js";
import {
  createEndgoalSchema,
  createEndgoalJsonSchema,
  updateEndgoalSchema,
  updateEndgoalJsonSchema,
  listEndgoalsQuerySchema,
} from "./endgoals.schema.js";

export default async function endgoalRoutes(app: FastifyInstance) {
  const service = new EndgoalService(app.db);
  app.addHook("onRequest", app.authenticate);

  app.post("/endgoals", {
    config: {
      rateLimit: {
        max: 600,
        timeWindow: "1 minute",
      },
    },
    schema: {
      tags: ["endgoals"],
      summary: "Create an endgoal",
      description: "Create a project endgoal with status and acceptance criteria. Tickets can link to this endgoal via endgoal_id.",
      security: [{ bearerAuth: [] }],
      body: createEndgoalJsonSchema,
    },
  }, async (request, reply) => {
    const input = createEndgoalSchema.parse(request.body);
    const data = await service.create(input, request.user.id);
    return reply.status(201).send({ data });
  });

  app.get("/endgoals", {
    schema: {
      tags: ["endgoals"],
      summary: "List endgoals",
      description: "List endgoals by project, status, and search. Includes ticket progress counts.",
      security: [{ bearerAuth: [] }],
    },
  }, async (request) => {
    const query = listEndgoalsQuerySchema.parse(request.query);
    return service.list(query, request.user.id);
  });

  app.get("/endgoals/:id", {
    schema: {
      tags: ["endgoals"],
      summary: "Get endgoal details",
      security: [{ bearerAuth: [] }],
      params: {
        type: "object",
        properties: { id: { type: "string", format: "uuid" } },
        required: ["id"],
      },
    },
  }, async (request) => {
    const { id } = request.params as { id: string };
    const data = await service.getById(id, request.user.id);
    return { data };
  });

  app.patch("/endgoals/:id", {
    schema: {
      tags: ["endgoals"],
      summary: "Update an endgoal",
      security: [{ bearerAuth: [] }],
      params: {
        type: "object",
        properties: { id: { type: "string", format: "uuid" } },
        required: ["id"],
      },
      body: updateEndgoalJsonSchema,
    },
  }, async (request) => {
    const { id } = request.params as { id: string };
    const input = updateEndgoalSchema.parse(request.body);
    const data = await service.update(id, input, request.user.id);
    return { data };
  });

  app.delete("/endgoals/:id", {
    schema: {
      tags: ["endgoals"],
      summary: "Delete an endgoal",
      security: [{ bearerAuth: [] }],
      params: {
        type: "object",
        properties: { id: { type: "string", format: "uuid" } },
        required: ["id"],
      },
    },
  }, async (request, reply) => {
    const { id } = request.params as { id: string };
    await service.delete(id, request.user.id);
    return reply.status(204).send();
  });
}
