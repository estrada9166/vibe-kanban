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

describe("Tasks Module", () => {
  let app: FastifyInstance;
  let token: string;
  let projectId: string;
  let userId: string;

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

  describe("POST /api/tasks (batch create)", () => {
    it("creates a single task", async () => {
      const res = await app.inject({
        method: "POST",
        url: "/api/tasks",
        headers: authHeader(token),
        payload: {
          project_id: projectId,
          tasks: [{ title: "First task", priority: 1, status: "READY" }],
        },
      });

      expect(res.statusCode).toBe(201);
      const body = JSON.parse(res.body);
      expect(body.data).toHaveLength(1);
      expect(body.data[0].title).toBe("First task");
      expect(body.data[0].priority).toBe(1);
      expect(body.data[0].status).toBe("READY");
    });

    it("creates multiple tasks in batch", async () => {
      const res = await app.inject({
        method: "POST",
        url: "/api/tasks",
        headers: authHeader(token),
        payload: {
          project_id: projectId,
          tasks: [
            { title: "Task A", priority: 1 },
            { title: "Task B", priority: 2 },
            { title: "Task C", priority: 3 },
          ],
        },
      });

      expect(res.statusCode).toBe(201);
      const body = JSON.parse(res.body);
      expect(body.data).toHaveLength(3);
    });

    it("creates tasks with {{index}} dependencies", async () => {
      const res = await app.inject({
        method: "POST",
        url: "/api/tasks",
        headers: authHeader(token),
        payload: {
          project_id: projectId,
          tasks: [
            { title: "Parent", status: "READY" },
            { title: "Child", status: "READY", depends_on: ["{{0}}"] },
          ],
        },
      });

      expect(res.statusCode).toBe(201);
      const body = JSON.parse(res.body);
      expect(body.data).toHaveLength(2);
      expect(body.data[1].depends_on).toContain(body.data[0].id);
    });

    it("rejects circular dependencies", async () => {
      const res = await app.inject({
        method: "POST",
        url: "/api/tasks",
        headers: authHeader(token),
        payload: {
          project_id: projectId,
          tasks: [
            { title: "A", depends_on: ["{{1}}"] },
            { title: "B", depends_on: ["{{0}}"] },
          ],
        },
      });

      expect(res.statusCode).toBe(422);
    });

    it("rejects self-dependency", async () => {
      const res = await app.inject({
        method: "POST",
        url: "/api/tasks",
        headers: authHeader(token),
        payload: {
          project_id: projectId,
          tasks: [{ title: "Self", depends_on: ["{{0}}"] }],
        },
      });

      expect(res.statusCode).toBe(400);
    });

    it("returns 401 without auth", async () => {
      const res = await app.inject({
        method: "POST",
        url: "/api/tasks",
        payload: {
          project_id: projectId,
          tasks: [{ title: "No auth" }],
        },
      });

      expect(res.statusCode).toBe(401);
    });

    it("creates tasks with tags, exit_criteria, and test_steps", async () => {
      const task = await createTask(app, token, projectId, {
        title: "Tagged Task",
        tags: ["env:api", "domain:testing"],
        exit_criteria: "All tests pass",
        test_steps: "npm test",
        role: "backend-developer",
      });

      expect(task.tags).toEqual(["env:api", "domain:testing"]);
      expect(task.exit_criteria).toBe("All tests pass");
      expect(task.test_steps).toBe("npm test");
      expect(task.role).toBe("backend-developer");
    });
  });

  describe("GET /api/tasks", () => {
    it("lists tasks for a project", async () => {
      const res = await app.inject({
        method: "GET",
        url: `/api/tasks?project_id=${projectId}`,
        headers: authHeader(token),
      });

      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.data.length).toBeGreaterThan(0);
      expect(body.meta).toBeDefined();
    });

    it("filters by status", async () => {
      await createTask(app, token, projectId, { title: "Backlog Task", status: "BACKLOG" });

      const res = await app.inject({
        method: "GET",
        url: `/api/tasks?project_id=${projectId}&status=BACKLOG`,
        headers: authHeader(token),
      });

      const body = JSON.parse(res.body);
      expect(body.data.length).toBeGreaterThan(0);
      for (const task of body.data) {
        expect(task.status).toBe("BACKLOG");
      }
    });

    it("filters by role", async () => {
      await createTask(app, token, projectId, { title: "Role Task", role: "test-role" });

      const res = await app.inject({
        method: "GET",
        url: `/api/tasks?project_id=${projectId}&role=test-role`,
        headers: authHeader(token),
      });

      const body = JSON.parse(res.body);
      expect(body.data.length).toBeGreaterThan(0);
      for (const task of body.data) {
        expect(task.role).toBe("test-role");
      }
    });

    it("returns matrix format", async () => {
      const res = await app.inject({
        method: "GET",
        url: `/api/tasks?project_id=${projectId}&view=agent&format=matrix`,
        headers: authHeader(token),
      });

      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.data.columns).toBeDefined();
      expect(body.data.rows).toBeDefined();
      expect(body.data.columns).toContain("id");
      expect(body.data.columns).toContain("title");
    });

    it("supports compact view", async () => {
      const res = await app.inject({
        method: "GET",
        url: `/api/tasks?project_id=${projectId}&view=compact`,
        headers: authHeader(token),
      });

      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.data.length).toBeGreaterThan(0);
      // Compact view should not include description
      const firstTask = body.data[0];
      expect(firstTask.id).toBeDefined();
      expect(firstTask.title).toBeDefined();
    });

    it("supports search", async () => {
      await createTask(app, token, projectId, { title: "SearchableUniqueXYZ" });

      const res = await app.inject({
        method: "GET",
        url: `/api/tasks?project_id=${projectId}&search=SearchableUniqueXYZ`,
        headers: authHeader(token),
      });

      const body = JSON.parse(res.body);
      expect(body.data.length).toBe(1);
      expect(body.data[0].title).toBe("SearchableUniqueXYZ");
    });

    it("supports sorting", async () => {
      const res = await app.inject({
        method: "GET",
        url: `/api/tasks?project_id=${projectId}&sort_by=priority&sort_order=asc`,
        headers: authHeader(token),
      });

      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      const priorities = body.data.map((t: { priority: number }) => t.priority);
      for (let i = 1; i < priorities.length; i++) {
        expect(priorities[i]).toBeGreaterThanOrEqual(priorities[i - 1]);
      }
    });
  });

  describe("GET /api/tasks/:id", () => {
    it("returns task details with dependencies", async () => {
      const task = await createTask(app, token, projectId, { title: "Detail Task" });

      const res = await app.inject({
        method: "GET",
        url: `/api/tasks/${task.id}`,
        headers: authHeader(token),
      });

      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.data.id).toBe(task.id);
      expect(body.data.blocked_by).toBeDefined();
      expect(body.data.blocks).toBeDefined();
      expect(body.data.conversation_summaries).toBeDefined();
    });

    it("returns 404 for non-existent task", async () => {
      const res = await app.inject({
        method: "GET",
        url: "/api/tasks/00000000-0000-0000-0000-000000000000",
        headers: authHeader(token),
      });

      expect(res.statusCode).toBe(404);
    });
  });

  describe("PATCH /api/tasks/:id", () => {
    it("updates task fields", async () => {
      const task = await createTask(app, token, projectId);

      const res = await app.inject({
        method: "PATCH",
        url: `/api/tasks/${task.id}`,
        headers: authHeader(token),
        payload: {
          title: "Updated Title",
          priority: 1,
          summary: "Work in progress",
        },
      });

      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.data.title).toBe("Updated Title");
      expect(body.data.priority).toBe(1);
      expect(body.data.summary).toBe("Work in progress");
    });

    it("sets completed_at when status changes to DONE", async () => {
      const task = await createTask(app, token, projectId, { status: "READY" });
      // Claim it first
      await app.inject({
        method: "POST",
        url: `/api/tasks/${task.id}/claim`,
        headers: authHeader(token),
      });

      const res = await app.inject({
        method: "PATCH",
        url: `/api/tasks/${task.id}`,
        headers: authHeader(token),
        payload: { status: "DONE", summary: "All done" },
      });

      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.data.status).toBe("DONE");
      expect(body.data.completed_at).toBeDefined();
    });
  });

  describe("POST /api/tasks/:id/claim", () => {
    it("claims an unclaimed task", async () => {
      const task = await createTask(app, token, projectId, { status: "READY" });

      const res = await app.inject({
        method: "POST",
        url: `/api/tasks/${task.id}/claim`,
        headers: authHeader(token),
        payload: { agent_identity: "test-worker" },
      });

      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.data.agent).toBe("test-worker");
      expect(body.data.status).toBe("IN_PROGRESS");
      expect(body.data.claimed_at).toBeDefined();
    });

    it("returns 409 when claiming already-claimed task", async () => {
      const task = await createTask(app, token, projectId, { status: "READY" });

      await app.inject({
        method: "POST",
        url: `/api/tasks/${task.id}/claim`,
        headers: authHeader(token),
        payload: { agent_identity: "worker-1" },
      });

      const res = await app.inject({
        method: "POST",
        url: `/api/tasks/${task.id}/claim`,
        headers: authHeader(token),
        payload: { agent_identity: "worker-2" },
      });

      expect(res.statusCode).toBe(409);
    });

    it("returns 422 when task has unresolved dependencies", async () => {
      const batchRes = await app.inject({
        method: "POST",
        url: "/api/tasks",
        headers: authHeader(token),
        payload: {
          project_id: projectId,
          tasks: [
            { title: "Dep Parent", status: "READY" },
            { title: "Dep Child", status: "READY", depends_on: ["{{0}}"] },
          ],
        },
      });

      const batch = JSON.parse(batchRes.body);
      const childId = batch.data[1].id;

      const res = await app.inject({
        method: "POST",
        url: `/api/tasks/${childId}/claim`,
        headers: authHeader(token),
      });

      expect(res.statusCode).toBe(422);
    });
  });

  describe("POST /api/tasks/claim-next", () => {
    it("claims the highest-priority unclaimed READY task", async () => {
      // Use a fresh project for clean state
      const freshProject = await createProject(app, token);

      await createTask(app, token, freshProject.id, { title: "Low", priority: 5, status: "READY" });
      await createTask(app, token, freshProject.id, { title: "High", priority: 1, status: "READY" });

      const res = await app.inject({
        method: "POST",
        url: "/api/tasks/claim-next",
        headers: authHeader(token),
        payload: {
          project_id: freshProject.id,
          agent_identity: "auto-worker",
        },
      });

      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.data.claimed).toBe(true);
      expect(body.data.reason).toBe("CLAIMED");
      expect(body.data.task.title).toBe("High");
      expect(body.data.task.priority).toBe(1);
    });

    it("returns NO_READY_TASKS when none available", async () => {
      const emptyProject = await createProject(app, token);

      const res = await app.inject({
        method: "POST",
        url: "/api/tasks/claim-next",
        headers: authHeader(token),
        payload: {
          project_id: emptyProject.id,
          agent_identity: "auto-worker",
        },
      });

      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.data.claimed).toBe(false);
      expect(body.data.reason).toBe("NO_READY_TASKS");
    });

    it("filters by role", async () => {
      const roleProject = await createProject(app, token);

      await createTask(app, token, roleProject.id, { title: "Backend Task", role: "backend", status: "READY" });
      await createTask(app, token, roleProject.id, { title: "Frontend Task", role: "frontend", status: "READY" });

      const res = await app.inject({
        method: "POST",
        url: "/api/tasks/claim-next",
        headers: authHeader(token),
        payload: {
          project_id: roleProject.id,
          role: "frontend",
          agent_identity: "fe-worker",
        },
      });

      const body = JSON.parse(res.body);
      expect(body.data.claimed).toBe(true);
      expect(body.data.task.role).toBe("frontend");
    });
  });

  describe("GET /api/tasks/agent-demand", () => {
    it("returns role demand breakdown", async () => {
      const demandProject = await createProject(app, token);

      await createTask(app, token, demandProject.id, { title: "BE1", role: "backend", status: "READY" });
      await createTask(app, token, demandProject.id, { title: "BE2", role: "backend", status: "READY" });
      await createTask(app, token, demandProject.id, { title: "FE1", role: "frontend", status: "BACKLOG" });

      const res = await app.inject({
        method: "GET",
        url: `/api/tasks/agent-demand?project_id=${demandProject.id}`,
        headers: authHeader(token),
      });

      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.data.project_id).toBe(demandProject.id);
      expect(body.data.totals).toBeDefined();
      expect(body.data.roles.length).toBeGreaterThan(0);
    });
  });

  describe("DELETE /api/tasks/:id", () => {
    it("deletes a task", async () => {
      const task = await createTask(app, token, projectId, { title: "To Delete" });

      const res = await app.inject({
        method: "DELETE",
        url: `/api/tasks/${task.id}`,
        headers: authHeader(token),
      });

      expect(res.statusCode).toBe(204);

      const getRes = await app.inject({
        method: "GET",
        url: `/api/tasks/${task.id}`,
        headers: authHeader(token),
      });

      expect(getRes.statusCode).toBe(404);
    });

    it("returns 404 for non-existent task", async () => {
      const res = await app.inject({
        method: "DELETE",
        url: "/api/tasks/00000000-0000-0000-0000-000000000000",
        headers: authHeader(token),
      });

      expect(res.statusCode).toBe(404);
    });
  });
});
