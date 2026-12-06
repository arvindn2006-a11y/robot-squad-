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
    } else if (cfg.id === 5) {
      // Underground Military Base: 4 areas -> Entrance, Generators, Elite Squad, Mega Destroyer Arena
      chosen = [
        // Area 1 & 2 divider
        { x: 510, y: 120, w: 42, h: 330 },
        { x: 510, y: 950, w: 42, h: 330 },
        // Area 2 generator cover
        { x: 760, y: 380, w: 70, h: 80 },
        { x: 760, y: 920, w: 70, h: 80 },
        // Area 2 & 3 divider
        { x: 1070, y: 120, w: 42, h: 310 },
        { x: 1070, y: 970, w: 42, h: 310 },
        // Area 3 & 4 Boss Arena gate
        { x: 1590, y: 120, w: 44, h: 340 },
        { x: 1590, y: 940, w: 44, h: 340 },
        // Boss Arena tactical cover pillars
        { x: 1840, y: 360, w: 72, h: 72 },
        { x: 1840, y: 960, w: 72, h: 72 },
        { x: 2120, y: 360, w: 72, h: 72 },
        { x: 2120, y: 960, w: 72, h: 72 }
      ];
    } else if (cfg.id === 6) {
      // Underground Factory 5-area layout
      chosen = [
        // Area 1 & 2 divider
        { x: 470, y: 120, w: 40, h: 330 },
        { x: 470, y: 950, w: 40, h: 330 },
        // Area 2 & 3 divider
        { x: 1010, y: 120, w: 40, h: 310 },
        { x: 1010, y: 970, w: 40, h: 310 },
        // Area 3 Power Control cover
        { x: 1200, y: 390, w: 70, h: 80 },
        { x: 1200, y: 920, w: 70, h: 80 },
        // Area 3 & 4 divider
        { x: 1440, y: 120, w: 40, h: 320 },
        { x: 1440, y: 960, w: 40, h: 320 },
        // Area 4 & 5 Boss Arena divider
        { x: 1910, y: 120, w: 42, h: 340 },
        { x: 1910, y: 940, w: 42, h: 340 },
        // Area 5 Boss Arena pillars
        { x: 2130, y: 380, w: 68, h: 68 },
        { x: 2130, y: 950, w: 68, h: 68 }
      ];
    } else if (cfg.id === 7) {
      // Abandoned Futuristic City: ruined buildings & broken vehicles
      chosen = [
        { x: w * 0.22, y: h * 0.22, w: 130, h: 80 },
        { x: w * 0.72, y: h * 0.22, w: 130, h: 80 },
        { x: w * 0.22, y: h * 0.72, w: 130, h: 80 },
        { x: w * 0.72, y: h * 0.72, w: 130, h: 80 },
        // Broken street vehicles / barricades near center
        { x: w * 0.45, y: h * 0.34, w: 95, h: 42 },
        { x: w * 0.48, y: h * 0.62, w: 95, h: 42 }
      ];
    } else if (cfg.id === 8) {
      // Enemy Headquarters: 6 areas with North & South infiltration routes
      chosen = [
        // Exterior perimeter walls (North, Mid, South gaps)
        { x: 430, y: 120, w: 40, h: 240 },
        { x: 430, y: 560, w: 40, h: 320 },
        { x: 430, y: 1090, w: 40, h: 240 },
        // Security Checkpoint cover
        { x: 680, y: 400, w: 68, h: 80 },
        { x: 680, y: 970, w: 68, h: 80 },
        // Weapons Storage divider
        { x: 910, y: 120, w: 40, h: 300 },
        { x: 910, y: 1030, w: 40, h: 300 },
        // Command Centre blast walls
        { x: 1410, y: 120, w: 42, h: 320 },
        { x: 1410, y: 1010, w: 42, h: 320 },
        // Cyber Mech Arena divider & pillars
        { x: 1870, y: 120, w: 42, h: 340 },
        { x: 1870, y: 990, w: 42, h: 340 },
        { x: 2090, y: 410, w: 70, h: 70 },
        { x: 2090, y: 970, w: 70, h: 70 }
      ];
    } else if (cfg.id === 9) {
      // Elite Robot Invasion Warzone: burned buildings & wrecked vehicles
      chosen = [
        { x: 460, y: 260, w: 120, h: 75 },
        { x: 460, y: 1140, w: 120, h: 75 },
        { x: 960, y: 420, w: 95, h: 65 },
        { x: 960, y: 1000, w: 95, h: 65 },
        { x: 1460, y: 300, w: 110, h: 80 },
        { x: 1460, y: 1100, w: 110, h: 80 },
        { x: 2020, y: 380, w: 90, h: 90 },
        { x: 2020, y: 1030, w: 90, h: 90 },
        { x: 2360, y: 420, w: 80, h: 80 },
        { x: 2360, y: 1000, w: 80, h: 80 }
      ];
    } else if (cfg.id === 10) {
      // Omega Fortress: 7-area Final War layout
      chosen = [
        // Area 1 & 2 divider
        { x: 460, y: 120, w: 42, h: 340 },
        { x: 460, y: 1090, w: 42, h: 340 },
        // Area 2 & 3 divider
        { x: 980, y: 120, w: 42, h: 320 },
        { x: 980, y: 1110, w: 42, h: 320 },
        // Area 3 & 4 divider
        { x: 1460, y: 120, w: 42, h: 330 },
        { x: 1460, y: 1100, w: 42, h: 330 },
        // Area 4 & 5 divider
        { x: 1840, y: 120, w: 42, h: 340 },
        { x: 1840, y: 1090, w: 42, h: 340 },
        // Area 5 & 6 Boss Arena gate
        { x: 2180, y: 120, w: 44, h: 360 },
        { x: 2180, y: 1070, w: 44, h: 360 },
        // Final Boss Arena cover pillars
        { x: 2380, y: 400, w: 74, h: 74 },
        { x: 2380, y: 1070, w: 74, h: 74 },
        { x: 2660, y: 400, w: 74, h: 74 },
        { x: 2660, y: 1070, w: 74, h: 74 }
      ];
    } else if (cfg.type === 'defend') {
      chosen = layouts[2];
    } else if (cfg.id > 10) {
      // Varied tactical layouts across Levels 11-50
      const v = cfg.id % 4;
      if (v === 0) {
        chosen = [
          { x: w * 0.28, y: h * 0.26, w: 100, h: 60 },
          { x: w * 0.68, y: h * 0.26, w: 100, h: 60 },
          { x: w * 0.28, y: h * 0.70, w: 100, h: 60 },
          { x: w * 0.68, y: h * 0.70, w: 100, h: 60 },
          { x: w * 0.48, y: h * 0.46, w: 80, h: 80 }
        ];
      } else if (v === 1) {
        chosen = [
          { x: w * 0.34, y: h * 0.20, w: 50, h: 160 },
          { x: w * 0.64, y: h * 0.20, w: 50, h: 160 },
          { x: w * 0.34, y: h * 0.64, w: 50, h: 160 },
          { x: w * 0.64, y: h * 0.64, w: 50, h: 160 }
        ];
      } else if (v === 2) {
        chosen = [
          { x: w * 0.24, y: h * 0.45, w: 85, h: 85 },
          { x: w * 0.72, y: h * 0.45, w: 85, h: 85 },
          { x: w * 0.48, y: h * 0.22, w: 120, h: 48 },
          { x: w * 0.48, y: h * 0.72, w: 120, h: 48 }
        ];
      } else {
        chosen = layouts[1];
      }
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
