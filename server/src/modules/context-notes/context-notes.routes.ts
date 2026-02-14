import type { FastifyInstance } from "fastify";
import { ContextNotesService } from "./context-notes.service.js";
import {
  createContextNoteSchema,
  createContextNoteJsonSchema,
  updateContextNoteSchema,
  updateContextNoteJsonSchema,
  listContextNotesQuerySchema,
} from "./context-notes.schema.js";

export default async function contextNotesRoutes(app: FastifyInstance) {
  const service = new ContextNotesService(app.db);
  app.addHook("onRequest", app.authenticate);

  app.post("/context-notes", {
    config: {
      rateLimit: {
        max: 600,
        timeWindow: "1 minute",
      },
    },
    schema: {
      tags: ["context-notes"],
      summary: "Create a context note",
      description: "Store durable project context, business logic, decisions, or conversation summaries.",
      security: [{ bearerAuth: [] }],
      body: createContextNoteJsonSchema,
    },
  }, async (request, reply) => {
    const input = createContextNoteSchema.parse(request.body);
    const data = await service.create(input, request.user.id);
    return reply.status(201).send({ data });
  });

  app.get("/context-notes", {
    schema: {
      tags: ["context-notes"],
      summary: "List context notes",
      description: "Filter by project/task/type/tag, with optional matrix response format for token efficiency.",
      security: [{ bearerAuth: [] }],
    },
  }, async (request) => {
    const query = listContextNotesQuerySchema.parse(request.query);
    return service.list(query, request.user.id);
  });

  app.get("/context-notes/:id", {
    schema: {
      tags: ["context-notes"],
      summary: "Get context note details",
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

  app.patch("/context-notes/:id", {
    schema: {
      tags: ["context-notes"],
      summary: "Update a context note",
      security: [{ bearerAuth: [] }],
      params: {
        type: "object",
        properties: { id: { type: "string", format: "uuid" } },
        required: ["id"],
      },
      body: updateContextNoteJsonSchema,
    },
  }, async (request) => {
    const { id } = request.params as { id: string };
    const input = updateContextNoteSchema.parse(request.body);
    const data = await service.update(id, input, request.user.id);
    return { data };
  });

  app.delete("/context-notes/:id", {
    schema: {
      tags: ["context-notes"],
      summary: "Delete a context note",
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
