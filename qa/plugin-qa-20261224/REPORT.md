DONE. Helix GTM Alpha 1.4.1 (ChatGPT plugin, package helix-gtm-alpha) was reviewed on code, data, listing text and its bundled skill. It works and gives correct rule based scores, but it has 12 new P2 and 12 new P3 faults. None of them is a P1.

Base commit reviewed: master 91122930525d20cff21b0c56ec5798bb440d6b35. It matches the pinned base, and the head had not moved. The skill source is gtm-claude-skills at a4624e95, which also matches the pin.

Tools: the committed build registers 3 tools (gtm_consultation, epic_audit, generate_roadmap). The listing says 3. They match. There are no panels or widgets.

How it was checked: all 10 tasks and the 5 listing review cases were run against the committed handler in the sandbox. The hosted server was not called. The repo test suite passed: 5,768 tests, 0 failures, 4 skipped. No secrets were found in the code. No AI model call or outbound fetch was found on the tool path.

## Task verdicts
1. SaaS, US and Canada, consultation: useful with faults (Canada not covered)
2. Cybersecurity, DACH, scores: useful and correct
3. Fintech, UAE and Saudi Arabia, leaky bucket: useful and correct
4. Logistics tech, Indonesia and Malaysia, industry cap: useful with faults (wording contradicts the user)
5. Telecom, Brazil (outside coverage): useful with faults (coverage correct, sentence broken)
6. AI native, UK, AI search drop: useful with faults (boilerplate line)
7. Vertical SaaS, India, 60 day roadmap: useful with faults (plan is compressed)
8. Missing input: useful and correct (asks for the stage, guesses nothing)
9. ITeS, Nordics, bad numbers: useful and correct (clear refusal)
10. ITeS, Qatar, 6 month horizon: useful and correct (clear refusal, good services steps)

Totals: 5 useful and correct, 5 useful with faults, 0 fail.

## Findings by severity
P1: 0. P2: 12 new, plus 1 known. P3: 12. The details are in findings.json.

## Top 10 faults, most harmful first
1. The roadmap tool returns the same nine steps for 30, 60 and 90 days and only changes the day labels. A "30 day" plan asks a team to launch and scale a partner programme in days 21 to 30 (QA2).
2. The listing review cases are named "Establish", "Position" and "Convert" roadmap. In this tool, E, P and C mean Ecosystem and ABM, Product-Led Growth and Community-Led. A reviewer may mark these cases as failing, and the default prompt about "establishing market traction" steers the model to the wrong motion (QA1).
3. With no company name, the answer pastes the user's whole challenge into a sentence ("ask the buyer who approves We are a ... Which motion should lead?.") (QA4).
4. The bundled skill tells the model to use a dash as punctuation in every answer, which breaks the owner's rule (QA5).
5. The skill gives unlabelled figures (60 percent of effort, 10 or more free users) and a prediction that the server removed on purpose (QA6).
6. The skill and the tool use different region rules and different tie rules. The same company can get different scores in chat and from the tool (QA7, QA8).
7. Canada is answered as "outside the regions we cover", although the owner's buyer regions include the United States and Canada (QA3). The other 27 countries in the owner's list map correctly.
8. The skill says both "estimate NRR from directional signals" and "never estimate NRR" (QA9).
9. The skill says web search is always available. That is true in Claude Code, not in ChatGPT (QA10). It also points to an audit "with firmographic enrichment and signal detection" that does not exist now, on a page that has moved (QA11).
10. The Product Hunt badge on the page that the listing's website link reaches links to the product page, not to the 19 Dec 2026 daily leaderboard (QA22). That page lives on gtmhelix.com, not in this repo, and should be confirmed by eye.

## Prioritised fix list
P1: none.
P2: QA2, QA1, QA4, QA5, QA6, QA7, QA8, QA9, QA10, QA11, QA22, QA3 (needs the owner's decision first).
P3: QA14, QA15, QA16, QA17, QA18, QA19, QA20, QA21, QA23, QA24, QA12, QA13.
Known, not counted as new: QA25. The 1.4.1 mcp.json sets auth type "none", so known item (a) is fixed in this package.
Two open fix branches from tonight change netlify/functions/mcp-sse.js: claude/gtm-alpha-origin-fix-20261224 and claude/gtm-alpha-secure-fault-rows-20261224. QA2, QA3, QA4, QA17, QA23 and QA24 may be addressed there. They were not judged.

## What could not be checked
1. The converted skill copy inside the ChatGPT package is held only on the owner's laptop. Only the source skill in gtm-claude-skills was read, so differences between the two are unknown.
2. Anything visible only on the live server or in ChatGPT: the live tool list, live answers, and how ChatGPT picks between the skill and the tools.
3. The live listing (1.3.20) versus the reviewed 1.4.1 package.
4. The Product Hunt check (QA22) relied on a fetched page summary, not a visual check.

## Link checks (fetched 24 Dec 2026)
websiteURL https://gtmalpha.gtmhelix.com/ answers 301 and redirects to https://gtmhelix.com/tools/gtm-alpha/, which loads. supportURL https://gtmhelix.com/lets-get-started/ loads, and it is a consulting contact page with an email address. privacyPolicyURL loads (last updated 14 November 2026). termsOfServiceURL loads (last updated 2 November 2026).

## Needs the owner's decision
1. Canada: add it to the United States region (scores and notes), or keep it out and say so in the listing (QA3).
