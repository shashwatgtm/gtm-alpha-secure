# GTM Alpha Helix Paper recheck

26 December 2026

**NOT READY. Two brand blockers remain. No open majors or minors.**

The page marks, icons, launcher corners and four contrast fixes pass. The widget headers lack the required h. The shipped palette still includes three colours outside the supplied list. These are independent release requirements.

I used `git ls-remote` to verify the source at `8bf55860` and the absence of the report branch before starting. I read `REVIEW-HELIX-PAPER-RESTYLE-ALPHA-20261225.md` with `git show` at `3b34cc1a`. The reviewed tree `5ecedcb9` is an ancestor of F1. The four fixes are `ba07a478`, `987e4a62`, `be0dd017` and `9c28d538`. The final commit adds only evidence.

## Findings

| ID | Grade | Status | Evidence at 375 and 1440 px |
| --- | --- | --- | --- |
| B1 | Blocker | Still open for widgets | All page and report h marks match. All 28 open panel states lack the required span. The header in `assistant/panel.mjs:13` appends only an h2 and a Close button. The shipped copy agrees. |
| B2 | Blocker | Closed | Source and published icons match the official files in full. Both logo paths use the approved SVG. The standalone SVG check now covers the published artwork. |
| B3 | Blocker | Closed | All four launcher radii measure 12 px on mobile and 10 px on desktop, both closed and open. See `assistant/launcher.css:34` through line 45 and lines 162 through 171. |
| M1 | Major | Closed | Consent and inactive tabs return to 17.76, setup copy controls to 12.53, and footer copy improves to 10.70. Both widths meet or exceed the original comparisons. |
| B4 | Blocker | New under the explicit palette rule | The rose fill and both hero dot colours fall outside the 13 tokens. The test explicitly permits all three. |

The original review had three blockers, one major and no minors. Two of those blockers and the major are closed. I counted the missing widget mark once under B1 because the current brief explicitly requires it in widget headers. F1 documents that it kept the existing text only header. I treated the additional palette finding as a brand blocker, consistent with the original grading of unapproved colours. The earlier acceptance of dusty rose needs no exception here because F1 removed it.

## Official artwork

The source was the main site at `b53242a2`, including `public/index.html`, `public/assets/helix.css` and `public/assets/helix-look.css`. The page markup matches `<span class="hx9-mark" aria-hidden="true">h</span>`. There are 19 instances across ten published HTML files. The sample report has a header h and an alpha in the footer. The server responses also use the official span.

The base and both responsive mark rules match the source. See `assets/helix.css:92`, lines 143 and 550, and `assets/helix-look.css:49`. The computed grid centres the white `#FFFFFF` glyph on `#C1121F`, with 3 px bottom padding and a 9 px radius. The stack is italic 700 Georgia, "DejaVu Serif", serif with unit line height. Desktop measures 40 by 40 px with 30 px type. Mobile measures 34 by 34 px with 26 px type. No live Fraunces or cream h appeared. The panel uses a shadow root. Its stylesheet at `assistant/launcher.css:85` styles the heading row and has no mark rule. The page rule cannot style a mark inside that root.

| Asset at root and in `site/` | Official source | SHA256 prefix | Full byte comparison |
| --- | --- | --- | --- |
| `favicon.svg`, `logo.svg` | Tools hub master `0aaaf573`, `public/favicon.svg` | `43403cc6` | Equal including line endings |
| `favicon.ico` | Main site `b53242a2`, `public/favicon.ico` | `51ca84ab` | Equal |
| `apple-touch-icon.png` | Main site `b53242a2`, `public/apple-touch-icon.png` | `d1caed5a` | Equal |

All ten published pages reference the SVG. The official SVG itself contains a Georgia h in `#FAF8F6`. I preserved that exception because changing its fill would break the required byte equality. The new tests at `tests/helix-paper.test.mjs` pin the icons and inspect standalone SVG. The independent comparison used the complete Git blobs.

## Colour and type

Signal red passes the role check. Outside official artwork it appears in focus outlines and rings, the error border and chart data including bars, arcs and SVG shapes. See `assets/helix.css` lines 8, 34, 306, 336, 396, 439, 494 to 505 and 637, `assets/helix-look.css:158`, `assets/site-access.css:35` and `assistant/launcher.css:29`. The canvas no longer draws in signal red or dusty rose. Required indicators and the pricing exclusion use oxblood.

| Outside the 13 tokens | Source and observed use |
| --- | --- |
| `#F6E1DD` | `assets/helix.css:7` defines rose. The API badge at `api-docs.html:388`, consultation notes, policy highlights and report focus panels use it. See also `site/sample-report/index.html:221`. |
| `rgba(176,52,44,.42)` | First hero dot layer at `assets/helix.css:162`. |
| `rgba(60,38,34,.22)` | Second hero dot layer at `assets/helix.css:166`. |

The same declarations ship in `site/`. The allowlists at `tests/helix-paper.test.mjs:9` through line 18 explain the green test. I counted translucent oxblood shadows as the supplied oxblood token at 8 percent opacity. Transparent and inherited paints introduce no new hue. The only pale blue stop is in the hero. The only rendered text stacks outside the official artwork were Fraunces and Instrument Sans with generic fallbacks. All four normal and italic faces loaded locally.

## Contrast

WCAG ratios use the computed foreground and actual backing surface, including the footer label opacity. The original release was `d1d1dc6c`. The results were the same at both widths.

| Element | Original release | Reviewed tree | F1 |
| --- | ---: | ---: | ---: |
| Consent primary | 17.76 | 12.53 | 17.76 |
| Inactive tabs | 17.76 | 12.53 | 17.76 |
| Setup copy actions | 12.53 | 11.93 | 12.53 |
| Footer sublabel | 8.61 | 6.56 | 10.70 |

See `assets/helix-look.css:305` and line 868, `assistant/launcher.css:104` and `assets/helix.css:614`. The consent choice uses ink on cream with an oxblood border. Both setup copy controls use oxblood on cream. The footer uses opaque oxblood on sand. Testing the gradient with overlaid content hidden gave a minimum of 6.29 on mobile and 5.36 on desktop across 414 text rectangles.

## Browser evidence

Chromium 156 ran locally at 375 by 844 and 1440 by 960 with reduced motion, local assets, a fixed report clock and external requests isolated. I used the repository edge injection for published pages and invoked the local report handler for success, validation, malformed input, oversized input and wrong method. Their respective statuses were 200, 400, 400, 413 and 405.

All 87 paired states matched against `5ecedcb9` on text, destinations, headings, structural order, labels and prepared prompts. This covers the review's 85 states and an additional setup selector state at both widths. The comparisons included 19,369 text nodes, 5,753 targets, 1,482 headings and 1,455 structural elements, including repeated content. No horizontal document or panel overflow appeared. Three desktop baseline captures timed out under concurrent load and succeeded on retry.

| Coverage | Mobile | Desktop |
| --- | ---: | ---: |
| Source and published versions of home, 404, API documentation, consultation, FAQ, integration, pricing, privacy, sample report and terms | 20 | 20 |
| Server responses | 5 | 5 |
| Consent, expanded FAQ, alternate tabs and mobile menu where present | 5 | 4 |
| Open panels including expanded audit privacy and setup variants | 14 | 14 |

The 28 open panels measured 355 or 440 px wide with 16 px corners. Each contained zero marks in the heading. The launcher retained the correct corners across 57 open and closed observations. The 404 and error responses had no launcher.

All six current PNGs in `qa/helix-paper-restyle-20261225/f1/` are committed. Both integration pages, both setup panels and both home consent views match fresh Chromium screenshots byte for byte. The 57 images one directory above are explicitly historical. I reproduced 48 of those 57 exactly against the earlier tree. Nine varied in the mobile home graphic, audit metadata, tab views or expanded audit privacy panel. They predate F1 and are excluded from the six current screenshot checks.

## Regression evidence

| Check | Reviewed tree | F1 |
| --- | ---: | ---: |
| Full suite | 5,999 | 6,003 |
| Passed | 5,995 | 5,999 |
| Skipped | 4 | 4 |
| Failed | 0 | 0 |
| Full npm audit vulnerabilities | 0 | 0 |
| Production npm audit vulnerabilities | 0 | 0 |

Clean installs used a writable scratch cache. Every earlier passing test name and its multiplicity remain, as do the four skips. The only test file changed is `tests/helix-paper.test.mjs`. In an additional instrumented run to collect requests, the same 250 ms timing assertion in `tests/run40s-escape.test.mjs:73` failed on both revisions under load. All 11 tests in that file passed on each isolated rerun with instrumentation. Neither full suite had that failure.

There is no separate dist target. Both `npm run build` and direct execution of `scripts/build-site.mjs` reproduced all 65 tracked files in `site/` byte for byte. The only extra file was the ignored version record. A local GET returned 200 with version 1.3.24 and revision `8bf55860`. The repeat build check in `scripts/verify-small-build.mjs` passed with 119 asset references checked and four functions bundled locally. The credential scan passed. Both package dry runs contained the same 24 paths with identical tracked bytes. The manifest and lockfile are unchanged.

The F1 diff leaves tool handlers, answer logic and the CLI unchanged. The six edits in `netlify/lib/report-chrome.js` only update asset versions. On HTTP and stdio, `tools/list` matched byte for byte at 11,019 bytes and matched the pinned three tool result. There were no metadata changes. On each transport, `resources/list`, `resources/templates/list` and `resources/read` returned the same method unavailable error as before, code `-32601`.

The instrumented tests and six repository probes produced identical input multisets with 2,728 distinct parameter sets. I replayed every occurrence over stdio. The additional cases exercise 12 valid and 12 invalid requests per tool, varying deal size, cycle length, motion, horizon, missing values, whitespace and types.

| Comparison | Calls | Success | Tool errors | Protocol errors | Response differences |
| --- | ---: | ---: | ---: | ---: | ---: |
| Repository inputs on stdio | 3,150 | 3,007 | 136 | 7 | 0 |
| Additional inputs on stdio | 72 | 36 | 36 | 0 | 0 |
| Additional inputs on HTTP | 72 | 36 | 36 | 0 | 0 |

All 3,287 answer texts matched as part of the complete responses. The seven protocol errors had no text blocks.

## Release decision

Add the official span and matching responsive rules inside the widget header. Replace the extra rose and both dot paints with supplied tokens and tighten the test allowlists. Recheck those surfaces at both widths and refresh affected screenshots. This report changes no application or generated files.
