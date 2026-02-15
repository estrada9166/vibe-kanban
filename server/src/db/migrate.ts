import { promises as fs } from "fs";
import path from "path";
import { Kysely, Migrator, FileMigrationProvider, PostgresDialect } from "kysely";
import pg from "pg";
import dotenv from "dotenv";

dotenv.config();

const DATABASE_URL = process.env.DATABASE_URL || "postgresql://agentic:agentic_dev_password@localhost:5433/agentic_manager";

async function runMigrations() {
  const isProduction = process.env.NODE_ENV === "production";
  const db = new Kysely({
    dialect: new PostgresDialect({
      pool: new pg.Pool({
        connectionString: DATABASE_URL,
        ...(isProduction && { ssl: { rejectUnauthorized: false } }),
      }),
    }),
  });

  const migrator = new Migrator({
    db,
    provider: new FileMigrationProvider({
      fs,
      path,
      migrationFolder: path.join(import.meta.dirname || __dirname, "migrations"),
    }),
  });

  console.log("Running migrations...");
  const { error, results } = await migrator.migrateToLatest();

  results?.forEach((it) => {
    if (it.status === "Success") {
      console.log(`  ✓ ${it.migrationName}`);
    } else if (it.status === "Error") {
      console.error(`  ✗ ${it.migrationName}`);
    }
  });

  if (error) {
    console.error("Migration failed:", error);
    await db.destroy();
    process.exit(1);
  }

  console.log("Migrations complete.");
  await db.destroy();
}

runMigrations();
