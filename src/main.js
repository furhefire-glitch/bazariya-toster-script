// Bootstrapper V3: preloads maps, props, bosses, 112 multi-state koloboks,
// dual-stick mobile controls, weapon swap, gadget [F], unified interact [E], and BAZA easter egg.

import { Game } from './game.js';
import { GameUI } from './ui.js';
import { MULTI_STATE_KOLOBOKS } from './characters.js';
import { sfx } from './audio.js';

const ASSET_PATHS = {
  floor: 'assets/arena_floor.webp',
  mapWest: 'assets/map_west.webp',
  mapPirate: 'assets/map_pirate.webp',
  mapTavern: 'assets/map_tavern.webp',
  mapNoir: 'assets/map_noir.webp',
  mapSpace: 'assets/map_space.webp',
  propCrate: 'assets/prop_crate.webp',
  propAmp: 'assets/prop_amp.webp',
  propBarrel: 'assets/prop_barrel.webp',
  propMail: 'assets/prop_mail.webp',
  toster: 'assets/toster_hero.webp',
  gemma: 'assets/gemma_hero.webp',
  tram: 'assets/tram_boss.webp',
  bossShadow: 'assets/boss_shadows.webp',
  bossInimeg: 'assets/boss_inimeg.webp',
  bossHctiwt: 'assets/boss_hctiwt.webp',
};

const PORTRAIT_KEYS = new Set(['toster', 'gemma', 'bossShadow', 'bossInimeg', 'bossHctiwt']);
const MAP_KEYS = new Set(['floor', 'mapWest', 'mapPirate', 'mapTavern', 'mapNoir', 'mapSpace']);
const assets = { koloboks: {} };
const canvas = document.getElementById('game-canvas');

let ui = null;
const game = new Game(canvas, assets, {
  onHud: (d) => ui?.updateHud(d),
  onWaveClear: (w, opts, customTitle) => ui?.showUpgradeDraft(w, opts, customTitle),
  onGameOver: (sum) => ui?.showGameOver(sum),
  onChat: (tag, text) => ui?.pushChat(tag, text),
  onToast: (kicker, text) => ui?.showToast(kicker, text),
  onShopOpen: (payload) => ui?.openShop(payload),
  onLoreOpen: (entry) => ui?.openLore(entry),
});

ui = new GameUI(game, assets);

let portraitRefreshPending = false;
function queuePortraitRefresh() {
  if (portraitRefreshPending) return;
  portraitRefreshPending = true;
  requestAnimationFrame(() => {
    portraitRefreshPending = false;
    ui.refreshPortraits();
  });
}

const preloadQueue = [];
for (const [key, src] of Object.entries(ASSET_PATHS)) {
  preloadQueue.push({ kind: 'asset', key, src });
}

const STATES = ['idle', 'angry', 'panic', 'shock'];
for (const cid of MULTI_STATE_KOLOBOKS) assets.koloboks[cid] = {};
// Queue idle/angry ahead of panic/shock so menu portraits populate first.
for (const st of STATES) {
  for (const cid of MULTI_STATE_KOLOBOKS) {
    preloadQueue.push({ kind: 'kolobok', cid, st, src: `assets/koloboks/${cid}_${st}.webp` });
  }
}

let preloadIdx = 0;
let preloadInFlight = 0;
const MAX_CONCURRENT_PRELOADS = 6;
function pumpPreloadQueue() {
  while (preloadInFlight < MAX_CONCURRENT_PRELOADS && preloadIdx < preloadQueue.length) {
    const job = preloadQueue[preloadIdx++];
    preloadInFlight += 1;
    const img = new Image();
    let doneCalled = false;
    const done = () => {
      if (doneCalled) return;
      doneCalled = true;
      preloadInFlight -= 1;
      pumpPreloadQueue();
    };
    img.onload = () => {
      if (job.kind === 'asset') {
        if (PORTRAIT_KEYS.has(job.key)) queuePortraitRefresh();
        if (MAP_KEYS.has(job.key)) ui.refreshMapPreviews();
        game.render();
      } else if (job.st === 'angry' || job.st === 'idle') {
        queuePortraitRefresh();
      }
      done();
    };
    img.onerror = done;
    img.src = job.src;
    if (job.kind === 'asset') assets[job.key] = img;
    else assets.koloboks[job.cid][job.st] = img;
  }
}
pumpPreloadQueue();

game.resize();
window.addEventListener('resize', () => game.resize());

// Easter egg key sequence in Menu: type "BAZA" (works on EN or RU layout via e.code)
let eggBuf = '';
let lastWheelSwap = 0;

window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) {
    if (game.state === 'playing') e.preventDefault();
  }
  sfx.unlock();

  if (game.state === 'menu') {
    const ch = e.code?.startsWith('Key') ? e.code.slice(3) : (e.key?.length === 1 ? e.key.toUpperCase() : '');
    if (ch) {
      eggBuf = (eggBuf + ch).slice(-4);
      if (eggBuf === 'BAZA') { eggBuf = ''; ui.triggerBazaEgg(); }
    }
  }

  if (game.state === 'upgrade') {
    if (e.code === 'Digit1') ui.pickUpgradeByIndex(0);
    if (e.code === 'Digit2') ui.pickUpgradeByIndex(1);
    if (e.code === 'Digit3') ui.pickUpgradeByIndex(2);
    return;
  }

  if (e.code === 'KeyP' || e.code === 'Escape') {
    if (game.state === 'playing' || game.state === 'paused') { e.preventDefault(); ui.togglePause(); }
    return;
  }
  if (e.code === 'KeyM') { sfx.toggleMute(); ui._syncMuteBtn(); return; }

  game.keys.add(e.code);
  if (game.state === 'playing') {
    if (!e.repeat && (e.code === 'Space' || e.code === 'ShiftLeft')) game.triggerDash();
    if (!e.repeat && e.code === 'KeyQ') game.triggerAbility();
    if (!e.repeat && e.code === 'KeyE') game.tryInteract();
    if (!e.repeat && e.code === 'KeyF') game.triggerGadget();
    if (!e.repeat && e.code === 'KeyR') game.triggerReload();
    if (!e.repeat && e.code === 'Digit1') game.swapWeapon(0);
    if (!e.repeat && e.code === 'Digit2') game.swapWeapon(1);
    if (!e.repeat && e.code === 'Tab') game.swapWeapon();
  }
});

window.addEventListener('keyup', (e) => game.keys.delete(e.code));
window.addEventListener('wheel', () => {
  const now = performance.now();
  if (game.state === 'playing' && game.secondaryWeapon && now - lastWheelSwap > 220) {
    lastWheelSwap = now;
    game.swapWeapon();
  }
}, { passive: true });

let firePointerId = null;
let moveStickId = null;
let aimStickId = null;

function resetMoveStick() {
  moveStickId = null;
  game.touchMove.x = 0; game.touchMove.y = 0;
  const k = document.querySelector('#stick-move .stick-knob');
  if (k) k.style.transform = 'translate(-50%, -50%)';
}

function resetAimStick() {
  aimStickId = null;
  game.touchAim.active = false;
  game.touchAim.x = 0; game.touchAim.y = 0;
  game.touchFiring = false;
  const k = document.querySelector('#stick-aim .stick-knob');
  if (k) k.style.transform = 'translate(-50%, -50%)';
}

window.addEventListener('blur', () => {
  game.keys.clear();
  game.mouseDown = false;
  firePointerId = null;
  resetMoveStick();
  resetAimStick();
});

canvas.addEventListener('pointermove', (e) => {
  if (e.pointerId === moveStickId || e.pointerId === aimStickId) return;
  game.mouseScreen.x = e.clientX;
  game.mouseScreen.y = e.clientY;
  game.updateMouseWorld();
});

canvas.addEventListener('pointerdown', (e) => {
  if (game.state !== 'playing') return;
  sfx.unlock();
  game.mouseScreen.x = e.clientX;
  game.mouseScreen.y = e.clientY;
  game.updateMouseWorld();
  if (e.button === 2) game.triggerAbility();
  else {
    firePointerId = e.pointerId;
    game.mouseDown = true;
  }
});

window.addEventListener('pointerup', (e) => {
  if (e.pointerId === firePointerId) { firePointerId = null; game.mouseDown = false; }
  if (e.pointerId === moveStickId) resetMoveStick();
  if (e.pointerId === aimStickId) resetAimStick();
});
window.addEventListener('pointercancel', (e) => {
  if (e.pointerId === firePointerId) { firePointerId = null; game.mouseDown = false; }
  if (e.pointerId === moveStickId) resetMoveStick();
  if (e.pointerId === aimStickId) resetAimStick();
});
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

// Dual-stick virtual controls (multi-touch safe with pointer capture)
const moveStick = document.getElementById('stick-move');
const moveKnob = moveStick.querySelector('.stick-knob');
const aimStick = document.getElementById('stick-aim');
const aimKnob = aimStick.querySelector('.stick-knob');

function updateStick(el, knob, e, target) {
  const rect = el.getBoundingClientRect();
  const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
  const maxR = Math.max(12, (el.clientWidth - knob.offsetWidth) / 2);
  let dx = e.clientX - cx, dy = e.clientY - cy;
  const d = Math.hypot(dx, dy);
  if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
  target.x = dx / maxR; target.y = dy / maxR;
  knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
}

moveStick.addEventListener('pointerdown', (e) => {
  e.preventDefault(); sfx.unlock();
  if (moveStickId !== null && moveStickId !== e.pointerId) return;
  moveStickId = e.pointerId;
  try { moveStick.setPointerCapture(e.pointerId); } catch {}
  updateStick(moveStick, moveKnob, e, game.touchMove);
});
moveStick.addEventListener('pointermove', (e) => {
  if (e.pointerId === moveStickId) updateStick(moveStick, moveKnob, e, game.touchMove);
});
moveStick.addEventListener('pointerup', (e) => { if (e.pointerId === moveStickId) resetMoveStick(); });
moveStick.addEventListener('pointercancel', (e) => { if (e.pointerId === moveStickId) resetMoveStick(); });
moveStick.addEventListener('lostpointercapture', (e) => { if (e.pointerId === moveStickId) resetMoveStick(); });

aimStick.addEventListener('pointerdown', (e) => {
  e.preventDefault(); sfx.unlock();
  if (aimStickId !== null && aimStickId !== e.pointerId) return;
  aimStickId = e.pointerId;
  try { aimStick.setPointerCapture(e.pointerId); } catch {}
  game.touchAim.active = true;
  game.touchFiring = true;
  updateStick(aimStick, aimKnob, e, game.touchAim);
});
aimStick.addEventListener('pointermove', (e) => {
  if (e.pointerId === aimStickId) updateStick(aimStick, aimKnob, e, game.touchAim);
});
aimStick.addEventListener('pointerup', (e) => { if (e.pointerId === aimStickId) resetAimStick(); });
aimStick.addEventListener('pointercancel', (e) => { if (e.pointerId === aimStickId) resetAimStick(); });
aimStick.addEventListener('lostpointercapture', (e) => { if (e.pointerId === aimStickId) resetAimStick(); });

document.getElementById('tbtn-dash').addEventListener('pointerdown', (e) => { e.preventDefault(); sfx.unlock(); game.triggerDash(); });
document.getElementById('tbtn-ability').addEventListener('pointerdown', (e) => { e.preventDefault(); sfx.unlock(); game.triggerAbility(); });
document.getElementById('tbtn-reload').addEventListener('pointerdown', (e) => { e.preventDefault(); sfx.unlock(); game.triggerReload(); });
document.getElementById('tbtn-gadget').addEventListener('pointerdown', (e) => { e.preventDefault(); sfx.unlock(); game.triggerGadget(); });
document.getElementById('tbtn-interact').addEventListener('pointerdown', (e) => { e.preventDefault(); sfx.unlock(); game.tryInteract(); });
document.getElementById('tbtn-swap').addEventListener('pointerdown', (e) => { e.preventDefault(); sfx.unlock(); game.swapWeapon(); });
