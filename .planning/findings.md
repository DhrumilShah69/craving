# Findings

- Key decision: the LLM only turns the sentence into a fixed intent (budget, time, diet, tags). Plain code does the filtering, so a price or time limit can never be broken by the model. Reasons shown on each result come from code, not the LLM.
- Gemini key copied from coach-relay/.dev.vars (personal free tier, never company credit).
- Dev server reuses coach-relay's wrangler (C:/dev/coach-relay/node_modules) to skip an install.
- All restaurants are fictional. No Swiggy/Zomato names, logos or look.
