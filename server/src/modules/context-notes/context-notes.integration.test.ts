import { describe, it, expect, beforeAll, afterAll } from "vitest";
import type { FastifyInstance } from "fastify";
import {
  getTestApp,
  closeTestApp,
  registerUser,
  createProject,
  createTask,
  authHeader,
} from "../../test/setup.js";

describe("Context Notes Module", () => {
  let app: FastifyInstance;
  let token: string;
  let projectId: string;
  let taskId: string;

  beforeAll(async () => {
    app = await getTestApp();
    const reg = await registerUser(app);
    token = reg.token;
    const project = await createProject(app, token);
    projectId = project.id;
    const task = await createTask(app, token, projectId, { title: "Context Note Task" });
    taskId = task.id;
  });

  afterAll(async () => {
    await closeTestApp();
  });

  describe("POST /api/context-notes", () => {
    it("creates a context note", async () => {
      const res = await app.inject({
        method: "POST",
        url: "/api/context-notes",
        headers: authHeader(token),
        payload: {
          title: "Business Rule",
          content: "Enterprise customers bypass batch limits",
          note_type: "BUSINESS_LOGIC",
          project_id: projectId,
          tags: ["billing", "constraints"],
        },
      });

      expect(res.statusCode).toBe(201);
      const body = JSON.parse(res.body);
      expect(body.data.title).toBe("Business Rule");
      expect(body.data.note_type).toBe("BUSINESS_LOGIC");
      expect(body.data.project_id).toBe(projectId);
      expect(body.data.tags).toEqual(["billing", "constraints"]);
    });

    it("creates a context note linked to a task", async () => {
      const res = await app.inject({
        method: "POST",
        url: "/api/context-notes",
        headers: authHeader(token),
        payload: {
          title: "Task Decision",
          content: "Decided to use Vitest over Jest",
          note_type: "DECISION",
          task_id: taskId,
          tags: ["testing"],
        },
      });

      expect(res.statusCode).toBe(201);
      const body = JSON.parse(res.body);
      expect(body.data.task_id).toBe(taskId);
      expect(body.data.project_id).toBe(projectId); // Auto-resolved from task
    });

    it("creates a conversation summary", async () => {
      const res = await app.inject({
        method: "POST",
        url: "/api/context-notes",
        headers: authHeader(token),
        payload: {
          title: "Session Summary",
          content: "Discussed API design patterns and decided on RESTful approach",
          note_type: "CONVERSATION_SUMMARY",
          task_id: taskId,
        },
      });

      expect(res.statusCode).toBe(201);
      const body = JSON.parse(res.body);
      expect(body.data.note_type).toBe("CONVERSATION_SUMMARY");
    });

    it("rejects mismatched project_id and task_id", async () => {
      const otherProject = await createProject(app, token, { name: "Other Project" });

      const res = await app.inject({
        method: "POST",
        url: "/api/context-notes",
        headers: authHeader(token),
        payload: {
          title: "Mismatch",
          content: "Should fail",
          project_id: otherProject.id,
          task_id: taskId, // belongs to original project
        },
      });

      expect(res.statusCode).toBe(400);
    });

    it("returns 401 without auth", async () => {
      const res = await app.inject({
        method: "POST",
        url: "/api/context-notes",
        payload: {
          title: "No Auth",
          content: "Should fail",
        },
      });

      expect(res.statusCode).toBe(401);
    });
  });

  describe("GET /api/context-notes", () => {
    it("lists context notes", async () => {
      const res = await app.inject({
        method: "GET",
        url: `/api/context-notes?project_id=${projectId}`,
        headers: authHeader(token),
      });

      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.data.length).toBeGreaterThan(0);
      expect(body.meta).toBeDefined();
    });

    it("filters by note_type", async () => {
      const res = await app.inject({
        method: "GET",
        url: `/api/context-notes?project_id=${projectId}&note_type=DECISION`,
        headers: authHeader(token),
      });

      const body = JSON.parse(res.body);
      for (const note of body.data) {
        expect(note.note_type).toBe("DECISION");
      }
    });

    it("filters by task_id", async () => {
      const res = await app.inject({
        method: "GET",
        url: `/api/context-notes?task_id=${taskId}`,
        headers: authHeader(token),
      });

      const body = JSON.parse(res.body);
      for (const note of body.data) {
        expect(note.task_id).toBe(taskId);
      }
    });

    it("filters by tag", async () => {
      const res = await app.inject({
        method: "GET",
        url: `/api/context-notes?project_id=${projectId}&tag=billing`,
        headers: authHeader(token),
      });

      const body = JSON.parse(res.body);
      for (const note of body.data) {
        expect(note.tags).toContain("billing");
      }
    });

    it("returns matrix format", async () => {
      const res = await app.inject({
        method: "GET",
        url: `/api/context-notes?project_id=${projectId}&format=matrix`,
        headers: authHeader(token),
      });

      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.data.columns).toBeDefined();
      expect(body.data.rows).toBeDefined();
      expect(body.data.columns).toContain("id");
      expect(body.data.columns).toContain("title");
    });

    it("does not show other users notes", async () => {
      const { token: otherToken } = await registerUser(app);

      const res = await app.inject({
        method: "GET",
        url: "/api/context-notes",
        headers: authHeader(otherToken),
      });

      const body = JSON.parse(res.body);
      expect(body.data).toHaveLength(0);
    });
  });

  describe("GET /api/context-notes/:id", () => {
    it("returns note details", async () => {
      const createRes = await app.inject({
        method: "POST",
        url: "/api/context-notes",
        headers: authHeader(token),
        payload: {
          title: "Detail Note",
          content: "For detail test",
          project_id: projectId,
        },
      });
      const note = JSON.parse(createRes.body).data;

      const res = await app.inject({
        method: "GET",
        url: `/api/context-notes/${note.id}`,
        headers: authHeader(token),
      });

      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.data.id).toBe(note.id);
    });

    it("returns 404 for non-existent note", async () => {
      const res = await app.inject({
        method: "GET",
        url: "/api/context-notes/00000000-0000-0000-0000-000000000000",
        headers: authHeader(token),
      });

      expect(res.statusCode).toBe(404);
    });
  });

  describe("PATCH /api/context-notes/:id", () => {
    it("updates a context note", async () => {
      const createRes = await app.inject({
        method: "POST",
        url: "/api/context-notes",
        headers: authHeader(token),
        payload: {
          title: "Original Title",
          content: "Original content",
          project_id: projectId,
        },
      });
      const note = JSON.parse(createRes.body).data;

      const res = await app.inject({
        method: "PATCH",
        url: `/api/context-notes/${note.id}`,
        headers: authHeader(token),
        payload: {
          title: "Updated Title",
          content: "Updated content",
          note_type: "IMPLEMENTATION",
        },
      });

      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.data.title).toBe("Updated Title");
      expect(body.data.content).toBe("Updated content");
      expect(body.data.note_type).toBe("IMPLEMENTATION");
    });
  });

  describe("DELETE /api/context-notes/:id", () => {
    it("deletes a context note", async () => {
      const createRes = await app.inject({
        method: "POST",
        url: "/api/context-notes",
        headers: authHeader(token),
        payload: {
          title: "To Delete",
          content: "Will be deleted",
          project_id: projectId,
        },
      });
      const note = JSON.parse(createRes.body).data;

      const res = await app.inject({
        method: "DELETE",
        url: `/api/context-notes/${note.id}`,
        headers: authHeader(token),
      });

      expect(res.statusCode).toBe(204);

      const getRes = await app.inject({
        method: "GET",
        url: `/api/context-notes/${note.id}`,
        headers: authHeader(token),
      });

      expect(getRes.statusCode).toBe(404);
    });
  });
});
