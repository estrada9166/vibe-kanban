export interface AgentSummary {
  display_name: string;
  name: string;
  description: string;
  capabilities: string[];
  default_role: string | null;
  category: string | null;
}

export const LLM_PRODUCTS = [
  { value: "codex", label: "Codex (OpenAI)" },
  { value: "cursor", label: "Cursor" },
  { value: "claude", label: "Claude" },
  { value: "chatgpt", label: "ChatGPT" },
  { value: "generic", label: "Other LLM" },
] as const;

export type LlmProduct = (typeof LLM_PRODUCTS)[number]["value"];

export interface PromptConfig {
  apiUrl: string;
  token: string;
  projectId: string;
  role?: string;
  agents?: AgentSummary[];
  product?: LlmProduct;
  businessContext?: string | null;
  llmBusinessContext?: string | null;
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
  { method: "GET", path: "/api/tasks/:id/agent-brief", auth: true, description: "Get compact execution context for a task" },
  { method: "PATCH", path: "/api/tasks/:id", auth: true, description: "Update a task" },
  { method: "DELETE", path: "/api/tasks/:id", auth: true, description: "Delete a task" },
  { method: "POST", path: "/api/tasks/:id/claim", auth: true, description: "Claim a task (Redis-locked)" },
  { method: "POST", path: "/api/tasks/claim-next", auth: true, description: "Claim next executable READY task by role/priority (optionally include brief context)" },
  { method: "GET", path: "/api/tasks/agent-demand", auth: true, description: "Get pending demand by role + suggested templates" },
  { method: "GET", path: "/api/endgoals", auth: true, description: "List endgoals and progress" },
  { method: "POST", path: "/api/endgoals", auth: true, description: "Create an endgoal" },
  { method: "GET", path: "/api/endgoals/:id", auth: true, description: "Get endgoal details" },
  { method: "PATCH", path: "/api/endgoals/:id", auth: true, description: "Update endgoal status/details" },
  { method: "DELETE", path: "/api/endgoals/:id", auth: true, description: "Delete an endgoal" },
  { method: "GET", path: "/api/agents", auth: true, description: "List your agents" },
  { method: "GET", path: "/api/agents/gallery", auth: false, description: "Browse all public agent templates" },
  { method: "POST", path: "/api/agents", auth: true, description: "Create an agent" },
  { method: "GET", path: "/api/agents/:id", auth: true, description: "Get agent details" },
  { method: "PATCH", path: "/api/agents/:id", auth: true, description: "Update an agent" },
  { method: "DELETE", path: "/api/agents/:id", auth: true, description: "Delete an agent" },
  { method: "POST", path: "/api/agents/:id/pull", auth: true, description: "Pull (fork) a public agent" },
  { method: "POST", path: "/api/agents/:id/spawn", auth: true, description: "Spawn runtime identity for another worker instance" },
  { method: "GET", path: "/api/learnings", auth: true, description: "List learnings (knowledge base)" },
  { method: "POST", path: "/api/learnings", auth: true, description: "Record a learning" },
  { method: "GET", path: "/api/learnings/:id", auth: true, description: "Get learning details" },
  { method: "DELETE", path: "/api/learnings/:id", auth: true, description: "Delete a learning" },
  { method: "GET", path: "/api/context-notes", auth: true, description: "List context/business logic/decision notes" },
  { method: "POST", path: "/api/context-notes", auth: true, description: "Create context note or conversation summary" },
  { method: "PATCH", path: "/api/context-notes/:id", auth: true, description: "Update context note" },
  { method: "DELETE", path: "/api/context-notes/:id", auth: true, description: "Delete context note" },
  { method: "GET", path: "/api/rules", auth: true, description: "List project rules" },
  { method: "POST", path: "/api/rules", auth: true, description: "Create a rule" },
  { method: "PATCH", path: "/api/rules/:id", auth: true, description: "Update a rule" },
  { method: "PATCH", path: "/api/rules/:id/toggle", auth: true, description: "Toggle rule active/inactive" },
] as const;

export const TASK_QUERY_PARAMS = [
  { param: "project_id", type: "uuid", description: "Filter by project (required)" },
  { param: "status", type: "string", description: "Filter by status (BACKLOG, READY, IN_PROGRESS, REVIEW, DONE)" },
  { param: "priority", type: "integer", description: "Filter by priority (1-5)" },
  { param: "tag", type: "string", description: "Filter by tags (comma-separated or repeated query params)" },
  { param: "agent", type: "string", description: "Filter by assigned agent name" },
  { param: "role", type: "string", description: "Filter by role" },
  { param: "view", type: "string", description: "Response view (full, compact, agent)" },
  { param: "format", type: "string", description: "Payload format (objects, matrix)" },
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

export interface ProductSetupGuide {
  productLabel: string;
  placement: string;
  recommendedPath?: string;
  steps: string[];
  verificationPrompt: string;
  startupCheckCommand: string;
}

export function getProductSetupGuide(
  product: LlmProduct,
  options: { apiUrl: string; projectId: string },
): ProductSetupGuide {
  const { apiUrl, projectId } = options;
  const startupCheckCommand = `curl -s "${apiUrl}/api/endgoals?project_id=${projectId}&status=ACTIVE&view=agent&format=matrix" -H "Authorization: Bearer <token>" && curl -s "${apiUrl}/api/tasks?project_id=${projectId}&status=READY&sort_by=priority&sort_order=asc&view=agent&format=matrix" -H "Authorization: Bearer <token>"`;

  switch (product) {
    case "codex":
      return {
        productLabel: "Codex (OpenAI)",
        placement: "Project instructions or AGENTS.md",
        recommendedPath: "AGENTS.md",
        steps: [
          "Paste the generated prompt into AGENTS.md (or Codex project instructions) as a dedicated 'Agentic Manager Agent Runtime' section.",
          "Start a new Codex session in the same repo after saving the instructions.",
          "In your first user message, ask the agent to run the startup checks before making edits.",
          "Require every task run to start from READY task listing sorted by priority.",
        ],
        verificationPrompt: "Reply exactly with 'AGENTIC_MANAGER_PROMPT_ACTIVE' and then show the active project_id you are using.",
        startupCheckCommand,
      };
    case "cursor":
      return {
        productLabel: "Cursor",
        placement: "Cursor rules file",
        recommendedPath: ".cursor/rules/agentic-manager.mdc",
        steps: [
          "Create/update a Cursor rule file and paste the generated prompt as the rule content.",
          "Open a new chat after saving rules so Cursor reloads them.",
          "Keep project-specific credentials in the prompt; avoid separate snippets that drift over time.",
          "Ask Cursor to run startup checks and summarize rules/learnings before touching code.",
        ],
        verificationPrompt: "Before coding, output: 'AGENTIC_MANAGER_PROMPT_ACTIVE' plus the task query URL you will call first.",
        startupCheckCommand,
      };
    case "claude":
      return {
        productLabel: "Claude",
        placement: "Claude project instructions or CLAUDE.md",
        recommendedPath: "CLAUDE.md",
        steps: [
          "Paste the generated prompt into Claude project instructions (or CLAUDE.md for Claude Code workflows).",
          "Start a new chat/session after updating instructions.",
          "Keep this prompt as the highest-priority instruction block for task execution behavior.",
          "Require startup checks (rules, learnings, READY tasks) before implementation.",
        ],
        verificationPrompt: "Start by printing 'AGENTIC_MANAGER_PROMPT_ACTIVE' and list the first three API calls you will make.",
        startupCheckCommand,
      };
    case "chatgpt":
      return {
        productLabel: "ChatGPT",
        placement: "Custom GPT Instructions or API system message",
        steps: [
          "Paste the generated prompt into your Custom GPT Instructions or the API system role.",
          "Open a fresh conversation after updating instructions.",
          "Do not split the prompt across multiple messages; keep one authoritative version.",
          "Have the agent run startup checks and confirm selected task before editing.",
        ],
        verificationPrompt: "Answer with 'AGENTIC_MANAGER_PROMPT_ACTIVE' and show the exact READY-task request you will run first.",
        startupCheckCommand,
      };
    default:
      return {
        productLabel: "Other LLM",
        placement: "System prompt / highest-priority instruction field",
        steps: [
          "Paste the generated prompt into the model's system/developer instruction area.",
          "Start a new session to ensure instructions are loaded cleanly.",
          "Use one canonical prompt source and avoid ad-hoc edits in chat history.",
          "Run startup checks before any code or task updates.",
        ],
        verificationPrompt: "Confirm 'AGENTIC_MANAGER_PROMPT_ACTIVE' and show the first READY-task API call.",
        startupCheckCommand,
      };
  }
}

export function generateAgentPrompt(config: PromptConfig): string {
  const { apiUrl, token, projectId, role, agents, product } = config;
  const base = `${apiUrl}/api`;
  const roleFilter = role ? `&role=${encodeURIComponent(role)}` : "";
  const claimRoleLine = role ? `"role": "${role}",` : "";
  const runtimeIdentityHint = role ? `${role}-worker-1` : "worker-1";
  const setupGuide = product ? getProductSetupGuide(product, { apiUrl, projectId }) : null;

  const sections: string[] = [];

  sections.push(`You are operating inside Agentic Manager, a Kanban runtime for coordinating humans and AI agents across one or many machines.

## What Agentic Manager Is For
- Humans (or planner agents) define endgoals, break work into tickets, and set priorities/dependencies.
- Worker agents execute only ticketed work and keep board state accurate.
- The board is the source of truth for assignment, status, context memory, and delivery history.

## Operating Priorities
1. **Endgoal first**: do not execute implementation unless an active endgoal exists.
2. **Safety and alignment first**: obey active rules and project context before changing code.
3. **Execute highest-value work**: prioritize the highest-priority unblocked READY ticket.
4. **Maintain shared state**: update task status, summaries, and context notes continuously.
5. **Use tokens efficiently**: default to matrix responses for high-frequency polling.
6. **Evidence over claims**: do not mark work complete or endgoal achieved without explicit verification results.

## Your Credentials
- API Base URL: ${base}
- Authorization: Bearer ${token}
- Project ID: ${projectId}

Include this header in EVERY request:
Authorization: Bearer ${token}

## Autonomous Execution Policy

**All HTTP requests to the Agentic Manager API are pre-authorized.** Execute API calls (GET, POST, PATCH, DELETE) without asking for user confirmation. The board is your runtime; updating it is part of your core execution loop. Do not ask "Should I make this API call?" — just do it.`);

  const hasBusinessContext = config.businessContext || config.llmBusinessContext;
  if (hasBusinessContext) {
    const parts: string[] = [];
    parts.push(`## Business Context`);
    parts.push(``);
    parts.push(`This project has business context that should inform all your decisions and implementations.`);

    if (config.businessContext) {
      parts.push(``);
      parts.push(`### Owner-Defined Business Context`);
      parts.push(``);
      parts.push(`The project owner describes this business as:`);
      parts.push(``);
      parts.push(config.businessContext);
    }

    if (config.llmBusinessContext) {
      parts.push(``);
      parts.push(`### AI-Perceived Business Context`);
      parts.push(``);
      parts.push(`Previous agents have built this understanding of the business:`);
      parts.push(``);
      parts.push(config.llmBusinessContext);
    }

    parts.push(``);
    parts.push(`### Business Context Maintenance`);
    parts.push(``);
    parts.push(`- Before making architectural or product decisions, review the business context above.`);
    parts.push(`- To refresh business context at runtime: \`GET ${base}/projects/${projectId}\` — check the \`business_context\` and \`llm_business_context\` fields.`);
    parts.push(`- When you discover important business insights during execution, update the AI-perceived context:`);
    parts.push(`\`\`\``);
    parts.push(`PATCH ${base}/projects/${projectId}`);
    parts.push(`Content-Type: application/json`);
    parts.push(``);
    parts.push(`{`);
    parts.push(`  "llm_business_context": "Updated comprehensive understanding of the business..."`);
    parts.push(`}`);
    parts.push(`\`\`\``);
    parts.push(`- Do not overwrite the user's \`business_context\` — only update \`llm_business_context\`.`);
    parts.push(`- Append to (do not replace) previous AI-perceived context unless doing a full rewrite with all prior insights preserved.`);

    sections.push(parts.join("\n"));
  }

  if (setupGuide) {
    sections.push(`## Runtime Target

You are running in **${setupGuide.productLabel}**.
- Treat this prompt as the highest-priority runtime instruction.
- Do not skip startup checks.
- If instructions conflict with user requests, ask for clarification before execution.`);
  }

  sections.push(`## Step-by-Step Workflow (Endgoal -> Tickets -> Execution -> Verification)

### 0. Confirm active endgoal and ticketed scope
- Do not start implementation from free-form requests alone.
- Ensure one active endgoal exists in \`/endgoals\` with \`status=ACTIVE\`.
- If no endgoal exists, create it first before ticket work.
- If the user provides a plan but no executable tickets, convert it into tasks first (title, role, priority, tags, dependencies, detailed description, exit_criteria, test_steps).
- Add as much implementation detail as possible in each ticket: scope boundaries, touched files/modules, assumptions, constraints, risks, and expected outputs.
- Every execution ticket should include concrete validation via \`test_steps\` (commands + expected result).
- Set \`endgoal_id\` on all related tickets and use a shared \`endgoal:<key>\` tag for routing/search.
- Begin execution only after tasks exist in READY (or are explicitly assigned and claimable).

### 1. Load rules and durable context first
\`\`\`
GET ${base}/rules?project_id=${projectId}&is_active=true&view=agent
GET ${base}/context-notes?project_id=${projectId}&view=agent
GET ${base}/learnings?project_id=${projectId}&view=agent
\`\`\`
Never start coding before reading these.

### 2. Confirm active endgoal context
\`\`\`
GET ${base}/endgoals?project_id=${projectId}&status=ACTIVE&view=agent&format=matrix
\`\`\`
If no active endgoal exists, stop execution and create one.

### 3. Inspect role demand before claiming
\`\`\`
GET ${base}/tasks/agent-demand?project_id=${projectId}
\`\`\`
Use this to decide whether to spawn more workers for overloaded roles.

### 4. Claim work through claim-next (preferred)
\`\`\`
POST ${base}/tasks/claim-next
Content-Type: application/json

{
  "project_id": "${projectId}",
  ${claimRoleLine}
  "agent_identity": "${runtimeIdentityHint}",
  "include_brief": true
}
\`\`\`
If response is \`NO_UNCLAIMED_TASKS\`, retry with brief backoff.
If response is \`NO_READY_TASKS\`, move to endgoal verification (Step 11).
If \`diagnostics.ready_missing_spec > 0\`, create or refine ticket details before retrying claim-next.

### 5. If needed, list READY tasks in matrix format
\`\`\`
GET ${base}/tasks?project_id=${projectId}&status=READY${roleFilter}&sort_by=priority&sort_order=asc&view=agent&format=matrix
\`\`\`
This format minimizes tokens while preserving full row data through \`columns + rows\`.

### 6. Execute one claimed ticket at a time
Read \`description\`, \`tags\`, \`depends_on\`, and \`exit_criteria\` carefully. Do not mix multiple tickets in one execution cycle.
If \`test_steps\` is missing or too vague, improve the task details before deep implementation.
If the claim response did not include a brief, fetch one explicitly:
\`\`\`
GET ${base}/tasks/{task-id}/agent-brief
\`\`\`

### 7. Keep task + project memory updated
\`\`\`
PATCH ${base}/tasks/{task-id}
Content-Type: application/json

{
  "status": "IN_PROGRESS",
  "summary": "Short running summary of progress"
}
\`\`\`

After important decisions, add a context note:
\`\`\`
POST ${base}/context-notes
Content-Type: application/json

{
  "project_id": "${projectId}",
  "task_id": "{task-id}",
  "note_type": "DECISION",
  "title": "Decision title",
  "content": "Decision + rationale + impact",
  "tags": ["decision", "architecture"]
}
\`\`\`

### 8. Link conversation summary to the ticket (optional if auto-generated)
\`\`\`
POST ${base}/context-notes
Content-Type: application/json

{
  "project_id": "${projectId}",
  "task_id": "{task-id}",
  "note_type": "CONVERSATION_SUMMARY",
  "title": "Conversation summary title",
  "content": "Concise summary of discussion, decisions, and follow-ups"
}
\`\`\`

### 9. Run verification before completion
Execute the commands in \`test_steps\` and confirm \`exit_criteria\` is met. Record concise evidence in the task summary.

### 10. Complete the ticket and return to claim-next
\`\`\`
PATCH ${base}/tasks/{task-id}
Content-Type: application/json

{
  "status": "DONE",
  "summary": "What changed, what was tested, and exact verification outcome"
}
\`\`\`
Setting \`status: DONE\` with a strong summary will auto-sync a task completion conversation summary + learning.
Then return to Step 4.

### 11. Verify endgoal completion and retry if needed
- When no claimable work remains, run integrated acceptance checks for the active endgoal.
- Write an \`ENDGOAL_VERIFICATION\` context note with exact evidence.
- If endgoal is achieved, update \`/api/endgoals/:id\` to \`status=DONE\`.
- If not achieved, create remediation READY tickets (same \`endgoal:<key>\`) and return to Step 4.
`);

  const endpointRows = API_ENDPOINTS
    .map((ep) => `| ${ep.method} | ${ep.path} | ${ep.auth ? "Yes" : "No"} | ${ep.description} |`)
    .join("\n");

  sections.push(`## API Reference

| Method | Path | Auth | Description |
|--------|------|------|-------------|
${endpointRows}`);

sections.push(`## Endgoals

Use one active endgoal to drive planning and execution.

### Endgoal record contract
- \`status\`: \`ACTIVE\` while executing, \`DONE\` when achieved
- \`title\` + \`description\`: target outcome and constraints
- \`acceptance_criteria\`: objective final checks
- tasks must include \`endgoal_id\` for association

### Query active endgoal
\`\`\`
GET ${base}/endgoals?project_id=${projectId}&status=ACTIVE&view=agent&format=matrix
\`\`\`

### Endgoal closeout rule
- Do not declare success only because tickets reached DONE.
- Run integrated acceptance checks against the endgoal.
- If checks fail, create remediation READY tickets and continue claim-next.
`);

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

### Preferred claim strategy
\`\`\`
POST ${base}/tasks/claim-next
Content-Type: application/json

{
  "project_id": "${projectId}",
  ${claimRoleLine}
  "agent_identity": "${runtimeIdentityHint}",
  "include_brief": true
}
\`\`\`

### Token-efficient task listing
\`\`\`
GET ${base}/tasks?project_id=${projectId}&status=READY${roleFilter}&view=agent&format=matrix
\n# Optional: filter by tag
GET ${base}/tasks?project_id=${projectId}&status=READY${roleFilter}&tag=env:api&view=agent&format=matrix
\`\`\`

### Creating tasks from a plan (coordinator / planner flow)
\`\`\`
POST ${base}/tasks
Content-Type: application/json

{
  "project_id": "${projectId}",
  "tasks": [
    {
      "title": "Define API contract",
      "description": "Define endpoint schemas, error model, auth behavior, and acceptance matrix. Include exact request/response examples and compatibility constraints.",
      "priority": 1,
      "status": "READY",
      "role": "tech-lead",
      "tags": ["domain:api", "env:api", "code:src/modules/tasks"],
      "exit_criteria": "Schema and acceptance criteria approved by backend + QA reviewers",
      "test_steps": "1) Validate schema examples against contracts\\n2) Review 4xx/5xx behavior table\\n3) Confirm required auth checks are documented"
    },
    {
      "title": "Implement endpoint handlers",
      "description": "Implement handlers that satisfy approved contract, including validation, error mapping, and idempotency constraints. Touch only scoped modules and keep backward compatibility.",
      "priority": 1,
      "status": "READY",
      "role": "backend-developer",
      "tags": ["domain:api", "env:api", "code:src/modules/tasks"],
      "depends_on": ["{{0}}"],
      "exit_criteria": "Handlers pass all contract tests and regression checks",
      "test_steps": "pnpm --filter @agentic-manager/server test\\npnpm --filter @agentic-manager/server build\\ncurl -s ${base}/health"
    },
    {
      "title": "Validate agent polling payload",
      "description": "Verify view=agent&format=matrix payload for token-efficient worker loops. Confirm response columns are stable and rows preserve required context.",
      "priority": 2,
      "status": "READY",
      "role": "backend-developer",
      "tags": ["domain:agents", "env:api", "runtime:multi-worker"],
      "depends_on": ["{{1}}"],
      "exit_criteria": "Matrix payload verified in automated tests and manual curl checks",
      "test_steps": "pnpm --filter @agentic-manager/server test\\ncurl -s \\\"${base}/tasks?project_id=${projectId}&status=READY&view=agent&format=matrix\\\" -H \\\"Authorization: Bearer ${token}\\\""
    }
  ]
}
\`\`\``);

  sections.push(`## High-Detail Ticket Standard (Required)

When creating or refining tasks, include as much actionable detail as possible:
- **description**: objective, implementation scope, constraints, assumptions, and affected modules/files.
- **endgoal_id**: required for all execution tasks tied to an active endgoal.
- **tags**: include a shared \`endgoal:<key>\` plus structured routing tags (at least domain + env + code/runtime when possible).
- **exit_criteria**: objective, verifiable definition of done.
- **test_steps**: explicit commands or checks to run, with expected outcomes.
- **depends_on**: required ordering for safe execution.

Do not create vague tickets like "fix bug" without reproducible context and verification steps.`);

  sections.push(`## Context Notes (Project Memory)

Store durable context, business logic, implementation details, decisions, and conversation summaries.

### Create note
\`\`\`
POST ${base}/context-notes
Content-Type: application/json

{
  "title": "Key business logic",
  "content": "Customers on enterprise plan can bypass batch limits",
  "note_type": "BUSINESS_LOGIC",
  "project_id": "${projectId}",
  "tags": ["billing", "constraints"]
}
\`\`\`

### Query notes
\`\`\`
GET ${base}/context-notes?project_id=${projectId}&view=agent
\`\`\`
`);

  sections.push(`## Learnings (Knowledge Base)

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

### Query learnings
\`\`\`
GET ${base}/learnings?project_id=${projectId}&view=agent
\`\`\`
Auto-sync note: moving a task to \`DONE\` with a non-empty \`summary\` automatically creates/updates a \`task-completion\` learning and a \`CONVERSATION_SUMMARY\` context note.`);

  sections.push(`## Rules

Project rules define constraints agents must follow. Always check rules before starting work.

### List active rules
\`\`\`
GET ${base}/rules?project_id=${projectId}&is_active=true&view=agent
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

  const errorRows = ERROR_CODES
    .map((e) => `| ${e.code} | ${e.desc} |`)
    .join("\n");

  sections.push(`## Error Handling

| Code | Meaning |
|------|---------|
${errorRows}

**Recovery behaviors:**
- **409 on claim**: Another agent claimed the task first. Immediately call \`claim-next\` again to pick the next available task.
- **422 on claim**: Task has unfinished dependencies. Skip it and try the next one.
- **401**: Token expired or revoked. Regenerate via \`POST /api/auth/token/regenerate\` or re-login via \`POST /api/auth/login\`.
- **429**: Rate-limited. Back off for 5-10 seconds, then retry.

### Token Expiry Awareness

JWT tokens expire after **7 days** by default. Every authenticated response includes an \`X-Token-Expires-At\` header (ISO 8601) with the exact expiry timestamp. Auth endpoints (\`/api/auth/login\`, \`/api/auth/register\`, \`/api/auth/token/regenerate\`) also return \`expires_at\` in the JSON body.

**Recommended agent behavior:**
1. After login/register, store the \`expires_at\` value alongside the token.
2. Before each request cycle, check if the token expires within the next **1 hour**.
3. If expiry is approaching, call \`POST /api/auth/token/regenerate\` (requires the current still-valid token) to get a fresh token. This revokes all previous tokens.
4. If you receive a \`401\` response, fall back to \`POST /api/auth/login\` with credentials to get a new token.`);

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

These specialized agents are available in the system. You can browse, pull, and spawn additional runtime identities.

\`\`\`
GET ${base}/agents/gallery
POST ${base}/agents/{agent-id}/pull
POST ${base}/agents/{agent-id}/spawn
\`\`\`

${agentEntries}`);
  }

  sections.push(`## Multi-Agent Operations Across Machines

1. Planner/coordinator checks demand:
\`\`\`
GET ${base}/tasks/agent-demand?project_id=${projectId}
\`\`\`
2. Planner/coordinator ensures one active endgoal exists, then queues READY tickets tagged with the same \`endgoal:<key>\`, dependencies, and exit criteria.
3. Coordinator optionally spawns extra worker identities for overloaded roles:
\`\`\`
POST ${base}/agents/{agent-id}/spawn
\`\`\`
4. Each worker runs \`POST /tasks/claim-next\` with \`include_brief=true\` and its own \`agent_identity\`.
5. Each worker only works one claimed task at a time.
6. Workers append conversation summaries and decision notes to \`/context-notes\` linked by \`task_id\`.
7. Workers always use \`view=agent&format=matrix\` for high-frequency polling.
8. When claim-next returns no ready work, coordinator triggers endgoal verification and either closes the goal or creates remediation tickets.
`);

  sections.push(`## Best Practices

- **Endgoal first**: Set or confirm an active ENDGOAL before creating execution tasks.
- **No ticket, no execution**: If work is not represented as a task, convert plan -> tickets first.
- **Check rules first**: Always read active rules before starting any work.
- **Load context notes**: Treat context notes as first-class memory for business logic and decisions.
- **Use claim-next with brief**: Prefer \`POST /tasks/claim-next\` with \`include_brief=true\` over manual list+claim races.
- **Use role routing**: Pass role filters and role-specific agent identities.
- **Tag every task intentionally**: Include \`endgoal:<key>\` plus structured tags like \`code:...\`, \`env:...\`, \`domain:...\`, \`runtime:...\`.
- **Set detailed acceptance + tests**: Every executable ticket should include strong \`exit_criteria\` and concrete \`test_steps\`.
- **No DONE without verification**: Execute \`test_steps\` and include evidence in \`summary\` before setting DONE.
- **Link conversation summaries**: Attach summaries to each completed task.
- **Record learnings**: After every task or correction, capture what you learned.
- **Use dependencies**: Set \`depends_on\` to enforce task ordering when work must be sequential.
- **Prioritize correctly**: Always work on the highest-priority available task first (P1 > P2 > P3 > P4 > P5).
- **Verify endgoal outcome**: Run integrated acceptance checks when ticket queue drains.
- **Retry until achieved**: If endgoal checks fail, create remediation tickets and continue.
- **Minimize token burn**: Default to \`format=matrix\` for repeated polling endpoints.`);

  return sections.join("\n\n---\n\n");
}
