import fp from "fastify-plugin";
import rateLimit from "@fastify/rate-limit";

export default fp(
  async (fastify) => {
    await fastify.register(rateLimit, {
      global: true,
      max: (request) => {
        // Authenticated users get higher limits
        try {
          if (request.user) return 10000;
        } catch {
          // Not authenticated
        }
        return 100;
      },
      timeWindow: "1 minute",
      allowList: (request) => {
        const url = request.url;
        return url === "/health" || url.startsWith("/docs");
      },
      errorResponseBuilder: () => ({
        error: "RATE_LIMITED",
        message: "Too many requests, please slow down",
        statusCode: 429,
        details: {},
      }),
    });
  },
  { name: "rate-limiter" }
);
