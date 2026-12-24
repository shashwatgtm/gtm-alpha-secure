# GTM Alpha release recheck 2 (M1), 25 Dec 2026

Read only review of shashwatgtm/gtm-alpha-secure `claude/gtm-alpha-release-20261225`.

* Head reviewed: `d1d1dc6c716d5a6c5072716cac43651b943b8874` (recorded at start, 23:40 UTC on 24 Dec 2026).
* Previous recheck: `0f11356babda40b9394b622ba24ad7b99d527b53`, report `REVIEW-GTM-ALPHA-RELEASE-20261225.md` on `claude/gtm-alpha-release-review-20261225` at `574d284e` (read with git show): NOT READY, one MAJOR (M1).
* Base for byte identity and tools: master `494ed0512dad559b1966637230137c72dec490c3`.
* Nothing was merged, tagged, deployed, published or submitted. No netlify command or deploy script was run. The private Helix data package was not opened. Only this report branch was pushed.

## Verdict: READY

| Severity | Count |
| --- | --- |
| BLOCKER | 0 |
| MAJOR | 0 |
| MINOR | 0 |

## Findings

| Id | Severity | Check | Finding |
| --- | --- | --- | --- |
| M1 | CLOSED | 1 | The packed npm package installs, starts and answers initialize, tools/list and tools/call over stdio. `netlify/lib/peer-nrr.js` is now a guarded dynamic import that fails closed. |
| N1 | INFO | 1 | tools/list from the package has the same three tools, in the same order, as 494ed051 (gtm_consultation, epic_audit, generate_roadmap). The full tool JSON is byte identical to 0f11356b and to the hosted head. It differs from 494ed051 only in the input schema changes already reviewed in the release (QA geography and business_stage wording, the generate_roadmap primary_focus aliases, and the P3 business_model field on epic_audit). Not a finding. |
| N2 | INFO | 5 | `npm test` and `verify-small-build` rewrite the tracked `site/version.json` (commit and build time) and leave `.lane-b-build/`. This is build output and happens at 0f11356b too. Restored after the run; `git status` was then clean. |

## Precondition: PASS

`git log 0f11356b..d1d1dc6c` shows one commit, `d1d1dc6c` "Release recheck M1: guarded peer-nrr import so the npm package starts", whose parent is 0f11356b. It is the M1 fix and its test, nothing else.

## 1. M1 closed: PASS

* `npm pack` at the head gives `shashwatgtmalpha-gtm-alpha-mcp-server-1.3.24.tgz`. Installed into a fresh temporary folder with `npm install <tarball>`; the installed package has no `netlify/lib/peer-nrr.js`, as expected from the unchanged `files` list.
* A stdio client started the installed `bin/cli.js`: initialize answered `gtm-alpha-mcp-server` 1.3.24, tools/list returned three tools, and a tools/call of epic_audit answered with no error, nothing on stderr, no peer line and no unclear note.
* Tools: names and order equal 494ed051; full JSON equals 0f11356b (see N1).
* Import walk from `bin/cli.js` (static, dynamic and require, transitive): 20 files reachable. Every relative import is in `package.json` `files` except two, both guarded: `mcp-sse.js` imports `../lib/peer-nrr.js` with `try { await import(...) } catch { peerModule = false; }` and, when that fails, epic_audit sets no peer line and no note; `peer-nrr.js` imports `./generated/peer-nrr-rows.js` inside try/catch that falls back to no rows. Bare imports are `@modelcontextprotocol/sdk`, `@netlify/blobs` (both dependencies) and `node:` builtins.
* The new test `tests/m1-npm-package.test.mjs` run against 0f11356b code: 2 of 4 fail ((a) reachability and (b) packed stdio start), so it catches M1. All 4 pass at the head.

## 2. Hosted path unchanged: PASS

Corpus of 1,145 tools/call requests built from the repo fixtures (regions-baseline cases and referral, round5 reader cases for both tools, the 131 run21 rows with and without stage, with a charging sentence and with an explicit business_model, release field facts, run40s old echo inputs, field-eval booking, roadmaps for E, P, I, C, aliases and a refused value at each timeframe, and each business_model). Run through the hosted handler at 0f11356b and at the head, network blocked, once with no rows and once with the synthetic rows built from `tests/fixtures/peer-nrr-synthetic-package.json` by `scripts/build-peer-nrr.mjs` (identical at both commits).

* No rows: 1,145 of 1,145 responses byte identical; no peer line and no note at either commit.
* Synthetic rows: 1,145 of 1,145 responses byte identical; the peer line appears in 400 responses and the unclear note in 345 at both commits.
* Hosted bundle: `verify-small-build` bundles `mcp-sse` with esbuild, and the bundle contains `netlify/lib/peer-nrr.js` and `netlify/lib/generated/peer-nrr-rows.js` (an empty ROWS stand in from the ignored build folder) as lazy modules, so the dynamic import resolves inside the deployed function.

## 3. Byte identity with 494ed051: PASS

`git diff --quiet 494ed051 d1d1dc6c -- package.json package-lock.json scripts/matcher-pin.mjs` is empty. The diff of `netlify/functions/mcp-sse.js` against 494ed051 adds or removes no line mentioning origin, CORS, Access-Control or path; `config.path` is still `["/mcp", "/mcp-sse"]`. The 0f11356b..head diff does not touch the allowlist block.

## 4. Nothing else: PASS

`git diff --stat 0f11356b..d1d1dc6c`: `netlify/functions/mcp-sse.js` (19 lines: the static import replaced by `loadPeerModule`, `handleToolCall` reading the loaded module, the tools/call line awaiting it) and the new `tests/m1-npm-package.test.mjs` (236 lines). No other file.

## 5. Tests, build, audit, privacy, status: PASS

| Commit | Tests | Pass | Fail | Skipped |
| --- | --- | --- | --- | --- |
| 0f11356b (previous report) | 5,994 | 5,990 | 0 | 4 |
| d1d1dc6c (head) | 5,998 | 5,994 | 0 | 4 |

The four added tests are the M1 tests; nothing that passed at 0f11356b fails.

* `node scripts/verify-small-build.mjs`: exit 0, `production_deployment_performed: false`.
* `npm audit` and `npm audit --omit=dev`: found 0 vulnerabilities.
* `node scripts/check-peer-nrr-private.mjs` (and with 494ed051): RESULT PASS; value scan skipped by design, no package here.
* `git status --porcelain`: clean after restoring build output (N2).

## 6. Hygiene: PASS

* Added lines: no secrets or key shaped strings, no em or en dashes, no exclamation marks outside code negation. No user visible text added; the new strings are code comments and test messages. Test inputs use placeholder names (Northwind Labs, Acme), not client or prospect names.
* Commit message of d1d1dc6c ends with `[skip netlify] [skip ci]` and has no dashes as punctuation or exclamation marks.
* gtm-claude-skills: no branch there is named for this release or the M1 fix (13 heads listed).

[skip netlify] [skip ci]
