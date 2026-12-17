// Search core. The LLM (lib/llm.js) only turns a sentence into an intent; everything here is plain code,
// so a budget, time or diet limit can never be broken by the model.
import { DISHES, TAGS, CUISINES } from "./menu.js";

const DIETS = ["veg", "egg", "nonveg"], SPICES = ["mild", "spicy"], SORTS = ["best", "price", "eta", "rating"];
const num = (v, lo, hi) => (typeof v === "number" && isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v * 10) / 10)) : null);
const words = (a, max = 5) => (Array.isArray(a) ? a : [])
  .map(w => String(w).toLowerCase().replace(/[^a-z ]/g, "").trim().slice(0, 20)).filter(Boolean).slice(0, max);

// Trust boundary: whatever the model (or a browser) sends, only known fields and values survive.
export function cleanIntent(raw = {}) {
  const pick = (v, list) => (list.includes(v) ? v : null);
  const maxPrice = num(raw.maxPrice, 1, 5000), maxEta = num(raw.maxEta, 5, 120);
  const tags = (Array.isArray(raw.tags) ? raw.tags : []).filter(t => TAGS.includes(t));
  return {
    maxPrice: maxPrice && Math.round(maxPrice),
    maxEta: maxEta && Math.round(maxEta),
    diet: pick(raw.diet, DIETS),
    // "light" and "jain" are hard limits with their own field; models sometimes also send them as tags (shown twice)
    jain: raw.jain === true || tags.includes("jain"),
    light: raw.light === true || tags.includes("light"),
    spice: pick(raw.spice, SPICES),
    tags: tags.filter(t => t !== "light" && t !== "jain").slice(0, 6),
    cuisines: (Array.isArray(raw.cuisines) ? raw.cuisines : []).filter(c => CUISINES.includes(c)).slice(0, 4),
    include: words(raw.include),
    exclude: words(raw.exclude),
    minRating: num(raw.minRating, 1, 5),
    sort: pick(raw.sort, SORTS) || "best",
    ignored: words(raw.ignored, 4).map(w => w.slice(0, 40)),
    outOfScope: typeof raw.outOfScope === "string" && raw.outOfScope.trim() ? raw.outOfScope.trim().slice(0, 140) : null,
  };
}

// Each hard limit as [key, test]. Diet, jain and exclude are never relaxed (a veg user must never see chicken).
const LIMITS = [
  ["maxPrice", (d, i) => d.price <= i.maxPrice],
  ["maxEta", (d, i) => d.eta <= i.maxEta],
  ["minRating", (d, i) => d.rating >= i.minRating],
  ["light", (d, i) => d.tags.includes("light")],
  ["spice", (d, i) => (i.spice === "mild" ? d.spice <= 1 : d.spice >= 2)],
];
const isOn = (i, k) => (k === "light" ? i.light : i[k] != null);

function safe(d, i) {
  if (i.diet === "veg" && d.diet !== "v") return false;
  if (i.diet === "egg" && d.diet === "n") return false;
  if (i.diet === "nonveg" && d.diet !== "n") return false;
  if (i.jain && !d.tags.includes("jain")) return false;
  const text = `${d.name} ${d.tags.join(" ")}`.toLowerCase();
  return !i.exclude.some(w => text.includes(w));
}

// Rare tags say more than common ones: "protein" (12 dishes) should outrank "meal" (37 dishes). Plain IDF weights.
const WEIGHT = {};
for (const d of DISHES) for (const t of [...d.tags, ...d.cuisines]) WEIGHT[t] = (WEIGHT[t] || 0) + 1;
for (const t in WEIGHT) WEIGHT[t] = Math.log(DISHES.length / WEIGHT[t]);

function relevance(d, i) {
  const name = d.name.toLowerCase(), w = t => WEIGHT[t] || 0;
  const hits = i.tags.filter(t => d.tags.includes(t)).reduce((s, t) => s + w(t), 0)
    + i.cuisines.filter(c => d.cuisines.includes(c)).reduce((s, c) => s + w(c), 0)
    + i.include.filter(x => name.includes(x)).length * 3;
  const asked = i.tags.length + i.cuisines.length + i.include.length;
  return { hits, ok: asked === 0 || hits > 0 };
}

function reasons(d, i) {
  const r = [i.maxPrice ? `₹${d.price}, under ₹${i.maxPrice}` : `₹${d.price}`, i.maxEta ? `${d.eta} min, within ${i.maxEta}` : `${d.eta} min`];
  if (i.diet) r.push(d.diet === "v" ? "Veg" : d.diet === "e" ? "Egg" : "Non-veg");
  if (i.jain) r.push("Jain");
  if (i.light) r.push("Light");
  if (i.spice) r.push(i.spice === "mild" ? "Mild" : "Spicy");
  for (const t of i.tags) if (d.tags.includes(t) && !["light", "jain"].includes(t)) r.push(t[0].toUpperCase() + t.slice(1));
  if (i.minRating) r.push(`★ ${d.rating}`);
  return r;
}

const SORTERS = {
  best: (a, b) => b.hits - a.hits || b.d.rating - a.d.rating || a.d.eta - b.d.eta,
  price: (a, b) => a.d.price - b.d.price || b.hits - a.hits,
  eta: (a, b) => a.d.eta - b.d.eta || b.hits - a.hits,
  rating: (a, b) => b.d.rating - a.d.rating || b.hits - a.hits,
};

function run(i, skip = null) {
  const out = [];
  for (const d of DISHES) {
    if (!safe(d, i)) continue;
    if (LIMITS.some(([k, test]) => k !== skip && isOn(i, k) && !test(d, i))) continue;
    const { hits, ok } = relevance(d, i);
    if (ok) out.push({ d, hits });
  }
  out.sort(SORTERS[i.sort]);
  const perPlace = {}, picked = [];
  for (const x of out) { // at most 2 dishes per restaurant, so one place can't fill the list
    if ((perPlace[x.d.restaurant] = (perPlace[x.d.restaurant] || 0) + 1) <= 2) picked.push(x);
  }
  return picked;
}

const LABEL = { maxPrice: d => `₹${d.price}, over budget`, maxEta: d => `${d.eta} min, slower`, minRating: d => `★ ${d.rating}, lower rated`,
  light: () => "not light", spice: () => "spice level differs" };

export function search(intent, limit = 12) {
  const i = cleanIntent(intent);
  if (i.outOfScope) return { intent: i, results: [], nearMisses: [] };
  const results = run(i).slice(0, limit).map(({ d }) => ({ ...d, reasons: reasons(d, i) }));
  let nearMisses = [];
  if (!results.length) { // never bend a limit silently: show what is closest and which limit it breaks
    for (const [k] of LIMITS) if (isOn(i, k)) nearMisses.push(...run(i, k).slice(0, 2).map(({ d }) => ({ ...d, breaks: LABEL[k](d) })));
    nearMisses = nearMisses.filter((x, n, a) => a.findIndex(y => y.id === x.id) === n).slice(0, 4);
  }
  return { intent: i, results, nearMisses };
}

// "Before": how app search works today. Every word must appear in a dish, restaurant or cuisine name.
export function keywordSearch(q, limit = 6) {
  const ws = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!ws.length) return { count: 0, items: [] };
  const hits = DISHES.filter(d => {
    const text = `${d.name} ${d.restaurant} ${d.cuisines.join(" ")}`.toLowerCase();
    return ws.every(w => text.includes(w));
  });
  return { count: hits.length, items: hits.slice(0, limit) };
}

// Rules parser: the fallback when the AI is down, and the baseline the AI is measured against in evals.
export function rulesParse(q) {
  const s = ` ${q.toLowerCase()} `;
  const m = (re) => (s.match(re) || [])[1];
  const price = m(/(?:under|below|less than|within|upto|up to|max|<)\s*(?:rs\.?|₹|inr)?\s*(\d{2,4})/) || m(/(?:₹|rs\.?)\s*(\d{2,4})/) || m(/(\d{2,4})\s*(?:rs|rupees|₹)/);
  const eta = m(/(\d{1,3})\s*(?:min|mins|minutes)\b/) || (/\b(quick|fast)\b/.test(s) ? "20" : null);
  const diet = /\bnon[- ]?veg/.test(s) ? "nonveg" : /\begg(etarian)?\b/.test(s) && /\bveg/.test(s) ? "egg" : /\b(veg|vegetarian|pure veg)\b/.test(s) ? "veg" : null;
  const spice = /\b(not spicy|mild|less spicy|no spice)\b/.test(s) ? "mild" : /\bspicy\b/.test(s) ? "spicy" : null;
  const has = w => new RegExp(`\\b${w.replace("-", "[- ]")}s?\\b`).test(s);
  const sort = /\bcheap(est)?\b/.test(s) ? "price" : /\bfastest\b/.test(s) ? "eta" : /\b(best|top)[- ]rated\b/.test(s) ? "rating" : "best";
  return cleanIntent({
    maxPrice: price ? +price : null, maxEta: eta ? +eta : null, diet, spice, sort,
    jain: /\bjain\b/.test(s), light: /\blight\b/.test(s),
    tags: TAGS.filter(t => !["light", "jain"].includes(t) && has(t)),
    cuisines: CUISINES.filter(has),
  });
}
