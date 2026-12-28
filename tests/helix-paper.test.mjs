import test from "node:test";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { directive, siteCsp } from "../scripts/csp-hashes.mjs";

// Check what ships, including inactive media rules, the shadow panel and the live report.
const paper = new Set([
  "#fbf7f1", "#f3eadf", "#fffdf9", "#1d1416", "#5a4b4e",
  "#641220", "#4d0d18", "#eadfd6", "#e3d3ca",
  "#c1121f", // mark, focus, errors and charts
  "rgba(100,18,32,.08)", // soft shadow
]);
const sky = new Set([
  "#f2c6bf", "#f8e1da", "#f3f0eb", "#d8e8ee",
]);
const legacy = /ibm\s*plex\s*mono|vt323|archivo|unbounded|monospace|georgia|\barial\b|system-ui/i;
const paint = /#[\da-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|(?:ok)?l(?:ab|ch)|color(?:-mix)?|light-dark|device-cmyk)\([^)]*\)/gi;
const read = path => readFileSync(path, "utf8");
const files = dir => readdirSync(dir, { recursive: true }).map(name => join(dir, name));
const family = /^(?:inherit|var\(--(?:display|serif)\)|["']?Fraunces["']?(?:,\s*serif)?|["']?Instrument Sans["']?(?:,\s*sans-serif)?)$/i;
const layout = new Set((
  "transparent currentcolor inherit initial none auto unset solid dotted dashed double inset outset " +
  "circle ellipse at to left right top bottom center no-repeat repeat cover contain normal"
).split(" "));

// Pinned to gtmhelix-main b53242a2, public/index.html and public/assets/helix.css.
// Only this exact rule may use the brand glyph's white foreground and local font stack.
const mark = '<span class="hx9-mark" aria-hidden="true">h</span>';
const markRule = '.hx9-mark { width: 40px; height: 40px; display: grid; place-items: center; background: var(--signal); color: #FFFFFF; font: italic 700 30px/1 Georgia, "DejaVu Serif", serif; padding-bottom: 3px; }';
const codeRule = '.hx-look :is(pre, code, kbd, samp, .hx-addr, .hx-code-block, .endpoint-path, .file-location, .code-block) { font-family: ui-monospace, Consolas, "Courier New", monospace; }';
const smallMark = '.hx9-mark { width: 34px; height: 34px; font-size: 26px; }';

test("B1 page and report marks match the official header and responsive rules", async () => {
  const { HEADER, SAMPLE_HEADER, FOOTER } = await import("../netlify/lib/report-chrome.js");
  for (const part of [HEADER, SAMPLE_HEADER, FOOTER]) assert.ok(part.includes(mark));
  const pages = files("site").filter(path => path.endsWith(".html"));
  assert.equal(pages.length, 10);
  for (const page of pages) {
    const html = read(page);
    const count = page.endsWith("sample-report/index.html") ? 1 : 2;
    assert.equal(html.split(mark).length - 1, count, page);
    assert.equal(html.match(/hx9-mark/g)?.length, count, page);
    assert.ok(html.match(/<header\b[^>]*>.*?<\/header>/s)?.[0].includes(mark), page);
  }
  for (const dir of ["assets", "site/assets"]) {
    const css = read(join(dir, "helix.css"));
    assert.match(css, /--signal: #C1121F;/);
    assert.deepEqual(css.match(/(?<![\w-])\.hx9-mark \{[^}]*\}/g), [
      markRule, smallMark, smallMark, ".hx9-mark { flex: none; text-transform: none; }"
    ]);
    assert.ok(css.slice(css.indexOf("@media (max-width: 900px)")).split("\n}")[0].includes(smallMark));
    const look = read(join(dir, "helix-look.css"));
    assert.deepEqual(look.match(/\.hx-look \.hx9-mark \{[^}]*\}/g), [".hx-look .hx9-mark { border-radius: 9px; }"]);
  }
});

test("B1 the shared assistant heading has one official mark before the title and Close", () => {
  for (const dir of ["assistant", "site/assistant"]) {
    const panel = read(join(dir, "panel.mjs"));
    assert.equal(panel.match(/hx9-mark/g)?.length, 1, dir);
    assert.match(panel, /const mark=node\('span','h',\{class:'hx9-mark','aria-hidden':'true'\}\);/);
    assert.match(panel, /header\.append\(mark,heading,close\);/);
    assert.match(panel, /'aria-labelledby':'helix-heading'/);
    const css = read(join(dir, "launcher.css"));
    assert.match(css, /--signal: #C1121F;/);
    assert.ok(css.includes(markRule), dir);
    assert.ok(css.includes("@media (max-width: 900px) { " + smallMark + " }"), dir);
    assert.match(css, /\.heading \.hx9-mark \{ flex: none; border-radius: 9px; \}/);
    assert.doesNotMatch(css.replace(markRule, ""), /Georgia|DejaVu Serif|#fff(?:fff)?\b/i);
  }
});

// The tools hub master at 0aaaf573 supplies the SVG including CRLF.
// The binary icons are from gtmhelix-main at b53242a2.
const iconHashes = {
  "favicon.svg": "43403cc661d58cf12ec4c8bdfbf1a1f2aa8999b0cdfcb42f2cee04568a43c27b",
  "favicon.ico": "51ca84ab6f66054702c28be90735bdf86e26c1a74dbbc10a9defb67cbaced28e",
  "apple-touch-icon.png": "d1caed5a0aaa89087377c923a117a8c68733725ddffe2cd2652bb4d8a3e820d3",
};
const sha256 = file => createHash("sha256").update(readFileSync(file)).digest("hex");

test("B2 source and shipped icons match the official bytes at both SVG URLs", () => {
  for (const dir of [".", "site"]) {
    for (const [name, expected] of Object.entries(iconHashes)) {
      assert.equal(sha256(join(dir, name)), expected, join(dir, name));
    }
    assert.equal(sha256(join(dir, "logo.svg")), iconHashes["favicon.svg"]);
  }
});

function checkCss(css, fail) {
  css = css.replace(/\/\*[\s\S]*?\*\//g, "");
  if (legacy.test(css)) fail(css.match(legacy)[0]);
  for (const [, selector, block] of css.matchAll(/([^{}]*)\{([^{}]*)\}/g)) {
    const hero = selector.split(",").every(s => /\.(?:hx-)?hero(?:\s*|::before|::after)\s*$/.test(s));
    for (const [, property, value] of block.matchAll(/([\w-]+)\s*:\s*([^;{}]+)/g)) {
      const v = value.replace(/\s*!important/i, "").trim();
      if (/#c1121f|var\(--signal\)/i.test(v) &&
          !["--signal", "--bar-2"].includes(property) &&
          !/:focus|\.hx-error\b|\.hx8-svg \.v-sigt\b/.test(selector)) fail("signal red in " + selector.trim());
      for (const raw of v.match(paint) ?? []) {
        const color = raw.toLowerCase().replaceAll(/\s/g, "");
        if (!paper.has(color) && !(hero && sky.has(color))) fail(color);
      }
      if (/^(?:font(?:-family)?|--(?:serif|display|mono|pixel))$/i.test(property)) {
        // The shorthand includes a size and optional line height before the family.
        const stack = property === "font" ? v.match(/(?:^|\s)(?:inherit|var\(--(?:display|serif)\)|["'][^"']+["'](?:,.*)?)$/i)?.[0].trim() : v;
        if (!family.test(stack)) fail(v);
        continue;
      }
      // Reject named paints too. The remaining words are layout or stroke keywords.
      if (/(?:color$|^background(?:-image)?$|^border(?:-(?:left|right|top|bottom))?$|^outline$|shadow|^fill$|^stroke$|^--)/i.test(property)) {
        const words = v.replace(paint, "").replace(/(?:url|var)\([^)]*\)|-?[\d.]+(?:%|[a-z]+)?|[\w-]+\(/gi, " ");
        for (const word of words.match(/[a-z][\w-]*/gi) ?? []) {
          if (!layout.has(word.toLowerCase())) fail(word);
        }
      }
    }
  }
}

test("only the command and path rule may use a fixed width font", () => {
  for (const path of ["assets/helix-look.css", "site/assets/helix-look.css"]) {
    const css = read(path);
    assert.equal(css.split(codeRule).length, 2, path);
    assert.ok(css.split("\n").includes(codeRule), path);
    assert.doesNotMatch(css.replace(codeRule, ""), legacy);
  }
  const errors = [];
  checkCss(".code-header { font-family: monospace; }", value => errors.push(value));
  assert.ok(errors.includes("monospace"));
});

test("Helix Paper covers shipped CSS, font files, page and widget styles and server HTML", () => {
  const errors = new Set();
  const output = ["site", "dist"].filter(existsSync).flatMap(files);
  assert.ok(output.includes("site/assistant/launcher.css"));
  assert.ok(output.includes("site/sample-report/index.html"));
  for (const path of [...output, "netlify/lib/analyze.js", "netlify/lib/premium-audit.js", "netlify/lib/report-chrome.js"]) {
    const fail = value => errors.add(path + "   " + value);
    if (legacy.test(path)) fail("retired font");
    if (!/\.(?:css|html|m?js|svg)$/.test(path)) continue;
    if (["site/favicon.svg", "site/logo.svg"].includes(path) && sha256(path) === iconHashes["favicon.svg"]) continue;
    let text = ["site/assets/helix.css", "site/assistant/launcher.css"].includes(path) ? read(path).replace(markRule, "") : read(path);
    if (path === "site/assets/helix-look.css") text = text.replace(codeRule, "");
    if (legacy.test(text)) fail(text.match(legacy)[0]);
    if (path.endsWith(".css")) {
      checkCss(text, fail);
      for (const [, face] of text.matchAll(/@font-face\s*\{([^}]+)\}/gi)) {
        if (!/src:\s*url\(\/assets\/fonts\/(?:fraunces|instrumentsans)-(?:normal|italic)-latin\.woff2(?:\?v=[a-f0-9]+)?\)\s*format\(['"]woff2['"]\)\s*;/i.test(face)) fail(face);
      }
    }
    for (const [, css] of text.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) checkCss(css, fail);
    for (const [, , css] of text.matchAll(/\bstyle\s*=\s*(["'])(.*?)\1/gis)) checkCss("inline{" + css + "}", fail);
    for (const [, name, , value] of text.matchAll(/\b(fill|stroke|bgcolor|color|font-family|stop-color|flood-color)=(["'])(.*?)\2/gi)) checkCss("svg{" + name + ":" + value + "}", fail);
    // Canvas paints and CSS strings in launcher scripts are outside <style> elements.
    if (/\.m?js$/.test(path) && !path.startsWith("netlify/")) {
      for (const [, , css] of text.matchAll(/(["'`])([^\n]*?\{[^{}\n]*?(?:color|background|font|border|shadow|fill|stroke)\s*:[^{}\n]*?\}.*?)\1/g)) {
        checkCss(css, fail);
      }
      for (const raw of text.match(paint) ?? []) {
        if (!paper.has(raw.toLowerCase().replaceAll(/\s/g, ""))) fail(raw);
      }
    }
  }
  assert.deepEqual(directive(siteCsp(read("site/_headers")), "font-src"), ["'self'"]);
  assert.equal([...errors].join("\n"), "");
});

test("B3 all four launcher corners stay rounded on phones and desktop", () => {
  const css = read("site/assistant/launcher.css");
  const desktop = css.split("@media")[0];
  assert.match(desktop, /button, \.primary \{[^}]*border-radius: 10px;/);
  const phone = css.split("@media (max-width: 767px)")[1].split("@media")[0];
  const launcher = phone.match(/\.launcher \{([^}]*)\}/)[1];
  assert.match(launcher, /border-radius: (8|9|10|11|12)px;/);
  assert.doesNotMatch(css, /border-(?:top|bottom)-(?:left|right)-radius/);
});

test("Decline keeps the same button and hover styles as Accept", () => {
  for (const dir of ["assets", "site/assets"]) {
    for (const [file, prefix] of [["helix-look.css", ".hx-look "], ["consent.css", ""]]) {
      const css = read(join(dir, file));
      const rule = selector => css.split(prefix + "#hx-consent " + selector + " {")[1].split("}")[0].trim();
      assert.equal(rule(".hx-d"), rule(".hx-a") + " text-decoration: none;");
      assert.equal(rule(".hx-d:hover"), rule(".hx-a:hover"));
    }
  }
});

test("M1 consent, tabs, setup links and the footer retain release contrast", () => {
  const look = read("site/assets/helix-look.css");
  const helix = read("site/assets/helix.css");
  const widget = read("site/assistant/launcher.css");
  // The consent choice and inactive tabs need ink on cream (17.76 to 1).
  for (const selector of [".hx-look #hx-consent .hx-a", ".hx-look .tab-btn"]) {
    const block = look.split(selector + " {")[1].split("}")[0];
    assert.match(block, /color: var\(--ink\);/);
    assert.match(block, /background: var\(--white\);/);
  }
  assert.match(helix, /--white: #FFFDF9;/);
  assert.match(helix, /--ink: #1D1416;/);
  // Oxblood on cream (12.53 to 1) for both setup copy controls.
  assert.match(widget, /\.panel-body:has\(\.connect\) \{ background: var\(--cream\); \}/);
  assert.match(widget, /\.secondary, \.close, \.consult, \.privacy summary \{[^}]*color: var\(--ox\);/);
  assert.match(widget, /--cream: #FFFDF9;/);
  assert.match(widget, /--ox: #641220;/);
  // Fully opaque oxblood on sand (10.70 to 1) exceeds the original 8.61.
  assert.match(helix, /\.hx-footer \.hx-lock2 \.hx-lock-s \{ color: var\(--ox\); \}/);
});

test("B4 reject the retired fill and both dot paints while retaining permitted colours", () => {
  const errors = css => {
    const found = [];
    checkCss(css, value => found.push(value));
    return found;
  };
  for (const paint of ["#F6E1DD", "rgba(176,52,44,.42)", "rgba(60,38,34,.22)"]) {
    assert.deepEqual(errors(".hx-hero::before { background: radial-gradient(circle, " + paint + ", transparent); }"),
      [paint.toLowerCase()]);
  }
  assert.deepEqual(errors(".primary-focus { background: #F6E1DD; }"), ["#f6e1dd"]);
  assert.deepEqual(errors(".primary-focus { background: #F3EADF; }"), []);
  assert.deepEqual(errors(".hx-hero::after { background: radial-gradient(circle, #1D1416, transparent); opacity: .2; }"), []);
  assert.deepEqual(errors(".hx-hero { background: #D8E8EE; }"), []);
  assert.deepEqual(errors(".card { background: #D8E8EE; }"), ["#d8e8ee"]);
  assert.deepEqual(errors(".card { background: #C1121F; }"), ["signal red in .card"]);
  assert.deepEqual(errors(":focus-visible { outline: 3px solid #C1121F; }"), []);
  for (const path of ["assets/helix.css", "assets/helix-look.css", "assets/helix-report.css",
    "netlify/lib/analyze.js", "sample-report/index.html", "site/sample-report/index.html"]) {
    assert.doesNotMatch(read(path), /#f6e1dd|rgba\(176,52,44,\.42\)|rgba\(60,38,34,\.22\)/i, path);
  }
});
