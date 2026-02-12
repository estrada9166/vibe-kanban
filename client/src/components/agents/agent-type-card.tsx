"use client";

import Link from "next/link";
import { Bot, Download, Rocket } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Agent } from "@/lib/types";

interface AgentTypeCardProps {
  agent: Agent;
  onPull?: (id: string) => void;
  onSpawn?: (id: string) => void;
  isSpawning?: boolean;
  isPulling?: boolean;
}

export function AgentTypeCard({ agent, onPull, onSpawn, isPulling, isSpawning }: AgentTypeCardProps) {
  return (
    <Card className="group border border-border bg-card transition-colors hover:border-primary/30">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
            <Bot className="h-4 w-4 text-primary" />
          </div>
          {agent.category && (
            <Badge variant="secondary" className="text-[10px]">
              {agent.category}
            </Badge>
          )}
        </div>
        <CardTitle className="mt-2 text-sm">{agent.display_name}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 pt-0">
        <p className="line-clamp-2 text-xs text-muted-foreground leading-relaxed">
          {agent.description}
        </p>
        {agent.capabilities.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {agent.capabilities.slice(0, 4).map((cap) => (
              <Badge key={cap} variant="secondary" className="text-[10px] px-1.5 py-0">
                {cap}
              </Badge>
            ))}
            {agent.capabilities.length > 4 && (
              <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                +{agent.capabilities.length - 4}
              </Badge>
            )}
          </div>
        )}
        <div className="flex items-center justify-between pt-1">
          <span className="text-[11px] text-muted-foreground">
            Pulled {agent.usage_count} times
          </span>
          <div className="flex gap-1.5">
            <Button variant="outline" size="sm" className="h-7 text-xs" asChild>
              <Link href={`/agents/${agent.id}`}>View</Link>
            </Button>
            {onSpawn && (
              <Button
                variant="outline"
                size="sm"
                className="h-7 text-xs"
                onClick={() => onSpawn(agent.id)}
                disabled={isSpawning}
              >
                <Rocket className="mr-1 h-3 w-3" />
                Spawn
              </Button>
            )}
            {onPull && (
              <Button
                size="sm"
                className="h-7 text-xs"
                onClick={() => onPull(agent.id)}
                disabled={isPulling}
              >
                <Download className="mr-1 h-3 w-3" />
                Pull
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
