import fp from "fastify-plugin";
import type { FastifyReply, FastifyRequest } from "fastify";

export interface AgentScope {
  agent_token_id: string;
  agent_id: string;
  project_id: string;
  agent_identity: string;
  permissions: string[];
}

export interface JwtUser {
  id: string;
  username: string;
  display_name: string | null;
  token_version: number;
  scope?: AgentScope;
}

export type AgentPermission =
  | "task:read"
  | "task:claim"
  | "task:update"
  | "task:create"
  | "context-note:read"
  | "context-note:create"
  | "learning:read"
  | "learning:create"
  | "rule:read"
  | "agent:read"
  | "project:read";

export const AGENT_PERMISSIONS: readonly AgentPermission[] = [
  "task:read",
  "task:claim",
  "task:update",
  "task:create",
  "context-note:read",
  "context-note:create",
  "learning:read",
  "learning:create",
  "rule:read",
  "agent:read",
  "project:read",
];

export const DEFAULT_AGENT_PERMISSIONS: AgentPermission[] = [
  "task:read",
  "task:claim",
  "task:update",
  "context-note:read",
  "context-note:create",
  "learning:read",
  "learning:create",
  "rule:read",
  "agent:read",
  "project:read",
];

/** Maps route method+path patterns to required permissions for scoped tokens. */
const ROUTE_PERMISSIONS: Record<string, AgentPermission> = {
  "GET:/api/tasks": "task:read",
  "GET:/api/tasks/:id": "task:read",
  "POST:/api/tasks": "task:create",
  "PATCH:/api/tasks/:id": "task:update",
  "POST:/api/tasks/:id/claim": "task:claim",
  "POST:/api/tasks/claim-next": "task:claim",
  "GET:/api/tasks/agent-demand": "task:read",
  "GET:/api/context-notes": "context-note:read",
  "POST:/api/context-notes": "context-note:create",
  "GET:/api/learnings": "learning:read",
  "POST:/api/learnings": "learning:create",
  "GET:/api/rules": "rule:read",
  "GET:/api/agents/:id": "agent:read",
  "GET:/api/projects": "project:read",
};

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

/**
 * Normalize a Fastify URL to a route pattern for permission matching.
 * Replaces UUID path segments with :id placeholders.
 */
function normalizeRoutePath(method: string, url: string): string {
  const pathOnly = url.split("?")[0];
  const normalized = pathOnly.replace(
    /\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi,
    "/:id"
  );
  return `${method}:${normalized}`;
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

      const user = request.user;

      // --- Scoped agent token path ---
      if (user.scope) {
        const scope = user.scope;

        // Check revocation
        const agentToken = await fastify.db
          .selectFrom("agent_tokens")
          .select(["id", "revoked_at", "expires_at"])
          .where("id", "=", scope.agent_token_id)
          .executeTakeFirst();

        if (!agentToken || agentToken.revoked_at) {
          reply.status(401).send({
            error: "UNAUTHORIZED",
            message: "Agent token has been revoked",
            statusCode: 401,
            details: {},
          });
          return;
        }

        if (new Date(agentToken.expires_at) < new Date()) {
          reply.status(401).send({
            error: "UNAUTHORIZED",
            message: "Agent token has expired",
            statusCode: 401,
            details: {},
          });
          return;
        }

        // Update last_used_at (fire-and-forget)
        fastify.db
          .updateTable("agent_tokens")
          .set({ last_used_at: new Date() })
          .where("id", "=", scope.agent_token_id)
          .execute()
          .catch(() => {});

        // Check route permission
        const routeKey = normalizeRoutePath(request.method, request.url);
        const requiredPerm = ROUTE_PERMISSIONS[routeKey];
        if (requiredPerm && !scope.permissions.includes(requiredPerm)) {
          reply.status(403).send({
            error: "FORBIDDEN",
            message: `Agent token lacks required permission: ${requiredPerm}`,
            statusCode: 403,
            details: { required: requiredPerm, granted: scope.permissions },
          });
          return;
        }

        // Enforce project scoping on query params
        const query = request.query as Record<string, unknown>;
        if (query.project_id && query.project_id !== scope.project_id) {
          reply.status(403).send({
            error: "FORBIDDEN",
            message: "Agent token is scoped to a different project",
            statusCode: 403,
            details: {},
          });
          return;
        }

        // Enforce project scoping on body
        const body = request.body as Record<string, unknown> | undefined;
        if (body && body.project_id && body.project_id !== scope.project_id) {
          reply.status(403).send({
            error: "FORBIDDEN",
            message: "Agent token is scoped to a different project",
            statusCode: 403,
            details: {},
          });
          return;
        }

        // Expose token expiry
        const payload = user as JwtUser & { exp?: number };
        if (payload.exp) {
          const expiresAt = new Date(payload.exp * 1000).toISOString();
          reply.header("X-Token-Expires-At", expiresAt);
        }

        return;
      }

      // --- Standard user token path ---
      const dbUser = await fastify.db
        .selectFrom("users")
        .select(["token_version", "is_active"])
        .where("id", "=", user.id)
        .executeTakeFirst();

      const jwtVersion = user.token_version ?? 0;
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
      const payload = user as JwtUser & { exp?: number };
      if (payload.exp) {
        const expiresAt = new Date(payload.exp * 1000).toISOString();
        reply.header("X-Token-Expires-At", expiresAt);
      }
    });
  },
  { name: "auth", dependencies: ["database"] }
);
