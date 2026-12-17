# Craving: "say it" food search (AI PM portfolio project 1)

Rebuild one painful flow of a food delivery app: search. Type "something light under Rs 250 in 20 min" instead of "biryani".

- [x] Sample menu data (fictional restaurants, Ahmedabad)
- [x] lib/search.js: keyword baseline (today's search), filter + rank, rules parser (fallback)
- [x] lib/llm.js: Gemini parses the sentence into a fixed intent; code validates it
- [x] functions/api/search.js (Cloudflare Pages Function)
- [x] public/: page with before/after, "how the AI understood you" chips, evals, guardrails, metrics
- [x] evals/: cases + runner, results shown on the page
- [x] Local preview check
- [ ] Deploy: GitHub repo + Cloudflare Pages + GEMINI_API_KEY secret (needs user's yes)
- [ ] Give to 3 to 5 real people, log feedback
