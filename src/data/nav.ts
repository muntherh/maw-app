import {
  BadgeCheck,
  Boxes,
  Building2,
  CalendarDays,
  ClipboardList,
  Compass,
  CreditCard,
  FileText,
  LayoutDashboard,
  MessagesSquare,
  Scale,
  ScrollText,
  Star,
  UserRound,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { DictKey } from "@/data/i18n";
import type { Role } from "@/context/StoreContext";

export type NavItem = { href: string; label: DictKey; icon: LucideIcon };

const client: NavItem[] = [
  { href: "/dashboard", label: "home", icon: LayoutDashboard },
  { href: "/explore", label: "explore", icon: Compass },
  { href: "/orders", label: "myorders", icon: ClipboardList },
  { href: "/messages", label: "conversations", icon: MessagesSquare },
  { href: "/account", label: "account", icon: UserRound },
  { href: "/policies", label: "policy", icon: ScrollText },
];

export const NAV: Record<Role, NavItem[]> = {
  client,
  requester: client,
  provider: [
    { href: "/provider", label: "providerDashboard", icon: LayoutDashboard },
    { href: "/provider/documents", label: "documents", icon: FileText },
    { href: "/provider/resources", label: "inventory", icon: Boxes },
    { href: "/provider/calendar", label: "calendar", icon: CalendarDays },
    { href: "/provider/orders", label: "providerOrders", icon: ClipboardList },
    { href: "/provider/settlements", label: "settlements", icon: Wallet },
    { href: "/provider/reviews", label: "providerReviews", icon: Star },
    { href: "/messages", label: "conversations", icon: MessagesSquare },
    { href: "/account", label: "account", icon: UserRound },
    { href: "/policies", label: "policy", icon: ScrollText },
  ],
  admin: [
    { href: "/admin", label: "adminDashboard", icon: LayoutDashboard },
    { href: "/admin/providers", label: "adminApprovals", icon: BadgeCheck },
    { href: "/admin/resources", label: "adminResources", icon: Building2 },
    { href: "/admin/users", label: "adminUsers", icon: Users },
    { href: "/admin/orders", label: "adminOrders", icon: ClipboardList },
    { href: "/admin/payments", label: "adminPayments", icon: CreditCard },
    { href: "/admin/disputes", label: "adminDisputes", icon: Scale },
    { href: "/policies", label: "policy", icon: ScrollText },
  ],
};

export const HOME: Record<Role, string> = { client: "/dashboard", requester: "/dashboard", provider: "/provider", admin: "/admin" };
