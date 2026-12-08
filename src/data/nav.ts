import {
  BadgeCheck,
  BarChart3,
  Boxes,
  Building2,
  CalendarDays,
  ClipboardList,
  Compass,
  CreditCard,
  FileText,
  History,
  LayoutDashboard,
  MessagesSquare,
  Scale,
  ScrollText,
  Settings2,
  Sparkles,
  Star,
  UserRound,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { needsAction } from "@/lib/domain/selectors";
import type { Role, StoreState } from "@/lib/domain/types";

type T = { ar: string; en: string };

export type NavItem = {
  href: string;
  label: T;
  /** اسم قصير لشريط التبويبات السفلي على الجوال (المساحة ضيقة) */
  short?: T;
  icon: LucideIcon;
  /** عدد يحتاج انتباه هذا الدور — يظهر كشارة بجانب العنصر */
  badge?: (s: StoreState) => number;
  /** مسارات إضافية تُعتبر جزءاً من هذا القسم */
  match?: string[];
};

export type NavGroup = { label: T; items: NavItem[] };

const account: NavGroup = {
  label: { ar: "الحساب", en: "Account" },
  items: [
    { href: "/account", label: { ar: "حسابي", en: "My account" }, short: { ar: "حسابي", en: "Account" }, icon: UserRound },
    { href: "/policies", label: { ar: "نطاق النسخة التجريبية", en: "Demo scope" }, icon: ScrollText },
  ],
};

const messages: NavItem = { href: "/messages", label: { ar: "المحادثات", en: "Messages" }, icon: MessagesSquare };

export const NAV: Record<Role, NavGroup[]> = {
  client: [
    {
      label: { ar: "مساحة العميل", en: "Customer" },
      items: [
        { href: "/dashboard", label: { ar: "الرئيسية", en: "Home" }, icon: LayoutDashboard },
        { href: "/assistant", label: { ar: "المساعد الذكي", en: "Smart assistant" }, short: { ar: "المساعد", en: "Assistant" }, icon: Sparkles },
        { href: "/explore", label: { ar: "استكشف الموارد", en: "Browse resources" }, short: { ar: "استكشاف", en: "Explore" }, icon: Compass, match: ["/resources"] },
        { href: "/orders", label: { ar: "طلباتي", en: "My requests" }, icon: ClipboardList, badge: (s) => needsAction(s, "client").length },
        messages,
      ],
    },
    account,
  ],
  provider: [
    {
      label: { ar: "العمليات", en: "Operations" },
      items: [
        { href: "/provider", label: { ar: "نظرة عامة", en: "Overview" }, icon: LayoutDashboard },
        {
          href: "/provider/orders",
          label: { ar: "الطلبات", en: "Requests" },
          icon: ClipboardList,
          match: ["/orders"],
          badge: (s) => s.orders.filter((o) => o.providerId === s.session.providerId && o.status === "pending_provider").length,
        },
        { href: "/provider/calendar", label: { ar: "التقويم", en: "Calendar" }, icon: CalendarDays },
        messages,
      ],
    },
    {
      label: { ar: "الأعمال", en: "Business" },
      items: [
        { href: "/provider/resources", label: { ar: "خدماتي", en: "My services" }, icon: Boxes },
        { href: "/provider/documents", label: { ar: "الوثائق والاعتماد", en: "Documents" }, icon: FileText },
        { href: "/provider/settlements", label: { ar: "التسويات", en: "Settlements" }, icon: Wallet },
        { href: "/provider/reviews", label: { ar: "التقييمات", en: "Reviews" }, icon: Star },
      ],
    },
    account,
  ],
  admin: [
    {
      label: { ar: "التحكم", en: "Control" },
      items: [
        { href: "/admin", label: { ar: "نظرة عامة", en: "Overview" }, icon: LayoutDashboard },
        { href: "/admin/orders", label: { ar: "الطلبات", en: "Orders" }, icon: ClipboardList, match: ["/orders"] },
        { href: "/admin/disputes", label: { ar: "الشكاوى والاسترداد", en: "Disputes" }, short: { ar: "الشكاوى", en: "Disputes" }, icon: Scale, badge: (s) => s.disputes.filter((d) => d.status === "pending").length },
        { href: "/admin/payments", label: { ar: "المدفوعات", en: "Payments" }, icon: CreditCard },
      ],
    },
    {
      label: { ar: "الشبكة", en: "Network" },
      items: [
        { href: "/admin/providers", label: { ar: "المزودون", en: "Providers" }, icon: BadgeCheck, badge: (s) => s.providers.filter((p) => p.doc === "submitted" && p.status === "pending").length },
        { href: "/admin/resources", label: { ar: "الموارد", en: "Resources" }, icon: Building2, badge: (s) => s.resources.filter((r) => r.status === "pending").length },
        { href: "/admin/users", label: { ar: "المستخدمون", en: "Users" }, icon: Users },
      ],
    },
    {
      label: { ar: "التحليلات", en: "Insights" },
      items: [
        { href: "/admin/reports", label: { ar: "التقارير", en: "Reports" }, icon: BarChart3 },
        { href: "/admin/audit", label: { ar: "سجل النشاط", en: "Activity log" }, icon: History },
        { href: "/admin/settings", label: { ar: "إعدادات المنصة", en: "Platform settings" }, icon: Settings2 },
      ],
    },
  ],
};

/** أهم أربعة أقسام لكل دور — شريط التنقل السفلي على الجوال */
export const MOBILE_TABS: Record<Role, string[]> = {
  client: ["/dashboard", "/assistant", "/explore", "/orders"],
  provider: ["/provider", "/provider/orders", "/provider/calendar", "/messages"],
  admin: ["/admin", "/admin/orders", "/admin/providers", "/admin/disputes"],
};

export const HOME: Record<Role, string> = { client: "/dashboard", provider: "/provider", admin: "/admin" };

export const allItems = (role: Role) => NAV[role].flatMap((g) => g.items);

const ROOTS = new Set(["/dashboard", "/provider", "/admin"]);

export function isActive(path: string, item: NavItem) {
  if (ROOTS.has(item.href)) return path === item.href;
  const hit = (h: string) => path === h || path.startsWith(h + "/");
  return hit(item.href) || (item.match ?? []).some(hit);
}

/** أي قسم ينتمي إليه المسار الحالي لهذا الدور */
export function currentItem(role: Role, path: string) {
  return allItems(role).find((i) => isActive(path, i));
}

/** أي مساحة عمل يتطلبها المسار (للمسارات الخاصة بالمزود أو الإدارة) */
export function workspaceFor(path: string): Role | null {
  if (path === "/admin" || path.startsWith("/admin/")) return "admin";
  if (path === "/provider" || path.startsWith("/provider/")) return "provider";
  if (["/dashboard", "/assistant", "/explore", "/resources"].some((p) => path === p || path.startsWith(p + "/"))) return "client";
  return null;
}
