import type { AuthResponse, LoginInput, RegisterInput } from "@/lib/types";
import { apiClient } from "./client";

export const authApi = {
  register: (input: RegisterInput) =>
    apiClient.post<AuthResponse>("/api/auth/register", input),

  login: (input: LoginInput) =>
    apiClient.post<AuthResponse>("/api/auth/login", input),

  me: () =>
    apiClient.get<{ id: string; username: string; display_name: string | null; is_agent: boolean; agent_id: string | null }>("/api/auth/me"),

  regenerateToken: () =>
    apiClient.post<{ token: string }>("/api/auth/token/regenerate"),
};
