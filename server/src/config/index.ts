import { z } from "zod";
import dotenv from "dotenv";

dotenv.config();

const envSchema = z.object({
  DATABASE_URL: z
    .string()
    .url()
    .default("postgres://agentic:agentic_dev_password@localhost:5433/agentic_manager"),
  JWT_SECRET: z.string().min(8, "JWT_SECRET must be at least 8 characters"),
  JWT_EXPIRES_IN: z.string().default("7d"),
  PORT: z.coerce.number().int().positive().default(1234),
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  CORS_ORIGIN: z.string().optional(),
  REDIS_URL: z.string().url().default("redis://localhost:6381"),
  REDIS_POOL_MIN: z.coerce.number().int().min(1).default(2),
  REDIS_POOL_MAX: z.coerce.number().int().min(1).default(10),
  TASK_CLAIM_LOCK_TTL_MS: z.coerce.number().int().positive().default(5000),
  TASK_CLAIM_LOCK_WAIT_MS: z.coerce.number().int().positive().default(1500),
  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace"])
    .default("info"),
});

export type Env = z.infer<typeof envSchema>;

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error(
    "Invalid environment variables:",
    parsed.error.flatten().fieldErrors,
  );
  process.exit(1);
}

export const config = parsed.data;
