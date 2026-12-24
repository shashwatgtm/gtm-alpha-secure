// Release recheck M1 (25 Dec 2026): the npm package must start. netlify/functions/mcp-sse.js once imported
// netlify/lib/peer-nrr.js statically, but package.json (kept byte identical to 494ed051) does not ship that file, so
// bin/cli.js failed with ERR_MODULE_NOT_FOUND. These tests check:
//   (a) every import reachable from bin/cli.js (static, dynamic, transitive) is a file npm pack ships, a dependency
//       in package.json, or a Node built in; the only file allowed outside the package is a guarded optional import
//       that fails closed (listed in OPTIONAL below and proved to fail closed by test b);
//   (b) npm pack, install the tarball into a temporary folder, start bin/cli.js and run initialize, tools/list and an
//       epic_audit call over stdio: the same tools as 494ed051, and no peer line and no unclear note;
//   (c) on the hosted path, with the synthetic rows, epic_audit still prints the peer line and the unclear note.
// Run: node --test tests/m1-npm-package.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { builtinModules } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import handler from "../netlify/functions/mcp-sse.js";
import { buildPeerRows } from "../scripts/build-peer-nrr.mjs";
import { setPeerRowsForTest, PEER_MODEL_UNCLEAR } from "../netlify/lib/peer-nrr.js";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
const NPM = process.platform === "win32" ? "npm.cmd" : "npm";
const TOOLS_494ED051 = ["gtm_consultation", "epic_audit", "generate_roadmap"];
const KEY = "peer_net_revenue_retention";
const LABEL = "**Peer net revenue retention:** ";

// Files that may be imported although npm pack does not ship them: importer -> imported, each a guarded dynamic
// import inside try/catch that leaves the module unloaded (no peer line, no note).
const OPTIONAL = new Map([
  ["netlify/functions/mcp-sse.js", new Set(["netlify/lib/peer-nrr.js"])],
  ["netlify/lib/peer-nrr.js", new Set(["netlify/lib/generated/peer-nrr-rows.js"])]
]);

// The files npm pack would put in the tarball, from npm itself.
function packedFiles() {
  const out = execFileSync(NPM, ["pack", "--dry-run", "--json", "--ignore-scripts"], { cwd: ROOT, encoding: "utf8" });
  return new Set(JSON.parse(out)[0].files.map(f => f.path));
}

function stripComments(src) {
  return src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:\\"'`])\/\/[^\n]*/g, "$1");
}

// Every module specifier in a file: static import and export from, bare import, dynamic import(), require().
function specifiers(src) {
  const code = stripComments(src), found = [];
  const add = (re, kind) => { for (const m of code.matchAll(re)) found.push({ spec: m[1], kind, index: m.index }); };
  add(/\bimport\s+(?:[\w$*{}\s,]+?\s+from\s+)?["']([^"']+)["']/g, "static");
  add(/\bexport\s+(?:\*|\{[^}]*\})(?:\s+as\s+[\w$]+)?\s+from\s+["']([^"']+)["']/g, "static");
  add(/\bimport\s*\(\s*["']([^"']+)["']\s*\)/g, "dynamic");
  add(/\brequire\s*\)?\s*\(\s*["']([^"']+)["']\s*\)/g, "require");
  assert.ok(!/\bimport\s*\(\s*[^"'\s)]/.test(code), "an import() with a computed specifier cannot be checked");
  return { code, found };
}

// Is the dynamic import at index inside a try block whose catch does not rethrow?
function guarded(code, index) {
  const before = code.slice(0, index);
  const t = before.lastIndexOf("try {");
  if (t < 0) return false;
  const opened = (before.slice(t).match(/\{/g) || []).length, closed = (before.slice(t).match(/\}/g) || []).length;
  if (opened <= closed) return false;
  const after = code.slice(index);
  const c = after.search(/\}\s*catch\b/);
  if (c < 0) return false;
  const body = after.slice(c).match(/catch\s*(?:\([^)]*\))?\s*\{([^}]*)\}/);
  return !!body && !/\bthrow\b/.test(body[1]);
}

function reachable() {
  const files = new Map(), bare = new Set(), builtins = new Set(), optional = [];
  const queue = ["bin/cli.js"];
  while (queue.length) {
    const rel = queue.shift();
    if (files.has(rel)) continue;
    const abs = join(ROOT, rel);
    assert.ok(existsSync(abs), rel + " is imported but does not exist");
    const { code, found } = specifiers(readFileSync(abs, "utf8"));
    files.set(rel, found);
    for (const { spec, kind, index } of found) {
      if (spec.startsWith(".")) {
        const target = relative(ROOT, resolve(dirname(abs), spec)).split("\\").join("/");
        if (target === "package.json") continue;   // npm always ships package.json
        if (OPTIONAL.get(rel)?.has(target)) {
          assert.equal(kind, "dynamic", rel + " must import " + target + " dynamically");
          assert.ok(guarded(code, index), rel + " must guard the import of " + target + " with try/catch that fails closed");
          optional.push(rel + " -> " + target);
          if (existsSync(join(ROOT, target)) && !target.includes("/generated/")) queue.push(target);
          continue;
        }
        queue.push(target);
      } else if (spec.startsWith("node:") || builtinModules.includes(spec)) builtins.add(spec);
      else bare.add(spec.startsWith("@") ? spec.split("/").slice(0, 2).join("/") : spec.split("/")[0]);
    }
  }
  return { files, bare, builtins, optional };
}

test("(a) every file reachable from bin/cli.js is in the package, except guarded optional imports", () => {
  const shipped = packedFiles();
  const listed = new Set(pkg.files);
  const { files, bare, builtins, optional } = reachable();
  const optionalTargets = new Set(optional.map(s => s.split(" -> ")[1]));
  const missing = [];
  for (const rel of files.keys()) {
    if (optionalTargets.has(rel)) continue;   // reached only through a guarded optional import
    if (!shipped.has(rel)) missing.push(rel + " (not in npm pack)");
    if (!listed.has(rel)) missing.push(rel + " (not in package.json files)");
  }
  assert.deepEqual(missing, [], "required files outside the package");
  for (const name of bare) assert.ok(name in (pkg.dependencies || {}), name + " is imported but is not a dependency");
  assert.ok(files.has("netlify/functions/mcp-sse.js"));
  assert.deepEqual(optional.sort(), ["netlify/functions/mcp-sse.js -> netlify/lib/peer-nrr.js", "netlify/lib/peer-nrr.js -> netlify/lib/generated/peer-nrr-rows.js"]);
  assert.ok(!shipped.has("netlify/lib/peer-nrr.js"), "the npm package does not ship the peer module");
  assert.ok(![...shipped].some(f => f.includes("generated/")), "the npm package never ships peer rows");
  console.log("reachable files: " + [...files.keys()].join(", "));
  console.log("packages: " + [...bare].sort().join(", ") + "; built ins: " + [...builtins].sort().join(", "));
  console.log("guarded optional: " + optional.join("; "));
});

test("(a) the checker catches a static import of a file outside the package", () => {
  const { found } = specifiers('import { x } from "../lib/peer-nrr.js";\nconst y = await import("./z.js");');
  assert.deepEqual(found.map(f => f.kind + " " + f.spec), ["static ../lib/peer-nrr.js", "dynamic ./z.js"]);
  const open = 'let m; try { m = await import("./a.js"); } catch { m = false; }';
  assert.ok(guarded(open, open.indexOf("import(")));
  const rethrow = 'try { m = await import("./a.js"); } catch (e) { throw e; }';
  assert.ok(!guarded(rethrow, rethrow.indexOf("import(")));
  assert.ok(!guarded('m = await import("./a.js");', 10));
});

// A tiny JSON-RPC client over the server's stdio (newline delimited, as the MCP SDK stdio transport uses).
function stdioSession(cliPath, cwd) {
  const child = spawn(process.execPath, [cliPath], { cwd, stdio: ["pipe", "pipe", "pipe"] });
  let buf = "", err = "";
  const waiting = new Map();
  child.stdout.on("data", d => {
    buf += d;
    let i;
    while ((i = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
      if (!line) continue;
      const msg = JSON.parse(line);
      if (waiting.has(msg.id)) { waiting.get(msg.id)(msg); waiting.delete(msg.id); }
    }
  });
  child.stderr.on("data", d => { err += d; });
  const exited = new Promise(r => child.on("exit", code => r(code)));
  let id = 0;
  const send = (method, params) => new Promise((res, rej) => {
    const n = ++id;
    const timer = setTimeout(() => rej(new Error("no answer to " + method + "; stderr: " + err)), 20000);
    waiting.set(n, m => { clearTimeout(timer); res(m); });
    exited.then(code => { if (waiting.has(n)) { clearTimeout(timer); rej(new Error("server exited " + code + ": " + err)); } });
    child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: n, method, params }) + "\n");
  });
  const notify = (method, params) => child.stdin.write(JSON.stringify({ jsonrpc: "2.0", method, params }) + "\n");
  const close = async () => { child.stdin.end(); child.kill(); await exited; };
  return { send, notify, close, stderr: () => err };
}

async function repoRpc(method, params) {
  const r = await handler(new Request("http://localhost/mcp", { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) }));
  return (await r.json()).result;
}

const SAAS_INPUT = { company_name: "Northwind Labs", challenge: "We charge a monthly subscription per seat for workflow software used by clinics",
  industry: "vertical SaaS", business_stage: "series-a", geography: "United States" };
const UNCLEAR_INPUT = { company_name: "Acme", challenge: "Clinics churn after the first year", industry: "vertical SaaS", business_stage: "series-a" };

test("(b) the packed npm package installs, starts and answers initialize, tools/list and epic_audit over stdio", { timeout: 300000 }, async () => {
  const work = mkdtempSync(join(tmpdir(), "m1-npm-"));
  try {
    const packOut = execFileSync(NPM, ["pack", "--json", "--ignore-scripts", "--pack-destination", work], { cwd: ROOT, encoding: "utf8" });
    const tgz = join(work, JSON.parse(packOut)[0].filename);
    const app = join(work, "app");
    execFileSync("mkdir", ["-p", app]);
    writeFileSync(join(app, "package.json"), JSON.stringify({ name: "m1-smoke", version: "0.0.0", private: true }));
    execFileSync(NPM, ["install", "--no-audit", "--no-fund", "--ignore-scripts", "--prefer-offline", "--omit=dev", tgz], { cwd: app, stdio: "pipe" });
    const installed = join(app, "node_modules", ...pkg.name.split("/"));
    assert.ok(existsSync(join(installed, "bin", "cli.js")));
    assert.ok(!existsSync(join(installed, "netlify", "lib", "peer-nrr.js")), "the tarball has no peer module");

    const s = stdioSession(join(installed, "bin", "cli.js"), app);
    try {
      const init = await s.send("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "m1-smoke", version: "1" } });
      assert.equal(init.error, undefined, JSON.stringify(init.error));
      assert.equal(init.result.serverInfo.name, "gtm-alpha-mcp-server");
      assert.equal(init.result.serverInfo.version, pkg.version);
      assert.ok(init.result.capabilities.tools);
      s.notify("notifications/initialized", {});

      const list = await s.send("tools/list", {});
      assert.equal(list.error, undefined, JSON.stringify(list.error));
      assert.deepEqual(list.result.tools.map(t => t.name), TOOLS_494ED051);
      assert.deepEqual(list.result, await repoRpc("tools/list", {}), "the package lists the same tools as the repository");

      for (const args of [SAAS_INPUT, UNCLEAR_INPUT]) {
        const call = await s.send("tools/call", { name: "epic_audit", arguments: args });
        assert.equal(call.error, undefined, JSON.stringify(call.error));
        const text = call.result.content.map(c => c.text).join("\n");
        assert.ok(!text.includes(KEY) && !text.includes(LABEL) && !text.includes(PEER_MODEL_UNCLEAR), "no peer line and no note from the package");
        assert.deepEqual(call.result, await repoRpc("tools/call", { name: "epic_audit", arguments: args }), "every other output is unchanged");
      }
      const road = await s.send("tools/call", { name: "gtm_consultation", arguments: SAAS_INPUT });
      assert.equal(road.error, undefined);
      assert.deepEqual(road.result, await repoRpc("tools/call", { name: "gtm_consultation", arguments: SAAS_INPUT }));
      console.log("npm pack smoke: " + JSON.parse(packOut)[0].filename + ", " + JSON.parse(packOut)[0].entryCount + " files; initialize ok; tools: " + list.result.tools.map(t => t.name).join(", "));
    } finally { await s.close(); }
  } finally { rmSync(work, { recursive: true, force: true }); }
});

test("(c) on the hosted path the synthetic rows still give the peer line and the unclear note", async () => {
  const SYN = new URL("./fixtures/peer-nrr-synthetic-package.json", import.meta.url);
  const sha = createHash("sha256").update(readFileSync(SYN)).digest("hex");
  const dir = mkdtempSync(join(tmpdir(), "m1-peer-"));
  let rows;
  try {
    const outPath = join(dir, "rows.js");
    buildPeerRows({ packagePath: fileURLToPath(SYN), expectedSha256: sha, outPath });
    rows = (await import(pathToFileURL(outPath).href)).ROWS;
  } finally { rmSync(dir, { recursive: true, force: true }); }
  assert.ok(rows.length > 0);
  const call = async args => { setPeerRowsForTest(rows); try { return await repoRpc("tools/call", { name: "epic_audit", arguments: args }); } finally { setPeerRowsForTest(undefined); } };
  const saas = (await call({ ...SAAS_INPUT, business_model: "saas" })).content.map(c => c.text).join("\n");
  assert.ok(saas.includes(LABEL) || saas.includes(KEY), "peer line printed with synthetic rows");
  assert.match(saas, /syn /, "the line comes from the synthetic rows");
  const unclear = (await call(UNCLEAR_INPUT)).content.map(c => c.text).join("\n");
  assert.ok(unclear.includes(PEER_MODEL_UNCLEAR), "the unclear note still shows when rows are loaded");
  const none = (await repoRpc("tools/call", { name: "epic_audit", arguments: SAAS_INPUT })).content.map(c => c.text).join("\n");
  assert.ok(!none.includes(LABEL) && !none.includes(PEER_MODEL_UNCLEAR), "no rows, no line and no note");
});
