const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadSynergy() {
  const code = fs.readFileSync(path.resolve(__dirname, '..', 'js', 'squadSynergy.js'), 'utf8');
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return sandbox.window.RobotSquad.SquadSynergy;
}

test('SquadSynergy grants Trio Synergy bonus when Assault, Defense, and Specialist are alive', () => {
  const syn = loadSynergy();
  const trio = syn.evaluateSynergy([
    { id: 'assault', dead: false },
    { id: 'shield', dead: false },
    { id: 'commander', dead: false }
  ]);
  assert.equal(trio.fullTrio, true);
  assert.equal(trio.label, 'TRIO SYNERGY ACTIVE');
  assert.ok(trio.damageBonus > 0.1 && trio.armorBonus >= 0.1);

  const duo = syn.evaluateSynergy([
    { id: 'assault', dead: false },
    { id: 'shield', dead: true },
    { id: 'commander', dead: false }
  ]);
  assert.equal(duo.fullTrio, false);
  assert.equal(duo.label, 'DUO LINK');
});

test('SquadSynergy computes combo escalation tiers', () => {
  const syn = loadSynergy();
  assert.equal(syn.getComboTier(1).tier, 'BASE');
  assert.equal(syn.getComboTier(4).tier, 'SURGE');
  assert.equal(syn.getComboTier(7).tier, 'OVERDRIVE');
  assert.equal(syn.getComboTier(12).tier, 'OMEGA');
});
