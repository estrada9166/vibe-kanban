import { Kysely, sql } from 'kysely';
import bcrypt from 'bcryptjs';

export async function seed(db: Kysely<any>): Promise<void> {
  // Clean up in dependency order
  await db.deleteFrom('task_dependencies').execute();
  await db.deleteFrom('tasks').execute();
  await db.deleteFrom('learnings').execute();
  await db.deleteFrom('rules').execute();
  await db.deleteFrom('projects').execute();
  // Don't delete agents (seeded separately) or users that may exist

  const passwordHash = await bcrypt.hash("demo123", 10);

  // Upsert demo user
  const demoUser = await db
    .insertInto('users')
    .values({
      username: "demo",
      password_hash: passwordHash,
      display_name: "Demo User",
      is_agent: false,
      metadata: JSON.stringify({ onboarded: true }),
    })
    .onConflict((oc) => oc.column('username').doUpdateSet({
      password_hash: passwordHash,
      display_name: "Demo User",
    }))
    .returningAll()
    .executeTakeFirstOrThrow();

  // Create demo project
  const demoProject = await db
    .insertInto('projects')
    .values({
      name: "Demo Project",
      slug: "demo-project",
      description:
        "A sample project to explore Vibe Kanban features. Try dragging tasks between columns, creating new tasks, and assigning agents.",
      owner_id: demoUser.id,
      metadata: JSON.stringify({ demo: true }),
    })
    .returningAll()
    .executeTakeFirstOrThrow();

  // Create sample tasks across different statuses
  const tasks = await db
    .insertInto('tasks')
    .values([
      {
        project_id: demoProject.id,
        title: "Set up authentication flow",
        description:
          "Implement JWT-based authentication with login and registration endpoints. Include password hashing with bcrypt and token refresh logic.",
        status: "DONE",
        priority: 1,
        agent: "backend-engineer",
        role: "backend-developer",
        owns: JSON.stringify(["src/modules/auth/"]),
        exit_criteria: "Users can register, log in, and access protected endpoints with a valid JWT.",
        summary: "Auth flow complete with JWT tokens, bcrypt hashing, and middleware guard.",
        created_by: demoUser.id,
        completed_at: sql`now()`,
      },
      {
        project_id: demoProject.id,
        title: "Design the kanban board layout",
        description:
          "Create a responsive kanban board with columns for each task status. Support drag-and-drop between columns. Use a card-based design with task title, priority badge, and agent avatar.",
        status: "IN_PROGRESS",
        priority: 2,
        agent: "designer",
        role: "designer",
        owns: JSON.stringify(["src/components/board/"]),
        exit_criteria: "Board renders with columns, cards are draggable, and layout is responsive down to tablet.",
        created_by: demoUser.id,
        claimed_at: sql`now()`,
      },
      {
        project_id: demoProject.id,
        title: "Implement task CRUD API",
        description:
          "Build REST endpoints for creating, reading, updating, and deleting tasks. Include batch creation with dependency resolution using {{index}} references.",
        status: "REVIEW",
        priority: 2,
        agent: "backend-engineer",
        role: "backend-developer",
        owns: JSON.stringify(["src/modules/tasks/"]),
        exit_criteria: "All CRUD endpoints return correct status codes and handle edge cases. Batch create resolves dependencies.",
        created_by: demoUser.id,
        claimed_at: sql`now()`,
      },
      {
        project_id: demoProject.id,
        title: "Add rate limiting and security headers",
        description:
          "Configure rate limiting on all public endpoints (100 req/min default, 10 req/min for auth). Add security headers: HSTS, Content-Security-Policy, X-Content-Type-Options.",
        status: "READY",
        priority: 3,
        agent: "security-engineer",
        role: "security-reviewer",
        owns: JSON.stringify(["src/plugins/rate-limiter.ts"]),
        exit_criteria: "Rate limiting active on all routes. Security headers present in all responses.",
        created_by: demoUser.id,
      },
      {
        project_id: demoProject.id,
        title: "Set up CI/CD pipeline",
        description:
          "Create GitHub Actions workflow for: lint, type-check, test, build, and deploy. Include dependency caching and parallel job execution for fast feedback.",
        status: "BACKLOG",
        priority: 4,
        agent: "devops-engineer",
        role: "platform-engineer",
        owns: JSON.stringify([".github/workflows/"]),
        exit_criteria: "Pipeline runs on every PR and deploys to staging on merge to main.",
        created_by: demoUser.id,
      },
    ])
    .returningAll()
    .execute();

  // Add a dependency: "Add rate limiting" depends on "Set up authentication flow"
  const authTask = tasks.find((t) => t.title === "Set up authentication flow");
  const securityTask = tasks.find((t) => t.title === "Add rate limiting and security headers");

  if (authTask && securityTask) {
    await db.insertInto('task_dependencies').values({
      task_id: securityTask.id,
      depends_on_id: authTask.id,
    }).execute();
  }
}
