window.RobotSquad = window.RobotSquad || {};

window.RobotSquad.ROBOT_CLASSES = {
  commander: {
    id: 'commander',
    name: 'Commander',
    short: 'CMD',
    role: 'Tactical Leader',
    color: '#00f0ff',
    accent: '#ffffff',
    maxHp: 160,
    maxEnergy: 110,
    speed: 235,
    radius: 17,
    fireRate: 0.22,
    damage: 22,
    projSpeed: 640,
    projRange: 560,
    weaponType: 'pulse',
    specialName: 'OVERDRIVE',
    specialCost: 35,
    specialCooldown: 7,
    specialDesc: 'Fires a 5-bolt plasma spread & boosts squad speed.',
    unlockCostCoins: 0,
    unlockCostMats: 0
  },
  assault: {
    id: 'assault',
    name: 'Assault Bot',
    short: 'AST',
    role: 'High Damage',
    color: '#ff3b5c',
    accent: '#ffd166',
    maxHp: 145,
    maxEnergy: 100,
    speed: 245,
    radius: 16,
    fireRate: 0.13,
    damage: 19,
    projSpeed: 690,
    projRange: 520,
    weaponType: 'rapid',
    specialName: 'MISSILE SALVO',
    specialCost: 40,
    specialCooldown: 6.5,
    specialDesc: 'Launches 6 homing micro-missiles at enemies.',
    unlockCostCoins: 0,
    unlockCostMats: 0
  },
  shield: {
    id: 'shield',
    name: 'Shield Bot',
    short: 'SHD',
    role: 'Protects Teammates',
    color: '#38bdf8',
    accent: '#bae6fd',
    maxHp: 240,
    maxEnergy: 120,
    speed: 195,
    radius: 20,
    fireRate: 0.42,
    damage: 16,
    projSpeed: 520,
    projRange: 340,
    weaponType: 'scatter',
    specialName: 'AEGIS DOME',
    specialCost: 35,
    specialCooldown: 8,
    specialDesc: 'Projects an energy dome that shields nearby allies.',
    unlockCostCoins: 90,
    unlockCostMats: 2
  },
  sniper: {
    id: 'sniper',
    name: 'Sniper Bot',
    short: 'SNP',
    role: 'Long-Range',
    color: '#4ade80',
    accent: '#bbf7d0',
    maxHp: 115,
    maxEnergy: 110,
    speed: 225,
    radius: 15,
    fireRate: 0.72,
    damage: 64,
    projSpeed: 1050,
    projRange: 880,
    weaponType: 'rail',
    specialName: 'PIERCING RAIL',
    specialCost: 40,
    specialCooldown: 7.5,
    specialDesc: 'Fires a hyper-velocity beam piercing all targets.',
    unlockCostCoins: 140,
    unlockCostMats: 4
  },
  medic: {
    id: 'medic',
    name: 'Medic Bot',
    short: 'MED',
    role: 'Squad Healer',
    color: '#10b981',
    accent: '#a7f3d0',
    maxHp: 135,
    maxEnergy: 135,
    speed: 235,
    radius: 16,
    fireRate: 0.28,
    damage: 15,
    projSpeed: 580,
    projRange: 470,
    weaponType: 'nano',
    specialName: 'NANO-HEAL',
    specialCost: 35,
    specialCooldown: 7,
    specialDesc: 'Restores +55 HP to all squadmates & nearby core.',
    unlockCostCoins: 120,
    unlockCostMats: 3
  },
  heavy: {
    id: 'heavy',
    name: 'Heavy Bot',
    short: 'HVY',
    role: 'Siege Tank',
    color: '#f59e0b',
    accent: '#fde68a',
    maxHp: 310,
    maxEnergy: 120,
    speed: 155,
    radius: 23,
    fireRate: 0.52,
    damage: 44,
    projSpeed: 540,
    projRange: 520,
    weaponType: 'cannon',
    specialName: 'EMP SLAM',
    specialCost: 45,
    specialCooldown: 8.5,
    specialDesc: 'Massive shockwave dealing AoE damage & stunning bots.',
    unlockCostCoins: 200,
    unlockCostMats: 6
  }
};

window.RobotSquad.ENEMY_TYPES = {
  drone: {
    id: 'drone',
    name: 'Training Drone',
    hp: 45,
    speed: 110,
    radius: 14,
    damage: 8,
    fireRate: 1.5,
    range: 280,
    color: '#ff4d6d',
    ai: 'shooter',
    coins: 8,
    mats: 0
  },
  scout: {
    id: 'scout',
    name: 'Scout Striker',
    hp: 58,
    speed: 190,
    radius: 14,
    damage: 11,
    fireRate: 0.9,
    range: 70,
    color: '#ff2a55',
    ai: 'chaser',
    coins: 10,
    mats: 0
  },
  trooper: {
    id: 'trooper',
    name: 'Plasma Trooper',
    hp: 95,
    speed: 135,
    radius: 17,
    damage: 13,
    fireRate: 1.15,
    range: 340,
    color: '#fb7185',
    ai: 'shooter',
    coins: 15,
    mats: 1
  },
  sniperDrone: {
    id: 'sniperDrone',
    name: 'Rail Sniper',
    hp: 75,
    speed: 125,
    radius: 15,
    damage: 24,
    fireRate: 1.9,
    range: 560,
    color: '#c084fc',
    ai: 'kiter',
    coins: 18,
    mats: 1
  },
  bomber: {
    id: 'bomber',
    name: 'Pulse Bomber',
    hp: 68,
    speed: 215,
    radius: 16,
    damage: 34,
    fireRate: 1.0,
    range: 42,
    color: '#f97316',
    ai: 'bomber',
    coins: 16,
    mats: 1
  },
  heavyMech: {
    id: 'heavyMech',
    name: 'Crusher Mech',
    hp: 260,
    speed: 92,
    radius: 24,
    damage: 22,
    fireRate: 1.35,
    range: 360,
    color: '#ef4444',
    ai: 'heavy',
    coins: 32,
    mats: 2
  },
  turret: {
    id: 'turret',
    name: 'Defense Turret',
    hp: 160,
    speed: 0,
    radius: 20,
    damage: 16,
    fireRate: 1.05,
    range: 440,
    color: '#f43f5e',
    ai: 'turret',
    coins: 22,
    mats: 1
  },
  interceptor: {
    id: 'interceptor',
    name: 'Interceptor Bot',
    hp: 65,
    speed: 235,
    radius: 14,
    damage: 11,
    fireRate: 0.78,
    range: 240,
    color: '#ff5e3a',
    ai: 'interceptor',
    coins: 12,
    mats: 1
  },
  flanker: {
    id: 'flanker',
    name: 'Viper Flanker',
    hp: 88,
    speed: 175,
    radius: 16,
    damage: 12,
    fireRate: 1.05,
    range: 360,
    color: '#f43f8e',
    ai: 'flanker',
    coins: 15,
    mats: 1
  },
  suppressor: {
    id: 'suppressor',
    name: 'Bastion Suppressor',
    hp: 165,
    speed: 118,
    radius: 20,
    damage: 15,
    fireRate: 1.25,
    range: 380,
    color: '#e11d48',
    ai: 'heavy',
    coins: 24,
    mats: 2
  },
  commandUnit: {
    id: 'commandUnit',
    name: 'COMMAND UNIT MK-II',
    hp: 820,
    speed: 125,
    radius: 32,
    damage: 20,
    fireRate: 0.95,
    range: 470,
    color: '#ff2a55',
    ai: 'commandBoss',
    coins: 120,
    mats: 5
  },
  securityDrone: {
    id: 'securityDrone',
    name: 'Security Drone',
    hp: 62,
    speed: 165,
    radius: 13,
    damage: 10,
    fireRate: 0.95,
    range: 340,
    color: '#38bdf8',
    ai: 'securityDrone',
    coins: 11,
    mats: 1
  },
  hunterBot: {
    id: 'hunterBot',
    name: 'Hunter Bot',
    hp: 85,
    speed: 225,
    radius: 15,
    damage: 15,
    fireRate: 0.8,
    range: 72,
    color: '#f97316',
    ai: 'hunterBot',
    coins: 14,
    mats: 1
  },
  guardBot: {
    id: 'guardBot',
    name: 'Guard Bot',
    hp: 130,
    speed: 115,
    radius: 18,
    damage: 16,
    fireRate: 1.05,
    range: 360,
    color: '#f43f5e',
    ai: 'guardBot',
    coins: 18,
    mats: 1
  },
  eliteDefender: {
    id: 'eliteDefender',
    name: 'ELITE DEFENDER',
    hp: 960,
    speed: 118,
    radius: 34,
    damage: 22,
    fireRate: 0.9,
    range: 490,
    color: '#ff1e56',
    ai: 'eliteDefender',
    coins: 150,
    mats: 6
  },
  explosiveBot: {
    id: 'explosiveBot',
    name: 'Explosive Bot',
    hp: 72,
    speed: 195,
    radius: 15,
    damage: 48,
    fireRate: 1.0,
    range: 44,
    color: '#f97316',
    ai: 'explosiveBot',
    coins: 14,
    mats: 1
  },
  tankBot: {
    id: 'tankBot',
    name: 'Tank Bot',
    hp: 290,
    speed: 86,
    radius: 24,
    damage: 24,
    fireRate: 1.4,
    range: 360,
    color: '#ef4444',
    ai: 'tankBot',
    coins: 30,
    mats: 2
  },
  swarmDrone: {
    id: 'swarmDrone',
    name: 'Swarm Drone',
    hp: 46,
    speed: 210,
    radius: 12,
    damage: 9,
    fireRate: 1.0,
    range: 260,
    color: '#38bdf8',
    ai: 'swarmDrone',
    coins: 9,
    mats: 0
  },
  hackerBot: {
    id: 'hackerBot',
    name: 'Hacker Bot',
    hp: 95,
    speed: 165,
    radius: 16,
    damage: 12,
    fireRate: 1.3,
    range: 220,
    color: '#a855f7',
    ai: 'hackerBot',
    coins: 20,
    mats: 1
  },
  commanderBot: {
    id: 'commanderBot',
    name: 'COMMANDER BOT',
    hp: 1250,
    speed: 110,
    radius: 36,
    damage: 24,
    fireRate: 0.9,
    range: 490,
    color: '#ff0044',
    ai: 'commanderBot',
    coins: 180,
    mats: 7
  },
  megaDestroyerLv5: {
    id: 'megaDestroyerLv5',
    name: 'MEGA DESTROYER',
    hp: 2400,
    speed: 108,
    radius: 44,
    damage: 26,
    fireRate: 0.95,
    range: 560,
    color: '#ff0044',
    ai: 'megaDestroyerLv5',
    coins: 320,
    mats: 12
  },
  workerBot: {
    id: 'workerBot',
    name: 'Factory Worker Bot',
    hp: 65,
    speed: 165,
    radius: 15,
    damage: 11,
    fireRate: 0.9,
    range: 65,
    color: '#f59e0b',
    ai: 'chaser',
    coins: 10,
    mats: 0
  },
  weldingDrone: {
    id: 'weldingDrone',
    name: 'Welding Drone',
    hp: 78,
    speed: 150,
    radius: 14,
    damage: 14,
    fireRate: 1.05,
    range: 340,
    color: '#fb923c',
    ai: 'shooter',
    coins: 14,
    mats: 1
  },
  heavyLoader: {
    id: 'heavyLoader',
    name: 'Heavy Loader',
    hp: 250,
    speed: 95,
    radius: 23,
    damage: 20,
    fireRate: 1.35,
    range: 350,
    color: '#ea580c',
    ai: 'heavy',
    coins: 28,
    mats: 2
  },
  securityMech: {
    id: 'securityMech',
    name: 'Security Mech',
    hp: 115,
    speed: 205,
    radius: 17,
    damage: 15,
    fireRate: 0.95,
    range: 360,
    color: '#f43f5e',
    ai: 'flanker',
    coins: 20,
    mats: 1
  },
  factoryGuardian: {
    id: 'factoryGuardian',
    name: 'FACTORY GUARDIAN',
    hp: 1400,
    speed: 112,
    radius: 35,
    damage: 24,
    fireRate: 0.9,
    range: 490,
    color: '#ff2a55',
    ai: 'factoryGuardian',
    coins: 220,
    mats: 8
  },
  assassinBot: {
    id: 'assassinBot',
    name: 'Assassin Bot',
    hp: 64,
    speed: 265,
    radius: 14,
    damage: 14,
    fireRate: 0.72,
    range: 65,
    color: '#e879f9',
    ai: 'chaser',
    coins: 14,
    mats: 1
  },
  rocketBot: {
    id: 'rocketBot',
    name: 'Rocket Bot',
    hp: 115,
    speed: 120,
    radius: 18,
    damage: 24,
    fireRate: 1.65,
    range: 520,
    color: '#f97316',
    ai: 'rocketBot',
    coins: 18,
    mats: 1
  },
  stealthDrone: {
    id: 'stealthDrone',
    name: 'Stealth Drone',
    hp: 68,
    speed: 185,
    radius: 14,
    damage: 13,
    fireRate: 1.15,
    range: 360,
    color: '#818cf8',
    ai: 'stealthDrone',
    coins: 16,
    mats: 1
  },
  heavyAssaultMech: {
    id: 'heavyAssaultMech',
    name: 'Heavy Assault Mech',
    hp: 310,
    speed: 96,
    radius: 24,
    damage: 22,
    fireRate: 1.3,
    range: 380,
    color: '#dc2626',
    ai: 'heavy',
    coins: 34,
    mats: 2
  },
  eliteHunter: {
    id: 'eliteHunter',
    name: 'Elite Hunter',
    hp: 210,
    speed: 205,
    radius: 19,
    damage: 18,
    fireRate: 0.95,
    range: 420,
    color: '#ff2a55',
    ai: 'eliteHunter',
    coins: 38,
    mats: 2
  },
  commanderGuard: {
    id: 'commanderGuard',
    name: 'Commander Guard',
    hp: 135,
    speed: 175,
    radius: 17,
    damage: 16,
    fireRate: 0.95,
    range: 370,
    color: '#fb7185',
    ai: 'flanker',
    coins: 20,
    mats: 1
  },
  plasmaShooter: {
    id: 'plasmaShooter',
    name: 'Plasma Shooter',
    hp: 105,
    speed: 135,
    radius: 16,
    damage: 22,
    fireRate: 1.45,
    range: 540,
    color: '#38bdf8',
    ai: 'kiter',
    coins: 22,
    mats: 1
  },
  shieldGuardian: {
    id: 'shieldGuardian',
    name: 'Shield Guardian',
    hp: 260,
    speed: 112,
    radius: 22,
    damage: 18,
    fireRate: 1.25,
    range: 340,
    color: '#60a5fa',
    ai: 'shieldGuardian',
    coins: 28,
    mats: 2
  },
  stealthAssassin: {
    id: 'stealthAssassin',
    name: 'Stealth Assassin',
    hp: 95,
    speed: 225,
    radius: 15,
    damage: 18,
    fireRate: 0.95,
    range: 340,
    color: '#c084fc',
    ai: 'stealthDrone',
    coins: 24,
    mats: 1
  },
  cyberMech: {
    id: 'cyberMech',
    name: 'CYBER MECH',
    hp: 1650,
    speed: 118,
    radius: 38,
    damage: 26,
    fireRate: 0.88,
    range: 520,
    color: '#ff0044',
    ai: 'cyberMech',
    coins: 280,
    mats: 10
  },
  titanMech: {
    id: 'titanMech',
    name: 'TITAN MECH',
    hp: 1500,
    speed: 95,
    radius: 40,
    damage: 28,
    fireRate: 1.05,
    range: 460,
    color: '#f97316',
    ai: 'titanMech',
    coins: 220,
    mats: 7
  },
  phantomCommander: {
    id: 'phantomCommander',
    name: 'PHANTOM COMMANDER',
    hp: 1350,
    speed: 165,
    radius: 32,
    damage: 22,
    fireRate: 0.85,
    range: 500,
    color: '#c084fc',
    ai: 'phantomCommander',
    coins: 240,
    mats: 8
  },
  warlordX: {
    id: 'warlordX',
    name: 'WARLORD X',
    hp: 2200,
    speed: 120,
    radius: 42,
    damage: 28,
    fireRate: 0.8,
    range: 550,
    color: '#ff0044',
    ai: 'warlordX',
    coins: 360,
    mats: 12
  },
  omegaPrime: {
    id: 'omegaPrime',
    name: 'OMEGA PRIME',
    hp: 3600,
    speed: 112,
    radius: 48,
    damage: 30,
    fireRate: 0.82,
    range: 580,
    color: '#ff0044',
    ai: 'omegaPrime',
    coins: 600,
    mats: 25
  },
  goliathBoss: {
    id: 'goliathBoss',
    name: 'GOLIATH MK-I',
    hp: 1350,
    speed: 105,
    radius: 36,
    damage: 26,
    fireRate: 1.1,
    range: 480,
    color: '#ff1e56',
    ai: 'boss1',
    coins: 150,
    mats: 6
  },
  megaDestroyer: {
    id: 'megaDestroyer',
    name: 'MEGA DESTROYER',
    hp: 2800,
    speed: 112,
    radius: 44,
    damage: 30,
    fireRate: 0.9,
    range: 540,
    color: '#ff0044',
    ai: 'boss2',
    coins: 400,
    mats: 15
  }
};

window.RobotSquad.LEVELS = [
  {
    id: 1,
    name: 'Training Grounds',
    subtitle: 'Robot training & basic combat',
    desc: 'Master movement, firing, special abilities, and squad switching against training drones.',
    type: 'eliminate',
    theme: { bg: '#071124', grid: 'rgba(0,240,255,0.09)', wall: '#13294b', wallGlow: '#00f0ff' },
    width: 1500,
    height: 1050,
    waves: [
      { drones: 4, scouts: 0 },
      { drones: 4, scouts: 2, troopers: 1 }
    ],
    rewardCoins: 70,
    rewardMats: 2
  },
  {
    id: 2,
    name: 'Enemy Assault',
    subtitle: 'Survive 4 waves & destroy Command Unit',
    desc: 'Survive 4 progressive enemy waves in the industrial sector, breach destructible barriers, dodge moving lasers, and destroy the Enemy Command Unit.',
    type: 'waves',
    theme: { bg: '#0c101d', grid: 'rgba(245,158,11,0.09)', wall: '#262d3d', wallGlow: '#f59e0b' },
    width: 1900,
    height: 1280,
    waves: [
      { interceptor: 4, flanker: 2, troopers: 2 },
      { interceptor: 4, flanker: 4, suppressor: 1, troopers: 2 },
      { interceptor: 5, flanker: 4, suppressor: 2, sniperDrone: 2 },
      { interceptor: 3, flanker: 3, suppressor: 1, commandUnit: 1 }
    ],
    rewardCoins: 125,
    rewardMats: 4
  },
  {
    id: 3,
    name: 'Robot Rescue',
    subtitle: 'Rescue 5 captured bots & escape',
    desc: 'Infiltrate the abandoned factory, hack security terminals to unlock 5 prison chambers, defeat the Elite Defender, and escape before self-destruct!',
    type: 'rescueFactory',
    theme: { bg: '#091118', grid: 'rgba(16,185,129,0.08)', wall: '#1b2b34', wallGlow: '#10b981' },
    width: 2200,
    height: 1350,
    escapeTime: 35,
    rewardCoins: 160,
    rewardMats: 5
  },
  {
    id: 4,
    name: 'Defend the Energy Core',
    subtitle: 'Survive 5 waves & defeat Commander Bot',
    desc: 'Protect the central Energy Core across 5 escalating waves using defensive turrets, repair stations, and electric shields, then defeat the Commander Bot.',
    type: 'defend',
    theme: { bg: '#061529', grid: 'rgba(0,240,255,0.11)', wall: '#0f3057', wallGlow: '#00f0ff' },
    width: 1850,
    height: 1320,
    coreHp: 500,
    waves: [
      { swarmDrone: 6, troopers: 3 },
      { swarmDrone: 8, explosiveBot: 3, interceptor: 2 },
      { tankBot: 2, explosiveBot: 3, hackerBot: 2 },
      { tankBot: 2, swarmDrone: 6, explosiveBot: 3, hackerBot: 2 },
      { commanderBot: 1, tankBot: 1, swarmDrone: 4 }
    ],
    rewardCoins: 200,
    rewardMats: 6
  },
  {
    id: 5,
    name: 'Mega Destroyer',
    subtitle: 'Underground base & 3-phase boss',
    desc: 'Infiltrate the underground military base, destroy 3 shield generators, battle through elite squads, defeat the 3-phase Mega Destroyer, and escape!',
    type: 'megaBase',
    bossType: 'megaDestroyerLv5',
    theme: { bg: '#120714', grid: 'rgba(255,42,85,0.09)', wall: '#31102a', wallGlow: '#ff2a55' },
    width: 2400,
    height: 1400,
    rewardCoins: 260,
    rewardMats: 8
  },
  {
    id: 6,
    name: 'Underground Factory',
    subtitle: 'Stop production & defeat Guardian',
    desc: 'Infiltrate the underground factory, navigate conveyor belts and crushers, destroy 4 production machines, disable the power switch, defeat Factory Guardian, and escape!',
    type: 'factoryRun',
    theme: { bg: '#110b0e', grid: 'rgba(249,115,22,0.09)', wall: '#2e1a18', wallGlow: '#f97316' },
    width: 2450,
    height: 1400,
    rewardCoins: 290,
    rewardMats: 9
  },
  {
    id: 7,
    name: 'Survive the Ambush',
    subtitle: '6 waves, 3 comm towers & extraction',
    desc: 'Survive 6 ambush waves in the ruined city, revive fallen squadmates, activate 3 emergency comm towers, and reach the extraction zone!',
    type: 'ambush',
    theme: { bg: '#050711', grid: 'rgba(192,132,252,0.08)', wall: '#1f1b3a', wallGlow: '#c084fc' },
    width: 2100,
    height: 1400,
    waves: [
      { assassinBot: 4, troopers: 3 },
      { assassinBot: 5, stealthDrone: 4 },
      { sniperDrone: 4, rocketBot: 3, stealthDrone: 2 },
      { heavyAssaultMech: 2, rocketBot: 3, assassinBot: 4 },
      { eliteHunter: 2, stealthDrone: 4, rocketBot: 2 },
      { eliteHunter: 2, heavyAssaultMech: 2, assassinBot: 5, rocketBot: 3 }
    ],
    rewardCoins: 340,
    rewardMats: 11
  },
  {
    id: 8,
    name: 'Destroy Enemy Headquarters',
    subtitle: 'Disable security, defeat Cyber Mech & escape',
    desc: 'Infiltrate the Crimson Citadel HQ through multiple routes, disable 3 security systems, destroy weapon storage, defeat Cyber Mech, hack the command computer, and escape!',
    type: 'hqInfiltration',
    theme: { bg: '#1a0812', grid: 'rgba(255,42,85,0.1)', wall: '#451225', wallGlow: '#ff2a55' },
    width: 2600,
    height: 1450,
    rewardCoins: 390,
    rewardMats: 12
  },
  {
    id: 9,
    name: 'Elite Robot Invasion',
    subtitle: '5 waves, 3 elite commanders & capture points',
    desc: 'Stop the massive elite invasion! Survive 5 waves, destroy 3 command vehicles, rescue allies, capture 2 strategic points, and defeat Titan Mech, Phantom Commander, and Warlord X.',
    type: 'invasion',
    theme: { bg: '#0b0e1e', grid: 'rgba(56,189,248,0.1)', wall: '#1e293b', wallGlow: '#38bdf8' },
    width: 2700,
    height: 1500,
    waves: [
      { commanderGuard: 4, assassinBot: 3 },
      { plasmaShooter: 4, shieldGuardian: 2, stealthAssassin: 3 },
      { heavyAssaultMech: 2, commanderGuard: 4, rocketBot: 3 },
      { eliteHunter: 2, shieldGuardian: 2, plasmaShooter: 4 },
      { heavyAssaultMech: 2, eliteHunter: 2, stealthAssassin: 4 }
    ],
    rewardCoins: 460,
    rewardMats: 14
  },
  {
    id: 10,
    name: 'The Final War',
    subtitle: 'Defeat 4-phase OMEGA PRIME & escape',
    desc: 'Infiltrate the Omega Fortress, destroy 4 generators, survive 5 elite waves, rescue the allied commander, disable the Omega shield, defeat OMEGA PRIME, and escape!',
    type: 'finalWar',
    bossType: 'omegaPrime',
    theme: { bg: '#12050d', grid: 'rgba(255,0,68,0.12)', wall: '#3b0c22', wallGlow: '#ff0044' },
    width: 2900,
    height: 1550,
    waves: [
      { commanderGuard: 4, assassinBot: 3 },
      { plasmaShooter: 4, shieldGuardian: 2 },
      { heavyAssaultMech: 2, rocketBot: 3 },
      { eliteHunter: 2, stealthAssassin: 4 },
      { heavyAssaultMech: 2, eliteHunter: 2, plasmaShooter: 3 }
    ],
    rewardCoins: 750,
    rewardMats: 25
  }
];

window.RobotSquad.CUSTOMIZATION = {
  skins: [
    { id: 'default', name: 'Standard Issue', rarity: 'Common', color: null, cost: 0 },
    { id: 'cobalt', name: 'Cobalt Striker', rarity: 'Common', color: '#3b82f6', cost: 60 },
    { id: 'emerald', name: 'Emerald Recon', rarity: 'Common', color: '#10b981', cost: 75 },
    { id: 'amber', name: 'Amber Forge', rarity: 'Rare', color: '#f59e0b', cost: 110 },
    { id: 'crimson', name: 'Crimson Apex', rarity: 'Rare', color: '#ff2a55', cost: 140 },
    { id: 'violet', name: 'Void Phantom', rarity: 'Rare', color: '#a855f7', cost: 160 },
    { id: 'gold', name: 'Neon Gold', rarity: 'Epic', color: '#ffd166', cost: 220 },
    { id: 'omega', name: 'Omega Chrome', rarity: 'Epic', color: '#00f0ff', cost: 260 },
    { id: 'solar', name: 'Solar Titan', rarity: 'Legendary', color: '#fb923c', cost: 340 },
    { id: 'omegaCommander', name: 'Omega Commander', rarity: 'Legendary', color: '#fde047', cost: 450 }
  ],
  weapons: [
    { id: 'std', name: 'Standard Barrel', cost: 0 },
    { id: 'plasma', name: 'Plasma Mk-II', cost: 85 },
    { id: 'railcore', name: 'Rail-Core', cost: 140 },
    { id: 'hyper', name: 'Hyper-Edge', cost: 210 }
  ],
  neonColors: [
    { id: 'auto', name: 'Class Default', hex: null, cost: 0 },
    { id: 'cyan', name: 'Cyber Cyan', hex: '#00f0ff', cost: 40 },
    { id: 'red', name: 'Neon Crimson', hex: '#ff2a55', cost: 40 },
    { id: 'green', name: 'Matrix Green', hex: '#00ff9d', cost: 50 },
    { id: 'gold', name: 'Solar Gold', hex: '#ffd166', cost: 60 },
    { id: 'purple', name: 'Plasma Violet', hex: '#c084fc', cost: 60 }
  ],
  victoryAnims: [
    { id: 'pulse', name: 'Salute Pulse', cost: 0 },
    { id: 'spin', name: 'Overdrive Spin', cost: 80 },
    { id: 'flare', name: 'Orbital Flare', cost: 130 }
  ],
  abilities: [
    { id: 'none', name: 'Class Standard', desc: 'Default tactical passive', cost: 0 },
    { id: 'vamp', name: 'Nano-Siphon', desc: '+4 HP restored on every kill', cost: 130 },
    { id: 'overclock', name: 'Rapid Capacitor', desc: '+15% faster weapon firing', cost: 150 },
    { id: 'aegis', name: 'Reactive Plating', desc: '+10% incoming damage reduction', cost: 170 }
  ]
};

window.RobotSquad.SaveManager = (() => {
  const KEY = 'robot_squad_save_v1';

  function defaultData() {
    return {
      unlockedLevel: 1,
      endlessUnlocked: false,
      newGamePlusUnlocked: false,
      newGamePlusActive: false,
      totalKills: 0,
      bossesDefeated: 0,
      endlessBestScore: 0,
      endlessBestWave: 0,
      unlockedSkins: ['default'],
      activeSkin: 'default',
      unlockedWeapons: ['std'],
      activeWeapon: 'std',
      unlockedColors: ['auto'],
      activeColor: 'auto',
      unlockedVictoryAnims: ['pulse'],
      activeVictoryAnim: 'pulse',
      unlockedAbilities: ['none'],
      activeAbility: 'none',
      favouriteBot: 'commander',
      lastDailyClaim: '',
      claimedAchievements: [],
      achievements: [],
      bossRushLeaderboard: [],
      stars: {},
      coins: 50,
      materials: 2,
      unlockedBots: ['commander', 'assault', 'shield'],
      deployedBots: ['commander', 'assault', 'shield'],
      upgrades: {
        commander: { dmg: 0, hp: 0, spd: 0, eng: 0 },
        assault: { dmg: 0, hp: 0, spd: 0, eng: 0 },
        shield: { dmg: 0, hp: 0, spd: 0, eng: 0 },
        sniper: { dmg: 0, hp: 0, spd: 0, eng: 0 },
        medic: { dmg: 0, hp: 0, spd: 0, eng: 0 },
        heavy: { dmg: 0, hp: 0, spd: 0, eng: 0 }
      }
    };
  }

  let data = load();

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return defaultData();
      const parsed = JSON.parse(raw);
      if (window.RobotSquad && window.RobotSquad.SaveValidator) {
        return window.RobotSquad.SaveValidator.migrateSave(parsed, defaultData());
      }
      return Object.assign(defaultData(), parsed);
    } catch {
      return defaultData();
    }
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors
    }
  }

  return {
    get: () => data,
    save,
    reset: () => {
      data = defaultData();
      save();
      return data;
    },
    getBotStats: (botId) => {
      const base = window.RobotSquad.ROBOT_CLASSES[botId];
      const upg = data.upgrades[botId] || { dmg: 0, hp: 0, spd: 0, eng: 0 };
      const atkLv = upg.dmg || 0;
      const defLv = upg.hp || 0;
      const spdLv = upg.spd || 0;
      const engLv = upg.eng || 0;
      const ab = data.activeAbility || 'none';
      const fireMult = Math.pow(0.93, atkLv) * (ab === 'overclock' ? 0.85 : ab === 'rapidMatrix' ? 0.80 : 1);
      const hpMult = (1 + defLv * 0.14) * (ab === 'godBlessing' ? 1.2 : 1);
      const dmgMult = (1 + atkLv * 0.14) * (ab === 'godBlessing' ? 1.2 : 1);
      const spdMult = (1 + spdLv * 0.08) * (ab === 'turboDrive' ? 1.15 : 1);
      const specMult = Math.pow(0.92, engLv) * (ab === 'omegaPulse' ? 0.80 : 1);
      return {
        ...base,
        maxHp: Math.round(base.maxHp * hpMult),
        damage: Math.round(base.damage * dmgMult),
        fireRate: Math.max(0.06, +(base.fireRate * fireMult).toFixed(3)),
        critChance: Math.min(0.60, atkLv * 0.05 + (ab === 'pierceCore' ? 0.15 : 0)),
        dmgReduction: Math.min(0.55, defLv * 0.05 + (ab === 'aegis' ? 0.10 : ab === 'titanArmor' ? 0.15 : 0)),
        shieldBonus: defLv * 0.5 + (ab === 'nanoShield' ? 1.5 : 0),
        speed: Math.round(base.speed * spdMult),
        dashCdMult: Math.max(0.45, (1 - spdLv * 0.08) * (ab === 'dashMaster' ? 0.70 : 1)),
        maxEnergy: Math.round(base.maxEnergy * (1 + engLv * 0.12)) + (ab === 'energyCore' ? 35 : 0),
        specialCooldown: Math.max(2.0, +(base.specialCooldown * specMult).toFixed(2)),
        energyRegen: 9 + engLv * 1.6 + (ab === 'energyCore' ? 3 : 0),
        vampHeal: ab === 'vamp' ? 4 : ab === 'bloodLust' ? 8 : 0
      };
    }
  };
})();
