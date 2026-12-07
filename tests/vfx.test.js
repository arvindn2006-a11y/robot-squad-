const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadVFX() {
  const code = fs.readFileSync(path.resolve(__dirname, '..', 'js', 'vfx.js'), 'utf8');
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return sandbox.window.RobotSquad.VFX;
}

test('VFX spawns, updates, and clears particles, shockwaves, and beams', () => {
  const vfx = loadVFX();
  vfx.clear();
  vfx.spawnExplosion(100, 100, '#ff2a55', 10, 70);
  vfx.spawnMuzzleFlash(50, 50, 0, '#00f0ff');
  vfx.spawnLaserBeam(0, 0, 200, 200, '#00f0ff', 4, 0.2);
  const c = vfx.getCounts();
  assert.equal(c.particles, 14);
  assert.equal(c.shockwaves, 1);
  assert.equal(c.beams, 1);

  vfx.update(1.0);
  const after = vfx.getCounts();
  assert.equal(after.particles, 0);
  assert.equal(after.shockwaves, 0);
  assert.equal(after.beams, 0);
});
