const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('HUD contains health, energy, objective, minimap, tactical pill, and squad switcher', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '..', 'index.html'), 'utf8');
  ['hud-hp-bar', 'hud-en-bar', 'hud-level-title', 'hud-objective-text', 'hud-minimap', 'hud-tactical-pill', 'hud-squad-list'].forEach((id) => {
    assert.ok(html.includes(`id="${id}"`), `Missing HUD element: ${id}`);
  });
});
