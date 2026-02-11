import { Kysely, sql } from 'kysely';

export async function up(db: Kysely<any>): Promise<void> {
  await db.schema
    .createTable('rules')
    .addColumn('id', 'uuid', (col) => col.primaryKey().defaultTo(sql`gen_random_uuid()`))
    .addColumn('user_id', 'uuid', (col) => col.notNull().references('users.id').onDelete('cascade'))
    .addColumn('project_id', 'uuid', (col) => col.references('projects.id').onDelete('set null'))
    .addColumn('content', 'text', (col) => col.notNull())
    .addColumn('category', 'varchar(100)')
    .addColumn('severity', 'varchar(20)', (col) => col.defaultTo('info').notNull())
    .addColumn('is_active', 'boolean', (col) => col.defaultTo(true))
    .addColumn('metadata', 'jsonb', (col) => col.defaultTo(sql`'{}'::jsonb`))
    .addColumn('created_at', 'timestamptz', (col) => col.defaultTo(sql`now()`).notNull())
    .addColumn('updated_at', 'timestamptz', (col) => col.defaultTo(sql`now()`).notNull())
    .execute();

  await db.schema.createIndex('idx_rules_user_id').on('rules').column('user_id').execute();
  await db.schema.createIndex('idx_rules_project_id').on('rules').column('project_id').execute();
  await db.schema.createIndex('idx_rules_category').on('rules').column('category').execute();
  await db.schema.createIndex('idx_rules_is_active').on('rules').column('is_active').execute();

  await sql`ALTER TABLE rules ADD CONSTRAINT rules_severity_check CHECK (severity IN ('info', 'warning', 'critical'))`.execute(db);
}

export async function down(db: Kysely<any>): Promise<void> {
  await db.schema.dropTable('rules').ifExists().execute();
}
