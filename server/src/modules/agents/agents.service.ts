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

  async list(filters: ListAgentsQuery, userId: string): Promise<{ data: AgentRow[]; meta: PaginationMeta }> {
    const { offset, limit, page, perPage } = parsePagination(filters);

    let query = this.db.selectFrom("agents").selectAll().where("created_by", "=", userId);
    let countQuery = this.db.selectFrom("agents").select(
      this.db.fn.countAll().as("count")
    ).where("created_by", "=", userId);

    if (filters.category) {
      query = query.where("category", "=", filters.category);
      countQuery = countQuery.where("category", "=", filters.category);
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

  async pull(id: string, userId: string): Promise<AgentRow> {
    const source = await this.getById(id);

    // Check if user already has an agent with this name
    const existing = await this.db
      .selectFrom("agents")
      .selectAll()
      .where("name", "=", source.name)
      .where("created_by", "=", userId)
      .executeTakeFirst();

    if (existing) {
      throw AppError.conflict("You already have an agent with this name", { field: "name" });
    }

    // Increment usage count on the source agent
    await this.db
      .updateTable("agents")
      .set({ usage_count: sql`usage_count + 1` })
      .where("id", "=", id)
      .execute();

    // Copy the agent into the user's collection
    const copy = await this.db
      .insertInto("agents")
      .values({
        name: source.name,
        display_name: source.display_name,
        description: source.description,
        system_prompt: source.system_prompt,
        capabilities: JSON.stringify(source.capabilities) as any,
        default_role: source.default_role,
        category: source.category,
        is_public: false,
        created_by: userId,
        metadata: JSON.stringify(source.metadata || {}) as any,
      })
      .returningAll()
      .executeTakeFirstOrThrow();

    return copy as unknown as AgentRow;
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
