import { describe, it, expect, beforeAll, afterAll } from "vitest";
import type { FastifyInstance } from "fastify";
import {
  getTestApp,
  closeTestApp,
  registerUser,
  createProject,
  authHeader,
  uniqueUsername,
} from "../../test/setup.js";

describe("Agents Module", () => {
  let app: FastifyInstance;
  let token: string;
  let userId: string;
  let projectId: string;

  beforeAll(async () => {
    app = await getTestApp();
    const reg = await registerUser(app);
    token = reg.token;
    userId = reg.user.id;
    const project = await createProject(app, token);
    projectId = project.id;
  });

  afterAll(async () => {
    await closeTestApp();
  });

  describe("GET /api/agents/gallery", () => {
    it("returns public agents without auth", async () => {
      const res = await app.inject({
        method: "GET",
        url: "/api/agents/gallery",
      });

      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.data).toBeDefined();
      expect(Array.isArray(body.data)).toBe(true);
    });
  });

  describe("POST /api/agents", () => {
    it("creates a new agent", async () => {
      const agentName = `test-agent-${uniqueUsername().slice(5)}`;
      const res = await app.inject({
        method: "POST",
        url: "/api/agents",
        headers: authHeader(token),
        payload: {
          name: agentName,
          display_name: "Test Agent",
          description: "A test agent for integration testing",
          system_prompt: "You are a test agent.",
          capabilities: ["testing", "debugging"],
          default_role: "tester",
          category: "testing",
          is_public: false,
        },
      });

      expect(res.statusCode).toBe(201);
      const body = JSON.parse(res.body);
      expect(body.data.name).toBe(agentName);
      expect(body.data.display_name).toBe("Test Agent");
      expect(body.data.created_by).toBe(userId);
      expect(body.data.is_public).toBe(false);
    });

    it("rejects duplicate agent names", async () => {
      const agentName = `dup-agent-${uniqueUsername().slice(5)}`;
      await app.inject({
        method: "POST",
        url: "/api/agents",
        headers: authHeader(token),
        payload: {
          name: agentName,
          display_name: "Dup Agent",
          description: "First one",
          system_prompt: "First prompt",
        },
      });

      const res = await app.inject({
        method: "POST",
        url: "/api/agents",
        headers: authHeader(token),
        payload: {
          name: agentName,
          display_name: "Dup Agent 2",
          description: "Second one",
          system_prompt: "Second prompt",
        },
      });

      expect(res.statusCode).toBe(409);
    });

    it("returns 401 without auth", async () => {
      const res = await app.inject({
        method: "POST",
        url: "/api/agents",
        payload: {
          name: "no-auth-agent",
          display_name: "No Auth",
          description: "No auth test",
          system_prompt: "prompt",
        },
      });

      expect(res.statusCode).toBe(401);
    });
  });

  describe("GET /api/agents", () => {
    it("lists user-created agents", async () => {
      const res = await app.inject({
        method: "GET",
        url: "/api/agents",
        headers: authHeader(token),
      });

      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.data).toBeDefined();
      expect(body.meta).toBeDefined();
    });

    it("does not show other users agents", async () => {
      const { token: otherToken } = await registerUser(app);
      const res = await app.inject({
        method: "GET",
        url: "/api/agents",
        headers: authHeader(otherToken),
      });

      const body = JSON.parse(res.body);
      expect(body.data).toHaveLength(0);
    });
  });

  describe("GET /api/agents/:id", () => {
    it("returns agent details for own agent", async () => {
      const agentName = `detail-agent-${uniqueUsername().slice(5)}`;
      const createRes = await app.inject({
        method: "POST",
        url: "/api/agents",
        headers: authHeader(token),
        payload: {
          name: agentName,
          display_name: "Detail Agent",
          description: "For detail test",
          system_prompt: "prompt",
        },
      });
      const agent = JSON.parse(createRes.body).data;

      const res = await app.inject({
        method: "GET",
        url: `/api/agents/${agent.id}`,
        headers: authHeader(token),
      });

      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.data.id).toBe(agent.id);
    });

    it("returns 404 for private agent of another user", async () => {
      const agentName = `private-agent-${uniqueUsername().slice(5)}`;
      const createRes = await app.inject({
        method: "POST",
        url: "/api/agents",
        headers: authHeader(token),
        payload: {
          name: agentName,
          display_name: "Private Agent",
          description: "Private test",
          system_prompt: "prompt",
          is_public: false,
        },
      });
      const agent = JSON.parse(createRes.body).data;

      const { token: otherToken } = await registerUser(app);
      const res = await app.inject({
        method: "GET",
        url: `/api/agents/${agent.id}`,
        headers: authHeader(otherToken),
      });

      expect(res.statusCode).toBe(404);
    });
  });

  describe("PATCH /api/agents/:id", () => {
    it("updates an agent", async () => {
      const agentName = `update-agent-${uniqueUsername().slice(5)}`;
      const createRes = await app.inject({
        method: "POST",
        url: "/api/agents",
        headers: authHeader(token),
        payload: {
          name: agentName,
          display_name: "Update Agent",
          description: "For update test",
          system_prompt: "original prompt",
        },
      });
      const agent = JSON.parse(createRes.body).data;

      const res = await app.inject({
        method: "PATCH",
        url: `/api/agents/${agent.id}`,
        headers: authHeader(token),
        payload: { description: "Updated description" },
      });

      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.data.description).toBe("Updated description");
    });

    it("returns 403 when non-owner tries to update", async () => {
      const agentName = `no-update-${uniqueUsername().slice(5)}`;
      const createRes = await app.inject({
        method: "POST",
        url: "/api/agents",
        headers: authHeader(token),
        payload: {
          name: agentName,
          display_name: "No Update",
          description: "Test",
          system_prompt: "prompt",
          is_public: true,
        },
      });
      const agent = JSON.parse(createRes.body).data;

      const { token: otherToken } = await registerUser(app);
      const res = await app.inject({
        method: "PATCH",
        url: `/api/agents/${agent.id}`,
        headers: authHeader(otherToken),
        payload: { description: "Hacked" },
      });

      expect(res.statusCode).toBe(403);
    });
  });

  describe("DELETE /api/agents/:id", () => {
    it("deletes an agent", async () => {
      const agentName = `delete-agent-${uniqueUsername().slice(5)}`;
      const createRes = await app.inject({
        method: "POST",
        url: "/api/agents",
        headers: authHeader(token),
        payload: {
          name: agentName,
          display_name: "Delete Agent",
          description: "For delete test",
          system_prompt: "prompt",
        },
      });
      const agent = JSON.parse(createRes.body).data;

      const res = await app.inject({
        method: "DELETE",
        url: `/api/agents/${agent.id}`,
        headers: authHeader(token),
      });

      expect(res.statusCode).toBe(204);
    });
  });

  describe("POST /api/agents/:id/pull", () => {
    it("pulls a public agent", async () => {
      // Create a public agent with a unique name to avoid DB unique constraint on name
      const pullableName = `pullable-${uniqueUsername().slice(5)}`;
      const createRes = await app.inject({
        method: "POST",
        url: "/api/agents",
        headers: authHeader(token),
        payload: {
          name: pullableName,
          display_name: "Pullable Agent",
          description: "A public agent for pull testing",
          system_prompt: "You are a pullable agent.",
          is_public: true,
        },
      });
      expect(createRes.statusCode).toBe(201);
      const publicAgent = JSON.parse(createRes.body).data;

      const { token: otherToken } = await registerUser(app);

      const res = await app.inject({
        method: "POST",
        url: `/api/agents/${publicAgent.id}/pull`,
        headers: authHeader(otherToken),
      });

      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      // Name gets auto-suffixed since the original name is globally taken
      expect(body.data.name).toBe(`${pullableName}-2`);
      expect(body.data.is_public).toBe(false);
      expect(body.data.description).toBe("A public agent for pull testing");
    });
  });

  describe("POST /api/agents/:id/spawn", () => {
    it("spawns a runtime identity", async () => {
      const agentName = `spawn-agent-${uniqueUsername().slice(5)}`;
      const createRes = await app.inject({
        method: "POST",
        url: "/api/agents",
        headers: authHeader(token),
        payload: {
          name: agentName,
          display_name: "Spawn Agent",
          description: "For spawn test",
          system_prompt: "You are a test agent.",
          default_role: "tester",
          is_public: false,
        },
      });
      const agent = JSON.parse(createRes.body).data;

      const res = await app.inject({
        method: "POST",
        url: `/api/agents/${agent.id}/spawn`,
        headers: authHeader(token),
        payload: {
          project_id: projectId,
          instance_name: "spawn-test-1",
        },
      });

      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.data.agent_id).toBe(agent.id);
      expect(body.data.agent_identity).toBe("spawn-test-1");
      expect(body.data.role).toBe("tester");
      expect(body.data.system_prompt).toBeDefined();
      expect(body.data.startup).toBeDefined();
      expect(body.data.startup.claim_next).toBeDefined();
    });
  });
});
