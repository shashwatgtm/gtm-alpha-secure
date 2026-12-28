# GTM Alpha F1 review evidence

The implementation at `9c28d538` addresses the four findings in review `3b34cc1a` against `5ecedcb9`. The screenshots were refreshed for B1 and B4 in recheck `803a9bfc`. They are local Chromium 156 captures at 375 × 844 and 1440 × 960.

| View | Mobile | Desktop |
| --- | --- | --- |
| Integration page, including tabs and footer | [375 px](integration-375.png) | [1440 px](integration-1440.png) |
| Setup widget and launcher | [375 px](widget-integration-375.png) | [1440 px](widget-integration-1440.png) |
| Home page with consent choices | [375 px](consent-375.png) | [1440 px](consent-1440.png) |

## B1 and B2

The existing h spans on pages and reports match the header in `shashwatgtm/gtmhelix-main` at `b53242a2`. The CSS now matches the source mark rule in `public/assets/helix.css` and the 9 px radius in `public/assets/helix-look.css`. The measured desktop box is 40 px with 30 px type. The mobile box is 34 px with 26 px type. Only the mark uses the white foreground and italic 700 Georgia with DejaVu Serif and generic serif fallbacks. Other page and widget text uses Fraunces and Instrument Sans. The shared widget header now includes the same decorative h in its shadow root. All 28 open panel states showed exactly one mark. Its title, links and actions are unchanged.

Signal red `#C1121F` is reserved for the official mark, focus indicators, the error border and chart series including bars and SVG data shapes. The decorative canvas uses muted ink and oxblood. The previous dusty rose is gone. Secondary accents and required field indicators use oxblood.

The approved SVG serves both existing SVG paths. Its internal Georgia and `#FAF8F6` are part of the original logo bytes. The regression test checks standalone SVG styling and grants the exception only at those paths with the pinned hash.

| Paths | Source | SHA256 |
| --- | --- | --- |
| `favicon.svg`, `logo.svg` | `gtmhelix-tools-hub` master `0aaaf573`, `public/favicon.svg` | `43403cc661d58cf12ec4c8bdfbf1a1f2aa8999b0cdfcb42f2cee04568a43c27b` |
| `favicon.ico` | `gtmhelix-main` `b53242a2`, `public/favicon.ico` | `51ca84ab6f66054702c28be90735bdf86e26c1a74dbbc10a9defb67cbaced28e` |
| `apple-touch-icon.png` | `gtmhelix-main` `b53242a2`, `public/apple-touch-icon.png` | `d1caed5a0aaa89087377c923a117a8c68733725ddffe2cd2652bb4d8a3e820d3` |

## B4

The previous rose fill now uses sand. The two hero dot layers use oxblood at 29 percent opacity and ink at 18 percent opacity. The lowest measured hero contrast across both widths was 5.53 to 1. Across 87 comparisons with `8bf55860`, the added h was the only text change.

## B3 and M1

The launcher has four 12 px corners on mobile and four 10 px corners on desktop. The consent choice uses ink on cream with an oxblood border to meet the original contrast. The standard oxblood fill with cream text gives 12.53 to 1 and cannot reach the original 17.76 to 1. Primary site actions retain that standard fill.

| Element | Release | Before F1 | F1 at both widths |
| --- | ---: | ---: | ---: |
| Consent primary | 17.76 | 12.53 | 17.76 |
| Inactive integration tabs | 17.76 | 12.53 | 17.76 |
| Setup copy actions | 12.53 | 11.93 | 12.53 |
| Footer sublabel | 8.61 | 6.56 | 10.70 |

## Regression checks

Each finding has a new test in [the brand suite](../../../tests/helix-paper.test.mjs). All four failed on the reviewed revision and passed after the fixes. The browser comparison matched all 57 states, including headings, text, link destinations, section order and prepared prompts. No browser error or horizontal overflow was detected.

Against `5ecedcb9`, the HTTP and stdio tool listings matched byte for byte. Resource listing, template listing and reads returned the same method unavailable errors. All 3,174 HTTP and 28 stdio answer texts matched, including 25 invalid inputs on each transport. There were no tool, resource or metadata changes.

The full suite ran 6,003 tests. All 5,995 previous passes and the four new tests passed. The same four cases for absent tools were skipped. No tests failed. Both npm audits reported zero vulnerabilities.
