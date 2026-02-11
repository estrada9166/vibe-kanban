import type { FastifyInstance } from "fastify";
import { sql } from "kysely";
import bcrypt from "bcrypt";
import { AppError } from "../../shared/errors.js";
import type { RegisterInput, LoginInput } from "./auth.schema.js";

const BCRYPT_ROUNDS = 12;

export interface AuthResult {
  token: string;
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

    const token = this.app.jwt.sign({
      id: user.id,
      username: user.username,
      display_name: user.display_name,
    });

    return {
      token,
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
    });

    return {
      token,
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

  getEndpoints(): EndpointInfo[] {
    return [
      { method: "POST", path: "/auth/register", description: "Register a new user or agent" },
      { method: "POST", path: "/auth/login", description: "Log in and receive a JWT token" },
      { method: "GET", path: "/agents", description: "List all agents (paginated)" },
      { method: "GET", path: "/agents/gallery", description: "Browse public agent templates" },
      { method: "GET", path: "/agents/:id", description: "Get agent details" },
      { method: "POST", path: "/agents", description: "Create a new agent" },
      { method: "PUT", path: "/agents/:id", description: "Update an agent" },
      { method: "DELETE", path: "/agents/:id", description: "Delete an agent" },
      { method: "POST", path: "/agents/:id/pull", description: "Pull a public agent into your account" },
      { method: "GET", path: "/projects/:projectId/tasks", description: "List tasks (filterable, paginated)" },
      { method: "GET", path: "/projects/:projectId/tasks/:id", description: "Get task details with dependencies" },
      { method: "POST", path: "/projects/:projectId/tasks", description: "Create a task" },
      { method: "POST", path: "/projects/:projectId/tasks/batch", description: "Batch create tasks with dependency resolution" },
      { method: "PUT", path: "/projects/:projectId/tasks/:id", description: "Update a task" },
      { method: "DELETE", path: "/projects/:projectId/tasks/:id", description: "Delete a task" },
      { method: "POST", path: "/projects/:projectId/tasks/:id/claim", description: "Claim a task (agent workflow)" },
      { method: "GET", path: "/learnings", description: "List learnings (filterable by tags)" },
      { method: "POST", path: "/learnings", description: "Create a learning" },
      { method: "PUT", path: "/learnings/:id", description: "Update a learning" },
      { method: "DELETE", path: "/learnings/:id", description: "Delete a learning" },
      { method: "GET", path: "/rules", description: "List rules (filterable by severity)" },
      { method: "POST", path: "/rules", description: "Create a rule" },
      { method: "PUT", path: "/rules/:id", description: "Update a rule" },
      { method: "DELETE", path: "/rules/:id", description: "Delete a rule" },
      { method: "GET", path: "/docs/api", description: "API documentation (markdown)" },
      { method: "GET", path: "/docs", description: "Swagger UI" },
      { method: "GET", path: "/health", description: "Health check" },
    ];
  }
}
