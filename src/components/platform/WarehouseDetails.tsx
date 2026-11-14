"use client";
import Image from "next/image";
import { useState } from "react";
import { CategoryTile } from "@/components/brand";
import { Button, ButtonLink } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";
import { useStore } from "@/context/StoreContext";
import { useClientFlows } from "./orders";
import { validCoordinates, validPhotoUrl } from "@/lib/domain/discovery";
import type { Resource } from "@/lib/domain/types";

export function ResourcePhoto({ r, className = "h-48", gallery = true }: { r: Resource; className?: string; gallery?: boolean }) {
  const { L, pick } = useLang();
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState<string[]>([]);
  const photos = r.photos?.filter(p => validPhotoUrl(p.url) && !failed.includes(p.url)) ?? [];
  const photo = photos[index] ?? photos[0];
  if (!photo) return <CategoryTile type={r.type} seed={r.id} className={className} />;
  return <div className={`relative overflow-hidden bg-navy-50 ${className}`}>
    <Image src={photo.url} alt={`${L(r)} — ${photo.kind === "ai" ? pick("صورة توضيحية مولدة", "AI illustration") : pick("صورة مقدمة من المزود", "Provider photo")}`} fill unoptimized sizes="(max-width: 768px) 100vw, 50vw" className="object-cover" onError={() => setFailed(x => [...x, photo.url])} />
    <span className="absolute bottom-3 start-3 rounded-lg bg-navy-900/90 px-3 py-1 text-xs text-white">{photo.kind === "ai" ? pick("صورة توضيحية بالذكاء الاصطناعي", "AI-generated illustration") : pick("صورة حقيقية بحسب المزود", "Real photo, supplied by provider")}</span>
    {gallery && photos.length > 1 && <div className="absolute top-3 end-3 flex gap-1">{photos.map((p, i) => <button key={p.url + i} type="button" onClick={() => setIndex(i)} aria-label={pick(`صورة ${i + 1}`, `Photo ${i + 1}`)} aria-pressed={i === index} className={`grid size-8 place-items-center rounded-full ${i === index ? "bg-teal-600 text-white" : "bg-white text-ink"}`}>{i + 1}</button>)}</div>}
  </div>;
}
export function WarehouseFacts({ r }: { r: Resource }) {
  const { pick } = useLang();
  if (r.type !== "storage") return null;
  if (!r.warehouse) return <p className="my-3 text-xs text-muted">{pick("المساحة: لم يحددها المزود بعد", "Area: not supplied yet")}</p>;
  return <dl className="my-4 grid grid-cols-2 gap-3 rounded-xl bg-canvas p-3 text-sm">
    <div><dt className="text-muted">{pick("المساحة الكلية", "Total area")}</dt><dd className="mt-1 font-bold">{r.warehouse.totalArea.toLocaleString()} {pick("م²", "m²")}</dd></div>
    <div><dt className="text-muted">{pick("المساحة المتاحة", "Available area")}</dt><dd className="mt-1 font-bold text-teal-700">{r.warehouse.availableArea.toLocaleString()} {pick("م²", "m²")}</dd></div>
  </dl>;
}
export function ResourceLocation({ r }: { r: Resource }) {
  const { pick } = useLang();
  if (!validCoordinates(r.coordinates)) return <p className="mt-4 text-sm text-muted">{pick("لم يضف المزود إحداثيات الموقع بعد.", "The provider has not supplied coordinates yet.")}</p>;
  const { lat, lng } = r.coordinates;
  return <div className="mt-6 space-y-3">
    <h2 className="font-bold">{pick("موقع الخدمة", "Service location")}</h2>
    {r.id.startsWith("demo-") && <p className="text-xs text-muted">{pick("موقع تقريبي لعرض تجريبي، وليس عنوان مستودع حقيقي.", "Approximate demo location, not an actual warehouse address.")}</p>}
    <iframe loading="lazy" title={pick("خريطة موقع الخدمة", "Service location map")} className="h-56 w-full rounded-xl border border-line" referrerPolicy="no-referrer" src={`https://www.openstreetmap.org/export/embed.html?bbox=${lng-.015},${lat-.01},${lng+.015},${lat+.01}&layer=mapnik&marker=${lat},${lng}`} />
    <a href={`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`} target="_blank" rel="noopener noreferrer" className="inline-block text-sm font-semibold text-teal-700">{pick("فتح الموقع في الخرائط ↗", "Open in Maps ↗")}</a>
  </div>;
}
export function ServiceFeedback({ r }: { r: Resource }) {
  const { orders, session } = useStore();
  const { pick, date } = useLang();
  const flows = useClientFlows();
  const reviews = orders.filter(o => o.resourceId === r.id && o.status === "completed" && o.review >= 1 && o.review <= 5);
  const eligible = orders.filter(o => o.resourceId === r.id && o.status === "completed" && !o.review);
  return <section className="mt-8 border-t border-line pt-6">
    <h2 className="font-bold">{pick("تقييمات وملاحظات هذه الخدمة", "Reviews and feedback for this service")}</h2>
    <p className="mt-2 text-xs text-muted">{pick("تقييم واحد لكل طلب مكتمل. البيانات هنا تجريبية ومحفوظة في هذا المتصفح.", "One review per completed order. Demo data is saved in this browser.")}</p>
    {!reviews.length && <p className="mt-4 text-sm text-muted">{pick("لا توجد تقييمات لهذه الخدمة بعد.", "No reviews for this service yet.")}</p>}
    <div className="mt-4 space-y-3">{reviews.map(o => <article key={o.id} className="rounded-xl bg-canvas p-4"><div className="flex justify-between text-sm"><span aria-label={`${o.review}/5`} className="font-bold text-teal-700">★ {o.review}/5</span><span className="text-muted">{o.reviewedAt ? date(o.reviewedAt.slice(0, 10)) : `${pick("تاريخ الطلب", "Order date")}: ${date(o.created)}`}</span></div><p className="mt-2 whitespace-pre-wrap break-words text-sm">{o.reviewText || pick("تقييم بدون تعليق", "Rating without a comment")}</p></article>)}</div>
    {session.role === "client" && eligible.map(o => <Button key={o.id} className="mt-3" variant="secondary" onClick={() => flows.rate(o.id)}>{pick("قيّم طلبك", "Review your order")} {o.id}</Button>)}
    {session.role === "client" && !eligible.length && <ButtonLink href="/orders" variant="secondary" className="mt-4">{pick("طلباتي وتقييم الخدمات المكتملة", "My orders and completed service reviews")}</ButtonLink>}
    {flows.node}
  </section>;
}
