# Bidsight — AI Tender & RFP Intelligence

Paste a tender / RFP and get a decision-ready brief in seconds: a Go / Caution /
No-Go recommendation, eligibility criteria as a self-check, key deadlines,
required documents, risk flags, and a suggested bid-response outline.

**Stack:** Vite + React + Gemini (serverless proxy) · Deploys free on Vercel.

## What it does
For a pasted tender the AI returns: a go/no-go recommendation + fit score +
verdict, a plain-English summary, all key dates/deadlines, the mandatory
eligibility criteria (as an interactive checklist), the documents to submit (as
a checklist), risk/red-flag clauses ranked by severity, and a bid-response
outline. It replaces hours of a bid manager manually reading a long tender.

## Run it
- **Live:** your Vercel URL after following `DEPLOY.md`.
- **Local:** `npm install` then `vercel dev` (the AI needs the serverless
  function; `npm run dev` alone serves only the UI).

## How the AI works
One document → one Gemini reasoning pass returning strict JSON, rendered as the
dashboard. The `GEMINI_API_KEY` lives in the `/api/analyze` serverless function
and never reaches the browser. Gemini "thinking" is disabled and the output
budget is large so the full brief returns as complete, valid JSON.

## Structure
```
bidsight/
├── api/analyze.js     # serverless proxy → Gemini (holds the key)
├── src/App.jsx        # the application
├── src/main.jsx
├── index.html
├── package.json
├── vite.config.js
├── .env.example       # GEMINI_API_KEY / GEMINI_MODEL
└── DEPLOY.md
```

## Disclaimer
Bidsight is an automated first-pass aid for bid teams. Always verify findings
against the original tender before submitting.
