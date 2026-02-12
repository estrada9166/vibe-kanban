"use client";

import { useState } from "react";
import { Plus, FolderPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { TaskListTable } from "@/components/tasks/task-list-table";
import { TaskFilters } from "@/components/tasks/task-filters";
import { ViewToggle } from "@/components/shared/view-toggle";
import { CreateProjectDialog } from "@/components/projects/create-project-dialog";
import { useTasks, useSelectedProject } from "@/lib/hooks";
import { useFilterStore, useUIStore } from "@/lib/stores";
import { useRouter } from "next/navigation";

export default function ListPage() {
  const router = useRouter();
  const viewMode = useUIStore((s) => s.viewMode);
  const { statuses, priorities, agent, role, tag, searchQuery } = useFilterStore();
  const { project, projects, isLoading: projectsLoading } = useSelectedProject();
  const [createOpen, setCreateOpen] = useState(false);

  const { data, isLoading } = useTasks({
    project_id: project?.id,
    status: statuses.length > 0 ? statuses : undefined,
    priority: priorities.length === 1 ? priorities[0] : undefined,
    agent: agent || undefined,
    role: role || undefined,
    tag: tag || undefined,
    search: searchQuery || undefined,
    per_page: 200,
  });

  if (viewMode === "board") {
    router.push("/board");
    return null;
  }

  const tasks = data?.data ?? [];

  // Show empty state when no projects exist
  if (!projectsLoading && projects.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-20">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
          <FolderPlus className="h-8 w-8 text-muted-foreground" />
        </div>
        <div className="text-center">
          <h2 className="text-lg font-semibold">No projects yet</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Create your first project to get started.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)} className="gap-2">
          <Plus className="h-4 w-4" />
          Create Project
        </Button>
        <CreateProjectDialog open={createOpen} onOpenChange={setCreateOpen} />
      </div>
    );
  }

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

      {isLoading || projectsLoading ? (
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
