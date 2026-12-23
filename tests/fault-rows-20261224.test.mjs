// GTM Alpha fault rows L01-002, L01-026 and L01-013 (24 Dec 2026). Standing cases: fixtures/fault-rows-20261224.json.
// Called as tests/security-cors.test.mjs calls the handler: JSON-RPC tools/call requests in Request objects.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import handler from '../netlify/functions/mcp-sse.js';
import {epicInputs} from '../netlify/lib/epic-inputs.js';

const {rows} = JSON.parse(readFileSync(new URL('./fixtures/fault-rows-20261224.json', import.meta.url)));
const variant = (row, id) => rows[row].variants.find(v => v.id === id);

async function call({tool, args}) {
  const r = await handler(new Request('https://example.invalid/mcp', {
    method: 'POST', headers: {'Content-Type': 'application/json', Accept: 'application/json, text/event-stream'},
    body: JSON.stringify({jsonrpc: '2.0', id: 1, method: 'tools/call', params: {name: tool, arguments: args}})
  }));
  assert.equal(r.status, 200);
  const {result} = await r.json();
  return {result, text: result.content.map(c => c.text).join('\n')};
}

// A typed field is never called missing and never asked for again.
function typedNotAsked(text, labels) {
  assert.doesNotMatch(text, /Which region applies|Add it to your description and rerun/);
  for (const line of text.split('\n')) {
    if (!/rerun when you have|once you have|not supplied|not stated|not provided/i.test(line)) continue;
    for (const label of labels) assert.doesNotMatch(line, label, line);
  }
}

async function plan(id, days) {
  const {result, text} = await call(variant('L01-002', id));
  assert.ok(!result.isError, text);
  assert.equal(result.structuredContent.timeframe, days + '-day');
  assert.equal(result.structuredContent.schedule.medium_term, 'Days ' + (2 * days / 3 + 1) + ' to ' + days);
  typedNotAsked(text, [/timeframe|horizon/i]);
}
// Open: tests/roadmap-horizon.test.mjs on the base requires a 120 day timeframe to be refused, and no test that passes on
// the base may fail on this branch. These two variants stay as todo until the owner decides which rule stands.
const horizonConflict = 'open: conflicts with tests/roadmap-horizon.test.mjs, which requires 120-day to be refused';
test('L01-002 F1a generate_roadmap 120-day gives a 120 day plan', {todo: horizonConflict}, () => plan('F1a', 120));
test('L01-002 F1b generate_roadmap 180-day gives a 180 day plan', {todo: horizonConflict}, () => plan('F1b', 180));

test('L01-002 F1d gtm_consultation names Latin America as outside scope, not missing', async () => {
  const {result, text} = await call(variant('L01-002', 'F1d'));
  assert.ok(!result.isError, text);
  assert.match(text, /Latin America is outside the regions Helix serves/);
  typedNotAsked(text, [/region|geograph/i, /deal source/i, /deal cycle/i, /ACV/]);
});

test('L01-002 F1e gtm_consultation reads Africa as Middle East and Africa with the served African markets', async () => {
  const {result, text} = await call(variant('L01-002', 'F1e'));
  assert.ok(!result.isError, text);
  assert.match(text, /Africa is read as Middle East and Africa/);
  assert.match(text, /In Africa, Helix serves North Africa, Nigeria and Kenya/);
  assert.ok(result.structuredContent.epic_detail.adjustments_applied.some(a => /Middle East and Africa/.test(a.rule)));
  typedNotAsked(text, [/region|geograph/i, /deal source/i]);
});

// Open: tests/gtmc-near-values-20261112.test.mjs on the base requires deal_source "events" to be refused, and
// tests/redteam-labels-choices-20261216.test.mjs requires "trade fairs" to be refused. Kept as todo for the owner.
const sourceConflict = 'open: conflicts with tests/gtmc-near-values-20261112.test.mjs, which requires deal_source "events" to be refused';
for (const [id, typed] of [['F1f', 'events'], ['F1g', 'trade shows']]) {
  test(`L01-002 ${id} epic_audit uses ${typed} as the deal source`, {todo: sourceConflict}, async () => {
    const {result, text} = await call(variant('L01-002', id));
    assert.ok(!result.isError, text);
    assert.match(text, new RegExp('deal source[^\\n]*' + typed, 'i'));
    assert.ok(!result.structuredContent.skipped_adjustments.includes('deal source'));
    typedNotAsked(text, [/deal source/i, /region|geograph/i]);
  });
}

const FORBIDDEN = [/unstated day cycle/i, /the unstated value/i, /the reported decision reason/i,
  /\*\*Business model:\*\* Business model:/, /\bundefined\b/, /(?::|\bis|\bof|=)\s*(?:null|NaN)\b/, /\[object Object\]/];
const MISSING_MODEL = new Set(['M-consult-00', 'M-roadmap-01', 'M-roadmap-03', 'M-roadmap-05']);
for (const v of rows['L01-026'].variants) {
  test(`L01-026 ${v.id} ${v.tool} prints no stand-in labels`, async () => {
    const {result, text} = await call(v);
    assert.ok(!result.isError, text);
    for (const bad of FORBIDDEN) assert.doesNotMatch(text, bad);
    if (MISSING_MODEL.has(v.id)) {
      assert.equal(text.match(/business model/gi)?.length, 1, 'Say a missing business model once');
      assert.match(text, /Business model: not stated\. Tell us how you charge/);
    }
    if (v.id === 'M-consult-01') {
      assert.ok(result.structuredContent.epic_detail.adjustments_applied.some(a => a.rule === 'Deal cycle above 90 days'));
      assert.match(text, /^CRO: .*deal cycle of 200 days/m);
      typedNotAsked(text, [/deal cycle/i]);
    }
  });
}

// L01-013 guard: no reader takes a euro amount as US dollars (no code change was needed).
for (const amount of rows['L01-013'].amounts) {
  test(`L01-013 ${amount} is never read as US dollars`, async () => {
    const {text} = await call({tool: 'gtm_consultation', args: {gtm_challenge: 'pipeline is thin', geography: 'india', acv_usd: amount}});
    assert.doesNotMatch(text, /USD \d/);
    assert.match(text, /acv_usd was left out/);
    const read = epicInputs({challenge: `Our ACV is ${amount} and pipeline is thin`});
    assert.equal(read.args.acv_usd, undefined);
    assert.match(read.issues.join(' '), /no exchange rate is assumed/);
  });
}
