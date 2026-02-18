import { Kysely } from "kysely";

export async function up(db: Kysely<any>): Promise<void> {
  await db.schema
    .alterTable("projects")
    .addColumn("business_context", "text")
    .execute();

  await db.schema
    .alterTable("projects")
    .addColumn("llm_business_context", "text")
    .execute();
}

export async function down(db: Kysely<any>): Promise<void> {
  await db.schema.alterTable("projects").dropColumn("llm_business_context").execute();
  await db.schema.alterTable("projects").dropColumn("business_context").execute();
}
