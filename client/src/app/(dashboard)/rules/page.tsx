"use client";

import { useState } from "react";
import { Plus, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { RuleCard } from "@/components/rules/rule-card";
import { RuleForm } from "@/components/rules/rule-form";
import { RuleFilters } from "@/components/rules/rule-filters";
import { useRules, useUpdateRule, useDeleteRule } from "@/lib/hooks";
import { toast } from "sonner";
import type { RuleSeverity } from "@/lib/types";

export default function RulesPage() {
  const [ruleFormOpen, setRuleFormOpen] = useState(false);
  const [category, setCategory] = useState("");
  const [severity, setSeverity] = useState<RuleSeverity | "">("");
  const [activeOnly, setActiveOnly] = useState(false);

  const { data: rulesData, isLoading } = useRules({
    category: category || undefined,
    severity: severity || undefined,
    is_active: activeOnly ? true : undefined,
  });
  const updateRule = useUpdateRule();
  const deleteRule = useDeleteRule();

  const handleToggleRule = (id: string) => {
    const rule = rulesData?.data?.find((r) => r.id === id);
    if (rule) {
      updateRule.mutate(
        { id, input: { is_active: !rule.is_active } },
        {
          onSuccess: () => toast.success(rule.is_active ? "Rule deactivated" : "Rule activated"),
          onError: (err) => toast.error(err.message),
        }
      );
    }
  };

  const handleDeleteRule = (id: string) => {
    deleteRule.mutate(id, {
      onSuccess: () => toast.success("Rule deleted"),
      onError: (err) => toast.error(err.message),
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Rules</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Define constraints and guidelines for agent behavior.
          </p>
        </div>
        <Button size="sm" onClick={() => setRuleFormOpen(true)}>
          <Plus className="mr-1.5 h-3.5 w-3.5" />
          Add Rule
        </Button>
      </div>

      <RuleFilters
        category={category}
        onCategoryChange={setCategory}
        severity={severity}
        onSeverityChange={setSeverity}
        activeOnly={activeOnly}
        onActiveOnlyChange={setActiveOnly}
      />

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      ) : (rulesData?.data?.length ?? 0) === 0 ? (
        <div className="py-10 text-center">
          <p className="text-sm text-muted-foreground">No rules found.</p>
          <p className="mt-1 text-xs text-muted-foreground/70">
            Define rules to guide agent behavior and enforce best practices.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {rulesData?.data?.map((rule) => (
            <RuleCard
              key={rule.id}
              rule={rule}
              onToggle={handleToggleRule}
              onDelete={handleDeleteRule}
            />
          ))}
        </div>
      )}

      <RuleForm open={ruleFormOpen} onOpenChange={setRuleFormOpen} />
    </div>
  );
}
