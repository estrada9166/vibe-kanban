"use client";

import { useState } from "react";
import { X, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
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
import type { CreateAgentInput } from "@/lib/types";

const CATEGORIES = [
  "engineering",
  "design",
  "management",
  "security",
  "devops",
  "documentation",
  "testing",
  "custom",
];

interface AgentFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (input: CreateAgentInput) => void;
  isPending?: boolean;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .trim();
}

export function AgentForm({ open, onOpenChange, onSubmit, isPending }: AgentFormProps) {
  const [displayName, setDisplayName] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [systemPrompt, setSystemPrompt] = useState("");
  const [defaultRole, setDefaultRole] = useState("");
  const [capInput, setCapInput] = useState("");
  const [capabilities, setCapabilities] = useState<string[]>([]);
  const [isPublic, setIsPublic] = useState(true);

  const handleDisplayNameChange = (value: string) => {
    setDisplayName(value);
    setName(slugify(value));
  };

  const addCapability = () => {
    const trimmed = capInput.trim();
    if (trimmed && !capabilities.includes(trimmed)) {
      setCapabilities([...capabilities, trimmed]);
      setCapInput("");
    }
  };

  const removeCapability = (cap: string) => {
    setCapabilities(capabilities.filter((c) => c !== cap));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName || !name || !description || !systemPrompt) return;
    onSubmit({
      name,
      display_name: displayName,
      description,
      system_prompt: systemPrompt,
      capabilities,
      default_role: defaultRole || undefined,
      category: category || undefined,
      is_public: isPublic,
    });
  };

  const reset = () => {
    setDisplayName("");
    setName("");
    setCategory("");
    setDescription("");
    setSystemPrompt("");
    setDefaultRole("");
    setCapInput("");
    setCapabilities([]);
    setIsPublic(true);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) reset();
        onOpenChange(v);
      }}
    >
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Create Agent</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Display Name</label>
            <Input
              value={displayName}
              onChange={(e) => handleDisplayNameChange(e.target.value)}
              placeholder="Lead Engineer"
              required
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Slug</label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="lead-engineer"
              required
              className="font-mono text-sm"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Category</label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger>
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat.charAt(0).toUpperCase() + cat.slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Description</label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what this agent does..."
              rows={2}
              required
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">System Prompt</label>
            <Textarea
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              placeholder="You are a..."
              rows={6}
              required
              className="font-mono text-sm"
            />
            <p className="text-xs text-muted-foreground">
              Supports markdown formatting.
            </p>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Default Role</label>
            <Input
              value={defaultRole}
              onChange={(e) => setDefaultRole(e.target.value)}
              placeholder="e.g. developer, reviewer"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Capabilities</label>
            <div className="flex gap-2">
              <Input
                value={capInput}
                onChange={(e) => setCapInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addCapability();
                  }
                }}
                placeholder="Type and press Enter"
                className="text-sm"
              />
              <Button type="button" size="icon" variant="outline" onClick={addCapability}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            {capabilities.length > 0 && (
              <div className="flex flex-wrap gap-1 pt-1">
                {capabilities.map((cap) => (
                  <Badge key={cap} variant="secondary" className="gap-1 text-xs">
                    {cap}
                    <button type="button" onClick={() => removeCapability(cap)}>
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="is_public"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              className="rounded border-border"
            />
            <label htmlFor="is_public" className="text-sm">
              Public (visible in gallery)
            </label>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Creating..." : "Create Agent"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
