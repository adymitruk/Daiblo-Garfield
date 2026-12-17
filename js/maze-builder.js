/**
 * Non-Square Maze Builder, Fog-of-War & Atlas Renderer
 * Generates >10x larger (>= 3,240 cells) irregular, braided recursive mazes
 * using -1 (VOID / chasm / exterior) to carve distinct architectural silhouettes per level.
 */

(function (global) {
  function createRng(seed) {
    let t = (seed >>> 0) || 1337;
    return function next() {
      t += 0x6D2B79F5;
      let r = Math.imul(t ^ (t >>> 15), 1 | t);
      r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }

  function createGrid(width, height, fill = -1) {
    const grid = [];
    for (let y = 0; y < height; y++) {
      const row = new Int8Array(width);
      row.fill(fill);
      grid.push(row);
    }
    return grid;
  }

  function inBounds(grid, x, y) {
    return y >= 0 && y < grid.length && x >= 0 && x < grid[0].length;
  }

  function setTile(grid, x, y, val) {
    if (inBounds(grid, x, y)) grid[y][x] = val;
  }

  function carveRect(grid, x0, y0, w, h, val = 0) {
    const yEnd = Math.min(grid.length, y0 + h);
    const xEnd = Math.min(grid[0].length, x0 + w);
    for (let y = Math.max(0, y0); y < yEnd; y++) {
      for (let x = Math.max(0, x0); x < xEnd; x++) {
        grid[y][x] = val;
      }
    }
  }

  function carveCircle(grid, cx, cy, r, val = 0) {
    const r2 = r * r;
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
        const dx = x - cx;
        const dy = y - cy;
        if (dx * dx + dy * dy <= r2) setTile(grid, x, y, val);
      }
    }
  }

  function carveEllipse(grid, cx, cy, rx, ry, val = 0) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const nx = (x - cx) / rx;
        const ny = (y - cy) / ry;
        if (nx * nx + ny * ny <= 1.0) setTile(grid, x, y, val);
      }
    }
  }

  function carveCorridor(grid, x0, y0, x1, y1, halfW = 1, val = 0) {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const steps = Math.max(Math.abs(dx), Math.abs(dy), 1) * 2;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const cx = Math.round(x0 + dx * t);
      const cy = Math.round(y0 + dy * t);
      carveRect(grid, cx - halfW, cy - halfW, halfW * 2 + 1, halfW * 2 + 1, val);
    }
  }

  /**
   * Walls only exposed borders next to floor tiles (-1 -> wallVal)
   * Useful for indoor wing silhouettes while keeping bridge/chasm zones open cliffs.
   */
  function wallExposedMask(grid, maskFn, wallVal = 2) {
    const h = grid.length;
    const w = grid[0].length;
    const toWall = [];
    const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (grid[y][x] !== -1) continue;
        if (maskFn && !maskFn(x, y)) continue;
        for (const [dx, dy] of dirs) {
          const nx = x + dx;
          const ny = y + dy;
          if (inBounds(grid, nx, ny) && grid[ny][nx] !== -1 && grid[ny][nx] !== wallVal) {
            toWall.push([x, y]);
            break;
          }
        }
      }
    }
    for (const [wx, wy] of toWall) grid[wy][wx] = wallVal;
  }

  /**
   * Carves a wide, braided recursive-backtracker labyrinth inside a bounding box
   * ONLY on tiles allowed by insideMask(x, y). Ensures 2-tile-wide corridors + loops + dead-end loot spots.
   */
  function carveBraidedMaze(grid, bx, by, bw, bh, opts = {}) {
    const rng = opts.rng || createRng(42);
    const cellSpan = opts.cellSpan || 3; // 2 floor + 1 wall stride
    const braidRatio = opts.braidRatio ?? 0.35;
    const insideMask = opts.insideMask || (() => true);
    const wallVal = opts.wallVal ?? 2;

    const cols = Math.floor((bw - 1) / cellSpan);
    const rows = Math.floor((bh - 1) / cellSpan);
    if (cols < 2 || rows < 2) return { deadEnds: [], centers: [] };

    const visited = Array.from({ length: rows }, () => new Uint8Array(cols));
    const active = Array.from({ length: rows }, () => new Uint8Array(cols));

    const cellCenter = (cx, cy) => ({
      x: bx + 1 + cx * cellSpan,
      y: by + 1 + cy * cellSpan
    });

    for (let cy = 0; cy < rows; cy++) {
      for (let cx = 0; cx < cols; cx++) {
        const p = cellCenter(cx, cy);
        if (insideMask(p.x, p.y) && insideMask(p.x + 1, p.y + 1)) {
          active[cy][cx] = 1;
        }
      }
    }

    // Fill active region with walls first so passages carve cleanly
    for (let y = by; y < by + bh; y++) {
      for (let x = bx; x < bx + bw; x++) {
        if (inBounds(grid, x, y) && insideMask(x, y)) {
          grid[y][x] = wallVal;
        }
      }
    }

    // Start from middle active cell
    let startC = null;
    const midX = Math.floor(cols / 2);
    const midY = Math.floor(rows / 2);
    outer: for (let r = 0; r < Math.max(cols, rows); r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const cx = midX + dx;
          const cy = midY + dy;
          if (cx >= 0 && cx < cols && cy >= 0 && cy < rows && active[cy][cx]) {
            startC = { cx, cy };
            break outer;
          }
        }
      }
    }
    if (!startC) return { deadEnds: [], centers: [] };

    const carveCellFloor = (cx, cy) => {
      const p = cellCenter(cx, cy);
      carveRect(grid, p.x, p.y, 2, 2, 0);
    };

    const carveBetween = (cx1, cy1, cx2, cy2) => {
      const p1 = cellCenter(cx1, cy1);
      const p2 = cellCenter(cx2, cy2);
      const xMin = Math.min(p1.x, p2.x);
      const yMin = Math.min(p1.y, p2.y);
      const w = p1.x === p2.x ? 2 : cellSpan + 2;
      const h = p1.y === p2.y ? 2 : cellSpan + 2;
      carveRect(grid, xMin, yMin, w, h, 0);
    };

    const linkGraph = Array.from({ length: rows }, () =>
      Array.from({ length: cols }, () => [])
    );

    const stack = [startC];
    visited[startC.cy][startC.cx] = 1;
    carveCellFloor(startC.cx, startC.cy);

    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    while (stack.length) {
      const cur = stack[stack.length - 1];
      const candidates = [];
      for (const [dx, dy] of dirs) {
        const nx = cur.cx + dx;
        const ny = cur.cy + dy;
        if (nx >= 0 && nx < cols && ny >= 0 && ny < rows && active[ny][nx] && !visited[ny][nx]) {
          candidates.push({ cx: nx, cy: ny });
        }
      }
      if (candidates.length) {
        const pick = candidates[Math.floor(rng() * candidates.length)];
        visited[pick.cy][pick.cx] = 1;
        carveCellFloor(pick.cx, pick.cy);
        carveBetween(cur.cx, cur.cy, pick.cx, pick.cy);
        linkGraph[cur.cy][cur.cx].push(`${pick.cx},${pick.cy}`);
        linkGraph[pick.cy][pick.cx].push(`${cur.cx},${cur.cy}`);
        stack.push(pick);
      } else {
        stack.pop();
      }
    }

    // Also visit any disconnected active islands via nearest bridge
    for (let cy = 0; cy < rows; cy++) {
      for (let cx = 0; cx < cols; cx++) {
        if (!active[cy][cx] || visited[cy][cx]) continue;
        visited[cy][cx] = 1;
        carveCellFloor(cx, cy);
        for (const [dx, dy] of dirs) {
          const nx = cx + dx;
          const ny = cy + dy;
          if (nx >= 0 && nx < cols && ny >= 0 && ny < rows && visited[ny][nx]) {
            carveBetween(cx, cy, nx, ny);
            linkGraph[cy][cx].push(`${nx},${ny}`);
            linkGraph[ny][nx].push(`${cx},${cy}`);
            break;
          }
        }
      }
    }

    // Braid ratio: turn some dead ends into loops for thrilling ARPG kiting
    const deadEnds = [];
    const centers = [];
    for (let cy = 0; cy < rows; cy++) {
      for (let cx = 0; cx < cols; cx++) {
        if (!active[cy][cx]) continue;
        const p = cellCenter(cx, cy);
        centers.push({ cx, cy, x: p.x + 0.5, y: p.y + 0.5 });
        const deg = linkGraph[cy][cx].length;
        if (deg === 1) {
          const unlinkedActive = [];
          for (const [dx, dy] of dirs) {
            const nx = cx + dx;
            const ny = cy + dy;
            if (
              nx >= 0 && nx < cols && ny >= 0 && ny < rows &&
              active[ny][nx] &&
              !linkGraph[cy][cx].includes(`${nx},${ny}`)
            ) {
              unlinkedActive.push({ cx: nx, cy: ny });
            }
          }
          if (unlinkedActive.length && rng() < braidRatio) {
            const join = unlinkedActive[Math.floor(rng() * unlinkedActive.length)];
            carveBetween(cx, cy, join.cx, join.cy);
            linkGraph[cy][cx].push(`${join.cx},${join.cy}`);
            linkGraph[join.cy][join.cx].push(`${cx},${cy}`);
          } else {
            deadEnds.push({ x: p.x + 0.5, y: p.y + 0.5, tx: p.x, ty: p.y });
          }
        }
      }
    }
    return { deadEnds, centers };
  }

  /**
   * BFS Connectivity Audit + Optional Auto-Repair
   * Guarantees every POI (NPC, Quest Object, Boss, Gate entrance) is reachable from spawn.
   */
  function ensureConnectivity(grid, spawnX, spawnY, targets = []) {
    const h = grid.length;
    const w = grid[0].length;
    const isWalkable = (t) => t === 0 || t === 1 || t === 3 || t === 5 || t === 6;

    const runBfs = () => {
      const seen = new Uint8Array(w * h);
      const sx = Math.round(spawnX);
      const sy = Math.round(spawnY);
      if (!inBounds(grid, sx, sy)) return seen;
      const q = [[sx, sy]];
      seen[sy * w + sx] = 1;
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      let head = 0;
      while (head < q.length) {
        const [cx, cy] = q[head++];
        for (const [dx, dy] of dirs) {
          const nx = cx + dx;
          const ny = cy + dy;
          if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
            const idx = ny * w + nx;
            if (!seen[idx] && isWalkable(grid[ny][nx])) {
              seen[idx] = 1;
              q.push([nx, ny]);
            }
          }
        }
      }
      return seen;
    };

    let seen = runBfs();
    let repairs = 0;
    for (const tgt of targets) {
      const tx = Math.round(tgt.x);
      const ty = Math.round(tgt.y);
      if (!inBounds(grid, tx, ty)) continue;
      if (seen[ty * w + tx]) continue;

      // Connect isolated target to nearest reachable cell
      let bestDist = Infinity;
      let bestCell = [Math.round(spawnX), Math.round(spawnY)];
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (seen[y * w + x]) {
            const d = (x - tx) * (x - tx) + (y - ty) * (y - ty);
            if (d < bestDist) {
              bestDist = d;
              bestCell = [x, y];
            }
          }
        }
      }
      carveCorridor(grid, bestCell[0], bestCell[1], tx, ty, 1, 0);
      repairs += 1;
      seen = runBfs();
    }
    return repairs;
  }

  function updateFog(maze, wx, wy, visionRadius = 9.5) {
    if (!maze || !maze.fog) return 0;
    const w = maze.width;
    const h = maze.height;
    const fog = maze.fog;
    for (let i = 0; i < fog.length; i++) {
      if (fog[i] === 2) fog[i] = 1;
    }
    const minX = Math.max(0, Math.floor(wx - visionRadius));
    const maxX = Math.min(w - 1, Math.ceil(wx + visionRadius));
    const minY = Math.max(0, Math.floor(wy - visionRadius));
    const maxY = Math.min(h - 1, Math.ceil(wy + visionRadius));
    const r2 = visionRadius * visionRadius;
    let newlyRevealed = 0;

    for (let ty = minY; ty <= maxY; ty++) {
      for (let tx = minX; tx <= maxX; tx++) {
        const dx = (tx + 0.5) - wx;
        const dy = (ty + 0.5) - wy;
        if (dx * dx + dy * dy <= r2) {
          const idx = ty * w + tx;
          if (maze.map[ty][tx] !== -1) {
            if (fog[idx] === 0) newlyRevealed += 1;
            fog[idx] = 2;
          }
        }
      }
    }
    if (newlyRevealed > 0) {
      maze.revealedCount = (maze.revealedCount || 0) + newlyRevealed;
    }
    return newlyRevealed;
  }

  function drawMazeMap(ctx, maze, player, state, canvasW, canvasH, opts = {}) {
    if (!maze || !maze.map) return;
    const w = maze.width;
    const h = maze.height;
    const pad = opts.pad || 8;
    const fog = maze.fog;
    const scale = Math.min((canvasW - pad * 2) / w, (canvasH - pad * 2) / h);
    const ox = Math.floor((canvasW - w * scale) / 2);
    const oy = Math.floor((canvasH - h * scale) / 2);

    ctx.clearRect(0, 0, canvasW, canvasH);
    ctx.fillStyle = 'rgba(10, 6, 16, 0.92)';
    ctx.fillRect(0, 0, canvasW, canvasH);

    const unlocked = opts.unlockedGates || [];
    const showAll = !!opts.revealAll;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const tile = maze.map[y][x];
        if (tile === -1) continue;
        const f = showAll ? 2 : (fog ? fog[y * w + x] : 2);
        if (f === 0) continue;

        let col = '#6b4f3a';
        if (tile === 2) col = '#1b1124';
        else if (tile === 4) col = '#3c2535';
        else if (tile === 1) col = '#9a6b3b';
        else if (tile === 6) col = '#d97706';
        else if (tile === 3) col = '#16a34a';
        else if (tile === 5) {
          const gId = maze.gateCells && maze.gateCells[`${x},${y}`];
          col = unlocked.includes(gId) ? '#4b5563' : '#ef4444';
        }
        ctx.globalAlpha = f === 1 ? 0.55 : 0.95;
        ctx.fillStyle = col;
        ctx.fillRect(ox + x * scale, oy + y * scale, Math.ceil(scale), Math.ceil(scale));
      }
    }
    ctx.globalAlpha = 1;

    // Draw POIs on discovered tiles
    const isDiscovered = (tx, ty) => {
      if (showAll || !fog) return true;
      const ix = Math.max(0, Math.min(w - 1, Math.round(tx)));
      const iy = Math.max(0, Math.min(h - 1, Math.round(ty)));
      return fog[iy * w + ix] > 0;
    };

    const dot = (wx, wy, color, r = 3) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(ox + wx * scale, oy + wy * scale, r, 0, Math.PI * 2);
      ctx.fill();
    };

    if (state.npcs) {
      for (const npc of state.npcs) {
        if (isDiscovered(npc.x, npc.y) || showAll) {
          dot(npc.x, npc.y, '#38bdf8', Math.max(3, scale * 0.95));
        }
      }
    }
    if (state.questProps) {
      for (const qp of state.questProps) {
        if (!qp.collected && (isDiscovered(qp.x, qp.y) || showAll)) {
          dot(qp.x, qp.y, '#fbbf24', Math.max(2.5, scale * 0.8));
        }
      }
    }
    if (state.weaponDrops) {
      for (const wd of state.weaponDrops) {
        if (!wd.collected && isDiscovered(wd.x, wd.y)) {
          dot(wd.x, wd.y, '#c084fc', Math.max(2.5, scale * 0.8));
        }
      }
    }
    if (state.enemies) {
      for (const en of state.enemies) {
        if (en.hp <= 0) continue;
        if (!isDiscovered(en.x, en.y) && !en.isBoss) continue;
        dot(en.x, en.y, en.isBoss ? '#ef4444' : '#fb923c', en.isBoss ? Math.max(4.5, scale * 1.35) : Math.max(2, scale * 0.55));
      }
    }

    // Garfield blinking cursor
    if (player) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.arc(ox + player.x * scale, oy + player.y * scale, Math.max(3.5, scale * 1.15), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  global.MazeBuilder = {
    createRng,
    createGrid,
    inBounds,
    setTile,
    carveRect,
    carveCircle,
    carveEllipse,
    carveCorridor,
    wallExposedMask,
    carveBraidedMaze,
    ensureConnectivity,
    updateFog,
    drawMazeMap
  };
})(window);
