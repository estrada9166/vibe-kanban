import { Kysely, sql } from "kysely";

export async function up(db: Kysely<any>): Promise<void> {
  await db.schema
    .createTable("context_notes")
    .addColumn("id", "uuid", (col) => col.primaryKey().defaultTo(sql`gen_random_uuid()`))
    .addColumn("user_id", "uuid", (col) => col.notNull().references("users.id").onDelete("cascade"))
    .addColumn("project_id", "uuid", (col) => col.references("projects.id").onDelete("set null"))
    .addColumn("task_id", "uuid", (col) => col.references("tasks.id").onDelete("set null"))
    .addColumn("title", "varchar(255)", (col) => col.notNull())
    .addColumn("note_type", "varchar(40)", (col) => col.defaultTo("CONTEXT").notNull())
    .addColumn("content", "text", (col) => col.notNull())
    .addColumn("tags", "jsonb", (col) => col.defaultTo(sql`'[]'::jsonb`))
    .addColumn("metadata", "jsonb", (col) => col.defaultTo(sql`'{}'::jsonb`))
    .addColumn("created_at", "timestamptz", (col) => col.defaultTo(sql`now()`).notNull())
    .addColumn("updated_at", "timestamptz", (col) => col.defaultTo(sql`now()`).notNull())
    .execute();

  await db.schema.createIndex("idx_context_notes_user_id").on("context_notes").column("user_id").execute();
  await db.schema.createIndex("idx_context_notes_project_id").on("context_notes").column("project_id").execute();
  await db.schema.createIndex("idx_context_notes_task_id").on("context_notes").column("task_id").execute();
  await db.schema.createIndex("idx_context_notes_note_type").on("context_notes").column("note_type").execute();
  await db.schema.createIndex("idx_context_notes_created_at").on("context_notes").column("created_at").execute();
  await sql`CREATE INDEX context_notes_tags_gin ON context_notes USING GIN (tags)`.execute(db);

  await sql`
    ALTER TABLE context_notes
    ADD CONSTRAINT context_notes_note_type_check
    CHECK (note_type IN ('CONTEXT', 'BUSINESS_LOGIC', 'IMPLEMENTATION', 'DECISION', 'CONVERSATION_SUMMARY'))
  `.execute(db);
}

export async function down(db: Kysely<any>): Promise<void> {
  await db.schema.dropTable("context_notes").ifExists().execute();
}
