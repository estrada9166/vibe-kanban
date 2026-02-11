"use client";

import { use } from "react";
import Link from "next/link";
import { ArrowLeft, Download, Bot } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { CopyButton } from "@/components/shared/copy-button";
import { AgentPromptBlock } from "@/components/agents/agent-prompt-block";
import { useAgent, usePullAgent } from "@/lib/hooks";
import { useAuthStore } from "@/lib/stores";
import { toast } from "sonner";

export default function AgentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { data: agent, isLoading } = useAgent(id);
  const pullAgent = usePullAgent();
  const token = useAuthStore((s) => s.token);

  const handlePull = () => {
    pullAgent.mutate(id, {
      onSuccess: () => toast.success("Agent pulled successfully"),
      onError: (err) => toast.error(err.message),
    });
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="mt-4 h-4 w-96" />
        <Skeleton className="mt-8 h-64 w-full" />
      </div>
    );
  }

  if (!agent) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 text-center sm:px-6">
        <p className="text-muted-foreground">Agent not found.</p>
        <Button variant="outline" className="mt-4" asChild>
          <Link href="/agents">Back to Gallery</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <Link
        href="/agents"
        className="mb-6 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3 w-3" />
        Back to Gallery
      </Link>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
            <Bot className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{agent.display_name}</h1>
            <div className="mt-1 flex items-center gap-2">
              {agent.category && (
                <Badge variant="secondary">{agent.category}</Badge>
              )}
              <span className="text-sm text-muted-foreground">
                Pulled {agent.usage_count} times
              </span>
            </div>
          </div>
        </div>
        {token && (
          <Button onClick={handlePull} disabled={pullAgent.isPending}>
            <Download className="mr-2 h-4 w-4" />
            {pullAgent.isPending ? "Pulling..." : "Pull this Agent"}
          </Button>
        )}
      </div>

      <Separator className="my-8" />

      <section className="space-y-6">
        <div>
          <h2 className="text-lg font-semibold">Description</h2>
          <p className="mt-2 leading-relaxed text-muted-foreground">
            {agent.description}
          </p>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">System Prompt</h2>
            <CopyButton text={agent.system_prompt} label="Copy Prompt" />
          </div>
          <div className="mt-3">
            <AgentPromptBlock prompt={agent.system_prompt} />
          </div>
        </div>

        {agent.capabilities.length > 0 && (
          <div>
            <h2 className="text-lg font-semibold">Capabilities</h2>
            <div className="mt-2 flex flex-wrap gap-2">
              {agent.capabilities.map((cap) => (
                <Badge key={cap} variant="secondary">
                  {cap}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {agent.default_role && (
          <div>
            <h2 className="text-lg font-semibold">Default Role</h2>
            <p className="mt-1 text-muted-foreground">{agent.default_role}</p>
          </div>
        )}

        {agent.metadata && Object.keys(agent.metadata).length > 0 && (
          <div>
            <h2 className="text-lg font-semibold">Metadata</h2>
            <pre className="mt-2 overflow-x-auto rounded-lg border border-border bg-muted/50 p-4 font-mono text-xs text-muted-foreground">
              {JSON.stringify(agent.metadata, null, 2)}
            </pre>
          </div>
        )}

        <Card className="border border-border">
          <CardHeader>
            <CardTitle className="text-base">How to use this agent</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p>
              1. Copy the system prompt above and use it as the <code className="rounded bg-muted px-1 py-0.5 font-mono text-xs">system</code> message in your LLM API call.
            </p>
            <p>
              2. When creating tasks, assign this agent by setting the <code className="rounded bg-muted px-1 py-0.5 font-mono text-xs">agent</code> field to <code className="rounded bg-muted px-1 py-0.5 font-mono text-xs">{agent.name}</code>.
            </p>
            {agent.default_role && (
              <p>
                3. Use the default role <code className="rounded bg-muted px-1 py-0.5 font-mono text-xs">{agent.default_role}</code> for task assignments via the <code className="rounded bg-muted px-1 py-0.5 font-mono text-xs">role</code> field.
              </p>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
