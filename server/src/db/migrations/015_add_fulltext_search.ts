import { type Kysely, sql } from "kysely";

export async function up(db: Kysely<unknown>): Promise<void> {
  // --- Learnings: tsvector column + GIN index + auto-update trigger ---
  await db.schema
    .alterTable("learnings")
    .addColumn("search_vector", sql`tsvector`)
    .execute();

  // Backfill existing rows
  await sql`
    UPDATE learnings
    SET search_vector =
      setweight(to_tsvector('english', coalesce(content, '')), 'A') ||
      setweight(to_tsvector('english', coalesce(
        (SELECT string_agg(elem::text, ' ') FROM jsonb_array_elements_text(tags) AS elem), ''
      )), 'B')
  `.execute(db);

  await sql`
    CREATE INDEX idx_learnings_search_vector ON learnings USING GIN (search_vector)
  `.execute(db);

  await sql`
    CREATE OR REPLACE FUNCTION learnings_search_vector_update() RETURNS trigger AS $$
    BEGIN
      NEW.search_vector :=
        setweight(to_tsvector('english', coalesce(NEW.content, '')), 'A') ||
        setweight(to_tsvector('english', coalesce(
          (SELECT string_agg(elem::text, ' ') FROM jsonb_array_elements_text(NEW.tags) AS elem), ''
        )), 'B');
      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql
  `.execute(db);

  await sql`
    CREATE TRIGGER trg_learnings_search_vector
    BEFORE INSERT OR UPDATE OF content, tags ON learnings
    FOR EACH ROW EXECUTE FUNCTION learnings_search_vector_update()
  `.execute(db);

  // --- Context Notes: tsvector column + GIN index + auto-update trigger ---
  await db.schema
    .alterTable("context_notes")
    .addColumn("search_vector", sql`tsvector`)
    .execute();

  // Backfill existing rows
  await sql`
    UPDATE context_notes
    SET search_vector =
      setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
      setweight(to_tsvector('english', coalesce(content, '')), 'B') ||
      setweight(to_tsvector('english', coalesce(
        (SELECT string_agg(elem::text, ' ') FROM jsonb_array_elements_text(tags) AS elem), ''
      )), 'C')
  `.execute(db);

  await sql`
    CREATE INDEX idx_context_notes_search_vector ON context_notes USING GIN (search_vector)
  `.execute(db);

  await sql`
    CREATE OR REPLACE FUNCTION context_notes_search_vector_update() RETURNS trigger AS $$
    BEGIN
      NEW.search_vector :=
        setweight(to_tsvector('english', coalesce(NEW.title, '')), 'A') ||
        setweight(to_tsvector('english', coalesce(NEW.content, '')), 'B') ||
        setweight(to_tsvector('english', coalesce(
          (SELECT string_agg(elem::text, ' ') FROM jsonb_array_elements_text(NEW.tags) AS elem), ''
        )), 'C');
      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql
  `.execute(db);

  await sql`
    CREATE TRIGGER trg_context_notes_search_vector
    BEFORE INSERT OR UPDATE OF title, content, tags ON context_notes
    FOR EACH ROW EXECUTE FUNCTION context_notes_search_vector_update()
  `.execute(db);
}

export async function down(db: Kysely<unknown>): Promise<void> {
  // Drop triggers and functions for context_notes
  await sql`DROP TRIGGER IF EXISTS trg_context_notes_search_vector ON context_notes`.execute(db);
  await sql`DROP FUNCTION IF EXISTS context_notes_search_vector_update()`.execute(db);
  await sql`DROP INDEX IF EXISTS idx_context_notes_search_vector`.execute(db);
  await db.schema.alterTable("context_notes").dropColumn("search_vector").execute();

  // Drop triggers and functions for learnings
  await sql`DROP TRIGGER IF EXISTS trg_learnings_search_vector ON learnings`.execute(db);
  await sql`DROP FUNCTION IF EXISTS learnings_search_vector_update()`.execute(db);
  await sql`DROP INDEX IF EXISTS idx_learnings_search_vector`.execute(db);
  await db.schema.alterTable("learnings").dropColumn("search_vector").execute();
}
