"use client";

import { useState, useMemo } from "react";
import { AlertCircle, Eye, EyeOff, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/shared/copy-button";
import { CodeBlock } from "@/components/shared/code-block";
import { useAuthStore } from "@/lib/stores";
import { useSelectedProject } from "@/lib/hooks";
import { useAgentGallery } from "@/lib/hooks";
import { generateAgentPrompt } from "./agent-prompt-template";
import type { AgentSummary } from "./agent-prompt-template";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:1234";

export function PromptGenerator() {
  const token = useAuthStore((s) => s.token);
  const { project, isLoading: projectLoading } = useSelectedProject();
  const { data: galleryAgents } = useAgentGallery();
  const [role, setRole] = useState("");
  const [showToken, setShowToken] = useState(false);
  const [includeAgents, setIncludeAgents] = useState(true);

  const agentSummaries = useMemo<AgentSummary[]>(() => {
    if (!galleryAgents) return [];
    return galleryAgents.map((a) => ({
      display_name: a.display_name,
      name: a.name,
      description: a.description,
      capabilities: a.capabilities,
      default_role: a.default_role,
      category: a.category,
    }));
  }, [galleryAgents]);

  const prompt = useMemo(() => {
    if (!token || !project) return null;
    return generateAgentPrompt({
      apiUrl: API_URL,
      token,
      projectId: project.id,
      role: role || undefined,
      agents: includeAgents ? agentSummaries : undefined,
    });
  }, [token, project, role, includeAgents, agentSummaries]);

  if (projectLoading) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-sm text-muted-foreground">
          Loading project...
        </CardContent>
      </Card>
    );
  }

  if (!token) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
          <AlertCircle className="h-8 w-8 text-muted-foreground" />
          <div>
            <p className="font-medium">Login required</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Log in to generate an agent prompt with your credentials auto-filled.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!project) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
          <AlertCircle className="h-8 w-8 text-muted-foreground" />
          <div>
            <p className="font-medium">No project found</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Create a project first to generate an agent prompt.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Configuration</CardTitle>
          <p className="text-sm text-muted-foreground">
            These values are auto-filled from your session. The generated prompt
            below contains everything an AI agent needs to start working.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                API Base URL
              </label>
              <div className="flex items-center gap-2">
                <code className="flex-1 truncate rounded-md border border-border bg-muted/30 px-3 py-2 font-mono text-sm">
                  {API_URL}
                </code>
                <CopyButton text={API_URL} label="" size="icon" variant="ghost" />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                Project ID
              </label>
              <div className="flex items-center gap-2">
                <code className="flex-1 truncate rounded-md border border-border bg-muted/30 px-3 py-2 font-mono text-sm">
                  {project.id}
                </code>
                <CopyButton text={project.id} label="" size="icon" variant="ghost" />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                Bearer Token
              </label>
              <div className="flex items-center gap-2">
                <code className="flex-1 truncate rounded-md border border-border bg-muted/30 px-3 py-2 font-mono text-sm">
                  {showToken ? token : `${token?.slice(0, 20)}...`}
                </code>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowToken(!showToken)}
                  className="shrink-0"
                >
                  {showToken ? (
                    <EyeOff className="h-3.5 w-3.5" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" />
                  )}
                </Button>
                <CopyButton text={token ?? ""} label="" size="icon" variant="ghost" />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                Agent Role (optional)
              </label>
              <Input
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="e.g. backend-engineer, designer"
                className="font-mono text-sm"
              />
            </div>
          </div>

          <Button
            variant={includeAgents ? "secondary" : "outline"}
            size="sm"
            onClick={() => setIncludeAgents(!includeAgents)}
            className="w-fit gap-2 text-xs"
          >
            <Users className="h-3.5 w-3.5" />
            {includeAgents ? "Agents included" : "Include agents"} ({agentSummaries.length})
          </Button>
        </CardContent>
      </Card>

      {prompt && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base">Ready-to-Use Prompt</CardTitle>
                <p className="mt-1 text-sm text-muted-foreground">
                  Copy this and paste it into your AI agent&apos;s system message
                  (Claude, ChatGPT, etc.). Your agent will be able to start working immediately.
                </p>
              </div>
              <CopyButton text={prompt} label="Copy Prompt" className="shrink-0" />
            </div>
          </CardHeader>
          <CardContent>
            <CodeBlock code={prompt} title="System Prompt" />
            <p className="mt-3 text-xs text-muted-foreground">
              <AlertCircle className="mr-1 inline h-3 w-3" />
              This prompt contains your session token. If it expires, come back here to generate a new one.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
