window.RobotSquad = window.RobotSquad || {};

window.RobotSquad.Engine = (() => {
  const { Audio, ROBOT_CLASSES, ENEMY_TYPES, LEVELS, SaveManager, Entities, LevelBuilder } = window.RobotSquad;

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  let state = 'menu'; // 'menu' | 'playing' | 'paused' | 'ended'
  let currentLevel = null;
  let rafId = null;
  let lastTime = 0;

  // World & Camera
  let worldW = 1600;
  let worldH = 1100;
  const cam = { x: 0, y: 0, shake: 0 };

  // Entities
  let squad = [];
  let activeIdx = 0;
  let enemies = [];
  let projectiles = [];
  let pickups = [];
  let particles = [];
  let floatTexts = [];
  let obstacles = [];
  let structures = []; // cages, spawners, hq, barriers, chambers, terminals
  let movingLasers = [];
  let cameras = [];
  let laserTraps = [];
  let escapeZone = null;
  let rescuedCount = 0;
  let escapeActive = false;
  let escapeCountdown = 0;
  let eliteSpawned = false;
  let hackingTerminal = null;
  let allyTurrets = [];
  let shockwaves = [];
  let conveyorBelts = [];
  let crushers = [];
  let powerDisabled = false;
  let guardianSpawned = false;
  let cyberMechSpawned = false;
  let formationMode = 'circle';
  let ultimateCd = 0;
  let lv9BossStage = 0;
  let combo = 1;
  let comboTimer = 0;
  let endlessScore = 0;
  let newlyUnlocked = [];
  let bossRushIdx = 0;
  let bossRushDiff = 'normal';
  let totalDamageDealt = 0;
  let bossRushTransition = 0;
  let bossRushUpgradePending = false;
  let wavePrepTimer = 0;

  const BOSS_RUSH_SEQ = [
    'factoryGuardian', 'commanderBot', 'megaDestroyerLv5',
    'eliteHunter', 'cyberMech', 'titanMech',
    'phantomCommander', 'warlordX', 'omegaPrime'
  ];
  const BOSS_RUSH_DIFFS = {
    normal: { hp: 1.0, dmg: 1.0, spd: 1.0, heal: 0.35, bonus: 300 },
    hard: { hp: 1.35, dmg: 1.25, spd: 1.1, heal: 0.25, bonus: 600 },
    nightmare: { hp: 1.65, dmg: 1.5, spd: 1.25, heal: 0.12, bonus: 1000 }
  };
  let guardCoreMode = false;
  let bossIntroShown = false;
  let core = null;

  // Level state
  let waveIndex = 0;
  let spawnQueue = [];
  let spawnTimer = 0;
  let surviveTimer = 0;
  let ambushSpawnTimer = 0;
  let elapsed = 0;
  let kills = 0;
  let runCoins = 0;
  let runMats = 0;
  let totalEnemiesTarget = 0;
  let bossRef = null;
  let bannerTimeout = null;

  // Input
  const keys = {};
  const mouse = { x: 0, y: 0, down: false, worldX: 0, worldY: 0 };
  const touch = { active: false, dx: 0, dy: 0, firing: false };

  let onLevelEndCallback = null;

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resize);
  resize();

  function showBanner(msg, duration = 2400) {
    const el = document.getElementById('hud-banner');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(bannerTimeout);
    bannerTimeout = setTimeout(() => el.classList.add('hidden'), duration);
  }

  function addParticle(x, y, color, speed = 120, life = 0.4, size = 3) {
    const a = Math.random() * Math.PI * 2;
    const s = (0.3 + Math.random() * 0.7) * speed;
    particles.push({
      x, y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      color,
      life,
      maxLife: life,
      size
    });
  }

  function explode(x, y, color = '#ff2a55', count = 16, speed = 190) {
    if (window.RobotSquad.VFX) {
      window.RobotSquad.VFX.spawnExplosion(x, y, color, Math.min(14, count), count > 30 ? 115 : 52);
    }
    for (let i = 0; i < count; i++) {
      addParticle(x, y, color, speed, 0.35 + Math.random() * 0.25, 2.5 + Math.random() * 3);
    }
  }

  function addFloatText(x, y, text, color = '#ffffff') {
    floatTexts.push({ x, y, text, color, life: 0.75, maxLife: 0.75 });
  }

  function createSquadUnit(botId, x, y) {
    const stats = SaveManager.getBotStats(botId);
    const save = SaveManager.get();
    const neonObj = (window.RobotSquad.CUSTOMIZATION.neonColors || []).find((c) => c.id === save.activeColor);
    return {
      ...stats,
      skin: save.activeSkin || 'default',
      weaponStyle: save.activeWeapon || 'std',
      neonColorHex: neonObj ? neonObj.hex : null,
      hp: stats.maxHp,
      energy: stats.maxEnergy,
      x,
      y,
      vx: 0,
      vy: 0,
      angle: 0,
      fireCd: 0,
      specialCd: 0,
      shieldTimer: 0,
      boostTimer: 0,
      hitFlash: 0,
      ammo: 50,
      maxAmmo: 50,
      reviveProgress: 0,
      isEnemy: false,
      dead: false
    };
  }

  function spawnEnemy(typeId, x, y) {
    const tpl = ENEMY_TYPES[typeId];
    if (!tpl) return null;
    // Slight difficulty scaling for later levels, or progressive scaling in Endless
    const isEndless = currentLevel && currentLevel.type === 'endless';
    const isRush = currentLevel && currentLevel.type === 'bossRush';
    const save = SaveManager.get();
    const ngMult = (save.newGamePlusActive && currentLevel.id <= 50) ? 1.45 : 1;
    const rDiff = BOSS_RUSH_DIFFS[bossRushDiff] || BOSS_RUSH_DIFFS.normal;
    const rushScale = 1 + bossRushIdx * 0.05;
    const hpScale = (isRush ? (rDiff.hp * rushScale * (typeId === 'eliteHunter' ? 5.2 : 1)) : isEndless ? (1 + waveIndex * 0.08) : (1 + (currentLevel.id - 1) * 0.025)) * ngMult;
    const spdScale = isRush ? rDiff.spd : isEndless ? (1 + Math.min(0.6, waveIndex * 0.015)) : 1;
    const dmgScale = (isRush ? rDiff.dmg : isEndless ? (1 + waveIndex * 0.04) : (1 + (currentLevel.id - 1) * 0.015)) * (ngMult > 1 ? 1.25 : 1);
    const enemy = {
      ...tpl,
      radius: (isRush && typeId === 'eliteHunter') ? 28 : tpl.radius,
      maxHp: Math.round(tpl.hp * hpScale),
      hp: Math.round(tpl.hp * hpScale),
      speed: Math.round(tpl.speed * spdScale),
      damage: Math.round(tpl.damage * dmgScale),
      x,
      y,
      vx: 0,
      vy: 0,
      angle: 0,
      fireCd: 0.4 + Math.random() * 0.6,
      specialCd: 3.5,
      hitFlash: 0,
      stunTimer: 0,
      isEnemy: true,
      isBoss: isRush || tpl.ai === 'boss1' || tpl.ai === 'boss2' || tpl.ai === 'commandBoss' || tpl.ai === 'eliteDefender' || tpl.ai === 'commanderBot' || tpl.ai === 'megaDestroyerLv5' || tpl.ai === 'factoryGuardian' || tpl.ai === 'cyberMech' || tpl.ai === 'titanMech' || tpl.ai === 'phantomCommander' || tpl.ai === 'warlordX' || tpl.ai === 'omegaPrime' || tpl.ai === 'multiPhaseBoss' || tpl.ai === 'godMachine',
      armorPlates: (tpl.ai === 'megaDestroyerLv5' || tpl.ai === 'titanMech') ? 2 : 0,
      armorHp: tpl.ai === 'megaDestroyerLv5' ? 160 : 0,
      weakPointExposed: false,
      shielded: false,
      phase: 1
    };
    enemies.push(enemy);
    if (enemy.isBoss) {
      bossRef = enemy;
      cam.shake = Math.max(cam.shake, 9);
      Audio.bossAlert();
      showBanner(isRush ? `BOSS ${bossRushIdx + 1}/9: ${enemy.name}` : `WARNING: ${enemy.name} DETECTED`, 3000);
    }
    return enemy;
  }

  function startLevel(levelId, onEnd) {
    onLevelEndCallback = onEnd;
    currentLevel = LEVELS.find((l) => l.id === levelId) || LEVELS[0];
    worldW = currentLevel.width;
    worldH = currentLevel.height;

    enemies = [];
    projectiles = [];
    pickups = [];
    particles = [];
    if (window.RobotSquad.VFX) window.RobotSquad.VFX.clear();
    if (window.RobotSquad.DamageNumbers) window.RobotSquad.DamageNumbers.clear();
    if (window.RobotSquad.Telemetry) window.RobotSquad.Telemetry.reset();
    floatTexts = [];
    structures = [];
    movingLasers = [];
    cameras = [];
    laserTraps = [];
    escapeZone = null;
    rescuedCount = 0;
    escapeActive = false;
    escapeCountdown = currentLevel.escapeTime || 35;
    eliteSpawned = false;
    hackingTerminal = null;
    allyTurrets = [];
    shockwaves = [];
    conveyorBelts = [];
    crushers = [];
    powerDisabled = false;
    guardianSpawned = false;
    cyberMechSpawned = false;
    formationMode = 'circle';
    ultimateCd = 0;
    lv9BossStage = 0;
    combo = 1;
    comboTimer = 0;
    endlessScore = 0;
    newlyUnlocked = [];
    bossRushIdx = 0;
    totalDamageDealt = 0;
    bossRushTransition = 0;
    bossRushUpgradePending = false;
    wavePrepTimer = 0;
    guardCoreMode = false;
    bossIntroShown = false;
    core = null;
    bossRef = null;

    waveIndex = 0;
    spawnQueue = [];
    spawnTimer = 0;
    surviveTimer = currentLevel.surviveTime || 0;
    ambushSpawnTimer = 1.0;
    elapsed = 0;
    kills = 0;
    runCoins = 0;
    runMats = 0;
    totalEnemiesTarget = 0;

    obstacles = LevelBuilder.generateObstacles(currentLevel);

    // Spawn player squad
    const save = SaveManager.get();
    const deployedRaw = (save.deployedBots && save.deployedBots.length) ? save.deployedBots : ['commander', 'assault'];
    const fav = save.favouriteBot;
    const deployed = (fav && deployedRaw.includes(fav))
      ? [fav, ...deployedRaw.filter((id) => id !== fav)]
      : deployedRaw;
    const startX = (currentLevel.type === 'defend' || currentLevel.type === 'ambush') ? worldW * 0.5 : 180;
    const startY = currentLevel.type === 'defend' ? worldH * 0.5 + 95 : worldH * 0.5;
    squad = deployed.map((id, idx) => createSquadUnit(id, startX + (idx % 2) * 44, startY + Math.floor(idx / 2) * 44));
    activeIdx = 0;

    // Setup level-specific objectives
    if (currentLevel.type === 'eliminate' || currentLevel.type === 'waves') {
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);
      totalEnemiesTarget = currentLevel.waves.reduce((acc, w) => acc + LevelBuilder.expandWaveList(w).length, 0);
      if (currentLevel.id === 2) {
        // Destructible enemy barriers between combat zones
        [
          { x: worldW * 0.36, y: worldH * 0.36, w: 40, h: 90 },
          { x: worldW * 0.36, y: worldH * 0.64, w: 40, h: 90 },
          { x: worldW * 0.62, y: worldH * 0.38, w: 40, h: 95 },
          { x: worldW * 0.62, y: worldH * 0.62, w: 40, h: 95 }
        ].forEach((b) => {
          structures.push({
            kind: 'barrier',
            x: b.x,
            y: b.y,
            w: b.w,
            h: b.h,
            radius: 34,
            hp: 150,
            maxHp: 150
          });
        });

        // Moving laser obstacles in central & eastern combat zones
        movingLasers = [
          { baseX: worldW * 0.48, baseY: worldH * 0.5, axis: 'x', amp: 110, speed: 1.5, len: 150, dir: 'v', x1: 0, y1: 0, x2: 0, y2: 0 },
          { baseX: worldW * 0.72, baseY: worldH * 0.32, axis: 'y', amp: 95, speed: 1.9, len: 160, dir: 'h', x1: 0, y1: 0, x2: 0, y2: 0 },
          { baseX: worldW * 0.72, baseY: worldH * 0.68, axis: 'y', amp: 95, speed: 1.9, len: 160, dir: 'h', x1: 0, y1: 0, x2: 0, y2: 0 }
        ];

        // Tactical health & energy pickups across combat zones
        pickups.push(
          { x: worldW * 0.30, y: worldH * 0.50, type: 'energy', value: 35, color: '#00f0ff', life: 999 },
          { x: worldW * 0.52, y: worldH * 0.50, type: 'hp', value: 45, color: '#00ff9d', life: 999 },
          { x: worldW * 0.76, y: worldH * 0.50, type: 'energy', value: 40, color: '#00f0ff', life: 999 }
        );
      }
    } else if (currentLevel.type === 'defend') {
      core = { x: worldW * 0.5, y: worldH * 0.5, radius: 34, hp: currentLevel.coreHp, maxHp: currentLevel.coreHp, shieldTimer: 0 };
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);

      // 4 Deployable Defensive Turrets around the Energy Core
      [
        { x: worldW * 0.5 - 110, y: worldH * 0.5 - 105 },
        { x: worldW * 0.5 + 110, y: worldH * 0.5 - 105 },
        { x: worldW * 0.5 - 110, y: worldH * 0.5 + 105 },
        { x: worldW * 0.5 + 110, y: worldH * 0.5 + 105 }
      ].forEach((tp) => {
        allyTurrets.push({ x: tp.x, y: tp.y, angle: 0, fireCd: 0, disabledTimer: 0 });
      });

      // Repair & Electric Shield Stations
      structures.push(
        { kind: 'repairStation', x: worldW * 0.5 - 140, y: worldH * 0.5, radius: 26, hp: 9999, maxHp: 9999, cd: 0 },
        { kind: 'shieldStation', x: worldW * 0.5 + 140, y: worldH * 0.5, radius: 26, hp: 9999, maxHp: 9999, cd: 0 }
      );

      // Initial Energy Cells & Health Pickups in 4 attack corridors
      pickups.push(
        { x: worldW * 0.5, y: worldH * 0.5 - 220, type: 'energy', value: 40, color: '#00f0ff', life: 999 },
        { x: worldW * 0.5, y: worldH * 0.5 + 220, type: 'energy', value: 40, color: '#00f0ff', life: 999 },
        { x: worldW * 0.5 - 260, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 999 },
        { x: worldW * 0.5 + 260, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 999 }
      );
    } else if (currentLevel.type === 'rescue') {
      const cageSpots = [
        { x: worldW * 0.46, y: worldH * 0.2 },
        { x: worldW * 0.78, y: worldH * 0.5 },
        { x: worldW * 0.50, y: worldH * 0.82 },
        { x: worldW * 0.30, y: worldH * 0.24 },
        { x: worldW * 0.74, y: worldH * 0.22 }
      ];
      const rescueClasses = ['shield', 'medic', 'sniper', 'assault', 'heavy'];
      for (let i = 0; i < currentLevel.cageCount; i++) {
        const sp = cageSpots[i % cageSpots.length];
        structures.push({
          kind: 'cage',
          x: sp.x,
          y: sp.y,
          radius: 26,
          hp: 180,
          maxHp: 180,
          rescueBot: rescueClasses[i % rescueClasses.length]
        });
      }
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.guards);
    } else if (currentLevel.type === 'factory') {
      const spots = [
        { x: worldW * 0.40, y: worldH * 0.22 },
        { x: worldW * 0.78, y: worldH * 0.25 },
        { x: worldW * 0.78, y: worldH * 0.78 },
        { x: worldW * 0.40, y: worldH * 0.78 },
        { x: worldW * 0.60, y: worldH * 0.50 }
      ];
      for (let i = 0; i < currentLevel.spawnerCount; i++) {
        structures.push({
          kind: 'spawner',
          x: spots[i].x,
          y: spots[i].y,
          radius: 30,
          hp: 260,
          maxHp: 260,
          spawnCd: 3.5 + i * 1.1
        });
      }
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.guards);
    } else if (currentLevel.type === 'hq') {
      structures.push({
        kind: 'hq',
        x: worldW - 230,
        y: worldH * 0.5,
        radius: 48,
        hp: currentLevel.hqHp,
        maxHp: currentLevel.hqHp
      });
      // Place defense turrets around HQ
      spawnEnemy('turret', worldW - 360, worldH * 0.5 - 140);
      spawnEnemy('turret', worldW - 360, worldH * 0.5 + 140);
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.guards);
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      // Area 1 & 3: 5 Elite Enemy Waves
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);

      // Area 2: 4 Power Generators
      [
        { x: 640, y: 320 },
        { x: 640, y: 1220 },
        { x: 840, y: 540 },
        { x: 840, y: 1000 }
      ].forEach((g) => {
        structures.push({ kind: 'generator', x: g.x, y: g.y, radius: 28, hp: 230, maxHp: 230 });
      });

      // Area 4: Captured Allied Commander
      structures.push({ kind: 'cage', x: 1640, y: 775, radius: 28, hp: 180, maxHp: 180, rescueBot: 'commander' });

      // Area 5: Omega Shield Control Room
      structures.push({ kind: 'omegaSwitch', x: 2000, y: 775, radius: 26, hp: 9999, maxHp: 9999, disabled: false });

      // Area 6: OMEGA PRIME Boss (shielded until generators & omegaSwitch are cleared)
      const omega = spawnEnemy('omegaPrime', 2560, worldH * 0.5);
      if (omega) omega.shielded = true;

      // Pickups
      pickups.push(
        { x: 420, y: 775, type: 'energy', value: 50, color: '#00f0ff', life: 999 },
        { x: 1120, y: 775, type: 'hp', value: 60, color: '#00ff9d', life: 999 },
        { x: 1800, y: 775, type: 'hp', value: 65, color: '#00ff9d', life: 999 },
        { x: 2140, y: 775, type: 'energy', value: 60, color: '#00f0ff', life: 999 }
      );

      // Area 7: Final Escape Exit
      escapeZone = { x: worldW - 130, y: worldH * 0.5, radius: 60, active: false };
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      const gensLeft = structures.filter((s) => s.kind === 'generator').length;
      const sw = structures.find((s) => s.kind === 'omegaSwitch');
      const cagesLeft = structures.filter((s) => s.kind === 'cage').length;
      if (escapeActive) {
        objEl.textContent = `ESCAPE OMEGA FORTRESS IN ${Math.ceil(escapeCountdown)}s!`;
      } else {
        objEl.textContent = `Wave ${waveIndex + 1}/5 | Gens: ${4 - gensLeft}/4 | Cmdr: ${cagesLeft === 0 ? 'OK' : '0/1'} | Shield: ${sw && sw.disabled ? 'OFF' : 'ON'}${bossRef ? ` | OMEGA P${bossRef.phase}/4` : ''}`;
      }
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      objEl.textContent = `Wave ${waveIndex + 1} | Score: ${endlessScore} | Combo: x${combo.toFixed(1)} | Hostiles: ${enemies.length + spawnQueue.length}`;
    } else if (currentLevel.type === 'invasion') {
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);
      // Area 2: 3 Enemy Command Vehicles
      [
        { x: 760, y: 360 },
        { x: 860, y: 750 },
        { x: 760, y: 1140 }
      ].forEach((v) => {
        structures.push({ kind: 'commandVehicle', x: v.x, y: v.y, radius: 34, hp: 270, maxHp: 270 });
      });

      // Area 3: Rescue Allied Reinforcement Robots + 2 Strategic Control Points
      structures.push(
        { kind: 'cage', x: 1220, y: 340, radius: 26, hp: 160, maxHp: 160, rescueBot: 'shield' },
        { kind: 'cage', x: 1220, y: 1160, radius: 26, hp: 160, maxHp: 160, rescueBot: 'medic' },
        { kind: 'controlPoint', x: 1120, y: 750, radius: 58, hp: 9999, maxHp: 9999, progress: 0, captured: false },
        { kind: 'controlPoint', x: 1720, y: 750, radius: 58, hp: 9999, maxHp: 9999, progress: 0, captured: false }
      );

      pickups.push(
        { x: 560, y: 750, type: 'hp', value: 55, color: '#00ff9d', life: 999 },
        { x: 1350, y: 750, type: 'energy', value: 55, color: '#00f0ff', life: 999 },
        { x: 1960, y: 750, type: 'hp', value: 65, color: '#00ff9d', life: 999 }
      );
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      // Area 1 & 3: 5 Elite Enemy Waves
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);

      // Area 2: 4 Power Generators
      [
        { x: 640, y: 320 },
        { x: 640, y: 1220 },
        { x: 840, y: 540 },
        { x: 840, y: 1000 }
      ].forEach((g) => {
        structures.push({ kind: 'generator', x: g.x, y: g.y, radius: 28, hp: 230, maxHp: 230 });
      });

      // Area 4: Captured Allied Commander
      structures.push({ kind: 'cage', x: 1640, y: 775, radius: 28, hp: 180, maxHp: 180, rescueBot: 'commander' });

      // Area 5: Omega Shield Control Room
      structures.push({ kind: 'omegaSwitch', x: 2000, y: 775, radius: 26, hp: 9999, maxHp: 9999, disabled: false });

      // Area 6: OMEGA PRIME Boss (shielded until generators & omegaSwitch are cleared)
      const omega = spawnEnemy('omegaPrime', 2560, worldH * 0.5);
      if (omega) omega.shielded = true;

      // Pickups
      pickups.push(
        { x: 420, y: 775, type: 'energy', value: 50, color: '#00f0ff', life: 999 },
        { x: 1120, y: 775, type: 'hp', value: 60, color: '#00ff9d', life: 999 },
        { x: 1800, y: 775, type: 'hp', value: 65, color: '#00ff9d', life: 999 },
        { x: 2140, y: 775, type: 'energy', value: 60, color: '#00f0ff', life: 999 }
      );

      // Area 7: Final Escape Exit
      escapeZone = { x: worldW - 130, y: worldH * 0.5, radius: 60, active: false };
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      const gensLeft = structures.filter((s) => s.kind === 'generator').length;
      const sw = structures.find((s) => s.kind === 'omegaSwitch');
      const cagesLeft = structures.filter((s) => s.kind === 'cage').length;
      if (escapeActive) {
        objEl.textContent = `ESCAPE OMEGA FORTRESS IN ${Math.ceil(escapeCountdown)}s!`;
      } else {
        objEl.textContent = `Wave ${waveIndex + 1}/5 | Gens: ${4 - gensLeft}/4 | Cmdr: ${cagesLeft === 0 ? 'OK' : '0/1'} | Shield: ${sw && sw.disabled ? 'OFF' : 'ON'}${bossRef ? ` | OMEGA P${bossRef.phase}/4` : ''}`;
      }
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      objEl.textContent = `Wave ${waveIndex + 1} | Score: ${endlessScore} | Combo: x${combo.toFixed(1)} | Hostiles: ${enemies.length + spawnQueue.length}`;
    } else if (currentLevel.type === 'invasion') {
      const vehLeft = structures.filter((s) => s.kind === 'commandVehicle').length;
      const ptsCaptured = structures.filter((s) => s.kind === 'controlPoint' && s.captured).length;
      objEl.textContent = `Wave ${waveIndex + 1}/5 | Vehicles: ${3 - vehLeft}/3 | Points: ${ptsCaptured}/2 | Commanders: ${lv9BossStage}/3`;
    } else if (currentLevel.type === 'hqInfiltration') {
      // Area 1: HQ Exterior
      spawnEnemy('commanderGuard', 320, 420);
      spawnEnemy('commanderGuard', 320, 1020);
      structures.push(
        { kind: 'barrel', x: 350, y: 725, radius: 16, hp: 35, maxHp: 35 },
        { kind: 'barrel', x: 1080, y: 650, radius: 16, hp: 35, maxHp: 35 },
        { kind: 'barrel', x: 1220, y: 790, radius: 16, hp: 35, maxHp: 35 }
      );

      // Area 2: Security Checkpoint (Cameras + 3 Security Systems + Hacking Terminal)
      cameras = [
        { x: 560, y: 240, baseAngle: Math.PI * 0.45, angle: Math.PI * 0.45, range: 230, sweep: 0.7, speed: 1.4, alertTimer: 0 },
        { x: 760, y: 1200, baseAngle: -Math.PI * 0.45, angle: -Math.PI * 0.45, range: 230, sweep: 0.7, speed: 1.4, alertTimer: 0 }
      ];
      structures.push(
        { kind: 'secSystem', x: 640, y: 520, radius: 22, hp: 160, maxHp: 160 },
        { kind: 'secSystem', x: 640, y: 920, radius: 22, hp: 160, maxHp: 160 },
        { kind: 'secSystem', x: 1580, y: 420, radius: 22, hp: 160, maxHp: 160 },
        { kind: 'terminal', x: 840, y: 725, radius: 22, hp: 9999, maxHp: 9999, hacked: false, unlocks: [] }
      );

      // Area 3: Weapons Storage
      structures.push({ kind: 'weaponStorage', x: 1160, y: 725, radius: 36, hp: 340, maxHp: 340 });
      spawnEnemy('plasmaShooter', 1120, 380);
      spawnEnemy('shieldGuardian', 1240, 1020);

      // Area 4: Command Centre (Central Command Computer)
      structures.push({ kind: 'commandComputer', x: 1650, y: 725, radius: 30, hp: 9999, maxHp: 9999, hacked: false });
      spawnEnemy('stealthAssassin', 1620, 980);
      spawnEnemy('commanderGuard', 1720, 480);

      // Pickups
      pickups.push(
        { x: 480, y: 725, type: 'hp', value: 50, color: '#00ff9d', life: 999 },
        { x: 1020, y: 725, type: 'energy', value: 50, color: '#00f0ff', life: 999 },
        { x: 1480, y: 725, type: 'hp', value: 55, color: '#00ff9d', life: 999 }
      );

      escapeZone = { x: worldW - 130, y: worldH * 0.5, radius: 58, active: false };
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      // Area 1 & 3: 5 Elite Enemy Waves
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);

      // Area 2: 4 Power Generators
      [
        { x: 640, y: 320 },
        { x: 640, y: 1220 },
        { x: 840, y: 540 },
        { x: 840, y: 1000 }
      ].forEach((g) => {
        structures.push({ kind: 'generator', x: g.x, y: g.y, radius: 28, hp: 230, maxHp: 230 });
      });

      // Area 4: Captured Allied Commander
      structures.push({ kind: 'cage', x: 1640, y: 775, radius: 28, hp: 180, maxHp: 180, rescueBot: 'commander' });

      // Area 5: Omega Shield Control Room
      structures.push({ kind: 'omegaSwitch', x: 2000, y: 775, radius: 26, hp: 9999, maxHp: 9999, disabled: false });

      // Area 6: OMEGA PRIME Boss (shielded until generators & omegaSwitch are cleared)
      const omega = spawnEnemy('omegaPrime', 2560, worldH * 0.5);
      if (omega) omega.shielded = true;

      // Pickups
      pickups.push(
        { x: 420, y: 775, type: 'energy', value: 50, color: '#00f0ff', life: 999 },
        { x: 1120, y: 775, type: 'hp', value: 60, color: '#00ff9d', life: 999 },
        { x: 1800, y: 775, type: 'hp', value: 65, color: '#00ff9d', life: 999 },
        { x: 2140, y: 775, type: 'energy', value: 60, color: '#00f0ff', life: 999 }
      );

      // Area 7: Final Escape Exit
      escapeZone = { x: worldW - 130, y: worldH * 0.5, radius: 60, active: false };
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      const gensLeft = structures.filter((s) => s.kind === 'generator').length;
      const sw = structures.find((s) => s.kind === 'omegaSwitch');
      const cagesLeft = structures.filter((s) => s.kind === 'cage').length;
      if (escapeActive) {
        objEl.textContent = `ESCAPE OMEGA FORTRESS IN ${Math.ceil(escapeCountdown)}s!`;
      } else {
        objEl.textContent = `Wave ${waveIndex + 1}/5 | Gens: ${4 - gensLeft}/4 | Cmdr: ${cagesLeft === 0 ? 'OK' : '0/1'} | Shield: ${sw && sw.disabled ? 'OFF' : 'ON'}${bossRef ? ` | OMEGA P${bossRef.phase}/4` : ''}`;
      }
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      objEl.textContent = `Wave ${waveIndex + 1} | Score: ${endlessScore} | Combo: x${combo.toFixed(1)} | Hostiles: ${enemies.length + spawnQueue.length}`;
    } else if (currentLevel.type === 'invasion') {
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);
      // Area 2: 3 Enemy Command Vehicles
      [
        { x: 760, y: 360 },
        { x: 860, y: 750 },
        { x: 760, y: 1140 }
      ].forEach((v) => {
        structures.push({ kind: 'commandVehicle', x: v.x, y: v.y, radius: 34, hp: 270, maxHp: 270 });
      });

      // Area 3: Rescue Allied Reinforcement Robots + 2 Strategic Control Points
      structures.push(
        { kind: 'cage', x: 1220, y: 340, radius: 26, hp: 160, maxHp: 160, rescueBot: 'shield' },
        { kind: 'cage', x: 1220, y: 1160, radius: 26, hp: 160, maxHp: 160, rescueBot: 'medic' },
        { kind: 'controlPoint', x: 1120, y: 750, radius: 58, hp: 9999, maxHp: 9999, progress: 0, captured: false },
        { kind: 'controlPoint', x: 1720, y: 750, radius: 58, hp: 9999, maxHp: 9999, progress: 0, captured: false }
      );

      pickups.push(
        { x: 560, y: 750, type: 'hp', value: 55, color: '#00ff9d', life: 999 },
        { x: 1350, y: 750, type: 'energy', value: 55, color: '#00f0ff', life: 999 },
        { x: 1960, y: 750, type: 'hp', value: 65, color: '#00ff9d', life: 999 }
      );
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      // Area 1 & 3: 5 Elite Enemy Waves
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);

      // Area 2: 4 Power Generators
      [
        { x: 640, y: 320 },
        { x: 640, y: 1220 },
        { x: 840, y: 540 },
        { x: 840, y: 1000 }
      ].forEach((g) => {
        structures.push({ kind: 'generator', x: g.x, y: g.y, radius: 28, hp: 230, maxHp: 230 });
      });

      // Area 4: Captured Allied Commander
      structures.push({ kind: 'cage', x: 1640, y: 775, radius: 28, hp: 180, maxHp: 180, rescueBot: 'commander' });

      // Area 5: Omega Shield Control Room
      structures.push({ kind: 'omegaSwitch', x: 2000, y: 775, radius: 26, hp: 9999, maxHp: 9999, disabled: false });

      // Area 6: OMEGA PRIME Boss (shielded until generators & omegaSwitch are cleared)
      const omega = spawnEnemy('omegaPrime', 2560, worldH * 0.5);
      if (omega) omega.shielded = true;

      // Pickups
      pickups.push(
        { x: 420, y: 775, type: 'energy', value: 50, color: '#00f0ff', life: 999 },
        { x: 1120, y: 775, type: 'hp', value: 60, color: '#00ff9d', life: 999 },
        { x: 1800, y: 775, type: 'hp', value: 65, color: '#00ff9d', life: 999 },
        { x: 2140, y: 775, type: 'energy', value: 60, color: '#00f0ff', life: 999 }
      );

      // Area 7: Final Escape Exit
      escapeZone = { x: worldW - 130, y: worldH * 0.5, radius: 60, active: false };
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      const gensLeft = structures.filter((s) => s.kind === 'generator').length;
      const sw = structures.find((s) => s.kind === 'omegaSwitch');
      const cagesLeft = structures.filter((s) => s.kind === 'cage').length;
      if (escapeActive) {
        objEl.textContent = `ESCAPE OMEGA FORTRESS IN ${Math.ceil(escapeCountdown)}s!`;
      } else {
        objEl.textContent = `Wave ${waveIndex + 1}/5 | Gens: ${4 - gensLeft}/4 | Cmdr: ${cagesLeft === 0 ? 'OK' : '0/1'} | Shield: ${sw && sw.disabled ? 'OFF' : 'ON'}${bossRef ? ` | OMEGA P${bossRef.phase}/4` : ''}`;
      }
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      objEl.textContent = `Wave ${waveIndex + 1} | Score: ${endlessScore} | Combo: x${combo.toFixed(1)} | Hostiles: ${enemies.length + spawnQueue.length}`;
    } else if (currentLevel.type === 'invasion') {
      const vehLeft = structures.filter((s) => s.kind === 'commandVehicle').length;
      const ptsCaptured = structures.filter((s) => s.kind === 'controlPoint' && s.captured).length;
      objEl.textContent = `Wave ${waveIndex + 1}/5 | Vehicles: ${3 - vehLeft}/3 | Points: ${ptsCaptured}/2 | Commanders: ${lv9BossStage}/3`;
    } else if (currentLevel.type === 'hqInfiltration') {
      const secLeft = structures.filter((s) => s.kind === 'secSystem').length;
      const storageLeft = structures.filter((s) => s.kind === 'weaponStorage').length;
      const cmdPC = structures.find((s) => s.kind === 'commandComputer');
      if (escapeActive) {
        objEl.textContent = `HQ SELF-DESTRUCT IN ${Math.ceil(escapeCountdown)}s! ESCAPE EAST!`;
      } else {
        objEl.textContent = `Sec: ${3 - secLeft}/3 | Storage: ${storageLeft === 0 ? 'OK' : '1'} | Cmd: ${cmdPC && cmdPC.hacked ? 'OK' : 'HACK'}${bossRef ? ' | Defeat Cyber Mech' : ''}`;
      }
    } else if (currentLevel.type === 'ambush') {
      const towersOnline = structures.filter((s) => s.kind === 'commTower' && s.activated).length;
      if (escapeActive) {
        objEl.textContent = `EXTRACTION IN ${Math.ceil(escapeCountdown)}s! | Ammo: ${active.ammo}/${active.maxAmmo}`;
      } else {
        objEl.textContent = `Wave ${waveIndex + 1}/6 | Towers: ${towersOnline}/3 | Ammo: ${active.ammo}/${active.maxAmmo}`;
      }
    } else if (currentLevel.type === 'factoryRun') {
      const machinesLeft = structures.filter((s) => s.kind === 'spawner').length;
      if (escapeActive) {
        objEl.textContent = `ESCAPE TO EAST EXIT: ${Math.ceil(escapeCountdown)}s!`;
      } else {
        objEl.textContent = `Machines: ${4 - machinesLeft}/4 | Power: ${powerDisabled ? 'OFF' : 'ON'}${bossRef ? ' | Defeat Factory Guardian' : ''}`;
      }
    } else if (currentLevel.type === 'megaBase') {
      const gensLeft = structures.filter((s) => s.kind === 'generator').length;
      if (escapeActive) {
        objEl.textContent = `ESCAPE TO EAST EXIT: ${Math.ceil(escapeCountdown)}s!`;
      } else if (gensLeft > 0) {
        objEl.textContent = `Destroy Shield Generators (${3 - gensLeft}/3) to disable Boss Shield`;
      } else if (bossRef) {
        objEl.textContent = `MEGA DESTROYER — Phase ${bossRef.phase}/3${bossRef.weakPointExposed ? ' (WEAK-POINT EXPOSED!)' : ''}`;
      }
    } else if (currentLevel.type === 'boss') {
      spawnEnemy(currentLevel.bossType, worldW - 260, worldH * 0.5);
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.guards);
    }

    // Chapter environmental hazards & supply pickups for Levels 11-50
    if (currentLevel.id > 10 && currentLevel.id <= 50) {
      if (currentLevel.hazard === 'lasers') {
        movingLasers.push(
          { baseX: worldW * 0.48, baseY: worldH * 0.5, axis: 'x', amp: 120, speed: 1.5, len: 160, dir: 'v', x1: 0, y1: 0, x2: 0, y2: 0 },
          { baseX: worldW * 0.72, baseY: worldH * 0.5, axis: 'y', amp: 110, speed: 1.8, len: 160, dir: 'h', x1: 0, y1: 0, x2: 0, y2: 0 }
        );
      } else if (currentLevel.hazard === 'crushers') {
        crushers.push(
          { x: worldW * 0.42, y: worldH * 0.38, w: 90, h: 90, period: 3.0, active: false },
          { x: worldW * 0.58, y: worldH * 0.56, w: 90, h: 90, period: 2.8, active: false }
        );
      } else if (currentLevel.hazard === 'conveyors') {
        conveyorBelts.push(
          { x: worldW * 0.32, y: worldH * 0.35, w: 340, h: 70, vx: 110, vy: 0 },
          { x: worldW * 0.32, y: worldH * 0.65, w: 340, h: 70, vx: -110, vy: 0 }
        );
      }
      pickups.push(
        { x: worldW * 0.35, y: worldH * 0.5, type: 'hp', value: 55, color: '#00ff9d', life: 999 },
        { x: worldW * 0.65, y: worldH * 0.5, type: 'energy', value: 55, color: '#00f0ff', life: 999 }
      );
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      // Area 1 & 3: 5 Elite Enemy Waves
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);

      // Area 2: 4 Power Generators
      [
        { x: 640, y: 320 },
        { x: 640, y: 1220 },
        { x: 840, y: 540 },
        { x: 840, y: 1000 }
      ].forEach((g) => {
        structures.push({ kind: 'generator', x: g.x, y: g.y, radius: 28, hp: 230, maxHp: 230 });
      });

      // Area 4: Captured Allied Commander
      structures.push({ kind: 'cage', x: 1640, y: 775, radius: 28, hp: 180, maxHp: 180, rescueBot: 'commander' });

      // Area 5: Omega Shield Control Room
      structures.push({ kind: 'omegaSwitch', x: 2000, y: 775, radius: 26, hp: 9999, maxHp: 9999, disabled: false });

      // Area 6: OMEGA PRIME Boss (shielded until generators & omegaSwitch are cleared)
      const omega = spawnEnemy('omegaPrime', 2560, worldH * 0.5);
      if (omega) omega.shielded = true;

      // Pickups
      pickups.push(
        { x: 420, y: 775, type: 'energy', value: 50, color: '#00f0ff', life: 999 },
        { x: 1120, y: 775, type: 'hp', value: 60, color: '#00ff9d', life: 999 },
        { x: 1800, y: 775, type: 'hp', value: 65, color: '#00ff9d', life: 999 },
        { x: 2140, y: 775, type: 'energy', value: 60, color: '#00f0ff', life: 999 }
      );

      // Area 7: Final Escape Exit
      escapeZone = { x: worldW - 130, y: worldH * 0.5, radius: 60, active: false };
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      const gensLeft = structures.filter((s) => s.kind === 'generator').length;
      const sw = structures.find((s) => s.kind === 'omegaSwitch');
      const cagesLeft = structures.filter((s) => s.kind === 'cage').length;
      if (escapeActive) {
        objEl.textContent = `ESCAPE OMEGA FORTRESS IN ${Math.ceil(escapeCountdown)}s!`;
      } else {
        objEl.textContent = `Wave ${waveIndex + 1}/5 | Gens: ${4 - gensLeft}/4 | Cmdr: ${cagesLeft === 0 ? 'OK' : '0/1'} | Shield: ${sw && sw.disabled ? 'OFF' : 'ON'}${bossRef ? ` | OMEGA P${bossRef.phase}/4` : ''}`;
      }
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      objEl.textContent = `Wave ${waveIndex + 1} | Score: ${endlessScore} | Combo: x${combo.toFixed(1)} | Hostiles: ${enemies.length + spawnQueue.length}`;
    } else if (currentLevel.type === 'invasion') {
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);
      // Area 2: 3 Enemy Command Vehicles
      [
        { x: 760, y: 360 },
        { x: 860, y: 750 },
        { x: 760, y: 1140 }
      ].forEach((v) => {
        structures.push({ kind: 'commandVehicle', x: v.x, y: v.y, radius: 34, hp: 270, maxHp: 270 });
      });

      // Area 3: Rescue Allied Reinforcement Robots + 2 Strategic Control Points
      structures.push(
        { kind: 'cage', x: 1220, y: 340, radius: 26, hp: 160, maxHp: 160, rescueBot: 'shield' },
        { kind: 'cage', x: 1220, y: 1160, radius: 26, hp: 160, maxHp: 160, rescueBot: 'medic' },
        { kind: 'controlPoint', x: 1120, y: 750, radius: 58, hp: 9999, maxHp: 9999, progress: 0, captured: false },
        { kind: 'controlPoint', x: 1720, y: 750, radius: 58, hp: 9999, maxHp: 9999, progress: 0, captured: false }
      );

      pickups.push(
        { x: 560, y: 750, type: 'hp', value: 55, color: '#00ff9d', life: 999 },
        { x: 1350, y: 750, type: 'energy', value: 55, color: '#00f0ff', life: 999 },
        { x: 1960, y: 750, type: 'hp', value: 65, color: '#00ff9d', life: 999 }
      );
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      // Area 1 & 3: 5 Elite Enemy Waves
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);

      // Area 2: 4 Power Generators
      [
        { x: 640, y: 320 },
        { x: 640, y: 1220 },
        { x: 840, y: 540 },
        { x: 840, y: 1000 }
      ].forEach((g) => {
        structures.push({ kind: 'generator', x: g.x, y: g.y, radius: 28, hp: 230, maxHp: 230 });
      });

      // Area 4: Captured Allied Commander
      structures.push({ kind: 'cage', x: 1640, y: 775, radius: 28, hp: 180, maxHp: 180, rescueBot: 'commander' });

      // Area 5: Omega Shield Control Room
      structures.push({ kind: 'omegaSwitch', x: 2000, y: 775, radius: 26, hp: 9999, maxHp: 9999, disabled: false });

      // Area 6: OMEGA PRIME Boss (shielded until generators & omegaSwitch are cleared)
      const omega = spawnEnemy('omegaPrime', 2560, worldH * 0.5);
      if (omega) omega.shielded = true;

      // Pickups
      pickups.push(
        { x: 420, y: 775, type: 'energy', value: 50, color: '#00f0ff', life: 999 },
        { x: 1120, y: 775, type: 'hp', value: 60, color: '#00ff9d', life: 999 },
        { x: 1800, y: 775, type: 'hp', value: 65, color: '#00ff9d', life: 999 },
        { x: 2140, y: 775, type: 'energy', value: 60, color: '#00f0ff', life: 999 }
      );

      // Area 7: Final Escape Exit
      escapeZone = { x: worldW - 130, y: worldH * 0.5, radius: 60, active: false };
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      const gensLeft = structures.filter((s) => s.kind === 'generator').length;
      const sw = structures.find((s) => s.kind === 'omegaSwitch');
      const cagesLeft = structures.filter((s) => s.kind === 'cage').length;
      if (escapeActive) {
        objEl.textContent = `ESCAPE OMEGA FORTRESS IN ${Math.ceil(escapeCountdown)}s!`;
      } else {
        objEl.textContent = `Wave ${waveIndex + 1}/5 | Gens: ${4 - gensLeft}/4 | Cmdr: ${cagesLeft === 0 ? 'OK' : '0/1'} | Shield: ${sw && sw.disabled ? 'OFF' : 'ON'}${bossRef ? ` | OMEGA P${bossRef.phase}/4` : ''}`;
      }
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      objEl.textContent = `Wave ${waveIndex + 1} | Score: ${endlessScore} | Combo: x${combo.toFixed(1)} | Hostiles: ${enemies.length + spawnQueue.length}`;
    } else if (currentLevel.type === 'invasion') {
      const vehLeft = structures.filter((s) => s.kind === 'commandVehicle').length;
      const ptsCaptured = structures.filter((s) => s.kind === 'controlPoint' && s.captured).length;
      objEl.textContent = `Wave ${waveIndex + 1}/5 | Vehicles: ${3 - vehLeft}/3 | Points: ${ptsCaptured}/2 | Commanders: ${lv9BossStage}/3`;
    } else if (currentLevel.type === 'hqInfiltration') {
      // Area 1: HQ Exterior
      spawnEnemy('commanderGuard', 320, 420);
      spawnEnemy('commanderGuard', 320, 1020);
      structures.push(
        { kind: 'barrel', x: 350, y: 725, radius: 16, hp: 35, maxHp: 35 },
        { kind: 'barrel', x: 1080, y: 650, radius: 16, hp: 35, maxHp: 35 },
        { kind: 'barrel', x: 1220, y: 790, radius: 16, hp: 35, maxHp: 35 }
      );

      // Area 2: Security Checkpoint (Cameras + 3 Security Systems + Hacking Terminal)
      cameras = [
        { x: 560, y: 240, baseAngle: Math.PI * 0.45, angle: Math.PI * 0.45, range: 230, sweep: 0.7, speed: 1.4, alertTimer: 0 },
        { x: 760, y: 1200, baseAngle: -Math.PI * 0.45, angle: -Math.PI * 0.45, range: 230, sweep: 0.7, speed: 1.4, alertTimer: 0 }
      ];
      structures.push(
        { kind: 'secSystem', x: 640, y: 520, radius: 22, hp: 160, maxHp: 160 },
        { kind: 'secSystem', x: 640, y: 920, radius: 22, hp: 160, maxHp: 160 },
        { kind: 'secSystem', x: 1580, y: 420, radius: 22, hp: 160, maxHp: 160 },
        { kind: 'terminal', x: 840, y: 725, radius: 22, hp: 9999, maxHp: 9999, hacked: false, unlocks: [] }
      );

      // Area 3: Weapons Storage
      structures.push({ kind: 'weaponStorage', x: 1160, y: 725, radius: 36, hp: 340, maxHp: 340 });
      spawnEnemy('plasmaShooter', 1120, 380);
      spawnEnemy('shieldGuardian', 1240, 1020);

      // Area 4: Command Centre (Central Command Computer)
      structures.push({ kind: 'commandComputer', x: 1650, y: 725, radius: 30, hp: 9999, maxHp: 9999, hacked: false });
      spawnEnemy('stealthAssassin', 1620, 980);
      spawnEnemy('commanderGuard', 1720, 480);

      // Pickups
      pickups.push(
        { x: 480, y: 725, type: 'hp', value: 50, color: '#00ff9d', life: 999 },
        { x: 1020, y: 725, type: 'energy', value: 50, color: '#00f0ff', life: 999 },
        { x: 1480, y: 725, type: 'hp', value: 55, color: '#00ff9d', life: 999 }
      );

      escapeZone = { x: worldW - 130, y: worldH * 0.5, radius: 58, active: false };
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      // Area 1 & 3: 5 Elite Enemy Waves
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);

      // Area 2: 4 Power Generators
      [
        { x: 640, y: 320 },
        { x: 640, y: 1220 },
        { x: 840, y: 540 },
        { x: 840, y: 1000 }
      ].forEach((g) => {
        structures.push({ kind: 'generator', x: g.x, y: g.y, radius: 28, hp: 230, maxHp: 230 });
      });

      // Area 4: Captured Allied Commander
      structures.push({ kind: 'cage', x: 1640, y: 775, radius: 28, hp: 180, maxHp: 180, rescueBot: 'commander' });

      // Area 5: Omega Shield Control Room
      structures.push({ kind: 'omegaSwitch', x: 2000, y: 775, radius: 26, hp: 9999, maxHp: 9999, disabled: false });

      // Area 6: OMEGA PRIME Boss (shielded until generators & omegaSwitch are cleared)
      const omega = spawnEnemy('omegaPrime', 2560, worldH * 0.5);
      if (omega) omega.shielded = true;

      // Pickups
      pickups.push(
        { x: 420, y: 775, type: 'energy', value: 50, color: '#00f0ff', life: 999 },
        { x: 1120, y: 775, type: 'hp', value: 60, color: '#00ff9d', life: 999 },
        { x: 1800, y: 775, type: 'hp', value: 65, color: '#00ff9d', life: 999 },
        { x: 2140, y: 775, type: 'energy', value: 60, color: '#00f0ff', life: 999 }
      );

      // Area 7: Final Escape Exit
      escapeZone = { x: worldW - 130, y: worldH * 0.5, radius: 60, active: false };
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      const gensLeft = structures.filter((s) => s.kind === 'generator').length;
      const sw = structures.find((s) => s.kind === 'omegaSwitch');
      const cagesLeft = structures.filter((s) => s.kind === 'cage').length;
      if (escapeActive) {
        objEl.textContent = `ESCAPE OMEGA FORTRESS IN ${Math.ceil(escapeCountdown)}s!`;
      } else {
        objEl.textContent = `Wave ${waveIndex + 1}/5 | Gens: ${4 - gensLeft}/4 | Cmdr: ${cagesLeft === 0 ? 'OK' : '0/1'} | Shield: ${sw && sw.disabled ? 'OFF' : 'ON'}${bossRef ? ` | OMEGA P${bossRef.phase}/4` : ''}`;
      }
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      objEl.textContent = `Wave ${waveIndex + 1} | Score: ${endlessScore} | Combo: x${combo.toFixed(1)} | Hostiles: ${enemies.length + spawnQueue.length}`;
    } else if (currentLevel.type === 'invasion') {
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);
      // Area 2: 3 Enemy Command Vehicles
      [
        { x: 760, y: 360 },
        { x: 860, y: 750 },
        { x: 760, y: 1140 }
      ].forEach((v) => {
        structures.push({ kind: 'commandVehicle', x: v.x, y: v.y, radius: 34, hp: 270, maxHp: 270 });
      });

      // Area 3: Rescue Allied Reinforcement Robots + 2 Strategic Control Points
      structures.push(
        { kind: 'cage', x: 1220, y: 340, radius: 26, hp: 160, maxHp: 160, rescueBot: 'shield' },
        { kind: 'cage', x: 1220, y: 1160, radius: 26, hp: 160, maxHp: 160, rescueBot: 'medic' },
        { kind: 'controlPoint', x: 1120, y: 750, radius: 58, hp: 9999, maxHp: 9999, progress: 0, captured: false },
        { kind: 'controlPoint', x: 1720, y: 750, radius: 58, hp: 9999, maxHp: 9999, progress: 0, captured: false }
      );

      pickups.push(
        { x: 560, y: 750, type: 'hp', value: 55, color: '#00ff9d', life: 999 },
        { x: 1350, y: 750, type: 'energy', value: 55, color: '#00f0ff', life: 999 },
        { x: 1960, y: 750, type: 'hp', value: 65, color: '#00ff9d', life: 999 }
      );
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      // Area 1 & 3: 5 Elite Enemy Waves
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);

      // Area 2: 4 Power Generators
      [
        { x: 640, y: 320 },
        { x: 640, y: 1220 },
        { x: 840, y: 540 },
        { x: 840, y: 1000 }
      ].forEach((g) => {
        structures.push({ kind: 'generator', x: g.x, y: g.y, radius: 28, hp: 230, maxHp: 230 });
      });

      // Area 4: Captured Allied Commander
      structures.push({ kind: 'cage', x: 1640, y: 775, radius: 28, hp: 180, maxHp: 180, rescueBot: 'commander' });

      // Area 5: Omega Shield Control Room
      structures.push({ kind: 'omegaSwitch', x: 2000, y: 775, radius: 26, hp: 9999, maxHp: 9999, disabled: false });

      // Area 6: OMEGA PRIME Boss (shielded until generators & omegaSwitch are cleared)
      const omega = spawnEnemy('omegaPrime', 2560, worldH * 0.5);
      if (omega) omega.shielded = true;

      // Pickups
      pickups.push(
        { x: 420, y: 775, type: 'energy', value: 50, color: '#00f0ff', life: 999 },
        { x: 1120, y: 775, type: 'hp', value: 60, color: '#00ff9d', life: 999 },
        { x: 1800, y: 775, type: 'hp', value: 65, color: '#00ff9d', life: 999 },
        { x: 2140, y: 775, type: 'energy', value: 60, color: '#00f0ff', life: 999 }
      );

      // Area 7: Final Escape Exit
      escapeZone = { x: worldW - 130, y: worldH * 0.5, radius: 60, active: false };
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      const gensLeft = structures.filter((s) => s.kind === 'generator').length;
      const sw = structures.find((s) => s.kind === 'omegaSwitch');
      const cagesLeft = structures.filter((s) => s.kind === 'cage').length;
      if (escapeActive) {
        objEl.textContent = `ESCAPE OMEGA FORTRESS IN ${Math.ceil(escapeCountdown)}s!`;
      } else {
        objEl.textContent = `Wave ${waveIndex + 1}/5 | Gens: ${4 - gensLeft}/4 | Cmdr: ${cagesLeft === 0 ? 'OK' : '0/1'} | Shield: ${sw && sw.disabled ? 'OFF' : 'ON'}${bossRef ? ` | OMEGA P${bossRef.phase}/4` : ''}`;
      }
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      objEl.textContent = `Wave ${waveIndex + 1} | Score: ${endlessScore} | Combo: x${combo.toFixed(1)} | Hostiles: ${enemies.length + spawnQueue.length}`;
    } else if (currentLevel.type === 'invasion') {
      const vehLeft = structures.filter((s) => s.kind === 'commandVehicle').length;
      const ptsCaptured = structures.filter((s) => s.kind === 'controlPoint' && s.captured).length;
      objEl.textContent = `Wave ${waveIndex + 1}/5 | Vehicles: ${3 - vehLeft}/3 | Points: ${ptsCaptured}/2 | Commanders: ${lv9BossStage}/3`;
    } else if (currentLevel.type === 'hqInfiltration') {
      const secLeft = structures.filter((s) => s.kind === 'secSystem').length;
      const storageLeft = structures.filter((s) => s.kind === 'weaponStorage').length;
      const cmdPC = structures.find((s) => s.kind === 'commandComputer');
      if (escapeActive) {
        objEl.textContent = `HQ SELF-DESTRUCT IN ${Math.ceil(escapeCountdown)}s! ESCAPE EAST!`;
      } else {
        objEl.textContent = `Sec: ${3 - secLeft}/3 | Storage: ${storageLeft === 0 ? 'OK' : '1'} | Cmd: ${cmdPC && cmdPC.hacked ? 'OK' : 'HACK'}${bossRef ? ' | Defeat Cyber Mech' : ''}`;
      }
    } else if (currentLevel.type === 'ambush') {
      const towersOnline = structures.filter((s) => s.kind === 'commTower' && s.activated).length;
      if (escapeActive) {
        objEl.textContent = `EXTRACTION IN ${Math.ceil(escapeCountdown)}s! | Ammo: ${active.ammo}/${active.maxAmmo}`;
      } else {
        objEl.textContent = `Wave ${waveIndex + 1}/6 | Towers: ${towersOnline}/3 | Ammo: ${active.ammo}/${active.maxAmmo}`;
      }
    } else if (currentLevel.type === 'factoryRun') {
      const machinesLeft = structures.filter((s) => s.kind === 'spawner').length;
      if (escapeActive) {
        objEl.textContent = `ESCAPE TO EAST EXIT: ${Math.ceil(escapeCountdown)}s!`;
      } else {
        objEl.textContent = `Machines: ${4 - machinesLeft}/4 | Power: ${powerDisabled ? 'OFF' : 'ON'}${bossRef ? ' | Defeat Factory Guardian' : ''}`;
      }
    } else if (currentLevel.type === 'megaBase') {
      // Area 1: Underground Entrance
      spawnEnemy('scout', 380, 420);
      spawnEnemy('trooper', 410, 960);

      // Area 2: 3 Enemy Shield Generators + Laser Traps
      [
        { x: 740, y: 260 },
        { x: 880, y: 700 },
        { x: 740, y: 1120 }
      ].forEach((g) => {
        structures.push({ kind: 'generator', x: g.x, y: g.y, radius: 28, hp: 210, maxHp: 210 });
      });
      laserTraps = [
        { x1: 640, y1: 480, x2: 640, y2: 920, period: 3.0, active: false },
        { x1: 960, y1: 420, x2: 960, y2: 980, period: 2.6, active: false }
      ];
      spawnEnemy('guardBot', 720, 520);
      spawnEnemy('guardBot', 820, 880);

      // Area 3: Elite Enemy Squad
      spawnEnemy('suppressor', 1240, 420);
      spawnEnemy('sniperDrone', 1380, 320);
      spawnEnemy('heavyMech', 1320, 700);
      spawnEnemy('sniperDrone', 1380, 1080);

      // Ammunition & Energy Upgrades across zones
      pickups.push(
        { x: 350, y: 700, type: 'energy', value: 45, color: '#00f0ff', life: 999 },
        { x: 1020, y: 700, type: 'hp', value: 55, color: '#00ff9d', life: 999 },
        { x: 1520, y: 700, type: 'energy', value: 50, color: '#00f0ff', life: 999 },
        { x: 1740, y: 700, type: 'hp', value: 60, color: '#00ff9d', life: 999 }
      );

      // Area 4: Mega Destroyer Boss (shielded until generators are destroyed)
      const mega = spawnEnemy('megaDestroyerLv5', 2140, worldH * 0.5);
      if (mega) mega.shielded = true;
      escapeZone = { x: worldW - 140, y: worldH * 0.5, radius: 58, active: false };
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      // Area 1 & 3: 5 Elite Enemy Waves
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);

      // Area 2: 4 Power Generators
      [
        { x: 640, y: 320 },
        { x: 640, y: 1220 },
        { x: 840, y: 540 },
        { x: 840, y: 1000 }
      ].forEach((g) => {
        structures.push({ kind: 'generator', x: g.x, y: g.y, radius: 28, hp: 230, maxHp: 230 });
      });

      // Area 4: Captured Allied Commander
      structures.push({ kind: 'cage', x: 1640, y: 775, radius: 28, hp: 180, maxHp: 180, rescueBot: 'commander' });

      // Area 5: Omega Shield Control Room
      structures.push({ kind: 'omegaSwitch', x: 2000, y: 775, radius: 26, hp: 9999, maxHp: 9999, disabled: false });

      // Area 6: OMEGA PRIME Boss (shielded until generators & omegaSwitch are cleared)
      const omega = spawnEnemy('omegaPrime', 2560, worldH * 0.5);
      if (omega) omega.shielded = true;

      // Pickups
      pickups.push(
        { x: 420, y: 775, type: 'energy', value: 50, color: '#00f0ff', life: 999 },
        { x: 1120, y: 775, type: 'hp', value: 60, color: '#00ff9d', life: 999 },
        { x: 1800, y: 775, type: 'hp', value: 65, color: '#00ff9d', life: 999 },
        { x: 2140, y: 775, type: 'energy', value: 60, color: '#00f0ff', life: 999 }
      );

      // Area 7: Final Escape Exit
      escapeZone = { x: worldW - 130, y: worldH * 0.5, radius: 60, active: false };
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      const gensLeft = structures.filter((s) => s.kind === 'generator').length;
      const sw = structures.find((s) => s.kind === 'omegaSwitch');
      const cagesLeft = structures.filter((s) => s.kind === 'cage').length;
      if (escapeActive) {
        objEl.textContent = `ESCAPE OMEGA FORTRESS IN ${Math.ceil(escapeCountdown)}s!`;
      } else {
        objEl.textContent = `Wave ${waveIndex + 1}/5 | Gens: ${4 - gensLeft}/4 | Cmdr: ${cagesLeft === 0 ? 'OK' : '0/1'} | Shield: ${sw && sw.disabled ? 'OFF' : 'ON'}${bossRef ? ` | OMEGA P${bossRef.phase}/4` : ''}`;
      }
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      objEl.textContent = `Wave ${waveIndex + 1} | Score: ${endlessScore} | Combo: x${combo.toFixed(1)} | Hostiles: ${enemies.length + spawnQueue.length}`;
    } else if (currentLevel.type === 'invasion') {
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);
      // Area 2: 3 Enemy Command Vehicles
      [
        { x: 760, y: 360 },
        { x: 860, y: 750 },
        { x: 760, y: 1140 }
      ].forEach((v) => {
        structures.push({ kind: 'commandVehicle', x: v.x, y: v.y, radius: 34, hp: 270, maxHp: 270 });
      });

      // Area 3: Rescue Allied Reinforcement Robots + 2 Strategic Control Points
      structures.push(
        { kind: 'cage', x: 1220, y: 340, radius: 26, hp: 160, maxHp: 160, rescueBot: 'shield' },
        { kind: 'cage', x: 1220, y: 1160, radius: 26, hp: 160, maxHp: 160, rescueBot: 'medic' },
        { kind: 'controlPoint', x: 1120, y: 750, radius: 58, hp: 9999, maxHp: 9999, progress: 0, captured: false },
        { kind: 'controlPoint', x: 1720, y: 750, radius: 58, hp: 9999, maxHp: 9999, progress: 0, captured: false }
      );

      pickups.push(
        { x: 560, y: 750, type: 'hp', value: 55, color: '#00ff9d', life: 999 },
        { x: 1350, y: 750, type: 'energy', value: 55, color: '#00f0ff', life: 999 },
        { x: 1960, y: 750, type: 'hp', value: 65, color: '#00ff9d', life: 999 }
      );
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      // Area 1 & 3: 5 Elite Enemy Waves
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);

      // Area 2: 4 Power Generators
      [
        { x: 640, y: 320 },
        { x: 640, y: 1220 },
        { x: 840, y: 540 },
        { x: 840, y: 1000 }
      ].forEach((g) => {
        structures.push({ kind: 'generator', x: g.x, y: g.y, radius: 28, hp: 230, maxHp: 230 });
      });

      // Area 4: Captured Allied Commander
      structures.push({ kind: 'cage', x: 1640, y: 775, radius: 28, hp: 180, maxHp: 180, rescueBot: 'commander' });

      // Area 5: Omega Shield Control Room
      structures.push({ kind: 'omegaSwitch', x: 2000, y: 775, radius: 26, hp: 9999, maxHp: 9999, disabled: false });

      // Area 6: OMEGA PRIME Boss (shielded until generators & omegaSwitch are cleared)
      const omega = spawnEnemy('omegaPrime', 2560, worldH * 0.5);
      if (omega) omega.shielded = true;

      // Pickups
      pickups.push(
        { x: 420, y: 775, type: 'energy', value: 50, color: '#00f0ff', life: 999 },
        { x: 1120, y: 775, type: 'hp', value: 60, color: '#00ff9d', life: 999 },
        { x: 1800, y: 775, type: 'hp', value: 65, color: '#00ff9d', life: 999 },
        { x: 2140, y: 775, type: 'energy', value: 60, color: '#00f0ff', life: 999 }
      );

      // Area 7: Final Escape Exit
      escapeZone = { x: worldW - 130, y: worldH * 0.5, radius: 60, active: false };
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      const gensLeft = structures.filter((s) => s.kind === 'generator').length;
      const sw = structures.find((s) => s.kind === 'omegaSwitch');
      const cagesLeft = structures.filter((s) => s.kind === 'cage').length;
      if (escapeActive) {
        objEl.textContent = `ESCAPE OMEGA FORTRESS IN ${Math.ceil(escapeCountdown)}s!`;
      } else {
        objEl.textContent = `Wave ${waveIndex + 1}/5 | Gens: ${4 - gensLeft}/4 | Cmdr: ${cagesLeft === 0 ? 'OK' : '0/1'} | Shield: ${sw && sw.disabled ? 'OFF' : 'ON'}${bossRef ? ` | OMEGA P${bossRef.phase}/4` : ''}`;
      }
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      objEl.textContent = `Wave ${waveIndex + 1} | Score: ${endlessScore} | Combo: x${combo.toFixed(1)} | Hostiles: ${enemies.length + spawnQueue.length}`;
    } else if (currentLevel.type === 'invasion') {
      const vehLeft = structures.filter((s) => s.kind === 'commandVehicle').length;
      const ptsCaptured = structures.filter((s) => s.kind === 'controlPoint' && s.captured).length;
      objEl.textContent = `Wave ${waveIndex + 1}/5 | Vehicles: ${3 - vehLeft}/3 | Points: ${ptsCaptured}/2 | Commanders: ${lv9BossStage}/3`;
    } else if (currentLevel.type === 'hqInfiltration') {
      // Area 1: HQ Exterior
      spawnEnemy('commanderGuard', 320, 420);
      spawnEnemy('commanderGuard', 320, 1020);
      structures.push(
        { kind: 'barrel', x: 350, y: 725, radius: 16, hp: 35, maxHp: 35 },
        { kind: 'barrel', x: 1080, y: 650, radius: 16, hp: 35, maxHp: 35 },
        { kind: 'barrel', x: 1220, y: 790, radius: 16, hp: 35, maxHp: 35 }
      );

      // Area 2: Security Checkpoint (Cameras + 3 Security Systems + Hacking Terminal)
      cameras = [
        { x: 560, y: 240, baseAngle: Math.PI * 0.45, angle: Math.PI * 0.45, range: 230, sweep: 0.7, speed: 1.4, alertTimer: 0 },
        { x: 760, y: 1200, baseAngle: -Math.PI * 0.45, angle: -Math.PI * 0.45, range: 230, sweep: 0.7, speed: 1.4, alertTimer: 0 }
      ];
      structures.push(
        { kind: 'secSystem', x: 640, y: 520, radius: 22, hp: 160, maxHp: 160 },
        { kind: 'secSystem', x: 640, y: 920, radius: 22, hp: 160, maxHp: 160 },
        { kind: 'secSystem', x: 1580, y: 420, radius: 22, hp: 160, maxHp: 160 },
        { kind: 'terminal', x: 840, y: 725, radius: 22, hp: 9999, maxHp: 9999, hacked: false, unlocks: [] }
      );

      // Area 3: Weapons Storage
      structures.push({ kind: 'weaponStorage', x: 1160, y: 725, radius: 36, hp: 340, maxHp: 340 });
      spawnEnemy('plasmaShooter', 1120, 380);
      spawnEnemy('shieldGuardian', 1240, 1020);

      // Area 4: Command Centre (Central Command Computer)
      structures.push({ kind: 'commandComputer', x: 1650, y: 725, radius: 30, hp: 9999, maxHp: 9999, hacked: false });
      spawnEnemy('stealthAssassin', 1620, 980);
      spawnEnemy('commanderGuard', 1720, 480);

      // Pickups
      pickups.push(
        { x: 480, y: 725, type: 'hp', value: 50, color: '#00ff9d', life: 999 },
        { x: 1020, y: 725, type: 'energy', value: 50, color: '#00f0ff', life: 999 },
        { x: 1480, y: 725, type: 'hp', value: 55, color: '#00ff9d', life: 999 }
      );

      escapeZone = { x: worldW - 130, y: worldH * 0.5, radius: 58, active: false };
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      // Area 1 & 3: 5 Elite Enemy Waves
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);

      // Area 2: 4 Power Generators
      [
        { x: 640, y: 320 },
        { x: 640, y: 1220 },
        { x: 840, y: 540 },
        { x: 840, y: 1000 }
      ].forEach((g) => {
        structures.push({ kind: 'generator', x: g.x, y: g.y, radius: 28, hp: 230, maxHp: 230 });
      });

      // Area 4: Captured Allied Commander
      structures.push({ kind: 'cage', x: 1640, y: 775, radius: 28, hp: 180, maxHp: 180, rescueBot: 'commander' });

      // Area 5: Omega Shield Control Room
      structures.push({ kind: 'omegaSwitch', x: 2000, y: 775, radius: 26, hp: 9999, maxHp: 9999, disabled: false });

      // Area 6: OMEGA PRIME Boss (shielded until generators & omegaSwitch are cleared)
      const omega = spawnEnemy('omegaPrime', 2560, worldH * 0.5);
      if (omega) omega.shielded = true;

      // Pickups
      pickups.push(
        { x: 420, y: 775, type: 'energy', value: 50, color: '#00f0ff', life: 999 },
        { x: 1120, y: 775, type: 'hp', value: 60, color: '#00ff9d', life: 999 },
        { x: 1800, y: 775, type: 'hp', value: 65, color: '#00ff9d', life: 999 },
        { x: 2140, y: 775, type: 'energy', value: 60, color: '#00f0ff', life: 999 }
      );

      // Area 7: Final Escape Exit
      escapeZone = { x: worldW - 130, y: worldH * 0.5, radius: 60, active: false };
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      const gensLeft = structures.filter((s) => s.kind === 'generator').length;
      const sw = structures.find((s) => s.kind === 'omegaSwitch');
      const cagesLeft = structures.filter((s) => s.kind === 'cage').length;
      if (escapeActive) {
        objEl.textContent = `ESCAPE OMEGA FORTRESS IN ${Math.ceil(escapeCountdown)}s!`;
      } else {
        objEl.textContent = `Wave ${waveIndex + 1}/5 | Gens: ${4 - gensLeft}/4 | Cmdr: ${cagesLeft === 0 ? 'OK' : '0/1'} | Shield: ${sw && sw.disabled ? 'OFF' : 'ON'}${bossRef ? ` | OMEGA P${bossRef.phase}/4` : ''}`;
      }
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      objEl.textContent = `Wave ${waveIndex + 1} | Score: ${endlessScore} | Combo: x${combo.toFixed(1)} | Hostiles: ${enemies.length + spawnQueue.length}`;
    } else if (currentLevel.type === 'invasion') {
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);
      // Area 2: 3 Enemy Command Vehicles
      [
        { x: 760, y: 360 },
        { x: 860, y: 750 },
        { x: 760, y: 1140 }
      ].forEach((v) => {
        structures.push({ kind: 'commandVehicle', x: v.x, y: v.y, radius: 34, hp: 270, maxHp: 270 });
      });

      // Area 3: Rescue Allied Reinforcement Robots + 2 Strategic Control Points
      structures.push(
        { kind: 'cage', x: 1220, y: 340, radius: 26, hp: 160, maxHp: 160, rescueBot: 'shield' },
        { kind: 'cage', x: 1220, y: 1160, radius: 26, hp: 160, maxHp: 160, rescueBot: 'medic' },
        { kind: 'controlPoint', x: 1120, y: 750, radius: 58, hp: 9999, maxHp: 9999, progress: 0, captured: false },
        { kind: 'controlPoint', x: 1720, y: 750, radius: 58, hp: 9999, maxHp: 9999, progress: 0, captured: false }
      );

      pickups.push(
        { x: 560, y: 750, type: 'hp', value: 55, color: '#00ff9d', life: 999 },
        { x: 1350, y: 750, type: 'energy', value: 55, color: '#00f0ff', life: 999 },
        { x: 1960, y: 750, type: 'hp', value: 65, color: '#00ff9d', life: 999 }
      );
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      // Area 1 & 3: 5 Elite Enemy Waves
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);

      // Area 2: 4 Power Generators
      [
        { x: 640, y: 320 },
        { x: 640, y: 1220 },
        { x: 840, y: 540 },
        { x: 840, y: 1000 }
      ].forEach((g) => {
        structures.push({ kind: 'generator', x: g.x, y: g.y, radius: 28, hp: 230, maxHp: 230 });
      });

      // Area 4: Captured Allied Commander
      structures.push({ kind: 'cage', x: 1640, y: 775, radius: 28, hp: 180, maxHp: 180, rescueBot: 'commander' });

      // Area 5: Omega Shield Control Room
      structures.push({ kind: 'omegaSwitch', x: 2000, y: 775, radius: 26, hp: 9999, maxHp: 9999, disabled: false });

      // Area 6: OMEGA PRIME Boss (shielded until generators & omegaSwitch are cleared)
      const omega = spawnEnemy('omegaPrime', 2560, worldH * 0.5);
      if (omega) omega.shielded = true;

      // Pickups
      pickups.push(
        { x: 420, y: 775, type: 'energy', value: 50, color: '#00f0ff', life: 999 },
        { x: 1120, y: 775, type: 'hp', value: 60, color: '#00ff9d', life: 999 },
        { x: 1800, y: 775, type: 'hp', value: 65, color: '#00ff9d', life: 999 },
        { x: 2140, y: 775, type: 'energy', value: 60, color: '#00f0ff', life: 999 }
      );

      // Area 7: Final Escape Exit
      escapeZone = { x: worldW - 130, y: worldH * 0.5, radius: 60, active: false };
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      const gensLeft = structures.filter((s) => s.kind === 'generator').length;
      const sw = structures.find((s) => s.kind === 'omegaSwitch');
      const cagesLeft = structures.filter((s) => s.kind === 'cage').length;
      if (escapeActive) {
        objEl.textContent = `ESCAPE OMEGA FORTRESS IN ${Math.ceil(escapeCountdown)}s!`;
      } else {
        objEl.textContent = `Wave ${waveIndex + 1}/5 | Gens: ${4 - gensLeft}/4 | Cmdr: ${cagesLeft === 0 ? 'OK' : '0/1'} | Shield: ${sw && sw.disabled ? 'OFF' : 'ON'}${bossRef ? ` | OMEGA P${bossRef.phase}/4` : ''}`;
      }
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      objEl.textContent = `Wave ${waveIndex + 1} | Score: ${endlessScore} | Combo: x${combo.toFixed(1)} | Hostiles: ${enemies.length + spawnQueue.length}`;
    } else if (currentLevel.type === 'invasion') {
      const vehLeft = structures.filter((s) => s.kind === 'commandVehicle').length;
      const ptsCaptured = structures.filter((s) => s.kind === 'controlPoint' && s.captured).length;
      objEl.textContent = `Wave ${waveIndex + 1}/5 | Vehicles: ${3 - vehLeft}/3 | Points: ${ptsCaptured}/2 | Commanders: ${lv9BossStage}/3`;
    } else if (currentLevel.type === 'hqInfiltration') {
      const secLeft = structures.filter((s) => s.kind === 'secSystem').length;
      const storageLeft = structures.filter((s) => s.kind === 'weaponStorage').length;
      const cmdPC = structures.find((s) => s.kind === 'commandComputer');
      if (escapeActive) {
        objEl.textContent = `HQ SELF-DESTRUCT IN ${Math.ceil(escapeCountdown)}s! ESCAPE EAST!`;
      } else {
        objEl.textContent = `Sec: ${3 - secLeft}/3 | Storage: ${storageLeft === 0 ? 'OK' : '1'} | Cmd: ${cmdPC && cmdPC.hacked ? 'OK' : 'HACK'}${bossRef ? ' | Defeat Cyber Mech' : ''}`;
      }
    } else if (currentLevel.type === 'ambush') {
      const towersOnline = structures.filter((s) => s.kind === 'commTower' && s.activated).length;
      if (escapeActive) {
        objEl.textContent = `EXTRACTION IN ${Math.ceil(escapeCountdown)}s! | Ammo: ${active.ammo}/${active.maxAmmo}`;
      } else {
        objEl.textContent = `Wave ${waveIndex + 1}/6 | Towers: ${towersOnline}/3 | Ammo: ${active.ammo}/${active.maxAmmo}`;
      }
    } else if (currentLevel.type === 'factoryRun') {
      // Area 1: Factory Entrance + Hidden Upgrade
      spawnEnemy('workerBot', 340, 460);
      spawnEnemy('workerBot', 340, 920);
      pickups.push(
        { x: 140, y: 160, type: 'energy', value: 55, color: '#00f0ff', life: 999 },
        { x: 1235, y: 170, type: 'hp', value: 60, color: '#00ff9d', life: 999 },
        { x: 1820, y: 1220, type: 'energy', value: 55, color: '#00f0ff', life: 999 }
      );

      // Area 2: Production Floor (Conveyor Belts, Crushers, 2 Production Machines)
      conveyorBelts = [
        { x: 560, y: 420, w: 360, h: 74, vx: 115, vy: 0 },
        { x: 560, y: 900, w: 360, h: 74, vx: -115, vy: 0 },
        { x: 1520, y: 660, w: 320, h: 80, vx: 120, vy: 0 }
      ];
      crushers = [
        { x: 700, y: 540, w: 90, h: 90, period: 3.0, active: false },
        { x: 700, y: 760, w: 90, h: 90, period: 3.0, active: false },
        { x: 1640, y: 440, w: 90, h: 90, period: 2.7, active: false }
      ];
      structures.push(
        { kind: 'spawner', x: 640, y: 260, radius: 30, hp: 230, maxHp: 230, spawnCd: 3.0, spawnPool: ['workerBot', 'weldingDrone'] },
        { kind: 'spawner', x: 860, y: 1120, radius: 30, hp: 230, maxHp: 230, spawnCd: 4.0, spawnPool: ['workerBot', 'weldingDrone'] },
        // Area 3: Power Control Switch
        { kind: 'powerSwitch', x: 1235, y: 700, radius: 26, hp: 9999, maxHp: 9999, disabled: false },
        // Area 4: Robot Assembly Chamber (2 more Production Machines)
        { kind: 'spawner', x: 1620, y: 260, radius: 30, hp: 250, maxHp: 250, spawnCd: 3.5, spawnPool: ['weldingDrone', 'securityMech'] },
        { kind: 'spawner', x: 1760, y: 1080, radius: 30, hp: 250, maxHp: 250, spawnCd: 4.5, spawnPool: ['workerBot', 'securityMech'] }
      );

      laserTraps = [
        { x1: 1120, y1: 520, x2: 1120, y2: 880, period: 2.8, active: false },
        { x1: 1350, y1: 520, x2: 1350, y2: 880, period: 2.8, active: false }
      ];

      spawnEnemy('weldingDrone', 780, 700);
      spawnEnemy('securityMech', 1240, 520);
      spawnEnemy('heavyLoader', 1680, 700);

      escapeZone = { x: worldW - 130, y: worldH * 0.5, radius: 56, active: false };
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      // Area 1 & 3: 5 Elite Enemy Waves
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);

      // Area 2: 4 Power Generators
      [
        { x: 640, y: 320 },
        { x: 640, y: 1220 },
        { x: 840, y: 540 },
        { x: 840, y: 1000 }
      ].forEach((g) => {
        structures.push({ kind: 'generator', x: g.x, y: g.y, radius: 28, hp: 230, maxHp: 230 });
      });

      // Area 4: Captured Allied Commander
      structures.push({ kind: 'cage', x: 1640, y: 775, radius: 28, hp: 180, maxHp: 180, rescueBot: 'commander' });

      // Area 5: Omega Shield Control Room
      structures.push({ kind: 'omegaSwitch', x: 2000, y: 775, radius: 26, hp: 9999, maxHp: 9999, disabled: false });

      // Area 6: OMEGA PRIME Boss (shielded until generators & omegaSwitch are cleared)
      const omega = spawnEnemy('omegaPrime', 2560, worldH * 0.5);
      if (omega) omega.shielded = true;

      // Pickups
      pickups.push(
        { x: 420, y: 775, type: 'energy', value: 50, color: '#00f0ff', life: 999 },
        { x: 1120, y: 775, type: 'hp', value: 60, color: '#00ff9d', life: 999 },
        { x: 1800, y: 775, type: 'hp', value: 65, color: '#00ff9d', life: 999 },
        { x: 2140, y: 775, type: 'energy', value: 60, color: '#00f0ff', life: 999 }
      );

      // Area 7: Final Escape Exit
      escapeZone = { x: worldW - 130, y: worldH * 0.5, radius: 60, active: false };
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      const gensLeft = structures.filter((s) => s.kind === 'generator').length;
      const sw = structures.find((s) => s.kind === 'omegaSwitch');
      const cagesLeft = structures.filter((s) => s.kind === 'cage').length;
      if (escapeActive) {
        objEl.textContent = `ESCAPE OMEGA FORTRESS IN ${Math.ceil(escapeCountdown)}s!`;
      } else {
        objEl.textContent = `Wave ${waveIndex + 1}/5 | Gens: ${4 - gensLeft}/4 | Cmdr: ${cagesLeft === 0 ? 'OK' : '0/1'} | Shield: ${sw && sw.disabled ? 'OFF' : 'ON'}${bossRef ? ` | OMEGA P${bossRef.phase}/4` : ''}`;
      }
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      objEl.textContent = `Wave ${waveIndex + 1} | Score: ${endlessScore} | Combo: x${combo.toFixed(1)} | Hostiles: ${enemies.length + spawnQueue.length}`;
    } else if (currentLevel.type === 'invasion') {
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);
      // Area 2: 3 Enemy Command Vehicles
      [
        { x: 760, y: 360 },
        { x: 860, y: 750 },
        { x: 760, y: 1140 }
      ].forEach((v) => {
        structures.push({ kind: 'commandVehicle', x: v.x, y: v.y, radius: 34, hp: 270, maxHp: 270 });
      });

      // Area 3: Rescue Allied Reinforcement Robots + 2 Strategic Control Points
      structures.push(
        { kind: 'cage', x: 1220, y: 340, radius: 26, hp: 160, maxHp: 160, rescueBot: 'shield' },
        { kind: 'cage', x: 1220, y: 1160, radius: 26, hp: 160, maxHp: 160, rescueBot: 'medic' },
        { kind: 'controlPoint', x: 1120, y: 750, radius: 58, hp: 9999, maxHp: 9999, progress: 0, captured: false },
        { kind: 'controlPoint', x: 1720, y: 750, radius: 58, hp: 9999, maxHp: 9999, progress: 0, captured: false }
      );

      pickups.push(
        { x: 560, y: 750, type: 'hp', value: 55, color: '#00ff9d', life: 999 },
        { x: 1350, y: 750, type: 'energy', value: 55, color: '#00f0ff', life: 999 },
        { x: 1960, y: 750, type: 'hp', value: 65, color: '#00ff9d', life: 999 }
      );
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      // Area 1 & 3: 5 Elite Enemy Waves
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);

      // Area 2: 4 Power Generators
      [
        { x: 640, y: 320 },
        { x: 640, y: 1220 },
        { x: 840, y: 540 },
        { x: 840, y: 1000 }
      ].forEach((g) => {
        structures.push({ kind: 'generator', x: g.x, y: g.y, radius: 28, hp: 230, maxHp: 230 });
      });

      // Area 4: Captured Allied Commander
      structures.push({ kind: 'cage', x: 1640, y: 775, radius: 28, hp: 180, maxHp: 180, rescueBot: 'commander' });

      // Area 5: Omega Shield Control Room
      structures.push({ kind: 'omegaSwitch', x: 2000, y: 775, radius: 26, hp: 9999, maxHp: 9999, disabled: false });

      // Area 6: OMEGA PRIME Boss (shielded until generators & omegaSwitch are cleared)
      const omega = spawnEnemy('omegaPrime', 2560, worldH * 0.5);
      if (omega) omega.shielded = true;

      // Pickups
      pickups.push(
        { x: 420, y: 775, type: 'energy', value: 50, color: '#00f0ff', life: 999 },
        { x: 1120, y: 775, type: 'hp', value: 60, color: '#00ff9d', life: 999 },
        { x: 1800, y: 775, type: 'hp', value: 65, color: '#00ff9d', life: 999 },
        { x: 2140, y: 775, type: 'energy', value: 60, color: '#00f0ff', life: 999 }
      );

      // Area 7: Final Escape Exit
      escapeZone = { x: worldW - 130, y: worldH * 0.5, radius: 60, active: false };
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      const gensLeft = structures.filter((s) => s.kind === 'generator').length;
      const sw = structures.find((s) => s.kind === 'omegaSwitch');
      const cagesLeft = structures.filter((s) => s.kind === 'cage').length;
      if (escapeActive) {
        objEl.textContent = `ESCAPE OMEGA FORTRESS IN ${Math.ceil(escapeCountdown)}s!`;
      } else {
        objEl.textContent = `Wave ${waveIndex + 1}/5 | Gens: ${4 - gensLeft}/4 | Cmdr: ${cagesLeft === 0 ? 'OK' : '0/1'} | Shield: ${sw && sw.disabled ? 'OFF' : 'ON'}${bossRef ? ` | OMEGA P${bossRef.phase}/4` : ''}`;
      }
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      objEl.textContent = `Wave ${waveIndex + 1} | Score: ${endlessScore} | Combo: x${combo.toFixed(1)} | Hostiles: ${enemies.length + spawnQueue.length}`;
    } else if (currentLevel.type === 'invasion') {
      const vehLeft = structures.filter((s) => s.kind === 'commandVehicle').length;
      const ptsCaptured = structures.filter((s) => s.kind === 'controlPoint' && s.captured).length;
      objEl.textContent = `Wave ${waveIndex + 1}/5 | Vehicles: ${3 - vehLeft}/3 | Points: ${ptsCaptured}/2 | Commanders: ${lv9BossStage}/3`;
    } else if (currentLevel.type === 'hqInfiltration') {
      // Area 1: HQ Exterior
      spawnEnemy('commanderGuard', 320, 420);
      spawnEnemy('commanderGuard', 320, 1020);
      structures.push(
        { kind: 'barrel', x: 350, y: 725, radius: 16, hp: 35, maxHp: 35 },
        { kind: 'barrel', x: 1080, y: 650, radius: 16, hp: 35, maxHp: 35 },
        { kind: 'barrel', x: 1220, y: 790, radius: 16, hp: 35, maxHp: 35 }
      );

      // Area 2: Security Checkpoint (Cameras + 3 Security Systems + Hacking Terminal)
      cameras = [
        { x: 560, y: 240, baseAngle: Math.PI * 0.45, angle: Math.PI * 0.45, range: 230, sweep: 0.7, speed: 1.4, alertTimer: 0 },
        { x: 760, y: 1200, baseAngle: -Math.PI * 0.45, angle: -Math.PI * 0.45, range: 230, sweep: 0.7, speed: 1.4, alertTimer: 0 }
      ];
      structures.push(
        { kind: 'secSystem', x: 640, y: 520, radius: 22, hp: 160, maxHp: 160 },
        { kind: 'secSystem', x: 640, y: 920, radius: 22, hp: 160, maxHp: 160 },
        { kind: 'secSystem', x: 1580, y: 420, radius: 22, hp: 160, maxHp: 160 },
        { kind: 'terminal', x: 840, y: 725, radius: 22, hp: 9999, maxHp: 9999, hacked: false, unlocks: [] }
      );

      // Area 3: Weapons Storage
      structures.push({ kind: 'weaponStorage', x: 1160, y: 725, radius: 36, hp: 340, maxHp: 340 });
      spawnEnemy('plasmaShooter', 1120, 380);
      spawnEnemy('shieldGuardian', 1240, 1020);

      // Area 4: Command Centre (Central Command Computer)
      structures.push({ kind: 'commandComputer', x: 1650, y: 725, radius: 30, hp: 9999, maxHp: 9999, hacked: false });
      spawnEnemy('stealthAssassin', 1620, 980);
      spawnEnemy('commanderGuard', 1720, 480);

      // Pickups
      pickups.push(
        { x: 480, y: 725, type: 'hp', value: 50, color: '#00ff9d', life: 999 },
        { x: 1020, y: 725, type: 'energy', value: 50, color: '#00f0ff', life: 999 },
        { x: 1480, y: 725, type: 'hp', value: 55, color: '#00ff9d', life: 999 }
      );

      escapeZone = { x: worldW - 130, y: worldH * 0.5, radius: 58, active: false };
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      // Area 1 & 3: 5 Elite Enemy Waves
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);

      // Area 2: 4 Power Generators
      [
        { x: 640, y: 320 },
        { x: 640, y: 1220 },
        { x: 840, y: 540 },
        { x: 840, y: 1000 }
      ].forEach((g) => {
        structures.push({ kind: 'generator', x: g.x, y: g.y, radius: 28, hp: 230, maxHp: 230 });
      });

      // Area 4: Captured Allied Commander
      structures.push({ kind: 'cage', x: 1640, y: 775, radius: 28, hp: 180, maxHp: 180, rescueBot: 'commander' });

      // Area 5: Omega Shield Control Room
      structures.push({ kind: 'omegaSwitch', x: 2000, y: 775, radius: 26, hp: 9999, maxHp: 9999, disabled: false });

      // Area 6: OMEGA PRIME Boss (shielded until generators & omegaSwitch are cleared)
      const omega = spawnEnemy('omegaPrime', 2560, worldH * 0.5);
      if (omega) omega.shielded = true;

      // Pickups
      pickups.push(
        { x: 420, y: 775, type: 'energy', value: 50, color: '#00f0ff', life: 999 },
        { x: 1120, y: 775, type: 'hp', value: 60, color: '#00ff9d', life: 999 },
        { x: 1800, y: 775, type: 'hp', value: 65, color: '#00ff9d', life: 999 },
        { x: 2140, y: 775, type: 'energy', value: 60, color: '#00f0ff', life: 999 }
      );

      // Area 7: Final Escape Exit
      escapeZone = { x: worldW - 130, y: worldH * 0.5, radius: 60, active: false };
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      const gensLeft = structures.filter((s) => s.kind === 'generator').length;
      const sw = structures.find((s) => s.kind === 'omegaSwitch');
      const cagesLeft = structures.filter((s) => s.kind === 'cage').length;
      if (escapeActive) {
        objEl.textContent = `ESCAPE OMEGA FORTRESS IN ${Math.ceil(escapeCountdown)}s!`;
      } else {
        objEl.textContent = `Wave ${waveIndex + 1}/5 | Gens: ${4 - gensLeft}/4 | Cmdr: ${cagesLeft === 0 ? 'OK' : '0/1'} | Shield: ${sw && sw.disabled ? 'OFF' : 'ON'}${bossRef ? ` | OMEGA P${bossRef.phase}/4` : ''}`;
      }
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      objEl.textContent = `Wave ${waveIndex + 1} | Score: ${endlessScore} | Combo: x${combo.toFixed(1)} | Hostiles: ${enemies.length + spawnQueue.length}`;
    } else if (currentLevel.type === 'invasion') {
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);
      // Area 2: 3 Enemy Command Vehicles
      [
        { x: 760, y: 360 },
        { x: 860, y: 750 },
        { x: 760, y: 1140 }
      ].forEach((v) => {
        structures.push({ kind: 'commandVehicle', x: v.x, y: v.y, radius: 34, hp: 270, maxHp: 270 });
      });

      // Area 3: Rescue Allied Reinforcement Robots + 2 Strategic Control Points
      structures.push(
        { kind: 'cage', x: 1220, y: 340, radius: 26, hp: 160, maxHp: 160, rescueBot: 'shield' },
        { kind: 'cage', x: 1220, y: 1160, radius: 26, hp: 160, maxHp: 160, rescueBot: 'medic' },
        { kind: 'controlPoint', x: 1120, y: 750, radius: 58, hp: 9999, maxHp: 9999, progress: 0, captured: false },
        { kind: 'controlPoint', x: 1720, y: 750, radius: 58, hp: 9999, maxHp: 9999, progress: 0, captured: false }
      );

      pickups.push(
        { x: 560, y: 750, type: 'hp', value: 55, color: '#00ff9d', life: 999 },
        { x: 1350, y: 750, type: 'energy', value: 55, color: '#00f0ff', life: 999 },
        { x: 1960, y: 750, type: 'hp', value: 65, color: '#00ff9d', life: 999 }
      );
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      // Area 1 & 3: 5 Elite Enemy Waves
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);

      // Area 2: 4 Power Generators
      [
        { x: 640, y: 320 },
        { x: 640, y: 1220 },
        { x: 840, y: 540 },
        { x: 840, y: 1000 }
      ].forEach((g) => {
        structures.push({ kind: 'generator', x: g.x, y: g.y, radius: 28, hp: 230, maxHp: 230 });
      });

      // Area 4: Captured Allied Commander
      structures.push({ kind: 'cage', x: 1640, y: 775, radius: 28, hp: 180, maxHp: 180, rescueBot: 'commander' });

      // Area 5: Omega Shield Control Room
      structures.push({ kind: 'omegaSwitch', x: 2000, y: 775, radius: 26, hp: 9999, maxHp: 9999, disabled: false });

      // Area 6: OMEGA PRIME Boss (shielded until generators & omegaSwitch are cleared)
      const omega = spawnEnemy('omegaPrime', 2560, worldH * 0.5);
      if (omega) omega.shielded = true;

      // Pickups
      pickups.push(
        { x: 420, y: 775, type: 'energy', value: 50, color: '#00f0ff', life: 999 },
        { x: 1120, y: 775, type: 'hp', value: 60, color: '#00ff9d', life: 999 },
        { x: 1800, y: 775, type: 'hp', value: 65, color: '#00ff9d', life: 999 },
        { x: 2140, y: 775, type: 'energy', value: 60, color: '#00f0ff', life: 999 }
      );

      // Area 7: Final Escape Exit
      escapeZone = { x: worldW - 130, y: worldH * 0.5, radius: 60, active: false };
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      const gensLeft = structures.filter((s) => s.kind === 'generator').length;
      const sw = structures.find((s) => s.kind === 'omegaSwitch');
      const cagesLeft = structures.filter((s) => s.kind === 'cage').length;
      if (escapeActive) {
        objEl.textContent = `ESCAPE OMEGA FORTRESS IN ${Math.ceil(escapeCountdown)}s!`;
      } else {
        objEl.textContent = `Wave ${waveIndex + 1}/5 | Gens: ${4 - gensLeft}/4 | Cmdr: ${cagesLeft === 0 ? 'OK' : '0/1'} | Shield: ${sw && sw.disabled ? 'OFF' : 'ON'}${bossRef ? ` | OMEGA P${bossRef.phase}/4` : ''}`;
      }
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      objEl.textContent = `Wave ${waveIndex + 1} | Score: ${endlessScore} | Combo: x${combo.toFixed(1)} | Hostiles: ${enemies.length + spawnQueue.length}`;
    } else if (currentLevel.type === 'invasion') {
      const vehLeft = structures.filter((s) => s.kind === 'commandVehicle').length;
      const ptsCaptured = structures.filter((s) => s.kind === 'controlPoint' && s.captured).length;
      objEl.textContent = `Wave ${waveIndex + 1}/5 | Vehicles: ${3 - vehLeft}/3 | Points: ${ptsCaptured}/2 | Commanders: ${lv9BossStage}/3`;
    } else if (currentLevel.type === 'hqInfiltration') {
      const secLeft = structures.filter((s) => s.kind === 'secSystem').length;
      const storageLeft = structures.filter((s) => s.kind === 'weaponStorage').length;
      const cmdPC = structures.find((s) => s.kind === 'commandComputer');
      if (escapeActive) {
        objEl.textContent = `HQ SELF-DESTRUCT IN ${Math.ceil(escapeCountdown)}s! ESCAPE EAST!`;
      } else {
        objEl.textContent = `Sec: ${3 - secLeft}/3 | Storage: ${storageLeft === 0 ? 'OK' : '1'} | Cmd: ${cmdPC && cmdPC.hacked ? 'OK' : 'HACK'}${bossRef ? ' | Defeat Cyber Mech' : ''}`;
      }
    } else if (currentLevel.type === 'ambush') {
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);
      // 3 Emergency Communication Towers
      [
        { x: 420, y: 260 },
        { x: 1580, y: 260 },
        { x: 960, y: 1120 }
      ].forEach((ct) => {
        structures.push({ kind: 'commTower', x: ct.x, y: ct.y, radius: 28, hp: 9999, maxHp: 9999, activated: false });
      });

      // Initial Ammo, Health & Combat Shield pickups
      pickups.push(
        { x: worldW * 0.5 - 120, y: worldH * 0.5, type: 'ammo', value: 25, color: '#fbbf24', life: 999 },
        { x: worldW * 0.5 + 120, y: worldH * 0.5, type: 'shield', value: 6, color: '#38bdf8', life: 999 },
        { x: worldW * 0.5, y: worldH * 0.5 - 120, type: 'hp', value: 50, color: '#00ff9d', life: 999 }
      );
      escapeZone = { x: worldW - 130, y: worldH * 0.5, radius: 58, active: false };
    } else if (currentLevel.type === 'rescueFactory') {
      // Area 1: Factory Entrance
      spawnEnemy('securityDrone', 340, 320);
      spawnEnemy('securityDrone', 340, 980);
      pickups.push(
        { x: 300, y: 650, type: 'energy', value: 40, color: '#00f0ff', life: 999 },
        { x: 760, y: 650, type: 'hp', value: 45, color: '#00ff9d', life: 999 },
        { x: 1360, y: 650, type: 'energy', value: 40, color: '#00f0ff', life: 999 },
        { x: 1580, y: 650, type: 'hp', value: 55, color: '#00ff9d', life: 999 }
      );

      // Area 2: Security Checkpoint (Cameras, Laser Traps, Patrol Guards, Terminal #1)
      cameras = [
        { x: 560, y: 200, baseAngle: Math.PI * 0.45, angle: Math.PI * 0.45, range: 230, sweep: 0.7, speed: 1.3, alertTimer: 0 },
        { x: 760, y: 1120, baseAngle: -Math.PI * 0.45, angle: -Math.PI * 0.45, range: 230, sweep: 0.7, speed: 1.3, alertTimer: 0 }
      ];
      laserTraps = [
        { x1: 580, y1: 500, x2: 580, y2: 820, period: 3.2, active: false },
        { x1: 810, y1: 420, x2: 810, y2: 900, period: 2.8, active: false }
      ];
      spawnEnemy('guardBot', 620, 520);
      spawnEnemy('guardBot', 720, 800);
      spawnEnemy('securityDrone', 700, 300);

      // Security Terminals
      structures.push(
        { kind: 'terminal', x: 760, y: 660, radius: 22, hp: 9999, maxHp: 9999, hacked: false, unlocks: [0, 1] },
        { kind: 'terminal', x: 1140, y: 675, radius: 22, hp: 9999, maxHp: 9999, hacked: false, unlocks: [2, 3, 4] }
      );

      // Area 3: 5 Locked Prison Chambers with Captured Friendly Robots
      const chamberSpots = [
        { x: 1040, y: 270, bot: 'shield' },
        { x: 1040, y: 1060, bot: 'medic' },
        { x: 1260, y: 250, bot: 'sniper' },
        { x: 1260, y: 675, bot: 'assault' },
        { x: 1260, y: 1080, bot: 'heavy' }
      ];
      chamberSpots.forEach((c, idx) => {
        structures.push({
          kind: 'chamber',
          chamberIdx: idx,
          x: c.x,
          y: c.y,
          radius: 30,
          hp: 9999,
          maxHp: 9999,
          unlocked: false,
          rescued: false,
          doorAnim: 0,
          rescueBot: c.bot
        });
      });
      spawnEnemy('guardBot', 1120, 390);
      spawnEnemy('guardBot', 1120, 940);
      spawnEnemy('hunterBot', 1350, 480);
      spawnEnemy('hunterBot', 1350, 860);

      // Area 5: Escape Extraction Zone (activates after rescue + Elite Defender)
      escapeZone = { x: worldW - 140, y: worldH * 0.5, radius: 56, active: false };
    }

    // Center camera immediately
    const active = squad[activeIdx];
    cam.x = active.x - canvas.width / 2;
    cam.y = active.y - canvas.height / 2;

    state = 'playing';
    renderSquadHUD();
    Audio.levelStart();
    if (window.RobotSquad.Tutorial) {
      window.RobotSquad.Tutorial.reset();
      const brief = window.RobotSquad.Tutorial.getBriefing(currentLevel.id);
      showBanner(brief ? `${brief.code} — ${brief.objective}` : `SECTOR ${currentLevel.id}: ${currentLevel.name.toUpperCase()}`, 3000);
    } else {
      showBanner(`SECTOR ${currentLevel.id}: ${currentLevel.name.toUpperCase()}`, 2600);
    }

    if (!rafId) {
      lastTime = performance.now();
      rafId = requestAnimationFrame(loop);
    }
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    if (window.RobotSquad.PerformanceMonitor) {
      window.RobotSquad.PerformanceMonitor.recordFrame(dt);
    }

    if (state === 'playing') {
      update(dt);
      if (window.RobotSquad.Soundscape) window.RobotSquad.Soundscape.sync(state, enemies);
    }
    render();
    rafId = requestAnimationFrame(loop);
  }

  function circleRectResolve(ent, rect) {
    const cx = Math.max(rect.x, Math.min(ent.x, rect.x + rect.w));
    const cy = Math.max(rect.y, Math.min(ent.y, rect.y + rect.h));
    const dx = ent.x - cx;
    const dy = ent.y - cy;
    const distSq = dx * dx + dy * dy;
    if (distSq < ent.radius * ent.radius) {
      const dist = Math.sqrt(distSq) || 0.001;
      const overlap = ent.radius - dist;
      ent.x += (dx / dist) * overlap;
      ent.y += (dy / dist) * overlap;
    }
  }

  function fireWeapon(unit, angle) {
    if (unit.fireCd > 0) return;
    if (currentLevel && currentLevel.type === 'ambush') {
      if (unit.ammo <= 0) {
        unit.fireCd = 0.6;
        addFloatText(unit.x, unit.y - 24, 'NO AMMO!', '#fbbf24');
        return;
      }
      unit.ammo = Math.max(0, unit.ammo - 1);
    }
    unit.fireCd = unit.fireRate;
    unit.attackAnimTimer = 0.16;
    if (!unit.isEnemy) {
      if (window.RobotSquad.Telemetry) window.RobotSquad.Telemetry.recordShot();
      if (window.RobotSquad.Tutorial) window.RobotSquad.Tutorial.mark('fired');
    }
    const muzzleX = unit.x + Math.cos(angle) * (unit.radius + 8);
    const muzzleY = unit.y + Math.sin(angle) * (unit.radius + 8);
    if (window.RobotSquad.VFX && !unit.isEnemy) {
      window.RobotSquad.VFX.spawnMuzzleFlash(muzzleX, muzzleY, angle, unit.color || '#00f0ff');
    }

    const weStyle = (!unit.isEnemy && window.RobotSquad.WeaponEffects)
      ? window.RobotSquad.WeaponEffects.getStyle(unit.weaponStyle)
      : { color: null, speedMult: 1, radiusBonus: 0 };
    const dmgWithCrit = (unit.critChance && Math.random() < unit.critChance) ? Math.round(unit.damage * 1.75) : unit.damage;
    if (unit.weaponType === 'scatter') {
      Audio.shotgun();
      for (let i = -2; i <= 2; i++) {
        const a = angle + i * 0.13;
        projectiles.push({
          x: muzzleX, y: muzzleY,
          vx: Math.cos(a) * unit.projSpeed * weStyle.speedMult,
          vy: Math.sin(a) * unit.projSpeed * weStyle.speedMult,
          damage: dmgWithCrit,
          radius: 4 + weStyle.radiusBonus,
          color: weStyle.color || unit.neonColorHex || unit.color,
          rangeLeft: unit.projRange,
          isEnemy: false,
          pierce: 0
        });
      }
    } else if (unit.weaponType === 'rail') {
      Audio.railgun();
      projectiles.push({
        x: muzzleX, y: muzzleY,
        vx: Math.cos(angle) * unit.projSpeed,
        vy: Math.sin(angle) * unit.projSpeed,
        damage: dmgWithCrit,
        radius: 5,
        color: unit.neonColorHex || '#4ade80',
        rangeLeft: unit.projRange,
        isEnemy: false,
        pierce: 2
      });
    } else if (unit.weaponType === 'cannon') {
      Audio.cannon();
      cam.shake = Math.max(cam.shake, 3);
      projectiles.push({
        x: muzzleX, y: muzzleY,
        vx: Math.cos(angle) * unit.projSpeed,
        vy: Math.sin(angle) * unit.projSpeed,
        damage: dmgWithCrit,
        radius: 8,
        color: unit.neonColorHex || '#fbbf24',
        rangeLeft: unit.projRange,
        isEnemy: false,
        pierce: 0,
        aoe: 52
      });
    } else {
      Audio.laser();
      projectiles.push({
        x: muzzleX, y: muzzleY,
        vx: Math.cos(angle) * unit.projSpeed,
        vy: Math.sin(angle) * unit.projSpeed,
        damage: dmgWithCrit,
        radius: 4.5,
        color: unit.neonColorHex || unit.color,
        rangeLeft: unit.projRange,
        isEnemy: false,
        pierce: 0
      });
    }
  }

  function triggerSpecial(unit) {
    if (!unit || unit.dead || unit.specialCd > 0 || unit.energy < unit.specialCost) return;
    unit.energy -= unit.specialCost;
    unit.specialCd = unit.specialCooldown;
    if (window.RobotSquad.Telemetry) window.RobotSquad.Telemetry.recordSpecial();
    if (window.RobotSquad.Tutorial) window.RobotSquad.Tutorial.mark('special');
    if (window.RobotSquad.SquadVoiceLines) {
      addFloatText(unit.x, unit.y - 38, window.RobotSquad.SquadVoiceLines.getCallout(unit.id), unit.color || '#00f0ff');
    }
    const angle = unit.angle;

    if (unit.id === 'commander') {
      Audio.laser();
      unit.boostTimer = 4.5;
      for (let i = -2; i <= 2; i++) {
        const a = angle + i * 0.16;
        projectiles.push({
          x: unit.x, y: unit.y,
          vx: Math.cos(a) * 760, vy: Math.sin(a) * 760,
          damage: unit.damage * 1.45, radius: 6, color: '#00f0ff',
          rangeLeft: 620, isEnemy: false, pierce: 0
        });
      }
      addFloatText(unit.x, unit.y - 25, 'OVERDRIVE!', '#00f0ff');
    } else if (unit.id === 'assault') {
      Audio.cannon();
      for (let i = 0; i < 6; i++) {
        const a = angle + (i - 2.5) * 0.22;
        projectiles.push({
          x: unit.x, y: unit.y,
          vx: Math.cos(a) * 520, vy: Math.sin(a) * 520,
          damage: unit.damage * 1.7, radius: 6, color: '#ffd166',
          rangeLeft: 650, isEnemy: false, homing: true, aoe: 46, pierce: 0
        });
      }
      addFloatText(unit.x, unit.y - 25, 'MISSILE SALVO!', '#ffd166');
    } else if (unit.id === 'shield') {
      Audio.shield();
      const dur = 4.5 + (unit.shieldBonus || 0);
      squad.forEach((s) => {
        if (!s.dead && Math.hypot(s.x - unit.x, s.y - unit.y) < 260) {
          s.shieldTimer = dur;
        }
      });
      addFloatText(unit.x, unit.y - 25, 'AEGIS DOME!', '#38bdf8');
    } else if (unit.id === 'sniper') {
      Audio.railgun();
      cam.shake = Math.max(cam.shake, 5);
      projectiles.push({
        x: unit.x, y: unit.y,
        vx: Math.cos(angle) * 1250, vy: Math.sin(angle) * 1250,
        damage: unit.damage * 2.4, radius: 8, color: '#bbf7d0',
        rangeLeft: 1050, isEnemy: false, pierce: 10
      });
      addFloatText(unit.x, unit.y - 25, 'PIERCING RAIL!', '#4ade80');
    } else if (unit.id === 'medic') {
      Audio.heal();
      squad.forEach((s) => {
        if (!s.dead) {
          s.hp = Math.min(s.maxHp, s.hp + 60);
          addFloatText(s.x, s.y - 24, '+60 HP', '#00ff9d');
        }
      });
      if (core && Math.hypot(core.x - unit.x, core.y - unit.y) < 260) {
        core.hp = Math.min(core.maxHp, core.hp + 60);
        addFloatText(core.x, core.y - 30, '+60 CORE', '#00f0ff');
      }
      explode(unit.x, unit.y, '#10b981', 18, 160);
    } else if (unit.id === 'heavy') {
      Audio.explosion();
      cam.shake = Math.max(cam.shake, 8);
      explode(unit.x, unit.y, '#fbbf24', 28, 260);
      enemies.forEach((e) => {
        if (Math.hypot(e.x - unit.x, e.y - unit.y) < 210) {
          damageEnemy(e, unit.damage * 2.2);
          e.stunTimer = 2.0;
        }
      });
      addFloatText(unit.x, unit.y - 25, 'EMP SLAM!', '#fbbf24');
    }
  }

  function damageEnemy(e, dmg) {
    if (e.shielded) {
      addFloatText(e.x, e.y - e.radius - 10, 'SHIELDED!', '#ff2a55');
      return;
    }
    if (e.phase === 3 && e.armorPlates > 0) {
      e.armorHp -= dmg;
      e.hitFlash = 0.08;
      addFloatText(e.x, e.y - e.radius - 10, `ARMOR -${Math.round(dmg)}`, '#f59e0b');
      if (e.armorHp <= 0) {
        e.armorPlates--;
        e.armorHp = 140;
        explode(e.x, e.y, '#f59e0b', 18, 200);
        Audio.explosion();
        if (e.armorPlates <= 0) {
          e.weakPointExposed = true;
          showBanner('ARMOR SHATTERED! WEAK-POINT EXPOSED!', 2200);
        }
      }
      return;
    }
    const finalDmg = e.weakPointExposed ? dmg * 1.65 : dmg;
    e.hp -= finalDmg;
    totalDamageDealt += Math.round(finalDmg);
    e.hitFlash = 0.08;
    addFloatText(e.x, e.y - e.radius - 8, `${e.weakPointExposed ? 'CRIT ' : ''}-${Math.round(finalDmg)}`, e.weakPointExposed ? '#ff2a55' : '#ffd166');
  }

  function damageCore(dmg) {
    if (!core) return;
    if (core.shieldTimer > 0) {
      addFloatText(core.x, core.y - core.radius - 12, 'SHIELDED', '#38bdf8');
      return;
    }
    core.hp = Math.max(0, core.hp - dmg);
    addFloatText(core.x, core.y - core.radius - 12, `-${Math.round(dmg)}`, '#ff2a55');
  }

  function damageSquadUnit(u, dmg) {
    if (u.shieldTimer > 0 || (u.dashInvuln && u.dashInvuln > 0)) {
      addFloatText(u.x, u.y - u.radius - 10, u.dashInvuln > 0 ? 'DODGED!' : 'SHIELDED', '#38bdf8');
      return;
    }
    const reduced = Math.max(1, dmg * (1 - (u.dmgReduction || 0)));
    u.hp -= reduced;
    u.hitFlash = 0.1;
    Audio.hit();
    if (u.hp <= 0) {
      u.hp = 0;
      u.dead = true;
      explode(u.x, u.y, u.color, 20, 200);
      Audio.explosion();
      if (squad[activeIdx] === u) {
        const nextAlive = squad.findIndex((s) => !s.dead);
        if (nextAlive !== -1) {
          activeIdx = nextAlive;
          showBanner(`CONTROL TRANSFERRED: ${squad[activeIdx].name.toUpperCase()}`, 1800);
        }
      }
      renderSquadHUD();
    }
  }

  function triggerTeamCombo() {
    const leader = squad[activeIdx];
    if (!leader || leader.dead || ultimateCd > 0) return;
    ultimateCd = 14.0;
    cam.shake = 10;
    Audio.shield();
    squad.forEach((s) => {
      if (s.dead) return;
      s.shieldTimer = Math.max(s.shieldTimer, 3.5);
      s.hp = Math.min(s.maxHp, s.hp + 35);
      for (let k = -1; k <= 1; k++) {
        const a = s.angle + k * 0.14;
        projectiles.push({
          x: s.x, y: s.y,
          vx: Math.cos(a) * 820, vy: Math.sin(a) * 820,
          damage: s.damage * 1.8, radius: 6, color: '#00f0ff', rangeLeft: 700, isEnemy: false, pierce: 1
        });
      }
    });
    showBanner('SQUAD TEAM COMBINATION ATTACK!', 2000);
  }

  function triggerUltimate() {
    const leader = squad[activeIdx];
    if (!leader || leader.dead || ultimateCd > 0) return;
    ultimateCd = 14.0;
    cam.shake = 12;
    Audio.explosion();
    const tx = touch.active ? leader.x : (mouse.x + cam.x);
    const ty = touch.active ? leader.y : (mouse.y + cam.y);
    shockwaves.push({ x: tx, y: ty, radius: 24, speed: 340, life: 0.9, maxLife: 0.9, damage: 0, color: '#00f0ff', hitSet: new Set() });
    explode(tx, ty, '#00f0ff', 36, 280);
    enemies.forEach((e) => {
      if (Math.hypot(e.x - tx, e.y - ty) < 310) {
        damageEnemy(e, 145);
      }
    });
    showBanner('ORBITAL ION STRIKE!', 1600);
  }

  function dashUnit(u) {
    if (!u || u.dead || (u.dashCd && u.dashCd > 0)) return;
    u.dashCd = 2.0 * (u.dashCdMult || 1);
    u.dashInvuln = 0.28;
    const a = Math.hypot(u.vx, u.vy) > 20 ? Math.atan2(u.vy, u.vx) : u.angle;
    u.x = Math.max(u.radius + 10, Math.min(worldW - u.radius - 10, u.x + Math.cos(a) * 115));
    u.y = Math.max(u.radius + 10, Math.min(worldH - u.radius - 10, u.y + Math.sin(a) * 115));
    explode(u.x, u.y, '#00f0ff', 10, 140);
    Audio.dash();
    addFloatText(u.x, u.y - 22, 'DASH!', '#00f0ff');
  }

  function switchUnit(idx) {
    if (idx < 0 || idx >= squad.length || squad[idx].dead) return;
    activeIdx = idx;
    if (window.RobotSquad.Tutorial) window.RobotSquad.Tutorial.mark('switched');
    Audio.switchBot();
    renderSquadHUD();
  }

  function cycleUnit() {
    for (let i = 1; i <= squad.length; i++) {
      const idx = (activeIdx + i) % squad.length;
      if (!squad[idx].dead) {
        switchUnit(idx);
        return;
      }
    }
  }

  function rallySquad() {
    const leader = squad[activeIdx];
    if (!leader) return;
    squad.forEach((s, i) => {
      if (!s.dead && s !== leader) {
        const a = (i / squad.length) * Math.PI * 2;
        s.x += (leader.x + Math.cos(a) * 55 - s.x) * 0.25;
        s.y += (leader.y + Math.sin(a) * 55 - s.y) * 0.25;
      }
    });
    addFloatText(leader.x, leader.y - 30, 'SQUAD RALLY!', '#00f0ff');
  }

  function grantAchievement(name) {
    const save = SaveManager.get();
    if (!save.achievements) save.achievements = [];
    if (!save.achievements.includes(name)) {
      save.achievements.push(name);
      newlyUnlocked.push(name);
      showBanner(`ACHIEVEMENT UNLOCKED: ${name.toUpperCase()}!`, 2400);
    }
  }

  function unlockSkin(skinId, label) {
    const save = SaveManager.get();
    if (!save.unlockedSkins) save.unlockedSkins = ['default'];
    if (!save.unlockedSkins.includes(skinId)) {
      save.unlockedSkins.push(skinId);
      save.activeSkin = skinId;
      squad.forEach((s) => { s.skin = skinId; });
      newlyUnlocked.push(`Skin: ${label}`);
      showBanner(`MILESTONE SKIN UNLOCKED: ${label.toUpperCase()}!`, 2600);
    }
  }

  function update(dt) {
    elapsed += dt;
    if (window.RobotSquad.VFX) window.RobotSquad.VFX.update(dt);
    if (window.RobotSquad.DamageNumbers) window.RobotSquad.DamageNumbers.update(dt);
    ultimateCd = Math.max(0, ultimateCd - dt);
    if (comboTimer > 0) {
      comboTimer -= dt;
      if (comboTimer <= 0) combo = 1;
    }
    if (cam.shake > 0) cam.shake = Math.max(0, cam.shake - dt * 18);
    if (window.RobotSquad.SettingsManager && !window.RobotSquad.SettingsManager.get('screenShake')) {
      cam.shake = 0;
    }

    // Spawn queue processing (paused during wavePrepTimer countdown)
    if (wavePrepTimer > 0) {
      wavePrepTimer = Math.max(0, wavePrepTimer - dt);
    } else if (spawnQueue.length > 0) {
      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        const nextType = spawnQueue.shift();
        const pos = LevelBuilder.randomEdgePos(worldW, worldH);
        spawnEnemy(nextType, pos.x, pos.y);
        spawnTimer = 0.65;
      }
    }

    // Level 4: Core Shield, Defensive Turrets, Repair & Shield Stations
    if (core) {
      core.shieldTimer = Math.max(0, core.shieldTimer - dt);
    }
    allyTurrets.forEach((t) => {
      t.fireCd = Math.max(0, t.fireCd - dt);
      t.disabledTimer = Math.max(0, t.disabledTimer - dt);
      if (t.disabledTimer > 0) {
        if (leader && !leader.dead && Math.hypot(leader.x - t.x, leader.y - t.y) < 50) {
          t.disabledTimer = Math.max(0, t.disabledTimer - dt * 2.5);
        }
        return;
      }
      let near = null, bestD = 380;
      enemies.forEach((e) => {
        const d = Math.hypot(e.x - t.x, e.y - t.y);
        if (d < bestD) { bestD = d; near = e; }
      });
      if (near) {
        t.angle = Math.atan2(near.y - t.y, near.x - t.x);
        if (t.fireCd <= 0) {
          t.fireCd = 0.42;
          projectiles.push({
            x: t.x + Math.cos(t.angle) * 18,
            y: t.y + Math.sin(t.angle) * 18,
            vx: Math.cos(t.angle) * 620,
            vy: Math.sin(t.angle) * 620,
            damage: 14,
            radius: 4,
            color: '#00f0ff',
            rangeLeft: 410,
            isEnemy: false
          });
        }
      }
    });
    structures.forEach((st) => {
      if (st.kind === 'repairStation' || st.kind === 'shieldStation') {
        st.cd = Math.max(0, (st.cd || 0) - dt);
        if (st.cd <= 0 && leader && !leader.dead && Math.hypot(leader.x - st.x, leader.y - st.y) < st.radius + leader.radius + 12) {
          if (st.kind === 'repairStation' && core && core.hp < core.maxHp && leader.energy >= 20) {
            leader.energy -= 20;
            core.hp = Math.min(core.maxHp, core.hp + 60);
            squad.forEach((s) => { if (!s.dead) s.hp = Math.min(s.maxHp, s.hp + 25); });
            st.cd = 6.0;
            Audio.heal();
            addFloatText(core.x, core.y - 34, '+60 CORE HP', '#00ff9d');
          } else if (st.kind === 'shieldStation' && core) {
            core.shieldTimer = 7.5;
            st.cd = 12.0;
            Audio.shield();
            addFloatText(core.x, core.y - 34, 'ELECTRIC SHIELD!', '#38bdf8');
          }
        }
      }
    });

    // Level-specific spawners / survival
    if (currentLevel.type === 'survive') {
      surviveTimer = Math.max(0, surviveTimer - dt);
      ambushSpawnTimer -= dt;
      if (ambushSpawnTimer <= 0 && enemies.length < 18) {
        const pool = ['scout', 'trooper', 'sniperDrone', 'bomber'];
        const pick = pool[Math.floor(Math.random() * pool.length)];
        const pos = LevelBuilder.randomEdgePos(worldW, worldH);
        spawnEnemy(pick, pos.x, pos.y);
        ambushSpawnTimer = 1.65;
      }
    }

    // Structures update (Factory spawners)
    structures.forEach((s) => {
      if (s.kind === 'spawner') {
        s.spawnCd -= dt;
        if (s.spawnCd <= 0 && enemies.length < 16) {
          s.spawnCd = powerDisabled ? 9.5 : 6.2;
          const pool = s.spawnPool || ['scout', 'trooper'];
          const pick = pool[Math.floor(Math.random() * pool.length)];
          spawnEnemy(pick, s.x, s.y + 36);
        }
      }
    });

    // Update Active Player & AI Squadmates
    const leader = squad[activeIdx];
    squad.forEach((u, idx) => {
      if (u.dead) return;
      u.fireCd = Math.max(0, u.fireCd - dt);
      u.specialCd = Math.max(0, u.specialCd - dt);
      u.shieldTimer = Math.max(0, u.shieldTimer - dt);
      u.boostTimer = Math.max(0, u.boostTimer - dt);
      u.hitFlash = Math.max(0, u.hitFlash - dt);
      u.attackAnimTimer = Math.max(0, (u.attackAnimTimer || 0) - dt);
      u.damageAnimTimer = Math.max(0, (u.damageAnimTimer || 0) - dt);
      u.dashCd = Math.max(0, (u.dashCd || 0) - dt);
      u.dashInvuln = Math.max(0, (u.dashInvuln || 0) - dt);
      u.energy = Math.min(u.maxEnergy, u.energy + dt * (u.energyRegen || 9));

      const spd = u.speed * (u.boostTimer > 0 ? 1.3 : 1);

      if (idx === activeIdx) {
        let mx = 0, my = 0;
        if (keys['KeyW'] || keys['ArrowUp']) my -= 1;
        if (keys['KeyS'] || keys['ArrowDown']) my += 1;
        if (keys['KeyA'] || keys['ArrowLeft']) mx -= 1;
        if (keys['KeyD'] || keys['ArrowRight']) mx += 1;
        if (touch.active) {
          mx += touch.dx;
          my += touch.dy;
        }
        const mag = Math.hypot(mx, my);
        if (mag > 0.05) {
          u.vx = (mx / Math.max(1, mag)) * spd;
          u.vy = (my / Math.max(1, mag)) * spd;
          if (window.RobotSquad.Tutorial) window.RobotSquad.Tutorial.mark('moved');
        } else {
          u.vx *= 0.75;
          u.vy *= 0.75;
        }

        // Aim toward mouse or nearest enemy when using touch
        if (touch.active) {
          let nearest = null, bestD = 500;
          enemies.forEach((e) => {
            const d = Math.hypot(e.x - u.x, e.y - u.y);
            if (d < bestD) { bestD = d; nearest = e; }
          });
          if (nearest) u.angle = Math.atan2(nearest.y - u.y, nearest.x - u.x);
          else if (mag > 0.1) u.angle = Math.atan2(my, mx);
        } else {
          mouse.worldX = mouse.x + cam.x;
          mouse.worldY = mouse.y + cam.y;
          u.angle = Math.atan2(mouse.worldY - u.y, mouse.worldX - u.x);
        }

        if (mouse.down || keys['Space'] || touch.firing) {
          fireWeapon(u, u.angle);
        }
      } else {
        // AI Squadmate behavior
        let nearest = null, bestD = 460;
        enemies.forEach((e) => {
          const d = Math.hypot(e.x - u.x, e.y - u.y);
          if (d < bestD) { bestD = d; nearest = e; }
        });

        // Follow formation near leader (or guard Core in Level 4 when guardCoreMode is active)
        const anchor = (guardCoreMode && core) ? core : leader;
        if (anchor && !anchor.dead) {
          let tx = anchor.x, ty = anchor.y;
          if (formationMode === 'line') {
            tx = anchor.x - 65 * (idx + 1);
            ty = anchor.y + ((idx % 2 === 0 ? 1 : -1) * 40);
          } else if (formationMode === 'wedge') {
            tx = anchor.x - 55 * (idx + 1);
            ty = anchor.y + (idx % 2 === 0 ? 55 : -55) * Math.ceil((idx + 1) / 2);
          } else {
            const formAngle = (idx * Math.PI * 2) / Math.max(1, squad.length - 1);
            const distFromAnchor = (guardCoreMode && core) ? 95 : 75;
            tx = anchor.x + Math.cos(formAngle) * distFromAnchor;
            ty = anchor.y + Math.sin(formAngle) * distFromAnchor;
          }
          const dx = tx - u.x;
          const dy = ty - u.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 28) {
            u.vx = (dx / dist) * spd * 0.92;
            u.vy = (dy / dist) * spd * 0.92;
          } else {
            u.vx *= 0.75;
            u.vy *= 0.75;
          }
        }

        // Medic Bot passively heals injured teammates
        if (u.id === 'medic' && u.specialCd <= 0 && u.energy >= u.specialCost) {
          const hurt = squad.some((s) => !s.dead && s.hp < s.maxHp * 0.65);
          if (hurt) triggerSpecial(u);
        }

        if (nearest) {
          u.angle = Math.atan2(nearest.y - u.y, nearest.x - u.x);
          if (bestD < u.projRange * 0.9) fireWeapon(u, u.angle);
        } else if (Math.hypot(u.vx, u.vy) > 15) {
          u.angle = Math.atan2(u.vy, u.vx);
        }
      }

      u.x += u.vx * dt;
      u.y += u.vy * dt;
      u.x = Math.max(u.radius + 10, Math.min(worldW - u.radius - 10, u.x));
      u.y = Math.max(u.radius + 10, Math.min(worldH - u.radius - 10, u.y));
      obstacles.forEach((o) => circleRectResolve(u, o));
      structures.forEach((st) => {
        if (st.kind === 'barrier') {
          circleRectResolve(u, { x: st.x - st.w / 2, y: st.y - st.h / 2, w: st.w, h: st.h });
        }
      });
      if (u.laserCd > 0) u.laserCd -= dt;
    });

    // Moving laser obstacles update & collision
    movingLasers.forEach((l) => {
      const off = Math.sin(elapsed * l.speed) * l.amp;
      const cx = l.axis === 'x' ? l.baseX + off : l.baseX;
      const cy = l.axis === 'y' ? l.baseY + off : l.baseY;
      if (l.dir === 'v') {
        l.x1 = cx; l.y1 = cy - l.len / 2;
        l.x2 = cx; l.y2 = cy + l.len / 2;
      } else {
        l.x1 = cx - l.len / 2; l.y1 = cy;
        l.x2 = cx + l.len / 2; l.y2 = cy;
      }

      squad.forEach((u) => {
        if (u.dead || (u.laserCd && u.laserCd > 0)) return;
        const dx = l.x2 - l.x1;
        const dy = l.y2 - l.y1;
        const lenSq = dx * dx + dy * dy || 1;
        const t = Math.max(0, Math.min(1, ((u.x - l.x1) * dx + (u.y - l.y1) * dy) / lenSq));
        const px = l.x1 + t * dx;
        const py = l.y1 + t * dy;
        if (Math.hypot(u.x - px, u.y - py) < u.radius + 6) {
          u.laserCd = 0.55;
          damageSquadUnit(u, 14);
          explode(u.x, u.y, '#ff2a55', 8, 120);
        }
      });
    });

    // Generic conveyor belts & crushers update (used by Level 6 and Levels 11-50)
    if (currentLevel.type !== 'factoryRun') {
      conveyorBelts.forEach((b) => {
        squad.forEach((u) => {
          if (!u.dead && u.x > b.x && u.x < b.x + b.w && u.y > b.y && u.y < b.y + b.h) {
            u.x += b.vx * dt; u.y += b.vy * dt;
          }
        });
      });
      crushers.forEach((cr) => {
        cr.active = (elapsed % cr.period) > (cr.period * 0.72);
        if (!cr.active) return;
        squad.forEach((u) => {
          if (!u.dead && !(u.laserCd > 0) && u.x > cr.x && u.x < cr.x + cr.w && u.y > cr.y && u.y < cr.y + cr.h) {
            u.laserCd = 0.6;
            damageSquadUnit(u, 22);
            cam.shake = Math.max(cam.shake, 5);
            explode(u.x, u.y, '#f59e0b', 10, 140);
          }
        });
      });
    }

    // Level 10: Generators, Omega Shield Switch, Boss Intro & Final Escape
    if (currentLevel.type === 'finalWar') {
      structures.forEach((st) => {
        if (st.kind === 'omegaSwitch' && !st.disabled && leader && !leader.dead) {
          if (Math.hypot(leader.x - st.x, leader.y - st.y) < st.radius + leader.radius + 16) {
            st.disabled = true;
            Audio.hackSuccess();
            showBanner('OMEGA SHIELD CONTROL DISABLED!', 2400);
          }
        }
      });

      const gensLeft = structures.filter((s) => s.kind === 'generator').length;
      const sw = structures.find((s) => s.kind === 'omegaSwitch');
      const swOff = sw ? sw.disabled : true;
      if (bossRef) {
        const wasShielded = bossRef.shielded;
        bossRef.shielded = gensLeft > 0 || !swOff;
        if (wasShielded && !bossRef.shielded) {
          Audio.hackSuccess();
          showBanner('OMEGA PRIME SHIELD BROKEN! ENGAGE!', 2800);
        }
      }

      if (!bossIntroShown && leader && leader.x > 2180 && bossRef) {
        bossIntroShown = true;
        cam.shake = 12;
        Audio.bossAlert();
        showBanner('FINAL BOSS: OMEGA PRIME AWAKENS!', 3200);
      }

      const wavesDone = waveIndex + 1 >= currentLevel.waves.length && spawnQueue.length === 0;
      if (!bossRef && gensLeft === 0 && swOff && wavesDone && !escapeActive) {
        escapeActive = true;
        escapeCountdown = 35;
        if (escapeZone) escapeZone.active = true;
        Audio.victory();
        showBanner('OMEGA PRIME DESTROYED! ESCAPE FORTRESS!', 3200);
      }
      if (escapeActive) {
        escapeCountdown = Math.max(0, escapeCountdown - dt);
      }
    }

    // Boss Rush Mode consecutive boss progression + upgrade modal every 2 bosses
    if (currentLevel.type === 'bossRush' && !bossRef && enemies.length === 0 && !bossRushUpgradePending) {
      if (bossRushTransition <= 0 && bossRushIdx < BOSS_RUSH_SEQ.length) {
        bossRushIdx++;
        if (bossRushIdx < BOSS_RUSH_SEQ.length) {
          const rDiff = BOSS_RUSH_DIFFS[bossRushDiff] || BOSS_RUSH_DIFFS.normal;
          squad.forEach((s) => {
            if (!s.dead) s.hp = Math.min(s.maxHp, s.hp + Math.round(s.maxHp * rDiff.heal));
          });
          if (bossRushIdx % 2 === 0) {
            openBossRushUpgradeModal();
          } else {
            bossRushTransition = 1.6;
            showBanner(`BOSS ${bossRushIdx}/9 DEFEATED! PREPARING NEXT ARENA...`, 1600);
          }
        }
      } else if (bossRushTransition > 0) {
        bossRushTransition -= dt;
        if (bossRushTransition <= 0 && bossRushIdx < BOSS_RUSH_SEQ.length) {
          spawnEnemy(BOSS_RUSH_SEQ[bossRushIdx], worldW - 260, worldH * 0.5);
        }
      }
    }

    // Endless Survival Mode wave spawning
    if (currentLevel.type === 'endless' && spawnQueue.length === 0 && enemies.length === 0) {
      const clearedWave = waveIndex + 1;
      const bonus = 15 + clearedWave * 5;
      runCoins += bonus;
      endlessScore += clearedWave * 150;
      waveIndex++;
      const w = waveIndex + 1;

      if (w >= 10) unlockSkin('gold', 'Neon Gold');
      if (w >= 20) unlockSkin('crimson', 'Crimson Apex');
      if (w >= 30) unlockSkin('omega', 'Omega Chrome');
      if (w >= 10) grantAchievement('Wave 10 Survivor');
      if (w >= 20) grantAchievement('Wave 20 Legend');

      const pool = w <= 5
        ? ['scout', 'trooper', 'drone', 'workerBot']
        : w <= 10
          ? ['interceptor', 'flanker', 'weldingDrone', 'sniperDrone']
          : w <= 20
            ? ['suppressor', 'heavyLoader', 'securityMech', 'stealthAssassin', 'plasmaShooter']
            : ['heavyAssaultMech', 'tankBot', 'shieldGuardian', 'rocketBot', 'eliteHunter'];

      const count = 5 + Math.min(18, Math.floor(w * 1.4));
      for (let k = 0; k < count; k++) {
        spawnQueue.push(pool[Math.floor(Math.random() * pool.length)]);
      }
      if (w % 5 === 0) spawnQueue.push(w % 2 === 0 ? 'commanderGuard' : 'eliteHunter');
      if (w % 10 === 0) {
        const bosses = ['goliathBoss', 'commandUnit', 'eliteDefender', 'cyberMech', 'warlordX', 'omegaPrime'];
        const b = bosses[(Math.floor(w / 10) - 1) % bosses.length];
        spawnQueue.push(b);
      }

      showBanner(`WAVE ${clearedWave} CLEARED (+${bonus}c)! WAVE ${w} INCOMING!`, 2500);
      pickups.push(
        { x: worldW * 0.5 - 50, y: worldH * 0.5, type: 'hp', value: 50, color: '#00ff9d', life: 35 },
        { x: worldW * 0.5 + 50, y: worldH * 0.5, type: 'energy', value: 50, color: '#00f0ff', life: 35 },
        { x: worldW * 0.5, y: worldH * 0.5 + 55, type: Math.random() < 0.5 ? 'shield' : 'overcharge', value: 6, color: '#ffd166', life: 35 }
      );
    }

    // Level 9: Control Points & Sequential 3 Elite Commanders
    if (currentLevel.type === 'invasion') {
      structures.forEach((st) => {
        if (st.kind === 'controlPoint' && !st.captured && leader && !leader.dead) {
          if (Math.hypot(leader.x - st.x, leader.y - st.y) < st.radius + 10) {
            st.progress = Math.min(100, st.progress + dt * 32);
            if (st.progress >= 100) {
              st.captured = true;
              Audio.hackSuccess();
              squad.forEach((s) => { if (!s.dead) s.hp = Math.min(s.maxHp, s.hp + 40); });
              showBanner('STRATEGIC POINT CAPTURED! SQUAD HEALED!', 2200);
            }
          }
        }
      });

      const activeBossCount = enemies.filter((e) => e.isBoss).length;
      if (lv9BossStage === 0 && leader && (leader.x > 1380 || waveIndex >= 2)) {
        lv9BossStage = 1;
        spawnEnemy('titanMech', 1650, worldH * 0.5);
      } else if (lv9BossStage === 1 && activeBossCount === 0 && leader && (leader.x > 1860 || waveIndex >= 3)) {
        lv9BossStage = 2;
        spawnEnemy('phantomCommander', 2080, worldH * 0.5);
      } else if (lv9BossStage === 2 && activeBossCount === 0 && leader && (leader.x > 2240 || waveIndex >= 4)) {
        lv9BossStage = 3;
        spawnEnemy('warlordX', 2460, worldH * 0.5);
      }
    }

    // Level 8: Cameras, Hacking Terminal & Command Computer, Cyber Mech & Self-Destruct Escape
    if (currentLevel.type === 'hqInfiltration') {
      cameras.forEach((c) => {
        c.angle = c.baseAngle + Math.sin(elapsed * c.speed) * c.sweep;
        c.alertTimer = Math.max(0, c.alertTimer - dt);
        if (leader && !leader.dead && c.alertTimer <= 0) {
          const dist = Math.hypot(leader.x - c.x, leader.y - c.y);
          if (dist < c.range) {
            let diff = Math.atan2(leader.y - c.y, leader.x - c.x) - c.angle;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            if (Math.abs(diff) < 0.35) {
              c.alertTimer = 6.0;
              Audio.alarm();
              showBanner('SECURITY ALARM! REINFORCEMENTS INBOUND!', 2000);
              if (enemies.length < 14) {
                spawnEnemy('stealthAssassin', c.x + 30, c.y + 30);
                spawnEnemy('commanderGuard', c.x - 30, c.y + 40);
              }
            }
          }
        }
      });

      structures.forEach((st) => {
        if ((st.kind === 'terminal' || st.kind === 'commandComputer') && !st.hacked && !hackingTerminal && leader && !leader.dead) {
          if (Math.hypot(leader.x - st.x, leader.y - st.y) < st.radius + leader.radius + 18) {
            openHackMiniGame(st);
          }
        }
      });

      const secLeft = structures.filter((s) => s.kind === 'secSystem').length;
      const storageLeft = structures.filter((s) => s.kind === 'weaponStorage').length;
      const cmdPC = structures.find((s) => s.kind === 'commandComputer');
      const cmdHacked = cmdPC ? cmdPC.hacked : true;

      if (!cyberMechSpawned && leader && leader.x > 1860) {
        cyberMechSpawned = true;
        spawnEnemy('cyberMech', 2180, worldH * 0.5);
      }

      if (cyberMechSpawned && !bossRef && secLeft === 0 && storageLeft === 0 && cmdHacked && !escapeActive) {
        escapeActive = true;
        escapeCountdown = 40;
        if (escapeZone) escapeZone.active = true;
        Audio.alarm();
        showBanner('SELF-DESTRUCT INITIATED! ESCAPE TO EAST EXIT!', 3200);
      }

      if (escapeActive) {
        escapeCountdown = Math.max(0, escapeCountdown - dt);
      }
    }

    // Level 7: Comm Towers, Squad Revival, Extraction Countdown
    if (currentLevel.type === 'ambush') {
      structures.forEach((st) => {
        if (st.kind === 'commTower' && !st.activated && leader && !leader.dead) {
          if (Math.hypot(leader.x - st.x, leader.y - st.y) < st.radius + leader.radius + 16) {
            st.activated = true;
            Audio.hackSuccess();
            const online = structures.filter((s) => s.kind === 'commTower' && s.activated).length;
            showBanner(`COMM TOWER ACTIVATED (${online}/3)!`, 2000);
          }
        }
      });

      // Squadmate revival
      if (leader && !leader.dead) {
        squad.forEach((s) => {
          if (s.dead && Math.hypot(leader.x - s.x, leader.y - s.y) < 58) {
            s.reviveProgress = (s.reviveProgress || 0) + dt;
            if (s.reviveProgress >= 1.4) {
              s.dead = false;
              s.hp = Math.round(s.maxHp * 0.55);
              s.ammo = s.maxAmmo;
              s.reviveProgress = 0;
              Audio.heal();
              renderSquadHUD();
              addFloatText(s.x, s.y - 24, 'REVIVED!', '#00ff9d');
            }
          } else if (s.dead) {
            s.reviveProgress = 0;
          }
        });
      }

      const allWavesDone = waveIndex + 1 >= currentLevel.waves.length && spawnQueue.length === 0 && enemies.length === 0;
      const towersOnline = structures.filter((s) => s.kind === 'commTower' && s.activated).length;
      if (allWavesDone && towersOnline >= 3 && !escapeActive) {
        escapeActive = true;
        escapeCountdown = 35;
        if (escapeZone) escapeZone.active = true;
        Audio.hackSuccess();
        showBanner('ALL TOWERS ONLINE! REACH EXTRACTION ZONE!', 3000);
      }
      if (escapeActive) {
        escapeCountdown = Math.max(0, escapeCountdown - dt);
      }
    }

    // Level 6: Conveyor Belts, Crushers, Power Switch, Laser Traps, Guardian & Escape
    if (currentLevel.type === 'factoryRun') {
      // Conveyor belt push on squad & enemies
      conveyorBelts.forEach((b) => {
        squad.forEach((u) => {
          if (!u.dead && u.x > b.x && u.x < b.x + b.w && u.y > b.y && u.y < b.y + b.h) {
            u.x += b.vx * dt;
            u.y += b.vy * dt;
          }
        });
        enemies.forEach((e) => {
          if (e.x > b.x && e.x < b.x + b.w && e.y > b.y && e.y < b.y + b.h) {
            e.x += b.vx * dt;
            e.y += b.vy * dt;
          }
        });
      });

      // Industrial crushers
      crushers.forEach((cr) => {
        cr.active = (elapsed % cr.period) > (cr.period * 0.72);
        if (!cr.active) return;
        squad.forEach((u) => {
          if (!u.dead && !(u.laserCd > 0) && u.x > cr.x && u.x < cr.x + cr.w && u.y > cr.y && u.y < cr.y + cr.h) {
            u.laserCd = 0.6;
            damageSquadUnit(u, 22);
            cam.shake = Math.max(cam.shake, 5);
            explode(u.x, u.y, '#f59e0b', 10, 140);
          }
        });
      });

      // Power switch & laser traps
      structures.forEach((st) => {
        if (st.kind === 'powerSwitch' && !st.disabled && leader && !leader.dead) {
          if (Math.hypot(leader.x - st.x, leader.y - st.y) < st.radius + leader.radius + 14) {
            st.disabled = true;
            powerDisabled = true;
            Audio.hackSuccess();
            showBanner('FACTORY POWER DISABLED! LASER TRAPS OFFLINE!', 2600);
          }
        }
      });

      if (!powerDisabled) {
        laserTraps.forEach((tr) => {
          tr.active = (elapsed % tr.period) < (tr.period * 0.55);
          if (!tr.active) return;
          squad.forEach((u) => {
            if (u.dead || (u.laserCd && u.laserCd > 0)) return;
            const dx = tr.x2 - tr.x1;
            const dy = tr.y2 - tr.y1;
            const lenSq = dx * dx + dy * dy || 1;
            const t = Math.max(0, Math.min(1, ((u.x - tr.x1) * dx + (u.y - tr.y1) * dy) / lenSq));
            const px = tr.x1 + t * dx;
            const py = tr.y1 + t * dy;
            if (Math.hypot(u.x - px, u.y - py) < u.radius + 5) {
              u.laserCd = 0.55;
              damageSquadUnit(u, 15);
              explode(u.x, u.y, '#ff2a55', 8, 110);
            }
          });
        });
      } else {
        laserTraps.forEach((tr) => { tr.active = false; });
      }

      const machinesLeft = structures.filter((s) => s.kind === 'spawner').length;
      if (!guardianSpawned && leader && (leader.x > 1910 || (machinesLeft === 0 && powerDisabled))) {
        guardianSpawned = true;
        spawnEnemy('factoryGuardian', 2220, worldH * 0.5);
      }

      if (guardianSpawned && !bossRef && machinesLeft === 0 && powerDisabled && !escapeActive) {
        escapeActive = true;
        escapeCountdown = 30;
        if (escapeZone) escapeZone.active = true;
        Audio.hackSuccess();
        showBanner('FACTORY GUARDIAN DEFEATED! ESCAPE TO EAST EXIT!', 3000);
      }
      if (escapeActive) {
        escapeCountdown = Math.max(0, escapeCountdown - dt);
      }
    }

    // Level 5: Generators, Laser Traps, Shockwaves, Boss Intro & Escape
    if (currentLevel.type === 'megaBase') {
      const gensLeft = structures.filter((s) => s.kind === 'generator').length;
      if (bossRef) {
        const wasShielded = bossRef.shielded;
        bossRef.shielded = gensLeft > 0;
        if (wasShielded && !bossRef.shielded) {
          Audio.hackSuccess();
          showBanner('GENERATORS DESTROYED! MEGA DESTROYER SHIELD DOWN!', 2600);
        }
      }
      if (!bossIntroShown && leader && leader.x > 1590 && bossRef) {
        bossIntroShown = true;
        cam.shake = 10;
        Audio.bossAlert();
        showBanner('BOSS ARENA: MEGA DESTROYER ENGAGED!', 3000);
      }
      laserTraps.forEach((tr) => {
        tr.active = (elapsed % tr.period) < (tr.period * 0.55);
        if (!tr.active) return;
        squad.forEach((u) => {
          if (u.dead || (u.laserCd && u.laserCd > 0)) return;
          const dx = tr.x2 - tr.x1;
          const dy = tr.y2 - tr.y1;
          const lenSq = dx * dx + dy * dy || 1;
          const t = Math.max(0, Math.min(1, ((u.x - tr.x1) * dx + (u.y - tr.y1) * dy) / lenSq));
          const px = tr.x1 + t * dx;
          const py = tr.y1 + t * dy;
          if (Math.hypot(u.x - px, u.y - py) < u.radius + 5) {
            u.laserCd = 0.55;
            damageSquadUnit(u, 15);
            explode(u.x, u.y, '#ff2a55', 8, 110);
          }
        });
      });
      if (!bossRef && gensLeft === 0 && !escapeActive) {
        escapeActive = true;
        escapeCountdown = 30;
        if (escapeZone) escapeZone.active = true;
        Audio.alarm();
        showBanner('MEGA DESTROYER DEFEATED! ESCAPE TO EAST EXIT!', 3000);
      }
      if (escapeActive) {
        escapeCountdown = Math.max(0, escapeCountdown - dt);
      }
    }

    // Update ground shockwaves
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.radius += sw.speed * dt;
      sw.life -= dt;
      squad.forEach((u) => {
        if (!u.dead && !sw.hitSet.has(u) && Math.abs(Math.hypot(u.x - sw.x, u.y - sw.y) - sw.radius) < u.radius + 10) {
          sw.hitSet.add(u);
          damageSquadUnit(u, sw.damage);
        }
      });
      if (sw.life <= 0) shockwaves.splice(i, 1);
    }
    if (currentLevel.type === 'rescueFactory') {
      cameras.forEach((c) => {
        c.angle = c.baseAngle + Math.sin(elapsed * c.speed) * c.sweep;
        c.alertTimer = Math.max(0, c.alertTimer - dt);
        if (leader && !leader.dead && c.alertTimer <= 0) {
          const dist = Math.hypot(leader.x - c.x, leader.y - c.y);
          if (dist < c.range) {
            let diff = Math.atan2(leader.y - c.y, leader.x - c.x) - c.angle;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            if (Math.abs(diff) < 0.35) {
              c.alertTimer = 5.5;
              Audio.alarm();
              showBanner('CAMERA ALERT! SECURITY DRONE DEPLOYED!', 1800);
              if (enemies.length < 14) spawnEnemy('securityDrone', c.x, c.y + 30);
            }
          }
        }
      });

      laserTraps.forEach((tr) => {
        tr.active = (elapsed % tr.period) < (tr.period * 0.55);
        if (!tr.active) return;
        squad.forEach((u) => {
          if (u.dead || (u.laserCd && u.laserCd > 0)) return;
          const dx = tr.x2 - tr.x1;
          const dy = tr.y2 - tr.y1;
          const lenSq = dx * dx + dy * dy || 1;
          const t = Math.max(0, Math.min(1, ((u.x - tr.x1) * dx + (u.y - tr.y1) * dy) / lenSq));
          const px = tr.x1 + t * dx;
          const py = tr.y1 + t * dy;
          if (Math.hypot(u.x - px, u.y - py) < u.radius + 5) {
            u.laserCd = 0.55;
            damageSquadUnit(u, 15);
            explode(u.x, u.y, '#ff2a55', 8, 110);
          }
        });
      });

      structures.forEach((st) => {
        if (st.kind === 'terminal' && !st.hacked && !hackingTerminal && leader && !leader.dead) {
          if (Math.hypot(leader.x - st.x, leader.y - st.y) < st.radius + leader.radius + 18) {
            openHackMiniGame(st);
          }
        }
        if (st.kind === 'chamber') {
          if (st.unlocked && st.doorAnim < 1) {
            st.doorAnim = Math.min(1, st.doorAnim + dt * 1.8);
          }
          if (st.unlocked && !st.rescued && leader && !leader.dead) {
            if (Math.hypot(leader.x - st.x, leader.y - st.y) < st.radius + leader.radius + 26) {
              st.rescued = true;
              rescuedCount++;
              const rescuedBot = createSquadUnit(st.rescueBot, st.x, st.y);
              squad.push(rescuedBot);
              renderSquadHUD();
              Audio.hackSuccess();
              explode(st.x, st.y, '#10b981', 16, 150);
              showBanner(`RESCUED ${rescuedBot.name.toUpperCase()} (${rescuedCount}/5)!`, 2000);
            }
          }
        }
      });

      if (!eliteSpawned && leader && (leader.x > 1470 || rescuedCount >= 5)) {
        eliteSpawned = true;
        spawnEnemy('eliteDefender', 1780, worldH * 0.5);
      }

      if (eliteSpawned && !bossRef && rescuedCount >= 5 && !escapeActive) {
        escapeActive = true;
        if (escapeZone) escapeZone.active = true;
        Audio.alarm();
        showBanner('SELF-DESTRUCT ARMED! ESCAPE TO EAST EXIT!', 3200);
      }

      if (escapeActive) {
        escapeCountdown = Math.max(0, escapeCountdown - dt);
      }
    }

    // Camera smooth follow
    if (leader) {
      const targetCamX = leader.x - canvas.width / 2;
      const targetCamY = leader.y - canvas.height / 2;
      cam.x += (targetCamX - cam.x) * Math.min(1, dt * 8);
      cam.y += (targetCamY - cam.y) * Math.min(1, dt * 8);
      cam.x = Math.max(0, Math.min(Math.max(0, worldW - canvas.width), cam.x));
      cam.y = Math.max(0, Math.min(Math.max(0, worldH - canvas.height), cam.y));
    }

    // Update Enemies
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      e.fireCd = Math.max(0, e.fireCd - dt);
      e.specialCd = Math.max(0, e.specialCd - dt);
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      e.attackAnimTimer = Math.max(0, (e.attackAnimTimer || 0) - dt);
      e.damageAnimTimer = Math.max(0, (e.damageAnimTimer || 0) - dt);
      e.stunTimer = Math.max(0, e.stunTimer - dt);

      if (e.hp <= 0) {
        explode(e.x, e.y, e.color, e.isBoss ? 48 : 16, e.isBoss ? 280 : 180);
        Audio.explosion();
        cam.shake = Math.max(cam.shake, e.isBoss ? 12 : 3);
        kills++;
        if (window.RobotSquad.CombatFeedback) {
          const streak = window.RobotSquad.CombatFeedback.getStreakBanner(kills);
          if (streak && kills % 3 === 0) showBanner(streak.label, 1400);
        }
        runCoins += e.coins;
        runMats += e.mats;
        const activeUnit = squad[activeIdx];
        if (activeUnit && !activeUnit.dead && activeUnit.vampHeal) {
          activeUnit.hp = Math.min(activeUnit.maxHp, activeUnit.hp + activeUnit.vampHeal);
        }
        if (currentLevel.type === 'endless') {
          combo = Math.min(5, combo + 0.5);
          comboTimer = 3.5;
          endlessScore += Math.round((e.coins * 15) * combo);
          if (kills >= 50) grantAchievement('50 Endless Kills');
          if (combo >= 5) grantAchievement('Combo Master x5');
          if (e.isBoss) grantAchievement('Boss Slayer');
        }

        // Drop collectibles
        pickups.push({ x: e.x, y: e.y, type: 'coin', value: e.coins, color: '#ffd166', life: 16 });
        if (window.RobotSquad.LootSystem) {
          const drop = window.RobotSquad.LootSystem.rollDrop(e);
          if (drop) pickups.push({ x: e.x + 12, y: e.y, type: drop.type === 'health' ? 'hp' : drop.type, value: drop.value, color: drop.color, life: 14 });
        } else if (Math.random() < 0.35) {
          pickups.push({ x: e.x + 12, y: e.y, type: 'energy', value: 25, color: '#00f0ff', life: 14 });
        }
        if (Math.random() < 0.22) {
          pickups.push({ x: e.x - 12, y: e.y, type: 'hp', value: 30, color: '#00ff9d', life: 14 });
        }
        if (e.mats > 0) {
          pickups.push({ x: e.x, y: e.y + 12, type: 'mat', value: e.mats, color: '#b565ff', life: 18 });
        }

        if (e === bossRef) bossRef = null;
        enemies.splice(i, 1);
        continue;
      }

      if (e.stunTimer > 0) continue;

      // Pick target (nearest living squadmate or Core in defend mode)
      let target = null;
      let bestD = Infinity;
      squad.forEach((s) => {
        if (!s.dead) {
          const d = Math.hypot(s.x - e.x, s.y - e.y);
          if (d < bestD) { bestD = d; target = s; }
        }
      });
      if (core && Math.hypot(core.x - e.x, core.y - e.y) < bestD * 0.85) {
        target = core;
        bestD = Math.hypot(core.x - e.x, core.y - e.y);
      }
      if (!target) continue;

      const angle = Math.atan2(target.y - e.y, target.x - e.x);
      e.angle = angle;

      if (e.ai === 'chaser' || e.ai === 'bomber') {
        e.vx = Math.cos(angle) * e.speed;
        e.vy = Math.sin(angle) * e.speed;
        if (bestD < e.radius + target.radius + 8) {
          if (e.ai === 'bomber') {
            explode(e.x, e.y, '#f97316', 24, 240);
            Audio.explosion();
            if (target === core) core.hp -= e.damage;
            else damageSquadUnit(target, e.damage);
            enemies.splice(i, 1);
            continue;
          } else if (e.fireCd <= 0) {
            e.fireCd = e.fireRate;
            if (target === core) core.hp -= e.damage;
            else damageSquadUnit(target, e.damage);
          }
        }
      } else if (e.ai === 'kiter') {
        if (bestD > e.range * 0.85) {
          e.vx = Math.cos(angle) * e.speed;
          e.vy = Math.sin(angle) * e.speed;
        } else if (bestD < 260) {
          e.vx = -Math.cos(angle) * e.speed;
          e.vy = -Math.sin(angle) * e.speed;
        } else {
          e.vx *= 0.8;
          e.vy *= 0.8;
        }
        if (e.fireCd <= 0 && bestD < e.range) {
          e.fireCd = e.fireRate;
          projectiles.push({
            x: e.x, y: e.y,
            vx: Math.cos(angle) * 620, vy: Math.sin(angle) * 620,
            damage: e.damage, radius: 5, color: '#c084fc', rangeLeft: 620, isEnemy: true
          });
        }
      } else if (e.ai === 'turret') {
        e.vx = 0; e.vy = 0;
        if (e.fireCd <= 0 && bestD < e.range) {
          e.fireCd = e.fireRate;
          projectiles.push({
            x: e.x, y: e.y,
            vx: Math.cos(angle) * 440, vy: Math.sin(angle) * 440,
            damage: e.damage, radius: 5, color: '#ff2a55', rangeLeft: 480, isEnemy: true
          });
        }
      } else if (e.ai === 'interceptor') {
        // Fast flanking dasher that closes in and fires quick bolts
        const strafe = Math.sin(elapsed * 4 + i) * 0.65;
        e.vx = Math.cos(angle + strafe) * e.speed;
        e.vy = Math.sin(angle + strafe) * e.speed;
        if (e.fireCd <= 0 && bestD < e.range) {
          e.fireCd = e.fireRate;
          projectiles.push({
            x: e.x, y: e.y,
            vx: Math.cos(angle) * 480, vy: Math.sin(angle) * 480,
            damage: e.damage, radius: 4.5, color: '#ff5e3a', rangeLeft: 340, isEnemy: true
          });
        }
      } else if (e.ai === 'flanker') {
        // Agile lateral strafer firing 2-round angled bursts
        const sideDir = (i % 2 === 0 ? 1 : -1);
        if (bestD > e.range * 0.75) {
          e.vx = Math.cos(angle) * e.speed;
          e.vy = Math.sin(angle) * e.speed;
        } else {
          e.vx = Math.cos(angle + sideDir * Math.PI * 0.48) * e.speed;
          e.vy = Math.sin(angle + sideDir * Math.PI * 0.48) * e.speed;
        }
        if (e.fireCd <= 0 && bestD < e.range) {
          e.fireCd = e.fireRate;
          [-0.1, 0.1].forEach((off) => {
            const a = angle + off;
            projectiles.push({
              x: e.x, y: e.y,
              vx: Math.cos(a) * 430, vy: Math.sin(a) * 430,
              damage: e.damage, radius: 4.5, color: '#f43f8e', rangeLeft: 440, isEnemy: true
            });
          });
        }
      } else if (e.ai === 'securityDrone') {
        // Flying drone that weaves and fires fast plasma shots
        const hover = Math.sin(elapsed * 4.5 + i) * 0.5;
        if (bestD > 190) {
          e.vx = Math.cos(angle + hover) * e.speed;
          e.vy = Math.sin(angle + hover) * e.speed;
        } else {
          e.vx = Math.cos(angle + Math.PI / 2) * e.speed * 0.85;
          e.vy = Math.sin(angle + Math.PI / 2) * e.speed * 0.85;
        }
        if (e.fireCd <= 0 && bestD < e.range) {
          e.fireCd = e.fireRate;
          projectiles.push({
            x: e.x, y: e.y,
            vx: Math.cos(angle) * 440, vy: Math.sin(angle) * 440,
            damage: e.damage, radius: 4.5, color: '#38bdf8', rangeLeft: 380, isEnemy: true
          });
        }
      } else if (e.ai === 'hunterBot') {
        // Relentless chaser that pursues squad and deals melee pulse strikes
        e.vx = Math.cos(angle) * e.speed;
        e.vy = Math.sin(angle) * e.speed;
        if (bestD < e.radius + target.radius + 8 && e.fireCd <= 0) {
          e.fireCd = e.fireRate;
          if (target === core) core.hp -= e.damage;
          else damageSquadUnit(target, e.damage);
        }
      } else if (e.ai === 'guardBot') {
        // Patrols near spawn until player enters detection radius
        if (bestD < 380 || e.alerted) {
          e.alerted = true;
          if (bestD > 180) {
            e.vx = Math.cos(angle) * e.speed;
            e.vy = Math.sin(angle) * e.speed;
          } else {
            e.vx *= 0.8;
            e.vy *= 0.8;
          }
          if (e.fireCd <= 0 && bestD < e.range) {
            e.fireCd = e.fireRate;
            projectiles.push({
              x: e.x, y: e.y,
              vx: Math.cos(angle) * 410, vy: Math.sin(angle) * 410,
              damage: e.damage, radius: 5, color: '#f43f5e', rangeLeft: 420, isEnemy: true
            });
          }
        } else {
          e.vx = Math.cos(elapsed * 0.9 + i) * 45;
          e.vy = Math.sin(elapsed * 0.9 + i) * 45;
        }
      } else if (e.ai === 'explosiveBot') {
        // Prioritizes Core and detonates on contact
        const dest = core || target;
        const da = Math.atan2(dest.y - e.y, dest.x - e.x);
        const dd = Math.hypot(dest.x - e.x, dest.y - e.y);
        e.angle = da;
        e.vx = Math.cos(da) * e.speed;
        e.vy = Math.sin(da) * e.speed;
        if (dd < e.radius + dest.radius + 10) {
          explode(e.x, e.y, '#f97316', 28, 250);
          Audio.explosion();
          if (dest === core) damageCore(e.damage);
          else damageSquadUnit(dest, e.damage);
          enemies.splice(i, 1);
          continue;
        }
      } else if (e.ai === 'tankBot') {
        // Heavy armored bot firing dual heavy shells
        if (bestD > e.range * 0.72) {
          e.vx = Math.cos(angle) * e.speed;
          e.vy = Math.sin(angle) * e.speed;
        } else {
          e.vx *= 0.8;
          e.vy *= 0.8;
        }
        if (e.fireCd <= 0 && bestD < e.range) {
          e.fireCd = e.fireRate;
          [-0.12, 0.12].forEach((off) => {
            const a = angle + off;
            projectiles.push({
              x: e.x, y: e.y,
              vx: Math.cos(a) * 370, vy: Math.sin(a) * 370,
              damage: e.damage, radius: 6.5, color: '#ef4444', rangeLeft: 440, isEnemy: true
            });
          });
        }
      } else if (e.ai === 'swarmDrone') {
        // Fast group flyer that weaves and fires light bolts
        const weave = Math.sin(elapsed * 5 + i) * 0.45;
        e.vx = Math.cos(angle + weave) * e.speed;
        e.vy = Math.sin(angle + weave) * e.speed;
        if (e.fireCd <= 0 && bestD < e.range) {
          e.fireCd = e.fireRate;
          projectiles.push({
            x: e.x, y: e.y,
            vx: Math.cos(angle) * 430, vy: Math.sin(angle) * 430,
            damage: e.damage, radius: 4, color: '#38bdf8', rangeLeft: 320, isEnemy: true
          });
        }
      } else if (e.ai === 'hackerBot') {
        // Targets active defensive turrets to disable them, else attacks squad
        let nearTurret = null, td = Infinity;
        allyTurrets.forEach((t) => {
          if (t.disabledTimer <= 0) {
            const d = Math.hypot(t.x - e.x, t.y - e.y);
            if (d < td) { td = d; nearTurret = t; }
          }
        });
        if (nearTurret) {
          const ta = Math.atan2(nearTurret.y - e.y, nearTurret.x - e.x);
          e.angle = ta;
          if (td > 90) {
            e.vx = Math.cos(ta) * e.speed;
            e.vy = Math.sin(ta) * e.speed;
          } else {
            e.vx *= 0.8; e.vy *= 0.8;
            if (e.fireCd <= 0) {
              e.fireCd = 2.0;
              nearTurret.disabledTimer = 5.5;
              Audio.alarm();
              explode(nearTurret.x, nearTurret.y, '#a855f7', 10, 120);
            }
          }
        } else {
          if (bestD > e.range * 0.8) {
            e.vx = Math.cos(angle) * e.speed;
            e.vy = Math.sin(angle) * e.speed;
          } else {
            e.vx *= 0.8; e.vy *= 0.8;
          }
          if (e.fireCd <= 0 && bestD < e.range) {
            e.fireCd = e.fireRate;
            projectiles.push({
              x: e.x, y: e.y,
              vx: Math.cos(angle) * 410, vy: Math.sin(angle) * 410,
              damage: e.damage, radius: 5, color: '#a855f7', rangeLeft: 360, isEnemy: true
            });
          }
        }
      } else if (e.ai === 'commanderBot') {
        // Level 4 Final Boss: 4-way aimed spread + 12-way radial pulse + swarm summon
        if (bestD > 240) {
          e.vx = Math.cos(angle) * e.speed;
          e.vy = Math.sin(angle) * e.speed;
        } else {
          e.vx = Math.cos(angle + Math.PI / 2) * e.speed * 0.8;
          e.vy = Math.sin(angle + Math.PI / 2) * e.speed * 0.8;
        }
        if (e.fireCd <= 0) {
          e.fireCd = e.fireRate;
          [-0.22, -0.07, 0.07, 0.22].forEach((off) => {
            const a = angle + off;
            projectiles.push({
              x: e.x, y: e.y,
              vx: Math.cos(a) * 460, vy: Math.sin(a) * 460,
              damage: e.damage, radius: 6, color: '#ff0044', rangeLeft: 560, isEnemy: true
            });
          });
        }
        if (e.specialCd <= 0) {
          e.specialCd = 4.4;
          for (let k = 0; k < 12; k++) {
            const a = (k / 12) * Math.PI * 2 + elapsed;
            projectiles.push({
              x: e.x, y: e.y,
              vx: Math.cos(a) * 340, vy: Math.sin(a) * 340,
              damage: e.damage * 0.85, radius: 5.5, color: '#f97316', rangeLeft: 500, isEnemy: true
            });
          }
          if (enemies.length < 6) spawnEnemy('swarmDrone', e.x + 45, e.y);
        }
      } else if (e.ai === 'multiPhaseBoss' || e.ai === 'godMachine') {
        const isGod = e.ai === 'godMachine';
        const hpRatio = e.hp / e.maxHp;
        const nextPhase = isGod
          ? (hpRatio > 0.75 ? 1 : hpRatio > 0.50 ? 2 : hpRatio > 0.25 ? 3 : 4)
          : (hpRatio > 0.66 ? 1 : hpRatio > 0.33 ? 2 : 3);
        if (nextPhase !== e.phase) {
          e.phase = nextPhase;
          cam.shake = 12;
          Audio.bossAlert();
          if ((isGod && e.phase === 4) || (!isGod && e.phase === 3)) {
            e.weakPointExposed = true;
            showBanner(`${e.name}: FINAL PHASE — WEAK POINT EXPOSED!`, 2800);
          } else {
            showBanner(`${e.name}: PHASE ${e.phase} ENGAGED!`, 2400);
          }
        }
        const spdMult = 1 + (e.phase - 1) * 0.2;
        if (bestD > 250) {
          e.vx = Math.cos(angle) * e.speed * spdMult;
          e.vy = Math.sin(angle) * e.speed * spdMult;
        } else {
          e.vx = Math.cos(angle + Math.PI / 2) * e.speed * spdMult * 0.85;
          e.vy = Math.sin(angle + Math.PI / 2) * e.speed * spdMult * 0.85;
        }
        if (e.fireCd <= 0) {
          e.fireCd = Math.max(0.5, e.fireRate - (e.phase - 1) * 0.1);
          const offs = e.phase === 1 ? [-0.16, 0, 0.16] : [-0.28, -0.14, 0, 0.14, 0.28];
          offs.forEach((off) => {
            const a = angle + off;
            projectiles.push({
              x: e.x, y: e.y,
              vx: Math.cos(a) * 490, vy: Math.sin(a) * 490,
              damage: e.damage, radius: 6.5, color: e.color, rangeLeft: 660, isEnemy: true
            });
          });
        }
        if (e.specialCd <= 0) {
          e.specialCd = Math.max(2.6, 4.0 - (e.phase - 1) * 0.4);
          shockwaves.push({ x: e.x, y: e.y, radius: 32, speed: 280, life: 1.35, maxLife: 1.35, damage: 24, color: e.color, hitSet: new Set() });
          const ring = isGod ? 16 : 10;
          for (let k = 0; k < ring; k++) {
            const a = (k / ring) * Math.PI * 2 + elapsed * 2;
            projectiles.push({
              x: e.x, y: e.y,
              vx: Math.cos(a) * 370, vy: Math.sin(a) * 370,
              damage: e.damage * 0.85, radius: 6, color: '#ffd166', rangeLeft: 580, isEnemy: true
            });
          }
        }
      } else if (e.ai === 'omegaPrime') {
        // Level 10 Final Boss: 4 Unique Combat Phases
        const hpRatio = e.hp / e.maxHp;
        const nextPhase = hpRatio > 0.75 ? 1 : hpRatio > 0.50 ? 2 : hpRatio > 0.25 ? 3 : 4;
        if (nextPhase !== e.phase) {
          e.phase = nextPhase;
          cam.shake = 12;
          Audio.bossAlert();
          if (e.phase === 4) {
            e.radius = 56;
            e.weakPointExposed = true;
            showBanner('OMEGA PRIME: PHASE 4 FINAL FORM — WEAK POINT EXPOSED!', 3000);
          } else {
            const labels = { 2: 'PHASE 2: ATTACK MODE!', 3: 'PHASE 3: RAGE MODE!' };
            showBanner(`OMEGA PRIME: ${labels[e.phase]}`, 2600);
          }
        }

        if (!bossIntroShown && e.shielded && bestD > 600) {
          e.vx = 0; e.vy = 0;
        } else {
          const spdMult = e.phase === 1 ? 1 : e.phase === 2 ? 1.2 : e.phase === 3 ? 1.45 : 1.55;
          if (bestD > 250) {
            e.vx = Math.cos(angle) * e.speed * spdMult;
            e.vy = Math.sin(angle) * e.speed * spdMult;
          } else {
            e.vx = Math.cos(angle + Math.PI / 2) * e.speed * spdMult * 0.85;
            e.vy = Math.sin(angle + Math.PI / 2) * e.speed * spdMult * 0.85;
          }

          if (e.fireCd <= 0) {
            e.fireCd = e.phase >= 3 ? 0.58 : e.fireRate;
            const offs = e.phase === 1 ? [-0.16, 0, 0.16] : [-0.28, -0.14, 0, 0.14, 0.28];
            offs.forEach((off) => {
              const a = angle + off;
              projectiles.push({
                x: e.x, y: e.y,
                vx: Math.cos(a) * 500, vy: Math.sin(a) * 500,
                damage: e.damage, radius: 6.5, color: e.phase === 4 ? '#ffd166' : '#ff0044', rangeLeft: 660, isEnemy: true
              });
            });
          }

          if (e.specialCd <= 0) {
            e.specialCd = e.phase >= 3 ? 3.0 : 4.0;
            if (e.phase === 1) {
              shockwaves.push({ x: e.x, y: e.y, radius: 32, speed: 260, life: 1.35, maxLife: 1.35, damage: 24, color: '#ff0044', hitSet: new Set() });
              if (enemies.length < 6) spawnEnemy('securityDrone', e.x - 50, e.y);
            } else if (e.phase === 2) {
              for (let k = 0; k < 10; k++) {
                const a = (k / 10) * Math.PI * 2 + elapsed * 1.8;
                projectiles.push({
                  x: e.x, y: e.y,
                  vx: Math.cos(a) * 360, vy: Math.sin(a) * 360,
                  damage: e.damage * 0.85, radius: 6, color: '#f97316', rangeLeft: 560, isEnemy: true
                });
              }
            } else {
              // Phase 3 & 4: Simultaneous shockwave + 14-way energy explosion
              shockwaves.push({ x: e.x, y: e.y, radius: 36, speed: 300, life: 1.4, maxLife: 1.4, damage: 26, color: e.phase === 4 ? '#ffd166' : '#ff0044', hitSet: new Set() });
              for (let k = 0; k < 14; k++) {
                const a = (k / 14) * Math.PI * 2 + elapsed * 2.4;
                projectiles.push({
                  x: e.x, y: e.y,
                  vx: Math.cos(a) * 380, vy: Math.sin(a) * 380,
                  damage: e.damage * 0.9, radius: 6.5, color: e.phase === 4 ? '#ffd166' : '#ff2a55', rangeLeft: 600, isEnemy: true
                });
              }
            }
          }
        }
      } else if (e.ai === 'titanMech') {
        // Boss 1: Heavy armor + massive ground shockwaves + dual cannons
        if (bestD > 220) {
          e.vx = Math.cos(angle) * e.speed;
          e.vy = Math.sin(angle) * e.speed;
        } else {
          e.vx *= 0.8; e.vy *= 0.8;
        }
        if (e.fireCd <= 0) {
          e.fireCd = e.fireRate;
          [-0.14, 0.14].forEach((off) => {
            const a = angle + off;
            projectiles.push({
              x: e.x, y: e.y,
              vx: Math.cos(a) * 430, vy: Math.sin(a) * 430,
              damage: e.damage, radius: 7, color: '#f97316', rangeLeft: 520, isEnemy: true
            });
          });
        }
        if (e.specialCd <= 0) {
          e.specialCd = 3.8;
          cam.shake = Math.max(cam.shake, 7);
          shockwaves.push({ x: e.x, y: e.y, radius: 30, speed: 260, life: 1.35, maxLife: 1.35, damage: 24, color: '#f97316', hitSet: new Set() });
        }
      } else if (e.ai === 'phantomCommander') {
        // Boss 2: Teleportation, stealth attacks & drone summoning
        e.stealthed = (elapsed % 5.0) < 1.5;
        e.vx = Math.cos(angle + Math.PI / 3) * e.speed;
        e.vy = Math.sin(angle + Math.PI / 3) * e.speed;
        if (e.fireCd <= 0) {
          e.fireCd = e.fireRate;
          [-0.2, 0, 0.2].forEach((off) => {
            const a = angle + off;
            projectiles.push({
              x: e.x, y: e.y,
              vx: Math.cos(a) * 480, vy: Math.sin(a) * 480,
              damage: e.damage, radius: 5.5, color: '#c084fc', rangeLeft: 560, isEnemy: true
            });
          });
        }
        if (e.specialCd <= 0) {
          e.specialCd = 4.5;
          const tpA = Math.random() * Math.PI * 2;
          e.x = Math.max(80, Math.min(worldW - 80, target.x + Math.cos(tpA) * 260));
          e.y = Math.max(80, Math.min(worldH - 80, target.y + Math.sin(tpA) * 260));
          explode(e.x, e.y, '#c084fc', 16, 160);
          if (enemies.length < 7) spawnEnemy('stealthDrone', e.x + 40, e.y);
        }
      } else if (e.ai === 'warlordX') {
        // Boss 3: Multiple weapon systems, missiles & 3 combat phases
        const hpRatio = e.hp / e.maxHp;
        const nextPhase = hpRatio > 0.66 ? 1 : hpRatio > 0.33 ? 2 : 3;
        if (nextPhase !== e.phase) {
          e.phase = nextPhase;
          cam.shake = 10;
          Audio.bossAlert();
          showBanner(`WARLORD X: PHASE ${e.phase} ENGAGED!`, 2400);
        }
        const spdMult = e.phase === 1 ? 1 : e.phase === 2 ? 1.25 : 1.45;
        if (bestD > 250) {
          e.vx = Math.cos(angle) * e.speed * spdMult;
          e.vy = Math.sin(angle) * e.speed * spdMult;
        } else {
          e.vx = Math.cos(angle + Math.PI / 2) * e.speed * spdMult * 0.8;
          e.vy = Math.sin(angle + Math.PI / 2) * e.speed * spdMult * 0.8;
        }
        if (e.fireCd <= 0) {
          e.fireCd = e.phase === 3 ? 0.62 : e.fireRate;
          const offs = e.phase === 1 ? [-0.18, 0, 0.18] : [-0.28, -0.14, 0, 0.14, 0.28];
          offs.forEach((off) => {
            const a = angle + off;
            projectiles.push({
              x: e.x, y: e.y,
              vx: Math.cos(a) * 480, vy: Math.sin(a) * 480,
              damage: e.damage, radius: 6.5, color: '#ff0044', rangeLeft: 620, isEnemy: true
            });
          });
        }
        if (e.specialCd <= 0) {
          e.specialCd = e.phase === 3 ? 3.2 : 4.0;
          for (let k = 0; k < 12; k++) {
            const a = (k / 12) * Math.PI * 2 + elapsed;
            projectiles.push({
              x: e.x, y: e.y,
              vx: Math.cos(a) * 360, vy: Math.sin(a) * 360,
              damage: e.damage * 0.9, radius: 6, color: '#f97316', rangeLeft: 540, isEnemy: true
            });
          }
        }
      } else if (e.ai === 'shieldGuardian') {
        // Defensive guardian with periodic shield & dual bolts
        e.shielded = (elapsed % 5.0) < 1.6;
        if (bestD > e.range * 0.72) {
          e.vx = Math.cos(angle) * e.speed;
          e.vy = Math.sin(angle) * e.speed;
        } else {
          e.vx *= 0.8; e.vy *= 0.8;
        }
        if (e.fireCd <= 0 && bestD < e.range) {
          e.fireCd = e.fireRate;
          [-0.1, 0.1].forEach((off) => {
            const a = angle + off;
            projectiles.push({
              x: e.x, y: e.y,
              vx: Math.cos(a) * 420, vy: Math.sin(a) * 420,
              damage: e.damage, radius: 5.5, color: '#60a5fa', rangeLeft: 420, isEnemy: true
            });
          });
        }
      } else if (e.ai === 'cyberMech') {
        // Level 8 Mini-Boss: 4-bolt aimed spread + radial pulse + shockwave
        if (bestD > 235) {
          e.vx = Math.cos(angle) * e.speed;
          e.vy = Math.sin(angle) * e.speed;
        } else {
          e.vx = Math.cos(angle + Math.PI / 2) * e.speed * 0.85;
          e.vy = Math.sin(angle + Math.PI / 2) * e.speed * 0.85;
        }
        if (e.fireCd <= 0) {
          e.fireCd = e.fireRate;
          [-0.22, -0.07, 0.07, 0.22].forEach((off) => {
            const a = angle + off;
            projectiles.push({
              x: e.x, y: e.y,
              vx: Math.cos(a) * 470, vy: Math.sin(a) * 470,
              damage: e.damage, radius: 6, color: '#ff0044', rangeLeft: 580, isEnemy: true
            });
          });
        }
        if (e.specialCd <= 0) {
          e.specialCd = 3.9;
          shockwaves.push({ x: e.x, y: e.y, radius: 30, speed: 250, life: 1.25, maxLife: 1.25, damage: 22, color: '#ff0044', hitSet: new Set() });
          for (let k = 0; k < 10; k++) {
            const a = (k / 10) * Math.PI * 2 + elapsed;
            projectiles.push({
              x: e.x, y: e.y,
              vx: Math.cos(a) * 350, vy: Math.sin(a) * 350,
              damage: e.damage * 0.85, radius: 5.5, color: '#f97316', rangeLeft: 500, isEnemy: true
            });
          }
        }
      } else if (e.ai === 'rocketBot') {
        // Long-range explosive rocket attacker
        if (bestD > e.range * 0.85) {
          e.vx = Math.cos(angle) * e.speed;
          e.vy = Math.sin(angle) * e.speed;
        } else if (bestD < 240) {
          e.vx = -Math.cos(angle) * e.speed * 0.7;
          e.vy = -Math.sin(angle) * e.speed * 0.7;
        } else {
          e.vx *= 0.8; e.vy *= 0.8;
        }
        if (e.fireCd <= 0 && bestD < e.range) {
          e.fireCd = e.fireRate;
          projectiles.push({
            x: e.x, y: e.y,
            vx: Math.cos(angle) * 350, vy: Math.sin(angle) * 350,
            damage: e.damage, radius: 7, color: '#f97316', rangeLeft: 560, isEnemy: true
          });
        }
      } else if (e.ai === 'stealthDrone') {
        // Briefly turns invisible, then decloaks to fire
        e.stealthed = (elapsed % 4.5) < 2.1;
        e.vx = Math.cos(angle + Math.sin(elapsed * 3 + i) * 0.4) * e.speed;
        e.vy = Math.sin(angle + Math.sin(elapsed * 3 + i) * 0.4) * e.speed;
        if (!e.stealthed && e.fireCd <= 0 && bestD < e.range) {
          e.fireCd = e.fireRate;
          projectiles.push({
            x: e.x, y: e.y,
            vx: Math.cos(angle) * 450, vy: Math.sin(angle) * 450,
            damage: e.damage, radius: 4.5, color: '#818cf8', rangeLeft: 380, isEnemy: true
          });
        }
      } else if (e.ai === 'eliteHunter') {
        // Relentlessly tracks player with 3-bolt bursts
        e.vx = Math.cos(angle) * e.speed;
        e.vy = Math.sin(angle) * e.speed;
        if (e.fireCd <= 0 && bestD < e.range) {
          e.fireCd = e.fireRate;
          [-0.14, 0, 0.14].forEach((off) => {
            const a = angle + off;
            projectiles.push({
              x: e.x, y: e.y,
              vx: Math.cos(a) * 470, vy: Math.sin(a) * 470,
              damage: e.damage, radius: 5, color: '#ff2a55', rangeLeft: 480, isEnemy: true
            });
          });
        }
      } else if (e.ai === 'factoryGuardian') {
        // Level 6 Mini-Boss: 3-bolt burst + 10-way radial pulse + worker summon
        if (bestD > 230) {
          e.vx = Math.cos(angle) * e.speed;
          e.vy = Math.sin(angle) * e.speed;
        } else {
          e.vx = Math.cos(angle + Math.PI / 2) * e.speed * 0.85;
          e.vy = Math.sin(angle + Math.PI / 2) * e.speed * 0.85;
        }
        if (e.fireCd <= 0) {
          e.fireCd = e.fireRate;
          [-0.18, 0, 0.18].forEach((off) => {
            const a = angle + off;
            projectiles.push({
              x: e.x, y: e.y,
              vx: Math.cos(a) * 450, vy: Math.sin(a) * 450,
              damage: e.damage, radius: 6, color: '#ff2a55', rangeLeft: 560, isEnemy: true
            });
          });
        }
        if (e.specialCd <= 0) {
          e.specialCd = 4.2;
          for (let k = 0; k < 10; k++) {
            const a = (k / 10) * Math.PI * 2 + elapsed;
            projectiles.push({
              x: e.x, y: e.y,
              vx: Math.cos(a) * 330, vy: Math.sin(a) * 330,
              damage: e.damage * 0.85, radius: 5.5, color: '#f97316', rangeLeft: 480, isEnemy: true
            });
          }
          if (enemies.length < 5) spawnEnemy('workerBot', e.x - 45, e.y);
        }
      } else if (e.ai === 'megaDestroyerLv5') {
        // Level 5 Boss: 3 Phases based on HP ratio
        const hpRatio = e.hp / e.maxHp;
        const nextPhase = hpRatio > 0.66 ? 1 : hpRatio > 0.33 ? 2 : 3;
        if (nextPhase !== e.phase) {
          e.phase = nextPhase;
          cam.shake = 10;
          Audio.bossAlert();
          showBanner(e.phase === 2 ? 'MEGA DESTROYER: PHASE 2 OVERCLOCK!' : 'MEGA DESTROYER: PHASE 3 RAGE MODE!', 2600);
        }

        // Wait inside Boss Arena until squad approaches or generators are down
        if (!bossIntroShown && e.shielded && bestD > 560) {
          e.vx = 0; e.vy = 0;
        } else {
          const spdMult = e.phase === 1 ? 1 : e.phase === 2 ? 1.35 : 1.55;
          if (bestD > 250) {
            e.vx = Math.cos(angle) * e.speed * spdMult;
            e.vy = Math.sin(angle) * e.speed * spdMult;
          } else {
            e.vx = Math.cos(angle + Math.PI / 2) * e.speed * spdMult * 0.8;
            e.vy = Math.sin(angle + Math.PI / 2) * e.speed * spdMult * 0.8;
          }

          if (e.fireCd <= 0) {
            e.fireCd = e.phase === 3 ? 0.65 : e.phase === 2 ? 0.8 : e.fireRate;
            const offsets = e.phase === 1 ? [-0.16, 0, 0.16] : [-0.28, -0.14, 0, 0.14, 0.28];
            offsets.forEach((off) => {
              const a = angle + off;
              projectiles.push({
                x: e.x, y: e.y,
                vx: Math.cos(a) * 470, vy: Math.sin(a) * 470,
                damage: e.damage, radius: 6.5, color: '#ff0044', rangeLeft: 620, isEnemy: true
              });
            });
          }

          if (e.specialCd <= 0) {
            e.specialCd = e.phase === 3 ? 3.2 : 4.2;
            if (e.phase === 1) {
              // Ground shockwave + drone summon
              shockwaves.push({ x: e.x, y: e.y, radius: 30, speed: 240, life: 1.3, maxLife: 1.3, damage: 22, color: '#ff2a55', hitSet: new Set() });
              if (enemies.length < 5) spawnEnemy('swarmDrone', e.x - 50, e.y);
            } else if (e.phase === 2) {
              // Explosive missile barrage
              for (let m = -1; m <= 1; m++) {
                const a = angle + m * 0.35;
                projectiles.push({
                  x: e.x, y: e.y,
                  vx: Math.cos(a) * 340, vy: Math.sin(a) * 340,
                  damage: e.damage * 1.2, radius: 8, color: '#f97316', rangeLeft: 600, isEnemy: true
                });
              }
            } else {
              // Phase 3 Rage: Powerful rotating spiral energy attack
              for (let k = 0; k < 14; k++) {
                const a = (k / 14) * Math.PI * 2 + elapsed * 2.2;
                projectiles.push({
                  x: e.x, y: e.y,
                  vx: Math.cos(a) * 360, vy: Math.sin(a) * 360,
                  damage: e.damage * 0.9, radius: 6, color: '#ffd166', rangeLeft: 560, isEnemy: true
                });
              }
            }
          }
        }
      } else if (e.ai === 'eliteDefender') {
        // Level 3 Mini-Boss: 4-way burst + radial shockwave
        if (bestD > 220) {
          e.vx = Math.cos(angle) * e.speed;
          e.vy = Math.sin(angle) * e.speed;
        } else {
          e.vx = Math.cos(angle + Math.PI / 2) * e.speed * 0.85;
          e.vy = Math.sin(angle + Math.PI / 2) * e.speed * 0.85;
        }
        if (e.fireCd <= 0) {
          e.fireCd = e.fireRate;
          [-0.22, -0.07, 0.07, 0.22].forEach((off) => {
            const a = angle + off;
            projectiles.push({
              x: e.x, y: e.y,
              vx: Math.cos(a) * 460, vy: Math.sin(a) * 460,
              damage: e.damage, radius: 6, color: '#ff1e56', rangeLeft: 560, isEnemy: true
            });
          });
        }
        if (e.specialCd <= 0) {
          e.specialCd = 4.0;
          for (let k = 0; k < 10; k++) {
            const a = (k / 10) * Math.PI * 2 + elapsed;
            projectiles.push({
              x: e.x, y: e.y,
              vx: Math.cos(a) * 340, vy: Math.sin(a) * 340,
              damage: e.damage * 0.85, radius: 5.5, color: '#f97316', rangeLeft: 500, isEnemy: true
            });
          }
        }
      } else if (e.ai === 'commandBoss') {
        // Level 2 Mini-Boss: agile strafe + 3-bolt aimed burst + radial pulse
        if (bestD > 230) {
          e.vx = Math.cos(angle) * e.speed;
          e.vy = Math.sin(angle) * e.speed;
        } else {
          e.vx = Math.cos(angle + Math.PI / 2) * e.speed * 0.85;
          e.vy = Math.sin(angle + Math.PI / 2) * e.speed * 0.85;
        }
        if (e.fireCd <= 0) {
          e.fireCd = e.fireRate;
          [-0.18, 0, 0.18].forEach((off) => {
            const a = angle + off;
            projectiles.push({
              x: e.x, y: e.y,
              vx: Math.cos(a) * 450, vy: Math.sin(a) * 450,
              damage: e.damage, radius: 6, color: '#ff2a55', rangeLeft: 560, isEnemy: true
            });
          });
        }
        if (e.specialCd <= 0) {
          e.specialCd = 4.2;
          for (let k = 0; k < 8; k++) {
            const a = (k / 8) * Math.PI * 2 + elapsed;
            projectiles.push({
              x: e.x, y: e.y,
              vx: Math.cos(a) * 340, vy: Math.sin(a) * 340,
              damage: e.damage * 0.85, radius: 5.5, color: '#f59e0b', rangeLeft: 480, isEnemy: true
            });
          }
        }
      } else if (e.ai === 'boss1' || e.ai === 'boss2') {
        if (bestD > 240) {
          e.vx = Math.cos(angle) * e.speed;
          e.vy = Math.sin(angle) * e.speed;
        } else {
          e.vx = Math.cos(angle + Math.PI / 2) * e.speed * 0.7;
          e.vy = Math.sin(angle + Math.PI / 2) * e.speed * 0.7;
        }
        if (e.fireCd <= 0) {
          e.fireCd = e.fireRate;
          const count = e.ai === 'boss2' ? 5 : 3;
          const half = (count - 1) / 2;
          for (let k = -half; k <= half; k++) {
            const a = angle + k * 0.2;
            projectiles.push({
              x: e.x, y: e.y,
              vx: Math.cos(a) * 420, vy: Math.sin(a) * 420,
              damage: e.damage, radius: 6.5, color: '#ff2a55', rangeLeft: 640, isEnemy: true
            });
          }
        }
        if (e.specialCd <= 0) {
          e.specialCd = e.ai === 'boss2' ? 3.8 : 5.0;
          const ringCount = e.ai === 'boss2' ? 14 : 10;
          for (let k = 0; k < ringCount; k++) {
            const a = (k / ringCount) * Math.PI * 2 + elapsed;
            projectiles.push({
              x: e.x, y: e.y,
              vx: Math.cos(a) * 320, vy: Math.sin(a) * 320,
              damage: e.damage * 0.85, radius: 6, color: '#f97316', rangeLeft: 560, isEnemy: true
            });
          }
          if (e.ai === 'boss2' && enemies.length < 5) {
            spawnEnemy('scout', e.x + 55, e.y);
            spawnEnemy('scout', e.x - 55, e.y);
          }
        }
      } else {
        // shooter / heavy
        if (bestD > e.range * 0.75) {
          e.vx = Math.cos(angle) * e.speed;
          e.vy = Math.sin(angle) * e.speed;
        } else {
          e.vx *= 0.8;
          e.vy *= 0.8;
        }
        if (e.fireCd <= 0 && bestD < e.range) {
          e.fireCd = e.fireRate;
          const shots = e.ai === 'heavy' ? [-0.18, 0, 0.18] : [0];
          shots.forEach((off) => {
            const a = angle + off;
            projectiles.push({
              x: e.x, y: e.y,
              vx: Math.cos(a) * 390, vy: Math.sin(a) * 390,
              damage: e.damage, radius: 5, color: '#ff2a55', rangeLeft: 460, isEnemy: true
            });
          });
        }
      }

      e.x += e.vx * dt;
      e.y += e.vy * dt;
      e.x = Math.max(e.radius + 10, Math.min(worldW - e.radius - 10, e.x));
      e.y = Math.max(e.radius + 10, Math.min(worldH - e.radius - 10, e.y));
      obstacles.forEach((o) => circleRectResolve(e, o));
    }

    // Update Projectiles
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i];

      // Homing missiles
      if (p.homing && !p.isEnemy && enemies.length > 0) {
        let near = null, bd = 320;
        enemies.forEach((e) => {
          const d = Math.hypot(e.x - p.x, e.y - p.y);
          if (d < bd) { bd = d; near = e; }
        });
        if (near) {
          const desired = Math.atan2(near.y - p.y, near.x - p.x);
          const spd = Math.hypot(p.vx, p.vy);
          const cur = Math.atan2(p.vy, p.vx);
          let diff = desired - cur;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const nextA = cur + diff * Math.min(1, dt * 6);
          p.vx = Math.cos(nextA) * spd;
          p.vy = Math.sin(nextA) * spd;
        }
      }

      const stepX = p.vx * dt;
      const stepY = p.vy * dt;
      p.x += stepX;
      p.y += stepY;
      p.rangeLeft -= Math.hypot(stepX, stepY);

      if (p.rangeLeft <= 0 || p.x < 0 || p.x > worldW || p.y < 0 || p.y > worldH) {
        projectiles.splice(i, 1);
        continue;
      }

      // Obstacle hit
      let hitWall = false;
      for (const o of obstacles) {
        if (p.x > o.x && p.x < o.x + o.w && p.y > o.y && p.y < o.y + o.h) {
          hitWall = true;
          break;
        }
      }
      if (hitWall) {
        explode(p.x, p.y, p.color, 5, 80);
        projectiles.splice(i, 1);
        continue;
      }

      if (p.isEnemy) {
        let consumed = false;
        for (const s of squad) {
          if (!s.dead && Math.hypot(p.x - s.x, p.y - s.y) < p.radius + s.radius) {
            damageSquadUnit(s, p.damage);
            consumed = true;
            break;
          }
        }
        if (!consumed && core && Math.hypot(p.x - core.x, p.y - core.y) < p.radius + core.radius) {
          damageCore(p.damage);
          consumed = true;
        }
        if (consumed) {
          explode(p.x, p.y, p.color, 6, 90);
          projectiles.splice(i, 1);
        }
      } else {
        let consumed = false;
        for (const e of enemies) {
          if (Math.hypot(p.x - e.x, p.y - e.y) < p.radius + e.radius) {
            damageEnemy(e, p.damage);
            if (p.aoe) {
              explode(p.x, p.y, p.color, 12, 160);
              enemies.forEach((other) => {
                if (other !== e && Math.hypot(other.x - p.x, other.y - p.y) < p.aoe) {
                  damageEnemy(other, p.damage * 0.65);
                }
              });
            }
            if (p.pierce > 0) {
              p.pierce--;
            } else {
              consumed = true;
              break;
            }
          }
        }
        if (!consumed) {
          for (let si = structures.length - 1; si >= 0; si--) {
            const st = structures[si];
            if (Math.hypot(p.x - st.x, p.y - st.y) < p.radius + st.radius) {
              st.hp -= p.damage;
              explode(p.x, p.y, p.color, 5, 80);
              if (st.hp <= 0) {
                explode(st.x, st.y, st.kind === 'cage' ? '#10b981' : '#ff2a55', 26, 220);
                Audio.explosion();
                if (st.kind === 'barrel') {
                  cam.shake = Math.max(cam.shake, 8);
                  explode(st.x, st.y, '#f97316', 32, 260);
                  enemies.forEach((en) => {
                    if (Math.hypot(en.x - st.x, en.y - st.y) < 165) damageEnemy(en, 110);
                  });
                  structures.forEach((other) => {
                    if (other !== st && other.kind === 'weaponStorage' && Math.hypot(other.x - st.x, other.y - st.y) < 175) {
                      other.hp -= 120;
                    }
                  });
                }
                if (st.kind === 'cage') {
                  const rescued = createSquadUnit(st.rescueBot, st.x, st.y);
                  squad.push(rescued);
                  renderSquadHUD();
                  showBanner(`RESCUED ${rescued.name.toUpperCase()}!`, 2200);
                }
                structures.splice(si, 1);
              }
              consumed = true;
              break;
            }
          }
        }
        if (consumed) projectiles.splice(i, 1);
      }
    }

    // Update Pickups
    for (let i = pickups.length - 1; i >= 0; i--) {
      const pk = pickups[i];
      pk.life -= dt;
      if (pk.life <= 0) { pickups.splice(i, 1); continue; }

      let collected = false;
      for (const s of squad) {
        if (!s.dead && Math.hypot(s.x - pk.x, s.y - pk.y) < s.radius + 24) {
          Audio.pickup();
          if (pk.type === 'coin') {
            runCoins += pk.value;
            addFloatText(pk.x, pk.y, `+${pk.value}c`, '#ffd166');
          } else if (pk.type === 'mat') {
            addFloatText(pk.x, pk.y, `+${pk.value} MAT`, '#b565ff');
          } else if (pk.type === 'energy') {
            s.energy = Math.min(s.maxEnergy, s.energy + pk.value);
            addFloatText(pk.x, pk.y, `+${pk.value} EN`, '#00f0ff');
          } else if (pk.type === 'hp') {
            s.hp = Math.min(s.maxHp, s.hp + pk.value);
            addFloatText(pk.x, pk.y, `+${pk.value} HP`, '#00ff9d');
          } else if (pk.type === 'ammo') {
            s.ammo = Math.min(s.maxAmmo, s.ammo + pk.value);
            addFloatText(pk.x, pk.y, `+${pk.value} AMMO`, '#fbbf24');
          } else if (pk.type === 'shield') {
            s.shieldTimer = Math.max(s.shieldTimer, pk.value);
            addFloatText(pk.x, pk.y, 'COMBAT SHIELD!', '#38bdf8');
          } else if (pk.type === 'overcharge') {
            s.boostTimer = Math.max(s.boostTimer, pk.value);
            addFloatText(pk.x, pk.y, 'OVERCHARGE!', '#ffd166');
          }
          collected = true;
          break;
        }
      }
      if (collected) pickups.splice(i, 1);
    }

    // Particles & Floating text
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }
    for (let i = floatTexts.length - 1; i >= 0; i--) {
      const ft = floatTexts[i];
      ft.y -= 28 * dt;
      ft.life -= dt;
      if (ft.life <= 0) floatTexts.splice(i, 1);
    }

    // Wave progression
    if ((currentLevel.type === 'eliminate' || currentLevel.type === 'waves' || currentLevel.type === 'defend' || currentLevel.type === 'ambush' || currentLevel.type === 'invasion' || currentLevel.type === 'finalWar') &&
        spawnQueue.length === 0 && enemies.length === 0) {
      if (waveIndex + 1 < currentLevel.waves.length) {
        const clearedNum = waveIndex + 1;
        waveIndex++;
        spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[waveIndex]);
        if (currentLevel.type === 'defend') {
          wavePrepTimer = 5.0;
          showBanner(`WAVE ${clearedNum} CLEARED! NEXT WAVE IN 5s`, 2600);
        } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      // Area 1 & 3: 5 Elite Enemy Waves
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);

      // Area 2: 4 Power Generators
      [
        { x: 640, y: 320 },
        { x: 640, y: 1220 },
        { x: 840, y: 540 },
        { x: 840, y: 1000 }
      ].forEach((g) => {
        structures.push({ kind: 'generator', x: g.x, y: g.y, radius: 28, hp: 230, maxHp: 230 });
      });

      // Area 4: Captured Allied Commander
      structures.push({ kind: 'cage', x: 1640, y: 775, radius: 28, hp: 180, maxHp: 180, rescueBot: 'commander' });

      // Area 5: Omega Shield Control Room
      structures.push({ kind: 'omegaSwitch', x: 2000, y: 775, radius: 26, hp: 9999, maxHp: 9999, disabled: false });

      // Area 6: OMEGA PRIME Boss (shielded until generators & omegaSwitch are cleared)
      const omega = spawnEnemy('omegaPrime', 2560, worldH * 0.5);
      if (omega) omega.shielded = true;

      // Pickups
      pickups.push(
        { x: 420, y: 775, type: 'energy', value: 50, color: '#00f0ff', life: 999 },
        { x: 1120, y: 775, type: 'hp', value: 60, color: '#00ff9d', life: 999 },
        { x: 1800, y: 775, type: 'hp', value: 65, color: '#00ff9d', life: 999 },
        { x: 2140, y: 775, type: 'energy', value: 60, color: '#00f0ff', life: 999 }
      );

      // Area 7: Final Escape Exit
      escapeZone = { x: worldW - 130, y: worldH * 0.5, radius: 60, active: false };
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      const gensLeft = structures.filter((s) => s.kind === 'generator').length;
      const sw = structures.find((s) => s.kind === 'omegaSwitch');
      const cagesLeft = structures.filter((s) => s.kind === 'cage').length;
      if (escapeActive) {
        objEl.textContent = `ESCAPE OMEGA FORTRESS IN ${Math.ceil(escapeCountdown)}s!`;
      } else {
        objEl.textContent = `Wave ${waveIndex + 1}/5 | Gens: ${4 - gensLeft}/4 | Cmdr: ${cagesLeft === 0 ? 'OK' : '0/1'} | Shield: ${sw && sw.disabled ? 'OFF' : 'ON'}${bossRef ? ` | OMEGA P${bossRef.phase}/4` : ''}`;
      }
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      objEl.textContent = `Wave ${waveIndex + 1} | Score: ${endlessScore} | Combo: x${combo.toFixed(1)} | Hostiles: ${enemies.length + spawnQueue.length}`;
    } else if (currentLevel.type === 'invasion') {
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);
      // Area 2: 3 Enemy Command Vehicles
      [
        { x: 760, y: 360 },
        { x: 860, y: 750 },
        { x: 760, y: 1140 }
      ].forEach((v) => {
        structures.push({ kind: 'commandVehicle', x: v.x, y: v.y, radius: 34, hp: 270, maxHp: 270 });
      });

      // Area 3: Rescue Allied Reinforcement Robots + 2 Strategic Control Points
      structures.push(
        { kind: 'cage', x: 1220, y: 340, radius: 26, hp: 160, maxHp: 160, rescueBot: 'shield' },
        { kind: 'cage', x: 1220, y: 1160, radius: 26, hp: 160, maxHp: 160, rescueBot: 'medic' },
        { kind: 'controlPoint', x: 1120, y: 750, radius: 58, hp: 9999, maxHp: 9999, progress: 0, captured: false },
        { kind: 'controlPoint', x: 1720, y: 750, radius: 58, hp: 9999, maxHp: 9999, progress: 0, captured: false }
      );

      pickups.push(
        { x: 560, y: 750, type: 'hp', value: 55, color: '#00ff9d', life: 999 },
        { x: 1350, y: 750, type: 'energy', value: 55, color: '#00f0ff', life: 999 },
        { x: 1960, y: 750, type: 'hp', value: 65, color: '#00ff9d', life: 999 }
      );
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      // Area 1 & 3: 5 Elite Enemy Waves
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);

      // Area 2: 4 Power Generators
      [
        { x: 640, y: 320 },
        { x: 640, y: 1220 },
        { x: 840, y: 540 },
        { x: 840, y: 1000 }
      ].forEach((g) => {
        structures.push({ kind: 'generator', x: g.x, y: g.y, radius: 28, hp: 230, maxHp: 230 });
      });

      // Area 4: Captured Allied Commander
      structures.push({ kind: 'cage', x: 1640, y: 775, radius: 28, hp: 180, maxHp: 180, rescueBot: 'commander' });

      // Area 5: Omega Shield Control Room
      structures.push({ kind: 'omegaSwitch', x: 2000, y: 775, radius: 26, hp: 9999, maxHp: 9999, disabled: false });

      // Area 6: OMEGA PRIME Boss (shielded until generators & omegaSwitch are cleared)
      const omega = spawnEnemy('omegaPrime', 2560, worldH * 0.5);
      if (omega) omega.shielded = true;

      // Pickups
      pickups.push(
        { x: 420, y: 775, type: 'energy', value: 50, color: '#00f0ff', life: 999 },
        { x: 1120, y: 775, type: 'hp', value: 60, color: '#00ff9d', life: 999 },
        { x: 1800, y: 775, type: 'hp', value: 65, color: '#00ff9d', life: 999 },
        { x: 2140, y: 775, type: 'energy', value: 60, color: '#00f0ff', life: 999 }
      );

      // Area 7: Final Escape Exit
      escapeZone = { x: worldW - 130, y: worldH * 0.5, radius: 60, active: false };
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      const gensLeft = structures.filter((s) => s.kind === 'generator').length;
      const sw = structures.find((s) => s.kind === 'omegaSwitch');
      const cagesLeft = structures.filter((s) => s.kind === 'cage').length;
      if (escapeActive) {
        objEl.textContent = `ESCAPE OMEGA FORTRESS IN ${Math.ceil(escapeCountdown)}s!`;
      } else {
        objEl.textContent = `Wave ${waveIndex + 1}/5 | Gens: ${4 - gensLeft}/4 | Cmdr: ${cagesLeft === 0 ? 'OK' : '0/1'} | Shield: ${sw && sw.disabled ? 'OFF' : 'ON'}${bossRef ? ` | OMEGA P${bossRef.phase}/4` : ''}`;
      }
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      objEl.textContent = `Wave ${waveIndex + 1} | Score: ${endlessScore} | Combo: x${combo.toFixed(1)} | Hostiles: ${enemies.length + spawnQueue.length}`;
    } else if (currentLevel.type === 'invasion') {
      const vehLeft = structures.filter((s) => s.kind === 'commandVehicle').length;
      const ptsCaptured = structures.filter((s) => s.kind === 'controlPoint' && s.captured).length;
      objEl.textContent = `Wave ${waveIndex + 1}/5 | Vehicles: ${3 - vehLeft}/3 | Points: ${ptsCaptured}/2 | Commanders: ${lv9BossStage}/3`;
    } else if (currentLevel.type === 'hqInfiltration') {
      // Area 1: HQ Exterior
      spawnEnemy('commanderGuard', 320, 420);
      spawnEnemy('commanderGuard', 320, 1020);
      structures.push(
        { kind: 'barrel', x: 350, y: 725, radius: 16, hp: 35, maxHp: 35 },
        { kind: 'barrel', x: 1080, y: 650, radius: 16, hp: 35, maxHp: 35 },
        { kind: 'barrel', x: 1220, y: 790, radius: 16, hp: 35, maxHp: 35 }
      );

      // Area 2: Security Checkpoint (Cameras + 3 Security Systems + Hacking Terminal)
      cameras = [
        { x: 560, y: 240, baseAngle: Math.PI * 0.45, angle: Math.PI * 0.45, range: 230, sweep: 0.7, speed: 1.4, alertTimer: 0 },
        { x: 760, y: 1200, baseAngle: -Math.PI * 0.45, angle: -Math.PI * 0.45, range: 230, sweep: 0.7, speed: 1.4, alertTimer: 0 }
      ];
      structures.push(
        { kind: 'secSystem', x: 640, y: 520, radius: 22, hp: 160, maxHp: 160 },
        { kind: 'secSystem', x: 640, y: 920, radius: 22, hp: 160, maxHp: 160 },
        { kind: 'secSystem', x: 1580, y: 420, radius: 22, hp: 160, maxHp: 160 },
        { kind: 'terminal', x: 840, y: 725, radius: 22, hp: 9999, maxHp: 9999, hacked: false, unlocks: [] }
      );

      // Area 3: Weapons Storage
      structures.push({ kind: 'weaponStorage', x: 1160, y: 725, radius: 36, hp: 340, maxHp: 340 });
      spawnEnemy('plasmaShooter', 1120, 380);
      spawnEnemy('shieldGuardian', 1240, 1020);

      // Area 4: Command Centre (Central Command Computer)
      structures.push({ kind: 'commandComputer', x: 1650, y: 725, radius: 30, hp: 9999, maxHp: 9999, hacked: false });
      spawnEnemy('stealthAssassin', 1620, 980);
      spawnEnemy('commanderGuard', 1720, 480);

      // Pickups
      pickups.push(
        { x: 480, y: 725, type: 'hp', value: 50, color: '#00ff9d', life: 999 },
        { x: 1020, y: 725, type: 'energy', value: 50, color: '#00f0ff', life: 999 },
        { x: 1480, y: 725, type: 'hp', value: 55, color: '#00ff9d', life: 999 }
      );

      escapeZone = { x: worldW - 130, y: worldH * 0.5, radius: 58, active: false };
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      // Area 1 & 3: 5 Elite Enemy Waves
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);

      // Area 2: 4 Power Generators
      [
        { x: 640, y: 320 },
        { x: 640, y: 1220 },
        { x: 840, y: 540 },
        { x: 840, y: 1000 }
      ].forEach((g) => {
        structures.push({ kind: 'generator', x: g.x, y: g.y, radius: 28, hp: 230, maxHp: 230 });
      });

      // Area 4: Captured Allied Commander
      structures.push({ kind: 'cage', x: 1640, y: 775, radius: 28, hp: 180, maxHp: 180, rescueBot: 'commander' });

      // Area 5: Omega Shield Control Room
      structures.push({ kind: 'omegaSwitch', x: 2000, y: 775, radius: 26, hp: 9999, maxHp: 9999, disabled: false });

      // Area 6: OMEGA PRIME Boss (shielded until generators & omegaSwitch are cleared)
      const omega = spawnEnemy('omegaPrime', 2560, worldH * 0.5);
      if (omega) omega.shielded = true;

      // Pickups
      pickups.push(
        { x: 420, y: 775, type: 'energy', value: 50, color: '#00f0ff', life: 999 },
        { x: 1120, y: 775, type: 'hp', value: 60, color: '#00ff9d', life: 999 },
        { x: 1800, y: 775, type: 'hp', value: 65, color: '#00ff9d', life: 999 },
        { x: 2140, y: 775, type: 'energy', value: 60, color: '#00f0ff', life: 999 }
      );

      // Area 7: Final Escape Exit
      escapeZone = { x: worldW - 130, y: worldH * 0.5, radius: 60, active: false };
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      const gensLeft = structures.filter((s) => s.kind === 'generator').length;
      const sw = structures.find((s) => s.kind === 'omegaSwitch');
      const cagesLeft = structures.filter((s) => s.kind === 'cage').length;
      if (escapeActive) {
        objEl.textContent = `ESCAPE OMEGA FORTRESS IN ${Math.ceil(escapeCountdown)}s!`;
      } else {
        objEl.textContent = `Wave ${waveIndex + 1}/5 | Gens: ${4 - gensLeft}/4 | Cmdr: ${cagesLeft === 0 ? 'OK' : '0/1'} | Shield: ${sw && sw.disabled ? 'OFF' : 'ON'}${bossRef ? ` | OMEGA P${bossRef.phase}/4` : ''}`;
      }
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      objEl.textContent = `Wave ${waveIndex + 1} | Score: ${endlessScore} | Combo: x${combo.toFixed(1)} | Hostiles: ${enemies.length + spawnQueue.length}`;
    } else if (currentLevel.type === 'invasion') {
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);
      // Area 2: 3 Enemy Command Vehicles
      [
        { x: 760, y: 360 },
        { x: 860, y: 750 },
        { x: 760, y: 1140 }
      ].forEach((v) => {
        structures.push({ kind: 'commandVehicle', x: v.x, y: v.y, radius: 34, hp: 270, maxHp: 270 });
      });

      // Area 3: Rescue Allied Reinforcement Robots + 2 Strategic Control Points
      structures.push(
        { kind: 'cage', x: 1220, y: 340, radius: 26, hp: 160, maxHp: 160, rescueBot: 'shield' },
        { kind: 'cage', x: 1220, y: 1160, radius: 26, hp: 160, maxHp: 160, rescueBot: 'medic' },
        { kind: 'controlPoint', x: 1120, y: 750, radius: 58, hp: 9999, maxHp: 9999, progress: 0, captured: false },
        { kind: 'controlPoint', x: 1720, y: 750, radius: 58, hp: 9999, maxHp: 9999, progress: 0, captured: false }
      );

      pickups.push(
        { x: 560, y: 750, type: 'hp', value: 55, color: '#00ff9d', life: 999 },
        { x: 1350, y: 750, type: 'energy', value: 55, color: '#00f0ff', life: 999 },
        { x: 1960, y: 750, type: 'hp', value: 65, color: '#00ff9d', life: 999 }
      );
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      // Area 1 & 3: 5 Elite Enemy Waves
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);

      // Area 2: 4 Power Generators
      [
        { x: 640, y: 320 },
        { x: 640, y: 1220 },
        { x: 840, y: 540 },
        { x: 840, y: 1000 }
      ].forEach((g) => {
        structures.push({ kind: 'generator', x: g.x, y: g.y, radius: 28, hp: 230, maxHp: 230 });
      });

      // Area 4: Captured Allied Commander
      structures.push({ kind: 'cage', x: 1640, y: 775, radius: 28, hp: 180, maxHp: 180, rescueBot: 'commander' });

      // Area 5: Omega Shield Control Room
      structures.push({ kind: 'omegaSwitch', x: 2000, y: 775, radius: 26, hp: 9999, maxHp: 9999, disabled: false });

      // Area 6: OMEGA PRIME Boss (shielded until generators & omegaSwitch are cleared)
      const omega = spawnEnemy('omegaPrime', 2560, worldH * 0.5);
      if (omega) omega.shielded = true;

      // Pickups
      pickups.push(
        { x: 420, y: 775, type: 'energy', value: 50, color: '#00f0ff', life: 999 },
        { x: 1120, y: 775, type: 'hp', value: 60, color: '#00ff9d', life: 999 },
        { x: 1800, y: 775, type: 'hp', value: 65, color: '#00ff9d', life: 999 },
        { x: 2140, y: 775, type: 'energy', value: 60, color: '#00f0ff', life: 999 }
      );

      // Area 7: Final Escape Exit
      escapeZone = { x: worldW - 130, y: worldH * 0.5, radius: 60, active: false };
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      const gensLeft = structures.filter((s) => s.kind === 'generator').length;
      const sw = structures.find((s) => s.kind === 'omegaSwitch');
      const cagesLeft = structures.filter((s) => s.kind === 'cage').length;
      if (escapeActive) {
        objEl.textContent = `ESCAPE OMEGA FORTRESS IN ${Math.ceil(escapeCountdown)}s!`;
      } else {
        objEl.textContent = `Wave ${waveIndex + 1}/5 | Gens: ${4 - gensLeft}/4 | Cmdr: ${cagesLeft === 0 ? 'OK' : '0/1'} | Shield: ${sw && sw.disabled ? 'OFF' : 'ON'}${bossRef ? ` | OMEGA P${bossRef.phase}/4` : ''}`;
      }
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      objEl.textContent = `Wave ${waveIndex + 1} | Score: ${endlessScore} | Combo: x${combo.toFixed(1)} | Hostiles: ${enemies.length + spawnQueue.length}`;
    } else if (currentLevel.type === 'invasion') {
      const vehLeft = structures.filter((s) => s.kind === 'commandVehicle').length;
      const ptsCaptured = structures.filter((s) => s.kind === 'controlPoint' && s.captured).length;
      objEl.textContent = `Wave ${waveIndex + 1}/5 | Vehicles: ${3 - vehLeft}/3 | Points: ${ptsCaptured}/2 | Commanders: ${lv9BossStage}/3`;
    } else if (currentLevel.type === 'hqInfiltration') {
      const secLeft = structures.filter((s) => s.kind === 'secSystem').length;
      const storageLeft = structures.filter((s) => s.kind === 'weaponStorage').length;
      const cmdPC = structures.find((s) => s.kind === 'commandComputer');
      if (escapeActive) {
        objEl.textContent = `HQ SELF-DESTRUCT IN ${Math.ceil(escapeCountdown)}s! ESCAPE EAST!`;
      } else {
        objEl.textContent = `Sec: ${3 - secLeft}/3 | Storage: ${storageLeft === 0 ? 'OK' : '1'} | Cmd: ${cmdPC && cmdPC.hacked ? 'OK' : 'HACK'}${bossRef ? ' | Defeat Cyber Mech' : ''}`;
      }
    } else if (currentLevel.type === 'ambush') {
          showBanner(`AMBUSH WAVE ${clearedNum} SURVIVED! SUPPLY DROP INCOMING!`, 2600);
          pickups.push(
            { x: worldW * 0.5 - 60, y: worldH * 0.5, type: 'ammo', value: 30, color: '#fbbf24', life: 40 },
            { x: worldW * 0.5 + 60, y: worldH * 0.5, type: 'hp', value: 50, color: '#00ff9d', life: 40 },
            { x: worldW * 0.5, y: worldH * 0.5 + 60, type: 'shield', value: 6, color: '#38bdf8', life: 40 }
          );
        } else {
          showBanner(`WAVE ${clearedNum} CLEARED! WAVE ${waveIndex + 1} INCOMING!`, 2400);
        }
        if (currentLevel.id === 2) {
          pickups.push(
            { x: worldW * 0.45, y: worldH * 0.48, type: 'hp', value: 40, color: '#00ff9d', life: 25 },
            { x: worldW * 0.55, y: worldH * 0.52, type: 'energy', value: 35, color: '#00f0ff', life: 25 }
          );
        }
      }
    }

    updateHUD();
    checkEndConditions();
  }

  function openHackMiniGame(terminal) {
    hackingTerminal = terminal;
    state = 'paused';

    const overlay = document.createElement('div');
    overlay.id = 'hack-overlay';
    overlay.style.cssText = 'position:fixed;inset:0;background:rgba(4,8,18,0.86);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;z-index:80;';

    let step = 1;
    const order = [1, 2, 3].sort(() => Math.random() - 0.5);

    overlay.innerHTML = `
      <div style="background:#0b1328;border:1px solid #00f0ff;border-radius:14px;padding:24px;max-width:380px;width:90%;text-align:center;box-shadow:0 0 36px rgba(0,240,255,0.28);color:#e8f1ff;font-family:Segoe UI,sans-serif;">
        <div style="font-size:11px;font-weight:800;letter-spacing:2px;color:#00f0ff;margin-bottom:6px;">SECURITY TERMINAL</div>
        <h3 style="margin-bottom:8px;">DECRYPT PRISON LOCK</h3>
        <p style="font-size:13px;color:#8ba0c2;margin-bottom:16px;">Tap nodes in ascending order: <strong style="color:#00ff9d;">1 → 2 → 3</strong></p>
        <div id="hack-nodes" style="display:flex;justify-content:center;gap:14px;margin-bottom:16px;"></div>
        <div id="hack-msg" style="font-size:12px;color:#ffd166;min-height:18px;"></div>
      </div>
    `;

    const nodesWrap = overlay.querySelector('#hack-nodes');
    const msgEl = overlay.querySelector('#hack-msg');
    order.forEach((num) => {
      const btn = document.createElement('button');
      btn.textContent = num;
      btn.style.cssText = 'width:62px;height:62px;border-radius:10px;border:2px solid #00f0ff;background:rgba(0,240,255,0.12);color:#fff;font-size:22px;font-weight:800;cursor:pointer;';
      btn.addEventListener('click', () => {
        if (num === step) {
          Audio.click();
          btn.style.background = '#10b981';
          btn.style.borderColor = '#10b981';
          btn.disabled = true;
          step++;
          if (step > 3) {
            terminal.hacked = true;
            (terminal.unlocks || []).forEach((idx) => {
              const ch = structures.find((s) => s.kind === 'chamber' && s.chamberIdx === idx);
              if (ch) ch.unlocked = true;
            });
            Audio.hackSuccess();
            overlay.remove();
            hackingTerminal = null;
            state = 'playing';
            showBanner('TERMINAL HACKED! PRISON DOORS UNLOCKED!', 2400);
          }
        } else {
          Audio.alarm();
          msgEl.textContent = 'Wrong sequence! Resetting...';
          step = 1;
          nodesWrap.querySelectorAll('button').forEach((b) => {
            b.disabled = false;
            b.style.background = 'rgba(0,240,255,0.12)';
            b.style.borderColor = '#00f0ff';
          });
        }
      });
      nodesWrap.appendChild(btn);
    });

    document.body.appendChild(overlay);
  }

  function openBossRushUpgradeModal() {
    bossRushUpgradePending = true;
    state = 'paused';
    const overlay = document.createElement('div');
    overlay.id = 'rush-upgrade-overlay';
    overlay.style.cssText = 'position:fixed;inset:0;background:rgba(4,8,18,0.88);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;z-index:85;';
    overlay.innerHTML = `
      <div style="background:#0b1328;border:1px solid #ffd166;border-radius:14px;padding:24px;max-width:460px;width:92%;text-align:center;color:#e8f1ff;font-family:Segoe UI,sans-serif;box-shadow:0 0 36px rgba(255,209,102,0.25);">
        <div style="font-size:11px;font-weight:800;letter-spacing:2px;color:#ffd166;margin-bottom:6px;">BOSS RUSH UPGRADE (${bossRushIdx}/9)</div>
        <h3 style="margin-bottom:14px;">SELECT TACTICAL UPGRADE</h3>
        <div style="display:flex;flex-direction:column;gap:10px;">
          <button class="btn btn-primary" id="rush-upg-dmg">+25% WEAPON DAMAGE</button>
          <button class="btn btn-secondary" id="rush-upg-hp">+30% MAX HP &amp; +50% HEAL</button>
          <button class="btn btn-secondary" id="rush-upg-spd">+15% SPEED &amp; -20% COOLDOWNS</button>
        </div>
      </div>
    `;
    const applyChoice = (fn) => {
      Audio.hackSuccess();
      squad.forEach((s) => { if (!s.dead) fn(s); });
      overlay.remove();
      bossRushUpgradePending = false;
      state = 'playing';
      bossRushTransition = 1.1;
    };
    overlay.querySelector('#rush-upg-dmg').addEventListener('click', () => applyChoice((s) => { s.damage = Math.round(s.damage * 1.25); }));
    overlay.querySelector('#rush-upg-hp').addEventListener('click', () => applyChoice((s) => { s.maxHp = Math.round(s.maxHp * 1.3); s.hp = Math.min(s.maxHp, s.hp + Math.round(s.maxHp * 0.5)); }));
    overlay.querySelector('#rush-upg-spd').addEventListener('click', () => applyChoice((s) => { s.speed = Math.round(s.speed * 1.15); s.specialCooldown = Math.max(2.5, s.specialCooldown * 0.8); }));
    document.body.appendChild(overlay);
  }

  function checkEndConditions() {
    const anyAlive = squad.some((s) => !s.dead);
    if (!anyAlive || (core && core.hp <= 0) || (escapeActive && escapeCountdown <= 0)) {
      endLevel(false);
      return;
    }

    let won = false;
    const t = currentLevel.type;
    if (t === 'eliminate' || t === 'waves' || t === 'defend') {
      won = waveIndex + 1 >= currentLevel.waves.length && spawnQueue.length === 0 && enemies.length === 0;
    } else if (t === 'rescue') {
      won = structures.filter((s) => s.kind === 'cage').length === 0;
    } else if (t === 'invasion') {
      const wavesDone = waveIndex + 1 >= currentLevel.waves.length && spawnQueue.length === 0;
      const vehLeft = structures.filter((s) => s.kind === 'commandVehicle').length;
      const ptsCaptured = structures.filter((s) => s.kind === 'controlPoint' && s.captured).length;
      const bossesLeft = enemies.filter((e) => e.isBoss).length;
      won = wavesDone && vehLeft === 0 && ptsCaptured >= 2 && lv9BossStage >= 3 && bossesLeft === 0 && enemies.length === 0;
    } else if (t === 'rescueFactory' || t === 'megaBase' || t === 'factoryRun' || t === 'ambush' || t === 'hqInfiltration' || t === 'finalWar') {
      const leader = squad[activeIdx];
      won = escapeActive && escapeZone && leader && !leader.dead &&
        Math.hypot(leader.x - escapeZone.x, leader.y - escapeZone.y) < escapeZone.radius + leader.radius;
    } else if (t === 'factory') {
      won = structures.filter((s) => s.kind === 'spawner').length === 0;
    } else if (t === 'survive') {
      won = surviveTimer <= 0;
    } else if (t === 'hq') {
      won = structures.filter((s) => s.kind === 'hq').length === 0;
    } else if (t === 'bossRush') {
      won = bossRushIdx >= BOSS_RUSH_SEQ.length && !bossRef && enemies.length === 0;
    } else if (t === 'boss') {
      won = !bossRef && spawnQueue.length === 0 && enemies.length === 0;
    }

    if (won) endLevel(true);
  }

  function endLevel(victory) {
    state = 'ended';
    if (victory) Audio.victory();
    else Audio.defeat();

    let stars = 0;
    if (victory) {
      const aliveRatio = squad.filter((s) => !s.dead).length / squad.length;
      stars = aliveRatio >= 0.99 ? 3 : aliveRatio >= 0.5 ? 2 : 1;
      const save = SaveManager.get();
      save.coins += runCoins + currentLevel.rewardCoins;
      save.materials += runMats + currentLevel.rewardMats;
      save.totalKills = (save.totalKills || 0) + kills;
      if (currentLevel.type === 'bossRush') {
        const rDiff = BOSS_RUSH_DIFFS[bossRushDiff] || BOSS_RUSH_DIFFS.normal;
        unlockSkin('omegaCommander', 'Omega Commander');
        grantAchievement('Boss Rush Champion');
        save.coins += rDiff.bonus;
        if (!save.bossRushLeaderboard) save.bossRushLeaderboard = [];
        const finalScore = totalDamageDealt + rDiff.bonus * 5 + Math.max(0, Math.round(600 - elapsed) * 10);
        save.bossRushLeaderboard.push({
          difficulty: bossRushDiff.toUpperCase(),
          time: elapsed,
          score: finalScore,
          bosses: 9
        });
        save.bossRushLeaderboard.sort((a, b) => b.score - a.score);
        save.bossRushLeaderboard = save.bossRushLeaderboard.slice(0, 5);
      }
      if (currentLevel.type === 'boss' || currentLevel.id === 10 || currentLevel.id === 50) {
        save.bossesDefeated = (save.bossesDefeated || 0) + 1;
      }
      if (currentLevel.id <= 50) {
        save.stars[currentLevel.id] = Math.max(save.stars[currentLevel.id] || 0, stars);
        if (currentLevel.id >= save.unlockedLevel && currentLevel.id < LEVELS.length) {
          save.unlockedLevel = currentLevel.id + 1;
        }
        if (currentLevel.id >= 10) save.endlessUnlocked = true;
        if (currentLevel.id === 50) {
          save.newGamePlusUnlocked = true;
          grantAchievement('God Machine Slayer (50/50)');
        }
      }
      if (window.RobotSquad.AchievementEngine) {
        window.RobotSquad.AchievementEngine.evaluate(save);
      }
      SaveManager.save();
    } else {
      const save = SaveManager.get();
      save.coins += Math.floor(runCoins * 0.5);
      save.totalKills = (save.totalKills || 0) + kills;
      if (currentLevel.type === 'endless') {
        save.coins += Math.floor(runCoins * 0.5); // Full coins earned in Endless!
        save.endlessBestWave = Math.max(save.endlessBestWave || 0, waveIndex + 1);
        save.endlessBestScore = Math.max(save.endlessBestScore || 0, endlessScore);
        if (endlessScore >= 5000) grantAchievement('Endless Champion');
      }
      if (window.RobotSquad.AchievementEngine) {
        window.RobotSquad.AchievementEngine.evaluate(save);
      }
      SaveManager.save();
    }

    if (onLevelEndCallback) {
      const save = SaveManager.get();
      onLevelEndCallback({
        victory,
        level: currentLevel,
        stars,
        kills,
        bossesDefeated: currentLevel.type === 'bossRush' ? Math.min(9, bossRushIdx) : 0,
        totalDamageDealt,
        bossRushDiff,
        wavesSurvived: waveIndex + 1,
        bestScore: save.endlessBestScore || 0,
        bestWave: save.endlessBestWave || 0,
        unlockedRewards: newlyUnlocked,
        score: currentLevel.type === 'endless' ? endlessScore : (kills * 120 + runCoins * 10 + (victory ? currentLevel.id * 500 : 0)),
        squadNames: squad.map((s) => s.name),
        coins: (victory || currentLevel.type === 'endless') ? runCoins + (victory ? currentLevel.rewardCoins : 0) : Math.floor(runCoins * 0.5),
        mats: victory ? runMats + currentLevel.rewardMats : 0,
        time: elapsed
      });
    }
  }

  function updateHUD() {
    const active = squad[activeIdx];
    if (!active) return;

    document.getElementById('hud-unit-icon').textContent = active.short;
    document.getElementById('hud-unit-name').textContent = active.name.toUpperCase();
    document.getElementById('hud-unit-role').textContent = active.role;
    document.getElementById('hud-hp-bar').style.width = `${(active.hp / active.maxHp) * 100}%`;
    document.getElementById('hud-hp-text').textContent = `${Math.ceil(active.hp)} / ${active.maxHp}`;
    document.getElementById('hud-en-bar').style.width = `${(active.energy / active.maxEnergy) * 100}%`;
    document.getElementById('hud-en-text').textContent = `${Math.floor(active.energy)} / ${active.maxEnergy}`;

    document.getElementById('hud-level-title').textContent = `LVL ${currentLevel.id} // ${currentLevel.name.toUpperCase()}`;
    const mins = String(Math.floor(elapsed / 60)).padStart(2, '0');
    const secs = String(Math.floor(elapsed % 60)).padStart(2, '0');
    document.getElementById('hud-timer').textContent = `${mins}:${secs}`;

    // Objective text
    const objEl = document.getElementById('hud-objective-text');
    if (currentLevel.type === 'eliminate' || currentLevel.type === 'waves') {
      objEl.textContent = `Wave ${waveIndex + 1}/${currentLevel.waves.length} — Hostiles: ${enemies.length + spawnQueue.length}`;
    } else if (currentLevel.type === 'defend') {
      if (wavePrepTimer > 0) {
        objEl.textContent = `Wave ${waveIndex + 1}/${currentLevel.waves.length} incoming in ${Math.ceil(wavePrepTimer)}s!`;
      } else {
        objEl.textContent = `Defend Core — Wave ${waveIndex + 1}/${currentLevel.waves.length} (${enemies.length + spawnQueue.length} left)`;
      }
    } else if (currentLevel.type === 'rescue') {
      objEl.textContent = `Destroy Energy Cages (${currentLevel.cageCount - structures.length}/${currentLevel.cageCount} rescued)`;
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      // Area 1 & 3: 5 Elite Enemy Waves
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);

      // Area 2: 4 Power Generators
      [
        { x: 640, y: 320 },
        { x: 640, y: 1220 },
        { x: 840, y: 540 },
        { x: 840, y: 1000 }
      ].forEach((g) => {
        structures.push({ kind: 'generator', x: g.x, y: g.y, radius: 28, hp: 230, maxHp: 230 });
      });

      // Area 4: Captured Allied Commander
      structures.push({ kind: 'cage', x: 1640, y: 775, radius: 28, hp: 180, maxHp: 180, rescueBot: 'commander' });

      // Area 5: Omega Shield Control Room
      structures.push({ kind: 'omegaSwitch', x: 2000, y: 775, radius: 26, hp: 9999, maxHp: 9999, disabled: false });

      // Area 6: OMEGA PRIME Boss (shielded until generators & omegaSwitch are cleared)
      const omega = spawnEnemy('omegaPrime', 2560, worldH * 0.5);
      if (omega) omega.shielded = true;

      // Pickups
      pickups.push(
        { x: 420, y: 775, type: 'energy', value: 50, color: '#00f0ff', life: 999 },
        { x: 1120, y: 775, type: 'hp', value: 60, color: '#00ff9d', life: 999 },
        { x: 1800, y: 775, type: 'hp', value: 65, color: '#00ff9d', life: 999 },
        { x: 2140, y: 775, type: 'energy', value: 60, color: '#00f0ff', life: 999 }
      );

      // Area 7: Final Escape Exit
      escapeZone = { x: worldW - 130, y: worldH * 0.5, radius: 60, active: false };
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      const gensLeft = structures.filter((s) => s.kind === 'generator').length;
      const sw = structures.find((s) => s.kind === 'omegaSwitch');
      const cagesLeft = structures.filter((s) => s.kind === 'cage').length;
      if (escapeActive) {
        objEl.textContent = `ESCAPE OMEGA FORTRESS IN ${Math.ceil(escapeCountdown)}s!`;
      } else {
        objEl.textContent = `Wave ${waveIndex + 1}/5 | Gens: ${4 - gensLeft}/4 | Cmdr: ${cagesLeft === 0 ? 'OK' : '0/1'} | Shield: ${sw && sw.disabled ? 'OFF' : 'ON'}${bossRef ? ` | OMEGA P${bossRef.phase}/4` : ''}`;
      }
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      objEl.textContent = `Wave ${waveIndex + 1} | Score: ${endlessScore} | Combo: x${combo.toFixed(1)} | Hostiles: ${enemies.length + spawnQueue.length}`;
    } else if (currentLevel.type === 'invasion') {
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);
      // Area 2: 3 Enemy Command Vehicles
      [
        { x: 760, y: 360 },
        { x: 860, y: 750 },
        { x: 760, y: 1140 }
      ].forEach((v) => {
        structures.push({ kind: 'commandVehicle', x: v.x, y: v.y, radius: 34, hp: 270, maxHp: 270 });
      });

      // Area 3: Rescue Allied Reinforcement Robots + 2 Strategic Control Points
      structures.push(
        { kind: 'cage', x: 1220, y: 340, radius: 26, hp: 160, maxHp: 160, rescueBot: 'shield' },
        { kind: 'cage', x: 1220, y: 1160, radius: 26, hp: 160, maxHp: 160, rescueBot: 'medic' },
        { kind: 'controlPoint', x: 1120, y: 750, radius: 58, hp: 9999, maxHp: 9999, progress: 0, captured: false },
        { kind: 'controlPoint', x: 1720, y: 750, radius: 58, hp: 9999, maxHp: 9999, progress: 0, captured: false }
      );

      pickups.push(
        { x: 560, y: 750, type: 'hp', value: 55, color: '#00ff9d', life: 999 },
        { x: 1350, y: 750, type: 'energy', value: 55, color: '#00f0ff', life: 999 },
        { x: 1960, y: 750, type: 'hp', value: 65, color: '#00ff9d', life: 999 }
      );
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      // Area 1 & 3: 5 Elite Enemy Waves
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);

      // Area 2: 4 Power Generators
      [
        { x: 640, y: 320 },
        { x: 640, y: 1220 },
        { x: 840, y: 540 },
        { x: 840, y: 1000 }
      ].forEach((g) => {
        structures.push({ kind: 'generator', x: g.x, y: g.y, radius: 28, hp: 230, maxHp: 230 });
      });

      // Area 4: Captured Allied Commander
      structures.push({ kind: 'cage', x: 1640, y: 775, radius: 28, hp: 180, maxHp: 180, rescueBot: 'commander' });

      // Area 5: Omega Shield Control Room
      structures.push({ kind: 'omegaSwitch', x: 2000, y: 775, radius: 26, hp: 9999, maxHp: 9999, disabled: false });

      // Area 6: OMEGA PRIME Boss (shielded until generators & omegaSwitch are cleared)
      const omega = spawnEnemy('omegaPrime', 2560, worldH * 0.5);
      if (omega) omega.shielded = true;

      // Pickups
      pickups.push(
        { x: 420, y: 775, type: 'energy', value: 50, color: '#00f0ff', life: 999 },
        { x: 1120, y: 775, type: 'hp', value: 60, color: '#00ff9d', life: 999 },
        { x: 1800, y: 775, type: 'hp', value: 65, color: '#00ff9d', life: 999 },
        { x: 2140, y: 775, type: 'energy', value: 60, color: '#00f0ff', life: 999 }
      );

      // Area 7: Final Escape Exit
      escapeZone = { x: worldW - 130, y: worldH * 0.5, radius: 60, active: false };
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      const gensLeft = structures.filter((s) => s.kind === 'generator').length;
      const sw = structures.find((s) => s.kind === 'omegaSwitch');
      const cagesLeft = structures.filter((s) => s.kind === 'cage').length;
      if (escapeActive) {
        objEl.textContent = `ESCAPE OMEGA FORTRESS IN ${Math.ceil(escapeCountdown)}s!`;
      } else {
        objEl.textContent = `Wave ${waveIndex + 1}/5 | Gens: ${4 - gensLeft}/4 | Cmdr: ${cagesLeft === 0 ? 'OK' : '0/1'} | Shield: ${sw && sw.disabled ? 'OFF' : 'ON'}${bossRef ? ` | OMEGA P${bossRef.phase}/4` : ''}`;
      }
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      objEl.textContent = `Wave ${waveIndex + 1} | Score: ${endlessScore} | Combo: x${combo.toFixed(1)} | Hostiles: ${enemies.length + spawnQueue.length}`;
    } else if (currentLevel.type === 'invasion') {
      const vehLeft = structures.filter((s) => s.kind === 'commandVehicle').length;
      const ptsCaptured = structures.filter((s) => s.kind === 'controlPoint' && s.captured).length;
      objEl.textContent = `Wave ${waveIndex + 1}/5 | Vehicles: ${3 - vehLeft}/3 | Points: ${ptsCaptured}/2 | Commanders: ${lv9BossStage}/3`;
    } else if (currentLevel.type === 'hqInfiltration') {
      // Area 1: HQ Exterior
      spawnEnemy('commanderGuard', 320, 420);
      spawnEnemy('commanderGuard', 320, 1020);
      structures.push(
        { kind: 'barrel', x: 350, y: 725, radius: 16, hp: 35, maxHp: 35 },
        { kind: 'barrel', x: 1080, y: 650, radius: 16, hp: 35, maxHp: 35 },
        { kind: 'barrel', x: 1220, y: 790, radius: 16, hp: 35, maxHp: 35 }
      );

      // Area 2: Security Checkpoint (Cameras + 3 Security Systems + Hacking Terminal)
      cameras = [
        { x: 560, y: 240, baseAngle: Math.PI * 0.45, angle: Math.PI * 0.45, range: 230, sweep: 0.7, speed: 1.4, alertTimer: 0 },
        { x: 760, y: 1200, baseAngle: -Math.PI * 0.45, angle: -Math.PI * 0.45, range: 230, sweep: 0.7, speed: 1.4, alertTimer: 0 }
      ];
      structures.push(
        { kind: 'secSystem', x: 640, y: 520, radius: 22, hp: 160, maxHp: 160 },
        { kind: 'secSystem', x: 640, y: 920, radius: 22, hp: 160, maxHp: 160 },
        { kind: 'secSystem', x: 1580, y: 420, radius: 22, hp: 160, maxHp: 160 },
        { kind: 'terminal', x: 840, y: 725, radius: 22, hp: 9999, maxHp: 9999, hacked: false, unlocks: [] }
      );

      // Area 3: Weapons Storage
      structures.push({ kind: 'weaponStorage', x: 1160, y: 725, radius: 36, hp: 340, maxHp: 340 });
      spawnEnemy('plasmaShooter', 1120, 380);
      spawnEnemy('shieldGuardian', 1240, 1020);

      // Area 4: Command Centre (Central Command Computer)
      structures.push({ kind: 'commandComputer', x: 1650, y: 725, radius: 30, hp: 9999, maxHp: 9999, hacked: false });
      spawnEnemy('stealthAssassin', 1620, 980);
      spawnEnemy('commanderGuard', 1720, 480);

      // Pickups
      pickups.push(
        { x: 480, y: 725, type: 'hp', value: 50, color: '#00ff9d', life: 999 },
        { x: 1020, y: 725, type: 'energy', value: 50, color: '#00f0ff', life: 999 },
        { x: 1480, y: 725, type: 'hp', value: 55, color: '#00ff9d', life: 999 }
      );

      escapeZone = { x: worldW - 130, y: worldH * 0.5, radius: 58, active: false };
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      // Area 1 & 3: 5 Elite Enemy Waves
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);

      // Area 2: 4 Power Generators
      [
        { x: 640, y: 320 },
        { x: 640, y: 1220 },
        { x: 840, y: 540 },
        { x: 840, y: 1000 }
      ].forEach((g) => {
        structures.push({ kind: 'generator', x: g.x, y: g.y, radius: 28, hp: 230, maxHp: 230 });
      });

      // Area 4: Captured Allied Commander
      structures.push({ kind: 'cage', x: 1640, y: 775, radius: 28, hp: 180, maxHp: 180, rescueBot: 'commander' });

      // Area 5: Omega Shield Control Room
      structures.push({ kind: 'omegaSwitch', x: 2000, y: 775, radius: 26, hp: 9999, maxHp: 9999, disabled: false });

      // Area 6: OMEGA PRIME Boss (shielded until generators & omegaSwitch are cleared)
      const omega = spawnEnemy('omegaPrime', 2560, worldH * 0.5);
      if (omega) omega.shielded = true;

      // Pickups
      pickups.push(
        { x: 420, y: 775, type: 'energy', value: 50, color: '#00f0ff', life: 999 },
        { x: 1120, y: 775, type: 'hp', value: 60, color: '#00ff9d', life: 999 },
        { x: 1800, y: 775, type: 'hp', value: 65, color: '#00ff9d', life: 999 },
        { x: 2140, y: 775, type: 'energy', value: 60, color: '#00f0ff', life: 999 }
      );

      // Area 7: Final Escape Exit
      escapeZone = { x: worldW - 130, y: worldH * 0.5, radius: 60, active: false };
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      const gensLeft = structures.filter((s) => s.kind === 'generator').length;
      const sw = structures.find((s) => s.kind === 'omegaSwitch');
      const cagesLeft = structures.filter((s) => s.kind === 'cage').length;
      if (escapeActive) {
        objEl.textContent = `ESCAPE OMEGA FORTRESS IN ${Math.ceil(escapeCountdown)}s!`;
      } else {
        objEl.textContent = `Wave ${waveIndex + 1}/5 | Gens: ${4 - gensLeft}/4 | Cmdr: ${cagesLeft === 0 ? 'OK' : '0/1'} | Shield: ${sw && sw.disabled ? 'OFF' : 'ON'}${bossRef ? ` | OMEGA P${bossRef.phase}/4` : ''}`;
      }
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      objEl.textContent = `Wave ${waveIndex + 1} | Score: ${endlessScore} | Combo: x${combo.toFixed(1)} | Hostiles: ${enemies.length + spawnQueue.length}`;
    } else if (currentLevel.type === 'invasion') {
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);
      // Area 2: 3 Enemy Command Vehicles
      [
        { x: 760, y: 360 },
        { x: 860, y: 750 },
        { x: 760, y: 1140 }
      ].forEach((v) => {
        structures.push({ kind: 'commandVehicle', x: v.x, y: v.y, radius: 34, hp: 270, maxHp: 270 });
      });

      // Area 3: Rescue Allied Reinforcement Robots + 2 Strategic Control Points
      structures.push(
        { kind: 'cage', x: 1220, y: 340, radius: 26, hp: 160, maxHp: 160, rescueBot: 'shield' },
        { kind: 'cage', x: 1220, y: 1160, radius: 26, hp: 160, maxHp: 160, rescueBot: 'medic' },
        { kind: 'controlPoint', x: 1120, y: 750, radius: 58, hp: 9999, maxHp: 9999, progress: 0, captured: false },
        { kind: 'controlPoint', x: 1720, y: 750, radius: 58, hp: 9999, maxHp: 9999, progress: 0, captured: false }
      );

      pickups.push(
        { x: 560, y: 750, type: 'hp', value: 55, color: '#00ff9d', life: 999 },
        { x: 1350, y: 750, type: 'energy', value: 55, color: '#00f0ff', life: 999 },
        { x: 1960, y: 750, type: 'hp', value: 65, color: '#00ff9d', life: 999 }
      );
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      // Area 1 & 3: 5 Elite Enemy Waves
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);

      // Area 2: 4 Power Generators
      [
        { x: 640, y: 320 },
        { x: 640, y: 1220 },
        { x: 840, y: 540 },
        { x: 840, y: 1000 }
      ].forEach((g) => {
        structures.push({ kind: 'generator', x: g.x, y: g.y, radius: 28, hp: 230, maxHp: 230 });
      });

      // Area 4: Captured Allied Commander
      structures.push({ kind: 'cage', x: 1640, y: 775, radius: 28, hp: 180, maxHp: 180, rescueBot: 'commander' });

      // Area 5: Omega Shield Control Room
      structures.push({ kind: 'omegaSwitch', x: 2000, y: 775, radius: 26, hp: 9999, maxHp: 9999, disabled: false });

      // Area 6: OMEGA PRIME Boss (shielded until generators & omegaSwitch are cleared)
      const omega = spawnEnemy('omegaPrime', 2560, worldH * 0.5);
      if (omega) omega.shielded = true;

      // Pickups
      pickups.push(
        { x: 420, y: 775, type: 'energy', value: 50, color: '#00f0ff', life: 999 },
        { x: 1120, y: 775, type: 'hp', value: 60, color: '#00ff9d', life: 999 },
        { x: 1800, y: 775, type: 'hp', value: 65, color: '#00ff9d', life: 999 },
        { x: 2140, y: 775, type: 'energy', value: 60, color: '#00f0ff', life: 999 }
      );

      // Area 7: Final Escape Exit
      escapeZone = { x: worldW - 130, y: worldH * 0.5, radius: 60, active: false };
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      const gensLeft = structures.filter((s) => s.kind === 'generator').length;
      const sw = structures.find((s) => s.kind === 'omegaSwitch');
      const cagesLeft = structures.filter((s) => s.kind === 'cage').length;
      if (escapeActive) {
        objEl.textContent = `ESCAPE OMEGA FORTRESS IN ${Math.ceil(escapeCountdown)}s!`;
      } else {
        objEl.textContent = `Wave ${waveIndex + 1}/5 | Gens: ${4 - gensLeft}/4 | Cmdr: ${cagesLeft === 0 ? 'OK' : '0/1'} | Shield: ${sw && sw.disabled ? 'OFF' : 'ON'}${bossRef ? ` | OMEGA P${bossRef.phase}/4` : ''}`;
      }
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      objEl.textContent = `Wave ${waveIndex + 1} | Score: ${endlessScore} | Combo: x${combo.toFixed(1)} | Hostiles: ${enemies.length + spawnQueue.length}`;
    } else if (currentLevel.type === 'invasion') {
      const vehLeft = structures.filter((s) => s.kind === 'commandVehicle').length;
      const ptsCaptured = structures.filter((s) => s.kind === 'controlPoint' && s.captured).length;
      objEl.textContent = `Wave ${waveIndex + 1}/5 | Vehicles: ${3 - vehLeft}/3 | Points: ${ptsCaptured}/2 | Commanders: ${lv9BossStage}/3`;
    } else if (currentLevel.type === 'hqInfiltration') {
      const secLeft = structures.filter((s) => s.kind === 'secSystem').length;
      const storageLeft = structures.filter((s) => s.kind === 'weaponStorage').length;
      const cmdPC = structures.find((s) => s.kind === 'commandComputer');
      if (escapeActive) {
        objEl.textContent = `HQ SELF-DESTRUCT IN ${Math.ceil(escapeCountdown)}s! ESCAPE EAST!`;
      } else {
        objEl.textContent = `Sec: ${3 - secLeft}/3 | Storage: ${storageLeft === 0 ? 'OK' : '1'} | Cmd: ${cmdPC && cmdPC.hacked ? 'OK' : 'HACK'}${bossRef ? ' | Defeat Cyber Mech' : ''}`;
      }
    } else if (currentLevel.type === 'ambush') {
      const towersOnline = structures.filter((s) => s.kind === 'commTower' && s.activated).length;
      if (escapeActive) {
        objEl.textContent = `EXTRACTION IN ${Math.ceil(escapeCountdown)}s! | Ammo: ${active.ammo}/${active.maxAmmo}`;
      } else {
        objEl.textContent = `Wave ${waveIndex + 1}/6 | Towers: ${towersOnline}/3 | Ammo: ${active.ammo}/${active.maxAmmo}`;
      }
    } else if (currentLevel.type === 'factoryRun') {
      // Area 1: Factory Entrance + Hidden Upgrade
      spawnEnemy('workerBot', 340, 460);
      spawnEnemy('workerBot', 340, 920);
      pickups.push(
        { x: 140, y: 160, type: 'energy', value: 55, color: '#00f0ff', life: 999 },
        { x: 1235, y: 170, type: 'hp', value: 60, color: '#00ff9d', life: 999 },
        { x: 1820, y: 1220, type: 'energy', value: 55, color: '#00f0ff', life: 999 }
      );

      // Area 2: Production Floor (Conveyor Belts, Crushers, 2 Production Machines)
      conveyorBelts = [
        { x: 560, y: 420, w: 360, h: 74, vx: 115, vy: 0 },
        { x: 560, y: 900, w: 360, h: 74, vx: -115, vy: 0 },
        { x: 1520, y: 660, w: 320, h: 80, vx: 120, vy: 0 }
      ];
      crushers = [
        { x: 700, y: 540, w: 90, h: 90, period: 3.0, active: false },
        { x: 700, y: 760, w: 90, h: 90, period: 3.0, active: false },
        { x: 1640, y: 440, w: 90, h: 90, period: 2.7, active: false }
      ];
      structures.push(
        { kind: 'spawner', x: 640, y: 260, radius: 30, hp: 230, maxHp: 230, spawnCd: 3.0, spawnPool: ['workerBot', 'weldingDrone'] },
        { kind: 'spawner', x: 860, y: 1120, radius: 30, hp: 230, maxHp: 230, spawnCd: 4.0, spawnPool: ['workerBot', 'weldingDrone'] },
        // Area 3: Power Control Switch
        { kind: 'powerSwitch', x: 1235, y: 700, radius: 26, hp: 9999, maxHp: 9999, disabled: false },
        // Area 4: Robot Assembly Chamber (2 more Production Machines)
        { kind: 'spawner', x: 1620, y: 260, radius: 30, hp: 250, maxHp: 250, spawnCd: 3.5, spawnPool: ['weldingDrone', 'securityMech'] },
        { kind: 'spawner', x: 1760, y: 1080, radius: 30, hp: 250, maxHp: 250, spawnCd: 4.5, spawnPool: ['workerBot', 'securityMech'] }
      );

      laserTraps = [
        { x1: 1120, y1: 520, x2: 1120, y2: 880, period: 2.8, active: false },
        { x1: 1350, y1: 520, x2: 1350, y2: 880, period: 2.8, active: false }
      ];

      spawnEnemy('weldingDrone', 780, 700);
      spawnEnemy('securityMech', 1240, 520);
      spawnEnemy('heavyLoader', 1680, 700);

      escapeZone = { x: worldW - 130, y: worldH * 0.5, radius: 56, active: false };
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      // Area 1 & 3: 5 Elite Enemy Waves
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);

      // Area 2: 4 Power Generators
      [
        { x: 640, y: 320 },
        { x: 640, y: 1220 },
        { x: 840, y: 540 },
        { x: 840, y: 1000 }
      ].forEach((g) => {
        structures.push({ kind: 'generator', x: g.x, y: g.y, radius: 28, hp: 230, maxHp: 230 });
      });

      // Area 4: Captured Allied Commander
      structures.push({ kind: 'cage', x: 1640, y: 775, radius: 28, hp: 180, maxHp: 180, rescueBot: 'commander' });

      // Area 5: Omega Shield Control Room
      structures.push({ kind: 'omegaSwitch', x: 2000, y: 775, radius: 26, hp: 9999, maxHp: 9999, disabled: false });

      // Area 6: OMEGA PRIME Boss (shielded until generators & omegaSwitch are cleared)
      const omega = spawnEnemy('omegaPrime', 2560, worldH * 0.5);
      if (omega) omega.shielded = true;

      // Pickups
      pickups.push(
        { x: 420, y: 775, type: 'energy', value: 50, color: '#00f0ff', life: 999 },
        { x: 1120, y: 775, type: 'hp', value: 60, color: '#00ff9d', life: 999 },
        { x: 1800, y: 775, type: 'hp', value: 65, color: '#00ff9d', life: 999 },
        { x: 2140, y: 775, type: 'energy', value: 60, color: '#00f0ff', life: 999 }
      );

      // Area 7: Final Escape Exit
      escapeZone = { x: worldW - 130, y: worldH * 0.5, radius: 60, active: false };
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      const gensLeft = structures.filter((s) => s.kind === 'generator').length;
      const sw = structures.find((s) => s.kind === 'omegaSwitch');
      const cagesLeft = structures.filter((s) => s.kind === 'cage').length;
      if (escapeActive) {
        objEl.textContent = `ESCAPE OMEGA FORTRESS IN ${Math.ceil(escapeCountdown)}s!`;
      } else {
        objEl.textContent = `Wave ${waveIndex + 1}/5 | Gens: ${4 - gensLeft}/4 | Cmdr: ${cagesLeft === 0 ? 'OK' : '0/1'} | Shield: ${sw && sw.disabled ? 'OFF' : 'ON'}${bossRef ? ` | OMEGA P${bossRef.phase}/4` : ''}`;
      }
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      objEl.textContent = `Wave ${waveIndex + 1} | Score: ${endlessScore} | Combo: x${combo.toFixed(1)} | Hostiles: ${enemies.length + spawnQueue.length}`;
    } else if (currentLevel.type === 'invasion') {
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);
      // Area 2: 3 Enemy Command Vehicles
      [
        { x: 760, y: 360 },
        { x: 860, y: 750 },
        { x: 760, y: 1140 }
      ].forEach((v) => {
        structures.push({ kind: 'commandVehicle', x: v.x, y: v.y, radius: 34, hp: 270, maxHp: 270 });
      });

      // Area 3: Rescue Allied Reinforcement Robots + 2 Strategic Control Points
      structures.push(
        { kind: 'cage', x: 1220, y: 340, radius: 26, hp: 160, maxHp: 160, rescueBot: 'shield' },
        { kind: 'cage', x: 1220, y: 1160, radius: 26, hp: 160, maxHp: 160, rescueBot: 'medic' },
        { kind: 'controlPoint', x: 1120, y: 750, radius: 58, hp: 9999, maxHp: 9999, progress: 0, captured: false },
        { kind: 'controlPoint', x: 1720, y: 750, radius: 58, hp: 9999, maxHp: 9999, progress: 0, captured: false }
      );

      pickups.push(
        { x: 560, y: 750, type: 'hp', value: 55, color: '#00ff9d', life: 999 },
        { x: 1350, y: 750, type: 'energy', value: 55, color: '#00f0ff', life: 999 },
        { x: 1960, y: 750, type: 'hp', value: 65, color: '#00ff9d', life: 999 }
      );
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      // Area 1 & 3: 5 Elite Enemy Waves
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);

      // Area 2: 4 Power Generators
      [
        { x: 640, y: 320 },
        { x: 640, y: 1220 },
        { x: 840, y: 540 },
        { x: 840, y: 1000 }
      ].forEach((g) => {
        structures.push({ kind: 'generator', x: g.x, y: g.y, radius: 28, hp: 230, maxHp: 230 });
      });

      // Area 4: Captured Allied Commander
      structures.push({ kind: 'cage', x: 1640, y: 775, radius: 28, hp: 180, maxHp: 180, rescueBot: 'commander' });

      // Area 5: Omega Shield Control Room
      structures.push({ kind: 'omegaSwitch', x: 2000, y: 775, radius: 26, hp: 9999, maxHp: 9999, disabled: false });

      // Area 6: OMEGA PRIME Boss (shielded until generators & omegaSwitch are cleared)
      const omega = spawnEnemy('omegaPrime', 2560, worldH * 0.5);
      if (omega) omega.shielded = true;

      // Pickups
      pickups.push(
        { x: 420, y: 775, type: 'energy', value: 50, color: '#00f0ff', life: 999 },
        { x: 1120, y: 775, type: 'hp', value: 60, color: '#00ff9d', life: 999 },
        { x: 1800, y: 775, type: 'hp', value: 65, color: '#00ff9d', life: 999 },
        { x: 2140, y: 775, type: 'energy', value: 60, color: '#00f0ff', life: 999 }
      );

      // Area 7: Final Escape Exit
      escapeZone = { x: worldW - 130, y: worldH * 0.5, radius: 60, active: false };
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      const gensLeft = structures.filter((s) => s.kind === 'generator').length;
      const sw = structures.find((s) => s.kind === 'omegaSwitch');
      const cagesLeft = structures.filter((s) => s.kind === 'cage').length;
      if (escapeActive) {
        objEl.textContent = `ESCAPE OMEGA FORTRESS IN ${Math.ceil(escapeCountdown)}s!`;
      } else {
        objEl.textContent = `Wave ${waveIndex + 1}/5 | Gens: ${4 - gensLeft}/4 | Cmdr: ${cagesLeft === 0 ? 'OK' : '0/1'} | Shield: ${sw && sw.disabled ? 'OFF' : 'ON'}${bossRef ? ` | OMEGA P${bossRef.phase}/4` : ''}`;
      }
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      objEl.textContent = `Wave ${waveIndex + 1} | Score: ${endlessScore} | Combo: x${combo.toFixed(1)} | Hostiles: ${enemies.length + spawnQueue.length}`;
    } else if (currentLevel.type === 'invasion') {
      const vehLeft = structures.filter((s) => s.kind === 'commandVehicle').length;
      const ptsCaptured = structures.filter((s) => s.kind === 'controlPoint' && s.captured).length;
      objEl.textContent = `Wave ${waveIndex + 1}/5 | Vehicles: ${3 - vehLeft}/3 | Points: ${ptsCaptured}/2 | Commanders: ${lv9BossStage}/3`;
    } else if (currentLevel.type === 'hqInfiltration') {
      // Area 1: HQ Exterior
      spawnEnemy('commanderGuard', 320, 420);
      spawnEnemy('commanderGuard', 320, 1020);
      structures.push(
        { kind: 'barrel', x: 350, y: 725, radius: 16, hp: 35, maxHp: 35 },
        { kind: 'barrel', x: 1080, y: 650, radius: 16, hp: 35, maxHp: 35 },
        { kind: 'barrel', x: 1220, y: 790, radius: 16, hp: 35, maxHp: 35 }
      );

      // Area 2: Security Checkpoint (Cameras + 3 Security Systems + Hacking Terminal)
      cameras = [
        { x: 560, y: 240, baseAngle: Math.PI * 0.45, angle: Math.PI * 0.45, range: 230, sweep: 0.7, speed: 1.4, alertTimer: 0 },
        { x: 760, y: 1200, baseAngle: -Math.PI * 0.45, angle: -Math.PI * 0.45, range: 230, sweep: 0.7, speed: 1.4, alertTimer: 0 }
      ];
      structures.push(
        { kind: 'secSystem', x: 640, y: 520, radius: 22, hp: 160, maxHp: 160 },
        { kind: 'secSystem', x: 640, y: 920, radius: 22, hp: 160, maxHp: 160 },
        { kind: 'secSystem', x: 1580, y: 420, radius: 22, hp: 160, maxHp: 160 },
        { kind: 'terminal', x: 840, y: 725, radius: 22, hp: 9999, maxHp: 9999, hacked: false, unlocks: [] }
      );

      // Area 3: Weapons Storage
      structures.push({ kind: 'weaponStorage', x: 1160, y: 725, radius: 36, hp: 340, maxHp: 340 });
      spawnEnemy('plasmaShooter', 1120, 380);
      spawnEnemy('shieldGuardian', 1240, 1020);

      // Area 4: Command Centre (Central Command Computer)
      structures.push({ kind: 'commandComputer', x: 1650, y: 725, radius: 30, hp: 9999, maxHp: 9999, hacked: false });
      spawnEnemy('stealthAssassin', 1620, 980);
      spawnEnemy('commanderGuard', 1720, 480);

      // Pickups
      pickups.push(
        { x: 480, y: 725, type: 'hp', value: 50, color: '#00ff9d', life: 999 },
        { x: 1020, y: 725, type: 'energy', value: 50, color: '#00f0ff', life: 999 },
        { x: 1480, y: 725, type: 'hp', value: 55, color: '#00ff9d', life: 999 }
      );

      escapeZone = { x: worldW - 130, y: worldH * 0.5, radius: 58, active: false };
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      // Area 1 & 3: 5 Elite Enemy Waves
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);

      // Area 2: 4 Power Generators
      [
        { x: 640, y: 320 },
        { x: 640, y: 1220 },
        { x: 840, y: 540 },
        { x: 840, y: 1000 }
      ].forEach((g) => {
        structures.push({ kind: 'generator', x: g.x, y: g.y, radius: 28, hp: 230, maxHp: 230 });
      });

      // Area 4: Captured Allied Commander
      structures.push({ kind: 'cage', x: 1640, y: 775, radius: 28, hp: 180, maxHp: 180, rescueBot: 'commander' });

      // Area 5: Omega Shield Control Room
      structures.push({ kind: 'omegaSwitch', x: 2000, y: 775, radius: 26, hp: 9999, maxHp: 9999, disabled: false });

      // Area 6: OMEGA PRIME Boss (shielded until generators & omegaSwitch are cleared)
      const omega = spawnEnemy('omegaPrime', 2560, worldH * 0.5);
      if (omega) omega.shielded = true;

      // Pickups
      pickups.push(
        { x: 420, y: 775, type: 'energy', value: 50, color: '#00f0ff', life: 999 },
        { x: 1120, y: 775, type: 'hp', value: 60, color: '#00ff9d', life: 999 },
        { x: 1800, y: 775, type: 'hp', value: 65, color: '#00ff9d', life: 999 },
        { x: 2140, y: 775, type: 'energy', value: 60, color: '#00f0ff', life: 999 }
      );

      // Area 7: Final Escape Exit
      escapeZone = { x: worldW - 130, y: worldH * 0.5, radius: 60, active: false };
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      const gensLeft = structures.filter((s) => s.kind === 'generator').length;
      const sw = structures.find((s) => s.kind === 'omegaSwitch');
      const cagesLeft = structures.filter((s) => s.kind === 'cage').length;
      if (escapeActive) {
        objEl.textContent = `ESCAPE OMEGA FORTRESS IN ${Math.ceil(escapeCountdown)}s!`;
      } else {
        objEl.textContent = `Wave ${waveIndex + 1}/5 | Gens: ${4 - gensLeft}/4 | Cmdr: ${cagesLeft === 0 ? 'OK' : '0/1'} | Shield: ${sw && sw.disabled ? 'OFF' : 'ON'}${bossRef ? ` | OMEGA P${bossRef.phase}/4` : ''}`;
      }
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      objEl.textContent = `Wave ${waveIndex + 1} | Score: ${endlessScore} | Combo: x${combo.toFixed(1)} | Hostiles: ${enemies.length + spawnQueue.length}`;
    } else if (currentLevel.type === 'invasion') {
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);
      // Area 2: 3 Enemy Command Vehicles
      [
        { x: 760, y: 360 },
        { x: 860, y: 750 },
        { x: 760, y: 1140 }
      ].forEach((v) => {
        structures.push({ kind: 'commandVehicle', x: v.x, y: v.y, radius: 34, hp: 270, maxHp: 270 });
      });

      // Area 3: Rescue Allied Reinforcement Robots + 2 Strategic Control Points
      structures.push(
        { kind: 'cage', x: 1220, y: 340, radius: 26, hp: 160, maxHp: 160, rescueBot: 'shield' },
        { kind: 'cage', x: 1220, y: 1160, radius: 26, hp: 160, maxHp: 160, rescueBot: 'medic' },
        { kind: 'controlPoint', x: 1120, y: 750, radius: 58, hp: 9999, maxHp: 9999, progress: 0, captured: false },
        { kind: 'controlPoint', x: 1720, y: 750, radius: 58, hp: 9999, maxHp: 9999, progress: 0, captured: false }
      );

      pickups.push(
        { x: 560, y: 750, type: 'hp', value: 55, color: '#00ff9d', life: 999 },
        { x: 1350, y: 750, type: 'energy', value: 55, color: '#00f0ff', life: 999 },
        { x: 1960, y: 750, type: 'hp', value: 65, color: '#00ff9d', life: 999 }
      );
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      // Area 1 & 3: 5 Elite Enemy Waves
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);

      // Area 2: 4 Power Generators
      [
        { x: 640, y: 320 },
        { x: 640, y: 1220 },
        { x: 840, y: 540 },
        { x: 840, y: 1000 }
      ].forEach((g) => {
        structures.push({ kind: 'generator', x: g.x, y: g.y, radius: 28, hp: 230, maxHp: 230 });
      });

      // Area 4: Captured Allied Commander
      structures.push({ kind: 'cage', x: 1640, y: 775, radius: 28, hp: 180, maxHp: 180, rescueBot: 'commander' });

      // Area 5: Omega Shield Control Room
      structures.push({ kind: 'omegaSwitch', x: 2000, y: 775, radius: 26, hp: 9999, maxHp: 9999, disabled: false });

      // Area 6: OMEGA PRIME Boss (shielded until generators & omegaSwitch are cleared)
      const omega = spawnEnemy('omegaPrime', 2560, worldH * 0.5);
      if (omega) omega.shielded = true;

      // Pickups
      pickups.push(
        { x: 420, y: 775, type: 'energy', value: 50, color: '#00f0ff', life: 999 },
        { x: 1120, y: 775, type: 'hp', value: 60, color: '#00ff9d', life: 999 },
        { x: 1800, y: 775, type: 'hp', value: 65, color: '#00ff9d', life: 999 },
        { x: 2140, y: 775, type: 'energy', value: 60, color: '#00f0ff', life: 999 }
      );

      // Area 7: Final Escape Exit
      escapeZone = { x: worldW - 130, y: worldH * 0.5, radius: 60, active: false };
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      const gensLeft = structures.filter((s) => s.kind === 'generator').length;
      const sw = structures.find((s) => s.kind === 'omegaSwitch');
      const cagesLeft = structures.filter((s) => s.kind === 'cage').length;
      if (escapeActive) {
        objEl.textContent = `ESCAPE OMEGA FORTRESS IN ${Math.ceil(escapeCountdown)}s!`;
      } else {
        objEl.textContent = `Wave ${waveIndex + 1}/5 | Gens: ${4 - gensLeft}/4 | Cmdr: ${cagesLeft === 0 ? 'OK' : '0/1'} | Shield: ${sw && sw.disabled ? 'OFF' : 'ON'}${bossRef ? ` | OMEGA P${bossRef.phase}/4` : ''}`;
      }
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      objEl.textContent = `Wave ${waveIndex + 1} | Score: ${endlessScore} | Combo: x${combo.toFixed(1)} | Hostiles: ${enemies.length + spawnQueue.length}`;
    } else if (currentLevel.type === 'invasion') {
      const vehLeft = structures.filter((s) => s.kind === 'commandVehicle').length;
      const ptsCaptured = structures.filter((s) => s.kind === 'controlPoint' && s.captured).length;
      objEl.textContent = `Wave ${waveIndex + 1}/5 | Vehicles: ${3 - vehLeft}/3 | Points: ${ptsCaptured}/2 | Commanders: ${lv9BossStage}/3`;
    } else if (currentLevel.type === 'hqInfiltration') {
      const secLeft = structures.filter((s) => s.kind === 'secSystem').length;
      const storageLeft = structures.filter((s) => s.kind === 'weaponStorage').length;
      const cmdPC = structures.find((s) => s.kind === 'commandComputer');
      if (escapeActive) {
        objEl.textContent = `HQ SELF-DESTRUCT IN ${Math.ceil(escapeCountdown)}s! ESCAPE EAST!`;
      } else {
        objEl.textContent = `Sec: ${3 - secLeft}/3 | Storage: ${storageLeft === 0 ? 'OK' : '1'} | Cmd: ${cmdPC && cmdPC.hacked ? 'OK' : 'HACK'}${bossRef ? ' | Defeat Cyber Mech' : ''}`;
      }
    } else if (currentLevel.type === 'ambush') {
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);
      // 3 Emergency Communication Towers
      [
        { x: 420, y: 260 },
        { x: 1580, y: 260 },
        { x: 960, y: 1120 }
      ].forEach((ct) => {
        structures.push({ kind: 'commTower', x: ct.x, y: ct.y, radius: 28, hp: 9999, maxHp: 9999, activated: false });
      });

      // Initial Ammo, Health & Combat Shield pickups
      pickups.push(
        { x: worldW * 0.5 - 120, y: worldH * 0.5, type: 'ammo', value: 25, color: '#fbbf24', life: 999 },
        { x: worldW * 0.5 + 120, y: worldH * 0.5, type: 'shield', value: 6, color: '#38bdf8', life: 999 },
        { x: worldW * 0.5, y: worldH * 0.5 - 120, type: 'hp', value: 50, color: '#00ff9d', life: 999 }
      );
      escapeZone = { x: worldW - 130, y: worldH * 0.5, radius: 58, active: false };
    } else if (currentLevel.type === 'rescueFactory') {
      const aliveCount = squad.filter((s) => !s.dead).length;
      if (escapeActive) {
        objEl.textContent = `ESCAPE TO EAST EXIT: ${Math.ceil(escapeCountdown)}s! | Squad: ${aliveCount}`;
      } else {
        const area = active.x < 430 ? 'Entrance' : active.x < 890 ? 'Checkpoint' : active.x < 1470 ? 'Chambers' : 'Elite Arena';
        objEl.textContent = `${area} — Rescued: ${rescuedCount}/5 | Squad: ${aliveCount}${bossRef ? ' | Defeat Elite Defender' : ''}`;
      }
    } else if (currentLevel.type === 'factory') {
      objEl.textContent = `Destroy Assembly Pods (${structures.filter((s) => s.kind === 'spawner').length} remaining)`;
    } else if (currentLevel.type === 'survive') {
      objEl.textContent = `Survive the Ambush: ${Math.ceil(surviveTimer)}s remaining`;
    } else if (currentLevel.type === 'hq') {
      objEl.textContent = 'Destroy the Crimson Citadel HQ';
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      // Area 1 & 3: 5 Elite Enemy Waves
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);

      // Area 2: 4 Power Generators
      [
        { x: 640, y: 320 },
        { x: 640, y: 1220 },
        { x: 840, y: 540 },
        { x: 840, y: 1000 }
      ].forEach((g) => {
        structures.push({ kind: 'generator', x: g.x, y: g.y, radius: 28, hp: 230, maxHp: 230 });
      });

      // Area 4: Captured Allied Commander
      structures.push({ kind: 'cage', x: 1640, y: 775, radius: 28, hp: 180, maxHp: 180, rescueBot: 'commander' });

      // Area 5: Omega Shield Control Room
      structures.push({ kind: 'omegaSwitch', x: 2000, y: 775, radius: 26, hp: 9999, maxHp: 9999, disabled: false });

      // Area 6: OMEGA PRIME Boss (shielded until generators & omegaSwitch are cleared)
      const omega = spawnEnemy('omegaPrime', 2560, worldH * 0.5);
      if (omega) omega.shielded = true;

      // Pickups
      pickups.push(
        { x: 420, y: 775, type: 'energy', value: 50, color: '#00f0ff', life: 999 },
        { x: 1120, y: 775, type: 'hp', value: 60, color: '#00ff9d', life: 999 },
        { x: 1800, y: 775, type: 'hp', value: 65, color: '#00ff9d', life: 999 },
        { x: 2140, y: 775, type: 'energy', value: 60, color: '#00f0ff', life: 999 }
      );

      // Area 7: Final Escape Exit
      escapeZone = { x: worldW - 130, y: worldH * 0.5, radius: 60, active: false };
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      const gensLeft = structures.filter((s) => s.kind === 'generator').length;
      const sw = structures.find((s) => s.kind === 'omegaSwitch');
      const cagesLeft = structures.filter((s) => s.kind === 'cage').length;
      if (escapeActive) {
        objEl.textContent = `ESCAPE OMEGA FORTRESS IN ${Math.ceil(escapeCountdown)}s!`;
      } else {
        objEl.textContent = `Wave ${waveIndex + 1}/5 | Gens: ${4 - gensLeft}/4 | Cmdr: ${cagesLeft === 0 ? 'OK' : '0/1'} | Shield: ${sw && sw.disabled ? 'OFF' : 'ON'}${bossRef ? ` | OMEGA P${bossRef.phase}/4` : ''}`;
      }
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      objEl.textContent = `Wave ${waveIndex + 1} | Score: ${endlessScore} | Combo: x${combo.toFixed(1)} | Hostiles: ${enemies.length + spawnQueue.length}`;
    } else if (currentLevel.type === 'invasion') {
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);
      // Area 2: 3 Enemy Command Vehicles
      [
        { x: 760, y: 360 },
        { x: 860, y: 750 },
        { x: 760, y: 1140 }
      ].forEach((v) => {
        structures.push({ kind: 'commandVehicle', x: v.x, y: v.y, radius: 34, hp: 270, maxHp: 270 });
      });

      // Area 3: Rescue Allied Reinforcement Robots + 2 Strategic Control Points
      structures.push(
        { kind: 'cage', x: 1220, y: 340, radius: 26, hp: 160, maxHp: 160, rescueBot: 'shield' },
        { kind: 'cage', x: 1220, y: 1160, radius: 26, hp: 160, maxHp: 160, rescueBot: 'medic' },
        { kind: 'controlPoint', x: 1120, y: 750, radius: 58, hp: 9999, maxHp: 9999, progress: 0, captured: false },
        { kind: 'controlPoint', x: 1720, y: 750, radius: 58, hp: 9999, maxHp: 9999, progress: 0, captured: false }
      );

      pickups.push(
        { x: 560, y: 750, type: 'hp', value: 55, color: '#00ff9d', life: 999 },
        { x: 1350, y: 750, type: 'energy', value: 55, color: '#00f0ff', life: 999 },
        { x: 1960, y: 750, type: 'hp', value: 65, color: '#00ff9d', life: 999 }
      );
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      // Area 1 & 3: 5 Elite Enemy Waves
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);

      // Area 2: 4 Power Generators
      [
        { x: 640, y: 320 },
        { x: 640, y: 1220 },
        { x: 840, y: 540 },
        { x: 840, y: 1000 }
      ].forEach((g) => {
        structures.push({ kind: 'generator', x: g.x, y: g.y, radius: 28, hp: 230, maxHp: 230 });
      });

      // Area 4: Captured Allied Commander
      structures.push({ kind: 'cage', x: 1640, y: 775, radius: 28, hp: 180, maxHp: 180, rescueBot: 'commander' });

      // Area 5: Omega Shield Control Room
      structures.push({ kind: 'omegaSwitch', x: 2000, y: 775, radius: 26, hp: 9999, maxHp: 9999, disabled: false });

      // Area 6: OMEGA PRIME Boss (shielded until generators & omegaSwitch are cleared)
      const omega = spawnEnemy('omegaPrime', 2560, worldH * 0.5);
      if (omega) omega.shielded = true;

      // Pickups
      pickups.push(
        { x: 420, y: 775, type: 'energy', value: 50, color: '#00f0ff', life: 999 },
        { x: 1120, y: 775, type: 'hp', value: 60, color: '#00ff9d', life: 999 },
        { x: 1800, y: 775, type: 'hp', value: 65, color: '#00ff9d', life: 999 },
        { x: 2140, y: 775, type: 'energy', value: 60, color: '#00f0ff', life: 999 }
      );

      // Area 7: Final Escape Exit
      escapeZone = { x: worldW - 130, y: worldH * 0.5, radius: 60, active: false };
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      const gensLeft = structures.filter((s) => s.kind === 'generator').length;
      const sw = structures.find((s) => s.kind === 'omegaSwitch');
      const cagesLeft = structures.filter((s) => s.kind === 'cage').length;
      if (escapeActive) {
        objEl.textContent = `ESCAPE OMEGA FORTRESS IN ${Math.ceil(escapeCountdown)}s!`;
      } else {
        objEl.textContent = `Wave ${waveIndex + 1}/5 | Gens: ${4 - gensLeft}/4 | Cmdr: ${cagesLeft === 0 ? 'OK' : '0/1'} | Shield: ${sw && sw.disabled ? 'OFF' : 'ON'}${bossRef ? ` | OMEGA P${bossRef.phase}/4` : ''}`;
      }
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      objEl.textContent = `Wave ${waveIndex + 1} | Score: ${endlessScore} | Combo: x${combo.toFixed(1)} | Hostiles: ${enemies.length + spawnQueue.length}`;
    } else if (currentLevel.type === 'invasion') {
      const vehLeft = structures.filter((s) => s.kind === 'commandVehicle').length;
      const ptsCaptured = structures.filter((s) => s.kind === 'controlPoint' && s.captured).length;
      objEl.textContent = `Wave ${waveIndex + 1}/5 | Vehicles: ${3 - vehLeft}/3 | Points: ${ptsCaptured}/2 | Commanders: ${lv9BossStage}/3`;
    } else if (currentLevel.type === 'hqInfiltration') {
      // Area 1: HQ Exterior
      spawnEnemy('commanderGuard', 320, 420);
      spawnEnemy('commanderGuard', 320, 1020);
      structures.push(
        { kind: 'barrel', x: 350, y: 725, radius: 16, hp: 35, maxHp: 35 },
        { kind: 'barrel', x: 1080, y: 650, radius: 16, hp: 35, maxHp: 35 },
        { kind: 'barrel', x: 1220, y: 790, radius: 16, hp: 35, maxHp: 35 }
      );

      // Area 2: Security Checkpoint (Cameras + 3 Security Systems + Hacking Terminal)
      cameras = [
        { x: 560, y: 240, baseAngle: Math.PI * 0.45, angle: Math.PI * 0.45, range: 230, sweep: 0.7, speed: 1.4, alertTimer: 0 },
        { x: 760, y: 1200, baseAngle: -Math.PI * 0.45, angle: -Math.PI * 0.45, range: 230, sweep: 0.7, speed: 1.4, alertTimer: 0 }
      ];
      structures.push(
        { kind: 'secSystem', x: 640, y: 520, radius: 22, hp: 160, maxHp: 160 },
        { kind: 'secSystem', x: 640, y: 920, radius: 22, hp: 160, maxHp: 160 },
        { kind: 'secSystem', x: 1580, y: 420, radius: 22, hp: 160, maxHp: 160 },
        { kind: 'terminal', x: 840, y: 725, radius: 22, hp: 9999, maxHp: 9999, hacked: false, unlocks: [] }
      );

      // Area 3: Weapons Storage
      structures.push({ kind: 'weaponStorage', x: 1160, y: 725, radius: 36, hp: 340, maxHp: 340 });
      spawnEnemy('plasmaShooter', 1120, 380);
      spawnEnemy('shieldGuardian', 1240, 1020);

      // Area 4: Command Centre (Central Command Computer)
      structures.push({ kind: 'commandComputer', x: 1650, y: 725, radius: 30, hp: 9999, maxHp: 9999, hacked: false });
      spawnEnemy('stealthAssassin', 1620, 980);
      spawnEnemy('commanderGuard', 1720, 480);

      // Pickups
      pickups.push(
        { x: 480, y: 725, type: 'hp', value: 50, color: '#00ff9d', life: 999 },
        { x: 1020, y: 725, type: 'energy', value: 50, color: '#00f0ff', life: 999 },
        { x: 1480, y: 725, type: 'hp', value: 55, color: '#00ff9d', life: 999 }
      );

      escapeZone = { x: worldW - 130, y: worldH * 0.5, radius: 58, active: false };
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      // Area 1 & 3: 5 Elite Enemy Waves
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);

      // Area 2: 4 Power Generators
      [
        { x: 640, y: 320 },
        { x: 640, y: 1220 },
        { x: 840, y: 540 },
        { x: 840, y: 1000 }
      ].forEach((g) => {
        structures.push({ kind: 'generator', x: g.x, y: g.y, radius: 28, hp: 230, maxHp: 230 });
      });

      // Area 4: Captured Allied Commander
      structures.push({ kind: 'cage', x: 1640, y: 775, radius: 28, hp: 180, maxHp: 180, rescueBot: 'commander' });

      // Area 5: Omega Shield Control Room
      structures.push({ kind: 'omegaSwitch', x: 2000, y: 775, radius: 26, hp: 9999, maxHp: 9999, disabled: false });

      // Area 6: OMEGA PRIME Boss (shielded until generators & omegaSwitch are cleared)
      const omega = spawnEnemy('omegaPrime', 2560, worldH * 0.5);
      if (omega) omega.shielded = true;

      // Pickups
      pickups.push(
        { x: 420, y: 775, type: 'energy', value: 50, color: '#00f0ff', life: 999 },
        { x: 1120, y: 775, type: 'hp', value: 60, color: '#00ff9d', life: 999 },
        { x: 1800, y: 775, type: 'hp', value: 65, color: '#00ff9d', life: 999 },
        { x: 2140, y: 775, type: 'energy', value: 60, color: '#00f0ff', life: 999 }
      );

      // Area 7: Final Escape Exit
      escapeZone = { x: worldW - 130, y: worldH * 0.5, radius: 60, active: false };
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      const gensLeft = structures.filter((s) => s.kind === 'generator').length;
      const sw = structures.find((s) => s.kind === 'omegaSwitch');
      const cagesLeft = structures.filter((s) => s.kind === 'cage').length;
      if (escapeActive) {
        objEl.textContent = `ESCAPE OMEGA FORTRESS IN ${Math.ceil(escapeCountdown)}s!`;
      } else {
        objEl.textContent = `Wave ${waveIndex + 1}/5 | Gens: ${4 - gensLeft}/4 | Cmdr: ${cagesLeft === 0 ? 'OK' : '0/1'} | Shield: ${sw && sw.disabled ? 'OFF' : 'ON'}${bossRef ? ` | OMEGA P${bossRef.phase}/4` : ''}`;
      }
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      objEl.textContent = `Wave ${waveIndex + 1} | Score: ${endlessScore} | Combo: x${combo.toFixed(1)} | Hostiles: ${enemies.length + spawnQueue.length}`;
    } else if (currentLevel.type === 'invasion') {
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);
      // Area 2: 3 Enemy Command Vehicles
      [
        { x: 760, y: 360 },
        { x: 860, y: 750 },
        { x: 760, y: 1140 }
      ].forEach((v) => {
        structures.push({ kind: 'commandVehicle', x: v.x, y: v.y, radius: 34, hp: 270, maxHp: 270 });
      });

      // Area 3: Rescue Allied Reinforcement Robots + 2 Strategic Control Points
      structures.push(
        { kind: 'cage', x: 1220, y: 340, radius: 26, hp: 160, maxHp: 160, rescueBot: 'shield' },
        { kind: 'cage', x: 1220, y: 1160, radius: 26, hp: 160, maxHp: 160, rescueBot: 'medic' },
        { kind: 'controlPoint', x: 1120, y: 750, radius: 58, hp: 9999, maxHp: 9999, progress: 0, captured: false },
        { kind: 'controlPoint', x: 1720, y: 750, radius: 58, hp: 9999, maxHp: 9999, progress: 0, captured: false }
      );

      pickups.push(
        { x: 560, y: 750, type: 'hp', value: 55, color: '#00ff9d', life: 999 },
        { x: 1350, y: 750, type: 'energy', value: 55, color: '#00f0ff', life: 999 },
        { x: 1960, y: 750, type: 'hp', value: 65, color: '#00ff9d', life: 999 }
      );
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      // Area 1 & 3: 5 Elite Enemy Waves
      spawnQueue = LevelBuilder.expandWaveList(currentLevel.waves[0]);

      // Area 2: 4 Power Generators
      [
        { x: 640, y: 320 },
        { x: 640, y: 1220 },
        { x: 840, y: 540 },
        { x: 840, y: 1000 }
      ].forEach((g) => {
        structures.push({ kind: 'generator', x: g.x, y: g.y, radius: 28, hp: 230, maxHp: 230 });
      });

      // Area 4: Captured Allied Commander
      structures.push({ kind: 'cage', x: 1640, y: 775, radius: 28, hp: 180, maxHp: 180, rescueBot: 'commander' });

      // Area 5: Omega Shield Control Room
      structures.push({ kind: 'omegaSwitch', x: 2000, y: 775, radius: 26, hp: 9999, maxHp: 9999, disabled: false });

      // Area 6: OMEGA PRIME Boss (shielded until generators & omegaSwitch are cleared)
      const omega = spawnEnemy('omegaPrime', 2560, worldH * 0.5);
      if (omega) omega.shielded = true;

      // Pickups
      pickups.push(
        { x: 420, y: 775, type: 'energy', value: 50, color: '#00f0ff', life: 999 },
        { x: 1120, y: 775, type: 'hp', value: 60, color: '#00ff9d', life: 999 },
        { x: 1800, y: 775, type: 'hp', value: 65, color: '#00ff9d', life: 999 },
        { x: 2140, y: 775, type: 'energy', value: 60, color: '#00f0ff', life: 999 }
      );

      // Area 7: Final Escape Exit
      escapeZone = { x: worldW - 130, y: worldH * 0.5, radius: 60, active: false };
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      spawnQueue = ['scout', 'scout', 'trooper', 'drone', 'workerBot'];
      pickups.push(
        { x: worldW * 0.5 - 80, y: worldH * 0.5, type: 'energy', value: 40, color: '#00f0ff', life: 60 },
        { x: worldW * 0.5 + 80, y: worldH * 0.5, type: 'hp', value: 45, color: '#00ff9d', life: 60 }
      );
    } else if (currentLevel.type === 'finalWar') {
      const gensLeft = structures.filter((s) => s.kind === 'generator').length;
      const sw = structures.find((s) => s.kind === 'omegaSwitch');
      const cagesLeft = structures.filter((s) => s.kind === 'cage').length;
      if (escapeActive) {
        objEl.textContent = `ESCAPE OMEGA FORTRESS IN ${Math.ceil(escapeCountdown)}s!`;
      } else {
        objEl.textContent = `Wave ${waveIndex + 1}/5 | Gens: ${4 - gensLeft}/4 | Cmdr: ${cagesLeft === 0 ? 'OK' : '0/1'} | Shield: ${sw && sw.disabled ? 'OFF' : 'ON'}${bossRef ? ` | OMEGA P${bossRef.phase}/4` : ''}`;
      }
    } else if (currentLevel.type === 'bossRush') {
      spawnEnemy(BOSS_RUSH_SEQ[0], worldW - 260, worldH * 0.5);
    } else if (currentLevel.type === 'bossRush') {
      objEl.textContent = `BOSS RUSH (${bossRushDiff.toUpperCase()}) — Boss ${Math.min(9, bossRushIdx + 1)}/9 | DMG: ${totalDamageDealt}`;
    } else if (currentLevel.type === 'endless') {
      objEl.textContent = `Wave ${waveIndex + 1} | Score: ${endlessScore} | Combo: x${combo.toFixed(1)} | Hostiles: ${enemies.length + spawnQueue.length}`;
    } else if (currentLevel.type === 'invasion') {
      const vehLeft = structures.filter((s) => s.kind === 'commandVehicle').length;
      const ptsCaptured = structures.filter((s) => s.kind === 'controlPoint' && s.captured).length;
      objEl.textContent = `Wave ${waveIndex + 1}/5 | Vehicles: ${3 - vehLeft}/3 | Points: ${ptsCaptured}/2 | Commanders: ${lv9BossStage}/3`;
    } else if (currentLevel.type === 'hqInfiltration') {
      const secLeft = structures.filter((s) => s.kind === 'secSystem').length;
      const storageLeft = structures.filter((s) => s.kind === 'weaponStorage').length;
      const cmdPC = structures.find((s) => s.kind === 'commandComputer');
      if (escapeActive) {
        objEl.textContent = `HQ SELF-DESTRUCT IN ${Math.ceil(escapeCountdown)}s! ESCAPE EAST!`;
      } else {
        objEl.textContent = `Sec: ${3 - secLeft}/3 | Storage: ${storageLeft === 0 ? 'OK' : '1'} | Cmd: ${cmdPC && cmdPC.hacked ? 'OK' : 'HACK'}${bossRef ? ' | Defeat Cyber Mech' : ''}`;
      }
    } else if (currentLevel.type === 'ambush') {
      const towersOnline = structures.filter((s) => s.kind === 'commTower' && s.activated).length;
      if (escapeActive) {
        objEl.textContent = `EXTRACTION IN ${Math.ceil(escapeCountdown)}s! | Ammo: ${active.ammo}/${active.maxAmmo}`;
      } else {
        objEl.textContent = `Wave ${waveIndex + 1}/6 | Towers: ${towersOnline}/3 | Ammo: ${active.ammo}/${active.maxAmmo}`;
      }
    } else if (currentLevel.type === 'factoryRun') {
      const machinesLeft = structures.filter((s) => s.kind === 'spawner').length;
      if (escapeActive) {
        objEl.textContent = `ESCAPE TO EAST EXIT: ${Math.ceil(escapeCountdown)}s!`;
      } else {
        objEl.textContent = `Machines: ${4 - machinesLeft}/4 | Power: ${powerDisabled ? 'OFF' : 'ON'}${bossRef ? ' | Defeat Factory Guardian' : ''}`;
      }
    } else if (currentLevel.type === 'megaBase') {
      const gensLeft = structures.filter((s) => s.kind === 'generator').length;
      if (escapeActive) {
        objEl.textContent = `ESCAPE TO EAST EXIT: ${Math.ceil(escapeCountdown)}s!`;
      } else if (gensLeft > 0) {
        objEl.textContent = `Destroy Shield Generators (${3 - gensLeft}/3) to disable Boss Shield`;
      } else if (bossRef) {
        objEl.textContent = `MEGA DESTROYER — Phase ${bossRef.phase}/3${bossRef.weakPointExposed ? ' (WEAK-POINT EXPOSED!)' : ''}`;
      }
    } else if (currentLevel.type === 'boss') {
      objEl.textContent = bossRef ? `Defeat ${bossRef.name}` : 'Clear remaining hostiles';
    }

    // Core bar
    const coreWrap = document.getElementById('hud-core-wrap');
    if (core) {
      coreWrap.classList.remove('hidden');
      const pct = Math.max(0, Math.round((core.hp / core.maxHp) * 100));
      document.getElementById('hud-core-bar').style.width = `${pct}%`;
      document.getElementById('hud-core-text').textContent = `ENERGY CORE: ${pct}%`;
    } else {
      coreWrap.classList.add('hidden');
    }

    // Boss bar
    const bossWrap = document.getElementById('hud-boss-wrap');
    if (bossRef) {
      bossWrap.classList.remove('hidden');
      document.getElementById('hud-boss-bar').style.width = `${Math.max(0, (bossRef.hp / bossRef.maxHp) * 100)}%`;
      document.getElementById('hud-boss-text').textContent = `${bossRef.name}: ${Math.ceil(bossRef.hp)} / ${bossRef.maxHp}`;
    } else {
      bossWrap.classList.add('hidden');
    }

    document.getElementById('hud-coins').textContent = runCoins;
    document.getElementById('hud-mats').textContent = runMats;
    document.getElementById('hud-kills').textContent = kills;
    document.getElementById('hud-special-name').textContent = active.specialName;
    document.getElementById('hud-special-cd').style.height = `${(active.specialCd / active.specialCooldown) * 100}%`;

    // Mini HP bars on squad cards
    squad.forEach((s, idx) => {
      const fill = document.getElementById(`squad-mini-${idx}`);
      if (fill) fill.style.width = `${(s.hp / s.maxHp) * 100}%`;
    });
  }

  function renderSquadHUD() {
    const container = document.getElementById('hud-squad-list');
    container.innerHTML = '';
    squad.forEach((s, idx) => {
      const card = document.createElement('div');
      card.className = `squad-card ${idx === activeIdx ? 'active' : ''} ${s.dead ? 'dead' : ''}`;
      card.innerHTML = `
        <div class="squad-card-top">
          <span style="color:${s.color}">${s.short}</span>
          <span class="squad-key">${idx + 1}</span>
        </div>
        <div class="squad-mini-bar"><div class="squad-mini-fill" id="squad-mini-${idx}" style="width:${(s.hp / s.maxHp) * 100}%"></div></div>
      `;
      card.addEventListener('click', () => switchUnit(idx));
      container.appendChild(card);
    });
  }

  function render() {
    const theme = currentLevel ? currentLevel.theme : { bg: '#060913', grid: 'rgba(0,240,255,0.08)', wall: '#13294b', wallGlow: '#00f0ff' };
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    const sx = cam.shake ? (Math.random() - 0.5) * cam.shake * 2 : 0;
    const sy = cam.shake ? (Math.random() - 0.5) * cam.shake * 2 : 0;
    ctx.translate(-cam.x + sx, -cam.y + sy);

    // Draw tactical grid
    ctx.strokeStyle = theme.grid;
    ctx.lineWidth = 1;
    const step = 64;
    for (let x = 0; x <= worldW; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, worldH);
      ctx.stroke();
    }
    for (let y = 0; y <= worldH; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(worldW, y);
      ctx.stroke();
    }

    // World border
    ctx.strokeStyle = theme.wallGlow;
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, worldW - 8, worldH - 8);

    // Obstacles
    obstacles.forEach((o) => {
      ctx.fillStyle = theme.wall;
      ctx.strokeStyle = theme.wallGlow;
      ctx.lineWidth = 2;
      ctx.fillRect(o.x, o.y, o.w, o.h);
      ctx.strokeRect(o.x, o.y, o.w, o.h);
    });

    if (core) Entities.drawCore(ctx, core);
    conveyorBelts.forEach((b) => Entities.drawConveyorBelt(ctx, b));
    crushers.forEach((cr) => Entities.drawCrusher(ctx, cr));
    allyTurrets.forEach((t) => Entities.drawAllyTurret(ctx, t));
    if (escapeZone) Entities.drawEscapeZone(ctx, escapeZone);
    shockwaves.forEach((sw) => Entities.drawShockwave(ctx, sw));
    cameras.forEach((c) => Entities.drawCamera(ctx, c));
    laserTraps.forEach((tr) => Entities.drawLaserTrap(ctx, tr));
    movingLasers.forEach((l) => Entities.drawMovingLaser(ctx, l));
    structures.forEach((s) => Entities.drawStructure(ctx, s));
    pickups.forEach((p) => Entities.drawPickup(ctx, p));

    // Squad & Enemies
    squad.forEach((s, idx) => {
      if (!s.dead) Entities.drawRobotSprite(ctx, s, idx === activeIdx);
      else if (currentLevel && currentLevel.type === 'ambush') Entities.drawReviveBeacon(ctx, s);
    });
    enemies.forEach((e) => Entities.drawRobotSprite(ctx, e, false));

    // Projectiles
    projectiles.forEach((p) => {
      if (window.RobotSquad.ProjectileRenderer) {
        window.RobotSquad.ProjectileRenderer.drawProjectile(ctx, p);
      } else {
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    });

    // Particles
    if (window.RobotSquad.VFX) window.RobotSquad.VFX.renderWorld(ctx);
    if (window.RobotSquad.DamageNumbers) window.RobotSquad.DamageNumbers.render(ctx);
    particles.forEach((pt) => {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    // Floating texts
    ctx.font = 'bold 13px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    floatTexts.forEach((ft) => {
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    });
    ctx.globalAlpha = 1;

    ctx.restore();
    if (window.RobotSquad.VFX) window.RobotSquad.VFX.renderOverlay(ctx, canvas.width, canvas.height);

    // Live Tactical Minimap & Telemetry
    if (window.RobotSquad.HudManager && state === 'playing') {
      const mm = document.getElementById('hud-minimap');
      if (mm) {
        window.RobotSquad.HudManager.renderMinimap(mm.getContext('2d'), {
          worldW, worldH, obstacles, squad, activeIdx, enemies, core, escapeZone
        });
      }
      window.RobotSquad.HudManager.updateTelemetry(formationMode, combo, squad);
    }

    // Level 8 Red Emergency Lighting during self-destruct
    if (currentLevel && currentLevel.type === 'hqInfiltration' && escapeActive && state === 'playing') {
      const pulse = 0.08 + Math.abs(Math.sin(elapsed * 5)) * 0.14;
      ctx.fillStyle = `rgba(255, 15, 35, ${pulse})`;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    // Level 7 Dark Canyon / Ruined City rain & vignette
    if (currentLevel && currentLevel.id === 7 && state === 'playing') {
      Entities.drawWeatherRain(ctx, canvas.width, canvas.height);
      const grad = ctx.createRadialGradient(
        canvas.width / 2, canvas.height / 2, 160,
        canvas.width / 2, canvas.height / 2, Math.max(canvas.width, canvas.height) * 0.65
      );
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, 'rgba(3,4,10,0.72)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
  }

  // Input listeners
  window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (state !== 'playing') return;
    if (e.code >= 'Digit1' && e.code <= 'Digit5') {
      switchUnit(Number(e.code.replace('Digit', '')) - 1);
    } else if (e.code === 'Tab' || e.code === 'KeyQ') {
      e.preventDefault();
      cycleUnit();
    } else if (e.code === 'KeyE') {
      triggerSpecial(squad[activeIdx]);
    } else if (e.code === 'KeyR') {
      rallySquad();
    } else if (e.code === 'KeyG' && core) {
      guardCoreMode = !guardCoreMode;
      showBanner(guardCoreMode ? 'SQUAD ORDER: GUARD ENERGY CORE' : 'SQUAD ORDER: FOLLOW COMMANDER', 1800);
    } else if (e.code === 'KeyF') {
      const modes = ['circle', 'line', 'wedge'];
      formationMode = modes[(modes.indexOf(formationMode) + 1) % modes.length];
      showBanner(`FORMATION: ${formationMode.toUpperCase()}`, 1400);
    } else if (e.code === 'KeyU') {
      triggerUltimate();
    } else if (e.code === 'KeyC') {
      triggerTeamCombo();
    } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      dashUnit(squad[activeIdx]);
    } else if (e.code === 'KeyP' || e.code === 'Escape') {
      window.RobotSquad.UI.togglePause();
    }
  });

  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
  });

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
  });

  canvas.addEventListener('mousedown', (e) => {
    if (state !== 'playing') return;
    if (e.button === 0) mouse.down = true;
    if (e.button === 2) triggerSpecial(squad[activeIdx]);
  });

  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) mouse.down = false;
  });

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  function startEndlessMode(onEnd) {
    const endlessCfg = {
      id: 99,
      name: 'Endless Survival',
      subtitle: 'Infinite enemy waves',
      type: 'endless',
      theme: { bg: '#070a18', grid: 'rgba(0,240,255,0.10)', wall: '#162447', wallGlow: '#00f0ff' },
      width: 1900,
      height: 1300,
      rewardCoins: 0,
      rewardMats: 0
    };
    LEVELS.push(endlessCfg);
    startLevel(99, (res) => {
      LEVELS.pop();
      onEnd(res);
    });
  }

  function startBossRushMode(difficulty, onEnd) {
    bossRushDiff = difficulty || 'normal';
    const rushCfg = {
      id: 98,
      name: 'Boss Rush',
      subtitle: '9 consecutive bosses',
      type: 'bossRush',
      theme: { bg: '#110617', grid: 'rgba(255,42,85,0.11)', wall: '#31102a', wallGlow: '#ff2a55' },
      width: 1900,
      height: 1300,
      rewardCoins: 450,
      rewardMats: 15
    };
    LEVELS.push(rushCfg);
    startLevel(98, (res) => {
      LEVELS.pop();
      onEnd(res);
    });
  }

  return {
    startLevel,
    startEndlessMode,
    startBossRushMode,
    getBossRushDiff: () => bossRushDiff,
    pause: () => { if (state === 'playing') state = 'paused'; },
    resume: () => { if (state === 'paused') state = 'playing'; },
    stop: () => { state = 'menu'; },
    getState: () => state,
    getCurrentLevelId: () => currentLevel ? currentLevel.id : 1,
    triggerActiveSpecial: () => triggerSpecial(squad[activeIdx]),
    triggerUltimate,
    triggerTeamCombo,
    cycleFormation: () => {
      const modes = ['circle', 'line', 'wedge'];
      formationMode = modes[(modes.indexOf(formationMode) + 1) % modes.length];
      showBanner(`FORMATION: ${formationMode.toUpperCase()}`, 1400);
    },
    toggleGuardCore: () => {
      if (!core) return;
      guardCoreMode = !guardCoreMode;
      showBanner(guardCoreMode ? 'SQUAD ORDER: GUARD ENERGY CORE' : 'SQUAD ORDER: FOLLOW COMMANDER', 1800);
    },
    dashActive: () => dashUnit(squad[activeIdx]),
    cycleUnit,
    rallySquad,
    setTouchMove: (active, dx, dy) => { touch.active = active; touch.dx = dx; touch.dy = dy; },
    setTouchFire: (firing) => { touch.firing = firing; }
  };
})();
