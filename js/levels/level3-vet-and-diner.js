/**
 * Level 3 (1991): The Vet Clinic & Irma's 3 AM Diner — Twin City Blocks & Alley Bridges
 * Dimensions: 74 x 62 = 4,588 cells (>14x old 18x18=324 rooms), carved from VOID = -1.
 */

(function (global) {
  global.LEVEL_DEFINITIONS = global.LEVEL_DEFINITIONS || {};

  global.LEVEL_DEFINITIONS[3] = {
    num: 3,
    build(levelMeta) {
      const W = 74;
      const H = 62;
      const rng = MazeBuilder.createRng(19913);
      const grid = MazeBuilder.createGrid(W, H, -1);

      // 1. WEST CITY BLOCK: Vet Clinic Reception + Braided Lab Wings + North Observation Deck
      MazeBuilder.carveRect(grid, 6, 40, 20, 15, 0);
      MazeBuilder.carveRect(grid, 9, 43, 4, 3, 1); // Waiting room planter bench
      MazeBuilder.carveRect(grid, 20, 43, 4, 3, 1);

      const clinicMask = (x, y) => {
        if (x >= 4 && x <= 28 && y >= 17 && y <= 40) return true;
        if (x >= 8 && x <= 28 && y >= 7 && y <= 17) return true;
        return false;
      };
      const labMaze = MazeBuilder.carveBraidedMaze(grid, 4, 7, 25, 33, {
        rng,
        cellSpan: 3,
        braidRatio: 0.36,
        insideMask: clinicMask,
        wallVal: 2
      });
      // Open clean doorway from Reception -> West Lab
      MazeBuilder.carveCorridor(grid, 15, 41, 15, 36, 1, 0);
      MazeBuilder.carveRect(grid, 13, 10, 8, 5, 0);
      MazeBuilder.carveRect(grid, 15, 11, 3, 2, 1);
      MazeBuilder.carveRect(grid, 16, 11, 2, 2, 6); // 2-tier Clinic Observation Platform

      // 2. THREE DRAMATIC 3 AM ALLEY ROOFTOP BRIDGES across VOID = -1 chasm (x: 29..45)
      // South Bridge (Gated by Q3-1 GATE-ALLEY)
      MazeBuilder.carveCorridor(grid, 25, 46, 46, 46, 1, 0);
      // Central Rooftop Fence Island Bridge (elevated Tier 1 stepping stones!)
      MazeBuilder.carveCorridor(grid, 27, 29, 46, 29, 1, 0);
      MazeBuilder.carveEllipse(grid, 36.5, 29.5, 4.2, 3.2, 0);
      MazeBuilder.carveRect(grid, 35, 28, 3, 2, 1);
      // North High Fire-Escape Bridge from Vet Overlook -> Exam Theater
      MazeBuilder.carveCorridor(grid, 27, 13, 47, 13, 1, 0);

      // 3. EAST CITY BLOCK: Irma's 3 AM Diner (SE) + Dr. Liz's Exam Theater (NE)
      MazeBuilder.carveEllipse(grid, 57, 44, 12.5, 11.5, 0); // Stepped Diner pavilion
      MazeBuilder.carveRect(grid, 49, 36, 5, 3, 1);
      MazeBuilder.carveRect(grid, 61, 36, 5, 3, 1);
      MazeBuilder.carveRect(grid, 62, 36, 2, 2, 6); // Diner 2-tier roof sign ledge!
      // Braided Alleyways inside Diner Back-Kitchen
      MazeBuilder.carveRect(grid, 47, 25, 21, 9, 0);
      MazeBuilder.carveCorridor(grid, 57, 34, 57, 21, 1, 0);

      // NE Exam Theater (Boss Arena)
      MazeBuilder.carveEllipse(grid, 57.5, 14.5, 10.5, 7.8, 0);
      MazeBuilder.carveRect(grid, 51, 11, 3, 2, 1);
      MazeBuilder.carveRect(grid, 61, 11, 3, 2, 1);
      MazeBuilder.carveRect(grid, 56, 18, 3, 2, 1);

      // 4. Exterior brick walls ONLY on building perimeters, keeping Alley Chasm Bridges cliff-open!
      const isAlleyBridgeZone = (x, y) => x >= 29 && x <= 44;
      MazeBuilder.wallExposedMask(grid, (x, y) => !isAlleyBridgeZone(x, y), 2);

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
      // Alley Gate seals West->East bridges until Q3-1 (3 Clipboards shredded)
      sealGateArea(30, 32, 44, 48, 'GATE-ALLEY');
      sealGateArea(30, 32, 27, 31, 'GATE-ALLEY');
      // Exam Gate seals Dr. Liz's North Exam Theater until Q3-2 (2 Diner Relays lit)
      sealGateArea(54, 60, 22, 24, 'GATE-EXAM');
      sealGateArea(45, 47, 11, 15, 'GATE-EXAM');

      // 6. Antiseptic & Grease Spill Hazards (type = 3)
      MazeBuilder.carveRect(grid, 18, 28, 2, 2, 3);
      MazeBuilder.carveRect(grid, 52, 45, 2, 2, 3);
      MazeBuilder.carveRect(grid, 62, 45, 2, 2, 3);

      // 7. Characters & Multi-Page Click-Through Dialogs
      const spawn = { x: 12.5, y: 49.5 };
      const jonSpot = findClearSpawnSpot(grid, 15.5, 45.5, [spawn]);
      const odieSpot = findClearSpawnSpot(grid, 36.5, 29.5, [spawn]);
      const arleneSpot = findClearSpawnSpot(grid, 57.5, 44.5, [spawn]);

      const npcs = [
        {
          id: 'NPC-JON-L3',
          name: 'Nervous Jon',
          role: 'Patient on Hold',
          spriteKey: 'jon',
          x: jonSpot.x,
          y: jonSpot.y,
          questId: 'Q3-1',
          lines: [
            "Garfield! Thank goodness! Dr. Liz locked the whole West Vet Clinic for Mandatory Shot & Scale Week!",
            "I came here with flowers for Liz, and instead Mutant Raisins chased me behind the planter bench!",
            "Shred 3 Medical Clipboard Terminals hidden through the Vet Lab maze so `GATE-ALLEY` lowers across the 3 AM Alley Bridges!"
          ],
          reminderLines: [
            "Find all 3 Medical Clipboards in the West Lab Wings and North Observation Deck to unlock GATE-ALLEY!"
          ],
          turnInLines: [
            "All 3 Clipboards shredded!! The 3 AM Alley Bridges to Irma's Diner are open — go find Arlene!"
          ],
          afterLines: [
            "Tell Liz I promise we'll eat celery... tomorrow. Maybe next Tuesday!"
          ]
        },
        {
          id: 'NPC-ODIE-L3',
          name: 'Odie',
          role: 'Alley Roof Lookout',
          spriteKey: 'odie',
          x: odieSpot.x,
          y: odieSpot.y,
          questId: '',
          lines: [
            "*barks softly across the midnight alleyway!* Arf! Look down at the neon diner rain below!",
            "Don't get clipped by those Mutant Raisin Spitters on the narrow bridges — Dodge Dash RIGHT through their red danger cones!",
            "Arlene is holding down Irma's Diner Booth just east of here!"
          ]
        },
        {
          id: 'NPC-ARLENE-L3',
          name: 'Arlene',
          role: 'Diner Booth Strategist',
          spriteKey: 'arlene',
          x: arleneSpot.x,
          y: arleneSpot.y,
          questId: 'Q3-2',
          lines: [
            "Evening, orange crush. Irma's coffee urns kept us awake, but Dr. Liz barricaded her Exam Theater up north.",
            "Two Neon Diner Relays in the diner wing power the magnetic lock on `GATE-EXAM`!",
            "Switch ON both Diner Neon Relays hidden near the Kitchen Pass and East Loading Platform so we can crash Dr. Liz's checkup!"
          ],
          reminderLines: [
            "Switch on both Diner Neon Relays in the East Diner Wing to unseal GATE-EXAM!"
          ],
          turnInLines: [
            "Neon Relays blazing! `GATE-EXAM` just dropped — head north and cancel Dr. Liz's thermometer checkup!"
          ],
          afterLines: [
            "Use the tier-1 counters in her Exam Theater to break line of sight during her Phase 3 shot volley!"
          ]
        }
      ];

      const quests = [
        {
          id: 'Q3-1',
          npcId: 'NPC-JON-L3',
          title: 'Shred 3 Clipboards',
          desc: 'Collect 3 Medical Clipboards hidden inside the West Vet Lab maze & deck.',
          kind: 'collect',
          target: 3,
          autoComplete: true,
          unlockGateId: 'GATE-ALLEY',
          xpReward: 165,
          rewardSummary: 'Unseals Alley Bridges & +165 XP'
        },
        {
          id: 'Q3-2',
          npcId: 'NPC-ARLENE-L3',
          title: 'Light 2 Diner Relays',
          desc: "Flip 2 Neon Diner Relays across Irma's 3 AM Diner Wing.",
          kind: 'collect',
          target: 2,
          autoComplete: true,
          unlockGateId: 'GATE-EXAM',
          xpReward: 185,
          rewardSummary: 'Unseals Exam Theater & +185 XP'
        },
        {
          id: 'Q3-3',
          npcId: '',
          title: 'Cancel the Checkup',
          desc: 'Outlast & defeat 3-Phase Dr. Liz Wilson in the NE Exam Theater.',
          kind: 'boss',
          target: 1,
          autoComplete: true,
          xpReward: 560,
          rewardSummary: 'Unlocks Ch.4 Eternal Monday & Epic Weapon'
        }
      ];

      // 8. Quest Relics (3 Clipboards West + 2 Relays East)
      const cb1 = labMaze.deadEnds[0]
        ? findClearSpawnSpot(grid, labMaze.deadEnds[0].x, labMaze.deadEnds[0].y)
        : findClearSpawnSpot(grid, 9.5, 29.5);
      const cb2 = findClearSpawnSpot(grid, 22.5, 22.5);
      const cb3 = findClearSpawnSpot(grid, 17.5, 11.5);
      const rl1 = findClearSpawnSpot(grid, 64.5, 42.5);
      const rl2 = findClearSpawnSpot(grid, 50.5, 28.5);

      const questProps = [
        { id: 'QP-CB-1', questId: 'Q3-1', name: 'Patient Clipboard A', icon: '📋', tag: 'CLIPBOARD-1', x: cb1.x, y: cb1.y, collected: false },
        { id: 'QP-CB-2', questId: 'Q3-1', name: 'Lab Clipboard B', icon: '📋', tag: 'CLIPBOARD-2', x: cb2.x, y: cb2.y, collected: false },
        { id: 'QP-CB-3', questId: 'Q3-1', name: 'Deck Clipboard C', icon: '📋', tag: 'CLIPBOARD-3', x: cb3.x, y: cb3.y, collected: false },
        { id: 'QP-RL-1', questId: 'Q3-2', name: 'East Neon Relay', icon: '⚡', tag: 'RELAY-1', x: rl1.x, y: rl1.y, collected: false },
        { id: 'QP-RL-2', questId: 'Q3-2', name: 'Kitchen Neon Relay', icon: '⚡', tag: 'RELAY-2', x: rl2.x, y: rl2.y, collected: false }
      ];

      // 9. Enemies across Clinic, Alley Bridges & Diner (20 hard mobs including Imps & Shield Knights)
      const enemies = [];
      const addMob = (kind, tx, ty, isElite = false) => {
        const s = findClearSpawnSpot(grid, tx, ty, [spawn]);
        const en = makeDungeonEnemy(kind, s.x, s.y, 3, s);
        if (isElite) {
          en.isElite = true;
          en.hp = Math.round(en.hp * 1.5);
          en.maxHp = en.hp;
          en.scale *= 1.18;
          en.name = `Elite ${en.name}`;
        }
        enemies.push(en);
      };

      addMob('raisin', 17.5, 38.5);
      addMob('raisin', 24.5, 31.5);
      addMob('raisin', 51.5, 42.5);
      addMob('raisin', 62.5, 41.5, true);
      addMob('spider', 10.5, 32.5);
      addMob('spider', 19.5, 24.5);
      addMob('spider', 13.5, 13.5);
      addMob('spider', 49.5, 33.5);
      addMob('mailman', 37.5, 46.5, true);
      addMob('mailman', 40.5, 29.5);
      addMob('mailman', 58.5, 49.5);
      addMob('scale', 11.5, 43.5);
      addMob('scale', 22.5, 45.5);
      addMob('scale', 55.5, 38.5);
      addMob('skeleton', 16.5, 20.5);
      addMob('skeleton', 57.5, 28.5, true);
      addMob('skeleton', 64.5, 47.5);
      addMob('imp', 24.5, 13.5);
      addMob('imp', 51.5, 26.5);
      addMob('imp', 62.5, 17.5, true);

      const bossSpot = findClearSpawnSpot(grid, 57.5, 14.5, [spawn]);
      const boss = makeDungeonBoss(levelMeta, bossSpot.x, bossSpot.y);

      const wpnSpot = findClearSpawnSpot(grid, 36.5, 28.5);
      const weaponDrops = [];
      if (typeof WeaponSystem !== 'undefined') {
        const w = WeaponSystem.rollWeaponDrop(3, 'Epic');
        weaponDrops.push({
          id: w.id, weaponObj: w, x: wpnSpot.x, y: wpnSpot.y, z: 0,
          vx: 0, vy: 0, vz: 0, bob: 0, collected: false, age: 1
        });
      }

      const mysteryBlocks = [
        { id: 'L3-M1', x: 10.5, y: 44.5, z: 34, used: false, bump: 0 },
        { id: 'L3-M2', x: 16.5, y: 11.5, z: 58, used: false, bump: 0 },
        { id: 'L3-M3', x: 36.5, y: 28.5, z: 34, used: false, bump: 0 },
        { id: 'L3-M4', x: 62.5, y: 36.5, z: 58, used: false, bump: 0 },
        { id: 'L3-M5', x: 52.5, y: 11.5, z: 34, used: false, bump: 0 }
      ];

      const props = [
        { kind: 'fridge', x: 8.5, y: 41.5 },
        { kind: 'stove', x: 65.5, y: 34.5 },
        { kind: 'crate_stack', x: 48.5, y: 49.5 },
        { kind: 'stove', x: 57.5, y: 9.5 }
      ];

      const sectors = [
        { id: 'SEC-3-1', name: 'Vet Clinic Waiting Room', x: 15, y: 47, r: 10, quip: 'Nervous Jon clutches wilted roses by the reception desk.' },
        { id: 'SEC-3-2', name: 'West Clinic Lab Maze', x: 16, y: 24, r: 13, quip: 'Flu-shot trays & mutant raisins lurk down every corridor.' },
        { id: 'SEC-3-3', name: '3 AM Rooftop Bridges', x: 36.5, y: 30, r: 10, quip: 'Neon alley rain mist rises beneath narrow plank bridges.' },
        { id: 'SEC-3-4', name: "Irma's 3 AM Diner", x: 57, y: 42, r: 12, quip: 'Checkerboard vinyl gleams while the jukebox hums.' },
        { id: 'SEC-3-5', name: "Dr. Liz's Exam Theater", x: 57.5, y: 14.5, r: 10, quip: 'Time for the Annual Checkup!' }
      ];

      const checkTargets = [
        jonSpot, odieSpot, arleneSpot, cb1, cb2, cb3, rl1, rl2, bossSpot,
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
        name: 'Vet Clinic Waiting Room',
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
          { x: 11, y: 42 }, { x: 20, y: 42 },
          { x: 36, y: 29 }, { x: 51, y: 38 },
          { x: 63, y: 38 }, { x: 57, y: 11 }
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
