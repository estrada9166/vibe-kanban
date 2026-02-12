"use client";

import Link from "next/link";
import { Trash2, Link2 } from "lucide-react";
import type { ContextNote } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MarkdownRenderer } from "@/components/shared/markdown-renderer";

interface ContextNoteListProps {
  notes: ContextNote[];
  onDelete: (id: string) => void;
}

const NOTE_TYPE_LABEL: Record<string, string> = {
  CONTEXT: "Context",
  BUSINESS_LOGIC: "Business Logic",
  IMPLEMENTATION: "Implementation",
  DECISION: "Decision",
  CONVERSATION_SUMMARY: "Conversation Summary",
};

export function ContextNoteList({ notes, onDelete }: ContextNoteListProps) {
  if (notes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border py-16 text-center">
        <p className="text-sm text-muted-foreground">No context notes found.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {notes.map((note) => (
        <article key={note.id} className="rounded-lg border border-border bg-card p-4">
          <div className="mb-2 flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-semibold">{note.title}</h3>
                <Badge variant="secondary" className="text-[10px]">
                  {NOTE_TYPE_LABEL[note.note_type] ?? note.note_type}
                </Badge>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                <span>{new Date(note.created_at).toLocaleString()}</span>
                {note.task_id && (
                  <Link href={`/tasks/${note.task_id}`} className="inline-flex items-center gap-1 hover:text-foreground">
                    <Link2 className="h-3 w-3" />
                    Linked task
                  </Link>
                )}
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 px-2 text-muted-foreground hover:text-destructive"
              onClick={() => onDelete(note.id)}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>

          {note.tags.length > 0 && (
            <div className="mb-3 flex flex-wrap gap-1">
              {note.tags.map((tag) => (
                <Badge key={tag} variant="outline" className="text-[10px]">
                  {tag}
                </Badge>
              ))}
            </div>
          )}

          <MarkdownRenderer content={note.content} className="text-sm leading-relaxed" />
        </article>
      ))}
    </div>
  );
}
