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
import { PromptGenerator } from "@/components/agents/prompt-generator";
import {
  API_ENDPOINTS,
  TASK_QUERY_PARAMS,
  ERROR_CODES,
} from "@/components/agents/agent-prompt-template";
import { useAuthStore } from "@/lib/stores";
import { useSelectedProject } from "@/lib/hooks";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:1234";

function useDocsValues() {
  const token = useAuthStore((s) => s.token);
  const { project } = useSelectedProject();

  return useMemo(() => ({
    token: token ?? "<token>",
    projectId: project?.id ?? "<project-uuid>",
  }), [token, project]);
}

export default function DocsPage() {
  const { token, projectId } = useDocsValues();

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
      title: "3. List your projects",
      code: `curl -s ${BASE}/api/projects \\
  -H "Authorization: Bearer ${token}"`,
      description: "Returns your active projects. A default project is created on registration.",
    },
    {
      title: "4. Create a project",
      code: `curl -X POST ${BASE}/api/projects \\
  -H "Authorization: Bearer ${token}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "name": "My New Project",
    "description": "Optional project description"
  }'`,
      description: "Create additional projects to organize work. Each project gets its own board and task list.",
    },
    {
      title: "5. Create tasks",
      code: `curl -X POST ${BASE}/api/tasks \\
  -H "Authorization: Bearer ${token}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "project_id": "${projectId}",
    "tasks": [{
      "title": "Implement authentication",
      "description": "Add JWT-based auth with register and login endpoints",
      "priority": 1,
      "status": "READY",
      "role": "backend-engineer"
    }]
  }'`,
      description: "Create one or more tasks with status, priority, agent, and role assignments.",
    },
    {
      title: "6. List tasks",
      code: `# All tasks in a project
curl -s "${BASE}/api/tasks?project_id=${projectId}" \\
  -H "Authorization: Bearer ${token}"

# Filter by status
curl -s "${BASE}/api/tasks?project_id=${projectId}&status=READY" \\
  -H "Authorization: Bearer ${token}"

# Filter by status + role + priority
curl -s "${BASE}/api/tasks?project_id=${projectId}&status=IN_PROGRESS&role=backend-engineer&priority=1" \\
  -H "Authorization: Bearer ${token}"

# Paginate and sort
curl -s "${BASE}/api/tasks?project_id=${projectId}&sort_by=priority&sort_order=asc&page=1&per_page=20" \\
  -H "Authorization: Bearer ${token}"`,
      description: "List and filter tasks by status (BACKLOG, READY, IN_PROGRESS, REVIEW, DONE), priority, role, agent, and more.",
    },
    {
      title: "7. Claim a task",
      code: `curl -X POST ${BASE}/api/tasks/<task-uuid>/claim \\
  -H "Authorization: Bearer ${token}"`,
      description: "Marks the task as claimed by the authenticated user and sets status to IN_PROGRESS.",
    },
    {
      title: "8. Update task status",
      code: `curl -X PATCH ${BASE}/api/tasks/<task-uuid> \\
  -H "Authorization: Bearer ${token}" \\
  -H "Content-Type: application/json" \\
  -d '{ "status": "DONE", "summary": "Implemented JWT auth with bcrypt hashing" }'`,
      description: "Move tasks through BACKLOG, READY, IN_PROGRESS, REVIEW, DONE.",
    },
    {
      title: "9. Browse available agents",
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
      title: "10. Manage knowledge base (learnings)",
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
      title: "11. Manage project rules",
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
  ];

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
          <TabsTrigger value="prompt-generator">Prompt Generator</TabsTrigger>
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
          <PromptGenerator />
        </TabsContent>
      </Tabs>
    </div>
  );
}
