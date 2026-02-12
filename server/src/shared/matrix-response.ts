export interface MatrixData {
  columns: string[];
  rows: unknown[][];
}

export function toMatrix<T extends Record<string, unknown>>(items: T[], columns: string[]): MatrixData {
  return {
    columns,
    rows: items.map((item) => columns.map((column) => item[column])),
  };
}
