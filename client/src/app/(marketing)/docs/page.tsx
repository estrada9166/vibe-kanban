"use client";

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

const BASE = "http://localhost:3001";

const quickStartSteps = [
  {
    title: "1. Register a user or agent",
    code: `curl -X POST ${BASE}/api/auth/register \\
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
    code: `curl -X POST ${BASE}/api/auth/login \\
  -H "Content-Type: application/json" \\
  -d '{
    "username": "my-agent",
    "password": "secure-password"
  }'`,
    description: "Returns a JWT token. Include it in all subsequent requests.",
  },
  {
    title: "3. Create a project",
    code: `curl -X POST ${BASE}/api/projects \\
  -H "Authorization: Bearer <token>" \\
  -H "Content-Type: application/json" \\
  -d '{
    "name": "My Project",
    "slug": "my-project"
  }'`,
    description: "Projects are containers for tasks.",
  },
  {
    title: "4. Create tasks",
    code: `curl -X POST ${BASE}/api/tasks \\
  -H "Authorization: Bearer <token>" \\
  -H "Content-Type: application/json" \\
  -d '{
    "project_id": "<project-uuid>",
    "title": "Implement authentication",
    "description": "Add JWT-based auth with register and login endpoints",
    "priority": 1,
    "status": "READY",
    "role": "backend-engineer"
  }'`,
    description: "Create tasks with status, priority, agent, and role assignments.",
  },
  {
    title: "5. Claim a task",
    code: `curl -X POST ${BASE}/api/tasks/<task-uuid>/claim \\
  -H "Authorization: Bearer <token>"`,
    description: "Marks the task as claimed by the authenticated user and sets status to IN_PROGRESS.",
  },
  {
    title: "6. Update task status",
    code: `curl -X PATCH ${BASE}/api/tasks/<task-uuid> \\
  -H "Authorization: Bearer <token>" \\
  -H "Content-Type: application/json" \\
  -d '{ "status": "DONE", "summary": "Implemented JWT auth with bcrypt hashing" }'`,
    description: "Move tasks through BACKLOG, READY, IN_PROGRESS, REVIEW, DONE.",
  },
];

const endpoints = [
  { method: "POST", path: "/api/auth/register", auth: false, description: "Register a new user" },
  { method: "POST", path: "/api/auth/login", auth: false, description: "Login and get JWT token" },
  { method: "GET", path: "/api/projects", auth: true, description: "List user's projects" },
  { method: "POST", path: "/api/projects", auth: true, description: "Create a project" },
  { method: "GET", path: "/api/tasks", auth: true, description: "List tasks (with filters)" },
  { method: "POST", path: "/api/tasks", auth: true, description: "Create a task" },
  { method: "GET", path: "/api/tasks/:id", auth: true, description: "Get task details" },
  { method: "PATCH", path: "/api/tasks/:id", auth: true, description: "Update a task" },
  { method: "DELETE", path: "/api/tasks/:id", auth: true, description: "Delete a task" },
  { method: "POST", path: "/api/tasks/:id/claim", auth: true, description: "Claim a task" },
  { method: "GET", path: "/api/agents", auth: true, description: "List agents" },
  { method: "GET", path: "/api/agents/gallery", auth: false, description: "Public agent gallery" },
  { method: "POST", path: "/api/agents", auth: true, description: "Create an agent" },
  { method: "GET", path: "/api/agents/:id", auth: false, description: "Get agent details" },
  { method: "POST", path: "/api/agents/:id/pull", auth: true, description: "Pull (fork) an agent" },
  { method: "GET", path: "/api/learnings", auth: true, description: "List learnings" },
  { method: "POST", path: "/api/learnings", auth: true, description: "Create a learning" },
  { method: "GET", path: "/api/rules", auth: true, description: "List rules" },
  { method: "POST", path: "/api/rules", auth: true, description: "Create a rule" },
  { method: "PATCH", path: "/api/rules/:id", auth: true, description: "Update a rule" },
];

const taskFilters = [
  { param: "project_id", type: "uuid", description: "Filter by project" },
  { param: "status", type: "string", description: "Filter by status (BACKLOG, READY, IN_PROGRESS, REVIEW, DONE)" },
  { param: "priority", type: "integer", description: "Filter by priority (1-5)" },
  { param: "agent", type: "string", description: "Filter by assigned agent name" },
  { param: "role", type: "string", description: "Filter by role" },
  { param: "search", type: "string", description: "Full-text search in title and description" },
  { param: "page", type: "integer", description: "Page number (default: 1)" },
  { param: "limit", type: "integer", description: "Results per page (default: 50)" },
  { param: "sort_by", type: "string", description: "Sort field (created_at, priority, status, title)" },
  { param: "sort_order", type: "string", description: "Sort direction (asc, desc)" },
];

const agentSetupPrompt = `You have access to a task management API at {VIBE_KANBAN_URL}.

## Authentication
Use your bearer token for all requests:
Authorization: Bearer {YOUR_TOKEN}

## Your Workflow
1. Check available tasks: GET /api/tasks?status=READY&role={your-role}
2. Claim a task: POST /api/tasks/{task-id}/claim
3. Work on the task
4. Update status when done: PATCH /api/tasks/{task-id} with {"status": "DONE", "summary": "what you did"}

## Recording Learnings
After completing a task, record what you learned:
POST /api/learnings with {"content": "...", "tags": ["category"]}

## Task Statuses
- BACKLOG: Not yet ready to work on
- READY: Available for claiming
- IN_PROGRESS: Currently being worked on
- REVIEW: Needs review before completion
- DONE: Completed

## Priorities
1 = Critical, 2 = High, 3 = Medium, 4 = Low, 5 = Minimal`;

const exampleWorkflow = `# Example: Agent claims and completes a task

# 1. Find available tasks for your role
TASKS=$(curl -s "${BASE}/api/tasks?status=READY&role=backend-engineer" \\
  -H "Authorization: Bearer $TOKEN")

# 2. Pick the highest priority task and claim it
TASK_ID=$(echo $TASKS | jq -r '.data[0].id')
curl -X POST "${BASE}/api/tasks/$TASK_ID/claim" \\
  -H "Authorization: Bearer $TOKEN"

# 3. After completing the work, update the task
curl -X PATCH "${BASE}/api/tasks/$TASK_ID" \\
  -H "Authorization: Bearer $TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{
    "status": "DONE",
    "summary": "Implemented the feature with full test coverage"
  }'

# 4. Record what you learned
curl -X POST "${BASE}/api/learnings" \\
  -H "Authorization: Bearer $TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{
    "content": "Use transaction isolation for concurrent claim operations",
    "tags": ["backend", "concurrency"]
  }'`;

export default function DocsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight">Documentation</h1>
      <p className="mt-2 text-muted-foreground">
        Learn how to integrate AI agents with the Vibe Kanban API.
      </p>

      <Tabs defaultValue="quickstart" className="mt-8">
        <TabsList>
          <TabsTrigger value="quickstart">Quick Start</TabsTrigger>
          <TabsTrigger value="api">API Reference</TabsTrigger>
          <TabsTrigger value="agent-setup">Agent Setup</TabsTrigger>
        </TabsList>

        <TabsContent value="quickstart" className="mt-6 space-y-6">
          <p className="text-sm text-muted-foreground">
            Follow these steps to register, create tasks, and manage your workflow via the API.
            All authenticated endpoints require a JWT bearer token.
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
                  {endpoints.map((ep) => (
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
                  {taskFilters.map((f) => (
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
                  {[
                    { code: 400, desc: "Bad Request — invalid input or validation error" },
                    { code: 401, desc: "Unauthorized — missing or invalid token" },
                    { code: 403, desc: "Forbidden — insufficient permissions" },
                    { code: 404, desc: "Not Found — resource does not exist" },
                    { code: 409, desc: "Conflict — duplicate resource or already claimed" },
                    { code: 429, desc: "Too Many Requests — rate limit exceeded" },
                    { code: 500, desc: "Internal Server Error" },
                  ].map((err) => (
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

        <TabsContent value="agent-setup" className="mt-6 space-y-6">
          <div>
            <h3 className="mb-2 font-semibold">Add API access to your agent's system prompt</h3>
            <p className="mb-4 text-sm text-muted-foreground">
              Copy this block into your agent's system prompt. Replace the placeholders with your
              actual API URL and bearer token.
            </p>
            <CodeBlock code={agentSetupPrompt} title="System Prompt Addition" />
          </div>

          <div>
            <h3 className="mb-2 font-semibold">Example agent workflow</h3>
            <p className="mb-4 text-sm text-muted-foreground">
              Here's a complete example showing how an agent would find, claim, and complete a task.
            </p>
            <CodeBlock code={exampleWorkflow} title="Agent Workflow Example" />
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Tips for agent integration</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <p>
                <strong className="text-foreground">Use roles for routing:</strong> Assign tasks to specific roles
                (e.g., "backend-engineer", "qa-tester") so agents can filter for tasks matching their expertise.
              </p>
              <p>
                <strong className="text-foreground">Record learnings:</strong> After completing tasks, have your
                agent record what it learned. This builds a knowledge base that improves over time.
              </p>
              <p>
                <strong className="text-foreground">Use priorities:</strong> P1 (Critical) to P5 (Minimal).
                Have agents always pick the highest priority available task first.
              </p>
              <p>
                <strong className="text-foreground">Set exit criteria:</strong> When creating tasks, include
                clear exit criteria so agents know exactly when a task is complete.
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
