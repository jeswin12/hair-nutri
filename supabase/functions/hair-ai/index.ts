// Hair Nutri – server-side AI endpoint (Supabase Edge Function)
// Holds the Anthropic key, builds every prompt server-side, enforces allergen safety
// and daily usage limits. The mobile app never sees the Claude key.
//
// Actions:
//   { action: "plan",      deviceId, answers }
//   { action: "meal_swap", deviceId, answers, mealText }
//   { action: "food_swap", deviceId, answers, foodName }

const MODEL = "claude-haiku-4-5-20251001";
const LIMIT_PER_DEVICE_PER_DAY = 40;
const LIMIT_GLOBAL_PER_DAY = 1500;

type Answers = {
  firstName?: string;
  dietType?: string;
  hairConcern?: string;
  hairType?: string;
  cookingSkill?: string;
  cuisinePreference?: string;
  allergies?: string[];
  animalFoods?: string[];
};

// ── Allergen rules ─────────────────────────────────────────────────────────
// `safe` phrases are removed before checking, so "almond milk" doesn't trip Dairy
// (it still trips Nuts) and "gluten-free toast" doesn't trip Gluten.
const ALLERGENS: Record<string, { forbid: RegExp; safe?: RegExp; promptList: string }> = {
  Seafood: {
    forbid:
      /\b(fish|salmon|tuna|sardines?|mackerel|shrimps?|prawns?|crabs?|lobsters?|oysters?|mussels?|clams?|anchov(y|ies)|cod|tilapia|trout|seafood|scallops?|squid|octopus|herring|halibut|snapper|caviar|roe|calamari|surimi|pomfret|kingfish|hilsa|basa|seer)\b/i,
    safe: /\b(fish|seafood)[- ]free\b/gi,
    promptList:
      "ALL fish and shellfish of any kind (salmon, tuna, cod, trout, sardines, mackerel, prawns, shrimp, crab, oysters, mussels, fish sauce, fish oil, anchovies)",
  },
  Dairy: {
    forbid:
      /\b(milk|cheese|butter|ghee|yogh?urt|curd|paneer|cream|whey|kefir|raita|lassi|buttermilk|casein|khoa|mozzarella|parmesan|feta|ricotta|cheddar|labneh|skyr)\b/i,
    safe:
      /\b(almond|coconut|oat|soy|soya|rice|cashew|hemp|plant[- ]based|dairy[- ]free|vegan|non[- ]dairy)[- ](milk|yogh?urt|cheese|butter|cream|curd)\b|\b(peanut|almond|cashew|nut|seed|sunflower|cocoa|apple|pumpkin[- ]seed)[- ]butter\b|\bcoconut[- ]cream\b|\bdairy[- ]free\b/gi,
    promptList:
      "ALL dairy (milk, cheese, butter, ghee, yogurt, curd, paneer, cream, whey, raita, lassi, buttermilk)",
  },
  Gluten: {
    forbid:
      /\b(wheat|bread|toast|pasta|spaghetti|noodles|couscous|barley|rye|chapati|chapatis|roti|rotis|naan|paratha|seitan|crackers?|tortillas?|semolina|bulgur|farro|spelt|bagels?|muffins?|pancakes?|soy sauce|upma|poori|puri|dosa batter with wheat|maida|sooji|rava|pita|wrap|croutons?)\b/i,
    safe:
      /\bgluten[- ]free\s+[a-z-]+(\s+[a-z-]+)?|\brice noodles\b|\bcorn tortillas?\b|\b(rice|chickpea|lentil|buckwheat)[- ](pasta|noodles|flour wrap|wrap)\b|\btamari\b/gi,
    promptList:
      "ALL gluten (wheat, bread, toast, pasta, noodles, roti, chapati, naan, paratha, couscous, barley, rye, semolina/sooji/rava, maida, regular soy sauce). Only use clearly gluten-free alternatives and label them 'gluten-free'",
  },
  Nuts: {
    forbid:
      /\b(almonds?|walnuts?|cashews?|peanuts?|pistachios?|hazelnuts?|pecans?|macadamias?|brazil nuts?|pine nuts?|nuts|nut butter|praline|marzipan|nutella)\b/i,
    safe: /\bnut[- ]free\b/gi,
    promptList:
      "ALL nuts and peanuts (almonds, walnuts, cashews, peanuts, pistachios, hazelnuts, pecans, nut butters, almond milk)",
  },
  Soy: {
    forbid: /\b(soy|soya|tofu|tempeh|edamame|miso|natto)\b/i,
    safe: /\bsoy[- ]free\b/gi,
    promptList: "ALL soy (soy, soya, tofu, tempeh, edamame, miso, soy milk, soy sauce)",
  },
};

export function normaliseAllergies(list: unknown): string[] {
  if (!Array.isArray(list)) return [];
  return list.filter((a): a is string => typeof a === "string" && a in ALLERGENS);
}

export function findAllergens(text: string, allergies: string[]): string[] {
  const hits: string[] = [];
  for (const a of allergies) {
    const rule = ALLERGENS[a];
    if (!rule) continue;
    const cleaned = rule.safe ? text.replace(rule.safe, " ") : text;
    if (rule.forbid.test(cleaned)) hits.push(a);
  }
  return hits;
}

// ── Diet rules & conflict resolution ───────────────────────────────────────
const DIET_RULES: Record<string, string> = {
  Vegan:
    "VEGAN: Exclude ALL animal products without exception: no meat, poultry, fish, seafood, eggs, dairy (milk/cheese/yogurt/butter/ghee), or honey.",
  Vegetarian:
    "VEGETARIAN (lacto-vegetarian): Exclude all meat, poultry, fish, seafood AND EGGS entirely (no omelette, scrambled egg, mayonnaise, egg noodles, cakes made with egg). Dairy is permitted.",
  "Eggetarian (veg + eggs)":
    "EGGETARIAN: Exclude all meat, poultry, fish, and seafood entirely. Eggs and dairy are permitted.",
  "Pescatarian (fish only)":
    "PESCATARIAN: Exclude all meat and poultry. Fish and seafood are permitted. Eggs and dairy are also permitted.",
  "Keto / Low-carb":
    "KETO/LOW-CARB: Keep net carbohydrates under 25g per day. Exclude grains, sugar and starchy vegetables. Focus on meat, fish, eggs, full-fat dairy, nuts, seeds, avocado, non-starchy vegetables.",
};
const DEFAULT_DIET_RULE = "NON-VEGETARIAN: Meat, poultry, fish, seafood, eggs, and dairy are permitted.";

export function resolveProfile(raw: Answers) {
  const allergies = normaliseAllergies(raw.allergies);
  let dietType = raw.dietType || "Non-Vegetarian (eat everything)";
  let animalFoods = Array.isArray(raw.animalFoods) ? raw.animalFoods.filter((x) => typeof x === "string") : [];
  const notices: string[] = [];

  if (dietType === "Pescatarian (fish only)" && allergies.includes("Seafood")) {
    dietType = "Eggetarian (veg + eggs)";
    notices.push(
      `You chose pescatarian but are allergic to seafood, so your plan uses ${allergies.includes("Dairy") ? "eggs" : "eggs, dairy"} and plant proteins instead of fish.`,
    );
  }
  if (allergies.includes("Seafood")) animalFoods = animalFoods.filter((f) => !/fish|seafood/i.test(f));
  if (allergies.includes("Dairy")) animalFoods = animalFoods.filter((f) => !/dairy/i.test(f));
  if (dietType === "Vegan" && allergies.includes("Soy") && allergies.includes("Nuts")) {
    notices.push(
      "Vegan with soy and nut allergies limits protein options, so we lean on lentils, beans, chickpeas and seeds. Consider checking your plan with a dietitian.",
    );
  }

  return {
    firstName: (raw.firstName || "there").slice(0, 40),
    dietType,
    dietRule: DIET_RULES[dietType] ?? DEFAULT_DIET_RULE,
    hairConcern: (raw.hairConcern || raw.hairType || "general hair health").slice(0, 80),
    cookingSkill: (raw.cookingSkill || "Moderate").slice(0, 40),
    cuisine: (raw.cuisinePreference || "No preference").slice(0, 60),
    allergies,
    animalFoods,
    notices,
  };
}
type Profile = ReturnType<typeof resolveProfile>;

function allergyBlock(p: Profile): string {
  if (!p.allergies.length) return "ALLERGIES: None.";
  const lines = p.allergies.map((a) => `- ${a}: never include ${ALLERGENS[a].promptList}.`).join("\n");
  return `ALLERGIES (these OVERRIDE the diet rules and everything else; a single mistake can cause a serious reaction):\n${lines}\nIf the diet type would normally include an allergen, leave it out anyway.`;
}

export function buildPlanPrompt(p: Profile, feedback?: string): string {
  return `You are a hair nutrition expert and dietitian.

Generate a personalised 7-day hair nutrition meal plan for ${p.firstName}.

${allergyBlock(p)}

DIET TYPE: ${p.dietType}
Diet rules: ${p.dietRule}
${p.animalFoods.length ? `The user only eats these animal foods: ${p.animalFoods.join(", ")}. Do not include other animal foods.\n` : ""}MAIN HAIR CONCERN: ${p.hairConcern}. Prioritise nutrients that address it.
COOKING SKILL: ${p.cookingSkill}. Match meal complexity to this level.
CUISINE PREFERENCE: ${p.cuisine}.

NUTRIENT PRIORITIES:
- Thinning/Hair loss: Iron, Zinc, Protein
- Breakage: Biotin, Vitamin E, Protein
- Slow growth: Vitamin D, Iron, Omega-3
- Dryness: Omega-3, Vitamin A, Healthy fats
- Dandruff/Scalp: Zinc, Selenium, Vitamin B6

Write only final meal descriptions. Never include notes, corrections, or words like "wait" or "remove".
${feedback ? `\nIMPORTANT, your previous attempt broke the allergy rules: ${feedback}. Rewrite the whole plan so none of these appear.\n` : ""}
Return ONLY a valid JSON object, no markdown:
{
  "summary": "Exactly 2 short sentences. Sentence 1: an empathetic hook about their hair concern. Sentence 2: what this plan will do for them.",
  "topFoods": ["food1", "food2", "food3", "food4", "food5"],
  "weekPlan": [
    {"day": "Monday", "breakfast": "meal", "lunch": "meal", "dinner": "meal", "snack": "snack"}
    // ... 7 days, Monday to Sunday
  ],
  "keyNutrients": [
    {"name": "Nutrient", "reason": "2 sentences on why it helps their concern", "foods": ["food1", "food2", "food3", "food4"]}
    // ... 3 nutrients, always include Protein
  ],
  "disclaimer": "This is nutritional information only, not medical advice. Consult your doctor before making any dietary changes."
}`;
}

function swapPrompt(kind: "meal" | "food", p: Profile, item: string, feedback?: string): string {
  const n = kind === "meal" ? 2 : 3;
  return `You are a hair nutrition expert.
The user wants to swap this ${kind === "meal" ? "meal" : "power food"}: "${item}"

${allergyBlock(p)}

Diet type: ${p.dietType}. ${p.dietRule}
Cuisine preference: ${p.cuisine}
${kind === "meal" ? `Cooking skill: ${p.cookingSkill}\nHair concern: ${p.hairConcern}\n` : ""}
Suggest exactly ${n} alternative ${kind === "meal" ? "meals" : "foods"} with similar hair-nutrition value that strictly follow the allergy and diet rules${kind === "food" ? " and are commonly available" : ""}.
${feedback ? `Your previous suggestions broke the allergy rules (${feedback}). Do not repeat that.\n` : ""}
Return ONLY a valid JSON array of ${n} strings, no markdown.`;
}

// ── Claude call ────────────────────────────────────────────────────────────
type ClaudeFn = (prompt: string, maxTokens: number) => Promise<string>;

export function makeClaude(apiKey: string): ClaudeFn {
  return async (prompt, maxTokens) => {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({ model: MODEL, max_tokens: maxTokens, messages: [{ role: "user", content: prompt }] }),
    });
    if (!res.ok) throw new Error(`Anthropic ${res.status}`);
    const data = await res.json();
    if (data.stop_reason === "max_tokens") throw new Error("AI response was cut off");
    return String(data.content?.[0]?.text ?? "");
  };
}

function parseJson(text: string) {
  return JSON.parse(text.replace(/```json/g, "").replace(/```/g, "").trim());
}

function planTexts(plan: any): string[] {
  const out: string[] = [];
  for (const d of plan?.weekPlan ?? []) for (const k of ["breakfast", "lunch", "dinner", "snack"]) out.push(`${d.day} ${k}: ${d[k]}`);
  for (const f of plan?.topFoods ?? []) out.push(`top food: ${f}`);
  for (const n of plan?.keyNutrients ?? []) for (const f of n.foods ?? []) out.push(`${n.name} food: ${f}`);
  return out;
}

export function planViolations(plan: any, allergies: string[]): string[] {
  const v: string[] = [];
  for (const t of planTexts(plan)) {
    const hits = findAllergens(t, allergies);
    if (hits.length) v.push(`${t} [${hits.join(", ")}]`);
    if (/\bwait\b|\(remove/i.test(t)) v.push(`${t} [contains editing notes]`);
  }
  return v;
}

function validPlanShape(plan: any): boolean {
  return Array.isArray(plan?.weekPlan) && plan.weekPlan.length === 7 && Array.isArray(plan?.keyNutrients) && typeof plan?.summary === "string";
}

export async function generatePlan(claude: ClaudeFn, raw: Answers) {
  const p = resolveProfile(raw);
  let feedback: string | undefined;
  for (let attempt = 1; attempt <= 3; attempt++) {
    let plan: any;
    try {
      plan = parseJson(await claude(buildPlanPrompt(p, feedback), 3000));
    } catch {
      feedback = undefined;
      continue;
    }
    if (!validPlanShape(plan)) continue;
    const v = planViolations(plan, p.allergies);
    if (!v.length) return { plan, notices: p.notices, attempts: attempt };
    feedback = v.slice(0, 8).join("; ");
  }
  throw new HttpError(422, "We couldn't build a plan that safely avoids your allergies. Please try again.");
}

export async function generateSwap(claude: ClaudeFn, kind: "meal" | "food", raw: Answers, item: string) {
  const p = resolveProfile(raw);
  const n = kind === "meal" ? 2 : 3;
  let feedback: string | undefined;
  for (let attempt = 1; attempt <= 2; attempt++) {
    let arr: unknown;
    try {
      arr = parseJson(await claude(swapPrompt(kind, p, item.slice(0, 300), feedback), 400));
    } catch {
      continue;
    }
    if (!Array.isArray(arr)) continue;
    const safe = arr.filter((s): s is string => typeof s === "string" && !findAllergens(s, p.allergies).length);
    if (safe.length) return { alternatives: safe.slice(0, n) };
    feedback = arr.map(String).join("; ");
  }
  throw new HttpError(422, "No safe alternatives found. Please try again.");
}

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

// ── Usage limits (table: public.ai_usage) ──────────────────────────────────
async function checkAndRecordUsage(deviceId: string, action: string) {
  const url = Deno.env.get("SUPABASE_URL")!;
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const headers = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const count = async (filter: string) => {
    const r = await fetch(`${url}/rest/v1/ai_usage?select=id&created_at=gte.${since}${filter}`, {
      headers: { ...headers, Prefer: "count=exact", Range: "0-0" },
    });
    const range = r.headers.get("content-range") ?? "*/0";
    return Number(range.split("/")[1] ?? 0);
  };
  if ((await count("")) >= LIMIT_GLOBAL_PER_DAY) throw new HttpError(429, "Hair Nutri is very busy right now. Please try again later.");
  if ((await count(`&device_id=eq.${encodeURIComponent(deviceId)}`)) >= LIMIT_PER_DEVICE_PER_DAY)
    throw new HttpError(429, "You've reached today's limit. Please try again tomorrow.");
  await fetch(`${url}/rest/v1/ai_usage`, {
    method: "POST",
    headers,
    body: JSON.stringify({ device_id: deviceId, action }),
  });
}

// ── HTTP handler ───────────────────────────────────────────────────────────
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

if (typeof Deno !== "undefined" && typeof Deno.serve === "function") {
  Deno.serve(async (req) => {
    if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
    if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
    try {
      const body = await req.json().catch(() => ({}));
      const action = body?.action;
      const deviceId = String(body?.deviceId ?? "").slice(0, 100);
      const answers: Answers = body?.answers && typeof body.answers === "object" ? body.answers : {};
      if (!["plan", "meal_swap", "food_swap"].includes(action)) return json({ error: "Unknown action" }, 400);
      if (!deviceId) return json({ error: "Missing deviceId" }, 400);

      const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
      if (!apiKey) return json({ error: "Server not configured" }, 500);
      await checkAndRecordUsage(deviceId, action);
      const claude = makeClaude(apiKey);

      if (action === "plan") return json(await generatePlan(claude, answers));
      if (action === "meal_swap") {
        if (typeof body.mealText !== "string" || !body.mealText) return json({ error: "Missing mealText" }, 400);
        return json(await generateSwap(claude, "meal", answers, body.mealText));
      }
      if (typeof body.foodName !== "string" || !body.foodName) return json({ error: "Missing foodName" }, 400);
      return json(await generateSwap(claude, "food", answers, body.foodName));
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.message }, e.status);
      console.error(e);
      return json({ error: "Something went wrong. Please try again." }, 500);
    }
  });
}
