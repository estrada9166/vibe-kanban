"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RULE_SEVERITIES } from "@/lib/utils/constants";
import type { RuleSeverity } from "@/lib/types";

interface RuleFiltersProps {
  category: string;
  onCategoryChange: (value: string) => void;
  severity: RuleSeverity | "";
  onSeverityChange: (value: RuleSeverity | "") => void;
  activeOnly: boolean;
  onActiveOnlyChange: (value: boolean) => void;
}

export function RuleFilters({
  category,
  onCategoryChange,
  severity,
  onSeverityChange,
  activeOnly,
  onActiveOnlyChange,
}: RuleFiltersProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Input
        placeholder="Category..."
        value={category}
        onChange={(e) => onCategoryChange(e.target.value)}
        className="h-8 w-36 text-sm"
      />
      <Select
        value={severity || "all"}
        onValueChange={(v) => onSeverityChange(v === "all" ? "" : (v as RuleSeverity))}
      >
        <SelectTrigger className="h-8 w-32 text-xs">
          <SelectValue placeholder="Severity" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All</SelectItem>
          {RULE_SEVERITIES.map((s) => (
            <SelectItem key={s.value} value={s.value}>
              <span className={s.color}>{s.label}</span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button
        variant={activeOnly ? "secondary" : "outline"}
        size="sm"
        className="h-8 text-xs"
        onClick={() => onActiveOnlyChange(!activeOnly)}
      >
        {activeOnly ? "Active only" : "All rules"}
      </Button>
    </div>
  );
}
