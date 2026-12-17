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
const PLAYER_RADIUS = 0.26;
const PLAYER_SUPPORT_RADIUS = 0.18;
const ENEMY_RADIUS = 0.24;
const ENEMY_SUPPORT_RADIUS = 0.18;
const BOSS_RADIUS = 0.36;
const BOSS_SUPPORT_RADIUS = 0.22;
const VOID_TILE = -1;

let currentDungeon = null;
let currentRoom = null;
let currentLevelIdx = 0;
let currentDungeonIdx = 0;

let particles = [];
let floatingTexts = [];
let shockwaves = [];
let afterimages = [];
let enemyProjectiles = [];
let dangerZones = [];
let weaponDrops = [];
let currentLevelTextures = null;

let camX = 0;
let camY = 0;
let viewW = window.innerWidth;
let viewH = window.innerHeight;
let viewDpr = Math.min(window.devicePixelRatio || 1, 2);
let viewScale = 1;
let viewportCenterX = viewW / 2;
let viewportCenterY = viewH / 2;
let screenShake = 0;
let levelUpTimer = 0;
let pendingPerkDelay = 0;
let roomTransitionCooldown = 0;

const player = {
  x: 9.0, y: 9.0, z: 0,
  vx: 0, vy: 0, vz: 0,
  dirRow: 0, facingAngle: Math.PI / 2, animFrame: 0, animTimer: 0,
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

function getMapWidth() {
  return (currentRoom && currentRoom.width) || ROOM_SIZE;
}

function getMapHeight() {
  return (currentRoom && currentRoom.height) || ROOM_SIZE;
}

function isGateUnlockedAt(tx, ty) {
  if (!currentRoom || !currentRoom.gateCells) return true;
  const gId = currentRoom.gateCells[`${tx},${ty}`];
  if (!gId) return true;
  return ReadModels.QuestView.unlockedGates.includes(gId);
}

function getTile(wx, wy) {
  if (!currentRoom || !currentRoom.map) return VOID_TILE;
  const tx = Math.floor(wx);
  const ty = Math.floor(wy);
  if (ty < 0 || ty >= currentRoom.map.length || tx < 0 || tx >= currentRoom.map[0].length) return VOID_TILE;
  return currentRoom.map[ty][tx];
}

function getFloorZ(wx, wy) {
  const t = getTile(wx, wy);
  if (t === 1) return 26;
  if (t === 6) return 52;
  return 0;
}

function getSupportFloorZ(wx, wy, radius = PLAYER_SUPPORT_RADIUS, feetZ = 0) {
  if (!currentRoom || !currentRoom.map) return 0;
  const w = currentRoom.map[0].length;
  const h = currentRoom.map.length;
  const minTx = Math.floor(wx - radius);
  const maxTx = Math.floor(wx + radius);
  const minTy = Math.floor(wy - radius);
  const maxTy = Math.floor(wy + radius);
  let maxZ = 0;
  for (let ty = minTy; ty <= maxTy; ty++) {
    for (let tx = minTx; tx <= maxTx; tx++) {
      if (tx < 0 || ty < 0 || tx >= w || ty >= h) continue;
      const t = currentRoom.map[ty][tx];
      if (t === 6 && feetZ >= 38) {
        if (52 > maxZ) maxZ = 52;
      } else if (t === 1) {
        if (26 > maxZ) maxZ = 26;
      }
    }
  }
  return maxZ;
}

function canStandAt(wx, wy, wz, radius = PLAYER_RADIUS, avoidHazard = false) {
  if (!currentRoom || !currentRoom.map) return false;
  const w = currentRoom.map[0].length;
  const h = currentRoom.map.length;
  if (wx < 0.35 || wy < 0.35 || wx > w - 0.35 || wy > h - 0.35) return false;
  const minTx = Math.floor(wx - radius);
  const maxTx = Math.floor(wx + radius);
  const minTy = Math.floor(wy - radius);
  const maxTy = Math.floor(wy + radius);
  for (let ty = minTy; ty <= maxTy; ty++) {
    for (let tx = minTx; tx <= maxTx; tx++) {
      if (tx < 0 || ty < 0 || tx >= w || ty >= h) return false;
      const t = currentRoom.map[ty][tx];
      if (t === VOID_TILE || t === 2 || t === 4) return false;
      if (t === 5 && !isGateUnlockedAt(tx, ty)) return false;
      if (avoidHazard && t === 3) return false;
      if (t === 1 && wz < 22) return false;
      if (t === 6 && wz < 48) return false;
    }
  }
  return true;
}

function depenetrateFromSolids(ent, radius) {
  if (!currentRoom || !currentRoom.map) return;
  const w = currentRoom.map[0].length;
  const h = currentRoom.map.length;
  for (let pass = 0; pass < 2; pass++) {
    const minTx = Math.floor(ent.x - radius);
    const maxTx = Math.floor(ent.x + radius);
    const minTy = Math.floor(ent.y - radius);
    const maxTy = Math.floor(ent.y + radius);
    let bestShiftX = 0;
    let bestShiftY = 0;
    let minMag = Infinity;

    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        const outOfBounds = tx < 0 || ty < 0 || tx >= w || ty >= h;
        const t = outOfBounds ? VOID_TILE : currentRoom.map[ty][tx];
        const blocks =
          (t === VOID_TILE || t === 2 || t === 4) ||
          (t === 5 && !isGateUnlockedAt(tx, ty)) ||
          (t === 1 && ent.z < 22) ||
          (t === 6 && ent.z < 48);
        if (!blocks) continue;

        const left = tx - radius - ent.x;
        const right = (tx + 1 + radius) - ent.x;
        const top = ty - radius - ent.y;
        const bottom = (ty + 1 + radius) - ent.y;

        const pushX = Math.abs(left) < Math.abs(right) ? left : right;
        const pushY = Math.abs(top) < Math.abs(bottom) ? top : bottom;
        if (Math.abs(pushX) < Math.abs(pushY)) {
          if (Math.abs(pushX) > 0 && Math.abs(pushX) < minMag) {
            minMag = Math.abs(pushX);
            bestShiftX = pushX + Math.sign(pushX) * 0.002;
            bestShiftY = 0;
          }
        } else {
          if (Math.abs(pushY) > 0 && Math.abs(pushY) < minMag) {
            minMag = Math.abs(pushY);
            bestShiftX = 0;
            bestShiftY = pushY + Math.sign(pushY) * 0.002;
          }
        }
      }
    }

    if (minMag === Infinity) break;
    ent.x = Math.max(0.35, Math.min(w - 0.35, ent.x + bestShiftX));
    ent.y = Math.max(0.35, Math.min(h - 0.35, ent.y + bestShiftY));
  }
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

function getWeaponMods() {
  return typeof WeaponSystem !== 'undefined'
    ? WeaponSystem.computeWeaponModifiers(ReadModels.ArmoryView.equippedWeapon)
    : { dmgMult: 1, speedMult: 1, rangeBonus: 0, cdMult: 1, cleaveArc: 2.2, dashCdMult: 1, dmgTakenMult: 1, hitHeal: 0, slowOnHit: false, slamRadiusBonus: 0, slamHpCost: 0, coinMult: 1, mpMult: 1, hpMult: 1, turnDriftBonus: 0 };
}

function equipOrBagWeapon(weaponObj, equipNow = true) {
  if (!weaponObj) return;
  const arm = ReadModels.ArmoryView;
  if (!arm.bag.some((w) => w.id === weaponObj.id)) {
    if (arm.bag.length >= 4) arm.bag.shift();
    arm.bag.push(weaponObj);
  }
  if (equipNow) {
    CommandHandler.dispatch('EquipWeapon', {
      equipId: `EQ-${Date.now().toString(36)}`,
      weaponId: weaponObj.id,
      slotName: 'MainPaw',
      weaponObj
    });
    sfx.loot();
    showToast(`⚔️ Equipped ${weaponObj.name}!`, 'rarity-rare');
  } else {
    arm.pendingDrop = null;
    showToast(`🎒 Stored ${weaponObj.name} in Armory`, 'rarity-common');
  }
  WeaponSystem.updateArmoryHUD(equipOrBagWeapon);
  updateHUD();
}

function loadDungeon(levelIdx, dungeonIdx, emitStart = false) {
  currentLevelIdx = levelIdx;
  currentDungeonIdx = dungeonIdx;
  currentDungeon = generateMultiRoomDungeon(levelIdx, dungeonIdx);
  currentRoom = currentDungeon.rooms[0];

  // Ensure arrays exist cleanly regardless of level module
  currentRoom.enemies = currentRoom.enemies || [];
  currentRoom.splatDecals = currentRoom.splatDecals || [];
  currentRoom.lootDrops = currentRoom.lootDrops || [];
  currentRoom.mysteryBlocks = currentRoom.mysteryBlocks || [];
  currentRoom.torches = currentRoom.torches || [];
  currentRoom.doors = currentRoom.doors || {};
  currentRoom.npcs = currentRoom.npcs || [];
  currentRoom.quests = currentRoom.quests || [];
  currentRoom.questProps = currentRoom.questProps || [];
  currentRoom.props = currentRoom.props || [];
  currentRoom.sectors = currentRoom.sectors || [];
  currentRoom.gateCells = currentRoom.gateCells || {};

  const lvl = currentDungeon.level;
  const meta = currentDungeon.meta || { num: 1, year: lvl.year, title: lvl.title, quote: lvl.storyQuote };
  if (typeof CartoonTextures !== 'undefined') {
    currentLevelTextures = CartoonTextures.ensureLevelTextures(lvl, TILE_W, TILE_H);
  }

  const sp = currentRoom.spawn || { x: 9.5, y: 9.5 };
  Object.assign(player, {
    x: sp.x, y: sp.y, z: getSupportFloorZ(sp.x, sp.y, PLAYER_SUPPORT_RADIUS, 0),
    vx: 0, vy: 0, vz: 0,
    facingAngle: Math.PI / 2, clawAngle: Math.PI / 2, dirRow: 0,
    jumpsLeft: 2, grounded: true, moveTarget: null
  });
  particles = [];
  floatingTexts = [];
  shockwaves = [];
  afterimages = [];
  enemyProjectiles = [];
  dangerZones = [];
  weaponDrops = currentRoom.weaponDrops || [];
  pendingPerkDelay = 0;
  roomTransitionCooldown = 0.4;

  const p0 = isoToScreen(player.x, player.y, 0);
  camX = p0.x;
  camY = p0.y;

  if (typeof MazeBuilder !== 'undefined') {
    MazeBuilder.updateFog(currentRoom, player.x, player.y, 10);
    ReadModels.ExplorationView.totalWalkable = currentRoom.totalWalkable || 1500;
    ReadModels.ExplorationView.revealedCount = currentRoom.revealedCount || 0;
    ReadModels.ExplorationView.pctRevealed = Math.min(100, Math.round(((currentRoom.revealedCount || 0) / Math.max(1, currentRoom.totalWalkable || 1500)) * 100));
  }

  if (emitStart) {
    CommandHandler.dispatch('StartRun', {
      runId: ReadModels.SessionView.runId,
      levelNum: lvl.num || lvl.id,
      dungeonNum: 1,
      levelTitle: lvl.title,
      chapterTitle: lvl.title,
      comicYear: lvl.year,
      mazeShape: lvl.mazeShape || `${currentRoom.width}x${currentRoom.height}`,
      loreSynopsis: lvl.loreSynopsis || lvl.storyQuote,
      startingSector: currentRoom.name
    });
  } else {
    CommandHandler.dispatch('ExploreSector', {
      sectorId: `SEC-${lvl.num}-START`,
      sectorName: currentRoom.name,
      sectorQuip: lvl.storyQuote,
      revealedTiles: currentRoom.revealedCount || 0
    });
  }

  document.getElementById('quest-tracker')?.classList.remove('hidden');
  document.getElementById('hud-weapon-slot')?.classList.remove('hidden');

  if (typeof DialogQuestSystem !== 'undefined') {
    DialogQuestSystem.focusedQuestId = currentRoom.quests[0] ? currentRoom.quests[0].id : null;
    DialogQuestSystem.renderQuestTracker(currentRoom.quests);
  }
  if (typeof WeaponSystem !== 'undefined') {
    WeaponSystem.updateArmoryHUD(equipOrBagWeapon);
  }

  showToast(`📖 Ch.${lvl.num || lvl.id} (${lvl.year}): ${lvl.title}`, 'rarity-legendary');
  renderMinimap();
}

function enterRoom(targetIdx, enteredFromDir) {
  if (!currentDungeon || !currentDungeon.rooms[targetIdx]) return;
  currentRoom = currentDungeon.rooms[targetIdx];
  currentRoom.visited = true;
  enemyProjectiles = [];
  dangerZones = [];
  particles = [];
  shockwaves = [];
  afterimages = [];
  pendingPerkDelay = 0;
  roomTransitionCooldown = 0.45;

  const mw = getMapWidth();
  const mh = getMapHeight();
  const cx = Math.floor(mw / 2) + 0.5;
  const cy = Math.floor(mh / 2) + 0.5;
  if (enteredFromDir === 'N') { player.x = cx; player.y = 2.6; }
  else if (enteredFromDir === 'S') { player.x = cx; player.y = mh - 2.6; }
  else if (enteredFromDir === 'W') { player.x = 2.6; player.y = cy; }
  else if (enteredFromDir === 'E') { player.x = mw - 2.6; player.y = cy; }
  else if (currentRoom.spawn) { player.x = currentRoom.spawn.x; player.y = currentRoom.spawn.y; }
  else { player.x = cx; player.y = cy; }

  player.z = getSupportFloorZ(player.x, player.y, PLAYER_SUPPORT_RADIUS, 0);
  player.vx = 0;
  player.vy = 0;
  player.vz = 0;
  player.moveTarget = null;
  if (enteredFromDir === 'N') player.facingAngle = Math.PI / 2;
  else if (enteredFromDir === 'S') player.facingAngle = -Math.PI / 2;
  else if (enteredFromDir === 'W') player.facingAngle = 0;
  else if (enteredFromDir === 'E') player.facingAngle = Math.PI;
  player.clawAngle = player.facingAngle;
  const initShift = ((player.facingAngle - Math.PI / 2) + Math.PI * 4) % (Math.PI * 2);
  player.dirRow = Math.round(initShift / (Math.PI / 4)) % 8;

  const p0 = isoToScreen(player.x, player.y, 0);
  camX = p0.x;
  camY = p0.y;

  CommandHandler.dispatch('EnterRoom', {
    runId: ReadModels.SessionView.runId,
    roomNum: (currentRoom.idx || 0) + 1,
    roomName: currentRoom.name,
    roomQuip: currentRoom.quip || ''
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

  const outX = x - player.x;
  const outY = y - player.y;
  const outLen = Math.hypot(outX, outY);
  const baseAng = outLen > 0.08 ? Math.atan2(outY, outX) : Math.random() * Math.PI * 2;
  const spreadAng = baseAng + (Math.random() - 0.5) * 0.9;
  const tossSpd = 1.45 + Math.random() * 0.75;

  currentRoom.lootDrops.push({
    ...item,
    x, y, z: z + 10,
    vx: Math.cos(spreadAng) * tossSpd,
    vy: Math.sin(spreadAng) * tossSpd,
    vz: 265,
    bob: Math.random() * Math.PI * 2,
    age: 0,
    spawnDuration: 0.45,
    pickupDelay: 0.58,
    bounced: false
  });
  spawnParticles(x, y, z + 14, item.color, 12);
}

let activePerkChoices = [];
let selectedPerkIdx = 0;

function grantCombatXP(xp, deferModal = false) {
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
    if (deferModal) {
      pendingPerkDelay = Math.max(pendingPerkDelay, 0.65);
    } else {
      openPerkModal();
    }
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
function spawnWeaponDrop(wx, wy, wz = 0, guaranteedTier = null) {
  if (typeof WeaponSystem === 'undefined') return null;
  const lvlNum = currentLevelIdx + 1;
  const wpn = WeaponSystem.rollWeaponDrop(lvlNum, guaranteedTier);
  const ang = Math.random() * Math.PI * 2;
  const drop = {
    id: wpn.id,
    weaponObj: wpn,
    x: wx,
    y: wy,
    z: Math.max(0, wz + 14),
    vx: Math.cos(ang) * 1.4,
    vy: Math.sin(ang) * 1.4,
    vz: 170,
    bob: Math.random() * 6,
    collected: false,
    age: 0
  };
  weaponDrops.push(drop);
  CommandHandler.dispatch('DropRolledWeapon', {
    weaponId: wpn.id,
    weaponName: wpn.name,
    rarity: wpn.rarity,
    dmgMult: wpn.dmgMult,
    buffName: (wpn.buffs[0] && wpn.buffs[0].label) || 'Balanced',
    debuffName: (wpn.debuffs[0] && wpn.debuffs[0].label) || 'None',
    weaponObj: wpn
  });
  return drop;
}

function checkKillQuestProgress(enemyType) {
  if (!currentRoom || !currentRoom.quests || typeof DialogQuestSystem === 'undefined') return;
  for (const q of currentRoom.quests) {
    if (q.kind === 'kill' && q.targetType === enemyType) {
      DialogQuestSystem.recordProgress(q, 1, `KILL-${enemyType.toUpperCase()}`, currentRoom, {
        onProgressToast: (txt) => showToast(`📜 ${txt}`, 'rarity-rare'),
        onQuestCompleted: (doneQ) => {
          sfx.doorUnlock();
          grantCombatXP(doneQ.xpReward || 80, true);
          spawnParticles(player.x, player.y, player.z + 24, '#fbbf24', 22);
          showToast(`🔓 Quest Complete: ${doneQ.title}! Gate Unsealed!`, 'rarity-legendary');
        }
      });
    }
  }
}

function findNearestInteractable() {
  if (!currentRoom) return null;
  let best = null;
  let bestDist = Infinity;

  for (const npc of (currentRoom.npcs || [])) {
    const d = Math.hypot(npc.x - player.x, npc.y - player.y);
    if (d < 2.5 && d < bestDist) {
      bestDist = d;
      best = { type: 'npc', obj: npc, label: `[F] Talk to ${npc.name}` };
    }
  }
  for (const qp of (currentRoom.questProps || [])) {
    if (qp.collected) continue;
    const d = Math.hypot(qp.x - player.x, qp.y - player.y);
    if (d < 2.0 && d < bestDist) {
      bestDist = d;
      best = { type: 'questProp', obj: qp, label: `[F] Collect ${qp.name}` };
    }
  }
  for (const wd of weaponDrops) {
    if (wd.collected) continue;
    const d = Math.hypot(wd.x - player.x, wd.y - player.y);
    if (d < 1.9 && d < bestDist) {
      bestDist = d;
      best = { type: 'weapon', obj: wd, label: `[E] Inspect ${wd.weaponObj.name}` };
    }
  }
  return best;
}

function openNpcDialog(npc) {
  if (!npc || typeof DialogQuestSystem === 'undefined' || npc._openingDialog) return;
  npc._openingDialog = true;
  npc.hopUntil = performance.now() + 260;
  sfx.coin();
  spawnParticles(npc.x, npc.y, 44, '#fde047', 12);
  spawnFloatingText(npc.x, npc.y, 66, '💬', '#fde047');

  setTimeout(() => {
    npc._openingDialog = false;
    if (ReadModels.SessionView.status !== 'PLAYING') return;
    DialogQuestSystem.startDialog(npc, currentRoom, {
      onQuestAccepted: (q) => {
        sfx.loot();
        showToast(`📜 Accepted Quest: ${q.title}`, 'rarity-rare');
      },
      onQuestCompleted: (q) => {
        sfx.doorUnlock();
        grantCombatXP(q.xpReward || 100, true);
        showToast(`🔓 Completed: ${q.title}!`, 'rarity-legendary');
      }
    });
  }, 140);
}

function collectQuestProp(qp) {
  if (!qp || qp.collected) return;
  qp.collected = true;
  sfx.loot();
  spawnParticles(qp.x, qp.y, 18, '#fbbf24', 18);
  spawnFloatingText(qp.x, qp.y, 44, `${qp.icon || '🔑'} ${qp.name}!`, '#fbbf24');
  const q = currentRoom && currentRoom.quests ? currentRoom.quests.find((x) => x.id === qp.questId) : null;
  if (q && typeof DialogQuestSystem !== 'undefined') {
    DialogQuestSystem.recordProgress(q, 1, qp.tag || 'RELIC', currentRoom, {
      onProgressToast: (txt) => showToast(`📜 ${txt}`, 'rarity-rare'),
      onQuestCompleted: (doneQ) => {
        sfx.doorUnlock();
        grantCombatXP(doneQ.xpReward || 95, true);
        showToast(`🔓 ${doneQ.title} Cleared! Gate Unsealed!`, 'rarity-legendary');
      }
    });
  }
  renderMinimap();
}

function handleWorldInteract() {
  if (typeof DialogQuestSystem !== 'undefined' && ReadModels.DialogView.open) {
    DialogQuestSystem.advance(currentRoom, {
      onQuestAccepted: (q) => showToast(`📜 Accepted Quest: ${q.title}`, 'rarity-rare'),
      onQuestCompleted: (q) => {
        sfx.doorUnlock();
        grantCombatXP(q.xpReward || 100, true);
        showToast(`🔓 ${q.title} Cleared! Gate Unsealed!`, 'rarity-legendary');
      }
    });
    return true;
  }
  const near = findNearestInteractable();
  if (!near) return false;
  if (near.type === 'npc') {
    openNpcDialog(near.obj);
    return true;
  }
  if (near.type === 'questProp') {
    collectQuestProp(near.obj);
    return true;
  }
  if (near.type === 'weapon') {
    near.obj.collected = true;
    ReadModels.ArmoryView.pendingDrop = near.obj.weaponObj;
    WeaponSystem.updateArmoryHUD(equipOrBagWeapon);
    sfx.coin();
    return true;
  }
  return false;
}

function doJump() {
  if (ReadModels.SessionView.status !== 'PLAYING' || ReadModels.SessionView.paused) return;
  if (player.jumpsLeft <= 0) return;
  const fromZ = getSupportFloorZ(player.x, player.y, PLAYER_SUPPORT_RADIUS, player.z);
  const isDouble = !player.grounded;
  const bonus = ReadModels.DungeonHUDView.jumpBonus || 0;
  const velZ = (isDouble ? 360 : 410) + bonus;
  player.vz = velZ;
  player.grounded = false;
  player.jumpsLeft -= 1;
  player.takeoffTimer = 0.055;
  player.landTimer = 0;
  player.squashX = 0.82;
  player.squashY = 1.24;
  CommandHandler.dispatch('JumpPlatform', {
    tierFromZ: fromZ,
    tierToZ: fromZ >= 26 ? 52 : 26,
    jumpVelZ: Math.round((velZ / 50) * 10) / 10
  });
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
  const wMods = getWeaponMods();
  player.clawCd = 0.36 * (ReadModels.DungeonHUDView.clawCdMult || 1) * (wMods.cdMult || 1);
  player.swipeTimer = 0.34;
  player.swipeHitDone = false;
  player.squashX = 1.18;
  player.squashY = 0.88;
  sfx.slash();
}

function executeClawSwipeHit() {
  if (!currentRoom) return;
  const h = ReadModels.DungeonHUDView;
  const wMods = getWeaponMods();
  const dmg = Math.round(h.atk * (wMods.dmgMult || 1));
  const reach = 2.45 + (wMods.rangeBonus || 0);
  let hitAny = false;

  currentRoom.enemies.forEach(e => {
    const d = Math.hypot(e.x - player.x, e.y - player.y);
    if (d < reach && Math.abs(e.z - player.z) < 44) {
      hitAny = true;
      damageEnemy(e, dmg, false);
      if (wMods.slowOnHit) e.slowTimer = 2.2;
      if (wMods.hitHeal > 0) h.hp = Math.min(h.maxHp, h.hp + wMods.hitHeal);
    }
  });

  if (currentRoom.boss && currentRoom.boss.hp > 0 && Math.hypot(currentRoom.boss.x - player.x, currentRoom.boss.y - player.y) < reach + 0.65) {
    hitAny = true;
    damageBoss(dmg);
    if (wMods.hitHeal > 0) h.hp = Math.min(h.maxHp, h.hp + wMods.hitHeal);
  }

  if (hitAny) {
    screenShake = Math.max(screenShake, 0.12);
    GamepadController.rumble(55, 0.35, 0.15);
  }
}

function doLasagnaNova() {
  if (ReadModels.SessionView.status !== 'PLAYING' || ReadModels.SessionView.paused) return;
  if (player.novaCd > 0 || player.slamTimer > 0) return;
  const wMods = getWeaponMods();
  if (ReadModels.DungeonHUDView.mp < 25) {
    spawnFloatingText(player.x, player.y, player.z + 55, 'LOW NAP MANA!', '#fca5a5');
    return;
  }
  ReadModels.DungeonHUDView.mp -= 25;
  if (wMods.slamHpCost > 0 && ReadModels.DungeonHUDView.hp > wMods.slamHpCost + 1) {
    ReadModels.DungeonHUDView.hp -= wMods.slamHpCost;
    spawnFloatingText(player.x, player.y, player.z + 72, `-${wMods.slamHpCost} Heartburn`, '#f87171');
  }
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
  const wMods = getWeaponMods();
  const radius = 4.4 + (h.slamRadiusBonus || 0) + (wMods.slamRadiusBonus || 0);
  const floorZ = getSupportFloorZ(player.x, player.y, 0.16, player.z);
  shockwaves.push({ x: player.x, y: player.y, z: floorZ + 4, r: 0.4, maxR: radius, friendly: true, color: '#dc2626', style: 'splat' });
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

  const dmg = Math.round(h.atk * 1.85 * (h.slamMult || 1) * (wMods.dmgMult || 1));
  currentRoom.enemies.forEach(e => {
    if (e.dying) return;
    const dx = e.x - player.x;
    const dy = e.y - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist < radius + 0.1) {
      if (dist > 0.1) {
        const nx = e.x + (dx / dist) * 1.25;
        const ny = e.y + (dy / dist) * 1.25;
        if (canStandAt(nx, e.y, e.z, ENEMY_RADIUS, true)) e.x = nx;
        if (canStandAt(e.x, ny, e.z, ENEMY_RADIUS, true)) e.y = ny;
      }
      e.vz = 190;
      damageEnemy(e, dmg, true);
      if (wMods.slowOnHit) e.slowTimer = 2.6;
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
  const wMods = getWeaponMods();
  ReadModels.DungeonHUDView.mp -= 15;
  player.dashCd = 1.35 * (ReadModels.DungeonHUDView.dashCdMult || 1) * (wMods.dashCdMult || 1);
  player.dashTimer = 0.22;
  player.invuln = Math.max(player.invuln, 0.26);
  CommandHandler.dispatch('DashAcrossGap', {
    dashDirX: Math.round(Math.cos(player.facingAngle) * 100) / 100,
    dashDirY: Math.round(Math.sin(player.facingAngle) * 100) / 100,
    invulnMs: 260
  });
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
  if (e.hp <= 0 || e.dying) return;
  const h = ReadModels.DungeonHUDView;
  const wMods = getWeaponMods();
  let mult = e.isElite ? (h.bossDmgMult || 1) : 1;

  // Shielded knights resist frontal hits unless stomped, slammed, or mid-recovery
  if (e.shielded && !isStomp && e.aiState !== 'RECOVER') {
    const toPlayerX = player.x - e.x;
    const toPlayerY = player.y - e.y;
    const dot = toPlayerX * (e.facingX || 0) + toPlayerY * (e.facingY || 1);
    if (dot > 0) {
      mult *= 0.4;
      spawnFloatingText(e.x, e.y, e.z + 58, 'SHIELDED!', '#94a3b8');
    }
  }

  const dmg = Math.max(1, Math.round(rawDmg * mult));
  e.hp -= dmg;
  e.hitFlash = 0.18;
  spawnFloatingText(e.x, e.y, e.z + 44, `-${dmg}`, isStomp ? '#fde047' : '#fca5a5');
  spawnParticles(e.x, e.y, e.z + 20, e.color || '#ef4444', 9);

  if (e.hp <= 0) {
    const coins = Math.round(e.coins * (h.coinMult || 1) * (wMods.coinMult || 1));
    const dx = e.x - player.x;
    const dy = e.y - player.y;
    const dLen = Math.hypot(dx, dy) || 1;

    e.hp = 0;
    e.dying = true;
    e.deathTimer = 0;
    e.deathDuration = e.isElite ? 0.68 : 0.52;
    e.deathStyle = isStomp ? 'pancake' : 'tumble';
    e.deathVx = (dx / dLen) * (isStomp ? 0.9 : 2.6);
    e.deathVy = (dy / dLen) * (isStomp ? 0.9 : 2.6);
    e.vz = isStomp ? 45 : 210;
    e.deathSpin = (Math.random() < 0.5 ? -1 : 1) * (isStomp ? 1.8 : 7.5);
    e.pendingCoins = coins;
    e.pendingXp = e.xp;

    spawnFloatingText(e.x, e.y, e.z + 52, isStomp ? 'SQUISH!' : 'KO!', '#fde047');
    spawnParticles(e.x, e.y, e.z + 18, e.color || '#ef4444', 12);
    checkKillQuestProgress(e.type);

    if (e.isElite || Math.random() < 0.36) {
      spawnWeaponDrop(e.x, e.y, e.z, e.isElite ? 'Rare' : null);
    }

    CommandHandler.dispatch('DefeatEnemy', {
      runId: ReadModels.SessionView.runId,
      enemyId: e.id,
      enemyName: e.name,
      xpAwarded: e.xp,
      coinsDropped: coins
    });
  }
}

function damageBoss(rawDmg) {
  const b = currentRoom && currentRoom.boss;
  if (!b || b.hp <= 0 || b.dying) return;
  const h = ReadModels.DungeonHUDView;
  const dmg = Math.round(rawDmg * (h.bossDmgMult || 1));
  b.hp = Math.max(0, b.hp - dmg);
  b.hitFlash = 0.18;
  spawnFloatingText(b.x, b.y, b.z + 68, `-${dmg}`, '#fde047');
  spawnParticles(b.x, b.y, b.z + 32, '#ef4444', 12);

  // 3-Phase Boss Escalation
  const hpRatio = b.hp / b.maxHp;
  if (b.phase === 1 && hpRatio <= 0.7 && b.hp > 0) {
    b.phase = 2;
    b.speed *= 1.24;
    shockwaves.push({ x: b.x, y: b.y, z: b.z + 6, r: 0.4, maxR: 5.5, friendly: false, color: '#f97316' });
    spawnFloatingText(b.x, b.y, b.z + 90, 'PHASE 2: ANGRY!', '#f97316');
    const guardType = currentLevelIdx === 0 ? 'scale' : currentLevelIdx === 1 ? 'mailman' : currentLevelIdx === 2 ? 'raisin' : 'skeleton';
    if (currentRoom.enemies) {
      currentRoom.enemies.push(makeDungeonEnemy(guardType, b.x - 2.2, b.y + 1.5, currentLevelIdx + 1));
      currentRoom.enemies.push(makeDungeonEnemy(guardType, b.x + 2.2, b.y + 1.5, currentLevelIdx + 1));
    }
  } else if (b.phase === 2 && hpRatio <= 0.35 && b.hp > 0) {
    b.phase = 3;
    b.speed *= 1.25;
    shockwaves.push({ x: b.x, y: b.y, z: b.z + 6, r: 0.5, maxR: 6.5, friendly: false, color: '#ef4444' });
    spawnFloatingText(b.x, b.y, b.z + 94, 'PHASE 3: FERAL MONDAY!', '#ef4444');
  }

  if (b.hp <= 0) {
    b.dying = true;
    b.deathTimer = 0;
    b.deathDuration = 1.15;
    b.deathBurstTimer = 0;
    b.hitFlash = 0.25;
    b.vz = 220;
    screenShake = 0.5;
    sfx.victory();
    GamepadController.rumble(260, 0.65, 0.85);
    spawnFloatingText(b.x, b.y, b.z + 82, 'DEFEATED!', '#fde047');
    spawnWeaponDrop(b.x, b.y, b.z, currentLevelIdx >= 2 ? 'Legendary' : 'Epic');
  }
}

function hurtPlayer(dmg) {
  if (player.invuln > 0 || ReadModels.SessionView.status !== 'PLAYING') return;
  const h = ReadModels.DungeonHUDView;
  const wMods = getWeaponMods();
  const finalDmg = Math.max(1, Math.round(dmg * (wMods.dmgTakenMult || 1)));
  h.hp = Math.max(0, h.hp - finalDmg);
  h.combo = 0;
  player.invuln = 0.72;
  screenShake = 0.22;
  sfx.hurt();
  GamepadController.rumble(140, 0.5, 0.7);
  spawnFloatingText(player.x, player.y, player.z + 52, `-${finalDmg}`, '#ef4444');
  if (h.hp <= 0) {
    finishRun('DEFEAT', true);
  }
}

function finishRun(outcome, showOverlay = true) {
  if (ReadModels.SessionView.status !== 'PLAYING') return;
  pendingPerkDelay = 0;
  const coins = ReadModels.InventoryView.runCoins || 0;
  ReadModels.SessionView.status = outcome;

  document.getElementById('quest-tracker')?.classList.add('hidden');
  document.getElementById('hud-weapon-slot')?.classList.add('hidden');
  document.getElementById('weapon-pickup-bar')?.classList.add('hidden');
  document.getElementById('interact-prompt-btn')?.classList.add('hidden');

  CommandHandler.dispatch('EndRun', {
    runId: ReadModels.SessionView.runId,
    outcome,
    finalCoins: coins
  });

  if (!showOverlay) return;
  const v = ReadModels.VictoryView;
  const h = ReadModels.DungeonHUDView;
  if (outcome === 'VICTORY') {
    document.getElementById('victory-stats').textContent =
      `Conquered Ch.${currentLevelIdx + 1} in ${v.durationSec}s! • Run Level ${h.lvl} • Kills: ${v.enemiesDefeated} • Banked +${coins} 🪙 (Total: ${ReadModels.MetaView.bankedCoins} 🪙)`;
    document.getElementById('victory-overlay').classList.remove('hidden');
  } else {
    document.getElementById('gameover-stats').textContent =
      `Fell in Ch.${currentLevelIdx + 1} • Run Level ${h.lvl} • Kills: ${v.enemiesDefeated} • Banked +${coins} 🪙 (Wallet: ${ReadModels.MetaView.bankedCoins} 🪙)`;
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
  if (pendingPerkDelay > 0) {
    pendingPerkDelay -= dt;
    if (pendingPerkDelay <= 0) {
      pendingPerkDelay = 0;
      openPerkModal();
      return;
    }
  }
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

  const wMods = getWeaponMods();
  const moveMult = (player.slamTimer > 0 ? 0.2 : (player.swipeTimer > 0 ? 0.6 : 1)) * (wMods.speedMult || 1);
  let targetVx = 0;
  let targetVy = 0;
  let hasInput = false;

  if (inputMag > 0) {
    player.moveTarget = null;
    const wxDir = sxIn + syIn;
    const wyDir = syIn - sxIn;
    const wLen = Math.hypot(wxDir, wyDir) || 1;
    const spd = h.speed * inputMag * (player.dashTimer > 0 ? 2.4 : 1) * moveMult;
    targetVx = (wxDir / wLen) * spd;
    targetVy = (wyDir / wLen) * spd;
    hasInput = true;
  } else if (player.moveTarget) {
    const dx = player.moveTarget.x - player.x;
    const dy = player.moveTarget.y - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.22) {
      player.moveTarget = null;
    } else {
      const arrivalRamp = Math.min(1, dist / 0.6);
      const spd = h.speed * arrivalRamp * (player.dashTimer > 0 ? 2.4 : 1) * moveMult;
      targetVx = (dx / dist) * spd;
      targetVy = (dy / dist) * spd;
      hasInput = true;
    }
  }

  // Frame-rate-independent velocity inertia (modulated by heavy weapon turnDriftBonus)
  const driftDamp = Math.max(0.45, 1 - (wMods.turnDriftBonus || 0) * 1.4);
  if (hasInput) {
    const accelRate = (player.dashTimer > 0 ? 28 : (player.grounded ? 15 : 10)) * driftDamp;
    const blend = 1 - Math.exp(-accelRate * dt);
    player.vx += (targetVx - player.vx) * blend;
    player.vy += (targetVy - player.vy) * blend;
    CommandHandler.dispatch('SteerGarfield', {
      moveInputX: Math.round(sxIn * 100) / 100,
      moveInputY: Math.round(syIn * 100) / 100,
      turnDrag: Math.round((1 / accelRate) * 100) / 100,
      surfaceFloorZ: Math.round(player.z)
    });
  } else {
    const decelRate = (player.grounded ? 13 : 6) * driftDamp;
    const decay = Math.exp(-decelRate * dt);
    player.vx *= decay;
    player.vy *= decay;
    if (Math.hypot(player.vx, player.vy) < 0.08) {
      player.vx = 0;
      player.vy = 0;
    }
  }

  const screenVx = (player.vx - player.vy) * (TILE_W / 2);
  const screenVy = (player.vx + player.vy) * (TILE_H / 2);
  const isMoving = Math.hypot(screenVx, screenVy) > 8;
  const aimMag = Math.hypot(GamepadController.aimX, GamepadController.aimY);

  let targetAng = null;
  if (aimMag > 0.35 && (!isMoving || player.swipeTimer > 0)) {
    targetAng = Math.atan2(GamepadController.aimY, GamepadController.aimX);
  } else if (isMoving) {
    targetAng = Math.atan2(screenVy, screenVx);
  }

  if (targetAng !== null) {
    const cur = player.facingAngle !== undefined ? player.facingAngle : targetAng;
    const diff = ((targetAng - cur + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    const maxTurn = 18 * dt;
    player.facingAngle = Math.abs(diff) <= maxTurn ? targetAng : cur + Math.sign(diff) * maxTurn;
    player.clawAngle = player.facingAngle;
    const shifted = ((player.facingAngle - Math.PI / 2) + Math.PI * 4) % (Math.PI * 2);
    player.dirRow = Math.round(shifted / (Math.PI / 4)) % 8;
  }

  if (isMoving) {
    const speedRatio = Math.hypot(player.vx, player.vy) / Math.max(1, h.speed);
    player.animTimer += dt * 11 * Math.max(0.45, Math.min(1.25, speedRatio));
    if (player.animTimer >= 1) {
      player.animTimer -= 1;
      player.animFrame = (player.animFrame + 1) % 8;
    }
  } else {
    player.animFrame = 0;
  }

  // Horizontal movement & multi-tile/VOID/gate collision
  const mw = getMapWidth();
  const mh = getMapHeight();
  const nextX = Math.max(0.35, Math.min(mw - 0.35, player.x + player.vx * dt));
  if (canStandAt(nextX, player.y, player.z, PLAYER_RADIUS)) {
    player.x = nextX;
  } else {
    player.vx = 0;
  }
  const nextY = Math.max(0.35, Math.min(mh - 0.35, player.y + player.vy * dt));
  if (canStandAt(player.x, nextY, player.z, PLAYER_RADIUS)) {
    player.y = nextY;
  } else {
    player.vy = 0;
  }

  // Vertical gravity with 2-tier Z platform support
  player.vz -= 1040 * dt;
  player.z += player.vz * dt;
  const floorZ = getSupportFloorZ(player.x, player.y, PLAYER_SUPPORT_RADIUS, player.z);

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
      hurtPlayer(15 + currentLevelIdx * 6);
      player.vz = 300;
      player.grounded = false;
    }
  } else {
    player.grounded = false;
  }
  depenetrateFromSolids(player, PLAYER_RADIUS);

  // Fog-of-War & Sector Exploration
  if (typeof MazeBuilder !== 'undefined' && currentRoom.fog) {
    const newTiles = MazeBuilder.updateFog(currentRoom, player.x, player.y, 10);
    if (newTiles > 0) {
      ReadModels.ExplorationView.revealedCount = currentRoom.revealedCount || 0;
      ReadModels.ExplorationView.pctRevealed = Math.min(100, Math.round(((currentRoom.revealedCount || 0) / Math.max(1, currentRoom.totalWalkable || 1500)) * 100));
    }
    if (currentRoom.sectors) {
      for (const sec of currentRoom.sectors) {
        if (Math.hypot(player.x - sec.x, player.y - sec.y) <= (sec.r || 8)) {
          if (ReadModels.ExplorationView.currentSectorId !== sec.id) {
            const firstVisit = !ReadModels.ExplorationView.visitedSectors.includes(sec.id);
            CommandHandler.dispatch('ExploreSector', {
              sectorId: sec.id,
              sectorName: sec.name,
              sectorQuip: sec.quip,
              revealedTiles: currentRoom.revealedCount || 0
            });
            if (firstVisit) showToast(`🗺️ Sector: ${sec.name}`, 'rarity-magic');
          }
          break;
        }
      }
    }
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
        if (Math.random() < 0.35) spawnWeaponDrop(b.x, b.y, b.z + 16);
      }
    }
  });

  // Enemies update + Death animation + Ranged projectiles + Mario Head-Stomp
  for (let i = currentRoom.enemies.length - 1; i >= 0; i--) {
    const e = currentRoom.enemies[i];
    if (e.dying) {
      e.deathTimer = (e.deathTimer || 0) + dt;
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
      const damp = Math.exp(-3.5 * dt);
      e.deathVx = (e.deathVx || 0) * damp;
      e.deathVy = (e.deathVy || 0) * damp;
      const nx = e.x + e.deathVx * dt;
      const ny = e.y + e.deathVy * dt;
      if (canStandAt(nx, e.y, e.z, ENEMY_RADIUS, false)) e.x = nx;
      if (canStandAt(e.x, ny, e.z, ENEMY_RADIUS, false)) e.y = ny;

      e.vz -= 900 * dt;
      e.z += e.vz * dt;
      const efz = getSupportFloorZ(e.x, e.y, ENEMY_SUPPORT_RADIUS, e.z);
      if (e.z < efz) { e.z = efz; e.vz = 0; }

      if (e.deathTimer >= (e.deathDuration || 0.52)) {
        spawnParticles(e.x, e.y, e.z + 20, '#fde047', 14);
        spawnParticles(e.x, e.y, e.z + 18, e.color || '#ef4444', 10);
        spawnFloatingText(e.x, e.y, e.z + 62, `+${e.pendingCoins || 0} 🪙`, '#fde047');
        spawnLoot(e.x, e.y, e.z, e.isElite);
        grantCombatXP(e.pendingXp !== undefined ? e.pendingXp : e.xp, true);
        currentRoom.enemies.splice(i, 1);
      }
      continue;
    }

    if (e.hp <= 0) {
      currentRoom.enemies.splice(i, 1);
      continue;
    }
    if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
    if (e.atkCd > 0) e.atkCd = Math.max(0, e.atkCd - dt);
    if (e.projCd > 0) e.projCd = Math.max(0, e.projCd - dt);
    if (e.slowTimer > 0) e.slowTimer = Math.max(0, e.slowTimer - dt);
    if (e.attackAnimTimer > 0) e.attackAnimTimer = Math.max(0, e.attackAnimTimer - dt);

    e.vz -= 900 * dt;
    e.z += e.vz * dt;
    const efz = getSupportFloorZ(e.x, e.y, ENEMY_SUPPORT_RADIUS, e.z);
    if (e.z < efz) { e.z = efz; e.vz = 0; }
    depenetrateFromSolids(e, ENEMY_RADIUS);

    const dx = player.x - e.x;
    const dy = player.y - e.y;
    const dist = Math.hypot(dx, dy) || 0.001;
    const eSheet = e.charKey ? CHAR_SPRITES[e.charKey] : null;
    const eRows = eSheet ? eSheet.rows : 8;
    const eCols = eSheet ? eSheet.cols : 8;
    const speedFactor = (e.slowTimer > 0 ? 0.55 : 1.0) * (e.speed || 2.1);

    // 5-State Tactical Enemy AI: PATROL -> AGGRO -> TELEGRAPH -> EXECUTE -> RECOVER
    e.aiTimer = (e.aiTimer || 0) - dt;
    const aggroR = e.aggroDist || 7.2;

    if (e.aiState === 'PATROL') {
      e.patrolAngle = (e.patrolAngle || 0) + dt * 0.9;
      const tx = (e.homeX || e.x) + Math.cos(e.patrolAngle) * 1.8;
      const ty = (e.homeY || e.y) + Math.sin(e.patrolAngle) * 1.8;
      const px = tx - e.x;
      const py = ty - e.y;
      const pd = Math.hypot(px, py) || 1;
      if (pd > 0.25) {
        const vx = (px / pd) * speedFactor * 0.45;
        const vy = (py / pd) * speedFactor * 0.45;
        if (canStandAt(e.x + vx * dt, e.y, e.z, ENEMY_RADIUS, true)) e.x += vx * dt;
        if (canStandAt(e.x, e.y + vy * dt, e.z, ENEMY_RADIUS, true)) e.y += vy * dt;
        e.facingRow = getCharacterRowFromScreenVec((vx - vy) * (TILE_W / 2), (vx + vy) * (TILE_H / 2), eRows);
        e.animTimer += dt * 4.5;
      }
      if (dist < aggroR) {
        e.aiState = 'AGGRO';
        e.aiTimer = 0.55 + Math.random() * 0.45;
      }
    } else if (e.aiState === 'AGGRO') {
      if (dist > aggroR * 1.7) {
        e.aiState = 'PATROL';
      } else {
        e.facingX = dx / dist;
        e.facingY = dy / dist;
        let moveScale = 1.0;
        let strafe = 0;
        if (e.archetype === 'artillery') {
          moveScale = dist < 3.6 ? -0.5 : (dist > 5.4 ? 0.9 : 0.15);
          strafe = 0.45;
        } else if (e.archetype === 'leaper') {
          strafe = 0.55;
        }
        const mvx = (e.facingX * moveScale - e.facingY * strafe) * speedFactor;
        const mvy = (e.facingY * moveScale + e.facingX * strafe) * speedFactor;
        if (canStandAt(e.x + mvx * dt, e.y, e.z, ENEMY_RADIUS, true)) e.x += mvx * dt;
        if (canStandAt(e.x, e.y + mvy * dt, e.z, ENEMY_RADIUS, true)) e.y += mvy * dt;
        e.facingRow = getCharacterRowFromScreenVec((mvx - mvy) * (TILE_W / 2), (mvx + mvy) * (TILE_H / 2), eRows);
        e.animTimer += dt * (eCols >= 8 ? 9.5 : 6.5);

        const triggerRange = e.archetype === 'artillery' || e.archetype === 'blink_caster' ? 6.8 : 4.2;
        if (dist <= triggerRange && e.aiTimer <= 0) {
          e.aiState = 'TELEGRAPH';
          e.aiTimer = e.windupSec || 0.65;
          e.teleDirX = dx / dist;
          e.teleDirY = dy / dist;
          e.teleTargetX = player.x;
          e.teleTargetY = player.y;
          e.teleLogged = false;

          dangerZones.push({
            shape: e.strikeShape || 'ChargeLine',
            x: e.x, y: e.y,
            tx: player.x, ty: player.y,
            dirX: e.teleDirX, dirY: e.teleDirY,
            r: e.archetype === 'leaper' || e.archetype === 'blink_caster' ? 1.85 : 3.4,
            life: e.aiTimer,
            maxLife: e.aiTimer
          });
          CommandHandler.dispatch('TelegraphEnemyAttack', {
            teleId: `TEL-${Date.now().toString(36)}`,
            enemyId: e.id,
            aiMode: 'TELEGRAPH',
            windupMs: Math.round((e.aiTimer || 0.65) * 1000),
            strikeShape: e.strikeShape || 'ChargeLine'
          });
        }
      }
    } else if (e.aiState === 'TELEGRAPH') {
      e.facingRow = getCharacterRowFromScreenVec(((e.teleDirX || dx) - (e.teleDirY || dy)) * (TILE_W / 2), ((e.teleDirX || dx) + (e.teleDirY || dy)) * (TILE_H / 2), eRows);
      if (e.aiTimer <= 0) {
        e.aiState = 'EXECUTE';
        e.attackAnimTimer = 0.35;
        if (e.archetype === 'charger' || e.archetype === 'shielded') {
          e.aiTimer = 0.32;
        } else if (e.archetype === 'leaper') {
          e.vz = 260;
          e.aiTimer = 0.38;
        } else if (e.archetype === 'artillery') {
          const baseAng = Math.atan2(e.teleDirY, e.teleDirX);
          const spd = 5.2 + currentLevelIdx * 0.55;
          [-0.24, 0, 0.24].forEach((off) => {
            enemyProjectiles.push({
              x: e.x, y: e.y, z: e.z + 18,
              vx: Math.cos(baseAng + off) * spd, vy: Math.sin(baseAng + off) * spd,
              dmg: e.dmg, icon: e.projIcon || '💥', color: e.projColor || '#ef4444', life: 2.5
            });
          });
          e.aiState = 'RECOVER';
          e.aiTimer = 0.95;
        } else if (e.archetype === 'blink_caster') {
          // Detonate AoE rune ring at teleTarget
          shockwaves.push({ x: e.teleTargetX, y: e.teleTargetY, z: 4, r: 0.3, maxR: 2.0, friendly: false, color: '#a855f7' });
          if (Math.hypot(player.x - e.teleTargetX, player.y - e.teleTargetY) < 1.95 && player.z < 22) {
            hurtPlayer(Math.round(e.dmg * 1.1));
          }
          // Blink slightly
          const bx = e.x + (Math.random() - 0.5) * 4.0;
          const by = e.y + (Math.random() - 0.5) * 4.0;
          if (canStandAt(bx, by, 0, ENEMY_RADIUS, true)) { e.x = bx; e.y = by; }
          e.aiState = 'RECOVER';
          e.aiTimer = 0.85;
        }
      }
    } else if (e.aiState === 'EXECUTE') {
      const lungeSpd = speedFactor * 3.1;
      const vx = (e.teleDirX || 0) * lungeSpd;
      const vy = (e.teleDirY || 0) * lungeSpd;
      if (canStandAt(e.x + vx * dt, e.y, e.z, ENEMY_RADIUS, true)) e.x += vx * dt;
      if (canStandAt(e.x, e.y + vy * dt, e.z, ENEMY_RADIUS, true)) e.y += vy * dt;
      e.animTimer += dt * 14;
      if (dist < 1.05 && Math.abs(player.z - e.z) < 24 && e.atkCd <= 0) {
        e.atkCd = 0.8;
        hurtPlayer(Math.round(e.dmg * 1.15));
      }
      if (e.aiTimer <= 0) {
        if (e.archetype === 'leaper' && dist < 1.95 && player.z - e.z < 18) {
          hurtPlayer(e.dmg);
        }
        e.aiState = 'RECOVER';
        e.aiTimer = 0.85;
      }
    } else {
      // RECOVER pause before next cycle
      if (e.aiTimer <= 0) {
        e.aiState = dist < aggroR * 1.4 ? 'AGGRO' : 'PATROL';
        e.aiTimer = 0.4;
      }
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

  // Boss update + 3-Phase AI + Death Transition
  const boss = currentRoom.boss;
  if (boss && boss.dying) {
    boss.deathTimer = (boss.deathTimer || 0) + dt;
    if (boss.hitFlash > 0) boss.hitFlash = Math.max(0, boss.hitFlash - dt);
    boss.vz = (boss.vz || 0) - 900 * dt;
    boss.z += boss.vz * dt;
    const bfz = getSupportFloorZ(boss.x, boss.y, BOSS_SUPPORT_RADIUS, boss.z);
    if (boss.z < bfz) { boss.z = bfz; boss.vz = 0; }

    boss.deathBurstTimer = (boss.deathBurstTimer || 0) - dt;
    if (boss.deathBurstTimer <= 0) {
      boss.deathBurstTimer = 0.16;
      screenShake = Math.max(screenShake, 0.18);
      spawnParticles(
        boss.x + (Math.random() - 0.5) * 0.9,
        boss.y + (Math.random() - 0.5) * 0.9,
        boss.z + 32,
        Math.random() < 0.5 ? '#fde047' : '#ef4444',
        12
      );
    }

    if (boss.deathTimer >= (boss.deathDuration || 1.15) && !boss.deathHandled) {
      boss.deathHandled = true;
      boss.dying = false;
      screenShake = 0.45;
      spawnParticles(boss.x, boss.y, boss.z + 30, '#fde047', 40);
      spawnLoot(boss.x, boss.y, boss.z, true);

      // Auto-complete chapter Boss quest if present
      if (currentRoom.quests && typeof DialogQuestSystem !== 'undefined') {
        const bq = currentRoom.quests.find((q) => q.kind === 'boss');
        if (bq) DialogQuestSystem.completeQuest(bq, currentRoom, {});
      }

      const coins = Math.round(boss.coins * (h.coinMult || 1));
      CommandHandler.dispatch('DefeatLevelBoss', {
        runId: ReadModels.SessionView.runId,
        bossId: boss.id || `BOSS-${currentLevelIdx + 1}`,
        chapterCleared: currentLevelIdx + 1,
        levelNum: currentLevelIdx + 1,
        bossName: boss.name,
        bossPhase: boss.phase || 3,
        xpAwarded: boss.xp,
        coinsDropped: coins
      });
      spawnFloatingText(boss.x, boss.y, boss.z + 72, `+${coins} 🪙`, '#fde047');
      grantCombatXP(boss.xp, true);

      const nextLvl = currentLevelIdx + 2;
      if (nextLvl <= LEVELS.length && window.LEVEL_DEFINITIONS[nextLvl]) {
        showToast(`🏆 ${boss.name} Vanquished! Advancing to Ch.${nextLvl}!`, 'rarity-legendary');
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
  } else if (boss && boss.hp > 0) {
    const bDist = Math.hypot(player.x - boss.x, player.y - boss.y);
    if (bDist < 13) boss.active = true;
    if (boss.hitFlash > 0) boss.hitFlash = Math.max(0, boss.hitFlash - dt);
    if (boss.attackAnimTimer > 0) boss.attackAnimTimer = Math.max(0, boss.attackAnimTimer - dt);

    boss.vz = (boss.vz || 0) - 900 * dt;
    boss.z += boss.vz * dt;
    const bfz = getSupportFloorZ(boss.x, boss.y, BOSS_SUPPORT_RADIUS, boss.z);
    if (boss.z < bfz) { boss.z = bfz; boss.vz = 0; }
    depenetrateFromSolids(boss, BOSS_RADIUS);

    if (boss.active) {
      const dx = player.x - boss.x;
      const dy = player.y - boss.y;
      const bSheet = CHAR_SPRITES[boss.charKey];
      const bRows = bSheet ? bSheet.rows : 8;
      const bCols = bSheet ? bSheet.cols : 8;
      if (bDist > 1.45) {
        const vx = (dx / bDist) * boss.speed;
        const vy = (dy / bDist) * boss.speed;
        const nx = boss.x + vx * dt;
        const ny = boss.y + vy * dt;
        if (canStandAt(nx, boss.y, boss.z, BOSS_RADIUS, true)) boss.x = nx;
        if (canStandAt(boss.x, ny, boss.z, BOSS_RADIUS, true)) boss.y = ny;
        boss.facingRow = getCharacterRowFromScreenVec((vx - vy) * (TILE_W / 2), (vx + vy) * (TILE_H / 2), bRows);
        boss.animTimer += dt * (bCols >= 8 ? 9 : 6.5);
      }

      boss.projCd -= dt;
      if (boss.projCd <= 0) {
        const phase = boss.phase || 1;
        boss.projCd = Math.max(0.85, (2.2 - currentLevelIdx * 0.2) - (phase - 1) * 0.35);
        boss.attackAnimTimer = 0.35;
        boss.facingRow = getCharacterRowFromScreenVec((dx - dy) * (TILE_W / 2), (dx + dy) * (TILE_H / 2), bRows);
        const spd = 5.2 + currentLevelIdx * 0.5 + (phase - 1) * 0.8;
        const baseAng = Math.atan2(dy, dx);
        const fan = phase === 1 ? [-0.22, 0, 0.22] : phase === 2 ? [-0.4, -0.2, 0, 0.2, 0.4] : [-0.6, -0.3, 0, 0.3, 0.6, Math.PI, Math.PI * 0.5, -Math.PI * 0.5];
        fan.forEach(offset => {
          enemyProjectiles.push({
            x: boss.x, y: boss.y, z: boss.z + 22,
            vx: Math.cos(baseAng + offset) * spd,
            vy: Math.sin(baseAng + offset) * spd,
            dmg: Math.round(boss.dmg * 0.85),
            icon: boss.projIcon || '⚡',
            color: boss.projColor || '#ef4444',
            life: 2.8
          });
        });
      }

      boss.slamCd -= dt;
      if (boss.slamCd <= 0) {
        const phase = boss.phase || 1;
        boss.slamCd = Math.max(1.8, (3.6 - currentLevelIdx * 0.25) - (phase - 1) * 0.45);
        boss.attackAnimTimer = 0.45;
        dangerZones.push({ shape: 'BlastRing', x: boss.x, y: boss.y, r: 4.8, life: 0.45, maxLife: 0.45 });
        shockwaves.push({ x: boss.x, y: boss.y, z: boss.z + 4, r: 0.4, maxR: 4.8, friendly: false, color: '#dc2626' });
        screenShake = 0.24;
        spawnFloatingText(boss.x, boss.y, boss.z + 75, boss.slamLabel || 'SHOCKWAVE!', '#fca5a5');
        if (bDist < 4.7 && player.z - boss.z < 20) hurtPlayer(boss.dmg);
      }

      if (bDist < 1.35) {
        if (player.vz < -20 && player.z > boss.z + 20) {
          player.vz = 420;
          player.jumpsLeft = 2;
          sfx.stomp();
          GamepadController.rumble(65, 0.4, 0.2);
          h.combo += 1;
          damageBoss(Math.round(h.atk * 1.5 * (h.stompMult || 1)));
        } else if (Math.abs(player.z - boss.z) < 26 && boss.atkCd <= 0) {
          boss.atkCd = 1.0;
          hurtPlayer(boss.dmg);
        }
      }
      if (boss.atkCd > 0) boss.atkCd -= dt;
    }
  }

  // Danger Zones countdown
  for (let i = dangerZones.length - 1; i >= 0; i--) {
    dangerZones[i].life -= dt;
    if (dangerZones[i].life <= 0) dangerZones.splice(i, 1);
  }

  // Weapon Drops physics & proximity UI trigger
  let hoveredWeapon = null;
  for (let i = weaponDrops.length - 1; i >= 0; i--) {
    const wd = weaponDrops[i];
    if (wd.collected) continue;
    wd.age += dt;
    wd.bob += dt * 4;
    if (wd.vx || wd.vy) {
      const damp = Math.exp(-4.5 * dt);
      wd.vx *= damp; wd.vy *= damp;
      const nx = wd.x + wd.vx * dt;
      const ny = wd.y + wd.vy * dt;
      if (canStandAt(nx, wd.y, wd.z, 0.18, true)) wd.x = nx; else wd.vx = 0;
      if (canStandAt(wd.x, ny, wd.z, 0.18, true)) wd.y = ny; else wd.vy = 0;
      if (Math.hypot(wd.vx, wd.vy) < 0.05) { wd.vx = 0; wd.vy = 0; }
    }
    wd.vz -= 900 * dt;
    wd.z += wd.vz * dt;
    const wfz = getSupportFloorZ(wd.x, wd.y, 0.15, wd.z);
    if (wd.z <= wfz) { wd.z = wfz; wd.vz = 0; }
    if (Math.hypot(player.x - wd.x, player.y - wd.y) < 1.35) {
      hoveredWeapon = wd.weaponObj;
    }
  }
  if (hoveredWeapon && !ReadModels.ArmoryView.pendingDrop) {
    ReadModels.ArmoryView.pendingDrop = hoveredWeapon;
    WeaponSystem.updateArmoryHUD(equipOrBagWeapon);
  }

  // Enemy Projectiles update (blocks on VOID, Wall, Pillar, or Locked Gate)
  for (let i = enemyProjectiles.length - 1; i >= 0; i--) {
    const pr = enemyProjectiles[i];
    pr.life -= dt;
    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;
    const pt = getTile(pr.x, pr.y);
    if (pr.life <= 0 || pt === VOID_TILE || pt === 2 || pt === 4 || (pt === 5 && !isGateUnlockedAt(Math.floor(pr.x), Math.floor(pr.y)))) {
      enemyProjectiles.splice(i, 1);
      continue;
    }
    if (Math.hypot(pr.x - player.x, pr.y - player.y) < 0.72 && Math.abs(pr.z - (player.z + 18)) < 22) {
      hurtPlayer(pr.dmg);
      enemyProjectiles.splice(i, 1);
    }
  }

  // Loot drops physics, bounce & delayed pickup
  for (let i = currentRoom.lootDrops.length - 1; i >= 0; i--) {
    const l = currentRoom.lootDrops[i];
    l.age = (l.age || 0) + dt;
    l.bob += dt * 4.5;
    if (l.vx || l.vy) {
      const damp = Math.exp(-4.2 * dt);
      l.vx *= damp;
      l.vy *= damp;
      const nx = l.x + l.vx * dt;
      const ny = l.y + l.vy * dt;
      if (canStandAt(nx, l.y, l.z, 0.18, false)) l.x = nx;
      else l.vx = 0;
      if (canStandAt(l.x, ny, l.z, 0.18, false)) l.y = ny;
      else l.vy = 0;
      if (Math.hypot(l.vx, l.vy) < 0.05) { l.vx = 0; l.vy = 0; }
    }
    l.vz -= 920 * dt;
    l.z += l.vz * dt;
    const lfz = getSupportFloorZ(l.x, l.y, 0.15, l.z);
    if (l.z <= lfz) {
      l.z = lfz;
      if (!l.bounced && l.vz < -70) {
        l.vz = -l.vz * 0.42;
        l.bounced = true;
      } else {
        l.vz = 0;
      }
    }
    const canCollect = l.age >= (l.pickupDelay !== undefined ? l.pickupDelay : 0);
    if (canCollect && Math.hypot(player.x - l.x, player.y - l.y) < 1.15 && Math.abs(player.z - l.z) < 38) {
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
  if (type === VOID_TILE) return;

  if (type === 5) {
    const gp = isoToScreen(tx, ty, 0);
    if (typeof CartoonTextures !== 'undefined') {
      CartoonTextures.drawGateBarrier(ctx, gp.x, gp.y + TILE_H / 2, isGateUnlockedAt(tx, ty), nowSec, TILE_W, TILE_H);
    }
    return;
  }

  if (currentLevelTextures && (type === 0 || type === 1 || type === 2 || type === 4 || type === 6)) {
    if (type === 0) {
      const p0 = isoToScreen(tx, ty, 0);
      const variant = ((tx * 7 + ty * 13) & 3) === 0 ? currentLevelTextures.floor2 : ((tx + ty) % 2 === 0 ? currentLevelTextures.floor0 : currentLevelTextures.floor1);
      ctx.drawImage(variant, p0.x - (TILE_W + 8) / 2, p0.y - 4);
      return;
    }
    if (type === 1) {
      const p1 = isoToScreen(tx, ty, 26);
      ctx.drawImage(currentLevelTextures.plat1, p1.x - (TILE_W + 12) / 2, p1.y - 6);
      return;
    }
    if (type === 6) {
      const p6 = isoToScreen(tx, ty, 52);
      ctx.drawImage(currentLevelTextures.plat2, p6.x - (TILE_W + 12) / 2, p6.y - 6);
      return;
    }
    if (type === 2) {
      const p2 = isoToScreen(tx, ty, 52);
      ctx.drawImage(currentLevelTextures.wall, p2.x - (TILE_W + 12) / 2, p2.y - 6);
      return;
    }
    if (type === 4) {
      const p4 = isoToScreen(tx, ty, 46);
      ctx.drawImage(currentLevelTextures.pillar, p4.x - (TILE_W + 12) / 2, p4.y - 6);
      return;
    }
  }

  const topZ = type === 1 ? 26 : (type === 6 ? 52 : (type === 2 ? 52 : (type === 4 ? 46 : 0)));
  const p = isoToScreen(tx, ty, topZ);
  const hw = TILE_W / 2;
  const hh = TILE_H / 2;

  if (topZ > 0) {
    ctx.fillStyle = type === 2 || type === 4 ? pal.wallLeft : pal.platLeft;
    ctx.beginPath();
    ctx.moveTo(p.x - hw, p.y + hh);
    ctx.lineTo(p.x, p.y + TILE_H);
    ctx.lineTo(p.x, p.y + TILE_H + topZ);
    ctx.lineTo(p.x - hw, p.y + hh + topZ);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = type === 2 || type === 4 ? pal.wallRight : pal.platRight;
    ctx.beginPath();
    ctx.moveTo(p.x + hw, p.y + hh);
    ctx.lineTo(p.x, p.y + TILE_H);
    ctx.lineTo(p.x, p.y + TILE_H + topZ);
    ctx.lineTo(p.x + hw, p.y + hh + topZ);
    ctx.closePath();
    ctx.fill();
  }

  if (type === 3) {
    const pulse = 0.5 + 0.5 * Math.sin(nowSec * 4.5 + tx + ty);
    ctx.fillStyle = pal.hazard || `rgb(${40 + Math.round(pulse * 35)}, ${150 + Math.round(pulse * 45)}, 55)`;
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
  ctx.strokeStyle = 'rgba(20, 11, 24, 0.36)';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  if (type === 3) {
    const bubble = Math.sin(nowSec * 6 + tx * 2.1 + ty) * 3;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.arc(p.x + bubble, p.y + hh, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function getDoorMarkerPos(dir) {
  const mw = getMapWidth();
  const mh = getMapHeight();
  const cx = Math.floor(mw / 2) + 0.5;
  const cy = Math.floor(mh / 2) + 0.5;
  if (dir === 'S') return { wx: cx, wy: mh - 1.35 };
  if (dir === 'W') return { wx: 1.35, wy: cy };
  if (dir === 'E') return { wx: mw - 1.35, wy: cy };
  return { wx: cx, wy: 1.35 };
}

function drawDoorMarker(dir, unlocked, nowSec) {
  const { wx, wy } = getDoorMarkerPos(dir);
  const p = isoToScreen(wx, wy, 2);
  const pulse = 0.65 + 0.35 * Math.sin(nowSec * 5);
  ctx.save();
  ctx.fillStyle = unlocked ? `rgba(74, 222, 128, ${0.45 * pulse})` : 'rgba(239, 68, 68, 0.35)';
  ctx.strokeStyle = unlocked ? '#4ade80' : '#ef4444';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, 26, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawDoorLabel(dir, unlocked) {
  const { wx, wy } = getDoorMarkerPos(dir);
  const p = isoToScreen(wx, wy, 2);
  const label = unlocked ? `DOOR ${dir}` : 'LOCKED';
  ctx.save();
  ctx.font = '800 11px Inter';
  ctx.textAlign = 'center';
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(10, 5, 8, 0.92)';
  ctx.strokeText(label, p.x, p.y - 16);
  ctx.fillStyle = unlocked ? '#dcfce7' : '#fecaca';
  ctx.fillText(label, p.x, p.y - 16);
  ctx.restore();
}

function drawShadow(wx, wy, wz, radius) {
  const fz = Math.min(wz, getSupportFloorZ(wx, wy, 0.16, wz));
  const heightAbove = Math.max(0, wz - fz);
  const scale = Math.max(0.4, 1 - heightAbove / 220);
  const p = isoToScreen(wx, wy, fz);
  ctx.save();
  ctx.fillStyle = `rgba(0, 0, 0, ${0.46 * scale})`;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, radius * scale, radius * 0.5 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGarfieldSprite(wx, wy, wz, dirRow, frame, alpha = 1, sx = 1, sy = 1, sheet = walkSprite) {
  const p = isoToScreen(wx, wy, wz);
  const footX = p.x;
  const footY = p.y;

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
  const cy = p.y;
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

function drawExitPortal(ep, epZ, nowSec) {
  const p = isoToScreen(ep.x, ep.y, epZ);
  const pulse = 0.75 + 0.25 * Math.sin(nowSec * 6);
  ctx.save();
  ctx.fillStyle = `rgba(250, 204, 21, ${0.35 * pulse})`;
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, 34 * pulse, 17 * pulse, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.font = '800 12px Cinzel';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fef08a';
  ctx.fillText('NEXT DUNGEON →', p.x, p.y - 26);
  ctx.restore();
}

function drawSplatDecal(d) {
  const p = isoToScreen(d.x, d.y, d.z);
  const cy = p.y;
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
}

function drawShockwaveItem(sw) {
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
  ctx.ellipse(p.x, p.y, sw.r * 34, sw.r * 17, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function compareTileAndEntity(T, E) {
  if (E.minZ >= T.maxZ - 2) return -1;
  if (E.maxZ <= T.minZ + 2) return 1;
  const eps = 0.03;
  const behindW = E.maxX <= T.minX + eps;
  const behindN = E.maxY <= T.minY + eps;
  const frontE = T.maxX <= E.minX + eps;
  const frontS = T.maxY <= E.minY + eps;
  if ((behindW || behindN) && !(frontE || frontS)) return 1;
  if ((frontE || frontS) && !(behindW || behindN)) return -1;
  return T.key - E.key;
}

function compareIsoItems(A, B) {
  if (A.isTile && B.isTile) {
    if (A.tx <= B.tx && A.ty <= B.ty && (A.tx < B.tx || A.ty < B.ty)) return -1;
    if (B.tx <= A.tx && B.ty <= A.ty && (B.tx < A.tx || B.ty < A.ty)) return 1;
    return 0;
  }
  if (A.isTile !== B.isTile) {
    return A.isTile ? compareTileAndEntity(A, B) : -compareTileAndEntity(B, A);
  }
  if (A.isDecal !== B.isDecal && Math.abs(A.minZ - B.minZ) < 12) {
    return A.isDecal ? -1 : 1;
  }
  if (A.minZ >= B.maxZ - 2) return 1;
  if (B.minZ >= A.maxZ - 2) return -1;
  return A.key - B.key;
}

function sortIsoScene(items) {
  const n = items.length;
  if (n <= 1) return items;

  items.sort((a, b) => (a.key - b.key) || (a.minZ - b.minZ));

  const adj = Array.from({ length: n }, () => []);
  const inDeg = new Int32Array(n);

  for (let i = 0; i < n; i++) {
    const A = items[i];
    for (let j = i + 1; j < n; j++) {
      const B = items[j];
      if (A.sMaxX <= B.sMinX || B.sMaxX <= A.sMinX || A.sMaxY <= B.sMinY || B.sMaxY <= A.sMinY) {
        continue;
      }
      const cmp = compareIsoItems(A, B);
      if (cmp < 0) {
        adj[i].push(j);
        inDeg[j]++;
      } else if (cmp > 0) {
        adj[j].push(i);
        inDeg[i]++;
      }
    }
  }

  const emitted = new Uint8Array(n);
  const ready = [];
  for (let i = 0; i < n; i++) {
    if (inDeg[i] === 0) ready.push(i);
  }

  const ordered = [];
  while (ordered.length < n) {
    let bestIdx = -1;
    if (ready.length > 0) {
      let bestPos = 0;
      for (let k = 1; k < ready.length; k++) {
        const a = items[ready[k]];
        const b = items[ready[bestPos]];
        if (a.key < b.key || (a.key === b.key && a.minZ < b.minZ)) {
          bestPos = k;
        }
      }
      bestIdx = ready[bestPos];
      ready[bestPos] = ready[ready.length - 1];
      ready.pop();
    } else {
      // Break any rare corner cycle deterministically by smallest (inDeg, key)
      for (let i = 0; i < n; i++) {
        if (emitted[i]) continue;
        if (
          bestIdx === -1 ||
          inDeg[i] < inDeg[bestIdx] ||
          (inDeg[i] === inDeg[bestIdx] && items[i].key < items[bestIdx].key)
        ) {
          bestIdx = i;
        }
      }
    }

    if (bestIdx === -1) break;
    emitted[bestIdx] = 1;
    ordered.push(items[bestIdx]);

    const edges = adj[bestIdx];
    for (let k = 0; k < edges.length; k++) {
      const nxt = edges[k];
      if (emitted[nxt]) continue;
      inDeg[nxt]--;
      if (inDeg[nxt] === 0) ready.push(nxt);
    }
  }

  return ordered;
}

function drawDangerZones(nowSec) {
  for (const dz of dangerZones) {
    const prog = Math.max(0, 1 - dz.life / Math.max(0.05, dz.maxLife));
    const pulse = 0.45 + 0.35 * Math.sin(nowSec * 18);
    ctx.save();
    if (dz.shape === 'ChargeLine' || dz.shape === 'TripleLine') {
      const len = dz.r || 3.4;
      const p0 = isoToScreen(dz.x, dz.y, 3);
      const p1 = isoToScreen(dz.x + (dz.dirX || 0) * len, dz.y + (dz.dirY || 1) * len, 3);
      ctx.strokeStyle = `rgba(239, 68, 68, ${pulse})`;
      ctx.lineWidth = 22;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 8]);
      ctx.stroke();
    } else {
      const cx = dz.tx !== undefined ? dz.tx : dz.x;
      const cy = dz.ty !== undefined ? dz.ty : dz.y;
      const pc = isoToScreen(cx, cy, 3);
      const rx = (dz.r || 2.0) * 32;
      const ry = rx * 0.5;
      ctx.fillStyle = `rgba(239, 68, 68, ${0.18 + 0.25 * prog})`;
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(pc.x, pc.y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(pc.x, pc.y, rx * prog, ry * prog, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function getViewportTileBounds() {
  const mw = getMapWidth();
  const mh = getMapHeight();
  const corners = [
    screenToIso((0 - viewportCenterX) / viewScale + camX, (0 - viewportCenterY) / viewScale + camY),
    screenToIso((viewW - viewportCenterX) / viewScale + camX, (0 - viewportCenterY) / viewScale + camY),
    screenToIso((0 - viewportCenterX) / viewScale + camX, (viewH - viewportCenterY) / viewScale + camY),
    screenToIso((viewW - viewportCenterX) / viewScale + camX, (viewH - viewportCenterY) / viewScale + camY)
  ];
  let txMin = mw - 1, txMax = 0, tyMin = mh - 1, tyMax = 0;
  for (const c of corners) {
    txMin = Math.min(txMin, Math.floor(c.x));
    txMax = Math.max(txMax, Math.ceil(c.x));
    tyMin = Math.min(tyMin, Math.floor(c.y));
    tyMax = Math.max(tyMax, Math.ceil(c.y));
  }
  return {
    txMin: Math.max(0, txMin - 4),
    txMax: Math.min(mw - 1, txMax + 4),
    tyMin: Math.max(0, tyMin - 4),
    tyMax: Math.min(mh - 1, tyMax + 4)
  };
}

function render(nowSec) {
  ctx.setTransform(viewDpr, 0, 0, viewDpr, 0, 0);
  if (!currentRoom || !currentDungeon) {
    ctx.fillStyle = '#0a0508';
    ctx.fillRect(0, 0, viewW, viewH);
    return;
  }

  // Painted illustrated background visible around dungeon edges & -1 VOID chasms
  if (typeof CartoonTextures !== 'undefined') {
    CartoonTextures.drawBackdrop(ctx, viewW, viewH, camX, camY, currentDungeon.level);
  } else {
    ctx.fillStyle = '#0a0508';
    ctx.fillRect(0, 0, viewW, viewH);
  }

  const pal = currentDungeon.level.palette;
  const bounds = getViewportTileBounds();
  ctx.save();
  const shakeX = screenShake > 0 ? (Math.random() - 0.5) * 14 : 0;
  const shakeY = screenShake > 0 ? (Math.random() - 0.5) * 14 : 0;
  ctx.translate(viewportCenterX + shakeX, viewportCenterY + shakeY);
  ctx.scale(viewScale, viewScale);
  ctx.translate(-camX, -camY);

  // PASS 1: Frustum-culled flat ground tiles (type 0, 3) skipping -1 VOID
  for (let ty = bounds.tyMin; ty <= bounds.tyMax; ty++) {
    for (let tx = bounds.txMin; tx <= bounds.txMax; tx++) {
      const t = currentRoom.map[ty][tx];
      if (t === 0 || t === 3) {
        drawTile(tx, ty, t, nowSec, pal);
      }
    }
  }

  drawDangerZones(nowSec);
  if (currentRoom.doors) Object.keys(currentRoom.doors).forEach(dir => drawDoorMarker(dir, currentRoom.cleared, nowSec));

  let elevatedPortal = null;
  if (currentRoom.exitPortal && currentRoom.cleared) {
    const ep = currentRoom.exitPortal;
    const epZ = getFloorZ(ep.x, ep.y) + 2;
    if (epZ < 10) {
      drawExitPortal(ep, epZ, nowSec);
    } else {
      elevatedPortal = { ep, epZ };
    }
  }

  const sceneItems = [];

  currentRoom.splatDecals.forEach(d => {
    if (d.z < 10) {
      drawSplatDecal(d);
    } else {
      const p = isoToScreen(d.x, d.y, d.z);
      sceneItems.push({
        key: d.x + d.y,
        minX: d.x - 0.1, maxX: d.x + 0.1,
        minY: d.y - 0.1, maxY: d.y + 0.1,
        minZ: d.z, maxZ: d.z + 2,
        isTile: false, isDecal: true,
        sMinX: p.x - 95, sMaxX: p.x + 95, sMinY: p.y - 50, sMaxY: p.y + 50,
        draw: () => drawSplatDecal(d)
      });
    }
  });

  shockwaves.forEach(sw => {
    if (sw.z < 14) {
      drawShockwaveItem(sw);
    } else {
      const p = isoToScreen(sw.x, sw.y, sw.z);
      sceneItems.push({
        key: sw.x + sw.y,
        minX: sw.x - 0.1, maxX: sw.x + 0.1,
        minY: sw.y - 0.1, maxY: sw.y + 0.1,
        minZ: sw.z, maxZ: sw.z + 2,
        isTile: false, isDecal: true,
        sMinX: p.x - sw.maxR * 36, sMaxX: p.x + sw.maxR * 36, sMinY: p.y - sw.maxR * 20, sMaxY: p.y + sw.maxR * 20,
        draw: () => drawShockwaveItem(sw)
      });
    }
  });

  if (elevatedPortal) {
    const { ep, epZ } = elevatedPortal;
    const p = isoToScreen(ep.x, ep.y, epZ);
    sceneItems.push({
      key: ep.x + ep.y,
      minX: ep.x - 0.25, maxX: ep.x + 0.25,
      minY: ep.y - 0.25, maxY: ep.y + 0.25,
      minZ: epZ, maxZ: epZ + 2,
      isTile: false, isDecal: true,
      sMinX: p.x - 45, sMaxX: p.x + 45, sMinY: p.y - 40, sMaxY: p.y + 24,
      draw: () => drawExitPortal(ep, epZ, nowSec)
    });
  }

  // PASS 2: Frustum-culled Raised Platforms (1, 6), Walls (2), Pillars (4), Quest Gates (5), Props, NPCs, Quests & Weapons
  for (let ty = bounds.tyMin; ty <= bounds.tyMax; ty++) {
    for (let tx = bounds.txMin; tx <= bounds.txMax; tx++) {
      const t = currentRoom.map[ty][tx];
      if (t !== 1 && t !== 2 && t !== 4 && t !== 5 && t !== 6) continue;
      const topZ = t === 1 ? 26 : (t === 6 || t === 2 ? 52 : (t === 4 ? 46 : 44));
      const p = isoToScreen(tx, ty, topZ);
      sceneItems.push({
        key: tx + 0.5 + ty + 0.5,
        tx, ty,
        minX: tx, maxX: tx + 1,
        minY: ty, maxY: ty + 1,
        minZ: 0, maxZ: topZ,
        isTile: true, isDecal: false,
        sMinX: p.x - TILE_W / 2 - 4, sMaxX: p.x + TILE_W / 2 + 4,
        sMinY: p.y - 6, sMaxY: p.y + TILE_H + topZ + 6,
        draw: () => drawTile(tx, ty, t, nowSec, pal)
      });
    }
  }

  if (currentRoom.props) {
    for (const pr of currentRoom.props) {
      if (pr.x < bounds.txMin || pr.x > bounds.txMax || pr.y < bounds.tyMin || pr.y > bounds.tyMax) continue;
      const pz = getSupportFloorZ(pr.x, pr.y, 0.2, 0);
      const p = isoToScreen(pr.x, pr.y, pz);
      sceneItems.push({
        key: pr.x + pr.y,
        minX: pr.x - 0.3, maxX: pr.x + 0.3,
        minY: pr.y - 0.3, maxY: pr.y + 0.3,
        minZ: pz, maxZ: pz + 52,
        isTile: false, isDecal: false,
        sMinX: p.x - 26, sMaxX: p.x + 26, sMinY: p.y - 68, sMaxY: p.y + 16,
        draw: () => CartoonTextures && CartoonTextures.drawComicProp(ctx, p.x, p.y, pr.kind)
      });
    }
  }

  if (currentRoom.npcs) {
    for (const npc of currentRoom.npcs) {
      if (npc.x < bounds.txMin - 2 || npc.x > bounds.txMax + 2 || npc.y < bounds.tyMin - 2 || npc.y > bounds.tyMax + 2) continue;
      const nz = getSupportFloorZ(npc.x, npc.y, 0.18, 0);
      const p = isoToScreen(npc.x, npc.y, nz);
      const q = currentRoom.quests ? currentRoom.quests.find((x) => x.id === npc.questId) : null;
      const isDone = q && ReadModels.QuestView.completedQuestIds.includes(q.id);
      const isActive = q && ReadModels.QuestView.activeQuests.some((x) => x.id === q.id);
      const prog = q ? (ReadModels.QuestView.objectiveProgress[q.id] || 0) : 0;
      const badge = isDone ? '✓' : (isActive && q && prog >= q.target ? '?' : (!isActive && q ? '!' : '💬'));
      const badgeCol = isDone ? '#4ade80' : (badge === '?' ? '#fbbf24' : '#fde047');

      sceneItems.push({
        key: npc.x + npc.y,
        minX: npc.x - 0.25, maxX: npc.x + 0.25,
        minY: npc.y - 0.25, maxY: npc.y + 0.25,
        minZ: nz, maxZ: nz + 54,
        isTile: false, isDecal: false,
        sMinX: p.x - 40, sMaxX: p.x + 40, sMinY: p.y - 96, sMaxY: p.y + 18,
        draw: () => {
          const hopRem = npc.hopUntil ? Math.max(0, npc.hopUntil - performance.now()) / 260 : 0;
          const hopLift = hopRem > 0 ? Math.sin(hopRem * Math.PI) * 18 : 0;
          drawShadow(npc.x, npc.y, nz, 19);
          const bobCol = Math.floor(nowSec * 3.5) % 2;
          drawCharacterSprite(ctx, npc.spriteKey || 'odie', p.x, p.y - hopLift, 0, bobCol, 68, 1, false);
          ctx.save();
          const bobY = Math.sin(nowSec * 4.5) * 4 - hopLift;
          ctx.fillStyle = '#140b18';
          ctx.strokeStyle = badgeCol;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(p.x, p.y - 78 + bobY, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = badgeCol;
          ctx.font = '900 13px Inter';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(badge, p.x, p.y - 78 + bobY);
          ctx.font = '800 11px Inter';
          ctx.fillStyle = '#fef3c7';
          ctx.fillText(npc.name, p.x, p.y - 62);
          ctx.restore();
        }
      });
    }
  }

  if (currentRoom.questProps) {
    for (const qp of currentRoom.questProps) {
      if (qp.collected) continue;
      if (qp.x < bounds.txMin - 2 || qp.x > bounds.txMax + 2 || qp.y < bounds.tyMin - 2 || qp.y > bounds.tyMax + 2) continue;
      const qz = getSupportFloorZ(qp.x, qp.y, 0.16, 0) + 8 + Math.sin(nowSec * 4 + qp.x) * 4;
      const p = isoToScreen(qp.x, qp.y, qz);
      sceneItems.push({
        key: qp.x + qp.y,
        minX: qp.x - 0.2, maxX: qp.x + 0.2,
        minY: qp.y - 0.2, maxY: qp.y + 0.2,
        minZ: qz - 6, maxZ: qz + 24,
        isTile: false, isDecal: false,
        sMinX: p.x - 24, sMaxX: p.x + 24, sMinY: p.y - 34, sMaxY: p.y + 18,
        draw: () => {
          drawShadow(qp.x, qp.y, 0, 14);
          ctx.save();
          const g = ctx.createRadialGradient(p.x, p.y - 8, 2, p.x, p.y - 8, 22);
          g.addColorStop(0, 'rgba(251, 191, 36, 0.8)');
          g.addColorStop(1, 'rgba(251, 191, 36, 0)');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(p.x, p.y - 8, 22, 0, Math.PI * 2); ctx.fill();
          ctx.font = '22px Inter';
          ctx.textAlign = 'center';
          ctx.fillText(qp.icon || '🍴', p.x, p.y);
          ctx.font = '700 10px Inter';
          ctx.fillStyle = '#fde68a';
          ctx.fillText(qp.name, p.x, p.y - 24);
          ctx.restore();
        }
      });
    }
  }

  for (const wd of weaponDrops) {
    if (wd.collected) continue;
    const p = isoToScreen(wd.x, wd.y, wd.z + Math.sin(wd.bob) * 4);
    const st = typeof WeaponSystem !== 'undefined' && WeaponSystem.RARITY_STYLES[wd.weaponObj.rarity]
      ? WeaponSystem.RARITY_STYLES[wd.weaponObj.rarity]
      : { color: '#38bdf8' };
    sceneItems.push({
      key: wd.x + wd.y,
      minX: wd.x - 0.2, maxX: wd.x + 0.2,
      minY: wd.y - 0.2, maxY: wd.y + 0.2,
      minZ: wd.z, maxZ: wd.z + 32,
      isTile: false, isDecal: false,
      sMinX: p.x - 32, sMaxX: p.x + 32, sMinY: p.y - 88, sMaxY: p.y + 18,
      draw: () => {
        drawShadow(wd.x, wd.y, wd.z, 15);
        ctx.save();
        const beam = ctx.createLinearGradient(p.x, p.y, p.x, p.y - 78);
        beam.addColorStop(0, st.color);
        beam.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = beam;
        ctx.fillRect(p.x - 6, p.y - 78, 12, 78);
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#140b18';
        ctx.strokeStyle = st.color;
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(p.x, p.y - 10, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.font = '18px Inter';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(wd.weaponObj.icon || '⚔️', p.x, p.y - 9);
        ctx.font = '800 10px Inter';
        ctx.fillStyle = st.color;
        ctx.fillText(wd.weaponObj.name, p.x, p.y - 32);
        ctx.restore();
      }
    });
  }

  currentRoom.torches.forEach(t => {
    const p = isoToScreen(t.x, t.y, 0);
    sceneItems.push({
      key: t.x + t.y,
      minX: t.x - 0.2, maxX: t.x + 0.2,
      minY: t.y - 0.2, maxY: t.y + 0.2,
      minZ: 0, maxZ: 32,
      isTile: false, isDecal: false,
      sMinX: p.x - 45, sMaxX: p.x + 45, sMinY: p.y - 55, sMaxY: p.y + 20,
      draw: () => {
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
        ctx.fillText('🔥', p.x, p.y + 4);
      }
    });
  });

  if (currentRoom.cameo) {
    const cm = currentRoom.cameo;
    const cz = getSupportFloorZ(cm.x, cm.y, 0.18);
    const p = isoToScreen(cm.x, cm.y, cz);
    sceneItems.push({
      key: cm.x + cm.y,
      minX: cm.x - 0.24, maxX: cm.x + 0.24,
      minY: cm.y - 0.24, maxY: cm.y + 0.24,
      minZ: cz, maxZ: cz + 44,
      isTile: false, isDecal: false,
      sMinX: p.x - 36, sMaxX: p.x + 36, sMinY: p.y - 72, sMaxY: p.y + 16,
      draw: () => {
        drawShadow(cm.x, cm.y, cz, 18);
        const bobCol = Math.floor(nowSec * 3) % 2;
        drawCharacterSprite(ctx, cm.charKey, p.x, p.y, 0, bobCol, 64, 1, false);
        ctx.save();
        ctx.font = '700 10px Inter';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fde68a';
        ctx.fillText(cm.name, p.x, p.y - 62);
        ctx.restore();
      }
    });
  }

  currentRoom.mysteryBlocks.forEach(b => {
    const p = isoToScreen(b.x, b.y, b.z + b.bump);
    const gp = isoToScreen(b.x, b.y, getSupportFloorZ(b.x, b.y, 0.16));
    sceneItems.push({
      key: b.x + b.y,
      minX: b.x - 0.3, maxX: b.x + 0.3,
      minY: b.y - 0.3, maxY: b.y + 0.3,
      minZ: b.z - 16, maxZ: b.z + 16,
      isTile: false, isDecal: false,
      sMinX: p.x - 22, sMaxX: p.x + 22, sMinY: p.y - 22, sMaxY: Math.max(p.y + 20, gp.y + 14),
      draw: () => {
        drawShadow(b.x, b.y, b.z, 16);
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
    const age = l.age || 0;
    const settled = age >= (l.pickupDelay || 0.58) && Math.abs(l.vz || 0) < 5;
    const hoverZ = settled ? Math.sin(l.bob) * 5 : 0;
    const p = isoToScreen(l.x, l.y, l.z + hoverZ);
    const lfz = getSupportFloorZ(l.x, l.y, 0.15);
    const gp = isoToScreen(l.x, l.y, lfz);
    sceneItems.push({
      key: l.x + l.y,
      minX: l.x - 0.18, maxX: l.x + 0.18,
      minY: l.y - 0.18, maxY: l.y + 0.18,
      minZ: l.z, maxZ: l.z + 30,
      isTile: false, isDecal: false,
      sMinX: p.x - 32, sMaxX: p.x + 32, sMinY: p.y - 98, sMaxY: Math.max(p.y + 18, gp.y + 18),
      draw: () => {
        drawShadow(l.x, l.y, l.z, 13);

        // Expanding pop-up shock ring on spawn
        if (age < 0.5) {
          const ringProg = age / 0.5;
          ctx.save();
          ctx.strokeStyle = l.color;
          ctx.globalAlpha = Math.max(0, 1 - ringProg) * 0.85;
          ctx.lineWidth = 2.6;
          const rx = 10 + ringProg * 28;
          ctx.beginPath();
          ctx.ellipse(gp.x, gp.y, rx, rx * 0.5, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Elastic overshoot pop-up scale-in
        const rawT = Math.min(1, age / (l.spawnDuration || 0.45));
        let popScale = 1;
        if (rawT < 1) {
          const c1 = 1.70158;
          const c3 = c1 + 1;
          const u = rawT - 1;
          popScale = Math.max(0.15, 1 + c3 * u * u * u + c1 * u * u);
        } else if (settled) {
          popScale = 1 + Math.sin(l.bob) * 0.06;
        }

        const beamGrow = Math.min(1, age / 0.38);
        const beamH = 95 * beamGrow;
        ctx.save();
        const grad = ctx.createLinearGradient(p.x, p.y + 2, p.x, p.y - beamH);
        grad.addColorStop(0, l.color);
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = grad;
        ctx.globalAlpha = 0.48 * beamGrow;
        ctx.fillRect(p.x - 7, p.y - beamH, 14, beamH + 4);

        ctx.translate(p.x, p.y - 10);
        ctx.scale(popScale, popScale);
        ctx.globalAlpha = 0.92;
        const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 18);
        glow.addColorStop(0, l.color);
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(20, 10, 16, 0.85)';
        ctx.strokeStyle = l.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.globalAlpha = 1;
        ctx.font = '19px Inter';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(l.icon, 0, 1);
        ctx.restore();
      }
    });
  });

  afterimages.forEach(a => {
    const p = isoToScreen(a.x, a.y, a.z);
    sceneItems.push({
      key: a.x + a.y - 0.05,
      minX: a.x - 0.24, maxX: a.x + 0.24,
      minY: a.y - 0.24, maxY: a.y + 0.24,
      minZ: a.z, maxZ: a.z + 44,
      isTile: false, isDecal: false,
      sMinX: p.x - 42, sMaxX: p.x + 42, sMinY: p.y - 76, sMaxY: p.y + 14,
      draw: () => drawGarfieldSprite(a.x, a.y, a.z, a.dirRow, a.frame, a.life * 1.9, 1, 1, a.sheet)
    });
  });

  currentRoom.enemies.forEach(e => {
    const p = isoToScreen(e.x, e.y, e.z);
    const gp = isoToScreen(e.x, e.y, Math.min(e.z, getSupportFloorZ(e.x, e.y, ENEMY_SUPPORT_RADIUS)));
    const drawSz = e.drawSize || (e.isElite ? 76 : 64);
    sceneItems.push({
      key: e.x + e.y,
      minX: e.x - ENEMY_RADIUS, maxX: e.x + ENEMY_RADIUS,
      minY: e.y - ENEMY_RADIUS, maxY: e.y + ENEMY_RADIUS,
      minZ: e.z, maxZ: e.z + 46,
      isTile: false, isDecal: false,
      sMinX: p.x - drawSz * 0.65 - 6, sMaxX: p.x + drawSz * 0.65 + 6,
      sMinY: p.y - drawSz - 20, sMaxY: Math.max(p.y + 16, gp.y + 16),
      draw: () => {
        const sheet = e.charKey ? CHAR_SPRITES[e.charKey] : null;
        if (e.dying) {
          const dtProg = Math.min(1, (e.deathTimer || 0) / (e.deathDuration || 0.52));
          const alpha = dtProg < 0.65 ? 1 : Math.max(0, 1 - (dtProg - 0.65) / 0.35);
          const flash = e.hitFlash > 0 || (Math.floor((e.deathTimer || 0) * 24) % 2 === 0 && dtProg < 0.45);
          drawShadow(e.x, e.y, e.z, (e.isElite ? 23 : 18) * (1 - dtProg * 0.55));

          let sx = 1;
          let sy = 1;
          let rot = 0;
          if (e.deathStyle === 'pancake') {
            sx = 1.48 * (1 - dtProg * 0.35);
            sy = Math.max(0.16, 0.38 * (1 - dtProg * 0.45));
            rot = Math.sin(dtProg * 28) * 0.12;
          } else {
            const stretch = 1 + 0.18 * Math.sin(dtProg * Math.PI);
            const shrink = Math.max(0.1, 1 - dtProg * 0.72);
            sx = stretch * shrink;
            sy = stretch * shrink;
            rot = dtProg * (e.deathSpin || 6);
          }

          ctx.save();
          ctx.translate(p.x, p.y - drawSz * 0.4);
          ctx.rotate(rot);
          if (sheet && sheet.ready) {
            const cols = sheet.cols || 4;
            const col = cols >= 8 ? (Math.floor(e.animTimer) % cols) : 1;
            drawCharacterSprite(ctx, e.charKey, 0, drawSz * 0.4, e.facingRow, col, drawSz, alpha, flash, sx, sy);
          } else {
            ctx.globalAlpha = alpha;
            ctx.scale(sx, sy);
            ctx.fillStyle = flash ? '#fff' : e.color;
            ctx.beginPath();
            ctx.arc(0, 0, 16, 0, Math.PI * 2);
            ctx.fill();
            ctx.font = '24px Inter';
            ctx.textAlign = 'center';
            ctx.fillText(e.icon, 0, 8);
          }
          ctx.restore();

          if (dtProg < 0.85) {
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.font = '12px Inter';
            ctx.textAlign = 'center';
            for (let s = 0; s < 3; s++) {
              const a = dtProg * 12 + (s * Math.PI * 2) / 3;
              ctx.fillText('⭐', p.x + Math.cos(a) * 18, p.y - drawSz * 0.75 + Math.sin(a) * 6);
            }
            ctx.restore();
          }
          return;
        }

        drawShadow(e.x, e.y, e.z, e.isElite ? 23 : 18);
        if (sheet && sheet.ready) {
          const cols = sheet.cols || 4;
          const col = cols >= 8
            ? (Math.floor(e.animTimer) % cols)
            : (e.attackAnimTimer > 0 ? 3 : (1 + (Math.floor(e.animTimer) % 2)));
          const sx = e.attackAnimTimer > 0 ? 1.16 : (e.hitFlash > 0 ? 1.12 : 1);
          const sy = e.attackAnimTimer > 0 ? 0.88 : (e.hitFlash > 0 ? 0.90 : 1);
          drawCharacterSprite(ctx, e.charKey, p.x, p.y, e.facingRow, col, drawSz, 1, e.hitFlash > 0, sx, sy);
        } else {
          ctx.save();
          ctx.fillStyle = e.hitFlash > 0 ? '#fff' : e.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y - 20, 16, 0, Math.PI * 2);
          ctx.fill();
          ctx.font = '24px Inter';
          ctx.textAlign = 'center';
          ctx.fillText(e.icon, p.x, p.y - 12);
          ctx.restore();
        }
        const barY = p.y - Math.round(drawSz * 0.92);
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
  if (boss && (boss.hp > 0 || boss.dying)) {
    const hoverZ = boss.dying ? boss.z : (boss.z + Math.sin(nowSec * 3) * 5);
    const p = isoToScreen(boss.x, boss.y, hoverZ);
    const gp = isoToScreen(boss.x, boss.y, Math.min(boss.z, getSupportFloorZ(boss.x, boss.y, BOSS_SUPPORT_RADIUS, boss.z)));
    sceneItems.push({
      key: boss.x + boss.y,
      minX: boss.x - BOSS_RADIUS, maxX: boss.x + BOSS_RADIUS,
      minY: boss.y - BOSS_RADIUS, maxY: boss.y + BOSS_RADIUS,
      minZ: boss.z, maxZ: boss.z + 70,
      isTile: false, isDecal: false,
      sMinX: p.x - 65, sMaxX: p.x + 65,
      sMinY: p.y - 115, sMaxY: Math.max(p.y + 18, gp.y + 20),
      draw: () => {
        const bSheet = CHAR_SPRITES[boss.charKey];
        const bCols = bSheet ? (bSheet.cols || 4) : 4;
        if (boss.dying) {
          const dtProg = Math.min(1, (boss.deathTimer || 0) / (boss.deathDuration || 1.15));
          const alpha = dtProg < 0.7 ? 1 : Math.max(0, 1 - (dtProg - 0.7) / 0.3);
          const flash = Math.floor((boss.deathTimer || 0) * 20) % 2 === 0;
          const sc = (1 + 0.2 * Math.sin(dtProg * 18)) * Math.max(0.15, 1 - dtProg * 0.65);
          const rot = Math.sin(dtProg * 14) * 0.25 + dtProg * 3.2;
          drawShadow(boss.x, boss.y, boss.z, 34 * (1 - dtProg * 0.5));
          ctx.save();
          ctx.translate(p.x, p.y - 44);
          ctx.rotate(rot);
          drawCharacterSprite(ctx, boss.charKey, 0, 44, boss.facingRow, 0, 100, alpha, flash, sc, sc);
          ctx.restore();
          return;
        }
        drawShadow(boss.x, boss.y, boss.z, 34);
        const col = bCols >= 8
          ? (Math.floor(boss.animTimer) % bCols)
          : (boss.attackAnimTimer > 0 ? 3 : (1 + (Math.floor(boss.animTimer) % 2)));
        const sx = boss.attackAnimTimer > 0 ? 1.14 : (boss.hitFlash > 0 ? 1.1 : 1);
        const sy = boss.attackAnimTimer > 0 ? 0.90 : (boss.hitFlash > 0 ? 0.92 : 1);
        drawCharacterSprite(ctx, boss.charKey, p.x, p.y, boss.facingRow, col, 100, 1, boss.hitFlash > 0, sx, sy);
        ctx.save();
        ctx.fillStyle = '#fca5a5';
        ctx.font = '800 11px Cinzel';
        ctx.textAlign = 'center';
        ctx.fillText(boss.name.toUpperCase(), p.x, p.y - 96);
        ctx.restore();
      }
    });
  }

  // Player (Garfield)
  {
    const pp = isoToScreen(player.x, player.y, player.z);
    const gp = isoToScreen(player.x, player.y, Math.min(player.z, getSupportFloorZ(player.x, player.y, PLAYER_SUPPORT_RADIUS, player.z)));
    sceneItems.push({
      key: player.x + player.y,
      minX: player.x - PLAYER_RADIUS, maxX: player.x + PLAYER_RADIUS,
      minY: player.y - PLAYER_RADIUS, maxY: player.y + PLAYER_RADIUS,
      minZ: player.z, maxZ: player.z + 48,
      isTile: false, isDecal: false,
      sMinX: pp.x - 44, sMaxX: pp.x + 44,
      sMinY: pp.y - 82, sMaxY: Math.max(pp.y + 18, gp.y + 16),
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
          const sp = isoToScreen(player.x, player.y, player.z + 22);
          ctx.save();
          ctx.translate(sp.x, sp.y);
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
          const lp = isoToScreen(player.x, player.y, player.z);
          ctx.save();
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 4;
          ctx.globalAlpha = Math.min(1, levelUpTimer);
          ctx.beginPath();
          ctx.ellipse(lp.x, lp.y, 42, 21, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }
    });
  }

  sortIsoScene(sceneItems).forEach(item => item.draw());

  if (currentRoom.doors) Object.keys(currentRoom.doors).forEach(dir => drawDoorLabel(dir, currentRoom.cleared));

  // Subtle golden objective compass chevron around Garfield
  {
    let tgt = null;
    if (typeof DialogQuestSystem !== 'undefined' && currentRoom.quests) {
      const fId = DialogQuestSystem.focusedQuestId;
      const fq = currentRoom.quests.find((q) => q.id === fId) || currentRoom.quests.find((q) => !ReadModels.QuestView.completedQuestIds.includes(q.id));
      if (fq) {
        if (!ReadModels.QuestView.activeQuests.some((a) => a.id === fq.id) && currentRoom.npcs) {
          tgt = currentRoom.npcs.find((n) => n.questId === fq.id);
        } else if (fq.kind === 'collect' && currentRoom.questProps) {
          tgt = currentRoom.questProps.find((p) => p.questId === fq.id && !p.collected) || (currentRoom.npcs && currentRoom.npcs.find((n) => n.questId === fq.id));
        } else if (fq.kind === 'boss' && currentRoom.boss && currentRoom.boss.hp > 0) {
          tgt = currentRoom.boss;
        } else if (fq.kind === 'kill' && currentRoom.enemies) {
          tgt = currentRoom.enemies.find((en) => en.type === fq.targetType && en.hp > 0) || (currentRoom.npcs && currentRoom.npcs.find((n) => n.questId === fq.id));
        }
      }
    }
    if (!tgt && currentRoom.boss && currentRoom.boss.hp > 0) tgt = currentRoom.boss;
    if (tgt && Math.hypot(tgt.x - player.x, tgt.y - player.y) > 3.2) {
      const pp = isoToScreen(player.x, player.y, player.z + 6);
      const tp = isoToScreen(tgt.x, tgt.y, 0);
      const ang = Math.atan2(tp.y - pp.y, tp.x - pp.x);
      ctx.save();
      ctx.translate(pp.x + Math.cos(ang) * 44, pp.y + Math.sin(ang) * 26);
      ctx.rotate(ang);
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = '#140b18';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(9, 0);
      ctx.lineTo(-5, -5.5);
      ctx.lineTo(-2.5, 0);
      ctx.lineTo(-5, 5.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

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

function renderBigMap() {
  const bc = document.getElementById('bigmapCanvas');
  if (!bc || !currentRoom || typeof MazeBuilder === 'undefined') return;
  MazeBuilder.drawMazeMap(bc.getContext('2d'), currentRoom, player, {
    npcs: currentRoom.npcs,
    questProps: currentRoom.questProps,
    weaponDrops,
    enemies: currentRoom.boss ? [...currentRoom.enemies, currentRoom.boss] : currentRoom.enemies
  }, bc.width, bc.height, {
    pad: 14,
    unlockedGates: ReadModels.QuestView.unlockedGates
  });
}

function toggleBigMapModal() {
  const modal = document.getElementById('bigmap-modal');
  if (!modal) return;
  const isHidden = modal.classList.toggle('hidden');
  ReadModels.SessionView.paused = !isHidden;
  if (!isHidden) renderBigMap();
}

function renderMinimap() {
  const mc = document.getElementById('minimap-canvas');
  if (!mc || !currentRoom) return;
  const mctx = mc.getContext('2d');
  if (typeof MazeBuilder !== 'undefined' && currentRoom.fog) {
    MazeBuilder.drawMazeMap(mctx, currentRoom, player, {
      npcs: currentRoom.npcs,
      questProps: currentRoom.questProps,
      weaponDrops,
      enemies: currentRoom.boss ? [...currentRoom.enemies, currentRoom.boss] : currentRoom.enemies
    }, mc.width, mc.height, {
      pad: 6,
      unlockedGates: ReadModels.QuestView.unlockedGates
    });
    return;
  }
  mctx.clearRect(0, 0, mc.width, mc.height);
}

function updateHUD() {
  const h = ReadModels.DungeonHUDView;
  const inv = ReadModels.InventoryView;
  const st = ReadModels.StoryView;
  const ex = ReadModels.ExplorationView;

  document.getElementById('zone-title').textContent = `Ch.${st.levelNum} (${st.comicYear}) • ${st.chapterTitle}`;
  document.getElementById('story-quote-bar').textContent = st.activeQuote || '';

  const pctEl = document.getElementById('qt-sector-pct');
  if (pctEl) pctEl.textContent = `${ex.pctRevealed || 0}% Map`;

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

  const near = ReadModels.SessionView.status === 'PLAYING' ? findNearestInteractable() : null;
  const promptBtn = document.getElementById('interact-prompt-btn');
  if (promptBtn) {
    if (near && !ReadModels.DialogView.open) {
      promptBtn.textContent = near.label;
      promptBtn.classList.remove('hidden');
    } else {
      promptBtn.classList.add('hidden');
    }
  }

  const boss = currentRoom && currentRoom.boss;
  const bossWrap = document.getElementById('boss-bar-wrap');
  if (boss && boss.active && boss.hp > 0) {
    bossWrap.classList.add('active');
    document.getElementById('boss-name-label').textContent = `💀 ${boss.name.toUpperCase()} • PHASE ${boss.phase || 1}`;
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
  document.getElementById('armory-modal')?.classList.add('hidden');
  document.getElementById('dialog-modal')?.classList.add('hidden');
  document.getElementById('bigmap-modal')?.classList.add('hidden');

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
  viewW = Math.max(240, window.innerWidth);
  viewH = Math.max(240, window.innerHeight);
  viewDpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(viewW * viewDpr);
  canvas.height = Math.round(viewH * viewDpr);
  canvas.style.width = `${viewW}px`;
  canvas.style.height = `${viewH}px`;

  const isFlex = document.body.classList.contains('posture-flex');
  const effectiveH = isFlex ? viewH * 0.5 : viewH;
  const minDim = Math.min(viewW, effectiveH);
  viewScale = minDim < 420 ? 0.84 : (minDim < 620 ? 0.94 : 1.0);
  viewportCenterX = viewW / 2;
  viewportCenterY = isFlex ? viewH * 0.25 : viewH / 2;
}

function bindEvents() {
  window.addEventListener('resize', resizeCanvas);

  window.addEventListener('keydown', e => {
    keys[e.code] = true;
    GamepadController.setInputMode('keyboard');

    if (ReadModels.DialogView.open && (e.code === 'Space' || e.code === 'KeyF' || e.code === 'Enter')) {
      e.preventDefault();
      handleWorldInteract();
      return;
    }

    const perkModal = document.getElementById('perk-modal');
    if (perkModal && !perkModal.classList.contains('hidden')) {
      if (e.code === 'Digit1') selectPerk(0);
      if (e.code === 'Digit2') selectPerk(1);
      if (e.code === 'Digit3') selectPerk(2);
      return;
    }

    if (e.code === 'Tab') {
      e.preventDefault();
      const am = document.getElementById('armory-modal');
      if (am) {
        const isHidden = am.classList.toggle('hidden');
        ReadModels.SessionView.paused = !isHidden;
        if (!isHidden && typeof WeaponSystem !== 'undefined') {
          WeaponSystem.renderArmoryModal((w) => equipOrBagWeapon(w, true), () => {
            ReadModels.SessionView.paused = false;
          });
        }
      }
      return;
    }

    if (e.code === 'KeyM') {
      toggleBigMapModal();
      return;
    }

    if (e.code === 'KeyE') {
      if (ReadModels.SessionView.status === 'PLAYING' && ReadModels.ArmoryView.pendingDrop) {
        equipOrBagWeapon(ReadModels.ArmoryView.pendingDrop, true);
        return;
      }
      toggleEventModelModal();
      return;
    }
    if (e.code === 'KeyB' && ReadModels.SessionView.status === 'PLAYING' && ReadModels.ArmoryView.pendingDrop) {
      equipOrBagWeapon(ReadModels.ArmoryView.pendingDrop, false);
      return;
    }
    if (ReadModels.SessionView.status !== 'PLAYING' || ReadModels.SessionView.paused) return;
    if (e.code === 'KeyF') { handleWorldInteract(); return; }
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
    const lx = e.clientX - rect.left;
    const ly = e.clientY - rect.top;
    const sx = (lx - viewportCenterX) / viewScale + camX;
    const sy = (ly - viewportCenterY) / viewScale + camY;
    const iso = screenToIso(sx, sy);

    // Direct click on nearby NPC or Quest Prop interacts instead of swiping
    if (currentRoom && currentRoom.npcs) {
      const hitNpc = currentRoom.npcs.find((n) => Math.hypot(iso.x - n.x, iso.y - n.y) < 1.25 && Math.hypot(player.x - n.x, player.y - n.y) < 3.6);
      if (hitNpc) { openNpcDialog(hitNpc); return; }
    }
    if (currentRoom && currentRoom.questProps) {
      const hitProp = currentRoom.questProps.find((qp) => !qp.collected && Math.hypot(iso.x - qp.x, iso.y - qp.y) < 1.1 && Math.hypot(player.x - qp.x, player.y - qp.y) < 2.8);
      if (hitProp) { collectQuestProp(hitProp); return; }
    }

    if (Math.hypot(iso.x - player.x, iso.y - player.y) < 2.2) {
      doClawSwipe();
    } else {
      player.moveTarget = { x: iso.x, y: iso.y };
    }
  });

  document.getElementById('interact-prompt-btn')?.addEventListener('click', handleWorldInteract);
  document.getElementById('hud-weapon-slot')?.addEventListener('click', () => {
    const am = document.getElementById('armory-modal');
    if (!am) return;
    const isHidden = am.classList.toggle('hidden');
    ReadModels.SessionView.paused = !isHidden;
    if (!isHidden && typeof WeaponSystem !== 'undefined') {
      WeaponSystem.renderArmoryModal((w) => equipOrBagWeapon(w, true), () => {
        ReadModels.SessionView.paused = false;
      });
    }
  });
  document.getElementById('minimap-canvas')?.addEventListener('click', toggleBigMapModal);
  document.getElementById('btn-close-bigmap')?.addEventListener('click', toggleBigMapModal);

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
    const muteBtn = document.getElementById('mute-btn');
    muteBtn.innerHTML = sfx.muted ? '🔇 <span class="btn-label">Muted</span>' : '🔊 <span class="btn-label">SFX</span>';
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
