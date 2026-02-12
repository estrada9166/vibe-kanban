"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCreateTask } from "@/lib/hooks";
import type { TaskStatus } from "@/lib/types";

const QUICK_ROLES = [
  "backend-developer",
  "frontend-developer",
  "tech-lead",
  "designer",
];

interface NewTaskInlineProps {
  status: TaskStatus;
  projectId: string;
}

export function NewTaskInline({ status, projectId }: NewTaskInlineProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [role, setRole] = useState("");
  const [priority, setPriority] = useState("3");
  const [tags, setTags] = useState("");
  const createTask = useCreateTask();

  const reset = () => {
    setTitle("");
    setRole("");
    setPriority("3");
    setTags("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const parsedTags = tags
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    createTask.mutate(
      {
        project_id: projectId,
        title: title.trim(),
        status,
        role: role || undefined,
        priority: Number(priority),
        tags: parsedTags.length > 0 ? parsedTags : undefined,
      },
      {
        onSuccess: () => {
          reset();
          setIsOpen(false);
        },
        onError: (error) => toast.error(error.message),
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
    <form onSubmit={handleSubmit} className="space-y-2 rounded-md border border-border bg-background p-2">
      <Input
        autoFocus
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Task title..."
        className="h-8 text-sm"
        disabled={createTask.isPending}
      />
      <div className="grid grid-cols-2 gap-2">
        <Select value={priority} onValueChange={setPriority}>
          <SelectTrigger className="h-8 text-xs">
            <SelectValue placeholder="Priority" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="1">P1 Critical</SelectItem>
            <SelectItem value="2">P2 High</SelectItem>
            <SelectItem value="3">P3 Medium</SelectItem>
            <SelectItem value="4">P4 Low</SelectItem>
            <SelectItem value="5">P5 Minimal</SelectItem>
          </SelectContent>
        </Select>
        <Input
          value={role}
          onChange={(e) => setRole(e.target.value)}
          placeholder="Role (optional)"
          className="h-8 text-xs"
          disabled={createTask.isPending}
        />
      </div>
      <Input
        value={tags}
        onChange={(e) => setTags(e.target.value)}
        placeholder="Tags (comma-separated)"
        className="h-8 text-xs"
        disabled={createTask.isPending}
      />
      <div className="flex flex-wrap gap-1">
        {QUICK_ROLES.map((quickRole) => (
          <Button
            key={quickRole}
            type="button"
            variant="outline"
            size="sm"
            className="h-6 px-2 text-[10px]"
            onClick={() => setRole(quickRole)}
          >
            {quickRole}
          </Button>
        ))}
      </div>
      <div className="flex justify-end gap-2">
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="h-7 text-xs"
          onClick={() => {
            reset();
            setIsOpen(false);
          }}
        >
          Cancel
        </Button>
        <Button type="submit" size="sm" className="h-7 text-xs" disabled={!title.trim() || createTask.isPending}>
          {createTask.isPending ? "Creating..." : "Create"}
        </Button>
      </div>
    </form>
  );
}
