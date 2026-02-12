export type ContextNoteType =
  | "CONTEXT"
  | "BUSINESS_LOGIC"
  | "IMPLEMENTATION"
  | "DECISION"
  | "CONVERSATION_SUMMARY";

export interface ContextNote {
  id: string;
  user_id: string;
  project_id: string | null;
  task_id: string | null;
  title: string;
  note_type: ContextNoteType;
  content: string;
  tags: string[];
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface CreateContextNoteInput {
  title: string;
  content: string;
  note_type?: ContextNoteType;
  project_id?: string;
  task_id?: string;
  tags?: string[];
  metadata?: Record<string, unknown>;
}

export interface UpdateContextNoteInput {
  title?: string;
  content?: string;
  note_type?: ContextNoteType;
  project_id?: string | null;
  task_id?: string | null;
  tags?: string[];
  metadata?: Record<string, unknown>;
}

export interface ContextNoteFilters {
  project_id?: string;
  task_id?: string;
  note_type?: ContextNoteType;
  tag?: string | string[];
  search?: string;
  page?: number;
  per_page?: number;
  format?: "objects" | "matrix";
}
