# T25 report: server.json title and icon

Date: 9 Dec 2026
Branch: `codex/t25-server-json-20261209` (from `master` at 39fcf97)
Scope: draft only. Nothing merged, published to the MCP Registry, deployed or changed on any listing.

## Before

`server.json` had no `title` and no `icons`. Registry clients had to fall back to the raw name `io.github.shashwatgtm/gtm-alpha-consultant` and showed no logo.

```json
{
  "$schema": "https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json",
  "name": "io.github.shashwatgtm/gtm-alpha-consultant",
  "description": "Professional GTM EPIC audit using EPIC framework for strategic go-to-market advice.",
  "websiteUrl": "https://tools.gtmhelix.com/connectors/",
  ...
}
```

## After

Two fields added. Nothing else in the file changed (version stays 1.3.22, so no package or version change is implied).

```json
  "title": "GTM Alpha by Helix GTM Consulting",
  "icons": [
    { "src": "https://gtmalpha.gtmhelix.com/apple-touch-icon.png", "mimeType": "image/png", "sizes": ["180x180"] },
    { "src": "https://gtmalpha.gtmhelix.com/logo.svg", "mimeType": "image/svg+xml", "sizes": ["any"] }
  ]
```

Why these values:

* Title: "GTM Alpha by Helix GTM Consulting" is the exact form the repo already uses on `terms.html` and the sample report header. The site name is "GTM Alpha" and `llms.txt` signs it "By Helix GTM Consulting". 33 characters, inside the schema limit of 100.
* Icons: both files already exist in the repo, are in the site build allowlist (`scripts/build-site.mjs`), and are served live today. Checked on 9 Dec 2026: `apple-touch-icon.png` returns 200, `image/png`, 3241 bytes, 180 x 180 pixels; `logo.svg` returns 200, `image/svg+xml`, 284 bytes. Both show the same red alpha mark as the site favicon.
* PNG is listed first because the schema says every client that shows icons must support PNG; SVG support is only recommended. Both are on the same domain as the hosted MCP server, which the schema advises.

## Validation

Schema declared by the file: `https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json` (fetched 9 Dec 2026, JSON Schema draft 07). Checked with Python `jsonschema` 4.26.0 with format checking on.

| File | Result |
| --- | --- |
| `server.json` before | VALID |
| `server.json` after | VALID |

## Tests

`npm test`: 5276 tests, 5266 pass, 6 fail, 4 skipped.

The same 6 tests fail on `master` with this change removed (compared line by line), so this change does not cause them. They cover the pinned tool contract bytes (3 tests), one verified view email test, and two sample report structured data tests. None of them read `server.json`. They need their own look; that is outside T25.

## What is still the owner's call

Registry clients only see the new title and icon after a new version of `server.json` is published to the MCP Registry. That publish, and merging this branch, are the owner's yes.
