"use client";

import { X, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useFilterStore } from "@/lib/stores";
import { TASK_STATUSES, PRIORITIES, STATUS_MAP } from "@/lib/utils/constants";
import type { TaskStatus } from "@/lib/types";

export function TaskFilters() {
  const {
    statuses,
    priorities,
    agent,
    role,
    tag,
    searchQuery,
    setStatuses,
    setPriorities,
    setAgent,
    setRole,
    setTag,
    setSearchQuery,
    clearAll,
  } = useFilterStore();

  const hasFilters = statuses.length > 0 || priorities.length > 0 || agent || role || tag;

  const toggleStatus = (status: TaskStatus) => {
    if (statuses.includes(status)) {
      setStatuses(statuses.filter((s) => s !== status));
    } else {
      setStatuses([...statuses, status]);
    }
  };

  const togglePriority = (priority: number) => {
    if (priorities.includes(priority)) {
      setPriorities(priorities.filter((p) => p !== priority));
    } else {
      setPriorities([...priorities, priority]);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          placeholder="Search tasks..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="h-8 w-48 text-sm"
        />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs">
              <Filter className="h-3 w-3" />
              Status
              {statuses.length > 0 && (
                <Badge variant="secondary" className="ml-1 h-4 px-1 text-[10px]">
                  {statuses.length}
                </Badge>
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuLabel className="text-xs">Filter by status</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {TASK_STATUSES.map((s) => (
              <DropdownMenuCheckboxItem
                key={s.value}
                checked={statuses.includes(s.value)}
                onCheckedChange={() => toggleStatus(s.value)}
              >
                <span className={s.color}>{s.label}</span>
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <Select
          value={priorities.length === 1 ? String(priorities[0]) : ""}
          onValueChange={(v) => {
            if (v) togglePriority(Number(v));
          }}
        >
          <SelectTrigger className="h-8 w-32 text-xs">
            <SelectValue placeholder="Priority" />
          </SelectTrigger>
          <SelectContent>
            {PRIORITIES.map((p) => (
              <SelectItem key={p.value} value={String(p.value)}>
                <span className={p.color}>{p.shortLabel} {p.label}</span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Input
          placeholder="Role..."
          value={role}
          onChange={(e) => setRole(e.target.value)}
          className="h-8 w-32 text-sm"
        />

        <Input
          placeholder="Agent..."
          value={agent}
          onChange={(e) => setAgent(e.target.value)}
          className="h-8 w-32 text-sm"
        />

        <Input
          placeholder="Tag..."
          value={tag}
          onChange={(e) => setTag(e.target.value)}
          className="h-8 w-36 text-sm"
        />

        {hasFilters && (
          <Button variant="ghost" size="sm" className="h-8 text-xs" onClick={clearAll}>
            <X className="mr-1 h-3 w-3" />
            Clear
          </Button>
        )}
      </div>

      {hasFilters && (
        <div className="flex flex-wrap gap-1.5">
          {statuses.map((s) => (
            <Badge key={s} variant="secondary" className="gap-1 text-xs">
              {STATUS_MAP[s]?.label ?? s}
              <button onClick={() => toggleStatus(s)}>
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
          {priorities.map((p) => (
            <Badge key={p} variant="secondary" className="gap-1 text-xs">
              P{p}
              <button onClick={() => togglePriority(p)}>
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
          {role && (
            <Badge variant="secondary" className="gap-1 text-xs">
              Role: {role}
              <button onClick={() => setRole("")}>
                <X className="h-3 w-3" />
              </button>
            </Badge>
          )}
          {agent && (
            <Badge variant="secondary" className="gap-1 text-xs">
              Agent: {agent}
              <button onClick={() => setAgent("")}>
                <X className="h-3 w-3" />
              </button>
            </Badge>
          )}
          {tag && (
            <Badge variant="secondary" className="gap-1 text-xs">
              Tag: {tag}
              <button onClick={() => setTag("")}>
                <X className="h-3 w-3" />
              </button>
            </Badge>
          )}
        </div>
      )}
    </div>
  );
}
