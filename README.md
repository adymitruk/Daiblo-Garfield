# Garfield: Sanctuary of Lasagna — 1980–1998 Roguelite Edition

An isometric Diablo-style ARPG × Super Mario platformer across **4 comic eras × 6 multi-room dungeons (24 dungeons)** inspired by funny Garfield newspaper strip moments from **1980 to 1998**, backed by a non-blocking batched IndexedDB Event Store and a full Event Modeling diagram viewable live on [eventmodeling.ai/emd](https://eventmodeling.ai/emd/?url=https%3A%2F%2Fraw.githubusercontent.com%2Fadymitruk%2FDaiblo-Garfield%2Fmain%2Fevent-model.emd.md).

**Play Live:** https://apps.dymitruk.com/diablo-garfield/  
**Interactive Event Model (`eventmodeling.ai/emd`):** https://eventmodeling.ai/emd/?url=https%3A%2F%2Fraw.githubusercontent.com%2Fadymitruk%2FDaiblo-Garfield%2Fmain%2Fevent-model.emd.md

## Features

- **4 Comic Eras × 6 Multi-Room Dungeons (24 Dungeons):**
  - **Level 1 (1980–1984):** *Jon's House & The Great Diet Siege* — Talking Scales, Odie's Drool, Fern-Eating Incident, Lost Pooky, Fridge Lockout, Boss: **Jon Arbuckle**.
  - **Level 2 (1985–1989):** *Abu Dhabi Mailroom & Nermal's Citadel* — Packing Plant, Binky's "Heyyy Kids!" Studio, Splat-Spiders, *SPLUT* Pies, Arlene's Alley, Boss: **Nermal**.
  - **Level 3 (1990–1994):** *Dr. Liz's Vet Clinic & Irma's Diner* — Carrier Trap, Herman Post's Mail Route, Irma's Mystery Meat, Polka-Dot Date, 3 AM Curtain-Climbing, Boss: **Dr. Liz Wilson**.
  - **Level 4 (1995–1998):** *Sanctuary of Eternal Monday* — Dreaded Raisins, Coffee Deprivation Abyss, Big Fat Hairy Deal, 1998 Anniversary Spire, Alarm Clock Antechamber, Final Boss: **Lord Monday**.
- **12 Sprite Sheets (`sprites/`):**
  - 4× `8×8` Garfield action sheets (`garfield-{walk,jump,swipe,slam}.jpg`) with IndexedDB custom dropzone overrides.
  - 8× `4×4` comic strip character sheets (`char-{odie,nermal,jon,binky,mailman,liz,arlene,lord-monday}.jpg`).
- **Roguelite Difficulty, Level-Up Perks & Jon's Kitchen Upgrade Shop:**
  - Draft 1 of 3 in-run perks on every Level Up (`1/2/3`, Click, or Gamepad).
  - Bank Lasagna Coins (`🪙`) across runs to buy 8 permanent upgrades at **Jon's Kitchen Upgrade Counter** and unlock Level 1–4 starting checkpoints.
- **Zero-Lag Batched IndexedDB Event Store + Canonical Event Model:**
  - All domain events project synchronously in memory and flush asynchronously in idle batches to IndexedDB (`GarfieldSanctuaryEventStore`) so gameplay stays smooth at 60 FPS.
  - `event-model.emd.md` models 5 workflows, 4 UI swimlanes, and 5 service swimlanes, validated with 0 Information Correctness issues via `emd` (`analyze_board`).
- **Bluetooth / GameSir Controller Support:**
  - Full HTML5 Gamepad API support (Standard XInput & GameSir HID toggle via `🎮 Pad`), analog left stick, D-Pad / POV-hat, right-stick aiming, dual-rumble haptics, and modal navigation.
- **Mobile Browser Detection & Multi-Touch Controls:**
  - Automatically detects phones, tablets (including iPadOS), and coarse-pointer touch browsers, enabling an analog left-thumb virtual joystick and right-thumb action cluster (`Swipe`, `Jump`, `Slam`, `Dash`, `Potion`).
  - Includes a manual `📱 Touch` HUD toggle for hybrid touchscreen laptops and responsive portrait/landscape safe-area layouts.

## Controls

| Keyboard / Mouse | GameSir / Gamepad | Action |
| --- | --- | --- |
| `WASD` / Arrows / Left-Click | Left Stick / D-Pad | 8-directional isometric movement & menu navigation |
| — | Right Stick | Aim claw swipe direction |
| `Space` | `A` | Jump, Double-Jump & Head-Stomp (Confirm in menus) |
| `J` / Left-Click (near enemy) | `X` / `RB` | Claw Swipe melee |
| `K` / Right-Click | `Y` / `RT` | Lasagna Slam (AoE splat, 25 MP) |
| `Shift` / `L` | `B` / `LT` | Coffee Dash (15 MP) |
| `Q` / `1` | `LB` | Drink Espresso Potion |
| `1` / `2` / `3` | D-Pad + `A` | Draft Level-Up Perk |
| `E` | `Select` / `Start` | Toggle Event Model Inspector |

## Run Locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000 in your browser.
