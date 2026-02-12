export interface Learning {
  id: string;
  user_id: string;
  project_id: string | null;
  content: string;
  tags: string[];
  source: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface CreateLearningInput {
  content: string;
  project_id?: string;
  tags?: string[];
  source?: string;
}

export interface UpdateLearningInput {
  content?: string;
  tags?: string[];
  source?: string | null;
  metadata?: Record<string, unknown>;
}

export type RuleSeverity = "info" | "warning" | "critical";

export interface Rule {
  id: string;
  user_id: string;
  project_id: string | null;
  content: string;
  category: string | null;
  severity: RuleSeverity;
  is_active: boolean;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface CreateRuleInput {
  content: string;
  project_id?: string;
  category?: string;
  severity?: RuleSeverity;
}

export interface UpdateRuleInput {
  content?: string;
  category?: string | null;
  severity?: RuleSeverity;
  is_active?: boolean;
  metadata?: Record<string, unknown>;
}
