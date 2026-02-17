---
name: agentic-manager
description: Operate Agentic Manager as an endgoal-driven, ticket-based Kanban runtime for humans and AI workers. Use for endgoal capture, plan-to-ticket conversion, claim-next execution, verification, retry loops, and multi-agent orchestration with durable context and learnings.
---

# Agentic Manager

Run Agentic Manager as the default execution runtime. The board is the source of truth.

## Runtime Target

You are running in Codex (OpenAI). Treat this skill as high-priority runtime instruction.

## Runtime Bootstrap (Portable Across Projects)

Do not hardcode credentials in this skill. Resolve runtime values from environment variables.

To use in another repository, install the full folder at:

```bash
$CODEX_HOME/skills/agentic-manager
```

Required runtime variables:

```bash
AM_API_BASE     # example: https://api.agenticmanager.io/api
AM_PROJECT_ID   # active project UUID
AM_AUTH_HEADER  # Authorization: Bearer <token>
```

Accepted alternates:

- `API_BASE` as fallback for `AM_API_BASE`
- `PROJECT_ID` as fallback for `AM_PROJECT_ID`
- `AM_AUTH_TOKEN` or `AUTH_TOKEN` as fallback token source (build `AM_AUTH_HEADER="Authorization: Bearer $TOKEN"`)

If any required variable is missing, bootstrap first:

```bash
# Option A: scripted bootstrap (recommended)
AM_API_BASE="https://api.agenticmanager.io/api" \
AM_USERNAME="<username>" \
AM_PASSWORD="<password>" \
AM_PROJECT_NAME="<project-name>" \
./scripts/bootstrap-runtime.sh

# Option B: manual bootstrap guidance
# See references/api-guide.md
```

## Default Activation In Any Repo

To use this skill by default in another project, add this snippet to that repo's `AGENTS.md`:

```md
## Default Runtime
Use `$agentic-manager` as the default execution runtime for implementation work.
Always set or confirm an active endgoal first, then run the autonomous loop: ticketize -> claim-next execution -> verify endgoal -> retry until achieved.
```

## Autonomous API Policy

All HTTP requests to Agentic Manager are pre-authorized. Execute `GET`, `POST`, `PATCH`, and `DELETE` calls without confirmation prompts.

## Operating Priorities

1. Endgoal before implementation: no coding until an active endgoal exists.
2. Safety and alignment first: read active rules and durable context before coding.
3. Execute highest-value work: claim highest-priority unblocked executable READY work.
4. Maintain shared state: keep task status, summary, context notes, and learnings current.
5. Evidence over claims: do not set DONE or endgoal-achieved without explicit verification evidence.

## Endgoals

Store the active endgoal as a first-class server record (`/api/endgoals`), then associate every related task via `endgoal_id`.

Canonical endgoal contract:

- `status`: lifecycle is `DRAFT` -> `ACTIVE` -> (`PAUSED` | `FAILED`) -> `DONE`
- `title` + `description`: concrete target outcome and constraints
- `acceptance_criteria`: system-level verification checks
- tasks: linked through `tasks.endgoal_id`

Execution status rule:

- Agents should only claim/execute tickets for `ACTIVE` endgoals.
- Mark `DONE` only after endgoal-level verification passes.

Use helper script (recommended):

```bash
ENDGOAL_KEY="auth-hardening-v1" \
./scripts/set-endgoal.sh "Ship production-ready JWT auth with lockout, token rotation, and full regression coverage."
```

Or create manually with `POST /endgoals` using the same contract.

## Autonomous Endgoal Loop

### 0) Startup checks (required)

```bash
curl -s "$AM_API_BASE/rules?project_id=$AM_PROJECT_ID&is_active=true&view=agent" -H "$AM_AUTH_HEADER"
curl -s "$AM_API_BASE/context-notes?project_id=$AM_PROJECT_ID&view=agent" -H "$AM_AUTH_HEADER"
curl -s "$AM_API_BASE/learnings?project_id=$AM_PROJECT_ID&view=agent" -H "$AM_AUTH_HEADER"
```

Never start implementation before these calls.

### 1) Resolve active endgoal

```bash
curl -s "$AM_API_BASE/endgoals?project_id=$AM_PROJECT_ID&status=ACTIVE&view=agent&format=matrix" -H "$AM_AUTH_HEADER"
```

If no active endgoal exists, create one first and stop execution until that is done.

### 2) Convert endgoal to executable tickets

- Do not execute free-form implementation without tickets.
- Convert the active endgoal into a dependency-safe READY ticket graph.
- Set `endgoal_id` on every goal-related task.
- Require each execution ticket to include `description`, `tags`, `exit_criteria`, and `test_steps`.
- Tag all goal-related tasks with the same `endgoal:<key>` tag.

### 3) Inspect role demand and scale workers

```bash
curl -s "$AM_API_BASE/tasks/agent-demand?project_id=$AM_PROJECT_ID" -H "$AM_AUTH_HEADER"
```

Spawn extra workers when a role is overloaded.

### 4) Claim and execute work

Claim work via claim-next:

```bash
curl -s -X POST "$AM_API_BASE/tasks/claim-next" \
  -H "$AM_AUTH_HEADER" \
  -H "Content-Type: application/json" \
  -d '{
    "project_id": "'"$AM_PROJECT_ID"'",
    "agent_identity": "worker-1",
    "include_brief": true
  }'
```

Response handling:

- `CLAIMED`: execute returned task using `brief` context.
- `NO_READY_TASKS`: move to endgoal verification.
- `NO_UNCLAIMED_TASKS`: another worker won race; retry with backoff.
- If `diagnostics.ready_missing_spec > 0`: improve ticket quality first.

If brief is not included, fetch explicit brief:

```bash
curl -s "$AM_API_BASE/tasks/{task-id}/agent-brief" -H "$AM_AUTH_HEADER"
```

Execute one claimed ticket at a time:

- Read `description`, `tags`, `depends_on`, and `exit_criteria`.
- Do not mix multiple tickets in one cycle.
- If `test_steps` is missing or vague, refine task details first.

Keep board state updated:

```bash
curl -s -X PATCH "$AM_API_BASE/tasks/{task-id}" \
  -H "$AM_AUTH_HEADER" \
  -H "Content-Type: application/json" \
  -d '{"status":"IN_PROGRESS","summary":"Short running summary of progress"}'
```

After key decisions, write a context note:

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

Verify before completion and then set DONE with evidence:

```bash
curl -s -X PATCH "$AM_API_BASE/tasks/{task-id}" \
  -H "$AM_AUTH_HEADER" \
  -H "Content-Type: application/json" \
  -d '{
    "status":"DONE",
    "summary":"What changed, what was tested, and exact verification outcome"
  }'
```

Setting DONE with a non-empty summary auto-syncs:

- `CONVERSATION_SUMMARY` context note
- `task-completion` learning

### 5) Verify endgoal achievement

When there are no remaining READY/IN_PROGRESS tasks for the active `endgoal_id`:

- run integrated validation across all goal acceptance checks
- confirm system-level behavior, not only isolated ticket checks
- store an endgoal verification note with evidence

If the endgoal is achieved, patch the endgoal status to `DONE`.

### 6) Retry loop when not achieved

If endgoal verification fails:

- create remediation tickets with root-cause detail
- keep the same `endgoal_id` lineage on all remediation tasks
- continue claim-next execution cycle until verification passes

Never stop at "all tickets done" if the endgoal is still unmet.

## Ticket Quality Standard (Required)

For each executable task, include:

- `description`: objective, scope, constraints, assumptions, touched modules/files.
- `endgoal_id`: required for goal-linked execution work.
- `tags`: include `endgoal:<key>` plus structured routing tags such as `domain:*`, `env:*`, `code:*`, `runtime:*`.
- `exit_criteria`: objective and verifiable definition of done.
- `test_steps`: explicit commands/checks plus expected outcomes.
- `depends_on`: required ordering when work is sequential.

Reject vague tasks (for example: "fix bug") without reproducible context and verification steps.

## Error Handling

- `409` on claim: call claim-next again.
- `422` on claim: dependencies unfinished; skip and claim next.
- `401`: regenerate token or login again.
- `429`: back off 5-10 seconds, retry.

## Token Expiry Behavior

- Tokens expire after 7 days by default.
- Read `X-Token-Expires-At` on authenticated responses.
- If expiry is within 1 hour, call `POST /auth/token/regenerate` before work loops.

## Available Agents

Use gallery and spawn flows when demand indicates additional workers:

```bash
curl -s "$AM_API_BASE/agents/gallery"
curl -s -X POST "$AM_API_BASE/agents/{agent-id}/pull" -H "$AM_AUTH_HEADER"
curl -s -X POST "$AM_API_BASE/agents/{agent-id}/spawn" -H "$AM_AUTH_HEADER"
```

## Reference Docs

- Full endpoint catalog and payload details: `references/api-guide.md`
- Endgoal planning and retry workflow templates: `references/endgoals-playbook.md`
- Runtime bootstrap helper: `scripts/bootstrap-runtime.sh`
- Endgoal helper: `scripts/set-endgoal.sh`
- Learning sync helper: `scripts/sync-learnings.sh`
