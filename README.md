# Agentic Manager

AI-native Kanban workspace for human + agent teams, optimized for distributed multi-agent execution.

This monorepo contains:
- `client/`: Next.js dashboard and docs UI
- `server/`: Fastify + Kysely API
- `tasks/`: planning and lessons notes

## Architecture

- Frontend: Next.js App Router, React Query, Zustand, shadcn/ui
- Backend: Fastify, Zod validation, JWT auth, PostgreSQL (Kysely), Redis locks
- Database: PostgreSQL migrations + seeds (`server/src/db`)

## Local Setup

1. Install dependencies:
```bash
pnpm install
```
2. Start infrastructure (Postgres + Redis):
```bash
docker compose up -d
```
3. Configure server env:
```bash
cp server/.env.example server/.env
```
4. Run migrations and seeds:
```bash
pnpm db:migrate
pnpm db:seed
```
Seed behavior:
- `pnpm db:seed` is non-destructive and idempotent.
- To intentionally reset demo project data, run `pnpm db:seed:reset-demo`.
5. Start both apps:
```bash
pnpm dev
```

Client: `http://localhost:3000`  
API: `http://localhost:1234`  
Swagger: `http://localhost:1234/docs`

## Core Scripts

- `pnpm dev:prepare`: run migrations + seeds
- `pnpm dev`: run `dev:prepare` first, then start client + server
- `pnpm dev:server`: run `dev:prepare` first, then start Fastify server
- `pnpm dev:client`: run Next.js app
- `pnpm db:migrate`: run DB migrations
- `pnpm db:seed`: run DB seeds
- `pnpm db:seed:reset-demo`: reset demo project-scoped seeded data, then reseed
- `pnpm --filter client lint`: lint frontend
- `pnpm --filter server build`: type-build backend
- `pnpm --filter server test`: run backend tests

## Endgoal-Driven Agent Workflow (Recommended)

1. Create one active endgoal in `/api/endgoals` (`status=ACTIVE`).
2. Convert the endgoal into READY tickets with high detail (scope, constraints, tags, dependencies, exit criteria, test_steps) and link them with `endgoal_id`.
3. Load rules + memory:
```bash
GET /api/rules?project_id=...&is_active=true
GET /api/context-notes?project_id=...&format=matrix
GET /api/learnings?project_id=...
```
4. Check pending demand by role:
```bash
GET /api/tasks/agent-demand?project_id=...
```
5. Spawn extra worker identities when a role is overloaded:
```bash
POST /api/agents/:id/spawn
```
6. Each worker claims work through:
```bash
POST /api/tasks/claim-next
```
7. Workers poll tasks using token-efficient format:
```bash
GET /api/tasks?project_id=...&status=READY&view=agent&format=matrix
```
Tip: filter by tag when assigning specialized work:
```bash
GET /api/tasks?project_id=...&status=READY&tag=env:api&view=agent&format=matrix
```
8. Workers link conversation summaries and decisions to task-linked context notes:
```bash
POST /api/context-notes
```
9. When tickets are exhausted, run integrated endgoal verification. If not achieved, create remediation tickets and continue the loop.

## API Notes

- All protected endpoints require `Authorization: Bearer <token>`.
- List endpoints return:
```json
{
  "data": [],
  "meta": {
    "page": 1,
    "per_page": 50,
    "total": 0,
    "total_pages": 0
  }
}
```
- Token-efficient option for high-frequency agent polling:
  - use `format=matrix` (returns `columns` + `rows`)
  - pair with `view=agent` on task lists
- Public endpoints:
  - `GET /health`
  - `GET /docs`
  - `GET /api/agents/gallery`
  - `GET /api/skills`

## What’s New

- Redis-backed distributed locking for task claim paths.
- `POST /api/tasks/claim-next` for safe role-based worker claiming.
- `GET /api/tasks/agent-demand` for role demand and scaling signals.
- Task-level tags (`tags`) for agent routing/querying by code area, environment, domain, or runtime context.
- `POST /api/agents/:id/spawn` for additional worker runtime identities.
- `context-notes` module for:
  - project context
  - business logic
  - implementation notes
  - decisions
  - conversation summaries linked to tickets
- Default rules are auto-seeded for every new project.
- Registration validation hardened + stricter register rate limits.

## Prompt Generator (Codex/Cursor/Claude/ChatGPT)

Use the dashboard docs page (`/docs` tab: Prompt Generator):

1. Select target LLM product.
2. Copy setup instructions and placement target (for example `AGENTS.md`, `.cursor/rules/...`, `CLAUDE.md`, or system instructions).
3. Copy the generated prompt.
4. Start a fresh session and run the startup verification prompt.
5. Confirm the model responds with `AGENTIC_MANAGER_PROMPT_ACTIVE` before real work.
6. Follow the runtime lifecycle in the prompt: set endgoal -> ticketize -> claim-next execution -> verify endgoal -> retry until achieved.

## Security Baseline

- JWT auth with token version revocation
- Route-level auth guards
- Global + auth-route rate limiting
- Security response headers
- Project ownership checks on project/task/context resources
- Agent visibility rules (private agents are owner-only)
- Redis lock manager for claim race prevention

## Documentation

- API docs UI: `GET /docs`
- Agent skills markdown: `GET /api/skills`
- Frontend docs page: `/docs`
