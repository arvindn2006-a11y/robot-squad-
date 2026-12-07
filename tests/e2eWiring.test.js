const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

test('All local script tags in index.html resolve to existing files', () => {
  const srcs = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)]
    .map((m) => m[1])
    .filter((s) => !s.startsWith('http'));
  assert.ok(srcs.length >= 15);
  srcs.forEach((s) => {
    assert.ok(fs.existsSync(path.join(ROOT, s)), `Missing script: ${s}`);
  });
});

test('All required game screens, auth, 1-to-1 chat, HUD, and touch IDs exist in index.html', () => {
  const requiredIds = [
    'intro-stage', 'intro-canvas', 'game-shell', 'game-canvas',
    'screen-title', 'screen-levels', 'screen-hangar', 'screen-garage',
    'screen-multiplayer', 'screen-social', 'screen-howto', 'screen-settings',
    'screen-pause', 'screen-result',
    'auth-email', 'auth-password', 'auth-username', 'btn-auth-signin',
    'btn-auth-signup', 'btn-auth-signout', 'pm-input', 'btn-pm-send',
    'chat-messages-box', 'chat-threads-list',
    'hud', 'hud-minimap', 'hud-tactical-pill', 'touch-controls',
    'joystick-base', 'touch-btn-fire', 'touch-btn-special',
    'set-vol-master', 'set-vol-music', 'set-vol-sfx', 'set-vol-ambience'
  ];
  requiredIds.forEach((id) => {
    assert.ok(html.includes(`id="${id}"`), `Missing DOM element id="${id}"`);
  });
});
