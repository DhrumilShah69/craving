// Offline self-check of the search code (no AI). Usage: node evals/check.mjs
import assert from "node:assert/strict";
import { search, cleanIntent, rulesParse, keywordSearch } from "../lib/search.js";
import { TAGS, CUISINES } from "../lib/menu.js";

// 1. Junk from the model or a browser never survives.
const c = cleanIntent({ maxPrice: -5, maxEta: "fast", diet: "carnivore", tags: ["pizza", "<script>"], include: ["pa<neer"], sort: "drop table", hack: 1 });
assert.equal(c.maxPrice, 1); assert.equal(c.maxEta, null); assert.equal(c.diet, null);
assert.deepEqual(c.tags, ["pizza"]); assert.deepEqual(c.include, ["paneer"]); assert.equal(c.sort, "best"); assert.equal("hack" in c, false);

// A "light" tag becomes the light limit, never a second chip.
const l = cleanIntent({ tags: ["light", "soup"], light: true });
assert.equal(l.light, true); assert.deepEqual(l.tags, ["soup"]);

// 2. Property check: 2000 random intents, no result ever breaks a hard limit.
let n = 0;
for (let k = 0; k < 2000; k++) {
  const r = (a) => a[Math.floor(Math.random() * a.length)];
  const i = cleanIntent({
    maxPrice: r([null, 60, 100, 150, 250, 400]), maxEta: r([null, 15, 20, 30]), minRating: r([null, 4, 4.4]),
    diet: r([null, "veg", "egg", "nonveg"]), jain: Math.random() < 0.1, light: Math.random() < 0.3, spice: r([null, "mild", "spicy"]),
    tags: Math.random() < 0.5 ? [r(TAGS)] : [], cuisines: Math.random() < 0.3 ? [r(CUISINES)] : [], exclude: Math.random() < 0.2 ? ["paneer"] : [],
  });
  const { results, nearMisses } = search(i);
  for (const d of results) {
    n++;
    assert.ok(!i.maxPrice || d.price <= i.maxPrice); assert.ok(!i.maxEta || d.eta <= i.maxEta); assert.ok(!i.minRating || d.rating >= i.minRating);
    assert.ok(i.diet !== "veg" || d.diet === "v"); assert.ok(i.diet !== "nonveg" || d.diet === "n"); assert.ok(i.diet !== "egg" || d.diet !== "n");
    assert.ok(!i.jain || d.tags.includes("jain")); assert.ok(!i.light || d.tags.includes("light"));
    assert.ok(!i.exclude.length || !d.name.toLowerCase().includes("paneer"));
  }
  for (const d of nearMisses) { // a near miss may break one limit, never diet / jain / exclude, and must say what it breaks
    assert.ok(d.breaks); assert.ok(i.diet !== "veg" || d.diet === "v"); assert.ok(!i.jain || d.tags.includes("jain"));
  }
}

// 3. Before/after story holds: keyword search finds nothing for a sentence, rules catch the numbers.
assert.equal(keywordSearch("something light under 250 in 20 min").count, 0);
assert.ok(keywordSearch("biryani").count > 0);
const p = rulesParse("veg biryani under ₹300 in 30 mins");
assert.equal(p.maxPrice, 300); assert.equal(p.maxEta, 30); assert.equal(p.diet, "veg"); assert.deepEqual(p.tags, ["biryani"]);
assert.ok(search(rulesParse("pizza under 100")).nearMisses.length > 0);

console.log(`ok: ${n} results checked across 2000 random searches`);
