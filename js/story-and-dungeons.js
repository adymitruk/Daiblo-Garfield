/* =========================================================================
   4 LEVELS x 6 MULTI-ROOM DUNGEONS (24 DUNGEONS) & 1980-1998 COMIC STORY
   ========================================================================= */
const ROOM_SIZE = 18;

const LEVELS = [
  {
    id: 1,
    era: '1980–1984',
    title: "Level 1: Jon's House & The Great Diet Siege",
    bossKey: 'jon',
    bossName: 'Jon Arbuckle, Enforcer of Diet Week',
    introQuote: '"I\'m not overweight, I\'m undertall!" (1980)',
    palette: {
      floorA: '#2a1c20',
      floorB: '#221519',
      ledgeA: '#4e353d',
      ledgeB: '#422c34',
      wallA: '#211318',
      wallB: '#160c10',
      accent: '#f59e0b'
    },
    dungeons: [
      {
        num: 1, year: '1980',
        title: 'The Talking Scale Ambush',
        quote: '1980: Jon bought a talking scale. It insulted Garfield\'s weight—and chose violence.',
        cameo: { charKey: 'odie', name: 'Odie', line: 'Arf! *slobbers encouragingly*' },
        miniBoss: null
      },
      {
        num: 2, year: '1981',
        title: "Odie's Drool Catacombs",
        quote: '1981: "Odie\'s brain is smaller than a pimento, yet his drool floods the cellar!"',
        cameo: { charKey: 'odie', name: 'Odie', line: '*pants happily across the puddle*' },
        miniBoss: null
      },
      {
        num: 3, year: '1982',
        title: 'The Great Fern-Eating Incident',
        quote: '1982: Jon\'s prized living-room ferns mysteriously vanished—every last leaf.',
        cameo: null,
        miniBoss: null
      },
      {
        num: 4, year: '1983',
        title: 'The Lost Pooky Laundry Vault',
        quote: '1983: Pooky vanished into the hamper! No dust-bunny escapes Garfield\'s wrath.',
        cameo: { charKey: 'arlene', name: 'Arlene', line: 'Keep your claws sharp, tiger!' },
        miniBoss: null
      },
      {
        num: 5, year: '1983',
        title: 'Fridge Lockout Stronghold',
        quote: '1983: Jon padlocked the refrigerator. Time to smash every lock in sight!',
        cameo: null,
        miniBoss: { charKey: 'binky', name: 'Binky the Commercial Clown', title: 'HEYYY KIDS!' }
      },
      {
        num: 6, year: '1984',
        title: 'The Diet Scale Reckoning',
        quote: '1984: Jon stands between Garfield and the lasagna oven with a plate of dry celery!',
        cameo: null,
        miniBoss: null,
        isLevelBoss: true
      }
    ]
  },
  {
    id: 2,
    era: '1985–1989',
    title: "Level 2: Abu Dhabi Mailroom & Nermal's Citadel",
    bossKey: 'nermal',
    bossName: 'Nermal, Self-Proclaimed Cutest Kitten',
    introQuote: '"Shipping Nermal to Abu Dhabi is technically a public service." (1985)',
    palette: {
      floorA: '#271a2b',
      floorB: '#1f1423',
      ledgeA: '#493152',
      ledgeB: '#3d2845',
      wallA: '#1d1122',
      wallB: '#120a16',
      accent: '#a855f7'
    },
    dungeons: [
      {
        num: 1, year: '1985',
        title: 'Abu Dhabi Packing Plant',
        quote: '1985: Mark the box FRAGILE, punch two air holes, and mail the cute nuisance overseas!',
        cameo: null,
        miniBoss: null
      },
      {
        num: 2, year: '1986',
        title: 'Binky\'s "Heyyy Kids!" Studio',
        quote: '1986: Binky the Clown\'s 6 AM screaming broadcast shatters every catnap in town.',
        cameo: null,
        miniBoss: { charKey: 'binky', name: 'Binky the Clown', title: 'HEYYY KIDS!' }
      },
      {
        num: 3, year: '1987',
        title: 'The Splat-Spider Attic',
        quote: '1987: Rolled-up Sunday comics at the ready—eight-legged squatters beware!',
        cameo: { charKey: 'odie', name: 'Odie', line: 'Yelp! *hides behind Garfield*' },
        miniBoss: null
      },
      {
        num: 4, year: '1987',
        title: 'The Splut Pie Conservatory',
        quote: '1987: Classic *SPLUT* pies fly from every corner of the 1987 Sunday strips!',
        cameo: null,
        miniBoss: null
      },
      {
        num: 5, year: '1988',
        title: "Arlene's Fence-Top Alley",
        quote: '1988: Arlene guards the alley gate. Impress her by clearing the midnight prowlers!',
        cameo: { charKey: 'arlene', name: 'Arlene', line: 'Nice gap-toothed grin—now stomp \'em!' },
        miniBoss: { charKey: 'mailman', name: 'Herman Post (Overtime Route)', title: 'SPECIAL DELIVERY!' }
      },
      {
        num: 6, year: '1989',
        title: "Nermal's Cutest Citadel",
        quote: '1989: "Look how adorable I am, Garfield!" Nermal unleashes weaponized cuteness!',
        cameo: null,
        miniBoss: null,
        isLevelBoss: true
      }
    ]
  },
  {
    id: 3,
    era: '1990–1994',
    title: "Level 3: Dr. Liz's Vet Clinic & Irma's Diner",
    bossKey: 'liz',
    bossName: 'Dr. Liz Wilson, Wielder of the Giant Thermometer',
    introQuote: '"Nobody puts me in a cat carrier without losing a sleeve." (1990)',
    palette: {
      floorA: '#162429',
      floorB: '#111c20',
      ledgeA: '#2b4752',
      ledgeB: '#223a44',
      wallA: '#122026',
      wallB: '#0b1418',
      accent: '#2dd4bf'
    },
    dungeons: [
      {
        num: 1, year: '1990',
        title: 'The Carrier Trap Waiting Room',
        quote: '1990: Jon tricked Garfield with "car ride!" Straight into the dreaded vet waiting room.',
        cameo: { charKey: 'odie', name: 'Odie', line: '*loves car rides even to the vet*' },
        miniBoss: null
      },
      {
        num: 2, year: '1991',
        title: "Herman Post's Mail Route Gauntlet",
        quote: '1991: Herman Post wears steel-toed boots now—and throws certified parcel bombs!',
        cameo: null,
        miniBoss: { charKey: 'mailman', name: 'Herman Post, Postal Avenger', title: 'NO DOGS OR CATS!' }
      },
      {
        num: 3, year: '1992',
        title: "Irma's Diner of Mystery Meat",
        quote: '1992: At Irma\'s Diner, the "Chef\'s Surprise" tries to eat the customers first.',
        cameo: null,
        miniBoss: null
      },
      {
        num: 4, year: '1993',
        title: "Jon's Polka-Dot Date Disaster",
        quote: '1993: Jon wore a plaid jacket with polka-dot pants to impress Liz. Pure chaos!',
        cameo: { charKey: 'jon', name: 'Jon Arbuckle (Nervous)', line: 'Do these polka dots scream romance?' },
        miniBoss: null
      },
      {
        num: 5, year: '1993',
        title: 'The 3 AM Curtain-Climbing Hall',
        quote: '1993: It\'s 3:00 AM—Garfield\'s claws gain supernatural curtain-shredding velocity!',
        cameo: { charKey: 'arlene', name: 'Arlene', line: 'Midnight sprint! Meet you at the top!' },
        miniBoss: { charKey: 'binky', name: 'Binky (Late Night Reruns)', title: 'HEYYY NIGHT OWLS!' }
      },
      {
        num: 6, year: '1994',
        title: 'Exam Table Showdown',
        quote: '1994: Dr. Liz snaps on the rubber gloves: "Time for your annual checkup, Garfield!"',
        cameo: null,
        miniBoss: null,
        isLevelBoss: true
      }
    ]
  },
  {
    id: 4,
    era: '1995–1998',
    title: 'Level 4: Sanctuary of Eternal Monday',
    bossKey: 'lordMonday',
    bossName: 'Lord Monday, Bane of All Naps',
    introQuote: '"Twenty years of hating Mondays comes down to this!" (1998)',
    palette: {
      floorA: '#24151c',
      floorB: '#1c1016',
      ledgeA: '#4a2b38',
      ledgeB: '#3c222d',
      wallA: '#190d13',
      wallB: '#10070b',
      accent: '#ef4444'
    },
    dungeons: [
      {
        num: 1, year: '1995',
        title: 'Valley of the Dreaded Raisins',
        quote: '1995: "Nature\'s most offensive snack"—wrinkled, grim, and marching in squads.',
        cameo: null,
        miniBoss: null
      },
      {
        num: 2, year: '1996',
        title: 'The Coffee Deprivation Abyss',
        quote: '1996: Don\'t even speak to Garfield before he crosses the Espresso Abyss.',
        cameo: { charKey: 'odie', name: 'Odie', line: '*brings an empty mug—close enough!*' },
        miniBoss: { charKey: 'mailman', name: 'Herman Post (Monday Morning)', title: 'BILLS ONLY!' }
      },
      {
        num: 3, year: '1997',
        title: 'The Big Fat Hairy Deal Hall',
        quote: '1997: Garfield\'s 1997 anniversary mayhem—giant hairballs and slapstick hazards!',
        cameo: null,
        miniBoss: { charKey: 'nermal', name: 'Nermal (Anniversary Encore)', title: 'STILL CUTE!' }
      },
      {
        num: 4, year: '1998',
        title: 'The 1998 Anniversary Splut Spire',
        quote: '1998: Twenty years of comic strip rivals guard the spire to Monday\'s throne.',
        cameo: { charKey: 'arlene', name: 'Arlene', line: 'Twenty years strong—go get \'em!' },
        miniBoss: { charKey: 'binky', name: 'Binky (20th Gala Host)', title: 'HEYYY TWENTY YEARS!' }
      },
      {
        num: 5, year: '1998',
        title: 'Antechamber of the Alarm Clocks',
        quote: '1998: A thousand ringing alarm clocks herald the dawn of Eternal Monday.',
        cameo: null,
        miniBoss: { charKey: 'liz', name: 'Dr. Liz (Urgent Care Guard)', title: 'NO SNOOZE BUTTON!' }
      },
      {
        num: 6, year: '1998',
        title: 'Throne of Eternal Monday',
        quote: '1998: Lord Monday rises over the calendar altar. Smash him back into Tuesday!',
        cameo: null,
        miniBoss: null,
        isLevelBoss: true
      }
    ]
  }
];

const ENEMY_SPECS = {
  imp:      { name: 'Alarm Clock Imp', charKey: 'imp',      drawSize: 64, baseHp: 58,  speed: 2.35, xp: 28,  coins: 12, dmg: 12, color: '#ef4444', icon: '⏰', ranged: false },
  scale:    { name: 'Talking Scale',   charKey: 'scale',    drawSize: 68, baseHp: 74,  speed: 2.0,  xp: 34,  coins: 16, dmg: 14, color: '#f59e0b', icon: '⚖️', ranged: false },
  spider:   { name: 'Ceiling Spider',  charKey: 'spider',   drawSize: 62, baseHp: 64,  speed: 2.85, xp: 32,  coins: 14, dmg: 13, color: '#a855f7', icon: '🕷️', ranged: false },
  raisin:   { name: 'Raisin Gremlin',  charKey: 'raisin',   drawSize: 58, baseHp: 95,  speed: 2.2,  xp: 40,  coins: 18, dmg: 16, color: '#7c3aed', icon: '🍇', ranged: true, projColor: '#a855f7', projIcon: '🍇' },
  skeleton: { name: 'Skeletal Monday', charKey: 'skeleton', drawSize: 74, baseHp: 112, speed: 1.95, xp: 45,  coins: 22, dmg: 17, color: '#cbd5e1', icon: '💀', ranged: false },
  binky:    { name: 'Binky the Clown', charKey: 'binky',    drawSize: 80, baseHp: 240, speed: 2.15, xp: 95,  coins: 48, dmg: 18, color: '#fb923c', ranged: true, projColor: '#fde047', projIcon: '🥧', isElite: true },
  mailman:  { name: 'Herman Post',     charKey: 'mailman',  drawSize: 78, baseHp: 220, speed: 2.35, xp: 90,  coins: 45, dmg: 18, color: '#38bdf8', ranged: true, projColor: '#d97706', projIcon: '📦', isElite: true },
  nermal:   { name: 'Nermal',          charKey: 'nermal',   drawSize: 64, baseHp: 205, speed: 2.65, xp: 85,  coins: 44, dmg: 16, color: '#94a3b8', ranged: true, projColor: '#f472b6', projIcon: '✨', isElite: true },
  jon:      { name: 'Jon Arbuckle',    charKey: 'jon',      drawSize: 82, baseHp: 320, speed: 2.05, xp: 140, coins: 70, dmg: 20, color: '#60a5fa', ranged: true, projColor: '#4ade80', projIcon: '🥦', isElite: true },
  liz:      { name: 'Dr. Liz Wilson',  charKey: 'liz',      drawSize: 78, baseHp: 380, speed: 2.25, xp: 165, coins: 85, dmg: 22, color: '#2dd4bf', ranged: true, projColor: '#ef4444', projIcon: '🌡️', isElite: true }
};

function makeDungeonEnemy(type, x, y, levelIdx, dungeonIdx, roomIdx, roomMap) {
  const s = ENEMY_SPECS[type] || ENEMY_SPECS.imp;
  const hpMult = 1 + levelIdx * 1.15 + dungeonIdx * 0.28 + roomIdx * 0.10;
  const dmgMult = 1 + levelIdx * 0.65 + dungeonIdx * 0.15;
  const spdMult = 1 + levelIdx * 0.11 + dungeonIdx * 0.025;
  const hp = Math.round(s.baseHp * hpMult);
  const fz = roomMap[Math.floor(y)] && roomMap[Math.floor(y)][Math.floor(x)] === 1 ? 26 : 0;

  return {
    id: `${type}-${Math.random().toString(36).slice(2, 7)}`,
    type,
    name: s.name,
    charKey: s.charKey || null,
    drawSize: s.drawSize || (s.isElite ? 76 : 64),
    icon: s.icon || '😈',
    color: s.color,
    isElite: Boolean(s.isElite),
    ranged: Boolean(s.ranged),
    projColor: s.projColor || '#ef4444',
    projIcon: s.projIcon || '💥',
    x, y, z: fz, vz: 0,
    hp, maxHp: hp,
    speed: s.speed * spdMult,
    xp: Math.round(s.xp * (1 + levelIdx * 0.45 + dungeonIdx * 0.1)),
    coins: Math.round(s.coins * (1 + levelIdx * 0.55 + dungeonIdx * 0.15)),
    dmg: Math.round(s.dmg * dmgMult),
    atkCd: 0.7 + Math.random() * 0.6,
    projCd: 1.5 + Math.random() * 1.1,
    hitFlash: 0,
    facingRow: 0,
    animTimer: Math.random() * 4,
    attackAnimTimer: 0
  };
}

function makeDungeonBoss(levelIdx, dungeonIdx, roomMap) {
  const lvl = LEVELS[levelIdx];
  const bossDefs = {
    jon: { name: 'Jon Arbuckle, Enforcer of Diet Week', hp: 620, speed: 1.85, dmg: 22, xp: 240, coins: 130, projIcon: '🥦', projColor: '#4ade80', slamLabel: 'BROCCOLI DIET SHOCKWAVE!' },
    nermal: { name: 'Nermal, Cutest Kitten Overlord', hp: 1150, speed: 2.25, dmg: 28, xp: 360, coins: 210, projIcon: '✨', projColor: '#f472b6', slamLabel: 'WEAPONIZED CUTENESS NOVA!' },
    liz: { name: 'Dr. Liz Wilson, Clinic Chief', hp: 1850, speed: 2.1, dmg: 35, xp: 520, coins: 310, projIcon: '🌡️', projColor: '#2dd4bf', slamLabel: 'GIANT THERMOMETER PULSE!' },
    lordMonday: { name: 'Lord Monday, Bane of All Naps', hp: 2900, speed: 2.25, dmg: 44, xp: 850, coins: 500, projIcon: '⏰', projColor: '#ef4444', slamLabel: 'ETERNAL MONDAY DOOM!' }
  };
  const b = bossDefs[lvl.bossKey] || bossDefs.lordMonday;
  const bx = 11.5;
  const by = 11.5;
  const fz = roomMap[Math.floor(by)] && roomMap[Math.floor(by)][Math.floor(bx)] === 1 ? 26 : 0;

  return {
    charKey: lvl.bossKey,
    name: b.name,
    x: bx, y: by, z: fz, vz: 0,
    hp: b.hp, maxHp: b.hp,
    speed: b.speed,
    dmg: b.dmg,
    xp: b.xp,
    coins: b.coins,
    projIcon: b.projIcon,
    projColor: b.projColor,
    slamLabel: b.slamLabel,
    atkCd: 1.3,
    slamCd: 3.1,
    projCd: 2.0,
    hitFlash: 0,
    facingRow: 0,
    animTimer: 0,
    attackAnimTimer: 0,
    active: false,
    dying: false,
    deathTimer: 0,
    deathDuration: 1.15
  };
}

function findClearSpawnSpot(roomMap, sx, sy) {
  const isClear = (x, y) => {
    const tx = Math.floor(x);
    const ty = Math.floor(y);
    if (tx <= 1 || ty <= 1 || tx >= ROOM_SIZE - 2 || ty >= ROOM_SIZE - 2) return false;
    const t = roomMap[ty][tx];
    if (t === 4 || t === 2) return false;
    // Also ensure center doesn't straddle an adjacent wall corner
    const r = 0.28;
    for (let cy = Math.floor(y - r); cy <= Math.floor(y + r); cy++) {
      for (let cx = Math.floor(x - r); cx <= Math.floor(x + r); cx++) {
        if (cx < 0 || cy < 0 || cx >= ROOM_SIZE || cy >= ROOM_SIZE) return false;
        const adj = roomMap[cy][cx];
        if (adj === 4 || adj === 2) return false;
      }
    }
    return true;
  };
  if (isClear(sx, sy)) return [sx, sy];
  const baseX = Math.floor(sx) + 0.5;
  const baseY = Math.floor(sy) + 0.5;
  for (let rad = 1; rad <= 5; rad++) {
    for (let dy = -rad; dy <= rad; dy++) {
      for (let dx = -rad; dx <= rad; dx++) {
        const cx = baseX + dx;
        const cy = baseY + dy;
        if (isClear(cx, cy)) return [cx, cy];
      }
    }
  }
  return [9.5, 9.5];
}

const ROOM_TEMPLATES = [
  {
    nameSuffix: 'Entry Hall',
    quip: (d) => d.quote,
    build(map) {
      for (let y = 5; y <= 7; y++) for (let x = 5; x <= 7; x++) map[y][x] = 1;
      for (let y = 10; y <= 12; y++) for (let x = 10; x <= 12; x++) map[y][x] = 1;
      map[4][12] = 3;
      map[13][5] = 3;
      map[6][12] = 4;
      map[11][5] = 4;
    }
  },
  {
    nameSuffix: 'Platforming Vault',
    quip: (d) => `${d.year} Strip Beat — Watch your step over the hazards and headbutt ? Blocks!`,
    build(map) {
      for (let y = 4; y <= 7; y++) for (let x = 10; x <= 13; x++) map[y][x] = 1;
      for (let y = 10; y <= 13; y++) for (let x = 4; x <= 7; x++) map[y][x] = 1;
      for (let x = 7; x <= 10; x++) { map[8][x] = 2; map[9][x] = 2; }
      map[7][4] = 3;
      map[10][13] = 3;
      map[4][5] = 4;
      map[13][12] = 4;
    }
  },
  {
    nameSuffix: 'Ambush Gallery',
    quip: () => 'Doors sealed! Defeat every foe in the chamber to unlock the portals!',
    build(map) {
      for (let y = 5; y <= 12; y++) { map[y][5] = 1; map[y][12] = 1; }
      for (let x = 7; x <= 10; x++) map[5][x] = 1;
      for (let y = 8; y <= 10; y++) for (let x = 8; x <= 9; x++) map[y][x] = 2;
      map[12][8] = 3;
      map[6][8] = 4;
      map[6][9] = 4;
    }
  },
  {
    nameSuffix: 'Sanctum Chamber',
    quip: (d) => d.isLevelBoss ? `BOSS ENCOUNTER: ${d.title}!` : 'Final chamber! Clear the guardians to open the exit portal!',
    build(map, isBoss) {
      if (isBoss) {
        for (let y = 4; y <= 6; y++) for (let x = 4; x <= 6; x++) map[y][x] = 1;
        for (let y = 11; y <= 13; y++) for (let x = 11; x <= 13; x++) map[y][x] = 1;
        map[5][12] = 3;
        map[12][5] = 3;
        map[4][12] = 4;
        map[13][5] = 4;
      } else {
        for (let y = 6; y <= 11; y++) for (let x = 6; x <= 11; x++) map[y][x] = 1;
        map[5][8] = 3;
        map[12][9] = 3;
        map[4][4] = 4;
        map[13][13] = 4;
      }
    }
  }
];

/**
 * Generates a 6-step? No: generates a 4-room interconnected multi-room dungeon
 * for (levelIdx, dungeonIdx) with minimap grid coordinates & bidirectional doors.
 */
function generateMultiRoomDungeon(levelIdx, dungeonIdx) {
  const level = LEVELS[levelIdx];
  const dMeta = level.dungeons[dungeonIdx];

  // Rotate among 3 multi-room graph layouts so each dungeon feels distinct
  const layoutKind = (levelIdx + dungeonIdx) % 3;
  let coords;
  let edges;
  if (layoutKind === 0) {
    // U-loop: (0,0) E-> (1,0) S-> (1,1) W-> (0,1)
    coords = [{ gx: 0, gy: 0 }, { gx: 1, gy: 0 }, { gx: 1, gy: 1 }, { gx: 0, gy: 1 }];
    edges = [
      { a: 0, dirA: 'E', b: 1, dirB: 'W' },
      { a: 1, dirA: 'S', b: 2, dirB: 'N' },
      { a: 2, dirA: 'W', b: 3, dirB: 'E' }
    ];
  } else if (layoutKind === 1) {
    // L-branch: (0,1) E-> (1,1) N-> (1,0) [treasure wing], (1,1) E-> (2,1) S-> (2,2) [boss/exit]
    coords = [{ gx: 0, gy: 1 }, { gx: 1, gy: 1 }, { gx: 1, gy: 0 }, { gx: 2, gy: 1 }];
    edges = [
      { a: 0, dirA: 'E', b: 1, dirB: 'W' },
      { a: 1, dirA: 'N', b: 2, dirB: 'S' },
      { a: 1, dirA: 'E', b: 3, dirB: 'W' }
    ];
  } else {
    // Zig-zag: (0,0) S-> (0,1) E-> (1,1) N-> (1,0)
    coords = [{ gx: 0, gy: 0 }, { gx: 0, gy: 1 }, { gx: 1, gy: 1 }, { gx: 1, gy: 0 }];
    edges = [
      { a: 0, dirA: 'S', b: 1, dirB: 'N' },
      { a: 1, dirA: 'E', b: 2, dirB: 'W' },
      { a: 2, dirA: 'N', b: 3, dirB: 'S' }
    ];
  }

  const enemyPoolByLevel = [
    ['imp', 'scale', 'spider'],
    ['spider', 'scale', 'skeleton', 'imp'],
    ['skeleton', 'scale', 'raisin', 'spider'],
    ['raisin', 'skeleton', 'imp', 'scale']
  ][levelIdx];

  const rooms = coords.map((pos, rIdx) => {
    const map = Array.from({ length: ROOM_SIZE }, (_, y) =>
      Array.from({ length: ROOM_SIZE }, (_, x) => (x === 0 || y === 0 || x === ROOM_SIZE - 1 || y === ROOM_SIZE - 1) ? 4 : 0)
    );
    const tpl = ROOM_TEMPLATES[rIdx];
    tpl.build(map, Boolean(dMeta.isLevelBoss && rIdx === 3));

    const doors = {};
    edges.forEach(e => {
      if (e.a === rIdx) doors[e.dirA] = e.b;
      if (e.b === rIdx) doors[e.dirB] = e.a;
    });

    // Open doorway gaps in perimeter walls so player can walk cleanly into doorways
    Object.keys(doors).forEach(dir => {
      if (dir === 'N') { map[0][8] = 0; map[0][9] = 0; map[1][8] = 0; map[1][9] = 0; }
      if (dir === 'S') { map[ROOM_SIZE - 1][8] = 0; map[ROOM_SIZE - 1][9] = 0; map[ROOM_SIZE - 2][8] = 0; map[ROOM_SIZE - 2][9] = 0; }
      if (dir === 'W') { map[8][0] = 0; map[9][0] = 0; map[8][1] = 0; map[9][1] = 0; }
      if (dir === 'E') { map[8][ROOM_SIZE - 1] = 0; map[9][ROOM_SIZE - 1] = 0; map[8][ROOM_SIZE - 2] = 0; map[9][ROOM_SIZE - 2] = 0; }
    });

    // Clear spawn center & doorway landing pads
    for (let y = 7; y <= 10; y++) for (let x = 7; x <= 10; x++) {
      if (rIdx === 0 && map[y][x] === 2) map[y][x] = 0;
      if (rIdx === 0 && map[y][x] === 4) map[y][x] = 0;
    }

    const mysteryBlocks = [];
    if (rIdx === 1) {
      mysteryBlocks.push({ id: rIdx * 10 + 1, x: 5.5, y: 11.5, z: 66, used: false, bump: 0 });
      mysteryBlocks.push({ id: rIdx * 10 + 2, x: 11.5, y: 5.5, z: 66, used: false, bump: 0 });
    } else if (rIdx === 2) {
      mysteryBlocks.push({ id: rIdx * 10 + 3, x: 5.5, y: 6.5, z: 66, used: false, bump: 0 });
      mysteryBlocks.push({ id: rIdx * 10 + 4, x: 12.5, y: 6.5, z: 66, used: false, bump: 0 });
    } else if (rIdx === 3 && !dMeta.isLevelBoss) {
      mysteryBlocks.push({ id: rIdx * 10 + 5, x: 8.5, y: 8.5, z: 66, used: false, bump: 0 });
    }

    const enemies = [];
    const spawnSpots = [[12.5, 4.5], [4.5, 12.5], [13.5, 13.5], [6.5, 4.5], [12.5, 10.5], [4.5, 6.5]];
    const count = rIdx === 0 ? (2 + Math.floor(levelIdx / 2))
      : rIdx === 3 && dMeta.isLevelBoss ? 2
      : (3 + levelIdx + (dungeonIdx >= 3 ? 1 : 0));

    for (let i = 0; i < Math.min(count, spawnSpots.length); i++) {
      const [rawX, rawY] = spawnSpots[i];
      const [sx, sy] = findClearSpawnSpot(map, rawX, rawY);
      const eType = enemyPoolByLevel[(levelIdx + dungeonIdx + rIdx + i) % enemyPoolByLevel.length];
      enemies.push(makeDungeonEnemy(eType, sx, sy, levelIdx, dungeonIdx, rIdx, map));
    }

    // Mini-boss spawn in Room 2 or Room 3 when configured
    if (dMeta.miniBoss && rIdx === 2) {
      const [mbx, mby] = findClearSpawnSpot(map, 9.5, 13.5);
      enemies.push(makeDungeonEnemy(dMeta.miniBoss.charKey, mbx, mby, levelIdx, dungeonIdx, rIdx, map));
    }

    const boss = (dMeta.isLevelBoss && rIdx === 3) ? makeDungeonBoss(levelIdx, dungeonIdx, map) : null;

    const torches = [
      { x: 2.5, y: 2.5 },
      { x: ROOM_SIZE - 2.5, y: 2.5 },
      { x: 2.5, y: ROOM_SIZE - 2.5 },
      { x: ROOM_SIZE - 2.5, y: ROOM_SIZE - 2.5 }
    ];

    const cameo = (rIdx === 0 && dMeta.cameo) ? { ...dMeta.cameo, x: 3.5, y: 8.5 } : null;

    return {
      idx: rIdx,
      gx: pos.gx,
      gy: pos.gy,
      name: `${dMeta.title} — ${tpl.nameSuffix}`,
      quip: tpl.quip(dMeta),
      map,
      doors,
      torches,
      mysteryBlocks,
      enemies,
      boss,
      cameo,
      lootDrops: [],
      splatDecals: [],
      visited: rIdx === 0,
      cleared: false,
      exitPortal: rIdx === 3 && !dMeta.isLevelBoss ? { x: 9.0, y: 9.0 } : null
    };
  });

  return {
    levelIdx,
    dungeonIdx,
    level,
    meta: dMeta,
    rooms
  };
}
