export interface AgentSummary {
  display_name: string;
  name: string;
  description: string;
  capabilities: string[];
  default_role: string | null;
  category: string | null;
}

export interface PromptConfig {
  apiUrl: string;
  token: string;
  projectId: string;
  role?: string;
  agents?: AgentSummary[];
}

// Shared data used by both the prompt generator and the docs page UI
export const API_ENDPOINTS = [
  { method: "POST", path: "/api/auth/register", auth: false, description: "Register a new user or agent" },
  { method: "POST", path: "/api/auth/login", auth: false, description: "Login and get JWT token" },
  { method: "GET", path: "/api/auth/me", auth: true, description: "Get current user info" },
  { method: "POST", path: "/api/auth/token/regenerate", auth: true, description: "Regenerate JWT token (revokes old)" },
  { method: "GET", path: "/api/projects", auth: true, description: "List user's projects" },
  { method: "POST", path: "/api/projects", auth: true, description: "Create a project" },
  { method: "PATCH", path: "/api/projects/:id", auth: true, description: "Update a project" },
  { method: "DELETE", path: "/api/projects/:id", auth: true, description: "Delete a project (soft)" },
  { method: "GET", path: "/api/tasks", auth: true, description: "List tasks (with filters)" },
  { method: "POST", path: "/api/tasks", auth: true, description: "Create tasks (batch)" },
  { method: "GET", path: "/api/tasks/:id", auth: true, description: "Get task details" },
  { method: "PATCH", path: "/api/tasks/:id", auth: true, description: "Update a task" },
  { method: "DELETE", path: "/api/tasks/:id", auth: true, description: "Delete a task" },
  { method: "POST", path: "/api/tasks/:id/claim", auth: true, description: "Claim a task (atomic)" },
  { method: "GET", path: "/api/agents", auth: true, description: "List your agents" },
  { method: "GET", path: "/api/agents/gallery", auth: false, description: "Browse all public agent templates" },
  { method: "POST", path: "/api/agents", auth: true, description: "Create an agent" },
  { method: "GET", path: "/api/agents/:id", auth: true, description: "Get agent details" },
  { method: "PATCH", path: "/api/agents/:id", auth: true, description: "Update an agent" },
  { method: "DELETE", path: "/api/agents/:id", auth: true, description: "Delete an agent" },
  { method: "POST", path: "/api/agents/:id/pull", auth: true, description: "Pull (fork) a public agent" },
  { method: "GET", path: "/api/learnings", auth: true, description: "List learnings (knowledge base)" },
  { method: "POST", path: "/api/learnings", auth: true, description: "Record a learning" },
  { method: "GET", path: "/api/learnings/:id", auth: true, description: "Get learning details" },
  { method: "GET", path: "/api/rules", auth: true, description: "List project rules" },
  { method: "POST", path: "/api/rules", auth: true, description: "Create a rule" },
  { method: "PATCH", path: "/api/rules/:id", auth: true, description: "Update a rule" },
  { method: "PATCH", path: "/api/rules/:id/toggle", auth: true, description: "Toggle rule active/inactive" },
] as const;

export const TASK_QUERY_PARAMS = [
  { param: "project_id", type: "uuid", description: "Filter by project (required)" },
  { param: "status", type: "string", description: "Filter by status (BACKLOG, READY, IN_PROGRESS, REVIEW, DONE)" },
  { param: "priority", type: "integer", description: "Filter by priority (1-5)" },
  { param: "agent", type: "string", description: "Filter by assigned agent name" },
  { param: "role", type: "string", description: "Filter by role" },
  { param: "page", type: "integer", description: "Page number (default: 1)" },
  { param: "per_page", type: "integer", description: "Results per page (default: 50, max: 200)" },
  { param: "sort_by", type: "string", description: "Sort field (created_at, updated_at, priority, status, title)" },
  { param: "sort_order", type: "string", description: "Sort direction (asc, desc)" },
] as const;

export const ERROR_CODES = [
  { code: 400, desc: "Bad Request — invalid input or validation error" },
  { code: 401, desc: "Unauthorized — missing or invalid token" },
  { code: 403, desc: "Forbidden — insufficient permissions" },
  { code: 404, desc: "Not Found — resource does not exist" },
  { code: 409, desc: "Conflict — duplicate resource or already claimed" },
  { code: 422, desc: "Unprocessable Entity — unresolved dependencies or circular reference" },
  { code: 429, desc: "Too Many Requests — rate limit exceeded" },
  { code: 500, desc: "Internal Server Error" },
] as const;

export function generateAgentPrompt(config: PromptConfig): string {
  const { apiUrl, token, projectId, role, agents } = config;
  const base = `${apiUrl}/api`;
  const roleFilter = role ? `&role=${role}` : "";
  const roleNote = role
    ? `You are assigned the role "${role}". Only pick up tasks matching your role.`
    : "Pick up any available task that matches your capabilities.";

  const sections: string[] = [];

  // --- Credentials ---
  sections.push(`You have access to a task management API. Use it to find work, claim tasks, report progress, and record what you learn.

## Your Credentials
- API Base URL: ${base}
- Authorization: Bearer ${token}
- Project ID: ${projectId}

Include this header in EVERY request:
Authorization: Bearer ${token}`);

  // --- Workflow ---
  sections.push(`## Step-by-Step Workflow

### 1. Check project rules first
\`\`\`
GET ${base}/rules?project_id=${projectId}&is_active=true
\`\`\`
Read and follow all active rules, especially those with severity "critical".

### 2. Check previous learnings
\`\`\`
GET ${base}/learnings?project_id=${projectId}
\`\`\`
Review past learnings to avoid repeating mistakes.

### 3. Find available tasks
\`\`\`
GET ${base}/tasks?project_id=${projectId}&status=READY${roleFilter}&sort_by=priority&sort_order=asc
\`\`\`
${roleNote}
Pick the highest-priority task (priority 1 = critical, 5 = minimal).

### 4. Claim a task
\`\`\`
POST ${base}/tasks/{task-id}/claim
\`\`\`
This atomically assigns the task to you and sets status to IN_PROGRESS.
- If you get a **409**: another agent already claimed it. Move to the next task.
- If you get a **422**: the task has unfinished dependencies. Skip it for now.

### 5. Work on the task
Read the task's \`description\` and \`exit_criteria\` carefully. Do the work.

### 6. Update progress
While working, you can update the task with your findings:
\`\`\`
PATCH ${base}/tasks/{task-id}
Content-Type: application/json

{
  "description": "Original description + your findings and notes"
}
\`\`\`

### 7. Complete the task
When done, move the task to REVIEW or DONE:
\`\`\`
PATCH ${base}/tasks/{task-id}
Content-Type: application/json

{
  "status": "DONE",
  "summary": "Brief summary of what you did and the outcome"
}
\`\`\`

### 8. Record what you learned
After completing a task, capture any insights:
\`\`\`
POST ${base}/learnings
Content-Type: application/json

{
  "content": "What you learned or discovered",
  "tags": ["relevant-tag"],
  "project_id": "${projectId}",
  "source": "task-completion"
}
\`\`\``);

  // --- Full API Reference ---
  const endpointRows = API_ENDPOINTS
    .map((ep) => `| ${ep.method} | ${ep.path} | ${ep.auth ? "Yes" : "No"} | ${ep.description} |`)
    .join("\n");

  sections.push(`## API Reference

| Method | Path | Auth | Description |
|--------|------|------|-------------|
${endpointRows}`);

  // --- Task Management ---
  const taskParamRows = TASK_QUERY_PARAMS
    .map((p) => `| ${p.param} | ${p.type} | ${p.description} |`)
    .join("\n");

  sections.push(`## Task Management

### Task Statuses
| Status | Meaning |
|--------|---------|
| BACKLOG | Not ready for work yet |
| READY | Available to claim |
| IN_PROGRESS | Someone is working on it |
| REVIEW | Work done, needs review |
| DONE | Completed |

### Task Priorities
| Priority | Level |
|----------|-------|
| 1 | Critical |
| 2 | High |
| 3 | Medium |
| 4 | Low |
| 5 | Minimal |

### Task Query Parameters
| Parameter | Type | Description |
|-----------|------|-------------|
${taskParamRows}

### Creating Tasks
\`\`\`
POST ${base}/tasks
Content-Type: application/json

{
  "project_id": "${projectId}",
  "tasks": [
    {
      "title": "Task title",
      "description": "Detailed description of the work",
      "priority": 2,
      "status": "READY",
      "role": "backend-engineer",
      "exit_criteria": "What must be true for this task to be done",
      "depends_on": []
    }
  ]
}
\`\`\`

Task fields:
- **title** (required): Short task title
- **description**: Detailed description of what needs to be done
- **priority**: 1 (critical) to 5 (minimal), default 3
- **status**: Initial status (usually READY or BACKLOG)
- **role**: Role filter for routing to the right agent
- **exit_criteria**: Clear definition of done
- **depends_on**: Array of task IDs that must complete first. Use \`{{0}}\`, \`{{1}}\` to reference other tasks in the same batch by index.`);

  // --- Learnings ---
  sections.push(`## Learnings (Knowledge Base)

Record insights, corrections, and discoveries. This builds a persistent knowledge base.

### Record a learning
\`\`\`
POST ${base}/learnings
Content-Type: application/json

{
  "content": "What you learned or discovered",
  "tags": ["relevant-tag"],
  "project_id": "${projectId}",
  "source": "task-completion"
}
\`\`\`

Sources: \`task-completion\`, \`correction\`, \`discovery\`, \`review\`

### Query learnings
\`\`\`
GET ${base}/learnings?project_id=${projectId}
\`\`\`

| Parameter | Type | Description |
|-----------|------|-------------|
| project_id | uuid | Filter by project |
| agent | string | Filter by agent username |
| tag | string | Filter by tag (can pass multiple) |
| since | string | ISO date — only learnings after this date |
| search | string | Full-text search across content |

### When you get corrected
If the user corrects you or you realize a mistake, **immediately** record it:
\`\`\`
POST ${base}/learnings
Content-Type: application/json

{
  "content": "Correction: [what was wrong] -> [what is correct]. Reason: [why]",
  "tags": ["correction", "self-improvement"],
  "project_id": "${projectId}",
  "source": "correction"
}
\`\`\``);

  // --- Rules ---
  sections.push(`## Rules

Project rules define constraints agents must follow. Always check rules before starting work.

### List active rules
\`\`\`
GET ${base}/rules?project_id=${projectId}&is_active=true
\`\`\`

| Parameter | Type | Description |
|-----------|------|-------------|
| project_id | uuid | Filter by project |
| category | string | Filter by category |
| severity | enum | Filter by severity: info, warning, critical |
| is_active | boolean | Filter by active status |

### Create a rule
\`\`\`
POST ${base}/rules
Content-Type: application/json

{
  "content": "Rule description",
  "category": "api-standards",
  "severity": "critical",
  "project_id": "${projectId}"
}
\`\`\`

### Toggle a rule on/off
\`\`\`
PATCH ${base}/rules/{rule-id}/toggle
\`\`\``);

  // --- Error Handling ---
  const errorRows = ERROR_CODES
    .map((e) => `| ${e.code} | ${e.desc} |`)
    .join("\n");

  sections.push(`## Error Handling

| Code | Meaning |
|------|---------|
${errorRows}

Key behaviors:
- **409 on claim**: Another agent claimed the task first. Pick the next available task.
- **422 on claim**: Task has unfinished dependencies. Skip and try later.
- **401**: Your token may have expired. Request a new one via POST /api/auth/login.
- **429**: You're being rate-limited. Back off and retry after a delay.`);

  // --- Available Agents ---
  if (agents && agents.length > 0) {
    const agentEntries = agents
      .map((a) => {
        const caps = a.capabilities.length > 0 ? a.capabilities.join(", ") : "general";
        const role = a.default_role ? ` | Role: ${a.default_role}` : "";
        const cat = a.category ? ` | Category: ${a.category}` : "";
        return `- **${a.display_name}** (\`${a.name}\`): ${a.description}\n  Capabilities: ${caps}${role}${cat}`;
      })
      .join("\n");

    sections.push(`## Available Agents

These specialized agents are available in the system. You can browse or pull them via the API.

\`\`\`
GET ${base}/agents/gallery
POST ${base}/agents/{agent-id}/pull
\`\`\`

${agentEntries}`);
  }

  // --- Best Practices ---
  sections.push(`## Best Practices

- **Check rules first**: Always read active rules before starting any work.
- **Review learnings**: Check past learnings to avoid repeating known mistakes.
- **Use roles for routing**: Assign tasks to specific roles so the right agent picks them up.
- **Set exit criteria**: When creating tasks, include clear exit criteria so completion is unambiguous.
- **Record learnings**: After every task or correction, capture what you learned.
- **Handle 409 gracefully**: If a claim fails with 409, another agent got it — just move on.
- **Use dependencies**: Set \`depends_on\` to enforce task ordering when work must be sequential.
- **Prioritize correctly**: Always work on the highest-priority available task first (P1 > P2 > P3 > P4 > P5).`);

  return sections.join("\n\n---\n\n");
}
