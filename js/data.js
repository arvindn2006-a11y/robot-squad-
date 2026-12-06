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
    name: 'Crimson Citadel',
    subtitle: 'Destroy enemy headquarters',
    desc: 'Breach the fortified enemy citadel, neutralize defense turrets, and demolish the Command HQ.',
    type: 'hq',
    theme: { bg: '#1a0812', grid: 'rgba(255,42,85,0.1)', wall: '#451225', wallGlow: '#ff2a55' },
    width: 2050,
    height: 1400,
    hqHp: 1100,
    guards: { troopers: 6, sniperDrone: 3, turret: 4, heavyMech: 2 },
    rewardCoins: 270,
    rewardMats: 9
  },
  {
    id: 9,
    name: 'Orbital Deck',
    subtitle: 'Elite robot invasion',
    desc: 'Repel the elite invasion fleet across 4 intense waves of Crusher Mechs, Snipers, and Bombers.',
    type: 'waves',
    theme: { bg: '#070f26', grid: 'rgba(0,240,255,0.12)', wall: '#1a2f5c', wallGlow: '#38bdf8' },
    width: 1900,
    height: 1300,
    waves: [
      { troopers: 6, sniperDrone: 3, bomber: 3 },
      { heavyMech: 2, troopers: 5, bomber: 4 },
      { heavyMech: 3, sniperDrone: 4, bomber: 4 },
      { heavyMech: 4, sniperDrone: 4, troopers: 6 }
    ],
    rewardCoins: 320,
    rewardMats: 11
  },
  {
    id: 10,
    name: 'Omega Core',
    subtitle: 'Final boss – Mega Destroyer',
    desc: 'Confront the supreme war machine, MEGA DESTROYER, in the final battle for freedom.',
    type: 'boss',
    bossType: 'megaDestroyer',
    theme: { bg: '#12050d', grid: 'rgba(255,0,68,0.12)', wall: '#3b0c22', wallGlow: '#ff0044' },
    width: 2000,
    height: 1400,
    guards: { troopers: 4, sniperDrone: 2, bomber: 2 },
    rewardCoins: 500,
    rewardMats: 20
  }
];

window.RobotSquad.SaveManager = (() => {
  const KEY = 'robot_squad_save_v1';

  function defaultData() {
    return {
      unlockedLevel: 1,
      stars: {},
      coins: 50,
      materials: 2,
      unlockedBots: ['commander', 'assault'],
      deployedBots: ['commander', 'assault'],
      upgrades: {
        commander: { dmg: 0, hp: 0, spd: 0 },
        assault: { dmg: 0, hp: 0, spd: 0 },
        shield: { dmg: 0, hp: 0, spd: 0 },
        sniper: { dmg: 0, hp: 0, spd: 0 },
        medic: { dmg: 0, hp: 0, spd: 0 },
        heavy: { dmg: 0, hp: 0, spd: 0 }
      }
    };
  }

  let data = load();

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return defaultData();
      const parsed = JSON.parse(raw);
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
      const upg = data.upgrades[botId] || { dmg: 0, hp: 0, spd: 0 };
      return {
        ...base,
        maxHp: Math.round(base.maxHp * (1 + upg.hp * 0.14)),
        damage: Math.round(base.damage * (1 + upg.dmg * 0.15)),
        speed: Math.round(base.speed * (1 + upg.spd * 0.08))
      };
    }
  };
})();
