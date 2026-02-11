"use client";

import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ColumnHeader } from "./column-header";
import { KanbanCard } from "./kanban-card";
import { NewTaskInline } from "./new-task-inline";
import { cn } from "@/lib/utils";
import { STATUS_COLORS } from "@/lib/utils/constants";
import type { Task, TaskStatus } from "@/lib/types";

interface KanbanColumnProps {
  status: TaskStatus;
  tasks: Task[];
  projectId: string;
}

export function KanbanColumn({ status, tasks, projectId }: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  const colors = STATUS_COLORS[status];
  const taskIds = tasks.map((t) => t.id);

  return (
    <div
      className={cn(
        "flex min-w-[280px] shrink-0 snap-center flex-col rounded-lg sm:snap-align-none",
        isOver && "bg-accent/50"
      )}
    >
      <div className={cn("mb-1 h-0.5 rounded-full", colors.dot)} />
      <ColumnHeader status={status} count={tasks.length} />
      <SortableContext items={taskIds} strategy={verticalListSortingStrategy}>
        <ScrollArea className="flex-1">
          <div ref={setNodeRef} className="flex min-h-[100px] flex-col gap-2 px-0.5 pb-2">
            {tasks.map((task) => (
              <KanbanCard key={task.id} task={task} />
            ))}
          </div>
        </ScrollArea>
      </SortableContext>
      <div className="pt-1">
        <NewTaskInline status={status} projectId={projectId} />
      </div>
    </div>
  );
}
