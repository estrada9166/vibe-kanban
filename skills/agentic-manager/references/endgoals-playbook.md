# Endgoals Playbook

Use this playbook when an agent must deliver a real-world outcome, not just complete isolated tickets.

## Endgoal Contract

Represent one active endgoal in `/api/endgoals`.

Required fields:

- `status`: set `ACTIVE` for execution (`DRAFT` before start, `PAUSED`/`FAILED` when blocked, `DONE` only after verification)
- `title`: short outcome label
- `description`: include all sections below
- `acceptance_criteria`: concrete verification checks

Execution status rule:

- Agents execute only tickets linked to `ACTIVE` endgoals.
- If verification fails, keep status `ACTIVE`, create remediation tickets, and continue.

Recommended content template:

```md
Outcome:
- What must be true when this is done.

Constraints:
- Boundaries, non-goals, hard requirements.

Acceptance Checks:
- Concrete checks proving outcome is achieved.

Failure Signals:
- Observable signals that mean the endgoal is still unmet.
```

## Planner Flow (Endgoal -> Tickets)

1. Read active endgoal and extract acceptance checks.
2. Decompose into READY tickets grouped by validation boundaries.
3. Add dependency ordering (`depends_on`) where sequence matters.
4. Set `endgoal_id` for every related ticket and also add shared `endgoal:<key>` tag.
5. Include strict `exit_criteria` + executable `test_steps`.

Ticket sizing rule:

- Keep each ticket independently verifiable.
- Avoid mega tickets that hide failures.

## Worker Flow (Tickets -> Evidence)

1. Claim with `POST /tasks/claim-next` and `include_brief=true`.
2. Execute one ticket at a time.
3. Keep `summary` updated with concrete evidence.
4. Write decision notes for non-obvious tradeoffs.
5. Set DONE only after ticket `test_steps` pass.

## Endgoal Verification Gate

Run this gate whenever there are no claimable tickets for `endgoal_id`:

1. Execute integrated acceptance checks from the endgoal record.
2. Validate user-facing behavior (not only unit tests).
3. Record `ENDGOAL_VERIFICATION` note with exact commands and outcomes.
4. Decide:
- `achieved`: patch endgoal `status=DONE`.
- `not achieved`: keep endgoal `status=ACTIVE`, create remediation tickets, and continue loop.

## Retry Pattern (No Silent Failure)

If not achieved:

1. Capture root cause as a `DECISION` or `IMPLEMENTATION` note.
2. Create remediation READY tickets with the same `endgoal_id` and `endgoal:<key>` tag.
3. Increase validation depth for failed check classes.
4. Continue claim-next loop.

Never close an endgoal based only on ticket count.

## Multi-Agent Split Pattern

Use role-based slicing for long-running endgoals:

- `tech-lead`: define ticket graph and acceptance strategy.
- `backend-developer` / `frontend-developer`: implement scoped tickets.
- `qa-engineer`: build and run integrated checks.
- `ops` or `release`: validate deploy/runtime behaviors.

Coordination rules:

- All workers read the same active endgoal record.
- All workers use same `endgoal_id` and shared `endgoal:<key>` ticket tag.
- All workers post decision/context notes linked to task IDs.

## Minimal API Checklist

```bash
# 1) Read active endgoal
GET /api/endgoals?project_id=<id>&status=ACTIVE&view=agent&format=matrix

# 2) Create or refine READY tickets
POST /api/tasks      # include endgoal_id

# 3) Claim and execute
POST /api/tasks/claim-next
PATCH /api/tasks/:id

# 4) Write memory and learnings
POST /api/context-notes
POST /api/learnings

# 5) Verify final outcome
POST /api/context-notes   # title: ENDGOAL_VERIFICATION
PATCH /api/endgoals/:id   # status=DONE when achieved
```
