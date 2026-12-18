// Persistent meta-progression, lore archive, easter eggs, and mobile/control settings.

const META_KEY = 'bazariya_meta_v3';

const DEFAULT_META = {
  unlockedLore: ['bazariya_core', 'shadows_origin', 'hat_ai'],
  easterEggs: [],
  touchMode: 'auto', // 'auto' | 'on' | 'off'
  autoAim: true,
  mutators: [],
  totalRuns: 0,
  totalKills: 0,
  roomsClearedBest: 0,
  seasonsBest: 0,
  goldenAura: false,
};

function loadRaw() {
  try {
    const parsed = JSON.parse(localStorage.getItem(META_KEY) || '{}');
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_META };
    return {
      ...DEFAULT_META,
      ...parsed,
      unlockedLore: Array.isArray(parsed.unlockedLore)
        ? [...new Set([...DEFAULT_META.unlockedLore, ...parsed.unlockedLore])]
        : [...DEFAULT_META.unlockedLore],
      easterEggs: Array.isArray(parsed.easterEggs) ? [...new Set(parsed.easterEggs)] : [],
      mutators: Array.isArray(parsed.mutators) ? [...new Set(parsed.mutators)] : [],
    };
  } catch {
    return {
      ...DEFAULT_META,
      unlockedLore: [...DEFAULT_META.unlockedLore],
      easterEggs: [],
      mutators: [],
    };
  }
}

class MetaStore {
  constructor() {
    this.data = loadRaw();
  }

  save() {
    try {
      localStorage.setItem(META_KEY, JSON.stringify(this.data));
    } catch {}
  }

  unlockLore(id) {
    if (!id || this.data.unlockedLore.includes(id)) return false;
    this.data.unlockedLore.push(id);
    this.save();
    return true;
  }

  hasLore(id) {
    return this.data.unlockedLore.includes(id);
  }

  unlockEasterEgg(id) {
    if (!id || this.data.easterEggs.includes(id)) return false;
    this.data.easterEggs.push(id);
    this.save();
    return true;
  }

  hasEasterEgg(id) {
    return this.data.easterEggs.includes(id);
  }

  setTouchMode(mode) {
    if (!['auto', 'on', 'off'].includes(mode)) return;
    this.data.touchMode = mode;
    this.save();
  }

  setAutoAim(val) {
    this.data.autoAim = !!val;
    this.save();
  }

  toggleMutator(id) {
    const idx = this.data.mutators.indexOf(id);
    if (idx >= 0) this.data.mutators.splice(idx, 1);
    else this.data.mutators.push(id);
    this.save();
    return this.data.mutators.includes(id);
  }

  hasMutator(id) {
    return this.data.mutators.includes(id);
  }

  recordRun({ kills = 0, roomsCleared = 0, season = 1 }) {
    this.data.totalRuns += 1;
    this.data.totalKills += kills;
    if (roomsCleared > this.data.roomsClearedBest) this.data.roomsClearedBest = roomsCleared;
    if (season > this.data.seasonsBest) this.data.seasonsBest = season;
    this.save();
  }
}

export const meta = new MetaStore();
