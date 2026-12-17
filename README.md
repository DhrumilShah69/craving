# Craving

Concept rebuild of food delivery search: type a sentence ("something light under ₹250 in 20 min"), get dishes that fit.
Gemini only reads the sentence into fixed fields; plain code does all filtering, so stated limits can't be broken by the model.
Restaurants and prices are fictional.

- `lib/menu.js` sample data · `lib/search.js` filter, rank, keyword baseline, rules fallback · `lib/llm.js` Gemini intent parser
- `functions/api/search.js` Cloudflare Pages Function · `public/` the page
- `node evals/check.mjs` offline self-check · `node evals/run.mjs` AI evals (needs `GEMINI_API_KEY` in `.dev.vars`), writes `public/evals.json`

Deploy: Cloudflare Pages, build output `public`, secret `GEMINI_API_KEY`.
