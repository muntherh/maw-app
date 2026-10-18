"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CircleCheck } from "lucide-react";
import { useToast } from "@/lib/toast";

export default function Toaster() {
  const msg = useToast();
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-[60] flex justify-center px-4" aria-live="polite">
      <AnimatePresence>
        {msg && (
          <motion.div
            key={msg}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="flex max-w-md items-start gap-2.5 rounded-2xl bg-navy-900 px-4 py-3 text-[13px] leading-relaxed text-white shadow-xl shadow-navy-950/30"
          >
            <CircleCheck className="mt-0.5 size-4 shrink-0 text-teal-400" />
            {msg}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
