// نصوص الصفحة التعريفية. مصدرها وصف المشروع ونصوص النموذج الأولي —
// لا أرقام أداء أو عملاء أو شهادات مخترعة. أي رقم حقيقي يُضاف هنا فقط بعد تأكيده من الفريق.
// الرقم الوحيد المعروض (10%) هو عمولة المرحلة التجريبية المعتمدة في منطق المنصة نفسه.

import type { Category } from "@/lib/domain/types";

type T = { ar: string; en: string };
type TList = { ar: string[]; en: string[] };

export const landing = {
  nav: [
    { href: "#services", ar: "الخدمات", en: "Services" },
    { href: "#how", ar: "كيف تعمل", en: "How it works" },
    { href: "#why", ar: "لماذا مَورِد", en: "Why MAWRID" },
    { href: "#providers", ar: "للمزودين", en: "For providers" },
  ],
  hero: {
    eyebrow: { ar: "حلول لوجستية للغير · سلطنة عُمان", en: "Third-party logistics · Sultanate of Oman" },
    title: { ar: "موارد أعمالك،\nوقت ما تحتاجها.", en: "The resources your business needs,\nwhen you need them." },
    sub: {
      ar: "موظفون مؤقتون، نقل وشحن، ومساحات تخزين — من مزودين تُراجع المنصة وثائقهم قبل نشر خدماتهم. اطلب، استلم تأكيد المزود، وتابع التنفيذ من مكان واحد.",
      en: "Temporary staff, transport and storage — from providers whose documents are reviewed before anything is published. Request, get the provider's confirmation and track delivery in one place.",
    },
    primary: { ar: "اطلب مورداً", en: "Request a resource" },
    secondary: { ar: "انضم كمزود", en: "Join as a provider" },
    explore: { ar: "استكشف الشبكة", en: "Explore the network" },
    business: { ar: "شركات", en: "Businesses" },
    hint: { ar: "حرّك المؤشر داخل الشبكة، أو انقر عقدة لإرسال طلب.", en: "Move through the network, or click a node to send a request." },
    hintTouch: { ar: "المس عقدة لإرسال طلب.", en: "Tap a node to send a request." },
    aria: {
      ar: "رسم تفاعلي لشبكة مَورِد: شركات ترسل طلبات عبر المنصة إلى موظفين ووسائل نقل ومستودعات، وتعود الموارد إليها.",
      en: "Interactive illustration of the MAWRID network: businesses send requests through the platform to staff, vehicles and warehouses, and resources flow back.",
    },
  },
  services: {
    kicker: { ar: "الخدمات", en: "Services" },
    title: { ar: "ثلاثة أنواع من الموارد،\nوطريقة واحدة لطلبها.", en: "Three resource types.\nOne way to request them." },
    specifyLabel: { ar: "ما تحدده في الطلب", en: "What you specify" },
    pricingLabel: { ar: "التسعير", en: "Pricing" },
    examplesLabel: { ar: "أمثلة", en: "Examples" },
    items: {
      employees: {
        name: { ar: "القوى العاملة والتشغيل", en: "Workforce & operational staffing" },
        short: { ar: "موظفون مؤقتون أو بدوام جزئي حسب المهمة والمدة.", en: "Temporary or part-time staff by task and duration." },
        body: {
          ar: "عندما يرتفع الضغط في المواسم أو المشاريع القصيرة، اطلب العدد الذي تحتاجه للفترة التي تحتاجها — بدل التوظيف الدائم.",
          en: "When demand peaks for a season or a short project, request the headcount you need for exactly as long as you need it — instead of hiring permanently.",
        },
        examples: { ar: ["عمال تحميل وتفريغ", "تجهيز وفرز الطلبات", "مشغلو رافعات شوكية", "سائقو توصيل"], en: ["Loading crews", "Picking & packing", "Forklift operators", "Delivery drivers"] },
        unit: { ar: "لكل عامل في اليوم", en: "Per worker, per day" },
        specify: { ar: "عدد العمال، المدة، تاريخ البدء، والموقع", en: "Headcount, duration, start date and site" },
        cta: { ar: "تصفّح القوى العاملة", en: "Browse workforce" },
      },
      shipping: {
        name: { ar: "النقل والشحن", en: "Transport & freight" },
        short: { ar: "شاحنات ومركبات إضافية وقت الحاجة.", en: "Extra trucks and vehicles when you need them." },
        body: {
          ar: "وسّع قدرة النقل عند الحاجة بدل شراء مركبات تقف معظم السنة — من الشحن العام إلى المبرد.",
          en: "Extend your transport capacity on demand instead of buying vehicles that stand idle most of the year — from general to refrigerated cargo.",
        },
        examples: { ar: ["شاحنات نقل", "شاحنات مبردة", "شاحنات مسطحة", "شحن بضائع ونقل محلي"], en: ["Cargo trucks", "Refrigerated trucks", "Flatbed trucks", "Freight & local transport"] },
        unit: { ar: "لكل شحنة في اليوم", en: "Per shipment, per day" },
        specify: { ar: "عدد الشحنات، المدة، التاريخ، وموقع التحميل", en: "Shipments, duration, date and pickup location" },
        cta: { ar: "تصفّح وسائل النقل", en: "Browse transport" },
      },
      storage: {
        name: { ar: "التخزين والمستودعات", en: "Warehousing & storage" },
        short: { ar: "مستودعات ومساحات تخزين مرنة.", en: "Flexible warehouses and storage space." },
        body: {
          ar: "مساحة إضافية للمخزون أو البضائع لفترة محددة، تحجزها بالوحدات والأيام وتعيدها حين ينتهي احتياجك.",
          en: "Extra room for stock or goods for a defined period — booked by units and days, released when you no longer need it.",
        },
        examples: { ar: ["مساحات تخزين قصيرة الأجل", "مستودعات مغلقة", "تخزين بضائع تجارية"], en: ["Short-term storage", "Secure indoor warehouses", "Commercial goods storage"] },
        unit: { ar: "لكل وحدة تخزين في اليوم", en: "Per storage unit, per day" },
        specify: { ar: "عدد الوحدات، المدة، تاريخ البدء، والموقع", en: "Units, duration, start date and location" },
        cta: { ar: "تصفّح مساحات التخزين", en: "Browse storage" },
      },
    } satisfies Record<Category, { name: T; short: T; body: T; examples: TList; unit: T; specify: T; cta: T }>,
  },
  how: {
    kicker: { ar: "كيف تعمل", en: "How it works" },
    title: { ar: "من الطلب إلى التنفيذ\nفي أربع خطوات.", en: "From request to delivery\nin four steps." },
    steps: [
      { ar: ["اختر المورد", "تصفّح الموارد المنشورة حسب الفئة والمدينة، وقارن السعر والوحدة والمزود."], en: ["Select a resource", "Browse published resources by category and city, and compare price, unit and provider."] },
      { ar: ["أرسل متطلباتك", "العدد والمدة وتاريخ البدء والموقع — وترى التكلفة محسوبة قبل الإرسال."], en: ["Submit your requirements", "Quantity, duration, start date and location — with the cost calculated before you send."] },
      { ar: ["تأكيد المزود", "يراجع المزود الطلب فيقبله أو يعتذر عنه، ويصلك الرد في إشعاراتك."], en: ["Provider confirmation", "The provider reviews the request and accepts or declines; the answer reaches your notifications."] },
      { ar: ["تابع التنفيذ", "خط زمني واضح لكل مرحلة، ومحادثة مع المزود داخل الطلب نفسه."], en: ["Track the request", "A clear timeline for every stage, and messaging with the provider inside the request itself."] },
    ] as { ar: [string, string]; en: [string, string] }[],
    note: {
      ar: "هذا مسار العمل المقصود للمنصة. في النسخة التجريبية الحالية يتم تأكيد المزود بالانتقال إلى مساحة المزود، والدفع محاكاة فقط — لا توجد بوابة دفع أو تتبع موقع مرتبط بعد.",
      en: "This is the intended platform workflow. In the current demo, provider confirmation happens by switching to the provider workspace, and payment is simulated — no payment gateway or location tracking is connected yet.",
    },
  },
  why: {
    kicker: { ar: "لماذا مَورِد", en: "Why MAWRID" },
    title: { ar: "منصة واحدة\nبدل عشرات الاتصالات.", en: "One platform\ninstead of dozens of calls." },
    sub: {
      ar: "حين تتعامل كل شركة مع كل مزود مباشرة تتضاعف العلاقات. وحين يمر كل شيء عبر مكان واحد، يصبح التنسيق خطياً.",
      en: "When every business deals with every supplier directly, relationships multiply. When everything flows through one place, coordination becomes linear.",
    },
    without: { ar: "بدون منصة", en: "Without a platform" },
    with: { ar: "عبر مَورِد", en: "Through MAWRID" },
    direct: { ar: "علاقة مباشرة", en: "direct relationships" },
    via: { ar: "اتصالاً بالمنصة", en: "platform connections" },
    caption: { ar: "مثال توضيحي: 5 شركات و6 مزودين.", en: "Illustrative example: 5 businesses and 6 suppliers." },
    aria: {
      ar: "رسم توضيحي: خمس شركات وستة مزودين. بدون منصة تظهر 30 علاقة متشابكة، وعبر مَورِد تصبح 11 اتصالاً بالمركز.",
      en: "Diagram: five businesses and six suppliers. Without a platform there are 30 tangled relationships; through MAWRID there are 11 connections to the hub.",
    },
    items: [
      { ar: ["اكتشاف مركزي للموارد", "الموظفون والنقل والتخزين في سوق واحد، بفلاتر حسب الفئة والمدينة."], en: ["Centralized resource discovery", "Staff, transport and storage in one marketplace, filtered by category and city."] },
      { ar: ["طلب أسهل", "نموذج طلب من خطوتين، والتكلفة محسوبة أمامك قبل الإرسال."], en: ["Easier requests", "A two-step request form, with the cost calculated in front of you before you send."] },
      { ar: ["وضوح سير العمل", "لكل طلب حالة واضحة وخط زمني يبيّن من ينتظر من."], en: ["Workflow visibility", "Every request has a clear status and a timeline that shows who is waiting on whom."] },
      { ar: ["إدارة منظمة للخدمات", "الطلبات والمحادثات والتقييمات والتسويات مرتبطة بالطلب نفسه."], en: ["Organized service management", "Requests, messages, reviews and settlements stay attached to the request."] },
      { ar: ["تنسيق قابل للتوسع", "أضف مزودين وموارد جديدة دون أن يتضاعف عبء التنسيق."], en: ["Coordination that scales", "Add providers and resources without multiplying the coordination effort."] },
    ] as { ar: [string, string]; en: [string, string] }[],
  },
  providers: {
    kicker: { ar: "للمزودين", en: "For providers" },
    title: { ar: "حوّل طاقتك المتاحة\nإلى طلبات.", en: "Turn idle capacity\ninto requests." },
    sub: {
      ar: "لديك موظفون أو مركبات أو مساحات تخزين غير مستغلة بالكامل؟ اعرضها على الشركات التي تحتاجها، وأدر كل شيء من لوحة واحدة.",
      en: "Have staff, vehicles or storage space that isn't fully used? Offer it to the businesses that need it, and run everything from one console.",
    },
    journeyTitle: { ar: "رحلة الانضمام", en: "How joining works" },
    steps: [
      { ar: "سجّل منشأتك واختر مجال خدمتك", en: "Register and choose your service type" },
      { ar: "ارفع السجل التجاري أو الهوية", en: "Upload your commercial registration or ID" },
      { ar: "تراجع الإدارة وثائقك وتعتمدها", en: "The platform reviews and approves your documents" },
      { ar: "انشر خدماتك واستقبل الطلبات", en: "Publish services and receive requests" },
    ],
    manageTitle: { ar: "ما تديره من لوحة المزود", en: "What you manage in the provider console" },
    manage: [
      { ar: "الوثائق والاعتماد", en: "Documents & verification" },
      { ar: "الخدمات والأسعار", en: "Services & pricing" },
      { ar: "التقويم والأيام المتاحة", en: "Calendar & availability" },
      { ar: "الطلبات: قبول أو اعتذار", en: "Requests: accept or decline" },
      { ar: "التسويات وصافي المستحق", en: "Settlements & net payout" },
      { ar: "تقييمات العملاء", en: "Customer reviews" },
    ],
    fee: { ar: "عمولة المنصة في المرحلة التجريبية", en: "Platform commission in the pilot" },
    net: { ar: "صافي مستحقاتك", en: "Your net payout" },
    feeNote: { ar: "تُخصم العمولة من مستحقات المزود ولا تُضاف على سعر العميل.", en: "The commission is deducted from the provider's payout — never added to the customer's price." },
    cta: { ar: "سجّل كمزود خدمة", en: "Register as a provider" },
  },
  cta: {
    title: { ar: "كل الموارد. منصة واحدة.\nوقت ما تحتاجها.", en: "Every resource. One platform.\nWhen you need it." },
    sub: {
      ar: "جرّب رحلة الطلب كاملة في النسخة التجريبية: من اختيار المورد حتى تأكيد المزود وإتمام الخدمة.",
      en: "Try the full request journey in the demo: from choosing a resource to provider confirmation and completion.",
    },
    primary: { ar: "ابدأ كعميل", en: "Start as a customer" },
    secondary: { ar: "انضم كمزود", en: "Join as a provider" },
    note: { ar: "نسخة تجريبية: البيانات افتراضية وتُحفظ في متصفحك فقط.", en: "Demo version: all data is fictional and stays in your browser." },
  },
  footer: {
    about: {
      ar: "مَورِد — حلول لوجستية للغير (3PL): نربط الشركات بالموارد التشغيلية وقت الحاجة، من مزودين تُراجع وثائقهم.",
      en: "MAWRID — 3PL solutions: connecting businesses with operational resources when they need them, from providers whose documents are reviewed.",
    },
    demo: {
      ar: "هذا نموذج أولي تفاعلي: جميع المزودين والموارد والأسعار والطلبات داخل المنصة افتراضية، والدخول والدفع محاكاة.",
      en: "This is an interactive prototype: all providers, resources, prices and requests are fictional, and sign-in and payment are simulated.",
    },
    platform: { ar: "المنصة", en: "Platform" },
    links: [
      { href: "/login", ar: "دخول العملاء", en: "Customer sign-in" },
      { href: "/login?role=provider", ar: "تسجيل المزودين", en: "Provider registration" },
      { href: "/login?role=admin", ar: "لوحة الإدارة (تجريبية)", en: "Admin console (demo)" },
    ],
  },
};
