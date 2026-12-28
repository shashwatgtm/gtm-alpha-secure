// Plan item P3: one sourced peer net revenue retention line for epic_audit, printed after the scores. The line never
// changes the score or any other output. The rows come from the generated module written by scripts/build-peer-nrr.mjs
// from the private Helix data package; that module is not committed, so a checkout without it prints no line.
//
// Matching rule (fail closed). With rows R and the epic_audit input:
//   1. model  = input.business_model, only when it is exactly one of the listed business model labels. When the caller
//      did not send business_model, epic_audit passes the model read by sellerBilling (verticals.js) only from a seller
//      led charging statement (never the sector's usual model, never the buyer's words) and asks for the line to say the
//      model was read. When no single model is read and rows are loaded, PEER_MODEL_UNCLEAR is shown instead.
//   2. sector = input.industry written as a key (lower case, every run of other characters becomes "_", no "_" at either
//      end), for example "Vertical SaaS" gives "vertical_saas". No synonym, guess or sector inference is used.
//   3. Candidates are the rows with model in row.models and sector in row.markets.
//   4. A candidate without a group matches. A candidate grouped by "acv" matches when input.acv_usd is a finite number
//      with gte <= acv_usd and (no lt or acv_usd < lt). A candidate grouped by "arr" cannot be checked, because epic_audit
//      has no ARR input; a candidate grouped any other way cannot be checked either.
//   5. If any candidate cannot be checked, or the number of matching candidates is not exactly one, no line is printed.
// The matched row is shown as written: its cells, short population, group label, the source's cite, place and source
// year. Rows are never averaged, blended or relabelled.
import { BUSINESS_MODELS } from "./legacy-sector-notes.js";

let loaded = null;   // rows from the generated module, once read
let override;        // rows set by a test (undefined: none)

export function sectorKey(industry) {
  if (typeof industry !== "string") return "";
  return industry.normalize("NFKC").trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "_").replace(/^_+|_+$/g, "");
}

// Read the generated module once. A missing or broken module means no rows.
export async function loadPeerRows() {
  if (loaded) return loaded;
  try {
    const m = await import("./generated/peer-nrr-rows.js");
    loaded = Array.isArray(m.ROWS) ? m.ROWS : [];
  } catch {
    loaded = [];
  }
  return loaded;
}

export function currentPeerRows() {
  if (override !== undefined) return override;
  return loaded || [];
}

// For tests only: use these rows instead of the generated module (pass undefined to go back).
export function setPeerRowsForTest(rows) { override = rows; }

const inGroup = (g, x) => x >= g.gte && (g.lt === undefined || x < g.lt);

// Returns the single matching row, or null.
export function matchPeerRow(input, rows) {
  if (!Array.isArray(rows) || !rows.length || !input || typeof input !== "object") return null;
  const model = typeof input.business_model === "string" && BUSINESS_MODELS.indexOf(input.business_model) >= 0 ? input.business_model : null;
  const sector = sectorKey(input.industry);
  if (!model || !sector) return null;
  const acv = typeof input.acv_usd === "number" && Number.isFinite(input.acv_usd) ? input.acv_usd : null;
  const candidates = rows.filter(r => r && Array.isArray(r.models) && Array.isArray(r.markets) && r.models.includes(model) && r.markets.includes(sector));
  const hits = [];
  for (const r of candidates) {
    if (r.group === null || r.group === undefined) { hits.push(r); continue; }
    if (r.group.by !== "acv" || acv === null || typeof r.group.gte !== "number") return null;
    if (inGroup(r.group, acv)) hits.push(r);
  }
  return hits.length === 1 ? hits[0] : null;
}

// Shown in place of the line when epic_audit got no business_model, peer rows are loaded and the seller's own charging
// words give no clear model or more than one (review m1, fail closed).
export const PEER_MODEL_UNCLEAR = "peer range not shown: business model unclear";

// Returns the line text, or null when no single row matches.
// With { read: true } the line ends by saying the business model was read from the inputs.
export function peerNrrLine(input, rows = currentPeerRows(), opts = {}) {
  const r = matchPeerRow(input, rows);
  if (!r) return null;
  const peers = r.short_population + (r.group && r.group.label ? ", " + r.group.label : "");
  const line = `low ${r.cells.low}, medium ${r.cells.medium}, high ${r.cells.high} for ${peers}. Source: ${r.cite}, ${r.place}, ${r.source_year}. A published peer range shown beside the score; it does not change the score.${opts && opts.read ? " Business model read from your inputs." : ""}`;
  return /[\r\n]/.test(line) ? null : line;
}
