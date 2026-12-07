const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');

test('Production build output dist/ contains index.html, css, js, and api', () => {
  assert.ok(fs.existsSync(path.join(ROOT, 'dist', 'index.html')));
  assert.ok(fs.existsSync(path.join(ROOT, 'dist', 'css', 'style.css')));
  assert.ok(fs.existsSync(path.join(ROOT, 'dist', 'js', 'engine.js')));
  assert.ok(fs.existsSync(path.join(ROOT, 'dist', 'api', 'public-config.js')));
});
