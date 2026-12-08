"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, ArrowUp, Check, CircleAlert, ExternalLink, MapPin, Mic, PencilLine, RotateCcw, Send, Sparkles, Volume2, VolumeX } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { CATEGORY_ICON, Mark } from "@/components/brand";
import { Badge, Button, Card, Dialog, Notice } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";
import { api, useLookups, useStore } from "@/context/StoreContext";
import { AGENT_API, resetAssistant, setAssistant, understand, useAssistant, type Turn } from "@/lib/assistant";
import { briefEnd, buildPlan, cityInfo, type Brief, type Field, type Need, type PlanItem, type PlanKey, type PlanOption } from "@/lib/domain/agent";
import { todayISO } from "@/lib/domain/rules";
import { haptic } from "@/lib/native";
import { requestHref, resourceHref } from "@/lib/routes";
import { notify } from "@/lib/toast";

/*
  المساعد الذكي: يحكي العميل مشكلته بكلامه ← المساعد يفهم ويسأل عن الناقص ← «تم، الأمور طيبة» ←
  شاشة بحث حيّة ← تقرير بخيارات وأسعار وروابط لصفحات المنصة نفسها، وإرسال الخطة كطلبات بضغطة.
  كل الأرقام في البحث والتقرير محسوبة من بيانات العرض التجريبي (buildPlan) — لا أرقام ثابتة.
*/

type Pick = (ar: string, en: string) => string;
const EASE = [0.16, 1, 0.3, 1] as const;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** وقت الرسالة — يُستدعى داخل معالج الإرسال فقط، لا أثناء الرسم */
const stamp = () => Date.now();

/* ———————————————— نصوص ———————————————— */

const KIND_LABEL: Record<Need["kind"], [string, string]> = {
  general: ["عمال", "Workers"],
  loading: ["عمال تحميل وتفريغ", "Loading crew"],
  forklift: ["مشغل رافعة شوكية", "Forklift operator"],
  picking: ["طاقم فرز وتجهيز", "Picking & packing crew"],
  supervisor: ["مشرف عمليات", "Operations supervisor"],
  truck: ["شاحنة نقل", "Cargo truck"],
  heavy: ["شاحنة ثقيلة", "Heavy truck"],
  refrigerated: ["شاحنة مبردة", "Refrigerated truck"],
  flatbed: ["شاحنة مسطحة", "Flatbed truck"],
  parcel: ["فان توصيل", "Delivery van"],
  warehouse: ["مستودع", "Warehouse"],
  cold: ["مستودع مبرد", "Cold storage"],
  yard: ["ساحة تخزين مفتوحة", "Open storage yard"],
};

export function needLabel(n: Need, pick: Pick) {
  const [ar, en] = KIND_LABEL[n.kind];
  const name = pick(ar, en);
  if (n.category === "storage") return n.area ? `${name} · ${n.area} ${pick("م²", "m²")}` : name;
  return n.qty ? `${n.qty} × ${name}` : name;
}

function questionFor(field: Field, index: number | undefined, b: Brief, pick: Pick): { text: string; chips: string[] } {
  const n = index !== undefined ? b.needs[index] : undefined;
  switch (field) {
    case "needs":
      return { text: pick("وش تحتاج بالضبط؟ عمالة، نقل، تخزين، أو أكثر من شي؟", "What exactly do you need — staff, transport, storage, or a mix?"), chips: [pick("عمال تحميل", "Loading workers"), pick("شاحنة نقل", "A cargo truck"), pick("مستودع", "A warehouse")] };
    case "city":
      return { text: pick("في أي مدينة تحتاج الخدمة؟", "Which city is it in?"), chips: ["Muscat", "Sohar", "Salalah", "Nizwa", "Duqm", "Sur"].map((c) => pick(cityInfo(c)!.ar, c)) };
    case "qty":
      if (n?.category === "shipping") return { text: pick(`كم ${KIND_LABEL[n.kind][0]} تحتاج في اليوم؟`, `How many ${KIND_LABEL[n.kind][1].toLowerCase()}s per day?`), chips: ["1", "2", "3"] };
      return { text: pick(`كم ${n?.kind === "forklift" ? "مشغل رافعة" : n?.kind === "supervisor" ? "مشرف" : "عامل"} تحتاج؟`, `How many ${n?.kind === "forklift" ? "forklift operators" : n?.kind === "supervisor" ? "supervisors" : "workers"} do you need?`), chips: ["2", "5", "10"] };
    case "area":
      return { text: pick(`كم المساحة تقريباً لـ${n ? KIND_LABEL[n.kind][0] : "التخزين"}؟ (بالمتر المربع)`, "Roughly how much space, in square metres?"), chips: [pick("100 متر", "100 m²"), pick("300 متر", "300 m²"), pick("1000 متر", "1000 m²")] };
    case "date":
      return { text: pick("متى تبي تبدأ؟", "When do you want to start?"), chips: [pick("بكرة", "Tomorrow"), pick("بعد بكرة", "Day after tomorrow"), pick("الأسبوع الجاي", "Next week")] };
    case "days":
      return { text: pick("ولكم يوم تحتاجها؟", "And for how many days?"), chips: [pick("يوم واحد", "1 day"), pick("3 أيام", "3 days"), pick("أسبوع", "A week"), pick("شهر", "A month")] };
  }
}

const EXAMPLES: [string, string][] = [
  ["عندي بضاعة واصلة ميناء صحار بكرة، أبغى 5 عمال تحميل وشاحنتين مبردة ومستودع 300 متر لمدة أسبوع", "A shipment lands at Sohar port tomorrow: I need 5 loading workers, 2 refrigerated trucks and 300 m² of storage for a week"],
  ["موسم رمضان قريب، أحتاج 10 عمال فرز وتجهيز في مسقط من الأسبوع الجاي لمدة شهر", "Ramadan rush is coming — 10 picking & packing staff in Muscat from next week for a month"],
  ["أبغى أخزن معدات في الدقم، تقريباً 1000 متر لمدة أسبوعين وشاحنة مسطحة يوم واحد", "Store equipment in Duqm, about 1000 m² for two weeks, plus a flatbed truck for one day"],
  ["Need 3 trucks and 6 workers in Salalah next week for 3 days, budget 1500", "Need 3 trucks and 6 workers in Salalah next week for 3 days, budget 1500"],
];

const OPTION_LABEL: Record<PlanKey, [string, string, string, string]> = {
  cheapest: ["الأوفر", "Lowest cost", "أقل تكلفة إجمالية ضمن نطاق قريب منك", "Lowest total within reach of you"],
  nearest: ["الأقرب", "Closest", "أقصر مسافة عن موقعك", "Shortest distance to you"],
  simplest: ["أقل عدد مزوّدين", "Fewest providers", "تتعامل مع أقل عدد من الجهات", "Fewest parties to deal with"],
};

/* ———————————————— الصوت (اختياري، حسب دعم المتصفح) ———————————————— */

type RecResult = { isFinal: boolean; 0: { transcript: string } };
type Rec = { lang: string; interimResults: boolean; continuous: boolean; start(): void; stop(): void; onresult: ((e: { resultIndex: number; results: ArrayLike<RecResult> }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null };
const recCtor = () => {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};
const noop = () => () => {};
const useCanListen = () => useSyncExternalStore(noop, () => !!recCtor(), () => false);
const useCanSpeak = () => useSyncExternalStore(noop, () => typeof window !== "undefined" && "speechSynthesis" in window, () => false);

function speak(text: string, lang: "ar" | "en") {
  try {
    const u = new SpeechSynthesisUtterance(text.replace(/[✅👌🙏]/gu, ""));
    u.lang = lang === "ar" ? "ar-SA" : "en-US";
    u.rate = 1.02;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  } catch {
    /* القراءة الصوتية تحسين فقط */
  }
}

/* ———————————————— الشاشة ———————————————— */

export function Assistant() {
  const a = useAssistant();
  return (
    <div className="mx-auto max-w-3xl">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={a.phase} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.28, ease: EASE }}>
          {a.phase === "chat" ? <ChatView /> : a.phase === "working" ? <Working /> : <Report />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function ModeLabel() {
  const { pick } = useLang();
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] font-semibold text-muted">
      <span className={`size-1.5 rounded-full ${AGENT_API ? "bg-teal-500" : "bg-warning-500"}`} aria-hidden />
      {AGENT_API ? pick("يفهم بـ Claude · بيانات تجريبية", "Understood by Claude · demo data") : pick("فهم محلي · بيانات تجريبية", "On-device understanding · demo data")}
    </span>
  );
}

function ChatView() {
  const a = useAssistant();
  const { pick, isAr, lang } = useLang();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [voice, setVoice] = useState(false);
  const canListen = useCanListen();
  const canSpeak = useCanSpeak();
  const recRef = useRef<Rec | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const started = a.turns.length > 0;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [a.turns.length, busy]);

  useEffect(() => () => recRef.current?.stop(), []);

  async function send(raw: string) {
    const msg = raw.trim();
    if (!msg || busy) return;
    haptic("tap");
    setText("");
    const turns: Turn[] = [...a.turns, { from: "user", text: msg, at: stamp() }];
    setAssistant({ turns });
    setBusy(true);
    const [u] = await Promise.all([understand(turns, a.brief, a.pending, todayISO(), lang), sleep(650)]);
    const replies: Turn[] = [];
    const now = stamp();
    const understoodSomething = u.brief.needs.length > 0 || u.brief.city || u.brief.date || u.brief.days;
    if (!understoodSomething) {
      replies.push({ from: "agent", text: pick("ما فهمت عليك تماماً 🙏 احكِ لي وش تحتاج، مثلاً: «5 عمال تحميل في صحار بكرة لمدة 3 أيام».", "I didn't quite get that 🙏 Tell me what you need, e.g. “5 loading workers in Sohar tomorrow for 3 days”."), at: now, kind: "error" });
    } else if (u.ack) replies.push({ from: "agent", text: u.ack, at: now, kind: "ack" });
    else if (a.turns.length === 0) replies.push({ from: "agent", text: pick("واضح 👌 خلني أرتب لك الموضوع.", "Got it 👌 Let me sort this out for you."), at: now, kind: "ack" });

    if (u.pending) {
      const q = questionFor(u.pending.field, u.pending.index, u.brief, pick);
      replies.push({ from: "agent", text: q.text, at: now + 1, kind: "question", field: u.pending.field });
    } else {
      replies.push({ from: "agent", text: pick("تم، الأمور طيبة ✅ عطني لحظات أشيّك لك على المزوّدين المتاحين وأرجع لك بتقرير كامل.", "Done — all good ✅ Give me a moment to check the available providers and I'll be back with a full report."), at: now + 1, kind: "done" });
    }
    setAssistant((s) => ({ turns: [...s.turns, ...replies], brief: u.brief, pending: u.pending ?? undefined, source: u.source }));
    setBusy(false);
    if (voice) speak(replies.map((r) => r.text).join(" "), lang);
    if (!u.pending) {
      haptic("success");
      setTimeout(() => setAssistant({ phase: "working" }), 1500);
    } else inputRef.current?.focus();
  }

  function toggleMic() {
    if (listening) {
      recRef.current?.stop();
      return;
    }
    const Ctor = recCtor();
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = isAr ? "ar-OM" : "en-US";
    rec.interimResults = true;
    rec.continuous = false;
    let finalText = "";
    rec.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalText += r[0].transcript;
        else interim += r[0].transcript;
      }
      setText(finalText + interim);
    };
    rec.onend = () => {
      setListening(false);
      recRef.current = null;
      if (finalText.trim()) void send(finalText);
    };
    rec.onerror = () => setListening(false);
    recRef.current = rec;
    setListening(true);
    haptic("tap");
    rec.start();
  }

  const lastAgent = [...a.turns].reverse().find((t) => t.from === "agent");
  const chips = lastAgent?.kind === "question" && lastAgent.field && a.pending?.field === lastAgent.field ? questionFor(lastAgent.field, a.pending.index, a.brief, pick).chips : [];

  return (
    <div className="flex min-h-[calc(100dvh-13rem)] flex-col lg:min-h-[calc(100dvh-9rem)]">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <ModeLabel />
        <div className="flex items-center gap-1">
          {canSpeak && (
            <Button variant="ghost" size="iconSm" onClick={() => setVoice((v) => !v)} aria-pressed={voice} aria-label={voice ? pick("إيقاف القراءة الصوتية", "Turn voice replies off") : pick("قراءة الردود بصوت", "Read replies aloud")}>
              {voice ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
            </Button>
          )}
          {started && (
            <Button variant="ghost" size="sm" onClick={() => resetAssistant()}>
              <RotateCcw className="size-3.5" />
              {pick("محادثة جديدة", "New chat")}
            </Button>
          )}
        </div>
      </div>

      {!started ? (
        <div className="flex flex-1 flex-col items-center justify-center py-6 text-center">
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5, ease: EASE }} className="grid size-16 place-items-center rounded-[22px] bg-navy-800 shadow-[0_12px_30px_-12px_rgb(14_42_87/0.6)]">
            <Mark tone="light" size={36} />
          </motion.div>
          <h1 className="type-title mt-6 text-balance text-ink">{pick("وش التحدي اللي تواجهه شركتك؟", "What's your business up against?")}</h1>
          <p className="mt-3 max-w-md text-[15px] leading-relaxed text-muted">
            {pick("احكِ لي احتياجك بكلامك، كتابةً أو بصوتك. أفهمه، وأدوّر لك على أنسب المزوّدين والأسعار، وأرجع لك بتقرير كامل.", "Tell me what you need in your own words — typed or spoken. I'll understand it, find the best-fit providers and prices, and come back with a full report.")}
          </p>
          <div className="mt-8 grid w-full gap-2.5 sm:grid-cols-2">
            {EXAMPLES.map(([ar, en], i) => (
              <motion.button
                key={en}
                type="button"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.1 + i * 0.06, ease: EASE }}
                onClick={() => send(isAr ? ar : en)}
                className="group rounded-2xl border border-line bg-surface p-4 text-start text-[13px] leading-relaxed text-ink-2 shadow-[0_1px_2px_rgb(16_24_39/0.04)] transition-colors hover:border-teal-500/40 hover:bg-teal-50/40"
              >
                <Sparkles className="mb-2 size-4 text-teal-600" aria-hidden />
                {isAr ? ar : en}
              </motion.button>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex-1 space-y-4 pb-4" aria-live="polite">
          {a.turns.map((t, i) => (
            <Bubble key={i} turn={t} />
          ))}
          {busy && <Typing />}
          {a.brief.needs.length > 0 && <BriefCard brief={a.brief} pending={a.pending?.field} />}
          <div ref={endRef} />
        </div>
      )}

      <div className="sticky bottom-[calc(5.5rem+max(0.75rem,env(safe-area-inset-bottom)))] z-10 -mx-1 mt-2 bg-gradient-to-t from-canvas via-canvas to-canvas/0 px-1 pt-4 lg:bottom-6">
        {chips.length > 0 && !busy && (
          <div className="mb-2 flex flex-wrap gap-2">
            {chips.map((c) => (
              <button key={c} type="button" onClick={() => send(c)} className="rounded-full border border-teal-500/30 bg-teal-50 px-3.5 py-1.5 text-[13px] font-semibold text-teal-800 transition-colors hover:bg-teal-100">
                {c}
              </button>
            ))}
          </div>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send(text);
          }}
          className="flex items-end gap-2 rounded-[26px] border border-line bg-surface/95 p-2 shadow-[0_12px_32px_-14px_rgb(14_42_87/0.35)] backdrop-blur transition-colors focus-within:border-teal-500/60"
        >
          <textarea
            ref={inputRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void send(text);
              }
            }}
            rows={1}
            maxLength={600}
            placeholder={listening ? pick("أسمعك… تكلم", "Listening… go ahead") : pick("احكِ لي احتياجك…", "Describe what you need…")}
            aria-label={pick("رسالتك للمساعد", "Your message")}
            className="max-h-36 min-h-11 flex-1 resize-none bg-transparent px-3 py-2.5 text-[15px] leading-relaxed text-ink outline-none [field-sizing:content] placeholder:text-subtle focus:outline-none focus-visible:outline-none"
          />
          {canListen && (
            <button
              type="button"
              onClick={toggleMic}
              aria-pressed={listening}
              aria-label={listening ? pick("إيقاف التسجيل", "Stop listening") : pick("تكلّم بدل الكتابة", "Speak instead of typing")}
              className={`relative grid size-11 shrink-0 place-items-center rounded-full transition-colors ${listening ? "bg-danger-600 text-white" : "bg-sunken text-navy-700 hover:bg-navy-50"}`}
            >
              {listening && <motion.span className="absolute inset-0 rounded-full bg-danger-600" animate={{ scale: [1, 1.35], opacity: [0.45, 0] }} transition={{ duration: 1.1, repeat: Infinity, ease: "easeOut" }} aria-hidden />}
              <Mic className="relative size-[18px]" />
            </button>
          )}
          <button type="submit" disabled={!text.trim() || busy} aria-label={pick("إرسال", "Send")} className="grid size-11 shrink-0 place-items-center rounded-full bg-navy-800 text-white transition-[transform,background-color] hover:bg-navy-700 active:scale-95 disabled:opacity-40">
            {isAr ? <ArrowUp className="size-[18px]" /> : <Send className="size-4" />}
          </button>
        </form>
      </div>
    </div>
  );
}

function Bubble({ turn }: { turn: Turn }) {
  const mine = turn.from === "user";
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: EASE }} className={`flex items-end gap-2 ${mine ? "justify-end" : "justify-start"}`}>
      {!mine && (
        <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-navy-800">
          <Mark tone="light" size={18} />
        </span>
      )}
      <div
        className={`max-w-[85%] whitespace-pre-line rounded-[20px] px-4 py-2.5 text-[15px] leading-relaxed ${
          mine ? "rounded-ee-md bg-navy-800 text-white" : turn.kind === "done" ? "rounded-es-md border border-teal-500/30 bg-teal-50 text-teal-900" : turn.kind === "error" ? "rounded-es-md border border-warning-500/30 bg-warning-50 text-ink" : "rounded-es-md border border-line bg-surface text-ink"
        }`}
      >
        {turn.text}
      </div>
    </motion.div>
  );
}

function Typing() {
  const { pick } = useLang();
  return (
    <div className="flex items-end gap-2" role="status" aria-label={pick("المساعد يكتب", "Assistant is typing")}>
      <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-navy-800">
        <Mark tone="light" size={18} />
      </span>
      <div className="flex gap-1 rounded-[20px] rounded-es-md border border-line bg-surface px-4 py-3.5">
        {[0, 1, 2].map((i) => (
          <motion.span key={i} className="size-1.5 rounded-full bg-navy-500" animate={{ opacity: [0.25, 1, 0.25] }} transition={{ duration: 1, repeat: Infinity, delay: i * 0.18 }} />
        ))}
      </div>
    </div>
  );
}

/** «اللي فهمته لين الحين» — يتحدث مع كل رسالة */
function BriefCard({ brief, pending }: { brief: Brief; pending?: Field }) {
  const { pick, isAr, date } = useLang();
  const c = cityInfo(brief.city);
  const row = (ok: boolean, label: ReactNode, wait: boolean) => (
    <li className={`flex items-center gap-2 text-[13px] ${ok ? "text-ink-2" : wait ? "font-semibold text-teal-800" : "text-subtle"}`}>
      <span className={`grid size-4.5 shrink-0 place-items-center rounded-full ${ok ? "bg-teal-600 text-white" : wait ? "border-2 border-teal-500" : "border border-line-strong"}`}>{ok && <Check className="size-3" strokeWidth={3} />}</span>
      {label}
    </li>
  );
  return (
    <motion.div layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: EASE }} className="ms-10 rounded-2xl border border-dashed border-line-strong bg-canvas p-4">
      <div className="mb-2.5 text-[11px] font-bold tracking-wide text-muted">{pick("اللي فهمته لين الحين", "What I've understood so far")}</div>
      <ul className="grid gap-1.5 sm:grid-cols-2">
        {brief.needs.map((n, i) => row(n.category === "storage" ? !!n.area : !!n.qty, needLabel(n, pick), (pending === "qty" || pending === "area") && i === brief.needs.findIndex((x) => (x.category === "storage" ? !x.area : !x.qty))))}
        {row(!!c, c ? (isAr ? c.ar : c.en) : pick("المدينة", "City"), pending === "city")}
        {row(!!brief.date, brief.date ? pick(`البداية ${date(brief.date, { day: "numeric", month: "long" })}`, `Starts ${date(brief.date, { day: "numeric", month: "long" })}`) : pick("تاريخ البدء", "Start date"), pending === "date")}
        {row(!!brief.days, brief.days ? pick(`${brief.days} ${brief.days === 1 ? "يوم" : brief.days === 2 ? "يومين" : "أيام"}`, `${brief.days} day${brief.days > 1 ? "s" : ""}`) : pick("المدة", "Duration"), pending === "days")}
        {brief.budget ? row(true, pick(`الميزانية ${brief.budget} ر.ع`, `Budget ${brief.budget} OMR`), false) : null}
      </ul>
    </motion.div>
  );
}

/* ———————————————— البحث ———————————————— */

function Working() {
  const a = useAssistant();
  const s = useStore();
  const { pick, date, isAr } = useLang();
  const plan = useMemo(() => buildPlan(s, a.brief), [s, a.brief]);
  const [step, setStep] = useState(0);
  const c = cityInfo(a.brief.city);
  const steps = [
    pick("فهمت احتياجك", "Understood your needs"),
    pick(`أبحث في ${plan.scanned.providers} مزوّد معتمد و${plan.scanned.resources} خدمة منشورة`, `Searching ${plan.scanned.providers} verified providers and ${plan.scanned.resources} published services`),
    pick(`أطابق ${plan.scanned.candidates} خياراً مع احتياجك قرب ${c?.ar ?? ""}`, `Matching ${plan.scanned.candidates} options near ${c?.en ?? ""}`),
    pick(`أتحقق من تقويم المزوّدين من ${a.brief.date ? date(a.brief.date, { day: "numeric", month: "long" }) : ""} لمدة ${a.brief.days ?? 1} يوم`, `Checking provider calendars from ${a.brief.date ? date(a.brief.date, { day: "numeric", month: "long" }) : ""} for ${a.brief.days ?? 1} days`),
    pick("أقارن الأسعار وأحسب التكلفة الإجمالية", "Comparing prices and totals"),
    pick("أجهّز لك التقرير", "Preparing your report"),
  ];

  useEffect(() => {
    if (step >= steps.length) {
      const t = setTimeout(() => {
        haptic("success");
        setAssistant({ phase: "report", selected: plan.options[0]?.keys[0] });
      }, 450);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setStep((n) => n + 1), step === 0 ? 500 : 750);
    return () => clearTimeout(t);
  }, [step, steps.length, plan.options]);

  return (
    <Card className="overflow-hidden p-0">
      <div className="relative bg-navy-800 px-6 py-8 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(600px_220px_at_100%_0%,rgb(78_158_152/0.35),transparent)]" aria-hidden />
        <div className="relative flex items-center gap-4">
          <span className="relative grid size-14 place-items-center">
            <motion.span className="absolute inset-0 rounded-2xl border-2 border-teal-400/60" animate={{ rotate: isAr ? -360 : 360 }} transition={{ duration: 6, repeat: Infinity, ease: "linear" }} aria-hidden />
            <Mark tone="light" size={30} />
          </span>
          <div>
            <div className="text-xs font-semibold text-teal-300">{pick("المساعد يشتغل على طلبك", "Working on your request")}</div>
            <div className="mt-1 font-display text-xl font-semibold">{pick("أدوّر لك على أنسب خطة", "Finding your best-fit plan")}</div>
          </div>
        </div>
        <div className="relative mt-6 h-1.5 overflow-hidden rounded-full bg-white/15">
          <motion.div className="h-full origin-[inline-start] rounded-full bg-teal-400 ltr:origin-left rtl:origin-right" initial={{ scaleX: 0 }} animate={{ scaleX: Math.min(1, step / steps.length) }} transition={{ duration: 0.6, ease: EASE }} />
        </div>
      </div>
      <ol className="space-y-3 p-6" aria-live="polite">
        {steps.map((label, i) => (
          <motion.li key={i} initial={{ opacity: 0, x: isAr ? 8 : -8 }} animate={{ opacity: i <= step ? 1 : 0.35, x: 0 }} transition={{ duration: 0.3, ease: EASE }} className="flex items-center gap-3 text-[14px]">
            <span className={`grid size-6 shrink-0 place-items-center rounded-full ${i < step ? "bg-teal-600 text-white" : i === step ? "border-2 border-teal-500" : "border border-line-strong"}`}>
              {i < step ? <Check className="size-3.5" strokeWidth={3} /> : i === step ? <motion.span className="size-2 rounded-full bg-teal-500" animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1, repeat: Infinity }} /> : null}
            </span>
            <span className={i <= step ? "text-ink" : "text-subtle"}>{label}</span>
          </motion.li>
        ))}
      </ol>
    </Card>
  );
}

/* ———————————————— التقرير ———————————————— */

function Report() {
  const a = useAssistant();
  const s = useStore();
  const { pick, isAr, money, date } = useLang();
  const router = useRouter();
  const plan = useMemo(() => buildPlan(s, a.brief), [s, a.brief]);
  const [confirm, setConfirm] = useState(false);
  const [sending, setSending] = useState(false);
  const selected = plan.options.find((o) => a.selected && o.keys.includes(a.selected)) ?? plan.options[0];
  const c = cityInfo(a.brief.city);
  const end = briefEnd(a.brief);
  const Back = isAr ? ArrowRight : ArrowLeft;

  async function submit(o: PlanOption) {
    setSending(true);
    let ok = 0;
    for (const i of o.items) {
      const r = await api.createOrder(i.resourceId, { qty: i.qty, days: a.brief.days ?? 1, date: a.brief.date ?? todayISO(), location: isAr ? (c?.ar ?? "") : (c?.en ?? ""), notes: pick("ضمن خطة المساعد الذكي", "Part of a smart assistant plan"), requestedArea: i.area });
      if (r.ok) ok++;
    }
    setSending(false);
    setConfirm(false);
    if (ok) {
      haptic("success");
      notify(pick(`أُرسل ${ok} ${ok === 1 ? "طلب" : "طلبات"} للمزوّدين — بانتظار تأكيدهم`, `${ok} request${ok > 1 ? "s" : ""} sent to providers — awaiting confirmation`), "success");
      router.push("/orders");
    } else notify(pick("تعذر إرسال الطلبات — راجع التواريخ أو جرّب خياراً آخر", "Couldn't send the requests — check the dates or try another option"), "error");
  }

  return (
    <div className="space-y-5">
      <div className="relative overflow-hidden rounded-3xl bg-navy-800 p-6 text-white sm:p-7">
        <div className="absolute inset-0 bg-[radial-gradient(700px_260px_at_0%_100%,rgb(78_158_152/0.4),transparent),radial-gradient(500px_200px_at_100%_0%,rgb(59_104_168/0.45),transparent)]" aria-hidden />
        <div className="relative">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-teal-300">
              <Sparkles className="size-3.5" aria-hidden />
              {pick("تقرير المساعد الذكي", "Smart assistant report")}
            </span>
            <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white/80">{pick("بيانات تجريبية", "Demo data")}</span>
          </div>
          <h1 className="type-title mt-3 text-white">{plan.options.length ? pick("لقيت لك خطة جاهزة", "Your plan is ready") : pick("ما لقيت تطابقاً كاملاً", "No full match found")}</h1>
          <p className="mt-2 text-[14px] text-white/75">
            {[c ? (isAr ? c.ar : c.en) : "", a.brief.date ? date(a.brief.date, { day: "numeric", month: "long" }) + (end && end !== a.brief.date ? ` – ${date(end, { day: "numeric", month: "long" })}` : "") : "", a.brief.days ? pick(`${a.brief.days} يوم`, `${a.brief.days} days`) : ""].filter(Boolean).join(" · ")}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {a.brief.needs.map((n, i) => (
              <span key={i} className="rounded-full bg-white/10 px-3 py-1 text-[12px] font-medium">
                {needLabel(n, pick)}
              </span>
            ))}
          </div>
          <dl className="mt-6 grid grid-cols-3 gap-3 border-t border-white/10 pt-5 text-center">
            {[
              [plan.scanned.providers, pick("مزوّد فُحص", "providers checked")],
              [plan.scanned.candidates, pick("خيار مطابق", "matching options")],
              [plan.options.length, pick("خطط مقترحة", "plans")],
            ].map(([v, l]) => (
              <div key={String(l)}>
                <dd className="num font-display text-2xl font-semibold">{v}</dd>
                <dt className="mt-0.5 text-[11px] text-white/65">{l}</dt>
              </div>
            ))}
          </dl>
        </div>
      </div>

      {plan.gaps.map((g, i) => (
        <Notice key={i} tone="warning">
          {pick(`ما لقيت «${needLabel(g.need, pick)}» `, `Couldn't find “${needLabel(g.need, pick)}” `)}
          {g.reason === "blocked" ? pick("— المزوّدون المطابقون مغلقون في هذه التواريخ. جرّب تاريخاً آخر.", "— matching providers are closed on these dates. Try other dates.") : g.reason === "capacity" ? pick("— المساحة أو العدد أكبر من المتاح حالياً.", "— the size or quantity exceeds what's available.") : pick("— لا توجد خدمة مطابقة منشورة حالياً.", "— no matching service is published yet.")}
        </Notice>
      ))}

      {plan.options.length > 0 && selected && (
        <>
          <div className={`grid gap-2.5 ${plan.options.length === 3 ? "sm:grid-cols-3" : plan.options.length === 2 ? "sm:grid-cols-2" : ""}`} role="radiogroup" aria-label={pick("الخطط المقترحة", "Suggested plans")}>
            {plan.options.map((o) => {
              const on = o === selected;
              return (
                <button
                  key={o.keys.join()}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => {
                    haptic("tap");
                    setAssistant({ selected: o.keys[0] });
                  }}
                  className={`relative rounded-2xl border p-4 text-start transition-colors ${on ? "border-teal-600 bg-teal-50/60 ring-1 ring-teal-600" : "border-line bg-surface hover:border-line-strong"}`}
                >
                  <div className="flex flex-wrap gap-1.5">
                    {o.keys.map((k) => (
                      <span key={k} className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${on ? "bg-teal-600 text-white" : "bg-sunken text-ink-2"}`}>
                        {pick(OPTION_LABEL[k][0], OPTION_LABEL[k][1])}
                      </span>
                    ))}
                  </div>
                  <div className="num mt-3 font-display text-xl font-semibold text-ink">{money(o.total)}</div>
                  <div className="mt-1 text-[12px] text-muted">
                    {pick(`${o.providers} ${o.providers === 1 ? "مزوّد" : "مزوّدين"}`, `${o.providers} provider${o.providers > 1 ? "s" : ""}`)} · {o.maxDistance ? pick(`أبعد نقطة ${o.maxDistance} كم`, `farthest ${o.maxDistance} km`) : pick("كلها في مدينتك", "all in your city")}
                  </div>
                  {o.withinBudget !== null && (
                    <Badge tone={o.withinBudget ? "success" : "danger"} className="mt-2">
                      {o.withinBudget ? pick("ضمن الميزانية", "Within budget") : pick("أعلى من الميزانية", "Over budget")}
                    </Badge>
                  )}
                </button>
              );
            })}
          </div>

          <Card className="p-0">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-4">
              <div>
                <h2 className="font-display text-base font-semibold text-ink">{selected.keys.map((k) => pick(OPTION_LABEL[k][0], OPTION_LABEL[k][1])).join(" · ")}</h2>
                <p className="text-[12px] text-muted">{pick(OPTION_LABEL[selected.keys[0]][2], OPTION_LABEL[selected.keys[0]][3])}</p>
              </div>
              {plan.spread > 0 && selected.keys.includes("cheapest") && (
                <span className="rounded-full bg-success-50 px-3 py-1 text-[12px] font-semibold text-success-700">{pick(`أوفر بـ ${money(plan.spread)} من أغلى تركيبة متاحة`, `${money(plan.spread)} less than the priciest available mix`)}</span>
              )}
            </div>
            <ul className="divide-y divide-line">
              {selected.items.map((i) => (
                <PlanRow key={i.resourceId} item={i} brief={a.brief} />
              ))}
            </ul>
            <div className="flex items-center justify-between gap-3 border-t border-line bg-canvas px-5 py-4">
              <span className="text-[13px] font-semibold text-muted">{pick("الإجمالي التقديري", "Estimated total")}</span>
              <span className="num font-display text-xl font-semibold text-navy-800">{money(selected.total)}</span>
            </div>
          </Card>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="accent" size="lg" className="sm:flex-1" onClick={() => setConfirm(true)}>
              {pick(`أرسل الخطة للمزوّدين (${selected.items.length})`, `Send plan to providers (${selected.items.length})`)}
            </Button>
            <Button variant="secondary" size="lg" onClick={() => setAssistant({ phase: "chat" })}>
              <PencilLine className="size-4" />
              {pick("عدّل الاحتياج", "Edit needs")}
            </Button>
          </div>
        </>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" onClick={() => resetAssistant()}>
          <Back className="size-4" />
          {pick("ابدأ احتياجاً جديداً", "Start over")}
        </Button>
        {!plan.options.length && (
          <Button variant="secondary" size="sm" onClick={() => setAssistant({ phase: "chat" })}>
            <PencilLine className="size-4" />
            {pick("عدّل الاحتياج", "Edit needs")}
          </Button>
        )}
      </div>
      <p className="text-center text-xs leading-relaxed text-subtle">
        {pick("نسخة تجريبية: المزوّدون والأسعار بيانات افتراضية للعرض. كل بند يُرسل كطلب منفصل ويؤكده المزوّد، والدفع تجريبي.", "Demo: providers and prices are sample data. Each line is sent as a separate request for the provider to confirm; payment is simulated.")}
      </p>

      {selected && (
        <Dialog
          open={confirm}
          onClose={() => !sending && setConfirm(false)}
          title={pick("إرسال الخطة كطلبات", "Send the plan as requests")}
          description={pick("يُرسل كل بند لمزوّده كطلب منفصل. لا دفع الآن — تدفع (تجريبياً) بعد قبول المزوّد.", "Each line goes to its provider as a separate request. Nothing is charged now — you pay (demo) after the provider accepts.")}
          footer={
            <>
              <Button variant="secondary" onClick={() => setConfirm(false)} disabled={sending}>
                {pick("رجوع", "Back")}
              </Button>
              <Button variant="accent" loading={sending} onClick={() => submit(selected)}>
                {pick("أرسل الطلبات", "Send requests")}
              </Button>
            </>
          }
        >
          <ConfirmList option={selected} />
        </Dialog>
      )}
    </div>
  );
}

function PlanRow({ item: i, brief }: { item: PlanItem; brief: Brief }) {
  const { pick, L, money, city } = useLang();
  const { resource, provider } = useLookups();
  const r = resource(i.resourceId);
  const p = provider(i.providerId);
  if (!r) return null;
  const Icon = CATEGORY_ICON[r.type];
  const extra = [`qty=${i.qty}`, `days=${brief.days ?? 1}`, brief.date ? `date=${brief.date}` : "", i.area ? `area=${i.area}` : "", "from=assistant"].filter(Boolean).join("&");
  return (
    <li className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-navy-800 text-white">
          <Icon className="size-5" strokeWidth={1.75} aria-hidden />
        </span>
        <div className="min-w-0">
          <div className="text-[11px] font-semibold text-teal-700">{needLabel(i.need, pick)}</div>
          <Link href={resourceHref(r.id)} className="mt-0.5 block truncate font-semibold text-ink hover:text-teal-700">
            {L(r)}
          </Link>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-muted">
            <span>{L(p)}</span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3" aria-hidden />
              {city(r)} · {i.distanceKm ? pick(`${i.distanceKm} كم`, `${i.distanceKm} km`) : pick("في مدينتك", "in your city")}
            </span>
            {i.rating.count > 0 && <span>★ {i.rating.avg.toFixed(1)}</span>}
            {i.fit === "alt" && (
              <span className="inline-flex items-center gap-1 text-warning-700">
                <CircleAlert className="size-3" aria-hidden />
                {pick("أقرب بديل متاح", "Closest alternative")}
              </span>
            )}
          </div>
          <div className="num mt-1 text-[12px] text-subtle">
            {money(i.unitPrice)} / {L({ ar: r.unitAr, en: r.unitEn })} × {i.area ?? i.qty} × {brief.days ?? 1} {pick("يوم", "d")}
          </div>
          <div className="mt-1 text-[11px] font-medium text-teal-700">
            {i.offers > 1
              ? pick(`قارنت ${i.offers} عروض قريبة · الوحدة من ${money(i.priceRange[0])} إلى ${money(i.priceRange[1])}`, `Compared ${i.offers} nearby offers · ${money(i.priceRange[0])}–${money(i.priceRange[1])} per unit`)
              : pick("العرض الوحيد المتاح قرب موقعك في هذه التواريخ", "The only nearby offer available on these dates")}
          </div>
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
        <span className="num whitespace-nowrap font-display text-base font-semibold text-ink">{money(i.total)}</span>
        <div className="flex gap-1.5">
          <Link href={resourceHref(r.id)} className="inline-flex h-8 items-center gap-1 rounded-lg border border-line px-2.5 text-xs font-semibold text-ink-2 hover:bg-sunken">
            <ExternalLink className="size-3.5" aria-hidden />
            {pick("التفاصيل", "Details")}
          </Link>
          <Link href={requestHref(r.id, extra)} className="inline-flex h-8 items-center whitespace-nowrap rounded-lg bg-navy-800 px-2.5 text-xs font-semibold text-white hover:bg-navy-700">
            {pick("اطلب هذا البند", "Request this")}
          </Link>
        </div>
      </div>
    </li>
  );
}

function ConfirmList({ option }: { option: PlanOption }) {
  const { L, money, pick } = useLang();
  const { resource, provider } = useLookups();
  return (
    <ul className="divide-y divide-line rounded-xl border border-line">
      {option.items.map((i) => (
        <li key={i.resourceId} className="flex items-center justify-between gap-3 px-4 py-3 text-[13px]">
          <span className="min-w-0">
            <span className="block truncate font-semibold text-ink">{L(resource(i.resourceId))}</span>
            <span className="text-muted">{L(provider(i.providerId))}</span>
          </span>
          <span className="num shrink-0 font-semibold">{money(i.total)}</span>
        </li>
      ))}
      <li className="flex items-center justify-between px-4 py-3 text-[13px] font-bold">
        <span>{pick("الإجمالي التقديري", "Estimated total")}</span>
        <span className="num">{money(option.total)}</span>
      </li>
    </ul>
  );
}
