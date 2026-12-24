# RECHECK ADD-ON (tar and rolldown): gtm-alpha-secure, 2026-12-24

**Verdict: CLEAN** (checks a to e all pass)

- Head: claude/gtm-alpha-secure-release-fix-20261224 at ad761ea0b3f3d39785c053e5fc5c92086f6a4e57 (git ls-remote matched), parent 811fc36cd4d9054b49a114a68a31f19023cfdce3
- Node v22.24.0, npm 10.9.9
- Run by Watcher T in a fresh clone and a clean detached worktree at ad761ea0. Nothing was deployed, linked or sent to Netlify.

## a. npm ci with install scripts: PASS
Command: `npm ci` (no --ignore-scripts). Exit code: 0. "tar" appears 0 times in the output.
Full output (16 lines, all of it, which is less than the 40 line limit), minus the npm deprecation warnings above it:
```
npm warn deprecated node-domexception@1.0.0: Use your platform's native DOMException instead
npm warn deprecated @opentelemetry/sdk-trace-node@2.12.0: Use @opentelemetry/sdk-trace package
npm warn deprecated @opentelemetry/sdk-trace-base@2.12.0: Use @opentelemetry/sdk-trace package

added 1061 packages, and audited 1062 packages in 20s

312 packages are looking for funding
  run `npm fund` for details

found 0 vulnerabilities
npm notice
npm notice New major version of npm available! 10.9.9 -> 12.2.3
npm notice Changelog: https://github.com/npm/cli/releases/tag/v12.2.3
npm notice To update run: npm install -g npm@12.2.3
npm notice
EXIT=0
```

## b. Production tree: PASS
Command: `npm ls --omit=dev --all | grep -nE "node-pre-gyp|tar@"`. npm ls exit code: 0. Matching lines: **none**.
To show where they do sit, `npm ls tar @mapbox/node-pre-gyp --all` lists only dev paths under netlify-cli:
```
`-- netlify-cli@27.14.3
  +-- @netlify/edge-bundler@16.2.0 overridden
  | `-- tar@8.1.7 overridden
  `-- @netlify/zip-it-and-ship-it@16.6.0
    `-- @vercel/nft@1.3.1
      `-- @mapbox/node-pre-gyp@2.0.3 overridden
        `-- tar@8.1.7 deduped
```

## c. Repo netlify-cli: PASS
- `npx netlify --version` gives `netlify-cli/27.14.3 linux-x64 node-v22.24.0`. Exit code: 0.
- `npx netlify build --offline`. Exit code: 0. Netlify Build Complete in 4.1s. 0 lines mention tar, and there were no tar warnings or errors.
- Why this command: netlify.toml defines a [build] section (command `node scripts/build-site.mjs`, functions under netlify/functions with esbuild), and that is the build netlify-cli runs. `netlify build` runs it locally and also packages the functions through @netlify/zip-it-and-ship-it > @vercel/nft > @mapbox/node-pre-gyp, which is the path the new tar pin touches. It packaged 4 functions and 3 edge functions, so the edge-bundler tar path ran too. The repo's other netlify scripts are `dev` (a long running server) and `deploy` (forbidden).
- Nothing sent: run with --offline, NETLIFY_TELEMETRY_DISABLED=1 and DO_NOT_TRACK=1, with no auth token or site id in the environment, and no link, login or deploy. The build rewrote site/version.json, and it was restored with git checkout.

## d. npm run build with rolldown 1.2.19: PASS
- `npm ls rolldown` gives `@modelcontextprotocol/inspector@2.12.0 > vite@8.3.7 overridden > rolldown@1.2.19`.
- `npm run build` (node scripts/build-site.mjs). Exit code: 0. It reports "site/ has 75 files" and "version.json for 1.3.24 at ad761ea0b3f3", plus "script-src has no 'unsafe-inline'".
- The build rewrote site/version.json, and it was restored with `git checkout -- site/version.json`. git status was clean afterwards.

## e. Existing overrides unchanged: PASS
- Command: `git show <c>:package.json`, then parse the overrides and compare minimatch, glob, sharp and @netlify/edge-bundler.
- Both commits give `{"@netlify/edge-bundler": {"tar": "8.1.7"}, "glob": "14.0.9", "minimatch": "11.0.12", "sharp": "^0.35.5"}`.
- The raw entry lines hash the same at both commits (sha256 42ce1e3f...7966).
- `git diff 811fc36c ad761ea0 -- package.json` shows only additions. The one byte change near these entries is the comma added after the closing brace of the @netlify/edge-bundler block, which is needed to append the new entries. The entries themselves are identical.
