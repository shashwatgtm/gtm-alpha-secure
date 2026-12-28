import { readLimitedText } from "./read-limited-text.js";
import { softwareAdvice } from './software-policy.js';
// netlify/lib/premium-audit.js (served by netlify/functions/api.js at POST /api/premium-audit)
// Owner decision 3 (25 September 2026): while GTM Alpha is free, the Premium Audit form delivers the report directly,
// with no PayPal step. The form posts here (it works with JavaScript off, and the answers never go into a URL); the
// answers are checked, the report is built in this request by netlify/lib/analyze.js, and the report page is returned.
// Nothing else is stored, logged or sent anywhere. 13 Nov 2026 (owner): when the visitor gives a company website with a
// company domain, the GTM challenge is kept for 90 days under that domain (netlify/lib/audit-memory.js), then deleted.
import { createHash } from "node:crypto";
import { STORE, domainOf, recordAudit, verifiedHash } from "./audit-memory.js";
import analyze, { PDF_SCRIPT } from "./analyze.js";
import * as RC from "./report-chrome.js";
const { HEADER, FOOTER, NEXT, SKIP, V_FONTS, V_BRAND, V_HELIX, V_SITE, V_HELIX_REPORT } = RC;

const MAX_BODY = 32000;
const HONEYPOT = "leave_this_empty";

// The form's own fields: [label, maximum length, allowed values or null for free text]
const FIELDS = {
  client_name: ["Your name", 200, null],
  client_designation: ["Your role or title", 200, null],
  company_name: ["Company name", 200, null],
  industry: ["Industry", 60, ["Technology", "SaaS", "E-commerce", "Healthcare", "Finance", "Education", "Manufacturing", "Retail",
    "Logistics", "Media", "Consulting", "Real Estate", "Travel", "Other"]],
  company_description: ["Company description", 4000, null],
  gtm_challenge: ["Primary GTM challenge", 4000, null],
  business_stage: ["Business stage", 60, ["Pre-launch", "MVP", "Early Traction", "Growth", "Scale", "Mature"]],
  team_size: ["Team size", 10, ["1", "5", "10", "20", "50", "100", "200"]],
  monthly_budget: ["Monthly GTM budget", 10, ["500", "1000", "5000", "10000", "25000", "50000", "100000"]],
  primary_focus: ["Primary focus area", 200, null],
  company_website: ["Company website", 300, "url"],
  linkedin_url: ["LinkedIn URL", 300, "url"],
  acv_band: ["Average contract value", 30, ["under_5k", "5k_to_50k", "over_50k"]],
  deal_cycle_band: ["Deal cycle", 30, ["under_14_days", "14_to_90_days", "over_90_days"]],
  nrr_band: ["Net revenue retention", 30, ["under_100", "100_to_120", "over_120"]],
  tam_band: ["Addressable accounts", 30, ["under_500", "500_to_10000", "over_10000"]],
  deal_source: ["Main deal source", 30, ["referrals", "outbound", "partnerships", "inbound", "mixed"]],
  geography: ["Primary market", 30, ["india", "southeast_asia", "middle_east_africa", "united_kingdom", "united_states", "western_europe", "global", "other",
    // Codes the form sent before 4 Dec 2026, kept so a page opened earlier still submits.
    "us_eu", "middle_east", "apac"]],
  self_serve: ["Self-serve sign-up", 10, ["yes", "no"]],
  confirm_consultation: ["The confirmation box", 10, ["on"]]
};
// The same fields the form marks as required.
const REQUIRED = ["client_name", "client_designation", "company_name", "industry", "company_description", "gtm_challenge",
  "business_stage", "team_size", "monthly_budget", "confirm_consultation"];

const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// Run 10 R10-10: pages built here send the same protection as the static pages (_headers): no MIME sniffing, no framing,
// a security policy (set per page below) and HSTS for a year (no preload).
const PAGE_HEADERS = {
  "Content-Type": "text/html; charset=utf-8",
  "Strict-Transport-Security": "max-age=31536000",
  "Cache-Control": "no-store",
  "X-Robots-Tag": "noindex",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "DENY",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()"
};

// The four site stylesheets, each with its ?v= version (R10-10), for the report and message pages. Run 10 R10-28 (P13): the
// site's icon comes first, as on the static pages, so the browser does not ask for a missing /favicon.ico.
// Run 12 R12-12 l: the two fonts are preloaded, as on the static pages (their ?v= is set by scripts/build-site.mjs).
const STYLESHEETS = `<link rel="icon" type="image/svg+xml" href="/favicon.svg">` +
  (RC.V_FRAUNCES ? `<link rel="preload" href="/assets/fonts/fraunces-normal-latin.woff2?v=${RC.V_FRAUNCES}" as="font" type="font/woff2" crossorigin>` : "") +
  (RC.V_INSTRUMENT_SANS ? `<link rel="preload" href="/assets/fonts/instrumentsans-normal-latin.woff2?v=${RC.V_INSTRUMENT_SANS}" as="font" type="font/woff2" crossorigin>` : "") +
  `<link rel="stylesheet" href="/assets/fonts.css?v=${V_FONTS}">` +
  `<link rel="stylesheet" href="/assets/helix.css?v=${V_HELIX}">` +
  `<link rel="stylesheet" href="/assets/helix-report.css?v=${V_HELIX_REPORT}">` +
  `<link rel="stylesheet" href="/assets/site.css?v=${V_SITE}">` +
  // 13 Nov 2026 (owner: every MCP page and widget on Helix Paper): the same look layer as the static pages.
  `<link rel="stylesheet" href="/assets/helix-look.css?v=${RC.V_LOOK}">`;
// <html class="hx-look"> turns the look layer on, as on the static pages.
const lookOn = (html) => html.replace(/<html lang="en">/, '<html lang="en" class="hx-look">');

function messagePage(status, title, lines) {
  const csp = "default-src 'none'; style-src 'self'; font-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
  const body = `<!DOCTYPE html>
<html lang="en" class="hx-look"><head><meta name="googlebot-news" content="noindex"><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><meta name="robots" content="noindex">
<title>${esc(title)} | GTM Alpha</title>${STYLESHEETS}</head>
<body>${SKIP}${HEADER}<main id="main" class="hx-wrap hx-message"><h1>${esc(title)}</h1>
<ul>${lines.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>
<p><a href="/consultation">Back to the free audit form</a> (use your browser's Back button to keep your answers)</p></main>${FOOTER}</body></html>`;
  return new Response(body, { status, headers: { ...PAGE_HEADERS, "Content-Security-Policy": csp } });
}

async function readInput(req) {
  const text = await readLimitedText(req, MAX_BODY);
  if (text === null) return { error: "too_large" };
  const type = (req.headers.get("content-type") || "").toLowerCase();
  if (type.includes("application/json")) {
    try {
      const j = JSON.parse(text);
      return { data: j && typeof j === "object" && !Array.isArray(j) ? j : {} };
    } catch {
      return { error: "bad_json" };
    }
  }
  return { data: Object.fromEntries(new URLSearchParams(text)) };
}

// Checks the answers. Returns { clean } with only the form's own fields, or { problems } to show the visitor.
export function checkAnswers(d) {
  const clean = {};
  const problems = [];
  for (const [f, [label, cap, allowed]] of Object.entries(FIELDS)) {
    if (d[f] === undefined || d[f] === null) continue;
    const v = String(d[f]).trim();
    if (!v) continue;
    if (v.length > cap) problems.push(`${label} is longer than ${cap} characters.`);
    else if (allowed === "url" && !/^https?:\/\/[^\s<>"']+$/i.test(v)) problems.push(`${label} must be a web address starting with http:// or https://.`);
    else if (Array.isArray(allowed) && !allowed.includes(v)) problems.push(`${label} has a value the form does not offer.`);
    else clean[f] = v;
  }
  for (const f of REQUIRED) {
    if (!clean[f] && !problems.some((p) => p.startsWith(FIELDS[f][0] + " "))) problems.push(`${FIELDS[f][0]} is required.`);
  }
  return problems.length ? { problems } : { clean };
}

// The inputs analyze.js reads, under the names it reads them.
export function reportInput(c) {
  return {
    client_name: c.client_name,
    client_designation: c.client_designation,
    company_name: c.company_name,
    industry: c.industry,
    company_description: c.company_description,
    gtm_challenge: c.gtm_challenge,
    business_stage: c.business_stage,
    team_size: c.team_size,
    budget_range: c.monthly_budget,
    specific_focus: c.primary_focus || "",
    company_website: c.company_website || "",
    linkedin_url: c.linkedin_url || "",
    acv_band: c.acv_band || "",
    deal_cycle_band: c.deal_cycle_band || "",
    nrr_band: c.nrr_band || "",
    tam_band: c.tam_band || "",
    deal_source: c.deal_source || "",
    geography: c.geography || "",
    self_serve: c.self_serve || ""
  };
}

// Keeps the GTM challenge under the company domain for 90 days. Example runs, free mail and shared hosts are never kept.
// A failure here never affects the report.
export async function keepAudit(clean, token, deps = {}) {
  try {
    if (/\(example company\)$/.test(clean.company_name || "")) return null;
    const domain = domainOf(clean.company_website);
    if (!domain) return null;
    const env = deps.env || process.env;
    // Loaded here, not at the top: scripts/build-site.mjs imports this file during the build, without node_modules.
    const store = deps.store || (await import("@netlify/blobs")).getStore(STORE);
    const now = new Date(deps.now ?? Date.now());
    const emailHash = verifiedHash(env, typeof token === "string" ? token : "", domain, now.getTime());
    let timer;
    const late = new Promise((resolve) => { timer = setTimeout(() => resolve(null), 1500); });
    try {
      return await Promise.race([recordAudit(store, { domain, challenge: clean.gtm_challenge, emailHash }, now), late]);
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return null;
  }
}

export default async (req, context, deps) => {
  if (req.method !== "POST") {
    return messagePage(405, "Use the form", ["Open the free audit form and press the button to get your report."]);
  }
  const got = await readInput(req);
  if (got.error === "too_large") return messagePage(413, "Your answers are too long", ["Please shorten them and try again."]);
  if (got.error) return messagePage(400, "The request could not be processed", ["Please use the form and try again."]);
  const d = got.data;
  if (d[HONEYPOT] !== undefined && String(d[HONEYPOT]).trim() !== "") {
    return messagePage(400, "The request could not be processed", ["Please use the form and try again."]);
  }
  const checked = checkAnswers(d);
  if (checked.problems) return messagePage(400, "Please check your answers", checked.problems);

  const advice = softwareAdvice(checked.clean);
  if (advice) return messagePage(200, 'Software selection', [advice]);
  let report = null;
  try {
    const res = await analyze({ method: "POST", json: async () => reportInput(checked.clean) }, {});
    const out = await res.json();
    report = out && out.analysis && out.analysis.html_report;
  } catch {
    report = null;
  }
  if (!report) return messagePage(500, "The report could not be built", ["Please try again in a minute. If it keeps failing, email shashwat@gtmhelix.com."]);
  await keepAudit(checked.clean, d.colleague_token, deps);

  // R10-16: a report built from the form's example answers says so at the top (run 25: a real company used only as an example).
  const inputs = JSON.stringify(checked.clean).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
  const bridge = '<script type="application/json" id="helix-result-inputs">' + inputs + '</script><script type="module" src="/assistant/launcher.mjs"></script>';
  const page = withChrome(report, /\(example company\)$/.test(checked.clean.company_name)).replace('</body>', bridge + '</body>');
  return new Response(page, { status: 200, headers: { ...PAGE_HEADERS, "Content-Security-Policy": reportPolicy() } });
};

// Run 10 R10-10: the report page's policy allows exactly its own inline scripts (the PDF button, and the Edit my answers
// link), each by its hash. Nothing else may run. Styles are the site's own files plus the report's style block.
// Run 11 R11-A2-5: the hashes are computed once, from the two fixed scripts (PDF_SCRIPT from analyze.js, EDIT_SCRIPT
// below), never from the page, so nothing a visitor types can change what the policy allows.
// Run 13 D23: the report prints with window.print(), so no PDF library address is allowed here any more.
const hashOf = (t) => "'sha256-" + createHash("sha256").update(t, "utf8").digest("base64") + "'";
export function reportPolicy() {
  const hashes = [hashOf(PDF_SCRIPT), hashOf(EDIT_SCRIPT)];
  return ["default-src 'none'", `script-src 'self' ${hashes.join(" ")}`,
    "style-src 'self' 'unsafe-inline'", "font-src 'self'",
    "img-src 'self' data: blob:", "connect-src 'self'", "base-uri 'none'", "form-action 'none'", "frame-ancestors 'none'"].join("; ");
}

// Run 9 E11 F2: the report page carries the global header and the GTM Alpha footer like every other page, so a visitor can
// go home, see the tools or work with Shashwat from it. Run 10 R10-A1-5 e: it links the site's stylesheets (Helix design,
// shared type scale) and opens with an action bar: Edit my answers, Download PDF, Work with Shashwat on this plan. Markup and
// styles only; every figure in the report is built by analyze.js as before. Run 13 D23: the button now calls the
// browser's own print (window.print()), so the page can print or save as PDF without loading a PDF library.
export const ACTIONS = '<nav class="hx10-actions" aria-label="Report actions">' +
  '<a href="/consultation" id="edit-answers">Edit my answers</a>' +
  '<button type="button" id="pdf-download">Print or save as PDF</button>' +
  '<a class="hx10-primary" href="https://gtmhelix.com/lets-get-started/">Work with Shashwat on this plan</a></nav>';
// "Edit my answers" goes back one step when the visitor came from the form, so the browser shows the form with the answers
// still in it (nothing is stored anywhere); without that history, or without JavaScript, the link opens the form.
export const EDIT_SCRIPT = "(function(){var a=document.getElementById('edit-answers');if(!a)return;a.addEventListener('click',function(e){" +
  "try{var r=document.referrer?new URL(document.referrer):null;if(r&&r.origin===location.origin&&(r.pathname==='/consultation'||r.pathname==='/consultation.html')&&history.length>1){e.preventDefault();history.back();}}catch(x){}});})();";
export const EXAMPLE_NOTE = '<p class="hx10-note"><strong>This report uses the example answers (CloudSEK, a real company used only as an example to show the tool).</strong> ' +
  'Every figure in them is hypothetical, and the name and role are placeholders. Press Edit my answers to change them to your own.</p>';
export function withChrome(report, example = false) {
  return lookOn(report)
    .replace("</head>", `${STYLESHEETS}<script src="/assets/look.js?v=${RC.V_LOOK_JS}" defer></script></head>`)
    .replace("<body>", `<body>${SKIP}${HEADER}<main id="main" class="hx-wrap hx10-report">${example ? EXAMPLE_NOTE : ""}${ACTIONS}<section data-helix-report>`)
    .replace("</body>", `</section>${NEXT}${RC.APP_ROUTES}</main>${FOOTER}<script>${EDIT_SCRIPT}</script></body>`);
}
