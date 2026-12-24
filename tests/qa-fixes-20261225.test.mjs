// QA fixes of 25 Dec 2026 (plugin QA 24 Dec 2026, findings QA2 to QA24). One block per finding id.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import handler from '../netlify/functions/mcp-sse.js';
import {ROADMAP_STEPS} from '../netlify/lib/epic-advanced.js';

export async function call(tool, args) {
  const r = await handler(new Request('https://example.invalid/mcp', {
    method: 'POST', headers: {'Content-Type': 'application/json', Accept: 'application/json, text/event-stream'},
    body: JSON.stringify({jsonrpc: '2.0', id: 1, method: 'tools/call', params: {name: tool, arguments: args}})
  }));
  assert.equal(r.status, 200);
  const {result} = await r.json();
  return {result, text: result.content.map(c => c.text).join('\n')};
}
const planSteps = plan => [...plan.immediate, ...plan.short_term, ...plan.medium_term].map(t => t.replace(/ \(Example figure: replace with your own\)$/, ''));

// QA2: the roadmap steps fit the chosen timeframe.
test('QA2 a 30 day plan uses only the first month steps, split across the three phases', async () => {
  for (const focus of ['E', 'P', 'I', 'C']) {
    const {result} = await call('generate_roadmap', {primary_focus: focus, timeframe: '30-day', business_model: 'saas'});
    const plan = result.structuredContent.action_plan;
    assert.deepEqual(planSteps(plan), ROADMAP_STEPS[focus].days_30, focus);
    for (const phase of ['immediate', 'short_term', 'medium_term']) assert.ok(plan[phase].length >= 1, focus + ' ' + phase);
  }
  const {text} = await call('generate_roadmap', {primary_focus: 'E', timeframe: '30-day', business_model: 'saas'});
  assert.doesNotMatch(text, /Scale ABM approach|Launch partner enablement program/);
});
test('QA2 a 60 day plan uses the first and second month steps; a 90 day plan uses all three', async () => {
  for (const focus of ['E', 'P', 'I', 'C']) {
    const sixty = (await call('generate_roadmap', {primary_focus: focus, timeframe: '60-day', business_model: 'saas'})).result.structuredContent.action_plan;
    assert.deepEqual(planSteps(sixty), [...ROADMAP_STEPS[focus].days_30, ...ROADMAP_STEPS[focus].days_60], focus);
    const ninety = (await call('generate_roadmap', {primary_focus: focus, timeframe: '90-day', business_model: 'saas'})).result.structuredContent.action_plan;
    assert.deepEqual(planSteps(ninety), [...ROADMAP_STEPS[focus].days_30, ...ROADMAP_STEPS[focus].days_60, ...ROADMAP_STEPS[focus].first_quarter], focus);
  }
});
test('QA2 no phase is empty when a business model removes self serve steps', async () => {
  for (const model of ['connectivity', 'transactions', 'marketplace', 'investment', 'services']) for (const tf of ['30-day', '60-day', '90-day']) {
    const plan = (await call('generate_roadmap', {primary_focus: 'P', timeframe: tf, business_model: model})).result.structuredContent.action_plan;
    for (const phase of ['immediate', 'short_term', 'medium_term']) assert.ok(plan[phase].length >= 1, model + ' ' + tf + ' ' + phase);
  }
});

// QA4: with no company name the buying roles line never pastes the challenge.
test('QA4 the buying roles line names the company or "this purchase", never the challenge', async () => {
  const challenge = 'We are a Sao Paulo telecom software company selling network monitoring to mobile operators in Brazil and Argentina. Which motion should lead?';
  for (const [tool, key] of [['gtm_consultation', 'gtm_challenge'], ['epic_audit', 'challenge']]) {
    const {result, text} = await call(tool, {[key]: challenge, business_stage: 'series-a', industry: 'telecom'});
    const who = result.structuredContent.sector_notes.who_decides;
    assert.match(who, /ask the buyer who approves this purchase\./, tool);
    assert.doesNotMatch(text, /approves We are a|\?\./, tool);
    const named = (await call(tool, {[key]: challenge, business_stage: 'series-a', industry: 'telecom', company_name: 'network monitoring service'})).result.structuredContent.sector_notes.who_decides;
    assert.match(named, /approves network monitoring service\./, tool);
  }
});

// QA17: a value that only differs in case or spacing from a listed choice reads without a warning.
test('QA17 "United States" reads as a plain note; an alias keeps the full note with the choices', async () => {
  for (const [tool, key] of [['gtm_consultation', 'gtm_challenge'], ['epic_audit', 'challenge']]) {
    const {text} = await call(tool, {[key]: 'pipeline is thin', business_stage: 'series-a', geography: 'United States'});
    assert.match(text, /Geography read as United States/, tool);
    assert.doesNotMatch(text, /"United States" is not listed/, tool);
    const alias = (await call(tool, {[key]: 'pipeline is thin', business_stage: 'series-a', geography: 'us_eu'})).text;
    assert.match(alias, /"us_eu" is not listed for geography\. We read it as united_states \(United States and Canada\)\. Please choose geography from/, tool);
  }
});

// QA23: one stage list in both schemas and in the refusal, and every listed word is read by stageRow.
import {stageRow} from '../netlify/lib/epic-advanced.js';
test('QA23 the schema and the refusal give the same stage list, and each word in it is read', async () => {
  const r = await handler(new Request('https://example.invalid/mcp', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({jsonrpc: '2.0', id: 1, method: 'tools/list'})}));
  const {tools} = (await r.json()).result;
  const descs = tools.filter(t => t.inputSchema.properties.business_stage).map(t => t.inputSchema.properties.business_stage.description);
  assert.equal(descs.length, 2);
  assert.equal(descs[0], descs[1]);
  const [, list, reading] = descs[0].match(/^Stage: ([^(]+) \((.+)\)\. Format is text\./);
  const {text} = await call('epic_audit', {challenge: 'help us grow'});
  assert.ok(text.includes('one of ' + list + ' (' + reading + ').'), text);
  assert.doesNotMatch(text, /Series A to D\+/);
  for (const word of [...list.split(', '), 'growth', 'series-d', 'series-e', 'scale', 'public', 'MVP', 'pre-launch']) assert.ok(stageRow(word), word);
});

// QA24: gtm_consultation prints the scores in the consultation and the rubric section only; the full detail stays structured.
test('QA24 gtm_consultation leaves the scoring detail out of the readable answer and keeps it in structuredContent', async () => {
  const {result, text} = await call('gtm_consultation', {gtm_challenge: 'pipeline is thin', business_stage: 'series-a', industry: 'saas', acv_usd: 30000, deal_cycle_days: 60, nrr_percent: 105, tam_accounts: 3000, self_serve: false, deal_source: 'outbound', geography: 'india'});
  assert.doesNotMatch(text, /## Epic detail/);
  assert.equal(text.match(/\*\*Ecosystem led growth:\*\*|\*\*Ecosystem and ABM:\*\*/g)?.length ?? 0, 1);
  assert.ok(result.structuredContent.epic_detail.adjustments_applied.length > 1);
});

// QA3 (owner decision, 25 Dec 2026): Canada is read as the one region "United States and Canada"; a US note is marked US only
// and is never presented as a Canadian rule.
import {readGeo, scoreEpic, SERVED_REGIONS} from '../netlify/lib/epic-advanced.js';
import {regionNotes, US_ONLY_LINE} from '../netlify/lib/region-reader.js';
test('QA3 Canada scores as the United States and Canada region, with the same adjustment as the United States', () => {
  for (const g of ['Canada', 'canada', 'Toronto', 'United States', 'North America', 'united_states']) assert.equal(readGeo(g), 'united_states', g);
  const ca = scoreEpic({business_stage: 'Series A', geography: 'Canada'}), us = scoreEpic({business_stage: 'Series A', geography: 'United States'});
  assert.deepEqual(ca.scores, us.scores);
  assert.deepEqual(ca.scores, {E: 5, P: 5, I: 7, C: 4});
  assert.ok(ca.adjustments_applied.some(a => a.rule === 'United States and Canada'));
  assert.doesNotMatch(ca.notes.join(' '), /outside the regions/);
  assert.match(SERVED_REGIONS, /United States and Canada/);
  assert.equal(readGeo('Mexico'), 'other');
});
test('QA3 the schema names the region "United States and Canada" and says its country notes are US only', async () => {
  const r = await handler(new Request('https://example.invalid/mcp', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({jsonrpc: '2.0', id: 1, method: 'tools/list'})}));
  for (const t of (await r.json()).result.tools.filter(t => t.inputSchema.properties.geography)) {
    const d = t.inputSchema.properties.geography.description;
    assert.match(d, /united_states \(the United States and Canada region; North America and Canada are read as this region; its country notes are US only\)/, t.name);
    assert.doesNotMatch(d, /US only; North America is read as the US/, t.name);
  }
});
test('QA3 the answer names Canada inside the region, gives it no US rule, and marks US notes US only', async () => {
  const {text} = await call('epic_audit', {challenge: 'We sell payroll software in Canada and the United States.', business_stage: 'series-a', industry: 'saas', geography: 'Canada'});
  assert.match(text, /Canada is in the United States and Canada region\. Helix has no sourced Canada notes yet/);
  assert.doesNotMatch(text, /Canada is outside the regions/);
  assert.ok(text.includes('### United States\n' + US_ONLY_LINE), 'US notes are marked US only');
  const canada = text.slice(text.indexOf('### Canada'));
  assert.doesNotMatch(canada.slice(0, canada.indexOf('Next action')), /FTC|United States:|state law|federal/i, 'no US rule under Canada');
  assert.match(text, /We read it as united_states \(United States and Canada\)/);
  const only = regionNotes({challenge: 'We sell payroll software in Canada.'});
  assert.match(only, /### Canada\nCanada is in the United States and Canada region/);
  assert.doesNotMatch(only, /### United States|FTC/);
});

// generate_roadmap primary_focus aliases (25 Dec 2026): listed in the schema, stated in the answer, anything else refused.
const FOCUS_ALIASES = {
  E: ['ecosystem', 'Ecosystem and ABM', 'ecosystem led', 'Ecosystem Led Growth', 'ABM', 'partner led'],
  P: ['product led', 'Product-Led Growth', 'PLG'],
  I: ['Inbound and Outbound', 'inbound outbound', 'inbound', 'outbound'],
  C: ['community', 'Community-Led', 'community led growth']
};
const MOTION_NAMES = {E: 'Ecosystem and ABM', P: 'Product-Led Growth', I: 'Inbound and Outbound', C: 'Community-Led'};
for (const [letter, aliases] of Object.entries(FOCUS_ALIASES)) for (const alias of aliases) {
  test(`primary_focus alias "${alias}" is read as ${letter} and the answer says so`, async () => {
    const a = await call('generate_roadmap', {primary_focus: alias, timeframe: '30-day', business_model: 'saas'});
    const b = await call('generate_roadmap', {primary_focus: letter, timeframe: '30-day', business_model: 'saas'});
    assert.ok(!a.result.isError, a.text);
    assert.deepEqual(a.result.structuredContent, b.result.structuredContent);
    assert.ok(a.text.startsWith(`Read ${alias} as ${letter}, ${MOTION_NAMES[letter]}.\n\n`), a.text.slice(0, 120));
    assert.doesNotMatch(b.text, /^Read /);
  });
}
test('primary_focus: every alias the server reads is listed in the field description', async () => {
  const r = await handler(new Request('https://example.invalid/mcp', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({jsonrpc: '2.0', id: 1, method: 'tools/list'})}));
  const d = (await r.json()).result.tools.find(t => t.name === 'generate_roadmap').inputSchema.properties.primary_focus.description;
  for (const alias of Object.values(FOCUS_ALIASES).flat()) assert.ok(d.toLowerCase().includes(alias.toLowerCase().replace(/-/g, ' ')), alias);
  assert.match(d, /Any other value is refused/);
});
test('primary_focus: a value outside E, P, I, C and the aliases is refused, naming the allowed values', async () => {
  for (const bad of ['Establish', 'Position', 'Convert', 'Z', 'sales led']) {
    const {result, text} = await call('generate_roadmap', {primary_focus: bad, timeframe: '30-day'});
    assert.equal(result.isError, true, bad);
    assert.match(text, /primary_focus must be E \(Ecosystem and ABM\), P \(Product-Led Growth\), I \(Inbound and Outbound\) or C \(Community-Led\), or one of these aliases: ecosystem, .*plg.*community led growth/, bad);
  }
});

// QA14: no empty headings.
const FULL = {business_stage: 'series-b', industry: 'saas', acv_usd: 30000, deal_cycle_days: 60, nrr_percent: 105, tam_accounts: 3000, self_serve: false, deal_source: 'outbound', geography: 'united_kingdom'};
test('QA14 an empty warnings, notes or skipped list prints no heading', async () => {
  const {result, text} = await call('epic_audit', {challenge: 'We sell billing software to retailers.', ...FULL});
  assert.equal(result.structuredContent.warnings.length, 0);
  assert.equal(result.structuredContent.skipped_adjustments.length, 0);
  assert.doesNotMatch(text, /## (Warnings|Skipped adjustments|Limits and assumptions)\n\n\s*\n/);
  assert.doesNotMatch(text, /## (Warnings|Skipped adjustments)\b/);
});

// QA15: one name per motion in an answer.
test('QA15 the score labels use the motion names of the tools', async () => {
  for (const [tool, key] of [['gtm_consultation', 'gtm_challenge'], ['epic_audit', 'challenge']]) {
    const {text} = await call(tool, {[key]: 'We sell billing software to retailers.', ...FULL});
    assert.doesNotMatch(text, /Ecosystem led growth|Product led growth|Community led growth|Inbound and outbound:/, tool);
    for (const name of Object.values(MOTION_NAMES)) assert.ok(text.includes('**' + name + ':** '), tool + ' ' + name);
  }
});

// QA16: the roadmap region line is written for the reader.
test('QA16 the roadmap region line is plain and points to the EPIC scores', async () => {
  const {text} = await call('generate_roadmap', {primary_focus: 'C', timeframe: '60-day', business_model: 'saas'});
  assert.ok(text.endsWith('\n\nRegion notes: this roadmap does not use your country. For country checks, run the EPIC scores (epic_audit or gtm_consultation) with your selling countries.'), text.slice(-200));
  assert.doesNotMatch(text, /enum|reviewed enum inputs|Keep geography out/);
});

// QA18: a supplied geography is never asked for again.
test('QA18 with a geography given, the answer names it and never asks which region applies', async () => {
  for (const [geography, line] of [['global', /Region context: several regions, from your geography input\./], ['united_states', /Region context: United States and Canada, from your geography input\./], ['india', /Region context: India, from your geography input\./], ['other', /Region context: the market you chose is outside the regions Helix serves/]]) {
    for (const [tool, key] of [['gtm_consultation', 'gtm_challenge'], ['epic_audit', 'challenge']]) {
      const {text} = await call(tool, {[key]: 'help us choose a motion', business_stage: 'seed', geography});
      assert.doesNotMatch(text, /Which region applies/, tool + ' ' + geography);
      // A served region with sourced notes gets its notes section; otherwise the region line replaces the question.
      assert.ok(line.test(text) || /\n### (India|United States)\n/.test(text), tool + ' ' + geography);
    }
  }
  const none = (await call('gtm_consultation', {gtm_challenge: 'help us choose a motion', business_stage: 'seed'})).text;
  assert.match(none, /Which region applies/);
});

// QA19: the hiring sentence only when the challenge is about hiring or sales capacity.
test('QA19 the hiring sentence appears only when the challenge mentions hiring or sales capacity', async () => {
  const hire = /does not establish that hiring another sales team will pay back/;
  for (const c of ['Organic traffic dropped after AI search answers started.', 'Our IT services pipeline is thin in the Gulf.']) {
    assert.doesNotMatch((await call('gtm_consultation', {gtm_challenge: c, ...FULL})).text, hire, c);
  }
  for (const c of ['Should we hire two more SDRs?', 'Our sales team cannot keep up with demos.', 'Choose an acquisition test before hiring.']) {
    assert.match((await call('gtm_consultation', {gtm_challenge: c, ...FULL})).text, hire, c);
  }
});

// QA20: the industry cap never contradicts a self serve tier the user named.
test('QA20 the industry cap names the rubric rule and keeps the same score', () => {
  const yes = scoreEpic({business_stage: 'Series A', industry: 'logistics tech', self_serve: true, acv_usd: 3000});
  const cap = yes.adjustments_applied.find(a => a.rule.startsWith('Industry cap:'));
  assert.equal(cap.rule, 'Industry cap: the rubric caps P at 4 for logistics tech, even with a self serve tier');
  assert.equal(yes.scores.P, 4);
  assert.doesNotMatch(JSON.stringify(yes), /structurally unlikely/);
  const no = scoreEpic({business_stage: 'Series A', industry: 'manufacturing', acv_usd: 3000});
  assert.ok(no.adjustments_applied.some(a => a.rule === 'Industry cap: the rubric caps P at 4 for manufacturing, where self serve buying is uncommon'));
});

// QA21: PRIVACY.md says what the code keeps (the day only), as the live privacy page does.
import {readFileSync} from 'node:fs';
test('QA21 PRIVACY.md describes a usage record as day only, matching privacy.html and usage-count.js', () => {
  const md = readFileSync(new URL('../PRIVACY.md', import.meta.url), 'utf8');
  assert.match(md, /Each record holds only the day of the call \(records made before 13 November 2026 also hold the time\)/);
  assert.doesNotMatch(md, /Each record holds only the date and time/);
  assert.match(readFileSync(new URL('../privacy.html', import.meta.url), 'utf8'), /The day of the call \(records made before 13 November 2026 also hold the time\)/);
  assert.match(readFileSync(new URL('../netlify/lib/usage-count.js', import.meta.url), 'utf8'), /const day = new Date\(\)\.toISOString\(\)\.slice\(0, 10\);/);
});

// QA review m1 (25 Dec 2026): Canadian provinces, major cities and the word "Canadian" are read as the United States and
// Canada region, like Canada and Toronto. A US note is still never shown as a Canadian rule.
const CANADA_WORDS = ['Ontario', 'Quebec', 'British Columbia', 'Alberta', 'Toronto', 'Vancouver', 'Montreal', 'Calgary', 'Canadian'];
for (const place of CANADA_WORDS) {
  test(`QA m1 "${place}" is read as the United States and Canada region, with the Canada section and no US rule`, async () => {
    assert.equal(readGeo(place), 'united_states', place);
    const us = scoreEpic({business_stage: 'Series A', geography: 'United States'});
    assert.deepEqual(scoreEpic({business_stage: 'Series A', geography: place}).scores, us.scores, place);
    const challenge = place === 'Canadian' ? 'We sell payroll software to Canadian banks.' : `We sell payroll software to employers in ${place}.`;
    const notes = regionNotes({challenge});
    assert.equal(notes.split('### Canada\nCanada is in the United States and Canada region').length, 2, place);
    assert.doesNotMatch(notes, /### United States|FTC|Which region applies|outside the regions/, place);
    const {text} = await call('epic_audit', {challenge, business_stage: 'series-a', industry: 'saas'});
    assert.doesNotMatch(text, /Which region applies/, place);
    assert.match(text, /Canada is in the United States and Canada region/, place);
  });
}
test('QA m1 "Ontario and Texas" gives the United States section and the Canada section, each exactly once', async () => {
  const {text} = await call('epic_audit', {challenge: 'We sell payroll software to employers in Ontario and Texas.', business_stage: 'series-a', industry: 'saas'});
  const count = s => text.split(s).length - 1;
  assert.equal(count('### United States · Texas\n' + US_ONLY_LINE), 1);
  assert.equal(count('### Canada\n'), 1);
  assert.equal(count('Canada is in the United States and Canada region'), 1);
  assert.equal(count('## Region and industry context'), 1);
  const canada = text.slice(text.indexOf('### Canada'));
  assert.doesNotMatch(canada.slice(0, canada.indexOf('Next action')), /FTC|United States:|state law|federal/i, 'no US rule under Canada');
  assert.equal(readGeo('Ontario and Texas'), 'united_states');
  // Mexico stays outside the served regions.
  assert.equal(readGeo('Mexico'), 'other');
});
