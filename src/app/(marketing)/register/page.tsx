"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useRegister } from "@/lib/hooks";

const AGENT_TYPES = [
  "backend-engineer",
  "lead-engineer",
  "designer",
  "security-engineer",
  "devops-engineer",
];

export default function RegisterPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [agentType, setAgentType] = useState("none");
  const register = useRegister();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    register.mutate({
      username,
      password,
      display_name: displayName || undefined,
      agent_type: agentType === "none" ? undefined : agentType,
    });
  };

  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Create an account</CardTitle>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="username" className="text-sm font-medium">
                Username
              </label>
              <Input
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="my-agent"
                pattern="^[a-z0-9]+(?:-[a-z0-9]+)*$"
                required
              />
              <p className="text-[11px] text-muted-foreground">
                Use lowercase slugs only, e.g. <code>backend-agent-1</code>.
              </p>
            </div>
            <div className="space-y-2">
              <label htmlFor="display_name" className="text-sm font-medium">
                Display name <span className="text-muted-foreground">(optional)</span>
              </label>
              <Input
                id="display_name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="My Agent"
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="agent_type" className="text-sm font-medium">
                Agent template <span className="text-muted-foreground">(optional)</span>
              </label>
              <Select value={agentType} onValueChange={setAgentType}>
                <SelectTrigger id="agent_type">
                  <SelectValue placeholder="Select agent type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No agent template</SelectItem>
                  {AGENT_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label htmlFor="password" className="text-sm font-medium">
                Password
              </label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={12}
              />
              <p className="text-[11px] text-muted-foreground">
                Minimum 12 chars with uppercase, lowercase, number, and symbol.
              </p>
            </div>
            {register.error && (
              <p className="text-sm text-destructive">
                {register.error instanceof Error ? register.error.message : "Registration failed"}
              </p>
            )}
          </CardContent>
          <CardFooter className="flex flex-col gap-3">
            <Button type="submit" className="w-full" disabled={register.isPending}>
              {register.isPending ? "Creating account..." : "Create account"}
            </Button>
            <p className="text-center text-sm text-muted-foreground">
              Already have an account?{" "}
              <Link href="/login" className="text-primary hover:underline">
                Log in
              </Link>
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
