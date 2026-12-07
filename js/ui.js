window.RobotSquad = window.RobotSquad || {};

window.RobotSquad.UI = (() => {
  const { Audio, ROBOT_CLASSES, LEVELS, CUSTOMIZATION, SaveManager, Entities, Engine, Multiplayer, Social } = window.RobotSquad;

  const screens = {
    title: document.getElementById('screen-title'),
    levels: document.getElementById('screen-levels'),
    hangar: document.getElementById('screen-hangar'),
    garage: document.getElementById('screen-garage'),
    multiplayer: document.getElementById('screen-multiplayer'),
    social: document.getElementById('screen-social'),
    howto: document.getElementById('screen-howto'),
    settings: document.getElementById('screen-settings'),
    pause: document.getElementById('screen-pause'),
    result: document.getElementById('screen-result')
  };
  let settingsReturnTarget = 'title';

  let garageBotId = 'commander';
  let garageTab = 'skins';
  let garageAnimMode = 'walk';
  let garageRaf = null;
  let resultRaf = null;

  const hud = document.getElementById('hud');
  const touchEl = document.getElementById('touch-controls');
  let touchEnabled = ('ontouchstart' in window) || navigator.maxTouchPoints > 0 || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || window.innerWidth <= 900;
  window.addEventListener('touchstart', () => {
    touchEnabled = true;
    if (Engine.getState() === 'playing' || Multiplayer.isInMatch()) {
      touchEl.classList.remove('hidden');
    }
  }, { passive: true });
  let hangarReturnTarget = 'title';

  function hideAllScreens() {
    Object.values(screens).forEach((s) => s.classList.add('hidden'));
  }

  function showScreen(name) {
    hideAllScreens();
    hud.classList.add('hidden');
    touchEl.classList.add('hidden');
    if (garageRaf) { cancelAnimationFrame(garageRaf); garageRaf = null; }
    if (resultRaf) { cancelAnimationFrame(resultRaf); resultRaf = null; }
    if (screens[name]) screens[name].classList.remove('hidden');
    if (name === 'title') renderTitleStats();
    if (name === 'levels') renderLevels();
    if (name === 'hangar') renderHangar();
    if (name === 'garage') renderGarage();
  }

  function renderTitleStats() {
    const save = SaveManager.get();
    const prog = window.RobotSquad.CampaignProgress
      ? window.RobotSquad.CampaignProgress.summarize(save, LEVELS.length)
      : null;
    const totalStars = prog ? prog.totalStars : Object.values(save.stars).reduce((a, b) => a + b, 0);
    const ngTag = save.newGamePlusUnlocked ? `<button class="icon-btn ${save.newGamePlusActive ? 'active' : ''}" id="btn-ng-toggle">NG+ ${save.newGamePlusActive ? 'ON' : 'OFF'}</button>` : '';
    document.getElementById('title-stats').innerHTML = `
      <span class="stat-pill">Sector ${save.unlockedLevel} / ${LEVELS.length}${prog ? ` (${prog.pct}%)` : ''}</span>
      <span class="stat-pill">★ ${totalStars} / ${LEVELS.length * 3}</span>
      <span class="stat-pill">${save.coins} Coins</span>
      <span class="stat-pill">${save.materials} Materials</span>
      <span class="stat-pill">Endless Best: ${save.endlessBestScore || 0} (W${save.endlessBestWave || 0})</span>
      ${ngTag}
    `;
    const ngBtn = document.getElementById('btn-ng-toggle');
    if (ngBtn) {
      ngBtn.addEventListener('click', () => {
        Audio.click();
        save.newGamePlusActive = !save.newGamePlusActive;
        SaveManager.save();
        renderTitleStats();
      });
    }
  }

  let levelPageFilter = 'all';

  function renderLevels() {
    const save = SaveManager.get();
    const grid = document.getElementById('levels-grid');
    grid.innerHTML = '';

    // Chapter filter bar for 50-level Campaign Map
    const filterBar = document.createElement('div');
    filterBar.style.cssText = 'grid-column:1/-1;display:flex;flex-wrap:wrap;gap:6px;margin-bottom:4px;';
    [
      { id: 'all', label: 'ALL (1–50)' },
      { id: '1-4', label: 'CORE MISSION (1–4)' },
      { id: '1-10', label: 'CH 1–2 (1–10)' },
      { id: '11-20', label: 'CH 3–4 (11–20)' },
      { id: '21-30', label: 'CH 5–6 (21–30)' },
      { id: '31-40', label: 'CH 7–8 (31–40)' },
      { id: '41-50', label: 'CH 9–10 (41–50)' }
    ].forEach((f) => {
      const b = document.createElement('button');
      b.className = `icon-btn ${levelPageFilter === f.id ? 'active' : ''}`;
      b.textContent = f.label;
      b.addEventListener('click', () => {
        Audio.click();
        levelPageFilter = f.id;
        renderLevels();
      });
      filterBar.appendChild(b);
    });
    grid.appendChild(filterBar);

    LEVELS.forEach((lvl) => {
      if (levelPageFilter !== 'all') {
        const [lo, hi] = levelPageFilter.split('-').map(Number);
        if (lvl.id < lo || lvl.id > hi) return;
      }
      const unlocked = lvl.id <= save.unlockedLevel;
      const stars = save.stars[lvl.id] || 0;
      const completed = stars > 0;
      const starStr = '★'.repeat(stars) + '☆'.repeat(3 - stars);

      const card = document.createElement('div');
      card.className = `level-card ${unlocked ? '' : 'locked'}`;
      card.innerHTML = `
        <div>
          <div class="level-num">SECTOR ${lvl.id} ${completed ? '• CLEARED' : ''} ${lvl.type === 'boss' ? '• BOSS' : ''}</div>
          <div class="level-name">${lvl.name}</div>
          <div class="level-desc">${lvl.desc}</div>
        </div>
        <div class="level-footer">
          <span class="stars">${unlocked ? starStr : 'LOCKED'}</span>
          <button class="btn btn-primary" ${unlocked ? '' : 'disabled'}>${completed ? 'REPLAY' : unlocked ? 'DEPLOY' : 'LOCKED'}</button>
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

    // Endless Survival Mode Card (separate playable mode)
    const eCard = document.createElement('div');
    eCard.className = 'level-card';
    eCard.innerHTML = `
      <div>
        <div class="level-num">ENDLESS SURVIVAL MODE</div>
        <div class="level-name">Endless Survival</div>
        <div class="level-desc">Survive infinite escalating waves! Best: ${save.endlessBestScore || 0} pts (Wave ${save.endlessBestWave || 0})</div>
      </div>
      <div class="level-footer">
        <span class="stars">UNLIMITED</span>
        <button class="btn btn-primary">PLAY</button>
      </div>
    `;
    eCard.querySelector('button').addEventListener('click', () => {
      Audio.click();
      hideAllScreens();
      hud.classList.remove('hidden');
      if (touchEnabled) touchEl.classList.remove('hidden');
      Engine.startEndlessMode(onLevelEnd);
    });
    grid.appendChild(eCard);

    // Boss Rush Mode Card
    const bCard = document.createElement('div');
    bCard.className = 'level-card';
    bCard.innerHTML = `
      <div>
        <div class="level-num">BOSS RUSH MODE</div>
        <div class="level-name">Boss Rush (9 Bosses)</div>
        <div class="level-desc">Fight all 9 campaign bosses consecutively across 3 difficulty tiers!</div>
      </div>
      <div class="level-footer">
        <span class="stars">9 BOSSES</span>
        <button class="btn btn-primary">SELECT</button>
      </div>
    `;
    bCard.querySelector('button').addEventListener('click', () => {
      Audio.click();
      openBossRushModal();
    });
    grid.appendChild(bCard);
  }

  function openBossRushModal() {
    const save = SaveManager.get();
    const lb = save.bossRushLeaderboard || [];
    const lbHtml = lb.length
      ? lb.map((r, i) => `<div style="display:flex;justify-content:space-between;font-size:12px;padding:3px 0;border-bottom:1px solid rgba(255,255,255,0.08)"><span>#${i + 1} ${r.difficulty}</span><span>${Math.floor(r.time)}s | ${r.score} pts</span></div>`).join('')
      : '<div style="font-size:12px;color:#8ba0c2">No Boss Rush completions yet.</div>';

    const modal = document.createElement('div');
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(4,8,18,0.88);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;z-index:85;padding:16px;';
    modal.innerHTML = `
      <div style="background:#0b1328;border:1px solid #ff2a55;border-radius:14px;padding:24px;max-width:440px;width:100%;text-align:center;color:#e8f1ff;box-shadow:0 0 40px rgba(255,42,85,0.28);">
        <div style="font-size:11px;font-weight:800;letter-spacing:2px;color:#ff2a55;margin-bottom:6px;">9 CONSECUTIVE BOSSES</div>
        <h2 style="margin-bottom:10px;">BOSS RUSH MODE</h2>
        <p style="font-size:12px;color:#8ba0c2;margin-bottom:14px;">Defeat all 9 bosses to unlock the exclusive <strong style="color:#ffd166;">Omega Commander</strong> skin!</p>
        <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:16px;">
          <button class="btn btn-primary" data-diff="normal">NORMAL (Standard Strength)</button>
          <button class="btn btn-secondary" data-diff="hard">HARD (+35% Boss HP, +25% DMG)</button>
          <button class="btn btn-secondary" style="border-color:#ff2a55;color:#ff8fa3" data-diff="nightmare">NIGHTMARE (+65% HP, +50% DMG, Low Heal)</button>
        </div>
        <div style="text-align:left;background:rgba(255,255,255,0.04);padding:10px;border-radius:8px;margin-bottom:14px;">
          <div style="font-size:11px;font-weight:800;color:#00f0ff;margin-bottom:6px;">LOCAL LEADERBOARD</div>
          ${lbHtml}
        </div>
        <button class="btn btn-ghost" id="rush-cancel" style="width:100%">BACK</button>
      </div>
    `;
    modal.querySelectorAll('[data-diff]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const diff = btn.getAttribute('data-diff');
        modal.remove();
        Audio.click();
        hideAllScreens();
        hud.classList.remove('hidden');
        if (touchEnabled) touchEl.classList.remove('hidden');
        Engine.startBossRushMode(diff, onLevelEnd);
      });
    });
    modal.querySelector('#rush-cancel').addEventListener('click', () => modal.remove());
    document.body.appendChild(modal);
  }

  function renderGarage() {
    const save = SaveManager.get();
    document.getElementById('garage-coins').textContent = save.coins;

    // Bot selector tabs (unlocked bots only)
    const botTabs = document.getElementById('garage-bot-tabs');
    botTabs.innerHTML = '';
    save.unlockedBots.forEach((id) => {
      const b = ROBOT_CLASSES[id];
      if (!b) return;
      const btn = document.createElement('button');
      btn.className = `icon-btn ${id === garageBotId ? 'active' : ''}`;
      btn.textContent = b.short;
      btn.addEventListener('click', () => {
        Audio.click();
        garageBotId = id;
        renderGarage();
      });
      botTabs.appendChild(btn);
    });

    const bot = ROBOT_CLASSES[garageBotId] || ROBOT_CLASSES.commander;
    const stats = SaveManager.getBotStats(bot.id);
    const upg = save.upgrades[bot.id] || { dmg: 0, hp: 0, spd: 0, eng: 0 };

    document.getElementById('garage-bot-title').textContent = `${bot.name.toUpperCase()} ${save.favouriteBot === bot.id ? '★ FAV' : ''}`;
    const favBtn = document.getElementById('btn-set-fav');
    favBtn.textContent = save.favouriteBot === bot.id ? '★ FAVOURITE LEADER' : 'SET AS FAVOURITE';

    document.getElementById('garage-stats-box').innerHTML = `
      <div>ATK DMG: <strong>${stats.damage}</strong></div>
      <div>CRIT: <strong>${Math.round(stats.critChance * 100)}%</strong></div>
      <div>MAX HP: <strong>${stats.maxHp}</strong></div>
      <div>DMG RED: <strong>${Math.round(stats.dmgReduction * 100)}%</strong></div>
      <div>SPEED: <strong>${stats.speed}</strong></div>
      <div>MAX ENG: <strong>${stats.maxEnergy}</strong></div>
    `;

    // 4-Category Upgrades
    const upgWrap = document.getElementById('garage-upgrades');
    upgWrap.innerHTML = '';
    [
      { key: 'dmg', label: 'ATTACK', desc: '+14% DMG, +7% Fire Rate, +5% Crit' },
      { key: 'hp', label: 'DEFENCE', desc: '+14% Max HP, +5% Armor, +0.5s Shield' },
      { key: 'spd', label: 'SPEED', desc: '+8% Move Speed, -8% Dash Cooldown' },
      { key: 'eng', label: 'ENERGY', desc: '+12% Max Energy, -8% Spec CD, +Regen' }
    ].forEach((cat) => {
      const lv = upg[cat.key] || 0;
      const cost = 45 + lv * 35;
      const card = document.createElement('div');
      card.className = 'upg-card';
      card.innerHTML = `
        <div style="display:flex;justify-content:space-between;font-weight:800;">
          <span class="neon-cyan">${cat.label}</span>
          <span>Lv.${lv + 1}</span>
        </div>
        <div style="color:#8ba0c2;font-size:11px;">${cat.desc}</div>
        <button class="btn btn-primary" style="padding:6px;font-size:11px;" ${save.coins < cost ? 'disabled' : ''}>UPGRADE (${cost}c)</button>
      `;
      card.querySelector('button').addEventListener('click', () => {
        if (save.coins >= cost) {
          Audio.shield();
          save.coins -= cost;
          upg[cat.key] = lv + 1;
          save.upgrades[bot.id] = upg;
          SaveManager.save();
          renderGarage();
        }
      });
      upgWrap.appendChild(card);
    });

    // Daily Reward button state
    const today = new Date().toISOString().slice(0, 10);
    const dailyBtn = document.getElementById('btn-daily-reward');
    if (save.lastDailyClaim === today) {
      dailyBtn.textContent = 'DAILY CLAIMED';
      dailyBtn.disabled = true;
    } else {
      dailyBtn.textContent = 'CLAIM DAILY (+120c)';
      dailyBtn.disabled = false;
    }

    // Customization grid
    const grid = document.getElementById('garage-custom-grid');
    grid.innerHTML = '';
    if (garageTab === 'achievements') {
      const achList = save.achievements || [];
      const claimed = save.claimedAchievements || [];
      if (!achList.length) {
        grid.innerHTML = '<div style="grid-column:1/-1;color:#8ba0c2;font-size:12px;">Play Campaign, Endless Survival, or Boss Rush to unlock achievements!</div>';
      } else {
        achList.forEach((a) => {
          const isClaimed = claimed.includes(a);
          const item = document.createElement('div');
          item.className = `custom-item ${isClaimed ? 'equipped' : ''}`;
          item.innerHTML = `
            <div><strong>${a}</strong><div style="font-size:11px;color:#8ba0c2">Bonus: +50 Coins</div></div>
            <button class="btn btn-primary" style="padding:5px;font-size:11px;" ${isClaimed ? 'disabled' : ''}>${isClaimed ? 'CLAIMED' : 'CLAIM +50c'}</button>
          `;
          if (!isClaimed) {
            item.querySelector('button').addEventListener('click', () => {
              Audio.pickup();
              save.coins += 50;
              claimed.push(a);
              save.claimedAchievements = claimed;
              SaveManager.save();
              renderGarage();
            });
          }
          grid.appendChild(item);
        });
      }
    } else {
      const cfgMap = {
        skins: { list: CUSTOMIZATION.skins, unlKey: 'unlockedSkins', actKey: 'activeSkin' },
        weapons: { list: CUSTOMIZATION.weapons, unlKey: 'unlockedWeapons', actKey: 'activeWeapon' },
        neonColors: { list: CUSTOMIZATION.neonColors, unlKey: 'unlockedColors', actKey: 'activeColor' },
        victoryAnims: { list: CUSTOMIZATION.victoryAnims, unlKey: 'unlockedVictoryAnims', actKey: 'activeVictoryAnim' },
        abilities: { list: CUSTOMIZATION.abilities, unlKey: 'unlockedAbilities', actKey: 'activeAbility' }
      }[garageTab];

      const unlockedList = save[cfgMap.unlKey] || [];
      cfgMap.list.forEach((entry) => {
        const isUnlocked = unlockedList.includes(entry.id);
        const isEquipped = save[cfgMap.actKey] === entry.id;
        const item = document.createElement('div');
        item.className = `custom-item ${isEquipped ? 'equipped' : ''}`;
        item.innerHTML = `
          <div>
            <strong>${entry.name}</strong>
            ${entry.rarity ? `<div style="font-size:10px;color:#ffd166">${entry.rarity}</div>` : ''}
            ${entry.desc ? `<div style="font-size:10px;color:#8ba0c2">${entry.desc}</div>` : ''}
          </div>
          <button class="btn ${isEquipped ? 'btn-ghost' : 'btn-primary'}" style="padding:5px;font-size:11px;" ${(!isUnlocked && save.coins < entry.cost) || isEquipped ? 'disabled' : ''}>
            ${isEquipped ? 'EQUIPPED' : isUnlocked ? 'EQUIP' : `BUY (${entry.cost}c)`}
          </button>
        `;
        item.querySelector('button').addEventListener('click', () => {
          if (isUnlocked) {
            Audio.click();
            save[cfgMap.actKey] = entry.id;
            SaveManager.save();
            renderGarage();
          } else if (save.coins >= entry.cost) {
            Audio.pickup();
            save.coins -= entry.cost;
            unlockedList.push(entry.id);
            save[cfgMap.unlKey] = unlockedList;
            save[cfgMap.actKey] = entry.id;
            SaveManager.save();
            renderGarage();
          }
        });
        grid.appendChild(item);
      });
    }

    // Start animated 2D robot preview
    const pCanvas = document.getElementById('garage-preview-canvas');
    const pCtx = pCanvas.getContext('2d');
    const neonObj = CUSTOMIZATION.neonColors.find((c) => c.id === save.activeColor);
    const previewUnit = {
      ...stats,
      x: 110,
      y: 110,
      vx: garageAnimMode === 'walk' ? 60 : garageAnimMode === 'run' ? 200 : 0,
      vy: 0,
      hp: garageAnimMode === 'defeat' ? 0 : stats.maxHp,
      dead: garageAnimMode === 'defeat',
      forcedAnim: garageAnimMode,
      attackAnimTimer: garageAnimMode === 'attack' ? 0.14 : 0,
      radius: bot.radius * 1.45,
      skin: save.activeSkin,
      neonColorHex: neonObj ? neonObj.hex : null,
      shieldTimer: 0,
      hitFlash: garageAnimMode === 'damage' ? 0.1 : 0,
      isEnemy: false
    };
    document.querySelectorAll('#garage-anim-bar [data-anim]').forEach((abtn) => {
      abtn.classList.toggle('active', abtn.getAttribute('data-anim') === garageAnimMode);
      abtn.onclick = () => {
        Audio.click();
        garageAnimMode = abtn.getAttribute('data-anim');
        renderGarage();
      };
    });
    const drawLoop = () => {
      if (screens.garage.classList.contains('hidden')) return;
      pCtx.clearRect(0, 0, 220, 220);
      previewUnit.angle = garageAnimMode === 'defeat' ? 0.4 : performance.now() * 0.0014;
      if (garageAnimMode === 'attack') {
        previewUnit.attackAnimTimer = ((performance.now() * 0.002) % 0.18);
      }
      Entities.drawRobotSprite(pCtx, previewUnit, true);
      garageRaf = requestAnimationFrame(drawLoop);
    };
    if (garageRaf) cancelAnimationFrame(garageRaf);
    drawLoop();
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
        <div class="bot-head" style="display:flex;align-items:center;gap:10px;">
          <canvas class="hangar-bot-canvas" width="64" height="64" style="flex-shrink:0;background:rgba(4,10,24,0.75);border:1px solid rgba(255,255,255,0.12);border-radius:10px;"></canvas>
          <div style="flex:1;min-width:0;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
              <span class="bot-title" style="color:${bot.color}">${bot.name}</span>
              <span class="bot-tag">${deployed ? 'DEPLOYED' : unlocked ? 'READY' : 'LOCKED'}</span>
            </div>
            <div style="font-size:12px;color:#8ba0c2;margin-top:2px;">${bot.role} — ${bot.specialDesc}</div>
          </div>
        </div>
        <div class="bot-stats">
          <span>HP: <strong>${stats.maxHp}</strong> (Lv.${upg.hp + 1})</span>
          <span>DMG: <strong>${stats.damage}</strong> (Lv.${upg.dmg + 1})</span>
          <span>SPD: <strong>${stats.speed}</strong></span>
          <span>SPEC: <strong>${bot.specialName}</strong></span>
        </div>
        <div class="bot-actions"></div>
      `;

      const hCanvas = card.querySelector('.hangar-bot-canvas');
      if (hCanvas) {
        const hCtx = hCanvas.getContext('2d');
        const neonObj = CUSTOMIZATION.neonColors.find((c) => c.id === save.activeColor);
        Entities.drawRobotSprite(hCtx, {
          ...stats,
          x: 32,
          y: 32,
          vx: 0,
          vy: 0,
          angle: -0.35,
          hp: stats.maxHp,
          radius: bot.radius * 0.95,
          skin: save.activeSkin,
          neonColorHex: neonObj ? neonObj.hex : null,
          forcedAnim: deployed ? 'victory' : 'idle',
          isEnemy: false
        }, deployed);
      }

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

    // Endless Survival Mode Card (separate playable mode)
    const eCard = document.createElement('div');
    eCard.className = 'level-card';
    eCard.innerHTML = `
      <div>
        <div class="level-num">ENDLESS SURVIVAL MODE</div>
        <div class="level-name">Endless Survival</div>
        <div class="level-desc">Survive infinite escalating waves! Best: ${save.endlessBestScore || 0} pts (Wave ${save.endlessBestWave || 0})</div>
      </div>
      <div class="level-footer">
        <span class="stars">UNLIMITED</span>
        <button class="btn btn-primary">PLAY</button>
      </div>
    `;
    eCard.querySelector('button').addEventListener('click', () => {
      Audio.click();
      hideAllScreens();
      hud.classList.remove('hidden');
      if (touchEnabled) touchEl.classList.remove('hidden');
      Engine.startEndlessMode(onLevelEnd);
    });
    grid.appendChild(eCard);

    // Boss Rush Mode Card
    const bCard = document.createElement('div');
    bCard.className = 'level-card';
    bCard.innerHTML = `
      <div>
        <div class="level-num">BOSS RUSH MODE</div>
        <div class="level-name">Boss Rush (9 Bosses)</div>
        <div class="level-desc">Fight all 9 campaign bosses consecutively across 3 difficulty tiers!</div>
      </div>
      <div class="level-footer">
        <span class="stars">9 BOSSES</span>
        <button class="btn btn-primary">SELECT</button>
      </div>
    `;
    bCard.querySelector('button').addEventListener('click', () => {
      Audio.click();
      openBossRushModal();
    });
    grid.appendChild(bCard);
  }

  function openBossRushModal() {
    const save = SaveManager.get();
    const lb = save.bossRushLeaderboard || [];
    const lbHtml = lb.length
      ? lb.map((r, i) => `<div style="display:flex;justify-content:space-between;font-size:12px;padding:3px 0;border-bottom:1px solid rgba(255,255,255,0.08)"><span>#${i + 1} ${r.difficulty}</span><span>${Math.floor(r.time)}s | ${r.score} pts</span></div>`).join('')
      : '<div style="font-size:12px;color:#8ba0c2">No Boss Rush completions yet.</div>';

    const modal = document.createElement('div');
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(4,8,18,0.88);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;z-index:85;padding:16px;';
    modal.innerHTML = `
      <div style="background:#0b1328;border:1px solid #ff2a55;border-radius:14px;padding:24px;max-width:440px;width:100%;text-align:center;color:#e8f1ff;box-shadow:0 0 40px rgba(255,42,85,0.28);">
        <div style="font-size:11px;font-weight:800;letter-spacing:2px;color:#ff2a55;margin-bottom:6px;">9 CONSECUTIVE BOSSES</div>
        <h2 style="margin-bottom:10px;">BOSS RUSH MODE</h2>
        <p style="font-size:12px;color:#8ba0c2;margin-bottom:14px;">Defeat all 9 bosses to unlock the exclusive <strong style="color:#ffd166;">Omega Commander</strong> skin!</p>
        <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:16px;">
          <button class="btn btn-primary" data-diff="normal">NORMAL (Standard Strength)</button>
          <button class="btn btn-secondary" data-diff="hard">HARD (+35% Boss HP, +25% DMG)</button>
          <button class="btn btn-secondary" style="border-color:#ff2a55;color:#ff8fa3" data-diff="nightmare">NIGHTMARE (+65% HP, +50% DMG, Low Heal)</button>
        </div>
        <div style="text-align:left;background:rgba(255,255,255,0.04);padding:10px;border-radius:8px;margin-bottom:14px;">
          <div style="font-size:11px;font-weight:800;color:#00f0ff;margin-bottom:6px;">LOCAL LEADERBOARD</div>
          ${lbHtml}
        </div>
        <button class="btn btn-ghost" id="rush-cancel" style="width:100%">BACK</button>
      </div>
    `;
    modal.querySelectorAll('[data-diff]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const diff = btn.getAttribute('data-diff');
        modal.remove();
        Audio.click();
        hideAllScreens();
        hud.classList.remove('hidden');
        if (touchEnabled) touchEl.classList.remove('hidden');
        Engine.startBossRushMode(diff, onLevelEnd);
      });
    });
    modal.querySelector('#rush-cancel').addEventListener('click', () => modal.remove());
    document.body.appendChild(modal);
  }

  function launchLevel(levelId) {
    hideAllScreens();
    hud.classList.remove('hidden');
    if (touchEnabled) touchEl.classList.remove('hidden');
    Audio.startMusic('combat');
    Audio.startAmbience();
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
    const isEndless = res.level && res.level.type === 'endless';
    const isBossRush = res.level && res.level.type === 'bossRush';
    if (isBossRush) {
      tagEl.textContent = res.victory ? 'ALL 9 BOSSES DEFEATED' : 'BOSS RUSH FAILED';
      titleEl.textContent = res.victory ? 'BOSS RUSH VICTORY' : 'DEFEAT';
      titleEl.className = res.victory ? 'neon-cyan' : 'neon-red';
      starsEl.textContent = `${res.bossesDefeated} / 9 BOSSES`;
      nextBtn.classList.add('hidden');
    } else if (isEndless) {
      tagEl.textContent = 'ENDLESS SURVIVAL ENDED';
      titleEl.textContent = 'GAME OVER';
      titleEl.className = 'neon-cyan';
      starsEl.textContent = `WAVE ${res.wavesSurvived}`;
      nextBtn.classList.add('hidden');
    } else if (res.victory) {
      if (res.level.id === 50) {
        tagEl.textContent = 'LEGENDARY CAMPAIGN COMPLETE // ALL 50 SECTORS CLEARED';
        titleEl.textContent = 'FINAL VICTORY';
        titleEl.className = 'neon-cyan';
      } else if (res.level.id === 10) {
        tagEl.textContent = 'SECTOR 10 CLEARED // ACT I COMPLETE';
        titleEl.textContent = 'VICTORY';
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

    // Render Victory / Defeat animated squad showcase
    const resCanvas = document.getElementById('result-squad-canvas');
    if (resCanvas) {
      const rCtx = resCanvas.getContext('2d');
      const deployed = (save.deployedBots && save.deployedBots.length) ? save.deployedBots.slice(0, 4) : ['commander', 'assault', 'shield'];
      const neonObj = CUSTOMIZATION.neonColors.find((c) => c.id === save.activeColor);
      if (resultRaf) cancelAnimationFrame(resultRaf);
      const drawResultSquad = () => {
        if (screens.result.classList.contains('hidden')) return;
        rCtx.clearRect(0, 0, resCanvas.width, resCanvas.height);
        const spacing = resCanvas.width / (deployed.length + 1);
        deployed.forEach((botId, i) => {
          const stats = SaveManager.getBotStats(botId);
          Entities.drawRobotSprite(rCtx, {
            ...stats,
            x: spacing * (i + 1),
            y: 44,
            vx: 0,
            vy: 0,
            angle: res.victory ? -Math.PI / 2 : 0.4,
            hp: res.victory ? stats.maxHp : 0,
            dead: !res.victory,
            forcedAnim: res.victory ? 'victory' : 'defeat',
            radius: stats.radius * 1.15,
            skin: save.activeSkin,
            neonColorHex: neonObj ? neonObj.hex : null,
            isEnemy: false
          }, res.victory);
        });
        resultRaf = requestAnimationFrame(drawResultSquad);
      };
      drawResultSquad();
    }

    const mins = String(Math.floor(res.time / 60)).padStart(2, '0');
    const secs = String(Math.floor(res.time % 60)).padStart(2, '0');
    const extraCampaign = isBossRush ? `
      <div>Bosses Defeated: <strong>${res.bossesDefeated} / 9</strong></div>
      <div>Difficulty: <strong style="color:#ff8fa3">${(res.bossRushDiff || 'normal').toUpperCase()}</strong></div>
      <div style="grid-column:1/-1">Total Damage Dealt: <strong style="color:#00f0ff">${res.totalDamageDealt}</strong></div>
      ${(res.unlockedRewards && res.unlockedRewards.length) ? `<div style="grid-column:1/-1;color:#ffd166">Unlocked: <strong>${res.unlockedRewards.join(', ')}</strong></div>` : ''}
    ` : isEndless ? `
      <div>Waves Survived: <strong>${res.wavesSurvived}</strong></div>
      <div>Final Score: <strong style="color:#00f0ff">${res.score}</strong></div>
      <div style="grid-column:1/-1">Personal Best: <strong style="color:#ffd166">${res.bestScore} pts (Wave ${res.bestWave})</strong></div>
      ${(res.unlockedRewards && res.unlockedRewards.length) ? `<div style="grid-column:1/-1;color:#00ff9d">Unlocked: <strong>${res.unlockedRewards.join(', ')}</strong></div>` : ''}
    ` : (res.victory && res.level.id === 50) ? `
      <div>Levels Completed: <strong>50 / 50</strong></div>
      <div>Bosses Defeated: <strong>${save.bossesDefeated || 8}</strong></div>
      <div>Total Enemies: <strong>${save.totalKills || res.kills}</strong></div>
      <div>Final Score: <strong style="color:#00f0ff">${res.score}</strong></div>
      <div style="grid-column:1/-1;color:#ffd166">LEGENDARY NEW GAME+ UNLOCKED! The God Machine is defeated and the ancient AI network is purged forever.</div>
    ` : (res.victory && res.level.id === 10) ? `
      <div>Levels Completed: <strong>10 / 10</strong></div>
      <div>Final Score: <strong style="color:#00f0ff">${res.score}</strong></div>
      <div style="grid-column:1/-1">Total Campaign Kills: <strong>${save.totalKills || res.kills}</strong> | Endless Mode Unlocked!</div>
      <div style="grid-column:1/-1">Squad: <strong>${(res.squadNames || []).join(', ')}</strong></div>
    ` : '';
    const tel = window.RobotSquad.Telemetry ? window.RobotSquad.Telemetry.getSummary(res.time || 1) : null;
    const telHtml = tel ? `
      <div>Squad DPS: <strong class="neon-cyan">${tel.dps}</strong></div>
      <div>Accuracy: <strong>${tel.accuracy}%</strong> (${tel.critsLanded} Crits)</div>
    ` : '';
    document.getElementById('result-stats').innerHTML = `
      <div>Enemies Defeated: <strong>${res.kills}</strong></div>
      <div>Time: <strong>${mins}:${secs}</strong></div>
      <div>Coins Earned: <strong style="color:#ffd166">+${res.coins}</strong></div>
      <div>Materials: <strong style="color:#b565ff">+${res.mats}</strong></div>
      ${telHtml}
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

  function syncSettingsUI() {
    const s = Audio.getSettings();
    const m = document.getElementById('set-vol-master');
    const mu = document.getElementById('set-vol-music');
    const sx = document.getElementById('set-vol-sfx');
    const am = document.getElementById('set-vol-ambience');
    const muteBtn = document.getElementById('btn-settings-mute');
    const touchBtn = document.getElementById('btn-settings-touch');
    if (m) m.value = Math.round(s.master * 100);
    if (mu) mu.value = Math.round(s.music * 100);
    if (sx) sx.value = Math.round(s.sfx * 100);
    if (am) am.value = Math.round(s.ambience * 100);
    if (muteBtn) muteBtn.textContent = `MUTE ALL: ${s.muted ? 'ON' : 'OFF'}`;
    if (touchBtn) touchBtn.textContent = `TOUCH CONTROLS: ${touchEnabled ? 'ON' : 'OFF'}`;
    const sm = window.RobotSquad.SettingsManager;
    if (sm) {
      const shBtn = document.getElementById('btn-settings-shake');
      const mmBtn = document.getElementById('btn-settings-minimap');
      if (shBtn) shBtn.textContent = `SCREEN SHAKE: ${sm.get('screenShake') ? 'ON' : 'OFF'}`;
      if (mmBtn) mmBtn.textContent = `MINIMAP: ${sm.get('showMinimap') ? 'ON' : 'OFF'}`;
      const mmEl = document.getElementById('hud-minimap');
      if (mmEl) mmEl.style.display = sm.get('showMinimap') ? 'block' : 'none';
    }
  }

  // Wire menu & HUD buttons
  document.getElementById('btn-play').addEventListener('click', () => {
    Audio.click();
    launchLevel(SaveManager.get().unlockedLevel);
  });
  document.getElementById('btn-settings').addEventListener('click', () => {
    Audio.click();
    settingsReturnTarget = 'title';
    syncSettingsUI();
    showScreen('settings');
  });
  document.getElementById('btn-pause-settings').addEventListener('click', () => {
    Audio.click();
    settingsReturnTarget = 'pause';
    syncSettingsUI();
    showScreen('settings');
  });
  document.getElementById('btn-settings-back').addEventListener('click', () => {
    Audio.click();
    if (settingsReturnTarget === 'pause') {
      hideAllScreens();
      screens.pause.classList.remove('hidden');
    } else {
      showScreen('title');
    }
  });
  [
    ['set-vol-master', 'master'],
    ['set-vol-music', 'music'],
    ['set-vol-sfx', 'sfx'],
    ['set-vol-ambience', 'ambience']
  ].forEach(([id, ch]) => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', () => {
        Audio.setVolume(ch, Number(el.value) / 100);
      });
    }
  });
  document.getElementById('btn-settings-mute').addEventListener('click', () => {
    const muted = Audio.toggleMute();
    const muteHud = document.getElementById('btn-mute');
    if (muteHud) muteHud.textContent = muted ? 'MUTED' : 'SFX';
    syncSettingsUI();
  });
  document.getElementById('btn-settings-touch').addEventListener('click', () => {
    Audio.click();
    touchEnabled = !touchEnabled;
    syncSettingsUI();
  });
  document.getElementById('btn-settings-shake').addEventListener('click', () => {
    Audio.click();
    if (window.RobotSquad.SettingsManager) window.RobotSquad.SettingsManager.toggle('screenShake');
    syncSettingsUI();
  });
  document.getElementById('btn-settings-minimap').addEventListener('click', () => {
    Audio.click();
    if (window.RobotSquad.SettingsManager) window.RobotSquad.SettingsManager.toggle('showMinimap');
    syncSettingsUI();
  });
  document.getElementById('btn-settings-export').addEventListener('click', () => {
    Audio.click();
    const sv = window.RobotSquad.SaveValidator;
    const json = sv ? sv.exportSaveJson(SaveManager.get()) : JSON.stringify(SaveManager.get());
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(json).catch(() => {});
    }
    const btn = document.getElementById('btn-settings-export');
    if (btn) {
      btn.textContent = 'COPIED TO CLIPBOARD';
      setTimeout(() => { btn.textContent = 'EXPORT SAVE'; }, 1800);
    }
  });
  document.getElementById('btn-settings-import').addEventListener('click', () => {
    Audio.click();
    const raw = window.prompt('Paste exported Robot Squad save JSON:');
    if (!raw || !window.RobotSquad.SaveValidator) return;
    const migrated = window.RobotSquad.SaveValidator.importSaveJson(raw, SaveManager.get());
    if (migrated) {
      Object.assign(SaveManager.get(), migrated);
      SaveManager.save();
      renderTitleStats();
    }
  });
  document.getElementById('btn-endless').addEventListener('click', () => {
    Audio.click();
    hideAllScreens();
    hud.classList.remove('hidden');
    if (touchEnabled) touchEl.classList.remove('hidden');
    Engine.startEndlessMode(onLevelEnd);
  });
  document.getElementById('btn-bossrush').addEventListener('click', () => {
    Audio.click();
    openBossRushModal();
  });
  document.getElementById('btn-multiplayer').addEventListener('click', () => {
    Audio.click();
    showScreen('multiplayer');
    const uname = document.getElementById('mp-username').value.trim() || 'AcePilot';
    document.getElementById('mp-username').value = uname;
    Multiplayer.connect(uname, document.getElementById('mp-bot-select').value);
  });
  document.getElementById('btn-social').addEventListener('click', () => {
    Audio.click();
    showScreen('social');
    Social.init();
  });
  document.getElementById('btn-social-back').addEventListener('click', () => {
    Audio.click();
    showScreen('title');
  });
  document.getElementById('btn-mp-back').addEventListener('click', () => {
    Audio.click();
    showScreen('title');
  });
  document.getElementById('btn-mp-connect').addEventListener('click', () => {
    Audio.click();
    Multiplayer.connect(document.getElementById('mp-username').value, document.getElementById('mp-bot-select').value);
  });
  document.getElementById('btn-mp-quick').addEventListener('click', () => {
    Audio.click();
    Multiplayer.matchmake(document.getElementById('mp-mode').value, document.getElementById('mp-map').value);
  });
  document.getElementById('btn-mp-create').addEventListener('click', () => {
    Audio.click();
    Multiplayer.createRoom(document.getElementById('mp-mode').value, document.getElementById('mp-map').value);
  });
  document.getElementById('btn-mp-join').addEventListener('click', () => {
    Audio.click();
    Multiplayer.joinRoom(document.getElementById('mp-room-code').value);
  });
  document.getElementById('btn-mp-start').addEventListener('click', () => {
    Audio.click();
    Multiplayer.startMatch();
  });
  document.getElementById('btn-mp-chat').addEventListener('click', () => {
    const inp = document.getElementById('mp-chat-input');
    if (inp && inp.value.trim()) {
      Multiplayer.sendChat(inp.value.trim());
      inp.value = '';
    }
  });
  document.getElementById('btn-mp-voice').addEventListener('click', () => Multiplayer.toggleVoice());
  document.getElementById('btn-hud-voice').addEventListener('click', () => Multiplayer.toggleVoice());
  Multiplayer.setOnMatchEnd((msg, me) => {
    hud.classList.add('hidden');
    screens.result.classList.remove('hidden');
    document.getElementById('result-tag').textContent = 'PvP ARENA MATCH COMPLETE';
    const titleEl = document.getElementById('result-title');
    titleEl.textContent = me && me.won ? 'VICTORY' : 'DEFEAT';
    titleEl.className = me && me.won ? 'neon-cyan' : 'neon-red';
    document.getElementById('result-stars').textContent = me ? `${me.kills}K / ${me.deaths}D` : '';
    document.getElementById('btn-next-level').classList.add('hidden');
    document.getElementById('result-stats').innerHTML = me ? `
      <div>XP Earned: <strong style="color:#00f0ff">+${me.xpGain} XP</strong></div>
      <div>Coins Earned: <strong style="color:#ffd166">+${me.coinsGain}c</strong></div>
      <div>Win Streak: <strong>${me.streak}</strong></div>
      <div>Arena Level: <strong>${me.level}</strong></div>
    ` : '';
  });
  document.getElementById('btn-garage').addEventListener('click', () => {
    Audio.click();
    showScreen('garage');
  });
  document.getElementById('btn-garage-back').addEventListener('click', () => {
    Audio.click();
    showScreen('title');
  });
  document.getElementById('btn-set-fav').addEventListener('click', () => {
    Audio.click();
    const save = SaveManager.get();
    save.favouriteBot = garageBotId;
    SaveManager.save();
    renderGarage();
  });
  document.getElementById('btn-daily-reward').addEventListener('click', () => {
    const save = SaveManager.get();
    const today = new Date().toISOString().slice(0, 10);
    if (save.lastDailyClaim !== today) {
      Audio.victory();
      save.lastDailyClaim = today;
      save.coins += 120;
      save.materials += 3;
      SaveManager.save();
      renderGarage();
    }
  });
  document.querySelectorAll('#garage-custom-tabs [data-ctab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      Audio.click();
      document.querySelectorAll('#garage-custom-tabs [data-ctab]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      garageTab = btn.getAttribute('data-ctab');
      renderGarage();
    });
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
    if (Engine.getCurrentLevelId() === 99) {
      hideAllScreens();
      hud.classList.remove('hidden');
      if (touchEnabled) touchEl.classList.remove('hidden');
      Engine.startEndlessMode(onLevelEnd);
    } else if (Engine.getCurrentLevelId() === 98) {
      hideAllScreens();
      hud.classList.remove('hidden');
      if (touchEnabled) touchEl.classList.remove('hidden');
      Engine.startBossRushMode(Engine.getBossRushDiff(), onLevelEnd);
    } else {
      launchLevel(Engine.getCurrentLevelId());
    }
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
  document.getElementById('btn-form').addEventListener('click', () => Engine.cycleFormation());
  document.getElementById('btn-guard').addEventListener('click', () => Engine.toggleGuardCore());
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
    if (Engine.getCurrentLevelId() === 99) {
      hideAllScreens();
      hud.classList.remove('hidden');
      if (touchEnabled) touchEl.classList.remove('hidden');
      Engine.startEndlessMode(onLevelEnd);
    } else if (Engine.getCurrentLevelId() === 98) {
      hideAllScreens();
      hud.classList.remove('hidden');
      if (touchEnabled) touchEl.classList.remove('hidden');
      Engine.startBossRushMode(Engine.getBossRushDiff(), onLevelEnd);
    } else {
      launchLevel(Engine.getCurrentLevelId());
    }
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
    Multiplayer.setTouchMove(true, dx / maxR, dy / maxR);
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
  const endJoy = () => {
    joyOrigin = null;
    joyKnob.style.transform = 'translate(-50%, -50%)';
    Engine.setTouchMove(false, 0, 0);
    Multiplayer.setTouchMove(false, 0, 0);
  };
  joyZone.addEventListener('touchend', endJoy);
  joyZone.addEventListener('touchcancel', endJoy);

  const fireBtn = document.getElementById('touch-btn-fire');
  fireBtn.addEventListener('touchstart', (e) => {
    e.preventDefault();
    Engine.setTouchFire(true);
    Multiplayer.setTouchFire(true);
  });
  const endFire = () => {
    Engine.setTouchFire(false);
    Multiplayer.setTouchFire(false);
  };
  fireBtn.addEventListener('touchend', endFire);
  fireBtn.addEventListener('touchcancel', endFire);
  document.getElementById('touch-btn-special').addEventListener('touchstart', (e) => {
    e.preventDefault();
    Engine.triggerActiveSpecial();
    Multiplayer.triggerSpecial();
  });
  document.getElementById('touch-btn-ult').addEventListener('touchstart', (e) => {
    e.preventDefault();
    Engine.triggerUltimate();
  });
  document.getElementById('touch-btn-combo').addEventListener('touchstart', (e) => {
    e.preventDefault();
    Engine.triggerTeamCombo();
  });
  document.getElementById('touch-btn-dash').addEventListener('touchstart', (e) => {
    e.preventDefault();
    Engine.dashActive();
  });
  document.getElementById('touch-btn-switch').addEventListener('touchstart', (e) => {
    e.preventDefault();
    Engine.cycleUnit();
  });
  document.getElementById('touch-btn-rally').addEventListener('touchstart', (e) => {
    e.preventDefault();
    Engine.rallySquad();
  });
  document.getElementById('touch-btn-form').addEventListener('touchstart', (e) => {
    e.preventDefault();
    Engine.cycleFormation();
  });

  // Init title screen
  renderTitleStats();

  return {
    showScreen,
    togglePause
  };
})();
