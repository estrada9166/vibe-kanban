import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { PRIORITY_MAP } from "@/lib/utils/constants";

interface TaskPriorityBadgeProps {
  priority: number;
  className?: string;
}

export function TaskPriorityBadge({ priority, className }: TaskPriorityBadgeProps) {
  const p = PRIORITY_MAP[priority];
  if (!p) return null;

  return (
    <Badge variant="secondary" className={cn("text-xs", p.bgColor, p.color, className)}>
      {p.shortLabel}
    </Badge>
  );
}
