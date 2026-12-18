// UI controller V3: tabbed Broadcast Console, visual Map Dossier (with 3x3+1 Complex blueprint),
// Mutators, Touch/Auto-Aim settings, Shop (Почта Геммы), Lore Reader, Easter Eggs, and Toast stamps.

import {
  CHARACTERS,
  PLAYABLE_HEROES,
  CHAR_MAP,
  ALL_MAPS,
  MUTATORS,
  LORE_ENTRIES,
  EASTER_EGGS,
} from './characters.js';
import { drawPortraitToCanvas, drawComplexBlueprint } from './sprites.js';
import { sfx } from './audio.js';
import { meta } from './meta.js';

const BOARD_KEY = 'bazariya_board_v1';
const HERO_KEY = 'bazariya_hero_v1';
const MAP_KEY = 'bazariya_map_v2';

export function loadBoard() {
  try {
    const arr = JSON.parse(localStorage.getItem(BOARD_KEY) || '[]');
    return Array.isArray(arr) ? arr : [];
  } catch { return []; }
}

export function saveRun(entry) {
  const board = loadBoard();
  board.push({ ...entry, date: new Date().toLocaleDateString('ru-RU') });
  board.sort((a, b) => b.score - a.score);
  const trimmed = board.slice(0, 5);
  try { localStorage.setItem(BOARD_KEY, JSON.stringify(trimmed)); } catch {}
  return trimmed;
}

export class GameUI {
  constructor(game, assets) {
    this.game = game;
    this.assets = assets;
    this.selectedHero = this._loadHero();
    this.selectedMap = this._loadMap();
    this.logoClicks = 0;

    this.el = {
      hud: document.getElementById('hud'),
      title: document.getElementById('screen-title'),
      gameTitle: document.getElementById('game-title'),
      heroGrid: document.getElementById('hero-grid'),
      heroDetail: document.getElementById('hero-detail'),
      mapPicker: document.getElementById('map-picker'),
      mapDossier: document.getElementById('map-dossier'),
      mutatorGrid: document.getElementById('mutator-grid'),
      mutatorMult: document.getElementById('mutator-mult'),
      archiveStats: document.getElementById('archive-stats'),
      readyHero: document.getElementById('ready-hero'),
      readyMap: document.getElementById('ready-map'),
      titleRecord: document.getElementById('title-record'),
      portrait: document.getElementById('hud-portrait'),
      heroName: document.getElementById('hud-hero-name'),
      weaponName: document.getElementById('hud-weapon-name'),
      hatTag: document.getElementById('hud-hat-tag'),
      slotTag: document.getElementById('hud-slot-tag'),
      hp: document.getElementById('hud-hp'),
      dash: document.getElementById('hud-dash'),
      ability: document.getElementById('hud-ability'),
      wave: document.getElementById('hud-wave'),
      setting: document.getElementById('hud-setting'),
      phase: document.getElementById('hud-phase'),
      enemies: document.getElementById('hud-enemies'),
      bossWrap: document.getElementById('hud-boss-wrap'),
      bossName: document.getElementById('hud-boss-name'),
      bossFill: document.getElementById('hud-boss-fill'),
      tramWarn: document.getElementById('hud-tram-warn'),
      btnInteract: document.getElementById('btn-interact'),
      score: document.getElementById('hud-score'),
      rubles: document.getElementById('hud-rubles'),
      combo: document.getElementById('hud-combo'),
      ammo: document.getElementById('hud-ammo'),
      gadget: document.getElementById('hud-gadget'),
      overdrive: document.getElementById('hud-overdrive'),
      chatFeed: document.getElementById('chat-feed'),
      toastStack: document.getElementById('toast-stack'),
      btnMute: document.getElementById('btn-mute'),
      btnPause: document.getElementById('btn-pause'),
      dlgUpgrade: document.getElementById('dlg-upgrade'),
      upgKicker: document.getElementById('upg-kicker'),
      upgGrid: document.getElementById('upgrade-grid'),
      upgNote: document.getElementById('upg-note'),
      dlgShop: document.getElementById('dlg-shop'),
      shopRubles: document.getElementById('shop-rubles'),
      shopMsg: document.getElementById('shop-msg'),
      shopGrid: document.getElementById('shop-grid'),
      dlgLore: document.getElementById('dlg-lore'),
      loreCode: document.getElementById('lore-dlg-code'),
      loreTitle: document.getElementById('lore-dlg-title'),
      loreText: document.getElementById('lore-dlg-text'),
      dlgPause: document.getElementById('dlg-pause'),
      dlgGameover: document.getElementById('dlg-gameover'),
      goStats: document.getElementById('go-stats'),
      goKicker: document.getElementById('go-kicker'),
      dlgWiki: document.getElementById('dlg-wiki'),
      wikiGrid: document.getElementById('wiki-grid'),
      loreGrid: document.getElementById('lore-grid'),
      eggsGrid: document.getElementById('eggs-grid'),
      dlgBoard: document.getElementById('dlg-board'),
      boardContent: document.getElementById('board-content'),
      touch: document.getElementById('touch-controls'),
      tbtnInteract: document.getElementById('tbtn-interact'),
      tbtnGadget: document.getElementById('tbtn-gadget'),
      tbtnSwap: document.getElementById('tbtn-swap'),
    };

    this._lastPortraitHero = null;
    this._bindButtons();
    this._bindMenuTabs();
    this._bindWikiTabs();
    this._renderHeroPicker();
    this._renderMapPicker();
    this._renderMutators();
    this._syncControlSettings();
    this._renderArchiveStats();
    this._updateReadyStrip();
    this._refreshRecord();
    this._syncMuteBtn();
    this._buildWiki();
  }

  _loadHero() {
    try {
      const saved = localStorage.getItem(HERO_KEY);
      if (saved && CHAR_MAP[saved]?.playable) return saved;
    } catch {}
    return 'toster';
  }
  _saveHero(id) { try { localStorage.setItem(HERO_KEY, id); } catch {} }

  _loadMap() {
    try {
      const saved = localStorage.getItem(MAP_KEY);
      if (saved && ALL_MAPS.some((s) => s.id === saved)) return saved;
    } catch {}
    return 'complex';
  }
  _saveMap(id) { try { localStorage.setItem(MAP_KEY, id); } catch {} }

  shouldShowTouch() {
    if (meta.data.touchMode === 'on') return true;
    if (meta.data.touchMode === 'off') return false;
    return !!(window.matchMedia?.('(pointer: coarse)').matches || navigator.maxTouchPoints > 0);
  }

  _syncTouchVisibility() {
    const show = this.game.state === 'playing' && this.shouldShowTouch();
    this.el.touch.hidden = !show;
    this.game.touchUiActive = show;
  }

  _syncControlSettings() {
    document.querySelectorAll('[data-touch]').forEach((btn) => {
      const active = btn.dataset.touch === meta.data.touchMode;
      btn.setAttribute('aria-pressed', String(active));
      btn.classList.toggle('active', active);
    });
    for (const id of ['btn-autoaim-menu', 'btn-autoaim-pause']) {
      const btn = document.getElementById(id);
      if (btn) {
        btn.setAttribute('aria-pressed', String(meta.data.autoAim));
        btn.textContent = meta.data.autoAim ? 'ВКЛ' : 'ВЫКЛ';
        btn.classList.toggle('active', meta.data.autoAim);
      }
    }
    this._syncTouchVisibility();
  }

  _bindButtons() {
    document.getElementById('btn-play').addEventListener('click', () => {
      sfx.unlock(); sfx.uiClick(); this.startRun();
    });
    this.el.gameTitle.addEventListener('click', () => {
      this.logoClicks += 1;
      if (this.logoClicks >= 7) {
        this.logoClicks = 0;
        this.triggerBazaEgg();
      }
    });
    this.el.btnInteract.addEventListener('click', () => { this.el.btnInteract.blur(); this.game.tryInteract(); });

    const openArchive = (tab) => {
      sfx.unlock(); sfx.uiClick();
      this._renderLoreAndEggs();
      this._switchWikiTab(tab);
      this.el.dlgWiki.showModal();
    };
    document.getElementById('btn-wiki').addEventListener('click', () => openArchive('chars'));
    document.getElementById('btn-lore-open').addEventListener('click', () => openArchive('lore'));
    document.getElementById('btn-eggs-open').addEventListener('click', () => openArchive('eggs'));
    document.getElementById('btn-close-wiki').addEventListener('click', () => this.el.dlgWiki.close());

    document.getElementById('btn-leaderboard').addEventListener('click', () => {
      sfx.unlock(); sfx.uiClick(); this._renderBoard(); this.el.dlgBoard.showModal();
    });
    document.getElementById('btn-close-board').addEventListener('click', () => this.el.dlgBoard.close());

    document.getElementById('btn-close-shop').addEventListener('click', () => this.closeShop());
    document.getElementById('btn-close-lore').addEventListener('click', () => this.closeLore());

    document.querySelectorAll('[data-touch]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sfx.unlock(); sfx.uiClick();
        meta.setTouchMode(btn.dataset.touch);
        this._syncControlSettings();
      });
    });
    for (const id of ['btn-autoaim-menu', 'btn-autoaim-pause']) {
      document.getElementById(id)?.addEventListener('click', () => {
        sfx.unlock(); sfx.uiClick();
        meta.setAutoAim(!meta.data.autoAim);
        this._syncControlSettings();
      });
    }

    this.el.btnMute.addEventListener('click', () => {
      sfx.unlock(); sfx.toggleMute(); this._syncMuteBtn(); this.el.btnMute.blur();
    });
    this.el.btnPause.addEventListener('click', () => { this.el.btnPause.blur(); this.togglePause(); });
    document.getElementById('btn-resume').addEventListener('click', () => this.resume());
    document.getElementById('btn-restart-pause').addEventListener('click', () => { this.el.dlgPause.close(); this.startRun(); });
    document.getElementById('btn-menu-pause').addEventListener('click', () => { this.el.dlgPause.close(); this.showMenu(); });
    document.getElementById('btn-retry').addEventListener('click', () => { this.el.dlgGameover.close(); this.startRun(); });
    document.getElementById('btn-menu-go').addEventListener('click', () => { this.el.dlgGameover.close(); this.showMenu(); });

    this.el.dlgPause.addEventListener('cancel', (e) => { e.preventDefault(); this.resume(); });
    this.el.dlgShop.addEventListener('cancel', (e) => { e.preventDefault(); this.closeShop(); });
    this.el.dlgLore.addEventListener('cancel', (e) => { e.preventDefault(); this.closeLore(); });
    this.el.dlgUpgrade.addEventListener('cancel', (e) => e.preventDefault());
    this.el.dlgGameover.addEventListener('cancel', (e) => e.preventDefault());
  }

  _bindMenuTabs() {
    const tabs = [...document.querySelectorAll('[data-tab]')];
    const activate = (id) => {
      for (const t of tabs) {
        const sel = t.dataset.tab === id;
        t.setAttribute('aria-selected', String(sel));
        t.tabIndex = sel ? 0 : -1;
        const panel = document.getElementById(`panel-${t.dataset.tab}`);
        if (panel) panel.hidden = !sel;
      }
      if (id === 'maps') this.refreshMapPreviews();
      if (id === 'archive') this._renderArchiveStats();
    };
    tabs.forEach((t, idx) => {
      t.addEventListener('click', () => { sfx.unlock(); sfx.uiClick(); activate(t.dataset.tab); });
      t.addEventListener('keydown', (e) => {
        let next = -1;
        if (e.code === 'ArrowRight') next = (idx + 1) % tabs.length;
        if (e.code === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
        if (next >= 0) {
          e.preventDefault();
          activate(tabs[next].dataset.tab);
          tabs[next].focus();
        }
      });
    });
  }

  _bindWikiTabs() {
    const tabs = [...document.querySelectorAll('[data-wtab]')];
    tabs.forEach((t, idx) => {
      t.addEventListener('click', () => { sfx.unlock(); sfx.uiClick(); this._switchWikiTab(t.dataset.wtab); });
      t.addEventListener('keydown', (e) => {
        let next = -1;
        if (e.code === 'ArrowRight') next = (idx + 1) % tabs.length;
        if (e.code === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
        if (next >= 0) {
          e.preventDefault();
          this._switchWikiTab(tabs[next].dataset.wtab);
          tabs[next].focus();
        }
      });
    });
  }

  _switchWikiTab(tab) {
    document.querySelectorAll('[data-wtab]').forEach((t) => {
      const sel = t.dataset.wtab === tab;
      t.setAttribute('aria-selected', String(sel));
      t.tabIndex = sel ? 0 : -1;
    });
    this.el.wikiGrid.hidden = tab !== 'chars';
    this.el.loreGrid.hidden = tab !== 'lore';
    this.el.eggsGrid.hidden = tab !== 'eggs';
  }

  triggerBazaEgg() {
    const isNew = meta.unlockEasterEgg('konami_baza');
    meta.unlockLore('tostergpt_file');
    sfx.loreUnlock();
    this.showToast('ПАСХАЛКА ★', isNew ? 'Секретный промпт BAZA активирован! Золотая аура открыта!' : 'BAZA уже активирован — аура на месте!');
    this._renderArchiveStats();
  }

  showToast(kicker, text) {
    const div = document.createElement('div');
    div.className = 'toast-card';
    const b = document.createElement('b');
    b.textContent = kicker;
    const span = document.createElement('span');
    span.textContent = text;
    div.append(b, span);
    this.el.toastStack.appendChild(div);
    setTimeout(() => div.classList.add('fade-out'), 3600);
    setTimeout(() => div.remove(), 4200);
  }

  _syncMuteBtn() {
    this.el.btnMute.textContent = sfx.muted ? '🔇' : '🔊';
    this.el.btnMute.setAttribute('aria-pressed', String(sfx.muted));
    this.el.btnMute.setAttribute('aria-label', sfx.muted ? 'Включить звук' : 'Выключить звук');
  }

  _refreshRecord() {
    const best = loadBoard()[0]?.score || 0;
    this.el.titleRecord.textContent = `РЕКОРД: ${best.toLocaleString('ru-RU')}`;
  }

  _updateReadyStrip() {
    const h = CHAR_MAP[this.selectedHero];
    const m = ALL_MAPS.find((s) => s.id === this.selectedMap) || ALL_MAPS[0];
    this.el.readyHero.textContent = h.name.toUpperCase();
    this.el.readyMap.textContent = `[${m.code}] ${m.name}`;
  }

  _renderMapPicker() {
    this.el.mapPicker.innerHTML = '';
    for (const s of ALL_MAPS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'map-preview-card' + (s.complex ? ' featured' : '') + (s.deleted ? ' deleted' : '');
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(s.id === this.selectedMap));
      btn.tabIndex = s.id === this.selectedMap ? 0 : -1;
      btn.dataset.map = s.id;

      const thumb = document.createElement('div');
      thumb.className = 'map-thumb';
      if (s.complex) {
        const cv = document.createElement('canvas');
        cv.width = 360; cv.height = 202;
        cv.className = 'complex-thumb-cv';
        thumb.appendChild(cv);
        drawComplexBlueprint(cv, this.assets);
      } else {
        const img = document.createElement('img');
        img.src = s.previewSrc;
        img.alt = s.name;
        img.loading = 'lazy';
        thumb.appendChild(img);
      }

      const tag = document.createElement('span');
      tag.className = 'map-card-badge';
      tag.textContent = s.bonus;
      thumb.appendChild(tag);

      const metaDiv = document.createElement('div');
      metaDiv.className = 'map-card-meta';
      const title = document.createElement('strong');
      title.textContent = `[${s.code}] ${s.name}`;
      const diff = document.createElement('span');
      diff.className = 'map-card-diff';
      diff.textContent = s.difficulty;
      metaDiv.append(title, diff);

      btn.append(thumb, metaDiv);
      btn.addEventListener('click', () => {
        sfx.unlock(); sfx.uiClick();
        this.selectedMap = s.id;
        this._saveMap(s.id);
        this.el.mapPicker.querySelectorAll('.map-preview-card').forEach((el) => {
          const sel = el.dataset.map === s.id;
          el.setAttribute('aria-checked', String(sel));
          el.tabIndex = sel ? 0 : -1;
        });
        this._renderMapDossier();
        this._updateReadyStrip();
      });
      btn.addEventListener('keydown', (e) => {
        const idx = ALL_MAPS.findIndex((m) => m.id === s.id);
        let next = -1;
        if (e.code === 'ArrowRight' || e.code === 'ArrowDown') next = (idx + 1) % ALL_MAPS.length;
        if (e.code === 'ArrowLeft' || e.code === 'ArrowUp') next = (idx - 1 + ALL_MAPS.length) % ALL_MAPS.length;
        if (next >= 0) {
          e.preventDefault();
          const nm = ALL_MAPS[next];
          const targetBtn = this.el.mapPicker.querySelector(`[data-map="${nm.id}"]`);
          targetBtn?.click();
          targetBtn?.focus();
        }
      });
      this.el.mapPicker.appendChild(btn);
    }
    this._renderMapDossier();
  }

  _renderMapDossier() {
    const m = ALL_MAPS.find((s) => s.id === this.selectedMap) || ALL_MAPS[0];
    this.el.mapDossier.innerHTML = '';

    const art = document.createElement('div');
    art.className = 'dossier-art';
    if (m.complex) {
      const cv = document.createElement('canvas');
      cv.width = 640; cv.height = 360;
      cv.className = 'complex-dossier-cv';
      art.appendChild(cv);
      drawComplexBlueprint(cv, this.assets);
    } else {
      const img = document.createElement('img');
      img.src = m.previewSrc;
      img.alt = m.name;
      art.appendChild(img);
    }

    const head = document.createElement('div');
    head.className = 'dossier-head';
    const title = document.createElement('h3');
    title.textContent = `[${m.code}] ${m.name}`;
    const diff = document.createElement('span');
    diff.className = 'diff-pill' + (m.deleted ? ' secret' : m.complex ? ' complex' : '');
    diff.textContent = m.difficulty;
    head.append(title, diff);

    const lore = document.createElement('p');
    lore.className = 'dossier-lore';
    lore.textContent = m.lore;

    const haz = document.createElement('div');
    haz.className = 'dossier-hazard';
    haz.textContent = `⚠ ${m.hazard}`;

    const propsWrap = document.createElement('div');
    propsWrap.className = 'dossier-props';
    for (const p of (m.propsInfo || [])) {
      const chip = document.createElement('span');
      chip.className = 'prop-chip';
      chip.textContent = p;
      propsWrap.appendChild(chip);
    }

    this.el.mapDossier.append(art, head, lore, haz, propsWrap);
  }

  refreshMapPreviews() {
    this.el.mapPicker.querySelectorAll('.complex-thumb-cv').forEach((cv) => drawComplexBlueprint(cv, this.assets));
    this.el.mapDossier.querySelectorAll('.complex-dossier-cv').forEach((cv) => drawComplexBlueprint(cv, this.assets));
  }

  _renderMutators() {
    this.el.mutatorGrid.innerHTML = '';
    let mult = 1;
    for (const m of MUTATORS) {
      const on = meta.hasMutator(m.id);
      if (on) mult += m.scoreBonus;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mutator-card' + (on ? ' active' : '');
      btn.setAttribute('aria-pressed', String(on));
      const nm = document.createElement('strong');
      nm.textContent = `${m.name} (+${Math.round(m.scoreBonus * 100)}%)`;
      const ds = document.createElement('span');
      ds.textContent = m.desc;
      btn.append(nm, ds);
      btn.addEventListener('click', () => {
        sfx.unlock(); sfx.uiClick();
        meta.toggleMutator(m.id);
        this._renderMutators();
      });
      this.el.mutatorGrid.appendChild(btn);
    }
    this.el.mutatorMult.textContent = `x${mult.toFixed(2)} ОЧКИ`;
  }

  _renderArchiveStats() {
    const d = meta.data;
    this.el.archiveStats.innerHTML = '';
    for (const [lbl, val] of [
      ['ЭФИРОВ', d.totalRuns],
      ['ФРАГОВ', d.totalKills],
      ['КОМНАТ (МАКС)', d.roomsClearedBest],
      ['ЛОР', `${d.unlockedLore.length}/${LORE_ENTRIES.length}`],
      ['ПАСХАЛКИ', `${d.easterEggs.length}/${EASTER_EGGS.length}`],
    ]) {
      const box = document.createElement('div'); box.className = 'stat-box';
      const s = document.createElement('span'); s.textContent = lbl;
      const strong = document.createElement('strong'); strong.textContent = String(val);
      box.append(s, strong);
      this.el.archiveStats.appendChild(box);
    }
  }

  _renderHeroPicker() {
    this.el.heroGrid.innerHTML = '';
    for (const h of PLAYABLE_HEROES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hero-card';
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(h.id === this.selectedHero));
      btn.tabIndex = h.id === this.selectedHero ? 0 : -1;
      btn.dataset.hero = h.id;

      const cv = document.createElement('canvas'); cv.width = 48; cv.height = 48;
      const name = document.createElement('span'); name.className = 'hc-name'; name.textContent = h.name;
      const role = document.createElement('span'); role.className = 'hc-role'; role.textContent = h.role;
      btn.append(cv, name, role);

      btn.addEventListener('click', () => { sfx.unlock(); sfx.uiClick(); this.selectHero(h.id); });
      btn.addEventListener('keydown', (e) => {
        const idx = PLAYABLE_HEROES.findIndex((p) => p.id === h.id);
        let next = -1;
        if (e.code === 'ArrowRight' || e.code === 'ArrowDown') next = (idx + 1) % PLAYABLE_HEROES.length;
        if (e.code === 'ArrowLeft' || e.code === 'ArrowUp') next = (idx - 1 + PLAYABLE_HEROES.length) % PLAYABLE_HEROES.length;
        if (next >= 0) {
          e.preventDefault();
          const nh = PLAYABLE_HEROES[next];
          this.selectHero(nh.id);
          this.el.heroGrid.querySelector(`[data-hero="${nh.id}"]`)?.focus();
        }
      });
      this.el.heroGrid.appendChild(btn);
      drawPortraitToCanvas(cv, h, this.assets);
    }
    this._renderHeroDetail();
  }

  refreshPortraits() {
    this.el.heroGrid.querySelectorAll('.hero-card').forEach((card) => {
      drawPortraitToCanvas(card.querySelector('canvas'), card.dataset.hero, this.assets);
    });
    this.el.wikiGrid.querySelectorAll('.wiki-card').forEach((card) => {
      drawPortraitToCanvas(card.querySelector('canvas'), card.dataset.id, this.assets);
    });
    if (this._lastPortraitHero) drawPortraitToCanvas(this.el.portrait, this._lastPortraitHero, this.assets);
  }

  selectHero(id) {
    if (!CHAR_MAP[id]?.playable) return;
    this.selectedHero = id;
    this._saveHero(id);
    this.el.heroGrid.querySelectorAll('.hero-card').forEach((el) => {
      const sel = el.dataset.hero === id;
      el.setAttribute('aria-checked', String(sel));
      el.tabIndex = sel ? 0 : -1;
    });
    this._renderHeroDetail();
    this._updateReadyStrip();
  }

  _renderHeroDetail() {
    const h = CHAR_MAP[this.selectedHero];
    const st = h.stats;
    this.el.heroDetail.innerHTML = '';
    const left = document.createElement('div'); left.className = 'hd-left';
    const title = document.createElement('div'); title.className = 'hd-title';
    title.textContent = `${h.name} · ${h.weaponName} / ${h.abilityName}`;
    const desc = document.createElement('div'); desc.className = 'hd-desc'; desc.textContent = h.desc;
    const quote = document.createElement('div'); quote.className = 'hd-quote'; quote.textContent = `«${h.quote}»`;
    left.append(title, desc, quote);
    const stats = document.createElement('div'); stats.className = 'hd-stats';
    const dps = Math.round((st.damage * st.pellets) / st.fireRate);
    for (const [label, val] of [['HP', st.hp], ['УРОН/С', dps], ['СКР', st.speed], ['МАГ', st.mag]]) {
      const chip = document.createElement('div'); chip.className = 'stat-chip';
      const b = document.createElement('b'); b.textContent = String(val);
      chip.append(b, document.createTextNode(label)); stats.appendChild(chip);
    }
    this.el.heroDetail.append(left, stats);
  }

  _buildWiki() {
    this.el.wikiGrid.innerHTML = '';
    for (const ch of CHARACTERS) {
      const card = document.createElement('div');
      card.className = 'wiki-card'; card.dataset.id = ch.id;
      const cv = document.createElement('canvas'); cv.width = 52; cv.height = 52;
      const metaDiv = document.createElement('div'); metaDiv.className = 'wiki-meta';
      const nm = document.createElement('div'); nm.className = 'wiki-name'; nm.textContent = ch.name;
      const mod = document.createElement('div'); mod.className = 'wiki-model'; mod.textContent = `${ch.eng} · ${ch.role}`;
      const d = document.createElement('div'); d.className = 'wiki-desc';
      d.textContent = ch.desc || (ch.boss ? 'Теневой босс Базарии.' : `Участник эфира (${ch.model}).`);
      const q = document.createElement('div'); q.className = 'wiki-quote'; q.textContent = `«${ch.quote}»`;
      metaDiv.append(nm, mod, d, q); card.append(cv, metaDiv);
      this.el.wikiGrid.appendChild(card);
      drawPortraitToCanvas(cv, ch, this.assets);
    }
    this._renderLoreAndEggs();
  }

  _renderLoreAndEggs() {
    this.el.loreGrid.innerHTML = '';
    for (const entry of LORE_ENTRIES) {
      const unlocked = meta.hasLore(entry.id);
      const card = document.createElement('div');
      card.className = 'lore-card' + (unlocked ? ' unlocked' : ' locked');
      const code = document.createElement('span'); code.className = 'upg-tag'; code.textContent = entry.code;
      const title = document.createElement('strong'); title.textContent = unlocked ? entry.title : 'ЗАСЕКРЕЧЕНО';
      const text = document.createElement('p');
      text.textContent = unlocked ? entry.text : 'Найди лоровый терминал в Комплексе Базарии или выполни связанное событие.';
      card.append(code, title, text);
      this.el.loreGrid.appendChild(card);
    }

    this.el.eggsGrid.innerHTML = '';
    for (const egg of EASTER_EGGS) {
      const found = meta.hasEasterEgg(egg.id);
      const card = document.createElement('div');
      card.className = 'lore-card' + (found ? ' unlocked egg-found' : ' locked');
      const code = document.createElement('span'); code.className = 'upg-tag'; code.textContent = found ? 'НАЙДЕНО ★' : 'НЕ НАЙДЕНО';
      const title = document.createElement('strong'); title.textContent = egg.name;
      const text = document.createElement('p'); text.textContent = egg.hint;
      card.append(code, title, text);
      this.el.eggsGrid.appendChild(card);
    }
  }

  _renderBoard() {
    const board = loadBoard();
    if (board.length === 0) {
      this.el.boardContent.innerHTML = '<p style="text-align:center;font-weight:700;">Пока нет завершённых эфиров. Стань первым!</p>';
      return;
    }
    const table = document.createElement('table'); table.className = 'board-table';
    table.innerHTML = '<thead><tr><th>#</th><th>БОЕЦ</th><th>ПРОГРЕСС</th><th>СЧЁТ</th><th>ДАТА</th></tr></thead>';
    const tbody = document.createElement('tbody');
    board.forEach((r, idx) => {
      const tr = document.createElement('tr');
      for (const val of [idx + 1, r.heroName, r.wave, r.score, r.date || '']) {
        const td = document.createElement('td'); td.textContent = String(val); tr.appendChild(td);
      }
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    this.el.boardContent.innerHTML = ''; this.el.boardContent.appendChild(table);
  }

  startRun() {
    this.el.title.hidden = true;
    this.el.hud.hidden = false;
    this.el.chatFeed.innerHTML = '';
    this.game.startGame(this.selectedHero, this.selectedMap);
    this._syncTouchVisibility();
  }

  showMenu() {
    this.game.setState('menu');
    this.el.hud.hidden = true;
    this.el.touch.hidden = true;
    this.el.title.hidden = false;
    this._refreshRecord();
    this._renderArchiveStats();
    this.refreshMapPreviews();
  }

  togglePause() {
    if (this.game.state === 'playing') {
      this.game.setState('paused');
      this._syncControlSettings();
      this.el.dlgPause.showModal();
    } else if (this.game.state === 'paused') this.resume();
  }

  resume() {
    this.el.dlgPause.close();
    this.game.setState('playing');
    this._syncTouchVisibility();
    this.game.ensureLoop();
  }

  openShop(payload) {
    this._renderShop(payload);
    this.el.dlgShop.showModal();
  }

  closeShop() {
    this.el.dlgShop.close();
    this.game.setState('playing');
    this._syncTouchVisibility();
    this.game.ensureLoop();
  }

  _renderShop(payload) {
    this.el.shopRubles.textContent = `${payload.rubles} ₽`;
    this.el.shopGrid.innerHTML = '';
    for (const item of payload.catalog) {
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'upg-card';
      const tag = document.createElement('span'); tag.className = 'upg-tag'; tag.textContent = item.tag;
      const nm = document.createElement('span'); nm.className = 'upg-name'; nm.textContent = item.name;
      const ds = document.createElement('span'); ds.className = 'upg-desc'; ds.textContent = item.desc;
      const price = document.createElement('span'); price.className = 'upg-key'; price.textContent = `${item.price} ₽ · КУПИТЬ`;
      btn.append(tag, nm, ds, price);
      btn.addEventListener('click', () => {
        const res = this.game.buyShopItem(item.id);
        this.el.shopMsg.textContent = res.msg || '';
        if (res.openUpgrade) {
          this.el.dlgShop.close();
          this.showUpgradeDraft(this.game.season, this.game.pickUpgrades(), 'ДОНАТ-АПГРЕЙД ГЕММЫ');
          return;
        }
        if (res.rubles != null) this.el.shopRubles.textContent = `${res.rubles} ₽`;
      });
      this.el.shopGrid.appendChild(btn);
    }
    if (payload.hatOffer) {
      const h = payload.hatOffer;
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'upg-card';
      const tag = document.createElement('span'); tag.className = 'upg-tag'; tag.textContent = 'ШЛЯПА';
      const nm = document.createElement('span'); nm.className = 'upg-name'; nm.textContent = h.name;
      const ds = document.createElement('span'); ds.className = 'upg-desc'; ds.textContent = h.perk;
      const price = document.createElement('span'); price.className = 'upg-key';
      const equipped = this.game.hatId === h.id;
      price.textContent = equipped ? 'НАДЕТО' : '45 ₽ · КУПИТЬ';
      if (equipped) btn.disabled = true;
      btn.append(tag, nm, ds, price);
      btn.addEventListener('click', () => {
        const res = this.game.buyShopItem('hat', h.id);
        this.el.shopMsg.textContent = res.msg || '';
        if (res.ok) {
          btn.disabled = true;
          price.textContent = 'НАДЕТО';
        }
        if (res.rubles != null) this.el.shopRubles.textContent = `${res.rubles} ₽`;
      });
      this.el.shopGrid.appendChild(btn);
    }
  }

  openLore(entry) {
    this.el.loreCode.textContent = entry.code;
    this.el.loreTitle.textContent = entry.title;
    this.el.loreText.textContent = entry.text;
    this.el.dlgLore.showModal();
  }

  closeLore() {
    this.el.dlgLore.close();
    this.game.setState('playing');
    this._syncTouchVisibility();
    this.game.ensureLoop();
  }

  updateHud(d) {
    if (this._lastPortraitHero !== d.hero.id) {
      this._lastPortraitHero = d.hero.id;
      drawPortraitToCanvas(this.el.portrait, d.hero, this.assets);
    }
    this.el.heroName.textContent = d.hero.name.toUpperCase();
    this.el.weaponName.textContent = d.weaponName || d.hero.weaponName;
    this.el.hatTag.hidden = !d.hatName;
    if (d.hatName) this.el.hatTag.textContent = `🎩 ${d.hatName}`;
    this.el.slotTag.hidden = !d.hasSecondary;
    if (d.hasSecondary) this.el.slotTag.textContent = d.activeSlot === 1 ? `[2] ${d.secondaryShort}` : `[1] ОСН · [2] ${d.secondaryShort}`;

    if (this.el.hp.children.length !== d.maxHp) {
      this.el.hp.innerHTML = '';
      for (let i = 0; i < d.maxHp; i++) {
        const pip = document.createElement('span'); pip.className = 'hp-pip'; this.el.hp.appendChild(pip);
      }
    }
    [...this.el.hp.children].forEach((pip, i) => pip.classList.toggle('full', i < d.hp));
    this.el.hp.setAttribute('role', 'img');
    this.el.hp.setAttribute('aria-label', `Здоровье: ${d.hp} из ${d.maxHp}`);

    if (this.el.dash.children.length !== d.maxDash) {
      this.el.dash.innerHTML = '';
      for (let i = 0; i < d.maxDash; i++) {
        const pip = document.createElement('span'); pip.className = 'dash-pip'; this.el.dash.appendChild(pip);
      }
    }
    [...this.el.dash.children].forEach((pip, i) => pip.classList.toggle('ready', i < d.dashCharges));

    this.el.ability.style.transform = `scaleX(${d.abilityRatio})`;
    this.el.wave.textContent = String(d.wave);
    this.el.setting.textContent = d.settingName;
    this.el.phase.hidden = !d.nightActive;
    this.el.enemies.textContent = String(d.enemiesLeft);
    this.el.score.textContent = d.score.toLocaleString('ru-RU');
    this.el.rubles.textContent = `${d.rubles || 0} ₽`;
    this.el.ammo.textContent = d.reloading ? 'ЗАРЯД...' : `${d.ammo}/${d.mag}`;
    this.el.gadget.textContent = `F: ${d.gadgetShort} ${d.gadgetCharges}/${d.gadgetMax}`;
    this.el.overdrive.style.transform = `scaleX(${d.overdriveRatio || 0})`;

    if (d.combo >= 3) { this.el.combo.hidden = false; this.el.combo.textContent = `x${d.combo}`; }
    else this.el.combo.hidden = true;

    if (d.boss) {
      this.el.bossWrap.hidden = false;
      this.el.bossName.textContent = d.boss.name.toUpperCase();
      this.el.bossFill.style.transform = `scaleX(${d.boss.ratio})`;
    } else this.el.bossWrap.hidden = true;

    this.el.tramWarn.hidden = !d.tramWarn;
    this.el.btnInteract.hidden = !d.interactPrompt;
    if (d.interactPrompt) this.el.btnInteract.textContent = d.interactPrompt;

    // Update mobile touch button states
    this.el.tbtnInteract.classList.toggle('glow', !!d.interactPrompt);
    this.el.tbtnGadget.textContent = `F:${d.gadgetCharges}`;
    this.el.tbtnSwap.hidden = !d.hasSecondary;
  }

  pushChat(tag, text) {
    const line = document.createElement('div'); line.className = 'chat-line';
    if (tag) {
      const b = document.createElement('b'); b.textContent = `${tag}: `; line.append(b, document.createTextNode(text));
    } else line.textContent = text;
    this.el.chatFeed.appendChild(line);
    while (this.el.chatFeed.children.length > 3) this.el.chatFeed.firstChild.remove();
  }

  showUpgradeDraft(wave, options, customTitle = null) {
    this.el.upgKicker.textContent = customTitle || 'ГОЛОСОВАНИЕ ЧАТА БАЗАРИИ';
    this.el.upgNote.textContent = customTitle ? 'Выбери 1 усиление эфира!' : `Волна ${wave} пройдена! Выбери 1 бонус перед волной ${wave + 1}.`;
    this.el.upgGrid.innerHTML = '';
    options.forEach((upg, idx) => {
      const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'upg-card';
      const tag = document.createElement('span'); tag.className = 'upg-tag'; tag.textContent = upg.tag;
      const nm = document.createElement('span'); nm.className = 'upg-name'; nm.textContent = upg.name;
      const ds = document.createElement('span'); ds.className = 'upg-desc'; ds.textContent = upg.desc;
      const key = document.createElement('span'); key.className = 'upg-key'; key.textContent = `[${idx + 1}] ВЫБРАТЬ`;
      btn.append(tag, nm, ds, key);
      btn.addEventListener('click', () => { this.el.dlgUpgrade.close(); this.game.applyUpgrade(upg); });
      this.el.upgGrid.appendChild(btn);
    });
    this._activeUpgrades = options;
    this.el.dlgUpgrade.showModal();
  }

  pickUpgradeByIndex(idx) {
    if (this.game.state !== 'upgrade' || !this._activeUpgrades?.[idx]) return;
    this.el.dlgUpgrade.close();
    this.game.applyUpgrade(this._activeUpgrades[idx]);
  }

  showGameOver(summary) {
    const prevBest = loadBoard()[0]?.score || 0;
    saveRun(summary);
    const isRecord = summary.score > prevBest && summary.score > 0;
    this.el.goKicker.textContent = isRecord ? '★ НОВЫЙ РЕКОРД БАЗАРИИ ★' : 'ЭФИР ОБОРВАЛСЯ';
    this.el.goStats.innerHTML = '';
    for (const [lbl, val] of [
      ['БОЕЦ', summary.heroName],
      ['СЧЁТ', summary.score.toLocaleString('ru-RU')],
      ['ПРОГРЕСС', summary.wave],
      ['УБИТО', summary.kills],
      ['ДОНАТЫ', `${summary.rubles || 0} ₽`],
      ['КОМБО', `x${summary.maxCombo}`],
    ]) {
      const box = document.createElement('div'); box.className = 'stat-box';
      const s = document.createElement('span'); s.textContent = lbl;
      const strong = document.createElement('strong'); strong.textContent = String(val);
      box.append(s, strong); this.el.goStats.appendChild(box);
    }
    this.el.dlgGameover.showModal();
  }
}
