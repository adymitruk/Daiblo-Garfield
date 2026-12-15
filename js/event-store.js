/* =========================================================================
   NON-BLOCKING BATCHED INDEXEDDB EVENT STORE + META-UPGRADES + EMD LINKER
   ========================================================================= */
const EVENT_TYPES = [
  'RunStarted', 'RoomEntered', 'EnemyDefeated', 'MysteryBlockSmashed',
  'BossDefeated', 'XPGranted', 'RunPerkSelected', 'RunEnded',
  'LasagnaCoinsDeposited', 'PermanentUpgradePurchased', 'LevelCheckpointUnlocked',
  'EventBatchFlushed'
];

const UPGRADE_CATALOG = [
  { key: 'ironStomach', name: 'Iron Stomach', icon: '🛡️', desc: '+25 Max HP per rank', maxRank: 8, baseCost: 35 },
  { key: 'napReserve', name: 'Deep Nap Reserve', icon: '💤', desc: '+20 Max MP & +1.2 MP/s', maxRank: 6, baseCost: 40 },
  { key: 'razorClaws', name: 'Razor Claws', icon: '⚔️', desc: '+7 Base ATK per rank', maxRank: 10, baseCost: 45 },
  { key: 'lasagnaLayers', name: 'Extra Lasagna Layers', icon: '🍝', desc: '+22% Slam DMG & +0.35 radius', maxRank: 6, baseCost: 55 },
  { key: 'tripleEspresso', name: 'Triple-Shot Espresso', icon: '☕', desc: '+8% Speed & -10% Dash CD', maxRank: 6, baseCost: 50 },
  { key: 'pookyCharm', name: "Pooky's Lucky Charm", icon: '🧸', desc: '+25% Lasagna Coins earned', maxRank: 6, baseCost: 45 },
  { key: 'bouncyBelly', name: 'Bouncy Belly', icon: '🦘', desc: '+25% Stomp DMG & +28 Jump', maxRank: 6, baseCost: 45 },
  { key: 'thermos', name: 'Emergency Thermos', icon: '🧪', desc: '+1 Starting Espresso Potion', maxRank: 5, baseCost: 65 }
];

const RUN_PERKS = [
  { id: 'mozzarellaShield', name: 'Extra Mozzarella Shield', icon: '🧀', desc: '+35 Max HP & full heal' },
  { id: 'stompCrit', name: 'Double-Stomp Impact', icon: '🥾', desc: '+40% Head-Stomp damage' },
  { id: 'marinaraNova', name: 'Boiling Marinara Slam', icon: '🌋', desc: '+35% Lasagna Slam AoE & -0.4s CD' },
  { id: 'greasedClaws', name: '3 AM Curtain Claws', icon: '⚡', desc: '+10 ATK & -20% Claw Swipe CD' },
  { id: 'odieSprint', name: "Odie's Hyper Zoomies", icon: '🐕', desc: '+18% Move Speed & +15% Crit' },
  { id: 'napVamp', name: 'Catnap Lifesteal', icon: '🩸', desc: 'Heal +4 HP on every kill' },
  { id: 'pookyBlessing', name: "Pooky's Blessing", icon: '🧸', desc: '+35% Coins & +2 Potions now' },
  { id: 'espressoSurge', name: 'Endless Espresso', icon: '☕', desc: '+30 Max MP & +4 MP/sec regen' },
  { id: 'mondaySlayer', name: 'Monday Slayer', icon: '📅', desc: '+30% Boss & Elite damage' }
];

function getUpgradeCost(key, rank) {
  const def = UPGRADE_CATALOG.find(u => u.key === key);
  if (!def) return 9999;
  return Math.round(def.baseCost * Math.pow(1.48, rank));
}

function getEmptyUpgradesMap() {
  const m = {};
  UPGRADE_CATALOG.forEach(u => { m[u.key] = 0; });
  return m;
}

const ReadModels = {
  SessionView: { status: 'TITLE', paused: false, startTime: 0, runId: 'RUN-0' },
  DungeonHUDView: {
    hp: 100, maxHp: 100, mp: 100, maxMp: 100, mpRegen: 4.5,
    lvl: 1, xp: 0, nextXp: 90, atk: 20, speed: 5.4, combo: 0,
    stompMult: 1, slamMult: 1, slamRadiusBonus: 0, dashCdMult: 1,
    clawCdMult: 1, jumpBonus: 0, coinMult: 1, lifesteal: 0, bossDmgMult: 1,
    perks: []
  },
  InventoryView: { potions: 3, lasagna: 0, lootCount: 0, runCoins: 0 },
  StoryView: {
    levelNum: 1, dungeonNum: 1, roomNum: 1,
    chapterTitle: 'The Talking Scale Ambush',
    comicYear: '1980',
    roomName: 'Kitchen Scale Foyer',
    activeQuote: '1980: Jon bought a talking scale. It insulted Garfield\'s weight—and chose violence.'
  },
  MetaView: {
    bankedCoins: 0,
    upgrades: getEmptyUpgradesMap(),
    highestLevelUnlocked: 1,
    selectedStartLevel: 1,
    highestDungeonReached: '1-1',
    totalRuns: 0,
    totalBossesDefeated: 0,
    lastShopError: ''
  },
  PersistenceView: {
    ready: false,
    persistedCount: 0,
    pendingCount: 0,
    lastBatchId: '-',
    lastFlushMs: 0
  },
  VictoryView: { enemiesDefeated: 0, blocksSmashed: 0, durationSec: 0 }
};

function computeMetaStartingStats() {
  const up = ReadModels.MetaView.upgrades;
  return {
    maxHp: 100 + (up.ironStomach || 0) * 25,
    maxMp: 100 + (up.napReserve || 0) * 20,
    mpRegen: 4.5 + (up.napReserve || 0) * 1.2,
    atk: 20 + (up.razorClaws || 0) * 7,
    speed: 5.4 * (1 + (up.tripleEspresso || 0) * 0.08),
    dashCdMult: Math.pow(0.90, up.tripleEspresso || 0),
    slamMult: 1 + (up.lasagnaLayers || 0) * 0.22,
    slamRadiusBonus: (up.lasagnaLayers || 0) * 0.35,
    coinMult: 1 + (up.pookyCharm || 0) * 0.25,
    stompMult: 1 + (up.bouncyBelly || 0) * 0.25,
    jumpBonus: (up.bouncyBelly || 0) * 28,
    startingPotions: 3 + (up.thermos || 0)
  };
}

const EventStore = {
  dbName: 'GarfieldSanctuaryEventStore',
  storeName: 'events',
  db: null,
  events: [],
  _pendingBatch: [],
  _isFlushing: false,
  _flushTimer: null,
  _batchSeq: 0,
  cmdCounts: {},
  evtCounts: {},

  initPersistence() {
    this._scheduleBatchLoop();
    window.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') this.flushNow();
    });
    window.addEventListener('pagehide', () => this.flushNow());

    if (!window.indexedDB) {
      ReadModels.PersistenceView.ready = true;
      updateEventModelUI();
      return;
    }

    try {
      const req = indexedDB.open(this.dbName, 1);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(this.storeName)) {
          db.createObjectStore(this.storeName, { keyPath: 'seq', autoIncrement: true });
        }
      };
      req.onsuccess = (e) => {
        this.db = e.target.result;
        this._replaySavedEvents();
      };
      req.onerror = () => {
        ReadModels.PersistenceView.ready = true;
        updateEventModelUI();
      };
    } catch (_) {
      ReadModels.PersistenceView.ready = true;
      updateEventModelUI();
    }
  },

  _replaySavedEvents() {
    if (!this.db) return;
    try {
      const tx = this.db.transaction(this.storeName, 'readonly');
      const req = tx.objectStore(this.storeName).getAll();
      req.onsuccess = () => {
        const saved = Array.isArray(req.result) ? req.result : [];
        this.events = saved.slice(-300);
        this.cmdCounts = {};
        this.evtCounts = {};
        ReadModels.MetaView.bankedCoins = 0;
        ReadModels.MetaView.upgrades = getEmptyUpgradesMap();
        ReadModels.MetaView.highestLevelUnlocked = 1;
        ReadModels.MetaView.totalRuns = 0;
        ReadModels.MetaView.totalBossesDefeated = 0;

        for (const ev of saved) {
          this.cmdCounts[ev.cmd] = (this.cmdCounts[ev.cmd] || 0) + 1;
          this.evtCounts[ev.type] = (this.evtCounts[ev.type] || 0) + 1;
          projectMetaEvent(ev);
        }

        ReadModels.MetaView.selectedStartLevel = Math.min(
          ReadModels.MetaView.selectedStartLevel || 1,
          ReadModels.MetaView.highestLevelUnlocked
        );
        ReadModels.PersistenceView.ready = true;
        ReadModels.PersistenceView.persistedCount = saved.length;
        updateEventModelUI();
        if (typeof renderShopUI === 'function') renderShopUI();
      };
    } catch (_) {
      ReadModels.PersistenceView.ready = true;
      updateEventModelUI();
    }
  },

  _scheduleBatchLoop() {
    if (this._flushTimer) clearInterval(this._flushTimer);
    this._flushTimer = setInterval(() => {
      if (!this._pendingBatch.length || this._isFlushing) return;
      if (typeof requestIdleCallback === 'function') {
        requestIdleCallback(() => this.flushNow(), { timeout: 500 });
      } else {
        setTimeout(() => this.flushNow(), 0);
      }
    }, 1500);
  },

  flushNow() {
    if (!this.db || this._isFlushing || !this._pendingBatch.length) return;
    this._isFlushing = true;
    const batch = this._pendingBatch.splice(0, this._pendingBatch.length);
    const t0 = performance.now();
    this._batchSeq += 1;
    const batchId = `B-${this._batchSeq}`;

    try {
      const tx = this.db.transaction(this.storeName, 'readwrite');
      const store = tx.objectStore(this.storeName);
      for (let i = 0; i < batch.length; i++) {
        store.add(batch[i]);
      }
      tx.oncomplete = () => {
        this._isFlushing = false;
        ReadModels.PersistenceView.persistedCount += batch.length;
        ReadModels.PersistenceView.pendingCount = this._pendingBatch.length;
        ReadModels.PersistenceView.lastBatchId = batchId;
        ReadModels.PersistenceView.lastFlushMs = Math.round((performance.now() - t0) * 10) / 10;
        this.evtCounts['EventBatchFlushed'] = (this.evtCounts['EventBatchFlushed'] || 0) + 1;
        this.cmdCounts['FlushEventBatch'] = (this.cmdCounts['FlushEventBatch'] || 0) + 1;
        updateEventModelUI();
      };
      tx.onerror = () => {
        this._isFlushing = false;
        this._pendingBatch.unshift(...batch);
        ReadModels.PersistenceView.pendingCount = this._pendingBatch.length;
      };
    } catch (_) {
      this._isFlushing = false;
      this._pendingBatch.unshift(...batch);
    }
  },

  async resetSavedProgress() {
    this._pendingBatch = [];
    this.events = [];
    this.cmdCounts = {};
    this.evtCounts = {};
    ReadModels.MetaView.bankedCoins = 0;
    ReadModels.MetaView.upgrades = getEmptyUpgradesMap();
    ReadModels.MetaView.highestLevelUnlocked = 1;
    ReadModels.MetaView.selectedStartLevel = 1;
    ReadModels.MetaView.highestDungeonReached = '1-1';
    ReadModels.MetaView.totalRuns = 0;
    ReadModels.MetaView.totalBossesDefeated = 0;
    ReadModels.PersistenceView.persistedCount = 0;
    ReadModels.PersistenceView.pendingCount = 0;
    ReadModels.PersistenceView.lastBatchId = '-';

    if (this.db) {
      await new Promise((resolve) => {
        try {
          const tx = this.db.transaction(this.storeName, 'readwrite');
          tx.objectStore(this.storeName).clear();
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch (_) { resolve(); }
      });
    }
    updateEventModelUI();
    if (typeof renderShopUI === 'function') renderShopUI();
  },

  resetRun(startLevelNum = 1) {
    const stats = computeMetaStartingStats();
    ReadModels.MetaView.totalRuns += 1;
    const runId = `RUN-${ReadModels.MetaView.totalRuns}`;

    ReadModels.SessionView = {
      status: 'PLAYING',
      paused: false,
      startTime: performance.now(),
      runId
    };
    ReadModels.DungeonHUDView = {
      hp: stats.maxHp, maxHp: stats.maxHp,
      mp: stats.maxMp, maxMp: stats.maxMp,
      mpRegen: stats.mpRegen,
      lvl: 1, xp: 0, nextXp: 90,
      atk: stats.atk, speed: stats.speed, combo: 0,
      stompMult: stats.stompMult,
      slamMult: stats.slamMult,
      slamRadiusBonus: stats.slamRadiusBonus,
      dashCdMult: stats.dashCdMult,
      clawCdMult: 1,
      jumpBonus: stats.jumpBonus,
      coinMult: stats.coinMult,
      lifesteal: 0,
      bossDmgMult: 1,
      perks: []
    };
    ReadModels.InventoryView = {
      potions: stats.startingPotions,
      lasagna: 0,
      lootCount: 0,
      runCoins: 0
    };
    ReadModels.VictoryView = { enemiesDefeated: 0, blocksSmashed: 0, durationSec: 0 };
    ReadModels.MetaView.selectedStartLevel = startLevelNum;
    updateEventModelUI();
  },

  append(cmd, evtType, payload = {}) {
    const entry = {
      id: (this.events.length ? this.events[this.events.length - 1].id : 0) + 1,
      ts: new Date().toLocaleTimeString(),
      cmd,
      type: evtType,
      payload
    };
    this.events.push(entry);
    if (this.events.length > 300) this.events.shift();
    this.cmdCounts[cmd] = (this.cmdCounts[cmd] || 0) + 1;
    this.evtCounts[evtType] = (this.evtCounts[evtType] || 0) + 1;

    projectReadModels(entry);

    // Queue non-blocking batch write for IndexedDB (never await in game loop)
    this._pendingBatch.push(entry);
    ReadModels.PersistenceView.pendingCount = this._pendingBatch.length;

    if (evtType === 'RunEnded' || evtType === 'PermanentUpgradePurchased' || evtType === 'LevelCheckpointUnlocked') {
      setTimeout(() => this.flushNow(), 0);
    }

    updateEventModelUI();
    return entry;
  }
};

function projectMetaEvent(entry) {
  const m = ReadModels.MetaView;
  const p = entry.payload || {};
  switch (entry.type) {
    case 'RunStarted':
      m.totalRuns = Math.max(m.totalRuns, 1);
      if (p.levelNum && p.dungeonNum) {
        const tag = `${p.levelNum}-${p.dungeonNum}`;
        if (tag > m.highestDungeonReached) m.highestDungeonReached = tag;
      }
      break;
    case 'BossDefeated':
      m.totalBossesDefeated += 1;
      break;
    case 'LasagnaCoinsDeposited':
      m.bankedCoins += Number(p.finalCoins || 0);
      break;
    case 'PermanentUpgradePurchased':
      if (p.upgradeId) {
        m.upgrades[p.upgradeId] = Math.max(m.upgrades[p.upgradeId] || 0, Number(p.newRank || 1));
        m.bankedCoins = Math.max(0, m.bankedCoins - Number(p.coinCost || 0));
      }
      break;
    case 'LevelCheckpointUnlocked':
      m.highestLevelUnlocked = Math.max(m.highestLevelUnlocked, Number(p.unlockedLevel || 1));
      break;
  }
}

function projectReadModels(entry) {
  const h = ReadModels.DungeonHUDView;
  const inv = ReadModels.InventoryView;
  const v = ReadModels.VictoryView;
  const st = ReadModels.StoryView;
  const m = ReadModels.MetaView;
  const p = entry.payload || {};

  switch (entry.type) {
    case 'RunStarted':
      st.levelNum = p.levelNum || 1;
      st.dungeonNum = p.dungeonNum || 1;
      st.roomNum = 1;
      st.chapterTitle = p.chapterTitle || '';
      st.comicYear = p.comicYear || '1980';
      st.roomName = p.roomName || '';
      st.activeQuote = p.storyQuote || '';
      break;

    case 'RoomEntered':
      st.roomNum = p.roomNum || 1;
      st.roomName = p.roomName || st.roomName;
      if (p.roomQuip) st.activeQuote = p.roomQuip;
      if (p.levelNum) st.levelNum = p.levelNum;
      if (p.dungeonNum) st.dungeonNum = p.dungeonNum;
      if (p.chapterTitle) st.chapterTitle = p.chapterTitle;
      if (p.comicYear) st.comicYear = p.comicYear;
      break;

    case 'EnemyDefeated':
      v.enemiesDefeated += 1;
      inv.runCoins += Number(p.coinsDropped || 0);
      if (h.lifesteal > 0) h.hp = Math.min(h.maxHp, h.hp + h.lifesteal);
      break;

    case 'MysteryBlockSmashed':
      v.blocksSmashed += 1;
      inv.runCoins += Number(p.coinsDropped || 0);
      break;

    case 'BossDefeated':
      m.totalBossesDefeated += 1;
      inv.runCoins += Number(p.coinsDropped || 0);
      break;

    case 'XPGranted':
      h.xp += Number(p.pendingXp || 0);
      break;

    case 'RunPerkSelected':
      h.perks.push({ id: p.perkId, name: p.perkName, desc: p.perkBonus });
      break;

    case 'RunEnded':
      v.durationSec = Math.round((performance.now() - ReadModels.SessionView.startTime) / 1000);
      break;

    case 'LasagnaCoinsDeposited':
      m.bankedCoins += Number(p.finalCoins || 0);
      break;

    case 'PermanentUpgradePurchased':
      m.upgrades[p.upgradeId] = Number(p.newRank || 1);
      m.bankedCoins = Math.max(0, m.bankedCoins - Number(p.coinCost || 0));
      m.lastShopError = '';
      break;

    case 'LevelCheckpointUnlocked':
      m.highestLevelUnlocked = Math.max(m.highestLevelUnlocked, Number(p.unlockedLevel || 1));
      break;
  }
}

const CommandHandler = {
  dispatch(cmd, payload = {}) {
    const map = {
      StartRun: 'RunStarted',
      EnterRoom: 'RoomEntered',
      DefeatEnemy: 'EnemyDefeated',
      SmashMysteryBlock: 'MysteryBlockSmashed',
      DefeatLevelBoss: 'BossDefeated',
      GrantCombatXP: 'XPGranted',
      SelectRunPerk: 'RunPerkSelected',
      EndRun: 'RunEnded',
      DepositLasagnaCoins: 'LasagnaCoinsDeposited',
      PurchasePermanentUpgrade: 'PermanentUpgradePurchased',
      UnlockLevelCheckpoint: 'LevelCheckpointUnlocked'
    };
    if (map[cmd]) return EventStore.append(cmd, map[cmd], payload);
    return null;
  }
};

/* =========================================================================
   EVENTMODELING.AI/EMD DEEP-LINK BUILDER (LOCAL #emd-gz= + GITHUB ?url=)
   ========================================================================= */
const CANONICAL_EMD_REMOTE_URL = 'https://raw.githubusercontent.com/adymitruk/Daiblo-Garfield/main/event-model.emd.md';
const CANONICAL_EMD_VIEWER_URL = `https://eventmodeling.ai/emd/?url=${encodeURIComponent(CANONICAL_EMD_REMOTE_URL)}`;

async function buildLiveEventModelingUrl() {
  try {
    if (typeof CompressionStream === 'function') {
      const resp = await fetch('./event-model.emd.md', { cache: 'no-cache' });
      if (resp.ok) {
        const md = await resp.text();
        const bytes = new TextEncoder().encode(md);
        const cs = new CompressionStream('gzip');
        const writer = cs.writable.getWriter();
        const writeDone = writer.write(bytes).then(() => writer.close());
        const reader = cs.readable.getReader();
        const chunks = [];
        let total = 0;
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          if (value && value.byteLength) {
            chunks.push(value);
            total += value.byteLength;
          }
        }
        await writeDone;
        const gz = new Uint8Array(total);
        let off = 0;
        for (const c of chunks) { gz.set(c, off); off += c.byteLength; }
        let bin = '';
        for (let i = 0; i < gz.length; i++) bin += String.fromCharCode(gz[i]);
        const b64url = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
        return `https://eventmodeling.ai/emd/#emd-gz=${b64url}`;
      }
    }
  } catch (_) {}
  return CANONICAL_EMD_VIEWER_URL;
}

async function openInEventModelingAI(ev) {
  if (ev) ev.preventDefault();
  const win = window.open('about:blank', '_blank');
  const url = await buildLiveEventModelingUrl();
  if (win) {
    win.location.href = url;
  } else {
    window.open(url, '_blank');
  }
}

function updateEventModelUI() {
  const btnCount = document.getElementById('em-btn-count');
  if (btnCount) btnCount.textContent = String(EventStore.events.length);

  const syncBadge = document.getElementById('idb-sync-badge');
  if (syncBadge) {
    const pv = ReadModels.PersistenceView;
    syncBadge.textContent = `IDB: ${pv.persistedCount} saved • ${pv.pendingCount} pending`;
  }

  Object.keys(EventStore.cmdCounts).forEach(cmd => {
    const el = document.getElementById(`cnt-cmd-${cmd}`);
    if (el) el.textContent = String(EventStore.cmdCounts[cmd]);
  });

  EVENT_TYPES.forEach(evt => {
    const el = document.getElementById(`cnt-evt-${evt}`);
    if (el) el.textContent = String(EventStore.evtCounts[evt] || 0);
  });

  const logEl = document.getElementById('em-log');
  if (logEl) {
    if (!EventStore.events.length) {
      logEl.textContent = 'No events recorded yet. Enter the Catacombs to start the EventStore stream!';
    } else {
      const recent = EventStore.events.slice(-28).reverse();
      logEl.innerHTML = recent.map(e =>
        `<div class="log-entry"><span style="color:#94a3b8;">#${e.id} [${e.ts}]</span> <span style="color:#60a5fa;">${e.cmd}</span> → <span style="color:#fb923c;">${e.type}</span> <span style="color:#cbd5e1;">${JSON.stringify(e.payload)}</span></div>`
      ).join('');
    }
  }
}
