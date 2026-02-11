"use client";

import { LearningCard } from "./learning-card";
import type { Learning } from "@/lib/types";

interface LearningListProps {
  learnings: Learning[];
  onDelete?: (id: string) => void;
}

export function LearningList({ learnings, onDelete }: LearningListProps) {
  if (learnings.length === 0) {
    return (
      <div className="py-10 text-center">
        <p className="text-sm text-muted-foreground">No learnings found.</p>
        <p className="mt-1 text-xs text-muted-foreground/70">
          Capture knowledge from your work to help future agents.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {learnings.map((learning) => (
        <LearningCard
          key={learning.id}
          learning={learning}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
}
