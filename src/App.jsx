import React, { useState, useEffect, useMemo, useRef } from "react";
import * as pdfjsLib from "pdfjs-dist";
import mammoth from "mammoth/mammoth.browser";

// Bundle the PDF worker with Vite so its version always matches the library.
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url
).toString();

/**
 * ============================================================================
 * BIDSIGHT — AI Tender & RFP Intelligence  (premium upload edition)
 * ----------------------------------------------------------------------------
 * Upload or paste a tender → decision-ready brief: Go/Caution/No-Go, eligibility
 * self-check, deadlines, required documents, risk flags, bid-response outline.
 *
 * Real upload methods: drag & drop, multi-file, folder, PDF + DOCX + TXT
 * extraction (in-browser), and import from a public document URL.
 * Google Drive / OneDrive / Dropbox / Email are presented honestly as
 * connect-on-setup sources (each needs OAuth or a backend pipeline).
 * ========================================================================== */

/* ---- Design tokens: premium institutional "bid desk" (navy + gold) ------- */
const STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;500;600;700;800&family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@400;500;600&display=swap');

:root{
  --bg:#0c1730; --bg2:#0f1d3a; --surface:#ffffff; --panel:#f5f8fc; --ink:#0f1b2d; --ink2:#3c4a5e;
  --muted:#74808f; --faint:#aab3bf; --line:#e2e8f1; --navy:#13294b; --navy2:#1c3a66; --gold:#c9a227;
  --go:#1f8a5b; --caution:#bf8a1e; --nogo:#c0392b;
  --go-bg:#e6f3ec; --caution-bg:#f7efdb; --nogo-bg:#f8e8e6;
  --high:#c0392b; --med:#bf8a1e; --low:#5b6776;
  --sans:'IBM Plex Sans',system-ui,sans-serif;
  --mono:'IBM Plex Mono',ui-monospace,monospace;
  --disp:'Sora',var(--sans);
}
*{box-sizing:border-box}
html,body,#root{margin:0;background:#0c1730}
.bs-root{font-family:var(--sans);color:var(--ink);min-height:100vh;width:100%;line-height:1.55;
  background:
    radial-gradient(1200px 600px at 85% -5%, rgba(201,162,39,.10), transparent 55%),
    radial-gradient(900px 500px at 0% 0%, rgba(28,58,102,.55), transparent 55%),
    linear-gradient(180deg,#0c1730 0%,#0c1730 240px,#eef2f8 240px,#eef2f8 100%);}
.bs-wrap{max-width:1180px;margin:0 auto;padding:26px 24px 40px}

.bs-top{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:14px;padding-bottom:26px}
.bs-brand{display:flex;align-items:center;gap:13px}
.bs-logo{width:46px;height:46px;border-radius:11px;flex:none;background:linear-gradient(150deg,var(--gold),#e7c659);
  display:grid;place-items:center;position:relative;box-shadow:0 8px 24px rgba(201,162,39,.35)}
.bs-logo:before{content:"";width:17px;height:17px;border:3px solid var(--navy);border-radius:50%}
.bs-logo:after{content:"";position:absolute;width:6px;height:6px;background:var(--navy);border-radius:50%}
.bs-title{font-family:var(--disp);font-weight:800;font-size:25px;letter-spacing:-.5px;line-height:1;color:#fff}
.bs-sub{font-family:var(--mono);font-size:10px;color:var(--gold);text-transform:uppercase;letter-spacing:2.5px;margin-top:6px}
.bs-pill{font-family:var(--mono);font-size:10.5px;color:#cdd8ea;border:1px solid rgba(255,255,255,.18);
  background:rgba(255,255,255,.06);padding:7px 13px;border-radius:99px;letter-spacing:.5px}

.bs-hero{background:var(--surface);border:1px solid var(--line);border-radius:18px;padding:30px;
  box-shadow:0 24px 60px -28px rgba(8,20,45,.55)}
.bs-h1{font-family:var(--disp);font-weight:700;font-size:23px;color:var(--navy);letter-spacing:-.4px}
.bs-h2{color:var(--ink2);font-size:14px;margin-top:6px}

.bs-drop{margin-top:20px;border:2px dashed var(--line);border-radius:14px;background:var(--panel);
  padding:38px 24px;text-align:center;transition:.18s;cursor:pointer}
.bs-drop:hover{border-color:var(--navy2);background:#eef3fa}
.bs-drop.over{border-color:var(--gold);background:#fbf6e6}
.bs-dropicon{width:52px;height:52px;margin:0 auto 14px;border-radius:50%;background:var(--navy);
  display:grid;place-items:center;box-shadow:0 10px 26px -10px rgba(19,41,75,.6)}
.bs-droptitle{font-family:var(--disp);font-weight:600;font-size:17px;color:var(--navy)}
.bs-dropsub{font-size:13px;color:var(--muted);margin-top:5px}
.bs-formats{font-family:var(--mono);font-size:10.5px;color:var(--faint);letter-spacing:1px;margin-top:12px;text-transform:uppercase}

.bs-sources{display:flex;gap:10px;flex-wrap:wrap;margin-top:18px;align-items:stretch}
.bs-src{display:flex;align-items:center;gap:8px;font-family:var(--sans);font-weight:500;font-size:13px;
  padding:10px 15px;border-radius:10px;border:1px solid var(--line);background:var(--surface);color:var(--ink);cursor:pointer;transition:.14s}
.bs-src:hover{border-color:var(--navy2);box-shadow:0 6px 16px -10px rgba(19,41,75,.5)}
.bs-src.ghost{color:var(--muted);background:var(--panel)}
.bs-src .ic{width:17px;height:17px;flex:none;color:var(--navy)}
.bs-src.ghost .ic{color:var(--muted)}
.bs-src .setup{font-family:var(--mono);font-size:8.5px;letter-spacing:.5px;text-transform:uppercase;color:var(--gold);border:1px solid var(--line);border-radius:5px;padding:1px 5px;margin-left:2px}
.bs-srcsep{width:1px;background:var(--line);margin:2px}

.bs-urlbar{display:flex;gap:10px;margin-top:16px;flex-wrap:wrap}
.bs-input{flex:1;min-width:220px;background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:11px 14px;font-family:var(--mono);font-size:12.5px;color:var(--ink)}
.bs-input:focus{outline:none;border-color:var(--navy2)}

.bs-files{margin-top:16px;display:flex;flex-direction:column;gap:8px}
.bs-file{display:flex;align-items:center;gap:11px;background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:10px 13px}
.bs-file .fic{width:30px;height:30px;border-radius:7px;flex:none;display:grid;place-items:center;background:var(--navy);color:#fff;font-family:var(--mono);font-size:9px;font-weight:600}
.bs-file .fn{font-size:13px;font-weight:500;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bs-file .fmeta{font-family:var(--mono);font-size:11px;color:var(--muted);flex:none}
.bs-file .fx{flex:none;cursor:pointer;color:var(--faint);font-size:16px;line-height:1;padding:0 4px}
.bs-file .fx:hover{color:var(--nogo)}
.bs-spin{width:14px;height:14px;border:2px solid var(--line);border-top-color:var(--navy);border-radius:50%;animation:spin .7s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}
.bs-ok{color:var(--go);font-weight:700}
.bs-bad{color:var(--nogo);font-size:11px}

.bs-pastewrap{margin-top:18px}
.bs-pastetoggle{font-family:var(--mono);font-size:11px;color:var(--navy2);cursor:pointer;letter-spacing:.5px}
.bs-ta{width:100%;min-height:150px;resize:vertical;background:var(--panel);border:1px solid var(--line);border-radius:10px;color:var(--ink);font-family:var(--mono);font-size:12.5px;padding:14px;line-height:1.65;margin-top:10px}
.bs-ta:focus{outline:none;border-color:var(--navy2)}

.bs-row{display:flex;gap:11px;flex-wrap:wrap;align-items:center;margin-top:18px}
.bs-btn{font-family:var(--sans);font-weight:600;font-size:14px;border-radius:10px;padding:13px 26px;border:1px solid var(--line);cursor:pointer;transition:.15s;background:var(--surface);color:var(--ink)}
.bs-btn:hover{border-color:var(--muted)}
.bs-btn.primary{background:var(--navy);color:#fff;border-color:var(--navy);box-shadow:0 10px 24px -12px rgba(19,41,75,.8)}
.bs-btn.primary:hover{background:#0c1c38}
.bs-btn:disabled{opacity:.4;cursor:not-allowed;box-shadow:none}
.bs-count{font-family:var(--mono);font-size:12px;color:var(--muted);margin-left:auto}

.bs-scan{margin-top:18px}
.bs-scanbar{height:4px;background:var(--line);border-radius:99px;overflow:hidden;position:relative}
.bs-scanbar:before{content:"";position:absolute;top:0;left:-40%;width:40%;height:100%;background:linear-gradient(90deg,transparent,var(--navy),transparent);animation:scan 1.1s ease-in-out infinite}
@keyframes scan{to{left:110%}}
.bs-scantxt{font-family:var(--mono);font-size:12px;color:var(--ink2);margin-top:10px}
.bs-err{background:var(--nogo-bg);border:1px solid var(--nogo);color:#8f2a2a;border-radius:10px;padding:12px 14px;font-size:13px;margin-top:14px}

.bs-mt{margin-top:20px}
.bs-card{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:22px;box-shadow:0 16px 40px -30px rgba(8,20,45,.5)}
.bs-label{font-family:var(--mono);font-size:11px;letter-spacing:2px;text-transform:uppercase;color:var(--muted);margin-bottom:11px}
.bs-verdict{display:grid;grid-template-columns:250px 1fr;gap:24px;align-items:center;background:var(--navy);color:#eaf0f8;border-radius:16px;padding:28px;box-shadow:0 24px 60px -30px rgba(8,20,45,.8)}
.bs-reco{font-family:var(--disp);font-weight:800;font-size:34px;letter-spacing:-.5px;line-height:1;padding:14px 16px;border-radius:11px;text-align:center}
.bs-fit{font-family:var(--mono);font-size:12px;margin-top:12px;text-align:center;opacity:.85}
.bs-fittrack{height:7px;border-radius:99px;background:rgba(255,255,255,.18);margin-top:7px;overflow:hidden}
.bs-fittrack>i{display:block;height:100%;border-radius:99px}
.bs-vmeta .chips{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:11px}
.bs-vmeta .chip{font-family:var(--mono);font-size:10.5px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.18);padding:4px 10px;border-radius:99px}
.bs-vmeta .chip b{color:var(--gold);font-weight:500}
.bs-vline{font-family:var(--disp);font-weight:600;font-size:20px;line-height:1.3;margin-bottom:10px}
.bs-vsum{font-size:14px;opacity:.9;line-height:1.6}
.bs-impact{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}
.bs-stat{background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:18px 16px;box-shadow:0 12px 30px -26px rgba(8,20,45,.5)}
.bs-stat .v{font-family:var(--disp);font-weight:800;font-size:29px;letter-spacing:-.5px;line-height:1;color:var(--navy)}
.bs-stat .k{font-family:var(--mono);font-size:10px;letter-spacing:1.3px;text-transform:uppercase;color:var(--muted);margin-top:8px}
.bs-stat.flag .v{color:var(--high)}
.bs-dates{display:flex;gap:12px;flex-wrap:wrap}
.bs-date{flex:1;min-width:150px;background:var(--surface);border:1px solid var(--line);border-top:3px solid var(--gold);border-radius:10px;padding:13px 15px;box-shadow:0 12px 30px -26px rgba(8,20,45,.5)}
.bs-date .dl{font-family:var(--mono);font-size:10px;letter-spacing:1px;text-transform:uppercase;color:var(--muted)}
.bs-date .dv{font-family:var(--disp);font-weight:600;font-size:15px;margin-top:5px;color:var(--navy)}
.bs-grid{display:grid;grid-template-columns:1.5fr 1fr;gap:20px;align-items:start}
.bs-checkhead{display:flex;justify-content:space-between;align-items:baseline}
.bs-progress{font-family:var(--mono);font-size:11px;color:var(--go)}
.bs-check{display:flex;gap:11px;padding:11px 0;border-bottom:1px solid var(--line);cursor:pointer;align-items:flex-start}
.bs-check:last-child{border-bottom:none}
.bs-box{width:18px;height:18px;border:2px solid var(--faint);border-radius:5px;flex:none;margin-top:1px;display:grid;place-items:center;transition:.12s;font-size:12px;color:#fff}
.bs-check.on .bs-box{background:var(--go);border-color:var(--go)}
.bs-check.on .ctext{color:var(--muted);text-decoration:line-through}
.ctext{font-size:13.5px;color:var(--ink);line-height:1.5}
.ctext .cd{display:block;font-size:12px;color:var(--muted);margin-top:2px}
.bs-side{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:20px;margin-bottom:16px;box-shadow:0 16px 40px -30px rgba(8,20,45,.5)}
.bs-risk{padding:11px 0;border-bottom:1px solid var(--line)}
.bs-risk:last-child{border-bottom:none}
.bs-risk .rt{display:flex;gap:9px;align-items:center;margin-bottom:5px}
.bs-sev{font-family:var(--mono);font-size:9.5px;font-weight:500;letter-spacing:1px;text-transform:uppercase;padding:2px 8px;border-radius:4px;flex:none}
.bs-risk .ri{font-weight:600;font-size:13.5px}
.bs-risk .rn{font-size:12.5px;color:var(--muted);line-height:1.5}
.bs-oitem{display:flex;gap:10px;font-size:13.5px;color:var(--ink2);margin-bottom:9px;line-height:1.5;align-items:flex-start}
.bs-oitem .on{flex:none;font-family:var(--mono);color:var(--gold);font-size:12px;margin-top:1px}
.bs-disc{margin-top:24px;padding-top:14px;border-top:1px solid var(--line);font-size:11.5px;color:var(--muted);font-style:italic;text-align:center;line-height:1.6}
.bs-foot{text-align:center;color:var(--faint);font-family:var(--mono);font-size:10px;letter-spacing:1.5px;margin-top:14px;text-transform:uppercase}

.bs-overlay{position:fixed;inset:0;background:rgba(8,16,32,.6);display:grid;place-items:center;z-index:50;padding:20px}
.bs-modal{background:var(--surface);border-radius:16px;max-width:460px;width:100%;padding:26px;box-shadow:0 40px 90px -30px rgba(0,0,0,.6);animation:pop .2s ease}
@keyframes pop{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.bs-modal h3{font-family:var(--disp);font-weight:700;font-size:19px;color:var(--navy);margin:0 0 6px}
.bs-modal p{font-size:13.5px;color:var(--ink2);line-height:1.6}
.bs-modal .note{background:var(--panel);border:1px solid var(--line);border-radius:9px;padding:12px;font-size:12.5px;color:var(--ink2);margin-top:12px}
.bs-modal .close{margin-top:16px;width:100%;justify-content:center}

@media(max-width:860px){
  .bs-grid{grid-template-columns:1fr}
  .bs-verdict{grid-template-columns:1fr;gap:18px;text-align:center}
  .bs-impact{grid-template-columns:repeat(2,1fr)}
  .bs-wrap{padding:18px 14px 30px}
  .bs-root{background:linear-gradient(180deg,#0c1730 0%,#0c1730 200px,#eef2f8 200px,#eef2f8 100%);}
}
`;

const Ic = ({ d, ...p }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...p}><path d={d} /></svg>
);
const ICON = {
  up: "M12 16V4m0 0L8 8m4-4 4 4M4 17v2a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-2",
  folder: "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
  link: "M9 15l6-6m-4-2 1-1a3 3 0 0 1 4 4l-1 1m-6 6-1 1a3 3 0 0 1-4-4l1-1",
  cloud: "M7 18a4 4 0 0 1 0-8 5 5 0 0 1 9.6-1.5A3.5 3.5 0 0 1 17 18z",
  mail: "M4 6h16v12H4zM4 7l8 6 8-6",
};

const SAMPLE_TENDER = `REQUEST FOR PROPOSAL (RFP)
Tender No. DGS/2026/IT/0471

Name of Work: Supply, Installation, Commissioning and 3-Year Maintenance of Biometric Attendance & Access Control Systems across 60 District Offices.

Issuing Authority: Directorate of General Services, Government of [State].
Estimated Contract Value: Rs. 4,80,00,000 (Rupees Four Crore Eighty Lakh only).

1. SCHEDULE
   Release of RFP: 02 June 2026.
   Pre-Bid Meeting: 11 June 2026, 11:00 AM, Conference Hall, Directorate.
   Last Date & Time for Submission of Bids: 30 June 2026, 03:00 PM.
   Technical Bid Opening: 30 June 2026, 04:00 PM.
   Bid Validity: 120 days from the last date of submission.

2. ELIGIBILITY CRITERIA (Mandatory)
   2.1 The bidder must be a registered company/firm in India for at least 5 years.
   2.2 Average annual turnover of not less than Rs. 5 Crore in each of the last 3 financial years.
   2.3 Must have successfully executed at least 3 similar biometric/IT projects each of value not less than Rs. 1.5 Crore in the last 5 years (completion certificates required).
   2.4 Valid ISO 9001:2015 certification and CMMI Level 3 (or higher).
   2.5 Valid GST registration, PAN, and EPF/ESIC registration.
   2.6 The bidder must be an OEM or an authorised partner with a Manufacturer's Authorisation Form (MAF) from the device OEM.
   2.7 Bidder must not have been blacklisted by any Government department.

3. EARNEST MONEY DEPOSIT (EMD)
   EMD of Rs. 9,60,000 (2% of estimated value) in the form of a Demand Draft / Bank Guarantee from a scheduled bank, valid for 150 days.

4. SUBMISSION REQUIREMENTS
   Bids in two-cover system: (a) Technical Bid with all eligibility documents, MAF, certificates, and Form T-1 to T-4; (b) Financial Bid strictly in the prescribed BoQ (Form F-1). Bids not in the prescribed format are liable to be rejected.

5. PAYMENT TERMS
   Payment within 60 days of satisfactory commissioning and acceptance. No advance payment. 10% of contract value retained as Performance Bank Guarantee for the 3-year maintenance period.

6. PENALTY / LIQUIDATED DAMAGES
   Liquidated damages at 0.5% of contract value per week of delay, subject to a maximum of 10%. Failure to maintain 99.5% uptime during maintenance shall attract penalty as per clause 12.

7. OTHER CONDITIONS
   The Authority reserves the right to reject any or all bids without assigning any reason. The selected bidder must deploy on-site engineers at all 60 locations within 45 days of award.`;

async function extractFromBuffer(name, contentType, arrayBuffer) {
  const lower = (name || "").toLowerCase();
  const ct = contentType || "";
  if (lower.endsWith(".pdf") || ct.includes("pdf")) {
    const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) }).promise;
    const out = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const tc = await page.getTextContent();
      out.push(tc.items.map((it) => it.str).join(" "));
    }
    return out.join("\n\n");
  }
  if (lower.endsWith(".docx") || ct.includes("wordprocessingml")) {
    const r = await mammoth.extractRawText({ arrayBuffer });
    return r.value;
  }
  if (lower.endsWith(".doc")) {
    throw new Error("Legacy .doc isn't supported in-browser — please save it as .docx or PDF.");
  }
  if (lower.endsWith(".txt") || ct.includes("text/")) {
    return new TextDecoder().decode(arrayBuffer);
  }
  throw new Error("Unsupported file. Use PDF, DOCX, or TXT.");
}

const fmtSize = (b) => (b < 1024 ? b + " B" : b < 1048576 ? (b / 1024).toFixed(0) + " KB" : (b / 1048576).toFixed(1) + " MB");

const analyzePrompt = (text) => `You are an expert bid manager / proposal consultant helping a company decide whether and how to bid on a tender (RFP). Analyze the tender document below. It may be long, dense, and poorly formatted.

Return ONLY this JSON (no markdown, no commentary):
{"tender_title":"<short name of the work>","issuing_authority":"<who issued it>","estimated_value":"<value as stated, or 'Not stated'>","recommendation":"Go|Caution|No-Go","fit_score":<integer 0-100, higher = more attractive/winnable>,"verdict":"<one blunt sentence>","summary":"<2-3 plain-English sentences: what is procured and by whom>","key_dates":[{"label":"<e.g. Submission deadline>","value":"<date/time as stated>"}],"eligibility":[{"criterion":"<short title>","detail":"<what the bidder must have/prove>"}],"documents":["<a document or form to submit>"],"risks":[{"severity":"high|medium|low","issue":"<short title>","note":"<plain-English why it matters>"}],"outline":["<a section the bid response should contain>"]}

Rules:
- Extract ALL hard deadlines/dates into key_dates.
- 6-12 mandatory eligibility criteria, specific to THIS tender.
- Up to 12 required submission documents/forms.
- 5-10 risks (penalties, payment terms, performance guarantees, restrictive/OEM specs, tight timelines), highest severity first.
- 6-10 point bid-response outline. Plain English. Be specific to this document.

TENDER:
${text}`;

async function askAI(prompt) {
  const res = await fetch("/api/analyze", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt }),
  });
  if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e.error || `API ${res.status}`); }
  const { text } = await res.json();
  const clean = text.replace(/```json/gi, "").replace(/```/g, "").trim();
  const m = clean.match(/\{[\s\S]*\}/);
  return JSON.parse(m ? m[0] : clean);
}

const RECO = { Go: { c: "var(--go)", bg: "var(--go-bg)" }, Caution: { c: "var(--caution)", bg: "var(--caution-bg)" }, "No-Go": { c: "var(--nogo)", bg: "var(--nogo-bg)" } };
const SEV = { high: { c: "var(--high)", bg: "var(--nogo-bg)" }, medium: { c: "var(--med)", bg: "var(--caution-bg)" }, low: { c: "var(--low)", bg: "var(--panel)" } };
const sevRank = { high: 0, medium: 1, low: 2 };
const fitColor = (s) => (s >= 60 ? "var(--go)" : s >= 35 ? "var(--caution)" : "var(--nogo)");

const CONNECTORS = {
  drive: { name: "Google Drive", note: "Connecting Drive needs a one-time secure Google sign-in (OAuth) and a verified app — it's on the Bidsight roadmap. For now: open the file in Drive, Download it, and drop it above." },
  onedrive: { name: "OneDrive", note: "OneDrive needs a Microsoft sign-in (OAuth) via the file-picker SDK. On the roadmap. For now: download the file from OneDrive and drop it above." },
  dropbox: { name: "Dropbox", note: "Dropbox import uses the Dropbox Chooser, which needs a Dropbox app key (quick to set up). On the roadmap. For now: download and drop the file above." },
  email: { name: "Email attachment", note: "Bidsight can ingest tenders emailed to a dedicated address via an inbound-email pipeline (backend service). On the roadmap. For now: save the attachment and drop it above." },
};

export default function Bidsight() {
  const [raw, setRaw] = useState("");
  const [files, setFiles] = useState([]);
  const [over, setOver] = useState(false);
  const [url, setUrl] = useState("");
  const [urlBusy, setUrlBusy] = useState(false);
  const [showPaste, setShowPaste] = useState(false);
  const [connect, setConnect] = useState(null);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [scanMsg, setScanMsg] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const [checked, setChecked] = useState({});
  const [err, setErr] = useState("");

  const fileRef = useRef(null);
  const folderRef = useRef(null);

  useEffect(() => {
    const el = document.createElement("style");
    el.textContent = STYLES;
    document.head.appendChild(el);
    return () => el.remove();
  }, []);

  const wordCount = useMemo(() => (raw.trim() ? raw.trim().split(/\s+/).length : 0), [raw]);

  function appendText(label, text) {
    setRaw((prev) => (prev ? prev + `\n\n===== ${label} =====\n` : "") + text);
  }

  async function ingest(list) {
    setErr("");
    const arr = [...list].filter((f) => /\.(pdf|docx|doc|txt)$/i.test(f.name));
    if (!arr.length) { setErr("Please add PDF, DOCX, or TXT files."); return; }
    for (const f of arr) {
      const entry = { name: f.name, size: f.size, status: "parsing" };
      setFiles((p) => [...p, entry]);
      try {
        const ab = await f.arrayBuffer();
        const text = await extractFromBuffer(f.name, f.type, ab);
        const words = text.trim() ? text.trim().split(/\s+/).length : 0;
        appendText(f.name, text);
        setFiles((p) => p.map((x) => (x === entry ? { ...x, status: "done", words } : x)));
      } catch (e) {
        setFiles((p) => p.map((x) => (x === entry ? { ...x, status: "error", error: e.message } : x)));
      }
    }
  }

  async function importUrl() {
    if (!/^https?:\/\//i.test(url.trim())) { setErr("Enter a valid http(s) document URL."); return; }
    setErr(""); setUrlBusy(true);
    const entry = { name: url.split("/").pop() || "document", size: 0, status: "parsing" };
    setFiles((p) => [...p, entry]);
    try {
      const res = await fetch("/api/fetch-doc", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url: url.trim() }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not fetch URL.");
      const bytes = Uint8Array.from(atob(data.base64), (c) => c.charCodeAt(0));
      const text = await extractFromBuffer(data.name, data.contentType, bytes.buffer);
      const words = text.trim() ? text.trim().split(/\s+/).length : 0;
      appendText(data.name, text);
      setFiles((p) => p.map((x) => (x === entry ? { ...x, name: data.name, size: bytes.length, status: "done", words } : x)));
      setUrl("");
    } catch (e) {
      setFiles((p) => p.map((x) => (x === entry ? { ...x, status: "error", error: e.message } : x)));
    } finally { setUrlBusy(false); }
  }

  function onDrop(e) { e.preventDefault(); setOver(false); if (e.dataTransfer.files?.length) ingest(e.dataTransfer.files); }

  async function analyze() {
    if (!raw.trim()) { setErr("Upload a tender, paste text, or import from a URL first."); return; }
    setErr(""); setBusy(true); setResult(null); setChecked({});
    const start = Date.now();
    const msgs = ["Reading the tender…", "Extracting eligibility & deadlines…", "Assessing risks and penalties…", "Building your bid brief…"];
    let i = 0; setScanMsg(msgs[0]);
    const timer = setInterval(() => { i = (i + 1) % msgs.length; setScanMsg(msgs[i]); }, 1400);
    try {
      const out = await askAI(analyzePrompt(raw));
      setResult(out); setElapsed(((Date.now() - start) / 1000).toFixed(1));
    } catch (e) { setErr(`Something went wrong while analyzing (${e.message}). Please try again.`); }
    finally { clearInterval(timer); setBusy(false); }
  }

  function reset() { setRaw(""); setFiles([]); setResult(null); setErr(""); setUrl(""); }
  const toggle = (k) => setChecked((c) => ({ ...c, [k]: !c[k] }));

  const elig = result?.eligibility || [];
  const docs = result?.documents || [];
  const risks = useMemo(() => [...(result?.risks || [])].sort((a, b) => (sevRank[a.severity] ?? 9) - (sevRank[b.severity] ?? 9)), [result]);
  const eligMet = elig.filter((_, i) => checked[`e${i}`]).length;
  const highRisks = risks.filter((r) => r.severity === "high").length;
  const estHours = result ? Math.min(8, Math.max(2, Math.round(wordCount / 350))) : 0;
  const reco = result?.recommendation && RECO[result.recommendation] ? result.recommendation : "Caution";

  return (
    <div className="bs-root">
      <div className="bs-wrap">

        <div className="bs-top">
          <div className="bs-brand">
            <div className="bs-logo" />
            <div>
              <div className="bs-title">Bidsight</div>
              <div className="bs-sub">AI Tender &amp; RFP Intelligence</div>
            </div>
          </div>
          <div className="bs-pill">Upload a tender · get a go/no-go brief in seconds</div>
        </div>

        <div className="bs-hero">
          <div className="bs-h1">Add your tender documents</div>
          <div className="bs-h2">Drop a file, import from a link, or paste the text. Bidsight reads it and builds your bid brief.</div>

          <input ref={fileRef} type="file" multiple accept=".pdf,.docx,.doc,.txt" style={{ display: "none" }}
            onChange={(e) => { ingest(e.target.files); e.target.value = ""; }} />
          <input ref={folderRef} type="file" multiple webkitdirectory="" directory="" style={{ display: "none" }}
            onChange={(e) => { ingest(e.target.files); e.target.value = ""; }} />

          <div className={`bs-drop ${over ? "over" : ""}`} onClick={() => fileRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={onDrop}>
            <div className="bs-dropicon"><Ic d={ICON.up} width="22" height="22" style={{ color: "#fff" }} /></div>
            <div className="bs-droptitle">{over ? "Drop to upload" : "Drag & drop your tender here"}</div>
            <div className="bs-dropsub">or click to browse — multiple files supported</div>
            <div className="bs-formats">PDF · DOCX · TXT</div>
          </div>

          <div className="bs-sources">
            <button className="bs-src" onClick={() => fileRef.current?.click()}><Ic className="ic" d={ICON.up} /> Browse files</button>
            <button className="bs-src" onClick={() => folderRef.current?.click()}><Ic className="ic" d={ICON.folder} /> Upload folder</button>
            <span className="bs-srcsep" />
            <button className="bs-src ghost" onClick={() => setConnect(CONNECTORS.drive)}><Ic className="ic" d={ICON.cloud} /> Google Drive <span className="setup">setup</span></button>
            <button className="bs-src ghost" onClick={() => setConnect(CONNECTORS.onedrive)}><Ic className="ic" d={ICON.cloud} /> OneDrive <span className="setup">setup</span></button>
            <button className="bs-src ghost" onClick={() => setConnect(CONNECTORS.dropbox)}><Ic className="ic" d={ICON.cloud} /> Dropbox <span className="setup">setup</span></button>
            <button className="bs-src ghost" onClick={() => setConnect(CONNECTORS.email)}><Ic className="ic" d={ICON.mail} /> Email <span className="setup">setup</span></button>
          </div>

          <div className="bs-urlbar">
            <input className="bs-input" placeholder="Paste a public tender / document URL (PDF or DOCX)…" value={url} onChange={(e) => setUrl(e.target.value)} disabled={urlBusy} />
            <button className="bs-btn" onClick={importUrl} disabled={urlBusy}>{urlBusy ? "Fetching…" : "Import from URL"}</button>
          </div>

          {files.length > 0 && (
            <div className="bs-files">
              {files.map((f, i) => (
                <div className="bs-file" key={i}>
                  <div className="fic">{(f.name.split(".").pop() || "?").toUpperCase().slice(0, 4)}</div>
                  <div className="fn">{f.name}</div>
                  {f.status === "parsing" && <div className="bs-spin" />}
                  {f.status === "done" && <span className="fmeta"><span className="bs-ok">✓</span> {f.words} words{f.size ? " · " + fmtSize(f.size) : ""}</span>}
                  {f.status === "error" && <span className="bs-bad">{f.error}</span>}
                  <span className="fx" onClick={() => setFiles((p) => p.filter((_, j) => j !== i))}>×</span>
                </div>
              ))}
            </div>
          )}

          <div className="bs-pastewrap">
            <span className="bs-pastetoggle" onClick={() => setShowPaste((s) => !s)}>{showPaste ? "▾ Hide text box" : "▸ Or paste / edit the tender text directly"}</span>
            {showPaste && (<textarea className="bs-ta" placeholder="Paste tender text here, or review what was extracted from your files…" value={raw} onChange={(e) => setRaw(e.target.value)} disabled={busy} />)}
          </div>

          <div className="bs-row">
            <button className="bs-btn primary" onClick={analyze} disabled={busy}>{busy ? "Analyzing…" : "Analyze tender"}</button>
            <button className="bs-btn" onClick={() => { setRaw(SAMPLE_TENDER); setFiles([{ name: "Sample_Tender_DGS-2026.txt", size: SAMPLE_TENDER.length, status: "done", words: SAMPLE_TENDER.trim().split(/\s+/).length }]); }} disabled={busy}>Load sample tender</button>
            <button className="bs-btn" onClick={reset} disabled={busy}>Clear</button>
            <span className="bs-count">{wordCount} words ready</span>
          </div>

          {busy && (<div className="bs-scan"><div className="bs-scanbar" /><div className="bs-scantxt">{scanMsg}</div></div>)}
          {err && <div className="bs-err">{err}</div>}
        </div>

        {result && (
          <>
            <div className="bs-verdict bs-mt">
              <div>
                <div className="bs-reco" style={{ background: RECO[reco].bg, color: RECO[reco].c }}>{reco.toUpperCase()}</div>
                <div className="bs-fit">Fit score · {result.fit_score}/100</div>
                <div className="bs-fittrack"><i style={{ width: `${Math.min(100, Math.max(0, result.fit_score))}%`, background: fitColor(result.fit_score) }} /></div>
              </div>
              <div className="bs-vmeta">
                <div className="chips">
                  {result.tender_title && <span className="chip"><b>Work:</b> {result.tender_title}</span>}
                  {result.issuing_authority && <span className="chip"><b>By:</b> {result.issuing_authority}</span>}
                  {result.estimated_value && <span className="chip"><b>Value:</b> {result.estimated_value}</span>}
                </div>
                <div className="bs-vline">{result.verdict}</div>
                <div className="bs-vsum">{result.summary}</div>
              </div>
            </div>

            <div className="bs-impact bs-mt">
              <div className="bs-stat"><div className="v">{elig.length}</div><div className="k">Eligibility criteria</div></div>
              <div className="bs-stat"><div className="v">{docs.length}</div><div className="k">Documents required</div></div>
              <div className="bs-stat flag"><div className="v">{highRisks}</div><div className="k">High-risk clauses</div></div>
              <div className="bs-stat"><div className="v">~{estHours}h</div><div className="k">Manual review saved</div></div>
            </div>

            {result.key_dates?.length > 0 && (
              <div className="bs-mt">
                <div className="bs-label">Key dates &amp; deadlines</div>
                <div className="bs-dates">
                  {result.key_dates.map((d, i) => (<div className="bs-date" key={i}><div className="dl">{d.label}</div><div className="dv">{d.value}</div></div>))}
                </div>
              </div>
            )}

            <div className="bs-grid bs-mt">
              <div>
                <div className="bs-card" style={{ marginBottom: 16 }}>
                  <div className="bs-checkhead">
                    <div className="bs-label" style={{ marginBottom: 0 }}>Eligibility self-check</div>
                    <span className="bs-progress">{eligMet}/{elig.length} met</span>
                  </div>
                  <div style={{ marginTop: 8 }}>
                    {elig.map((e, i) => (
                      <div className={`bs-check ${checked[`e${i}`] ? "on" : ""}`} key={i} onClick={() => toggle(`e${i}`)}>
                        <span className="bs-box">{checked[`e${i}`] ? "✓" : ""}</span>
                        <span className="ctext">{e.criterion}<span className="cd">{e.detail}</span></span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="bs-card">
                  <div className="bs-label">Documents to submit</div>
                  {docs.map((d, i) => (
                    <div className={`bs-check ${checked[`d${i}`] ? "on" : ""}`} key={i} onClick={() => toggle(`d${i}`)}>
                      <span className="bs-box">{checked[`d${i}`] ? "✓" : ""}</span>
                      <span className="ctext">{d}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                {risks.length > 0 && (
                  <div className="bs-side">
                    <div className="bs-label">Risk flags</div>
                    {risks.map((r, i) => (
                      <div className="bs-risk" key={i}>
                        <div className="rt"><span className="bs-sev" style={{ background: SEV[r.severity]?.bg, color: SEV[r.severity]?.c }}>{r.severity}</span><span className="ri">{r.issue}</span></div>
                        <div className="rn">{r.note}</div>
                      </div>
                    ))}
                  </div>
                )}
                {result.outline?.length > 0 && (
                  <div className="bs-side">
                    <div className="bs-label">Suggested bid-response outline</div>
                    {result.outline.map((o, i) => (<div className="bs-oitem" key={i}><span className="on">{i + 1}.</span><span>{o}</span></div>))}
                  </div>
                )}
              </div>
            </div>

            <div className="bs-disc">Bidsight is an automated first-pass aid for bid teams. Always verify findings against the original tender before submitting.</div>
          </>
        )}

        <div className="bs-foot">Bidsight · upload → go/no-go → eligibility & risk → bid checklist</div>
      </div>

      {connect && (
        <div className="bs-overlay" onClick={() => setConnect(null)}>
          <div className="bs-modal" onClick={(e) => e.stopPropagation()}>
            <h3>Connect {connect.name}</h3>
            <p>This import source needs a one-time secure connection before it can be used.</p>
            <div className="note">{connect.note}</div>
            <button className="bs-btn primary close" onClick={() => setConnect(null)}>Got it</button>
          </div>
        </div>
      )}
    </div>
  );
}
