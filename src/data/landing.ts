// نصوص الصفحة التعريفية. مصدرها وصف المشروع (ملف ذاكرة مَورِد) ونصوص النموذج الأولي —
// لا أرقام أو عملاء أو شهادات مخترعة. أي رقم حقيقي يُضاف هنا فقط بعد تأكيده من الفريق.

export const landing = {
  nav: [
    { href: "#services", ar: "الخدمات", en: "Services" },
    { href: "#how", ar: "كيف تعمل", en: "How it works" },
    { href: "#providers", ar: "للمزودين", en: "For providers" },
    { href: "#platform", ar: "المنصة", en: "Platform" },
  ],
  hero: {
    eyebrow: { ar: "حلول لوجستية للغير · سلطنة عُمان", en: "Third-party logistics · Oman" },
    title: { ar: "مواردك التشغيلية،\nوقت ما تحتاجها.", en: "Your operational resources,\nexactly when you need them." },
    sub: {
      ar: "موظفون مؤقتون، شاحنات ونقل، ومساحات تخزين — من مزودين معتمدين، لفترات الضغط والاحتياج المؤقت، بدل التوظيف الدائم أو شراء المعدات.",
      en: "Temporary staff, trucks and storage space from approved providers — for peak periods and short-term needs, instead of permanent hiring or buying equipment.",
    },
    primary: { ar: "اطلب مورداً", en: "Request a resource" },
    secondary: { ar: "كيف تعمل؟", en: "How it works" },
    points: [
      { ar: "بدون تكلفة ثابتة طول السنة", en: "No year-round fixed cost" },
      { ar: "مزودون بوثائق معتمدة", en: "Providers with verified documents" },
      { ar: "طلب ومتابعة من منصة واحدة", en: "Request and track in one place" },
    ],
  },
  why: {
    kicker: { ar: "لماذا مَورِد", en: "Why MAWRID" },
    title: { ar: "الضغط مؤقت. لا تجعل تكلفته دائمة.", en: "Peaks are temporary. Their cost shouldn't be permanent." },
    items: [
      {
        ar: ["مرونة حسب الاحتياج", "زِد مواردك وقت المواسم وضغط العمل، وخفّضها بعدها — بالعدد والمدة التي تحددها."],
        en: ["Flex with demand", "Scale up for seasons and busy periods, then scale back — in the quantity and duration you choose."],
      },
      {
        ar: ["تكلفة على قدر الاستخدام", "ادفع مقابل المورد خلال فترة الطلب فقط، بدل رواتب ومركبات ومستودعات ثابتة طول السنة."],
        en: ["Pay for what you use", "Pay for the resource only during your request, instead of fixed salaries, vehicles and warehouses all year."],
      },
      {
        ar: ["مزودون موثّقون", "لا تُنشر أي خدمة قبل مراجعة وثائق المزود واعتماده من إدارة المنصة."],
        en: ["Verified providers", "No service is published before the provider's documents are reviewed and approved by the platform."],
      },
      {
        ar: ["كل شيء في مكان واحد", "قارن، اطلب، ادفع، تابع التنفيذ، وتواصل مع المزود من حساب واحد."],
        en: ["One place for everything", "Compare, request, pay, track and message the provider from one account."],
      },
    ],
  },
  services: {
    kicker: { ar: "الخدمات", en: "Services" },
    title: { ar: "ثلاث فئات تغطي احتياجك التشغيلي", en: "Three categories for your operational needs" },
    items: {
      employees: {
        ar: ["موظفون وعمالة مؤقتة", "موظفون مؤقتون أو بدوام جزئي حسب نوع المهمة والمدة.", ["عمال مستودعات وتحميل", "تجهيز وفرز الطلبات", "سائقو توصيل", "مشغلو رافعات شوكية"]],
        en: ["Employees & temporary staff", "Temporary or part-time staff by task type and duration.", ["Warehouse & loading crews", "Order picking & packing", "Delivery drivers", "Forklift operators"]],
      },
      shipping: {
        ar: ["الشحن والنقل", "شاحنات ومركبات إضافية لنقل البضائع داخل السلطنة.", ["شاحنات نقل عامة", "شاحنات مبردة", "شاحنات مسطحة", "نقل محلي مجدول"]],
        en: ["Shipping & transport", "Extra trucks and vehicles for moving goods across Oman.", ["General cargo trucks", "Refrigerated trucks", "Flatbed trucks", "Scheduled local transport"]],
      },
      storage: {
        ar: ["التخزين", "مساحات ومستودعات مرنة بمدة حجز تحددها.", ["مساحات تخزين قصيرة الأجل", "مستودعات مغلقة", "تخزين جاف ومبرد", "حجز باليوم"]],
        en: ["Storage", "Flexible spaces and warehouses for the duration you set.", ["Short-term storage space", "Enclosed warehouses", "Dry & chilled storage", "Daily booking"]],
      },
    },
  },
  how: {
    kicker: { ar: "كيف تعمل", en: "How it works" },
    title: { ar: "من الطلب إلى التنفيذ في خمس خطوات", en: "From request to delivery in five steps" },
    steps: [
      { ar: ["اختر الفئة", "تصفّح الموارد المنشورة وقارن الأسعار والمواقع والمزودين."], en: ["Choose a category", "Browse published resources and compare prices, locations and providers."] },
      { ar: ["حدّد احتياجك", "العدد، المدة، تاريخ البدء، وموقع تنفيذ الخدمة."], en: ["Define your need", "Quantity, duration, start date and service location."] },
      { ar: ["موافقة المزود", "يصل الطلب للمزود ليقبله أو يعتذر عنه."], en: ["Provider approval", "The request goes to the provider to accept or decline."] },
      { ar: ["الدفع والتنفيذ", "ادفع بعد القبول وتابع مراحل التنفيذ لحظة بلحظة."], en: ["Pay & execute", "Pay after acceptance and follow each stage of delivery."] },
      { ar: ["الإتمام والتقييم", "أكمل الطلب وقيّم الخدمة لتساعد غيرك في الاختيار."], en: ["Complete & review", "Close the request and rate the service to help others choose."] },
    ],
  },
  providers: {
    kicker: { ar: "للمزودين", en: "For providers" },
    title: { ar: "عندك موارد متاحة؟ اعرضها على الشركات اللي تحتاجها.", en: "Have idle capacity? Offer it to companies that need it." },
    sub: {
      ar: "سجّل منشأتك، ارفع وثائقك، وبعد الاعتماد انشر خدماتك واستقبل الطلبات. العمولة تُخصم من مستحقاتك ولا تُضاف على العميل.",
      en: "Register your business, upload your documents, and once approved publish services and receive requests. The commission is deducted from your payout, never added to the customer.",
    },
    steps: [
      { ar: "التسجيل واختيار مجال الخدمة", en: "Register and choose your service" },
      { ar: "رفع الهوية أو السجل التجاري", en: "Upload ID or commercial registration" },
      { ar: "مراجعة الوثائق واعتماد الإدارة", en: "Document review and admin approval" },
      { ar: "نشر الخدمات واستقبال الطلبات", en: "Publish services and receive requests" },
    ],
    fee: { ar: "عمولة المنصة في المرحلة التجريبية", en: "Platform commission in the pilot" },
    net: { ar: "صافي مستحقات المزود", en: "Provider net payout" },
    cta: { ar: "سجّل كمزود خدمة", en: "Register as a provider" },
  },
  platform: {
    kicker: { ar: "المنصة", en: "The platform" },
    title: { ar: "ثلاث واجهات، تجربة واحدة مترابطة", en: "Three workspaces, one connected flow" },
    roles: [
      { key: "client", ar: ["العميل", "يتصفح ويطلب ويدفع ويتابع ويقيّم."], en: ["Customer", "Browse, request, pay, track and review."] },
      { key: "provider", ar: ["المزود", "يدير وثائقه وخدماته وطلباته وتسوياته."], en: ["Provider", "Manage documents, services, requests and settlements."] },
      { key: "admin", ar: ["الإدارة", "تعتمد المزودين والموارد وتدير المدفوعات والشكاوى."], en: ["Admin", "Approve providers and resources, manage payments and disputes."] },
    ],
    cta: { ar: "جرّب المنصة التجريبية", en: "Try the demo platform" },
  },
  cta: {
    title: { ar: "جاهز تشغّل موسمك القادم بمرونة؟", en: "Ready to run your next peak season with flexibility?" },
    sub: { ar: "ابدأ من المنصة التجريبية وجرّب رحلة الطلب كاملة.", en: "Start in the demo platform and try the full request journey." },
  },
  footer: {
    about: {
      ar: "مَورِد — حلول لوجستية للغير (3PL): نوفّر للشركات الموارد التشغيلية وقت الحاجة من شبكة مزودين معتمدين.",
      en: "MAWRID — 3PL solutions: operational resources for businesses when they need them, from a network of approved providers.",
    },
    demo: {
      ar: "هذا نموذج أولي تجريبي: جميع المزودين والموارد والأسعار والطلبات المعروضة داخل المنصة افتراضية.",
      en: "This is an interactive prototype: all providers, resources, prices and requests inside the platform are fictional.",
    },
  },
};
