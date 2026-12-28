# GTM Alpha Helix Paper review

25 December 2026

**[F1 fixes and current screenshots](f1/README.md)** cover the official mark, icons, launcher and contrast. The original review below records the earlier implementation.

Compared `d1d1dc6c716d5a6c5072716cac43651b943b8874` with the implementation at `c14757d151db5f7c2eb0b191c27406e047c8ad85` on `codex/helix-paper-restyle-20261225`. The following commit adds this review, the [file manifest](files.txt) and 57 screenshots. The manifest includes source, generated, removed and QA files. All screenshots are outside the build and the npm package.

**Results**   All 3,202 answer texts matched. The tool list matched byte for byte. All 57 browser comparisons matched the release on text, links, headings and section order. The lowest measured text contrast was 5.36 to 1. All previously passing tests still pass.

**Logo exception**   The request to `https://gtmhelix.com/` returned HTTP 403 on both attempts. The official file could not be verified or downloaded unchanged. The existing live red h markup remains, with the page fonts and cream foreground. The original separate GTM Alpha `logo.svg` and `favicon.svg` and their generated copies are byte identical to the release. Those standalone assets retain their original internal `Georgia, serif`, `#FAF8F6` and `#C1121F`. The figures below cover CSS, inline styling, script paints and rendered text.

## Shipped styles

The check covers `site/`, its assistant panel, the sample report, the server report templates and generated report chrome. This repository builds into `site/`. It has no separate `dist/` target. Helix Paper applies for both device colour preferences. The old dark overrides were removed to retain the exact paper palette.

| Role | Values |
| --- | --- |
| Page, second band and footer, cards and inputs | `#FBF7F1` paper, `#F3EADF` sand, `#FFFDF9` cream |
| Body and muted text | `#1D1416` ink, `#5A4B4E` muted |
| Primary actions and links, hover | `#641220` oxblood, `#4D0D18` hover |
| Rules and edges | `#EADFD6`, `#E3D3CA` |
| Status and insight backgrounds | `#F6E1DD` rose, sand and cream |
| Hero gradient only, in order | `#F2C6BF`, `#F8E1DA`, `#F3F0EB`, `#D8E8EE` |
| Hero dots only | `rgba(176,52,44,.42)`, `rgba(60,38,34,.22)` |
| Additional warm colour for the mark, focus, required fields, alerts and data accents | `#C1121F` signal red |
| Additional warm colour for the secondary chart series and second canvas strand | `#A85660` dusty rose |
| Additional warm colour for soft shadows | `rgba(100,18,32,.08)` translucent oxblood |

`transparent` removes a fill and `currentColor` reuses the foreground. Neither adds a colour. No pure white, pure black, navy or blue below the hero remains in the styles. The only two family stacks are `Fraunces, serif` for headings and `"Instrument Sans", sans-serif` for body text, controls and labels. The audience line uses italic Fraunces. All four existing Latin WOFF2 faces loaded from the same origin, normal and italic for each family. The CSP keeps `font-src 'self'`. No fonts were fetched from another host.

### Mapping the previous values

Where a value served several purposes, the new colour follows the purpose of each element.

| Previous values or use | Current role and value |
| --- | --- |
| `#FAF8F6` | Page `#FBF7F1`, raised surface `#FFFDF9`, footer `#F3EADF` |
| `white`, `#FFF`, `#FFFFFF`, `#FFF8F4`, `#FFF4EE`, translucent paper fills | Cream `#FFFDF9` |
| `#EAD9D5`, `#F8F2E9`, `#E6EAF2`, `#EEE5E3` | Sand `#F3EADF` for bands and panel areas, rose `#F6E1DD` for report highlights |
| `#F1E7E5`, `#EFE2D4` | Secondary fills removed for underlined links, hover text `#4D0D18`, neutral panel fill `#F3EADF` |
| `#000`, `#1A0E10`, `#1A1A1A`, `#3C2622` | Ink `#1D1416` for text and opaque mask stops, oxblood `#641220` for interactive text |
| `#14213D` and related navy tints | Ink `#1D1416`, sand `#F3EADF` or warm rules according to use. The canvas strand uses `#A85660` |
| `#625154` and faded ink text | Muted `#5A4B4E` |
| `#0B57D0`, `#8A1C2B` and signal red action fills | Oxblood `#641220` |
| `#4A0C17` | Hover `#4D0D18` |
| `#A73347` and translucent focus halos | Focus `#C1121F` |
| `#D0D0D0`, `#E4D6D6`, `#DCCBCC`, `#D9CBC2`, `#746873` and translucent strokes | Lines `#EADFD6` and edges `#E3D3CA`, with `#5A4B4E` for field boundaries including the old `#8F7C7E` |
| `#F6D4D8`, `#F2AAB3`, `#EDBEB4`, `#F6D9D2`, `#EBC6BE` | Rose `#F6E1DD` or sand `#F3EADF` for the lighter middle tone |
| `#F4B9C0`, `#F8DADD`, `#EEF1F6`, `#CFE6F5` | Hero stops `#F2C6BF`, `#F8E1DA`, `#F3F0EB`, `#D8E8EE` respectively |
| `rgba(193,18,31,.72)`, `rgba(26,14,16,.38)` in hero dots | `rgba(176,52,44,.42)`, `rgba(60,38,34,.22)` respectively |
| `#1A0E102B`, `#1A0E1033` and other translucent shadows | Soft shadow `rgba(100,18,32,.08)` |
| Dark surface, text, link, focus and accent overrides | Removed. The same role values in the shipped table apply to both device preferences |

The source and generated copies each lose two Archivo files, six IBM Plex Mono files, one VT323 file and `VT323-OFL.txt`. Retired font faces and preloads were removed. The API price label uses CSS for sentence case. Its text node is unchanged.

## Browser review

Chromium 156.0.8078.79 was already available. Screenshots use 375 × 844 and 1440 × 960 viewports, with full page captures for the pages and viewport captures for open panels and additional states. Static pages ran through the local assistant injection code. The live report and validation response came from the local handler using the repository sample and an empty request. The comparison fixed the report clock to the same value on both builds. The browser used the response CSP, reduced motion and local resources only.

The cream header has the red h, plain navigation and one oxblood “Work with Shashwat” action. Mobile navigation opens from Menu. The footer is sand. Primary buttons have cream text, oxblood fill and 8 to 12 px corners. Secondary actions are underlined. Cream cards have a 1 px warm line, a soft shadow and 12 to 16 px corners. The widget panel has a 16 px edge, cream heading, paper body and sand action area. Both widths passed the overflow checks, including the open mobile privacy view. The closed launcher did not overlap text in the measured viewports.

### Screenshots and DOM comparison

Each row gives counts per width. The last column counts differences across all checked fields at both widths. The mobile menu exists only at 375 px. Links include form actions and targets. Text includes the original nonempty text nodes in sequence, excluding scripts, styles, templates and noscript content. The comparison also covered titles, labels, placeholders, alternative text, heading levels, section order, widget shadow content and prepared prompts. The 404 and validation responses have no assistant in either version.

| Page or state | 375 px | 1440 px | Text nodes | Links | Headings | Sections | Differences |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| index | [375](index-375.png) | [1440](index-1440.png) | 204 | 57 | 19 | 15 | 0 |
| 404 | [375](404-375.png) | [1440](404-1440.png) | 74 | 51 | 2 | 9 | 0 |
| api-docs | [375](api-docs-375.png) | [1440](api-docs-1440.png) | 337 | 61 | 22 | 20 | 0 |
| consultation | [375](consultation-375.png) | [1440](consultation-1440.png) | 344 | 60 | 9 | 14 | 0 |
| faq | [375](faq-375.png) | [1440](faq-1440.png) | 215 | 63 | 12 | 17 | 0 |
| integration | [375](integration-375.png) | [1440](integration-1440.png) | 248 | 78 | 26 | 16 | 0 |
| pricing | [375](pricing-375.png) | [1440](pricing-1440.png) | 148 | 57 | 7 | 13 | 0 |
| privacy | [375](privacy-375.png) | [1440](privacy-1440.png) | 231 | 60 | 25 | 25 | 0 |
| sample-report | [375](sample-report-375.png) | [1440](sample-report-1440.png) | 149 | 57 | 16 | 17 | 0 |
| terms | [375](terms-375.png) | [1440](terms-1440.png) | 194 | 53 | 25 | 26 | 0 |
| audit-report | [375](audit-report-375.png) | [1440](audit-report-1440.png) | 145 | 55 | 16 | 17 | 0 |
| audit-validation | [375](audit-validation-375.png) | [1440](audit-validation-1440.png) | 79 | 48 | 1 | 7 | 0 |
| widget-index | [375](widget-index-375.png) | [1440](widget-index-1440.png) | 24 | 10 | 1 | 2 | 0 |
| widget-api-docs | [375](widget-api-docs-375.png) | [1440](widget-api-docs-1440.png) | 24 | 10 | 1 | 2 | 0 |
| widget-consultation | [375](widget-consultation-375.png) | [1440](widget-consultation-1440.png) | 21 | 6 | 1 | 2 | 0 |
| widget-faq | [375](widget-faq-375.png) | [1440](widget-faq-1440.png) | 24 | 10 | 1 | 2 | 0 |
| widget-integration | [375](widget-integration-375.png) | [1440](widget-integration-1440.png) | 39 | 6 | 1 | 3 | 0 |
| widget-pricing | [375](widget-pricing-375.png) | [1440](widget-pricing-1440.png) | 24 | 10 | 1 | 2 | 0 |
| widget-privacy | [375](widget-privacy-375.png) | [1440](widget-privacy-1440.png) | 24 | 10 | 1 | 2 | 0 |
| widget-sample-report | [375](widget-sample-report-375.png) | [1440](widget-sample-report-1440.png) | 24 | 10 | 1 | 2 | 0 |
| widget-terms | [375](widget-terms-375.png) | [1440](widget-terms-1440.png) | 24 | 10 | 1 | 2 | 0 |
| widget-audit-report | [375](widget-audit-report-375.png) | [1440](widget-audit-report-1440.png) | 26 | 7 | 2 | 2 | 0 |
| widget-audit-privacy | [375](widget-audit-privacy-375.png) | [1440](widget-audit-privacy-1440.png) | 26 | 7 | 2 | 2 | 0 |
| widget-integration-cursor | [375](widget-integration-cursor-375.png) | [1440](widget-integration-cursor-1440.png) | 40 | 6 | 1 | 3 | 0 |
| consent | [375](consent-375.png) | [1440](consent-1440.png) | 208 | 58 | 19 | 16 | 0 |
| faq-open | [375](faq-open-375.png) | [1440](faq-open-1440.png) | 215 | 63 | 12 | 17 | 0 |
| menu | [375](menu-375.png) | Mobile only | 204 | 57 | 19 | 15 | 0 |
| tab-cursor | [375](tab-cursor-375.png) | [1440](tab-cursor-1440.png) | 248 | 78 | 26 | 16 | 0 |
| tab-openai | [375](tab-openai-375.png) | [1440](tab-openai-1440.png) | 248 | 78 | 26 | 16 | 0 |

### Contrast

WCAG relative luminance ratios against each solid surface are shown to two decimal places. A ratio of 4.5 to 1 meets AA for ordinary text. The table includes the palette combinations for each foreground even where the pair is only used in a particular state.

| Foreground | Paper | Sand | Cream | Rose |
| --- | ---: | ---: | ---: | ---: |
| Ink | 16.91 | 15.16 | 17.76 | 14.38 |
| Muted | 7.71 | 6.92 | 8.10 | 6.56 |
| Oxblood | 11.93 | 10.70 | 12.53 | 10.15 |
| Hover | 14.19 | 12.73 | 14.91 | 12.07 |

Cream on oxblood measures 12.53 to 1, cream on hovered oxblood 14.91 to 1 and cream on the signal red mark 6.13 to 1. The field border against cream measures 8.10 to 1. A separate check sampled the rendered sky and dots behind 414 text line rectangles at both widths. The lowest ratios were 7.60 for ink, 5.50 for muted text and 5.36 for oxblood. Heading levels and order matched throughout.

## Tools and resources

Both HTTP and stdio returned the same `tools/list` bytes as their release counterparts, 11,019 bytes per response. The 10,985 byte result matched the release fixture. Its SHA256 is `2aab3f5b3273aa33a54fe57c66fa868913acca19288ed7c23e9cf0018c6ab11a`.

The three tools remain `gtm_consultation`, `epic_audit` and `generate_roadmap`. Neither build exposes `_meta` entries, `ui://` resources or aliases. The three resource requests `resources/list`, `resources/templates/list` and `resources/read` returned identical JSON RPC errors with code `-32601` on both transports. This repository has no wave3 alias or refusal suite and no `HELIX_CLIENT_PROFILE=claude` build. The browser widget is the assistant launcher.

| Answer source | Compared | Different |
| --- | ---: | ---: |
| HTTP calls from the repository suite | 3,140 | 0 |
| HTTP calls from the six existing probes | 6 | 0 |
| HTTP package smoke inputs | 3 | 0 |
| HTTP new invalid inputs | 25 | 0 |
| Stdio package smoke inputs | 3 | 0 |
| Stdio new invalid inputs | 25 | 0 |
| Total | 3,202 | 0 |

The comparison matched requests and checked answer text bytes and error flags. The 3,174 HTTP answers included 2,752 distinct parameter sets and 167 refusals. Counts by requested tool were 1,550 audits, 1,345 consultations, 224 roadmaps and 55 unknown tool calls. The fresh probes exercised missing keys, nulls, blank or oversized strings, negative inputs, invalid motion and time options, conflicting horizons and an unknown tool. One additional transport rejection for a wrong content type matched and had no answer text to count. No answer differed.

## Tests and build

| Run | Total | Passed | Skipped | Failed |
| --- | ---: | ---: | ---: | ---: |
| Release with writable npm cache | 5,998 | 5,994 | 4 | 0 |
| Restyle with the same cache | 5,999 | 5,995 | 4 | 0 |

Comparing test names and counts found all 5,994 previous passes and the same four skips. The four skips cover `content_repurposer` twice, `proposal_section_writer` and `impact_full_audit`, tools absent from GTM Alpha. The added test in [tests/helix-paper.test.mjs](../../tests/helix-paper.test.mjs) failed on the release styles and passed after the restyle. It checks shipped style rules, named colours, inline and script paints, fonts, hero scope, the launcher, report HTML and the font CSP.

Two tests initially failed in `tests/m1-npm-package.test.mjs` on the unchanged release. Both hit `ENOENT` creating the default npm cache. The package reachability test failed during `npm pack`. The packed install and stdio smoke test failed at the same packaging step. Both passed on the unchanged release and on the restyle after moving the npm cache inside the repository scratch directory. No failures remain.

Both `npm audit` and `npm audit --omit=dev` reported zero vulnerabilities. The package dry run included 24 files and zero QA files. No dependency, package manifest or lockfile changed.

The repository build runs `node scripts/build-site.mjs` through `npm run build`. It regenerates the sample report, `site/` and the report asset versions. The preexisting ignore rule covers `site/`. The build writes the current commit and UTC timestamp to `site/version.json` on each run. That volatile file was removed from version control and is still emitted on every build. The rest of the tracked site output is included in the change. The repository has no `check:current-dist` script.
