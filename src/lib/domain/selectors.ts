import { ACTIVE_STATUSES, can } from "./rules.ts";
import type { Activity, ActivityType, Order, Role, StoreState } from "./types.ts";

/*
  ما يراه كل دور — نفس القواعد التي ستصبح سياسات أمان الصفوف (RLS) في قاعدة البيانات:
  العميل يرى طلباته، المزود يرى طلبات موارده فقط، والإدارة ترى الكل.
  (العرض التجريبي فيه عميل واحد، فطلبات العميل = كل الطلبات.)
*/

export function visibleOrders(s: StoreState, role: Role = s.session.role): Order[] {
  if (role === "provider") return s.orders.filter((o) => o.providerId === s.session.providerId);
  return s.orders;
}

const CLIENT_TYPES: ActivityType[] = ["order.accepted", "order.rejected", "order.completed", "order.refunded", "message.sent", "dispute.resolved", "dispute.declined"];
const PROVIDER_TYPES: ActivityType[] = [
  "order.created", "order.paid", "order.cancelled", "order.refund_requested", "order.reviewed", "message.sent", "dispute.opened",
  "provider.approved", "provider.rejected", "provider.suspended", "resource.approved", "resource.rejected", "resource.suspended",
];
const ADMIN_TYPES: ActivityType[] = ["provider.registered", "provider.document_submitted", "resource.created", "resource.updated", "order.refund_requested", "dispute.opened"];

/** إشعارات الدور الحالي: أحداث قام بها طرف آخر وتعني هذا الدور */
export function notificationsFor(s: StoreState, role: Role = s.session.role): Activity[] {
  return s.events.filter((e) => {
    if (e.actor === role) return false;
    if (role === "client") return CLIENT_TYPES.includes(e.type);
    if (role === "provider") return e.providerId === s.session.providerId && PROVIDER_TYPES.includes(e.type);
    return ADMIN_TYPES.includes(e.type);
  });
}

export function unreadCount(s: StoreState, role: Role = s.session.role) {
  const seen = Date.parse(s.session.seen[role] ?? "") || 0;
  return notificationsFor(s, role).filter((e) => Date.parse(e.at) > seen).length;
}

/** طلبات تنتظر إجراءً من هذا الدور تحديداً — أساس «يحتاج انتباهك» في كل لوحة */
export function needsAction(s: StoreState, role: Role = s.session.role): Order[] {
  return visibleOrders(s, role).filter((o) => {
    if (role === "client") return o.status === "awaiting_payment" || can(o, "rate", "client");
    if (role === "provider") return o.status === "pending_provider" || o.status === "in_progress";
    return o.status === "refund_pending";
  });
}

export const isActive = (o: Order) => ACTIVE_STATUSES.includes(o.status);

export function lastMessage(s: StoreState, orderId: string) {
  const list = s.messages[orderId];
  return list?.length ? list[list.length - 1] : undefined;
}
