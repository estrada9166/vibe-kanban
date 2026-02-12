"use client";

import { useState } from "react";
import type { ContextNoteType, Task } from "@/lib/types";
import { useCreateContextNote } from "@/lib/hooks";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

const NOTE_TYPES: { value: ContextNoteType; label: string }[] = [
  { value: "CONTEXT", label: "General Context" },
  { value: "BUSINESS_LOGIC", label: "Business Logic" },
  { value: "IMPLEMENTATION", label: "Implementation Detail" },
  { value: "DECISION", label: "Decision" },
  { value: "CONVERSATION_SUMMARY", label: "Conversation Summary" },
];

interface ContextNoteFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  tasks?: Task[];
  defaultNoteType?: ContextNoteType;
}

export function ContextNoteForm({
  open,
  onOpenChange,
  projectId,
  tasks = [],
  defaultNoteType = "CONTEXT",
}: ContextNoteFormProps) {
  const createNote = useCreateContextNote();

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [noteType, setNoteType] = useState<ContextNoteType>(defaultNoteType);
  const [taskId, setTaskId] = useState<string>("none");
  const [tags, setTags] = useState("");

  const reset = () => {
    setTitle("");
    setContent("");
    setNoteType(defaultNoteType);
    setTaskId("none");
    setTags("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedTags = tags
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);

    createNote.mutate(
      {
        project_id: projectId,
        task_id: taskId === "none" ? undefined : taskId,
        title,
        content,
        note_type: noteType,
        tags: parsedTags,
      },
      {
        onSuccess: () => {
          toast.success("Context note saved");
          reset();
          onOpenChange(false);
        },
        onError: (error) => {
          toast.error(error.message);
        },
      }
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add Context Note</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium">Title</label>
            <Input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Short title for the note"
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium">Type</label>
              <Select value={noteType} onValueChange={(value) => setNoteType(value as ContextNoteType)}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {NOTE_TYPES.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium">Linked Task</label>
              <Select value={taskId} onValueChange={setTaskId}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No task link</SelectItem>
                  {tasks.map((task) => (
                    <SelectItem key={task.id} value={task.id}>
                      {task.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium">Tags</label>
            <Input
              value={tags}
              onChange={(event) => setTags(event.target.value)}
              placeholder="Comma separated tags (e.g. auth, release, backend)"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium">Content</label>
            <Textarea
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder="Write the persistent context details..."
              className="min-h-[180px]"
              required
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!title.trim() || !content.trim() || createNote.isPending}>
              {createNote.isPending ? "Saving..." : "Save Note"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
