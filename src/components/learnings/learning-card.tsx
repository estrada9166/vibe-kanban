"use client";

import { Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownRenderer } from "@/components/shared/markdown-renderer";
import { formatRelativeTime } from "@/lib/utils/formatters";
import type { Learning } from "@/lib/types";

interface LearningCardProps {
  learning: Learning;
  onDelete?: (id: string) => void;
}

export function LearningCard({ learning, onDelete }: LearningCardProps) {
  return (
    <Card className="border border-border bg-card">
      <CardContent className="p-4">
        <MarkdownRenderer
          content={learning.content}
          className="text-sm"
        />

        <div className="mt-3 flex items-center justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {learning.tags.map((tag) => (
              <Badge key={tag} variant="secondary" className="text-[10px] px-1.5 py-0">
                {tag}
              </Badge>
            ))}
            {learning.source && (
              <span className="text-[11px] text-muted-foreground">
                via {learning.source}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] text-muted-foreground">
              {formatRelativeTime(learning.created_at)}
            </span>
            {onDelete && (
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive"
                onClick={() => onDelete(learning.id)}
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
