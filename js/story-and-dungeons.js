/**
 * Campaign Lore, Tactical Enemy Archetypes & Level Dispatcher (WFL1, WFL4)
 * Connects per-level non-square maze definitions (js/levels/levelN-*.js)
 * with tactical AI enemy specs, 3-phase bosses, and comic palettes.
 */

window.LEVEL_DEFINITIONS = window.LEVEL_DEFINITIONS || {};

const ROOM_SIZE = 68; // Default legacy reference ceiling; active mazes use room.width / room.height

const LEVELS = [
  {
    id: 1,
    num: 1,
    year: 1980,
    era: '1980',
    title: 'The Kitchen Siege',
    subtitle: "Jon's Ranch House & Lasagna Cellar",
    mazeShape: 'Multi-Wing Cruciform House & Cellar (68×58 • 3,944 cells)',
    storyQuote: 'Jon locks up the lasagna pan for Diet Week while talking scales seize the pantry!',
    loreSynopsis: 'Diet Week begins at 6:00 AM. Jon bolted the Cold Cellar Oven, Odie traced stolen forks into the pantry maze, and Arlene holds the two-tier counter overlook.',
    bgUrl: 'backgrounds/bg-level-1.jpg',
    backdropTint: 'rgba(18, 10, 26, 0.34)',
    bossSpec: { name: 'Chef Jon Arbuckle', key: 'jon', hp: 560, dmg: 22, xp: 300, coins: 150, scale: 1.78 },
    palette: {
      floorA: '#eab364', floorB: '#d99b43', floorC: '#b07b4f', cliffLip: '#432818',
      platTop: '#fb923c', platLeft: '#c2410c', platRight: '#7c2d12',
      wallTop: '#92400e', wallLeft: '#78350f', wallRight: '#451a03',
      hazard: '#16a34a', skyTop: '#331c2c', accent: '#f97316'
    }
  },
  {
    id: 2,
    num: 2,
    year: 1984,
    era: '1984',
    title: 'Abu Dhabi Freight Fortress',
    subtitle: 'Crescent Dock & Spiral Crate Citadel',
    mazeShape: 'Crescent Pier & Spiral Crate Citadel (72×64 • 4,608 cells)',
    storyQuote: 'Nermal bribes Postman Herman to express-mail Garfield in Crate #7!',
    loreSynopsis: 'At the midnight freight dock, conveyor chasms divide towering crate stacks from Nermal’s spiral citadel. Free Odie from Crate #7 and enlist Binky’s loud distraction.',
    bgUrl: 'backgrounds/bg-level-2.jpg',
    backdropTint: 'rgba(14, 16, 30, 0.36)',
    bossSpec: { name: 'Overlord Nermal', key: 'nermal', hp: 780, dmg: 26, xp: 420, coins: 220, scale: 1.65 },
    palette: {
      floorA: '#8b5e3c', floorB: '#70482c', floorC: '#475569', cliffLip: '#1e1b2e',
      platTop: '#eab308', platLeft: '#a16207', platRight: '#713f12',
      wallTop: '#64748b', wallLeft: '#475569', wallRight: '#1e293b',
      hazard: '#06b6d4', skyTop: '#172554', accent: '#38bdf8'
    }
  },
  {
    id: 3,
    num: 3,
    year: 1991,
    era: '1991',
    title: "Vet Clinic & Irma's 3 AM Diner",
    subtitle: 'Twin City Blocks & Alley Roof Bridges',
    mazeShape: 'Twin District over 3 AM Alley Chasms (74×62 • 4,588 cells)',
    storyQuote: 'Dr. Liz orders a mandatory shot & thermometer lockdown across town!',
    loreSynopsis: 'Two neon-lit city blocks stand separated by dark alley drop-offs and linked by perilous fence bridges. Jon paces the waiting room while Liz locks the Diner neon grid.',
    bgUrl: 'backgrounds/bg-level-3.jpg',
    backdropTint: 'rgba(10, 18, 28, 0.36)',
    bossSpec: { name: 'Dr. Liz Wilson', key: 'liz', hp: 1020, dmg: 30, xp: 560, coins: 300, scale: 1.85 },
    palette: {
      floorA: '#6ee7b7', floorB: '#34d399', floorC: '#cbd5e1', cliffLip: '#0f172a',
      platTop: '#f43f5e', platLeft: '#be123c', platRight: '#881337',
      wallTop: '#334155', wallLeft: '#1e293b', wallRight: '#0f172a',
      hazard: '#a3e635', skyTop: '#064e3b', accent: '#ec4899'
    }
  },
  {
    id: 4,
    num: 4,
    year: 1998,
    era: '1998',
    title: 'The Eternal Monday Sanctum',
    subtitle: 'Shattered Cathedral & Coffee Abyss Rings',
    mazeShape: 'Cathedral + Coffee Islands + Gear Rings (78×68 • 5,304 cells)',
    storyQuote: 'Lord Monday freezes the calendar at 6:00 AM Forever — shatter the snooze seals!',
    loreSynopsis: 'Boiling decaf chasms isolate four floating sanctuary islands leading into concentric clockwork gear rings where Jon is caged beneath the Eternal Alarm Throne.',
    bgUrl: 'backgrounds/bg-level-4.jpg',
    backdropTint: 'rgba(20, 6, 18, 0.32)',
    bossSpec: { name: 'Lord Monday', key: 'lordMonday', hp: 1450, dmg: 35, xp: 900, coins: 500, scale: 2.15 },
    palette: {
      floorA: '#4c1d95', floorB: '#3b0764', floorC: '#2e1065', cliffLip: '#09020f',
      platTop: '#f59e0b', platLeft: '#b45309', platRight: '#78350f',
      wallTop: '#581c87', wallLeft: '#3b0764', wallRight: '#1e052b',
      hazard: '#ea580c', skyTop: '#2e0219', accent: '#fbbf24'
    }
  }
];

const ENEMY_SPECS = {
  scale: {
    name: 'Talking Diet Scale',
    spriteKey: 'scale',
    archetype: 'charger',
    aiBehavior: 'PATROL_TELEGRAPH_LUNGE',
    strikeShape: 'ChargeLine',
    hp: 92, dmg: 14, speed: 2.05, xp: 45, coins: 16, scale: 1.08,
    windupSec: 0.65, aggroDist: 6.2
  },
  spider: {
    name: 'Cellar Web Spider',
    spriteKey: 'spider',
    archetype: 'leaper',
    aiBehavior: 'FLANK_TELEGRAPH_LEAP',
    strikeShape: 'LeapRing',
    hp: 82, dmg: 15, speed: 2.55, xp: 52, coins: 18, scale: 1.0,
    windupSec: 0.58, aggroDist: 6.8
  },
  mailman: {
    name: 'Venom Mail-Runner',
    spriteKey: 'mailman',
    archetype: 'artillery',
    aiBehavior: 'KITE_PARCEL_FAN',
    strikeShape: 'TripleLine',
    hp: 122, dmg: 18, speed: 2.15, xp: 68, coins: 24, scale: 1.18,
    windupSec: 0.72, aggroDist: 7.5
  },
  raisin: {
    name: 'Mutant Raisin Spitter',
    spriteKey: 'raisin',
    archetype: 'artillery',
    aiBehavior: 'SPIT_ACID_VOLLEY',
    strikeShape: 'TripleLine',
    hp: 118, dmg: 18, speed: 1.85, xp: 65, coins: 22, scale: 1.14,
    windupSec: 0.72, aggroDist: 7.4
  },
  skeleton: {
    name: 'Obsidian Shield Knight',
    spriteKey: 'skeleton',
    archetype: 'shielded',
    aiBehavior: 'GUARD_OVERHEAD_CLEAVE',
    strikeShape: 'CleaveArc',
    hp: 158, dmg: 22, speed: 1.75, xp: 85, coins: 30, scale: 1.24,
    shielded: true,
    windupSec: 0.78, aggroDist: 5.8
  },
  imp: {
    name: 'Monday Alarm Imp',
    spriteKey: 'imp',
    archetype: 'blink_caster',
    aiBehavior: 'BLINK_RUNE_DETONATE',
    strikeShape: 'BlastRing',
    hp: 170, dmg: 24, speed: 2.35, xp: 95, coins: 36, scale: 1.22,
    windupSec: 0.80, aggroDist: 7.8
  }
};

function makeDungeonEnemy(typeKey, wx, wy, levelNum = 1, patrolCenter = null) {
  const sp = ENEMY_SPECS[typeKey] || ENEMY_SPECS.scale;
  const lvlMult = 1 + (levelNum - 1) * 0.34;
  return {
    id: `EN-${Math.random().toString(36).slice(2, 8)}`,
    type: typeKey,
    name: sp.name,
    spriteKey: sp.spriteKey,
    charKey: sp.spriteKey,
    archetype: sp.archetype,
    strikeShape: sp.strikeShape,
    shielded: !!sp.shielded,
    x: wx,
    y: wy,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    facingX: 0,
    facingY: 1,
    facingRow: 0,
    homeX: patrolCenter ? patrolCenter.x : wx,
    homeY: patrolCenter ? patrolCenter.y : wy,
    patrolAngle: Math.random() * Math.PI * 2,
    hp: Math.round(sp.hp * lvlMult),
    maxHp: Math.round(sp.hp * lvlMult),
    dmg: Math.round(sp.dmg * (1 + (levelNum - 1) * 0.25)),
    speed: sp.speed,
    xp: Math.round(sp.xp * (1 + (levelNum - 1) * 0.2)),
    coins: Math.round(sp.coins * (1 + (levelNum - 1) * 0.25)),
    scale: sp.scale,
    color: '#ef4444',
    icon: '👾',
    projIcon: sp.archetype === 'artillery' ? '📦' : '💥',
    projColor: sp.archetype === 'artillery' ? '#22c55e' : '#ef4444',
    aggroDist: sp.aggroDist || 6.8,
    windupSec: sp.windupSec || 0.65,
    atkCd: 0.3,
    projCd: 1.0,
    attackAnimTimer: 0,
    aiState: 'PATROL',      // PATROL | AGGRO | TELEGRAPH | EXECUTE | RECOVER
    aiTimer: 0.4 + Math.random() * 0.8,
    teleDirX: 0,
    teleDirY: 1,
    teleTargetX: wx,
    teleTargetY: wy,
    teleLogged: false,
    slowTimer: 0,
    hurtFlash: 0,
    hitFlash: 0,
    animPhase: Math.random() * 10,
    animTimer: Math.random() * 10,
    dying: false,
    deathTimer: 0,
    deathDuration: 0.52,
    deathRewardsPaid: false
  };
}

function makeDungeonBoss(levelDef, wx, wy) {
  const b = levelDef.bossSpec;
  return {
    id: `BOSS-${levelDef.num}`,
    type: 'boss',
    isBoss: true,
    name: b.name,
    spriteKey: b.key,
    charKey: b.key,
    archetype: 'boss_3phase',
    strikeShape: 'BossRadial',
    phase: 1,
    x: wx,
    y: wy,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    facingX: 0,
    facingY: 1,
    facingRow: 0,
    homeX: wx,
    homeY: wy,
    hp: b.hp,
    maxHp: b.hp,
    dmg: b.dmg,
    speed: 2.35,
    xp: b.xp,
    coins: b.coins,
    scale: b.scale,
    color: '#ef4444',
    projIcon: '⏰',
    projColor: '#ef4444',
    slamLabel: `${b.name.toUpperCase()} SHOCKWAVE!`,
    aggroDist: 11.5,
    windupSec: 0.72,
    atkCd: 0.5,
    projCd: 1.4,
    slamCd: 3.2,
    attackAnimTimer: 0,
    aiState: 'PATROL',
    aiTimer: 0.9,
    teleDirX: 0,
    teleDirY: 1,
    teleTargetX: wx,
    teleTargetY: wy,
    teleLogged: false,
    slowTimer: 0,
    hurtFlash: 0,
    hitFlash: 0,
    animPhase: 0,
    animTimer: 0,
    dying: false,
    deathTimer: 0,
    deathDuration: 1.15,
    deathRewardsPaid: false
  };
}

function findClearSpawnSpot(grid, targetX, targetY, blockedSpots = []) {
  const h = grid.length;
  const w = grid[0].length;
  const tx0 = Math.max(1, Math.min(w - 2, Math.round(targetX)));
  const ty0 = Math.max(1, Math.min(h - 2, Math.round(targetY)));

  for (let radius = 0; radius <= 8; radius++) {
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const tx = tx0 + dx;
        const ty = ty0 + dy;
        if (tx < 1 || ty < 1 || tx >= w - 1 || ty >= h - 1) continue;
        const tile = grid[ty][tx];
        if (tile !== 0 && tile !== 1) continue;
        const px = tx + 0.5;
        const py = ty + 0.5;
        if (blockedSpots.some((s) => Math.hypot(s.x - px, s.y - py) < 0.9)) continue;
        return { x: px, y: py };
      }
    }
  }
  return { x: tx0 + 0.5, y: ty0 + 0.5 };
}

function generateMultiRoomDungeon(levelIdx = 0, dungeonIdx = 0) {
  const levelNum = Math.max(1, Math.min(LEVELS.length, levelIdx + 1));
  const lvl = LEVELS[levelNum - 1];
  const def = window.LEVEL_DEFINITIONS[levelNum];
  const meta = {
    num: dungeonIdx + 1,
    year: lvl.year,
    title: lvl.title,
    quote: lvl.storyQuote
  };
  if (def && typeof def.build === 'function') {
    const built = def.build(lvl);
    return {
      level: lvl,
      meta,
      width: built.width,
      height: built.height,
      rooms: [built],
      totalRooms: 1
    };
  }

  // Fallback irregular large maze if custom level file not yet attached (e.g., incremental rollout)
  const width = 64;
  const height = 54;
  const rng = MazeBuilder.createRng(900 + levelNum * 77);
  const grid = MazeBuilder.createGrid(width, height, -1);
  MazeBuilder.carveBraidedMaze(grid, 2, 2, width - 4, height - 4, {
    rng,
    cellSpan: 3,
    braidRatio: 0.4,
    insideMask: (x, y) => {
      const dx = (x - width / 2) / (width * 0.46);
      const dy = (y - height / 2) / (height * 0.46);
      return dx * dx + dy * dy <= 1.0;
    }
  });
  MazeBuilder.carveRect(grid, 28, 24, 6, 6, 0);
  const fog = new Uint8Array(width * height);
  return {
    level: lvl,
    meta,
    width,
    height,
    totalRooms: 1,
    rooms: [{
      roomNum: 1,
      name: `${lvl.title} (Preview Labyrinth)`,
      width,
      height,
      map: grid,
      fog,
      spawn: { x: 30.5, y: 26.5 },
      bossSpawn: { x: 30.5, y: 12.5 },
      npcs: [],
      quests: [],
      questProps: [],
      gateCells: {},
      props: [],
      blocks: [],
      sectors: [{ id: `SEC-${levelNum}-1`, name: lvl.subtitle, x: 30, y: 26, r: 30, quip: lvl.storyQuote }],
      enemies: [],
      totalWalkable: 1200
    }]
  };
}
