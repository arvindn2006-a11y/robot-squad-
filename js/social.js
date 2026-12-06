window.RobotSquad = window.RobotSquad || {};

window.RobotSquad.Social = (() => {
  const { Audio, Multiplayer } = window.RobotSquad;

  let sb = null;
  let user = null;
  let myProfile = null;
  let friends = []; // array of profile objects
  let requests = []; // pending friend_requests
  let notifications = [];
  let activeChatPeer = null;
  let activeRoom = null;
  let roomMembers = [];
  let unreadMap = {}; // sender_id -> count
  let rtChannel = null;
  let typingTimeout = null;
  let toastTimer = null;
  let startupAuthMode = false;
  let initPromise = null;

  function showToast(msg) {
    const el = document.getElementById('social-toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 3200);
  }

  function setAuthMsg(msg, ok = false) {
    const el = document.getElementById('auth-msg');
    if (el) {
      el.textContent = msg || '';
      el.style.color = ok ? '#00ff9d' : '#ff8fa3';
    }
  }

  function escapeHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function fmtTime(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  async function init() {
    if (sb) return true;
    if (initPromise) return initPromise;
    initPromise = (async () => {
      let url = '';
      let key = '';
      const endpoints = [
        '/api/public-config',
        'https://robot-squad.onrender.com/api/public-config',
        'https://robot-squad-.onrender.com/api/public-config'
      ];
      for (const ep of endpoints) {
        try {
          const res = await fetch(ep);
          if (res.ok) {
            const cfg = await res.json();
            if (cfg.supabaseUrl && cfg.supabaseAnonKey) {
              url = cfg.supabaseUrl;
              key = cfg.supabaseAnonKey;
              break;
            }
          }
        } catch { /* try next endpoint */ }
      }

      if (!url || !key) {
        url = 'https://givawytjayvphhztvfba.supabase.co';
        key = 'sb_publishable_PxdkjMt1UJEjjPEB7gN7sg_hBEIxukE';
      }

      if (!url || !key || !window.supabase) {
        initPromise = null;
        setAuthMsg('Authentication service is currently unavailable. Please try again shortly.');
        return false;
      }

      sb = window.supabase.createClient(url, key);
      const { data: { session } } = await sb.auth.getSession();
      if (session && session.user) {
        user = session.user;
        await onSignedIn();
      }
      return true;
    })();
    return initPromise;
  }

  function showAuthScreen(isStartup) {
    startupAuthMode = !!isStartup;
    document.getElementById('screen-title').classList.add('hidden');
    document.getElementById('screen-social').classList.remove('hidden');
    document.getElementById('social-auth-gate').classList.remove('hidden');
    document.getElementById('social-authed-body').classList.add('hidden');
    document.getElementById('social-nav').classList.add('hidden');
    document.getElementById('btn-social-back').classList.toggle('hidden', startupAuthMode);
  }

  async function handleStartupAuth() {
    await init();
    if (user && myProfile) {
      // Valid session exists -> open Home screen directly
      document.getElementById('screen-social').classList.add('hidden');
      document.getElementById('screen-title').classList.remove('hidden');
    } else {
      // No session -> show Sign In / Create Account screen
      showAuthScreen(true);
    }
  }

  async function onSignedIn() {
    let { data: prof, error: selErr } = await sb.from('profiles').select('*').eq('id', user.id).maybeSingle();
    if (selErr) {
      setAuthMsg(`Database error: ${selErr.message}`);
      return;
    }
    if (!prof) {
      const uname = (user.user_metadata && user.user_metadata.username) || `Pilot_${user.id.slice(0, 6)}`;
      const { data: inserted, error: insErr } = await sb.from('profiles').insert({
        id: user.id,
        username: uname,
        status: 'online',
        last_seen: new Date().toISOString()
      }).select().single();
      if (insErr) {
        const friendly = insErr.code === '23505' ? 'Username already taken. Please sign in or choose another username.' : insErr.message;
        setAuthMsg(friendly);
        return;
      }
      prof = inserted;
    } else {
      const { error: updErr } = await sb.from('profiles').update({ status: 'online', last_seen: new Date().toISOString() }).eq('id', user.id);
      if (updErr) setAuthMsg(updErr.message);
      prof.status = 'online';
    }
    myProfile = prof;

    document.getElementById('social-auth-gate').classList.add('hidden');
    document.getElementById('social-authed-body').classList.remove('hidden');
    document.getElementById('social-nav').classList.remove('hidden');
    document.getElementById('btn-social-back').classList.remove('hidden');

    // Mark offline messages as delivered upon login
    await sb.from('private_messages')
      .update({ status: 'delivered' })
      .eq('receiver_id', user.id)
      .eq('status', 'sent');

    await refreshAll();
    subscribeRealtime();

    if (startupAuthMode) {
      startupAuthMode = false;
      document.getElementById('screen-social').classList.add('hidden');
      document.getElementById('screen-title').classList.remove('hidden');
    }
  }

  async function refreshAll() {
    if (!sb || !user) return;
    await Promise.all([loadFriends(), loadRequests(), loadNotifications(), loadUnreadCounts()]);
    renderHome();
    renderProfile();
  }

  async function loadFriends() {
    const { data: rows } = await sb.from('friends').select('friend_id').eq('user_id', user.id);
    const ids = (rows || []).map((r) => r.friend_id);
    if (ids.length) {
      const { data: profs } = await sb.from('profiles').select('*').in('id', ids);
      friends = profs || [];
    } else {
      friends = [];
    }
    renderFriends();
    renderChatThreads();
  }

  async function loadRequests() {
    const { data } = await sb.from('friend_requests')
      .select('*, sender:profiles!friend_requests_sender_id_fkey(id,username,avatar_url), receiver:profiles!friend_requests_receiver_id_fkey(id,username,avatar_url)')
      .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
      .eq('status', 'pending');
    requests = data || [];
    renderRequests();
  }

  async function loadNotifications() {
    const { data } = await sb.from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(30);
    notifications = data || [];
    renderNotifications();
  }

  async function loadUnreadCounts() {
    const { data } = await sb.from('private_messages')
      .select('sender_id')
      .eq('receiver_id', user.id)
      .neq('status', 'read');
    unreadMap = {};
    let total = 0;
    (data || []).forEach((m) => {
      unreadMap[m.sender_id] = (unreadMap[m.sender_id] || 0) + 1;
      total++;
    });
    const badge = document.getElementById('nav-unread-badge');
    if (badge) {
      badge.textContent = total;
      badge.classList.toggle('hidden', total === 0);
    }
    updateGlobalBadge();
  }

  function updateGlobalBadge() {
    const unreadNotifs = notifications.filter((n) => !n.is_read).length;
    const unreadMsgs = Object.values(unreadMap).reduce((a, b) => a + b, 0);
    const total = unreadNotifs + unreadMsgs;
    const nBadge = document.getElementById('nav-notif-badge');
    if (nBadge) {
      nBadge.textContent = unreadNotifs;
      nBadge.classList.toggle('hidden', unreadNotifs === 0);
    }
    const gBadge = document.getElementById('social-badge-btn');
    if (gBadge) {
      gBadge.textContent = total;
      gBadge.classList.toggle('hidden', total === 0);
    }
  }

  function subscribeRealtime() {
    if (rtChannel) sb.removeChannel(rtChannel);
    rtChannel = sb.channel(`social-${user.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, async (payload) => {
        if (payload.new && friends.some((f) => f.id === payload.new.id)) {
          const old = friends.find((f) => f.id === payload.new.id);
          if (old && old.status === 'offline' && payload.new.status === 'online') {
            showToast(`${payload.new.username} is now Online!`);
          }
          await loadFriends();
          renderHome();
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'friend_requests' }, async () => {
        await loadRequests();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'friends' }, async () => {
        await loadFriends();
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'private_messages', filter: `receiver_id=eq.${user.id}` }, async (payload) => {
        const msg = payload.new;
        await sb.from('private_messages').update({ status: activeChatPeer && activeChatPeer.id === msg.sender_id ? 'read' : 'delivered' }).eq('id', msg.id);
        if (activeChatPeer && activeChatPeer.id === msg.sender_id) {
          await loadConversation(activeChatPeer);
        } else {
          await loadUnreadCounts();
          renderChatThreads();
          showToast('New private message received!');
        }
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'private_messages', filter: `sender_id=eq.${user.id}` }, async () => {
        if (activeChatPeer) await loadConversation(activeChatPeer);
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` }, async (payload) => {
        await loadNotifications();
        Audio.pickup();
        showToast(`${payload.new.title}: ${payload.new.body}`);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'room_members' }, async () => {
        if (activeRoom) await refreshPrivateRoom();
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'private_rooms' }, async (payload) => {
        if (activeRoom && payload.new.id === activeRoom.id) {
          activeRoom = payload.new;
          if (activeRoom.status === 'playing') {
            launchPrivateArenaMatch();
          }
        }
      })
      .on('broadcast', { event: 'typing' }, (payload) => {
        const d = payload.payload;
        if (d && activeChatPeer && d.fromId === activeChatPeer.id && d.toId === user.id) {
          const ind = document.getElementById('chat-typing-ind');
          if (ind) {
            ind.textContent = `${activeChatPeer.username} is typing...`;
            clearTimeout(typingTimeout);
            typingTimeout = setTimeout(() => { ind.textContent = ''; }, 1800);
          }
        }
      })
      .subscribe();
  }

  async function notifyUser(targetId, type, title, body, payload = {}) {
    if (!sb || !targetId) return;
    await sb.from('notifications').insert({ user_id: targetId, type, title, body, payload });
  }

  function renderHome() {
    if (!myProfile) return;
    const onlineCount = friends.filter((f) => f.status !== 'offline').length;
    document.getElementById('social-my-status').innerHTML = `<span class="presence-dot st-${myProfile.status}"></span>${escapeHtml(myProfile.username)} (${myProfile.status})`;
    document.getElementById('social-home-summary').innerHTML = `
      <div><strong>Pilot:</strong> ${escapeHtml(myProfile.avatar_url)} ${escapeHtml(myProfile.username)}</div>
      <div><strong>Player ID:</strong> <code>${myProfile.player_code}</code></div>
      <div><strong>Online Friends:</strong> ${onlineCount} / ${friends.length}</div>
      <div><strong>Unread Messages:</strong> ${Object.values(unreadMap).reduce((a, b) => a + b, 0)}</div>
    `;
  }

  function renderProfile() {
    if (!myProfile) return;
    document.getElementById('profile-summary').innerHTML = `
      <div><strong>Player ID:</strong> <code>${myProfile.player_code}</code> | <strong>Status:</strong> <span class="presence-dot st-${myProfile.status}"></span>${myProfile.status}</div>
    `;
    document.getElementById('prof-edit-username').value = myProfile.username;
    document.getElementById('prof-edit-avatar').value = myProfile.avatar_url || '🤖';
    document.getElementById('prof-edit-status').value = myProfile.status || 'online';
  }

  function renderFriends() {
    document.getElementById('friends-total-count').textContent = friends.length;
    document.getElementById('nav-friends-count').textContent = friends.length ? `(${friends.length})` : '';
    const el = document.getElementById('friends-list');
    if (!friends.length) {
      el.innerHTML = '<div style="color:#8ba0c2;font-size:12px;">No friends yet. Search a username to add friends!</div>';
      return;
    }
    el.innerHTML = '';
    friends.forEach((f) => {
      const row = document.createElement('div');
      row.className = 'social-row';
      const isOnline = f.status !== 'offline';
      const sub = isOnline ? f.status.replace('_', ' ') : `Last seen ${fmtTime(f.last_seen)}`;
      row.innerHTML = `
        <div>
          <span class="presence-dot st-${f.status}"></span>
          <strong>${escapeHtml(f.avatar_url)} ${escapeHtml(f.username)}</strong>
          <div style="font-size:10px;color:#8ba0c2">${sub}</div>
        </div>
        <div style="display:flex;gap:5px;flex-wrap:wrap;">
          ${isOnline ? '<button class="icon-btn active" data-act="inv">INVITE</button>' : ''}
          <button class="icon-btn" data-act="chat">CHAT</button>
          <button class="icon-btn btn-danger" data-act="rem">REMOVE</button>
        </div>
      `;
      const invBtn = row.querySelector('[data-act="inv"]');
      if (invBtn) invBtn.addEventListener('click', () => inviteFriendToMatch(f));
      row.querySelector('[data-act="chat"]').addEventListener('click', () => {
        switchTab('messages');
        openConversation(f);
      });
      row.querySelector('[data-act="rem"]').addEventListener('click', () => removeFriend(f.id));
      el.appendChild(row);
    });
  }

  function renderRequests() {
    const el = document.getElementById('friend-requests-list');
    if (!requests.length) {
      el.innerHTML = '<div style="color:#8ba0c2;font-size:12px;">No pending requests.</div>';
      return;
    }
    el.innerHTML = '';
    requests.forEach((r) => {
      const incoming = r.receiver_id === user.id;
      const other = incoming ? r.sender : r.receiver;
      const row = document.createElement('div');
      row.className = 'social-row';
      row.innerHTML = `
        <div><strong>${escapeHtml(other ? other.username : 'Player')}</strong> <span style="color:#8ba0c2">(${incoming ? 'Incoming' : 'Sent'})</span></div>
        <div style="display:flex;gap:5px;">
          ${incoming ? '<button class="icon-btn active" data-act="acc">ACCEPT</button><button class="icon-btn btn-danger" data-act="rej">REJECT</button>' : '<button class="icon-btn btn-danger" data-act="can">CANCEL</button>'}
        </div>
      `;
      if (incoming) {
        row.querySelector('[data-act="acc"]').addEventListener('click', () => acceptRequest(r));
        row.querySelector('[data-act="rej"]').addEventListener('click', () => rejectRequest(r.id));
      } else {
        row.querySelector('[data-act="can"]').addEventListener('click', () => cancelRequest(r.id));
      }
      el.appendChild(row);
    });
  }

  function renderChatThreads() {
    const el = document.getElementById('chat-threads-list');
    if (!friends.length) {
      el.innerHTML = '<div style="color:#8ba0c2;font-size:12px;">Add friends to start chatting.</div>';
      return;
    }
    el.innerHTML = '';
    friends.forEach((f) => {
      const unread = unreadMap[f.id] || 0;
      const row = document.createElement('div');
      row.className = 'social-row';
      row.style.cursor = 'pointer';
      row.innerHTML = `
        <div><span class="presence-dot st-${f.status}"></span><strong>${escapeHtml(f.username)}</strong></div>
        ${unread ? `<span class="notif-pill">${unread}</span>` : ''}
      `;
      row.addEventListener('click', () => openConversation(f));
      el.appendChild(row);
    });
  }

  async function openConversation(peer) {
    activeChatPeer = peer;
    document.getElementById('chat-peer-header').innerHTML = `<span class="presence-dot st-${peer.status}"></span>${escapeHtml(peer.avatar_url)} ${escapeHtml(peer.username)}`;
    await sb.from('private_messages')
      .update({ status: 'read' })
      .eq('sender_id', peer.id)
      .eq('receiver_id', user.id)
      .neq('status', 'read');
    await loadUnreadCounts();
    renderChatThreads();
    await loadConversation(peer);
  }

  async function loadConversation(peer) {
    const { data } = await sb.from('private_messages')
      .select('*')
      .or(`and(sender_id.eq.${user.id},receiver_id.eq.${peer.id}),and(sender_id.eq.${peer.id},receiver_id.eq.${user.id})`)
      .order('created_at', { ascending: true })
      .limit(60);

    const box = document.getElementById('chat-messages-box');
    box.innerHTML = '';
    (data || []).forEach((m) => {
      const mine = m.sender_id === user.id;
      const tick = mine ? (m.status === 'read' ? '✓✓ Read' : m.status === 'delivered' ? '✓✓' : '✓') : '';
      const div = document.createElement('div');
      div.className = `chat-msg ${mine ? 'mine' : 'theirs'}`;
      div.innerHTML = `<div>${escapeHtml(m.content)}</div><div class="chat-meta">${fmtTime(m.created_at)} ${tick}</div>`;
      box.appendChild(div);
    });
    box.scrollTop = box.scrollHeight;
  }

  async function sendPrivateMessage() {
    if (!activeChatPeer) return showToast('Select a friend first.');
    const inp = document.getElementById('pm-input');
    const text = inp.value.trim();
    if (!text) return;
    inp.value = '';
    await sb.from('private_messages').insert({
      sender_id: user.id,
      receiver_id: activeChatPeer.id,
      content: text,
      status: activeChatPeer.status === 'offline' ? 'sent' : 'delivered'
    });
    await notifyUser(activeChatPeer.id, 'message', `Message from ${myProfile.username}`, text.slice(0, 60));
    await loadConversation(activeChatPeer);
  }

  function renderNotifications() {
    updateGlobalBadge();
    const el = document.getElementById('notifications-list');
    if (!notifications.length) {
      el.innerHTML = '<div style="color:#8ba0c2;font-size:12px;">No notifications yet.</div>';
      return;
    }
    el.innerHTML = '';
    notifications.forEach((n) => {
      const row = document.createElement('div');
      row.className = 'social-row';
      const isInvite = n.type === 'match_invite' && n.payload && n.payload.roomCode;
      row.innerHTML = `
        <div>
          <strong style="color:${n.is_read ? '#8ba0c2' : '#00f0ff'}">${escapeHtml(n.title)}</strong>
          <div style="font-size:11px;">${escapeHtml(n.body)} • ${fmtTime(n.created_at)}</div>
        </div>
        ${isInvite ? '<button class="icon-btn active" data-act="join-inv">JOIN</button>' : ''}
      `;
      if (isInvite) {
        row.querySelector('[data-act="join-inv"]').addEventListener('click', async () => {
          await sb.from('notifications').update({ is_read: true }).eq('id', n.id);
          await joinPrivateRoom(n.payload.roomCode);
          switchTab('home');
        });
      }
      el.appendChild(row);
    });
  }

  async function searchPlayers() {
    const q = document.getElementById('friend-search-input').value.trim();
    if (!q) return;
    const { data } = await sb.from('profiles')
      .select('*')
      .ilike('username', `%${q}%`)
      .neq('id', user.id)
      .limit(10);
    const el = document.getElementById('friend-search-results');
    el.innerHTML = '';
    if (!data || !data.length) {
      el.innerHTML = '<div style="color:#8ba0c2;font-size:12px;">No players found.</div>';
      return;
    }
    data.forEach((p) => {
      const already = friends.some((f) => f.id === p.id);
      const pending = requests.some((r) => (r.sender_id === user.id && r.receiver_id === p.id) || (r.receiver_id === user.id && r.sender_id === p.id));
      const row = document.createElement('div');
      row.className = 'social-row';
      row.innerHTML = `
        <div><span class="presence-dot st-${p.status}"></span><strong>${escapeHtml(p.avatar_url)} ${escapeHtml(p.username)}</strong></div>
        <button class="icon-btn active" ${already || pending ? 'disabled' : ''}>${already ? 'FRIEND' : pending ? 'PENDING' : 'ADD FRIEND'}</button>
      `;
      if (!already && !pending) {
        row.querySelector('button').addEventListener('click', () => sendFriendRequest(p.id, p.username));
      }
      el.appendChild(row);
    });
  }

  async function sendFriendRequest(targetId, targetName) {
    if (targetId === user.id) return;
    const { error } = await sb.from('friend_requests').insert({ sender_id: user.id, receiver_id: targetId, status: 'pending' });
    if (!error) {
      await notifyUser(targetId, 'friend_request', 'Friend Request', `${myProfile.username} sent you a friend request.`);
      showToast(`Friend request sent to ${targetName}!`);
      await loadRequests();
      await searchPlayers();
    }
  }

  async function acceptRequest(req) {
    await sb.from('friend_requests').update({ status: 'accepted' }).eq('id', req.id);
    await sb.from('friends').upsert([
      { user_id: user.id, friend_id: req.sender_id },
      { user_id: req.sender_id, friend_id: user.id }
    ]);
    await notifyUser(req.sender_id, 'friend_accept', 'Request Accepted', `${myProfile.username} accepted your friend request!`);
    await refreshAll();
  }

  async function rejectRequest(id) {
    await sb.from('friend_requests').update({ status: 'rejected' }).eq('id', id);
    await loadRequests();
  }

  async function cancelRequest(id) {
    await sb.from('friend_requests').delete().eq('id', id);
    await loadRequests();
  }

  async function removeFriend(friendId) {
    await sb.from('friends').delete().or(`and(user_id.eq.${user.id},friend_id.eq.${friendId}),and(user_id.eq.${friendId},friend_id.eq.${user.id})`);
    await loadFriends();
    renderHome();
  }

  // Private Rooms & Match Invitations
  async function createPrivateRoom() {
    const mode = document.getElementById('priv-mode').value;
    const mapId = document.getElementById('priv-map').value;
    const code = Math.random().toString(36).substring(2, 8).toUpperCase();
    const { data: room, error } = await sb.from('private_rooms').insert({ code, host_id: user.id, mode, map_id: mapId, status: 'waiting' }).select().single();
    if (error || !room) return showToast('Failed to create private room.');
    await sb.from('room_members').insert({ room_id: room.id, user_id: user.id, team: 'A', ready: true });
    await sb.from('profiles').update({ status: 'in_lobby' }).eq('id', user.id);
    activeRoom = room;
    await refreshPrivateRoom();
  }

  async function joinPrivateRoom(codeInput) {
    const code = String(codeInput || '').toUpperCase().trim();
    if (!code) return;
    const { data: room } = await sb.from('private_rooms').select('*').eq('code', code).eq('status', 'waiting').single();
    if (!room) return showToast('Private room not found or already started.');
    const { data: existing } = await sb.from('room_members').select('*').eq('room_id', room.id);
    const team = (existing || []).length % 2 === 0 ? 'A' : 'B';
    await sb.from('room_members').upsert({ room_id: room.id, user_id: user.id, team, ready: false });
    await sb.from('profiles').update({ status: 'in_lobby' }).eq('id', user.id);
    activeRoom = room;
    await notifyUser(room.host_id, 'room_join', 'Player Joined Room', `${myProfile.username} joined room ${room.code}`);
    await refreshPrivateRoom();
  }

  async function inviteFriendToMatch(friend) {
    if (!activeRoom) await createPrivateRoom();
    if (!activeRoom) return;
    await sb.from('match_invitations').insert({ room_id: activeRoom.id, sender_id: user.id, receiver_id: friend.id, status: 'pending' });
    await notifyUser(friend.id, 'match_invite', 'Match Invitation', `${myProfile.username} invited you to room ${activeRoom.code} (${activeRoom.mode})`, { roomCode: activeRoom.code });
    showToast(`Invited ${friend.username} to room ${activeRoom.code}!`);
  }

  async function refreshPrivateRoom() {
    if (!activeRoom) return;
    const { data: members } = await sb.from('room_members')
      .select('*, profile:profiles(id,username,avatar_url,status)')
      .eq('room_id', activeRoom.id);
    roomMembers = members || [];

    document.getElementById('priv-room-lobby').classList.remove('hidden');
    document.getElementById('priv-room-code').textContent = activeRoom.code;
    const isHost = activeRoom.host_id === user.id;
    document.getElementById('btn-priv-start').classList.toggle('hidden', !isHost);

    document.getElementById('priv-room-members').innerHTML = roomMembers.map((m) => `
      <div>[${m.team}] ${escapeHtml(m.profile ? m.profile.username : 'Player')} — <strong>${m.ready ? 'READY' : 'NOT READY'}</strong></div>
    `).join('');
  }

  function launchPrivateArenaMatch() {
    if (!activeRoom || !myProfile) return;
    const isHost = activeRoom.host_id === user.id;
    document.getElementById('screen-social').classList.add('hidden');
    Multiplayer.joinPrivateArena(myProfile.username, 'commander', activeRoom.code, activeRoom.mode, activeRoom.map_id, isHost);
  }

  function switchTab(tabName) {
    document.querySelectorAll('#social-nav [data-stab]').forEach((b) => b.classList.toggle('active', b.getAttribute('data-stab') === tabName));
    document.querySelectorAll('.stab-pane').forEach((p) => p.classList.toggle('hidden', p.id !== `stab-${tabName}`));
  }

  // Wire UI Events
  document.getElementById('btn-auth-signup').addEventListener('click', async () => {
    if (!sb) await init();
    if (!sb) return setAuthMsg('Authentication service is still waking up. Please try again in a few seconds.');
    const email = document.getElementById('auth-email').value.trim();
    const password = document.getElementById('auth-password').value;
    const username = document.getElementById('auth-username').value.trim();
    if (!email || password.length < 6 || username.length < 3) {
      return setAuthMsg('Enter a valid email, 6+ char password, and 3+ char username.');
    }
    // Check username availability first
    const { data: existing } = await sb.from('profiles').select('id').ilike('username', username).maybeSingle();
    if (existing) return setAuthMsg('Username is already taken.');

    const { data, error } = await sb.auth.signUp({ email, password, options: { data: { username } } });
    if (error) return setAuthMsg(error.message);
    if (data.user && !data.session) {
      return setAuthMsg('Account created! Please check your email to confirm before signing in.', true);
    }
    if (data.user) {
      user = data.user;
      setAuthMsg('Account created!', true);
      await onSignedIn();
    }
  });

  document.getElementById('btn-auth-signin').addEventListener('click', async () => {
    if (!sb) await init();
    if (!sb) return setAuthMsg('Authentication service is still waking up. Please try again in a few seconds.');
    const email = document.getElementById('auth-email').value.trim();
    const password = document.getElementById('auth-password').value;
    if (!email || !password) return setAuthMsg('Enter your email and password.');
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) return setAuthMsg(error.message);
    if (data.user) {
      user = data.user;
      setAuthMsg('');
      await onSignedIn();
    }
  });

  document.getElementById('btn-auth-signout').addEventListener('click', async () => {
    if (sb && user) {
      await sb.from('profiles').update({ status: 'offline', last_seen: new Date().toISOString() }).eq('id', user.id);
      await sb.auth.signOut();
    }
    user = null;
    myProfile = null;
    document.getElementById('social-my-status').textContent = 'Signed Out';
    showAuthScreen(true);
  });

  document.querySelectorAll('#social-nav [data-stab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      Audio.click();
      switchTab(btn.getAttribute('data-stab'));
    });
  });

  document.getElementById('btn-friend-search').addEventListener('click', searchPlayers);
  document.getElementById('btn-pm-send').addEventListener('click', sendPrivateMessage);
  document.getElementById('pm-input').addEventListener('input', () => {
    if (rtChannel && activeChatPeer) {
      rtChannel.send({ type: 'broadcast', event: 'typing', payload: { fromId: user.id, toId: activeChatPeer.id } });
    }
  });
  document.querySelectorAll('#chat-emoji-bar [data-em]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const inp = document.getElementById('pm-input');
      inp.value += btn.getAttribute('data-em');
      inp.focus();
    });
  });
  document.getElementById('btn-notif-readall').addEventListener('click', async () => {
    if (!sb || !user) return;
    await sb.from('notifications').update({ is_read: true }).eq('user_id', user.id);
    await loadNotifications();
  });
  document.getElementById('btn-prof-save').addEventListener('click', async () => {
    if (!sb || !user) return;
    const username = document.getElementById('prof-edit-username').value.trim();
    const avatar_url = document.getElementById('prof-edit-avatar').value;
    const status = document.getElementById('prof-edit-status').value;
    const { error } = await sb.from('profiles').update({ username, avatar_url, status, last_seen: new Date().toISOString() }).eq('id', user.id);
    if (error) return showToast(error.message);
    myProfile.username = username;
    myProfile.avatar_url = avatar_url;
    myProfile.status = status;
    renderHome();
    renderProfile();
    showToast('Profile updated!');
  });

  document.getElementById('btn-priv-create').addEventListener('click', createPrivateRoom);
  document.getElementById('btn-priv-join').addEventListener('click', () => joinPrivateRoom(document.getElementById('priv-join-code').value));
  document.getElementById('btn-priv-ready').addEventListener('click', async () => {
    if (!activeRoom || !user) return;
    const me = roomMembers.find((m) => m.user_id === user.id);
    await sb.from('room_members').update({ ready: !(me && me.ready) }).eq('room_id', activeRoom.id).eq('user_id', user.id);
    await refreshPrivateRoom();
  });
  document.getElementById('btn-priv-leave').addEventListener('click', async () => {
    if (!activeRoom || !user) return;
    await sb.from('room_members').delete().eq('room_id', activeRoom.id).eq('user_id', user.id);
    await sb.from('profiles').update({ status: 'online' }).eq('id', user.id);
    activeRoom = null;
    document.getElementById('priv-room-lobby').classList.add('hidden');
  });
  document.getElementById('btn-priv-start').addEventListener('click', async () => {
    if (!activeRoom || activeRoom.host_id !== user.id) return;
    await sb.from('private_rooms').update({ status: 'playing' }).eq('id', activeRoom.id);
    launchPrivateArenaMatch();
  });

  window.addEventListener('beforeunload', () => {
    if (sb && user) {
      sb.from('profiles').update({ status: 'offline', last_seen: new Date().toISOString() }).eq('id', user.id);
    }
  });

  return { init, switchTab, handleStartupAuth };
})();
