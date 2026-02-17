import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import type { FastifyInstance } from "fastify";
import { skillsMarkdown } from "./skills.content.js";

// Resolve the skills directory relative to the project root
const __dirname = dirname(fileURLToPath(import.meta.url));
const SKILLS_DIR = join(__dirname, "..", "..", "..", "..", "skills", "agentic-manager");

function readSkillFile(relativePath: string): string | null {
  try {
    return readFileSync(join(SKILLS_DIR, relativePath), "utf-8");
  } catch {
    return null;
  }
}

export default async function skillsRoutes(app: FastifyInstance) {
  // GET /skills — public markdown API docs for AI agents
  app.get("/skills", {
    schema: {
      tags: ["docs"],
      summary: "API skills documentation (markdown)",
      description: "Returns comprehensive markdown documentation for AI agents to understand how to use the API.",
    },
  }, async (_request, reply) => {
    return reply.type("text/markdown").send(skillsMarkdown);
  });

  // GET /skills/claude-code — returns skill files as a JSON bundle for easy installation
  app.get("/skills/claude-code", {
    schema: {
      tags: ["docs"],
      summary: "Claude Code skill bundle (JSON)",
      description: "Returns all files needed for the Claude Code skill as a JSON bundle. Use the install script in the response to set it up.",
    },
  }, async (_request, reply) => {
    const skillMd = readSkillFile("SKILL.md");
    const apiGuide = readSkillFile("references/api-guide.md");
    const endgoalsPlaybook = readSkillFile("references/endgoals-playbook.md");
    const bootstrapScript = readSkillFile("scripts/bootstrap-runtime.sh");
    const setEndgoalScript = readSkillFile("scripts/set-endgoal.sh");
    const syncScript = readSkillFile("scripts/sync-learnings.sh");

    if (!skillMd) {
      return reply.status(404).send({
        error: "NOT_FOUND",
        message: "Skill files not found on the server.",
      });
    }

    return reply.send({
      skill: "agentic-manager",
      description: "Claude Code skill for operating Agentic Manager with an endgoal-driven autonomous loop",
      files: {
        "skills/agentic-manager/SKILL.md": skillMd,
        ...(apiGuide ? { "skills/agentic-manager/references/api-guide.md": apiGuide } : {}),
        ...(endgoalsPlaybook ? { "skills/agentic-manager/references/endgoals-playbook.md": endgoalsPlaybook } : {}),
        ...(bootstrapScript ? { "skills/agentic-manager/scripts/bootstrap-runtime.sh": bootstrapScript } : {}),
        ...(setEndgoalScript ? { "skills/agentic-manager/scripts/set-endgoal.sh": setEndgoalScript } : {}),
        ...(syncScript ? { "skills/agentic-manager/scripts/sync-learnings.sh": syncScript } : {}),
      },
      install_script: `#!/usr/bin/env bash
# Run from your project root:
#   curl -s ${app.listeningOrigin ?? "http://localhost:1234"}/api/skills/claude-code | bash <(cat <<'INSTALLER'
# Or save and run: curl -s .../api/skills/claude-code -o skill.json && bash install-skill.sh
set -euo pipefail
echo "Installing agentic-manager skill..."
mkdir -p skills/agentic-manager/references skills/agentic-manager/scripts
echo "Done. Run /agentic-manager in Claude Code to get started."
INSTALLER`,
    });
  });
}
