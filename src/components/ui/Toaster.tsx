"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CircleAlert, CircleCheck, Info, X } from "lucide-react";
import { useState } from "react";
import { Button, Field, Textarea } from "@/components/ui";
import { Dialog } from "@/components/ui/Overlay";
import { useLang } from "@/context/LanguageContext";
import { settleConfirm, useConfirmRequest } from "@/lib/confirm";
import { dismiss, useToasts } from "@/lib/toast";

const ICON = { success: CircleCheck, error: CircleAlert, info: Info };
const ICON_C = { success: "text-teal-400", error: "text-[#ff9b93]", info: "text-navy-200" };

export default function Toaster() {
  const toasts = useToasts();
  const { t } = useLang();
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-[80] flex flex-col items-center gap-2 px-4 max-lg:bottom-[calc(6.25rem+env(safe-area-inset-bottom))]">
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {toasts.filter((x) => x.tone !== "error").map((x) => x.text).join(". ")}
      </div>
      <div className="sr-only" aria-live="assertive" aria-atomic="true">
        {toasts.filter((x) => x.tone === "error").map((x) => x.text).join(". ")}
      </div>
      <AnimatePresence initial={false}>
        {toasts.map((x) => {
          const Icon = ICON[x.tone];
          return (
            <motion.div
              key={x.id}
              layout
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96, transition: { duration: 0.15 } }}
              transition={{ type: "spring", stiffness: 480, damping: 34 }}
              className="edge-light pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-2xl bg-navy-900 py-3 ps-4 pe-2 text-[13.5px] leading-relaxed text-white shadow-overlay"
            >
              <Icon className={`mt-0.5 size-4 shrink-0 ${ICON_C[x.tone]}`} aria-hidden />
              <span className="min-w-0 flex-1">{x.text}</span>
              <button type="button" onClick={() => dismiss(x.id)} aria-label={t("close")} className="grid size-7 shrink-0 place-items-center rounded-lg text-white/50 transition-colors hover:bg-white/10 hover:text-white">
                <X className="size-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

/** نافذة التأكيد الوحيدة في التطبيق — تُفتح عبر confirmAction() */
export function ConfirmHost() {
  const req = useConfirmRequest();
  const { pick } = useLang();
  const [reason, setReason] = useState("");
  const [touched, setTouched] = useState(false);
  const [seen, setSeen] = useState(req);
  if (seen !== req) {
    setSeen(req);
    setReason("");
    setTouched(false);
  }
  const missing = req?.reason === "required" && !reason.trim();

  return (
    <Dialog
      open={Boolean(req)}
      onClose={() => settleConfirm(false)}
      title={req?.title}
      description={req?.body}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={() => settleConfirm(false)}>
            {req?.cancelLabel ?? pick("تراجع", "Go back")}
          </Button>
          <Button
            variant={req?.tone === "danger" ? "danger" : "primary"}
            data-autofocus={req?.reason ? undefined : true}
            onClick={() => {
              if (missing) return setTouched(true);
              settleConfirm(true, reason.trim());
            }}
          >
            {req?.confirmLabel}
          </Button>
        </>
      }
    >
      {req?.reason && (
        <Field
          label={req.reasonLabel ?? pick("السبب", "Reason")}
          optional={req.reason === "optional"}
          error={touched && missing ? pick("اكتب السبب ليظهر للطرف الآخر وفي سجل التدقيق.", "Add a reason — it's shown to the other party and kept in the audit log.") : undefined}
        >
          <Textarea data-autofocus rows={3} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} />
        </Field>
      )}
    </Dialog>
  );
}
