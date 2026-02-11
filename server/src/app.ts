import Fastify, { FastifyInstance } from "fastify";
import cors from "@fastify/cors";
import jwt from "@fastify/jwt";
import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";
import { config } from "./config/index.js";
import databasePlugin from "./plugins/database.js";
import authPlugin from "./plugins/auth.js";
import errorHandlerPlugin from "./plugins/error-handler.js";
import rateLimiterPlugin from "./plugins/rate-limiter.js";
import authRoutes from "./modules/auth/auth.routes.js";
import agentRoutes from "./modules/agents/agents.routes.js";
import taskRoutes from "./modules/tasks/tasks.routes.js";
import learningRoutes from "./modules/learnings/learnings.routes.js";
import ruleRoutes from "./modules/rules/rules.routes.js";
import skillsRoutes from "./modules/skills/skills.routes.js";
import projectRoutes from "./modules/projects/projects.routes.js";

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({
    logger: {
      level: config.LOG_LEVEL,
      ...(config.NODE_ENV === "development" && {
        transport: {
          target: "pino-pretty",
          options: { colorize: true },
        },
      }),
    },
  });

  // --- Error handler (must be first) ---
  await app.register(errorHandlerPlugin);

  // --- Core plugins ---
  await app.register(cors, {
    origin: config.NODE_ENV === "production" ? false : true,
    credentials: true,
  });

  await app.register(jwt, {
    secret: config.JWT_SECRET,
    sign: { expiresIn: "30d" },
  });

  await app.register(swagger, {
    openapi: {
      info: {
        title: "Vibe Kanban API",
        description: "Project management API designed for AI agent workflows. Manage tasks, agents, learnings, and rules.",
        version: "1.0.0",
      },
      servers: [
        {
          url: `http://localhost:${config.PORT}`,
          description: "Development server",
        },
      ],
      components: {
        securitySchemes: {
          bearerAuth: {
            type: "http",
            scheme: "bearer",
            bearerFormat: "JWT",
          },
        },
      },
    },
  });

  await app.register(swaggerUi, {
    routePrefix: "/docs",
  });

  // --- Application plugins ---
  await app.register(databasePlugin);
  await app.register(authPlugin);
  await app.register(rateLimiterPlugin);

  // --- Health check ---
  app.get("/health", {
    schema: {
      tags: ["system"],
      summary: "Health check",
      response: {
        200: {
          type: "object",
          properties: {
            status: { type: "string" },
            timestamp: { type: "string" },
          },
        },
      },
    },
  }, async () => ({
    status: "ok",
    timestamp: new Date().toISOString(),
  }));

  // --- Route modules (all under /api prefix) ---
  await app.register(async (api) => {
    await api.register(authRoutes);
    await api.register(agentRoutes);
    await api.register(taskRoutes);
    await api.register(learningRoutes);
    await api.register(ruleRoutes);
    await api.register(skillsRoutes);
    await api.register(projectRoutes);
  }, { prefix: "/api" });

  return app;
}
