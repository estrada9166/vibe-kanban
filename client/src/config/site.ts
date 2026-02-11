import {
  LayoutDashboard,
  Users,
  ListTodo,
  BookOpen,
  ShieldCheck,
  Settings,
  Lightbulb,
  type LucideIcon,
} from "lucide-react";

export const siteConfig = {
  name: "Vibe Kanban",
  description: "AI-native project management for agentic teams",
  url: "https://vibe-kanban.dev",
};

export interface NavItem {
  title: string;
  href: string;
  icon: LucideIcon;
  badge?: string;
}

export const dashboardNav: NavItem[] = [
  { title: "Board", href: "/board", icon: LayoutDashboard },
  { title: "List", href: "/list", icon: ListTodo },
  { title: "Agents", href: "/agents", icon: Users },
  { title: "Learnings", href: "/learnings", icon: Lightbulb },
  { title: "Rules", href: "/rules", icon: ShieldCheck },
  { title: "Docs", href: "/docs", icon: BookOpen },
  { title: "Settings", href: "/settings", icon: Settings },
];

export const marketingNav = [
  { title: "Features", href: "/#features" },
  { title: "Agents", href: "/agents" },
  { title: "Docs", href: "/docs" },
];
