import { z } from "zod";
import { zodToJsonSchema } from "zod-to-json-schema";

const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3)
  .max(32)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Username must be a lowercase slug (e.g. backend-agent-1)");

const passwordSchema = z
  .string()
  .min(12, "Password must be at least 12 characters")
  .max(128, "Password must be at most 128 characters")
  .refine((value) => /[a-z]/.test(value), "Password must include a lowercase letter")
  .refine((value) => /[A-Z]/.test(value), "Password must include an uppercase letter")
  .refine((value) => /\d/.test(value), "Password must include a number")
  .refine((value) => /[^A-Za-z0-9]/.test(value), "Password must include a symbol");

export const registerInputSchema = z.object({
  username: usernameSchema,
  password: passwordSchema,
  display_name: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .regex(/^[A-Za-z0-9 _.-]+$/, "Display name can only contain letters, numbers, spaces, _, ., -")
    .optional(),
  agent_type: z
    .string()
    .trim()
    .toLowerCase()
    .max(100)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "agent_type must be a lowercase slug")
    .optional(),
  email: z.string().email("Invalid email format").optional(),
});

export const loginInputSchema = z.object({
  username: z.string().trim().toLowerCase().min(1),
  password: z.string().min(1),
});

export const verifyEmailInputSchema = z.object({
  token: z.string().min(1),
});

export const forgotPasswordInputSchema = z.object({
  email: z.string().email("Invalid email format"),
});

export const resetPasswordInputSchema = z.object({
  token: z.string().min(1),
  new_password: passwordSchema,
});

export const changePasswordInputSchema = z.object({
  current_password: z.string().min(1),
  new_password: passwordSchema,
});

export type RegisterInput = z.infer<typeof registerInputSchema>;
export type LoginInput = z.infer<typeof loginInputSchema>;
export type VerifyEmailInput = z.infer<typeof verifyEmailInputSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordInputSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordInputSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordInputSchema>;

export const registerJsonSchema = zodToJsonSchema(registerInputSchema, "RegisterInput");
export const loginJsonSchema = zodToJsonSchema(loginInputSchema, "LoginInput");
export const verifyEmailJsonSchema = zodToJsonSchema(verifyEmailInputSchema, "VerifyEmailInput");
export const forgotPasswordJsonSchema = zodToJsonSchema(forgotPasswordInputSchema, "ForgotPasswordInput");
export const resetPasswordJsonSchema = zodToJsonSchema(resetPasswordInputSchema, "ResetPasswordInput");
export const changePasswordJsonSchema = zodToJsonSchema(changePasswordInputSchema, "ChangePasswordInput");
