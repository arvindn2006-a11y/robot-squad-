window.RobotSquad = window.RobotSquad || {};

/**
 * Floating Combat Text & Critical Damage Popups
 */
window.RobotSquad.DamageNumbers = (() => {
  const MAX_ITEMS = 120;
  let items = [];

  function clear() {
    items = [];
  }

  function spawn(x, y, text, opts = {}) {
    if (items.length >= MAX_ITEMS) items.shift();
    items.push({
      x,
      y,
      vx: opts.vx ?? (Math.random() - 0.5) * 28,
      vy: opts.vy ?? (opts.crit ? -68 : -44),
      text: String(text),
      color: opts.color || (opts.crit ? '#ffd166' : '#ffffff'),
      crit: !!opts.crit,
      life: opts.life || 0.78,
      maxLife: opts.life || 0.78
    });
  }

  function update(dt) {
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i];
      it.x += it.vx * dt;
      it.y += it.vy * dt;
      it.vy += 45 * dt;
      it.life -= dt;
      if (it.life <= 0) items.splice(i, 1);
    }
  }

  function render(ctx) {
    if (!ctx) return;
    ctx.save();
    ctx.textAlign = 'center';
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const alpha = Math.max(0, it.life / it.maxLife);
      ctx.globalAlpha = alpha;
      ctx.font = it.crit ? '900 15px Orbitron, sans-serif' : '700 12px Rajdhani, sans-serif';
      ctx.fillStyle = it.color;
      ctx.fillText(it.text, it.x, it.y);
    }
    ctx.restore();
  }

  function count() {
    return items.length;
  }

  return {
    clear,
    spawn,
    update,
    render,
    count
  };
})();
