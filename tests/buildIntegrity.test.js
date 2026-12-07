const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');

test('package.json defines start, test, and build scripts and build.js exists', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  assert.ok(pkg.scripts.start);
  assert.ok(pkg.scripts.test);
  assert.ok(pkg.scripts.build);
  assert.ok(fs.existsSync(path.join(ROOT, 'scripts', 'build.js')));
});
