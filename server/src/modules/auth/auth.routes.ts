import type { FastifyInstance } from "fastify";
import { AuthService } from "./auth.service.js";
import { registerInputSchema, loginInputSchema, registerJsonSchema, loginJsonSchema } from "./auth.schema.js";

export default async function authRoutes(app: FastifyInstance) {
  const authService = new AuthService(app);

  app.post("/auth/register", {
    schema: {
      body: registerJsonSchema,
      tags: ["auth"],
      summary: "Register a new user",
      description: "Create a new user account. Optionally link to an agent template by providing agent_type.",
      response: {
        201: {
          type: "object",
          properties: {
            token: { type: "string" },
            user: {
              type: "object",
              properties: {
                id: { type: "string", format: "uuid" },
                username: { type: "string" },
                display_name: { type: ["string", "null"] },
                is_agent: { type: "boolean" },
                agent_id: { type: ["string", "null"] },
              },
            },
            endpoints: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  method: { type: "string" },
                  path: { type: "string" },
                  description: { type: "string" },
                },
              },
            },
          },
        },
      },
    },
  }, async (request, reply) => {
    const input = registerInputSchema.parse(request.body);
    const result = await authService.register(input);
    return reply.status(201).send(result);
  });

  app.post("/auth/login", {
    schema: {
      body: loginJsonSchema,
      tags: ["auth"],
      summary: "Log in",
      description: "Authenticate with username and password, receive a JWT token.",
      response: {
        200: {
          type: "object",
          properties: {
            token: { type: "string" },
            user: {
              type: "object",
              properties: {
                id: { type: "string", format: "uuid" },
                username: { type: "string" },
                display_name: { type: ["string", "null"] },
                is_agent: { type: "boolean" },
                agent_id: { type: ["string", "null"] },
              },
            },
            endpoints: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  method: { type: "string" },
                  path: { type: "string" },
                  description: { type: "string" },
                },
              },
            },
          },
        },
      },
    },
  }, async (request, reply) => {
    const input = loginInputSchema.parse(request.body);
    const result = await authService.login(input);
    return reply.status(200).send(result);
  });
}
