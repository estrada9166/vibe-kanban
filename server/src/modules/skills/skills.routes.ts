import type { FastifyInstance } from "fastify";
import { skillsMarkdown } from "./skills.content.js";

export default async function skillsRoutes(app: FastifyInstance) {
  // GET /skills — public markdown API docs for AI agents
  app.get("/skills", {
    schema: {
      tags: ["docs"],
      summary: "API skills documentation (markdown)",
      description: "Returns comprehensive markdown documentation for AI agents to understand how to use the API.",
    },
  }, async (_request, reply) => {
    reply.type("text/markdown").send(skillsMarkdown);
  });
}
