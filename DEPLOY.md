# Deploy Bidsight — Free, Live, in ~10 Minutes

Same process as your other projects. You can reuse the SAME Gemini API key.

## 1 — Gemini key
Use your existing free key, or get one at https://aistudio.google.com/apikey
(no credit card). Don't paste it into any file.

## 2 — GitHub
1. New repo at https://github.com named `bidsight` → Create.
2. "uploading an existing file" → drag the *contents* in (keep `src/` and `api/`
   intact: you should see `src/main.jsx`, `src/App.jsx`, `api/analyze.js`).
3. Commit.

## 3 — Vercel
1. https://vercel.com → Add New… → Project → import `bidsight`.
2. Vercel auto-detects Vite — leave defaults.
3. Add Environment Variable: `GEMINI_API_KEY` = your key.
4. Deploy → you get `https://bidsight-xxxx.vercel.app`.

## 4 — Test
Open the link (incognito to confirm public) → Load sample tender → Analyze tender.

## Troubleshooting
- "Server is missing GEMINI_API_KEY" → add it in Vercel → Settings → Env Vars → Redeploy.
- Model/404 → set `GEMINI_MODEL` to `gemini-2.5-flash-lite`, redeploy.
- 429 rate limit → wait a minute or use `gemini-2.5-flash-lite`.
