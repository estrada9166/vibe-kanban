"use client";

import { useCallback, useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  TouchSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  closestCorners,
  type DragStartEvent,
  type DragEndEvent,
  type DragOverEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { KanbanColumn } from "./kanban-column";
import { KanbanOverlay } from "./kanban-overlay";
import { useMoveTask } from "@/lib/hooks";
import { useBoardStore } from "@/lib/stores";
import type { Task, TaskStatus } from "@/lib/types";
import { toast } from "sonner";

const STATUSES: TaskStatus[] = ["BACKLOG", "READY", "IN_PROGRESS", "REVIEW", "DONE"];

interface KanbanBoardProps {
  tasks: Task[];
  projectId: string;
}

export function KanbanBoard({ tasks, projectId }: KanbanBoardProps) {
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const moveTask = useMoveTask();
  const setOverColumn = useBoardStore((s) => s.setOverColumn);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 200, tolerance: 5 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const tasksByStatus = STATUSES.reduce(
    (acc, status) => {
      acc[status] = tasks.filter((t) => t.status === status);
      return acc;
    },
    {} as Record<TaskStatus, Task[]>
  );

  const handleDragStart = useCallback(
    (event: DragStartEvent) => {
      const task = tasks.find((t) => t.id === event.active.id);
      if (task) setActiveTask(task);
    },
    [tasks]
  );

  const handleDragOver = useCallback(
    (event: DragOverEvent) => {
      const overId = event.over?.id;
      if (overId && STATUSES.includes(overId as TaskStatus)) {
        setOverColumn(overId as TaskStatus);
      }
    },
    [setOverColumn]
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      setActiveTask(null);
      setOverColumn(null);

      const { active, over } = event;
      if (!over) return;

      const taskId = active.id as string;
      let targetStatus: TaskStatus | undefined;

      if (STATUSES.includes(over.id as TaskStatus)) {
        targetStatus = over.id as TaskStatus;
      } else {
        const overTask = tasks.find((t) => t.id === over.id);
        if (overTask) targetStatus = overTask.status;
      }

      if (!targetStatus) return;

      const task = tasks.find((t) => t.id === taskId);
      if (!task || task.status === targetStatus) return;

      moveTask.mutate(
        { taskId, status: targetStatus },
        { onError: (err) => toast.error(err.message) }
      );
    },
    [tasks, moveTask, setOverColumn]
  );

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className="flex flex-1 snap-x snap-mandatory gap-3 overflow-x-auto pb-4 sm:snap-none">
        {STATUSES.map((status) => (
          <KanbanColumn
            key={status}
            status={status}
            tasks={tasksByStatus[status]}
            projectId={projectId}
          />
        ))}
      </div>
      <DragOverlay>
        {activeTask && <KanbanOverlay task={activeTask} />}
      </DragOverlay>
    </DndContext>
  );
}
