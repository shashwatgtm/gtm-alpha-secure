# Recheck: GTM Alpha release fix, 24 Dec 2026

**Verdict: READY WITH MINORS** (0 blockers, 0 majors, 3 minors)

Read only round 2 review by Watcher T of branch `claude/gtm-alpha-secure-release-fix-20261224` at `ad761ea0b3f3d39785c053e5fc5c92086f6a4e57` (remote head confirmed equal), one commit on `811fc36cd4d9054b49a114a68a31f19023cfdce3`. Round 1 (`01437b88`) was NOT READY on 4 dev only majors.

Environment: Node v22.24.0, npm 10.9.9. Clean git worktrees at 811fc36c and ad761ea0, each with `npm ci` (both exit 0, 1061 packages added each).

## Round 1 majors

| Round 1 major | 811fc36c installed | ad761ea0 installed | Status |
|---|---|---|---|
| vite critical GHSA-p4f5-76q4-ffq7 | vite 8.3.5 | vite 8.3.7 (single copy) | cleared |
| root tar high (21 advisories <8.0.0, GHSA-7c32-79xj-j3jp <8.0.2) | tar 7.5.24 and 8.1.7 | tar 8.1.7 (single copy, deduped) | cleared |
| ws high GHSA-37g9-w4hg-h9qr | ws 8.21.3 | ws 8.23.0 | cleared |
| es-toolkit high GHSA-mc5p-3gj7-h877 | es-toolkit 1.52.0 | es-toolkit 1.53.1 | cleared |

Evidence: `npm audit --json` on ad761ea0 reports no entry for any of these packages; `npm ls <pkg> --all --parseable --long` gives the versions above.

## Audit table, before and after

`npm audit` on 811fc36c: 7 (critical 1, high 3, moderate 1, low 2), exit 1. `npm audit --omit=dev`: 2 (moderate 1, low 1), exit 1.
`npm audit` on ad761ea0: 0, exit 0. `npm audit --omit=dev`: 0, exit 0.

| Advisory | Package (before) | Severity | Dev or production | After (ad761ea0) |
|---|---|---|---|---|
| GHSA-p4f5-76q4-ffq7 | vite 8.3.5 | critical | dev | cleared (8.3.7) |
| GHSA-25mm-r35j-6hgm, GHSA-mhqm-9wj8-w7r4, GHSA-7c32-79xj-j3jp and the other tar <8.0.0 advisories | tar 7.5.24 | high | dev | cleared (8.1.7) |
| GHSA-37g9-w4hg-h9qr | ws 8.21.3 | high | dev | cleared (8.23.0) |
| GHSA-mc5p-3gj7-h877 | es-toolkit 1.52.0 | high | dev | cleared (1.53.1) |
| GHSA-rfgr-cjwv-66j6 | semver 7.8.5 | moderate | production | cleared (7.8.6) |
| GHSA-rfgr-cjwv-66j6 | semver 6.3.1 | moderate | dev | cleared (6.3.2) |
| GHSA-fchq-xxfc-3c5m | hono 4.13.18 | low | production | cleared (4.13.26) |
| GHSA-389g-gv7q-r4x8 | fastify 5.12.5 | low | dev | cleared (5.12.6) |

Production findings (Watcher R's calls): semver 7.8.5 is gone from the runtime tree (`node_modules/semver` 7.8.6, not dev flagged in the lockfile; dev copy `node-exports-info/node_modules/semver` 6.3.2). hono is 4.13.26, so the AWS Lambda adapter question does not arise; for the record, `grep -rn aws-lambda bin netlify src` finds nothing.

`npm ls --all` exits 0 on both trees, with no invalid or missing packages.

## Override table (package.json on ad761ea0)

| Line | Override | Pin | Patched | Requested range | Crosses major | Runtime use |
|---|---|---|---|---|---|---|
| 80-82 | `@mapbox/node-pre-gyp > tar` | 8.1.7 | yes (>=8.0.2) | ^7.4.0 | **yes, 7 to 8** | none, see below |
| 83 | `es-toolkit` | 1.53.1 | yes (>=1.53.1) | ^1.39.10 (ink) | no | dev only |
| 84 | `fastify` | 5.12.6 | yes (>=5.12.6) | ^5.8.5 (netlify-cli) | no | dev only |
| 85 | `hono` | 4.13.26 | yes (>=4.13.26) | ^4.11.4, ^4.13.7, ^4 | no | production (sdk dependency) |
| 86-88 | `node-exports-info > semver` | 6.3.2 | yes (>=6.3.2) | ^6.3.1 | no | dev only |
| 89 | `semver` | 7.8.6 | yes (>=7.8.6) | all other requesters ask ^7.x (^7.3.5 to ^7.8.5) | no | production |
| 90 | `vite` | 8.3.7 | yes (>=8.3.7) | ^8.1.5, ^8.0.0 | no | dev only |
| 91 | `ws` | 8.23.0 | yes (>=8.23.0) | ^8.18.0, ^8.19.0 | no | dev only |

Major crossing, tar 7 to 8 under @mapbox/node-pre-gyp: no runtime exposure.
* Root dependencies are only `@modelcontextprotocol/sdk` and `@netlify/blobs`; `tar` and `@mapbox/node-pre-gyp` are `dev: true` in the lockfile (path netlify-cli > @netlify/zip-it-and-ship-it > @vercel/nft > @mapbox/node-pre-gyp).
* The published `files` list is `bin/cli.js`, `netlify/functions/mcp-sse.js` and `netlify/lib/*`; `grep -rhoE` of bare imports in `bin` and `netlify` finds only `@netlify/blobs`, `@modelcontextprotocol/sdk/*`, `@paypal/checkout-server-sdk` and `node:` builtins. No `tar` or `node-pre-gyp` import anywhere outside node_modules.
* Inside node-pre-gyp, tar is used only by `lib/install.js` (`tar.extract`), `lib/package.js` (`tar.create`) and `lib/testpackage.js`. @vercel/nft imports node-pre-gyp only for `find()` binary location while bundling functions. `node -e` loading node-pre-gyp, `lib/package.js` and `lib/install.js` with tar 8.1.7 succeeds. Risk is limited to dev tooling (netlify-cli bundling): minor.

## Tests and verify (Node v22.24.0)

| | 811fc36c | ad761ea0 |
|---|---|---|
| `npm test` | exit 0; 5859 tests, 5855 pass, 0 fail, 4 skipped, 0 cancelled | exit 0; 5859 tests, 5855 pass, 0 fail, 4 skipped, 0 cancelled |
| `node scripts/verify-small-build.mjs` | exit 0 | exit 0 (`production_deployment_performed: false`) |

Both runs rewrote `site/version.json`; it was restored with `git checkout -- site/version.json` in each scratch worktree.

## Byte identical check

* `git diff 811fc36c ad761ea0 --name-only`: `AUDIT-FIX-20261224.md`, `package-lock.json`, `package.json` only.
* `git diff --quiet 811fc36c ad761ea0 -- netlify tests scripts/matcher-pin.mjs scripts/verify-small-build.mjs netlify/functions/mcp-sse.js`: exit 0.
* `git diff --quiet 811fc36c ad761ea0 -- . ':!package.json' ':!package-lock.json' ':!AUDIT-FIX-20261224.md'`: exit 0 (every source file identical).
* Tree hashes equal at both commits: `netlify` 7cc07af5, `tests` a80592dc, `scripts/matcher-pin.mjs` 92fea012, `scripts/verify-small-build.mjs` 691ee453.
* package.json diff touches only the `overrides` block (8 entries added, existing `sharp`, `minimatch`, `glob`, `@netlify/edge-bundler > tar` unchanged).

## Lockfile diff against the AUDIT-FIX table

Every version move per lockfile entry (node script comparing `packages` of both lockfiles):

| Change | Explained by |
|---|---|
| vite, ws, es-toolkit, fastify, hono, semver 7, node-exports-info semver 6, root tar 7.5.24 to 8.1.7 | AUDIT-FIX table |
| rolldown and 14 `@rolldown/binding-*` 1.2.15 to 1.2.19; added `@rolldown/binding-wasm32-wasi` | AUDIT-FIX (vite pins rolldown 1.2.19) |
| `@oxc-project/types` 0.155.0 to 0.156.0 | not listed; rolldown 1.2.19 pins `@oxc-project/types` "=0.156.0" (was "=0.155.0") |
| added `@emnapi/core` 2.0.0-beta.2, `@emnapi/runtime` 2.0.0-beta.2 (nested), `@emnapi/wasi-threads` 2.2.0, `@napi-rs/wasm-runtime` 1.2.6, `@tybys/wasm-util` 0.10.5 | listed as "wasm32-wasi binding entries"; these are its exact dependencies, all optional and dev, cpu wasm32, not installed on x64 |
| removed `@netlify/edge-bundler/node_modules/tar` 8.1.7 | AUDIT-FIX (dedupe to one tar copy) |
| removed `chownr` 3.0.0, `minizlib` 3.1.0, `@isaacs/fs-minipass` 4.0.1 | AUDIT-FIX (tar 7 dependencies) |
| removed `yallist` 5.0.0 | not listed; its only dependent in 811fc36c was tar 7.5.24 |
| `libc` field removed from 31 platform package entries (sharp, sharp-libvips, lightningcss, @napi-rs/keyring linux variants), no version change | **not explained**, see finding m2 |

## Findings

| ID | Severity | File and line | Finding | Evidence (command and result) |
|---|---|---|---|---|
| m1 | minor | package.json:80-82 | Override forces tar 8.1.7 on @mapbox/node-pre-gyp 2.0.3, which asks for tar ^7.4.0 (major crossing). Dev only: netlify-cli bundling path. No runtime code loads tar. | `node -e` on lock: tar `dev: true`, requested `^7.4.0`; `grep` of `bin netlify` imports: no tar; `node -e 'require("@mapbox/node-pre-gyp/lib/install.js")'` loads with tar 8.1.7. |
| m2 | minor | package-lock.json:1315 (and 30 other platform entries) | Regeneration dropped all 31 `libc` fields (811fc36c lockfile had 31, ad761ea0 has 0). As a result `npm ci` on glibc Linux now also installs musl binaries: `@img/sharp-linuxmusl-x64`, `@img/sharp-libvips-linuxmusl-x64`, `lightningcss-linux-x64-musl`, `@napi-rs/keyring-linux-x64-musl` (about 32 MB). All are dev only (inspector, netlify-cli); no runtime effect, but unexplained in AUDIT-FIX and adds install weight to every CI and Netlify build. | `git show 811fc36c:package-lock.json \| grep -c '"libc"'` = 31; same at ad761ea0 = 0; `ls node_modules/@img` base: linux-x64 only, head: linux-x64 plus linuxmusl-x64; `du -sh` of the four musl dirs: 328K, 19M, 9.6M, 3.3M. Fix: regenerate the lockfile with an npm that writes `libc`, or note it in AUDIT-FIX. |
| m3 | minor | AUDIT-FIX-20261224.md:26-27 | Table omits three lockfile moves: `@oxc-project/types` 0.155.0 to 0.156.0, `yallist` 5.0.0 removal, and that the wasm32-wasi entries are prerelease `@emnapi/*` 2.0.0-beta.2. Each has a benign cause (reasons in the lockfile table above). | Lockfile `packages` comparison script; `rolldown.dependencies["@oxc-project/types"]` "=0.156.0"; yallist's only dependent in base was tar 7.5.24. |

## Check summary

| Check | Result |
|---|---|
| 1. Round 1 majors cleared | pass (all 4) |
| 2. Production semver and hono | pass (7.8.6 and 6.3.2; hono 4.13.26) |
| 3. Audit 0 / omit dev 0 / npm ls exit 0 | pass |
| 4. Tests 5855/0/4 and verify exit 0 | pass |
| 5. Byte identical outside 3 files | pass |
| 6. Overrides patched, major crossing runtime risk | pass (one crossing, dev only: m1) |
| 7. No unexplained dependency change | pass with minors (reasons given; libc drop m2) |
