const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadEntities() {
  const code = fs.readFileSync(path.resolve(__dirname, '..', 'js', 'entities.js'), 'utf8');
  const sandbox = { window: {}, performance: { now: () => 1000 } };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return sandbox.window.RobotSquad.Entities;
}

function makeMockCtx() {
  const noop = () => {};
  return {
    save: noop, restore: noop, translate: noop, rotate: noop,
    beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop,
    arc: noop, fill: noop, stroke: noop, fillRect: noop,
    strokeRect: noop, roundRect: noop, setLineDash: noop, fillText: noop
  };
}

test('Entities renders robot sprites, pickups, moving lasers, and rain without error', () => {
  const ent = loadEntities();
  const ctx = makeMockCtx();
  assert.doesNotThrow(() => {
    ent.drawRobotSprite(ctx, { x: 100, y: 100, radius: 17, hp: 100, maxHp: 100, isEnemy: false }, true);
    ent.drawPickup(ctx, { x: 50, y: 50, type: 'health', color: '#00ff9d', radius: 9 });
    ent.drawMovingLaser(ctx, { x1: 0, y1: 100, x2: 200, y2: 100, active: true });
    ent.drawWeatherRain(ctx, 800, 600);
  });
});
