import type { AuthResponse, LoginInput, RegisterInput } from "@/lib/types";
import { apiClient } from "./client";

export const authApi = {
  register: (input: RegisterInput) =>
    apiClient.post<AuthResponse>("/api/auth/register", input),

  login: (input: LoginInput) =>
    apiClient.post<AuthResponse>("/api/auth/login", input),
};
