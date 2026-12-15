# Garfield: Sanctuary of Lasagna — Isometric Edition

An isometric Diablo-style ARPG × Super Mario platformer featuring a 4×8×8 Garfield sprite engine, synthesized Web Audio sound effects, and an interactive live Event Modeling inspector.

**Play Live:** https://apps.dymitruk.com/diablo-garfield/

## Features

- **4×8×8 Garfield Sprite Engine** (`sprites/garfield-{walk,jump,swipe,slam}.jpg`):
  - Per-cell BFS border flood-fill background removal with alpha feathering.
  - Drag-and-drop sprite replacement on the title screen (or via the top HUD) persisted in IndexedDB.
- **Isometric Dungeon & Platforming:**
  - Raised stone ledges, lava trenches, bouncy Pooky cushion pads, and smashable `?` Mystery Blocks.
  - Head-stomp combos, double jumping, claw swipes, Lasagna Slam AoE splats, and Coffee Dash afterimages.
  - Boss encounter against **Lord Monday, Bane of Naps**.
- **Live Event Modeling Inspector (`E`):**
  - View the 3-row Event Modeling diagram (UI wireframes, interleaved Commands & Read Models, and chronological Domain Events) updated live as you play.
- **Bluetooth / GameSir Controller Support:**
  - Full HTML5 Gamepad API support with proportional analog left-stick movement, D-Pad / POV-hat navigation, right-stick twin-stick aiming, dynamic HUD button prompts, and dual-rumble haptic feedback.
  - Auto-detects Standard (XInput) and GameSir Android HID layouts, with a one-click `🎮 Pad` layout toggle in the top HUD.

## Controls

| Keyboard / Mouse | GameSir / Gamepad | Action |
| --- | --- | --- |
| `WASD` / Arrows / Left-Click | Left Stick / D-Pad | 8-directional isometric movement |
| — | Right Stick | Aim claw swipe direction |
| `Space` | `A` | Jump, Double-Jump & Head-Stomp (also Confirm/Start) |
| `J` / Left-Click (near enemy) | `X` / `RB` | Claw Swipe melee |
| `K` / Right-Click | `Y` / `RT` | Lasagna Slam (AoE splat, 25 MP) |
| `Shift` / `L` | `B` / `LT` | Coffee Dash (15 MP) |
| `Q` / `1` | `LB` | Drink Espresso Potion |
| `E` | `Select` / `Start` | Toggle Live Event Modeling Diagram |

## Run Locally

Serve the directory over HTTP (required for canvas pixel processing of the local sprite sheets):

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000 in your browser.
