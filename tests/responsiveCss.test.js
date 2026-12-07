const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('CSS includes mobile, tablet, landscape, safe-area, and touch-action rules', () => {
  const css = fs.readFileSync(path.resolve(__dirname, '..', 'css', 'style.css'), 'utf8');
  assert.match(css, /touch-action:\s*none/);
  assert.match(css, /env\(safe-area-inset-top\)/);
  assert.match(css, /@media\s*\(max-width:\s*1024px\)/);
  assert.match(css, /@media\s*\(max-width:\s*640px\)/);
  assert.match(css, /orientation:\s*landscape/);
});
