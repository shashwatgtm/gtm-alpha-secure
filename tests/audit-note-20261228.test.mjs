import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { KEEP_DAYS, mailSender, pruneAudits, recordAudit } from '../netlify/lib/audit-memory.js';
import { auditSeen, colleagueCheck } from '../netlify/lib/audit-seen.js';

const note = 'If you give a company website, we keep your GTM challenge, your company web address and the date for 90 days, then delete them. Only Shashwat Ghosh and people he gives access to our hosting account at Netlify can read it. Your colleagues cannot see it. Anyone who later enters the same company website sees only that an audit was run and how many days ago, never the text.';
const obsolete = /verified colleagues|may show it to|work email check|email hash/i;
const oldWording = [
  'this site keeps only the GTM challenge from the audit form, for 90 days',
  'keeps only your GTM challenge, for 90 days',
  'keeps only your GTM challenge, with your company domain, for 90 days',
  'except the GTM challenge: when you give a company website, it is kept with your company domain for 90 days, then deleted',
  'the GTM challenge is kept with the company domain for 90 days',
  'keeps only the GTM challenge, with the company domain, for 90 days',
  'the only answer we keep is your GTM challenge (see the note under it)',
  'keeps only your GTM challenge and company domain, and only when you give a company website, for 90 days',
  'we keep only the GTM challenge and company domain (section 2.7)',
  'Only the GTM challenge, and only when you give a company website: it is kept with the company domain for 90 days (see 2.7)',
  'apart from the GTM challenge the form keeps for 90 days',
  'apart from the GTM challenge the audit form keeps for 90 days',
  'except the GTM challenge (see Audits from the same company)',
];
const count = (text, phrase) => text.split(phrase).length - 1;

// Two previous descriptions now use the same words on the FAQ, home and privacy pages.
const retained = [
  ['this site keeps only your GTM challenge, your company web address and the date from the audit form, for 90 days',
    {'api-docs.html': 1, 'consultation.html': 1, 'faq.html': 1, 'index.html': 1, 'integration.html': 1, 'pricing.html': 1, 'privacy.html': 1, 'terms.html': 1}],
  ['keeps only your GTM challenge, your company web address and the date, for 90 days',
    {'faq.html': 4, 'index.html': 2, 'privacy.html': 1}],
  ['except your GTM challenge, your company web address and the date: when you give a company website, these are kept for 90 days, then deleted',
    {'faq.html': 2}],
  ['the GTM challenge, the company web address and the date are kept for 90 days',
    {'api-docs.html': 1}],
  ['keeps only the GTM challenge, the company web address and the date, for 90 days',
    {'llms.txt': 1}],
  ['we keep only your GTM challenge, your company web address and the date, for 90 days (see the note under the GTM challenge)',
    {'consultation.html': 1}],
  ['keeps only your GTM challenge, your company web address and the date, and only when you give a company website, for 90 days',
    {'privacy.html': 1}],
  ['we keep only the GTM challenge, the company web address and the date (section 2.7)',
    {'privacy.html': 1}],
  ['Only the GTM challenge, the company web address and the date, and only when you give a company website: they are kept for 90 days (see 2.7)',
    {'privacy.html': 1}],
  ['apart from the GTM challenge, company web address and date the form keeps for 90 days',
    {'privacy.html': 1}],
  ['apart from the GTM challenge, company web address and date the audit form keeps for 90 days',
    {'privacy.html': 1}],
  ['except the GTM challenge, the company web address and the date (see Audits from the same company)',
    {'PRIVACY.md': 1}],
];

for (const dir of ['root', 'site']) {
  const root = fileURLToPath(new URL(dir === 'root' ? '../' : '../site/', import.meta.url));
  const read = file => readFileSync(join(root, file), 'utf8');

  test(dir + ' has one exact EPIC notice with its privacy link', () => {
    const form = read('consultation.html');
    assert.equal(count(form, note), 1);
    assert.ok(form.includes(`<p class="hx-keep-note" id="challenge-note">${note} <a href="/privacy#audits">Privacy</a></p>`));
  });

  test(dir + ' uses the current retention wording in every expected place', () => {
    const files = readdirSync(root, { recursive: dir === 'site' }).filter(f => /\.(html|md|txt)$/i.test(f));
    const pages = new Map(files.map(file => [file, read(file)]));
    for (const [file, text] of pages) {
      assert.doesNotMatch(text, obsolete, file);
      for (const phrase of oldWording) assert.ok(!text.includes(phrase), file + ': ' + phrase);
    }
    for (const [phrase, expected] of retained) {
      const actual = {};
      for (const [file, text] of pages) {
        const n = count(text, phrase);
        if (n) actual[file] = n;
      }
      // The build does not publish PRIVACY.md.
      const places = { ...expected };
      if (dir === 'site') delete places['PRIVACY.md'];
      assert.deepEqual(actual, places, phrase);
    }
  });

  test(dir + ' structured answers match the visible answers about retention', () => {
    for (const [file, expected] of [['faq.html', 3], ['index.html', 1]]) {
      const html = read(file);
      const graph = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
      const questions = graph.find(item => item['@type'] === 'FAQPage').mainEntity;
      const answers = questions.filter(q => q.acceptedAnswer.text.includes('your company web address and the date'));
      assert.equal(answers.length, expected, file);
      for (const { name, acceptedAnswer } of answers) {
        const start = '<summary>' + name + '</summary>';
        assert.equal(count(html, start), 1, name);
        const visible = html.split(start)[1].split('</details>')[0]
          .replace(/<\/li>/g, '.').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
        assert.equal(visible, acceptedAnswer.text, name);
      }
    }
  });
}

const now = new Date('2026-12-28T12:00:00Z');
const daysAgo = days => new Date(now.getTime() - days * 86400000);
const audit = { domain: 'example.test', challenge: 'Reach more local buyers' };

function fakeStore() {
  const records = new Map();
  return {
    records,
    setJSON: (key, value) => records.set(key, value),
    delete: key => records.delete(key),
    list: ({ prefix = '' } = {}) => ({
      blobs: [...records.keys()].filter(key => key.startsWith(prefix)).map(key => ({ key })),
    }),
  };
}

test('the daily cleanup keeps day 90 and deletes day 91', async () => {
  assert.equal(KEEP_DAYS, 90);
  const store = fakeStore();
  const keep = await recordAudit(store, audit, daysAgo(90));
  const expire = await recordAudit(store, audit, daysAgo(91));
  assert.ok(store.records.has(expire));
  assert.equal((await pruneAudits(store, now)).deleted, 1);
  assert.deepEqual([...store.records.keys()], [keep]);
});

test('only day and challenge are stored under domain, day and a unique random UUID', async () => {
  const store = fakeStore();
  const first = await recordAudit(store, audit, now);
  const second = await recordAudit(store, audit, now);
  assert.notEqual(first, second);
  for (const key of [first, second]) {
    assert.match(key, /^example\.test\/2026-12-28\/[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/);
    assert.deepEqual(store.records.get(key), { day: '2026-12-28', challenge: audit.challenge });
  }
});

const request = path => new Request('https://example.test/api/' + path, {
  method: 'POST', body: JSON.stringify({ website: 'https://www.' + audit.domain }),
});

test('a second visitor sees only the audit age and status, never the challenge', async () => {
  const store = fakeStore();
  await recordAudit(store, audit, daysAgo(4));
  const response = await auditSeen(request('audit-seen'), { store, now, env: {}, send: mailSender() });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { seen: true, days_ago: 4, check: false });
});

test('the production mail sender is absent and the colleague check returns 404', async () => {
  const env = { NODE_ENV: 'production' };
  const send = mailSender(env);
  assert.equal(send, null);
  const response = await colleagueCheck(request('colleague-check'), { store: fakeStore(), now, env, send });
  assert.equal(response.status, 404);
});
