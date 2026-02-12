import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { STATUS_COLORS } from "@/lib/utils/constants";
import { formatStatus } from "@/lib/utils/formatters";
import type { TaskStatus } from "@/lib/types";

interface TaskStatusBadgeProps {
  status: TaskStatus;
  className?: string;
}

export function TaskStatusBadge({ status, className }: TaskStatusBadgeProps) {
  const colors = STATUS_COLORS[status];
  return (
    <Badge variant="secondary" className={cn("gap-1.5 text-xs", colors.bg, colors.text, className)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", colors.dot)} />
      {formatStatus(status)}
    </Badge>
  );
}
