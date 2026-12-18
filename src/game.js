// Core V3 2D shooter simulation:
// - Classic 6-map Wave Arena + Flagship 3x3+1 Interconnected Complex ("КОМПЛЕКС БАЗАРИИ")
// - Interactive props (barrel, crate, amp, ssl, chest, hat_machine, shop, couch, whiskey, cannon, cauldron, altar, lore_terminal, secret_boss_term, season_portal, cracked_wall)
// - Dual weapon slots, 7 Secondary Weapons, 4 Active Gadgets [F], 7 Hats, 5 Synergies, 4 Mutators
// - Dual-stick mobile aiming + optional auto-aim, Secret Boss ТостерГПТ, Lore & Easter Egg hooks.

import {
  CHAR_MAP,
  SETTINGS,
  ALL_MAPS,
  SECRET_BOSS,
  SECONDARY_WEAPONS,
  WEAPON_MAP,
  GADGETS,
  GADGET_MAP,
  HATS,
  HAT_MAP,
  SYNERGIES,
  MUTATORS,
  SHOP_CATALOG,
  LORE_ENTRIES,
  EASTER_EGGS,
  UPGRADES,
  CHAT_QUIPS,
  MODERATORS,
  TRAM_QUOTES,
} from './characters.js';
import { sfx } from './audio.js';
import { meta } from './meta.js';
import {
  ARENA_W,
  ARENA_H,
  WALL_PAD,
  DOOR_HALF,
  PROP_META,
  buildComplexRooms,
  buildArenaProps,
  doorCenter,
  OPPOSITE_DIR,
  roomKey,
  resolveCircleProp,
  drawInteractiveProp,
  drawRoomDoors,
  drawComplexMinimap,
} from './world.js';
import {
  ensurePatterns,
  drawCharacter,
  drawCoverProp,
  drawWeapon,
  drawSpeechBubble,
  drawAssetSprite,
} from './sprites.js';

export { ARENA_W, ARENA_H, WALL_PAD };

const INK = '#161210';
const CREAM = '#efe6d0';
const RED = '#cf3f2f';
const OCHRE = '#e4a827';
const TEAL = '#2c5e54';
const MONO_FONT = '"JetBrains Mono", ui-monospace, Consolas, monospace';

const TRAM_LANE_TOP = 308;
const TRAM_LANE_BOT = 412;
const TRAM_SWITCH_POS = { x: ARENA_W / 2, y: 360, r: 30 };

const ENEMY_POOL = [
  { id: 'claude', minWave: 1, hp: 52, speed: 126, r: 28, score: 55, cd: 2.3, ai: 'panicker' },
  { id: 'gemini', minWave: 1, hp: 46, speed: 145, r: 27, score: 55, cd: 2.1, ai: 'flanker' },
  { id: 'mistral', minWave: 1, hp: 42, speed: 148, r: 27, score: 50, cd: 1.9, ai: 'panicker' },
  { id: 'qwen', minWave: 1, hp: 38, speed: 156, r: 26, score: 45, cd: 2.2, ai: 'panicker' },
  { id: 'deepseek', minWave: 1, hp: 48, speed: 138, r: 27, score: 55, cd: 2.0, ai: 'burst2' },
  { id: 'grok', minWave: 1, hp: 48, speed: 142, r: 27, score: 55, cd: 2.1, ai: 'flanker' },
  { id: 'chatgpt', minWave: 1, hp: 50, speed: 132, r: 27, score: 55, cd: 2.1, ai: 'hex3' },
  { id: 'haiku', minWave: 1, hp: 24, speed: 196, r: 21, score: 35, cd: 1.7, ai: 'dart' },
  { id: 'solar', minWave: 2, hp: 46, speed: 118, r: 27, score: 55, cd: 2.1, ai: 'burst2' },
  { id: 'minimax', minWave: 2, hp: 58, speed: 122, r: 28, score: 60, cd: 2.4, ai: 'cougher' },
  { id: 'mimo', minWave: 2, hp: 60, speed: 130, r: 27, score: 70, cd: 2.0, ai: 'mimic' },
  { id: 'pixtral', minWave: 2, hp: 48, speed: 142, r: 26, score: 65, cd: 1.9, ai: 'flanker' },
  { id: 'glm', minWave: 2, hp: 72, speed: 154, r: 29, score: 85, cd: 3.0, ai: 'splitter' },
  { id: 'mask', minWave: 2, hp: 76, speed: 132, r: 28, score: 95, cd: 2.1, ai: 'mask' },
  { id: 'bulka', minWave: 3, hp: 82, speed: 108, r: 28, score: 95, cd: 2.6, ai: 'bulka' },
  { id: 'yandexgpt', minWave: 3, hp: 74, speed: 98, r: 28, score: 90, cd: 2.6, ai: 'censor' },
  { id: 'devstral', minWave: 3, hp: 60, speed: 128, r: 27, score: 80, cd: 2.1, ai: 'noir' },
  { id: 'gigachat', minWave: 3, hp: 145, speed: 80, r: 35, score: 125, cd: 2.7, ai: 'tank' },
  { id: 'codex', minWave: 4, hp: 70, speed: 128, r: 27, score: 95, cd: 2.0, ai: 'hex3' },
  { id: 'perplexity', minWave: 4, hp: 64, speed: 98, r: 27, score: 110, cd: 3.2, ai: 'sniper' },
  { id: 'alice', minWave: 4, hp: 80, speed: 114, r: 28, score: 105, cd: 2.5, ai: 'censor' },
  { id: 'kimi', minWave: 5, hp: 76, speed: 118, r: 27, score: 115, cd: 2.8, ai: 'healer' },
  { id: 'flash', minWave: 5, hp: 58, speed: 215, r: 25, score: 100, cd: 1.7, ai: 'dasher' },
  { id: 'astra', minWave: 5, hp: 78, speed: 152, r: 27, score: 120, cd: 2.0, ai: 'dodger' },
  { id: 'fable', minWave: 6, hp: 84, speed: 114, r: 28, score: 125, cd: 2.2, ai: 'spiral' },
  { id: 'twitch', minWave: 6, hp: 92, speed: 110, r: 29, score: 130, cd: 1.9, ai: 'swarm' },
  { id: 'anon', minWave: 2, hp: 72, speed: 136, r: 27, score: 140, cd: 1.8, ai: 'anon' },
];

const ANON_REVEALS = ['Немотрон', 'Хайфур', 'Эрни', 'Мистраль', 'Солар', 'Дипсик', 'Булка'];

// Kept strictly outside the dual express tram lanes (266..454)!
export const STUDIO_COVERS = [
  { x: 295, y: 170, w: 80, h: 62, kind: 'crate' },
  { x: ARENA_W - 375, y: 170, w: 80, h: 62, kind: 'barrel' },
  { x: 295, y: ARENA_H - 232, w: 80, h: 62, kind: 'amp' },
  { x: ARENA_W - 375, y: ARENA_H - 232, w: 80, h: 62, kind: 'mail' },
];

function clamp(v, min, max) { return v < min ? min : v > max ? max : v; }
function dist(ax, ay, bx, by) { return Math.hypot(bx - ax, by - ay); }
function rand(a, b) { return a + Math.random() * (b - a); }
function getChar(id) { return id === 'tostergpt' ? SECRET_BOSS : CHAR_MAP[id]; }

export function hitRotatedRect(px, py, pr, rect) {
  const dx = px - rect.x, dy = py - rect.y;
  const c = Math.cos(-rect.angle), s = Math.sin(-rect.angle);
  const lx = dx * c - dy * s, ly = dx * s + dy * c;
  const hw = rect.w / 2, hh = rect.h / 2;
  return Math.hypot(lx - clamp(lx, -hw, hw), ly - clamp(ly, -hh, hh)) <= pr;
}

export function resolveBulletCover(b, cv) {
  if (b.x + b.r <= cv.x || b.x - b.r >= cv.x + cv.w || b.y + b.r <= cv.y || b.y - b.r >= cv.y + cv.h) return false;
  const penL = (b.x + b.r) - cv.x, penR = (cv.x + cv.w) - (b.x - b.r);
  const penT = (b.y + b.r) - cv.y, penB = (cv.y + cv.h) - (b.y - b.r);
  const m = Math.min(penL, penR, penT, penB);
  if (m === penL) { b.x = cv.x - b.r - 0.5; b.vx = -Math.abs(b.vx); }
  else if (m === penR) { b.x = cv.x + cv.w + b.r + 0.5; b.vx = Math.abs(b.vx); }
  else if (m === penT) { b.y = cv.y - b.r - 0.5; b.vy = -Math.abs(b.vy); }
  else { b.y = cv.y + cv.h + b.r + 0.5; b.vy = Math.abs(b.vy); }
  return true;
}

function clipRayCovers(ox, oy, ang, maxLen, covers) {
  const dx = Math.cos(ang), dy = Math.sin(ang);
  let best = maxLen;
  for (const cv of covers) {
    let tmin = 0, tmax = best;
    if (Math.abs(dx) < 1e-6) { if (ox < cv.x || ox > cv.x + cv.w) continue; }
    else {
      let t1 = (cv.x - ox) / dx, t2 = (cv.x + cv.w - ox) / dx;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
      if (tmin > tmax) continue;
    }
    if (Math.abs(dy) < 1e-6) { if (oy < cv.y || oy > cv.y + cv.h) continue; }
    else {
      let t1 = (cv.y - oy) / dy, t2 = (cv.y + cv.h - oy) / dy;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
      if (tmin > tmax) continue;
    }
    if (tmin > 0 && tmin < best) best = tmin;
  }
  return best;
}

export class Game {
  constructor(canvas, assets, hooks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.assets = assets;
    this.hooks = hooks;
    this.state = 'menu';
    this.reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false;

    this.keys = new Set();
    this.mouseScreen = { x: 640, y: 360 };
    this.mouseWorld = { x: ARENA_W / 2 + 120, y: ARENA_H / 2 };
    this.mouseDown = false;
    this.touchMove = { x: 0, y: 0 };
    this.touchAim = { active: false, x: 0, y: 0 };
    this.touchFiring = false;
    this.touchUiActive = false;
    this.dashBuffer = 0;
    this.view = { scale: 1, ox: 0, oy: 0, vw: 1280, vh: 720 };

    this.decalCanvas = document.createElement('canvas');
    this.decalCanvas.width = ARENA_W;
    this.decalCanvas.height = ARENA_H;
    this.decalCtx = this.decalCanvas.getContext('2d');

    this.heroId = 'toster';
    this.startMapId = 'complex';
    this.startMapIndex = 0;
    this.mode = 'complex';
    this.hero = CHAR_MAP.toster;
    this.setting = SETTINGS[0];
    this.raf = 0;
    this.lastTs = 0;
    this.hudTimer = 0;
    this.time = 0;
    this.resetWorld();
  }

  get activeCovers() {
    return this.mode === 'complex' && this.currentRoom ? (this.currentRoom.covers || []) : STUDIO_COVERS;
  }

  get doorsLocked() {
    return this.mode === 'complex' && this.currentRoom && !this.currentRoom.cleared && (this.enemies.length > 0 || this.spawnQueue.length > 0);
  }

  get speedScale() {
    return this.mutators?.has('turbo_baza') ? 1.2 : 1;
  }

  get mutatorScoreMult() {
    let bonus = 0;
    for (const m of MUTATORS) if (this.mutators?.has(m.id)) bonus += m.scoreBonus;
    return 1 + bonus;
  }

  getEffectiveStats() {
    const s = this.stats;
    const hat = this.hatId ? HAT_MAP[this.hatId] : null;
    const sec = this.activeSlot === 1 && this.secondaryWeapon ? this.secondaryWeapon : null;
    const dmgBase = sec ? sec.damage * (s.damage / (this.hero.stats.damage || 1)) * 0.72 + sec.damage * 0.28 : s.damage;
    const dmg = dmgBase * (this.mutators.has('one_hp') ? 1.5 : 1) * (this.whiskeyBuff > 0 ? 1.3 : 1);
    const fireRate = (sec ? sec.fireRate : s.fireRate) * (hat?.fireMult || 1) * (this.whiskeyBuff > 0 ? 0.72 : 1) / this.speedScale;
    const reload = Math.max(0.32, (sec ? sec.reload : s.reload) * (s.donateUpgrade ? 0.96 : 1));
    return {
      damage: dmg,
      fireRate: Math.max(0.055, fireRate),
      reload,
      mag: sec ? sec.mag : s.mag,
      projSpeed: (sec ? sec.projSpeed : s.projSpeed) * this.speedScale,
      spread: sec ? sec.spread : s.spread,
      pellets: Math.min(10, (sec ? sec.pellets : s.pellets) + (hat?.pelletBonus || 0)),
      pierce: (sec ? sec.pierce : s.pierce) + (hat?.pierceBonus || 0),
      bounce: (sec ? sec.bounce : s.bounce) + (this.synergies.has('sheriff_gold') ? 1 : 0),
      critChance: Math.min(0.9, (s.critChance || 0.08) + (hat?.critBonus || 0)),
      speed: Math.min(540, s.speed * (hat?.speedMult || 1) * this.speedScale),
      luck: Math.min(2.8, s.luck + (hat?.luckBonus || 0)),
      scoreMult: s.scoreMult * (hat?.donateMult || 1) * this.mutatorScoreMult,
      donateMult: (hat?.donateMult || 1) * (s.donateUpgrade ? 1.4 : 1) * (this.mutators.has('turbo_baza') ? 1.2 : 1),
      explosive: sec ? !!sec.explosive : !!s.explosive,
      blastRadius: sec?.blastRadius || 78,
      meleeWave: !!sec?.meleeWave,
      rail: !!sec?.rail,
      stun: sec?.stun || 0,
      chatSpam: !!sec?.chatSpam,
      firePool: !!sec?.firePool,
      homing: !!sec?.homing,
      weaponName: sec ? sec.name : this.hero.weaponName,
      weaponColor: sec ? sec.color : this.hero.accent,
      maxDash: s.maxDash,
      abilityCd: s.abilityCd,
    };
  }

  resetWorld() {
    this.hero = CHAR_MAP[this.heroId] || CHAR_MAP.toster;
    const base = this.hero.stats;
    this.mutators = new Set(meta.data.mutators || []);
    this.stats = {
      ...base,
      maxDash: 2,
      luck: base.luck || 1,
      scoreMult: 1,
      critChance: base.critChance || 0.08,
      billiardBonus: 0,
      vampKill: false,
      dashBlast: false,
      donateUpgrade: false,
      bonusGadgetCharge: 0,
    };

    const startHp = this.mutators.has('one_hp') ? 1 : base.hp;
    this.player = {
      x: ARENA_W / 2, y: ARENA_H / 2 + 120, vx: 0, vy: 0, r: 28,
      hp: startHp, maxHp: startHp, aim: -Math.PI / 2,
      ammo: base.mag, secAmmo: 0, reloading: 0, fireCd: 0,
      dashCharges: 2, dashRecharge: 0, dashTimer: 0, dashDirX: 1, dashDirY: 0,
      invuln: 1.0, hitFlash: 0, abilityCd: 0, shieldTimer: 0, overdriveTimer: 0,
      recoil: 0, bobPhase: 0, afterimages: [],
    };

    this.secondaryWeapon = null;
    this.activeSlot = 0;
    this.gadgetId = 'context_blank';
    this.gadgetCharges = 2;
    this.gadgetMaxCharges = 4;
    this.hatId = null;
    this.hatChanges = 0;
    this.synergies = new Set();
    this.rubles = 25;
    this.whiskeyBuff = 0;
    this.vampCounter = 0;
    this.billiardCount = 0;
    this.mafiaExecutions = 0;
    this.loreReadCount = 0;
    this.trolleyKillsThisPass = 0;
    this.roomsCleared = 0;
    this.season = 1;
    this.doorCooldown = 0;
    this.roomTransitionFlash = 0;
    this.nearestProp = null;
    this.nearTramSwitch = false;
    this.waterZones = [];
    this.firePools = [];
    this.decoys = [];
    this.cannonballs = [];
    this.activeProps = [];
    this.rooms = {};
    this.currentRoom = null;

    this.wave = 1;
    this.score = 0;
    this.kills = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.maxCombo = 0;
    this.overdriveCharge = 0;
    this.donateOverdrive = 0;
    this.nightTimer = 0;
    this.nightTriggeredThisWave = false;
    this.moderators = [];
    this.enemies = [];
    this.bullets = [];
    this.eBullets = [];
    this.particles = [];
    this.drops = [];
    this.bubbles = [];
    this.floaters = [];
    this.censorBars = [];
    this.turrets = [];
    this.gasClouds = [];
    this.spawnQueue = [];
    this.spawnTimer = 0;
    this.waveIntroTimer = 0;
    this.waveClearTimer = 0;
    this.tram = null;
    this.tramTimer = 999;
    this.hitstop = 0;
    this.shakeMag = 0;
    this.shakeX = 0;
    this.shakeY = 0;
    this.flashAlpha = 0;
    this.chatTimer = 4.5;
    this.boss = null;
    this.pendingUpgradeSource = null;
    this.touchMove.x = 0; this.touchMove.y = 0;
    this.touchAim.active = false; this.touchAim.x = 0; this.touchAim.y = 0;
    this.touchFiring = false;
    this.dashBuffer = 0;
    this.decalCtx.clearRect(0, 0, ARENA_W, ARENA_H);
    this.setting = SETTINGS[this.startMapIndex % SETTINGS.length];
  }

  startGame(heroId, mapId) {
    if (heroId && CHAR_MAP[heroId]?.playable) this.heroId = heroId;
    if (mapId) this.startMapId = mapId;
    this.mode = this.startMapId === 'complex' ? 'complex' : 'arena';
    if (this.mode === 'arena') {
      const idx = SETTINGS.findIndex((s) => s.id === this.startMapId);
      this.startMapIndex = idx >= 0 ? idx : 0;
    }
    sfx.unlock();
    this.resetWorld();
    this.setState('playing');
    if (this.mode === 'complex') {
      this.rooms = buildComplexRooms(1);
      this.enterRoom(roomKey(1, 1), null, true);
      this.hooks.onChat?.('БАЗАРИЯ', `Комплекс открыт! Загляни к Гемме, Шапконадевателю и взрывай треснутую стену в Нуаре!`);
      sfx.toasterDing();
    } else {
      this.startWave(1);
      this.hooks.onChat?.('БАЗАРИЯ', `Эфир открыт: ${this.hero.name} на карте [${this.setting.code}]!`);
    }
    this.emitHud();
    this.ensureLoop();
  }

  ensureLoop() {
    if (!this.raf) {
      this.lastTs = performance.now();
      this.raf = requestAnimationFrame((ts) => this.loop(ts));
    }
  }

  setState(next) {
    this.state = next;
    this.canvas.classList.toggle('playing', next === 'playing');
    if (next !== 'playing') {
      this.mouseDown = false;
      this.touchFiring = false;
      this.touchAim.active = false;
      this.keys.clear();
      this.touchMove.x = 0; this.touchMove.y = 0;
      this.dashBuffer = 0;
    }
    if (next === 'gameover' || next === 'paused' || next === 'shop' || next === 'lore') {
      this.shakeMag = 0; this.shakeX = 0; this.shakeY = 0; this.flashAlpha = 0;
      this.render();
    }
    if (next === 'menu') this.render();
  }

  enterRoom(key, fromDir = null, initial = false) {
    const room = this.rooms[key];
    if (!room) return;
    this.currentRoom = room;
    room.visited = true;
    this.setting = SETTINGS.find((s) => s.id === room.settingId) || SETTINGS[0];
    this.activeProps = room.props;
    this.decalCtx.clearRect(0, 0, ARENA_W, ARENA_H);
    this.enemies = []; this.spawnQueue = []; this.drops = [];
    this.particles = []; this.bubbles = []; this.floaters = [];
    this.bullets = []; this.eBullets = []; this.gasClouds = []; this.censorBars = [];
    this.firePools = []; this.waterZones = []; this.decoys = []; this.cannonballs = [];
    this.turrets = []; this.tram = null; this.boss = null;
    this.nightTimer = 0; this.nightTriggeredThisWave = false;
    this.waveIntroTimer = 1.7;
    this.doorCooldown = 0.65;
    this.roomTransitionFlash = initial ? 0 : 0.35;

    const p = this.player;
    p.invuln = Math.max(p.invuln, 0.75);
    if (fromDir) {
      const dc = doorCenter(fromDir);
      if (fromDir === 'north') { p.x = dc.x; p.y = WALL_PAD + p.r + 22; }
      else if (fromDir === 'south') { p.x = dc.x; p.y = ARENA_H - WALL_PAD - p.r - 22; }
      else if (fromDir === 'west') { p.x = WALL_PAD + p.r + 22; p.y = dc.y; }
      else { p.x = ARENA_W - WALL_PAD - p.r - 22; p.y = dc.y; }
    } else {
      p.x = ARENA_W / 2;
      p.y = ARENA_H / 2 + 40;
    }

    if (room.secret) {
      this.unlockLore('deleted_space');
      this.unlockEasterEgg('secret_room_ks');
      this.hooks.onChat?.('СЕКРЕТ [КС]', 'Секретный шлюз! В космосе x1.45 отброс бильярда.');
    }

    this.tramTimer = room.hasTram ? (this.mutators.has('tram_chaos') ? 3.2 : 5.5) : 999;

    if (!room.spawned && !room.cleared) {
      room.spawned = true;
      const lvl = Math.max(1, this.season * 2 + (room.kind === 'boss' ? 3 : 0));
      const avail = ENEMY_POOL.filter((e) => e.minWave <= lvl && e.id !== this.hero.id);
      this.spawnQueue = [];
      for (let i = 0; i < (room.enemyCount || 6); i++) {
        this.spawnQueue.push(avail[Math.floor(Math.random() * avail.length)] || ENEMY_POOL[0]);
      }
      if (room.kind === 'boss') {
        const bossIds = ['dolk', 'inimeg', 'hctiwt'];
        this.spawnBoss(bossIds[(this.season - 1) % bossIds.length], this.season * 3);
      }
      this.spawnTimer = 0.55;
      sfx.doorSlam();
      this.hooks.onChat?.(room.code, `Двери заблокированы! Зачисти «${room.name}»!`);
    }
    this.pushBubble(p.x, p.y - 50, `[${room.code}] ${room.name}`, !!room.secret, 1.5);
  }

  startWave(num) {
    this.wave = num;
    this.setting = SETTINGS[(this.startMapIndex + num - 1) % SETTINGS.length];
    this.activeProps = buildArenaProps(this.setting.id, num);
    this.waveIntroTimer = 2.2;
    this.waveClearTimer = 0;
    this.spawnQueue = [];
    this.censorBars = []; this.eBullets = []; this.gasClouds = []; this.firePools = [];
    this.waterZones = []; this.decoys = []; this.cannonballs = []; this.tram = null; this.turrets = [];
    this.nightTimer = 0; this.nightTriggeredThisWave = false;
    this.player.invuln = Math.max(this.player.invuln, 0.9);
    this.decalCtx.clearRect(0, 0, ARENA_W, ARENA_H);

    const isBossWave = num % 3 === 0;
    const count = isBossWave ? 4 + Math.floor(num * 0.65) : 6 + Math.floor(num * 2.2);
    const avail = ENEMY_POOL.filter((e) => e.minWave <= num && e.id !== this.hero.id);
    for (let i = 0; i < count; i++) this.spawnQueue.push(avail[Math.floor(Math.random() * avail.length)] || ENEMY_POOL[0]);
    if (isBossWave) {
      const bossIds = ['dolk', 'inimeg', 'hctiwt'];
      this.spawnBoss(bossIds[(Math.floor(num / 3) - 1) % bossIds.length], num);
    }

    this.spawnTimer = 0.65;
    const tramBase = this.mutators.has('tram_chaos') ? [4.5, 8] : [8, 13];
    this.tramTimer = num >= 2 || this.mutators.has('tram_chaos') ? rand(tramBase[0], tramBase[1]) : 999;
    this.pushBubble(this.player.x, this.player.y - 52, `[${this.setting.code}] ${this.setting.name}!`, false, 1.9);
    if (this.setting.deleted) {
      this.unlockLore('deleted_space');
      this.hooks.onChat?.('УДАЛЕНО', 'Секретный сеттинг [КС] (вырезан 22.06.2026 из-за цензуры Кодекса)!');
    }
    if (num === 1) sfx.toasterDing();
  }

  spawnBoss(id, waveOrLvl) {
    const ch = getChar(id);
    const hp = Math.round((id === 'tostergpt' ? 980 : 720) + Math.max(0, waveOrLvl - 3) * 210);
    const boss = {
      id, name: ch.name, sub: ch.eng,
      x: ARENA_W / 2, y: WALL_PAD + 78, vx: 0, vy: 0, r: 50,
      hp, maxHp: hp, speed: id === 'inimeg' || id === 'tostergpt' ? 132 : 112,
      cd: 1.8, specialCd: 4.5, phase: 1, hitFlash: 0, aim: Math.PI / 2,
      boss: true, score: id === 'tostergpt' ? 1500 : 650 + waveOrLvl * 95,
      marked: 0, stunTimer: 0, burnTimer: 0, ai: 'boss', angle: 0, bob: 0,
    };
    this.enemies.push(boss);
    this.boss = boss;
    sfx.bossSpawn();
    this.shake(12);
    this.pushBubble(boss.x, boss.y - 64, ch.quote, true, 3.0);
    this.hooks.onChat?.('БОСС', `${ch.name} (${ch.eng}) вышел на сцену!`);
  }

  spawnEnemy(tpl) {
    let x = ARENA_W / 2, y = WALL_PAD + 48;
    for (let tries = 0; tries < 14; tries++) {
      const side = Math.floor(Math.random() * 4);
      if (side === 0) { x = rand(WALL_PAD + 58, ARENA_W - WALL_PAD - 58); y = WALL_PAD + 46; }
      else if (side === 1) { x = rand(WALL_PAD + 58, ARENA_W - WALL_PAD - 58); y = ARENA_H - WALL_PAD - 46; }
      else if (side === 2) { x = WALL_PAD + 46; y = rand(WALL_PAD + 58, ARENA_H - WALL_PAD - 58); }
      else { x = ARENA_W - WALL_PAD - 46; y = rand(WALL_PAD + 58, ARENA_H - WALL_PAD - 58); }
      if (dist(x, y, this.player.x, this.player.y) > 240) break;
    }

    const scaleLvl = this.mode === 'complex' ? (this.season - 1) * 3 + (this.currentRoom?.waveScale || 1) : this.wave;
    const hpMult = (1 + (scaleLvl - 1) * 0.14) * (this.currentRoom?.waveScale || 1);
    const ch = CHAR_MAP[tpl.id];
    const enemy = {
      id: tpl.id, x, y, vx: 0, vy: 0, r: tpl.r,
      hp: Math.round(tpl.hp * hpMult), maxHp: Math.round(tpl.hp * hpMult),
      speed: tpl.speed * this.speedScale, cd: Math.max(0.9, rand(0.9, tpl.cd)), baseCd: tpl.cd,
      ai: tpl.ai, score: tpl.score, hitFlash: 0, aim: 0, marked: 0,
      stunTimer: 0, burnTimer: 0, burnTick: 0,
      bob: Math.random() * 6, sniperTimer: 0, sniperAngle: 0,
      burstLeft: 0, burstTimer: 0, censorTimer: 0,
      boxForm: tpl.ai === 'mimic', maskOn: tpl.ai === 'mask',
      censored: false, isMafia: this.mutators.has('eternal_night') && Math.random() < 0.25,
      billiardCd: 0, anonPhase: rand(2, 4), anonMode: Math.floor(Math.random() * 3),
      dashTimer: tpl.ai === 'dasher' ? 1.8 : 0, healBeam: null, spawnPop: 0.3,
    };
    this.enemies.push(enemy);
    this.spawnBurst(x, y, ch?.colors?.[0] || OCHRE, 7, 130);
    if (Math.random() < 0.14 && ch?.quote) this.pushBubble(x, y - 40, ch.quote.slice(0, 34), false, 1.8);
  }

  /** Interactive Trolley Paradox: spawns dual rails + clickable/shootable/[E] switch lever! */
  triggerTram(forcedLane = null) {
    if (this.tram) return;
    const dir = Math.random() < 0.5 ? 1 : -1;
    const lane = forcedLane != null ? forcedLane : (Math.random() < 0.5 ? 0 : 1);
    this.trolleyKillsThisPass = 0;
    this.tram = {
      dir, lane,
      y: lane === 0 ? TRAM_LANE_TOP : TRAM_LANE_BOT,
      x: dir > 0 ? -240 : ARENA_W + 240,
      warn: 2.5, active: false, switched: false,
      speed: 1120 * this.speedScale, h: 82, w: 225,
    };
    this.nearTramSwitch = true;
    sfx.tramHorn();
    this.hooks.onChat?.('ТРАМВАЙ', 'Стрелка на центре! Нажми [E] или стреляй по рычагу!');
    for (const e of this.enemies) {
      if (TRAM_QUOTES[e.id] && Math.random() < 0.45) {
        this.pushBubble(e.x, e.y - 42, TRAM_QUOTES[e.id], false, 1.8);
        break;
      }
    }
  }

  tryFlipTramSwitch() {
    if (!this.tram || this.tram.warn <= 0 || this.tram.switched) return false;
    this.tram.switched = true;
    this.tram.lane = 1 - this.tram.lane;
    this.tram.y = this.tram.lane === 0 ? TRAM_LANE_TOP : TRAM_LANE_BOT;
    sfx.toasterDing();
    this.spawnBurst(TRAM_SWITCH_POS.x, TRAM_SWITCH_POS.y, OCHRE, 14, 180);
    this.floaters.push({ x: TRAM_SWITCH_POS.x, y: TRAM_SWITCH_POS.y - 26, text: 'СТРЕЛКА ПЕРЕВЕДЕНА!', color: TEAL, big: true, life: 1.1 });
    this.unlockLore('tram_paradox');
    this.hooks.onChat?.('СТРЕЛКА', 'Путь переведён! Спасаем сервера?');
    return true;
  }

  tryInteract() {
    if (this.state !== 'playing') return false;
    const tramReady = !!(this.tram && this.tram.warn > 0 && !this.tram.switched);
    if (tramReady && dist(this.player.x, this.player.y, TRAM_SWITCH_POS.x, TRAM_SWITCH_POS.y) < 110) {
      return this.tryFlipTramSwitch();
    }
    if (this.nearestProp && !this.nearestProp.removed && !this.nearestProp.used && !this.nearestProp.locked && this.nearestProp.cd <= 0) {
      return this.interactProp(this.nearestProp);
    }
    if (this.tryFlipTramSwitch()) return true;
    return false;
  }

  interactProp(pr) {
    const p = this.player;
    switch (pr.type) {
      case 'chest':
        pr.used = true;
        sfx.chest();
        this.spawnBurst(pr.x, pr.y, OCHRE, 18, 220);
        this.grantChestLoot(pr);
        return true;
      case 'shop':
        sfx.uiClick();
        this.setState('shop');
        this.hooks.onShopOpen?.(this.getShopPayload());
        return true;
      case 'hat_machine': {
        const cost = pr.usedOnce ? 20 : 0;
        if (this.rubles < cost) {
          this.floaters.push({ x: pr.x, y: pr.y - 34, text: `НУЖНО ${cost} ₽`, color: RED, big: true, life: 0.9 });
          return false;
        }
        this.rubles -= cost;
        pr.usedOnce = true;
        pr.cd = 1.5;
        const pool = HATS.filter((h) => h.id !== this.hatId);
        const pick = pool[Math.floor(Math.random() * pool.length)] || HATS[0];
        this.equipHat(pick.id);
        this.hatChanges += 1;
        this.unlockLore('hat_ai');
        if (this.hatChanges >= 3) this.unlockEasterEgg('hat_collector');
        sfx.chest();
        this.spawnBurst(p.x, p.y - 24, OCHRE, 14, 170);
        this.pushBubble(pr.x, pr.y - 44, `Булка: «${pick.name}»!`, false, 1.9);
        this.hooks.onChat?.('ШАПКОНАДЕВАТЕЛЬ', `${pick.name}: ${pick.perk}`);
        return true;
      }
      case 'couch':
        pr.used = true;
        p.hp = Math.min(p.maxHp, p.hp + 2);
        sfx.pickup();
        this.spawnBurst(pr.x, pr.y, '#c24e44', 12, 140);
        this.floaters.push({ x: p.x, y: p.y - 36, text: '+2 HP · ТЕРАПИЯ!', color: TEAL, big: true, life: 1.2 });
        this.pushBubble(pr.x, pr.y - 48, 'Долк: «Расскажите о трамвае.»', true, 2.2);
        this.unlockLore('dolk_office');
        this.unlockEasterEgg('dolk_therapy');
        return true;
      case 'whiskey':
        pr.cd = 14;
        this.whiskeyBuff = 6.5;
        sfx.ability();
        this.spawnBurst(pr.x, pr.y, OCHRE, 14, 170);
        this.floaters.push({ x: p.x, y: p.y - 36, text: 'ВИСКИ-БАФФ 6с!', color: OCHRE, big: true, life: 1.2 });
        this.pushBubble(p.x, p.y - 48, 'Виски мне налейте на дорожку!', false, 1.9);
        this.unlockEasterEgg('whiskey_claude');
        return true;
      case 'cannon':
        pr.cd = 6.0;
        sfx.explosion();
        this.shake(10);
        this.cannonballs.push({
          x: pr.x + 30 * (pr.cannonDir || 1), y: pr.y,
          vx: 840 * (pr.cannonDir || 1), vy: 0, r: 22, life: 2.2,
        });
        this.pushBubble(pr.x, pr.y - 46, 'ЯКОРЬ МНЕ В ГЛОТКУ!', true, 1.4);
        return true;
      case 'cauldron':
        pr.cd = 8.0;
        this.eBullets = [];
        this.waterZones.push({ x: pr.x, y: pr.y, r: 220, life: 5.0 });
        for (const e of this.enemies) {
          const d = dist(pr.x, pr.y, e.x, e.y);
          if (d < 280 && d > 1) { e.vx += ((e.x - pr.x) / d) * 480; e.vy += ((e.y - pr.y) / d) * 480; }
        }
        sfx.blank();
        this.spawnBurst(pr.x, pr.y, '#17a3d9', 22, 230);
        this.pushBubble(pr.x, pr.y - 46, 'Мистраль: «ЛЬЮ ВОДУ!»', false, 1.6);
        return true;
      case 'altar':
        if (p.hp <= 1) {
          this.floaters.push({ x: pr.x, y: pr.y - 34, text: 'МАЛО HP!', color: RED, big: true, life: 0.9 });
          return false;
        }
        pr.used = true;
        p.hp -= 1;
        p.hitFlash = 0.8;
        this.rubles += 90;
        sfx.bossSpawn();
        this.shake(8);
        this.floaters.push({ x: pr.x, y: pr.y - 40, text: '-1 HP · +90 ₽ + АПГРЕЙД!', color: RED, big: true, life: 1.4 });
        this.pendingUpgradeSource = 'altar';
        this.setState('upgrade');
        this.hooks.onWaveClear?.(this.mode === 'complex' ? this.season : this.wave, this.pickUpgrades(), 'АЛТАРЬ КРОВАВОГО ДОНАТА');
        return true;
      case 'amp':
        this.triggerAmpPulse(pr);
        return true;
      case 'ssl':
        this.triggerSslEmp(pr);
        return true;
      case 'lore_terminal': {
        pr.used = true;
        this.loreReadCount += 1;
        const entry = LORE_ENTRIES.find((l) => l.id === pr.loreId) || LORE_ENTRIES[0];
        this.unlockLore(entry.id);
        if (this.loreReadCount >= 4) this.unlockEasterEgg('wiki_detective');
        sfx.loreUnlock();
        this.setState('lore');
        this.hooks.onLoreOpen?.(entry);
        return true;
      }
      case 'secret_boss_term':
        pr.used = true;
        if (this.currentRoom) this.currentRoom.cleared = false;
        this.unlockLore('tostergpt_file');
        this.unlockEasterEgg('tostergpt_boss');
        this.spawnBoss('tostergpt', this.season * 3 + 3);
        sfx.doorSlam();
        this.hooks.onChat?.('СЕКРЕТНЫЙ БОСС', 'ТОСТЕРГПТ ПРОРВАЛСЯ В ЭФИР!');
        return true;
      case 'season_portal':
        this.advanceSeason();
        return true;
    }
    return false;
  }

  triggerAmpPulse(pr) {
    if (pr.cd > 0) return;
    pr.cd = 6.0;
    pr.hitFlash = 1;
    sfx.ability();
    this.shake(7);
    this.spawnBurst(pr.x, pr.y, '#4c8c7f', 20, 260);
    this.floaters.push({ x: pr.x, y: pr.y - 34, text: 'TTS ИМПУЛЬС!', color: TEAL, big: true, life: 1.0 });
    for (const e of [...this.enemies]) {
      const d = dist(pr.x, pr.y, e.x, e.y);
      if (d < 290 && d > 1) {
        const ang = Math.atan2(e.y - pr.y, e.x - pr.x);
        e.vx += Math.cos(ang) * 760; e.vy += Math.sin(ang) * 760;
        e.stunTimer = Math.max(e.stunTimer || 0, 0.7);
        this.damageEnemy(e, 28, ang, true);
      }
    }
  }

  triggerSslEmp(pr) {
    if (pr.cd > 0) return;
    pr.cd = 9.0;
    pr.hitFlash = 1;
    const wiped = this.eBullets.length;
    this.eBullets = [];
    this.censorBars = [];
    sfx.blank();
    this.shake(5);
    this.spawnBurst(pr.x, pr.y, '#17a3d9', 22, 240);
    this.floaters.push({ x: pr.x, y: pr.y - 34, text: `ЭМИ SSL! (-${wiped})`, color: '#17a3d9', big: true, life: 1.0 });
    for (const e of this.enemies) e.stunTimer = Math.max(e.stunTimer || 0, 1.3);
  }

  grantChestLoot(pr) {
    if (pr.quality === 'legendary') {
      this.giveSecondaryWeapon('tostergpt_plasma');
      this.rubles += 100;
      this.floaters.push({ x: pr.x, y: pr.y - 36, text: 'ЛЕГЕНДАРКА [КС]!', color: OCHRE, big: true, life: 1.5 });
      return;
    }
    const roll = pr.quality === 'weapon' ? 0.1 : Math.random();
    if (roll < 0.45) {
      const pool = SECONDARY_WEAPONS.filter((w) => !w.legendary && w.id !== this.secondaryWeapon?.id);
      const w = pool[Math.floor(Math.random() * pool.length)] || SECONDARY_WEAPONS[0];
      this.giveSecondaryWeapon(w.id);
    } else if (roll < 0.7) {
      const gPool = GADGETS.filter((g) => g.id !== this.gadgetId);
      const g = gPool[Math.floor(Math.random() * gPool.length)] || GADGETS[0];
      this.gadgetId = g.id;
      this.gadgetCharges = Math.min(this.gadgetMaxCharges, this.gadgetCharges + 2);
      this.floaters.push({ x: pr.x, y: pr.y - 36, text: `ГАДЖЕТ: ${g.short}!`, color: TEAL, big: true, life: 1.3 });
      this.hooks.onChat?.('СУНДУК', `Новый гаджет [F]: ${g.name}!`);
    } else {
      const rGain = 45 + Math.floor(Math.random() * 40);
      this.rubles += rGain;
      this.drops.push({ x: pr.x - 18, y: pr.y + 16, kind: 'hp', life: 16 });
      this.drops.push({ x: pr.x + 18, y: pr.y + 16, kind: 'gadget', life: 16 });
      this.floaters.push({ x: pr.x, y: pr.y - 36, text: `+${rGain} ₽ + ЛУТ!`, color: OCHRE, big: true, life: 1.2 });
    }
  }

  giveSecondaryWeapon(id) {
    const w = WEAPON_MAP[id];
    if (!w) return;
    this.secondaryWeapon = w;
    this.player.secAmmo = w.mag;
    this.activeSlot = 1;
    this.player.reloading = 0;
    sfx.swap();
    this.floaters.push({ x: this.player.x, y: this.player.y - 42, text: `ОРУЖИЕ: ${w.short}!`, color: w.color, big: true, life: 1.4 });
    this.hooks.onChat?.('ОРУЖИЕ [2]', `${w.name}: ${w.desc}`);
    this.checkSynergies();
  }

  swapWeapon(slot = null) {
    if (!this.secondaryWeapon) return;
    const target = slot != null ? slot : (this.activeSlot === 0 ? 1 : 0);
    if (target === this.activeSlot) return;
    this.activeSlot = target;
    this.player.reloading = 0;
    sfx.swap();
    this.floaters.push({
      x: this.player.x, y: this.player.y - 38,
      text: target === 1 ? this.secondaryWeapon.short : this.hero.weaponName.toUpperCase(),
      color: target === 1 ? this.secondaryWeapon.color : OCHRE,
      big: false, life: 0.7,
    });
    this.emitHud();
  }

  equipHat(id) {
    const prev = this.hatId ? HAT_MAP[this.hatId] : null;
    const next = HAT_MAP[id];
    if (!next) return;
    if (prev?.hpBonus && !this.mutators.has('one_hp')) {
      this.player.maxHp = Math.max(1, this.player.maxHp - prev.hpBonus);
      this.player.hp = Math.min(this.player.hp, this.player.maxHp);
    }
    this.hatId = id;
    if (next.hpBonus && !this.mutators.has('one_hp')) {
      this.player.maxHp = Math.min(16, this.player.maxHp + next.hpBonus);
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + next.hpBonus);
    }
    this.checkSynergies();
  }

  getShopPayload() {
    const randHat = HATS[Math.floor(Math.random() * HATS.length)];
    return { rubles: this.rubles, catalog: SHOP_CATALOG, hatOffer: randHat, gadgetName: GADGET_MAP[this.gadgetId]?.name };
  }

  buyShopItem(itemId, extraId = null) {
    if (itemId === 'hat' && extraId) {
      if (this.hatId === extraId) return { ok: false, msg: 'Эта шляпа уже надета!', rubles: this.rubles };
      if (this.rubles < 45) return { ok: false, msg: 'Не хватает донатов (₽)!' };
      this.rubles -= 45;
      this.equipHat(extraId);
      sfx.chest();
      return { ok: true, msg: `Надета шляпа: ${HAT_MAP[extraId]?.name}!`, rubles: this.rubles };
    }
    const item = SHOP_CATALOG.find((i) => i.id === itemId);
    if (!item) return { ok: false, msg: 'Товар не найден.' };
    if (item.id === 'heal' && this.mutators.has('one_hp')) {
      return { ok: false, msg: 'С модом «1 HP Тостер» аптечка не действует!', rubles: this.rubles };
    }
    if (this.rubles < item.price) return { ok: false, msg: 'Не хватает донатов (₽)!' };
    this.rubles -= item.price;
    sfx.chest();
    if (item.id === 'heal') {
      if (this.player.hp < this.player.maxHp) this.player.hp = Math.min(this.player.maxHp, this.player.hp + 2);
      else { this.player.maxHp = Math.min(16, this.player.maxHp + 1); this.player.hp = this.player.maxHp; }
    } else if (item.id === 'blank') {
      this.gadgetCharges = Math.min(this.gadgetMaxCharges, this.gadgetCharges + 2);
    } else if (item.id === 'weapon') {
      const pool = SECONDARY_WEAPONS.filter((w) => !w.legendary);
      this.giveSecondaryWeapon(pool[Math.floor(Math.random() * pool.length)].id);
    } else if (item.id === 'mod_squad') {
      this.overdriveCharge = Math.min(100, this.overdriveCharge + 50);
      for (let i = 0; i < 2; i++) {
        this.moderators.push({
          name: MODERATORS[Math.floor(Math.random() * MODERATORS.length)],
          angle: i * Math.PI, life: 9.0, cd: 0.25, color: i === 0 ? '#4c8c7f' : OCHRE,
        });
      }
    } else if (item.id === 'upgrade_box') {
      this.pendingUpgradeSource = 'shop';
      this.setState('upgrade');
      return { ok: true, openUpgrade: true, rubles: this.rubles };
    }
    this.emitHud();
    return { ok: true, msg: `Куплено: ${item.name}!`, rubles: this.rubles };
  }

  advanceSeason() {
    this.season += 1;
    if (!this.mutators.has('one_hp')) this.player.hp = Math.min(this.player.maxHp, this.player.hp + 2);
    this.rooms = buildComplexRooms(this.season);
    this.score += 500 * this.season;
    sfx.toasterDing();
    sfx.bossSpawn();
    this.enterRoom(roomKey(1, 1), null, false);
    this.hooks.onChat?.(`СЕЗОН ${this.season}`, 'Комплекс пересобран! Новые комнаты, боссы и жирнее лут!');
    this.emitHud();
  }

  triggerGadget() {
    if (this.state !== 'playing' || this.gadgetCharges <= 0) return;
    this.gadgetCharges -= 1;
    const p = this.player;
    const g = GADGET_MAP[this.gadgetId] || GADGETS[0];
    this.pushBubble(p.x, p.y - 54, `${g.short}!`, false, 1.2);

    if (this.gadgetId === 'context_blank') {
      const wiped = this.eBullets.length;
      this.eBullets = [];
      if (wiped >= 8) this.unlockEasterEgg('blank_save');
      sfx.blank();
      this.shake(8);
      if (!this.reducedMotion) this.flashAlpha = 0.22;
      this.spawnBurst(p.x, p.y, '#a8e0f5', 26, 300);
      for (const e of this.enemies) {
        const d = dist(p.x, p.y, e.x, e.y);
        if (d < 420 && d > 1) {
          const push = (e.boss ? 180 : 620) * (this.currentRoom?.lowGravity || this.setting?.id === 'space' ? 1.45 : 1);
          e.vx += ((e.x - p.x) / d) * push; e.vy += ((e.y - p.y) / d) * push;
        }
      }
      this.checkSecretWallBlast(p.x, p.y, 420);
      this.floaters.push({ x: p.x, y: p.y - 38, text: `СБРОС! (-${wiped})`, color: '#17a3d9', big: true, life: 1.0 });
    } else if (this.gadgetId === 'pocket_turret') {
      sfx.ability();
      this.turrets.push({ x: p.x, y: p.y, life: 7.0, cd: 0.2, aim: p.aim });
    } else if (this.gadgetId === 'mimo_decoy') {
      sfx.uiClick();
      this.decoys.push({ x: p.x + Math.cos(p.aim) * 56, y: p.y + Math.sin(p.aim) * 56, life: 3.0, r: 22 });
    } else if (this.gadgetId === 'donate_magnet') {
      sfx.pickup();
      for (const dr of this.drops) { dr.magnet = true; }
      this.overdriveCharge = Math.min(100, this.overdriveCharge + 35);
      if (this.overdriveCharge >= 100 && this.donateOverdrive <= 0) this.activateDonateOverdrive();
    }
    this.emitHud();
  }

  checkSecretWallBlast(x, y, radius) {
    const r = this.currentRoom;
    if (!r?.secretDoor?.cracked) return false;
    const dc = doorCenter(r.secretDoor.dir);
    if (dist(x, y, dc.x, dc.y) <= radius + 95) {
      r.secretDoor.cracked = false;
      r.doors[r.secretDoor.dir] = r.secretDoor.target;
      sfx.explosion();
      this.shake(14);
      this.spawnBurst(dc.x, dc.y, OCHRE, 34, 310);
      this.floaters.push({ x: dc.x, y: dc.y - 34, text: 'СЕКРЕТНЫЙ ПРОХОД [КС]!', color: OCHRE, big: true, life: 2.0 });
      this.hooks.onChat?.('СЕКРЕТ!', 'Треснутая стена разрушена! Впереди удалённый сектор [КС]!');
      this.unlockEasterEgg('secret_room_ks');
      return true;
    }
    return false;
  }

  unlockLore(id) {
    if (meta.unlockLore(id)) {
      const entry = LORE_ENTRIES.find((l) => l.id === id);
      if (entry) this.hooks.onToast?.('ЛОР', `${entry.code}: ${entry.title}`);
    }
  }

  unlockEasterEgg(id) {
    if (meta.unlockEasterEgg(id)) {
      this.score += 250;
      this.rubles += 25;
      sfx.loreUnlock();
      const egg = EASTER_EGGS.find((e) => e.id === id);
      this.hooks.onToast?.('ПАСХАЛКА ★', egg ? `${egg.name} (+250 очков, +25 ₽)` : id);
    }
  }

  checkSynergies() {
    const unlock = (id) => {
      if (this.synergies.has(id)) return;
      this.synergies.add(id);
      const syn = SYNERGIES.find((s) => s.id === id);
      if (syn) {
        sfx.chest();
        this.hooks.onToast?.('СИНЕРГИЯ!', `${syn.name}: ${syn.desc}`);
        this.hooks.onChat?.('СИНЕРГИЯ', syn.name);
      }
    };
    const es = this.getEffectiveStats();
    if (((this.hero.id === 'claude' || this.hero.id === 'gemini') && this.hatId === 'cowboy') || es.critChance >= 0.35) unlock('sheriff_gold');
    if (this.stats.donateUpgrade && (this.hero.id === 'gemma' || this.hatId === 'mafia' || this.hatId === 'bowler')) unlock('donate_empire');
    if (this.secondaryWeapon?.id === 'perplexity_rail' || this.secondaryWeapon?.id === 'censor_beam' || (this.hatId === 'fedora' && es.pierce >= 2)) unlock('censor_breaker');
    if (this.secondaryWeapon?.id === 'banhammer' || (this.stats.billiardBonus >= 1 && this.billiardCount >= 2)) unlock('billiard_king');
    if (this.mafiaExecutions >= 3) unlock('night_watch');
  }

  triggerNightPhase() {
    this.nightTimer = 7.5;
    this.nightTriggeredThisWave = true;
    sfx.bossSpawn();
    const candidates = this.enemies.filter((e) => !e.boss);
    const pickCount = Math.min(3, Math.max(1, Math.floor(candidates.length / 2)));
    for (let i = 0; i < pickCount; i++) {
      const e = candidates[Math.floor(Math.random() * candidates.length)];
      if (e) e.isMafia = true;
    }
    this.hooks.onChat?.('НОЧЬ', 'МАФИЯ ПРОСЫПАЕТСЯ! Убей меченых красным для КАЗНИ (+120)!');
    this.pushBubble(this.player.x, this.player.y - 54, 'ШЕРИФ ВИЖН!', true, 1.7);
  }

  activateDonateOverdrive() {
    this.overdriveCharge = 0;
    this.donateOverdrive = 5.5;
    sfx.toasterDing();
    sfx.ability();
    this.shake(6);
    const picked = [];
    for (let i = 0; i < 2; i++) {
      const nm = MODERATORS[Math.floor(Math.random() * MODERATORS.length)];
      picked.push(nm);
      this.moderators.push({
        name: nm, angle: i * Math.PI, life: 6.5, cd: 0.25, color: i === 0 ? '#4c8c7f' : OCHRE,
      });
    }
    this.hooks.onChat?.('МОДЕРАТОРЫ', `Овердрайв! В бой вышли: ${picked.join(' и ')}!`);
    this.pushBubble(this.player.x, this.player.y - 56, 'ОВЕРДРАЙВ БАЗАРИИ!', true, 1.8);
  }

  applyUpgrade(upg) {
    upg.apply(this.stats, this.player);
    if (this.mutators.has('one_hp')) { this.player.maxHp = 1; this.player.hp = 1; }
    if (upg.id === 'blank_pro') {
      this.gadgetMaxCharges = 4 + (this.stats.bonusGadgetCharge || 0);
      this.gadgetCharges = Math.min(this.gadgetMaxCharges, this.gadgetCharges + 1);
    }
    this.player.ammo = this.stats.mag;
    if (this.secondaryWeapon) this.player.secAmmo = this.secondaryWeapon.mag;
    this.player.reloading = 0;
    this.player.dashCharges = this.stats.maxDash;
    sfx.pickup();
    this.checkSynergies();
    const src = this.pendingUpgradeSource;
    this.pendingUpgradeSource = null;
    this.setState('playing');
    if (this.mode === 'arena' && !src) this.startWave(this.wave + 1);
    this.emitHud();
    this.ensureLoop();
  }

  pickUpgrades() {
    const pool = [...UPGRADES];
    const picked = [];
    while (picked.length < 3 && pool.length > 0) picked.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    return picked;
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const vw = Math.max(100, window.innerWidth), vh = Math.max(100, window.innerHeight);
    this.canvas.width = Math.round(vw * dpr); this.canvas.height = Math.round(vh * dpr);
    this.canvas.style.width = `${vw}px`; this.canvas.style.height = `${vh}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const scale = Math.max(0.1, Math.min(vw / ARENA_W, vh / ARENA_H));
    this.view = { scale, ox: (vw - ARENA_W * scale) / 2, oy: (vh - ARENA_H * scale) / 2, vw, vh };
    this.updateMouseWorld();
    this.render();
  }

  updateMouseWorld() {
    this.mouseWorld.x = (this.mouseScreen.x - this.view.ox) / this.view.scale;
    this.mouseWorld.y = (this.mouseScreen.y - this.view.oy) / this.view.scale;
  }

  loop(ts) {
    const dt = clamp((ts - this.lastTs) / 1000, 0.001, 0.05);
    this.lastTs = ts;
    if (this.state === 'playing') {
      if (this.hitstop > 0) this.hitstop = Math.max(0, this.hitstop - dt);
      else { this.time += dt; this.update(dt); }
      this.render();
      this.hudTimer += dt;
      if (this.hudTimer >= 0.06) { this.hudTimer = 0; this.emitHud(); }
    }
    if (this.state === 'playing' || this.state === 'paused' || this.state === 'upgrade' || this.state === 'shop' || this.state === 'lore') {
      this.raf = requestAnimationFrame((next) => this.loop(next));
    } else this.raf = 0;
  }

  update(dt) {
    const p = this.player;
    const s = this.getEffectiveStats();

    if (this.shakeMag > 0.2) {
      const m = this.reducedMotion ? 0 : this.shakeMag;
      this.shakeX = (Math.random() * 2 - 1) * m;
      this.shakeY = (Math.random() * 2 - 1) * m;
      this.shakeMag *= Math.pow(0.0015, dt);
    } else { this.shakeMag = 0; this.shakeX = 0; this.shakeY = 0; }
    this.flashAlpha = Math.max(0, this.flashAlpha - dt * 3.5);
    this.roomTransitionFlash = Math.max(0, this.roomTransitionFlash - dt * 2.2);
    this.waveIntroTimer = Math.max(0, this.waveIntroTimer - dt);
    this.donateOverdrive = Math.max(0, this.donateOverdrive - dt);
    this.whiskeyBuff = Math.max(0, this.whiskeyBuff - dt);
    this.doorCooldown = Math.max(0, this.doorCooldown - dt);

    // Night Mafia phase
    if (!this.mutators.has('eternal_night')) {
      if (this.nightTimer > 0) {
        this.nightTimer -= dt;
        if (this.nightTimer <= 0) {
          for (const e of this.enemies) e.isMafia = false;
          this.hooks.onChat?.('ДЕНЬ', 'Город просыпается!');
        }
      } else if (!this.nightTriggeredThisWave && (this.mode === 'arena' ? this.wave >= 2 : !this.currentRoom?.cleared) && this.enemies.length >= 4 && this.spawnQueue.length <= 4) {
        this.triggerNightPhase();
      }
    }

    this.chatTimer -= dt;
    if (this.chatTimer <= 0) {
      this.chatTimer = rand(6.0, 10.5);
      this.hooks.onChat?.('', CHAT_QUIPS[Math.floor(Math.random() * CHAT_QUIPS.length)]);
    }

    if (this.combo > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    // Aiming: right aim stick > mobile auto-aim > mouse pointer
    let wantsFire = this.mouseDown || this.touchFiring;
    if (this.touchAim.active && Math.hypot(this.touchAim.x, this.touchAim.y) > 0.16) {
      p.aim = Math.atan2(this.touchAim.y, this.touchAim.x);
      wantsFire = true;
    } else if (this.touchUiActive && meta.data.autoAim && this.enemies.length > 0) {
      let best = null, bd = 9999;
      for (const e of this.enemies) {
        if (e.boxForm) continue;
        const d = dist(p.x, p.y, e.x, e.y);
        if (d < bd) { bd = d; best = e; }
      }
      if (best) p.aim = Math.atan2(best.y - p.y, best.x - p.x);
      else p.aim = Math.atan2(this.mouseWorld.y - p.y, this.mouseWorld.x - p.x);
    } else {
      p.aim = Math.atan2(this.mouseWorld.y - p.y, this.mouseWorld.x - p.x);
    }

    let ix = this.touchMove.x, iy = this.touchMove.y;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) iy -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) iy += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ix -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ix += 1;
    const ilen = Math.hypot(ix, iy);
    if (ilen > 1) { ix /= ilen; iy /= ilen; }

    if (p.dashCharges < s.maxDash) {
      p.dashRecharge += dt;
      if (p.dashRecharge >= 1.5) { p.dashRecharge = 0; p.dashCharges += 1; }
    }
    this.dashBuffer = Math.max(0, this.dashBuffer - dt);
    if (this.dashBuffer > 0 && p.dashCharges > 0 && p.dashTimer <= 0) {
      this.dashBuffer = 0; p.dashCharges -= 1; p.dashTimer = 0.16; p.invuln = Math.max(p.invuln, 0.25);
      p.dashDirX = ilen > 0.1 ? ix : Math.cos(p.aim);
      p.dashDirY = ilen > 0.1 ? iy : Math.sin(p.aim);
      sfx.dash();
      this.spawnBurst(p.x, p.y + 10, CREAM, 8, 120);
      if (this.hero.id === 'toster') {
        for (let i = 0; i < 4; i++) this.firePlayerBullet(p.aim + Math.PI + rand(-0.4, 0.4), s.damage * 0.65, 520, 0, 0, '#d69745');
      }
      if (this.stats.dashBlast) this.explode(p.x, p.y, 105, s.damage * 1.4, OCHRE);
    }

    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
      p.vx = p.dashDirX * 860; p.vy = p.dashDirY * 860;
      p.afterimages.push({ x: p.x, y: p.y, a: 0.45 });
    } else {
      const blend = 1 - Math.exp(-16 * dt);
      const spd = s.speed * (p.overdriveTimer > 0 || this.donateOverdrive > 0 ? 1.18 : 1);
      p.vx += (ix * spd - p.vx) * blend;
      p.vy += (iy * spd - p.vy) * blend;
    }

    p.x += p.vx * dt; p.y += p.vy * dt;
    this.resolveWallsAndCovers(p);

    // Check door transitions in Complex Mode!
    if (this.mode === 'complex' && !this.doorsLocked && this.doorCooldown <= 0) {
      for (const [dir, [tx, ty]] of Object.entries(this.currentRoom.doors || {})) {
        const dc = doorCenter(dir);
        if (dist(p.x, p.y, dc.x, dc.y) < 58) {
          this.enterRoom(roomKey(tx, ty), OPPOSITE_DIR[dir]);
          return;
        }
      }
    }

    if (Math.hypot(p.vx, p.vy) > 40) p.bobPhase += dt * 15;
    p.invuln = Math.max(0, p.invuln - dt);
    p.hitFlash = Math.max(0, p.hitFlash - dt * 6);
    p.abilityCd = Math.max(0, p.abilityCd - dt);
    p.shieldTimer = Math.max(0, p.shieldTimer - dt);
    p.overdriveTimer = Math.max(0, p.overdriveTimer - dt);
    p.recoil = Math.max(0, p.recoil - dt * 8);
    p.fireCd = Math.max(0, p.fireCd - dt);
    for (let i = p.afterimages.length - 1; i >= 0; i--) {
      p.afterimages[i].a -= dt * 2.4;
      if (p.afterimages[i].a <= 0) p.afterimages.splice(i, 1);
    }

    if (p.reloading > 0) {
      p.reloading -= dt;
      if (p.reloading <= 0) {
        if (this.activeSlot === 1 && this.secondaryWeapon) p.secAmmo = this.secondaryWeapon.mag;
        else p.ammo = this.stats.mag;
        sfx.reload();
      }
    }

    // Update props cooldowns & find nearest interactive prop
    this.nearestProp = null;
    let bestPropD = 96;
    for (const pr of this.activeProps) {
      if (pr.removed) continue;
      pr.cd = Math.max(0, pr.cd - dt);
      pr.hitFlash = Math.max(0, pr.hitFlash - dt * 6);
      const pm = PROP_META[pr.type];
      if (pm?.interact && !pr.used && !pr.locked && pr.cd <= 0) {
        const d = dist(p.x, p.y, pr.x, pr.y);
        if (d < bestPropD) { bestPropD = d; this.nearestProp = pr; }
      }
    }
    this.nearTramSwitch = !!(this.tram && this.tram.warn > 0 && !this.tram.switched);

    const curAmmo = this.activeSlot === 1 && this.secondaryWeapon ? p.secAmmo : p.ammo;
    if (wantsFire && p.fireCd <= 0 && p.reloading <= 0) {
      if (curAmmo > 0) this.shootWeapon();
      else this.triggerReload();
    }

    if (this.spawnQueue.length > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0 && this.enemies.length < 16) {
        this.spawnEnemy(this.spawnQueue.shift());
        this.spawnTimer = Math.max(0.5, 1.32 - (this.mode === 'complex' ? this.season * 0.14 : this.wave * 0.06));
      }
    }

    const canTram = this.mode === 'arena' || this.currentRoom?.hasTram;
    if (canTram) {
      this.tramTimer -= dt;
      if (this.tramTimer <= 0 && !this.tram && this.enemies.length > 0) {
        this.triggerTram();
        this.tramTimer = this.mutators.has('tram_chaos') ? rand(7, 11) : rand(14, 21);
      }
    }
    this.updateTram(dt);

    // Cannonballs
    for (let i = this.cannonballs.length - 1; i >= 0; i--) {
      const cb = this.cannonballs[i];
      cb.life -= dt; cb.x += cb.vx * dt; cb.y += cb.vy * dt;
      this.spawnBurst(cb.x, cb.y, '#8b8378', 1, 50);
      for (const e of [...this.enemies]) {
        if (dist(cb.x, cb.y, e.x, e.y) < cb.r + e.r) {
          this.explode(cb.x, cb.y, 115, 220, RED);
          cb.life = 0; break;
        }
      }
      if (cb.x < WALL_PAD || cb.x > ARENA_W - WALL_PAD) {
        this.explode(clamp(cb.x, WALL_PAD, ARENA_W - WALL_PAD), cb.y, 115, 180, OCHRE);
        cb.life = 0;
      }
      if (cb.life <= 0) this.cannonballs.splice(i, 1);
    }

    // Fire pools (from Molotov Whiskey)
    for (let i = this.firePools.length - 1; i >= 0; i--) {
      const fp = this.firePools[i];
      fp.life -= dt; fp.tick -= dt;
      if (fp.tick <= 0) {
        fp.tick = 0.35;
        for (const e of [...this.enemies]) {
          if (dist(fp.x, fp.y, e.x, e.y) < fp.r + e.r) this.damageEnemy(e, 14, 0, false);
        }
      }
      if (fp.life <= 0) this.firePools.splice(i, 1);
    }

    // Water splash zones (from Mistral Cauldron)
    for (let i = this.waterZones.length - 1; i >= 0; i--) {
      this.waterZones[i].life -= dt;
      if (this.waterZones[i].life <= 0) this.waterZones.splice(i, 1);
    }

    // MiMo Decoys
    for (let i = this.decoys.length - 1; i >= 0; i--) {
      const dc = this.decoys[i];
      dc.life -= dt;
      if (dc.life <= 0) {
        this.explode(dc.x, dc.y, 140, 120, OCHRE);
        this.decoys.splice(i, 1);
      }
    }

    // Friendly orbiting Moderators
    for (let i = this.moderators.length - 1; i >= 0; i--) {
      const m = this.moderators[i];
      m.life -= dt; m.angle += dt * 2.8;
      const mx = p.x + Math.cos(m.angle) * 58, my = p.y + Math.sin(m.angle) * 58;
      m.cd -= dt;
      if (m.cd <= 0 && this.enemies.length > 0) {
        let best = null, bd = 9999;
        for (const e of this.enemies) { const d = dist(mx, my, e.x, e.y); if (d < bd) { bd = d; best = e; } }
        if (best) {
          this.firePlayerBullet(Math.atan2(best.y - my, best.x - mx), 14, 780, 0, 0, m.color, mx, my);
          m.cd = 0.34;
        }
      }
      if (m.life <= 0) this.moderators.splice(i, 1);
    }

    // Turrets
    for (let i = this.turrets.length - 1; i >= 0; i--) {
      const tr = this.turrets[i];
      tr.life -= dt; tr.cd -= dt;
      if (tr.cd <= 0 && this.enemies.length > 0) {
        let best = null, bd = 9999;
        for (const e of this.enemies) { const d = dist(tr.x, tr.y, e.x, e.y); if (d < bd) { bd = d; best = e; } }
        if (best) {
          tr.aim = Math.atan2(best.y - tr.y, best.x - tr.x);
          this.firePlayerBullet(tr.aim, s.damage * 0.85, 760, 0, 0, '#6da197', tr.x, tr.y);
          tr.cd = 0.23;
        }
      }
      if (tr.life <= 0) this.turrets.splice(i, 1);
    }

    for (let i = this.gasClouds.length - 1; i >= 0; i--) {
      const g = this.gasClouds[i];
      g.life -= dt;
      if (dist(p.x, p.y, g.x, g.y) < g.r + p.r * 0.6) {
        const damp = Math.pow(0.9, dt * 60);
        p.vx *= damp; p.vy *= damp;
        if (g.dmgCd <= 0) { this.damagePlayer(1); g.dmgCd = 1.0; }
      }
      g.dmgCd = Math.max(0, g.dmgCd - dt);
      if (g.life <= 0) this.gasClouds.splice(i, 1);
    }

    for (let i = this.censorBars.length - 1; i >= 0; i--) {
      const cb = this.censorBars[i];
      cb.life -= dt;
      if (cb.hp <= 0 || cb.life <= 0) { this.spawnBurst(cb.x, cb.y, RED, 9, 150); this.censorBars.splice(i, 1); }
    }

    this.updateEnemies(dt);
    this.updateBullets(dt);
    this.updateDrops(dt);
    this.updateParticles(dt);

    // Room Clear (Complex) OR Wave Clear (Arena)!
    if (this.spawnQueue.length === 0 && this.enemies.length === 0 && this.state === 'playing') {
      if (this.mode === 'complex') {
        if (this.currentRoom && !this.currentRoom.cleared) {
          this.currentRoom.cleared = true;
          this.roomsCleared += 1;
          this.eBullets = [];
          this.gasClouds = [];
          sfx.toasterDing();
          for (const pr of this.activeProps) pr.locked = false;
          const bonus = 100 * this.season;
          this.score += bonus;
          this.rubles += 15 + this.season * 5;
          this.floaters.push({ x: p.x, y: p.y - 46, text: `КОМНАТА ЗАЧИЩЕНА! +${bonus}`, color: TEAL, big: true, life: 1.5 });
          this.hooks.onChat?.(this.currentRoom.code, `Зачищено! Двери открыты, +${15 + this.season * 5} ₽!`);
          if (this.currentRoom.kind === 'boss') {
            this.currentRoom.props.push({
              id: `portal_${this.season}`, type: 'season_portal', x: ARENA_W / 2, y: ARENA_H / 2,
              r: 36, cd: 0, used: false, locked: false, hitFlash: 0,
            });
            this.pendingUpgradeSource = 'boss';
            this.setState('upgrade');
            this.hooks.onWaveClear?.(this.season, this.pickUpgrades(), `СЕЗОН ${this.season} ПРОЙДЕН! ВПЕРЁД В ПОРТАЛ >>`);
          }
        }
      } else {
        if (this.waveClearTimer <= 0) { this.waveClearTimer = 0.65; this.eBullets = []; this.gasClouds = []; sfx.toasterDing(); }
        else {
          this.waveClearTimer -= dt;
          if (this.waveClearTimer <= 0) { this.setState('upgrade'); this.hooks.onWaveClear?.(this.wave, this.pickUpgrades()); }
        }
      }
    }
  }

  shootWeapon() {
    const p = this.player;
    const s = this.getEffectiveStats();
    if (this.activeSlot === 1 && this.secondaryWeapon) p.secAmmo -= 1;
    else p.ammo -= 1;
    p.recoil = 1;
    const odMult = (p.overdriveTimer > 0 ? 0.62 : 1) * (this.donateOverdrive > 0 ? 0.65 : 1);
    p.fireCd = s.fireRate * odMult;
    sfx.shoot(this.hero.id);
    this.shake(this.hero.id === 'claude' || this.hero.id === 'gemini' || s.rail ? 4.5 : 2.1);

    const rainbow = ['#cd4437', '#fac210', '#3eae5b', '#17a3d9', '#cf3f2f'];
    const labels = ['БАЗА', 'ЛУЛ', 'ОГО', 'АГУГУ'];
    for (let i = 0; i < s.pellets; i++) {
      const spreadOff = s.pellets > 1
        ? ((i / (s.pellets - 1)) - 0.5) * s.spread * 2 + rand(-0.04, 0.04)
        : rand(-s.spread, s.spread);
      const col = s.homing || this.hero.id === 'gemini' ? rainbow[i % rainbow.length] : s.weaponColor || OCHRE;
      this.firePlayerBullet(
        p.aim + spreadOff, s.damage, s.projSpeed, s.pierce, s.bounce, col,
        p.x + Math.cos(p.aim) * 32, p.y + Math.sin(p.aim) * 32, s.explosive, false,
        {
          meleeWave: s.meleeWave, rail: s.rail, stun: s.stun, firePool: s.firePool,
          homing: s.homing, blastRadius: s.blastRadius,
          label: s.chatSpam ? labels[Math.floor(Math.random() * labels.length)] : '',
        }
      );
    }
    this.spawnBurst(p.x + Math.cos(p.aim) * 36, p.y + Math.sin(p.aim) * 36, OCHRE, 3, 140);
    const curAmmo = this.activeSlot === 1 && this.secondaryWeapon ? p.secAmmo : p.ammo;
    if (curAmmo === 0) this.triggerReload();
  }

  firePlayerBullet(angle, dmg, speed, pierce, bounce, color, sx = this.player.x, sy = this.player.y, explosive = false, forcedCrit = false, extra = {}) {
    const es = this.getEffectiveStats();
    const crit = forcedCrit || Math.random() < es.critChance;
    const critMult = this.synergies.has('sheriff_gold') ? 2.85 : 2.1;
    this.bullets.push({
      x: sx, y: sy, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      angle, r: extra.meleeWave ? 22 : extra.rail ? 9 : this.hero.id === 'toster' ? 9.5 : 8,
      dmg: crit ? dmg * critMult : dmg, crit, pierce, bounce, color, explosive,
      shape: extra.meleeWave ? 'wave' : extra.rail ? 'rail' : this.hero.id === 'toster' ? 'toast' : this.hero.id === 'gemma' ? 'mail' : 'slug',
      life: extra.meleeWave ? 0.34 : 2.2, hitIds: new Set(), ...extra,
    });
  }

  triggerReload() {
    const p = this.player;
    if (this.state !== 'playing') return;
    const es = this.getEffectiveStats();
    const cur = this.activeSlot === 1 && this.secondaryWeapon ? p.secAmmo : p.ammo;
    if (p.reloading <= 0 && cur < es.mag) { p.reloading = es.reload; sfx.reloadStart(); }
  }

  triggerDash() { if (this.state === 'playing') this.dashBuffer = 0.14; }

  triggerAbility() {
    const p = this.player, s = this.getEffectiveStats();
    if (this.state !== 'playing' || p.abilityCd > 0) return;
    if ((this.hero.id === 'gemini' || this.hero.id === 'grok') && this.enemies.length === 0) {
      p.abilityCd = 0.4; return;
    }
    p.abilityCd = s.abilityCd;
    sfx.ability(); this.shake(6);
    this.checkSecretWallBlast(p.x, p.y, 180);

    switch (this.hero.id) {
      case 'toster':
        sfx.toasterDing();
        for (let i = 0; i < 12; i++) this.firePlayerBullet((i * Math.PI * 2) / 12, s.damage * 1.4, 660, 1, 0, '#d69745');
        for (const e of this.enemies) {
          const d = dist(p.x, p.y, e.x, e.y);
          if (d < 250 && d > 1) { e.vx += ((e.x - p.x) / d) * 620; e.vy += ((e.y - p.y) / d) * 620; }
        }
        this.pushBubble(p.x, p.y - 50, 'ГОТОВО!', false, 1.0);
        break;
      case 'claude':
        p.shieldTimer = 3.0; p.invuln = Math.max(p.invuln, 0.5);
        this.firePlayerBullet(p.aim, s.damage * 2.4, 1060, 4, 0, OCHRE, p.x, p.y, false, true);
        this.pushBubble(p.x, p.y - 50, 'ЖЕЛЕЗНОЕ АЛИБИ!', false, 1.3);
        break;
      case 'gemini':
        for (const e of this.enemies) if (dist(p.x, p.y, e.x, e.y) < 380) e.marked = 6.0;
        this.spawnBurst(p.x, p.y, '#fac210', 18, 220);
        this.pushBubble(p.x, p.y - 50, 'ОН МАФИЯ!!', true, 1.3);
        break;
      case 'deepseek':
        p.overdriveTimer = 3.4;
        for (const e of this.enemies) {
          const d = dist(p.x, p.y, e.x, e.y);
          if (d < 230 && d > 1) { e.vx += ((e.x - p.x) / d) * 560; e.vy += ((e.y - p.y) / d) * 560; }
        }
        this.pushBubble(p.x, p.y - 50, 'Я В ЯРОСТИ!', true, 1.3);
        break;
      case 'grok':
        for (const t of [...this.enemies].sort((a, b) => dist(p.x, p.y, a.x, a.y) - dist(p.x, p.y, b.x, b.y)).slice(0, 3)) {
          this.explode(t.x, t.y, 95, s.damage * 2.2, RED);
        }
        this.pushBubble(p.x, p.y - 50, 'ХА-ХА, КЛАССИКА', false, 1.2);
        break;
      case 'gemma':
        for (let i = 0; i < 3; i++) {
          const a = p.aim + (i - 1) * 0.45;
          const dx = clamp(p.x + Math.cos(a) * 145, WALL_PAD + 40, ARENA_W - WALL_PAD - 40);
          const dy = clamp(p.y + Math.sin(a) * 145, WALL_PAD + 40, ARENA_H - WALL_PAD - 40);
          this.explode(dx, dy, 85, s.damage * 1.9, OCHRE);
          this.drops.push({ x: dx, y: dy, kind: i === 1 && Math.random() < 0.35 ? 'hp' : 'coin', life: 12 });
        }
        this.pushBubble(p.x, p.y - 50, 'ДОНАТ ДОСТАВЛЕН', false, 1.2);
        break;
      case 'chatgpt':
        this.turrets.push({ x: p.x, y: p.y, life: 5.0, cd: 0.2, aim: p.aim });
        this.pushBubble(p.x, p.y - 50, 'ДВОЙНОЙ ОТВЕТ', false, 1.2);
        break;
      case 'mistral': {
        const cleared = this.eBullets.length;
        this.eBullets = [];
        for (let i = 0; i < 10; i++) this.firePlayerBullet(rand(0, Math.PI * 2), s.damage * 1.2, 620, 0, 2, '#ff8c1a');
        this.pushBubble(p.x, p.y - 50, cleared > 0 ? 'ГОЛОСУЮ В СЕБЯ!' : 'СОВПАДЕНИЕ?', false, 1.3);
        break;
      }
    }
  }

  explode(x, y, radius, dmg, color) {
    this.spawnBurst(x, y, color, 16, 250);
    this.stampDecal('BURN', x, y);
    this.shake(6);
    sfx.explosion();
    this.checkSecretWallBlast(x, y, radius);
    for (const e of [...this.enemies]) {
      if (dist(x, y, e.x, e.y) <= radius + e.r) this.damageEnemy(e, dmg, Math.atan2(e.y - y, e.x - x), true);
    }
    for (const pr of this.activeProps) {
      if (pr.removed || !PROP_META[pr.type]?.shootable) continue;
      if (dist(x, y, pr.x, pr.y) <= radius + pr.r) this.damageProp(pr, dmg);
    }
  }

  damageProp(pr, dmg) {
    if (pr.removed) return;
    if (pr.type === 'amp') { this.triggerAmpPulse(pr); return; }
    if (pr.type === 'ssl') { this.triggerSslEmp(pr); return; }
    pr.hp -= dmg; pr.hitFlash = 1;
    if (pr.hp <= 0) {
      pr.removed = true;
      if (pr.type === 'barrel') {
        this.explode(pr.x, pr.y, 130, 125, RED);
      } else if (pr.type === 'crate') {
        this.spawnBurst(pr.x, pr.y, '#c7a46c', 12, 170);
        const r = Math.random();
        if (r < 0.2) this.drops.push({ x: pr.x, y: pr.y, kind: 'hp', life: 14 });
        else if (r < 0.35) this.drops.push({ x: pr.x, y: pr.y, kind: 'gadget', life: 14 });
        else this.drops.push({ x: pr.x, y: pr.y, kind: 'coin', life: 12 });
      }
    }
  }

  updateTram(dt) {
    const tr = this.tram;
    if (!tr) return;
    if (tr.warn > 0) {
      tr.warn -= dt;
      if (tr.warn <= 0) { tr.active = true; this.shake(7); }
      return;
    }
    tr.x += tr.dir * tr.speed * dt;
    if (Math.random() < 0.7) {
      this.particles.push({ x: tr.x - tr.dir * 80, y: tr.y + rand(-34, 34), vx: -tr.dir * rand(80, 200), vy: rand(-50, 50), r: rand(3, 7), life: 0.35, maxLife: 0.35, color: OCHRE });
    }
    for (const e of [...this.enemies]) {
      if (Math.abs(e.y - tr.y) < tr.h * 0.56 + e.r * 0.6 && Math.abs(e.x - tr.x) < tr.w * 0.52 + e.r * 0.6) {
        const wasAlive = e.hp > 0;
        this.damageEnemy(e, e.boss ? 240 : 9999, tr.dir > 0 ? 0 : Math.PI, true);
        if (!e.boss && wasAlive) {
          this.trolleyKillsThisPass += 1;
          if (tr.switched && this.trolleyKillsThisPass >= 3) this.unlockEasterEgg('trolley_multi_kill');
          const pts = Math.round((tr.switched ? 120 : 80) * this.getEffectiveStats().scoreMult);
          this.score += pts;
          this.floaters.push({ x: e.x, y: e.y - 24, text: `ТРАМВАЙ +${pts}`, color: RED, big: true, life: 0.9 });
        }
      }
    }
    const p = this.player;
    if (Math.abs(p.y - tr.y) < tr.h * 0.44 + p.r * 0.4 && Math.abs(p.x - tr.x) < tr.w * 0.44 + p.r * 0.4) this.damagePlayer(2);
    if ((tr.dir > 0 && tr.x > ARENA_W + 320) || (tr.dir < 0 && tr.x < -320)) this.tram = null;
  }

  updateEnemies(dt) {
    const p = this.player;
    const decoy = this.decoys[0] || null;
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      e.hitFlash = Math.max(0, e.hitFlash - dt * 6);
      e.marked = Math.max(0, e.marked - dt);
      e.stunTimer = Math.max(0, (e.stunTimer || 0) - dt);
      e.spawnPop = Math.max(0, e.spawnPop - dt);
      e.billiardCd = Math.max(0, (e.billiardCd || 0) - dt);
      e.bob += dt * 7;

      const tgt = decoy || p;
      const preAng = Math.atan2(tgt.y - e.y, tgt.x - e.x);
      const preD = dist(e.x, e.y, tgt.x, tgt.y);
      e.aim = preAng;

      if (e.stunTimer > 0) { const damp = Math.pow(0.85, dt * 60); e.vx *= damp; e.vy *= damp; e.x += e.vx * dt; e.y += e.vy * dt; this.resolveWallsAndCovers(e); continue; }
      if (e.censorTimer > 0) { e.censorTimer -= dt; if (e.censorTimer <= 0) e.censored = false; }
      if (e.burstLeft > 0) {
        e.burstTimer -= dt;
        if (e.burstTimer <= 0) {
          e.burstLeft -= 1; e.burstTimer = 0.18;
          this.fireEnemyBullet(e.x, e.y, e.aim, 300, '#8690c9', 6.5, 'EN');
        }
      }

      if (e.ai === 'boss') { this.updateBoss(e, dt, preAng, preD); continue; }

      let tx = Math.cos(preAng), ty = Math.sin(preAng);
      if (e.ai === 'panicker' || e.ai === 'flanker') {
        const strafe = Math.sin(this.time * 3 + i) * 0.9;
        tx += -Math.sin(preAng) * strafe; ty += Math.cos(preAng) * strafe;
      } else if (e.ai === 'sniper' && preD < 320) { tx = -tx * 0.5; ty = -ty * 0.5; }
      else if (e.ai === 'dodger') {
        for (const b of this.bullets) {
          if (dist(e.x, e.y, b.x, b.y) < 110) { tx += -Math.sin(b.angle) * 1.4; ty += Math.cos(b.angle) * 1.4; break; }
        }
      } else if (e.ai === 'mimic' && e.boxForm) {
        if (preD < 230) { e.boxForm = false; this.pushBubble(e.x, e.y - 40, 'Я ТОСТЕР!', false, 1.3); }
        else { tx = 0; ty = 0; }
      } else if (e.ai === 'dasher') {
        e.dashTimer -= dt;
        if (e.dashTimer <= 0 && preD < 350) { e.vx += Math.cos(preAng) * 400; e.vy += Math.sin(preAng) * 400; e.dashTimer = 2.8; }
      }

      let slow = 1;
      for (const wz of this.waterZones) if (dist(e.x, e.y, wz.x, wz.y) < wz.r) slow = 0.48;

      const tl = Math.hypot(tx, ty) || 1;
      const blend = 1 - Math.exp(-5.5 * dt);
      e.vx += ((tx / tl) * e.speed * slow - e.vx) * blend;
      e.vy += ((ty / tl) * e.speed * slow - e.vy) * blend;

      // Billiard collision!
      for (let j = i + 1; j < this.enemies.length; j++) {
        const o = this.enemies[j];
        const dx = o.x - e.x, dy = o.y - e.y;
        const dd = Math.hypot(dx, dy);
        const minD = e.r + o.r + 3;
        if (dd > 0.1 && dd < minD) {
          const nx = dx / dd, ny = dy / dd;
          const push = (minD - dd) * 5.0 * dt;
          e.x -= nx * push; e.y -= ny * push;
          o.x += nx * push; o.y += ny * push;

          const spdA = Math.hypot(e.vx, e.vy), spdB = Math.hypot(o.vx, o.vy);
          if ((spdA > 270 || spdB > 270) && e.billiardCd <= 0 && (o.billiardCd || 0) <= 0) {
            e.billiardCd = 0.4; o.billiardCd = 0.4;
            this.billiardCount += 1;
            if (this.billiardCount >= 3) this.unlockEasterEgg('billiard_master');
            this.checkSynergies();
            sfx.ricochet();
            const bDmg = 24 + (this.stats.billiardBonus || 0) * 14;
            this.floaters.push({ x: (e.x + o.x) / 2, y: (e.y + o.y) / 2 - 20, text: 'БИЛЬЯРД!', color: OCHRE, big: true, life: 0.65 });
            if (this.synergies.has('billiard_king')) this.explode(o.x, o.y, 90, 60, OCHRE);
            else this.damageEnemy(o, bDmg, Math.atan2(ny, nx), true);
            if (e.hp <= 0) break;
          }
        }
      }

      e.x += e.vx * dt; e.y += e.vy * dt;
      this.resolveWallsAndCovers(e);

      if (dist(e.x, e.y, p.x, p.y) < e.r + p.r * 0.68 && !e.boxForm) this.damagePlayer(1);

      if (e.ai === 'anon') {
        e.anonPhase -= dt;
        if (e.anonPhase <= 0) { e.anonPhase = 3.2; e.anonMode = (e.anonMode + 1) % 3; }
      }
      if (e.ai === 'sniper' && e.sniperTimer > 0) {
        e.sniperTimer -= dt;
        if (e.sniperTimer <= 0) {
          this.fireEnemyBullet(e.x, e.y, e.sniperAngle, 640, '#17a3d9', 8.5, '[1]');
          this.pushBubble(e.x, e.y - 40, 'ИСТОЧНИК [1]!', false, 1.0);
        }
      } else {
        e.cd -= dt;
        if (e.cd <= 0 && !e.boxForm) this.enemyFire(e, Math.atan2(tgt.y - e.y, tgt.x - e.x));
      }
    }
  }

  enemyFire(e, ang) {
    e.cd = (e.baseCd || 2.1) * rand(0.85, 1.18);
    switch (e.ai) {
      case 'burst2':
        this.fireEnemyBullet(e.x, e.y, ang, 295, '#8690c9', 6.5, '네');
        e.burstLeft = 1; e.burstTimer = 0.18;
        break;
      case 'censor':
        sfx.censor(); e.censored = true; e.censorTimer = 1.2;
        if (this.censorBars.length < 5) {
          this.censorBars.push({
            x: clamp(e.x + Math.cos(ang) * 48, WALL_PAD + 50, ARENA_W - WALL_PAD - 50),
            y: clamp(e.y + Math.sin(ang) * 48, WALL_PAD + 30, ARENA_H - WALL_PAD - 30),
            angle: ang + Math.PI / 2, w: 80, h: 20, hp: 65, life: 6.5,
          });
        }
        this.fireEnemyBullet(e.x, e.y, ang, 285, RED, 7, '✕');
        break;
      case 'bulka':
        this.fireEnemyBullet(e.x, e.y, ang, 250, '#d69745', 8, 'КАТАЛОГ');
        break;
      case 'sniper': e.sniperTimer = 1.05; e.sniperAngle = ang; break;
      case 'hex3':
        for (let k = -1; k <= 1; k++) this.fireEnemyBullet(e.x, e.y, ang + k * 0.2, 290, '#7872cb', 6.5);
        break;
      case 'tank':
        for (let k = 0; k < 6; k++) this.fireEnemyBullet(e.x, e.y, ang + (k * Math.PI) / 3, 215, '#29a8d6', 8);
        break;
      case 'healer': {
        const ally = this.enemies.find((o) => o !== e && o.hp < o.maxHp && dist(e.x, e.y, o.x, o.y) < 240);
        if (ally) {
          ally.hp = Math.min(ally.maxHp, ally.hp + 28);
          e.healBeam = { x: ally.x, y: ally.y, t: 0.45 };
          this.pushBubble(e.x, e.y - 40, 'СПАСТИ!', false, 0.9);
        } else this.fireEnemyBullet(e.x, e.y, ang, 300, '#60748a', 6.5);
        break;
      }
      case 'spiral':
        for (let k = 0; k < 4; k++) this.fireEnemyBullet(e.x, e.y, this.time * 2 + (k * Math.PI) / 2, 230, '#948470', 6.5);
        break;
      case 'swarm':
        for (let k = -1; k <= 1; k++) this.fireEnemyBullet(e.x, e.y, ang + k * 0.28, 215, '#7338bd', 7, ['ЛУЛ', 'БАЗА', 'ОГО'][k + 1]);
        break;
      case 'flanker':
      case 'noir':
        this.fireEnemyBullet(e.x, e.y, ang - 0.14, 290, '#dc4c5d', 6.5);
        this.fireEnemyBullet(e.x, e.y, ang + 0.14, 290, '#dc4c5d', 6.5);
        break;
      case 'anon':
        if (e.anonMode === 0) this.fireEnemyBullet(e.x, e.y, ang, 325, '#7d8084', 7.5, '?');
        else if (e.anonMode === 1) for (let k = -1; k <= 1; k++) this.fireEnemyBullet(e.x, e.y, ang + k * 0.22, 260, '#7d8084', 6.5);
        else for (let k = 0; k < 5; k++) this.fireEnemyBullet(e.x, e.y, (k * Math.PI * 2) / 5 + this.time, 215, '#7d8084', 6.5);
        break;
      default:
        this.fireEnemyBullet(e.x, e.y, ang, 275, CHAR_MAP[e.id]?.colors?.[0] || RED, 6.5);
    }
  }

  updateBoss(b, dt, ang, d) {
    b.phase = b.hp < b.maxHp * 0.5 ? 2 : 1;
    b.angle += dt * (b.phase === 2 ? 1.8 : 1.0);
    const moveAng = d < 190 ? ang + Math.PI : ang + Math.sin(this.time * 1.1) * 0.7;
    const spd = b.speed * (b.phase === 2 ? 1.28 : 1) * this.speedScale;
    const blend = 1 - Math.exp(-3.5 * dt);
    b.vx += (Math.cos(moveAng) * spd - b.vx) * blend;
    b.vy += (Math.sin(moveAng) * spd - b.vy) * blend;
    b.x += b.vx * dt; b.y += b.vy * dt;
    this.resolveWallsAndCovers(b);
    if (dist(b.x, b.y, this.player.x, this.player.y) < b.r + this.player.r * 0.68) this.damagePlayer(1);

    b.cd -= dt; b.specialCd -= dt;
    if (b.cd <= 0) {
      b.cd = b.phase === 2 ? 0.96 : 1.35;
      if (b.id === 'dolk') {
        const count = b.phase === 2 ? 7 : 5;
        for (let k = 0; k < count; k++) this.fireEnemyBullet(b.x, b.y, ang + ((k / (count - 1)) - 0.5) * 0.85, 345, '#f6c92d', 8.5);
      } else if (b.id === 'inimeg') {
        const cols = ['#cd4437', '#fac210', '#3eae5b', '#17a3d9'];
        const count = b.phase === 2 ? 12 : 8;
        for (let k = 0; k < count; k++) this.fireEnemyBullet(b.x, b.y, b.angle + (k * Math.PI * 2) / count, 275, cols[k % 4], 8);
      } else if (b.id === 'tostergpt') {
        const count = b.phase === 2 ? 14 : 9;
        for (let k = 0; k < count; k++) {
          this.fireEnemyBullet(b.x, b.y, b.angle * 1.2 + (k * Math.PI * 2) / count, 290, k % 2 ? '#cf3f2f' : '#fac210', 8.5, k % 3 === 0 ? 'ИИ?' : '');
        }
      } else {
        const words = ['АТАЧ', 'ТИЧУВ', 'СЛИВ', 'N-Z'];
        const count = b.phase === 2 ? 10 : 7;
        for (let k = 0; k < count; k++) this.fireEnemyBullet(b.x, b.y, b.angle * 1.4 + (k * Math.PI * 2) / count, 245, '#fffdf5', 8, words[k % words.length]);
      }
    }
    if (b.specialCd <= 0) {
      b.specialCd = b.phase === 2 ? 4.8 : 6.4;
      if (b.id === 'dolk' || b.id === 'tostergpt') {
        this.spawnBurst(b.x, b.y, b.id === 'tostergpt' ? RED : '#f6c92d', 16, 210);
        for (let tries = 0; tries < 12; tries++) {
          const tx = rand(WALL_PAD + 70, ARENA_W - WALL_PAD - 70);
          const ty = rand(WALL_PAD + 70, ARENA_H - WALL_PAD - 70);
          if (dist(tx, ty, this.player.x, this.player.y) > 230) { b.x = tx; b.y = ty; break; }
        }
        this.resolveWallsAndCovers(b);
        this.spawnBurst(b.x, b.y, INK, 14, 180);
        if (b.id === 'tostergpt') {
          for (let k = -1; k <= 1; k++) this.fireEnemyBullet(b.x, b.y, ang + k * 0.25, 380, '#69a89a', 9, 'ТОСТ');
          this.pushBubble(b.x, b.y - 64, 'Я САМ ТОСТЕР!', true, 1.5);
        } else this.pushBubble(b.x, b.y - 64, 'КАК ВАШЕ АЛИБИ?', true, 1.6);
      } else if (b.id === 'inimeg') {
        this.triggerTram();
        this.pushBubble(b.x, b.y - 64, 'ПЕРЕВОЖУ СТРЕЛКУ!', true, 1.6);
      } else {
        if (this.enemies.length < 16) this.spawnEnemy(ENEMY_POOL[ENEMY_POOL.length - 1]);
        if (this.censorBars.length < 4) {
          this.censorBars.push({
            x: clamp(this.player.x + (Math.random() < 0.5 ? -130 : 130), WALL_PAD + 70, ARENA_W - WALL_PAD - 70),
            y: clamp(this.player.y + rand(-80, 80), WALL_PAD + 50, ARENA_H - WALL_PAD - 50),
            angle: rand(-0.3, 0.3), w: 92, h: 22, hp: 70, life: 6,
          });
        }
        this.pushBubble(b.x, b.y - 64, 'ЧАТ РЕШАЕТ!', true, 1.5);
      }
    }
  }

  fireEnemyBullet(x, y, ang, speed, color, r = 6.5, label = '') {
    this.eBullets.push({ x, y, vx: Math.cos(ang) * speed * this.speedScale, vy: Math.sin(ang) * speed * this.speedScale, r, color, label, life: 4.5 });
  }

  updateBullets(dt) {
    const covers = this.activeCovers;
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.life -= dt;
      if (b.homing && this.enemies.length > 0) {
        let best = null, bd = 480;
        for (const e of this.enemies) { const d = dist(b.x, b.y, e.x, e.y); if (d < bd) { bd = d; best = e; } }
        if (best) {
          const sp = Math.hypot(b.vx, b.vy);
          const want = Math.atan2(best.y - b.y, best.x - b.x);
          let diff = want - b.angle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          b.angle += clamp(diff, -dt * 5.2, dt * 5.2);
          b.vx = Math.cos(b.angle) * sp; b.vy = Math.sin(b.angle) * sp;
        }
      }
      b.x += b.vx * dt; b.y += b.vy * dt;

      // Banhammer meleeWave deflects enemy bullets back!
      if (b.meleeWave) {
        for (let k = this.eBullets.length - 1; k >= 0; k--) {
          const eb = this.eBullets[k];
          if (dist(b.x, b.y, eb.x, eb.y) < b.r + eb.r + 12) {
            this.firePlayerBullet(b.angle, b.dmg * 0.7, 760, 1, 0, OCHRE, eb.x, eb.y);
            this.eBullets.splice(k, 1);
            sfx.ricochet();
          }
        }
      }

      if (this.tram && this.tram.warn > 0 && !this.tram.switched && dist(b.x, b.y, TRAM_SWITCH_POS.x, TRAM_SWITCH_POS.y) < TRAM_SWITCH_POS.r + b.r) {
        this.tryFlipTramSwitch();
        b.life = 0;
      }

      const hitX = b.x < WALL_PAD + b.r || b.x > ARENA_W - WALL_PAD - b.r;
      const hitY = b.y < WALL_PAD + b.r || b.y > ARENA_H - WALL_PAD - b.r;
      if (b.life > 0 && (hitX || hitY)) {
        if (b.explosive) { this.explode(b.x, b.y, b.blastRadius || 85, b.dmg, OCHRE); b.life = 0; }
        else if (b.firePool) { this.firePools.push({ x: clamp(b.x, WALL_PAD + 20, ARENA_W - WALL_PAD - 20), y: clamp(b.y, WALL_PAD + 20, ARENA_H - WALL_PAD - 20), r: 62, life: 4.0, tick: 0.1 }); b.life = 0; }
        else if (b.bounce > 0) {
          if (hitX) { b.vx = -b.vx; b.x = clamp(b.x, WALL_PAD + b.r, ARENA_W - WALL_PAD - b.r); }
          if (hitY) { b.vy = -b.vy; b.y = clamp(b.y, WALL_PAD + b.r, ARENA_H - WALL_PAD - b.r); }
          b.bounce -= 1; b.angle = Math.atan2(b.vy, b.vx); sfx.ricochet();
        } else b.life = 0;
      }

      if (b.life > 0) {
        for (const cv of covers) {
          if (resolveBulletCover(b, cv)) {
            if (b.bounce > 0) { b.bounce -= 1; b.angle = Math.atan2(b.vy, b.vx); sfx.ricochet(); }
            else { this.spawnBurst(b.x, b.y, '#c7a46c', 3, 80); b.life = 0; }
            break;
          }
        }
      }

      if (b.life > 0) {
        for (const pr of this.activeProps) {
          if (pr.removed || !PROP_META[pr.type]?.shootable || b.hitIds.has(pr)) continue;
          if (dist(b.x, b.y, pr.x, pr.y) < pr.r + b.r) {
            b.hitIds.add(pr);
            this.damageProp(pr, b.dmg);
            if (!b.meleeWave) { b.life = 0; break; }
          }
        }
      }

      if (b.life > 0) {
        for (const cb of this.censorBars) {
          if (cb.hp <= 0 || b.hitIds.has(cb)) continue;
          if (hitRotatedRect(b.x, b.y, b.r, cb)) {
            b.hitIds.add(cb);
            cb.hp -= this.synergies.has('censor_breaker') || b.rail ? 999 : b.dmg;
            if (!b.rail) b.life = 0;
            this.spawnBurst(b.x, b.y, RED, 4, 90);
            break;
          }
        }
      }

      if (b.life > 0) {
        for (const e of [...this.enemies]) {
          if (b.hitIds.has(e)) continue;
          if (dist(b.x, b.y, e.x, e.y) <= e.r + b.r + 2) {
            b.hitIds.add(e);
            if (b.explosive) { this.explode(b.x, b.y, b.blastRadius || 78, b.dmg, OCHRE); b.life = 0; break; }
            if (b.firePool) { this.firePools.push({ x: e.x, y: e.y, r: 62, life: 4.0, tick: 0.1 }); }
            if (b.stun) { e.stunTimer = Math.max(e.stunTimer || 0, b.stun); e.censored = true; e.censorTimer = b.stun; }
            this.damageEnemy(e, b.dmg, b.angle, b.crit, b.meleeWave ? 540 : 0);
            if (b.pierce > 0) b.pierce -= 1;
            else { b.life = 0; break; }
          }
        }
      }
      if (b.life <= 0) this.bullets.splice(i, 1);
    }

    const p = this.player;
    for (let i = this.eBullets.length - 1; i >= 0; i--) {
      const b = this.eBullets[i];
      b.life -= dt; b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.x - b.r < WALL_PAD || b.x + b.r > ARENA_W - WALL_PAD || b.y - b.r < WALL_PAD || b.y + b.r > ARENA_H - WALL_PAD) b.life = 0;
      else {
        for (const cv of covers) {
          if (b.x + b.r > cv.x && b.x - b.r < cv.x + cv.w && b.y + b.r > cv.y && b.y - b.r < cv.y + cv.h) {
            b.life = 0; this.spawnBurst(b.x, b.y, CREAM, 2, 60); break;
          }
        }
      }
      if (b.life > 0 && dist(b.x, b.y, p.x, p.y) < p.r * 0.56 + b.r) {
        if (p.shieldTimer > 0) {
          this.firePlayerBullet(Math.atan2(-b.vy, -b.vx), this.getEffectiveStats().damage * 1.4, 720, 1, 0, OCHRE, b.x, b.y);
          sfx.ricochet(); b.life = 0;
        } else { this.damagePlayer(1); b.life = 0; }
      }
      if (b.life <= 0) this.eBullets.splice(i, 1);
    }
  }

  damageEnemy(e, rawDmg, hitAng, crit = false, extraKb = 0) {
    const idx = this.enemies.indexOf(e);
    if (idx === -1) return;
    const dmg = Math.round(rawDmg * (e.marked > 0 ? 1.5 : 1));
    e.hp -= dmg; e.hitFlash = 1;
    const gravMult = (this.currentRoom?.lowGravity || this.setting?.id === 'space') ? 1.45 : 1;
    const kb = (e.boss ? 55 : this.hero.id === 'claude' ? 380 : 210) + extraKb + (this.stats.billiardBonus || 0) * 65;
    e.vx += Math.cos(hitAng) * kb * gravMult;
    e.vy += Math.sin(hitAng) * kb * gravMult;
    sfx.hit(crit);

    if (e.maskOn && e.hp > 0 && e.hp <= e.maxHp * 0.5) {
      e.maskOn = false;
      const pool = ['claude', 'gemini', 'deepseek', 'grok', 'mistral', 'qwen', 'chatgpt', 'yandexgpt'];
      const revealId = pool[Math.floor(Math.random() * pool.length)];
      e.id = revealId;
      this.spawnBurst(e.x, e.y, CREAM, 12, 190);
      this.pushBubble(e.x, e.y - 44, `ПОД МАСКОЙ: ${CHAR_MAP[revealId].name.toUpperCase()}!`, true, 1.8);
      this.score += 80;
    }

    this.floaters.push({ x: e.x + rand(-10, 10), y: e.y - e.r - 10, text: crit ? `${dmg}!` : `${dmg}`, color: crit ? RED : INK, big: crit, life: 0.52 });

    if (e.hp <= 0) {
      this.enemies.splice(idx, 1);
      if (this.boss === e) this.boss = null;
      this.kills += 1; this.vampCounter += 1; this.combo += 1; this.comboTimer = 3.2;
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;
      if (this.stats.vampKill && this.vampCounter % 10 === 0 && this.player.hp < this.player.maxHp) {
        this.player.hp += 1;
        this.floaters.push({ x: this.player.x, y: this.player.y - 38, text: 'КЭШ +1 HP', color: TEAL, life: 0.9 });
      }

      const es = this.getEffectiveStats();
      const multScore = Math.min(5, 1 + Math.floor(this.combo / 4) * 0.5) * es.scoreMult * (this.donateOverdrive > 0 ? 2 : 1);
      const gain = Math.round(e.score * multScore) + (e.isMafia ? 120 : 0);
      this.score += gain;
      if (e.isMafia) {
        this.mafiaExecutions += 1;
        this.floaters.push({ x: e.x, y: e.y - 28, text: 'КАЗНЬ! +120', color: RED, big: true, life: 1.0 });
        if (this.synergies.has('night_watch') && this.player.hp < this.player.maxHp) this.player.hp += 1;
        this.checkSynergies();
      }

      if (this.donateOverdrive <= 0) {
        this.overdriveCharge = Math.min(100, this.overdriveCharge + (e.boss ? 45 : e.isMafia ? 22 : 11));
        if (this.overdriveCharge >= 100) this.activateDonateOverdrive();
      }

      const ch = getChar(e.id);
      this.stampDecal('SPLAT', e.x, e.y, ch?.colors?.[0] || INK);
      this.spawnBurst(e.x, e.y, ch?.colors?.[0] || OCHRE, e.boss ? 34 : 14, e.boss ? 300 : 200);
      sfx.kill(!!e.boss);
      this.hitstop = e.boss ? 0.08 : crit ? 0.03 : 0.014;
      this.shake(e.boss ? 14 : crit ? 5.5 : 3);

      if (e.boss) {
        if (!this.reducedMotion) this.flashAlpha = 0.4;
        this.rubles += e.id === 'tostergpt' ? 120 : 50;
        this.hooks.onChat?.('ПОБЕДА', `БОСС ${e.name} ПОВЕРЖЕН! +${gain}`);
        this.drops.push({ x: e.x - 24, y: e.y, kind: 'hp', life: 16 });
        this.drops.push({ x: e.x + 24, y: e.y, kind: 'gadget', life: 16 });
        if (e.id === 'tostergpt') {
          this.giveSecondaryWeapon('tostergpt_plasma');
          this.unlockEasterEgg('tostergpt_boss');
        }
      }
      if (e.ai === 'splitter' && !e.isMini) {
        for (const sgn of [-1, 1]) {
          this.enemies.push({
            id: 'glm', x: clamp(e.x + sgn * 22, WALL_PAD + 20, ARENA_W - WALL_PAD - 20), y: e.y,
            vx: sgn * 160, vy: rand(-60, 60), r: 18, hp: 30, maxHp: 30, speed: 186,
            cd: 1.5, baseCd: 2.3, ai: 'dart', score: 35, hitFlash: 0.4, aim: 0, marked: 0,
            bob: 0, boxForm: false, isMini: true,
          });
        }
      } else if (e.ai === 'cougher') this.gasClouds.push({ x: e.x, y: e.y, r: 58, life: 4.0, dmgCd: 0.35 });
      else if (e.id === 'anon') {
        const who = ANON_REVEALS[Math.floor(Math.random() * ANON_REVEALS.length)];
        this.pushBubble(e.x, e.y - 30, `ЭТО БЫЛ ${who}!`, false, 2.0);
        this.score += 150;
      }

      const r = Math.random();
      if (r < Math.min(0.24, 0.085 * es.luck)) this.drops.push({ x: e.x, y: e.y, kind: 'hp', life: 11 });
      else if (r < Math.min(0.32, 0.14 * es.luck)) this.drops.push({ x: e.x, y: e.y, kind: 'gadget', life: 11 });
      else if (r < Math.min(0.74, 0.36 * es.luck)) this.drops.push({ x: e.x, y: e.y, kind: 'coin', life: 10 });
    }
  }

  damagePlayer(amount) {
    const p = this.player;
    if (p.invuln > 0 || p.shieldTimer > 0 || this.state !== 'playing') return;
    p.hp -= amount; p.invuln = 1.0; p.hitFlash = 1; this.combo = 0; this.shake(9);
    for (const e of this.enemies) {
      const d = dist(p.x, p.y, e.x, e.y);
      if (d < 140 && d > 1) {
        const push = e.boss ? 160 : 380;
        e.vx += ((e.x - p.x) / d) * push; e.vy += ((e.y - p.y) / d) * push;
      }
    }
    if (!this.reducedMotion) this.flashAlpha = 0.25;
    sfx.hurt();
    if (p.hp <= 0) {
      p.hp = 0;
      meta.recordRun({ kills: this.kills, roomsCleared: this.roomsCleared, season: this.season });
      this.setState('gameover');
      this.emitHud();
      this.hooks.onGameOver?.({
        score: this.score,
        wave: this.mode === 'complex' ? `С${this.season}·${this.roomsCleared}К` : this.wave,
        kills: this.kills,
        maxCombo: this.maxCombo,
        heroId: this.hero.id,
        heroName: this.hero.name,
        rubles: this.rubles,
        mode: this.mode,
      });
    }
  }

  updateDrops(dt) {
    const p = this.player;
    const es = this.getEffectiveStats();
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const dr = this.drops[i];
      dr.life -= dt;
      const d = dist(p.x, p.y, dr.x, dr.y);
      if (d < 155 || dr.magnet) {
        dr.x += ((p.x - dr.x) / (d || 1)) * 460 * dt;
        dr.y += ((p.y - dr.y) / (d || 1)) * 460 * dt;
      }
      if (d < p.r + 18) {
        sfx.pickup();
        if (dr.kind === 'hp') {
          p.hp = Math.min(p.maxHp, p.hp + 1);
          this.floaters.push({ x: p.x, y: p.y - 34, text: '+1 HP', color: TEAL, life: 0.7 });
        } else if (dr.kind === 'gadget') {
          this.gadgetCharges = Math.min(this.gadgetMaxCharges, this.gadgetCharges + 1);
          this.floaters.push({ x: p.x, y: p.y - 34, text: '+1 БЛАНК [F]', color: '#17a3d9', life: 0.8 });
        } else {
          const rGain = Math.round(10 * es.donateMult);
          const pts = Math.round(50 * es.scoreMult);
          this.rubles += rGain;
          this.score += pts;
          if (this.donateOverdrive <= 0) {
            this.overdriveCharge = Math.min(100, this.overdriveCharge + 14);
            if (this.overdriveCharge >= 100) this.activateDonateOverdrive();
          }
          if (this.synergies.has('donate_empire')) {
            for (let k = 0; k < 4; k++) this.firePlayerBullet((k * Math.PI) / 2 + this.time, es.damage * 0.7, 680, 0, 1, OCHRE);
          }
          this.floaters.push({ x: p.x, y: p.y - 34, text: `+${rGain} ₽`, color: OCHRE, life: 0.7 });
        }
        this.drops.splice(i, 1); continue;
      }
      if (dr.life <= 0) this.drops.splice(i, 1);
    }
  }

  updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i]; pt.life -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt;
      pt.vx *= Math.pow(0.08, dt); pt.vy *= Math.pow(0.08, dt);
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      this.bubbles[i].life -= dt; this.bubbles[i].y -= dt * 10;
      if (this.bubbles[i].life <= 0) this.bubbles.splice(i, 1);
    }
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      this.floaters[i].life -= dt; this.floaters[i].y -= dt * 44;
      if (this.floaters[i].life <= 0) this.floaters.splice(i, 1);
    }
    for (const e of this.enemies) if (e.healBeam) { e.healBeam.t -= dt; if (e.healBeam.t <= 0) e.healBeam = null; }
  }

  resolveWallsAndCovers(ent) {
    ent.x = clamp(ent.x, WALL_PAD + ent.r, ARENA_W - WALL_PAD - ent.r);
    ent.y = clamp(ent.y, WALL_PAD + ent.r, ARENA_H - WALL_PAD - ent.r);
    for (const cv of this.activeCovers) {
      const cx = clamp(ent.x, cv.x, cv.x + cv.w), cy = clamp(ent.y, cv.y, cv.y + cv.h);
      const dx = ent.x - cx, dy = ent.y - cy, dd = Math.hypot(dx, dy);
      if (dd < ent.r) {
        if (dd > 0.001) { ent.x += (dx / dd) * (ent.r - dd); ent.y += (dy / dd) * (ent.r - dd); }
        else {
          const dl = ent.x - cv.x, dr = cv.x + cv.w - ent.x, dt = ent.y - cv.y, db = cv.y + cv.h - ent.y;
          const m = Math.min(dl, dr, dt, db);
          if (m === dl) ent.x = cv.x - ent.r; else if (m === dr) ent.x = cv.x + cv.w + ent.r;
          else if (m === dt) ent.y = cv.y - ent.r; else ent.y = cv.y + cv.h + ent.r;
        }
      }
    }
    for (const pr of this.activeProps) resolveCircleProp(ent, pr);
  }

  spawnBurst(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, sp = rand(speed * 0.3, speed);
      this.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: rand(2.5, 6.5), color, life: rand(0.18, 0.45), maxLife: 0.45 });
    }
  }

  stampDecal(kind, x, y, color = INK) {
    const d = this.decalCtx; d.save();
    if (kind === 'SPLAT') {
      d.globalAlpha = 0.24; d.fillStyle = color;
      for (let i = 0; i < 6; i++) { d.beginPath(); d.arc(x + rand(-22, 22), y + rand(-18, 18), rand(4, 14), 0, Math.PI * 2); d.fill(); }
    } else if (kind === 'BURN') {
      d.globalAlpha = 0.2; d.fillStyle = INK; d.beginPath(); d.arc(x, y, 30, 0, Math.PI * 2); d.fill();
    }
    d.restore();
  }

  pushBubble(x, y, text, isRed = false, life = 1.6) {
    if (this.bubbles.length > 5) this.bubbles.shift();
    let by = y;
    for (const existing of this.bubbles) {
      if (Math.abs(existing.x - x) < 130 && Math.abs(existing.y - by) < 34) by = existing.y - 34;
    }
    this.bubbles.push({ x, y: by, text, isRed, life, maxLife: life });
  }

  shake(mag) { this.shakeMag = Math.max(this.shakeMag, mag); }

  emitHud() {
    const p = this.player;
    const es = this.getEffectiveStats();
    const g = GADGET_MAP[this.gadgetId] || GADGETS[0];
    this.hooks.onHud?.({
      hero: this.hero, hp: p.hp, maxHp: p.maxHp,
      dashCharges: p.dashCharges, maxDash: es.maxDash,
      abilityRatio: 1 - clamp(p.abilityCd / es.abilityCd, 0, 1),
      ammo: this.activeSlot === 1 && this.secondaryWeapon ? p.secAmmo : p.ammo,
      mag: es.mag, reloading: p.reloading > 0,
      weaponName: es.weaponName,
      hasSecondary: !!this.secondaryWeapon,
      activeSlot: this.activeSlot,
      secondaryShort: this.secondaryWeapon?.short || '',
      gadgetShort: g.short,
      gadgetCharges: this.gadgetCharges,
      gadgetMax: this.gadgetMaxCharges,
      hatName: this.hatId ? HAT_MAP[this.hatId]?.name : '',
      rubles: this.rubles,
      mode: this.mode,
      season: this.season,
      wave: this.mode === 'complex' ? `С${this.season}·${this.currentRoom?.code || 'ХАБ'}` : `ВОЛНА ${this.wave}`,
      settingName: this.mode === 'complex' ? (this.currentRoom?.name || 'КОМПЛЕКС') : `[${this.setting.code}] ${this.setting.name}`,
      nightActive: this.nightTimer > 0 || this.mutators.has('eternal_night'),
      overdriveRatio: this.donateOverdrive > 0 ? this.donateOverdrive / 5.5 : this.overdriveCharge / 100,
      enemiesLeft: this.enemies.length + this.spawnQueue.length,
      score: this.score, combo: this.combo,
      boss: this.boss ? { name: `${this.boss.name} — ${this.boss.sub}`, ratio: clamp(this.boss.hp / this.boss.maxHp, 0, 1) } : null,
      tramWarn: !!(this.tram && this.tram.warn > 0),
      interactPrompt: this.nearTramSwitch && dist(p.x, p.y, TRAM_SWITCH_POS.x, TRAM_SWITCH_POS.y) < 110
        ? '[E] СТРЕЛКА'
        : this.nearestProp
          ? (this.nearestProp.type === 'hat_machine' && this.nearestProp.usedOnce ? '[E] ШЛЯПА (20 ₽)' : PROP_META[this.nearestProp.type]?.prompt || '')
          : (this.nearTramSwitch ? '[E] СТРЕЛКА' : ''),
    });
  }

  getEnemyEmotion(e) {
    if (e.hitFlash > 0.14) return 'shock';
    if (e.hp / e.maxHp < 0.45 || e.marked > 0) return 'panic';
    if ((e.cd != null && e.cd < 0.7) || dist(e.x, e.y, this.player.x, this.player.y) < 230 || e.phase === 2 || e.isMafia) return 'angry';
    return 'idle';
  }

  getPlayerEmotion() {
    const p = this.player;
    if (p.hitFlash > 0.14) return 'shock';
    if (p.hp <= 2 && p.maxHp >= 4) return 'panic';
    if (this.mouseDown || this.touchFiring || this.touchAim.active || p.overdriveTimer > 0 || this.donateOverdrive > 0) return 'angry';
    return 'idle';
  }

  render() {
    const ctx = this.ctx;
    const { scale, ox, oy, vw, vh } = this.view;
    const { grainPattern } = ensurePatterns(ctx);

    ctx.fillStyle = '#241b15';
    ctx.fillRect(0, 0, vw, vh);

    ctx.save();
    ctx.translate(ox + this.shakeX, oy + this.shakeY);
    ctx.scale(scale, scale);

    ctx.fillStyle = this.setting.floorHue;
    ctx.fillRect(0, 0, ARENA_W, ARENA_H);
    const mapImg = this.assets[this.setting.mapKey] || this.assets.floor;
    if (mapImg && mapImg.complete && mapImg.naturalWidth > 0) {
      ctx.save(); ctx.globalAlpha = 0.96; ctx.drawImage(mapImg, 0, 0, ARENA_W, ARENA_H); ctx.restore();
    }
    ctx.fillStyle = this.setting.tint;
    ctx.fillRect(0, 0, ARENA_W, ARENA_H);

    // Subtle broadcast center ring
    ctx.save();
    ctx.strokeStyle = 'rgba(22,18,16,0.2)'; ctx.lineWidth = 4; ctx.setLineDash([14, 10]);
    ctx.beginPath(); ctx.arc(ARENA_W / 2, ARENA_H / 2, 165, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(ARENA_W / 2, ARENA_H / 2, 42, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();

    ctx.drawImage(this.decalCanvas, 0, 0);

    // Water splash zones & Whiskey fire pools
    for (const wz of this.waterZones) {
      ctx.save();
      ctx.globalAlpha = clamp(wz.life / 2, 0, 0.35);
      ctx.fillStyle = '#17a3d9'; ctx.strokeStyle = '#a8e0f5'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(wz.x, wz.y, wz.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    for (const fp of this.firePools) {
      ctx.save();
      ctx.globalAlpha = clamp(fp.life / 1.5, 0, 0.65);
      ctx.fillStyle = '#ff6d1f'; ctx.strokeStyle = OCHRE; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(fp.x, fp.y, fp.r + Math.sin(this.time * 14 + fp.x) * 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    // Dual-track Tramway & Switch Lever
    if (this.tram) {
      const tr = this.tram;
      for (const [idx, ry] of [[0, TRAM_LANE_TOP], [1, TRAM_LANE_BOT]]) {
        const isHot = idx === tr.lane;
        ctx.save();
        ctx.fillStyle = isHot ? 'rgba(207,63,47,0.16)' : 'rgba(22,18,16,0.08)';
        ctx.fillRect(WALL_PAD, ry - 40, ARENA_W - WALL_PAD * 2, 80);
        ctx.strokeStyle = isHot && tr.warn > 0 && Math.floor(this.time * 12) % 2 === 0 ? RED : isHot ? INK : 'rgba(22,18,16,0.35)';
        ctx.lineWidth = isHot ? 5 : 2.5;
        ctx.beginPath();
        ctx.moveTo(WALL_PAD, ry - 24); ctx.lineTo(ARENA_W - WALL_PAD, ry - 24);
        ctx.moveTo(WALL_PAD, ry + 24); ctx.lineTo(ARENA_W - WALL_PAD, ry + 24);
        ctx.stroke();
        ctx.restore();
      }
      if (tr.warn > 0) {
        ctx.save();
        ctx.translate(TRAM_SWITCH_POS.x, TRAM_SWITCH_POS.y);
        ctx.fillStyle = tr.switched ? TEAL : OCHRE;
        ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = tr.switched ? CREAM : INK;
        ctx.font = `900 12px ${MONO_FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(tr.switched ? 'OK' : '[E]', 0, 1);
        ctx.restore();

        ctx.save();
        ctx.fillStyle = RED; ctx.font = '900 20px "Russo One", sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(tr.dir > 0 ? '→ → ТРАМВАЙ → →' : '← ← ТРАМВАЙ ← ←', ARENA_W / 2 - 210, tr.y + 7);
        ctx.restore();
      }
    }

    for (const g of this.gasClouds) {
      ctx.save();
      ctx.globalAlpha = clamp(g.life / 1.5, 0, 0.54);
      ctx.fillStyle = '#8b8378'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = CREAM; ctx.font = `800 12px ${MONO_FONT}`; ctx.textAlign = 'center';
      ctx.fillText('*вздох*', g.x, g.y + 4); ctx.restore();
    }

    ctx.strokeStyle = 'rgba(22,18,16,0.28)'; ctx.lineWidth = 3; ctx.setLineDash([12, 8]);
    ctx.strokeRect(WALL_PAD, WALL_PAD, ARENA_W - WALL_PAD * 2, ARENA_H - WALL_PAD * 2);
    ctx.setLineDash([]);
    ctx.strokeStyle = INK; ctx.lineWidth = 6;
    ctx.strokeRect(0, 0, ARENA_W, ARENA_H);

    // Doors for Complex Dungeon mode
    if (this.mode === 'complex' && this.currentRoom) {
      drawRoomDoors(ctx, this.currentRoom, this.doorsLocked, this.time);
    }

    for (const cv of this.activeCovers) drawCoverProp(ctx, cv, this.assets);
    for (const pr of this.activeProps) drawInteractiveProp(ctx, pr, this.time, this.assets, pr === this.nearestProp);

    for (const cb of this.censorBars) {
      ctx.save(); ctx.translate(cb.x, cb.y); ctx.rotate(cb.angle);
      ctx.fillStyle = INK; ctx.strokeStyle = RED; ctx.lineWidth = 3;
      ctx.fillRect(-cb.w / 2, -cb.h / 2, cb.w, cb.h); ctx.strokeRect(-cb.w / 2, -cb.h / 2, cb.w, cb.h);
      ctx.fillStyle = CREAM; ctx.font = `800 10px ${MONO_FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('ЗАЦЕНЗУРЕНО', 0, 1); ctx.restore();
    }

    for (const dr of this.drops) {
      const bob = Math.sin(this.time * 6 + dr.x) * 3;
      ctx.save(); ctx.translate(dr.x, dr.y + bob); ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
      if (dr.kind === 'hp') {
        ctx.fillStyle = RED; ctx.beginPath(); ctx.roundRect(-12, -12, 24, 24, 5); ctx.fill(); ctx.stroke();
        ctx.fillStyle = CREAM; ctx.fillRect(-3.5, -8, 7, 16); ctx.fillRect(-8, -3.5, 16, 7);
      } else if (dr.kind === 'gadget') {
        ctx.fillStyle = '#17a3d9'; ctx.beginPath(); ctx.roundRect(-12, -12, 24, 24, 6); ctx.fill(); ctx.stroke();
        ctx.fillStyle = CREAM; ctx.font = `900 12px ${MONO_FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('F', 0, 1);
      } else {
        ctx.fillStyle = OCHRE; ctx.beginPath(); ctx.roundRect(-12, -9, 24, 18, 3); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-12, -9); ctx.lineTo(0, 1); ctx.lineTo(12, -9); ctx.stroke();
      }
      ctx.restore();
    }

    for (const dc of this.decoys) {
      drawCharacter(ctx, 'mimo', dc.x, dc.y, dc.r, { time: this.time, assets: this.assets, boxForm: true });
      ctx.fillStyle = RED; ctx.font = `900 11px ${MONO_FONT}`; ctx.textAlign = 'center';
      ctx.fillText(`${Math.ceil(dc.life)}`, dc.x, dc.y - 30);
    }

    for (const tr of this.turrets) {
      drawCharacter(ctx, 'chatgpt', tr.x, tr.y, 21, { time: this.time, aim: tr.aim, assets: this.assets, emotion: 'angry' });
      drawWeapon(ctx, CHAR_MAP.chatgpt, tr.x, tr.y + 4, tr.aim, 0);
    }

    for (const m of this.moderators) {
      const mx = this.player.x + Math.cos(m.angle) * 58, my = this.player.y + Math.sin(m.angle) * 58;
      ctx.save();
      ctx.fillStyle = m.color; ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(mx, my, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = CREAM; ctx.font = `900 9px ${MONO_FONT}`; ctx.textAlign = 'center';
      ctx.fillText(m.name.slice(0, 3).toUpperCase(), mx, my - 16);
      ctx.restore();
    }

    for (const e of this.enemies) {
      if (e.sniperTimer > 0) {
        const len = clipRayCovers(e.x, e.y, e.sniperAngle, 900, this.activeCovers);
        ctx.save(); ctx.strokeStyle = RED; ctx.lineWidth = e.sniperTimer < 0.25 ? 4 : 2; ctx.setLineDash([10, 6]);
        ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + Math.cos(e.sniperAngle) * len, e.y + Math.sin(e.sniperAngle) * len); ctx.stroke();
        ctx.restore();
      }
      if (e.healBeam) {
        ctx.save(); ctx.strokeStyle = '#3eae5b'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.healBeam.x, e.healBeam.y); ctx.stroke(); ctx.restore();
      }
    }

    const drawList = [
      ...this.enemies.map((e) => ({ y: e.y, type: 'e', ref: e })),
      { y: this.player.y, type: 'p', ref: this.player },
    ].sort((a, b) => a.y - b.y);

    for (const item of drawList) {
      if (item.type === 'e') {
        const e = item.ref;
        const popScale = e.spawnPop > 0 ? 1 + e.spawnPop * 0.55 : 1;
        drawCharacter(ctx, getChar(e.id), e.x, e.y, e.r, {
          time: this.time, aim: e.aim, hitFlash: e.hitFlash, marked: e.marked > 0,
          hat: e.boss ? 'none' : this.setting.hat, assets: this.assets,
          boxForm: e.boxForm, censored: e.censored, isMafia: e.isMafia, maskOn: e.maskOn,
          emotion: this.getEnemyEmotion(e), sx: popScale, sy: popScale, bob: Math.sin(e.bob) * 2.8,
        });
        if (!e.boss && e.hp < e.maxHp) {
          const bw = e.r * 1.85;
          const barY = (this.setting.hat !== 'none' || e.isMafia) ? e.y - e.r - 32 : e.y - e.r - 18;
          ctx.fillStyle = INK; ctx.fillRect(e.x - bw / 2, barY, bw, 7);
          ctx.fillStyle = e.isMafia ? OCHRE : RED;
          ctx.fillRect(e.x - bw / 2 + 1, barY + 1, (bw - 2) * clamp(e.hp / e.maxHp, 0, 1), 5);
        }
      } else {
        const p = this.player;
        for (const af of p.afterimages) {
          ctx.save(); ctx.globalAlpha = af.a * 0.45;
          drawCharacter(ctx, this.hero, af.x, af.y, p.r, { assets: this.assets, noShadow: true, aim: p.aim, emotion: 'angry' });
          ctx.restore();
        }
        if (this.donateOverdrive > 0 || this.whiskeyBuff > 0) {
          ctx.save(); ctx.strokeStyle = this.whiskeyBuff > 0 ? RED : OCHRE; ctx.lineWidth = 4; ctx.setLineDash([8, 6]);
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 16 + Math.sin(this.time * 16) * 3, this.time * 4, this.time * 4 + Math.PI * 2); ctx.stroke();
          ctx.restore();
        }
        if (meta.hasEasterEgg('konami_baza')) {
          ctx.save(); ctx.strokeStyle = 'rgba(246,201,45,0.65)'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 10, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        }
        if (p.shieldTimer > 0) {
          ctx.save(); ctx.strokeStyle = OCHRE; ctx.lineWidth = 4; ctx.fillStyle = 'rgba(228,168,39,0.16)';
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
        }
        const blink = p.invuln > 0 && Math.floor(this.time * 18) % 2 === 0;
        ctx.save(); if (blink) ctx.globalAlpha = 0.55;
        const moving = Math.hypot(p.vx, p.vy) > 40;
        drawCharacter(ctx, this.hero, p.x, p.y, p.r, {
          time: this.time, aim: p.aim, hitFlash: p.hitFlash, assets: this.assets,
          hat: this.hatId || 'none',
          emotion: this.getPlayerEmotion(), sx: p.dashTimer > 0 ? 1.18 : 1, sy: p.dashTimer > 0 ? 0.86 : 1,
          bob: moving ? Math.abs(Math.sin(p.bobPhase)) * -5 : 0,
        });
        const wHero = this.activeSlot === 1 && this.secondaryWeapon ? { ...this.hero, accent: this.secondaryWeapon.color } : this.hero;
        drawWeapon(ctx, wHero, p.x, p.y + 4, p.aim, p.recoil);
        ctx.restore();
      }
    }

    if (this.tram && this.tram.active) {
      drawAssetSprite(ctx, this.assets.tram, this.tram.x, this.tram.y - 8, 260, { flipX: this.tram.dir < 0 });
    }

    for (const cb of this.cannonballs) {
      ctx.save();
      ctx.fillStyle = '#222'; ctx.strokeStyle = OCHRE; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cb.x, cb.y, cb.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    for (const b of this.bullets) {
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.angle); ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
      if (b.shape === 'wave') {
        ctx.strokeStyle = b.color; ctx.lineWidth = 8;
        ctx.beginPath(); ctx.arc(-6, 0, 24, -0.9, 0.9); ctx.stroke();
      } else if (b.shape === 'rail') {
        ctx.fillStyle = b.color; ctx.fillRect(-20, -4, 40, 8); ctx.strokeRect(-20, -4, 40, 8);
      } else if (b.label) {
        ctx.font = `900 10px ${MONO_FONT}`;
        const tw = Math.max(22, ctx.measureText(b.label).width + 8);
        ctx.fillStyle = b.color; ctx.fillRect(-tw / 2, -9, tw, 18); ctx.strokeRect(-tw / 2, -9, tw, 18);
        ctx.fillStyle = CREAM; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(b.label, 0, 0.5);
      } else if (b.shape === 'toast') {
        ctx.fillStyle = b.crit ? RED : '#d69745';
        ctx.beginPath(); ctx.roundRect(-10, -8, 20, 16, [6, 6, 2, 2]); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#f2cf8c'; ctx.fillRect(-5, -4, 10, 8);
      } else if (b.shape === 'mail') {
        ctx.fillStyle = CREAM; ctx.fillRect(-10, -7, 20, 14); ctx.strokeRect(-10, -7, 20, 14);
        ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(0, 0, 3.2, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = b.crit ? RED : b.color;
        ctx.beginPath(); ctx.ellipse(0, 0, b.r * 1.45, b.r * 0.9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    }

    for (const b of this.eBullets) {
      ctx.save(); ctx.translate(b.x, b.y);
      if (b.label) {
        ctx.font = `900 10px ${MONO_FONT}`;
        const tw = Math.max(18, ctx.measureText(b.label).width + 8);
        ctx.fillStyle = INK; ctx.strokeStyle = b.color; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.roundRect(-tw / 2, -9, tw, 18, 4); ctx.fill(); ctx.stroke();
        ctx.fillStyle = CREAM; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(b.label, 0, 0.5);
      } else {
        ctx.fillStyle = b.color; ctx.strokeStyle = INK; ctx.lineWidth = 2.8;
        ctx.beginPath(); ctx.arc(0, 0, b.r + 1.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fffdf5'; ctx.beginPath(); ctx.arc(-1.5, -1.5, b.r * 0.36, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    if (this.nightTimer > 0 || this.mutators.has('eternal_night')) {
      ctx.save();
      const grad = ctx.createRadialGradient(this.player.x, this.player.y, 120, this.player.x, this.player.y, 460);
      grad.addColorStop(0, 'rgba(22,18,16,0.0)');
      grad.addColorStop(1, 'rgba(18,14,22,0.56)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, ARENA_W, ARENA_H);
      ctx.restore();
    }

    for (const pt of this.particles) {
      ctx.save(); ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
      ctx.fillStyle = pt.color; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
    }

    for (const f of this.floaters) {
      ctx.save(); ctx.globalAlpha = clamp(f.life * 2, 0, 1);
      ctx.font = `${f.big ? 900 : 800} ${f.big ? 19 : 14}px "Russo One", sans-serif`;
      ctx.textAlign = 'center'; ctx.strokeStyle = CREAM; ctx.lineWidth = 4;
      ctx.strokeText(f.text, f.x, f.y); ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }

    for (const bb of this.bubbles) drawSpeechBubble(ctx, bb.text, bb.x, bb.y, clamp(bb.life, 0, 1), bb.isRed, ARENA_W, ARENA_H);

    // Compact live minimap in Complex Mode (pushed below top-right HUD on short/landscape viewports)
    if (this.mode === 'complex' && this.currentRoom && this.state === 'playing') {
      const mmY = clamp((78 - oy) / scale, 82, 196);
      drawComplexMinimap(ctx, this.rooms, this.currentRoom.key, ARENA_W - 152, mmY, 136, 94, this.time);
    }

    if (this.waveIntroTimer > 0 && this.state === 'playing') {
      const txt = this.mode === 'complex'
        ? `СЕЗОН ${this.season} · [${this.currentRoom.code}] ${this.currentRoom.name}`
        : `ВОЛНА ${this.wave} · [${this.setting.code}] ${this.setting.name}`;
      ctx.save(); ctx.globalAlpha = clamp(this.waveIntroTimer, 0, 1);
      ctx.translate(ARENA_W / 2, 128); ctx.rotate(-0.025);
      ctx.font = '900 22px "Russo One", sans-serif';
      const bw = Math.max(380, ctx.measureText(txt).width + 48);
      ctx.fillStyle = this.setting.deleted ? RED : OCHRE; ctx.strokeStyle = INK; ctx.lineWidth = 4;
      ctx.fillRect(-bw / 2, -26, bw, 52); ctx.strokeRect(-bw / 2, -26, bw, 52);
      ctx.fillStyle = this.setting.deleted ? CREAM : INK; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(txt, 0, 1); ctx.restore();
    }

    if (grainPattern) {
      ctx.save(); ctx.globalAlpha = 0.48; ctx.fillStyle = grainPattern;
      ctx.fillRect(WALL_PAD, WALL_PAD, ARENA_W - WALL_PAD * 2, ARENA_H - WALL_PAD * 2); ctx.restore();
    }

    if (this.state === 'playing' && !this.touchUiActive) {
      const mx = clamp(this.mouseWorld.x, 0, ARENA_W), my = clamp(this.mouseWorld.y, 0, ARENA_H);
      ctx.save(); ctx.translate(mx, my);
      const spreadR = 12 + this.player.recoil * 6;
      ctx.strokeStyle = CREAM; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(0, 0, spreadR, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(0, 0, spreadR, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(0, 0, 2.5, 0, Math.PI * 2); ctx.fill();
      if (this.player.reloading > 0) {
        const prog = 1 - this.player.reloading / this.getEffectiveStats().reload;
        ctx.strokeStyle = OCHRE; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(0, 0, spreadR + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * prog); ctx.stroke();
      }
      ctx.restore();
    }

    if (this.roomTransitionFlash > 0) {
      ctx.fillStyle = `rgba(22,18,16,${this.roomTransitionFlash})`;
      ctx.fillRect(0, 0, ARENA_W, ARENA_H);
    }
    if (this.flashAlpha > 0) {
      ctx.fillStyle = `rgba(207,63,47,${this.flashAlpha})`;
      ctx.fillRect(0, 0, ARENA_W, ARENA_H);
    }

    ctx.restore();
  }
}
