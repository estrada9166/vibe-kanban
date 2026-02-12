import fp from "fastify-plugin";
import { config } from "../config/index.js";

export default fp(
  async (fastify) => {
    fastify.addHook("onSend", async (request, reply, payload) => {
      // Swagger UI relies on inline assets/scripts. Keep it functional.
      if (request.url.startsWith("/docs")) {
        return payload;
      }

      reply.header("X-Content-Type-Options", "nosniff");
      reply.header("X-Frame-Options", "DENY");
      reply.header("Referrer-Policy", "no-referrer");
      reply.header(
        "Permissions-Policy",
        "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
      );

      if (config.NODE_ENV === "production") {
        reply.header(
          "Strict-Transport-Security",
          "max-age=31536000; includeSubDomains; preload",
        );
      }

      return payload;
    });
  },
  { name: "security-headers" },
);
