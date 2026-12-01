import assert from 'node:assert/strict';
import { test } from 'node:test';
import api from '../netlify/functions/api.js';
import { MAX_BODY } from '../netlify/lib/epic-audit.js';

function postStream(pull, cancel) {
  const body = new ReadableStream({ pull, cancel }, { highWaterMark: 0 });
  const request = new Request('https://example.test/api/epic-audit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
    duplex: 'half',
  });
  return api(request, {});
}

test('EPIC audit reads through the end of a stream with split UTF-8', async () => {
  const company = 'Test café';
  const bytes = new TextEncoder().encode(JSON.stringify({ company }));
  let offset = 0;
  let closed = false;
  const response = await postStream((controller) => {
    if (offset === bytes.length) {
      closed = true;
      controller.close();
      return;
    }
    controller.enqueue(bytes.subarray(offset, ++offset));
  });

  assert.equal(response.status, 200);
  assert.ok(closed);
  const result = await response.json();
  assert.equal(result.status, 'success');
  assert.equal(result.company_id, company.toLowerCase().replace(' ', '-'));
});

test('EPIC audit surfaces a late stream error even after complete JSON', async (t) => {
  const log = t.mock.method(console, 'error', () => {});
  const readError = new Error('Request stream interrupted');
  const bytes = new TextEncoder().encode(JSON.stringify({ company: 'Test' }));
  let sent = false;
  const response = await postStream((controller) => {
    if (sent) {
      controller.error(readError);
      return;
    }
    sent = true;
    controller.enqueue(bytes);
  });

  assert.equal(response.status, 500);
  const result = await response.json();
  assert.equal(result.error, 'Internal server error');
  assert.equal(result.audit_results, undefined);
  assert.equal(log.mock.calls[0]?.arguments[1], readError);
});

test('EPIC audit cancels an oversized stream as soon as it exceeds the limit', async () => {
  const chunk = new Uint8Array(MAX_BODY / 2 + 1);
  let reads = 0;
  let cancelled = false;
  const response = await postStream((controller) => {
    if (++reads > 2) {
      controller.close();
      return;
    }
    controller.enqueue(chunk);
  }, () => { cancelled = true; });

  assert.equal(response.status, 413);
  assert.equal(reads, 2);
  assert.ok(cancelled);
});
