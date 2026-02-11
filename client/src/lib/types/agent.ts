export interface Agent {
  id: string;
  name: string;
  display_name: string;
  description: string;
  system_prompt: string;
  capabilities: string[];
  default_role: string | null;
  category: string | null;
  is_public: boolean;
  created_by: string | null;
  usage_count: number;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface CreateAgentInput {
  name: string;
  display_name: string;
  description: string;
  system_prompt: string;
  capabilities?: string[];
  default_role?: string;
  category?: string;
  is_public?: boolean;
}

export interface UpdateAgentInput {
  display_name?: string;
  description?: string;
  system_prompt?: string;
  capabilities?: string[];
  default_role?: string | null;
  category?: string | null;
  is_public?: boolean;
  metadata?: Record<string, unknown>;
}

export interface AgentFilters {
  category?: string;
  is_public?: boolean;
  search?: string;
  page?: number;
  limit?: number;
  sort_by?: "created_at" | "usage_count" | "name";
  sort_order?: "asc" | "desc";
}
