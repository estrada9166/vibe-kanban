import { Kysely, sql } from 'kysely';

export async function up(db: Kysely<any>): Promise<void> {
  await db.schema
    .createTable('tasks')
    .addColumn('id', 'uuid', (col) => col.primaryKey().defaultTo(sql`gen_random_uuid()`))
    .addColumn('project_id', 'uuid', (col) => col.notNull().references('projects.id').onDelete('cascade'))
    .addColumn('title', 'varchar(500)', (col) => col.notNull())
    .addColumn('description', 'text')
    .addColumn('status', 'varchar(20)', (col) => col.defaultTo('BACKLOG').notNull())
    .addColumn('priority', 'integer', (col) => col.defaultTo(3).notNull())
    .addColumn('agent', 'varchar(100)')
    .addColumn('role', 'varchar(100)')
    .addColumn('owns', 'jsonb', (col) => col.defaultTo(sql`'[]'::jsonb`))
    .addColumn('exit_criteria', 'text')
    .addColumn('summary', 'text')
    .addColumn('metadata', 'jsonb', (col) => col.defaultTo(sql`'{}'::jsonb`))
    .addColumn('created_by', 'uuid', (col) => col.notNull().references('users.id').onDelete('cascade'))
    .addColumn('claimed_at', 'timestamptz')
    .addColumn('completed_at', 'timestamptz')
    .addColumn('created_at', 'timestamptz', (col) => col.defaultTo(sql`now()`).notNull())
    .addColumn('updated_at', 'timestamptz', (col) => col.defaultTo(sql`now()`).notNull())
    .execute();

  await db.schema.createIndex('idx_tasks_project_id').on('tasks').column('project_id').execute();
  await db.schema.createIndex('idx_tasks_status').on('tasks').column('status').execute();
  await db.schema.createIndex('idx_tasks_agent').on('tasks').column('agent').execute();
  await db.schema.createIndex('idx_tasks_role').on('tasks').column('role').execute();
  await db.schema.createIndex('idx_tasks_priority').on('tasks').column('priority').execute();
  await db.schema.createIndex('idx_tasks_created_by').on('tasks').column('created_by').execute();
  await db.schema.createIndex('idx_tasks_project_status').on('tasks').columns(['project_id', 'status']).execute();

  await sql`ALTER TABLE tasks ADD CONSTRAINT tasks_status_check CHECK (status IN ('BACKLOG', 'READY', 'IN_PROGRESS', 'REVIEW', 'DONE'))`.execute(db);
  await sql`ALTER TABLE tasks ADD CONSTRAINT tasks_priority_check CHECK (priority >= 1 AND priority <= 5)`.execute(db);
}

export async function down(db: Kysely<any>): Promise<void> {
  await db.schema.dropTable('tasks').ifExists().execute();
}
