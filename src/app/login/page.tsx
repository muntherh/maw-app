"use client";

import { ArrowLeft, ArrowRight, Building2, Check, FlaskConical, ShieldAlert, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState, type FormEvent } from "react";
import { CATEGORIES, Logo, NodeGlyph } from "@/components/brand";
import ResourceNetwork from "@/components/motion/ResourceNetwork";
import { Button, Field, Input, Notice, Segmented, Select } from "@/components/ui";
import { useLang } from "@/context/LanguageContext";
import { api, useStore } from "@/context/StoreContext";
import { landing } from "@/data/landing";
import { HOME } from "@/data/nav";
import { useCommand } from "@/hooks/useCommand";
import type { Category, Role } from "@/lib/domain/types";

/** يقبل مسارات داخلية فقط (يمنع إعادة التوجيه لموقع خارجي عبر ?next=) */
function safeNext(v: string | null) {
  return v && v.startsWith("/") && !v.startsWith("//") && !v.startsWith("/login") ? v : null;
}

const ROLES: { role: Role; icon: typeof UserRound }[] = [
  { role: "client", icon: UserRound },
  { role: "provider", icon: Building2 },
  { role: "admin", icon: ShieldAlert },
];

function Login() {
  const { pick, toggle, isAr, L, t } = useLang();
  const { providers } = useStore();
  const params = useSearchParams();
  const router = useRouter();
  const { run, busy } = useCommand();
  const next = safeNext(params.get("next"));
  const initialRole = (["provider", "admin"].includes(params.get("role") ?? "") ? params.get("role") : "client") as Role;
  const [role, setRole] = useState<Role>(initialRole);
  const [mode, setMode] = useState<"existing" | "register">(params.get("role") === "provider" ? "register" : "existing");
  const [type, setType] = useState<Category | null>(null);
  const [providerId, setProviderId] = useState(providers[0]?.id ?? "p1");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const Arrow = isAr ? ArrowLeft : ArrowRight;
  const network = useMemo(() => ({ hubX: 0.5, hubY: 0.5, radius: 0.46 }), []);

  const go = (r: Role) => router.push(next && (r === "client" || next.startsWith(HOME[r])) ? next : HOME[r]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const get = (k: string) => String(fd.get(k) ?? "").trim();
    const errs: Record<string, string> = {};

    if (role === "admin") {
      const r = await run("in", () => api.signIn({ role: "admin", name: pick("مشرف تجريبي", "Demo admin"), email: "" }));
      if (r.ok) go("admin");
      return;
    }

    if (role === "provider" && mode === "register") {
      if (!get("business")) errs.business = pick("اسم المنشأة مطلوب", "Business name is required");
      if (!type) errs.type = pick("اختر مجال الخدمة", "Choose a service type");
      if (!get("city")) errs.city = pick("المدينة مطلوبة", "City is required");
      if (!/^[+0-9\s-]{7,20}$/.test(get("phone"))) errs.phone = pick("أدخل رقم هاتف صحيحاً", "Enter a valid phone number");
      setErrors(errs);
      if (Object.keys(errs).length) return;
      const file = fd.get("licenseFile");
      const r = await run(
        "in",
        () => api.registerProvider({ name: get("business"), email: get("email"), city: get("city"), phone: get("phone"), type: type!, documentName: file instanceof File && file.size ? file.name : "" }),
        pick("أُنشئ ملف المزود — وثائقك قيد المراجعة", "Provider profile created — documents under review"),
      );
      if (r.ok) router.push("/provider");
      return;
    }

    if (role === "provider") {
      const p = providers.find((x) => x.id === providerId);
      const r = await run("in", () => api.signIn({ role: "provider", name: L(p), email: "", providerId }));
      if (r.ok) go("provider");
      return;
    }

    if (!get("name")) errs.name = pick("اكتب اسمك ليظهر في طلباتك", "Enter your name so it appears on your requests");
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const r = await run("in", () => api.signIn({ role: "client", name: get("name"), email: get("email") }));
    if (r.ok) go("client");
  }

  return (
    <div className="min-h-dvh bg-canvas lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <aside className="on-dark relative hidden overflow-hidden bg-navy-900 text-white lg:flex lg:flex-col">
        <ResourceNetwork className="absolute inset-0" config={network} focus={type} label={L(landing.hero.aria)} markSize={56} />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-gradient-to-b from-navy-900 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-navy-900 via-navy-900/90 to-transparent" />
        <div className="relative p-10">
          <Link href="/" aria-label={pick("الصفحة التعريفية", "Landing page")} className="pointer-events-auto inline-block rounded-lg">
            <Logo tone="light" height={40} />
          </Link>
        </div>
        <div className="relative mt-auto p-10">
          <h1 className="type-title max-w-md">{pick("كل الموارد التشغيلية، منصة واحدة.", "Every operational resource, one platform.")}</h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-white/60">{pick("موظفون، نقل، وتخزين — اطلب كعميل، أو اعرض مواردك كمزود.", "Staff, transport and storage — request as a customer, or offer your capacity as a provider.")}</p>
        </div>
      </aside>

      <main id="main" className="flex min-h-dvh flex-col px-5 py-6 md:px-12">
        <div className="flex items-center justify-between">
          <Link href="/" className="rounded-lg lg:invisible" aria-label={pick("الصفحة التعريفية", "Landing page")}>
            <Logo height={34} />
          </Link>
          <button type="button" onClick={toggle} className="h-10 rounded-xl px-3 text-[13px] font-semibold text-navy-700 hover:bg-surface">
            {isAr ? "English" : "العربية"}
          </button>
        </div>

        <div className="mx-auto w-full max-w-lg flex-1 py-10 md:py-14">
          <div className="inline-flex items-center gap-2 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
            <FlaskConical className="size-3.5" aria-hidden />
            {pick("دخول تجريبي — بدون كلمات مرور", "Demo sign-in — no passwords")}
          </div>
          <h2 className="type-title mt-4 text-ink">{pick("كيف تريد استخدام مَورِد؟", "How will you use MAWRID?")}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">{pick("لا يُنشأ حساب حقيقي ولا يُرسل رمز تحقق. كل البيانات تبقى في هذا المتصفح.", "No real account is created and no code is sent. All data stays in this browser.")}</p>

          <div className="mt-7 grid grid-cols-3 gap-2" role="radiogroup" aria-label={pick("نوع الحساب", "Account type")}>
            {ROLES.map(({ role: r, icon: Icon }) => {
              const on = role === r;
              return (
                <button
                  key={r}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => {
                    setRole(r);
                    setErrors({});
                  }}
                  className={`relative rounded-2xl border bg-surface p-3.5 text-start transition-[border-color,box-shadow] md:p-4 ${on ? "border-teal-500 shadow-[0_0_0_4px_rgb(78_158_152/0.15)]" : "border-line hover:border-line-strong"}`}
                >
                  {on && (
                    <span className="absolute top-3 end-3 grid size-5 place-items-center rounded-full bg-teal-600 text-white">
                      <Check className="size-3" strokeWidth={3} />
                    </span>
                  )}
                  <Icon className={`size-5 ${on ? "text-teal-600" : "text-navy-700"}`} aria-hidden />
                  <div className="mt-3 text-sm font-bold text-ink">{t(r)}</div>
                  <div className="mt-0.5 text-[11.5px] leading-snug text-muted max-sm:hidden">{r === "client" ? pick("اطلب وتابع", "Request & track") : r === "provider" ? pick("اعرض مواردك", "Offer capacity") : pick("لوحة تجريبية", "Demo console")}</div>
                </button>
              );
            })}
          </div>

          <form onSubmit={submit} className="mt-6 space-y-5 rounded-3xl border border-line bg-surface p-5 shadow-card md:p-7" noValidate key={`${role}-${mode}`}>
            {role === "client" && (
              <>
                <Field label={pick("الاسم", "Your name")} error={errors.name}>
                  <Input name="name" autoComplete="name" data-autofocus />
                </Field>
                <Field label={pick("البريد الإلكتروني", "Email")} optional hint={pick("للعرض فقط — لا تُرسل رسائل.", "Display only — nothing is sent.")}>
                  <Input name="email" type="email" dir="ltr" autoComplete="email" placeholder="name@company.om" />
                </Field>
              </>
            )}

            {role === "provider" && (
              <>
                <Segmented
                  label={pick("حساب المزود", "Provider account")}
                  value={mode}
                  onChange={(v) => {
                    setMode(v);
                    setErrors({});
                  }}
                  className="w-full [&>button]:flex-1 [&>button]:justify-center"
                  options={[
                    { value: "existing", label: pick("مزود تجريبي قائم", "Existing demo provider") },
                    { value: "register", label: pick("تسجيل مزود جديد", "Register new") },
                  ]}
                />
                {mode === "existing" ? (
                  <Field label={pick("اختر حساب المزود", "Choose a provider account")} hint={pick("مزودون افتراضيون بحالات مختلفة لتجربة المسارات.", "Fictional providers in different states to try each flow.")}>
                    <Select value={providerId} onChange={(e) => setProviderId(e.target.value)}>
                      {providers.map((p) => (
                        <option key={p.id} value={p.id}>
                          {L(p)} — {t(p.type)} · {t(p.status === "approved" ? "approved" : p.status)}
                        </option>
                      ))}
                    </Select>
                  </Field>
                ) : (
                  <>
                    <div>
                      <div className="mb-2 text-[13px] font-semibold text-ink">{pick("مجال الخدمة", "Service type")}</div>
                      <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label={pick("مجال الخدمة", "Service type")}>
                        {CATEGORIES.map(({ type: c, icon: Icon }) => (
                          <button
                            key={c}
                            type="button"
                            role="radio"
                            aria-checked={type === c}
                            onClick={() => setType(c)}
                            className={`flex items-center gap-2.5 rounded-xl border p-3 text-start text-sm font-semibold transition-colors ${type === c ? "border-teal-500 bg-teal-50 text-ink" : "border-line text-ink-2 hover:bg-canvas"}`}
                          >
                            <Icon className={`size-[18px] ${type === c ? "text-teal-600" : "text-navy-700"}`} aria-hidden />
                            <span className="min-w-0">
                              {t(c)}
                              <NodeGlyph type={c} size={7} className="ms-1.5 inline text-teal-500" />
                            </span>
                          </button>
                        ))}
                      </div>
                      {errors.type && <p className="mt-1.5 text-xs font-medium text-danger-700">{errors.type}</p>}
                    </div>
                    <div className="grid gap-5 sm:grid-cols-2">
                      <Field label={pick("اسم المنشأة", "Business name")} error={errors.business}>
                        <Input name="business" autoComplete="organization" />
                      </Field>
                      <Field label={pick("المدينة", "City")} error={errors.city}>
                        <Input name="city" placeholder={pick("مسقط", "Muscat")} autoComplete="address-level2" />
                      </Field>
                      <Field label={pick("الهاتف", "Phone")} error={errors.phone}>
                        <Input name="phone" type="tel" dir="ltr" placeholder="+968 9XXX XXXX" autoComplete="tel" />
                      </Field>
                      <Field label={pick("البريد الإلكتروني", "Email")} optional>
                        <Input name="email" type="email" dir="ltr" autoComplete="email" />
                      </Field>
                    </div>
                    <Field label={pick("السجل التجاري أو الهوية", "Commercial registration or ID")} optional hint={t("docsDemo")}>
                      <Input name="licenseFile" type="file" accept=".pdf,.png,.jpg,.jpeg" className="pt-2.5 text-sm file:me-3 file:rounded-lg file:border-0 file:bg-navy-50 file:px-3 file:py-1 file:text-xs file:font-semibold file:text-navy-700" />
                    </Field>
                  </>
                )}
              </>
            )}

            {role === "admin" && (
              <Notice tone="warning">
                {pick(
                  "لوحة إدارة تجريبية بدون أي مصادقة — متاحة لتجربة مسارات الاعتماد والنزاعات فقط. في الإنتاج يتطلب الوصول تسجيل دخول من الخادم، وصلاحية مشرف تُفرض في قاعدة البيانات، وسجل تدقيق.",
                  "A demo admin console with no authentication — available only to try approval and dispute flows. In production, access requires server-side sign-in, an admin permission enforced in the database, and an audit trail.",
                )}
              </Notice>
            )}

            <Button type="submit" size="lg" variant={role === "admin" ? "primary" : "accent"} className="w-full" loading={busy("in")}>
              {role === "admin" ? pick("فتح لوحة الإدارة التجريبية", "Open demo admin console") : role === "provider" && mode === "register" ? pick("إرسال التسجيل", "Submit registration") : pick("متابعة", "Continue")}
              <Arrow className="size-4" />
            </Button>
          </form>
          {next && <p className="mt-4 text-center text-xs text-muted">{pick("ستعود إلى الصفحة التي طلبتها بعد الدخول.", "You'll return to the page you requested after signing in.")}</p>}
        </div>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <Login />
    </Suspense>
  );
}
