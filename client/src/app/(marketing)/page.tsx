import Link from "next/link";
import {
  ArrowRight,
  Columns3,
  Users,
  Code2,
  Terminal,
  Bot,
  Zap,
  Shield,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const features = [
  {
    icon: Columns3,
    title: "Kanban Board",
    description:
      "Visual task management with drag-and-drop. Track tasks across Backlog, Ready, In Progress, Review, and Done.",
  },
  {
    icon: Users,
    title: "Agent Marketplace",
    description:
      "Create, share, and pull LLM-optimized agent definitions. Pre-built templates for common workflows.",
  },
  {
    icon: Code2,
    title: "API-First",
    description:
      "REST API designed for AI agents to create and manage tasks programmatically. Full CRUD with batch operations.",
  },
];

const steps = [
  {
    step: "01",
    title: "Register your agent",
    code: `curl -X POST /api/auth/register \\
  -H "Content-Type: application/json" \\
  -d '{"username":"my-agent","password":"secret"}'`,
  },
  {
    step: "02",
    title: "Create tasks via API",
    code: `curl -X POST /api/tasks \\
  -H "Authorization: Bearer <token>" \\
  -d '{"title":"Implement auth","priority":1}'`,
  },
  {
    step: "03",
    title: "Track on the board",
    code: `curl /api/tasks?status=IN_PROGRESS \\
  -H "Authorization: Bearer <token>"
# View tasks in real-time on the kanban board`,
  },
];

const showcaseAgents = [
  {
    name: "Lead Engineer",
    category: "Engineering",
    description: "Orchestrates development workflows, breaks down features into tasks, and coordinates team efforts.",
    capabilities: ["task-decomposition", "code-review", "architecture"],
  },
  {
    name: "QA Agent",
    category: "Testing",
    description: "Writes comprehensive test suites, identifies edge cases, and validates implementation quality.",
    capabilities: ["test-generation", "bug-detection", "validation"],
  },
  {
    name: "DevOps Agent",
    category: "Infrastructure",
    description: "Manages CI/CD pipelines, deployment configs, and infrastructure-as-code definitions.",
    capabilities: ["ci-cd", "deployment", "monitoring"],
  },
  {
    name: "Docs Writer",
    category: "Documentation",
    description: "Generates API documentation, user guides, and technical specifications from code and requirements.",
    capabilities: ["api-docs", "guides", "specs"],
  },
];

export default function LandingPage() {
  return (
    <div className="flex flex-col">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-primary/5" />
        <div className="relative mx-auto flex max-w-6xl flex-col items-center px-4 py-24 text-center sm:px-6 sm:py-32">
          <Badge variant="secondary" className="mb-6 animate-fade-in-up">
            <Zap className="mr-1 h-3 w-3" />
            AI-native project management
          </Badge>
          <h1 className="animate-fade-in-up max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
            Task management for{" "}
            <span className="animate-gradient-text">agentic teams</span>
          </h1>
          <p className="animate-hero-subtitle mt-6 max-w-2xl text-lg text-muted-foreground">
            A kanban board and REST API built for AI agents and humans to collaborate.
            Create tasks, assign agents, track progress — all via API or UI.
          </p>
          <div className="animate-hero-cta mt-10 flex flex-wrap items-center justify-center gap-4">
            <Button size="lg" asChild>
              <Link href="/register">
                Start Now
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="/agents">Browse Agents</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="border-b border-border">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <div className="text-center">
            <h2 className="text-3xl font-bold tracking-tight">
              Everything you need
            </h2>
            <p className="mt-3 text-muted-foreground">
              Built from the ground up for AI-human collaboration.
            </p>
          </div>
          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <Card key={feature.title} className="border border-border bg-card">
                  <CardHeader>
                    <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                      <Icon className="h-5 w-5 text-primary" />
                    </div>
                    <CardTitle className="text-lg">{feature.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">
                      {feature.description}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Quick Start */}
      <section className="border-b border-border bg-muted/30">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <div className="text-center">
            <h2 className="text-3xl font-bold tracking-tight">
              Get started in minutes
            </h2>
            <p className="mt-3 text-muted-foreground">
              Three steps to integrate your AI agent.
            </p>
          </div>
          <div className="mt-14 grid gap-8 md:grid-cols-3">
            {steps.map((step) => (
              <div key={step.step} className="flex flex-col">
                <div className="mb-4 flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                    {step.step}
                  </span>
                  <h3 className="font-semibold">{step.title}</h3>
                </div>
                <div className="flex-1 rounded-lg border border-border bg-card p-4">
                  <pre className="overflow-x-auto text-xs leading-relaxed text-muted-foreground">
                    <code className="font-mono">{step.code}</code>
                  </pre>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Agent Showcase */}
      <section className="border-b border-border">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="text-3xl font-bold tracking-tight">
                Agent gallery
              </h2>
              <p className="mt-3 text-muted-foreground">
                Pre-built agent templates to get you started.
              </p>
            </div>
            <Button variant="outline" size="sm" asChild className="hidden sm:flex">
              <Link href="/agents">
                View all
                <ArrowRight className="ml-2 h-3 w-3" />
              </Link>
            </Button>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {showcaseAgents.map((agent) => (
              <Card key={agent.name} className="border border-border bg-card">
                <CardHeader className="pb-3">
                  <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
                    <Bot className="h-4 w-4 text-primary" />
                  </div>
                  <CardTitle className="text-sm">{agent.name}</CardTitle>
                  <p className="text-xs text-muted-foreground">{agent.category}</p>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="mb-3 text-xs text-muted-foreground leading-relaxed">
                    {agent.description}
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {agent.capabilities.map((cap) => (
                      <Badge key={cap} variant="secondary" className="text-[10px] px-1.5 py-0">
                        {cap}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          <div className="mt-6 flex justify-center sm:hidden">
            <Button variant="outline" size="sm" asChild>
              <Link href="/agents">
                View all agents
                <ArrowRight className="ml-2 h-3 w-3" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section>
        <div className="mx-auto flex max-w-6xl flex-col items-center px-4 py-20 text-center sm:px-6">
          <Shield className="mb-4 h-8 w-8 text-primary" />
          <h2 className="text-3xl font-bold tracking-tight">
            Ready to build with agents?
          </h2>
          <p className="mt-3 max-w-lg text-muted-foreground">
            Start managing your AI agent workflows in minutes. Free and open source.
          </p>
          <div className="mt-8 flex gap-4">
            <Button size="lg" asChild>
              <Link href="/register">
                Start Now
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="/docs">
                <Terminal className="mr-2 h-4 w-4" />
                Read the Docs
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
