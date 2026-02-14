import { describe, it, expect, beforeAll, afterAll } from "vitest";
import type { FastifyInstance } from "fastify";
import {
  getTestApp,
  closeTestApp,
  registerUser,
  createProject,
  authHeader,
} from "../../test/setup.js";

describe("Rules Module", () => {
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

  describe("POST /api/rules", () => {
    it("creates a rule", async () => {
      const res = await app.inject({
        method: "POST",
        url: "/api/rules",
        headers: authHeader(token),
        payload: {
          content: "Always validate inputs before processing",
          category: "security",
          severity: "critical",
          project_id: projectId,
        },
      });

      expect(res.statusCode).toBe(201);
      const body = JSON.parse(res.body);
      expect(body.data.content).toBe("Always validate inputs before processing");
      expect(body.data.category).toBe("security");
      expect(body.data.severity).toBe("critical");
      expect(body.data.is_active).toBe(true);
    });

    it("creates a rule with default severity", async () => {
      const res = await app.inject({
        method: "POST",
        url: "/api/rules",
        headers: authHeader(token),
        payload: {
          content: "Use descriptive variable names",
          project_id: projectId,
        },
      });

      expect(res.statusCode).toBe(201);
      const body = JSON.parse(res.body);
      expect(body.data.severity).toBe("info");
    });

    it("returns 401 without auth", async () => {
      const res = await app.inject({
        method: "POST",
        url: "/api/rules",
        payload: { content: "No auth rule" },
      });

      expect(res.statusCode).toBe(401);
    });
  });

  describe("GET /api/rules", () => {
    it("lists rules for the authenticated user", async () => {
      const res = await app.inject({
        method: "GET",
        url: "/api/rules",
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
        url: `/api/rules?project_id=${projectId}`,
        headers: authHeader(token),
      });

      const body = JSON.parse(res.body);
      for (const rule of body.data) {
        expect(rule.project_id).toBe(projectId);
      }
    });

    it("filters by severity", async () => {
      const res = await app.inject({
        method: "GET",
        url: `/api/rules?severity=critical&project_id=${projectId}`,
        headers: authHeader(token),
      });

      const body = JSON.parse(res.body);
      for (const rule of body.data) {
        expect(rule.severity).toBe("critical");
      }
    });

    it("filters by is_active", async () => {
      const res = await app.inject({
        method: "GET",
        url: `/api/rules?is_active=true&project_id=${projectId}`,
        headers: authHeader(token),
      });

      const body = JSON.parse(res.body);
      for (const rule of body.data) {
        expect(rule.is_active).toBe(true);
      }
    });

    it("does not show other users rules", async () => {
      const { token: otherToken } = await registerUser(app);

      const res = await app.inject({
        method: "GET",
        url: "/api/rules",
        headers: authHeader(otherToken),
      });

      const body = JSON.parse(res.body);
      // Other user has rules only from their auto-created project (seeded defaults)
      for (const rule of body.data) {
        expect(rule.project_id).not.toBe(projectId);
      }
    });
  });

  describe("GET /api/rules/:id", () => {
    it("returns rule details", async () => {
      const createRes = await app.inject({
        method: "POST",
        url: "/api/rules",
        headers: authHeader(token),
        payload: { content: "Detail rule", project_id: projectId },
      });
      const rule = JSON.parse(createRes.body).data;

      const res = await app.inject({
        method: "GET",
        url: `/api/rules/${rule.id}`,
        headers: authHeader(token),
      });

      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.data.id).toBe(rule.id);
    });

    it("returns 404 for non-existent rule", async () => {
      const res = await app.inject({
        method: "GET",
        url: "/api/rules/00000000-0000-0000-0000-000000000000",
        headers: authHeader(token),
      });

      expect(res.statusCode).toBe(404);
    });
  });

  describe("PATCH /api/rules/:id", () => {
    it("updates a rule", async () => {
      const createRes = await app.inject({
        method: "POST",
        url: "/api/rules",
        headers: authHeader(token),
        payload: { content: "Original content", project_id: projectId },
      });
      const rule = JSON.parse(createRes.body).data;

      const res = await app.inject({
        method: "PATCH",
        url: `/api/rules/${rule.id}`,
        headers: authHeader(token),
        payload: {
          content: "Updated content",
          severity: "warning",
        },
      });

      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.data.content).toBe("Updated content");
      expect(body.data.severity).toBe("warning");
    });
  });

  describe("PATCH /api/rules/:id/toggle", () => {
    it("toggles rule active status", async () => {
      const createRes = await app.inject({
        method: "POST",
        url: "/api/rules",
        headers: authHeader(token),
        payload: { content: "Toggle rule", project_id: projectId },
      });
      const rule = JSON.parse(createRes.body).data;
      expect(rule.is_active).toBe(true);

      // Toggle off
      const toggleRes = await app.inject({
        method: "PATCH",
        url: `/api/rules/${rule.id}/toggle`,
        headers: authHeader(token),
      });

      expect(toggleRes.statusCode).toBe(200);
      const toggled = JSON.parse(toggleRes.body);
      expect(toggled.data.is_active).toBe(false);

      // Toggle back on
      const toggleRes2 = await app.inject({
        method: "PATCH",
        url: `/api/rules/${rule.id}/toggle`,
        headers: authHeader(token),
      });

      const toggled2 = JSON.parse(toggleRes2.body);
      expect(toggled2.data.is_active).toBe(true);
    });
  });

  describe("DELETE /api/rules/:id", () => {
    it("deletes a rule", async () => {
      const createRes = await app.inject({
        method: "POST",
        url: "/api/rules",
        headers: authHeader(token),
        payload: { content: "To delete", project_id: projectId },
      });
      const rule = JSON.parse(createRes.body).data;

      const res = await app.inject({
        method: "DELETE",
        url: `/api/rules/${rule.id}`,
        headers: authHeader(token),
      });

      expect(res.statusCode).toBe(204);

      const getRes = await app.inject({
        method: "GET",
        url: `/api/rules/${rule.id}`,
        headers: authHeader(token),
      });

      expect(getRes.statusCode).toBe(404);
    });
  });

  describe("Default rule seeding", () => {
    it("seeds default rules when creating a project", async () => {
      const project = await createProject(app, token, { name: "Seeded Project" });

      const res = await app.inject({
        method: "GET",
        url: `/api/rules?project_id=${project.id}`,
        headers: authHeader(token),
      });

      const body = JSON.parse(res.body);
      // Default rules include 4 seeded rules
      expect(body.data.length).toBeGreaterThanOrEqual(4);
    });
  });
});
