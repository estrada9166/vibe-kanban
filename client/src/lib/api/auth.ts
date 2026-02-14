import type { AuthResponse, LoginInput, RegisterInput, ForgotPasswordInput, ResetPasswordInput, ChangePasswordInput } from "@/lib/types";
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

  forgotPassword: (input: ForgotPasswordInput) =>
    apiClient.post<{ message: string }>("/api/auth/forgot-password", input),

  resetPassword: (input: ResetPasswordInput) =>
    apiClient.post<{ message: string }>("/api/auth/reset-password", input),

  changePassword: (input: ChangePasswordInput) =>
    apiClient.post<{ message: string }>("/api/auth/change-password", input),
};
