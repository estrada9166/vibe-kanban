"use client";

import { useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { useContextNotes, useDeleteContextNote, useSelectedProject, useTasks } from "@/lib/hooks";
import type { ContextNoteType } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ContextNoteForm } from "@/components/context/context-note-form";
import { ContextNoteList } from "@/components/context/context-note-list";

export default function ContextPage() {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [noteType, setNoteType] = useState<string>("all");
  const [tag, setTag] = useState("");

  const { project } = useSelectedProject();
  const deleteNote = useDeleteContextNote();

  const { data: notesData, isLoading } = useContextNotes({
    project_id: project?.id,
    search: search || undefined,
    note_type: noteType === "all" ? undefined : (noteType as ContextNoteType),
    tag: tag || undefined,
  });

  const { data: tasksData } = useTasks({
    project_id: project?.id,
    per_page: 200,
    sort_by: "updated_at",
    sort_order: "desc",
  });

  const tasks = useMemo(() => (Array.isArray(tasksData?.data) ? tasksData.data : []), [tasksData]);

  const handleDelete = (id: string) => {
    deleteNote.mutate(id, {
      onSuccess: () => toast.success("Context note deleted"),
      onError: (error) => toast.error(error.message),
    });
  };

  if (!project) {
    return (
      <div className="py-12 text-center">
        <p className="text-sm text-muted-foreground">Select a project to view context notes.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Context</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Durable context, business logic, decisions, and conversation summaries for agents.
          </p>
        </div>
        <Button size="sm" onClick={() => setOpen(true)}>
          <Plus className="mr-1.5 h-3.5 w-3.5" />
          Add Note
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_220px_220px]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search title/content..."
            className="pl-9"
          />
        </div>
        <Select value={noteType} onValueChange={setNoteType}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            <SelectItem value="CONTEXT">Context</SelectItem>
            <SelectItem value="BUSINESS_LOGIC">Business Logic</SelectItem>
            <SelectItem value="IMPLEMENTATION">Implementation</SelectItem>
            <SelectItem value="DECISION">Decision</SelectItem>
            <SelectItem value="CONVERSATION_SUMMARY">Conversation Summary</SelectItem>
          </SelectContent>
        </Select>
        <Input
          value={tag}
          onChange={(event) => setTag(event.target.value)}
          placeholder="Filter by tag"
        />
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, idx) => (
            <Skeleton key={idx} className="h-36 w-full rounded-lg" />
          ))}
        </div>
      ) : (
        <ContextNoteList notes={Array.isArray(notesData?.data) ? notesData.data : []} onDelete={handleDelete} />
      )}

      <ContextNoteForm
        open={open}
        onOpenChange={setOpen}
        projectId={project.id}
        tasks={tasks}
      />
    </div>
  );
}
