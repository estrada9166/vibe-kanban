import fp from "fastify-plugin";

// --- Markdown conversion helpers ---

function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

function yamlFrontmatter(fields: Record<string, unknown>): string {
  const lines = ["---"];
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined || value === null) continue;
    if (typeof value === "object") {
      lines.push(`${key}: ${JSON.stringify(value)}`);
    } else {
      lines.push(`${key}: ${value}`);
    }
  }
  lines.push("---");
  return lines.join("\n");
}

function escapeCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  const str = typeof value === "object" ? JSON.stringify(value) : String(value);
  return str.replace(/\|/g, "\\|").replace(/\n/g, " ");
}

function markdownTable(columns: string[], rows: unknown[][]): string {
  const header = `| ${columns.join(" | ")} |`;
  const separator = `| ${columns.map(() => "---").join(" | ")} |`;
  const body = rows
    .map((row) => `| ${row.map(escapeCell).join(" | ")} |`)
    .join("\n");
  return [header, separator, body].join("\n");
}

/** Pick short scalar fields for frontmatter, return the rest for body sections. */
function partitionFields(obj: Record<string, unknown>): {
  frontmatter: Record<string, unknown>;
  sections: [string, unknown][];
} {
  const frontmatter: Record<string, unknown> = {};
  const sections: [string, unknown][] = [];

  for (const [key, value] of Object.entries(obj)) {
    if (value === null || value === undefined) continue;

    if (Array.isArray(value)) {
      if (value.length > 0 && typeof value[0] === "object") {
        sections.push([key, value]);
      } else {
        frontmatter[key] = value;
      }
    } else if (typeof value === "string" && value.length > 200) {
      sections.push([key, value]);
    } else if (typeof value === "object") {
      sections.push([key, value]);
    } else {
      frontmatter[key] = value;
    }
  }

  return { frontmatter, sections };
}

function sectionHeading(key: string): string {
  return key
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

// --- Shape converters ---

function convertMatrix(
  data: { columns: string[]; rows: unknown[][] },
  meta?: Record<string, unknown>,
): string {
  const parts: string[] = [];
  if (meta) parts.push(yamlFrontmatter(meta));
  parts.push(markdownTable(data.columns, data.rows));
  return parts.join("\n\n");
}

function convertList(
  data: Record<string, unknown>[],
  meta?: Record<string, unknown>,
): string {
  if (data.length === 0) {
    const parts: string[] = [];
    if (meta) parts.push(yamlFrontmatter(meta));
    parts.push("*No results.*");
    return parts.join("\n\n");
  }

  const columns = Object.keys(data[0]);
  const rows = data.map((item) => columns.map((col) => item[col]));
  const parts: string[] = [];
  if (meta) parts.push(yamlFrontmatter(meta));
  parts.push(markdownTable(columns, rows));
  return parts.join("\n\n");
}

function convertSingle(data: Record<string, unknown>): string {
  const { frontmatter, sections } = partitionFields(data);
  const parts: string[] = [yamlFrontmatter(frontmatter)];

  for (const [key, value] of sections) {
    parts.push(`## ${sectionHeading(key)}`);
    if (typeof value === "string") {
      parts.push(value);
    } else if (Array.isArray(value)) {
      if (value.length > 0 && typeof value[0] === "object") {
        const cols = Object.keys(value[0] as Record<string, unknown>);
        const rows = value.map((item) =>
          cols.map((col) => (item as Record<string, unknown>)[col]),
        );
        parts.push(markdownTable(cols, rows));
      } else {
        parts.push(value.map((v) => `- ${v}`).join("\n"));
      }
    } else {
      parts.push("```json\n" + JSON.stringify(value, null, 2) + "\n```");
    }
  }

  return parts.join("\n\n");
}

function convertAuth(json: Record<string, unknown>): string {
  const fm: Record<string, unknown> = {
    token: json.token,
    expires_at: json.expires_at,
  };

  const user = json.user as Record<string, unknown> | undefined;
  if (user) {
    for (const [k, v] of Object.entries(user)) {
      fm[`user_${k}`] = v;
    }
  }

  const parts: string[] = [yamlFrontmatter(fm)];

  if (json.endpoints && Array.isArray(json.endpoints)) {
    parts.push("## Endpoints");
    const endpoints = json.endpoints as Record<string, unknown>[];
    const cols = Object.keys(endpoints[0]);
    const rows = endpoints.map((ep) => cols.map((c) => ep[c]));
    parts.push(markdownTable(cols, rows));
  }

  return parts.join("\n\n");
}

function convertError(json: Record<string, unknown>): string {
  const code = json.statusCode ?? json.status ?? "";
  const message = json.message ?? json.error ?? "Unknown error";
  return `> **Error ${code}**: ${message}`;
}

function convertGeneric(json: Record<string, unknown>): string {
  const { frontmatter, sections } = partitionFields(json);
  if (Object.keys(frontmatter).length === 0 && sections.length === 0) {
    return "```json\n" + JSON.stringify(json, null, 2) + "\n```";
  }
  const parts: string[] = [yamlFrontmatter(frontmatter)];
  for (const [key, value] of sections) {
    parts.push(`## ${sectionHeading(key)}`);
    if (typeof value === "string") {
      parts.push(value);
    } else {
      parts.push("```json\n" + JSON.stringify(value, null, 2) + "\n```");
    }
  }
  return parts.join("\n\n");
}

// --- Plugin ---

export default fp(
  async (fastify) => {
    fastify.addHook("onSend", async (request, reply, payload) => {
      // 1. Client override — always return JSON for the frontend
      if (request.headers["x-client"] === "agentic-manager") {
        return payload;
      }

      // 2. Only convert when agent explicitly asks for markdown
      const accept = request.headers.accept;
      if (!accept || !accept.includes("text/markdown")) {
        return payload;
      }

      // 3. Skip non-JSON responses (204, swagger, etc.)
      const contentType = reply.getHeader("content-type");
      if (
        !contentType ||
        !String(contentType).includes("application/json")
      ) {
        return payload;
      }

      // 4. Skip empty payloads
      if (!payload || payload === "null") {
        return payload;
      }

      // 5. Parse and convert
      let json: Record<string, unknown>;
      try {
        json = JSON.parse(typeof payload === "string" ? payload : String(payload));
      } catch {
        return payload; // unparseable — pass through
      }

      let markdown: string;

      if (json.error || json.statusCode) {
        // Error response
        markdown = convertError(json);
      } else if (json.data && typeof json.data === "object" && !Array.isArray(json.data)) {
        const data = json.data as Record<string, unknown>;
        if (data.columns && data.rows) {
          // Matrix format
          markdown = convertMatrix(
            data as { columns: string[]; rows: unknown[][] },
            json.meta as Record<string, unknown> | undefined,
          );
        } else {
          // Single resource envelope
          markdown = convertSingle(data);
        }
      } else if (json.data && Array.isArray(json.data)) {
        // List envelope
        markdown = convertList(
          json.data as Record<string, unknown>[],
          json.meta as Record<string, unknown> | undefined,
        );
      } else if (json.token) {
        // Auth response
        markdown = convertAuth(json);
      } else {
        // Generic (health, etc.)
        markdown = convertGeneric(json);
      }

      // 6. Set spec-defined response headers
      reply.header("Content-Type", "text/markdown; charset=utf-8");
      reply.header("Vary", "Accept");
      reply.header("x-markdown-tokens", String(estimateTokens(markdown)));

      return markdown;
    });
  },
  { name: "markdown-serializer" },
);
