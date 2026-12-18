// UI controller V2: hero select, 6-map picker, HUD (phase + overdrive), dialogs, 33-char wiki.

import { CHARACTERS, PLAYABLE_HEROES, CHAR_MAP, SETTINGS } from './characters.js';
import { drawPortraitToCanvas } from './sprites.js';
import { sfx } from './audio.js';

const BOARD_KEY = 'bazariya_board_v1';
const HERO_KEY = 'bazariya_hero_v1';
const MAP_KEY = 'bazariya_map_v1';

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

    this.el = {
      hud: document.getElementById('hud'),
      title: document.getElementById('screen-title'),
      heroGrid: document.getElementById('hero-grid'),
      heroDetail: document.getElementById('hero-detail'),
      mapPicker: document.getElementById('map-picker'),
      titleRecord: document.getElementById('title-record'),
      portrait: document.getElementById('hud-portrait'),
      heroName: document.getElementById('hud-hero-name'),
      weaponName: document.getElementById('hud-weapon-name'),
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
      score: document.getElementById('hud-score'),
      combo: document.getElementById('hud-combo'),
      ammo: document.getElementById('hud-ammo'),
      overdrive: document.getElementById('hud-overdrive'),
      chatFeed: document.getElementById('chat-feed'),
      btnMute: document.getElementById('btn-mute'),
      btnPause: document.getElementById('btn-pause'),
      dlgUpgrade: document.getElementById('dlg-upgrade'),
      upgGrid: document.getElementById('upgrade-grid'),
      upgNote: document.getElementById('upg-note'),
      dlgPause: document.getElementById('dlg-pause'),
      dlgGameover: document.getElementById('dlg-gameover'),
      goStats: document.getElementById('go-stats'),
      goKicker: document.getElementById('go-kicker'),
      dlgWiki: document.getElementById('dlg-wiki'),
      wikiGrid: document.getElementById('wiki-grid'),
      dlgBoard: document.getElementById('dlg-board'),
      boardContent: document.getElementById('board-content'),
      touch: document.getElementById('touch-controls'),
    };

    this._lastPortraitHero = null;
    this._bindButtons();
    this._renderHeroPicker();
    this._renderMapPicker();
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
      if (saved && SETTINGS.some((s) => s.id === saved)) return saved;
    } catch {}
    return 'basement';
  }

  _saveMap(id) { try { localStorage.setItem(MAP_KEY, id); } catch {} }

  _bindButtons() {
    document.getElementById('btn-play').addEventListener('click', () => {
      sfx.unlock(); sfx.uiClick(); this.startRun();
    });
    document.getElementById('btn-wiki').addEventListener('click', () => {
      sfx.unlock(); sfx.uiClick(); this.el.dlgWiki.showModal();
    });
    document.getElementById('btn-close-wiki').addEventListener('click', () => this.el.dlgWiki.close());
    document.getElementById('btn-leaderboard').addEventListener('click', () => {
      sfx.unlock(); sfx.uiClick(); this._renderBoard(); this.el.dlgBoard.showModal();
    });
    document.getElementById('btn-close-board').addEventListener('click', () => this.el.dlgBoard.close());

    this.el.btnMute.addEventListener('click', () => {
      sfx.unlock(); sfx.toggleMute(); this._syncMuteBtn(); this.el.btnMute.blur();
    });
    this.el.btnPause.addEventListener('click', () => {
      this.el.btnPause.blur(); this.togglePause();
    });
    document.getElementById('btn-resume').addEventListener('click', () => this.resume());
    document.getElementById('btn-restart-pause').addEventListener('click', () => {
      this.el.dlgPause.close(); this.startRun();
    });
    document.getElementById('btn-menu-pause').addEventListener('click', () => {
      this.el.dlgPause.close(); this.showMenu();
    });
    document.getElementById('btn-retry').addEventListener('click', () => {
      this.el.dlgGameover.close(); this.startRun();
    });
    document.getElementById('btn-menu-go').addEventListener('click', () => {
      this.el.dlgGameover.close(); this.showMenu();
    });

    this.el.dlgPause.addEventListener('cancel', (e) => { e.preventDefault(); this.resume(); });
    this.el.dlgUpgrade.addEventListener('cancel', (e) => e.preventDefault());
    this.el.dlgGameover.addEventListener('cancel', (e) => e.preventDefault());
  }

  _syncMuteBtn() {
    this.el.btnMute.textContent = sfx.muted ? '🔇' : '🔊';
    this.el.btnMute.setAttribute('aria-pressed', String(sfx.muted));
    this.el.btnMute.setAttribute('aria-label', sfx.muted ? 'Включить звук' : 'Выключить звук');
  }

  _refreshRecord() {
    const best = loadBoard()[0]?.score || 0;
    this.el.titleRecord.textContent = `РЕКОРД: ${best}`;
  }

  _renderMapPicker() {
    if (!this.el.mapPicker) return;
    this.el.mapPicker.innerHTML = '';
    for (const s of SETTINGS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'map-chip' + (s.deleted ? ' deleted' : '');
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(s.id === this.selectedMap));
      btn.dataset.map = s.id;
      btn.textContent = `[${s.code}] ${s.name}${s.deleted ? ' ★' : ''}`;
      btn.title = s.deleted ? 'Секретная карта из раздела «Удалённый Контент»' : `Локация: ${s.bonus}`;
      btn.addEventListener('click', () => {
        sfx.unlock(); sfx.uiClick();
        this.selectedMap = s.id;
        this._saveMap(s.id);
        this.el.mapPicker.querySelectorAll('.map-chip').forEach((el) => {
          el.setAttribute('aria-checked', String(el.dataset.map === s.id));
        });
      });
      this.el.mapPicker.appendChild(btn);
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

      const cv = document.createElement('canvas');
      cv.width = 48; cv.height = 48;
      const name = document.createElement('span');
      name.className = 'hc-name'; name.textContent = h.name;
      const role = document.createElement('span');
      role.className = 'hc-role'; role.textContent = h.role;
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
      const meta = document.createElement('div'); meta.className = 'wiki-meta';
      const nm = document.createElement('div'); nm.className = 'wiki-name'; nm.textContent = ch.name;
      const mod = document.createElement('div'); mod.className = 'wiki-model'; mod.textContent = `${ch.eng} · ${ch.role}`;
      const d = document.createElement('div'); d.className = 'wiki-desc';
      d.textContent = ch.desc || (ch.boss ? 'Теневой босс Базарии.' : `Участник эфира (${ch.model}).`);
      const q = document.createElement('div'); q.className = 'wiki-quote'; q.textContent = `«${ch.quote}»`;
      meta.append(nm, mod, d, q); card.append(cv, meta);
      this.el.wikiGrid.appendChild(card);
      drawPortraitToCanvas(cv, ch, this.assets);
    }
  }

  _renderBoard() {
    const board = loadBoard();
    if (board.length === 0) {
      this.el.boardContent.innerHTML = '<p style="text-align:center;font-weight:700;">Пока нет завершённых эфиров. Стань первым!</p>';
      return;
    }
    const table = document.createElement('table'); table.className = 'board-table';
    table.innerHTML = '<thead><tr><th>#</th><th>БОЕЦ</th><th>ВОЛНА</th><th>СЧЁТ</th><th>ДАТА</th></tr></thead>';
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
    if (window.matchMedia('(pointer: coarse)').matches) this.el.touch.hidden = false;
    this.game.startGame(this.selectedHero, this.selectedMap);
  }

  showMenu() {
    this.game.setState('menu');
    this.el.hud.hidden = true;
    this.el.touch.hidden = true;
    this.el.title.hidden = false;
    this._refreshRecord();
  }

  togglePause() {
    if (this.game.state === 'playing') { this.game.setState('paused'); this.el.dlgPause.showModal(); }
    else if (this.game.state === 'paused') this.resume();
  }

  resume() {
    this.el.dlgPause.close();
    this.game.setState('playing');
    this.game.ensureLoop();
  }

  updateHud(d) {
    if (this._lastPortraitHero !== d.hero.id) {
      this._lastPortraitHero = d.hero.id;
      drawPortraitToCanvas(this.el.portrait, d.hero, this.assets);
    }
    this.el.heroName.textContent = d.hero.name.toUpperCase();
    this.el.weaponName.textContent = d.hero.weaponName;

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
    this.el.wave.textContent = `ВОЛНА ${d.wave}`;
    this.el.setting.textContent = d.settingName;
    this.el.phase.hidden = !d.nightActive;
    this.el.enemies.textContent = String(d.enemiesLeft);
    this.el.score.textContent = d.score.toLocaleString('ru-RU');
    this.el.ammo.textContent = d.reloading ? 'ЗАРЯД...' : `${d.ammo}/${d.mag}`;
    if (this.el.overdrive) this.el.overdrive.style.transform = `scaleX(${d.overdriveRatio || 0})`;

    if (d.combo >= 3) { this.el.combo.hidden = false; this.el.combo.textContent = `x${d.combo}`; }
    else this.el.combo.hidden = true;

    if (d.boss) {
      this.el.bossWrap.hidden = false;
      this.el.bossName.textContent = d.boss.name.toUpperCase();
      this.el.bossFill.style.transform = `scaleX(${d.boss.ratio})`;
    } else this.el.bossWrap.hidden = true;

    this.el.tramWarn.hidden = !d.tramWarn;
  }

  pushChat(tag, text) {
    const line = document.createElement('div'); line.className = 'chat-line';
    if (tag) {
      const b = document.createElement('b'); b.textContent = `${tag}: `; line.append(b, document.createTextNode(text));
    } else line.textContent = text;
    this.el.chatFeed.appendChild(line);
    while (this.el.chatFeed.children.length > 3) this.el.chatFeed.firstChild.remove();
  }

  showUpgradeDraft(wave, options) {
    this.el.upgNote.textContent = `Волна ${wave} пройдена! Выбери 1 бонус перед волной ${wave + 1}.`;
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
      ['ВОЛНА', summary.wave],
      ['УБИТО', summary.kills],
      ['МАКС КОМБО', `x${summary.maxCombo}`],
    ]) {
      const box = document.createElement('div'); box.className = 'stat-box';
      const s = document.createElement('span'); s.textContent = lbl;
      const strong = document.createElement('strong'); strong.textContent = String(val);
      box.append(s, strong); this.el.goStats.appendChild(box);
    }
    this.el.dlgGameover.showModal();
  }
}
