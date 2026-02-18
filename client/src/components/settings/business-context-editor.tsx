"use client";

import { useState, useEffect } from "react";
import { Building2, Bot, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useSelectedProject, useUpdateProject } from "@/lib/hooks";

export function BusinessContextEditor() {
  const { project } = useSelectedProject();
  const updateProject = useUpdateProject();
  const [userContext, setUserContext] = useState("");
  const [isDirty, setIsDirty] = useState(false);

  useEffect(() => {
    setUserContext(project?.business_context ?? "");
    setIsDirty(false);
  }, [project?.id, project?.business_context]);

  if (!project) return null;

  const handleSaveUserContext = () => {
    updateProject.mutate(
      { projectId: project.id, input: { business_context: userContext || null } },
      {
        onSuccess: () => {
          toast.success("Business context saved");
          setIsDirty(false);
        },
        onError: (err) => toast.error(err.message),
      },
    );
  };

  const handleClearLlmContext = () => {
    updateProject.mutate(
      { projectId: project.id, input: { llm_business_context: null } },
      {
        onSuccess: () => toast.success("AI-perceived context cleared"),
        onError: (err) => toast.error(err.message),
      },
    );
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Building2 className="h-4 w-4" />
            Business Context
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Describe your business, product, customers, and constraints. This is
            embedded in every agent prompt so they understand the context behind
            their work.
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          <Textarea
            value={userContext}
            onChange={(e) => {
              setUserContext(e.target.value);
              setIsDirty(true);
            }}
            placeholder="e.g. We are a B2B SaaS platform for fleet management. Our customers are logistics companies with 50-500 vehicles. Key constraints: GDPR compliance, sub-200ms API response times, multi-tenant architecture..."
            rows={8}
            maxLength={10000}
          />
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">
              {userContext.length.toLocaleString()} / 10,000
            </span>
            <Button
              size="sm"
              onClick={handleSaveUserContext}
              disabled={!isDirty || updateProject.isPending}
            >
              <Save className="mr-1.5 h-3.5 w-3.5" />
              Save
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Bot className="h-4 w-4" />
            AI-Perceived Business Context
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Written by AI agents as they discover and understand your business
            through task execution. Embedded alongside your context in agent
            prompts.
          </p>
        </CardHeader>
        <CardContent>
          {project.llm_business_context ? (
            <div className="space-y-3">
              <div className="rounded-md border border-border bg-muted/30 p-4 text-sm whitespace-pre-wrap">
                {project.llm_business_context}
              </div>
              <div className="flex justify-end">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleClearLlmContext}
                  disabled={updateProject.isPending}
                >
                  <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                  Clear
                </Button>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground italic">
              No AI-perceived context yet. Agents will populate this as they
              work on your project.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
