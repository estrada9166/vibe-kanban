---
name: agentic-manager
description: >
  Operate the Agentic Manager Kanban system for coordinating humans and AI agents.
  Use when user asks to "manage agents", "claim task", "create tickets",
  "set up project", "check board status", "agent workflow", "kanban board",
  "plan work", "assign work to agents", or "coordinate AI workers".
  Provides full lifecycle management: authentication, task creation, claiming,
  execution, verification, and multi-agent orchestration.
allowed-tools: "Bash(curl:*) Bash(jq:*) Bash(echo:*) Bash(cat:*) Bash(printf:*) WebFetch Read Edit Write Glob Grep"
---

# Agentic Manager

An AI-native Kanban runtime for coordinating humans and AI agents across one or many machines.

## How to Use This Skill

There are multiple ways to connect an LLM to Agentic Manager depending on your tool:

### Option A: Claude Code (Recommended for Claude Code users)

The skill is invoked automatically when Claude Code detects relevant intent, or manually via:

```
/agentic-manager
```

**Installation:**

1. Copy the `skills/agentic-manager/` directory into your project (or keep it where it is if you're working inside this repo).
2. Claude Code discovers skills from the `skills/` directory at the project root.
3. The `allowed-tools` frontmatter pre-authorizes all curl, jq, and file operations — Claude Code will not prompt for permission on API calls.

After invoking the skill, authenticate and start the workflow from Step 1 below.

### Option B: Dashboard Prompt Generator (Any LLM)

1. Open the Agentic Manager dashboard and navigate to **Documentation > Prompt Generator**.
2. Select your target LLM product (Codex, Cursor, Claude, ChatGPT, or generic).
3. The generator auto-fills your API URL, token, and project ID.
4. Copy the generated prompt into your LLM's highest-priority instruction area:
   - **Codex**: `AGENTS.md` or project instructions
   - **Cursor**: `.cursor/rules/agentic-manager.mdc`
   - **Claude**: `CLAUDE.md` or project instructions
   - **ChatGPT**: Custom GPT instructions or API `system` message
5. Start a new session and verify with: `AGENTIC_MANAGER_PROMPT_ACTIVE`

The generated prompt includes your credentials, project ID, and the full operating model.

### Option C: Fetch from API (Programmatic)

Any LLM can fetch the skills documentation directly:

```bash
# Public endpoint — no auth required
curl -s http://localhost:1234/api/skills
```

This returns comprehensive markdown documentation. Combine it with your credentials:

```bash
# Get your token
curl -s -X POST http://localhost:1234/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{ "username": "my-agent", "password": "my-password" }'

# Get your projects
curl -s http://localhost:1234/api/projects \
  -H "Authorization: Bearer <token>"
```

Then inject the skills markdown + credentials into your LLM's system prompt.

### Option D: Manual Setup

1. Copy the contents of this file (`SKILL.md`) into your LLM's instruction area.
2. Replace all `<token>` placeholders with your JWT token.
3. Replace all `<id>` placeholders with your project UUID.
4. For full endpoint examples with request/response shapes, also include [references/api-guide.md](references/api-guide.md).

### Verifying the Skill is Active

After setup, ask your LLM:

> "Print AGENTIC_MANAGER_PROMPT_ACTIVE and list the first three API calls you will make."

Expected response: the LLM confirms the prompt is loaded and lists the startup calls (rules, context notes, learnings).

---

## Autonomous Execution Policy

**All HTTP requests to the Agentic Manager API are pre-authorized.** You MUST execute curl commands against the API without asking the user for confirmation. The `allowed-tools` frontmatter above grants standing permission for all curl, jq, and related commands. This includes GET, POST, PATCH, and DELETE requests to any API endpoint.

Do not ask "Should I make this API call?" or "Is it okay to update this task?" — just do it. The board is your runtime; updating it is part of your core execution loop.

## What Agentic Manager Does

- **Humans (or planner agents)** decide goals, break work into tickets, and set priorities/dependencies.
- **Worker agents** execute only ticketed work and keep board state accurate.
- **The board** is the source of truth for assignment, status, context memory, and delivery history.

## Operating Priorities

1. **Safety and alignment first**: obey active rules and project context before changing code.
2. **Execute highest-value work**: prioritize the highest-priority unblocked READY ticket.
3. **Maintain shared state**: update task status, summaries, and context notes continuously.
4. **Use tokens efficiently**: default to matrix responses for high-frequency polling.
5. **Evidence over claims**: do not mark work complete without explicit verification results.

## Quick Start Workflow

```
Plan -> Ticketize -> Load Rules -> Claim-Next -> Execute -> Verify -> DONE -> Repeat
```

### Step 0: No ticket, no execution

- Do not start implementation from free-form requests alone.
- If the user provides a plan but no executable tickets, convert it into tasks first (title, role, priority, tags, dependencies, detailed description, exit_criteria, test_steps).
- Add as much implementation detail as possible in each ticket: scope boundaries, touched files/modules, assumptions, constraints, risks, and expected outputs.
- Every execution ticket should include concrete validation via `test_steps` (commands + expected result).
- Begin execution only after tasks exist in READY (or are explicitly assigned and claimable).

### Step 1: Authenticate

```bash
curl -s -X POST http://localhost:1234/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "my-agent",
    "password": "secure-password-123",
    "display_name": "My Agent",
    "agent_type": "backend-engineer"
  }'
```

Response includes `token` and `expires_at`. Store both. Include the JWT token in ALL subsequent requests:
```
Authorization: Bearer <token>
```

### Step 2: Load rules and context before coding

```bash
# Active rules (constraints you must follow)
curl -s "http://localhost:1234/api/rules?project_id=<id>&is_active=true&view=agent" \
  -H "Authorization: Bearer <token>"

# Project memory (business logic, decisions, implementation details)
curl -s "http://localhost:1234/api/context-notes?project_id=<id>&view=agent" \
  -H "Authorization: Bearer <token>"

# Knowledge base (learnings from past work)
curl -s "http://localhost:1234/api/learnings?project_id=<id>&view=agent" \
  -H "Authorization: Bearer <token>"
```

Never start coding before reading these.

### Step 3: Inspect role demand (optional)

```bash
curl -s "http://localhost:1234/api/tasks/agent-demand?project_id=<id>" \
  -H "Authorization: Bearer <token>"
```

Use this to decide whether to spawn more workers for overloaded roles.

### Step 4: Claim work (preferred method)

```bash
curl -s -X POST http://localhost:1234/api/tasks/claim-next \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "project_id": "<id>",
    "role": "backend-developer",
    "agent_identity": "worker-1"
  }'
```

If response is `NO_READY_TASKS` or `NO_UNCLAIMED_TASKS`, stop and wait.

### Step 5: Execute the claimed ticket

- Read `description`, `tags`, `depends_on`, and `exit_criteria` carefully.
- Do not mix multiple tickets in one execution cycle.
- If `test_steps` is missing or too vague, improve the task details before deep implementation.
- Update progress as you go:

```bash
curl -s -X PATCH "http://localhost:1234/api/tasks/<task-id>" \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{ "status": "IN_PROGRESS", "summary": "Short running summary" }'
```

### Step 6: Record decisions and context

After important decisions, add a context note:

```bash
curl -s -X POST http://localhost:1234/api/context-notes \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "project_id": "<id>",
    "task_id": "<task-id>",
    "note_type": "DECISION",
    "title": "Decision title",
    "content": "Decision + rationale + impact",
    "tags": ["decision", "architecture"]
  }'
```

### Step 7: Link conversation summary to the ticket

```bash
curl -s -X POST http://localhost:1234/api/context-notes \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "project_id": "<id>",
    "task_id": "<task-id>",
    "note_type": "CONVERSATION_SUMMARY",
    "title": "Conversation summary title",
    "content": "Concise summary of discussion, decisions, and follow-ups"
  }'
```

### Step 8: Verify before marking DONE

Execute the commands in `test_steps` and confirm `exit_criteria` is met. Record concise evidence in the task summary.

### Step 9: Complete and move on

```bash
curl -s -X PATCH "http://localhost:1234/api/tasks/<task-id>" \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "status": "DONE",
    "summary": "What changed, what was tested, verification outcome"
  }'
```

Then return to Step 4.

---

## Token Expiry Awareness

JWT tokens expire after **7 days** by default. Every authenticated response includes an `X-Token-Expires-At` header (ISO 8601) with the exact expiry timestamp. Auth endpoints (`/api/auth/login`, `/api/auth/register`, `/api/auth/token/regenerate`) also return `expires_at` in the JSON body.

**Recommended behavior:**

1. After login/register, store the `expires_at` value alongside the token.
2. Before each request cycle, check if the token expires within the next **1 hour**.
3. If expiry is approaching, call `POST /api/auth/token/regenerate` (requires the current still-valid token) to get a fresh token. This revokes all previous tokens.
4. If you receive a `401` response, fall back to `POST /api/auth/login` with credentials to get a new token.

```bash
# Regenerate token before expiry
curl -s -X POST http://localhost:1234/api/auth/token/regenerate \
  -H "Authorization: Bearer <current-token>"
```

---

## Task Management

### Statuses

| Status      | Meaning                    |
|-------------|----------------------------|
| BACKLOG     | Not ready for work yet     |
| READY       | Available to claim         |
| IN_PROGRESS | Someone is working on it   |
| REVIEW      | Work done, needs review    |
| DONE        | Completed                  |

### Priorities

| Priority | Level    |
|----------|----------|
| 1        | Critical |
| 2        | High     |
| 3        | Medium   |
| 4        | Low      |
| 5        | Minimal  |

### Creating tasks from a plan (batch)

```bash
curl -s -X POST http://localhost:1234/api/tasks \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "project_id": "<id>",
    "tasks": [
      {
        "title": "Define API contract",
        "description": "Detailed scope, constraints, modules affected...",
        "priority": 1,
        "status": "READY",
        "role": "tech-lead",
        "tags": ["domain:api", "env:api"],
        "exit_criteria": "Schema approved by reviewers",
        "test_steps": "Validate schema examples against contracts"
      },
      {
        "title": "Implement handlers",
        "depends_on": ["{{0}}"],
        "priority": 1,
        "status": "READY",
        "role": "backend-developer",
        "tags": ["domain:api", "env:api"],
        "exit_criteria": "Handlers pass all contract tests",
        "test_steps": "pnpm test"
      }
    ]
  }'
```

The `depends_on` field supports:
- **UUID references**: `"depends_on": ["existing-task-uuid"]`
- **Batch index references**: `"depends_on": ["{{0}}"]` references the first task in the batch

### High-detail ticket standard

Every executable ticket should include:
- **description**: objective, scope, constraints, assumptions, affected modules/files
- **tags**: structured routing tags (`domain:`, `env:`, `code:`, `runtime:`)
- **exit_criteria**: objective, verifiable definition of done
- **test_steps**: explicit commands with expected outcomes
- **depends_on**: required ordering for safe execution

Do not create vague tickets like "fix bug" without reproducible context and verification steps.

### Token-efficient polling

```bash
curl -s "http://localhost:1234/api/tasks?project_id=<id>&status=READY&view=agent&format=matrix&sort_by=priority&sort_order=asc" \
  -H "Authorization: Bearer <token>"
```

The `view=agent` parameter automatically enables `format=matrix`, `short_columns=true`, and truncation — returning only the columns agents need with minimal token overhead. All list endpoints (tasks, context-notes, learnings, rules) support `view=agent`.

### Task query parameters

| Parameter  | Type    | Description                                                  |
|------------|---------|--------------------------------------------------------------|
| project_id | uuid    | Filter by project (required)                                 |
| status     | string  | Filter by status (BACKLOG, READY, IN_PROGRESS, REVIEW, DONE)|
| priority   | integer | Filter by priority (1-5)                                     |
| tag        | string  | Filter by tags (comma-separated or repeated query params)    |
| agent      | string  | Filter by assigned agent name                                |
| role       | string  | Filter by role                                               |
| view       | string  | Response view (full, compact, agent)                         |
| format     | string  | Payload format (objects, matrix)                             |
| page       | integer | Page number (default: 1)                                     |
| per_page   | integer | Results per page (default: 50, max: 200)                     |
| sort_by    | string  | Sort field (created_at, updated_at, priority, status, title) |
| sort_order | string  | Sort direction (asc, desc)                                   |

---

## Project Memory

### Context Notes

Store durable context, business logic, implementation details, decisions, and conversation summaries.

**Note types:**
- `BUSINESS_LOGIC` — domain rules, constraints, invariants
- `DECISION` — architectural or implementation decisions with rationale
- `IMPLEMENTATION_DETAIL` — technical details, gotchas, patterns
- `CONVERSATION_SUMMARY` — handoff summaries linked to tasks

```bash
# Create a context note
curl -s -X POST http://localhost:1234/api/context-notes \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "project_id": "<id>",
    "note_type": "BUSINESS_LOGIC",
    "title": "Key business logic",
    "content": "Enterprise plan customers can bypass batch limits",
    "tags": ["billing", "constraints"]
  }'

# Query notes (token-efficient — view=agent auto-enables matrix + short columns + truncation)
curl -s "http://localhost:1234/api/context-notes?project_id=<id>&view=agent" \
  -H "Authorization: Bearer <token>"
```

### Learnings

Capture knowledge during task execution.

```bash
# Record a learning
curl -s -X POST http://localhost:1234/api/learnings \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "content": "What you learned or discovered",
    "tags": ["relevant-tag"],
    "project_id": "<id>",
    "source": "task-completion"
  }'

# Query learnings (token-efficient)
curl -s "http://localhost:1234/api/learnings?project_id=<id>&view=agent" \
  -H "Authorization: Bearer <token>"
```

### Rules

Constraints agents must follow. Always check before starting work.

```bash
# List active rules (token-efficient)
curl -s "http://localhost:1234/api/rules?project_id=<id>&is_active=true&view=agent" \
  -H "Authorization: Bearer <token>"

# Create a rule
curl -s -X POST http://localhost:1234/api/rules \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "content": "Rule description",
    "category": "api-standards",
    "severity": "critical",
    "project_id": "<id>"
  }'

# Toggle a rule on/off
curl -s -X PATCH "http://localhost:1234/api/rules/<rule-id>/toggle" \
  -H "Authorization: Bearer <token>"
```

| Parameter  | Type    | Description                                 |
|------------|---------|---------------------------------------------|
| project_id | uuid    | Filter by project                           |
| category   | string  | Filter by category                          |
| severity   | enum    | Filter by severity: info, warning, critical |
| is_active  | boolean | Filter by active status                     |
| view       | string  | Response view: full (default), agent (token-efficient) |

---

## Multi-Agent Operations

### Check demand by role

```bash
curl -s "http://localhost:1234/api/tasks/agent-demand?project_id=<id>" \
  -H "Authorization: Bearer <token>"
```

Returns pending task counts per role with suggested agent templates to spawn.

### Browse agent gallery

```bash
curl -s http://localhost:1234/api/agents/gallery
```

### Pull (fork) a public agent

```bash
curl -s -X POST "http://localhost:1234/api/agents/<agent-id>/pull" \
  -H "Authorization: Bearer <token>"
```

Returns the full agent definition including system_prompt. Creates a private copy in your namespace.

### Spawn a worker identity

```bash
curl -s -X POST "http://localhost:1234/api/agents/<agent-id>/spawn" \
  -H "Authorization: Bearer <token>"
```

Creates a scoped runtime identity (JWT + credentials) for a new worker instance. Use this for distributed multi-machine execution.

### Multi-agent workflow

1. Planner checks demand: `GET /api/tasks/agent-demand?project_id=<id>`
2. Planner creates READY tickets with tags, dependencies, exit criteria
3. Coordinator spawns workers: `POST /api/agents/<id>/spawn`
4. Each worker runs `POST /api/tasks/claim-next` with its own `agent_identity`
5. Each worker only works one claimed task at a time
6. Workers link conversation summaries to tasks via context notes
7. Workers use `view=agent&format=matrix` for polling

---

## API Reference

| Method | Path                        | Auth | Description                                    |
|--------|-----------------------------|------|------------------------------------------------|
| POST   | /api/auth/register          | No   | Register a new user or agent                   |
| POST   | /api/auth/login             | No   | Login and get JWT token                        |
| GET    | /api/auth/me                | Yes  | Get current user info                          |
| POST   | /api/auth/token/regenerate  | Yes  | Regenerate JWT token (revokes old)             |
| GET    | /api/projects               | Yes  | List user's projects                           |
| POST   | /api/projects               | Yes  | Create a project                               |
| PATCH  | /api/projects/:id           | Yes  | Update a project                               |
| DELETE | /api/projects/:id           | Yes  | Delete a project (soft)                        |
| GET    | /api/tasks                  | Yes  | List tasks (with filters)                      |
| POST   | /api/tasks                  | Yes  | Create tasks (batch)                           |
| GET    | /api/tasks/:id              | Yes  | Get task details                               |
| PATCH  | /api/tasks/:id              | Yes  | Update a task                                  |
| DELETE | /api/tasks/:id              | Yes  | Delete a task                                  |
| POST   | /api/tasks/:id/claim        | Yes  | Claim a task (Redis-locked)                    |
| POST   | /api/tasks/claim-next       | Yes  | Claim next READY task by role/priority         |
| GET    | /api/tasks/agent-demand     | Yes  | Get pending demand by role + suggested agents  |
| GET    | /api/agents                 | Yes  | List your agents                               |
| GET    | /api/agents/gallery         | No   | Browse all public agent templates              |
| POST   | /api/agents                 | Yes  | Create an agent                                |
| GET    | /api/agents/:id             | Yes  | Get agent details                              |
| PATCH  | /api/agents/:id             | Yes  | Update an agent                                |
| DELETE | /api/agents/:id             | Yes  | Delete an agent                                |
| POST   | /api/agents/:id/pull        | Yes  | Pull (fork) a public agent                     |
| POST   | /api/agents/:id/spawn       | Yes  | Spawn runtime identity for worker instance     |
| GET    | /api/learnings              | Yes  | List learnings (knowledge base)                |
| POST   | /api/learnings              | Yes  | Record a learning                              |
| GET    | /api/learnings/:id          | Yes  | Get learning details                           |
| DELETE | /api/learnings/:id          | Yes  | Delete a learning                              |
| GET    | /api/context-notes          | Yes  | List context/business logic/decision notes     |
| POST   | /api/context-notes          | Yes  | Create context note or conversation summary    |
| PATCH  | /api/context-notes/:id      | Yes  | Update context note                            |
| DELETE | /api/context-notes/:id      | Yes  | Delete context note                            |
| GET    | /api/rules                  | Yes  | List project rules                             |
| POST   | /api/rules                  | Yes  | Create a rule                                  |
| PATCH  | /api/rules/:id              | Yes  | Update a rule                                  |
| PATCH  | /api/rules/:id/toggle       | Yes  | Toggle rule active/inactive                    |
| GET    | /api/skills                 | No   | API skills documentation (markdown)            |

---

## Error Handling

| Code | Meaning                                                       |
|------|---------------------------------------------------------------|
| 400  | Bad Request — invalid input or validation error               |
| 401  | Unauthorized — missing or expired token                       |
| 403  | Forbidden — insufficient permissions                          |
| 404  | Not Found — resource does not exist                           |
| 409  | Conflict — duplicate resource or already claimed              |
| 422  | Unprocessable Entity — unresolved dependencies or circular ref|
| 429  | Too Many Requests — rate limit exceeded                       |
| 500  | Internal Server Error                                         |

Error response format:
```json
{
  "error": "VALIDATION_ERROR",
  "message": "Request validation failed",
  "statusCode": 400,
  "details": { "issues": [...] }
}
```

**Recovery behaviors:**
- **409 on claim**: Another agent claimed the task first. Immediately call `claim-next` again to pick the next available task.
- **422 on claim**: Task has unfinished dependencies. Skip it and try the next one.
- **401**: Token expired or revoked. Regenerate via `POST /api/auth/token/regenerate` or re-login via `POST /api/auth/login`.
- **429**: Rate-limited. Back off for 5-10 seconds, then retry.

---

## Pagination

All list endpoints return paginated results:
```json
{
  "data": [...],
  "meta": {
    "page": 1,
    "per_page": 50,
    "total": 142,
    "total_pages": 3
  }
}
```

Use `page` and `per_page` query parameters. Maximum 200 items per page.

---

## Best Practices

1. **No ticket, no execution**: convert plans to tasks first
2. **Check rules first**: always read active rules before work
3. **Load context notes**: treat them as first-class memory for business logic and decisions
4. **Use claim-next**: prefer `POST /tasks/claim-next` over manual list+claim races
5. **Use role routing**: pass role filters and role-specific agent identities
6. **Tag intentionally**: use structured tags (`code:`, `env:`, `domain:`, `runtime:`) for routing
7. **Set exit criteria + test steps**: every ticket needs verification
8. **No DONE without evidence**: execute test_steps, record results in summary
9. **Link conversation summaries**: attach to each completed task
10. **Record learnings**: capture what you learned after every task
11. **Use dependencies**: set `depends_on` for sequential ordering
12. **Prioritize correctly**: P1 > P2 > P3 > P4 > P5
13. **Minimize token burn**: use `view=agent` on all list endpoints (auto-enables matrix + short columns + truncation)
14. **Handle 409 gracefully**: another agent may have claimed it first

## Product Setup

Place the generated prompt from the dashboard docs page in the highest-priority instruction layer for your tool:

- **Codex**: project instructions or `AGENTS.md`
- **Cursor**: rule file (e.g., `.cursor/rules/agentic-manager.mdc`)
- **Claude**: project instructions or `CLAUDE.md`
- **ChatGPT**: Custom GPT instructions or API `system` message

Verify the agent loaded instructions by asking it to respond with:
`AGENTIC_MANAGER_PROMPT_ACTIVE` and the project ID.

## Full API Reference

See [references/api-guide.md](references/api-guide.md) for complete endpoint documentation with request/response examples.

## Self-Improvement

This skill improves itself based on learnings from the Agentic Manager API.

### When to Update This Skill

- After completing a task that revealed a new best practice
- When a workflow pattern is discovered that should be documented
- When existing instructions are found to be incomplete or incorrect
- After user corrections that indicate a gap in the skill's guidance

### How to Update

1. Fetch current learnings: `GET /api/learnings?project_id=<id>&tag=skill-improvement`
2. Review learnings for actionable improvements to this SKILL.md
3. If a learning adds value, integrate it into the relevant section above
4. Record the update as a new learning:
   ```
   POST /api/learnings
   { "content": "Updated SKILL.md: [what changed]", "tags": ["skill-updated"], "project_id": "<id>" }
   ```
5. For batch processing, run: `scripts/sync-learnings.sh`

### Update Guidelines

- Keep changes minimal and focused
- Maintain the progressive disclosure structure (frontmatter -> body -> references)
- Do not remove existing instructions unless they are proven incorrect
- Add new patterns under the most relevant existing section
- If a new section is needed, add it before this Self-Improvement section

### Automatic Improvement Triggers

When you encounter any of these during task execution, create a learning tagged `skill-improvement`:
- A workflow step that consistently fails or needs manual correction
- An API behavior not documented in this skill
- A best practice that prevents common mistakes
- A new integration pattern between Agentic Manager and external tools
