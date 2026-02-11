import { Kysely, sql } from 'kysely';

export async function up(db: Kysely<any>): Promise<void> {
  await db.schema
    .createTable('learnings')
    .addColumn('id', 'uuid', (col) => col.primaryKey().defaultTo(sql`gen_random_uuid()`))
    .addColumn('user_id', 'uuid', (col) => col.notNull().references('users.id').onDelete('cascade'))
    .addColumn('project_id', 'uuid', (col) => col.references('projects.id').onDelete('set null'))
    .addColumn('content', 'text', (col) => col.notNull())
    .addColumn('tags', 'jsonb', (col) => col.defaultTo(sql`'[]'::jsonb`))
    .addColumn('source', 'varchar(255)')
    .addColumn('metadata', 'jsonb', (col) => col.defaultTo(sql`'{}'::jsonb`))
    .addColumn('created_at', 'timestamptz', (col) => col.defaultTo(sql`now()`).notNull())
    .addColumn('updated_at', 'timestamptz', (col) => col.defaultTo(sql`now()`).notNull())
    .execute();

  await db.schema.createIndex('idx_learnings_user_id').on('learnings').column('user_id').execute();
  await db.schema.createIndex('idx_learnings_project_id').on('learnings').column('project_id').execute();
  await db.schema.createIndex('idx_learnings_created_at').on('learnings').column('created_at').execute();

  // GIN index on tags for efficient JSONB array queries
  await sql`CREATE INDEX learnings_tags_gin ON learnings USING GIN (tags)`.execute(db);
}

export async function down(db: Kysely<any>): Promise<void> {
  await db.schema.dropTable('learnings').ifExists().execute();
}
