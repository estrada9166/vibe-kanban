import { describe, it, expect, beforeAll, afterAll } from "vitest";
import type { FastifyInstance } from "fastify";
import {
  getTestApp,
  closeTestApp,
  registerUser,
  createProject,
  authHeader,
} from "../../test/setup.js";

describe("Learnings Module", () => {
  let app: FastifyInstance;
  let token: string;
  let projectId: string;

  beforeAll(async () => {
    app = await getTestApp();
    const reg = await registerUser(app);
    token = reg.token;
    const project = await createProject(app, token);
    projectId = project.id;
  });

  afterAll(async () => {
    await closeTestApp();
  });

  describe("POST /api/learnings", () => {
    it("creates a learning", async () => {
      const res = await app.inject({
        method: "POST",
        url: "/api/learnings",
        headers: authHeader(token),
        payload: {
          content: "Always run migrations before tests",
          tags: ["testing", "devops"],
          project_id: projectId,
          source: "task-completion",
        },
      });

      expect(res.statusCode).toBe(201);
      const body = JSON.parse(res.body);
      expect(body.data.content).toBe("Always run migrations before tests");
      expect(body.data.tags).toEqual(["testing", "devops"]);
      expect(body.data.project_id).toBe(projectId);
      expect(body.data.source).toBe("task-completion");
    });

    it("creates a learning without optional fields", async () => {
      const res = await app.inject({
        method: "POST",
        url: "/api/learnings",
        headers: authHeader(token),
        payload: {
          content: "Minimal learning",
        },
      });

      expect(res.statusCode).toBe(201);
      const body = JSON.parse(res.body);
      expect(body.data.content).toBe("Minimal learning");
      expect(body.data.tags).toEqual([]);
    });

    it("returns 401 without auth", async () => {
      const res = await app.inject({
        method: "POST",
        url: "/api/learnings",
        payload: { content: "No auth learning" },
      });

      expect(res.statusCode).toBe(401);
    });
  });

  describe("GET /api/learnings", () => {
    it("lists learnings for the authenticated user", async () => {
      const res = await app.inject({
        method: "GET",
        url: "/api/learnings",
        headers: authHeader(token),
      });

      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.data.length).toBeGreaterThan(0);
      expect(body.meta).toBeDefined();
    });

    it("filters by project_id", async () => {
      const res = await app.inject({
        method: "GET",
        url: `/api/learnings?project_id=${projectId}`,
        headers: authHeader(token),
      });

      const body = JSON.parse(res.body);
      for (const learning of body.data) {
        expect(learning.project_id).toBe(projectId);
      }
    });

    it("filters by tag", async () => {
      const res = await app.inject({
        method: "GET",
        url: "/api/learnings?tag=testing",
        headers: authHeader(token),
      });

      const body = JSON.parse(res.body);
      for (const learning of body.data) {
        expect(learning.tags).toContain("testing");
      }
    });

    it("supports search", async () => {
      await app.inject({
        method: "POST",
        url: "/api/learnings",
        headers: authHeader(token),
        payload: { content: "UniqueSearchableContentXYZ123" },
      });

      const res = await app.inject({
        method: "GET",
        url: "/api/learnings?search=UniqueSearchableContentXYZ123",
        headers: authHeader(token),
      });

      const body = JSON.parse(res.body);
      expect(body.data.length).toBe(1);
    });

    it("does not show other users learnings", async () => {
      const { token: otherToken } = await registerUser(app);

      const res = await app.inject({
        method: "GET",
        url: "/api/learnings",
        headers: authHeader(otherToken),
      });

      const body = JSON.parse(res.body);
      expect(body.data).toHaveLength(0);
    });
  });

  describe("GET /api/learnings/:id", () => {
    it("returns learning details", async () => {
      const createRes = await app.inject({
        method: "POST",
        url: "/api/learnings",
        headers: authHeader(token),
        payload: { content: "Detail learning" },
      });
      const learning = JSON.parse(createRes.body).data;

      const res = await app.inject({
        method: "GET",
        url: `/api/learnings/${learning.id}`,
        headers: authHeader(token),
      });

      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.data.id).toBe(learning.id);
    });

    it("returns 404 for non-existent learning", async () => {
      const res = await app.inject({
        method: "GET",
        url: "/api/learnings/00000000-0000-0000-0000-000000000000",
        headers: authHeader(token),
      });

      expect(res.statusCode).toBe(404);
    });

    it("returns 404 for other users learning", async () => {
      const createRes = await app.inject({
        method: "POST",
        url: "/api/learnings",
        headers: authHeader(token),
        payload: { content: "My private learning" },
      });
      const learning = JSON.parse(createRes.body).data;

      const { token: otherToken } = await registerUser(app);
      const res = await app.inject({
        method: "GET",
        url: `/api/learnings/${learning.id}`,
        headers: authHeader(otherToken),
      });

      expect(res.statusCode).toBe(404);
    });
  });

  describe("DELETE /api/learnings/:id", () => {
    it("deletes a learning", async () => {
      const createRes = await app.inject({
        method: "POST",
        url: "/api/learnings",
        headers: authHeader(token),
        payload: { content: "To be deleted" },
      });
      const learning = JSON.parse(createRes.body).data;

      const res = await app.inject({
        method: "DELETE",
        url: `/api/learnings/${learning.id}`,
        headers: authHeader(token),
      });

      expect(res.statusCode).toBe(204);

      // Verify it's gone
      const getRes = await app.inject({
        method: "GET",
        url: `/api/learnings/${learning.id}`,
        headers: authHeader(token),
      });

      expect(getRes.statusCode).toBe(404);
    });
  });
});
