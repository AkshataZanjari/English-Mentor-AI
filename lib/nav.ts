import { CheckCircle, PenTool, MessageSquare, UserPlus, BarChart3, LucideIcon } from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  sub?: boolean;
}

export const navLinks: NavItem[] = [
  { href: "/", label: "Check", icon: CheckCircle },
  { href: "/practice/rewrite", label: "Rewrite", icon: PenTool, sub: true },
  { href: "/practice/reply", label: "Smart Reply", icon: MessageSquare, sub: true },
  { href: "/practice/roleplay", label: "Role-play", icon: UserPlus, sub: true },
  { href: "/dashboard", label: "Dashboard", icon: BarChart3 },
];
