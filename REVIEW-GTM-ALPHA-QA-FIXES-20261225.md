# Review: GTM Alpha QA fixes, 25 Dec 2026

Verdict: READY WITH MINORS. 0 blockers, 0 majors, 7 minors.

Read only release review. Nothing was merged, tagged, deployed or submitted, no netlify command or deploy script was run, master was not touched, and nothing was pushed to gtm-claude-skills. This file is the only change, on branch claude/gtm-alpha-qa-fixes-review-20261225, created from 10148d0c.

## Heads checked (before the review and again before this commit, none moved)

| Repo | Ref | Expected | Found |
| --- | --- | --- | --- |
| gtm-alpha-secure | master | 494ed0512dad559b1966637230137c72dec490c3 | same |
| gtm-alpha-secure | claude/gtm-alpha-qa-fixes-20261225 | 10148d0cbcc701630c0f8a04a71a3bd7bfadc5f6 | same, 16 commits on 494ed051 |
| gtm-claude-skills | main | a4624e95d7b482bb218f461db2f59e601438faa2 | same |
| gtm-claude-skills | claude/gtm-motion-picker-qa-fixes-20261225 | 095964cb2700bd322502da9a1f4f088c65523ea2 | same, 10 commits on a4624e95 |

Also read: claude/plugin-qa-20261224 at 80bef1b3 (REPORT.md, findings.json, tasks.md) and claude/gtm-alpha-secure-fault-rows-20261224 at 6e728e82.

## How it was checked

1. Both branches cloned into a scratch folder, each branch fetched by exact name. Worktrees for 494ed051, 10148d0c and 6e728e82. npm ci --ignore-scripts in each.
2. Full npm test at 494ed051 and at 10148d0c, passing test names compared.
3. A parity corpus of 762 tool calls was run in process against the handler at 494ed051 and at 10148d0c: the 3 regions-baseline cases and its referral case, the 3 round5 reader cases, the field-eval booking case, the 10 QA tasks from tasks.md, a matrix of 2 scoring tools by 18 geography values (all 8 enum values plus Canada, United States, US, North America, Mexico, Germany, Brazil, UK, India and none) by 4 industries by self serve true and false by 2 stages, 28 challenge only cases naming Canada, Toronto, Mexico, the United States, India or hiring, 128 roadmap calls (4 letters by 4 timeframes by 8 business models) and 12 primary_focus values. Scores, structuredContent and text were compared, and every change was classified.
4. The fixture dependent test files (lane-b-11-roadmaps, lane-p-vendor, region-integration, release-answer-structure, release-contract, release-field-scenarios, release-software-matrix, region-scope-20261204, tool-titles, and qa-fixes-20261225 once it exists) were run at each of the 16 commits. All pass at every commit (554 rising to 586, 0 fail), so each regenerated fixture lives in the commit of its finding.
5. The branch's own probe (qa/qa-fixes-20261225/probe-six-findings.mjs) was run against 494ed051, 6e728e82 and 10148d0c.
6. The skill was read in full at both commits; its region list, tie order and worked example were run through the server's readGeo and scoreEpic.

## Findings table

| Id | Status on review | Commit | Checked against QA evidence and suggested fix |
| --- | --- | --- | --- |
| QA1 | prepared only, needs owner yes to submit | 93c16024 | Adds only qa/qa-fixes-20261225/LISTING-QA1-PROPOSED.md, marked "needs owner yes to submit". The renames and default prompt 3 are word for word the QA suggested fix. No listing file exists in either repo, so nothing else could change. See minor m7. |
| QA2 | fixed | ffcdf708 | 30 day plans hold only the days_30 steps, 60 day plans days_30 and days_60, 90 day plans all three, split in order across the three phases. Reproduced: the 30 day E plan no longer has "Scale ABM approach" or "Launch partner enablement program". No 90 day or default plan changed in the corpus; the QA2 commit touches 16 hashes, none for 90 days. See minor m6. |
| QA3 | fixed (owner decision) | 88a9c446 | Checked in full under QA3 below. |
| QA4 | fixed | ffb504db | Both tools pass the company name only; with none the line reads "ask the buyer who approves this purchase." Reproduced with the T5 challenge. |
| QA5 | fixed (skill) | gtm-claude-skills 6c64340 | SKILL.md at 095964cb has 0 em or en dashes (11 at a4624e95), 0 spaced hyphens and 0 exclamation marks. The output template now uses full stops and "preliminary: rerun when you have [missing data]". An explicit no dash rule was added to the output format. |
| QA6 | fixed (skill) | cc9c979 | The clustering text is the server note word for word (epic-advanced.js:372), with no "early stage" and no prediction. The hybrid note matches epic-advanced.js:360 with "(Example figure: replace with your own)". The cluster test (highest minus lowest 2 or less) matches line 369. |
| QA7 | fixed (skill) | 1a913a6 | 53 place names in the skill's geography block were run through readGeo: 0 mismatches. Includes United States and Canada as one region with US only notes, the one I +1 for US, UK and Western Europe together, two other regions read as global, and the outside line using SERVED_REGIONS text. |
| QA8 | fixed (skill) | 6bd8c35 | Tie order E, P, C, I, and E, C, I, P with no self serve, as epic-advanced.js. Worked example rerun with scoreEpic: E10 P5 I5 C5, primary E, secondary C, as the skill now states. Monday action 3 rewritten to a Community step, explained in the commit. See minor m2. |
| QA9 | fixed (skill) | 2d5fbbf | The estimate instruction is gone. A band only when the user states it plainly, labelled, otherwise skipped and preliminary, as the server. The anti hallucination rule names the one exception. See minor m3. |
| QA10 | fixed (skill) | 9b60587 | SKILL.md and references/operating-principles.md now say web search is in Claude Code's toolset, that without a search tool the claim is marked unverified, and never to say a fact was checked when it could not be fetched. |
| QA11 | fixed (skill) | 8218e51 | Enrichment claim removed ("scores only the inputs the user gives"); link is https://gtmhelix.com/tools/gtm-alpha/ . |
| QA12 | fixed in SKILL.md (skill) | 52776f2 | Crunchbase and Wikipedia moved to Tier 3 as secondary compilations in SKILL.md, which is the QA evidence line. The shared operating-principles.md Rule 4 still lists them; the fix report says so. See minor m4. |
| QA13 | fixed (skill) | b06cad2 | "GTM strategy", "go-to-market plan", budget and hiring triggers removed; a "Not for" line added. The frontmatter description no longer names budget allocation or hiring as triggers. |
| QA14 | fixed | ac6368c2 | Empty lists print no heading. No empty "Warnings", "Skipped adjustments" or "Limits and assumptions" heading in any corpus answer. |
| QA15 | fixed (server and skill) | dfda96e5; skill 095964c | Score labels are the MOTIONS names. No "Ecosystem led growth", "Product led growth" or "Community led growth" in any corpus answer. Skill output names match. See minor m5. |
| QA16 | fixed | 172c5c52 | Roadmap line is "Region notes: this roadmap does not use your country. For country checks, run the EPIC scores (epic_audit or gtm_consultation) with your selling countries." It is the QA suggested wording plus the tool names. |
| QA17 | fixed | 7561ca73 | A different case or spacing of a listed choice gives only "Geography read as United States and Canada." (T1 reproduced). Aliases and place names keep the full note, which the QA fix allowed. |
| QA18 | fixed | 67d3b4db | With geography given (global, a region or other), no corpus answer asks which region applies; with no geography and no place, it still asks. |
| QA19 | fixed | b6558e3f | The hiring sentence shows only for a hiring or sales capacity challenge. T6 (AI search drop) no longer has it; T1 (outbound SDRs) keeps it. |
| QA20 | fixed | 5cc29d5f | "Industry cap: the rubric caps P at 4 for logistics tech, even with a self serve tier" (T4), and "where self serve buying is uncommon" without self serve. Scores unchanged. |
| QA21 | fixed | a744d949 | PRIVACY.md usage bullet says the day only, with the pre 13 November 2026 note, matching privacy.html and usage-count.js. |
| QA22 | out of scope here | none | The page is on gtmhelix.com, not in this repo. No file mentioning Product Hunt or the leaderboard changed. |
| QA23 | fixed | 501bf16d | One list in both business_stage descriptions and the refusal; every word in it, and growth, series-d, series-e, scale, public, MVP and pre-launch, is read by stageRow. T8 refusal no longer says "Series A to D+". |
| QA24 | fixed | b26b33b9 | No "## Epic detail" section in gtm_consultation text; epic_detail kept in structuredContent (regions-baseline structuredContent identical). |
| QA25 | known, unchanged | none | No mcp.json in either repo; auth type "none" as shipped in the held 1.4.1 package, per the QA report. Nothing in this branch touches it. |
| ALIAS | fixed | 1ece9911 | Checked in full under primary_focus below. |

Fault rows branch: 6e728e82 is based on 91122930 and changes mcp-sse.js, epic-inputs.js and its own test and fixture. The probe reports all six of QA2, QA3, QA4, QA17, QA23 and QA24 as faults on 6e728e82 and on 494ed051, and fixed on 10148d0c. So no pick was possible, and none was made; the fix report is right. Its merge note (both change the "Which region applies" area of mcp-sse.js) is plausible.

## 2. Byte identical to 494ed051

| Item | Result |
| --- | --- |
| scripts/matcher-pin.mjs | identical (blob 92fea012 at both) |
| package.json | identical (blob 5f1820b1 at both), overrides included |
| package-lock.json | identical (blob c13d35ba at both) |
| Origin allowlist on /mcp and /mcp-sse | identical. ALLOWED_ORIGINS, CORS_HEADERS, corsHeadersFor, the default export wrapper and config.path ["/mcp", "/mcp-sse"] were extracted at both commits: sha256 dadcae76... at both. netlify.toml, _headers, _redirects and api.js are not in the diff. |

No blocker.

## 3. Parity with live 494ed051

Scores: in the 762 call corpus the only score changes are 38 Canada inputs (32 with geography Canada, 6 with Canada or Toronto read from an epic_audit challenge, including "Mexico and Canada"). Each is I +1 from the United States and Canada rule (QA3). Example: epic_audit, Series A, SaaS, geography Canada: old E3 P6 I7 C2 at seed, new E3 P6 I8 C2. No primary or secondary motion changed in any corpus call. Every other score, in every corpus call, is unchanged.

Answers: 759 of 762 texts change, because QA15 and QA14 touch every scoring answer and QA16 every roadmap. Every changed hunk was matched to a finding; none was left unexplained. structuredContent changes only for QA2, QA3, QA4 and QA20.

| Finding | Old text | New text | Corpus calls |
| --- | --- | --- | --- |
| QA15 | **Ecosystem led growth:** 7 (also Product led growth, Inbound and outbound, Community led growth) | **Ecosystem and ABM:** 7 (also Product-Led Growth, Inbound and Outbound, Community-Led) | 614 |
| QA14 | "## Warnings", "## Skipped adjustments" or "## Limits and assumptions" with nothing under it | heading left out | 614 |
| QA24 | "## Epic detail" section repeating the scores in gtm_consultation | section left out of the text, kept in structuredContent | 307 |
| QA19 | "It does not establish that hiring another sales team will pay back." in every consultation | only when the challenge is about hiring or sales capacity | 302 removed |
| QA18 | "Region context: Which region applies: India, ... or the United States? Add it to your description and rerun." when geography was given | "Region context: India, from your geography input. No buyer country is named, so country specific checks are left out." (or the outside line for other, "several regions" for global) | 481 |
| QA17 | "\"United States\" is not listed for geography. We read it as united_states. Please choose geography from ..." | "Geography read as United States and Canada." | 65 |
| QA20 | "Industry cap: P capped at 4 (logistics tech; self-serve is structurally unlikely)" | "Industry cap: the rubric caps P at 4 for logistics tech, even with a self serve tier" or "..., where self serve buying is uncommon" | 232 |
| QA16 | "Region coverage: generate_roadmap has only reviewed enum inputs and cannot carry a seller offering and selling country. ..." | "Region notes: this roadmap does not use your country. For country checks, run the EPIC scores (epic_audit or gtm_consultation) with your selling countries." | 139 |
| QA2 | 30 and 60 day plans with all nine steps | 30 day: days_30 steps; 60 day: days_30 and days_60 | 65 |
| QA4 | "ask the buyer who approves We are a Sao Paulo telecom ... Which motion should lead?." | "ask the buyer who approves this purchase." | 3 |
| QA3 | rule "United States"; SERVED_REGIONS "... United Kingdom, United States and Western Europe"; "Canada is outside the regions we cover today"; "We read it as united_states." | rule "United States and Canada"; "... United Kingdom, United States and Canada, and Western Europe"; "Canada is in the United States and Canada region. Helix has no sourced Canada notes yet ..."; "We read it as united_states (United States and Canada)."; a "US only:" line under each United States section | 316 text, 38 scores |
| QA23 | "Please supply the current business stage (pre-seed, seed, Pre-Series A, Series A to D+, growth, public or bootstrapped)." | "Please supply the current business stage, one of pre-seed, seed, pre-series-a, series-a, series-b, series-c, bootstrapped (growth counts as Series B; ...)." | 1 |
| ALIAS | alias answered with no mention; refusal "primary_focus must be one of: E, P, I, C" | "Read PLG as P, Product-Led Growth." first; refusal names the four motions and all 16 aliases | 12 |

Pinned fixtures and snapshots, each traced:

| Fixture | Commits | What changed |
| --- | --- | --- |
| release-production-tools.json | 501bf16d QA23, 88a9c446 QA3, 1ece9911 ALIAS | schema description text only; description_update names each with "needs owner review" |
| field-eval-contract.json | QA23, QA3, ALIAS | the three tool digests, from the same schema text |
| regions-baseline.json | QA23, QA3, ALIAS (schema); b26b33b9 QA24, ac6368c2 QA14, dfda96e5 QA15 (case text) | case text: QA24 deletes the Epic detail block, QA14 deletes two empty headings, QA15 renames four labels; structuredContent and args identical in every case |
| lane-b-11-roadmap-hashes.json | ffcdf708 QA2 (16 hashes, 30 and 60 day only), 172c5c52 QA16 (all 24, the region line is in every roadmap) | reproduced by the tests at each commit |
| region-scope-20261204.test.mjs | 88a9c446 QA3 | old Canada test replaced, see QA3 |

No untraced change. No major.

## 4. QA3, Canada

1. Schema: both geography descriptions say "united_states (the United States and Canada region; North America and Canada are read as this region; its country notes are US only)". README, consultation.html and site/consultation.html say the same, and the form option reads "United States and Canada".
2. Answer: readGeo("Canada") and readGeo("Toronto") give united_states; the rule is named "United States and Canada"; Canada scores equal the United States scores; Mexico stays other.
3. US only: every "### United States" section (also "### United States · Texas" and North America) now starts "US only: the notes in this section are United States rules and guidance. They are not Canadian rules." The individual notes still start "United States:".
4. No US rule shown as Canadian: the Canada section says "no United States note applies to Canada" and carries only the general questions. Checked with fintech (OCC and FTC notes stay under United States), healthcare, cybersecurity and SaaS; a Canada only challenge prints no United States section.
5. Old test: "US, United States and North America mean the US only; Canada and Mexico are outside the served regions" is replaced in the same file by "US, United States, North America and Canada are the United States and Canada region; Mexico is outside the served regions", which asserts readGeo("Canada") is united_states and keeps the Mexico, Latin America and Brazil checks. "Canada and India" moved from india to global, with a comment. Three new QA3 tests were added. Replaced, not removed.

See minor m1 on Canadian place names.

## 5. generate_roadmap primary_focus

1. Description lists the four meanings and all 16 aliases (E: ecosystem, ecosystem and abm, ecosystem led, ecosystem led growth, abm, partner led; P: product led, product led growth, plg; I: inbound and outbound, inbound outbound, inbound, outbound; C: community, community led, community led growth) and says any other value is refused. The list is the exact key set of INPUT_SYNONYMS.primary_focus, and the refusal is built from the same keys.
2. Each alias is read and named: the answer starts "Read <value> as <letter>, <motion>." and structuredContent equals the exact letter's. Exact E, P, I and C answers carry no such line and are byte for byte as before (lane-b hashes for exact letters change only for QA2 and QA16).
3. Refused: Establish, Position, Convert, Z and sales led all return isError with "primary_focus must be E (Ecosystem and ABM), P (Product-Led Growth), I (Inbound and Outbound) or C (Community-Led), or one of these aliases: ...".
4. Tests: one per alias (16), one description test, one refusal test with five values. All pass.

## 6. Skill and server agreement

1. E, P, I, C: the skill's output names are Ecosystem and ABM, Product-Led Growth, Inbound and Outbound, Community-Led, the server MOTIONS names.
2. Regions: 0 mismatches against readGeo (see QA7).
3. Estimates: the skill refuses to estimate NRR, ACV or deal cycle, and uses a band only when the user states it; the server skips NRR and marks the result preliminary. The skill gives no estimate where the server refuses one.
4. Web search: honest line present in SKILL.md and operating-principles.md.
5. Evals: gtm-claude-skills has no eval or test files at 095964cb, so none could be run. The worked example was run through scoreEpic instead and matches.

## 7. Listing items

QA1 changes only the proposed listing file, marked "needs owner yes to submit". QA22 is untouched. QA25: auth type "none" as shipped, no change.

## 8. Tests and builds

| | Tests | Pass | Fail | Skip |
| --- | --- | --- | --- | --- |
| 494ed051 | 5,859 | 5,855 | 0 | 4 |
| 10148d0c | 5,894 | 5,890 | 0 | 4 |

Passing names compared: one name from 494ed051 is gone, the old Canada test, replaced as described under QA3. 36 new passing names: the 35 tests in tests/qa-fixes-20261225.test.mjs and the renamed Canada test. No test that passed at 494ed051 fails or is lost.

npm audit: found 0 vulnerabilities. npm audit --omit=dev: found 0 vulnerabilities. node scripts/verify-small-build.mjs: exit 0, production_deployment_performed false. It rewrote site/version.json and left .lane-b-build; both were restored or removed, and git status at 10148d0c is clean.

## 9. Public repo hygiene

1. Added lines in both diffs: no keys, tokens or secrets; no client or prospect names. Test inputs are generic ("network monitoring service", "HR onboarding SaaS"). The only company named in the skill is the existing public yellow.ai example, unchanged.
2. "thought leadership": gtm-alpha-secure 29 occurrences at 494ed051, 30 at the head (the fix report adds one); gtm-claude-skills 2 at both. None removed.
3. No em or en dashes and no exclamation marks in any added visible text in either repo. The only spaced hyphens are arithmetic in code.
4. Commits: one per finding id. gtm-alpha-secure has QA2, QA4, QA17, QA23, QA24, QA3, ALIAS, QA14, QA15, QA16, QA18, QA19, QA20, QA21, QA1 and the report commit; gtm-claude-skills has QA5 to QA13 and QA15 (skill). QA15 has one commit in each repo. Every one of the 26 messages ends with [skip netlify] [skip ci].

## Claims in QA-FIXES-REPORT.md

All checked. Every status, commit id, test count (35 named tests, 5,894, 5,890, 0, 4 and 5,859, 5,855, 0, 4), the renamed test, the 8 unchanged 90 day hashes, the fixture list, the byte identical files, the audit results, the small build result, the alias table and the skill worked example (E10 P5 I5 C5, secondary Community-Led) are correct. One statement is broader than the facts, see minor m6.

## Minors

m1. QA3 coverage of Canadian places is narrow. Only "Canada" and "Toronto" are read. "Canadian banks", "Ontario" and "Vancouver" are not: "Ontario and Texas" gives only a "United States · Texas" section, and "Vancouver" gets the "Which region applies" question. No US rule is shown as Canadian, so QA3 holds. Suggest adding the provinces, main cities and "Canadian".

m2. QA8 leftover in SKILL.md line 142: the input list still says team size is "used for tie-breaking", against the new fixed tie order rule ("Do not break ties on team size"). Suggest "used for action recommendations, not for scoring or ties".

m3. QA9 leftover in SKILL.md line 333 (worked example 2): "NRR (or a directional answer: more expansion or more churn)" still invites the indirect signal the new rule says is not enough for a band. Suggest "NRR, or a plain answer: revenue from existing customers is growing, flat or shrinking".

m4. QA12 is open in the shared references/operating-principles.md Rule 4, which still lists Crunchbase and Wikipedia as Tier 1 for all seven skills. Disclosed in the fix report as an owner decision.

m5. The skill's section headings still read "I: Inbound and Outbound Demand Generation" and "C: Community-Led Advocacy". The output names are right; the headings could match them.

m6. Two fix report statements are broader than the facts. (a) "The four commits from 91122930 to 494ed051 change only the origin allowlist, the matcher pin, the overrides and the lock file": they also add AUDIT-FIX-20261224.md, two test files and a change to scripts/verify-small-build.mjs. No answer code changed, so the conclusion that every finding still applied holds. (b) QA2 "no phase is empty": true, but when a business model leaves fewer than three steps, a next month step is pulled into the window (30 day P for connectivity includes "Launch optimized onboarding flow with progressive disclosure"), and the answer does not say so.

m7. LISTING-QA1-PROPOSED.md says that from this branch "Establish", "Position" or "Convert" are refused "so the old case names can no longer be read as a motion by accident". At 494ed051 those words were already refused ("primary_focus must be one of: E, P, I, C"). The real QA1 risk is the model choosing E for "establishing", which only the renames fix. Wording only.

## Needs the owner

1. Say yes or no to release; this review finds no blocker and no major.
2. QA1: copy the renames into the 1.4.1 package and say yes before any submission.
3. QA22: the gtmhelix.com page, in the site window.
4. QA12: the shared Tier 1 list (m4).
5. The converted skill copy in the ChatGPT package should receive the same skill fixes; it could not be seen here.
