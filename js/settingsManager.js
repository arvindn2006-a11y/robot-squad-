window.RobotSquad = window.RobotSquad || {};

/**
 * Persistent Gameplay & Graphics Settings Manager
 */
window.RobotSquad.SettingsManager = (() => {
  const KEY = 'robot_squad_settings_v1';
  const DEFAULTS = {
    screenShake: true,
    damageNumbers: true,
    showMinimap: true,
    highParticles: true,
    touchAutoAim: true
  };

  let state = load();

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return Object.assign({}, DEFAULTS, JSON.parse(raw));
    } catch { /* ignore */ }
    return Object.assign({}, DEFAULTS);
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch { /* ignore */ }
  }

  function get(key) {
    return key ? state[key] : Object.assign({}, state);
  }

  function set(key, val) {
    if (key in DEFAULTS) {
      state[key] = !!val;
      save();
    }
    return state[key];
  }

  function toggle(key) {
    if (key in DEFAULTS) {
      state[key] = !state[key];
      save();
    }
    return state[key];
  }

  function reset() {
    state = Object.assign({}, DEFAULTS);
    save();
    return get();
  }

  return { DEFAULTS, get, set, toggle, reset };
})();
