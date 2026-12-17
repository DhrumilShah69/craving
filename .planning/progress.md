# Progress

- 17 Dec 2026: project created at C:\dev\craving (git init, fonts copied from coach-relay).
- Built: lib/menu.js (98 fictional dishes, 20 restaurants), lib/search.js, lib/llm.js, functions/api/search.js, public/ page, evals.
- evals/check.mjs passes (2000 random searches, no limit ever broken).
- Eval run v1 (evals/run-v1.txt): AI 20/21 answered right; 10 calls lost to Google 503/429. Rules parser 14/31 and served 22 dishes breaking a stated limit; keyword search 0 results on 26/28.
- Fixes after v1: "best rated" no longer becomes a 4.2 floor; retries in eval runner; 3 models with separate quotas; "ignored" no longer lists phrases that were mapped; rare tags weighted higher in ranking (IDF).
- Preview: launch.json entry "craving", http://127.0.0.1:8789
- Final eval run: AI 29/31 (core 13/14, meaning 11/11, guardrail 5/6), 0 limit-breaking results, median 860 ms. Left visible: Jain read as veg (arguably right), injection not refused (harmless, no min-price field). Not committed, not deployed.
- 17 Dec: LIVE https://craving-2lc.pages.dev (wrangler direct upload, project 'craving'). Waiting: user adds GEMINI_API_KEY secret, signs in to GitHub in the pane for the repo.
- 17 Dec: private repo DhrumilShah69/craving created in the built-in browser, main pushed. Key secret still missing on Cloudflare.
- 17 Dec: compared 4 Workers AI models via preview branch 'explore' (evals/runs/*.json); Gemini stays; in-memory repeat cache; commit d07f509 pushed and deployed. Key secret still not on Cloudflare.
- 17 Dec: Groq added; Qwen 3.8 27B on Groq = default (evals 30/31, 0.43 s), Gemini backup; commit 34f7deb pushed + deployed. Cloudflare secrets still empty.
- 17 Dec: GROQ_API_KEY secret added by user, redeployed; live search via Qwen ~0.35-0.4 s server time, checked in browser. Gemini backup secret not added.
