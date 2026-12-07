const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadEnvRenderer() {
  const code = fs.readFileSync(path.resolve(__dirname, '..', 'js', 'environmentRenderer.js'), 'utf8');
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return sandbox.window.RobotSquad.EnvironmentRenderer;
}

function makeMockCtx() {
  const noop = () => {};
  return {
    save: noop, restore: noop, translate: noop, rotate: noop,
    beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop,
    arc: noop, fill: noop, stroke: noop, fillRect: noop,
    strokeRect: noop, roundRect: noop, setLineDash: noop
  };
}

test('EnvironmentRenderer draws floor, cover, core, repair, terminal, and cage without error', () => {
  const er = loadEnvRenderer();
  const ctx = makeMockCtx();
  assert.doesNotThrow(() => {
    er.drawCyberFloor(ctx, 1500, 1050, {});
    er.drawCoverBlock(ctx, { x: 100, y: 100, w: 90, h: 45 }, {});
    er.drawEnergyCore(ctx, { x: 500, y: 500, hp: 400, maxHp: 500, radius: 36 }, 1.2);
    er.drawRepairStation(ctx, { x: 200, y: 200, radius: 32 }, 1.2);
    er.drawTerminal(ctx, { x: 300, y: 300, progress: 0.5, hacked: false }, 1.2);
    er.drawPrisonCage(ctx, { x: 400, y: 400, rescued: false }, 1.2);
  });
});
