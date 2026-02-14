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

describe("Projects Module", () => {
  let app: FastifyInstance;
  let token: string;
  let userId: string;

  beforeAll(async () => {
    app = await getTestApp();
    const reg = await registerUser(app);
    token = reg.token;
    userId = reg.user.id;
  });

  afterAll(async () => {
    await closeTestApp();
  });

  describe("POST /api/projects", () => {
    it("creates a project", async () => {
      const suffix = uniqueUsername().slice(5);
      const projectName = `My Project ${suffix}`;
      const res = await app.inject({
        method: "POST",
        url: "/api/projects",
        headers: authHeader(token),
        payload: { name: projectName, description: "A test project" },
      });

      expect(res.statusCode).toBe(201);
      const body = JSON.parse(res.body);
      expect(body.data.name).toBe(projectName);
      expect(body.data.slug).toBe(`my-project-${suffix}`);
      expect(body.data.description).toBe("A test project");
      expect(body.data.owner_id).toBe(userId);
    });

    it("creates a project with custom slug", async () => {
      const slug = `custom-slug-${uniqueUsername().slice(5)}`;
      const res = await app.inject({
        method: "POST",
        url: "/api/projects",
        headers: authHeader(token),
        payload: { name: "Custom Slug Project", slug },
      });

      expect(res.statusCode).toBe(201);
      const body = JSON.parse(res.body);
      expect(body.data.slug).toBe(slug);
    });

    it("auto-increments duplicate slugs", async () => {
      const baseSlug = `dup-${uniqueUsername().slice(5)}`;
      await createProject(app, token, { name: "Dup Slug", slug: baseSlug });
      const project2 = await createProject(app, token, { name: "Dup Slug 2", slug: baseSlug });

      expect(project2.slug).toBe(`${baseSlug}-2`);
    });

    it("returns 401 without auth", async () => {
      const res = await app.inject({
        method: "POST",
        url: "/api/projects",
        payload: { name: "No Auth" },
      });

      expect(res.statusCode).toBe(401);
    });
  });

  describe("GET /api/projects", () => {
    it("lists user projects", async () => {
      const res = await app.inject({
        method: "GET",
        url: "/api/projects",
        headers: authHeader(token),
      });

      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.data).toBeDefined();
      expect(body.data.length).toBeGreaterThan(0);
      expect(body.meta).toBeDefined();
      expect(body.meta.total).toBeGreaterThan(0);
    });

    it("does not show other users projects", async () => {
      const { token: otherToken } = await registerUser(app);
      const res = await app.inject({
        method: "GET",
        url: "/api/projects",
        headers: authHeader(otherToken),
      });

      const body = JSON.parse(res.body);
      // Other user only has the auto-created project from registration
      expect(body.data.length).toBe(1);
    });
  });

  describe("GET /api/projects/:id", () => {
    it("returns project details", async () => {
      const project = await createProject(app, token, { name: "Detail Project" });

      const res = await app.inject({
        method: "GET",
        url: `/api/projects/${project.id}`,
        headers: authHeader(token),
      });

      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.data.id).toBe(project.id);
      expect(body.data.name).toBe("Detail Project");
    });

    it("returns 404 for non-existent project", async () => {
      const res = await app.inject({
        method: "GET",
        url: "/api/projects/00000000-0000-0000-0000-000000000000",
        headers: authHeader(token),
      });

      expect(res.statusCode).toBe(404);
    });

    it("returns 404 for another users project", async () => {
      const project = await createProject(app, token, { name: "Private Project" });
      const { token: otherToken } = await registerUser(app);

      const res = await app.inject({
        method: "GET",
        url: `/api/projects/${project.id}`,
        headers: authHeader(otherToken),
      });

      expect(res.statusCode).toBe(404);
    });
  });

  describe("PATCH /api/projects/:id", () => {
    it("updates a project", async () => {
      const project = await createProject(app, token);

      const res = await app.inject({
        method: "PATCH",
        url: `/api/projects/${project.id}`,
        headers: authHeader(token),
        payload: { name: "Updated Name", description: "Updated desc" },
      });

      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.data.name).toBe("Updated Name");
      expect(body.data.description).toBe("Updated desc");
    });
  });

  describe("DELETE /api/projects/:id", () => {
    it("soft-deletes a project", async () => {
      const project = await createProject(app, token, { name: "To Delete" });

      const res = await app.inject({
        method: "DELETE",
        url: `/api/projects/${project.id}`,
        headers: authHeader(token),
      });

      expect(res.statusCode).toBe(204);

      // Deleted project should not appear in list
      const listRes = await app.inject({
        method: "GET",
        url: "/api/projects",
        headers: authHeader(token),
      });

      const body = JSON.parse(listRes.body);
      const found = body.data.find((p: { id: string }) => p.id === project.id);
      expect(found).toBeUndefined();
    });

    it("returns 404 when deleting non-existent project", async () => {
      const res = await app.inject({
        method: "DELETE",
        url: "/api/projects/00000000-0000-0000-0000-000000000000",
        headers: authHeader(token),
      });

      expect(res.statusCode).toBe(404);
    });
  });
});
