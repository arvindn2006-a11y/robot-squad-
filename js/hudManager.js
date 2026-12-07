window.RobotSquad = window.RobotSquad || {};

/**
 * Tactical HUD & Minimap Manager
 * Renders live battlefield minimap and updates formation/combo telemetry.
 */
window.RobotSquad.HudManager = (() => {
  function worldToMap(wx, wy, worldW, worldH, mapW, mapH) {
    return {
      x: (wx / Math.max(1, worldW)) * mapW,
      y: (wy / Math.max(1, worldH)) * mapH
    };
  }

  function renderMinimap(ctx, opts) {
    if (!ctx || !opts) return;
    const { worldW, worldH, obstacles, squad, activeIdx, enemies, core, escapeZone } = opts;
    const mw = ctx.canvas.width;
    const mh = ctx.canvas.height;

    ctx.clearRect(0, 0, mw, mh);
    ctx.fillStyle = 'rgba(6, 12, 26, 0.88)';
    ctx.fillRect(0, 0, mw, mh);

    // Obstacles
    ctx.fillStyle = 'rgba(100, 116, 139, 0.55)';
    (obstacles || []).forEach((o) => {
      const p = worldToMap(o.x, o.y, worldW, worldH, mw, mh);
      const pw = (o.w / Math.max(1, worldW)) * mw;
      const ph = (o.h / Math.max(1, worldH)) * mh;
      ctx.fillRect(p.x, p.y, Math.max(2, pw), Math.max(2, ph));
    });

    // Core
    if (core && core.hp > 0) {
      const cp = worldToMap(core.x, core.y, worldW, worldH, mw, mh);
      ctx.fillStyle = '#00f0ff';
      ctx.beginPath();
      ctx.arc(cp.x, cp.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Escape zone
    if (escapeZone) {
      const ep = worldToMap(escapeZone.x, escapeZone.y, worldW, worldH, mw, mh);
      ctx.strokeStyle = '#00ff9d';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(ep.x, ep.y, 5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Enemies
    (enemies || []).forEach((e) => {
      if (!e || e.hp <= 0 || e.stealthed) return;
      const ep = worldToMap(e.x, e.y, worldW, worldH, mw, mh);
      ctx.fillStyle = e.isBoss ? '#ffd166' : '#ff2a55';
      ctx.beginPath();
      ctx.arc(ep.x, ep.y, e.isBoss ? 3.8 : 2, 0, Math.PI * 2);
      ctx.fill();
    });

    // Squad
    (squad || []).forEach((u, idx) => {
      if (!u || u.dead) return;
      const sp = worldToMap(u.x, u.y, worldW, worldH, mw, mh);
      ctx.fillStyle = idx === activeIdx ? '#00f0ff' : '#00ff9d';
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, idx === activeIdx ? 3.2 : 2.2, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function updateTelemetry(formationMode, combo, squad) {
    const pill = document.getElementById('hud-tactical-pill');
    if (!pill) return;
    const formStr = String(formationMode || 'circle').toUpperCase();
    const comboStr = combo > 1 ? ` • x${combo}` : '';
    const syn = (squad && window.RobotSquad.SquadSynergy)
      ? window.RobotSquad.SquadSynergy.evaluateSynergy(squad)
      : null;
    const synStr = syn && syn.fullTrio ? ' • TRIO' : '';
    pill.textContent = `FORM: ${formStr}${comboStr}${synStr}`;
  }

  return {
    worldToMap,
    renderMinimap,
    updateTelemetry
  };
})();
