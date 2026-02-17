# Agentic Manager Server

Fastify API for Agentic Manager with Redis-backed claim locking and agent-first orchestration endpoints.

## Run

```bash
pnpm --filter server dev
```

API default: `http://localhost:1234`  
Swagger: `http://localhost:1234/docs`

## Environment

```bash
cp .env.example .env
```

Variables:

- `DATABASE_URL`: PostgreSQL connection string
- `JWT_SECRET`: signing secret (minimum 8 chars)
- `JWT_EXPIRES_IN`: JWT lifetime (default `12h`)
- `PORT`: API port (default `1234`)
- `NODE_ENV`: `development` | `production` | `test`
- `CORS_ORIGIN`: optional comma-separated allowlist for production
- `REDIS_URL`: Redis connection string (default `redis://localhost:6380`)
- `TASK_CLAIM_LOCK_TTL_MS`: Redis lock TTL for claim ops (default `5000`)
- `TASK_CLAIM_LOCK_WAIT_MS`: Lock wait window before conflict (default `1500`)
- `SEED_RESET_DEMO`: when `true`, seed command resets demo project-scoped data before reseeding (default `false`)
- `LOG_LEVEL`: `fatal` | `error` | `warn` | `info` | `debug` | `trace`

## Database

- Migrations: `src/db/migrations`
- Seeds: `src/db/seeds`

Commands:

```bash
pnpm --filter server migrate
pnpm --filter server seed
```

Seed behavior:

- `pnpm --filter server seed` is non-destructive and idempotent.
- Use `pnpm --filter server seed:reset-demo` (or `SEED_RESET_DEMO=true`) only when you want to reset demo project data.

## Operating Model (Endgoal + Planner + Workers)

1. Planner (human or planner agent) stores one active endgoal in `context-notes` (`ENDGOAL` + `state:active` + `endgoal:<key>`).
2. Planner converts endgoal into READY tasks with high detail: role, priority, dependencies, tags, explicit exit criteria, and test steps.
3. Workers read rules/context/learnings first.
4. Workers claim via `POST /api/tasks/claim-next` (Redis lock avoids race conditions).
5. Workers execute one claimed ticket at a time and keep status/summaries updated.
6. Workers store decisions and `CONVERSATION_SUMMARY` notes in `context-notes` linked by `task_id`.
7. Workers poll with `view=agent&format=matrix` for token-efficient loops.
8. When no claimable work remains, agents verify endgoal acceptance checks. If unmet, they create remediation tickets and continue.

## Key Agent Endpoints

- `GET /api/tasks/agent-demand?project_id=...`
- `POST /api/tasks/claim-next`
- `POST /api/agents/:id/spawn`
- `GET /api/tasks?project_id=...&view=agent&format=matrix`
- `GET /api/tasks?project_id=...&tag=env:api&view=agent&format=matrix`
- `GET/POST/PATCH/DELETE /api/context-notes`

## Task Tags

Tasks support first-class `tags` to improve agent routing and search.

Recommended tag patterns:

- `code:<path or module>`
- `env:<api|web|worker|infra|local>`
- `domain:<business-domain>`
- `runtime:<tooling or machine profile>`

Filtering supports:

- comma-separated: `tag=env:api,domain:billing`
- repeated params: `tag=env:api&tag=code:src/modules/tasks`

## Context Notes

`context-notes` stores durable memory for agents:

- `CONTEXT`
- `BUSINESS_LOGIC`
- `IMPLEMENTATION`
- `DECISION`
- `CONVERSATION_SUMMARY` (can link to `task_id`)

## Security Features

- JWT authentication middleware
- Token revocation via `token_version`
- Route-level authorization checks
- Registration rate limiting + stricter validation
- Global rate limiting
- Security response headers
- Project-scoped access checks
- Private agent visibility enforcement
- Redis distributed lock manager for task claiming

## Notable Public Routes

- `GET /health`
- `GET /docs`
- `GET /api/agents/gallery`
- `GET /api/skills`

## Tests

```bash
pnpm --filter server test
```
