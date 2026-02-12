import type { Kysely } from "kysely";
import type { Database } from "../db/types.js";

export interface DefaultRuleTemplate {
  content: string;
  category: string;
  severity: "info" | "warning" | "critical";
}

export const DEFAULT_PROJECT_RULES: DefaultRuleTemplate[] = [
  {
    content: "Always claim work before editing and keep one active task per agent identity when possible.",
    category: "workflow",
    severity: "critical",
  },
  {
    content: "Before starting implementation, read active rules, project context notes, and recent conversation summaries.",
    category: "agent-runtime",
    severity: "warning",
  },
  {
    content: "Every DONE task must include a concise summary and, when relevant, a linked conversation summary note.",
    category: "quality",
    severity: "warning",
  },
  {
    content: "Use token-efficient API responses for automation (`view=agent&format=matrix`) unless full payloads are required.",
    category: "api",
    severity: "info",
  },
];

export async function seedDefaultRules(
  db: Kysely<Database>,
  userId: string,
  projectId: string
): Promise<void> {
  const existing = await db
    .selectFrom("rules")
    .select(db.fn.countAll().as("count"))
    .where("user_id", "=", userId)
    .where("project_id", "=", projectId)
    .executeTakeFirst();

  if (Number(existing?.count ?? 0) > 0) {
    return;
  }

  await db
    .insertInto("rules")
    .values(
      DEFAULT_PROJECT_RULES.map((rule) => ({
        user_id: userId,
        project_id: projectId,
        content: rule.content,
        category: rule.category,
        severity: rule.severity,
      }))
    )
    .execute();
}
