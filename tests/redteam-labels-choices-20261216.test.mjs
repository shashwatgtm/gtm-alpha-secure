import test from 'node:test';
import assert from 'node:assert/strict';
import { answerText, call, rpc } from './helpers/field-evals.mjs';

const challenge = 'Pipeline is flat for two quarters and the sales team blames lead quality';
const consultation = { gtm_challenge: challenge, geography: 'india' };
const models = ['saas', 'services', 'connectivity', 'transactions', 'marketplace', 'hardware_software', 'investment'];
const { tools } = await rpc('tools/list');

function checkRoles(result) {
  const text = answerText(result);
  assert.ok(result.structuredContent, text);
  assert.match(text, /^CRO: .*deals/m);
  assert.doesNotMatch(text, /\bunstated\b|USD (?:not |unknown|missing)|(?:not stated|not supplied|unknown) day|"(?:the )?stated (?:acquisition )?channels"/i);
  return text;
}

function checkCycle(result, days) {
  const text = answerText(result);
  const detail = result.structuredContent?.epic_detail ?? result.structuredContent;
  assert.ok(detail, text);
  const warning = detail.warnings.find(line => /unusual/i.test(line));
  assert.ok(warning, 'Flag the unusual deal cycle');
  assert.equal(text.split(warning).length - 1, 1);
  assert.ok(warning.replaceAll(',', '').includes(String(days)));
  assert.match(warning, /deal cycle/i);
  assert.match(warning, /confirm/i);
  assert.match(warning, /scores.*used.*as given/i);
  assert.ok(detail.adjustments_applied.some(entry => entry.rule === 'Deal cycle above 90 days'));
}

function checkChoice(result, name, key, value) {
  const choices = tools.find(tool => tool.name === name).inputSchema.properties[key].enum;
  const text = answerText(result);
  const line = text.split('\n').find(line => line.includes(value) && line.includes(key));
  assert.ok(line, 'Name the unlisted ' + key + ' value ' + value);
  assert.match(line, /not listed/i);
  for (const choice of choices) assert.ok(line.includes(choice), 'Missing choice ' + choice);
}

for (const business_model of models) {
  test('SW-consult-' + business_model, async () => {
    const result = await call('gtm_consultation', { gtm_challenge: challenge, business_model, geography: 'india' });
    const text = checkRoles(result);
    assert.match(text, /^CRO: .*ACV.*deal cycle.*closed and lost deals/m);
  });
}

test('X-gtm_consultation.deal_cycle_days.00', async () => {
  const result = await call('gtm_consultation', {
    gtm_challenge: 'Our outbound replies dropped by half this quarter and pipeline is thin',
    industry: 'logistics software', geography: 'india', acv_usd: 24000, deal_cycle_days: 2000
  });
  const text = answerText(result);
  assert.equal(text.match(/Business model:/gi)?.length, 1);
  assert.match(text, /Business model: not stated\. Tell us how you charge and the plan will adjust\./);
  checkCycle(result, 2000);
});

test('X-epic_audit.deal_cycle_days.01', async () => {
  const result = await call('epic_audit', {
    challenge: 'We are not sure whether to keep spending on partners or move to inbound',
    industry: 'cybersecurity', geography: 'us_eu', acv_usd: 60000, deal_cycle_days: 2000
  });
  checkChoice(result, 'epic_audit', 'geography', 'us_eu');
  checkCycle(result, 2000);
  checkRoles(result);
});

for (const [args, supplied] of [[{ acv_usd: 24000 }, /USD 24,000/], [{ deal_cycle_days: 90 }, /90 day/]]) {
  test('Consultation keeps only the supplied ' + Object.keys(args)[0], async () => {
    const text = checkRoles(await call('gtm_consultation', { ...consultation, ...args }));
    assert.match(text.split('\n').find(line => line.startsWith('CRO:')), supplied);
  });
}

test('Audit role advice without ACV or deal cycle', async () => {
  checkRoles(await call('epic_audit', { challenge, geography: 'india' }));
});

for (const [name, args] of [['gtm_consultation', consultation], ['epic_audit', { challenge, geography: 'india' }]]) {
  test(name + ' warns only above 1095 days and keeps the same score band', async () => {
    for (const [days, expected] of [[60, { E: 8, P: 5, I: 6, C: 7 }], [1095, { E: 10, P: 5, I: 5, C: 7 }]]) {
      const result = await call(name, { ...args, deal_cycle_days: days });
      assert.doesNotMatch(answerText(result), /unusual/i);
      assert.deepEqual(result.structuredContent.epic_scores ?? result.structuredContent.scores, expected);
    }
    const result = await call(name, { ...args, deal_cycle_days: 1096 });
    checkCycle(result, 1096);
    assert.deepEqual(result.structuredContent.epic_scores ?? result.structuredContent.scores, { E: 10, P: 5, I: 5, C: 7 });
  });

  const fields = tools.find(tool => tool.name === name).inputSchema.properties;
  for (const [key, field] of Object.entries(fields)) {
    if (!field.enum) continue;
    test(name + ' names an unknown ' + key + ' and lists its choices', async () => {
      const value = 'unlisted_choice';
      checkChoice(await call(name, { ...args, [key]: value }), name, key, value);
    });
  }

  test(name + ' explains each alias and lists the choices', async () => {
    const aliases = { geography: 'us_eu', deal_source: 'partners' };
    if (fields.business_model) aliases.business_model = 'subscription';
    const result = await call(name, { ...args, ...aliases });
    assert.ok(result.structuredContent);
    assert.match(answerText(result), /us_eu.*read it as united_states/);
    for (const [key, value] of Object.entries(aliases)) checkChoice(result, name, key, value);
  });
}

test('A zero ACV and a zero day deal cycle are both supplied values', async () => {
  const text = checkRoles(await call('gtm_consultation', { ...consultation, acv_usd: 0, deal_cycle_days: 0 }));
  assert.match(text, /^CRO: .*USD 0.*0 days/m);
});

test('A refusal names all unlisted choices and escapes buyer text', async () => {
  const result = await call('gtm_consultation', {
    ...consultation, geography: 'us_eu', deal_source: '<trade fairs>', business_model: 'custom_model'
  });
  assert.equal(result.isError, true);
  checkChoice(result, 'gtm_consultation', 'geography', 'us_eu');
  checkChoice(result, 'gtm_consultation', 'deal_source', 'trade fairs');
  checkChoice(result, 'gtm_consultation', 'business_model', 'custom_model');
  assert.ok(answerText(result).includes('\\<trade fairs\\>'));
});
