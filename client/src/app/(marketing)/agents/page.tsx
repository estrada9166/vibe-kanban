"use client";

import { useState, useMemo } from "react";
import { Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { AgentTypeGrid } from "@/components/agents/agent-type-grid";
import { AgentForm } from "@/components/agents/agent-form";
import { useAgentGallery, useCreateAgent, usePullAgent } from "@/lib/hooks";
import { useAuthStore } from "@/lib/stores";
import { toast } from "sonner";

const CATEGORIES = [
  { value: "all", label: "All Categories" },
  { value: "engineering", label: "Engineering" },
  { value: "design", label: "Design" },
  { value: "management", label: "Management" },
  { value: "security", label: "Security" },
  { value: "devops", label: "DevOps" },
  { value: "documentation", label: "Documentation" },
  { value: "testing", label: "Testing" },
  { value: "custom", label: "Custom" },
];

export default function AgentsGalleryPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [formOpen, setFormOpen] = useState(false);
  const [pullingId, setPullingId] = useState<string>();

  const token = useAuthStore((s) => s.token);
  const { data: agents, isLoading } = useAgentGallery();
  const createAgent = useCreateAgent();
  const pullAgent = usePullAgent();

  const filtered = useMemo(() => {
    if (!agents) return [];
    return agents.filter((a) => {
      if (category !== "all" && a.category !== category) return false;
      if (search) {
        const q = search.toLowerCase();
        return (
          a.display_name.toLowerCase().includes(q) ||
          a.description.toLowerCase().includes(q) ||
          a.capabilities.some((c) => c.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [agents, category, search]);

  const handlePull = (id: string) => {
    setPullingId(id);
    pullAgent.mutate(id, {
      onSuccess: () => {
        toast.success("Agent pulled successfully");
        setPullingId(undefined);
      },
      onError: (err) => {
        toast.error(err.message);
        setPullingId(undefined);
      },
    });
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Agent Gallery</h1>
          <p className="mt-1 text-muted-foreground">
            LLM-optimized role definitions. Create, share, and pull agents for your AI workflows.
          </p>
        </div>
        {token && (
          <Button onClick={() => setFormOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Create Agent
          </Button>
        )}
      </div>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search agents..."
            className="pl-9"
          />
        </div>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CATEGORIES.map((cat) => (
              <SelectItem key={cat.value} value={cat.value}>
                {cat.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="mt-8">
        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-52 rounded-lg" />
            ))}
          </div>
        ) : (
          <AgentTypeGrid
            agents={filtered}
            onPull={token ? handlePull : undefined}
            pullingId={pullingId}
          />
        )}
      </div>

      <AgentForm
        open={formOpen}
        onOpenChange={setFormOpen}
        onSubmit={(input) =>
          createAgent.mutate(input, {
            onSuccess: () => {
              toast.success("Agent created successfully");
              setFormOpen(false);
            },
            onError: (err) => toast.error(err.message),
          })
        }
        isPending={createAgent.isPending}
      />
    </div>
  );
}
