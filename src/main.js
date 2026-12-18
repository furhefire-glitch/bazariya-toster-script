// Bootstrapper V2: preloads maps, props, bosses, and all 48 multi-state kolobok sprites!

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
const assets = { koloboks: {} };
const canvas = document.getElementById('game-canvas');

let ui = null;
const game = new Game(canvas, assets, {
  onHud: (d) => ui?.updateHud(d),
  onWaveClear: (w, opts) => ui?.showUpgradeDraft(w, opts),
  onGameOver: (sum) => ui?.showGameOver(sum),
  onChat: (tag, text) => ui?.pushChat(tag, text),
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

for (const [key, src] of Object.entries(ASSET_PATHS)) {
  const img = new Image();
  img.onload = () => {
    if (PORTRAIT_KEYS.has(key)) queuePortraitRefresh();
    else game.render();
  };
  img.src = src;
  assets[key] = img;
}

// Preload 4-state kolobok sheets (idle, angry, panic, shock)
const STATES = ['idle', 'angry', 'panic', 'shock'];
for (const cid of MULTI_STATE_KOLOBOKS) {
  assets.koloboks[cid] = {};
  for (const st of STATES) {
    const img = new Image();
    img.onload = () => {
      if (st === 'angry' || st === 'idle') queuePortraitRefresh();
    };
    img.src = `assets/koloboks/${cid}_${st}.webp`;
    assets.koloboks[cid][st] = img;
  }
}

game.resize();
window.addEventListener('resize', () => game.resize());

window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
    if (game.state === 'playing') e.preventDefault();
  }
  sfx.unlock();

  if (game.state === 'upgrade') {
    if (e.code === 'Digit1') ui.pickUpgradeByIndex(0);
    if (e.code === 'Digit2') ui.pickUpgradeByIndex(1);
    if (e.code === 'Digit3') ui.pickUpgradeByIndex(2);
    return;
  }

  if (e.code === 'KeyP' || e.code === 'Escape') {
    if (game.state === 'playing' || game.state === 'paused') {
      e.preventDefault();
      ui.togglePause();
    }
    return;
  }
  if (e.code === 'KeyM') {
    sfx.toggleMute(); ui._syncMuteBtn(); return;
  }

  game.keys.add(e.code);
  if (game.state === 'playing') {
    if (!e.repeat && (e.code === 'Space' || e.code === 'ShiftLeft')) game.triggerDash();
    if (!e.repeat && e.code === 'KeyQ') game.triggerAbility();
    if (!e.repeat && e.code === 'KeyE') game.tryFlipTramSwitch();
    if (!e.repeat && e.code === 'KeyR') game.triggerReload();
  }
});

window.addEventListener('keyup', (e) => game.keys.delete(e.code));

let firePointerId = null;
let stickId = null;

window.addEventListener('blur', () => {
  game.keys.clear();
  game.mouseDown = false;
  firePointerId = null;
  resetStick();
});

canvas.addEventListener('pointermove', (e) => {
  if (e.pointerId === stickId) return;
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
  if (e.pointerId === stickId) resetStick();
});
window.addEventListener('pointercancel', (e) => {
  if (e.pointerId === firePointerId) { firePointerId = null; game.mouseDown = false; }
  if (e.pointerId === stickId) resetStick();
});
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

const stick = document.getElementById('stick-move');
const knob = stick.querySelector('.stick-knob');
function resetStick() {
  stickId = null;
  game.touchMove.x = 0; game.touchMove.y = 0;
  if (knob) knob.style.transform = 'translate(-50%, -50%)';
}
stick.addEventListener('pointerdown', (e) => { stickId = e.pointerId; stick.setPointerCapture(e.pointerId); updateStick(e); });
stick.addEventListener('pointermove', (e) => { if (e.pointerId === stickId) updateStick(e); });
stick.addEventListener('pointerup', (e) => { if (e.pointerId === stickId) resetStick(); });
stick.addEventListener('pointercancel', (e) => { if (e.pointerId === stickId) resetStick(); });
function updateStick(e) {
  const rect = stick.getBoundingClientRect();
  const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
  let dx = e.clientX - cx, dy = e.clientY - cy;
  const maxR = 32, d = Math.hypot(dx, dy);
  if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
  game.touchMove.x = dx / maxR; game.touchMove.y = dy / maxR;
  knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
}

document.getElementById('tbtn-dash').addEventListener('pointerdown', () => game.triggerDash());
document.getElementById('tbtn-ability').addEventListener('pointerdown', () => game.triggerAbility());
document.getElementById('tbtn-reload').addEventListener('pointerdown', () => game.triggerReload());
