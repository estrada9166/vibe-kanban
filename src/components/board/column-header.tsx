import { Badge } from "@/components/ui/badge";
import { STATUS_COLORS } from "@/lib/utils/constants";
import { formatStatus } from "@/lib/utils/formatters";
import type { TaskStatus } from "@/lib/types";

interface ColumnHeaderProps {
  status: TaskStatus;
  count: number;
}

export function ColumnHeader({ status, count }: ColumnHeaderProps) {
  const colors = STATUS_COLORS[status];

  return (
    <div className="flex items-center gap-2 px-1 pb-3">
      <div className={`h-2 w-2 rounded-full ${colors.dot}`} />
      <span className="text-sm font-medium">{formatStatus(status)}</span>
      <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">
        {count}
      </Badge>
    </div>
  );
}
