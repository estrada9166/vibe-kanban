import { Kysely, sql } from 'kysely';

export async function up(db: Kysely<any>): Promise<void> {
  await db.schema
    .createTable('task_dependencies')
    .addColumn('id', 'uuid', (col) => col.primaryKey().defaultTo(sql`gen_random_uuid()`))
    .addColumn('task_id', 'uuid', (col) => col.notNull().references('tasks.id').onDelete('cascade'))
    .addColumn('depends_on_id', 'uuid', (col) => col.notNull().references('tasks.id').onDelete('cascade'))
    .addColumn('created_at', 'timestamptz', (col) => col.defaultTo(sql`now()`))
    .addUniqueConstraint('task_dependencies_task_id_depends_on_id_unique', ['task_id', 'depends_on_id'])
    .execute();

  await db.schema.createIndex('idx_task_deps_task_id').on('task_dependencies').column('task_id').execute();
  await db.schema.createIndex('idx_task_deps_depends_on_id').on('task_dependencies').column('depends_on_id').execute();

  await sql`ALTER TABLE task_dependencies ADD CONSTRAINT task_dependencies_no_self_ref CHECK (task_id != depends_on_id)`.execute(db);
}

export async function down(db: Kysely<any>): Promise<void> {
  await db.schema.dropTable('task_dependencies').ifExists().execute();
}
