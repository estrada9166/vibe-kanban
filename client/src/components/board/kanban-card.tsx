"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useRouter } from "next/navigation";
import { GripVertical, User } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { PRIORITY_MAP } from "@/lib/utils/constants";
import type { Task } from "@/lib/types";

interface KanbanCardProps {
  task: Task;
}

const priorityBorderColors: Record<number, string> = {
  1: "border-l-red-500",
  2: "border-l-orange-500",
  3: "border-l-yellow-500",
  4: "border-l-blue-500",
  5: "border-l-gray-400",
};

export function KanbanCard({ task }: KanbanCardProps) {
  const router = useRouter();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id, data: { task } });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const priority = PRIORITY_MAP[task.priority];

  return (
    <Card
      ref={setNodeRef}
      style={style}
      className={cn(
        "group cursor-pointer border border-border bg-card p-3 transition-shadow hover:shadow-sm",
        "border-l-2",
        priorityBorderColors[task.priority] ?? "border-l-gray-400",
        isDragging && "opacity-50"
      )}
      onClick={() => router.push(`/tasks/${task.id}`)}
    >
      <div className="flex items-start gap-2">
        <button
          {...attributes}
          {...listeners}
          className="mt-0.5 cursor-grab opacity-0 group-hover:opacity-100 active:cursor-grabbing"
          onClick={(e) => e.stopPropagation()}
        >
          <GripVertical className="h-3.5 w-3.5 text-muted-foreground" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium leading-snug">{task.title}</p>
          {task.description && (
            <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
              {task.description}
            </p>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {priority && (
              <Badge variant="secondary" className={cn("text-[10px] px-1.5 py-0", priority.color)}>
                {priority.shortLabel}
              </Badge>
            )}
            {task.role && (
              <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                {task.role}
              </Badge>
            )}
            {task.agent && (
              <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                <User className="h-3 w-3" />
                {task.agent}
              </span>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}
