# Release review: EPIC peer NRR line and business_model follow up

Date: 25 December 2026 (fired 2026-12-24 21:52 UTC)
Reviewer: read only release reviewer (scheduled task)

| Item | Value |
| --- | --- |
| Branch reviewed | codex/epic-peer-nrr-line-20261225 |
| Head reviewed | 5333b88ec831f1c57abc49fe1a6a184a31aa0cec |
| Base | master 494ed0512dad559b1966637230137c72dec490c3 (origin/master still at this sha) |
| Ancestry | head descends from 3c51ffb1b2829329f7e996683afd127da7f9142b, with 1 commit after it (5333b88e) |
| Commits in range | 3c51ffb1 (P3 peer NRR line), 5333b88e (business_model follow up) |

## Verdict: READY WITH MINORS

| Severity | Count |
| --- | --- |
| BLOCKER | 0 |
| MAJOR | 0 |
| MINOR | 2 |
| NOTE | 2 |

## Findings

| ID | Severity | Area | Finding |
| --- | --- | --- | --- |
| M1 | MINOR | Inference (check 4) | When business_model is left out, mcp-sse.js passes the raw challenge and current_channels to detectBilling as seller text. detectBilling does not split buyer words from seller words (detectModel does, through sides()), and its saas pattern accepts the bare noun "SaaS" and "subscription". So "We build SaaS for clinics", "We help clients cut their SaaS subscription costs" and "Our buyers already pay per seat for three other tools" all read as saas. A line can then print, marked "Business model read from your inputs.", from a product noun or the buyer's spending rather than the seller's charging. Scores are not affected, and the sector assumption is never used (proven by the "unset" test). Suggest feeding detectBilling only the seller side, and requiring a charging verb for the saas pattern, in a later change. |
| M2 | MINOR | Commit hygiene (check 7) | The message of 5333b88e does not end with "[skip netlify] [skip ci]": the tags sit in the body and the message ends with the Co-Authored-By and Claude-Session trailers. 3c51ffb1 ends correctly. Netlify and CI still see the tags, so nothing was triggered, but the rule as written is not met. |
| N1 | NOTE | Privacy (check 1) | Check 4 of scripts/check-peer-nrr-private.mjs (value scan against the real package) was SKIPPED because HELIX_DATA_PACKAGE is not available here, as intended; the private package was not opened. Checks 1 to 3 pass, and a manual read of the added lines found only the synthetic stand in (repo "SYNTHETIC", cites "Synthetic Source SYN_x 2001", cells "syn ...", urls on example.invalid). Run the value scan once where the package is held, before release. |
| N2 | NOTE | Tests | npm test rewrites the tracked file site/version.json at every commit tested (base included). This predates the branch and is not caused by it. |

## 1. Privacy: PASS

* `node scripts/check-peer-nrr-private.mjs` (base master = 494ed051): RESULT PASS. Checks 1 (paths), 2 (generated header) and 3 (synthetic shape) pass; check 4 skipped (see N1).
* `git diff master..HEAD` touches 13 paths. No helix-data-v1.json, no .sha256, nothing under netlify/lib/generated/. `git ls-files` has no such path.
* .gitignore adds netlify/lib/generated/, helix-data-v1.json and helix-data-v1.json.sha256. `git check-ignore -v netlify/lib/generated/peer-nrr-rows.js` resolves to .gitignore line 33. The test suite writes an empty "No rows" module there, and git status does not list it.

## 2. Score safety: PASS

Own harness on the 12 epic_audit fixture inputs (regions-baseline, round5-reader-cases, field-eval-booking, field-eval-cases), each sent without business_model and with each of the 7 labels (96 calls per run):

* master vs head, no rows: 96 of 96 full JSON RPC results byte identical.
* head, no rows, with vs without business_model: 84 of 84 identical to the call without it.
* head with the 14 synthetic rows built into the generated module: after removing the peer_net_revenue_retention key and its one line from the text, 96 of 96 are byte identical to the no rows run; scores identical across all business_model variants. Lines printed on 2 calls (fixture sectors mostly have no synthetic range).
* The branch's own byte equality tests (4 variants per fixture input, plus read variants) pass and print at least 20 and 10 lines respectively.

## 3. Schema: PASS

* epic_audit gains `business_model` (type string), not in `required`; `required` stays `["challenge"]`.
* enum is `saas, services, connectivity, transactions, marketplace, hardware_software, investment`, equal to BUSINESS_MODELS and to the gtm_consultation enum (asserted in tests/peer-nrr-line.test.mjs).
* Description follows the gtm_consultation pattern ("Optional. How you charge: ... Format is text using one of the listed labels. For example, \"saas\".") and says the field only feeds the peer line and does not change the scores.
* tools/list shows the field; the three pinned tools/list snapshots gain only this field.
* An unlisted label (freemium, unknown, 7) is left out with the same input note text as gtm_consultation, and no model is then read; a near form ("Software subscription") is mapped through the same alias table.

## 4. Inference: PASS with M1

* Missing business_model: model comes only from `detectBilling(undefined, { seller: [challenge, current_channels] })`. detectModel and the sector assumption are not used.
* Test "unset: no charging statement prints no line, even when the sector's usual model would match" proves that vertical SaaS and fintech (sector assumption saas, with a matching synthetic range) print no line when nothing states how the seller charges, and that a sent but invalid or empty label reads nothing.
* A read model appends "Business model read from your inputs." to the line; a given model does not.
* Residual gap described in M1.

## 5. Matching rule: PASS

netlify/lib/peer-nrr.js implements its stated rule. Checked directly: exactly one match required (two ungrouped hits, or an ungrouped plus an acv hit, give no line); acv groups need a finite acv_usd and gte numeric; arr groups and any other grouping refuse the whole match; a non numeric acv_usd, a string or null lt fail closed. The line prints the row cells, short population, group label, cite, place and source year as stored; no averaging, blending or relabelling. The line is dropped if it would contain a line break.

## 6. Tests and audit: PASS

| Commit | tests | pass | fail | skipped |
| --- | --- | --- | --- | --- |
| 494ed051 (master) | 5859 | 5855 | 0 | 4 |
| 3c51ffb1 (P3) | 5921 | 5917 | 0 | 4 |
| 5333b88e (head) | 5941 | 5937 | 0 | 4 |

No failures at any commit. Every test name passing at 494ed051 and at 3c51ffb1 also passes at the head (0 missing). The 4 skips are the same pre existing skips (tools not present in this server). `npm audit` and `npm audit --omit=dev`: 0 advisories at 494ed051 and at the head.

## 7. Safety: PASS with M2

* No secrets, tokens or keys in added lines.
* No client or prospect names; test inputs are generic ("clinics", "merchants").
* New user facing text (schema description, README row, peer line, build log) has no dashes used as punctuation and no exclamation marks.
* Commit messages: see M2.

## Method

Fresh clone into a scratch folder; branch fetched by exact name; one worktree per commit; `npm ci --ignore-scripts`; `npm test` with HELIX_DATA_PACKAGE unset. No netlify command, deploy script or build-site run; nothing pushed except this report branch; master untouched; the private package was not opened.
