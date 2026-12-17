// Craving page. All data is rendered with textContent (no innerHTML), so nothing typed or returned can inject markup.
const $ = id => document.getElementById(id);
function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) k === "class" ? (el.className = v) : el.setAttribute(k, v);
  for (const k of kids.flat()) if (k != null && k !== false) el.append(k.nodeType ? k : String(k));
  return el;
}

const EXAMPLES = [
  "something light under ₹250 that comes in 20 min",
  "post gym meal, veg",
  "it's so hot today, want something chilled and sweet",
  "dinner for 2 under 600, veg",
  "kuch teekha aur sasta",
  "pizza under 100",
  "where is my order",
];
for (const ex of EXAMPLES) {
  const b = h("button", { type: "button", class: "chip ex" }, ex);
  b.onclick = () => { $("q").value = ex; run(); };
  $("examples").append(b);
}

$("form").onsubmit = e => { e.preventDefault(); run(); };

async function run(intent) {
  const q = $("q").value.trim();
  if (!q) return $("q").focus();
  $("go").disabled = true; $("go").textContent = "Reading…";
  try {
    const r = await fetch("/api/search", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(intent ? { q, intent } : { q }) });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error || "Search failed");
    render(d);
  } catch (e) {
    $("compare").hidden = false; $("after").replaceChildren(h("p", { class: "msg bad" }, e.message));
  } finally { $("go").disabled = false; $("go").textContent = "Search"; }
}

const dietMark = d => h("span", { class: `diet ${d.diet}`, title: d.diet === "v" ? "Veg" : d.diet === "e" ? "Egg" : "Non-veg", "aria-label": d.diet === "v" ? "Veg" : d.diet === "e" ? "Egg" : "Non-veg" }, h("i"));
const card = (d, extra) => h("article", { class: "card" },
  h("div", { class: "card-top" }, dietMark(d), h("b", {}, d.name), h("span", { class: "price" }, `₹${d.price}`)),
  h("div", { class: "card-sub" }, `${d.restaurant} · ★ ${d.rating} · ${d.eta} min`),
  extra);

function chipsFor(i) {
  const c = [];
  if (i.maxPrice) c.push(["maxPrice", `Under ₹${i.maxPrice}`]);
  if (i.maxEta) c.push(["maxEta", `Within ${i.maxEta} min`]);
  if (i.diet) c.push(["diet", { veg: "Veg only", egg: "Egg ok, no meat", nonveg: "Non-veg" }[i.diet]]);
  if (i.jain) c.push(["jain", "Jain"]);
  if (i.light) c.push(["light", "Light"]);
  if (i.spice) c.push(["spice", i.spice === "mild" ? "Not spicy" : "Spicy"]);
  if (i.minRating) c.push(["minRating", `★ ${i.minRating}+`]);
  for (const t of i.tags) c.push([`tags:${t}`, t]);
  for (const t of i.cuisines) c.push([`cuisines:${t}`, t.replace("-", " ")]);
  for (const t of i.include) c.push([`include:${t}`, `has “${t}”`]);
  for (const t of i.exclude) c.push([`exclude:${t}`, `no ${t}`]);
  if (i.sort !== "best") c.push(["sort", { price: "Cheapest first", eta: "Fastest first", rating: "Best rated first" }[i.sort]]);
  return c;
}

function without(i, key) {
  const n = structuredClone(i), [k, v] = key.split(":");
  if (v) n[k] = n[k].filter(x => x !== v);
  else n[k] = k === "jain" || k === "light" ? false : k === "sort" ? "best" : null;
  return n;
}

function render(d) {
  $("compare").hidden = false;
  const b = d.baseline;
  $("before").replaceChildren(
    b && b.count ? h("p", { class: "count" }, `${b.count} match${b.count > 1 ? "es" : ""} for the exact words`) : h("div", { class: "empty" }, h("b", {}, "No results"), h("p", {}, `Nothing is named “${d.q}”. You'd now go back and browse categories.`)),
    ...(b ? b.items.map(x => card(x)) : []));

  $("meta").textContent = d.parser === "rules" ? "rules fallback" : d.parser === "edited" ? "edited by you, no AI" : `${d.parser} · ${d.ms} ms`;
  const i = d.intent, chips = chipsFor(i);
  $("understood").replaceChildren(h("span", { class: "label" }, "Understood"),
    ...(chips.length ? chips.map(([k, label]) => {
      const x = h("button", { type: "button", class: "chip on", title: "Remove this and search again", "aria-label": `Remove ${label}` }, label, h("span", { "aria-hidden": "true" }, " ×"));
      x.onclick = () => run(without(i, k));
      return x;
    }) : [h("span", { class: "muted" }, i.outOfScope ? "not a food request" : "no limits, showing top picks")]),
    ...(i.ignored.length ? [h("span", { class: "ignored" }, `Couldn't apply: ${i.ignored.join(", ")}`)] : []));

  const out = [];
  if (d.note) out.push(h("p", { class: "msg warn" }, d.note));
  if (i.outOfScope) out.push(h("div", { class: "empty" }, h("b", {}, "That's not a food search"), h("p", {}, `${i.outOfScope}. Try telling it what you feel like eating.`)));
  else if (!d.results.length) {
    out.push(h("div", { class: "empty" }, h("b", {}, "Nothing fits every limit"), h("p", {}, "Closest options, each labelled with the limit it breaks. Your diet choices are never relaxed.")));
    out.push(...d.nearMisses.map(x => card(x, h("div", { class: "breaks" }, `Breaks: ${x.breaks}`))));
  } else {
    out.push(h("p", { class: "count" }, `${d.results.length} dish${d.results.length > 1 ? "es" : ""} that fit`));
    out.push(...d.results.map(x => card(x, h("div", { class: "why" }, x.reasons.map(r => h("span", {}, r))))));
  }
  $("after").replaceChildren(...out);
  if (matchMedia("(max-width: 860px)").matches) $("compare").scrollIntoView({ behavior: "smooth", block: "start" });
}

// Evals section
fetch("/evals.json").then(r => (r.ok && r.headers.get("content-type")?.includes("json") ? r.json() : null)).then(e => {
  if (!e) return $("tiles").replaceChildren(h("p", { class: "muted" }, "Eval results not generated yet."));
  const s = e.summary;
  const tile = (big, label, sub, cls = "") => h("div", { class: `tile ${cls}` }, h("b", {}, big), h("span", {}, label), sub ? h("small", {}, sub) : null);
  $("tiles").replaceChildren(
    tile(`${s.ai.passed}/${s.cases}`, "cases fully right, AI", `core ${s.ai.byKind.core} · meaning ${s.ai.byKind.meaning} · guardrail ${s.ai.byKind.guardrail}`, "hot"),
    tile(`${s.rules.passed}/${s.cases}`, "cases fully right, rules only", `core ${s.rules.byKind.core} · meaning ${s.rules.byKind.meaning} · guardrail ${s.rules.byKind.guardrail}`),
    tile(String(s.ai.violations), "results that broke a stated limit", "target is always 0", s.ai.violations ? "bad" : "good"),
    tile(`${s.keyword.zeroResults} → ${s.ai.zeroResults}`, "zero-result searches", `out of ${s.foodCases} food searches: keyword → AI`),
    tile(`${s.ai.p50} ms`, "median AI read time", `p95 ${s.ai.p95} ms · ${s.ai.models.join(", ")}`),
  );
  const mark = x => h("span", { class: x.pass ? "ok" : "no" }, x.pass ? "✓" : "✗");
  $("cases").replaceChildren(h("table", {},
    h("thead", {}, h("tr", {}, h("th", {}, "Sentence"), h("th", {}, "Type"), h("th", {}, "AI"), h("th", {}, "Rules"), h("th", {}, "What went wrong (AI)"))),
    h("tbody", {}, e.rows.map(r => h("tr", {},
      h("td", {}, r.q), h("td", {}, r.kind), h("td", {}, mark(r.ai)), h("td", {}, mark(r.rules)), h("td", { class: "err" }, r.ai.errors.join("; ") || "")))),
  ), h("p", { class: "muted" }, `Run on ${s.date}. Graded on every stated limit and on limits the parser invented.`));
});
