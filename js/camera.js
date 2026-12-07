window.RobotSquad = window.RobotSquad || {};

/**
 * Tactical Camera Controller
 * Smooth exponential follow, trauma-based screen shake, zoom, and world clamping.
 */
window.RobotSquad.Camera = (() => {
  function createCamera(viewW = 1280, viewH = 720) {
    return {
      x: 0,
      y: 0,
      viewW,
      viewH,
      zoom: 1,
      targetZoom: 1,
      trauma: 0,
      shakeX: 0,
      shakeY: 0,
      panLockTimer: 0,
      focusX: 0,
      focusY: 0
    };
  }

  function addTrauma(cam, amount) {
    if (!cam) return;
    cam.trauma = Math.min(1, (cam.trauma || 0) + Math.max(0, amount));
  }

  function setFocus(cam, x, y, durationSec = 1.2, zoom = 1.08) {
    if (!cam) return;
    cam.focusX = x;
    cam.focusY = y;
    cam.panLockTimer = durationSec;
    cam.targetZoom = zoom;
  }

  function update(cam, target, worldW, worldH, dt, rng = Math.random) {
    if (!cam) return;
    const tx = (cam.panLockTimer > 0) ? cam.focusX : (target ? target.x : worldW / 2);
    const ty = (cam.panLockTimer > 0) ? cam.focusY : (target ? target.y : worldH / 2);

    if (cam.panLockTimer > 0) {
      cam.panLockTimer = Math.max(0, cam.panLockTimer - dt);
      if (cam.panLockTimer === 0) cam.targetZoom = 1;
    }

    cam.zoom += (cam.targetZoom - cam.zoom) * Math.min(1, dt * 5);

    const desiredX = tx - cam.viewW / 2;
    const desiredY = ty - cam.viewH / 2;
    const lerp = Math.min(1, dt * 8.5);
    cam.x += (desiredX - cam.x) * lerp;
    cam.y += (desiredY - cam.y) * lerp;

    const maxX = Math.max(0, worldW - cam.viewW);
    const maxY = Math.max(0, worldH - cam.viewH);
    cam.x = Math.max(0, Math.min(maxX, cam.x));
    cam.y = Math.max(0, Math.min(maxY, cam.y));

    if (cam.trauma > 0) {
      const shake = cam.trauma * cam.trauma * 18;
      cam.shakeX = (rng() * 2 - 1) * shake;
      cam.shakeY = (rng() * 2 - 1) * shake;
      cam.trauma = Math.max(0, cam.trauma - dt * 1.9);
    } else {
      cam.shakeX = 0;
      cam.shakeY = 0;
    }
  }

  return {
    createCamera,
    addTrauma,
    setFocus,
    update
  };
})();
