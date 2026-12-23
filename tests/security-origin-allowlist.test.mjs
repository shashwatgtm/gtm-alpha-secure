// GA-FIX (24 December 2026): explicit origin allowlist on /mcp and /mcp-sse.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import handler from '../netlify/functions/mcp-sse.js';

const PATHS = ['/mcp', '/mcp-sse'];
const ALLOWED = ['https://gtmalpha.gtmhelix.com', 'https://gtmhelix.com'];
const DISALLOWED = [
  'https://evil.example',
  'https://gtmhelix.com.evil.example',
  'https://evilgtmhelix.com',
  'http://gtmhelix.com',
  'https://gtmhelix.com:8443',
  'https://GTMHELIX.COM.evil.example',
  'null',
  ''
];
const METHODS = 'POST, OPTIONS';
const HEADERS = 'Content-Type, Accept, Mcp-Protocol-Version';
const ping = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'ping' });
const notice = JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' });
const POSTS = [
  ['ping', 200, ping, 'application/json'],
  ['notifications/initialized', 202, notice, 'application/json'],
  ['unsupported content type', 415, ping, 'text/plain']
];

function preflight(path, origin) {
  const headers = { 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'content-type' };
  if (origin !== undefined) headers.Origin = origin;
  return handler(new Request('https://example.invalid' + path, { method: 'OPTIONS', headers }));
}

function post(path, origin, body, type) {
  const headers = { 'Content-Type': type, Accept: 'application/json, text/event-stream' };
  if (origin !== undefined) headers.Origin = origin;
  return handler(new Request('https://example.invalid' + path, { method: 'POST', headers, body }));
}

function varyHasOrigin(r) {
  return (r.headers.get('vary') || '').split(',').map((v) => v.trim().toLowerCase()).includes('origin');
}

function assertNeverWildcardOrCredentials(r, label) {
  assert.notEqual(r.headers.get('access-control-allow-origin'), '*', label);
  assert.equal(r.headers.get('access-control-allow-credentials'), null, label);
}

// Group a: allowed origins
for (const path of PATHS) {
  for (const origin of ALLOWED) {
    test(`a: ${path} preflight from ${origin} is granted`, async () => {
      const r = await preflight(path, origin);
      assert.equal(r.status, 204);
      assert.equal(r.headers.get('access-control-allow-origin'), origin);
      assert.ok(varyHasOrigin(r), 'Vary contains Origin');
      assert.equal(r.headers.get('access-control-allow-methods'), METHODS);
      assert.equal(r.headers.get('access-control-allow-headers'), HEADERS);
      assertNeverWildcardOrCredentials(r, path);
    });
    for (const [name, status, body, type] of POSTS) {
      test(`a: ${path} POST ${name} from ${origin} is granted`, async () => {
        const r = await post(path, origin, body, type);
        assert.equal(r.status, status);
        assert.equal(r.headers.get('access-control-allow-origin'), origin);
        assert.ok(varyHasOrigin(r), 'Vary contains Origin');
        assertNeverWildcardOrCredentials(r, path);
      });
    }
  }
}

// Group b: disallowed origins
for (const path of PATHS) {
  for (const origin of DISALLOWED) {
    const label = origin === '' ? '(empty Origin)' : origin;
    test(`b: ${path} preflight from ${label} gets no grant`, async () => {
      const r = await preflight(path, origin);
      assert.equal(r.status, 204);
      assert.equal(r.headers.get('access-control-allow-origin'), null);
      assertNeverWildcardOrCredentials(r, path);
    });
    for (const [name, status, body, type] of POSTS) {
      test(`b: ${path} POST ${name} from ${label} gets no grant`, async () => {
        const r = await post(path, origin, body, type);
        assert.equal(r.status, status);
        assert.equal(r.headers.get('access-control-allow-origin'), null);
        assertNeverWildcardOrCredentials(r, path);
      });
    }
  }
}

// Group c: no Origin header (server side MCP clients)
for (const path of PATHS) {
  test(`c: ${path} tools/list without Origin answers 200 with the full tool list and no grant`, async () => {
    const r = await post(path, undefined, JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} }), 'application/json');
    assert.equal(r.status, 200);
    assert.equal(r.headers.get('access-control-allow-origin'), null);
    const data = await r.json();
    assert.ok(Array.isArray(data.result.tools) && data.result.tools.length > 0);
    for (const t of data.result.tools) assert.equal(typeof t.name, 'string');
    assertNeverWildcardOrCredentials(r, path);
  });
  test(`c: ${path} preflight and POSTs without Origin get no grant`, async () => {
    const r = await preflight(path, undefined);
    assert.equal(r.status, 204);
    assert.equal(r.headers.get('access-control-allow-origin'), null);
    for (const [, status, body, type] of POSTS) {
      const p = await post(path, undefined, body, type);
      assert.equal(p.status, status);
      assert.equal(p.headers.get('access-control-allow-origin'), null);
    }
  });
}

// Group d: no response ever carries a wildcard origin or credentials
test('d: no response carries Access-Control-Allow-Origin * or Access-Control-Allow-Credentials', async () => {
  for (const path of PATHS) {
    for (const origin of [...ALLOWED, ...DISALLOWED, undefined]) {
      const responses = [await preflight(path, origin)];
      for (const [, , body, type] of POSTS) responses.push(await post(path, origin, body, type));
      responses.push(await handler(new Request('https://example.invalid' + path, { method: 'GET', headers: origin === undefined ? {} : { Origin: origin } })));
      responses.push(await post(path, origin, '{not json', 'application/json'));
      responses.push(await post(path, origin, JSON.stringify({ jsonrpc: '2.0', id: 9, method: 'no/such/method' }), 'application/json'));
      for (const r of responses) assertNeverWildcardOrCredentials(r, `${path} ${origin}`);
    }
  }
});
