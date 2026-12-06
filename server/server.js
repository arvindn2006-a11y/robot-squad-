// Server-authoritative Multiplayer Arena Backend (HTTP + RFC 6455 WebSocket)
// Run with: node server/server.js (uses process.env.PORT || 8765)
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = Number(process.env.PORT || 8765);
const ROOT_DIR = path.resolve(__dirname, '..');
const DB_PATH = path.join(__dirname, 'arena_db.json');

// Load .env.local and .env without external dependencies
['.env.local', '.env'].forEach((fname) => {
  const fpath = path.join(ROOT_DIR, fname);
  if (fs.existsSync(fpath)) {
    fs.readFileSync(fpath, 'utf8').split(/\r?\n/).forEach((line) => {
      const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
      if (m && !process.env[m[1]]) {
        process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
      }
    });
  }
});

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml'
};

const ROBOT_BASE = {
  commander: { hp: 160, energy: 110, speed: 235, damage: 22, fireRate: 0.24, projSpeed: 640, color: '#00f0ff' },
  assault: { hp: 145, energy: 100, speed: 245, damage: 19, fireRate: 0.15, projSpeed: 690, color: '#ff3b5c' },
  shield: { hp: 240, energy: 120, speed: 195, damage: 18, fireRate: 0.38, projSpeed: 540, color: '#38bdf8' },
  sniper: { hp: 115, energy: 110, speed: 225, damage: 55, fireRate: 0.72, projSpeed: 980, color: '#4ade80' },
  medic: { hp: 135, energy: 135, speed: 235, damage: 16, fireRate: 0.28, projSpeed: 580, color: '#10b981' },
  heavy: { hp: 310, energy: 120, speed: 155, damage: 42, fireRate: 0.52, projSpeed: 540, color: '#f59e0b' }
};

const ARENA_MAPS = {
  neonCity: {
    id: 'neonCity',
    name: 'Neon City Arena',
    bg: '#070c1c',
    grid: 'rgba(0,240,255,0.10)',
    wallGlow: '#00f0ff',
    w: 1400,
    h: 900,
    obstacles: [
      { x: 340, y: 210, w: 90, h: 140 },
      { x: 970, y: 210, w: 90, h: 140 },
      { x: 340, y: 550, w: 90, h: 140 },
      { x: 970, y: 550, w: 90, h: 140 },
      { x: 640, y: 390, w: 120, h: 120 }
    ]
  },
  desertZone: {
    id: 'desertZone',
    name: 'Desert Combat Zone',
    bg: '#1b1109',
    grid: 'rgba(245,158,11,0.10)',
    wallGlow: '#f59e0b',
    w: 1400,
    h: 900,
    obstacles: [
      { x: 460, y: 170, w: 130, h: 55 },
      { x: 810, y: 170, w: 130, h: 55 },
      { x: 460, y: 675, w: 130, h: 55 },
      { x: 810, y: 675, w: 130, h: 55 },
      { x: 260, y: 410, w: 70, h: 90 },
      { x: 1070, y: 410, w: 70, h: 90 }
    ]
  },
  industrialFactory: {
    id: 'industrialFactory',
    name: 'Industrial Robot Factory',
    bg: '#140910',
    grid: 'rgba(255,42,85,0.10)',
    wallGlow: '#ff2a55',
    w: 1400,
    h: 900,
    obstacles: [
      { x: 420, y: 310, w: 70, h: 280 },
      { x: 910, y: 310, w: 70, h: 280 },
      { x: 660, y: 150, w: 80, h: 80 },
      { x: 660, y: 670, w: 80, h: 80 }
    ]
  }
};

const MODE_MAX_PLAYERS = { '1v1': 2, '2v2': 4, ffa: 4 };

// Persistent local JSON DB for profiles & leaderboard
function loadDb() {
  try {
    if (fs.existsSync(DB_PATH)) {
      return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
    }
  } catch { /* ignore */ }
  return { profiles: {} };
}

function saveDb() {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
  } catch { /* ignore */ }
}

const db = loadDb();

function getOrCreateProfile(username) {
  const clean = String(username || 'Pilot').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 16) || 'Pilot';
  if (!db.profiles[clean]) {
    db.profiles[clean] = {
      username: clean,
      xp: 0,
      level: 1,
      wins: 0,
      losses: 0,
      kills: 0,
      deaths: 0,
      streak: 0,
      bestStreak: 0,
      coinsEarned: 0,
      achievements: [],
      history: []
    };
    saveDb();
  }
  return db.profiles[clean];
}

function getLeaderboard() {
  return Object.values(db.profiles)
    .sort((a, b) => (b.wins * 100 + b.kills * 10) - (a.wins * 100 + a.kills * 10))
    .slice(0, 10)
    .map((p) => ({
      username: p.username,
      level: p.level,
      wins: p.wins,
      losses: p.losses,
      kills: p.kills,
      deaths: p.deaths,
      kd: p.deaths ? +(p.kills / p.deaths).toFixed(2) : p.kills
    }));
}

// Minimal RFC 6455 WebSocket Frame Encoder/Decoder
function sendWs(socket, obj) {
  if (!socket || socket.destroyed) return;
  const payload = Buffer.from(JSON.stringify(obj), 'utf8');
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.alloc(2);
    header[0] = 0x81;
    header[1] = len;
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x81;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x81;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  socket.write(Buffer.concat([header, payload]));
}

function parseWsFrames(buffer, onMessage, onClose) {
  let offset = 0;
  while (offset + 2 <= buffer.length) {
    const first = buffer[offset];
    const opcode = first & 0x0f;
    if (opcode === 0x8) {
      onClose();
      return buffer.slice(buffer.length);
    }
    const second = buffer[offset + 1];
    const masked = (second & 0x80) !== 0;
    let payloadLen = second & 0x7f;
    let cursor = offset + 2;

    if (payloadLen === 126) {
      if (cursor + 2 > buffer.length) break;
      payloadLen = buffer.readUInt16BE(cursor);
      cursor += 2;
    } else if (payloadLen === 127) {
      if (cursor + 8 > buffer.length) break;
      payloadLen = Number(buffer.readBigUInt64BE(cursor));
      cursor += 8;
    }

    const maskLen = masked ? 4 : 0;
    if (cursor + maskLen + payloadLen > buffer.length) break;

    const mask = masked ? buffer.slice(cursor, cursor + 4) : null;
    cursor += maskLen;
    const data = Buffer.alloc(payloadLen);
    for (let i = 0; i < payloadLen; i++) {
      data[i] = masked ? (buffer[cursor + i] ^ mask[i % 4]) : buffer[cursor + i];
    }
    offset = cursor + payloadLen;

    if (opcode === 0x1) {
      try {
        onMessage(JSON.parse(data.toString('utf8')));
      } catch { /* ignore malformed JSON */ }
    }
  }
  return buffer.slice(offset);
}

// Rooms & Matchmaking State
const rooms = new Map();
const clients = new Map(); // socket -> { id, username, roomCode, token }

function genCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return rooms.has(code) ? genCode() : code;
}

function createRoom(mode, mapId, hostClient) {
  const code = genCode();
  const map = ARENA_MAPS[mapId] || ARENA_MAPS.neonCity;
  const room = {
    code,
    mode: MODE_MAX_PLAYERS[mode] ? mode : '1v1',
    maxPlayers: MODE_MAX_PLAYERS[mode] || 2,
    map,
    status: 'waiting', // 'waiting' | 'playing' | 'ended'
    timer: 90,
    players: new Map(), // playerId -> state
    projectiles: [],
    teamScores: { A: 0, B: 0 },
    lastTick: Date.now()
  };
  rooms.set(code, room);
  addPlayerToRoom(room, hostClient);
  return room;
}

function getSpawnPoint(room, team, idx) {
  if (team === 'A') return { x: 130, y: 240 + (idx % 2) * 420 };
  if (team === 'B') return { x: room.map.w - 130, y: 240 + (idx % 2) * 420 };
  const corners = [
    { x: 140, y: 150 },
    { x: room.map.w - 140, y: 150 },
    { x: 140, y: room.map.h - 150 },
    { x: room.map.w - 140, y: room.map.h - 150 }
  ];
  return corners[idx % corners.length];
}

function addPlayerToRoom(room, client) {
  const count = room.players.size;
  const team = room.mode === 'ffa' ? `P${count + 1}` : (count % 2 === 0 ? 'A' : 'B');
  const botStats = ROBOT_BASE[client.botId] || ROBOT_BASE.commander;
  const sp = getSpawnPoint(room, team, count);

  room.players.set(client.id, {
    id: client.id,
    token: client.token,
    username: client.username,
    botId: client.botId,
    team,
    x: sp.x,
    y: sp.y,
    vx: 0,
    vy: 0,
    angle: 0,
    radius: 17,
    hp: botStats.hp,
    maxHp: botStats.hp,
    energy: botStats.energy,
    maxEnergy: botStats.energy,
    speed: botStats.speed,
    damage: botStats.damage,
    fireRate: botStats.fireRate,
    projSpeed: botStats.projSpeed,
    color: botStats.color,
    fireCd: 0,
    specialCd: 0,
    shieldTimer: 0,
    respawnTimer: 0,
    kills: 0,
    deaths: 0,
    input: { dx: 0, dy: 0, angle: 0, fire: false, special: false },
    connected: true,
    disconnectAt: 0,
    socket: client.socket
  });
  client.roomCode = room.code;
  broadcastRoomLobby(room);
}

function broadcastRoom(room, msg) {
  room.players.forEach((p) => {
    if (p.connected && p.socket) sendWs(p.socket, msg);
  });
}

function broadcastRoomLobby(room) {
  broadcastRoom(room, {
    type: 'room_update',
    code: room.code,
    mode: room.mode,
    maxPlayers: room.maxPlayers,
    mapId: room.map.id,
    status: room.status,
    players: Array.from(room.players.values()).map((p) => ({
      id: p.id,
      username: p.username,
      botId: p.botId,
      team: p.team,
      connected: p.connected
    }))
  });
}

function startMatch(room) {
  if (room.status !== 'waiting' || room.players.size < 2) return;
  room.status = 'playing';
  room.timer = 90;
  room.teamScores = { A: 0, B: 0 };
  room.projectiles = [];
  let idx = 0;
  room.players.forEach((p) => {
    const sp = getSpawnPoint(room, p.team, idx++);
    p.x = sp.x; p.y = sp.y;
    p.hp = p.maxHp; p.energy = p.maxEnergy;
    p.kills = 0; p.deaths = 0; p.respawnTimer = 0;
  });
  broadcastRoom(room, {
    type: 'match_start',
    code: room.code,
    mode: room.mode,
    map: room.map
  });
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

function finishMatch(room) {
  if (room.status === 'ended') return;
  room.status = 'ended';

  const pList = Array.from(room.players.values());
  let winningTeam = null;
  if (room.mode === 'ffa') {
    const sorted = [...pList].sort((a, b) => b.kills - a.kills || a.deaths - b.deaths);
    winningTeam = sorted[0] ? sorted[0].team : null;
  } else {
    winningTeam = room.teamScores.A >= room.teamScores.B ? 'A' : 'B';
  }

  const results = pList.map((p) => {
    const won = p.team === winningTeam;
    const prof = getOrCreateProfile(p.username);
    prof.kills += p.kills;
    prof.deaths += p.deaths;
    if (won) {
      prof.wins += 1;
      prof.streak += 1;
      prof.bestStreak = Math.max(prof.bestStreak, prof.streak);
    } else {
      prof.losses += 1;
      prof.streak = 0;
    }
    const xpGain = 50 + p.kills * 20 + (won ? 80 : 20);
    const coinsGain = 25 + p.kills * 10 + (won ? 60 + Math.min(50, prof.streak * 15) : 10);
    prof.xp += xpGain;
    prof.level = 1 + Math.floor(prof.xp / 250);
    prof.coinsEarned += coinsGain;
    if (won && !prof.achievements.includes('Arena Victor')) prof.achievements.push('Arena Victor');
    if (prof.streak >= 3 && !prof.achievements.includes('3-Win Streak')) prof.achievements.push('3-Win Streak');
    prof.history.unshift({ mode: room.mode, map: room.map.name, won, kills: p.kills, deaths: p.deaths, date: new Date().toISOString().slice(0, 10) });
    prof.history = prof.history.slice(0, 10);
    return {
      id: p.id,
      username: p.username,
      team: p.team,
      kills: p.kills,
      deaths: p.deaths,
      won,
      xpGain,
      coinsGain,
      streak: prof.streak,
      level: prof.level
    };
  });
  saveDb();

  broadcastRoom(room, {
    type: 'match_end',
    winningTeam,
    teamScores: room.teamScores,
    results,
    leaderboard: getLeaderboard()
  });
}

// 20 Hz Server-Authoritative Simulation Loop
setInterval(() => {
  const now = Date.now();
  rooms.forEach((room, code) => {
    const dt = Math.min(0.1, (now - room.lastTick) / 1000);
    room.lastTick = now;

    // Clean up disconnected players after 20s
    room.players.forEach((p, pid) => {
      if (!p.connected && now - p.disconnectAt > 20000) {
        room.players.delete(pid);
      }
    });
    if (room.players.size === 0) {
      rooms.delete(code);
      return;
    }

    if (room.status !== 'playing') return;

    room.timer = Math.max(0, room.timer - dt);
    if (room.timer <= 0) {
      finishMatch(room);
      return;
    }

    // Update players
    let pIdx = 0;
    room.players.forEach((p) => {
      pIdx++;
      p.fireCd = Math.max(0, p.fireCd - dt);
      p.specialCd = Math.max(0, p.specialCd - dt);
      p.shieldTimer = Math.max(0, p.shieldTimer - dt);
      p.energy = Math.min(p.maxEnergy, p.energy + dt * 10);

      if (p.respawnTimer > 0) {
        p.respawnTimer -= dt;
        if (p.respawnTimer <= 0) {
          const sp = getSpawnPoint(room, p.team, pIdx);
          p.x = sp.x; p.y = sp.y;
          p.hp = p.maxHp; p.energy = p.maxEnergy;
          p.shieldTimer = 1.5;
        }
        return;
      }

      const inp = p.input;
      const mag = Math.hypot(inp.dx, inp.dy);
      if (mag > 0.05) {
        p.vx = (inp.dx / Math.max(1, mag)) * p.speed;
        p.vy = (inp.dy / Math.max(1, mag)) * p.speed;
      } else {
        p.vx = 0; p.vy = 0;
      }
      p.angle = inp.angle || 0;
      p.x = Math.max(p.radius + 8, Math.min(room.map.w - p.radius - 8, p.x + p.vx * dt));
      p.y = Math.max(p.radius + 8, Math.min(room.map.h - p.radius - 8, p.y + p.vy * dt));
      room.map.obstacles.forEach((o) => circleRectResolve(p, o));

      if (inp.fire && p.fireCd <= 0) {
        p.fireCd = p.fireRate;
        room.projectiles.push({
          ownerId: p.id,
          team: p.team,
          x: p.x + Math.cos(p.angle) * (p.radius + 8),
          y: p.y + Math.sin(p.angle) * (p.radius + 8),
          vx: Math.cos(p.angle) * p.projSpeed,
          vy: Math.sin(p.angle) * p.projSpeed,
          damage: p.damage,
          radius: 5,
          color: p.color,
          rangeLeft: 620
        });
      }

      if (inp.special && p.specialCd <= 0 && p.energy >= 35) {
        p.energy -= 35;
        p.specialCd = 6.5;
        inp.special = false;
        if (p.botId === 'shield' || p.botId === 'medic') {
          p.shieldTimer = 3.5;
          p.hp = Math.min(p.maxHp, p.hp + 35);
        } else {
          for (let k = -1; k <= 1; k++) {
            const a = p.angle + k * 0.16;
            room.projectiles.push({
              ownerId: p.id,
              team: p.team,
              x: p.x,
              y: p.y,
              vx: Math.cos(a) * (p.projSpeed * 1.1),
              vy: Math.sin(a) * (p.projSpeed * 1.1),
              damage: Math.round(p.damage * 1.3),
              radius: 6,
              color: '#ffd166',
              rangeLeft: 650
            });
          }
        }
      }
    });

    // Update projectiles & authoritative hit detection
    for (let i = room.projectiles.length - 1; i >= 0; i--) {
      const pr = room.projectiles[i];
      const sx = pr.vx * dt;
      const sy = pr.vy * dt;
      pr.x += sx;
      pr.y += sy;
      pr.rangeLeft -= Math.hypot(sx, sy);

      if (pr.rangeLeft <= 0 || pr.x < 0 || pr.x > room.map.w || pr.y < 0 || pr.y > room.map.h) {
        room.projectiles.splice(i, 1);
        continue;
      }

      let hitWall = false;
      for (const o of room.map.obstacles) {
        if (pr.x > o.x && pr.x < o.x + o.w && pr.y > o.y && pr.y < o.y + o.h) {
          hitWall = true;
          break;
        }
      }
      if (hitWall) {
        room.projectiles.splice(i, 1);
        continue;
      }

      let consumed = false;
      room.players.forEach((target) => {
        if (consumed || target.respawnTimer > 0) return;
        if (target.id === pr.ownerId) return;
        if (room.mode !== 'ffa' && target.team === pr.team) return;

        if (Math.hypot(pr.x - target.x, pr.y - target.y) < pr.radius + target.radius) {
          consumed = true;
          if (target.shieldTimer <= 0) {
            target.hp -= pr.damage;
            if (target.hp <= 0) {
              target.hp = 0;
              target.deaths += 1;
              target.respawnTimer = 3.0;
              const attacker = room.players.get(pr.ownerId);
              if (attacker) {
                attacker.kills += 1;
                if (room.mode !== 'ffa') room.teamScores[attacker.team] = (room.teamScores[attacker.team] || 0) + 1;
              }
            }
          }
        }
      });
      if (consumed) room.projectiles.splice(i, 1);
    }

    // Broadcast authoritative snapshot
    broadcastRoom(room, {
      type: 'state',
      timer: room.timer,
      teamScores: room.teamScores,
      players: Array.from(room.players.values()).map((p) => ({
        id: p.id,
        username: p.username,
        botId: p.botId,
        team: p.team,
        x: Math.round(p.x),
        y: Math.round(p.y),
        angle: +p.angle.toFixed(2),
        hp: Math.ceil(p.hp),
        maxHp: p.maxHp,
        energy: Math.floor(p.energy),
        maxEnergy: p.maxEnergy,
        shieldTimer: +p.shieldTimer.toFixed(1),
        respawnTimer: +p.respawnTimer.toFixed(1),
        kills: p.kills,
        deaths: p.deaths,
        color: p.color
      })),
      projectiles: room.projectiles.map((pr) => ({
        x: Math.round(pr.x),
        y: Math.round(pr.y),
        color: pr.color,
        radius: pr.radius
      }))
    });
  });
}, 50);

// HTTP Static File Server + REST Profile/Leaderboard API
const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (urlPath === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, rooms: rooms.size }));
    return;
  }
  if (urlPath === '/api/public-config') {
    res.writeHead(200, {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*'
    });
    res.end(JSON.stringify({
      supabaseUrl: process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '',
      supabaseAnonKey: process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || ''
    }));
    return;
  }
  if (urlPath === '/api/leaderboard') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ leaderboard: getLeaderboard() }));
    return;
  }
  if (urlPath.startsWith('/api/profile/')) {
    const uname = decodeURIComponent(urlPath.replace('/api/profile/', ''));
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ profile: getOrCreateProfile(uname), leaderboard: getLeaderboard() }));
    return;
  }

  let filePath = path.join(ROOT_DIR, urlPath === '/' ? 'index.html' : urlPath);
  if (!filePath.startsWith(ROOT_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    res.end(content);
  });
});

// WebSocket Upgrade Handler
server.on('upgrade', (req, socket) => {
  const key = req.headers['sec-websocket-key'];
  if (!key) { socket.destroy(); return; }
  const accept = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  socket.write(
    'HTTP/1.1 101 Switching Protocols\r\n' +
    'Upgrade: websocket\r\n' +
    'Connection: Upgrade\r\n' +
    `Sec-WebSocket-Accept: ${accept}\r\n\r\n`
  );

  const client = {
    id: crypto.randomUUID(),
    token: crypto.randomBytes(8).toString('hex'),
    username: 'Pilot',
    botId: 'commander',
    roomCode: null,
    socket
  };
  clients.set(socket, client);

  let buf = Buffer.alloc(0);
  socket.on('data', (chunk) => {
    buf = Buffer.concat([buf, chunk]);
    buf = parseWsFrames(buf, (msg) => {
      if (msg.type === 'auth') {
        const prof = getOrCreateProfile(msg.username);
        client.username = prof.username;
        client.botId = ROBOT_BASE[msg.botId] ? msg.botId : 'commander';
        sendWs(socket, {
          type: 'auth_ok',
          playerId: client.id,
          token: client.token,
          profile: prof,
          leaderboard: getLeaderboard()
        });
      } else if (msg.type === 'create_room') {
        const room = createRoom(msg.mode, msg.mapId, client);
        sendWs(socket, { type: 'joined_room', code: room.code, mode: room.mode, mapId: room.map.id });
      } else if (msg.type === 'join_room') {
        const code = String(msg.code || '').toUpperCase().trim();
        const room = rooms.get(code);
        if (!room) return sendWs(socket, { type: 'error', message: 'Room not found.' });
        if (room.status !== 'waiting') return sendWs(socket, { type: 'error', message: 'Match already in progress.' });
        if (room.players.size >= room.maxPlayers) return sendWs(socket, { type: 'error', message: 'Room is full.' });
        addPlayerToRoom(room, client);
        sendWs(socket, { type: 'joined_room', code: room.code, mode: room.mode, mapId: room.map.id });
        if (room.players.size >= room.maxPlayers) startMatch(room);
      } else if (msg.type === 'join_or_create_private') {
        const code = String(msg.code || '').toUpperCase().trim();
        if (!code) return sendWs(socket, { type: 'error', message: 'Invalid private room code.' });
        let room = rooms.get(code);
        if (!room) {
          const map = ARENA_MAPS[msg.mapId] || ARENA_MAPS.neonCity;
          room = {
            code,
            mode: MODE_MAX_PLAYERS[msg.mode] ? msg.mode : '1v1',
            maxPlayers: MODE_MAX_PLAYERS[msg.mode] || 2,
            map,
            status: 'waiting',
            timer: 90,
            players: new Map(),
            projectiles: [],
            teamScores: { A: 0, B: 0 },
            lastTick: Date.now()
          };
          rooms.set(code, room);
        }
        if (!room.players.has(client.id) && room.players.size < room.maxPlayers) {
          addPlayerToRoom(room, client);
        }
        sendWs(socket, { type: 'joined_room', code: room.code, mode: room.mode, mapId: room.map.id });
        if (msg.autoStart && room.players.size >= 2 && room.status === 'waiting') {
          startMatch(room);
        }
      } else if (msg.type === 'matchmake') {
        let target = null;
        rooms.forEach((r) => {
          if (!target && r.status === 'waiting' && r.mode === (msg.mode || '1v1') && r.players.size < r.maxPlayers) {
            target = r;
          }
        });
        if (target) {
          addPlayerToRoom(target, client);
          sendWs(socket, { type: 'joined_room', code: target.code, mode: target.mode, mapId: target.map.id });
          if (target.players.size >= target.maxPlayers) startMatch(target);
        } else {
          const room = createRoom(msg.mode || '1v1', msg.mapId || 'neonCity', client);
          sendWs(socket, { type: 'joined_room', code: room.code, mode: room.mode, mapId: room.map.id });
        }
      } else if (msg.type === 'start_match') {
        const room = rooms.get(client.roomCode);
        if (room) startMatch(room);
      } else if (msg.type === 'chat') {
        const room = rooms.get(client.roomCode);
        const text = String(msg.text || '').trim().slice(0, 120);
        if (room && text) {
          broadcastRoom(room, { type: 'chat', username: client.username, text });
        }
      } else if (msg.type === 'rtc_offer' || msg.type === 'rtc_answer' || msg.type === 'rtc_ice') {
        const room = rooms.get(client.roomCode);
        if (!room) return;
        room.players.forEach((p) => {
          if (p.id !== client.id && p.connected && p.socket && (!msg.toId || p.id === msg.toId)) {
            sendWs(p.socket, {
              type: msg.type,
              fromId: client.id,
              username: client.username,
              sdp: msg.sdp,
              candidate: msg.candidate
            });
          }
        });
      } else if (msg.type === 'input') {
        const room = rooms.get(client.roomCode);
        if (!room || room.status !== 'playing') return;
        const p = room.players.get(client.id);
        if (p) {
          p.input.dx = Math.max(-1, Math.min(1, Number(msg.dx) || 0));
          p.input.dy = Math.max(-1, Math.min(1, Number(msg.dy) || 0));
          p.input.angle = Number(msg.angle) || 0;
          p.input.fire = !!msg.fire;
          if (msg.special) p.input.special = true;
        }
      } else if (msg.type === 'reconnect') {
        const room = rooms.get(String(msg.code || '').toUpperCase());
        if (!room) return sendWs(socket, { type: 'error', message: 'Room expired.' });
        let found = null;
        room.players.forEach((p) => { if (p.token === msg.token) found = p; });
        if (!found) return sendWs(socket, { type: 'error', message: 'Session not found.' });
        found.connected = true;
        found.socket = socket;
        client.id = found.id;
        client.token = found.token;
        client.roomCode = room.code;
        sendWs(socket, { type: 'reconnected', code: room.code, mode: room.mode, map: room.map, status: room.status });
      }
    }, () => socket.destroy());
  });

  socket.on('close', () => {
    const c = clients.get(socket);
    clients.delete(socket);
    if (c && c.roomCode && rooms.has(c.roomCode)) {
      const room = rooms.get(c.roomCode);
      const p = room.players.get(c.id);
      if (p) {
        p.connected = false;
        p.disconnectAt = Date.now();
        p.socket = null;
        broadcastRoomLobby(room);
      }
    }
  });
});

server.listen(PORT, () => {
  console.log(`ROBOT SQUAD Arena Server listening on http://localhost:${PORT}`);
});
