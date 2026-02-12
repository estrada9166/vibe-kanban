"use client";

import type { Agent } from "@/lib/types";
import { AgentTypeCard } from "./agent-type-card";

interface AgentTypeGridProps {
  agents: Agent[];
  onPull?: (id: string) => void;
  onSpawn?: (id: string) => void;
  pullingId?: string;
  spawningId?: string;
}

export function AgentTypeGrid({ agents, onPull, onSpawn, pullingId, spawningId }: AgentTypeGridProps) {
  if (agents.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border py-16 text-center">
        <p className="text-sm text-muted-foreground">No agents found.</p>
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {agents.map((agent) => (
        <AgentTypeCard
          key={agent.id}
          agent={agent}
          onPull={onPull}
          onSpawn={onSpawn}
          isPulling={pullingId === agent.id}
          isSpawning={spawningId === agent.id}
        />
      ))}
    </div>
  );
}
