// Procedural Web Audio API sound effects, music, and ambience (zero external assets required)
window.RobotSquad = window.RobotSquad || {};

window.RobotSquad.Audio = (() => {
  const STORAGE_KEY = 'robot_squad_audio_v1';
  let ctx = null;
  let musicTimer = null;
  let ambienceOsc = null;
  let ambienceGain = null;
  let currentTrack = null;
  let stepIdx = 0;

  let settings = loadSettings();

  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        return Object.assign({ muted: false, master: 0.85, music: 0.45, sfx: 0.8, ambience: 0.35 }, JSON.parse(raw));
      }
    } catch { /* ignore */ }
    return { muted: false, master: 0.85, music: 0.45, sfx: 0.8, ambience: 0.35 };
  }

  function saveSettings() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch { /* ignore */ }
  }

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

  function getChannelGain(channel) {
    if (settings.muted) return 0;
    return Math.max(0, Math.min(1, settings.master * (settings[channel] ?? 1)));
  }

  function playTone(freq, endFreq, duration, type = 'square', gainVal = 0.08, channel = 'sfx') {
    const chGain = getChannelGain(channel);
    if (chGain <= 0.001) return;
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    gain.gain.setValueAtTime(Math.max(0.0001, gainVal * chGain), now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  const TRACKS = {
    menu: [110, 130.81, 146.83, 164.81, 110, 164.81, 146.83, 130.81],
    combat: [98, 98, 130.81, 146.83, 116.54, 98, 146.83, 174.61],
    boss: [82.41, 87.31, 98, 82.41, 110, 123.47, 110, 98]
  };

  function startMusic(trackName = 'menu') {
    if (currentTrack === trackName && musicTimer) return;
    currentTrack = trackName;
    if (musicTimer) clearInterval(musicTimer);
    stepIdx = 0;
    const tempoMs = trackName === 'boss' ? 210 : trackName === 'combat' ? 250 : 380;
    musicTimer = setInterval(() => {
      const g = getChannelGain('music');
      if (g <= 0.001) return;
      const notes = TRACKS[currentTrack] || TRACKS.menu;
      const note = notes[stepIdx % notes.length];
      stepIdx++;
      playTone(note, note * 0.99, tempoMs * 0.00085, 'sawtooth', 0.032, 'music');
      if (stepIdx % 2 === 0) {
        playTone(note * 2, note * 2, tempoMs * 0.0005, 'triangle', 0.018, 'music');
      }
    }, tempoMs);
  }

  function stopMusic() {
    currentTrack = null;
    if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  function startAmbience() {
    const c = ensureCtx();
    if (!c || ambienceOsc) return;
    ambienceOsc = c.createOscillator();
    ambienceGain = c.createGain();
    ambienceOsc.type = 'sine';
    ambienceOsc.frequency.value = 54;
    ambienceGain.gain.value = 0.025 * getChannelGain('ambience');
    ambienceOsc.connect(ambienceGain);
    ambienceGain.connect(c.destination);
    ambienceOsc.start();
  }

  function stopAmbience() {
    if (ambienceOsc) {
      try { ambienceOsc.stop(); } catch { /* ignore */ }
      ambienceOsc.disconnect();
      ambienceOsc = null;
      ambienceGain = null;
    }
  }

  function syncAmbienceGain() {
    if (ambienceGain && ctx) {
      ambienceGain.gain.setTargetAtTime(0.025 * getChannelGain('ambience'), ctx.currentTime, 0.08);
    }
  }

  return {
    isMuted: () => settings.muted,
    getSettings: () => ({ ...settings }),
    setVolume: (channel, val) => {
      if (channel in settings && typeof val === 'number') {
        settings[channel] = Math.max(0, Math.min(1, val));
        saveSettings();
        syncAmbienceGain();
      }
    },
    toggleMute: () => {
      settings.muted = !settings.muted;
      saveSettings();
      syncAmbienceGain();
      return settings.muted;
    },
    startMusic,
    stopMusic,
    startAmbience,
    stopAmbience,
    step: () => playTone(120, 75, 0.04, 'triangle', 0.025, 'sfx'),
    hover: () => playTone(480, 560, 0.025, 'sine', 0.025, 'sfx'),
    dash: () => playTone(380, 920, 0.12, 'sawtooth', 0.06, 'sfx'),
    ult: () => {
      playTone(220, 880, 0.25, 'sawtooth', 0.09, 'sfx');
      setTimeout(() => playTone(440, 1320, 0.22, 'triangle', 0.08, 'sfx'), 110);
    },
    turretFire: () => playTone(620, 260, 0.07, 'square', 0.045, 'sfx'),
    shieldBlock: () => playTone(880, 440, 0.1, 'triangle', 0.06, 'sfx'),
    critHit: () => playTone(980, 1480, 0.09, 'sine', 0.075, 'sfx'),
    levelStart: () => {
      playTone(330, 440, 0.14, 'triangle', 0.07, 'sfx');
      setTimeout(() => playTone(440, 660, 0.22, 'triangle', 0.08, 'sfx'), 140);
    },
    waveClear: () => {
      playTone(440, 554, 0.12, 'sine', 0.07, 'sfx');
      setTimeout(() => playTone(554, 659, 0.16, 'sine', 0.07, 'sfx'), 120);
    },
    objectiveComplete: () => {
      playTone(523, 659, 0.12, 'triangle', 0.08, 'sfx');
      setTimeout(() => playTone(659, 1046, 0.2, 'triangle', 0.08, 'sfx'), 120);
    },
    laser: () => playTone(740, 220, 0.09, 'sawtooth', 0.06, 'sfx'),
    railgun: () => playTone(1200, 140, 0.22, 'sawtooth', 0.09, 'sfx'),
    cannon: () => playTone(210, 55, 0.18, 'triangle', 0.11, 'sfx'),
    shotgun: () => playTone(360, 90, 0.12, 'square', 0.08, 'sfx'),
    heal: () => playTone(520, 880, 0.16, 'sine', 0.07, 'sfx'),
    shield: () => playTone(320, 620, 0.22, 'triangle', 0.08, 'sfx'),
    explosion: () => playTone(150, 32, 0.28, 'sawtooth', 0.12, 'sfx'),
    pickup: () => playTone(660, 1120, 0.1, 'sine', 0.07, 'sfx'),
    switchBot: () => playTone(440, 680, 0.08, 'triangle', 0.06, 'sfx'),
    hit: () => playTone(190, 80, 0.06, 'square', 0.05, 'sfx'),
    bossAlert: () => {
      playTone(280, 220, 0.18, 'sawtooth', 0.09, 'sfx');
      setTimeout(() => playTone(280, 220, 0.18, 'sawtooth', 0.09, 'sfx'), 210);
    },
    victory: () => {
      playTone(523, 523, 0.12, 'triangle', 0.08, 'sfx');
      setTimeout(() => playTone(659, 659, 0.12, 'triangle', 0.08, 'sfx'), 120);
      setTimeout(() => playTone(784, 1046, 0.26, 'triangle', 0.09, 'sfx'), 240);
    },
    hackSuccess: () => {
      playTone(620, 920, 0.09, 'sine', 0.08, 'sfx');
      setTimeout(() => playTone(920, 1280, 0.14, 'sine', 0.08, 'sfx'), 90);
    },
    alarm: () => {
      playTone(540, 320, 0.14, 'sawtooth', 0.07, 'sfx');
      setTimeout(() => playTone(540, 320, 0.14, 'sawtooth', 0.07, 'sfx'), 160);
    },
    defeat: () => {
      playTone(340, 220, 0.2, 'sawtooth', 0.08, 'sfx');
      setTimeout(() => playTone(220, 110, 0.35, 'sawtooth', 0.09, 'sfx'), 200);
    },
    click: () => playTone(580, 740, 0.04, 'sine', 0.05, 'sfx')
  };
})();
