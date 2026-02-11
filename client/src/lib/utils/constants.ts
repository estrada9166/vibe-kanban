import type { TaskStatus } from "@/lib/types";

export const TASK_STATUSES: {
  value: TaskStatus;
  label: string;
  color: string;
  bgColor: string;
}[] = [
  { value: "BACKLOG", label: "Backlog", color: "text-gray-500", bgColor: "bg-gray-100 dark:bg-gray-800" },
  { value: "READY", label: "Ready", color: "text-blue-500", bgColor: "bg-blue-100 dark:bg-blue-900/30" },
  { value: "IN_PROGRESS", label: "In Progress", color: "text-amber-500", bgColor: "bg-amber-100 dark:bg-amber-900/30" },
  { value: "REVIEW", label: "Review", color: "text-purple-500", bgColor: "bg-purple-100 dark:bg-purple-900/30" },
  { value: "DONE", label: "Done", color: "text-green-500", bgColor: "bg-green-100 dark:bg-green-900/30" },
];

export const STATUS_COLORS: Record<TaskStatus, { dot: string; text: string; bg: string }> = {
  BACKLOG: { dot: "bg-gray-400", text: "text-gray-500", bg: "bg-gray-100 dark:bg-gray-800" },
  READY: { dot: "bg-blue-400", text: "text-blue-500", bg: "bg-blue-100 dark:bg-blue-900/30" },
  IN_PROGRESS: { dot: "bg-amber-400", text: "text-amber-500", bg: "bg-amber-100 dark:bg-amber-900/30" },
  REVIEW: { dot: "bg-purple-400", text: "text-purple-500", bg: "bg-purple-100 dark:bg-purple-900/30" },
  DONE: { dot: "bg-green-400", text: "text-green-500", bg: "bg-green-100 dark:bg-green-900/30" },
};

export const PRIORITIES: {
  value: number;
  label: string;
  shortLabel: string;
  color: string;
  bgColor: string;
}[] = [
  { value: 1, label: "Critical", shortLabel: "P1", color: "text-red-500", bgColor: "bg-red-100 dark:bg-red-900/30" },
  { value: 2, label: "High", shortLabel: "P2", color: "text-orange-500", bgColor: "bg-orange-100 dark:bg-orange-900/30" },
  { value: 3, label: "Medium", shortLabel: "P3", color: "text-yellow-500", bgColor: "bg-yellow-100 dark:bg-yellow-900/30" },
  { value: 4, label: "Low", shortLabel: "P4", color: "text-blue-500", bgColor: "bg-blue-100 dark:bg-blue-900/30" },
  { value: 5, label: "Minimal", shortLabel: "P5", color: "text-gray-500", bgColor: "bg-gray-100 dark:bg-gray-800" },
];

export const PRIORITY_MAP = Object.fromEntries(PRIORITIES.map((p) => [p.value, p]));
export const STATUS_MAP = Object.fromEntries(TASK_STATUSES.map((s) => [s.value, s]));

export const RULE_SEVERITIES = [
  { value: "info" as const, label: "Info", color: "text-blue-500", bgColor: "bg-blue-100 dark:bg-blue-900/30" },
  { value: "warning" as const, label: "Warning", color: "text-amber-500", bgColor: "bg-amber-100 dark:bg-amber-900/30" },
  { value: "critical" as const, label: "Critical", color: "text-red-500", bgColor: "bg-red-100 dark:bg-red-900/30" },
];
