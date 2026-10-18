"use client";

import { ArrowLeft, ArrowRight, Check, ClipboardList, Lock, UserRound, Building2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { CATEGORIES, Logo } from "@/components/brand";
import { Button } from "@/components/ui/Button";
import { Field, Input, Notice, Select } from "@/components/ui";
import { actions, useStore, type Role } from "@/context/StoreContext";
import { useLang } from "@/context/LanguageContext";
import type { Category } from "@/data/seed";
import type { DictKey } from "@/data/i18n";
import { HOME } from "@/data/nav";
import { notify } from "@/lib/toast";

const ENTRY: { role: Exclude<Role, "admin">; icon: typeof UserRound }[] = [
  { role: "client", icon: UserRound },
  { role: "requester", icon: ClipboardList },
  { role: "provider", icon: Building2 },
];

// حقول التسجيل الخاصة بكل مجال خدمة — نفس النموذج الأولي
function ProviderFields({ type }: { type: Category }) {
  const { pick } = useLang();
  const ar = pick("ar", "en") === "ar";
  const opts = (list: string[]) => (
    <>
      <option value="">{pick("اختر...", "Choose...")}</option>
      {list.map((o) => (
        <option key={o}>{o}</option>
      ))}
    </>
  );
  if (type === "employees")
    return (
      <>
        <Field label={pick("التخصصات المتاحة", "Staff specialty")}>
          <Select name="employeeCategory" required>
            {opts(ar ? ["تحميل وتفريغ", "تجهيز وفرز الطلبات", "تشغيل مستودعات", "قيادة رافعة شوكية", "أخرى"] : ["Loading", "Picking and packing", "Warehouse operations", "Forklift operation", "Other"])}
          </Select>
        </Field>
        <Field label={pick("عدد الموظفين المتاحين", "Available employee count")}>
          <Input name="employeeCount" type="number" min={1} placeholder="5" required />
        </Field>
        <Field label={pick("سنوات الخبرة", "Years of experience")}>
          <Input name="experience" type="number" min={0} placeholder="2" required />
        </Field>
      </>
    );
  if (type === "shipping")
    return (
      <>
        <Field label={pick("نوع الشحن", "Shipment type")}>
          <Select name="freightType" required>
            {opts(ar ? ["بضائع عامة", "شحن مبرد", "شحن ثقيل", "توصيل محلي"] : ["General cargo", "Refrigerated", "Heavy freight", "Local deliveries"])}
          </Select>
        </Field>
        <Field label={pick("نوع المركبة / الشاحنة", "Vehicle / truck type")}>
          <Input name="truckType" placeholder={pick("شاحنة 3 أطنان", "3-ton truck")} required />
        </Field>
        <Field label={pick("الحمولة القصوى (طن)", "Maximum load (tons)")}>
          <Input name="loadCapacity" type="number" min={0.1} step={0.1} placeholder="3" required />
        </Field>
        <Field label={pick("مدن ومناطق التغطية", "Coverage areas")}>
          <Input name="coverage" placeholder={pick("مسقط، صحار", "Muscat, Sohar")} required />
        </Field>
      </>
    );
  return (
    <>
      <Field label={pick("عنوان المستودع", "Warehouse address")}>
        <Input name="warehouseAddress" placeholder={pick("المنطقة الصناعية، مسقط", "Industrial area, Muscat")} required />
      </Field>
      <Field label={pick("المساحة المتاحة (م²)", "Available space (m²)")}>
        <Input name="area" type="number" min={1} placeholder="200" required />
      </Field>
      <Field label={pick("نوع التخزين", "Storage type")}>
        <Select name="storageType" required>
          {opts(ar ? ["جاف", "مبرد", "مجمد", "مغلق / آمن"] : ["Dry", "Chilled", "Frozen", "Secure indoor"])}
        </Select>
      </Field>
      <Field label={pick("التجهيزات والحماية", "Security & facilities")}>
        <Select name="security" required>
          {opts(ar ? ["كاميرات مراقبة", "حراسة وكاميرات", "إطفاء حريق", "متعدد التجهيزات"] : ["CCTV", "Security and CCTV", "Fire protection", "Multiple facilities"])}
        </Select>
      </Field>
    </>
  );
}

export default function LoginPage() {
  const { t, pick, toggle, isAr } = useLang();
  const { providers } = useStore();
  const router = useRouter();
  const [role, setRole] = useState<Exclude<Role, "admin"> | null>(null);
  const [type, setType] = useState<Category | null>(null);
  const [tab, setTab] = useState<"login" | "register">("login");
  const Arrow = isAr ? ArrowLeft : ArrowRight;

  const providerMode = role === "provider";
  const ready = role && (!providerMode || tab === "login" || type);

  function choose(r: Exclude<Role, "admin">) {
    setRole(r);
    setType(null);
    setTab(r === "provider" ? "register" : "login");
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!role) return;
    const fd = new FormData(e.currentTarget);
    const get = (k: string) => String(fd.get(k) ?? "").trim();
    if (providerMode && tab === "register") {
      if (!type) return notify(t("selectSpecialty"));
      const file = fd.get("licenseFile");
      actions.registerProvider({
        name: get("business"),
        city: get("city"),
        phone: get("phone"),
        type,
        documentName: file instanceof File ? file.name : "",
      });
      notify(t("registeredNotice"));
      router.push("/provider");
      return;
    }
    const providerId = providerMode ? (providers.find((p) => p.type === type)?.id ?? providers[0].id) : undefined;
    actions.signIn(role, get("fullname") || get("email"), providerId);
    notify(t("demoAuth"));
    router.push(HOME[role]);
  }

  return (
    <div className="min-h-dvh bg-canvas lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      {/* اللوحة التعريفية */}
      <aside className="relative hidden overflow-hidden bg-navy-900 p-12 text-white lg:flex lg:flex-col">
        <div className="hex-grid absolute inset-0" />
        <div className="absolute -bottom-32 -start-20 size-[420px] rounded-full bg-teal-500/25 blur-[110px]" />
        <Link href="/" className="relative">
          <Logo tone="light" size={44} />
        </Link>
        <div className="relative my-auto max-w-md">
          <div className="text-[13px] font-semibold tracking-wide text-teal-400">MAWRID PLATFORM · {t("demo")}</div>
          <h1 className="mt-4 text-4xl leading-tight font-bold">{t("authTitle")}</h1>
          <p className="mt-4 text-[15px] leading-relaxed text-white/65">{t("authIntro")}</p>
          <div className="mt-10 space-y-3">
            {CATEGORIES.map(({ type: c, icon: Icon }) => (
              <div key={c} className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3.5">
                <div className="grid size-10 place-items-center rounded-xl bg-teal-500/15 text-teal-400">
                  <Icon className="size-5" />
                </div>
                <div>
                  <div className="text-sm font-bold">{t(c)}</div>
                  <div className="text-xs text-white/55">{t(`${c}Desc` as DictKey)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="relative flex items-start gap-2 text-xs leading-relaxed text-white/45">
          <Lock className="mt-0.5 size-3.5 shrink-0" />
          {pick("واجهة تسجيل تجريبية — لا تستخدم معلومات حساسة أو كلمات مرور حقيقية.", "Prototype sign-in — do not enter real passwords or sensitive details.")}
        </div>
      </aside>

      {/* نموذج الدخول */}
      <main className="flex min-h-dvh flex-col px-5 py-6 md:px-12">
        <div className="flex items-center justify-between">
          <Link href="/" className="lg:invisible">
            <Logo size={38} caption={false} />
          </Link>
          <button type="button" onClick={toggle} className="h-9 rounded-xl px-3 text-[13px] font-semibold text-navy-700 hover:bg-white">
            {isAr ? "EN" : "عربي"}
          </button>
        </div>

        <div className="mx-auto w-full max-w-xl flex-1 py-10">
          <h2 className="text-2xl font-bold text-ink md:text-3xl">{t("role")}</h2>
          <p className="mt-2 text-sm text-muted">{t("roleAccess")}</p>

          <div className="mt-7 grid gap-3 sm:grid-cols-3">
            {ENTRY.map(({ role: r, icon: Icon }) => {
              const on = role === r;
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => choose(r)}
                  className={`relative rounded-2xl border bg-white p-4 text-start transition-all ${on ? "border-teal-500 ring-4 ring-teal-500/15" : "border-line hover:border-navy-700/30"}`}
                >
                  <span className={`absolute top-4 end-4 grid size-5 place-items-center rounded-full border ${on ? "border-teal-600 bg-teal-600 text-white" : "border-line"}`}>
                    {on && <Check className="size-3" strokeWidth={3} />}
                  </span>
                  <Icon className={`size-6 ${on ? "text-teal-600" : "text-navy-700"}`} />
                  <div className="mt-3 text-sm font-bold text-ink">{t(r)}</div>
                  <div className="mt-1 text-xs leading-relaxed text-muted">{t(`${r}Intro` as DictKey)}</div>
                </button>
              );
            })}
          </div>

          {!role && (
            <div className="mt-8 rounded-2xl border border-dashed border-line px-6 py-10 text-center text-sm text-muted">
              {pick("اختر نوع الحساب لتظهر الحقول المناسبة.", "Choose an account type to see the relevant fields.")}
            </div>
          )}

          {role && (
            <div className="mt-8 rounded-3xl border border-line bg-white p-5 md:p-7">
              <h3 className="text-lg font-bold text-ink">{providerMode ? t("onboarding") : t("basicInfo")}</h3>
              <p className="mt-1 text-sm text-muted">{providerMode ? t("providerIntro") : t(`${role}Intro` as DictKey)}</p>

              {providerMode && (
                <>
                  <div className="mt-6 text-[13px] font-semibold text-ink">{t("providerSubtypes")}</div>
                  <div className="mt-2.5 grid gap-2.5 sm:grid-cols-3">
                    {CATEGORIES.map(({ type: c, icon: Icon }) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setType(c)}
                        className={`rounded-xl border p-3 text-start transition-colors ${type === c ? "border-teal-500 bg-teal-50" : "border-line hover:bg-canvas"}`}
                      >
                        <Icon className={`size-5 ${type === c ? "text-teal-600" : "text-navy-700"}`} />
                        <div className="mt-2 text-sm font-bold text-ink">{t(c)}</div>
                        <div className="text-[11.5px] leading-snug text-muted">{t(`${c}Intro` as DictKey)}</div>
                      </button>
                    ))}
                  </div>
                </>
              )}

              <div className="mt-6 grid grid-cols-2 gap-1 rounded-xl bg-canvas p-1">
                {(["login", "register"] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setTab(k)}
                    className={`h-9 rounded-lg text-[13px] font-semibold ${tab === k ? "bg-white text-navy-800 shadow-sm" : "text-muted"}`}
                  >
                    {t(k === "login" ? "logIn" : "register")}
                  </button>
                ))}
              </div>

              {!ready && (
                <div className="mt-5">
                  <Notice tone="warning">{t("selectSpecialty")}</Notice>
                </div>
              )}

              {ready && (
                <form onSubmit={submit} className="mt-6 space-y-4" key={`${role}-${tab}-${type}`}>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {tab === "register" && !providerMode && (
                      <Field label={t("name")}>
                        <Input name="fullname" required />
                      </Field>
                    )}
                    <Field label={t("email")}>
                      <Input name="email" type="email" placeholder={providerMode ? "provider@example.com" : "user@example.com"} required />
                    </Field>
                    <Field label={t("password")}>
                      <Input name="password" type="password" minLength={6} placeholder="••••••••" required />
                    </Field>
                    {tab === "register" && (
                      <Field label={t("phone")}>
                        <Input name="phone" type="tel" pattern="[+0-9\s\-]{7,20}" placeholder="+968 9XXX XXXX" required dir="ltr" />
                      </Field>
                    )}
                  </div>

                  {providerMode && tab === "register" && type && (
                    <div className="space-y-4 rounded-2xl bg-canvas p-4 md:p-5">
                      <div className="text-sm font-bold text-ink">
                        {t("serviceInfo")} · {t(type)}
                      </div>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <Field label={pick("الاسم الكامل / اسم المنشأة", "Full name / Business name")}>
                          <Input name="business" required />
                        </Field>
                        <Field label={pick("رقم الهوية أو السجل التجاري", "Identity / Commercial registration number")}>
                          <Input name="commercialId" required />
                        </Field>
                        <Field label={t("city")}>
                          <Input name="city" placeholder={pick("مسقط", "Muscat")} required />
                        </Field>
                        <ProviderFields type={type} />
                      </div>
                      <Field label={pick("وثيقة إثبات الهوية / الترخيص", "Identity / Licence document")} hint={t("docsDemo")}>
                        <Input name="licenseFile" type="file" accept=".pdf,.png,.jpg,.jpeg" required className="pt-2.5" />
                      </Field>
                    </div>
                  )}

                  <Button type="submit" variant="primary" size="lg" className="w-full">
                    {tab === "login" ? t("enterAccount") : t("submitRegister")}
                    <Arrow className="size-4" />
                  </Button>
                  <Notice tone="warning">
                    {t("demoAuth")} {providerMode ? t("docsDemo") : ""}
                  </Notice>
                </form>
              )}
            </div>
          )}

          <p className="mt-6 text-center text-xs text-muted">
            {pick("تريد تجربة لوحة الإدارة؟ ادخل بأي حساب ثم اختر «الإدارة» من أعلى الصفحة.", "Want the admin console? Sign in with any account, then switch to “Admin” at the top.")}
          </p>
        </div>
      </main>
    </div>
  );
}
