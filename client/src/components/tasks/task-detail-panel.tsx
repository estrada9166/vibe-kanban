"use client";

import { useState } from "react";
import { toast } from "sonner";
import { User, Eye, Edit3, Folder, Plus } from "lucide-react";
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
import { useUpdateTask, useClaimTask, useCreateContextNote } from "@/lib/hooks";
import {
  TASK_STATUSES,
  PRIORITIES,
  STATUS_COLORS,
  PRIORITY_MAP,
} from "@/lib/utils/constants";
import type { Task, TaskStatus } from "@/lib/types";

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
  const createContextNote = useCreateContextNote();

  const [editingTitle, setEditingTitle] = useState(false);
  const [title, setTitle] = useState(task.title);
  const [editingDesc, setEditingDesc] = useState(false);
  const [description, setDescription] = useState(task.description ?? "");
  const [editingCriteria, setEditingCriteria] = useState(false);
  const [exitCriteria, setExitCriteria] = useState(task.exit_criteria ?? "");
  const [editingTestSteps, setEditingTestSteps] = useState(false);
  const [testSteps, setTestSteps] = useState(task.test_steps ?? "");
  const [editingTags, setEditingTags] = useState(false);
  const [tagsInput, setTagsInput] = useState((task.tags || []).join(", "));
  const [editingSummary, setEditingSummary] = useState(false);
  const [summary, setSummary] = useState(task.summary ?? "");
  const [previewDesc, setPreviewDesc] = useState(true);
  const [conversationTitle, setConversationTitle] = useState("");
  const [conversationSummary, setConversationSummary] = useState("");

  const statusColors = STATUS_COLORS[task.status];

  const handleFieldSave = (field: string, value: string | null) => {
    updateTask.mutate(
      { taskId: task.id, input: { [field]: value || null } },
      {
        onSuccess: () => toast.success("Task updated"),
        onError: (error) => toast.error(error.message),
      }
    );
  };

  const handleStatusChange = (status: TaskStatus) => {
    updateTask.mutate(
      { taskId: task.id, input: { status } },
      {
        onSuccess: () => toast.success(`Status changed to ${status}`),
        onError: (error) => toast.error(error.message),
      }
    );
  };

  const handlePriorityChange = (priority: string) => {
    updateTask.mutate(
      { taskId: task.id, input: { priority: Number(priority) } },
      {
        onSuccess: () => toast.success("Priority updated"),
        onError: (error) => toast.error(error.message),
      }
    );
  };

  const handleClaim = () => {
    claimTask.mutate(task.id, {
      onSuccess: () => toast.success("Task claimed"),
      onError: (error) => toast.error(error.message),
    });
  };

  const handleTagsSave = () => {
    const parsed = tagsInput
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);

    const current = (task.tags || []).slice().sort().join("|");
    const next = parsed.slice().sort().join("|");
    if (current === next) return;

    updateTask.mutate(
      { taskId: task.id, input: { tags: parsed } },
      {
        onSuccess: () => toast.success("Tags updated"),
        onError: (error) => toast.error(error.message),
      }
    );
  };

  const handleAddConversationSummary = () => {
    if (!conversationTitle.trim() || !conversationSummary.trim()) return;
    createContextNote.mutate(
      {
        project_id: task.project_id,
        task_id: task.id,
        note_type: "CONVERSATION_SUMMARY",
        title: conversationTitle.trim(),
        content: conversationSummary.trim(),
      },
      {
        onSuccess: () => {
          setConversationTitle("");
          setConversationSummary("");
          toast.success("Conversation summary linked");
        },
        onError: (error) => toast.error(error.message),
      }
    );
  };

  const dependsOnItems = task.blocked_by
    ? [
        ...task.blocked_by.map((dep) => ({ ...dep, status: dep.status as TaskStatus })),
        ...(task.depends_on ?? [])
          .filter((id) => !task.blocked_by?.some((blocked) => blocked.id === id))
          .map((id) => ({ id, title: `${id.slice(0, 8)}...`, status: "DONE" as TaskStatus })),
      ]
    : [];
  const blocksItems = task.blocks?.map((item) => ({ ...item, status: item.status as TaskStatus })) ?? [];

  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      <div className="flex-1 space-y-6 lg:max-w-[66%]">
        {editingTitle ? (
          <Input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            onBlur={() => {
              setEditingTitle(false);
              if (title !== task.title) handleFieldSave("title", title);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                setEditingTitle(false);
                if (title !== task.title) handleFieldSave("title", title);
              }
              if (event.key === "Escape") {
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
              onChange={(event) => setDescription(event.target.value)}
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

        <section>
          <h2 className="mb-2 text-sm font-medium text-muted-foreground">Exit Criteria</h2>
          {editingCriteria ? (
            <Textarea
              value={exitCriteria}
              onChange={(event) => setExitCriteria(event.target.value)}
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

        <section>
          <h2 className="mb-2 text-sm font-medium text-muted-foreground">Test Steps</h2>
          {editingTestSteps ? (
            <Textarea
              value={testSteps}
              onChange={(event) => setTestSteps(event.target.value)}
              onBlur={() => {
                setEditingTestSteps(false);
                if (testSteps !== (task.test_steps ?? "")) {
                  handleFieldSave("test_steps", testSteps);
                }
              }}
              placeholder="How should this ticket be tested?"
              className="min-h-[80px] text-sm"
              autoFocus
            />
          ) : (
            <p
              className={`cursor-pointer rounded-md border p-3 text-sm ${
                testSteps
                  ? "border-border bg-muted/30"
                  : "border-dashed border-border text-muted-foreground hover:border-primary/30"
              }`}
              onClick={() => setEditingTestSteps(true)}
            >
              {testSteps || "Click to add test steps..."}
            </p>
          )}
        </section>

        <section>
          <h2 className="mb-2 text-sm font-medium text-muted-foreground">Tags</h2>
          {editingTags ? (
            <Input
              value={tagsInput}
              onChange={(event) => setTagsInput(event.target.value)}
              onBlur={() => {
                setEditingTags(false);
                handleTagsSave();
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  setEditingTags(false);
                  handleTagsSave();
                }
                if (event.key === "Escape") {
                  setTagsInput((task.tags || []).join(", "));
                  setEditingTags(false);
                }
              }}
              placeholder="code:src/modules/tasks, env:api, domain:billing"
              autoFocus
            />
          ) : (
            <div
              className="cursor-pointer rounded-md border border-dashed border-border p-3 hover:border-primary/30"
              onClick={() => setEditingTags(true)}
            >
              {task.tags && task.tags.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {task.tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex rounded-md border border-border bg-muted/40 px-2 py-0.5 text-xs text-muted-foreground"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Click to add tags...</p>
              )}
            </div>
          )}
        </section>

        <section>
          <h2 className="mb-2 text-sm font-medium text-muted-foreground">Summary</h2>
          {editingSummary ? (
            <Textarea
              value={summary}
              onChange={(event) => setSummary(event.target.value)}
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

        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-muted-foreground">Conversation Summaries</h2>
          </div>

          {task.conversation_summaries && task.conversation_summaries.length > 0 ? (
            <div className="space-y-2">
              {task.conversation_summaries.map((item) => (
                <div key={item.id} className="rounded-md border border-border bg-muted/20 p-3">
                  <p className="text-xs font-medium">{item.title}</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    {new Date(item.created_at).toLocaleString()}
                  </p>
                  <MarkdownRenderer content={item.content} className="mt-2 text-sm" />
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No conversation summaries linked yet.</p>
          )}

          <div className="rounded-md border border-dashed border-border p-3">
            <div className="mb-2 flex items-center gap-2">
              <Plus className="h-3.5 w-3.5 text-muted-foreground" />
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Link a new summary</p>
            </div>
            <div className="space-y-2">
              <Input
                value={conversationTitle}
                onChange={(event) => setConversationTitle(event.target.value)}
                placeholder="Summary title"
              />
              <Textarea
                value={conversationSummary}
                onChange={(event) => setConversationSummary(event.target.value)}
                placeholder="What happened in the conversation and what decisions were made?"
                className="min-h-[100px]"
              />
              <Button
                size="sm"
                onClick={handleAddConversationSummary}
                disabled={!conversationTitle.trim() || !conversationSummary.trim() || createContextNote.isPending}
              >
                {createContextNote.isPending ? "Linking..." : "Link Conversation Summary"}
              </Button>
            </div>
          </div>
        </section>
      </div>

      <aside className="w-full space-y-5 lg:w-72">
        <div>
          <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            Status
          </label>
          <Select value={task.status} onValueChange={handleStatusChange}>
            <SelectTrigger className="h-8 text-xs">
              <SelectValue>
                <span className="flex items-center gap-2">
                  <span className={`h-2 w-2 rounded-full ${statusColors.dot}`} />
                  {TASK_STATUSES.find((status) => status.value === task.status)?.label}
                </span>
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {TASK_STATUSES.map((status) => (
                <SelectItem key={status.value} value={status.value}>
                  <span className="flex items-center gap-2">
                    <span className={`h-2 w-2 rounded-full ${STATUS_COLORS[status.value].dot}`} />
                    {status.label}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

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
              {PRIORITIES.map((priority) => (
                <SelectItem key={priority.value} value={String(priority.value)}>
                  <span className={priority.color}>
                    {priority.shortLabel} {priority.label}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            Role
          </label>
          <p className="text-sm">{task.role || <span className="text-muted-foreground">Unassigned</span>}</p>
        </div>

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

        <div>
          <label className="mb-2 block text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            Dependencies
          </label>
          <DependencyGraph dependsOn={dependsOnItems} blocks={blocksItems} />
        </div>

        <Separator />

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
