/**
 * Level 2 (1984): Abu Dhabi Freight Fortress — Crescent Dock & Spiral Crate Citadel
 * Dimensions: 72 x 64 = 4,608 cells (>14x old 18x18=324 rooms), carved from VOID = -1.
 */

(function (global) {
  global.LEVEL_DEFINITIONS = global.LEVEL_DEFINITIONS || {};

  global.LEVEL_DEFINITIONS[2] = {
    num: 2,
    build(levelMeta) {
      const W = 72;
      const H = 64;
      const rng = MazeBuilder.createRng(19842);
      const grid = MazeBuilder.createGrid(W, H, -1);

      // 1. Crescent Harbor Pier (sweeping curved southwest-to-northwest dock jetty)
      for (let a = 1.65; a <= 3.75; a += 0.045) {
        const cx = 36 + Math.cos(a) * 24;
        const cy = 34 + Math.sin(a) * 22;
        MazeBuilder.carveCircle(grid, cx, cy, 3.3, 0);
      }
      // Pier boarding deck at SW corner
      MazeBuilder.carveEllipse(grid, 14, 50, 7.5, 5.5, 0);
      MazeBuilder.carveRect(grid, 11, 41, 6, 4, 1); // Cargo loading ramp

      // 2. Jagged West Freight Warehouse & Braided Crate Maze
      const cargoMask = (x, y) => {
        if (x < 6 || x > 28 || y < 8 || y > 35) return false;
        // Sawtooth indented loading bays
        const notch = ((Math.floor(y / 6) % 2) === 0) ? 2 : 0;
        return x >= (6 + notch) && x <= (28 - notch);
      };
      const westMaze = MazeBuilder.carveBraidedMaze(grid, 6, 8, 23, 28, {
        rng,
        cellSpan: 3,
        braidRatio: 0.34,
        insideMask: cargoMask,
        wallVal: 2
      });
      // Plank bridge connecting Crescent Pier -> West Freight Bay
      MazeBuilder.carveCorridor(grid, 15, 38, 16, 31, 1, 0);
      MazeBuilder.carveRect(grid, 16, 20, 4, 3, 1);
      MazeBuilder.carveRect(grid, 17, 21, 2, 2, 6); // Stacked crate tier 2!

      // 3. North Manifest Bay (Home of Express Crate #7 + Odie)
      MazeBuilder.carveEllipse(grid, 35, 11.5, 11, 6.5, 0);
      MazeBuilder.carveCorridor(grid, 25, 14, 29, 13, 1, 0);
      MazeBuilder.carveRect(grid, 32, 8, 3, 2, 1);
      MazeBuilder.carveRect(grid, 38, 8, 3, 2, 1);

      // 4. SE Harbor Stage Alcove (Binky's Soundstage) linked by long southern plank bridge
      MazeBuilder.carveCorridor(grid, 19, 51, 52, 50, 1, 0);
      MazeBuilder.carveEllipse(grid, 58, 48, 8.5, 7.5, 0);
      MazeBuilder.carveRect(grid, 55, 44, 5, 3, 1);
      MazeBuilder.carveRect(grid, 56, 44, 3, 2, 6);

      // 5. Central-East Spiral Crate Citadel (Overlord Nermal's Fortress)
      const scx = 47.5;
      const scy = 26.5;
      // Outer Citadel Ring
      MazeBuilder.carveCircle(grid, scx, scy, 14.5, 2);
      MazeBuilder.carveCircle(grid, scx, scy, 12.2, 0);
      // Inner Spiral Barrier Ring with single West & South spiral entries
      MazeBuilder.carveCircle(grid, scx, scy, 8.8, 2);
      MazeBuilder.carveCircle(grid, scx, scy, 6.5, 0);
      // Open West entry into Spiral Outer Ring -> inner spiral gap
      MazeBuilder.carveCorridor(grid, 31, 26, 37, 26, 1, 0);
      // Inner spiral turn passage at bottom of ring
      MazeBuilder.carveCorridor(grid, scx, scy + 5.5, scx, scy + 9.5, 1, 0);
      // South bridge from Binky's Stage into Citadel outer ring
      MazeBuilder.carveCorridor(grid, 56, 41, 52, 37, 1, 0);
      MazeBuilder.carveCorridor(grid, 38, 17, 42, 19, 1, 0);

      // Elevated tactical container platforms in Nermal's Citadel
      MazeBuilder.carveRect(grid, 43, 23, 3, 2, 1);
      MazeBuilder.carveRect(grid, 50, 23, 3, 2, 1);
      MazeBuilder.carveRect(grid, 46, 30, 3, 2, 1);

      // 6. Keep water/chasm piers as crisp open cliff drop-offs over bg-level-2.jpg!
      // Only wall the enclosed West Freight Warehouse perimeter
      MazeBuilder.wallExposedMask(grid, (x, y) => x >= 5 && x <= 29 && y >= 7 && y <= 36, 2);

      // 7. Quest Gates (type = 5)
      const gateCells = {};
      const sealGateArea = (x0, x1, y0, y1, gId) => {
        for (let y = y0; y <= y1; y++) {
          for (let x = x0; x <= x1; x++) {
            if (MazeBuilder.inBounds(grid, x, y) && grid[y][x] === 0) {
              grid[y][x] = 5;
              gateCells[`${x},${y}`] = gId;
            }
          }
        }
      };
      // Cargo Gate blocks bridge from North Manifest Bay toward Spiral Citadel (opened by Q2-1)
      sealGateArea(39, 41, 16, 19, 'GATE-CARGO');
      // Citadel Gate seals inner spiral sanctum & southern approach (opened by Q2-2)
      sealGateArea(46, 49, 32, 35, 'GATE-CITADEL');
      sealGateArea(51, 55, 37, 39, 'GATE-CITADEL');

      // 8. Electrified Conveyor Hazards (type = 3)
      MazeBuilder.carveRect(grid, 35, 50, 2, 2, 3);
      MazeBuilder.carveRect(grid, 22, 14, 2, 2, 3);
      MazeBuilder.carveRect(grid, 43, 33, 2, 2, 3);

      // 9. Characters & Multi-Page Click-Through Dialogs
      const spawn = { x: 11.5, y: 50.5 };
      const arleneSpot = findClearSpawnSpot(grid, 14.5, 48.5, [spawn]);
      const odieSpot = findClearSpawnSpot(grid, 34.5, 11.5, [spawn]);
      const binkySpot = findClearSpawnSpot(grid, 58.5, 48.5, [spawn]);

      const npcs = [
        {
          id: 'NPC-ARLENE-L2',
          name: 'Arlene',
          role: 'Harbor Navigator',
          spriteKey: 'arlene',
          x: arleneSpot.x,
          y: arleneSpot.y,
          questId: 'Q2-1',
          lines: [
            "Welcome to Pier 7, midnight stowaway! Nermal hired an army of Venom Mail-Runners to seal the shipping yard.",
            "Poor Odie got packed into Express Crate #7 up in the North Manifest Bay! Look at these narrow plank bridges over the water.",
            "Recover 3 Brass Manifest Crowbars hidden in the West Freight aisles and piers to bust open GATE-CARGO and free Odie!"
          ],
          reminderLines: [
            "Check the jagged West Freight maze dead-ends and harbor pier turnarounds for the 3 Brass Crowbars!"
          ],
          turnInLines: [
            "Three Brass Crowbars intact! GATE-CARGO is unlocked — dash up to North Manifest Bay and check on Odie!"
          ],
          afterLines: [
            "Watch your footing near those electrified conveyors on the southern plank bridge toward Binky!"
          ]
        },
        {
          id: 'NPC-ODIE-L2',
          name: 'Odie',
          role: 'Crate #7 Escape Artist',
          spriteKey: 'odie',
          x: odieSpot.x,
          y: odieSpot.y,
          questId: '',
          lines: [
            "*pant-pant* ARF!! Express Crate #7 smelled like old anchovies and stamps!",
            "Nermal locked himself inside the East Spiral Crate Citadel over the harbor chasm!",
            "Find Binky the Clown down on the SE Stage Alcove — his mega-horn distraction will help crack Nermal's defenses!"
          ]
        },
        {
          id: 'NPC-BINKY',
          name: 'Binky the Clown',
          role: 'Volume Specialist',
          spriteKey: 'binky',
          x: binkySpot.x,
          y: binkySpot.y,
          questId: 'Q2-2',
          lines: [
            "HEEEEEEY GARFIELD!! Nermal stole my prized confetti cannons to guard his Spiral Citadel!",
            "Herman's Venom Mail-Runners dodge head-on attacks by kiting back and tossing triple Return-to-Sender parcel fans!",
            "Intercept 3 Venom Mail-Runners across the cargo docks so I can blow open GATE-CITADEL with a sonic HONK!"
          ],
          reminderLines: [
            "Take down 3 Venom Mail-Runners! Watch for their red triple-line floor telegraphs before they throw!"
          ],
          turnInLines: [
            "HEEEEEY! Special Delivery cancelled! GATE-CITADEL is wide open — go flatten Overlord Nermal!"
          ],
          afterLines: [
            "Remember the two-tier container stacks inside the Citadel — stomp right off the crates onto Nermal!"
          ]
        }
      ];

      const quests = [
        {
          id: 'Q2-1',
          npcId: 'NPC-ARLENE-L2',
          title: 'Crack Express Crate #7',
          desc: 'Find 3 Brass Manifest Crowbars across the West Freight Maze & Pier.',
          kind: 'collect',
          target: 3,
          autoComplete: true,
          unlockGateId: 'GATE-CARGO',
          xpReward: 130,
          rewardSummary: 'Unseals Cargo Bridge & +130 XP'
        },
        {
          id: 'Q2-2',
          npcId: 'NPC-BINKY',
          title: 'Air-Mail Intercept',
          desc: 'Defeat 3 Venom Mail-Runners patrolling the harbor & freight lanes.',
          kind: 'kill',
          targetType: 'mailman',
          target: 3,
          autoComplete: true,
          unlockGateId: 'GATE-CITADEL',
          xpReward: 150,
          rewardSummary: 'Unseals Spiral Citadel & +150 XP'
        },
        {
          id: 'Q2-3',
          npcId: '',
          title: 'Return to Sender',
          desc: 'Conquer 3-Phase Overlord Nermal inside the Spiral Crate Citadel.',
          kind: 'boss',
          target: 1,
          autoComplete: true,
          xpReward: 420,
          rewardSummary: 'Unlocks Ch.3 Vet & Diner + Rare/Epic Weapon'
        }
      ];

      // 10. Place 3 Brass Manifest Crowbars
      const c1 = westMaze.deadEnds[0]
        ? findClearSpawnSpot(grid, westMaze.deadEnds[0].x, westMaze.deadEnds[0].y)
        : findClearSpawnSpot(grid, 9.5, 19.5);
      const c2 = findClearSpawnSpot(grid, 23.5, 11.5);
      const c3 = findClearSpawnSpot(grid, 31.5, 50.5);

      const questProps = [
        { id: 'QP-BAR-1', questId: 'Q2-1', name: 'Pier Crowbar', icon: '🔧', tag: 'BAR-1', x: c1.x, y: c1.y, collected: false },
        { id: 'QP-BAR-2', questId: 'Q2-1', name: 'Manifest Seal', icon: '📮', tag: 'BAR-2', x: c2.x, y: c2.y, collected: false },
        { id: 'QP-BAR-3', questId: 'Q2-1', name: 'Crate #7 Key', icon: '🔑', tag: 'BAR-3', x: c3.x, y: c3.y, collected: false }
      ];

      // 11. Enemies (Venom Mail-Runners, Leaper Spiders, Scales, Shield Knights)
      const enemies = [];
      const addMob = (kind, tx, ty, isElite = false) => {
        const s = findClearSpawnSpot(grid, tx, ty, [spawn]);
        const en = makeDungeonEnemy(kind, s.x, s.y, 2, s);
        if (isElite) {
          en.isElite = true;
          en.hp = Math.round(en.hp * 1.5);
          en.maxHp = en.hp;
          en.scale *= 1.18;
          en.name = `Elite ${en.name}`;
        }
        enemies.push(en);
      };

      addMob('mailman', 19.5, 30.5);
      addMob('mailman', 23.5, 17.5);
      addMob('mailman', 36.5, 50.5);
      addMob('mailman', 48.5, 49.5, true);
      addMob('mailman', 52.5, 44.5);
      addMob('scale', 13.5, 29.5);
      addMob('scale', 16.5, 23.5);
      addMob('scale', 28.5, 50.5);
      addMob('spider', 11.5, 14.5);
      addMob('spider', 21.5, 11.5);
      addMob('spider', 41.5, 12.5);
      addMob('spider', 55.5, 52.5);
      addMob('skeleton', 38.5, 26.5, true);
      addMob('skeleton', 47.5, 38.5);
      addMob('skeleton', 54.5, 26.5);
      addMob('raisin', 47.5, 15.5);
      addMob('raisin', 39.5, 33.5);
      addMob('raisin', 14.5, 36.5);

      const bossSpot = findClearSpawnSpot(grid, scx, scy, [spawn]);
      const boss = makeDungeonBoss(levelMeta, bossSpot.x, bossSpot.y);

      const wpnSpot = findClearSpawnSpot(grid, 17.5, 21.5);
      const weaponDrops = [];
      if (typeof WeaponSystem !== 'undefined') {
        const w = WeaponSystem.rollWeaponDrop(2, 'Rare');
        weaponDrops.push({
          id: w.id, weaponObj: w, x: wpnSpot.x, y: wpnSpot.y, z: 0,
          vx: 0, vy: 0, vz: 0, bob: 0, collected: false, age: 1
        });
      }

      const mysteryBlocks = [
        { id: 'L2-M1', x: 13.5, y: 42.5, z: 34, used: false, bump: 0 },
        { id: 'L2-M2', x: 17.5, y: 21.5, z: 58, used: false, bump: 0 },
        { id: 'L2-M3', x: 35.5, y: 11.5, z: 34, used: false, bump: 0 },
        { id: 'L2-M4', x: 57.5, y: 44.5, z: 58, used: false, bump: 0 },
        { id: 'L2-M5', x: 47.5, y: 21.5, z: 34, used: false, bump: 0 }
      ];

      const props = [
        { kind: 'crate_stack', x: 33.5, y: 10.5 },
        { kind: 'crate_stack', x: 11.5, y: 46.5 },
        { kind: 'crate_stack', x: 60.5, y: 46.5 },
        { kind: 'crate_stack', x: 43.5, y: 27.5 }
      ];

      const sectors = [
        { id: 'SEC-2-1', name: 'Crescent Harbor Pier', x: 13, y: 46, r: 10, quip: 'Ocean waves lap beneath the creaking freight dock.' },
        { id: 'SEC-2-2', name: 'Jagged Freight Maze', x: 17, y: 22, r: 13, quip: 'Towering shipping stacks form blind corners and sniper lanes.' },
        { id: 'SEC-2-3', name: 'North Manifest Bay', x: 35, y: 11.5, r: 10, quip: 'Express Crate #7 sits cracked open near the shipping crane.' },
        { id: 'SEC-2-4', name: "Binky's Soundstage", x: 58, y: 48, r: 10, quip: 'HEEEEEY! Confetti echoes across the waterfront catwalk!' },
        { id: 'SEC-2-5', name: 'Spiral Crate Citadel', x: 47.5, y: 26.5, r: 12, quip: 'Nermal awaits at the heart of the spiral fortress!' }
      ];

      const checkTargets = [
        arleneSpot, odieSpot, binkySpot, c1, c2, c3, bossSpot,
        ...enemies.map((e) => ({ x: e.x, y: e.y }))
      ];
      MazeBuilder.ensureConnectivity(grid, spawn.x, spawn.y, checkTargets);

      let totalWalkable = 0;
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          if (grid[y][x] === 0 || grid[y][x] === 1 || grid[y][x] === 3 || grid[y][x] === 5 || grid[y][x] === 6) {
            totalWalkable += 1;
          }
        }
      }

      return {
        roomNum: 1,
        idx: 0,
        gx: 0,
        gy: 0,
        name: 'Crescent Harbor Pier',
        width: W,
        height: H,
        map: grid,
        fog: new Uint8Array(W * H),
        spawn,
        bossSpawn: bossSpot,
        boss,
        enemies,
        npcs,
        quests,
        questProps,
        gateCells,
        props,
        sectors,
        mysteryBlocks,
        weaponDrops,
        lootDrops: [],
        splatDecals: [],
        torches: [
          { x: 14, y: 47 }, { x: 35, y: 12 }, { x: 57, y: 47 }, { x: 44, y: 26 }, { x: 51, y: 26 }
        ],
        doors: {},
        cleared: false,
        visited: true,
        totalWalkable,
        revealedCount: 0
      };
    }
  };
})(window);
