"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MarkdownRenderer } from "@/components/shared/markdown-renderer";
import { DependencyGraph } from "./dependency-graph";
import { ActivityTimeline } from "./activity-timeline";
import { useUpdateTask, useClaimTask } from "@/lib/hooks";
import { useAuthStore } from "@/lib/stores";
import {
  TASK_STATUSES,
  PRIORITIES,
  STATUS_COLORS,
  PRIORITY_MAP,
} from "@/lib/utils/constants";
import { formatRelativeTime } from "@/lib/utils/formatters";
import type { Task, TaskStatus } from "@/lib/types";
import { toast } from "sonner";
import {
  Clock,
  User,
  FileText,
  Target,
  Eye,
  Edit3,
  Folder,
} from "lucide-react";

interface TaskDetailPanelProps {
  task: Task & {
    blocked_by?: { id: string; title: string; status: TaskStatus }[];
    blocks?: { id: string; title: string; status: TaskStatus }[];
    depends_on?: string[];
  };
}

export function TaskDetailPanel({ task }: TaskDetailPanelProps) {
  const updateTask = useUpdateTask();
  const claimTask = useClaimTask();
  const user = useAuthStore((s) => s.user);

  const [editingTitle, setEditingTitle] = useState(false);
  const [title, setTitle] = useState(task.title);
  const [editingDesc, setEditingDesc] = useState(false);
  const [description, setDescription] = useState(task.description ?? "");
  const [editingCriteria, setEditingCriteria] = useState(false);
  const [exitCriteria, setExitCriteria] = useState(task.exit_criteria ?? "");
  const [editingSummary, setEditingSummary] = useState(false);
  const [summary, setSummary] = useState(task.summary ?? "");
  const [previewDesc, setPreviewDesc] = useState(true);

  const statusColors = STATUS_COLORS[task.status];

  const handleFieldSave = (field: string, value: string | null) => {
    updateTask.mutate(
      { taskId: task.id, input: { [field]: value || null } },
      {
        onSuccess: () => toast.success("Task updated"),
        onError: (err) => toast.error(err.message),
      }
    );
  };

  const handleStatusChange = (status: TaskStatus) => {
    updateTask.mutate(
      { taskId: task.id, input: { status } },
      {
        onSuccess: () => toast.success(`Status changed to ${status}`),
        onError: (err) => toast.error(err.message),
      }
    );
  };

  const handlePriorityChange = (priority: string) => {
    updateTask.mutate(
      { taskId: task.id, input: { priority: Number(priority) } },
      {
        onSuccess: () => toast.success("Priority updated"),
        onError: (err) => toast.error(err.message),
      }
    );
  };

  const handleClaim = () => {
    claimTask.mutate(task.id, {
      onSuccess: () => toast.success("Task claimed"),
      onError: (err) => toast.error(err.message),
    });
  };

  // Build dependency items from the task response
  const dependsOnItems = task.blocked_by
    ? [
        ...task.blocked_by.map((d) => ({ ...d, status: d.status as TaskStatus })),
        ...(task.depends_on ?? [])
          .filter((id) => !task.blocked_by?.some((b) => b.id === id))
          .map((id) => ({ id, title: id.slice(0, 8) + "...", status: "DONE" as TaskStatus })),
      ]
    : [];
  const blocksItems = task.blocks?.map((b) => ({ ...b, status: b.status as TaskStatus })) ?? [];

  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      {/* Main content - 2/3 */}
      <div className="flex-1 space-y-6 lg:max-w-[66%]">
        {/* Title */}
        {editingTitle ? (
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={() => {
              setEditingTitle(false);
              if (title !== task.title) handleFieldSave("title", title);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                setEditingTitle(false);
                if (title !== task.title) handleFieldSave("title", title);
              }
              if (e.key === "Escape") {
                setTitle(task.title);
                setEditingTitle(false);
              }
            }}
            autoFocus
            className="text-xl font-semibold"
          />
        ) : (
          <h1
            className="cursor-pointer text-xl font-semibold tracking-tight hover:text-primary/80"
            onClick={() => setEditingTitle(true)}
          >
            {task.title}
          </h1>
        )}

        {/* Description */}
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-medium text-muted-foreground">Description</h2>
            <div className="flex gap-1">
              <Button
                variant="ghost"
                size="sm"
                className="h-6 px-2 text-[11px]"
                onClick={() => {
                  if (editingDesc) {
                    setEditingDesc(false);
                    if (description !== (task.description ?? "")) {
                      handleFieldSave("description", description);
                    }
                  } else {
                    setEditingDesc(true);
                    setPreviewDesc(false);
                  }
                }}
              >
                {editingDesc ? (
                  <>
                    <Eye className="mr-1 h-3 w-3" />
                    Done
                  </>
                ) : (
                  <>
                    <Edit3 className="mr-1 h-3 w-3" />
                    Edit
                  </>
                )}
              </Button>
              {editingDesc && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 px-2 text-[11px]"
                  onClick={() => setPreviewDesc(!previewDesc)}
                >
                  {previewDesc ? "Edit" : "Preview"}
                </Button>
              )}
            </div>
          </div>
          {editingDesc && !previewDesc ? (
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add a description (markdown supported)..."
              className="min-h-[150px] font-mono text-sm"
            />
          ) : description ? (
            <MarkdownRenderer
              content={description}
              className="rounded-md border border-border bg-muted/30 p-4 text-sm"
            />
          ) : (
            <p
              className="cursor-pointer rounded-md border border-dashed border-border p-4 text-sm text-muted-foreground hover:border-primary/30"
              onClick={() => {
                setEditingDesc(true);
                setPreviewDesc(false);
              }}
            >
              Click to add a description...
            </p>
          )}
        </section>

        {/* Exit Criteria */}
        <section>
          <h2 className="mb-2 text-sm font-medium text-muted-foreground">Exit Criteria</h2>
          {editingCriteria ? (
            <Textarea
              value={exitCriteria}
              onChange={(e) => setExitCriteria(e.target.value)}
              onBlur={() => {
                setEditingCriteria(false);
                if (exitCriteria !== (task.exit_criteria ?? "")) {
                  handleFieldSave("exit_criteria", exitCriteria);
                }
              }}
              placeholder="What must be true for this task to be complete?"
              className="min-h-[80px] text-sm"
              autoFocus
            />
          ) : (
            <p
              className={`cursor-pointer rounded-md border p-3 text-sm ${
                exitCriteria
                  ? "border-border bg-muted/30"
                  : "border-dashed border-border text-muted-foreground hover:border-primary/30"
              }`}
              onClick={() => setEditingCriteria(true)}
            >
              {exitCriteria || "Click to define exit criteria..."}
            </p>
          )}
        </section>

        {/* Summary */}
        <section>
          <h2 className="mb-2 text-sm font-medium text-muted-foreground">Summary</h2>
          {editingSummary ? (
            <Textarea
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              onBlur={() => {
                setEditingSummary(false);
                if (summary !== (task.summary ?? "")) {
                  handleFieldSave("summary", summary);
                }
              }}
              placeholder="Summary of work done..."
              className="min-h-[80px] text-sm"
              autoFocus
            />
          ) : (
            <p
              className={`cursor-pointer rounded-md border p-3 text-sm ${
                summary
                  ? "border-border bg-muted/30"
                  : "border-dashed border-border text-muted-foreground hover:border-primary/30"
              }`}
              onClick={() => setEditingSummary(true)}
            >
              {summary || "Click to add summary..."}
            </p>
          )}
        </section>
      </div>

      {/* Sidebar - 1/3 */}
      <aside className="w-full space-y-5 lg:w-72">
        {/* Status */}
        <div>
          <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            Status
          </label>
          <Select value={task.status} onValueChange={handleStatusChange}>
            <SelectTrigger className="h-8 text-xs">
              <SelectValue>
                <span className="flex items-center gap-2">
                  <span className={`h-2 w-2 rounded-full ${statusColors.dot}`} />
                  {TASK_STATUSES.find((s) => s.value === task.status)?.label}
                </span>
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {TASK_STATUSES.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  <span className="flex items-center gap-2">
                    <span className={`h-2 w-2 rounded-full ${STATUS_COLORS[s.value].dot}`} />
                    {s.label}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Priority */}
        <div>
          <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            Priority
          </label>
          <Select value={String(task.priority)} onValueChange={handlePriorityChange}>
            <SelectTrigger className="h-8 text-xs">
              <SelectValue>
                <span className={PRIORITY_MAP[task.priority]?.color}>
                  {PRIORITY_MAP[task.priority]?.shortLabel} {PRIORITY_MAP[task.priority]?.label}
                </span>
              </SelectValue>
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

        {/* Role */}
        <div>
          <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            Role
          </label>
          <p className="text-sm">{task.role || <span className="text-muted-foreground">Unassigned</span>}</p>
        </div>

        {/* Agent */}
        <div>
          <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            Agent
          </label>
          {task.agent ? (
            <div className="flex items-center gap-2">
              <User className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="text-sm">{task.agent}</span>
            </div>
          ) : (
            <Button
              variant="outline"
              size="sm"
              className="h-7 text-xs"
              onClick={handleClaim}
              disabled={claimTask.isPending}
            >
              {claimTask.isPending ? "Claiming..." : "Claim Task"}
            </Button>
          )}
        </div>

        <Separator />

        {/* Dependencies */}
        <div>
          <label className="mb-2 block text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            Dependencies
          </label>
          <DependencyGraph dependsOn={dependsOnItems} blocks={blocksItems} />
        </div>

        <Separator />

        {/* Owns */}
        {task.owns && task.owns.length > 0 && (
          <div>
            <label className="mb-2 block text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Owns
            </label>
            <div className="space-y-1">
              {task.owns.map((path) => (
                <div key={path} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Folder className="h-3 w-3 shrink-0" />
                  <code className="truncate font-mono">{path}</code>
                </div>
              ))}
            </div>
          </div>
        )}

        <Separator />

        {/* Timestamps */}
        <div>
          <label className="mb-2 block text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            Activity
          </label>
          <ActivityTimeline task={task} />
        </div>
      </aside>
    </div>
  );
}
