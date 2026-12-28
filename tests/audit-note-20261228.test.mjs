import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { KEEP_DAYS, mailSender, pruneAudits, recordAudit } from '../netlify/lib/audit-memory.js';
import api from '../netlify/functions/api.js';
import { auditSeen, colleagueCheck } from '../netlify/lib/audit-seen.js';

const note = 'If you give a company website, we keep your GTM challenge, your company web address and the date for 90 days, then delete them. Shashwat Ghosh and people he gives access to our hosting account at Netlify can read it. A colleague with a work email address at the same company domain can ask to read it: they write to shashwat@gtmhelix.com from that address, we check it and, if we give access, we send them the text there. Anyone who later enters the same company website sees only that an audit was run and how many days ago, never the text.';
const obsolete = /verified colleagues|may show it to|work email check|email hash/i;
const oldWording = [
  'Your colleagues cannot see it',
  'They are not logged or emailed',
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
    {'faq.html': 4, 'index.html': 2, 'privacy.html': 1, 'README.md': 1}],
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
      // The build does not publish either Markdown file.
      const places = { ...expected };
      if (dir === 'site') {
        delete places['PRIVACY.md'];
        delete places['README.md'];
      }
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

const readSource = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('README distinguishes the free EPIC audit form from the MCP server and EPIC audit API', () => {
  const readme = readSource('README.md');
  const phrases = [
    "The website's free EPIC audit form and the EPIC audit API receive the answers you type.",
    `- **Use and storage, MCP server and EPIC audit API:** inputs are used only to build that reply. Our code does not store or log them, and new audits sent to the API are not kept.
- **Use and storage, free EPIC audit form:** the free EPIC audit form keeps only your GTM challenge, your company web address and the date, for 90 days, and only when you give a company website. Your other answers build your report and are not stored or used for AI training. Shashwat Ghosh and people he gives access to our hosting account at Netlify can read the GTM challenge. A colleague with a work email address at the same company domain can ask to read it: they write to shashwat@gtmhelix.com from that address, we check it and, if we give access, we send them the text there. Anyone who later enters the same company website sees only that an audit was run and how many days ago, never the text.`,
    "Netlify hosts the site, stores the usage counts and the audits kept for 90 days, and processes requests under its own policy",
    "we keep no tool inputs or outputs. Audits from the free EPIC audit form are kept for 90 days, then deleted automatically. On request we delete them within 30 days. Older records are deleted on request within 30 days.",
  ];
  for (const phrase of phrases) {
    assert.equal(count(readme, phrase), 1, phrase);
    if (phrase.includes('\n')) {
      for (const line of phrase.split('\n')) assert.equal(count(readme, line), 1, line);
    }
  }
  assert.doesNotMatch(readme, /Premium Audit form|new audits are not kept\./);
});

test('the privacy policies, README and terms explain who can read the GTM challenge', () => {
  const readers = 'Shashwat Ghosh and people he gives access to our hosting account at Netlify can read the GTM challenge. A colleague with a work email address at the same company domain can ask to read it: they write to shashwat@gtmhelix.com from that address, we check it and, if we give access, we send them the text there.';
  const later = 'Anyone who later enters the same company website sees only that an audit was run and how many days ago, never the text.';
  const privacy = readSource('privacy.html');
  const markdown = readSource('PRIVACY.md');
  for (const page of [privacy, markdown, readSource('README.md')]) {
    assert.equal(count(page, readers), 1);
    assert.ok(page.includes(readers + ' ' + later));
  }

  const uses = [
    '<li>To tell anyone who enters the same company website that an audit was run and how many days ago (see 2.7)</li>',
    '<li>To let a colleague at the same company domain read the GTM challenge, when they ask by work email and we give access (see 2.7)</li>',
  ];
  const recipients = [
    '<li><strong>Colleagues at your company:</strong> only the GTM challenge, and only when they ask from a work email address at the same company domain and we give access (see 2.7)</li>',
    '<li><strong>Google (Google Workspace):</strong> our email provider, handles the emails you or a colleague send us and our replies</li>',
    '<li><strong>Legal authorities:</strong> only when the law requires it</li>',
  ];
  for (const group of [uses, recipients]) {
    for (const item of group) assert.equal(count(privacy, item), 1, item);
    assert.ok(privacy.includes(group.join('\n            ')));
  }
  assert.equal(count(markdown, 'Netlify (hosting, usage counts, audits kept for 90 days, database, logs), Google (Google Workspace, our email provider, for the emails you or a colleague send us and our replies), a colleague at the same company domain whom we give access to the GTM challenge (see Audits from the same company), and legal authorities when required by law.'), 1);

  const terms = readSource('terms.html');
  assert.equal(count(terms, '<li>To a colleague at your company: only the GTM challenge from the free EPIC audit form, and only when they ask from a work email address at the same company domain and we give access (see section 2.7 of the <a href="/privacy">Privacy Policy</a>)</li>'), 1);
  assert.equal(count(terms, '"dateModified": "2026-12-28"'), 1);
  assert.equal(count(terms, '<time datetime="2026-12-28">28 December 2026</time>'), 1);
  assert.ok(!terms.includes('2026-11-02'));
});

test('the Markdown and HTML privacy policies agree on the date, records and request limit', () => {
  const markdown = readSource('PRIVACY.md');
  const html = readSource('privacy.html');
  const updated = markdown.match(/Last updated: (\d+ [A-Za-z]+ \d{4})\./);
  assert.ok(updated);
  assert.equal(html.match(/Last updated <time [^>]+>([^<]+)<\/time>/)?.[1], updated[1]);

  const records = 'Audits kept from the free EPIC audit form since 13 November 2026 carry your GTM challenge, the company domain and the day. Older EPIC audit API and consultation records carry the company name you gave and the time they were saved. So please include your company name or website and roughly when you used the site.';
  for (const policy of [markdown, html]) {
    assert.equal(count(policy, records), 1);
    assert.ok(policy.includes('32,000 bytes'));
    assert.doesNotMatch(policy, /ach stored record|ach saved record|colleague notice|holds only the date and time/i);
  }
});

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

test('only the missing mail sender keeps the colleague check off when configured', async t => {
  const { AUDIT_COLLEAGUE_CHECK, AUDIT_CHECK_SECRET } = process.env;
  try {
    process.env.AUDIT_COLLEAGUE_CHECK = 'on';
    process.env.AUDIT_CHECK_SECRET = 'x'.repeat(40);
    const email = 'person@' + audit.domain;
    const post = step => new Request('https://example.test/api/colleague-check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ step, website: 'https://' + audit.domain, email, code: '000000' }),
    });
    async function expectOff(response) {
      assert.equal(response.status, 404);
      assert.deepEqual(await response.json(), { error: 'The work email check is not switched on.' });
    }

    for (const step of ['code', 'send']) await expectOff(await api(post(step)));

    const store = fakeStore();
    await recordAudit(store, audit, daysAgo(4));
    store.get = key => store.records.get(key);
    const methods = ['list', 'get', 'setJSON', 'delete'].map(name => t.mock.method(store, name));
    const deps = { store, now, env: process.env, send: mailSender() };
    for (const step of ['send', 'code']) await expectOff(await colleagueCheck(post(step), deps));
    for (const method of methods) assert.equal(method.mock.callCount(), 0);

    const messages = [];
    const response = await colleagueCheck(post('send'), { ...deps, send: message => messages.push(message) });
    assert.equal(response.status, 200);
    assert.equal(messages.length, 1);
    assert.equal(messages[0].to, email);
  } finally {
    if (AUDIT_COLLEAGUE_CHECK === undefined) delete process.env.AUDIT_COLLEAGUE_CHECK;
    else process.env.AUDIT_COLLEAGUE_CHECK = AUDIT_COLLEAGUE_CHECK;
    if (AUDIT_CHECK_SECRET === undefined) delete process.env.AUDIT_CHECK_SECRET;
    else process.env.AUDIT_CHECK_SECRET = AUDIT_CHECK_SECRET;
  }
});
