/**
 * Level 4 (1998): The Eternal Monday Sanctum — Cathedral + Coffee Islands + Clockwork Gear Rings
 * Dimensions: 78 x 68 = 5,304 cells (>16x old 18x18=324 rooms), carved from VOID = -1.
 */

(function (global) {
  global.LEVEL_DEFINITIONS = global.LEVEL_DEFINITIONS || {};

  global.LEVEL_DEFINITIONS[4] = {
    num: 4,
    build(levelMeta) {
      const W = 78;
      const H = 68;
      const rng = MazeBuilder.createRng(19984);
      const grid = MazeBuilder.createGrid(W, H, -1);

      // 1. Grand South Gothic Cathedral Narthex
      MazeBuilder.carveEllipse(grid, 38.5, 56.5, 13.5, 7.5, 0);
      MazeBuilder.carveRect(grid, 29, 51, 3, 2, 1);
      MazeBuilder.carveRect(grid, 46, 51, 3, 2, 1);
      MazeBuilder.carveRect(grid, 30, 52, 1, 1, 4);
      MazeBuilder.carveRect(grid, 47, 52, 1, 1, 4);

      // 2. FOUR FLOATING COFFEE-ABYSS ARCHIPELAGO ISLANDS
      // SW Espresso Island + plank bridge from Cathedral
      MazeBuilder.carveEllipse(grid, 13.5, 48.5, 8.5, 6.8, 0);
      MazeBuilder.carveCorridor(grid, 26, 54, 19, 50, 1, 0);
      MazeBuilder.carveRect(grid, 11, 46, 4, 3, 1);

      // West Cathedral Ruins Island (Braided Maze + Arlene + Legendary Crate)
      MazeBuilder.carveBraidedMaze(grid, 4, 16, 19, 20, {
        rng,
        cellSpan: 3,
        braidRatio: 0.38,
        insideMask: (x, y) => Math.hypot((x - 13.5) / 9.5, (y - 26.5) / 9.5) <= 1.0,
        wallVal: 2
      });
      // Bridge SW Island -> West Ruins Island
      MazeBuilder.carveCorridor(grid, 13, 43, 13, 35, 1, 0);
      MazeBuilder.carveRect(grid, 10, 26, 7, 5, 0);
      MazeBuilder.carveRect(grid, 12, 22, 3, 2, 1);
      MazeBuilder.carveRect(grid, 13, 22, 2, 2, 6);

      // SE Mocha Island + bridge from Cathedral
      MazeBuilder.carveEllipse(grid, 63.5, 48.5, 8.5, 6.8, 0);
      MazeBuilder.carveCorridor(grid, 50, 54, 57, 50, 1, 0);
      MazeBuilder.carveRect(grid, 61, 46, 4, 3, 1);
      MazeBuilder.carveRect(grid, 62, 47, 2, 2, 6);

      // East Clockwork Pendulum Cell Island (Imprisoned Jon) + bridge from SE Mocha Island
      MazeBuilder.carveEllipse(grid, 63.5, 24.5, 8.8, 7.2, 0);
      MazeBuilder.carveCorridor(grid, 63, 42, 63, 31, 1, 0);
      MazeBuilder.carveRect(grid, 60, 21, 3, 2, 1);

      // 3. CONCENTRIC CLOCKWORK GEAR RINGS & LORD MONDAY ALTAR (cx: 38.5, cy: 22.5)
      const gcx = 38.5;
      const gcy = 22.5;
      // Outer Gear Ring (with cog teeth protruding outward over void!)
      MazeBuilder.carveCircle(grid, gcx, gcy, 17.5, 0);
      for (let a = 0; a < Math.PI * 2; a += Math.PI / 6) {
        MazeBuilder.carveCircle(grid, gcx + Math.cos(a) * 18.2, gcy + Math.sin(a) * 18.2, 2.3, 0);
      }
      // Moat of Boiling Decaf Void inside ring
      MazeBuilder.carveCircle(grid, gcx, gcy, 13.5, -1);
      // Middle Wall / Gear Walkway
      MazeBuilder.carveCircle(grid, gcx, gcy, 12.0, 2);
      MazeBuilder.carveCircle(grid, gcx, gcy, 9.6, 0);
      // Inner Abyss Moat & Final Boss Throne Island
      MazeBuilder.carveCircle(grid, gcx, gcy, 8.5, 0);

      // Connect spokes from Outer Ring -> Inner Sanctum + Bridges from West/South/East
      MazeBuilder.carveCorridor(grid, 38.5, 50, 38.5, 29, 1, 0); // Central Southern Grand Causeway
      MazeBuilder.carveCorridor(grid, 21, 24, 31, 23, 1, 0);     // West Bridge (West Ruins -> Gear Citadel)
      MazeBuilder.carveCorridor(grid, 56, 24, 46, 23, 1, 0);     // East Bridge (Jon Cell -> Gear Citadel)
      MazeBuilder.carveCorridor(grid, 38.5, 5, 38.5, 16, 1, 0);  // North Gear Spur

      // Elevated Brass Clockwork Parapets inside Lord Monday's Altar
      MazeBuilder.carveRect(grid, 32, 18, 3, 2, 1);
      MazeBuilder.carveRect(grid, 43, 18, 3, 2, 1);
      MazeBuilder.carveRect(grid, 32, 26, 3, 2, 1);
      MazeBuilder.carveRect(grid, 43, 26, 3, 2, 1);
      MazeBuilder.carveRect(grid, 44, 18, 1, 2, 6);

      // 4. Exterior wall only around West Cathedral Ruin Wing; keep all Coffee Bridges & Gear Cogs cliff-dramatic!
      MazeBuilder.wallExposedMask(grid, (x, y) => x >= 3 && x <= 24 && y >= 15 && y <= 37, 2);

      // 5. Quest Gates (type = 5)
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
      // Outer Gear Gate (unsealed by Q4-1: Shatter 3 Cursed Alarm Bells)
      sealGateArea(36, 41, 38, 41, 'GATE-GEAR');
      sealGateArea(20, 24, 22, 26, 'GATE-GEAR');
      // Inner Sanctum Gate (unsealed by Q4-2: Forge Brass Key / Free Jon)
      sealGateArea(36, 41, 30, 34, 'GATE-SANCTUM');
      sealGateArea(26, 30, 21, 25, 'GATE-SANCTUM');
      sealGateArea(47, 51, 21, 25, 'GATE-SANCTUM');

      // 6. Boiling Decaf Lava Hazards (type = 3)
      MazeBuilder.carveRect(grid, 37, 45, 3, 2, 3);
      MazeBuilder.carveRect(grid, 14, 49, 2, 2, 3);
      MazeBuilder.carveRect(grid, 62, 50, 2, 2, 3);
      MazeBuilder.carveRect(grid, 37, 14, 3, 2, 3);

      // 7. Characters & Click-Through Dialogs
      const spawn = { x: 38.5, y: 58.5 };
      const odieSpot = findClearSpawnSpot(grid, 34.5, 55.5, [spawn]);
      const arleneSpot = findClearSpawnSpot(grid, 13.5, 29.5, [spawn]);
      const jonSpot = findClearSpawnSpot(grid, 63.5, 24.5, [spawn]);

      const npcs = [
        {
          id: 'NPC-ODIE-L4',
          name: 'Odie',
          role: 'Narthex Herald',
          spriteKey: 'odie',
          x: odieSpot.x,
          y: odieSpot.y,
          questId: 'Q4-1',
          lines: [
            "*shivers beneath the purple lightning!* Arf! Lord Monday froze time at 6:00 AM Forever!",
            "Across the Coffee Archipelago Islands, 3 Cursed Alarm Bells channel indestructible brass shields around `GATE-GEAR`!",
            "Hop the obsidian bridges to the SW Espresso Island, West Ruin Maze, and SE Mocha Island to smash all 3 Cursed Alarm Bells!"
          ],
          reminderLines: [
            "Smash all 3 Cursed Alarm Bells on the outer Coffee Islands to lower GATE-GEAR!"
          ],
          turnInLines: [
            "All 3 Alarm Bells silenced! `GATE-GEAR` has dropped — head into the Clockwork Rings and East Pendulum Cell to save Jon!"
          ],
          afterLines: [
            "Make sure to equip a high-damage weapon with Lifesteal before challenging Lord Monday!"
          ]
        },
        {
          id: 'NPC-ARLENE-L4',
          name: 'Arlene',
          role: 'Abyss Lookout',
          spriteKey: 'arlene',
          x: arleneSpot.x,
          y: arleneSpot.y,
          questId: '',
          lines: [
            "You actually crossed the Coffee Abyss, darling. Keep a sharp eye on Blinking Alarm Imps around these island cliffs!",
            "I stashed an ancient Legendary relic right on that raised two-tier parapet above the ruins.",
            "Remember: Ionize your jumps over Lord Monday's radial shockwaves and free Jon over on the East Pendulum Cell!"
          ]
        },
        {
          id: 'NPC-JON-L4',
          name: 'Imprisoned Jon',
          role: 'Captive Chronomancer',
          spriteKey: 'jon',
          x: jonSpot.x,
          y: jonSpot.y,
          questId: 'Q4-2',
          lines: [
            "Garfield! Thank lasagna you made it!! Lord Monday chained the Pendulum Cage right next to his Clockwork Ring!",
            "Four Obsidian Shield Knights hold the Brass Snooze Keys inside their shields — remember to flank behind them or Jump-Stomp right onto their helmets!",
            "Defeat 4 Obsidian Shield Knights so we can forge the Master Brass Key and unlock `GATE-SANCTUM` into Lord Monday's Throne!"
          ],
          reminderLines: [
            "Defeat 4 Obsidian Shield Knights along the Clockwork Rings and Islands (stomp or flank behind their shields!)."
          ],
          turnInLines: [
            "The Brass Key is forged and the Pendulum Lock just snapped open!! `GATE-SANCTUM` is open — end Eternal Monday forever!"
          ],
          afterLines: [
            "I'm rooting for you, buddy! Tonight we bake a five-pound celebratory tray of extra-cheese lasagna!"
          ]
        }
      ];

      const quests = [
        {
          id: 'Q4-1',
          npcId: 'NPC-ODIE-L4',
          title: 'Shatter 3 Alarm Bells',
          desc: 'Silence all 3 Cursed Alarm Bells across the floating Coffee Islands.',
          kind: 'collect',
          target: 3,
          autoComplete: true,
          unlockGateId: 'GATE-GEAR',
          xpReward: 210,
          rewardSummary: 'Unseals Clockwork Gear Gate & +210 XP'
        },
        {
          id: 'Q4-2',
          npcId: 'NPC-JON-L4',
          title: 'Forge Key & Free Jon',
          desc: 'Defeat 4 Obsidian Shield Knights patrolling the Gear Rings & Sanctum.',
          kind: 'kill',
          targetType: 'skeleton',
          target: 4,
          autoComplete: true,
          unlockGateId: 'GATE-SANCTUM',
          xpReward: 250,
          rewardSummary: 'Frees Jon, Unseals Sanctum & +250 XP'
        },
        {
          id: 'Q4-3',
          npcId: '',
          title: 'Break Eternal Monday',
          desc: 'Vanquish 3-Phase Final Boss Lord Monday at the Clockwork Sanctum Altar.',
          kind: 'boss',
          target: 1,
          autoComplete: true,
          xpReward: 900,
          rewardSummary: 'Eternal Victory & Endless Lasagna Vault'
        }
      ];

      // 8. Quest Objects (3 Cursed Alarm Bells)
      const ab1 = findClearSpawnSpot(grid, 10.5, 48.5);
      const ab2 = findClearSpawnSpot(grid, 9.5, 22.5);
      const ab3 = findClearSpawnSpot(grid, 65.5, 48.5);

      const questProps = [
        { id: 'QP-BELL-1', questId: 'Q4-1', name: 'SW Alarm Bell', icon: '⏰', tag: 'BELL-1', x: ab1.x, y: ab1.y, collected: false },
        { id: 'QP-BELL-2', questId: 'Q4-1', name: 'West Ruins Bell', icon: '⏰', tag: 'BELL-2', x: ab2.x, y: ab2.y, collected: false },
        { id: 'QP-BELL-3', questId: 'Q4-1', name: 'Mocha Island Bell', icon: '⏰', tag: 'BELL-3', x: ab3.x, y: ab3.y, collected: false }
      ];

      // 9. Enemies (22 hard foes across Archipelago & Gear Rings; 6 Shield Knights for reliable Q4-2 completion)
      const enemies = [];
      const addMob = (kind, tx, ty, isElite = false) => {
        const s = findClearSpawnSpot(grid, tx, ty, [spawn]);
        const en = makeDungeonEnemy(kind, s.x, s.y, 4, s);
        if (isElite) {
          en.isElite = true;
          en.hp = Math.round(en.hp * 1.45);
          en.maxHp = en.hp;
          en.scale *= 1.18;
          en.name = `Elite ${en.name}`;
        }
        enemies.push(en);
      };

      // Obsidian Shield Knights (6 placed across causeway, islands & gear ring)
      addMob('skeleton', 38.5, 44.5);
      addMob('skeleton', 57.5, 36.5);
      addMob('skeleton', 62.5, 28.5, true);
      addMob('skeleton', 24.5, 22.5);
      addMob('skeleton', 51.5, 22.5);
      addMob('skeleton', 38.5, 11.5, true);
      // Blinking Alarm Imps
      addMob('imp', 16.5, 50.5);
      addMob('imp', 11.5, 31.5);
      addMob('imp', 59.5, 48.5);
      addMob('imp', 48.5, 31.5, true);
      addMob('imp', 28.5, 31.5);
      addMob('imp', 38.5, 35.5);
      // Artillery & Fast Skirmishers
      addMob('mailman', 22.5, 52.5);
      addMob('mailman', 64.5, 44.5);
      addMob('mailman', 27.5, 15.5);
      addMob('raisin', 9.5, 44.5);
      addMob('raisin', 16.5, 21.5);
      addMob('raisin', 49.5, 15.5);
      addMob('spider', 13.5, 37.5);
      addMob('spider', 63.5, 34.5);
      addMob('spider', 32.5, 24.5);
      addMob('scale', 44.5, 54.5);

      const bossSpot = findClearSpawnSpot(grid, gcx, gcy, [spawn]);
      const boss = makeDungeonBoss(levelMeta, bossSpot.x, bossSpot.y);

      const wpnSpot = findClearSpawnSpot(grid, 13.5, 22.5);
      const weaponDrops = [];
      if (typeof WeaponSystem !== 'undefined') {
        const w = WeaponSystem.rollWeaponDrop(4, 'Legendary');
        weaponDrops.push({
          id: w.id, weaponObj: w, x: wpnSpot.x, y: wpnSpot.y, z: 0,
          vx: 0, vy: 0, vz: 0, bob: 0, collected: false, age: 1
        });
      }

      const mysteryBlocks = [
        { id: 'L4-M1', x: 30.5, y: 51.5, z: 34, used: false, bump: 0 },
        { id: 'L4-M2', x: 13.5, y: 22.5, z: 58, used: false, bump: 0 },
        { id: 'L4-M3', x: 63.5, y: 47.5, z: 58, used: false, bump: 0 },
        { id: 'L4-M4', x: 33.5, y: 18.5, z: 34, used: false, bump: 0 },
        { id: 'L4-M5', x: 43.5, y: 18.5, z: 58, used: false, bump: 0 }
      ];

      const props = [
        { kind: 'alarm_cage', x: 64.5, y: 22.5 },
        { kind: 'clock_gear', x: 30.5, y: 55.5 },
        { kind: 'clock_gear', x: 47.5, y: 55.5 },
        { kind: 'alarm_cage', x: 38.5, y: 15.5 }
      ];

      const sectors = [
        { id: 'SEC-4-1', name: 'Gothic Cathedral Narthex', x: 38.5, y: 56.5, r: 12, quip: 'Violet thunder cracks over shattered stained glass.' },
        { id: 'SEC-4-2', name: 'Coffee Abyss Archipelago', x: 13.5, y: 39, r: 16, quip: 'Steaming espresso rapids swirl far beneath the island bridges.' },
        { id: 'SEC-4-3', name: 'East Pendulum Cell', x: 63.5, y: 24.5, r: 11, quip: "Jon rattles the giant alarm bars beside the East Gear Span." },
        { id: 'SEC-4-4', name: 'Clockwork Gear Rings', x: 38.5, y: 34, r: 11, quip: 'Gigantic brass cog teeth rotate slowly above the void.' },
        { id: 'SEC-4-5', name: 'Eternal Monday Altar', x: 38.5, y: 22.5, r: 9, quip: '6:00 AM Forever ends today, Lord Monday!' }
      ];

      const checkTargets = [
        odieSpot, arleneSpot, jonSpot, ab1, ab2, ab3, bossSpot,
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
        name: 'Gothic Cathedral Narthex',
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
          { x: 32, y: 53 }, { x: 45, y: 53 },
          { x: 13, y: 47 }, { x: 63, y: 47 },
          { x: 33, y: 22 }, { x: 44, y: 22 }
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
