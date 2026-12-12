# Site sweep release check

**READY** on 12 December 2026. Both complete suites passed 5741 tests with 0 failures. All 6 final sitemap pages returned 200. The build had 0 new console errors and 0 dark contrast failures. No deployment, merge or pull request was made for this sweep.

## Verified base

The first review used `a817a0fe` as requested. During the review, master and the live site both advanced 9 commits to `db4260313c46a10e953780f76f6f2de36df27885`. I started this candidate at that newer revision and repeated every check below. The release retained all 9 commits, including the security, package, regional and dark mode changes.

The live version file confirmed that commit and version 1.3.23 at the start and end of the new checks. The new baseline matched live byte for byte on 47 assets, the text guide and the sitemap. All 3 pages also matched after the original edge function added the assistant launcher.

## Changes

I read the host report at `080b3c77` and applied the 5 reviewed source changes from `7b49406c`. All 5 files now match that review exactly. The source commit is `a22d82b2155d72b57b93eab972a3c4357f8cfc6f`. The complete built output is in `site/` at `edf64c4eb2a7bab7b2c61dda87c1842d20870844`.

The integration page distinguishes the 180 day web plan from the shorter connector roadmap. Matching setup steps went from 0 of 4 to 4 of 4. Structured page authors matching the byline went from 0 of 3 to 3 of 3. All 3 visible update dates still match the markup. The privacy page cites 2 source records.

## Build and tests

I ran `npm ci`, the configured `node scripts/build-site.mjs` command and `npm test` on each revision with Node 24.19.0. A final rebuild after the suite changed only the build time.

Both builds wrote 76 files. Size went from 2496693 to 2499332 bytes. Exactly 70 files stayed identical, 5 contain the sweep and 1 records the source commit and build time. All 138 asset references across 32 distinct files had matching hashes before and after. No tracked text uses CRLF.

All 5745 test outcomes matched. Each run had 5741 passes, 0 failures, 4 existing skips and 0 cancellations. No test, expectation or dependency changed. The 4 packaged functions stayed identical and passed archive integrity checks.

The complete `tools/list` response for request ID 1 matched across live, baseline, candidate, the bundled candidate handler and the packaged handler. Each returned 3 tools in 9396 bytes with 0 different bytes. The common SHA256 is `9ca2ed6f1959d7d288bddfd7fcb599264f8685c984b8a9b5f674068211be1a26`.

## Routes and search

All 6 live sitemap addresses took a permanent redirect. All 6 built addresses reached the same destinations directly with HTTP 200, a matching canonical tag and the same date as the main sitemap. All 3 local pages kept their own canonical addresses and their instruction to follow links without indexing.

The redirect rules stayed identical. All 33 probes returned the specified 301 and destination, including the legacy connection routes and a sample of the wildcard rule. Redirecting links across the 3 pages went from 36 to 0 when counting each destination once per page and combining fragments and equivalent root addresses. Redirects among the 15 site links in the text guide fell from 7 to 0. All 15 now return 200 directly.

## Browser checks

Chromium captured `/integration`, `/privacy` and `/terms` at widths of 375 and 1440 in both light and dark mode. The build used local files with the production security policy, addresses and edge launcher function. The checks suppressed measurement submissions on both sides.

All 12 live and 12 built views returned 200. Final console errors, page exceptions, load failures and horizontal overflows were each 0 on both sides. The mobile integration page grew 55 pixels. The privacy page grew 135 pixels on mobile and 34 on desktop. Other heights stayed unchanged. The terms difference was confined to the displayed web address.

Across 6 dark views on each side, axe reported 1014 text passes before and 1018 after, with 0 failures on both. It left 68 and 70 checks unresolved. Each side included 6 logo graphics. I checked the other 62 and 64 text cases against the rendered background behind the glyphs. One live link needed a second look with the consent banner dismissed. The lowest sampled ratio was 10.02 to 1 on both sides.

The current index at `release-sweep/screens.csv` records the 24 image hashes and check results. The local archive `/workspace/work/views/alpha.zip` contains the same index and 24 verified images.

## Risks

The 6 final sitemap pages remain on the main site. A change there can affect the destinations independently of this release. The output version file records the source commit. A fresh build will record a new build time.

## Seen, not touched

One live privacy view in dark mode at 1440 pixels logged a blocked external measurement image. The build logged 0 such errors. A fresh check of both views logged 0 errors and produced exactly the same page and image hashes. The index uses that second pair. The security policy stayed unchanged.

Screenshots already under `release/screens/` belong to the earlier release and were left intact.
