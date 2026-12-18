import assert from 'node:assert/strict';
import {
  CHARACTERS,
  PLAYABLE_HEROES,
  CHAR_MAP,
  SETTINGS,
  ALL_MAPS,
  BIG_MAP,
  SECRET_BOSS,
  SECONDARY_WEAPONS,
  GADGETS,
  HATS,
  SYNERGIES,
  MUTATORS,
  SHOP_CATALOG,
  LORE_ENTRIES,
  EASTER_EGGS,
  UPGRADES,
  MULTI_STATE_KOLOBOKS,
  MODERATORS,
} from '../src/characters.js';
import { buildComplexRooms, buildArenaProps, doorCenter, OPPOSITE_DIR, roomKey, PROP_META } from '../src/world.js';

globalThis.window = { matchMedia: () => ({ matches: false }) };
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ({ clearRect: () => {} }) }) };
globalThis.localStorage = { getItem: () => null, setItem: () => {} };
globalThis.requestAnimationFrame = () => 1;

const { Game, hitRotatedRect, resolveBulletCover, STUDIO_COVERS, ARENA_W, ARENA_H } = await import('../src/game.js');

// V2 base invariants
assert.equal(CHARACTERS.length, 33, `Expected 33 wiki characters, got ${CHARACTERS.length}`);
assert.equal(PLAYABLE_HEROES.length, 8, 'Expected 8 playable heroes');
assert.equal(SETTINGS.length, 6, 'Expected 6 illustrated map settings');
assert.equal(ALL_MAPS.length, 7, 'Expected 7 total maps (Complex + 6 arenas)');
assert.equal(BIG_MAP.id, 'complex', 'Complex map must be registered');
assert.equal(MULTI_STATE_KOLOBOKS.length, 28, 'Expected 28 multi-state kolobok sheets');
assert.ok(MODERATORS.length >= 7, 'Expected >= 7 moderators');
assert.equal(new Set(CHARACTERS.map((c) => c.id)).size, CHARACTERS.length, 'Duplicate character IDs');

// V3 content invariants
assert.equal(SECRET_BOSS.id, 'tostergpt', 'Secret boss ТостерГПТ must exist');
assert.equal(SECONDARY_WEAPONS.length, 7, 'Expected 7 secondary weapons');
assert.equal(new Set(SECONDARY_WEAPONS.map((w) => w.id)).size, 7, 'Duplicate weapon IDs');
assert.equal(GADGETS.length, 4, 'Expected 4 gadgets');
assert.equal(HATS.length, 7, 'Expected 7 hats');
assert.equal(SYNERGIES.length, 5, 'Expected 5 synergies');
assert.equal(MUTATORS.length, 4, 'Expected 4 mutators');
assert.ok(SHOP_CATALOG.length >= 5, 'Expected >= 5 shop items');
assert.equal(LORE_ENTRIES.length, 10, 'Expected 10 lore entries');
assert.equal(EASTER_EGGS.length, 10, 'Expected 10 easter eggs');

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

// Complex 3x3+1 room graph validation
const rooms = buildComplexRooms(1);
assert.equal(Object.keys(rooms).length, 10, 'Complex must have 9 + 1 secret rooms');
assert.equal(rooms['1,1'].kind, 'hub', 'Center (1,1) must be Hub');
assert.equal(rooms['2,2'].kind, 'boss', 'Corner (2,2) must be Boss room');
assert.equal(rooms['3,0'].secret, true, '(3,0) must be Secret room [КС]');
assert.equal(rooms['2,0'].secretDoor?.cracked, true, 'Noir-Archive must have cracked wall to [КС]');
// Every regular door must be bidirectional!
for (const r of Object.values(rooms)) {
  if (r.secret) continue;
  for (const [dir, [tx, ty]] of Object.entries(r.doors)) {
    const nb = rooms[roomKey(tx, ty)];
    assert.ok(nb, `Missing target room ${tx},${ty} from ${r.key}`);
    const back = nb.doors[OPPOSITE_DIR[dir]];
    assert.deepEqual(back, [r.gx, r.gy], `Door ${r.key}:${dir} -> ${nb.key} is not bidirectional`);
  }
  // Every prop type must exist and clear all doorway centers
  for (const pr of r.props) {
    assert.ok(PROP_META[pr.type], `Unknown prop type ${pr.type} in ${r.key}`);
    for (const dir of Object.keys(r.doors)) {
      const dc = doorCenter(dir);
      const d = Math.hypot(pr.x - dc.x, pr.y - dc.y);
      assert.ok(d >= 95, `Prop ${pr.type} in ${r.key} blocks ${dir} door (${d.toFixed(1)}px)`);
    }
  }
}
// Every lore_terminal points to a valid lore entry!
const loreIds = new Set(LORE_ENTRIES.map((l) => l.id));
for (const r of Object.values(rooms)) {
  for (const pr of r.props) {
    if (pr.type === 'lore_terminal') assert.ok(loreIds.has(pr.loreId), `Invalid loreId ${pr.loreId}`);
  }
}

// Arena props must strictly avoid dual tram lanes (266..454)
for (const st of SETTINGS) {
  const props = buildArenaProps(st.id, 2);
  for (const pr of props) {
    assert.ok(pr.y + pr.r < 266 || pr.y - pr.r > 454, `Arena prop ${pr.type} in ${st.id} overlaps dual tram lanes: y=${pr.y}, r=${pr.r}`);
  }
}

// Rotated censor rect & cover pushout tests
const bar = { x: 200, y: 200, w: 80, h: 20, angle: 0 };
assert.equal(hitRotatedRect(200, 200, 6, bar), true);
assert.equal(hitRotatedRect(200, 232, 6, bar), false);
const cv = STUDIO_COVERS[0];
const b = { x: cv.x + 2, y: cv.y + cv.h / 2, r: 7, vx: 400, vy: 0 };
assert.equal(resolveBulletCover(b, cv), true);
assert.ok(b.x + b.r <= cv.x && b.vx < 0);
for (const c of STUDIO_COVERS) {
  assert.ok(c.y + c.h < 266 || c.y > 454, `Cover overlaps dual tram lanes: ${JSON.stringify(c)}`);
}
assert.equal(ARENA_W / ARENA_H, 16 / 9);

// Headless gameplay smoke check: start complex, blast secret wall, shop, hats, props, gadget blank, season portal & arena!
const fakeCanvas = { width: 1280, height: 720, style: {}, classList: { toggle: () => {} }, getContext: () => ({ clearRect: () => {}, setTransform: () => {} }) };
const toasts = [];
const g = new Game(fakeCanvas, { koloboks: {} }, { onToast: (k, t) => toasts.push([k, t]) });
g.startGame('toster', 'complex');
assert.equal(g.mode, 'complex');
assert.equal(g.currentRoom.id, 'hub');

// Shop & dual weapon swap
g.rubles = 200;
assert.equal(g.buyShopItem('weapon').ok, true);
assert.ok(g.secondaryWeapon, 'Buying weapon must equip secondaryWeapon');
g.swapWeapon(0);
assert.equal(g.activeSlot, 0);
g.swapWeapon(1);
assert.equal(g.activeSlot, 1);

// Hat machine + Bowler HP perk stability (no stacking drift!)
const baseMaxHp = g.player.maxHp;
g.equipHat('bowler');
assert.equal(g.player.maxHp, baseMaxHp + 1, 'Bowler must grant +1 maxHp');
g.equipHat('cowboy');
assert.equal(g.player.maxHp, baseMaxHp, 'Swapping away from Bowler must remove +1 maxHp');
g.equipHat('cowboy');
assert.equal(g.player.maxHp, baseMaxHp, 'Re-equipping same hat must not drift HP');

// Context blank gadget clears bullets & unlocks blank_save
g.eBullets = Array.from({ length: 9 }, () => ({ x: 640, y: 360, vx: 10, vy: 0, r: 6, life: 3 }));
g.triggerGadget();
assert.equal(g.eBullets.length, 0, 'Context blank must clear all enemy bullets');
assert.equal(g.gadgetCharges, 1);

// Interactive props: Couch (+2 HP), Whiskey buff, Cauldron water wave, Altar (-1 HP for upgrade)
g.enterRoom(roomKey(1, 0), 'south');
g.player.hp = 2;
g.interactProp(g.currentRoom.props.find((x) => x.type === 'couch'));
assert.equal(g.player.hp, 4, 'Couch must heal +2 HP');

g.enterRoom(roomKey(0, 1), 'north');
g.interactProp(g.currentRoom.props.find((x) => x.type === 'whiskey'));
assert.ok(g.whiskeyBuff > 0, 'Whiskey must activate buff');

g.enterRoom(roomKey(0, 0), 'south');
g.eBullets = [{ x: 400, y: 400, vx: 0, vy: 0, r: 6, life: 2 }];
g.interactProp(g.currentRoom.props.find((x) => x.type === 'cauldron'));
assert.equal(g.eBullets.length, 0, 'Cauldron must clear bullets');
assert.equal(g.waterZones.length, 1, 'Cauldron must spawn slowing water zone');

const hpBeforeAltar = g.player.hp;
const rublesBeforeAltar = g.rubles;
g.interactProp(g.currentRoom.props.find((x) => x.type === 'altar'));
assert.equal(g.player.hp, hpBeforeAltar - 1, 'Altar must cost 1 HP');
assert.equal(g.rubles, rublesBeforeAltar + 90, 'Altar must grant +90 ₽');
assert.equal(g.state, 'upgrade', 'Altar must open upgrade draft');
g.applyUpgrade(UPGRADES[0]);
assert.equal(g.state, 'playing', 'Applying altar upgrade returns to playing');

// Secret cracked wall & Secret Boss ТостерГПТ (locks [КС] & does not leak across rooms!)
g.enterRoom(roomKey(2, 0), 'south');
assert.equal(g.currentRoom.id, 'noir');
assert.equal(g.checkSecretWallBlast(1125, 360, 130), true, 'Barrel explosion in Noir must open [КС]');
assert.deepEqual(g.currentRoom.doors.east, [3, 0]);
g.enterRoom(roomKey(3, 0), 'west');
assert.equal(g.currentRoom.secret, true);
g.interactProp(g.currentRoom.props.find((x) => x.type === 'secret_boss_term'));
assert.equal(g.boss?.id, 'tostergpt', 'Secret boss ТостерГПТ must spawn');
assert.equal(g.doorsLocked, true, '[КС] doors must lock during ТостерГПТ fight');
g.drops.push({ x: 500, y: 500, kind: 'coin', life: 10 });
g.enterRoom(roomKey(1, 1), null);
assert.equal(g.enemies.length, 0, 'enterRoom must clear leftover enemies/bosses');
assert.equal(g.spawnQueue.length, 0, 'enterRoom must clear spawnQueue');
assert.equal(g.drops.length, 0, 'enterRoom must clear leftover drops');
assert.equal(g.boss, null, 'enterRoom must clear boss ref');

// Regression: shop hat duplicate block, upgrade_box sets state=upgrade, blank_pro does not stack on unrelated upgrades
g.rubles = 300;
g.equipHat('fedora');
const rBeforeHat = g.rubles;
assert.equal(g.buyShopItem('hat', 'fedora').ok, false, 'Must block buying already equipped hat');
assert.equal(g.rubles, rBeforeHat, 'Blocked hat buy must not deduct rubles');
assert.equal(g.buyShopItem('upgrade_box').openUpgrade, true);
assert.equal(g.state, 'upgrade', 'upgrade_box must transition game.state to upgrade');
g.gadgetCharges = 2;
g.applyUpgrade(UPGRADES.find((u) => u.id === 'blank_pro'));
assert.equal(g.gadgetMaxCharges, 5);
assert.equal(g.gadgetCharges, 3);
g.applyUpgrade(UPGRADES[0]);
assert.equal(g.gadgetCharges, 3, 'Unrelated upgrade must not grant extra gadget charges');
g.gadgetCharges = 4;
g.buyShopItem('blank');
assert.equal(g.gadgetCharges, 5, 'buyShopItem(blank) must cap at gadgetMaxCharges without double-counting');

// Regression: tram switch priority when standing near switch even with a prop nearby
g.triggerTram(0);
g.player.x = 640; g.player.y = 360;
g.nearestProp = g.activeProps.find((x) => x.type === 'amp') || null;
assert.equal(g.tryInteract(), true);
assert.equal(g.tram.switched, true, '[E] near tram switch must flip switch even with nearestProp set');

// Regression: Banhammer meleeWave hits each shootable prop only once per swing, and dead censor bars don't eat bullets
g.giveSecondaryWeapon('banhammer');
const testCrate = { id: 'tc', type: 'crate', x: 660, y: 360, r: 28, hp: 100, maxHp: 100, cd: 0, hitFlash: 0 };
g.activeProps = [testCrate];
g.bullets = [];
g.firePlayerBullet(0, 42, 0, 4, 0, '#4c8c7f', 660, 360, false, false, { meleeWave: true });
const meleeDmg = g.bullets[0].dmg;
g.updateBullets(0.016);
g.updateBullets(0.016);
assert.equal(testCrate.hp, 100 - meleeDmg, 'meleeWave must hit a crate only once');
g.censorBars = [{ x: 700, y: 360, w: 80, h: 20, angle: 0, hp: 0, life: 3 }];
g.bullets = [];
g.firePlayerBullet(0, 20, 0, 0, 0, '#e4a827', 700, 360);
g.updateBullets(0.016);
assert.equal(g.bullets.length, 1, 'Dead censorBar must not absorb bullets');

// Season progression rebuilds complex cleanly
g.advanceSeason();
assert.equal(g.season, 2);
assert.equal(g.currentRoom.id, 'hub');
assert.equal(g.rooms['2,0'].secretDoor.cracked, true, 'New season resets cracked wall');

// Classic Arena mode smoke check (with space low gravity + tram safety)
g.startGame('claude', 'space');
assert.equal(g.mode, 'arena');
assert.equal(g.setting.id, 'space');
assert.ok(g.activeProps.length >= 5, 'Arena must spawn interactive props');
assert.ok(g.spawnQueue.length > 0, 'Wave 1 must populate spawn queue');

// Regression: one_hp mutator blocks pointless heal purchase in shop
g.mutators.add('one_hp');
g.rubles = 100;
assert.equal(g.buyShopItem('heal').ok, false, 'heal must be blocked under one_hp mutator');
assert.equal(g.rubles, 100);

// Check unlockEasterEgg toast uses Russian name, not raw id
assert.ok(toasts.some(([k, t]) => k.includes('ПАСХАЛКА') && t.includes('Сброс Контекста')), `Expected Russian easter egg toast, got ${JSON.stringify(toasts)}`);

// Check dt-based exponential damping invariance (30/60/120 Hz) for stun and gas clouds
{
  const runStun = (steps, dt) => {
    const e = { x: 640, y: 360, r: 20, vx: 300, vy: 0, stunTimer: 10, hitFlash: 0, marked: 0, spawnPop: 0, billiardCd: 0, bob: 0, censorTimer: 0, burstLeft: 0 };
    g.enemies = [e]; g.decoys = []; g.obstacles = []; g.censorBars = [];
    for (let i = 0; i < steps; i++) g.updateEnemies(dt);
    return e.vx;
  };
  const s30 = runStun(15, 1 / 30), s60 = runStun(30, 1 / 60), s120 = runStun(60, 1 / 120);
  assert.ok(Math.abs(s30 - s60) < 1e-6 && Math.abs(s60 - s120) < 1e-6, `Stun damping must be dt-invariant: ${s30}, ${s60}, ${s120}`);
  // Verify gasClouds inside g.update() matches Math.pow(0.9, dt * 60)
  const sampleGas = (dt) => {
    g.state = 'playing'; g.enemies = []; g.spawnQueue = [1]; g.bullets = []; g.eBullets = []; g.moderators = []; g.turrets = []; g.censorBars = []; g.decoys = []; g.drops = []; g.particles = []; g.firePools = []; g.tram = null;
    g.player.x = 640; g.player.y = 360; g.player.vx = 300; g.player.vy = 0; g.player.invuln = 99; g.player.dashTimer = 0; g.player.reloading = 0; g.player.fireCd = 99;
    g.keys.clear(); g.touchMove = { x: 0, y: 0 }; g.touchAim = { active: false, x: 0, y: 0 }; g.touchFiring = false; g.mouseDown = false;
    g.gasClouds = [{ x: 640, y: 360, r: 200, life: 10, dmgCd: 10 }];
    const blend = 1 - Math.exp(-16 * dt);
    const expected = (300 + (0 - 300) * blend) * Math.pow(0.9, dt * 60);
    g.update(dt);
    return { actual: g.player.vx, expected };
  };
  const g30 = sampleGas(1 / 30), g120 = sampleGas(1 / 120);
  assert.ok(Math.abs(g30.actual - g30.expected) < 1e-6 && Math.abs(g120.actual - g120.expected) < 1e-6, `gasClouds damping mismatch: ${JSON.stringify({ g30, g120 })}`);
}

console.log(`V3 SIM-CHECK OK: ${CHARACTERS.length} chars, ${ALL_MAPS.length} maps (10-room Complex + 6 arenas), ${SECONDARY_WEAPONS.length} weapons, ${GADGETS.length} gadgets, ${HATS.length} hats, ${LORE_ENTRIES.length} lore, ${EASTER_EGGS.length} easter eggs, props/shop/altar/season/secret [КС]/ТостерГПТ verified.`);
