"use client";

import { useState } from "react";
import { Plus, Lightbulb } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { LearningList } from "@/components/learnings/learning-list";
import { LearningForm } from "@/components/learnings/learning-form";
import { LearningFilters } from "@/components/learnings/learning-filters";
import { RuleCard } from "@/components/rules/rule-card";
import { RuleForm } from "@/components/rules/rule-form";
import { RuleFilters } from "@/components/rules/rule-filters";
import { useLearnings, useDeleteLearning, useRules, useUpdateRule, useDeleteRule } from "@/lib/hooks";
import { toast } from "sonner";
import type { RuleSeverity } from "@/lib/types";

export default function LearningsPage() {
  const [learningFormOpen, setLearningFormOpen] = useState(false);
  const [ruleFormOpen, setRuleFormOpen] = useState(false);

  // Learning filters
  const [search, setSearch] = useState("");
  const [tagFilter, setTagFilter] = useState("");
  const [activeTags, setActiveTags] = useState<string[]>([]);

  // Rule filters
  const [ruleCategory, setRuleCategory] = useState("");
  const [ruleSeverity, setRuleSeverity] = useState<RuleSeverity | "">("");
  const [ruleActiveOnly, setRuleActiveOnly] = useState(false);

  const { data: learningsData, isLoading: learningsLoading } = useLearnings({
    tags: activeTags.length > 0 ? activeTags : undefined,
  });
  const deleteLearning = useDeleteLearning();

  const { data: rulesData, isLoading: rulesLoading } = useRules({
    category: ruleCategory || undefined,
    severity: ruleSeverity || undefined,
    is_active: ruleActiveOnly ? true : undefined,
  });
  const updateRule = useUpdateRule();
  const deleteRule = useDeleteRule();

  const handleDeleteLearning = (id: string) => {
    deleteLearning.mutate(id, {
      onSuccess: () => toast.success("Learning deleted"),
      onError: (err) => toast.error(err.message),
    });
  };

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

  // Client-side search filter for learnings
  const filteredLearnings = (learningsData?.data ?? []).filter((l) => {
    if (!search) return true;
    return l.content.toLowerCase().includes(search.toLowerCase());
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Knowledge Base</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Learnings and rules captured across your projects.
          </p>
        </div>
      </div>

      <Tabs defaultValue="learnings">
        <div className="flex items-center justify-between">
          <TabsList>
            <TabsTrigger value="learnings" className="text-xs">
              <Lightbulb className="mr-1.5 h-3 w-3" />
              Learnings
            </TabsTrigger>
            <TabsTrigger value="rules" className="text-xs">
              Rules
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="learnings" className="mt-4 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <LearningFilters
              search={search}
              onSearchChange={setSearch}
              tagFilter={tagFilter}
              onTagFilterChange={setTagFilter}
              activeTags={activeTags}
              onAddTag={(tag) => {
                if (!activeTags.includes(tag)) setActiveTags([...activeTags, tag]);
              }}
              onRemoveTag={(tag) => setActiveTags(activeTags.filter((t) => t !== tag))}
            />
            <Button size="sm" className="shrink-0" onClick={() => setLearningFormOpen(true)}>
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              Add Learning
            </Button>
          </div>

          {learningsLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-24 w-full" />
              ))}
            </div>
          ) : (
            <LearningList
              learnings={filteredLearnings}
              onDelete={handleDeleteLearning}
            />
          )}
        </TabsContent>

        <TabsContent value="rules" className="mt-4 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <RuleFilters
              category={ruleCategory}
              onCategoryChange={setRuleCategory}
              severity={ruleSeverity}
              onSeverityChange={setRuleSeverity}
              activeOnly={ruleActiveOnly}
              onActiveOnlyChange={setRuleActiveOnly}
            />
            <Button size="sm" className="shrink-0" onClick={() => setRuleFormOpen(true)}>
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              Add Rule
            </Button>
          </div>

          {rulesLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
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
        </TabsContent>
      </Tabs>

      <LearningForm open={learningFormOpen} onOpenChange={setLearningFormOpen} />
      <RuleForm open={ruleFormOpen} onOpenChange={setRuleFormOpen} />
    </div>
  );
}
