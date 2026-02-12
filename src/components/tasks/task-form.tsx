"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCreateTask } from "@/lib/hooks";
import { TASK_STATUSES, PRIORITIES } from "@/lib/utils/constants";
import type { TaskStatus } from "@/lib/types";
import { toast } from "sonner";

const ROLE_PRESETS = [
  "backend-developer",
  "frontend-developer",
  "tech-lead",
  "designer",
  "qa-engineer",
  "security-reviewer",
  "platform-engineer",
];

interface TaskFormProps {
  projectId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TaskForm({ projectId, open, onOpenChange }: TaskFormProps) {
  const createTask = useCreateTask();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<TaskStatus>("READY");
  const [priority, setPriority] = useState("3");
  const [role, setRole] = useState("");
  const [tags, setTags] = useState("");
  const [exitCriteria, setExitCriteria] = useState("");
  const [testSteps, setTestSteps] = useState("");
  const [dependsOn, setDependsOn] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const dependencies = dependsOn
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    const parsedTags = tags
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    createTask.mutate(
      {
        project_id: projectId,
        title,
        description: description || undefined,
        status,
        priority: Number(priority),
        role: role || undefined,
        tags: parsedTags.length > 0 ? parsedTags : undefined,
        exit_criteria: exitCriteria || undefined,
        test_steps: testSteps || undefined,
        depends_on: dependencies.length > 0 ? dependencies : undefined,
      },
      {
        onSuccess: () => {
          toast.success("Task created");
          onOpenChange(false);
          resetForm();
        },
        onError: (err) => toast.error(err.message),
      }
    );
  };

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setStatus("READY");
    setPriority("3");
    setRole("");
    setTags("");
    setExitCriteria("");
    setTestSteps("");
    setDependsOn("");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Create Task</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium">Title</label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Task title"
              required
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium">Description</label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the task (markdown supported)"
              className="min-h-[100px]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium">Status</label>
              <Select value={status} onValueChange={(v) => setStatus(v as TaskStatus)}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TASK_STATUSES.map((s) => (
                    <SelectItem key={s.value} value={s.value}>
                      <span className={s.color}>{s.label}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium">Priority</label>
              <Select value={priority} onValueChange={setPriority}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PRIORITIES.map((p) => (
                    <SelectItem key={p.value} value={String(p.value)}>
                      <span className={p.color}>
                        {p.shortLabel} {p.label}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium">Role</label>
            <Input
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="e.g. backend-developer"
            />
            <div className="mt-2 flex flex-wrap gap-1">
              {ROLE_PRESETS.map((preset) => (
                <Button
                  key={preset}
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-6 px-2 text-[10px]"
                  onClick={() => setRole(preset)}
                >
                  {preset}
                </Button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium">
              Tags <span className="text-muted-foreground">(optional)</span>
            </label>
            <Input
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="code:src/modules/tasks, env:api, domain:billing"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium">Exit Criteria</label>
            <Textarea
              value={exitCriteria}
              onChange={(e) => setExitCriteria(e.target.value)}
              placeholder="What must be true for this task to be complete?"
              className="min-h-[60px]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium">Test Steps</label>
            <Textarea
              value={testSteps}
              onChange={(e) => setTestSteps(e.target.value)}
              placeholder="How should this ticket be tested?"
              className="min-h-[60px]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium">
              Depends On <span className="text-muted-foreground">(optional)</span>
            </label>
            <Input
              value={dependsOn}
              onChange={(e) => setDependsOn(e.target.value)}
              placeholder="Comma-separated task IDs or {{index}} placeholders"
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!title.trim() || createTask.isPending}>
              {createTask.isPending ? "Creating..." : "Create Task"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
