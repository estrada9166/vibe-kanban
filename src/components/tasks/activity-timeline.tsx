"use client";

import { Clock, Play, CheckCircle2, CircleDot, Edit } from "lucide-react";
import type { Task } from "@/lib/types";
import { formatRelativeTime } from "@/lib/utils/formatters";

interface TimelineEvent {
  icon: React.ReactNode;
  label: string;
  time: string;
}

interface ActivityTimelineProps {
  task: Task;
}

export function ActivityTimeline({ task }: ActivityTimelineProps) {
  const events: TimelineEvent[] = [];

  events.push({
    icon: <CircleDot className="h-3.5 w-3.5 text-gray-400" />,
    label: "Task created",
    time: task.created_at,
  });

  if (task.claimed_at) {
    events.push({
      icon: <Play className="h-3.5 w-3.5 text-amber-500" />,
      label: task.agent ? `Claimed by ${task.agent}` : "Task claimed",
      time: task.claimed_at,
    });
  }

  if (task.updated_at !== task.created_at && task.updated_at !== task.claimed_at && task.updated_at !== task.completed_at) {
    events.push({
      icon: <Edit className="h-3.5 w-3.5 text-blue-400" />,
      label: "Last updated",
      time: task.updated_at,
    });
  }

  if (task.completed_at) {
    events.push({
      icon: <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />,
      label: "Task completed",
      time: task.completed_at,
    });
  }

  // Sort by time ascending
  events.sort((a, b) => new Date(a.time).getTime() - new Date(b.time).getTime());

  return (
    <div className="space-y-0">
      {events.map((event, i) => (
        <div key={i} className="flex items-start gap-3 py-2">
          <div className="relative flex flex-col items-center">
            <div className="flex h-6 w-6 items-center justify-center">
              {event.icon}
            </div>
            {i < events.length - 1 && (
              <div className="absolute top-6 h-full w-px bg-border" />
            )}
          </div>
          <div className="flex flex-1 items-center justify-between gap-2 pb-2">
            <span className="text-xs text-muted-foreground">{event.label}</span>
            <span className="shrink-0 text-[11px] text-muted-foreground/70">
              {formatRelativeTime(event.time)}
            </span>
          </div>
        </div>
      ))}
      {events.length === 0 && (
        <div className="flex items-center gap-2 py-2">
          <Clock className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="text-xs text-muted-foreground">No activity yet</span>
        </div>
      )}
    </div>
  );
}
