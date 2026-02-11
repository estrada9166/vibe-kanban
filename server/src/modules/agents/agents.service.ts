import { type Kysely, sql } from "kysely";
import type { Database } from "../../db/types.js";
import { AppError } from "../../shared/errors.js";
import { parsePagination, buildPaginationMeta, type PaginationMeta } from "../../shared/pagination.js";
import type { CreateAgentInput, UpdateAgentInput, ListAgentsQuery } from "./agents.schema.js";

export interface AgentRow {
  id: string;
  name: string;
  display_name: string;
  description: string;
  system_prompt: string;
  capabilities: string[];
  default_role: string | null;
  category: string | null;
  is_public: boolean;
  created_by: string | null;
  usage_count: number;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export class AgentService {
  constructor(private db: Kysely<Database>) {}

  async create(input: CreateAgentInput, userId: string): Promise<AgentRow> {
    const existing = await this.db
      .selectFrom("agents")
      .selectAll()
      .where("name", "=", input.name)
      .executeTakeFirst();

    if (existing) {
      throw AppError.conflict("Agent name already taken", { field: "name" });
    }

    const agent = await this.db
      .insertInto("agents")
      .values({
        name: input.name,
        display_name: input.display_name,
        description: input.description,
        system_prompt: input.system_prompt,
        capabilities: JSON.stringify(input.capabilities) as any,
        default_role: input.default_role || null,
        category: input.category || null,
        is_public: input.is_public,
        created_by: userId,
        metadata: JSON.stringify(input.metadata || {}) as any,
      })
      .returningAll()
      .executeTakeFirstOrThrow();

    return agent as unknown as AgentRow;
  }

  async list(filters: ListAgentsQuery): Promise<{ data: AgentRow[]; meta: PaginationMeta }> {
    const { offset, limit, page, perPage } = parsePagination(filters);

    let query = this.db.selectFrom("agents").selectAll();
    let countQuery = this.db.selectFrom("agents").select(
      this.db.fn.countAll().as("count")
    );

    if (filters.category) {
      query = query.where("category", "=", filters.category);
      countQuery = countQuery.where("category", "=", filters.category);
    }

    if (filters.is_public !== undefined) {
      const isPublic = filters.is_public === "true";
      query = query.where("is_public", "=", isPublic);
      countQuery = countQuery.where("is_public", "=", isPublic);
    }

    if (filters.search) {
      const search = `%${filters.search}%`;
      query = query.where((eb) =>
        eb.or([
          eb("name", "ilike", search),
          eb("display_name", "ilike", search),
          eb("description", "ilike", search),
        ])
      );
      countQuery = countQuery.where((eb) =>
        eb.or([
          eb("name", "ilike", search),
          eb("display_name", "ilike", search),
          eb("description", "ilike", search),
        ])
      );
    }

    const countResult = await countQuery.executeTakeFirstOrThrow();
    const data = await query
      .orderBy("created_at", "desc")
      .offset(offset)
      .limit(limit)
      .execute();

    return {
      data: data as unknown as AgentRow[],
      meta: buildPaginationMeta(Number(countResult.count), page, perPage),
    };
  }

  async getById(id: string): Promise<AgentRow> {
    const agent = await this.db
      .selectFrom("agents")
      .selectAll()
      .where("id", "=", id)
      .executeTakeFirst();

    if (!agent) {
      throw AppError.notFound("Agent");
    }
    return agent as unknown as AgentRow;
  }

  async update(id: string, input: UpdateAgentInput, userId: string): Promise<AgentRow> {
    const agent = await this.getById(id);

    // Only the creator can update (seed agents have created_by=null, allow those for anyone)
    if (agent.created_by && agent.created_by !== userId) {
      throw AppError.forbidden("You can only update agents you created");
    }

    const updateData: Record<string, unknown> = {};
    if (input.name !== undefined) updateData.name = input.name;
    if (input.display_name !== undefined) updateData.display_name = input.display_name;
    if (input.description !== undefined) updateData.description = input.description;
    if (input.system_prompt !== undefined) updateData.system_prompt = input.system_prompt;
    if (input.capabilities !== undefined) updateData.capabilities = JSON.stringify(input.capabilities);
    if (input.default_role !== undefined) updateData.default_role = input.default_role;
    if (input.category !== undefined) updateData.category = input.category;
    if (input.is_public !== undefined) updateData.is_public = input.is_public;
    if (input.metadata !== undefined) updateData.metadata = JSON.stringify(input.metadata);
    updateData.updated_at = sql`now()`;

    const updated = await this.db
      .updateTable("agents")
      .set(updateData)
      .where("id", "=", id)
      .returningAll()
      .executeTakeFirstOrThrow();

    return updated as unknown as AgentRow;
  }

  async delete(id: string, userId: string): Promise<void> {
    const agent = await this.getById(id);

    if (agent.created_by && agent.created_by !== userId) {
      throw AppError.forbidden("You can only delete agents you created");
    }

    await this.db.deleteFrom("agents").where("id", "=", id).execute();
  }

  async pull(id: string): Promise<AgentRow> {
    const agent = await this.getById(id);

    // Atomically increment usage count
    await this.db
      .updateTable("agents")
      .set({ usage_count: sql`usage_count + 1` })
      .where("id", "=", id)
      .execute();

    return { ...agent, usage_count: agent.usage_count + 1 };
  }

  async gallery(): Promise<AgentRow[]> {
    const data = await this.db
      .selectFrom("agents")
      .selectAll()
      .where("is_public", "=", true)
      .orderBy("usage_count", "desc")
      .execute();

    return data as unknown as AgentRow[];
  }
}
