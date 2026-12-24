# GTM Alpha libc restore check, 2026-12-24

Verdict: READY WITH MINORS

Severity counts: 0 blockers, 0 majors, 1 minor.

- Head: `claude/gtm-alpha-secure-release-fix-20261224` at `494ed0512dad559b1966637230137c72dec490c3`. `git ls-remote` showed the same SHA. Parent: `ad761ea0b3f3d39785c053e5fc5c92086f6a4e57`.
- Node v22.24.0, npm 10.9.9, glibc 2.39 (Ubuntu), linux x64.
- Read only review: this run changed no code, test, lockfile or existing branch. A clean worktree at 494ed05 was installed with `npm ci`.

## Findings

- MINOR (check 8): `package.json` matches ad761ea0 byte for byte, but it differs from 811fc36c. The 13 added lines are the `overrides` pins (`@mapbox/node-pre-gyp` tar, es-toolkit, fastify, hono, node-exports-info semver, semver, vite, ws). ad761ea0 introduced those pins as the audit fix, and report 53b6baff already reviewed them. Because 811fc36c and ad761ea0 have different `package.json` files, no commit can match both. The libc commit does not touch `package.json`. Everything else in scope is byte identical to both commits.

## Checks

1. PASS. `git diff ad761ea0 494ed05 --stat`, exit 0. Two files changed: `AUDIT-FIX-20261224.md` (+16) and `package-lock.json` (+93), 109 insertions and 0 deletions.
2. PASS. Node script that loads both locks and deletes `libc` from every `packages` entry. `assert.deepStrictEqual` passed, exit 0. A loop over every entry compared each `resolved`, `version` and `integrity` value and found none changed.
3. PASS. Same script. The head lock has 31 entries with `libc`, and ad761ea0 had 0. Master 91122930 also has 31, and 0 of the head's 31 differ from master's value for the same path. 10 of the entries are musl and 21 are glibc.
4. PASS. `npm ci`, exit 0. I tested each of the 10 lock paths tagged musl for existence and found none present: sharp-linuxmusl and sharp-libvips-linuxmusl (arm64, x64), @napi-rs/keyring musl, @rolldown/binding musl, lightningcss musl. `npm ls lightningcss-linux-x64-musl @img/sharp-linuxmusl-x64` printed `(empty)`. The installed binaries are the glibc builds: `@img/sharp-linux-x64`, `@img/sharp-libvips-linux-x64`, `@rolldown/binding-linux-x64-gnu`, `@napi-rs/keyring-linux-x64-gnu` and `lightningcss-linux-x64-gnu`.
5. PASS. `npm audit` found 0 vulnerabilities, exit 0. `npm audit --omit=dev` found 0 vulnerabilities, exit 0.
6. PASS. `npm test`, exit 0: 5859 tests, 5855 pass, 0 fail, 4 skipped. `node scripts/verify-small-build.mjs`, exit 0, with `production_deployment_performed: false`. The run rewrote `site/version.json`, and `git checkout -- site/version.json` restored it.
7. PASS. `npx netlify build --offline` used the local netlify-cli from node_modules/.bin. It ran inside `unshare -n`, a network namespace with no network, with proxy variables, NETLIFY_AUTH_TOKEN and NETLIFY_SITE_ID unset and NETLIFY_TELEMETRY_DISABLED=1. It exited 0 and printed "Netlify Build Complete". In the same namespace, `curl https://api.netlify.com/` failed to resolve (exit 6), so the build could not send anything to Netlify. `site/version.json` was restored afterwards. Note: an earlier attempt pointed the proxy at a closed port, and netlify-cli exited 1 with "Could not connect" to that local proxy. Another earlier attempt ran outside the namespace with the proxy variables unset. It had no auth token or site id and telemetry was disabled, and it exited 0, but it did not prove that nothing left the machine. The namespace run is the evidence for this check.
8. PASS against ad761ea0, MINOR against 811fc36c (see Findings). `git diff --stat <ref> 494ed05 -- netlify/ tests/ scripts/matcher-pin.mjs scripts/verify-small-build.mjs package.json`, exit 0. Against ad761ea0 the output is empty. Against 811fc36c only `package.json` differs (+13 -1). `netlify/`, including the origin allowlist, `tests/` and both scripts are identical to both commits.
9. PASS. `git diff ad761ea0 494ed05 -- AUDIT-FIX-20261224.md`. A new section "Other lock moves" lists `@oxc-project/types` 0.155.0 to 0.156.0, the `yallist` 5.0.0 removal and the `@emnapi` wasm entries (`@emnapi/core`, `@emnapi/wasi-threads`, the nested `@emnapi/runtime`, `@napi-rs/wasm-runtime`, `@tybys/wasm-util`). A "libc restore" section describes the method and the proof.
