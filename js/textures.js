/**
 * Cartoon Isometric Tile Textures, Props & Parallax Level Backdrops
 * Pre-renders rich comic ink tiles (halftone Ben-Day dots, hatching, wood/linoleum/brick grain)
 * onto offscreen canvases once per level for 60 FPS stamping.
 */

(function (global) {
  const CACHE = {
    levelNum: -1,
    tiles: {},
    bgImages: {},
    bgLoaded: {}
  };

  function preloadBackground(levelNum, url) {
    if (CACHE.bgImages[levelNum]) return CACHE.bgImages[levelNum];
    const img = new Image();
    img.onload = () => { CACHE.bgLoaded[levelNum] = true; };
    img.onerror = () => { CACHE.bgLoaded[levelNum] = false; };
    img.src = url;
    CACHE.bgImages[levelNum] = img;
    return img;
  }

  function makeOffscreen(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function drawIsoDiamond(ctx, cx, cy, tw, th) {
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + tw / 2, cy + th / 2);
    ctx.lineTo(cx, cy + th);
    ctx.lineTo(cx - tw / 2, cy + th / 2);
    ctx.closePath();
  }

  function drawBenDayDots(ctx, cx, cy, tw, th, color, spacing = 7, r = 1.0) {
    ctx.save();
    drawIsoDiamond(ctx, cx, cy, tw, th);
    ctx.clip();
    ctx.fillStyle = color;
    for (let y = cy + 2; y < cy + th; y += spacing) {
      for (let x = cx - tw / 2; x < cx + tw / 2; x += spacing) {
        const shift = (Math.floor(y / spacing) % 2) * (spacing * 0.5);
        ctx.beginPath();
        ctx.arc(x + shift, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawIsoPrism(ctx, cx, cy, tw, th, depth, topColor, leftColor, rightColor, ink = '#140b18') {
    const hh = th / 2;
    const hw = tw / 2;

    // Top face (shifted up by depth)
    ctx.beginPath();
    ctx.moveTo(cx, cy - depth);
    ctx.lineTo(cx + hw, cy + hh - depth);
    ctx.lineTo(cx, cy + th - depth);
    ctx.lineTo(cx - hw, cy + hh - depth);
    ctx.closePath();
    ctx.fillStyle = topColor;
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Left vertical face
    ctx.beginPath();
    ctx.moveTo(cx - hw, cy + hh - depth);
    ctx.lineTo(cx, cy + th - depth);
    ctx.lineTo(cx, cy + th);
    ctx.lineTo(cx - hw, cy + hh);
    ctx.closePath();
    ctx.fillStyle = leftColor;
    ctx.fill();
    ctx.stroke();

    // Right vertical face
    ctx.beginPath();
    ctx.moveTo(cx + hw, cy + hh - depth);
    ctx.lineTo(cx, cy + th - depth);
    ctx.lineTo(cx, cy + th);
    ctx.lineTo(cx + hw, cy + hh);
    ctx.closePath();
    ctx.fillStyle = rightColor;
    ctx.fill();
    ctx.stroke();
  }

  function buildFloorVariant(pal, variantIdx, levelNum, tw, th) {
    const c = makeOffscreen(tw + 8, th + 20);
    const ctx = c.getContext('2d');
    const cx = Math.floor((tw + 8) / 2);
    const cy = 4;

    const topCol = variantIdx === 0 ? pal.floorA : variantIdx === 1 ? pal.floorB : pal.floorC || pal.floorA;
    // Slight dungeon cliff rim underneath outer edges
    drawIsoDiamond(ctx, cx, cy + 7, tw, th);
    ctx.fillStyle = pal.cliffLip || '#2a1622';
    ctx.fill();

    drawIsoDiamond(ctx, cx, cy, tw, th);
    ctx.fillStyle = topCol;
    ctx.fill();

    // Level-specific comic floor texture overlay
    ctx.save();
    drawIsoDiamond(ctx, cx, cy, tw, th);
    ctx.clip();

    if (levelNum === 1) {
      // Kitchen checkerboard + comic grout lines
      ctx.strokeStyle = 'rgba(20, 11, 24, 0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx - tw * 0.25, cy + th * 0.25);
      ctx.lineTo(cx + tw * 0.25, cy + th * 0.75);
      ctx.moveTo(cx + tw * 0.25, cy + th * 0.25);
      ctx.lineTo(cx - tw * 0.25, cy + th * 0.75);
      ctx.stroke();
    } else if (levelNum === 2) {
      // Harbor dock timber planks & brass nails
      ctx.strokeStyle = 'rgba(28, 15, 10, 0.34)';
      ctx.lineWidth = 1.2;
      for (let i = 1; i <= 3; i++) {
        const t = i / 4;
        ctx.beginPath();
        ctx.moveTo(cx - tw / 2 + tw * 0.5 * t, cy + th * 0.5 * t);
        ctx.lineTo(cx + tw * 0.5 * t, cy + th * 0.5 + th * 0.5 * t);
        ctx.stroke();
      }
    } else if (levelNum === 3) {
      // 3 AM Diner neon checkerboard / clinic terrazzo specs
      if (variantIdx === 1) {
        ctx.fillStyle = 'rgba(255,255,255,0.14)';
        ctx.fillRect(cx - 8, cy + th * 0.32, 16, 10);
      }
    } else {
      // Cathedral obsidian runes
      ctx.strokeStyle = 'rgba(249, 115, 22, 0.24)';
      ctx.lineWidth = 1.1;
      drawIsoDiamond(ctx, cx, cy + th * 0.2, tw * 0.55, th * 0.55);
      ctx.stroke();
    }

    drawBenDayDots(ctx, cx, cy, tw, th, 'rgba(0,0,0,0.08)', 8, 0.9);
    ctx.restore();

    drawIsoDiamond(ctx, cx, cy, tw, th);
    ctx.strokeStyle = 'rgba(20, 11, 24, 0.42)';
    ctx.lineWidth = 1.25;
    ctx.stroke();
    return c;
  }

  function buildPlatformStamp(pal, heightPx, tierLabel, tw, th) {
    const c = makeOffscreen(tw + 12, th + heightPx + 18);
    const ctx = c.getContext('2d');
    const cx = Math.floor((tw + 12) / 2);
    const cy = heightPx + 6;
    const isTier2 = heightPx > 35;

    const topCol = isTier2 ? '#fbbf24' : pal.platTop;
    const leftCol = isTier2 ? '#b45309' : pal.platLeft;
    const rightCol = isTier2 ? '#78350f' : pal.platRight;

    drawIsoPrism(ctx, cx, cy, tw, th, heightPx, topCol, leftCol, rightCol, '#140b18');

    // Top specular rim & halftone band
    drawBenDayDots(ctx, cx, cy - heightPx, tw, th, 'rgba(255,255,255,0.16)', 7, 1.0);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - tw * 0.42, cy - heightPx + th * 0.5);
    ctx.lineTo(cx, cy - heightPx + 3);
    ctx.lineTo(cx + tw * 0.42, cy - heightPx + th * 0.5);
    ctx.stroke();

    // Vertical comic side hatching marks
    ctx.strokeStyle = 'rgba(20, 11, 24, 0.35)';
    ctx.lineWidth = 1.2;
    for (let y = cy - heightPx + th * 0.72; y < cy + th * 0.72; y += 8) {
      ctx.beginPath();
      ctx.moveTo(cx - tw * 0.35, y);
      ctx.lineTo(cx - tw * 0.14, y + 5);
      ctx.stroke();
    }

    if (tierLabel) {
      ctx.fillStyle = 'rgba(20, 11, 24, 0.65)';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(tierLabel, cx, cy - heightPx + th * 0.56);
    }
    return c;
  }

  function buildWallStamp(pal, tw, th) {
    const hPx = 52;
    const c = makeOffscreen(tw + 12, th + hPx + 18);
    const ctx = c.getContext('2d');
    const cx = Math.floor((tw + 12) / 2);
    const cy = hPx + 6;

    drawIsoPrism(ctx, cx, cy, tw, th, hPx, pal.wallTop, pal.wallLeft, pal.wallRight, '#0f0814');

    // Comic brickwork & highlights on top
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(cx - tw * 0.42, cy - hPx + th * 0.5);
    ctx.lineTo(cx, cy - hPx + 3);
    ctx.lineTo(cx + tw * 0.42, cy - hPx + th * 0.5);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(15, 8, 20, 0.35)';
    ctx.lineWidth = 1.2;
    for (let step = 12; step < hPx - 6; step += 13) {
      ctx.beginPath();
      ctx.moveTo(cx - tw * 0.48, cy - hPx + th * 0.5 + step);
      ctx.lineTo(cx, cy - hPx + th + step);
      ctx.lineTo(cx + tw * 0.48, cy - hPx + th * 0.5 + step);
      ctx.stroke();
    }
    return c;
  }

  function ensureLevelTextures(levelDef, tw = 68, th = 34) {
    const lvlNum = levelDef.num || 1;
    const pal = levelDef.palette;
    if (levelDef.bgUrl) preloadBackground(lvlNum, levelDef.bgUrl);
    if (CACHE.levelNum === lvlNum && CACHE.tiles.wall) return CACHE.tiles;

    CACHE.levelNum = lvlNum;
    CACHE.tiles = {
      floor0: buildFloorVariant(pal, 0, lvlNum, tw, th),
      floor1: buildFloorVariant(pal, 1, lvlNum, tw, th),
      floor2: buildFloorVariant(pal, 2, lvlNum, tw, th),
      plat1: buildPlatformStamp(pal, 26, '', tw, th),
      plat2: buildPlatformStamp(pal, 52, 'II', tw, th),
      wall: buildWallStamp(pal, tw, th),
      pillar: buildPlatformStamp(pal, 46, '★', tw, th)
    };
    return CACHE.tiles;
  }

  function drawBackdrop(ctx, canvasW, canvasH, camX, camY, levelDef) {
    const lvlNum = levelDef ? levelDef.num : 1;
    const img = levelDef && levelDef.bgUrl ? preloadBackground(lvlNum, levelDef.bgUrl) : null;

    if (img && CACHE.bgLoaded[lvlNum] && img.naturalWidth > 0) {
      // Parallax wide illustration anchored smoothly to camera
      const scale = Math.max(canvasW / img.naturalWidth, canvasH / img.naturalHeight) * 1.12;
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      const maxShiftX = Math.max(10, (dw - canvasW) * 0.45);
      const maxShiftY = Math.max(10, (dh - canvasH) * 0.45);
      const px = Math.max(-maxShiftX, Math.min(maxShiftX, -camX * 0.14));
      const py = Math.max(-maxShiftY, Math.min(maxShiftY, -camY * 0.1));
      ctx.drawImage(img, (canvasW - dw) / 2 + px, (canvasH - dh) / 2 + py, dw, dh);

      // Subtle atmospheric wash so foreground isometric silhouettes stay crystal readable
      ctx.fillStyle = levelDef.backdropTint || 'rgba(12, 8, 22, 0.34)';
      ctx.fillRect(0, 0, canvasW, canvasH);
    } else {
      const grad = ctx.createRadialGradient(
        canvasW * 0.5, canvasH * 0.4, 80,
        canvasW * 0.5, canvasH * 0.5, Math.max(canvasW, canvasH) * 0.75
      );
      grad.addColorStop(0, levelDef?.palette?.skyTop || '#2b1b3a');
      grad.addColorStop(1, '#09060e');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvasW, canvasH);
    }
  }

  function drawComicProp(ctx, sx, sy, propKind) {
    ctx.save();
    ctx.strokeStyle = '#140b18';
    ctx.lineWidth = 2;

    if (propKind === 'fridge') {
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(sx - 18, sy - 66, 36, 60);
      ctx.strokeRect(sx - 18, sy - 66, 36, 60);
      ctx.beginPath(); ctx.moveTo(sx - 18, sy - 42); ctx.lineTo(sx + 18, sy - 42); ctx.stroke();
      ctx.fillStyle = '#38bdf8'; ctx.fillRect(sx + 8, sy - 58, 4, 10); ctx.fillRect(sx + 8, sy - 34, 4, 14);
    } else if (propKind === 'stove') {
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(sx - 20, sy - 44, 40, 38);
      ctx.strokeRect(sx - 20, sy - 44, 40, 38);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(sx - 12, sy - 26, 24, 14);
      ctx.strokeRect(sx - 12, sy - 26, 24, 14);
    } else if (propKind === 'crate_stack') {
      ctx.fillStyle = '#b45309';
      ctx.fillRect(sx - 19, sy - 46, 38, 40);
      ctx.strokeRect(sx - 19, sy - 46, 38, 40);
      ctx.beginPath();
      ctx.moveTo(sx - 19, sy - 46); ctx.lineTo(sx + 19, sy - 6);
      ctx.moveTo(sx + 19, sy - 46); ctx.lineTo(sx - 19, sy - 6);
      ctx.stroke();
    } else if (propKind === 'alarm_cage' || propKind === 'clock_gear') {
      ctx.fillStyle = '#d97706';
      ctx.beginPath(); ctx.arc(sx, sy - 34, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath(); ctx.arc(sx, sy - 34, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(sx, sy - 34); ctx.lineTo(sx, sy - 43);
      ctx.moveTo(sx, sy - 34); ctx.lineTo(sx + 7, sy - 34);
      ctx.stroke();
    } else {
      // Decorative comic stone pillar / urn
      ctx.fillStyle = '#7c2d12';
      ctx.fillRect(sx - 14, sy - 42, 28, 36);
      ctx.strokeRect(sx - 14, sy - 42, 28, 36);
    }
    ctx.restore();
  }

  function drawGateBarrier(ctx, sx, sy, unlocked, nowSec, tw, th) {
    ctx.save();
    if (unlocked) {
      drawIsoDiamond(ctx, sx, sy - th / 2, tw * 0.85, th * 0.85);
      ctx.fillStyle = 'rgba(74, 222, 128, 0.25)';
      ctx.fill();
      ctx.strokeStyle = '#16a34a';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
      return;
    }

    const pulse = 0.7 + Math.sin(nowSec * 6) * 0.3;
    drawIsoDiamond(ctx, sx, sy - th / 2, tw * 0.9, th * 0.9);
    ctx.fillStyle = `rgba(239, 68, 68, ${0.32 * pulse})`;
    ctx.fill();

    // Glowing prison laser beams + comic padlock emblem
    ctx.strokeStyle = `rgba(248, 113, 113, ${pulse})`;
    ctx.lineWidth = 3.2;
    for (let dx = -16; dx <= 16; dx += 8) {
      ctx.beginPath();
      ctx.moveTo(sx + dx, sy - 2);
      ctx.lineTo(sx + dx, sy - 54);
      ctx.stroke();
    }
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = '#140b18';
    ctx.lineWidth = 2;
    ctx.fillRect(sx - 9, sy - 34, 18, 14);
    ctx.strokeRect(sx - 9, sy - 34, 18, 14);
    ctx.restore();
  }

  global.CartoonTextures = {
    preloadBackground,
    ensureLevelTextures,
    drawBackdrop,
    drawComicProp,
    drawGateBarrier
  };
})(window);
