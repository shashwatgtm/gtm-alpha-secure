# GTM Alpha release check, 23 Dec 2026 (read only)

- Repository: shashwatgtm/gtm-alpha-secure
- Base commit: `91122930525d20cff21b0c56ec5798bb440d6b35` (origin/master was at this commit when the check began)
- Branch: `claude/release-check-gtm-alpha-secure-20261224`
- Package: `@shashwatgtmalpha/gtm-alpha-mcp-server` 1.3.24
- Runtime: Node v22.24.0, npm 10.9.9, Linux (Claude Code cloud)
- Scope: no code changed. This report is the only file committed. netlify, deploy, publish, release, tag and pull request were never run.

## 1. Commands and exit codes

| # | Command | Exit | Note |
|---|---------|------|------|
| 1 | `git fetch origin master` | 0 | |
| 2 | `git rev-parse origin/master HEAD` | 0 | both `91122930525d20cff21b0c56ec5798bb440d6b35` |
| 3 | `git checkout -b claude/release-check-gtm-alpha-secure-20261224` | 0 | |
| 4 | `npm ci` | 0 | 1061 packages added in 22 s. No network block. npm audit: 7 findings (2 low, 1 moderate, 3 high, 1 critical) |
| 5 | `npm run build` (`node scripts/build-site.mjs`, the same as the netlify.toml build command) | 0 | site/ has 75 files. Rewrote the tracked file `site/version.json` (commit and built_utc) |
| 6 | `npm test` (`node --test tests/*.test.mjs`) | 0 | 5768 tests: 5764 pass, 0 fail, 4 skipped |
| 7 | Dist check: package.json has no `check:*` script. The closest equivalent, used by `.github/workflows/release-tools-verification.yml`, was run: `HELIX_PROFILE=current WAVE_PAYLOAD=meta WIDGET_UI_DOMAIN=off node scripts/verify-small-build.mjs` | **1** | `AssertionError: node_modules/minimatch` expected `11.0.1`, actual `11.0.12` (scripts/verify-small-build.mjs:16). The script stops before it builds anything. See fix F1 |
| 8 | `rmdir .lane-b-build` | 0 | removed the empty folder that step 7 created |
| 9 | `node <scratch>/probe.mjs`, first run (MCP client over stdio to `node bin/cli.js`, plus the same handler in process for resources/*) | 0 | |
| 10 | `node <scratch>/probe.mjs`, second run with a full epic_audit input | 0 | |
| 11 | `npm run build` (second build) | 0 | |
| 12 | `node <scratch>/probe.mjs` (after the second build) | 0 | tools/list `_meta` the same as before the second build |
| 13 | `git checkout -- site/version.json` | 0 | the working tree is clean again, apart from this report |
| 14 | `npm audit --omit=dev` | 1 | production tree: 2 findings: hono 4.13.18 low (through @modelcontextprotocol/sdk) and semver 7.8.5 moderate (through @netlify/blobs > @netlify/dev-utils) |
| 15 | `git log -S'ui://'` and `git log -S'outputTemplate'` | 0 | no matches anywhere in history |

No step was blocked by network access.

## 2. Tests

- `npm test`: **5768 tests, 5764 passed, 0 failed, 4 skipped**, 0 cancelled, about 47 s.
- Failing tests: none.
- The 4 skips are guarded tests for tools this server does not have (they belong to other Helix servers):
  - 40S2-3, `# SKIP no content_repurposer here`
  - 40S2-4, `# SKIP no proposal_section_writer here`
  - fix round (IMPACT auditor F1), `# SKIP no impact_full_audit here`
  - fix round (CRAFT GTM auditor F2), `# SKIP no content_repurposer here`
- Dist check (`scripts/verify-small-build.mjs`): **failed**. First error line: `AssertionError [ERR_ASSERTION]: node_modules/minimatch` (expected `11.0.1`, actual `11.0.12`). The script's hard-coded version is out of date: commit 38fc666 pinned minimatch to 11.0.12 in package.json `overrides` and in the lockfile, and the verifier was not updated. This failure comes from the check script. It says nothing about the code that ships.

## 3. Tool list and every stated count

The server was started over stdio with `node bin/cli.js` (README Option 3, the npm `start` script) and called with the MCP SDK client. serverInfo was `gtm-alpha-mcp-server` 1.3.24, with capabilities `{ tools: {} }` only. The in-process HTTP handler (`netlify/functions/mcp-sse.js`, the code behind `/mcp`) returned the same list.

**tools/list: 3 tools**: `gtm_consultation`, `epic_audit`, `generate_roadmap`.

| Where | Statement | Matches 3 / the names? |
|-------|-----------|------------------------|
| Public figure for GTM Alpha | 3 tools | yes |
| README.md:82-86 | table of 3 tools, the same names | yes |
| TESTING.md:9 | "provides 3 tools" | yes |
| api-docs.html:7, 14, 22, 149, 663, 668 (and site/ copy) | "the three tools", "All three tools" | yes |
| integration.html:359, 472, 555 (and site/ copy) | "three tools" | yes |
| index.html:209 | "three read-only tools" | yes |
| faq.html:238, 422 | "The three GTM Alpha tools" | yes |
| pricing.html:206, 673 (and site/ copy) | "All three tools" | yes |
| llms.txt:7 (and site/ copy) | "The three MCP tools" | yes |
| gemini-functions.json | 3 functions, the same names | yes |
| assistant/tool-next.json (and site/ copy) | GTM Alpha entries: the same 3 names | yes |
| tests/fixtures/release-production-tools.json | 3 tools | yes |
| manifest.json | no `tools` list (keys: name, version, description, author, license, repository, runtime, entry) | no count stated, so nothing to compare |
| server.json | no tool list | no count stated |
| glama.json | file not present | n/a |
| public/ | folder not present (pages are at the root and in site/) | n/a |
| llms.txt:64 | "52 tools … 89 in all": the whole Helix catalogue, not GTM Alpha | not a GTM Alpha count |
| openai-gpt-actions.json, openapi.yaml | REST API (`runEPICAudit`), not the MCP tool list | n/a |

**Mismatches: none.**

## 4. Calling each tool once (over stdio)

| Tool | Input (source) | Result | First line |
|------|----------------|--------|------------|
| `gtm_consultation` | `{company_name:'Test service', gtm_challenge:'Validate a second sales team', business_model:'services', acv_usd:24000, deal_cycle_days:90, tam_accounts:2500, current_channels:'Buyer referrals'}` (tests/overnight-consultation.test.mjs:6) | pass (isError false, structuredContent present) | `**Consultation:** GTM Alpha Free EPIC audit` |
| `epic_audit` | `{challenge:'Review the first sales motion', business_stage:'series-b', acv_usd:24000}` (tests/field-evals.test.mjs:127) | pass (isError false, structuredContent present) | `## Rubric scores` |
| `generate_roadmap` | `{primary_focus:'E', timeframe:'90-day'}` (tests/round4-owner-quality.test.mjs:5) | pass (isError false, structuredContent present) | `**Timeframe:** 90-day` |

No tool needs a key or the network. A first epic_audit call with the minimal test input `{challenge:'x'.repeat(4000)}` (tests/api.test.mjs) also returned isError false, with a request for the business stage, ACV and other inputs.

## 5. Panels

**No panels.**

- None of the 3 tools in tools/list has `_meta`, so there is no `_meta.ui.resourceUri` and no `_meta['openai/outputTemplate']`. No tools/call result has `_meta`.
- `initialize` advertises only `tools`. `resources/list`, `resources/templates/list` and `resources/read` return `-32601 Method not found` (from both the stdio server and the hosted handler code).
- The code keeps no legacy or alias addresses. `ui://`, `outputTemplate`, `resourceUri` and `text/html+skybridge` appear nowhere in the source (outside node_modules) or anywhere in git history.

| Address | resources/read | Mime type | Build hash or changing part |
|---------|----------------|-----------|-----------------------------|
| none | n/a | n/a | n/a |

Panel addresses checked: 0. Failed: 0. With a build hash: 0.

**Comparing the two builds:** tools/list `_meta` was the same after both builds (null for all 3 tools), so no panel address changed or could change. In site/, between the two builds, only `version.json` differed (built_utc). The other 75 files were byte-identical. The failure seen on the other Helix servers ("Unknown result resource" after a redeploy) cannot happen here.

## 6. Proposed fixes (none applied)

- **F1. Update the out-of-date dist check.** File: `scripts/verify-small-build.mjs` (line 16). Why: it asserts minimatch `11.0.1`, but package.json `overrides` and package-lock.json pin `11.0.12` (commit 38fc666). The check fails before it builds anything, so the release-tools verification workflow cannot pass. Read the expected version from `package.json` `overrides.minimatch` instead of hard-coding it.
- **F2. Stop the build from leaving the tree dirty.** Files: `.gitignore`, the tracked `site/` folder (76 files), and possibly `scripts/build-site.mjs`. Why: `.gitignore` lists `site/`, but the folder is tracked, and every `npm run build` rewrites `site/version.json` (commit and built_utc). Either untrack site/ (`git rm -r --cached site`) so that only Netlify builds it, or write version.json only in CI or when `COMMIT_REF` is set.
- **F3. Patch the production dependency advisories.** Files: `package.json`, `package-lock.json`. Why: `npm audit --omit=dev` reports hono 4.13.18 (low, through @modelcontextprotocol/sdk) and semver 7.8.5 (moderate ReDoS, through @netlify/blobs). Raise them through overrides or upstream bumps. The 5 other findings (vite critical, tar, ws, es-toolkit high, fastify low) come only through devDependencies (netlify-cli, inspector) and do not ship.
- **F4 (optional). Give the bundle manifest a tool list.** File: `manifest.json`. Why: it has no `tools` array, so it states no tool count. Adding the 3 names would let a future check compare the manifest with tools/list. No panel fix is needed, because the server serves no panels.
