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

  const accepted = {
    timeframe: [['', undefined], ['   ', undefined], [null, undefined], [30, '30-day'],
      ['60 days', '60-day'], ['60', '60-day'], ['60_day', '60-day']],
    business_model: [['', undefined], ['   ', undefined], [null, undefined], ['saas!', 'saas'],
      ['subscription', 'saas'], ['agency', 'services'], ['hardware/software', 'hardware_software']]
  };
  for (const [value, choice] of accepted[key] ?? []) {
    test(`roadmap reads ${key} ${JSON.stringify(value)} as ${choice ?? 'omitted'}`, async () => {
      const expected = await call(name, { ...base, [key]: choice });
      const result = await call(name, { ...base, [key]: value });
      assert.ok(result.structuredContent);
      if (key === 'timeframe' && choice) {
        assert.deepEqual(result.structuredContent, expected.structuredContent);
        assert.equal(answerText(result), `Read "${value}" as ${choice}.\n\n` + answerText(expected));
      } else {
        assert.deepEqual(result, expected);
      }
    });
  }

  const extra = {
    primary_focus: ['', '   ', null, 30, choices[0] + '!', 'P.L.G.', 'product/led', 'Z'],
    timeframe: [choices[0] + '!'],
    business_model: [30, 'sa as']
  };
  const invalid = [
    'unlisted', '  UnLiStEd  ', 0, false, [], [choices[0]], choices.slice(0, 2), {}, ...extra[key]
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
