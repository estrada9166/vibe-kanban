import fp from "fastify-plugin";
import type { FastifyReply, FastifyRequest } from "fastify";

export interface JwtUser {
  id: string;
  username: string;
  display_name: string | null;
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
      }
    });
  },
  { name: "auth", dependencies: [] }
);
