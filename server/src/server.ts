import { buildApp } from "./app.js";
import { config } from "./config/index.js";

async function start() {
  const app = await buildApp();

  // Catch errors that escape Fastify's error handler (e.g. double-reply crashes)
  process.on("uncaughtException", (err) => {
    app.log.error(err, "uncaughtException — keeping process alive");
  });

  process.on("unhandledRejection", (reason) => {
    app.log.error(reason, "unhandledRejection — keeping process alive");
  });

  try {
    await app.listen({ port: config.PORT, host: "0.0.0.0" });
    app.log.info(`Server running on http://localhost:${config.PORT}`);
    app.log.info(`Swagger docs at http://localhost:${config.PORT}/docs`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

start();
