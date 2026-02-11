"use client";

import { ChevronDown, Check, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useSelectedProject } from "@/lib/hooks";

interface ProjectSelectorProps {
  collapsed?: boolean;
  onNewProject: () => void;
}

export function ProjectSelector({ collapsed, onNewProject }: ProjectSelectorProps) {
  const { project, projects, setSelectedProjectId } = useSelectedProject();

  if (collapsed) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="flex justify-center px-2 py-1.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-muted text-xs font-bold">
              {project?.name?.charAt(0).toUpperCase() ?? "P"}
            </div>
          </div>
        </TooltipTrigger>
        <TooltipContent side="right" sideOffset={8}>
          {project?.name ?? "Select project"}
        </TooltipContent>
      </Tooltip>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="w-full justify-between gap-2 text-xs">
          <span className="truncate">{project?.name ?? "Select project"}</span>
          <ChevronDown className="h-3 w-3 shrink-0 opacity-50" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-48">
        {projects.map((p) => (
          <DropdownMenuItem key={p.id} onClick={() => setSelectedProjectId(p.id)}>
            {p.id === project?.id && <Check className="mr-2 h-3 w-3" />}
            <span className="truncate">{p.name}</span>
          </DropdownMenuItem>
        ))}
        {projects.length > 0 && <DropdownMenuSeparator />}
        <DropdownMenuItem onClick={onNewProject}>
          <Plus className="mr-2 h-3 w-3" />
          New Project
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
