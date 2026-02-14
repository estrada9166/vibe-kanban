import fp from "fastify-plugin";
import type { FastifyReply, FastifyRequest } from "fastify";

export interface JwtUser {
  id: string;
  username: string;
  display_name: string | null;
  token_version: number;
}

declare module "fastify" {
  interface FastifyInstance {
    authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
}

declare module "@fastify/jwt" {
  interface FastifyJWT {
    payload: JwtUser;
    user: JwtUser;
  }
}

export default fp(
  async (fastify) => {
    fastify.decorate("authenticate", async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        await request.jwtVerify();
      } catch (err) {
        reply.status(401).send({
          error: "UNAUTHORIZED",
          message: "Authentication required",
          statusCode: 401,
          details: {},
        });
        return;
      }

      // After jwtVerify succeeds, verify token_version
      const dbUser = await fastify.db
        .selectFrom("users")
        .select(["token_version", "is_active"])
        .where("id", "=", request.user.id)
        .executeTakeFirst();

      const jwtVersion = request.user.token_version ?? 0;
      if (!dbUser || !dbUser.is_active || dbUser.token_version !== jwtVersion) {
        reply.status(401).send({
          error: "UNAUTHORIZED",
          message: "Token has been revoked",
          statusCode: 401,
          details: {},
        });
        return;
      }

      // Expose token expiry so agents can proactively regenerate
      const payload = request.user as JwtUser & { exp?: number };
      if (payload.exp) {
        const expiresAt = new Date(payload.exp * 1000).toISOString();
        reply.header("X-Token-Expires-At", expiresAt);
      }
    });
  },
  { name: "auth", dependencies: ["database"] }
);
