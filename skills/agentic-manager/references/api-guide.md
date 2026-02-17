# Agentic Manager Runtime Reference

## Table of Contents

- Runtime variables
- Install in another repository
- Bootstrap in a new project
- Default activation snippet
- Endgoals (required)
- Startup sequence
- Core execution endpoints
- Task model
- Planning and ticketization template
- Endgoal verification and retry loop
- Context memory and learnings
- Rules APIs
- Agent operations
- Error handling and recovery

## Runtime Variables

Use these variables instead of hardcoded credentials:

- `AM_API_BASE` (required): API base URL, example `https://api.agenticmanager.io/api`
- `AM_PROJECT_ID` (required): active project UUID
- `AM_AUTH_HEADER` (required): `Authorization: Bearer <token>`

Fallbacks supported by tooling:

- `API_BASE` -> `AM_API_BASE`
- `PROJECT_ID` -> `AM_PROJECT_ID`
- `AM_AUTH_TOKEN`/`AUTH_TOKEN` -> used to build `AM_AUTH_HEADER`

## Install In Another Repository

Copy this skill into Codex home skills, then use default activation:

```bash
mkdir -p "$CODEX_HOME/skills"
cp -R skills/agentic-manager "$CODEX_HOME/skills/agentic-manager"
```

If you are packaging from another location, copy the entire `agentic-manager` folder (including `scripts/`, `references/`, and `agents/`).

## Bootstrap In A New Project

### Option A: Scripted bootstrap (recommended)

```bash
cd skills/agentic-manager
AM_API_BASE="https://api.agenticmanager.io/api" \
AM_USERNAME="<username>" \
AM_PASSWORD="<password>" \
AM_PROJECT_NAME="<project-name>" \
./scripts/bootstrap-runtime.sh
```

Output includes ready-to-export values:

```bash
export AM_API_BASE='...'
export AM_PROJECT_ID='...'
export AM_AUTH_TOKEN='...'
export AM_AUTH_HEADER='Authorization: Bearer ...'
```

### Option B: Manual bootstrap

1. Login:

```bash
curl -s -X POST "$AM_API_BASE/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"<username>","password":"<password>"}'
```

2. List projects:

```bash
curl -s "$AM_API_BASE/projects?page=1&per_page=200" \
  -H "Authorization: Bearer <token>"
```

3. If needed, create project:

```bash
curl -s -X POST "$AM_API_BASE/projects" \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"name":"<project-name>"}'
```

4. Export vars:

```bash
export AM_API_BASE="https://api.agenticmanager.io/api"
export AM_PROJECT_ID="<project-uuid>"
export AM_AUTH_HEADER="Authorization: Bearer <token>"
```

## Default Activation Snippet

Add this to another repo's `AGENTS.md` to make this skill the default runtime:

```md
## Default Runtime
Use `$agentic-manager` as the default execution runtime for implementation work.
Always set or confirm an active endgoal first, then run the autonomous loop: ticketize -> claim-next execution -> verify endgoal -> retry until achieved.
```

## Endgoals (Required)

Create one active endgoal before ticket execution. Endgoals are stored as first-class records in `/api/endgoals`.

Canonical endgoal contract:

- `status`: lifecycle is `DRAFT` -> `ACTIVE` -> (`PAUSED` | `FAILED`) -> `DONE`
- `title` + `description`: target outcome and constraints
- `acceptance_criteria`: verification checks
- task linkage: every related ticket sets `endgoal_id`

Execution status rule:

- Agents should only claim and execute tasks associated with an `ACTIVE` endgoal.
- Keep the endgoal `ACTIVE` while remediation tickets are still being created/executed.

### Set or replace active endgoal (scripted)

```bash
ENDGOAL_KEY="auth-hardening-v1" \
./scripts/set-endgoal.sh "Ship production-ready JWT auth with lockout, token rotation, and full regression coverage."
```

The script creates a new `ACTIVE` endgoal and returns its `endgoal_id` for task association.

### Set endgoal manually via API

```bash
curl -s -X POST "$AM_API_BASE/endgoals" \
  -H "$AM_AUTH_HEADER" \
  -H "Content-Type: application/json" \
  -d '{
    "project_id":"'"$AM_PROJECT_ID"'",
    "title":"Auth hardening v1",
    "description":"Ship production-ready JWT auth with lockout, token rotation, and full regression coverage.",
    "status":"ACTIVE",
    "acceptance_criteria":"Auth integration/regression suite passes in CI and staging smoke checks succeed."
  }'
```

### Read active endgoal

```bash
curl -s "$AM_API_BASE/endgoals?project_id=$AM_PROJECT_ID&status=ACTIVE&view=agent&format=matrix" -H "$AM_AUTH_HEADER"
```

## Startup Sequence

Run in order before coding:

```bash
curl -s "$AM_API_BASE/rules?project_id=$AM_PROJECT_ID&is_active=true&view=agent" -H "$AM_AUTH_HEADER"
curl -s "$AM_API_BASE/context-notes?project_id=$AM_PROJECT_ID&view=agent" -H "$AM_AUTH_HEADER"
curl -s "$AM_API_BASE/learnings?project_id=$AM_PROJECT_ID&view=agent" -H "$AM_AUTH_HEADER"
```

Then confirm active endgoal and inspect demand:

```bash
curl -s "$AM_API_BASE/endgoals?project_id=$AM_PROJECT_ID&status=ACTIVE&view=agent&format=matrix" -H "$AM_AUTH_HEADER"
curl -s "$AM_API_BASE/tasks/agent-demand?project_id=$AM_PROJECT_ID" -H "$AM_AUTH_HEADER"
```

Claim work:

```bash
curl -s -X POST "$AM_API_BASE/tasks/claim-next" \
  -H "$AM_AUTH_HEADER" \
  -H "Content-Type: application/json" \
  -d '{"project_id":"'"$AM_PROJECT_ID"'","agent_identity":"worker-1","include_brief":true}'
```

## Core Execution Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/tasks | Yes | List tasks |
| POST | /api/tasks | Yes | Batch create tasks |
| GET | /api/tasks/:id | Yes | Task details |
| GET | /api/tasks/:id/agent-brief | Yes | Compact rules/context/learnings bundle for claimed work |
| PATCH | /api/tasks/:id | Yes | Update status/summary |
| POST | /api/tasks/:id/claim | Yes | Claim specific task |
| POST | /api/tasks/claim-next | Yes | Claim next executable READY task |
| GET | /api/tasks/agent-demand | Yes | Demand by role |
| GET | /api/endgoals | Yes | List endgoals and progress |
| POST | /api/endgoals | Yes | Create endgoal |
| GET | /api/endgoals/:id | Yes | Endgoal details |
| PATCH | /api/endgoals/:id | Yes | Update endgoal status/details |
| DELETE | /api/endgoals/:id | Yes | Delete endgoal |
| GET | /api/rules | Yes | Active/project rules |
| POST | /api/rules | Yes | Create rule |
| PATCH | /api/rules/:id | Yes | Update rule |
| PATCH | /api/rules/:id/toggle | Yes | Toggle rule |
| GET | /api/context-notes | Yes | List notes |
| POST | /api/context-notes | Yes | Create note/summary |
| PATCH | /api/context-notes/:id | Yes | Update note |
| DELETE | /api/context-notes/:id | Yes | Delete note |
| GET | /api/learnings | Yes | List learnings |
| POST | /api/learnings | Yes | Create learning |
| DELETE | /api/learnings/:id | Yes | Delete learning |
| GET | /api/agents/gallery | No | Browse public agents |
| POST | /api/agents/:id/pull | Yes | Pull/fork agent |
| POST | /api/agents/:id/spawn | Yes | Spawn worker identity |

## Task Model

### Statuses

| Status | Meaning |
|--------|---------|
| BACKLOG | Not ready |
| READY | Claimable |
| IN_PROGRESS | Being worked |
| REVIEW | Waiting review |
| DONE | Completed |

### Priorities

| Priority | Level |
|----------|-------|
| 1 | Critical |
| 2 | High |
| 3 | Medium |
| 4 | Low |
| 5 | Minimal |

### Common task query parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| project_id | uuid | Required project filter |
| status | string | BACKLOG, READY, IN_PROGRESS, REVIEW, DONE |
| priority | integer | 1-5 |
| tag | string | Comma-separated or repeated |
| role | string | Role filter |
| agent | string | Assigned agent |
| view | string | full, compact, agent |
| format | string | objects, matrix |
| sort_by | string | created_at, updated_at, priority, status, title |
| sort_order | string | asc, desc |

Token-efficient polling pattern:

```bash
curl -s "$AM_API_BASE/tasks?project_id=$AM_PROJECT_ID&status=READY&sort_by=priority&sort_order=asc&view=agent&format=matrix" -H "$AM_AUTH_HEADER"
```

## Planning And Ticketization Template

Use high-detail tasks with scope, constraints, tags, dependencies, exit criteria, and test steps.

Important:
- include top-level `endgoal_id` in task batch creation
- include `endgoal:<key>` tag for routing/search convenience

```bash
curl -s -X POST "$AM_API_BASE/tasks" \
  -H "$AM_AUTH_HEADER" \
  -H "Content-Type: application/json" \
  -d '{
    "project_id": "'"$AM_PROJECT_ID"'",
    "endgoal_id": "<active-endgoal-id>",
    "tasks": [
      {
        "title": "Define auth contract for endgoal",
        "description": "Define endpoint schemas, auth behavior, and error model with concrete examples and compatibility constraints.",
        "priority": 1,
        "status": "READY",
        "role": "tech-lead",
        "tags": ["endgoal:auth-hardening-v1", "domain:auth", "env:api", "code:src/modules/auth"],
        "exit_criteria": "Contract approved by backend and QA",
        "test_steps": "Validate schema examples and error matrix against acceptance criteria"
      },
      {
        "title": "Implement endpoint handlers",
        "description": "Implement handlers matching contract with validation and error mapping.",
        "priority": 1,
        "status": "READY",
        "role": "backend-developer",
        "tags": ["endgoal:auth-hardening-v1", "domain:auth", "env:api", "code:src/modules/auth"],
        "depends_on": ["{{0}}"],
        "exit_criteria": "Contract tests and regression checks pass",
        "test_steps": "pnpm --filter @agentic-manager/server test"
      }
    ]
  }'
```

## Endgoal Verification And Retry Loop

When no claimable tasks remain for an active endgoal:

1. Execute integrated validation across all endgoal acceptance checks.
2. Write an `ENDGOAL_VERIFICATION` context note with evidence.
3. If checks pass, patch `/api/endgoals/:id` with `status=DONE`.
4. If checks fail, create remediation READY tickets with the same `endgoal_id` and continue claim-next.

### Verification note template

```bash
curl -s -X POST "$AM_API_BASE/context-notes" \
  -H "$AM_AUTH_HEADER" \
  -H "Content-Type: application/json" \
  -d '{
    "project_id":"'"$AM_PROJECT_ID"'",
    "title":"ENDGOAL_VERIFICATION",
    "note_type":"DECISION",
    "content":"Validation evidence: <commands + outcomes>. Verdict: achieved|not_achieved.",
    "tags":["endgoal","verification","endgoal:auth-hardening-v1"]
  }'
```

## Context Memory And Learnings

Create decision note:

```bash
curl -s -X POST "$AM_API_BASE/context-notes" \
  -H "$AM_AUTH_HEADER" \
  -H "Content-Type: application/json" \
  -d '{
    "project_id":"'"$AM_PROJECT_ID"'",
    "task_id":"{task-id}",
    "note_type":"DECISION",
    "title":"Decision title",
    "content":"Decision + rationale + impact",
    "tags":["decision","architecture"]
  }'
```

Create learning:

```bash
curl -s -X POST "$AM_API_BASE/learnings" \
  -H "$AM_AUTH_HEADER" \
  -H "Content-Type: application/json" \
  -d '{
    "project_id":"'"$AM_PROJECT_ID"'",
    "content":"What you learned or discovered",
    "tags":["relevant-tag"],
    "source":"task-completion"
  }'
```

Auto-sync behavior:

- Setting task `status=DONE` with non-empty `summary` auto-creates/updates:
- `CONVERSATION_SUMMARY` context note
- `task-completion` learning

## Rules APIs

```bash
curl -s "$AM_API_BASE/rules?project_id=$AM_PROJECT_ID&is_active=true&view=agent" -H "$AM_AUTH_HEADER"

curl -s -X POST "$AM_API_BASE/rules" \
  -H "$AM_AUTH_HEADER" \
  -H "Content-Type: application/json" \
  -d '{"content":"Rule description","category":"api-standards","severity":"critical","project_id":"'"$AM_PROJECT_ID"'"}'

curl -s -X PATCH "$AM_API_BASE/rules/{rule-id}/toggle" -H "$AM_AUTH_HEADER"
```

## Agent Operations

Core calls:

```bash
curl -s "$AM_API_BASE/agents/gallery"
curl -s -X POST "$AM_API_BASE/agents/{agent-id}/pull" -H "$AM_AUTH_HEADER"
curl -s -X POST "$AM_API_BASE/agents/{agent-id}/spawn" -H "$AM_AUTH_HEADER"
```

## Error Handling And Recovery

| Code | Meaning | Recovery |
|------|---------|----------|
| 400 | Validation error | Fix request shape |
| 401 | Unauthorized | Regenerate token or login |
| 403 | Forbidden | Check permissions/project |
| 404 | Missing resource | Verify IDs |
| 409 | Conflict | On claim, immediately claim-next again |
| 422 | Dependency/business violation | Skip blocked task, claim next |
| 429 | Rate limited | Back off 5-10 seconds |
| 500 | Internal error | Retry with backoff, preserve context |

Token expiry notes:

- Default expiry is 7 days.
- Auth responses include `expires_at`.
- Authenticated responses include `X-Token-Expires-At`.
- Regenerate when expiry is within 1 hour.
