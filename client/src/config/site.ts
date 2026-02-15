import {
  LayoutDashboard,
  Users,
  BookOpen,
  BookText,
  ShieldCheck,
  Settings,
  Lightbulb,
  type LucideIcon,
} from "lucide-react";

export const siteConfig = {
  name: "Agentic Manager",
  description: "AI-native project management for agentic teams",
  url: "https://agenticmanager.io",
};

export interface NavItem {
  title: string;
  href: string;
  icon: LucideIcon;
  badge?: string;
}

export const dashboardNav: NavItem[] = [
  { title: "Board", href: "/board", icon: LayoutDashboard },
  { title: "Agents", href: "/agents", icon: Users },
  { title: "Context", href: "/context", icon: BookText },
  { title: "Learnings", href: "/learnings", icon: Lightbulb },
  { title: "Rules", href: "/rules", icon: ShieldCheck },
  { title: "Docs", href: "/docs", icon: BookOpen },
  { title: "Settings", href: "/settings", icon: Settings },
];

export const marketingNav = [
  { title: "Features", href: "/#features" },
  { title: "Docs", href: "/docs" },
];
