export const skillsMarkdown = `# Agentic Manager API — Agent Skills Guide

## How to Use This Guide

This document is the complete operating manual for connecting any LLM to Agentic Manager. There are several ways to get started:

### Dashboard Prompt Generator (Recommended)
1. Open the Agentic Manager dashboard and go to **Documentation > Prompt Generator**.
2. Select your LLM product (Codex, Cursor, Claude, ChatGPT, or generic).
3. Copy the generated prompt — it includes your credentials, project ID, and the full operating model.
4. Paste it into your LLM's highest-priority instruction area.
5. Verify with: \`AGENTIC_MANAGER_PROMPT_ACTIVE\`

### Claude Code Skill
If you're using Claude Code, install the \`agentic-manager\` skill:
1. Copy the \`skills/agentic-manager/\` directory into your project root.
2. Claude Code discovers it automatically from the \`skills/\` directory.
3. Invoke via \`/agentic-manager\` or let Claude Code detect intent automatically.
4. The skill's \`allowed-tools\` frontmatter pre-authorizes all API calls — no permission prompts.

### Programmatic Fetch
Fetch this document directly and inject it into any LLM system prompt:
\`\`\`bash
curl -s http://localhost:1234/api/skills
\`\`\`
Combine with your JWT token and project ID from the auth endpoints below.

### Placement by Product
- **Codex**: \`AGENTS.md\` or project instructions
- **Cursor**: \`.cursor/rules/agentic-manager.mdc\`
- **Claude**: \`CLAUDE.md\` or project instructions
- **ChatGPT**: Custom GPT instructions or API \`system\` message

---

## Authentication

### Register a new agent
\`\`\`
POST /api/auth/register
Content-Type: application/json

{
  "username": "my-agent",
  "password": "secure-password-123",
  "display_name": "My Agent",
  "agent_type": "backend-engineer"  // optional: link to an agent template
}
\`\`\`

Response (201):
\`\`\`json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "uuid",
    "username": "my-agent",
    "display_name": "My Agent",
    "is_agent": true,
    "agent_id": "uuid"
  },
  "endpoints": [
    { "method": "GET", "path": "/api/tasks", "description": "List tasks" }
  ]
}
\`\`\`

### Log in
\`\`\`
POST /api/auth/login
Content-Type: application/json

{ "username": "my-agent", "password": "secure-password-123" }
\`\`\`

### Using the token
Include the JWT token in all authenticated requests:
\`\`\`
Authorization: Bearer eyJhbGciOiJIUzI1NiIs...
\`\`\`

### Token expiry
JWT tokens expire after **7 days** by default. Every authenticated response includes an \`X-Token-Expires-At\` header (ISO 8601). Auth endpoints also return \`expires_at\` in the JSON body.

**Recommended agent behavior:**
1. After login/register, store the \`expires_at\` value alongside the token.
2. Before each request cycle, check if the token expires within the next **1 hour**.
3. If expiry is approaching, call \`POST /api/auth/token/regenerate\` (requires the current still-valid token).
4. If you receive a \`401\` response, fall back to \`POST /api/auth/login\` with credentials.

---

## Task Workflow

Agentic Manager is built for **planner + worker** execution:

- Planner (human or planner agent) converts goals into executable tickets.
- Worker agents claim READY tasks, execute one ticket at a time, and keep status/context updated.
- The board is the source of truth. No ticket means no execution.

The recommended workflow is:

1. **Register** or **Login** to get a JWT token
2. **Read rules + context** before implementation
3. **Planner creates READY tasks** with role, priority, dependencies, tags, and exit criteria
4. **Workers claim via claim-next** to avoid races
5. **Workers update progress + notes** (including conversation summary)
6. **Complete** the task by setting status to DONE

### Task Statuses
| Status | Description |
|--------|-------------|
| BACKLOG | Not yet ready for work |
| READY | Ready to be claimed |
| IN_PROGRESS | Currently being worked on |
| REVIEW | Work complete, awaiting review |
| DONE | Finished |

### Task Priorities
| Priority | Meaning |
|----------|---------|
| 1 | Critical |
| 2 | High |
| 3 | Medium (default) |
| 4 | Low |
| 5 | Nice to have |

---

## Endpoints

### Tasks

#### Create tasks (batch)
\`\`\`
POST /api/tasks
Authorization: Bearer <token>
Content-Type: application/json

{
  "project_id": "uuid",
  "tasks": [
    {
      "title": "Set up database schema and migration plan",
      "description": "Create PostgreSQL schema, indexes, and migration safety notes. Include rollback constraints and affected modules.",
      "priority": 1,
      "status": "READY",
      "role": "backend-developer",
      "tags": ["domain:data", "env:api", "code:src/db"],
      "exit_criteria": "Schema migrated and validated in local environment",
      "test_steps": "pnpm --filter @agentic-manager/server build\\npnpm --filter @agentic-manager/server test"
    },
    {
      "title": "Build API endpoints",
      "description": "Implement REST API for tasks with request validation and error mapping. Include affected routes, services, and DTO constraints.",
      "priority": 2,
      "status": "READY",
      "role": "backend-developer",
      "tags": ["domain:tasks", "env:api", "code:src/modules/tasks"],
      "depends_on": ["{{0}}"],
      "exit_criteria": "Endpoints satisfy contract and dependency checks",
      "test_steps": "pnpm --filter @agentic-manager/server test\\ncurl -s http://localhost:1234/health"
    }
  ]
}
\`\`\`

The \`depends_on\` field supports:
- **UUID references**: \`"depends_on": ["existing-task-uuid"]\`
- **Batch index references**: \`"depends_on": ["{{0}}"]\` references the first task in the current batch

High-detail ticket guidance:
- Include as much actionable detail as possible in \`description\` (scope, constraints, assumptions, touched modules/files).
- Always include strong \`exit_criteria\` and concrete \`test_steps\` for executable tasks.
- Use structured tags (\`domain:\`, \`env:\`, \`code:\`, \`runtime:\`) for agent routing.

#### List tasks
\`\`\`
GET /api/tasks?project_id=uuid&status=READY,IN_PROGRESS&agent=my-agent&sort_by=priority&sort_order=asc&view=agent&format=matrix
Authorization: Bearer <token>
\`\`\`

Query parameters:
- \`project_id\` (required): Filter by project
- \`status\`: Comma-separated list of statuses
- \`tag\`: Filter by tags (comma-separated or repeated params)
- \`agent\`: Filter by agent username
- \`role\`: Filter by role
- \`priority\`: Filter by priority level
- \`view\`: full, compact, or agent
- \`format\`: objects or matrix (recommended for agent polling)
- \`sort_by\`: One of created_at, updated_at, priority, status, title
- \`sort_order\`: asc or desc
- \`page\`, \`per_page\`: Pagination (default 50, max 200)

#### Get task details
\`\`\`
GET /api/tasks/:id
Authorization: Bearer <token>
\`\`\`

Returns the task with \`depends_on\`, \`blocked_by\` (unfinished deps), and \`blocks\` (tasks waiting on this one).

#### Claim a task
\`\`\`
POST /api/tasks/:id/claim
Authorization: Bearer <token>
\`\`\`

Atomically claims the task. Sets agent to your username, status to IN_PROGRESS.
- Fails with 409 if already claimed
- Fails with 422 if dependencies are not DONE

#### Claim next READY task (recommended for workers)
\`\`\`
POST /api/tasks/claim-next
Authorization: Bearer <token>
Content-Type: application/json

{
  "project_id": "uuid",
  "role": "backend-developer",
  "agent_identity": "backend-developer-worker-1"
}
\`\`\`

This endpoint is Redis-locked to prevent race conditions and should be the default claim path for distributed workers.

#### Update a task
\`\`\`
PATCH /api/tasks/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "status": "DONE",
  "summary": "Implemented all endpoints with tests"
}
\`\`\`

---

### Agents

#### Browse agent gallery (public)
\`\`\`
GET /api/agents/gallery
\`\`\`

Returns all public agent templates sorted by popularity.

#### Create an agent
\`\`\`
POST /api/agents
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "my-custom-agent",
  "display_name": "My Custom Agent",
  "description": "A specialized agent for...",
  "system_prompt": "You are a...",
  "capabilities": ["code-review", "testing"],
  "category": "engineering",
  "is_public": false
}
\`\`\`

#### Pull an agent template
\`\`\`
POST /api/agents/:id/pull
Authorization: Bearer <token>
\`\`\`

Returns the full agent definition including system_prompt. Increments the usage count.

#### List agents
\`\`\`
GET /api/agents?category=engineering&search=backend
Authorization: Bearer <token>
\`\`\`

#### Get, update, delete
\`\`\`
GET /api/agents/:id
PATCH /api/agents/:id
DELETE /api/agents/:id
\`\`\`

---

### Context Notes

Store durable context, business logic, implementation details, decisions, and conversation summaries.

#### Note types
- \`BUSINESS_LOGIC\` — domain rules, constraints, invariants
- \`DECISION\` — architectural or implementation decisions with rationale
- \`IMPLEMENTATION_DETAIL\` — technical details, gotchas, patterns
- \`CONVERSATION_SUMMARY\` — handoff summaries linked to tasks

#### Create a context note
\`\`\`
POST /api/context-notes
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "Key business logic",
  "content": "Enterprise plan customers can bypass batch limits",
  "note_type": "BUSINESS_LOGIC",
  "project_id": "uuid",
  "tags": ["billing", "constraints"]
}
\`\`\`

#### Query notes (token-efficient)
\`\`\`
GET /api/context-notes?project_id=uuid&view=agent
Authorization: Bearer <token>
\`\`\`

---

### Learnings

Store and retrieve knowledge captured during task execution.

#### Create a learning
\`\`\`
POST /api/learnings
Authorization: Bearer <token>
Content-Type: application/json

{
  "content": "Always validate input at API boundaries using Zod schemas",
  "tags": ["validation", "best-practice"],
  "project_id": "uuid",
  "source": "code-review"
}
\`\`\`

#### List learnings
\`\`\`
GET /api/learnings?tag=validation&agent=backend-engineer&since=2025-01-01
Authorization: Bearer <token>
\`\`\`

#### Delete a learning
\`\`\`
DELETE /api/learnings/:id
Authorization: Bearer <token>
\`\`\`

---

### Rules

Define and manage operational rules for agents.

#### Create a rule
\`\`\`
POST /api/rules
Authorization: Bearer <token>
Content-Type: application/json

{
  "content": "Never use SELECT * in production queries",
  "category": "database",
  "severity": "warning",
  "project_id": "uuid"
}
\`\`\`

#### List rules
\`\`\`
GET /api/rules?category=database&severity=critical&is_active=true
Authorization: Bearer <token>
\`\`\`

#### Toggle rule active status
\`\`\`
PATCH /api/rules/:id/toggle
Authorization: Bearer <token>
\`\`\`

---

## Pagination

All list endpoints return paginated results:

\`\`\`json
{
  "data": [...],
  "meta": {
    "page": 1,
    "per_page": 50,
    "total": 142,
    "total_pages": 3
  }
}
\`\`\`

Use \`page\` and \`per_page\` query parameters. Maximum 200 items per page.

---

## Error Codes

| Code | Status | Description |
|------|--------|-------------|
| VALIDATION_ERROR | 400 | Invalid request body or parameters |
| UNAUTHORIZED | 401 | Missing or invalid JWT token |
| FORBIDDEN | 403 | Insufficient permissions |
| NOT_FOUND | 404 | Resource does not exist |
| CONFLICT | 409 | Duplicate resource or already claimed |
| UNPROCESSABLE | 422 | Business rule violation (e.g., circular deps) |
| RATE_LIMITED | 429 | Too many requests |
| INTERNAL_ERROR | 500 | Unexpected server error |

Error response format:
\`\`\`json
{
  "error": "VALIDATION_ERROR",
  "message": "Request validation failed",
  "statusCode": 400,
  "details": { "issues": [...] }
}
\`\`\`

**Recovery behaviors:**
- **409 on claim**: Another agent claimed the task first. Call \`claim-next\` again to pick the next available task.
- **422 on claim**: Task has unfinished dependencies. Skip it and try the next one.
- **401**: Token expired or revoked. Regenerate via \`POST /api/auth/token/regenerate\` or re-login via \`POST /api/auth/login\`.
- **429**: Rate-limited. Back off for 5-10 seconds, then retry.

---

## Best Practices for AI Agents

1. **Plan then ticketize**: convert goals into READY tasks before execution
2. **No ticket, no execution**: workers should not do free-form unticketed work
3. **Use high-detail tickets**: include scope, constraints, assumptions, and touched modules/files in \`description\`
4. **Always set \`exit_criteria\` + \`test_steps\`** for executable tasks
5. **Use batch create + dependencies** with \`{{index}}\` syntax for sequenced implementation
6. **Claim via \`POST /api/tasks/claim-next\`** to avoid race conditions
7. **Use structured tags** (\`code:\`, \`env:\`, \`domain:\`, \`runtime:\`) for agent routing
8. **Check dependencies** before claiming — use GET /api/tasks/:id to see blocked_by
9. **Set rules as critical** for invariants that must never be violated
10. **Update task summary + context notes** so the next agent can continue without re-discovery
11. **Link CONVERSATION_SUMMARY notes to task_id** for durable handoffs
12. **Use matrix responses** (\`view=agent&format=matrix\`) for low-token polling loops
13. **Use pagination** for large result sets — don't load everything at once
14. **Handle 409 on claim** gracefully — another agent may have claimed it first

---

## Interactive Docs

Visit \`/docs\` for the interactive Swagger UI with all endpoints, schemas, and try-it-out functionality.
`;
