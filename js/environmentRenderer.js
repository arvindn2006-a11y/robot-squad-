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

  function drawTerminal(ctx, term, t = 0) {
    if (!term) return;
    const hacked = !!term.hacked;
    const col = hacked ? '#00ff9d' : '#00f0ff';
    ctx.save();
    ctx.translate(term.x, term.y);
    ctx.fillStyle = '#0c182e';
    ctx.strokeStyle = col;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-16, -16, 32, 32, 5);
    ctx.fill();
    ctx.stroke();

    // Progress arc when hacking
    if (!hacked && term.progress > 0) {
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, term.progress));
      ctx.stroke();
    } else if (!hacked) {
      ctx.globalAlpha = 0.5 + 0.3 * Math.sin(t * 4);
      ctx.fillStyle = col;
      ctx.fillRect(-8, -3, 16, 6);
    }
    ctx.restore();
  }

  function drawPrisonCage(ctx, cage, t = 0) {
    if (!cage) return;
    const rescued = !!cage.rescued;
    const col = rescued ? '#00ff9d' : '#f59e0b';
    ctx.save();
    ctx.translate(cage.x, cage.y);
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.2;
    ctx.strokeRect(-22, -22, 44, 44);
    if (!rescued) {
      ctx.globalAlpha = 0.55 + 0.25 * Math.sin(t * 6);
      for (let x = -12; x <= 12; x += 8) {
        ctx.beginPath();
        ctx.moveTo(x, -20);
        ctx.lineTo(x, 20);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  return {
    drawCyberFloor,
    drawCoverBlock,
    drawEnergyCore,
    drawRepairStation,
    drawTerminal,
    drawPrisonCage
  };
})();
