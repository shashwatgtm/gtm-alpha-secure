# T03 roadmap choice recheck

**READY** for `6708b5b0` against `5b1594a0`.

| Finding | Original severity | Grade | Evidence |
| --- | --- | --- | --- |
| T03, invalid choices reached roadmap generation | Major | Closed | The base generated 29 roadmaps for 72 invalid inputs. The head rejected all 72 at input and generated none. All 170 valid answers matched the base byte for byte on both transports. |

Closed 1. Still open 0. Left 0.

## Scope and method

The first remote check matched both requested commits exactly. The base is an ancestor of the head. The source finding is T03 in `docs/reviews/F6-PORT-RECHECK-20261226.md` at hub revision `6e76481f`. This grade covers the connector at the tested revision. It does not assess the deployed service or rerun the hub suite.

I sent 242 distinct inputs to `generate_roadmap` on each revision through the local HTTP handler and the stdio server. That produced 968 real MCP `tools/call` responses. I compared the full HTTP bodies and stdio JSON lines across revisions with matching request IDs. For every input, both transports also returned the same parsed result within each revision.

For each HTTP request, I read V8 function counters from the unmodified handler. All 170 valid inputs called `handleToolCall` and `generateRoadmap` once each on both revisions. On the head, every invalid input called `toolError` once and made zero calls to `normalizeToolArgs`, `handleToolCall` or `generateRoadmap`. Both transports returned `isError: true`, named the field and all allowed choices, and omitted structured results.

## Invalid inputs

Each row counts distinct inputs once. The other two fields stayed valid.

| Field | Inputs | Base generated | Base refused with choices | Head refused with choices | Head generated |
| --- | ---: | ---: | ---: | ---: | ---: |
| `primary_focus` | 24 | 5 | 18 | 24 | 0 |
| `timeframe` | 24 | 0 | 24 | 24 | 0 |
| `business_model` | 24 | 24 | 0 | 24 | 0 |
| Total | 72 | 29 | 42 | 72 | 0 |

The remaining base case was a null focus. It produced an error without the complete choice list. Five malformed focus labels reached generation on the base, including `partner/led` and `product.led.growth`. Every invalid model reached generation there, including `retail`, `service`, an empty string and a list containing `saas`.

The starting values were `I`, `30-day` and `connectivity`. For each field I tried two unknown labels, empty and whitespace strings, null, three numbers, two booleans, four lists, an object, a choice with trailing punctuation and eight field specific near misses. The head returned this error for `retail`.

> business_model must be one of: saas, services, connectivity, transactions, marketplace, hardware_software, investment.

## Valid inputs

| Group | Inputs | Identical HTTP answers | Identical stdio answers |
| --- | ---: | ---: | ---: |
| All combinations of 4 focuses, 3 timeframes and 7 models | 84 | 84 | 84 |
| All 16 documented focus aliases, each plain and reformatted | 32 | 32 | 32 |
| Case changes, outer whitespace and both together for all 14 labels | 42 | 42 | 42 |
| Either optional field omitted or both omitted for each focus | 12 | 12 | 12 |
| Total | 170 | 170 | 170 |

I treated documented focus aliases, changes in case and surrounding whitespace as valid. I treated explicitly empty choices as invalid. Omitting an optional field preserved its default.

## Regression checks

I ran the complete `npm test` suite on Node 24.22.3 with npm 11.19.1 after installing the locked dependencies in separate worktrees.

| Revision | Tests | Passed | Failed | Skipped | Cancelled | Pending |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Base `5b1594a0` | 6,002 | 5,998 | 0 | 4 | 0 | 0 |
| Head `6708b5b0` | 6,067 | 6,063 | 0 | 4 | 0 | 0 |

The same four tests skipped on both revisions because they target tools absent here. The head added 65 passing tests and updated the existing empty model test to distinguish an explicit empty value from omission.

The complete `tools/list` response contained three tools and matched byte for byte across revisions on each transport. Each response was 11,019 bytes excluding the stdio line terminator. No fields changed. Both `npm audit` runs reported zero vulnerabilities.

Both fresh builds succeeded. The repository tracks `site/` and has no committed `dist/`. On each revision 75 of 76 files matched the normal build byte for byte. Only `commit` and `built_utc` in `site/version.json` changed. A second build using the recorded commit and clock reproduced all 76 files exactly on each revision. All ten CSS files matched. The source diff touched only the MCP handler and two test files. No styling changed.
