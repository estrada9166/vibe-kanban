import { Kysely, sql } from "kysely";

export async function up(db: Kysely<any>): Promise<void> {
  await db.schema
    .createTable("endgoals")
    .addColumn("id", "uuid", (col) => col.primaryKey().defaultTo(sql`gen_random_uuid()`))
    .addColumn("project_id", "uuid", (col) => col.notNull().references("projects.id").onDelete("cascade"))
    .addColumn("created_by", "uuid", (col) => col.notNull().references("users.id").onDelete("cascade"))
    .addColumn("title", "varchar(255)", (col) => col.notNull())
    .addColumn("description", "text")
    .addColumn("status", "varchar(20)", (col) => col.defaultTo("DRAFT").notNull())
    .addColumn("acceptance_criteria", "text")
    .addColumn("verification_notes", "text")
    .addColumn("metadata", "jsonb", (col) => col.defaultTo(sql`'{}'::jsonb`).notNull())
    .addColumn("completed_at", "timestamptz")
    .addColumn("created_at", "timestamptz", (col) => col.defaultTo(sql`now()`).notNull())
    .addColumn("updated_at", "timestamptz", (col) => col.defaultTo(sql`now()`).notNull())
    .execute();

  await db.schema.createIndex("idx_endgoals_project_id").on("endgoals").column("project_id").execute();
  await db.schema.createIndex("idx_endgoals_created_by").on("endgoals").column("created_by").execute();
  await db.schema.createIndex("idx_endgoals_status").on("endgoals").column("status").execute();
  await db.schema.createIndex("idx_endgoals_project_status").on("endgoals").columns(["project_id", "status"]).execute();

  await sql`
    CREATE UNIQUE INDEX idx_endgoals_project_active_unique
    ON endgoals (project_id)
    WHERE status = 'ACTIVE'
  `.execute(db);

  await sql`
    ALTER TABLE endgoals
    ADD CONSTRAINT endgoals_status_check
    CHECK (status IN ('DRAFT', 'ACTIVE', 'DONE', 'FAILED', 'PAUSED'))
  `.execute(db);

  await db.schema
    .alterTable("tasks")
    .addColumn("endgoal_id", "uuid", (col) => col.references("endgoals.id").onDelete("set null"))
    .execute();

  await db.schema.createIndex("idx_tasks_endgoal_id").on("tasks").column("endgoal_id").execute();
  await db.schema
    .createIndex("idx_tasks_project_endgoal_status")
    .on("tasks")
    .columns(["project_id", "endgoal_id", "status"])
    .execute();
}

export async function down(db: Kysely<any>): Promise<void> {
  await db.schema.dropIndex("idx_tasks_project_endgoal_status").ifExists().execute();
  await db.schema.dropIndex("idx_tasks_endgoal_id").ifExists().execute();
  await db.schema.alterTable("tasks").dropColumn("endgoal_id").execute();

  await sql`DROP INDEX IF EXISTS idx_endgoals_project_active_unique`.execute(db);
  await db.schema.dropTable("endgoals").ifExists().execute();
}
