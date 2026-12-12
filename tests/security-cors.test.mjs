import {test} from 'node:test';
import assert from 'node:assert/strict';
import handler from '../netlify/functions/mcp-sse.js';
test('hostile preflight receives no cross-origin grant',async()=>{
 const r=await handler(new Request('https://example.invalid/mcp',{method:'OPTIONS',headers:{Origin:'https://evil.example'}}));
 assert.equal(r.headers.get('access-control-allow-origin'),null);
});
test('non-browser tools/list remains available without CORS',async()=>{
 const r=await handler(new Request('https://example.invalid/mcp',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json, text/event-stream'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/list',params:{}})}));
 assert.equal(r.status,200);assert.equal(r.headers.get('access-control-allow-origin'),null);
 const data=await r.json();assert.ok(data.result.tools.length>0);
});

test('neither MCP route grants browser access to an untrusted origin', async () => {
  const origin = 'https://other.invalid';
  const ping = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'ping' });
  const notice = JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' });
  for (const path of ['/mcp', '/mcp-sse']) {
    for (const [status, body, type] of [
      [200, ping, 'application/json'],
      [202, notice, 'application/json'],
      [415, ping, 'text/plain']
    ]) {
      const response = await handler(new Request('https://example.invalid' + path, {
        method: 'POST',
        headers: { Origin: origin, 'Content-Type': type },
        body
      }));
      assert.equal(response.status, status, path);
      assert.equal(response.headers.get('access-control-allow-origin'), null, path);
    }
  }
});
