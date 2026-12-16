/* =========================================================================
   GARFIELD & COMIC CHARACTER SPRITE ENGINE (8x8 + 4x4 + INDEXEDDB CACHE)
   ========================================================================= */
const WALK_SPRITE_URL = 'sprites/garfield-walk.jpg';
const JUMP_SPRITE_URL = 'sprites/garfield-jump.jpg';
const SWIPE_SPRITE_URL = 'sprites/garfield-swipe.jpg';
const SLAM_SPRITE_URL = 'sprites/garfield-slam.jpg';

const walkSprite = { ready: false, status: '⏳', source: 'none', canvas: null, cellW: 0, cellH: 0, cols: 8, rows: 8 };
const jumpSprite = { ready: false, status: '⏳', source: 'none', canvas: null, cellW: 0, cellH: 0, cols: 8, rows: 8 };
const swipeSprite = { ready: false, status: '⏳', source: 'none', canvas: null, cellW: 0, cellH: 0, cols: 8, rows: 8 };
const slamSprite = { ready: false, status: '⏳', source: 'none', canvas: null, cellW: 0, cellH: 0, cols: 8, rows: 8 };

const SPRITE_MAP = {
  walk: walkSprite,
  jump: jumpSprite,
  swipe: swipeSprite,
  slam: slamSprite
};

const LASAGNA_SPLAT_URL = 'sprites/lasagna-splat.jpg?v=1';
const lasagnaSplatSprite = { ready: false, status: '⏳', source: 'http', canvas: null, cellW: 0, cellH: 0, cols: 2, rows: 2 };

const CHAR_SPRITE_DEFS = {
  // Common enemy 8x8 isometric matrices
  imp:        { url: 'sprites/enemy-imp.jpg?v=2',        cols: 8, rows: 8 },
  scale:      { url: 'sprites/enemy-scale.jpg?v=2',      cols: 8, rows: 8 },
  spider:     { url: 'sprites/enemy-spider.jpg?v=2',     cols: 8, rows: 8 },
  raisin:     { url: 'sprites/enemy-raisin.jpg?v=2',     cols: 8, rows: 8 },
  skeleton:   { url: 'sprites/enemy-skeleton.jpg?v=2',   cols: 8, rows: 8 },
  // Combat mini-boss & boss 8x8 isometric matrices
  nermal:     { url: 'sprites/char-nermal.jpg?v=2',      cols: 8, rows: 8 },
  binky:      { url: 'sprites/char-binky.jpg?v=2',       cols: 8, rows: 8 },
  mailman:    { url: 'sprites/char-mailman.jpg?v=2',     cols: 8, rows: 8 },
  jon:        { url: 'sprites/char-jon.jpg?v=2',         cols: 8, rows: 8 },
  liz:        { url: 'sprites/char-liz.jpg?v=2',         cols: 8, rows: 8 },
  lordMonday: { url: 'sprites/char-lord-monday.jpg?v=2', cols: 8, rows: 8 },
  // Friendly room cameos (4x4)
  odie:       { url: 'sprites/char-odie.jpg',            cols: 4, rows: 4 },
  arlene:     { url: 'sprites/char-arlene.jpg',          cols: 4, rows: 4 }
};

const CHAR_SPRITE_URLS = Object.fromEntries(
  Object.entries(CHAR_SPRITE_DEFS).map(([k, d]) => [k, d.url])
);

const CHAR_SPRITES = {};
Object.entries(CHAR_SPRITE_DEFS).forEach(([k, def]) => {
  CHAR_SPRITES[k] = { ready: false, status: '⏳', source: 'http', canvas: null, cellW: 0, cellH: 0, cols: def.cols, rows: def.rows };
});

const SpriteCache = {
  dbName: 'GarfieldSanctuaryDB',
  storeName: 'sprites',
  open() {
    return new Promise((resolve) => {
      try {
        if (!window.indexedDB) { resolve(null); return; }
        const req = indexedDB.open(this.dbName, 1);
        req.onupgradeneeded = (e) => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains(this.storeName)) {
            db.createObjectStore(this.storeName);
          }
        };
        req.onsuccess = (e) => resolve(e.target.result);
        req.onerror = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
  },
  async get(key) {
    const db = await this.open();
    if (!db) return null;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(this.storeName, 'readonly');
        const req = tx.objectStore(this.storeName).get(key);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
  },
  async set(key, blob) {
    const db = await this.open();
    if (!db) return false;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(this.storeName, 'readwrite');
        tx.objectStore(this.storeName).put(blob, key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (_) {
        resolve(false);
      }
    });
  },
  async clear() {
    const db = await this.open();
    if (!db) return;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(this.storeName, 'readwrite');
        tx.objectStore(this.storeName).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch (_) {
        resolve();
      }
    });
  }
};

function updateSpriteStatusUI() {
  const el = document.getElementById('sprite-status');
  const charReady = Object.values(CHAR_SPRITES).filter(s => s.ready).length;
  const charTotal = Object.keys(CHAR_SPRITES).length;
  if (el) {
    el.textContent = `Sprites: Walk ${walkSprite.status} • Jump ${jumpSprite.status} • Swipe ${swipeSprite.status} • Slam ${slamSprite.status} • Cast ${charReady}/${charTotal}`;
  }
  const updateBadge = (id, st) => {
    const b = document.getElementById(id);
    if (!b) return;
    if (st.ready && st.source === 'idb') {
      b.textContent = 'Cached ✅';
      b.classList.add('loaded');
    } else if (st.ready) {
      b.textContent = 'Loaded ✅';
      b.classList.add('loaded');
    } else {
      b.textContent = 'Fallback';
      b.classList.remove('loaded');
    }
  };
  updateBadge('badge-walk', walkSprite);
  updateBadge('badge-jump', jumpSprite);
  updateBadge('badge-swipe', swipeSprite);
  updateBadge('badge-slam', slamSprite);
}

/**
 * Processes an (cols x rows) sprite sheet onto an offscreen canvas and runs a
 * per-cell BFS border flood-fill from all 4 edges of each cell
 * (comparing against each cell's corner background color with RGB tolerance ~42
 * + soft 1px alpha feathering) to preserve white eyes and crisp ink outlines.
 */
function processSpriteSheet(img, targetState) {
  try {
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    const cols = targetState.cols || 8;
    const rows = targetState.rows || 8;
    if (!w || !h) {
      targetState.ready = false;
      targetState.status = '🎨';
      updateSpriteStatusUI();
      return;
    }

    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const octx = off.getContext('2d', { willReadFrequently: true });
    octx.drawImage(img, 0, 0);

    let imgData;
    try {
      imgData = octx.getImageData(0, 0, w, h);
    } catch (_) {
      targetState.canvas = off;
      targetState.cellW = w / cols;
      targetState.cellH = h / rows;
      targetState.ready = true;
      targetState.status = '✅';
      updateSpriteStatusUI();
      return;
    }

    const data = imgData.data;
    const tol = 34;
    const cellW = Math.floor(w / cols);
    const cellH = Math.floor(h / rows);

    const visited = new Uint8Array(w * h);
    const removed = new Uint8Array(w * h);
    const queue = new Int32Array(w * h);

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const x0 = col * cellW;
        const y0 = row * cellH;
        const x1 = (col === cols - 1 ? w : x0 + cellW) - 1;
        const y1 = (row === rows - 1 ? h : y0 + cellH) - 1;

        const cTL = (y0 * w + x0) * 4;
        const cTR = (y0 * w + x1) * 4;
        const cBL = (y1 * w + x0) * 4;
        const cBR = (y1 * w + x1) * 4;
        const bgR = Math.round((data[cTL] + data[cTR] + data[cBL] + data[cBR]) / 4);
        const bgG = Math.round((data[cTL + 1] + data[cTR + 1] + data[cBL + 1] + data[cBR + 1]) / 4);
        const bgB = Math.round((data[cTL + 2] + data[cTR + 2] + data[cBL + 2] + data[cBR + 2]) / 4);

        const isBg = (idx) => {
          const dr = Math.abs(data[idx] - bgR);
          const dg = Math.abs(data[idx + 1] - bgG);
          const db = Math.abs(data[idx + 2] - bgB);
          return dr <= tol && dg <= tol && db <= tol;
        };

        let head = 0;
        let tail = 0;
        const pushIfBg = (x, y) => {
          const p = y * w + x;
          if (visited[p]) return;
          visited[p] = 1;
          if (isBg(p * 4)) {
            queue[tail++] = p;
            removed[p] = 1;
            data[p * 4 + 3] = 0;
          }
        };

        for (let x = x0; x <= x1; x++) {
          pushIfBg(x, y0);
          pushIfBg(x, y1);
        }
        for (let y = y0; y <= y1; y++) {
          pushIfBg(x0, y);
          pushIfBg(x1, y);
        }

        while (head < tail) {
          const p = queue[head++];
          const x = p % w;
          const y = (p - x) / w;
          if (x > x0) pushIfBg(x - 1, y);
          if (x < x1) pushIfBg(x + 1, y);
          if (y > y0) pushIfBg(x, y - 1);
          if (y < y1) pushIfBg(x, y + 1);
        }
      }
    }

    const refR = data[0];
    const refG = data[1];
    const refB = data[2];
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const p = y * w + x;
        if (removed[p]) continue;
        if (removed[p - 1] || removed[p + 1] || removed[p - w] || removed[p + w]) {
          const idx = p * 4;
          const dist = Math.abs(data[idx] - refR) + Math.abs(data[idx + 1] - refG) + Math.abs(data[idx + 2] - refB);
          if (dist < tol * 4.2) {
            data[idx + 3] = Math.round(data[idx + 3] * 0.45);
          }
        }
      }
    }

    octx.putImageData(imgData, 0, 0);
    targetState.canvas = off;
    targetState.cellW = w / cols;
    targetState.cellH = h / rows;
    targetState.ready = true;
    targetState.status = '✅';
    updateSpriteStatusUI();
  } catch (_) {
    targetState.ready = false;
    targetState.status = '🎨';
    updateSpriteStatusUI();
  }
}

function loadSpriteFromSrc(src, targetState, sourceType, revokeAfter) {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    targetState.source = sourceType;
    processSpriteSheet(img, targetState);
    if (revokeAfter) {
      try { URL.revokeObjectURL(src); } catch (_) {}
    }
  };
  img.onerror = () => {
    targetState.ready = false;
    targetState.status = '🎨';
    targetState.source = 'none';
    updateSpriteStatusUI();
    if (revokeAfter) {
      try { URL.revokeObjectURL(src); } catch (_) {}
    }
  };
  img.src = src;
}

async function handleSpriteFile(file, kind) {
  if (!file || !SPRITE_MAP[kind]) return;
  const target = SPRITE_MAP[kind];
  const saved = await SpriteCache.set(kind, file);
  const objUrl = URL.createObjectURL(file);
  loadSpriteFromSrc(objUrl, target, saved ? 'idb' : 'file', true);
  const labels = { walk: '🐾 Walk', jump: '🦘 Jump', swipe: '⚔️ Claw Swipe', slam: '🍝 Lasagna Slam' };
  if (typeof showToast === 'function') {
    showToast(`${labels[kind]} Sheet ${saved ? 'Loaded & Cached!' : 'Loaded!'}`, 'rarity-magic');
  }
}

function assignDroppedFiles(fileList, forcedKind = null) {
  const files = Array.from(fileList || []).filter(
    f => f.type.startsWith('image/') || /\.(jpe?g|png|webp)$/i.test(f.name)
  );
  if (!files.length) return;
  if (forcedKind && files.length === 1) {
    handleSpriteFile(files[0], forcedKind);
    return;
  }

  const assigned = { walk: false, jump: false, swipe: false, slam: false };
  const unassigned = [];
  files.forEach(f => {
    const lower = f.name.toLowerCase();
    if ((lower.includes('slam') || lower.includes('lasagna') || lower.includes('nova') || lower.includes('splat')) && !assigned.slam) {
      assigned.slam = true;
      handleSpriteFile(f, 'slam');
    } else if ((lower.includes('swipe') || lower.includes('claw') || lower.includes('attack')) && !assigned.swipe) {
      assigned.swipe = true;
      handleSpriteFile(f, 'swipe');
    } else if ((lower.includes('fscv') || lower.includes('jump')) && !assigned.jump) {
      assigned.jump = true;
      handleSpriteFile(f, 'jump');
    } else if ((lower.includes('aodg') || lower.includes('walk') || lower.includes('idle')) && !assigned.walk) {
      assigned.walk = true;
      handleSpriteFile(f, 'walk');
    } else {
      unassigned.push(f);
    }
  });

  const order = ['walk', 'jump', 'swipe', 'slam'];
  unassigned.forEach(f => {
    const nextEmpty = order.find(k => !assigned[k] && !SPRITE_MAP[k].ready) || order.find(k => !assigned[k]);
    if (nextEmpty) {
      assigned[nextEmpty] = true;
      handleSpriteFile(f, nextEmpty);
    }
  });
}

async function initSprites() {
  const [cachedWalk, cachedJump, cachedSwipe, cachedSlam] = await Promise.all([
    SpriteCache.get('walk'),
    SpriteCache.get('jump'),
    SpriteCache.get('swipe'),
    SpriteCache.get('slam')
  ]);

  if (cachedWalk) loadSpriteFromSrc(URL.createObjectURL(cachedWalk), walkSprite, 'idb', true);
  else loadSpriteFromSrc(WALK_SPRITE_URL, walkSprite, 'http', false);

  if (cachedJump) loadSpriteFromSrc(URL.createObjectURL(cachedJump), jumpSprite, 'idb', true);
  else loadSpriteFromSrc(JUMP_SPRITE_URL, jumpSprite, 'http', false);

  if (cachedSwipe) loadSpriteFromSrc(URL.createObjectURL(cachedSwipe), swipeSprite, 'idb', true);
  else loadSpriteFromSrc(SWIPE_SPRITE_URL, swipeSprite, 'http', false);

  if (cachedSlam) loadSpriteFromSrc(URL.createObjectURL(cachedSlam), slamSprite, 'idb', true);
  else loadSpriteFromSrc(SLAM_SPRITE_URL, slamSprite, 'http', false);

  // Load all comic character sheets + 2x2 lasagna splatter sheet
  Object.entries(CHAR_SPRITE_URLS).forEach(([key, url]) => {
    loadSpriteFromSrc(url, CHAR_SPRITES[key], 'http', false);
  });
  loadSpriteFromSrc(LASAGNA_SPLAT_URL, lasagnaSplatSprite, 'http', false);
}

function drawLasagnaSplatSprite(ctx, variantIdx, centerX, centerY, drawW, drawH, flipX = false) {
  if (!lasagnaSplatSprite.ready || !lasagnaSplatSprite.canvas) return false;
  const idx = ((variantIdx | 0) % 4 + 4) % 4;
  const col = idx % 2;
  const row = Math.floor(idx / 2);
  ctx.save();
  ctx.translate(centerX, centerY);
  if (flipX) ctx.scale(-1, 1);
  ctx.drawImage(
    lasagnaSplatSprite.canvas,
    col * lasagnaSplatSprite.cellW,
    row * lasagnaSplatSprite.cellH,
    lasagnaSplatSprite.cellW,
    lasagnaSplatSprite.cellH,
    -drawW / 2,
    -drawH / 2,
    drawW,
    drawH
  );
  ctx.restore();
  return true;
}

function getCharacterRowFromScreenVec(sx, sy, rows = 8) {
  if (rows === 8) {
    // Exact 8-way isometric row mapping matching garfield-walk.jpg:
    // 0=S, 1=SW, 2=W, 3=NW, 4=N, 5=NE, 6=E, 7=SE
    const ang = Math.atan2(sy, sx);
    const shifted = ((ang - Math.PI / 2) + Math.PI * 2) % (Math.PI * 2);
    return Math.round(shifted / (Math.PI / 4)) % 8;
  }
  if (Math.abs(sx) >= Math.abs(sy)) {
    return sx < 0 ? 1 : 3; // 1 = West/Left, 3 = East/Right
  }
  return sy < 0 ? 2 : 0;   // 2 = North/Back, 0 = South/Front
}

function drawCharacterSprite(ctx, charKey, footX, footY, row, col, drawSize = 70, alpha = 1, hitFlash = false, scaleX = 1, scaleY = 1) {
  const sheet = CHAR_SPRITES[charKey];
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(footX, footY);
  if (scaleX !== 1 || scaleY !== 1) {
    ctx.scale(scaleX, scaleY);
  }

  if (sheet && sheet.ready && sheet.canvas) {
    const safeRow = Math.max(0, Math.min((sheet.rows || 4) - 1, row | 0));
    const safeCol = Math.max(0, Math.min((sheet.cols || 4) - 1, col | 0));
    if (hitFlash) {
      ctx.filter = 'brightness(2.2) contrast(1.2)';
    }
    ctx.drawImage(
      sheet.canvas,
      safeCol * sheet.cellW,
      safeRow * sheet.cellH,
      sheet.cellW,
      sheet.cellH,
      -drawSize / 2,
      -drawSize + 8,
      drawSize,
      drawSize
    );
  } else {
    ctx.fillStyle = hitFlash ? '#ffffff' : '#9a3412';
    ctx.beginPath();
    ctx.arc(0, -drawSize * 0.35, drawSize * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function renderTitleSpritePreviews(nowSec) {
  const titleEl = document.getElementById('title-overlay');
  if (titleEl && !titleEl.classList.contains('hidden')) {
    const frame = Math.floor(nowSec * 9) % 8;
    [
      { id: 'preview-walk-canvas', sheet: walkSprite },
      { id: 'preview-jump-canvas', sheet: jumpSprite },
      { id: 'preview-swipe-canvas', sheet: swipeSprite },
      { id: 'preview-slam-canvas', sheet: slamSprite }
    ].forEach(({ id, sheet }) => {
      const c = document.getElementById(id);
      if (!c) return;
      const pctx = c.getContext('2d');
      pctx.clearRect(0, 0, c.width, c.height);
      if (sheet.ready && sheet.canvas) {
        pctx.drawImage(sheet.canvas, frame * sheet.cellW, 0, sheet.cellW, sheet.cellH, 2, 2, c.width - 4, c.height - 4);
      }
    });
  }

  // Animated Jon Arbuckle preview inside Jon's Kitchen Upgrade Shop
  const shopModal = document.getElementById('shop-modal');
  if (shopModal && !shopModal.classList.contains('hidden')) {
    const jc = document.getElementById('jon-shop-canvas');
    if (jc && CHAR_SPRITES.jon && CHAR_SPRITES.jon.ready) {
      const jctx = jc.getContext('2d');
      jctx.clearRect(0, 0, jc.width, jc.height);
      const sh = CHAR_SPRITES.jon;
      const cols = sh.cols || 4;
      const col = Math.floor(nowSec * (cols >= 8 ? 8 : 4)) % cols;
      jctx.drawImage(sh.canvas, col * sh.cellW, 0, sh.cellW, sh.cellH, 2, 2, jc.width - 4, jc.height - 4);
    }
  }
}
