"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCreateTask } from "@/lib/hooks";
import type { TaskStatus } from "@/lib/types";
import { toast } from "sonner";

interface NewTaskInlineProps {
  status: TaskStatus;
  projectId: string;
}

export function NewTaskInline({ status, projectId }: NewTaskInlineProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [title, setTitle] = useState("");
  const createTask = useCreateTask();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    createTask.mutate(
      { project_id: projectId, title: title.trim(), status },
      {
        onSuccess: () => {
          setTitle("");
          setIsOpen(false);
        },
        onError: (err) => toast.error(err.message),
      }
    );
  };

  if (!isOpen) {
    return (
      <Button
        variant="ghost"
        size="sm"
        className="w-full justify-start gap-1.5 text-xs text-muted-foreground"
        onClick={() => setIsOpen(true)}
      >
        <Plus className="h-3.5 w-3.5" />
        New task
      </Button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="px-1">
      <Input
        autoFocus
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onBlur={() => {
          if (!title.trim()) setIsOpen(false);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            setTitle("");
            setIsOpen(false);
          }
        }}
        placeholder="Task title..."
        className="h-8 text-sm"
        disabled={createTask.isPending}
      />
    </form>
  );
}
