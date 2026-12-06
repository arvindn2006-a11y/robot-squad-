// Procedural Web Audio API sound effects (zero external assets required)
window.RobotSquad = window.RobotSquad || {};

window.RobotSquad.Audio = (() => {
  let ctx = null;
  let muted = false;

  function ensureCtx() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freq, endFreq, duration, type = 'square', gainVal = 0.08) {
    if (muted) return;
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  return {
    isMuted: () => muted,
    toggleMute: () => {
      muted = !muted;
      return muted;
    },
    laser: () => playTone(740, 220, 0.09, 'sawtooth', 0.06),
    railgun: () => playTone(1200, 140, 0.22, 'sawtooth', 0.09),
    cannon: () => playTone(210, 55, 0.18, 'triangle', 0.11),
    shotgun: () => playTone(360, 90, 0.12, 'square', 0.08),
    heal: () => playTone(520, 880, 0.16, 'sine', 0.07),
    shield: () => playTone(320, 620, 0.22, 'triangle', 0.08),
    explosion: () => playTone(150, 32, 0.28, 'sawtooth', 0.12),
    pickup: () => playTone(660, 1120, 0.1, 'sine', 0.07),
    switchBot: () => playTone(440, 680, 0.08, 'triangle', 0.06),
    hit: () => playTone(190, 80, 0.06, 'square', 0.05),
    bossAlert: () => {
      playTone(280, 220, 0.18, 'sawtooth', 0.09);
      setTimeout(() => playTone(280, 220, 0.18, 'sawtooth', 0.09), 210);
    },
    victory: () => {
      playTone(523, 523, 0.12, 'triangle', 0.08);
      setTimeout(() => playTone(659, 659, 0.12, 'triangle', 0.08), 120);
      setTimeout(() => playTone(784, 1046, 0.26, 'triangle', 0.09), 240);
    },
    hackSuccess: () => {
      playTone(620, 920, 0.09, 'sine', 0.08);
      setTimeout(() => playTone(920, 1280, 0.14, 'sine', 0.08), 90);
    },
    alarm: () => {
      playTone(540, 320, 0.14, 'sawtooth', 0.07);
      setTimeout(() => playTone(540, 320, 0.14, 'sawtooth', 0.07), 160);
    },
    defeat: () => {
      playTone(340, 220, 0.2, 'sawtooth', 0.08);
      setTimeout(() => playTone(220, 110, 0.35, 'sawtooth', 0.09), 200);
    },
    click: () => playTone(580, 740, 0.04, 'sine', 0.05)
  };
})();
