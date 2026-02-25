import Link from "next/link";
import { siteConfig } from "@/config/site";

export function MarketingFooter() {
  return (
    <footer className="border-t border-border bg-background">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <div className="flex h-5 w-5 items-center justify-center rounded bg-primary text-[10px] font-bold text-primary-foreground">
            AM
          </div>
          <span>&copy; {new Date().getFullYear()} {siteConfig.name}</span>
        </div>
        <nav className="flex items-center gap-6">
          <Link
            href="/docs"
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            Documents
          </Link>
          <Link
            href="/agents"
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            Agents
          </Link>
        </nav>
      </div>
    </footer>
  );
}
