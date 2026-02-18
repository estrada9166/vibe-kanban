import { type Kysely, sql } from "kysely";
import type { Database } from "../../db/types.js";
import { AppError } from "../../shared/errors.js";
import { parsePagination, buildPaginationMeta, type PaginationMeta } from "../../shared/pagination.js";
import type { CreateProjectInput, UpdateProjectInput, ListProjectsQuery } from "./projects.schema.js";
import type { JwtUser } from "../../plugins/auth.js";
import { seedDefaultRules } from "../../shared/default-rules.js";

export interface ProjectRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  business_context: string | null;
  llm_business_context: string | null;
  owner_id: string;
  is_active: boolean;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export class ProjectService {
  constructor(private db: Kysely<Database>) {}

  private generateSlug(name: string): string {
    return name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  private async ensureUniqueSlug(slug: string, excludeId?: string): Promise<string> {
    let candidate = slug;
    let suffix = 1;

    while (true) {
      let query = this.db
        .selectFrom("projects")
        .select("id")
        .where("slug", "=", candidate);

      if (excludeId) {
        query = query.where("id", "!=", excludeId);
      }

      const existing = await query.executeTakeFirst();
      if (!existing) return candidate;

      suffix++;
      candidate = `${slug}-${suffix}`;
    }
  }

  async create(input: CreateProjectInput, user: JwtUser): Promise<ProjectRow> {
    const slug = input.slug || this.generateSlug(input.name);
    const uniqueSlug = await this.ensureUniqueSlug(slug);

    const project = await this.db.transaction().execute(async (trx) => {
      const created = await trx
        .insertInto("projects")
        .values({
          name: input.name,
          slug: uniqueSlug,
          description: input.description || null,
          owner_id: user.id,
        })
        .returningAll()
        .executeTakeFirstOrThrow();

      await seedDefaultRules(trx, user.id, created.id);
      return created;
    });

    return project as unknown as ProjectRow;
  }

  async list(filters: ListProjectsQuery, user: JwtUser): Promise<{ data: ProjectRow[]; meta: PaginationMeta }> {
    const { offset, limit, page, perPage } = parsePagination(filters);

    let query = this.db.selectFrom("projects").selectAll()
      .where("owner_id", "=", user.id)
      .where("is_active", "=", true);

    let countQuery = this.db.selectFrom("projects")
      .select(this.db.fn.countAll().as("count"))
      .where("owner_id", "=", user.id)
      .where("is_active", "=", true);

    const countResult = await countQuery.executeTakeFirstOrThrow();
    const data = await query
      .orderBy("created_at", "asc")
      .offset(offset)
      .limit(limit)
      .execute();

    return {
      data: data as unknown as ProjectRow[],
      meta: buildPaginationMeta(Number(countResult.count), page, perPage),
    };
  }

  async getById(id: string, user: JwtUser): Promise<ProjectRow> {
    const project = await this.db
      .selectFrom("projects")
      .selectAll()
      .where("id", "=", id)
      .where("owner_id", "=", user.id)
      .executeTakeFirst();

    if (!project) {
      throw AppError.notFound("Project");
    }
    return project as unknown as ProjectRow;
  }

  async update(id: string, input: UpdateProjectInput, user: JwtUser): Promise<ProjectRow> {
    await this.getById(id, user);

    const updateData: Record<string, unknown> = {};
    if (input.name !== undefined) updateData.name = input.name;
    if (input.slug !== undefined) {
      updateData.slug = await this.ensureUniqueSlug(input.slug, id);
    }
    if (input.description !== undefined) updateData.description = input.description;
    if (input.business_context !== undefined) updateData.business_context = input.business_context;
    if (input.llm_business_context !== undefined) updateData.llm_business_context = input.llm_business_context;
    if (input.metadata !== undefined) updateData.metadata = JSON.stringify(input.metadata);
    updateData.updated_at = sql`now()`;

    const updated = await this.db
      .updateTable("projects")
      .set(updateData)
      .where("id", "=", id)
      .returningAll()
      .executeTakeFirstOrThrow();

    return updated as unknown as ProjectRow;
  }

  async softDelete(id: string, user: JwtUser): Promise<void> {
    await this.getById(id, user); // Verifies ownership

    await this.db
      .updateTable("projects")
      .set({ is_active: false, updated_at: sql`now()` })
      .where("id", "=", id)
      .execute();
  }
}
