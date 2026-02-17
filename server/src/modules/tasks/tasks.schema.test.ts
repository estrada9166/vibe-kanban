import { describe, expect, it } from "vitest";
import { listTasksQuerySchema } from "./tasks.schema.js";

const PROJECT_ID = "11111111-1111-4111-8111-111111111111";
const ENDGOAL_ID = "22222222-2222-4222-8222-222222222222";

describe("listTasksQuerySchema", () => {
  it("accepts repeated status query params and search", () => {
    const parsed = listTasksQuerySchema.parse({
      project_id: PROJECT_ID,
      status: ["READY", "IN_PROGRESS"],
      search: "auth",
      per_page: "50",
    });

    expect(parsed.project_id).toBe(PROJECT_ID);
    expect(parsed.status).toEqual(["READY", "IN_PROGRESS"]);
    expect(parsed.search).toBe("auth");
    expect(parsed.per_page).toBe("50");
  });

  it("accepts comma-separated status query param", () => {
    const parsed = listTasksQuerySchema.parse({
      project_id: PROJECT_ID,
      status: "READY,IN_PROGRESS",
    });

    expect(parsed.status).toBe("READY,IN_PROGRESS");
  });

  it("accepts agent-oriented view and matrix format", () => {
    const parsed = listTasksQuerySchema.parse({
      project_id: PROJECT_ID,
      status: "READY",
      view: "agent",
      format: "matrix",
    });

    expect(parsed.view).toBe("agent");
    expect(parsed.format).toBe("matrix");
  });

  it("accepts repeated and comma-separated tags", () => {
    const parsed = listTasksQuerySchema.parse({
      project_id: PROJECT_ID,
      tag: ["env:api", "code:src/modules/tasks,domain:billing"],
    });

    expect(parsed.tag).toEqual(["env:api", "code:src/modules/tasks,domain:billing"]);
  });

  it("accepts endgoal_id filters", () => {
    const parsed = listTasksQuerySchema.parse({
      project_id: PROJECT_ID,
      endgoal_id: ENDGOAL_ID,
      status: "READY",
    });

    expect(parsed.endgoal_id).toBe(ENDGOAL_ID);
    expect(parsed.status).toBe("READY");
  });
});
