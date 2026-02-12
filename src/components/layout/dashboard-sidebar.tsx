"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { dashboardNav, siteConfig } from "@/config/site";
import { Separator } from "@/components/ui/separator";
import { ProjectSelector } from "@/components/projects/project-selector";
import { CreateProjectDialog } from "@/components/projects/create-project-dialog";

export function DashboardSidebar() {
  const pathname = usePathname();
  const [createProjectOpen, setCreateProjectOpen] = useState(false);

  return (
    <aside className="hidden h-screen w-56 flex-col border-r border-border bg-sidebar md:flex">
      <div className="flex h-14 items-center justify-between border-b border-border px-3">
        <Link href="/board" className="flex items-center gap-2 font-semibold text-sm">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-xs font-bold text-primary-foreground">
            VK
          </div>
          <span className="truncate">{siteConfig.name}</span>
        </Link>
      </div>

      <div className="border-b border-border p-2">
        <ProjectSelector collapsed={false} onNewProject={() => setCreateProjectOpen(true)} />
      </div>

      <nav className="flex flex-1 flex-col gap-1 p-2">
        {dashboardNav.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-accent text-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.title}</span>
            </Link>
          );
        })}
      </nav>

      <Separator />
      <div className="p-2">
        <p className="px-3 py-2 text-xs text-muted-foreground">
          Cmd+K for search
        </p>
      </div>

      <CreateProjectDialog open={createProjectOpen} onOpenChange={setCreateProjectOpen} />
    </aside>
  );
}
