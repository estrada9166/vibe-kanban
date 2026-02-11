"use client";

import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { PRIORITY_MAP } from "@/lib/utils/constants";
import type { Task } from "@/lib/types";

interface KanbanOverlayProps {
  task: Task;
}

const priorityBorderColors: Record<number, string> = {
  1: "border-l-red-500",
  2: "border-l-orange-500",
  3: "border-l-yellow-500",
  4: "border-l-blue-500",
  5: "border-l-gray-400",
};

export function KanbanOverlay({ task }: KanbanOverlayProps) {
  const priority = PRIORITY_MAP[task.priority];

  return (
    <Card
      className={cn(
        "w-64 rotate-2 border border-border bg-card p-3 shadow-lg",
        "border-l-2",
        priorityBorderColors[task.priority] ?? "border-l-gray-400"
      )}
    >
      <p className="text-sm font-medium">{task.title}</p>
      {priority && (
        <Badge variant="secondary" className={cn("mt-2 text-[10px] px-1.5 py-0", priority.color)}>
          {priority.shortLabel}
        </Badge>
      )}
    </Card>
  );
}
