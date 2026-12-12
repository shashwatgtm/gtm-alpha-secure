# Security fix report

12 December 2026

Four of five acceptance checks passed. The production audit is clean. The full audit still has 1 high finding because a development installer cannot use tar 8 safely.

I compared a clean checkout of master at `39fcf97d475af3b04ffb7880df23897d1cd38555` with this branch. Both used Node 24.19.0, npm 11.9.0 and a clean install from the lockfile.

## 1. Audit

The full `npm audit` missed the target of 0 critical and 0 high. These counts include packages affected through their dependencies. They count packages, so several alerts can appear as one finding.

```text
Severity       Before    After
Critical            1        0
High               12        1
Moderate            0        0
Low                 1        1
Total              14        2
```

The production audit went from 1 critical and 0 high to 0 critical and 0 high. It has 0 findings in total.

### Versions

```text
Package                       Before    After     Alert
cross-spawn                   7.0.6     7.1.1     69
minimatch                     11.0.1    11.0.10   56 and 81
glob                          13.0.6    14.0.6    55
http-proxy-middleware         3.0.7     3.0.11    57
ws                            8.21.3    8.23.0    Approved addition
tar for the edge bundler      7.5.22    8.0.2     See below
tar for the native installer  7.5.22    7.5.22    Still affected
```

Only the process launcher changed among 148 production packages. The other changes affect development only. Current advisories also cover launcher 7.1.0 and proxy middleware 3.0.10. A low severity advisory covers minimatch 11.0.6 through 11.0.9. The selected patches clear these ranges. Both existing version checks still require the exact minimatch version. The test still requires one copy and checks that it is for development only.

### Why tar is still open

Alerts 58, 60, 61, 63 through 68 and 71 through 78 still apply to the native installer. Both parent packages still request tar 7 in their latest stable releases.

The edge bundler produced the same archive bytes with 7.5.22 and 8.0.2. I checked the manifest and ran the extracted function. The check used local substitutes for dependency discovery and downloading. The override applies only to this bundler.

The native installer packaged, installed and loaded a local binary with 7.5.22. On the first attempt, 8.0.2 never called the function that signals packaging is complete. On the second attempt, a local adapter restored packaging and extracted the correct bytes, but installation never signalled completion. I removed the adapter and kept the original version for this installer.

## 2. Full test suite

I ran `npm test` on both checkouts and matched each result by file, location and test name. All 5,276 results across 53 files matched, including the failure categories. There were 0 new failures and 0 new skips.

```text
Result       Before    After
Passed         5266     5266
Failed            6        6
Skipped           4        4
Total          5276     5276
```

## 3. Function bundles

All 4 direct esbuild bundles were byte identical before and after. The deployment packager uses file tracing for these functions even with esbuild selected. I also compared all 4 packaged archives. Of 64 files, 60 matched byte for byte. Only the 4 copies of package.json changed, in the scripts and overrides fields.

Each function shipped the same 3 runtime packages before and after. The storage library stayed at 10.7.13, telemetry at 6.0.6 and runtime utilities at 2.3.0. No package in the alert list shipped inside a function. The bundled server answered `tools/list` with HTTP 200 on both builds.

## 4. Build

Master had no `npm run build` command. The new command runs the existing region generator and site builder. It passed. All 7 tracked build outputs matched the committed bytes. Both sites contained 76 files. Only the build time in version.json differed. The repeat build also passed and verified 138 asset references.

## 5. Tool list

I compared the raw `tools/list` responses from the source handler, the esbuild bundle, the extracted function and the standard input server. Each response matched its counterpart byte for byte. The HTTP response was 8,480 bytes in both builds. Standard output was 8,481 bytes in both, including the newline.

All 3 tool names, descriptions and input schemas matched across all four paths. Those fields occupied 8,008 bytes before and after. Both had the same SHA256 digest.

```text
98ca3969aa7c577c3de409fffc7014be979910dab7bd8ebd6f2814acf9d212e9
```

## Seen, not touched

Fastify 5.12.5 accounts for the 1 low finding in both full audits.

The same 6 tests failed on master. Three compare the current tool list with saved expectations. The others cover access to a previous audit, person references in structured data and naming in the report layout. I left those expectations unchanged.
