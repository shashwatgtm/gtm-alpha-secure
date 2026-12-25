# GTM Alpha Helix Paper review

**NOT READY** at `5ecedcb9` against `d1d1dc6c`. Three brand blockers, zero other blockers, one major and zero minors. The R addendum leaves the verdict unchanged.

## Findings

| ID | Severity | Evidence and effect | Required change |
| --- | --- | --- | --- |
| B1 | Brand blocker | `index.html:400` and `index.html:515` draw the h with live text. `assets/helix.css:92` and `assets/helix-look.css:49` construct its red square, type and cream foreground. The same construction reaches the generated pages and report chrome at `netlify/lib/report-chrome.js:4` through line 6. | Supply the official h file unchanged wherever the h appears. The live origin check was denied by the Cloud proxy. The markup itself proves that no official file is used here. |
| B2 | Brand blocker | `favicon.svg:3`, `logo.svg:3`, `site/favicon.svg:3` and `site/logo.svg:3` use Georgia and #FAF8F6 for an alpha glyph. All ten published pages reference the favicon, including `site/index.html:291`. The official h exception does not cover these assets. `tests/helix-paper.test.mjs:65` omits standalone SVG. | Replace the nonexempt assets with approved files. Map the near cream to #FFFDF9 and use only permitted type in nonexempt art. Include standalone SVG in the check. Keep the official h intact. |
| B3 | Brand blocker | `assistant/launcher.css:161` through line 169 and `site/assistant/launcher.css:168` give the mobile launcher two square corners. At 375 px its computed radii are 12, 0, 0 and 12 px. The gate requires 8 to 12 px on buttons. | Round all four corners. The 1440 px launcher already has four 10 px corners. |
| M1 | Major | Some controls and small text have lower contrast at both widths. The consent primary falls from 17.76 to 12.53 and the setup panel secondary from 12.53 to 11.93. See `assets/helix-look.css:304`, `assistant/launcher.css:45` and `assistant/launcher.css:100`. | Resolve the explicit no regression rule with the required palette before release. The affected controls still pass AA. |

B3 applies the corner rule to the edge attached launcher. M1 applies the comparison to individual controls. An AA pass alone would give a different assessment of M1.

## Scope and build

The exact remote refs matched both dispatch revisions. The base is an ancestor. The four commits `5716f1dd`, `3ac07712`, `c14757d1` and `5ecedcb9` all end in `[skip netlify] [skip ci]`. The last commit adds review evidence. I tested the final tree in a scratch clone with a separate base checkout.

| Check | Base | Head |
| --- | --- | --- |
| Tests | 5,998 total, 5,994 passed, 4 skipped, 0 failed | 5,999 total, 5,995 passed, 4 skipped, 0 failed |
| Full audit and production audit | 0 and 0 | 0 and 0 |
| Package dry run | 24 files | Same 24 files and contents |
| Default build and direct regeneration | Only the tracked version record changes | Clean after each build |

The uninstrumented `npm test` runs reproduced the suite counts. No failing tests to list. All prior passing test names and multiplicities remain. The same four cases for tools outside this product are skipped. Only `tests/helix-paper.test.mjs` was added. No prior assertion or skip changed. The manifest and lockfile are identical. No dependency was added.

I ran `npm ci`, `npm run build` and `node scripts/build-site.mjs` in order. Both head status checks were empty. Direct byte comparison against Git matched all 65 tracked files under `site/`. The second build reproduced their bytes. The only extra file was the generated version record. There is no separate dist output.

## Tool contract and answer bytes

There is one build profile. The source has no client profile selector. The stdio listing matched in full at 11,019 bytes per reply and the result matched the pinned 10,985 bytes in `tests/fixtures/release-production-tools.json`. The repository tests also verified the HTTP listing. All three tools remain. There are zero `_meta` changes and no `ui://` resources or hashed aliases on either side. Resource listing, template listing and reading gave the same method unavailable response in each build. There is no wave3 suite here. The existing alias and refusal cases passed, including `tests/qa-fixes-20261225.test.mjs`. The assistant is a web panel injected by `netlify/edge-functions/assistant-launcher.js:2` or `netlify/lib/premium-audit.js:201`.

I captured tool parameters locally at request construction during both complete suites and the six repository probes. Both multisets matched, with 2,728 distinct parameter sets. I replayed all occurrences through both `bin/cli.js` processes. Each comparison checked the complete response bytes and each returned text block in order.

| Stdio inputs | Calls | Success | Tool error | Protocol error | Differences |
| --- | ---: | ---: | ---: | ---: | ---: |
| Repository suite and six probes | 3,150 | 3,007 | 136 | 7 | 0 |
| New probes across all three tools | 72 | 36 | 36 | 0 | 0 |
| Total | 3,222 | 3,043 | 172 | 7 | 0 |

The new cases use 12 valid and 12 invalid inputs per tool. They vary deal size and duration, motion and time horizon, empty text, whitespace, missing content and wrong types. The seven protocol errors have no text blocks. Their full replies also matched. All 3,215 answer texts matched.

## Colour and type inventory

I checked root sources, the generated tree, all ten shipped stylesheets, inline styles, embedded styles, SVG, script paints, the shadow panel, sample and server templates, including inactive rules. The table lists distinct paints across those surfaces. The named extra roles are documented at `qa/helix-paper-restyle-20261225/README.md:24` through line 26.

| Role | Values |
| --- | --- |
| Page, bands and footer, raised surfaces and fields | #FBF7F1, #F3EADF, #FFFDF9 |
| Body and muted copy | #1D1416, #5A4B4E |
| Actions and hover | #641220, #4D0D18 |
| Rules and edges | #EADFD6, #E3D3CA |
| Status and insight fill | #F6E1DD |
| Hero gradient only | #F2C6BF, #F8E1DA, #F3F0EB, #D8E8EE |
| Hero dots only | rgba(176,52,44,.42), rgba(60,38,34,.22) |
| Focus, required fields, alerts, mark and data accents | #C1121F |
| Secondary chart and canvas strand | #A85660 |
| Soft shadows | rgba(100,18,32,.08) |
| No fill or inherited paint | transparent, currentColor |
| Nonexempt alpha artwork | #C1121F and #FAF8F6. The latter maps to #FFFDF9 under B2. |

No pure white or black or other near copies remain in the shipped styles. The pale blue stop is confined to `assets/helix.css:159` through line 166 and its generated copy. No blue or navy below the hero. The warm canvas strokes also use opacity. No cool status fills or blue buttons appeared.

Every computed text family in the page and widget runs was Fraunces with generic serif or Instrument Sans with generic sans-serif. Headings use Fraunces. Audience lines use italic Fraunces where present. Body and button text use Instrument Sans. The sole extra declared family is Georgia with serif in B2. All four normal and italic WOFF2 faces came from local repository files under `assets/fonts/` and `site/assets/fonts/`. No external font requests. There is no remaining Archivo, IBM Plex Mono, VT323, VT323 licence, Unbounded or monospace in the shipped page and widget styles. Retired payment pages are outside the publish list. The pricing badge displays in sentence case through CSS at `api-docs.html:386` through line 396. Existing acronyms, protocol identifiers and the footer wordmark retain their spelling.

## Screenshots and DOM

I captured 85 head screenshots locally and compared 85 states against base in Chromium at 375 by 844 and 1440 by 960. Each static row covers the root and generated page at both widths. Generated pages used the repository edge injection. Server states used the local handler and a fixed report clock. External scripts were isolated. These are local renders. No image is included in the review commit.

At 375 the shared cream header is 63 px high with the red text h, one oxblood action and a menu. At 1440 it is 69 px high with plain navigation and one oxblood action. The footer is sand at both widths. On all ten static pages the first band after the hero is sand. Page primary actions use cream on oxblood with 8 px corners. Secondary actions use underlined oxblood links. Raised page cards use cream, a 1 px warm border, 14 px corners and a soft shadow. B1 and B2 apply across the static pages. No document overflowed horizontally.

| Page or state | 375 px | 1440 px |
| --- | --- | --- |
| `index.html` | Heading wraps above a single column example card | Wide hero with chart card and aligned actions |
| `404.html` | Recovery links stack above the app band | Recovery links form a row above sand |
| `api-docs.html` | Endpoints stack with copy controls | Sidebar beside cream endpoint cards |
| `consultation.html` | Audience line wraps above the stacked form | Wide intro with a bounded cream form and oxblood submit |
| `faq.html` | Disclosure rows fit the narrow column | Groups sit below the full width sand strip |
| `integration.html` | App tabs wrap with one active fill | Tabs share one row above setup instructions |
| `pricing.html` | Plan cards stack with filled actions | Two plans sit side by side |
| `privacy.html` | Intro and policy copy wrap inside the margins | Narrow reading column below the hero |
| `sample-report/index.html` | Example and score panels stack, launcher shows text | Example and overview share a row above the report |
| `terms.html` | Rose note wraps above numbered sections | Intro, strip and policy column stay distinct |
| Audit result | Actions wrap above stacked score cards | Underlined actions above the wide cream report |
| Validation | Missing field list wraps below one heading | List stays in the central column |
| Malformed input | Error heading wraps above a return link | Short explanation above the sand footer |
| Oversized input | Size message wraps above the return action | Two line heading in the reading column |
| Wrong method | Short recovery message above the footer | Recovery link below the large heading |
| Consent | Fixed bar groups the two choices | Slim bar with filled and underlined choices |
| Open FAQ | First answer expands below its summary | Answer remains aligned under its question |
| Mobile menu | Cream menu opens below the header | Desktop navigation replaces the menu |
| Alternate editor tab | Middle tab active in a wrapped group | Middle tab active above editor setup |
| Alternate chat tab | Last tab active on the next row | Last tab active above chat setup |

The open panel is 355 px wide on mobile and 440 px on desktop. It has a cream frame, 1 px warm edge, 16 px radius, soft shadow, paper body and sand action area. The role buttons have 10 px corners. B3 affects the closed and open launcher at 375. The 404 page and server error responses have no panel.

| Open widget | 375 px | 1440 px |
| --- | --- | --- |
| Home | Role buttons wrap over two lines | Roles fit one row above topic links |
| API documentation | Two columns of topic links | Topic grid above a full width action |
| Consultation | Short panel with a single next action | Compact audit panel beside the intro |
| FAQ | Topics wrap inside the narrow panel | Panel stays right of the disclosure column |
| Integration | Connector selector above a wrapped address area | Selector and copy action fit the setup panel |
| Pricing | Sand action area below the topic grid | Panel floats above the plan area |
| Privacy | Close link stays beside the heading | Reading column remains visible to the left |
| Sample report | Text launcher below the general panel | Shorter text launcher below the panel |
| Terms | Role group wraps above the topic grid | Single row of roles with an underlined close action |
| Audit result | 730 px high with question field and suggestions | 703 px high with next action below suggestions |
| Audit privacy expanded | 748 px high with internal scrolling | Panel reaches its 780 px height limit |
| Alternate editor tab | Setup panel opens over wrapped tabs | Setup controls remain in the right panel |
| Alternate chat tab | Same setup panel over last active tab | Selector remains available above the address |

The DOM comparison covered nonblank text nodes outside scripts and styles, links and form targets, heading levels and text, and ordered structural sections including shadow content. Across repeated states it compared 12,202 text nodes, 3,709 targets, 907 headings and 939 sections. All 85 comparisons matched. No new user facing words or destination changes were found. Asset version parameters were outside navigation comparisons.

## Accessibility

Ratios below use WCAG relative luminance. Ordinary text requires 4.5 to 1. The grid gives foreground against each surface.

| Foreground | Paper | Sand | Cream | Rose |
| --- | ---: | ---: | ---: | ---: |
| Ink | 16.91 | 15.16 | 17.76 | 14.38 |
| Muted | 7.71 | 6.92 | 8.10 | 6.56 |
| Oxblood | 11.93 | 10.70 | 12.53 | 10.15 |
| Hover | 14.19 | 12.73 | 14.91 | 12.07 |

Cream on oxblood measures 12.53 to 1. Cream on hover measures 14.91 to 1. Cream on signal red measures 6.13 to 1. I sampled the backgrounds behind 360 hero text rectangles with the glyphs hidden. Ink, muted and oxblood minima were 10.30, 6.47 and 6.29 at 375 and 7.60, 5.71 and 5.36 at 1440. The corresponding lowest hero ratio across both widths improved from 5.20 to 5.36. Heading order was identical.

M1 covers declines at individual elements. At both widths the consent primary moves from ink on cream at 17.76 to cream on oxblood at 12.53. Inactive integration tabs move from ink to oxblood on cream, also 17.76 to 12.53 at `assets/helix-look.css:867`. The panel secondary changes from oxblood on cream to oxblood on paper, 12.53 to 11.93. The footer sublabel at `assets/helix.css:614` retains 80 percent opacity and moves from ink to oxblood on sand, 8.61 to 6.56. No observed AA failure. Retaining the mandated button pair limits how far contrast can be increased without a gate decision.

## Safety and publication

The tracked file scan at `scripts/check-credentials.mjs` passed. The change introduced no new client or prospect identity in shipped text. Existing public examples and branding remain visible in the implementation branch screenshots. Its 57 images are excluded from the site and package. This report adds no image. I found no evidence of a new disclosure in shipped content. Git history alone cannot certify every prior push by other actors. The only authorized write for this review is the new report branch. No merge, tag, pull request, deployment or hosting CLI was used.

## R addendum

### Version record

The base tracks `site/version.json`. The head does not. The existing ignore rule at `.gitignore:26` applies. Both the default build and direct regeneration produced the file. A local HTTP GET from the publish directory returned 200 with the expected site, version, commit and `built_utc` fields. The version and revision matched the package and checked out head. The Cloud proxy denied the live GET with 403 before reaching the origin. Production service of the file remains unverified.

| Path and lines | Producer, reader or configuration |
| --- | --- |
| `scripts/build-site.mjs:38` through line 46 and lines 53 through 60 | Recreates the publish directory. The sole writer at line 59 uses package metadata, a build revision or local Git fallback and a UTC timestamp. No previous copy is required. |
| `netlify.toml:1` through line 8 | Build and development settings run the producer and publish its output. No redirect here or in `_redirects` intercepts the record. |
| `package.json:6` through line 29 and line 41 | Package allowlist excludes the site. Default build invokes the writer. The packed files have no reader or dependency on this record. |
| `.github/workflows/release-tools-verification.yml:23` | Runs the verification script that builds before reading. |
| `scripts/verify-small-build.mjs:16` through line 20, line 23 and lines 36 to 37 | Builds twice. Line 17 reads files before excluding the volatile record from comparison. Line 23 checks existence. Lines 36 and 37 parse and check the revision. |
| `tests/version-json.test.mjs:12` through line 23 and lines 25 to 31 | Builds before both reads at lines 13 and 28. Tests hosted revision selection, schema and local fallback. Both passed. |
| `tests/csp.test.mjs:21`, lines 25, 69, 77 and 84 | Additional build invocations for policy tests. No direct dependency on the committed record. |

No runtime reader was found in the client, widget, functions or package. Other mentions are documentation or change records. No reader lacks a producer. No major added.

### Dusty rose

#A85660 has HSL hue 352.68 degrees, a warm red rose. `qa/helix-paper-restyle-20261225/README.md:25` explicitly names the secondary chart series and second canvas strand. Uses match at `assets/helix.css:8`, `assets/helix-look.css:158` and `assets/look.js:10` and line 51, with corresponding generated copies. Accepted. No minor added.

**Verdict unchanged. NOT READY.**
