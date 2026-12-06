window.RobotSquad = window.RobotSquad || {};

window.RobotSquad.LevelBuilder = (() => {
  function generateObstacles(cfg) {
    const w = cfg.width;
    const h = cfg.height;
    const obs = [];
    const pad = 210;

    // Symmetrical tactical cover blocks tailored per level ID
    const layouts = [
      // Level 1: simple training pillars
      [
        { x: w * 0.32, y: h * 0.35, w: 90, h: 45 },
        { x: w * 0.65, y: h * 0.35, w: 90, h: 45 },
        { x: w * 0.32, y: h * 0.65, w: 90, h: 45 },
        { x: w * 0.65, y: h * 0.65, w: 90, h: 45 }
      ],
      // Level 2 & 9: perimeter bunkers
      [
        { x: w * 0.25, y: h * 0.25, w: 120, h: 40 },
        { x: w * 0.7, y: h * 0.25, w: 120, h: 40 },
        { x: w * 0.25, y: h * 0.72, w: 120, h: 40 },
        { x: w * 0.7, y: h * 0.72, w: 120, h: 40 },
        { x: w * 0.48, y: h * 0.22, w: 60, h: 90 },
        { x: w * 0.48, y: h * 0.7, w: 60, h: 90 }
      ],
      // Level 4: Core Nexus defense barriers
      [
        { x: w * 0.5 - 150, y: h * 0.5 - 140, w: 80, h: 28 },
        { x: w * 0.5 + 70, y: h * 0.5 - 140, w: 80, h: 28 },
        { x: w * 0.5 - 150, y: h * 0.5 + 115, w: 80, h: 28 },
        { x: w * 0.5 + 70, y: h * 0.5 + 115, w: 80, h: 28 }
      ]
    ];

    let chosen;
    if (cfg.id === 1) {
      chosen = layouts[0];
    } else if (cfg.id === 2) {
      // Industrial battlefield with 3 distinct combat zones & cover
      chosen = [
        // Zone 1 (Western Staging) cover
        { x: w * 0.22, y: h * 0.25, w: 80, h: 45 },
        { x: w * 0.22, y: h * 0.72, w: 80, h: 45 },
        // Zone 2 (Central Industrial Corridor) bunkers
        { x: w * 0.48, y: h * 0.20, w: 70, h: 110 },
        { x: w * 0.48, y: h * 0.70, w: 70, h: 110 },
        // Zone 3 (Eastern Mini-Boss Arena) pillars
        { x: w * 0.74, y: h * 0.28, w: 65, h: 65 },
        { x: w * 0.74, y: h * 0.68, w: 65, h: 65 }
      ];
    } else if (cfg.id === 3) {
      // Abandoned Factory 5-area layout: Entrance -> Checkpoint -> Chambers -> Arena -> Escape
      chosen = [
        // Area 1 & 2 divider walls (with central & side corridors)
        { x: 430, y: 120, w: 40, h: 320 },
        { x: 430, y: 900, w: 40, h: 320 },
        // Area 2 checkpoint cover
        { x: 650, y: 360, w: 70, h: 90 },
        { x: 650, y: 880, w: 70, h: 90 },
        // Area 2 & 3 divider walls
        { x: 890, y: 120, w: 40, h: 280 },
        { x: 890, y: 940, w: 40, h: 280 },
        // Area 3 & 4 divider walls
        { x: 1470, y: 120, w: 40, h: 290 },
        { x: 1470, y: 940, w: 40, h: 290 },
        // Area 4 Elite Defender arena pillars
        { x: 1680, y: 340, w: 65, h: 65 },
        { x: 1680, y: 940, w: 65, h: 65 }
      ];
    } else if (cfg.type === 'defend') {
      chosen = layouts[2];
    } else {
      chosen = layouts[1];
    }

    chosen.forEach((b) => {
      obs.push({
        x: Math.max(pad, Math.min(w - pad - b.w, b.x)),
        y: Math.max(pad, Math.min(h - pad - b.h, b.y)),
        w: b.w,
        h: b.h
      });
    });

    // Add extra cover for larger maps
    if (cfg.id >= 5 && cfg.type !== 'defend') {
      obs.push({ x: w * 0.18, y: h * 0.46, w: 45, h: 110 });
      obs.push({ x: w * 0.79, y: h * 0.46, w: 45, h: 110 });
    }
    return obs;
  }

  function expandWaveList(waveObj) {
    const list = [];
    const map = {
      drones: 'drone',
      scouts: 'scout',
      troopers: 'trooper',
      sniperDrone: 'sniperDrone',
      bomber: 'bomber',
      heavyMech: 'heavyMech',
      turret: 'turret'
    };
    Object.keys(waveObj).forEach((k) => {
      const type = map[k] || k;
      const count = waveObj[k] || 0;
      for (let i = 0; i < count; i++) list.push(type);
    });
    return list;
  }

  function randomEdgePos(w, h, margin = 70) {
    const side = Math.floor(Math.random() * 4);
    if (side === 0) return { x: margin + Math.random() * (w - margin * 2), y: margin };
    if (side === 1) return { x: w - margin, y: margin + Math.random() * (h - margin * 2) };
    if (side === 2) return { x: margin + Math.random() * (w - margin * 2), y: h - margin };
    return { x: margin, y: margin + Math.random() * (h - margin * 2) };
  }

  return {
    generateObstacles,
    expandWaveList,
    randomEdgePos
  };
})();
