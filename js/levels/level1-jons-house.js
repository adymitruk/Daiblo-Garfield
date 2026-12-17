/**
 * Level 1 (1980): The Kitchen Siege — Jon's Ranch House & Lasagna Cellar
 * Dimensions: 68 x 58 = 3,944 cells (>12x old 18x18=324 rooms), carved from VOID = -1.
 */

(function (global) {
  global.LEVEL_DEFINITIONS = global.LEVEL_DEFINITIONS || {};

  global.LEVEL_DEFINITIONS[1] = {
    num: 1,
    build(levelMeta) {
      const W = 68;
      const H = 58;
      const rng = MazeBuilder.createRng(19801);
      const grid = MazeBuilder.createGrid(W, H, -1);

      // 1. South Kitchen Foyer + Irregular Rounded Garden Veranda
      MazeBuilder.carveEllipse(grid, 33.5, 49.5, 7.5, 4.5, 0);
      MazeBuilder.carveRect(grid, 24, 38, 20, 11, 0);

      // 2. West Pantry Wing (Stepped Irregular Polygon Silhouette)
      const pantryMask = (x, y) => {
        if (x >= 4 && x <= 25 && y >= 22 && y <= 41) return true;
        if (x >= 8 && x <= 24 && y >= 15 && y <= 23) return true;
        return false;
      };
      const pantryMaze = MazeBuilder.carveBraidedMaze(grid, 4, 15, 22, 27, {
        rng,
        cellSpan: 3,
        braidRatio: 0.36,
        insideMask: pantryMask,
        wallVal: 2
      });
      // Carve wide entrance hallway from Foyer -> West Pantry
      MazeBuilder.carveCorridor(grid, 24, 41, 18, 39, 1, 0);
      MazeBuilder.carveRect(grid, 17, 36, 4, 4, 0);

      // 3. East Dining Pavilion + Two-Tier Counter Balcony
      MazeBuilder.carveEllipse(grid, 53.5, 31.5, 10.5, 9.5, 0);
      MazeBuilder.carveCorridor(grid, 43, 41, 49, 36, 1, 0);
      // Inner Dining Maze Spurs
      MazeBuilder.carveRect(grid, 48, 25, 2, 11, 2);
      MazeBuilder.carveRect(grid, 50, 29, 4, 2, 0); // Gap through table
      // Two-tier Kitchen Counter Platforms in Dining Hall (Tier 1 -> Tier 2)
      MazeBuilder.carveRect(grid, 55, 27, 4, 3, 1);
      MazeBuilder.carveRect(grid, 59, 27, 2, 2, 6);

      // 4. North Corridor & Sunken Boiler Cellar with -1 VOID Pits
      MazeBuilder.carveRect(grid, 18, 12, 33, 12, 0);
      // Carve twin glowing chasm pits inside cellar so bridges stand out above backdrop
      MazeBuilder.carveEllipse(grid, 24.5, 17.5, 2.2, 2.2, -1);
      MazeBuilder.carveEllipse(grid, 43.5, 17.5, 2.2, 2.2, -1);
      // Braided Cellar Maze West & East Alcoves
      MazeBuilder.carveCorridor(grid, 15, 17, 20, 17, 1, 0);
      MazeBuilder.carveCorridor(grid, 46, 25, 48, 17, 1, 0);
      // Braided cellar side wing (NW Secret Larder)
      MazeBuilder.carveRect(grid, 9, 6, 12, 9, 0);
      MazeBuilder.carveCorridor(grid, 14, 15, 14, 10, 1, 0);

      // 5. Boss Sanctum: Jon's Cold Oven Arena (North Center)
      MazeBuilder.carveEllipse(grid, 33.5, 8.5, 9.5, 6.2, 0);
      MazeBuilder.carveCorridor(grid, 33, 16, 33, 11, 2, 0);
      // Raised counter platforms inside Jon's arena for flanking & dodging shockwaves
      MazeBuilder.carveRect(grid, 27, 8, 3, 2, 1);
      MazeBuilder.carveRect(grid, 38, 8, 3, 2, 1);
      MazeBuilder.carveRect(grid, 39, 8, 1, 2, 6);

      // 6. Add crisp exterior walls everywhere EXCEPT inner cellar chasm pits
      const isBoilerPit = (x, y) => Math.hypot(x - 24.5, y - 17.5) < 3.6 || Math.hypot(x - 43.5, y - 17.5) < 3.6;
      MazeBuilder.wallExposedMask(grid, (x, y) => !isBoilerPit(x, y), 2);

      // Carve clean open center walkway in Kitchen Foyer & Low Counter steps
      MazeBuilder.carveRect(grid, 29, 41, 9, 6, 0);
      MazeBuilder.carveRect(grid, 26, 42, 2, 3, 1);
      MazeBuilder.carveRect(grid, 39, 42, 2, 3, 1);
      // Small hallway connecting Foyer north toward Central Spine
      MazeBuilder.carveCorridor(grid, 33, 39, 33, 24, 1, 0);
      // Re-wall central hallway sides neatly
      MazeBuilder.wallExposedMask(grid, (x, y) => !isBoilerPit(x, y), 2);

      // 7. Quest Gates (type = 5)
      const gateCells = {};
      const sealGateRow = (x0, x1, y, gId) => {
        for (let x = x0; x <= x1; x++) {
          if (grid[y][x] === 0) {
            grid[y][x] = 5;
            gateCells[`${x},${y}`] = gId;
          }
        }
      };
      // Pantry Gate blocks central fast-track north (unlocked by Q1-1)
      sealGateRow(31, 35, 30, 'GATE-PANTRY');
      // Cellar Gate seals entrance to Jon's Oven Throne (unlocked by Q1-2)
      sealGateRow(31, 36, 13, 'GATE-CELLAR');

      // 8. Spinach Diet Spill Hazards (type = 3)
      MazeBuilder.carveRect(grid, 29, 34, 2, 2, 3);
      MazeBuilder.carveRect(grid, 49, 35, 2, 2, 3);
      MazeBuilder.carveRect(grid, 29, 17, 2, 2, 3);

      // 9. Characters (Odie & Arlene) with rich Click-Through Dialogs & Level Quests
      const spawn = { x: 33.5, y: 48.5 };
      const odieSpot = findClearSpawnSpot(grid, 31.5, 44.5, [spawn]);
      const arleneSpot = findClearSpawnSpot(grid, 52.5, 31.5, [spawn]);

      const npcs = [
        {
          id: 'NPC-ODIE',
          name: 'Odie',
          role: 'Crumb Tracker',
          spriteKey: 'odie',
          x: odieSpot.x,
          y: odieSpot.y,
          questId: 'Q1-1',
          lines: [
            "Arf! *sniff-sniff* Garfield! Jon locked the emergency lasagna vault for Diet Week!",
            "Even worse — his talking bathroom scales rebelled and seized the West Pantry maze!",
            "Smash 4 Talking Diet Scales so we can strip their magnetic gears and unlock the Central Pantry Gate!"
          ],
          reminderLines: [
            "Arf! Smash 4 Talking Diet Scales around the Foyer and West Pantry to open GATE-PANTRY!"
          ],
          turnInLines: [
            "Arf-arf! You flattened the Talking Scales! The Central Pantry Gate is unsealed!"
          ],
          afterLines: [
            "Go find Arlene in the East Dining Pavilion — she spotted Jon's enchanted Silver Forks!"
          ]
        },
        {
          id: 'NPC-ARLENE',
          name: 'Arlene',
          role: 'Countertop Strategist',
          spriteKey: 'arlene',
          x: arleneSpot.x,
          y: arleneSpot.y,
          questId: 'Q1-2',
          lines: [
            "Took you long enough, furball. Those Cellar Spiders and Scales actually guard real weapons now!",
            "Watch their red floor danger cones and hit Dash or Jump onto these two-tier kitchen counters to flank them.",
            "Jon dropped 3 Enchanted Silver Forks in maze dead-ends across the Pantry, Dining Counter, and Boiler Cellar. Grab all 3 to shatter GATE-CELLAR!"
          ],
          reminderLines: [
            "Search the West Pantry dead-ends, the East Dining Counter, and the NW Larder for all 3 Silver Forks!"
          ],
          turnInLines: [
            "All 3 Silver Forks retrieved! The Cellar Boiler Gate is down — Chef Jon awaits up north!"
          ],
          afterLines: [
            "Beware Jon's Phase 2 & 3 shockwaves up north! Grab a weapon with Lifesteal or Garlic Slow if you find one."
          ]
        }
      ];

      const quests = [
        {
          id: 'Q1-1',
          npcId: 'NPC-ODIE',
          title: 'Weigh-In Smashed',
          desc: 'Defeat 4 Talking Diet Scales patrolling the Foyer and West Pantry.',
          kind: 'kill',
          targetType: 'scale',
          target: 4,
          autoComplete: true,
          unlockGateId: 'GATE-PANTRY',
          xpReward: 90,
          rewardSummary: 'Unseals Pantry Gate & +90 XP'
        },
        {
          id: 'Q1-2',
          npcId: 'NPC-ARLENE',
          title: 'Three Silver Forks',
          desc: 'Collect 3 Silver Forks hidden in dead-end kitchen & cellar alcoves.',
          kind: 'collect',
          target: 3,
          autoComplete: true,
          unlockGateId: 'GATE-CELLAR',
          xpReward: 120,
          rewardSummary: 'Unseals Boss Gate & +120 XP'
        },
        {
          id: 'Q1-3',
          npcId: '',
          title: 'Oven Override',
          desc: 'Confront and vanquish 3-Phase Chef Jon Arbuckle at the North Oven Throne.',
          kind: 'boss',
          target: 1,
          autoComplete: true,
          xpReward: 300,
          rewardSummary: 'Unlocks Ch.2 Abu Dhabi & Epic Weapon'
        }
      ];

      // 10. Place 3 Silver Forks in distinct wing corners / dead-ends
      const fork1Spot = pantryMaze.deadEnds[0]
        ? findClearSpawnSpot(grid, pantryMaze.deadEnds[0].x, pantryMaze.deadEnds[0].y)
        : findClearSpawnSpot(grid, 9.5, 29.5);
      const fork2Spot = findClearSpawnSpot(grid, 58.5, 24.5);
      const fork3Spot = findClearSpawnSpot(grid, 12.5, 9.5);

      const questProps = [
        { id: 'QP-FORK-1', questId: 'Q1-2', name: 'Pantry Silver Fork', icon: '🍴', tag: 'FORK-1', x: fork1Spot.x, y: fork1Spot.y, collected: false },
        { id: 'QP-FORK-2', questId: 'Q1-2', name: 'Dining Silver Fork', icon: '🍴', tag: 'FORK-2', x: fork2Spot.x, y: fork2Spot.y, collected: false },
        { id: 'QP-FORK-3', questId: 'Q1-2', name: 'Cellar Silver Fork', icon: '🍴', tag: 'FORK-3', x: fork3Spot.x, y: fork3Spot.y, collected: false }
      ];

      // 11. Enemies across every wing (scales, spiders, raisin spitters, 1 cellar knight elite)
      const enemies = [];
      const addMob = (kind, tx, ty, isElite = false) => {
        const s = findClearSpawnSpot(grid, tx, ty, [spawn]);
        const en = makeDungeonEnemy(kind, s.x, s.y, 1, s);
        if (isElite) {
          en.isElite = true;
          en.hp = Math.round(en.hp * 1.55);
          en.maxHp = en.hp;
          en.scale *= 1.2;
          en.name = `Elite ${en.name}`;
        }
        enemies.push(en);
      };

      // Foyer & Pantry Scales (7 total so 4+ easily found early)
      addMob('scale', 27.5, 42.5);
      addMob('scale', 38.5, 41.5);
      addMob('scale', 21.5, 38.5);
      addMob('scale', 14.5, 34.5);
      addMob('scale', 10.5, 25.5);
      addMob('scale', 16.5, 20.5, true);
      addMob('spider', 12.5, 30.5);
      addMob('spider', 7.5, 23.5);
      // East Dining patrols
      addMob('scale', 48.5, 33.5);
      addMob('spider', 56.5, 35.5);
      addMob('raisin', 59.5, 31.5);
      // Boiler Cellar & NW Larder patrols
      addMob('spider', 21.5, 16.5);
      addMob('raisin', 39.5, 18.5);
      addMob('raisin', 28.5, 19.5);
      addMob('skeleton', 14.5, 10.5, true);
      addMob('skeleton', 38.5, 16.5);

      const bossSpot = findClearSpawnSpot(grid, 33.5, 8.5, [spawn]);
      const boss = makeDungeonBoss(levelMeta, bossSpot.x, bossSpot.y);

      // Starter rolled Weapon Drop waiting on the Dining Balcony counter for instant discovery!
      const starterLootSpot = findClearSpawnSpot(grid, 57.5, 28.5);
      const preDroppedWeapons = [];
      if (typeof WeaponSystem !== 'undefined') {
        const w = WeaponSystem.rollWeaponDrop(1, 'Rare');
        preDroppedWeapons.push({
          id: w.id,
          weaponObj: w,
          x: starterLootSpot.x,
          y: starterLootSpot.y,
          z: getFloorZ ? 0 : 0,
          vx: 0, vy: 0, vz: 0, bob: 0, collected: false, age: 1
        });
      }

      // 12. Mystery Blocks, Decorative Props & Named Sectors
      const mysteryBlocks = [
        { id: 'L1-M1', x: 27.5, y: 45.5, z: 34, used: false, bump: 0 },
        { id: 'L1-M2', x: 11.5, y: 36.5, z: 34, used: false, bump: 0 },
        { id: 'L1-M3', x: 56.5, y: 28.5, z: 58, used: false, bump: 0 },
        { id: 'L1-M4', x: 27.5, y: 9.5, z: 58, used: false, bump: 0 },
        { id: 'L1-M5', x: 39.5, y: 9.5, z: 58, used: false, bump: 0 }
      ];

      const props = [
        { kind: 'fridge', x: 26.5, y: 39.2 },
        { kind: 'stove', x: 40.5, y: 39.2 },
        { kind: 'stove', x: 33.5, y: 5.5 },
        { kind: 'fridge', x: 47.5, y: 23.5 }
      ];

      const sectors = [
        { id: 'SEC-1-1', name: 'Kitchen Foyer & Veranda', x: 33.5, y: 46, r: 9, quip: 'Talking bathroom scales block the pantry doorway.' },
        { id: 'SEC-1-2', name: 'Pantry of Dry Toast', x: 14, y: 28, r: 12, quip: 'Stale croutons echo between towering pantry shelves.' },
        { id: 'SEC-1-3', name: 'East Dining Pavilion', x: 53, y: 31, r: 11, quip: 'Arlene guards the two-tier dining counters above spinach spills.' },
        { id: 'SEC-1-4', name: 'Sunken Boiler Cellar', x: 31, y: 17, r: 13, quip: 'Steam rises over cellar voids leading toward the Oven Throne.' },
        { id: 'SEC-1-5', name: "Chef Jon's Oven Throne", x: 33.5, y: 8.5, r: 8, quip: 'Jon guards the golden lasagna pan at the altar!' }
      ];

      // 13. Guarantee 100% BFS Reachability across all wings & POIs
      const checkTargets = [
        odieSpot, arleneSpot, fork1Spot, fork2Spot, fork3Spot, bossSpot,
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
        name: 'Kitchen Foyer & Veranda',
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
        weaponDrops: preDroppedWeapons,
        lootDrops: [],
        splatDecals: [],
        torches: [
          { x: 28, y: 40 }, { x: 39, y: 40 },
          { x: 30, y: 14 }, { x: 37, y: 14 },
          { x: 28, y: 6 }, { x: 39, y: 6 }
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
