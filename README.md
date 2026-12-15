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

## Controls

| Key / Input | Action |
| --- | --- |
| `WASD` / Arrow Keys / Left-Click | 8-directional isometric movement |
| `Space` | Jump, Double-Jump & Head-Stomp |
| `J` / Left-Click (near enemy) | Claw Swipe melee |
| `K` / Right-Click | Lasagna Slam (AoE splat, 25 MP) |
| `Shift` / `L` | Coffee Dash (15 MP) |
| `Q` / `1` | Drink Espresso Potion |
| `E` | Toggle Live Event Modeling Diagram |

## Run Locally

Serve the directory over HTTP (required for canvas pixel processing of the local sprite sheets):

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000 in your browser.
