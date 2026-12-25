import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

// Check what ships, including inactive media rules, the shadow panel and the live report.
const paper = new Set([
  "#fbf7f1", "#f3eadf", "#fffdf9", "#1d1416", "#5a4b4e",
  "#641220", "#4d0d18", "#eadfd6", "#e3d3ca", "#f6e1dd",
  "#c1121f", // mark, focus and alerts
  "#a85660", // secondary chart series
  "rgba(100,18,32,.08)", // soft shadow
]);
const sky = new Set([
  "#f2c6bf", "#f8e1da", "#f3f0eb", "#d8e8ee",
  "rgba(176,52,44,.42)", "rgba(60,38,34,.22)",
]);
const legacy = /ibm\s*plex\s*mono|vt323|archivo|unbounded|monospace|georgia|arial|system-ui/i;
const paint = /#[\da-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|(?:ok)?l(?:ab|ch)|color(?:-mix)?|light-dark|device-cmyk)\([^)]*\)/gi;
const read = path => readFileSync(path, "utf8");
const files = dir => readdirSync(dir, {recursive: true}).map(name => join(dir, name));

function checkCss(css, fail) {
  css = css.replace(/\/\*[\s\S]*?\*\//g, "");
  if (legacy.test(css)) fail(css.match(legacy)[0]);
  for (const [, selector, block] of css.matchAll(/([^{}]*)\{([^{}]*)\}/g)) {
    const hero = selector.split(",").every(s => /\.(?:hx-)?hero(?:\s*|::before|::after)\s*$/.test(s));
    for (const [, property, value] of block.matchAll(/([\w-]+)\s*:\s*([^;{}]+)/g)) {
      const v = value.replace(/\s*!important/i, "").trim();
      for (const raw of v.match(paint) ?? []) {
        const color = raw.toLowerCase().replaceAll(/\s/g, "");
        if (!paper.has(color) && !(hero && sky.has(color))) fail(color);
      }
      if (/^(?:font(?:-family)?|--(?:serif|display|mono|pixel))$/i.test(property)) {
        if (!/(?:^|\s)(?:inherit|var\(--[\w-]+\)|["']?Fraunces["']?(?:,\s*serif)?|["']?Instrument Sans["']?(?:,\s*sans-serif)?)$/i.test(v)) fail(v);
      }
      // Reject named paints too. The remaining words are layout or stroke keywords.
      if (/(?:color|^background(?:-image)?$|^border(?:-(?:left|right|top|bottom))?$|^outline$|shadow|^fill$|^stroke$|^--)/i.test(property)) {
        const words = v.replace(paint, "").replace(/(?:url|var)\([^)]*\)|-?[\d.]+(?:%|[a-z]+)?|[\w-]+\(/gi, " ");
        for (const word of words.match(/[a-z][\w-]*/gi) ?? []) {
          if (!/^(?:transparent|currentColor|inherit|initial|none|auto|unset|solid|dotted|dashed|double|inset|outset|circle|ellipse|at|to|left|right|top|bottom|center|no-repeat|repeat|cover|contain|normal|sans-serif|serif|instrument|sans|fraunces)$/i.test(word)) fail(word);
        }
      }
    }
  }
}

test("Helix Paper covers shipped CSS, font files, page and widget styles and server HTML", () => {
  const errors = new Set();
  const output = ["site", "dist"].filter(existsSync).flatMap(files);
  assert.ok(output.includes("site/assistant/launcher.css"));
  assert.ok(output.includes("site/sample-report/index.html"));
  for (const path of [...output, "netlify/lib/analyze.js", "netlify/lib/premium-audit.js", "netlify/lib/report-chrome.js"]) {
    const fail = value => errors.add(path + "   " + value);
    if (legacy.test(path)) fail("retired font");
    if (!/\.(?:css|html|m?js)$/.test(path)) continue;
    const text = read(path);
    if (legacy.test(text)) fail(text.match(legacy)[0]);
    if (path.endsWith(".css")) checkCss(text, fail);
    for (const [,css] of text.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) checkCss(css, fail);
    for (const [, , css] of text.matchAll(/\bstyle\s*=\s*(["'])(.*?)\1/gis)) checkCss("inline{" + css + "}", fail);
    for (const [,name,,value] of text.matchAll(/\b(fill|stroke|bgcolor|color)=(["'])(.*?)\2/gi)) checkCss("svg{" + name + ":" + value + "}", fail);
    // Canvas paints and CSS strings in launcher scripts are outside <style> elements.
    if (/\.m?js$/.test(path) && !path.startsWith("netlify/")) {
      for (const raw of text.match(paint) ?? []) {
        if (!paper.has(raw.toLowerCase().replaceAll(/\s/g, ""))) fail(raw);
      }
    }
  }
  assert.equal([...errors].join("\n"), "");
});
