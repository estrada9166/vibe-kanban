import { type Kysely, sql } from "kysely";

export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable("agent_tokens")
    .addColumn("id", "uuid", (col) =>
      col.primaryKey().defaultTo(sql`gen_random_uuid()`)
    )
    .addColumn("agent_id", "uuid", (col) =>
      col.notNull().references("agents.id").onDelete("cascade")
    )
    .addColumn("parent_user_id", "uuid", (col) =>
      col.notNull().references("users.id").onDelete("cascade")
    )
    .addColumn("project_id", "uuid", (col) =>
      col.notNull().references("projects.id").onDelete("cascade")
    )
    .addColumn("agent_identity", "varchar(100)", (col) => col.notNull())
    .addColumn("permissions", "jsonb", (col) =>
      col.notNull().defaultTo(sql`'[]'::jsonb`)
    )
    .addColumn("token_hash", "varchar(128)", (col) => col.notNull())
    .addColumn("expires_at", "timestamptz", (col) => col.notNull())
    .addColumn("revoked_at", "timestamptz")
    .addColumn("last_used_at", "timestamptz")
    .addColumn("created_at", "timestamptz", (col) =>
      col.notNull().defaultTo(sql`now()`)
    )
    .execute();

  // Index for looking up tokens by agent
  await db.schema
    .createIndex("idx_agent_tokens_agent_id")
    .on("agent_tokens")
    .column("agent_id")
    .execute();

  // Index for looking up tokens by parent user
  await db.schema
    .createIndex("idx_agent_tokens_parent_user_id")
    .on("agent_tokens")
    .column("parent_user_id")
    .execute();

  // Index for looking up active tokens by hash (for auth middleware)
  await db.schema
    .createIndex("idx_agent_tokens_token_hash")
    .on("agent_tokens")
    .column("token_hash")
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable("agent_tokens").execute();
}
