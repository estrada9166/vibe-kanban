"use client";

import { useRouter } from "next/navigation";
import { TableCell, TableRow } from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TaskStatusBadge } from "./task-status-badge";
import { TaskPriorityBadge } from "./task-priority-badge";
import { formatRelativeTime } from "@/lib/utils/formatters";
import { TASK_STATUSES } from "@/lib/utils/constants";
import { useMoveTask } from "@/lib/hooks";
import type { Task, TaskStatus } from "@/lib/types";
import { toast } from "sonner";

interface TaskListRowProps {
  task: Task;
}

export function TaskListRow({ task }: TaskListRowProps) {
  const router = useRouter();
  const moveTask = useMoveTask();

  const handleStatusChange = (status: string) => {
    moveTask.mutate(
      { taskId: task.id, status: status as TaskStatus },
      { onError: (err) => toast.error(err.message) }
    );
  };

  return (
    <TableRow
      className="cursor-pointer hover:bg-accent/50"
      onClick={() => router.push(`/tasks/${task.id}`)}
    >
      <TableCell className="w-16">
        <TaskPriorityBadge priority={task.priority} />
      </TableCell>
      <TableCell className="font-medium">{task.title}</TableCell>
      <TableCell onClick={(e) => e.stopPropagation()}>
        <Select value={task.status} onValueChange={handleStatusChange}>
          <SelectTrigger className="h-7 w-auto border-0 bg-transparent p-0 shadow-none">
            <SelectValue>
              <TaskStatusBadge status={task.status} />
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {TASK_STATUSES.map((s) => (
              <SelectItem key={s.value} value={s.value}>
                <span className={s.color}>{s.label}</span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </TableCell>
      <TableCell className="text-sm text-muted-foreground">{task.role ?? "-"}</TableCell>
      <TableCell className="text-sm text-muted-foreground">
        {task.tags && task.tags.length > 0 ? task.tags.slice(0, 2).join(", ") : "-"}
      </TableCell>
      <TableCell className="text-sm text-muted-foreground">{task.agent ?? "-"}</TableCell>
      <TableCell className="text-sm text-muted-foreground">
        {formatRelativeTime(task.updated_at)}
      </TableCell>
    </TableRow>
  );
}
