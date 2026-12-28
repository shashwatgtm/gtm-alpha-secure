import assert from 'node:assert/strict';
import test from 'node:test';
import { answerText, call, rpc } from './helpers/field-evals.mjs';

const name = 'generate_roadmap';
const { tools } = await rpc('tools/list');
const { properties } = tools.find(tool => tool.name === name).inputSchema;
const base = { primary_focus: 'E', timeframe: '60-day', business_model: 'services' };

for (const [key, { enum: choices }] of Object.entries(properties)) {
  if (!choices) continue;
  for (const choice of choices) {
    test(`roadmap accepts ${key} ${choice} and preserves case and spacing behavior`, async () => {
      const args = { ...base, [key]: choice };
      const exact = await call(name, args);
      assert.ok(exact.structuredContent);
      assert.ok(!exact.isError);
      assert.equal(exact.structuredContent.timeframe, args.timeframe);
      assert.doesNotMatch(exact.structuredContent.business_model, /not stated/);
      assert.doesNotMatch(answerText(exact), /business_model was left out|^Read /);
      const changedCase = key === 'primary_focus' ? choice.toLowerCase() : choice.toUpperCase();
      for (const value of [changedCase, ' ' + choice, choice + ' ', '  ' + changedCase + '  ']) {
        const result = await call(name, { ...args, [key]: value });
        assert.deepEqual(result.structuredContent, exact.structuredContent);
        if (key === 'business_model') assert.deepEqual(result, exact);
        else assert.ok(answerText(result).endsWith(answerText(exact)));
      }
    });
  }

  const extra = {
    primary_focus: ['P.L.G.', 'product/led', 'Z'],
    timeframe: ['60 days', '60', '60_day'],
    business_model: ['subscription', 'agency', 'hardware/software', 'sa as']
  };
  const invalid = [
    'unlisted', '  UnLiStEd  ', '', '   ', null, 0, 30, false, [], [choices[0]], choices.slice(0, 2), {},
    choices[0] + '!', ...(extra[key] || [])
  ];
  for (const value of invalid) {
    test(`roadmap refuses ${key} ${JSON.stringify(value)} and lists the choices`, async () => {
      const result = await call(name, { ...base, [key]: value });
      assert.equal(result.isError, true);
      assert.equal(result.structuredContent, undefined);
      const text = answerText(result);
      assert.ok(text.includes(key));
      for (const choice of choices) assert.ok(text.includes(choice), choice);
      assert.doesNotMatch(text, /## Schedule|was left out/);
    });
  }
}

test('roadmap keeps defaults when optional choices are absent', async () => {
  const args = { primary_focus: 'E' };
  const result = await call(name, args);
  assert.match(result.structuredContent.timeframe, /^90-day \(default, not supplied/);
  assert.match(result.structuredContent.business_model, /Business model: not stated/);
  assert.deepEqual(await call(name, JSON.stringify(args)), result);
});

test('roadmap also refuses invalid choices in encoded arguments with a valid horizon', async () => {
  const result = await call(name, JSON.stringify({ primary_focus: 'PLG', horizon_days: 60, business_model: 'other' }));
  assert.equal(result.isError, true);
  assert.match(answerText(result), /business_model/);
  assert.equal(result.structuredContent, undefined);
});
