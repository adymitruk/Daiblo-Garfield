# EMD: Garfield Sanctuary of Lasagna

4-level x 6-dungeon (24 multi-room dungeons) roguelite ARPG with 1980-1998 Garfield comic storyline, in-run perk drafts, persistent Lasagna Coin meta-upgrades at Jon's Kitchen Counter, and non-blocking batched IndexedDB event persistence.

**USRs:** Garfield Action (Dungeon UI), Garfield Progress (Growth UI), Jon (Upgrade Shop UI), System (Automation)
**SVCs:** DungeonRun, CombatAndWorld, CharacterGrowth, SanctuaryMeta, Persistence

**COMs:**
- COM Start Run
  - properties: runId, levelNum, dungeonNum, chapterTitle, comicYear, storyQuote, roomName
  - from: SCR Chapter Launch Screen
  - to: EVT Run Started
- COM Enter Room
  - properties: runId, roomNum, roomName, roomQuip
  - from: SCR Room Doorway Portal
  - to: EVT Room Entered
- COM Defeat Enemy
  - properties: runId, enemyId, enemyName, xpAwarded, coinsDropped
  - from: SCR Combat Arena
  - to: EVT Enemy Defeated
- COM Smash Mystery Block
  - properties: runId, blockId, lootName, coinsDropped
  - from: SCR Mystery Block Jump
  - to: EVT Mystery Block Smashed
- COM Defeat Level Boss
  - properties: runId, levelNum, bossName, xpAwarded, coinsDropped
  - from: SCR Boss Throne Arena
  - to: EVT Boss Defeated
- COM Grant Combat XP
  - properties: runId, pendingXp
  - from: PRO Award Combat XP
  - to: EVT XP Granted
- COM Select Run Perk
  - properties: runId, perkName, perkBonus
  - from: SCR Level-Up Perk Modal
  - to: EVT Run Perk Selected
- COM End Run
  - properties: runId, outcome, finalCoins
  - from: SCR Defeat Summary Modal
  - to: EVT Run Ended
- COM Deposit Lasagna Coins
  - properties: runId, finalCoins
  - from: PRO Bank Run Coins
  - to: EVT Lasagna Coins Deposited
- COM Purchase Permanent Upgrade
  - properties: upgradeId, upgradeName, newRank, coinCost
  - from: SCR Jon's Kitchen Counter
  - to: EVT Permanent Upgrade Purchased
  - fails: ERR Insufficient Lasagna Coins → SCR Jon's Kitchen Counter
- COM Unlock Level Checkpoint
  - properties: levelNum, unlockedLevel
  - from: PRO Unlock Next Comic Level
  - to: EVT Level Checkpoint Unlocked
- COM Flush Event Batch
  - properties: batchId, batchCount
  - from: PRO Async IndexedDB Batch Flusher
  - to: EVT Event Batch Flushed

**EVTs:**
- EVT Run Started (DungeonRun)
  - properties: runId, levelNum, dungeonNum, chapterTitle, comicYear, storyQuote, roomName
  - from: COM Start Run
  - to: RMO Active Dungeon Map, RMO Comic Story Banner
- EVT Room Entered (DungeonRun)
  - properties: runId, roomNum, roomName, roomQuip
  - from: COM Enter Room
  - to: RMO Comic Story Banner
- EVT Enemy Defeated (CombatAndWorld)
  - properties: runId, enemyId, enemyName, xpAwarded, coinsDropped
  - from: COM Defeat Enemy
  - to: RMO Combat & Boss HUD, RMO Combat XP TODO
- EVT Mystery Block Smashed (CombatAndWorld)
  - properties: runId, blockId, lootName, coinsDropped
  - from: COM Smash Mystery Block
  - to: RMO Combat & Boss HUD
- EVT Boss Defeated (CombatAndWorld)
  - properties: runId, levelNum, bossName, xpAwarded, coinsDropped
  - from: COM Defeat Level Boss
  - to: RMO Combat & Boss HUD, RMO Combat XP TODO, RMO Chapter Unlock TODO
- EVT XP Granted (CharacterGrowth)
  - properties: runId, pendingXp
  - from: COM Grant Combat XP
  - to: RMO Level-Up Perk Draft, RMO Active Build Stats
- EVT Run Perk Selected (CharacterGrowth)
  - properties: runId, perkName, perkBonus
  - from: COM Select Run Perk
  - to: RMO Active Build Stats
- EVT Run Ended (CombatAndWorld)
  - properties: runId, outcome, finalCoins
  - from: COM End Run
  - to: RMO Coin Deposit TODO
- EVT Lasagna Coins Deposited (SanctuaryMeta)
  - properties: runId, finalCoins
  - from: COM Deposit Lasagna Coins
  - to: RMO Upgrade Shop Catalog, RMO Sanctuary Meta Profile, RMO Pending Event Batch TODO
- EVT Permanent Upgrade Purchased (SanctuaryMeta)
  - properties: upgradeId, upgradeName, newRank, coinCost
  - from: COM Purchase Permanent Upgrade
  - to: RMO Sanctuary Meta Profile, RMO Pending Event Batch TODO
- EVT Level Checkpoint Unlocked (SanctuaryMeta)
  - properties: levelNum, unlockedLevel
  - from: COM Unlock Level Checkpoint
  - to: RMO Chapter Checkpoints, RMO Pending Event Batch TODO
- EVT Event Batch Flushed (Persistence)
  - properties: batchId, batchCount
  - from: COM Flush Event Batch
  - to: RMO Storage Sync Status

**RMOs:**
- RMO Active Dungeon Map (DungeonRun)
  - properties: runId, levelNum, dungeonNum, chapterTitle, roomName
  - from: EVT Run Started
  - to: SCR Dungeon Viewport & Minimap
- RMO Comic Story Banner (DungeonRun)
  - properties: runId, chapterTitle, comicYear, roomNum, roomName, activeQuote (MAP Latest Story Beat)
  - from: EVT Run Started, EVT Room Entered (join by runId)
  - to: SCR 1980-1998 Story Banner
- RMO Combat & Boss HUD (CombatAndWorld)
  - properties: runId, bossName, lootName, runCoins, enemiesDefeated (MAPs Total Run Coins, Total Run Kills)
  - from: EVT Enemy Defeated, EVT Mystery Block Smashed, EVT Boss Defeated (join by runId)
  - to: SCR Diablo Globes & Boss Bar
- RMO Combat XP TODO (CombatAndWorld)
  - collections: [runId, pendingXp]
  - from: EVT Enemy Defeated, EVT Boss Defeated (join by runId)
  - to: PRO Award Combat XP
- RMO Level-Up Perk Draft (CharacterGrowth)
  - properties: runId, pendingXp, heroLevel (MAP Hero Level)
  - from: EVT XP Granted
  - to: SCR Level-Up Perk Modal
- RMO Active Build Stats (CharacterGrowth)
  - properties: runId, heroLevel, perkName, perkBonus (MAP Hero Level)
  - from: EVT XP Granted, EVT Run Perk Selected (join by runId)
  - to: SCR XP Bar & Active Perks
- RMO Coin Deposit TODO (CombatAndWorld)
  - collections: [runId, finalCoins]
  - from: EVT Run Ended
  - to: PRO Bank Run Coins
- RMO Upgrade Shop Catalog (SanctuaryMeta)
  - properties: bankedCoins (MAP Wallet Balance)
  - from: EVT Lasagna Coins Deposited
  - to: SCR Jon's Kitchen Counter
- RMO Sanctuary Meta Profile (SanctuaryMeta)
  - properties: bankedCoins, upgradeName, newRank (MAP Wallet Balance)
  - from: EVT Lasagna Coins Deposited, EVT Permanent Upgrade Purchased
  - to: SCR Sanctuary Upgrade Summary
- RMO Chapter Unlock TODO (CombatAndWorld)
  - collections: [levelNum]
  - from: EVT Boss Defeated
  - to: PRO Unlock Next Comic Level
- RMO Chapter Checkpoints (SanctuaryMeta)
  - collections: [levelNum, unlockedLevel]
  - from: EVT Level Checkpoint Unlocked
  - to: SCR Level 1-4 Checkpoint Selector
- RMO Pending Event Batch TODO (SanctuaryMeta)
  - collections: [batchId, batchCount]
  - from: EVT Lasagna Coins Deposited, EVT Permanent Upgrade Purchased, EVT Level Checkpoint Unlocked
  - to: PRO Async IndexedDB Batch Flusher
- RMO Storage Sync Status (Persistence)
  - properties: batchId, persistedCount (MAP Persisted Total)
  - from: EVT Event Batch Flushed
  - to: SCR HUD IndexedDB Sync Badge

**WFLs:**
- WFL1 Explore 4 Levels and 6 Multi-Room Comic Dungeons: SLC1–SLC4, ends SCR 1980-1998 Story Banner
- WFL2 Fight Enemies, Smash Mystery Blocks, and Defeat Bosses: SLC5–SLC8, ends SCR Diablo Globes & Boss Bar
- WFL3 Level Up and Draft In-Run Perks: SLC9–SLC13, ends SCR XP Bar & Active Perks
- WFL4 Restart After Defeat and Buy Permanent Upgrades: SLC14–SLC21, ends SCR Sanctuary Upgrade Summary
- WFL5 Unlock Story Chapters and Flush Events to IndexedDB: SLC22–SLC27, ends SCR HUD IndexedDB Sync Badge

**MAPs:**
- MAP Latest Story Beat: storyQuote, roomQuip → activeQuote, on EVT Run Started, EVT Room Entered → RMO Comic Story Banner (SLC4)
- MAP Total Run Coins: coinsDropped → runCoins, on EVT Enemy Defeated, EVT Mystery Block Smashed, EVT Boss Defeated → RMO Combat & Boss HUD (SLC8)
- MAP Total Run Kills: enemyId → enemiesDefeated, on EVT Enemy Defeated → RMO Combat & Boss HUD (SLC8)
- MAP Sum Combat XP: xpAwarded → pendingXp, on EVT Enemy Defeated, EVT Boss Defeated → RMO Combat XP TODO (SLC9)
- MAP Hero Level: pendingXp → heroLevel, on EVT XP Granted → RMO Level-Up Perk Draft (SLC11) and EVT XP Granted → RMO Active Build Stats (SLC13)
- MAP Wallet Balance: finalCoins, coinCost → bankedCoins, on EVT Lasagna Coins Deposited → RMO Upgrade Shop Catalog (SLC17) and EVT Lasagna Coins Deposited, EVT Permanent Upgrade Purchased → RMO Sanctuary Meta Profile (SLC21)
- MAP Next Chapter: levelNum → unlockedLevel, on COM Unlock Level Checkpoint → EVT Level Checkpoint Unlocked (SLC23)
- MAP Batch Count: upgradeId, finalCoins, unlockedLevel → batchId, batchCount, on EVT Lasagna Coins Deposited, EVT Permanent Upgrade Purchased, EVT Level Checkpoint Unlocked → RMO Pending Event Batch TODO (SLC25)
- MAP Persisted Total: batchCount → persistedCount, on EVT Event Batch Flushed → RMO Storage Sync Status (SLC27)

**ERRs:**
- ERR Insufficient Lasagna Coins, on COM Purchase Permanent Upgrade (SLC18) → SCR Jon's Kitchen Counter (SLC19)

**Diagram:**

| | SLC1 | SLC2 | SLC3 | SLC4 | SLC5 | SLC6 | SLC7 | SLC8 | SLC9 | SLC10 | SLC11 | SLC12 | SLC13 | SLC14 | SLC15 | SLC16 | SLC17 | SLC18 | SLC19 | SLC20 | SLC21 | SLC22 | SLC23 | SLC24 | SLC25 | SLC26 | SLC27 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **WFL** | WFL1 Explore 4 Levels and 6 Multi-Room Comic Dungeons | WFL1 | WFL1 | WFL1 | WFL2 Fight Enemies, Smash Mystery Blocks, and Defeat Bosses | WFL2 | WFL2 | WFL2 | WFL3 Level Up and Draft In-Run Perks | WFL3 | WFL3 | WFL3 | WFL3 | WFL4 Restart After Defeat and Buy Permanent Upgrades | WFL4 | WFL4 | WFL4 | WFL4 | WFL4 | WFL4 | WFL4 | WFL5 Unlock Story Chapters and Flush Events to IndexedDB | WFL5 | WFL5 | WFL5 | WFL5 | WFL5 |
| **UBA: Garfield Action (Dungeon UI)** | SCR Chapter Launch Screen | SCR Dungeon Viewport & Minimap | SCR Room Doorway Portal | SCR 1980-1998 Story Banner | SCR Combat Arena | SCR Mystery Block Jump | SCR Boss Throne Arena | SCR Diablo Globes & Boss Bar | | | | | | | | | | | | | | | | | | | SCR HUD IndexedDB Sync Badge |
| **UBA: Garfield Progress (Growth UI)** | | | | | | | | | | | SCR Level-Up Perk Modal | SCR Level-Up Perk Modal | SCR XP Bar & Active Perks | SCR Defeat Summary Modal | | | | | | | | | | | | | |
| **UBA: Jon (Upgrade Shop UI)** | | | | | | | | | | | | | | | | | SCR Jon's Kitchen Counter | SCR Jon's Kitchen Counter | SCR Jon's Kitchen Counter | SCR Jon's Kitchen Counter | SCR Sanctuary Upgrade Summary | | | SCR Level 1-4 Checkpoint Selector | | | |
| **UBA: System (Automation)** | | | | | | | | | PRO Award Combat XP | PRO Award Combat XP | | | | | PRO Bank Run Coins | PRO Bank Run Coins | | | | | | PRO Unlock Next Comic Level | PRO Unlock Next Comic Level | | PRO Async IndexedDB Batch Flusher | PRO Async IndexedDB Batch Flusher | |
| **MBA** | COM Start Run | RMO Active Dungeon Map | COM Enter Room | RMO Comic Story Banner ← MAP Latest Story Beat | COM Defeat Enemy | COM Smash Mystery Block | COM Defeat Level Boss | RMO Combat & Boss HUD ← MAP Total Run Coins, MAP Total Run Kills | RMO Combat XP TODO ← MAP Sum Combat XP | COM Grant Combat XP | RMO Level-Up Perk Draft ← MAP Hero Level | COM Select Run Perk | RMO Active Build Stats ← MAP Hero Level | COM End Run | RMO Coin Deposit TODO | COM Deposit Lasagna Coins | RMO Upgrade Shop Catalog ← MAP Wallet Balance | COM Purchase Permanent Upgrade | | COM Purchase Permanent Upgrade | RMO Sanctuary Meta Profile ← MAP Wallet Balance | RMO Chapter Unlock TODO | COM Unlock Level Checkpoint | RMO Chapter Checkpoints | RMO Pending Event Batch TODO ← MAP Batch Count | COM Flush Event Batch | RMO Storage Sync Status ← MAP Persisted Total |
| **LBA: DungeonRun** | EVT Run Started | | EVT Room Entered | | | | | | | | | | | | | | | | | | | | | | | | |
| **LBA: CombatAndWorld** | | | | | EVT Enemy Defeated | EVT Mystery Block Smashed | EVT Boss Defeated | | | | | | | EVT Run Ended | | | | | | | | | | | | | |
| **LBA: CharacterGrowth** | | | | | | | | | | EVT XP Granted | | EVT Run Perk Selected | | | | | | | | | | | | | | | |
| **LBA: SanctuaryMeta** | | | | | | | | | | | | | | | | EVT Lasagna Coins Deposited | | ERR Insufficient Lasagna Coins | | EVT Permanent Upgrade Purchased | | | MAP Next Chapter → EVT Level Checkpoint Unlocked | | | | |
| **LBA: Persistence** | | | | | | | | | | | | | | | | | | | | | | | | | | EVT Event Batch Flushed | |
| **GWT** | Start Run → Run Started | EMD GWT Active Dungeon Map | | EMD GWT Comic Story Banner | | | | EMD GWT Combat & Boss HUD | EMD GWT Combat XP TODO | | EMD GWT Level-Up Perk Draft | | EMD GWT Active Build Stats | | EMD GWT Coin Deposit TODO | | EMD GWT Upgrade Shop Catalog | (no coins >= 50) → Purchase Permanent Upgrade → Insufficient Lasagna Coins | | Coins Deposited → Purchase Permanent Upgrade → Permanent Upgrade Purchased | EMD GWT Sanctuary Meta Profile | EMD GWT Chapter Unlock TODO | | EMD GWT Chapter Checkpoints | EMD GWT Pending Event Batch TODO | | EMD GWT Storage Sync Status |

**Slice types:**
- COM slices: SLC1, SLC3, SLC5, SLC6, SLC7, SLC10, SLC12, SLC14, SLC16, SLC18, SLC20, SLC23, SLC26
- RMO slices: SLC2, SLC4, SLC8, SLC9, SLC11, SLC13, SLC15, SLC17, SLC21, SLC22, SLC24, SLC25, SLC27
- NAV slices: SLC19

**Arrows between SLCs:** (EVT → RMO)
- EVT Run Started (SLC1) → RMO Active Dungeon Map (SLC2)
- EVT Run Started (SLC1) → MAP Latest Story Beat → RMO Comic Story Banner (SLC4)
- EVT Room Entered (SLC3) → MAP Latest Story Beat → RMO Comic Story Banner (SLC4)
- EVT Enemy Defeated (SLC5) → MAP Total Run Coins, MAP Total Run Kills → RMO Combat & Boss HUD (SLC8)
- EVT Mystery Block Smashed (SLC6) → MAP Total Run Coins → RMO Combat & Boss HUD (SLC8)
- EVT Boss Defeated (SLC7) → MAP Total Run Coins → RMO Combat & Boss HUD (SLC8)
- EVT Enemy Defeated (SLC5) → MAP Sum Combat XP → RMO Combat XP TODO (SLC9)
- EVT Boss Defeated (SLC7) → MAP Sum Combat XP → RMO Combat XP TODO (SLC9)
- EVT XP Granted (SLC10) → MAP Hero Level → RMO Level-Up Perk Draft (SLC11)
- EVT XP Granted (SLC10) → MAP Hero Level → RMO Active Build Stats (SLC13)
- EVT Run Perk Selected (SLC12) → RMO Active Build Stats (SLC13)
- EVT Run Ended (SLC14) → RMO Coin Deposit TODO (SLC15)
- EVT Lasagna Coins Deposited (SLC16) → MAP Wallet Balance → RMO Upgrade Shop Catalog (SLC17)
- EVT Lasagna Coins Deposited (SLC16) → MAP Wallet Balance → RMO Sanctuary Meta Profile (SLC21)
- EVT Permanent Upgrade Purchased (SLC20) → MAP Wallet Balance → RMO Sanctuary Meta Profile (SLC21)
- EVT Boss Defeated (SLC7) → RMO Chapter Unlock TODO (SLC22)
- EVT Level Checkpoint Unlocked (SLC23) → RMO Chapter Checkpoints (SLC24)
- EVT Lasagna Coins Deposited (SLC16) → MAP Batch Count → RMO Pending Event Batch TODO (SLC25)
- EVT Permanent Upgrade Purchased (SLC20) → MAP Batch Count → RMO Pending Event Batch TODO (SLC25)
- EVT Level Checkpoint Unlocked (SLC23) → MAP Batch Count → RMO Pending Event Batch TODO (SLC25)
- EVT Event Batch Flushed (SLC26) → MAP Persisted Total → RMO Storage Sync Status (SLC27)

**Properties:**

**WFL1 Explore 4 Levels and 6 Multi-Room Comic Dungeons (SLC1–SLC4)**

**SLC1 (COM slice)**
- SCR Chapter Launch Screen (Garfield Action):
  - heading Enter the Catacombs
  - column
    - dropdown Starting Level (levelNum) = 1
    - label Dungeon (dungeonNum) = 1
    - label Chapter (chapterTitle) = The Talking Scale Ambush
    - label Comic Era (comicYear) = 1980
    - label Opening Strip (storyQuote) = I'm not overweight, I'm undertall!
    - label Starting Room (roomName) = Kitchen Scale Foyer
  - row, right-aligned
    - button Enter Catacombs → COM Start Run
- COM Start Run: runId = RUN-1, levelNum = 1, dungeonNum = 1, chapterTitle = The Talking Scale Ambush, comicYear = 1980, storyQuote = I'm not overweight, I'm undertall!, roomName = Kitchen Scale Foyer
- EVT Run Started (DungeonRun): runId = RUN-1, levelNum = 1, dungeonNum = 1, chapterTitle = The Talking Scale Ambush, comicYear = 1980, storyQuote = I'm not overweight, I'm undertall!, roomName = Kitchen Scale Foyer
- GWT timeline:
  - COM Start Run: runId = RUN-1, levelNum = 1, dungeonNum = 1, chapterTitle = The Talking Scale Ambush, comicYear = 1980, storyQuote = I'm not overweight, I'm undertall!, roomName = Kitchen Scale Foyer
  - EVT Run Started (DungeonRun): runId = RUN-1, levelNum = 1, dungeonNum = 1, chapterTitle = The Talking Scale Ambush, comicYear = 1980, storyQuote = I'm not overweight, I'm undertall!, roomName = Kitchen Scale Foyer

**SLC2 (RMO slice)**
- RMO Active Dungeon Map (DungeonRun): runId = RUN-1, levelNum = 1, dungeonNum = 1, chapterTitle = The Talking Scale Ambush, roomName = Kitchen Scale Foyer
- SCR Dungeon Viewport & Minimap (Garfield Action):
  - heading Active Dungeon Map
  - column
    - label Level (levelNum) = 1
    - label Dungeon (dungeonNum) = 1
    - label Chapter (chapterTitle) = The Talking Scale Ambush
    - label Location (roomName) = Kitchen Scale Foyer
- EMD GWT timeline (RMO Active Dungeon Map):
  - RMO Active Dungeon Map (DungeonRun): (empty) runId, levelNum, dungeonNum, chapterTitle, roomName
  - EVT Run Started (SLC1): runId = RUN-1, levelNum = 1, dungeonNum = 1, chapterTitle = The Talking Scale Ambush, comicYear = 1980, storyQuote = I'm not overweight, I'm undertall!, roomName = Kitchen Scale Foyer
  - RMO Active Dungeon Map (DungeonRun): runId = RUN-1, levelNum = 1, dungeonNum = 1, chapterTitle = The Talking Scale Ambush, roomName = Kitchen Scale Foyer

**SLC3 (COM slice)**
- SCR Room Doorway Portal (Garfield Action):
  - heading Glowing Archway Portal
  - column
    - label Next Room # (roomNum) = 2
    - label Chamber (roomName) = Pantry of Dry Toast
    - label Comic Quip (roomQuip) = Diet week begins with an ambush by talking scales.
  - row, right-aligned
    - button Cross Doorway → COM Enter Room
- COM Enter Room: runId = RUN-1, roomNum = 2, roomName = Pantry of Dry Toast, roomQuip = Diet week begins with an ambush by talking scales.
- EVT Room Entered (DungeonRun): runId = RUN-1, roomNum = 2, roomName = Pantry of Dry Toast, roomQuip = Diet week begins with an ambush by talking scales.

**SLC4 (RMO slice)**
- RMO Comic Story Banner (DungeonRun): runId = RUN-1, chapterTitle = The Talking Scale Ambush, comicYear = 1980, roomNum = 2, roomName = Pantry of Dry Toast, activeQuote = Diet week begins with an ambush by talking scales.
- MAP Latest Story Beat: storyQuote, roomQuip → activeQuote
- SCR 1980-1998 Story Banner (Garfield Action):
  - heading Comic Strip Chronicle
  - column
    - label Chapter (chapterTitle) = The Talking Scale Ambush
    - label Year (comicYear) = 1980
    - label Room (roomNum) = 2
    - label Chamber (roomName) = Pantry of Dry Toast
    - label Strip Caption (activeQuote) = Diet week begins with an ambush by talking scales.
- EMD GWT timeline (RMO Comic Story Banner):
  - RMO Comic Story Banner (DungeonRun): (empty) runId, chapterTitle, comicYear, roomNum, roomName, activeQuote
  - EVT Run Started (SLC1): runId = RUN-1, levelNum = 1, dungeonNum = 1, chapterTitle = The Talking Scale Ambush, comicYear = 1980, storyQuote = I'm not overweight, I'm undertall!, roomName = Kitchen Scale Foyer
  - RMO Comic Story Banner (DungeonRun): runId = RUN-1, chapterTitle = The Talking Scale Ambush, comicYear = 1980, roomNum = 1, roomName = Kitchen Scale Foyer, activeQuote = I'm not overweight, I'm undertall!
  - EVT Room Entered (SLC3): runId = RUN-1, roomNum = 2, roomName = Pantry of Dry Toast, roomQuip = Diet week begins with an ambush by talking scales.
  - RMO Comic Story Banner (DungeonRun): runId = RUN-1, chapterTitle = The Talking Scale Ambush, comicYear = 1980, roomNum = 2, roomName = Pantry of Dry Toast, activeQuote = Diet week begins with an ambush by talking scales.

**WFL2 Fight Enemies, Smash Mystery Blocks, and Defeat Bosses (SLC5–SLC8)**

**SLC5 (COM slice)**
- SCR Combat Arena (Garfield Action):
  - heading Isometric Combat
  - column
    - label Target (enemyName) = Talking Scale
    - label XP (xpAwarded) = 45
    - label Coins (coinsDropped) = 15
  - row, right-aligned
    - button Claw Swipe / Stomp → COM Defeat Enemy
- COM Defeat Enemy: runId = RUN-1, enemyId = EN-1, enemyName = Talking Scale, xpAwarded = 45, coinsDropped = 15
- EVT Enemy Defeated (CombatAndWorld): runId = RUN-1, enemyId = EN-1, enemyName = Talking Scale, xpAwarded = 45, coinsDropped = 15

**SLC6 (COM slice)**
- SCR Mystery Block Jump (Garfield Action):
  - heading Mario Mystery Block
  - column
    - label Relic Found (lootName) = Hot Tray of Lasagna
    - label Coins (coinsDropped) = 20
  - row, right-aligned
    - button Headbutt Block → COM Smash Mystery Block
- COM Smash Mystery Block: runId = RUN-1, blockId = BLK-1, lootName = Hot Tray of Lasagna, coinsDropped = 20
- EVT Mystery Block Smashed (CombatAndWorld): runId = RUN-1, blockId = BLK-1, lootName = Hot Tray of Lasagna, coinsDropped = 20

**SLC7 (COM slice)**
- SCR Boss Throne Arena (Garfield Action):
  - heading Chapter Boss Encounter
  - column
    - label Boss (bossName) = Jon Arbuckle
    - label Level (levelNum) = 1
    - label XP (xpAwarded) = 250
    - label Coins (coinsDropped) = 120
  - row, right-aligned
    - button Vanquish Boss → COM Defeat Level Boss
- COM Defeat Level Boss: runId = RUN-1, levelNum = 1, bossName = Jon Arbuckle, xpAwarded = 250, coinsDropped = 120
- EVT Boss Defeated (CombatAndWorld): runId = RUN-1, levelNum = 1, bossName = Jon Arbuckle, xpAwarded = 250, coinsDropped = 120

**SLC8 (RMO slice)**
- RMO Combat & Boss HUD (CombatAndWorld): runId = RUN-1, bossName = Jon Arbuckle, lootName = Hot Tray of Lasagna, runCoins = 155, enemiesDefeated = 1
- MAP Total Run Coins: coinsDropped → runCoins
- MAP Total Run Kills: enemyId → enemiesDefeated
- SCR Diablo Globes & Boss Bar (Garfield Action):
  - heading Combat & Loot HUD
  - column
    - label Vanquished Boss (bossName) = Jon Arbuckle
    - label Latest Loot (lootName) = Hot Tray of Lasagna
    - label Run Coins (runCoins) = 155
    - label Kills (enemiesDefeated) = 1
- EMD GWT timeline (RMO Combat & Boss HUD):
  - RMO Combat & Boss HUD (CombatAndWorld): (empty) runId, bossName, lootName, runCoins, enemiesDefeated
  - EVT Enemy Defeated (SLC5): runId = RUN-1, enemyId = EN-1, enemyName = Talking Scale, xpAwarded = 45, coinsDropped = 15
  - RMO Combat & Boss HUD (CombatAndWorld): runId = RUN-1, bossName = "", lootName = "", runCoins = 15, enemiesDefeated = 1
  - EVT Mystery Block Smashed (SLC6): runId = RUN-1, blockId = BLK-1, lootName = Hot Tray of Lasagna, coinsDropped = 20
  - RMO Combat & Boss HUD (CombatAndWorld): runId = RUN-1, bossName = "", lootName = Hot Tray of Lasagna, runCoins = 35, enemiesDefeated = 1
  - EVT Boss Defeated (SLC7): runId = RUN-1, levelNum = 1, bossName = Jon Arbuckle, xpAwarded = 250, coinsDropped = 120
  - RMO Combat & Boss HUD (CombatAndWorld): runId = RUN-1, bossName = Jon Arbuckle, lootName = Hot Tray of Lasagna, runCoins = 155, enemiesDefeated = 1

**WFL3 Level Up and Draft In-Run Perks (SLC9–SLC13)**

**SLC9 (RMO slice)**
- RMO Combat XP TODO (CombatAndWorld), one item per run XP gain: runId = RUN-1, pendingXp = 295
- MAP Sum Combat XP: xpAwarded → pendingXp
- PRO Award Combat XP (System): next item of RMO Combat XP TODO
- EMD GWT timeline (RMO Combat XP TODO):
  - RMO Combat XP TODO (CombatAndWorld): (empty) [runId, pendingXp]
  - EVT Enemy Defeated (SLC5): runId = RUN-1, enemyId = EN-1, enemyName = Talking Scale, xpAwarded = 45, coinsDropped = 15
  - RMO Combat XP TODO (CombatAndWorld): runId = RUN-1, pendingXp = 45
  - EVT Boss Defeated (SLC7): runId = RUN-1, levelNum = 1, bossName = Jon Arbuckle, xpAwarded = 250, coinsDropped = 120
  - RMO Combat XP TODO (CombatAndWorld): runId = RUN-1, pendingXp = 295

**SLC10 (COM slice)**
- PRO Award Combat XP (System): runId = RUN-1, pendingXp = 295
- COM Grant Combat XP: runId = RUN-1, pendingXp = 295
- EVT XP Granted (CharacterGrowth): runId = RUN-1, pendingXp = 295

**SLC11 (RMO slice)**
- RMO Level-Up Perk Draft (CharacterGrowth): runId = RUN-1, pendingXp = 295, heroLevel = 2
- MAP Hero Level: pendingXp → heroLevel
- SCR Level-Up Perk Modal (Garfield Progress):
  - heading Level Up! Draft a Perk
  - column
    - label Hero Level (heroLevel) = 2
    - label Total XP (pendingXp) = 295
- EMD GWT timeline (RMO Level-Up Perk Draft):
  - RMO Level-Up Perk Draft (CharacterGrowth): (empty) runId, pendingXp, heroLevel
  - EVT XP Granted (SLC10): runId = RUN-1, pendingXp = 295
  - RMO Level-Up Perk Draft (CharacterGrowth): runId = RUN-1, pendingXp = 295, heroLevel = 2

**SLC12 (COM slice)**
- SCR Level-Up Perk Modal (Garfield Progress):
  - heading Level Up! Draft a Perk
  - group Chosen Perk
    - label Perk (perkName) = Extra Mozzarella Shield
    - label Bonus (perkBonus) = +35 Max HP & Heal
  - row, right-aligned
    - button Pick Perk → COM Select Run Perk
- COM Select Run Perk: runId = RUN-1, perkName = Extra Mozzarella Shield, perkBonus = +35 Max HP & Heal
- EVT Run Perk Selected (CharacterGrowth): runId = RUN-1, perkName = Extra Mozzarella Shield, perkBonus = +35 Max HP & Heal

**SLC13 (RMO slice)**
- RMO Active Build Stats (CharacterGrowth): runId = RUN-1, heroLevel = 2, perkName = Extra Mozzarella Shield, perkBonus = +35 Max HP & Heal
- MAP Hero Level: pendingXp → heroLevel
- SCR XP Bar & Active Perks (Garfield Progress):
  - heading Active Build
  - column
    - label Level (heroLevel) = 2
    - label Perk (perkName) = Extra Mozzarella Shield
    - label Effect (perkBonus) = +35 Max HP & Heal
- EMD GWT timeline (RMO Active Build Stats):
  - RMO Active Build Stats (CharacterGrowth): (empty) Active Build Stats [runId, perkName, perkBonus]; stats [runId, heroLevel]
  - EVT XP Granted (SLC10): runId = RUN-1, pendingXp = 295
  - RMO Active Build Stats (CharacterGrowth): Active Build Stats []; stats [runId = RUN-1, heroLevel = 2]
  - EVT Run Perk Selected (SLC12): runId = RUN-1, perkName = Extra Mozzarella Shield, perkBonus = +35 Max HP & Heal
  - RMO Active Build Stats (CharacterGrowth): Active Build Stats [runId = RUN-1, perkName = Extra Mozzarella Shield, perkBonus = +35 Max HP & Heal]; stats [runId = RUN-1, heroLevel = 2]

**WFL4 Restart After Defeat and Buy Permanent Upgrades (SLC14–SLC21)**

**SLC14 (COM slice)**
- SCR Defeat Summary Modal (Garfield Progress):
  - heading Monday Claimed Your Nap
  - column
    - label Outcome (outcome) = DEFEAT
    - label Coins Earned (finalCoins) = 155
  - row, right-aligned
    - button Visit Jon's Upgrade Shop → COM End Run
- COM End Run: runId = RUN-1, outcome = DEFEAT, finalCoins = 155
- EVT Run Ended (CombatAndWorld): runId = RUN-1, outcome = DEFEAT, finalCoins = 155

**SLC15 (RMO slice)**
- RMO Coin Deposit TODO (CombatAndWorld), one deposit per finished run: runId = RUN-1, finalCoins = 155
- PRO Bank Run Coins (System): next task of RMO Coin Deposit TODO
- EMD GWT timeline (RMO Coin Deposit TODO):
  - RMO Coin Deposit TODO (CombatAndWorld): (empty) [runId, finalCoins]
  - EVT Run Ended (SLC14): runId = RUN-1, outcome = DEFEAT, finalCoins = 155
  - RMO Coin Deposit TODO (CombatAndWorld): runId = RUN-1, finalCoins = 155

**SLC16 (COM slice)**
- PRO Bank Run Coins (System): runId = RUN-1, finalCoins = 155
- COM Deposit Lasagna Coins: runId = RUN-1, finalCoins = 155
- EVT Lasagna Coins Deposited (SanctuaryMeta): runId = RUN-1, finalCoins = 155

**SLC17 (RMO slice)**
- RMO Upgrade Shop Catalog (SanctuaryMeta): bankedCoins = 155
- MAP Wallet Balance: finalCoins, coinCost → bankedCoins
- SCR Jon's Kitchen Counter (Jon):
  - heading Jon's Kitchen Counter
  - label Banked Lasagna Coins (bankedCoins) = 155
  - row
    - button Buy Razor Claws (50) → COM Purchase Permanent Upgrade
- EMD GWT timeline (RMO Upgrade Shop Catalog):
  - RMO Upgrade Shop Catalog (SanctuaryMeta): (empty) bankedCoins
  - EVT Lasagna Coins Deposited (SLC16): runId = RUN-1, finalCoins = 155
  - RMO Upgrade Shop Catalog (SanctuaryMeta): bankedCoins = 155

**SLC18 (COM slice, ERR)**
- SCR Jon's Kitchen Counter (Jon):
  - heading Jon's Kitchen Counter
  - column
    - label Upgrade (upgradeName) = Iron Stomach
    - label Rank (newRank) = 5
    - label Cost (coinCost) = 400
  - row, right-aligned
    - button Buy → COM Purchase Permanent Upgrade
- COM Purchase Permanent Upgrade: upgradeId = ironStomach, upgradeName = Iron Stomach, newRank = 5, coinCost = 400
- ERR Insufficient Lasagna Coins (SanctuaryMeta), bankedCoins < coinCost: coinCost = 400, message = Not enough Lasagna Coins! → SCR Jon's Kitchen Counter (SLC19)
- GWT timeline:
  - COM Purchase Permanent Upgrade: upgradeId = ironStomach, upgradeName = Iron Stomach, newRank = 5, coinCost = 400
  - ERR Insufficient Lasagna Coins (SanctuaryMeta): coinCost = 400, message = Not enough Lasagna Coins!

**SLC19 (NAV slice)**
- SCR Jon's Kitchen Counter (Jon):
  - heading Jon's Kitchen Counter
  - label Error (message) = Not enough Lasagna Coins!

**SLC20 (COM slice)**
- SCR Jon's Kitchen Counter (Jon):
  - heading Jon's Kitchen Counter
  - column
    - label Upgrade (upgradeName) = Razor Claws
    - label Rank (newRank) = 1
    - label Cost (coinCost) = 50
  - row, right-aligned
    - button Buy → COM Purchase Permanent Upgrade
- COM Purchase Permanent Upgrade: upgradeId = razorClaws, upgradeName = Razor Claws, newRank = 1, coinCost = 50
- EVT Permanent Upgrade Purchased (SanctuaryMeta): upgradeId = razorClaws, upgradeName = Razor Claws, newRank = 1, coinCost = 50
- GWT timeline:
  - EVT Lasagna Coins Deposited (SLC16): runId = RUN-1, finalCoins = 155
  - COM Purchase Permanent Upgrade: upgradeId = razorClaws, upgradeName = Razor Claws, newRank = 1, coinCost = 50
  - EVT Permanent Upgrade Purchased (SanctuaryMeta): upgradeId = razorClaws, upgradeName = Razor Claws, newRank = 1, coinCost = 50

**SLC21 (RMO slice)**
- RMO Sanctuary Meta Profile (SanctuaryMeta): bankedCoins = 105, upgradeName = Razor Claws, newRank = 1
- MAP Wallet Balance: finalCoins, coinCost → bankedCoins
- SCR Sanctuary Upgrade Summary (Jon):
  - heading Ready for Next Run
  - column
    - label Remaining Coins (bankedCoins) = 105
    - label Latest Upgrade (upgradeName) = Razor Claws
    - label Rank (newRank) = 1
- EMD GWT timeline (RMO Sanctuary Meta Profile):
  - RMO Sanctuary Meta Profile (SanctuaryMeta): (empty) bankedCoins, upgradeName, newRank
  - EVT Lasagna Coins Deposited (SLC16): runId = RUN-1, finalCoins = 155
  - RMO Sanctuary Meta Profile (SanctuaryMeta): bankedCoins = 155, upgradeName = "", newRank = 0
  - EVT Permanent Upgrade Purchased (SLC20): upgradeId = razorClaws, upgradeName = Razor Claws, newRank = 1, coinCost = 50
  - RMO Sanctuary Meta Profile (SanctuaryMeta): bankedCoins = 105, upgradeName = Razor Claws, newRank = 1

**WFL5 Unlock Story Chapters and Flush Events to IndexedDB (SLC22–SLC27)**

**SLC22 (RMO slice)**
- RMO Chapter Unlock TODO (CombatAndWorld), one unlock task per defeated level boss: levelNum = 1
- PRO Unlock Next Comic Level (System): next task of RMO Chapter Unlock TODO
- EMD GWT timeline (RMO Chapter Unlock TODO):
  - RMO Chapter Unlock TODO (CombatAndWorld): (empty) [levelNum]
  - EVT Boss Defeated (SLC7): runId = RUN-1, levelNum = 1, bossName = Jon Arbuckle, xpAwarded = 250, coinsDropped = 120
  - RMO Chapter Unlock TODO (CombatAndWorld): levelNum = 1

**SLC23 (COM slice)**
- PRO Unlock Next Comic Level (System): levelNum = 1
- COM Unlock Level Checkpoint: levelNum = 1
- MAP Next Chapter: levelNum → unlockedLevel, on COM Unlock Level Checkpoint → EVT Level Checkpoint Unlocked
- EVT Level Checkpoint Unlocked (SanctuaryMeta): levelNum = 1, unlockedLevel = 2

**SLC24 (RMO slice)**
- RMO Chapter Checkpoints (SanctuaryMeta), one row per unlocked comic era: levelNum = 1, unlockedLevel = 2
- SCR Level 1-4 Checkpoint Selector (Jon):
  - heading Unlocked Comic Chapters
  - table, one row per unlocked checkpoint
    - columns: Cleared Level (levelNum) | Unlocked Start Level (unlockedLevel)
    - row: 1 | 2
- EMD GWT timeline (RMO Chapter Checkpoints):
  - RMO Chapter Checkpoints (SanctuaryMeta): (empty) [levelNum, unlockedLevel]
  - EVT Level Checkpoint Unlocked (SLC23): levelNum = 1, unlockedLevel = 2
  - RMO Chapter Checkpoints (SanctuaryMeta): levelNum = 1, unlockedLevel = 2

**SLC25 (RMO slice)**
- RMO Pending Event Batch TODO (SanctuaryMeta), queued non-blocking events to persist: batchId = B-1, batchCount = 3
- MAP Batch Count: upgradeId, finalCoins, unlockedLevel → batchId, batchCount
- PRO Async IndexedDB Batch Flusher (System): idle flush of RMO Pending Event Batch TODO
- EMD GWT timeline (RMO Pending Event Batch TODO):
  - RMO Pending Event Batch TODO (SanctuaryMeta): (empty) [batchId, batchCount]
  - EVT Lasagna Coins Deposited (SLC16): runId = RUN-1, finalCoins = 155
  - RMO Pending Event Batch TODO (SanctuaryMeta): batchId = B-1, batchCount = 1
  - EVT Permanent Upgrade Purchased (SLC20): upgradeId = razorClaws, upgradeName = Razor Claws, newRank = 1, coinCost = 50
  - RMO Pending Event Batch TODO (SanctuaryMeta): batchId = B-1, batchCount = 2
  - EVT Level Checkpoint Unlocked (SLC23): levelNum = 1, unlockedLevel = 2
  - RMO Pending Event Batch TODO (SanctuaryMeta): batchId = B-1, batchCount = 3

**SLC26 (COM slice)**
- PRO Async IndexedDB Batch Flusher (System): batchId = B-1, batchCount = 3
- COM Flush Event Batch: batchId = B-1, batchCount = 3
- EVT Event Batch Flushed (Persistence): batchId = B-1, batchCount = 3

**SLC27 (RMO slice)**
- RMO Storage Sync Status (Persistence): batchId = B-1, persistedCount = 3
- MAP Persisted Total: batchCount → persistedCount
- SCR HUD IndexedDB Sync Badge (Garfield Action):
  - heading IndexedDB Persistence
  - column
    - label Last Batch (batchId) = B-1
    - label Saved Events (persistedCount) = 3
- EMD GWT timeline (RMO Storage Sync Status):
  - RMO Storage Sync Status (Persistence): (empty) batchId, persistedCount
  - EVT Event Batch Flushed (SLC26): batchId = B-1, batchCount = 3
  - RMO Storage Sync Status (Persistence): batchId = B-1, persistedCount = 3
