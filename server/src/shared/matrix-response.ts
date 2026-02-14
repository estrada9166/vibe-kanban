export interface MatrixData {
  columns: string[];
  rows: unknown[][];
}

/** Maps full column names to short aliases for token efficiency. */
const SHORT_ALIASES: Record<string, string> = {
  id: "i",
  project_id: "pi",
  title: "t",
  description: "d",
  status: "s",
  priority: "p",
  agent: "a",
  role: "r",
  tags: "tg",
  owns: "o",
  exit_criteria: "ec",
  test_steps: "ts",
  summary: "sm",
  metadata: "md",
  created_by: "cb",
  claimed_at: "ca",
  completed_at: "coa",
  created_at: "cra",
  updated_at: "ua",
  depends_on: "do",
  user_id: "ui",
  content: "c",
  task_id: "ti",
  note_type: "nt",
  category: "ct",
  severity: "sv",
  is_active: "ia",
  source: "src",
  name: "n",
  display_name: "dn",
  system_prompt: "sp",
  capabilities: "cap",
  default_role: "dr",
  is_public: "ip",
  usage_count: "uc",
};

export interface MatrixOptions {
  /** If provided, only include these columns (field selection). */
  fields?: string[];
  /** If true, use abbreviated column names. */
  shortColumns?: boolean;
  /** If > 0, truncate string values longer than this limit. */
  truncate?: number;
}

/**
 * Parses a comma-separated fields string into an array of valid column names,
 * filtering against the allowed columns set.
 */
export function parseFields(fieldsParam: string | undefined, allowedColumns: string[]): string[] | undefined {
  if (!fieldsParam) return undefined;
  const requested = fieldsParam.split(",").map((f) => f.trim()).filter(Boolean);
  const valid = requested.filter((f) => allowedColumns.includes(f));
  return valid.length > 0 ? valid : undefined;
}

function truncateValue(value: unknown, maxLength: number): unknown {
  if (typeof value === "string" && value.length > maxLength) {
    return value.slice(0, maxLength) + "...";
  }
  return value;
}

export function toMatrix<T extends Record<string, unknown>>(
  items: T[],
  columns: string[],
  options?: MatrixOptions,
): MatrixData {
  const effectiveColumns = options?.fields ?? columns;

  const outputColumns = options?.shortColumns
    ? effectiveColumns.map((col) => SHORT_ALIASES[col] || col)
    : effectiveColumns;

  const rows = items.map((item) =>
    effectiveColumns.map((column) => {
      const val = item[column];
      if (options?.truncate && options.truncate > 0) {
        return truncateValue(val, options.truncate);
      }
      return val;
    }),
  );

  return { columns: outputColumns, rows };
}

/**
 * Apply field selection to an array of objects (non-matrix format).
 * Returns objects with only the specified fields.
 */
export function applyFieldSelection<T extends Record<string, unknown>>(
  items: T[],
  fields: string[] | undefined,
): T[] {
  if (!fields || fields.length === 0) return items;
  return items.map((item) => {
    const filtered: Record<string, unknown> = {};
    for (const field of fields) {
      if (field in item) {
        filtered[field] = item[field];
      }
    }
    return filtered as T;
  });
}

/**
 * Apply truncation to string values in an array of objects (non-matrix format).
 */
export function applyTruncation<T extends Record<string, unknown>>(
  items: T[],
  maxLength: number | undefined,
): T[] {
  if (!maxLength || maxLength <= 0) return items;
  return items.map((item) => {
    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(item)) {
      result[key] = truncateValue(value, maxLength);
    }
    return result as T;
  });
}
