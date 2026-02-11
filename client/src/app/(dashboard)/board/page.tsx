"use client";

import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { KanbanBoard } from "@/components/board/kanban-board";
import { TaskFilters } from "@/components/tasks/task-filters";
import { ViewToggle } from "@/components/shared/view-toggle";
import { useTasks } from "@/lib/hooks";
import { useFilterStore, useUIStore } from "@/lib/stores";
import { useRouter } from "next/navigation";

export default function BoardPage() {
  const router = useRouter();
  const viewMode = useUIStore((s) => s.viewMode);
  const { statuses, priorities, agent, role, searchQuery } = useFilterStore();

  const { data, isLoading } = useTasks({
    status: statuses.length > 0 ? statuses : undefined,
    priority: priorities.length === 1 ? priorities[0] : undefined,
    agent: agent || undefined,
    role: role || undefined,
    search: searchQuery || undefined,
    limit: 200,
  });

  // If list mode is selected, redirect
  if (viewMode === "list") {
    router.push("/list");
    return null;
  }

  const tasks = data?.data ?? [];
  // Use the first project's ID as default, or empty string
  const projectId = tasks[0]?.project_id ?? "";

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Board</h1>
          <p className="text-sm text-muted-foreground">
            Drag and drop tasks between columns to update status.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ViewToggle />
        </div>
      </div>

      <TaskFilters />

      {isLoading ? (
        <div className="flex gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="min-w-[280px] space-y-2">
              <Skeleton className="h-6 w-24" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
          ))}
        </div>
      ) : (
        <KanbanBoard tasks={tasks} projectId={projectId} />
      )}
    </div>
  );
}
