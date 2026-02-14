import type { FastifyInstance } from "fastify";
import { sql } from "kysely";
import bcrypt from "bcryptjs";
import { AppError } from "../../shared/errors.js";
import type { RegisterInput, LoginInput } from "./auth.schema.js";
import { seedDefaultRules } from "../../shared/default-rules.js";
import { config } from "../../config/index.js";

function parseExpiresIn(expiresIn: string): number {
  const match = expiresIn.match(/^(\d+)\s*(s|m|h|d)$/);
  if (!match) return 12 * 60 * 60 * 1000; // fallback 12h
  const value = parseInt(match[1], 10);
  const unit = match[2];
  const multipliers: Record<string, number> = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 };
  return value * (multipliers[unit] ?? 3_600_000);
}

const BCRYPT_ROUNDS = 12;
const RESERVED_USERNAMES = new Set([
  "admin",
  "root",
  "system",
  "support",
  "security",
  "agent",
  "agents",
  "api",
  "vibe",
]);

export interface AuthResult {
  token: string;
  expires_at: string;
  user: {
    id: string;
    username: string;
    display_name: string | null;
    is_agent: boolean;
    agent_id: string | null;
  };
  endpoints: EndpointInfo[];
}

export interface EndpointInfo {
  method: string;
  path: string;
  description: string;
}

export class AuthService {
  constructor(private app: FastifyInstance) {}

  async register(input: RegisterInput): Promise<AuthResult> {
    const { username, password, display_name, agent_type } = input;

    if (RESERVED_USERNAMES.has(username)) {
      throw AppError.badRequest("Username is reserved", { field: "username" });
    }

    if (password.toLowerCase().includes(username)) {
      throw AppError.badRequest("Password must not contain your username", { field: "password" });
    }

    // Check username uniqueness
    const existing = await this.app.db
      .selectFrom("users")
      .selectAll()
      .where("username", "=", username)
      .executeTakeFirst();

    if (existing) {
      throw AppError.conflict("Username already taken", { field: "username" });
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

    let agentId: string | null = null;
    if (agent_type) {
      const agent = await this.app.db
        .selectFrom("agents")
        .selectAll()
        .where("name", "=", agent_type)
        .executeTakeFirst();

      if (!agent) {
        throw AppError.badRequest(`Agent type '${agent_type}' not found`, { field: "agent_type" });
      }
      agentId = agent.id;

      // Increment usage count
      await this.app.db
        .updateTable("agents")
        .set({ usage_count: sql`usage_count + 1` })
        .where("id", "=", agent.id)
        .execute();
    }

    const user = await this.app.db
      .insertInto("users")
      .values({
        username,
        password_hash: passwordHash,
        display_name: display_name || null,
        is_agent: !!agent_type,
        agent_id: agentId,
      })
      .returning(["id", "username", "display_name", "is_agent", "agent_id"])
      .executeTakeFirstOrThrow();

    // Auto-create a default project for the new user and seed starter rules.
    const project = await this.app.db
      .insertInto("projects")
      .values({
        name: `${username}'s Project`,
        slug: username.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
        description: "Your first project. Rename it anytime.",
        owner_id: user.id,
      })
      .returning(["id"])
      .executeTakeFirstOrThrow();

    await seedDefaultRules(this.app.db, user.id, project.id);

    const token = this.app.jwt.sign({
      id: user.id,
      username: user.username,
      display_name: user.display_name,
      token_version: 0,
    });

    const expiresAt = new Date(Date.now() + parseExpiresIn(config.JWT_EXPIRES_IN)).toISOString();

    return {
      token,
      expires_at: expiresAt,
      user,
      endpoints: this.getEndpoints(),
    };
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const { username, password } = input;

    const user = await this.app.db
      .selectFrom("users")
      .selectAll()
      .where("username", "=", username)
      .where("is_active", "=", true)
      .executeTakeFirst();

    if (!user) {
      throw AppError.unauthorized("Invalid username or password");
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      throw AppError.unauthorized("Invalid username or password");
    }

    const token = this.app.jwt.sign({
      id: user.id,
      username: user.username,
      display_name: user.display_name,
      token_version: user.token_version,
    });

    const expiresAt = new Date(Date.now() + parseExpiresIn(config.JWT_EXPIRES_IN)).toISOString();

    return {
      token,
      expires_at: expiresAt,
      user: {
        id: user.id,
        username: user.username,
        display_name: user.display_name,
        is_agent: user.is_agent,
        agent_id: user.agent_id,
      },
      endpoints: this.getEndpoints(),
    };
  }

  async regenerateToken(userId: string): Promise<{ token: string; expires_at: string }> {
    const user = await this.app.db
      .updateTable("users")
      .set({ token_version: sql`token_version + 1` })
      .where("id", "=", userId)
      .returning(["id", "username", "display_name", "token_version"])
      .executeTakeFirstOrThrow();

    const token = this.app.jwt.sign({
      id: user.id,
      username: user.username,
      display_name: user.display_name,
      token_version: user.token_version,
    });

    const expiresAt = new Date(Date.now() + parseExpiresIn(config.JWT_EXPIRES_IN)).toISOString();

    return { token, expires_at: expiresAt };
  }

  async me(userId: string) {
    const user = await this.app.db
      .selectFrom("users")
      .select(["id", "username", "display_name", "is_agent", "agent_id"])
      .where("id", "=", userId)
      .executeTakeFirstOrThrow();

    return user;
  }

  getEndpoints(): EndpointInfo[] {
    return [
      { method: "POST", path: "/api/auth/register", description: "Register a new user or agent" },
      { method: "POST", path: "/api/auth/login", description: "Log in and receive a JWT token" },
      { method: "GET", path: "/api/auth/me", description: "Get current user info" },
      { method: "POST", path: "/api/auth/token/regenerate", description: "Regenerate JWT token (revokes old tokens)" },
      { method: "GET", path: "/api/agents", description: "List all agents (paginated)" },
      { method: "GET", path: "/api/agents/gallery", description: "Browse public agent templates" },
      { method: "GET", path: "/api/agents/:id", description: "Get agent details" },
      { method: "POST", path: "/api/agents", description: "Create a new agent" },
      { method: "PATCH", path: "/api/agents/:id", description: "Update an agent" },
      { method: "DELETE", path: "/api/agents/:id", description: "Delete an agent" },
      { method: "POST", path: "/api/agents/:id/pull", description: "Pull a public agent into your account" },
      { method: "GET", path: "/api/projects", description: "List projects" },
      { method: "GET", path: "/api/projects/:id", description: "Get project details" },
      { method: "POST", path: "/api/projects", description: "Create a project" },
      { method: "PATCH", path: "/api/projects/:id", description: "Update a project" },
      { method: "DELETE", path: "/api/projects/:id", description: "Delete a project (soft)" },
      { method: "GET", path: "/api/tasks?project_id=UUID", description: "List tasks (filterable by status/role/agent/tag, paginated)" },
      { method: "GET", path: "/api/tasks/:id", description: "Get task details with dependencies" },
      { method: "POST", path: "/api/tasks", description: "Create tasks (batch). Body: {project_id, tasks: [...]}" },
      { method: "PATCH", path: "/api/tasks/:id", description: "Update a task" },
      { method: "DELETE", path: "/api/tasks/:id", description: "Delete a task" },
      { method: "POST", path: "/api/tasks/:id/claim", description: "Claim a task (agent workflow)" },
      { method: "POST", path: "/api/tasks/claim-next", description: "Claim next READY task by priority/role" },
      { method: "GET", path: "/api/tasks/agent-demand?project_id=UUID", description: "See role demand and suggested agents" },
      { method: "GET", path: "/api/learnings", description: "List learnings (filterable by tags)" },
      { method: "POST", path: "/api/learnings", description: "Create a learning" },
      { method: "PATCH", path: "/api/learnings/:id", description: "Update a learning" },
      { method: "DELETE", path: "/api/learnings/:id", description: "Delete a learning" },
      { method: "GET", path: "/api/context-notes", description: "List context/business logic/summaries notes" },
      { method: "POST", path: "/api/context-notes", description: "Create a context note or conversation summary" },
      { method: "PATCH", path: "/api/context-notes/:id", description: "Update a context note" },
      { method: "DELETE", path: "/api/context-notes/:id", description: "Delete a context note" },
      { method: "GET", path: "/api/rules", description: "List rules (filterable by severity)" },
      { method: "POST", path: "/api/rules", description: "Create a rule" },
      { method: "PATCH", path: "/api/rules/:id", description: "Update a rule" },
      { method: "DELETE", path: "/api/rules/:id", description: "Delete a rule" },
      { method: "POST", path: "/api/agents/:id/spawn", description: "Spawn an additional runtime identity for an agent type" },
      { method: "GET", path: "/docs", description: "Swagger UI" },
      { method: "GET", path: "/health", description: "Health check" },
    ];
  }
}
