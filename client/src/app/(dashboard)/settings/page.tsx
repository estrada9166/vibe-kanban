"use client";

import { useRouter } from "next/navigation";
import { LogOut, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { CopyButton } from "@/components/shared/copy-button";
import { TokenManager } from "@/components/settings/token-manager";
import { AccountForm } from "@/components/settings/account-form";
import { BusinessContextEditor } from "@/components/settings/business-context-editor";
import { getPublicApiBaseUrl } from "@/lib/api/base-url";
import { useAuthStore } from "@/lib/stores";
import { useSelectedProject } from "@/lib/hooks";
import { authApi } from "@/lib/api";
import { toast } from "sonner";
import { useState } from "react";

export default function SettingsPage() {
  const apiUrl = getPublicApiBaseUrl();
  const API_URL = apiUrl;
  const router = useRouter();
  const logout = useAuthStore((s) => s.logout);
  const setToken = useAuthStore((s) => s.setToken);
  const token = useAuthStore((s) => s.token);
  const { project } = useSelectedProject();
  const [isRegenerating, setIsRegenerating] = useState(false);

  const handleRegenerate = async () => {
    setIsRegenerating(true);
    try {
      const { token: newToken } = await authApi.regenerateToken();
      setToken(newToken);
      toast.success("Token regenerated. Old tokens are now invalid.");
    } catch {
      toast.error("Failed to regenerate token");
    } finally {
      setIsRegenerating(false);
    }
  };

  const handleLogout = () => {
    logout();
    router.push("/");
  };

  const bearerToken = token ?? "<token>";
  const projectId = project?.id ?? "<project-id>";

  const curlExamples = [
    {
      label: "List tasks",
      command: `curl -s -H "Authorization: Bearer ${bearerToken}" "${apiUrl}/api/tasks?project_id=${projectId}"`,
    },
    {
      label: "Create task",
      command: `curl -s -X POST -H "Authorization: Bearer ${bearerToken}" -H "Content-Type: application/json" -d '{"project_id":"${projectId}","tasks":[{"title":"My task"}]}' "${apiUrl}/api/tasks"`,
    },
    {
      label: "Agent gallery",
      command: `curl -s "${apiUrl}/api/agents/gallery"`,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your account, tokens, and API configuration.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <AccountForm />
        <TokenManager onRegenerate={handleRegenerate} isRegenerating={isRegenerating} />
      </div>

      <BusinessContextEditor />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">API Configuration</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
              API Base URL
            </label>
            <div className="flex items-center gap-2">
              <code className="flex-1 rounded-md border border-border bg-muted/30 px-3 py-2 font-mono text-sm">
                {apiUrl}
              </code>
              <CopyButton text={apiUrl} label="Copy" />
            </div>
          </div>

          {token && (
            <>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                  Bearer Token
                </label>
                <div className="flex items-center gap-2">
                  <code className="flex-1 overflow-x-auto rounded-md border border-border bg-muted/30 px-3 py-2 font-mono text-xs break-all">
                    {token}
                  </code>
                  <CopyButton text={token} label="Copy" />
                </div>
              </div>

              {project && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                    Project ID ({project.name})
                  </label>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 rounded-md border border-border bg-muted/30 px-3 py-2 font-mono text-sm">
                      {project.id}
                    </code>
                    <CopyButton text={project.id} label="Copy" />
                  </div>
                </div>
              )}
            </>
          )}

          <Separator />

          <div>
            <p className="mb-3 text-xs font-medium text-muted-foreground">Quick curl examples</p>
            <div className="space-y-3">
              {curlExamples.map((example) => (
                <div key={example.label}>
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-xs font-medium">{example.label}</span>
                    <CopyButton text={example.command} label="Copy" size="sm" variant="ghost" />
                  </div>
                  <code className="block overflow-x-auto rounded-md border border-border bg-muted/30 p-2 font-mono text-[11px] text-muted-foreground">
                    {example.command}
                  </code>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-2">
            <Button variant="outline" size="sm" className="gap-2 text-xs" asChild>
              <a href={`${API_URL}/docs`} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-3 w-3" />
                Open Swagger Docs
              </a>
            </Button>
          </div>
        </CardContent>
      </Card>

      <Separator />

      <div>
        <Button variant="destructive" size="sm" onClick={handleLogout} className="gap-2">
          <LogOut className="h-3.5 w-3.5" />
          Log Out
        </Button>
      </div>
    </div>
  );
}
