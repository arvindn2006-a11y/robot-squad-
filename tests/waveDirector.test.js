const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadWaveDirector() {
  const code = fs.readFileSync(path.resolve(__dirname, '..', 'js', 'waveDirector.js'), 'utf8');
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return sandbox.window.RobotSquad.WaveDirector;
}

test('WaveDirector expands and normalizes wave enemy queues', () => {
  const wd = loadWaveDirector();
  const q = wd.buildWaveQueue({ drones: 3, scouts: 2, commandUnit: 1 });
  assert.equal(q.length, 6);
  assert.equal(q.filter((t) => t === 'drone').length, 3);
  assert.equal(q.filter((t) => t === 'scout').length, 2);
  assert.equal(q.filter((t) => t === 'commandUnit').length, 1);
});

test('WaveDirector picks edge spawns safely away from player and resolves boss phases', () => {
  const wd = loadWaveDirector();
  const pos = wd.pickSafeEdgeSpawn(1500, 1050, { x: 100, y: 100 }, 250);
  assert.ok(Math.hypot(pos.x - 100, pos.y - 100) >= 250);

  assert.equal(wd.getBossPhase({ hp: 900, maxHp: 1000 }), 1);
  assert.equal(wd.getBossPhase({ hp: 700, maxHp: 1000 }), 2);
  assert.equal(wd.getBossPhase({ hp: 400, maxHp: 1000 }), 3);
  assert.equal(wd.getBossPhase({ hp: 200, maxHp: 1000 }), 4);
});
