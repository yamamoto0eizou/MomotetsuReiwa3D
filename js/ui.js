(function (global) {
  'use strict';

  var Momo = (global.Momo = global.Momo || {});

  function $(id) {
    return document.getElementById(id);
  }

  // Game prompts can open asynchronously while someone is composing a message.
  function inRoomChat(target) {
    var wrap = $('chat-drawer-wrap');
    return !!(wrap && wrap.contains(target || document.activeElement));
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatMoney(manYen) {
    if (Momo.Util && typeof Momo.Util.formatMoney === 'function') {
      return Momo.Util.formatMoney(manYen);
    }
    return Math.round(Number(manYen) || 0) + '万円';
  }

  function hideSvg(svg) {
    return String(svg || '').replace(/<svg(?![^>]*aria-hidden)/, '<svg aria-hidden="true" focusable="false"');
  }

  function clampSaveSlotIdx(val) {
    var n = parseInt(val, 10);
    return (!isFinite(n) || n < 0 || n > 4) ? 0 : n;
  }

  function formatSaveTimestamp(ts) {
    if (typeof ts !== 'number' || !isFinite(ts) || ts <= 0) return '';
    var d = new Date(ts);
    if (isNaN(d.getTime())) return '';
    var pad = function (n) { return n < 10 ? ('0' + n) : String(n); };
    return d.getFullYear() + '/' + pad(d.getMonth() + 1) + '/' + pad(d.getDate()) +
      ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  function normalizeSaveSlots(rawList, defaultPrefix) {
    var out = [];
    var list = Array.isArray(rawList) ? rawList : [];
    for (var i = 0; i < 5; i++) {
      var sv = list[i] || {};
      var st = (sv.data && sv.data.state) ? sv.data.state : null;
      var hasPlayers = !!(st && Array.isArray(st.players) && st.players.length > 0);
      var isPopulated = (sv.exists === true) || (sv.empty === false && (hasPlayers || !!sv.summary || !!sv.year || !!sv.currentYear)) || hasPlayers;
      var mode = (sv.mode || (st && st.mode)) === 'classic' ? 'classic' : 'battle3';
      var totalYears = parseInt(sv.totalYears || sv.years || (st && st.totalYears), 10) || (mode === 'battle3' ? 3 : 10);
      var year = parseInt(sv.year || sv.currentYear || (st && st.currentYear), 10) || 1;
      var month = parseInt(sv.month || sv.currentMonth || (st && st.currentMonth), 10) || 4;
      var playerCount = parseInt(sv.playerCount || (st && st.players ? st.players.length : 0), 10) || 0;
      var pNames = [];
      var srcPlayers = (st && Array.isArray(st.players)) ? st.players : (Array.isArray(sv.playersMeta) ? sv.playersMeta : []);
      for (var pi = 0; pi < srcPlayers.length; pi++) {
        if (srcPlayers[pi] && srcPlayers[pi].name) pNames.push(srcPlayers[pi].name);
      }
      var defName = (defaultPrefix || 'スロット ') + (i + 1);
      var name = (typeof sv.name === 'string' && sv.name.trim()) ? sv.name.trim() : defName;
      var modeLabel = mode === 'classic' ? ('いつもの桃鉄(' + totalYears + '年)') : '3年決戦！';
      var summary = !isPopulated
        ? '空き'
        : (sv.summary || (year + '年目' + month + '月・' + modeLabel + (playerCount ? ('・' + playerCount + '人') : '')));
      out.push({
        slotIdx: i,
        isEmpty: !isPopulated,
        name: name,
        summary: summary,
        shortLabel: isPopulated ? (year + '年' + month + '月 ' + name) : '空き',
        mode: mode,
        modeLabel: modeLabel,
        totalYears: totalYears,
        year: year,
        month: month,
        playerCount: playerCount,
        playerNames: pNames,
        savedAt: typeof sv.savedAt === 'number' ? sv.savedAt : 0,
        savedAtText: isPopulated ? formatSaveTimestamp(sv.savedAt) : '',
        raw: sv
      });
    }
    return out;
  }

  function getCharSVG(charId, size, opts) {
    return hideSvg(getCharSVGRaw(charId, size, opts));
  }

  function getCharSVGRaw(charId, size, opts) {
    var illus = Momo.Illustrations || Momo.Art;
    if (illus && typeof illus.getCharacterSVG === 'function') {
      return illus.getCharacterSVG(charId, size || 80, opts);
    }
    return '<svg viewBox="0 0 64 64" width="' + (size || 64) + '" height="' + (size || 64) + '"><circle cx="32" cy="32" r="28" fill="#ff9ebb" stroke="#23160f" stroke-width="3"/></svg>';
  }

  function getBannerSVG(sceneType, payload) {
    var illus = Momo.Illustrations || Momo.Art;
    if (illus && typeof illus.getSceneBannerSVG === 'function') {
      return hideSvg(illus.getSceneBannerSVG(sceneType, payload || {}));
    }
    return '';
  }

  function getIconSVG(type, colorHex, size, opts) {
    return hideSvg(getIconSVGRaw(type, colorHex, size, opts));
  }

  function getIconSVGRaw(type, colorHex, size, opts) {
    var s = size || 24;
    var c = colorHex || '#ffffff';
    var illus = Momo.Illustrations || Momo.Art;
    var nativeTypes = {
      peach: true, dice: true, dpad: true, plus: true,
      button_r: true, button_a: true, button_b: true, button_x: true, button_y: true,
      arrow_up: true, arrow_down: true, arrow_same: true,
      star: true, train: true, trophy: true,
      overview_train: true, overview_goal_station: true,
      pato: true, galaxy: true, bombiras: true
    };
    if (illus && typeof illus.getIconSVG === 'function' && nativeTypes[type]) {
      return illus.getIconSVG(type, colorHex, s, opts);
    }

    switch (type) {
      case 'close':
        return '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '"><path d="M5 5 L19 19 M19 5 L5 19" fill="none" stroke="' + c + '" stroke-width="4.2" stroke-linecap="round"/></svg>';
      case 'hand':
        return '<svg viewBox="0 0 64 64" width="' + s + '" height="' + s + '"><path d="M24 10 C27 10 29 12 29 16 L29 27 L34 25 C37 25 39 27 39 30 L43 28 C46 28 48 30 48 33 L51 32 C54 32 56 35 56 39 L53 50 C51 55 46 58 38 58 L28 58 C21 58 17 53 14 46 L9 36 C8 33 10 30 13 30 C16 30 18 32 20 35 L20 16 C20 12 21 10 24 10 Z" fill="' + c + '" stroke="#1e2433" stroke-width="3.2" stroke-linejoin="round"/></svg>';
      case 'party':
        return '<svg viewBox="0 0 64 64" width="' + s + '" height="' + s + '"><rect x="6" y="24" width="24" height="18" rx="4" fill="' + c + '" stroke="#1e2433" stroke-width="3"/><rect x="34" y="20" width="24" height="22" rx="4" fill="#ffb703" stroke="#1e2433" stroke-width="3"/><circle cx="15" cy="46" r="4.5" fill="#1e2433"/><circle cx="24" cy="46" r="4.5" fill="#1e2433"/><circle cx="42" cy="46" r="4.5" fill="#1e2433"/><circle cx="51" cy="46" r="4.5" fill="#1e2433"/></svg>';
      case 'globe':
        return '<svg viewBox="0 0 64 64" width="' + s + '" height="' + s + '"><circle cx="32" cy="32" r="24" fill="' + c + '" stroke="#1e2433" stroke-width="3.2"/><ellipse cx="32" cy="32" rx="11" ry="24" fill="none" stroke="#ffffff" stroke-width="2.6"/><line x1="8" y1="32" x2="56" y2="32" stroke="#ffffff" stroke-width="2.6"/><line x1="12" y1="20" x2="52" y2="20" stroke="#ffffff" stroke-width="2"/><line x1="12" y1="44" x2="52" y2="44" stroke="#ffffff" stroke-width="2"/></svg>';
      case 'gear':
        return '<svg viewBox="0 0 64 64" width="' + s + '" height="' + s + '"><path d="M27 8 L37 8 L39 15 L45 18 L51 14 L57 20 L53 26 L56 32 L56 38 L49 40 L46 46 L50 52 L44 58 L38 54 L32 56 L26 56 L24 49 L18 46 L12 50 L6 44 L10 38 L8 32 L8 26 L15 24 L18 18 L14 12 L20 6 L26 10 Z" fill="' + c + '" stroke="#1e2433" stroke-width="3" stroke-linejoin="round"/><circle cx="32" cy="32" r="10" fill="#ffffff" stroke="#1e2433" stroke-width="3"/></svg>';
      case 'loupe':
        return '<svg viewBox="0 0 64 64" width="' + s + '" height="' + s + '"><circle cx="28" cy="28" r="17" fill="#e0f7fa" stroke="' + c + '" stroke-width="5"/><circle cx="28" cy="28" r="17" fill="none" stroke="#173836" stroke-width="2.2"/><line x1="40" y1="40" x2="55" y2="55" stroke="#173836" stroke-width="7" stroke-linecap="round"/><line x1="40" y1="40" x2="55" y2="55" stroke="' + c + '" stroke-width="3.5" stroke-linecap="round"/></svg>';
      case 'peach':
        return '<svg viewBox="0 0 64 64" width="' + s + '" height="' + s + '"><path d="M32 55 C16 50 9 35 13 22 C17 12 27 12 32 19 C37 12 47 12 51 22 C55 35 48 50 32 55 Z" fill="' + c + '" stroke="#ffffff" stroke-width="5"/></svg>';
      case 'dice':
        return '<svg viewBox="0 0 64 64" width="' + s + '" height="' + s + '"><rect x="10" y="10" width="44" height="44" rx="9" fill="#ffffff" stroke="#1e2638" stroke-width="3.5"/><circle cx="32" cy="32" r="7" fill="#e62b3b"/></svg>';
      default:
        return '<svg viewBox="0 0 64 64" width="' + s + '" height="' + s + '"><circle cx="32" cy="32" r="22" fill="' + c + '" stroke="#173836" stroke-width="3"/></svg>';
    }
  }

  function collectOwnedProperties(state, playerIdx) {
    var list = [];
    if (!state || !state.propertyOwners || !Momo.MapData || !Array.isArray(Momo.MapData.nodes)) {
      return list;
    }
    var owners = state.propertyOwners;
    var nodes = Momo.MapData.nodes;
    for (var i = 0; i < nodes.length; i++) {
      var node = nodes[i];
      if (!node || !Array.isArray(node.properties)) continue;
      for (var j = 0; j < node.properties.length; j++) {
        var pr = node.properties[j];
        var own = owners[pr.id];
        if (own && own.ownerIdx === playerIdx) {
          var lvl = own.level || 1;
          list.push({
            id: pr.id,
            name: pr.name,
            category: pr.category,
            price: pr.price,
            rate: pr.rate,
            level: lvl,
            stationId: node.id,
            stationName: node.name,
            sellPrice: Math.round(pr.price * lvl * 0.5)
          });
        }
      }
    }
    return list;
  }

  var NODE_TYPE_LABELS = {
    property: '物件駅',
    blue: 'プラス駅',
    red: 'マイナス駅',
    card: 'カード駅',
    nice_card: 'ナイスカード駅',
    super_card: 'スーパーカード駅(S)',
    card_bank_station: 'カードバンク駅',
    dubbing_station: 'ダビング駅',
    shuyu_station: '周遊駅',
    heliport: 'ヘリポート駅',
    railway_ministry: '鉄道省駅',
    takara: '宝くじ駅',
    card_shop: 'カード売場',
    airport: '空港',
    galaxy_blue: '銀河プラス駅(5倍)',
    galaxy_card: '銀河カード駅',
    galaxy_super_card: '銀河スーパーカード駅',
    galaxy_goal: '太陽終着駅(目的地直行)',
    bombiras_red: 'ボンビラス赤字駅',
    bombiras_escape: '地球脱出駅'
  };

  var COMMAND_IDS = ['roll', 'cards', 'company', 'other'];

  function UIManager() {
    this.activeScreen = 'title';
    this.titleCursor = 1;
    this._titleHandlers = {};
    this.cmdCursor = 0;
    this._lastControlMode = 'command';
    this._magOpen = false;
    this._ovOpen = false;
    this._monthBannerOpen = false;
    this._propMenuOpen = false;
    this._busyHasSteps = false;
    this._spectatorMode = false;
    this._spectatorCmdOpen = false;
    this._mirrorHooks = {};
    this._overlayHooks = {};
    this._lastAdvanceTapAt = 0;
    this._modalResolve = null;
    this._modalKeyHandler = null;
    this._cutinResolve = null;
    this._cutinTimer = null;
    this._cutinSeq = 0;
    this._msgResolve = null;
    this._msgOnAdvance = null;
    this._msgPromptId = null;
    this._msgShownAt = 0;
    this._msgCompletedAt = 0;
    this._msgManualCompletedAt = 0;
    this._msgSeq = 0;
    this._charEntranceSeq = 0;
    this._monthSeq = 0;
    this._rouletteState = null;
    this._goalNewsState = null;
    this._hudCache = {};
    this._skipVoteCacheKey = '';
    this._moveSpeedKey = null;
    this._onlineContinueInfo = { available: false, summary: '', onClick: null };
    this._onlineRejoinInfo = null;
    this._onlineBoundCallbacks = {};
    this._rejoinPopupCallbacks = null;
    this._settlementConfirm = null;
    this._gameoverConfirm = null;
    this._setupState = null;
    this._onlineState = {
      passphrase: '',
      playerName: 'ももたろ',
      mode: 'battle3',
      years: 3,
      startMoney: 10000,
      playerCount: 4,
      saveSlotIdx: 0,
      isPublic: true,
      recentRooms: [],
      recentRoomsLoading: false,
      members: [],
      statusText: '合言葉を入力してルームを作成または参加してください。',
      isHost: false,
      connected: false,
      connecting: false,
      continueMode: false,
      continueSlots: [],
      continueSaveMeta: null,
      continueCanStart: false,
      myClaimedSlotIdx: -1,
      myPeerId: '',
      callbacks: null
    };
    this._chatState = {
      roomKey: '',
      roomLabel: '',
      open: false,
      messages: [],
      seenMsgIds: {},
      unread: 0,
      onSend: null
    };
  }

  UIManager.prototype.init = function () {
    this._renderStaticIcons();
    this.updateQualityLabels();
    this._bindChatUI();
  };

  UIManager.prototype._renderStaticIcons = function () {
    var iconSlots = document.querySelectorAll('[data-svg-icon]');
    for (var i = 0; i < iconSlots.length; i++) {
      var el = iconSlots[i];
      var type = el.getAttribute('data-svg-icon');
      var color = el.getAttribute('data-icon-color') || '#ffffff';
      el.innerHTML = getIconSVG(type, color, 28);
    }
    var peachCursors = document.querySelectorAll('[data-peach-cursor]');
    for (var p = 0; p < peachCursors.length; p++) {
      peachCursors[p].innerHTML = getIconSVG('peach', '#ff6296', 56);
    }
    var diceSlot = $('steps-dice-icon');
    if (diceSlot) {
      diceSlot.innerHTML = getIconSVG('dice', null, 48);
    }
    var peachEmblem = $('hud-peach-emblem');
    if (peachEmblem) {
      peachEmblem.innerHTML = getIconSVG('peach', '#6bb9ff', 96);
    }
  };

  var MOVE_SPEED_PRESETS = {
    normal: { key: 'normal', label: 'ふつう', mult: 1.0 },
    fast: { key: 'fast', label: 'はやい', mult: 0.48 },
    very_fast: { key: 'very_fast', label: '超はやい', mult: 0.18 }
  };
  var MOVE_SPEED_ORDER = ['normal', 'fast', 'very_fast'];

  /* ---------------------------------------------------------
     Quality & Speed Settings (localStorage persisted)
     --------------------------------------------------------- */
  UIManager.prototype._loadSettings = function () {
    var out = { qualityKey: 'low', cpuAutoAdvance: true, cpuAutoAdvanceV3: false, moveSpeed: 'normal' };
    try {
      var raw = localStorage.getItem(Momo.Config.SETTINGS_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && (parsed.qualityKey === 'low' || parsed.qualityKey === 'normal')) {
          out.qualityKey = parsed.qualityKey;
        }
        if (parsed && parsed.cpuAutoAdvanceV3 === true && typeof parsed.cpuAutoAdvance === 'boolean') {
          out.cpuAutoAdvance = parsed.cpuAutoAdvance;
          out.cpuAutoAdvanceV3 = true;
        }
        if (parsed && MOVE_SPEED_PRESETS[parsed.moveSpeed]) {
          out.moveSpeed = parsed.moveSpeed;
        }
      }
    } catch (e) {}
    return out;
  };

  UIManager.prototype._saveSettings = function (patch) {
    var cur = this._loadSettings();
    if (patch && (patch.qualityKey === 'low' || patch.qualityKey === 'normal')) {
      cur.qualityKey = patch.qualityKey;
    }
    if (patch && typeof patch.cpuAutoAdvance === 'boolean') {
      cur.cpuAutoAdvance = patch.cpuAutoAdvance;
      cur.cpuAutoAdvanceV3 = true;
    }
    if (patch && MOVE_SPEED_PRESETS[patch.moveSpeed]) {
      cur.moveSpeed = patch.moveSpeed;
    }
    try {
      localStorage.setItem(Momo.Config.SETTINGS_KEY, JSON.stringify(cur));
    } catch (e) {}
    return cur;
  };

  UIManager.prototype.getMoveSpeedKey = function () {
    if (this._moveSpeedKey && MOVE_SPEED_PRESETS[this._moveSpeedKey]) {
      return this._moveSpeedKey;
    }
    var k = this._loadSettings().moveSpeed;
    this._moveSpeedKey = MOVE_SPEED_PRESETS[k] ? k : 'normal';
    return this._moveSpeedKey;
  };

  UIManager.prototype.setMoveSpeedKey = function (key, opts) {
    var safeKey = MOVE_SPEED_PRESETS[key] ? key : 'normal';
    this._moveSpeedKey = safeKey;
    if (!opts || opts.persist !== false) {
      this._saveSettings({ moveSpeed: safeKey });
    }
    return safeKey;
  };

  UIManager.prototype.setMoveSpeed = function (key, opts) {
    return this.setMoveSpeedKey(key, opts);
  };

  UIManager.prototype.cycleMoveSpeed = function () {
    var cur = this.getMoveSpeedKey();
    var idx = MOVE_SPEED_ORDER.indexOf(cur);
    var next = MOVE_SPEED_ORDER[(idx + 1) % MOVE_SPEED_ORDER.length];
    return this.setMoveSpeedKey(next);
  };

  UIManager.prototype.getMoveSpeedLabel = function () {
    var k = this.getMoveSpeedKey();
    return (MOVE_SPEED_PRESETS[k] || MOVE_SPEED_PRESETS.normal).label;
  };

  UIManager.prototype.getMoveSpeedMultiplier = function () {
    var k = this.getMoveSpeedKey();
    return (MOVE_SPEED_PRESETS[k] || MOVE_SPEED_PRESETS.normal).mult;
  };

  UIManager.prototype.getQualityKey = function () {
    return this._loadSettings().qualityKey;
  };

  UIManager.prototype.setQualityKey = function (key) {
    var safeKey = key === 'normal' ? 'normal' : 'low';
    this._saveSettings({ qualityKey: safeKey });
    this.updateQualityLabels();
    return safeKey;
  };

  UIManager.prototype.toggleQuality = function () {
    var next = this.getQualityKey() === 'low' ? 'normal' : 'low';
    return this.setQualityKey(next);
  };

  UIManager.prototype.getCpuAutoAdvance = function () {
    return this._loadSettings().cpuAutoAdvance === true;
  };

  UIManager.prototype.setCpuAutoAdvance = function (enabled) {
    this._saveSettings({ cpuAutoAdvance: !!enabled });
    return !!enabled;
  };

  UIManager.prototype.toggleCpuAutoAdvance = function () {
    return this.setCpuAutoAdvance(!this.getCpuAutoAdvance());
  };

  UIManager.prototype.updateQualityLabels = function () {
    var key = this.getQualityKey();
    var el = $('title-quality-label');
    if (el) el.textContent = key === 'normal' ? '標準' : '超軽量';
  };

  /* ---------------------------------------------------------
     Toast & Screen Visibility Helpers
     --------------------------------------------------------- */
  UIManager.prototype.showToast = function (text, durationMs) {
    var container = $('toast-container');
    if (!container) return;
    if (this._toastTimer) {
      clearTimeout(this._toastTimer);
      this._toastTimer = null;
    }
    container.innerHTML = '';
    var pill = document.createElement('div');
    pill.className = 'toast-pill';
    pill.textContent = String(text || '');
    container.appendChild(pill);
    var self = this;
    this._toastTimer = setTimeout(function () {
      self._toastTimer = null;
      if (pill.parentNode) pill.parentNode.removeChild(pill);
    }, durationMs || 2600);
  };

  UIManager.prototype.clearToasts = function () {
    var container = $('toast-container');
    if (container) container.innerHTML = '';
  };

  UIManager.prototype.hideAllScreens = function () {
    this._hudCache = {};
    var stackEl = $('hud-top-stack');
    if (stackEl) stackEl.classList.remove('is-zekkocho', 'is-chou-zekkocho');
    var capEl = $('president-capsule');
    if (capEl) capEl.classList.remove('is-zekkocho', 'is-chou-zekkocho');
    if (this._ceremony) this._ceremony.close();
    if (this._transformation) this._transformation.close();
    this._settlementPresentation = null;
    this._settlementConfirm = null;
    this._gameoverConfirm = null;
    this._gameOverConfirm = null;
    var ids = [
      'title-screen',
      'setup-screen',
      'online-modal',
      'hud-layer',
      'magnifier-overlay',
      'overview-overlay',
      'modal-layer',
      'cutin-layer',
      'settlement-screen',
      'gameover-screen'
    ];
    for (var i = 0; i < ids.length; i++) {
      var el = $(ids[i]);
      if (el) el.classList.add('hidden');
    }
    this.hideMessage();
    this.hideRoulette();
    if (typeof this.dismissGoalNewsRoulette === 'function') this.dismissGoalNewsRoulette();
    if (typeof this.hideSkipVoteHud === 'function') this.hideSkipVoteHud();
    this.hideReachablePanel();
    this.hideMonthTransitionBanner();
    this.hideCharEntrance();
    this.hideDiceRollBanner();
    this.hideSpectatorCommandPeek();
    this.closePropertyStationMenu();
    this._dismissEventStage($('cutin-layer'));
    this._dismissEventStage($('vfx-layer'));
    if (Momo.EventStage && typeof Momo.EventStage.clear === 'function') {
      Momo.EventStage.clear();
    }
  };

  UIManager.prototype.setWebGLUnavailable = function (show) {
    var el = $('webgl-fallback');
    if (el) el.classList.toggle('hidden', !show);
  };

  /* ---------------------------------------------------------
     1. Title & Mode Select Screen
     --------------------------------------------------------- */
  UIManager.prototype._getSaveSummary = function () {
    try {
      if (Momo.Engine && typeof Momo.Engine.hasSaveData === 'function' && !Momo.Engine.hasSaveData()) {
        return null;
      }
      if (Momo.Engine && typeof Momo.Engine.getSaveSummary === 'function') {
        var s = Momo.Engine.getSaveSummary();
        if (s) return s;
      }
      var raw = localStorage.getItem(Momo.Config.SAVE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || !parsed.state) return null;
      return {
        currentYear: parsed.state.currentYear || 1,
        totalYears: parsed.state.totalYears || 3,
        currentMonth: parsed.state.currentMonth || 4,
        leaderName: (parsed.state.players && parsed.state.players[0] && parsed.state.players[0].name) || '1P',
        leaderAssets: (parsed.state.players && parsed.state.players[0] && parsed.state.players[0].money) || 0
      };
    } catch (e) {
      return null;
    }
  };

  UIManager.prototype.setTitleCursor = function (idx) {
    var pills = document.querySelectorAll('#title-screen .title-pill');
    if (!pills.length) return;
    var safe = ((idx % pills.length) + pills.length) % pills.length;
    if (pills[safe].disabled) {
      safe = (safe + 1) % pills.length;
    }
    this.titleCursor = safe;
    for (var i = 0; i < pills.length; i++) {
      pills[i].classList.toggle('active', i === this.titleCursor);
    }
  };

  UIManager.prototype.moveTitleCursor = function (delta) {
    var pills = document.querySelectorAll('#title-screen .title-pill');
    if (!pills.length) return;
    var next = this.titleCursor;
    for (var step = 0; step < pills.length; step++) {
      next = ((next + delta) % pills.length + pills.length) % pills.length;
      if (!pills[next].disabled) break;
    }
    this.setTitleCursor(next);
  };

  UIManager.prototype.activateTitleSelection = function () {
    var pills = document.querySelectorAll('#title-screen .title-pill');
    var target = pills[this.titleCursor];
    if (target && !target.disabled) {
      target.click();
    }
  };

  UIManager.prototype.showTitleScreen = function (callbacks) {
    var self = this;
    this.clearToasts();
    this.closeModal();
    this.dismissCutin();
    this.hideAllScreens();
    this.activeScreen = 'title';
    $('chat-drawer-wrap').classList.add('hidden');
    this._titleHandlers = callbacks || {};

    var bgEl = $('title-bg-art');
    if (bgEl) {
      bgEl.innerHTML = '';
    }
    var showcaseEl = $('title-showcase-art');
    if (showcaseEl) {
      if (Momo.Illustrations && typeof Momo.Illustrations.getTitleShowcaseSVG === 'function') {
        showcaseEl.innerHTML = hideSvg(Momo.Illustrations.getTitleShowcaseSVG());
      } else {
        showcaseEl.innerHTML = getCharSVG('momotaro', 180);
      }
    }

    this.updateQualityLabels();

    var hasSave = !!(Momo.Engine && typeof Momo.Engine.hasSaveData === 'function' && Momo.Engine.hasSaveData());
    var continueBtn = $('btn-mode-continue');
    var continueDesc = $('continue-summary');
    if (continueBtn && continueDesc) {
      if (hasSave) {
        var summary = this._getSaveSummary();
        continueBtn.disabled = false;
        if (summary) {
          continueDesc.textContent =
            'セーブ中: ' + (summary.currentYear || summary.year || 1) + '年目 ' +
            (summary.currentMonth || summary.month || 4) + '月 ／ 1位 ' +
            summary.leaderName + '社長 (' + formatMoney(summary.leaderAssets) + ')';
        } else {
          continueDesc.textContent = '前回のつづきから再開できます';
        }
        this.setTitleCursor(0);
      } else {
        continueBtn.disabled = true;
        continueDesc.textContent = 'めざせ日本一の大社長！ 物件・カード・ボンビー大騒動';
        this.setTitleCursor(1);
      }
    }

    var pills = document.querySelectorAll('#title-screen .title-pill');
    for (var i = 0; i < pills.length; i++) {
      (function (idx, el) {
        el.onmouseenter = function () {
          if (!el.disabled) self.setTitleCursor(idx);
        };
      })(i, pills[i]);
    }

    $('btn-mode-continue').onclick = function () {
      if (!continueBtn.disabled && self._titleHandlers.onContinue) self._titleHandlers.onContinue();
    };
    $('btn-mode-solo').onclick = function () {
      if (self._titleHandlers.onSelectSolo) self._titleHandlers.onSelectSolo();
    };
    $('btn-mode-party').onclick = function () {
      if (self._titleHandlers.onSelectParty) self._titleHandlers.onSelectParty();
    };
    $('btn-mode-online').onclick = function () {
      if (self._titleHandlers.onSelectOnline) self._titleHandlers.onSelectOnline();
    };
    var onlineContBtn = $('btn-online-continue');
    if (onlineContBtn) {
      onlineContBtn.onclick = function () {
        if (self._onlineContinueInfo && typeof self._onlineContinueInfo.onClick === 'function') {
          self._onlineContinueInfo.onClick();
        } else if (self._titleHandlers.onOnlineContinue) {
          self._titleHandlers.onOnlineContinue();
        }
      };
      onlineContBtn.classList.toggle('hidden', !(self._onlineContinueInfo && self._onlineContinueInfo.available));
    }
    if (self._onlineRejoinInfo) {
      self.renderOnlineRejoinBanner(self._onlineRejoinInfo, self._onlineRejoinInfo._onRejoin, self._onlineRejoinInfo._onDismiss);
    }
    $('btn-title-quality').onclick = function () {
      var nextKey = self.toggleQuality();
      var label = Momo.Config.QUALITY_PRESETS[nextKey].label;
      self.showToast('画質設定を「' + label + '」に変更しました');
      if (self._titleHandlers.onQualityChange) self._titleHandlers.onQualityChange(nextKey);
    };
    $('btn-title-howto').onclick = function () {
      self.openHowToPlayModal();
    };
    $('btn-title-confirm').onclick = function () {
      self.activateTitleSelection();
    };

    $('title-screen').classList.remove('hidden');
  };

  UIManager.prototype.setOnlineContinueAvailable = function (available, summaryText, onClick) {
    this._onlineContinueInfo = {
      available: !!available,
      summary: summaryText ? String(summaryText) : '',
      onClick: typeof onClick === 'function' ? onClick : null
    };
    var btn = $('btn-online-continue');
    if (btn) {
      btn.classList.toggle('hidden', !available);
      if (summaryText) btn.title = String(summaryText);
    }
    var modalBtn = $('btn-online-continue-modal');
    if (modalBtn) {
      modalBtn.classList.toggle('hidden', !available);
    }
  };

  UIManager.prototype.renderOnlineRejoinBanner = function (info, onRejoin, onDismiss) {
    var banner = $('online-rejoin-banner');
    var textEl = $('online-rejoin-text');
    var btn = $('btn-online-rejoin');
    if (!info || !info.passphrase) {
      this._onlineRejoinInfo = null;
      if (banner) banner.classList.add('hidden');
      return;
    }
    this._onlineRejoinInfo = Object.assign({}, info, {
      _onRejoin: typeof onRejoin === 'function' ? onRejoin : (info._onRejoin || null),
      _onDismiss: typeof onDismiss === 'function' ? onDismiss : (info._onDismiss || null)
    });
    if (textEl) {
      textEl.textContent = '前回の部屋「' + info.passphrase + '」' + (info.playerName ? ('（' + info.playerName + '）') : '') + 'へ再参加できます';
    }
    if (btn) {
      var cb = this._onlineRejoinInfo._onRejoin;
      btn.onclick = function () {
        if (typeof cb === 'function') cb(info);
      };
    }
    if (banner) banner.classList.remove('hidden');
  };

  UIManager.prototype.showOnlineRejoinPopup = function (rejoinInfo, onAccept, onDecline) {
    var dlg = $('online-rejoin-popup');
    if (!dlg || !rejoinInfo || !rejoinInfo.passphrase) return;
    var self = this;
    var roomEl = $('online-rejoin-popup-room');
    var acceptBtn = $('btn-rejoin-popup-accept');
    var declineBtn = $('btn-rejoin-popup-decline');
    if (roomEl) {
      var parts = ['合言葉「' + rejoinInfo.passphrase + '」'];
      if (rejoinInfo.playerName) parts.push('社長: ' + rejoinInfo.playerName);
      if (rejoinInfo.isHost) parts.push('（ホスト）');
      roomEl.textContent = parts.join(' ／ ');
    }
    this._rejoinPopupCallbacks = {
      onAccept: typeof onAccept === 'function' ? onAccept : null,
      onDecline: typeof onDecline === 'function' ? onDecline : null,
      info: rejoinInfo
    };
    if (acceptBtn) {
      acceptBtn.onclick = function () {
        var cbs = self._rejoinPopupCallbacks;
        self.hideOnlineRejoinPopup();
        if (cbs && typeof cbs.onAccept === 'function') cbs.onAccept(cbs.info);
      };
    }
    if (declineBtn) {
      declineBtn.onclick = function () {
        var cbs = self._rejoinPopupCallbacks;
        self.hideOnlineRejoinPopup();
        if (cbs && typeof cbs.onDecline === 'function') cbs.onDecline(cbs.info);
      };
    }
    dlg.oncancel = function (e) {
      e.preventDefault();
      var cbs = self._rejoinPopupCallbacks;
      self.hideOnlineRejoinPopup();
      if (cbs && typeof cbs.onDecline === 'function') cbs.onDecline(cbs.info);
    };
    dlg.classList.remove('hidden');
    if (typeof dlg.showModal === 'function') {
      if (!dlg.open) {
        try { dlg.showModal(); } catch (err) { dlg.setAttribute('open', ''); }
      }
    } else {
      dlg.setAttribute('open', '');
    }
    if (acceptBtn && typeof acceptBtn.focus === 'function') {
      try { acceptBtn.focus(); } catch (err) { /* ignore */ }
    }
  };

  UIManager.prototype.hideOnlineRejoinPopup = function () {
    var dlg = $('online-rejoin-popup');
    if (!dlg) return;
    if (typeof dlg.close === 'function' && dlg.open) {
      try { dlg.close(); } catch (err) { dlg.removeAttribute('open'); }
    } else {
      dlg.removeAttribute('open');
    }
    dlg.classList.add('hidden');
  };

  UIManager.prototype.openHowToPlayModal = function () {
    return this._openModalPromise(function (box, finish) {
      box.innerHTML =
        '<div class="modal-header">' +
          '<span class="modal-header-title">遊びかた・操作ガイド</span>' +
          '<span class="modal-header-money">桃鉄 令和3D</span>' +
        '</div>' +
        '<div class="modal-body">' +
          '<div class="modal-subbanner">日本全国の駅を鉄道でめぐり、物件を買って毎年3月の決算で総資産日本一を目指そう！</div>' +
          '<div class="mag-prop-list">' +
            '<div class="mag-prop-row"><div><strong>サイコロ・移動</strong><div style="font-size:12px;color:#5b4938;">光る3D矢印・矢印キー/WASD・「最短ルート」で進めます。通ってきた矢印を選ぶと、1マス戻って残り歩数が1つ戻ります。</div></div></div>' +
            '<div class="mag-prop-row"><div><strong>物件と独占＆歴史ヒーロー</strong><div style="font-size:12px;color:#5b4938;">駅すべての物件を買い占めると「独占」となり収益2倍！各地の歴史ヒーローが仲間になることも！</div></div></div>' +
            '<div class="mag-prop-row"><div><strong>57種類の多彩なカード</strong><div style="font-size:12px;color:#5b4938;">急行・新幹線・ぶっとび・刀狩り・物件系カード等を駆使して有利に進めよう。</div></div></div>' +
            '<div class="mag-prop-row"><div><strong>貧乏神とボンビー変身</strong><div style="font-size:12px;color:#5b4938;">目的地から一番遠い社長に貧乏神が憑依！他の社長とすれ違うとなすりつけられます。</div></div></div>' +
            '<div class="mag-prop-row"><div><strong>ショートカット操作</strong><div style="font-size:12px;color:#5b4938;">[C] 虫メガネで全国の駅を調査 ／ [M] 全体マップ表示 ／ マウスドラッグでカメラ移動・ホイールで拡大縮小</div></div></div>' +
          '</div>' +
        '</div>' +
        '<div class="modal-footer">' +
          '<span></span>' +
          '<button type="button" id="btn-howto-close" class="teal-pill-btn">とじる [ESC]</button>' +
        '</div>';

      $('btn-howto-close').onclick = function () { finish(true); };
    }, true);
  };

  /* ---------------------------------------------------------
     2. Game Setup Screen
     --------------------------------------------------------- */
  UIManager.prototype.showSetupScreen = function (presetKind, callbacks) {
    var self = this;
    this.hideAllScreens();
    this.activeScreen = 'setup';

    var isParty = presetKind === 'party';
    var maxPlayers = (Momo.Config && Momo.Config.MAX_PLAYERS) || 8;
    var defaultNames = (Momo.Config && Array.isArray(Momo.Config.DEFAULT_PLAYER_NAMES) && Momo.Config.DEFAULT_PLAYER_NAMES.length >= maxPlayers)
      ? Momo.Config.DEFAULT_PLAYER_NAMES
      : ['ももたろ', 'きんたろ', 'うらし', 'かぐや', 'きじまる', 'いぬやま', 'さるかわ', 'おとひめ'];
    var defaultCpus = ['mameoni', 'akaoni', 'gaki', 'enma', 'sakuma', 'mameoni', 'akaoni', 'gaki'];

    var slotIndices = [];
    for (var si = 0; si < maxPlayers; si++) slotIndices.push(si);

    this._setupState = {
      presetKind: presetKind,
      mode: 'battle3',
      totalYears: 3,
      playerCount: 4,
      saveSlotIdx: 0,
      allow100xAlways: false,
      players: slotIndices.map(function (idx) {
        var human = idx === 0 || (isParty && idx === 1);
        var cpuType = defaultCpus[idx % defaultCpus.length] || 'akaoni';
        var cpuDef = Momo.Config.CPU_TYPES_BY_ID[cpuType] || Momo.Config.CPU_TYPES[0];
        return {
          idx: idx,
          name: human ? (defaultNames[idx] || ('社長' + (idx + 1))) : cpuDef.name,
          isHuman: human,
          cpuType: cpuType,
          charId: human ? 'momotaro' : cpuType
        };
      }),
      callbacks: callbacks || {}
    };

    $('setup-title').textContent = isParty ? 'みんなで桃鉄 — ゲーム設定' : 'ひとりで桃鉄 — ゲーム設定';
    this._renderSetupControls();
    this._renderSetupPlayers();
    this._renderSetupSaveSlots();

    $('btn-rule-battle3').onclick = function () {
      self._setupState.mode = 'battle3';
      self._setupState.totalYears = 3;
      self._renderSetupControls();
    };

    $('btn-rule-classic').onclick = function () {
      self._setupState.mode = 'classic';
      if (self._setupState.totalYears < 1 || self._setupState.totalYears === 3) {
        self._setupState.totalYears = 10;
      }
      self._renderSetupControls();
    };

    $('btn-years-minus').onclick = function () {
      if (self._setupState.mode !== 'classic') return;
      self._setupState.totalYears = Math.max(1, self._setupState.totalYears - 1);
      self._renderSetupControls();
    };

    $('btn-years-plus').onclick = function () {
      if (self._setupState.mode !== 'classic') return;
      self._setupState.totalYears = Math.min(100, self._setupState.totalYears + 1);
      self._renderSetupControls();
    };

    $('setup-years-slider').oninput = function (e) {
      if (self._setupState.mode !== 'classic') return;
      self._setupState.totalYears = Math.max(1, Math.min(100, parseInt(e.target.value, 10) || 10));
      self._renderSetupControls();
    };

    $('btn-setup-back').onclick = function () {
      if (self._setupState.callbacks.onBack) self._setupState.callbacks.onBack();
    };

    $('btn-setup-start').onclick = function () {
      self.confirmSetupStart();
    };

    var btn100x = $('btn-setup-100x');
    if (btn100x) {
      btn100x.onclick = function () {
        self._setupState.allow100xAlways = !self._setupState.allow100xAlways;
        self._renderSetupControls();
      };
    }

    var countBtns = document.querySelectorAll('.count-pill[data-player-count]');
    for (var cb = 0; cb < countBtns.length; cb++) {
      countBtns[cb].onclick = function (e) {
        var maxP = (Momo.Config && Momo.Config.MAX_PLAYERS) || 8;
        var cnt = parseInt(e.currentTarget.getAttribute('data-player-count'), 10) || 4;
        self._setupState.playerCount = Math.max(2, Math.min(maxP, cnt));
        self._renderSetupControls();
        self._renderSetupPlayers();
      };
    }

    $('setup-screen').classList.remove('hidden');
  };

  UIManager.prototype.confirmSetupStart = function () {
    if (!this._setupState || this.activeScreen !== 'setup') return;
    var hasHuman = false;
    var maxP = (Momo.Config && Momo.Config.MAX_PLAYERS) || 8;
    var count = Math.max(2, Math.min(maxP, this._setupState.playerCount || 4));
    var players = this._setupState.players.slice(0, count).map(function (p) {
      if (p.isHuman) hasHuman = true;
      return {
        name: String(p.name || '').trim() || ('社長' + (p.idx + 1)),
        isHuman: !!p.isHuman,
        cpuType: p.cpuType,
        charId: p.isHuman ? 'momotaro' : p.cpuType
      };
    });
    if (!hasHuman) {
      this.showToast('最低1人は「人間」社長を設定してください！');
      return;
    }
    if (this._setupState.callbacks.onStart) {
      this._setupState.callbacks.onStart({
        mode: this._setupState.mode,
        totalYears: this._setupState.mode === 'battle3' ? 3 : this._setupState.totalYears,
        allow100xAlways: !!this._setupState.allow100xAlways,
        saveSlotIdx: clampSaveSlotIdx(this._setupState.saveSlotIdx),
        players: players
      });
    }
  };

  UIManager.prototype._renderSetupSaveSlots = function () {
    var self = this;
    var st = this._setupState;
    var bar = $('setup-save-slot-bar');
    if (!st || !bar) return;

    var rawSaves = (Momo.Engine && typeof Momo.Engine.listLocalSaves === 'function')
      ? Momo.Engine.listLocalSaves()
      : [];
    var slots = normalizeSaveSlots(rawSaves, 'セーブ');
    var activeIdx = clampSaveSlotIdx(st.saveSlotIdx);
    st.saveSlotIdx = activeIdx;

    var btnsHtml = '';
    for (var i = 0; i < 5; i++) {
      var sv = slots[i];
      var isAct = i === activeIdx;
      var subText = sv.isEmpty ? '空き' : (sv.year + '年目' + sv.month + '月');
      var titleText = sv.isEmpty ? '空きスロット' : (sv.name + '（' + sv.summary + '）');
      btnsHtml +=
        '<button type="button" id="btn-setup-save-slot-' + i + '" class="setup-save-slot-btn' + (isAct ? ' active' : '') + (sv.isEmpty ? ' is-empty' : '') + '"' +
          ' data-setup-save-slot="' + i + '" aria-pressed="' + (isAct ? 'true' : 'false') + '" title="' + escapeHtml(titleText) + '">' +
          '<span class="save-slot-num">' + (i + 1) + '枠</span>' +
          '<span class="save-slot-sub">' + escapeHtml(subText) + '</span>' +
        '</button>';
    }

    bar.innerHTML =
      '<span class="setup-save-label">オートセーブ保存先（1〜5枠）</span>' +
      '<div class="setup-save-slots-group">' + btnsHtml + '</div>';

    var btns = bar.querySelectorAll('[data-setup-save-slot]');
    for (var b = 0; b < btns.length; b++) {
      btns[b].onclick = function (e) {
        var idx = clampSaveSlotIdx(e.currentTarget.getAttribute('data-setup-save-slot'));
        st.saveSlotIdx = idx;
        self._renderSetupSaveSlots();
      };
    }
  };

  UIManager.prototype._renderSetupControls = function () {
    var st = this._setupState;
    if (!st) return;
    var isBattle3 = st.mode === 'battle3';
    $('btn-rule-battle3').classList.toggle('active', isBattle3);
    $('btn-rule-classic').classList.toggle('active', !isBattle3);
    $('setup-years-value').textContent = (isBattle3 ? 3 : st.totalYears) + '年';
    $('setup-years-slider').value = isBattle3 ? 3 : st.totalYears;
    $('setup-years-slider').disabled = isBattle3;
    $('btn-years-minus').disabled = isBattle3;
    $('btn-years-plus').disabled = isBattle3;

    var btn100x = $('btn-setup-100x');
    if (btn100x) {
      var on100 = !!st.allow100xAlways;
      btn100x.classList.toggle('active', on100);
      btn100x.setAttribute('aria-pressed', on100 ? 'true' : 'false');
      btn100x.textContent = on100 ? '100倍乗っ取り: 最初から解禁' : '100倍乗っ取り: 60年目〜';
    }

    var modeObj = Momo.Config.GAME_MODES[st.mode];
    $('setup-rule-summary').textContent = (modeObj ? modeObj.desc : '') + ' ／ ' + (st.playerCount || 4) + '人対戦' + (st.allow100xAlways ? ' ／ 100倍乗っ取り常時解禁' : '');

    var countBtns = document.querySelectorAll('.count-pill[data-player-count]');
    for (var cb = 0; cb < countBtns.length; cb++) {
      var cnt = parseInt(countBtns[cb].getAttribute('data-player-count'), 10);
      var isAct = cnt === (st.playerCount || 4);
      countBtns[cb].classList.toggle('active', isAct);
      countBtns[cb].setAttribute('aria-pressed', isAct ? 'true' : 'false');
    }
  };

  UIManager.prototype._renderSetupPlayers = function () {
    var self = this;
    var st = this._setupState;
    var grid = $('setup-players-grid');
    if (!st || !grid) return;

    var maxP = (Momo.Config && Momo.Config.MAX_PLAYERS) || 8;
    var count = Math.max(2, Math.min(maxP, st.playerCount || 4));
    grid.setAttribute('data-count', String(count));
    grid.classList.toggle('is-multi-row', count >= 5);

    var html = '';
    for (var i = 0; i < count; i++) {
      var p = st.players[i];
      var col = Momo.Config.PLAYER_COLORS[i % Momo.Config.PLAYER_COLORS.length] || Momo.Config.PLAYER_COLORS[0];
      var cpuDef = Momo.Config.CPU_TYPES_BY_ID[p.cpuType] || Momo.Config.CPU_TYPES[0];
      var avatarChar = p.isHuman ? 'momotaro' : p.cpuType;
      var cpuOptions = '';
      for (var c = 0; c < Momo.Config.CPU_TYPES.length; c++) {
        var ct = Momo.Config.CPU_TYPES[c];
        cpuOptions += '<option value="' + ct.id + '"' + (p.cpuType === ct.id ? ' selected' : '') + '>' +
          escapeHtml(ct.name) + '（' + escapeHtml(ct.levelName) + '）</option>';
      }

      html +=
        '<div class="player-slot-card" data-slot="' + i + '">' +
          '<div class="slot-header" style="background:' + col.hex + ';">' +
            '<span>' + (i + 1) + 'P 会社（' + col.name + '）</span>' +
            '<span>' + (p.isHuman ? '人間' : 'CPU') + '</span>' +
          '</div>' +
          '<div class="slot-body">' +
            '<div class="slot-avatar">' + getCharSVG(avatarChar, 52) + '</div>' +
            '<input type="text" class="slot-name-input" data-role="name" data-slot="' + i + '" maxlength="12" value="' + escapeHtml(p.name) + '" placeholder="社長名" aria-label="' + (i + 1) + 'P 社長名">' +
            '<div class="slot-type-row">' +
              '<button type="button" class="slot-type-btn ' + (p.isHuman ? 'active' : '') + '" data-role="type" data-human="1" data-slot="' + i + '">人間</button>' +
              '<button type="button" class="slot-type-btn ' + (!p.isHuman ? 'active' : '') + '" data-role="type" data-human="0" data-slot="' + i + '">CPU</button>' +
            '</div>' +
            (p.isHuman
              ? '<div class="slot-human-chip">プレイヤーが操作します</div>'
              : '<select class="slot-cpu-select" data-role="cpu" data-slot="' + i + '" aria-label="' + (i + 1) + 'P CPU強さ">' + cpuOptions + '</select>' +
                '<div class="slot-cpu-desc">' + escapeHtml(cpuDef.desc) + '</div>') +
          '</div>' +
        '</div>';
    }
    grid.innerHTML = html;

    var inputs = grid.querySelectorAll('input[data-role="name"]');
    for (var k = 0; k < inputs.length; k++) {
      inputs[k].oninput = function (e) {
        var idx = parseInt(e.target.getAttribute('data-slot'), 10);
        st.players[idx].name = e.target.value;
      };
    }

    var typeBtns = grid.querySelectorAll('button[data-role="type"]');
    for (var b = 0; b < typeBtns.length; b++) {
      typeBtns[b].onclick = function (e) {
        var idx = parseInt(e.currentTarget.getAttribute('data-slot'), 10);
        var isHuman = e.currentTarget.getAttribute('data-human') === '1';
        var prevHuman = st.players[idx].isHuman;
        st.players[idx].isHuman = isHuman;
        if (prevHuman !== isHuman) {
          var cpuDef2 = Momo.Config.CPU_TYPES_BY_ID[st.players[idx].cpuType] || Momo.Config.CPU_TYPES[0];
          if (!isHuman) {
            st.players[idx].name = cpuDef2.name;
          } else {
            var hNames = ['ももたろ', 'きんたろ', 'うらし', 'かぐや'];
            st.players[idx].name = hNames[idx] || ('社長' + (idx + 1));
          }
        }
        self._renderSetupPlayers();
      };
    }

    var selects = grid.querySelectorAll('select[data-role="cpu"]');
    for (var s = 0; s < selects.length; s++) {
      selects[s].onchange = function (e) {
        var idx = parseInt(e.target.getAttribute('data-slot'), 10);
        var newCpuId = e.target.value;
        var prevCpu = Momo.Config.CPU_TYPES_BY_ID[st.players[idx].cpuType];
        var nextCpu = Momo.Config.CPU_TYPES_BY_ID[newCpuId];
        st.players[idx].cpuType = newCpuId;
        if (nextCpu && (!st.players[idx].name || (prevCpu && st.players[idx].name === prevCpu.name))) {
          st.players[idx].name = nextCpu.name;
        }
        self._renderSetupPlayers();
      };
    }
  };

  /* ---------------------------------------------------------
     3. Online Passphrase Room Modal
     --------------------------------------------------------- */
  UIManager.prototype.bindOnlineModal = function (callbacks) {
    this._onlineBoundCallbacks = Object.assign({}, this._onlineBoundCallbacks || {}, callbacks || {});
    if (this._onlineState) {
      this._onlineState.callbacks = Object.assign({}, this._onlineState.callbacks || {}, callbacks || {});
    }
    var modal = $('online-modal');
    if (modal && !modal.classList.contains('hidden')) {
      this._renderOnlineBody();
    }
  };

  UIManager.prototype.showOnlineModal = function (callbacks) {
    var self = this;
    this.activeScreen = 'online';
    this._onlineState.callbacks = Object.assign({}, this._onlineBoundCallbacks || {}, callbacks || {});
    this._onlineState.connected = false;
    this._onlineState.connecting = false;
    this._onlineState.isHost = false;
    this._onlineState.members = [];
    this._onlineState.continueMode = false;
    this._onlineState.continueSlots = [];
    this._onlineState.continueSaveMeta = null;
    this._onlineState.continueCanStart = false;
    this._onlineState.myClaimedSlotIdx = -1;
    this._onlineState.transportLabel = '';
    this._onlineState.saveSlotIdx = clampSaveSlotIdx(this._onlineState.saveSlotIdx);
    if (typeof this._onlineState.isPublic !== 'boolean') this._onlineState.isPublic = true;
    if (!Array.isArray(this._onlineState.recentRooms)) this._onlineState.recentRooms = [];
    this._onlineState.recentRoomsLoading = false;
    this._onlineState.statusText = '合言葉を決めて「ルームをつくる」か、公開ルーム・合言葉から参加してください。';

    var modal = $('online-modal');
    if (modal.classList.contains('hidden') || !this._prevOnlineFocus) {
      this._prevOnlineFocus = document.activeElement;
    }
    this._renderOnlineBody();
    modal.classList.remove('hidden');
    this._startRecentRoomsPolling();
    this._refreshRecentRooms();

    $('btn-online-close').onclick = function () {
      self.closeOnlineModal(true);
    };

    if (this._onlineKeyHandler) window.removeEventListener('keydown', this._onlineKeyHandler, true);
    this._onlineKeyHandler = function (e) {
      if (e.key === 'Tab') {
        self._trapTab(e, modal);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        self.closeOnlineModal(true);
      }
    };
    window.addEventListener('keydown', this._onlineKeyHandler, true);
    this._focusFirstIn(modal, '#online-name-input:not([disabled])');
  };

  UIManager.prototype.closeOnlineModal = function (shouldDisconnect) {
    this._recentFetchSeq = (this._recentFetchSeq || 0) + 1;
    this._stopRecentRoomsPolling();
    if (Momo.Network && Momo.Network.RoomDirectory && typeof Momo.Network.RoomDirectory.closeQueryClient === 'function') {
      Momo.Network.RoomDirectory.closeQueryClient();
    }
    $('online-modal').classList.add('hidden');
    if (this._onlineKeyHandler) {
      window.removeEventListener('keydown', this._onlineKeyHandler, true);
      this._onlineKeyHandler = null;
    }
    var prev = this._prevOnlineFocus;
    this._prevOnlineFocus = null;
    if (prev && typeof prev.focus === 'function' && document.body.contains(prev) && !prev.disabled) {
      try { prev.focus(); } catch (err) { /* ignore */ }
    }
    if (shouldDisconnect && this._onlineState.callbacks && this._onlineState.callbacks.onCancel) {
      this._onlineState.callbacks.onCancel();
    }
    if (this.activeScreen === 'online') {
      this.activeScreen = 'title';
    }
  };

  /* ---------- Focus management helpers (modal focus trap) ---------- */
  UIManager.prototype._getFocusable = function (container) {
    if (!container) return [];
    var nodes = container.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    var out = [];
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n.disabled || n.getAttribute('aria-hidden') === 'true') continue;
      if (n.type === 'hidden') continue;
      if (n.offsetWidth === 0 && n.offsetHeight === 0 && n.getClientRects().length === 0) continue;
      out.push(n);
    }
    return out;
  };

  UIManager.prototype._focusFirstIn = function (container, preferSelector) {
    var target = null;
    if (preferSelector) target = container.querySelector(preferSelector);
    if (!target) {
      var list = this._getFocusable(container);
      target = list.length ? list[0] : null;
    }
    if (target && typeof target.focus === 'function') {
      try { target.focus(); } catch (err) { /* ignore */ }
    }
    return target;
  };

  UIManager.prototype._trapTab = function (e, container) {
    if (!container || container.classList.contains('hidden')) return;
    var list = this._getFocusable(container);
    if (!list.length) {
      e.preventDefault();
      return;
    }
    var first = list[0];
    var last = list[list.length - 1];
    var active = document.activeElement;
    if (!container.contains(active)) {
      e.preventDefault();
      first.focus();
      return;
    }
    if (e.shiftKey && active === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  };

  UIManager.prototype._restoreBodyFocus = function (body, prevId, modalEl) {
    if (!body) return;
    var target = prevId ? document.getElementById(prevId) : null;
    if (target && body.contains(target) && !target.disabled) {
      try { target.focus(); } catch (err) { /* ignore */ }
      return;
    }
    if (prevId && modalEl && !modalEl.classList.contains('hidden')) {
      this._focusFirstIn(modalEl);
    }
  };

  UIManager.prototype.updateOnlineLobby = function (patch) {
    if (!this._onlineState || !patch) return;
    if (patch.statusText !== undefined) this._onlineState.statusText = patch.statusText;
    if (patch.members !== undefined) this._onlineState.members = patch.members;
    if (patch.connecting !== undefined) this._onlineState.connecting = !!patch.connecting;
    if (patch.connected !== undefined) this._onlineState.connected = patch.connected;
    if (patch.isHost !== undefined) this._onlineState.isHost = patch.isHost;
    if (patch.mode !== undefined) this._onlineState.mode = patch.mode;
    if (patch.years !== undefined) this._onlineState.years = patch.years;
    if (patch.startMoney !== undefined) this._onlineState.startMoney = patch.startMoney;
    if (patch.playerCount !== undefined) this._onlineState.playerCount = patch.playerCount;
    if (patch.saveSlotIdx !== undefined) this._onlineState.saveSlotIdx = clampSaveSlotIdx(patch.saveSlotIdx);
    if (patch.passphrase !== undefined) this._onlineState.passphrase = String(patch.passphrase || '');
    if (patch.playerName !== undefined) this._onlineState.playerName = String(patch.playerName || '');
    if (patch.continueMode !== undefined) this._onlineState.continueMode = !!patch.continueMode;
    if (patch.continueSlots !== undefined) this._onlineState.continueSlots = Array.isArray(patch.continueSlots) ? patch.continueSlots : [];
    if (patch.continueSaveMeta !== undefined) this._onlineState.continueSaveMeta = patch.continueSaveMeta || null;
    if (patch.continueCanStart !== undefined) this._onlineState.continueCanStart = !!patch.continueCanStart;
    if (patch.myClaimedSlotIdx !== undefined) this._onlineState.myClaimedSlotIdx = (typeof patch.myClaimedSlotIdx === 'number' ? patch.myClaimedSlotIdx : -1);
    if (patch.myPeerId !== undefined) this._onlineState.myPeerId = String(patch.myPeerId || '');
    if (patch.transportLabel !== undefined) this._onlineState.transportLabel = String(patch.transportLabel || '');
    if (this._onlineState.connected) {
      this._recentFetchSeq = (this._recentFetchSeq || 0) + 1;
      this._stopRecentRoomsPolling();
      if (Momo.Network && Momo.Network.RoomDirectory && typeof Momo.Network.RoomDirectory.closeQueryClient === 'function') {
        Momo.Network.RoomDirectory.closeQueryClient();
      }
    }
    if (!$('online-modal').classList.contains('hidden')) {
      this._renderOnlineBody();
      if (!this._onlineState.connected) {
        this._startRecentRoomsPolling();
      }
    }
  };

  UIManager.prototype._formatRelativeAge = function (ts) {
    if (typeof ts !== 'number' || !ts) return 'たった今';
    var diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (diffSec < 60) return 'たった今';
    var mins = Math.floor(diffSec / 60);
    if (mins < 60) return mins + '分前';
    return Math.floor(mins / 60) + '時間前';
  };

  UIManager.prototype._renderRecentRoomsInnerHtml = function () {
    var st = this._onlineState || {};
    var rooms = Array.isArray(st.recentRooms) ? st.recentRooms : [];
    var bodyHtml = '';
    if (st.recentRoomsLoading && !rooms.length) {
      bodyHtml = '<div class="recent-rooms-empty">公開ルームを検索中…</div>';
    } else if (!rooms.length) {
      bodyHtml = '<div class="recent-rooms-empty">公開中の部屋はありません。合言葉で作成するとここに表示されます。</div>';
    } else {
      bodyHtml = '<ul class="recent-room-list">';
      for (var i = 0; i < rooms.length; i++) {
        var r = rooms[i];
        var ruleText = (r.mode === 'classic') ? ((r.years || 10) + '年') : '3年決戦！';
        var maxCap = (Momo.Config && Momo.Config.MAX_PLAYERS) || 8;
        var maxP = Math.max(2, Math.min(maxCap, parseInt(r.maxPlayers, 10) || 4));
        var memC = Math.max(1, parseInt(r.memberCount, 10) || 1);
        var isFull = memC >= maxP;
        var isDisabled = !!(r.started || isFull || st.connecting);
        var stateBadge = r.started
          ? '<span class="recent-room-state-tag">対局中</span>'
          : (isFull ? '<span class="recent-room-state-tag">満員</span>' : '');
        bodyHtml +=
          '<li class="recent-room-item">' +
            '<div class="recent-room-meta">' +
              '<div class="recent-room-host">' + escapeHtml(r.hostName || 'ホスト社長') + 'の部屋</div>' +
              '<div class="recent-room-tags">' +
                '<span class="recent-room-rule">' + escapeHtml(ruleText) + '</span>' +
                '<span class="recent-room-seats">' + memC + '/' + maxP + '人</span>' +
                '<span class="recent-room-age">' + escapeHtml(this._formatRelativeAge(r.updatedAt)) + '</span>' +
                stateBadge +
              '</div>' +
            '</div>' +
            '<button type="button" class="btn-action-primary recent-room-join-btn" data-join-passphrase="' + escapeHtml(r.passphrase || '') + '"' + (isDisabled ? ' disabled' : '') + '>参加する</button>' +
          '</li>';
      }
      bodyHtml += '</ul>';
    }
    return (
      '<div class="recent-rooms-header">' +
        '<span class="recent-rooms-title">最近できた部屋（合言葉なしで参加OK）</span>' +
        '<button type="button" id="btn-online-refresh-rooms" class="btn-recent-refresh">更新</button>' +
      '</div>' +
      bodyHtml
    );
  };

  UIManager.prototype._bindRecentRoomsEvents = function () {
    var self = this;
    var st = this._onlineState;
    var refreshBtn = $('btn-online-refresh-rooms');
    if (refreshBtn) {
      refreshBtn.onclick = function () {
        self._refreshRecentRooms();
      };
    }
    var box = $('online-recent-rooms');
    if (!box) return;
    var joinBtns = box.querySelectorAll('.recent-room-join-btn');
    for (var i = 0; i < joinBtns.length; i++) {
      joinBtns[i].onclick = function () {
        if (this.disabled || st.connecting) return;
        var pass = String(this.getAttribute('data-join-passphrase') || '').trim();
        if (!pass) return;
        var nameIn = $('online-name-input');
        var passIn = $('online-pass-input');
        if (nameIn) st.playerName = nameIn.value;
        st.passphrase = pass;
        if (passIn) passIn.value = pass;
        if (st.callbacks && st.callbacks.onJoinRoom) {
          st.callbacks.onJoinRoom(pass, String(st.playerName || '').trim() || 'ゲスト社長');
        }
      };
    }
  };

  UIManager.prototype._renderRecentRoomsOnly = function () {
    var box = $('online-recent-rooms');
    if (!box) return;
    box.innerHTML = this._renderRecentRoomsInnerHtml();
    this._bindRecentRoomsEvents();
  };

  UIManager.prototype._refreshRecentRooms = function () {
    var self = this;
    var st = this._onlineState;
    var modal = $('online-modal');
    if (!st || st.connected || !modal || modal.classList.contains('hidden')) {
      return Promise.resolve([]);
    }
    var dir = Momo.Network && Momo.Network.RoomDirectory;
    if (!dir || typeof dir.fetchRecentRooms !== 'function') {
      return Promise.resolve([]);
    }
    var seq = (this._recentFetchSeq = (this._recentFetchSeq || 0) + 1);
    st.recentRoomsLoading = true;
    this._renderRecentRoomsOnly();
    return dir.fetchRecentRooms(2500).then(function (rooms) {
      if (seq !== self._recentFetchSeq) return rooms || [];
      st.recentRoomsLoading = false;
      st.recentRooms = Array.isArray(rooms) ? rooms : [];
      var m = $('online-modal');
      if (m && !m.classList.contains('hidden') && !st.connected) {
        self._renderRecentRoomsOnly();
      }
      return st.recentRooms;
    }, function () {
      if (seq !== self._recentFetchSeq) return [];
      st.recentRoomsLoading = false;
      var m = $('online-modal');
      if (m && !m.classList.contains('hidden') && !st.connected) {
        self._renderRecentRoomsOnly();
      }
      return [];
    });
  };

  UIManager.prototype._startRecentRoomsPolling = function () {
    var self = this;
    this._stopRecentRoomsPolling();
    this._onlinePollTimer = setInterval(function () {
      var modal = $('online-modal');
      if (!modal || modal.classList.contains('hidden') || !self._onlineState || self._onlineState.connected) {
        self._stopRecentRoomsPolling();
        return;
      }
      self._refreshRecentRooms();
    }, 8000);
  };

  UIManager.prototype._stopRecentRoomsPolling = function () {
    if (this._onlinePollTimer) {
      clearInterval(this._onlinePollTimer);
      this._onlinePollTimer = null;
    }
  };

  UIManager.prototype._renderOnlineContinueHtml = function () {
    var st = this._onlineState;
    var meta = st.continueSaveMeta || null;
    var metaName = meta && meta.name ? meta.name : '未選択';
    var metaSummary = meta && meta.summary ? meta.summary : '下のセーブ一覧からセーブデータを選んでください';
    var selectedBy = meta && meta.selectedByName ? (' ／ 選択者: ' + meta.selectedByName) : '';

    var slots = Array.isArray(st.continueSlots) ? st.continueSlots : [];
    var slotsHtml = '';
    if (!slots.length) {
      slotsHtml = '<div class="recent-rooms-empty">セーブデータを読み込むと参加社長一覧が表示されます。</div>';
    } else {
      slotsHtml = '<div class="cont-slots-list">';
      for (var i = 0; i < slots.length; i++) {
        var s = slots[i] || {};
        var slotIdx = (typeof s.idx === 'number') ? s.idx : i;
        var colObj = Momo.Config.PLAYER_COLORS[slotIdx] || Momo.Config.PLAYER_COLORS[0];
        var dotColor = s.colorHex || colObj.hex;
        var claimType = s.claimType || 'none';
        var isSelfClaimed = (claimType === 'human') && (
          (st.myPeerId && s.claimedByPeerId === st.myPeerId) ||
          (typeof st.myClaimedSlotIdx === 'number' && st.myClaimedSlotIdx >= 0 && slotIdx === st.myClaimedSlotIdx)
        );
        var claimedByOther = (claimType === 'human' && !isSelfClaimed);
        var isCpu = (claimType === 'cpu');
        var assignLabel = claimType === 'human'
          ? ('人間: ' + (s.claimedByName || '参加済み'))
          : (isCpu ? 'CPU担当' : '未決定');
        var assignClass = claimType === 'human' ? 'is-human' : (isCpu ? 'is-cpu' : 'is-none');
        var moneyHtml = (typeof s.money === 'number')
          ? '<span class="cont-slot-money">' + escapeHtml(formatMoney(s.money)) + '</span>'
          : '';
        var actionsHtml = isSelfClaimed
          ? '<button type="button" class="btn-action-secondary cont-slot-btn" data-cont-unclaim="' + slotIdx + '">参加を取り消す</button>'
          : '<button type="button" class="btn-action-primary cont-slot-btn" data-cont-claim="' + slotIdx + '"' + (claimedByOther ? ' disabled' : '') + '>参加する</button>' +
            '<button type="button" class="btn-action-secondary cont-slot-btn" data-cont-cpu="' + slotIdx + '"' + (isCpu ? ' disabled' : '') + '>CPUにする</button>';

        slotsHtml +=
          '<div class="cont-slot-row' + (isSelfClaimed ? ' is-self-slot' : '') + '">' +
            '<div class="cont-slot-left">' +
              '<span class="mini-dot" style="display:inline-block;background:' + escapeHtml(dotColor) + ';flex-shrink:0;"></span>' +
              '<span class="cont-slot-name">' + escapeHtml(s.name || ('プレイヤー' + (slotIdx + 1))) + '社長</span>' +
              moneyHtml +
            '</div>' +
            '<div class="cont-slot-right">' +
              '<span class="cont-assign-pill ' + assignClass + '">' + escapeHtml(assignLabel) + '</span>' +
              actionsHtml +
            '</div>' +
          '</div>';
      }
      slotsHtml += '</div>';
    }

    var rawSaves = (Momo.Network && typeof Momo.Network.listOnlineSaves === 'function')
      ? Momo.Network.listOnlineSaves()
      : [];
    var normSaves = normalizeSaveSlots(rawSaves, 'スロット ');
    var savesHtml = '<div class="cont-saves-list">';
    for (var svIdx = 0; svIdx < 5; svIdx++) {
      var sv = normSaves[svIdx];
      var isEmpty = sv.isEmpty;
      var svName = sv.name;
      var svSummary = isEmpty
        ? '空きスロット'
        : (sv.summary + (sv.savedAtText ? (' ／ ' + sv.savedAtText) : ''));
      var isPicked = !!(meta && meta.slotIdx === svIdx && (!meta.ownerPeerId || !st.myPeerId || meta.ownerPeerId === st.myPeerId));
      savesHtml +=
        '<div class="cont-save-row' + (isEmpty ? ' is-empty' : '') + (isPicked ? ' is-selected' : '') + '" data-save-row-idx="' + svIdx + '">' +
          '<div class="cont-save-top">' +
            '<span class="cont-save-idx">#' + (svIdx + 1) + '</span>' +
            '<input type="text" id="cont-save-name-' + svIdx + '" class="text-input cont-save-name-input" maxlength="24" data-save-name-idx="' + svIdx + '" value="' + escapeHtml(svName) + '" aria-label="スロット' + (svIdx + 1) + 'の名前">' +
            '<button type="button" class="btn-action-secondary cont-save-btn" data-save-rename-idx="' + svIdx + '">名前保存</button>' +
          '</div>' +
          '<div class="cont-save-bottom">' +
            '<span class="cont-save-summary">' + escapeHtml(svSummary) + '</span>' +
            '<div class="cont-save-actions">' +
              '<button type="button" class="btn-action-primary cont-save-btn" data-save-pick-idx="' + svIdx + '"' + (isEmpty ? ' disabled' : '') + '>このセーブを選ぶ</button>' +
              '<button type="button" class="btn-action-secondary btn-save-delete cont-save-btn" data-save-delete-idx="' + svIdx + '"' + (isEmpty ? ' disabled' : '') + '>削除</button>' +
            '</div>' +
          '</div>' +
        '</div>';
    }
    savesHtml += '</div>';

    return (
      '<div class="online-continue-banner">' +
        '<div class="online-continue-banner-title">オンラインつづきから ロビー</div>' +
        '<div class="online-continue-banner-meta">' +
          '<span>選択中のセーブ: <strong>' + escapeHtml(metaName) + '</strong></span>' +
          '<span>' + escapeHtml(metaSummary + selectedBy) + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="online-continue-section-title">参加社長の割り当て（全員が人間またはCPUでスタート可能）</div>' +
      slotsHtml +
      '<div class="online-continue-section-title">セーブデータを選択（このPCに5個保存・名前変更可）</div>' +
      savesHtml
    );
  };

  UIManager.prototype._bindOnlineContinueEvents = function (body) {
    var self = this;
    var st = this._onlineState;
    if (!body) return;
    body.querySelectorAll('[data-cont-claim]').forEach(function (btn) {
      btn.onclick = function () {
        if (btn.disabled) return;
        var idx = parseInt(btn.getAttribute('data-cont-claim'), 10);
        if (st.callbacks && typeof st.callbacks.onContinueClaimSlot === 'function') {
          st.callbacks.onContinueClaimSlot(idx);
        }
      };
    });
    body.querySelectorAll('[data-cont-unclaim]').forEach(function (btn) {
      btn.onclick = function () {
        var idx = parseInt(btn.getAttribute('data-cont-unclaim'), 10);
        if (st.callbacks && typeof st.callbacks.onContinueUnclaimSlot === 'function') {
          st.callbacks.onContinueUnclaimSlot(idx);
        }
      };
    });
    body.querySelectorAll('[data-cont-cpu]').forEach(function (btn) {
      btn.onclick = function () {
        if (btn.disabled) return;
        var idx = parseInt(btn.getAttribute('data-cont-cpu'), 10);
        if (st.callbacks && typeof st.callbacks.onContinueSetSlotCpu === 'function') {
          st.callbacks.onContinueSetSlotCpu(idx);
        }
      };
    });
    body.querySelectorAll('[data-save-pick-idx]').forEach(function (btn) {
      btn.onclick = function () {
        if (btn.disabled) return;
        var sIdx = parseInt(btn.getAttribute('data-save-pick-idx'), 10);
        if (st.callbacks && typeof st.callbacks.onContinueSelectLocalSave === 'function') {
          st.callbacks.onContinueSelectLocalSave(sIdx);
        }
      };
    });
    body.querySelectorAll('[data-save-row-idx]').forEach(function (row) {
      row.onclick = function (e) {
        if (row.classList.contains('is-empty')) return;
        if (e && e.target && e.target.closest && e.target.closest('input, button')) return;
        var sIdx = parseInt(row.getAttribute('data-save-row-idx'), 10);
        if (st.callbacks && typeof st.callbacks.onContinueSelectLocalSave === 'function') {
          st.callbacks.onContinueSelectLocalSave(sIdx);
        }
      };
    });
    body.querySelectorAll('[data-save-delete-idx]').forEach(function (btn) {
      btn.onclick = function () {
        if (btn.disabled) return;
        var sIdx = parseInt(btn.getAttribute('data-save-delete-idx'), 10);
        if (st.callbacks && typeof st.callbacks.onContinueDeleteLocalSave === 'function') {
          st.callbacks.onContinueDeleteLocalSave(sIdx);
        } else if (Momo.Network && typeof Momo.Network.clearOnlineSaveSlot === 'function') {
          Momo.Network.clearOnlineSaveSlot(sIdx);
          self.showToast('スロット#' + (sIdx + 1) + ' のセーブを削除しました');
          self._renderOnlineBody();
        }
      };
    });
    body.querySelectorAll('[data-save-rename-idx]').forEach(function (btn) {
      btn.onclick = function () {
        var sIdx = parseInt(btn.getAttribute('data-save-rename-idx'), 10);
        var nameInput = body.querySelector('[data-save-name-idx="' + sIdx + '"]');
        var newName = nameInput ? String(nameInput.value || '').trim() : '';
        if (!newName) {
          self.showToast('セーブ名を入力してください');
          return;
        }
        if (st.callbacks && typeof st.callbacks.onContinueRenameLocalSave === 'function') {
          st.callbacks.onContinueRenameLocalSave(sIdx, newName);
        } else if (Momo.Network && typeof Momo.Network.renameOnlineSlot === 'function') {
          Momo.Network.renameOnlineSlot(sIdx, newName);
          self.showToast('セーブ名「' + newName + '」を保存しました');
          self._renderOnlineBody();
        }
      };
    });
    var startContBtn = $('btn-online-continue-start');
    if (startContBtn) {
      startContBtn.onclick = function () {
        if (startContBtn.disabled || !st.continueCanStart) return;
        if (st.callbacks && typeof st.callbacks.onContinueStart === 'function') {
          st.callbacks.onContinueStart();
        }
      };
    }
  };

  UIManager.prototype._renderOnlineBody = function () {
    var self = this;
    var st = this._onlineState;
    var body = $('online-body');
    if (!body) return;

    var curNameIn = $('online-name-input');
    var curPassIn = $('online-pass-input');
    if (curNameIn) st.playerName = curNameIn.value;
    if (curPassIn) st.passphrase = curPassIn.value;
    var curPubCb = $('online-public-checkbox');
    if (curPubCb) st.isPublic = !!curPubCb.checked;

    var membersHtml = '';
    if (st.members && st.members.length > 0) {
      membersHtml = '<ul class="lobby-member-list">';
      for (var i = 0; i < st.members.length; i++) {
        var m = st.members[i];
        var col = Momo.Config.PLAYER_COLORS[m.slotIdx] || Momo.Config.PLAYER_COLORS[0];
        membersHtml +=
          '<li class="lobby-member-item">' +
            '<span><span class="mini-dot" style="display:inline-block;background:' + col.hex + ';vertical-align:middle;margin-right:6px;"></span>' +
            (m.slotIdx + 1) + 'P: ' + escapeHtml(m.name) + '</span>' +
            (st.isHost && !m.isHost && m.connected !== false
              ? '<button type="button" class="online-kick-button" data-kick-slot="'+m.slotIdx+'" aria-label="'+escapeHtml(m.name)+'を退出させる">退出</button>'
              : '') +
            '<span class="tag-pill">' + (m.isHost ? 'ホスト' : 'ゲスト') + (m.connected === false ? ' (切断)' : '') + '</span>' +
          '</li>';
      }
      membersHtml += '</ul>';
    } else {
      membersHtml = '<div style="font-size:13px;color:#6b5847;">まだルームに入室していません。</div>';
    }

    var prevFocusId = (document.activeElement && body.contains(document.activeElement)) ? document.activeElement.id : '';

    var maxP = (Momo.Config && Momo.Config.MAX_PLAYERS) || 8;
    var countOptionsHtml = '';
    for (var pc = 2; pc <= maxP; pc++) {
      countOptionsHtml += '<option value="' + pc + '"' + ((st.playerCount || 4) === pc ? ' selected' : '') + '>' + pc + '人</option>';
    }
    var startMoneyOku = Math.max(1, Math.min(100000, Math.round((st.startMoney || 10000) / 10000)));
    if (st.mode === 'classic' && (!st.startMoney || st.startMoney < 10000)) {
      st.startMoney = startMoneyOku * 10000;
    }
    var startMoneyPreview = formatMoney(startMoneyOku * 10000);
    var rejoinModalHtml = (!st.connected && this._onlineRejoinInfo && this._onlineRejoinInfo.passphrase)
      ? '<div id="online-rejoin-banner-modal" class="online-rejoin-banner">' +
          '<span class="online-rejoin-text">前回の部屋「' + escapeHtml(this._onlineRejoinInfo.passphrase) + '」へ復帰できます</span>' +
          '<button type="button" id="btn-online-rejoin-modal" class="btn-online-rejoin">前回の部屋へ再参加</button>' +
        '</div>'
      : '';
    var continueModalHtml = (!st.connected && this._onlineContinueInfo && this._onlineContinueInfo.available)
      ? '<button type="button" id="btn-online-continue-modal" class="btn-action-primary" style="background:linear-gradient(180deg,#38bdf8,#0284c7);border-color:#075985;box-shadow:0 3px 0 #075985;">オンラインつづきから（ホスト再開）</button>'
      : '';

    var connectedMiddleHtml = '';
    if (!st.connected) {
      connectedMiddleHtml =
        '<label class="online-public-toggle" for="online-public-checkbox">' +
          '<input type="checkbox" id="online-public-checkbox"' + (st.isPublic !== false ? ' checked' : '') + '>' +
          '<span>最近できた部屋一覧に公開する</span>' +
        '</label>' +
        '<div class="online-action-grid">' +
          '<button type="button" id="btn-online-host" class="btn-action-primary"' + (st.connecting ? ' disabled' : '') + '>ルームをつくる（ホスト）</button>' +
          '<button type="button" id="btn-online-join" class="btn-action-secondary"' + (st.connecting ? ' disabled' : '') + '>ルームにはいる（ゲスト）</button>' +
          continueModalHtml +
        '</div>' +
        '<div id="online-recent-rooms">' + self._renderRecentRoomsInnerHtml() + '</div>';
    } else if (st.continueMode) {
      connectedMiddleHtml = self._renderOnlineContinueHtml();
    } else {
      var rawOnlineSaves = (Momo.Network && typeof Momo.Network.listOnlineSaves === 'function')
        ? Momo.Network.listOnlineSaves()
        : [];
      var onlineSaveSlots = normalizeSaveSlots(rawOnlineSaves, 'スロット');
      var activeOnlineSlot = clampSaveSlotIdx(st.saveSlotIdx);
      st.saveSlotIdx = activeOnlineSlot;
      var onlineSaveBtnsHtml = '';
      for (var osi = 0; osi < 5; osi++) {
        var osv = onlineSaveSlots[osi];
        var isOsAct = osi === activeOnlineSlot;
        var osSub = osv.isEmpty ? '空き' : (osv.year + '年' + osv.month + '月');
        var osTitle = osv.isEmpty ? '空きスロット' : (osv.name + '（' + osv.summary + '）');
        onlineSaveBtnsHtml +=
          '<button type="button" id="btn-online-save-slot-' + osi + '" class="online-save-slot-btn' + (isOsAct ? ' active' : '') + (osv.isEmpty ? ' is-empty' : '') + '"' +
            ' data-online-save-slot="' + osi + '" aria-pressed="' + (isOsAct ? 'true' : 'false') + '" title="' + escapeHtml(osTitle) + '"' + (!st.isHost ? ' disabled' : '') + '>' +
            '<span class="save-slot-num">' + (osi + 1) + '枠</span>' +
            '<span class="save-slot-sub">' + escapeHtml(osSub) + '</span>' +
          '</button>';
      }
      connectedMiddleHtml =
        '<div class="online-form-grid online-rule-grid">' +
          '<div class="field-group"><label for="online-mode-select">対戦ルール（ホスト設定）</label>' +
            '<select id="online-mode-select" class="slot-cpu-select"' + (!st.isHost ? ' disabled' : '') + '>' +
              '<option value="battle3"' + (st.mode === 'battle3' ? ' selected' : '') + '>3年決戦！ (初期1億円・収益2倍)</option>' +
              '<option value="classic"' + (st.mode === 'classic' ? ' selected' : '') + '>いつもの桃鉄 (年数・開始金額選択)</option>' +
            '</select>' +
          '</div>' +
          '<div class="field-group"><label for="online-years-input">年数</label>' +
            '<input id="online-years-input" type="number" min="1" max="100" class="text-input" value="' + st.years + '"' + ((!st.isHost || st.mode === 'battle3') ? ' disabled' : '') + '>' +
          '</div>' +
          (st.mode === 'classic'
            ? '<div class="field-group"><label for="online-start-money-oku">開始金額</label>' +
                '<div class="online-money-input-wrap">' +
                  '<input id="online-start-money-oku" type="number" min="1" max="100000" step="1" class="text-input online-money-input" value="' + startMoneyOku + '"' + (!st.isHost ? ' disabled' : '') + '>' +
                  '<span class="online-money-unit">億円</span>' +
                '</div>' +
                '<div id="online-start-money-preview" class="online-money-preview">（' + escapeHtml(startMoneyPreview) + '）</div>' +
              '</div>'
            : '') +
          '<div class="field-group"><label for="online-count-select">対戦人数</label>' +
            '<select id="online-count-select" class="slot-cpu-select"' + (!st.isHost ? ' disabled' : '') + '>' +
              countOptionsHtml +
            '</select>' +
          '</div>' +
        '</div>' +
        '<div class="online-save-slot-section">' +
          '<span class="online-save-slot-label">オートセーブ保存先（ホスト 1〜5枠）</span>' +
          '<div id="online-save-slots-group" class="online-save-slots-grid" role="group" aria-label="オートセーブ保存先（ホスト 1〜5枠）">' + onlineSaveBtnsHtml + '</div>' +
        '</div>';
    }

    var startButtonHtml = '';
    if (st.connected && st.isHost) {
      if (st.continueMode) {
        startButtonHtml = '<button type="button" id="btn-online-continue-start" class="btn-start-cta" style="font-size:16px;padding:10px 22px;"' + (st.continueCanStart ? '' : ' disabled') + '>スタート</button>';
      } else {
        startButtonHtml = '<button type="button" id="btn-online-start" class="btn-start-cta" style="font-size:16px;padding:10px 22px;">このメンバーで出発進行！</button>';
      }
    }

    var transportBadgeText = st.connected ? 'P2P接続中（PeerJS）' : 'ブラウザ同士で直接対戦（PeerJS）';
    var transportBadgeStyle = 'background:#e0f2fe;color:#0369a1;border:1px solid #38bdf8;';

    body.innerHTML =
      '<div class="online-info-note">' +
        '<div><strong>合言葉ルーム対戦:</strong> ' +
        '同じ「合言葉」を入力するか、公開ルームの「参加する」だけで離れた友達と最大' + maxP + '人まで対戦できます（空き枠はCPUが担当します）。</div>' +
        '<div id="online-transport-badge" class="online-transport-badge" style="display:inline-block;margin-top:6px;padding:3px 10px;border-radius:999px;font-size:12px;font-weight:800;' + transportBadgeStyle + '">' +
          escapeHtml(transportBadgeText) +
        '</div>' +
      '</div>' +
      rejoinModalHtml +
      '<div class="online-form-grid">' +
        '<div class="field-group">' +
          '<label for="online-name-input">あなたの社長名</label>' +
          '<input id="online-name-input" class="text-input" maxlength="12" value="' + escapeHtml(st.playerName) + '" ' + (st.connected ? 'disabled' : '') + '>' +
        '</div>' +
        '<div class="field-group">' +
          '<label for="online-pass-input">合言葉（ひらがな・英数字OK / 空なら自動生成）</label>' +
          '<input id="online-pass-input" class="text-input" maxlength="24" value="' + escapeHtml(st.passphrase) + '" placeholder="例: ももてつ2026" ' + (st.connected ? 'disabled' : '') + '>' +
        '</div>' +
      '</div>' +
      connectedMiddleHtml +
      '<div class="online-status-box" role="status" aria-live="polite">' + escapeHtml(st.statusText) + '</div>' +
      '<div><strong>参加メンバー（最大' + maxP + '人）</strong></div>' +
      membersHtml +
      '<div class="online-action-row" style="justify-content:space-between;margin-top:6px;">' +
        '<button type="button" id="btn-online-cancel" class="btn-action-secondary">もどる</button>' +
        startButtonHtml +
      '</div>';

    this._restoreBodyFocus(body, prevFocusId, $('online-modal'));

    var rejoinModalBtn = $('btn-online-rejoin-modal');
    if (rejoinModalBtn && this._onlineRejoinInfo) {
      rejoinModalBtn.onclick = function () {
        var rInfo = self._onlineRejoinInfo;
        if (rInfo && typeof rInfo._onRejoin === 'function') rInfo._onRejoin(rInfo);
      };
    }
    var contModalBtn = $('btn-online-continue-modal');
    if (contModalBtn && this._onlineContinueInfo) {
      contModalBtn.onclick = function () {
        if (nameIn) st.playerName = nameIn.value;
        if (passIn) st.passphrase = passIn.value;
        if (pubCb) st.isPublic = !!pubCb.checked;
        if (st.callbacks && typeof st.callbacks.onOnlineContinue === 'function') st.callbacks.onOnlineContinue();
        else if (typeof self._onlineContinueInfo.onClick === 'function') self._onlineContinueInfo.onClick();
      };
    }

    var nameIn = $('online-name-input');
    var passIn = $('online-pass-input');
    var pubCb = $('online-public-checkbox');
    if (nameIn) nameIn.oninput = function (e) { st.playerName = e.target.value; };
    if (passIn) passIn.oninput = function (e) { st.passphrase = e.target.value; };
    if (pubCb) pubCb.onchange = function (e) { st.isPublic = !!e.target.checked; };

    this._bindRecentRoomsEvents();
    if (st.connected && st.continueMode) {
      this._bindOnlineContinueEvents(body);
    }
    body.querySelectorAll('[data-kick-slot]').forEach(function (button) {
      button.onclick = function () {
        if (st.isHost && st.callbacks.onKick) st.callbacks.onKick(Number(button.dataset.kickSlot));
      };
    });

    var hostBtn = $('btn-online-host');
    if (hostBtn) {
      hostBtn.onclick = function () {
        if (nameIn) st.playerName = nameIn.value;
        if (passIn) st.passphrase = passIn.value;
        if (pubCb) st.isPublic = !!pubCb.checked;
        var pass = String(st.passphrase || '').trim();
        if (!pass) {
          pass = 'もも' + (1000 + Math.floor(Math.random() * 9000));
          st.passphrase = pass;
          if (passIn) passIn.value = pass;
        }
        if (st.callbacks && st.callbacks.onCreateRoom) {
          st.callbacks.onCreateRoom(pass, String(st.playerName || '').trim() || 'ホスト社長', st.isPublic !== false);
        }
      };
    }

    var joinBtn = $('btn-online-join');
    if (joinBtn) {
      joinBtn.onclick = function () {
        if (nameIn) st.playerName = nameIn.value;
        if (passIn) st.passphrase = passIn.value;
        if (!String(st.passphrase || '').trim()) {
          self.showToast('合言葉を入力してください！');
          return;
        }
        if (st.callbacks && st.callbacks.onJoinRoom) {
          st.callbacks.onJoinRoom(String(st.passphrase).trim(), String(st.playerName || '').trim() || 'ゲスト社長');
        }
      };
    }

    function notifyLobbyConfig() {
      var maxPlayers = (Momo.Config && Momo.Config.MAX_PLAYERS) || 8;
      if (st.callbacks && st.callbacks.onLobbyConfigChange) {
        st.callbacks.onLobbyConfigChange({
          mode: st.mode,
          years: st.mode === 'battle3' ? 3 : st.years,
          startMoney: st.mode === 'classic' ? Math.max(10000, st.startMoney || 10000) : 10000,
          playerCount: Math.max(2, Math.min(maxPlayers, st.playerCount || 4)),
          saveSlotIdx: clampSaveSlotIdx(st.saveSlotIdx)
        });
      }
    }

    var onlineSaveBtns = body.querySelectorAll('[data-online-save-slot]');
    for (var osb = 0; osb < onlineSaveBtns.length; osb++) {
      onlineSaveBtns[osb].onclick = function (e) {
        if (!st.isHost || e.currentTarget.disabled) return;
        st.saveSlotIdx = clampSaveSlotIdx(e.currentTarget.getAttribute('data-online-save-slot'));
        self._renderOnlineBody();
        notifyLobbyConfig();
      };
    }

    var modeSel = $('online-mode-select');
    if (modeSel) {
      modeSel.onchange = function (e) {
        st.mode = e.target.value;
        if (st.mode === 'battle3') {
          st.years = 3;
        } else {
          if (st.years === 3) st.years = 10;
          if (!st.startMoney || st.startMoney < 10000) st.startMoney = 10000;
        }
        self._renderOnlineBody();
        notifyLobbyConfig();
      };
    }

    var yearsIn = $('online-years-input');
    if (yearsIn) {
      yearsIn.oninput = function (e) {
        st.years = Math.max(1, Math.min(100, parseInt(e.target.value, 10) || 10));
        notifyLobbyConfig();
      };
    }

    var startMoneyIn = $('online-start-money-oku');
    if (startMoneyIn) {
      var applyStartMoneyOku = function (clampInput) {
        var raw = parseInt(startMoneyIn.value, 10);
        if (!isFinite(raw) || raw < 1) raw = 1;
        if (raw > 100000) raw = 100000;
        if (clampInput) startMoneyIn.value = String(raw);
        st.startMoney = raw * 10000;
        var prevEl = $('online-start-money-preview');
        if (prevEl) prevEl.textContent = '（' + formatMoney(st.startMoney) + '）';
        notifyLobbyConfig();
      };
      startMoneyIn.oninput = function () { applyStartMoneyOku(false); };
      startMoneyIn.onchange = function () { applyStartMoneyOku(true); };
    }

    var countSel = $('online-count-select');
    if (countSel) {
      countSel.onchange = function (e) {
        var maxPlayers = (Momo.Config && Momo.Config.MAX_PLAYERS) || 8;
        st.playerCount = Math.max(2, Math.min(maxPlayers, parseInt(e.target.value, 10) || 4));
        notifyLobbyConfig();
      };
    }

    var startEl = $('btn-online-start');
    if (startEl) {
      startEl.onclick = function () {
        var maxPlayers = (Momo.Config && Momo.Config.MAX_PLAYERS) || 8;
        if (st.callbacks && st.callbacks.onStartOnline) {
          st.callbacks.onStartOnline({
            mode: st.mode,
            totalYears: st.mode === 'battle3' ? 3 : st.years,
            startMoney: st.mode === 'classic' ? Math.max(10000, st.startMoney || 10000) : 10000,
            playerCount: Math.max(2, Math.min(maxPlayers, st.playerCount || 4)),
            saveSlotIdx: clampSaveSlotIdx(st.saveSlotIdx)
          });
        }
      };
    }

    var cancelBtn = $('btn-online-cancel');
    if (cancelBtn) {
      cancelBtn.onclick = function () {
        self.closeOnlineModal(true);
      };
    }
  };

  /* ---------------------------------------------------------
     4. In-Game HUD
     --------------------------------------------------------- */
  UIManager.prototype.showHUD = function () {
    this._magOpen = false;
    this._ovOpen = false;
    this._monthBannerOpen = false;
    this._propMenuOpen = false;
    this._busyHasSteps = false;
    this._spectatorMode = false;
    this._spectatorCmdOpen = false;
    this.cmdCursor = 0;
    this._lastAdvanceTapAt = 0;
    this.hideAllScreens();
    this.activeScreen = 'game';
    $('chat-drawer-wrap').classList.remove('hidden');
    $('hud-layer').classList.remove('hidden');
    this.setCommandCursor(0, true);
  };

  UIManager.prototype.setTurnColor = function (playerIdx) {
    var app = $('app');
    if (!app) return;
    app.classList.remove('theme-p0', 'theme-p1', 'theme-p2', 'theme-p3', 'theme-p4', 'theme-p5', 'theme-p6', 'theme-p7');
    app.classList.add('theme-p' + (((playerIdx || 0) % 8 + 8) % 8));
  };

  UIManager.prototype._hudActorIndex = function (state, engine) {
    var app = Momo.App;
    if (app && app.engine === engine && app._inEndTurnPersonalPhase && Number.isInteger(app._turnActorIdx) && state.players[app._turnActorIdx]) {
      return app._turnActorIdx;
    }
    return state.currentPlayerIdx;
  };

  UIManager.prototype.updateHUD = function (state, engine, uiOpts) {
    if (!state || !state.players || !state.players.length) return;
    var opts = uiOpts || {};
    var idx = this._hudActorIndex(state, engine);
    var p = state.players[idx];
    var cache = this._hudCache || (this._hudCache = {});
    this.setTurnColor(idx);

    var turnColorObj = (Momo.Config.PLAYER_COLORS && Momo.Config.PLAYER_COLORS[idx]) || { hex: '#1678e6', light: '#6bb9ff' };
    var peachColor = turnColorObj.light || turnColorObj.hex;
    var peachEl = $('hud-peach-emblem');
    if (peachEl && cache.peachColor !== peachColor) {
      cache.peachColor = peachColor;
      peachEl.innerHTML = getIconSVG('peach', peachColor, 96);
    }

    var goalNode = Momo.MapData && Momo.MapData.byId ? Momo.MapData.byId[state.goalNodeId] : null;
    var curNode = Momo.MapData && Momo.MapData.byId ? Momo.MapData.byId[p.nodeId] : null;
    var distMap = engine && typeof engine.getDistances === 'function' ? engine.getDistances(state.goalNodeId) : {};

    var playerNameText = p.name + '社長' + (p.isHuman ? '' : ' (CPU)');
    if (cache.playerName !== playerNameText) {
      cache.playerName = playerNameText;
      $('hud-player-name').textContent = playerNameText;
    }
    var locEl = $('hud-location');
    if (locEl) {
      var locText = (Momo.Util && Momo.Util.formatNodeName)
        ? Momo.Util.formatNodeName(curNode, p.nodeId)
        : ((curNode && curNode.name) || p.nodeId || '');
      if (cache.location !== locText) {
        cache.location = locText;
        locEl.textContent = locText;
      }
    }
    var yearText = state.currentYear + '年目';
    if (cache.yearText !== yearText) {
      cache.yearText = yearText;
      $('hud-year-label').textContent = yearText;
    }

    var rouletteSpinning = this.isRouletteOpen && this.isRouletteOpen();
    if (!rouletteSpinning || opts.forceMoneyUpdate === true) {
      var moneyText = formatMoney(p.money);
      var isNeg = p.money < 0;
      if (cache.moneyText !== moneyText || cache.moneyNeg !== isNeg) {
        cache.moneyText = moneyText;
        cache.moneyNeg = isNeg;
        var moneyEl = $('hud-money');
        moneyEl.textContent = moneyText;
        moneyEl.classList.toggle('negative', isNeg);
      }
    }

    var dist = distMap[p.nodeId];
    var distLabel = dist === 0 ? '到着' : (isFinite(dist) ? dist + 'マス' : '?マス');
    if (p.zone === 'galaxy') {
      var gn = (Momo.MapData && Momo.MapData.byId) ? Momo.MapData.byId[p.nodeId] : null;
      var gRem = Math.max(0, 21 - ((gn && gn.seq) || 1));
      distLabel = '太陽' + gRem + 'マス';
      dist = gRem;
    } else if (p.zone === 'bombiras') {
      distLabel = 'ボンビラス星';
      dist = Infinity;
    }
    var isNearGoal = typeof dist === 'number' && isFinite(dist) && dist >= 1 && dist <= 6;
    var goalName = goalNode ? goalNode.name : (state.goalNodeId || '目的地');
    if (cache.goalName !== goalName) {
      cache.goalName = goalName;
      $('hud-goal-name').textContent = goalName;
      $('move-goal-name').textContent = goalName;
    }
    if (cache.distLabel !== distLabel || cache.isNearGoal !== isNearGoal) {
      cache.distLabel = distLabel;
      cache.isNearGoal = isNearGoal;
      var hudDistEl = $('hud-goal-dist-num');
      hudDistEl.textContent = distLabel;
      hudDistEl.classList.toggle('is-near', isNearGoal);
      var moveDistEl = $('move-goal-dist-num');
      moveDistEl.textContent = distLabel;
      moveDistEl.classList.toggle('is-near', isNearGoal);
    }

    var month = state.currentMonth || 4;
    if (cache.month !== month) {
      cache.month = month;
      $('hud-month-badge').innerHTML = '<span class="month-num">' + month + '</span><span class="month-unit">月</span>';
    }

    var isChouCur = !!(p.buffs && p.buffs.chouZekkochoTurns > 0);
    var isZekCur = isChouCur || !!(p.zekkochoTurns > 0 || (p.buffs && p.buffs.zekkochoTurns > 0));
    var buffsHtml = '';
    if (isChouCur || isZekCur) {
      var zTurns = isChouCur ? p.buffs.chouZekkochoTurns : Math.max(p.zekkochoTurns || 0, (p.buffs && p.buffs.zekkochoTurns) || 0);
      var zBg = isChouCur ? 'linear-gradient(90deg,#ec4899,#f59e0b,#10b981,#3b82f6)' : '#f59e0b';
      buffsHtml += '<span class="hud-econ-pill buff-tag-zek" style="background:' + zBg + ';">' + (isChouCur ? '超・絶好調(' : '絶好調(') + zTurns + ')</span>';
    }
    if (p.buffs && p.buffs.tora) buffsHtml += '<span class="buff-tag">虎につばさ</span>';
    if (engine && typeof engine.getEffectiveBuyPrice === 'function') {
      var disc = engine.getEffectiveBuyPrice(p.idx, 1000);
      if (disc && disc.discountName) buffsHtml += '<span class="buff-tag">' + escapeHtml(disc.discountName) + '</span>';
    }
    if (p.gyuhoTurns > 0) buffsHtml += '<span class="buff-tag debuff">牛歩(' + p.gyuhoTurns + ')</span>';
    if (p.sleepTurns > 0) buffsHtml += '<span class="buff-tag debuff">冬眠(' + p.sleepTurns + ')</span>';
    if (p.shuyuBanTurns > 0) buffsHtml += '<span class="buff-tag debuff">周遊禁止(' + p.shuyuBanTurns + ')</span>';
    if (cache.buffsHtml !== buffsHtml) {
      cache.buffsHtml = buffsHtml;
      $('hud-buffs').innerHTML = buffsHtml;
    }

    var bombyEl = $('hud-bomby-alert');
    var hasBomby = state.bomby && typeof state.bomby.holderIdx === 'number' && state.bomby.holderIdx >= 0 && state.players[state.bomby.holderIdx];
    var bombyText = '';
    if (hasBomby && state.bomby.holderIdx === idx) {
      var bombyData = (Momo.ContentData && Momo.ContentData.BOMBIES && Momo.ContentData.BOMBIES[state.bomby.form]) || { name: '貧乏神' };
      bombyText = bombyData.name + ' 憑依中';
    }
    if (cache.bombyText !== bombyText) {
      cache.bombyText = bombyText;
      if (bombyText) {
        bombyEl.textContent = bombyText;
        bombyEl.classList.remove('hidden');
      } else {
        bombyEl.classList.add('hidden');
      }
    }

    if (!rouletteSpinning || opts.forceMoneyUpdate === true) {
      var cardCountText = ((p.cards && p.cards.length) || 0) + '/' + (Momo.Config.MAX_CARDS || 8);
      if (cache.cardCountText !== cardCountText) {
        cache.cardCountText = cardCountText;
        $('cmd-card-count').textContent = cardCountText;
      }
    }

    var netText = opts.networkText ? String(opts.networkText) : '';
    if (cache.netText !== netText) {
      cache.netText = netText;
      var netPill = $('hud-network-pill');
      if (netText) {
        netPill.textContent = netText;
        netPill.classList.remove('hidden');
      } else {
        netPill.classList.add('hidden');
      }
    }

    var stripEl = $('hud-players-strip');
    if (stripEl) {
      if (cache.playersStripKey !== 'hidden') {
        cache.playersStripKey = 'hidden';
        stripEl.classList.add('hidden');
        stripEl.classList.remove('is-compact-8p');
        stripEl.innerHTML = '';
      }
    }
  };

  UIManager.prototype.renderSkipVoteHud = function (players, votedMap) {
    var el = $('skip-votes-hud');
    if (!el) return;
    if (!Array.isArray(players) || players.length === 0) {
      this.hideSkipVoteHud();
      return;
    }
    var vm = votedMap || {};
    var keyParts = [];
    for (var i = 0; i < players.length; i++) {
      var p = players[i];
      var pIdx = typeof p.idx === 'number' ? p.idx : i;
      var isCpu = p.isCPU === true || p.isHuman === false;
      var voted = isCpu || !!(vm[pIdx] || vm[String(pIdx)]);
      keyParts.push(pIdx + ':' + (p.name || '') + ':' + (voted ? 1 : 0) + ':' + (isCpu ? 1 : 0));
    }
    var nextKey = keyParts.join('|');
    if (this._skipVoteCacheKey === nextKey && !el.classList.contains('hidden')) return;
    this._skipVoteCacheKey = nextKey;

    var colors = (Momo.Config && Momo.Config.PLAYER_COLORS) || [];
    var html = '<div class="skip-votes-title">スキップ [Space / Enter]</div><div class="skip-votes-list">';
    for (var j = 0; j < players.length; j++) {
      var pl = players[j];
      var idx = typeof pl.idx === 'number' ? pl.idx : j;
      var col = colors[idx % colors.length] || { hex: '#1d7ff2' };
      var cpu = pl.isCPU === true || pl.isHuman === false;
      var isVoted = cpu || !!(vm[idx] || vm[String(idx)]);
      html +=
        '<span class="skip-vote-badge' + (isVoted ? ' is-voted' : '') + '" data-player-idx="' + idx + '" style="background:' + col.hex + ';">' +
          '<span class="skip-vote-name">' + escapeHtml(pl.name || ((idx + 1) + 'P')) + '</span>' +
          (cpu ? '<span class="skip-vote-tag">CPU</span>' : (isVoted ? '<span class="skip-vote-tag">OK</span>' : '')) +
        '</span>';
    }
    html += '</div>';
    el.innerHTML = html;
    el.classList.remove('hidden');
  };

  UIManager.prototype.hideSkipVoteHud = function () {
    this._skipVoteCacheKey = '';
    var el = $('skip-votes-hud');
    if (el) {
      el.classList.add('hidden');
      el.innerHTML = '';
    }
  };

  UIManager.prototype.setMirrorHooks = function (hooks) {
    this._mirrorHooks = hooks || {};
  };

  UIManager.prototype.setOverlayHooks = function (hooks) {
    this._overlayHooks = hooks || {};
  };

  UIManager.prototype._notifyOverlayHidden = function () {
    var self = this;
    var fn = this._overlayHooks && this._overlayHooks.onOverlayHidden;
    if (typeof fn !== 'function') return;
    Promise.resolve().then(function () {
      fn.call(self);
    });
  };

  UIManager.prototype._dismissEventStage = function (el) {
    if (!Momo.EventStage) return;
    if (el && typeof Momo.EventStage.dismiss === 'function') {
      Momo.EventStage.dismiss(el);
    }
  };

  UIManager.prototype._enrichStageData = function (data) {
    var o = Object.assign({}, data || {});
    var app = Momo.App;
    var eng = app && app.engine;
    var st = eng && typeof eng.getState === 'function' ? eng.getState() : null;
    var actorIdx = st ? this._hudActorIndex(st, eng) : 0;
    if (!Number.isInteger(o.actorIdx)) o.actorIdx = actorIdx;
    if (!Number.isInteger(o.targetIdx)) {
      o.targetIdx = Number.isInteger(o.playerIdx) ? o.playerIdx : o.actorIdx;
    }
    if (!o.month && st && st.currentMonth) o.month = st.currentMonth;
    if (!o.bombyType) {
      var bMatch = /^bomby_(.+)$/.exec(o.charId || '');
      if (o.toForm) o.bombyType = o.toForm;
      else if (o.form) o.bombyType = o.form;
      else if (o.payload && o.payload.form) o.bombyType = o.payload.form;
      else if (bMatch) o.bombyType = bMatch[1];
      else if (st && st.bomby && st.bomby.form) o.bombyType = st.bomby.form;
    }
    if (typeof o.blocked !== 'boolean' && o.sceneType === 'ginji_busted') {
      o.blocked = true;
    }
    return o;
  };

  UIManager.prototype.hideDiceRollBanner = function () {
    var el = $('hud-dice-banner');
    if (el) {
      el.classList.add('hidden');
      el.innerHTML = '';
    }
  };

  UIManager.prototype.showDiceRollBanner = function (opts) {
    var o = opts || {};
    var el = $('hud-dice-banner');
    if (!el) return;
    if (typeof o.playerIdx === 'number') {
      this.setTurnColor(o.playerIdx);
    }
    var pName = o.playerName ? (escapeHtml(o.playerName) + '社長') : '社長';
    var cardHtml = o.cardName ? ('<span class="dice-banner-card">' + escapeHtml(o.cardName) + '</span>') : '';
    if (o.reveal === false) {
      el.innerHTML =
        '<span>' + pName + 'がサイコロを振っています…</span>' +
        cardHtml;
      el.classList.remove('hidden');
      return;
    }
    var vals = Array.isArray(o.diceValues) ? o.diceValues : [];
    var total = typeof o.totalSteps === 'number'
      ? o.totalSteps
      : vals.reduce(function (a, b) { return a + (Number(b) || 0); }, 0);
    var diceHtml = '';
    for (var i = 0; i < vals.length; i++) {
      if (i > 0) diceHtml += '<span>+</span>';
      diceHtml += '<span class="dice-banner-chip">' + escapeHtml(String(vals[i])) + '</span>';
    }
    el.innerHTML =
      '<span>' + pName + 'のサイコロ:</span>' +
      diceHtml +
      '<span>= ' + total + 'マス！</span>' +
      cardHtml;
    el.classList.remove('hidden');
  };

  UIManager.prototype._syncOverlayHudVisibility = function () {
    var overlayOpen = !!(this._magOpen || this._ovOpen);
    var monthOpen = !!this._monthBannerOpen;
    var topStack = $('hud-top-stack');
    var cmdWrap = $('hud-command-wrap');
    var idleGuides = $('hud-guides-idle');
    var movingBar = $('hud-guides-moving');
    var stepsPill = $('hud-steps-pill');
    var movePanel = $('move-controls-panel');
    var diceBanner = $('hud-dice-banner');
    var isMoving = this._lastControlMode === 'moving';
    var isRolling = this._lastControlMode === 'rolling';
    var showMovingOrWatch = isMoving || !!this._busyHasSteps;

    if (monthOpen) {
      if (topStack) topStack.classList.add('hidden');
      if (cmdWrap) cmdWrap.classList.add('hidden');
      if (idleGuides) idleGuides.classList.add('hidden');
      if (movingBar) movingBar.classList.add('hidden');
      if (stepsPill) stepsPill.classList.add('hidden');
      if (movePanel) movePanel.classList.add('hidden');
      if (diceBanner) diceBanner.classList.add('hidden');
      this.hideReachablePanel();
      return;
    }

    if (overlayOpen) {
      if (cmdWrap) cmdWrap.classList.add('hidden');
      if (idleGuides) idleGuides.classList.add('hidden');
      if (movingBar) movingBar.classList.add('hidden');
      if (stepsPill) stepsPill.classList.add('hidden');
      if (movePanel) movePanel.classList.add('hidden');
      if (diceBanner) diceBanner.classList.add('hidden');
      if (topStack) topStack.classList.toggle('hidden', !!this._ovOpen);
      this.hideReachablePanel();
    } else {
      if (cmdWrap) cmdWrap.classList.toggle('hidden', !!this._propMenuOpen || isMoving || isRolling || (this._lastControlMode === 'busy' && !this._spectatorCmdOpen));
      if (topStack) topStack.classList.toggle('hidden', showMovingOrWatch || isRolling);
      if (idleGuides) idleGuides.classList.toggle('hidden', !!this._propMenuOpen || showMovingOrWatch || isRolling || this._spectatorCmdOpen);
      if (movingBar) movingBar.classList.toggle('hidden', !isMoving);
      if (stepsPill) stepsPill.classList.toggle('hidden', !showMovingOrWatch);
      if (movePanel) movePanel.classList.toggle('hidden', !showMovingOrWatch);
      if (!isMoving && !this._spectatorReachableOpen) this.hideReachablePanel();
    }
  };

  var REACH_KIND_SHORT = {
    property: '物件',
    blue: '青',
    red: '赤',
    card: '黄',
    nice_card: 'ナ',
    takara: '宝',
    card_shop: '売場',
    airport: '空港',
    air: '空路'
  };

  var REACH_FRIENDLY_NAME = {
    property: '物件駅',
    blue: 'プラス駅',
    red: 'マイナス駅',
    card: 'カード駅',
    nice_card: 'ナイスカード駅',
    takara: '宝くじ駅',
    card_shop: 'カード売場',
    airport: '空港駅',
    air: '空路マス'
  };

  function formatReachDisplayName(d) {
    if (Momo.Util && typeof Momo.Util.formatNodeName === 'function') {
      return Momo.Util.formatNodeName({
        id: d && d.nodeId,
        name: d && d.name,
        type: d && d.type,
        isAirRoute: !!(d && d.isAirRoute)
      }, d && d.nodeId);
    }
    var raw = (d && d.name) ? String(d.name) : '';
    if (!raw || /^(?:rail_fill|air)_\d+/i.test(raw)) {
      return REACH_FRIENDLY_NAME[d && d.type] || '線路マス';
    }
    return raw;
  }

  UIManager.prototype.hideReachablePanel = function () {
    var panel = $('reachable-panel');
    if (panel) panel.classList.add('hidden');
    var ml = $('reachable-markers-layer');
    if (ml) {
      ml.classList.add('hidden');
      ml.innerHTML = '';
    }
    var ctxBar = $('reachable-context-bar');
    if (ctxBar) ctxBar.innerHTML = '';
  };

  UIManager.prototype.updateReachableMarkers = function (markersData) {
    var layer = $('reachable-markers-layer');
    if (!layer || !markersData) return;
    layer.classList.remove('hidden');

    var dom = $('webgl-container');
    var rect = dom ? dom.getBoundingClientRect() : null;
    var ox = (rect && rect.left) || 0;
    var oy = (rect && rect.top) || 0;
    var vw = (rect && rect.width) || markersData.width || window.innerWidth || 1280;
    var vh = (rect && rect.height) || markersData.height || window.innerHeight || 720;

    var panel = $('reachable-panel');
    var safeLeft = 18;
    var safeRight = vw - 18;
    var safeTop = 84;
    var safeBottom = Math.max(220, vh - 82);
    var reservedRects = [];
    // トースト通知(.toast-pill)や上部サイコロバナーに重ならないよう安全領域と禁止矩形を予約
    var toastEls = document.querySelectorAll('#toast-container .toast-pill');
    for (var ti = 0; ti < toastEls.length; ti++) {
      var tRect = toastEls[ti].getBoundingClientRect();
      if (tRect && tRect.height > 0 && tRect.bottom > 0) {
        safeTop = Math.min(180, Math.max(safeTop, Math.round(tRect.bottom - oy) + 12));
        reservedRects.push({
          x1: tRect.left - ox,
          y1: tRect.top - oy,
          x2: tRect.right - ox,
          y2: tRect.bottom - oy
        });
      }
    }
    var diceEl = $('hud-dice-banner');
    if (diceEl && !diceEl.classList.contains('hidden')) {
      var dRect = diceEl.getBoundingClientRect();
      if (dRect && dRect.width > 0 && dRect.height > 0) {
        reservedRects.push({
          x1: dRect.left - ox,
          y1: dRect.top - oy,
          x2: dRect.right - ox,
          y2: dRect.bottom - oy
        });
      }
    }
    if (panel && !panel.classList.contains('hidden')) {
      var pRect = panel.getBoundingClientRect();
      if (pRect && pRect.width > 0 && (vw - pRect.width - 36) > 180) {
        safeRight = Math.min(safeRight, pRect.left - 14);
      }
    }
    var cx = (safeLeft + safeRight) * 0.5;
    var cy = (safeTop + safeBottom) * 0.5;
    var activeIdx = Number.isInteger(markersData.activeIdx) ? markersData.activeIdx : 0;

    function isInside(x, y) {
      return x >= (safeLeft + 24) && x <= (safeRight - 24) && y >= (safeTop + 18) && y <= (safeBottom - 18);
    }

    function clampToPerimeter(sx, sy, behind) {
      var dx = (sx - cx) * (behind ? -1 : 1);
      var dy = (sy - cy) * (behind ? -1 : 1);
      if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) dy = -1;
      var padX = 68;
      var padY = 24;
      var minX = Math.min(cx - 10, safeLeft + padX);
      var maxX = Math.max(cx + 10, safeRight - padX);
      var minY = Math.min(cy - 10, safeTop + padY);
      var maxY = Math.max(cy + 10, safeBottom - padY);
      var t = Infinity;
      if (dx > 0.001) t = Math.min(t, (maxX - cx) / dx);
      else if (dx < -0.001) t = Math.min(t, (minX - cx) / dx);
      if (dy > 0.001) t = Math.min(t, (maxY - cy) / dy);
      else if (dy < -0.001) t = Math.min(t, (minY - cy) / dy);
      if (!isFinite(t) || t < 0) t = 1;
      return {
        x: Math.max(minX, Math.min(maxX, cx + dx * t)),
        y: Math.max(minY, Math.min(maxY, cy + dy * t)),
        deg: (Math.atan2(dy, dx) * 180 / Math.PI) + 90
      };
    }

    var onScreenHtml = '';
    var edgePins = [];
    var edgePlaced = [];
    var placedRects = reservedRects.slice();

    function rectsOverlap(a, b) {
      var padH = 6;
      var padV = 4;
      return !(a.x2 + padH <= b.x1 || a.x1 - padH >= b.x2 || a.y2 + padV <= b.y1 || a.y1 - padV >= b.y2);
    }

    function hasOverlap(rect) {
      for (var ri = 0; ri < placedRects.length; ri++) {
        if (rectsOverlap(rect, placedRects[ri])) return true;
      }
      return false;
    }

    function pushEdgePin(rawX, rawY, behind, cls, bodyHtml) {
      var e = clampToPerimeter(rawX, rawY, behind);
      var ex = e.x;
      var ey = e.y;
      for (var tries = 0; tries < 5; tries++) {
        var hit = false;
        for (var ep = 0; ep < edgePlaced.length; ep++) {
          if (Math.abs(edgePlaced[ep].x - ex) < 116 && Math.abs(edgePlaced[ep].y - ey) < 34) {
            hit = true;
            if (Math.abs(ey - (safeTop + 24)) < 18 || Math.abs(ey - (safeBottom - 24)) < 18) {
              ex = Math.min(safeRight - 68, Math.max(safeLeft + 68, ex + 118));
            } else {
              ey = Math.min(safeBottom - 24, Math.max(safeTop + 24, ey + 36));
            }
            break;
          }
        }
        if (!hit) break;
      }
      edgePlaced.push({ x: ex, y: ey });
      edgePins.push(
        '<div class="reach-edge-pin ' + cls + '" style="left:' + Math.round(ex) + 'px;top:' + Math.round(ey) + 'px;">' +
          '<span class="reach-edge-arrow" style="transform:rotate(' + Math.round(e.deg) + 'deg)"></span>' +
          bodyHtml +
        '</div>'
      );
    }

    var g = markersData.goal;
    if (g) {
      var gDistTxt = (typeof g.dist === 'number' && isFinite(g.dist)) ? (' あと' + g.dist + 'マス') : '';
      if (!g.behindCamera && isInside(g.screenX, g.screenY)) {
        placedRects.push({
          x1: g.screenX - 84,
          y1: g.screenY - 44,
          x2: g.screenX + 84,
          y2: g.screenY
        });
        onScreenHtml +=
          '<div class="reach-pin is-goal" style="left:' + Math.round(g.screenX) + 'px;top:' + Math.round(g.screenY) + 'px;">' +
            '<span class="reach-pin-badge reach-pin-goal">' +
              '<span class="reach-pin-svg">' + getIconSVG('overview_goal_station', '#d946ef', 24) + '</span>' +
              '<span>目的地 ' + escapeHtml(g.name || '') + '</span>' +
            '</span>' +
            '<span class="reach-pin-stem"></span>' +
          '</div>';
      } else {
        pushEdgePin(
          g.screenX,
          g.screenY,
          !!g.behindCamera,
          'is-goal',
          '<span class="reach-edge-kind">目的地</span>' +
          '<span>' + escapeHtml(g.name || '') + escapeHtml(gDistTxt) + '</span>'
        );
      }
    }

    var pls = Array.isArray(markersData.players) ? markersData.players : [];
    var ordered = pls.slice().sort(function (a, b) {
      if (a.idx === activeIdx) return -1;
      if (b.idx === activeIdx) return 1;
      return a.idx - b.idx;
    });
    var candOffsets = [[0, 0], [-92, -46], [92, -46], [0, -92], [-156, 0], [156, 0], [-92, 46], [92, 46], [0, 48], [0, -46], [-92, -92], [92, -92], [0, -138]];

    for (var i = 0; i < ordered.length; i++) {
      var pl = ordered[i];
      var isSelf = pl.idx === activeIdx;
      var pCol = pl.color || (Momo.Config.PLAYER_COLORS[pl.idx] && Momo.Config.PLAYER_COLORS[pl.idx].hex) || '#1d7ff2';
      var shortName = String(pl.name || ((pl.idx + 1) + 'P')).replace(/社長$/, '').slice(0, 6);
      var bombyBadge = pl.hasBomby ? '<span class="reach-bomby-tag">貧</span>' : '';
      var distPart = (!isSelf && typeof pl.dist === 'number' && isFinite(pl.dist)) ? (' あと' + pl.dist) : '';
      var labelTxt = isSelf
        ? ('自分 (' + (pl.idx + 1) + 'P' + (pl.nodeName ? (' ' + pl.nodeName) : '') + ')')
        : ((pl.idx + 1) + 'P ' + shortName);

      if (!pl.behindCamera && isInside(pl.screenX, pl.screenY)) {
        var estW = isSelf ? 162 : (pl.hasBomby ? 162 : 142);
        var halfW = estW * 0.5;
        var estH = 42;
        var off = [0, 0];
        var drawX = pl.screenX;
        var drawY = pl.screenY;

        if (!isSelf) {
          var chosen = null;
          var fallbackNoOverlap = null;
          for (var ci = 0; ci < candOffsets.length; ci++) {
            var co = candOffsets[ci];
            var tx = pl.screenX + co[0];
            var ty = pl.screenY + co[1];
            var rectCandidate = { x1: tx - halfW, y1: ty - estH, x2: tx + halfW, y2: ty };
            var inBounds = (rectCandidate.x1 >= safeLeft) && (rectCandidate.x2 <= safeRight) && (rectCandidate.y1 >= safeTop) && (rectCandidate.y2 <= safeBottom);
            if (!hasOverlap(rectCandidate)) {
              if (inBounds) {
                chosen = { off: co, x: tx, y: ty, rect: rectCandidate };
                break;
              }
              if (!fallbackNoOverlap) {
                var cxClamped = Math.max(safeLeft + halfW, Math.min(safeRight - halfW, tx));
                var cyClamped = Math.max(safeTop + estH, Math.min(safeBottom, ty));
                var clampedRect = { x1: cxClamped - halfW, y1: cyClamped - estH, x2: cxClamped + halfW, y2: cyClamped };
                if (!hasOverlap(clampedRect)) {
                  fallbackNoOverlap = { off: co, x: cxClamped, y: cyClamped, rect: clampedRect };
                }
              }
            }
          }
          var picked = chosen || fallbackNoOverlap;
          if (picked) {
            off = picked.off;
            drawX = picked.x;
            drawY = picked.y;
            placedRects.push(picked.rect);
          } else {
            drawX = Math.max(safeLeft + halfW, Math.min(safeRight - halfW, pl.screenX));
            drawY = Math.max(safeTop + estH, Math.min(safeBottom, pl.screenY));
            placedRects.push({ x1: drawX - halfW, y1: drawY - estH, x2: drawX + halfW, y2: drawY });
          }
        } else {
          placedRects.push({ x1: drawX - halfW, y1: drawY - estH, x2: drawX + halfW, y2: drawY });
        }

        var showStem = isSelf || (off[0] === 0 && off[1] === 0);
        onScreenHtml +=
          '<div class="reach-pin ' + (isSelf ? 'is-self' : 'is-other') + '" style="left:' + Math.round(drawX) + 'px;top:' + Math.round(drawY) + 'px;border-color:' + escapeHtml(pCol) + ';">' +
            '<span class="reach-pin-badge" style="background:' + escapeHtml(pCol) + ';">' +
              '<span class="reach-pin-svg">' + getIconSVG('overview_train', pCol, 25, { number: pl.idx + 1 }) + '</span>' +
              '<span>' + escapeHtml(labelTxt) + '</span>' +
              bombyBadge +
            '</span>' +
            (showStem ? '<span class="reach-pin-stem" style="border-top-color:' + escapeHtml(pCol) + ';"></span>' : '') +
          '</div>';
      } else {
        var edgeTxt = isSelf
          ? ('自分 (' + (pl.idx + 1) + 'P)')
          : ((pl.idx + 1) + 'P ' + shortName + distPart);
        pushEdgePin(
          pl.screenX,
          pl.screenY,
          !!pl.behindCamera,
          isSelf ? 'is-self' : 'is-other',
          '<span class="reach-ctx-dot" style="background:' + escapeHtml(pCol) + ';"></span>' +
          '<span>' + escapeHtml(edgeTxt) + '</span>' +
          bombyBadge
        );
      }
    }

    layer.innerHTML = onScreenHtml + edgePins.join('');
  };

  UIManager.prototype.showReachablePanel = function (details, handlers) {
    var panel = $('reachable-panel');
    var list = $('reachable-list');
    var badge = $('reachable-count-badge');
    var ctxBar = $('reachable-context-bar');
    if (!panel || !list) return;

    var arr = Array.isArray(details) ? details : [];
    var h = handlers || {};
    var ctx = h.context || null;
    if (badge) badge.textContent = arr.length + '件';

    var occupantMap = {};
    if (ctxBar) {
      if (ctx) {
        var cPls = Array.isArray(ctx.players) ? ctx.players : [];
        var activePl = cPls[ctx.activeIdx] || null;
        var activeStation = (activePl && activePl.nodeName) || '現在地';
        var gDistLbl = (typeof ctx.goalDist === 'number' && isFinite(ctx.goalDist)) ? ('あと' + ctx.goalDist + 'マス') : '--';
        var chipsHtml = '';
        for (var ci = 0; ci < cPls.length; ci++) {
          var cp = cPls[ci];
          if (!cp) continue;
          if (cp.nodeId && ci !== ctx.activeIdx) {
            if (!occupantMap[cp.nodeId]) occupantMap[cp.nodeId] = [];
            occupantMap[cp.nodeId].push(cp);
          }
          var isMe = ci === ctx.activeIdx;
          var cHex = cp.color || (Momo.Config.PLAYER_COLORS[cp.idx] && Momo.Config.PLAYER_COLORS[cp.idx].hex) || '#1d7ff2';
          var stLabel = cp.nodeName || cp.nodeId || '-';
          chipsHtml +=
            '<button type="button" class="reach-ctx-chip' + (isMe ? ' is-self' : '') + '" data-ctx-action="' + (isMe ? 'reset' : 'focus') + '" data-ctx-node="' + escapeHtml(cp.nodeId || '') + '" style="--chip-col:' + escapeHtml(cHex) + ';">' +
              '<span class="reach-ctx-dot" style="background:' + escapeHtml(cHex) + ';"></span>' +
              '<span>' + (cp.idx + 1) + 'P ' + escapeHtml(stLabel) + (isMe ? '(自)' : '') + '</span>' +
              (cp.hasBomby ? '<span class="reach-bomby-tag">貧</span>' : '') +
            '</button>';
        }
        ctxBar.innerHTML =
          '<div class="reach-ctx-row">' +
            '<button type="button" class="reach-ctx-chip is-self" data-ctx-action="reset"><span>現在地: ' + escapeHtml(activeStation) + '</span></button>' +
            (ctx.goalNodeId
              ? '<button type="button" class="reach-ctx-chip is-goal" data-ctx-action="focus" data-ctx-node="' + escapeHtml(ctx.goalNodeId) + '"><span>目的地: ' + escapeHtml(ctx.goalName || ctx.goalNodeId) + ' (' + escapeHtml(gDistLbl) + ')</span></button>'
              : '') +
          '</div>' +
          '<div class="reach-ctx-players">' + chipsHtml + '</div>';
        var ctxBtns = ctxBar.querySelectorAll('.reach-ctx-chip');
        for (var cbi = 0; cbi < ctxBtns.length; cbi++) {
          ctxBtns[cbi].onclick = function (ev) {
            var act = ev.currentTarget.getAttribute('data-ctx-action');
            var nid = ev.currentTarget.getAttribute('data-ctx-node');
            if (act === 'reset' && typeof ctx.onResetFocus === 'function') {
              ctx.onResetFocus();
            } else if (nid && typeof ctx.onFocusNode === 'function') {
              ctx.onFocusNode(nid);
            }
          };
        }
      } else {
        ctxBar.innerHTML = '';
      }
    }

    var html = '';
    for (var i = 0; i < arr.length; i++) {
      var d = arr[i];
      var kindKey = d.type || 'blue';
      var kindLabel = (d.isAirRoute ? '空・' : '') + (REACH_KIND_SHORT[kindKey] || '駅');
      var dispName = formatReachDisplayName(d);
      var distNum = typeof d.distToGoal === 'number' && isFinite(d.distToGoal) ? d.distToGoal : null;
      var distText = distNum === 0 ? '目的地!' : (distNum !== null ? ('あと' + distNum) : '?');
      var nearCls = (distNum !== null && distNum >= 0 && distNum <= 3) ? ' is-near' : '';
      var occHtml = '';
      var occs = occupantMap[d.nodeId];
      if (Array.isArray(occs)) {
        for (var oi = 0; oi < occs.length; oi++) {
          var oc = occs[oi];
          var oCol = oc.color || '#1d7ff2';
          occHtml += '<span class="reach-occupant" style="background:' + escapeHtml(oCol) + ';">' + (oc.idx + 1) + 'P' + (oc.hasBomby ? '貧' : '') + '</span>';
        }
      }

      html +=
        '<button type="button" class="reach-item' + (distNum === 0 ? ' is-goal-item' : '') + '" data-reach-idx="' + i + '">' +
          '<span class="reach-left">' +
            '<span class="reach-kind k-' + escapeHtml(kindKey) + '">' + escapeHtml(kindLabel) + '</span>' +
            '<span class="reach-name">' + escapeHtml(dispName) + '</span>' +
          '</span>' +
          '<span class="reach-right">' +
            occHtml +
            (d.canMonopoly ? '<span class="reach-mono">独占!</span>' : '') +
            (d.canBuyProperty ? '<span class="reach-yen" aria-label="購入可">¥</span>' : '') +
            '<span class="reach-dist' + nearCls + '">' + escapeHtml(distText) + '</span>' +
          '</span>' +
        '</button>';
    }

    if (!arr.length) {
      html = '<div style="font-size:13px;color:#5b4938;padding:12px;">到達可能なマスがありません。</div>';
    }
    list.innerHTML = html;

    var btns = list.querySelectorAll('.reach-item');
    var self = this;
    for (var b = 0; b < btns.length; b++) {
      (function (btn, item, rIdx) {
        btn.onmouseenter = function () {
          if (typeof h.onHoverItem === 'function') h.onHoverItem(item);
          if (self._mirrorHooks && typeof self._mirrorHooks.onReachableCursor === 'function') {
            self._mirrorHooks.onReachableCursor(rIdx, item ? item.nodeId : null);
          }
        };
        btn.onfocus = function () {
          if (typeof h.onHoverItem === 'function') h.onHoverItem(item);
          if (self._mirrorHooks && typeof self._mirrorHooks.onReachableCursor === 'function') {
            self._mirrorHooks.onReachableCursor(rIdx, item ? item.nodeId : null);
          }
        };
        btn.onclick = function () {
          if (typeof h.onPickItem === 'function') h.onPickItem(item);
        };
      })(btns[b], arr[parseInt(btns[b].getAttribute('data-reach-idx'), 10)], b);
    }

    panel.classList.remove('hidden');
  };

  UIManager.prototype.updateSpectatorReachableCursor = function (idx) {
    var list = $('reachable-list');
    if (!list) return;
    var btns = list.querySelectorAll('.reach-item');
    for (var i = 0; i < btns.length; i++) {
      var active = i === idx;
      btns[i].classList.toggle('spectator-selected', active);
      if (active && typeof btns[i].scrollIntoView === 'function') {
        try { btns[i].scrollIntoView({ block: 'nearest' }); } catch (e) {}
      }
    }
  };

  UIManager.prototype.setTurnControlMode = function (mode, info) {
    var prevMode = this._lastControlMode;
    this._lastControlMode = mode || 'command';
    var cmdMenu = $('command-menu');
    var movePanel = $('move-controls-panel');
    var turnBanner = $('hud-turn-banner');
    var stepsPill = $('hud-steps-pill');
    var stepsText = $('steps-count-text');
    var stepsActor = $('steps-actor-tag');
    var inf = info || {};
    this._busyHasSteps = false;

    if (mode === 'command') {
      if (prevMode !== 'command') {
        this.cmdCursor = 0;
      }
      this._propMenuOpen = false;
      this._monthBannerOpen = false;
      this._spectatorCmdOpen = false;
      this._spectatorReachableOpen = false;
      this._propMenuSpectator = false;
      this.closePropertyStationMenu(null);
      this.hideSpectatorCommandPeek();
      this.hideDiceRollBanner();
      var hudLayer = $('hud-layer');
      if (hudLayer && this.activeScreen === 'game') hudLayer.classList.remove('hidden');
      var cmdWrap = $('hud-command-wrap');
      if (cmdWrap) cmdWrap.classList.remove('hidden');
      cmdMenu.classList.remove('hidden');
      movePanel.classList.add('hidden');
      stepsPill.classList.add('hidden');
      if (stepsActor) stepsActor.classList.add('hidden');
      turnBanner.classList.add('hidden');
      if (Momo.EventStage && typeof Momo.EventStage.clearNonTheatre === 'function') {
        Momo.EventStage.clearNonTheatre();
      }
      this.setCommandMenuEnabled(true);
      this.setCommandCursor(this.cmdCursor);
    } else if (mode === 'rolling') {
      this.hideSpectatorCommandPeek();
      cmdMenu.classList.add('hidden');
      movePanel.classList.add('hidden');
      stepsPill.classList.add('hidden');
      if (stepsActor) stepsActor.classList.add('hidden');
      turnBanner.classList.add('hidden');
    } else if (mode === 'moving') {
      this.hideSpectatorCommandPeek();
      cmdMenu.classList.add('hidden');
      if (inf.remainingSteps > 0) {
        movePanel.classList.remove('hidden');
        stepsPill.classList.remove('hidden');
        if (stepsText) stepsText.textContent = 'あと ' + inf.remainingSteps + ' マス';
        if (stepsActor) {
          if (inf.actorName) {
            stepsActor.textContent = inf.actorName + '社長';
            stepsActor.classList.remove('hidden');
          } else {
            stepsActor.classList.add('hidden');
          }
        }
      } else {
        this._lastControlMode = 'busy';
        movePanel.classList.add('hidden');
        stepsPill.classList.add('hidden');
        if (stepsActor) stepsActor.classList.add('hidden');
      }
      turnBanner.classList.add('hidden');
    } else {
      // busy (CPU or remote)
      cmdMenu.classList.add('hidden');
      if (inf.remainingSteps > 0) {
        this._busyHasSteps = true;
        if (stepsText) stepsText.textContent = 'あと ' + inf.remainingSteps + ' マス';
        if (stepsActor) {
          if (inf.actorName) {
            stepsActor.textContent = inf.actorName + '社長';
            stepsActor.classList.remove('hidden');
          } else {
            stepsActor.classList.add('hidden');
          }
        }
        stepsPill.classList.remove('hidden');
        movePanel.classList.remove('hidden');
      } else {
        stepsPill.classList.add('hidden');
        movePanel.classList.add('hidden');
        if (stepsActor) stepsActor.classList.add('hidden');
      }
      if (inf.statusText && !this._busyHasSteps) {
        turnBanner.textContent = inf.statusText;
        turnBanner.classList.remove('hidden');
      } else {
        turnBanner.classList.add('hidden');
      }
    }
    this._syncOverlayHudVisibility();
  };

  UIManager.prototype.clearMovingHUD = function () {
    this._busyHasSteps = false;
    if (this._lastControlMode === 'moving' || this._lastControlMode === 'rolling') {
      this._lastControlMode = 'busy';
    }
    var stepsPill = $('hud-steps-pill');
    var movePanel = $('move-controls-panel');
    var stepsActor = $('steps-actor-tag');
    var turnBanner = $('hud-turn-banner');
    if (stepsPill) stepsPill.classList.add('hidden');
    if (movePanel) movePanel.classList.add('hidden');
    if (stepsActor) stepsActor.classList.add('hidden');
    if (turnBanner) turnBanner.classList.add('hidden');
    this.hideDiceRollBanner();
    this.hideReachablePanel();
    this._syncOverlayHudVisibility();
  };

  UIManager.prototype.setReachableActive = function (active) {
    var btn = $('move-btn-reachable');
    if (btn) btn.classList.toggle('active-toggle', !!active);
  };

  UIManager.prototype.setShortestActive = function (active) {
    var btn = $('move-btn-shortest');
    if (btn) {
      var isOn = !!active;
      btn.classList.toggle('active-toggle', isOn);
      btn.setAttribute('aria-pressed', isOn ? 'true' : 'false');
    }
  };

  UIManager.prototype.setCommandMenuEnabled = function (enabled) {
    var items = document.querySelectorAll('#command-menu .cmd-item');
    for (var i = 0; i < items.length; i++) {
      items[i].disabled = !enabled;
    }
  };

  UIManager.prototype.setCommandCursor = function (idx, skipMirror) {
    this.cmdCursor = ((idx % COMMAND_IDS.length) + COMMAND_IDS.length) % COMMAND_IDS.length;
    var items = document.querySelectorAll('#command-menu .cmd-item');
    for (var i = 0; i < items.length; i++) {
      items[i].classList.toggle('active', i === this.cmdCursor);
    }
    if (!skipMirror && !this._spectatorCmdOpen && this._lastControlMode === 'command' && this._mirrorHooks && typeof this._mirrorHooks.onCommandCursor === 'function') {
      this._mirrorHooks.onCommandCursor(this.cmdCursor);
    }
  };

  UIManager.prototype.showSpectatorCommandPeek = function (playerIdx, playerName, cursorIdx) {
    if (this._lastControlMode === 'command') return;
    var cmdMenu = $('command-menu');
    var badge = $('cmd-spectator-badge');
    if (!cmdMenu) return;
    if (typeof playerIdx === 'number') this.setTurnColor(playerIdx);
    this._spectatorCmdOpen = true;
    cmdMenu.classList.remove('hidden');
    cmdMenu.classList.add('is-spectator-cmd');
    this.setCommandMenuEnabled(false);
    var items = cmdMenu.querySelectorAll('.cmd-item');
    var cIdx = typeof cursorIdx === 'number' ? cursorIdx : 0;
    for (var i = 0; i < items.length; i++) {
      items[i].classList.toggle('active', i === cIdx);
      items[i].classList.toggle('spectator-selected', i === cIdx);
    }
    if (badge) {
      badge.textContent = (playerName ? (playerName + '社長') : '相手社長') + ' コマンド選択中…';
      badge.classList.remove('hidden');
    }
    this._syncOverlayHudVisibility();
  };

  UIManager.prototype.hideSpectatorCommandPeek = function () {
    this._spectatorCmdOpen = false;
    var cmdMenu = $('command-menu');
    var badge = $('cmd-spectator-badge');
    if (cmdMenu) {
      cmdMenu.classList.remove('is-spectator-cmd');
      var items = cmdMenu.querySelectorAll('.cmd-item');
      for (var i = 0; i < items.length; i++) {
        items[i].classList.remove('spectator-selected');
      }
    }
    if (badge) badge.classList.add('hidden');
  };

  UIManager.prototype.moveCommandCursor = function (delta) {
    this.setCommandCursor(this.cmdCursor + delta);
  };

  UIManager.prototype.getSelectedCommand = function () {
    return COMMAND_IDS[this.cmdCursor] || 'roll';
  };

  UIManager.prototype.bindHUDActions = function (handlers) {
    var self = this;
    var items = document.querySelectorAll('#command-menu .cmd-item');
    for (var i = 0; i < items.length; i++) {
      (function (index, btn) {
        btn.onmouseenter = function () {
          self.setCommandCursor(index);
        };
        btn.onclick = function () {
          self.setCommandCursor(index);
          var cmd = btn.getAttribute('data-cmd');
          if (handlers && handlers.onCommand) handlers.onCommand(cmd);
        };
      })(i, items[i]);
    }

    var guideMenu = $('guide-btn-menu');
    if (guideMenu) {
      guideMenu.onclick = function () {
        if (handlers && handlers.onOpenOther) handlers.onOpenOther();
      };
    }
    var guideOther = $('guide-btn-other');
    if (guideOther) {
      guideOther.onclick = function () {
        if (handlers && handlers.onOpenOther) handlers.onOpenOther();
      };
    }
    $('move-btn-other').onclick = function () {
      if (handlers && handlers.onOpenOther) handlers.onOpenOther();
    };
    $('guide-btn-magnifier').onclick = function () {
      if (handlers && handlers.onToggleMagnifier) handlers.onToggleMagnifier();
    };
    $('guide-btn-overview').onclick = function () {
      if (handlers && handlers.onToggleOverview) handlers.onToggleOverview();
    };
    $('move-btn-overview').onclick = function () {
      if (handlers && handlers.onToggleOverview) handlers.onToggleOverview();
    };
    $('move-btn-reachable').onclick = function () {
      if (handlers && handlers.onToggleReachable) handlers.onToggleReachable();
    };
    $('move-btn-shortest').onclick = function () {
      if (handlers && handlers.onShortestStep) handlers.onShortestStep();
    };
    $('btn-magnifier-cancel').onclick = function () {
      if (handlers && handlers.onCancelMagnifier) handlers.onCancelMagnifier();
    };
    var magConf = $('btn-magnifier-confirm');
    if (magConf) {
      magConf.onclick = function () {
        if (handlers && handlers.onConfirmMagnifier) handlers.onConfirmMagnifier();
      };
    }
    $('btn-overview-exit').onclick = function () {
      if (handlers && handlers.onExitOverview) handlers.onExitOverview();
    };
  };

  /* ---------------------------------------------------------
     5. Magnifier & Overview UI
     --------------------------------------------------------- */
  UIManager.prototype.setMagnifierUI = function (enabled, stationInfo, state) {
    this._magOpen = !!enabled;
    var overlay = $('magnifier-overlay');
    if (overlay) {
      overlay.classList.toggle('hidden', !this._magOpen);
      if (this._magOpen) {
        this.updateMagnifierStation(stationInfo, state);
      }
    }
    if (!this._magOpen) {
      this.cmdCursor = 0;
      this.setCommandCursor(0, true);
    }
    this._syncOverlayHudVisibility();
  };

  UIManager.prototype.updateMagnifierStation = function (info, state) {
    var popup = $('magnifier-station-popup');
    if (!popup) return;
    if (!info || !info.node) {
      popup.innerHTML = '<div class="magnifier-empty">駅やマスにカーソルを合わせてください（ドラッグ / 矢印キー）</div>';
      return;
    }
    var node = info.node;
    var isOnline = !!(state && state.isOnline);
    var dispType = (isOnline && node.type === 'super_card') ? 'nice_card' : node.type;
    var typeLabel = NODE_TYPE_LABELS[dispType] || dispType;
    var nodeTitle = (Momo.Util && Momo.Util.formatNodeName)
      ? Momo.Util.formatNodeName(node, node.id, { isOnline: isOnline })
      : (node.name || node.id);
    var players = (state && state.players) || [];
    var hasUnchi = !!(state && state.unchis && state.unchis[node.id] > 0);
    var isGoal = !!(state && state.goalNodeId === node.id);

    var html =
      '<div class="mag-header">' +
        '<span class="mag-title">' + escapeHtml(nodeTitle) + '</span>' +
        '<span class="mag-badge">' + escapeHtml(typeLabel) + '</span>' +
      '</div>';

    if (hasUnchi) {
      html += '<div class="modal-subbanner" style="margin-bottom:8px;">うんちで通行止め中！</div>';
    }
    if (isGoal) {
      html += '<div class="modal-subbanner monopoly" style="margin-bottom:8px;">現在の目的地！</div>';
    }
    if (info.monopolyOwnerIdx !== null && info.monopolyOwnerIdx !== undefined && players[info.monopolyOwnerIdx]) {
      var monoP = players[info.monopolyOwnerIdx];
      var mCol = Momo.Config.PLAYER_COLORS[info.monopolyOwnerIdx] || Momo.Config.PLAYER_COLORS[0];
      html += '<div class="modal-subbanner monopoly" style="margin-bottom:8px;">' +
        '<span style="color:' + mCol.dark + ';">' + escapeHtml(monoP.name) + '社長が独占中（収益2倍）</span></div>';
    }
    if (info.hero) {
      html += '<div style="font-size:12px;font-weight:800;color:#0f766e;margin-bottom:6px;">歴史ヒーロー: ' + escapeHtml(info.hero.name) + '</div>';
    }
    if (info.kaiju) {
      html += '<div style="font-size:12px;font-weight:800;color:#b45309;margin-bottom:6px;">名産怪獣: ' + escapeHtml(info.kaiju.name) + '</div>';
    }

    if (info.properties && info.properties.length > 0) {
      html += '<div class="mag-prop-list">';
      for (var i = 0; i < info.properties.length; i++) {
        var pr = info.properties[i];
        var ownerTag = '<span class="tag-pill">空き</span>';
        if (pr.ownerIdx !== null && pr.ownerIdx !== undefined && pr.ownerIdx >= 0 && players[pr.ownerIdx]) {
          var oCol = Momo.Config.PLAYER_COLORS[pr.ownerIdx] || Momo.Config.PLAYER_COLORS[0];
          ownerTag = '<span class="owner-badge" style="background:' + oCol.hex + ';">' +
            escapeHtml(players[pr.ownerIdx].name) + '</span>';
        }
        html +=
          '<div class="mag-prop-row">' +
            '<div><div>' + escapeHtml(pr.name) + '</div>' +
            '<div style="font-size:11px;color:#6b5847;">' + escapeHtml(pr.category) + ' / 収益率 ' + Math.round((pr.rate || 0) * 100) + '%</div></div>' +
            '<div style="text-align:right;"><div>' + escapeHtml(formatMoney(pr.price)) + '</div>' + ownerTag + '</div>' +
          '</div>';
      }
      html += '</div>';
    } else {
      html += '<div style="font-size:12.5px;color:#5b4938;">ドラッグまたは矢印キーで他の駅も調べられます。</div>';
    }
    popup.innerHTML = html;
  };

  UIManager.prototype._updateOverviewControlsUI = function () {
    var st = this._ovState || { zoom: 1.0 };
    var pctEl = $('ov-zoom-label');
    if (pctEl) {
      pctEl.textContent = Math.round((st.zoom || 1) * 100) + '%';
    }
  };

  UIManager.prototype.zoomOverview = function (factor) {
    if (!this._ovOpen) return;
    var st = this._ovState || (this._ovState = { zoom: 1.0, panX: 0, panZ: 0, highlightNodeId: null, highlightFilter: null, dragging: false });
    st.zoom = Math.max(0.55, Math.min(4.5, (st.zoom || 1.0) * (factor || 1)));
    this._updateOverviewControlsUI();
    this._renderOverviewCanvas();
    if (this._lastOverviewMarkers) this.updateOverviewMarkers(this._lastOverviewMarkers);
  };

  UIManager.prototype.panOverview = function (dxWorld, dzWorld) {
    if (!this._ovOpen) return;
    var st = this._ovState || (this._ovState = { zoom: 1.0, panX: 0, panZ: 0, highlightNodeId: null, highlightFilter: null, dragging: false });
    var z = Math.max(0.55, st.zoom || 1.0);
    st.panX = Math.max(-320, Math.min(320, (st.panX || 0) + (dxWorld || 0) / z));
    st.panZ = Math.max(-290, Math.min(290, (st.panZ || 0) + (dzWorld || 0) / z));
    this._renderOverviewCanvas();
    if (this._lastOverviewMarkers) this.updateOverviewMarkers(this._lastOverviewMarkers);
  };

  UIManager.prototype.resetOverviewView = function () {
    if (!this._ovOpen) return;
    var st = this._ovState || (this._ovState = { zoom: 1.0, panX: 0, panZ: 0, highlightNodeId: null, highlightFilter: null, dragging: false });
    st.zoom = 1.0;
    st.panX = 0;
    st.panZ = 0;
    this._updateOverviewControlsUI();
    this._renderOverviewCanvas();
    if (this._lastOverviewMarkers) this.updateOverviewMarkers(this._lastOverviewMarkers);
  };

  UIManager.prototype.setOverviewUI = function (enabled, goalName, engineOrState) {
    this._ovOpen = !!enabled;
    var overlay = $('overview-overlay');
    if (overlay) {
      overlay.classList.toggle('hidden', !this._ovOpen);
      if (this._ovOpen) {
        var goalEl = $('overview-goal-text');
        if (goalEl) goalEl.textContent = goalName || '--';
        if (!this._ovState) {
          this._ovState = { zoom: 1.0, panX: 0, panZ: 0, highlightNodeId: null, highlightFilter: null, dragging: false };
        }
        this._ovState.zoom = 1.0;
        this._ovState.panX = 0;
        this._ovState.panZ = 0;
        this._updateOverviewControlsUI();
        var drawer = $('ov-special-drawer');
        if (drawer) drawer.classList.add('hidden');
        this._bindOverviewControls();
        this._renderOverviewCanvas();
      } else {
        var ml = $('overview-markers-layer');
        if (ml) { ml.innerHTML = ''; ml._markerMarkup = null; }
        var db = $('ov-dist-board');
        if (db) { db.innerHTML = ''; db._markerMarkup = null; }
      }
    }
    this._syncOverlayHudVisibility();
  };

  UIManager.prototype._bindOverviewControls = function () {
    if (this._ovBound) return;
    this._ovBound = true;
    var self = this;
    var canvas = $('overview-map-canvas');
    var st = this._ovState || (this._ovState = { zoom: 1.0, panX: 0, panZ: 0, highlightNodeId: null, highlightFilter: null, dragging: false });

    function redraw() {
      self._updateOverviewControlsUI();
      self._renderOverviewCanvas();
      if (self._lastOverviewMarkers) self.updateOverviewMarkers(self._lastOverviewMarkers);
    }

    if (canvas) {
      var pointers = {};
      var lx = 0, ly = 0, pinchDist = 0;
      canvas.addEventListener('pointerdown', function (e) {
        pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
        var pKeys = Object.keys(pointers);
        if (pKeys.length === 1) {
          st.dragging = true;
          lx = e.clientX;
          ly = e.clientY;
        } else if (pKeys.length === 2) {
          st.dragging = false;
          var p0 = pointers[pKeys[0]], p1 = pointers[pKeys[1]];
          pinchDist = Math.hypot(p1.x - p0.x, p1.y - p0.y);
        }
        try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
      });
      canvas.addEventListener('pointermove', function (e) {
        if (!pointers[e.pointerId]) return;
        pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
        var pKeys = Object.keys(pointers);
        if (pKeys.length === 2) {
          var p0 = pointers[pKeys[0]], p1 = pointers[pKeys[1]];
          var nd = Math.hypot(p1.x - p0.x, p1.y - p0.y);
          if (pinchDist > 5 && nd > 5) {
            st.zoom = Math.max(0.55, Math.min(4.5, st.zoom * (nd / pinchDist)));
            redraw();
          }
          pinchDist = nd;
          return;
        }
        if (!st.dragging) return;
        var dx = e.clientX - lx;
        var dy = e.clientY - ly;
        lx = e.clientX;
        ly = e.clientY;
        var scale = st._lastScale || 1.5;
        st.panX = Math.max(-320, Math.min(320, (st.panX || 0) - dx / scale));
        st.panZ = Math.max(-290, Math.min(290, (st.panZ || 0) - dy / scale));
        redraw();
      });
      function endPointer(e) {
        delete pointers[e.pointerId];
        var pKeys = Object.keys(pointers);
        if (pKeys.length < 2) pinchDist = 0;
        if (pKeys.length === 1) {
          st.dragging = true;
          lx = pointers[pKeys[0]].x;
          ly = pointers[pKeys[0]].y;
        } else {
          st.dragging = false;
        }
      }
      canvas.addEventListener('pointerup', endPointer);
      canvas.addEventListener('pointercancel', endPointer);
      canvas.addEventListener('wheel', function (e) {
        e.preventDefault();
        var factor = e.deltaY < 0 ? 1.18 : 0.85;
        st.zoom = Math.max(0.55, Math.min(4.5, st.zoom * factor));
        redraw();
      }, { passive: false });
    }

    var btnZoomIn = $('btn-ov-zoom-in');
    if (btnZoomIn) btnZoomIn.onclick = function () { self.zoomOverview(1.3); };
    var btnZoomOut = $('btn-ov-zoom-out');
    if (btnZoomOut) btnZoomOut.onclick = function () { self.zoomOverview(0.76); };
    var btnZoom = $('btn-ov-zoom');
    if (btnZoom) btnZoom.onclick = function () { self.resetOverviewView(); };

    var panBtns = document.querySelectorAll('#ov-pan-pad [data-ov-pan]');
    for (var pi = 0; pi < panBtns.length; pi++) {
      panBtns[pi].onclick = function (e) {
        var dir = e.currentTarget.getAttribute('data-ov-pan');
        if (dir === 'up') self.panOverview(0, -68);
        else if (dir === 'down') self.panOverview(0, 68);
        else if (dir === 'left') self.panOverview(-68, 0);
        else if (dir === 'right') self.panOverview(68, 0);
      };
    }

    var drawer = $('ov-special-drawer');
    var btnSp = $('btn-ov-special');
    var btnSpClose = $('btn-ov-special-close');
    if (btnSp && drawer) {
      btnSp.onclick = function () {
        var opening = drawer.classList.contains('hidden');
        drawer.classList.toggle('hidden', !opening);
        if (opening) self._populateOverviewSpecialList();
      };
    }
    if (btnSpClose && drawer) {
      btnSpClose.onclick = function () { drawer.classList.add('hidden'); };
    }
  };

  UIManager.prototype._populateOverviewSpecialList = function () {
    var listEl = $('ov-special-list');
    if (!listEl) return;
    var md = (Momo && Momo.MapData) || {};
    var nodes = md.nodes || [];
    var typeNames = {
      super_card: 'スーパーカード(S)',
      nice_card: 'ナイスカード(N)',
      card_shop: 'カード売場(★)',
      card_bank_station: 'カードバンク',
      dubbing_station: 'ダビング駅',
      shuyu_station: '周遊駅',
      heliport: 'ヘリポート',
      railway_ministry: '鉄道省駅',
      airport: '空港',
      takara: '宝くじ駅'
    };
    var entries = [];
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (!n || !typeNames[n.type]) continue;
      entries.push(n);
    }
    var order = ['railway_ministry', 'super_card', 'card_bank_station', 'dubbing_station', 'shuyu_station', 'heliport', 'airport', 'nice_card', 'card_shop', 'takara'];
    entries.sort(function (a, b) {
      return order.indexOf(a.type) - order.indexOf(b.type);
    });
    var html = '';
    for (var k = 0; k < entries.length; k++) {
      var nd = entries[k];
      html += '<button type="button" class="ov-special-item" data-ov-node="' + escapeHtml(nd.id) + '">' +
        '<span>' + escapeHtml(nd.name) + '</span>' +
        '<span class="ov-special-badge">' + escapeHtml(typeNames[nd.type]) + '</span>' +
      '</button>';
    }
    listEl.innerHTML = html || '<div style="padding:12px;color:#475569;">駅が見つかりません</div>';
    var self = this;
    var btns = listEl.querySelectorAll('[data-ov-node]');
    for (var b = 0; b < btns.length; b++) {
      btns[b].onclick = function (e) {
        var nid = e.currentTarget.getAttribute('data-ov-node');
        var node = md.byId ? md.byId[nid] : null;
        if (node && self._ovState) {
          self._ovState.zoom = 2.4;
          self._ovState.panX = node.x + 32;
          self._ovState.panZ = node.z + 26;
          self._ovState.highlightNodeId = nid;
          var zl = $('ov-zoom-label');
          if (zl) zl.textContent = '全 体';
          self._renderOverviewCanvas();
          if (self._lastOverviewMarkers) self.updateOverviewMarkers(self._lastOverviewMarkers);
        }
      };
    }
  };

  UIManager.prototype._projectOverviewPoint = function (wx, wz, w, h) {
    var st = this._ovState || { zoom: 1.0, panX: 0, panZ: 0 };
    // Earth archipelago bounding region ~ x[-285..220], z[-262..210], centered around (-32, -26)
    var baseCx = -32 + (st.panX || 0);
    var baseCz = -26 + (st.panZ || 0);
    var baseSpanX = 560;
    var baseSpanZ = 510;
    var fitScale = Math.min((w - 40) / baseSpanX, (h - 40) / baseSpanZ) * st.zoom;
    st._lastScale = fitScale;
    return {
      x: w * 0.5 + (wx - baseCx) * fitScale,
      y: h * 0.52 + (wz - baseCz) * fitScale,
      scale: fitScale
    };
  };

  UIManager.prototype._renderOverviewCanvas = function () {
    var canvas = $('overview-map-canvas');
    if (!canvas || !this._ovOpen) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var w = canvas.clientWidth || window.innerWidth || 1280;
    var h = canvas.clientHeight || window.innerHeight || 720;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 1. Deep royal navy ocean gradient (Attachment 5 & 6)
    var seaGrad = ctx.createRadialGradient(w * 0.5, h * 0.48, 40, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    seaGrad.addColorStop(0, '#1852ba');
    seaGrad.addColorStop(0.65, '#123e96');
    seaGrad.addColorStop(1, '#0b2868');
    ctx.fillStyle = seaGrad;
    ctx.fillRect(0, 0, w, h);

    var md = (Momo && Momo.MapData) || {};
    var lands = md.landmasses || [];
    var self = this;

    // 2. Organic Japanese archipelago (shallow cyan glow -> sandy coast -> green land)
    for (var pass = 0; pass < 3; pass++) {
      for (var i = 0; i < lands.length; i++) {
        var lm = lands[i];
        if (!lm || !Array.isArray(lm.points) || lm.points.length < 3) continue;
        ctx.beginPath();
        for (var p = 0; p < lm.points.length; p++) {
          var pt = self._projectOverviewPoint(lm.points[p][0], lm.points[p][1], w, h);
          if (p === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.closePath();
        if (pass === 0) {
          ctx.lineJoin = 'round';
          ctx.lineWidth = Math.max(6, (self._ovState._lastScale || 1.4) * 5.2);
          ctx.strokeStyle = 'rgba(76, 204, 232, 0.38)';
          ctx.stroke();
        } else if (pass === 1) {
          ctx.lineJoin = 'round';
          ctx.lineWidth = Math.max(2.5, (self._ovState._lastScale || 1.4) * 2.1);
          ctx.strokeStyle = '#d4a359';
          ctx.stroke();
        } else {
          ctx.fillStyle = '#5eb830';
          ctx.fill();
        }
      }
    }

    // 3. Urban gray belts & inland waterways
    var urbans = md.urbanZones || [];
    ctx.fillStyle = 'rgba(203, 213, 225, 0.72)';
    for (var ui = 0; ui < urbans.length; ui++) {
      var u = urbans[ui];
      var p1 = this._projectOverviewPoint(u.x - u.w * 0.5, u.z - u.d * 0.5, w, h);
      var p2 = this._projectOverviewPoint(u.x + u.w * 0.5, u.z + u.d * 0.5, w, h);
      ctx.fillRect(p1.x, p1.y, Math.max(3, p2.x - p1.x), Math.max(3, p2.y - p1.y));
    }

    var waterways = md.waterways || [];
    for (var wi = 0; wi < waterways.length; wi++) {
      var ww = waterways[wi];
      if (!ww || !Array.isArray(ww.points)) continue;
      ctx.beginPath();
      for (var wp = 0; wp < ww.points.length; wp++) {
        var wpt = this._projectOverviewPoint(ww.points[wp][0], ww.points[wp][1], w, h);
        if (wp === 0) ctx.moveTo(wpt.x, wpt.y);
        else ctx.lineTo(wpt.x, wpt.y);
      }
      if (ww.kind === 'lake') {
        ctx.closePath();
        ctx.fillStyle = '#38bdf8';
        ctx.fill();
      } else {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = Math.max(1.5, (this._ovState._lastScale || 1.4) * 1.1);
        ctx.lineCap = 'round';
        ctx.stroke();
      }
    }

    // 4. Rail & dotted sea/air routes
    var edges = md.edges || [];
    var byId = md.byId || {};
    for (var ei = 0; ei < edges.length; ei++) {
      var ed = edges[ei];
      var na = byId[ed.a];
      var nb = byId[ed.b];
      if (!na || !nb || na.region === 'galaxy' || na.region === 'bombiras' || nb.region === 'galaxy' || nb.region === 'bombiras') continue;
      var pa = this._projectOverviewPoint(na.x, na.z, w, h);
      var pb = this._projectOverviewPoint(nb.x, nb.z, w, h);
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
      if (ed.kind === 'air' || ed.kind === 'sea') {
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.72)';
        ctx.lineWidth = 1.2;
      } else {
        ctx.setLineDash([]);
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = Math.max(1.2, (this._ovState._lastScale || 1.4) * 0.75);
      }
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // 5. Crisp station squares
    var nodes = md.nodes || [];
    var tileCols = {
      property: '#e879f9', blue: '#2563eb', red: '#ef4444', card: '#facc15',
      card_shop: '#22c55e', nice_card: '#fde047', airport: '#38bdf8', takara: '#f8fafc',
      super_card: '#f59e0b', card_bank_station: '#1d4ed8', dubbing_station: '#16a34a',
      shuyu_station: '#fb923c', heliport: '#0ea5e9', railway_ministry: '#7c3aed'
    };
    var sq = Math.max(3.6, Math.min(9, (this._ovState._lastScale || 1.4) * 2.5));
    for (var ni = 0; ni < nodes.length; ni++) {
      var nd = nodes[ni];
      if (!nd || nd.region === 'galaxy' || nd.region === 'bombiras') continue;
      var np = this._projectOverviewPoint(nd.x, nd.z, w, h);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(np.x - sq * 0.6, np.y - sq * 0.6, sq * 1.2, sq * 1.2);
      ctx.fillStyle = tileCols[nd.type] || '#3b82f6';
      ctx.fillRect(np.x - sq * 0.42, np.y - sq * 0.42, sq * 0.84, sq * 0.84);
      if (this._ovState && this._ovState.highlightNodeId === nd.id) {
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(np.x, np.y, sq * 2.2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(nd.name, np.x, np.y - sq * 2.6);
      }
    }
  };

  UIManager.prototype.updateOverviewMarkers = function (markersData) {
    this._lastOverviewMarkers = markersData;
    var layer = $('overview-markers-layer');
    var distBoard = $('ov-dist-board');
    if (!layer || !this._ovOpen || !markersData) return;

    var canvas = $('overview-map-canvas');
    var vw = (canvas && canvas.clientWidth) || markersData.width || window.innerWidth || 1280;
    var vh = (canvas && canvas.clientHeight) || markersData.height || window.innerHeight || 720;
    var md = (Momo && Momo.MapData) || {};
    var byId = md.byId || {};

    // Top-left dark navy scoreboard (Attachment 6!)
    var pls = Array.isArray(markersData.players) ? markersData.players : [];
    if (distBoard) {
      var dHtml = '';
      for (var d = 0; d < pls.length; d++) {
        var mp = pls[d];
        var cObj = Momo.Config.PLAYER_COLORS[mp.idx] || Momo.Config.PLAYER_COLORS[0];
        var colHex = mp.color || cObj.hex;
        var mpNode = (mp.nodeId && byId[mp.nodeId]) || null;
        var distTxt = (mpNode && mpNode.region === 'galaxy')
          ? ('銀河 太陽' + (typeof mp.dist === 'number' ? mp.dist : '--') + 'マス')
          : (mpNode && mpNode.region === 'bombiras')
            ? 'ボンビラス星'
            : ((typeof mp.dist === 'number' && isFinite(mp.dist)) ? ('あと ' + mp.dist + 'マス') : (mp.distLabel || '--'));
        var isNear = !(mpNode && mpNode.region === 'bombiras') && typeof mp.dist === 'number' && isFinite(mp.dist) && mp.dist >= 1 && mp.dist <= 6;
        dHtml +=
          '<div class="ov-dist-row">' +
            '<span class="ov-dist-icon">' + getIconSVG('overview_train', colHex, 28, { number: mp.idx + 1 }) + '</span>' +
            '<span class="ov-dist-name">' + escapeHtml(mp.name || ((mp.idx + 1) + 'P')) + (mp.hasBomby ? ' 貧' : '') + '</span>' +
            '<span class="ov-dist-val' + (isNear ? ' is-near' : '') + '">' + escapeHtml(distTxt) + '</span>' +
          '</div>';
      }
      if (distBoard._markerMarkup !== dHtml) {
        distBoard.innerHTML = dHtml;
        distBoard._markerMarkup = dHtml;
      }
    }

    var html = '';
    // Goal white-outlined magenta station pin
    var g = markersData.goal;
    if (g) {
      var gNode = (g.nodeId && byId[g.nodeId]) || null;
      var gPos = gNode ? this._projectOverviewPoint(gNode.x, gNode.z, vw, vh) : { x: g.screenX, y: g.screenY };
      if (typeof gPos.x === 'number' && typeof gPos.y === 'number') {
        html += '<div class="ov-marker-pin ov-marker-goal" style="left:' + Math.round(gPos.x) + 'px;top:' + Math.round(gPos.y) + 'px;">' +
          getIconSVG('overview_goal_station', '#d946ef', 48) + '</div>';
      }
    }

    var blocked = markersData.unchis || {};
    Object.keys(blocked).forEach(function (id) {
      var tile = byId[id];
      if (!tile || blocked[id] <= 0 || tile.region === 'galaxy' || tile.region === 'bombiras') return;
      var pos = this._projectOverviewPoint(tile.x, tile.z, vw, vh);
      html += '<span class="ov-marker-pin ov-marker-blocked" title="うんちで通行止め" style="left:' +
        Math.round(pos.x) + 'px;top:' + Math.round(pos.y) + 'px;">×</span>';
    }, this);

    // Player white-outlined mini steam locomotives (with anti-overlap fan offset!)
    var placed = [];
    var fanOffsets = [[0, 0], [28, -20], [-28, -20], [0, -40]];
    for (var i = 0; i < pls.length; i++) {
      var m = pls[i];
      var pNode = (m.nodeId && byId[m.nodeId]) || null;
      if (pNode && (pNode.region === 'galaxy' || pNode.region === 'bombiras')) continue;
      var ptPos = pNode ? this._projectOverviewPoint(pNode.x, pNode.z, vw, vh) : { x: m.screenX, y: m.screenY };
      if (typeof ptPos.x !== 'number' || typeof ptPos.y !== 'number') continue;
      var overlapCount = 0;
      for (var j = 0; j < placed.length; j++) {
        if (Math.abs(placed[j].x - ptPos.x) < 23 && Math.abs(placed[j].y - ptPos.y) < 23) overlapCount++;
      }
      placed.push(ptPos);
      var off = fanOffsets[Math.min(overlapCount, fanOffsets.length - 1)];
      var pCol = m.color || (Momo.Config.PLAYER_COLORS[m.idx] && Momo.Config.PLAYER_COLORS[m.idx].hex) || '#ef3b3b';
      html += '<div class="ov-marker-pin" style="left:' + Math.round(ptPos.x + off[0]) + 'px;top:' + Math.round(ptPos.y + off[1]) + 'px;">' +
        getIconSVG('overview_train', pCol, 40, { number: m.idx + 1 }) +
      '</div>';
    }
    if (layer._markerMarkup !== html) {
      layer.innerHTML = html;
      layer._markerMarkup = html;
    }
  };

  /* ---------------------------------------------------------
     6. Modals (Property, Cards, Shop, Target, Dice, Debt, Info)
     --------------------------------------------------------- */
  UIManager.prototype.isModalOpen = function () {
    var m = $('modal-layer');
    var pm = $('prop-station-layer');
    return !!(m && !m.classList.contains('hidden')) || !!(pm && !pm.classList.contains('hidden'));
  };

  UIManager.prototype.closeModal = function (resolveVal) {
    if (this._cardBusy) {
      $('modal-box').inert = false;
      $('modal-box').removeAttribute('aria-busy');
    }
    this._watchedCardView = null;
    this._cardBusy = null;
    var layer = $('modal-layer');
    var box = $('modal-box');
    this._spectatorMode = false;
    if (box) {
      box.classList.remove('is-prop-3tier');
      box.classList.remove('is-spectator-modal');
      box.onmouseover = null;
      box.onfocusin = null;
      box.onclick = null;
    }
    if (layer) {
      layer.classList.add('hidden');
      layer.classList.remove('has-prop-3tier');
      layer.onclick = null;
    }
    if (this._modalCleanupFn) {
      var cleanupFn = this._modalCleanupFn;
      this._modalCleanupFn = null;
      try { cleanupFn(); } catch (errClean) { /* ignore */ }
    }
    if (this._modalKeyHandler) {
      window.removeEventListener('keydown', this._modalKeyHandler, true);
      this._modalKeyHandler = null;
    }
    var prev = this._prevModalFocus;
    this._prevModalFocus = null;
    if (!inRoomChat() && prev && typeof prev.focus === 'function' && document.body.contains(prev) && !prev.disabled) {
      try { prev.focus(); } catch (err) { /* ignore */ }
    }
    if (this._modalResolve) {
      var res = this._modalResolve;
      this._modalResolve = null;
      res(resolveVal);
    }
    this._notifyOverlayHidden();
  };

  UIManager.prototype._applySpectatorBanner = function (box, mOpts) {
    if (!box || !mOpts || !mOpts.spectatorMode) return;
    box.classList.add('is-spectator-modal');
    if (!box.querySelector('#spectator-banner')) {
      var actorLabel = mOpts.actorName ? (escapeHtml(mOpts.actorName) + '社長') : '相手社長';
      box.insertAdjacentHTML('afterbegin', '<div class="spectator-banner" id="spectator-banner">' + actorLabel + 'が選択中…（観戦中）</div>');
    }
  };

  UIManager.prototype.updateSpectatorCursor = function (idx) {
    var propLayer = $('prop-station-layer');
    if (propLayer && !propLayer.classList.contains('hidden')) {
      this.updatePropertyStationMenuCursor(idx, true);
      return;
    }
    var box = $('modal-box');
    if (!box || !this.isModalOpen()) return;
    var items = box.querySelectorAll('.modal-row-item, .prop-row-item, .dice-choice-btn');
    for (var i = 0; i < items.length; i++) {
      var active = i === idx;
      items[i].classList.toggle('spectator-selected', active);
      if (active && typeof items[i].scrollIntoView === 'function') {
        try { items[i].scrollIntoView({ block: 'nearest' }); } catch (e) {}
      }
    }
  };

  UIManager.prototype._openModalPromise = function (renderFn, onCancelVal, mirrorOpts) {
    var self = this;
    var mOpts = mirrorOpts || {};
    var isSpectator = !!mOpts.spectatorMode;
    var savedFocus = isSpectator ? null : (this._prevModalFocus || document.activeElement);
    this.closeModal(null);
    this._prevModalFocus = savedFocus;
    this._spectatorMode = isSpectator;
    var layer = $('modal-layer');
    var box = $('modal-box');
    layer.classList.remove('hidden');
    layer.setAttribute('role', 'dialog');
    layer.setAttribute('aria-modal', 'true');
    function handleSpectatorOverlayTap() {
      if (!self._spectatorMode) return false;
      if (self.isRouletteStoppable && self.isRouletteStoppable()) {
        self.requestRouletteStop();
        return true;
      }
      if (self.isMessageOpen && self.isMessageOpen()) {
        self.advanceMessage();
        return true;
      }
      if (self.isCutinOpen && self.isCutinOpen()) {
        self.triggerCutinAdvance();
        return true;
      }
      return false;
    }
    layer.onclick = function (e) {
      if (handleSpectatorOverlayTap()) return;
      e.stopPropagation();
    };
    box.onclick = function (e) {
      if (handleSpectatorOverlayTap()) return;
      e.stopPropagation();
    };

    var lastReportedIdx = -1;
    function reportCursorFromTarget(target) {
      if (self._spectatorMode) return;
      if (!target || !target.closest) return;
      var btn = target.closest('.modal-row-item, .prop-row-item, .dice-choice-btn');
      if (!btn || !box.contains(btn)) return;
      var items = box.querySelectorAll('.modal-row-item, .prop-row-item, .dice-choice-btn');
      for (var i = 0; i < items.length; i++) {
        if (items[i] === btn) {
          if (i !== lastReportedIdx) {
            lastReportedIdx = i;
            if (self._mirrorHooks && typeof self._mirrorHooks.onModalCursor === 'function') {
              self._mirrorHooks.onModalCursor(i);
            }
          }
          break;
        }
      }
    }
    box.onmouseover = function (e) { reportCursorFromTarget(e.target); };
    box.onfocusin = function (e) { reportCursorFromTarget(e.target); };

    return new Promise(function (resolve) {
      self._modalResolve = function (val) {
        resolve(val);
      };
      self._modalKeyHandler = function (e) {
        if (inRoomChat(e.target)) return;
        if (self._spectatorMode || self._cardBusy) return;
        if (e.key === 'Tab') {
          self._trapTab(e, layer);
          return;
        }
        if (e.key === 'Escape' || e.key === 'Backspace') {
          if (document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA')) return;
          if (onCancelVal !== undefined) {
            e.preventDefault();
            self.closeModal(onCancelVal);
          }
        }
      };
      window.addEventListener('keydown', self._modalKeyHandler, true);
      renderFn(box, function (val) {
        if (self._spectatorMode) return;
        self.closeModal(val);
      });
      self._applySpectatorBanner(box, mOpts);
      var heading = box.querySelector('h2, h3, #modal-box-title, .modal-title, .modal-header-title');
      if (heading) {
        if (!heading.id) heading.id = 'modal-box-title';
        layer.setAttribute('aria-labelledby', heading.id);
        if (heading.classList.contains('modal-header-title') && !heading.querySelector('.mh-icon')) {
          heading.insertAdjacentHTML('afterbegin', '<span class="mh-icon" aria-hidden="true">' + getIconSVG('peach', '#ff6296', 22) + '</span>');
        }
      }
      if (!isSpectator && !inRoomChat() && !layer.contains(document.activeElement)) {
        self._focusFirstIn(layer);
      }
    });
  };

  UIManager.prototype.openPropertyBuyModal = function (player, nodeId, engine, mirrorOpts, onTrade) {
    if (this._switchOpenPropertyBuyModal) {
      return this._switchOpenPropertyBuyModal(player, nodeId, engine, mirrorOpts, onTrade);
    }
    var self = this;
    this.setTurnColor(player.idx);
    var propResult = { done: true, heroEvents: [] };

    return this._openModalPromise(function (box, finish) {
      box.classList.add('is-prop-3tier');
      var statusNote = '';

      function render() {
        var info = engine.getStationInfo(nodeId);
        var state = engine.getState();
        var curPlayer = state.players[player.idx];
        var props = (info && info.properties) || [];
        var discInfo = typeof engine.getEffectiveBuyPrice === 'function' ? engine.getEffectiveBuyPrice(curPlayer.idx, 1000) : {};
        var discountLabel = discInfo && discInfo.discountName ? (discInfo.discountName + '適用中！') : '';

        var ownedByMe = 0;
        for (var c = 0; c < props.length; c++) {
          if (props[c].ownerIdx === curPlayer.idx) ownedByMe++;
        }

        var monoHtml = '';
        if (props.length > 0 && ownedByMe === props.length) {
          monoHtml = '<div class="modal-subbanner monopoly">独占達成！この駅の物件収益が2倍になります！</div>';
        } else if (props.length > 0 && ownedByMe === props.length - 1) {
          monoHtml = '<div class="modal-subbanner">あと1件で独占達成！</div>';
        }

        var rowsHtml = '';
        for (var i = 0; i < props.length; i++) {
          var pr = props[i];
          var isMine = pr.ownerIdx === curPlayer.idx;
          var isUnowned = !(typeof pr.ownerIdx === 'number' && pr.ownerIdx >= 0);
          var buyCost = typeof pr.buyCost === 'number' ? pr.buyCost : pr.price;
          var canBuy = isUnowned && curPlayer.money >= buyCost;

          var ownerBadge = '<span class="tag-pill">空き</span>';
          if (!isUnowned && state.players[pr.ownerIdx]) {
            var oCol = Momo.Config.PLAYER_COLORS[pr.ownerIdx] || Momo.Config.PLAYER_COLORS[0];
            ownerBadge = '<span class="owner-badge" style="background:' + oCol.hex + ';">' +
              escapeHtml(state.players[pr.ownerIdx].name) + '</span>';
          }

          var priceDisplay = formatMoney(buyCost);
          var rateDisplay = Math.round((pr.rate || 0) * 100) + '%';
          var isUnaffordable = !canBuy;
          var subHint = escapeHtml(pr.category) + ' ／ 定価 ' + formatMoney(pr.price);

          rowsHtml +=
            '<button type="button" class="prop-row-item modal-row-item' + (isUnaffordable ? ' is-unaffordable' : '') + '" data-prop-id="' + escapeHtml(pr.id) + '" data-mode="' + 'buy' + '"' +
              ((!canBuy) ? ' disabled' : '') + '>' +
              '<span class="prop-col-name">' +
                '<span>' + escapeHtml(pr.name) + '</span>' +
                '<span class="prop-col-sub">' + subHint + '</span>' +
              '</span>' +
              '<span class="prop-col-price price-label">' + escapeHtml(priceDisplay) + '</span>' +
              '<span class="prop-col-rate">' + escapeHtml(rateDisplay) + '</span>' +
              '<span class="prop-col-owner">' + ownerBadge + '</span>' +
            '</button>';
        }

        var stName = info ? info.name : nodeId;
        var guideText = statusNote || ('物件駅！\n' + stName + '！ 物件を買うことができます！');

        box.innerHTML =
          '<div class="prop-top-bar" id="modal-box-title">' +
            '<span class="prop-top-who">' + escapeHtml(curPlayer.name) + '社長</span>' +
            '<span class="prop-top-mid">持ち金</span>' +
            '<span class="prop-top-money">' + escapeHtml(formatMoney(curPlayer.money)) + '</span>' +
          '</div>' +
          '<div class="prop-table-panel">' +
            (discountLabel ? '<div class="modal-subbanner">' + escapeHtml(discountLabel) + '</div>' : '') +
            monoHtml +
            rowsHtml +
          '</div>' +
          '<div class="prop-msg-panel">' +
            '<div class="prop-msg-text">' + escapeHtml(guideText) + '</div>' +
            '<button type="button" id="btn-prop-done" class="teal-pill-btn">購入を終わる [ESC]</button>' +
          '</div>';

        var propBtns = box.querySelectorAll('[data-prop-id]');
        for (var b = 0; b < propBtns.length; b++) {
          propBtns[b].onclick = function (e) {
            var pid = e.currentTarget.getAttribute('data-prop-id');
            var res = engine.buyProperty(player.idx, pid);
            if (res && res.ok) {
              statusNote = (res.propName || '物件') + ' を' + '購入しました！';
              if (res.monopolyAchieved) {
                statusNote += '\n' + stName + ' を独占！（収益2倍' + (res.heroRecruited ? (' ／ 歴史ヒーロー「' + res.heroRecruited.name + '」加入！') : '') + '）';
              }
              if (res.heroEntranceEvent) {
                propResult.heroEvents.push(res.heroEntranceEvent);
              }
              self.showToast((res.propName || '物件') + 'を購入しました！');
              self.updateHUD(engine.getState(), (Momo.App && Momo.App.engine) || engine);
              render();
            } else if (res && res.reason) {
              self.showToast(res.reason);
            }
          };
        }

        $('btn-prop-done').onclick = function () {
          finish(propResult);
        };
        self._applySpectatorBanner(box, mirrorOpts);
      }
      render();
    }, propResult, mirrorOpts);
  };

  // Prevent queued double clicks and Escape from confirming a second purchase.
  UIManager.prototype._stationTrade = async function (box, action) {
    if (this._spectatorMode || this._cardBusy || !this._modalResolve) return null;
    var modal = this._modalResolve;
    this._cardBusy = modal;
    box.setAttribute('aria-busy', 'true');
    box.inert = true;
    try {
      var result = await action();
      return this._modalResolve === modal ? result : null;
    } finally {
      if (this._cardBusy === modal) {
        this._cardBusy = null;
        box.inert = false;
        box.removeAttribute('aria-busy');
      }
    }
  };

  function handStamp(engine, idx) {
    var st = engine.getState();
    var p = st.players[idx];
    return JSON.stringify([p.money, p.cards, st.cardBank && st.cardBank[idx]]);
  }

  UIManager.prototype.refreshCardView = function (engine) {
    var view = this._watchedCardView;
    if (!view || !this.isModalOpen() || this._cardBusy) return;
    var stamp = handStamp(engine, view.idx);
    if (view.stamp !== stamp) {
      view.stamp = stamp;
      view.render(engine.getState().players[view.idx]);
    }
  };

  UIManager.prototype.watchCardView = function (engine, idx, render) {
    if (engine && engine.getState() && engine.getState().players[idx]) {
      this._watchedCardView = { idx: idx, stamp: handStamp(engine, idx), render: render };
    }
  };

  UIManager.prototype.openCardBagModal = function (player, options, mirrorOpts) {
    var opts = options || {};
    var mOpts = mirrorOpts || (opts.spectatorMode ? opts : null);
    var self = this;
    var discardMode = !!opts.discardMode;
    this.setTurnColor(player.idx);

    return this._openModalPromise(function (box, finish) {
      function fillBag(player) {
      var cards = player.cards || [];
      var excludeUid = opts.excludeUid || null;
      var rowsHtml = '';

      if (cards.length === 0) {
        rowsHtml = '<div style="padding:18px;text-align:center;font-weight:800;color:#6b5847;">カードを1枚も持っていません。</div>';
      } else {
        var hasDubbingCopyCandidate = false;
        for (var dck = 0; dck < cards.length; dck++) {
          var dcInst = cards[dck];
          if (!dcInst || dcInst.id === 'dubbing') continue;
          var dcDef = (Momo.ContentData && Momo.ContentData.CARDS_BY_ID && Momo.ContentData.CARDS_BY_ID[dcInst.id]) || {};
          if (!dcDef.isDevil && dcDef.category !== 'devil' && dcDef.keepable !== false) {
            hasDubbingCopyCandidate = true;
            break;
          }
        }
        for (var i = 0; i < cards.length; i++) {
          var inst = cards[i];
          if (!inst) continue;
          if (excludeUid && inst.uid === excludeUid) continue;
          var def = (Momo.ContentData && Momo.ContentData.CARDS_BY_ID && Momo.ContentData.CARDS_BY_ID[inst.id]) || {};
          var isPassive = !!(def.isDevil || def.category === 'devil' || (def.passive && def.id !== 'tora'));
          var isDubbingAlone = (def.id === 'dubbing' && !hasDubbingCopyCandidate);
          var isDisabled = discardMode
            ? !!(def.isDevil || def.category === 'devil' || def.keepable === false)
            : (isPassive || isDubbingAlone || (opts.disabledCardUids && opts.disabledCardUids.indexOf(inst.uid) >= 0) || (opts.disableMove && def.category === 'move') || (opts.onlyPropertyCards && (def.category !== 'property' || def.id === 'bukken_tobi')));
          var usesLeft = typeof inst.usesLeft === 'number' ? inst.usesLeft : (def.uses || 1);
          var usesBadge = inst.turnsLeft ? ('残り' + inst.turnsLeft + '回') : (def.uses > 1 || def.isShuyu || (typeof inst.usesLeft === 'number' && inst.usesLeft > 1)) ? ('残り' + usesLeft + '回') : '';
          rowsHtml +=
            '<button type="button" class="modal-row-item" data-card-uid="' + escapeHtml(inst.uid) + '"' + (isDisabled ? ' disabled' : '') + '>' +
              '<div class="row-main">' +
                '<div class="row-title">' + escapeHtml(def.name || inst.id) +
                  (inst.source ? ' <small class="card-source">' + escapeHtml(inst.source) + '</small>' : '') +
                  (usesBadge ? ' <span class="tag-pill">' + usesBadge + '</span>' : '') +
                  (isPassive ? ' <span class="tag-pill">自動効果</span>' : '') +
                '</div>' +
                '<div class="row-sub">' + escapeHtml(def.desc || '') + '</div>' +
              '</div>' +
              '<div class="row-meta">' +
                '<span class="price-label">' + (discardMode ? (isDisabled ? '不可' : 'えらぶ') : (isPassive ? '所持中' : (isDisabled ? '不可' : 'つかう'))) + '</span>' +
              '</div>' +
            '</button>';
        }
      }

      box.innerHTML =
        '<div class="modal-header">' +
          '<span class="modal-header-title">' + escapeHtml(opts.title || (discardMode ? 'すてるカードを選択' : 'カードをつかう')) + '</span>' +
          '<span class="modal-header-money">' + escapeHtml(player.name) + '社長 ／ ' + cards.length + '枚</span>' +
        '</div>' +
        '<div class="modal-body">' +
          (opts.subtitle ? '<div class="modal-subbanner">' + escapeHtml(opts.subtitle) + '</div>' : '') +
          '<div class="modal-list">' + rowsHtml + '</div>' +
        '</div>' +
        '<div class="modal-footer">' +
          '<span style="font-size:12px;font-weight:800;color:#5b4938;">' + (discardMode ? '対象のカードを選んでください' : '使うカードを選んでください') + '</span>' +
          '<button type="button" id="btn-card-cancel" class="btn-action-secondary">やめる [ESC]</button>' +
        '</div>';

      var cBtns = box.querySelectorAll('[data-card-uid]');
      for (var b = 0; b < cBtns.length; b++) {
        cBtns[b].onclick = function (e) {
          var uid = e.currentTarget.getAttribute('data-card-uid');
          finish({ action: discardMode ? 'discard' : 'use', cardUid: uid });
        };
      }
      $('btn-card-cancel').onclick = function () {
        finish({ action: 'cancel', cardUid: null });
      };
      self._applySpectatorBanner(box, mOpts);
      }
      fillBag(player);
      self.watchCardView(Momo.App && Momo.App.engine, player.idx, fillBag);
    }, { action: 'cancel', cardUid: null }, mOpts);
  };

  UIManager.prototype.openCardShopModal = function (player, shopCards, engine, mirrorOpts) {
    var self = this;
    this.setTurnColor(player.idx);
    var isSpectator = !!(mirrorOpts && mirrorOpts.spectatorMode);

    return this._openModalPromise(function (box, finish) {
      function render(restoreCardId) {
        var curPlayer = engine.getState().players[player.idx];
        var maxCards = Momo.Config.MAX_CARDS || 8;
        var isFull = curPlayer.cards.length >= maxCards;
        var canSellCards = !isSpectator && curPlayer.cards && curPlayer.cards.length > 0;
        var rowsHtml = '';

        for (var i = 0; i < shopCards.length; i++) {
          var card = shopCards[i];
          var canAfford = curPlayer.money >= card.price;
          rowsHtml +=
            '<button type="button" class="modal-row-item" data-shop-card-id="' + escapeHtml(card.id) + '"' + (!canAfford ? ' disabled' : '') + '>' +
              '<div class="row-main">' +
                '<div class="row-title">' + escapeHtml(card.name) + '</div>' +
                '<div class="row-sub">' + escapeHtml(card.desc || '') + '</div>' +
              '</div>' +
              '<div class="row-meta">' +
                '<span class="price-label">' + escapeHtml(formatMoney(card.price)) + '</span>' +
              '</div>' +
            '</button>';
        }

        box.innerHTML =
          '<div class="modal-header">' +
            '<span class="modal-header-title">カード売場</span>' +
            '<span class="modal-header-money">' + escapeHtml(curPlayer.name) + '社長 ／ ' + escapeHtml(formatMoney(curPlayer.money)) + '</span>' +
          '</div>' +
          '<div class="card-shop-mode-tabs" role="tablist" aria-label="カード売場メニュー">' +
            '<button type="button" id="btn-shop-tab-buy" class="card-shop-tab is-active" role="tab" aria-selected="true">🛒 カードを買う</button>' +
            '<button type="button" id="btn-shop-tab-sell" class="card-shop-tab" role="tab" aria-selected="false"' + (canSellCards ? '' : ' disabled') + '>💰 カードを売る（所持 ' + curPlayer.cards.length + '枚）</button>' +
          '</div>' +
          '<div class="modal-body">' +
            (isFull ? '<div class="modal-subbanner">手持ちカードがいっぱい（' + maxCards + '枚）です。購入すると入れ替えるカードを選べます。</div>' : '') +
            '<div class="modal-list">' + rowsHtml + '</div>' +
          '</div>' +
          '<div class="modal-footer">' +
            '<span style="font-size:12px;font-weight:800;color:#5b4938;">カード袋: ' + curPlayer.cards.length + '/' + maxCards + '枚</span>' +
            '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">' +
              (canSellCards ? '<button type="button" id="btn-shop-sell-cards" class="teal-pill-btn">手持ちカードを売る</button>' : '') +
              '<button type="button" id="btn-shop-done" class="teal-pill-btn">お店を出る [ESC]</button>' +
            '</div>' +
          '</div>';

        var sBtns = box.querySelectorAll('[data-shop-card-id]');
        for (var b = 0; b < sBtns.length; b++) {
          sBtns[b].onclick = async function (e) {
            if (isSpectator || self._cardBusy) return;
            var cid = e.currentTarget.getAttribute('data-shop-card-id');
            var pickedCard = null;
            for (var si = 0; si < shopCards.length; si++) {
              if (shopCards[si] && shopCards[si].id === cid) {
                pickedCard = shopCards[si];
                break;
              }
            }
            if (curPlayer.cards.length >= maxCards) {
              finish({ buyCardId: cid, needReplace: true, cardDef: pickedCard });
              return;
            }
            var res = await self._stationTrade(box, function () { return engine.buyCardFromShop(player.idx, cid); });
            if (res && res.ok) {
              self.showToast((res.def ? res.def.name : 'カード') + 'を購入しました！');
              self.updateHUD(engine.getState(), (Momo.App && Momo.App.engine) || engine);
              render(cid);
            } else if (res && res.reason) {
              self.showToast(res.reason);
            }
          };
        }
        var tabSellBtn = $('btn-shop-tab-sell');
        if (tabSellBtn && !tabSellBtn.disabled) {
          tabSellBtn.onclick = function () {
            finish({ openSell: true });
          };
        }
        var sellBtn = $('btn-shop-sell-cards');
        if (sellBtn) {
          sellBtn.onclick = function () {
            finish({ openSell: true });
          };
        }
        $('btn-shop-done').onclick = function () {
          finish({ done: true });
        };
        self._applySpectatorBanner(box, mirrorOpts);
        if (restoreCardId && !isSpectator) {
          var nextFocusBtn = box.querySelector('[data-shop-card-id="' + restoreCardId + '"]:not([disabled])') || $('btn-shop-done');
          if (nextFocusBtn && typeof nextFocusBtn.focus === 'function') {
            try { if (!inRoomChat()) nextFocusBtn.focus({ preventScroll: true }); } catch (errFocus) {}
          }
        }
      }
      render();
      self.watchCardView(engine, player.idx, function () { render(); });
    }, { done: true }, mirrorOpts);
  };

  UIManager.prototype.openCardReplaceModal = function (player, newCardDef, opts, mirrorOpts) {
    var p = player || { idx: 0, name: '社長', cards: [] };
    var o = opts || {};
    var mode = o.mode === 'shop' ? 'shop' : 'draw';
    var mOpts = mirrorOpts || (o.spectatorMode ? o : null);
    if (typeof p.idx === 'number') this.setTurnColor(p.idx);

    var cardsById = (Momo.ContentData && Momo.ContentData.CARDS_BY_ID) || {};
    var resolvedNew = (typeof newCardDef === 'string')
      ? (cardsById[newCardDef] || { id: newCardDef, name: newCardDef, desc: '' })
      : (newCardDef || {});
    if (resolvedNew.id && !resolvedNew.name && cardsById[resolvedNew.id]) {
      resolvedNew = Object.assign({}, cardsById[resolvedNew.id], resolvedNew);
    }
    var newName = resolvedNew.name || resolvedNew.id || '新しいカード';
    var newDesc = resolvedNew.desc || '';
    var shopPrice = (typeof o.price === 'number' && isFinite(o.price))
      ? o.price
      : ((typeof resolvedNew.price === 'number' && isFinite(resolvedNew.price)) ? resolvedNew.price : null);
    var bannerLabel = mode === 'shop' ? '今回買うカード' : '今回引いたカード';
    var headerTitle = o.title || (mode === 'shop' ? 'カード購入 — 入れ替え選択' : 'カード袋がいっぱいです！');
    var discardLabel = mode === 'shop' ? '買わずにやめる' : '今回引いたカードを捨てる';
    var maxCards = (Momo.Config && Momo.Config.MAX_CARDS) || 8;

    return this._openModalPromise(function (box, finish) {
      var cards = Array.isArray(p.cards) ? p.cards : [];
      var rowsHtml = '';
      for (var i = 0; i < cards.length; i++) {
        var inst = cards[i];
        if (!inst) continue;
        var def = cardsById[inst.id] || {};
        var isLocked = !!(def.isDevil || def.category === 'devil' || def.keepable === false);
        var usesLeft = typeof inst.usesLeft === 'number' ? inst.usesLeft : (def.uses || 1);
        var usesBadge = (def.uses > 1 || def.isShuyu || (typeof inst.usesLeft === 'number' && inst.usesLeft > 1))
          ? ('残り' + usesLeft + '回')
          : '';
        rowsHtml +=
          '<button type="button" class="modal-row-item card-replace-row' + (isLocked ? ' is-locked' : '') + '" data-replace-uid="' + escapeHtml(inst.uid) + '"' + (isLocked ? ' disabled' : '') + '>' +
            '<div class="row-main">' +
              '<div class="row-title">' + escapeHtml(def.name || inst.name || inst.id) +
                (usesBadge ? ' <span class="tag-pill">' + usesBadge + '</span>' : '') +
                (isLocked ? ' <span class="tag-pill is-devil">入替不可</span>' : '') +
              '</div>' +
              '<div class="row-sub">' + escapeHtml(def.desc || '') + '</div>' +
            '</div>' +
            '<div class="row-meta">' +
              '<span class="price-label">' + (isLocked ? '不可' : 'これと入替') + '</span>' +
            '</div>' +
          '</button>';
      }

      box.innerHTML =
        '<div class="modal-header">' +
          '<span class="modal-header-title">' + escapeHtml(headerTitle) + '</span>' +
          '<span class="modal-header-money">' + escapeHtml(p.name || '社長') + '社長 ／ ' + cards.length + '/' + maxCards + '枚</span>' +
        '</div>' +
        '<div class="modal-body card-replace-body">' +
          '<div class="card-replace-new-banner">' +
            '<div class="card-replace-new-head">' +
              '<span class="card-replace-badge">' + escapeHtml(bannerLabel) + '</span>' +
              '<strong class="card-replace-new-name">' + escapeHtml(newName) + '</strong>' +
              ((mode === 'shop' && shopPrice !== null)
                ? '<span class="card-replace-price-badge">' + escapeHtml(formatMoney(shopPrice)) + '</span>'
                : '') +
            '</div>' +
            (newDesc ? '<div class="card-replace-new-desc">' + escapeHtml(newDesc) + '</div>' : '') +
          '</div>' +
          '<div class="card-replace-list-hint">入れ替えて捨てる手持ちカードを選んでください：</div>' +
          '<div class="modal-list card-replace-list">' +
            (rowsHtml || '<div style="padding:12px;text-align:center;font-weight:800;color:#6b5847;">手持ちカードがありません。</div>') +
          '</div>' +
        '</div>' +
        '<div class="modal-footer">' +
          '<span style="font-size:12px;font-weight:800;color:#5b4938;">[ESC] でも' + escapeHtml(discardLabel) + '</span>' +
          '<button type="button" id="btn-replace-discard-new" class="btn-replace-discard-new">' + escapeHtml(discardLabel) + '</button>' +
        '</div>';

      var rBtns = box.querySelectorAll('[data-replace-uid]');
      for (var b = 0; b < rBtns.length; b++) {
        rBtns[b].onclick = function (e) {
          var uid = e.currentTarget.getAttribute('data-replace-uid');
          finish({ action: 'replace', replaceUid: uid });
        };
      }
      var discardBtn = $('btn-replace-discard-new');
      if (discardBtn) {
        discardBtn.onclick = function () {
          finish({ action: 'discard_new' });
        };
      }
    }, { action: 'discard_new' }, mOpts);
  };

  UIManager.prototype.openLocalSaveSelectModal = function (saves, callbacks) {
    var self = this;
    var cbs = callbacks || {};
    var currentRaw = Array.isArray(saves)
      ? saves.slice()
      : ((Momo.Engine && typeof Momo.Engine.listLocalSaves === 'function') ? Momo.Engine.listLocalSaves() : []);

    return this._openModalPromise(function (box, finish) {
      function refreshList(candidate) {
        if (Array.isArray(candidate)) {
          currentRaw = candidate.slice();
        } else if (Momo.Engine && typeof Momo.Engine.listLocalSaves === 'function') {
          currentRaw = Momo.Engine.listLocalSaves();
        }
      }

      function render(focusSelector) {
        var slots = normalizeSaveSlots(currentRaw, 'セーブ ');
        var rowsHtml = '';
        for (var i = 0; i < 5; i++) {
          var sv = slots[i];
          var isEmpty = sv.isEmpty;
          var playersNote = (!isEmpty && sv.playerNames.length > 0)
            ? ('（' + sv.playerNames.slice(0, 4).join('・') + (sv.playerNames.length > 4 ? ' ほか' : '') + '）')
            : '';
          var timeLabel = sv.savedAtText ? ('保存: ' + sv.savedAtText) : '';
          rowsHtml +=
            '<div id="local-save-slot-' + i + '" class="local-save-row' + (isEmpty ? ' is-empty' : '') + '" data-local-save-row="' + i + '">' +
              '<div class="local-save-top">' +
                '<span class="cont-save-idx">' + (i + 1) + '枠</span>' +
                '<input type="text" id="local-save-name-' + i + '" class="text-input local-save-name-input" maxlength="24" data-local-save-name="' + i + '" value="' + escapeHtml(sv.name) + '" aria-label="セーブスロット' + (i + 1) + 'の名前"' + (isEmpty ? ' disabled' : '') + '>' +
                '<button type="button" class="btn-action-secondary local-save-btn" data-local-save-rename="' + i + '"' + (isEmpty ? ' disabled' : '') + '>名前変更</button>' +
              '</div>' +
              '<div class="local-save-bottom">' +
                '<div class="local-save-meta">' +
                  '<span class="local-save-summary">' + escapeHtml(isEmpty ? '空きスロット（セーブデータなし）' : (sv.summary + playersNote)) + '</span>' +
                  (timeLabel ? '<span class="local-save-time">' + escapeHtml(timeLabel) + '</span>' : '') +
                '</div>' +
                '<div class="local-save-actions">' +
                  '<button type="button" class="btn-action-primary local-save-btn" data-local-save-load="' + i + '"' + (isEmpty ? ' disabled' : '') + '>つづきから</button>' +
                  '<button type="button" class="btn-action-secondary btn-save-delete local-save-btn" data-local-save-delete="' + i + '"' + (isEmpty ? ' disabled' : '') + '>削除</button>' +
                '</div>' +
              '</div>' +
            '</div>';
        }

        box.innerHTML =
          '<div class="modal-header">' +
            '<span class="modal-header-title">つづきから — セーブデータ選択（1〜5枠）</span>' +
            '<span class="modal-header-money">ローカル保存</span>' +
          '</div>' +
          '<div class="modal-body local-save-modal-body">' +
            '<div class="local-save-list">' + rowsHtml + '</div>' +
          '</div>' +
          '<div class="modal-footer">' +
            '<span style="font-size:12px;font-weight:800;color:#5b4938;">再開したいセーブ枠を選んでください（名前変更・削除可）</span>' +
            '<button type="button" id="btn-local-save-close" class="btn-action-secondary">もどる [ESC]</button>' +
          '</div>';

        box.querySelectorAll('[data-local-save-load]').forEach(function (btn) {
          btn.onclick = function () {
            if (btn.disabled) return;
            var sIdx = clampSaveSlotIdx(btn.getAttribute('data-local-save-load'));
            if (typeof cbs.onLoad === 'function') cbs.onLoad(sIdx);
            finish({ action: 'load', slotIdx: sIdx });
          };
        });

        box.querySelectorAll('[data-local-save-row]').forEach(function (row) {
          row.onclick = function (e) {
            if (row.classList.contains('is-empty')) return;
            if (e && e.target && e.target.closest && e.target.closest('input, button')) return;
            var sIdx = clampSaveSlotIdx(row.getAttribute('data-local-save-row'));
            if (typeof cbs.onLoad === 'function') cbs.onLoad(sIdx);
            finish({ action: 'load', slotIdx: sIdx });
          };
        });

        box.querySelectorAll('[data-local-save-rename]').forEach(function (btn) {
          btn.onclick = function () {
            if (btn.disabled) return;
            var sIdx = clampSaveSlotIdx(btn.getAttribute('data-local-save-rename'));
            var inp = box.querySelector('[data-local-save-name="' + sIdx + '"]');
            var newName = inp ? String(inp.value || '').trim() : '';
            if (!newName) {
              self.showToast('セーブ名を入力してください');
              return;
            }
            if (typeof cbs.onRename === 'function') {
              var cbRes = cbs.onRename(sIdx, newName);
              if (currentRaw[sIdx]) currentRaw[sIdx].name = newName;
              refreshList(cbRes);
            } else if (Momo.Engine && typeof Momo.Engine.renameLocalSlot === 'function') {
              Momo.Engine.renameLocalSlot(sIdx, newName);
              refreshList();
            } else if (currentRaw[sIdx]) {
              currentRaw[sIdx].name = newName;
            }
            self.showToast((sIdx + 1) + '枠の名前を「' + newName + '」に変更しました');
            render('[data-local-save-rename="' + sIdx + '"]');
          };
        });

        box.querySelectorAll('[data-local-save-delete]').forEach(function (btn) {
          btn.onclick = function () {
            if (btn.disabled) return;
            var sIdx = clampSaveSlotIdx(btn.getAttribute('data-local-save-delete'));
            if (typeof cbs.onDelete === 'function') {
              var cbRes = cbs.onDelete(sIdx);
              currentRaw[sIdx] = { slotIdx: sIdx, exists: false, empty: true, name: 'セーブ ' + (sIdx + 1) };
              refreshList(cbRes);
            } else if (Momo.Engine && typeof Momo.Engine.clearLocalSlot === 'function') {
              Momo.Engine.clearLocalSlot(sIdx);
              refreshList();
            } else {
              currentRaw[sIdx] = { slotIdx: sIdx, exists: false, empty: true, name: 'セーブ ' + (sIdx + 1) };
            }
            self.showToast((sIdx + 1) + '枠のセーブデータを削除しました');
            render('#btn-local-save-close');
          };
        });

        var closeBtn = $('btn-local-save-close');
        if (closeBtn) {
          closeBtn.onclick = function () { finish(null); };
        }
        if (focusSelector) {
          var fEl = box.querySelector(focusSelector);
          if (fEl && !fEl.disabled && typeof fEl.focus === 'function') {
            try { if (!inRoomChat()) fEl.focus({ preventScroll: true }); } catch (errF) {}
          }
        }
      }
      render();
    }, null);
  };

  UIManager.prototype.openUnchiTargetModal = function (engine, mirrorOpts) {
    var tiles = engine.getUnchiTargets().map(function (tile) {
      var type = NODE_TYPE_LABELS[tile.type] || '通過マス';
      return { id:tile.id, label:engine.getUnchiTargetLabel(tile) + '　' + type };
    });
    return this._openModalPromise(function (box, finish) {
      box.innerHTML =
        '<div class="modal-header"><h2 class="modal-header-title">うんちを置くマス</h2></div>' +
        '<div class="modal-body"><p>各社長がサイコロで動ける範囲から、線路沿いに6マスより遠いマスを選べます。</p>' +
        '<label for="unchi-tile-search">駅・マスを絞り込む</label><input id="unchi-tile-search" type="search" class="text-input">' +
        '<label for="unchi-tile-list">設置先</label><select id="unchi-tile-list" class="text-input" size="7"></select></div>' +
        '<div class="modal-footer"><span id="unchi-tile-status" role="status"></span>' +
        '<button type="button" id="btn-unchi-cancel" class="btn-action-secondary">やめる</button>' +
        '<button type="button" id="btn-unchi-place" class="btn-start-cta" disabled>置く</button></div>';
      var search = $('unchi-tile-search');
      var select = $('unchi-tile-list');
      var confirm = $('btn-unchi-place');
      select.style.width = '100%';
      search.style.display = 'block';
      function updateOptions() {
        var query = search.value.trim().toLowerCase();
        var match = tiles.filter(function (tile) { return tile.label.toLowerCase().indexOf(query) >= 0; });
        select.replaceChildren.apply(select, match.map(function (tile) { return new Option(tile.label,tile.id); }));
        select.selectedIndex = -1;
        confirm.disabled = true;
        $('unchi-tile-status').textContent = match.length ? match.length + 'か所' : '置けるマスがありません';
      }
      search.oninput = updateOptions;
      select.onchange = function () { confirm.disabled = !select.value; };
      confirm.onclick = function () { if (select.value) finish(select.value); };
      $('btn-unchi-cancel').onclick = function () { finish(null); };
      updateOptions();
    }, null, mirrorOpts);
  };

  UIManager.prototype.openTargetPlayerModal = function (players, selfIdx, title, subtitle, mirrorOpts) {
    this.setTurnColor(selfIdx);
    return this._openModalPromise(function (box, finish) {
      var rowsHtml = '';
      for (var i = 0; i < players.length; i++) {
        if (i === selfIdx) continue;
        var pl = players[i];
        var col = Momo.Config.PLAYER_COLORS[i] || Momo.Config.PLAYER_COLORS[0];
        rowsHtml +=
          '<button type="button" class="modal-row-item" data-target-idx="' + i + '">' +
            '<div class="row-main">' +
              '<div class="row-title"><span class="mini-dot" style="display:inline-block;background:' + col.hex + ';vertical-align:middle;margin-right:6px;"></span>' + escapeHtml(pl.name) + '社長</div>' +
              '<div class="row-sub">持ち金: ' + escapeHtml(formatMoney(pl.money)) + ' ／ カード ' + (pl.cards ? pl.cards.length : 0) + '枚</div>' +
            '</div>' +
            '<div class="row-meta"><span class="price-label">えらぶ</span></div>' +
          '</button>';
      }

      box.innerHTML =
        '<div class="modal-header">' +
          '<span class="modal-header-title">' + escapeHtml(title || '対象の社長を選択') + '</span>' +
          '<span class="modal-header-money">' + escapeHtml(players[selfIdx].name) + '社長</span>' +
        '</div>' +
        '<div class="modal-body">' +
          (subtitle ? '<div class="modal-subbanner">' + escapeHtml(subtitle) + '</div>' : '') +
          '<div class="modal-list">' + rowsHtml + '</div>' +
        '</div>' +
        '<div class="modal-footer">' +
          '<span></span>' +
          '<button type="button" id="btn-target-cancel" class="btn-action-secondary">やめる [ESC]</button>' +
        '</div>';

      var btns = box.querySelectorAll('[data-target-idx]');
      for (var b = 0; b < btns.length; b++) {
        btns[b].onclick = function (e) {
          finish(parseInt(e.currentTarget.getAttribute('data-target-idx'), 10));
        };
      }
      $('btn-target-cancel').onclick = function () {
        finish(null);
      };
    }, null, mirrorOpts);
  };

  UIManager.prototype.openCustomDiceModal = function (player, cardName, mirrorOpts) {
    this.setTurnColor(player.idx);
    return this._openModalPromise(function (box, finish) {
      var diceIcon = getIconSVG('dice', null, 24);
      var btnsHtml = '';
      for (var n = 1; n <= 6; n++) {
        btnsHtml += '<button type="button" class="dice-choice-btn" data-steps="' + n + '" style="display:inline-flex;align-items:center;justify-content:center;gap:8px;">' + diceIcon + '<span>' + n + '</span></button>';
      }
      box.innerHTML =
        '<div class="modal-header">' +
          '<span class="modal-header-title">' + escapeHtml(cardName || 'スペシャルカード') + '</span>' +
          '<span class="modal-header-money">' + escapeHtml(player.name) + '社長</span>' +
        '</div>' +
        '<div class="modal-body">' +
          '<div class="modal-subbanner">進みたいマス目（1〜6）を選んでください！</div>' +
          '<div class="dice-choice-grid">' + btnsHtml + '</div>' +
        '</div>' +
        '<div class="modal-footer">' +
          '<span></span>' +
          '<button type="button" id="btn-dice-cancel" class="btn-action-secondary">やめる [ESC]</button>' +
        '</div>';

      var btns = box.querySelectorAll('[data-steps]');
      for (var b = 0; b < btns.length; b++) {
        btns[b].onclick = function (e) {
          finish(parseInt(e.currentTarget.getAttribute('data-steps'), 10));
        };
      }
      $('btn-dice-cancel').onclick = function () {
        finish(null);
      };
    }, null, mirrorOpts);
  };

  UIManager.prototype.openAirportModal = function (player, airports, mirrorOpts) {
    this.setTurnColor(player.idx);
    var goalName = (airports && airports[0] && airports[0].goalName) || '';
    return this._openModalPromise(function (box, finish) {
      var rowsHtml = '';
      for (var i = 0; i < airports.length; i++) {
        var ap = airports[i];
        var apId = ap.nodeId || ap.id;
        var feeTxt = ap.fee > 0 ? ('運賃 ' + formatMoney(ap.fee)) : '無料';
        var distVal = typeof ap.distToGoal === 'number' ? ap.distToGoal : null;
        var distBadge = distVal === 0
          ? '<span class="price-label" style="background:#db1a74;">目的地！</span>'
          : (distVal !== null ? ('<span class="price-label">目的地まで あと' + distVal + 'マス</span>') : '<span class="price-label">フライト</span>');
        rowsHtml +=
          '<button type="button" class="modal-row-item" data-airport-id="' + escapeHtml(apId) + '">' +
            '<div class="row-main">' +
              '<div class="row-title">' + escapeHtml(ap.name) + '</div>' +
              '<div class="row-sub">' + escapeHtml(feeTxt) + ' / フライト</div>' +
            '</div>' +
            '<div class="row-meta">' + distBadge + '</div>' +
          '</button>';
      }
      box.innerHTML =
        '<div class="modal-header">' +
          '<span class="modal-header-title">空港から空の旅！' + (goalName ? ('（目的地: ' + escapeHtml(goalName) + '）') : '') + '</span>' +
          '<span class="modal-header-money">' + escapeHtml(player.name) + '社長</span>' +
        '</div>' +
        '<div class="modal-body">' +
          '<div class="modal-subbanner">飛び先の空港を選んでください' + (goalName ? ('（目的地「' + escapeHtml(goalName) + '」まで近い順に並んでいます）') : '') + '。</div>' +
          '<div class="modal-list">' + rowsHtml + '</div>' +
        '</div>' +
        '<div class="modal-footer">' +
          '<span></span>' +
          '<button type="button" id="btn-airport-stay" class="btn-action-secondary">飛ばない [ESC]</button>' +
        '</div>';

      var btns = box.querySelectorAll('[data-airport-id]');
      for (var b = 0; b < btns.length; b++) {
        btns[b].onclick = function (e) {
          finish(e.currentTarget.getAttribute('data-airport-id'));
        };
      }
      $('btn-airport-stay').onclick = function () {
        finish(null);
      };
    }, null, mirrorOpts);
  };

  UIManager.prototype.openWarpStationModal = function (player, title, subtitle, candidates, mirrorOpts) {
    if (player && typeof player.idx === 'number') this.setTurnColor(player.idx);
    var sorted = Array.isArray(candidates) ? candidates.slice() : [];
    sorted.sort(function (a, b) {
      var da = typeof a.distToGoal === 'number' ? a.distToGoal : 9999;
      var db = typeof b.distToGoal === 'number' ? b.distToGoal : 9999;
      if (da !== db) return da - db;
      return String(a.name || '').localeCompare(String(b.name || ''));
    });
    return this._openModalPromise(function (box, finish) {
      var rowsHtml = '';
      for (var i = 0; i < sorted.length; i++) {
        var c = sorted[i];
        var d = typeof c.distToGoal === 'number' ? c.distToGoal : null;
        var distBadge = d === 0
          ? '<span class="price-label" style="background:#db1a74;">目的地！</span>'
          : (d !== null ? ('<span class="price-label">目的地まで あと' + d + 'マス</span>') : '<span class="price-label">移動</span>');
        rowsHtml +=
          '<button type="button" class="modal-row-item" data-warp-node="' + escapeHtml(c.nodeId || c.id) + '">' +
            '<div class="row-main">' +
              '<div class="row-title">' + escapeHtml(c.name || c.nodeId) + '</div>' +
              '<div class="row-sub">' + escapeHtml(c.sub || c.region || '') + '</div>' +
            '</div>' +
            '<div class="row-meta">' + distBadge + '</div>' +
          '</button>';
      }
      if (!rowsHtml) {
        rowsHtml = '<div class="modal-subbanner">移動できる駅が見つかりません</div>';
      }
      box.innerHTML =
        '<div class="modal-header">' +
          '<span class="modal-header-title">' + escapeHtml(title || '飛び先を選ぶ') + '</span>' +
          '<span class="modal-header-money">' + escapeHtml((player && player.name) || '') + '社長</span>' +
        '</div>' +
        '<div class="modal-body">' +
          (subtitle ? '<div class="modal-subbanner">' + escapeHtml(subtitle) + '</div>' : '') +
          '<div class="modal-list">' + rowsHtml + '</div>' +
        '</div>' +
        '<div class="modal-footer">' +
          '<span></span>' +
          '<button type="button" id="btn-warp-cancel" class="btn-action-secondary">やめる [ESC]</button>' +
        '</div>';

      var btns = box.querySelectorAll('[data-warp-node]');
      for (var b = 0; b < btns.length; b++) {
        btns[b].onclick = function (e) {
          finish(e.currentTarget.getAttribute('data-warp-node'));
        };
      }
      $('btn-warp-cancel').onclick = function () {
        finish(null);
      };
    }, null, mirrorOpts);
  };

  UIManager.prototype.openPropertySellModal = function (playerIdx, engine, mirrorOpts) {
    this.setTurnColor(playerIdx);
    return this._openModalPromise(function (box, finish) {
      var state = engine.getState();
      var pl = state.players[playerIdx];
      var owned = collectOwnedProperties(state, playerIdx);
      var rowsHtml = '';
      for (var i = 0; i < owned.length; i++) {
        var item = owned[i];
        rowsHtml +=
          '<button type="button" class="modal-row-item" data-sell-prop="' + escapeHtml(item.id) + '">' +
            '<div class="row-main">' +
              '<div class="row-title">' + escapeHtml(item.name) + '（' + escapeHtml(item.stationName || '') + '）</div>' +
              '<div class="row-sub">' + escapeHtml(item.category || '') + (item.level > 1 ? (' / Lv.' + item.level) : '') + '</div>' +
            '</div>' +
            '<div class="row-meta"><span class="price-label">売却 +' + escapeHtml(formatMoney(item.sellPrice)) + '</span></div>' +
          '</button>';
      }
      if (!rowsHtml) {
        rowsHtml = '<div class="modal-subbanner">売却できる物件をまだ持っていません。</div>';
      }
      box.innerHTML =
        '<div class="modal-header">' +
          '<span class="modal-header-title">物件売却（半額売却）</span>' +
          '<span class="modal-header-money">持ち金: ' + escapeHtml(formatMoney(pl ? pl.money : 0)) + '</span>' +
        '</div>' +
        '<div class="modal-body">' +
          '<div class="modal-subbanner">売却したい物件を選んでください（定価×増資レベルの半額で売れます）。</div>' +
          '<div class="modal-list">' + rowsHtml + '</div>' +
        '</div>' +
        '<div class="modal-footer">' +
          '<span>所有数: ' + owned.length + '件</span>' +
          '<button type="button" id="btn-prop-sell-close" class="btn-action-secondary">売却を終わる [ESC]</button>' +
        '</div>';

      var btns = box.querySelectorAll('[data-sell-prop]');
      for (var b = 0; b < btns.length; b++) {
        btns[b].onclick = function (e) {
          finish(e.currentTarget.getAttribute('data-sell-prop'));
        };
      }
      $('btn-prop-sell-close').onclick = function () {
        finish(null);
      };
    }, null, mirrorOpts);
  };

  UIManager.prototype.openDebtSellModal = function (playerIdx, engine, mirrorOpts) {
    var self = this;
    this.setTurnColor(playerIdx);

    return this._openModalPromise(function (box, finish) {
      function render() {
        var state = engine.getState();
        var pl = state.players[playerIdx];
        var owned = collectOwnedProperties(state, playerIdx);

        if (pl.money >= 0 || owned.length === 0) {
          finish({ settled: true });
          return;
        }

        var rowsHtml = '';
        for (var i = 0; i < owned.length; i++) {
          var item = owned[i];
          rowsHtml +=
            '<button type="button" class="modal-row-item" data-sell-prop="' + escapeHtml(item.id) + '">' +
              '<div class="row-main">' +
                '<div class="row-title">' + escapeHtml(item.name) + '（' + escapeHtml(item.stationName || '') + '）</div>' +
                '<div class="row-sub">' + escapeHtml(item.category || '') + '</div>' +
              '</div>' +
              '<div class="row-meta"><span class="price-label">売却 +' + escapeHtml(formatMoney(item.sellPrice)) + '</span></div>' +
            '</button>';
        }

        box.innerHTML =
          '<div class="modal-header">' +
            '<span class="modal-header-title">借金返済 — 物件売却</span>' +
            '<span class="modal-header-money">残債: ' + escapeHtml(formatMoney(pl.money)) + '</span>' +
          '</div>' +
          '<div class="modal-body">' +
            '<div class="modal-subbanner" style="background:#ffe0e0;border-color:#c91c1c;color:#991b1b;">持ち金がマイナスです！黒字になるまで物件を売却してください（半額での売却となります）。</div>' +
            '<div class="modal-list">' + rowsHtml + '</div>' +
          '</div>';

        var btns = box.querySelectorAll('[data-sell-prop]');
        for (var b = 0; b < btns.length; b++) {
          btns[b].onclick = async function (e) {
            var pid = e.currentTarget.getAttribute('data-sell-prop');
            var res = await self._stationTrade(box, function () { return engine.sellProperty(playerIdx, pid); });
            if (res && res.ok) {
              self.showToast((res.propName || '物件') + 'を売却しました（+' + formatMoney(res.refund || 0) + '）');
              self.updateHUD(engine.getState(), (Momo.App && Momo.App.engine) || engine);
              render();
            }
          };
        }
        self._applySpectatorBanner(box, mirrorOpts);
      }
      render();
      if (self._modalResolve) self.watchCardView(engine, playerIdx, render);
    }, undefined, mirrorOpts);
  };

  UIManager.prototype.openSpectatorMirrorModal = function (spec, engine) {
    if (!spec || !engine) return;
    var state = engine.getState();
    if (!state || !state.players) return;
    var actorIdx = typeof spec.actorIdx === 'number' ? spec.actorIdx : (state.currentPlayerIdx || 0);
    var p = state.players[actorIdx] || state.players[0];
    if (!p) return;
    var mirrorOpts = {
      spectatorMode: true,
      actorName: spec.actorName || p.name,
      kind: spec.kind
    };
    if (spec.kind === 'prop_menu') {
      this.openPropertyStationMenu(p, spec.nodeId || p.nodeId, spec.stationName || '', Object.assign({}, mirrorOpts, { initialCursor: spec.cursorIdx }));
      return;
    }
    this.closePropertyStationMenu();
    if (spec.kind === 'property') {
      this.openPropertyBuyModal(p, spec.nodeId || p.nodeId, engine, mirrorOpts);
    } else if (spec.kind === 'card_bag') {
      this.openCardBagModal(p, spec.options || {}, mirrorOpts);
    } else if (spec.kind === 'card_replace') {
      this.openCardReplaceModal(p, spec.newCardDef || spec.cardDef || {}, spec.options || {}, mirrorOpts);
    } else if (spec.kind === 'card_shop') {
      this.openCardShopModal(p, spec.shopCards || [], engine, mirrorOpts);
    } else if (spec.kind === 'card_sell') {
      this.openCardSellModal(p, engine, mirrorOpts);
    } else if (spec.kind === 'unchi_tile') {
      this.openUnchiTargetModal(engine, mirrorOpts);
    } else if (spec.kind === 'target_player') {
      this.openTargetPlayerModal(state.players, actorIdx, spec.title, spec.subtitle, mirrorOpts);
    } else if (spec.kind === 'custom_dice') {
      this.openCustomDiceModal(p, spec.cardName, mirrorOpts);
    } else if (spec.kind === 'airport') {
      this.openAirportModal(p, spec.airports || [], mirrorOpts);
    } else if (spec.kind === 'warp_station') {
      this.openWarpStationModal(p, spec.title, spec.subtitle, spec.candidates || [], mirrorOpts);
    } else if (spec.kind === 'prop_sell') {
      this.openPropertySellModal(actorIdx, engine, mirrorOpts);
    } else if (spec.kind === 'debt_sell') {
      this.openDebtSellModal(actorIdx, engine, mirrorOpts);
    } else if (spec.kind === 'bomby_quiz' && spec.quiz) {
      this.showBombyQuizModal(spec.quiz, mirrorOpts);
    } else if (spec.kind === 'bombiras_escape') {
      this.showBombirasEscapeModal(spec.prompt || {}, mirrorOpts);
    } else if (spec.kind === 'card_bank') {
      this.showCardBankModal(engine, actorIdx, mirrorOpts);
    } else if (spec.kind === 'dubbing') {
      this.showDubbingModal(engine, actorIdx, mirrorOpts);
    } else if (spec.kind === 'heliport') {
      this.showHeliportModal(engine, actorIdx, spec.prompt || {}, mirrorOpts);
    } else if (spec.kind === 'railway_ministry') {
      this.showRailwayMinistryModal(engine, actorIdx, spec.prompt || {}, mirrorOpts);
    } else if (spec.kind === 'hero_offer' && spec.hero) {
      this.showHeroOfferModal(spec.hero, spec.actorName || p.name, mirrorOpts);
    }
    if (typeof spec.cursorIdx === 'number') {
      this.updateSpectatorCursor(spec.cursorIdx);
    }
  };

  var PROP_MENU_DESCS = [
    '物件駅に出ている物件を買うためのコマンドです！',
    '持っている物件を半額で売却するためのコマンドです！',
    '持っているカードを使うためのコマンドです！',
    '買い物を終了するためのコマンドです！'
  ];

  UIManager.prototype.updatePropertyStationMenuCursor = function (idx, skipMirror) {
    var menu = $('prop-station-menu');
    var desc = $('prop-station-desc-text');
    var cIdx = ((Number(idx) || 0) % 4 + 4) % 4;
    this._propMenuCursor = cIdx;
    if (menu) {
      var btns = menu.querySelectorAll('.cmd-item');
      for (var i = 0; i < btns.length; i++) {
        btns[i].classList.toggle('active', i === cIdx);
        btns[i].classList.toggle('spectator-selected', !!this._propMenuSpectator && i === cIdx);
      }
    }
    if (desc) {
      desc.textContent = PROP_MENU_DESCS[cIdx] || PROP_MENU_DESCS[0];
    }
    if (!skipMirror && !this._propMenuSpectator && this._mirrorHooks && typeof this._mirrorHooks.onModalCursor === 'function') {
      this._mirrorHooks.onModalCursor(cIdx);
    }
  };

  UIManager.prototype.closePropertyStationMenu = function (resolveVal) {
    var layer = $('prop-station-layer');
    this._propMenuSpectator = false;
    this._propMenuOpen = false;
    if (layer) {
      layer.classList.add('hidden');
      layer.classList.remove('is-spectator-modal');
      layer.onclick = null;
    }
    this._syncOverlayHudVisibility();
    if (this._propMenuKeyHandler) {
      window.removeEventListener('keydown', this._propMenuKeyHandler, true);
      this._propMenuKeyHandler = null;
    }
    if (this._propMenuResolve) {
      var res = this._propMenuResolve;
      this._propMenuResolve = null;
      res(resolveVal || 'quit');
    }
  };

  UIManager.prototype.openPropertyStationMenu = function (player, nodeId, stationName, options) {
    var self = this;
    var opts = options || {};
    var isSpec = !!opts.spectatorMode;
    this.clearMovingHUD();
    this.closePropertyStationMenu(null);
    if (player && typeof player.idx === 'number') {
      this.setTurnColor(player.idx);
    }
    this._propMenuSpectator = isSpec;
    this._propMenuOpen = true;
    this._syncOverlayHudVisibility();

    var layer = $('prop-station-layer');
    var badge = $('prop-station-badge');
    var specEl = $('prop-station-spectator');
    var spk = $('prop-station-speaker');
    var menu = $('prop-station-menu');

    if (badge) badge.textContent = '物件駅　' + (stationName || nodeId || '');
    if (spk) spk.textContent = ((player && player.name) || opts.actorName || '社長') + '社長';
    if (specEl) {
      if (isSpec) {
        specEl.textContent = ((opts.actorName || (player && player.name) || '相手') + '社長が選択中…（観戦中）');
        specEl.classList.remove('hidden');
      } else {
        specEl.classList.add('hidden');
      }
    }
    if (layer) {
      layer.classList.toggle('is-spectator-modal', isSpec);
      layer.classList.remove('hidden');
      layer.onclick = function (e) {
        if (self._propMenuSpectator) {
          if (self.isRouletteStoppable && self.isRouletteStoppable()) {
            self.requestRouletteStop();
            return;
          }
          if (self.isMessageOpen && self.isMessageOpen()) {
            self.advanceMessage();
            return;
          }
          if (self.isCutinOpen && self.isCutinOpen()) {
            self.triggerCutinAdvance();
            return;
          }
        }
        e.stopPropagation();
      };
    }

    var startCursor = typeof opts.initialCursor === 'number' ? opts.initialCursor : 0;
    this.updatePropertyStationMenuCursor(startCursor, true);

    if (isSpec) {
      return Promise.resolve(null);
    }

    return new Promise(function (resolve) {
      var done = false;
      function finishMenu(choice) {
        if (done) return;
        done = true;
        self.closePropertyStationMenu(choice);
        resolve(choice);
      }
      self._propMenuResolve = function (val) {
        if (!done) {
          done = true;
          resolve(val || 'quit');
        }
      };

      if (menu) {
        var btns = menu.querySelectorAll('.cmd-item');
        for (var i = 0; i < btns.length; i++) {
          (function (btn, idx) {
            btn.onmouseenter = function () {
              self.updatePropertyStationMenuCursor(idx);
            };
            btn.onfocus = function () {
              self.updatePropertyStationMenuCursor(idx);
            };
            btn.onclick = function (e) {
              e.stopPropagation();
              var cmd = btn.getAttribute('data-prop-cmd') || 'quit';
              finishMenu(cmd);
            };
          })(btns[i], i);
        }
        try {
          if (!inRoomChat() && btns[startCursor]) btns[startCursor].focus({ preventScroll: true });
        } catch (err) {}
      }

      self._propMenuKeyHandler = function (e) {
        if (inRoomChat(e.target)) return;
        if (self._propMenuSpectator) return;
        var k = e.key;
        if (k === 'ArrowUp' || k === 'w' || k === 'W') {
          e.preventDefault();
          e.stopPropagation();
          self.updatePropertyStationMenuCursor((self._propMenuCursor || 0) - 1);
        } else if (k === 'ArrowDown' || k === 's' || k === 'S') {
          e.preventDefault();
          e.stopPropagation();
          self.updatePropertyStationMenuCursor((self._propMenuCursor || 0) + 1);
        } else if (k === 'Enter' || k === ' ') {
          e.preventDefault();
          e.stopPropagation();
          var cmds = ['buy', 'sell', 'card', 'quit'];
          finishMenu(cmds[self._propMenuCursor || 0] || 'quit');
        } else if (k === 'Escape' || k === 'Backspace') {
          e.preventDefault();
          e.stopPropagation();
          finishMenu('quit');
        }
      };
      window.addEventListener('keydown', self._propMenuKeyHandler, true);
    });
  };

  UIManager.prototype.openCompanyDetailsModal = function (state, engine, focusPlayerIdx) {
    var stInit = (engine && typeof engine.getState === 'function' ? engine.getState() : null) || state;
    var activeIdx = (Number.isInteger(focusPlayerIdx) && stInit && stInit.players && stInit.players[focusPlayerIdx])
      ? focusPlayerIdx
      : (stInit ? this._hudActorIndex(stInit, engine) : 0);
    return this._openModalPromise(function (box, finish) {
      function render(tabIdx) {
        var curState = (engine && typeof engine.getState === 'function' ? engine.getState() : null) || state;
        var pl = curState.players[tabIdx];
        var assets = engine.getPlayerAssets(tabIdx);
        var owned = collectOwnedProperties(curState, tabIdx);
        var ranks = typeof engine.getPlayerRankings === 'function' ? engine.getPlayerRankings() : [];
        var rankNum = 1;
        for (var r = 0; r < ranks.length; r++) {
          if (ranks[r].idx === tabIdx) {
            rankNum = ranks[r].rank || (r + 1);
            break;
          }
        }

        var tabsHtml = '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">';
        for (var i = 0; i < curState.players.length; i++) {
          var p = curState.players[i];
          var col = Momo.Config.PLAYER_COLORS[i];
          tabsHtml += '<button type="button" class="rule-pill ' + (i === tabIdx ? 'active' : '') + '" data-tab-idx="' + i + '" style="' +
            (i === tabIdx ? ('background:' + col.hex + ';color:#fff;') : '') + '">' + escapeHtml(p.name) + '</button>';
        }
        tabsHtml += '</div>';

        var propsHtml = '';
        if (owned.length === 0) {
          propsHtml = '<div style="padding:12px;color:#6b5847;font-weight:700;">所有している物件はまだありません。</div>';
        } else {
          for (var j = 0; j < owned.length; j++) {
            var pr = owned[j];
            propsHtml +=
              '<div class="mag-prop-row">' +
                '<div><strong>' + escapeHtml(pr.name) + '</strong> <span class="tag-pill">' + escapeHtml(pr.stationName || '') + '</span></div>' +
                '<div>' + escapeHtml(formatMoney(pr.price)) + '</div>' +
              '</div>';
          }
        }

        box.innerHTML =
          '<div class="modal-header">' +
            '<span class="modal-header-title">会社情報（現在 ' + rankNum + '位）</span>' +
            '<span class="modal-header-money">' + escapeHtml(pl.name) + '社長</span>' +
          '</div>' +
          '<div class="modal-body">' +
            tabsHtml +
            '<div class="modal-subbanner">' +
              '持ち金: <strong>' + escapeHtml(formatMoney(assets.money)) + '</strong> ／ ' +
              '物件総額: <strong>' + escapeHtml(formatMoney(assets.propertyValue)) + '</strong> ／ ' +
              '総資産: <strong>' + escapeHtml(formatMoney(assets.totalAssets)) + '</strong> ／ ' +
              '年間収益見込: <strong>' + escapeHtml(formatMoney(assets.annualIncome)) + '</strong>' +
            '</div>' +
            '<div><strong>所有カード (' + (pl.cards ? pl.cards.length : 0) + '枚):</strong> ' +
              ((pl.cards && pl.cards.length)
                ? pl.cards.map(function (c) {
                    var def = Momo.ContentData.CARDS_BY_ID[c.id];
                    return escapeHtml(def ? def.name : c.id) + (c.turnsLeft ? '（残り' + c.turnsLeft + '回）' : '');
                  }).join('、')
                : 'なし') +
            '</div>' +
            '<div><strong>歴史ヒーロー:</strong> ' +
              ((pl.heroes && pl.heroes.length)
                ? pl.heroes.map(function (h) {
                    if (typeof h === 'string') {
                      var hd = Momo.ContentData.HEROES_BY_STATION[h];
                      return escapeHtml(hd ? hd.name : h);
                    }
                    return escapeHtml(h && h.name ? h.name : '');
                  }).join('、')
                : 'なし') +
            '</div>' +
            '<div class="mag-prop-list">' + propsHtml + '</div>' +
          '</div>' +
          '<div class="modal-footer">' +
            '<span></span>' +
            '<button type="button" id="btn-company-close" class="teal-pill-btn">とじる [ESC]</button>' +
          '</div>';

        var tBtns = box.querySelectorAll('[data-tab-idx]');
        for (var k = 0; k < tBtns.length; k++) {
          tBtns[k].onclick = function (e) {
            render(parseInt(e.currentTarget.getAttribute('data-tab-idx'), 10));
          };
        }
        $('btn-company-close').onclick = function () {
          finish(true);
        };
      }
      render(activeIdx);
    }, true);
  };

  UIManager.prototype.openOtherMenuModal = function () {
    var qualityKey = this.getQualityKey();
    var preset = Momo.Config.QUALITY_PRESETS[qualityKey] || Momo.Config.QUALITY_PRESETS.low;
    var cpuAuto = this.getCpuAutoAdvance();
    var speedLabel = this.getMoveSpeedLabel();
    var app = Momo.App;
    var isOnline = !!(app && app._onlineMode);
    var isHost = !!(app && app._isOnlineHost);
    var canChangeSpeed = !isOnline || isHost;
    var members = isOnline && isHost && app.netAdapter ? app.netAdapter.getLobbyInfo().members : [];
    var speedBtnHtml = canChangeSpeed
      ? ('<button type="button" class="modal-row-item" data-other-act="move_speed">' +
           '<div class="row-main"><div class="row-title">進む速さ：' + escapeHtml(speedLabel) + '</div><div class="row-sub">列車・演出・CPU進行の速さ（ふつう / はやい / 超はやい）</div></div>' +
           '<div class="row-meta"><span class="price-label">' + escapeHtml(speedLabel) + '</span></div>' +
         '</button>')
      : ('<button type="button" class="modal-row-item is-host-locked" data-other-act="move_speed" disabled aria-disabled="true">' +
           '<div class="row-main"><div class="row-title">進む速さ：' + escapeHtml(speedLabel) + '（ホストのみ変更可）</div><div class="row-sub">オンライン対戦中はホストの進行速度が全員に同期されます</div></div>' +
           '<div class="row-meta"><span class="price-label is-locked-badge">ホスト専用</span></div>' +
         '</button>');
    return this._openModalPromise(function (box, finish) {
      box.innerHTML =
        '<div class="modal-header">' +
          '<span class="modal-header-title">その他メニュー</span>' +
          '<span class="modal-header-money">画質: ' + escapeHtml(preset.label) + '</span>' +
        '</div>' +
        '<div class="modal-body">' +
          '<div class="modal-list">' +
            members.filter(function(member){return !member.isHost && member.connected !== false;}).map(function(member){
              return '<button type="button" class="modal-row-item" data-other-act="kick:'+member.slotIdx+'">'+escapeHtml(member.name)+'を退出させる</button>';
            }).join('') +
            '<button type="button" class="modal-row-item" data-other-act="save">' +
              '<div class="row-main"><div class="row-title">セーブする</div><div class="row-sub">現在の進行状況をブラウザに保存します</div></div>' +
              '<div class="row-meta"><span class="price-label">実行</span></div>' +
            '</button>' +
            speedBtnHtml +
            '<button type="button" class="modal-row-item" data-other-act="quality">' +
              '<div class="row-main"><div class="row-title">画質設定を切り替え</div><div class="row-sub">現在: ' + escapeHtml(preset.label) + '</div></div>' +
              '<div class="row-meta"><span class="price-label">切替</span></div>' +
            '</button>' +
            '<button type="button" class="modal-row-item" data-other-act="cpu_auto">' +
              '<div class="row-main"><div class="row-title">CPUイベント自動送り</div><div class="row-sub">現在: ' + (cpuAuto ? 'ON（自動で進みます）' : 'OFF（クリックで進みます）') + '</div></div>' +
              '<div class="row-meta"><span class="price-label">' + (cpuAuto ? 'ON' : 'OFF') + '</span></div>' +
            '</button>' +
            '<button type="button" class="modal-row-item" data-other-act="hero_select">' +
              '<div class="row-main"><div class="row-title">歴史ヒーロー 切替（同行1人選択）</div><div class="row-sub">複数の歴史ヒーローからマップ同行する1人を選びます</div></div>' +
              '<div class="row-meta"><span class="price-label">切替</span></div>' +
            '</button>' +
            '<button type="button" class="modal-row-item" data-other-act="hero_dismiss">' +
              '<div class="row-main"><div class="row-title">歴史ヒーロー お役ごめん</div><div class="row-sub">仲間の歴史ヒーローを解任・管理します</div></div>' +
              '<div class="row-meta"><span class="price-label">管理</span></div>' +
            '</button>' +
            '<button type="button" class="modal-row-item" data-other-act="toggle_100x">' +
              '<div class="row-main"><div class="row-title">100倍乗っ取りルール</div><div class="row-sub">現在: ' + (Momo._allow100xAlways ? '常時OK（どの年でも100倍買収可）' : '本家準拠（60年目4月〜）') + '</div></div>' +
              '<div class="row-meta"><span class="price-label">切替</span></div>' +
            '</button>' +
            '<button type="button" class="modal-row-item" data-other-act="overview">' +
              '<div class="row-main"><div class="row-title">全体マップを見る</div><div class="row-sub">日本列島全体を見渡します</div></div>' +
              '<div class="row-meta"><span class="price-label">表示</span></div>' +
            '</button>' +
            '<button type="button" class="modal-row-item" data-other-act="title">' +
              '<div class="row-main"><div class="row-title">タイトルへもどる</div><div class="row-sub">セーブしてからタイトル画面に戻ります</div></div>' +
              '<div class="row-meta"><span class="price-label">戻る</span></div>' +
            '</button>' +
          '</div>' +
        '</div>' +
        '<div class="modal-footer">' +
          '<span></span>' +
          '<button type="button" id="btn-other-close" class="btn-action-secondary">とじる [ESC]</button>' +
        '</div>';

      var btns = box.querySelectorAll('[data-other-act]');
      for (var b = 0; b < btns.length; b++) {
        btns[b].onclick = function (e) {
          if (e.currentTarget.disabled) return;
          finish(e.currentTarget.getAttribute('data-other-act'));
        };
      }
      $('btn-other-close').onclick = function () {
        finish(null);
      };
    }, null);
  };

  /* ---------------------------------------------------------
     7. Framed 2D Cut-in & Frosted Glass Message Window
     --------------------------------------------------------- */
  // Presentation uses confirmed results only. The caller owns input, timers and networking.
  function sceneColor(idx) {
    var colors = Momo.Config.PLAYER_COLORS;
    return (colors[idx] || colors[0]).hex;
  }

  function scenePortrait(charId, color) {
    return '<span class="cine-portrait" style="--company:' + color + '">' +
      getCharSVG(charId || 'momotaro', 100, { color: color }) + '</span>';
  }

  function sceneMoney(value) {
    var amount = Number(value) || 0;
    return '<span class="cine-money" data-amount="' + amount + '">' + escapeHtml(formatMoney(amount)) + '</span>';
  }

  function partyPaper() {
    var colors = ['#fce07c', '#ef6880', '#7fdcd9', '#fff8eb', '#ff965e'];
    var pieces = '';
    for (var i = 0; i < 30; i++) {
      pieces += '<i style="left:' + ((i * 37 + 2) % 101) + '%;--fall:' + (1.4 + i % 6 / 6) +
        's;--delay:-' + ((i * 13) % 23 / 10) + 's;--paper:' + colors[i % colors.length] + '"></i>';
    }
    return '<div class="cine-paper" aria-hidden="true">' + pieces + '</div>';
  }

  function sceneFireworks() {
    var rays = '';
    for (var i = 0; i < 18; i++) {
      rays += '<path d="M0 -19 Q2 -33 0 -44 M0 -49 v-3" transform="rotate(' + i * 20 + ')"/>';
    }
    var burst = '<svg viewBox="-60 -60 120 120" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round">' + rays + '</g></svg>';
    return '<div class="cine-fireworks" aria-hidden="true">' + burst + burst + '</div>';
  }

  function playCeremony(ui, kind, screen, scenery, cuts, duration, onReveal, stageData) {
    if (ui._ceremony) ui._ceremony.close();
    var reduced = prefersReducedMotion();
    var isGoalOnly3D = kind === 'goal';
    var root = document.createElement('div');
    root.className = 'cine-overlay cine-' + kind;
    root.setAttribute('aria-label', { goal: '目的地到着', settlement: '3月決算', finale: '最終順位発表' }[kind]);
    if (isGoalOnly3D) {
      root.innerHTML = '<div class="cine-stage cine-visible"><div class="cine-shot"></div>' +
        sceneFireworks() + partyPaper() +
        '<div class="cine-dialog"><span class="cine-host">' + getCharSVG('momotaro', 80) + '</span>' +
        '<div><b>桃太郎車掌</b><p></p></div><button class="cine-skip hidden" type="button">つぎへ</button></div></div>';
    } else {
      root.innerHTML = '<div class="cine-stage"><div class="cine-landscape"></div><div class="cine-lights"></div>' +
        scenery + '<div class="cine-drapes" aria-hidden="true"><i></i><i></i></div>' +
        '<div class="cine-shot"></div>' + (kind === 'settlement' ? '' : sceneFireworks() + partyPaper()) +
        '<div class="cine-dialog"><span class="cine-host">' + getCharSVG('momotaro', 80) + '</span>' +
        '<div><b>桃太郎車掌</b><p></p></div><button class="cine-skip hidden" type="button">つぎへ</button></div></div>' +
        '<div class="cine-blackout" aria-hidden="true"></div>';
    }
    var stage = root.querySelector('.cine-stage');
    var shot = root.querySelector('.cine-shot');
    var dialog = root.querySelector('.cine-dialog p');
    var button = root.querySelector('.cine-skip');
    var app = $('app');
    app.classList.add('cine-playing');
    screen.classList.add('cine-covered');
    app.appendChild(root);
    var stNow = Momo.App && Momo.App.engine && typeof Momo.App.engine.getState === 'function' ? Momo.App.engine.getState() : null;
    var fallbackActor = stNow ? ui._hudActorIndex(stNow, Momo.App.engine) : 0;
    var evData = Object.assign({ duration: duration / 1000, actorIdx: fallbackActor }, stageData || {});
    if (!Number.isInteger(evData.actorIdx)) evData.actorIdx = fallbackActor;
    if (!Number.isInteger(evData.targetIdx)) evData.targetIdx = evData.actorIdx;
    if (!evData.month && stNow && stNow.currentMonth) evData.month = stNow.currentMonth;
    Momo.EventStage.show(root, kind, evData, 5);
    var start = nowMs();
    var opening = isGoalOnly3D ? 0 : Math.min(reduced ? 290 : 320, duration * 0.30);
    var openAt = isGoalOnly3D ? 0 : (opening + Math.min(70, duration * 0.045));
    var previous = -1;
    var blackSince = isGoalOnly3D ? start : null;
    var frame = 0;
    var heartbeat = 0;
    var closed = false;
    var counters = [];
    var curtain = root.querySelector('.cine-blackout');
    var revealTime = isGoalOnly3D ? 0 : Math.min(200, duration * 0.105);
    root.style.setProperty('--opening', opening + 'ms');
    root.style.setProperty('--reveal', revealTime + 'ms');
    var timeline = cuts.map(function (cut) {
      return openAt + (duration - openAt) * cut.at;
    });

    function clearScheduled() {
      if (frame) { cancelAnimationFrame(frame); frame = 0; }
      if (heartbeat) { clearTimeout(heartbeat); heartbeat = 0; }
    }

    function scheduleNext() {
      clearScheduled();
      if (closed) return;
      frame = requestAnimationFrame(tick);
      // ブラウザがバックグラウンド等で rAF を停止しても進行するよう 45ms のフォールバックを併用する。
      heartbeat = setTimeout(tick, 45);
    }

    function close() {
      if (closed) return;
      closed = true;
      clearScheduled();
      app.classList.remove('cine-playing');
      screen.classList.remove('cine-covered');
      root.remove();
      ui._dismissEventStage(root);
      if (ui._ceremony === control) ui._ceremony = null;
      ui._notifyOverlayHidden();
    }

    function finish(skipped) {
      if (closed) return;
      close();
      if (onReveal) onReveal(skipped);
    }

    function tick() {
      if (closed) return;
      clearScheduled();
      var elapsed = nowMs() - start;
      if (curtain && blackSince === null && elapsed >= opening) {
        curtain.classList.add('cine-opaque');
        blackSince = nowMs();
      }
      if (!isGoalOnly3D && (blackSince === null || nowMs() - blackSince < openAt - opening)) {
        scheduleNext();
        return;
      }
      if (elapsed >= duration && kind !== 'goal') { finish(false); return; }
      if (elapsed >= openAt) {
        var i = 0;
        while (i + 1 < cuts.length && elapsed >= timeline[i + 1]) i++;
        var cut = cuts[i];
        var span = (timeline[i + 1] || duration) - timeline[i];
        if (i !== previous) {
          previous = i;
          stage.classList.add('cine-visible');
          if (curtain) curtain.classList.add('cine-opening');
          root.dataset.cut = cut.id;
          if (cut.party) root.classList.add('cine-celebrating');
          root.style.setProperty('--beat', Math.round(span) + 'ms');
          shot.innerHTML = (cut.title ? '<header><span class="cine-overline">' + escapeHtml(cut.label) +
            '</span><h2>' + escapeHtml(cut.title) + '</h2></header>' : '') + (cut.body || '');
          dialog.textContent = cut.line || '';
          counters = shot.querySelectorAll('[data-amount]');
        }
        var fraction = reduced ? 1 : Math.min(1, (elapsed - timeline[i]) / (span * 0.55));
        var eased = 1 - Math.pow(1 - fraction, 3);
        for (var n = 0; n < counters.length; n++) {
          var counter = counters[n];
          var value = formatMoney(Math.round(Number(counter.dataset.amount) * eased));
          if (value !== counter.textContent) counter.textContent = value;
        }
      }
      if (elapsed >= duration) {
        control.ready = true;
        if (button) {
          button.textContent = 'つぎへ';
          button.classList.remove('hidden');
        }
        return;
      }
      scheduleNext();
    }
    var control = { kind: kind, ready: false, close: close, skip: function () {
      if (kind === 'settlement') finish(true);
    } };
    ui._ceremony = control;
    if (button) {
      button.onclick = function (event) {
        event.stopPropagation();
        if (control.ready) ui.triggerCutinAdvance();
      };
    }
    scheduleNext();
    return control;
  }

  function goalCeremony(ui, data, layer) {
    var state = Momo.App && Momo.App.engine && Momo.App.engine.getState();
    var idx = Number.isInteger(data.actorIdx) ? data.actorIdx : (state ? state.currentPlayerIdx : 0);
    var announcedName = String(data.text || '').split('社長が援助金')[0];
    var players = state && state.players || [];
    var player = players[idx];
    if (!Number.isInteger(data.actorIdx) && (!player || player.name !== announcedName)) {
      var arrivalPlayer = players.find(function (p) { return p.name === announcedName && p.charId === data.charId; });
      if (arrivalPlayer) { player = arrivalPlayer; idx = player.idx; }
    }
    var station = String(data.stationName || data.title || '目的地').replace(/\s*に到着[！!]?$/, '');
    var name = player ? player.name : String(data.text || '').split('社長')[0];
    var streak = Number(data.streak) || 1;
    var highlight = data.isDoubleGoal ? '海外到着・援助金２倍' : streak > 1 ? streak + '連続到着！' : '目的地到着';
    var prize = data.bonusCardName ? '<small class="arrival-extra">副賞　' + escapeHtml(data.bonusCardName) + '</small>' : '';
    var cuts = [
      { at: 0, id: 'welcome', label: 'まもなく到着', title: station,
        line: name + '社長の列車がホームに入ります。' },
      { at: .32, id: 'at-station', party: true, label: station + '駅', title: '一番乗り！',
        line: name + '社長、到着おめでとうございます！' },
      { at: .60, id: 'grant', party: true, label: highlight, title: '援助金',
        body: '<div class="arrival-ticket">' + sceneMoney(data.moneyDelta) + prize + '</div>', line: data.text }
    ];
    var duration = data.autoCloseMs > 0 ? Math.max(1, data.autoCloseMs - 90) : (prefersReducedMotion() ? 2350 : 4450);
    playCeremony(ui, 'goal', layer, '', cuts, duration, null, {
      actorIdx: idx,
      targetIdx: idx,
      stationName: station,
      isDoubleGoal: !!(data.isDoubleGoal || (data.payload && data.payload.isDoubleGoal))
    });
  }

  function settlementCeremony(ui, data, ranks, econName, screen, onReveal) {
    var income = '', assets = '';
    ranks.forEach(function (row, i) {
      var color = sceneColor(row.idx);
      var profile = scenePortrait(row.charId, color) + '<span class="cine-company">' + escapeHtml(row.name) + '社長</span>';
      var property = typeof row.propertyIncome === 'number' ? row.propertyIncome : row.annualIncome;
      income += '<article class="cine-income" style="--company:' + color + '">' + profile +
        '<strong>' + sceneMoney(row.annualIncome) + '</strong><small>物件 ' + sceneMoney(property) +
        '<br>鉄道 ' + sceneMoney(row.railwayIncome) + '</small></article>';
      var arrow = row.rankDelta > 0 ? 'arrow_up' : (row.rankDelta < 0 ? 'arrow_down' : 'arrow_same');
      assets += '<article class="cine-rank" style="--company:' + color + ';--i:' + i + '"><b>' +
        (i === 0 ? getIconSVG('trophy', '#ffcf56', 24) : '') + (i + 1) + '位</b>' + profile +
        '<strong>' + sceneMoney(row.totalAssets) + '</strong>' + getIconSVG(arrow, color, 24) + '</article>';
    });
    var year = (data && data.year) || 1;
    var slips = '<div class="cine-banknotes" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>';
    var cuts = [
      { at: 0, id: 'march', label: year + '年目　' + econName, title: '3月決算', line: '社長のみなさん、今年の決算を発表します！' },
      { at: 0.24, id: 'income', label: year + '年目　3月決算', title: '今年の収益',
        body: slips + '<div class="cine-companies">' + income + '</div>', line: '物件と鉄道から入った収益をご覧ください。' },
      { at: 0.64, id: 'assets', label: year + '年目　3月決算', title: '総資産順位',
        body: '<div class="cine-ranks">' + assets + '</div>', line: '今年の収益を加えた、各社の総資産です。' }
    ];
    playCeremony(ui, 'settlement', screen, '', cuts, 5700, onReveal, {
      actorIdx: (ranks[0] ? ranks[0].idx : 0),
      rankings: ranks,
      year: year,
      economy: econName
    });
  }

  UIManager.prototype.isCutinOpen = function () {
    return !$('cutin-layer').classList.contains('hidden');
  };

  UIManager.prototype.getCutinId = function () {
    return this.isCutinOpen() ? (this._cutinId || null) : null;
  };

  UIManager.prototype.triggerCutinAdvance = function () {
    if (this._cutinEarliest && nowMs() < this._cutinEarliest) {
      if (!this._cutinSkipTimer) {
        var self = this;
        this._cutinSkipTimer = setTimeout(function () {
          self._cutinSkipTimer = null;
          self.triggerCutinAdvance();
        }, Math.max(1, Math.ceil(this._cutinEarliest - nowMs())));
      }
      return true;
    }
    if (!this.isCutinOpen()) return false;
    if (this._ceremony && this._ceremony.kind === 'goal' && !this._ceremony.ready) {
      return false;
    }
    if (typeof this._cutinOnAdvance === 'function') {
      var cb = this._cutinOnAdvance;
      cb();
      return true;
    }
    this.dismissCutin();
    return true;
  };

  UIManager.prototype.dismissCutin = function () {
    this._cutinEarliest = 0;
    clearTimeout(this._cutinSkipTimer);
    this._cutinSkipTimer = null;
    if (this._ceremony && this._ceremony.kind === 'goal') this._ceremony.close();
    if (this._cutinTimer) {
      clearTimeout(this._cutinTimer);
      this._cutinTimer = null;
    }
    this._cutinOnAdvance = null;
    this._cutinId = null;
    var layer = $('cutin-layer');
    if (layer) {
      layer.classList.add('hidden');
      layer.classList.remove('is-news-studio', 'is-news-broadcast', 'is-evolution');
    }
    this._dismissEventStage(layer);
    if (this._cutinResolve) {
      var res = this._cutinResolve;
      this._cutinResolve = null;
      res(true);
    }
    this._notifyOverlayHidden();
  };

  UIManager.prototype.showCutin = function (eventData) {
    var self = this;
    this.dismissCutin();
    var myCutinSeq = ++this._cutinSeq;
    this._cutinEarliest = nowMs() + 520;

    var data = eventData || {};
    var stType = String(data.sceneType || '');
    var isGoal = stType === 'goal_cutin';
    var isBomby = /^bomby|king-reveal|destroy-reveal/.test(stType) || /^bomby/.test(String(data.charId || ''));
    var isNews = /^(news|economy|season_news)_cutin$/.test(stType);
    var isStudio = !isGoal && !isBomby;
    if (isNews) this._cutinEarliest = nowMs() + 1050;
    this._cutinId = data.cutinId || null;
    this._cutinOnAdvance = typeof data.onAdvance === 'function' ? data.onAdvance : null;
    var layer = $('cutin-layer');
    var frame = $('cutin-frame');
    var kindClass = data.kind === 'bad' ? 'kind-bad' : (data.kind === 'good' ? 'kind-good' : (data.kind === 'hero' ? 'kind-hero' : ''));
    var bannerHtml = stType ? getBannerSVG(stType, data.payload || {}) : '';
    var portraitHtml = data.charId ? ('<div class="cutin-portrait-badge">' + getCharSVG(data.charId, 118) + '</div>') : '';

    var railHtml = '';
    if (bannerHtml || portraitHtml) {
      railHtml =
        '<div class="cutin-rail-frame">' +
          '<div class="cutin-art-inner ' + kindClass + '">' +
            bannerHtml +
            (data.badge ? '<div class="cutin-badge-tag">' + escapeHtml(data.badge) + '</div>' : '') +
            portraitHtml +
          '</div>' +
        '</div>';
    }

    var deltaHtml = '';
    if (typeof data.moneyDelta === 'number' && data.moneyDelta !== 0) {
      var isPos = data.moneyDelta > 0;
      deltaHtml = '<span class="cutin-delta ' + (isPos ? 'pos' : 'neg') + '">' +
        (isPos ? '+' : '') + escapeHtml(formatMoney(data.moneyDelta)) + '</span>';
    }

    layer.classList.toggle('is-news-broadcast', isNews);
    layer.classList.toggle('is-news-studio', isStudio);

    var evo = stType === 'evolution_cutin' && data.evolution;
    layer.classList.toggle('is-evolution', !!evo);
    if (evo) {
      frame.innerHTML = '<button id="btn-cutin-next" type="button" class="evo-scene ' + kindClass + '">' +
        '<span class="evo-title">' + escapeHtml(data.title) + '</span>' +
        '<span class="evo-cards"><span>' + escapeHtml(evo.from) + '</span><i>➜</i><strong>' +
        '<svg viewBox="0 0 120 84" aria-hidden="true">' + (evo.good ?
          '<path fill="#fffaf2" d="M57 53 Q36 18 6 17 Q7 49 22 45 Q15 60 40 59 L54 69 M63 53 Q84 18 114 17 Q113 49 98 45 Q105 60 80 59 L66 69"/><ellipse cx="60" cy="13" rx="24" ry="8" fill="none" stroke="#ffdf4b" stroke-width="7"/>' :
          '<path fill="#ff6686" d="M51 38 Q21 9 10 6 Q6 31 38 50 L13 57 L36 64 L48 76 M69 38 Q99 9 110 6 Q114 31 82 50 L107 57 L84 64 L72 76"/>') +
        '<path fill="#ffdd50" d="M60 23 L69 42 L91 44 L75 59 L79 80 L60 70 L41 80 L45 59 L29 44 L51 42Z"/></svg>' +
        escapeHtml(evo.to) + '</strong></span><span class="evo-next">次の手番から 全' + escapeHtml(String(evo.turns)) + '回</span></button>';
    } else if (isStudio) {
      var anchorId = data.charId || (isNews ? 'announcer' : 'momotaro');
      var anchorHtml = getCharSVG(anchorId, 260);
      var monitorTheme = data.kind === 'bad' ? 'is-bad' : (data.kind === 'good' ? 'is-good' : 'is-info');
      frame.innerHTML =
        '<div class="studio-stage-row">' +
          '<div class="studio-monitor ' + monitorTheme + '">' +
            '<div class="studio-monitor-header">' +
              '<span class="studio-monitor-tag">' + escapeHtml(data.badge || (isNews ? '鉄道ニュース' : 'トピックス')) + '</span>' +
              (deltaHtml || '') +
            '</div>' +
            '<div class="studio-monitor-screen">' +
              (bannerHtml ? ('<div class="studio-monitor-art">' + bannerHtml + '</div>') : '') +
              (data.title ? '<h3 class="studio-monitor-title">' + escapeHtml(data.title) + '</h3>' : '') +
            '</div>' +
          '</div>' +
          '<div class="studio-anchor" aria-hidden="true">' + anchorHtml + '</div>' +
        '</div>' +
        '<button type="button" id="btn-cutin-next" class="studio-dialog-box cutin-frosted-box">' +
          '<p class="studio-dialog-text">' + escapeHtml(data.text || data.body || data.subtitle || '') + '</p>' +
          '<span class="studio-next-caret cutin-next-marker" aria-hidden="true">▼</span>' +
        '</button>';
    } else {
      frame.innerHTML =
        railHtml +
        '<button type="button" id="btn-cutin-next" class="cutin-frosted-box">' +
          '<div class="cutin-msg-head">' +
            (data.title ? '<h3 class="cutin-title">' + escapeHtml(data.title) + '</h3>' : '') +
            deltaHtml +
          '</div>' +
          '<p class="cutin-text">' + escapeHtml(data.text || data.body || data.subtitle || '') + '</p>' +
          '<div class="cutin-next-marker">▼</div>' +
        '</button>';
    }

    layer.classList.remove('hidden');
    if (isGoal) goalCeremony(this, data, layer);
    else if (!isStudio) Momo.EventStage.show(layer, stType || 'bomby', this._enrichStageData(data), 4);
    var telopL = $('vfx-telop-layer');
    if (telopL && !telopL.classList.contains('hidden')) telopL.classList.add('is-top-banner');

    return new Promise(function (resolve) {
      self._cutinResolve = resolve;
      var nextBtn = $('btn-cutin-next');
      if (nextBtn) {
        nextBtn.onclick = function (e) {
          if (e && e.stopPropagation) e.stopPropagation();
          self.triggerCutinAdvance();
        };
      }
      if (data.autoCloseMs && data.autoCloseMs > 0) {
        var delay = isNews ? Math.max(2600, data.autoCloseMs) : data.autoCloseMs;
        if (isGoal && data.readDelayMs > 0) {
          delay += Math.max(0, data.readDelayMs - 90);
        }
        self._cutinTimer = setTimeout(function () {
          if (self._cutinSeq !== myCutinSeq) return;
          self.dismissCutin();
        }, delay);
      }
    });
  };

  /* ---------------------------------------------------------
     7b. Non-modal Center-Bottom Message Window & Capsule Roulette
     --------------------------------------------------------- */
  function nowMs() {
    if (global.performance && typeof global.performance.now === 'function') {
      return global.performance.now();
    }
    return Date.now();
  }

  function prefersReducedMotion() {
    return !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function normalizeMessageSegments(textOrParts) {
    var segs = [];
    if (Array.isArray(textOrParts)) {
      for (var i = 0; i < textOrParts.length; i++) {
        var part = textOrParts[i];
        if (part == null) continue;
        if (typeof part === 'string') {
          if (part.length) segs.push({ chars: Array.from(part), tone: null });
          continue;
        }
        var t = part.t != null ? String(part.t) : '';
        if (t.length) {
          segs.push({
            chars: Array.from(t),
            tone: (part.tone === 'plus' || part.tone === 'minus') ? part.tone : null
          });
        }
      }
    } else if (textOrParts != null) {
      var s = String(textOrParts);
      if (s.length) segs.push({ chars: Array.from(s), tone: null });
    }
    return segs;
  }

  UIManager.prototype.isMessageOpen = function () {
    var layer = $('message-layer');
    return !!(layer && !layer.classList.contains('hidden'));
  };

  UIManager.prototype.isMessageTyping = function () {
    return !!(this.isMessageOpen() && this._msgTyping);
  };

  UIManager.prototype.completeMessageTyping = function () {
    if (!this.isMessageTyping()) return false;
    if (typeof this._msgFinishTyping === 'function') {
      this._msgFinishTyping();
    }
    return true;
  };

  UIManager.prototype.getMessagePromptId = function () {
    return this.isMessageOpen() ? this._msgPromptId : null;
  };

  UIManager.prototype.hideMessage = function (suppressNotify) {
    if (this._msgTimer) {
      clearInterval(this._msgTimer);
      this._msgTimer = null;
    }
    if (this._msgAutoTimer) {
      clearTimeout(this._msgAutoTimer);
      this._msgAutoTimer = null;
    }
    this._msgTyping = false;
    this._msgFinishTyping = null;
    var layer = $('message-layer');
    if (layer) layer.classList.add('hidden');
    var btn = $('message-window');
    if (btn) {
      btn.onclick = null;
      btn.classList.remove('is-typing');
      delete btn.dataset.playerColor;
    }
    this._msgOnAdvance = null;
    this._msgPromptId = null;
    if (layer) delete layer.dataset.rewardEffect;
    if (this._msgResolve) {
      var res = this._msgResolve;
      this._msgResolve = null;
      res(true);
    }
    if (!suppressNotify) {
      this._notifyOverlayHidden();
    }
  };

  UIManager.prototype.advanceMessage = function () {
    if (!this.isMessageOpen()) return false;
    var now = nowMs();
    if ((now - (this._msgShownAt || 0)) < 75) return false;
    if (this._lastAdvanceTapAt && (now - this._lastAdvanceTapAt) < 65) return false;
    this._lastAdvanceTapAt = now;
    if (this.isMessageTyping()) {
      this.completeMessageTyping();
      this._msgManualCompletedAt = nowMs();
      return true;
    }
    if (this._msgManualCompletedAt && (now - this._msgManualCompletedAt) < 160) return false;
    var onAdv = this._msgOnAdvance;
    if (typeof onAdv === 'function') {
      onAdv();
    } else {
      this.hideMessage();
    }
    return true;
  };

  UIManager.prototype.showMessage = function (textOrParts, opts) {
    var self = this;
    if (this.isMessageOpen() || this._msgResolve) {
      this.hideMessage(true);
    }
    var myMsgSeq = ++this._msgSeq;
    var o = opts || {};
    var layer = $('message-layer');
    var btn = $('message-window');
    var spk = $('message-speaker');
    var body = $('message-text');

    var segs = normalizeMessageSegments(textOrParts);
    var plainText = segs.map(function (s) { return s.chars.join(''); }).join('');
    var eng = Momo.App && Momo.App.engine;
    var stPlayers = (eng && typeof eng.getState === 'function' && eng.getState() && eng.getState().players) || [];
    var resolvedIdx = Number.isInteger(o.targetIdx) ? o.targetIdx : (Number.isInteger(o.actorIdx) ? o.actorIdx : -1);
    if (resolvedIdx < 0 && stPlayers.length > 0) {
      var spkStr = String(o.speaker || '');
      var bestLen = -1;
      for (var pi = 0; pi < stPlayers.length; pi++) {
        var pl = stPlayers[pi];
        if (!pl || !pl.name) continue;
        var hasMatch = (spkStr.indexOf(pl.name) >= 0 || plainText.indexOf(pl.name + '社長') >= 0);
        if (hasMatch && pl.name.length > bestLen) {
          bestLen = pl.name.length;
          resolvedIdx = pi;
        }
      }
    }
    var targetPlayer = (resolvedIdx >= 0 && stPlayers[resolvedIdx]) ? stPlayers[resolvedIdx] : null;
    if (btn) {
      if (targetPlayer) {
        btn.dataset.playerColor = String(((resolvedIdx % 8) + 8) % 8);
      } else {
        delete btn.dataset.playerColor;
      }
    }
    if (spk) {
      var spkRaw = o.speaker ? String(o.speaker).trim() : '';
      var badgeText = spkRaw;
      if (targetPlayer) {
        if (!spkRaw) {
          badgeText = targetPlayer.name + '社長';
        } else if (spkRaw.indexOf(targetPlayer.name) < 0) {
          badgeText = spkRaw + ' ▶ ' + targetPlayer.name + '社長';
        }
      }
      if (badgeText) {
        spk.textContent = badgeText;
        spk.classList.remove('hidden');
      } else {
        spk.textContent = '';
        spk.classList.add('hidden');
      }
    }
    var totalChars = 0;
    var entries = [];
    if (body) {
      body.innerHTML = '';
      for (var i = 0; i < segs.length; i++) {
        var seg = segs[i];
        totalChars += seg.chars.length;
        if (seg.tone) {
          var sp = document.createElement('span');
          sp.className = seg.tone === 'plus' ? 'msg-tone-plus' : 'msg-tone-minus';
          body.appendChild(sp);
          entries.push({ node: sp, chars: seg.chars, fullText: seg.chars.join('') });
        } else {
          var tn = document.createTextNode('');
          body.appendChild(tn);
          entries.push({ node: tn, chars: seg.chars, fullText: seg.chars.join('') });
        }
      }
    }

    function applyUpTo(count) {
      var rem = count;
      for (var j = 0; j < entries.length; j++) {
        var ent = entries[j];
        if (rem <= 0) {
          ent.node.textContent = '';
        } else if (rem >= ent.chars.length) {
          ent.node.textContent = ent.fullText;
          rem -= ent.chars.length;
        } else {
          ent.node.textContent = ent.chars.slice(0, rem).join('');
          rem = 0;
        }
      }
    }

    function scheduleAutoAdvance() {
      if (self._msgAutoTimer) {
        clearTimeout(self._msgAutoTimer);
        self._msgAutoTimer = null;
      }
      if (o.autoCloseMs && o.autoCloseMs > 0) {
        self._msgAutoTimer = setTimeout(function () {
          self._msgAutoTimer = null;
          if (self._msgSeq !== myMsgSeq || !self.isMessageOpen()) return;
          var onAdv = self._msgOnAdvance;
          if (typeof onAdv === 'function') {
            onAdv();
          } else {
            self.hideMessage();
          }
        }, Math.max(90, o.autoCloseMs));
      }
    }

    function finishTyping() {
      if (self._msgSeq !== myMsgSeq) return;
      if (self._msgTimer) {
        clearInterval(self._msgTimer);
        self._msgTimer = null;
      }
      self._msgTyping = false;
      self._msgFinishTyping = null;
      self._msgCompletedAt = nowMs();
      applyUpTo(totalChars);
      if (btn) btn.classList.remove('is-typing');
      scheduleAutoAdvance();
    }

    this._msgPromptId = o.promptId != null ? String(o.promptId) : null;
    this._msgOnAdvance = typeof o.onAdvance === 'function' ? o.onAdvance : null;
    this._msgShownAt = nowMs();
    this._msgCompletedAt = 0;
    this._msgManualCompletedAt = 0;

    if (prefersReducedMotion() || totalChars === 0) {
      this._msgTyping = false;
      this._msgFinishTyping = null;
      this._msgCompletedAt = nowMs();
      applyUpTo(totalChars);
      if (btn) btn.classList.remove('is-typing');
      scheduleAutoAdvance();
    } else {
      var shownCount = 0;
      this._msgTyping = true;
      this._msgFinishTyping = finishTyping;
      if (btn) btn.classList.add('is-typing');
      applyUpTo(0);
      this._msgTimer = setInterval(function () {
        if (self._msgSeq !== myMsgSeq || !self.isMessageOpen()) {
          if (self._msgTimer) {
            clearInterval(self._msgTimer);
            self._msgTimer = null;
          }
          if (self._msgSeq === myMsgSeq) self._msgTyping = false;
          return;
        }
        shownCount++;
        applyUpTo(shownCount);
        if (shownCount >= totalChars) {
          finishTyping();
        }
      }, 28);
    }

    if (layer) {
      layer.classList.remove('hidden');
      layer.dataset.rewardEffect = o.effect || '';
      if (o.effect && Momo.EventStage) {
        Momo.EventStage.show(layer, o.effect, this._enrichStageData({duration:1100}),3);
      }
    }
    if (btn) {
      btn.onclick = function (e) {
        if (e && e.stopPropagation) e.stopPropagation();
        self.advanceMessage();
      };
      try {
        if (!inRoomChat()) btn.focus({ preventScroll: true });
      } catch (e) {
        if (typeof btn.focus === 'function') btn.focus();
      }
    }

    return new Promise(function (resolve) {
      self._msgResolve = resolve;
    });
  };

  var MONTH_ACCENT_COLORS = {
    1: '#ef4444', 2: '#60a5fa', 3: '#f472b6', 4: '#fb7185',
    5: '#22c55e', 6: '#10d894', 7: '#38bdf8', 8: '#f97316',
    9: '#a855f7', 10: '#f59e0b', 11: '#dc2626', 12: '#0ea5e9'
  };

  UIManager.prototype.hideMonthTransitionBanner = function () {
    var curtain = $('month-curtain');
    var layer = $('month-banner-layer');
    var center = $('month-banner-center');
    this._monthBannerOpen = false;
    if (curtain) {
      curtain.classList.remove('active');
      curtain.classList.add('hidden');
    }
    if (layer) layer.classList.add('hidden');
    if (center) center.innerHTML = '';
    this._dismissEventStage(layer);
    this._syncOverlayHudVisibility();
    this._notifyOverlayHidden();
  };

  UIManager.prototype.renderMonthBannerVisual = function (month) {
    var layer = $('month-banner-layer');
    var center = $('month-banner-center');
    var mNum = Number(month) || 4;
    var illus = Momo.Illustrations;
    var mColor = MONTH_ACCENT_COLORS[mNum] || '#10d894';
    this._monthBannerOpen = true;
    Momo.EventStage.show(layer, 'season', this._enrichStageData({ month: mNum }), 2);
    this._syncOverlayHudVisibility();
    var bannerSvg = (illus && typeof illus.getMonthBannerSVG === 'function')
      ? hideSvg(illus.getMonthBannerSVG(mNum))
      : hideSvg('<svg viewBox="0 0 260 160" width="260" height="160"><circle cx="130" cy="80" r="68" fill="#10b981" stroke="#ffffff" stroke-width="6"/><text x="130" y="98" text-anchor="middle" font-size="56" font-weight="900" fill="#ffffff" stroke="#064e3b" stroke-width="4">' + mNum + '月</text></svg>');
    if (center) {
      center.innerHTML =
        '<div class="month-banner-title" style="--month-color:' + mColor + ';"><span class="month-banner-num">' + mNum + '</span><span class="month-banner-unit">月</span></div>' +
        '<div class="month-banner-svg-wrap">' + bannerSvg + '</div>';
    }
    if (layer) {
      layer.classList.remove('hidden');
      var telopL = $('vfx-telop-layer');
      if (telopL && !telopL.classList.contains('hidden')) telopL.classList.add('is-top-banner');
    }
  };

  UIManager.prototype.playMonthCurtainTransition = function (month) {
    var self = this;
    var myMonthSeq = ++this._monthSeq;
    var curtain = $('month-curtain');
    var mNum = Number(month) || 4;
    var reduced = prefersReducedMotion();
    if (curtain && !reduced) {
      curtain.classList.remove('hidden');
      curtain.classList.add('active');
    }
    return new Promise(function (resolve) {
      var stepDelay = reduced ? 10 : 240;
      setTimeout(function () {
        if (curtain) {
          curtain.classList.remove('active');
          setTimeout(function () {
            if (self._monthSeq === myMonthSeq && curtain) curtain.classList.add('hidden');
          }, reduced ? 0 : 240);
        }
        if (self._monthSeq === myMonthSeq) {
          self.renderMonthBannerVisual(mNum);
        }
        resolve(mNum);
      }, stepDelay);
    });
  };

  UIManager.prototype.playMonthExitCurtainTransition = function () {
    var self = this;
    var myMonthSeq = this._monthSeq;
    var curtain = $('month-curtain');
    var reduced = prefersReducedMotion();
    if (reduced) {
      self.hideMonthTransitionBanner();
      return Promise.resolve(true);
    }
    if (curtain) {
      curtain.classList.remove('hidden');
      curtain.classList.add('active');
    }
    return new Promise(function (resolve) {
      setTimeout(function () {
        if (self._monthSeq !== myMonthSeq) { resolve(true); return; }
        self.hideMonthTransitionBanner();
        if (curtain) {
          curtain.classList.remove('hidden');
          curtain.classList.add('active');
        }
        setTimeout(function () {
          if (self._monthSeq !== myMonthSeq) { resolve(true); return; }
          if (curtain) {
            curtain.classList.remove('active');
            setTimeout(function () {
              if (self._monthSeq === myMonthSeq && curtain) curtain.classList.add('hidden');
              resolve(true);
            }, 200);
          } else {
            resolve(true);
          }
        }, 60);
      }, 200);
    });
  };

  UIManager.prototype.showMonthTransitionBanner = function (month, quote, autoCloseMs) {
    var self = this;
    var mNum = Number(month) || 4;
    var illus = Momo.Illustrations;
    var quoteTxt = quote || (illus && typeof illus.getMonthQuote === 'function' ? illus.getMonthQuote(mNum) : '');
    var startSeq;

    return this.playMonthCurtainTransition(mNum).then(function () {
      startSeq = self._monthSeq;
      var msgText = '社長のみなさん！  ' + mNum + '月ですよ〜！' + (quoteTxt ? ('\n' + quoteTxt) : '');
      return self.showMessage(msgText, { speaker: 'オートセーブ中', autoCloseMs: autoCloseMs });
    }).then(function () {
      if (self._monthSeq !== startSeq) return true;
      return self.playMonthExitCurtainTransition();
    });
  };

  UIManager.prototype.hideCharEntrance = function () {
    this._charEntranceSeq++;
    var layer = $('char-entrance-layer');
    var card = $('char-entrance-card');
    if (layer) layer.classList.add('hidden');
    if (card) card.innerHTML = '';
    this._dismissEventStage(layer);
    this._notifyOverlayHidden();
  };

  UIManager.prototype.renderCharEntranceVisual = function (opts) {
    this._charEntranceSeq++;
    var o = opts || {};
    var layer = $('char-entrance-layer');
    var card = $('char-entrance-card');
    var svgHtml = getCharSVG(o.charId || 'bomby_normal', 240);
    var kindCls = o.kind === 'bad' ? ' kind-bad' : '';

    if (card) {
      card.className = 'char-entrance-card' + kindCls;
      card.innerHTML =
        (o.badge ? '<div class="char-entrance-badge">' + escapeHtml(o.badge) + '</div>' : '') +
        '<div class="char-entrance-svg" aria-hidden="true">' + svgHtml + '</div>' +
        (o.title ? '<div class="char-entrance-title">' + escapeHtml(o.title) + '</div>' : '');
    }
    if (layer) {
      layer.classList.remove('hidden');
      var telopL = $('vfx-telop-layer');
      if (telopL && !telopL.classList.contains('hidden')) telopL.classList.add('is-top-banner');
    }
    var sceneKind = o.sceneType || (o.role === 'bomby_transform' && ['bomby_king','bomby_destroy'].indexOf(o.charId)>=0
      ? (o.charId === 'bomby_king' ? 'king-reveal' : 'destroy-reveal')
      : (o.role || (/^bomby/.test(o.charId || '') ? 'bomby' : (/^oidon/.test(o.charId || '') ? 'oidon' : 'hero'))));
    Momo.EventStage.show(layer, sceneKind, this._enrichStageData(o), 4);
    return this._charEntranceSeq;
  };

  UIManager.prototype.showCharEntrance = function (opts) {
    var self = this;
    var o = opts || {};
    var myEntranceSeq = this.renderCharEntranceVisual(o);

    return this.showMessage(o.quote || o.text || (o.title || ''), {
      speaker: o.speaker || o.name || o.badge || '',
      targetIdx: Number.isInteger(o.targetIdx) ? o.targetIdx : o.actorIdx,
      actorIdx: o.actorIdx,
      autoCloseMs: o.autoCloseMs || 0
    }).then(function () {
      if (self._charEntranceSeq === myEntranceSeq) {
        self.hideCharEntrance();
      }
      return true;
    });
  };

  var ROULETTE_TAB_LABELS = {
    money_plus: 'プラス駅',
    money_minus: 'マイナス駅',
    card: 'カード駅',
    nice_card: 'ナイスカード駅',
    takara: '宝くじ駅'
  };

  function formatRouletteItem(kind, item) {
    if (kind === 'takara') {
      if (item && typeof item === 'object') {
        var lbl = item.label != null ? String(item.label) : '';
        if (typeof item.amount === 'number' && item.amount > 0 && lbl.indexOf('円') < 0) {
          return lbl + ' ' + formatMoney(item.amount);
        }
        return lbl || (item.amount > 0 ? formatMoney(item.amount) : 'はずれ');
      }
      if (typeof item === 'number') {
        return item > 0 ? formatMoney(item) : 'はずれ';
      }
      return String(item == null ? '' : item);
    }
    if (kind === 'money_plus' || kind === 'money_minus') {
      if (typeof item === 'number' || (typeof item === 'string' && /^-?\d+(\.\d+)?$/.test(item.trim()))) {
        var n = Number(item);
        if (!isFinite(n)) n = 0;
        var absText = formatMoney(Math.abs(n));
        if (kind === 'money_minus') {
          return '-' + absText;
        }
        return (n < 0 ? '-' : '+') + absText;
      }
      if (item && typeof item === 'object' && item.name != null) {
        return String(item.name);
      }
      return String(item == null ? '' : item);
    }
    if (item && typeof item === 'object' && item.name != null) {
      return String(item.name);
    }
    return String(item == null ? '' : item);
  }

  function renderRouletteReel(reelEl, labels, copies) {
    if (!reelEl) return;
    var html = '';
    var totalCopies = copies || 3;
    for (var c = 0; c < totalCopies; c++) {
      for (var i = 0; i < labels.length; i++) {
        html += '<div class="roulette-row" data-item-index="' + i + '">' + escapeHtml(labels[i]) + '</div>';
      }
    }
    reelEl.innerHTML = html;
  }

  function applyRouletteReelPos(st) {
    var reelEl = $('roulette-reel');
    if (!reelEl || !st) return;
    var baseCopy = st.copies >= 3 ? Math.floor(st.copies / 2) : 0;
    var normPos = ((st.pos % st.baseCount) + st.baseCount) % st.baseCount;
    var y = (st.winH - st.rowH) / 2 - (baseCopy * st.baseCount + normPos) * st.rowH;
    reelEl.style.transform = 'translate3d(0, ' + y.toFixed(2) + 'px, 0)';
    var centerAbs = baseCopy * st.baseCount + Math.round(normPos);
    var rows = reelEl.children;
    if (st._activeRowAbs !== centerAbs) {
      if (typeof st._activeRowAbs === 'number' && rows[st._activeRowAbs]) {
        rows[st._activeRowAbs].classList.remove('is-active-row');
      }
      if (rows[centerAbs]) {
        rows[centerAbs].classList.add('is-active-row');
      }
      st._activeRowAbs = centerAbs;
    }
  }

  UIManager.prototype.isRouletteOpen = function () {
    var layer = $('roulette-layer');
    return !!(this._rouletteState && layer && !layer.classList.contains('hidden'));
  };

  UIManager.prototype.isRouletteStoppable = function () {
    return !!(this.isRouletteOpen() && this._rouletteState && this._rouletteState.canStop && this._rouletteState.phase === 'spinning');
  };

  UIManager.prototype.computeRouletteStopIndex = function () {
    var st = this._rouletteState;
    if (!st || st.baseCount <= 1) return 0;
    if (prefersReducedMotion()) {
      return Math.floor(Math.random() * st.baseCount);
    }
    var naturalExtra = Math.max(Math.round(st.baseCount * 1.6), 6);
    var landedAbs = Math.ceil(st.pos + naturalExtra);
    return ((landedAbs % st.baseCount) + st.baseCount) % st.baseCount;
  };

  UIManager.prototype.requestRouletteStop = function () {
    if (!this.isRouletteStoppable()) return false;
    var fn = this._rouletteState.onStopRequest;
    if (typeof fn === 'function') fn();
    return true;
  };

  UIManager.prototype.advanceRoulette = function () {
    if (this.isRouletteStoppable()) {
      return this.requestRouletteStop();
    }
    var st = this._rouletteState;
    if (this.isRouletteOpen() && st && st.phase === 'holding') {
      this._finishRoulette(typeof st.lastWinner === 'number' ? st.lastWinner : 0);
      return true;
    }
    return false;
  };

  UIManager.prototype._finishRoulette = function (winnerIndex) {
    var st = this._rouletteState;
    if (!st) return;
    if (st.rafId) {
      cancelAnimationFrame(st.rafId);
      st.rafId = null;
    }
    if (st.holdTimer) {
      clearTimeout(st.holdTimer);
      st.holdTimer = null;
    }
    if (st.stopSafetyTimer) {
      clearTimeout(st.stopSafetyTimer);
      st.stopSafetyTimer = null;
    }
    var layer = $('roulette-layer');
    if (layer) {
      layer.classList.add('hidden');
      layer.classList.remove('is-landed', 'is-stoppable');
      layer.onclick = null;
    }
    this._dismissEventStage(layer);
    var stopBtn = $('btn-roulette-stop');
    if (stopBtn) {
      stopBtn.classList.add('hidden');
      stopBtn.disabled = false;
      stopBtn.onclick = null;
    }
    var res = st.resolve;
    this._rouletteState = null;
    if (typeof res === 'function') res(winnerIndex);
    this._notifyOverlayHidden();
  };

  UIManager.prototype.hideRoulette = function () {
    var st = this._rouletteState;
    if (!st) {
      var layer = $('roulette-layer');
      if (layer) {
        layer.classList.add('hidden');
        layer.classList.remove('is-landed', 'is-stoppable');
      }
      this._dismissEventStage(layer);
      var stopBtn = $('btn-roulette-stop');
      if (stopBtn) {
        stopBtn.classList.add('hidden');
        stopBtn.disabled = false;
        stopBtn.onclick = null;
      }
      return;
    }
    var outIdx = typeof st.lastWinner === 'number' ? st.lastWinner : 0;
    this._finishRoulette(outIdx);
  };

  UIManager.prototype.startRoulette = function (cfg) {
    var self = this;
    if (this._rouletteState) {
      this.hideRoulette();
    }
    var c = cfg || {};
    var kind = c.kind || 'money_plus';
    var rawItems = Array.isArray(c.items) && c.items.length ? c.items.slice() : [0];
    var labels = [];
    for (var i = 0; i < rawItems.length; i++) {
      labels.push(formatRouletteItem(kind, rawItems[i]));
    }
    var copies = labels.length <= 2 ? 7 : 5;

    var layer = $('roulette-layer');
    var tabLabel = $('roulette-tab-label');
    var tabActor = $('roulette-tab-actor');
    var stopBtn = $('btn-roulette-stop');
    var hintEl = $('roulette-hint');
    var liveEl = $('roulette-live');
    var reelEl = $('roulette-reel');
    var winEl = $('roulette-window');

    var canStop = !!c.canStop;
    if (layer) {
      layer.setAttribute('data-kind', kind);
      layer.classList.remove('is-landed');
      layer.classList.toggle('is-stoppable', canStop);
      layer.classList.remove('hidden');
    }
    if (tabLabel) {
      tabLabel.textContent = ROULETTE_TAB_LABELS[kind] || 'ルーレット';
    }
    if (tabActor) {
      if (c.actorName) {
        tabActor.textContent = String(c.actorName);
        tabActor.classList.remove('hidden');
      } else {
        tabActor.textContent = '';
        tabActor.classList.add('hidden');
      }
    }
    if (liveEl) {
      liveEl.textContent = (ROULETTE_TAB_LABELS[kind] || 'ルーレット') + ' 回転中';
    }

    renderRouletteReel(reelEl, labels, copies);
    Momo.EventStage.show(layer, kind, this._enrichStageData(c), 2);

    if (stopBtn) {
      stopBtn.disabled = true;
      stopBtn.classList.add('hidden');
      stopBtn.onclick = null;
    }
    if (layer) {
      layer.onclick = function (e) {
        if (e && e.target && e.target.closest && e.target.closest('#btn-roulette-stop')) return;
        self.advanceRoulette();
      };
    }
    var capsule = $('roulette-capsule');
    if (capsule) {
      capsule.onclick = function (e) {
        if (e && e.stopPropagation) e.stopPropagation();
        self.advanceRoulette();
      };
    }
    if (hintEl) {
      if (!canStop) {
        hintEl.textContent = 'ルーレット抽選中…';
        hintEl.classList.remove('hidden');
      } else {
        hintEl.textContent = 'クリック / Space / Enter で決定！';
        hintEl.classList.remove('hidden');
      }
    }

    var sampleRow = reelEl && reelEl.firstElementChild;
    var rowH = (sampleRow && sampleRow.offsetHeight) ? sampleRow.offsetHeight : 48;
    var winH = (winEl && winEl.clientHeight) ? winEl.clientHeight : 76;
    var initPos = (typeof c.initialPos === 'number' && isFinite(c.initialPos))
      ? (((c.initialPos % labels.length) + labels.length) % labels.length)
      : (labels.length > 1 ? Math.random() * labels.length : 0);
    var st = {
      phase: 'spinning',
      kind: kind,
      resultHoldMs: c.resultHoldMs,
      rawItems: rawItems,
      labels: labels,
      baseCount: labels.length,
      copies: copies,
      rowH: rowH,
      winH: winH,
      canStop: canStop,
      onStopRequest: typeof c.onStopRequest === 'function' ? c.onStopRequest : null,
      pos: initPos,
      _activeRowAbs: -1,
      lastTs: 0,
      lastWinner: 0,
      rafId: null,
      holdTimer: null,
      resolve: null
    };
    this._rouletteState = st;
    applyRouletteReelPos(st);

    var done = new Promise(function (resolve) {
      st.resolve = resolve;
    });

    if (!prefersReducedMotion() && st.baseCount > 1) {
      var speedRowsPerSec = 19;
      var tick = function (ts) {
        if (self._rouletteState !== st || st.phase !== 'spinning') return;
        if (!st.lastTs) st.lastTs = ts;
        var dt = Math.min(0.05, Math.max(0, (ts - st.lastTs) / 1000));
        st.lastTs = ts;
        st.pos = (st.pos + speedRowsPerSec * dt) % st.baseCount;
        applyRouletteReelPos(st);
        st.rafId = requestAnimationFrame(tick);
      };
      st.rafId = requestAnimationFrame(tick);
    }

    return { done: done };
  };

  UIManager.prototype.stopRoulette = function (winnerIndex) {
    var self = this;
    var st = this._rouletteState;
    if (!st) return 0;
    if (st.phase !== 'spinning') {
      return typeof st.lastWinner === 'number' ? st.lastWinner : 0;
    }

    var idx;
    if (typeof winnerIndex === 'number' && isFinite(winnerIndex)) {
      idx = ((Math.floor(winnerIndex) % st.baseCount) + st.baseCount) % st.baseCount;
    } else {
      idx = this.computeRouletteStopIndex();
    }
    st.lastWinner = idx;
    st.phase = 'stopping';

    if (st.rafId) {
      cancelAnimationFrame(st.rafId);
      st.rafId = null;
    }

    var stopBtn = $('btn-roulette-stop');
    if (stopBtn) {
      stopBtn.disabled = true;
      stopBtn.classList.add('hidden');
    }

    var targetSlot = idx;
    var winEl = $('roulette-window');
    if (winEl && winEl.clientHeight) st.winH = winEl.clientHeight;
    var reelEl = $('roulette-reel');
    var layer = $('roulette-layer');
    var liveEl = $('roulette-live');
    if (layer) layer.classList.remove('is-stoppable');

    var speedMult = this.getMoveSpeedMultiplier();
    var speedScale = speedMult < 0.3 ? 0.62 : (speedMult < 0.7 ? 0.8 : 1.0);

    var finishLand = function () {
      if (self._rouletteState !== st) return;
      if (st.stopSafetyTimer) {
        clearTimeout(st.stopSafetyTimer);
        st.stopSafetyTimer = null;
      }
      if (st.phase === 'holding') return;
      st.pos = targetSlot;
      st.phase = 'holding';
      applyRouletteReelPos(st);
      if (reelEl) {
        var winAbs = Math.floor(st.copies / 2) * st.baseCount + targetSlot;
        var winRow = reelEl.children[winAbs];
        if (winRow) winRow.classList.add('is-winner-row');
      }
      if (layer) layer.classList.add('is-landed');
      if (liveEl) {
        liveEl.textContent = (ROULETTE_TAB_LABELS[st.kind] || 'ルーレット') + ' 結果: ' + st.labels[targetSlot];
      }
      var holdMs = (typeof st.resultHoldMs === 'number' && st.resultHoldMs > 0)
        ? st.resultHoldMs
        : (prefersReducedMotion() ? 220 : Math.round(680 * speedScale));
      st.holdTimer = setTimeout(function () {
        if (self._rouletteState !== st) return;
        self._finishRoulette(idx);
      }, holdMs);
    };

    if (prefersReducedMotion() || st.baseCount <= 1) {
      finishLand();
      return idx;
    }

    var startPos = ((st.pos % st.baseCount) + st.baseCount) % st.baseCount;
    var delta = ((targetSlot - startPos) % st.baseCount + st.baseCount) % st.baseCount;
    var revs = delta < st.baseCount * 0.4 ? 2 : 1;
    var totalSteps = revs * st.baseCount + delta;
    var durationMs = Math.max(420, Math.round((780 + Math.min(260, totalSteps * 14)) * speedScale));
    var startTs = 0;

    st.stopSafetyTimer = setTimeout(function () {
      finishLand();
    }, durationMs + 180);

    var decelTick = function (ts) {
      if (self._rouletteState !== st || st.phase !== 'stopping') return;
      if (!startTs) startTs = ts;
      var t = Math.min(1, (ts - startTs) / durationMs);
      if (t >= 1) {
        finishLand();
        return;
      }
      var eased = 1 - Math.pow(1 - t, 3.5);
      st.pos = (startPos + totalSteps * eased) % st.baseCount;
      applyRouletteReelPos(st);
      st.rafId = requestAnimationFrame(decelTick);
    };
    st.rafId = requestAnimationFrame(decelTick);
    return idx;
  };

  /* ---------------------------------------------------------
     8. March Settlement Screen (3月決算)
     --------------------------------------------------------- */
  function buildHistoryChartSVG(settlementData, ranks) {
    var hist = settlementData && settlementData.history;
    var labels = (hist && Array.isArray(hist.labels) && hist.labels.length > 0)
      ? hist.labels
      : ['4月', '3月'];
    var series = (hist && Array.isArray(hist.series) && hist.series.length > 0)
      ? hist.series
      : ranks.map(function (r) {
          var c = Momo.Config.PLAYER_COLORS[r.idx] || Momo.Config.PLAYER_COLORS[0];
          return { idx: r.idx, name: r.name, color: c.hex, values: [10000, r.totalAssets] };
        });

    var minVal = 0;
    var maxVal = 10000;
    for (var s = 0; s < series.length; s++) {
      var vals = series[s].values || [];
      for (var v = 0; v < vals.length; v++) {
        if (vals[v] < minVal) minVal = vals[v];
        if (vals[v] > maxVal) maxVal = vals[v];
      }
    }
    if (maxVal <= minVal) maxVal = minVal + 10000;
    var pad = Math.max(1000, Math.round((maxVal - minVal) * 0.14));
    maxVal += pad;
    if (minVal < 0) minVal -= Math.round(pad * 0.5);

    var W = 470;
    var H = 224;
    var plotX = 96;
    var plotY = 14;
    var plotW = 358;
    var plotH = 178;

    function toY(val) {
      var ratio = (val - minVal) / (maxVal - minVal);
      return plotY + plotH - ratio * plotH;
    }

    var gridHtml = '';
    var rows = 6;
    for (var g = 0; g <= rows; g++) {
      var gy = plotY + (plotH * g / rows);
      gridHtml += '<line x1="' + plotX + '" y1="' + gy.toFixed(1) + '" x2="' + (plotX + plotW) + '" y2="' + gy.toFixed(1) + '" stroke="#6b442a" stroke-width="1.2"/>';
    }
    var zeroY = toY(0);
    if (zeroY >= plotY && zeroY <= plotY + plotH) {
      gridHtml += '<line x1="' + plotX + '" y1="' + zeroY.toFixed(1) + '" x2="' + (plotX + plotW) + '" y2="' + zeroY.toFixed(1) + '" stroke="#e9d8a6" stroke-width="2.2"/>';
      gridHtml += '<text x="' + (plotX - 8) + '" y="' + (zeroY + 5).toFixed(1) + '" text-anchor="end" font-size="13" font-weight="900" fill="#2b1800">0円</text>';
    }
    gridHtml += '<text x="' + (plotX - 8) + '" y="' + (plotY + 13) + '" text-anchor="end" font-size="13" font-weight="900" fill="#2b1800">' + escapeHtml(formatMoney(maxVal)) + '</text>';
    if (minVal < 0) {
      gridHtml += '<text x="' + (plotX - 8) + '" y="' + (plotY + plotH - 2) + '" text-anchor="end" font-size="13" font-weight="900" fill="#b91c1c">' + escapeHtml(formatMoney(minVal)) + '</text>';
    }

    var xLabelsHtml = '';
    var ptCount = labels.length;
    for (var li = 0; li < ptCount; li++) {
      if (ptCount > 6 && li !== 0 && li !== ptCount - 1 && li % 3 !== 0) continue;
      var lx = ptCount <= 1 ? (plotX + plotW / 2) : (plotX + (plotW * li / (ptCount - 1)));
      xLabelsHtml += '<text x="' + lx.toFixed(1) + '" y="' + (plotY + plotH + 18) + '" text-anchor="middle" font-size="11.5" font-weight="800" fill="#4f3d2c">' + escapeHtml(labels[li]) + '</text>';
    }

    var linesHtml = '';
    var legendHtml = '';
    for (var si = 0; si < series.length; si++) {
      var sr = series[si];
      var cObj = Momo.Config.PLAYER_COLORS[sr.idx] || Momo.Config.PLAYER_COLORS[0];
      var strokeCol = (sr.idx === 2 || /#eab308/i.test(sr.color || cObj.hex)) ? '#fde047' : (sr.color || cObj.hex);
      var sVals = sr.values || [];
      var pts = [];
      if (sVals.length === 1) {
        var singleY = toY(sVals[0]).toFixed(1);
        pts.push(plotX.toFixed(1) + ',' + singleY);
        pts.push((plotX + plotW).toFixed(1) + ',' + singleY);
      } else {
        for (var vi = 0; vi < sVals.length; vi++) {
          var px = plotX + (plotW * vi / (sVals.length - 1));
          var py = toY(sVals[vi]);
          pts.push(px.toFixed(1) + ',' + py.toFixed(1));
        }
      }
      if (pts.length >= 2) {
        linesHtml += '<polyline fill="none" stroke="' + strokeCol + '" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" points="' + pts.join(' ') + '"/>';
      }
      legendHtml += '<span class="history-legend-chip" style="background:' + cObj.hex + ';">' + escapeHtml(sr.name) + '社長</span>';
    }

    var svg =
      '<svg class="history-chart-svg" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true" focusable="false">' +
        '<rect x="0" y="0" width="' + W + '" height="' + H + '" rx="10" fill="#fffdf6" stroke="#c99248" stroke-width="2.5"/>' +
        '<rect x="' + plotX + '" y="' + plotY + '" width="' + plotW + '" height="' + plotH + '" fill="#432818" stroke="#2b1800" stroke-width="2"/>' +
        gridHtml +
        linesHtml +
        xLabelsHtml +
      '</svg>';

    return { svgHtml: svg, legendHtml: legendHtml };
  }

  UIManager.prototype.showSettlementScreen = function (settlementData, isFinalYear, autoCloseMs) {
    if (this._switchShowSettlementScreen) {
      return this._switchShowSettlementScreen(settlementData, isFinalYear, autoCloseMs);
    }
    var self = this;
    this.clearToasts();
    this.hideAllScreens();
    this.activeScreen = 'settlement';

    var bgEl = $('settlement-bg-art');
    if (bgEl) bgEl.innerHTML = getBannerSVG('settlement_bg', {});

    var ranks = (settlementData && settlementData.rankings) || [];
    var rankRowsHtml = '';
    for (var r = 0; r < ranks.length; r++) {
      var row = ranks[r];
      var col = Momo.Config.PLAYER_COLORS[row.idx] || Momo.Config.PLAYER_COLORS[0];
      var delta = row.rankDelta || 0;
      var arrowSvg = delta > 0
        ? getIconSVG('arrow_up', null, 20)
        : (delta < 0 ? getIconSVG('arrow_down', null, 20) : getIconSVG('arrow_same', null, 20));

      rankRowsHtml +=
        '<div class="rank-row">' +
          '<div class="rank-num ' + (r === 0 ? 'rank-1' : '') + '">' + (r + 1) + '位</div>' +
          '<span class="mini-dot" style="background:' + col.hex + ';width:16px;height:16px;"></span>' +
          '<div class="rank-info">' +
            '<div class="rank-name">' + escapeHtml(row.name) + '社長</div>' +
            '<div class="rank-sub">今年の収益: ' + escapeHtml(formatMoney(row.annualIncome || 0)) + ' ／ 所持物件: ' + (row.propertyCount || 0) + '件</div>' +
          '</div>' +
          '<div class="rank-assets">' + escapeHtml(formatMoney(row.totalAssets)) + '</div>' +
          '<div class="rank-arrow">' + arrowSvg + '</div>' +
        '</div>';
    }

    var chartInfo = buildHistoryChartSVG(settlementData, ranks);
    var yearNum = settlementData ? settlementData.year : 1;

    var content = $('settlement-content');
    content.innerHTML =
      '<div class="settlement-title-row">' +
        '<h2 class="settlement-gold-title">決算</h2>' +
        '<span class="settlement-year-pill">' + yearNum + '年目 3月決算</span>' +
      '</div>' +
      '<div class="settlement-grid">' +
        '<div class="settlement-ranks cream-panel">' + rankRowsHtml + '</div>' +
        '<div class="settlement-chart cream-panel">' +
          '<div class="history-head">' +
            '<span class="history-title-tag">発展の記録</span>' +
            '<span class="history-year-tag">' + yearNum + '年</span>' +
          '</div>' +
          chartInfo.svgHtml +
          '<div class="history-legend">' + chartInfo.legendHtml + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="settlement-footer">' +
        '<button type="button" id="btn-settlement-next" class="btn-start-cta">' +
          (isFinalYear ? '最終結果発表へ！ [ENTER]' : 'つぎの年へ進む [ENTER]') +
        '</button>' +
      '</div>';

    $('settlement-screen').classList.remove('hidden');

    return new Promise(function (resolve) {
      var done = false;
      function finish() {
        if (done) return;
        done = true;
        self._settlementConfirm = null;
        resolve(true);
      }
      $('btn-settlement-next').onclick = finish;
      self._settlementConfirm = finish;
      if (autoCloseMs && autoCloseMs > 0) {
        setTimeout(finish, autoCloseMs);
      }
    });
  };

  /* ---------------------------------------------------------
     9. Game Over Podium Screen
     --------------------------------------------------------- */
  UIManager.prototype.showGameOverScreen = function (rankings, state, awards) {
    if (this._switchShowGameOverScreen) {
      return this._switchShowGameOverScreen(rankings, state, awards);
    }
    var self = this;
    this.clearToasts();
    this.hideAllScreens();
    this.activeScreen = 'gameover';

    var bgEl = $('gameover-bg-art');
    if (bgEl) bgEl.innerHTML = getBannerSVG('settlement_bg', {});

    var winner = rankings && rankings[0] ? rankings[0] : { idx: 0, name: '1P', totalAssets: 0, charId: 'momotaro' };
    var winnerPlayer = state && state.players ? state.players[winner.idx] : null;
    var charId = (winnerPlayer && winnerPlayer.charId) || 'momotaro';

    var rowsHtml = '';
    for (var i = 0; i < (rankings ? rankings.length : 0); i++) {
      var r = rankings[i];
      var col = Momo.Config.PLAYER_COLORS[r.idx] || Momo.Config.PLAYER_COLORS[0];
      rowsHtml +=
        '<div class="rank-row">' +
          '<div class="rank-num ' + (i === 0 ? 'rank-1' : '') + '">' + (i + 1) + '位</div>' +
          '<span class="mini-dot" style="background:' + col.hex + ';width:16px;height:16px;"></span>' +
          '<div class="rank-info"><div class="rank-name">' + escapeHtml(r.name) + '社長</div>' +
          '<div class="rank-sub">物件 ' + (r.propertyCount || 0) + '件 ／ 現金 ' + escapeHtml(formatMoney(r.money || 0)) + '</div></div>' +
          '<div class="rank-assets">' + escapeHtml(formatMoney(r.totalAssets)) + '</div>' +
        '</div>';
    }

    var content = $('gameover-content');
    content.innerHTML =
      '<div class="cream-panel podium-card">' +
        '<div class="settlement-year-pill" style="display:inline-flex;align-items:center;gap:8px;">' + getIconSVG('trophy', null, 18) + '<span>' + (state ? state.totalYears : 3) + '年間の大激闘 終了！</span></div>' +
        '<h2 class="settlement-gold-title" style="font-size:30px;letter-spacing:0.06em;">優勝：' + escapeHtml(winner.name) + '社長！</h2>' +
        '<div class="podium-winner-hero">' +
          getCharSVG(charId, 84) +
          '<div style="font-size:18px;font-weight:900;color:#b45309;">最終総資産: ' + escapeHtml(formatMoney(winner.totalAssets)) + '</div>' +
        '</div>' +
        '<div class="podium-list">' + rowsHtml + '</div>' +
        '<button type="button" id="btn-gameover-title" class="btn-start-cta">タイトルへもどる [ENTER]</button>' +
      '</div>';

    $('gameover-screen').classList.remove('hidden');

    return new Promise(function (resolve) {
      function finish() {
        self._gameoverConfirm = null;
        resolve(true);
      }
      $('btn-gameover-title').onclick = finish;
      self._gameoverConfirm = finish;
    });
  };

  /* ---------------------------------------------------------
     Room Chat Drawer UI
     --------------------------------------------------------- */
  UIManager.prototype._bindChatUI = function () {
    var self = this;
    var toggleBtn = $('chat-toggle-btn');
    var closeBtn = $('chat-close-btn');
    var form = $('chat-form');
    var input = $('chat-input');

    if (toggleBtn) {
      toggleBtn.onclick = function (e) {
        if (e && e.stopPropagation) e.stopPropagation();
        self.toggleChat();
      };
    }
    if (closeBtn) {
      closeBtn.onclick = function (e) {
        if (e && e.stopPropagation) e.stopPropagation();
        self.setChatOpen(false);
      };
    }
    if (form) {
      form.onsubmit = function (e) {
        if (e && e.preventDefault) e.preventDefault();
        if (!input) return;
        var text = String(input.value || '').trim();
        if (!text) return;
        input.value = '';
        if (self._chatState && typeof self._chatState.onSend === 'function') {
          self._chatState.onSend(text);
          input.focus({ preventScroll: true });
        }
      };
    }
    if (input) {
      input.onkeydown = function (e) {
        e.stopPropagation();
        if (e.isComposing || e.keyCode === 229) return;
        if (e.key === 'Escape') {
          e.preventDefault();
          self.setChatOpen(false);
        }
      };
    }
  };

  UIManager.prototype.bindChatActions = function (handlers) {
    if (!this._chatState) return;
    this._chatState.onSend = handlers && typeof handlers.onSend === 'function' ? handlers.onSend : null;
  };

  UIManager.prototype._renderChatMessages = function () {
    var listEl = $('chat-messages');
    if (!listEl) return;
    var follow = listEl.scrollHeight - listEl.clientHeight - listEl.scrollTop < 24;
    var previousScroll = listEl.scrollTop;
    listEl.innerHTML = '';
    var msgs = (this._chatState && this._chatState.messages) || [];
    if (msgs.length === 0) {
      var empty = document.createElement('div');
      empty.className = 'chat-empty';
      empty.textContent = 'メッセージはまだありません';
      listEl.appendChild(empty);
      return;
    }
    for (var i = 0; i < msgs.length; i++) {
      var m = msgs[i];
      var row = document.createElement('div');
      var cIdx = typeof m.senderSlotIdx === 'number' ? m.senderSlotIdx : 0;
      var colors = (Momo.Config && Momo.Config.PLAYER_COLORS) || [];
      var col = colors[cIdx % colors.length] || { hex: '#1678e6' };
      row.className = 'chat-msg-row';
      row.dataset.playerColor = String(((cIdx % 8) + 8) % 8);
      row.style.borderLeftColor = col.hex || '#1678e6';
      row.style.setProperty('--chat-player-color', col.hex || '#1678e6');

      var meta = document.createElement('div');
      meta.className = 'chat-msg-meta';

      var senderEl = document.createElement('span');
      senderEl.className = 'chat-msg-sender';
      senderEl.style.background = col.hex || '#1678e6';
      senderEl.textContent = (m.senderName || '社長') + '社長';
      meta.appendChild(senderEl);

      if (m.timeText) {
        var timeEl = document.createElement('span');
        timeEl.className = 'chat-msg-time';
        timeEl.textContent = m.timeText;
        meta.appendChild(timeEl);
      }

      var body = document.createElement('div');
      body.className = 'chat-msg-body';
      body.textContent = m.text;

      var tail = document.createElement('span');
      tail.className = 'chat-msg-comma';
      tail.setAttribute('aria-hidden', 'true');
      tail.style.background = col.hex || '#1678e6';

      row.appendChild(meta);
      row.appendChild(body);
      row.appendChild(tail);
      listEl.appendChild(row);
    }
    listEl.scrollTop = follow ? listEl.scrollHeight : previousScroll;
  };

  UIManager.prototype.setChatPlayerColor = function (slotIdx) {
    var colors = (Momo.Config && Momo.Config.PLAYER_COLORS) || [];
    var idx = typeof slotIdx === 'number' ? slotIdx : 0;
    var col = colors[((idx % colors.length) + colors.length) % colors.length] || { hex: '#1d7ff2' };
    var wrap = $('chat-drawer-wrap');
    if (wrap) wrap.style.setProperty('--chat-self-color', col.hex);
    var btn = $('chat-toggle-btn');
    if (btn) btn.style.setProperty('--chat-self-color', col.hex);
  };

  UIManager.prototype._updateChatUnreadUI = function () {
    var badge = $('chat-unread-badge');
    if (!badge) return;
    var count = (this._chatState && this._chatState.unread) || 0;
    if (count > 0 && !(this._chatState && this._chatState.open)) {
      badge.textContent = count > 99 ? '99+' : String(count);
      badge.classList.remove('hidden');
    } else {
      badge.textContent = '0';
      badge.classList.add('hidden');
    }
  };

  UIManager.prototype.setChatOpen = function (open) {
    var isOpen = !!open;
    if (this._chatState) {
      this._chatState.open = isOpen;
      if (isOpen) this._chatState.unread = 0;
    }
    var wrap = $('chat-drawer-wrap');
    var drawer = $('chat-drawer');
    var toggleBtn = $('chat-toggle-btn');
    if (wrap) wrap.classList.toggle('is-open', isOpen);
    if (drawer) {
      drawer.classList.toggle('hidden', !isOpen);
      drawer.setAttribute('aria-hidden', isOpen ? 'false' : 'true');
    }
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    }
    this._updateChatUnreadUI();
    if (isOpen) {
      var listEl = $('chat-messages');
      if (listEl) listEl.scrollTop = listEl.scrollHeight;
      var input = $('chat-input');
      if (input) {
        try { input.focus({ preventScroll: true }); } catch (e) {}
      }
    } else {
      var inputClose = $('chat-input');
      if (inputClose && document.activeElement === inputClose && typeof inputClose.blur === 'function') {
        try { inputClose.blur(); } catch (e) {}
      }
    }
  };

  UIManager.prototype.toggleChat = function () {
    this.setChatOpen(!(this._chatState && this._chatState.open));
  };

  UIManager.prototype.setChatRoom = function (roomKey, roomLabel) {
    var key = String(roomKey || '');
    var label = String(roomLabel || 'ルームチャット');
    if (this._chatState.roomKey !== key) {
      this._chatState.roomKey = key;
      this._chatState.messages = [];
      this._chatState.seenMsgIds = {};
      this._chatState.unread = 0;
      this._renderChatMessages();
      this._updateChatUnreadUI();
    }
    this._chatState.roomLabel = label;
    var lblEl = $('chat-room-label');
    if (lblEl) lblEl.textContent = label;
  };

  UIManager.prototype.clearChatMessages = function () {
    if (!this._chatState) return;
    this._chatState.roomKey = '';
    this._chatState.roomLabel = '';
    this._chatState.messages = [];
    this._chatState.seenMsgIds = {};
    this._chatState.unread = 0;
    this.setChatOpen(false);
    var input = $('chat-input');
    if (input) input.value = '';
    var lblEl = $('chat-room-label');
    if (lblEl) lblEl.textContent = 'ルーム待機中';
    this._renderChatMessages();
    this._updateChatUnreadUI();
  };

  UIManager.prototype.appendChatMessage = function (msg) {
    if (!msg || !this._chatState) return false;
    var text = String(msg.text || '').trim();
    if (!text) return false;
    var msgRoom = String(msg.roomId || '');
    if (this._chatState.roomKey && msgRoom && msgRoom !== this._chatState.roomKey) {
      return false;
    }
    var msgId = msg.msgId ? String(msg.msgId) : '';
    if (msgId && this._chatState.seenMsgIds[msgId]) {
      return false;
    }
    if (msgId) this._chatState.seenMsgIds[msgId] = true;

    var d = msg.ts ? new Date(msg.ts) : new Date();
    var hh = String(d.getHours()).padStart(2, '0');
    var mm = String(d.getMinutes()).padStart(2, '0');

    this._chatState.messages.push({
      msgId: msgId,
      roomId: msgRoom,
      senderSlotIdx: typeof msg.senderSlotIdx === 'number' ? msg.senderSlotIdx : 0,
      senderName: String(msg.senderName || '社長'),
      text: text,
      timeText: hh + ':' + mm
    });
    if (this._chatState.messages.length > 100) {
      this._chatState.messages.shift();
    }
    if (!this._chatState.open) {
      this._chatState.unread++;
    }
    this._renderChatMessages();
    this._updateChatUnreadUI();
    return true;
  };


  // =========================================================================
  // Switch UI 拡張 1: VFX・2段階変身/銀次・16駅ルーレット・HUD絶好調オーラ
  // =========================================================================
  UIManager.prototype.triggerImpactFX = function (opts) {
    opts = opts || {};
    var layer = $('vfx-layer');
    var telopLayer = $('vfx-telop-layer');
    var flashEl = $('vfx-flash');
    var speedEl = $('vfx-speedlines');
    var partEl = $('vfx-particles');
    var telopWrap = $('vfx-telop-wrap');
    var telopMain = $('vfx-telop-main');
    var telopSub = $('vfx-telop-sub');
    if (!layer && !telopLayer) return;
    Momo.EventStage.show(layer, 'eventfx', this._enrichStageData(opts), 1);

    if (this._vfxTimer) { clearTimeout(this._vfxTimer); this._vfxTimer = null; }
    var themeCls = 'theme-' + (opts.theme || 'gold');
    if (layer) {
      layer.className = 'vfx-layer is-active ' + themeCls;
      layer.classList.remove('hidden');
    }
    var hasOverlay = !!(
      opts.topBanner ||
      ($('char-entrance-layer') && !$('char-entrance-layer').classList.contains('hidden')) ||
      ($('cutin-layer') && !$('cutin-layer').classList.contains('hidden')) ||
      ($('modal-layer') && !$('modal-layer').classList.contains('hidden')) ||
      ($('roulette-layer') && !$('roulette-layer').classList.contains('hidden')) ||
      ($('message-layer') && !$('message-layer').classList.contains('hidden'))
    );
    var isZekkocho = !!(opts.zekkochoBurst || (opts.telop && String(opts.telop).indexOf('絶好調') !== -1));
    if (telopLayer) {
      telopLayer.className = 'vfx-telop-layer is-active ' + themeCls + (hasOverlay ? ' is-top-banner' : '') + (isZekkocho ? ' is-zekkocho-burst' : '');
      telopLayer.classList.remove('hidden');
    }

    if (flashEl) {
      flashEl.className = 'vfx-flash';
      void flashEl.offsetWidth;
      if (opts.flash) flashEl.classList.add('flash-' + opts.flash);
    }
    if (speedEl) {
      speedEl.classList.toggle('is-on', opts.speedlines !== false);
    }
    if (telopWrap && telopMain && telopSub) {
      telopMain.textContent = opts.telop || '';
      telopSub.textContent = opts.sub || opts.subTelop || '';
      telopWrap.classList.remove('has-telop');
      void telopWrap.offsetWidth;
      if (opts.telop) telopWrap.classList.add('has-telop');
    }
    if (partEl) {
      var pMode = opts.particles || 'confetti';
      var pColors = pMode === 'fire' ? ['#ef4444', '#f97316', '#fde047']
        : (pMode === 'lightning' ? ['#c084fc', '#facc15', '#ffffff']
        : (pMode === 'sparkle' ? ['#fef08a', '#38bdf8', '#ffffff']
        : ['#ff4d6d', '#fde047', '#38bdf8', '#4ade80', '#a855f7']));
      var pHtml = '';
      var pCount = opts.particleCount || (isZekkocho ? 28 : 32);
      for (var i = 0; i < pCount; i++) {
        var sx = 12 + Math.random() * 76;
        var sy = 18 + Math.random() * 64;
        var dx = ((Math.random() - 0.5) * 520).toFixed(0) + 'px';
        var dy = ((Math.random() - 0.65) * 440).toFixed(0) + 'px';
        var rot = ((Math.random() - 0.5) * 720).toFixed(0) + 'deg';
        var dur = (0.75 + Math.random() * 0.9).toFixed(2) + 's';
        if (isZekkocho && i % 2 === 0) {
          var starSz = 26 + Math.floor(Math.random() * 24);
          pHtml += '<span class="vfx-particle vfx-star-svg" style="left:' + sx.toFixed(1) + '%;top:' + sy.toFixed(1) + '%;width:' + starSz + 'px;height:' + starSz + 'px;--dx:' + dx + ';--dy:' + dy + ';--rot:' + rot + ';--dur:' + dur + ';"><svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="12,1.5 14.9,8.3 22.3,9 16.7,13.9 18.4,21.2 12,17.3 5.6,21.2 7.3,13.9 1.7,9 9.1,8.3" fill="#fef08a" stroke="#f59e0b" stroke-width="1.3"/></svg></span>';
        } else {
          var sz = pMode === 'lightning' ? '4px;height:26px' : (7 + Math.floor(Math.random() * 9)) + 'px;height:' + (5 + Math.floor(Math.random() * 7)) + 'px';
          var col = pColors[i % pColors.length];
          pHtml += '<span class="vfx-particle" style="left:' + sx.toFixed(1) + '%;top:' + sy.toFixed(1) + '%;width:' + sz + ';background:' + col + ';--dx:' + dx + ';--dy:' + dy + ';--rot:' + rot + ';--dur:' + dur + ';"></span>';
        }
      }
      partEl.innerHTML = pHtml;
    }
    if (opts.shake) {
      var root = document.getElementById('app') || document.body;
      var cls = opts.shake === 'heavy' ? 'fx-heavy-shake' : 'fx-shake';
      root.classList.remove('fx-shake', 'fx-heavy-shake');
      void root.offsetWidth;
      root.classList.add(cls);
      setTimeout(function () { root.classList.remove('fx-shake', 'fx-heavy-shake'); }, 700);
    }
    var self = this;
    var ms = opts.duration || opts.durationMs || 1650;
    this._vfxTimer = setTimeout(function () {
      if (layer) {
        layer.classList.add('hidden');
        layer.classList.remove('is-active');
      }
      self._dismissEventStage(layer);
      if (telopLayer) {
        telopLayer.classList.add('hidden');
        telopLayer.classList.remove('is-active', 'is-top-banner');
      }
      if (partEl) partEl.innerHTML = '';
    }, ms);
  };

  UIManager.prototype.showBombyTransformFX = function (ev) {
    var self = this, app = $('app');
    if (this._transformation) this._transformation.close();
    var root = document.createElement('section');
    root.className = 'transform-theatre';
    root.dataset.phase = 'blackout';
    root.setAttribute('aria-label', '貧乏神の変身');

    var portrait = document.createElement('div');
    portrait.className = 'transform-portrait';
    portrait.setAttribute('aria-hidden', 'true');
    var result = document.createElement('div');
    result.className = 'transform-result';
    result.setAttribute('role', 'status');
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'transform-skip hidden';
    button.textContent = 'つぎへ [Space]';
    root.append(portrait, result, button);
    app.appendChild(root);

    var reduced = prefersReducedMotion();
    var finalFormId = ev.charId || ('bomby_' + (ev.form || 'normal'));
    var returning = finalFormId === 'bomby_normal';
    var forms = Momo.ContentData.BOMBIES;
    var shadows = returning ? ['bomby_' + (ev.fromForm || 'mini')]
      : ['bomby_normal', 'bomby_mini', 'bomby_king'].filter(function (id) { return id !== finalFormId; });
    var timers = [];
    var ready = false;
    var closed = false;
    return new Promise(function (resolve) {
      function close() {
        if (closed) return;
        closed = true;
        timers.forEach(clearTimeout);
        if (Momo.EventStage) Momo.EventStage.dismiss(root);
        root.remove();
        self._transformation = null;
        self._notifyOverlayHidden();
        resolve(true);
      }
      function skip() {
        if (ready) close();
      }
      function reveal() {
        root.dataset.phase = 'reveal';
        var duration = reduced ? 1280 : 2200;
        portrait.innerHTML = getCharSVGRaw(finalFormId, 320);
        if (Momo.EventStage) {
          Momo.EventStage.show(root, 'bomby_transform', self._enrichStageData({
            charId: finalFormId, bombyType: finalFormId.replace(/^bomby_/, ''),
            role: 'bomby_transform', transformReveal: true,
            targetIdx: ev.targetIdx, duration: duration / 1000
          }), 6);
        }
        var title = document.createElement('strong');
        title.textContent = ev.name || '貧乏神';
        result.appendChild(title);
        if (ev.quote) {
          var quote = document.createElement('p');
          quote.textContent = ev.quote;
          result.appendChild(quote);
        }
        timers.push(setTimeout(function () {
          ready = true;
          button.classList.remove('hidden');
        }, reduced ? 220 : 700));
        timers.push(setTimeout(close, duration));
      }
      function glimpse(index) {
        if (index === shadows.length) { reveal(); return; }
        var id = shadows[index];
        root.dataset.phase = 'glimpse';
        var face = document.createElement('div');
        face.innerHTML = getCharSVGRaw(id, 320);
        portrait.replaceChildren(face);
        var form = forms[id.replace(/^bomby_/, '')];
        result.textContent = form ? form.name : '';
        timers.push(setTimeout(function () {
          result.textContent = '';
          glimpse(index + 1);
        }, reduced ? 340 : 630));
      }
      button.onclick = skip;
      self._transformation = { close: close, skip: skip };
      timers.push(setTimeout(function () { glimpse(0); }, reduced ? 140 : 280));
    });
  };

  UIManager.prototype.showGinjiTwoStageFX = function (ginjiEvent, renderer, autoAdvanceMs) {
    var self = this;
    var d = ginjiEvent.disguise || {};
    var intro = ginjiEvent.introText || d.introText || '「社長さん！とびっきりの名産品がありますよ！」';
    var reveal = ginjiEvent.revealText || d.revealText || '「……って、おい！！お前『スリの銀次』だろーー！！」';
    var gTargetIdx = Number.isInteger(ginjiEvent.playerIdx) ? ginjiEvent.playerIdx : undefined;
    return new Promise(function (resolve) {
      self.showCutin({
        sceneType: 'ginji_cutin',
        charId: 'ginji_disguise',
        targetIdx: gTargetIdx,
        blocked: !!ginjiEvent.blocked,
        badge: '旅の名物売り…？',
        title: (d.title || d.name) ? ((d.title || d.name) + ' 登場…？') : '親切な旅の商人…？',
        text: (ginjiEvent.playerName ? (ginjiEvent.playerName + '社長の前に現れた！ ') : '') + intro,
        autoCloseMs: 1450
      }).then(function () {
        if (renderer && renderer.triggerShake) renderer.triggerShake(1.6, 550);
        if (ginjiEvent.blocked) {
          self.triggerImpactFX({ theme: 'blue', flash: 'white', telop: 'スリの銀次 撃退！！', sub: (ginjiEvent.blockedBy === 'pato' ? 'パトカー出動！サイレン全開で逮捕だ！！' : (ginjiEvent.blockedBy === 'hero_mito' ? '水戸黄門の印籠が光った！！' : 'へっちゃらカードで鉄壁ブロック！！')), speedlines: true, particles: 'sparkle', shake: 'light', topBanner: true, duration: 1700 });
          self.showCutin({
            sceneType: 'ginji_busted',
            charId: ginjiEvent.blockedBy === 'hero_mito' ? 'hero_mito' : 'pato',
            targetIdx: gTargetIdx,
            blocked: true,
            blockedBy: ginjiEvent.blockedBy,
            badge: '防犯大成功！',
            title: 'スリの銀次を御用だ！！',
            text: reveal + (ginjiEvent.blockedBy === 'pato' ? ' パトカードでスリの銀次を見事に蹴散らした！現金は無事！' : ' 完璧な防犯で1円も盗まれずに済んだ！'),
            kind: 'good',
            autoCloseMs: autoAdvanceMs || 2000
          }).then(resolve);
        } else {
          self.triggerImpactFX({ theme: 'crimson', flash: 'red', telop: 'スリの銀次だーー！！', sub: formatMoney(ginjiEvent.stolen || 0) + ' をスられた！！', speedlines: true, particles: 'fire', shake: 'heavy', topBanner: true, duration: 1900 });
          self.showCutin({
            sceneType: 'ginji_cutin',
            charId: 'ginji',
            targetIdx: gTargetIdx,
            blocked: false,
            badge: '正体発覚！！',
            title: '正体は「スリの銀次」！！',
            text: reveal + ' ' + (ginjiEvent.playerName || '') + '社長は ' + formatMoney(ginjiEvent.stolen || 0) + ' を抜き取られてしまった！！',
            moneyDelta: -(ginjiEvent.stolen || 0),
            kind: 'bad',
            autoCloseMs: autoAdvanceMs || 2200
          }).then(resolve);
        }
      });
    });
  };

  UIManager.prototype.dismissGoal16Roulette = function () {
    if (typeof this._goal16ForceClose === 'function') {
      var fn = this._goal16ForceClose;
      this._goal16ForceClose = null;
      fn();
      return true;
    }
    return false;
  };

  UIManager.prototype.showGoal16Roulette = function (goalEvent, autoPickMs, opts) {
    var cands = (goalEvent && Array.isArray(goalEvent.roulette16) && goalEvent.roulette16.length > 0)
      ? goalEvent.roulette16
      : [{ id: goalEvent.newGoalNodeId, name: goalEvent.newGoalName }];
    var winnerId = goalEvent.newGoalNodeId;
    var winIdx = 0;
    for (var i = 0; i < cands.length; i++) {
      if (cands[i].id === winnerId) { winIdx = i; break; }
    }
    var self = this;
    var rOpts = opts || {};
    return this._openModalPromise(function (box, finish) {
      var cells = '';
      for (var k = 0; k < cands.length; k++) {
        var cn = cands[k];
        cells += '<div class="roulette-16-cell' + (cn.isDoubleGoal ? ' is-double' : '') + '" data-r16="' + k + '">' +
          '<div>' + escapeHtml(cn.name) + '</div>' +
          (cn.isDoubleGoal ? '<div style="font-size:10px;color:#b45309;font-weight:900;">海外・援助金2倍!</div>' : '') +
        '</div>';
      }
      box.innerHTML =
        '<h2 class="modal-header-title" id="modal-box-title">つぎの目的地 ' + cands.length + '駅ルーレット！</h2>' +
        '<div id="r16-status" class="modal-subbanner">全国' + cands.length + 'の候補地から抽選中……！！</div>' +
        '<div class="roulette-16-grid">' + cells + '</div>' +
        '<div class="modal-actions-row"><button type="button" id="btn-r16-ok" class="btn-start-cta" disabled>抽選中…</button></div>';

      var step = 0;
      var totalSteps = cands.length + winIdx;
      var curLit = 0;
      var done = false;
      var closed = false;
      var spinTimer = null;
      var autoTimer = null;
      function closeRoulette() {
        if (closed) return;
        closed = true;
        self._goal16ForceClose = null;
        if (spinTimer) { clearTimeout(spinTimer); spinTimer = null; }
        if (autoTimer) { clearTimeout(autoTimer); autoTimer = null; }
        finish(true);
      }
      self._goal16ForceClose = closeRoulette;
      function highlight(idx, isFinal) {
        var all = box.querySelectorAll('[data-r16]');
        for (var j = 0; j < all.length; j++) {
          all[j].classList.remove('is-lit', 'is-winner');
          if (j === idx) all[j].classList.add(isFinal ? 'is-winner' : 'is-lit');
        }
      }
      function tickSpin() {
        if (closed || !self.isModalOpen()) {
          self._goal16ForceClose = null;
          if (spinTimer) { clearTimeout(spinTimer); spinTimer = null; }
          if (autoTimer) { clearTimeout(autoTimer); autoTimer = null; }
          return;
        }
        if (step < totalSteps) {
          curLit = (curLit + 1) % cands.length;
          highlight(curLit, false);
          step++;
          var rem = totalSteps - step;
          var delay = rem > 6 ? 65 : (rem > 2 ? 120 : 195);
          spinTimer = setTimeout(tickSpin, delay);
        } else if (!done) {
          done = true;
          highlight(winIdx, true);
          var stEl = $('r16-status');
          if (stEl) stEl.textContent = 'つぎの目的地は「' + (goalEvent.newGoalName || '') + '」（援助金 ' + formatMoney(goalEvent.newGoalBonus || 0) + '）に決定！！';
          var okBtn = $('btn-r16-ok');
          if (okBtn) {
            okBtn.disabled = false;
            okBtn.textContent = '出発進行！ [ENTER]';
            okBtn.onclick = function (e) {
              if (e && e.stopPropagation) e.stopPropagation();
              if (typeof rOpts.onConfirm === 'function') {
                rOpts.onConfirm();
                return;
              }
              closeRoulette();
            };
            try { if (!inRoomChat()) okBtn.focus({ preventScroll: true }); } catch (e) {}
          }
          self.triggerImpactFX({ theme: 'gold', flash: 'gold', telop: '次の目的地：' + (goalEvent.newGoalName || ''), sub: '援助金 ' + formatMoney(goalEvent.newGoalBonus || 0), speedlines: true, particles: 'confetti', topBanner: true, duration: 1300 });
          if (autoPickMs && autoPickMs > 0) autoTimer = setTimeout(function () { if (!closed && self.isModalOpen()) closeRoulette(); }, autoPickMs);
        }
      }
      spinTimer = setTimeout(tickSpin, 80);
    }, true);
  };

  var _origUpdateHUD = UIManager.prototype.updateHUD;
  UIManager.prototype.updateHUD = function (state, engine, uiOpts) {
    _origUpdateHUD.call(this, state, engine, uiOpts);
    if (!state || !Array.isArray(state.players)) return;
    var curIdx = this._hudActorIndex(state, engine);
    var curP = state.players[curIdx];
    var cache = this._hudCache || (this._hudCache = {});

    // Display economy badge cleanly inside top HUD bottom row next to year pill
    var c = (Momo && Momo.ContentData) || {};
    var econKey = state.economy || 'normal';
    var eDef = (c.ECONOMY_STATES && c.ECONOMY_STATES[econKey]) || null;
    if (eDef && cache.econKey !== econKey) {
      cache.econKey = econKey;
      var yearEl = $('hud-year-label');
      if (yearEl && yearEl.parentNode) {
        var existing = document.getElementById('hud-econ-pill');
        if (!existing) {
          existing = document.createElement('span');
          existing.id = 'hud-econ-pill';
          existing.className = 'hud-econ-pill';
          yearEl.parentNode.insertBefore(existing, yearEl);
        }
        existing.textContent = eDef.name;
        existing.style.background = eDef.badgeColor || '#3b82f6';
        existing.style.display = (econKey === 'normal') ? 'none' : 'inline-flex';
      }
    }
    if (curP) {
      var isChouCur = !!(curP.buffs && curP.buffs.chouZekkochoTurns > 0);
      var isZekCur = isChouCur || !!(curP.zekkochoTurns > 0 || (curP.buffs && curP.buffs.zekkochoTurns > 0));
      var zekState = isChouCur ? 2 : (isZekCur ? 1 : 0);
      if (cache.zekState !== zekState) {
        cache.zekState = zekState;
        var stackEl = $('hud-top-stack');
        var capEl = $('president-capsule');
        if (stackEl) {
          stackEl.classList.toggle('is-zekkocho', zekState === 1);
          stackEl.classList.toggle('is-chou-zekkocho', zekState === 2);
        }
        if (capEl) {
          capEl.classList.toggle('is-zekkocho', zekState === 1);
          capEl.classList.toggle('is-chou-zekkocho', zekState === 2);
        }
      }
      if (curP.zone === 'galaxy' && engine && engine.getPlayerGoalDistance) {
        var gDistText = '太陽' + engine.getPlayerGoalDistance(curP) + 'マス';
        if (cache.distLabel !== gDistText) {
          cache.distLabel = gDistText;
          var distEl = $('hud-goal-dist-num');
          if (distEl) distEl.textContent = gDistText;
        }
      }
    }
  };


  // =========================================================================
  // Switch UI 拡張 2: まとめ買い(ミント緑)・100倍乗っ取り・各種駅/イベントモーダル・決算/事件簿
  // =========================================================================
  UIManager.prototype._switchOpenPropertyBuyModal = function (player, nodeId, engine, mirrorOpts, onTrade) {
    var self = this;
    this.setTurnColor(player.idx);
    var propResult = { done: true, heroEvents: [] };
    var bulkSelectedIds = [];
    var spectator = !!(mirrorOpts && mirrorOpts.spectatorMode);

    return this._openModalPromise(function (box, finish) {
      var mLayer = $('modal-layer');
      if (mLayer) mLayer.classList.add('has-prop-3tier');
      box.classList.add('is-prop-3tier', 'is-prop-list');
      var statusNote = '';
      var selectedPid = null;
      var cardRefs = {};
      var propOrder = [];
      var promptByPid = {};

      function buildPromptText(pr, infoPrice, canBuyProp, canStealProp, isMineProp, isUnownedProp) {
        if (!pr) return '';
        if (canStealProp) {
          return '「' + pr.name + '」を ' + infoPrice + ' で100倍乗っ取れます。';
        }
        if (isMineProp) {
          return '「' + pr.name + '」は すでに 所有しています！';
        }
        if (!isUnownedProp) return '「' + pr.name + '」は 他の社長が所有しています。';
        if (canBuyProp) {
          return '「' + pr.name + '」を ' + infoPrice + ' で購入できます。';
        }
        return '「' + pr.name + '」は 持ち金が 足りません…';
      }

      var initInfo = engine.getStationInfo(nodeId);
      var initState = engine.getState();
      var initPlayer = initState.players[player.idx];
      var initProps = ((initInfo && initInfo.properties) || []).filter(function (pr) {
        return pr && (Number(pr.price) || 0) > 0;
      });
      var stName = (initInfo && initInfo.name) || nodeId;

      var cardsHtml = '';
      for (var i = 0; i < initProps.length; i++) {
        var pr0 = initProps[i];
        propOrder.push(pr0.id);
        var extraTag0 = pr0.isMomotaroLand ? ' 【全+5%】' : ((pr0.category !== '鉄道' && pr0.isRailway) ? ' 【鉄道】' : '');
        cardsHtml +=
          '<div class="prop-card-cell" data-card-wrap="' + escapeHtml(pr0.id) + '">' +
            '<input type="checkbox" class="prop-bulk-chk" data-bulk-id="' + escapeHtml(pr0.id) + '" aria-label="まとめ買い選択: ' + escapeHtml(pr0.name) + '">' +
            '<button type="button" class="prop-card-btn modal-row-item" data-prop-id="' + escapeHtml(pr0.id) + '" data-mode="buy">' +
              '<div class="prop-card-head">' +
                '<span class="prop-card-name">' + escapeHtml(pr0.name) + '</span>' +
                '<span class="prop-card-owner" data-role="owner"></span>' +
              '</div>' +
              '<div class="prop-card-meta">' +
                '<span class="prop-card-cat">' + escapeHtml(pr0.category || '商業') + extraTag0 + '</span>' +
                '<span class="prop-card-price price-label" data-role="price"></span>' +
                '<span class="prop-card-rate">' + Math.round((pr0.rate || 0) * 100) + '%</span>' +
                '<span class="prop-card-income" data-role="income"></span>' +
              '</div>' +
            '</button>' +
          '</div>';
      }

      box.innerHTML =
        '<div class="prop-top-bar" id="modal-box-title">' +
          '<span class="prop-top-who">' + escapeHtml(initPlayer.name) + '社長 <span id="prop-top-100x-badge"></span></span>' +
          '<span class="prop-top-station">' + escapeHtml(stName) + '駅</span>' +
          '<span class="prop-top-mid">持ち金</span>' +
          '<span class="prop-top-money" id="prop-top-money"></span>' +
        '</div>' +
        '<div id="prop-mono-slot"></div>' +
        '<div class="prop-columns"><span>物件名・所有者</span><span>業種</span><span>価格</span><span>収益率</span><span>年収目安</span></div>' +
        '<div class="prop-table-panel prop-buy-list" aria-label="駅の物件" tabindex="-1">' +
          (cardsHtml || '<div style="padding:12px;">購入可能な物件がありません。</div>') +
        '</div>' +
        '<div id="prop-bulk-slot"></div>' +
        '<div class="prop-msg-panel">' +
          '<div class="prop-msg-text" id="prop-msg-text"></div>' +
          '<div style="display:flex;align-items:center;gap:10px;flex-shrink:0;">' +
            '<span class="prop-msg-caret" aria-hidden="true"></span>' +
            '<button type="button" id="btn-prop-done" class="teal-pill-btn">購入を終わる [ESC]</button>' +
          '</div>' +
        '</div>';

      // Cache DOM references once (zero DOM rebuilds on buy!)
      var allWraps = box.querySelectorAll('[data-card-wrap]');
      for (var w = 0; w < allWraps.length; w++) {
        var wrapEl = allWraps[w];
        var pidKey = wrapEl.getAttribute('data-card-wrap');
        cardRefs[pidKey] = {
          wrap: wrapEl,
          chk: wrapEl.querySelector('.prop-bulk-chk'),
          btn: wrapEl.querySelector('[data-prop-id]'),
          owner: wrapEl.querySelector('[data-role="owner"]'),
          income: wrapEl.querySelector('[data-role="income"]'),
          price: wrapEl.querySelector('[data-role="price"]')
        };
      }

      var moneyEl = $('prop-top-money');
      var badge100xEl = $('prop-top-100x-badge');
      var monoSlotEl = $('prop-mono-slot');
      var bulkSlotEl = $('prop-bulk-slot');
      var list = box.querySelector('.prop-buy-list');
      var msgEl = $('prop-msg-text');

      function setSelection(pid, focusBtn) {
        if (!pid || !cardRefs[pid]) return;
        selectedPid = pid;
        for (var k = 0; k < propOrder.length; k++) {
          var idK = propOrder[k];
          if (cardRefs[idK] && cardRefs[idK].btn) {
            cardRefs[idK].btn.classList.toggle('is-selected-row', idK === pid);
          }
        }
        if (msgEl && promptByPid[pid]) {
          msgEl.textContent = statusNote || promptByPid[pid];
        }
        if (focusBtn && !spectator && !inRoomChat()) {
          var row = cardRefs[pid];
          row.wrap.scrollIntoView({ block: 'nearest' });
          (row.btn.disabled ? list : row.btn).focus({ preventScroll: true });
        }
      }

      async function executeBuy(pid) {
        var ref = cardRefs[pid];
        if (spectator || !ref || !ref.btn || ref.btn.disabled) return;
        var mode = ref.btn.getAttribute('data-mode');
        var res = await self._stationTrade(box, function () {
          return mode === 'takeover100x'
            ? engine.takeoverProperty100x(player.idx, nodeId, pid)
            : engine.buyProperty(player.idx, pid);
        });
        if (res && res.ok) {
          if (onTrade) onTrade();
          if (mode === 'takeover100x') {
            statusNote = (res.prop ? res.prop.name : '物件') + ' を100倍乗っ取り！！';
            self.triggerImpactFX({ theme: 'purple', flash: 'purple', telop: '100倍 乗っ取り！！', sub: res.prevOwnerName + 'から強奪買収完了！', speedlines: true, particles: 'lightning', shake: 'heavy', topBanner: true, duration: 1900 });
          } else {
            statusNote = (res.propName || '物件') + ' を購入しました！';
            if (pid === 'oka_5') self.triggerImpactFX({ theme: 'gold', flash: 'gold', telop: '桃太郎ランド購入！！', sub: '全所持物件収益率 +5% UP！！', speedlines: true, particles: 'confetti', shake: 'heavy', topBanner: true, duration: 2200 });
            if (res.monopolyAchieved || res.achievedMonopoly) {
              statusNote += ' ' + stName + ' を独占！（収益2倍）';
              self.triggerImpactFX({ theme: 'gold', flash: 'gold', telop: stName + ' 独占！！', sub: '収益2倍にパワーアップ！', speedlines: true, particles: 'confetti', topBanner: true, duration: 1500 });
            }
          }
          if (res.heroEntranceEvent) propResult.heroEvents.push(res.heroEntranceEvent);
          self.updateHUD(engine.getState(), (Momo.App && Momo.App.engine) || engine);
          updateInPlace(true);
        } else if (res && res.reason) {
          statusNote = res.reason;
          setSelection(pid, false);
        }
      }

      function updateInPlace(advanceFocusIfBought) {
        var info = engine.getStationInfo(nodeId);
        var state = engine.getState();
        var curPlayer = state.players[player.idx];
        var props = ((info && info.properties) || []).filter(function (pr) {
          return pr && (Number(pr.price) || 0) > 0;
        });
        var can100x = typeof engine.canTakeover100x === 'function' && engine.canTakeover100x();
        var colors = (Momo.Config && Momo.Config.PLAYER_COLORS) || [];

        if (moneyEl) moneyEl.textContent = formatMoney(curPlayer.money);
        if (badge100xEl) {
          badge100xEl.innerHTML = can100x ? '<span class="hud-econ-pill" style="background:#7e22ce;font-size:11px;">100倍解禁</span>' : '';
        }

        var ownedByMe = 0;
        var unownedIds = [];
        var firstBuyablePid = null;
        var bulkCost = 0;
        var bulkInc = 0;

        for (var idxP = 0; idxP < props.length; idxP++) {
          var pr = props[idxP];
          var ref = cardRefs[pr.id];
          if (!ref) continue;
          var isMine = pr.ownerIdx === curPlayer.idx;
          var isUnowned = !(typeof pr.ownerIdx === 'number' && pr.ownerIdx >= 0);
          var isRival = !isUnowned && !isMine;
          if (isMine) ownedByMe++;
          else if (isUnowned) unownedIds.push(pr.id);

          var buyCost = typeof pr.buyCost === 'number' ? pr.buyCost : pr.price;
          var cost100x = pr.price * 100;
          var canBuy = isUnowned && curPlayer.money >= buyCost;
          var canSteal100 = isRival && can100x && curPlayer.money >= cost100x;
          var actionable = canBuy || canSteal100;
          if (actionable && !firstBuyablePid) firstBuyablePid = pr.id;

          var isBulkSel = canBuy && bulkSelectedIds.indexOf(pr.id) !== -1;
          ref.income.textContent = formatMoney(pr.annualIncome);
          ref.income.classList.toggle('negative', pr.annualIncome < 0);
          ref.wrap.classList.toggle('selected-bulk', isBulkSel);

          var priceDisplay = formatMoney(isRival && can100x ? cost100x : (isUnowned ? buyCost : pr.price));
          promptByPid[pr.id] = canBuy
            ? pr.name + '　購入後の持ち金 ' + formatMoney(curPlayer.money - buyCost)
            : buildPromptText(pr, priceDisplay, canBuy, canSteal100, isMine, isUnowned);

          if (ref.chk) {
            ref.chk.style.visibility = canBuy && !spectator ? '' : 'hidden';
            ref.chk.disabled = spectator || !canBuy;
            ref.chk.checked = isBulkSel;
          }
          if (ref.btn) {
            ref.btn.disabled = spectator || !actionable;
            ref.btn.setAttribute('data-mode', canSteal100 ? 'takeover100x' : 'buy');
            ref.btn.classList.toggle('is-unaffordable', !actionable && !isMine);
            ref.btn.classList.toggle('is-owned-mine', isMine);
            ref.btn.classList.toggle('is-bulk-selected', isBulkSel);
          }
          if (ref.price) {
            ref.price.textContent = (canSteal100 ? '100倍 ' : '') + priceDisplay;
          }
          if (ref.owner) {
            if (!isUnowned && state.players[pr.ownerIdx]) {
              var oCol = colors[pr.ownerIdx % colors.length] || { hex: '#1d7ff2' };
              ref.owner.innerHTML = '<span class="owner-badge" style="background:' + oCol.hex + ';">' + escapeHtml(state.players[pr.ownerIdx].name) + '</span>';
            } else {
              ref.owner.innerHTML = '<span class="tag-pill">空き</span>';
            }
          }
        }

        bulkSelectedIds = bulkSelectedIds.filter(function (id) {
          return unownedIds.indexOf(id) !== -1 && cardRefs[id].chk.checked;
        });

        if (monoSlotEl) {
          if (props.length > 0 && ownedByMe === props.length) {
            monoSlotEl.innerHTML = '<div class="modal-subbanner monopoly">独占達成！プラス物件収益2倍＆赤字物件半減！</div>';
          } else if (props.length > 0 && ownedByMe === props.length - 1) {
            monoSlotEl.innerHTML = '<div class="modal-subbanner">あと1件で独占達成！</div>';
          } else {
            monoSlotEl.innerHTML = '';
          }
        }

        if (bulkSlotEl && !spectator) {
          var bulkQuote = typeof engine.getBulkBuyQuote === 'function'
            ? engine.getBulkBuyQuote(curPlayer.idx, nodeId, bulkSelectedIds.length ? bulkSelectedIds : undefined) : null;
          bulkCost = bulkQuote ? bulkQuote.totalCost : 0;
          bulkInc = bulkQuote ? bulkQuote.totalEstIncome : 0;
          if (unownedIds.length > 0 && bulkQuote && bulkQuote.items.length > 0) {
            bulkSlotEl.innerHTML =
              '<div class="prop-bulk-bar">' +
                '<div class="prop-bulk-summary">' +
                  (bulkSelectedIds.length
                    ? ('選択 ' + bulkSelectedIds.length + '件　' + escapeHtml(formatMoney(bulkCost)) +
                      (curPlayer.money < bulkCost ? '　不足 ' : '　残金 ') + escapeHtml(formatMoney(Math.abs(curPlayer.money - bulkCost))))
                    : ('空き ' + bulkQuote.items.length + '件　合計 ' + escapeHtml(formatMoney(bulkCost)) + '　年収目安 ' + escapeHtml(formatMoney(bulkInc)))) +
                '</div>' +
                '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
                  '<button type="button" id="btn-bulk-select-all" class="btn-teal-pill btn-mini">' + (bulkSelectedIds.length ? '選択解除' : '全選択') + '</button>' +
                  '<button type="button" id="btn-bulk-exec" class="btn-bulk-buy"' + ((bulkSelectedIds.length === 0 || curPlayer.money < bulkCost) ? ' disabled' : '') + '>まとめて買う</button>' +
                '</div>' +
              '</div>';
            var btnSelAll = $('btn-bulk-select-all');
            if (btnSelAll) {
              btnSelAll.onclick = function () {
                if (bulkSelectedIds.length > 0) bulkSelectedIds = [];
                else {
                  for (var u = 0; u < props.length; u++) {
                    var uBuyCost = typeof props[u].buyCost === 'number' ? props[u].buyCost : props[u].price;
                    if (!(typeof props[u].ownerIdx === 'number' && props[u].ownerIdx >= 0) && curPlayer.money >= uBuyCost) {
                      bulkSelectedIds.push(props[u].id);
                    }
                  }
                }
                updateInPlace(false);
              };
            }
            var btnBulkExec = $('btn-bulk-exec');
            if (btnBulkExec) {
              btnBulkExec.onclick = async function () {
                if (btnBulkExec.disabled) return;
                btnBulkExec.disabled = true;
                var bRes = await self._stationTrade(box, function () {
                  return engine.buyPropertiesBulk(player.idx, nodeId, bulkSelectedIds.slice());
                });
                if (!btnBulkExec.isConnected || !self.isModalOpen()) return;
                btnBulkExec.disabled = false;
                if (bRes && bRes.ok) {
                  if (onTrade) onTrade();
                  bulkSelectedIds = [];
                  statusNote = bRes.bought.length + '件をまとめて購入！';
                  if (bRes.boughtMomotaroLand) {
                    self.triggerImpactFX({ theme: 'gold', flash: 'gold', telop: '桃太郎ランド買収！！', sub: '全所持物件の収益率が永続 +5% アップ！！', speedlines: true, particles: 'confetti', shake: 'heavy', topBanner: true, duration: 2200 });
                  } else if (bRes.achievedMonopoly) {
                    self.triggerImpactFX({ theme: 'gold', flash: 'gold', telop: stName + ' 独占達成！！', sub: 'プラス物件収益が2倍に！', speedlines: true, particles: 'confetti', topBanner: true, duration: 1800 });
                  }
                  if (Array.isArray(bRes.heroEvents)) {
                    for (var bhe = 0; bhe < bRes.heroEvents.length; bhe++) {
                      propResult.heroEvents.push(bRes.heroEvents[bhe]);
                    }
                  }
                  self.updateHUD(engine.getState(), (Momo.App && Momo.App.engine) || engine);
                  updateInPlace(true);
                } else if (bRes && bRes.reason) self.showToast(bRes.reason);
              };
            }
          } else {
            bulkSlotEl.innerHTML = '';
          }
        }

        if (!selectedPid || !cardRefs[selectedPid] || (advanceFocusIfBought && cardRefs[selectedPid].btn && cardRefs[selectedPid].btn.disabled)) {
          selectedPid = firstBuyablePid || propOrder[0] || null;
        }
        if (selectedPid) setSelection(selectedPid, advanceFocusIfBought && !!firstBuyablePid);
        else if (msgEl) msgEl.textContent = statusNote || ('物件駅！ ' + stName + '！');
      }

      // Bind card events once (zero re-binding on buy!)
      for (var pIdx = 0; pIdx < propOrder.length; pIdx++) {
        (function (pid) {
          var ref = cardRefs[pid];
          if (!ref) return;
          if (ref.chk) {
            ref.chk.onchange = function (e) {
              if (e.currentTarget.checked) {
                if (bulkSelectedIds.indexOf(pid) === -1) bulkSelectedIds.push(pid);
              } else {
                bulkSelectedIds = bulkSelectedIds.filter(function (x) { return x !== pid; });
              }
              updateInPlace(false);
            };
          }
          if (ref.btn) {
            ref.btn.onmouseenter = function () { statusNote = ''; setSelection(pid, false); };
            ref.btn.onfocus = function () { statusNote = ''; setSelection(pid, false); };
            ref.btn.onclick = function () { executeBuy(pid); };
          }
        })(propOrder[pIdx]);
      }

      // Space / Enter / Arrow keyboard navigation inside property buy modal
      var onPropKeyDown = function (e) {
        if (inRoomChat(e.target)) return;
        if (spectator || self._cardBusy || !self.isModalOpen() || !box.classList.contains('is-prop-list')) return;
        if (self.isRouletteOpen && self.isRouletteOpen()) return;
        var k = e.key;
        if (k === 'Escape' && document.activeElement.classList.contains('prop-bulk-chk')) {
          e.preventDefault();
          finish(propResult);
          return;
        }
        if (k === ' ' || k === 'Spacebar' || k === 'Enter') {
          var active = document.activeElement;
          if (active && (active.id === 'btn-prop-done' || active.classList.contains('prop-bulk-chk'))) return;
          if (active && (active.id === 'btn-bulk-select-all' || active.id === 'btn-bulk-exec')) return;
          e.preventDefault();
          e.stopPropagation();
          if (selectedPid) executeBuy(selectedPid);
          return;
        }
        if (k === 'ArrowRight' || k === 'ArrowLeft' || k === 'ArrowDown' || k === 'ArrowUp') {
          if (!propOrder.length) return;
          e.preventDefault();
          var curI = propOrder.indexOf(selectedPid);
          if (curI < 0) curI = 0;
          var delta = (k === 'ArrowDown' || k === 'ArrowRight') ? 1 : -1;
          var nextI = ((curI + delta) % propOrder.length + propOrder.length) % propOrder.length;
          statusNote = '';
          setSelection(propOrder[nextI], true);
        }
      };
      document.addEventListener('keydown', onPropKeyDown, true);

      function cleanupModalHooks() {
        document.removeEventListener('keydown', onPropKeyDown, true);
        if (box) box.classList.remove('is-prop-list');
      }
      self._modalCleanupFn = cleanupModalHooks;

      var done = $('btn-prop-done');
      done.hidden = spectator;
      done.onclick = function () { finish(propResult); };
      updateInPlace(true);
      self.watchCardView(engine, player.idx, function () { updateInPlace(false); });
    }, propResult, mirrorOpts);
  };

  UIManager.prototype._switchShowSettlementScreen = function (settlementData, isFinalYear, autoCloseMs) {
    var self = this;
    var yearNum = settlementData ? settlementData.year : 1;
    if (this.activeScreen === 'settlement' && this._settlementPresentation &&
        this._settlementPresentation.year === yearNum) return this._settlementPresentation.promise;
    this.clearToasts();
    this.hideAllScreens();
    this.activeScreen = 'settlement';
    var bgEl = $('settlement-bg-art');
    if (bgEl) bgEl.innerHTML = getBannerSVG('settlement_bg', {});

    var ranks = (settlementData && settlementData.rankings) || [];
    var econName = (settlementData && settlementData.economy && settlementData.economy.name) || '平年景気';
    var peachMedalCols = ['#facc15', '#e2e8f0', '#d97706', '#a16207'];
    var rankRowsHtml = '';
    for (var r = 0; r < ranks.length; r++) {
      var row = ranks[r];
      var delta = row.rankDelta || 0;
      var arrowSvg = delta > 0 ? getIconSVG('arrow_up', null, 20) : (delta < 0 ? getIconSVG('arrow_down', null, 20) : getIconSVG('arrow_same', null, 20));
      var pInc = typeof row.propertyIncome === 'number' ? row.propertyIncome : (row.annualIncome || 0);
      var rInc = typeof row.railwayIncome === 'number' ? row.railwayIncome : 0;
      var isNeg = typeof row.totalAssets === 'number' && row.totalAssets < 0;
      var medalHtml =
        '<div class="rank-peach-medal rank-' + (r + 1) + '">' +
          getIconSVG('peach', peachMedalCols[r] || '#d97706', 40) +
          '<span>' + (r + 1) + '位</span>' +
        '</div>';
      rankRowsHtml +=
        '<div class="rank-row">' +
          medalHtml +
          '<div class="rank-info">' +
            '<div class="rank-name">' + escapeHtml(row.name) + '社長</div>' +
            '<div class="rank-sub">今年収益: ' + escapeHtml(formatMoney(row.annualIncome || 0)) + ' ／ 物件 ' + (row.propertyCount || 0) + '件（物件 ' + escapeHtml(formatMoney(pInc)) + ' / 鉄道 ' + escapeHtml(formatMoney(rInc)) + '）</div>' +
          '</div>' +
          '<div class="rank-assets' + (isNeg ? ' is-negative' : '') + '">' + escapeHtml(formatMoney(row.totalAssets)) + '</div>' +
          '<div class="rank-arrow">' + arrowSvg + '</div>' +
        '</div>';
    }
    var byIdx = ranks.slice().sort(function (a, b) { return a.idx - b.idx; });
    var playerTabsHtml = '';
    for (var pt = 0; pt < byIdx.length; pt++) {
      var prRow = byIdx[pt];
      var pCol = Momo.Config.PLAYER_COLORS[prRow.idx] || Momo.Config.PLAYER_COLORS[0];
      playerTabsHtml += '<span class="settlement-player-tab" style="background:' + pCol.hex + ';">' + escapeHtml(prRow.name) + '社長</span>';
    }
    var chartInfo = buildHistoryChartSVG(settlementData, ranks);
    var content = $('settlement-content');
    content.innerHTML =
      '<div class="settlement-title-row">' +
        '<h2 class="settlement-gold-title">決算</h2>' +
        '<span class="settlement-year-pill">' + yearNum + '年目 3月決算（' + escapeHtml(econName) + '）</span>' +
      '</div>' +
      '<div class="settlement-grid">' +
        '<div class="settlement-ranks cream-panel">' +
          '<div class="settlement-board-head"><span class="settlement-board-tag">総資産</span><span class="settlement-board-year">' + yearNum + '年</span></div>' +
          rankRowsHtml +
          (playerTabsHtml ? ('<div class="settlement-player-tabs">' + playerTabsHtml + '</div>') : '') +
        '</div>' +
        '<div class="settlement-chart cream-panel">' +
          '<div class="history-head"><span class="history-title-tag">発展の記録</span><span class="history-year-tag">' + yearNum + '年</span></div>' +
          chartInfo.svgHtml + '<div class="history-legend">' + chartInfo.legendHtml + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="settlement-footer"><button type="button" id="btn-settlement-next" class="btn-start-cta">' +
        (isFinalYear ? '最終結果発表へ！ [ENTER]' : 'つぎの年へ進む [ENTER]') + '</button></div>';

    var screen = $('settlement-screen');
    screen.classList.remove('hidden');
    var presentation = { year: yearNum };
    this._settlementPresentation = presentation;
    presentation.promise = new Promise(function (resolve) {
      var timer;
      function finish() {
        clearTimeout(timer);
        if (self._settlementPresentation === presentation) {
          if (self._ceremony && self._ceremony.kind === 'settlement') self._ceremony.close();
          self._settlementConfirm = null;
        }
        resolve(true);
      }
      function advance() {
        if (self._ceremony && self._ceremony.kind === 'settlement') self._ceremony.skip();
        else finish();
      }
      $('btn-settlement-next').onclick = advance;
      self._settlementConfirm = advance;
      settlementCeremony(self, settlementData, ranks, econName, screen, function (skipped) {
        if (!skipped) {
          var chart = content.querySelector('.settlement-chart');
          chart.querySelectorAll('polyline').forEach(function (line) { line.setAttribute('pathLength', '1'); });
          chart.classList.add('cine-chart-reveal');
        }
        if (autoCloseMs > 0) timer = setTimeout(finish, autoCloseMs);
      });
    });
    return presentation.promise;
  };

  UIManager.prototype._switchShowGameOverScreen = function (rankings, state, awards) {
    this.clearToasts();
    this.hideAllScreens();
    this.activeScreen = 'gameover';
    var bgEl = $('gameover-bg-art');
    if (bgEl) bgEl.innerHTML = getBannerSVG('settlement_bg', {});
    var winner = rankings && rankings[0] ? rankings[0] : { idx: 0, name: '1P', totalAssets: 0 };
    var winnerPlayer = state && state.players ? state.players[winner.idx] : null;
    var charId = (winnerPlayer && winnerPlayer.charId) || 'momotaro';
    var rowsHtml = '';
    for (var i = 0; i < (rankings ? rankings.length : 0); i++) {
      var r = rankings[i];
      var col = Momo.Config.PLAYER_COLORS[r.idx] || Momo.Config.PLAYER_COLORS[0];
      rowsHtml +=
        '<div class="rank-row">' +
          '<div class="rank-num ' + (i === 0 ? 'rank-1' : '') + '">' + (i + 1) + '位</div>' +
          '<span class="mini-dot" style="background:' + col.hex + ';width:16px;height:16px;"></span>' +
          '<div class="rank-info"><div class="rank-name">' + escapeHtml(r.name) + '社長</div>' +
          '<div class="rank-sub">物件 ' + (r.propertyCount || 0) + '件 ／ 現金 ' + escapeHtml(formatMoney(r.money || 0)) + '</div></div>' +
          '<div class="rank-assets">' + escapeHtml(formatMoney(r.totalAssets)) + '</div>' +
        '</div>';
    }
    var jikenHtml = '';
    var jList = Array.isArray(awards) && awards.length > 0
      ? awards
      : (state && Array.isArray(state.jikenboAwards) ? state.jikenboAwards
      : (Momo.App && Momo.App.engine && typeof Momo.App.engine.getJikenboAwards === 'function' ? Momo.App.engine.getJikenboAwards() : []));
    if (jList.length > 0) {
      jikenHtml = '<div class="jikenbo-section"><div class="jikenbo-title">桃鉄事件簿・特別表彰</div><div class="jikenbo-grid">';
      for (var j = 0; j < jList.length; j++) {
        jikenHtml += '<div class="jikenbo-card"><div class="jikenbo-card-title">' + escapeHtml(jList[j].title) + '</div>' +
          '<div class="jikenbo-card-winner">' + escapeHtml(jList[j].winner) + '社長</div>' +
          '<div class="jikenbo-card-val">' + escapeHtml(jList[j].value) + '</div></div>';
      }
      jikenHtml += '</div></div>';
    }
    var content = $('gameover-content');
    content.innerHTML =
      '<div class="cream-panel podium-card">' +
        '<div class="podium-lead"><div class="settlement-year-pill">' + getIconSVG('trophy', null, 18) + ' ' + (state ? state.totalYears : 3) + '年間の大激闘 終了！</div>' +
        '<h2 class="settlement-gold-title">優勝　' + escapeHtml(winner.name) + '社長！</h2>' +
        '<div class="podium-winner-hero">' + getCharSVG(charId, 84) + '総資産 ' + escapeHtml(formatMoney(winner.totalAssets)) + '</div></div>' +
        '<div class="podium-layout"><div class="podium-list">' + rowsHtml + '</div>' + jikenHtml + '</div>' +
      '</div><button type="button" id="btn-gameover-title" class="btn-start-cta">タイトルへもどる [ENTER]</button>';
    var screen = $('gameover-screen');
    screen.classList.remove('hidden');
    Momo.Finale.play(this, rankings && rankings.length ? rankings : [winner], state || {}, screen, function () {
      content.querySelectorAll('.jikenbo-card').forEach(function (card, i) { card.style.setProperty('--i', i); });
      content.querySelector('.podium-card').classList.add('cine-awards-reveal');
    });
    var selfGo = this;
    return new Promise(function (resolve) {
      var btn = $('btn-gameover-title');
      var done = false;
      function finishGo() {
        if (done) return;
        if (btn.disabled || (selfGo._ceremony && selfGo._ceremony.kind === 'finale')) return;
        done = true;
        selfGo._gameoverConfirm = null;
        selfGo._gameOverConfirm = null;
        resolve(true);
      }
      if (btn) btn.onclick = finishGo;
      selfGo._gameoverConfirm = finishGo;
      selfGo._gameOverConfirm = finishGo;
    });
  };

  UIManager.prototype.showBombyQuizModal = function (quiz, mirrorOpts) {
    return this._openModalPromise(function (box, finish) {
      var btns = '';
      for (var i = 0; i < (quiz.choices || []).length; i++) {
        btns += '<button type="button" class="modal-row-item" data-quiz-idx="' + i + '" style="width:100%;margin-bottom:8px;min-height:46px;font-weight:900;text-align:left;padding:10px 14px;">' +
          (i + 1) + '. ' + escapeHtml(quiz.choices[i]) + '</button>';
      }
      box.innerHTML =
        '<h2 class="modal-header-title" id="modal-box-title">貧乏神の三大クイズ！！</h2>' +
        '<div style="display:flex;gap:14px;align-items:center;margin:10px 0;">' +
          getCharSVG('bomby_normal', 76) +
          '<div style="font-size:16px;font-weight:900;color:#1e293b;">' + escapeHtml(quiz.q) + '<br><span style="color:#dc2626;font-size:13px;">ハズレ罰金：' + escapeHtml(formatMoney(quiz.penalty || 2500)) + '</span></div>' +
        '</div>' + btns;
      var qBtns = box.querySelectorAll('[data-quiz-idx]');
      for (var k = 0; k < qBtns.length; k++) {
        qBtns[k].onclick = function (e) { finish(parseInt(e.currentTarget.getAttribute('data-quiz-idx'), 10)); };
      }
    }, 0, mirrorOpts);
  };

  UIManager.prototype.showBombirasEscapeModal = function (prompt, mirrorOpts) {
    return this._openModalPromise(function (box, finish) {
      box.innerHTML =
        '<h2 class="modal-header-title" id="modal-box-title">ボンビラス星 脱出ロケット3択！</h2>' +
        '<div style="display:flex;gap:14px;align-items:center;margin:10px 0;">' +
          getCharSVG('bomby_king', 76) +
          '<div style="font-size:15px;font-weight:800;color:#7f1d1d;">3基のうち地球へ帰れるロケットは1基だけ！どれを選ぶ！？</div>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:12px 0;">' +
          '<button type="button" class="btn-start-cta" data-door="0" style="min-height:54px;">1号機</button>' +
          '<button type="button" class="btn-start-cta" data-door="1" style="min-height:54px;">2号機</button>' +
          '<button type="button" class="btn-start-cta" data-door="2" style="min-height:54px;">3号機</button>' +
        '</div>';
      var dBtns = box.querySelectorAll('[data-door]');
      for (var i = 0; i < dBtns.length; i++) {
        dBtns[i].onclick = function (e) { finish(parseInt(e.currentTarget.getAttribute('data-door'), 10)); };
      }
    }, 0, mirrorOpts);
  };

  UIManager.prototype.showCardBankModal = function (engine, playerIdx, mirrorOpts) {
    var self = this;
    var byId = (Momo && Momo.ContentData && Momo.ContentData.CARDS_BY_ID) || {};
    function cardLabel(cd) {
      var def = cd && byId[cd.id];
      var nm = (def && def.name) || (cd && cd.name) || (cd && cd.id) || 'カード';
      var rem = (def && typeof def.uses === 'number' && def.uses > 1 && cd && typeof cd.usesLeft === 'number')
        ? (' (残' + cd.usesLeft + '回)')
        : '';
      return nm + (cd && cd.turnsLeft ? ' (残' + cd.turnsLeft + '回)' : rem);
    }
    return this._openModalPromise(function (box, finish) {
      function render() {
        var st = engine.getState();
        var p = st.players[playerIdx];
        var bank = (st.cardBank && st.cardBank[playerIdx]) || [];
        var hHtml = '';
        for (var i = 0; i < p.cards.length; i++) {
          var cd = p.cards[i];
          hHtml += '<button type="button" class="modal-row-item" data-dep="' + escapeHtml(cd.uid) + '" style="width:100%;margin-bottom:5px;display:flex;justify-content:space-between;padding:8px 12px;min-height:44px;font-weight:800;"><span>' + escapeHtml(cardLabel(cd)) + '</span><span>→ 預ける</span></button>';
        }
        var bHtml = '';
        for (var k = 0; k < bank.length; k++) {
          var bc = bank[k];
          bHtml += '<button type="button" class="modal-row-item" data-wdr="' + k + '" style="width:100%;margin-bottom:5px;display:flex;justify-content:space-between;padding:8px 12px;min-height:44px;font-weight:800;"><span>' + escapeHtml(cardLabel(bc)) + '</span><span>← 引き出す</span></button>';
        }
        box.innerHTML =
          '<h2 class="modal-header-title" id="modal-box-title">カードバンク（最大16枚保管）</h2>' +
          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;max-height:52vh;overflow-y:auto;">' +
            '<div><div style="font-weight:900;margin-bottom:6px;">手持ち (' + p.cards.length + '枚)</div>' + (hHtml || '<div>なし</div>') + '</div>' +
            '<div><div style="font-weight:900;margin-bottom:6px;">金庫 (' + bank.length + '/16枚)</div>' + (bHtml || '<div>なし</div>') + '</div>' +
          '</div>' +
          '<div style="margin-top:12px;text-align:right;"><button type="button" id="btn-cb-done" class="teal-pill-btn">とじる [ESC]</button></div>';
        box.querySelectorAll('[data-dep],[data-wdr]').forEach(function (button) {
          button.onclick = async function () {
            var result = await self._stationTrade(box, function () {
              return button.hasAttribute('data-dep') ? engine.depositCardBank(playerIdx, button.dataset.dep) :
                engine.withdrawCardBank(playerIdx, Number(button.dataset.wdr));
            });
            if (!result) return;
            if (!result.ok) self.showToast(result.reason);
            render();
          };
        });
        $('btn-cb-done').onclick = function () { finish(true); };
        self._applySpectatorBanner(box, mirrorOpts);
      }
      render();
      self.watchCardView(engine, playerIdx, function () { render(); });
    }, true, mirrorOpts);
  };

  UIManager.prototype.showDubbingModal = function (engine, playerIdx, mirrorOpts) {
    var byId = (Momo && Momo.ContentData && Momo.ContentData.CARDS_BY_ID) || {};
    return this._openModalPromise(function (box, finish) {
      var p = engine.getState().players[playerIdx];
      var html = '';
      for (var i = 0; i < p.cards.length; i++) {
        var cd = p.cards[i];
        var def = cd && byId[cd.id];
        var nm = (def && def.name) || (cd && cd.name) || (cd && cd.id) || 'カード';
        html += '<button type="button" class="modal-row-item" data-dub="' + escapeHtml(cd.uid) + '" style="width:100%;margin-bottom:6px;padding:9px 14px;min-height:44px;display:flex;justify-content:space-between;font-weight:800;"><span>' + escapeHtml(nm) + '</span><span>複製する</span></button>';
      }
      box.innerHTML =
        '<h2 class="modal-header-title" id="modal-box-title">ダビング駅！複製するカードを選択</h2>' +
        '<div style="max-height:48vh;overflow-y:auto;">' + (html || '<div>複製できるカードがありません</div>') + '</div>' +
        '<div style="margin-top:10px;text-align:right;"><button type="button" id="btn-dub-cancel" class="teal-pill-btn">やめる</button></div>';
      var bs = box.querySelectorAll('[data-dub]');
      for (var k = 0; k < bs.length; k++) bs[k].onclick = function (e) { finish(e.currentTarget.getAttribute('data-dub')); };
      $('btn-dub-cancel').onclick = function () { finish(null); };
    }, null, mirrorOpts);
  };

  UIManager.prototype.showHeliportModal = function (engine, playerIdx, prompt, mirrorOpts) {
    return this._openModalPromise(function (box, finish) {
      var targs = (prompt && prompt.targets) || [];
      var html = '';
      for (var i = 0; i < targs.length; i++) {
        var t = targs[i];
        html += '<button type="button" class="modal-row-item" data-heli="' + escapeHtml(t.nodeId) + '" style="width:100%;margin-bottom:6px;padding:9px 14px;min-height:44px;display:flex;justify-content:space-between;font-weight:800;">' +
          '<span>' + escapeHtml(t.name) + '</span>' +
          '<span style="color:' + (t.distToGoal === 0 ? '#dc2626' : '#0369a1') + ';">' + (t.distToGoal === 0 ? '目的地直撃!!' : ('目的地まであと ' + t.distToGoal + 'マス')) + '</span>' +
        '</button>';
      }
      box.innerHTML =
        '<h2 class="modal-header-title" id="modal-box-title">ヘリポート空輸便！行き先を選択</h2>' +
        '<div style="max-height:50vh;overflow-y:auto;">' + html + '</div>' +
        '<div style="margin-top:10px;text-align:right;"><button type="button" id="btn-heli-cancel" class="teal-pill-btn">飛ばない</button></div>';
      var bs = box.querySelectorAll('[data-heli]');
      for (var k = 0; k < bs.length; k++) bs[k].onclick = function (e) { finish(e.currentTarget.getAttribute('data-heli')); };
      $('btn-heli-cancel').onclick = function () { finish(null); };
    }, null, mirrorOpts);
  };

  UIManager.prototype.showRailwayMinistryModal = function (engine, playerIdx, prompt, mirrorOpts) {
    return this._openModalPromise(function (box, finish) {
      var invested = !!(prompt && prompt.invested);
      box.innerHTML =
        '<h2 class="modal-header-title" id="modal-box-title">鉄道省駅（全鉄道収益強化拠点）</h2>' +
        '<p style="font-weight:800;color:#1e293b;margin:12px 0;">' + (invested ? '出資済み！特別補助金 1億円（10,000万円）を受け取れます！' : '5億円（50,000万円）を出資すると、今後すべての「鉄道」物件の収益率が永続 +5% アップします！') + '</p>' +
        '<div style="display:flex;gap:12px;justify-content:flex-end;">' +
          '<button type="button" id="btn-rm-cancel" class="teal-pill-btn">やめる</button>' +
          '<button type="button" id="btn-rm-ok" class="btn-start-cta">' + (invested ? '補助金を受け取る！' : '5億円で出資する！') + '</button>' +
        '</div>';
      $('btn-rm-ok').onclick = function () { finish(true); };
      $('btn-rm-cancel').onclick = function () { finish(false); };
    }, false, mirrorOpts);
  };

  UIManager.prototype.showHeroOfferModal = function (hero, playerName, mirrorOpts) {
    return this._openModalPromise(function (box, finish) {
      box.innerHTML =
        '<h2 class="modal-header-title" id="modal-box-title">歴史ヒーロー 仲間入り確認！</h2>' +
        '<div style="display:flex;gap:14px;align-items:center;margin:10px 0;">' +
          getCharSVG(hero.id || 'hero', 84, hero) +
          '<div><div style="font-size:18px;font-weight:900;color:#78350f;">' + escapeHtml(hero.name) + '（' + escapeHtml(hero.title || '') + '）</div>' +
          '<div style="font-size:13.5px;color:#334155;margin-top:4px;">' + escapeHtml(hero.desc || hero.trait || '') + '</div></div>' +
        '</div>' +
        '<div style="display:flex;gap:10px;justify-content:flex-end;margin-top:12px;">' +
          '<button type="button" id="btn-hero-reject" class="teal-pill-btn">今は遠慮する</button>' +
          '<button type="button" id="btn-hero-accept" class="btn-start-cta">' + escapeHtml(playerName) + 'の仲間にする！</button>' +
        '</div>';
      $('btn-hero-accept').onclick = function () { finish(true); };
      $('btn-hero-reject').onclick = function () { finish(false); };
    }, true, mirrorOpts);
  };

  UIManager.prototype.showHeroDismissModal = function (engine, playerIdx, mirrorOpts) {
    var self = this;
    return this._openModalPromise(function (box, finish) {
      var st = engine.getState();
      var p = st.players[playerIdx];
      var c = (Momo && Momo.ContentData) || {};
      var bySt = c.HEROES_BY_STATION || {};
      var heroes = (p && p.heroes) || [];
      var html = '';
      for (var i = 0; i < heroes.length; i++) {
        var hDef = bySt[heroes[i]] || { name: heroes[i], stationName: heroes[i] };
        html += '<button type="button" class="modal-row-item" data-dismiss-hero="' + escapeHtml(heroes[i]) + '" style="width:100%;margin-bottom:6px;padding:9px 14px;min-height:44px;display:flex;justify-content:space-between;">' +
          '<span>' + escapeHtml(hDef.name) + '（' + escapeHtml(hDef.stationName) + '）</span>' +
          '<span style="color:#dc2626;font-weight:900;">お役ごめん（解任）</span>' +
        '</button>';
      }
      box.innerHTML =
        '<h2 class="modal-header-title" id="modal-box-title">仲間中の歴史ヒーロー（お役ごめん）</h2>' +
        '<div style="max-height:48vh;overflow-y:auto;">' + (html || '<div style="padding:12px;">仲間にしている歴史ヒーローはいません。</div>') + '</div>' +
        '<div style="margin-top:10px;text-align:right;"><button type="button" id="btn-hd-close" class="teal-pill-btn">とじる</button></div>';
      var bs = box.querySelectorAll('[data-dismiss-hero]');
      for (var k = 0; k < bs.length; k++) {
        bs[k].onclick = function (e) {
          var sid = e.currentTarget.getAttribute('data-dismiss-hero');
          engine.dismissHero(playerIdx, sid);
          self.showToast('歴史ヒーローをお役ごめんにしました');
          finish(sid);
        };
      }
      $('btn-hd-close').onclick = function () { finish(null); };
    }, null, mirrorOpts);
  };

  /* ---------------------------------------------------------
     Wave 2 UI Extensions:
     - showGoalNewsRoulette / dismissGoalNewsRoulette
     - openCardSellModal
     - openHeroSelectModal
     --------------------------------------------------------- */
  UIManager.prototype.isGoalNewsOpen = function () {
    var el = $('goal-news-overlay');
    return !!(this._goalNewsState && el && !el.classList.contains('hidden'));
  };

  UIManager.prototype.dismissGoalNewsRoulette = function () {
    var st = this._goalNewsState;
    if (!st) {
      var el = $('goal-news-overlay');
      if (el) {
        el.classList.add('hidden');
        el.innerHTML = '';
      }
      return false;
    }
    this._goalNewsState = null;
    if (st.spinTimer) clearTimeout(st.spinTimer);
    if (st.autoTimer) clearTimeout(st.autoTimer);
    if (st.keyHandler) document.removeEventListener('keydown', st.keyHandler, true);
    var overlay = $('goal-news-overlay');
    if (overlay) {
      overlay.classList.add('hidden');
      overlay.classList.remove('is-decided');
      overlay.innerHTML = '';
    }
    if (typeof st.resolve === 'function') st.resolve(true);
    this._notifyOverlayHidden();
    return true;
  };

  UIManager.prototype.showGoalNewsRoulette = function (opts) {
    var self = this;
    var o = opts || {};
    if (this._goalNewsState) this.dismissGoalNewsRoulette();

    var overlay = $('goal-news-overlay');
    if (!overlay) return Promise.resolve(true);

    var mapById = (Momo.MapData && Momo.MapData.byId) || {};
    var rawCands = Array.isArray(o.candidates) && o.candidates.length > 0
      ? o.candidates.slice()
      : (Array.isArray(o.roulette16) && o.roulette16.length > 0
        ? o.roulette16.slice()
        : [{ id: o.winnerId || o.newGoalNodeId || 'tokyo', name: o.winnerName || o.newGoalName || '東京' }]);

    var cands = rawCands.map(function (c) {
      var node = mapById[c.id] || {};
      var firstProp = Array.isArray(node.properties) && node.properties[0] ? node.properties[0].name : '';
      return {
        id: c.id,
        name: c.name || node.name || c.id,
        region: c.region || node.region || '日本全国',
        desc: c.desc || (firstProp ? ('名物: ' + firstProp + ' など') : '次の目的地候補！'),
        x: typeof c.x === 'number' ? c.x : (typeof node.x === 'number' ? node.x : 0),
        z: typeof c.z === 'number' ? c.z : (typeof node.z === 'number' ? node.z : 0),
        isDoubleGoal: !!c.isDoubleGoal
      };
    });

    var winnerId = o.winnerId || o.newGoalNodeId || cands[0].id;
    var winIdx = 0;
    for (var wi = 0; wi < cands.length; wi++) {
      if (cands[wi].id === winnerId) { winIdx = wi; break; }
    }
    var bonusAmount = typeof o.bonus === 'number' ? o.bonus : (typeof o.newGoalBonus === 'number' ? o.newGoalBonus : 0);

    overlay.classList.remove('is-decided', 'hidden');
    overlay.innerHTML =
      '<div class="goal-news-card">' +
        '<header class="goal-news-header">' +
          '<span class="goal-news-badge">ニュース速報</span>' +
          '<h2 id="goal-news-title" class="goal-news-title">あたらしい目的地が決定！</h2>' +
        '</header>' +
        '<div class="goal-news-body">' +
          '<div class="goal-news-map-wrap">' +
            '<canvas id="goal-news-map-canvas" class="goal-news-map-canvas" width="520" height="380"></canvas>' +
            '<div id="goal-roulette-dot" class="goal-roulette-dot" aria-hidden="true"></div>' +
          '</div>' +
          '<div class="goal-news-info">' +
            '<div id="goal-news-region" class="goal-news-region">全国' + cands.length + '候補から抽選中…</div>' +
            '<div id="goal-news-station-name" class="goal-news-station-name">---</div>' +
            '<div id="goal-news-desc" class="goal-news-desc">全国' + cands.length + '候補から次の目的地を選んでいます…</div>' +
            '<div id="goal-news-bonus" class="goal-news-bonus hidden"></div>' +
            '<div class="goal-news-actions">' +
              '<button type="button" id="btn-goal-news-ok" class="btn-start-cta" disabled>抽選中…</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    var canvas = $('goal-news-map-canvas');
    var dotEl = $('goal-roulette-dot');
    var regionEl = $('goal-news-region');
    var nameEl = $('goal-news-station-name');
    var descEl = $('goal-news-desc');
    var bonusEl = $('goal-news-bonus');
    var okBtn = $('btn-goal-news-ok');

    // Compute bounds of earth nodes for Japan map projection
    var allNodes = (Momo.MapData && Array.isArray(Momo.MapData.nodes)) ? Momo.MapData.nodes : [];
    var minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (var n = 0; n < allNodes.length; n++) {
      var nd = allNodes[n];
      if (!nd || nd.zone === 'galaxy' || nd.zone === 'bombiras') continue;
      if (typeof nd.x === 'number' && typeof nd.z === 'number') {
        if (nd.x < minX) minX = nd.x;
        if (nd.x > maxX) maxX = nd.x;
        if (nd.z < minZ) minZ = nd.z;
        if (nd.z > maxZ) maxZ = nd.z;
      }
    }
    if (!isFinite(minX)) { minX = -60; maxX = 60; minZ = -60; maxZ = 60; }
    var padX = (maxX - minX) * 0.08 || 10;
    var padZ = (maxZ - minZ) * 0.08 || 10;
    minX -= padX; maxX += padX; minZ -= padZ; maxZ += padZ;

    function projectNode(x, z) {
      var u = (x - minX) / Math.max(1, maxX - minX);
      var v = (z - minZ) / Math.max(1, maxZ - minZ);
      return { px: u * 100, py: v * 100 };
    }

    if (canvas && canvas.getContext) {
      var ctx2d = canvas.getContext('2d');
      var W = canvas.width, H = canvas.height;
      ctx2d.fillStyle = '#0c2748';
      ctx2d.fillRect(0, 0, W, H);
      // Soft ocean grid
      ctx2d.strokeStyle = 'rgba(125, 211, 252, 0.14)';
      ctx2d.lineWidth = 1;
      for (var gx = 40; gx < W; gx += 40) { ctx2d.beginPath(); ctx2d.moveTo(gx, 0); ctx2d.lineTo(gx, H); ctx2d.stroke(); }
      for (var gy = 40; gy < H; gy += 40) { ctx2d.beginPath(); ctx2d.moveTo(0, gy); ctx2d.lineTo(W, gy); ctx2d.stroke(); }
      // Land nodes silhouette
      ctx2d.fillStyle = '#38a169';
      for (var ln = 0; ln < allNodes.length; ln++) {
        var lnd = allNodes[ln];
        if (!lnd || lnd.zone === 'galaxy' || lnd.zone === 'bombiras' || String(lnd.type || '').indexOf('sea_') === 0) continue;
        var pt = projectNode(lnd.x, lnd.z);
        ctx2d.beginPath();
        ctx2d.arc((pt.px / 100) * W, (pt.py / 100) * H, lnd.type === 'property' ? 4.8 : 3.2, 0, Math.PI * 2);
        ctx2d.fill();
      }
      // Candidate station markers
      ctx2d.fillStyle = '#fde047';
      for (var ci = 0; ci < cands.length; ci++) {
        var cpt = projectNode(cands[ci].x, cands[ci].z);
        ctx2d.beginPath();
        ctx2d.arc((cpt.px / 100) * W, (cpt.py / 100) * H, 4.2, 0, Math.PI * 2);
        ctx2d.fill();
      }
    }

    return new Promise(function (resolve) {
      var st = {
        resolve: resolve,
        spinTimer: null,
        autoTimer: null,
        decided: false,
        keyHandler: null
      };
      self._goalNewsState = st;

      function focusCandidate(idx) {
        var cand = cands[idx] || cands[0];
        if (!cand) return;
        var pt = projectNode(cand.x, cand.z);
        if (dotEl) {
          dotEl.style.left = pt.px.toFixed(2) + '%';
          dotEl.style.top = pt.py.toFixed(2) + '%';
        }
        if (regionEl) regionEl.textContent = cand.region + (cand.isDoubleGoal ? ' ★援助金2倍!' : '');
        if (nameEl) nameEl.textContent = cand.name;
        if (descEl) descEl.textContent = cand.desc;
      }

      var curIdx = 0;
      var step = 0;
      var spinSteps = cands.length > 20 ? Math.min(28, cands.length) : (cands.length * 2 + winIdx);
      var totalSteps = spinSteps;
      var spinOrder = [];
      if (cands.length > 20) {
        for (var so = 0; so < spinSteps - 1; so++) {
          spinOrder.push(Math.floor((so * cands.length) / Math.max(1, spinSteps - 1)) % cands.length);
        }
        spinOrder.push(winIdx);
      }
      var reduced = prefersReducedMotion();
      if (reduced) totalSteps = 0;

      function landWinner() {
        if (self._goalNewsState !== st || st.decided) return;
        st.decided = true;
        focusCandidate(winIdx);
        overlay.classList.add('is-decided');
        if (bonusEl && bonusAmount > 0) {
          bonusEl.textContent = '一番乗り援助金: ' + formatMoney(bonusAmount);
          bonusEl.classList.remove('hidden');
        }
        if (okBtn) {
          okBtn.disabled = false;
          okBtn.textContent = 'けってい / OK [Space / Enter]';
          okBtn.onclick = function () {
            if (typeof o.onConfirm === 'function') o.onConfirm();
            else self.dismissGoalNewsRoulette();
          };
          try { if (!inRoomChat()) okBtn.focus({ preventScroll: true }); } catch (e) {}
        }
        if (o.autoCloseMs && o.autoCloseMs > 0) {
          st.autoTimer = setTimeout(function () {
            self.dismissGoalNewsRoulette();
          }, o.autoCloseMs);
        }
      }

      st.keyHandler = function (e) {
        if (inRoomChat(e.target)) return;
        if (self._goalNewsState !== st) return;
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
          e.preventDefault();
          e.stopPropagation();
          if (!st.decided) {
            if (typeof o.onSkipVote === 'function') o.onSkipVote();
            return;
          }
          if (typeof o.onConfirm === 'function') o.onConfirm();
          else self.dismissGoalNewsRoulette();
        }
      };
      document.addEventListener('keydown', st.keyHandler, true);

      overlay.onclick = function (e) {
        if (self._goalNewsState !== st) return;
        if (e && e.target && e.target.closest && e.target.closest('button')) return;
        if (!st.decided) {
          if (typeof o.onSkipVote === 'function') o.onSkipVote();
          return;
        }
        if (typeof o.onConfirm === 'function') o.onConfirm();
        else self.dismissGoalNewsRoulette();
      };

      function tick() {
        if (self._goalNewsState !== st) return;
        if (step < totalSteps) {
          curIdx = spinOrder.length ? spinOrder[step] : ((curIdx + 1) % cands.length);
          focusCandidate(curIdx);
          step++;
          var rem = totalSteps - step;
          var delay = rem > 10 ? 48 : (rem > 5 ? 90 : (rem > 2 ? 155 : 240));
          st.spinTimer = setTimeout(tick, delay);
        } else {
          landWinner();
        }
      }

      focusCandidate(0);
      if (totalSteps === 0) landWinner();
      else st.spinTimer = setTimeout(tick, 60);
    });
  };

  UIManager.prototype.openCardSellModal = function (player, engine, mirrorOpts) {
    var self = this;
    this.setTurnColor(player.idx);
    var soldAny = false;
    var isSpectatorSell = !!(mirrorOpts && mirrorOpts.spectatorMode);
    return this._openModalPromise(function (box, finish) {
      function render() {
        var st = engine.getState();
        var curP = (st && st.players && st.players[player.idx]) || player;
        var cards = Array.isArray(curP.cards) ? curP.cards : [];
        var rows = '';
        for (var i = 0; i < cards.length; i++) {
          var c = cards[i];
          var def = (Momo.ContentData && Momo.ContentData.CARDS_BY_ID && Momo.ContentData.CARDS_BY_ID[c.id]) || { name: c.name || c.id, price: 400, category: 'other' };
          var isDevil = def.category === 'devil' || def.sellPrice === 0 || def.unsellable === true || c.id === 'devil' || c.id === 'king_devil' || c.id === 'little_devil';
          var sellPrice = (typeof def.sellPrice === 'number' && def.sellPrice > 0)
            ? def.sellPrice
            : Math.max(100, Math.round((def.price || 200) * 0.5));
          rows +=
            '<button type="button" class="modal-row-item' + (isDevil ? ' is-unaffordable' : '') + '" data-sell-uid="' + escapeHtml(c.uid || c.id) + '"' + (isDevil ? ' disabled' : '') + '>' +
              '<div class="row-main"><div class="row-title">' + escapeHtml(def.name) + '</div><div class="row-sub">' + (isDevil ? 'このカードは売却できません' : escapeHtml(def.desc || '')) + '</div></div>' +
              '<div class="row-meta"><span class="price-label">' + (isDevil ? '売却不可' : ('+' + formatMoney(sellPrice))) + '</span></div>' +
            '</button>';
        }
        box.innerHTML =
          '<div class="modal-header">' +
            '<span class="modal-header-title">カード売場 — カードを売る</span>' +
            '<span class="modal-header-money">' + escapeHtml(curP.name) + '社長 ／ ' + escapeHtml(formatMoney(curP.money)) + '</span>' +
          '</div>' +
          '<div class="card-shop-mode-tabs" role="tablist" aria-label="カード売場メニュー">' +
            '<button type="button" id="btn-sell-tab-buy" class="card-shop-tab" role="tab" aria-selected="false"' + (isSpectatorSell ? ' disabled' : '') + '>🛒 カードを買う</button>' +
            '<button type="button" id="btn-sell-tab-sell" class="card-shop-tab is-active" role="tab" aria-selected="true">💰 カードを売る（所持 ' + cards.length + '枚）</button>' +
          '</div>' +
          '<div class="modal-body">' +
            '<div class="modal-list">' + (rows || '<div style="padding:12px;">売却できるカードがありません。</div>') + '</div>' +
          '</div>' +
          '<div class="modal-footer">' +
            '<span>売却したいカードを選んでください</span>' +
            '<button type="button" id="btn-card-sell-done" class="teal-pill-btn">買う画面へ戻る [ESC]</button>' +
          '</div>';
        var btns = box.querySelectorAll('[data-sell-uid]');
        for (var b = 0; b < btns.length; b++) {
          btns[b].onclick = async function (e) {
            var uid = e.currentTarget.getAttribute('data-sell-uid');
            if (typeof engine.sellCardAtStation === 'function') {
              var sRes = await self._stationTrade(box, function () { return engine.sellCardAtStation(player.idx, uid); });
              if (sRes && sRes.ok) {
                soldAny = true;
                self.showToast((sRes.cardName || 'カード') + ' を ' + formatMoney(sRes.sellPrice || sRes.amount || 0) + ' で売却しました！');
                self.updateHUD(engine.getState(), (Momo.App && Momo.App.engine) || engine);
                render();
              } else if (sRes && sRes.reason) {
                self.showToast(sRes.reason);
              }
            } else {
              finish({ soldUid: uid });
            }
          };
        }
        var buyTabBtn = $('btn-sell-tab-buy');
        if (buyTabBtn && !buyTabBtn.disabled) {
          buyTabBtn.onclick = function () { finish({ done: true, soldAny: soldAny }); };
        }
        $('btn-card-sell-done').onclick = function () { finish({ done: true, soldAny: soldAny }); };
        self._applySpectatorBanner(box, mirrorOpts);
      }
      render();
      self.watchCardView(engine, player.idx, function () { render(); });
    }, { done: true, soldAny: false }, mirrorOpts);
  };

  UIManager.prototype.openHeroSelectModal = function (engine, playerIdx, mirrorOpts) {
    var self = this;
    this.setTurnColor(playerIdx);
    return this._openModalPromise(function (box, finish) {
      var st = engine.getState();
      var p = st && st.players ? st.players[playerIdx] : null;
      var c = (Momo && Momo.ContentData) || {};
      var bySt = c.HEROES_BY_STATION || {};
      var byId = c.HEROES_BY_ID || {};
      var heroes = (p && Array.isArray(p.heroes)) ? p.heroes : [];
      var activeId = (p && p.activeHeroId) || (heroes[0] || null);
      var rows = '';
      for (var i = 0; i < heroes.length; i++) {
        var hKey = heroes[i];
        var hDef = bySt[hKey] || byId[hKey] || { id: hKey, name: hKey, stationName: '' };
        var isAct = hKey === activeId || hDef.id === activeId;
        rows +=
          '<button type="button" class="modal-row-item' + (isAct ? ' is-selected-row' : '') + '" data-select-hero="' + escapeHtml(hKey) + '">' +
            '<div class="row-main"><div class="row-title">' + escapeHtml(hDef.name) + (hDef.stationName ? ('（' + escapeHtml(hDef.stationName) + '）') : '') + '</div><div class="row-sub">' + escapeHtml(hDef.desc || 'マップ上で同行する歴史ヒーロー') + '</div></div>' +
            '<div class="row-meta"><span class="price-label">' + (isAct ? '同行中' : '選ぶ') + '</span></div>' +
          '</button>';
      }
      box.innerHTML =
        '<div class="modal-header">' +
          '<span class="modal-header-title">歴史ヒーロー切替（同行する1人を選択）</span>' +
          '<span class="modal-header-money">' + heroes.length + '人 仲間中</span>' +
        '</div>' +
        '<div class="modal-body">' +
          '<div class="modal-list">' + (rows || '<div style="padding:12px;">仲間にしている歴史ヒーローはいません。</div>') + '</div>' +
        '</div>' +
        '<div class="modal-footer">' +
          '<span>貧乏神が憑いている間は貧乏神が優先表示されます</span>' +
          '<button type="button" id="btn-hero-sel-close" class="teal-pill-btn">とじる [ESC]</button>' +
        '</div>';
      var btns = box.querySelectorAll('[data-select-hero]');
      for (var b = 0; b < btns.length; b++) {
        btns[b].onclick = function (e) {
          var hid = e.currentTarget.getAttribute('data-select-hero');
          if (typeof engine.setActiveHero === 'function') {
            engine.setActiveHero(playerIdx, hid);
          } else if (p) {
            p.activeHeroId = hid;
          }
          self.showToast('同行する歴史ヒーローを切り替えました！');
          finish(hid);
        };
      }
      $('btn-hero-sel-close').onclick = function () { finish(null); };
      self._applySpectatorBanner(box, mirrorOpts);
    }, null, mirrorOpts);
  };

  Momo.UI = new UIManager();
})(window);
