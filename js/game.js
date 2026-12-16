/* =========================================================================
   GARFIELD: SANCTUARY OF LASAGNA — MAIN ENGINE, MULTI-ROOM, PERKS & SHOP
   ========================================================================= */

/* =========================================================================
   1. WEB AUDIO SYNTHESIZER
   ========================================================================= */
class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }
  ensure() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }
  tone(f1, f2, dur, type = 'sine', gainVal = 0.13) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f1, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, f2), now + dur);
    g.gain.setValueAtTime(gainVal, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur);
  }
  jump() { this.tone(240, 520, 0.13, 'triangle', 0.13); }
  doubleJump() { this.tone(360, 740, 0.15, 'sine', 0.14); }
  stomp() { this.tone(180, 620, 0.14, 'square', 0.12); }
  blockSmash() { this.tone(420, 880, 0.16, 'triangle', 0.15); }
  slash() { this.tone(560, 140, 0.11, 'sawtooth', 0.11); }
  slam() {
    this.tone(135, 36, 0.36, 'sawtooth', 0.22);
    this.tone(310, 75, 0.26, 'triangle', 0.16);
    setTimeout(() => this.tone(240, 95, 0.14, 'square', 0.1), 55);
  }
  dash() { this.tone(310, 700, 0.13, 'sine', 0.12); }
  loot() {
    this.tone(523, 784, 0.11, 'triangle', 0.13);
    setTimeout(() => this.tone(784, 1046, 0.14, 'triangle', 0.12), 70);
  }
  coin() { this.tone(880, 1320, 0.09, 'triangle', 0.11); }
  doorUnlock() {
    this.tone(440, 660, 0.12, 'triangle', 0.13);
    setTimeout(() => this.tone(660, 880, 0.16, 'triangle', 0.13), 80);
  }
  potion() { this.tone(320, 640, 0.22, 'sine', 0.15); }
  hurt() { this.tone(160, 55, 0.18, 'sawtooth', 0.18); }
  levelUp() {
    [523, 659, 784, 1046].forEach((f, i) => {
      setTimeout(() => this.tone(f, f * 1.04, 0.16, 'triangle', 0.14), i * 80);
    });
  }
  victory() {
    [523, 659, 784, 1046, 1318].forEach((f, i) => {
      setTimeout(() => this.tone(f, f, 0.24, 'triangle', 0.15), i * 100);
    });
  }
}
const sfx = new SoundFX();

/* =========================================================================
   2. WORLD STATE, PROJECTION & DUNGEON ROOM MANAGER
   ========================================================================= */
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

const TILE_W = 68;
const TILE_H = 34;

let currentDungeon = null;
let currentRoom = null;
let currentLevelIdx = 0;
let currentDungeonIdx = 0;

let particles = [];
let floatingTexts = [];
let shockwaves = [];
let afterimages = [];
let enemyProjectiles = [];

let camX = 0;
let camY = 0;
let screenShake = 0;
let levelUpTimer = 0;
let roomTransitionCooldown = 0;

const player = {
  x: 9.0, y: 9.0, z: 0,
  vx: 0, vy: 0, vz: 0,
  dirRow: 0, animFrame: 0, animTimer: 0,
  jumpsLeft: 2, grounded: true,
  takeoffTimer: 0, landTimer: 0,
  invuln: 0,
  clawCd: 0, swipeTimer: 0, swipeHitDone: false, clawAngle: Math.PI / 2,
  novaCd: 0, slamTimer: 0, slamImpactDone: false,
  dashCd: 0, dashTimer: 0,
  squashX: 1, squashY: 1,
  moveTarget: null
};

const keys = {};

function isoToScreen(wx, wy, wz = 0) {
  return {
    x: (wx - wy) * (TILE_W / 2),
    y: (wx + wy) * (TILE_H / 2) - wz
  };
}

function screenToIso(sx, sy) {
  const a = sx / (TILE_W / 2);
  const b = sy / (TILE_H / 2);
  return { x: (a + b) / 2, y: (b - a) / 2 };
}

function getTile(wx, wy) {
  if (!currentRoom) return 4;
  const tx = Math.floor(wx);
  const ty = Math.floor(wy);
  if (tx < 0 || ty < 0 || tx >= ROOM_SIZE || ty >= ROOM_SIZE) return 4;
  return currentRoom.map[ty][tx];
}

function getFloorZ(wx, wy) {
  return getTile(wx, wy) === 1 ? 26 : 0;
}

function getActiveSpriteAndFrame() {
  if (player.slamTimer > 0) {
    const progress = 1 - (player.slamTimer / 0.56);
    const frame = Math.max(0, Math.min(7, Math.floor(progress * 8)));
    return { sheet: slamSprite.ready ? slamSprite : walkSprite, frame, state: 'slam' };
  }
  if (player.swipeTimer > 0) {
    const progress = 1 - (player.swipeTimer / 0.34);
    const frame = Math.max(0, Math.min(7, Math.floor(progress * 8)));
    return { sheet: swipeSprite.ready ? swipeSprite : walkSprite, frame, state: 'swipe' };
  }
  if (!player.grounded && jumpSprite.ready) {
    let frame = 3;
    if (player.takeoffTimer > 0.025) frame = 0;
    else if (player.takeoffTimer > 0) frame = 1;
    else if (player.vz > 140) frame = 2;
    else if (Math.abs(player.vz) <= 140) frame = 3;
    else if (player.vz > -240) frame = 4;
    else frame = 5;
    return { sheet: jumpSprite, frame, state: 'jump' };
  }
  if (player.landTimer > 0 && jumpSprite.ready) {
    const frame = player.landTimer > 0.06 ? 6 : 7;
    return { sheet: jumpSprite, frame, state: 'jump' };
  }
  return { sheet: walkSprite, frame: player.animFrame, state: 'walk' };
}

function loadDungeon(levelIdx, dungeonIdx, emitStart = false) {
  currentLevelIdx = levelIdx;
  currentDungeonIdx = dungeonIdx;
  currentDungeon = generateMultiRoomDungeon(levelIdx, dungeonIdx);
  currentRoom = currentDungeon.rooms[0];

  const lvl = currentDungeon.level;
  const meta = currentDungeon.meta;
  const highestTag = `${lvl.id}-${meta.num}`;
  if (highestTag > ReadModels.MetaView.highestDungeonReached) {
    ReadModels.MetaView.highestDungeonReached = highestTag;
  }

  Object.assign(player, {
    x: 9.0, y: 9.0, z: getFloorZ(9.0, 9.0),
    vx: 0, vy: 0, vz: 0,
    jumpsLeft: 2, grounded: true, moveTarget: null
  });
  particles = [];
  floatingTexts = [];
  shockwaves = [];
  afterimages = [];
  enemyProjectiles = [];
  roomTransitionCooldown = 0.4;

  const p0 = isoToScreen(player.x, player.y, 0);
  camX = p0.x;
  camY = p0.y;

  if (emitStart) {
    CommandHandler.dispatch('StartRun', {
      runId: ReadModels.SessionView.runId,
      levelNum: lvl.id,
      dungeonNum: meta.num,
      chapterTitle: meta.title,
      comicYear: meta.year,
      storyQuote: meta.quote,
      roomName: currentRoom.name
    });
  } else {
    CommandHandler.dispatch('EnterRoom', {
      runId: ReadModels.SessionView.runId,
      levelNum: lvl.id,
      dungeonNum: meta.num,
      chapterTitle: meta.title,
      comicYear: meta.year,
      roomNum: 1,
      roomName: currentRoom.name,
      roomQuip: meta.quote
    });
  }

  showToast(`📖 L${lvl.id}-${meta.num} (${meta.year}): ${meta.title}`, 'rarity-legendary');
  if (currentRoom.cameo) {
    setTimeout(() => showToast(`💬 ${currentRoom.cameo.name}: ${currentRoom.cameo.line}`, 'rarity-rare'), 550);
  }
  renderMinimap();
}

function enterRoom(targetIdx, enteredFromDir) {
  if (!currentDungeon || !currentDungeon.rooms[targetIdx]) return;
  currentRoom = currentDungeon.rooms[targetIdx];
  currentRoom.visited = true;
  enemyProjectiles = [];
  particles = [];
  shockwaves = [];
  afterimages = [];
  roomTransitionCooldown = 0.45;

  if (enteredFromDir === 'N') { player.x = 9.0; player.y = 2.6; }
  else if (enteredFromDir === 'S') { player.x = 9.0; player.y = ROOM_SIZE - 2.6; }
  else if (enteredFromDir === 'W') { player.x = 2.6; player.y = 9.0; }
  else if (enteredFromDir === 'E') { player.x = ROOM_SIZE - 2.6; player.y = 9.0; }
  else { player.x = 9.0; player.y = 9.0; }

  player.z = getFloorZ(player.x, player.y);
  player.vx = 0;
  player.vy = 0;
  player.vz = 0;
  player.moveTarget = null;

  const p0 = isoToScreen(player.x, player.y, 0);
  camX = p0.x;
  camY = p0.y;

  CommandHandler.dispatch('EnterRoom', {
    runId: ReadModels.SessionView.runId,
    roomNum: currentRoom.idx + 1,
    roomName: currentRoom.name,
    roomQuip: currentRoom.quip
  });

  renderMinimap();
}

/* =========================================================================
   3. TOASTS, LOOT, PERK DRAFT & JON'S KITCHEN UPGRADE SHOP
   ========================================================================= */
function showToast(msg, cls = 'rarity-common') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const div = document.createElement('div');
  div.className = `toast ${cls}`;
  div.textContent = msg;
  container.appendChild(div);
  setTimeout(() => div.remove(), 2700);
}

function spawnFloatingText(x, y, z, text, color = '#fff') {
  floatingTexts.push({ x, y, z, text, color, life: 1.0 });
}

function spawnParticles(x, y, z, color, count = 10) {
  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = 1.2 + Math.random() * 2.8;
    particles.push({
      x, y, z,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      vz: 80 + Math.random() * 160,
      color,
      size: 2.5 + Math.random() * 3.5,
      life: 0.45 + Math.random() * 0.35
    });
  }
}

function spawnLasagnaParticles(x, y, z) {
  const specs = [
    { count: 14, shape: 'drop', color: '#dc2626', minS: 3.5, maxS: 7.0, minSpd: 2.2, maxSpd: 5.4, minVz: 130, maxVz: 270 },
    { count: 9,  shape: 'noodle', color: '#fde047', minS: 5.5, maxS: 9.0, minSpd: 1.8, maxSpd: 4.5, minVz: 150, maxVz: 290 },
    { count: 8,  shape: 'cheese', color: '#fffbeb', minS: 3.5, maxS: 6.2, minSpd: 1.5, maxSpd: 4.0, minVz: 120, maxVz: 230 },
    { count: 7,  shape: 'drop', color: '#7c2d12', minS: 2.8, maxS: 4.6, minSpd: 2.0, maxSpd: 4.8, minVz: 140, maxVz: 240 }
  ];
  specs.forEach(sp => {
    for (let i = 0; i < sp.count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = sp.minSpd + Math.random() * (sp.maxSpd - sp.minSpd);
      particles.push({
        x, y, z,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        vz: sp.minVz + Math.random() * (sp.maxVz - sp.minVz),
        color: sp.color,
        shape: sp.shape,
        size: sp.minS + Math.random() * (sp.maxS - sp.minS),
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 14,
        life: 0.52 + Math.random() * 0.38
      });
    }
  });
}

function spawnLoot(x, y, z, guaranteedRare = false) {
  if (!currentRoom) return;
  const roll = Math.random();
  const mult = ReadModels.DungeonHUDView.coinMult || 1;
  const baseCoins = Math.round((12 + currentLevelIdx * 10 + currentDungeonIdx * 4) * mult);
  let item;
  if (guaranteedRare || roll > 0.78) {
    item = { kind: 'relic', name: 'Hot Skillet (+4 Run ATK)', rarity: 'legendary', color: '#f97316', icon: '🍳', atkBonus: 4, coins: baseCoins };
  } else if (roll > 0.48) {
    item = { kind: 'lasagna', name: 'Hot Tray of Lasagna (+22 HP)', rarity: 'rare', color: '#fde047', icon: '🍝', amount: 1, coins: baseCoins };
  } else if (roll > 0.24) {
    item = { kind: 'coins', name: `+${baseCoins * 2} Lasagna Coins`, rarity: 'rare', color: '#facc15', icon: '🪙', coins: baseCoins * 2 };
  } else {
    item = { kind: 'potion', name: 'Espresso Flask (+1 Potion)', rarity: 'magic', color: '#60a5fa', icon: '🧪', coins: Math.round(baseCoins * 0.6) };
  }
  currentRoom.lootDrops.push({ ...item, x, y, z: z + 14, vz: 160, bob: Math.random() * Math.PI * 2 });
}

let activePerkChoices = [];
let selectedPerkIdx = 0;

function grantCombatXP(xp) {
  const h = ReadModels.DungeonHUDView;
  CommandHandler.dispatch('GrantCombatXP', {
    runId: ReadModels.SessionView.runId,
    pendingXp: xp
  });

  if (h.xp >= h.nextXp) {
    h.xp -= h.nextXp;
    h.lvl += 1;
    h.nextXp = Math.round(h.nextXp * 1.48);
    h.maxHp += 15;
    h.maxMp += 10;
    h.hp = h.maxHp;
    h.mp = h.maxMp;
    h.atk += 4;
    levelUpTimer = 1.8;
    sfx.levelUp();
    GamepadController.rumble(220, 0.45, 0.55);
    openPerkModal();
  }
}

function openPerkModal() {
  const pool = [...RUN_PERKS].sort(() => Math.random() - 0.5);
  activePerkChoices = pool.slice(0, 3);
  selectedPerkIdx = 0;
  ReadModels.SessionView.paused = true;

  const modal = document.getElementById('perk-modal');
  const grid = document.getElementById('perk-choices-grid');
  const lvlLabel = document.getElementById('perk-level-sub');
  if (lvlLabel) {
    lvlLabel.textContent = `Level ${ReadModels.DungeonHUDView.lvl} Reached! Draft 1 In-Run Perk (Keys 1-3, Click, or Gamepad D-Pad + A)`;
  }
  if (grid) {
    grid.innerHTML = activePerkChoices.map((pk, idx) => `
      <button type="button" class="perk-card ${idx === 0 ? 'selected' : ''}" data-perk-idx="${idx}">
        <div class="perk-icon">${pk.icon}</div>
        <div class="perk-title gothic">${pk.name}</div>
        <div class="perk-desc">${pk.desc}</div>
        <div class="perk-hint">Press ${idx + 1} / A</div>
      </button>
    `).join('');
    grid.querySelectorAll('.perk-card').forEach(btn => {
      btn.addEventListener('click', () => selectPerk(Number(btn.dataset.perkIdx)));
    });
  }
  if (modal) modal.classList.remove('hidden');
}

function movePerkSelection(delta) {
  if (!activePerkChoices.length) return;
  selectedPerkIdx = (selectedPerkIdx + delta + activePerkChoices.length) % activePerkChoices.length;
  document.querySelectorAll('#perk-choices-grid .perk-card').forEach((el, i) => {
    el.classList.toggle('selected', i === selectedPerkIdx);
  });
}

function confirmPerkSelection() {
  selectPerk(selectedPerkIdx);
}

function selectPerk(idx) {
  const perk = activePerkChoices[idx];
  if (!perk) return;
  const h = ReadModels.DungeonHUDView;
  const inv = ReadModels.InventoryView;

  switch (perk.id) {
    case 'mozzarellaShield': h.maxHp += 35; h.hp = h.maxHp; break;
    case 'stompCrit': h.stompMult += 0.4; break;
    case 'marinaraNova': h.slamMult += 0.35; h.slamRadiusBonus += 0.45; break;
    case 'greasedClaws': h.atk += 10; h.clawCdMult *= 0.8; break;
    case 'odieSprint': h.speed *= 1.18; h.atk += 5; break;
    case 'napVamp': h.lifesteal += 4; break;
    case 'pookyBlessing': h.coinMult += 0.35; inv.potions += 2; break;
    case 'espressoSurge': h.maxMp += 30; h.mp = h.maxMp; h.mpRegen += 4; break;
    case 'mondaySlayer': h.bossDmgMult += 0.3; break;
  }

  CommandHandler.dispatch('SelectRunPerk', {
    runId: ReadModels.SessionView.runId,
    perkId: perk.id,
    perkName: perk.name,
    perkBonus: perk.desc
  });

  document.getElementById('perk-modal').classList.add('hidden');
  ReadModels.SessionView.paused = false;
  showToast(`⭐ Drafted: ${perk.name}!`, 'rarity-rare');
}

/* =========================================================================
   JON'S KITCHEN UPGRADE SHOP
   ========================================================================= */
let shopFocusIdx = 0; // 0..7 = upgrades, 8..11 = level 1..4 checkpoints, 12 = Start Run

function openShopModal() {
  document.getElementById('title-overlay').classList.add('hidden');
  document.getElementById('gameover-overlay').classList.add('hidden');
  document.getElementById('victory-overlay').classList.add('hidden');
  if (ReadModels.SessionView.status === 'PLAYING') {
    // Voluntary return to shop banks current coins cleanly
    finishRun('RETREAT', false);
  }
  ReadModels.SessionView.status = 'SHOP';
  ReadModels.SessionView.paused = true;
  shopFocusIdx = 0;
  renderShopUI();
  document.getElementById('shop-modal').classList.remove('hidden');
}

function closeShopAndStart() {
  document.getElementById('shop-modal').classList.add('hidden');
  startGame(ReadModels.MetaView.selectedStartLevel || 1);
}

function buyUpgrade(key) {
  const def = UPGRADE_CATALOG.find(u => u.key === key);
  if (!def) return;
  const m = ReadModels.MetaView;
  const curRank = m.upgrades[key] || 0;
  if (curRank >= def.maxRank) {
    showToast(`✅ ${def.name} is already Max Rank!`, 'rarity-rare');
    return;
  }
  const cost = getUpgradeCost(key, curRank);
  if (m.bankedCoins < cost) {
    m.lastShopError = `Need ${cost} Lasagna Coins for ${def.name}!`;
    sfx.hurt();
    showToast(`❌ ${m.lastShopError}`, 'rarity-common');
    renderShopUI();
    return;
  }

  sfx.loot();
  GamepadController.rumble(80, 0.35, 0.25);
  CommandHandler.dispatch('PurchasePermanentUpgrade', {
    upgradeId: def.key,
    upgradeName: def.name,
    newRank: curRank + 1,
    coinCost: cost
  });
  showToast(`🛒 Upgraded ${def.name} to Rank ${curRank + 1}!`, 'rarity-legendary');
  renderShopUI();
}

function selectStartLevel(lvlNum) {
  if (lvlNum > ReadModels.MetaView.highestLevelUnlocked) {
    sfx.hurt();
    showToast(`🔒 Defeat Level ${lvlNum - 1}'s boss first to unlock Level ${lvlNum}!`, 'rarity-common');
    return;
  }
  ReadModels.MetaView.selectedStartLevel = lvlNum;
  sfx.coin();
  renderShopUI();
}

function renderShopUI() {
  const m = ReadModels.MetaView;
  const walletEl = document.getElementById('shop-coins-text');
  if (walletEl) walletEl.textContent = String(m.bankedCoins);

  const metaStatsEl = document.getElementById('shop-meta-stats');
  if (metaStatsEl) {
    metaStatsEl.textContent = `Runs: ${m.totalRuns} • Furthest: L${m.highestDungeonReached} • Bosses Vanquished: ${m.totalBossesDefeated}`;
  }

  const grid = document.getElementById('shop-upgrades-grid');
  if (grid) {
    grid.innerHTML = UPGRADE_CATALOG.map((u, idx) => {
      const rank = m.upgrades[u.key] || 0;
      const maxed = rank >= u.maxRank;
      const cost = getUpgradeCost(u.key, rank);
      const canAfford = !maxed && m.bankedCoins >= cost;
      const focused = shopFocusIdx === idx ? 'pad-focus' : '';
      return `
        <button type="button" class="shop-item ${focused} ${maxed ? 'maxed' : (canAfford ? 'affordable' : 'locked')}" data-upg="${u.key}">
          <div class="shop-item-head">
            <span>${u.icon} <strong>${u.name}</strong></span>
            <span class="shop-rank">Rk ${rank}/${u.maxRank}</span>
          </div>
          <div class="shop-item-desc">${u.desc}</div>
          <div class="shop-item-cost">${maxed ? 'MAXED ✅' : `🪙 ${cost}`}</div>
        </button>
      `;
    }).join('');

    grid.querySelectorAll('.shop-item').forEach(btn => {
      btn.addEventListener('click', () => buyUpgrade(btn.dataset.upg));
    });
  }

  const lvlWrap = document.getElementById('shop-levels-row');
  if (lvlWrap) {
    lvlWrap.innerHTML = LEVELS.map((lv, i) => {
      const unlocked = lv.id <= m.highestLevelUnlocked;
      const selected = lv.id === m.selectedStartLevel;
      const focused = shopFocusIdx === (8 + i) ? 'pad-focus' : '';
      return `
        <button type="button" class="lvl-chip ${focused} ${selected ? 'selected' : ''} ${unlocked ? '' : 'locked'}" data-lvl="${lv.id}">
          ${unlocked ? '✅' : '🔒'} L${lv.id} (${lv.era})
        </button>
      `;
    }).join('');
    lvlWrap.querySelectorAll('.lvl-chip').forEach(btn => {
      btn.addEventListener('click', () => selectStartLevel(Number(btn.dataset.lvl)));
    });
  }

  const startBtn = document.getElementById('shop-start-btn');
  if (startBtn) {
    startBtn.classList.toggle('pad-focus', shopFocusIdx === 12);
    startBtn.textContent = `START RUN AT LEVEL ${m.selectedStartLevel || 1}`;
  }
}

function moveShopSelection(delta) {
  shopFocusIdx = Math.max(0, Math.min(12, shopFocusIdx + delta));
  renderShopUI();
}

function activateShopSelection() {
  if (shopFocusIdx < 8) {
    buyUpgrade(UPGRADE_CATALOG[shopFocusIdx].key);
  } else if (shopFocusIdx < 12) {
    selectStartLevel((shopFocusIdx - 8) + 1);
  } else {
    closeShopAndStart();
  }
}

/* =========================================================================
   4. COMBAT ACTIONS
   ========================================================================= */
function doJump() {
  if (ReadModels.SessionView.status !== 'PLAYING' || ReadModels.SessionView.paused) return;
  if (player.jumpsLeft <= 0) return;
  const isDouble = !player.grounded;
  const bonus = ReadModels.DungeonHUDView.jumpBonus || 0;
  player.vz = (isDouble ? 360 : 395) + bonus;
  player.grounded = false;
  player.jumpsLeft -= 1;
  player.takeoffTimer = 0.055;
  player.landTimer = 0;
  player.squashX = 0.82;
  player.squashY = 1.24;
  if (isDouble) {
    sfx.doubleJump();
    shockwaves.push({ x: player.x, y: player.y, z: player.z + 6, r: 0.25, maxR: 1.5, friendly: true, color: '#fde047' });
  } else {
    sfx.jump();
  }
}

function doClawSwipe() {
  if (ReadModels.SessionView.status !== 'PLAYING' || ReadModels.SessionView.paused) return;
  if (player.clawCd > 0 || player.slamTimer > 0) return;
  player.clawCd = 0.36 * (ReadModels.DungeonHUDView.clawCdMult || 1);
  player.swipeTimer = 0.34;
  player.swipeHitDone = false;
  player.squashX = 1.18;
  player.squashY = 0.88;
  sfx.slash();
}

function executeClawSwipeHit() {
  if (!currentRoom) return;
  const dmg = ReadModels.DungeonHUDView.atk;
  let hitAny = false;

  currentRoom.enemies.forEach(e => {
    const d = Math.hypot(e.x - player.x, e.y - player.y);
    if (d < 2.45 && Math.abs(e.z - player.z) < 44) {
      hitAny = true;
      damageEnemy(e, dmg);
    }
  });

  if (currentRoom.boss && currentRoom.boss.hp > 0 && Math.hypot(currentRoom.boss.x - player.x, currentRoom.boss.y - player.y) < 3.0) {
    hitAny = true;
    damageBoss(dmg);
  }

  if (hitAny) {
    screenShake = Math.max(screenShake, 0.12);
    GamepadController.rumble(55, 0.35, 0.15);
  }
}

function doLasagnaNova() {
  if (ReadModels.SessionView.status !== 'PLAYING' || ReadModels.SessionView.paused) return;
  if (player.novaCd > 0 || player.slamTimer > 0) return;
  if (ReadModels.DungeonHUDView.mp < 25) {
    spawnFloatingText(player.x, player.y, player.z + 55, 'LOW NAP MANA!', '#fca5a5');
    return;
  }
  ReadModels.DungeonHUDView.mp -= 25;
  player.novaCd = Math.max(1.0, 2.35 - (ReadModels.DungeonHUDView.slamRadiusBonus > 0.3 ? 0.35 : 0));
  player.slamTimer = 0.56;
  player.slamImpactDone = false;
  player.swipeTimer = 0;
  spawnFloatingText(player.x, player.y, player.z + 64, 'LASAGNA SLAM!', '#ffedd5');
}

function executeLasagnaSlamImpact() {
  if (!currentRoom) return;
  sfx.slam();
  screenShake = 0.3;
  GamepadController.rumble(180, 0.65, 0.85);
  const h = ReadModels.DungeonHUDView;
  const radius = 4.4 + (h.slamRadiusBonus || 0);
  const floorZ = getFloorZ(player.x, player.y);
  shockwaves.push({ x: player.x, y: player.y, z: floorZ + 6, r: 0.4, maxR: radius, friendly: true, color: '#dc2626', style: 'splat' });
  currentRoom.splatDecals.push({
    x: player.x,
    y: player.y,
    z: floorZ,
    life: 6.5,
    maxLife: 6.5,
    r: 2.6 + (h.slamRadiusBonus || 0) * 0.35,
    variant: Math.floor(Math.random() * 4),
    flipX: Math.random() < 0.5,
    seed: Math.random() * 1000,
    sfxWord: Math.random() < 0.5 ? 'SPLUT!' : 'SPLAT!'
  });

  spawnLasagnaParticles(player.x, player.y, player.z + 14);

  const dmg = Math.round(h.atk * 1.85 * (h.slamMult || 1));
  currentRoom.enemies.forEach(e => {
    const dx = e.x - player.x;
    const dy = e.y - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist < radius + 0.1) {
      if (dist > 0.1) {
        const nx = e.x + (dx / dist) * 1.25;
        const ny = e.y + (dy / dist) * 1.25;
        if (getTile(nx, e.y) !== 4) e.x = nx;
        if (getTile(e.x, ny) !== 4) e.y = ny;
      }
      e.vz = 190;
      damageEnemy(e, dmg);
    }
  });

  if (currentRoom.boss && currentRoom.boss.hp > 0 && Math.hypot(currentRoom.boss.x - player.x, currentRoom.boss.y - player.y) < radius + 0.5) {
    damageBoss(dmg);
  }
}

function doCoffeeDash() {
  if (ReadModels.SessionView.status !== 'PLAYING' || ReadModels.SessionView.paused) return;
  if (player.dashCd > 0) return;
  if (ReadModels.DungeonHUDView.mp < 15) {
    spawnFloatingText(player.x, player.y, player.z + 55, 'LOW NAP MANA!', '#fca5a5');
    return;
  }
  ReadModels.DungeonHUDView.mp -= 15;
  player.dashCd = 1.4 * (ReadModels.DungeonHUDView.dashCdMult || 1);
  player.dashTimer = 0.22;
  player.invuln = Math.max(player.invuln, 0.26);
  sfx.dash();
}

function doDrinkPotion() {
  if (ReadModels.SessionView.status !== 'PLAYING' || ReadModels.SessionView.paused) return;
  if (ReadModels.InventoryView.potions <= 0) {
    spawnFloatingText(player.x, player.y, player.z + 55, 'NO ESPRESSO!', '#fca5a5');
    return;
  }
  const inv = ReadModels.InventoryView;
  const h = ReadModels.DungeonHUDView;
  inv.potions = Math.max(0, inv.potions - 1);
  const healAmt = Math.round(h.maxHp * 0.48);
  h.hp = Math.min(h.maxHp, h.hp + healAmt);
  h.mp = Math.min(h.maxMp, h.mp + 45);
  sfx.potion();
  spawnParticles(player.x, player.y, player.z + 24, '#4ade80', 14);
  spawnFloatingText(player.x, player.y, player.z + 60, `+${healAmt} HP / +45 MP`, '#86efac');
}

function damageEnemy(e, rawDmg, isStomp = false) {
  if (e.hp <= 0) return;
  const h = ReadModels.DungeonHUDView;
  const dmg = Math.round(rawDmg * (e.isElite ? (h.bossDmgMult || 1) : 1));
  e.hp -= dmg;
  e.hitFlash = 0.18;
  spawnFloatingText(e.x, e.y, e.z + 44, `-${dmg}`, isStomp ? '#fde047' : '#fca5a5');
  spawnParticles(e.x, e.y, e.z + 20, e.color, 9);

  if (e.hp <= 0) {
    const coins = Math.round(e.coins * (h.coinMult || 1));
    CommandHandler.dispatch('DefeatEnemy', {
      runId: ReadModels.SessionView.runId,
      enemyId: e.id,
      enemyName: e.name,
      xpAwarded: e.xp,
      coinsDropped: coins
    });
    spawnFloatingText(e.x, e.y, e.z + 62, `+${coins} 🪙`, '#fde047');
    spawnLoot(e.x, e.y, e.z, e.isElite);
    grantCombatXP(e.xp);
  }
}

function damageBoss(rawDmg) {
  const b = currentRoom && currentRoom.boss;
  if (!b || b.hp <= 0) return;
  const h = ReadModels.DungeonHUDView;
  const dmg = Math.round(rawDmg * (h.bossDmgMult || 1));
  b.hp = Math.max(0, b.hp - dmg);
  b.hitFlash = 0.18;
  spawnFloatingText(b.x, b.y, b.z + 68, `-${dmg}`, '#fde047');
  spawnParticles(b.x, b.y, b.z + 32, '#ef4444', 12);

  if (b.hp <= 0) {
    sfx.victory();
    screenShake = 0.45;
    GamepadController.rumble(240, 0.55, 0.75);
    spawnParticles(b.x, b.y, b.z + 30, '#fde047', 40);

    const coins = Math.round(b.coins * (h.coinMult || 1));
    CommandHandler.dispatch('DefeatLevelBoss', {
      runId: ReadModels.SessionView.runId,
      levelNum: currentLevelIdx + 1,
      bossName: b.name,
      xpAwarded: b.xp,
      coinsDropped: coins
    });
    grantCombatXP(b.xp);

    if (currentLevelIdx + 1 < LEVELS.length) {
      const nextLvl = currentLevelIdx + 2;
      CommandHandler.dispatch('UnlockLevelCheckpoint', {
        levelNum: currentLevelIdx + 1,
        unlockedLevel: nextLvl
      });
      showToast(`🏆 ${b.name} Defeated! Level ${nextLvl} Unlocked!`, 'rarity-legendary');
      setTimeout(() => {
        if (ReadModels.SessionView.status === 'PLAYING') {
          h.hp = h.maxHp;
          h.mp = h.maxMp;
          loadDungeon(currentLevelIdx + 1, 0, false);
        }
      }, 1700);
    } else {
      finishRun('VICTORY', true);
    }
  }
}

function hurtPlayer(dmg) {
  if (player.invuln > 0 || ReadModels.SessionView.status !== 'PLAYING') return;
  const h = ReadModels.DungeonHUDView;
  h.hp = Math.max(0, h.hp - dmg);
  h.combo = 0;
  player.invuln = 0.75;
  screenShake = 0.22;
  sfx.hurt();
  GamepadController.rumble(140, 0.5, 0.7);
  spawnFloatingText(player.x, player.y, player.z + 52, `-${dmg}`, '#ef4444');
  if (h.hp <= 0) {
    finishRun('DEFEAT', true);
  }
}

function finishRun(outcome, showOverlay = true) {
  if (ReadModels.SessionView.status !== 'PLAYING') return;
  const coins = ReadModels.InventoryView.runCoins || 0;
  ReadModels.SessionView.status = outcome;

  CommandHandler.dispatch('EndRun', {
    runId: ReadModels.SessionView.runId,
    outcome,
    finalCoins: coins
  });
  if (coins > 0) {
    CommandHandler.dispatch('DepositLasagnaCoins', {
      runId: ReadModels.SessionView.runId,
      finalCoins: coins
    });
  }

  if (!showOverlay) return;
  const v = ReadModels.VictoryView;
  const h = ReadModels.DungeonHUDView;
  if (outcome === 'VICTORY') {
    document.getElementById('victory-stats').textContent =
      `Cleared all 4 Comic Eras (24 Dungeons) in ${v.durationSec}s! • Run Level ${h.lvl} • Kills: ${v.enemiesDefeated} • Banked +${coins} 🪙 (Total: ${ReadModels.MetaView.bankedCoins} 🪙)`;
    document.getElementById('victory-overlay').classList.remove('hidden');
  } else {
    document.getElementById('gameover-stats').textContent =
      `Reached L${currentLevelIdx + 1}-${currentDungeonIdx + 1} • Run Level ${h.lvl} • Kills: ${v.enemiesDefeated} • Banked +${coins} 🪙 (Wallet: ${ReadModels.MetaView.bankedCoins} 🪙)`;
    document.getElementById('gameover-overlay').classList.remove('hidden');
  }
}

/* =========================================================================
   5. GAME LOOP UPDATE
   ========================================================================= */
function update(dt) {
  if (ReadModels.SessionView.status !== 'PLAYING' || ReadModels.SessionView.paused || !currentRoom) return;

  const h = ReadModels.DungeonHUDView;
  h.mp = Math.min(h.maxMp, h.mp + (h.mpRegen || 4.5) * dt);

  if (roomTransitionCooldown > 0) roomTransitionCooldown = Math.max(0, roomTransitionCooldown - dt);
  if (screenShake > 0) screenShake = Math.max(0, screenShake - dt);
  if (levelUpTimer > 0) levelUpTimer = Math.max(0, levelUpTimer - dt);
  if (player.invuln > 0) player.invuln = Math.max(0, player.invuln - dt);
  if (player.takeoffTimer > 0) player.takeoffTimer = Math.max(0, player.takeoffTimer - dt);
  if (player.landTimer > 0) player.landTimer = Math.max(0, player.landTimer - dt);
  if (player.clawCd > 0) player.clawCd = Math.max(0, player.clawCd - dt);
  if (player.novaCd > 0) player.novaCd = Math.max(0, player.novaCd - dt);
  if (player.dashCd > 0) player.dashCd = Math.max(0, player.dashCd - dt);

  if (player.swipeTimer > 0) {
    player.swipeTimer = Math.max(0, player.swipeTimer - dt);
    const swipeFrame = Math.floor((1 - player.swipeTimer / 0.34) * 8);
    if (!player.swipeHitDone && swipeFrame >= 3) {
      player.swipeHitDone = true;
      executeClawSwipeHit();
    }
  }

  if (player.slamTimer > 0) {
    player.slamTimer = Math.max(0, player.slamTimer - dt);
    const slamFrame = Math.floor((1 - player.slamTimer / 0.56) * 8);
    if (!player.slamImpactDone && slamFrame >= 4) {
      player.slamImpactDone = true;
      executeLasagnaSlamImpact();
    }
  }

  if (player.dashTimer > 0) {
    player.dashTimer = Math.max(0, player.dashTimer - dt);
    const active = getActiveSpriteAndFrame();
    afterimages.push({
      x: player.x, y: player.y, z: player.z,
      dirRow: player.dirRow, frame: active.frame, sheet: active.sheet,
      life: 0.24
    });
  }

  player.squashX += (1 - player.squashX) * Math.min(1, dt * 14);
  player.squashY += (1 - player.squashY) * Math.min(1, dt * 14);

  // 8-Directional Screen-Space Input (Keyboard + Analog Gamepad)
  let sxIn = 0;
  let syIn = 0;
  if (keys['KeyW'] || keys['ArrowUp']) syIn -= 1;
  if (keys['KeyS'] || keys['ArrowDown']) syIn += 1;
  if (keys['KeyA'] || keys['ArrowLeft']) sxIn -= 1;
  if (keys['KeyD'] || keys['ArrowRight']) sxIn += 1;

  let inputMag = 0;
  if (sxIn !== 0 || syIn !== 0) {
    const len = Math.hypot(sxIn, syIn);
    sxIn /= len;
    syIn /= len;
    inputMag = 1;
  } else {
    const touchMag = (typeof TouchControls !== 'undefined' && TouchControls.enabled)
      ? Math.hypot(TouchControls.moveX, TouchControls.moveY)
      : 0;
    if (touchMag > 0.01) {
      sxIn = TouchControls.moveX / touchMag;
      syIn = TouchControls.moveY / touchMag;
      inputMag = Math.min(1, touchMag);
    } else {
      const gpMag = Math.hypot(GamepadController.moveX, GamepadController.moveY);
      if (gpMag > 0.01) {
        sxIn = GamepadController.moveX / gpMag;
        syIn = GamepadController.moveY / gpMag;
        inputMag = Math.min(1, gpMag);
      }
    }
  }

  const moveMult = player.slamTimer > 0 ? 0.2 : (player.swipeTimer > 0 ? 0.6 : 1);
  if (inputMag > 0) {
    player.moveTarget = null;
    const wxDir = sxIn + syIn;
    const wyDir = syIn - sxIn;
    const wLen = Math.hypot(wxDir, wyDir) || 1;
    const spd = h.speed * inputMag * (player.dashTimer > 0 ? 2.4 : 1) * moveMult;
    player.vx = (wxDir / wLen) * spd;
    player.vy = (wyDir / wLen) * spd;
  } else if (player.moveTarget) {
    const dx = player.moveTarget.x - player.x;
    const dy = player.moveTarget.y - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.25) {
      player.moveTarget = null;
      player.vx = 0;
      player.vy = 0;
    } else {
      const spd = h.speed * (player.dashTimer > 0 ? 2.4 : 1) * moveMult;
      player.vx = (dx / dist) * spd;
      player.vy = (dy / dist) * spd;
    }
  } else {
    player.vx *= 0.72;
    player.vy *= 0.72;
    if (Math.hypot(player.vx, player.vy) < 0.15) {
      player.vx = 0;
      player.vy = 0;
    }
  }

  const screenVx = (player.vx - player.vy) * (TILE_W / 2);
  const screenVy = (player.vx + player.vy) * (TILE_H / 2);
  const isMoving = Math.hypot(screenVx, screenVy) > 8;
  if (isMoving) {
    const ang = Math.atan2(screenVy, screenVx);
    player.clawAngle = ang;
    const shifted = ((ang - Math.PI / 2) + Math.PI * 2) % (Math.PI * 2);
    player.dirRow = Math.round(shifted / (Math.PI / 4)) % 8;

    player.animTimer += dt * 11 * Math.max(0.45, inputMag || 1);
    if (player.animTimer >= 1) {
      player.animTimer -= 1;
      player.animFrame = (player.animFrame + 1) % 8;
    }
  } else {
    player.animFrame = 0;
  }

  if (Math.hypot(GamepadController.aimX, GamepadController.aimY) > 0.35) {
    const aimAng = Math.atan2(GamepadController.aimY, GamepadController.aimX);
    player.clawAngle = aimAng;
    if (!isMoving || player.swipeTimer > 0) {
      const shifted = ((aimAng - Math.PI / 2) + Math.PI * 2) % (Math.PI * 2);
      player.dirRow = Math.round(shifted / (Math.PI / 4)) % 8;
    }
  }

  // Horizontal movement & wall/ledge collision
  const nextX = Math.max(0.5, Math.min(ROOM_SIZE - 0.5, player.x + player.vx * dt));
  const nextY = Math.max(0.5, Math.min(ROOM_SIZE - 0.5, player.y + player.vy * dt));
  if (getTile(nextX, player.y) !== 4 && (getFloorZ(nextX, player.y) <= player.z + 10)) {
    player.x = nextX;
  }
  if (getTile(player.x, nextY) !== 4 && (getFloorZ(player.x, nextY) <= player.z + 10)) {
    player.y = nextY;
  }

  // Vertical Mario-style gravity
  player.vz -= 1040 * dt;
  player.z += player.vz * dt;
  const floorZ = getFloorZ(player.x, player.y);

  if (player.z <= floorZ) {
    if (!player.grounded && player.vz < -120) {
      player.landTimer = 0.12;
      player.squashX = 1.2;
      player.squashY = 0.82;
    }
    player.z = floorZ;
    player.vz = 0;
    player.grounded = true;
    player.jumpsLeft = 2;

    const curTile = getTile(player.x, player.y);
    if (curTile === 3) {
      player.vz = 510;
      player.grounded = false;
      player.jumpsLeft = 1;
      sfx.doubleJump();
      spawnFloatingText(player.x, player.y, player.z + 40, 'POOKY BOUNCE!', '#f472b6');
    } else if (curTile === 2) {
      hurtPlayer(14 + currentLevelIdx * 5);
      player.vz = 320;
      player.grounded = false;
    }
  } else {
    player.grounded = false;
  }

  // Mystery ? Blocks Headbutt check
  currentRoom.mysteryBlocks.forEach(b => {
    if (b.bump > 0) b.bump = Math.max(0, b.bump - dt * 40);
    if (!b.used && player.vz > 0) {
      const dist = Math.hypot(player.x - b.x, player.y - b.y);
      if (dist < 0.95 && player.z + 44 >= b.z - 8 && player.z <= b.z + 14) {
        b.used = true;
        b.bump = 12;
        player.vz = -60;
        sfx.blockSmash();
        GamepadController.rumble(65, 0.4, 0.2);
        const coins = Math.round((18 + currentLevelIdx * 10) * (h.coinMult || 1));
        CommandHandler.dispatch('SmashMysteryBlock', {
          runId: ReadModels.SessionView.runId,
          blockId: `BLK-${b.id}`,
          lootName: 'Mystery Relic',
          coinsDropped: coins
        });
        spawnParticles(b.x, b.y, b.z + 12, '#fde047', 16);
        spawnLoot(b.x, b.y, b.z + 16, true);
      }
    }
  });

  // Enemies update + Ranged projectiles + Mario Head-Stomp
  for (let i = currentRoom.enemies.length - 1; i >= 0; i--) {
    const e = currentRoom.enemies[i];
    if (e.hp <= 0) {
      currentRoom.enemies.splice(i, 1);
      continue;
    }
    if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
    if (e.atkCd > 0) e.atkCd = Math.max(0, e.atkCd - dt);
    if (e.projCd > 0) e.projCd = Math.max(0, e.projCd - dt);
    if (e.attackAnimTimer > 0) e.attackAnimTimer = Math.max(0, e.attackAnimTimer - dt);

    e.vz -= 900 * dt;
    e.z += e.vz * dt;
    const efz = getFloorZ(e.x, e.y);
    if (e.z < efz) { e.z = efz; e.vz = 0; }

    const dx = player.x - e.x;
    const dy = player.y - e.y;
    const dist = Math.hypot(dx, dy);
    const eSheet = e.charKey ? CHAR_SPRITES[e.charKey] : null;
    const eRows = eSheet ? eSheet.rows : 8;
    const eCols = eSheet ? eSheet.cols : 8;

    if (dist < 11.5 && dist > 0.65) {
      const moveFactor = (e.ranged && dist < 4.5) ? 0.35 : 1.0;
      const vx = (dx / dist) * e.speed * moveFactor;
      const vy = (dy / dist) * e.speed * moveFactor;
      const nx = e.x + vx * dt;
      const ny = e.y + vy * dt;
      if (getTile(nx, e.y) !== 4 && getTile(nx, e.y) !== 2) e.x = nx;
      if (getTile(e.x, ny) !== 4 && getTile(e.x, ny) !== 2) e.y = ny;

      const svx = (vx - vy) * (TILE_W / 2);
      const svy = (vx + vy) * (TILE_H / 2);
      e.facingRow = getCharacterRowFromScreenVec(svx, svy, eRows);
      e.animTimer += dt * (eCols >= 8 ? 9.5 : 6.5);
    }

    if (e.ranged && dist < 9.5 && dist > 1.8 && e.projCd <= 0) {
      e.projCd = Math.max(1.25, 2.5 - currentLevelIdx * 0.25);
      e.attackAnimTimer = 0.32;
      e.facingRow = getCharacterRowFromScreenVec((dx - dy) * (TILE_W / 2), (dx + dy) * (TILE_H / 2), eRows);
      const spd = 4.6 + currentLevelIdx * 0.55;
      enemyProjectiles.push({
        x: e.x, y: e.y, z: e.z + 18,
        vx: (dx / dist) * spd, vy: (dy / dist) * spd,
        dmg: e.dmg, icon: e.projIcon, color: e.projColor, life: 2.6
      });
    }

    if (dist < 0.95) {
      if (player.vz < -20 && player.z > e.z + 12) {
        player.vz = 385 + (h.jumpBonus || 0) * 0.35;
        player.jumpsLeft = 2;
        player.squashX = 1.25;
        player.squashY = 0.78;
        sfx.stomp();
        GamepadController.rumble(65, 0.4, 0.2);
        h.combo += 1;
        damageEnemy(e, Math.round(h.atk * 1.45 * (h.stompMult || 1)), true);
      } else if (Math.abs(player.z - e.z) < 24 && e.atkCd <= 0) {
        e.atkCd = 1.05;
        e.attackAnimTimer = 0.28;
        hurtPlayer(e.dmg);
      }
    }
  }

  // Boss update
  const boss = currentRoom.boss;
  if (boss && boss.hp > 0) {
    const bDist = Math.hypot(player.x - boss.x, player.y - boss.y);
    if (bDist < 14) boss.active = true;
    if (boss.hitFlash > 0) boss.hitFlash = Math.max(0, boss.hitFlash - dt);
    if (boss.attackAnimTimer > 0) boss.attackAnimTimer = Math.max(0, boss.attackAnimTimer - dt);

    if (boss.active) {
      const dx = player.x - boss.x;
      const dy = player.y - boss.y;
      const bSheet = CHAR_SPRITES[boss.charKey];
      const bRows = bSheet ? bSheet.rows : 8;
      const bCols = bSheet ? bSheet.cols : 8;
      if (bDist > 1.45) {
        const vx = (dx / bDist) * boss.speed;
        const vy = (dy / bDist) * boss.speed;
        boss.x += vx * dt;
        boss.y += vy * dt;
        boss.facingRow = getCharacterRowFromScreenVec((vx - vy) * (TILE_W / 2), (vx + vy) * (TILE_H / 2), bRows);
        boss.animTimer += dt * (bCols >= 8 ? 9 : 6.5);
      }

      boss.projCd -= dt;
      if (boss.projCd <= 0) {
        boss.projCd = Math.max(1.2, 2.2 - currentLevelIdx * 0.22);
        boss.attackAnimTimer = 0.35;
        boss.facingRow = getCharacterRowFromScreenVec((dx - dy) * (TILE_W / 2), (dx + dy) * (TILE_H / 2), bRows);
        const spd = 5.2 + currentLevelIdx * 0.6;
        const baseAng = Math.atan2(dy, dx);
        [-0.22, 0, 0.22].forEach(offset => {
          enemyProjectiles.push({
            x: boss.x, y: boss.y, z: boss.z + 22,
            vx: Math.cos(baseAng + offset) * spd,
            vy: Math.sin(baseAng + offset) * spd,
            dmg: Math.round(boss.dmg * 0.85),
            icon: boss.projIcon,
            color: boss.projColor,
            life: 2.8
          });
        });
      }

      boss.slamCd -= dt;
      if (boss.slamCd <= 0) {
        boss.slamCd = Math.max(2.3, 3.6 - currentLevelIdx * 0.25);
        boss.attackAnimTimer = 0.45;
        shockwaves.push({ x: boss.x, y: boss.y, z: 6, r: 0.4, maxR: 4.8, friendly: false, color: '#dc2626' });
        screenShake = 0.24;
        spawnFloatingText(boss.x, boss.y, 75, boss.slamLabel, '#fca5a5');
        if (bDist < 4.7 && player.z < 20) hurtPlayer(boss.dmg);
      }

      if (bDist < 1.35) {
        if (player.vz < -20 && player.z > 20) {
          player.vz = 420;
          player.jumpsLeft = 2;
          sfx.stomp();
          GamepadController.rumble(65, 0.4, 0.2);
          h.combo += 1;
          damageBoss(Math.round(h.atk * 1.5 * (h.stompMult || 1)));
        } else if (player.z < 26 && boss.atkCd <= 0) {
          boss.atkCd = 1.1;
          hurtPlayer(boss.dmg);
        }
      }
      if (boss.atkCd > 0) boss.atkCd -= dt;
    }
  }

  // Room clear detection & doorway / exit portal transition
  const roomDefeated = currentRoom.enemies.length === 0 && (!boss || boss.hp <= 0);
  if (roomDefeated && !currentRoom.cleared) {
    currentRoom.cleared = true;
    sfx.doorUnlock();
    showToast('🔓 Room Cleared! Walk through a glowing doorway!', 'rarity-magic');
    renderMinimap();
  }

  if (currentRoom.cleared && roomTransitionCooldown <= 0) {
    // Check 4 cardinal doorways
    if (currentRoom.doors.N !== undefined && player.y < 1.3 && Math.abs(player.x - 9.0) < 1.6) {
      enterRoom(currentRoom.doors.N, 'S');
      return;
    }
    if (currentRoom.doors.S !== undefined && player.y > ROOM_SIZE - 1.3 && Math.abs(player.x - 9.0) < 1.6) {
      enterRoom(currentRoom.doors.S, 'N');
      return;
    }
    if (currentRoom.doors.W !== undefined && player.x < 1.3 && Math.abs(player.y - 9.0) < 1.6) {
      enterRoom(currentRoom.doors.W, 'E');
      return;
    }
    if (currentRoom.doors.E !== undefined && player.x > ROOM_SIZE - 1.3 && Math.abs(player.y - 9.0) < 1.6) {
      enterRoom(currentRoom.doors.E, 'W');
      return;
    }

    // Check Dungeon Exit Portal (in Room 3 of dungeons 1..5)
    if (currentRoom.exitPortal && Math.hypot(player.x - currentRoom.exitPortal.x, player.y - currentRoom.exitPortal.y) < 1.15) {
      const nextDungeon = currentDungeonIdx + 1;
      if (nextDungeon < 6) {
        h.hp = Math.min(h.maxHp, h.hp + Math.round(h.maxHp * 0.25));
        h.mp = Math.min(h.maxMp, h.mp + 30);
        sfx.doorUnlock();
        loadDungeon(currentLevelIdx, nextDungeon, false);
        return;
      }
    }
  }

  // Enemy Projectiles update
  for (let i = enemyProjectiles.length - 1; i >= 0; i--) {
    const pr = enemyProjectiles[i];
    pr.life -= dt;
    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;
    if (pr.life <= 0 || getTile(pr.x, pr.y) === 4) {
      enemyProjectiles.splice(i, 1);
      continue;
    }
    if (Math.hypot(pr.x - player.x, pr.y - player.y) < 0.72 && Math.abs(pr.z - (player.z + 18)) < 22) {
      hurtPlayer(pr.dmg);
      enemyProjectiles.splice(i, 1);
    }
  }

  // Loot drops physics & pickup
  for (let i = currentRoom.lootDrops.length - 1; i >= 0; i--) {
    const l = currentRoom.lootDrops[i];
    l.bob += dt * 4;
    l.vz -= 780 * dt;
    l.z += l.vz * dt;
    const lfz = getFloorZ(l.x, l.y);
    if (l.z < lfz) { l.z = lfz; l.vz = 0; }
    if (Math.hypot(player.x - l.x, player.y - l.y) < 1.15 && Math.abs(player.z - l.z) < 35) {
      const inv = ReadModels.InventoryView;
      if (l.kind === 'lasagna') {
        inv.lasagna += (l.amount || 1);
        h.hp = Math.min(h.maxHp, h.hp + 22);
      } else if (l.kind === 'potion') {
        inv.potions += 1;
      } else if (l.kind === 'relic') {
        h.atk += (l.atkBonus || 4);
      }
      if (l.coins) inv.runCoins += l.coins;
      sfx.loot();
      showToast(`✨ ${l.name}`, `rarity-${l.rarity}`);
      currentRoom.lootDrops.splice(i, 1);
    }
  }

  // Particles, shockwaves, splats, afterimages, floating texts
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vz -= 520 * dt;
    p.z = Math.max(0, p.z + p.vz * dt);
    if (p.vrot) p.rot += p.vrot * dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
  for (let i = shockwaves.length - 1; i >= 0; i--) {
    const sw = shockwaves[i];
    sw.r += 11 * dt;
    if (sw.r >= sw.maxR) shockwaves.splice(i, 1);
  }
  for (let i = floatingTexts.length - 1; i >= 0; i--) {
    floatingTexts[i].life -= dt;
    floatingTexts[i].z += 36 * dt;
    if (floatingTexts[i].life <= 0) floatingTexts.splice(i, 1);
  }
  for (let i = currentRoom.splatDecals.length - 1; i >= 0; i--) {
    currentRoom.splatDecals[i].life -= dt;
    if (currentRoom.splatDecals[i].life <= 0) currentRoom.splatDecals.splice(i, 1);
  }
  for (let i = afterimages.length - 1; i >= 0; i--) {
    afterimages[i].life -= dt;
    if (afterimages[i].life <= 0) afterimages.splice(i, 1);
  }

  const targetScreen = isoToScreen(player.x, player.y, player.z * 0.4);
  camX += (targetScreen.x - camX) * Math.min(1, dt * 8);
  camY += (targetScreen.y - camY) * Math.min(1, dt * 8);
}

/* =========================================================================
   6. ISOMETRIC RENDERER & MINIMAP
   ========================================================================= */
function drawTile(tx, ty, type, nowSec, pal) {
  const topZ = type === 1 ? 26 : (type === 4 ? 46 : 0);
  const p = isoToScreen(tx, ty, topZ);
  const hw = TILE_W / 2;
  const hh = TILE_H / 2;

  if (topZ > 0) {
    ctx.fillStyle = type === 4 ? pal.wallA : pal.ledgeA;
    ctx.beginPath();
    ctx.moveTo(p.x - hw, p.y + hh);
    ctx.lineTo(p.x, p.y + TILE_H);
    ctx.lineTo(p.x, p.y + TILE_H + topZ);
    ctx.lineTo(p.x - hw, p.y + hh + topZ);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = type === 4 ? pal.wallB : pal.ledgeB;
    ctx.beginPath();
    ctx.moveTo(p.x + hw, p.y + hh);
    ctx.lineTo(p.x, p.y + TILE_H);
    ctx.lineTo(p.x, p.y + TILE_H + topZ);
    ctx.lineTo(p.x + hw, p.y + hh + topZ);
    ctx.closePath();
    ctx.fill();
  }

  if (type === 2) {
    const pulse = 0.5 + 0.5 * Math.sin(nowSec * 4 + tx + ty);
    ctx.fillStyle = `rgb(${205 + Math.round(pulse * 40)}, ${55 + Math.round(pulse * 40)}, 14)`;
  } else if (type === 3) {
    ctx.fillStyle = '#be185d';
  } else if (type === 1) {
    ctx.fillStyle = (tx + ty) % 2 === 0 ? pal.ledgeA : pal.ledgeB;
  } else if (type === 4) {
    ctx.fillStyle = pal.wallA;
  } else {
    ctx.fillStyle = (tx + ty) % 2 === 0 ? pal.floorA : pal.floorB;
  }

  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x + hw, p.y + hh);
  ctx.lineTo(p.x, p.y + TILE_H);
  ctx.lineTo(p.x - hw, p.y + hh);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(230, 184, 92, 0.12)';
  ctx.lineWidth = 1;
  ctx.stroke();

  if (type === 3) {
    ctx.fillStyle = '#fbcfe8';
    ctx.font = '14px Inter';
    ctx.textAlign = 'center';
    ctx.fillText('🧸', p.x, p.y + hh + 5);
  }
}

function drawDoorMarker(dir, unlocked, nowSec) {
  let wx = 9.0, wy = 0.7;
  if (dir === 'S') { wx = 9.0; wy = ROOM_SIZE - 0.7; }
  else if (dir === 'W') { wx = 0.7; wy = 9.0; }
  else if (dir === 'E') { wx = ROOM_SIZE - 0.7; wy = 9.0; }

  const p = isoToScreen(wx, wy, 4);
  const pulse = 0.65 + 0.35 * Math.sin(nowSec * 5);
  ctx.save();
  ctx.fillStyle = unlocked ? `rgba(74, 222, 128, ${0.45 * pulse})` : 'rgba(239, 68, 68, 0.35)';
  ctx.strokeStyle = unlocked ? '#4ade80' : '#ef4444';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + TILE_H * 0.5, 28, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.font = '800 11px Inter';
  ctx.textAlign = 'center';
  ctx.fillStyle = unlocked ? '#dcfce7' : '#fecaca';
  ctx.fillText(unlocked ? `DOOR ${dir}` : 'LOCKED', p.x, p.y + 2);
  ctx.restore();
}

function drawShadow(wx, wy, wz, radius) {
  const fz = getFloorZ(wx, wy);
  const heightAbove = Math.max(0, wz - fz);
  const scale = Math.max(0.4, 1 - heightAbove / 220);
  const p = isoToScreen(wx, wy, fz);
  ctx.save();
  ctx.fillStyle = `rgba(0, 0, 0, ${0.46 * scale})`;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + TILE_H * 0.5, radius * scale, radius * 0.5 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGarfieldSprite(wx, wy, wz, dirRow, frame, alpha = 1, sx = 1, sy = 1, sheet = walkSprite) {
  const p = isoToScreen(wx, wy, wz);
  const footX = p.x;
  const footY = p.y + TILE_H * 0.55;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(footX, footY);
  ctx.scale(sx, sy);

  if (sheet && sheet.ready && sheet.canvas) {
    const drawSize = 78;
    ctx.drawImage(
      sheet.canvas,
      frame * sheet.cellW,
      dirRow * sheet.cellH,
      sheet.cellW,
      sheet.cellH,
      -drawSize / 2,
      -drawSize + 10,
      drawSize,
      drawSize
    );
  } else {
    ctx.fillStyle = '#f97316';
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, -24, 18, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawComicLasagnaFallback(ctx, cx, cy, rx, ry, seed = 0) {
  ctx.save();
  ctx.translate(cx, cy);

  // Scalloped crimson marinara splash arms with bold comic ink outline
  ctx.fillStyle = '#c81e1e';
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  const lobes = 24;
  for (let i = 0; i <= lobes; i++) {
    const a = (i / lobes) * Math.PI * 2;
    const arm = 0.72 + 0.34 * Math.sin(a * 5 + seed) + 0.16 * Math.cos(a * 9 - seed * 0.7);
    const px = Math.cos(a) * rx * arm;
    const py = Math.sin(a) * ry * arm;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Satellite teardrop droplets
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + seed * 0.31;
    const dist = 1.08 + ((k * 37) % 10) * 0.025;
    const dx = Math.cos(a) * rx * dist;
    const dy = Math.sin(a) * ry * dist;
    ctx.beginPath();
    ctx.ellipse(dx, dy, 4.5, 2.6, a, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Wavy ruffled yellow lasagna noodle strips
  ctx.fillStyle = '#fde047';
  for (let n = -1; n <= 1; n++) {
    ctx.save();
    ctx.rotate(n * 0.42 + (seed % 0.6) - 0.3);
    ctx.beginPath();
    ctx.roundRect(-rx * 0.48, n * ry * 0.18 - 4, rx * 0.96, 8, 3);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Gooey cream-yellow melted mozzarella & beef chunks
  ctx.fillStyle = '#fef3c7';
  [[-0.22, -0.1, 11], [0.24, 0.08, 9], [0.02, -0.22, 8]].forEach(([ox, oy, sz]) => {
    ctx.beginPath();
    ctx.ellipse(ox * rx, oy * ry, sz, sz * 0.55, ox, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });
  ctx.fillStyle = '#7c2d12';
  [[-0.32, 0.12], [0.15, -0.15], [0.34, -0.04], [-0.08, 0.22]].forEach(([ox, oy]) => {
    ctx.beginPath();
    ctx.arc(ox * rx, oy * ry, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  ctx.restore();
}

function drawSplatShockwave(ctx, p, sw) {
  const cy = p.y + TILE_H * 0.5;
  const rx = sw.r * 34;
  const ry = sw.r * 17;
  const alpha = Math.max(0, 1 - sw.r / sw.maxR);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 6;
  ctx.beginPath();
  const pts = 24;
  for (let i = 0; i <= pts; i++) {
    const a = (i / pts) * Math.PI * 2;
    const jag = i % 2 === 0 ? 1.08 : 0.9;
    const x = p.x + Math.cos(a) * rx * jag;
    const y = cy + Math.sin(a) * ry * jag;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.stroke();

  ctx.strokeStyle = sw.color;
  ctx.lineWidth = 3.2;
  ctx.stroke();

  // Outward ink splatter burst ticks
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2 + 0.15;
    const x0 = p.x + Math.cos(a) * rx * 1.05;
    const y0 = cy + Math.sin(a) * ry * 1.05;
    const x1 = p.x + Math.cos(a) * (rx * 1.2 + 12);
    const y1 = cy + Math.sin(a) * (ry * 1.2 + 6);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x1, y1, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function render(nowSec) {
  ctx.fillStyle = '#0a0508';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (!currentRoom || !currentDungeon) return;

  const pal = currentDungeon.level.palette;
  ctx.save();
  const shakeX = screenShake > 0 ? (Math.random() - 0.5) * 14 : 0;
  const shakeY = screenShake > 0 ? (Math.random() - 0.5) * 14 : 0;
  ctx.translate(canvas.width / 2 - camX + shakeX, canvas.height / 2 - camY + shakeY);

  // 1. Isometric Dungeon Tiles
  for (let ty = 0; ty < ROOM_SIZE; ty++) {
    for (let tx = 0; tx < ROOM_SIZE; tx++) {
      drawTile(tx, ty, currentRoom.map[ty][tx], nowSec, pal);
    }
  }

  // 2. Doorway Portals + Dungeon Exit Portal
  Object.keys(currentRoom.doors).forEach(dir => drawDoorMarker(dir, currentRoom.cleared, nowSec));

  if (currentRoom.exitPortal && currentRoom.cleared) {
    const p = isoToScreen(currentRoom.exitPortal.x, currentRoom.exitPortal.y, 4);
    const pulse = 0.75 + 0.25 * Math.sin(nowSec * 6);
    ctx.save();
    ctx.fillStyle = `rgba(250, 204, 21, ${0.35 * pulse})`;
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + TILE_H * 0.5, 34 * pulse, 17 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.font = '800 12px Cinzel';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fef08a';
    ctx.fillText('NEXT DUNGEON →', p.x, p.y - 12);
    ctx.restore();
  }

  // 3. Lasagna Splats & Shockwaves
  currentRoom.splatDecals.forEach(d => {
    const p = isoToScreen(d.x, d.y, d.z);
    const cy = p.y + TILE_H * 0.5;
    const age = d.maxLife - d.life;
    const pop = age < 0.08
      ? (0.45 + (age / 0.08) * 0.65)
      : (age < 0.16 ? (1.10 - ((age - 0.08) / 0.08) * 0.10) : 1.0);
    const fade = Math.min(0.96, d.life / 1.2);
    const drawW = d.r * 78 * pop;
    const drawH = d.r * 58 * pop;

    ctx.save();
    ctx.globalAlpha = fade;
    const drawn = typeof drawLasagnaSplatSprite === 'function'
      && drawLasagnaSplatSprite(ctx, d.variant || 0, p.x, cy, drawW, drawH, Boolean(d.flipX));
    if (!drawn) {
      drawComicLasagnaFallback(ctx, p.x, cy, d.r * 34 * pop, d.r * 18 * pop, d.seed || 0);
    }

    // Comic-strip radial impact ink burst lines + "SPLUT!" pop during first 0.45s
    if (age < 0.45) {
      const burstAlpha = (1 - age / 0.45) * fade;
      ctx.globalAlpha = burstAlpha;
      const spread = 1 + age * 1.4;
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + (d.seed || 0) * 0.1;
        const r0 = d.r * 26 * spread;
        const r1 = r0 + 18;
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(p.x + Math.cos(a) * r0, cy + Math.sin(a) * r0 * 0.55);
        ctx.lineTo(p.x + Math.cos(a) * r1, cy + Math.sin(a) * r1 * 0.55);
        ctx.stroke();
        ctx.strokeStyle = i % 2 === 0 ? '#dc2626' : '#fde047';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.save();
      ctx.translate(p.x, cy - 26 - age * 46);
      ctx.rotate(-0.12);
      ctx.font = '900 18px Cinzel, Impact, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#111827';
      ctx.strokeText(d.sfxWord || 'SPLUT!', 0, 0);
      ctx.fillStyle = '#fde047';
      ctx.fillText(d.sfxWord || 'SPLUT!', 0, 0);
      ctx.restore();
    }
    ctx.restore();
  });

  shockwaves.forEach(sw => {
    const p = isoToScreen(sw.x, sw.y, sw.z);
    if (sw.style === 'splat') {
      drawSplatShockwave(ctx, p, sw);
      return;
    }
    ctx.save();
    ctx.strokeStyle = sw.color;
    ctx.globalAlpha = Math.max(0, 1 - sw.r / sw.maxR);
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + TILE_H * 0.5, sw.r * 34, sw.r * 17, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  });

  // 4. Depth-Sorted Entities
  const drawList = [];

  currentRoom.torches.forEach(t => {
    drawList.push({
      depth: t.x + t.y,
      draw: () => {
        const p = isoToScreen(t.x, t.y, 0);
        const flick = 0.85 + 0.25 * Math.sin(nowSec * 14 + t.x);
        const grad = ctx.createRadialGradient(p.x, p.y - 12, 4, p.x, p.y - 12, 85 * flick);
        grad.addColorStop(0, 'rgba(251, 146, 60, 0.34)');
        grad.addColorStop(1, 'rgba(251, 146, 60, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y - 12, 85 * flick, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = '20px Inter';
        ctx.textAlign = 'center';
        ctx.fillText('🔥', p.x, p.y - 6);
      }
    });
  });

  if (currentRoom.cameo) {
    const cm = currentRoom.cameo;
    drawList.push({
      depth: cm.x + cm.y,
      draw: () => {
        drawShadow(cm.x, cm.y, 0, 18);
        const p = isoToScreen(cm.x, cm.y, 0);
        const bobCol = Math.floor(nowSec * 3) % 2;
        drawCharacterSprite(ctx, cm.charKey, p.x, p.y + TILE_H * 0.55, 0, bobCol, 64, 1, false);
        ctx.save();
        ctx.font = '700 10px Inter';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fde68a';
        ctx.fillText(cm.name, p.x, p.y - 44);
        ctx.restore();
      }
    });
  }

  currentRoom.mysteryBlocks.forEach(b => {
    drawList.push({
      depth: b.x + b.y,
      draw: () => {
        drawShadow(b.x, b.y, b.z, 16);
        const p = isoToScreen(b.x, b.y, b.z + b.bump);
        ctx.save();
        ctx.fillStyle = b.used ? '#4b5563' : '#f59e0b';
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.fillRect(p.x - 16, p.y - 16, 32, 32);
        ctx.strokeRect(p.x - 16, p.y - 16, 32, 32);
        ctx.fillStyle = b.used ? '#9ca3af' : '#fef08a';
        ctx.font = '900 18px Inter';
        ctx.textAlign = 'center';
        ctx.fillText(b.used ? '✓' : '?', p.x, p.y + 7);
        ctx.restore();
      }
    });
  });

  currentRoom.lootDrops.forEach(l => {
    drawList.push({
      depth: l.x + l.y,
      draw: () => {
        const p = isoToScreen(l.x, l.y, l.z + Math.sin(l.bob) * 5);
        ctx.save();
        const grad = ctx.createLinearGradient(p.x, p.y + 12, p.x, p.y - 95);
        grad.addColorStop(0, l.color);
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = grad;
        ctx.globalAlpha = 0.45;
        ctx.fillRect(p.x - 7, p.y - 95, 14, 107);
        ctx.globalAlpha = 1;
        ctx.font = '22px Inter';
        ctx.textAlign = 'center';
        ctx.fillText(l.icon, p.x, p.y + 10);
        ctx.restore();
      }
    });
  });

  afterimages.forEach(a => {
    drawList.push({
      depth: a.x + a.y - 0.05,
      draw: () => drawGarfieldSprite(a.x, a.y, a.z, a.dirRow, a.frame, a.life * 1.9, 1, 1, a.sheet)
    });
  });

  currentRoom.enemies.forEach(e => {
    drawList.push({
      depth: e.x + e.y,
      draw: () => {
        drawShadow(e.x, e.y, e.z, e.isElite ? 23 : 18);
        const p = isoToScreen(e.x, e.y, e.z);
        const sheet = e.charKey ? CHAR_SPRITES[e.charKey] : null;
        const drawSz = e.drawSize || (e.isElite ? 76 : 64);
        if (sheet && sheet.ready) {
          const cols = sheet.cols || 4;
          const col = cols >= 8
            ? (Math.floor(e.animTimer) % cols)
            : (e.attackAnimTimer > 0 ? 3 : (1 + (Math.floor(e.animTimer) % 2)));
          const sx = e.attackAnimTimer > 0 ? 1.16 : (e.hitFlash > 0 ? 1.12 : 1);
          const sy = e.attackAnimTimer > 0 ? 0.88 : (e.hitFlash > 0 ? 0.90 : 1);
          drawCharacterSprite(ctx, e.charKey, p.x, p.y + TILE_H * 0.55, e.facingRow, col, drawSz, 1, e.hitFlash > 0, sx, sy);
        } else {
          ctx.save();
          ctx.fillStyle = e.hitFlash > 0 ? '#fff' : e.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y - 4, 16, 0, Math.PI * 2);
          ctx.fill();
          ctx.font = '24px Inter';
          ctx.textAlign = 'center';
          ctx.fillText(e.icon, p.x, p.y + 4);
          ctx.restore();
        }
        const barY = p.y - Math.round(drawSz * 0.78);
        ctx.save();
        ctx.fillStyle = '#000';
        ctx.fillRect(p.x - 20, barY, 40, 5);
        ctx.fillStyle = e.isElite ? '#f97316' : '#ef4444';
        ctx.fillRect(p.x - 19, barY + 1, 38 * Math.max(0, e.hp / e.maxHp), 3);
        if (e.isElite) {
          ctx.font = '700 10px Inter';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#fde047';
          ctx.fillText(e.name, p.x, barY - 6);
        }
        ctx.restore();
      }
    });
  });

  const boss = currentRoom.boss;
  if (boss && boss.hp > 0) {
    drawList.push({
      depth: boss.x + boss.y,
      draw: () => {
        drawShadow(boss.x, boss.y, boss.z, 34);
        const p = isoToScreen(boss.x, boss.y, boss.z + Math.sin(nowSec * 3) * 5);
        const bSheet = CHAR_SPRITES[boss.charKey];
        const bCols = bSheet ? (bSheet.cols || 4) : 4;
        const col = bCols >= 8
          ? (Math.floor(boss.animTimer) % bCols)
          : (boss.attackAnimTimer > 0 ? 3 : (1 + (Math.floor(boss.animTimer) % 2)));
        const sx = boss.attackAnimTimer > 0 ? 1.14 : (boss.hitFlash > 0 ? 1.1 : 1);
        const sy = boss.attackAnimTimer > 0 ? 0.90 : (boss.hitFlash > 0 ? 0.92 : 1);
        drawCharacterSprite(ctx, boss.charKey, p.x, p.y + TILE_H * 0.6, boss.facingRow, col, 100, 1, boss.hitFlash > 0, sx, sy);
        ctx.save();
        ctx.fillStyle = '#fca5a5';
        ctx.font = '800 11px Cinzel';
        ctx.textAlign = 'center';
        ctx.fillText(boss.name.toUpperCase(), p.x, p.y - 74);
        ctx.restore();
      }
    });
  }

  // Player (Garfield)
  drawList.push({
    depth: player.x + player.y,
    draw: () => {
      drawShadow(player.x, player.y, player.z, 21);
      const blink = player.invuln > 0 && Math.floor(nowSec * 16) % 2 === 0;
      const active = getActiveSpriteAndFrame();
      if (!blink) {
        const slamLift = (active.state === 'slam' && active.frame <= 2) ? 6 : 0;
        const idleBreath = (active.state === 'walk' && active.frame === 0 && Math.hypot(player.vx, player.vy) < 0.2)
          ? Math.sin(nowSec * 4) * 0.03 : 0;
        drawGarfieldSprite(
          player.x, player.y, player.z + slamLift,
          player.dirRow, active.frame, 1,
          player.squashX * (1 - idleBreath),
          player.squashY * (1 + idleBreath),
          active.sheet
        );
      }
      if (active.state === 'swipe' && active.frame >= 3 && active.frame <= 5) {
        const p = isoToScreen(player.x, player.y, player.z + 22);
        ctx.save();
        ctx.translate(p.x, p.y + TILE_H * 0.5);
        ctx.rotate(player.clawAngle);
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.arc(18, 0, 36, -0.95, 0.95);
        ctx.stroke();
        ctx.strokeStyle = '#fb923c';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(20, 0, 32, -0.8, 0.8);
        ctx.stroke();
        ctx.restore();
      }
      if (levelUpTimer > 0) {
        const p = isoToScreen(player.x, player.y, player.z);
        ctx.save();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 4;
        ctx.globalAlpha = Math.min(1, levelUpTimer);
        ctx.beginPath();
        ctx.ellipse(p.x, p.y + TILE_H * 0.5, 42, 21, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  });

  drawList.sort((a, b) => a.depth - b.depth);
  drawList.forEach(item => item.draw());

  // Projectiles, Particles & Floating Texts
  enemyProjectiles.forEach(pr => {
    const p = isoToScreen(pr.x, pr.y, pr.z);
    ctx.save();
    ctx.fillStyle = pr.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '15px Inter';
    ctx.textAlign = 'center';
    ctx.fillText(pr.icon, p.x, p.y + 5);
    ctx.restore();
  });

  particles.forEach(pt => {
    const p = isoToScreen(pt.x, pt.y, pt.z);
    if (!pt.shape) {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(pt.rot || 0);
    ctx.fillStyle = pt.color;
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 1.6;
    if (pt.shape === 'noodle') {
      const w = pt.size * 1.45;
      const h = pt.size * 0.55;
      ctx.beginPath();
      ctx.moveTo(-w, -h);
      ctx.quadraticCurveTo(-w * 0.3, h, 0, -h * 0.4);
      ctx.quadraticCurveTo(w * 0.3, -h * 1.3, w, h * 0.6);
      ctx.lineTo(w, h * 1.3);
      ctx.quadraticCurveTo(w * 0.3, -h * 0.5, 0, h * 0.4);
      ctx.quadraticCurveTo(-w * 0.3, h * 1.7, -w, -h * 0.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (pt.shape === 'cheese') {
      ctx.beginPath();
      ctx.ellipse(0, 0, pt.size * 1.05, pt.size * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-pt.size * 0.9, 0);
      ctx.quadraticCurveTo(0, -pt.size * 0.95, pt.size * 1.1, 0);
      ctx.quadraticCurveTo(0, pt.size * 0.95, -pt.size * 0.9, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  });

  floatingTexts.forEach(ft => {
    const p = isoToScreen(ft.x, ft.y, ft.z);
    ctx.save();
    ctx.globalAlpha = Math.min(1, ft.life * 1.4);
    ctx.font = '800 14px Inter';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#000';
    ctx.fillText(ft.text, p.x + 1, p.y + 1);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, p.x, p.y);
    ctx.restore();
  });

  ctx.restore();
  updateHUD();
}

function renderMinimap() {
  const mc = document.getElementById('minimap-canvas');
  if (!mc || !currentDungeon) return;
  const mctx = mc.getContext('2d');
  mctx.clearRect(0, 0, mc.width, mc.height);

  const cell = 24;
  const padX = 12;
  const padY = 8;

  currentDungeon.rooms.forEach(r => {
    const rx = padX + r.gx * (cell + 6);
    const ry = padY + r.gy * (cell + 6);
    const isCur = currentRoom && r.idx === currentRoom.idx;
    mctx.fillStyle = isCur ? '#f97316' : (r.cleared ? '#166534' : (r.visited ? '#475569' : '#1e293b'));
    mctx.strokeStyle = isCur ? '#fde047' : '#94a3b8';
    mctx.lineWidth = isCur ? 2 : 1;
    mctx.fillRect(rx, ry, cell, cell);
    mctx.strokeRect(rx, ry, cell, cell);
    mctx.font = '11px Inter';
    mctx.textAlign = 'center';
    mctx.fillStyle = '#fff';
    if (r.boss) mctx.fillText('💀', rx + cell / 2, ry + 16);
    else if (r.exitPortal) mctx.fillText('🚪', rx + cell / 2, ry + 16);
    else if (r.cleared) mctx.fillText('✓', rx + cell / 2, ry + 16);
    else mctx.fillText(String(r.idx + 1), rx + cell / 2, ry + 16);
  });
}

function updateHUD() {
  const h = ReadModels.DungeonHUDView;
  const inv = ReadModels.InventoryView;
  const st = ReadModels.StoryView;

  document.getElementById('zone-title').textContent = `L${st.levelNum}-${st.dungeonNum} (${st.comicYear}) • ${st.chapterTitle}`;
  document.getElementById('story-quote-bar').textContent = st.activeQuote || '';

  document.getElementById('hp-fill').style.height = `${Math.max(0, (h.hp / h.maxHp) * 100)}%`;
  document.getElementById('hp-text').textContent = `${Math.ceil(h.hp)}/${h.maxHp}`;
  document.getElementById('mp-fill').style.height = `${Math.max(0, (h.mp / h.maxMp) * 100)}%`;
  document.getElementById('mp-text').textContent = `${Math.floor(h.mp)}/${h.maxMp}`;
  document.getElementById('xp-fill').style.width = `${Math.min(100, (h.xp / h.nextXp) * 100)}%`;
  document.getElementById('lvl-text').textContent = `LVL ${h.lvl}`;
  document.getElementById('atk-text').textContent = `ATK ${h.atk}`;
  document.getElementById('coins-text').textContent = `🪙 ${inv.runCoins}`;
  document.getElementById('combo-text').textContent = `STOMP x${h.combo}`;
  document.getElementById('potion-text').textContent = String(inv.potions);

  const setCd = (id, val) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (val > 0.05) {
      el.style.display = 'flex';
      el.textContent = val.toFixed(1);
    } else {
      el.style.display = 'none';
    }
  };
  setCd('cd-claw', player.clawCd);
  setCd('cd-nova', player.novaCd);
  setCd('cd-dash', player.dashCd);

  const boss = currentRoom && currentRoom.boss;
  const bossWrap = document.getElementById('boss-bar-wrap');
  if (boss && boss.active && boss.hp > 0) {
    bossWrap.classList.add('active');
    document.getElementById('boss-name-label').textContent = `💀 ${boss.name.toUpperCase()}`;
    document.getElementById('boss-hp-fill').style.width = `${(boss.hp / boss.maxHp) * 100}%`;
    document.getElementById('boss-hp-text').textContent = `${boss.hp} / ${boss.maxHp}`;
  } else {
    bossWrap.classList.remove('active');
  }

  if (typeof TouchControls !== 'undefined') TouchControls.syncHUD();
}

/* =========================================================================
   7. SESSION LIFECYCLE, INPUTS & INITIALIZATION
   ========================================================================= */
function startGame(startLevelNum = null) {
  document.getElementById('title-overlay').classList.add('hidden');
  document.getElementById('gameover-overlay').classList.add('hidden');
  document.getElementById('victory-overlay').classList.add('hidden');
  document.getElementById('shop-modal').classList.add('hidden');
  document.getElementById('perk-modal').classList.add('hidden');

  const chosenLvl = Math.max(
    1,
    Math.min(
      ReadModels.MetaView.highestLevelUnlocked,
      startLevelNum || ReadModels.MetaView.selectedStartLevel || 1
    )
  );

  EventStore.resetRun(chosenLvl);
  loadDungeon(chosenLvl - 1, 0, true);
}

function toggleEventModelModal() {
  const modal = document.getElementById('em-modal');
  const isHidden = modal.classList.toggle('hidden');
  ReadModels.SessionView.paused = !isHidden;
  updateEventModelUI();
}

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

function bindEvents() {
  window.addEventListener('resize', resizeCanvas);

  window.addEventListener('keydown', e => {
    keys[e.code] = true;
    GamepadController.setInputMode('keyboard');

    const perkModal = document.getElementById('perk-modal');
    if (perkModal && !perkModal.classList.contains('hidden')) {
      if (e.code === 'Digit1') selectPerk(0);
      if (e.code === 'Digit2') selectPerk(1);
      if (e.code === 'Digit3') selectPerk(2);
      return;
    }

    if (e.code === 'KeyE') {
      toggleEventModelModal();
      return;
    }
    if (ReadModels.SessionView.status !== 'PLAYING' || ReadModels.SessionView.paused) return;
    if (e.code === 'Space') { e.preventDefault(); doJump(); }
    if (e.code === 'KeyJ') doClawSwipe();
    if (e.code === 'KeyK') doLasagnaNova();
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyL') doCoffeeDash();
    if (e.code === 'KeyQ' || e.code === 'Digit1') doDrinkPotion();
  });

  window.addEventListener('keyup', e => {
    keys[e.code] = false;
  });

  canvas.addEventListener('mousedown', e => {
    if (typeof TouchControls !== 'undefined' && (TouchControls.enabled || TouchControls.recentlyTouched())) return;
    if (ReadModels.SessionView.status !== 'PLAYING' || ReadModels.SessionView.paused) return;
    if (e.button === 2) {
      doLasagnaNova();
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const sx = (e.clientX - rect.left) - canvas.width / 2 + camX;
    const sy = (e.clientY - rect.top) - canvas.height / 2 + camY;
    const iso = screenToIso(sx, sy);
    if (Math.hypot(iso.x - player.x, iso.y - player.y) < 2.2) {
      doClawSwipe();
    } else {
      player.moveTarget = { x: iso.x, y: iso.y };
    }
  });

  canvas.addEventListener('contextmenu', e => e.preventDefault());

  document.getElementById('start-btn').addEventListener('click', () => startGame());
  document.getElementById('title-shop-btn').addEventListener('click', openShopModal);
  document.getElementById('hud-shop-btn').addEventListener('click', openShopModal);
  document.getElementById('gameover-shop-btn').addEventListener('click', openShopModal);
  document.getElementById('retry-btn').addEventListener('click', () => startGame());
  document.getElementById('victory-shop-btn').addEventListener('click', openShopModal);
  document.getElementById('play-again-btn').addEventListener('click', () => startGame(1));
  document.getElementById('shop-start-btn').addEventListener('click', closeShopAndStart);
  document.getElementById('shop-reset-btn').addEventListener('click', async () => {
    await EventStore.resetSavedProgress();
    showToast('🗑️ Saved coins & upgrades reset in IndexedDB', 'rarity-common');
  });

  document.getElementById('em-btn').addEventListener('click', toggleEventModelModal);
  document.getElementById('em-close-btn').addEventListener('click', toggleEventModelModal);
  document.getElementById('emd-external-btn').addEventListener('click', openInEventModelingAI);
  document.getElementById('emd-modal-link').addEventListener('click', openInEventModelingAI);
  document.getElementById('gamepad-btn').addEventListener('click', () => GamepadController.toggleLayout());

  window.addEventListener('gamepadconnected', e => {
    GamepadController.activeIndex = e.gamepad.index;
    GamepadController.connectedName = e.gamepad.id;
    GamepadController.updateUI(e.gamepad);
    showToast(`🎮 Controller Connected: ${e.gamepad.id.split('(')[0].trim()}`, 'rarity-magic');
  });

  window.addEventListener('gamepaddisconnected', () => {
    const active = GamepadController.getActiveGamepad();
    if (!active) {
      GamepadController.connectedName = '';
      GamepadController.activeIndex = null;
      GamepadController.prevPressed = {};
      GamepadController.moveX = 0;
      GamepadController.moveY = 0;
      GamepadController.aimX = 0;
      GamepadController.aimY = 0;
      GamepadController.updateUI(null);
      GamepadController.setInputMode('keyboard');
      showToast('🎮 Controller disconnected', 'rarity-common');
    }
  });

  document.getElementById('mute-btn').addEventListener('click', () => {
    sfx.muted = !sfx.muted;
    document.getElementById('mute-btn').textContent = sfx.muted ? '🔇 Muted' : '🔊 SFX';
  });

  document.getElementById('btn-claw').addEventListener('click', doClawSwipe);
  document.getElementById('btn-nova').addEventListener('click', doLasagnaNova);
  document.getElementById('btn-jump').addEventListener('click', doJump);
  document.getElementById('btn-dash').addEventListener('click', doCoffeeDash);
  document.getElementById('btn-potion').addEventListener('click', doDrinkPotion);

  ['walk', 'jump', 'swipe', 'slam'].forEach(kind => {
    const inputEl = document.getElementById(`${kind}-sprite-input`);
    if (!inputEl) return;
    inputEl.addEventListener('change', e => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      handleSpriteFile(file, kind);
      e.target.value = '';
    });
  });

  const bindDropzone = (elId, kind, inputId) => {
    const el = document.getElementById(elId);
    if (!el) return;
    el.addEventListener('click', () => document.getElementById(inputId).click());
    ['dragenter', 'dragover'].forEach(ev => el.addEventListener(ev, e => {
      e.preventDefault();
      e.stopPropagation();
      el.classList.add('drag-over');
    }));
    ['dragleave', 'drop'].forEach(ev => el.addEventListener(ev, e => {
      e.preventDefault();
      e.stopPropagation();
      el.classList.remove('drag-over');
    }));
    el.addEventListener('drop', e => {
      if (e.dataTransfer && e.dataTransfer.files) assignDroppedFiles(e.dataTransfer.files, kind);
    });
  };
  bindDropzone('drop-walk', 'walk', 'walk-sprite-input');
  bindDropzone('drop-jump', 'jump', 'jump-sprite-input');
  bindDropzone('drop-swipe', 'swipe', 'swipe-sprite-input');
  bindDropzone('drop-slam', 'slam', 'slam-sprite-input');

  const titleOverlay = document.getElementById('title-overlay');
  ['dragenter', 'dragover'].forEach(ev => titleOverlay.addEventListener(ev, e => e.preventDefault()));
  titleOverlay.addEventListener('drop', e => {
    e.preventDefault();
    if (e.dataTransfer && e.dataTransfer.files) assignDroppedFiles(e.dataTransfer.files, null);
  });

  document.getElementById('clear-cache-btn').addEventListener('click', async () => {
    await SpriteCache.clear();
    Object.values(SPRITE_MAP).forEach(st => {
      st.ready = false;
      st.canvas = null;
      st.status = '⏳';
      st.source = 'none';
    });
    updateSpriteStatusUI();
    loadSpriteFromSrc(WALK_SPRITE_URL, walkSprite, 'http', false);
    loadSpriteFromSrc(JUMP_SPRITE_URL, jumpSprite, 'http', false);
    loadSpriteFromSrc(SWIPE_SPRITE_URL, swipeSprite, 'http', false);
    loadSpriteFromSrc(SLAM_SPRITE_URL, slamSprite, 'http', false);
    showToast('🗑️ Cleared cached overrides & restored default sprites', 'rarity-common');
  });
}

let lastTime = 0;
function gameLoop(ts) {
  const dt = Math.min(0.05, (ts - lastTime) / 1000 || 0.016);
  lastTime = ts;
  const nowSec = ts / 1000;

  GamepadController.poll(dt);
  if (typeof TouchControls !== 'undefined') TouchControls.poll();
  update(dt);
  render(nowSec);
  renderTitleSpritePreviews(nowSec);
  requestAnimationFrame(gameLoop);
}

window.onload = function () {
  resizeCanvas();
  EventStore.initPersistence();
  currentDungeon = generateMultiRoomDungeon(0, 0);
  currentRoom = currentDungeon.rooms[0];
  renderMinimap();
  bindEvents();
  if (typeof TouchControls !== 'undefined') TouchControls.init();
  initSprites();
  updateSpriteStatusUI();
  requestAnimationFrame(gameLoop);
};
