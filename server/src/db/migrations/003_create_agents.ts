import { Kysely, sql } from 'kysely';

export async function up(db: Kysely<any>): Promise<void> {
  await db.schema
    .createTable('agents')
    .addColumn('id', 'uuid', (col) => col.primaryKey().defaultTo(sql`gen_random_uuid()`))
    .addColumn('name', 'varchar(100)', (col) => col.unique().notNull())
    .addColumn('display_name', 'varchar(255)', (col) => col.notNull())
    .addColumn('description', 'text', (col) => col.notNull())
    .addColumn('system_prompt', 'text', (col) => col.notNull())
    .addColumn('capabilities', 'jsonb', (col) => col.defaultTo(sql`'[]'::jsonb`))
    .addColumn('default_role', 'varchar(100)')
    .addColumn('category', 'varchar(100)')
    .addColumn('is_public', 'boolean', (col) => col.defaultTo(false))
    .addColumn('created_by', 'uuid', (col) => col.references('users.id').onDelete('set null'))
    .addColumn('usage_count', 'integer', (col) => col.defaultTo(0))
    .addColumn('metadata', 'jsonb', (col) => col.defaultTo(sql`'{}'::jsonb`))
    .addColumn('created_at', 'timestamptz', (col) => col.defaultTo(sql`now()`).notNull())
    .addColumn('updated_at', 'timestamptz', (col) => col.defaultTo(sql`now()`).notNull())
    .execute();

  await db.schema.createIndex('idx_agents_name').on('agents').column('name').execute();
  await db.schema.createIndex('idx_agents_category').on('agents').column('category').execute();
  await db.schema.createIndex('idx_agents_is_public').on('agents').column('is_public').execute();
  await db.schema.createIndex('idx_agents_created_by').on('agents').column('created_by').execute();

  // Add foreign key from users.agent_id to agents.id
  await db.schema
    .alterTable('users')
    .addForeignKeyConstraint('users_agent_id_foreign', ['agent_id'], 'agents', ['id'])
    .onDelete('set null')
    .execute();
}

export async function down(db: Kysely<any>): Promise<void> {
  await db.schema.alterTable('users').dropConstraint('users_agent_id_foreign').execute();
  await db.schema.dropTable('agents').ifExists().execute();
}
