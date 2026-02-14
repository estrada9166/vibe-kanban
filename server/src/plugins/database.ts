import fp from "fastify-plugin";
import { Kysely, PostgresDialect, sql } from "kysely";
import pg from "pg";
import { config } from "../config/index.js";
import type { Database } from "../db/types.js";

declare module "fastify" {
  interface FastifyInstance {
    db: Kysely<Database>;
  }
}

export default fp(
  async (fastify) => {
    const db = new Kysely<Database>({
      dialect: new PostgresDialect({
        pool: new pg.Pool({
          connectionString: config.DATABASE_URL,
          min: 2,
          max: config.NODE_ENV === "production" ? 20 : 10,
          ...(config.NODE_ENV === "production" && {
            ssl: { rejectUnauthorized: false },
          }),
        }),
      }),
    });

    // Health check — verify connectivity
    try {
      await sql`SELECT 1`.execute(db);
      fastify.log.info("Database connected");
    } catch (err) {
      fastify.log.error(err, "Database connection failed");
      throw err;
    }

    fastify.decorate("db", db);

    // Graceful shutdown — drain the pool
    fastify.addHook("onClose", async () => {
      fastify.log.info("Draining database pool");
      await db.destroy();
    });
  },
  { name: "database" }
);
