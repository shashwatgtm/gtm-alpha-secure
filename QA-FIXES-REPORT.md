# GTM Alpha QA fixes, 25 Dec 2026

DONE, on branches only. Nothing was merged, deployed, tagged or submitted. Every commit ends with [skip netlify] [skip ci].

| Repo | Base (checked before and after, unmoved) | Branch |
| --- | --- | --- |
| shashwatgtm/gtm-alpha-secure | master 494ed051 | claude/gtm-alpha-qa-fixes-20261225 |
| shashwatgtm/gtm-claude-skills | main a4624e95 | claude/gtm-motion-picker-qa-fixes-20261225 |

Source of findings: branch claude/plugin-qa-20261224, qa/plugin-qa-20261224/REPORT.md and findings.json (QA1 to QA25). That review was run on master 91122930. The four commits from 91122930 to 494ed051 change the origin allowlist (mcp-sse.js), the matcher pin, the overrides and the lock file, and also add AUDIT-FIX-20261224.md, two test files (tests/matcher-pin.test.mjs and tests/security-origin-allowlist.test.mjs) and a change to scripts/verify-small-build.mjs. None of them changes answer code, so every finding still applied.

## Fault rows branch check (done before fixing)

Branch claude/gtm-alpha-secure-fault-rows-20261224 (6e728e82) is one commit. It fixes fault rows L01-002 (typed geography) and L01-026 (deal cycle in the challenge, business model). It does not fix QA2, QA3, QA4, QA17, QA23 or QA24, so nothing was cherry-picked and all six were fixed fresh.

Proof command: node qa/qa-fixes-20261225/probe-six-findings.mjs <tree>

| Tree | QA2 | QA3 | QA4 | QA17 | QA23 | QA24 |
| --- | --- | --- | --- | --- | --- | --- |
| fault rows 6e728e82 (worktree) | fault | fault | fault | fault | fault | fault |
| master 494ed051 (worktree) | fault | fault | fault | fault | fault | fault |
| this branch | fixed | fixed | fixed | fixed | fixed | fixed |

Merge note: the fault rows commit and QA18 both replace the "Which region applies" question near the reply in mcp-sse.js, so a later merge of both needs a hand merge there.

## Findings

Proof for every server fix: node --test tests/qa-fixes-20261225.test.mjs (35 named tests, one block per id; result 35 pass, 0 fail).

| Id | Status | Commit | Proof and result |
| --- | --- | --- | --- |
| QA1 | prepared, needs owner yes to submit | 93c16024 | No listing or submission file is in either repo (the 1.4.1 package is held by the owner). The renames and the new default prompt are written in qa/qa-fixes-20261225/LISTING-QA1-PROPOSED.md. Not submitted. |
| QA2 | fixed | ffcdf708 | QA2 tests: 30 days uses only the first month steps, 60 days the first two months, 90 days all three; no phase is empty for any business model. When a business model leaves fewer than three steps in the window, a step from the next month is pulled in to fill a phase (for example the 30 day P plan for connectivity includes "Launch optimized onboarding flow with progressive disclosure"), and the answer does not say so. 3 pass. All 8 pinned 90 day hashes unchanged. |
| QA3 | fixed (owner decision) | 88a9c446 | QA3 tests: Canada and Toronto score as the United States and Canada region (same I +1 as the US; Mexico stays outside); the schema names the region and says its country notes are US only; US notes sections start "US only: ..."; the Canada section says no United States note applies to Canada. 3 pass. |
| QA4 | fixed | ffb504db | QA4 test: with no company name the line says "this purchase", never the challenge. 1 pass. |
| QA5 | fixed (skill) | 6c64340 | A search of gtm-motion-picker/SKILL.md for em dashes, en dashes and spaced hyphens finds none. |
| QA6 | fixed (skill) | cc9c979 | Clustering and hybrid notes now use the server wording; 60% and 10+ labelled "(Example figure: replace with your own)"; no prediction. |
| QA7 | fixed (skill) | 1a913a6 | Geography block now lists the server regions and rules, with United States and Canada as one region and US only notes. Worked example rechecked with scoreEpic: E10 P5 I5 C5. |
| QA8 | fixed (skill) | 6bd8c35 | Tie rule is the server's fixed order (E, P, C, I; E, C, I, P with no self serve). Worked example secondary corrected to Community-Led, matching scoreEpic. |
| QA9 | fixed (skill) | 2d5fbbf | No NRR estimate. Only a band the user states plainly, labelled as the user's answer; otherwise skipped and preliminary, as the server does. |
| QA10 | fixed (skill) | 9b60587 | SKILL.md and references/operating-principles.md say web search is in Claude Code's toolset, and that without a search tool the claim is marked unverified, never called verified. |
| QA11 | fixed (skill) | 8218e51 | Enrichment claim removed; link is https://gtmhelix.com/tools/gtm-alpha/. |
| QA12 | fixed in the skill (skill) | 52776f2 | Crunchbase and Wikipedia moved out of Tier 1 in SKILL.md. Open for the owner: the shared operating-principles.md Rule 4 still lists them under Tier 1. |
| QA13 | fixed (skill) | b06cad2 | Budget, hiring and team triggers removed; a "Not for" line added. |
| QA14 | fixed | ac6368c2 | QA14 test: no empty "Warnings" or "Skipped adjustments" heading. 1 pass. |
| QA15 | fixed (server and skill) | dfda96e5; skill 095964c | QA15 test: score labels are Ecosystem and ABM, Product-Led Growth, Inbound and Outbound, Community-Led. 1 pass. The skill uses the same four names. |
| QA16 | fixed | 172c5c52 | QA16 test: the roadmap line reads "Region notes: this roadmap does not use your country. ..." 1 pass. |
| QA17 | fixed | 7561ca73 | QA17 test: "United States" gives "Geography read as United States and Canada."; aliases such as us_eu keep the full note. 1 pass. |
| QA18 | fixed | 67d3b4db | QA18 test: with a geography given (global, a region or other), the answer never asks which region applies. 1 pass. |
| QA19 | fixed | b6558e3f | QA19 test: the hiring sentence appears only for a hiring or sales capacity question. 1 pass. |
| QA20 | fixed | 5cc29d5f | QA20 test: "Industry cap: the rubric caps P at 4 for logistics tech, even with a self serve tier"; scores unchanged. 1 pass. |
| QA21 | fixed | a744d949 | QA21 test: PRIVACY.md says the day only, as privacy.html and usage-count.js do. 1 pass. |
| QA22 | not in this repo | none | A gtmhelix.com page change for the site window: link "#4" to the 19 Dec 2026 daily leaderboard. Not changed here. |
| QA23 | fixed | 501bf16d | QA23 test: one stage list in both schemas and the refusal, and every word in it is read by stageRow. 1 pass. |
| QA24 | fixed | b26b33b9 | QA24 test: no "Epic detail" section in the text; epic_detail kept in structuredContent. 1 pass. |
| QA25 | confirmed by the QA report, not in this repo | none | No mcp.json is in either repo. The QA report verified auth type "none" in the held 1.4.1 package. No change. |
| ALIAS | fixed | 1ece9911 | 16 alias tests, 1 description test, 1 refusal test, 18 pass. Table below. |

## generate_roadmap primary_focus aliases

Read without regard to case, spaces or hyphens. The answer starts with the reading, for example "Read PLG as P, Product-Led Growth." Any other value is refused with this list named. structuredContent for an alias equals the exact letter. Exact E, P, I and C answer byte for byte as before.

| Letter | Motion | Accepted aliases |
| --- | --- | --- |
| E | Ecosystem and ABM | ecosystem, ecosystem and abm, ecosystem led, ecosystem led growth, abm, partner led |
| P | Product-Led Growth | product led, product led growth, plg |
| I | Inbound and Outbound | inbound and outbound, inbound outbound, inbound, outbound |
| C | Community-Led | community, community led, community led growth |

Refused, for example: Establish, Position, Convert, Z, sales led.

## Tests

| | Tests | Pass | Fail | Skip |
| --- | --- | --- | --- | --- |
| Before (494ed051) | 5859 | 5855 | 0 | 4 |
| After (this branch) | 5894 | 5890 | 0 | 4 |

No passing test was lost. Comparing the names of passing tests before and after shows one name gone: the region scope test "US, United States and North America mean the US only; Canada and Mexico are outside the served regions". It encoded the old Canada rule. It was kept and renamed to the new rule ("US, United States, North America and Canada are the United States and Canada region; Mexico is outside the served regions") and it passes. In the same file, "Canada and India" now reads as global, as any two served regions do.

Pinned fixtures regenerated, each in the commit of its finding, for owner review:
1. tools/list contract (release-production-tools.json, regions-baseline.json contract, field-eval-contract.json digests): QA23, QA3 and ALIAS change schema text. production_commit is kept, and description_update names each change with "needs owner review".
2. regions-baseline.json case texts: QA24, QA14 and QA15. Each diff was checked as removals or renames only, with structuredContent identical.
3. lane-b-11-roadmap-hashes.json: QA2 (16 hashes for 30 and 60 days; the 90 day hashes were unchanged) and QA16 (all 24, the region line is in every answer).

## Audit and guard results

1. npm audit: found 0 vulnerabilities. npm audit --omit=dev: found 0 vulnerabilities.
2. node scripts/verify-small-build.mjs: exit 0 (site/version.json, which the run rewrites, was restored and not committed).
3. Byte identical to 494ed051: scripts/matcher-pin.mjs, package.json and package-lock.json (git diff 494ed051 is empty for all three; overrides identical). The origin allowlist block (ALLOWED_ORIGINS, corsHeadersFor, the handler wrapper and config.path for /mcp and /mcp-sse) hashes the same at 494ed051 and at this branch (sha256 e33b1172...).
4. Both repos are public: no client or prospect names, keys or private data were added. Test inputs are generic descriptions. "thought leadership" is unchanged wherever it appears.

## Skill evals

gtm-claude-skills has no eval suite (no eval or test files in the repo), so none could be run. The skill's worked example was rechecked against the server scorer (scoreEpic) instead: E10 P5 I5 C5, primary Ecosystem and ABM, secondary Community-Led, as the corrected example states.

## Needs the owner

1. Review and say yes to release. An Opus review is frozen separately.
2. QA1: copy the prepared renames into the 1.4.1 package and say yes before any submission.
3. QA22: the gtmhelix.com page, in the site window.
4. QA12: decide whether the shared operating-principles.md Tier 1 should drop Crunchbase and Wikipedia for all seven skills.
5. The converted skill copy inside the ChatGPT package (held by the owner) should receive the same skill fixes; it could not be seen here.
