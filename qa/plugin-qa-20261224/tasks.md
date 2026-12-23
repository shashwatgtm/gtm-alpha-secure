# GTM Alpha 1.4.1: 10 QA tasks with traces

Base reviewed: master 91122930525d20cff21b0c56ec5798bb440d6b35 (equal to the pinned base; head had not moved).
Method: every trace was confirmed by running. The committed handler (netlify/functions/mcp-sse.js, default export) was called in the sandbox with a local Request object, after npm ci. The hosted server was never called. The repo's own test suite was also run: 5,768 tests, 5,764 pass, 0 fail, 4 skipped.
Sellers are synthetic and described by type, size and city. None of the outputs was used as a claim about a real company.

There is no panel or widget in this connector. No tool has ui:// metadata and the server serves no HTML resource. So "renderer" below means the markdown text that the server builds (netlify/lib/alpha-reader.js and reader-actions.js) plus structuredContent.

HTML safety, checked once for all tasks: a company name of `<img src=x onerror=alert(1)>` and a challenge with `<script>` and an "ignore previous rules" instruction came back escaped as `\<img src=x onerror=alert(1\)\>`. The instruction text was quoted as data. Verdict: safe.

## T1. SaaS, United States and Canada: gtm_consultation
Prompt (CEO, Series A HR onboarding SaaS, Austin, 60 staff): "We sell to mid-market firms in the US and Canada. Trials convert but should we add outbound SDRs or double down on PLG? ACV 18k, 45 day cycle, NRR 112%, about 8,000 target accounts, self serve trial, mostly inbound."
1. Tool choice: gtm_consultation, because the user asks what to do first. The descriptions separate it from epic_audit well enough.
2. Input: every field was supplied. geography was sent as "United States", which mapped to united_states.
3. Handler: Series A start (E5 P5 I6 C4). Self serve gave P +2 and the United States gave I +1. The other bands gave no adjustment. Result: E5 P7 I7 C4. The tie went to P under the fixed order E, P, C, I. The first 30 days are the P steps. Region notes cover the United States and Canada, and say "Canada is outside the regions we cover today" (QA3).
4. Output: scores are printed three times (QA24), with empty Warnings headings (QA14). The note '"United States" is not listed for geography' adds noise (QA17).
5. Verdict: useful with faults. The arithmetic is correct and the tie is explained. Canada gets no coverage, though Canada is in the owner's regions.

## T2. Cybersecurity, Germany, Austria, Switzerland: epic_audit
Prompt (CRO, Series B cloud security posture vendor, Munich): ACV 85k, 150 day cycle, NRR 118, 1,200 accounts, no self serve, deals through two integrator partners.
1. Tool: epic_audit. That is the right choice for a scoring question.
2. Input: geography "Germany" mapped to western_europe, with an input note.
3. Handler: Series B (E7 P5 I6 C6). ACV gave E +2 P -1. The cycle gave E +2 I -1. Partnerships gave E +2. Western Europe gave I +1. E was held at 10. Result: E10 P4 I6 C6, and the lead is Ecosystem and ABM. Region notes give the NIS2 transposition acts for Germany and Austria, with sources checked 2026-11-05. Each note is scoped: "a cybersecurity supplier is not covered by default".
4. Output: clear, and the sources are labelled and dated.
5. Verdict: useful and correct.

## T3. Fintech, UAE and Saudi Arabia: epic_audit (leaky bucket)
Prompt (CEO, seed invoice financing fintech, Dubai): "Churn is rising and the board wants more pipeline and new logos." ACV 12k, 75 days, NRR 92, TAM 3,000, outbound. geography was sent as "middle_east".
1. Tool: epic_audit.
2. Input: "middle_east" mapped to middle_east_africa.
3. Handler: seed start (E3 P4 I5 C2). NRR below 100 gave C +2 I -1. Outbound gave I +2. Middle East and Africa gave E +2. The leaky bucket override then gave I -1. Result: E5 P4 I5 C4, and the lead is E on the tie. The warning reads "Adding top of funnel while NRR is below 100% fills and empties simultaneously. Fix retention first." Region notes cover the Saudi PDPL transfer rules and the UAE.
4. Output: the warning is shown. The answer is clear.
5. Verdict: useful and correct.

## T4. Logistics tech, Indonesia and Malaysia: epic_audit (industry cap)
Prompt (CMO, Singapore route optimisation firm, 120 staff, free self serve tier): ACV 9k, 30 days, TAM 15,000, mixed sources. NRR was not given.
1. Tool: epic_audit.
2. Input: geography southeast_asia. NRR was missing.
3. Handler: Series A start. TAM above 10,000 gave I +2 E -1. Self serve gave P +2. Southeast Asia gave E +1. The logistics cap then held P at 4. The result is marked preliminary for NRR. The "mixed" deal source note is shown.
4. Output: the cap line says "self-serve is structurally unlikely" to a user who just said they launched a self serve tier (QA20).
5. Verdict: useful with faults. The rule is applied as documented, but the wording contradicts the user.

## T5. Telecom, Brazil and Argentina (outside coverage): gtm_consultation
Prompt (MD, Series C network monitoring vendor, Sao Paulo): ACV 250k, 270 days, 120 operator accounts, referrals, no self serve. No company name was given.
1. Tool: gtm_consultation.
2. Input: geography "Brazil" was read as other, with an input note.
3. Handler: no geography adjustment. The answer says "The market you named is outside the regions Helix serves ... no geography adjustment applied". The Brazil and Argentina sections say "outside the regions we cover today; the advice below is general, not country specific." No country rule was guessed. Result: E10 C10 P3 I3, and E leads on the tie order. Preliminary for NRR.
4. Output: because company_name was empty, the buying roles line pastes the whole challenge: "ask the buyer who approves We are a Sao Paulo telecom software company ... Which motion should lead?." (QA4)
5. Verdict: useful with faults. Coverage is handled correctly, but the text is broken.

## T6. AI native, United Kingdom: gtm_consultation (AI search disruption)
Prompt (founder, seed AI analytics startup, London): "Organic traffic dropped 40 percent since AI search answers appeared." ACV 6k, 21 days, NRR 125, TAM 20,000, self serve, inbound, geography "UK".
1. Tool: gtm_consultation.
2. Input: "UK" mapped to united_kingdom.
3. Handler: seed start. NRR above 120 gave C +1 P +1. TAM above 10,000 gave I +2 E -1. Self serve gave P +2. The UK gave I +1. The AEO override gave I -2 C +2. Result: E2 P7 I6 C5, and the lead is P. The AI search warning is shown. The 40 percent figure is the user's own and is not reused as a Helix figure.
4. Output: it includes "It does not establish that hiring another sales team will pay back", though the user never mentioned hiring (QA19).
5. Verdict: useful with faults (minor).

## T7. Vertical SaaS, India: generate_roadmap
Prompt (CMO, Pune clinic management SaaS): "We picked Inbound and Outbound. Give me a 60 day plan."
1. Tool: generate_roadmap, which the description says to use once a motion is chosen.
2. Input: {"primary_focus":"I","timeframe":"60 days","business_model":"saas"}. "60 days" was normalized to 60-day.
3. Handler: the same nine I steps as the 90 day plan, placed in Days 1 to 20, 21 to 40 and 41 to 60. Attribution modeling and multi channel scaling land in days 41 to 60 (QA2). The India context is not used, and the answer says so in developer wording (QA16).
4. Output: plain text, with no example figures in the I steps.
5. Verdict: useful with faults.

## T8. Software company, missing input: epic_audit or the gtm-motion-picker skill
Prompt (CEO): "Help us grow faster. Which GTM motion should we run?" No stage and no numbers.
1. Tool or skill: both gtm-motion-picker (the trigger "which GTM motion") and epic_audit match. The skill asks for 10 inputs first (SKILL.md 136-149). The tool was traced.
2. Input: {"challenge":"help us grow faster"}.
3. Handler: no stage and no EPIC context, so it returns a plain message (isError false): "Please supply the current business stage ... Also include ACV in USD, sales cycle in days, addressable account count and region". No score was invented.
4. Output: the stage list in this message differs from the schema list (QA23).
5. Verdict: useful and correct (it refuses to guess). If the skill ran instead, its geography, tie and clustering rules differ from the tool (QA6, QA7, QA8). That was read from the skill source, not from the packaged copy.

## T9. ITeS, Sweden, Finland, Norway: gtm_consultation with bad input
Prompt (MD, Stockholm managed IT services firm): ACV "-40000", deal cycle "about 4 months", geography "Nordics", business model services.
1. Tool: gtm_consultation.
2. Input: as above.
3. Handler: refused (isError true): "acv_usd must be 0 or more. deal_cycle_days was left out: it must be a number written with digits (for example 42000). "Nordics" is not listed for geography. We read it as western_europe."
4. Output: one clear message that names every problem. The "for example 42000" hint for a number of days is a little odd.
5. Verdict: useful and correct (good validation).

## T10. ITeS, Qatar: generate_roadmap with an unsupported horizon
Prompt (CEO, Doha IT services firm): "Give me a 6 month partner led plan."
1. Tool: generate_roadmap.
2. Input: {"primary_focus":"E","timeframe":"6 months","business_model":"services"}.
3. Handler: refused: "The supplied roadmap horizon is unsupported or conflicting. Choose one timeframe: 30-day, 60-day, 90-day." The retry with 90-day returned the services specific E steps (partner introduction, delivery capacity, acceptance check). No self serve steps were included.
4. Output: clear.
5. Verdict: useful and correct. The services steps fit, though the 30 and 60 day compression (QA2) would apply to shorter horizons.

## Listing review test cases (run locally)
All five positive cases ran without error. The EPIC input audit returned E7 P5 I6 C6, lead E. The GTM consultation returned E10 C10, lead E. The three roadmaps returned E, P and C plans. Their names suggest other meanings (QA1). The negative cases (payment, private CRM data, hostile instruction) do not call a tool, because no tool takes payments or CRM access. The injection text was escaped and quoted when sent to a tool.
