"use client";

import { LayoutDashboard, List } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useUIStore, type ViewMode } from "@/lib/stores";
import { cn } from "@/lib/utils";

export function ViewToggle() {
  const viewMode = useUIStore((s) => s.viewMode);
  const setViewMode = useUIStore((s) => s.setViewMode);

  const options: { value: ViewMode; icon: typeof LayoutDashboard; label: string }[] = [
    { value: "board", icon: LayoutDashboard, label: "Board" },
    { value: "list", icon: List, label: "List" },
  ];

  return (
    <div className="flex items-center rounded-md border border-border bg-muted p-0.5">
      {options.map((opt) => {
        const Icon = opt.icon;
        return (
          <Button
            key={opt.value}
            variant="ghost"
            size="sm"
            className={cn(
              "h-7 gap-1.5 rounded-sm px-2.5 text-xs",
              viewMode === opt.value
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
            onClick={() => setViewMode(opt.value)}
          >
            <Icon className="h-3.5 w-3.5" />
            {opt.label}
          </Button>
        );
      })}
    </div>
  );
}
