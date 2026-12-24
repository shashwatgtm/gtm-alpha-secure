// Usage: node qa/qa-fixes-20261225/probe-six-findings.mjs <repo root or worktree>. For QA2, QA3, QA4, QA17, QA23 and QA24 it prints
// whether the fault is still present. Used to check branch claude/gtm-alpha-secure-fault-rows-20261224 (6e728e82) before fixing.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const root = pathToFileURL(resolve(process.argv[2] || '.')).href.replace(/\/$/, '') + '/';
const {default: handler} = await import(root + 'netlify/functions/mcp-sse.js');
const {readGeo} = await import(root + 'netlify/lib/epic-advanced.js');
const rpc = async (method, params) => (await (await handler(new Request('https://x.invalid/mcp', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({jsonrpc: '2.0', id: 1, method, params})}))).json()).result;
const call = async (name, args) => { const r = await rpc('tools/call', {name, arguments: args}); return {r, t: r.content.map(c => c.text).join('\n')}; };
const out = {};
{ const {t} = await call('generate_roadmap', {primary_focus: 'E', timeframe: '30-day', business_model: 'saas'}); out.QA2 = /Scale ABM approach/.test(t) ? 'FAULT: 30 day plan still has the third month steps' : 'fixed'; }
{ const {t} = await call('epic_audit', {challenge: 'We sell payroll software in Canada.', business_stage: 'series-a', geography: 'Canada'}); out.QA3 = readGeo('Canada') === 'other' || /Canada is outside the regions/.test(t) ? 'FAULT: Canada read as outside' : 'fixed'; }
{ const {r} = await call('gtm_consultation', {gtm_challenge: 'We are a Sao Paulo telecom software company selling network monitoring to mobile operators in Brazil and Argentina. Which motion should lead?', business_stage: 'series-a', industry: 'telecom'}); out.QA4 = /approves We are a/.test(r.structuredContent.sector_notes.who_decides) ? 'FAULT: challenge pasted into the roles line' : 'fixed'; }
{ const {t} = await call('epic_audit', {challenge: 'pipeline is thin', business_stage: 'series-a', geography: 'United States'}); out.QA17 = /"United States" is not listed/.test(t) ? 'FAULT: warning for "United States"' : 'fixed'; }
{ const {t} = await call('epic_audit', {challenge: 'help us grow'}); out.QA23 = /Series A to D\+/.test(t) ? 'FAULT: refusal stage list differs from the schema' : 'fixed'; }
{ const {t} = await call('gtm_consultation', {gtm_challenge: 'pipeline is thin', business_stage: 'series-a'}); out.QA24 = /## Epic detail/.test(t) ? 'FAULT: scores printed a third time (Epic detail)' : 'fixed'; }
console.log(JSON.stringify(out, null, 1));
