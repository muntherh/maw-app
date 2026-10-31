"use client";

import { Check, FileText, Upload, X } from "lucide-react";
import { useRef, useState } from "react";
import { useCurrentProvider } from "@/components/platform/provider";
import { Card, Notice, PageHeader, Row, SectionHeader, Spinner, StatusBadge } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";
import { api } from "@/context/StoreContext";
import { useCommand } from "@/hooks/useCommand";

const ACCEPT = [".pdf", ".png", ".jpg", ".jpeg"];
const MAX_MB = 10;

export default function DocumentsPage() {
  const { p, verified } = useCurrentProvider();
  const { L, pick, t, city, date } = useLang();
  const { run, busy } = useCommand();
  const input = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function take(file: File | undefined) {
    if (!file) return;
    const ext = "." + (file.name.split(".").pop() ?? "").toLowerCase();
    if (!ACCEPT.includes(ext)) return setError(pick("الصيغ المقبولة: PDF أو PNG أو JPG.", "Accepted formats: PDF, PNG or JPG."));
    if (file.size > MAX_MB * 1024 * 1024) return setError(pick(`الحد الأقصى ${MAX_MB} ميجابايت.`, `Maximum size is ${MAX_MB} MB.`));
    setError(null);
    await run("doc", () => api.submitDocument(file.name), pick("سُجّل اسم الوثيقة وأُرسلت للمراجعة (تجريبياً)", "Document name recorded and sent for review (demo)"));
  }

  // مراحل الاعتماد كما تراها الإدارة
  const steps = [
    { label: pick("تسجيل المنشأة", "Business registered"), done: true },
    { label: pick("تقديم الوثائق", "Documents submitted"), done: p.doc !== "not_submitted", bad: false },
    { label: pick("مراجعة الإدارة", "Platform review"), done: p.doc === "approved" || p.doc === "rejected", bad: p.doc === "rejected" },
    { label: pick("الاعتماد والنشر", "Approved & publishable"), done: verified },
  ];

  return (
    <>
      <PageHeader title={pick("الوثائق والاعتماد", "Documents & verification")} sub={pick("لا تُنشر أي خدمة قبل مراجعة وثائق المزود واعتمادها.", "No service is published before the provider's documents are reviewed and approved.")} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          <Card>
            <SectionHeader title={pick("حالة الاعتماد", "Verification status")} action={<StatusBadge status={verified ? "approved" : p.doc === "rejected" ? "rejected" : p.status === "suspended" ? "suspended" : p.doc} />} />
            <ol className="grid gap-3 sm:grid-cols-4">
              {steps.map((s, i) => (
                <li key={i} className={`rounded-xl border p-3.5 ${s.bad ? "border-danger-600/25 bg-danger-50" : s.done ? "border-teal-500/30 bg-teal-50/60" : "border-line"}`}>
                  <span className={`grid size-6 place-items-center rounded-full text-[11px] font-bold ${s.bad ? "bg-danger-600 text-white" : s.done ? "bg-teal-600 text-white" : "bg-sunken text-muted"}`}>{s.bad ? <X className="size-3.5" /> : s.done ? <Check className="size-3.5" strokeWidth={3} /> : i + 1}</span>
                  <div className={`mt-2 text-[13px] font-semibold ${s.done || s.bad ? "text-ink" : "text-muted"}`}>{s.label}</div>
                </li>
              ))}
            </ol>
            {p.note && (
              <Notice tone="danger" className="mt-5">
                <b>{pick("ملاحظة الإدارة: ", "Admin note: ")}</b>
                {p.note}
              </Notice>
            )}
          </Card>

          <Card>
            <SectionHeader title={pick("رفع وثيقة", "Upload a document")} sub={pick("السجل التجاري أو الهوية أو الترخيص.", "Commercial registration, ID or licence.")} />
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDrag(true);
              }}
              onDragLeave={() => setDrag(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDrag(false);
                take(e.dataTransfer.files[0]);
              }}
              className={`flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors ${drag ? "border-teal-500 bg-teal-50" : "border-line-strong bg-canvas"}`}
            >
              <span className="grid size-12 place-items-center rounded-2xl bg-surface text-teal-600 shadow-card">{busy("doc") ? <Spinner className="size-5" /> : <Upload className="size-5" />}</span>
              <div>
                <button type="button" onClick={() => input.current?.click()} className="font-semibold text-navy-700 underline decoration-navy-700/30 underline-offset-4 hover:decoration-navy-700">
                  {pick("اختر ملفاً", "Choose a file")}
                </button>
                <span className="text-sm text-muted">{pick(" أو اسحبه هنا", " or drag it here")}</span>
              </div>
              <p className="text-xs text-muted">
                PDF · PNG · JPG — {pick(`حتى ${MAX_MB} ميجابايت`, `up to ${MAX_MB} MB`)}
              </p>
              <input ref={input} type="file" accept={ACCEPT.join(",")} className="sr-only" onChange={(e) => take(e.target.files?.[0])} aria-label={pick("رفع وثيقة", "Upload a document")} />
            </div>
            {error && (
              <p className="mt-3 text-sm font-medium text-danger-700" role="alert">
                {error}
              </p>
            )}
            <Notice tone="warning" className="mt-4">
              {t("docsDemo")}
            </Notice>
          </Card>
        </div>

        <aside className="space-y-6">
          <Card>
            <SectionHeader title={pick("بيانات المنشأة", "Business details")} />
            <dl>
              <Row label={pick("الاسم", "Name")}>{L(p)}</Row>
              <Row label={pick("مجال الخدمة", "Service type")}>{t(p.type)}</Row>
              <Row label={t("city")}>{city(p)}</Row>
              {p.profile?.phone && (
                <Row label={t("phone")}>
                  <span dir="ltr">{p.profile.phone}</span>
                </Row>
              )}
              <Row label={pick("تاريخ التسجيل", "Registered")}>{date(p.createdAt)}</Row>
            </dl>
          </Card>
          <Card>
            <SectionHeader title={pick("الوثيقة الحالية", "Current document")} />
            {p.profile?.documentName ? (
              <div className="flex items-center gap-3 rounded-xl border border-line p-3">
                <FileText className="size-5 shrink-0 text-navy-700" aria-hidden />
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink" dir="ltr">
                  {p.profile.documentName}
                </span>
                <StatusBadge status={p.doc} />
              </div>
            ) : (
              <p className="text-sm text-muted">{verified ? pick("اعتُمدت وثائق هذا المزود ضمن البيانات الأولية.", "This provider's documents were approved in the sample data.") : pick("لم تُرفع وثيقة بعد.", "No document uploaded yet.")}</p>
            )}
          </Card>
        </aside>
      </div>
    </>
  );
}
