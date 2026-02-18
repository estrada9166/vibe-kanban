import type { Generated, ColumnType } from 'kysely';

export interface UsersTable {
  id: Generated<string>;
  username: string;
  password_hash: string;
  display_name: string | null;
  is_agent: Generated<boolean>;
  agent_id: string | null;
  is_active: Generated<boolean>;
  token_version: Generated<number>;
  email: string | null;
  email_verified: Generated<boolean>;
  email_verification_token: string | null;
  email_verification_sent_at: Date | null;
  metadata: Generated<Record<string, unknown>>;
  created_at: Generated<Date>;
  updated_at: Generated<Date>;
}

export interface ProjectsTable {
  id: Generated<string>;
  name: string;
  slug: string;
  description: string | null;
  business_context: string | null;
  llm_business_context: string | null;
  owner_id: string;
  is_active: Generated<boolean>;
  metadata: Generated<Record<string, unknown>>;
  created_at: Generated<Date>;
  updated_at: Generated<Date>;
}

export interface AgentsTable {
  id: Generated<string>;
  name: string;
  display_name: string;
  description: string;
  system_prompt: string;
  capabilities: Generated<string[]>;
  default_role: string | null;
  category: string | null;
  is_public: Generated<boolean>;
  created_by: string | null;
  usage_count: Generated<number>;
  metadata: Generated<Record<string, unknown>>;
  created_at: Generated<Date>;
  updated_at: Generated<Date>;
}

export interface TasksTable {
  id: Generated<string>;
  project_id: string;
  endgoal_id: string | null;
  title: string;
  description: string | null;
  status: Generated<string>;
  priority: Generated<number>;
  agent: string | null;
  role: string | null;
  tags: Generated<string[]>;
  owns: Generated<string[]>;
  exit_criteria: string | null;
  test_steps: string | null;
  summary: string | null;
  metadata: Generated<Record<string, unknown>>;
  created_by: string;
  claimed_at: Date | null;
  completed_at: Date | null;
  created_at: Generated<Date>;
  updated_at: Generated<Date>;
}

export interface TaskDependenciesTable {
  id: Generated<string>;
  task_id: string;
  depends_on_id: string;
  created_at: Generated<Date>;
}

export interface EndgoalsTable {
  id: Generated<string>;
  project_id: string;
  created_by: string;
  title: string;
  description: string | null;
  status: Generated<string>;
  acceptance_criteria: string | null;
  verification_notes: string | null;
  metadata: Generated<Record<string, unknown>>;
  completed_at: Date | null;
  created_at: Generated<Date>;
  updated_at: Generated<Date>;
}

export interface LearningsTable {
  id: Generated<string>;
  user_id: string;
  project_id: string | null;
  content: string;
  tags: Generated<string[]>;
  source: string | null;
  search_vector: Generated<string | null>;
  metadata: Generated<Record<string, unknown>>;
  created_at: Generated<Date>;
  updated_at: Generated<Date>;
}

export interface RulesTable {
  id: Generated<string>;
  user_id: string;
  project_id: string | null;
  content: string;
  category: string | null;
  severity: Generated<string>;
  is_active: Generated<boolean>;
  metadata: Generated<Record<string, unknown>>;
  created_at: Generated<Date>;
  updated_at: Generated<Date>;
}

export interface ContextNotesTable {
  id: Generated<string>;
  user_id: string;
  project_id: string | null;
  task_id: string | null;
  title: string;
  note_type: string;
  content: string;
  tags: Generated<string[]>;
  search_vector: Generated<string | null>;
  metadata: Generated<Record<string, unknown>>;
  created_at: Generated<Date>;
  updated_at: Generated<Date>;
}

export interface AgentTokensTable {
  id: Generated<string>;
  agent_id: string;
  parent_user_id: string;
  project_id: string;
  agent_identity: string;
  permissions: string[];
  token_hash: string;
  expires_at: Date;
  revoked_at: Date | null;
  last_used_at: Date | null;
  created_at: Generated<Date>;
}

export interface PasswordResetTokensTable {
  id: Generated<string>;
  user_id: string;
  token_hash: string;
  expires_at: Date;
  used_at: Date | null;
  created_at: Generated<Date>;
}

export interface Database {
  users: UsersTable;
  projects: ProjectsTable;
  agents: AgentsTable;
  endgoals: EndgoalsTable;
  tasks: TasksTable;
  task_dependencies: TaskDependenciesTable;
  learnings: LearningsTable;
  rules: RulesTable;
  context_notes: ContextNotesTable;
  agent_tokens: AgentTokensTable;
  password_reset_tokens: PasswordResetTokensTable;
}
