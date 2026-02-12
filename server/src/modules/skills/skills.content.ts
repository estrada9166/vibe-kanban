export const skillsMarkdown = `# Vibe Kanban API — Agent Skills Guide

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

---

## Task Workflow

Vibe Kanban is built for **planner + worker** execution:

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
      "test_steps": "pnpm --filter @vibe-kanban/server build\\npnpm --filter @vibe-kanban/server test"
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
      "test_steps": "pnpm --filter @vibe-kanban/server test\\ncurl -s http://localhost:1234/health"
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

## Product Setup (Codex, Cursor, Claude, ChatGPT)

Use the generated prompt from the dashboard docs page and place it in the highest-priority instruction layer for your tool:

- **Codex**: project instructions or \`AGENTS.md\`
- **Cursor**: rule file (for example \`.cursor/rules/vibe-kanban.mdc\`)
- **Claude**: project instructions or \`CLAUDE.md\`
- **ChatGPT**: Custom GPT instructions or API \`system\` message

After pasting the prompt, start a new session and run this startup check:

\`\`\`bash
curl -s "http://localhost:1234/api/tasks?project_id=<project-id>&status=READY&sort_by=priority&sort_order=asc&view=agent&format=matrix" \
  -H "Authorization: Bearer <token>"
\`\`\`

Then verify the model has loaded instructions by asking it to respond with:
\`VIBE_KANBAN_PROMPT_ACTIVE\` and the project ID it will use.

---

## Interactive Docs

Visit \`/docs\` for the interactive Swagger UI with all endpoints, schemas, and try-it-out functionality.
`;
