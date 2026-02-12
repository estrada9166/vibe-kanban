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
import { useAgentGallery, useCreateAgent, usePullAgent, useSpawnAgent, useSelectedProject } from "@/lib/hooks";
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

export default function AgentsPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [formOpen, setFormOpen] = useState(false);
  const [pullingId, setPullingId] = useState<string>();
  const [spawningId, setSpawningId] = useState<string>();

  const { data: agents, isLoading } = useAgentGallery();
  const { project } = useSelectedProject();
  const createAgent = useCreateAgent();
  const pullAgent = usePullAgent();
  const spawnAgent = useSpawnAgent();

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

  const handleSpawn = (id: string) => {
    if (!project) {
      toast.error("Select a project before spawning an agent runtime.");
      return;
    }

    setSpawningId(id);
    spawnAgent.mutate(
      {
        id,
        input: {
          project_id: project.id,
        },
      },
      {
        onSuccess: async (runtime) => {
          const claimPayload = JSON.stringify(runtime.startup.claim_next.body, null, 2);
          try {
            await navigator.clipboard.writeText(claimPayload);
            toast.success(`Spawned ${runtime.agent_identity}. Claim payload copied to clipboard.`);
          } catch {
            toast.success(`Spawned ${runtime.agent_identity}.`);
          }
          setSpawningId(undefined);
        },
        onError: (err) => {
          toast.error(err.message);
          setSpawningId(undefined);
        },
      }
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Agents</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Browse agent templates and generate prompts for your AI agents.
          </p>
          {project && (
            <p className="mt-1 text-xs text-muted-foreground/80">
              Spawn will target project: <span className="font-medium text-foreground">{project.name}</span>
            </p>
          )}
        </div>
        <Button size="sm" onClick={() => setFormOpen(true)}>
          <Plus className="mr-1.5 h-3.5 w-3.5" />
          Create Agent
        </Button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search agents..."
            className="h-9 pl-9"
          />
        </div>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="h-9 w-full sm:w-48">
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

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-52 rounded-lg" />
          ))}
        </div>
      ) : (
        <AgentTypeGrid
          agents={filtered}
          onPull={handlePull}
          onSpawn={handleSpawn}
          pullingId={pullingId}
          spawningId={spawningId}
        />
      )}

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
