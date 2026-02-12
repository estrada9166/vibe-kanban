"use client";

import { cn } from "@/lib/utils";
import { PRIORITY_MAP } from "@/lib/utils/constants";
import type { Task } from "@/lib/types";

interface KanbanOverlayProps {
  task: Task;
}

const priorityDotColors: Record<number, string> = {
  1: "bg-red-500",
  2: "bg-orange-500",
  3: "bg-yellow-500",
  4: "bg-blue-400",
  5: "bg-gray-400",
};

export function KanbanOverlay({ task }: KanbanOverlayProps) {
  const priority = PRIORITY_MAP[task.priority];

  return (
    <div
      className="w-64 rotate-2 rounded-lg border border-border bg-card px-3 py-2.5 shadow-xl"
    >
      <p className="line-clamp-2 text-sm font-medium">{task.title}</p>
      {priority && (
        <div className="mt-2 flex items-center gap-1">
          <span className={cn("inline-block h-1.5 w-1.5 rounded-full", priorityDotColors[task.priority])} />
          <span className={cn("text-[10px] font-medium", priority.color)}>
            {priority.shortLabel}
          </span>
          {task.tags?.[0] && (
            <span className="ml-2 rounded border border-border bg-muted/30 px-1.5 py-0.5 text-[10px] text-muted-foreground">
              {task.tags[0]}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
