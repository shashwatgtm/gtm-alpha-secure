import { readLimitedText } from "../lib/read-limited-text.js";
import { epicInputs, hasEpicContext } from '../lib/epic-inputs.js';
import { missingEvidence, copyEvidenceReview } from '../lib/input-evidence.js';
import { readableAlpha, serviceRoadmap } from '../lib/alpha-reader.js';
import { regionNotes, NO_REGION_SUFFIX } from '../lib/region-reader.js';
import { regionalInputs, ROADMAP_REGION_LIMIT } from '../lib/region-adapter.js';
import { readingGuide } from '../lib/reader-actions.js';
import { softwareAdvice } from '../lib/software-policy.js';
import { marketChoice } from "../lib/region-scope.js";
import { scoreEpic, stageRow, MOTIONS, ROADMAP_STEPS, SERVED_REGIONS } from "../lib/epic-advanced.js";
// Preserve existing nonregional text and model decisions; the new shared taxonomy
// is used by region-reader.js for country and industry notes.
import { detectVertical, detectModel, MODEL_NAME, BUSINESS_MODELS } from "../lib/legacy-sector-notes.js";
import { profileFor, sellerBilling } from "../lib/verticals.js";
import { escapeDeep, escapeText, escapePiece, jsonInert, cleanDeep } from "../lib/escape-inputs.js";
import { countUse } from "../lib/usage-count.js";
// Release recheck M1 (fail closed): netlify/lib/peer-nrr.js is loaded with a guarded dynamic import, not a static one,
// because the npm package (package.json files) does not ship it and a static import stopped bin/cli.js from starting.
// When the module cannot be loaded, epic_audit prints no peer line and no unclear note; every other output is unchanged.
// The hosted bundle includes the module, so there the peer line and the note behave as before.
let peerModule = null;   // null until tried, false when it cannot be loaded, else the module
async function loadPeerModule() {
  if (peerModule === null) {
    try { peerModule = await import("../lib/peer-nrr.js"); } catch { peerModule = false; }
  }
  return peerModule;
}

// Run 19 (D80, problems 3, 4 and 8): the plan steps that only fit a product people can try on their own (a software
// subscription or hardware plus software). For any other business model they are left out and the answer says so.
const SELF_SERVE_ONLY = /self-service|self-serve|trial|freemium|viral|in-app|product-qualified|PQL|usage-based engagement|pricing page|conversion funnel/i;
function stepsFor(letter, model) {
  if (model === 'services') return serviceRoadmap(letter);
  const keep = (list) => (model !== "saas" && model !== "hardware_software" ? list.filter((t) => !SELF_SERVE_ONLY.test(t)) : list.slice())
    .map(t => model !== 'saas' && /\bPLG\b/.test(t)
      ? 'Repeat the agreed buyer test only after acceptance and acquisition cost checks pass'
      : t);
  return { days_30: keep(ROADMAP_STEPS[letter].days_30), days_60: keep(ROADMAP_STEPS[letter].days_60), first_quarter: keep(ROADMAP_STEPS[letter].first_quarter) };
}
// QA4 (25 Dec 2026): only the company name is named here; with no name the line says "this purchase", never the challenge text.
function sectorNotes(v, caseText) {
  if (!v) return null;
  return { sector: v.name, who_decides: "Owner: founder. Before the next planning meeting, ask the buyer who approves " + (caseText || "this purchase") + ". Check the authority and approval steps against the buyer's stated process. Candidate roles, not confirmed facts: " + v.committee, what_it_measures: v.metrics, usual_objections: v.objections.map((o) => o.objection), proof_that_lands: v.proofShape, sales_motion: v.salesMotion };
}

const GTM_CONSULTANT = {
  epicFramework: {
    E: { name: MOTIONS.E, keywords: ["partners", "ecosystem", "abm", "enterprise", "integration", "channel", "alliances", "b2b"] },
    P: { name: MOTIONS.P, keywords: ["product-led", "plg", "user experience", "onboarding", "activation", "self-serve", "viral", "freemium"] },
    I: { name: MOTIONS.I, keywords: ["content", "demand", "marketing", "channels", "campaigns", "seo", "paid", "outbound", "inbound"] },
    C: { name: MOTIONS.C, keywords: ["community", "advocacy", "engagement", "loyalty", "referrals", "events", "network", "social"] }
  },

  // EPIC scoring: the documented advanced rubric (netlify/lib/epic-advanced.js), 1 to 10 per motion.
  analyzeEPIC(args) {
    var r = scoreEpic(args);
    if (args.deal_cycle_days > 1095) {
      r.warnings.push(`A deal cycle of ${args.deal_cycle_days} days is unusual. Please confirm the number of days. The scores used this value as given.`);
    }
    var out = Object.assign({ scores: r.scores, primaryFocus: r.primary.letter, recommendation: r.primary.motion }, r);
    if (out.preliminary_note === null) delete out.preliminary_note;
    return out;
  },

  generateConsultation(args) {
    // Run 12 R12-20: the heading is "GTM Alpha Free EPIC audit"; "Company: <name>" follows only when a company name is given
    // (older clients may send client_name, shown as "Name: <name>" when no company name is given). Never an invented name.
    var clean = function(v) { return typeof v === "string" ? v.trim() : ""; };
    var company = clean(args.company_name), person = clean(args.client_name);
    var input = Object.assign({}, args, {
      gtm_challenge: args.gtm_challenge || "",
      business_stage: args.business_stage,
      industry: args.industry || ""
    });
    var analysis = this.analyzeEPIC(input);
    var lines = ["GTM Alpha Free EPIC audit"].concat(company ? ["Company: " + escapePiece(company)] : person ? ["Name: " + escapePiece(person)] : []).concat([
      "Challenge: " + (args.gtm_challenge ? String(args.gtm_challenge) : "not supplied"),
      "",
      "Primary Focus: " + analysis.primary.motion,
      "Secondary Focus: " + analysis.secondary.motion,
      "EPIC Scores (1 to 10): E:" + analysis.scores.E + ", P:" + analysis.scores.P + ", I:" + analysis.scores.I + ", C:" + analysis.scores.C
    ]);
    analysis.warnings.forEach(function(w) { lines.push("Warning: " + w); });
    analysis.notes.forEach(function(n) { lines.push("Note: " + n); });
    if (analysis.preliminary_note) lines.push(analysis.preliminary_note);
    // Run 19 (D80): the first steps for the lead motion (the report's own plan steps) and the sector's buying committee,
    // read from what the user typed; nothing is invented about the company.
    var rawV = detectVertical(args.industry, args.gtm_challenge, args.current_channels, args.company_description);
    var m = detectModel(args.business_model, args.industry, args.gtm_challenge, args.current_channels);
    // Investment notes only when the user chose business_model "investment"; a word such as "portfolio" or "funds" in the text never swaps the sector notes.
    var v = m.how === "input" && m.model === "investment" ? profileFor(rawV, "investment") : rawV;
    if (m.how === "sector") m = {model:null,how:"unknown"};
    var steps = stepsFor(analysis.primary.letter, m.model);
    var first = (steps.days_30.length ? steps.days_30 : steps.days_60).map(function(t) { return /\btop \d+\b/.test(t) ? t + " (Example figure: replace with your own)" : t; });
    lines.push("", "First 30 days for " + analysis.primary.motion + ":");
    first.forEach(function(t) { lines.push("- " + t); });
    if (v) lines.push("", "Sector (read from your inputs): " + v.name + ". Role check: the founder should ask the current buyer who approves this decision and record the answer before the next planning meeting. The sector committee is a hypothesis to verify: " + v.committee);
    return {
      consultation_output: lines.join("\n"),
      epic_scores: analysis.scores,
      primary_focus: analysis.primary.motion,
      secondary_focus: analysis.secondary.motion,
      first_30_days: first,
      sector_notes: sectorNotes(v, company),
      business_model: m.model ? MODEL_NAME[m.model] + (m.how === "input" ? "" : m.how === "sector" ? " (the usual model in this sector, assumed; set business_model to change it)" : " (read from your inputs)") : "Business model: not stated. Tell us how you charge and the plan will adjust.",
      epic_detail: analysis
    };
  },

  generateRoadmap(focus, timeframe, businessModel) {
    var letter = this.epicFramework[focus] ? focus : "P";
    var component = this.epicFramework[letter];
    var model = BUSINESS_MODELS.indexOf(businessModel) >= 0 ? businessModel : null;
    // Run 12 R12-20: the per-motion steps of the browser report (epic-advanced.js ROADMAP_STEPS, words unchanged), mapped to
    // the timeframe: immediate = the report's first 30 days, short-term = days 31 to 60, medium-term = days 61 to 90.
    // Counts such as "top 50" are examples, labelled the way this tool labels its other example figures.
    var label = function(list) { return list.map(function(t) { return /\btop \d+\b/.test(t) ? t + " (Example figure: replace with your own)" : t; }); };
    var kept = stepsFor(letter, model);
    var steps = { days_30: label(kept.days_30), days_60: label(kept.days_60), first_quarter: label(kept.first_quarter) };
    var dropped = model === 'services' ? 0 : ROADMAP_STEPS[letter].days_30.length + ROADMAP_STEPS[letter].days_60.length + ROADMAP_STEPS[letter].first_quarter.length - (kept.days_30.length + kept.days_60.length + kept.first_quarter.length);
    // The chosen timeframe sets the day range of each phase (thirds of 30, 60 or 90 days).
    var days = { "30-day": 30, "60-day": 60, "90-day": 90 }[timeframe] || 90;
    var third = days / 3;
    // QA2 (25 Dec 2026): the steps fit the chosen timeframe. A 30 day plan uses only the first month steps, a 60 day plan the
    // first and second month steps, a 90 day plan all three; the steps are then split across the three phases in order. When
    // a business model leaves the window with fewer than three steps, the next month's first steps fill it, so no phase is empty.
    var months = [steps.days_30, steps.days_60, steps.first_quarter];
    var sequence = [].concat.apply([], months.slice(0, days / 30));
    var later = [].concat.apply([], months.slice(days / 30));
    while (sequence.length < 3 && later.length) sequence.push(later.shift());
    var cut1 = Math.ceil(sequence.length / 3), cut2 = cut1 + Math.ceil((sequence.length - cut1) / 2);
    var phases = { immediate: sequence.slice(0, cut1), short_term: sequence.slice(cut1, cut2), medium_term: sequence.slice(cut2) };
    return {
      // A timeframe the user did not choose is shown as the default, not as their choice.
      timeframe: timeframe || "90-day (default, not supplied; Example figure: replace with your own)",
      primary_focus: component.name,
      schedule: {
        immediate: "Days 1 to " + third,
        short_term: "Days " + (third + 1) + " to " + (2 * third),
        medium_term: "Days " + (2 * third + 1) + " to " + days
      },
      action_plan: phases,
      business_model: model ? MODEL_NAME[model] : "Business model: not stated. Tell us how you charge and the plan will adjust.",
      note: dropped ? dropped + " step" + (dropped === 1 ? "" : "s") + " that need a product people can try on their own (a trial, self-service sign-up or in-app prompts) were left out, because the business model is " + (model ? MODEL_NAME[model] : "not stated") + "." : undefined
    };
  }
};

// QA23 (25 Dec 2026): one stage list for the schema and the refusal, with the other words stageRow already reads. The two
// business_stage descriptions in TOOLS repeat these words literally (tests/tool-titles.test.mjs reads TOOLS as a literal);
// tests/qa-fixes-20261225.test.mjs checks that they match.
var STAGE_LIST = "pre-seed, seed, pre-series-a, series-a, series-b, series-c, bootstrapped";
var STAGE_READING = "growth counts as Series B; series-d and later series, scale and public count as Series C; MVP and pre-launch count as seed; Pre-Series A is its own stage, not Series A";

var TOOLS = [
  {
    name: "gtm_consultation",
    title: "EPIC motion scores and first 30 days",
    description: "Helps you decide which go to market motion to lead with and what to do first. You give your main GTM challenge, plus your stage and industry and the optional ACV, deal cycle, NRR, TAM, self serve, deal source and geography for a full score. You get a score from 1 to 10 for each of the four EPIC motions from the documented rubric, the primary and secondary motion and the first 30 days of steps for the primary motion, with sector notes when your inputs name the sector. Without the optional inputs the result is marked preliminary. Read-only for business data. It needs no sign-in and stores no inputs or outputs. Hosted usage metadata is recorded. Missing required fields or invalid values return an error naming what to supply or correct. Use this instead of epic_audit when you want EPIC motion scores together with first-30-day actions.",
    inputSchema: {
      type: "object",
      properties: {
        company_name: { type: "string", description: "Company name. Format is text. For example, \"invoice review service\"." },
        gtm_challenge: { type: "string", description: "Your GTM challenge. Format is text. For example, \"invoice exceptions delay close\"." },
        business_stage: { type: "string", description: "Stage: pre-seed, seed, pre-series-a, series-a, series-b, series-c, bootstrapped (growth counts as Series B; series-d and later series, scale and public count as Series C; MVP and pre-launch count as seed; Pre-Series A is its own stage, not Series A). Format is text. For example, \"series-a\"." },
        industry: { type: "string", description: "Your industry. Format is text. For example, \"manufacturing\"." },
        acv_usd: { type: "number", minimum: 0, description: "Optional. Average contract value per year in US dollars (for example 42000). Format is a JSON number." },
        deal_cycle_days: { type: "number", minimum: 0, description: "Optional. Days from first touch to closed-won (for example 120). Format is a JSON number." },
        nrr_percent: { type: "number", description: "Optional. Net revenue retention in percent (for example 108). Format is a JSON number." },
        tam_accounts: { type: "number", minimum: 0, description: "Optional. Number of addressable accounts (for example 2500). Format is a JSON number." },
        self_serve: { type: "boolean", description: "Optional. true if customers can sign up and get value without talking to sales. Format is true or false. For example, true." },
        deal_source: { type: "string", enum: ["referrals", "outbound", "partnerships", "inbound", "mixed"], description: "Optional. Where the majority of deals come from. Format is text using one of the listed labels. For example, \"referrals\"." },
        geography: { type: "string", enum: ["india", "southeast_asia", "middle_east_africa", "united_kingdom", "united_states", "western_europe", "global", "other"], description: "Optional. Primary market. Format is text using one of the listed labels: india, southeast_asia, middle_east_africa (Gulf states, North Africa, Nigeria, Kenya), united_kingdom, united_states (the United States and Canada region; North America and Canada are read as this region; its country notes are US only), western_europe (Europe is read as Western Europe, not the whole EU), global (several regions) or other (a market outside these regions: no geography adjustment). For example, \"united_kingdom\"." },
        current_channels: { type: "string", description: "Optional. What you do today (content, outbound, events, partnerships, PLG, community). Format is text. For example, \"events and referrals\"." },
        business_model: { type: "string", enum: ["saas", "services", "connectivity", "transactions", "marketplace", "hardware_software", "investment"], description: "Optional. How you charge: software subscription, services, connectivity, per transaction, marketplace, hardware plus software, or investment management. Read from your other inputs when left out. Format is text using one of the listed labels. For example, \"saas\"." }
      },
      required: ["gtm_challenge"]
    },
    annotations: { title: "EPIC motion scores and first 30 days", readOnlyHint: true, openWorldHint: false, destructiveHint: false }
  },
  {
    name: "epic_audit",
    title: "EPIC scores",
    description: "Helps you decide which go to market motion fits your company. You give your GTM challenge, plus your stage and industry and the optional inputs (ACV, deal cycle, NRR, TAM, self serve, deal source, geography) for a full score. You get EPIC scores from 1 to 10 for Ecosystem and ABM, Product-Led Growth, Inbound and Outbound, and Community-Led, the lead motion, warnings and notes, and the sector's buying committee and usual objections when your inputs name the sector. Without the optional inputs the result is marked preliminary. Read-only for business data. It needs no sign-in and stores no inputs or outputs. Hosted usage metadata is recorded. Missing required fields or invalid values return an error naming what to supply or correct. Use this instead of gtm_consultation when you want the motion assessment with warnings and sector context.",
    inputSchema: {
      type: "object",
      properties: {
        challenge: { type: "string", description: "Describe your GTM situation. Format is text. For example, \"invoice exceptions delay month-end close\"." },
        company_name: { type: "string", description: "Optional. Your company or product name, repeated in the answer. Format is text. For example, \"invoice review service\"." },
        industry: { type: "string", description: "Your industry. Format is text. For example, \"manufacturing\"." },
        business_stage: { type: "string", description: "Stage: pre-seed, seed, pre-series-a, series-a, series-b, series-c, bootstrapped (growth counts as Series B; series-d and later series, scale and public count as Series C; MVP and pre-launch count as seed; Pre-Series A is its own stage, not Series A). Format is text. For example, \"series-a\"." },
        acv_usd: { type: "number", minimum: 0, description: "Optional. Average contract value per year in US dollars (for example 42000). Format is a JSON number." },
        deal_cycle_days: { type: "number", minimum: 0, description: "Optional. Days from first touch to closed-won (for example 120). Format is a JSON number." },
        nrr_percent: { type: "number", description: "Optional. Net revenue retention in percent (for example 108). Format is a JSON number." },
        tam_accounts: { type: "number", minimum: 0, description: "Optional. Number of addressable accounts (for example 2500). Format is a JSON number." },
        self_serve: { type: "boolean", description: "Optional. true if customers can sign up and get value without talking to sales. Format is true or false. For example, true." },
        deal_source: { type: "string", enum: ["referrals", "outbound", "partnerships", "inbound", "mixed"], description: "Optional. Where the majority of deals come from. Format is text using one of the listed labels. For example, \"referrals\"." },
        geography: { type: "string", enum: ["india", "southeast_asia", "middle_east_africa", "united_kingdom", "united_states", "western_europe", "global", "other"], description: "Optional. Primary market. Format is text using one of the listed labels: india, southeast_asia, middle_east_africa (Gulf states, North Africa, Nigeria, Kenya), united_kingdom, united_states (the United States and Canada region; North America and Canada are read as this region; its country notes are US only), western_europe (Europe is read as Western Europe, not the whole EU), global (several regions) or other (a market outside these regions: no geography adjustment). For example, \"united_kingdom\"." },
        current_channels: { type: "string", description: "Optional. What you do today (content, outbound, events, partnerships, PLG, community). Format is text. For example, \"events and referrals\"." },
        business_model: { type: "string", enum: ["saas", "services", "connectivity", "transactions", "marketplace", "hardware_software", "investment"], description: "Optional. How you charge: saas is a software subscription, services is work paid by the hour, ticket, FTE or project, connectivity is per site or link, transactions is a fee per transaction, marketplace is a commission or take rate, hardware_software is devices sold with software, investment is fees on assets managed. Read from how your other inputs say you charge when left out. It picks the peer net revenue retention line. It also counts as business context in the input completeness check, so sending it can let a short request get full scores instead of a request for the business stage. Format is text using one of the listed labels. For example, \"saas\"." }
      },
      required: ["challenge"]
    },
    annotations: { title: "EPIC scores", readOnlyHint: true, openWorldHint: false, destructiveHint: false }
  },
  {
    name: "generate_roadmap",
    title: "GTM Roadmap",
    description: "Helps you decide what to do in the next 30, 60 or 90 days for one motion. You give the EPIC motion (E Ecosystem and ABM, P Product-Led Growth, I Inbound and Outbound, C Community-Led) and the time frame. You get immediate, short term and medium term steps, without the self serve steps when your business model is not a software subscription. It builds text from your inputs only. Read-only for business data. It needs no sign-in and stores no inputs or outputs. Hosted usage metadata is recorded. Missing required fields or invalid values return an error naming what to supply or correct. Use this instead of gtm_consultation when you have already chosen an EPIC motion and need its 30-, 60- or 90-day steps.",
    inputSchema: {
      type: "object",
      properties: {
        primary_focus: { type: "string", enum: ["E", "P", "I", "C"], description: "EPIC motion to plan for: E (Ecosystem and ABM), P (Product-Led Growth), I (Inbound and Outbound) or C (Community-Led). Accepted aliases, read without regard to case, spaces or hyphens, and named in the answer: for E, ecosystem, ecosystem and abm, ecosystem led, ecosystem led growth, abm, partner led; for P, product led, product led growth, plg; for I, inbound and outbound, inbound outbound, inbound, outbound; for C, community, community led, community led growth. Any other value is refused. Format is text using one of the listed labels. For example, \"E\"." },
        timeframe: { type: "string", enum: ["30-day", "60-day", "90-day"], description: "30-day, 60-day or 90-day (default 90-day). Format is text using one of the listed labels. For example, \"30-day\"." },
        business_model: { type: "string", enum: ["saas", "services", "connectivity", "transactions", "marketplace", "hardware_software", "investment"], description: "Optional. How you charge: software subscription, services, connectivity, per transaction, marketplace, hardware plus software, or investment management. Steps that need a product people can try on their own are left out for a business that is not a software subscription. Format is text using one of the listed labels. For example, \"saas\"." }
      },
      required: ["primary_focus"]
    },
    annotations: { title: "GTM Roadmap", readOnlyHint: true, openWorldHint: false, destructiveHint: false }
  }
];

function handleToolCall(name, rawArgs, modelSent) {
  // Run 20 round 1d (D086): the one place where a tools/call reaches a tool. Every text the caller sent is made inert once, here
  // (run 40S, D6, safe by design: escaped once, netlify/lib/escape-inputs.js; an instruction-like text is quoted as the caller's
  // own), so no tool can repeat live markup. The words stay. The checks before this call (required, length, type, minimum) ran
  // on the original text.
  const advice = softwareAdvice(rawArgs);
  if (advice) return advice;
  const evidenceIssue = missingEvidence(rawArgs, TOOLS.find(t => t.name === name)?.inputSchema) || copyEvidenceReview(name, rawArgs);
  if (evidenceIssue) return evidenceIssue;
  let interpretation;
  if (name === "epic_audit") {
    interpretation = epicInputs(rawArgs);
    if (!stageRow(interpretation.args.business_stage) && !hasEpicContext(interpretation.args)) return 'Please supply the current business stage, one of ' + STAGE_LIST + ' (' + STAGE_READING + '). Also include ACV in USD, sales cycle in days, addressable account count and region for a fuller assessment. ' + interpretation.issues.join(' ');
    rawArgs = interpretation.args;
  }
  var args = escapeDeep(rawArgs);
  if (name === "gtm_consultation") {
    return GTM_CONSULTANT.generateConsultation(args);
  } else if (name === "epic_audit") {
    // Run 19 (D80, problem 8): the scores are unchanged; the company name given is echoed and, when the inputs name a
    // sector clearly, its buying committee and usual objections follow the scores (nothing is invented about the company).
    var audit = GTM_CONSULTANT.analyzeEPIC(Object.assign({}, args, { gtm_challenge: args.challenge || "" }));
    // Plan item P3: one sourced peer net revenue retention line right after the scores, only when exactly one published
    // range matches the input (netlify/lib/peer-nrr.js states the rule). The scores and every other field are unchanged.
    // When business_model is not supplied, the model is read only from how the seller says it charges (challenge and
    // current channels, with sellerBilling: charging evidence only, never the sector's usual model) and the line says so.
    // A label that was sent but is not on the list was left out with an input note; no model is read for it.
    // Review m1 (fail closed): the model is read only from a sentence whose subject is the seller ("we", "our company" or
    // the company name given) with a charging verb, never from a buyer led sentence, a sentence after a buyer marker or a
    // product noun alone (sellerBilling in netlify/lib/verticals.js). When that finds no clear model or more than one and
    // peer rows are loaded, the line is replaced by the plain note PEER_MODEL_UNCLEAR.
    var billing = rawArgs.business_model !== undefined ? null : modelSent ? { model: null, how: "unknown" }
      : sellerBilling(rawArgs.challenge, rawArgs.current_channels, rawArgs.company_name);
    var pm = peerModule || null;
    var peer = !pm ? null : billing ? (billing.model ? pm.peerNrrLine(Object.assign({}, rawArgs, { business_model: billing.model }), undefined, { read: true })
      : billing.how === "unclear" && pm.currentPeerRows().length ? pm.PEER_MODEL_UNCLEAR : null) : pm.peerNrrLine(rawArgs);
    if (peer) audit = Object.keys(audit).reduce(function(o, k) { o[k] = audit[k]; if (k === "scores") o.peer_net_revenue_retention = peer; return o; }, {});
    if (Object.keys(interpretation.inferred).length) audit.inputs_read_from_challenge = escapeDeep(interpretation.inferred);
    if (interpretation.issues.length) audit.input_reading_notes = interpretation.issues;
    var named = typeof args.company_name === "string" ? args.company_name.trim() : "";
    var sv = detectVertical(args.industry, args.challenge, args.current_channels);
    return Object.assign(named ? { company: escapePiece(named) } : {}, audit, sv ? { sector_notes: sectorNotes(sv, named) } : {});
  } else if (name === "generate_roadmap") {
    return GTM_CONSULTANT.generateRoadmap(args.primary_focus || "P", args.timeframe, args.business_model);
  } else {
    throw new Error("Unknown tool: " + escapeText(String(name)));
  }
}

// ---------------------------------------------------------------------------
// MCP transport: Streamable HTTP, stateless, JSON responses (POST only).
// Transport layer only. EPIC scoring comes from netlify/lib/epic-advanced.js.
// ---------------------------------------------------------------------------

var SUPPORTED_PROTOCOL_VERSIONS = ["2025-06-18", "2025-03-26", "2024-11-05"];

// GA-FIX (24 December 2026): explicit origin allowlist. Only these exact origins (scheme, host and port) are granted
// browser access; no wildcard, suffix, substring or pattern matching. Any other Origin, the literal "null" and requests
// without an Origin header (server side MCP clients) get no Access-Control-Allow-Origin. Credentials are never allowed.
var ALLOWED_ORIGINS = ["https://gtmalpha.gtmhelix.com", "https://gtmhelix.com"];

var CORS_HEADERS = {
  "Access-Control-Allow-Headers": "Content-Type, Accept, Mcp-Protocol-Version",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};

function corsHeadersFor(req) {
  var headers = Object.assign({}, CORS_HEADERS, { "Vary": "Origin" });
  var raw = req && req.headers ? req.headers.get("origin") : null;
  var origin = typeof raw === "string" ? raw.trim() : "";
  if (origin && ALLOWED_ORIGINS.indexOf(origin) >= 0) {
    headers["Access-Control-Allow-Origin"] = origin;
  }
  return headers;
}

function reply(status, body, extraHeaders) {
  // Answers are never cached, as on the other connectors.
  var headers = Object.assign({ "Content-Type": "application/json", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Strict-Transport-Security": "max-age=31536000" }, extraHeaders || {});
  // Run 40S2 (40S-5): every JSON body goes through jsonInert, refusals included, so an escape stays an escape in the raw body
  return new Response(body === null ? null : jsonInert(JSON.stringify(body)), { status: status, headers: headers });
}

function rpcError(id, code, message, status, extraHeaders) {
  return reply(status || 200, { jsonrpc: "2.0", id: id === undefined ? null : id, error: { code: code, message: message } }, extraHeaders);
}

function toolError(id, text) {
  return reply(200, { jsonrpc: "2.0", id: id, result: { content: [{ type: "text", text: text }], isError: true } });
}

// Run 10 R10-09: size caps. The whole request may be at most 64 KB, and each text input at most 4,000 characters (a GTM
// challenge is a paragraph, not a document). The caps sit here, in the checks, so the tool definitions in tools/list are
// unchanged; a request inside them runs exactly as before.
var MAX_BODY = 65536;
var MAX_TEXT = 4000;

function tooLong(args) {
  return Object.keys(args).filter(function(key) { return typeof args[key] === "string" && args[key].length > MAX_TEXT; })
    .map(function(key) { return escapeText(key) + " is longer than " + MAX_TEXT + " characters"; });
}

function missingRequired(tool, args) {
  var required = (tool.inputSchema && tool.inputSchema.required) || [];
  var props = (tool.inputSchema && tool.inputSchema.properties) || {};
  // Run 16 R16-10 (rule B52): a required text (a string with no fixed list of choices) that is empty or only whitespace counts as missing.
  return required.filter(function(key) {
    var p = props[key] || {};
    return args[key] === undefined || args[key] === null ||
      (typeof args[key] === "string" && args[key].trim() === "" && p.type === "string" && !Array.isArray(p.enum));
  });
}

// Fix 12 Nov 2026 (tool error rate, all three tools): a client model often sends a value in a near form ("India", "SaaS",
// "United States", "p", "30 days", "yes", "$24k", "108%", or "" for a field it has nothing for). The checks below refused
// the whole call for that (isError), which the directory counts as a failed call. Before the checks run, for every tool:
// - a choice is matched without regard to case, spacing or a common synonym (required or optional);
// - an empty optional choice, number or yes/no counts as not supplied (empty free text stays, so the missing input notice shows);
// - yes/no and numbers written as text are read; a number or yes/no given for a free text field is read as text;
// - an optional value that still cannot be read is left out, with an "Input note" in the answer.
// Refused as before: missing required input, a required choice that matches nothing, the length and size caps, and a
// number below its minimum.
var INPUT_SYNONYMS = {
  geography: {
    in: "india", u_s: "united_states", u_k: "united_kingdom",
    // Preserve the legacy code and its current shared western adjustment.
    us_eu: "united_states", us_and_eu: "united_states", us_europe: "united_states", us_or_europe: "united_states",
    worldwide: "global", international: "global", multi_region: "global", several_regions: "global"
  },
  deal_source: {
    referral: "referrals", word_of_mouth: "referrals",
    outbound_sales: "outbound", cold_outreach: "outbound", cold_email: "outbound", sdr: "outbound",
    partnership: "partnerships", partners: "partnerships", partner: "partnerships", channel: "partnerships", channel_partners: "partnerships", resellers: "partnerships",
    inbound_marketing: "inbound", content: "inbound", seo: "inbound",
    mix: "mixed", multiple: "mixed", blended: "mixed"
  },
  business_model: {
    subscription: "saas", software_subscription: "saas", software: "saas", b2b_saas: "saas",
    service: "services", consulting: "services", professional_services: "services", agency: "services",
    transaction: "transactions", per_transaction: "transactions", transactional: "transactions",
    hardware: "hardware_software", hardware_plus_software: "hardware_software", hardware_and_software: "hardware_software",
    investment_management: "investment", asset_management: "investment"
  },
  primary_focus: {
    ecosystem: "E", ecosystem_and_abm: "E", ecosystem_led: "E", ecosystem_led_growth: "E", abm: "E", partner_led: "E",
    product_led: "P", product_led_growth: "P", plg: "P",
    inbound_and_outbound: "I", inbound_outbound: "I", inbound: "I", outbound: "I",
    community: "C", community_led: "C", community_led_growth: "C"
  },
  horizon_days: {
    "30": "30-day", "30_day": "30-day", "30_days": "30-day", "30d": "30-day", "1_month": "30-day", one_month: "30-day",
    "60": "60-day", "60_day": "60-day", "60_days": "60-day", "60d": "60-day", "2_months": "60-day", two_months: "60-day",
    "90": "90-day", "90_day": "90-day", "90_days": "90-day", "90d": "90-day", "3_months": "90-day", three_months: "90-day", quarter: "90-day"
  }
};

// generate_roadmap primary_focus (25 Dec 2026): the aliases above stay, but they are explicit. The field description lists
// them, the answer states how an alias was read ("Read PLG as P, Product-Led Growth."), and any other value is refused with
// the allowed values named. Exact E, P, I and C answer as before.
var FOCUS_ALIASES = Object.keys(INPUT_SYNONYMS.primary_focus).map(function(k) { return k.replace(/_/g, " "); });
var FOCUS_REFUSAL = "primary_focus must be E (Ecosystem and ABM), P (Product-Led Growth), I (Inbound and Outbound) or C (Community-Led), or one of these aliases: " + FOCUS_ALIASES.join(", ");
function focusReading(typed, letter) {
  if (typeof typed !== "string" || typed === letter || !MOTIONS[letter]) return "";
  const trimmed = typed.trim();
  const label = trimmed.toLowerCase() === letter.toLowerCase() ? `"${letter.toLowerCase()}"` : escapeText(trimmed);
  return "Read " + label + " as " + letter + ", " + MOTIONS[letter] + ".\n\n";
}

function choiceKey(v) {
  return String(v).normalize("NFKC").trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "_").replace(/^_+|_+$/g, "");
}

function readNumberText(v) {
  var m = String(v).trim().match(/^(?:usd|us\$|\$)?\s*([0-9][0-9,]*(?:\.[0-9]+)?)\s*(k|m)?\s*(?:%|percent|usd|dollars|days|accounts)?$/i);
  if (!m) return null;
  var n = Number(m[1].replace(/,/g, ""));
  if (!isFinite(n)) return null;
  if (m[2]) n = n * (m[2].toLowerCase() === "k" ? 1000 : 1000000);
  return n;
}

function matchChoice(key, list, v) {
  var k = choiceKey(v);
  for (var i = 0; i < list.length; i++) if (choiceKey(list[i]) === k) return list[i];
  var mapped = Object.prototype.hasOwnProperty.call(INPUT_SYNONYMS[key] || {}, k) ? INPUT_SYNONYMS[key][k] : null;
  if (key === "geography" && !mapped) mapped = marketChoice(k);
  return mapped && list.indexOf(mapped) >= 0 ? mapped : null;
}

function choiceNote(key, value, choices, mapped) {
  const supplied = escapeText(typeof value === "string" ? value : JSON.stringify(value));
  const reading = mapped ? ` We read it as ${mapped}${key === "geography" && mapped === "united_states" ? " (United States and Canada)" : ""}.` : "";
  return `"${supplied}" is not listed for ${key}.${reading} Please choose ${key} from ${choices.join(", ")}`;
}

// QA17 (25 Dec 2026): a value that is only a different case or spacing of a listed choice ("United States", "India", "SaaS")
// is read without a warning: the note says only how it was read. Aliases and place names keep the full note with the choices.
var CHOICE_NAMES = {
  geography: { india: "India", southeast_asia: "Southeast Asia", middle_east_africa: "Middle East and Africa", united_kingdom: "United Kingdom", united_states: "United States and Canada", western_europe: "Western Europe", global: "Global (several regions)", other: "Other (outside the served regions)" },
  business_model: { saas: "software subscription", services: "services", connectivity: "connectivity", transactions: "per transaction", marketplace: "marketplace", hardware_software: "hardware plus software", investment: "investment management" }
};
// QA18 (25 Dec 2026): when the geography field was given, the answer never asks which region applies. It names the region read
// from the field and says that country checks need a named buyer country.
function chosenRegionLine(geography) {
  if (!geography || !CHOICE_NAMES.geography[geography]) return "";
  if (geography === "other") return "\n\nRegion context: the market you chose is outside the regions Helix serves (" + SERVED_REGIONS + "). The scores use no geography adjustment and the advice is general, not country specific.";
  var name = geography === "global" ? "several regions" : CHOICE_NAMES.geography[geography];
  return "\n\nRegion context: " + name + ", from your geography input. No buyer country is named, so country specific checks are left out.";
}
function readAsNote(key, mapped) {
  var name = (CHOICE_NAMES[key] && CHOICE_NAMES[key][mapped]) || String(mapped).replace(/_/g, " ");
  return key.charAt(0).toUpperCase() + key.slice(1).replace(/_/g, " ") + " read as " + name + ".";
}

function normalizeToolArgs(tool, args) {
  var props = (tool.inputSchema && tool.inputSchema.properties) || {};
  var required = (tool.inputSchema && tool.inputSchema.required) || [];
  const scoring = tool.name === "gtm_consultation" || tool.name === "epic_audit";
  var out = Object.assign({}, args), notes = [];
  var leaveOut = function(key, why) { delete out[key]; notes.push(key + " was left out: " + why + "."); };
  Object.keys(props).forEach(function(key) {
    var p = props[key], v = out[key], isRequired = required.indexOf(key) >= 0;
    if (v === undefined || v === null) return;
    if (Array.isArray(p.enum)) {
      // Keep overlong choices intact for the length check before echoing any value.
      if (scoring && typeof v === "string" && v.length > MAX_TEXT) return;
      if (typeof v === "string" && p.enum.indexOf(v) >= 0) return;
      if (typeof v === "string" && v.trim() === "") { if (!isRequired) delete out[key]; return; }
      var mapped = typeof v === "string" || typeof v === "number" ? matchChoice(key, p.enum, v) : null;
      if (mapped) {
        out[key] = mapped;
        if (scoring) notes.push(choiceKey(v) === choiceKey(mapped) ? readAsNote(key, mapped) : choiceNote(key, v, p.enum, mapped) + ".");
      } else if (!isRequired && key !== "geography" && key !== "deal_source") {
        leaveOut(key, scoring ? choiceNote(key, v, p.enum) : "the value given is not one of " + p.enum.join(", "));
      }
      return;
    }
    if (isRequired) return;
    if (p.type === "string") {
      if (typeof v === "number" || typeof v === "boolean") out[key] = String(v);
      else if (typeof v !== "string") leaveOut(key, "it must be text");
      return;
    }
    if (p.type === "boolean") {
      if (typeof v === "boolean") return;
      if (typeof v === "string" && v.trim() === "") { delete out[key]; return; }
      var b = typeof v === "string" || typeof v === "number" ? choiceKey(v) : "";
      if (["true", "yes", "y", "1"].indexOf(b) >= 0) out[key] = true;
      else if (["false", "no", "n", "0"].indexOf(b) >= 0) out[key] = false;
      else leaveOut(key, "it must be true or false");
      return;
    }
    if (p.type === "number" || p.type === "integer") {
      if (typeof v === "number" && isFinite(v)) return;
      if (typeof v === "string" && v.trim() === "") { delete out[key]; return; }
      // A negative number written as text stays, so the minimum check still refuses it.
      if (typeof v === "string" && /^\s*-\s*[0-9]/.test(v)) return;
      var n = typeof v === "string" ? readNumberText(v) : null;
      if (n !== null) out[key] = n;
      else leaveOut(key, "it must be a number written with digits (for example 42000)");
    }
  });
  return { args: out, notes: notes };
}

// Decision N2 (run 6): amounts, counts and durations cannot be negative; the schema says which (minimum).
// Run 6 N2 and run 7 (T2, T6): a number sent as text is read with commas allowed or refused; minimum holds; a choice
// must be one of the listed values. Numbers read from text replace the text in args before the tool runs.
function belowMinimum(tool, args) {
  var props = (tool.inputSchema && tool.inputSchema.properties) || {};
  var problems = [];
  Object.keys(props).forEach(function(key) {
    var p = props[key], v = args[key];
    if (v === undefined || v === null) return;
    if ((key === "geography" || key === "deal_source") && !p.enum.includes(v)) {
      problems.push(choiceNote(key, v, p.enum));
      return;
    }
    if (Array.isArray(p.enum) && typeof v === "string" && p.enum.indexOf(v) === -1) { problems.push(key + " must be one of: " + p.enum.join(", ")); return; }
    // Run 12 R12-12 a (A5-4 d): a value of the wrong type is refused with the type it must be, as on the connectors.
    if (p.type === "string" && typeof v !== "string") { problems.push(key + " must be text"); return; }
    if (p.type === "boolean" && typeof v !== "boolean") { problems.push(key + " must be true or false"); return; }
    if (p.type !== "number" && p.type !== "integer") return;
    if (typeof v === "string") {
      var n = v.trim() === "" ? NaN : Number(v.replace(/,/g, "").trim());
      if (!isFinite(n)) { problems.push(key + " must be a number, written with digits only (for example 42000)"); return; }
      args[key] = n; v = n;
    }
    if (typeof v !== "number" || !isFinite(v)) { problems.push(key + " must be a number"); return; }
    if (typeof p.minimum === "number" && v < p.minimum) problems.push(key + " must be " + p.minimum + " or more");
  });
  return problems;
}

// Run 20 round 1: the media type is the part before the first semicolon, compared without regard to letter case, so
// "application/json; charset=utf-8" passes. A header that joins two values (a comma after the media type) does not pass.
// This is the rule of the SDK transport that the other connectors use.
function isJsonContentType(header) {
  if (!header) return false;
  var cut = header.indexOf(";");
  var essence = (cut < 0 ? header : header.slice(0, cut)).trim().toLowerCase();
  return essence === "application/json" && (cut < 0 || header.slice(cut).indexOf(",") === -1);
}

// GA-FIX: every response from this function (204, 200, 202, 4xx and 5xx) gets its CORS headers from corsHeadersFor(req),
// set here in one place, so no path falls back to a fixed header set.
export default async function handler(req, context) {
  var response = await handleRequest(req, context);
  var cors = corsHeadersFor(req);
  response.headers.delete("Access-Control-Allow-Origin");
  response.headers.delete("Access-Control-Allow-Credentials");
  Object.keys(cors).forEach(function (name) { response.headers.set(name, cors[name]); });
  return response;
}

async function handleRequest(req, context) {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204 });
  }

  if (req.method !== "POST") {
    return rpcError(null, -32000, "Method not allowed. This MCP endpoint accepts POST requests only (Streamable HTTP, stateless). Setup: https://gtmalpha.gtmhelix.com/integration", 405, { "Allow": "POST, OPTIONS" });
  }

  // Run 20 round 1 (ledger): a request whose Content-Type is missing or is not application/json is refused, with the status,
  // code and message the other five connectors answer (415, -32000). Checked before the body is read.
  if (!isJsonContentType(req.headers.get("content-type"))) {
    return rpcError(null, -32000, "Unsupported Media Type: Content-Type must be application/json", 415);
  }

  // Run 12 R12-12 a (A5-4 c): a declared body size over the limit is refused before the body is read.
  var declared = Number(req.headers.get("content-length"));
  if (isFinite(declared) && declared > MAX_BODY) {
    return rpcError(null, -32600, "Invalid request: the request body is larger than 64 KB.", 413);
  }

  var body;
  try {
    var text = await readLimitedText(req, MAX_BODY);
    if (text === null) {
      return rpcError(null, -32600, "Invalid request: the request body is larger than 64 KB.", 413);
    }
    body = JSON.parse(text);
  } catch (parseError) {
    return rpcError(null, -32700, "Parse error: the request body is not valid JSON.", 400);
  }

  if (Array.isArray(body)) {
    return rpcError(null, -32600, "Invalid request: batch requests are not supported. Send one JSON-RPC message per request.", 400);
  }
  if (!body || body.jsonrpc !== "2.0" || typeof body.method !== "string") {
    return rpcError(body && body.id, -32600, "Invalid request: expected a JSON-RPC 2.0 message with a method.", 400);
  }

  var id = body.id;
  var method = body.method;
  var params = body.params || {};

  // Notifications (no id) need no reply body.
  if (id === undefined) {
    return new Response(null, { status: 202 });
  }

  try {
    if (method === "initialize") {
      var requested = params.protocolVersion;
      var version = SUPPORTED_PROTOCOL_VERSIONS.indexOf(requested) >= 0 ? requested : SUPPORTED_PROTOCOL_VERSIONS[0];
      return reply(200, {
        jsonrpc: "2.0",
        id: id,
        result: {
          protocolVersion: version,
          serverInfo: { name: "gtm-alpha-mcp-server", version: "1.3.24" },
          capabilities: { tools: {} }
        }
      });
    }

    if (method === "ping") {
      return reply(200, { jsonrpc: "2.0", id: id, result: {} });
    }

    if (method === "tools/list") {
      return reply(200, { jsonrpc: "2.0", id: id, result: { tools: TOOLS } });
    }

    if (method === "tools/call") {
      var toolName = params.name;
      var rawArguments = params.arguments;
      // Fix 12 Nov 2026: a client that sends the arguments as a JSON string gets them read, not refused as missing.
      if (typeof rawArguments === "string") { try { rawArguments = JSON.parse(rawArguments); } catch (e) { rawArguments = {}; } }
      var toolArgs = rawArguments && typeof rawArguments === "object" && !Array.isArray(rawArguments) ? rawArguments : {};
      var tool = TOOLS.find(function(t) { return t.name === toolName; });
      if (!tool) {
        // Run 12 R12-12 a (A5-4 a): a name that is not text, or is longer than 100 characters, is never echoed back.
        if (typeof toolName !== "string" || toolName.length > 100) return toolError(id, "Unknown tool.");
        return toolError(id, "Unknown tool: " + escapeText(toolName) + ". Available tools: " + TOOLS.map(function(t) { return t.name; }).join(", ") + ".");
      }
      let roadmapReading = "";
      const typedFocus = toolName === "generate_roadmap" ? toolArgs.primary_focus : undefined;
      if (toolName === "generate_roadmap") {
        // Resolve roadmap choices before shared normalization can drop an invalid optional value.
        const fields = tool.inputSchema.properties;
        if (typedFocus !== undefined) {
          const focus = typeof typedFocus === "string" ? typedFocus.trim() : "";
          const letter = /^[a-z]+(?:[ _-]+[a-z]+)*$/i.test(focus) && matchChoice("primary_focus", fields.primary_focus.enum, focus);
          if (!letter) return toolError(id, FOCUS_REFUSAL + ".");
          toolArgs.primary_focus = letter;
        }
        const choices = fields.timeframe.enum;
        const durationChoice = value => {
          const duration = typeof value === "string" || typeof value === "number" ? String(value).normalize("NFKC").trim() : "";
          return /^[a-z0-9]+(?:[ _-]+[a-z0-9]+)*$/i.test(duration) && matchChoice("horizon_days", choices, duration);
        };
        const omitted = value => value == null || (typeof value === "string" && !value.trim());
        const timeframe = toolArgs.timeframe;
        const timeframeError = "timeframe must be one of: " + choices.join(", ") + ".";
        if (omitted(timeframe)) {
          delete toolArgs.timeframe;
        } else {
          const choice = durationChoice(timeframe);
          if (!choice) return toolError(id, timeframeError);
          if (timeframe !== choice) roadmapReading = `Read "${String(timeframe).trim()}" as ${choice}.\n\n`;
          toolArgs.timeframe = choice;
        }
        const model = toolArgs.business_model;
        if (omitted(model)) {
          delete toolArgs.business_model;
        } else {
          const allowed = fields.business_model.enum;
          const choice = typeof model === "string" && matchChoice("business_model", allowed, model);
          if (!choice) return toolError(id, "business_model must be one of: " + allowed.join(", ") + ".");
          toolArgs.business_model = choice;
        }
        const days = toolArgs.horizon_days;
        if (!omitted(days)) {
          const horizon = durationChoice(days);
          if (!horizon || (toolArgs.timeframe && toolArgs.timeframe !== horizon)) {
            // A conflicting alias previously failed the timeframe check before reaching horizon_days.
            if (toolArgs.timeframe && String(timeframe).trim().toLowerCase() !== toolArgs.timeframe) return toolError(id, timeframeError);
            return toolError(id, "The supplied roadmap horizon is unsupported or conflicting. Choose one timeframe: " + choices.join(", ") + ".");
          }
          toolArgs.timeframe = horizon;
        }
      }
      var inputNotes = [];
      var modelSent = toolArgs.business_model !== undefined && toolArgs.business_model !== null && !(typeof toolArgs.business_model === "string" && toolArgs.business_model.trim() === "");
      var normal = normalizeToolArgs(tool, toolArgs); toolArgs = normal.args; inputNotes = normal.notes;
      var missing = missingRequired(tool, toolArgs);
      if (missing.length > 0) {
        return toolError(id, "Missing required input for " + toolName + ": " + missing.join(", ") + ". Provide " + (missing.length === 1 ? "it" : "them") + " and call the tool again.");
      }
      var long = tooLong(toolArgs);
      if (long.length > 0) {
        return toolError(id, "Invalid input for " + toolName + ": " + long.join("; ") + ".");
      }
      var below = belowMinimum(tool, toolArgs);
      if (below.length > 0) {
        // Keep any other choice explanations when one field stops scoring.
        const notes = toolName !== "generate_roadmap" && inputNotes.length ? " " + inputNotes.join(" ") : "";
        return toolError(id, "Invalid input for " + toolName + ": " + below.join(". ") + "." + notes);
      }
      countUse("gtm-alpha", toolName, req, "mcp", context);
      if (toolName === "epic_audit") { const pm = await loadPeerModule(); if (pm) await pm.loadPeerRows(); }
      var result = handleToolCall(toolName, toolArgs, modelSent);
      if (toolName === "generate_roadmap") roadmapReading += focusReading(typedFocus, toolArgs.primary_focus);
      var regionText = softwareAdvice(toolArgs) ? '' : toolName === 'generate_roadmap' ? ROADMAP_REGION_LIMIT : regionNotes(regionalInputs({...cleanDeep(toolArgs), sector: toolArgs.industry}));
      if (regionText === NO_REGION_SUFFIX) regionText = chosenRegionLine(toolArgs.geography) || regionText;
      return reply(200, {
        jsonrpc: "2.0",
        id: id,
        result: {
          content: [{ type: "text", text: jsonInert((typeof result === 'string' ? result : roadmapReading + readableAlpha(result) + readingGuide(toolName, readableAlpha(result), escapeDeep(toolArgs))) + regionText + (inputNotes.length ? '\n\nInput note: ' + inputNotes.join(' ') : '')) }],
          ...(typeof result === 'object' && result !== null ? { structuredContent: result } : {})
        }
      });
    }

    // Run 12 R12-12 a (A5-4 b): at most 100 characters of the method are echoed back.
    return rpcError(id, -32601, "Method not found: " + escapeText(String(method).slice(0, 100)));
  } catch (error) {
    console.error("mcp-sse error:", error && error.message);
    // Run 11 R11-A3-9 c: a fixed message; the caller's method name is never echoed back.
    return rpcError(id, -32603, "Internal error. Please try again.", 500);
  }
}

// Served at /mcp and at the older address /mcp-sse. Rate limit: 300 requests a minute per visitor, as on the other
// connectors, so one script cannot use up the account's shared monthly function invocations.
export const config = {
  path: ["/mcp", "/mcp-sse"],
  rateLimit: {
    windowSize: 60,
    windowLimit: 300,
    aggregateBy: ["ip", "domain"]
  }
};
