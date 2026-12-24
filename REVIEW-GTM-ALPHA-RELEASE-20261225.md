# GTM Alpha combined release V2 recheck, 25 Dec 2026

Read only review of shashwatgtm/gtm-alpha-secure `claude/gtm-alpha-release-20261225`.

* Head reviewed: `0f11356babda40b9394b622ba24ad7b99d527b53` (recorded at start, 23:10 UTC on 24 Dec 2026).
* Base: master `494ed0512dad559b1966637230137c72dec490c3`.
* Earlier reviews read with git show: `e7a4f034` (QA fixes, READY WITH MINORS, 7 minors) and `f66580ba` (P3 V2, READY WITH MINORS, 2 minors).
* Nothing was merged, tagged, deployed or submitted. No netlify command or deploy script was run. The private Helix data package was not opened. Only this report branch was pushed.

## Verdict: NOT READY

| Severity | Count |
| --- | --- |
| BLOCKER | 0 |
| MAJOR | 1 |
| MINOR | 0 |

## Findings

| Id | Severity | Check | Finding |
| --- | --- | --- | --- |
| M1 | MAJOR | 1 Merges, 5 Parity | The npm package built from the head cannot start. `netlify/functions/mcp-sse.js` now has a static `import ... from "../lib/peer-nrr.js"` (line 17), but `package.json` is kept byte identical to 494ed051 (as the brief requires), so its `files` list does not contain `netlify/lib/peer-nrr.js`. Reproduced: `npm pack` at the head gives a tarball with no peer-nrr file; importing `netlify/functions/mcp-sse.js` from the unpacked package, or running `bin/cli.js` (which imports it), fails with `ERR_MODULE_NOT_FOUND ... netlify/lib/peer-nrr.js`. The same steps at 494ed051 import cleanly. The merge commit 2eed5344 states that the P3 package.json lines were left out, but not that this breaks the stdio package, and no test packs the module graph. The hosted site is not affected: verify-small-build bundles the functions from the repository and exits 0. Suggested fix that keeps package.json unchanged: load peer-nrr.js with a guarded dynamic import that fails closed to no peer line and no note, or move the peer line code into a module already in `files`; then add a test that every relative import reachable from `bin/cli.js` is in `package.json` `files`. |

## Precondition: PASS

`git log --graph 494ed051..0f11356b` shows exactly: `a99b7b4a` a --no-ff merge of `claude/gtm-alpha-qa-fixes-20261225` at `10148d0c` (both branch tips match `git ls-remote`), `2eed5344` a --no-ff merge of `codex/epic-peer-nrr-line-20261225` at `efe756d7`, then the minor commits `7747335a` (P3 m1), `58bcbaf7` (P3 m2), `73d25d89` (QA m1) and `0f11356b` (QA m6 and m7). First parent chain starts at 494ed051.

## 1. Merges: PASS except M1

* `a99b7b4a`: tree equal to `10148d0c` (`git diff 10148d0c a99b7b4a` is empty). No conflicts, as the message says.
* `2eed5344` (`git show --remerge-diff`): three conflicts, each resolved as its message says.
  * epic_audit inputSchema: the QA3 geography description (United States and Canada region) kept and the P3 business_model field added after current_channels. Both kept.
  * tools/call: QA `typedFocus` (ALIAS) and P3 `modelSent` both kept; P3 `loadPeerRows` and `handleToolCall(..., modelSent)` followed by the QA `regionText` and `chosenRegionLine` (QA18) lines. Both kept.
  * `tests/fixtures/field-eval-contract.json`: gtm_consultation and generate_roadmap digests equal the QA side; epic_audit regenerated for the merged schema. Cited to its cause in the message.
  * package.json: the P3 lines (peer-nrr.js in `files`, `build:peer-nrr`, `check:peer-nrr-private`) were left out, cited in the message. This is the cause of M1.
* Regenerated files in the minor commits are cited: 7747335a (`netlify/lib/verticals.js` from `src/verticals.ts`), 73d25d89 (`netlify/lib/region-scope.js` from `src/region-scope.ts`), 58bcbaf7 (release-production-tools.json, regions-baseline.json, field-eval-contract.json from tools/list). Running `node scripts/build-regions.mjs` at the head leaves the tree unchanged, so the generated files match their sources.
* Nothing else added: the release adds no files beyond the two source branches and the minor commits listed above.

## 2. Minors closed: PASS

Each fix test was run against the parent of its commit (test file from the commit, code from the parent).

| Minor | Commit | Test fails before | Result at head |
| --- | --- | --- | --- |
| QA m1 Canada mapping | 73d25d89 | yes, 9 of the 10 new tests (Toronto already passed) | The ten provinces, three territories, Toronto, Vancouver, Montreal, Calgary, Ottawa, Edmonton, Winnipeg, Quebec City, Halifax, Mississauga and "Canadian" read as united_states; names shared with a US place left out. Probe "Ontario and Texas": one region rule "United States and Canada" (I +1), one "United States · Texas" section marked US only, one Canada section. "Vancouver" gets no region question. |
| QA m6 and m7 | 0f11356b | wording only, no test (the brief groups them as one item) | QA-FIXES-REPORT.md now lists the extra files in 91122930..494ed051 and the pulled in next month step. LISTING-QA1-PROPOSED.md says 494ed051 already refused Establish, Position and Convert, and that only the renames fix QA1. Nothing submitted. |
| P3 m1 seller sentence | 7747335a | yes (test file fails to load: `PEER_MODEL_UNCLEAR` missing) | `sellerBilling` reads a model only from a seller subject sentence with a charging verb. 20 probes: buyer first, buyer after, "their customers pay", "we sell to payment firms that charge our merchants", product noun only ("We build SaaS for clinics", "subscription box", "cut their SaaS subscription costs") and two models all give no model; "We charge a monthly subscription per seat" gives saas. With rows loaded and no clear model, the answer shows `peer range not shown: business model unclear` and no range. |
| P3 m2 description | 58bcbaf7 | yes (1 of 89) | The description says it picks the peer line and counts as business context in the completeness check. Scores byte identical to 494ed051 (see 5). |

## 3. Byte identity with 494ed051: PASS

* `scripts/matcher-pin.mjs`, `package.json`, `package-lock.json`: `git diff --quiet` with 494ed051, identical.
* Origin allowlist: the `ALLOWED_ORIGINS` block through `corsHeadersFor`, and the every response CORS wrapper block, are textually identical to 494ed051; `config.path` is `["/mcp", "/mcp-sse"]` at both; no added or removed line in the diff mentions origin, CORS or Access-Control. netlify.toml and api.js unchanged.

## 4. Privacy: PASS (103 branches)

`git ls-remote --heads origin` lists 103 branches; each was fetched by exact name.

* Over the whole history of all 103 branches: no path named helix-data-v1.json or its .sha256, nothing under `netlify/lib/generated/`, no peer-nrr-rows file.
* At every tip, the only JSON shaped like the package (`pmf_benchmarks`, `population_line`, `short_population`) is `tests/fixtures/peer-nrr-synthetic-package.json` (on 4 branches). Its only version in history (3c51ffb1) has repo starting "SYNTHETIC stand in for tests", every source cite starting "Synthetic" and all 51 rows with every cell starting "syn ".
* No file on any tip carries the generated module header. `node scripts/check-peer-nrr-private.mjs 494ed051` at the head: RESULT PASS (value scan skipped by design, no package here).

## 5. Parity: PASS

Corpus of 665 calls from the repo fixtures (regions-baseline cases and referral, round5-reader-cases, run21-subtype-table rows with and without stage, field-eval-cases, release-field-facts, run40s-old-echo-inputs, field-eval-booking, roadmaps E, P, I, C for 30, 60, 90 days and default), network blocked, run at 494ed051, 10148d0c, efe756d7 and the head.

* Scores: 566 calls carry scores; all equal 494ed051, with peer rows absent and with the synthetic rows loaded.
* Answers, rows absent (production state, no generated module): head equals the QA tip 10148d0c on all 665 answers and structured results; efe756d7 equals 494ed051 on all 665. So every difference from 494ed051 is a reviewed QA finding.
* Answers, synthetic rows loaded: 314 epic_audit answers differ from the QA tip, all only by the added line `peer range not shown: business model unclear` (the P3 unclear note); none gains a range line. No other difference.
* Not covered by the answer corpus: the stdio package, see M1.

## 6. Tests, audit, build: PASS

| Commit | Tests | Pass | Fail | Skipped |
| --- | --- | --- | --- | --- |
| 494ed051 | 5,859 | 5,855 | 0 | 4 |
| 10148d0c (QA) | 5,894 | 5,890 | 0 | 4 |
| efe756d7 (P3) | 5,943 | 5,939 | 0 | 4 |
| 0f11356b (head) | 5,994 | 5,990 | 0 | 4 |

Every test name that passes on either source branch passes at the head, except two renamed by reviewed changes: the 494ed051 test "Canada and Mexico are outside the served regions" (replaced by QA3, 88a9c446) and "a challenge whose only charging words belong to the buyer prints no line" (now "prints the note, never a line", P3 m1). `npm audit` and `npm audit --omit=dev`: 0 vulnerabilities. `node scripts/verify-small-build.mjs`: exit 0, production_deployment_performed false. `git status` clean after restoring `site/version.json` and removing `.lane-b-build/`, which the test and build runs write (the same happens at 494ed051).

## 7. Hygiene: PASS

* No secrets or keys in the added lines; no client or prospect names (placeholders only, such as Acme and Northwind Labs in tests).
* No em or en dashes in added lines or in any of the 1,330 answers; the only exclamation marks in answers are escaped echoes of fixture inputs (a "Hello world" probe and an HTML comment probe), the same at 494ed051. The new note has no dash or exclamation mark (tested).
* Every commit new in the release (the two merges and four minor commits) ends with `[skip netlify] [skip ci]`. Source commit 5333b88e has the trailer before its Co-Authored-By lines; it was accepted in f66580ba and is not new here.
* gtm-claude-skills is outside this session's repository scope and was not read; no commit or ref in this repository points to a push there.

## Notes

* With rows loaded, the unclear note shows on 314 of the 385 fixture epic_audit calls, because most inputs do not state how the seller charges. This is the rule as specified; the owner may want to see it before building with the real package.
* QA minors m2 to m5 (skill repository) and m4 (owner decision) are outside this repository and were not rechecked.
