import fp from "fastify-plugin";
import type { FastifyError } from "fastify";
import { AppError } from "../shared/errors.js";
import { config } from "../config/index.js";

export default fp(
  async (fastify) => {
    fastify.setErrorHandler((error: FastifyError | AppError | Error, request, reply) => {
      request.log.error(error);

      // AppError — application-defined errors
      if (error instanceof AppError) {
        return reply.status(error.statusCode).send({
          error: error.code,
          message: error.message,
          statusCode: error.statusCode,
          details: error.details,
        });
      }

      // Cast to FastifyError for Fastify-specific properties
      const fastifyError = error as FastifyError;

      // Fastify validation errors
      if (fastifyError.validation) {
        return reply.status(400).send({
          error: "VALIDATION_ERROR",
          message: "Request validation failed",
          statusCode: 400,
          details: {
            issues: fastifyError.validation.map((v) => ({
              field: v.instancePath || String(v.params?.missingProperty ?? "unknown"),
              message: v.message || "Invalid value",
            })),
          },
        });
      }

      // JWT errors
      if (fastifyError.code === "FST_JWT_NO_AUTHORIZATION_IN_HEADER" || fastifyError.code === "FST_JWT_AUTHORIZATION_TOKEN_EXPIRED" || fastifyError.code === "FST_JWT_AUTHORIZATION_TOKEN_INVALID") {
        return reply.status(401).send({
          error: "UNAUTHORIZED",
          message: "Authentication required",
          statusCode: 401,
          details: {},
        });
      }

      // Rate limit errors
      if (fastifyError.statusCode === 429) {
        return reply.status(429).send({
          error: "RATE_LIMITED",
          message: "Too many requests",
          statusCode: 429,
          details: {},
        });
      }

      // Default — internal error
      const statusCode = fastifyError.statusCode || 500;
      const message = config.NODE_ENV === "production" && statusCode >= 500 ? "Internal server error" : error.message;

      return reply.status(statusCode).send({
        error: "INTERNAL_ERROR",
        message,
        statusCode,
        details: {},
      });
    });
  },
  { name: "error-handler" }
);
