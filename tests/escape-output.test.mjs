import test from 'node:test';
import assert from 'node:assert/strict';
import { escapeMarkup, escapePiece } from '../netlify/lib/escape-inputs.js';

test('dense markup keeps each code unit and both kinds of escape', () => {
  // Brackets take one backslash. The address separator takes two.
  // Preserve both halves of a pair and any unmatched halves at a cut.
  const input = '\ud800[🙂]a@b\udc00';
  const escaped = '\ud800\\[🙂\\]a\\\\@b\udc00';
  assert.equal(escapeMarkup(input.repeat(20000)), escaped.repeat(20000));
  assert.equal(escapePiece(escaped), escaped);
});

test('block boundaries respect letters, combining marks and line breaks', () => {
  assert.equal(escapeMarkup('é# e\u0301+ 𐐀= '), 'é# e\u0301+ 𐐀= ');
  assert.equal(escapeMarkup('## \n  12. \n=== '), '\\## \n  12\\. \n\\=== ');
  assert.equal(escapeMarkup('a_b _ \u1fef'), 'a_b \\_ \\\u1fef');
});
