// POST /api/search  { q } -> AI reads the sentence, code filters.  { q, intent } -> skip the AI (user edited the chips).
import { search, keywordSearch, rulesParse, cleanIntent } from "../../lib/search.js";
import { aiParse } from "../../lib/llm.js";

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

// ponytail: no rate limit; a flood only burns the free Gemini quota and search falls back to rules. Add Cloudflare rate limiting if it goes public at scale.
export async function onRequestPost({ request, env }) {
  let body;
  try { body = await request.json(); } catch { return json({ error: "Bad request" }, 400); }
  const q = typeof body.q === "string" ? body.q.trim().slice(0, 200) : "";
  if (!q && !body.intent) return json({ error: "Type what you feel like eating." }, 400);

  const t0 = Date.now();
  let intent, parser = "edited", note = null;
  if (body.intent) intent = cleanIntent(body.intent);
  else {
    try {
      if (!env.GEMINI_API_KEY) throw new Error("no key");
      ({ intent, model: parser } = await aiParse(q, env.GEMINI_API_KEY));
    } catch (e) {
      console.log("AI parse failed:", e.message);
      intent = rulesParse(q); parser = "rules";
      note = "The AI is busy, so this used simple keyword rules. Results may miss what you meant.";
    }
  }
  const out = search(intent);
  return json({ q, parser, ms: Date.now() - t0, note, ...out, baseline: q ? keywordSearch(q) : null });
}
