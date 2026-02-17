import Fastify, { FastifyInstance } from "fastify";
import cors from "@fastify/cors";
import jwt from "@fastify/jwt";
import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";
import { config } from "./config/index.js";
import databasePlugin from "./plugins/database.js";
import redisPlugin from "./plugins/redis.js";
import lockManagerPlugin from "./plugins/lock-manager.js";
import authPlugin from "./plugins/auth.js";
import errorHandlerPlugin from "./plugins/error-handler.js";
import rateLimiterPlugin from "./plugins/rate-limiter.js";
import securityHeadersPlugin from "./plugins/security-headers.js";
import markdownSerializerPlugin from "./plugins/markdown-serializer.js";
import authRoutes from "./modules/auth/auth.routes.js";
import agentRoutes from "./modules/agents/agents.routes.js";
import taskRoutes from "./modules/tasks/tasks.routes.js";
import learningRoutes from "./modules/learnings/learnings.routes.js";
import ruleRoutes from "./modules/rules/rules.routes.js";
import skillsRoutes from "./modules/skills/skills.routes.js";
import projectRoutes from "./modules/projects/projects.routes.js";
import contextNotesRoutes from "./modules/context-notes/context-notes.routes.js";
import endgoalRoutes from "./modules/endgoals/endgoals.routes.js";

export async function buildApp(): Promise<FastifyInstance> {
  const allowedOrigins = config.CORS_ORIGIN
    ? config.CORS_ORIGIN.split(",")
        .map((origin) => origin.trim())
        .filter(Boolean)
    : [];

  const app = Fastify({
    bodyLimit: 5_242_880, // 5 MB max request body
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
    origin:
      config.NODE_ENV === "production"
        ? allowedOrigins.length > 0
          ? allowedOrigins
          : false
        : true,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  });

  await app.register(jwt, {
    secret: config.JWT_SECRET,
    sign: { expiresIn: config.JWT_EXPIRES_IN },
  });

  await app.register(securityHeadersPlugin);

  await app.register(swagger, {
    openapi: {
      info: {
        title: "Agentic Manager API",
        description:
          "Project management API designed for AI agent workflows. Manage tasks, agents, learnings, and rules.",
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

  if (config.NODE_ENV !== "production") {
    await app.register(swaggerUi, {
      routePrefix: "/docs",
    });
  }

  // --- Application plugins ---
  await app.register(databasePlugin);
  await app.register(redisPlugin);
  await app.register(lockManagerPlugin);
  await app.register(authPlugin);
  await app.register(rateLimiterPlugin);
  await app.register(markdownSerializerPlugin);

  // --- Health check ---
  app.get(
    "/health",
    {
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
    },
    async () => ({
      status: "ok",
      timestamp: new Date().toISOString(),
    }),
  );

  // --- Route modules (all under /api prefix) ---
  await app.register(
    async (api) => {
      await api.register(authRoutes);
      await api.register(agentRoutes);
      await api.register(taskRoutes);
      await api.register(learningRoutes);
      await api.register(ruleRoutes);
      await api.register(skillsRoutes);
      await api.register(projectRoutes);
      await api.register(contextNotesRoutes);
      await api.register(endgoalRoutes);
    },
    { prefix: "/api" },
  );

  return app;
}
