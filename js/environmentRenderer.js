window.RobotSquad = window.RobotSquad || {};

/**
 * Battlefield Environment & Tactical Structure Renderer
 */
window.RobotSquad.EnvironmentRenderer = (() => {
  function drawCyberFloor(ctx, worldW, worldH, theme = {}) {
    const bg = theme.bg || '#071124';
    const gridCol = theme.grid || 'rgba(0, 240, 255, 0.09)';
    const wallGlow = theme.wallGlow || '#00f0ff';

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, worldW, worldH);

    // Subtle cyber grid
    const step = 64;
    ctx.strokeStyle = gridCol;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= worldW; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, worldH);
    }
    for (let y = 0; y <= worldH; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(worldW, y);
    }
    ctx.stroke();

    // Arena boundary neon frame
    ctx.save();
    ctx.strokeStyle = wallGlow;
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, worldW - 4, worldH - 4);
    ctx.restore();
  }

  function drawCoverBlock(ctx, obs, theme = {}) {
    const wall = theme.wall || '#13294b';
    const wallGlow = theme.wallGlow || '#00f0ff';
    ctx.save();
    ctx.fillStyle = wall;
    ctx.strokeStyle = wallGlow;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(obs.x, obs.y, obs.w, obs.h, 5);
    ctx.fill();
    ctx.stroke();

    // Inner beveled plate
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1;
    if (obs.w > 16 && obs.h > 16) {
      ctx.strokeRect(obs.x + 5, obs.y + 5, obs.w - 10, obs.h - 10);
    }
    ctx.restore();
  }

  function drawEnergyCore(ctx, core, t = 0) {
    if (!core) return;
    const ratio = Math.max(0, Math.min(1, core.hp / Math.max(1, core.maxHp)));
    const col = ratio > 0.5 ? '#00f0ff' : ratio > 0.25 ? '#f59e0b' : '#ff2a55';
    const r = core.radius || 36;

    ctx.save();
    ctx.translate(core.x, core.y);

    // Outer containment rings
    ctx.save();
    ctx.rotate(t * 0.9);
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.4;
    ctx.setLineDash([14, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, r + 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.rotate(-t * 1.4);
    ctx.strokeStyle = '#ffffff';
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([8, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, r + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Pulsing plasma sphere
    ctx.fillStyle = col;
    ctx.shadowColor = col;
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.arc(0, 0, r * (0.72 + Math.sin(t * 4) * 0.06), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawRepairStation(ctx, station, t = 0) {
    if (!station) return;
    ctx.save();
    ctx.translate(station.x, station.y);
    ctx.strokeStyle = '#10b981';
    ctx.fillStyle = 'rgba(16, 185, 129, 0.12)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, station.radius || 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.rotate(t * 0.6);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(-10, -3, 20, 6);
    ctx.fillRect(-3, -10, 6, 20);
    ctx.restore();
  }

  return {
    drawCyberFloor,
    drawCoverBlock,
    drawEnergyCore,
    drawRepairStation
  };
})();
