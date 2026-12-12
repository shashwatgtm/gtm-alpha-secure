# R3 release check

**READY** for version 1.3.23 on security v2. Checked on 12 December 2026. All 11 previous failures now pass. No passing test was lost. The built pages have 0 dark contrast failures and 0 new console errors. Nothing was deployed.

[Built site](site/) · [Function packages](release/functions/) · [Live screenshots](release/screens/live/) · [Build screenshots](release/screens/build/)

## What went in

The base was master `a817a0fe`. All three reports said **Passed** and all three branches started at that base. The changes were cumulative. I applied each difference once on `codex/release-alpha-fix3-20261212` and verified the full tree against its source after each step. No merge commit was needed.

| PR | Report at the checked revision | Reported passes | Failures | Release commit |
| --- | --- | ---: | ---: | --- |
| 16 | [c8d6cbef](https://github.com/shashwatgtm/gtm-alpha-secure/blob/c8d6cbefa85d890d6490df400f5157433bc94454/FIX3-ALPHA-REPORT.md) | 5,728 | 0 | `c7033ff6` |
| 19 | [58f3e366](https://github.com/shashwatgtm/gtm-alpha-secure/blob/58f3e366aac4f4d4db5f9dd8ff0f6b3340dba809/FIX3-ALPHA-REPORT.md) | 5,735 | 0 | `0b58c23d` |
| 20 | [79b6622a](https://github.com/shashwatgtm/gtm-alpha-secure/blob/79b6622a45f430915402c224f73f0faf6313ccdf/FIX3-ALPHA-REPORT.md) | 5,741 | 0 | `9b331ca6` |

**Held branches** 0. No old PR branch was used.

Two release changes followed. Commit `40cb0fc8` converted the remaining three text files to LF. Only line endings changed in the build script, the byte limit test and one public verification file. Commit `c40c85ff` corrected dark colors in [the shared stylesheet](assets/site-access.css). This was needed to meet the contrast requirement across the sitemap. It changes no light styles.

## Build and tests

I installed the locked dependencies with npm 11.9.0 on Node 24.19.0. I ran the exact command from [the build settings](netlify.toml), `node scripts/build-site.mjs`, on both revisions. The final build followed the last test run. [Version metadata](site/version.json) identifies the source commit `c40c85ff`. Commit `ccf0b6af` stores that output.

| Check | Master | Release |
| --- | ---: | ---: |
| Published files | 76 | 76 |
| Published bytes | 2,496,250 | 2,496,693 |
| Correct asset hashes | 138 of 138 | 138 of 138 |
| Distinct versioned assets | 32 | 32 |
| Executable inline scripts | 0 | 0 |
| Tests passed | 5,714 | 5,741 |
| Tests failed | 11 | 0 |
| Existing skips | 4 | 4 |
| Cancelled tests | 0 | 0 |

All 138 references matched the first 10 digits of the SHA256 of the served file, including fonts inside CSS. The shared stylesheet changed from `5637967da6` to `0006f8e63d`. No tracked text file has CRLF.

I ran `npm test` in a detached checkout of master and twice on the release, before and after the CSS correction. Both release runs passed 5,741 tests. I matched results by file, test name and occurrence count. All 5,714 passes stayed green. All 4 skips were the same tests for tools absent here. The 16 new passes cover escaping (2), browser access (1), market interpretation (7) and country notes (6).

### Each previous failure

| Test and location | Master | Release | What resolved it |
| --- | --- | --- | --- |
| [Verified audit lookup](tests/audit-retention-20261113.test.mjs#L109) | Fail | Pass | PR 16 uses one time for verification and storage. |
| [Tool names, descriptions and schemas](tests/field-evals.test.mjs#L29) | Fail | Pass | PR 16 checks the current contract digests. |
| [Regional tool contract](tests/region-integration.test.mjs#L14) | Fail | Pass | PR 16 aligns the fixture with the declared markets and tools. |
| [HTTP tool list](tests/release-contract.test.mjs#L8) | Fail | Pass | PR 16 pins the reviewed production definitions. |
| [Standard stream tool list](tests/release-contract.test.mjs#L15) | Fail | Pass | PR 16 checks those same definitions in the compiled package. |
| [Missing content type](tests/run20-content-type.test.mjs#L26) | Fail | Pass | PR 16 requires 415 with no cross origin grant. |
| [Wrong content type](tests/run20-content-type.test.mjs#L30) | Fail | Pass | Same rule. |
| [Rejected call and notification](tests/run20-content-type.test.mjs#L36) | Fail | Pass | Same rule. Neither runs. |
| [Older MCP address](tests/run20-content-type.test.mjs#L41) | Fail | Pass | Same rule on the older route. |
| [Canonical profile references](tests/run25-bio.test.mjs#L20) | Fail | Pass | PR 16 corrects the sample profile links. |
| [Sample title and report frame](tests/run25-sample-report.test.mjs#L18) | Fail | Pass | PR 16 corrects the title and structured data. |

The contract checks match the original declarations, all 8 selectable markets and the live tool list. The security policy omits the access header. The country list includes Norway and excludes Ireland. The revised tests check both. No assertion was relaxed.

### Timing

The [original timing test](tests/run40s-escape.test.mjs#L73) is byte identical to master. It passed in every full run. Each of the 14 calls on at least 200,000 characters still has to finish in **less than 250 ms**. A separate measurement of those calls in fresh processes gave a maximum of 198.942 ms on master and 35.522 ms on the release. All 14 output hashes matched. This measurement used the same escape code as the final build.

## Live functions

The local server used the extracted function packages and the built site. The health check returned 200. I sent both methods as JSON by POST to `/mcp`, with request id 1 and `Accept: application/json, text/event-stream`. Both complete response bodies matched live byte for byte.

| Method | Live status and bytes | Build status and bytes | SHA256 on both |
| --- | --- | --- | --- |
| `initialize` | 200, 158 | 200, 158 | `8db743fa6a14c009863d7a75384ee8226362594554b3a0763ea6e0464358c048` |
| `tools/list` | 200, 9,396 | 200, 9,396 | `9ca2ed6f1959d7d288bddfd7fcb599264f8685c984b8a9b5f674068211be1a26` |

Both returned server version 1.3.23 and protocol `2025-03-26`. The tool count stayed at 3. Added 0, removed 0, changed definitions 0, order changes 0. No PR intends a declaration change.

| Tool | Intended behavior behind the unchanged definition |
| --- | --- |
| `gtm_consultation` | PR 16 speeds up escaping. PR 19 shares market rules with scoring. PR 20 aligns country notes. |
| `epic_audit` | The same three changes apply. PR 19 also separates buyer and seller stages, future and current markets, account counts and currencies. |
| `generate_roadmap` | PR 16 speeds up escaping. Its existing regional limit stays in place. |

No live tool was invoked beyond initialization and listing.

## Every sitemap page

The live and built sitemaps list the same 6 addresses. Each live request returned 301 and reached 200 in one hop. With the production host, the local server matched all 6 status codes and destinations from [the redirect rules](site/_redirects). With the local host it served all 6 built pages directly with 200.

The byte counts below compare the final live page with the direct local page including the launcher. They are different documents. All 6 titles and main headings match. The visible body text on the build matches local master on every page.

| Path | Live bytes | Build bytes | What differs at the live destination |
| --- | ---: | ---: | --- |
| `/` | 41,315 | 40,494 | The displayed date is 22 November, compared with 19 November locally. |
| `/pricing` | 36,613 | 34,101 | A later date and two more questions. |
| `/api-docs` | 59,610 | 54,911 | A later date and four more questions. |
| `/consultation` | 47,702 | 44,734 | A later date, three more questions and one extra choice each for industry and stage. |
| `/sample-report/` | 26,140 | 24,712 | One additional question and answer. |
| `/faq` | 41,218 | 40,294 | The visible text matches. The surrounding markup differs. |

### Screens and contrast

Chromium 154 captured full pages at 375 by 812 and 1440 by 900 with light and dark device settings. The shared CSS also appears on three pages outside the sitemap. The branch includes 72 images across all 9 pages, 2 modes, 2 widths and 2 sources. Another 36 captures of master provided the local baseline. All 18 light images matched local master pixel for pixel. All 36 local page heights matched master. No image failed to load and no page exceeded the viewport width.

Each link opens the four captures for that page. Counts include visible text, SVG labels, form controls and placeholders. The two measurement columns count built elements. The last three columns show failures per width. The counts were the same at both widths.

| Page | Live | Build | Checked at 375 | Checked at 1440 | Master | Live | Build |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| Home | [Images](release/screens/live/home/) | [Images](release/screens/build/home/) | 175 | 184 | 12 | 0 | 0 |
| Pricing | [Images](release/screens/live/pricing/) | [Images](release/screens/build/pricing/) | 116 | 129 | 1 | 0 | 0 |
| API documentation | [Images](release/screens/live/api-docs/) | [Images](release/screens/build/api-docs/) | 261 | 306 | 29 | 0 | 0 |
| Consultation | [Images](release/screens/live/consultation/) | [Images](release/screens/build/consultation/) | 161 | 174 | 9 | 0 | 0 |
| Sample report | [Images](release/screens/live/sample-report/) | [Images](release/screens/build/sample-report/) | 120 | 133 | 1 | 0 | 0 |
| FAQ | [Images](release/screens/live/faq/) | [Images](release/screens/build/faq/) | 99 | 112 | 1 | 0 | 0 |
| Privacy | [Images](release/screens/live/privacy/) | [Images](release/screens/build/privacy/) | 196 | 209 | 1 | 1 | 0 |
| Terms | [Images](release/screens/live/terms/) | [Images](release/screens/build/terms/) | 172 | 185 | 1 | 1 | 0 |
| Integration | [Images](release/screens/live/integration/) | [Images](release/screens/build/integration/) | 154 | 167 | 1 | 1 | 0 |

**Dark mode WCAG AA contrast passed.** At each width the six sitemap pages went from 53 failures on master to 52 after the three PRs and 0 after the CSS correction. PR 16 fixed the sample footer. The release correction covers 39 chart labels, 8 form hints and 5 other footers per width. It also fixes the three additional footers.

Axe 4.14.1 reported 2,688 passes, 368 inconclusive results and 0 violations on the nine built pages across both widths. The automated check alone missed the original problems. A separate browser check measured the computed colors of 3,053 visible text and control instances, including 1,970 on sitemap pages. It accounted for opacity, SVG backgrounds and the large text threshold. The minimum rose from 1.12 to 6.70. The thresholds were 4.5 for ordinary text and 3 for large text. Form hints rose from 1.74 to 9.79. Footer text rose from 1.12 to 7.61.

### Browser console

**0 new errors.** The 36 live page loads had 0 console errors. Direct local loads produced the same 36 errors on master and the final build, one per load. The shared history script requests `/journey/history.css` on a local host. The site returns an HTML error page for that path. No new exception occurred.

I repeated all 36 loads using the production hostname in the browser with first party requests served by the local build. This isolated hostname behavior from the separate redirect check. All 761 local responses returned 200. The history script initialized on all 36 loads with 0 console errors and 0 page exceptions. No security policy was changed.

## Function packages

The comparison uses local builds of the synced master and the release. The live comparison covered HTTP responses. The configured bundler is esbuild. The locked build tools used Node File Trace for version 2 packaging and esbuild for the code. All 4 functions packaged and imported on both sides with 0 warnings and 0 errors. The two scheduled jobs were not run.

| Function | ZIP bytes before | ZIP bytes after | Handler bytes before | Handler bytes after | ZIP SHA256 prefixes before and after |
| --- | ---: | ---: | ---: | ---: | --- |
| [API](release/functions/api.zip) | 410,095 | 411,679 | 144,497 | 148,758 | `5927d28a70bd` to `3e259937d863` |
| [MCP](release/functions/mcp-sse.zip) | 646,173 | 645,925 | 1,244,159 | 1,244,176 | `68204e692628` to `d2b18114041f` |
| [Audit cleanup](release/functions/audit-prune.zip) | 363,563 | 363,572 | 1,617 | 1,617 | `515d39790a0b` to `b3f6ca27c7fe` |
| [Usage cleanup](release/functions/usage-prune.zip) | 363,478 | 363,487 | 1,425 | 1,425 | `1fc1263f50df` to `5b5238e42aca` |

Total ZIP size rose from 1,783,309 to 1,784,663 bytes. Each ZIP contains 16 files. All four include the package manifest, which grew from 2,153 to 2,222 bytes because PR 16 lists the input parser and PR 19 lists the shared market rules. That is the only change in the two cleanup packages.

The API handler changed for escaping, audit time and report metadata in PR 16 and market scoring in PR 19. The MCP handler changed for escaping in PR 16, market mapping, parsing and scoring in PR 19 and country notes in PR 20. All other package members matched. A direct esbuild 0.28.1 comparison confirmed the same two executable changes. Routes, schedules, traffic rules, edge source and the lockfile stayed unchanged.

## Risks

The six public addresses still redirect to pages managed outside this build. Publishing this branch alone would leave those destinations unchanged. A future change to serve the local pages directly would expose the content differences above, including the two fewer choices on the consultation form.

The release uses the original strict timing limit. The separate measurement reflects this machine and can vary with load. The browser checks cover initial page loads and contrast. Other interactive states remain unverified.

## Seen, not touched

The default branch reported 19 dependency alerts, 18 high and 1 moderate. The notice did not separate development and production dependencies.

The four existing skips remain. The build preserved source whitespace in 11 published files. I checked the asset hashes without trimming those bytes.

An earlier local FAQ run recorded one blocked analytics request. It did not recur in the final local or hostname checks. The history stylesheet issue on the local host remains as described above.
