import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";

/*
  POST /api/understand — يفهم محادثة العميل ويعيد الاحتياج (Brief) بشكل منظم + جملة تعاطف قصيرة.
  لا يقرر أسعاراً ولا مزودين: المنصة تطابق وتحسب من بياناتها (src/lib/domain/agent.ts)، وتضبط
  أي قيمة من هنا بحدودها (sanitizeBrief). عند أي خطأ يعود الموقع للفهم المحلي تلقائياً.

  متغيرات البيئة: ANTHROPIC_API_KEY (إلزامي)، ALLOWED_ORIGINS (اختياري، مفصولة بفواصل).
*/

const CITIES = ["Muscat", "Seeb", "Barka", "Sohar", "Nizwa", "Sur", "Duqm", "Salalah"] as const;
const KINDS = ["general", "loading", "forklift", "picking", "supervisor", "truck", "heavy", "refrigerated", "flatbed", "parcel", "warehouse", "cold", "yard"] as const;

const Brief = z.object({
  needs: z.array(
    z.object({
      category: z.enum(["employees", "shipping", "storage"]),
      kind: z.enum(KINDS),
      qty: z.number().int().nullable().describe("workers or trucks per day; null if not stated. Not used for storage."),
      area: z.number().int().nullable().describe("square metres for storage; null if not stated."),
    }),
  ),
  city: z.enum(CITIES).nullable(),
  date: z.string().nullable().describe("start date YYYY-MM-DD, resolved from relative words like tomorrow / next week / Saturday"),
  days: z.number().int().nullable().describe("duration in days (a week = 7, a month = 30)"),
  budget: z.number().nullable().describe("total budget in OMR if stated"),
});

const Output = z.object({
  brief: Brief,
  ack: z.string().describe("One short, warm sentence in the user's language acknowledging their situation. No prices, no provider names, no questions."),
});

const SYSTEM = `You are the understanding step of MAWRID's smart assistant, a demo 3PL marketplace in Oman (temporary staff, trucks, storage).
Read the whole conversation and return the customer's cumulative needs as structured data. Later messages update earlier ones; short replies like "5" or "Sohar" answer the assistant's previous question.

Kinds — employees: general, loading (loading/unloading), forklift (operator), picking (picking/packing/sorting), supervisor. shipping: truck, heavy (7-10 ton), refrigerated, flatbed (equipment), parcel (delivery van). storage: warehouse, cold (refrigerated), yard (open yard/containers).
A forklift operator alongside workers is a separate employees need. Chilled goods make both trucks and storage refrigerated/cold.
Cities: ${CITIES.join(", ")}. Map Arabic names (مسقط، السيب، بركاء، صحار، نزوى، صور، الدقم، صلالة) and well-known nearby areas to the closest one; null if none.
Leave a field null when the customer has not said it — never guess quantities, dates or budget. The app asks follow-up questions itself.
For "ack": if the user writes Arabic, reply in natural Gulf/Omani Arabic; otherwise English. One sentence, under 25 words.`;

const client = new Anthropic();

function cors(origin: string | null) {
  const allowed = (process.env.ALLOWED_ORIGINS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const ok = !allowed.length || (origin !== null && allowed.includes(origin));
  return {
    ok,
    headers: {
      "access-control-allow-origin": ok ? (origin ?? "*") : "null",
      "access-control-allow-methods": "POST, OPTIONS",
      "access-control-allow-headers": "content-type",
      vary: "origin",
    },
  };
}

export function OPTIONS(request: Request) {
  return new Response(null, { status: 204, headers: cors(request.headers.get("origin")).headers });
}

export async function POST(request: Request) {
  const { ok, headers } = cors(request.headers.get("origin"));
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...headers, "content-type": "application/json" } });
  if (!ok) return json({ error: "origin" }, 403);

  let input: { turns?: { from: string; text: string }[]; brief?: unknown; today?: string; lang?: string };
  try {
    input = await request.json();
  } catch {
    return json({ error: "bad_json" }, 400);
  }
  const turns = (input.turns ?? []).slice(-12).map((t) => `${t.from === "user" ? "Customer" : "Assistant"}: ${String(t.text).slice(0, 600)}`);
  if (!turns.length) return json({ error: "empty" }, 400);
  const today = /^\d{4}-\d{2}-\d{2}$/.test(input.today ?? "") ? input.today : new Date().toISOString().slice(0, 10);

  try {
    const response = await client.messages.parse({
      model: "claude-opus-5-5",
      max_tokens: 2000,
      system: SYSTEM,
      output_config: { effort: "low", format: zodOutputFormat(Output) },
      messages: [
        {
          role: "user",
          content: `Today is ${today}.\nWhat the app understood so far: ${JSON.stringify(input.brief ?? {})}\n\nConversation:\n${turns.join("\n")}`,
        },
      ],
    });
    if (response.stop_reason === "refusal" || !response.parsed_output) return json({ error: "no_output" }, 502);
    const { brief, ack } = response.parsed_output;
    // null ← غير موجود، بنفس شكل Brief في الموقع
    const clean = {
      needs: brief.needs.map((n) => ({ category: n.category, kind: n.kind, qty: n.qty ?? undefined, area: n.area ?? undefined })),
      city: brief.city ?? undefined,
      date: brief.date ?? undefined,
      days: brief.days ?? undefined,
      budget: brief.budget ?? undefined,
    };
    return json({ brief: clean, ack });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return json({ error: "rate_limited" }, 429);
    if (e instanceof Anthropic.APIError) return json({ error: "api", status: e.status }, 502);
    return json({ error: "unknown" }, 500);
  }
}
