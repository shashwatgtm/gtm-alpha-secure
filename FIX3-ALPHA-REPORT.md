# Alpha 20 release checks

**Passed.** Version 1.3.23. The slowest input in five parallel runs fell from 252.104 ms to 106.859 ms. Each input must still finish in under 250 ms.

## Scope

I started at master `a817a0f` and ported the cumulative changes from `67477c7d`. The security fixes and lockfile are intact.

Item 16 adds the missing parser to the package, uses the same timestamp for audit verification and storage, and corrects the sample title, profile links and dark footer. Neither route grants cross origin access to untrusted sites. The tests now require the access header to be absent, including on refused requests.

Item 19 uses the same market rules for scoring and reading the challenge. The parser separates buyer and seller stages, plans and current markets, revenue and account counts, and dollars in different currencies. The 14 country list in the source includes Norway and excludes Ireland. The tests check both explicitly.

Item 20 uses those rules for country notes too. The source lists 31 countries with notes and 2 more in scope. All 33 now match across the three readers. Tunisia and Algeria get a warning and no guidance from another country.

## Timing

I ran the original test in five fresh processes before the speed fix and five after it. Each run started alongside the other two branches and unchanged master. A separate probe timed each escape call. The test kept its own clock and assertion. The table shows the slowest call observed in each run, in milliseconds.

```
Run      Before       After
  1     252.104      88.448
  2     171.314     106.859
  3     100.239      75.515
  4     104.787      74.735
  5     115.195      40.239
```

The first run stopped on input 2 at 252.104 ms. The other four runs finished. Unchanged master missed the limit twice in the first set. Load varied between runs. The median peak here went from 115.195 to 75.515 ms. After the fix all 70 calls passed. Another five runs with one branch at a time peaked at 46.432 ms.

## What took time

All three branches share identical escape code. In a separate profile, loading the module took 2.31 ms before and 2.61 ms after, outside the timer. Each large input goes through one synchronous escape call. The test does no request parsing inside that call.

For 200,000 underscores the writer joined 200,000 fragments. The scanner also checked both neighbours even when the rule needed neither. The scanner now checks boundaries only where needed. The writer allocates one buffer sized to the result. In the shared profile, writing those underscores went from 7.49 to 1.54 ms. Sampled garbage collection across the test process fell from 50.6 to 19.7 ms.

All 14 long outputs and 30,000 comparisons on mixed text matched master. Two new tests cover dense escaping, Unicode and word boundaries. The timed test file is unchanged.

## Acceptance

`npm test` on master had 5,714 passes and 11 failures. This branch had 5,741 passes and 0 failures. Matching by file and test name found 0 lost passes. Both runs had the same 4 skips.

I checked the expected tool descriptions against the declarations and the 8 market choices against the form. All 3 tools matched master byte for byte. HTTP returned 9,396 bytes from source, bundle and package. Standard output returned 9,397 bytes from source and package. No tool definition changed.

`npm run build` produced 76 files and versioned 138 asset references. All 4 functions bundled with esbuild 0.28.1. Tests ran on Node 24.19.0 with npm 11.9.0.

## Sample page

[Before](screens/before/) and [after](screens/after/) include both modes at 375 and 1440 pixels. The light images match exactly. Only the footer changed in dark mode. The contrast ratio rose from 1.12:1 to 7.61:1. At each width dark failures went from 1 to 0. The browser check covered 120 and 133 visible text elements, including the 17 at each width that the automated audit could not resolve.

## Seen, not touched

The 4 existing skips cover tools absent from this package.

The first push reported 19 dependency alerts on master, 18 high and 1 moderate. The notice did not distinguish production from development. I left dependencies unchanged.

The challenge parser can read earlier text again for each place name. It runs outside the timed escape call.
