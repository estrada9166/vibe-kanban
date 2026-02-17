export const TASK_STATUSES = ["BACKLOG", "READY", "IN_PROGRESS", "REVIEW", "DONE"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_STATUS = {
  BACKLOG: "BACKLOG",
  READY: "READY",
  IN_PROGRESS: "IN_PROGRESS",
  REVIEW: "REVIEW",
  DONE: "DONE",
} as const;

export const ENDGOAL_STATUSES = ["DRAFT", "ACTIVE", "DONE", "FAILED", "PAUSED"] as const;
export type EndgoalStatus = (typeof ENDGOAL_STATUSES)[number];

export const PRIORITIES = [1, 2, 3, 4, 5] as const;
export type Priority = (typeof PRIORITIES)[number];

export const SEVERITY_LEVELS = ["info", "warning", "critical"] as const;
export type SeverityLevel = (typeof SEVERITY_LEVELS)[number];

export const CONTEXT_NOTE_TYPES = [
  "CONTEXT",
  "BUSINESS_LOGIC",
  "IMPLEMENTATION",
  "DECISION",
  "CONVERSATION_SUMMARY",
] as const;
export type ContextNoteType = (typeof CONTEXT_NOTE_TYPES)[number];

export const ERROR_CODES = {
  VALIDATION_ERROR: "VALIDATION_ERROR",
  UNAUTHORIZED: "UNAUTHORIZED",
  FORBIDDEN: "FORBIDDEN",
  NOT_FOUND: "NOT_FOUND",
  CONFLICT: "CONFLICT",
  UNPROCESSABLE: "UNPROCESSABLE",
  RATE_LIMITED: "RATE_LIMITED",
  INTERNAL_ERROR: "INTERNAL_ERROR",
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];
