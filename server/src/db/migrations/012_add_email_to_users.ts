import { Kysely, sql } from 'kysely';

export async function up(db: Kysely<any>): Promise<void> {
  await db.schema
    .alterTable('users')
    .addColumn('email', 'varchar(255)')
    .execute();

  await db.schema
    .alterTable('users')
    .addColumn('email_verified', 'boolean', (col) => col.defaultTo(false).notNull())
    .execute();

  await db.schema
    .alterTable('users')
    .addColumn('email_verification_token', 'varchar(255)')
    .execute();

  await db.schema
    .alterTable('users')
    .addColumn('email_verification_sent_at', 'timestamptz')
    .execute();

  // Unique index on email (partial — only non-null values)
  await sql`CREATE UNIQUE INDEX idx_users_email ON users (email) WHERE email IS NOT NULL`.execute(db);
}

export async function down(db: Kysely<any>): Promise<void> {
  await sql`DROP INDEX IF EXISTS idx_users_email`.execute(db);

  await db.schema.alterTable('users').dropColumn('email_verification_sent_at').execute();
  await db.schema.alterTable('users').dropColumn('email_verification_token').execute();
  await db.schema.alterTable('users').dropColumn('email_verified').execute();
  await db.schema.alterTable('users').dropColumn('email').execute();
}
