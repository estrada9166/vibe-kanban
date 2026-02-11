"use client";

import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

interface LearningFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  tagFilter: string;
  onTagFilterChange: (value: string) => void;
  activeTags: string[];
  onAddTag: (tag: string) => void;
  onRemoveTag: (tag: string) => void;
}

export function LearningFilters({
  search,
  onSearchChange,
  tagFilter,
  onTagFilterChange,
  activeTags,
  onAddTag,
  onRemoveTag,
}: LearningFiltersProps) {
  const handleTagKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && tagFilter.trim()) {
      e.preventDefault();
      onAddTag(tagFilter.trim().toLowerCase());
      onTagFilterChange("");
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          placeholder="Search learnings..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="h-8 w-48 text-sm"
        />
        <Input
          placeholder="Filter by tag..."
          value={tagFilter}
          onChange={(e) => onTagFilterChange(e.target.value)}
          onKeyDown={handleTagKeyDown}
          className="h-8 w-36 text-sm"
        />
      </div>
      {activeTags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {activeTags.map((tag) => (
            <Badge key={tag} variant="secondary" className="gap-1 text-xs">
              {tag}
              <button onClick={() => onRemoveTag(tag)}>
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
          <Button
            variant="ghost"
            size="sm"
            className="h-5 px-1.5 text-[10px]"
            onClick={() => activeTags.forEach(onRemoveTag)}
          >
            Clear all
          </Button>
        </div>
      )}
    </div>
  );
}
