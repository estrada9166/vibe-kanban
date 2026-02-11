"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { TaskListTable } from "@/components/tasks/task-list-table";
import { TaskFilters } from "@/components/tasks/task-filters";
import { ViewToggle } from "@/components/shared/view-toggle";
import { useTasks } from "@/lib/hooks";
import { useFilterStore, useUIStore } from "@/lib/stores";
import { useRouter } from "next/navigation";

export default function ListPage() {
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

  if (viewMode === "board") {
    router.push("/board");
    return null;
  }

  const tasks = data?.data ?? [];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">List</h1>
          <p className="text-sm text-muted-foreground">
            All tasks in table format with inline actions.
          </p>
        </div>
        <ViewToggle />
      </div>

      <TaskFilters />

      {isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-10 w-full" />
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : (
        <TaskListTable tasks={tasks} />
      )}
    </div>
  );
}
