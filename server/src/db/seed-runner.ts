import { Kysely, PostgresDialect } from "kysely";
import pg from "pg";
import dotenv from "dotenv";

dotenv.config();

const DATABASE_URL = process.env.DATABASE_URL || "postgresql://agentic:agentic_dev_password@localhost:5433/agentic_manager";

async function runSeeds() {
  const isProduction = process.env.NODE_ENV === "production";
  const db = new Kysely({
    dialect: new PostgresDialect({
      pool: new pg.Pool({
        connectionString: DATABASE_URL,
        ...(isProduction && { ssl: { rejectUnauthorized: false } }),
      }),
    }),
  });

  console.log("Running seeds...");

  try {
    // Import and run seed files in order
    const seedFiles = ["001_agents", "002_demo"];

    for (const seedFile of seedFiles) {
      const mod = await import(`./seeds/${seedFile}.js`);
      if (mod.seed) {
        await mod.seed(db);
        console.log(`  ✓ ${seedFile}`);
      }
    }

    console.log("Seeds complete.");
  } catch (error) {
    console.error("Seeding failed:", error);
    await db.destroy();
    process.exit(1);
  }

  await db.destroy();
}

runSeeds();
