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

describe("Endgoals Module", () => {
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

  it("creates an endgoal", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/endgoals",
      headers: authHeader(token),
      payload: {
        project_id: projectId,
        title: "Ship auth hardening",
        status: "ACTIVE",
        acceptance_criteria: "All auth integration tests pass",
      },
    });

    expect(res.statusCode).toBe(201);
    const body = JSON.parse(res.body);
    expect(body.data.title).toBe("Ship auth hardening");
    expect(body.data.status).toBe("ACTIVE");
  });

  it("keeps a single ACTIVE endgoal per project by pausing previous", async () => {
    const first = await app.inject({
      method: "POST",
      url: "/api/endgoals",
      headers: authHeader(token),
      payload: {
        project_id: projectId,
        title: "First active",
        status: "ACTIVE",
      },
    });
    expect(first.statusCode).toBe(201);
    const firstBody = JSON.parse(first.body);

    const second = await app.inject({
      method: "POST",
      url: "/api/endgoals",
      headers: authHeader(token),
      payload: {
        project_id: projectId,
        title: "Second active",
        status: "ACTIVE",
      },
    });
    expect(second.statusCode).toBe(201);

    const firstReload = await app.inject({
      method: "GET",
      url: `/api/endgoals/${firstBody.data.id}`,
      headers: authHeader(token),
    });

    const firstReloadBody = JSON.parse(firstReload.body);
    expect(firstReloadBody.data.status).toBe("PAUSED");
  });

  it("returns progress counts and supports task association", async () => {
    const goalRes = await app.inject({
      method: "POST",
      url: "/api/endgoals",
      headers: authHeader(token),
      payload: {
        project_id: projectId,
        title: "Count progress",
        status: "ACTIVE",
      },
    });

    const goal = JSON.parse(goalRes.body).data;

    await createTask(app, token, projectId, {
      title: "Goal task 1",
      status: "READY",
      endgoal_id: goal.id,
      description: "ready",
      tags: ["domain:test"],
      exit_criteria: "done",
      test_steps: "echo ok",
    });

    const doneTask = await createTask(app, token, projectId, {
      title: "Goal task 2",
      status: "READY",
      endgoal_id: goal.id,
      description: "ready",
      tags: ["domain:test"],
      exit_criteria: "done",
      test_steps: "echo ok",
    });

    await app.inject({
      method: "POST",
      url: `/api/tasks/${doneTask.id}/claim`,
      headers: authHeader(token),
    });

    await app.inject({
      method: "PATCH",
      url: `/api/tasks/${doneTask.id}`,
      headers: authHeader(token),
      payload: { status: "DONE", summary: "done" },
    });

    const listRes = await app.inject({
      method: "GET",
      url: `/api/endgoals?project_id=${projectId}`,
      headers: authHeader(token),
    });

    expect(listRes.statusCode).toBe(200);
    const listBody = JSON.parse(listRes.body);
    const listed = listBody.data.find((item: { id: string }) => item.id === goal.id);
    expect(listed).toBeDefined();
    expect(listed.tasks_total).toBe(2);
    expect(listed.tasks_done).toBe(1);
    expect(listed.tasks_open).toBe(1);
  });
});
