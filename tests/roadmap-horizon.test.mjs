import assert from 'node:assert/strict';
import test from 'node:test';
import handler from '../netlify/functions/mcp-sse.js';

async function roadmap(args) {
  const response = await handler(new Request('https://local.invalid/mcp', {
    method: 'POST', headers: {'content-type': 'application/json'},
    body: JSON.stringify({jsonrpc: '2.0', id: 1, method: 'tools/call',
      params: {name: 'generate_roadmap', arguments: args}})
  }));
  return (await response.json()).result;
}

for (const choice of ['30-day', '60-day', '90-day']) {
  test(choice + ' is silent when exact and explains only changes in case or surrounding spaces', async () => {
    const exact = await roadmap({primary_focus: 'E', timeframe: choice});
    assert.equal(exact.structuredContent.timeframe, choice);
    assert.doesNotMatch(exact.content[0].text, /^Read /);
    for (const timeframe of [choice + ' ', choice.toUpperCase(), ' ' + choice.toUpperCase() + ' ']) {
      const result = await roadmap({primary_focus: 'E', timeframe});
      assert.equal(result.content[0].text, `Read "${timeframe.trim()}" as ${choice}.\n\n` + exact.content[0].text);
      assert.deepEqual(result.structuredContent, exact.structuredContent);
    }
  });
}

test('roadmap reads familiar timeframes, omits blanks and refuses invalid values', async () => {
  for (const timeframe of ['30 days', '90 days', '3 months', 'quarter', '90 day', '90_day', '90d', '90', 90]) {
    const choice = timeframe === '30 days' ? '30-day' : '90-day';
    const exact = await roadmap({primary_focus: 'I', timeframe: choice});
    const result = await roadmap({primary_focus: 'I', timeframe});
    assert.equal(result.structuredContent.timeframe, choice);
    assert.deepEqual(result.structuredContent, exact.structuredContent);
    assert.equal(result.content[0].text, `Read "${timeframe}" as ${choice}.\n\n` + exact.content[0].text);
  }
  const omitted = await roadmap({primary_focus: 'I'});
  for (const timeframe of ['', '  ', null]) {
    assert.deepEqual(await roadmap({primary_focus: 'I', timeframe}), omitted);
  }
  for (const timeframe of ['120-day', -30, false, ['60-day'], {}]) {
    const result = await roadmap({primary_focus: 'I', timeframe});
    assert.equal(result.isError, true);
    assert.equal(result.content[0].text, 'timeframe must be one of: 30-day, 60-day, 90-day.');
    assert.equal(result.structuredContent, undefined);
  }
});

test('focus letters with spaces or changed case use the quoted lowercase letter', async () => {
  const exact = await roadmap({primary_focus: 'E', timeframe: '90-day'});
  for (const primary_focus of ['E ', 'e', ' e ']) {
    const result = await roadmap({primary_focus, timeframe: '90-day'});
    assert.equal(result.content[0].text, 'Read "e" as E, Ecosystem and ABM.\n\n' + exact.content[0].text);
    assert.deepEqual(result.structuredContent, exact.structuredContent);
  }
  const both = await roadmap({primary_focus: 'e', timeframe: '90-DAY'});
  assert.equal(both.content[0].text, 'Read "90-DAY" as 90-day.\n\nRead "e" as E, Ecosystem and ABM.\n\n' + exact.content[0].text);
});

const cases = [
  ['B2B SaaS', 'P', 'saas', 30], ['fintech', 'E', 'transactions', 60],
  ['HR tech', 'I', 'saas', 90], ['sales tech', 'P', 'saas', 60],
  ['ops tech', 'E', 'hardware_software', 30], ['ITeS', 'I', 'services', 60],
  ['AI-native', 'C', 'saas', 30], ['cybersecurity', 'E', 'saas', 90],
  ['martech', 'I', 'saas', 30]
];
for (const [vertical, focus, model, days] of cases) {
  test(vertical + ' uses the supplied horizon on both calls', async () => {
    const args = {primary_focus: focus, business_model: model, timeframe: days + '-day'};
    const first = await roadmap(args);
    assert.deepEqual(await roadmap(args), first);
    assert.ok(!first.isError);
    assert.equal(first.structuredContent.timeframe, days + '-day');
    assert.equal(first.structuredContent.schedule.medium_term, 'Days ' + (2 * days / 3 + 1) + ' to ' + days);
    assert.doesNotMatch(first.content[0].text, /90 day default|default, not supplied/);
  });
}
test('supported day count, conflicting horizons and blank or omitted timeframe', async () => {
  const result = await roadmap({primary_focus: 'I', horizon_days: 60});
  assert.equal(result.structuredContent.timeframe, '60-day');
  assert.deepEqual(await roadmap({primary_focus: 'I', horizon_days: '60 days'}), await roadmap({primary_focus: 'I', timeframe: '60-day'}));
  const unsupported = await roadmap({primary_focus: 'I', horizon_days: 120});
  assert.equal(unsupported.isError, true);
  assert.match(unsupported.content[0].text, /30-day.*60-day.*90-day/);
  assert.doesNotMatch(unsupported.content[0].text, /not supplied|## Schedule/);
  assert.equal(unsupported.structuredContent, undefined);
  assert.deepEqual(await roadmap({primary_focus: 'I', timeframe: '', horizon_days: 60}), result);
  assert.equal((await roadmap({primary_focus: 'I', timeframe: '30-day', horizon_days: 60})).isError, true);
  assert.match((await roadmap({primary_focus: 'I'})).structuredContent.timeframe, /90-day \(default, not supplied/);
});
