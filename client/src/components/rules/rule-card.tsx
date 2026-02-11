"use client";

import { Trash2, ToggleLeft, ToggleRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatRelativeTime } from "@/lib/utils/formatters";
import { RULE_SEVERITIES } from "@/lib/utils/constants";
import type { Rule } from "@/lib/types";

interface RuleCardProps {
  rule: Rule;
  onToggle?: (id: string) => void;
  onDelete?: (id: string) => void;
}

export function RuleCard({ rule, onToggle, onDelete }: RuleCardProps) {
  const severity = RULE_SEVERITIES.find((s) => s.value === rule.severity);

  return (
    <Card className={`border bg-card ${!rule.is_active ? "opacity-50" : ""}`}>
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <div className="flex-1">
            <p className="text-sm leading-relaxed">{rule.content}</p>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              {severity && (
                <Badge variant="secondary" className={`${severity.color} text-[10px] px-1.5 py-0`}>
                  {severity.label}
                </Badge>
              )}
              {rule.category && (
                <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                  {rule.category}
                </Badge>
              )}
              <span className="text-[11px] text-muted-foreground">
                {formatRelativeTime(rule.created_at)}
              </span>
              {!rule.is_active && (
                <Badge variant="outline" className="text-[10px] px-1.5 py-0 text-muted-foreground">
                  Inactive
                </Badge>
              )}
            </div>
          </div>

          <div className="flex shrink-0 gap-1">
            {onToggle && (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 w-7 p-0"
                onClick={() => onToggle(rule.id)}
                title={rule.is_active ? "Deactivate" : "Activate"}
              >
                {rule.is_active ? (
                  <ToggleRight className="h-4 w-4 text-green-500" />
                ) : (
                  <ToggleLeft className="h-4 w-4 text-muted-foreground" />
                )}
              </Button>
            )}
            {onDelete && (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
                onClick={() => onDelete(rule.id)}
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
