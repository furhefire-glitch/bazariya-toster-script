// Unified V2 Risograph Ink-Comic Renderer — supports 4-state gpt-image-2.5 kolobok sheets,
// 3 bespoke boss cutouts, hand-inked studio props, and wiki-faithful big-eye procedural fallbacks.

import { CHAR_MAP } from './characters.js';

const INK = '#161210';
const CREAM = '#efe6d0';
const RED = '#cf3f2f';
const OCHRE = '#e4a827';
const TEAL = '#2c5e54';
const MONO_FONT = '"JetBrains Mono", ui-monospace, Consolas, monospace';

let halftonePattern = null;
let grainCanvas = null;
let grainPattern = null;
let flashScratch = null;

export function ensurePatterns(ctx) {
  if (!halftonePattern) {
    const c = document.createElement('canvas');
    c.width = 10;
    c.height = 10;
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(22,18,16,0.22)';
    g.beginPath();
    g.arc(3, 3, 1.5, 0, Math.PI * 2);
    g.arc(8, 8, 1.25, 0, Math.PI * 2);
    g.fill();
    halftonePattern = ctx.createPattern(c, 'repeat');
  }
  if (!grainCanvas) {
    grainCanvas = document.createElement('canvas');
    grainCanvas.width = 160;
    grainCanvas.height = 160;
    const g = grainCanvas.getContext('2d');
    for (let i = 0; i < 620; i++) {
      const x = Math.random() * 160;
      const y = Math.random() * 160;
      g.fillStyle = Math.random() > 0.5 ? 'rgba(22,18,16,0.055)' : 'rgba(255,248,225,0.055)';
      g.fillRect(x, y, 2, 2);
    }
    grainPattern = ctx.createPattern(grainCanvas, 'repeat');
  }
  return { halftonePattern, grainPattern };
}

function getFlashScratch(w, h) {
  const cw = Math.max(16, Math.ceil(w));
  const ch = Math.max(16, Math.ceil(h));
  if (!flashScratch) flashScratch = document.createElement('canvas');
  if (flashScratch.width < cw || flashScratch.height < ch) {
    flashScratch.width = Math.max(flashScratch.width, cw);
    flashScratch.height = Math.max(flashScratch.height, ch);
  }
  return flashScratch;
}

export function drawAssetSprite(ctx, img, x, y, targetSize, opts = {}) {
  if (!img || !img.complete || img.naturalWidth === 0) return false;
  const aspect = img.naturalWidth / img.naturalHeight;
  let w = targetSize;
  let h = targetSize;
  if (aspect > 1) h = targetSize / aspect;
  else w = targetSize * aspect;

  const flash = opts.hitFlash || 0;
  if (flash > 0.08) {
    const pad = 4;
    const sc = getFlashScratch(w + pad * 2, h + pad * 2);
    const sctx = sc.getContext('2d');
    sctx.save();
    sctx.setTransform(1, 0, 0, 1, 0, 0);
    sctx.clearRect(0, 0, w + pad * 2, h + pad * 2);
    sctx.drawImage(img, pad, pad, w, h);
    sctx.globalCompositeOperation = 'source-atop';
    sctx.fillStyle = `rgba(255,248,230,${Math.min(0.85, flash)})`;
    sctx.fillRect(0, 0, w + pad * 2, h + pad * 2);
    sctx.restore();

    ctx.save();
    ctx.translate(x, y);
    if (opts.flipX) ctx.scale(-1, 1);
    if (opts.rot) ctx.rotate(opts.rot);
    if (opts.sx || opts.sy) ctx.scale(opts.sx || 1, opts.sy || 1);
    if (opts.alpha != null) ctx.globalAlpha = opts.alpha;
    ctx.drawImage(sc, 0, 0, w + pad * 2, h + pad * 2, -w / 2 - pad, -h / 2 - pad, w + pad * 2, h + pad * 2);
    ctx.restore();
    return true;
  }

  ctx.save();
  ctx.translate(x, y);
  if (opts.flipX) ctx.scale(-1, 1);
  if (opts.rot) ctx.rotate(opts.rot);
  if (opts.sx || opts.sy) ctx.scale(opts.sx || 1, opts.sy || 1);
  if (opts.alpha != null) ctx.globalAlpha = opts.alpha;
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  ctx.restore();
  return true;
}

export function drawCoverProp(ctx, cv, assets = {}) {
  const key = cv.kind === 'amp' ? 'propAmp' : cv.kind === 'barrel' ? 'propBarrel' : cv.kind === 'mail' ? 'propMail' : 'propCrate';
  const img = assets[key];
  ctx.save();
  ctx.fillStyle = 'rgba(22,18,16,0.28)';
  ctx.beginPath();
  ctx.ellipse(cv.x + cv.w / 2 + 3, cv.y + cv.h - 2, cv.w * 0.56, cv.h * 0.25, 0, 0, Math.PI * 2);
  ctx.fill();
  if (img && img.complete && img.naturalWidth > 0) {
    drawAssetSprite(ctx, img, cv.x + cv.w / 2, cv.y + cv.h / 2 - 4, Math.max(cv.w, cv.h) * 1.18);
    ctx.restore();
    return;
  }
  // Crisp fallback
  ctx.fillStyle = cv.kind === 'crate' ? '#a66e3c' : cv.kind === 'barrel' ? '#7a4b26' : '#3d454c';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(cv.x, cv.y, cv.w, cv.h, 6);
  ctx.fill(); ctx.stroke();
  ctx.restore();
}

export function drawCharacter(ctx, charOrId, x, y, radius, opts = {}) {
  const ch = typeof charOrId === 'string' ? CHAR_MAP[charOrId] : charOrId;
  if (!ch) return;
  const { halftonePattern: ht } = ensurePatterns(ctx);
  const t = opts.time || 0;
  const aim = opts.aim ?? 0;
  const hitFlash = opts.hitFlash || 0;
  const hat = opts.hat || 'none';
  const assets = opts.assets || {};
  const shadow = ch.kind === 'shadow';
  const sx = opts.sx || 1;
  const sy = opts.sy || 1;
  const bob = opts.bob || 0;
  const emo = opts.emotion || (ch.face === 'sweat' ? 'panic' : ch.face === 'grin' || ch.face === 'goofy' ? 'angry' : 'idle');

  ctx.save();
  ctx.translate(x, y + bob);

  if (!opts.noShadow) {
    ctx.fillStyle = 'rgba(22,18,16,0.32)';
    ctx.beginPath();
    ctx.ellipse(0, radius * 0.86 - bob * 0.45, radius * 0.94, radius * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Mafia highlight ring during Night phase!
  if (opts.isMafia && !opts.portrait) {
    ctx.save();
    ctx.strokeStyle = RED;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, radius + 8 + Math.sin(t * 14) * 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Shadow static aura
  if (shadow && !opts.portrait) {
    ctx.save();
    ctx.strokeStyle = ch.whiteEyes ? '#fffdf5' : OCHRE;
    ctx.lineWidth = 2.6;
    for (let i = 0; i < 10; i++) {
      const a = t * 1.9 + (i * Math.PI * 2) / 10;
      const r1 = radius * 1.05;
      const r2 = radius * (1.28 + 0.16 * Math.sin(t * 14 + i * 2.1));
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
      ctx.lineTo(Math.cos(a + 0.12) * r2, Math.sin(a + 0.12) * r2);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (opts.marked) {
    ctx.save();
    ctx.strokeStyle = RED;
    ctx.lineWidth = 3.2;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, radius + 10 + Math.sin(t * 12) * 2, t * 2, t * 2 + Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const facingLeft = Math.cos(aim) < -0.1;

  // Special hero / boss cutouts
  if (ch.id === 'toster' || ch.id === 'tostergpt') {
    if (ch.id === 'tostergpt' && !opts.portrait) {
      ctx.save();
      ctx.strokeStyle = '#fffdf5';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i < 12; i++) {
        const a = t * 2.4 + (i * Math.PI * 2) / 12;
        ctx.moveTo(Math.cos(a) * radius * 1.04, Math.sin(a) * radius * 1.04);
        ctx.lineTo(Math.cos(a) * radius * (1.36 + 0.14 * Math.sin(t * 16 + i)), Math.sin(a) * radius * (1.36 + 0.14 * Math.sin(t * 16 + i)));
      }
      ctx.stroke();
      ctx.restore();
    }
    const used = drawAssetSprite(ctx, assets.toster, 0, -radius * 0.08, radius * 2.55, {
      flipX: facingLeft, sx, sy, rot: opts.tilt || 0, hitFlash: ch.id === 'tostergpt' ? Math.max(hitFlash, Math.sin(t * 18) > 0.72 ? 0.55 : 0) : hitFlash,
    });
    if (!used) drawProceduralToaster(ctx, radius, sx, sy, hitFlash, facingLeft, t);
    if (ch.id === 'tostergpt') {
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.ellipse(-radius * 0.25, -radius * 0.02, radius * 0.17, radius * 0.2, 0, 0, Math.PI * 2);
      ctx.ellipse(radius * 0.25, -radius * 0.02, radius * 0.17, radius * 0.2, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }
    if (hat && hat !== 'none' && !opts.portrait) drawHat(ctx, hat, radius * 0.96);
    ctx.restore();
    return;
  }

  if (ch.id === 'gemma') {
    const used = drawAssetSprite(ctx, assets.gemma, 0, opts.portrait ? 2 : -radius * 0.12, radius * (opts.portrait ? 2.35 : 2.68), {
      flipX: !opts.portrait && facingLeft, sx, sy, rot: opts.tilt || 0, hitFlash,
    });
    if (!used) {
      drawKolobokBody(ctx, { id: 'gemma', colors: ['#f2dfca', '#dcc0a4'], accent: OCHRE, face: 'calm', female: true }, radius, sx, sy, hitFlash, ht, t, aim, emo);
      drawHat(ctx, 'bowler', radius);
    }
    if (hat && hat !== 'none' && !opts.portrait) drawHat(ctx, hat, radius * 0.94);
    ctx.restore();
    return;
  }

  if (ch.id === 'dolk' || ch.id === 'inimeg' || ch.id === 'hctiwt') {
    const bImg = ch.id === 'dolk' ? assets.bossShadow : ch.id === 'inimeg' ? assets.bossInimeg : assets.bossHctiwt;
    if (bImg?.complete && bImg.naturalWidth > 0) {
      drawAssetSprite(ctx, bImg, 0, 0, opts.portrait ? radius * 2.45 : radius * 2.65, {
        flipX: !opts.portrait && facingLeft, sx, sy, hitFlash,
      });
      ctx.restore();
      return;
    }
  }

  // Disguised MiMo box form
  if (opts.boxForm) {
    if (assets.propMail?.complete && assets.propMail.naturalWidth > 0) {
      drawAssetSprite(ctx, assets.propMail, 0, 0, radius * 2.3, { sx, sy, hitFlash });
    } else {
      ctx.save();
      ctx.scale(sx, sy);
      ctx.fillStyle = hitFlash > 0.08 ? CREAM : '#b37a4c';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(-radius * 0.85, -radius * 0.8, radius * 1.7, radius * 1.6, 5); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  // REAL gpt-image-2.5 4-STATE KOLOBOK SPRITES!! (idle / angry / panic / shock)
  const kStates = assets.koloboks?.[ch.id];
  const stateImg = kStates?.[emo] || kStates?.idle || kStates?.angry;
  if (stateImg?.complete && stateImg.naturalWidth > 0) {
    const used = drawAssetSprite(ctx, stateImg, 0, 0, radius * 2.28, {
      flipX: !opts.portrait && facingLeft,
      sx,
      sy,
      rot: opts.tilt || 0,
      hitFlash,
    });
    if (used) {
      // Preserve iconic silhouettes (bunny ears, antennas, whale fin) while still showing mafia/setting hats nicely!
      const noHatIds = new Set(['glm', 'twitch', 'deepseek', 'aki', 'mimo']);
      if (opts.isMafia && !opts.portrait) drawHat(ctx, 'mafia', radius * 0.88);
      else if (hat && hat !== 'none' && !opts.portrait && !noHatIds.has(ch.id)) drawHat(ctx, hat, radius * 0.92);
      if (opts.censored) drawCensorOverlay(ctx, radius);
      ctx.restore();
      return;
    }
  }

  // Upgraded BIG-EYE wiki-faithful procedural kolobok fallback!
  drawBackAccessories(ctx, ch, radius, hitFlash);
  drawKolobokBody(ctx, ch, radius, sx, sy, hitFlash, ht, t, aim, emo);
  drawFrontAccessories(ctx, ch, radius, hitFlash, t, opts.maskOn);

  if (opts.isMafia && !opts.portrait) drawHat(ctx, 'mafia', radius);
  else if (hat && hat !== 'none' && !opts.portrait) drawHat(ctx, hat, radius);
  else if ((ch.id === 'inimeg' || ch.id === 'hctiwt') && !opts.portrait) drawHat(ctx, 'crown', radius);

  if (opts.censored) drawCensorOverlay(ctx, radius);
  ctx.restore();
}

function drawCensorOverlay(ctx, radius) {
  ctx.save();
  ctx.rotate(-0.08);
  ctx.fillStyle = INK;
  ctx.strokeStyle = RED;
  ctx.lineWidth = 2.4;
  ctx.fillRect(-radius * 1.25, -radius * 0.2, radius * 2.5, radius * 0.4);
  ctx.strokeRect(-radius * 1.25, -radius * 0.2, radius * 2.5, radius * 0.4);
  ctx.restore();
}

function drawBackAccessories(ctx, ch, r, hitFlash) {
  if (hitFlash > 0.2) return;
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(2.2, r * 0.1);
  if (ch.id === 'glm') {
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.rotate(side * 0.22);
      ctx.fillStyle = '#6c7075';
      ctx.beginPath(); ctx.ellipse(side * r * 0.35, -r * 1.05, r * 0.2, r * 0.45, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d9b5b2';
      ctx.beginPath(); ctx.ellipse(side * r * 0.35, -r * 1.05, r * 0.08, r * 0.26, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  } else if (ch.id === 'aki') {
    // Canonical deer antlers from wiki!
    ctx.strokeStyle = '#6b4226';
    ctx.lineWidth = Math.max(3, r * 0.13);
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * r * 0.35, -r * 0.8);
      ctx.lineTo(side * r * 0.65, -r * 1.25);
      ctx.moveTo(side * r * 0.5, -r * 1.02);
      ctx.lineTo(side * r * 0.28, -r * 1.18);
      ctx.stroke();
    }
  } else if (ch.id === 'twitch' || ch.id === 'hctiwt') {
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(side * r * 0.32, -r * 0.84); ctx.lineTo(side * r * 0.56, -r * 1.28); ctx.stroke();
      ctx.fillStyle = ch.kind === 'shadow' ? '#fffdf5' : '#b27af0';
      ctx.beginPath(); ctx.arc(side * r * 0.56, -r * 1.28, r * 0.14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  } else if (ch.id === 'mimo') {
    ctx.fillStyle = '#d69745';
    ctx.beginPath();
    ctx.roundRect(-r * 1.14, -r * 0.18, r * 0.28, r * 0.32, 4);
    ctx.roundRect(r * 0.86, -r * 0.18, r * 0.28, r * 0.32, 4);
    ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

function drawFrontAccessories(ctx, ch, r, hitFlash, t, maskOn = true) {
  if (hitFlash > 0.2) return;
  const lw = Math.max(1.9, r * 0.085);
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw;

  switch (ch.id) {
    case 'mask':
      if (maskOn) {
        // Theater masquerade mask hiding eyes!
        ctx.fillStyle = CREAM;
        ctx.beginPath();
        ctx.moveTo(-r * 0.78, -r * 0.36);
        ctx.quadraticCurveTo(0, -r * 0.66, r * 0.78, -r * 0.36);
        ctx.quadraticCurveTo(r * 0.72, r * 0.16, 0, r * 0.1);
        ctx.quadraticCurveTo(-r * 0.72, r * 0.16, -r * 0.78, -r * 0.36);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.ellipse(-r * 0.3, -r * 0.15, r * 0.18, r * 0.11, -0.15, 0, Math.PI * 2);
        ctx.ellipse(r * 0.3, -r * 0.15, r * 0.18, r * 0.11, 0.15, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'bulka':
      // Bureaucratic toast-clip name tag!
      ctx.fillStyle = CREAM;
      ctx.fillRect(-r * 0.45, r * 0.62, r * 0.9, r * 0.3);
      ctx.strokeRect(-r * 0.45, r * 0.62, r * 0.9, r * 0.3);
      ctx.fillStyle = RED;
      ctx.fillRect(-r * 0.36, r * 0.72, r * 0.72, r * 0.09);
      break;
    case 'perplexity':
      ctx.fillStyle = 'rgba(168,224,245,0.22)';
      ctx.beginPath();
      ctx.arc(-r * 0.28, -r * 0.1, r * 0.3, 0, Math.PI * 2);
      ctx.arc(r * 0.28, -r * 0.1, r * 0.3, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-r * 0.02, -r * 0.1); ctx.lineTo(r * 0.02, -r * 0.1); ctx.stroke();
      break;
    case 'gigachat':
      ctx.strokeRect(-r * 0.58, -r * 0.36, r * 0.5, r * 0.42);
      ctx.strokeRect(r * 0.08, -r * 0.36, r * 0.5, r * 0.42);
      ctx.fillStyle = '#227a45';
      ctx.beginPath();
      ctx.moveTo(0, r * 0.64); ctx.lineTo(-r * 0.16, r * 0.94); ctx.lineTo(0, r * 1.05); ctx.lineTo(r * 0.16, r * 0.94);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      break;
    case 'devstral':
      ctx.fillStyle = CREAM;
      ctx.fillRect(r * 0.22, r * 0.34, r * 0.7, r * 0.15);
      ctx.strokeRect(r * 0.22, r * 0.34, r * 0.7, r * 0.15);
      ctx.fillStyle = RED;
      ctx.fillRect(r * 0.8, r * 0.34, r * 0.12, r * 0.15);
      ctx.fillStyle = 'rgba(239,230,208,0.72)';
      ctx.beginPath(); ctx.arc(r * 0.98, r * 0.12 - Math.sin(t * 4) * 3, r * 0.12, 0, Math.PI * 2); ctx.fill();
      break;
    case 'yandexgpt':
      ctx.save(); ctx.rotate(-0.24);
      ctx.fillStyle = RED;
      ctx.fillRect(-r * 0.56, -r * 0.78, r * 1.12, r * 0.22);
      ctx.strokeRect(-r * 0.56, -r * 0.78, r * 1.12, r * 0.22);
      ctx.restore();
      break;
    case 'alice':
      ctx.fillStyle = '#e6c6ff';
      ctx.beginPath(); ctx.arc(r * 0.72, -r * 0.46, r * 0.19, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#510fb8';
      ctx.beginPath(); ctx.arc(r * 0.72, -r * 0.46, r * 0.08, 0, Math.PI * 2); ctx.fill();
      break;
    case 'codex':
      ctx.fillStyle = '#24214d';
      ctx.beginPath(); ctx.roundRect(-r * 0.5, -r * 0.88, r * 1.0, r * 0.34, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#a8e0f5';
      ctx.font = `900 ${Math.max(8, r * 0.28)}px ${MONO_FONT}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('</>', 0, -r * 0.71);
      break;
    case 'kimi':
      ctx.fillStyle = '#f6c92d';
      ctx.beginPath(); ctx.arc(r * 0.56, -r * 0.58, r * 0.22, 0.3, Math.PI * 1.7); ctx.fill(); ctx.stroke();
      break;
    case 'flash':
      ctx.fillStyle = '#fff59c';
      ctx.beginPath();
      ctx.moveTo(r * 0.08, -r * 0.94); ctx.lineTo(-r * 0.16, -r * 0.56); ctx.lineTo(r * 0.04, -r * 0.56);
      ctx.lineTo(-r * 0.1, -r * 0.26); ctx.lineTo(r * 0.2, -r * 0.62); ctx.lineTo(0, -r * 0.62);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      break;
    case 'anon':
      ctx.fillStyle = CREAM;
      ctx.font = `900 ${Math.max(10, r * 0.48)}px ${MONO_FONT}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('?', 0, -r * 0.66);
      break;
    case 'astra':
      ctx.fillStyle = '#b4f3ff';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.88); ctx.lineTo(r * 0.12, -r * 0.64); ctx.lineTo(r * 0.32, -r * 0.56);
      ctx.lineTo(r * 0.12, -r * 0.48); ctx.lineTo(0, -r * 0.24); ctx.lineTo(-r * 0.12, -r * 0.48);
      ctx.lineTo(-r * 0.32, -r * 0.56); ctx.lineTo(-r * 0.12, -r * 0.64);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      break;
    case 'fable':
      ctx.fillStyle = CREAM;
      ctx.beginPath();
      ctx.moveTo(-r * 0.48, -r * 0.64); ctx.quadraticCurveTo(-r * 0.96, -r * 1.16, -r * 0.16, -r * 1.06);
      ctx.quadraticCurveTo(-r * 0.26, -r * 0.72, -r * 0.48, -r * 0.64);
      ctx.fill(); ctx.stroke();
      break;
    case 'haiku':
      ctx.fillStyle = '#6da65a';
      ctx.beginPath(); ctx.ellipse(-r * 0.48, -r * 0.76, r * 0.28, r * 0.12, -0.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      break;
    case 'pixtral':
      ctx.fillStyle = CREAM;
      ctx.fillRect(r * 0.46, -r * 0.74, r * 0.22, r * 0.22); ctx.strokeRect(r * 0.46, -r * 0.74, r * 0.22, r * 0.22);
      ctx.fillRect(r * 0.64, -r * 0.52, r * 0.15, r * 0.15); ctx.strokeRect(r * 0.64, -r * 0.52, r * 0.15, r * 0.15);
      break;
    case 'minimax':
      ctx.fillStyle = 'rgba(239,230,208,0.86)';
      ctx.beginPath();
      ctx.arc(-r * 0.84, r * 0.22, r * 0.19, 0, Math.PI * 2);
      ctx.arc(-r * 1.0, r * 0.08, r * 0.12, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      break;
    case 'solar':
      ctx.fillStyle = OCHRE;
      ctx.beginPath(); ctx.arc(0, -r * 0.76, r * 0.19, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      break;
    case 'deepseek':
      ctx.fillStyle = '#38638d';
      ctx.beginPath(); ctx.moveTo(-r * 0.14, -r * 0.88); ctx.quadraticCurveTo(r * 0.08, -r * 1.24, r * 0.34, -r * 0.94); ctx.closePath(); ctx.fill(); ctx.stroke();
      break;
  }
  ctx.restore();
}

function drawKolobokBody(ctx, ch, radius, sx, sy, hitFlash, ht, t, aim, emo) {
  ctx.save();
  ctx.scale(sx, sy);

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.clip();

  if (hitFlash > 0.08) {
    ctx.fillStyle = CREAM;
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
  } else if (ch.rainbow) {
    const cols = ch.colors;
    const rot = ch.kind === 'shadow' ? -t * 1.4 : t * 0.3;
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = cols[i % cols.length];
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, radius * 1.35, rot + (i * Math.PI) / 2, rot + ((i + 1) * Math.PI) / 2 + 0.05);
      ctx.closePath(); ctx.fill();
    }
  } else {
    const g = ctx.createRadialGradient(-radius * 0.32, -radius * 0.34, radius * 0.12, 0, 0, radius * 1.15);
    g.addColorStop(0, ch.colors[0]);
    g.addColorStop(1, ch.colors[1] || ch.colors[0]);
    ctx.fillStyle = g;
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
  }

  if (hitFlash <= 0.08) {
    if (ch.striped) {
      ctx.fillStyle = 'rgba(22,18,16,0.28)';
      for (let i = -3; i <= 3; i++) ctx.fillRect(-radius, i * radius * 0.25, radius * 2, radius * 0.09);
    }
    if (ch.matrix) {
      ctx.fillStyle = ch.kind === 'shadow' ? 'rgba(255,253,245,0.48)' : 'rgba(239,230,208,0.45)';
      ctx.font = `800 ${Math.max(7, radius * 0.34)}px ${MONO_FONT}`;
      const glyphs = ch.kind === 'shadow' ? ['!', '?', '0', 'Я'] : ['>', ':', 'Б', 'О'];
      for (let i = 0; i < 8; i++) {
        ctx.fillText(glyphs[i % glyphs.length], ((i * 29 + Math.floor(t * 2)) % 140 - 70) * radius / 72, ((i * 43) % 140 - 70) * radius / 72);
      }
    }
    if (ht) {
      ctx.fillStyle = ht;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.arc(-radius * 0.34, -radius * 0.34, radius * 0.96, 0, Math.PI * 2, true);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,248,225,0.24)';
    ctx.beginPath();
    ctx.ellipse(-radius * 0.38, -radius * 0.44, radius * 0.36, radius * 0.16, -0.55, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(3, radius * 0.13);
  ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2); ctx.stroke();

  // BIG expressive wiki-style faces filling ~70% of the ball!
  const fx = Math.cos(aim) * radius * 0.12;
  const fy = Math.sin(aim) * radius * 0.08 - radius * 0.02;
  drawKolobokFace(ctx, ch, fx, fy, radius, t, emo);

  ctx.restore();
}

function drawKolobokFace(ctx, ch, fx, fy, r, t, emo) {
  const face = emo === 'shock' ? 'wide' : emo === 'panic' ? 'sweat' : emo === 'angry' ? 'grin' : (ch.face || 'angry');
  const eyeOffX = r * 0.3;
  const eyeY = fy - r * 0.12;
  const eyeR = r * 0.27;
  const lw = Math.max(2.1, r * 0.1);
  const blinking = ch.face !== 'shadow' && emo === 'idle' && Math.sin(t * 1.1 + r * 0.37) > 0.985;
  const sclera = ch.whiteEyes ? '#ffffff' : ch.face === 'shadow' ? '#f6c92d' : '#fffdf5';

  for (const side of [-1, 1]) {
    const ex = fx + side * eyeOffX;
    if (blinking) {
      ctx.strokeStyle = INK; ctx.lineWidth = lw;
      ctx.beginPath(); ctx.moveTo(ex - eyeR * 0.85, eyeY); ctx.lineTo(ex + eyeR * 0.85, eyeY); ctx.stroke();
      continue;
    }
    ctx.fillStyle = sclera; ctx.strokeStyle = INK; ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.ellipse(ex, eyeY, eyeR * 0.9, eyeR * (face === 'wide' ? 1.15 : 1.02), 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    if (!ch.whiteEyes) {
      const pr = face === 'wide' ? eyeR * 0.28 : eyeR * 0.4;
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.arc(ex + side * -eyeR * 0.08, eyeY + eyeR * 0.05, pr, 0, Math.PI * 2); ctx.fill();
    }

    if (ch.female) {
      ctx.strokeStyle = INK; ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(ex + side * eyeR * 0.65, eyeY - eyeR * 0.52); ctx.lineTo(ex + side * eyeR * 1.15, eyeY - eyeR * 0.82);
      ctx.moveTo(ex + side * eyeR * 0.78, eyeY - eyeR * 0.18); ctx.lineTo(ex + side * eyeR * 1.2, eyeY - eyeR * 0.32);
      ctx.stroke();
    }

    // Thick angry comic brows
    ctx.strokeStyle = INK; ctx.lineWidth = lw * 1.5; ctx.lineCap = 'round';
    ctx.beginPath();
    if (face === 'sweat') {
      ctx.moveTo(ex - side * eyeR * 0.72, eyeY - eyeR * 1.18); ctx.lineTo(ex + side * eyeR * 0.78, eyeY - eyeR * 0.82);
    } else if (face !== 'wide') {
      const tilt = face === 'narrow' || face === 'smirk' ? 0.28 : 0.48;
      ctx.moveTo(ex - side * eyeR * 0.9, eyeY - eyeR * (1.0 - tilt));
      ctx.lineTo(ex + side * eyeR * 0.78, eyeY - eyeR * (1.0 + tilt * 0.65));
    }
    ctx.stroke();
  }

  if (face === 'sweat') {
    ctx.fillStyle = '#a8e0f5'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.6, r * 0.07);
    ctx.beginPath();
    ctx.moveTo(fx - r * 0.68, fy - r * 0.54);
    ctx.quadraticCurveTo(fx - r * 0.88, fy - r * 0.14, fx - r * 0.68, fy - r * 0.12);
    ctx.quadraticCurveTo(fx - r * 0.48, fy - r * 0.14, fx - r * 0.68, fy - r * 0.54);
    ctx.fill(); ctx.stroke();
  }

  const my = fy + r * 0.36;
  ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.lineCap = 'round';
  if (face === 'grin' || face === 'goofy') {
    ctx.fillStyle = '#fffdf5';
    ctx.beginPath(); ctx.arc(fx, my - r * 0.08, r * 0.48, 0.06, Math.PI - 0.06); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = RED;
    ctx.beginPath(); ctx.ellipse(fx, my + r * 0.24, r * 0.21, r * 0.11, 0, 0, Math.PI * 2); ctx.fill();
  } else if (face === 'wide') {
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.ellipse(fx, my + r * 0.08, r * 0.22, r * 0.26, 0, 0, Math.PI * 2); ctx.fill();
  } else if (face === 'sweat') {
    ctx.fillStyle = '#fffdf5';
    ctx.beginPath(); ctx.roundRect(fx - r * 0.34, my - r * 0.06, r * 0.68, r * 0.26, r * 0.08); ctx.fill(); ctx.stroke();
  } else if (face === 'smirk') {
    ctx.beginPath(); ctx.moveTo(fx - r * 0.26, my + r * 0.08); ctx.quadraticCurveTo(fx + r * 0.08, my + r * 0.16, fx + r * 0.38, my - r * 0.08); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(fx - r * 0.36, my + r * 0.12); ctx.quadraticCurveTo(fx, my - r * 0.06, fx + r * 0.36, my + r * 0.1); ctx.stroke();
  }
}

function drawProceduralToaster(ctx, r, sx, sy, hitFlash, flip, t) {
  ctx.save();
  ctx.scale(flip ? -sx : sx, sy);
  const pop = Math.sin(t * 9) * 1.5;
  ctx.fillStyle = hitFlash > 0.08 ? CREAM : '#d69745';
  ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2.6, r * 0.12);
  ctx.beginPath(); ctx.roundRect(-r * 0.56, -r * 1.15 + pop, r * 1.12, r * 0.65, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = hitFlash > 0.08 ? CREAM : TEAL;
  ctx.beginPath(); ctx.roundRect(-r * 0.92, -r * 0.72, r * 1.84, r * 1.52, r * 0.36); ctx.fill(); ctx.stroke();
  ctx.fillStyle = RED;
  ctx.beginPath(); ctx.roundRect(r * 0.76, -r * 0.22, r * 0.36, r * 0.22, 4); ctx.fill(); ctx.stroke();
  drawKolobokFace(ctx, { face: 'determined' }, -r * 0.04, r * 0.08, r * 0.76, t, 'idle');
  ctx.restore();
}

export function drawHat(ctx, hat, r) {
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(2, r * 0.085);
  ctx.lineJoin = 'round';
  const y = -r * 0.96;
  switch (hat) {
    case 'mafia':
      // Classic black gangster hat with crisp white/red band from wiki!
      ctx.fillStyle = '#1b1817';
      ctx.beginPath(); ctx.ellipse(0, y + r * 0.12, r * 0.98, r * 0.18, -0.04, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(-r * 0.5, y - r * 0.38, r * 1.0, r * 0.5, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = CREAM;
      ctx.fillRect(-r * 0.5, y - r * 0.04, r * 1.0, r * 0.1);
      break;
    case 'cowboy':
      ctx.fillStyle = '#8b572a';
      ctx.beginPath(); ctx.ellipse(0, y + r * 0.12, r * 1.06, r * 0.22, -0.06, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(-r * 0.5, y - r * 0.4, r * 1.0, r * 0.52, [10, 10, 2, 2]); ctx.fill(); ctx.stroke();
      ctx.fillStyle = RED;
      ctx.fillRect(-r * 0.5, y - r * 0.04, r * 1.0, r * 0.11);
      break;
    case 'pirate':
      ctx.fillStyle = '#242022';
      ctx.beginPath(); ctx.moveTo(-r * 1.04, y + r * 0.18); ctx.quadraticCurveTo(0, y - r * 0.86, r * 1.04, y + r * 0.18); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = OCHRE;
      ctx.beginPath(); ctx.arc(0, y - r * 0.14, r * 0.13, 0, Math.PI * 2); ctx.fill();
      break;
    case 'fedora':
      ctx.fillStyle = '#332f2e';
      ctx.beginPath(); ctx.ellipse(0, y + r * 0.12, r * 0.96, r * 0.18, 0.05, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(-r * 0.48, y - r * 0.36, r * 0.96, r * 0.48, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = CREAM;
      ctx.fillRect(-r * 0.48, y - r * 0.04, r * 0.96, r * 0.1);
      break;
    case 'bowler':
      ctx.fillStyle = '#4f3524';
      ctx.beginPath(); ctx.ellipse(0, y + r * 0.1, r * 0.85, r * 0.18, -0.05, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, y + r * 0.08, r * 0.56, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      break;
    case 'crown':
      ctx.fillStyle = '#f6c92d';
      ctx.beginPath();
      ctx.moveTo(-r * 0.56, y + r * 0.12); ctx.lineTo(-r * 0.62, y - r * 0.38); ctx.lineTo(-r * 0.25, y - r * 0.1);
      ctx.lineTo(0, y - r * 0.52); ctx.lineTo(r * 0.25, y - r * 0.1); ctx.lineTo(r * 0.62, y - r * 0.38); ctx.lineTo(r * 0.56, y + r * 0.12);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      break;
    case 'bunny':
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.rotate(side * 0.2);
        ctx.fillStyle = '#76797d';
        ctx.beginPath(); ctx.ellipse(side * r * 0.28, y - r * 0.28, r * 0.18, r * 0.44, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#d9b5b2';
        ctx.beginPath(); ctx.ellipse(side * r * 0.28, y - r * 0.28, r * 0.08, r * 0.26, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      break;
  }
  ctx.restore();
}

export function drawWeapon(ctx, hero, x, y, aim, recoil = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(aim);
  if (Math.cos(aim) < 0) ctx.scale(1, -1);
  ctx.translate(-recoil * 7, 0);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  switch (hero.id) {
    case 'claude':
      ctx.fillStyle = '#5c4b3d'; ctx.fillRect(12, -4.5, 20, 10); ctx.strokeRect(12, -4.5, 20, 10);
      ctx.fillStyle = '#d4d0c5'; ctx.fillRect(28, -5.5, 18, 7); ctx.strokeRect(28, -5.5, 18, 7);
      break;
    case 'gemini':
      ctx.fillStyle = '#17a3d9'; ctx.fillRect(14, -6.5, 28, 13);
      ctx.fillStyle = '#fac210'; ctx.fillRect(21, -6.5, 8, 13);
      ctx.fillStyle = '#cd4437'; ctx.fillRect(29, -6.5, 6, 13);
      ctx.strokeRect(14, -6.5, 28, 13);
      break;
    case 'gemma':
      ctx.fillStyle = OCHRE; ctx.beginPath(); ctx.roundRect(14, -7, 24, 14, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = RED; ctx.fillRect(31, -5.5, 7, 11); ctx.strokeRect(31, -5.5, 7, 11);
      break;
    case 'mistral':
      ctx.fillStyle = '#ff8c1a'; ctx.fillRect(14, -5.5, 25, 11); ctx.strokeRect(14, -5.5, 25, 11);
      ctx.fillStyle = '#6ec2d4'; ctx.beginPath(); ctx.arc(22, -10, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      break;
    default:
      ctx.fillStyle = hero.accent || OCHRE;
      ctx.beginPath(); ctx.roundRect(14, -6, 25, 12, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK; ctx.fillRect(35, -3.5, 6, 7);
      break;
  }
  ctx.restore();
}

export function drawSpeechBubble(ctx, text, x, y, alpha = 1, isRed = false, maxW = 1280, maxH = 720) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = '800 12px "Rubik", system-ui, sans-serif';
  const padX = 9;
  const tw = Math.min(210, ctx.measureText(text).width);
  const w = tw + padX * 2;
  const h = 24;
  const cx = Math.max(w / 2 + 12, Math.min(maxW - w / 2 - 12, x));
  const cy = Math.max(h + 24, Math.min(maxH - 18, y));
  const bx = cx - w / 2;
  const by = cy - h - 10;

  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.roundRect(bx + 2, by + 2, w, h, 6); ctx.fill();
  ctx.fillStyle = isRed ? RED : '#fff8e8';
  ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.roundRect(bx, by, w, h, 6); ctx.fill(); ctx.stroke();

  const tailX = Math.max(bx + 12, Math.min(bx + w - 12, x));
  ctx.fillStyle = isRed ? RED : '#fff8e8';
  ctx.beginPath();
  ctx.moveTo(tailX - 5, by + h - 1); ctx.lineTo(tailX, by + h + 7); ctx.lineTo(tailX + 6, by + h - 1);
  ctx.closePath(); ctx.fill(); ctx.stroke();

  ctx.fillStyle = isRed ? '#fff8e8' : INK;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, by + h / 2 + 0.5, tw);
  ctx.restore();
}

export function drawComplexBlueprint(canvas, assets = {}) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#241b15';
  ctx.fillRect(0, 0, w, h);
  // Subtle blueprint grid
  ctx.strokeStyle = 'rgba(239,230,208,0.08)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx < w; gx += 18) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke(); }
  for (let gy = 0; gy < h; gy += 18) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke(); }

  const layout = [
    [0, 0, 'ФТ', 'ТАВЕРНА', 'mapTavern', '#966538'],
    [1, 0, 'ДД', 'ДОЛК', 'floor', '#7b3e37'],
    [2, 0, 'НД', 'НУАР', 'mapNoir', '#4e4844'],
    [3, 0, 'КС', 'СЕКРЕТ', 'mapSpace', '#436c96', true],
    [0, 1, 'ДЗ', 'САЛУН', 'mapWest', '#c99748'],
    [1, 1, 'ХАБ', 'ПОЧТА ₽', 'floor', '#4c8c7f'],
    [2, 1, 'ПК', 'ПАЛУБА', 'mapPirate', '#39737d'],
    [0, 2, 'СМ', 'СКЛАД', 'floor', '#6a5d4c'],
    [1, 2, 'ТП', 'ТРАМВАЙ', 'floor', '#b56e28'],
    [2, 2, 'БОСС', 'ТЕНИ', 'mapNoir', '#cf3f2f'],
  ];
  const padX = 14, padY = 12, gap = 8;
  const rw = (w - padX * 2 - gap * 3) / 4;
  const rh = (h - padY * 2 - gap * 2) / 3;

  // Connections
  ctx.strokeStyle = CREAM; ctx.lineWidth = 3;
  const cx = (c) => padX + c * (rw + gap) + rw / 2;
  const cy = (r) => padY + r * (rh + gap) + rh / 2;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) {
    ctx.beginPath(); ctx.moveTo(cx(c), cy(r)); ctx.lineTo(cx(c + 1), cy(r)); ctx.stroke();
  }
  for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) {
    ctx.beginPath(); ctx.moveTo(cx(c), cy(r)); ctx.lineTo(cx(c), cy(r + 1)); ctx.stroke();
  }
  ctx.setLineDash([4, 4]); ctx.strokeStyle = OCHRE;
  ctx.beginPath(); ctx.moveTo(cx(2), cy(0)); ctx.lineTo(cx(3), cy(0)); ctx.stroke();
  ctx.setLineDash([]);

  for (const [c, r, code, label, imgKey, col, secret] of layout) {
    const x = padX + c * (rw + gap), y = padY + r * (rh + gap);
    ctx.save();
    ctx.beginPath(); ctx.roundRect(x, y, rw, rh, 5); ctx.clip();
    const img = assets[imgKey];
    if (img?.complete && img.naturalWidth > 0) ctx.drawImage(img, x, y, rw, rh);
    ctx.fillStyle = secret ? 'rgba(67,108,150,0.68)' : 'rgba(22,18,16,0.48)';
    ctx.fillRect(x, y, rw, rh);
    ctx.restore();
    ctx.strokeStyle = secret ? OCHRE : col;
    ctx.lineWidth = secret ? 2.5 : 3;
    if (secret) ctx.setLineDash([5, 3]);
    ctx.beginPath(); ctx.roundRect(x, y, rw, rh, 5); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = CREAM; ctx.font = `900 ${Math.round(11 * h / 225)}px ${MONO_FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(code, x + rw / 2, y + rh / 2 - 6 * (h / 225));
    ctx.font = `800 ${Math.round(8 * h / 225)}px ${MONO_FONT}`; ctx.fillStyle = secret ? OCHRE : '#fff8e8';
    ctx.fillText(label, x + rw / 2, y + rh / 2 + 8 * (h / 225));
  }
}

export function drawPortraitToCanvas(canvas, charOrId, assets = {}) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth || canvas.width || 56;
  const h = canvas.clientHeight || canvas.height || 56;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, w, h);
  drawCharacter(ctx, charOrId, w / 2, h / 2 + 2, Math.min(w, h) * 0.39, {
    portrait: true, noShadow: true, assets, time: 0.4, aim: 0.15, emotion: 'angry',
  });
  ctx.restore();
}
