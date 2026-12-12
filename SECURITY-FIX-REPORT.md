# Security fix report

12 December 2026

**Four of five checks passed.** The production audit is clean. The full audit still has 2 high findings in development packages, `tar` and `ws`.

I compared master at `5dcae54e7a63210179348f6a6af18d588db4187e` with `59ad56635016c453f6159e56f50e3d2f62efcac4`. Both used version 1.3.23, Node 24.19.0, npm 11.9.0 and a clean install with `npm ci`.

## 1. Audit

The full audit missed the target of 0 critical and 0 high. I ran `npm audit` on both installations with the same writable cache, then repeated it with development packages omitted.

```text
Severity          Full before   Full after    Production before   Production after
Critical                    1            0                    1                  0
High                       12            2                    0                  0
Moderate                    0            0                    0                  0
Low                         1            1                    0                  0
Total                      14            3                    1                  0
```

The table shows the repeated results after installation. Two earlier runs on master during setup reported 16 critical and 18 high, then 1 critical and 4 high. The same 7 packages had advisories in all full audits on master. The number of parent packages npm counted varied.

```text
Package                     Before    After     Use
cross-spawn                  7.0.6    7.1.2     Runtime
minimatch                   11.0.1   11.0.12    Development
glob                        13.0.6   14.0.9     Development
http-proxy-middleware        3.0.7    3.0.11    Development
tar via edge-bundler         7.5.22   8.1.7     Development
tar via node-pre-gyp         7.5.22   7.5.22    Development
```

The advisories also cover launcher 7.1.0 and proxy middleware 3.0.10, so I used later patches. Only the launcher changed among 148 production packages.

### Why tar remains open

Both parents still require tar 7 in their latest stable releases. I ran each parent’s own tests with tar 8.0.2 and 8.1.7.

The native installer at 2.0.3 failed 13 of the first 139 assertions in each attempt. With 7.5.22 it passed the first 152 assertions before a separate proxy connection failed. A local check confirmed that both new versions wrote an archive but never called the completion callback. The packaging command exited with code 6 instead of 0. Installation also failed because the installer expects a stream. Version 7.5.22 packaged, installed and loaded the same local module.

The edge bundler at 16.2.0 had 5 download failures on the first attempt. With the required downloads cached and tar 8.1.7 installed, its build, 204 Vitest tests and 1 Deno test passed. I applied the override only to this parent. A clean install confirmed each parent loads the version shown above.

## 2. Full test suite

I matched every `npm test` result by file, location and test name across 57 files. All 5,729 results and all failure categories matched. There were 0 new failures, 0 missing tests and 0 new skips.

```text
Result         Before     After
Passed          5,714     5,714
Failed             11        11
Skipped             4         4
Total           5,729     5,729
```

The minimatch test still requires 1 copy for development only. It now checks that the override and the lockfile both specify exactly 11.0.12. All 5 tests in that file passed.

## 3. Function bundles

I bundled all 4 functions with esbuild 0.28.1. Each output matched its original byte for byte. Each shipped the same 3 runtime packages before and after. The storage library stayed at 10.7.13, telemetry at 6.0.6 and runtime utilities at 2.3.0. None of the 5 listed packages shipped inside a function.

The local deployment packager uses file tracing for these handlers. I also compared the 60 files in its 4 function directories. The only differences were the scripts and overrides in the 4 copies of `package.json`.

## 4. Build

Master had no `npm run build` script. I connected it to the existing site build command. The build passed and wrote 76 files. Compared with the same builder on master, only the commit and time in `version.json` differed. Both builds added version hashes to 138 asset references.

## 5. Version and tool list

The version stayed at 1.3.23. The entire MCP handler, including the CORS change, matched master byte for byte. So did all 4 files in the edge functions directory.

For request ID 1, the source, esbuild bundle and packaged handler all returned HTTP 200 and the same 3 tools. The full response matched byte for byte across both commits. Standard output also matched, including its final newline.

```text
Response                 Before bytes   After bytes
HTTP tools/list                 9,396         9,396
Standard output tools/list      9,397         9,397

SHA256 of both HTTP responses
9ca2ed6f1959d7d288bddfd7fcb599264f8685c984b8a9b5f674068211be1a26
```

## Seen, not touched

The development package `ws` at 8.21.3 accounts for 1 high finding. The advisory is fixed in 8.23.0. This package falls outside the five requested updates. Fastify 5.12.5 accounts for the 1 low finding.

The 11 existing failures cover 4 tool list comparisons, 4 content type tests that expect the old CORS header, 1 check for access to an earlier audit, 1 check for person references in structured data and 1 report naming check.
