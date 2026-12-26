# Roadmap timeframe recheck

26 December 2026

**READY WITH MINORS**
0 blockers, 0 majors, 1 minor

The release rejects the four reported near misses. Exact timeframe answers matched the parent byte for byte. One additional wording change affects other focus letters.

## Minor finding

`netlify/functions/mcp-sse.js` lines 384 to 388 apply the new quoted lowercase form to every focus letter. With `primary_focus` set to `"P "` and `timeframe` set to `"90-day"`, the first line changed from `Read P as P, Product-Led Growth.` to `Read "p" as P, Product-Led Growth.`

The same change appeared in all 288 comparisons for P, I and C with altered case or surrounding spaces. Only the opening line differed. The rest of each reply, including the structured plan, matched. This counts as one minor under the requirement that answers outside the specified E cases stay byte identical. If the wording should apply to every focus letter, include those letters in the accepted exceptions.

## Observed replies

1. `"90-day "` opened with `Read "90-day" as 90-day.` and `"90-DAY"` opened with `Read "90-DAY" as 90-day.`
2. `"90 days"`, `"3 months"`, `"quarter"` and `""` each returned `timeframe must be one of: 30-day, 60-day, 90-day.`
3. Both `"e"` and `"E "` opened with `Read "e" as E, Ecosystem and ABM.`

## Verification

`git ls-remote` returned `5b1594a0` for `claude/gtm-alpha-release-20261225` and no ref for `claude/alpha-timeframe-recheck-20261226`. The release had the single parent `d1d1dc6c` and the subject `Validate roadmap timeframes and explain case and spacing changes [skip netlify] [skip ci]`.

I started both revisions through `node bin/cli.js`, initialized MCP and sent real `tools/list` and `tools/call` requests over standard input and output. Comparisons used the same request ID and the full JSON response line. For expected introductions I checked the exact prefix and compared the remaining response with the parent's canonical answer.

* All 96 exact roadmap replies matched across `30-day`, `60-day` and `90-day`, four focus letters and seven business models plus omission. All 32 omitted timeframe replies matched too.
* All 384 case and space variants gave the expected introduction. All 72 E focus variants and 72 combined changes passed. The timeframe explanation came first. No E variant returned `Read E as E`.
* All 44 invalid calls returned the exact refusal with `isError` set to true and no structured plan. Each of 22 inputs was checked alone and alongside `horizon_days` set to 90.
* The full `tools/list` response matched at 11,019 bytes excluding the line ending. No description changed.
* Other byte comparisons passed for 64 calls using focus aliases, 48 legacy horizon cases, six invalid focus inputs, 216 calls each to `epic_audit` and `gtm_consultation`, and eight scoring errors. The scoring calls covered nine sectors and three phrasings per sector. These counts describe the inputs exercised.

## Package and tests

Node 24.22.3 and npm 11.19.1. Both revisions used the same lockfile. An initial parent run could not write the default npm cache. The runs below used a writable workspace cache and clean installs.

`npm audit` reported zero vulnerabilities. All 46 targeted tests passed across the npm package, roadmap horizon and near value suites. The packed npm server installed, started and answered `initialize`, `tools/list` and `epic_audit`.

Full `npm test` results

* `d1d1dc6c` had 5,994 passes, 0 failures and 4 skips out of 5,998 tests.
* `5b1594a0` had 5,998 passes, 0 failures and 4 skips out of 6,002 tests.

The same four tests skipped on both revisions because the tools they cover are absent from this server. There were no new failures or skips.
