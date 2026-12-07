window.RobotSquad = window.RobotSquad || {};

/**
 * Tactical Squad Radio Callouts
 */
window.RobotSquad.SquadVoiceLines = (() => {
  const LINES = {
    assault: ['ENGAGING TARGET!', 'MISSILE SALVO AWAY!', 'HEAVY FIRE!'],
    shield: ['AEGIS BARRIER UP!', 'HOLDING THE LINE!', 'SHIELDS ONLINE!'],
    commander: ['SYSTEMS OVERCLOCKED!', 'SQUAD, ADVANCE!', 'TACTICAL OVERDRIVE!'],
    sniper: ['TARGET LOCKED!', 'RAIL SHOT FIRED!', 'ZEROING IN!'],
    medic: ['NANO-REPAIR ACTIVE!', 'PATCHING SQUAD!', 'VITALS STABLE!'],
    heavy: ['EMP SHOCKWAVE!', 'SIEGE MODE!', 'IMPACT IMMINENT!']
  };

  function getCallout(botId, rng = Math.random) {
    const list = LINES[botId] || LINES.commander;
    return list[Math.floor(rng() * list.length) % list.length];
  }

  return { LINES, getCallout };
})();
