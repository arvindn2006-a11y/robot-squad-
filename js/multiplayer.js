window.RobotSquad = window.RobotSquad || {};

window.RobotSquad.Multiplayer = (() => {
  const { Audio, Entities, SaveManager } = window.RobotSquad;

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  let ws = null;
  let playerId = null;
  let reconnectToken = null;
  let currentRoomCode = null;
  let activeMap = null;
  let activeMode = '1v1';
  let inMatch = false;
  let rafId = null;
  let snapshot = null;

  const keys = {};
  const mouse = { x: 0, y: 0, down: false };
  const touch = { active: false, dx: 0, dy: 0, firing: false };
  const cam = { x: 0, y: 0 };
  let specialQueued = false;
  let onMatchEndCb = null;

  // WebRTC Voice Chat state
  let localStream = null;
  let micEnabled = false;
  const peers = new Map(); // peerId -> RTCPeerConnection
  const remoteAudios = new Map(); // peerId -> HTMLAudioElement
  const roomPeers = []; // list of other player IDs in room
  const RTC_CFG = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }] };

  function updateVoiceButtons() {
    const label = micEnabled ? 'MIC ON' : 'MIC OFF';
    ['btn-mp-voice', 'btn-hud-voice'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.textContent = label;
        el.classList.toggle('active', micEnabled);
      }
    });
  }

  function createPeer(peerId, initiator) {
    if (peers.has(peerId)) return peers.get(peerId);
    const pc = new RTCPeerConnection(RTC_CFG);
    peers.set(peerId, pc);
    if (localStream) {
      localStream.getTracks().forEach((tr) => pc.addTrack(tr, localStream));
    }
    pc.onicecandidate = (ev) => {
      if (ev.candidate && ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'rtc_ice', toId: peerId, candidate: ev.candidate }));
      }
    };
    pc.ontrack = (ev) => {
      let audio = remoteAudios.get(peerId);
      if (!audio) {
        audio = document.createElement('audio');
        audio.autoplay = true;
        audio.playsInline = true;
        document.body.appendChild(audio);
        remoteAudios.set(peerId, audio);
      }
      audio.srcObject = ev.streams[0];
      audio.play().catch(() => {});
    };
    if (initiator) {
      pc.createOffer().then((offer) => pc.setLocalDescription(offer)).then(() => {
        if (ws && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'rtc_offer', toId: peerId, sdp: pc.localDescription }));
        }
      }).catch(() => {});
    }
    return pc;
  }

  async function toggleVoice() {
    if (!micEnabled) {
      try {
        if (!localStream) {
          localStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        }
        localStream.getAudioTracks().forEach((t) => { t.enabled = true; });
        micEnabled = true;
        updateVoiceButtons();
        roomPeers.forEach((pid) => {
          const pc = createPeer(pid, true);
          if (pc.getSenders().length === 0 && localStream) {
            localStream.getTracks().forEach((tr) => pc.addTrack(tr, localStream));
          }
        });
      } catch {
        showErr('Microphone permission denied or unavailable.');
      }
    } else {
      micEnabled = false;
      if (localStream) localStream.getAudioTracks().forEach((t) => { t.enabled = false; });
      updateVoiceButtons();
    }
  }

  const DEFAULT_REMOTE_WS = 'wss://robot-squad.onrender.com';

  function wsUrl() {
    const inputEl = document.getElementById('mp-server-url');
    const typed = inputEl ? inputEl.value.trim() : '';
    if (typed) {
      localStorage.setItem('robot_squad_ws_url', typed);
      return typed;
    }
    const params = new URLSearchParams(location.search);
    const override = params.get('server') || localStorage.getItem('robot_squad_ws_url');
    if (override) {
      if (inputEl && !inputEl.value) inputEl.value = override;
      return override;
    }
    if (location.protocol === 'file:' || !location.host || location.hostname === 'localhost' || location.hostname === '127.0.0.1') {
      return 'ws://localhost:8765';
    }
    if (inputEl && !inputEl.value) inputEl.value = DEFAULT_REMOTE_WS;
    return DEFAULT_REMOTE_WS;
  }

  function setStatus(text, ok) {
    const el = document.getElementById('mp-conn-status');
    el.textContent = text;
    el.style.color = ok ? '#00ff9d' : '#ff8fa3';
  }

  function showErr(msg) {
    document.getElementById('mp-error').textContent = msg || '';
  }

  function connect(username, botId) {
    showErr('');
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'auth', username, botId }));
      return;
    }
    setStatus('Connecting...', false);
    ws = new WebSocket(wsUrl());

    ws.onopen = () => {
      setStatus('Connected', true);
      if (reconnectToken && currentRoomCode && inMatch) {
        ws.send(JSON.stringify({ type: 'reconnect', code: currentRoomCode, token: reconnectToken }));
      } else {
        ws.send(JSON.stringify({ type: 'auth', username, botId }));
      }
    };

    ws.onmessage = (ev) => {
      let msg;
      try { msg = JSON.parse(ev.data); } catch { return; }

      if (msg.type === 'auth_ok') {
        playerId = msg.playerId;
        reconnectToken = msg.token;
        renderProfile(msg.profile, msg.leaderboard);
      } else if (msg.type === 'joined_room') {
        currentRoomCode = msg.code;
        document.getElementById('mp-room-box').classList.remove('hidden');
        document.getElementById('mp-active-code').textContent = msg.code;
      } else if (msg.type === 'room_update') {
        roomPeers.length = 0;
        msg.players.forEach((p) => { if (p.id !== playerId) roomPeers.push(p.id); });
        const list = msg.players.map((p) => `<div>[${p.team}] <strong>${p.username}</strong> (${p.botId}) ${p.connected ? '' : '<em>(Disconnected)</em>'}</div>`).join('');
        document.getElementById('mp-room-players').innerHTML = list;
      } else if (msg.type === 'rtc_offer') {
        const pc = createPeer(msg.fromId, false);
        pc.setRemoteDescription(new RTCSessionDescription(msg.sdp))
          .then(() => pc.createAnswer())
          .then((ans) => pc.setLocalDescription(ans))
          .then(() => {
            if (ws && ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: 'rtc_answer', toId: msg.fromId, sdp: pc.localDescription }));
            }
          }).catch(() => {});
      } else if (msg.type === 'rtc_answer') {
        const pc = peers.get(msg.fromId);
        if (pc) pc.setRemoteDescription(new RTCSessionDescription(msg.sdp)).catch(() => {});
      } else if (msg.type === 'rtc_ice') {
        const pc = peers.get(msg.fromId);
        if (pc && msg.candidate) pc.addIceCandidate(new RTCIceCandidate(msg.candidate)).catch(() => {});
      } else if (msg.type === 'chat') {
        const log = document.getElementById('mp-chat-log');
        if (log) {
          const line = document.createElement('div');
          line.innerHTML = `<strong style="color:#00f0ff">${msg.username}:</strong> ${msg.text.replace(/</g, '&lt;')}`;
          log.appendChild(line);
          log.scrollTop = log.scrollHeight;
        }
      } else if (msg.type === 'match_start' || msg.type === 'reconnected') {
        activeMap = msg.map;
        activeMode = msg.mode;
        inMatch = true;
        document.getElementById('screen-multiplayer').classList.add('hidden');
        document.getElementById('hud').classList.remove('hidden');
        if (('ontouchstart' in window) || navigator.maxTouchPoints > 0 || window.innerWidth <= 900) {
          document.getElementById('touch-controls').classList.remove('hidden');
        }
        document.getElementById('hud-squad-list').innerHTML = '';
        startRenderLoop();
      } else if (msg.type === 'state') {
        snapshot = msg;
        updateMatchHUD();
      } else if (msg.type === 'match_end') {
        inMatch = false;
        stopRenderLoop();
        document.getElementById('touch-controls').classList.add('hidden');
        const me = msg.results.find((r) => r.id === playerId) || msg.results[0];
        if (me) {
          const save = SaveManager.get();
          save.coins += me.coinsGain;
          SaveManager.save();
        }
        if (onMatchEndCb) onMatchEndCb(msg, me);
      } else if (msg.type === 'error') {
        showErr(msg.message);
      }
    };

    ws.onclose = () => {
      setStatus('Disconnected', false);
      if (inMatch && currentRoomCode && reconnectToken) {
        setTimeout(() => connect(username, botId), 1500);
      }
    };

    ws.onerror = () => {
      setStatus('Server Offline', false);
      const isLocal = location.hostname === 'localhost' || location.hostname === '127.0.0.1' || location.protocol === 'file:';
      showErr(isLocal
        ? 'Start the Node server (node server/server.js) to use Online Multiplayer.'
        : 'No WebSocket server connected. Deploy server/server.js (e.g. on Render) and enter its wss:// URL above.');
    };
  }

  function renderProfile(prof, leaderboard) {
    if (!prof) return;
    const kd = prof.deaths ? (prof.kills / prof.deaths).toFixed(2) : prof.kills;
    document.getElementById('mp-profile-stats').innerHTML = `
      <div>User: <strong>${prof.username}</strong></div>
      <div>Level: <strong>${prof.level}</strong> (${prof.xp} XP)</div>
      <div>W / L: <strong>${prof.wins} / ${prof.losses}</strong></div>
      <div>K / D: <strong>${kd}</strong> (Streak: ${prof.streak})</div>
    `;
    document.getElementById('mp-leaderboard').innerHTML = (leaderboard || []).length
      ? leaderboard.map((r, i) => `<div style="display:flex;justify-content:space-between;padding:2px 0;"><span>#${i + 1} ${r.username} (Lv.${r.level})</span><span>${r.wins}W / ${r.kd} KD</span></div>`).join('')
      : '<div style="color:#8ba0c2">No ranked matches yet.</div>';
    document.getElementById('mp-history').innerHTML = (prof.history || []).length
      ? prof.history.map((h) => `<div>${h.won ? 'WIN' : 'LOSS'} • ${h.mode} • ${h.map} (${h.kills}K/${h.deaths}D)</div>`).join('')
      : '<div style="color:#8ba0c2">No match history yet.</div>';
  }

  function sendInput() {
    if (!inMatch || !ws || ws.readyState !== WebSocket.OPEN) return;
    let dx = 0, dy = 0;
    if (keys['KeyW'] || keys['ArrowUp']) dy -= 1;
    if (keys['KeyS'] || keys['ArrowDown']) dy += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) dx -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) dx += 1;
    if (touch.active) {
      dx += touch.dx;
      dy += touch.dy;
    }

    const me = snapshot && snapshot.players.find((p) => p.id === playerId);
    let angle = 0;
    if (me) {
      if (touch.active) {
        let near = null, bd = 600;
        snapshot.players.forEach((p) => {
          if (p.id !== playerId && p.respawnTimer <= 0 && (activeMode === 'ffa' || p.team !== me.team)) {
            const d = Math.hypot(p.x - me.x, p.y - me.y);
            if (d < bd) { bd = d; near = p; }
          }
        });
        if (near) angle = Math.atan2(near.y - me.y, near.x - me.x);
        else if (Math.hypot(dx, dy) > 0.1) angle = Math.atan2(dy, dx);
      } else {
        angle = Math.atan2((mouse.y + cam.y) - me.y, (mouse.x + cam.x) - me.x);
      }
    }

    ws.send(JSON.stringify({
      type: 'input',
      dx,
      dy,
      angle,
      fire: mouse.down || !!keys['Space'] || touch.firing,
      special: specialQueued
    }));
    specialQueued = false;
  }

  function updateMatchHUD() {
    if (!snapshot) return;
    const me = snapshot.players.find((p) => p.id === playerId);
    if (me) {
      document.getElementById('hud-unit-icon').textContent = me.team;
      document.getElementById('hud-unit-name').textContent = me.username.toUpperCase();
      document.getElementById('hud-unit-role').textContent = `${me.botId.toUpperCase()} (${me.kills}K / ${me.deaths}D)`;
      document.getElementById('hud-hp-bar').style.width = `${(me.hp / me.maxHp) * 100}%`;
      document.getElementById('hud-hp-text').textContent = me.respawnTimer > 0 ? `RESPAWN ${me.respawnTimer}s` : `${me.hp} / ${me.maxHp}`;
      document.getElementById('hud-en-bar').style.width = `${(me.energy / me.maxEnergy) * 100}%`;
      document.getElementById('hud-en-text').textContent = `${me.energy} / ${me.maxEnergy}`;
      document.getElementById('hud-kills').textContent = me.kills;
    }

    document.getElementById('hud-level-title').textContent = `ARENA // ${activeMap ? activeMap.name.toUpperCase() : 'PvP'}`;
    const s = Math.ceil(snapshot.timer);
    document.getElementById('hud-timer').textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    const objEl = document.getElementById('hud-objective-text');
    if (activeMode === 'ffa') {
      objEl.textContent = snapshot.players.map((p) => `${p.username}: ${p.kills}`).join(' | ');
    } else {
      objEl.textContent = `Team A: ${snapshot.teamScores.A || 0}  vs  Team B: ${snapshot.teamScores.B || 0}`;
    }
  }

  function renderArena() {
    if (!inMatch || !activeMap) return;
    sendInput();

    ctx.fillStyle = activeMap.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const me = snapshot && snapshot.players.find((p) => p.id === playerId);
    if (me) {
      cam.x = Math.max(0, Math.min(Math.max(0, activeMap.w - canvas.width), me.x - canvas.width / 2));
      cam.y = Math.max(0, Math.min(Math.max(0, activeMap.h - canvas.height), me.y - canvas.height / 2));
    }

    ctx.save();
    ctx.translate(-cam.x, -cam.y);

    // Arena Grid
    ctx.strokeStyle = activeMap.grid;
    ctx.lineWidth = 1;
    for (let x = 0; x <= activeMap.w; x += 64) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, activeMap.h); ctx.stroke();
    }
    for (let y = 0; y <= activeMap.h; y += 64) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(activeMap.w, y); ctx.stroke();
    }
    ctx.strokeStyle = activeMap.wallGlow;
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, activeMap.w - 8, activeMap.h - 8);

    // Obstacles
    activeMap.obstacles.forEach((o) => {
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = activeMap.wallGlow;
      ctx.lineWidth = 2;
      ctx.fillRect(o.x, o.y, o.w, o.h);
      ctx.strokeRect(o.x, o.y, o.w, o.h);
    });

    if (snapshot) {
      snapshot.players.forEach((p) => {
        if (p.respawnTimer > 0) return;
        Entities.drawRobotSprite(ctx, {
          ...p,
          vx: 0,
          vy: 0,
          radius: 17,
          hitFlash: 0,
          isEnemy: p.id !== playerId && (activeMode === 'ffa' || (me && p.team !== me.team))
        }, p.id === playerId);

        ctx.font = 'bold 11px Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#e8f1ff';
        ctx.fillText(`${p.username} [${p.team}]`, p.x, p.y - 30);
      });

      snapshot.projectiles.forEach((pr) => {
        ctx.fillStyle = pr.color;
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, pr.radius, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    ctx.restore();
    rafId = requestAnimationFrame(renderArena);
  }

  function startRenderLoop() {
    if (!rafId) rafId = requestAnimationFrame(renderArena);
  }

  function stopRenderLoop() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
  }

  window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (inMatch && e.code === 'KeyE') specialQueued = true;
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
  });
  canvas.addEventListener('mousedown', (e) => {
    if (!inMatch) return;
    if (e.button === 0) mouse.down = true;
    if (e.button === 2) specialQueued = true;
  });
  window.addEventListener('mouseup', (e) => { if (e.button === 0) mouse.down = false; });

  function sendSafe(obj) {
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      showErr('Not connected to Arena Server. Click CONNECT first.');
      return;
    }
    showErr('');
    ws.send(JSON.stringify(obj));
  }

  return {
    connect,
    setOnMatchEnd: (cb) => { onMatchEndCb = cb; },
    createRoom: (mode, mapId) => sendSafe({ type: 'create_room', mode, mapId }),
    joinRoom: (code) => sendSafe({ type: 'join_room', code }),
    matchmake: (mode, mapId) => sendSafe({ type: 'matchmake', mode, mapId }),
    startMatch: () => sendSafe({ type: 'start_match' }),
    sendChat: (text) => sendSafe({ type: 'chat', text }),
    toggleVoice,
    leaveMatch: () => { inMatch = false; stopRenderLoop(); },
    joinPrivateArena: (username, botId, code, mode, mapId, autoStart) => {
      connect(username, botId);
      const waitWs = setInterval(() => {
        if (ws && ws.readyState === WebSocket.OPEN) {
          clearInterval(waitWs);
          ws.send(JSON.stringify({ type: 'join_or_create_private', code, mode, mapId, autoStart }));
        }
      }, 150);
    },
    isInMatch: () => inMatch,
    setTouchMove: (active, dx, dy) => { touch.active = active; touch.dx = dx; touch.dy = dy; },
    setTouchFire: (firing) => { touch.firing = firing; },
    triggerSpecial: () => { specialQueued = true; }
  };
})();
