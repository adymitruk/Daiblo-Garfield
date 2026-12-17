/**
 * Event Sourcing & CQRS Core — Strictly derived from event-model.emd.md (8 Workflows, 43 Slices)
 * Preserves full backward compatibility with legacy persisted IndexedDB events.
 */

const EVENT_TYPES = Object.freeze({
  // WFL1: DungeonRun
  RunStarted: 'RunStarted',
  RoomEntered: 'RoomEntered',       // Legacy v1 event retained for replay
  SectorExplored: 'SectorExplored',
  RunEnded: 'RunEnded',

  // WFL2: Locomotion
  GarfieldSteered: 'GarfieldSteered',
  GarfieldJumped: 'GarfieldJumped',
  GarfieldDashed: 'GarfieldDashed',

  // WFL3: QuestsAndDialog
  NPCDialogAdvanced: 'NPCDialogAdvanced',
  QuestAccepted: 'QuestAccepted',
  QuestProgressed: 'QuestProgressed',
  QuestCompleted: 'QuestCompleted',
  MazeGateUnlocked: 'MazeGateUnlocked',

  // WFL4: CombatAndWorld
  EnemySpawned: 'EnemySpawned',
  EnemyAttackTelegraphed: 'EnemyAttackTelegraphed',
  EnemyDefeated: 'EnemyDefeated',
  MysteryBlockSmashed: 'MysteryBlockSmashed',
  BossDefeated: 'BossDefeated',

  // WFL5: ArmoryAndLoot
  WeaponDropped: 'WeaponDropped',
  WeaponEquipped: 'WeaponEquipped',

  // WFL6: CharacterGrowth
  XPGranted: 'XPGranted',
  RunPerkSelected: 'RunPerkSelected',

  // WFL7: SanctuaryMeta
  LasagnaCoinsDeposited: 'LasagnaCoinsDeposited',
  PermanentUpgradePurchased: 'PermanentUpgradePurchased',
  PermanentUpgradeRejected: 'PermanentUpgradeRejected',
  ChapterUnlocked: 'ChapterUnlocked',
  LevelCheckpointUnlocked: 'LevelCheckpointUnlocked', // Legacy v1 event retained for replay

  // WFL8: Persistence
  EventBatchFlushed: 'EventBatchFlushed'
});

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
  for (const u of UPGRADE_CATALOG) m[u.key] = 0;
  return m;
}

const ReadModels = {
  SessionView: {
    status: 'TITLE',
    paused: false,
    startTime: 0,
    runId: 'RUN-0'
  },
  DungeonHUDView: {
    hp: 100, maxHp: 100,
    mp: 100, maxMp: 100,
    mpRegen: 6.5,
    lvl: 1, xp: 0, nextXp: 90,
    atk: 20, speed: 4.5, combo: 0,
    stompMult: 1, slamMult: 1, slamRadiusBonus: 0,
    dashCdMult: 1, clawCdMult: 1, jumpBonus: 0,
    coinMult: 1, lifesteal: 0, bossDmgMult: 1,
    perks: []
  },
  InventoryView: {
    potions: 2,
    lasagna: 0,
    lootCount: 0,
    runCoins: 0
  },
  StoryView: {
    levelNum: 1,
    dungeonNum: 1,
    roomNum: 1,
    chapterTitle: 'The Kitchen Siege',
    comicYear: 1980,
    roomName: 'Kitchen Foyer',
    activeQuote: 'Diet week begins as talking scales occupy the pantry.',
    loreSynopsis: '',
    mazeShape: '',
    unlockedGates: 0
  },
  ExplorationView: {
    currentSectorId: '',
    currentSectorName: '',
    mazeShape: '',
    totalWalkable: 0,
    revealedCount: 0,
    pctRevealed: 0,
    visitedSectors: []
  },
  QuestView: {
    activeQuests: [],
    completedQuestIds: [],
    unlockedGates: [],
    objectiveProgress: {}
  },
  DialogView: {
    open: false,
    npcId: '',
    npcName: '',
    npcRole: '',
    pageNum: 1,
    lineText: ''
  },
  ArmoryView: {
    equippedWeapon: null,
    bag: [],
    pendingDrop: null,
    dropsSeen: 0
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
  VictoryView: {
    enemiesDefeated: 0,
    blocksSmashed: 0,
    durationSec: 0
  }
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
  cmdCounts: {},
  evtCounts: {},
  _pendingBatch: [],
  _isFlushing: false,
  _flushTimer: null,
  _batchSeq: 0,
  _steerThrottleAt: 0,

  initPersistence() {
    return this.init();
  },

  init() {
    this._scheduleBatchLoop();
    if (typeof indexedDB === 'undefined') {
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
        this.evtCounts[EVENT_TYPES.EventBatchFlushed] = (this.evtCounts[EVENT_TYPES.EventBatchFlushed] || 0) + 1;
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
    ReadModels.ExplorationView = {
      currentSectorId: '',
      currentSectorName: '',
      mazeShape: '',
      totalWalkable: 0,
      revealedCount: 0,
      pctRevealed: 0,
      visitedSectors: []
    };
    ReadModels.QuestView = {
      activeQuests: [],
      completedQuestIds: [],
      unlockedGates: [],
      objectiveProgress: {}
    };
    ReadModels.DialogView = {
      open: false,
      npcId: '',
      npcName: '',
      npcRole: '',
      pageNum: 1,
      lineText: ''
    };
    ReadModels.ArmoryView = {
      equippedWeapon: typeof WeaponSystem !== 'undefined' ? WeaponSystem.createStarterWeapon() : null,
      bag: [],
      pendingDrop: null,
      dropsSeen: 0
    };
    if (ReadModels.ArmoryView.equippedWeapon) {
      ReadModels.ArmoryView.bag.push(ReadModels.ArmoryView.equippedWeapon);
    }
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

    this._pendingBatch.push(entry);
    ReadModels.PersistenceView.pendingCount = this._pendingBatch.length;

    if (
      evtType === EVENT_TYPES.RunEnded ||
      evtType === EVENT_TYPES.PermanentUpgradePurchased ||
      evtType === EVENT_TYPES.ChapterUnlocked ||
      evtType === EVENT_TYPES.LevelCheckpointUnlocked ||
      evtType === EVENT_TYPES.QuestCompleted ||
      evtType === EVENT_TYPES.WeaponEquipped
    ) {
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
    case EVENT_TYPES.RunStarted:
      m.totalRuns = Math.max(m.totalRuns, 1);
      if (p.levelNum) {
        const tag = `${p.levelNum}-${p.dungeonNum || 1}`;
        if (tag > m.highestDungeonReached) m.highestDungeonReached = tag;
      }
      break;
    case EVENT_TYPES.BossDefeated:
      m.totalBossesDefeated += 1;
      break;
    case EVENT_TYPES.LasagnaCoinsDeposited:
      m.bankedCoins += Number(p.finalCoins || 0);
      break;
    case EVENT_TYPES.PermanentUpgradePurchased:
      if (p.upgradeId) {
        m.upgrades[p.upgradeId] = Math.max(m.upgrades[p.upgradeId] || 0, Number(p.newRank || 1));
        m.bankedCoins = Math.max(0, m.bankedCoins - Number(p.coinCost || 0));
      }
      break;
    case EVENT_TYPES.ChapterUnlocked:
      m.highestLevelUnlocked = Math.max(m.highestLevelUnlocked, Number(p.nextChapter || p.unlockedLevel || 1));
      break;
    case EVENT_TYPES.LevelCheckpointUnlocked: // Legacy compatibility
      m.highestLevelUnlocked = Math.max(m.highestLevelUnlocked, Number(p.unlockedLevel || 1));
      break;
  }
}

function projectReadModels(entry) {
  const p = entry.payload || {};
  projectMetaEvent(entry);

  switch (entry.type) {
    case EVENT_TYPES.RunStarted:
      ReadModels.StoryView = {
        levelNum: p.levelNum || 1,
        dungeonNum: p.dungeonNum || 1,
        roomNum: 1,
        chapterTitle: p.levelTitle || p.chapterTitle || 'The Kitchen Siege',
        comicYear: p.comicYear || 1980,
        roomName: p.startingSector || p.roomName || 'Kitchen Foyer',
        activeQuote: p.loreSynopsis || p.storyQuote || '',
        loreSynopsis: p.loreSynopsis || p.storyQuote || '',
        mazeShape: p.mazeShape || '',
        unlockedGates: 0
      };
      if (p.startingSector) {
        ReadModels.ExplorationView.currentSectorName = p.startingSector;
        ReadModels.ExplorationView.mazeShape = p.mazeShape || '';
      }
      break;

    case EVENT_TYPES.RoomEntered: // Legacy compatibility
      ReadModels.StoryView.dungeonNum = p.dungeonNum || ReadModels.StoryView.dungeonNum;
      ReadModels.StoryView.roomNum = p.roomNum || ReadModels.StoryView.roomNum;
      ReadModels.StoryView.roomName = p.roomName || ReadModels.StoryView.roomName;
      ReadModels.StoryView.activeQuote = p.roomQuip || ReadModels.StoryView.activeQuote;
      break;

    case EVENT_TYPES.SectorExplored:
      ReadModels.ExplorationView.currentSectorId = p.sectorId || '';
      ReadModels.ExplorationView.currentSectorName = p.sectorName || '';
      if (p.sectorId && !ReadModels.ExplorationView.visitedSectors.includes(p.sectorId)) {
        ReadModels.ExplorationView.visitedSectors.push(p.sectorId);
      }
      ReadModels.StoryView.roomName = p.sectorName || ReadModels.StoryView.roomName;
      ReadModels.StoryView.activeQuote = p.sectorQuip || ReadModels.StoryView.activeQuote;
      break;

    case EVENT_TYPES.NPCDialogAdvanced:
      ReadModels.DialogView = {
        open: true,
        npcId: p.npcId || '',
        npcName: p.npcName || '',
        npcRole: p.npcRole || '',
        pageNum: p.pageNum || 1,
        lineText: p.lineText || ''
      };
      break;

    case EVENT_TYPES.QuestAccepted:
      if (p.questId && !ReadModels.QuestView.activeQuests.some((q) => q.id === p.questId)) {
        ReadModels.QuestView.activeQuests.push({
          id: p.questId,
          title: p.questTitle || p.questId,
          target: p.objectiveTarget || 1,
          progress: ReadModels.QuestView.objectiveProgress[p.questId] || 0,
          rewardSummary: p.rewardSummary || ''
        });
      }
      break;

    case EVENT_TYPES.QuestProgressed:
      if (p.questId) {
        const val = Number(p.progressVal || 0);
        ReadModels.QuestView.objectiveProgress[p.questId] = val;
        const q = ReadModels.QuestView.activeQuests.find((x) => x.id === p.questId);
        if (q) q.progress = val;
      }
      break;

    case EVENT_TYPES.QuestCompleted:
      if (p.questId && !ReadModels.QuestView.completedQuestIds.includes(p.questId)) {
        ReadModels.QuestView.completedQuestIds.push(p.questId);
      }
      break;

    case EVENT_TYPES.MazeGateUnlocked:
      if (p.gateId && !ReadModels.QuestView.unlockedGates.includes(p.gateId)) {
        ReadModels.QuestView.unlockedGates.push(p.gateId);
        ReadModels.StoryView.unlockedGates = ReadModels.QuestView.unlockedGates.length;
      }
      break;

    case EVENT_TYPES.EnemyDefeated:
      ReadModels.VictoryView.enemiesDefeated += 1;
      ReadModels.InventoryView.runCoins += Number(p.coinsDropped || 0);
      break;

    case EVENT_TYPES.MysteryBlockSmashed:
      ReadModels.VictoryView.blocksSmashed += 1;
      ReadModels.InventoryView.lootCount += 1;
      ReadModels.InventoryView.runCoins += Number(p.coinsDropped || 0);
      break;

    case EVENT_TYPES.BossDefeated:
      ReadModels.InventoryView.runCoins += Number(p.coinsDropped || 0);
      break;

    case EVENT_TYPES.XPGranted:
      ReadModels.DungeonHUDView.xp += Number(p.xpGranted || p.pendingXp || 0);
      break;

    case EVENT_TYPES.WeaponDropped:
      ReadModels.ArmoryView.dropsSeen += 1;
      if (p.weaponObj) {
        ReadModels.ArmoryView.pendingDrop = p.weaponObj;
      }
      break;

    case EVENT_TYPES.WeaponEquipped:
      if (p.weaponObj) {
        ReadModels.ArmoryView.equippedWeapon = p.weaponObj;
        if (!ReadModels.ArmoryView.bag.some((w) => w.id === p.weaponObj.id)) {
          if (ReadModels.ArmoryView.bag.length >= 4) ReadModels.ArmoryView.bag.shift();
          ReadModels.ArmoryView.bag.push(p.weaponObj);
        }
        ReadModels.ArmoryView.pendingDrop = null;
      }
      break;

    case EVENT_TYPES.RunPerkSelected:
      if (p.perkName) ReadModels.DungeonHUDView.perks.push(p.perkName);
      break;

    case EVENT_TYPES.RunEnded:
      ReadModels.SessionView.status = p.outcome || 'DEFEAT';
      ReadModels.VictoryView.durationSec = Math.round((performance.now() - ReadModels.SessionView.startTime) / 1000);
      break;
  }
}

const CommandHandler = {
  dispatch(cmd, payload = {}) {
    switch (cmd) {
      // WFL1
      case 'StartRun':
        return EventStore.append(cmd, EVENT_TYPES.RunStarted, { runId: ReadModels.SessionView.runId, ...payload });
      case 'EnterRoom': // Legacy alias
        return EventStore.append(cmd, EVENT_TYPES.RoomEntered, { runId: ReadModels.SessionView.runId, ...payload });
      case 'ExploreSector':
        return EventStore.append(cmd, EVENT_TYPES.SectorExplored, { runId: ReadModels.SessionView.runId, ...payload });

      // WFL2 (Steer throttled to avoid memory bloat)
      case 'SteerGarfield': {
        const now = performance.now();
        if (now - EventStore._steerThrottleAt < 1400) return null;
        EventStore._steerThrottleAt = now;
        return EventStore.append(cmd, EVENT_TYPES.GarfieldSteered, {
          moveId: `MV-${Date.now().toString(36)}`,
          runId: ReadModels.SessionView.runId,
          ...payload
        });
      }
      case 'JumpPlatform':
        return EventStore.append(cmd, EVENT_TYPES.GarfieldJumped, {
          jumpId: `JMP-${Date.now().toString(36)}`,
          runId: ReadModels.SessionView.runId,
          ...payload
        });
      case 'DashAcrossGap':
        return EventStore.append(cmd, EVENT_TYPES.GarfieldDashed, {
          dashId: `DSH-${Date.now().toString(36)}`,
          runId: ReadModels.SessionView.runId,
          ...payload
        });

      // WFL3
      case 'AdvanceNPCDialog':
        return EventStore.append(cmd, EVENT_TYPES.NPCDialogAdvanced, { runId: ReadModels.SessionView.runId, ...payload });
      case 'AcceptLevelQuest':
        return EventStore.append(cmd, EVENT_TYPES.QuestAccepted, { runId: ReadModels.SessionView.runId, ...payload });
      case 'RecordQuestProgress':
        return EventStore.append(cmd, EVENT_TYPES.QuestProgressed, { runId: ReadModels.SessionView.runId, ...payload });
      case 'CompleteQuest':
        return EventStore.append(cmd, EVENT_TYPES.QuestCompleted, { runId: ReadModels.SessionView.runId, ...payload });
      case 'UnlockMazeGate':
        return EventStore.append(cmd, EVENT_TYPES.MazeGateUnlocked, { runId: ReadModels.SessionView.runId, ...payload });

      // WFL4
      case 'SpawnMazeEnemy':
        return EventStore.append(cmd, EVENT_TYPES.EnemySpawned, { ...payload });
      case 'TelegraphEnemyAttack':
        return EventStore.append(cmd, EVENT_TYPES.EnemyAttackTelegraphed, { ...payload });
      case 'DefeatEnemy':
        return EventStore.append(cmd, EVENT_TYPES.EnemyDefeated, { runId: ReadModels.SessionView.runId, ...payload });
      case 'SmashMysteryBlock':
        return EventStore.append(cmd, EVENT_TYPES.MysteryBlockSmashed, { runId: ReadModels.SessionView.runId, ...payload });
      case 'DefeatLevelBoss': {
        EventStore.append(cmd, EVENT_TYPES.BossDefeated, { runId: ReadModels.SessionView.runId, ...payload });
        const cleared = Number(payload.chapterCleared || payload.levelNum || 1);
        if (cleared < 4 && cleared >= ReadModels.MetaView.highestLevelUnlocked) {
          const nextChapter = cleared + 1;
          EventStore.append('UnlockChapter', EVENT_TYPES.ChapterUnlocked, {
            unlockEvtId: `CHP-${nextChapter}`,
            chapterCleared: cleared,
            nextChapter
          });
        }
        return true;
      }

      // WFL5
      case 'DropRolledWeapon':
        return EventStore.append(cmd, EVENT_TYPES.WeaponDropped, { runId: ReadModels.SessionView.runId, ...payload });
      case 'EquipWeapon':
        return EventStore.append(cmd, EVENT_TYPES.WeaponEquipped, { runId: ReadModels.SessionView.runId, ...payload });

      // WFL6
      case 'GrantCombatXP':
        return EventStore.append(cmd, EVENT_TYPES.XPGranted, {
          xpEventId: `XP-${Date.now().toString(36)}`,
          runId: ReadModels.SessionView.runId,
          xpGranted: Number(payload.xpGranted || payload.pendingXp || 0)
        });
      case 'SelectRunPerk':
        return EventStore.append(cmd, EVENT_TYPES.RunPerkSelected, { runId: ReadModels.SessionView.runId, ...payload });

      // WFL7
      case 'EndRun':
        EventStore.append(cmd, EVENT_TYPES.RunEnded, { runId: ReadModels.SessionView.runId, ...payload });
        if ((payload.finalCoins || 0) > 0) {
          EventStore.append('DepositLasagnaCoins', EVENT_TYPES.LasagnaCoinsDeposited, {
            depositId: `DEP-${Date.now().toString(36)}`,
            runId: ReadModels.SessionView.runId,
            finalCoins: payload.finalCoins
          });
        }
        return true;
      case 'PurchasePermanentUpgrade': {
        const upg = UPGRADE_CATALOG.find((u) => (u.key || u.id) === payload.upgradeId);
        if (!upg) return { ok: false, reason: 'Unknown upgrade' };
        const uKey = upg.key || upg.id;
        const curRank = ReadModels.MetaView.upgrades[uKey] || 0;
        if (curRank >= upg.maxRank) return { ok: false, reason: 'Max rank reached!' };
        const cost = getUpgradeCost(uKey, curRank);
        if (ReadModels.MetaView.bankedCoins < cost) {
          ReadModels.MetaView.lastShopError = `Need ${cost} coins (have ${ReadModels.MetaView.bankedCoins})`;
          EventStore.append(cmd, EVENT_TYPES.PermanentUpgradeRejected, {
            upgradeId: uKey,
            coinCost: cost,
            reason: 'Not enough Lasagna Coins!'
          });
          return { ok: false, reason: ReadModels.MetaView.lastShopError };
        }
        ReadModels.MetaView.lastShopError = '';
        EventStore.append(cmd, EVENT_TYPES.PermanentUpgradePurchased, {
          purchaseId: `PUR-${Date.now().toString(36)}`,
          upgradeId: uKey,
          upgradeName: upg.name,
          newRank: curRank + 1,
          coinCost: cost
        });
        return { ok: true, newRank: curRank + 1 };
      }
      case 'UnlockChapter':
        return EventStore.append(cmd, EVENT_TYPES.ChapterUnlocked, { ...payload });
      default:
        return EventStore.append(cmd, cmd, { runId: ReadModels.SessionView.runId, ...payload });
    }
  }
};

function getUpgradeNextCost(upgradeId) {
  const upg = UPGRADE_CATALOG.find((u) => u.id === upgradeId);
  if (!upg) return 9999;
  const r = ReadModels.MetaView.upgrades[upgradeId] || 0;
  if (r >= upg.maxRank) return Infinity;
  return upg.baseCost + r * upg.costStep;
}

function getUpgradeRankText(upgradeId) {
  const upg = UPGRADE_CATALOG.find((u) => u.id === upgradeId);
  if (!upg) return '0/0';
  return `${ReadModels.MetaView.upgrades[upgradeId] || 0}/${upg.maxRank}`;
}

const CANONICAL_EMD_REMOTE_URL = 'https://raw.githubusercontent.com/adymitruk/Daiblo-Garfield/main/event-model.emd.md';
const CANONICAL_EMD_VIEWER_URL = `https://eventmodeling.ai/emd/?url=${encodeURIComponent(CANONICAL_EMD_REMOTE_URL)}`;

async function buildLiveEventModelingUrl(markdownUrl = './event-model.emd.md') {
  try {
    const res = await fetch(markdownUrl, { cache: 'no-cache' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const text = await res.text();
    if (typeof CompressionStream !== 'undefined') {
      const stream = new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'));
      const buf = await new Response(stream).arrayBuffer();
      const bytes = new Uint8Array(buf);
      let bin = '';
      for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
      const b64url = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      return `https://eventmodeling.ai/emd/#emd-gz=${b64url}`;
    }
  } catch (_) {}
  return CANONICAL_EMD_VIEWER_URL;
}

async function openInEventModelingAI(ev) {
  if (ev) ev.preventDefault();
  const win = window.open('about:blank', '_blank');
  const url = await buildLiveEventModelingUrl('./event-model.emd.md');
  if (win) {
    win.location.href = url;
  } else {
    window.open(url, '_blank');
  }
}

function updateEventModelUI() {
  const btnCount = document.getElementById('em-btn-count');
  if (btnCount) btnCount.textContent = String(EventStore.events.length);

  const pv = ReadModels.PersistenceView;
  const syncBadge = document.getElementById('idb-sync-badge');
  if (syncBadge) {
    syncBadge.textContent = `IDB: ${pv.persistedCount} saved • ${pv.pendingCount} pending`;
  }

  Object.keys(EventStore.cmdCounts).forEach(cmd => {
    const el = document.getElementById(`cnt-cmd-${cmd}`);
    if (el) el.textContent = String(EventStore.cmdCounts[cmd]);
  });

  Object.values(EVENT_TYPES).forEach(evt => {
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

  const listEl = document.getElementById('em-event-log');
  if (listEl) {
    const recent = EventStore.events.slice(-14).reverse();
    listEl.innerHTML = recent.map((e) => {
      const tagColor =
        e.type.includes('Rejected') ? '#ef4444' :
        e.type.includes('Quest') || e.type.includes('Dialog') || e.type.includes('Gate') ? '#a855f7' :
        e.type.includes('Weapon') ? '#38bdf8' :
        e.type.includes('Purchased') || e.type.includes('Deposited') || e.type.includes('Chapter') ? '#fbbf24' :
        e.type.includes('Boss') ? '#f97316' : '#4ade80';
      return `<div class="em-log-row">
        <span class="em-seq">#${e.id}</span>
        <span class="em-type" style="color:${tagColor}">${e.type}</span>
        <span class="em-meta">${e.payload.questTitle || e.payload.weaponName || e.payload.npcName || e.payload.bossName || e.payload.sectorName || e.payload.upgradeName || e.payload.levelTitle || e.cmd}</span>
      </div>`;
    }).join('');
  }

  const syncEl = document.getElementById('em-sync-status');
  if (syncEl) {
    syncEl.textContent = pv.ready
      ? `IndexedDB Synced: ${pv.persistedCount} saved • Pending: ${pv.pendingCount} (${pv.lastBatchId})`
      : 'Connecting IndexedDB...';
  }

  const hudSync = document.getElementById('hud-db-badge');
  if (hudSync) {
    hudSync.textContent = pv.ready ? `DB: ${pv.persistedCount}` : 'DB: ...';
  }
}
