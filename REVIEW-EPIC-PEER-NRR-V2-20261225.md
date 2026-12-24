# Release review V2: codex/epic-peer-nrr-line-20261225

Reviewer: Claude Code, read only release review (scheduled run, 25 Dec 2026).

* Head reviewed: `efe756d7b4b0c3a8f804f79bea10195ea5e779f2` (as it was when the review started)
* Against master: `494ed0512dad559b1966637230137c72dec490c3`
* Ancestry: the head descends from `5333b88ec831f1c57abc49fe1a6a184a31aa0cec` with one commit after it (`efe756d7`, the M1 fix: seller words split from buyer words before detectBilling). Precondition met.
* Commits after master: `3c51ffb1` (P3 peer net revenue retention line), `5333b88e` (business_model follow up), `efe756d7` (M1 fix).
* Nothing was merged, tagged or deployed; no netlify command or deploy script was run; the private Helix data package was not opened, fetched or copied.

## Verdict: READY WITH MINORS

| Severity | Count |
|---|---|
| BLOCKER | 0 |
| MAJOR | 0 |
| MINOR | 2 |

## Findings

| ID | Severity | Check | Finding |
|---|---|---|---|
| m1 | MINOR | Inference (4) | The earlier review's M1 is only partly fixed. sellerWords cuts a sentence at its first buyer marker, so "We build software for payment firms that charge transaction fees" now prints no line, as the new test proves. But buyer charging words are still read as the seller's model in common phrasings: a buyer named first ("Payment firms that charge transaction fees buy our software", "We help merchants that charge per transaction", "Our software helps payment companies who charge transaction fees": no buyer marker, read as transactions); a buyer sentence after the seller sentence ("We build software for payment firms; they charge transaction fees", "... Their customers pay transaction fees", "We build software for banks. Banks charge a monthly subscription per seat": read as transactions or saas); and the "we" or "our" re entry inside a buyer part ("We sell to payment firms that charge our merchants transaction fees" keeps "our merchants transaction fees": transactions). The product noun case is also unchanged: "We build SaaS for clinics", "We help clients cut their SaaS subscription costs" and "Our buyers already pay per seat for three other tools" (the three examples of the first review) and "We sell a subscription box" all still read as saas. A line can then print with a range for the wrong model, marked "Business model read from your inputs." Scores are never affected and the sector assumption is never used. Suggest requiring a seller subject and a charging verb in statedBilling (we charge, we bill, priced per), and ignoring sentences whose subject is the buyer. |
| m2 | MINOR | Schema (3) | The new description says "Used for the peer net revenue retention line only; the scores do not change" (README says the same). That is not true for every input: hasEpicContext (netlify/lib/epic-inputs.js) counts business_model as business context, so `{ challenge: "Help us grow", business_model: "saas" }` returns full rubric scores (default stage Series B) where the same input without business_model returns the request for stage and other inputs. The behaviour is the same at master, where an undeclared business_model already passed through, and no repository fixture hits it; but the field is now advertised, so schema following clients will send it. Suggest either dropping business_model from hasEpicContext for epic_audit or rewording the description. |

Note (no finding): an ACV group with a `by` other than "acv" or "arr" is refused by both the build (groupOf) and matchPeerRow, but no test names that case.

## 1. Privacy: PASS

* `node scripts/check-peer-nrr-private.mjs` at the head: RESULT PASS (checks 1 to 3 pass; the value scan is skipped because HELIX_DATA_PACKAGE names no file here, as intended).
* `git diff master..HEAD` (14 paths): no package file, no generated module, no file carrying the generated module header outside the builder; the only range shaped file is `tests/fixtures/peer-nrr-synthetic-package.json`.
* `.gitignore` adds `netlify/lib/generated/`, `helix-data-v1.json` and `helix-data-v1.json.sha256`.
* Whole public repository: every branch from `git ls-remote --heads origin` was fetched by exact name. **101 branches checked** with `git ls-tree -r` and `git grep`. No branch holds a `helix-data*.json` file, anything under `netlify/lib/generated/`, or a `peer-nrr-rows` file; the generated module header appears only in `scripts/build-peer-nrr.mjs`. Files holding models, markets and cells exist only on the two P3 branches (this branch and `claude/epic-peer-nrr-review-20261225`), and they are `netlify/lib/peer-nrr.js`, `scripts/build-peer-nrr.mjs`, `tests/peer-nrr-line.test.mjs` (code and assertions, no row literals) and the synthetic fixture. No commit in the fetched history touches the package or generated paths.
* The synthetic fixture: `repo` reads "SYNTHETIC stand in for tests: every value in this file is invented and is not Helix data"; all 51 ranges have cells starting with "syn ", sources are "Synthetic Source SYN_x 2001" with example.invalid URLs, years 2000 and 2001.

## 2. Score safety: PASS

Independent harness (not the branch's own test), on 14 epic_audit inputs (regions-baseline, round5-reader-cases, field-eval-booking, field-eval-cases, plus two short probes), each with industry as given, vertical SaaS, enterprise SaaS and fintech, without business_model and with each of the 7 labels, with and without the synthetic rows (896 calls at the head, 448 at master):

* Head without rows against master: 448 of 448 responses byte identical (including the inputs that send business_model).
* Head with rows against head without rows: after removing the one peer line from the text and the `peer_net_revenue_retention` key, 448 of 448 byte identical. 31 lines printed, 1 of them marked as read.
* With business_model against without: byte identical on every repository fixture input. The only differences are on the probe `{ challenge: "Help us grow" }` (see m2), and they are identical at master.
* The lead motion and scores never moved on a repository fixture.

## 3. Schema: PASS with m2

* tools/list shows `business_model` on epic_audit; it is optional; its enum equals `BUSINESS_MODELS` exactly; `required` stays `["challenge"]`.
* Description follows the gtm_consultation pattern (Optional. How you charge ... Read from ... when left out. Format is text using one of the listed labels. For example, "saas".) with a clearer label by label gloss.
* An unlisted label ("freemium", "unknown", 7) is left out with the same input note as gtm_consultation and no model is read for it (test "invalid: ..."); a near form is mapped through the same alias map.
* The three pinned tools/list snapshots change only by the new field.

## 4. Inference: PASS with m1

* When business_model is missing, mcp-sse.js passes only `sellerWords(challenge, current_channels)` to `detectBilling`; detectBilling reads charging statements only and never the sector or detectModel. sides() and detectModel use the shared splitSeller and return what they returned before.
* Test "seller words: a challenge whose only charging words belong to the buyer prints no line" proves the buyer only case for three inputs.
* Test "unset: no charging statement prints no line, even when the sector's usual model would match" proves the sector case.
* When the model was read, the line ends "Business model read from your inputs." (tests "read: ..." and "byte equality (read)").
* Residual gaps: m1.

## 5. Matching rule: PASS

matchPeerRow implements netlify/lib/peer-nrr.js as stated: exact label, sector key without synonyms, candidates by model and market, ungrouped rows match, acv groups checked against a finite acv_usd, an arr group or any other group makes the whole match fail, and exactly one hit is required. The line prints the row's cells, short population, group label, cite, place and source year as written; nothing is averaged, blended or relabelled. The build refuses malformed groups and a malformed range empties the whole table.

## 6. Tests and audit: PASS

| Commit | Tests | Pass | Fail | Skipped |
|---|---|---|---|---|
| 494ed051 (master) | 5859 | 5855 | 0 | 4 |
| 3c51ffb1 | 5921 | 5917 | 0 | 4 |
| 5333b88e | 5941 | 5937 | 0 | 4 |
| efe756d7 (head) | 5943 | 5939 | 0 | 4 |

Every test name that passed at master and at 3c51ffb1 passes at the head; the 4 skips are the same pre existing skips (tools not present here). No failures. `npm audit` and `npm audit --omit=dev`: 0 vulnerabilities at master and at the head; package-lock.json is unchanged.

## 7. Safety: PASS

* No secrets, tokens or keys in the diff; no client or prospect names (the only names are synthetic sources and the Helix package name).
* New user facing text (the line template, the schema description, the README row, build messages) has no em or en dashes, no dash used as punctuation and no exclamation marks.
* Commit messages after 5333b88e: `efe756d7` ends with `[skip netlify] [skip ci]`. (3c51ffb1 also ends with it; 5333b88e is accepted as it is.)
