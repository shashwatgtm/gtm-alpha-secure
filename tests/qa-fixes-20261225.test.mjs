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
