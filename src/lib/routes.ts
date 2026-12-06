// روابط صفحات التفاصيل. المعرّف في الاستعلام (?id=) بدل مسار ديناميكي [id]
// حتى يُصدَّر الموقع كملفات ثابتة (output: "export") ويعمل داخل تطبيق الجوال بلا خادم.
const q = (id: string) => encodeURIComponent(id);

export const orderHref = (id: string) => `/orders/view?id=${q(id)}`;
export const chatHref = (id: string) => `/messages/view?id=${q(id)}`;
export const resourceHref = (id: string) => `/resources/view?id=${q(id)}`;
/** extra: استعلام إضافي جاهز مثل "qty=3&days=5". */
export const requestHref = (id: string, extra = "") => `/resources/request?id=${q(id)}${extra ? `&${extra}` : ""}`;
