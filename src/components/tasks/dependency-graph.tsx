"use client";

import Link from "next/link";
import { ArrowRight, AlertCircle, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { STATUS_COLORS } from "@/lib/utils/constants";
import { formatStatus } from "@/lib/utils/formatters";
import type { TaskStatus } from "@/lib/types";

interface DependencyItem {
  id: string;
  title: string;
  status: TaskStatus;
}

interface DependencyGraphProps {
  dependsOn: DependencyItem[];
  blocks: DependencyItem[];
}

export function DependencyGraph({ dependsOn, blocks }: DependencyGraphProps) {
  if (dependsOn.length === 0 && blocks.length === 0) {
    return (
      <p className="text-xs text-muted-foreground">No dependencies</p>
    );
  }

  return (
    <div className="space-y-4">
      {dependsOn.length > 0 && (
        <div>
          <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            Depends on
          </p>
          <div className="space-y-1.5">
            {dependsOn.map((dep) => {
              const isBlocking = dep.status !== "DONE";
              const colors = STATUS_COLORS[dep.status];
              return (
                <Link
                  key={dep.id}
                  href={`/tasks/${dep.id}`}
                  className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-xs transition-colors hover:bg-muted/50 ${
                    isBlocking ? "border border-red-200 bg-red-50/50 dark:border-red-900/30 dark:bg-red-950/20" : ""
                  }`}
                >
                  {isBlocking ? (
                    <AlertCircle className="h-3 w-3 shrink-0 text-red-500" />
                  ) : (
                    <CheckCircle2 className="h-3 w-3 shrink-0 text-green-500" />
                  )}
                  <span className="flex-1 truncate">{dep.title}</span>
                  <Badge variant="secondary" className={`${colors.text} text-[10px] px-1.5 py-0`}>
                    {formatStatus(dep.status)}
                  </Badge>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {blocks.length > 0 && (
        <div>
          <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            Blocks
          </p>
          <div className="space-y-1.5">
            {blocks.map((dep) => {
              const colors = STATUS_COLORS[dep.status];
              return (
                <Link
                  key={dep.id}
                  href={`/tasks/${dep.id}`}
                  className="flex items-center gap-2 rounded-md px-2 py-1.5 text-xs transition-colors hover:bg-muted/50"
                >
                  <ArrowRight className="h-3 w-3 shrink-0 text-muted-foreground" />
                  <span className="flex-1 truncate">{dep.title}</span>
                  <Badge variant="secondary" className={`${colors.text} text-[10px] px-1.5 py-0`}>
                    {formatStatus(dep.status)}
                  </Badge>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
