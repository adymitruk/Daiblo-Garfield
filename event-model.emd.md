# EMD: Garfield Sanctuary of Lasagna

## Architectural Specs & 4-Era Campaign Lore

### Non-Square Dungeon Geometries (All >= 3,240 cells, >10x older 18x18=324 rooms)
- **Level 1 (`1980` — The Kitchen Siege: Jon's House & Lasagna Cellar):** `68x58` (`3,944` cells), Multi-Wing Cruciform Ranch House + Sunken Boiler Cellar + Outer Patio carved out of `-1` VOID.
  - **Story:** Jon confiscates the golden lasagna pan for Diet Week; Talking Bathroom Scales seize the pantry while cellar spiderlings guard the dumbwaiter.
  - **Characters & Click-Through Quests:** **Odie** (Foyer Crumb Tracker) & **Arlene** (Dining Balcony Strategist) guide Garfield through `Q1-1: Weigh-In Smashed`, `Q1-2: Three Silver Forks`, and `Q1-3: Oven Override` against 3-phase Boss **Jon Arbuckle**.
- **Level 2 (`1984` — Abu Dhabi Freight & Crate Fortress):** `72x64` (`4,608` cells), Crescent Harbor Pier + Jagged Cargo Bays + Spiral Crate Citadel over Conveyor Chasms (`-1` VOID) with diagonal plank bridges.
  - **Story:** Nermal bribes Mailman Herman to ship Garfield in a crate to Abu Dhabi; Odie stows away in Crate #7 while Binky distracts the cargo guards.
  - **Characters & Click-Through Quests:** **Arlene** (Pier), **Odie-in-Crate** (North Manifest Bay), & **Binky the Clown** (Stage Alcove) drive `Q2-1: Crack Crate #7`, `Q2-2: Air-Mail Intercept`, and `Q2-3: Return to Sender` vs. 3-phase Boss **Nermal**.
- **Level 3 (`1991` — The Vet Clinic & Irma's 3 AM Diner):** `74x62` (`4,588` cells), Twin Asymmetric City Blocks connected over Alley Chasms (`-1` VOID) by 3 narrow Fence/Rooftop Bridges & Two-Tier Fire Escapes.
  - **Story:** Dr. Liz Wilson declares a Mandatory Annual Checkup & Thermometer Lockdown; Nervous Jon waits by reception while Raisin Mutants guard the clinic wings.
  - **Characters & Click-Through Quests:** **Nervous Jon** (Lobby), **Odie** (Alley Fence Scout), & **Arlene** (Diner Booth) drive `Q3-1: Shred 3 Clipboards`, `Q3-2: Light 2 Diner Relays`, and `Q3-3: Cancel the Checkup` vs. 3-phase Boss **Dr. Liz**.
- **Level 4 (`1998` — The Eternal Monday Sanctum):** `78x68` (`5,304` cells), Shattered Gothic Cathedral + Floating Coffee-Abyss Islands + Concentric Clockwork Gear Rings above Boiling Decaf Void (`-1` VOID).
  - **Story:** Lord Monday freezes the calendar at 6:00 AM Forever and locks Jon in a Pendulum Cage; shadow imps and clockwork knights guard the snooze seals.
  - **Characters & Click-Through Quests:** **Odie** (Narthex), **Arlene** (Coffee Island), & **Imprisoned Jon** (East Clockwork Cell) drive `Q4-1: Shatter 3 Alarm Bells`, `Q4-2: Forge Brass Key & Free Jon`, and `Q4-3: Break Eternal Monday` vs. 3-phase Boss **Lord Monday**.

### Locomotion, Tactical Enemy AI & Weapon Roll Specs
- **Garfield Locomotion:** Smooth horizontal acceleration & velocity-damped inertia on turns (`turnDrag`), collision depenetration against walls/pillars/VOID/locked quest gates, 2-tier Z jumping (`z=0 -> z=26 -> z=52`), and invulnerability dodge-dash.
- **Enemy AI State Machine:** `PATROL` -> `AGGRO` -> `TELEGRAPH` (visible floor danger cone/ring, 550–800ms windup) -> `EXECUTE` (lunge charge / Acid Volley / Shield Guard) -> `RECOVER`. Bosses shift across 3 escalating phases (`70%`, `35%`).
- **Weapons with Random Buffs & Debuffs:** Enemies & boss chests roll 10 unique weapons paired with random Buff + Debuff modifiers (`dmgMult`, `speedMult`, `rangeBonus`, `dashCdMult`, `hpDrainPerHit`, `lifesteal`, `slowAura`, `glassCannon`).

---

**USRs:** Garfield Action (Dungeon UI), Garfield Progress (Growth UI), Jon (Upgrade Shop UI), System (Automation)
**SVCs:** DungeonRun, Locomotion, QuestsAndDialog, CombatAndWorld, ArmoryAndLoot, CharacterGrowth, SanctuaryMeta, Persistence

**COMs:**
- COM Start Run
  - properties: runId=RUN-1, levelNum=1, levelTitle=The Kitchen Siege, comicYear=1980, mazeShape=Multi-Wing House (68x58), loreSynopsis=Diet week begins as talking scales occupy the pantry, startingSector=Kitchen Foyer
- COM Explore Sector
  - properties: runId=RUN-1, sectorId=SEC-2, sectorName=Pantry Labyrinth, sectorQuip=Stale croutons echo down the cellar vents, revealedTiles=240
- COM Steer Garfield
  - properties: moveId=MV-1, runId=RUN-1, moveInputX=0.85, moveInputY=-0.52, turnDrag=0.14, surfaceFloorZ=0
- COM Jump Platform
  - properties: jumpId=JMP-1, runId=RUN-1, tierFromZ=0, tierToZ=26, jumpVelZ=7.8
- COM Dash Across Gap
  - properties: dashId=DSH-1, runId=RUN-1, dashDirX=1.0, dashDirY=0.0, invulnMs=220
- COM Advance NPC Dialog
  - properties: dialogStepId=DLG-1, runId=RUN-1, npcId=NPC-ODIE, npcName=Odie, npcRole=Crumb Tracker, pageNum=1, lineText=Arf! The talking scales locked the lasagna pan in the cellar!
- COM Accept Level Quest
  - properties: questId=Q1-1, runId=RUN-1, npcId=NPC-ODIE, questTitle=Weigh-In Smashed, objectiveTarget=4, rewardSummary=Pantry Keycard & +80 XP
- COM Record Quest Progress
  - properties: progressId=PRG-1, questId=Q1-1, progressVal=4, propTag=SCALE-GEAR
- COM Complete Quest
  - properties: completionId=CMP-1, questId=Q1-1, gateId=GATE-PANTRY, unlockKey=PANTRY-SIGIL
- COM Unlock Maze Gate
  - properties: unlockId=ULK-1, runId=RUN-1, gateId=GATE-PANTRY, unlockReason=Quest Q1-1 Completed
- COM Spawn Maze Enemy
  - properties: enemyId=EN-1, sectorId=SEC-2, enemyName=Talking Scale, archetype=Charger, baseHp=95, aiBehavior=PATROL_TELEGRAPH_LUNGE
- COM Telegraph Enemy Attack
  - properties: teleId=TEL-1, enemyId=EN-1, aiMode=TELEGRAPH, windupMs=650, strikeShape=ChargeLine
- COM Defeat Enemy
  - properties: killId=KILL-1, runId=RUN-1, enemyId=EN-1, xpAwarded=45, coinsDropped=15
- COM Smash Mystery Block
  - properties: smashId=SMSH-1, runId=RUN-1, blockId=BLK-1, lootName=Hot Tray of Lasagna, coinsDropped=20
- COM Defeat Level Boss
  - properties: bossKillId=BK-1, runId=RUN-1, bossId=BOSS-1, chapterCleared=1, bossName=Jon Arbuckle, bossPhase=3, xpAwarded=280, coinsDropped=140
- COM Drop Rolled Weapon
  - properties: weaponId=WPN-7, runId=RUN-1, weaponName=Cast-Iron Lasagna Pan, rarity=Rare, dmgMult=1.35, buffName=+35% Garlic Slow Aura, debuffName=-12% Walk Speed
- COM Equip Weapon
  - properties: equipId=EQ-1, weaponId=WPN-7, runId=RUN-1, slotName=MainPaw
- COM Grant Combat XP
  - properties: xpEventId=XP-1, runId=RUN-1, xpGranted=325
- COM Select Run Perk
  - properties: perkPickId=PK-1, runId=RUN-1, perkName=Extra Mozzarella Shield, perkBonus=+35 Max HP & Heal
- COM End Run
  - properties: runEndId=END-1, runId=RUN-1, outcome=DEFEAT, finalCoins=175
- COM Deposit Lasagna Coins
  - properties: depositId=DEP-1, runId=RUN-1, finalCoins=175
- COM Purchase Permanent Upgrade
  - properties: purchaseId=PUR-1, upgradeId=razorClaws, upgradeName=Razor Claws, newRank=1, coinCost=50
  - fails: ERR Insufficient Lasagna Coins
- COM Unlock Chapter
  - properties: unlockEvtId=CHP-2, chapterCleared=1, nextChapter=2
- COM Flush Event Batch
  - properties: batchId=B-1, seqSpan=1-4

**EVTs:**
- EVT Run Started (DungeonRun)
  - properties: runId=RUN-1, levelNum=1, levelTitle=The Kitchen Siege, comicYear=1980, mazeShape=Multi-Wing House (68x58), loreSynopsis=Diet week begins as talking scales occupy the pantry, startingSector=Kitchen Foyer
- EVT Sector Explored (DungeonRun)
  - properties: sectorId=SEC-2, runId=RUN-1, sectorName=Pantry Labyrinth, sectorQuip=Stale croutons echo down the cellar vents, revealedTiles=240
- EVT Garfield Steered (Locomotion)
  - properties: moveId=MV-1, runId=RUN-1, moveInputX=0.85, moveInputY=-0.52, turnDrag=0.14, surfaceFloorZ=0
- EVT Garfield Jumped (Locomotion)
  - properties: jumpId=JMP-1, runId=RUN-1, tierFromZ=0, tierToZ=26, jumpVelZ=7.8
- EVT Garfield Dashed (Locomotion)
  - properties: dashId=DSH-1, runId=RUN-1, dashDirX=1.0, dashDirY=0.0, invulnMs=220
- EVT NPC Dialog Advanced (QuestsAndDialog)
  - properties: dialogStepId=DLG-1, runId=RUN-1, npcId=NPC-ODIE, npcName=Odie, npcRole=Crumb Tracker, pageNum=1, lineText=Arf! The talking scales locked the lasagna pan in the cellar!
- EVT Quest Accepted (QuestsAndDialog)
  - properties: questId=Q1-1, runId=RUN-1, npcId=NPC-ODIE, questTitle=Weigh-In Smashed, objectiveTarget=4, rewardSummary=Pantry Keycard & +80 XP
- EVT Quest Progressed (QuestsAndDialog)
  - properties: progressId=PRG-1, questId=Q1-1, progressVal=4, propTag=SCALE-GEAR
- EVT Quest Completed (QuestsAndDialog)
  - properties: completionId=CMP-1, questId=Q1-1, gateId=GATE-PANTRY, unlockKey=PANTRY-SIGIL
- EVT Maze Gate Unlocked (QuestsAndDialog)
  - properties: unlockId=ULK-1, runId=RUN-1, gateId=GATE-PANTRY, unlockReason=Quest Q1-1 Completed
- EVT Enemy Spawned (CombatAndWorld)
  - properties: enemyId=EN-1, sectorId=SEC-2, enemyName=Talking Scale, archetype=Charger, baseHp=95, aiBehavior=PATROL_TELEGRAPH_LUNGE
- EVT Enemy Attack Telegraphed (CombatAndWorld)
  - properties: teleId=TEL-1, enemyId=EN-1, aiMode=TELEGRAPH, windupMs=650, strikeShape=ChargeLine
- EVT Enemy Defeated (CombatAndWorld)
  - properties: killId=KILL-1, runId=RUN-1, enemyId=EN-1, xpAwarded=45, coinsDropped=15
- EVT Mystery Block Smashed (CombatAndWorld)
  - properties: smashId=SMSH-1, runId=RUN-1, blockId=BLK-1, lootName=Hot Tray of Lasagna, coinsDropped=20
- EVT Boss Defeated (CombatAndWorld)
  - properties: bossKillId=BK-1, runId=RUN-1, bossId=BOSS-1, chapterCleared=1, bossName=Jon Arbuckle, bossPhase=3, xpAwarded=280, coinsDropped=140
- EVT Weapon Dropped (ArmoryAndLoot)
  - properties: weaponId=WPN-7, runId=RUN-1, weaponName=Cast-Iron Lasagna Pan, rarity=Rare, dmgMult=1.35, buffName=+35% Garlic Slow Aura, debuffName=-12% Walk Speed
- EVT Weapon Equipped (ArmoryAndLoot)
  - properties: equipId=EQ-1, weaponId=WPN-7, runId=RUN-1, slotName=MainPaw
- EVT XP Granted (CharacterGrowth)
  - properties: xpEventId=XP-1, runId=RUN-1, xpGranted=325
- EVT Run Perk Selected (CharacterGrowth)
  - properties: perkPickId=PK-1, runId=RUN-1, perkName=Extra Mozzarella Shield, perkBonus=+35 Max HP & Heal
- EVT Run Ended (DungeonRun)
  - properties: runEndId=END-1, runId=RUN-1, outcome=DEFEAT, finalCoins=175
- EVT Lasagna Coins Deposited (SanctuaryMeta)
  - properties: depositId=DEP-1, runId=RUN-1, finalCoins=175
- EVT Permanent Upgrade Purchased (SanctuaryMeta)
  - properties: purchaseId=PUR-1, upgradeId=razorClaws, upgradeName=Razor Claws, newRank=1, coinCost=50
- EVT Chapter Unlocked (SanctuaryMeta)
  - properties: unlockEvtId=CHP-2, chapterCleared=1, nextChapter=2
- EVT Event Batch Flushed (Persistence)
  - properties: batchId=B-1, seqSpan=1-4

**RMOs:**
- RMO Active Maze Map (DungeonRun)
  - properties: runId=RUN-1, levelNum=1, levelTitle=The Kitchen Siege, mazeShape=Multi-Wing House (68x58), startingSector=Kitchen Foyer, loreSynopsis=Diet week begins as talking scales occupy the pantry
  - from: EVT Run Started
- RMO Comic Story Banner (DungeonRun)
  - properties: runId=RUN-1, levelTitle=The Kitchen Siege, comicYear=1980, sectorName=Pantry Labyrinth, activeBeat=Stale croutons echo down the cellar vents
  - from: EVT Run Started, EVT Sector Explored
- RMO Garfield Physics Pose (Locomotion)
  - properties: runId=RUN-1, inertiaVec=0.85,-0.52 (0.14), tierToZ=26, invulnMs=220
  - from: EVT Garfield Steered, EVT Garfield Jumped, EVT Garfield Dashed
- RMO Quest & Dialog Tracker (QuestsAndDialog)
  - properties: runId=RUN-1, npcName=Odie, lineText=Arf! The talking scales locked the lasagna pan in the cellar!, questTitle=Weigh-In Smashed, goalSummary=4 / 4, gateId=GATE-PANTRY, rewardSummary=Pantry Keycard & +80 XP
  - from: EVT NPC Dialog Advanced, EVT Quest Accepted, EVT Quest Progressed, EVT Quest Completed, EVT Maze Gate Unlocked
- RMO Sector Encounter TODO (DungeonRun)
  - collections: Sector Encounter TODO [sectorId, runId, sectorName]
  - from: EVT Sector Explored
  - to: PRO Spawn Maze Enemies
- RMO Combat & AI HUD (CombatAndWorld)
  - properties: runId=RUN-1, bossName=Jon Arbuckle, aiMode=TELEGRAPH, strikeShape=ChargeLine, lootName=Hot Tray of Lasagna, runCoins=175, enemiesDefeated=1
  - from: EVT Enemy Spawned, EVT Enemy Attack Telegraphed, EVT Enemy Defeated, EVT Mystery Block Smashed, EVT Boss Defeated
- RMO Weapon Drop TODO (CombatAndWorld)
  - collections: Weapon Drop TODO [runId, enemyId, bossId]
  - from: EVT Enemy Defeated, EVT Boss Defeated
  - to: PRO Roll Weapon Drop
- RMO Active Armory Loadout (ArmoryAndLoot)
  - properties: runId=RUN-1, weaponName=Cast-Iron Lasagna Pan, rarity=Rare, dmgMult=1.35, buffName=+35% Garlic Slow Aura, debuffName=-12% Walk Speed, slotName=MainPaw
  - from: EVT Weapon Dropped, EVT Weapon Equipped
- RMO Combat XP TODO (CombatAndWorld)
  - collections: Combat XP TODO [runId, xpGranted]
  - from: EVT Enemy Defeated, EVT Boss Defeated
  - to: PRO Award Combat XP
- RMO Level-Up Perk Draft (CharacterGrowth)
  - properties: runId=RUN-1, xpGranted=325, heroLevel=2
  - from: EVT XP Granted
- RMO Active Build Stats (CharacterGrowth)
  - properties: runId=RUN-1, heroLevel=2, perkName=Extra Mozzarella Shield, perkBonus=+35 Max HP & Heal
  - from: EVT XP Granted, EVT Run Perk Selected
- RMO Coin Deposit TODO (DungeonRun)
  - collections: Coin Deposit TODO [runId, finalCoins]
  - from: EVT Run Ended
  - to: PRO Deposit Lasagna Coins
- RMO Upgrade Shop Catalog (SanctuaryMeta)
  - properties: bankedCoins=175
  - from: EVT Lasagna Coins Deposited
- RMO Sanctuary Meta Profile (SanctuaryMeta)
  - properties: bankedCoins=125, upgradeName=Razor Claws, newRank=1
  - from: EVT Lasagna Coins Deposited, EVT Permanent Upgrade Purchased
- RMO Chapter Unlock TODO (CombatAndWorld)
  - collections: Chapter Unlock TODO [chapterCleared, nextChapter]
  - from: EVT Boss Defeated
  - to: PRO Unlock Next Chapter
- RMO Chapter Select Banner (SanctuaryMeta)
  - properties: nextChapter=2
  - from: EVT Chapter Unlocked
- RMO Pending Event Batch TODO (SanctuaryMeta)
  - collections: Pending Event Batch TODO [batchId, seqSpan]
  - from: EVT Lasagna Coins Deposited, EVT Permanent Upgrade Purchased
  - to: PRO Flush Event Batch
- RMO Storage Sync Status (Persistence)
  - properties: batchId=B-1, syncedLabel=4 Events Synced
  - from: EVT Event Batch Flushed

**WFLs:**
- WFL1 Explore 4 Comic Eras and Non-Square Maze Dungeons (SLC1.1..SLC1.4)
- WFL2 Navigate Maze with Inertia, 2-Tier Jumps, and Dash (SLC2.1..SLC2.4)
- WFL3 Talk with Characters, Complete Quests, and Unlock Maze Gates (SLC3.1..SLC3.6)
- WFL4 Spawn Enemies, Execute Tactical AI, and Defeat Bosses (SLC4.1..SLC4.7)
- WFL5 Roll Weapons with Random Buffs & Debuffs and Equip (SLC5.1..SLC5.4)
- WFL6 Level Up and Draft In-Run Perks (SLC6.1..SLC6.5)
- WFL7 End Run, Bank Coins, Buy Upgrades, and Unlock Chapters (SLC7.1..SLC7.10)
- WFL8 Persist Events to IndexedDB Batches (SLC8.1..SLC8.3)

**MAPs:**
- MAP Latest Story Beat: loreSynopsis, sectorQuip → activeBeat, on SLC1.4 / RMO Comic Story Banner
- MAP Inertia Velocity: moveInputX, moveInputY, turnDrag → inertiaVec, on SLC2.4 / RMO Garfield Physics Pose
- MAP Quest Progress Summary: objectiveTarget, progressVal → goalSummary, on SLC3.6 / RMO Quest & Dialog Tracker
- MAP Total Run Coins: coinsDropped → runCoins, on SLC4.7 / RMO Combat & AI HUD
- MAP Total Run Kills: enemyId → enemiesDefeated, on SLC4.7 / RMO Combat & AI HUD
- MAP Sum Combat XP: xpAwarded → xpGranted, on SLC6.1 / RMO Combat XP TODO
- MAP Hero Level: xpGranted → heroLevel, on SLC6.3 / RMO Level-Up Perk Draft
- MAP Hero Level: xpGranted → heroLevel, on SLC6.5 / RMO Active Build Stats
- MAP Sum Banked Coins: finalCoins → bankedCoins, on SLC7.4 / RMO Upgrade Shop Catalog
- MAP Net Coin Vault: finalCoins, coinCost → bankedCoins, on SLC7.7 / RMO Sanctuary Meta Profile
- MAP Next Chapter: chapterCleared → nextChapter, on SLC7.8 / RMO Chapter Unlock TODO
- MAP Assign Batch Window: depositId, purchaseId → batchId, seqSpan, on SLC8.1 / RMO Pending Event Batch TODO
- MAP Derive Synced Count: seqSpan → syncedLabel, on SLC8.3 / RMO Storage Sync Status

**ERRs:**
- ERR Insufficient Lasagna Coins, on SLC7.5 COM Purchase Permanent Upgrade (coinCost=400, message=Not enough Lasagna Coins!) → SCR Insufficient Coins Toast

**Diagram:**
| | SLC1.1 | SLC1.2 | SLC1.3 | SLC1.4 | SLC2.1 | SLC2.2 | SLC2.3 | SLC2.4 | SLC3.1 | SLC3.2 | SLC3.3 | SLC3.4 | SLC3.5 | SLC3.6 | SLC4.1 | SLC4.2 | SLC4.3 | SLC4.4 | SLC4.5 | SLC4.6 | SLC4.7 | SLC5.1 | SLC5.2 | SLC5.3 | SLC5.4 | SLC6.1 | SLC6.2 | SLC6.3 | SLC6.4 | SLC6.5 | SLC7.1 | SLC7.2 | SLC7.3 | SLC7.4 | SLC7.5 | SLC7.6 | SLC7.7 | SLC7.8 | SLC7.9 | SLC7.10 | SLC8.1 | SLC8.2 | SLC8.3 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **WFL** | WFL1 Explore 4 Comic Eras and Non-Square Maze Dungeons | WFL1 | WFL1 | WFL1 | WFL2 Navigate Maze with Inertia, 2-Tier Jumps, and Dash | WFL2 | WFL2 | WFL2 | WFL3 Talk with Characters, Complete Quests, and Unlock Maze Gates | WFL3 | WFL3 | WFL3 | WFL3 | WFL3 | WFL4 Spawn Enemies, Execute Tactical AI, and Defeat Bosses | WFL4 | WFL4 | WFL4 | WFL4 | WFL4 | WFL4 | WFL5 Roll Weapons with Random Buffs & Debuffs and Equip | WFL5 | WFL5 | WFL5 | WFL6 Level Up and Draft In-Run Perks | WFL6 | WFL6 | WFL6 | WFL6 | WFL7 End Run, Bank Coins, Buy Upgrades, and Unlock Chapters | WFL7 | WFL7 | WFL7 | WFL7 | WFL7 | WFL7 | WFL7 | WFL7 | WFL7 | WFL8 Persist Events to IndexedDB Batches | WFL8 | WFL8 |
| **UBA: Garfield Action (Dungeon UI)** | SCR Chapter Launch Screen | SCR Maze Viewport & Fog Minimap | SCR Maze Doorway & Sector | SCR 1980-1998 Story Banner | SCR Maze Viewport Controls | SCR Platform Jump Action | SCR Dodge Dash Action | SCR Isometric Hero Pose Overlay | SCR NPC Talk Prompt | SCR Quest Acceptance Card | SCR Quest Progress Toast | SCR Quest Turn-In Modal | SCR Maze Gate Seal | SCR HUD Quest Tracker & Dialog Modal | | | SCR Enemy AI Telegraph Ring | SCR Combat Arena | SCR Mystery Block Jump | SCR Boss Throne Arena | SCR Diablo Globes & Boss Bar | | | SCR Armory Weapon Pickup & Swap | SCR HUD Equipped Weapon Slot | | | | | | SCR Defeat Summary Modal | | | | | | | | | | | | SCR HUD IndexedDB Sync Badge |
| **UBA: Garfield Progress (Growth UI)** | | | | | | | | | | | | | | | | | | | | | | | | | | | | SCR Level-Up Perk Modal | SCR Level-Up Perk Modal | SCR Level-Up Perk Modal | | | | | | | | | | | | | |
| **UBA: Jon (Upgrade Shop UI)** | | | | | | | | | | | | | | | | | | | | | | | | | | | | | | | | | | SCR Sanctuary Shop Modal | SCR Sanctuary Shop Modal, SCR Insufficient Coins Toast | SCR Sanctuary Shop Modal | SCR Sanctuary Meta Profile | | | SCR Chapter Select Grid | | | |
| **UBA: System (Automation)** | | | | | | | | | | | | | | | PRO Spawn Maze Enemies | PRO Spawn Maze Enemies | | | | | | PRO Roll Weapon Drop | PRO Roll Weapon Drop | | | PRO Award Combat XP | PRO Award Combat XP | | | | | PRO Deposit Lasagna Coins | PRO Deposit Lasagna Coins | | | | | PRO Unlock Next Chapter | PRO Unlock Next Chapter | | PRO Flush Event Batch | PRO Flush Event Batch | |
| **MBA** | COM Start Run | RMO Active Maze Map | COM Explore Sector | RMO Comic Story Banner | COM Steer Garfield | COM Jump Platform | COM Dash Across Gap | RMO Garfield Physics Pose | COM Advance NPC Dialog | COM Accept Level Quest | COM Record Quest Progress | COM Complete Quest | COM Unlock Maze Gate | RMO Quest & Dialog Tracker | RMO Sector Encounter TODO | COM Spawn Maze Enemy | COM Telegraph Enemy Attack | COM Defeat Enemy | COM Smash Mystery Block | COM Defeat Level Boss | RMO Combat & AI HUD | RMO Weapon Drop TODO | COM Drop Rolled Weapon | COM Equip Weapon | RMO Active Armory Loadout | RMO Combat XP TODO | COM Grant Combat XP | RMO Level-Up Perk Draft | COM Select Run Perk | RMO Active Build Stats | COM End Run | RMO Coin Deposit TODO | COM Deposit Lasagna Coins | RMO Upgrade Shop Catalog | COM Purchase Permanent Upgrade | COM Purchase Permanent Upgrade | RMO Sanctuary Meta Profile | RMO Chapter Unlock TODO | COM Unlock Chapter | RMO Chapter Select Banner | RMO Pending Event Batch TODO | COM Flush Event Batch | RMO Storage Sync Status |
| **LBA: DungeonRun** | EVT Run Started | | EVT Sector Explored | | | | | | | | | | | | | | | | | | | | | | | | | | | | EVT Run Ended | | | | | | | | | | | | |
| **LBA: Locomotion** | | | | | EVT Garfield Steered | EVT Garfield Jumped | EVT Garfield Dashed | | | | | | | | | | | | | | | | | | | | | | | | | | | | | | | | | | | | |
| **LBA: QuestsAndDialog** | | | | | | | | | EVT NPC Dialog Advanced | EVT Quest Accepted | EVT Quest Progressed | EVT Quest Completed | EVT Maze Gate Unlocked | | | | | | | | | | | | | | | | | | | | | | | | | | | | | | |
| **LBA: CombatAndWorld** | | | | | | | | | | | | | | | | EVT Enemy Spawned | EVT Enemy Attack Telegraphed | EVT Enemy Defeated | EVT Mystery Block Smashed | EVT Boss Defeated | | | | | | | | | | | | | | | | | | | | | | | |
| **LBA: ArmoryAndLoot** | | | | | | | | | | | | | | | | | | | | | | | EVT Weapon Dropped | EVT Weapon Equipped | | | | | | | | | | | | | | | | | | | |
| **LBA: CharacterGrowth** | | | | | | | | | | | | | | | | | | | | | | | | | | | EVT XP Granted | | EVT Run Perk Selected | | | | | | | | | | | | | | |
| **LBA: SanctuaryMeta** | | | | | | | | | | | | | | | | | | | | | | | | | | | | | | | | | EVT Lasagna Coins Deposited | | | EVT Permanent Upgrade Purchased | | | EVT Chapter Unlocked | | | | |
| **LBA: Persistence** | | | | | | | | | | | | | | | | | | | | | | | | | | | | | | | | | | | | | | | | | | EVT Event Batch Flushed | |
| **GWT** | GWT Start Run | EMD Active Maze Map | GWT Explore Sector | EMD Comic Story Banner | GWT Steer | GWT Jump | GWT Dash | EMD Physics Pose | GWT Dialog | GWT Accept Quest | GWT Progress Quest | GWT Complete Quest | GWT Unlock Gate | EMD Quest Tracker | EMD Sector Encounter TODO | GWT Spawn Enemy | GWT Telegraph | GWT Defeat Enemy | GWT Smash Block | GWT Defeat Boss | EMD Combat HUD | EMD Weapon Drop TODO | GWT Roll Weapon | GWT Equip Weapon | EMD Armory Loadout | EMD Combat XP TODO | GWT Grant XP | EMD Level-Up Draft | GWT Select Perk | EMD Active Build | GWT End Run | EMD Deposit TODO | GWT Deposit Coins | EMD Shop Catalog | GWT Insufficient Coins | GWT Purchase Upgrade | EMD Meta Profile | EMD Unlock TODO | GWT Unlock Chapter | EMD Chapter Select | EMD Batch TODO | GWT Flush Batch | EMD Storage Sync |

**Slice types:**
SLC1.1: com, SLC1.2: rmo, SLC1.3: com, SLC1.4: rmo,
SLC2.1: com, SLC2.2: com, SLC2.3: com, SLC2.4: rmo,
SLC3.1: com, SLC3.2: com, SLC3.3: com, SLC3.4: com, SLC3.5: com, SLC3.6: rmo,
SLC4.1: rmo, SLC4.2: com, SLC4.3: com, SLC4.4: com, SLC4.5: com, SLC4.6: com, SLC4.7: rmo,
SLC5.1: rmo, SLC5.2: com, SLC5.3: com, SLC5.4: rmo,
SLC6.1: rmo, SLC6.2: com, SLC6.3: rmo, SLC6.4: com, SLC6.5: rmo,
SLC7.1: com, SLC7.2: rmo, SLC7.3: com, SLC7.4: rmo, SLC7.5: com, SLC7.6: com, SLC7.7: rmo, SLC7.8: rmo, SLC7.9: com, SLC7.10: rmo,
SLC8.1: rmo, SLC8.2: com, SLC8.3: rmo

**Arrows between SLCs:**
- EVT Run Started (SLC1.1) → RMO Active Maze Map (SLC1.2)
- EVT Run Started (SLC1.1) → MAP Latest Story Beat → RMO Comic Story Banner (SLC1.4)
- EVT Sector Explored (SLC1.3) → MAP Latest Story Beat → RMO Comic Story Banner (SLC1.4)
- EVT Garfield Steered (SLC2.1) → MAP Inertia Velocity → RMO Garfield Physics Pose (SLC2.4)
- EVT Garfield Jumped (SLC2.2) → RMO Garfield Physics Pose (SLC2.4)
- EVT Garfield Dashed (SLC2.3) → RMO Garfield Physics Pose (SLC2.4)
- EVT NPC Dialog Advanced (SLC3.1) → RMO Quest & Dialog Tracker (SLC3.6)
- EVT Quest Accepted (SLC3.2) → RMO Quest & Dialog Tracker (SLC3.6)
- EVT Quest Progressed (SLC3.3) → RMO Quest & Dialog Tracker (SLC3.6)
- EVT Quest Completed (SLC3.4) → RMO Quest & Dialog Tracker (SLC3.6)
- EVT Maze Gate Unlocked (SLC3.5) → RMO Quest & Dialog Tracker (SLC3.6)
- EVT Sector Explored (SLC1.3) → RMO Sector Encounter TODO (SLC4.1)
- EVT Enemy Spawned (SLC4.2) → RMO Combat & AI HUD (SLC4.7)
- EVT Enemy Attack Telegraphed (SLC4.3) → RMO Combat & AI HUD (SLC4.7)
- EVT Enemy Defeated (SLC4.4) → RMO Combat & AI HUD (SLC4.7)
- EVT Mystery Block Smashed (SLC4.5) → RMO Combat & AI HUD (SLC4.7)
- EVT Boss Defeated (SLC4.6) → RMO Combat & AI HUD (SLC4.7)
- EVT Enemy Defeated (SLC4.4) → RMO Weapon Drop TODO (SLC5.1)
- EVT Boss Defeated (SLC4.6) → RMO Weapon Drop TODO (SLC5.1)
- EVT Weapon Dropped (SLC5.2) → RMO Active Armory Loadout (SLC5.4)
- EVT Weapon Equipped (SLC5.3) → RMO Active Armory Loadout (SLC5.4)
- EVT Enemy Defeated (SLC4.4) → RMO Combat XP TODO (SLC6.1)
- EVT Boss Defeated (SLC4.6) → RMO Combat XP TODO (SLC6.1)
- EVT XP Granted (SLC6.2) → RMO Level-Up Perk Draft (SLC6.3)
- EVT XP Granted (SLC6.2) → RMO Active Build Stats (SLC6.5)
- EVT Run Perk Selected (SLC6.4) → RMO Active Build Stats (SLC6.5)
- EVT Run Ended (SLC7.1) → RMO Coin Deposit TODO (SLC7.2)
- EVT Lasagna Coins Deposited (SLC7.3) → RMO Upgrade Shop Catalog (SLC7.4)
- EVT Lasagna Coins Deposited (SLC7.3) → RMO Sanctuary Meta Profile (SLC7.7)
- EVT Permanent Upgrade Purchased (SLC7.6) → RMO Sanctuary Meta Profile (SLC7.7)
- EVT Boss Defeated (SLC4.6) → RMO Chapter Unlock TODO (SLC7.8)
- EVT Chapter Unlocked (SLC7.9) → RMO Chapter Select Banner (SLC7.10)
- EVT Lasagna Coins Deposited (SLC7.3) → RMO Pending Event Batch TODO (SLC8.1)
- EVT Permanent Upgrade Purchased (SLC7.6) → RMO Pending Event Batch TODO (SLC8.1)
- EVT Event Batch Flushed (SLC8.2) → RMO Storage Sync Status (SLC8.3)

**Properties:**

**WFL1**
**SLC1.1** (com)
- SCR Chapter Launch Screen (Garfield Action (Dungeon UI)):
  - heading Enter the Catacombs
  - dropdown Starting Level (levelNum) = 1
  - label Chapter (levelTitle) = The Kitchen Siege
  - label Year (comicYear) = 1980
  - label Geometry (mazeShape) = Multi-Wing House (68x58)
  - label Lore (loreSynopsis) = Diet week begins as talking scales occupy the pantry
  - label Sector (startingSector) = Kitchen Foyer
  - button Enter Catacombs → COM Start Run
- COM Start Run: runId=RUN-1, levelNum=1, levelTitle=The Kitchen Siege, comicYear=1980, mazeShape=Multi-Wing House (68x58), loreSynopsis=Diet week begins as talking scales occupy the pantry, startingSector=Kitchen Foyer
- EVT Run Started (DungeonRun): runId=RUN-1, levelNum=1, levelTitle=The Kitchen Siege, comicYear=1980, mazeShape=Multi-Wing House (68x58), loreSynopsis=Diet week begins as talking scales occupy the pantry, startingSector=Kitchen Foyer

**SLC1.2** (rmo)
- RMO Active Maze Map (DungeonRun): runId=RUN-1, levelNum=1, levelTitle=The Kitchen Siege, mazeShape=Multi-Wing House (68x58), startingSector=Kitchen Foyer, loreSynopsis=Diet week begins as talking scales occupy the pantry
- SCR Maze Viewport & Fog Minimap (Garfield Action (Dungeon UI)):
  - heading Active Maze Minimap
  - label Level (levelNum) = 1
  - label Chapter (levelTitle) = The Kitchen Siege
  - label Geometry (mazeShape) = Multi-Wing House (68x58)
  - label Location (startingSector) = Kitchen Foyer
- EMD GWT timeline (Active Maze Map):
  - RMO Active Maze Map: (empty)
  - EVT Run Started: runId=RUN-1, levelNum=1, levelTitle=The Kitchen Siege, comicYear=1980, mazeShape=Multi-Wing House (68x58), loreSynopsis=Diet week begins as talking scales occupy the pantry, startingSector=Kitchen Foyer
  - RMO Active Maze Map: runId=RUN-1, levelNum=1, levelTitle=The Kitchen Siege, mazeShape=Multi-Wing House (68x58), startingSector=Kitchen Foyer, loreSynopsis=Diet week begins as talking scales occupy the pantry

**SLC1.3** (com)
- SCR Maze Doorway & Sector (Garfield Action (Dungeon UI)):
  - heading Sector Passage
  - label Sector (sectorName) = Pantry Labyrinth
  - label Quip (sectorQuip) = Stale croutons echo down the cellar vents
  - label Fog Revealed (revealedTiles) = 240
  - button Cross Sector → COM Explore Sector
- COM Explore Sector: runId=RUN-1, sectorId=SEC-2, sectorName=Pantry Labyrinth, sectorQuip=Stale croutons echo down the cellar vents, revealedTiles=240
- EVT Sector Explored (DungeonRun): sectorId=SEC-2, runId=RUN-1, sectorName=Pantry Labyrinth, sectorQuip=Stale croutons echo down the cellar vents, revealedTiles=240

**SLC1.4** (rmo)
- RMO Comic Story Banner (DungeonRun): runId=RUN-1, levelTitle=The Kitchen Siege, comicYear=1980, sectorName=Pantry Labyrinth, activeBeat=Stale croutons echo down the cellar vents
- MAP Latest Story Beat: loreSynopsis, sectorQuip → activeBeat
- SCR 1980-1998 Story Banner (Garfield Action (Dungeon UI)):
  - heading Comic Strip Chronicle
  - label Chapter (levelTitle) = The Kitchen Siege
  - label Year (comicYear) = 1980
  - label Sector (sectorName) = Pantry Labyrinth
  - label Strip Caption (activeBeat) = Stale croutons echo down the cellar vents
- EMD GWT timeline (Comic Story Banner):
  - RMO Comic Story Banner: (empty)
  - EVT Run Started: runId=RUN-1, levelNum=1, levelTitle=The Kitchen Siege, comicYear=1980, mazeShape=Multi-Wing House (68x58), loreSynopsis=Diet week begins as talking scales occupy the pantry, startingSector=Kitchen Foyer
  - RMO Comic Story Banner: runId=RUN-1, levelTitle=The Kitchen Siege, comicYear=1980, sectorName=, activeBeat=Diet week begins as talking scales occupy the pantry
  - EVT Sector Explored: sectorId=SEC-2, runId=RUN-1, sectorName=Pantry Labyrinth, sectorQuip=Stale croutons echo down the cellar vents, revealedTiles=240
  - RMO Comic Story Banner: runId=RUN-1, levelTitle=The Kitchen Siege, comicYear=1980, sectorName=Pantry Labyrinth, activeBeat=Stale croutons echo down the cellar vents

**WFL2**
**SLC2.1** (com)
- SCR Maze Viewport Controls (Garfield Action (Dungeon UI)):
  - heading Analog / Stick / Keyboard Steering
  - label Move X (moveInputX) = 0.85
  - label Move Y (moveInputY) = -0.52
  - label Inertia Drag (turnDrag) = 0.14
  - label Floor Z (surfaceFloorZ) = 0
  - button Move Garfield → COM Steer Garfield
- COM Steer Garfield: moveId=MV-1, runId=RUN-1, moveInputX=0.85, moveInputY=-0.52, turnDrag=0.14, surfaceFloorZ=0
- EVT Garfield Steered (Locomotion): moveId=MV-1, runId=RUN-1, moveInputX=0.85, moveInputY=-0.52, turnDrag=0.14, surfaceFloorZ=0

**SLC2.2** (com)
- SCR Platform Jump Action (Garfield Action (Dungeon UI)):
  - heading 2-Tier Platform Jump
  - label From Tier Z (tierFromZ) = 0
  - label To Tier Z (tierToZ) = 26
  - label Jump Impulse (jumpVelZ) = 7.8
  - button Jump → COM Jump Platform
- COM Jump Platform: jumpId=JMP-1, runId=RUN-1, tierFromZ=0, tierToZ=26, jumpVelZ=7.8
- EVT Garfield Jumped (Locomotion): jumpId=JMP-1, runId=RUN-1, tierFromZ=0, tierToZ=26, jumpVelZ=7.8

**SLC2.3** (com)
- SCR Dodge Dash Action (Garfield Action (Dungeon UI)):
  - heading Tactical Dodge Dash
  - label Dash X (dashDirX) = 1.0
  - label Dash Y (dashDirY) = 0.0
  - label Invuln Window (invulnMs) = 220
  - button Dodge Dash → COM Dash Across Gap
- COM Dash Across Gap: dashId=DSH-1, runId=RUN-1, dashDirX=1.0, dashDirY=0.0, invulnMs=220
- EVT Garfield Dashed (Locomotion): dashId=DSH-1, runId=RUN-1, dashDirX=1.0, dashDirY=0.0, invulnMs=220

**SLC2.4** (rmo)
- RMO Garfield Physics Pose (Locomotion): runId=RUN-1, inertiaVec=0.85,-0.52 (0.14), tierToZ=26, invulnMs=220
- MAP Inertia Velocity: moveInputX, moveInputY, turnDrag → inertiaVec
- SCR Isometric Hero Pose Overlay (Garfield Action (Dungeon UI)):
  - heading Garfield Locomotion Pose
  - label Inertia Velocity (inertiaVec) = 0.85,-0.52 (0.14)
  - label Platform Z (tierToZ) = 26
  - label Dash Guard ms (invulnMs) = 220
- EMD GWT timeline (Garfield Physics Pose):
  - RMO Garfield Physics Pose: (empty)
  - EVT Garfield Steered: moveId=MV-1, runId=RUN-1, moveInputX=0.85, moveInputY=-0.52, turnDrag=0.14, surfaceFloorZ=0
  - RMO Garfield Physics Pose: runId=RUN-1, inertiaVec=0.85,-0.52 (0.14), tierToZ=, invulnMs=
  - EVT Garfield Jumped: jumpId=JMP-1, runId=RUN-1, tierFromZ=0, tierToZ=26, jumpVelZ=7.8
  - RMO Garfield Physics Pose: runId=RUN-1, inertiaVec=0.85,-0.52 (0.14), tierToZ=26, invulnMs=
  - EVT Garfield Dashed: dashId=DSH-1, runId=RUN-1, dashDirX=1.0, dashDirY=0.0, invulnMs=220
  - RMO Garfield Physics Pose: runId=RUN-1, inertiaVec=0.85,-0.52 (0.14), tierToZ=26, invulnMs=220

**WFL3**
**SLC3.1** (com)
- SCR NPC Talk Prompt (Garfield Action (Dungeon UI)):
  - heading Character Click-Through Dialog
  - label Speaker (npcName) = Odie
  - label Role (npcRole) = Crumb Tracker
  - label Page # (pageNum) = 1
  - label Line (lineText) = Arf! The talking scales locked the lasagna pan in the cellar!
  - button Next Line → COM Advance NPC Dialog
- COM Advance NPC Dialog: dialogStepId=DLG-1, runId=RUN-1, npcId=NPC-ODIE, npcName=Odie, npcRole=Crumb Tracker, pageNum=1, lineText=Arf! The talking scales locked the lasagna pan in the cellar!
- EVT NPC Dialog Advanced (QuestsAndDialog): dialogStepId=DLG-1, runId=RUN-1, npcId=NPC-ODIE, npcName=Odie, npcRole=Crumb Tracker, pageNum=1, lineText=Arf! The talking scales locked the lasagna pan in the cellar!

**SLC3.2** (com)
- SCR Quest Acceptance Card (Garfield Action (Dungeon UI)):
  - heading Level Quest Offer
  - label Quest (questTitle) = Weigh-In Smashed
  - label Target (objectiveTarget) = 4
  - label Reward (rewardSummary) = Pantry Keycard & +80 XP
  - button Accept Quest → COM Accept Level Quest
- COM Accept Level Quest: questId=Q1-1, runId=RUN-1, npcId=NPC-ODIE, questTitle=Weigh-In Smashed, objectiveTarget=4, rewardSummary=Pantry Keycard & +80 XP
- EVT Quest Accepted (QuestsAndDialog): questId=Q1-1, runId=RUN-1, npcId=NPC-ODIE, questTitle=Weigh-In Smashed, objectiveTarget=4, rewardSummary=Pantry Keycard & +80 XP

**SLC3.3** (com)
- SCR Quest Progress Toast (Garfield Action (Dungeon UI)):
  - heading Quest Milestone Progress
  - label Progress (progressVal) = 4
  - label Item Tag (propTag) = SCALE-GEAR
  - button Log Progress → COM Record Quest Progress
- COM Record Quest Progress: progressId=PRG-1, questId=Q1-1, progressVal=4, propTag=SCALE-GEAR
- EVT Quest Progressed (QuestsAndDialog): progressId=PRG-1, questId=Q1-1, progressVal=4, propTag=SCALE-GEAR

**SLC3.4** (com)
- SCR Quest Turn-In Modal (Garfield Action (Dungeon UI)):
  - heading Quest Complete!
  - label Gate Seal (gateId) = GATE-PANTRY
  - label Key Token (unlockKey) = PANTRY-SIGIL
  - button Complete Quest → COM Complete Quest
- COM Complete Quest: completionId=CMP-1, questId=Q1-1, gateId=GATE-PANTRY, unlockKey=PANTRY-SIGIL
- EVT Quest Completed (QuestsAndDialog): completionId=CMP-1, questId=Q1-1, gateId=GATE-PANTRY, unlockKey=PANTRY-SIGIL

**SLC3.5** (com)
- SCR Maze Gate Seal (Garfield Action (Dungeon UI)):
  - heading Laser / Lock Gate Barrier
  - label Unlock Reason (unlockReason) = Quest Q1-1 Completed
  - button Unseal Gate → COM Unlock Maze Gate
- COM Unlock Maze Gate: unlockId=ULK-1, runId=RUN-1, gateId=GATE-PANTRY, unlockReason=Quest Q1-1 Completed
- EVT Maze Gate Unlocked (QuestsAndDialog): unlockId=ULK-1, runId=RUN-1, gateId=GATE-PANTRY, unlockReason=Quest Q1-1 Completed

**SLC3.6** (rmo)
- RMO Quest & Dialog Tracker (QuestsAndDialog): runId=RUN-1, npcName=Odie, lineText=Arf! The talking scales locked the lasagna pan in the cellar!, questTitle=Weigh-In Smashed, goalSummary=4 / 4, gateId=GATE-PANTRY, rewardSummary=Pantry Keycard & +80 XP
- MAP Quest Progress Summary: objectiveTarget, progressVal → goalSummary
- SCR HUD Quest Tracker & Dialog Modal (Garfield Action (Dungeon UI)):
  - heading Active Story Quests & Dialog
  - label Speaker (npcName) = Odie
  - label Quote (lineText) = Arf! The talking scales locked the lasagna pan in the cellar!
  - label Quest (questTitle) = Weigh-In Smashed
  - label Progress (goalSummary) = 4 / 4
  - label Opened Gate (gateId) = GATE-PANTRY
  - label Reward (rewardSummary) = Pantry Keycard & +80 XP
- EMD GWT timeline (Quest & Dialog Tracker):
  - RMO Quest & Dialog Tracker: (empty)
  - EVT NPC Dialog Advanced: dialogStepId=DLG-1, runId=RUN-1, npcId=NPC-ODIE, npcName=Odie, npcRole=Crumb Tracker, pageNum=1, lineText=Arf! The talking scales locked the lasagna pan in the cellar!
  - RMO Quest & Dialog Tracker: runId=RUN-1, npcName=Odie, lineText=Arf! The talking scales locked the lasagna pan in the cellar!, questTitle=, goalSummary=, gateId=, rewardSummary=
  - EVT Quest Accepted: questId=Q1-1, runId=RUN-1, npcId=NPC-ODIE, questTitle=Weigh-In Smashed, objectiveTarget=4, rewardSummary=Pantry Keycard & +80 XP
  - RMO Quest & Dialog Tracker: runId=RUN-1, npcName=Odie, lineText=Arf! The talking scales locked the lasagna pan in the cellar!, questTitle=Weigh-In Smashed, goalSummary=, gateId=, rewardSummary=Pantry Keycard & +80 XP
  - EVT Quest Progressed: progressId=PRG-1, questId=Q1-1, progressVal=4, propTag=SCALE-GEAR
  - RMO Quest & Dialog Tracker: runId=RUN-1, npcName=Odie, lineText=Arf! The talking scales locked the lasagna pan in the cellar!, questTitle=Weigh-In Smashed, goalSummary=4 / 4, gateId=, rewardSummary=Pantry Keycard & +80 XP
  - EVT Quest Completed: completionId=CMP-1, questId=Q1-1, gateId=GATE-PANTRY, unlockKey=PANTRY-SIGIL
  - EVT Maze Gate Unlocked: unlockId=ULK-1, runId=RUN-1, gateId=GATE-PANTRY, unlockReason=Quest Q1-1 Completed
  - RMO Quest & Dialog Tracker: runId=RUN-1, npcName=Odie, lineText=Arf! The talking scales locked the lasagna pan in the cellar!, questTitle=Weigh-In Smashed, goalSummary=4 / 4, gateId=GATE-PANTRY, rewardSummary=Pantry Keycard & +80 XP

**WFL4**
**SLC4.1** (rmo)
- RMO Sector Encounter TODO (DungeonRun):
  - row sectorId=SEC-2 | runId=RUN-1 | sectorName=Pantry Labyrinth
- PRO Spawn Maze Enemies (System (Automation))

**SLC4.2** (com)
- PRO Spawn Maze Enemies (System (Automation)): enemyId=EN-1, enemyName=Talking Scale, archetype=Charger, baseHp=95, aiBehavior=PATROL_TELEGRAPH_LUNGE
- COM Spawn Maze Enemy: enemyId=EN-1, sectorId=SEC-2, enemyName=Talking Scale, archetype=Charger, baseHp=95, aiBehavior=PATROL_TELEGRAPH_LUNGE
- EVT Enemy Spawned (CombatAndWorld): enemyId=EN-1, sectorId=SEC-2, enemyName=Talking Scale, archetype=Charger, baseHp=95, aiBehavior=PATROL_TELEGRAPH_LUNGE

**SLC4.3** (com)
- SCR Enemy AI Telegraph Ring (Garfield Action (Dungeon UI)):
  - heading Enemy Attack Windup
  - label AI Mode (aiMode) = TELEGRAPH
  - label Windup ms (windupMs) = 650
  - label Strike Shape (strikeShape) = ChargeLine
  - button Telegraph Strike → COM Telegraph Enemy Attack
- COM Telegraph Enemy Attack: teleId=TEL-1, enemyId=EN-1, aiMode=TELEGRAPH, windupMs=650, strikeShape=ChargeLine
- EVT Enemy Attack Telegraphed (CombatAndWorld): teleId=TEL-1, enemyId=EN-1, aiMode=TELEGRAPH, windupMs=650, strikeShape=ChargeLine

**SLC4.4** (com)
- SCR Combat Arena (Garfield Action (Dungeon UI)):
  - heading Isometric Combat
  - label XP (xpAwarded) = 45
  - label Coins (coinsDropped) = 15
  - button Claw Swipe / Stomp → COM Defeat Enemy
- COM Defeat Enemy: killId=KILL-1, runId=RUN-1, enemyId=EN-1, xpAwarded=45, coinsDropped=15
- EVT Enemy Defeated (CombatAndWorld): killId=KILL-1, runId=RUN-1, enemyId=EN-1, xpAwarded=45, coinsDropped=15

**SLC4.5** (com)
- SCR Mystery Block Jump (Garfield Action (Dungeon UI)):
  - heading Mario Mystery Block
  - label Relic Found (lootName) = Hot Tray of Lasagna
  - label Coins (coinsDropped) = 20
  - button Headbutt Block → COM Smash Mystery Block
- COM Smash Mystery Block: smashId=SMSH-1, runId=RUN-1, blockId=BLK-1, lootName=Hot Tray of Lasagna, coinsDropped=20
- EVT Mystery Block Smashed (CombatAndWorld): smashId=SMSH-1, runId=RUN-1, blockId=BLK-1, lootName=Hot Tray of Lasagna, coinsDropped=20

**SLC4.6** (com)
- SCR Boss Throne Arena (Garfield Action (Dungeon UI)):
  - heading 3-Phase Chapter Boss Encounter
  - label Cleared Chapter (chapterCleared) = 1
  - label Boss (bossName) = Jon Arbuckle
  - label Boss Phase (bossPhase) = 3
  - label XP (xpAwarded) = 280
  - label Coins (coinsDropped) = 140
  - button Vanquish Boss → COM Defeat Level Boss
- COM Defeat Level Boss: bossKillId=BK-1, runId=RUN-1, bossId=BOSS-1, chapterCleared=1, bossName=Jon Arbuckle, bossPhase=3, xpAwarded=280, coinsDropped=140
- EVT Boss Defeated (CombatAndWorld): bossKillId=BK-1, runId=RUN-1, bossId=BOSS-1, chapterCleared=1, bossName=Jon Arbuckle, bossPhase=3, xpAwarded=280, coinsDropped=140

**SLC4.7** (rmo)
- RMO Combat & AI HUD (CombatAndWorld): runId=RUN-1, bossName=Jon Arbuckle, aiMode=TELEGRAPH, strikeShape=ChargeLine, lootName=Hot Tray of Lasagna, runCoins=175, enemiesDefeated=1
- MAP Total Run Coins: coinsDropped → runCoins
- MAP Total Run Kills: enemyId → enemiesDefeated
- SCR Diablo Globes & Boss Bar (Garfield Action (Dungeon UI)):
  - heading Combat & Loot HUD
  - label Vanquished Boss (bossName) = Jon Arbuckle
  - label Active Windup (aiMode) = TELEGRAPH
  - label Telegraph Cone (strikeShape) = ChargeLine
  - label Latest Loot (lootName) = Hot Tray of Lasagna
  - label Run Coins (runCoins) = 175
  - label Kills (enemiesDefeated) = 1
- EMD GWT timeline (Combat & AI HUD):
  - RMO Combat & AI HUD: (empty)
  - EVT Enemy Spawned: enemyId=EN-1, sectorId=SEC-2, enemyName=Talking Scale, archetype=Charger, baseHp=95, aiBehavior=PATROL_TELEGRAPH_LUNGE
  - EVT Enemy Attack Telegraphed: teleId=TEL-1, enemyId=EN-1, aiMode=TELEGRAPH, windupMs=650, strikeShape=ChargeLine
  - EVT Enemy Defeated: killId=KILL-1, runId=RUN-1, enemyId=EN-1, xpAwarded=45, coinsDropped=15
  - EVT Mystery Block Smashed: smashId=SMSH-1, runId=RUN-1, blockId=BLK-1, lootName=Hot Tray of Lasagna, coinsDropped=20
  - EVT Boss Defeated: bossKillId=BK-1, runId=RUN-1, bossId=BOSS-1, chapterCleared=1, bossName=Jon Arbuckle, bossPhase=3, xpAwarded=280, coinsDropped=140
  - RMO Combat & AI HUD: runId=RUN-1, bossName=Jon Arbuckle, aiMode=TELEGRAPH, strikeShape=ChargeLine, lootName=Hot Tray of Lasagna, runCoins=175, enemiesDefeated=1

**WFL5**
**SLC5.1** (rmo)
- RMO Weapon Drop TODO (CombatAndWorld):
  - row runId=RUN-1 | enemyId=EN-1 | bossId=BOSS-1
- PRO Roll Weapon Drop (System (Automation))

**SLC5.2** (com)
- PRO Roll Weapon Drop (System (Automation)): weaponId=WPN-7, weaponName=Cast-Iron Lasagna Pan, rarity=Rare, dmgMult=1.35, buffName=+35% Garlic Slow Aura, debuffName=-12% Walk Speed
- COM Drop Rolled Weapon: weaponId=WPN-7, runId=RUN-1, weaponName=Cast-Iron Lasagna Pan, rarity=Rare, dmgMult=1.35, buffName=+35% Garlic Slow Aura, debuffName=-12% Walk Speed
- EVT Weapon Dropped (ArmoryAndLoot): weaponId=WPN-7, runId=RUN-1, weaponName=Cast-Iron Lasagna Pan, rarity=Rare, dmgMult=1.35, buffName=+35% Garlic Slow Aura, debuffName=-12% Walk Speed

**SLC5.3** (com)
- SCR Armory Weapon Pickup & Swap (Garfield Action (Dungeon UI)):
  - heading Equip Rolled Weapon
  - label Equip Slot (slotName) = MainPaw
  - button Equip Weapon → COM Equip Weapon
- COM Equip Weapon: equipId=EQ-1, weaponId=WPN-7, runId=RUN-1, slotName=MainPaw
- EVT Weapon Equipped (ArmoryAndLoot): equipId=EQ-1, weaponId=WPN-7, runId=RUN-1, slotName=MainPaw

**SLC5.4** (rmo)
- RMO Active Armory Loadout (ArmoryAndLoot): runId=RUN-1, weaponName=Cast-Iron Lasagna Pan, rarity=Rare, dmgMult=1.35, buffName=+35% Garlic Slow Aura, debuffName=-12% Walk Speed, slotName=MainPaw
- SCR HUD Equipped Weapon Slot (Garfield Action (Dungeon UI)):
  - heading Active Weapon & Tradeoff Modifiers
  - label Weapon (weaponName) = Cast-Iron Lasagna Pan
  - label Rarity (rarity) = Rare
  - label Damage Mult (dmgMult) = 1.35
  - label Buff (buffName) = +35% Garlic Slow Aura
  - label Debuff (debuffName) = -12% Walk Speed
  - label Slot (slotName) = MainPaw
- EMD GWT timeline (Active Armory Loadout):
  - RMO Active Armory Loadout: (empty)
  - EVT Weapon Dropped: weaponId=WPN-7, runId=RUN-1, weaponName=Cast-Iron Lasagna Pan, rarity=Rare, dmgMult=1.35, buffName=+35% Garlic Slow Aura, debuffName=-12% Walk Speed
  - EVT Weapon Equipped: equipId=EQ-1, weaponId=WPN-7, runId=RUN-1, slotName=MainPaw
  - RMO Active Armory Loadout: runId=RUN-1, weaponName=Cast-Iron Lasagna Pan, rarity=Rare, dmgMult=1.35, buffName=+35% Garlic Slow Aura, debuffName=-12% Walk Speed, slotName=MainPaw

**WFL6**
**SLC6.1** (rmo)
- RMO Combat XP TODO (CombatAndWorld):
  - row runId=RUN-1 | xpGranted=325
- MAP Sum Combat XP: xpAwarded → xpGranted
- PRO Award Combat XP (System (Automation))

**SLC6.2** (com)
- PRO Award Combat XP (System (Automation)): runId=RUN-1, xpGranted=325
- COM Grant Combat XP: xpEventId=XP-1, runId=RUN-1, xpGranted=325
- EVT XP Granted (CharacterGrowth): xpEventId=XP-1, runId=RUN-1, xpGranted=325

**SLC6.3** (rmo)
- RMO Level-Up Perk Draft (CharacterGrowth): runId=RUN-1, xpGranted=325, heroLevel=2
- MAP Hero Level: xpGranted → heroLevel
- SCR Level-Up Perk Modal (Garfield Progress (Growth UI)):
  - heading Level Up! Draft a Perk
  - label Hero Level (heroLevel) = 2
  - label Earned XP (xpGranted) = 325
- EMD GWT timeline (Level-Up Perk Draft):
  - RMO Level-Up Perk Draft: (empty)
  - EVT XP Granted: xpEventId=XP-1, runId=RUN-1, xpGranted=325
  - RMO Level-Up Perk Draft: runId=RUN-1, xpGranted=325, heroLevel=2

**SLC6.4** (com)
- SCR Level-Up Perk Modal (Garfield Progress (Growth UI)):
  - heading Level Up! Draft a Perk
  - label Perk (perkName) = Extra Mozzarella Shield
  - label Bonus (perkBonus) = +35 Max HP & Heal
  - button Pick Perk → COM Select Run Perk
- COM Select Run Perk: perkPickId=PK-1, runId=RUN-1, perkName=Extra Mozzarella Shield, perkBonus=+35 Max HP & Heal
- EVT Run Perk Selected (CharacterGrowth): perkPickId=PK-1, runId=RUN-1, perkName=Extra Mozzarella Shield, perkBonus=+35 Max HP & Heal

**SLC6.5** (rmo)
- RMO Active Build Stats (CharacterGrowth): runId=RUN-1, heroLevel=2, perkName=Extra Mozzarella Shield, perkBonus=+35 Max HP & Heal
- MAP Hero Level: xpGranted → heroLevel
- SCR Level-Up Perk Modal (Garfield Progress (Growth UI)):
  - heading Active Build
  - label Hero Level (heroLevel) = 2
  - label Chosen Perk (perkName) = Extra Mozzarella Shield
  - label Bonus (perkBonus) = +35 Max HP & Heal
- EMD GWT timeline (Active Build Stats):
  - RMO Active Build Stats: (empty)
  - EVT XP Granted: xpEventId=XP-1, runId=RUN-1, xpGranted=325
  - EVT Run Perk Selected: perkPickId=PK-1, runId=RUN-1, perkName=Extra Mozzarella Shield, perkBonus=+35 Max HP & Heal
  - RMO Active Build Stats: runId=RUN-1, heroLevel=2, perkName=Extra Mozzarella Shield, perkBonus=+35 Max HP & Heal

**WFL7**
**SLC7.1** (com)
- SCR Defeat Summary Modal (Garfield Action (Dungeon UI)):
  - heading Run Summary
  - label Outcome (outcome) = DEFEAT
  - label Final Coins (finalCoins) = 175
  - button Return to Sanctuary → COM End Run
- COM End Run: runEndId=END-1, runId=RUN-1, outcome=DEFEAT, finalCoins=175
- EVT Run Ended (DungeonRun): runEndId=END-1, runId=RUN-1, outcome=DEFEAT, finalCoins=175

**SLC7.2** (rmo)
- RMO Coin Deposit TODO (DungeonRun):
  - row runId=RUN-1 | finalCoins=175
- PRO Deposit Lasagna Coins (System (Automation))

**SLC7.3** (com)
- PRO Deposit Lasagna Coins (System (Automation)): runId=RUN-1, finalCoins=175
- COM Deposit Lasagna Coins: depositId=DEP-1, runId=RUN-1, finalCoins=175
- EVT Lasagna Coins Deposited (SanctuaryMeta): depositId=DEP-1, runId=RUN-1, finalCoins=175

**SLC7.4** (rmo)
- RMO Upgrade Shop Catalog (SanctuaryMeta): bankedCoins=175
- MAP Sum Banked Coins: finalCoins → bankedCoins
- SCR Sanctuary Shop Modal (Jon (Upgrade Shop UI)):
  - heading Sanctuary Upgrade Shop
  - label Vault Balance (bankedCoins) = 175
- EMD GWT timeline (Upgrade Shop Catalog):
  - RMO Upgrade Shop Catalog: (empty)
  - EVT Lasagna Coins Deposited: depositId=DEP-1, runId=RUN-1, finalCoins=175
  - RMO Upgrade Shop Catalog: bankedCoins=175

**SLC7.5** (com)
- SCR Sanctuary Shop Modal (Jon (Upgrade Shop UI)):
  - heading Attempt Too Expensive Upgrade
  - label Upgrade ID (upgradeId) = ironStomach
  - label Upgrade (upgradeName) = Iron Stomach
  - label Target Rank (newRank) = 5
  - label Cost (coinCost) = 400
  - button Buy Iron Stomach → COM Purchase Permanent Upgrade
- COM Purchase Permanent Upgrade: upgradeId=ironStomach, upgradeName=Iron Stomach, newRank=5, coinCost=400
- ERR Insufficient Lasagna Coins (SanctuaryMeta): coinCost=400, message=Not enough Lasagna Coins!
- SCR Insufficient Coins Toast (Jon (Upgrade Shop UI)):
  - heading Purchase Rejected
  - label Alert (message) = Not enough Lasagna Coins!

**SLC7.6** (com)
- SCR Sanctuary Shop Modal (Jon (Upgrade Shop UI)):
  - heading Purchase Affordable Upgrade
  - label Upgrade ID (upgradeId) = razorClaws
  - label Upgrade (upgradeName) = Razor Claws
  - label Target Rank (newRank) = 1
  - label Cost (coinCost) = 50
  - button Buy Razor Claws → COM Purchase Permanent Upgrade
- COM Purchase Permanent Upgrade: purchaseId=PUR-1, upgradeId=razorClaws, upgradeName=Razor Claws, newRank=1, coinCost=50
- EVT Permanent Upgrade Purchased (SanctuaryMeta): purchaseId=PUR-1, upgradeId=razorClaws, upgradeName=Razor Claws, newRank=1, coinCost=50

**SLC7.7** (rmo)
- RMO Sanctuary Meta Profile (SanctuaryMeta): bankedCoins=125, upgradeName=Razor Claws, newRank=1
- MAP Net Coin Vault: finalCoins, coinCost → bankedCoins
- SCR Sanctuary Meta Profile (Jon (Upgrade Shop UI)):
  - heading Sanctuary Meta Profile
  - label Remaining Vault (bankedCoins) = 125
  - label Last Upgrade (upgradeName) = Razor Claws
  - label Rank (newRank) = 1
- EMD GWT timeline (Sanctuary Meta Profile):
  - RMO Sanctuary Meta Profile: (empty)
  - EVT Lasagna Coins Deposited: depositId=DEP-1, runId=RUN-1, finalCoins=175
  - EVT Permanent Upgrade Purchased: purchaseId=PUR-1, upgradeId=razorClaws, upgradeName=Razor Claws, newRank=1, coinCost=50
  - RMO Sanctuary Meta Profile: bankedCoins=125, upgradeName=Razor Claws, newRank=1

**SLC7.8** (rmo)
- RMO Chapter Unlock TODO (CombatAndWorld):
  - row chapterCleared=1 | nextChapter=2
- MAP Next Chapter: chapterCleared → nextChapter
- PRO Unlock Next Chapter (System (Automation))

**SLC7.9** (com)
- PRO Unlock Next Chapter (System (Automation)): chapterCleared=1, nextChapter=2
- COM Unlock Chapter: unlockEvtId=CHP-2, chapterCleared=1, nextChapter=2
- EVT Chapter Unlocked (SanctuaryMeta): unlockEvtId=CHP-2, chapterCleared=1, nextChapter=2

**SLC7.10** (rmo)
- RMO Chapter Select Banner (SanctuaryMeta): nextChapter=2
- SCR Chapter Select Grid (Jon (Upgrade Shop UI)):
  - heading Unlocked Chapter
  - label Next Chapter (nextChapter) = 2
- EMD GWT timeline (Chapter Select Banner):
  - RMO Chapter Select Banner: (empty)
  - EVT Chapter Unlocked: unlockEvtId=CHP-2, chapterCleared=1, nextChapter=2
  - RMO Chapter Select Banner: nextChapter=2

**WFL8**
**SLC8.1** (rmo)
- RMO Pending Event Batch TODO (SanctuaryMeta):
  - row batchId=B-1 | seqSpan=1-4
- MAP Assign Batch Window: depositId, purchaseId → batchId, seqSpan
- PRO Flush Event Batch (System (Automation))

**SLC8.2** (com)
- PRO Flush Event Batch (System (Automation)): batchId=B-1, seqSpan=1-4
- COM Flush Event Batch: batchId=B-1, seqSpan=1-4
- EVT Event Batch Flushed (Persistence): batchId=B-1, seqSpan=1-4

**SLC8.3** (rmo)
- RMO Storage Sync Status (Persistence): batchId=B-1, syncedLabel=4 Events Synced
- MAP Derive Synced Count: seqSpan → syncedLabel
- SCR HUD IndexedDB Sync Badge (Garfield Action (Dungeon UI)):
  - heading IndexedDB Persistence
  - label Last Batch (batchId) = B-1
  - label Synced (syncedLabel) = 4 Events Synced
- EMD GWT timeline (Storage Sync Status):
  - RMO Storage Sync Status: (empty)
  - EVT Event Batch Flushed: batchId=B-1, seqSpan=1-4
  - RMO Storage Sync Status: batchId=B-1, syncedLabel=4 Events Synced
