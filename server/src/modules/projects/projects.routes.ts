import type { FastifyInstance } from "fastify";
import { ProjectService } from "./projects.service.js";
import {
  createProjectSchema,
  updateProjectSchema,
  listProjectsQuerySchema,
  createProjectJsonSchema,
  updateProjectJsonSchema,
} from "./projects.schema.js";

export default async function projectRoutes(app: FastifyInstance) {
  const projectService = new ProjectService(app.db);
  app.addHook("onRequest", app.authenticate);

  // GET /projects
  app.get("/projects", {
    schema: {
      tags: ["projects"],
      summary: "List projects",
      description: "List active projects owned by the authenticated user.",
      security: [{ bearerAuth: [] }],
    },
  }, async (request) => {
    const query = listProjectsQuerySchema.parse(request.query);
    return projectService.list(query, request.user);
  });

  // GET /projects/:id
  app.get("/projects/:id", {
    schema: {
      tags: ["projects"],
      summary: "Get project details",
      security: [{ bearerAuth: [] }],
      params: {
        type: "object",
        properties: { id: { type: "string", format: "uuid" } },
        required: ["id"],
      },
    },
  }, async (request) => {
    const { id } = request.params as { id: string };
    const data = await projectService.getById(id, request.user);
    return { data };
  });

  // POST /projects
  app.post("/projects", {
    config: {
      rateLimit: {
        max: 300,
        timeWindow: "1 minute",
      },
    },
    schema: {
      tags: ["projects"],
      summary: "Create a project",
      security: [{ bearerAuth: [] }],
      body: createProjectJsonSchema,
    },
  }, async (request, reply) => {
    const input = createProjectSchema.parse(request.body);
    const data = await projectService.create(input, request.user);
    return reply.status(201).send({ data });
  });

  // PATCH /projects/:id
  app.patch("/projects/:id", {
    schema: {
      tags: ["projects"],
      summary: "Update a project",
      security: [{ bearerAuth: [] }],
      params: {
        type: "object",
        properties: { id: { type: "string", format: "uuid" } },
        required: ["id"],
      },
      body: updateProjectJsonSchema,
    },
  }, async (request) => {
    const { id } = request.params as { id: string };
    const input = updateProjectSchema.parse(request.body);
    const data = await projectService.update(id, input, request.user);
    return { data };
  });

  // DELETE /projects/:id (soft delete)
  app.delete("/projects/:id", {
    schema: {
      tags: ["projects"],
      summary: "Delete a project",
      description: "Soft-deletes a project by setting is_active to false.",
      security: [{ bearerAuth: [] }],
      params: {
        type: "object",
        properties: { id: { type: "string", format: "uuid" } },
        required: ["id"],
      },
    },
  }, async (request, reply) => {
    const { id } = request.params as { id: string };
    await projectService.softDelete(id, request.user);
    return reply.status(204).send();
  });
}
