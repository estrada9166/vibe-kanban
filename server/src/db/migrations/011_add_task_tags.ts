import { Kysely, sql } from "kysely";

export async function up(db: Kysely<any>): Promise<void> {
  await db.schema
    .alterTable("tasks")
    .addColumn("tags", "jsonb", (col) => col.defaultTo(sql`'[]'::jsonb`).notNull())
    .execute();

  await sql`CREATE INDEX idx_tasks_tags_gin ON tasks USING GIN (tags)`.execute(db);
}

export async function down(db: Kysely<any>): Promise<void> {
  await sql`DROP INDEX IF EXISTS idx_tasks_tags_gin`.execute(db);
  await db.schema
    .alterTable("tasks")
    .dropColumn("tags")
    .execute();
}
