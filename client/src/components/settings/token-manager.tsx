"use client";

import { useState } from "react";
import { Eye, EyeOff, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CopyButton } from "@/components/shared/copy-button";
import { useAuthStore } from "@/lib/stores";

interface TokenManagerProps {
  onRegenerate?: () => void;
  isRegenerating?: boolean;
}

export function TokenManager({ onRegenerate, isRegenerating }: TokenManagerProps) {
  const token = useAuthStore((s) => s.token);
  const [revealed, setRevealed] = useState(false);

  const maskedToken = token
    ? `${token.slice(0, 20)}${"*".repeat(30)}...${token.slice(-10)}`
    : "";

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">API Token</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
            Your JWT Token
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Input
                readOnly
                value={revealed ? (token ?? "") : maskedToken}
                className="pr-10 font-mono text-xs"
              />
            </div>
            <Button
              variant="outline"
              size="icon"
              className="shrink-0"
              onClick={() => setRevealed(!revealed)}
            >
              {revealed ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </Button>
            {token && <CopyButton text={token} label="Copy" />}
          </div>
        </div>

        <div className="rounded-md border border-border bg-muted/30 p-3">
          <p className="text-xs font-medium">Usage</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Add this header to your agent&apos;s HTTP requests:
          </p>
          <code className="mt-2 block rounded bg-muted px-3 py-2 font-mono text-[11px]">
            Authorization: Bearer {token ? `${token.slice(0, 20)}...` : "<your-token>"}
          </code>
        </div>

        {onRegenerate && (
          <Button
            variant="outline"
            size="sm"
            onClick={onRegenerate}
            disabled={isRegenerating}
            className="gap-2"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRegenerating ? "animate-spin" : ""}`} />
            {isRegenerating ? "Regenerating..." : "Regenerate Token"}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
