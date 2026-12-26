# GTM Alpha Helix Paper second recheck

26 December 2026

**READY at `f92e725f`. Open findings total 0 blockers, 0 majors and 0 minors.** Both remaining brand issues are closed. The earlier icon, launcher and contrast fixes hold.

I verified the full source revision with `git ls-remote` before testing. The new report branch was absent. I read the first recheck at `803a9bfc` with `git show`. The narrow round adds the assistant mark in `ed73eb0c`, corrects the palette in `bc318971` and refreshes the evidence in `f92e725f`. Checks below refer to the source head before any rebase.

## Findings

| ID | Grade | Status | Evidence at 375 and 1440 px |
| --- | --- | --- | --- |
| B1 | Blocker | Closed | Every open panel had exactly one official span before the title and Close button. All visible page and report marks matched the same source. |
| B4 | Blocker | Closed | Sand replaces the extra rose. Hero dots use oxblood and ink. No retired paints appeared in active or inactive shipped rules, reports or panels. |
| B2 | Blocker | Remains closed | The two SVG paths and both binary icons match their official sources byte for byte at the root and in `site/`. |
| B3 | Blocker | Remains closed | All four launcher corners measured 12 px on mobile and 10 px on desktop across 57 closed and open observations. |
| M1 | Major | Remains closed | At each width consent and inactive tabs measured 17.76 to 1, both setup copy actions 12.53 to 1 and the footer sublabel 10.70 to 1. |

## Page and panel evidence

I ran Chromium 156 locally at 375 by 844 and 1440 by 960, using the repository edge injection, report handler, local assets, a fixed report clock and reduced motion. The table counts the paired states at each width. Each row passed the mark and palette checks. The 404 page and four error responses intentionally have no assistant.

| States | Mobile | Desktop | Result |
| --- | ---: | ---: | --- |
| Home, 404, API documentation, consultation, FAQ, integration, pricing, privacy, sample report and terms, each in source and published form | 20 | 20 | Each header has the official mark. Each tree contains 19 spans, including the nine h footers. |
| Audit report, validation, malformed input, oversized input and wrong method | 5 | 5 | Correct marks and palette across responses with statuses 200, 400, 400, 413 and 405. |
| Consent, expanded FAQ, two alternative tabs and the mobile menu | 5 | 4 | All visible marks retain their dimensions and colours. |
| Open assistant on all nine eligible static pages and the audit result | 10 | 10 | One mark per panel, with no clipping or overlap. |
| Expanded audit privacy, alternate setup selector and both alternate integration tabs with the panel open | 4 | 4 | The mark stays in the heading and the panel remains within the viewport. |
| Total | 44 | 43 | All 87 passed. |

The 28 open panels measured 355 px wide on mobile and 440 px on desktop. I also ran 115 checks per width covering all five role buttons, all seven setup selections, both audit suggestions, both privacy states and reopening the panel. All 230 kept the mark, label and close control aligned. No horizontal document or panel overflow occurred.

After excluding the new decorative h from the shadow text comparison, all 87 DOM comparisons matched both `5ecedcb9` and `8bf55860` on text, destinations, headings, section order, labels and prepared prompts. All six current screenshots in `qa/helix-paper-restyle-20261225/f1/` matched fresh captures byte for byte, covering integration, its open setup panel and home consent at each width.

## Official sources and palette

The main site at `b53242a2` supplies the span in `public/index.html`, the mark rules in `public/assets/helix.css` and the radius in `public/assets/helix-look.css`. I compared the source rules and computed styles, including the shadow root. The exact element is `<span class="hx9-mark" aria-hidden="true">h</span>`. See `assistant/panel.mjs:13` through line 15, `assistant/launcher.css:95` through line 97, `assets/helix.css:92` and `assets/helix-look.css:49`.

The centred grid has a 9 px radius, 3 px bottom padding, signal red background and white foreground. Its font is italic 700 Georgia, "DejaVu Serif", serif with unit line height. The box and font measure 34 px and 26 px on mobile, 40 px and 30 px on desktop. The remaining text uses Fraunces and Instrument Sans. Both families loaded normal and italic faces locally.

| Asset | Official source | SHA256 prefix | Full bytes |
| --- | --- | --- | --- |
| `favicon.svg` and `logo.svg` | Tools hub master `0aaaf573`, `public/favicon.svg` | `43403cc6` | Equal including line endings |
| `favicon.ico` | Main site `b53242a2`, `public/favicon.ico` | `51ca84ab` | Equal |
| `apple-touch-icon.png` | Main site `b53242a2`, `public/apple-touch-icon.png` | `d1caed5a` | Equal |

The required official SVG contains its own cream glyph. I treated its unchanged bytes and the official white live glyph as mark exceptions, consistent with the first recheck. No live mark uses cream or Fraunces.

I checked 35 shipped and server files covering CSS, inline styles, HTML, script paints, report templates and the shadow panel, plus the artwork above. The authored colours outside the exceptions are the 13 supplied tokens. The 8 percent shadow uses the oxblood token with transparency. The former rose now resolves to `#F3EADF`, including the report focus block. The two hero layers use `#641220` at 29 percent opacity and `#1D1416` at 18 percent. See `assets/helix.css:7`, lines 162 and 166, and `netlify/lib/analyze.js:283`. The updated tests explicitly reject all three retired paints.

Outside the h, `#C1121F` is limited to focus, the error border and chart bars, fills and strokes. I traced direct uses and the signal and bar variables through page, report and widget CSS. The launcher focus rule is at `assistant/launcher.css:30`. The error border and chart rules are in `assets/helix.css:396`, lines 439 and 494 through 505, and `assets/helix-look.css:158`.

## Regression evidence

The launcher radii come from `assistant/launcher.css:39` and line 174. I measured contrast on the computed surfaces for consent and inactive tabs in `assets/helix-look.css:305` and line 868, setup controls in `assistant/launcher.css:109` and footer text in `assets/helix.css:614`. The four ratios are unchanged from the first recheck. Sampling the gradient behind 414 text rectangles with content hidden gave minima of 6.40 on mobile and 5.53 on desktop.

| Revision | Tests | Passed | Skipped | Failed |
| --- | ---: | ---: | ---: | ---: |
| Original review `5ecedcb9` | 5,999 | 5,995 | 4 | 0 |
| First recheck `8bf55860` | 6,003 | 5,999 | 4 | 0 |
| Current `f92e725f` | 6,005 | 6,001 | 4 | 0 |

I ran `npm ci` and the full `npm test` suite on the current revision and compared test names and multiplicities against the two earlier run logs. Every prior pass remains. The two new tests cover B1 and B4. Both `npm audit` and `npm audit --omit=dev` reported zero vulnerabilities. The credential scan passed.

The repository publishes `site/` and has no separate dist target. The default build and direct site regeneration each matched all 65 tracked files byte for byte. Only the ignored version record was extra. It identified `f92e725f`. The repository repeat build check passed, including 119 asset references and four local function bundles. All 24 package files match the original review in path and content.

### Tool contract and answers

I replayed the first recheck's 3,150 repository calls, covering 2,728 distinct parameter sets, against fresh processes at `5ecedcb9` and `f92e725f`. Additional probes exercised 12 valid and 12 invalid inputs for each of the three tools over both transports.

| Inputs and transport | Calls | Answer texts | Complete response differences |
| --- | ---: | ---: | ---: |
| Repository cases over stdio | 3,150 | 3,143 | 0 |
| Additional cases over stdio | 72 | 72 | 0 |
| Additional cases over local HTTP handler | 72 | 72 | 0 |
| Total | 3,294 | 3,287 | 0 |

Seven matching protocol errors had no answer text. On each transport `tools/list` matched the baseline byte for byte at 11,019 bytes and the result matched the pinned fixture. The methods `resources/list`, `resources/templates/list` and `resources/read` returned the same method unavailable error `-32601` as before. The server diff is confined to the requested report colour and asset versions.

## Release rebase

**Clean onto `5b1594a0`.** I confirmed the release head with `git ls-remote`. In a separate detached worktree I rebased all 12 restyle commits from their common ancestor `d1d1dc6c` onto the release head. Git completed without conflicts or manual resolutions. I verified release ancestry, the 12 replayed commits and a clean working tree. The only differences from `f92e725f` were the timeframe handler and two test files. All three matched the release versions byte for byte.

The rebase was a local compatibility check. The suite and answer comparisons above cover the requested source head. The report branch starts at that original head. No rebased commit was pushed.
