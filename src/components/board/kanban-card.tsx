"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useRouter } from "next/navigation";
import { GripVertical, User, Clock, FlaskConical } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { PRIORITY_MAP } from "@/lib/utils/constants";
import { formatRelativeTime } from "@/lib/utils/formatters";
import type { Task } from "@/lib/types";

interface KanbanCardProps {
  task: Task;
}

const priorityDotColors: Record<number, string> = {
  1: "bg-red-500",
  2: "bg-orange-500",
  3: "bg-yellow-500",
  4: "bg-blue-400",
  5: "bg-gray-400",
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
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "group cursor-pointer rounded-lg border border-border bg-card px-3 py-2.5 shadow-sm transition-all hover:shadow-md hover:ring-1 hover:ring-ring/10",
        isDragging && "opacity-50"
      )}
      onClick={() => router.push(`/tasks/${task.id}`)}
    >
      <div className="flex items-start gap-2">
        <button
          {...attributes}
          {...listeners}
          className="mt-0.5 shrink-0 cursor-grab opacity-0 transition-opacity group-hover:opacity-100 active:cursor-grabbing"
          onClick={(e) => e.stopPropagation()}
        >
          <GripVertical className="h-3.5 w-3.5 text-muted-foreground" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 text-sm font-medium leading-snug">{task.title}</p>
          {task.description && (
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
              {task.description}
            </p>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {priority && (
              <span className="flex items-center gap-1">
                <span className={cn("inline-block h-1.5 w-1.5 rounded-full", priorityDotColors[task.priority])} />
                <span className={cn("text-[10px] font-medium", priority.color)}>
                  {priority.shortLabel}
                </span>
              </span>
            )}
            {task.role && (
              <Badge variant="outline" className="text-[10px] px-1.5 py-0 font-normal">
                {task.role}
              </Badge>
            )}
            {task.tags?.slice(0, 2).map((tag) => (
              <Badge key={tag} variant="secondary" className="text-[10px] px-1.5 py-0 font-normal">
                {tag}
              </Badge>
            ))}
            {task.tags && task.tags.length > 2 && (
              <Badge variant="secondary" className="text-[10px] px-1.5 py-0 font-normal">
                +{task.tags.length - 2}
              </Badge>
            )}
            {task.agent && (
              <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                <User className="h-2.5 w-2.5" />
                {task.agent}
              </span>
            )}
            {task.test_steps && (
              <span className="flex items-center gap-0.5 text-[10px] text-emerald-500" title="Has test steps">
                <FlaskConical className="h-2.5 w-2.5" />
              </span>
            )}
            <span className="ml-auto flex items-center gap-0.5 text-[10px] text-muted-foreground/60">
              <Clock className="h-2.5 w-2.5" />
              {formatRelativeTime(task.created_at)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
