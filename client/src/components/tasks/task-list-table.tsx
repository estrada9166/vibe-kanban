"use client";

import { useState, useMemo } from "react";
import { ArrowUpDown } from "lucide-react";
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { TaskListRow } from "./task-list-row";
import type { Task } from "@/lib/types";

type SortField = "priority" | "title" | "status" | "updated_at";
type SortOrder = "asc" | "desc";

interface TaskListTableProps {
  tasks: Task[];
}

interface SortHeaderProps {
  field: SortField;
  children: React.ReactNode;
  onSort: (field: SortField) => void;
}

function SortHeader({ field, children, onSort }: SortHeaderProps) {
  return (
    <Button
      variant="ghost"
      size="sm"
      className="-ml-3 h-8 gap-1 text-xs font-medium"
      onClick={() => onSort(field)}
    >
      {children}
      <ArrowUpDown className="h-3 w-3" />
    </Button>
  );
}

export function TaskListTable({ tasks }: TaskListTableProps) {
  const [sortField, setSortField] = useState<SortField>("priority");
  const [sortOrder, setSortOrder] = useState<SortOrder>("asc");

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("asc");
    }
  };

  const sorted = useMemo(() => {
    return [...tasks].sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case "priority":
          cmp = a.priority - b.priority;
          break;
        case "title":
          cmp = a.title.localeCompare(b.title);
          break;
        case "status":
          cmp = a.status.localeCompare(b.status);
          break;
        case "updated_at":
          cmp = new Date(a.updated_at).getTime() - new Date(b.updated_at).getTime();
          break;
      }
      return sortOrder === "asc" ? cmp : -cmp;
    });
  }, [tasks, sortField, sortOrder]);

  if (tasks.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border py-16 text-center">
        <p className="text-sm text-muted-foreground">No tasks found.</p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-16">
              <SortHeader field="priority" onSort={toggleSort}>Priority</SortHeader>
            </TableHead>
            <TableHead>
              <SortHeader field="title" onSort={toggleSort}>Title</SortHeader>
            </TableHead>
            <TableHead className="w-36">
              <SortHeader field="status" onSort={toggleSort}>Status</SortHeader>
            </TableHead>
            <TableHead className="w-28">Role</TableHead>
            <TableHead className="w-48">Tags</TableHead>
            <TableHead className="w-28">Agent</TableHead>
            <TableHead className="w-28">
              <SortHeader field="updated_at" onSort={toggleSort}>Updated</SortHeader>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sorted.map((task) => (
            <TaskListRow key={task.id} task={task} />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
