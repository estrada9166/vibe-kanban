"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RULE_SEVERITIES } from "@/lib/utils/constants";
import { useCreateRule } from "@/lib/hooks";
import type { RuleSeverity } from "@/lib/types";
import { toast } from "sonner";

interface RuleFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function RuleForm({ open, onOpenChange }: RuleFormProps) {
  const createRule = useCreateRule();

  const [content, setContent] = useState("");
  const [category, setCategory] = useState("");
  const [severity, setSeverity] = useState<RuleSeverity>("info");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createRule.mutate(
      {
        content,
        category: category || undefined,
        severity,
      },
      {
        onSuccess: () => {
          toast.success("Rule created");
          onOpenChange(false);
          setContent("");
          setCategory("");
          setSeverity("info");
        },
        onError: (err) => toast.error(err.message),
      }
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Add Rule</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium">Rule Content</label>
            <Textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Describe the rule or constraint..."
              className="min-h-[100px]"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium">Category</label>
              <Input
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g. database, security"
                className="h-8 text-sm"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium">Severity</label>
              <Select value={severity} onValueChange={(v) => setSeverity(v as RuleSeverity)}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {RULE_SEVERITIES.map((s) => (
                    <SelectItem key={s.value} value={s.value}>
                      <span className={s.color}>{s.label}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!content.trim() || createRule.isPending}>
              {createRule.isPending ? "Creating..." : "Create Rule"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
