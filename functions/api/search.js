// POST /api/search  { q } -> AI reads the sentence, code filters.  { q, intent } -> skip the AI (user edited the chips).
import { search, keywordSearch, rulesParse, cleanIntent } from "../../lib/search.js";
import { aiParse, workersParse, groqParse, CF_MODELS, GROQ_MODELS } from "../../lib/llm.js";

const DEFAULT_GROQ = "qwen/qwen3.8-27b";

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

// Same sentence, same reading: keep recent AI readings in this server's memory so repeats (and the example buttons) are instant.
// ponytail: per-server memory, lost on restart and not shared between Cloudflare locations; use KV if repeat traffic grows.
const seen = new Map();
const remember = (k, v) => { seen.set(k, v); if (seen.size > 500) seen.delete(seen.keys().next().value); };

// ponytail: no rate limit; a flood only burns the free Groq/Gemini quota and search falls back to rules. Add Cloudflare rate limiting if it goes public at scale.
export async function onRequestPost({ request, env }) {
  let body;
  try { body = await request.json(); } catch { return json({ error: "Bad request" }, 400); }
  const q = typeof body.q === "string" ? body.q.trim().slice(0, 200) : "";
  if (!q && !body.intent) return json({ error: "Type what you feel like eating." }, 400);

  const t0 = Date.now();
  let intent, parser = "edited", note = null;
  if (body.intent) intent = cleanIntent(body.intent);
  else {
    // Default: Groq Qwen (fastest and most accurate in evals), then Gemini, then rules.
    // body.engine picks one model from a fixed list; only the evals use it.
    const groqModel = typeof body.engine === "string" && body.engine.startsWith("groq:") && GROQ_MODELS.includes(body.engine.slice(5)) ? body.engine.slice(5) : null;
    const engine = body.engine === "gemini" || CF_MODELS[body.engine] || groqModel ? body.engine : "auto";
    const steps = engine === "auto" ? [() => groq(DEFAULT_GROQ), gemini]
      : groqModel ? [() => groq(groqModel)] : engine === "gemini" ? [gemini] : [() => workersParse(q, env.AI, engine)];
    function groq(m) { if (!env.GROQ_API_KEY) throw new Error("no groq key"); return groqParse(q, env.GROQ_API_KEY, m); }
    function gemini() { if (!env.GEMINI_API_KEY) throw new Error("no gemini key"); return aiParse(q, env.GEMINI_API_KEY); }
    const key = `${engine}|${q.toLowerCase().replace(/\s+/g, " ")}`;
    try {
      if (seen.has(key)) ({ intent, model: parser } = seen.get(key)), parser += ", remembered";
      else {
        let r, errs = [];
        for (const step of steps) { try { r = await step(); break; } catch (e) { errs.push(e.message); } }
        if (!r) throw new Error(errs.join(" | "));
        remember(key, r);
        ({ intent, model: parser } = r);
      }
    } catch (e) {
      console.log("AI parse failed:", e.message);
      intent = rulesParse(q); parser = "rules";
      note = "The AI is busy, so this used simple keyword rules. Results may miss what you meant.";
    }
  }
  const out = search(intent);
  return json({ q, parser, ms: Date.now() - t0, note, ...out, baseline: q ? keywordSearch(q) : null });
}
