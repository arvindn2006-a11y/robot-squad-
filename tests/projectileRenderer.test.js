const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadProjectileRenderer() {
  const code = fs.readFileSync(path.resolve(__dirname, '..', 'js', 'projectileRenderer.js'), 'utf8');
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return sandbox.window.RobotSquad.ProjectileRenderer;
}

function makeMockCtx() {
  const noop = () => {};
  return {
    save: noop, restore: noop, translate: noop, rotate: noop,
    beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop,
    arc: noop, fill: noop, stroke: noop, fillRect: noop,
    strokeRect: noop, roundRect: noop
  };
}

test('ProjectileRenderer renders all projectile types without error', () => {
  const pr = loadProjectileRenderer();
  const ctx = makeMockCtx();
  [
    { x: 10, y: 10, vx: 100, vy: 0, kind: 'pulse' },
    { x: 10, y: 10, vx: 100, vy: 0, kind: 'rapid' },
    { x: 10, y: 10, vx: 100, vy: 0, kind: 'scatter' },
    { x: 10, y: 10, vx: 100, vy: 0, kind: 'rail' },
    { x: 10, y: 10, vx: 100, vy: 0, kind: 'cannon' },
    { x: 10, y: 10, vx: 100, vy: 0, homing: true },
    { x: 10, y: 10, vx: 100, vy: 0, fromEnemy: true }
  ].forEach((p) => {
    assert.doesNotThrow(() => pr.drawProjectile(ctx, p));
  });
});
