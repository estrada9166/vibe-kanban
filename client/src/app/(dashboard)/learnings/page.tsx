"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { LearningList } from "@/components/learnings/learning-list";
import { LearningForm } from "@/components/learnings/learning-form";
import { LearningFilters } from "@/components/learnings/learning-filters";
import { useLearnings, useDeleteLearning } from "@/lib/hooks";
import { toast } from "sonner";

export default function LearningsPage() {
  const [learningFormOpen, setLearningFormOpen] = useState(false);

  const [search, setSearch] = useState("");
  const [tagFilter, setTagFilter] = useState("");
  const [activeTags, setActiveTags] = useState<string[]>([]);

  const { data: learningsData, isLoading: learningsLoading } = useLearnings({
    tags: activeTags.length > 0 ? activeTags : undefined,
  });
  const deleteLearning = useDeleteLearning();

  const handleDeleteLearning = (id: string) => {
    deleteLearning.mutate(id, {
      onSuccess: () => toast.success("Learning deleted"),
      onError: (err) => toast.error(err.message),
    });
  };

  const filteredLearnings = (learningsData?.data ?? []).filter((l) => {
    if (!search) return true;
    return l.content.toLowerCase().includes(search.toLowerCase());
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Learnings</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Learnings captured across your projects.
          </p>
        </div>
        <Button size="sm" onClick={() => setLearningFormOpen(true)}>
          <Plus className="mr-1.5 h-3.5 w-3.5" />
          Add Learning
        </Button>
      </div>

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

      <LearningForm open={learningFormOpen} onOpenChange={setLearningFormOpen} />
    </div>
  );
}
