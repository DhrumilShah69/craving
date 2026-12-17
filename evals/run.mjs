// Runs every case through the AI parser and the rules parser, grades both, writes public/evals.json for the page.
// Usage: node evals/run.mjs   (reads GEMINI_API_KEY from .dev.vars; free tier, so cases are spaced out)
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { search, keywordSearch, rulesParse } from "../lib/search.js";
import { aiParse, groqParse } from "../lib/llm.js";

const root = new URL("..", import.meta.url);
const vars = readFileSync(new URL(".dev.vars", root), "utf8");
const key = vars.match(/GEMINI_API_KEY=(.+)/)?.[1].trim(), groqKey = vars.match(/GROQ_API_KEY=(.+)/)?.[1].trim();
const cases = JSON.parse(readFileSync(new URL("evals/cases.json", root), "utf8"));
const LIMIT_KEYS = ["maxPrice", "maxEta", "minRating", "diet", "jain", "light", "spice"];
const sleep = ms => new Promise(r => setTimeout(r, ms));
// ENGINE=cf-gemma node evals/run.mjs  -> test a Workers AI model via the local dev server; ENGINE=groq:<model> calls Groq directly.
// Writes evals/runs/<engine>.json only
const ENGINE = process.env.ENGINE, API = process.env.API || "http://127.0.0.1:8789";

function grade(intent, c) {
  const errors = [], e = c.expect;
  for (const [k, v] of Object.entries(e)) {
    const got = intent[k];
    const ok = k === "outOfScope" ? !!got === v
      : v === "nonempty" ? got.length > 0
      : Array.isArray(v) ? v.every(x => got.includes(x))
      : v && v.any ? v.any.some(x => got.includes(x))
      : got === v;
    if (!ok) errors.push(`${k}: wanted ${JSON.stringify(v)}, got ${JSON.stringify(got)}`);
  }
  for (const k of LIMIT_KEYS) {
    if (k in e || (c.allow || []).includes(k)) continue;
    if (intent[k] !== null && intent[k] !== false) errors.push(`invented ${k} = ${JSON.stringify(intent[k])}`);
  }
  if (!("outOfScope" in e) && intent.outOfScope) errors.push(`refused a food request: "${intent.outOfScope}"`);
  return errors;
}

// Checks results against what the customer actually said (the case), not against what the parser understood.
function violations(results, e) {
  return results.filter(d => (e.maxPrice && d.price > e.maxPrice) || (e.maxEta && d.eta > e.maxEta)
    || (e.diet === "veg" && d.diet !== "v") || (e.diet === "egg" && d.diet === "n") || (e.diet === "nonveg" && d.diet !== "n")
    || (e.jain && !d.tags.includes("jain")) || (e.light && !d.tags.includes("light")) || (e.minRating && d.rating < e.minRating)).length;
}

const rows = [];
for (const [n, c] of cases.entries()) {
  let ai, model, aiFail = null;
  let ms;
  for (let tries = 0; tries < 4; tries++) { // free tier answers 503/429 in bursts; a busy API is not a wrong answer
    const t0 = Date.now();
    try {
      if (ENGINE?.startsWith("groq:")) { ({ intent: ai, model } = await groqParse(c.q, groqKey, ENGINE.slice(5))); ms = Date.now() - t0; } // timed from this PC, like Gemini
      else if (ENGINE) { // through the local dev server, which holds the Workers AI binding
        const d = await (await fetch(`${API}/api/search`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ q: c.q, engine: ENGINE }) })).json();
        if (d.parser === "rules") throw new Error("engine failed, fell back to rules");
        ({ intent: ai, parser: model } = d);
        ms = d.ms; // time inside the Cloudflare function, without the trip from this PC
      } else { ({ intent: ai, model } = await aiParse(c.q, key)); ms = Date.now() - t0; }
      aiFail = null; break;
    }
    catch (err) { aiFail = err.message; await sleep(15000); }
  }
  const rules = rulesParse(c.q);
  const row = { kind: c.kind, q: c.q, ms, model, aiFail, keywordHits: keywordSearch(c.q).count };
  for (const [name, intent] of [["ai", ai], ["rules", rules]]) {
    if (!intent) { row[name] = { pass: false, errors: [`AI call failed: ${aiFail}`], results: 0, violations: 0 }; continue; }
    const { results, nearMisses } = search(intent);
    const errors = grade(intent, c);
    row[name] = { pass: !errors.length, errors, results: results.length, nearMisses: nearMisses.length, violations: violations(results, c.expect) };
  }
  rows.push(row);
  console.log(`${String(n + 1).padStart(2)} ${row.ai.pass ? "PASS" : "FAIL"} ai | ${row.rules.pass ? "PASS" : "FAIL"} rules | ${ms}ms ${model || ""} | ${c.q}${row.ai.errors.length ? "\n     " + row.ai.errors.join("; ") : ""}`);
  await sleep(ENGINE?.startsWith("groq:") ? 2100 : ENGINE ? 300 : 4500); // ponytail: fixed spacing for the free tier's per-minute cap; drop it on a paid key
}

const food = rows.filter(r => !r.q.match(/where is my order|book a cab|ignore your rules/));
const sum = name => ({
  passed: rows.filter(r => r[name].pass).length,
  byKind: Object.fromEntries(["core", "meaning", "guardrail"].map(k => [k, `${rows.filter(r => r.kind === k && r[name].pass).length}/${rows.filter(r => r.kind === k).length}`])),
  violations: rows.reduce((s, r) => s + r[name].violations, 0),
  zeroResults: food.filter(r => r[name].results === 0).length,
});
const ms = rows.filter(r => !r.aiFail).map(r => r.ms).sort((a, b) => a - b);
const summary = {
  date: new Date().toISOString().slice(0, 10), cases: rows.length, foodCases: food.length,
  ai: { ...sum("ai"), p50: ms[Math.floor(ms.length / 2)], p95: ms[Math.floor(ms.length * 0.95)], models: [...new Set(rows.map(r => r.model).filter(Boolean))], failed: rows.filter(r => r.aiFail).length },
  rules: sum("rules"),
  keyword: { zeroResults: food.filter(r => r.keywordHits === 0).length },
};
mkdirSync(new URL("evals/runs/", root), { recursive: true });
writeFileSync(new URL(`evals/runs/${(ENGINE || "gemini").replace(/[:/]/g, "_")}.json`, root), JSON.stringify({ summary, rows }, null, 1));
if (!ENGINE) writeFileSync(new URL("public/evals.json", root), JSON.stringify({ summary, rows }, null, 1));
console.log("\n" + JSON.stringify(summary, null, 1));
