NOT READY (0 blockers, 4 majors, 0 minors): the full npm audit on 811fc36c still reports 1 critical (vite) and 3 high (es-toolkit, tar, ws). Smallest change: in package.json line 73 (overrides) pin vite 8.3.7, es-toolkit 1.53.1, ws 8.23.0 and a fixed root tar, then regenerate package-lock.json and rerun npm test and verify-small-build. Everything else in T-195 checks out.

# GTM Alpha release fix review, 24 Dec 2026

Read only review by Watcher T. No code, test, lockfile or reviewed branch was changed. This file is the only addition.

## Commits checked

| Role | Ref | SHA (git ls-remote, 24 Dec 07:2x UTC) |
|---|---|---|
| r2 head (under review) | claude/gtm-alpha-secure-release-fix-20261224 | 811fc36cd4d9054b49a114a68a31f19023cfdce3 (matches) |
| release base (origin fix) | claude/gtm-alpha-origin-fix-20261224 | 4e4a22ef79a36ffaa7474e07e152282a73b35c96 (matches) |
| main (default branch) | master | 91122930525d20cff21b0c56ec5798bb440d6b35 (has not moved) |

Parent chain checked: 811fc36c has parent 4e4a22ef, and 4e4a22ef has parent 91122930.

Toolchain: node v22.24.0, npm 10.9.9. I ran npm ci in a clean git worktree for each commit; all three exited 0.

## T-195 claims, checked by my own runs

| Claim | Result |
|---|---|
| verify-small-build passes | Confirmed. Exit 0 at 811fc36c. |
| npm test: 5855 pass, 0 fail, 4 skipped | Confirmed: 5859 tests, 5855 pass, 0 fail, 4 skipped, 0 todo. |
| origin fix unchanged | Confirmed. git diff --quiet exits 0, and the blob ids are identical. |

## Findings

| # | Severity | File and line | Finding | Evidence (command and result) |
|---|---|---|---|---|
| 1 | major | package.json:73 (overrides), package-lock.json node_modules/vite | vite 8.3.5 is critical (GHSA-p4f5-76q4-ffq7: a dev server on the network permits remote code execution; fixed in 8.3.7). It comes from devDependency @modelcontextprotocol/inspector 2.12.0. The dependency gate requires 0 critical on the r2 head. | `npm audit --json` at 811fc36c: vite critical, range 8.3.0 to 8.3.6, fixAvailable true |
| 2 | major | package.json:73, package-lock.json node_modules/tar | Root tar 7.5.24 is high. It has 23 node-tar advisories, all fixed by 8.0.2 or later; GHSA-9239-v992-p74f is one. The path is netlify-cli 27.14.3, then @netlify/zip-it-and-ship-it 16.6.0, then @vercel/nft 1.3.1, then @mapbox/node-pre-gyp 2.0.3, then tar. The existing override pins tar 8.1.7 only under @netlify/edge-bundler. | `npm ls tar --all`; `npm audit --json`: tar high, range <=8.0.1 |
| 3 | major | package.json:73, package-lock.json node_modules/ws | ws 8.21.3 is high (GHSA-37g9-w4hg-h9qr: automatic pong replies can exhaust memory; fixed in 8.23.0). It comes through netlify-cli and through inspector, then ink. | `npm audit --json`: ws high, range 8.0.0 to 8.22.2 |
| 4 | major | package.json:73, package-lock.json node_modules/es-toolkit | es-toolkit 1.52.0 is high (GHSA-mc5p-3gj7-h877: compat template injection; fixed in 1.53.1). It comes through @modelcontextprotocol/inspector, then ink. | `npm audit --json`: es-toolkit high, range >=1.26.0 <1.53.1 |
| 5 | note | (none) | The release did not add any of findings 1 to 4. The full audit on main (91122930) is identical: 7 findings (2 low, 1 moderate, 3 high, 1 critical). The --omit=dev audit has the same 2 findings at both commits. Under the gate they are still majors on the r2 head. | `diff` of the advisory lists, main vs head: SAME |
| 6 | note | (none) | The diff scope is correct. It touches only scripts/matcher-pin.mjs (new, 15 lines), scripts/verify-small-build.mjs (+3 -4) and tests/matcher-pin.test.mjs (new, 12 lines). The commit message ends with [skip netlify] [skip ci]. | `git diff --stat 4e4a22ef..811fc36c`: 3 files changed, 29 insertions(+), 4 deletions(-) |
| 7 | note | (none) | npm test rewrites the tracked site/version.json timestamp, and verify-small-build leaves .lane-b-build/. Both come from running the harness, not from a code defect. I restored the files with `git checkout -- site`, and I did not commit either one. | `git status --short` after the runs: ` M site/version.json`, `?? .lane-b-build/` |

## Check 1: INT scope

`git diff --stat 4e4a22ef79a36ffaa7474e07e152282a73b35c96..811fc36cd4d9054b49a114a68a31f19023cfdce3` lists:

```
 scripts/matcher-pin.mjs        | 15 +++++++++++++++
 scripts/verify-small-build.mjs |  6 ++----
 tests/matcher-pin.test.mjs     | 12 ++++++++++++
 3 files changed, 29 insertions(+), 4 deletions(-)
```

No other file changed. The last line of the commit message is `[skip netlify] [skip ci]`.

## Check 2: Dist check pin

- scripts/verify-small-build.mjs no longer contains a minimatch version literal or the word minimatch. Line 8 imports `checkMatcherPin` from `./matcher-pin.mjs`. Line 14 passes it the parsed package.json and package-lock.json. Line 43 keeps `matcher_versions:matchers` in the summary. The diff against 4e4a22ef has exactly one added import line, and the four old assertion lines are replaced by the one checkMatcherPin call. No other line changed.
- scripts/matcher-pin.mjs throws in four cases:
  - overrides.minimatch is missing or empty (line 6)
  - no node_modules/minimatch entry is locked (line 9)
  - only nested copies are locked, with no root entry (line 11)
  - the root entry differs from the override (line 12), or any copy differs from it (line 13)
- The override and the lock agree. package.json overrides.minimatch is `11.0.12`. The lock has exactly one minimatch entry, node_modules/minimatch, at version 11.0.12 (dev).
- tests/matcher-pin.test.mjs covers the real tree, a nested 11.0.1 copy, override and lock disagreement, a missing override (both `{overrides:{}}` and `{}`), no locked entry, nested copies only, and the no hard coded version check.
- The 6 tests pass at 811fc36c: `# tests 6 / # pass 6 / # fail 0`.
- Against the 4e4a22ef script (copied temporarily into the 811fc36c tree, then restored): `not ok 6 - verify-small-build holds no hard coded minimatch version`, `# pass 5`, `# fail 1`.
- `node scripts/verify-small-build.mjs` at 4e4a22ef exits 1 with the expected old assertion:

```
AssertionError [ERR_ASSERTION]: node_modules/minimatch
+ actual - expected

+ '11.0.12'
- '11.0.1'
```

- At 811fc36c it exits 0. The summary JSON includes:

```
"node": "v22.24.0",
"matcher_versions": [ { "path": "node_modules/minimatch", "version": "11.0.12", "dev": true } ],
"public_files": 76,
"asset_references_checked": 138,
"repeat_build_identical_except_timestamp": true,
"source_excluded_from_public": true,
"redirects_preserved": true,
```

It ends with `"production_deployment_performed": false`. I restored site/ with `git checkout -- site` after each run.

## Check 3: Origin allowlist unchanged byte for byte

`git diff --quiet 4e4a22ef 811fc36c -- netlify/functions/mcp-sse.js tests/security-origin-allowlist.test.mjs` exits 0.

| File | blob at 4e4a22ef | blob at 811fc36c |
|---|---|---|
| netlify/functions/mcp-sse.js | 3966c74a51963b1e19c0bb4056fd236adfdd204c | 3966c74a51963b1e19c0bb4056fd236adfdd204c |
| tests/security-origin-allowlist.test.mjs | b46187f6dc5f1395487fe059afc6d02cedd770fc | b46187f6dc5f1395487fe059afc6d02cedd770fc |

`node --test tests/security-origin-allowlist.test.mjs` at 811fc36c gives 85 tests, 85 pass, 0 fail.

## Check 4: netlify/

`git diff --name-only 4e4a22ef 811fc36c -- netlify/` prints nothing.

## Check 5: Old failures rule

I ran `node --test tests/*.test.mjs` after npm ci in a clean worktree for each commit.

| Commit | tests | pass | fail | cancelled | skipped | todo |
|---|---|---|---|---|---|---|
| 91122930 (main) | 5768 | 5764 | 0 | 0 | 4 | 0 |
| 4e4a22ef (release base) | 5853 | 5849 | 0 | 0 | 4 | 0 |
| 811fc36c (r2 head) | 5859 | 5855 | 0 | 0 | 4 | 0 |

Summary lines at 811fc36c: `# tests 5859`, `# pass 5855`, `# fail 0`, `# cancelled 0`, `# skipped 4`, `# todo 0`.

Count change by commit:
- 91122930: 5764 pass. This matches the 23 Dec release check (5764 pass, 0 fail, 4 skipped).
- 4e4a22ef: +85. The commit adds tests/security-origin-allowlist.test.mjs (85 tests) and changes only that file and netlify/functions/mcp-sse.js.
- 811fc36c: +6. The commit adds tests/matcher-pin.test.mjs (6 tests).
- 5764 + 85 + 6 = 5855.

The same 4 skips appear at all three commits. There is no new skip and no todo.

| Skip | Reason given |
|---|---|
| 40S2-3: content_repurposer keeps its own _ join ... | no content_repurposer here |
| 40S2-4: proposal_section_writer never turns a digits only implementation_approach into a numbered item | no proposal_section_writer here |
| fix round (IMPACT auditor F1): impact_full_audit writes its own placeholder ... | no impact_full_audit here |
| fix round (CRAFT GTM auditor F2, ...): a typed '_' a tool turns into a space leaves no stray backslash | no content_repurposer here |

Old failures table:

| Test | File | Cause | Fails at base | Class | Evidence |
|---|---|---|---|---|---|
| (none) | | No test fails at 811fc36c, 4e4a22ef or 91122930. | | | `# fail 0` in all three runs |

## Check 6: Dependency gate

package.json and package-lock.json are identical at 4e4a22ef and 811fc36c, and also identical to 91122930 (`git diff --stat` prints nothing). The release changed no dependency versions, so there is nothing to explain.

| | full: low | moderate | high | critical | total | --omit=dev: low | moderate | high | critical |
|---|---|---|---|---|---|---|---|---|---|
| main 91122930 | 2 | 1 | 3 | 1 | 7 | 1 | 1 | 0 | 0 |
| r2 head 811fc36c | 2 | 1 | 3 | 1 | 7 | 1 | 1 | 0 | 0 |

The full audit on the r2 head has 1 critical and 3 high, which fails the gate (0 critical, 0 high).

| Advisory | Package (version, path) | Severity | On main | On head | Cleared or remaining | Reason |
|---|---|---|---|---|---|---|
| GHSA-p4f5-76q4-ffq7 | vite 8.3.5, from @modelcontextprotocol/inspector (dev) | critical | yes | yes | remaining | fixed in 8.3.7; dev only; not in the runtime bundle |
| 23 node-tar advisories: GHSA-25mm-r35j-6hgm, -mhqm-9wj8-w7r4, -jmj2-9c5q-vw73, -hqgx-p3r3-2cfg, -gvrf-jx37-rjv5, -6wwr-g865-f46r, -4pf9-5fpx-xmr6, -3wwj-8j6r-q339, -98v3-7xjr-fg83, -wpwg-r92p-fjjh, -rgjp-p5j7-w36x, -qv2w-fc3h-pm27, -p96f-8xj2-g85p (moderate), -mpg7-vg3p-wc3m, -ffhw-4r4q-5cwv, -7c32-79xj-j3jp, -72fp-85cc-g945, -xm6h-2993-3ch9, -9hmx-4f52-v64x, -5qxq-cgm8-6j7r, -343g-5v7x-x325, -9239-v992-p74f | tar 7.5.24, from netlify-cli, then zip-it-and-ship-it, @vercel/nft and @mapbox/node-pre-gyp (dev) | high | yes | yes | remaining | fixed in 8.0.2 or later; dev only (build tooling); not in the runtime bundle |
| GHSA-37g9-w4hg-h9qr | ws 8.21.3, from netlify-cli and from inspector via ink (dev) | high | yes | yes | remaining | fixed in 8.23.0; dev only; not in the runtime bundle |
| GHSA-mc5p-3gj7-h877 | es-toolkit 1.52.0, from inspector via ink (dev) | high | yes | yes | remaining | fixed in 1.53.1; dev only; not in the runtime bundle |
| GHSA-rfgr-cjwv-66j6 | semver 7.8.5 (prod, via @netlify/blobs and @netlify/dev-utils) and 6.x under node-exports-info (dev) | moderate | yes | yes | remaining | fixed in 7.8.6 and 6.3.2; the 7.x copy ships in the runtime dependency tree |
| GHSA-fchq-xxfc-3c5m | hono 4.13.18, from @modelcontextprotocol/sdk (prod) and inspector | low | yes | yes | remaining | fixed in 4.13.26; ships, but the flaw is in the AWS Lambda adapter, which is not used |
| GHSA-389g-gv7q-r4x8 | fastify 5.12.5, from netlify-cli (dev) | low | yes | yes | remaining | fixed in 5.12.6; dev only |

### Can the published server reach the critical and high packages?

| Package | Reachable from the published server? | Evidence |
|---|---|---|
| vite (critical) | No, build and test tooling only. Its only parent is @modelcontextprotocol/inspector, a devDependency. The risk is the inspector's local dev server when a developer exposes it on a network. | `npm ls vite --all`: only under inspector 2.12.0 |
| tar (high) | No, build and test tooling only. It is reached only through netlify-cli (dev). verify-small-build calls zipFunctions locally, so a developer or CI machine handling a hostile archive is affected; users are not. | `npm ls tar --all` |
| ws (high) | No, build and test tooling only. | `npm ls ws --all`: under netlify-cli and inspector only |
| es-toolkit (high) | No, build and test tooling only. | `npm ls es-toolkit --all`: under inspector and ink only |

How the published server was checked:
- Runtime dependencies are only @modelcontextprotocol/sdk and @netlify/blobs. devDependencies are @modelcontextprotocol/inspector and netlify-cli.
- The netlify functions (api.js, audit-prune.js, mcp-sse.js, usage-prune.js) import only @netlify/blobs, @paypal/checkout-server-sdk and node:crypto.
- bin/cli.js imports only @modelcontextprotocol/sdk server/index.js, server/stdio.js and types.js.
- None of these import vite, tar, ws or es-toolkit (grep of all imports under netlify/, src/ and bin/).

## Check 7: Safety

The two added files and the one changed line have:
- no URLs, no fetch or http calls, and no new outbound network calls
- no keys, tokens or passwords
- no client or prospect names

Evidence: `git show 811fc36c --format= | grep -niE 'https?://|fetch\(|token|secret|password|key'` prints nothing.
