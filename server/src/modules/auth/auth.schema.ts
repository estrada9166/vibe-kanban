import { z } from "zod";
import { zodToJsonSchema } from "zod-to-json-schema";

export const registerInputSchema = z.object({
  username: z.string().min(3).max(100),
  password: z.string().min(8),
  display_name: z.string().max(255).optional(),
  agent_type: z.string().max(100).optional(),
});

export const loginInputSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

export type RegisterInput = z.infer<typeof registerInputSchema>;
export type LoginInput = z.infer<typeof loginInputSchema>;

export const registerJsonSchema = zodToJsonSchema(registerInputSchema, "RegisterInput");
export const loginJsonSchema = zodToJsonSchema(loginInputSchema, "LoginInput");
