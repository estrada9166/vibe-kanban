# Agentic Manager Client

Next.js dashboard for Agentic Manager with agent-first UX, context memory, and orchestration docs.

## Run

```bash
pnpm --filter client dev
```

Default URL: `http://localhost:3000`

## Environment

Copy and update:

```bash
cp .env.example .env.local
```

Variables:
- `NEXT_PUBLIC_API_URL`: API base URL (default `http://localhost:1234`)

## Key Areas

- `src/app/(dashboard)/*`: authenticated app pages
- `src/app/(dashboard)/context/page.tsx`: durable context/business logic/summaries tab
- `src/app/(marketing)/docs/page.tsx`: API quickstart + endgoal-driven multi-agent workflow
- `src/components/tasks/task-detail-panel.tsx`: task editing + linked conversation summaries
- `src/components/agents/prompt-generator.tsx`: product-specific prompt setup + generation
- `src/lib/api/*`: typed API clients
- `src/lib/hooks/*`: React Query data hooks
- `src/lib/stores/*`: Zustand client state

## Agent-First UX Highlights

- Better quick task creation on board columns (title + role + priority).
- Enhanced full task form with role presets, dependency input, and task tags.
- Agent gallery supports runtime spawn action for multi-machine worker setup.
- Task tags are visible/filterable in board/list/task-detail views.
- New Context tab for:
  - project context
  - business logic
  - implementation notes
  - decision logs
  - task-linked conversation summaries

Recommended workflow shown in docs and prompt generator:
1. Set one active endgoal in context notes.
2. Convert the endgoal into READY tickets with detailed scope + test steps.
3. Let agents claim using `claim-next`.
4. Keep summaries/context notes updated for handoffs.
5. Verify endgoal achievement; if unmet, generate remediation tickets and continue the loop.

## Prompt Generator

The docs page (`/docs`) supports product-specific setup for:
- Codex
- Cursor
- Claude
- ChatGPT
- Generic LLM runtimes

For each product it provides:
- recommended placement
- setup checklist
- verification prompt
- startup API check command
- generated runtime prompt using:
  - endgoal capture and verification loop
  - `claim-next` orchestration
  - role demand endpoint
  - matrix response format for token efficiency
  - context-notes memory flow

## Quality

- Lint: `pnpm --filter client lint`
