"use client";

import { useMemo } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { CodeBlock } from "@/components/shared/code-block";
import { CopyButton } from "@/components/shared/copy-button";
import { PromptGenerator } from "@/components/agents/prompt-generator";
import {
  API_ENDPOINTS,
  TASK_QUERY_PARAMS,
  ERROR_CODES,
} from "@/components/agents/agent-prompt-template";
import { getPublicApiBaseUrl } from "@/lib/api/base-url";
import { useAuthStore } from "@/lib/stores";
import { useSelectedProject } from "@/lib/hooks";

function useDocsValues() {
  const token = useAuthStore((s) => s.token);
  const { project } = useSelectedProject();
  const base = getPublicApiBaseUrl();

  return useMemo(() => ({
    base,
    token: token ?? "<token>",
    projectId: project?.id ?? "<project-uuid>",
  }), [token, project, base]);
}

export default function DocsPage() {
  const { base, token, projectId } = useDocsValues();
  const BASE = base;

  const quickStartSteps = [
    {
      title: "1. Register a user or agent",
      code: `curl -X POST ${base}/api/auth/register \\
  -H "Content-Type: application/json" \\
  -d '{
    "username": "my-agent",
    "password": "secure-password",
    "display_name": "My Agent"
  }'`,
      description: "Creates a user account and returns a JWT token.",
    },
    {
      title: "2. Log in (if already registered)",
      code: `curl -X POST ${base}/api/auth/login \\
  -H "Content-Type: application/json" \\
  -d '{
    "username": "my-agent",
    "password": "secure-password"
  }'`,
      description: "Returns a JWT token. Include it in all subsequent requests.",
    },
    {
      title: "3. List your projects",
      code: `curl -s ${base}/api/projects \\
  -H "Authorization: Bearer ${token}"`,
      description: "Returns your active projects. A default project is created on registration.",
    },
    {
      title: "4. Create a project",
      code: `curl -X POST ${base}/api/projects \\
  -H "Authorization: Bearer ${token}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "name": "My New Project",
    "description": "Optional project description"
  }'`,
      description: "Create additional projects to organize work. Each project gets its own board and task list.",
    },
    {
      title: "5. Set an active endgoal",
      code: `curl -X POST ${base}/api/endgoals \\
  -H "Authorization: Bearer ${token}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "project_id": "${projectId}",
    "title": "Auth hardening v1",
    "description": "Ship production-ready JWT auth with lockout, token rotation, and full regression coverage.",
    "status": "ACTIVE",
    "acceptance_criteria": "Auth integration/regression suite passes in CI and staging smoke checks succeed."
  }'

# Query active endgoal (recommended before each execution loop)
curl -s "${base}/api/endgoals?project_id=${projectId}&status=ACTIVE&view=agent&format=matrix" \\
  -H "Authorization: Bearer ${token}"`,
      description: "Define the final outcome first. Agents should not execute tickets until an active endgoal is present.",
    },
    {
      title: "6. Convert the plan into executable tickets",
      code: `curl -X POST ${base}/api/tasks \\
  -H "Authorization: Bearer ${token}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "project_id": "${projectId}",
    "endgoal_id": "<active-endgoal-id>",
    "tasks": [
      {
        "title": "Define auth contract and acceptance criteria",
        "description": "Define request/response schemas, error model, auth guards, and compatibility constraints. Include exact request/response examples and non-goals.",
        "priority": 1,
        "status": "READY",
        "role": "tech-lead",
        "tags": ["endgoal:auth-hardening-v1", "domain:auth", "env:api", "code:src/modules/auth"],
        "exit_criteria": "Contract documented, approved, and mapped to acceptance checks",
        "test_steps": "1) Validate schema examples\\n2) Confirm auth failure cases\\n3) Review acceptance matrix"
      },
      {
        "title": "Implement auth endpoints",
        "description": "Add JWT register/login handlers using approved schema, including validation, error mapping, and rate limit behavior.",
        "priority": 1,
        "status": "READY",
        "role": "backend-developer",
        "tags": ["endgoal:auth-hardening-v1", "domain:auth", "env:api", "code:src/modules/auth"],
        "depends_on": ["{{0}}"],
        "exit_criteria": "Endpoints pass contract tests and regression checks",
        "test_steps": "pnpm --filter @agentic-manager/server test\\npnpm --filter @agentic-manager/server build\\ncurl -s ${BASE}/health"
      }
    ]
  }'`,
      description: "After planning, create high-detail tickets with scope, constraints, dependencies, tags, exit criteria, and explicit test steps.",
    },
    {
      title: "7. List tasks with token-efficient format",
      code: `# Full object payload
curl -s "${BASE}/api/tasks?project_id=${projectId}" \\
  -H "Authorization: Bearer ${token}"

# Agent-friendly compact matrix payload (recommended for LLM polling)
curl -s "${BASE}/api/tasks?project_id=${projectId}&status=READY&sort_by=priority&sort_order=asc&view=agent&format=matrix" \\
  -H "Authorization: Bearer ${token}"

# Query by tag (comma-separated or repeated)
curl -s "${BASE}/api/tasks?project_id=${projectId}&status=READY&tag=env:api&view=agent&format=matrix" \\
  -H "Authorization: Bearer ${token}"`,
      description: "Use tags + `view=agent&format=matrix` to let agents find only relevant work with fewer tokens.",
    },
    {
      title: "8. Use orchestration endpoints for multi-agent execution",
      code: `# Check pending demand by role and suggested templates
curl -s "${BASE}/api/tasks/agent-demand?project_id=${projectId}" \\
  -H "Authorization: Bearer ${token}"

# Claim next READY task safely (Redis lock + dependency checks)
curl -s -X POST ${BASE}/api/tasks/claim-next \\
  -H "Authorization: Bearer ${token}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "project_id": "${projectId}",
    "role": "backend-developer",
    "agent_identity": "backend-developer-worker-1"
  }'`,
      description: "Workers should only claim READY tickets created during planning/ticketization. This pattern is safe for multi-machine execution.",
    },
    {
      title: "9. Spawn another worker identity for an agent type",
      code: `curl -s -X POST ${BASE}/api/agents/<agent-uuid>/spawn \\
  -H "Authorization: Bearer ${token}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "project_id": "${projectId}",
    "role_override": "backend-developer"
  }'`,
      description: "Returns a runtime payload with `agent_identity` and startup claim body for another worker instance.",
    },
    {
      title: "10. Update task status with verification evidence",
      code: `curl -X PATCH ${BASE}/api/tasks/<task-uuid> \\
  -H "Authorization: Bearer ${token}" \\
  -H "Content-Type: application/json" \\
  -d '{ "status": "DONE", "summary": "Implemented JWT auth with bcrypt hashing. Verified with: pnpm --filter @agentic-manager/server test + curl /health." }'`,
      description: "Before DONE, run the ticket test_steps and include concise verification evidence in summary.",
    },
    {
      title: "11. Store context and conversation summaries linked to tasks",
      code: `# Store business logic / implementation context
curl -X POST ${BASE}/api/context-notes \\
  -H "Authorization: Bearer ${token}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "project_id": "${projectId}",
    "title": "Billing cap behavior",
    "note_type": "BUSINESS_LOGIC",
    "content": "Enterprise plan bypasses batch limits",
    "tags": ["billing", "limits"]
  }'

# Link a conversation summary directly to a task
curl -X POST ${BASE}/api/context-notes \\
  -H "Authorization: Bearer ${token}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "project_id": "${projectId}",
    "task_id": "<task-uuid>",
    "title": "Sync summary",
    "note_type": "CONVERSATION_SUMMARY",
    "content": "Decision + follow-ups from sync"
  }'

# Read context notes in matrix mode
curl -s "${BASE}/api/context-notes?project_id=${projectId}&format=matrix" \\
  -H "Authorization: Bearer ${token}"`,
      description: "Use context notes as durable memory for agents and link summaries to tickets.",
    },
    {
      title: "12. Browse available agents",
      code: `# Get all public agent templates (no auth required)
curl -s ${BASE}/api/agents/gallery

# List your own agents
curl -s ${BASE}/api/agents \\
  -H "Authorization: Bearer ${token}"

# Pull (fork) a public agent to use its system prompt
curl -X POST ${BASE}/api/agents/<agent-uuid>/pull \\
  -H "Authorization: Bearer ${token}"`,
      description: "Browse public agent templates from the gallery or list your own. Pull an agent to fork its system prompt and increment its usage count.",
    },
    {
      title: "13. Manage knowledge base (learnings)",
      code: `# Record a learning
curl -X POST ${BASE}/api/learnings \\
  -H "Authorization: Bearer ${token}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "content": "Always use transactions for concurrent claim operations",
    "tags": ["backend", "concurrency"],
    "project_id": "${projectId}",
    "source": "task-completion"
  }'

# List all learnings (with optional filters)
curl -s "${BASE}/api/learnings?project_id=${projectId}" \\
  -H "Authorization: Bearer ${token}"

# Filter by tag
curl -s "${BASE}/api/learnings?tag=backend" \\
  -H "Authorization: Bearer ${token}"

# Search learnings
curl -s "${BASE}/api/learnings?search=transactions" \\
  -H "Authorization: Bearer ${token}"`,
      description: "Build a persistent knowledge base. Record insights after completing tasks, filter by tag/project, or search content.",
    },
    {
      title: "14. Manage project rules",
      code: `# Create a rule
curl -X POST ${BASE}/api/rules \\
  -H "Authorization: Bearer ${token}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "content": "All API responses must include proper error codes",
    "category": "api-standards",
    "severity": "critical",
    "project_id": "${projectId}"
  }'

# List active rules for a project
curl -s "${BASE}/api/rules?project_id=${projectId}&is_active=true" \\
  -H "Authorization: Bearer ${token}"

# Toggle a rule on/off
curl -X PATCH ${BASE}/api/rules/<rule-uuid>/toggle \\
  -H "Authorization: Bearer ${token}"`,
      description: "Define rules that agents must follow. Filter by category, severity, or active status. Toggle rules on/off as needed.",
    },
    {
      title: "15. Verify endgoal achievement and retry if needed",
      code: `# Read active endgoal
curl -s "${BASE}/api/endgoals?project_id=${projectId}&status=ACTIVE&view=agent&format=matrix" \\
  -H "Authorization: Bearer ${token}"

# Check if goal-related tickets are exhausted
curl -s "${BASE}/api/tasks?project_id=${projectId}&endgoal_id=<active-endgoal-id>&status=READY,IN_PROGRESS,REVIEW&view=agent&format=matrix" \\
  -H "Authorization: Bearer ${token}"

# Record integrated verification evidence
curl -X POST ${BASE}/api/context-notes \\
  -H "Authorization: Bearer ${token}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "project_id": "${projectId}",
    "title": "ENDGOAL_VERIFICATION",
    "note_type": "DECISION",
    "content": "Validation evidence: <commands + outcomes>. Verdict: achieved|not_achieved.",
    "tags": ["endgoal", "verification", "endgoal:auth-hardening-v1"]
  }'

# If achieved, mark endgoal as DONE
curl -X PATCH ${BASE}/api/endgoals/<active-endgoal-id> \\
  -H "Authorization: Bearer ${token}" \\
  -H "Content-Type: application/json" \\
  -d '{ "status": "DONE", "verification_notes": "All acceptance checks passed" }'`,
      description: "Do not stop at DONE tickets alone. If verification says not achieved, create remediation READY tickets and continue claim-next.",
    },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight">Documentation</h1>
      <p className="mt-2 text-muted-foreground">
        Learn the operating model for Agentic Manager: define endgoals, convert them into tickets, run distributed agents safely, and retry until outcomes are achieved.
      </p>

      <Tabs defaultValue="skill-setup" className="mt-8">
        <TabsList>
          <TabsTrigger value="skill-setup">Skill Setup</TabsTrigger>
          <TabsTrigger value="quickstart">Quick Start</TabsTrigger>
          <TabsTrigger value="api">API Reference</TabsTrigger>
          <TabsTrigger value="prompt-generator">Prompt Generator</TabsTrigger>
        </TabsList>

        <TabsContent value="skill-setup" className="mt-6 space-y-6">
          <p className="text-sm text-muted-foreground">
            There are multiple ways to connect an LLM to Agentic Manager depending on your tool.
            Pick the option that matches your setup.
          </p>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Option A: Claude Code Skill</CardTitle>
              <p className="text-sm text-muted-foreground">
                Recommended for Claude Code users. The skill auto-authorizes all API calls — no permission prompts.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="mb-1.5 text-xs font-medium text-muted-foreground">Prerequisites</p>
                <ul className="space-y-1 text-sm text-muted-foreground">
                  <li>- <a href="https://docs.anthropic.com/en/docs/claude-code/overview" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-foreground">Claude Code</a> installed and working (<code className="rounded bg-muted px-1 py-0.5 font-mono text-xs">claude</code> available in your terminal)</li>
                  <li>- A project directory where you want to use Agentic Manager</li>
                </ul>
              </div>
              <div>
                <p className="mb-1.5 text-xs font-medium text-muted-foreground">Step 1: Install the skill into your project</p>
                <p className="mb-2 text-sm text-muted-foreground">
                  Run this from your project root. It fetches the skill files from the API and writes them to the right place.
                </p>
                <CodeBlock code={`# From your project root — fetches skill files from the Agentic Manager API
curl -s ${BASE}/api/skills/claude-code | \\
  node -e "
    const d = JSON.parse(require('fs').readFileSync('/dev/stdin','utf8'));
    for (const [p, c] of Object.entries(d.files)) {
      require('fs').mkdirSync(require('path').dirname(p), {recursive:true});
      require('fs').writeFileSync(p, c);
      console.log('  wrote', p);
    }
    for (const p of [
      'skills/agentic-manager/scripts/bootstrap-runtime.sh',
      'skills/agentic-manager/scripts/set-endgoal.sh',
      'skills/agentic-manager/scripts/sync-learnings.sh'
    ]) {
      if (require('fs').existsSync(p)) require('fs').chmodSync(p, 0o755);
    }
    console.log('Done! Run /agentic-manager in Claude Code to get started.');
  "`} />
                <p className="mt-2 text-xs text-muted-foreground">
                  Requires <code className="rounded bg-muted px-1 py-0.5 font-mono text-xs">curl</code> and <code className="rounded bg-muted px-1 py-0.5 font-mono text-xs">node</code> (both standard on most dev machines). No GitHub access needed.
                </p>
              </div>
              <div>
                <p className="mb-1.5 text-xs font-medium text-muted-foreground">Step 2: Verify the directory structure</p>
                <p className="mb-2 text-sm text-muted-foreground">
                  After installing, you should have the following in your project:
                </p>
                <CodeBlock code={`your-project/
  skills/
    agentic-manager/
      SKILL.md              # Main skill file (frontmatter + operating guide)
      references/
        api-guide.md        # Full API reference with request/response examples
        endgoals-playbook.md # Endgoal templates + retry loop playbook
      scripts/
        bootstrap-runtime.sh # Resolve AM_* runtime vars for any repo
        set-endgoal.sh      # Create or replace the active endgoal record
        sync-learnings.sh   # Sync learnings from API into SKILL.md`} />
                <p className="mt-2 text-sm text-muted-foreground">
                  Claude Code discovers skills from the <code className="rounded bg-muted px-1 py-0.5 font-mono text-xs">skills/</code> directory automatically — no config needed.
                  Start each new project by running <code className="rounded bg-muted px-1 py-0.5 font-mono text-xs">bootstrap-runtime.sh</code>, then set the first endgoal with <code className="rounded bg-muted px-1 py-0.5 font-mono text-xs">set-endgoal.sh</code>.
                </p>
              </div>
              <div>
                <p className="mb-1.5 text-xs font-medium text-muted-foreground">Step 3: Invoke the skill</p>
                <p className="mb-2 text-sm text-muted-foreground">
                  Open Claude Code in your project directory and invoke the skill manually or let Claude Code detect intent automatically:
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <code className="flex-1 rounded-md border border-border bg-muted/30 px-3 py-2 font-mono text-sm">/agentic-manager</code>
                  <CopyButton text="/agentic-manager" label="" size="icon" variant="ghost" />
                </div>
                <p className="mt-2 text-sm text-muted-foreground">
                  Claude Code will load the skill, authenticate with your Agentic Manager instance, and start the workflow. You can also just describe what you want (e.g. &quot;claim the next task&quot;, &quot;create tickets for my plan&quot;) and Claude Code will invoke the skill automatically.
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Option B: Prompt Generator</CardTitle>
              <p className="text-sm text-muted-foreground">
                Works with any LLM. Generates a ready-to-use prompt with your credentials baked in.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <ol className="space-y-1.5 text-sm text-muted-foreground">
                <li>1. Go to the <strong>Prompt Generator</strong> tab above.</li>
                <li>2. Select your target LLM product (Codex, Cursor, Claude, ChatGPT, or generic).</li>
                <li>3. Your API URL, token, and project ID are auto-filled from your session.</li>
                <li>4. Copy the generated prompt into your LLM&apos;s highest-priority instruction area.</li>
                <li>5. Start a new session and verify the agent loaded it.</li>
              </ol>
              <div>
                <p className="mb-1.5 text-xs font-medium text-muted-foreground">Placement by product</p>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-28">Product</TableHead>
                      <TableHead>Where to paste</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableRow>
                      <TableCell className="text-sm">Codex</TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">AGENTS.md or project instructions</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="text-sm">Cursor</TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">.cursor/rules/agentic-manager.mdc</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="text-sm">Claude</TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">CLAUDE.md or project instructions</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="text-sm">ChatGPT</TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">Custom GPT instructions or API system message</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Option C: Fetch from API</CardTitle>
              <p className="text-sm text-muted-foreground">
                For programmatic setups. Fetch the skills documentation and inject it into any system prompt.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="mb-1.5 text-xs font-medium text-muted-foreground">Fetch the full skills guide (public, no auth required)</p>
                <CodeBlock code={`curl -s ${BASE}/api/skills`} />
              </div>
              <div>
                <p className="mb-1.5 text-xs font-medium text-muted-foreground">Then get your credentials</p>
                <CodeBlock code={`# Get your token
curl -s -X POST ${BASE}/api/auth/login \\
  -H "Content-Type: application/json" \\
  -d '{ "username": "my-agent", "password": "my-password" }'

# Get your projects
curl -s ${BASE}/api/projects \\
  -H "Authorization: Bearer <token>"`} />
              </div>
              <p className="text-sm text-muted-foreground">
                Combine the skills markdown + your token + project ID into your LLM&apos;s system prompt.
                The skills endpoint returns comprehensive markdown covering the full workflow, all endpoints, and best practices.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Option D: Manual Setup</CardTitle>
              <p className="text-sm text-muted-foreground">
                Copy the skill file contents directly into your LLM&apos;s instruction area.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <ol className="space-y-1.5 text-sm text-muted-foreground">
                <li>1. Open <code className="rounded bg-muted px-1 py-0.5 font-mono text-xs">skills/agentic-manager/SKILL.md</code> from the repository.</li>
                <li>2. Copy its full contents into your LLM&apos;s system prompt or instruction area.</li>
                <li>3. Replace all <code className="rounded bg-muted px-1 py-0.5 font-mono text-xs">&lt;token&gt;</code> placeholders with your JWT token.</li>
                <li>4. Replace all <code className="rounded bg-muted px-1 py-0.5 font-mono text-xs">&lt;id&gt;</code> placeholders with your project UUID.</li>
                <li>5. For full endpoint examples, also include <code className="rounded bg-muted px-1 py-0.5 font-mono text-xs">references/api-guide.md</code>.</li>
                <li>6. Include <code className="rounded bg-muted px-1 py-0.5 font-mono text-xs">references/endgoals-playbook.md</code> so the agent follows endgoal verification and retry loops.</li>
              </ol>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Verify the Skill is Active</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                After any setup method, ask your LLM:
              </p>
              <CodeBlock code="Print AGENTIC_MANAGER_PROMPT_ACTIVE and list the first three API calls you will make." />
              <p className="text-sm text-muted-foreground">
                The LLM should confirm the prompt is loaded and list its startup calls: rules, context notes, and learnings.
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="quickstart" className="mt-6 space-y-6">
          <p className="text-sm text-muted-foreground">
            Recommended lifecycle: define an active endgoal first, ticketize it, then let workers claim READY tasks via claim-next.
            Keep rules/context/learnings updated so new agents can continue work with minimal handoff cost. Use detailed tickets with explicit test_steps, then run endgoal verification and retry with remediation tasks when needed. All authenticated endpoints require a JWT bearer token.
          </p>
          {quickStartSteps.map((step) => (
            <div key={step.title}>
              <h3 className="mb-2 font-semibold">{step.title}</h3>
              <p className="mb-3 text-sm text-muted-foreground">{step.description}</p>
              <CodeBlock code={step.code} />
            </div>
          ))}
        </TabsContent>

        <TabsContent value="api" className="mt-6 space-y-8">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Endpoints</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-24">Method</TableHead>
                    <TableHead>Path</TableHead>
                    <TableHead className="w-16">Auth</TableHead>
                    <TableHead>Description</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {API_ENDPOINTS.map((ep) => (
                    <TableRow key={ep.method + ep.path}>
                      <TableCell>
                        <Badge
                          variant="secondary"
                          className={
                            ep.method === "GET"
                              ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                              : ep.method === "POST"
                                ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                                : ep.method === "PATCH"
                                  ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                                  : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                          }
                        >
                          {ep.method}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {ep.path}
                      </TableCell>
                      <TableCell>
                        {ep.auth ? (
                          <Badge variant="outline" className="text-[10px]">Yes</Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">No</span>
                        )}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {ep.description}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Task Query Parameters</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-32">Parameter</TableHead>
                    <TableHead className="w-24">Type</TableHead>
                    <TableHead>Description</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {TASK_QUERY_PARAMS.map((f) => (
                    <TableRow key={f.param}>
                      <TableCell className="font-mono text-xs">{f.param}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{f.type}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{f.description}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Error Codes</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-24">Code</TableHead>
                    <TableHead>Description</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {ERROR_CODES.map((err) => (
                    <TableRow key={err.code}>
                      <TableCell className="font-mono text-xs">{err.code}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{err.desc}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="prompt-generator" className="mt-6">
          <div className="mb-4 rounded-lg border border-border bg-muted/20 p-4 text-sm text-muted-foreground">
            Select your target product (Codex, Cursor, Claude, ChatGPT, or generic), copy the setup checklist, then
            use the verification prompt to confirm instructions are loaded before real work. The generated prompt includes
            purpose, priorities, high-detail ticket standards, testing guidance, and multi-agent execution rules.
          </div>
          <PromptGenerator />
        </TabsContent>
      </Tabs>
    </div>
  );
}
