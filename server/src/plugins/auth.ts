import fp from "fastify-plugin";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";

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
  "GET:/api/tasks/:id/agent-brief": "task:read",
  "POST:/api/tasks": "task:create",
  "PATCH:/api/tasks/batch": "task:update",
  "POST:/api/tasks/batch-delete": "task:update",
  "PATCH:/api/tasks/:id": "task:update",
  "POST:/api/tasks/:id/claim": "task:claim",
  "POST:/api/tasks/claim-next": "task:claim",
  "GET:/api/tasks/agent-demand": "task:read",
  "GET:/api/context-notes": "context-note:read",
  "POST:/api/context-notes": "context-note:create",
  "GET:/api/context-notes/:id": "context-note:read",
  "PATCH:/api/context-notes/:id": "context-note:create",
  "DELETE:/api/context-notes/:id": "context-note:create",
  "GET:/api/learnings": "learning:read",
  "POST:/api/learnings": "learning:create",
  "GET:/api/learnings/:id": "learning:read",
  "DELETE:/api/learnings/:id": "learning:create",
  "GET:/api/rules": "rule:read",
  "GET:/api/agents/:id": "agent:read",
  "GET:/api/projects/:id": "project:read",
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

function sendForbidden(
  reply: FastifyReply,
  message: string,
  details: Record<string, unknown> = {},
): void {
  reply.status(403).send({
    error: "FORBIDDEN",
    message,
    statusCode: 403,
    details,
  });
}

async function resolveScopedRouteProjectId(
  fastify: FastifyInstance,
  routeKey: string,
  request: FastifyRequest,
): Promise<string | null | undefined> {
  const params = (request.params ?? {}) as Record<string, unknown>;
  const body = (request.body ?? {}) as Record<string, unknown>;
  const primaryId =
    typeof params.id === "string" ? params.id : null;

  switch (routeKey) {
    case "GET:/api/tasks/:id":
    case "PATCH:/api/tasks/:id":
    case "POST:/api/tasks/:id/claim":
    case "GET:/api/tasks/:id/agent-brief": {
      if (!primaryId) return null;
      const task = await fastify.db
        .selectFrom("tasks")
        .select(["project_id"])
        .where("id", "=", primaryId)
        .executeTakeFirst();
      return task?.project_id ?? null;
    }
    case "GET:/api/context-notes/:id":
    case "PATCH:/api/context-notes/:id":
    case "DELETE:/api/context-notes/:id": {
      if (!primaryId) return null;
      const note = await fastify.db
        .selectFrom("context_notes")
        .select(["project_id"])
        .where("id", "=", primaryId)
        .executeTakeFirst();
      return note?.project_id ?? null;
    }
    case "GET:/api/learnings/:id":
    case "DELETE:/api/learnings/:id": {
      if (!primaryId) return null;
      const learning = await fastify.db
        .selectFrom("learnings")
        .select(["project_id"])
        .where("id", "=", primaryId)
        .executeTakeFirst();
      return learning?.project_id ?? null;
    }
    case "POST:/api/context-notes": {
      if (typeof body.task_id === "string") {
        const task = await fastify.db
          .selectFrom("tasks")
          .select(["project_id"])
          .where("id", "=", body.task_id)
          .executeTakeFirst();
        return task?.project_id ?? null;
      }
      if (typeof body.project_id === "string") {
        return body.project_id;
      }
      return null;
    }
    case "POST:/api/learnings": {
      if (typeof body.project_id === "string") {
        return body.project_id;
      }
      return null;
    }
    case "GET:/api/projects/:id": {
      return primaryId ?? null;
    }
    case "GET:/api/projects": {
      return null;
    }
    default:
      return undefined;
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
        const isApiRoute = request.url.startsWith("/api/");

        if (isApiRoute && !requiredPerm) {
          sendForbidden(
            reply,
            "Route is not permitted for scoped agent tokens",
            { route: routeKey },
          );
          return;
        }

        if (requiredPerm && !scope.permissions.includes(requiredPerm)) {
          sendForbidden(
            reply,
            `Agent token lacks required permission: ${requiredPerm}`,
            { required: requiredPerm, granted: scope.permissions },
          );
          return;
        }

        // Enforce project scoping on query params
        const query = request.query as Record<string, unknown>;
        if (query.project_id && query.project_id !== scope.project_id) {
          sendForbidden(reply, "Agent token is scoped to a different project");
          return;
        }

        // Enforce project scoping on body
        const body = request.body as Record<string, unknown> | undefined;
        if (body && body.project_id && body.project_id !== scope.project_id) {
          sendForbidden(reply, "Agent token is scoped to a different project");
          return;
        }

        const scopedRouteProjectId = await resolveScopedRouteProjectId(
          fastify,
          routeKey,
          request,
        );
        if (scopedRouteProjectId === null) {
          sendForbidden(
            reply,
            "Scoped agent tokens must operate within a single project",
            { route: routeKey, project_id: scope.project_id },
          );
          return;
        }
        if (
          typeof scopedRouteProjectId === "string" &&
          scopedRouteProjectId !== scope.project_id
        ) {
          sendForbidden(reply, "Agent token is scoped to a different project", {
            route: routeKey,
            project_id: scopedRouteProjectId,
            scoped_project_id: scope.project_id,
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
