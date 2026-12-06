window.RobotSquad = window.RobotSquad || {};

window.RobotSquad.UI = (() => {
  const { Audio, ROBOT_CLASSES, LEVELS, SaveManager, Engine } = window.RobotSquad;

  const screens = {
    title: document.getElementById('screen-title'),
    levels: document.getElementById('screen-levels'),
    hangar: document.getElementById('screen-hangar'),
    howto: document.getElementById('screen-howto'),
    pause: document.getElementById('screen-pause'),
    result: document.getElementById('screen-result')
  };

  const hud = document.getElementById('hud');
  const touchEl = document.getElementById('touch-controls');
  let touchEnabled = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  let hangarReturnTarget = 'title';

  function hideAllScreens() {
    Object.values(screens).forEach((s) => s.classList.add('hidden'));
  }

  function showScreen(name) {
    hideAllScreens();
    hud.classList.add('hidden');
    touchEl.classList.add('hidden');
    if (screens[name]) screens[name].classList.remove('hidden');
    if (name === 'title') renderTitleStats();
    if (name === 'levels') renderLevels();
    if (name === 'hangar') renderHangar();
  }

  function renderTitleStats() {
    const save = SaveManager.get();
    const totalStars = Object.values(save.stars).reduce((a, b) => a + b, 0);
    document.getElementById('title-stats').innerHTML = `
      <span class="stat-pill">Sector ${save.unlockedLevel} / 10</span>
      <span class="stat-pill">★ ${totalStars} / 30</span>
      <span class="stat-pill">${save.coins} Coins</span>
      <span class="stat-pill">${save.materials} Materials</span>
    `;
  }

  function renderLevels() {
    const save = SaveManager.get();
    const grid = document.getElementById('levels-grid');
    grid.innerHTML = '';

    LEVELS.forEach((lvl) => {
      const unlocked = lvl.id <= save.unlockedLevel;
      const stars = save.stars[lvl.id] || 0;
      const starStr = '★'.repeat(stars) + '☆'.repeat(3 - stars);

      const card = document.createElement('div');
      card.className = `level-card ${unlocked ? '' : 'locked'}`;
      card.innerHTML = `
        <div>
          <div class="level-num">SECTOR ${lvl.id}</div>
          <div class="level-name">${lvl.name}</div>
          <div class="level-desc">${lvl.desc}</div>
        </div>
        <div class="level-footer">
          <span class="stars">${unlocked ? starStr : 'LOCKED'}</span>
          <button class="btn btn-primary" ${unlocked ? '' : 'disabled'}>${unlocked ? 'DEPLOY' : 'LOCKED'}</button>
        </div>
      `;
      if (unlocked) {
        card.querySelector('button').addEventListener('click', () => {
          Audio.click();
          launchLevel(lvl.id);
        });
      }
      grid.appendChild(card);
    });

    // Endless Survival Mode Card (unlocked after Level 10)
    const endlessUnlocked = !!save.endlessUnlocked;
    const eCard = document.createElement('div');
    eCard.className = `level-card ${endlessUnlocked ? '' : 'locked'}`;
    eCard.innerHTML = `
      <div>
        <div class="level-num">BONUS MODE</div>
        <div class="level-name">Endless Survival</div>
        <div class="level-desc">Unlocked after defeating OMEGA PRIME. Survive infinite escalating waves!</div>
      </div>
      <div class="level-footer">
        <span class="stars">${endlessUnlocked ? 'UNLOCKED' : 'LOCKED'}</span>
        <button class="btn btn-primary" ${endlessUnlocked ? '' : 'disabled'}>${endlessUnlocked ? 'PLAY' : 'LOCKED'}</button>
      </div>
    `;
    if (endlessUnlocked) {
      eCard.querySelector('button').addEventListener('click', () => {
        Audio.click();
        hideAllScreens();
        hud.classList.remove('hidden');
        if (touchEnabled) touchEl.classList.remove('hidden');
        Engine.startEndlessMode(onLevelEnd);
      });
    }
    grid.appendChild(eCard);
  }

  function renderHangar() {
    const save = SaveManager.get();
    document.getElementById('hangar-coins').textContent = save.coins;
    document.getElementById('hangar-mats').textContent = save.materials;
    const grid = document.getElementById('hangar-grid');
    grid.innerHTML = '';

    Object.values(ROBOT_CLASSES).forEach((bot) => {
      const unlocked = save.unlockedBots.includes(bot.id);
      const deployed = save.deployedBots.includes(bot.id);
      const upg = save.upgrades[bot.id] || { dmg: 0, hp: 0, spd: 0 };
      const stats = SaveManager.getBotStats(bot.id);
      const upgCostCoins = 45 + (upg.dmg + upg.hp) * 25;
      const upgCostMats = 1 + Math.floor((upg.dmg + upg.hp) / 2);

      const card = document.createElement('div');
      card.className = `bot-card ${deployed ? 'deployed' : ''}`;
      card.innerHTML = `
        <div class="bot-head">
          <span class="bot-title" style="color:${bot.color}">${bot.name}</span>
          <span class="bot-tag">${deployed ? 'DEPLOYED' : unlocked ? 'READY' : 'LOCKED'}</span>
        </div>
        <div style="font-size:12px;color:#8ba0c2">${bot.role} — ${bot.specialDesc}</div>
        <div class="bot-stats">
          <span>HP: <strong>${stats.maxHp}</strong> (Lv.${upg.hp + 1})</span>
          <span>DMG: <strong>${stats.damage}</strong> (Lv.${upg.dmg + 1})</span>
          <span>SPD: <strong>${stats.speed}</strong></span>
          <span>SPEC: <strong>${bot.specialName}</strong></span>
        </div>
        <div class="bot-actions"></div>
      `;

      const actions = card.querySelector('.bot-actions');
      if (!unlocked) {
        const buyBtn = document.createElement('button');
        buyBtn.className = 'btn btn-primary';
        buyBtn.textContent = `RECRUIT (${bot.unlockCostCoins}c, ${bot.unlockCostMats}m)`;
        buyBtn.disabled = save.coins < bot.unlockCostCoins || save.materials < bot.unlockCostMats;
        buyBtn.addEventListener('click', () => {
          if (save.coins >= bot.unlockCostCoins && save.materials >= bot.unlockCostMats) {
            Audio.pickup();
            save.coins -= bot.unlockCostCoins;
            save.materials -= bot.unlockCostMats;
            save.unlockedBots.push(bot.id);
            if (save.deployedBots.length < 4) save.deployedBots.push(bot.id);
            SaveManager.save();
            renderHangar();
          }
        });
        actions.appendChild(buyBtn);
      } else {
        const depBtn = document.createElement('button');
        depBtn.className = deployed ? 'btn btn-ghost' : 'btn btn-secondary';
        depBtn.textContent = deployed ? 'BENCH' : 'DEPLOY';
        depBtn.disabled = (deployed && save.deployedBots.length <= 1) || (!deployed && save.deployedBots.length >= 4);
        depBtn.addEventListener('click', () => {
          Audio.click();
          if (deployed) {
            save.deployedBots = save.deployedBots.filter((id) => id !== bot.id);
          } else if (save.deployedBots.length < 4) {
            save.deployedBots.push(bot.id);
          }
          SaveManager.save();
          renderHangar();
        });
        actions.appendChild(depBtn);

        const upgBtn = document.createElement('button');
        upgBtn.className = 'btn btn-primary';
        upgBtn.textContent = `UPGRADE (${upgCostCoins}c, ${upgCostMats}m)`;
        upgBtn.disabled = save.coins < upgCostCoins || save.materials < upgCostMats;
        upgBtn.addEventListener('click', () => {
          if (save.coins >= upgCostCoins && save.materials >= upgCostMats) {
            Audio.shield();
            save.coins -= upgCostCoins;
            save.materials -= upgCostMats;
            upg.dmg += 1;
            upg.hp += 1;
            upg.spd += 1;
            save.upgrades[bot.id] = upg;
            SaveManager.save();
            renderHangar();
          }
        });
        actions.appendChild(upgBtn);
      }

      grid.appendChild(card);
    });

    // Endless Survival Mode Card (unlocked after Level 10)
    const endlessUnlocked = !!save.endlessUnlocked;
    const eCard = document.createElement('div');
    eCard.className = `level-card ${endlessUnlocked ? '' : 'locked'}`;
    eCard.innerHTML = `
      <div>
        <div class="level-num">BONUS MODE</div>
        <div class="level-name">Endless Survival</div>
        <div class="level-desc">Unlocked after defeating OMEGA PRIME. Survive infinite escalating waves!</div>
      </div>
      <div class="level-footer">
        <span class="stars">${endlessUnlocked ? 'UNLOCKED' : 'LOCKED'}</span>
        <button class="btn btn-primary" ${endlessUnlocked ? '' : 'disabled'}>${endlessUnlocked ? 'PLAY' : 'LOCKED'}</button>
      </div>
    `;
    if (endlessUnlocked) {
      eCard.querySelector('button').addEventListener('click', () => {
        Audio.click();
        hideAllScreens();
        hud.classList.remove('hidden');
        if (touchEnabled) touchEl.classList.remove('hidden');
        Engine.startEndlessMode(onLevelEnd);
      });
    }
    grid.appendChild(eCard);
  }

  function launchLevel(levelId) {
    hideAllScreens();
    hud.classList.remove('hidden');
    if (touchEnabled) touchEl.classList.remove('hidden');
    Engine.startLevel(levelId, onLevelEnd);
  }

  function onLevelEnd(res) {
    hud.classList.add('hidden');
    touchEl.classList.add('hidden');
    screens.result.classList.remove('hidden');

    const titleEl = document.getElementById('result-title');
    const tagEl = document.getElementById('result-tag');
    const starsEl = document.getElementById('result-stars');
    const nextBtn = document.getElementById('btn-next-level');

    const save = SaveManager.get();
    if (res.victory) {
      if (res.level.id === 10) {
        tagEl.textContent = 'CAMPAIGN COMPLETE // ALL 10 SECTORS CLEARED';
        titleEl.textContent = 'MISSION COMPLETE';
        titleEl.className = 'neon-cyan';
      } else {
        tagEl.textContent = `SECTOR ${res.level.id} CLEARED`;
        titleEl.textContent = 'VICTORY';
        titleEl.className = 'neon-cyan';
      }
      starsEl.textContent = '★'.repeat(res.stars) + '☆'.repeat(3 - res.stars);
      nextBtn.classList.toggle('hidden', res.level.id >= LEVELS.length);
    } else {
      tagEl.textContent = `SECTOR ${res.level.id} FAILED`;
      titleEl.textContent = 'DEFEAT';
      titleEl.className = 'neon-red';
      starsEl.textContent = '☆☆☆';
      nextBtn.classList.add('hidden');
    }

    const mins = String(Math.floor(res.time / 60)).padStart(2, '0');
    const secs = String(Math.floor(res.time % 60)).padStart(2, '0');
    const extraCampaign = (res.victory && res.level.id === 10) ? `
      <div>Levels Completed: <strong>10 / 10</strong></div>
      <div>Final Score: <strong style="color:#00f0ff">${res.score}</strong></div>
      <div style="grid-column:1/-1">Total Campaign Kills: <strong>${save.totalKills || res.kills}</strong> | Endless Mode Unlocked!</div>
      <div style="grid-column:1/-1">Squad: <strong>${(res.squadNames || []).join(', ')}</strong></div>
    ` : '';
    document.getElementById('result-stats').innerHTML = `
      <div>Enemies Defeated: <strong>${res.kills}</strong></div>
      <div>Time: <strong>${mins}:${secs}</strong></div>
      <div>Coins Earned: <strong style="color:#ffd166">+${res.coins}</strong></div>
      <div>Materials: <strong style="color:#b565ff">+${res.mats}</strong></div>
      ${extraCampaign}
    `;
  }

  function togglePause() {
    const st = Engine.getState();
    if (st === 'playing') {
      Engine.pause();
      screens.pause.classList.remove('hidden');
    } else if (st === 'paused') {
      screens.pause.classList.add('hidden');
      Engine.resume();
    }
  }

  // Wire menu & HUD buttons
  document.getElementById('btn-play').addEventListener('click', () => {
    Audio.click();
    launchLevel(SaveManager.get().unlockedLevel);
  });
  document.getElementById('btn-level-select').addEventListener('click', () => {
    Audio.click();
    showScreen('levels');
  });
  document.getElementById('btn-hangar').addEventListener('click', () => {
    Audio.click();
    hangarReturnTarget = 'title';
    showScreen('hangar');
  });
  document.getElementById('btn-how-to').addEventListener('click', () => {
    Audio.click();
    showScreen('howto');
  });
  document.getElementById('btn-levels-back').addEventListener('click', () => {
    Audio.click();
    showScreen('title');
  });
  document.getElementById('btn-hangar-back').addEventListener('click', () => {
    Audio.click();
    if (hangarReturnTarget === 'pause') {
      hideAllScreens();
      hud.classList.remove('hidden');
      screens.pause.classList.remove('hidden');
    } else {
      showScreen('title');
    }
  });
  document.getElementById('btn-howto-back').addEventListener('click', () => {
    Audio.click();
    showScreen('title');
  });
  document.getElementById('btn-reset-save').addEventListener('click', () => {
    SaveManager.reset();
    renderTitleStats();
    document.getElementById('save-status').textContent = 'Save data reset!';
  });

  // HUD & Pause buttons
  document.getElementById('btn-pause').addEventListener('click', () => {
    Audio.click();
    togglePause();
  });
  document.getElementById('btn-resume').addEventListener('click', () => {
    Audio.click();
    togglePause();
  });
  document.getElementById('btn-restart').addEventListener('click', () => {
    Audio.click();
    launchLevel(Engine.getCurrentLevelId());
  });
  document.getElementById('btn-pause-hangar').addEventListener('click', () => {
    Audio.click();
    hangarReturnTarget = 'pause';
    showScreen('hangar');
  });
  document.getElementById('btn-quit').addEventListener('click', () => {
    Audio.click();
    Engine.stop();
    showScreen('title');
  });

  document.getElementById('btn-rally').addEventListener('click', () => Engine.rallySquad());
  document.getElementById('btn-mute').addEventListener('click', (e) => {
    const m = Audio.toggleMute();
    e.target.textContent = m ? 'MUTED' : 'SFX';
  });
  document.getElementById('btn-touch-toggle').addEventListener('click', (e) => {
    touchEnabled = !touchEnabled;
    touchEl.classList.toggle('hidden', !touchEnabled);
    e.target.classList.toggle('active', touchEnabled);
  });

  document.getElementById('btn-fire-hud').addEventListener('mousedown', () => Engine.setTouchFire(true));
  document.getElementById('btn-fire-hud').addEventListener('mouseup', () => Engine.setTouchFire(false));
  document.getElementById('btn-special-hud').addEventListener('click', () => Engine.triggerActiveSpecial());

  // Result buttons
  document.getElementById('btn-next-level').addEventListener('click', () => {
    Audio.click();
    launchLevel(Math.min(LEVELS.length, Engine.getCurrentLevelId() + 1));
  });
  document.getElementById('btn-result-retry').addEventListener('click', () => {
    Audio.click();
    launchLevel(Engine.getCurrentLevelId());
  });
  document.getElementById('btn-result-hangar').addEventListener('click', () => {
    Audio.click();
    hangarReturnTarget = 'title';
    showScreen('hangar');
  });
  document.getElementById('btn-result-menu').addEventListener('click', () => {
    Audio.click();
    Engine.stop();
    showScreen('title');
  });

  // Virtual Joystick for Mobile
  const joyZone = document.getElementById('touch-joystick-zone');
  const joyKnob = document.getElementById('joystick-knob');
  let joyOrigin = null;

  function handleJoyMove(clientX, clientY) {
    if (!joyOrigin) return;
    const maxR = 42;
    let dx = clientX - joyOrigin.x;
    let dy = clientY - joyOrigin.y;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    joyKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    Engine.setTouchMove(true, dx / maxR, dy / maxR);
  }

  joyZone.addEventListener('touchstart', (e) => {
    e.preventDefault();
    const t = e.changedTouches[0];
    const rect = joyZone.getBoundingClientRect();
    joyOrigin = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    handleJoyMove(t.clientX, t.clientY);
  });
  joyZone.addEventListener('touchmove', (e) => {
    e.preventDefault();
    handleJoyMove(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
  });
  joyZone.addEventListener('touchend', () => {
    joyOrigin = null;
    joyKnob.style.transform = 'translate(-50%, -50%)';
    Engine.setTouchMove(false, 0, 0);
  });

  document.getElementById('touch-btn-fire').addEventListener('touchstart', (e) => {
    e.preventDefault();
    Engine.setTouchFire(true);
  });
  document.getElementById('touch-btn-fire').addEventListener('touchend', () => Engine.setTouchFire(false));
  document.getElementById('touch-btn-special').addEventListener('touchstart', (e) => {
    e.preventDefault();
    Engine.triggerActiveSpecial();
  });
  document.getElementById('touch-btn-switch').addEventListener('touchstart', (e) => {
    e.preventDefault();
    Engine.cycleUnit();
  });

  // Init title screen
  renderTitleStats();

  return {
    showScreen,
    togglePause
  };
})();
