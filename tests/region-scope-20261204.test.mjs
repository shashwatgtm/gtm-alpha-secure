// Owner decision 2a (4 Dec 2026): one region scope and separate Pre-Series A for every Helix tool.
// Africa = North Africa, Nigeria and Kenya (read with the Middle East); US = North America = US only; UK = United Kingdom;
// Europe = Western Europe only (never the EU as a whole); Asia = Southeast Asia; Pre-Series A is not Series A.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readGeo, stageRow, scoreEpic, GEO_RULES } from "../netlify/lib/epic-advanced.js";
import { epicInputs } from "../netlify/lib/epic-inputs.js";

const rules = (r) => r.adjustments_applied.map((a) => a.rule);

test("UK and United Kingdom are one region and both get the UK adjustment", () => {
  for (const g of ["UK", "uk", "United Kingdom", "united_kingdom", "U.K.", "England", "UK & Ireland"]) {
    assert.equal(readGeo(g), "united_kingdom", g);
    const r = scoreEpic({ business_stage: "Series A", geography: g });
    assert.ok(rules(r).includes("United Kingdom"), g);
    assert.equal(r.scores.I, 7, g);
    assert.ok(!r.skipped_adjustments.includes("geography"), g);
  }
});

// QA3 (owner decision of 25 Dec 2026): Canada joins the United States in one region, "United States and Canada". Before
// that decision this test listed Canada with Mexico as outside; Mexico, Latin America and Brazil are still outside.
test("US, United States, North America and Canada are the United States and Canada region; Mexico is outside the served regions", () => {
  for (const g of ["US", "USA", "United States", "North America", "united_states", "Canada"]) assert.equal(readGeo(g), "united_states", g);
  for (const g of ["Mexico", "Latin America", "Brazil"]) {
    assert.equal(readGeo(g), "other", g);
    const r = scoreEpic({ business_stage: "Series A", geography: g });
    assert.deepEqual(r.scores, { E: 5, P: 5, I: 6, C: 4 }, g);
    assert.match(r.notes.join(" "), /outside the regions Helix serves/, g);
    assert.ok(!r.skipped_adjustments.includes("geography"), "a named market is not a missing input: " + g);
  }
});

test("Europe means Western Europe; Eastern Europe is outside; the EU is never named as a region", () => {
  for (const g of ["Europe", "EU", "Western Europe", "Germany", "Norway", "Nordics"]) assert.equal(readGeo(g), "western_europe", g);
  // The current 14 country list excludes Ireland and includes Norway.
  assert.equal(readGeo("Ireland"), "other");
  assert.equal(readGeo("Eastern Europe"), "other");
  assert.ok(rules(scoreEpic({ business_stage: "Series B", geography: "EU" })).includes("Western Europe"));
  for (const r of Object.values(GEO_RULES)) assert.doesNotMatch(r.rule, /\bEU\b|APAC/, r.rule);
});

test("North Africa, Nigeria and Kenya get the Middle East and Africa region; South Africa does not", () => {
  for (const g of ["Nigeria", "Kenya", "Egypt", "Morocco", "North Africa", "Middle East", "GCC", "UAE", "middle_east", "Middle East and Africa"]) {
    assert.equal(readGeo(g), "middle_east_africa", g);
  }
  assert.equal(readGeo("South Africa"), "other");
  const r = scoreEpic({ business_stage: "Seed", geography: "Kenya" });
  assert.ok(rules(r).some((x) => /^Middle East and Africa/.test(x)));
  assert.equal(r.scores.E, 5);
});

test("Southeast Asia is the Asia region: APAC and Asia read as Southeast Asia; Australia and Japan are outside", () => {
  for (const g of ["Southeast Asia", "SEA", "APAC", "apac", "Asia", "Singapore", "Indonesia"]) assert.equal(readGeo(g), "southeast_asia", g);
  for (const g of ["Australia", "Japan", "China"]) assert.equal(readGeo(g), "other", g);
  assert.equal(readGeo("South Asia"), null, "South Asia is not guessed as Southeast Asia");
  assert.ok(rules(scoreEpic({ business_stage: "Series A", geography: "APAC" })).includes("Southeast Asia"));
});

test("codes sent before 4 Dec 2026 still score the same", () => {
  const before = { us_eu: { I: 1 }, middle_east: { E: 2 }, apac: { E: 1 }, india: { E: 1, C: 1 } };
  for (const [code, change] of Object.entries(before)) {
    const r = scoreEpic({ business_stage: "Series B", geography: code });
    const geo = r.adjustments_applied[1];
    assert.deepEqual(geo.change, change, code);
  }
});

test("Pre-Series A is its own stage, never Series A", () => {
  for (const s of ["Pre-Series A", "pre-series-a", "pre series a", "pre_series_a", "Pre-A"]) assert.equal(stageRow(s), "pre_series_a", s);
  for (const s of ["Series A", "series-a", "Early Traction"]) assert.equal(stageRow(s), "series_a", s);
  const pre = scoreEpic({ business_stage: "Pre-Series A" });
  const a = scoreEpic({ business_stage: "Series A" });
  assert.match(pre.stage_used, /^Pre-Series A/);
  assert.equal(a.stage_used, "Series A");
  assert.notDeepEqual(pre.scores, a.scores);
  assert.match(pre.notes.join(" "), /Pre-Series A is scored as its own stage, not as Series A/);
  assert.equal(epicInputs({ challenge: "We are a Pre-Series A fintech selling to banks in Kenya." }).args.business_stage, "pre series a");
});

test("the challenge reader follows the same scope", () => {
  const geo = (c) => epicInputs({ challenge: c }).args.geography;
  assert.equal(geo("We sell to lenders in Nigeria and Kenya."), "middle_east_africa");
  assert.equal(geo("We sell across the US and Canada."), "united_states");
  assert.equal(geo("We sell software in the US and UK."), "us_uk_western_europe");
  assert.equal(geo("Our buyers are in Eastern Europe."), "other");
  assert.equal(geo("We serve customers in Australia."), "other");
  assert.equal(geo("Selling in India and Southeast Asia."), "global");
});

test("the P cap names healthcare only as a cap: the form no longer offers Healthcare as an industry", () => {
  const form = readFileSync(new URL("../consultation.html", import.meta.url), "utf8");
  assert.doesNotMatch(form, /<option value="Healthcare">/);
  assert.doesNotMatch(form, /value="us_eu"|value="apac"|value="middle_east"/);
  assert.match(form, /value="middle_east_africa"/);
});

test("the scorer and challenge reader agree on mixed markets and country boundaries", () => {
  for (const [expected,markets] of [
    ["india", ["India and Australia"]],
    // QA3: Canada is now a served region, so Canada and India are two served regions (global), as India and Southeast Asia are.
    ["global", ["Canada and India"]],
    ["other", ["Vietnam", "Thailand", "Ireland", "Denmark", "Iceland", "Central Europe", "Israel", "South Africa"]],
    ["western_europe", ["Greece", "Finland", "Nordics", "Sweden and Denmark"]],
    ["middle_east_africa", ["Africa", "North Africa", "Tunisia", "Algeria", "West Africa", "East Africa"]],
    ["united_states", ["U.S.", "United States"]],
    ["united_kingdom", ["Northern Ireland", "UK and Ireland"]]
  ]) {
    for (const place of markets) {
      assert.equal(readGeo(place), expected, place);
      assert.equal(epicInputs({challenge: "We sell in " + place + "."}).args.geography, expected, place);
    }
  }
});

test("the seller does not inherit the buyer's funding stage", () => {
  for (const challenge of ["We sell to Series B companies.", "Our customers are Series B companies.", "We sell software to Series B companies."]) {
    assert.equal(epicInputs({challenge}).args.business_stage, undefined, challenge);
  }
  assert.equal(epicInputs({challenge:"We are a Series A firm selling to Series B companies."}).args.business_stage, "series a");
});

test("a dollar sign does not override an explicit currency", () => {
  for (const currency of ["AUD", "CAD", "SGD", "NZD", "HKD"]) {
    const r = epicInputs({challenge:"ACV $50,000 " + currency});
    assert.equal(r.args.acv_usd, undefined);
    assert.equal(r.issues.length, 1);
  }
  assert.equal(epicInputs({challenge:"ACV $50,000 USD."}).args.acv_usd, 50000);
});

test("market value needs explicit account units", () => {
  for (const challenge of ["TAM is 500 million", "TAM: 500m", "TAM is 500 million dollars."]) {
    assert.equal(epicInputs({challenge}).args.tam_accounts, undefined);
  }
  assert.equal(epicInputs({challenge:"TAM is 2 million accounts."}).args.tam_accounts, 2000000);
  assert.equal(epicInputs({challenge:"Account count is 500."}).args.tam_accounts, 500);
});

test("a distant planned market never becomes an observed market", () => {
  const future = "We plan to introduce our new software to a completely different set of buyers in India.";
  assert.equal(epicInputs({challenge:future}).args.geography, undefined);
  assert.equal(epicInputs({challenge:future+" We sell today in Singapore."}).args.geography, "southeast_asia");
  assert.equal(epicInputs({challenge:"We serve India and plan to expand in Australia."}).args.geography, "india");
});

test("the live form and both scoring tools describe the same markets and separate Pre Series A", async () => {
  const { rpc } = await import("./helpers/field-evals.mjs");
  const markets = ["india", "southeast_asia", "middle_east_africa", "united_kingdom", "united_states", "western_europe", "global", "other"];
  const form = readFileSync(new URL("../consultation.html", import.meta.url), "utf8");
  const select = form.match(/<select id="geography"[^>]*>([\s\S]*?)<\/select>/)[1];
  assert.deepEqual([...select.matchAll(/<option value="([^"]+)"/g)].map(m => m[1]), markets);
  const { tools } = await rpc("tools/list");
  for (const name of ["gtm_consultation", "epic_audit"]) {
    const fields = tools.find(t => t.name === name).inputSchema.properties;
    assert.deepEqual(fields.geography.enum, markets);
    assert.match(fields.business_stage.description, /Pre-Series A is its own stage/);
  }
});

test("the market choice preserves old codes and refuses partial matches", async () => {
  const { call } = await import("./helpers/field-evals.mjs");
  const audit = geography => call("epic_audit", { challenge: "Review current sales.", business_stage: "Pre Series A", geography });
  for (const [input, market] of [
    ["us_eu", "united_states"], ["middle_east", "middle_east_africa"], ["apac", "southeast_asia"],
    ["U.K.", "united_kingdom"], ["Northern Ireland", "united_kingdom"], ["Ireland", "other"],
    ["Greece", "western_europe"], ["Thailand", "other"], ["Tunisia", "middle_east_africa"]
  ]) {
    const result = await audit(input);
    assert.ok(result.structuredContent, input);
    assert.deepEqual(result.structuredContent, (await audit(market)).structuredContent, input);
  }
  assert.equal((await audit("maybe India next year")).isError, true);
});
