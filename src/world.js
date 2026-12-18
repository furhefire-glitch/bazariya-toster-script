// World layouts: 3x3+1 interconnected Complex ("КОМПЛЕКС БАЗАРИИ"),
// themed single-arena interactive props, and risograph prop renderer.

export const ARENA_W = 1280;
export const ARENA_H = 720;
export const WALL_PAD = 76;
export const DOOR_HALF = 58;

const INK = '#161210';
const CREAM = '#efe6d0';
const RED = '#cf3f2f';
const OCHRE = '#e4a827';
const TEAL = '#2c5e54';
const MONO = '"JetBrains Mono", ui-monospace, Consolas, monospace';

export const PROP_META = {
  crate: { label: 'Ящик лута', shootable: true, interact: false, hp: 36, r: 28, color: '#a66e3c' },
  barrel: { label: 'Пороховая бочка', shootable: true, interact: false, hp: 28, r: 26, color: '#cf3f2f' },
  amp: { label: 'Усилитель TTS', shootable: true, interact: true, r: 30, color: '#4c8c7f', prompt: '[E] ИМПУЛЬС TTS' },
  ssl: { label: 'Сервер SSL (ЭМИ)', shootable: true, interact: true, r: 30, color: '#17a3d9', prompt: '[E] ЭМИ-СБРОС' },
  chest: { label: 'Сундук лута', shootable: false, interact: true, r: 30, color: '#e4a827', prompt: '[E] ОТКРЫТЬ СУНДУК' },
  hat_machine: { label: 'Шапконадеватель', shootable: false, interact: true, r: 34, color: '#69a89a', prompt: '[E] ШЛЯПА' },
  shop: { label: 'Почта Геммы', shootable: false, interact: true, r: 36, color: '#e4a827', prompt: '[E] МАГАЗИН ГЕММЫ' },
  couch: { label: 'Кушетка Долка', shootable: false, interact: true, r: 38, color: '#8f342c', prompt: '[E] ПРИЛЕЧЬ (+2 HP)' },
  whiskey: { label: 'Бар Клода', shootable: false, interact: true, r: 34, color: '#8b572a', prompt: '[E] ВИСКИ-БАФФ' },
  cannon: { label: 'Пушка палубы', shootable: false, interact: true, r: 34, color: '#3b474f', prompt: '[E] ЗАЛП ПУШКИ' },
  cauldron: { label: 'Котёл Мистраля', shootable: false, interact: true, r: 34, color: '#ff8c1a', prompt: '[E] ЛИТЬ ВОДУ' },
  altar: { label: 'Алтарь Доната', shootable: false, interact: true, r: 34, color: '#7338bd', prompt: '[E] -1 HP ЗА ЛУТ' },
  lore_terminal: { label: 'Лоровый терминал', shootable: false, interact: true, r: 28, color: '#436c96', prompt: '[E] ЧИТАТЬ ЛОР' },
  secret_boss_term: { label: 'Терминал ТостерГПТ', shootable: false, interact: true, r: 34, color: '#cf3f2f', prompt: '[E] ВЫЗВАТЬ ТОСТЕРГПТ' },
  season_portal: { label: 'Портал Сезона', shootable: false, interact: true, r: 36, color: '#fac210', prompt: '[E] НОВЫЙ СЕЗОН' },
};

function makeProp(type, x, y, extra = {}) {
  const m = PROP_META[type] || PROP_META.crate;
  return {
    id: `${type}_${Math.round(x)}_${Math.round(y)}_${Math.floor(Math.random() * 9999)}`,
    type,
    x,
    y,
    r: m.r,
    hp: m.hp || 0,
    maxHp: m.hp || 0,
    cd: 0,
    used: false,
    locked: false,
    hitFlash: 0,
    ...extra,
  };
}

export function doorCenter(dir) {
  if (dir === 'north') return { x: ARENA_W / 2, y: WALL_PAD };
  if (dir === 'south') return { x: ARENA_W / 2, y: ARENA_H - WALL_PAD };
  if (dir === 'west') return { x: WALL_PAD, y: ARENA_H / 2 };
  return { x: ARENA_W - WALL_PAD, y: ARENA_H / 2 };
}

export const OPPOSITE_DIR = { north: 'south', south: 'north', west: 'east', east: 'west' };

export function roomKey(gx, gy) {
  return `${gx},${gy}`;
}

/** Build fresh 3x3 interconnected Complex + 1 hidden Secret Room [КС] at (3,0). */
export function buildComplexRooms(season = 1) {
  const specs = [
    {
      gx: 1, gy: 1, id: 'hub', code: 'ХАБ', name: 'ПОЧТА ГЕММЫ', settingId: 'basement', kind: 'hub',
      cleared: true, visited: true, hasTram: false,
      doors: { north: [1, 0], south: [1, 2], west: [0, 1], east: [2, 1] },
      covers: [],
      props: [
        makeProp('shop', 420, 210),
        makeProp('hat_machine', 860, 210),
        makeProp('lore_terminal', 420, 520, { loreId: 'bazariya_core' }),
        makeProp('amp', 860, 520),
        makeProp('crate', 250, 220),
        makeProp('crate', 1030, 500),
      ],
    },
    {
      gx: 0, gy: 1, id: 'west', code: 'ДЗ', name: 'САЛУН ДИКОГО ЗАПАДА', settingId: 'west', kind: 'combat',
      cleared: false, visited: false, hasTram: false, waveScale: 0.9, enemyCount: 6 + season * 2,
      doors: { east: [1, 1], north: [0, 0], south: [0, 2] },
      covers: [{ x: 320, y: 185, w: 80, h: 62, kind: 'crate' }, { x: 880, y: 470, w: 80, h: 62, kind: 'barrel' }],
      props: [
        makeProp('whiskey', 215, 195),
        makeProp('barrel', 490, 260),
        makeProp('barrel', 760, 440),
        makeProp('barrel', 940, 210),
        makeProp('crate', 240, 530),
        makeProp('chest', 1030, 195, { locked: true }),
      ],
    },
    {
      gx: 2, gy: 1, id: 'pirate', code: 'ПК', name: 'ПАЛУБА ПИРАТОВ', settingId: 'pirate', kind: 'combat',
      cleared: false, visited: false, hasTram: false, waveScale: 0.95, enemyCount: 6 + season * 2,
      doors: { west: [1, 1], north: [2, 0], south: [2, 2] },
      covers: [{ x: 340, y: 465, w: 80, h: 62, kind: 'barrel' }, { x: 860, y: 180, w: 80, h: 62, kind: 'crate' }],
      props: [
        makeProp('cannon', 210, 200, { cannonDir: 1 }),
        makeProp('barrel', 480, 220),
        makeProp('barrel', 760, 490),
        makeProp('crate', 980, 520),
        makeProp('lore_terminal', 1060, 190, { loreId: 'tram_paradox' }),
        makeProp('chest', 220, 525, { locked: true }),
      ],
    },
    {
      gx: 1, gy: 0, id: 'dolk_office', code: 'ДД', name: 'КАБИНЕТ ДОЛКА', settingId: 'basement', kind: 'sanctuary',
      cleared: false, visited: false, hasTram: false, waveScale: 0.85, enemyCount: 5 + season,
      doors: { south: [1, 1], west: [0, 0], east: [2, 0] },
      covers: [{ x: 430, y: 455, w: 80, h: 62, kind: 'amp' }, { x: 770, y: 455, w: 80, h: 62, kind: 'mail' }],
      props: [
        makeProp('couch', 640, 200),
        makeProp('lore_terminal', 300, 195, { loreId: 'dolk_office' }),
        makeProp('lore_terminal', 980, 195, { loreId: 'shadows_origin' }),
        makeProp('crate', 220, 515),
        makeProp('crate', 1060, 515),
      ],
    },
    {
      gx: 1, gy: 2, id: 'depot', code: 'ТП', name: 'ДЕПО ТРАМВАЯ', settingId: 'basement', kind: 'combat',
      cleared: false, visited: false, hasTram: true, waveScale: 1.0, enemyCount: 7 + season * 2,
      doors: { north: [1, 1], west: [0, 2], east: [2, 2] },
      covers: [
        { x: 295, y: 170, w: 80, h: 62, kind: 'crate' },
        { x: ARENA_W - 375, y: 170, w: 80, h: 62, kind: 'barrel' },
        { x: 295, y: ARENA_H - 232, w: 80, h: 62, kind: 'amp' },
        { x: ARENA_W - 375, y: ARENA_H - 232, w: 80, h: 62, kind: 'mail' },
      ],
      props: [
        makeProp('barrel', 490, 195),
        makeProp('barrel', 790, 525),
        makeProp('amp', 1050, 195),
        makeProp('crate', 210, 525),
        makeProp('chest', 640, 535, { locked: true }),
      ],
    },
    {
      gx: 0, gy: 0, id: 'tavern', code: 'ФТ', name: 'ФЭНТЕЗИ ТАВЕРНА', settingId: 'tavern', kind: 'combat',
      cleared: false, visited: false, hasTram: false, waveScale: 1.05, enemyCount: 7 + season * 2,
      doors: { south: [0, 1], east: [1, 0] },
      covers: [{ x: 460, y: 310, w: 80, h: 62, kind: 'crate' }, { x: 750, y: 310, w: 80, h: 62, kind: 'crate' }],
      props: [
        makeProp('cauldron', 260, 210),
        makeProp('altar', 1010, 210),
        makeProp('barrel', 260, 525),
        makeProp('lore_terminal', 1020, 525, { loreId: 'donate_post' }),
        makeProp('crate', 430, 535),
      ],
    },
    {
      gx: 2, gy: 0, id: 'noir', code: 'НД', name: 'НУАР-АРХИВ', settingId: 'noir', kind: 'combat',
      cleared: false, visited: false, hasTram: false, waveScale: 1.1, enemyCount: 7 + season * 2,
      doors: { south: [2, 1], west: [1, 0] },
      secretDoor: { dir: 'east', target: [3, 0], cracked: true },
      covers: [{ x: 340, y: 260, w: 80, h: 62, kind: 'amp' }, { x: 790, y: 420, w: 80, h: 62, kind: 'mail' }],
      props: [
        makeProp('ssl', 640, 195),
        makeProp('barrel', 1125, 360), // Hint barrel right next to cracked east wall!
        makeProp('barrel', 300, 525),
        makeProp('lore_terminal', 235, 195, { loreId: 'find_human' }),
        makeProp('crate', 920, 195),
        makeProp('chest', 960, 540, { locked: true }),
      ],
    },
    {
      gx: 0, gy: 2, id: 'storage', code: 'СМ', name: 'СКЛАД МОДЕРАТОРОВ', settingId: 'basement', kind: 'treasure',
      cleared: false, visited: false, hasTram: false, waveScale: 0.9, enemyCount: 5 + season,
      doors: { north: [0, 1], east: [1, 2] },
      covers: [{ x: 420, y: 280, w: 80, h: 62, kind: 'mail' }, { x: 790, y: 280, w: 80, h: 62, kind: 'crate' }],
      props: [
        makeProp('chest', 260, 520, { locked: true, quality: 'weapon' }),
        makeProp('chest', 1020, 520, { locked: true, quality: 'rich' }),
        makeProp('hat_machine', 260, 210),
        makeProp('lore_terminal', 1020, 210, { loreId: 'mini_bazariya' }),
        makeProp('crate', 640, 525),
      ],
    },
    {
      gx: 2, gy: 2, id: 'boss', code: 'БС', name: 'ЗАЛ ТЕНЕЙ · БОСС', settingId: 'noir', kind: 'boss',
      cleared: false, visited: false, hasTram: false, waveScale: 1.0, enemyCount: 2 + season,
      doors: { north: [2, 1], west: [1, 2] },
      covers: [{ x: 300, y: 195, w: 80, h: 62, kind: 'amp' }, { x: 900, y: 195, w: 80, h: 62, kind: 'amp' }],
      props: [
        makeProp('barrel', 300, 535),
        makeProp('barrel', 980, 535),
        makeProp('ssl', 640, 540),
      ],
    },
    {
      gx: 3, gy: 0, id: 'secret_ks', code: 'КС', name: 'СЕКРЕТНЫЙ ШЛЮЗ [КС]', settingId: 'space', kind: 'secret',
      secret: true, cleared: true, visited: false, hasTram: false, lowGravity: true,
      doors: { west: [2, 0] },
      covers: [{ x: 430, y: 190, w: 80, h: 62, kind: 'mail' }, { x: 770, y: 468, w: 80, h: 62, kind: 'mail' }],
      props: [
        makeProp('secret_boss_term', 640, 340),
        makeProp('chest', 980, 210, { quality: 'legendary' }),
        makeProp('lore_terminal', 980, 520, { loreId: 'deleted_space' }),
        makeProp('lore_terminal', 300, 520, { loreId: 'tostergpt_file' }),
        makeProp('crate', 300, 210),
      ],
    },
  ];

  const map = {};
  for (const r of specs) {
    r.key = roomKey(r.gx, r.gy);
    r.spawned = r.cleared;
    map[r.key] = r;
  }
  return map;
}

/** Build themed interactive props for classic single-arena wave mode (strictly outside dual tram lanes 266..454!). */
export function buildArenaProps(settingId, wave = 1) {
  const props = [
    makeProp('crate', 165, 165),
    makeProp('crate', ARENA_W - 165, ARENA_H - 165),
    makeProp('barrel', ARENA_W - 175, 165),
    makeProp('barrel', 175, ARENA_H - 165),
  ];
  switch (settingId) {
    case 'west':
      props.push(makeProp('whiskey', 640, 160), makeProp('barrel', 495, 555));
      break;
    case 'pirate':
      props.push(makeProp('cannon', 150, 560, { cannonDir: 1 }), makeProp('barrel', 640, 160));
      break;
    case 'tavern':
      props.push(makeProp('cauldron', 640, 160), makeProp('altar', 640, 560));
      break;
    case 'noir':
      props.push(makeProp('ssl', 640, 160), makeProp('amp', 640, 560));
      break;
    case 'space':
      props.push(makeProp('ssl', 640, 160), makeProp('chest', 640, 560));
      break;
    default:
      props.push(makeProp('amp', 640, 160), makeProp('hat_machine', 640, 560));
      break;
  }
  if (wave >= 2 && wave % 2 === 0 && !props.some((p) => p.type === 'chest')) {
    props.push(makeProp('chest', 495, 165));
  }
  return props;
}

export function resolveCircleProp(ent, pr) {
  if (pr.removed) return;
  const dx = ent.x - pr.x;
  const dy = ent.y - pr.y;
  const d = Math.hypot(dx, dy);
  const minD = ent.r + pr.r * 0.78;
  if (d < minD) {
    if (d > 0.001) {
      ent.x += (dx / d) * (minD - d);
      ent.y += (dy / d) * (minD - d);
    } else {
      ent.x += minD;
    }
  }
}

export function drawInteractiveProp(ctx, pr, t, assets = {}, nearPlayer = false) {
  if (pr.removed) return;
  const meta = PROP_META[pr.type] || PROP_META.crate;
  const imgKey =
    pr.type === 'crate' || pr.type === 'chest' ? 'propCrate'
      : pr.type === 'barrel' ? 'propBarrel'
        : pr.type === 'amp' || pr.type === 'ssl' ? 'propAmp'
          : null;

  ctx.save();
  ctx.translate(pr.x, pr.y);

  // Soft ink ground shadow
  ctx.fillStyle = 'rgba(22,18,16,0.32)';
  ctx.beginPath();
  ctx.ellipse(3, pr.r * 0.62, pr.r * 0.92, pr.r * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();

  // Interactive aura ring
  if (nearPlayer && meta.interact && !pr.used && !pr.locked && pr.cd <= 0) {
    ctx.strokeStyle = OCHRE;
    ctx.lineWidth = 3.5;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, pr.r + 10 + Math.sin(t * 9) * 2.5, t * 1.4, t * 1.4 + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Hit flash tint
  if (pr.hitFlash > 0.1) ctx.scale(1.12, 0.9);

  if (imgKey && assets[imgKey]?.complete && assets[imgKey].naturalWidth > 0 && pr.type !== 'chest' && pr.type !== 'ssl') {
    const img = assets[imgKey];
    const sz = pr.r * 2.15;
    ctx.drawImage(img, -sz / 2, -sz / 2 - 4, sz, sz);
    if (pr.type === 'barrel') {
      // Red danger band so players immediately know it explodes!
      ctx.fillStyle = RED;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.roundRect(-14, -7, 28, 14, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = CREAM;
      ctx.font = `900 10px ${MONO}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('БУМ', 0, 0.5);
    } else if (pr.type === 'amp' && pr.cd > 0) {
      ctx.fillStyle = 'rgba(22,18,16,0.55)';
      ctx.beginPath(); ctx.arc(0, 0, pr.r * 0.72, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    drawStylizedProp(ctx, pr, t, meta);
  }

  // Subtle top label when nearby or key special prop
  let badge = '';
  if (pr.type === 'chest' && pr.locked) badge = 'ЗАКРЫТО';
  else if (pr.type === 'secret_boss_term' && !pr.used) badge = 'ТОСТЕРГПТ!';
  else if (pr.type === 'season_portal') badge = 'СЕЗОН +1';
  else if (pr.type === 'altar' && !pr.used) badge = '-1 HP';
  else if (pr.cd > 0) badge = `${Math.ceil(pr.cd)}с`;
  else if (nearPlayer && meta.interact && !pr.used) {
    badge = pr.type === 'hat_machine' && pr.usedOnce ? '[E] ШЛЯПА (20 ₽)' : meta.prompt;
  }

  if (badge) {
    ctx.font = `800 10px ${MONO}`;
    const bw = Math.max(48, ctx.measureText(badge).width + 12);
    ctx.fillStyle = nearPlayer && !pr.locked && !pr.used ? OCHRE : INK;
    ctx.strokeStyle = nearPlayer && !pr.locked && !pr.used ? INK : CREAM;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-bw / 2, -pr.r - 22, bw, 17, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = nearPlayer && !pr.locked && !pr.used ? INK : CREAM;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(badge, 0, -pr.r - 13);
  }

  ctx.restore();
}

function drawStylizedProp(ctx, pr, t, meta) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  const r = pr.r;

  switch (pr.type) {
    case 'chest':
      ctx.fillStyle = pr.used ? '#5d4a3a' : pr.quality === 'legendary' ? '#fac210' : pr.locked ? '#6b6560' : '#d69745';
      ctx.beginPath(); ctx.roundRect(-r * 0.9, -r * 0.65, r * 1.8, r * 1.3, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = pr.used ? '#2a2018' : RED;
      ctx.fillRect(-r * 0.9, -3, r * 1.8, 7); ctx.strokeRect(-r * 0.9, -3, r * 1.8, 7);
      ctx.fillStyle = pr.locked ? CREAM : OCHRE;
      ctx.beginPath(); ctx.roundRect(-7, -7, 14, 14, 3); ctx.fill(); ctx.stroke();
      break;
    case 'ssl':
      ctx.fillStyle = '#243a47';
      ctx.beginPath(); ctx.roundRect(-22, -28, 44, 54, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = pr.cd > 0 ? '#666' : '#17a3d9';
      ctx.fillRect(-15, -18, 30, 8); ctx.fillRect(-15, -4, 30, 8); ctx.fillRect(-15, 10, 30, 8);
      ctx.fillStyle = CREAM; ctx.font = `900 8px ${MONO}`; ctx.textAlign = 'center';
      ctx.fillText('SSL', 0, -11);
      break;
    case 'hat_machine':
      ctx.fillStyle = '#4c8c7f';
      ctx.beginPath(); ctx.roundRect(-26, -30, 52, 58, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = CREAM;
      ctx.fillRect(-18, -20, 36, 22); ctx.strokeRect(-18, -20, 36, 22);
      // Mini hat icon
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.ellipse(0, -5, 12, 3.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(-7, -15, 14, 10);
      ctx.fillStyle = OCHRE; ctx.fillRect(-18, 8, 36, 12); ctx.strokeRect(-18, 8, 36, 12);
      break;
    case 'shop':
      ctx.fillStyle = OCHRE;
      ctx.beginPath(); ctx.roundRect(-30, -24, 60, 48, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = RED;
      ctx.fillRect(-34, -30, 68, 13); ctx.strokeRect(-34, -30, 68, 13);
      ctx.fillStyle = CREAM; ctx.font = `900 10px ${MONO}`; ctx.textAlign = 'center';
      ctx.fillText('ПОЧТА ₽', 0, -20.5);
      ctx.fillStyle = INK; ctx.font = `900 18px "Russo One", sans-serif`;
      ctx.fillText('₽', 0, 12);
      break;
    case 'couch':
      ctx.fillStyle = pr.used ? '#5e4542' : '#9c2f27';
      ctx.beginPath(); ctx.roundRect(-38, -20, 76, 40, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#c24e44';
      ctx.beginPath(); ctx.roundRect(-30, -8, 60, 22, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = CREAM;
      ctx.beginPath(); ctx.roundRect(-33, -12, 16, 20, 5); ctx.fill(); ctx.stroke();
      break;
    case 'whiskey':
      ctx.fillStyle = '#704422';
      ctx.beginPath(); ctx.roundRect(-34, -18, 68, 36, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = OCHRE;
      ctx.beginPath(); ctx.roundRect(-14, -22, 12, 24, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f2cf8c';
      ctx.beginPath(); ctx.roundRect(8, -14, 12, 16, 2); ctx.fill(); ctx.stroke();
      break;
    case 'cannon':
      ctx.fillStyle = '#6b4226';
      ctx.beginPath(); ctx.roundRect(-24, -16, 48, 32, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2d3338';
      ctx.beginPath(); ctx.roundRect(-10, -10, 44 * (pr.cannonDir || 1), 20, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = OCHRE; ctx.beginPath(); ctx.arc(-6, 0, 5, 0, Math.PI * 2); ctx.fill();
      break;
    case 'cauldron':
      ctx.fillStyle = '#2b2624';
      ctx.beginPath(); ctx.arc(0, 0, 28, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = pr.cd > 0 ? '#556' : '#17a3d9';
      ctx.beginPath(); ctx.arc(0, 0, 20 + Math.sin(t * 5) * 1.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fffdf5';
      ctx.beginPath(); ctx.arc(-6 + Math.sin(t * 4) * 3, -4, 4, 0, Math.PI * 2); ctx.arc(7, 5 + Math.cos(t * 5) * 2, 3, 0, Math.PI * 2); ctx.fill();
      break;
    case 'altar':
      ctx.fillStyle = pr.used ? '#444' : '#35204d';
      ctx.beginPath(); ctx.moveTo(-24, 24); ctx.lineTo(-18, -22); ctx.lineTo(18, -22); ctx.lineTo(24, 24); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = pr.used ? '#666' : RED;
      ctx.beginPath(); ctx.arc(0, -10, 9 + Math.sin(t * 6) * 1.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      break;
    case 'lore_terminal':
      ctx.fillStyle = pr.used ? '#54687a' : '#2f5377';
      ctx.beginPath(); ctx.roundRect(-20, -24, 40, 46, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = pr.used ? '#bcc7cf' : '#a8e0f5';
      ctx.fillRect(-14, -17, 28, 18); ctx.strokeRect(-14, -17, 28, 18);
      ctx.fillStyle = INK; ctx.font = `900 10px ${MONO}`; ctx.textAlign = 'center';
      ctx.fillText('ЛОР', 0, -5);
      break;
    case 'secret_boss_term':
      ctx.fillStyle = pr.used ? '#333' : '#161210';
      ctx.beginPath(); ctx.roundRect(-28, -28, 56, 56, 8); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = RED; ctx.lineWidth = 3;
      ctx.strokeRect(-22, -22, 44, 44);
      ctx.fillStyle = '#fffdf5'; ctx.font = `900 11px ${MONO}`; ctx.textAlign = 'center';
      ctx.fillText('GPT?', 0, 4);
      break;
    case 'season_portal': {
      ctx.strokeStyle = INK; ctx.lineWidth = 4;
      ctx.fillStyle = OCHRE;
      ctx.beginPath(); ctx.arc(0, 0, 32, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = TEAL;
      ctx.beginPath(); ctx.arc(0, 0, 22 + Math.sin(t * 7) * 3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = CREAM; ctx.font = `900 16px "Russo One", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('>>', 0, 1);
      break;
    }
    default:
      ctx.fillStyle = meta.color || '#a66e3c';
      ctx.beginPath(); ctx.roundRect(-r * 0.85, -r * 0.85, r * 1.7, r * 1.7, 6); ctx.fill(); ctx.stroke();
  }
}

export function drawRoomDoors(ctx, room, locked, t) {
  const dirs = ['north', 'south', 'west', 'east'];
  for (const dir of dirs) {
    const hasDoor = !!room.doors?.[dir];
    const isSecretCracked = room.secretDoor && room.secretDoor.dir === dir && room.secretDoor.cracked;
    if (!hasDoor && !isSecretCracked) continue;
    const c = doorCenter(dir);
    const horiz = dir === 'north' || dir === 'south';
    const w = horiz ? DOOR_HALF * 2 : 34;
    const h = horiz ? 34 : DOOR_HALF * 2;

    ctx.save();
    ctx.translate(c.x, c.y);

    if (isSecretCracked) {
      // Cracked wall hint inviting explosions!
      ctx.fillStyle = '#3a2f29';
      ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
      ctx.fillRect(-w / 2, -h / 2, w, h); ctx.strokeRect(-w / 2, -h / 2, w, h);
      ctx.strokeStyle = Math.sin(t * 5) > 0 ? OCHRE : RED;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-6, -28); ctx.lineTo(7, -8); ctx.lineTo(-8, 12); ctx.lineTo(6, 30);
      ctx.moveTo(7, -8); ctx.lineTo(-2, 4);
      ctx.stroke();
      ctx.restore();
      continue;
    }

    // Open glowing doorway vs slammed blast shutter
    ctx.fillStyle = locked ? '#2a2018' : '#2c5e54';
    ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 5); ctx.fill(); ctx.stroke();

    if (locked) {
      ctx.fillStyle = RED;
      ctx.font = `900 10px ${MONO}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (horiz) ctx.fillText('ЗАКРЫТО', 0, 1);
      else { ctx.rotate(dir === 'west' ? -Math.PI / 2 : Math.PI / 2); ctx.fillText('ЗАКРЫТО', 0, 1); }
    } else {
      const pulse = 0.7 + Math.sin(t * 5) * 0.3;
      ctx.fillStyle = OCHRE;
      ctx.globalAlpha = pulse;
      ctx.beginPath();
      if (dir === 'north') { ctx.moveTo(0, -10); ctx.lineTo(-12, 8); ctx.lineTo(12, 8); }
      else if (dir === 'south') { ctx.moveTo(0, 10); ctx.lineTo(-12, -8); ctx.lineTo(12, -8); }
      else if (dir === 'west') { ctx.moveTo(-10, 0); ctx.lineTo(8, -12); ctx.lineTo(8, 12); }
      else { ctx.moveTo(10, 0); ctx.lineTo(-8, -12); ctx.lineTo(-8, 12); }
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
}

export function drawComplexMinimap(ctx, rooms, currentKey, x, y, w, h, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(239,230,208,0.92)';
  ctx.strokeStyle = INK; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(0, 0, w, h, 6); ctx.fill(); ctx.stroke();

  const cols = 4, rows = 3;
  const pad = 8;
  const cw = (w - pad * 2) / cols;
  const ch = (h - pad * 2) / rows;

  // Draw connectors first
  ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
  for (const r of Object.values(rooms)) {
    if (r.secret && !r.visited && !rooms['2,0']?.doors?.east) continue;
    const cx = pad + (r.gx + 0.5) * cw;
    const cy = pad + (r.gy + 0.5) * ch;
    for (const [dir, [tx, ty]] of Object.entries(r.doors || {})) {
      if (dir === 'south' || dir === 'east') {
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(pad + (tx + 0.5) * cw, pad + (ty + 0.5) * ch); ctx.stroke();
      }
    }
  }

  for (const r of Object.values(rooms)) {
    const discovered = !r.secret || r.visited || !!rooms['2,0']?.doors?.east;
    if (!discovered) continue;
    const rx = pad + r.gx * cw + 3;
    const ry = pad + r.gy * ch + 3;
    const rw = cw - 6;
    const rh = ch - 6;
    const isCur = r.key === currentKey;

    ctx.fillStyle = isCur ? OCHRE
      : r.kind === 'boss' ? RED
        : r.secret ? '#436c96'
          : r.kind === 'hub' ? '#4c8c7f'
            : r.cleared ? '#d8c5a2'
              : r.visited ? '#efe6d0' : '#9c9282';
    ctx.strokeStyle = isCur && Math.sin(t * 8) > 0 ? RED : INK;
    ctx.lineWidth = isCur ? 2.5 : 1.6;
    ctx.beginPath(); ctx.roundRect(rx, ry, rw, rh, 3); ctx.fill(); ctx.stroke();

    ctx.fillStyle = isCur ? INK : (r.kind === 'boss' || r.secret || r.kind === 'hub' ? CREAM : INK);
    ctx.font = `900 8px ${MONO}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(r.kind === 'boss' ? '☠' : r.secret ? 'КС' : r.kind === 'hub' ? '₽' : r.code, rx + rw / 2, ry + rh / 2 + 0.5);
  }
  ctx.restore();
}
