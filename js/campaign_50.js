// Ultimate Campaign Expansion: 15 New Enemies, 8 New Bosses, Levels 11-50, and New Customization
(function () {
  const RS = window.RobotSquad;
  const { ENEMY_TYPES, LEVELS, CUSTOMIZATION } = RS;

  // 15 New Enemy Robot Types
  Object.assign(ENEMY_TYPES, {
    ancientSentinel: { id: 'ancientSentinel', name: 'Ancient Sentinel', hp: 145, speed: 125, radius: 18, damage: 17, fireRate: 1.15, range: 360, color: '#eab308', ai: 'shooter', coins: 20, mats: 1 },
    sandRaider: { id: 'sandRaider', name: 'Sand Raider', hp: 105, speed: 225, radius: 15, damage: 15, fireRate: 0.85, range: 260, color: '#f59e0b', ai: 'interceptor', coins: 18, mats: 1 },
    cryoTrooper: { id: 'cryoTrooper', name: 'Cryo Trooper', hp: 135, speed: 135, radius: 17, damage: 16, fireRate: 1.1, range: 380, color: '#38bdf8', ai: 'flanker', coins: 20, mats: 1 },
    shadowMutant: { id: 'shadowMutant', name: 'Shadow Mutant', hp: 125, speed: 230, radius: 16, damage: 19, fireRate: 0.9, range: 340, color: '#a855f7', ai: 'stealthDrone', coins: 22, mats: 1 },
    nuclearDrone: { id: 'nuclearDrone', name: 'Nuclear Drone', hp: 115, speed: 180, radius: 15, damage: 22, fireRate: 1.25, range: 400, color: '#84cc16', ai: 'rocketBot', coins: 24, mats: 1 },
    skyInterceptor: { id: 'skyInterceptor', name: 'Sky Interceptor', hp: 130, speed: 240, radius: 15, damage: 18, fireRate: 0.88, range: 370, color: '#60a5fa', ai: 'securityDrone', coins: 24, mats: 1 },
    alienScout: { id: 'alienScout', name: 'Alien Scout', hp: 140, speed: 245, radius: 15, damage: 20, fireRate: 0.82, range: 300, color: '#22d3ee', ai: 'interceptor', coins: 26, mats: 1 },
    crystalGolem: { id: 'crystalGolem', name: 'Crystal Golem', hp: 360, speed: 95, radius: 25, damage: 28, fireRate: 1.3, range: 360, color: '#e879f9', ai: 'shieldGuardian', coins: 38, mats: 2 },
    hiveDrone: { id: 'hiveDrone', name: 'Hive Drone', hp: 110, speed: 235, radius: 13, damage: 16, fireRate: 0.95, range: 310, color: '#34d399', ai: 'swarmDrone', coins: 20, mats: 1 },
    voidStalker: { id: 'voidStalker', name: 'Void Stalker', hp: 195, speed: 225, radius: 17, damage: 24, fireRate: 0.9, range: 380, color: '#c084fc', ai: 'stealthDrone', coins: 32, mats: 2 },
    mirrorClone: { id: 'mirrorClone', name: 'Mirror Clone', hp: 220, speed: 205, radius: 17, damage: 24, fireRate: 0.85, range: 430, color: '#f472b6', ai: 'eliteHunter', coins: 35, mats: 2 },
    jungleBeast: { id: 'jungleBeast', name: 'Jungle Beast', hp: 250, speed: 215, radius: 20, damage: 28, fireRate: 0.85, range: 85, color: '#10b981', ai: 'hunterBot', coins: 36, mats: 2 },
    rogueAiUnit: { id: 'rogueAiUnit', name: 'Rogue AI Unit', hp: 240, speed: 185, radius: 18, damage: 26, fireRate: 0.95, range: 460, color: '#fb7185', ai: 'kiter', coins: 38, mats: 2 },
    apocalypseGuard: { id: 'apocalypseGuard', name: 'Apocalypse Guard', hp: 420, speed: 120, radius: 24, damage: 32, fireRate: 1.1, range: 400, color: '#ef4444', ai: 'heavy', coins: 46, mats: 3 },
    creatorBot: { id: 'creatorBot', name: 'Creator Bot', hp: 380, speed: 190, radius: 21, damage: 32, fireRate: 0.85, range: 460, color: '#fde047', ai: 'eliteHunter', coins: 52, mats: 3 }
  });

  // 8 New Boss Characters (Levels 15, 20, 25, 30, 35, 40, 45, 50)
  Object.assign(ENEMY_TYPES, {
    ancientGuardian: { id: 'ancientGuardian', name: 'ANCIENT GUARDIAN', hp: 1850, speed: 105, radius: 38, damage: 26, fireRate: 0.92, range: 500, color: '#eab308', ai: 'multiPhaseBoss', coins: 300, mats: 10 },
    titanX: { id: 'titanX', name: 'TITAN X', hp: 2300, speed: 112, radius: 42, damage: 29, fireRate: 0.88, range: 520, color: '#f97316', ai: 'multiPhaseBoss', coins: 380, mats: 12 },
    galaxyDestroyer: { id: 'galaxyDestroyer', name: 'GALAXY DESTROYER', hp: 2800, speed: 122, radius: 42, damage: 32, fireRate: 0.82, range: 550, color: '#22d3ee', ai: 'multiPhaseBoss', coins: 460, mats: 14 },
    voidEmperor: { id: 'voidEmperor', name: 'VOID EMPEROR', hp: 3300, speed: 132, radius: 40, damage: 34, fireRate: 0.78, range: 560, color: '#c084fc', ai: 'multiPhaseBoss', coins: 540, mats: 16 },
    colossusPrime: { id: 'colossusPrime', name: 'COLOSSUS PRIME', hp: 3900, speed: 105, radius: 46, damage: 36, fireRate: 0.8, range: 560, color: '#10b981', ai: 'multiPhaseBoss', coins: 620, mats: 18 },
    omegaReborn: { id: 'omegaReborn', name: 'OMEGA REBORN', hp: 4500, speed: 128, radius: 45, damage: 38, fireRate: 0.75, range: 580, color: '#ff2a55', ai: 'multiPhaseBoss', coins: 720, mats: 20 },
    apocalypseMech: { id: 'apocalypseMech', name: 'APOCALYPSE MECH', hp: 5200, speed: 120, radius: 48, damage: 42, fireRate: 0.72, range: 600, color: '#ef4444', ai: 'multiPhaseBoss', coins: 850, mats: 24 },
    godMachine: { id: 'godMachine', name: 'GOD MACHINE', hp: 6800, speed: 130, radius: 52, damage: 46, fireRate: 0.66, range: 640, color: '#fde047', ai: 'godMachine', coins: 1500, mats: 40 }
  });

  // 10 New Robot Skins, 5 New Weapons, 10 New Abilities
  CUSTOMIZATION.skins.push(
    { id: 'ancientGold', name: 'Ancient Relic', rarity: 'Rare', color: '#eab308', cost: 180 },
    { id: 'frostBite', name: 'Frostbite Core', rarity: 'Rare', color: '#7dd3fc', cost: 190 },
    { id: 'nuclearNeon', name: 'Nuclear Isotope', rarity: 'Epic', color: '#84cc16', cost: 240 },
    { id: 'alienPrism', name: 'Alien Prism', rarity: 'Epic', color: '#22d3ee', cost: 270 },
    { id: 'voidShadow', name: 'Void Shadow', rarity: 'Epic', color: '#9333ea', cost: 290 },
    { id: 'mirrorChrome', name: 'Mirror Chrome', rarity: 'Epic', color: '#f472b6', cost: 310 },
    { id: 'colossusJade', name: 'Colossus Jade', rarity: 'Legendary', color: '#10b981', cost: 380 },
    { id: 'omegaRebornSkin', name: 'Omega Reborn', rarity: 'Legendary', color: '#ff0044', cost: 420 },
    { id: 'apocalypseSkin', name: 'Apocalypse Titan', rarity: 'Legendary', color: '#ef4444', cost: 480 },
    { id: 'godMachineSkin', name: 'God Machine Aura', rarity: 'Mythic', color: '#fde047', cost: 600 }
  );

  CUSTOMIZATION.weapons.push(
    { id: 'ancientBeam', name: 'Ancient Solar Beam', cost: 180 },
    { id: 'cryoLance', name: 'Cryo Lance', cost: 220 },
    { id: 'alienDisruptor', name: 'Alien Disruptor', cost: 270 },
    { id: 'voidReaper', name: 'Void Reaper', cost: 330 },
    { id: 'godCannon', name: 'God-Machine Cannon', cost: 450 }
  );

  CUSTOMIZATION.abilities.push(
    { id: 'pierceCore', name: 'Armor Piercer', desc: '+15% Critical Hit Chance', cost: 160 },
    { id: 'nanoShield', name: 'Nano-Barrier', desc: '+1.5s Shield Duration', cost: 180 },
    { id: 'turboDrive', name: 'Turbo Thrusters', desc: '+15% Movement Speed', cost: 190 },
    { id: 'energyCore', name: 'Fusion Reactor', desc: '+35 Max Energy & +3/s Regen', cost: 210 },
    { id: 'bloodLust', name: 'Apex Siphon', desc: '+8 HP restored on kill', cost: 240 },
    { id: 'rapidMatrix', name: 'Hyper-Trigger', desc: '+20% Firing Speed', cost: 260 },
    { id: 'titanArmor', name: 'Titan Plating', desc: '+15% Damage Reduction', cost: 280 },
    { id: 'dashMaster', name: 'Phase Dash', desc: '-30% Dash Cooldown', cost: 300 },
    { id: 'omegaPulse', name: 'Omega Capacitor', desc: '-20% Special Cooldown', cost: 340 },
    { id: 'godBlessing', name: 'Creator Matrix', desc: '+20% Damage & +20% Max HP', cost: 480 }
  );

  // Chapter Themes
  const THEMES = {
    lost: { bg: '#120f08', grid: 'rgba(234,179,8,0.09)', wall: '#332812', wallGlow: '#eab308' },
    frost: { bg: '#071422', grid: 'rgba(56,189,248,0.11)', wall: '#16354d', wallGlow: '#38bdf8' },
    adv: { bg: '#0d140c', grid: 'rgba(132,204,22,0.10)', wall: '#1f3318', wallGlow: '#84cc16' },
    alien: { bg: '#06161c', grid: 'rgba(34,211,238,0.11)', wall: '#113744', wallGlow: '#22d3ee' },
    void: { bg: '#0e071a', grid: 'rgba(192,132,252,0.10)', wall: '#281442', wallGlow: '#c084fc' },
    legend: { bg: '#071612', grid: 'rgba(16,185,129,0.10)', wall: '#12382c', wallGlow: '#10b981' },
    conspiracy: { bg: '#170812', grid: 'rgba(255,42,85,0.10)', wall: '#3b1124', wallGlow: '#ff2a55' },
    apocalypse: { bg: '#1a0707', grid: 'rgba(239,68,68,0.11)', wall: '#421212', wallGlow: '#ef4444' },
    final: { bg: '#141004', grid: 'rgba(253,224,71,0.12)', wall: '#3b300c', wallGlow: '#fde047' }
  };

  // Levels 11-50 Data-Driven Configurations
  const EXPANSION_SPECS = [
    // 11-15: THE LOST TERRITORY
    { id: 11, name: 'Abandoned Kingdom', sub: 'Explore a destroyed robot civilization', type: 'waves', theme: THEMES.lost, hazard: 'lasers', waves: [{ ancientSentinel: 4, sandRaider: 3 }, { ancientSentinel: 5, sandRaider: 4 }, { ancientSentinel: 5, crystalGolem: 1 }], coins: 360, mats: 10 },
    { id: 12, name: 'Desert Storm', sub: 'Survive a dangerous desert battlefield', type: 'survive', surviveTime: 55, theme: THEMES.lost, hazard: 'lasers', coins: 380, mats: 10 },
    { id: 13, name: 'Frozen Fortress', sub: 'Fight enemies in an icy military base', type: 'waves', theme: THEMES.frost, hazard: 'crushers', waves: [{ cryoTrooper: 5, sandRaider: 3 }, { cryoTrooper: 6, heavyLoader: 2 }, { cryoTrooper: 6, crystalGolem: 2 }], coins: 400, mats: 11 },
    { id: 14, name: 'Shadow Laboratory', sub: 'Destroy experimental enemy robots', type: 'factory', spawnerCount: 4, theme: THEMES.void, hazard: 'lasers', guards: { shadowMutant: 6, cryoTrooper: 4 }, coins: 420, mats: 12 },
    { id: 15, name: 'Ancient Guardian', sub: 'Defeat the first ancient robot boss', type: 'boss', bossType: 'ancientGuardian', theme: THEMES.lost, hazard: 'lasers', guards: { ancientSentinel: 3, sandRaider: 3 }, coins: 520, mats: 14 },

    // 16-20: ADVANCED ROBOT WAR
    { id: 16, name: 'Nuclear Power Station', sub: 'Disable enemy energy reactors', type: 'factory', spawnerCount: 4, theme: THEMES.adv, hazard: 'lasers', guards: { nuclearDrone: 6, suppressor: 3 }, coins: 440, mats: 12 },
    { id: 17, name: 'Sky Fortress', sub: 'Fight airborne enemy units', type: 'waves', theme: THEMES.frost, hazard: 'conveyors', waves: [{ skyInterceptor: 6, nuclearDrone: 3 }, { skyInterceptor: 7, weldingDrone: 4 }, { skyInterceptor: 6, nuclearDrone: 4, heavyMech: 2 }], coins: 460, mats: 13 },
    { id: 18, name: 'Cybernetic Prison', sub: 'Rescue captured allied robots', type: 'rescue', cageCount: 4, theme: THEMES.frost, hazard: 'lasers', guards: { cryoTrooper: 5, shadowMutant: 4, turret: 2 }, coins: 480, mats: 13 },
    { id: 19, name: 'War Machine Factory', sub: 'Destroy advanced robot production', type: 'factory', spawnerCount: 5, theme: THEMES.adv, hazard: 'crushers', guards: { nuclearDrone: 5, heavyLoader: 3, skyInterceptor: 4 }, coins: 500, mats: 14 },
    { id: 20, name: 'TITAN X', sub: 'Defeat a massive mechanical boss', type: 'boss', bossType: 'titanX', theme: THEMES.adv, hazard: 'crushers', guards: { nuclearDrone: 4, suppressor: 2 }, coins: 620, mats: 16 },

    // 21-25: ALIEN ROBOT INVASION
    { id: 21, name: 'Unknown Signal', sub: 'Investigate an alien transmission', type: 'waves', theme: THEMES.alien, hazard: 'lasers', waves: [{ alienScout: 6, hiveDrone: 4 }, { alienScout: 7, crystalGolem: 1 }, { alienScout: 6, hiveDrone: 5, crystalGolem: 2 }], coins: 520, mats: 14 },
    { id: 22, name: 'Alien Landing Zone', sub: 'Stop incoming enemy forces', type: 'defend', coreHp: 620, theme: THEMES.alien, hazard: 'none', waves: [{ alienScout: 6, hiveDrone: 5 }, { alienScout: 6, crystalGolem: 2, nuclearDrone: 3 }, { crystalGolem: 3, alienScout: 7, hiveDrone: 5 }], coins: 540, mats: 15 },
    { id: 23, name: 'Crystal Planet', sub: 'Explore an alien energy world', type: 'waves', theme: THEMES.alien, hazard: 'lasers', waves: [{ crystalGolem: 2, hiveDrone: 6 }, { crystalGolem: 3, alienScout: 6 }, { crystalGolem: 4, skyInterceptor: 4 }], coins: 560, mats: 15 },
    { id: 24, name: 'Hive Mind', sub: 'Destroy the alien command network', type: 'hq', hqHp: 1500, theme: THEMES.alien, hazard: 'lasers', guards: { hiveDrone: 7, crystalGolem: 3, turret: 3 }, coins: 580, mats: 16 },
    { id: 25, name: 'GALAXY DESTROYER', sub: 'Defeat the alien invasion commander', type: 'boss', bossType: 'galaxyDestroyer', theme: THEMES.alien, hazard: 'lasers', guards: { alienScout: 4, hiveDrone: 4 }, coins: 700, mats: 18 },

    // 26-30: THE DARK DIMENSION
    { id: 26, name: 'Portal Breach', sub: 'Enter another dimension', type: 'waves', theme: THEMES.void, hazard: 'lasers', waves: [{ voidStalker: 5, shadowMutant: 4 }, { voidStalker: 6, mirrorClone: 2 }, { voidStalker: 6, mirrorClone: 3, crystalGolem: 2 }], coins: 600, mats: 16 },
    { id: 27, name: 'Dark City', sub: 'Fight corrupted robot armies', type: 'waves', theme: THEMES.void, hazard: 'crushers', waves: [{ voidStalker: 6, shadowMutant: 5 }, { mirrorClone: 3, voidStalker: 5 }, { mirrorClone: 4, voidStalker: 6, apocalypseGuard: 1 }], coins: 620, mats: 17 },
    { id: 28, name: 'Mirror World', sub: 'Battle robotic copies of your squad', type: 'waves', theme: THEMES.void, hazard: 'lasers', waves: [{ mirrorClone: 4, voidStalker: 3 }, { mirrorClone: 5, shadowMutant: 4 }, { mirrorClone: 6, voidStalker: 4 }], coins: 640, mats: 17 },
    { id: 29, name: 'Time Collapse', sub: 'Survive changing battlefield environments', type: 'survive', surviveTime: 65, theme: THEMES.void, hazard: 'lasers', coins: 660, mats: 18 },
    { id: 30, name: 'VOID EMPEROR', sub: 'Defeat the ruler of the dark dimension', type: 'boss', bossType: 'voidEmperor', theme: THEMES.void, hazard: 'lasers', guards: { voidStalker: 4, mirrorClone: 2 }, coins: 780, mats: 20 },

    // 31-35: LEGENDARY WAR
    { id: 31, name: 'Fallen Heroes', sub: 'Rescue legendary robot commanders', type: 'rescue', cageCount: 4, theme: THEMES.legend, hazard: 'lasers', guards: { jungleBeast: 5, mirrorClone: 3, turret: 3 }, coins: 680, mats: 18 },
    { id: 32, name: 'Infinite Battlefield', sub: 'Survive massive enemy waves', type: 'waves', theme: THEMES.legend, hazard: 'conveyors', waves: [{ jungleBeast: 5, voidStalker: 4 }, { jungleBeast: 6, rogueAiUnit: 4 }, { jungleBeast: 6, apocalypseGuard: 2, mirrorClone: 3 }], coins: 700, mats: 19 },
    { id: 33, name: 'Mechanical Jungle', sub: 'Fight hidden robotic creatures', type: 'waves', theme: THEMES.legend, hazard: 'lasers', waves: [{ jungleBeast: 6, shadowMutant: 5 }, { jungleBeast: 7, hiveDrone: 5 }, { jungleBeast: 8, crystalGolem: 2 }], coins: 720, mats: 19 },
    { id: 34, name: 'Skyfall Assault', sub: 'Destroy an aerial enemy fortress', type: 'hq', hqHp: 1800, theme: THEMES.legend, hazard: 'lasers', guards: { skyInterceptor: 6, rogueAiUnit: 4, turret: 4 }, coins: 740, mats: 20 },
    { id: 35, name: 'COLOSSUS PRIME', sub: 'Defeat the legendary giant robot', type: 'boss', bossType: 'colossusPrime', theme: THEMES.legend, hazard: 'crushers', guards: { jungleBeast: 4, rogueAiUnit: 2 }, coins: 860, mats: 22 },

    // 36-40: THE FINAL CONSPIRACY
    { id: 36, name: 'Hidden Archives', sub: 'Discover the truth behind OMEGA PRIME', type: 'waves', theme: THEMES.conspiracy, hazard: 'lasers', waves: [{ rogueAiUnit: 5, mirrorClone: 4 }, { rogueAiUnit: 6, voidStalker: 4 }, { rogueAiUnit: 7, apocalypseGuard: 2 }], coins: 760, mats: 20 },
    { id: 37, name: 'Secret Command', sub: 'Infiltrate the hidden enemy headquarters', type: 'hq', hqHp: 2000, theme: THEMES.conspiracy, hazard: 'lasers', guards: { rogueAiUnit: 6, apocalypseGuard: 3, turret: 4 }, coins: 780, mats: 21 },
    { id: 38, name: 'AI Uprising', sub: 'Fight an army controlled by rogue AI', type: 'waves', theme: THEMES.conspiracy, hazard: 'crushers', waves: [{ rogueAiUnit: 6, nuclearDrone: 5 }, { rogueAiUnit: 7, apocalypseGuard: 3 }, { rogueAiUnit: 8, mirrorClone: 4 }], coins: 800, mats: 21 },
    { id: 39, name: 'Last Alliance', sub: 'Unite all rescued robot factions', type: 'rescue', cageCount: 5, theme: THEMES.conspiracy, hazard: 'lasers', guards: { rogueAiUnit: 6, apocalypseGuard: 3, voidStalker: 4 }, coins: 840, mats: 22 },
    { id: 40, name: 'OMEGA REBORN', sub: 'Defeat the revived ultimate enemy', type: 'boss', bossType: 'omegaReborn', theme: THEMES.conspiracy, hazard: 'lasers', guards: { rogueAiUnit: 4, apocalypseGuard: 2 }, coins: 960, mats: 25 },

    // 41-45: APOCALYPSE PROTOCOL
    { id: 41, name: 'World Collapse', sub: 'Protect the remaining human settlements', type: 'defend', coreHp: 750, theme: THEMES.apocalypse, hazard: 'none', waves: [{ apocalypseGuard: 3, rogueAiUnit: 5 }, { apocalypseGuard: 4, creatorBot: 2 }, { apocalypseGuard: 5, creatorBot: 3, mirrorClone: 3 }], coins: 860, mats: 22 },
    { id: 42, name: 'Nuclear Apocalypse', sub: 'Disable five nuclear reactors', type: 'factory', spawnerCount: 5, theme: THEMES.apocalypse, hazard: 'lasers', guards: { nuclearDrone: 6, apocalypseGuard: 3 }, coins: 880, mats: 23 },
    { id: 43, name: 'Ultimate Invasion', sub: 'Survive multiple elite enemy armies', type: 'waves', theme: THEMES.apocalypse, hazard: 'crushers', waves: [{ apocalypseGuard: 4, creatorBot: 2 }, { apocalypseGuard: 5, creatorBot: 3 }, { apocalypseGuard: 5, creatorBot: 4, rogueAiUnit: 5 }], coins: 900, mats: 24 },
    { id: 44, name: 'Last Defence', sub: 'Protect the final human resistance base', type: 'defend', coreHp: 820, theme: THEMES.apocalypse, hazard: 'none', waves: [{ apocalypseGuard: 4, creatorBot: 3 }, { apocalypseGuard: 5, creatorBot: 4 }, { apocalypseGuard: 6, creatorBot: 4 }], coins: 940, mats: 25 },
    { id: 45, name: 'APOCALYPSE MECH', sub: 'Defeat the ultimate war machine', type: 'boss', bossType: 'apocalypseMech', theme: THEMES.apocalypse, hazard: 'lasers', guards: { apocalypseGuard: 3, creatorBot: 2 }, coins: 1100, mats: 28 },

    // 46-50: THE FINAL LEGEND
    { id: 46, name: 'Beyond the Stars', sub: 'Travel to the origin of the robotic civilization', type: 'waves', theme: THEMES.final, hazard: 'lasers', waves: [{ creatorBot: 4, ancientSentinel: 5 }, { creatorBot: 5, crystalGolem: 3 }, { creatorBot: 6, apocalypseGuard: 3 }], coins: 980, mats: 26 },
    { id: 47, name: "Creator's Fortress", sub: 'Enter the ancient AI headquarters', type: 'hq', hqHp: 2400, theme: THEMES.final, hazard: 'lasers', guards: { creatorBot: 5, apocalypseGuard: 3, turret: 4 }, coins: 1020, mats: 28 },
    { id: 48, name: 'The Last Army', sub: 'Fight the strongest enemy robot army', type: 'waves', theme: THEMES.final, hazard: 'crushers', waves: [{ creatorBot: 5, apocalypseGuard: 4 }, { creatorBot: 6, mirrorClone: 5 }, { creatorBot: 7, apocalypseGuard: 5 }], coins: 1080, mats: 30 },
    { id: 49, name: 'Eternal Darkness', sub: 'Survive the final enemy invasion', type: 'survive', surviveTime: 75, theme: THEMES.final, hazard: 'lasers', coins: 1150, mats: 32 },
    { id: 50, name: 'GOD MACHINE', sub: 'Final ultimate boss battle', type: 'boss', bossType: 'godMachine', theme: THEMES.final, hazard: 'lasers', guards: { creatorBot: 3, apocalypseGuard: 2 }, coins: 2000, mats: 50 }
  ];

  EXPANSION_SPECS.forEach((s) => {
    LEVELS.push({
      id: s.id,
      name: s.name,
      subtitle: s.sub,
      desc: `${s.sub}.`,
      type: s.type,
      bossType: s.bossType,
      spawnerCount: s.spawnerCount,
      cageCount: s.cageCount,
      coreHp: s.coreHp,
      hqHp: s.hqHp,
      surviveTime: s.surviveTime,
      guards: s.guards,
      waves: s.waves,
      hazard: s.hazard,
      theme: s.theme,
      width: s.type === 'boss' ? 1950 : 1900,
      height: s.type === 'boss' ? 1320 : 1300,
      rewardCoins: s.coins,
      rewardMats: s.mats
    });
  });
})();
