import assert from 'node:assert/strict';
import { CHARACTERS, PLAYABLE_HEROES, CHAR_MAP, SETTINGS, UPGRADES, MULTI_STATE_KOLOBOKS, MODERATORS } from '../src/characters.js';

globalThis.window = { matchMedia: () => ({ matches: false }) };
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ({}) }) };
globalThis.localStorage = { getItem: () => null, setItem: () => {} };

const { hitRotatedRect, resolveBulletCover, STUDIO_COVERS, ARENA_W, ARENA_H } = await import('../src/game.js');

assert.equal(CHARACTERS.length, 33, `Expected 33 wiki characters, got ${CHARACTERS.length}`);
assert.equal(PLAYABLE_HEROES.length, 8, 'Expected 8 playable heroes');
assert.equal(SETTINGS.length, 6, 'Expected 6 illustrated map settings');
assert.equal(MULTI_STATE_KOLOBOKS.length, 28, 'Expected 28 multi-state kolobok sheets');
assert.ok(MODERATORS.length >= 7, 'Expected >= 7 moderators');
assert.equal(new Set(CHARACTERS.map((c) => c.id)).size, CHARACTERS.length, 'Duplicate character IDs');

// Lore checks
assert.equal(CHAR_MAP.hctiwt.whiteEyes, true, 'Hctiwt must have canonical white eyes');
assert.equal(CHAR_MAP.mask.id, 'mask', 'Mask must be present');
assert.equal(CHAR_MAP.bulka.id, 'bulka', 'Bulka must be present');
assert.equal(SETTINGS.find((s) => s.id === 'space')?.deleted, true, 'Space station marked deleted content');

// Upgrade caps
const s = { fireRate: 0.14, reload: 1, damage: 15, maxDash: 2, speed: 300, pellets: 1, spread: 0.1, bounce: 0, pierce: 0, projSpeed: 700, luck: 1, scoreMult: 1, mag: 10, critChance: 0.1, abilityCd: 6 };
const p = { maxHp: 6, hp: 3 };
for (let i = 0; i < 15; i++) for (const u of UPGRADES) u.apply(s, p);
assert.ok(s.fireRate >= 0.065 && s.luck <= 2.4 && s.maxDash <= 5 && s.abilityCd >= 2.2 && p.maxHp <= 14);

// Rotated censor rect hit test
const bar = { x: 200, y: 200, w: 80, h: 20, angle: 0 };
assert.equal(hitRotatedRect(200, 200, 6, bar), true);
assert.equal(hitRotatedRect(200, 232, 6, bar), false);

// Cover pushout test
const cv = STUDIO_COVERS[0];
const b = { x: cv.x + 2, y: cv.y + cv.h / 2, r: 7, vx: 400, vy: 0 };
assert.equal(resolveBulletCover(b, cv), true);
assert.ok(b.x + b.r <= cv.x && b.vx < 0);

// Dual tram lanes (308..412 ± 42 -> 266..454) must never overlap STUDIO_COVERS!
for (const c of STUDIO_COVERS) {
  assert.ok(c.y + c.h < 266 || c.y > 454, `Cover overlaps dual tram lanes: ${JSON.stringify(c)}`);
}
assert.equal(ARENA_W / ARENA_H, 16 / 9);

console.log(`V2 SIM-CHECK OK: ${CHARACTERS.length} chars, ${SETTINGS.length} maps, ${MULTI_STATE_KOLOBOKS.length}x4 states, dual tram clearance verified.`);
