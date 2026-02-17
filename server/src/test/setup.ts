import { type FastifyInstance } from "fastify";
import { buildApp } from "../app.js";
import { randomUUID } from "node:crypto";

// Ensure test environment
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-jwt-secret-at-least-8-chars";
process.env.JWT_EXPIRES_IN = "1d";
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ||
  "postgres://agentic:agentic_dev_password@localhost:5433/agentic_manager_test";
process.env.LOG_LEVEL = "error";

let app: FastifyInstance;

/**
 * Builds and returns the Fastify app instance for integration tests.
 * Reuses the same instance within a test file (call once in beforeAll).
 */
export async function getTestApp(): Promise<FastifyInstance> {
  if (app) return app;
  app = await buildApp();
  await app.ready();
  return app;
}

/**
 * Closes the Fastify app and cleans up resources.
 */
export async function closeTestApp(): Promise<void> {
  if (app) {
    await app.close();
    app = undefined as unknown as FastifyInstance;
  }
}

/**
 * Generate a unique username for test isolation.
 */
export function uniqueUsername(): string {
  return `test-${randomUUID().slice(0, 8)}`;
}

/**
 * Valid password meeting all complexity requirements.
 */
export const TEST_PASSWORD = "TestPass123!@#";

/**
 * Register a new user and return auth token + user info.
 */
export async function registerUser(
  testApp: FastifyInstance,
  overrides: { username?: string; password?: string; display_name?: string; agent_type?: string } = {}
): Promise<{ token: string; user: { id: string; username: string; display_name: string | null; is_agent: boolean; agent_id: string | null } }> {
  const username = overrides.username ?? uniqueUsername();
  const password = overrides.password ?? TEST_PASSWORD;

  const res = await testApp.inject({
    method: "POST",
    url: "/api/auth/register",
    payload: {
      username,
      password,
      ...(overrides.display_name ? { display_name: overrides.display_name } : {}),
      ...(overrides.agent_type ? { agent_type: overrides.agent_type } : {}),
    },
  });

  if (res.statusCode !== 201) {
    throw new Error(`registerUser failed (${res.statusCode}): ${res.body}`);
  }

  const body = JSON.parse(res.body);
  return { token: body.token, user: body.user };
}

/**
 * Login and return auth token.
 */
export async function loginUser(
  testApp: FastifyInstance,
  username: string,
  password: string = TEST_PASSWORD
): Promise<{ token: string; user: { id: string; username: string } }> {
  const res = await testApp.inject({
    method: "POST",
    url: "/api/auth/login",
    payload: { username, password },
  });

  const body = JSON.parse(res.body);
  return { token: body.token, user: body.user };
}

/**
 * Create a project for the authenticated user.
 */
export async function createProject(
  testApp: FastifyInstance,
  token: string,
  overrides: { name?: string; slug?: string; description?: string } = {}
): Promise<{ id: string; name: string; slug: string }> {
  const res = await testApp.inject({
    method: "POST",
    url: "/api/projects",
    headers: { authorization: `Bearer ${token}` },
    payload: {
      name: overrides.name ?? `Test Project ${randomUUID().slice(0, 6)}`,
      ...(overrides.slug ? { slug: overrides.slug } : {}),
      ...(overrides.description ? { description: overrides.description } : {}),
    },
  });

  if (res.statusCode !== 201) {
    throw new Error(`createProject failed (${res.statusCode}): ${res.body}`);
  }

  const body = JSON.parse(res.body);
  return body.data;
}

/**
 * Create a task for the given project.
 */
export async function createTask(
  testApp: FastifyInstance,
  token: string,
  projectId: string,
  overrides: Record<string, unknown> = {}
): Promise<{ id: string; [key: string]: unknown }> {
  const res = await testApp.inject({
    method: "POST",
    url: "/api/tasks",
    headers: { authorization: `Bearer ${token}` },
    payload: {
      project_id: projectId,
      tasks: [
        {
          title: (overrides.title as string) ?? `Test Task ${randomUUID().slice(0, 6)}`,
          status: overrides.status ?? "READY",
          priority: overrides.priority ?? 3,
          ...(overrides.description ? { description: overrides.description } : {}),
          ...(overrides.endgoal_id ? { endgoal_id: overrides.endgoal_id } : {}),
          ...(overrides.role ? { role: overrides.role } : {}),
          ...(overrides.tags ? { tags: overrides.tags } : {}),
          ...(overrides.exit_criteria ? { exit_criteria: overrides.exit_criteria } : {}),
          ...(overrides.test_steps ? { test_steps: overrides.test_steps } : {}),
          ...(overrides.depends_on ? { depends_on: overrides.depends_on } : {}),
        },
      ],
    },
  });

  if (res.statusCode !== 201) {
    throw new Error(`createTask failed (${res.statusCode}): ${res.body}`);
  }

  const body = JSON.parse(res.body);
  return body.data[0];
}

/**
 * Inject helper - makes authorized requests simpler.
 */
export function authHeader(token: string): { authorization: string } {
  return { authorization: `Bearer ${token}` };
}
