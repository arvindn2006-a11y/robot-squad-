window.RobotSquad = window.RobotSquad || {};

/**
 * Interactive Tactical Onboarding & Level 1–4 Mission Briefings
 */
window.RobotSquad.Tutorial = (() => {
  const BRIEFINGS = {
    1: {
      code: 'OP-01 // TRAINING GROUNDS',
      objective: 'Eliminate rogue training drones & master squad commands',
      tip: 'Use WASD/Joystick to move, Click/Fire to shoot, E/SPEC for abilities, Tab/SWAP to switch units.'
    },
    2: {
      code: 'OP-02 // ENEMY ASSAULT',
      objective: 'Survive 4 escalating waves & destroy the Command Unit',
      tip: 'Use cover blocks to evade moving laser beams and press F/FORM to switch formations.'
    },
    3: {
      code: 'OP-03 // ROBOT RESCUE',
      objective: 'Hack terminals, free 5 captured bots & reach extraction',
      tip: 'Stay near terminals to complete hacks and sprint to the green extraction zone during countdown.'
    },
    4: {
      code: 'OP-04 // CORE DEFENSE',
      objective: 'Protect the central Energy Core & defeat Commander Bot',
      tip: 'Press G/GUARD to anchor squadmates around the Energy Core and deploy Defense Unit shields.'
    }
  };

  let progress = { moved: false, fired: false, special: false, switched: false };

  function reset() {
    progress = { moved: false, fired: false, special: false, switched: false };
  }

  function mark(action) {
    if (action in progress) progress[action] = true;
  }

  function getNextPrompt(levelId) {
    if (levelId !== 1) return null;
    if (!progress.moved) return 'TACTICAL TIP: Move with WASD / Arrow Keys (or Left Joystick on Touch)';
    if (!progress.fired) return 'TACTICAL TIP: Aim & Fire with Left Click / Space (or FIRE button)';
    if (!progress.special) return 'TACTICAL TIP: Activate Special Ability with E / Right Click (or SPEC)';
    if (!progress.switched) return 'TACTICAL TIP: Switch between Assault, Defense & Specialist with 1-3 / Tab';
    return null;
  }

  function getBriefing(levelId) {
    return BRIEFINGS[levelId] || null;
  }

  return {
    reset,
    mark,
    getNextPrompt,
    getBriefing
  };
})();
