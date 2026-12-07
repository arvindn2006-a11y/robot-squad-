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

  return {
    drawCyberFloor,
    drawCoverBlock
  };
})();
