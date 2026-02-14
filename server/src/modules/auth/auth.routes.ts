import type { FastifyInstance } from "fastify";
import { AuthService } from "./auth.service.js";
import {
  registerInputSchema,
  loginInputSchema,
  verifyEmailInputSchema,
  forgotPasswordInputSchema,
  resetPasswordInputSchema,
  changePasswordInputSchema,
  registerJsonSchema,
  loginJsonSchema,
  verifyEmailJsonSchema,
  forgotPasswordJsonSchema,
  resetPasswordJsonSchema,
  changePasswordJsonSchema,
} from "./auth.schema.js";

export default async function authRoutes(app: FastifyInstance) {
  const authService = new AuthService(app);

  app.post("/auth/register", {
    config: {
      rateLimit: {
        max: 5,
        timeWindow: "10 minutes",
      },
    },
    schema: {
      body: registerJsonSchema,
      tags: ["auth"],
      summary: "Register a new user",
      description: "Create a new user account with strengthened validation and abuse protection. Optionally link to an agent template by providing agent_type.",
      response: {
        201: {
          type: "object",
          properties: {
            token: { type: "string" },
            expires_at: { type: "string", format: "date-time", description: "ISO 8601 timestamp when this token expires. Call POST /api/auth/token/regenerate before this time to get a fresh token." },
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
    config: {
      rateLimit: {
        max: 10,
        timeWindow: "1 minute",
      },
    },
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
            expires_at: { type: "string", format: "date-time", description: "ISO 8601 timestamp when this token expires. Call POST /api/auth/token/regenerate before this time to get a fresh token." },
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

  app.get("/auth/me", {
    onRequest: [app.authenticate],
    schema: {
      tags: ["auth"],
      summary: "Get current user info",
      description: "Returns the authenticated user's profile information.",
      response: {
        200: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            username: { type: "string" },
            display_name: { type: ["string", "null"] },
            is_agent: { type: "boolean" },
            agent_id: { type: ["string", "null"] },
            email: { type: ["string", "null"] },
            email_verified: { type: "boolean" },
          },
        },
      },
    },
  }, async (request, reply) => {
    const user = await authService.me(request.user.id);
    return reply.status(200).send(user);
  });

  app.post("/auth/token/regenerate", {
    onRequest: [app.authenticate],
    config: {
      rateLimit: {
        max: 20,
        timeWindow: "1 minute",
      },
    },
    schema: {
      tags: ["auth"],
      summary: "Regenerate token",
      description: "Invalidates all existing tokens and returns a new one.",
      response: {
        200: {
          type: "object",
          properties: {
            token: { type: "string" },
            expires_at: { type: "string", format: "date-time", description: "ISO 8601 timestamp when this token expires." },
          },
        },
      },
    },
  }, async (request, reply) => {
    const result = await authService.regenerateToken(request.user.id);
    return reply.status(200).send(result);
  });

  app.post("/auth/verify-email", {
    schema: {
      body: verifyEmailJsonSchema,
      tags: ["auth"],
      summary: "Verify email address",
      description: "Verify a user's email address using the verification token.",
    },
  }, async (request, reply) => {
    const input = verifyEmailInputSchema.parse(request.body);
    const result = await authService.verifyEmail(input);
    return reply.status(200).send(result);
  });

  app.post("/auth/resend-verification", {
    onRequest: [app.authenticate],
    config: {
      rateLimit: {
        max: 3,
        timeWindow: "1 hour",
      },
    },
    schema: {
      tags: ["auth"],
      summary: "Resend email verification",
      description: "Resend the email verification token for the authenticated user.",
    },
  }, async (request, reply) => {
    const result = await authService.resendVerification(request.user.id);
    return reply.status(200).send(result);
  });

  app.post("/auth/forgot-password", {
    config: {
      rateLimit: {
        max: 5,
        timeWindow: "10 minutes",
      },
    },
    schema: {
      body: forgotPasswordJsonSchema,
      tags: ["auth"],
      summary: "Request password reset",
      description: "Request a password reset token. Always returns 200 to prevent email enumeration.",
    },
  }, async (request, reply) => {
    const input = forgotPasswordInputSchema.parse(request.body);
    const result = await authService.forgotPassword(input);
    return reply.status(200).send(result);
  });

  app.post("/auth/reset-password", {
    config: {
      rateLimit: {
        max: 5,
        timeWindow: "10 minutes",
      },
    },
    schema: {
      body: resetPasswordJsonSchema,
      tags: ["auth"],
      summary: "Reset password",
      description: "Reset password using a valid reset token.",
    },
  }, async (request, reply) => {
    const input = resetPasswordInputSchema.parse(request.body);
    const result = await authService.resetPassword(input);
    return reply.status(200).send(result);
  });

  app.post("/auth/change-password", {
    onRequest: [app.authenticate],
    schema: {
      body: changePasswordJsonSchema,
      tags: ["auth"],
      summary: "Change password",
      description: "Change password for the authenticated user. Requires current password.",
    },
  }, async (request, reply) => {
    const input = changePasswordInputSchema.parse(request.body);
    const result = await authService.changePassword(request.user.id, input);
    return reply.status(200).send(result);
  });
}
