(function (global) {
  'use strict';

  var Momo = (global.Momo = global.Momo || {});

  function getConfig() {
    return Momo.Config || {};
  }

  function getUtil() {
    return Momo.Util || {};
  }

  function getMap() {
    return Momo.MapData || { nodes: [], edges: [], byId: {}, adj: {} };
  }

  function getContent() {
    return Momo.ContentData || {};
  }

  function deepClone(obj) {
    var u = getUtil();
    if (typeof u.deepClone === 'function') return u.deepClone(obj);
    try {
      return JSON.parse(JSON.stringify(obj));
    } catch (e) {
      return obj;
    }
  }

  function uid(prefix) {
    var u = getUtil();
    if (typeof u.uid === 'function') return u.uid(prefix);
    return (prefix || 'id') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  }

  function pickRandom(arr) {
    if (!Array.isArray(arr) || arr.length === 0) return undefined;
    var u = getUtil();
    if (typeof u.pickRandom === 'function') return u.pickRandom(arr);
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function clamp(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }

  function roundToHundred(val) {
    return Math.round(val / 100) * 100;
  }

  function getMapLookup() {
    var map = getMap();
    var nodes = Array.isArray(map.nodes) ? map.nodes : [];
    var byId = map.byId;
    if (!byId || typeof byId !== 'object') {
      byId = {};
      for (var i = 0; i < nodes.length; i++) {
        if (nodes[i] && nodes[i].id) byId[nodes[i].id] = nodes[i];
      }
    }
    var adj = map.adj;
    var revAdj = map.revAdj;
    if (!adj || typeof adj !== 'object') {
      adj = {};
      revAdj = {};
      for (var n = 0; n < nodes.length; n++) {
        if (nodes[n] && nodes[n].id) {
          adj[nodes[n].id] = [];
          revAdj[nodes[n].id] = [];
        }
      }
      var edges = Array.isArray(map.edges) ? map.edges : [];
      for (var e = 0; e < edges.length; e++) {
        var edge = edges[e];
        if (edge && edge.a && edge.b) {
          if (!adj[edge.a]) adj[edge.a] = [];
          if (!adj[edge.b]) adj[edge.b] = [];
          if (!revAdj[edge.a]) revAdj[edge.a] = [];
          if (!revAdj[edge.b]) revAdj[edge.b] = [];
          if (adj[edge.a].indexOf(edge.b) === -1) adj[edge.a].push(edge.b);
          if (revAdj[edge.b].indexOf(edge.a) === -1) revAdj[edge.b].push(edge.a);
          if (!edge.oneWay) {
            if (adj[edge.b].indexOf(edge.a) === -1) adj[edge.b].push(edge.a);
            if (revAdj[edge.a].indexOf(edge.b) === -1) revAdj[edge.a].push(edge.b);
          }
        }
      }
    }
    return { map: map, nodes: nodes, byId: byId, adj: adj, revAdj: revAdj || adj };
  }

  var _propIndexCache = null;
  var _propIndexNodeCount = -1;

  function getPropIndex() {
    var lookup = getMapLookup();
    if (_propIndexCache && _propIndexNodeCount === lookup.nodes.length) {
      return _propIndexCache;
    }
    var idx = {};
    for (var i = 0; i < lookup.nodes.length; i++) {
      var node = lookup.nodes[i];
      if (!node || !Array.isArray(node.properties)) continue;
      for (var j = 0; j < node.properties.length; j++) {
        var prop = node.properties[j];
        if (prop && prop.id) {
          idx[prop.id] = {
            nodeId: node.id,
            node: node,
            prop: prop
          };
        }
      }
    }
    _propIndexCache = idx;
    _propIndexNodeCount = lookup.nodes.length;
    return idx;
  }

  function createCardInstance(cardId, forcedUidOpt) {
    var content = getContent();
    var cardsById = content.CARDS_BY_ID || {};
    var def = cardsById[cardId];
    if (!def) return null;
    var customUid = (typeof forcedUidOpt === 'string' && forcedUidOpt.trim()) ? forcedUidOpt.trim() : '';
    return ensureCardTimer({
      uid: customUid || uid('card'),
      id: def.id,
      usesLeft: typeof def.uses === 'number' ? def.uses : 1
    });
  }

  function ensureCardTimer(card) {
    var def = getCardDef(card);
    if (def && def.durationTurns) {
      if (!Number.isInteger(card.turnsLeft) || card.turnsLeft < 1) card.turnsLeft = def.durationTurns;
      card.turnsLeft = Math.min(card.turnsLeft, def.durationTurns);
    }
    return card;
  }

  function getCardDef(cardOrId) {
    var id = typeof cardOrId === 'string' ? cardOrId : (cardOrId && cardOrId.id);
    if (!id) return null;
    var content = getContent();
    return (content.CARDS_BY_ID && content.CARDS_BY_ID[id]) || null;
  }

  function Engine(initialConfig) {
    this.state = null;
    this._rouletteSpecSeq = 0;
    this._appliedRoulettes = {};
    this._activeSaveSlotIdx = 0;
    if (initialConfig && typeof initialConfig === 'object') {
      this.initNewGame(initialConfig);
    }
  }

  function normalizeSaveSlotIdx(slotIdx, fallback) {
    var parsed = parseInt(slotIdx, 10);
    var count = Engine.LOCAL_SAVE_SLOT_COUNT || 5;
    if (isNaN(parsed) || parsed < 0 || parsed >= count) {
      return typeof fallback === 'number' ? fallback : -1;
    }
    return parsed;
  }

  function isValidPlayerIndex(state, idx) {
    return !!(
      state &&
      Array.isArray(state.players) &&
      typeof idx === 'number' &&
      isFinite(idx) &&
      Math.floor(idx) === idx &&
      idx >= 0 &&
      idx < state.players.length &&
      state.players[idx]
    );
  }

  function monthNumber(s) {
    return (s.currentYear - 1) * 12 + (s.currentMonth + 8) % 12;
  }

  function weightedItem(items, weight) {
    var weights = items.map(weight);
    var total = weights.reduce(function (sum, n) { return sum + n; }, 0);
    if (!total) return null;
    var pick = Math.random() * total;
    for (var i = 0; i < items.length; i++) {
      pick -= weights[i];
      if (pick < 0) return items[i];
    }
    return items[items.length - 1];
  }

  // Deadlines are part of the ordinary state snapshot. Loading or reconnecting never advances a cooldown.
  function eventLimiter(s) {
    if (!s.eventLimiter || typeof s.eventLimiter !== 'object') s.eventLimiter = {};
    var el = s.eventLimiter;
    if (typeof el.bombyTransformMonth !== 'number') el.bombyTransformMonth = 0;
    if (typeof el.rareBeatMonth !== 'number') el.rareBeatMonth = 0;
    if (typeof el.ginjiTurn !== 'number') el.ginjiTurn = 0;
    if (!el.ginjiPlayer || typeof el.ginjiPlayer !== 'object') el.ginjiPlayer = {};
    if (typeof el.oidonMonth !== 'number') el.oidonMonth = 0;
    if (!el.heroMonth || typeof el.heroMonth !== 'object') el.heroMonth = {};
    if (typeof el.kaijuMonth !== 'number') el.kaijuMonth = 0;
    if (!el.kaijuById || typeof el.kaijuById !== 'object') el.kaijuById = {};
    if (typeof el.newsMonth !== 'number') el.newsMonth = 0;
    if (!Array.isArray(el.recentNews)) el.recentNews = [];
    if (typeof el.raceYear !== 'number') el.raceYear = 0;
    if (typeof el.seasonMonth !== 'number') el.seasonMonth = 0;
    if (typeof el.aidMonth !== 'number') el.aidMonth = 0;
    if (typeof el.luckyYear !== 'number') el.luckyYear = s.ginjiLuckyYear ? s.currentYear : 0;
    if (!el.zekkochoMonth || typeof el.zekkochoMonth !== 'object') el.zekkochoMonth = {};
    if (typeof el.hermitTurn !== 'number') el.hermitTurn = -1;
    return el;
  }

  function welcomeOidon(s, idx) {
    s.oidon.holderIdx = idx;
    s.oidon.turnsLeft = 3 + Math.floor(Math.random() * 2);
    s.oidon.visits = 0;
    s.oidon.followupPending = false;
    s.oidon.used = {};
    s.oidon.activated = true;
  }

  var STATE_KEYS = [
    'mode', 'startMoney', 'totalYears', 'currentYear', 'currentMonth', 'turnNumber',
    'currentPlayerIdx', 'phase', 'goalNodeId', 'previousGoalNodeId', 'goalBonus',
    'players', 'propertyOwners', 'monopolies', 'bomby', 'unchis',
    'pendingSteps', 'stepHistory', 'pendingEventQueue', 'settlementData'
  ];
  for (var sk = 0; sk < STATE_KEYS.length; sk++) {
    (function (key) {
      Object.defineProperty(Engine.prototype, key, {
        get: function () {
          return this.state ? this.state[key] : undefined;
        },
        set: function (val) {
          if (this.state) this.state[key] = val;
        },
        enumerable: false,
        configurable: true
      });
    })(STATE_KEYS[sk]);
  }

  Engine.prototype._getModeDef = function () {
    var cfg = getConfig();
    var modes = cfg.GAME_MODES || {};
    var m = (this.state && this.state.mode) || 'battle3';
    return modes[m] || modes.battle3 || {
      id: m,
      years: 3,
      startMoney: 10000,
      startCards: ['kyuko_shuyu', 'buttobi'],
      incomeMult: 2.0
    };
  };

  Engine.prototype._getMaxCards = function () {
    var cfg = getConfig();
    return typeof cfg.MAX_CARDS === 'number' ? cfg.MAX_CARDS : 8;
  };

  Engine.prototype._getMaxPropLevel = function () {
    var cfg = getConfig();
    return typeof cfg.PROPERTY_MAX_LEVEL === 'number' ? cfg.PROPERTY_MAX_LEVEL : 3;
  };

  Engine.prototype._syncPlayerFlags = function (p) {
    if (!p || !this.state) return;
    var cards = Array.isArray(p.cards) ? p.cards : [];
    var month = this.state.currentMonth || 4;
    var disc = null;
    var hasToraCard = false;

    for (var i = 0; i < cards.length; i++) {
      var c = cards[i];
      if (!c) continue;
      if (c.id === 'cinderella' && month === 12) {
        disc = 'cinderella';
      } else if (c.id === 'platinum') {
        var platDef = getCardDef(c);
        if ((!platDef || platDef.passive !== false) && disc !== 'cinderella') {
          disc = 'platinum';
        }
      } else if (c.id === 'gold' && disc !== 'cinderella' && disc !== 'platinum') {
        disc = 'gold';
      } else if (c.id === 'silver' && !disc) {
        disc = 'silver';
      }
      if (c.id === 'tora') {
        hasToraCard = true;
      }
    }

    if (!disc && typeof p.propertyDiscount === 'number' && p.propertyDiscount >= 0 && p.propertyDiscount < 1) {
      disc = p.propertyDiscountCard || 'property_discount';
    }
    if (!disc && (p.superDiscount || (p.buffs && p.buffs.superDiscount))) {
      disc = 'super_discount';
    }

    p.discountType = disc;
    p.toraActive = !!((p.buffs && p.buffs.tora) || hasToraCard);
  };

  Engine.prototype._syncAllPlayerFlags = function () {
    if (!this.state || !Array.isArray(this.state.players)) return;
    for (var i = 0; i < this.state.players.length; i++) {
      this._syncPlayerFlags(this.state.players[i]);
    }
  };

  Engine.prototype.initNewGame = function (options) {
    var opts = options || {};
    var cfg = getConfig();
    var modes = cfg.GAME_MODES || {};
    var mode = opts.mode === 'classic' ? 'classic' : 'battle3';
    var modeDef = modes[mode] || {
      id: mode,
      years: mode === 'battle3' ? 3 : 10,
      minYears: mode === 'battle3' ? 3 : 1,
      maxYears: mode === 'battle3' ? 3 : 100,
      startMoney: mode === 'battle3' ? 10000 : 1000,
      startCards: ['kyuko_shuyu', 'buttobi'],
      incomeMult: mode === 'battle3' ? 2.0 : 1.0
    };

    var minY = typeof modeDef.minYears === 'number' ? modeDef.minYears : (mode === 'battle3' ? 3 : 1);
    var maxY = typeof modeDef.maxYears === 'number' ? modeDef.maxYears : (mode === 'battle3' ? 3 : 100);
    var rawYears = Number(opts.totalYears || opts.years || modeDef.years || 3);
    var totalYears = clamp(Math.round(isFinite(rawYears) ? rawYears : modeDef.years), minY, maxY);

    var lookup = getMapLookup();
    var startNodeId = lookup.byId.tokyo ? 'tokyo' : (lookup.nodes[0] ? lookup.nodes[0].id : 'tokyo');

    var colors = cfg.PLAYER_COLORS || [
      { hex: '#1d7ff2', name: '青' },
      { hex: '#ef3b3b', name: '赤' },
      { hex: '#f2b705', name: '黄' },
      { hex: '#1eb955', name: '緑' },
      { hex: '#9333ea', name: '紫' },
      { hex: '#f97316', name: 'オレンジ' },
      { hex: '#06b6d4', name: 'シアン' },
      { hex: '#ec4899', name: 'ピンク' }
    ];
    var defaultNames = cfg.DEFAULT_PLAYER_NAMES || ['ももたろう', 'あかおに', 'きじまる', 'いぬやま', 'さるかわ', 'きんたろう', 'うらしまた', 'かぐや'];
    var fallbackCpus = ['mameoni', 'akaoni', 'gaki', 'enma', 'kintaro', 'urashima', 'kaguya', 'sakuma'];
    var cpuMap = cfg.CPU_TYPES_BY_ID || {};
    var maxPlayers = (typeof cfg.MAX_PLAYERS === 'number' && cfg.MAX_PLAYERS >= 2) ? cfg.MAX_PLAYERS : 8;
    var inputPlayers = Array.isArray(opts.players) ? opts.players : [];
    var rawCount = inputPlayers.length >= 2
      ? inputPlayers.length
      : (typeof opts.playerCount === 'number' ? opts.playerCount : 4);
    var playerCount = clamp(Math.round(isFinite(rawCount) ? rawCount : 4), 2, maxPlayers);
    var startMoney = (typeof opts.startMoney === 'number' && isFinite(opts.startMoney) && opts.startMoney > 0)
      ? Math.round(opts.startMoney)
      : (typeof modeDef.startMoney === 'number' ? modeDef.startMoney : 1000);

    var normalizedEntries = [];
    for (var ni = 0; ni < playerCount; ni++) {
      var rawIp = inputPlayers[ni] || {};
      normalizedEntries.push({
        raw: rawIp,
        origIdx: typeof rawIp.origIdx === 'number' ? rawIp.origIdx : ni
      });
    }
    var shouldShuffleOrder = !!(opts.shuffleOrder || opts.onlineFairOrder);
    if (shouldShuffleOrder && normalizedEntries.length > 1) {
      for (var sf = normalizedEntries.length - 1; sf > 0; sf--) {
        var sr = Math.floor(Math.random() * (sf + 1));
        var tmpEntry = normalizedEntries[sf];
        normalizedEntries[sf] = normalizedEntries[sr];
        normalizedEntries[sr] = tmpEntry;
      }
    }

    // Deal from one immutable list. Only a fresh game deals cards, never import/rejoin.
    var startCardIds = (Array.isArray(modeDef.startCards) ? modeDef.startCards : []).slice();
    var players = [];
    for (var i = 0; i < playerCount; i++) {
      var entry = normalizedEntries[i];
      var ip = entry.raw || {};
      var origIdx = entry.origIdx;
      var isHuman = ip.isHuman !== undefined ? !!ip.isHuman : (ip.isCPU !== undefined ? !ip.isCPU : (origIdx === 0));
      var cpuType = (ip.cpuType && cpuMap[ip.cpuType]) ? ip.cpuType : fallbackCpus[origIdx % fallbackCpus.length];
      var colorObj = colors[i % colors.length];
      var nameStr = (ip.name && String(ip.name).trim())
        ? String(ip.name).trim().slice(0, 12)
        : (isHuman ? defaultNames[origIdx % defaultNames.length] : ((cpuMap[cpuType] && cpuMap[cpuType].name) || defaultNames[origIdx % defaultNames.length]));

      var startCards = [];
      for (var sc = 0; sc < startCardIds.length; sc++) {
        var cardInst = createCardInstance(startCardIds[sc]);
        if (cardInst) {
          cardInst.source = '初期配布';
          startCards.push(cardInst);
        }
      }

      var pObj = {
        idx: i,
        origIdx: origIdx,
        name: nameStr,
        isHuman: isHuman,
        cpuType: cpuType,
        color: ip.color || colorObj.hex,
        colorName: ip.colorName || colorObj.name,
        charId: ip.charId || (isHuman ? 'momotaro' : cpuType),
        nodeId: startNodeId,
        prevNodeId: null,
        zone: 'earth',
        money: startMoney,
        cards: startCards,
        properties: [],
        zekkochoTurns: 0,
        _zekkochoElapsed: 0,
        _zekkochoCooldown: 0,
        sleepTurns: 0,
        gyuhoTurns: 0,
        shuyuBanTurns: 0,
        heroes: [], // array of stationId strings matching HEROES_BY_STATION
        activeHeroId: null,
        kyotoJoinedTurn: 0,
        totalIncomeLastYear: 0,
        assetHistory: [],
        monthlyAssets: [],
        discountType: null,
        propertyDiscount: null,
        propertyDiscountCard: null,
        propertyDiscountName: null,
        toraActive: false,
        buffs: {
          tora: false,
          extraTurn: false,
          chikaBoost: 0,
          goalCount: 0,
          zekkochoTurns: 0,
          chouZekkochoTurns: 0
        }
      };
      if (ip.peerId !== undefined && ip.peerId !== null) pObj.peerId = ip.peerId;
      if (ip.slotKey !== undefined && ip.slotKey !== null) pObj.slotKey = ip.slotKey;
      players.push(pObj);
    }

    var validSpeeds = { normal: true, fast: true, very_fast: true };
    var initMoveSpeed = (typeof opts.moveSpeed === 'string' && validSpeeds[opts.moveSpeed]) ? opts.moveSpeed : 'normal';
    var initSlotIdx = normalizeSaveSlotIdx(opts.saveSlotIdx, this.getActiveSaveSlot());
    this._activeSaveSlotIdx = initSlotIdx;
    this._appliedRoulettes = {};

    this.state = {
      mode: mode,
      startMoney: startMoney,
      isOnline: !!opts.isOnline,
      _activeSaveSlotIdx: initSlotIdx,
      moveSpeed: initMoveSpeed,
      turnOrderShuffled: shouldShuffleOrder,
      totalYears: totalYears,
      currentYear: 1,
      currentMonth: 4,
      turnNumber: 1,
      currentPlayerIdx: 0,
      phase: 'idle',
      goalNodeId: null,
      previousGoalNodeId: startNodeId,
      goalBonus: 40000,
      goalBonusVersion: 2,
      players: players,
      propertyOwners: {},
      monopolies: {},
      bomby: {
        holderIdx: -1,
        form: 'normal',
        turnsHeld: 0,
        transformHistoryMonths: []
      },
      unchis: {},
      oidon: {
        holderIdx: -1,
        turnsLeft: 0,
        visits: 0,
        used: {},
        kagoshimaClaimed: false
      },
      turnStepSeed: 0,
      pendingSteps: 0,
      stepHistory: [],
      pendingEventQueue: [],
      yearlyHistory: [],
      _recordedMarchYear: 0,
      settlementData: null,
      lastDiceValues: []
    };

    var firstGoal = this._pickNewGoal(startNodeId);
    this.state.goalNodeId = firstGoal.nodeId;
    this.state.goalBonus = firstGoal.bonus;
    this._syncAllPlayerFlags();

    return this.getState();
  };

  Engine.prototype.startNewGame = function (options) {
    return this.initNewGame(options);
  };

  Engine.prototype.getState = function () {
    return this.state;
  };

  Engine.prototype.getMoveSpeed = function () {
    var s = this.state && this.state.moveSpeed;
    return (s === 'fast' || s === 'very_fast') ? s : 'normal';
  };

  Engine.prototype.setMoveSpeed = function (speed) {
    var normalized = (speed === 'fast' || speed === 'very_fast') ? speed : 'normal';
    if (this.state) this.state.moveSpeed = normalized;
    return normalized;
  };

  Engine.prototype.getCurrentPlayer = function () {
    if (!this.state || !Array.isArray(this.state.players)) return null;
    return this.state.players[this.state.currentPlayerIdx] || null;
  };

  Engine.prototype._recomputeMonopoliesAndOwnership = function () {
    if (!this.state) return;
    var lookup = getMapLookup();
    var owners = this.state.propertyOwners || {};
    var propIdx = getPropIndex();

    for (var i = 0; i < this.state.players.length; i++) {
      this.state.players[i].properties = [];
    }

    var ownerKeys = Object.keys(owners);
    for (var ok = 0; ok < ownerKeys.length; ok++) {
      var pId = ownerKeys[ok];
      var info = owners[pId];
      if (!info || typeof info.ownerIdx !== 'number' || !propIdx[pId]) {
        delete owners[pId];
        continue;
      }
      var player = this.state.players[info.ownerIdx];
      if (player) {
        player.properties.push(pId);
      }
    }

    var monopolies = {};
    for (var n = 0; n < lookup.nodes.length; n++) {
      var node = lookup.nodes[n];
      if (!node || node.type !== 'property' || !Array.isArray(node.properties) || node.properties.length === 0) {
        continue;
      }
      var firstOwner = owners[node.properties[0].id] ? owners[node.properties[0].id].ownerIdx : -1;
      if (firstOwner < 0) continue;
      var allSame = true;
      for (var p = 1; p < node.properties.length; p++) {
        var o = owners[node.properties[p].id];
        if (!o || o.ownerIdx !== firstOwner) {
          allSame = false;
          break;
        }
      }
      if (allSame) {
        monopolies[node.id] = firstOwner;
      }
    }
    this.state.monopolies = monopolies;
    this._syncHeroesWithMonopolies();
  };

  Engine.prototype._syncHeroesWithMonopolies = function () {
    if (!this.state) return [];
    var content = getContent();
    var heroesByStation = content.HEROES_BY_STATION || {};
    var monopolies = this.state.monopolies || {};
    var newlyRecruited = [];

    for (var i = 0; i < this.state.players.length; i++) {
      var p = this.state.players[i];
      var kept = [];
      for (var h = 0; h < p.heroes.length; h++) {
        var stId = typeof p.heroes[h] === 'string' ? p.heroes[h] : (p.heroes[h] && p.heroes[h].stationId);
        if (stId && monopolies[stId] === i && kept.indexOf(stId) === -1) {
          kept.push(stId);
        }
      }
      p.heroes = kept;
      if (kept.indexOf('kyoto') === -1) {
        p.kyotoJoinedTurn = 0;
      }
    }

    var stIds = Object.keys(monopolies);
    for (var s = 0; s < stIds.length; s++) {
      var stIdKey = stIds[s];
      var ownerIdx = monopolies[stIdKey];
      var heroDef = heroesByStation[stIdKey];
      if (!heroDef || typeof ownerIdx !== 'number') continue;
      var owner = this.state.players[ownerIdx];
      if (!owner) continue;
      if (Array.isArray(owner.rejectedHeroes) && owner.rejectedHeroes.indexOf(stIdKey) !== -1) continue;
      if (owner.heroes.indexOf(stIdKey) === -1) {
        owner.heroes.push(stIdKey);
        if (stIdKey === 'kyoto' && (typeof owner.kyotoJoinedTurn !== 'number' || owner.kyotoJoinedTurn <= 0)) {
          owner.kyotoJoinedTurn = this.state.turnNumber || 1;
        }
        newlyRecruited.push({ ownerIdx: ownerIdx, stationId: stIdKey, hero: heroDef });
      }
    }
    return newlyRecruited;
  };

  Engine.prototype._playerHasHeroAt = function (playerIdx, stationId) {
    if (!this.state || !this.state.players[playerIdx]) return false;
    var heroes = this.state.players[playerIdx].heroes || [];
    for (var i = 0; i < heroes.length; i++) {
      var h = heroes[i];
      var id = typeof h === 'string' ? h : (h && h.stationId);
      if (id === stationId) return true;
    }
    return false;
  };

  Engine.prototype.getStationMonopolyOwner = function (nodeId) {
    if (!this.state) return null;
    if (this.state.monopolies && typeof this.state.monopolies[nodeId] === 'number') {
      return this.state.monopolies[nodeId];
    }
    return null;
  };

  Engine.prototype.getEffectiveBuyPrice = function (playerIdx, basePrice) {
    return effectiveBuyPrice(this.state && this.state.players[playerIdx], basePrice, this.state && this.state.currentMonth);
  };

  function effectiveBuyPrice(p, basePrice, month) {
    var price = Math.max(0, Math.round(Number(basePrice) || 0));
    if (!p) {
      return { price: price, discountCardUid: null, discountCardId: null, discountName: null, discountField: null };
    }
    var best = { price: price, discountCardUid: null, discountCardId: null, discountName: null, discountField: null };

    if (typeof p.propertyDiscount === 'number' && p.propertyDiscount >= 0 && p.propertyDiscount < 1) {
      var propDiscPrice = Math.max(0, Math.round(price * p.propertyDiscount));
      if (propDiscPrice < best.price) {
        best = {
          price: propDiscPrice,
          discountCardUid: null,
          discountCardId: p.propertyDiscountCard || 'property_discount',
          discountName: p.propertyDiscountName || (p.propertyDiscountCard === 'gold_card' ? 'ゴールド割引カード' : (p.propertyDiscountCard === 'silver_card' ? 'シルバー割引カード' : (p.propertyDiscount <= 0.1 ? 'プラチナカード' : (p.propertyDiscount <= 0.5 ? 'ゴールド割引カード' : 'シルバー割引カード')))),
          discountField: 'propertyDiscount'
        };
      }
    }

    if (p.superDiscount || (p.buffs && p.buffs.superDiscount)) {
      var sdMult = typeof p.superDiscount === 'number' ? p.superDiscount : 0.1;
      var sdPrice = Math.max(0, Math.round(price * sdMult));
      if (sdPrice < best.price) {
        best = {
          price: sdPrice,
          discountCardUid: null,
          discountCardId: 'super_discount',
          discountName: '超割引',
          discountField: 'superDiscount'
        };
      }
    }

    var cards = Array.isArray(p.cards) ? p.cards : [];
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i];
      if (!c) continue;
      if (c.id === 'cinderella' && month === 12) {
        return { price: 0, discountCardUid: c.uid, discountCardId: 'cinderella', discountName: 'シンデレラカード', discountField: null };
      }
      var cPrice = price;
      var cName = null;
      if (c.id === 'platinum') {
        var platDef = getCardDef(c);
        if (!platDef || platDef.passive !== false) {
          cPrice = 0;
          cName = 'プラチナカード';
        }
      } else if (c.id === 'gold') {
        cPrice = Math.round(price * 0.1);
        cName = 'ゴールドカード';
      } else if (c.id === 'silver') {
        cPrice = Math.round(price * 0.5);
        cName = 'シルバーカード';
      } else if (c.id === 'super_discount') {
        cPrice = Math.round(price * 0.1);
        cName = '超割引カード';
      }
      if (cName && cPrice < best.price) {
        best = { price: cPrice, discountCardUid: c.uid, discountCardId: c.id, discountName: cName, discountField: null };
      }
    }
    return best;
  }

  function consumeDiscount(p, disc) {
    if (disc.discountCardUid) {
      var i = p.cards.findIndex(function (card) { return card.uid === disc.discountCardUid; });
      if (i >= 0) p.cards.splice(i, 1);
    } else if (disc.discountField === 'propertyDiscount') {
      p.propertyDiscount = p.propertyDiscountCard = p.propertyDiscountName = null;
    } else if (disc.discountField === 'superDiscount') {
      p.superDiscount = null;
      if (p.buffs) p.buffs.superDiscount = false;
    }
  }

  Engine.prototype.getPropertySellPrice = function (propId) {
    if (!this.state) return 0;
    var ownerInfo = this.state.propertyOwners[propId];
    var propEntry = getPropIndex()[propId];
    if (!ownerInfo || !propEntry || !propEntry.prop) return 0;
    return Math.max(100, Math.round(propEntry.prop.price * (ownerInfo.level || 1) * 0.5));
  };

  Engine.prototype.getPlayerOwnedProperties = function (playerIdx) {
    if (!this.state) return [];
    var owners = this.state.propertyOwners || {};
    var propIdx = getPropIndex();
    var out = [];
    var keys = Object.keys(owners);
    for (var i = 0; i < keys.length; i++) {
      var propId = keys[i];
      var own = owners[propId];
      if (!own || own.ownerIdx !== playerIdx) continue;
      var entry = propIdx[propId];
      if (!entry || !entry.prop) continue;
      out.push({
        id: propId,
        name: entry.prop.name,
        category: entry.prop.category,
        price: entry.prop.price,
        rate: entry.prop.rate,
        level: own.level || 1,
        stationId: entry.nodeId,
        stationName: entry.node ? entry.node.name : entry.nodeId,
        sellPrice: this.getPropertySellPrice(propId)
      });
    }
    return out;
  };

  Engine.prototype.getStationInfo = function (nodeId) {
    var lookup = getMapLookup();
    var node = lookup.byId[nodeId] || null;
    if (!node) return null;
    var content = getContent();
    var heroesByStation = content.HEROES_BY_STATION || {};
    var kaijuByStation = content.KAIJU_BY_STATION || {};
    var owners = (this.state && this.state.propertyOwners) || {};
    var monoOwnerIdx = this.getStationMonopolyOwner(nodeId);
    var modeDef = this._getModeDef();
    var incomeMult = typeof modeDef.incomeMult === 'number' ? modeDef.incomeMult : 1.0;
    var curIdx = this.state ? this.state.currentPlayerIdx : 0;
    var maxLevel = this._getMaxPropLevel();

    var props = [];
    var rawProps = Array.isArray(node.properties) ? node.properties : [];
    for (var i = 0; i < rawProps.length; i++) {
      var pr = rawProps[i];
      var safePrice = (typeof pr.price === 'number' && isFinite(pr.price) && pr.price > 0) ? pr.price : 1000;
      var own = owners[pr.id] || null;
      var ownerIdx = (own && typeof own.ownerIdx === 'number') ? own.ownerIdx : -1;
      var ownerPlayer = (ownerIdx >= 0 && this.state && this.state.players[ownerIdx]) ? this.state.players[ownerIdx] : null;
      var level = own ? (own.level || 1) : 0;
      var isMono = monoOwnerIdx !== null && ownerIdx === monoOwnerIdx;
      var disc = this.getEffectiveBuyPrice(curIdx, safePrice);
      var annual = Math.round(safePrice * (pr.rate || 0.1) * (level || 1) * incomeMult);
      if (isMono) annual = annual < 0 ? Math.round(annual * .5) : annual * 2;
      props.push({
        id: pr.id,
        name: pr.name,
        category: pr.category,
        price: safePrice,
        rate: pr.rate || 0.1,
        ownerIdx: ownerIdx,
        ownerName: ownerPlayer ? ownerPlayer.name : '',
        level: level,
        maxLevel: maxLevel,
        buyCost: disc.price,
        rawBuyCost: safePrice,
        discountCardId: disc.discountCardId,
        discountName: disc.discountName,
        upgradeCost: safePrice,
        annualIncome: annual,
        canBuy: ownerIdx < 0,
        canUpgrade: ownerIdx === curIdx && level < maxLevel
      });
    }

    var monoPlayer = (monoOwnerIdx !== null && this.state && this.state.players[monoOwnerIdx])
      ? this.state.players[monoOwnerIdx]
      : null;

    return {
      node: node,
      nodeId: node.id,
      name: node.name,
      type: node.type,
      properties: props,
      monopolyOwnerIdx: monoOwnerIdx,
      monopolyOwner: monoPlayer ? { idx: monoOwnerIdx, name: monoPlayer.name } : null,
      hasUnchi: !!(this.state && this.state.unchis && this.state.unchis[node.id] > 0),
      isGoal: !!(this.state && this.state.goalNodeId === node.id),
      hero: heroesByStation[node.id] || null,
      kaiju: kaijuByStation[node.id] || null
    };
  };

  Engine.prototype.getPlayerAssets = function (playerIdx) {
    if (!this.state || !this.state.players[playerIdx]) {
      return {
        idx: playerIdx,
        money: 0,
        cash: 0,
        propertyCount: 0,
        propertyValue: 0,
        annualIncome: 0,
        totalAssets: 0,
        monopolyCount: 0
      };
    }
    var p = this.state.players[playerIdx];
    var propIdx = getPropIndex();
    var owners = this.state.propertyOwners || {};
    var monopolies = this.state.monopolies || {};
    var modeDef = this._getModeDef();
    var incomeMult = typeof modeDef.incomeMult === 'number' ? modeDef.incomeMult : 1.0;

    var propertyValue = 0;
    var annualIncome = 0;
    var propertyCount = 0;

    var ownerKeys = Object.keys(owners);
    for (var i = 0; i < ownerKeys.length; i++) {
      var propId = ownerKeys[i];
      var own = owners[propId];
      if (!own || own.ownerIdx !== playerIdx) continue;
      var entry = propIdx[propId];
      if (!entry || !entry.prop) continue;
      var lvl = own.level || 1;
      propertyCount++;
      propertyValue += Math.round(entry.prop.price * lvl);
      var isMono = monopolies[entry.nodeId] === playerIdx;
      annualIncome += Math.round(entry.prop.price * entry.prop.rate * lvl * incomeMult * (isMono ? 2 : 1));
    }

    if (this._playerHasHeroAt(playerIdx, 'sapporo')) {
      annualIncome = Math.round(annualIncome * 1.2);
    }
    if (this._playerHasHeroAt(playerIdx, 'hiroshima')) {
      annualIncome = Math.round(annualIncome * 1.1);
    }
    if (p.buffs && p.buffs.chikaBoost > 0) {
      annualIncome = Math.round(annualIncome * (1 + Math.min(0.5, p.buffs.chikaBoost * 0.1)));
    }

    var monopolyCount = 0;
    var mKeys = Object.keys(monopolies);
    for (var m = 0; m < mKeys.length; m++) {
      if (monopolies[mKeys[m]] === playerIdx) monopolyCount++;
    }

    return {
      idx: playerIdx,
      money: p.money,
      cash: p.money,
      propertyCount: propertyCount,
      propertyValue: propertyValue,
      annualIncome: annualIncome,
      totalAssets: p.money + propertyValue,
      monopolyCount: monopolyCount
    };
  };

  Engine.prototype.getPlayerRankings = function () {
    if (!this.state) return [];
    var rows = [];
    for (var i = 0; i < this.state.players.length; i++) {
      var p = this.state.players[i];
      var a = this.getPlayerAssets(i);
      rows.push({
        idx: i,
        name: p.name,
        color: p.color,
        colorName: p.colorName,
        isHuman: p.isHuman,
        cpuType: p.cpuType,
        charId: p.charId,
        money: a.money,
        cash: a.money,
        propertyCount: a.propertyCount,
        propertyValue: a.propertyValue,
        annualIncome: a.annualIncome,
        totalAssets: a.totalAssets,
        monopolyCount: a.monopolyCount,
        hasBomby: !!(this.state.bomby && this.state.bomby.holderIdx === i),
        player: p
      });
    }
    rows.sort(function (a, b) {
      if (b.totalAssets !== a.totalAssets) return b.totalAssets - a.totalAssets;
      if (b.money !== a.money) return b.money - a.money;
      return a.idx - b.idx;
    });
    for (var r = 0; r < rows.length; r++) {
      rows[r].rank = r + 1;
    }
    return rows;
  };

  // ==================== Graph & Movement ====================

  Engine.prototype.getDistances = function (targetNodeId) {
    var lookup = getMapLookup();
    var dist = {};
    if (!targetNodeId || !lookup.byId[targetNodeId]) return dist;

    var revAdj = lookup.revAdj || lookup.adj;
    var unchis = (this.state && this.state.unchis) || {};
    var queue = [targetNodeId];
    var head = 0;
    dist[targetNodeId] = 0;

    while (head < queue.length) {
      var cur = queue[head++];
      var curDist = dist[cur];
      var neighbors = revAdj[cur] || [];
      for (var i = 0; i < neighbors.length; i++) {
        var nxt = neighbors[i];
        if (dist[nxt] !== undefined) continue;
        if (unchis[nxt] > 0) continue;
        dist[nxt] = curDist + 1;
        queue.push(nxt);
      }
    }

    var fallbackQueue = [];
    for (var k = 0; k < lookup.nodes.length; k++) {
      var nId = lookup.nodes[k].id;
      if (dist[nId] !== undefined) {
        fallbackQueue.push(nId);
      }
    }
    if (dist[targetNodeId] === undefined) {
      dist[targetNodeId] = 0;
      fallbackQueue.push(targetNodeId);
    }
    var fHead = 0;
    while (fHead < fallbackQueue.length) {
      var fCur = fallbackQueue[fHead++];
      var fDist = dist[fCur];
      var fNeighbors = revAdj[fCur] || [];
      for (var j = 0; j < fNeighbors.length; j++) {
        var fNxt = fNeighbors[j];
        if (dist[fNxt] !== undefined) continue;
        dist[fNxt] = fDist + 1;
        fallbackQueue.push(fNxt);
      }
    }

    return dist;
  };

  Engine.prototype.getShortestDistance = function (fromNodeId, toNodeId) {
    if (!fromNodeId || !toNodeId) return Infinity;
    if (fromNodeId === toNodeId) return 0;
    var dists = this.getDistances(toNodeId);
    return typeof dists[fromNodeId] === 'number' ? dists[fromNodeId] : Infinity;
  };

  function filterValidAdjacentIds(lookup, originId, list) {
    if (!Array.isArray(list) || !lookup || !lookup.byId) return [];
    var out = [];
    var seen = {};
    for (var i = 0; i < list.length; i++) {
      var id = list[i];
      if (!id || id === originId || seen[id] || !lookup.byId[id]) continue;
      seen[id] = true;
      out.push(id);
    }
    return out;
  }

  Engine.prototype._computeValidNeighbors = function (nodeId, prevNodeId) {
    var lookup = getMapLookup();
    if (!nodeId || !lookup.byId[nodeId]) return [];
    var unchis = (this.state && this.state.unchis) || {};
    var rawAdj = filterValidAdjacentIds(lookup, nodeId, (lookup.adj && lookup.adj[nodeId]) || []);
    if (!rawAdj.length && lookup.revAdj && lookup.revAdj[nodeId]) {
      rawAdj = filterValidAdjacentIds(lookup, nodeId, lookup.revAdj[nodeId]);
    }
    var open = rawAdj.filter(function (id) { return !(unchis[id] > 0); });
    var forward = open.filter(function (id) { return id !== prevNodeId; });
    return forward.length ? forward : open;
  };

  Engine.prototype._getRollStartNeighbors = function (player) {
    var open = this._computeValidNeighbors(player.nodeId, null);
    var reverse = player._reverseMustFirstStepId ||
      (player.reverseDriveTurns > 0 ? (player._reverseTargetNodeId || player.prevNodeId) : null);
    return open.indexOf(reverse) >= 0 ? [reverse] : open;
  };

  Engine.prototype.getTurnMovementLimit = function (playerIdx) {
    return this.getReachableDestinations(6, playerIdx, true).maxSteps;
  };

  function isSpecialUnchiExcludedNode(node) {
    if (!node) return true;
    return !!(
      node.isAirRoute ||
      node.isSpace ||
      node.isBombiras ||
      node.isGalaxy ||
      node.region === 'galaxy' ||
      node.region === 'bombiras' ||
      node.region === 'space'
    );
  }

  function findOpenEarthArticulationPoints(lookup, unchis) {
    var openAdj = {};
    var openIds = [];
    for (var i = 0; i < lookup.nodes.length; i++) {
      var n = lookup.nodes[i];
      if (!n || isSpecialUnchiExcludedNode(n) || (unchis[n.id] > 0)) continue;
      openAdj[n.id] = [];
      openIds.push(n.id);
    }
    var seenPair = {};
    for (var j = 0; j < openIds.length; j++) {
      var u = openIds[j];
      var nbrs = (lookup.adj[u] || []).concat(lookup.revAdj[u] || []);
      for (var k = 0; k < nbrs.length; k++) {
        var v = nbrs[k];
        if (!openAdj[v] || v === u) continue;
        var key = u < v ? (u + '|' + v) : (v + '|' + u);
        if (seenPair[key]) continue;
        seenPair[key] = true;
        openAdj[u].push(v);
        openAdj[v].push(u);
      }
    }

    var disc = {};
    var low = {};
    var parent = {};
    var ap = {};
    var time = 0;

    function dfs(rootId) {
      var stack = [{ u: rootId, idx: 0, childCount: 0 }];
      time += 1;
      disc[rootId] = low[rootId] = time;
      while (stack.length > 0) {
        var frame = stack[stack.length - 1];
        var cur = frame.u;
        var list = openAdj[cur];
        if (frame.idx < list.length) {
          var nxt = list[frame.idx++];
          if (!disc[nxt]) {
            parent[nxt] = cur;
            frame.childCount += 1;
            time += 1;
            disc[nxt] = low[nxt] = time;
            stack.push({ u: nxt, idx: 0, childCount: 0 });
          } else if (nxt !== parent[cur]) {
            if (disc[nxt] < low[cur]) low[cur] = disc[nxt];
          }
        } else {
          stack.pop();
          var p = parent[cur];
          if (p) {
            if (low[cur] < low[p]) low[p] = low[cur];
            if (parent[p] && low[cur] >= disc[p]) ap[p] = true;
          } else if (frame.childCount > 1) {
            ap[cur] = true;
          }
        }
      }
    }

    for (var o = 0; o < openIds.length; o++) {
      var oid = openIds[o];
      if (!disc[oid] && openAdj[oid].length > 0) {
        dfs(oid);
      }
    }
    return { openAdj: openAdj, ap: ap };
  }

  Engine.prototype.getUnchiTargets = function () {
    if (!this.state) return [];
    var lookup = getMapLookup();
    var unchis = this.state.unchis || {};
    var reachable = new Set(this.state.players.map(function (p) { return p.nodeId; }));
    var frontier = Array.from(reachable);
    for (var step = 0; step < 6 && frontier.length; step++) {
      var next = [];
      frontier.forEach(function (id) {
        (lookup.adj[id] || []).forEach(function (neighbor) {
          if (unchis[neighbor] > 0 || reachable.has(neighbor)) return;
          reachable.add(neighbor);
          next.push(neighbor);
        });
      });
      frontier = next;
    }

    // Measure the six-tile buffer along the tracks.
    frontier = Array.from(reachable);
    for (var offset = 0; offset < 6 && frontier.length; offset++) {
      var buffer = [];
      frontier.forEach(function (id) {
        (lookup.adj[id] || []).concat(lookup.revAdj[id] || []).forEach(function (neighbor) {
          if (reachable.has(neighbor)) return;
          reachable.add(neighbor);
          buffer.push(neighbor);
        });
      });
      frontier = buffer;
    }

    // 行き止まり（次数1以下）および分断関節点にはうんちを置けないようにする
    var graphInfo = findOpenEarthArticulationPoints(lookup, unchis);
    return lookup.nodes.filter(function (node) {
      if (!node || reachable.has(node.id) || (unchis[node.id] > 0) || isSpecialUnchiExcludedNode(node)) {
        return false;
      }
      var openNeighbors = graphInfo.openAdj[node.id] || [];
      if (openNeighbors.length <= 1) return false;
      if (graphInfo.ap[node.id]) return false;
      return true;
    });
  };

  Engine.prototype.getUnchiTargetLabel = function (node) {
    if (node && node.name && !(global.Momo && global.Momo.Util && global.Momo.Util.isInternalNodeId(node.name))) {
      return node.name;
    }
    var lookup = getMapLookup();
    var adjacent = (lookup.adj[node.id] || []).concat(lookup.revAdj[node.id] || []);
    var named = adjacent.map(function (id) { return lookup.byId[id]; })
      .find(function (neighbor) { return neighbor && neighbor.name && !(global.Momo && global.Momo.Util && global.Momo.Util.isInternalNodeId(neighbor.name)); });
    var baseLabel = (global.Momo && global.Momo.Util && typeof global.Momo.Util.formatNodeName === 'function')
      ? global.Momo.Util.formatNodeName(node, node.id)
      : '線路マス';
    return named ? (named.name + 'の隣（' + baseLabel + '）') : baseLabel;
  };

  var UNCHI_PLACEMENT_ERROR = '各社長がサイコロで動ける範囲から6マス以内には、うんちを置けません。';

  Engine.prototype._dropBombyUnchi = function (turns) {
    if (!this.state) return '投下できるマスがなかった！';
    var lookup = getMapLookup();
    var unchis = this.state.unchis || (this.state.unchis = {});
    var holderIdx = (this.state.bomby && typeof this.state.bomby.holderIdx === 'number') ? this.state.bomby.holderIdx : -1;
    var holder = (holderIdx >= 0 && this.state.players) ? this.state.players[holderIdx] : null;
    var node = holder ? lookup.byId[holder.nodeId] : null;
    if (!node || (unchis[node.id] > 0) || isSpecialUnchiExcludedNode(node)) {
      return 'ここは一本道や行き止まりになるため、うんちを落とせなかった！';
    }
    var adjHere = lookup.adj[node.id] || [];
    var revHere = lookup.revAdj[node.id] || [];
    for (var i = 0; i < adjHere.length; i++) {
      if (revHere.indexOf(adjHere[i]) === -1) {
        return 'ここは一本道や行き止まりになるため、うんちを落とせなかった！';
      }
    }
    for (var j = 0; j < revHere.length; j++) {
      if (adjHere.indexOf(revHere[j]) === -1) {
        return 'ここは一本道や行き止まりになるため、うんちを落とせなかった！';
      }
    }
    var graphInfo = findOpenEarthArticulationPoints(lookup, unchis);
    var openNeighbors = graphInfo.openAdj[node.id] || [];
    if (openNeighbors.length < 2 || graphInfo.ap[node.id]) {
      return 'ここは一本道や行き止まりになるため、うんちを落とせなかった！';
    }
    this.state.unchis[node.id] = turns;
    return '「' + this.getUnchiTargetLabel(node) + '」に巨大うんちを落とした！';
  };

  Engine.prototype.getStepNeighbors = function (playerIdx) {
    if (!this.state) return [];
    var idx = typeof playerIdx === 'number' ? playerIdx : this.state.currentPlayerIdx;
    var p = this.state.players[idx];
    if (!p || !p.nodeId) return [];
    var lookup = getMapLookup();
    if (!lookup.byId[p.nodeId]) return [];
    var adjHere = filterValidAdjacentIds(lookup, p.nodeId, lookup.adj[p.nodeId] || []);
    if (!adjHere.length && lookup.revAdj && lookup.revAdj[p.nodeId]) {
      adjHere = filterValidAdjacentIds(lookup, p.nodeId, lookup.revAdj[p.nodeId]);
    }
    if (
      idx === this.state.currentPlayerIdx &&
      p._reverseMustFirstStepId &&
      (!Array.isArray(this.state.stepHistory) || this.state.stepHistory.length === 0) &&
      adjHere.indexOf(p._reverseMustFirstStepId) !== -1
    ) {
      var unchisMap = this.state.unchis || {};
      if (!(unchisMap[p._reverseMustFirstStepId] > 0)) {
        return [p._reverseMustFirstStepId];
      }
    }
    var canBacktrack = (
      idx === this.state.currentPlayerIdx &&
      this.canUndoStep() &&
      Array.isArray(this.state.stepHistory) &&
      this.state.stepHistory.length > 0
    );
    var backId = canBacktrack
      ? this.state.stepHistory[this.state.stepHistory.length - 1].fromNodeId
      : null;
    var list = this._computeValidNeighbors(p.nodeId, canBacktrack ? backId : p.prevNodeId);
    if (
      canBacktrack &&
      backId &&
      lookup.byId[backId] &&
      adjHere.indexOf(backId) !== -1 &&
      !(this.state.unchis[backId] > 0) &&
      list.indexOf(backId) === -1
    ) {
      list.push(backId);
    }
    return filterValidAdjacentIds(lookup, p.nodeId, list);
  };

  Engine.prototype.getShortestPathToGoal = function (fromNodeId, targetNodeIdOpt) {
    if (!this.state) return [];
    var lookup = getMapLookup();
    var curPlayer = this.getCurrentPlayer();
    var startId = fromNodeId || (curPlayer && curPlayer.nodeId);
    var goalId = targetNodeIdOpt || this.state.goalNodeId;
    if (!startId || !goalId || !lookup.byId[startId] || !lookup.byId[goalId]) return [];
    if (startId === goalId) return [startId];

    var allowedFirst = null;
    if (curPlayer && startId === curPlayer.nodeId) {
      allowedFirst = this.getStepNeighbors(curPlayer.idx);
    }

    var unchis = this.state.unchis || {};

    function runBfs() {
      var parent = {};
      var visited = {};
      visited[startId] = true;
      parent[startId] = null;
      var queue = [startId];
      var head = 0;

      while (head < queue.length) {
        var cur = queue[head++];
        if (cur === goalId) {
          var path = [];
          var trace = goalId;
          while (trace !== null && trace !== undefined) {
            path.push(trace);
            trace = parent[trace];
          }
          path.reverse();
          return path;
        }
        var neighbors = (cur === startId && allowedFirst)
          ? allowedFirst
          : (lookup.adj[cur] || []);
        for (var i = 0; i < neighbors.length; i++) {
          var nxt = neighbors[i];
          if (visited[nxt]) continue;
          if (unchis[nxt] > 0) continue;
          visited[nxt] = true;
          parent[nxt] = cur;
          queue.push(nxt);
        }
      }
      return null;
    }

    return runBfs() || [];
  };

  Engine.prototype.getStepChoices = function (playerIdx) {
    if (!this.state) return { choices: [], backtrackNodeId: null, shortestNodeId: null };
    var idx = typeof playerIdx === 'number' ? playerIdx : this.state.currentPlayerIdx;
    var p = this.state.players[idx];
    var neighbors = this.getStepNeighbors(idx);
    if (!p || neighbors.length === 0) {
      return { choices: [], backtrackNodeId: null, shortestNodeId: null };
    }

    var backtrackNodeId = null;
    if (
      idx === this.state.currentPlayerIdx &&
      Array.isArray(this.state.stepHistory) &&
      this.state.stepHistory.length > 0
    ) {
      var lastStepChoice = this.state.stepHistory[this.state.stepHistory.length - 1];
      var lastFrom = lastStepChoice && lastStepChoice.fromNodeId;
      if (lastFrom && neighbors.indexOf(lastFrom) !== -1) {
        backtrackNodeId = lastFrom;
      }
    }

    var shortestNodeId = null;
    var sp = this.getShortestPathToGoal(p.nodeId, this.state.goalNodeId);
    if (sp.length >= 2 && neighbors.indexOf(sp[1]) !== -1) {
      shortestNodeId = sp[1];
    } else {
      var dists = this.getDistances(this.state.goalNodeId);
      var bestDist = Infinity;
      for (var i = 0; i < neighbors.length; i++) {
        var nid = neighbors[i];
        var d = typeof dists[nid] === 'number' ? dists[nid] : Infinity;
        if (d < bestDist || (d === bestDist && shortestNodeId === backtrackNodeId && nid !== backtrackNodeId)) {
          bestDist = d;
          shortestNodeId = nid;
        }
      }
    }

    var choices = [];
    for (var c = 0; c < neighbors.length; c++) {
      var id = neighbors[c];
      choices.push({
        nodeId: id,
        isBacktrack: id === backtrackNodeId,
        isShortest: id === shortestNodeId
      });
    }

    return {
      choices: choices,
      backtrackNodeId: backtrackNodeId,
      shortestNodeId: shortestNodeId
    };
  };

  Engine.prototype.getShortestRouteStep = function (playerIdx, targetNodeIdOpt) {
    if (!this.state) return null;
    var idx = typeof playerIdx === 'number' ? playerIdx : this.state.currentPlayerIdx;
    if (!targetNodeIdOpt || targetNodeIdOpt === this.state.goalNodeId) {
      var sc = this.getStepChoices(idx);
      if (sc.shortestNodeId) return sc.shortestNodeId;
    }
    var neighbors = this.getStepNeighbors(idx);
    if (neighbors.length === 0) return null;
    var targetId = targetNodeIdOpt || this.state.goalNodeId;
    var dists = this.getDistances(targetId);
    var best = neighbors[0];
    var bestDist = typeof dists[best] === 'number' ? dists[best] : Infinity;
    for (var i = 1; i < neighbors.length; i++) {
      var d = typeof dists[neighbors[i]] === 'number' ? dists[neighbors[i]] : Infinity;
      if (d < bestDist) {
        bestDist = d;
        best = neighbors[i];
      }
    }
    return best;
  };

  Engine.prototype._computeForwardOnlyNeighbors = function (nodeId, prevNodeId) {
    var lookup = getMapLookup();
    var allAdj = lookup.adj[nodeId] || [];
    var unchis = (this.state && this.state.unchis) || {};
    var out = [];
    for (var i = 0; i < allAdj.length; i++) {
      var nid = allAdj[i];
      if (nid === prevNodeId) continue;
      if (unchis[nid] > 0) continue;
      out.push(nid);
    }
    return out;
  };

  Engine.prototype.getReachableDestinations = function (steps, playerIdx, fromRollStart) {
    if (!this.state) return { reachableNodeIds: [], pathsByNodeId: {}, maxSteps: 0 };
    var idx = typeof playerIdx === 'number' ? playerIdx : this.state.currentPlayerIdx;
    var p = this.state.players[idx];
    if (!p || !p.nodeId) return { reachableNodeIds: [], pathsByNodeId: {}, maxSteps: 0 };

    var totalSteps = Math.max(0, Math.round(Number(steps) || 0));
    if (totalSteps === 0) {
      var zeroPaths = {};
      zeroPaths[p.nodeId] = [];
      return { reachableNodeIds: [p.nodeId], pathsByNodeId: zeroPaths, maxSteps: 0 };
    }

    var canUseDeadEndAtStart = !(
      idx === this.state.currentPlayerIdx &&
      Array.isArray(this.state.stepHistory) &&
      this.state.stepHistory.length > 0
    );

    var frontier = {};
    var initKey = p.nodeId + '|' + (p.prevNodeId || '');
    frontier[initKey] = {
      nodeId: p.nodeId,
      prevNodeId: p.prevNodeId,
      path: []
    };

    var maxSteps = 0;
    for (var s = 0; s < totalSteps; s++) {
      var nextFrontier = {};
      var keys = Object.keys(frontier);
      for (var k = 0; k < keys.length; k++) {
        var st = frontier[keys[k]];
        var validNexts = (s === 0 && fromRollStart)
          ? this._getRollStartNeighbors(p)
          : (s === 0 && canUseDeadEndAtStart)
          ? this.getStepNeighbors(idx)
          : this._computeForwardOnlyNeighbors(st.nodeId, st.prevNodeId);
        for (var v = 0; v < validNexts.length; v++) {
          var nxt = validNexts[v];
          var nKey = nxt + '|' + st.nodeId;
          if (!nextFrontier[nKey]) {
            nextFrontier[nKey] = {
              nodeId: nxt,
              prevNodeId: st.nodeId,
              path: st.path.concat([nxt])
            };
          }
        }
      }
      frontier = nextFrontier;
      if (!Object.keys(frontier).length) break;
      maxSteps = s + 1;
    }

    var pathsByNodeId = {};
    var reachableNodeIds = [];
    var fKeys = Object.keys(frontier);
    for (var fk = 0; fk < fKeys.length; fk++) {
      var item = frontier[fKeys[fk]];
      if (!pathsByNodeId[item.nodeId]) {
        pathsByNodeId[item.nodeId] = item.path;
        reachableNodeIds.push(item.nodeId);
      }
    }

    return {
      reachableNodeIds: reachableNodeIds,
      pathsByNodeId: pathsByNodeId,
      maxSteps: maxSteps
    };
  };

  Engine.prototype.getReachableDetails = function (steps, playerIdx) {
    if (!this.state) return [];
    var idx = typeof playerIdx === 'number' ? playerIdx : this.state.currentPlayerIdx;
    var p = this.state.players[idx];
    if (!p) return [];
    var useSteps = typeof steps === 'number' ? steps : (this.state.pendingSteps || 0);
    var reach = this.getReachableDestinations(useSteps, idx);
    var distMap = this.getDistances(this.state.goalNodeId);
    var lookup = getMapLookup();
    var owners = this.state.propertyOwners || {};
    var details = [];

    for (var i = 0; i < reach.reachableNodeIds.length; i++) {
      var nid = reach.reachableNodeIds[i];
      var node = lookup.byId[nid];
      if (!node) continue;
      var path = (reach.pathsByNodeId && reach.pathsByNodeId[nid]) || [];
      var distToGoal = typeof distMap[nid] === 'number' ? distMap[nid] : 9999;

      var canBuyProperty = false;
      var canMonopoly = false;
      var cheapestPrice = null;

      if (node.type === 'property' && Array.isArray(node.properties) && node.properties.length > 0) {
        var ownedByRival = 0;
        var unownedList = [];
        for (var j = 0; j < node.properties.length; j++) {
          var pr = node.properties[j];
          var own = owners[pr.id];
          if (!own) {
            unownedList.push(pr);
          } else if (own.ownerIdx !== idx) {
            ownedByRival++;
          }
        }
        if (unownedList.length > 0) {
          unownedList.sort(function (a, b) { return a.price - b.price; });
          var firstEff = this.getEffectiveBuyPrice(idx, unownedList[0].price);
          cheapestPrice = firstEff.price;
          canBuyProperty = p.money >= cheapestPrice;
          if (ownedByRival === 0) {
            var mostExpIdx = unownedList.length - 1;
            var monoCost = this.getEffectiveBuyPrice(idx, unownedList[mostExpIdx].price).price;
            for (var u = 0; u < mostExpIdx; u++) {
              monoCost += unownedList[u].price;
            }
            if (p.money >= monoCost) {
              canMonopoly = true;
            }
          }
        }
      }

      details.push({
        nodeId: nid,
        name: (global.Momo && global.Momo.Util && typeof global.Momo.Util.formatNodeName === 'function')
          ? global.Momo.Util.formatNodeName(node, nid, { isOnline: !!(this.state && this.state.isOnline) })
          : (node.name || nid),
        type: (this.state && this.state.isOnline && node.type === 'super_card') ? 'nice_card' : node.type,
        isAirRoute: !!node.isAirRoute,
        isGoal: nid === this.state.goalNodeId,
        distToGoal: distToGoal,
        path: path,
        canBuyProperty: canBuyProperty,
        canMonopoly: canMonopoly,
        cheapestPrice: cheapestPrice
      });
    }

    details.sort(function (a, b) {
      if (a.distToGoal !== b.distToGoal) return a.distToGoal - b.distToGoal;
      var ma = a.canMonopoly ? 1 : 0;
      var mb = b.canMonopoly ? 1 : 0;
      if (mb !== ma) return mb - ma;
      var ba = a.canBuyProperty ? 1 : 0;
      var bb = b.canBuyProperty ? 1 : 0;
      if (bb !== ba) return bb - ba;
      var sa = (a.type === 'takara' || a.type === 'nice_card') ? 1 : 0;
      var sb = (b.type === 'takara' || b.type === 'nice_card') ? 1 : 0;
      if (sb !== sa) return sb - sa;
      return String(a.name).localeCompare(String(b.name), 'ja');
    });

    return details;
  };

  Engine.prototype._removeCardByUid = function (player, cardUid) {
    if (!player || !Array.isArray(player.cards) || typeof cardUid !== 'string' || !cardUid) return null;
    for (var i = 0; i < player.cards.length; i++) {
      if (player.cards[i] && player.cards[i].uid === cardUid) {
        var removed = player.cards.splice(i, 1)[0];
        this._syncPlayerFlags(player);
        return removed;
      }
    }
    return null;
  };

  Engine.prototype._giveDevilCards = function (player, count, random) {
    var ids = ['mini_devil', 'devil', 'king_devil'];
    var received = [], lost = [];
    for (var i = 0; i < count; i++) {
      var id = ids[random ? Math.floor(Math.random() * ids.length) : i % ids.length];
      var given = this._giveCard(player, id, true, '貧乏神');
      if (!given.ok) break;
      received.push(given.def.name);
      if (given.replacedName) lost.push(given.replacedName);
    }
    if (!received.length) return '　すでにデビル系で満杯！ 手札は変わらなかった。';
    return '　追加【' + received.join('・') + '】' +
      (lost.length ? '　失ったカード【' + lost.join('・') + '】' : '');
  };

  Engine.prototype._giveCard = function (player, cardId, allowReplaceIfDevil, source) {
    var def = getCardDef(cardId);
    var inst = createCardInstance(cardId);
    if (!inst || !def || !player) return { ok: false, overflow: false, card: null, def: def || null };
    inst.source = source || 'イベント';
    if (!Array.isArray(player.cards)) player.cards = [];
    var maxCards = this._getMaxCards();
    if (player.cards.length < maxCards) {
      player.cards.push(inst);
      this._syncPlayerFlags(player);
      return { ok: true, overflow: false, card: inst, cardId: def.id, def: def };
    }
    if (allowReplaceIfDevil) {
      for (var i = 0; i < player.cards.length; i++) {
        var d = getCardDef(player.cards[i]);
        if (!d || !d.isDevil) {
          player.cards.splice(i, 1, inst);
          this._syncPlayerFlags(player);
          return { ok: true, overflow: true, replaced: true, replacedName: d ? d.name : "不明なカード", card: inst, cardId: def.id, def: def };
        }
      }
    }
    return {
      ok: false,
      overflow: true,
      card: null,
      cardId: def.id,
      def: def,
      pendingCardDef: def
    };
  };

  Engine.prototype.resolvePendingCardDraw = function (playerIdx, cardId, replaceUidOrNull, forcedUidOpt) {
    if (!this.state) return { ok: false, reason: 'ゲームが開始されていません', error: 'ゲームが開始されていません' };
    if (!isValidPlayerIndex(this.state, playerIdx)) {
      return { ok: false, reason: 'プレイヤーが見つかりません', error: 'プレイヤーが見つかりません' };
    }
    var p = this.state.players[playerIdx];
    var def = getCardDef(cardId);
    if (!def) {
      return { ok: false, reason: 'カードが見つかりません', error: 'カードが見つかりません' };
    }
    if (!Array.isArray(p.cards)) p.cards = [];

    if (!replaceUidOrNull) {
      return {
        ok: true,
        discardedNew: true,
        cardId: def.id,
        cardName: def.name,
        def: def
      };
    }

    var repUid = typeof replaceUidOrNull === 'string' ? replaceUidOrNull : '';
    var targetIdx = -1;
    for (var i = 0; i < p.cards.length; i++) {
      if (p.cards[i] && p.cards[i].uid === repUid) {
        targetIdx = i;
        break;
      }
    }
    if (targetIdx < 0) {
      return { ok: false, reason: '入れ替えるカードが見つかりません', error: '入れ替えるカードが見つかりません' };
    }
    var targetCard = p.cards[targetIdx];
    var tDef = getCardDef(targetCard);
    if (tDef && (tDef.isDevil || tDef.keepable === false)) {
      var noRepMsg = 'デビル系カードは入れ替えられません！';
      return { ok: false, reason: noRepMsg, error: noRepMsg };
    }

    var newInst = createCardInstance(def.id, forcedUidOpt);
    if (!newInst) {
      return { ok: false, reason: 'カードの生成に失敗しました', error: 'カードの生成に失敗しました' };
    }
    newInst.source = '満杯時の入れ替え';
    p.cards.splice(targetIdx, 1, newInst);
    this._syncPlayerFlags(p);

    return {
      ok: true,
      replaced: true,
      discardedCard: targetCard,
      card: newInst,
      cardId: def.id,
      cardName: def.name,
      def: def
    };
  };

  Engine.prototype.rollDiceForCurrentPlayer = function (cardUidOpt, customStepsOpt) {
    if (!this.state) return { ok: false, reason: 'ゲームが開始されていません', error: 'ゲームが開始されていません' };
    var p = this.getCurrentPlayer();
    if (!p) return { ok: false, reason: 'プレイヤーが見つかりません', error: 'プレイヤーが見つかりません' };

    if (p.sleepTurns > 0) {
      this.state.lastDiceValues = [];
      this.state.pendingSteps = 0;
      this.state.stepHistory = [];
      this.state.phase = 'idle';
      return {
        ok: true,
        skipped: true,
        reason: '冬眠中のためこのターンは動けません！',
        diceValues: [],
        totalSteps: 0
      };
    }

    var diceValues = [];
    var totalSteps = 0;
    var cardBroken = false;
    var cardRemoved = false;
    var cardName = null;
    var forcedBy = null;

    if (cardUidOpt) {
      var cardInst = null;
      for (var i = 0; i < p.cards.length; i++) {
        if (p.cards[i].uid === cardUidOpt) {
          cardInst = p.cards[i];
          break;
        }
      }
      if (!cardInst) {
        return { ok: false, reason: '指定されたカードが見つかりません。', error: '指定されたカードが見つかりません。' };
      }
      var def = getCardDef(cardInst);
      if (!def || def.category !== 'move') {
        return { ok: false, reason: 'このカードは移動用ではありません。', error: 'このカードは移動用ではありません。' };
      }
      if (p.gyuhoTurns > 0 && def.id !== 'ashibumi') {
        var gyuhoMsg = '牛歩状態のため移動カードは使えません（サイコロで1マスのみ進行）。';
        return { ok: false, reason: gyuhoMsg, error: gyuhoMsg };
      }

      cardName = def.name;
      if (def.id === 'special') {
        var chosen = clamp(Math.round(Number(customStepsOpt) || 6), 1, 6);
        diceValues = [chosen];
        totalSteps = chosen;
      } else if (def.id === 'ashibumi') {
        diceValues = [0];
        totalSteps = 0;
      } else {
        var cfgDice = getConfig();
        var maxDiceCap = (typeof cfgDice.MAX_DICE_COUNT === 'number' && cfgDice.MAX_DICE_COUNT >= 1) ? cfgDice.MAX_DICE_COUNT : 6;
        var cnt = clamp(Math.max(1, Number(def.diceCount) || 1), 1, maxDiceCap);
        for (var d = 0; d < cnt; d++) {
          var v = 1 + Math.floor(Math.random() * 6);
          diceValues.push(v);
          totalSteps += v;
        }
      }

      if (def.isShuyu || (typeof def.uses === 'number' && def.uses > 1)) {
        var curUses = typeof cardInst.usesLeft === 'number' ? cardInst.usesLeft : (def.uses || 5);
        cardInst.usesLeft = curUses - 1;
        if (cardInst.usesLeft <= 0) {
          cardRemoved = true;
          this._removeCardByUid(p, cardInst.uid);
        } else if (def.breakChance && Math.random() < def.breakChance) {
          cardBroken = true;
          cardRemoved = true;
          this._removeCardByUid(p, cardInst.uid);
        }
      } else {
        cardRemoved = true;
        this._removeCardByUid(p, cardInst.uid);
      }
    } else if (p.gyuhoTurns > 0) {
      diceValues = [1];
      totalSteps = 1;
      forcedBy = 'gyuho';
    } else {
      var baseDice = p.zekkochoTurns > 0 ? 3 : 1;
      for (var b = 0; b < baseDice; b++) {
        var val = 1 + Math.floor(Math.random() * 6);
        diceValues.push(val);
        totalSteps += val;
      }
      if (p.zekkochoTurns > 0) forcedBy = 'zekkocho';
    }

    // ターン開始時のサイコロ移動では前ターンに来た道へも自由にUターン可能にする
    p.prevNodeId = null;
    this.state.lastDiceValues = diceValues.slice();
    this.state.turnStepSeed = Math.floor(Math.random() * 4294967296);
    this.state.pendingSteps = totalSteps;
    this.state.stepHistory = [];
    this.state.phase = totalSteps > 0 ? 'moving' : 'idle';

    return {
      ok: true,
      skipped: false,
      diceValues: diceValues,
      totalSteps: totalSteps,
      cardBroken: cardBroken,
      cardRemoved: cardRemoved,
      cardName: cardName,
      forcedBy: forcedBy
    };
  };

  Engine.prototype.canUndoStep = function () {
    return !!(
      this.state &&
      this.state.phase === 'moving' &&
      Array.isArray(this.state.stepHistory) &&
      this.state.stepHistory.length > 0
    );
  };

  Engine.prototype.stepMove = function (targetNeighborId) {
    if (!this.state) return { ok: false, error: 'ゲームが開始されていません' };
    var p = this.getCurrentPlayer();
    if (!p) return { ok: false, error: 'プレイヤーが見つかりません' };

    // If stepping onto the node we just came from in this turn, undoStep (+1 step back)
    if (Array.isArray(this.state.stepHistory) && this.state.stepHistory.length > 0) {
      var lastStep = this.state.stepHistory[this.state.stepHistory.length - 1];
      if (lastStep && lastStep.fromNodeId === targetNeighborId && !(this.state.unchis[targetNeighborId] > 0)) {
        return this.undoStep();
      }
    }

    if (this.state.pendingSteps <= 0) {
      return { ok: false, error: '残り移動歩数がありません' };
    }

    var valid = this.getStepNeighbors(p.idx);
    if (valid.indexOf(targetNeighborId) === -1) {
      return { ok: false, error: '選択された駅へは直接進めません' };
    }

    var bomby = this.state.bomby;
    var oidon = this.state.oidon;
    var historyEntry = {
      fromNodeId: p.nodeId,
      prevNodeId: p.prevNodeId,
      toNodeId: targetNeighborId,
      prevBombyHolderIdx: bomby ? bomby.holderIdx : -1,
      prevBombyTurnsHeld: bomby ? (bomby.turnsHeld || 0) : 0,
      oidonHolderBefore: (oidon && typeof oidon.holderIdx === 'number') ? oidon.holderIdx : -1,
      oidonTurnsLeftBefore: (oidon && typeof oidon.turnsLeft === 'number') ? oidon.turnsLeft : 0,
      destroyedBackup: []
    };

    var fromNodeId = p.nodeId;
    p.prevNodeId = fromNodeId;
    p.nodeId = targetNeighborId;
    this.state.pendingSteps -= 1;

    var bombyTransferred = false;
    var bombyPrevHolder = -1;
    var bombyNewHolder = -1;

    if (bomby && typeof bomby.holderIdx === 'number' && bomby.holderIdx >= 0) {
      for (var i = 0; i < this.state.players.length; i++) {
        if (i === p.idx) continue;
        var other = this.state.players[i];
        if (!other || other.nodeId !== targetNeighborId) continue;

        if (bomby.holderIdx === p.idx) {
          bombyPrevHolder = p.idx;
          bombyNewHolder = other.idx;
          bomby.holderIdx = other.idx;
          bomby.turnsHeld = 0;
          bombyTransferred = true;
          break;
        } else if (bomby.holderIdx === other.idx) {
          bombyPrevHolder = other.idx;
          bombyNewHolder = p.idx;
          bomby.holderIdx = p.idx;
          bomby.turnsHeld = 0;
          bombyTransferred = true;
          break;
        }
      }
    }

    var destroyEvents = [];
    if (bomby && bomby.form === 'destroy' && bomby.holderIdx === p.idx) {
      var lookup = getMapLookup();
      var checkStations = [targetNeighborId].concat(lookup.adj[targetNeighborId] || []);
      var ownedTargets = [];
      for (var cs = 0; cs < checkStations.length; cs++) {
        var stNode = lookup.byId[checkStations[cs]];
        if (!stNode || stNode.type !== 'property' || !Array.isArray(stNode.properties)) continue;
        for (var sp = 0; sp < stNode.properties.length; sp++) {
          var prop = stNode.properties[sp];
          if (this.state.propertyOwners[prop.id]) {
            ownedTargets.push({ node: stNode, prop: prop, ownerInfo: this.state.propertyOwners[prop.id] });
          }
        }
      }
      if (ownedTargets.length > 0) {
        // Stable per roll, step and destination, including after returning to the start of the roll.
        var key = (this.state.turnStepSeed || this.state.turnNumber || 1) + '/' + this.state.stepHistory.length + '/' + targetNeighborId;
        var hash = 2166136261;
        for (var h = 0; h < key.length; h++) hash = Math.imul(hash ^ key.charCodeAt(h), 16777619);
        var roll = (hash >>> 0) / 4294967296;
        if (roll < .45) {
        var victim = ownedTargets[Math.floor((roll / .45) * ownedTargets.length)];
        historyEntry.destroyedBackup.push({
          propId: victim.prop.id,
          prevOwnerInfo: deepClone(victim.ownerInfo)
        });
        var prevOwnerIdx = victim.ownerInfo.ownerIdx;
        var destroyedAll = false;
        var newLevel = victim.ownerInfo.level - 1;
        if (newLevel <= 0) {
          delete this.state.propertyOwners[victim.prop.id];
          destroyedAll = true;
          newLevel = 0;
        } else {
          victim.ownerInfo.level = newLevel;
        }
        this._recomputeMonopoliesAndOwnership();
        destroyEvents.push({
          type: 'destroy_move',
          stationId: victim.node.id,
          stationName: victim.node.name,
          propId: victim.prop.id,
          propName: victim.prop.name,
          ownerIdx: prevOwnerIdx,
          destroyedAll: destroyedAll,
          newLevel: newLevel
        });
        }
      }
    }

    if (!Array.isArray(this.state.stepHistory)) this.state.stepHistory = [];
    this.state.stepHistory.push(historyEntry);

    return {
      ok: true,
      undone: false,
      fromNodeId: fromNodeId,
      prevNodeId: historyEntry.prevNodeId,
      toNodeId: targetNeighborId,
      remainingSteps: this.state.pendingSteps,
      canUndo: this.state.stepHistory.length > 0,
      bombyTransferred: bombyTransferred,
      bombyPrevHolder: bombyPrevHolder,
      bombyNewHolder: bombyNewHolder,
      destroyEvents: destroyEvents
    };
  };

  Engine.prototype.undoStep = function () {
    if (!this.state || !Array.isArray(this.state.stepHistory) || this.state.stepHistory.length === 0) {
      return { ok: false, error: '戻れる歩数がありません' };
    }
    var p = this.getCurrentPlayer();
    if (!p) return { ok: false, error: 'プレイヤーが見つかりません' };

    var last = this.state.stepHistory[this.state.stepHistory.length - 1];
    if (this.state.unchis[last.fromNodeId] > 0) return { ok:false, error:'引き返す先が通行止めです。' };
    this.state.stepHistory.pop();
    if (this.state.oidon) {
      if (Number.isInteger(last.oidonHolderBefore)) {
        this.state.oidon.holderIdx = last.oidonHolderBefore;
      }
      if (typeof last.oidonTurnsLeftBefore === 'number') {
        this.state.oidon.turnsLeft = last.oidonTurnsLeftBefore;
      }
    }
    var credits = last.railwayCredits || {};
    if (this.state.railwayPassTotals) {
      for (var owner in credits) {
        if (Object.prototype.hasOwnProperty.call(credits, owner)) {
          this.state.railwayPassTotals[owner] = (this.state.railwayPassTotals[owner] || 0) - credits[owner];
        }
      }
    }
    var currentPos = p.nodeId;
    p.nodeId = last.fromNodeId;
    p.prevNodeId = last.prevNodeId;
    this.state.pendingSteps += 1;
    this.state.phase = 'moving';

    var bombyReverted = false;
    var prevHolderBeforeUndo = this.state.bomby ? this.state.bomby.holderIdx : -1;
    if (this.state.bomby) {
      if (this.state.bomby.holderIdx !== last.prevBombyHolderIdx) {
        bombyReverted = true;
      }
      this.state.bomby.holderIdx = last.prevBombyHolderIdx;
      this.state.bomby.turnsHeld = last.prevBombyTurnsHeld;
    }

    if (Array.isArray(last.destroyedBackup) && last.destroyedBackup.length > 0) {
      for (var i = 0; i < last.destroyedBackup.length; i++) {
        var b = last.destroyedBackup[i];
        if (b && b.propId && b.prevOwnerInfo) {
          this.state.propertyOwners[b.propId] = deepClone(b.prevOwnerInfo);
        }
      }
      this._recomputeMonopoliesAndOwnership();
    }

    return {
      ok: true,
      undone: true,
      fromNodeId: currentPos,
      prevNodeId: p.prevNodeId,
      toNodeId: p.nodeId,
      remainingSteps: this.state.pendingSteps,
      canUndo: this.state.stepHistory.length > 0,
      bombyReverted: bombyReverted,
      bombyTransferred: bombyReverted,
      bombyPrevHolder: bombyReverted ? prevHolderBeforeUndo : -1,
      bombyNewHolder: bombyReverted ? last.prevBombyHolderIdx : -1,
      destroyEvents: []
    };
  };

  Engine.prototype._pickCardWeighted = function (minRarity, maxRarity, modeOpt) {
    var content = getContent();
    var cards = Array.isArray(content.CARDS) ? content.CARDS : [];
    var pool = [];
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i];
      if (!c || c.isDevil || c.category === 'devil' || c.isAngel || c.id === 'michael') continue;
      if (c.rarity < minRarity || c.rarity > maxRarity) continue;
      pool.push(c);
    }
    if (!pool.length) return cards[0] || null;
    var isNice = modeOpt === 'nice_card' || minRarity >= 3;
    var picked = weightedItem(pool, function (c) {
      if (isNice && typeof c.niceCardWeight === 'number') return Math.max(0.01, c.niceCardWeight);
      if (typeof c.drawWeight === 'number') return Math.max(0.01, c.drawWeight);
      if (typeof c.weight === 'number') return Math.max(0.01, c.weight);
      return isNice ? Math.max(1, c.rarity) : Math.max(1, 6 - c.rarity);
    });
    return picked || pool[0];
  };

  Engine.prototype._generateShopCards = function (isCardBank) {
    var content = getContent();
    var cards = Array.isArray(content.CARDS) ? content.CARDS : [];
    var affordable = [];
    var mid = [];
    var high = [];
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i];
      if (!c || !c.price || c.price <= 0 || c.isDevil) continue;
      if (isCardBank && c.id === 'card_bank') continue;
      if (typeof c.shopWeight === 'number' && c.shopWeight <= 0) continue;
      if (c.price <= 3500) affordable.push(c);
      else if (c.price <= 12000) mid.push(c);
      else high.push(c);
    }
    function pickWeightedN(arr, n) {
      var remain = arr.slice();
      var out = [];
      for (var k = 0; k < n && remain.length > 0; k++) {
        var one = weightedItem(remain, function (c) {
          if (typeof c.shopWeight === 'number') return Math.max(0.01, c.shopWeight);
          if (typeof c.weight === 'number') return Math.max(0.01, c.weight);
          return 1;
        }) || remain[0];
        out.push(one);
        remain = remain.filter(function (x) { return x.id !== one.id; });
      }
      return out;
    }
    var chosen = []
      .concat(pickWeightedN(affordable, 2))
      .concat(pickWeightedN(mid, 2))
      .concat(pickWeightedN(high, 2));

    var seen = {};
    var unique = [];
    for (var j = 0; j < chosen.length; j++) {
      if (chosen[j] && !seen[chosen[j].id]) {
        seen[chosen[j].id] = true;
        unique.push(chosen[j]);
      }
    }
    unique.sort(function (a, b) { return a.price - b.price; });
    return unique;
  };

  Engine.prototype._getSeasonMonthDef = function (month) {
    var content = getContent();
    var se = content.SEASONAL_EVENTS || {};
    if (se.BY_MONTH && se.BY_MONTH[month]) return se.BY_MONTH[month];
    var list = Array.isArray(se.MONTHLY) ? se.MONTHLY : [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].month === month) return list[i];
    }
    return { month: month, season: 'spring', name: '', bonusMult: 1.0 };
  };

  Engine.prototype._getStationSeasonMultipliers = function (month) {
    // Summer boosts plus stations and softens minus stations; winter does the reverse.
    var m = Number(month) || 4;
    var blueTable = {
      1: 0.55, 2: 0.50, 3: 0.80,
      4: 1.00, 5: 1.15, 6: 1.30,
      7: 1.55, 8: 1.65, 9: 1.25,
      10: 1.05, 11: 0.85, 12: 0.65
    };
    var redTable = {
      1: 1.65, 2: 1.75, 3: 1.25,
      4: 0.95, 5: 0.80, 6: 0.70,
      7: 0.55, 8: 0.50, 9: 0.80,
      10: 0.95, 11: 1.20, 12: 1.45
    };
    return {
      blueMult: typeof blueTable[m] === 'number' ? blueTable[m] : 1.0,
      redMult: typeof redTable[m] === 'number' ? redTable[m] : 1.0
    };
  };

  Engine.prototype._nextRouletteSpecId = function () {
    this._rouletteSpecSeq = (this._rouletteSpecSeq || 0) + 1;
    return 'rl_' + this._rouletteSpecSeq;
  };

  Engine.prototype._buildMoneyRoulette = function (kind, baseScale, extra) {
    var util = getUtil();
    var shuf = typeof util.shuffle === 'function' ? util.shuffle : function (a) { return a.slice(); };
    var mults = [0.55, 0.75, 1.0, 1.25, 1.6, 2.2];
    var set = {};
    var items = [];
    var scale = Math.max(300, Number(baseScale) || 500);

    for (var i = 0; i < mults.length && items.length < 6; i++) {
      var cand = Math.max(300, roundToHundred(scale * mults[i]));
      if (!set[cand]) {
        set[cand] = true;
        items.push(cand);
      }
    }
    var step = Math.max(200, roundToHundred(scale * 0.35));
    var safety = 1;
    while (items.length < 6) {
      var fallback = Math.max(300, roundToHundred(scale) + step * safety);
      if (!set[fallback]) {
        set[fallback] = true;
        items.push(fallback);
      }
      safety++;
    }

    items = shuf(items);

    var out = {
      id: this._nextRouletteSpecId(),
      pending: true,
      applied: false,
      kind: kind,
      playerIdx: extra && typeof extra.playerIdx === 'number' ? extra.playerIdx : -1,
      stationId: (extra && extra.stationId) || '',
      stationName: (extra && extra.stationName) || '',
      items: items
    };
    if (extra && extra.zekkochoBoost) out.zekkochoBoost = true;
    if (extra && extra.shielded) out.shielded = true;
    if (extra && extra.red10x) out.red10x = true;
    if (extra && extra.upgradedByZekkocho) out.upgradedByZekkocho = true;
    return out;
  };

  Engine.prototype._buildCardRoulette = function (kind, extra) {
    var content = getContent();
    var allCards = Array.isArray(content.CARDS) ? content.CARDS : [];
    var minR = kind === 'nice_card' ? 3 : 1;
    var maxR = kind === 'nice_card' ? 5 : 4;
    var util = getUtil();
    var shuf = typeof util.shuffle === 'function' ? util.shuffle : function (a) { return a.slice(); };

    var pool = [];
    for (var i = 0; i < allCards.length; i++) {
      var c = allCards[i];
      if (!c || c.isDevil || c.category === 'devil' || c.isAngel || c.id === 'michael') continue;
      if (c.rarity >= minR && c.rarity <= maxR) pool.push(c);
    }

    var items = [];
    var remain = pool.slice();
    var isNice = kind === 'nice_card';
    for (var k = 0; k < 7 && remain.length > 0; k++) {
      var d = weightedItem(remain, function (c) {
        if (isNice && typeof c.niceCardWeight === 'number') return Math.max(0.01, c.niceCardWeight);
        if (typeof c.drawWeight === 'number') return Math.max(0.01, c.drawWeight);
        if (typeof c.weight === 'number') return Math.max(0.01, c.weight);
        return 1;
      }) || remain[0];
      items.push({ id: d.id, name: d.name, category: d.category, rarity: d.rarity, desc: d.desc });
      remain = remain.filter(function (x) { return x.id !== d.id; });
    }
    items = shuf(items);

    return {
      id: this._nextRouletteSpecId(),
      pending: true,
      applied: false,
      kind: kind,
      playerIdx: extra && typeof extra.playerIdx === 'number' ? extra.playerIdx : -1,
      stationId: (extra && extra.stationId) || '',
      stationName: (extra && extra.stationName) || '',
      items: items,
      upgradedByZekkocho: !!(extra && extra.upgradedByZekkocho)
    };
  };

  Engine.prototype.applyRouletteResult = function (playerIdx, rouletteSpec, landedIndex) {
    if (!this.state || !rouletteSpec || !Array.isArray(rouletteSpec.items) || rouletteSpec.items.length === 0) {
      return { ok: false, applied: false, reason: '無効なルーレット情報です' };
    }
    if (this.state.isOnline && Number.isInteger(rouletteSpec.playerIdx) && rouletteSpec.playerIdx >= 0 &&
        (rouletteSpec.playerIdx !== this.state.currentPlayerIdx ||
         (Number.isInteger(playerIdx) && playerIdx >= 0 && playerIdx !== rouletteSpec.playerIdx))) {
      return { ok: false, applied: false, reason: '手番が変わりました。' };
    }
    if (!this._appliedRoulettes) this._appliedRoulettes = {};

    if (rouletteSpec.applied && rouletteSpec.result) {
      return rouletteSpec.result;
    }
    if (rouletteSpec.id && this._appliedRoulettes[rouletteSpec.id]) {
      return this._appliedRoulettes[rouletteSpec.id];
    }

    var pIdx = (typeof playerIdx === 'number' && playerIdx >= 0) ? playerIdx : rouletteSpec.playerIdx;
    var p = this.state.players && this.state.players[pIdx];
    if (!p) {
      return { ok: false, applied: false, reason: 'プレイヤーが見つかりません' };
    }

    var len = rouletteSpec.items.length;
    var rawIdx = Number(landedIndex);
    var idx = isFinite(rawIdx) ? (((Math.floor(rawIdx) % len) + len) % len) : 0;
    var item = rouletteSpec.items[idx];
    var kind = rouletteSpec.kind;
    var stationName = rouletteSpec.stationName || '';
    var result = null;
    var finalEvent = null;

    if (kind === 'money_plus') {
      var gained = Math.max(0, Number(item) || 0);
      p.money += gained;
      this._syncPlayerFlags(p);
      finalEvent = {
        type: 'blue',
        playerIdx: p.idx,
        stationName: stationName,
        amount: gained,
        zekkochoBoost: !!rouletteSpec.zekkochoBoost,
        landedIndex: idx,
        pending: false,
        roulette: rouletteSpec
      };
      result = {
        ok: true,
        applied: true,
        kind: kind,
        playerIdx: p.idx,
        landedIndex: idx,
        item: item,
        amount: gained,
        zekkochoBoost: !!rouletteSpec.zekkochoBoost,
        event: finalEvent
      };
    } else if (kind === 'money_minus') {
      var loss = Math.abs(Number(item) || 0);
      p.money -= loss;
      this._syncPlayerFlags(p);
      finalEvent = {
        type: 'red',
        playerIdx: p.idx,
        stationName: stationName,
        amount: loss,
        shielded: !!rouletteSpec.shielded,
        red10x: !!rouletteSpec.red10x,
        landedIndex: idx,
        pending: false,
        roulette: rouletteSpec
      };
      result = {
        ok: true,
        applied: true,
        kind: kind,
        playerIdx: p.idx,
        landedIndex: idx,
        item: item,
        amount: loss,
        shielded: !!rouletteSpec.shielded,
        red10x: !!rouletteSpec.red10x,
        event: finalEvent
      };
    } else if (kind === 'card' || kind === 'nice_card') {
      var cardId = (item && typeof item === 'object') ? item.id : (typeof item === 'string' ? item : null);
      var cardDef = cardId ? (getCardDef(cardId) || item) : null;
      var giveRes = cardId ? this._giveCard(p, cardId, false, kind === 'nice_card' ? 'ナイスカード駅' : 'カード駅') : { ok: false, card: null, overflow: false };
      this._syncPlayerFlags(p);
      var resolvedCardId = (cardDef && cardDef.id) ? cardDef.id : (cardId || null);
      var pendingCardDef = giveRes.overflow ? (cardDef || null) : null;
      finalEvent = {
        type: kind === 'nice_card' ? 'nice_card_gain' : 'card_gain',
        playerIdx: p.idx,
        stationName: stationName,
        card: giveRes.overflow ? null : (giveRes.card || null),
        cardId: resolvedCardId,
        def: cardDef || null,
        pendingCardDef: pendingCardDef,
        overflow: !!giveRes.overflow,
        upgradedByZekkocho: !!rouletteSpec.upgradedByZekkocho,
        landedIndex: idx,
        pending: false,
        roulette: rouletteSpec
      };
      result = {
        ok: true,
        applied: true,
        kind: kind,
        playerIdx: p.idx,
        landedIndex: idx,
        item: item,
        card: giveRes.overflow ? null : (giveRes.card || null),
        cardId: resolvedCardId,
        def: cardDef || null,
        pendingCardDef: pendingCardDef,
        overflow: !!giveRes.overflow,
        upgradedByZekkocho: !!rouletteSpec.upgradedByZekkocho,
        event: finalEvent
      };
    } else if (kind === 'takara') {
      var entry = (item && typeof item === 'object') ? item : { tier: '', label: '', amount: Number(item) || 0 };
      var prize = Math.max(0, Number(entry.amount) || 0);
      if (prize > 0) {
        p.money += prize;
        this._syncPlayerFlags(p);
      }
      finalEvent = {
        type: 'takara',
        playerIdx: p.idx,
        stationName: stationName,
        tier: entry.tier || '',
        label: entry.label || '',
        amount: prize,
        landedIndex: idx,
        pending: false,
        roulette: rouletteSpec
      };
      result = {
        ok: true,
        applied: true,
        kind: kind,
        playerIdx: p.idx,
        landedIndex: idx,
        item: entry,
        amount: prize,
        tier: entry.tier || '',
        label: entry.label || '',
        event: finalEvent
      };
    } else {
      return { ok: false, applied: false, reason: '未対応のルーレット種別です: ' + kind };
    }

    rouletteSpec.pending = false;
    rouletteSpec.applied = true;
    rouletteSpec.landedIndex = idx;
    rouletteSpec.winnerIndex = idx;
    rouletteSpec.amount = typeof result.amount === 'number' ? result.amount : rouletteSpec.amount;
    if (result.card || result.def) {
      var dObj = result.def || result.item || {};
      rouletteSpec.card = {
        uid: result.card ? result.card.uid : null,
        id: dObj.id || null,
        name: dObj.name || '',
        category: dObj.category || '',
        rarity: dObj.rarity || 1,
        desc: dObj.desc || '',
        overflow: !!result.overflow
      };
    }
    if (typeof result.tier === 'string') rouletteSpec.tier = result.tier;
    if (typeof result.label === 'string') rouletteSpec.label = result.label;
    Object.defineProperty(rouletteSpec, 'result', { value: result, enumerable: false, writable: true, configurable: true });

    if (rouletteSpec._eventRef && typeof rouletteSpec._eventRef === 'object' && finalEvent) {
      var evRef = rouletteSpec._eventRef;
      evRef.pending = false;
      evRef.landedIndex = idx;
      if (typeof finalEvent.amount === 'number') evRef.amount = finalEvent.amount;
      if (finalEvent.card !== undefined) evRef.card = finalEvent.card;
      if (finalEvent.cardId !== undefined) evRef.cardId = finalEvent.cardId;
      if (finalEvent.def !== undefined) evRef.def = finalEvent.def;
      if (finalEvent.pendingCardDef !== undefined) evRef.pendingCardDef = finalEvent.pendingCardDef;
      if (finalEvent.overflow !== undefined) evRef.overflow = finalEvent.overflow;
      if (finalEvent.tier !== undefined) evRef.tier = finalEvent.tier;
      if (finalEvent.label !== undefined) evRef.label = finalEvent.label;
    }

    if (rouletteSpec.id) {
      this._appliedRoulettes[rouletteSpec.id] = result;
    }
    return result;
  };

  Engine.prototype.resolveStopOnNode = function (nodeIdOpt) {
    if (!this.state) return null;
    this._ensureSwitchState && this._ensureSwitchState();
    var p = this.getCurrentPlayer();
    if (!p) return null;
    var lookup = getMapLookup();
    var nodeId = nodeIdOpt || p.nodeId;
    var node = lookup.byId[nodeId] || { id: nodeId, name: nodeId, type: 'blue', properties: [] };
    var content = getContent();

    var events = [];
    var goalReached = false;
    var goalEvent = null;
    var bombyAttachEvent = null;
    var ginjiEvent = null;
    var stationOptions = null;
    var shopCards = null;
    var airportOptions = null;
    var roulette = null;
    var specialStationPrompt = null;

    this.state.pendingSteps = 0;
    this.state.stepHistory = [];

    // 0. Galaxy Final Station -> Instant Goal Teleport!
    if (node.id === 'galaxy_21' || node.type === 'galaxy_goal') {
      var earthGoalId = this.state.goalNodeId;
      p.nodeId = earthGoalId;
      p.zone = 'earth';
      p.prevNodeId = null;
      nodeId = earthGoalId;
      node = lookup.byId[earthGoalId] || node;
      events.push({
        type: 'galaxy_goal_warp',
        playerIdx: p.idx,
        playerName: p.name,
        targetId: earthGoalId,
        targetName: node.name
      });
    }

    // 1. Goal Arrival Check (Honolulu 2x, Tora 2x stackable, Streak Bonus, Last-place prize, Kagoshima Oidon, 16-station roulette)
    if (node.id === this.state.goalNodeId) {
      goalReached = true;
      var bonus = this.state.goalBonus || 10000;
      var isDoubleGoal = !!node.isDoubleGoal;
      var toraUsed = false;
      if (p.buffs && p.buffs.tora) {
        bonus *= 2;
        p.buffs.tora = false;
        toraUsed = true;
      } else {
        for (var ti = 0; ti < p.cards.length; ti++) {
          if (p.cards[ti].id === 'tora') {
            bonus *= 2;
            p.cards.splice(ti, 1);
            toraUsed = true;
            break;
          }
        }
      }
      if (this._playerHasHeroAt(p.idx, 'kagoshima')) {
        bonus = roundToHundred(bonus * 1.15);
      }

      // Check strict sole last-place arrival prior to bonus (tied players do not count)
      var lowestWorth = Infinity;
      var highestWorth = -Infinity;
      var lowestCount = 0;
      var playerWorth = this.getPlayerAssets(p.idx).totalAssets;
      var isLastPlaceArrival = false;
      for (var lw = 0; lw < this.state.players.length; lw++) {
        var wv = this.getPlayerAssets(this.state.players[lw].idx).totalAssets;
        if (wv < lowestWorth) {
          lowestWorth = wv;
          lowestCount = 1;
        } else if (wv === lowestWorth) {
          lowestCount++;
        }
        if (wv > highestWorth) highestWorth = wv;
      }
      if (this.state.players.length > 1 && highestWorth > lowestWorth && playerWorth === lowestWorth && lowestCount === 1) {
        isLastPlaceArrival = true;
      }

      // Consecutive Goal Streak (+25%..+100%)
      if (this.state.lastGoalWinnerIdx === p.idx) {
        this.state.goalStreak = (this.state.goalStreak || 1) + 1;
      } else {
        this.state.lastGoalWinnerIdx = p.idx;
        this.state.goalStreak = 1;
      }
      var streakBonus = 0;
      if (this.state.goalStreak >= 2) {
        var streakRate = Math.min(4, this.state.goalStreak - 1) * 0.25;
        streakBonus = roundToHundred(bonus * streakRate);
        bonus += streakBonus;
      }

      p.money += bonus;
      if (p.buffs) p.buffs.goalCount = (p.buffs.goalCount || 0) + 1;
      if (p.stats) {
        p.stats.goals = (p.stats.goals || 0) + 1;
        p.stats.currentGoalStreak = this.state.goalStreak;
        if (this.state.goalStreak > (p.stats.maxGoalStreak || 0)) {
          p.stats.maxGoalStreak = this.state.goalStreak;
        }
      }

      // Bonus Prize Cards for Consecutive Streak or Sole Last-Place Comeback
      var goalBonusCard = null;
      if (isLastPlaceArrival || this.state.goalStreak >= 2) {
        goalBonusCard = this._grantRandomRarityCard && this._grantRandomRarityCard(p, ['S', 'A', 'B'], { source: '到着の副賞' }) || null;
      }

      // Kagoshima 1st Goal Arrival -> Oidon Activation!
      if (node.id === 'kagoshima' && this.state.oidon && this.state.oidon.holderIdx < 0 &&
          monthNumber(this.state) >= eventLimiter(this.state).oidonMonth && (!this.state.oidon.kagoshimaClaimed || Math.random() < .35)) {
        this.state.oidon.kagoshimaClaimed = true;
        welcomeOidon(this.state, p.idx);
        events.push({
          type: 'oidon_spawn',
          playerIdx: p.idx,
          playerName: p.name,
          reason: 'kagoshima_goal'
        });
      }

      this._syncPlayerFlags(p);

      var oldGoalId = this.state.goalNodeId;
      var nextGoal = this._pickNewGoal(oldGoalId);
      this.state.previousGoalNodeId = oldGoalId;
      this.state.goalNodeId = nextGoal.nodeId;
      this.state.goalBonus = nextGoal.bonus;

      // Always attach/move Bomby to the player farthest by shortest graph distance from arrivedGoalId
      // Ties on distance + assets + money are broken randomly for zero slot-index bias.
      var numPlayers = Math.max(1, this.state.players.length);
      var farthestTied = [];
      var maxDist = -1;
      var tieAssets = Infinity;
      var tieMoney = Infinity;
      for (var pi = 0; pi < this.state.players.length; pi++) {
        var candidate = this.state.players[pi];
        if (candidate.idx === p.idx && numPlayers > 1) continue;
        var rawD = (candidate.zone && candidate.zone !== 'earth') ? Infinity : this.getShortestDistance(candidate.nodeId, oldGoalId);
        var d = isFinite(rawD) ? rawD : 999999;
        var candAssets = this.getPlayerAssets(candidate.idx).totalAssets;
        var better = false;
        var tied = false;
        if (d > maxDist) {
          better = true;
        } else if (d === maxDist) {
          if (candAssets < tieAssets) {
            better = true;
          } else if (candAssets === tieAssets && candidate.money < tieMoney) {
            better = true;
          } else if (candAssets === tieAssets && candidate.money === tieMoney) {
            tied = true;
          }
        }
        if (better) {
          maxDist = d;
          tieAssets = candAssets;
          tieMoney = candidate.money;
          farthestTied = [candidate.idx];
        } else if (tied) {
          farthestTied.push(candidate.idx);
        }
      }
      var farthestIdx = farthestTied.length > 0 ? pickRandom(farthestTied) : -1;
      if (farthestIdx < 0) {
        farthestIdx = (p.idx + 1) % numPlayers;
        maxDist = 0;
      }

      var bombies = content.BOMBIES || {};
      var hadBomby = this.state.bomby.holderIdx >= 0;
      var attachForm = hadBomby ? (this.state.bomby.form || 'normal') : 'normal';
      this.state.bomby.holderIdx = farthestIdx;
      this.state.bomby.form = attachForm;
      this.state.bomby.turnsHeld = 0;
      if (!hadBomby) {
        this.state.bomby.transformByMonth = monthNumber(this.state) + 23;
        this.state.bomby.transformHistoryMonths = [];
      }

      var bombyDef = bombies[attachForm] || bombies.normal || { id: attachForm, name: '貧乏神' };
      var bombyTarget = this.state.players[farthestIdx];
      var bombyTargetName = bombyTarget ? bombyTarget.name : '';
      var attachQuote = (bombyDef && bombyDef.transformQuote) || (bombyDef.name + '「なすりつけられてやってきたなのねん！よろしくなのねん！」');

      var newGoalNode = lookup.byId[nextGoal.nodeId];
      goalEvent = {
        type: 'goal',
        playerIdx: p.idx,
        playerName: p.name,
        stationId: node.id,
        stationName: node.name,
        bonus: bonus,
        isDoubleGoal: isDoubleGoal,
        streak: this.state.goalStreak,
        streakBonus: streakBonus,
        isLastPlaceArrival: isLastPlaceArrival,
        bonusCard: goalBonusCard,
        toraUsed: toraUsed,
        newGoalNodeId: nextGoal.nodeId,
        newGoalName: newGoalNode ? newGoalNode.name : nextGoal.nodeId,
        newGoalBonus: nextGoal.bonus,
        roulette16: nextGoal.roulette16 || this.state.lastRouletteCandidates || [],
        bombyTargetIdx: farthestIdx,
        bombyTargetName: bombyTargetName
      };
      events.push(goalEvent);

      events.push({
        type: 'char_entrance',
        charId: 'bomby_' + attachForm,
        name: bombyDef.name,
        role: 'bomby_attach',
        targetIdx: farthestIdx,
        quote: attachQuote
      });

      bombyAttachEvent = {
        type: 'bomby_attach',
        targetIdx: farthestIdx,
        playerIdx: farthestIdx,
        playerName: bombyTargetName,
        form: attachForm,
        reason: 'goal_farthest',
        arrivedGoalId: oldGoalId,
        distance: maxDist,
        quote: attachQuote
      };
      events.push(bombyAttachEvent);
    }

    // 2. Zekkocho Station Auto-Upgrade & Special Switch Stations Check
    var isZek = !!(p.buffs && (p.buffs.zekkochoTurns > 0 || p.buffs.chouZekkochoTurns > 0));
    var isChouZek = !!(p.buffs && p.buffs.chouZekkochoTurns > 0);
    var isOnlineGame = !!(this.state && this.state.isOnline);
    var effectiveType = node.type;
    if (effectiveType === 'sea_blue' || effectiveType === 'port') effectiveType = 'blue';
    else if (effectiveType === 'sea_red') effectiveType = 'red';
    else if (effectiveType === 'sea_card') effectiveType = 'card';
    if (isOnlineGame) {
      if (effectiveType === 'super_card') effectiveType = 'nice_card';
      else if (effectiveType === 'galaxy_super_card') effectiveType = 'galaxy_blue';
      if ((isZek || this.state.superCardMonth) && effectiveType === 'card') {
        effectiveType = 'nice_card';
      }
    } else {
      if ((isZek || this.state.superCardMonth) && effectiveType === 'card') {
        effectiveType = 'nice_card';
      } else if ((isZek || this.state.superCardMonth) && effectiveType === 'nice_card') {
        effectiveType = 'super_card';
      }
    }

    // 3. Node Type Effects
    var monthDef = this._getSeasonMonthDef(this.state.currentMonth);
    var stationSeasonRates = this._getStationSeasonMultipliers(this.state.currentMonth);
    var econMult = this._getEconomyMult ? this._getEconomyMult() : 1.0;
    var seasonMult = stationSeasonRates.blueMult * econMult;
    if (this.state.springNewsMonth === monthNumber(this.state)) seasonMult *= 1.25;
    var redSeasonMult = stationSeasonRates.redMult;
    var year = this.state.currentYear || 1;
    var modeMult = this.state.mode === 'battle3' ? 1.5 : 1.0;
    var specialHandled = false;

    if (effectiveType === 'super_card' || effectiveType === 'galaxy_super_card') {
      specialHandled = true;
      var sCard = this._grantRandomRarityCard ? this._grantRandomRarityCard(p, ['S', 'A'], { source: 'スーパーカード駅' }) : null;
      events.push({
        type: 'super_card',
        playerIdx: p.idx,
        card: (sCard && !sCard.overflow) ? sCard : null,
        cardId: sCard ? sCard.id : null,
        def: sCard && sCard.def ? sCard.def : null,
        pendingCardDef: sCard && sCard.overflow ? (sCard.pendingCardDef || sCard.def || null) : null,
        overflow: !!(sCard && sCard.overflow),
        upgradedByZekkocho: node.type !== effectiveType
      });
    } else if (effectiveType === 'galaxy_blue') {
      specialHandled = true;
      var gMult = isZek ? 15 : 5;
      var gIncome = roundToHundred((500 + (year - 1) * 350 + 200) * modeMult * gMult);
      p.money += gIncome;
      events.push({ type: 'blue', playerIdx: p.idx, amount: gIncome, isGalaxy: true, zekkochoBoost: isZek });
    } else if (effectiveType === 'galaxy_card') {
      specialHandled = true;
      var gCard = this._grantRandomRarityCard ? this._grantRandomRarityCard(p, ['S', 'A', 'B'], { source: '銀河カード駅' }) : null;
      events.push({
        type: 'nice_card',
        playerIdx: p.idx,
        card: (gCard && !gCard.overflow) ? gCard : null,
        cardId: gCard ? gCard.id : null,
        def: gCard && gCard.def ? gCard.def : null,
        pendingCardDef: gCard && gCard.overflow ? (gCard.pendingCardDef || gCard.def || null) : null,
        overflow: !!(gCard && gCard.overflow),
        isGalaxy: true
      });
    } else if (effectiveType === 'bombiras_red') {
      specialHandled = true;
      var bLoss = roundToHundred((3500 + (year - 1) * 1800) * modeMult);
      p.money -= bLoss;
      events.push({ type: 'red', playerIdx: p.idx, amount: -bLoss, isBombiras: true });
    } else if (effectiveType === 'bombiras_escape') {
      specialHandled = true;
      var doorMatch = /^bombiras_door_(\d+)$/.exec(String(node.id || ''));
      if (doorMatch && typeof this.resolveBombirasEscape === 'function') {
        var doorNum = parseInt(doorMatch[1], 10);
        var escRes = this.resolveBombirasEscape(p.idx, doorNum);
        events.push({
          type: 'bombiras_door_result',
          playerIdx: p.idx,
          nodeId: node.id,
          nodeName: node.name,
          doorIdx: doorNum,
          escaped: !!(escRes && escRes.escaped),
          winDoor: escRes ? escRes.winDoor : 0,
          destNodeId: escRes ? escRes.destNodeId : 'bombiras_1',
          destName: escRes ? escRes.destName : 'ボンビラス星・着陸点'
        });
      } else {
        specialStationPrompt = { kind: 'bombiras_escape', nodeId: node.id, nodeName: node.name };
        events.push({ type: 'bombiras_escape_prompt', playerIdx: p.idx, nodeId: node.id });
      }
    } else if (effectiveType === 'card_bank_station') {
      specialHandled = true;
      specialStationPrompt = { kind: 'card_bank', nodeId: node.id, nodeName: node.name };
    } else if (effectiveType === 'dubbing_station') {
      specialHandled = true;
      specialStationPrompt = { kind: 'dubbing', nodeId: node.id, nodeName: node.name };
    } else if (effectiveType === 'shuyu_station') {
      specialHandled = true;
      var refilled = this.refillShuyuAtStation ? this.refillShuyuAtStation(p.idx) : [];
      events.push({ type: 'shuyu_refill', playerIdx: p.idx, refilled: refilled });
    } else if (effectiveType === 'heliport') {
      specialHandled = true;
      var hTargets = this.getHeliportTargets ? this.getHeliportTargets(p.idx, node.id) : [];
      specialStationPrompt = { kind: 'heliport', nodeId: node.id, nodeName: node.name, targets: hTargets };
    } else if (effectiveType === 'railway_ministry') {
      specialHandled = true;
      specialStationPrompt = { kind: 'railway_ministry', nodeId: node.id, nodeName: node.name, invested: !!p.railInvested };
    }

    if (!specialHandled) {
      if (effectiveType === 'blue') {
      var zekBlueMult = isChouZek ? 4 : (isZek ? 3 : 1);
      var blueMid = (500 + (year - 1) * 350 + 200) * seasonMult * modeMult * zekBlueMult;
      var zekkoBoost = zekBlueMult > 1;
      roulette = this._buildMoneyRoulette('money_plus', Math.max(500, blueMid), {
        playerIdx: p.idx,
        stationId: node.id,
        stationName: node.name,
        zekkochoBoost: zekkoBoost,
        upgradedByZekkocho: node.type !== effectiveType
      });
      var bluePendingEv = {
        type: 'blue',
        playerIdx: p.idx,
        stationName: node.name,
        amount: 0,
        zekkochoBoost: zekkoBoost,
        pending: true,
        roulette: roulette
      };
      Object.defineProperty(roulette, '_eventRef', { value: bluePendingEv, enumerable: false, writable: true, configurable: true });
      events.push(bluePendingEv);
    } else if (effectiveType === 'red') {
      var typhoonMult = this.state.currentMonth === 9 ? 1.25 : 1.0;
      var red10Mult = p.red10xTurns > 0 ? 10 : 1;
      if (p.red10xTurns > 0) p.red10xTurns -= 1;
      var redMid = (500 + (year - 1) * 350 + 200) * redSeasonMult * typhoonMult * modeMult * red10Mult;
      var shielded = false;
      if (this._playerHasHeroAt(p.idx, 'kofu') && Math.random() < 0.45) {
        redMid *= 0.5;
        shielded = true;
      }
      roulette = this._buildMoneyRoulette('money_minus', Math.max(500, redMid), {
        playerIdx: p.idx,
        stationId: node.id,
        stationName: node.name,
        shielded: shielded,
        red10x: red10Mult > 1
      });
      var redPendingEv = {
        type: 'red',
        playerIdx: p.idx,
        stationName: node.name,
        amount: 0,
        shielded: shielded,
        red10x: red10Mult > 1,
        pending: true,
        roulette: roulette
      };
      Object.defineProperty(roulette, '_eventRef', { value: redPendingEv, enumerable: false, writable: true, configurable: true });
      events.push(redPendingEv);
    } else if (effectiveType === 'card') {
      roulette = this._buildCardRoulette('card', {
        playerIdx: p.idx,
        stationId: node.id,
        stationName: node.name,
        upgradedByZekkocho: false
      });
      var cardPendingEv = {
        type: 'card_gain',
        playerIdx: p.idx,
        stationName: node.name,
        card: null,
        def: null,
        overflow: false,
        pending: true,
        roulette: roulette
      };
      Object.defineProperty(roulette, '_eventRef', { value: cardPendingEv, enumerable: false, writable: true, configurable: true });
      events.push(cardPendingEv);
    } else if (effectiveType === 'nice_card') {
      roulette = this._buildCardRoulette('nice_card', {
        playerIdx: p.idx,
        stationId: node.id,
        stationName: node.name,
        upgradedByZekkocho: node.type !== effectiveType
      });
      var nicePendingEv = {
        type: 'nice_card_gain',
        playerIdx: p.idx,
        stationName: node.name,
        card: null,
        def: null,
        overflow: false,
        upgradedByZekkocho: node.type !== effectiveType,
        pending: true,
        roulette: roulette
      };
      Object.defineProperty(roulette, '_eventRef', { value: nicePendingEv, enumerable: false, writable: true, configurable: true });
      events.push(nicePendingEv);
    } else if (effectiveType === 'takara') {
      var tScale = 1 + (year - 1) * 0.25;
      var fmtT = (getUtil().formatMoney) || function (m) { return m === 0 ? '0円' : (m + '万円'); };
      var p4 = roundToHundred(1000 * tScale);
      var p3 = roundToHundred(5000 * tScale);
      var p2 = roundToHundred(20000 * tScale);
      var p1 = roundToHundred(50000 * tScale);
      var takaraItems = [
        { tier: 'はずれ', label: 'はずれ 0円', amount: 0 },
        { tier: '4等', label: '4等 ' + fmtT(p4), amount: p4 },
        { tier: '3等', label: '3等 ' + fmtT(p3), amount: p3 },
        { tier: 'はずれ', label: 'はずれ 0円', amount: 0 },
        { tier: '2等', label: '2等 ' + fmtT(p2), amount: p2 },
        { tier: '1等', label: '1等 ' + fmtT(p1), amount: p1 }
      ];
      roulette = {
        id: this._nextRouletteSpecId(),
        pending: true,
        applied: false,
        kind: 'takara',
        playerIdx: p.idx,
        stationId: node.id,
        stationName: node.name,
        items: takaraItems
      };
      var takaraPendingEv = {
        type: 'takara',
        playerIdx: p.idx,
        stationName: node.name,
        tier: '',
        label: '',
        amount: 0,
        pending: true,
        roulette: roulette
      };
      Object.defineProperty(roulette, '_eventRef', { value: takaraPendingEv, enumerable: false, writable: true, configurable: true });
      events.push(takaraPendingEv);
    } else if (node.type === 'card_shop') {
      shopCards = this._generateShopCards(false);
    } else if (node.type === 'airport') {
      airportOptions = [];
      var goalN = lookup.byId ? lookup.byId[this.state.goalNodeId] : null;
      var goalNm = goalN ? goalN.name : '';
      for (var ai = 0; ai < lookup.nodes.length; ai++) {
        var an = lookup.nodes[ai];
        if (an && (an.type === 'airport' || an.id === 'honolulu') && an.id !== node.id) {
          airportOptions.push({
            id: an.id,
            nodeId: an.id,
            name: an.name,
            region: an.region || '空路便',
            fee: an.id === 'honolulu' ? 2000 : 0,
            distToGoal: this.getShortestDistance(an.id, this.state.goalNodeId),
            goalName: goalNm
          });
        }
      }
      airportOptions.sort(function (a, b) {
        var da = typeof a.distToGoal === 'number' ? a.distToGoal : 9999;
        var db = typeof b.distToGoal === 'number' ? b.distToGoal : 9999;
        return da - db;
      });
    } else if (node.type === 'property') {
      stationOptions = this.getStationInfo(node.id);
    }
    } // end !specialHandled

    // King Bomby Red 10x Curse is applied directly via red10Mult in the red station roulette above.

    var limits = eventLimiter(this.state);
    var monthNo = monthNumber(this.state);
    var lucky = !!this.state.ginjiLuckyYear;
    var ginjiRate = (node.type === 'red' || node.type === 'sea_red') ? (lucky ? 0.08 : 0.055) :
      node.type === 'property' ? (lucky ? 0.02 : 0.012) :
      ['blue', 'card', 'sea_blue', 'sea_card', 'nice_card', 'super_card', 'takara'].indexOf(node.type) >= 0 ? (lucky ? 0.05 : 0.032) : 0;
    if (!goalReached && monthNo >= 4 && monthNo >= limits.rareBeatMonth && monthNo >= (limits.ginjiGlobalMonth || 0) && (p.zone || 'earth') === 'earth' && !node.isAirRoute && node.type !== 'card_shop' &&
        p.money >= 10000 && this.state.turnNumber >= limits.ginjiTurn && monthNo >= (limits.ginjiPlayer[p.idx] || 0) && ginjiRate > 0) {
      var disguises = content.GINJI_DISGUISES || [];
      if (disguises.length && Math.random() < ginjiRate) {
        var bands = p.money >= 50000 && this.state.currentYear >= 3 ? [0.25, 0.5, 1] : [0.25, 0.5];
        var rate = weightedItem(bands, function (r) { return r === 0.25 ? 62 : r === 0.5 ? 32 : (this.state.currentMonth === 12 ? 10 : 6); }.bind(this));
        var disguisePool = disguises.filter(function (d) { return d.stealRate === rate; });
        var disguise = pickRandom(disguisePool.length ? disguisePool : disguises);
        limits.ginjiTurn = this.state.turnNumber + this.state.players.length + 1;
        limits.ginjiGlobalMonth = monthNo + 10;
        limits.ginjiPlayer[p.idx] = monthNo + 12;
        limits.rareBeatMonth = monthNo + 2;
        var blocked = false;
        var blockedBy = null;
        var stolen = 0;

        if (this._playerHasHeroAt(p.idx, 'mito')) {
          blocked = true;
          blockedBy = 'hero_mito';
        } else {
          for (var hc = 0; hc < p.cards.length; hc++) {
            if (p.cards[hc] && p.cards[hc].id === 'hechhara') {
              blocked = true;
              blockedBy = 'hechhara';
              break;
            }
          }
          if (!blocked) {
            for (var ci = 0; ci < p.cards.length; ci++) {
              if (p.cards[ci] && p.cards[ci].id === 'pato') {
                p.cards.splice(ci, 1);
                this._syncPlayerFlags(p);
                blocked = true;
                blockedBy = 'pato';
                break;
              }
            }
          }
        }

        if (!blocked) {
          stolen = Math.floor(p.money * rate);
          p.money -= stolen;
          if (p.stats) p.stats.ginjiLost = (p.stats.ginjiLost || 0) + stolen;
        } else {
          if (p.stats) p.stats.ginjiBlocked = (p.stats.ginjiBlocked || 0) + 1;
        }

        ginjiEvent = {
          type: 'ginji',
          playerIdx: p.idx,
          playerName: p.name,
          disguise: disguise,
          isTwoStage: true,
          introText: disguise.introText || (node.name + 'の名物売り「社長さん、いいお土産がありますよ！」'),
          revealText: disguise.revealText || '「……って、おい！！お前『スリの銀次』だろーー！！」',
          blocked: blocked,
          blockedBy: blockedBy,
          stolen: stolen
        };
        events.push(ginjiEvent);
      }
    }

    // Hermit Milestone Check
    var hermitEvent = this.checkHermitMilestone ? this.checkHermitMilestone(p.idx) : null;
    if (hermitEvent) events.push(hermitEvent);

    // 4. Deficit & Phase Selection
    var needSell = p.money < 0 && p.properties.length > 0;
    var deficit = p.money < 0 ? Math.abs(p.money) : 0;

    if (needSell) {
      this.state.phase = 'selling';
    } else if (specialStationPrompt) {
      this.state.phase = 'station_modal';
    } else if (!specialHandled && node.type === 'card_shop' && shopCards && shopCards.length > 0) {
      this.state.phase = 'card_shop';
    } else if (!specialHandled && node.type === 'property' && stationOptions) {
      this.state.phase = 'station_modal';
    } else if (!specialHandled && node.type === 'airport' && airportOptions && airportOptions.length > 0) {
      this.state.phase = 'station_modal';
    } else {
      this.state.phase = 'idle';
    }

    return {
      node: node,
      nodeType: node.type,
      effectiveType: effectiveType,
      events: events,
      roulette: roulette,
      goalReached: goalReached,
      goalEvent: goalEvent,
      bombyAttachEvent: bombyAttachEvent,
      ginjiEvent: ginjiEvent,
      hermitEvent: hermitEvent,
      specialStationPrompt: specialStationPrompt,
      stationOptions: stationOptions,
      shopCards: shopCards,
      airportOptions: airportOptions,
      needSell: needSell,
      deficit: deficit
    };
  };

  Engine.prototype._consumeGuardCard = function (player, cardId) {
    if (!player || !Array.isArray(player.cards)) return null;
    for (var i = 0; i < player.cards.length; i++) {
      if (player.cards[i] && player.cards[i].id === cardId) {
        var removed = this._removeCardByUid(player, player.cards[i].uid);
        this._syncPlayerFlags(player);
        return removed;
      }
    }
    return null;
  };

  Engine.prototype._checkHeroOnMonopoly = function (playerIdx, nodeId, prevMono) {
    var newMono = this.getStationMonopolyOwner(nodeId);
    var monopolyAchieved = newMono === playerIdx && prevMono !== playerIdx;
    var heroRecruited = null;
    var heroEntranceEvent = null;
    if (monopolyAchieved) {
      if (nodeId === 'kagoshima' && this.state && this.state.oidon && this.state.oidon.holderIdx < 0 &&
          monthNumber(this.state) >= eventLimiter(this.state).oidonMonth) {
        welcomeOidon(this.state, playerIdx);
      }
      var content = getContent();
      var h = content.HEROES_BY_STATION && content.HEROES_BY_STATION[nodeId];
      if (h) {
        var mp = this.state && this.state.players && this.state.players[playerIdx];
        if (mp) {
          if (!Array.isArray(mp.heroes)) mp.heroes = [];
          if (mp.heroes.indexOf(nodeId) === -1) mp.heroes.push(nodeId);
          if (!mp.activeHeroId) mp.activeHeroId = h.id || nodeId;
        }
        heroRecruited = h;
        heroEntranceEvent = {
          type: 'char_entrance',
          charId: h.id || ('hero_' + nodeId),
          heroId: h.id || null,
          stationId: nodeId,
          name: h.name,
          role: 'hero',
          targetIdx: playerIdx,
          quote: h.quote || (h.name + ' が仲間になった！')
        };
      }
    }
    return {
      monopolyAchieved: monopolyAchieved,
      heroRecruited: heroRecruited,
      heroEntranceEvent: heroEntranceEvent
    };
  };

  Engine.prototype.setActiveHero = function (playerIdx, heroIdOrStationId) {
    if (!this.state || !this.state.players[playerIdx]) return { ok: false, reason: 'プレイヤーが見つかりません' };
    var p = this.state.players[playerIdx];
    var owned = Array.isArray(p.heroes) ? p.heroes : [];
    if (!heroIdOrStationId) {
      p.activeHeroId = null;
      return { ok: true, activeHeroId: null };
    }
    var content = getContent();
    var byStation = content.HEROES_BY_STATION || {};
    var byId = content.HEROES_BY_ID || {};
    var matchedId = null;
    for (var i = 0; i < owned.length; i++) {
      var stId = owned[i];
      var h = byStation[stId] || byId[stId];
      if (stId === heroIdOrStationId || (h && h.id === heroIdOrStationId)) {
        matchedId = (h && h.id) || stId;
        break;
      }
    }
    if (!matchedId) return { ok: false, reason: 'その歴史ヒーローは仲間になっていません' };
    p.activeHeroId = matchedId;
    return { ok: true, activeHeroId: matchedId };
  };

  Engine.prototype.sellCardAtStation = function (playerIdx, cardUid) {
    if (!this.state) return { ok: false, reason: 'ゲームが開始されていません' };
    var p = this.state.players[playerIdx];
    if (!p || !Array.isArray(p.cards)) return { ok: false, reason: 'プレイヤーが見つかりません' };
    var found = null;
    for (var i = 0; i < p.cards.length; i++) {
      if (p.cards[i] && p.cards[i].uid === cardUid) {
        found = p.cards[i];
        break;
      }
    }
    if (!found) return { ok: false, reason: 'カードが見つかりません' };
    var def = getCardDef(found);
    if (!def) return { ok: false, reason: '不明なカードです' };
    if (def.isDevil || def.category === 'devil' || def.unsellable || def.sellPrice === 0) {
      return { ok: false, reason: 'このカードは売却できません' };
    }
    var basePrice = typeof def.sellPrice === 'number' && def.sellPrice > 0
      ? def.sellPrice
      : Math.max(100, Math.round((def.price || 200) * 0.5));
    this._removeCardByUid(p, cardUid);
    p.money += basePrice;
    this._syncPlayerFlags(p);
    return {
      ok: true,
      cardId: def.id,
      cardName: def.name,
      sellPrice: basePrice,
      amount: basePrice,
      remainingMoney: p.money
    };
  };

  Engine.prototype.buyProperty = function (playerIdx, propId) {
    if (!this.state) return { ok: false, reason: 'ゲームが開始されていません', error: 'ゲームが開始されていません' };
    var p = this.state.players[playerIdx];
    var entry = getPropIndex()[propId];
    if (!p || !entry) return { ok: false, reason: '物件が見つかりません', error: '物件が見つかりません' };
    if (this.state.propertyOwners[propId]) {
      var ownedErr = 'すでに他社長または自分が所有しています';
      return { ok: false, reason: ownedErr, error: ownedErr };
    }

    var safePropPrice = (typeof entry.prop.price === 'number' && isFinite(entry.prop.price) && entry.prop.price > 0)
      ? entry.prop.price
      : 1000;
    var disc = this.getEffectiveBuyPrice(playerIdx, safePropPrice);
    if (p.money < disc.price) {
      return { ok: false, reason: '持ち金が足りません', error: '持ち金が足りません' };
    }

    p.money -= disc.price;
    consumeDiscount(p, disc);
    this._syncPlayerFlags(p);
    this.state.propertyOwners[propId] = { ownerIdx: playerIdx, level: 1 };

    var prevMono = this.getStationMonopolyOwner(entry.nodeId);
    this._recomputeMonopoliesAndOwnership();
    var monoInfo = this._checkHeroOnMonopoly(playerIdx, entry.nodeId, prevMono);

    return {
      ok: true,
      propId: propId,
      propName: entry.prop.name,
      propertyName: entry.prop.name,
      nodeId: entry.nodeId,
      nodeName: entry.node.name,
      cost: disc.price,
      discountCardUsed: disc.discountName,
      level: 1,
      monopolyAchieved: monoInfo.monopolyAchieved,
      heroRecruited: monoInfo.heroRecruited,
      heroEntranceEvent: monoInfo.heroEntranceEvent,
      remainingMoney: p.money
    };
  };

  Engine.prototype.upgradeProperty = function () {
    return { ok:false, reason:'物件は購入後に増資できません。' };
  };

  Engine.prototype.sellProperty = function (playerIdx, propId) {
    if (!this.state) return { ok: false, reason: 'ゲームが開始されていません', error: 'ゲームが開始されていません' };
    var p = this.state.players[playerIdx];
    var entry = getPropIndex()[propId];
    var own = this.state.propertyOwners[propId];
    if (!p || !entry || !own) return { ok: false, reason: '物件が見つかりません', error: '物件が見つかりません' };
    if (own.ownerIdx !== playerIdx) {
      return { ok: false, reason: '他社の物件は売却できません', error: '他社の物件は売却できません' };
    }

    var refund = this.getPropertySellPrice(propId);
    delete this.state.propertyOwners[propId];
    p.money += refund;
    this._recomputeMonopoliesAndOwnership();

    var needMoreSale = p.money < 0 && p.properties.length > 0;
    if (!needMoreSale && this.state.phase === 'selling') {
      this.state.phase = 'idle';
    }

    return {
      ok: true,
      propId: propId,
      propName: entry.prop.name,
      propertyName: entry.prop.name,
      refund: refund,
      gain: refund,
      remainingMoney: p.money,
      needMoreSale: needMoreSale
    };
  };

  Engine.prototype.buyCardFromShop = function (playerIdx, cardId, replaceUidOpt, forcedUidOpt) {
    if (!this.state) return { ok: false, reason: 'ゲームが開始されていません', error: 'ゲームが開始されていません' };
    var p = this.state.players[playerIdx];
    var def = getCardDef(cardId);
    if (!p || !def) return { ok: false, reason: 'カードが見つかりません', error: 'カードが見つかりません' };

    // A retried purchase must not consume money or discard a second card.
    if (typeof forcedUidOpt === 'string' && forcedUidOpt.trim()) {
      var requestedUid = forcedUidOpt.trim();
      var bank = this.state.cardBank && this.state.cardBank[playerIdx] || [];
      if (p.cards.concat(bank).some(function (card) { return card.uid === requestedUid; })) {
        return { ok: false, reason: '購入済みのカードです。' };
      }
    }
    var cost = Math.max(0, Number(def.price) || 0);
    if (p.money < cost) return { ok: false, reason: '持ち金が足りません', error: '持ち金が足りません' };

    var maxCards = this._getMaxCards();
    if (p.cards.length >= maxCards) {
      if (!replaceUidOpt) {
        var fullMsg = 'カードがいっぱいです（入れ替えるカードを選んでください）';
        return { ok: false, overflow: true, reason: fullMsg, error: fullMsg };
      }
      var targetCard = null;
      for (var i = 0; i < p.cards.length; i++) {
        if (p.cards[i].uid === replaceUidOpt) {
          targetCard = p.cards[i];
          break;
        }
      }
      var tDef = getCardDef(targetCard);
      if (!targetCard || (tDef && (tDef.isDevil || tDef.keepable === false))) {
        var badRep = 'そのカードは入れ替えられません';
        return { ok: false, reason: badRep, error: badRep };
      }
      this._removeCardByUid(p, replaceUidOpt);
    }

    p.money -= cost;
    var inst = createCardInstance(def.id, forcedUidOpt);
    inst.source = 'カード売り場';
    p.cards.push(inst);
    this._syncPlayerFlags(p);

    return {
      ok: true,
      card: inst,
      def: def,
      cost: cost,
      remainingMoney: p.money
    };
  };

  Engine.prototype.discardCard = function (playerIdx, cardUid) {
    if (!this.state) return { ok: false, reason: 'ゲームが開始されていません', error: 'ゲームが開始されていません' };
    var p = this.state.players[playerIdx];
    if (!p) return { ok: false, reason: 'プレイヤーが見つかりません', error: 'プレイヤーが見つかりません' };
    var found = null;
    for (var i = 0; i < p.cards.length; i++) {
      if (p.cards[i].uid === cardUid) {
        found = p.cards[i];
        break;
      }
    }
    if (!found) return { ok: false, reason: 'カードが見つかりません', error: 'カードが見つかりません' };
    var def = getCardDef(found);
    if (def && (def.isDevil || def.keepable === false)) {
      var noDrop = 'デビル系カードは捨てられません！おはらいカードが必要です。';
      return { ok: false, reason: noDrop, error: noDrop };
    }
    var removed = this._removeCardByUid(p, cardUid);
    return { ok: true, removed: removed, def: def };
  };

  Engine.prototype._checkBombyLandingTransfer = function (playerIdx, destNodeId) {
    if (!this.state || !this.state.bomby || this.state.bomby.holderIdx !== playerIdx) return null;
    var p = this.state.players[playerIdx];
    if (!p || !destNodeId) return null;
    for (var i = 0; i < this.state.players.length; i++) {
      if (i === playerIdx) continue;
      var other = this.state.players[i];
      if (!other || other.nodeId !== destNodeId) continue;
      this.state.bomby.holderIdx = other.idx;
      this.state.bomby.turnsHeld = 0;
      return {
        fromIdx: playerIdx,
        toIdx: other.idx,
        fromName: p.name,
        toName: other.name,
        form: this.state.bomby.form || 'normal'
      };
    }
    return null;
  };

  Engine.prototype.flyToAirport = function (playerIdx, destNodeId) {
    if (!this.state) return { ok: false, reason: 'ゲームが開始されていません', error: 'ゲームが開始されていません' };
    var p = this.state.players[playerIdx];
    var lookup = getMapLookup();
    var dest = lookup.byId[destNodeId];
    if (!p || !dest || dest.type !== 'airport') {
      return { ok: false, reason: '有効な空港駅ではありません', error: '有効な空港駅ではありません' };
    }
    var fromNodeId = p.nodeId;
    var fee = 0;
    p.prevNodeId = null;
    p.nodeId = destNodeId;
    this.state.phase = 'idle';
    var bombyTransfer = this._checkBombyLandingTransfer(playerIdx, destNodeId);
    return {
      ok: true,
      fromNodeId: fromNodeId,
      toNodeId: destNodeId,
      destName: dest.name,
      fee: fee,
      bombyTransfer: bombyTransfer
    };
  };

  function isRouteCard(def) {
    // Only multi-dice rail-walking cards need >= 6 reachable rail steps;
    // warp/jump/teleport/bukken_tobi/ginga_tetsudo/ashibumi/special must work even near dead ends or unchi.
    return !!(def && def.category === 'move' && (def.diceCount || 0) > 1);
  }

  Engine.prototype.canUseCard = function (playerIdx, cardUid) {
    if (!this.state) return { ok: false, reason: 'ゲームが開始されていません', error: 'ゲームが開始されていません' };
    var p = this.state.players[playerIdx];
    if (!p) return { ok: false, reason: 'プレイヤーが見つかりません', error: 'プレイヤーが見つかりません' };
    var card = null;
    for (var i = 0; i < p.cards.length; i++) {
      if (p.cards[i].uid === cardUid) {
        card = p.cards[i];
        break;
      }
    }
    if (!card) return { ok: false, reason: 'カードが見つかりません', error: 'カードが見つかりません' };
    var def = getCardDef(card);
    if (!def) return { ok: false, reason: '不明なカードです', error: '不明なカードです' };

    if (def.isDevil) {
      var devilMsg = 'デビルカードは自分から使えません（おはらいカードで消去できます）。';
      return { ok: false, passive: true, reason: devilMsg, error: devilMsg };
    }
    if (p.zone === 'bombiras' && def.id !== 'bombiras_escape_card') {
      var bombMsg = 'ボンビラス星ではカードを使えません！';
      return { ok: false, reason: bombMsg, error: bombMsg };
    }
    if (def.passive && def.id !== 'tora') {
      var passMsg = 'このカードは所持しているだけで自動的に効果を発揮します。';
      return { ok: false, passive: true, reason: passMsg, error: passMsg };
    }
    if (isRouteCard(def) && this.getTurnMovementLimit(playerIdx) < 6) {
      var routeMsg = '通行止めや行き止まりで進めるマスが少ないため、この移動カードは使えません。';
      return { ok: false, reason: routeMsg, error: routeMsg };
    }
    if (def.id === 'special' && this.getTurnMovementLimit(playerIdx) < 1) {
      var specMsg = '周囲が通行止めで進めるマスがないため、スペシャルカードは使えません。';
      return { ok: false, reason: specMsg, error: specMsg };
    }
    if (def.category === 'move' && p.gyuhoTurns > 0 && def.id !== 'ashibumi') {
      var gyuMsg = '牛歩状態のため移動カードは使えません。';
      return { ok: false, reason: gyuMsg, error: gyuMsg };
    }
    if (this.state.phase === 'station_modal') {
      var stationBlockedIds = {
        bukken_tobi: true,
        bukken_tobi_shuyu: true,
        buttobi: true,
        buttobi_shuyu: true,
        hoshi_tobi: true,
        kita_he: true,
        kin_buttobi: true,
        teleport: true,
        card_bank: true,
        summit: true,
        ginga_tetsudo: true,
        bombiras_escape_card: true
      };
      if (def.category === 'move' || def.category === 'jump' || stationBlockedIds[def.id]) {
        var stBlockMsg = '物件駅での買い物中は移動・ワープ系カードは使えません。';
        return { ok: false, reason: stBlockMsg, error: stBlockMsg };
      }
    }
    if (p.buffs && p.buffs.oidonRollPending) {
      return { ok: false, reason: 'おいどんの追加サイコロを先に振ってください。' };
    }
    var cardDiscount = { platinum: 0.1, gold_card: 0.5, silver_card: 0.7 }[def.id];
    if (cardDiscount && p.propertyDiscount > 0 && p.propertyDiscount <= cardDiscount) {
      return { ok: false, reason: '同じか、よりお得な物件割引が適用済みです。' };
    }
    if (def.id === 'dokusen_ouen') {
      var station = getMapLookup().byId[p.nodeId];
      var owners = this.state.propertyOwners;
      var available = station && (station.properties || []).some(function (prop) {
        return !owners[prop.id] && Math.round(prop.price * 0.5) <= p.money;
      });
      if (!available) return { ok: false, reason: '現在の駅に半額で買える未購入物件がありません。' };
    }
    if (def.id === 'dubbing') {
      var hasCopyTarget = false;
      for (var di = 0; di < p.cards.length; di++) {
        var dc = p.cards[di];
        if (!dc || dc.uid === cardUid) continue;
        var dcDef = getCardDef(dc);
        if (!dcDef || (!dcDef.isDevil && dcDef.category !== 'devil' && dcDef.keepable !== false)) {
          hasCopyTarget = true;
          break;
        }
      }
      if (!hasCopyTarget) {
        var dubMsg = 'ダビングできる他のカードがありません。';
        return { ok: false, reason: dubMsg, error: dubMsg };
      }
    }
    return {
      ok: true,
      def: def,
      needsTarget: def.targetType === 'player' || def.targetType === 'station' || def.targetType === 'unchi_tile' || def.id === 'special' || def.id === 'dubbing',
      targetType: def.id === 'special' ? 'dice_value' : (def.id === 'dubbing' ? 'own_card' : def.targetType)
    };
  };

  Engine.prototype.getWarpCandidatesForCard = function (cardId, playerIdx) {
    if (!this.state) return [];
    var p = this.state.players && this.state.players[playerIdx];
    var curId = p ? p.nodeId : null;
    var goalId = this.state.goalNodeId || null;
    var lookup = getMapLookup();
    if (cardId === 'hoshi_tobi') {
      var shops = [];
      for (var hi = 0; hi < lookup.nodes.length; hi++) {
        var hn = lookup.nodes[hi];
        if (!hn || hn.id === curId || hn.region === 'galaxy' || hn.region === 'bombiras') continue;
        if (hn.type === 'card_shop' || hn.type === 'nice_card') {
          shops.push({
            id: hn.id,
            nodeId: hn.id,
            name: hn.name || hn.id,
            region: hn.region || '',
            distToGoal: this.getShortestDistance(hn.id, goalId)
          });
        }
      }
      shops.sort(function (a, b) {
        return (isFinite(a.distToGoal) ? a.distToGoal : 9999) - (isFinite(b.distToGoal) ? b.distToGoal : 9999);
      });
      return shops;
    }

    if (cardId === 'bukken_tobi' || cardId === 'bukken_tobi_shuyu') {
      var allProps = (Array.isArray(lookup.propertyNodes) && lookup.propertyNodes.length > 0)
        ? lookup.propertyNodes
        : lookup.nodes.filter(function (n) { return n && n.type === 'property'; });
      var goalDists = this.getDistances(goalId);
      var unchis = this.state.unchis || {};
      var seed = 2166136261;
      var key = [cardId, this.state.turnNumber, this.state.turnStepSeed, playerIdx, curId, goalId].join(':');
      for (var k = 0; k < key.length; k++) seed = Math.imul(seed ^ key.charCodeAt(k), 16777619);
      function next() {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
      }

      var pool = [];
      var destination = null;
      for (var pi = 0; pi < allProps.length; pi++) {
        var node = allProps[pi];
        if (!node || node.id === curId || node.region === 'galaxy' || node.region === 'bombiras' ||
            unchis[node.id] > 0 || !(goalDists[node.id] <= 60)) continue;
        var isGoal = node.id === goalId;
        var entry = {
          id: node.id,
          nodeId: node.id,
          name: node.name || node.id,
          region: node.region || '',
          isGoal: isGoal,
          distToGoal: goalDists[node.id]
        };
        if (isGoal) destination = entry;
        else pool.push(entry);
      }
      var includeGoal = destination && next() < 0.10;
      var count = 6 + Math.floor(next() * 3) - (includeGoal ? 1 : 0);
      for (var n = pool.length - 1; n > 0; n--) {
        var j = Math.floor(next() * (n + 1));
        var temp = pool[n];
        pool[n] = pool[j];
        pool[j] = temp;
      }
      var result = pool.slice(0, count);
      if (includeGoal) result.push(destination);
      return result.sort(function (a, b) { return a.distToGoal - b.distToGoal; });
    }

    return [];
  };

  Engine.prototype._pickPropertyWarpTarget = function (cardId, playerIdx, nodeId) {
    var candidates = this.getWarpCandidatesForCard(cardId, playerIdx);
    return nodeId
      ? candidates.find(function (target) { return target.nodeId === nodeId; })
      : pickRandom(candidates);
  };

  Engine.prototype.useCard = function (playerIdx, cardUid, targetPayload) {
    if (!this.state) return { ok: false, reason: 'ゲームが開始されていません', error: 'ゲームが開始されていません' };
    var check = this.canUseCard(playerIdx, cardUid);
    if (!check.ok) return check;

    var p = this.state.players[playerIdx];
    var def = check.def;
    var payload = targetPayload || {};
    var lookup = getMapLookup();
    var events = [];
    var wasStationModal = this.state.phase === 'station_modal';

    var unchiTarget = null;
    if (def.id === 'unchi') {
      unchiTarget = this.getUnchiTargets().find(function (node) { return node.id === payload.nodeId; });
      if (!unchiTarget) return { ok: false, reason: UNCHI_PLACEMENT_ERROR };
    }

    var propertyWarp = null;
    if (def.id === 'bukken_tobi') {
      propertyWarp = this._pickPropertyWarpTarget(def.id, playerIdx, payload.nodeId);
      if (!propertyWarp) return { ok: false, reason: '移動できる物件駅を選んでください。' };
    }

    if (def.category === 'move') {
      var rollRes = this.rollDiceForCurrentPlayer(cardUid, payload.steps);
      if (!rollRes.ok) return rollRes;
      var stopRes = null;
      if (def.id === 'ashibumi') {
        stopRes = this.resolveStopOnNode(p.nodeId);
      }
      return {
        ok: true,
        effectType: def.id === 'ashibumi' ? 'ashibumi' : 'roll',
        cardId: def.id,
        cardName: def.name,
        rollResult: rollRes,
        stopResult: stopRes,
        events: stopRes ? stopRes.events : []
      };
    }

    this._removeCardByUid(p, cardUid);

    var self = this;
    function withStationRefresh(res) {
      if (wasStationModal && res && res.ok && res.effectType !== 'warp' && res.effectType !== 'open_card_bank') {
        self.state.phase = 'station_modal';
        res.stationOptions = self.getStationInfo(p.nodeId);
      }
      return res;
    }

    var cardResult = (function () {
    function warpAndResolve(destNodeId, effectLabel) {
      var fromId = p.nodeId;
      p.prevNodeId = null;
      p.nodeId = destNodeId;
      p.zone = 'earth';
      p.bombirasTurns = 0;
      var bombyTransfer = self._checkBombyLandingTransfer(p.idx, destNodeId);
      var stop = self.resolveStopOnNode(destNodeId);
      var destNode = lookup.byId[destNodeId];
      var destLabel = (global.Momo && global.Momo.Util && typeof global.Momo.Util.formatNodeName === 'function')
        ? global.Momo.Util.formatNodeName(destNode, destNodeId)
        : (destNode ? destNode.name : destNodeId);
      var msg = (effectLabel || def.name) + 'で ' + destLabel + ' へ移動しました！';
      if (bombyTransfer) {
        msg += ' さらに 貧乏神を ' + bombyTransfer.toName + '社長に なすりつけた！！';
      }
      return {
        ok: true,
        effectType: 'warp',
        cardId: def.id,
        cardName: def.name,
        fromNodeId: fromId,
        movedTo: destNodeId,
        movedToName: destLabel,
        destNodeId: destNodeId,
        destName: destLabel,
        bombyTransfer: bombyTransfer,
        stopResult: stop,
        message: msg,
        events: stop ? stop.events : []
      };
    }

    function pickOtherPlayerIdx() {
      if (typeof payload.targetIdx === 'number' && payload.targetIdx !== p.idx && self.state.players[payload.targetIdx]) {
        return payload.targetIdx;
      }
      var ranks = self.getPlayerRankings();
      for (var r = 0; r < ranks.length; r++) {
        if (ranks[r].idx !== p.idx) return ranks[r].idx;
      }
      return (p.idx + 1) % Math.max(1, self.state.players.length);
    }

    if (def.id === 'buttobi') {
      var dists = this.getDistances(p.nodeId);
      var far = [];
      for (var i = 0; i < lookup.nodes.length; i++) {
        var n = lookup.nodes[i];
        if (!n.isAirRoute && n.id !== p.nodeId && !(this.state.unchis[n.id] > 0) && (dists[n.id] || 0) >= 8) {
          far.push(n.id);
        }
      }
      if (far.length === 0) {
        for (var j = 0; j < lookup.nodes.length; j++) {
          if (!lookup.nodes[j].isAirRoute && lookup.nodes[j].id !== p.nodeId) far.push(lookup.nodes[j].id);
        }
      }
      return warpAndResolve(pickRandom(far) || p.nodeId, 'ぶっとび');
    }

    if (def.id === 'hoshi_tobi') {
      var shops = [];
      for (var hi = 0; hi < lookup.nodes.length; hi++) {
        var hn = lookup.nodes[hi];
        if ((hn.type === 'card_shop' || hn.type === 'nice_card') && hn.id !== p.nodeId) {
          shops.push(hn.id);
        }
      }
      var hDest = (payload.nodeId && shops.indexOf(payload.nodeId) !== -1) ? payload.nodeId : pickRandom(shops);
      return warpAndResolve(hDest || p.nodeId, '☆飛び');
    }

    if (propertyWarp) return warpAndResolve(propertyWarp.nodeId, '物件飛び');

    if (def.id === 'kita_he') {
      var curNode = lookup.byId[p.nodeId];
      var curZ = curNode ? curNode.z : 0;
      var north = [];
      for (var ki = 0; ki < lookup.nodes.length; ki++) {
        var kn = lookup.nodes[ki];
        if (!kn.isAirRoute && kn.id !== p.nodeId && kn.z < curZ - 2.0 && !(this.state.unchis[kn.id] > 0)) {
          north.push(kn.id);
        }
      }
      if (north.length === 0) {
        var sortedNorth = lookup.nodes.slice().sort(function (a, b) { return a.z - b.z; });
        for (var sn = 0; sn < Math.min(8, sortedNorth.length); sn++) {
          if (!sortedNorth[sn].isAirRoute && sortedNorth[sn].id !== p.nodeId) north.push(sortedNorth[sn].id);
        }
      }
      return warpAndResolve(pickRandom(north) || p.nodeId, '北へ！');
    }

    if (def.id === 'kin_buttobi') {
      var kDists = this.getDistances(p.nodeId);
      var nearPool = [];
      for (var kbi = 0; kbi < lookup.nodes.length; kbi++) {
        var kbn = lookup.nodes[kbi];
        var kd = kDists[kbn.id];
        if (!kbn.isAirRoute && kbn.id !== p.nodeId && !(this.state.unchis[kbn.id] > 0) && kd >= 3 && kd <= 10) {
          nearPool.push(kbn.id);
        }
      }
      if (nearPool.length === 0) {
        for (var fb = 0; fb < lookup.nodes.length; fb++) {
          if (!lookup.nodes[fb].isAirRoute && lookup.nodes[fb].id !== p.nodeId) nearPool.push(lookup.nodes[fb].id);
        }
      }
      return warpAndResolve(pickRandom(nearPool) || p.nodeId, '近距離ぶっとび');
    }

    if (def.id === 'teleport') {
      var tTargetIdx = pickOtherPlayerIdx();
      var tPlayer = this.state.players[tTargetIdx];
      var tDists = this.getDistances(tPlayer.nodeId);
      var adjChoices = [];
      for (var ti = 0; ti < lookup.nodes.length; ti++) {
        var tn = lookup.nodes[ti];
        var td = tDists[tn.id];
        if (!tn.isAirRoute && tn.id !== p.nodeId && !(this.state.unchis[tn.id] > 0) && td >= 1 && td <= 3) {
          adjChoices.push(tn.id);
        }
      }
      var tDest = pickRandom(adjChoices) || tPlayer.nodeId;
      return warpAndResolve(tDest, tPlayer.name + 'の近くへテレポート');
    }

    if (def.id === 'summit') {
      for (var si = 0; si < this.state.players.length; si++) {
        if (si !== p.idx) {
          this.state.players[si].nodeId = p.nodeId;
          this.state.players[si].prevNodeId = null;
          this.state.players[si].zone = p.zone || 'earth';
          this.state.players[si].bombirasTurns = p.zone === 'bombiras' ? p.bombirasTurns : 0;
        }
      }
      var curName = lookup.byId[p.nodeId] ? lookup.byId[p.nodeId].name : p.nodeId;
      return {
        ok: true,
        effectType: 'summit',
        cardId: def.id,
        cardName: def.name,
        message: '全社長が ' + curName + ' に緊急集合しました！',
        events: events
      };
    }

    if (def.id === 'san_mai') {
      if (!p.buffs) p.buffs = {};
      p.buffs.extraTurn = true;
      return {
        ok: true,
        effectType: 'buff',
        cardId: def.id,
        cardName: def.name,
        message: 'このターン終了後、もう1回自分のターンを行えます！',
        events: events
      };
    }

    if (def.id === 'tokuseirei') {
      var cleared = [];
      for (var tki = 0; tki < this.state.players.length; tki++) {
        if (this.state.players[tki].money < 0) {
          cleared.push(this.state.players[tki].name);
          this.state.players[tki].money = 0;
        }
      }
      return {
        ok: true,
        effectType: 'tokuseirei',
        cardId: def.id,
        cardName: def.name,
        clearedPlayers: cleared,
        message: cleared.length > 0
          ? ('徳政令発動！ ' + cleared.join('、') + ' の借金が帳消しになりました！')
          : '徳政令を発動しましたが、借金を抱えている社長はいませんでした。',
        events: events
      };
    }

    if (def.id === 'nottori') {
      var propIndex = getPropIndex();
      var chosenId = null;
      var targetOwnerIdx = -1;

      if (payload.propId && this.state.propertyOwners[payload.propId]) {
        var directOwn = this.state.propertyOwners[payload.propId];
        if (directOwn.ownerIdx !== p.idx) {
          chosenId = payload.propId;
          targetOwnerIdx = directOwn.ownerIdx;
        }
      }

      if (!chosenId && typeof payload.targetIdx === 'number' && payload.targetIdx !== p.idx && this.state.players[payload.targetIdx]) {
        var tOwned = this.getPlayerOwnedProperties(payload.targetIdx);
        var prefStation = payload.nodeId || p.nodeId;
        var atStation = [];
        for (var to = 0; to < tOwned.length; to++) {
          if (tOwned[to].stationId === prefStation) atStation.push(tOwned[to]);
        }
        var nCandPool = atStation.length > 0 ? atStation : tOwned;
        if (nCandPool.length > 0) {
          nCandPool.sort(function (a, b) {
            return (b.price * (b.level || 1)) - (a.price * (a.level || 1));
          });
          chosenId = nCandPool[0].id;
          targetOwnerIdx = payload.targetIdx;
        }
      } else if (!chosenId) {
        var stId = payload.nodeId || p.nodeId;
        var stNode = lookup.byId[stId];
        var rivalProps = [];
        if (stNode && Array.isArray(stNode.properties)) {
          for (var np = 0; np < stNode.properties.length; np++) {
            var pr = stNode.properties[np];
            var o = this.state.propertyOwners[pr.id];
            if (o && o.ownerIdx !== p.idx) rivalProps.push(pr);
          }
        }
        if (rivalProps.length > 0) {
          rivalProps.sort(function (a, b) { return b.price - a.price; });
          chosenId = rivalProps[0].id;
          targetOwnerIdx = this.state.propertyOwners[chosenId].ownerIdx;
        } else {
          var bestRivalPropId = null;
          var bestRivalVal = -1;
          var pKeys = Object.keys(this.state.propertyOwners || {});
          for (var pk = 0; pk < pKeys.length; pk++) {
            var pInfo = this.state.propertyOwners[pKeys[pk]];
            if (!pInfo || pInfo.ownerIdx === p.idx) continue;
            var pEnt = propIndex[pKeys[pk]];
            var val = pEnt && pEnt.prop ? pEnt.prop.price * (pInfo.level || 1) : 0;
            if (val > bestRivalVal) {
              bestRivalVal = val;
              bestRivalPropId = pKeys[pk];
            }
          }
          if (bestRivalPropId) {
            chosenId = bestRivalPropId;
            targetOwnerIdx = this.state.propertyOwners[chosenId].ownerIdx;
          }
        }
      }

      if (!chosenId || targetOwnerIdx < 0) {
        var emptyTargetName = (typeof payload.targetIdx === 'number' && this.state.players[payload.targetIdx])
          ? (this.state.players[payload.targetIdx].name + ' は')
          : '他社長は';
        return {
          ok: true,
          effectType: 'nottori',
          cardId: def.id,
          cardName: def.name,
          stolen: false,
          message: emptyTargetName + '乗っ取れる物件を持っていませんでした…',
          events: events
        };
      }

      var victimPlayer = this.state.players[targetOwnerIdx];
      if (this._consumeGuardCard(victimPlayer, 'bukken_guard')) {
        return {
          ok: true,
          effectType: 'blocked',
          blocked: true,
          blockedBy: 'bukken_guard',
          cardId: def.id,
          cardName: def.name,
          stolen: false,
          message: victimPlayer.name + ' の「物件ガードカード」が乗っ取りを防いだ！',
          events: events
        };
      }

      var stolenEntry = propIndex[chosenId];
      var stolenNodeId = stolenEntry ? stolenEntry.nodeId : null;
      var prevMono = stolenNodeId ? this.getStationMonopolyOwner(stolenNodeId) : null;
      this.state.propertyOwners[chosenId].ownerIdx = p.idx;
      this._recomputeMonopoliesAndOwnership();
      var monoInfo = stolenNodeId ? this._checkHeroOnMonopoly(p.idx, stolenNodeId, prevMono) : { monopolyAchieved: false };
      if (monoInfo.heroEntranceEvent) events.push(monoInfo.heroEntranceEvent);

      return {
        ok: true,
        effectType: 'nottori',
        cardId: def.id,
        cardName: def.name,
        stolen: true,
        propId: chosenId,
        propName: stolenEntry && stolenEntry.prop ? stolenEntry.prop.name : chosenId,
        nodeId: stolenNodeId,
        targetIdx: targetOwnerIdx,
        monopolyAchieved: monoInfo.monopolyAchieved,
        heroRecruited: monoInfo.heroRecruited,
        heroEntranceEvent: monoInfo.heroEntranceEvent,
        message: (victimPlayer ? victimPlayer.name : '他社') + ' から「' + (stolenEntry ? (stolenEntry.node.name + '・' + stolenEntry.prop.name) : chosenId) + '」を乗っ取りました！',
        events: events
      };
    }

    if (def.id === 'platinum' || def.id === 'gold_card' || def.id === 'silver_card') {
      var discMult = def.id === 'platinum' ? 0.1 : (def.id === 'gold_card' ? 0.5 : 0.7);
      var prevDisc = (typeof p.propertyDiscount === 'number' && p.propertyDiscount > 0 && p.propertyDiscount < 1)
        ? p.propertyDiscount
        : 1;
      if (discMult <= prevDisc) {
        p.propertyDiscount = discMult;
        p.propertyDiscountCard = def.id;
        p.propertyDiscountName = def.name;
      }
      this._syncPlayerFlags(p);
      var rateLabel = discMult === 0.1 ? '9割引（10分の1）' : (discMult === 0.5 ? '半額（5割引）' : '3割引');
      return {
        ok: true,
        effectType: 'discount',
        cardId: def.id,
        cardName: def.name,
        propertyDiscount: p.propertyDiscount,
        message: def.name + '発動！次の物件購入1回が' + rateLabel + 'になります！',
        events: events
      };
    }

    if (def.id === 'tada_bukken') {
      var curSt = lookup.byId[p.nodeId];
      var targetNode = null;
      var targetProp = null;
      if (curSt && Array.isArray(curSt.properties)) {
        var curUnowned = [];
        for (var cu = 0; cu < curSt.properties.length; cu++) {
          if (!this.state.propertyOwners[curSt.properties[cu].id]) curUnowned.push(curSt.properties[cu]);
        }
        if (curUnowned.length > 0) {
          curUnowned.sort(function (a, b) { return b.price - a.price; });
          targetNode = curSt;
          targetProp = curUnowned[0];
        }
      }
      if (!targetProp) {
        var allUnowned = [];
        for (var nu = 0; nu < lookup.nodes.length; nu++) {
          var nd = lookup.nodes[nu];
          if (!nd || !Array.isArray(nd.properties)) continue;
          for (var pu = 0; pu < nd.properties.length; pu++) {
            var prU = nd.properties[pu];
            if (!this.state.propertyOwners[prU.id]) {
              allUnowned.push({ node: nd, prop: prU });
            }
          }
        }
        if (allUnowned.length > 0) {
          allUnowned.sort(function (a, b) { return b.prop.price - a.prop.price; });
          var affordable = null;
          for (var af = 0; af < allUnowned.length; af++) {
            if (allUnowned[af].prop.price <= p.money) {
              affordable = allUnowned[af];
              break;
            }
          }
          var pickedFree = affordable || allUnowned[0];
          targetNode = pickedFree.node;
          targetProp = pickedFree.prop;
        }
      }
      if (!targetProp || !targetNode) {
        return {
          ok: true,
          effectType: 'tada_bukken',
          cardId: def.id,
          cardName: def.name,
          acquired: false,
          message: '獲得できる空き物件がありませんでした…',
          events: events
        };
      }
      var prevMonoFree = this.getStationMonopolyOwner(targetNode.id);
      this.state.propertyOwners[targetProp.id] = { ownerIdx: p.idx, level: 1 };
      this._recomputeMonopoliesAndOwnership();
      var freeMono = this._checkHeroOnMonopoly(p.idx, targetNode.id, prevMonoFree);
      if (freeMono.heroEntranceEvent) events.push(freeMono.heroEntranceEvent);
      return {
        ok: true,
        effectType: 'tada_bukken',
        cardId: def.id,
        cardName: def.name,
        acquired: true,
        propId: targetProp.id,
        propName: targetProp.name,
        nodeId: targetNode.id,
        nodeName: targetNode.name,
        monopolyAchieved: freeMono.monopolyAchieved,
        heroRecruited: freeMono.heroRecruited,
        heroEntranceEvent: freeMono.heroEntranceEvent,
        message: targetNode.name + ' の「' + targetProp.name + '」をタダ（0円）で獲得しました！',
        events: events
      };
    }

    if (def.id === 'zoushi') {
      var investment = this.getPlayerOwnedProperties(p.idx);
      var dividend = investment.reduce(function (sum, property) {
        return sum + Math.max(0, Math.round(property.price * (property.rate || 0)));
      }, 0);
      p.money += dividend;
      return {
        ok:true, effectType:'dividend', cardId:def.id, cardName:def.name, amount:dividend,
        message:dividend ? '所有物件から臨時配当 '+ getUtil().formatMoney(dividend) +' を受け取りました！' : '配当の対象となる所有物件がありません。', events:events
      };
    }

    if (def.id === 'rinji_kessan' || def.id === 'chika_koto') {
      var isChika = def.id === 'chika_koto';
      if (isChika) {
        if (!p.buffs) p.buffs = {};
        p.buffs.chikaBoost = (p.buffs.chikaBoost || 0) + 1;
      }
      var curAssets = this.getPlayerAssets(p.idx);
      var divMult = isChika ? 1.25 : 1.0;
      var minDiv = isChika ? 1500 : 1000;
      var divAmount = curAssets.annualIncome > 0
        ? Math.max(minDiv, roundToHundred(curAssets.annualIncome * divMult))
        : minDiv;
      p.money += divAmount;
      var dFmt = (getUtil().formatMoney) || function (m) { return m + '万円'; };
      return {
        ok: true,
        effectType: def.id,
        cardId: def.id,
        cardName: def.name,
        amount: divAmount,
        message: isChika
          ? ('地価高騰！所有物件の収益力アップ＆臨時ボーナス ' + dFmt(divAmount) + ' を獲得！')
          : ('臨時決算！所有物件の合計収益に応じた ' + dFmt(divAmount) + ' を獲得しました！'),
        events: events
      };
    }

    if (def.id === 'dokusen_ouen') {
      var dSt = lookup.byId[p.nodeId];
      var unownedHere = [];
      if (dSt && Array.isArray(dSt.properties)) {
        for (var du = 0; du < dSt.properties.length; du++) {
          if (!this.state.propertyOwners[dSt.properties[du].id]) {
            unownedHere.push(dSt.properties[du]);
          }
        }
      }
      if (unownedHere.length === 0) {
        return {
          ok: true,
          effectType: 'dokusen_ouen',
          cardId: def.id,
          cardName: def.name,
          boughtCount: 0,
          boughtProps: [],
          message: (dSt ? dSt.name : '現在駅') + ' には購入できる空き物件がありませんでした。',
          events: events
        };
      }
      unownedHere.sort(function (a, b) { return b.price - a.price; });
      var prevMonoD = this.getStationMonopolyOwner(dSt.id);
      var boughtProps = [];
      for (var dp = 0; dp < unownedHere.length && boughtProps.length < 2; dp++) {
        var dPr = unownedHere[dp];
        var halfCost = Math.max(0, Math.round(dPr.price * 0.5));
        if (p.money >= halfCost) {
          p.money -= halfCost;
          this.state.propertyOwners[dPr.id] = { ownerIdx: p.idx, level: 1 };
          boughtProps.push({ propId: dPr.id, propName: dPr.name, cost: halfCost });
        }
      }
      if (boughtProps.length === 0) {
        return {
          ok: true,
          effectType: 'dokusen_ouen',
          cardId: def.id,
          cardName: def.name,
          boughtCount: 0,
          boughtProps: [],
          message: dSt.name + ' の未購入物件を半額で買う持ち金が足りませんでした。',
          events: events
        };
      }
      this._recomputeMonopoliesAndOwnership();
      var dMono = this._checkHeroOnMonopoly(p.idx, dSt.id, prevMonoD);
      if (dMono.heroEntranceEvent) events.push(dMono.heroEntranceEvent);
      var bNames = boughtProps.map(function (b) { return b.propName; }).join('・');
      return {
        ok: true,
        effectType: 'dokusen_ouen',
        cardId: def.id,
        cardName: def.name,
        boughtCount: boughtProps.length,
        boughtProps: boughtProps,
        monopolyAchieved: dMono.monopolyAchieved,
        heroRecruited: dMono.heroRecruited,
        heroEntranceEvent: dMono.heroEntranceEvent,
        message: dSt.name + ' で「' + bNames + '」を半額購入しました！',
        events: events
      };
    }

    if (def.id === 'takane_baikyaku') {
      var sellCandidates = this.getPlayerOwnedProperties(p.idx);
      var chosenSell = null;
      if (payload.propId) {
        for (var scc = 0; scc < sellCandidates.length; scc++) {
          if (sellCandidates[scc].id === payload.propId) {
            chosenSell = sellCandidates[scc];
            break;
          }
        }
      }
      if (!chosenSell && sellCandidates.length > 0) {
        sellCandidates.sort(function (a, b) {
          return (b.price * (b.level || 1)) - (a.price * (a.level || 1));
        });
        chosenSell = sellCandidates[0];
      }
      if (!chosenSell || !this.state.propertyOwners[chosenSell.id]) {
        return {
          ok: true,
          effectType: 'takane_baikyaku',
          cardId: def.id,
          cardName: def.name,
          sold: false,
          amount: 0,
          message: '高値売却できる所持物件がありませんでした。',
          events: events
        };
      }
      var ownSell = this.state.propertyOwners[chosenSell.id];
      var highSalePrice = Math.max(100, Math.round(chosenSell.price * (ownSell.level || 1) * 1.5));
      delete this.state.propertyOwners[chosenSell.id];
      p.money += highSalePrice;
      this._recomputeMonopoliesAndOwnership();
      var tFmt = (getUtil().formatMoney) || function (m) { return m + '万円'; };
      return {
        ok: true,
        effectType: 'takane_baikyaku',
        cardId: def.id,
        cardName: def.name,
        sold: true,
        propId: chosenSell.id,
        propName: chosenSell.name,
        amount: highSalePrice,
        message: chosenSell.stationName + ' の「' + chosenSell.name + '」を定価の1.5倍（' + tFmt(highSalePrice) + '）で売却しました！',
        events: events
      };
    }

    if (def.id === 'godatsu') {
      var gIdx = pickOtherPlayerIdx();
      var gTarget = this.state.players[gIdx];
      if (this._playerHasHeroAt(gIdx, 'kofu') && Math.random() < 0.45) {
        return {
          ok: true,
          effectType: 'blocked',
          cardId: def.id,
          cardName: def.name,
          message: gTarget.name + ' の武田信玄が風林火山で強奪を防いだ！',
          events: events
        };
      }
      if (this._consumeGuardCard(gTarget, 'bukken_guard')) {
        return {
          ok: true,
          effectType: 'blocked',
          blocked: true,
          blockedBy: 'bukken_guard',
          cardId: def.id,
          cardName: def.name,
          message: gTarget.name + ' の「物件ガードカード」が強奪を防いだ！',
          events: events
        };
      }
      if (gTarget.properties.length === 0) {
        return {
          ok: true,
          effectType: 'godatsu',
          cardId: def.id,
          cardName: def.name,
          message: gTarget.name + ' は奪える物件を持っていませんでした！',
          events: events
        };
      }
      var stealPropId = pickRandom(gTarget.properties);
      var sEntry = getPropIndex()[stealPropId];
      this.state.propertyOwners[stealPropId].ownerIdx = p.idx;
      this._recomputeMonopoliesAndOwnership();
      return {
        ok: true,
        effectType: 'godatsu',
        cardId: def.id,
        cardName: def.name,
        message: gTarget.name + ' から「' + (sEntry ? sEntry.prop.name : stealPropId) + '」を強奪しました！',
        events: events
      };
    }

    if (def.id === 'ittouchi') {
      var propIdx = getPropIndex();
      var maxRivalPrice = 0;
      var oKeys = Object.keys(this.state.propertyOwners);
      for (var ok = 0; ok < oKeys.length; ok++) {
        var oInfo = this.state.propertyOwners[oKeys[ok]];
        if (oInfo && oInfo.ownerIdx !== p.idx && propIdx[oKeys[ok]]) {
          var val = propIdx[oKeys[ok]].prop.price * (oInfo.level || 1);
          if (val > maxRivalPrice) maxRivalPrice = val;
        }
      }
      var award = Math.max(5000, maxRivalPrice + 1000);
      p.money += award;
      var util = getUtil();
      var fmt = typeof util.formatMoney === 'function' ? util.formatMoney : function (m) { return m + '万円'; };
      return {
        ok: true,
        effectType: 'ittouchi',
        cardId: def.id,
        cardName: def.name,
        amount: award,
        message: '一頭地を抜く！他社最高物件を上回る ' + fmt(award) + ' を獲得しました！',
        events: events
      };
    }

    if (def.id === 'rinji') {
      var rYear = this.state.currentYear || 1;
      var rAmount = roundToHundred((2500 + rYear * 1500) * (0.85 + Math.random() * 0.45));
      p.money += rAmount;
      var uFmt = (getUtil().formatMoney) || function (m) { return m + '万円'; };
      return {
        ok: true,
        effectType: 'rinji',
        cardId: def.id,
        cardName: def.name,
        amount: rAmount,
        message: '臨時収入！ ' + uFmt(rAmount) + ' を獲得しました！',
        events: events
      };
    }

    if (def.id === 'tora') {
      if (!p.buffs) p.buffs = {};
      p.buffs.tora = true;
      this._syncPlayerFlags(p);
      return {
        ok: true,
        effectType: 'buff',
        cardId: def.id,
        cardName: def.name,
        message: '虎につばさ発動！次の目的地到着ボーナスが2倍になります！',
        events: events
      };
    }

    if (def.id === 'dubbing') {
      var targetCardUid = payload.targetCardUid || payload.cardUidToCopy;
      var copySource = null;
      for (var dc = 0; dc < p.cards.length; dc++) {
        if (p.cards[dc].uid === targetCardUid) {
          copySource = p.cards[dc];
          break;
        }
      }
      if (!copySource && p.cards.length > 0) {
        var copyPool = p.cards.filter(function (c) {
          var cd = getCardDef(c);
          return !cd || (!cd.isDevil && cd.category !== 'devil' && cd.keepable !== false);
        });
        if (copyPool.length > 0) {
          copySource = copyPool.sort(function (a, b) {
            var da = getCardDef(a);
            var db = getCardDef(b);
            return ((db && db.rarity) || 0) - ((da && da.rarity) || 0);
          })[0];
        }
      }
      if (!copySource) {
        return { ok: true, effectType: 'dubbing', cardId: def.id, cardName: def.name, message: '複製できるカードがありませんでした。', events: events };
      }
      var dupRes = this._giveCard(p, copySource.id, false, 'ダビングカード');
      if (dupRes.ok && copySource.turnsLeft) dupRes.card.turnsLeft = copySource.turnsLeft;
      var cDef = getCardDef(copySource);
      return {
        ok: true,
        effectType: 'dubbing',
        cardId: def.id,
        cardName: def.name,
        duplicatedCard: dupRes.card,
        message: (cDef ? cDef.name : 'カード') + ' をダビングして増やしました！',
        events: events
      };
    }

    if (def.id === 'card_bank') {
      var bankShop = this._generateShopCards(true);
      this.state.phase = 'card_shop';
      return {
        ok: true,
        effectType: 'open_card_bank',
        cardId: def.id,
        cardName: def.name,
        shopCards: bankShop,
        message: '移動カードバンクがオープンしました！',
        events: events
      };
    }

    if (def.id === 'fukubukuro') {
      var count = 2 + Math.floor(Math.random() * 2);
      var gainedNames = [];
      for (var fi = 0; fi < count; fi++) {
        var rDef = this._pickCardWeighted(1, 5);
        if (rDef) {
          var fRes = this._giveCard(p, rDef.id, false, '福袋');
          if (fRes.ok) gainedNames.push(rDef.name);
        }
      }
      return {
        ok: true,
        effectType: 'fukubukuro',
        cardId: def.id,
        cardName: def.name,
        gainedCards: gainedNames,
        message: gainedNames.length > 0 ? ('福袋から ' + gainedNames.join('、') + ' が飛び出した！') : '福袋は空でした…（手持ちがいっぱいです）',
        events: events
      };
    }

    if (def.id === 'katanagari') {
      var kIdx = pickOtherPlayerIdx();
      var kTarget = this.state.players[kIdx];
      if (this._playerHasHeroAt(kIdx, 'kofu') && Math.random() < 0.45) {
        return {
          ok: true,
          effectType: 'blocked',
          cardId: def.id,
          cardName: def.name,
          message: kTarget.name + ' の武田信玄が刀狩りを跳ね返した！',
          events: events
        };
      }
      var stealPool = [];
      for (var kp = 0; kp < kTarget.cards.length; kp++) {
        var kd = getCardDef(kTarget.cards[kp]);
        if (!kd || !kd.isDevil) stealPool.push(kTarget.cards[kp]);
      }
      if (stealPool.length === 0) {
        return {
          ok: true,
          effectType: 'katanagari',
          cardId: def.id,
          cardName: def.name,
          message: kTarget.name + ' は奪えるカードを持っていませんでした！',
          events: events
        };
      }
      var stolenCard = pickRandom(stealPool);
      this._removeCardByUid(kTarget, stolenCard.uid);
      var scDef = getCardDef(stolenCard);
      // Transfer the physical card with its original UID, uses and remaining turns.
      stolenCard.source = '刀狩り';
      p.cards.push(stolenCard);
      this._syncPlayerFlags(p);
      return {
        ok: true,
        effectType: 'katanagari',
        cardId: def.id,
        cardName: def.name,
        message: kTarget.name + ' から「' + (scDef ? scDef.name : 'カード') + '」を奪い取りました！',
        events: events
      };
    }

    if (def.id === 'gosokkyu') {
      var gsIdx = pickOtherPlayerIdx();
      var gsTarget = this.state.players[gsIdx];
      if (this._playerHasHeroAt(gsIdx, 'kofu') && Math.random() < 0.45) {
        return {
          ok: true,
          effectType: 'blocked',
          cardId: def.id,
          cardName: def.name,
          message: gsTarget.name + ' の武田信玄が豪速球をキャッチして防いだ！',
          events: events
        };
      }
      var destroyCount = Math.min(gsTarget.cards.length, 1 + Math.floor(Math.random() * 2));
      var destroyed = [];
      for (var dci = 0; dci < destroyCount; dci++) {
        var nonDevil = [];
        for (var nd = 0; nd < gsTarget.cards.length; nd++) {
          var ndef = getCardDef(gsTarget.cards[nd]);
          if (!ndef || !ndef.isDevil) nonDevil.push(gsTarget.cards[nd]);
        }
        var pickC = nonDevil.length > 0 ? pickRandom(nonDevil) : pickRandom(gsTarget.cards);
        if (!pickC) break;
        this._removeCardByUid(gsTarget, pickC.uid);
        var pDef = getCardDef(pickC);
        destroyed.push(pDef ? pDef.name : 'カード');
      }
      return {
        ok: true,
        effectType: 'gosokkyu',
        cardId: def.id,
        cardName: def.name,
        message: destroyed.length > 0
          ? (gsTarget.name + ' の ' + destroyed.join('・') + ' を豪速球で粉砕！')
          : (gsTarget.name + ' には破壊するカードがありませんでした。'),
        events: events
      };
    }

    if (def.id === 'gyuho') {
      var gyIdx = pickOtherPlayerIdx();
      var gyTarget = this.state.players[gyIdx];
      gyTarget.gyuhoTurns = Math.max(gyTarget.gyuhoTurns || 0, 2);
      return {
        ok: true,
        effectType: 'gyuho',
        cardId: def.id,
        cardName: def.name,
        message: gyTarget.name + ' を2ターンのあいだ牛歩（1マス移動制限）にしました！',
        events: events
      };
    }

    if (def.id === 'tomin') {
      var tmIdx = pickOtherPlayerIdx();
      var tmTarget = this.state.players[tmIdx];
      var turns = 1 + Math.floor(Math.random() * 2);
      tmTarget.sleepTurns = Math.max(tmTarget.sleepTurns || 0, turns);
      return {
        ok: true,
        effectType: 'tomin',
        cardId: def.id,
        cardName: def.name,
        message: tmTarget.name + ' を ' + turns + ' ターン冬眠させました！',
        events: events
      };
    }

    if (def.id === 'unchi') {
      this.state.unchis[unchiTarget.id] = 3;
      return {
        ok: true,
        effectType: 'unchi',
        cardId: def.id,
        cardName: def.name,
        message: 'うんちが ぷよぷよ ぷよよんよーーーーン！\n「' + this.getUnchiTargetLabel(unchiTarget) + '」に 巨大な黄色いうんちが 出現した（3か月間通行止め）！',
        events: events
      };
    }

    if (def.id === 'vacuum') {
      var removedUnchiCount = Object.keys(this.state.unchis || {}).length;
      this.state.unchis = {};
      return {
        ok: true,
        effectType: 'vacuum',
        cardId: def.id,
        cardName: def.name,
        message: removedUnchiCount > 0
          ? ('全国のうんち ' + removedUnchiCount + ' 個をすべて吸い取りました！')
          : 'バキュームを発動しましたが、マップ上にうんちはありませんでした。',
        events: events
      };
    }

    if (def.id === 'shuyu_kinshi') {
      var skIdx = pickOtherPlayerIdx();
      var skTarget = this.state.players[skIdx];
      var removedShuyu = [];
      var remain = [];
      for (var sci = 0; sci < skTarget.cards.length; sci++) {
        var sc = skTarget.cards[sci];
        var scd = getCardDef(sc);
        if (scd && (scd.isShuyu || scd.id.indexOf('_shuyu') !== -1 || scd.id === 'rikyu' || scd.id === 'shinkansen_pass')) {
          removedShuyu.push(scd.name);
        } else {
          remain.push(sc);
        }
      }
      skTarget.cards = remain;
      this._syncPlayerFlags(skTarget);
      return {
        ok: true,
        effectType: 'shuyu_kinshi',
        cardId: def.id,
        cardName: def.name,
        message: removedShuyu.length > 0
          ? (skTarget.name + ' の周遊系カード（' + removedShuyu.join('・') + '）を消滅させました！')
          : (skTarget.name + ' は周遊系カードを持っていませんでした。'),
        events: events
      };
    }

    if (def.id === 'saikai') {
      var ranks = this.getPlayerRankings();
      var top = ranks[0];
      var last = ranks[ranks.length - 1];
      var topP = this.state.players[top.idx];
      var lastP = this.state.players[last.idx];
      var shift = 0;
      if (topP.idx !== lastP.idx && topP.money > 0) {
        shift = Math.min(30000, Math.max(2000, Math.round(topP.money * 0.25)));
        topP.money -= shift;
      }
      var aid = shift + 5000;
      lastP.money += aid;
      var sFmt = (getUtil().formatMoney) || function (m) { return m + '万円'; };
      return {
        ok: true,
        effectType: 'saikai',
        cardId: def.id,
        cardName: def.name,
        message: '最下位の ' + lastP.name + ' に逆転支援金 ' + sFmt(aid) + ' が贈られました！',
        events: events
      };
    }

    if (def.id === 'oharai') {
      var clean = [];
      var exorcised = [];
      for (var oc = 0; oc < p.cards.length; oc++) {
        var oCard = p.cards[oc];
        var oDef = getCardDef(oCard);
        if (oDef && oDef.isDevil) {
          exorcised.push(oDef.name);
        } else {
          clean.push(oCard);
        }
      }
      p.cards = clean;
      p.gyuhoTurns = 0;
      p.sleepTurns = 0;
      this._syncPlayerFlags(p);
      return {
        ok: true,
        effectType: 'oharai',
        cardId: def.id,
        cardName: def.name,
        message: exorcised.length > 0
          ? ('おはらい成功！ ' + exorcised.join('・') + ' をすべて浄化しました！')
          : 'お清め完了！状態異常がすべてスッキリ回復しました！',
        events: events
      };
    }

    if (def.id === 'zekkocho') {
      var zrCard = this.activateZekkocho(p.idx, false);
      var zTurns = zrCard && zrCard.turns ? zrCard.turns : 3;
      return {
        ok: true,
        effectType: 'zekkocho',
        cardId: def.id,
        cardName: def.name,
        turns: zTurns,
        message: '絶好調状態に突入！' + zTurns + 'ターン目までに終了！（サイコロ3個＆青マス収入3倍）',
        events: events
      };
    }

    return {
      ok: true,
      effectType: 'generic',
      cardId: def.id,
      cardName: def.name,
      message: def.name + ' を使用しました！',
      events: events
    };
    }).call(this);
    return withStationRefresh(cardResult);
  };

  Engine.prototype._runBombyEndTurn = function (p) {
    this._ensureSwitchState && this._ensureSwitchState();
    var bomby = this.state.bomby;
    if (!bomby || bomby.holderIdx !== p.idx) return null;

    var content = getContent();
    var bombies = content.BOMBIES || {};
    var formDef = bombies[bomby.form] || bombies.normal || { id: 'normal', name: '貧乏神', actions: [] };
    bomby.turnsHeld = (bomby.turnsHeld || 0) + 1;

    if (this._playerHasHeroAt(p.idx, 'okayama') && Math.random() < 0.28) {
      return {
        form: bomby.form,
        formDef: formDef,
        blocked: true,
        text: '吉備津彦・桃太郎のきびだんごパワーで ' + formDef.name + ' の悪行を防いだ！',
        amountLost: 0,
        transformedTo: null,
        entranceEvent: null
      };
    }

    var transformedTo = null;
    var transformedDef = null;
    var entranceEvent = null;
    if (bomby.turnsHeld >= 2 && Math.random() < 0.065) {
      var prevForm = bomby.form;
      var nextForm = 'normal';
      var EVOLVED_FORMS_LEGACY = ['mini', 'pokon', 'big', 'king', 'destroy'];
      if (prevForm === 'normal') {
        nextForm = EVOLVED_FORMS_LEGACY[Math.floor(Math.random() * EVOLVED_FORMS_LEGACY.length)];
      } else {
        nextForm = Math.random() < 0.75 ? 'normal' : EVOLVED_FORMS_LEGACY[Math.floor(Math.random() * EVOLVED_FORMS_LEGACY.length)];
      }
      if (nextForm !== prevForm) {
        bomby.form = nextForm;
        bomby.turnsHeld = 0;
        eventLimiter(this.state).bombyTransformMonth = monthNumber(this.state) + 7;
        eventLimiter(this.state).rareBeatMonth = monthNumber(this.state) + 2;
        transformedTo = nextForm;
        transformedDef = bombies[nextForm] || null;
        formDef = transformedDef || formDef;
        entranceEvent = {
          type: 'char_entrance',
          charId: 'bomby_' + nextForm,
          name: formDef.name,
          role: 'bomby_transform',
          targetIdx: p.idx,
          quote: (formDef && formDef.transformQuote) || (formDef.name + ' に変身した！')
        };
      }
    }

    var action = pickRandom(formDef.actions || []) || { id: 'noop', text: '貧乏神はおとなしくしていた。', type: 'noop' };
    var year = this.state.currentYear || 1;
    var modeMult = this.state.mode === 'battle3' ? 1.4 : 1.0;
    var scale = (1 + (year - 1) * 0.3) * modeMult;
    var amountLost = 0;
    var detail = '';
    var lookup = getMapLookup();
    var propIdx = getPropIndex();

    switch (action.type) {
      case 'lose_money_tiny':
        amountLost = roundToHundred((200 + Math.random() * 300) * scale);
        p.money -= amountLost;
        break;
      case 'lose_money_small':
        amountLost = roundToHundred((500 + Math.random() * 700) * scale);
        p.money -= amountLost;
        break;
      case 'lose_money':
        amountLost = roundToHundred((1200 + Math.random() * 1500) * scale);
        p.money -= amountLost;
        break;
      case 'lose_money_big':
        amountLost = roundToHundred((3500 + Math.random() * 4500) * scale);
        p.money -= amountLost;
        break;
      case 'lose_money_huge':
        amountLost = roundToHundred((9000 + Math.random() * 12000) * scale);
        p.money -= amountLost;
        break;
      case 'sell_property':
        if (p.properties.length > 0) {
          var spId = pickRandom(p.properties);
          var sRes = this.sellProperty(p.idx, spId);
          detail = sRes && sRes.propName ? ('（' + sRes.propName + ' を半値で売却）') : '';
        } else {
          amountLost = roundToHundred(1500 * scale);
          p.money -= amountLost;
        }
        break;
      case 'sell_property_multi':
        if (p.properties.length > 0) {
          var sellCnt = Math.min(p.properties.length, 1 + Math.floor(Math.random() * 2));
          var soldNames = [];
          for (var si = 0; si < sellCnt; si++) {
            if (p.properties.length === 0) break;
            var pOne = pickRandom(p.properties);
            var sr = this.sellProperty(p.idx, pOne);
            if (sr && sr.propName) soldNames.push(sr.propName);
          }
          detail = soldNames.length > 0 ? ('（' + soldNames.join('・') + ' を売却）') : '';
        } else {
          amountLost = roundToHundred(10000 * scale);
          p.money -= amountLost;
        }
        break;
      case 'destroy_property':
        if (p.properties.length > 0) {
          var dpId = pickRandom(p.properties);
          var dpEntry = propIdx[dpId];
          delete this.state.propertyOwners[dpId];
          this._recomputeMonopoliesAndOwnership();
          detail = dpEntry ? ('（' + dpEntry.prop.name + ' が吹き飛んだ！）') : '';
        } else {
          amountLost = roundToHundred(2000 * scale);
          p.money -= amountLost;
        }
        break;
      case 'destroy_nearby_properties':
        var nearProps = [];
        var checkIds = [p.nodeId].concat(lookup.adj[p.nodeId] || []);
        for (var ci = 0; ci < checkIds.length; ci++) {
          var cn = lookup.byId[checkIds[ci]];
          if (!cn || !Array.isArray(cn.properties)) continue;
          for (var cp = 0; cp < cn.properties.length; cp++) {
            var cprop = cn.properties[cp];
            if (this.state.propertyOwners[cprop.id]) nearProps.push(cprop);
          }
        }
        if (nearProps.length > 0) {
          var targetP = pickRandom(nearProps);
          delete this.state.propertyOwners[targetP.id];
          this._recomputeMonopoliesAndOwnership();
          detail = '（' + targetP.name + ' が破壊された！）';
        } else if (p.properties.length > 0) {
          var fallId = pickRandom(p.properties);
          var fallEntry = propIdx[fallId];
          delete this.state.propertyOwners[fallId];
          this._recomputeMonopoliesAndOwnership();
          detail = fallEntry ? ('（' + fallEntry.prop.name + ' が破壊された！）') : '';
        } else {
          amountLost = roundToHundred(8000 * scale);
          p.money -= amountLost;
        }
        break;
      case 'add_devil':
        this._giveCard(p, Math.random() < 0.5 ? 'mini_devil' : 'devil', true, '貧乏神');
        break;
      case 'replace_devil':
        this._giveCard(p, 'devil', true, '貧乏神');
        break;
      case 'add_king_devil':
        this._giveCard(p, 'king_devil', true, '貧乏神');
        break;
      case 'lose_card':
        if (p.cards.length > 0) {
          var rc = pickRandom(p.cards);
          var rcDef = getCardDef(rc);
          this._removeCardByUid(p, rc.uid);
          detail = rcDef ? ('（' + rcDef.name + ' を失った）') : '';
        }
        break;
      case 'lose_cards_multi':
        var lostNames = [];
        var remCnt = Math.min(p.cards.length, 1 + Math.floor(Math.random() * 2));
        for (var li = 0; li < remCnt; li++) {
          if (p.cards.length === 0) break;
          var lc = pickRandom(p.cards);
          var lcDef = getCardDef(lc);
          this._removeCardByUid(p, lc.uid);
          if (lcDef) lostNames.push(lcDef.name);
        }
        detail = lostNames.length > 0 ? ('（' + lostNames.join('・') + ' を失った）') : '';
        break;
      case 'force_warp':
        var dists = this.getDistances(this.state.goalNodeId);
        var farList = [];
        for (var wi = 0; wi < lookup.nodes.length; wi++) {
          var wn = lookup.nodes[wi];
          if (!wn.isAirRoute && wn.id !== p.nodeId && (dists[wn.id] || 0) >= 12) farList.push(wn);
        }
        var destW = pickRandom(farList) || pickRandom(lookup.nodes);
        if (destW) {
          p.nodeId = destW.id;
          p.prevNodeId = null;
          detail = '（' + destW.name + ' へ吹き飛ばされた！）';
        }
        break;
      case 'drop_unchi':
        detail = '（' + this._dropBombyUnchi(3) + '）';
        break;
      case 'noop':
      default:
        break;
    }

    return {
      form: formDef.id,
      formDef: formDef,
      blocked: false,
      actionType: action.type,
      text: action.text + detail,
      amountLost: amountLost,
      transformedTo: transformedTo,
      transformedDef: transformedDef,
      entranceEvent: entranceEvent
    };
  };

  // 所持者の手番終了ごとに1回。入出金を済ませた後に期限・進化を判定する。
  Engine.prototype._runPassiveCards = function (p) {
    this._ensureSwitchState();
    if (!p || !Array.isArray(p.cards)) return [];
    var year = this.state.currentYear || 1;
    var results = [], removed = [], purge = [];
    var lucky = p.zekkochoTurns > 0 || (p.buffs && p.buffs.chouZekkochoTurns > 0);
    p.cards.forEach(function (card) {
      var def = getCardDef(card);
      if (!def) return;
      if (lucky && (def.isDevil || def.category === 'devil')) {
        purge.push(def.name);
        removed.push(card);
        return;
      }
      if (!def.durationTurns) return;
      ensureCardTimer(card);
      var amount;
      switch (card.id) {
        case 'angel': amount = 300 + year * 150 + Math.random() * 200; break;
        case 'michael': amount = 2800 + year * 900; break;
        case 'mini_devil': amount = -(200 + year * 100); break;
        case 'devil': amount = -(500 + year * 250); break;
        case 'king_devil': amount = -(2000 + year * 800); break;
        default: return;
      }
      amount = Math.sign(amount) * roundToHundred(Math.abs(amount));
      p.money += amount;
      var effect = {
        type: card.id, cardName: def.name, playerIdx: p.idx, amount: amount, uid: card.uid,
        text: amount > 0 ? '天から贈り物が届いた！' : '持ち金を奪われた！'
      };
      card.turnsLeft--;
      if (!card.turnsLeft) {
        removed.push(card);
        effect.expired = true;
        effect.text += '　' + def.name + 'は役目を終えて消えた。';
      } else if (def.evolvesTo && Math.random() < def.evolutionChance) {
        var next = getCardDef(def.evolvesTo);
        card.id = next.id;
        card.source = def.name + 'から進化';
        card.turnsLeft = next.durationTurns;
        card.usesLeft = next.uses || 1;
        effect.evolution = { from: def.name, to: next.name, turns: card.turnsLeft, good: !!next.isAngel };
        effect.text += '　次の手番から' + next.name + 'が' + card.turnsLeft + '回発動！';
      } else {
        effect.text += '　あと' + card.turnsLeft + '回。';
      }
      results.push(effect);
    });
    if (removed.length) p.cards = p.cards.filter(function (card) { return removed.indexOf(card) < 0; });
    if (purge.length) results.push({ type: 'zekkocho_purge', playerIdx: p.idx,
      text: '絶好調の黄金オーラで【' + purge.join('・') + '】が消滅した！' });
    this._syncPlayerFlags(p);
    return results;
  };

  Engine.prototype._runHeroesEndTurn = function (p) {
    if (!p || !p.heroes || p.heroes.length === 0) return [];
    var content = getContent();
    var heroesByStation = content.HEROES_BY_STATION || {};
    var util = getUtil();
    var shuf = typeof util.shuffle === 'function' ? util.shuffle : function (a) { return a.slice(); };
    var limits = eventLimiter(this.state), monthNo = monthNumber(this.state);
    var activeHeroes = [];
    for (var ah = 0; ah < p.heroes.length; ah++) {
      var aId = typeof p.heroes[ah] === 'string' ? p.heroes[ah] : (p.heroes[ah] && p.heroes[ah].stationId);
      // Shibusawa Eiichi (saitama) grants passive +5% property yield in getPlayerAnnualBreakdown instead of spamming every turn
      if (aId && aId !== 'saitama' && heroesByStation[aId]) {
        activeHeroes.push(aId);
      }
    }
    if (activeHeroes.length === 0) return [];
    if (monthNo < (limits.heroMonth[p.idx] || 0) || Math.random() >= Math.min(0.12, activeHeroes.length * 0.04)) return [];
    var candidates = shuf(activeHeroes);
    var results = [];
    var year = this.state.currentYear || 1;
    var month = this.state.currentMonth || 4;
    var lookup = getMapLookup();

    for (var i = 0; i < candidates.length; i++) {
      var stId = candidates[i];
      var hero = heroesByStation[stId];
      if (!hero) continue;
      limits.heroMonth[p.idx] = monthNo + 4;

      var msg = hero.quote || (hero.name + ' が力を貸してくれた！');
      var amount = 0;

      if (hero.effectType === 'card_gift' || hero.effectType === 'bonus_money_card' || hero.effectType === 'reveal_or_bonus' || hero.effectType === 'card_trade_gift' || hero.effectType === 'aggressive_buff') {
        var giftDef = this._pickCardWeighted(2, 4);
        var gRes = giftDef ? this._giveCard(p, giftDef.id, false, hero.name) : { ok: false };
        if (gRes.ok) {
          msg = hero.name + ' から「' + giftDef.name + '」を授かりました！';
        } else {
          amount = roundToHundred(1200 + year * 500);
          p.money += amount;
          msg = hero.name + ' が特別軍資金を届けてくれた！';
        }
      } else if (hero.effectType === 'heal_debuff') {
        var removedDevil = false;
        for (var ci = p.cards.length - 1; ci >= 0; ci--) {
          var cd = getCardDef(p.cards[ci]);
          if (cd && cd.isDevil) {
            p.cards.splice(ci, 1);
            removedDevil = true;
          }
        }
        this._syncPlayerFlags(p);
        p.gyuhoTurns = 0;
        p.sleepTurns = 0;
        if (removedDevil) {
          msg = hero.name + ' がデビルの災いを浄化してくれました！';
        } else {
          amount = roundToHundred(1000 + year * 300);
          p.money += amount;
          msg = hero.name + ' のご縁で開運の臨時収入！';
        }
      } else if (hero.effectType === 'warp_near_goal') {
        var dists = this.getDistances(this.state.goalNodeId);
        var curD = dists[p.nodeId] || 0;
        if (curD > 8) {
          var nearGoal = [];
          for (var ni = 0; ni < lookup.nodes.length; ni++) {
            var candN = lookup.nodes[ni];
            var nd = dists[candN.id];
            if (!candN.isAirRoute && nd >= 1 && nd <= 3) nearGoal.push(candN);
          }
          var destN = pickRandom(nearGoal);
          if (destN) {
            p.nodeId = destN.id;
            p.prevNodeId = null;
            msg = hero.name + ' の八艘飛び！目的地近くの ' + destN.name + ' へ案内してくれた！';
          }
        } else {
          amount = roundToHundred(1000 + year * 300);
          p.money += amount;
        }
      } else if (hero.effectType === 'attack_rival_property') {
        var rivalProperties = [];
        var ownership = this.state.propertyOwners;
        Object.keys(ownership).forEach(function (pid) {
          var prop = getPropIndex()[pid];
          if (ownership[pid].ownerIdx !== p.idx && prop && !prop.prop.isMomotaroLand) rivalProperties.push(prop);
        });
        var captured = pickRandom(rivalProperties);
        if (captured) {
          ownership[captured.prop.id] = { ownerIdx: p.idx, level: 1 };
          this._recomputeMonopoliesAndOwnership();
          msg = hero.name + ' が他社長の物件「' + captured.prop.name + '」を奪ってくれた！';
        } else {
          amount = roundToHundred(1000 + year * 450);
          p.money += amount;
          msg = hero.name + ' が軍資金を届けてくれた！';
        }
      } else if (hero.effectType === 'winter_income') {
        var isWinter = month === 12 || month === 1 || month === 2 || month === 3;
        amount = roundToHundred((isWinter ? 2200 : 1000) + year * 400);
        p.money += amount;
        msg = hero.name + ' が' + (isWinter ? '冬の特別支援金' : '応援資金') + 'を届けてくれた！';
      } else if (hero.effectType === 'rival_money_shift') {
        var ranks = this.getPlayerRankings();
        var topRival = null;
        for (var r = 0; r < ranks.length; r++) {
          if (ranks[r].idx !== p.idx && ranks[r].money > 1000) {
            topRival = this.state.players[ranks[r].idx];
            break;
          }
        }
        if (topRival) {
          amount = roundToHundred(Math.min(3000, topRival.money * 0.1));
          topRival.money -= amount;
          p.money += amount;
          msg = hero.name + ' が ' + topRival.name + ' から義の資金を分け与えてくれた！';
        } else {
          amount = 1000;
          p.money += amount;
        }
      } else if (stId === 'kagoshima') {
        if (this.state.oidon && this.state.oidon.holderIdx < 0 && monthNo >= limits.oidonMonth) {
          welcomeOidon(this.state, p.idx);
          msg = hero.name + ' がおいどんを呼んでくれた！今月からおいどんが手伝うでごわす！';
        } else {
          amount = roundToHundred(1000 + year * 450);
          p.money += amount;
          msg = hero.name + ' が特別収益を届けてくれた！';
        }
      } else {
        amount = roundToHundred(1000 + year * 450);
        p.money += amount;
        msg = hero.name + ' が特別収益を届けてくれた！';
      }

      var heroEntranceEvent = {
        type: 'char_entrance',
        charId: hero.id || ('hero_' + stId),
        heroId: hero.id || null,
        stationId: stId,
        name: hero.name,
        role: 'hero',
        targetIdx: p.idx,
        quote: hero.quote || msg
      };

      results.push({
        type: 'hero',
        hero: hero,
        playerIdx: p.idx,
        amount: amount,
        text: msg,
        entranceEvent: heroEntranceEvent
      });
      break;
    }
    return results;
  };

  Engine.prototype._runKaijuEndTurn = function (p) {
    if (!p || (p.zone && p.zone !== 'earth')) return null;
    var content = getContent();
    var kaijuByStation = content.KAIJU_BY_STATION || {};
    var limits = eventLimiter(this.state), monthNo = monthNumber(this.state);
    if (this.state.currentYear < 2 || monthNo < limits.kaijuMonth || Math.random() >= 0.02) return null;
    var distances = this.getDistances(p.nodeId);
    var ranks = this.getPlayerRankings(), lastIdx = ranks.length > 1 ? ranks[ranks.length - 1].idx : -1;
    var nearby = Object.keys(kaijuByStation).filter(function(id){
      var k = kaijuByStation[id];
      return distances[id] <= 2 && (k.good || lastIdx !== p.idx) && monthNo >= (limits.kaijuById[k.id] || 0);
    });
    if (!nearby.length) return null;
    var kaiju = kaijuByStation[pickRandom(nearby)];
    limits.kaijuMonth = monthNo + 5;
    limits.kaijuById[kaiju.id] = monthNo + 25;
    if (p.stats) p.stats.kaijuCount = (p.stats.kaijuCount || 0) + 1;

    var year = this.state.currentYear || 1;
    var amount = 0;
    var msg = kaiju.quote || (kaiju.name + ' が現れた！');

    if (kaiju.good) {
      if (kaiju.effectType === 'heal_and_money') {
        for (var i = p.cards.length - 1; i >= 0; i--) {
          var cd = getCardDef(p.cards[i]);
          if (cd && cd.isDevil) p.cards.splice(i, 1);
        }
        this._syncPlayerFlags(p);
      }
      if (kaiju.effectType === 'bonus_money_or_card' || kaiju.effectType === 'fresh_card_or_money') {
        var cDef = this._pickCardWeighted(2, 4);
        var res = cDef ? this._giveCard(p, cDef.id, false, kaiju.name) : { ok: false };
        if (res.ok) {
          msg = kaiju.name + ' から「' + cDef.name + '」をもらった！';
        } else {
          amount = roundToHundred(1200 + year * 400);
          p.money += amount;
        }
      } else {
        amount = roundToHundred(1200 + year * 450);
        p.money += amount;
      }
    } else {
      if (this._consumeGuardCard(p, 'bukken_guard')) {
        return {
          type: 'kaiju',
          kaiju: kaiju,
          playerIdx: p.idx,
          amount: 0,
          blocked: true,
          blockedBy: 'bukken_guard',
          text: p.name + ' の「物件ガードカード」が ' + kaiju.name + ' の被害を防いだ！'
        };
      }
      amount = -roundToHundred(800 + year * 350);
      p.money += amount;
      if (kaiju.effectType === 'discard_or_delay' && p.cards.length > 0 && Math.random() < 0.5) {
        var rc = pickRandom(p.cards);
        this._removeCardByUid(p, rc.uid);
      }
    }

    return {
      type: 'kaiju',
      kaiju: kaiju,
      playerIdx: p.idx,
      amount: amount,
      text: msg
    };
  };

  Engine.prototype._runMonthlyRandomEvent = function (month) {
    var content = getContent();
    var se = content.SEASONAL_EVENTS || {};
    var monthDef = this._getSeasonMonthDef(month);
    var pool = [];
    var rList = Array.isArray(se.RANDOM_EVENTS) ? se.RANDOM_EVENTS : [];
    for (var i = 0; i < rList.length; i++) {
      if (rList[i].season === 'any' || rList[i].season === monthDef.season) {
        pool.push(rList[i]);
      }
    }
    if (!pool.length || Math.random() >= 0.03) return null;

    var evt = pickRandom(pool);
    var year = this.state.currentYear || 1;
    var fmtNum = (global.Momo && global.Momo.Util && typeof global.Momo.Util.formatMoney === 'function')
      ? global.Momo.Util.formatMoney
      : function (v) { return v + '万円'; };
    if (evt.type === 'all_bonus') {
      var bAmt = roundToHundred(1000 + year * 500);
      for (var p = 0; p < this.state.players.length; p++) {
        this.state.players[p].money += bAmt;
      }
      return { type: 'seasonal', event: evt, amount: bAmt, text: evt.desc + '\n【影響】全社長に臨時収入 +' + fmtNum(bAmt) };
    }
    if (evt.type === 'all_card') {
      var cDef = this._pickCardWeighted(1, 3);
      if (!cDef) return null;
      var recipients = [];
      var fullBags = [];
      for (var pc = 0; pc < this.state.players.length; pc++) {
        var recipient = this.state.players[pc];
        var granted = this._giveCard(recipient, cDef.id, false, '季節イベント');
        if (granted.ok) recipients.push(recipient.name + '社長');
        else if (granted.overflow) fullBags.push(recipient.name + '社長');
      }
      if (!recipients.length) return null;
      var giftText = '【影響】' + recipients.join('・') + 'に「' + cDef.name + '」を1枚支給';
      if (fullBags.length) giftText += '\nカード袋が満杯のため見送り：' + fullBags.join('・');
      return { type: 'seasonal', event: evt, cardName: cDef.name, text: evt.desc + '\n' + giftText };
    }
    if (evt.type === 'minor_cost') {
      var cost = roundToHundred(500 + year * 200);
      for (var mc = 0; mc < this.state.players.length; mc++) {
        this.state.players[mc].money -= cost;
      }
      return { type: 'seasonal', event: evt, amount: -cost, text: evt.desc + '\n【影響】全社長の所持金 -' + fmtNum(cost) };
    }
    if (evt.type === 'category_bonus') {
      var propIdx = getPropIndex();
      var owners = this.state.propertyOwners || {};
      var cats = evt.categories || [];
      var oKeys = Object.keys(owners);
      var catBonuses = {};
      for (var ok = 0; ok < oKeys.length; ok++) {
        var entry = propIdx[oKeys[ok]];
        if (entry && cats.indexOf(entry.prop.category) !== -1) {
          var own = owners[oKeys[ok]];
          var bonus = roundToHundred(entry.prop.price * entry.prop.rate * (own.level || 1) * 0.5);
          if (bonus > 0 && this.state.players[own.ownerIdx]) {
            this.state.players[own.ownerIdx].money += bonus;
            catBonuses[own.ownerIdx] = (catBonuses[own.ownerIdx] || 0) + bonus;
          }
        }
      }
      var catList = Object.keys(catBonuses).map(function (k) {
        var plC = this.state.players[Number(k)];
        return (plC ? plC.name : '') + '社長 +' + fmtNum(catBonuses[k]);
      }, this);
      if (!catList.length) return null;
      var catImpact = '【影響】' + cats.join('・') + '系物件の臨時配当（' + catList.join(' / ') + '）';
      return { type: 'seasonal', event: evt, text: evt.desc + '\n' + catImpact };
    }
    return null;
  };

  Engine.prototype._runLastPlaceAidEvent = function () {
    if (!this.state || !Array.isArray(this.state.players) || this.state.players.length < 2) return null;
    var ranks = this.getPlayerRankings();
    var top = ranks[0];
    var last = ranks[ranks.length - 1];
    if (!top || !last || top.idx === last.idx) return null;
    var gap = top.totalAssets - last.totalAssets;
    if (this.state.currentYear < 2 || gap < Math.max(30000, this.state.currentYear * 15000) || last.money >= 0 || Math.random() >= 0.035) return null;

    var lastPlayer = this.state.players[last.idx];
    if (!lastPlayer) return null;
    var aidAmount = clamp(roundToHundred(Math.max(3000, gap * 0.18)), 3000, 30000);
    lastPlayer.money += aidAmount;
    var fmt = (getUtil().formatMoney) || function (m) { return m + '万円'; };
    return {
      type: 'aid_money',
      sceneType: 'hero_cutin',
      charId: lastPlayer.charId || 'momotaro',
      playerIdx: lastPlayer.idx,
      playerName: lastPlayer.name,
      amount: aidAmount,
      title: '臨時ニュース！ 援助金のお知らせ',
      badge: '最下位救済ニュース',
      text: '「' + lastPlayer.name + '社長さんが大きく離されているため、特別援助金 ' + fmt(aidAmount) + ' が贈られました！逆転を狙いましょう！」'
    };
  };

  Engine.prototype._recordMonthlySnapshot = function (monthLabel, monthNum, overrideTotalsByIdx) {
    if (!this.state || !Array.isArray(this.state.players)) return;
    if (!Array.isArray(this.state.yearlyHistory)) this.state.yearlyHistory = [];
    var assetsArr = [];
    for (var i = 0; i < this.state.players.length; i++) {
      var p = this.state.players[i];
      if (!Array.isArray(p.monthlyAssets)) p.monthlyAssets = [];
      var val = (overrideTotalsByIdx && typeof overrideTotalsByIdx[i] === 'number')
        ? overrideTotalsByIdx[i]
        : this.getPlayerAssets(i).totalAssets;
      p.monthlyAssets.push(val);
      assetsArr.push(val);
    }
    this.state.yearlyHistory.push({
      label: monthLabel,
      month: monthNum,
      year: this.state.currentYear,
      assets: assetsArr
    });
  };

  Engine.prototype.endTurn = function () {
    if (!this.state) return null;
    var p = this.getCurrentPlayer();
    if (!p) return null;

    var events = [];
    this.state.stepHistory = [];

    if (p.sleepTurns > 0) p.sleepTurns -= 1;
    var passiveResults = this._runPassiveCards(p);
    if (p.zekkochoTurns > 0) p.zekkochoTurns -= 1;
    if (p.gyuhoTurns > 0) p.gyuhoTurns -= 1;
    for (var pr = 0; pr < passiveResults.length; pr++) {
      events.push(passiveResults[pr]);
    }

    var entrance = this._advanceBombyForm(p);
    var bombyResult = this._runBombyEndTurn(p, entrance);
    if (entrance) events.push(entrance);
    if (bombyResult) {
      events.push({ type: 'bomby', playerIdx: p.idx, result: bombyResult });
    }

    var heroResults = this._runHeroesEndTurn(p);
    for (var hr = 0; hr < heroResults.length; hr++) {
      if (heroResults[hr] && heroResults[hr].entranceEvent) {
        events.push(heroResults[hr].entranceEvent);
      }
      events.push(heroResults[hr]);
    }

    var kaijuResult = this._runKaijuEndTurn(p);
    if (kaijuResult) {
      events.push(kaijuResult);
    }

    var oidonResult = this._runOidonEndTurn(p);
    if (oidonResult) {
      if (oidonResult.entranceEvent) {
        events.push(oidonResult.entranceEvent);
      }
      events.push(oidonResult);
    }

    if (p.buffs && p.buffs.extraTurn) {
      p.buffs.extraTurn = false;
      this.state.turnNumber += 1;
      this.state.phase = 'idle';
      this._syncAllPlayerFlags();
        return {
        bombyResult: bombyResult,
        passiveResults: passiveResults,
        heroResults: heroResults,
        kaijuResult: kaijuResult,
        oidonResult: oidonResult,
        seasonalEvent: null,
        monthAdvanced: false,
        needSettlement: false,
        settlementData: null,
        gameOver: false,
        nextPlayerIdx: p.idx,
        extraTurn: true,
        events: events
      };
    }

    var numPlayers = Math.max(1, this.state.players.length);
    var nextIdx = (this.state.currentPlayerIdx + 1) % numPlayers;
    this.state.currentPlayerIdx = nextIdx;
    this.state.turnNumber += 1;

    var monthAdvanced = false;
    var needSettlement = false;
    var settlementData = null;
    var seasonalEvent = null;
    var aidEvent = null;

    if (nextIdx === 0) {
      var uKeys = Object.keys(this.state.unchis || {});
      for (var uk = 0; uk < uKeys.length; uk++) {
        this.state.unchis[uKeys[uk]] -= 1;
        if (this.state.unchis[uKeys[uk]] <= 0) {
          delete this.state.unchis[uKeys[uk]];
        }
      }

      if (this.state.currentMonth === 3) {
        needSettlement = true;
        settlementData = this.computeSettlement();
        this.state.phase = 'settlement';
      } else {
        this._recordMonthlySnapshot(this.state.currentMonth + '月', this.state.currentMonth, null);
        var seq = getConfig().MONTH_SEQUENCE || [4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2, 3];
        var mIdx = seq.indexOf(this.state.currentMonth);
        this.state.currentMonth = seq[(mIdx + 1) % seq.length];
        monthAdvanced = true;
        this.state.phase = 'idle';
      }
    } else {
      this.state.phase = 'idle';
    }

    this._syncAllPlayerFlags();

    return {
      bombyResult: bombyResult,
      passiveResults: passiveResults,
      heroResults: heroResults,
      kaijuResult: kaijuResult,
      oidonResult: oidonResult,
      seasonalEvent: seasonalEvent,
      aidEvent: aidEvent,
      monthAdvanced: monthAdvanced,
      needSettlement: needSettlement,
      settlementData: settlementData,
      gameOver: false,
      nextPlayerIdx: nextIdx,
      extraTurn: false,
      events: events
    };
  };

  Engine.prototype.computeSettlement = function () {
    this._ensureSwitchState && this._ensureSwitchState();
    if (!this.state) return null;
    var raw = [];
    for (var i = 0; i < this.state.players.length; i++) {
      var p = this.state.players[i];
      var assets = this.getPlayerAssets(i);
      var prevHist = (Array.isArray(p.assetHistory) && p.assetHistory.length > 0)
        ? p.assetHistory[p.assetHistory.length - 1]
        : null;
      var previousRank = prevHist ? prevHist.rank : (i + 1);
      var moneyAfter = assets.money + assets.annualIncome;
      var totalAssetsAfter = moneyAfter + assets.propertyValue;

      raw.push({
        idx: i,
        name: p.name,
        color: p.color,
        colorName: p.colorName,
        charId: p.charId,
        isHuman: p.isHuman,
        moneyBefore: assets.money,
        annualIncome: assets.annualIncome,
        moneyAfter: moneyAfter,
        cash: moneyAfter,
        propertyCount: assets.propertyCount,
        propertyValue: assets.propertyValue,
        monopolyCount: assets.monopolyCount,
        totalAssets: totalAssetsAfter,
        previousRank: previousRank
      });
    }

    raw.sort(function (a, b) {
      if (b.totalAssets !== a.totalAssets) return b.totalAssets - a.totalAssets;
      if (b.moneyAfter !== a.moneyAfter) return b.moneyAfter - a.moneyAfter;
      return a.idx - b.idx;
    });

    for (var r = 0; r < raw.length; r++) {
      raw[r].rank = r + 1;
      raw[r].rankDelta = raw[r].previousRank - raw[r].rank;
    }

    var postTotalsByIdx = {};
    for (var pt = 0; pt < raw.length; pt++) {
      postTotalsByIdx[raw[pt].idx] = raw[pt].totalAssets;
    }
    if (this.state._recordedMarchYear !== this.state.currentYear) {
      this._recordMonthlySnapshot('3月', 3, postTotalsByIdx);
      this.state._recordedMarchYear = this.state.currentYear;
    }

    var hist = Array.isArray(this.state.yearlyHistory) ? this.state.yearlyHistory : [];
    var histLabels = [];
    for (var hl = 0; hl < hist.length; hl++) {
      histLabels.push(hist[hl].label);
    }
    var histSeries = [];
    for (var ps = 0; ps < this.state.players.length; ps++) {
      var sp = this.state.players[ps];
      var vals = [];
      for (var hv = 0; hv < hist.length; hv++) {
        var hAssets = hist[hv].assets;
        vals.push(hAssets && typeof hAssets[ps] === 'number' ? hAssets[ps] : 0);
      }
      histSeries.push({
        idx: ps,
        name: sp.name,
        color: sp.color,
        values: vals
      });
    }

    var settlementData = {
      year: this.state.currentYear,
      totalYears: this.state.totalYears,
      isFinalYear: this.state.currentYear >= this.state.totalYears,
      rankings: raw,
      history: {
        labels: histLabels,
        series: histSeries
      },
      chartData: raw.map(function (row) {
        return {
          idx: row.idx,
          name: row.name,
          color: row.color,
          money: row.moneyAfter,
          propertyValue: row.propertyValue,
          annualIncome: row.annualIncome,
          totalAssets: row.totalAssets,
          rank: row.rank
        };
      }),
      applied: false
    };

    this.state.settlementData = settlementData;
    return settlementData;
  };

  Engine.prototype.completeSettlement = function () {
    if (!this.state) return null;
    if (!this.state.settlementData) {
      this.computeSettlement();
    }
    var sd = this.state.settlementData;
    if (!sd.applied) {
      for (var i = 0; i < sd.rankings.length; i++) {
        var row = sd.rankings[i];
        var p = this.state.players[row.idx];
        if (!p) continue;
        p.money += row.annualIncome;
        p.totalIncomeLastYear = row.annualIncome;
        p.assetHistory.push({
          year: this.state.currentYear,
          money: p.money,
          propertyValue: row.propertyValue,
          totalAssets: p.money + row.propertyValue,
          rank: row.rank
        });
      }
      sd.applied = true;
    }

    var isFinal = this.state.currentYear >= this.state.totalYears;
    if (isFinal) {
      this.state.phase = 'game_over';
      this._syncAllPlayerFlags();
      if (!this.state.isOnline) this.saveGame();
      return {
        yearEnded: true,
        gameOver: true,
        settlementData: sd,
        finalRankings: this.getPlayerRankings()
      };
    }

    this.state.currentYear += 1;
    this.state.currentMonth = 4;
    this.state.currentPlayerIdx = 0;
    this.state.phase = 'idle';
    this.state.yearlyHistory = [];
    this.state.settlementData = null;
    this._syncAllPlayerFlags();
    if (!this.state.isOnline) this.saveGame();

    return {
      yearEnded: true,
      gameOver: false,
      nextYear: this.state.currentYear,
      nextMonth: 4,
      settlementData: sd
    };
  };

  // ==================== Save / Load / Serialization ====================

  Engine.LOCAL_SAVE_SLOT_COUNT = 5;
  Engine.LOCAL_SAVES_KEY = 'momotetsu_reiwa_local_slots_v1';

  var VALID_PHASES = {
    idle: true,
    moving: true,
    station_modal: true,
    property: true,
    airport: true,
    card_shop: true,
    selling: true,
    settlement: true,
    game_over: true
  };

  function getLegacySaveKey() {
    return getConfig().SAVE_KEY || 'momotetsu_reiwa_save_v1';
  }

  function getMaxPlayersCap() {
    var mp = getConfig().MAX_PLAYERS;
    return (typeof mp === 'number' && mp >= 2) ? mp : 8;
  }

  function isValidSaveState(st) {
    var maxP = getMaxPlayersCap();
    return !!(st && typeof st === 'object' && Array.isArray(st.players) && st.players.length >= 2 && st.players.length <= maxP);
  }

  function readLocalSlotsRaw() {
    var count = Engine.LOCAL_SAVE_SLOT_COUNT || 5;
    var slots = new Array(count);
    for (var i = 0; i < count; i++) slots[i] = null;
    if (typeof global.localStorage === 'undefined' || !global.localStorage) return slots;
    try {
      var raw = global.localStorage.getItem(Engine.LOCAL_SAVES_KEY);
      if (raw !== null) {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          for (var j = 0; j < count; j++) {
            slots[j] = parsed[j] || null;
          }
          return slots;
        }
      }
      // Auto-migrate legacy SAVE_KEY into slot 0 if slots storage is not yet initialized
      var legacyKey = getLegacySaveKey();
      var legacyRaw = global.localStorage.getItem(legacyKey);
      if (legacyRaw) {
        var legacyParsed = JSON.parse(legacyRaw);
        var legacyState = legacyParsed && (legacyParsed.state || (Array.isArray(legacyParsed.players) ? legacyParsed : null));
        if (isValidSaveState(legacyState)) {
          var migratedAt = (legacyParsed && typeof legacyParsed.savedAt === 'number' && legacyParsed.savedAt > 0)
            ? legacyParsed.savedAt
            : Date.now();
          slots[0] = {
            version: (legacyParsed && legacyParsed.version) || 1,
            savedAt: migratedAt,
            name: (legacyParsed && typeof legacyParsed.name === 'string' && legacyParsed.name.trim())
              ? legacyParsed.name.trim()
              : 'セーブ 1',
            state: legacyState
          };
          writeLocalSlotsRaw(slots);
        }
      }
    } catch (e) {}
    return slots;
  }

  function writeLocalSlotsRaw(slots) {
    var count = Engine.LOCAL_SAVE_SLOT_COUNT || 5;
    if (typeof global.localStorage === 'undefined' || !global.localStorage) return false;
    try {
      var out = new Array(count);
      for (var i = 0; i < count; i++) {
        out[i] = (Array.isArray(slots) && slots[i]) ? slots[i] : null;
      }
      global.localStorage.setItem(Engine.LOCAL_SAVES_KEY, JSON.stringify(out));
      return true;
    } catch (e) {
      return false;
    }
  }

  function formatLocalSlotEntry(slotIdx, rawSlot) {
    var idx = normalizeSaveSlotIdx(slotIdx, 0);
    var defaultName = 'セーブ ' + (idx + 1);
    if (!rawSlot || typeof rawSlot !== 'object' || !isValidSaveState(rawSlot.state)) {
      var emptyName = (rawSlot && typeof rawSlot.name === 'string' && rawSlot.name.trim())
        ? rawSlot.name.trim()
        : defaultName;
      return {
        slotIdx: idx,
        exists: false,
        empty: true,
        name: emptyName,
        summary: '空スロット',
        savedAt: 0,
        year: 1,
        currentYear: 1,
        month: 4,
        currentMonth: 4,
        totalYears: 3,
        mode: 'battle3',
        playerCount: 0,
        data: null
      };
    }
    var clonedState = deepClone(rawSlot.state);
    var mode = clonedState.mode === 'classic' ? 'classic' : 'battle3';
    var year = parseInt(clonedState.currentYear, 10) || 1;
    var month = parseInt(clonedState.currentMonth, 10) || 4;
    var totalYears = parseInt(clonedState.totalYears, 10) || (mode === 'battle3' ? 3 : 10);
    var playerCount = clonedState.players.length;
    var savedAt = (typeof rawSlot.savedAt === 'number' && rawSlot.savedAt > 0) ? rawSlot.savedAt : Date.now();
    var slotName = (typeof rawSlot.name === 'string' && rawSlot.name.trim()) ? rawSlot.name.trim() : defaultName;
    var modeLabel = mode === 'classic' ? 'いつもの桃鉄' : '3年決戦！';
    var summary = modeLabel + ' ' + year + '年目' + month + '月（全' + totalYears + '年）・' + playerCount + '人';
    return {
      slotIdx: idx,
      exists: true,
      empty: false,
      name: slotName,
      summary: summary,
      savedAt: savedAt,
      year: year,
      currentYear: year,
      month: month,
      currentMonth: month,
      totalYears: totalYears,
      mode: mode,
      playerCount: playerCount,
      data: {
        version: rawSlot.version || 1,
        savedAt: savedAt,
        name: slotName,
        slotIdx: idx,
        state: clonedState
      }
    };
  }

  Engine.prototype.exportState = function () {
    this._ensureSwitchState && this._ensureSwitchState();
    var snap = deepClone(this.state);
    if (snap && typeof snap === 'object') {
      snap._activeSaveSlotIdx = this.getActiveSaveSlot();
    }
    return snap;
  };

  Engine.prototype.importState = function (snapshot, options) {
    if (!snapshot || typeof snapshot !== 'object' || !Array.isArray(snapshot.players) || snapshot.players.length === 0) {
      return null;
    }
    var restored = deepClone(snapshot);
    // Upgrade the current destination once, even if it was selected in an earlier year.
    if (!restored.goalBonusVersion && restored.mode === 'classic' && restored.goalBonus >= 30000) {
      var savedGoal = getMapLookup().byId[restored.goalNodeId];
      restored.goalBonus += savedGoal && savedGoal.isDoubleGoal ? 20000 : 10000;
    }
    restored.goalBonusVersion = 2;
    restored.propertyOwners = (restored.propertyOwners && typeof restored.propertyOwners === 'object') ? restored.propertyOwners : {};
    restored.unchis = (restored.unchis && typeof restored.unchis === 'object') ? restored.unchis : {};
    restored.bomby = (restored.bomby && typeof restored.bomby === 'object') ? restored.bomby : { holderIdx: -1, form: 'normal', turnsHeld: 0 };
    if (typeof restored.bomby.holderIdx !== 'number' || !isFinite(restored.bomby.holderIdx) ||
        restored.bomby.holderIdx < -1 || restored.bomby.holderIdx >= restored.players.length) {
      restored.bomby.holderIdx = -1;
    }
    restored.oidon = (restored.oidon && typeof restored.oidon === 'object') ? restored.oidon : { holderIdx: -1, turnsLeft: 0 };
    if (typeof restored.oidon.holderIdx !== 'number' || !isFinite(restored.oidon.holderIdx) ||
        restored.oidon.holderIdx < -1 || restored.oidon.holderIdx >= restored.players.length) {
      restored.oidon.holderIdx = -1;
    }
    restored.stepHistory = Array.isArray(restored.stepHistory) ? restored.stepHistory : [];
    restored.pendingEventQueue = Array.isArray(restored.pendingEventQueue) ? restored.pendingEventQueue : [];
    restored.lastDiceValues = Array.isArray(restored.lastDiceValues) ? restored.lastDiceValues : [];
    restored.yearlyHistory = Array.isArray(restored.yearlyHistory) ? restored.yearlyHistory : [];

    var curIdx = typeof restored.currentPlayerIdx === 'number' && isFinite(restored.currentPlayerIdx)
      ? Math.floor(restored.currentPlayerIdx)
      : 0;
    restored.currentPlayerIdx = clamp(curIdx, 0, Math.max(0, restored.players.length - 1));

    if (!VALID_PHASES[restored.phase]) {
      restored.phase = 'idle';
    }
    var pSteps = typeof restored.pendingSteps === 'number' && isFinite(restored.pendingSteps)
      ? Math.max(0, Math.floor(restored.pendingSteps))
      : 0;
    // A live host can send the landing step before it resolves the station.
    // Only an offline save needs recovery from a zero-step movement.
    if (restored.phase === 'moving' && pSteps <= 0 && !(options && options.liveSync)) {
      restored.phase = 'idle';
      restored.pendingSteps = 0;
      restored.stepHistory = [];
    } else if (restored.phase === 'idle' && pSteps > 0) {
      restored.pendingSteps = 0;
    } else {
      restored.pendingSteps = pSteps;
    }

    if (typeof restored._activeSaveSlotIdx === 'number') {
      var restoredSlot = normalizeSaveSlotIdx(restored._activeSaveSlotIdx, -1);
      if (restoredSlot >= 0) {
        this._activeSaveSlotIdx = restoredSlot;
        restored._activeSaveSlotIdx = restoredSlot;
      } else {
        restored._activeSaveSlotIdx = this.getActiveSaveSlot();
      }
    }

    for (var pi = 0; pi < restored.players.length; pi++) {
      var rp = restored.players[pi];
      if (!rp || typeof rp !== 'object') continue;
      rp.idx = pi;
      rp.monthlyAssets = Array.isArray(rp.monthlyAssets) ? rp.monthlyAssets : [];
      rp.properties = Array.isArray(rp.properties) ? rp.properties : [];
      rp.heroes = Array.isArray(rp.heroes) ? rp.heroes : [];
      rp.assetHistory = Array.isArray(rp.assetHistory) ? rp.assetHistory : [];
      var rawCards = Array.isArray(rp.cards) ? rp.cards : [];
      var normCards = [];
      for (var ci = 0; ci < rawCards.length; ci++) {
        var rc = rawCards[ci];
        if (!rc || typeof rc !== 'object' || typeof rc.id !== 'string' || !rc.id) continue;
        var cDef = getCardDef(rc.id);
        if (!cDef) continue;
        if (typeof rc.uid !== 'string' || !rc.uid.trim()) {
          rc.uid = uid('card');
        }
        if (typeof rc.usesLeft !== 'number' || !isFinite(rc.usesLeft)) {
          rc.usesLeft = typeof cDef.uses === 'number' ? cDef.uses : 1;
        }
        normCards.push(ensureCardTimer(rc));
      }
      rp.cards = normCards;
      var savedBank = restored.cardBank && restored.cardBank[pi];
      if (Array.isArray(savedBank)) savedBank.forEach(ensureCardTimer);
    }

    this.state = restored;
    this._ensureSwitchState();
    this._recomputeMonopoliesAndOwnership();
    this._syncAllPlayerFlags();
    return this.state;
  };

  Engine.prototype.setActiveSaveSlot = function (slotIdx) {
    var idx = normalizeSaveSlotIdx(slotIdx, 0);
    this._activeSaveSlotIdx = idx;
    if (this.state) this.state._activeSaveSlotIdx = idx;
    return idx;
  };

  Engine.prototype.getActiveSaveSlot = function () {
    if (typeof this._activeSaveSlotIdx === 'number') {
      var instIdx = normalizeSaveSlotIdx(this._activeSaveSlotIdx, -1);
      if (instIdx >= 0) return instIdx;
    }
    if (this.state && typeof this.state._activeSaveSlotIdx === 'number') {
      var stIdx = normalizeSaveSlotIdx(this.state._activeSaveSlotIdx, -1);
      if (stIdx >= 0) return stIdx;
    }
    return 0;
  };

  Engine.prototype.saveLocalSlot = function (slotIdx, customNameOpt) {
    if (!this.state || typeof global.localStorage === 'undefined') return null;
    var idx = normalizeSaveSlotIdx(slotIdx, this.getActiveSaveSlot());
    this._activeSaveSlotIdx = idx;
    this.state._activeSaveSlotIdx = idx;
    var slots = readLocalSlotsRaw();
    var prev = slots[idx];
    var prevCustom = (prev && typeof prev.name === 'string' && prev.name.trim() && !/^セーブ\s*\d+$/.test(prev.name.trim()))
      ? prev.name.trim()
      : '';
    var chosenName = (typeof customNameOpt === 'string' && customNameOpt.trim())
      ? customNameOpt.trim().slice(0, 24)
      : (prevCustom || ('セーブ ' + (idx + 1)));
    var savedAt = Date.now();
    var exported = this.exportState();
    slots[idx] = {
      version: 1,
      savedAt: savedAt,
      name: chosenName,
      state: exported
    };
    if (!writeLocalSlotsRaw(slots)) return null;
    return formatLocalSlotEntry(idx, slots[idx]);
  };

  Engine.prototype.saveGame = function () {
    if (!this.state || typeof global.localStorage === 'undefined') return false;
    return !!this.saveLocalSlot(this.getActiveSaveSlot());
  };

  Engine.listLocalSaves = function () {
    var slots = readLocalSlotsRaw();
    var count = Engine.LOCAL_SAVE_SLOT_COUNT || 5;
    var out = [];
    for (var i = 0; i < count; i++) {
      out.push(formatLocalSlotEntry(i, slots[i]));
    }
    return out;
  };

  Engine.getLocalSaveSlot = function (slotIdx) {
    var idx = normalizeSaveSlotIdx(slotIdx, -1);
    if (idx < 0) return null;
    var slots = readLocalSlotsRaw();
    return formatLocalSlotEntry(idx, slots[idx]);
  };

  Engine.loadLocalSlot = function (slotIdx) {
    var idx = normalizeSaveSlotIdx(slotIdx, -1);
    if (idx < 0) return null;
    var entry = Engine.getLocalSaveSlot(idx);
    if (!entry || !entry.exists || !entry.data || !entry.data.state) return null;
    return {
      state: deepClone(entry.data.state),
      savedAt: entry.savedAt,
      version: entry.data.version || 1,
      name: entry.name,
      slotIdx: idx
    };
  };

  Engine.renameLocalSlot = function (slotIdx, newName) {
    var idx = normalizeSaveSlotIdx(slotIdx, -1);
    if (idx < 0) return null;
    var slots = readLocalSlotsRaw();
    var cleanName = String(newName == null ? '' : newName).trim().slice(0, 24);
    var cur = slots[idx];
    if (!cur || typeof cur !== 'object') {
      slots[idx] = {
        version: 1,
        savedAt: 0,
        name: cleanName || ('セーブ ' + (idx + 1)),
        state: null
      };
    } else {
      cur.name = cleanName || ('セーブ ' + (idx + 1));
    }
    writeLocalSlotsRaw(slots);
    return formatLocalSlotEntry(idx, slots[idx]);
  };

  Engine.clearLocalSlot = function (slotIdx) {
    var idx = normalizeSaveSlotIdx(slotIdx, -1);
    if (idx < 0) return false;
    var slots = readLocalSlotsRaw();
    slots[idx] = null;
    return writeLocalSlotsRaw(slots);
  };

  Engine.hasSaveData = function () {
    if (typeof global.localStorage === 'undefined') return false;
    try {
      var list = Engine.listLocalSaves();
      for (var i = 0; i < list.length; i++) {
        if (list[i] && list[i].exists) return true;
      }
      return false;
    } catch (e) {
      return false;
    }
  };

  function pickLatestLocalSaveEntry() {
    var list = Engine.listLocalSaves();
    var best = null;
    for (var i = 0; i < list.length; i++) {
      var e = list[i];
      if (!e || !e.exists) continue;
      if (!best || (e.savedAt || 0) > (best.savedAt || 0)) {
        best = e;
      }
    }
    return best;
  }

  Engine.getSaveSummary = function () {
    var latest = pickLatestLocalSaveEntry();
    if (!latest || !latest.data || !latest.data.state) return null;
    try {
      var st = latest.data.state;
      var eng = new Engine();
      eng.importState(st);
      var ranks = eng.getPlayerRankings();
      var leader = ranks[0];
      return {
        slotIdx: latest.slotIdx,
        name: latest.name,
        mode: st.mode,
        year: st.currentYear,
        currentYear: st.currentYear,
        totalYears: st.totalYears,
        month: st.currentMonth,
        currentMonth: st.currentMonth,
        playerCount: Array.isArray(st.players) ? st.players.length : 0,
        leaderName: leader ? leader.name : '',
        leaderAssets: leader ? leader.totalAssets : 0,
        savedAt: latest.savedAt || Date.now()
      };
    } catch (e) {
      return null;
    }
  };

  Engine.loadGame = function (slotIdxOpt) {
    if (typeof global.localStorage === 'undefined') return null;
    try {
      var targetSlot = (typeof slotIdxOpt === 'number')
        ? Engine.loadLocalSlot(slotIdxOpt)
        : (function () {
            var latest = pickLatestLocalSaveEntry();
            return latest ? Engine.loadLocalSlot(latest.slotIdx) : null;
          })();
      if (!targetSlot || !targetSlot.state) return null;
      var engine = new Engine();
      if (!engine.importState(targetSlot.state)) return null;
      engine.setActiveSaveSlot(targetSlot.slotIdx);
      return engine;
    } catch (e) {
      return null;
    }
  };

  Engine.clearSaveData = function () {
    if (typeof global.localStorage === 'undefined') return false;
    var count = Engine.LOCAL_SAVE_SLOT_COUNT || 5;
    var emptySlots = new Array(count);
    for (var i = 0; i < count; i++) emptySlots[i] = null;
    var ok = writeLocalSlotsRaw(emptySlots);
    try {
      global.localStorage.removeItem(getLegacySaveKey());
    } catch (e) {}
    return ok;
  };

  Engine.deleteSaveData = function () {
    return Engine.clearSaveData();
  };


  // =========================================================================
  // Nintendo Switch『桃鉄 ～昭和 平成 令和も定番！～』完全再現 拡張システム
  // =========================================================================
  Engine.prototype._ensureSwitchState = function () {
    if (!this.state) return;
    var s = this.state;
    eventLimiter(s);
    if (!s.economy) s.economy = 'normal';
    if (typeof s.ginjiLuckyYear !== 'boolean') s.ginjiLuckyYear = false;
    if (typeof s.turnStepSeed !== 'number') s.turnStepSeed = 0;
    if (typeof s.lastGoalWinnerIdx !== 'number') s.lastGoalWinnerIdx = -1;
    if (typeof s.goalStreak !== 'number') s.goalStreak = 0;
    if (typeof s.superCardMonth !== 'boolean') s.superCardMonth = false;
    if (!s.cardBank || typeof s.cardBank !== 'object') s.cardBank = {};
    if (!s.railwayPassTotals || typeof s.railwayPassTotals !== 'object') s.railwayPassTotals = {};
    var pLenInit = Array.isArray(s.players) ? s.players.length : 8;
    for (var cbIdx = 0; cbIdx < pLenInit; cbIdx++) {
      if (!Array.isArray(s.cardBank[cbIdx])) s.cardBank[cbIdx] = [];
      if (typeof s.railwayPassTotals[cbIdx] !== 'number') s.railwayPassTotals[cbIdx] = 0;
    }
    if (!s.bombiras || typeof s.bombiras !== 'object') {
      s.bombiras = { correctDoorIdx: Math.floor(Math.random() * 3) };
    }
    if (typeof s.bombiras.correctDoorIdx !== 'number' || s.bombiras.correctDoorIdx < 0 || s.bombiras.correctDoorIdx > 2) {
      s.bombiras.correctDoorIdx = Math.floor(Math.random() * 3);
    }
    if (typeof s.allow100xAlways !== 'boolean') s.allow100xAlways = false;
    if (!Array.isArray(s.lastRouletteCandidates)) s.lastRouletteCandidates = [];
    if (s.bomby) {
      if (typeof s.bomby.kingAppeared !== 'boolean') s.bomby.kingAppeared = false;
      if (s.bomby.timeBomb === undefined) s.bomby.timeBomb = null;
      if (!Array.isArray(s.bomby.transformHistoryMonths)) s.bomby.transformHistoryMonths = [];
      s.bomby.transformHistoryMonths = s.bomby.transformHistoryMonths.filter(function (m) {
        return typeof m === 'number' && isFinite(m);
      });
    }
    if (typeof s.startMoney !== 'number' || !isFinite(s.startMoney) || s.startMoney <= 0) {
      var modeDefS = this._getModeDef ? this._getModeDef() : null;
      s.startMoney = (modeDefS && typeof modeDefS.startMoney === 'number') ? modeDefS.startMoney : 1000;
    }
    if (!s.oidon || typeof s.oidon !== 'object') {
      s.oidon = { holderIdx: -1, turnsLeft: 0, visits: 0, used: {}, kagoshimaClaimed: false };
    }
    if (typeof s.oidon.holderIdx !== 'number') s.oidon.holderIdx = -1;
    if (typeof s.oidon.turnsLeft !== 'number') s.oidon.turnsLeft = 0;
    if (typeof s.oidon.visits !== 'number') s.oidon.visits = 0;
    if (!s.oidon.used || typeof s.oidon.used !== 'object' || Array.isArray(s.oidon.used)) s.oidon.used = {};
    if (typeof s.oidon.kagoshimaClaimed !== 'boolean') s.oidon.kagoshimaClaimed = false;
    if (!s.hermitClaimed || typeof s.hermitClaimed !== 'object') {
      s.hermitClaimed = { goals: [], props: [], worth: [] };
    }
    if (!Array.isArray(s.hermitClaimed.goals)) s.hermitClaimed.goals = [];
    if (!Array.isArray(s.hermitClaimed.props)) s.hermitClaimed.props = [];
    if (!Array.isArray(s.hermitClaimed.worth)) s.hermitClaimed.worth = [];
    if (Array.isArray(s.players)) {
      for (var i = 0; i < s.players.length; i++) {
        var p = s.players[i];
        if (!p) continue;
        if (p.hermitClaimed && typeof p.hermitClaimed === 'object') {
          ['goals', 'props', 'worth'].forEach(function (k) {
            if (Array.isArray(p.hermitClaimed[k])) {
              for (var hi = 0; hi < p.hermitClaimed[k].length; hi++) {
                var val = p.hermitClaimed[k][hi];
                if (s.hermitClaimed[k].indexOf(val) === -1) s.hermitClaimed[k].push(val);
              }
            }
          });
        }
        if (!p.buffs) p.buffs = {};
        var cfgMaxZ = (getConfig() && typeof getConfig().ZEKKOCHO_MAX_TURNS === 'number') ? getConfig().ZEKKOCHO_MAX_TURNS : 6;
        if (typeof p.zekkochoTurns !== 'number' || !isFinite(p.zekkochoTurns)) {
          if (typeof p.buffs.zekkochoTurns === 'number' && isFinite(p.buffs.zekkochoTurns)) {
            p.zekkochoTurns = p.buffs.zekkochoTurns;
          } else if (typeof p.buffs.chouZekkochoTurns === 'number' && isFinite(p.buffs.chouZekkochoTurns)) {
            p.zekkochoTurns = p.buffs.chouZekkochoTurns;
          } else {
            p.zekkochoTurns = 0;
          }
        }
        if (typeof p.buffs.chouZekkochoTurns !== 'number' || !isFinite(p.buffs.chouZekkochoTurns)) p.buffs.chouZekkochoTurns = 0;
        p.zekkochoTurns = Math.min(cfgMaxZ, Math.max(0, Math.floor(p.zekkochoTurns)));
        p.buffs.zekkochoTurns = p.zekkochoTurns;
        p.buffs.chouZekkochoTurns = Math.max(0, Math.min(Math.floor(p.buffs.chouZekkochoTurns), p.zekkochoTurns));
        p._zekkochoElapsed = (typeof p._zekkochoElapsed === 'number' && isFinite(p._zekkochoElapsed))
          ? Math.max(0, Math.floor(p._zekkochoElapsed))
          : 0;
        p._zekkochoCooldown = (typeof p._zekkochoCooldown === 'number' && isFinite(p._zekkochoCooldown))
          ? Math.max(0, Math.floor(p._zekkochoCooldown))
          : 0;
        if (p.zekkochoTurns <= 0) {
          p.zekkochoTurns = 0;
          p.buffs.zekkochoTurns = 0;
          p.buffs.chouZekkochoTurns = 0;
          p._zekkochoElapsed = 0;
        }
        if (typeof p.ecoDiceTurns !== 'number') p.ecoDiceTurns = 0;
        if (typeof p.reverseDriveTurns !== 'number') p.reverseDriveTurns = 0;
        if (typeof p.red10xTurns !== 'number') p.red10xTurns = 0;
        if (!p.zone) {
          var mapD = global.Momo && global.Momo.MapData;
          p.zone = (mapD && mapD.getZone) ? mapD.getZone(p.nodeId) : 'earth';
        }
        if (typeof p.bombirasTurns !== 'number') p.bombirasTurns = 0;
        if (typeof p.railInvested !== 'boolean') p.railInvested = false;
        if (!Array.isArray(p.rejectedHeroes)) p.rejectedHeroes = [];
        if (typeof p.kyotoJoinedTurn !== 'number') {
          p.kyotoJoinedTurn = (Array.isArray(p.heroes) && p.heroes.indexOf('kyoto') !== -1) ? (s.turnNumber || 0) : 0;
        }
        if (!p.hermitClaimed) p.hermitClaimed = { goals: [], props: [], worth: [] };
        if (!p.stats) {
          p.stats = {
            goals: p.buffs.goalCount || 0,
            maxGoalStreak: 0,
            currentGoalStreak: 0,
            maxMonopolies: 0,
            bombyTurns: 0,
            bombyDamage: 0,
            ginjiLost: 0,
            ginjiBlocked: 0,
            kaijuCount: 0,
            raceWins: 0,
            hermitCount: 0,
            steal100xCount: 0
          };
        }
        if (!Array.isArray(s.cardBank[p.idx])) s.cardBank[p.idx] = [];
        if (typeof s.railwayPassTotals[p.idx] !== 'number') s.railwayPassTotals[p.idx] = 0;
      }
    }
  };

  Engine.prototype._getEconomyMult = function () {
    if (!this.state) return 1.0;
    var c = (global.Momo && global.Momo.ContentData) || {};
    var states = c.ECONOMY_STATES || {};
    var def = states[this.state.economy] || states.normal;
    return def && typeof def.mult === 'number' ? def.mult : 1.0;
  };

  Engine.prototype.hasMomotaroLand = function (playerIdx) {
    if (!this.state || !this.state.propertyOwners) return false;
    var ownerInfo = this.state.propertyOwners.oka_5;
    return !!(ownerInfo && ownerInfo.ownerIdx === playerIdx);
  };

  Engine.prototype.getPlayerAnnualBreakdown = function (playerIdx) {
    if (!this.state) return { propertyIncome: 0, railwayIncome: 0, momotaroBonus: 0, heroBonus: 0, economyMult: 1.0, totalIncome: 0 };
    this._ensureSwitchState();
    var p = this.state.players[playerIdx];
    var owners = this.state.propertyOwners || {};
    var monos = this.state.monopolies || {};
    var propIdx = getPropIndex();
    var modeDef = this._getModeDef();
    var incomeMult = typeof modeDef.incomeMult === 'number' ? modeDef.incomeMult : 1.0;
    var hasMomoLand = this.hasMomotaroLand(playerIdx);
    var railInvested = !!(p && p.railInvested);
    var hasShibusawa = !!(p && Array.isArray(p.heroes) && p.heroes.indexOf('saitama') !== -1);
    var econMult = this._getEconomyMult();

    var propInc = 0;
    var railInc = 0;
    var momoBonus = 0;

    var keys = Object.keys(owners);
    for (var k = 0; k < keys.length; k++) {
      var pid = keys[k];
      var own = owners[pid];
      if (!own || own.ownerIdx !== playerIdx) continue;
      var entry = propIdx[pid];
      if (!entry || !entry.prop) continue;
      var pr = entry.prop;
      var lvl = own.level || 1;
      var rawAmt = Math.round((pr.price || 1000) * (pr.rate || 0.1) * lvl * incomeMult);
      var isMono = monos[entry.nodeId] === playerIdx;
      if (isMono) {
        if (rawAmt >= 0) rawAmt *= 2;
        else rawAmt = Math.round(rawAmt * 0.5);
      }
      if (pr.category === '鉄道' || pr.isRailway) {
        if (railInvested) rawAmt += Math.round((pr.price || 0) * 0.05 * lvl * incomeMult);
        railInc += rawAmt;
      } else {
        propInc += rawAmt;
      }
      if (hasMomoLand) {
        momoBonus += Math.round((pr.price || 0) * 0.05 * lvl * incomeMult);
      }
    }

    var cityMult = 1.0;
    if (this._playerHasHeroAt(playerIdx, 'sapporo')) cityMult *= 1.2;
    if (this._playerHasHeroAt(playerIdx, 'hiroshima')) cityMult *= 1.1;
    if (p && p.buffs && p.buffs.chikaBoost > 0) cityMult *= (1 + Math.min(0.5, p.buffs.chikaBoost * 0.1));
    if (cityMult !== 1.0) {
      propInc = Math.round(propInc * cityMult);
      railInc = Math.round(railInc * cityMult);
    }

    var passBonus = (this.state.railwayPassTotals && this.state.railwayPassTotals[playerIdx]) || 0;
    railInc += passBonus;

    var heroBonus = hasShibusawa ? Math.round(propInc * 0.05) : 0;
    var preEcon = propInc + railInc + momoBonus + heroBonus;
    var total = Math.round((preEcon * econMult) / 10) * 10;

    return {
      propertyIncome: Math.round(propInc * econMult),
      railwayIncome: Math.round(railInc * econMult),
      momotaroBonus: Math.round(momoBonus * econMult),
      heroBonus: Math.round(heroBonus * econMult),
      economyMult: econMult,
      totalIncome: total
    };
  };

  Engine.prototype._grantRandomRarityCard = function (player, allowedRarities, opts) {
    if (!player) return null;
    var c = (global.Momo && global.Momo.ContentData) || {};
    var all = Array.isArray(c.CARDS) ? c.CARDS : [];
    var rarityNums = [];
    if (Array.isArray(allowedRarities)) {
      for (var r = 0; r < allowedRarities.length; r++) {
        var tok = allowedRarities[r];
        if (typeof tok === 'number') rarityNums.push(tok);
        else if (tok === 'S') rarityNums.push(5);
        else if (tok === 'A') rarityNums.push(4);
        else if (tok === 'B') rarityNums.push(3);
        else if (tok === 'C') { rarityNums.push(1); rarityNums.push(2); }
      }
    }
    var pool = [];
    var hasLowerThanS = false;
    for (var i = 0; i < all.length; i++) {
      var card = all[i];
      if (!card || card.category === 'devil' || card.isDevil || card.isAngel || card.id === 'michael') continue;
      if (!allowedRarities || rarityNums.indexOf(card.rarity) !== -1 || allowedRarities.indexOf(card.rarity) !== -1) {
        pool.push(card);
        if (card.rarity < 5) hasLowerThanS = true;
      }
    }
    if (pool.length === 0) return null;
    var sRankMult = (opts && typeof opts.sRankMult === 'number') ? opts.sRankMult : (hasLowerThanS ? 0.12 : 1.0);
    var picked = weightedItem(pool, function (card) {
      var w = 1;
      if (typeof card.niceCardWeight === 'number') w = Math.max(0.01, card.niceCardWeight);
      else if (typeof card.drawWeight === 'number') w = Math.max(0.01, card.drawWeight);
      else if (typeof card.weight === 'number') w = Math.max(0.01, card.weight);
      if (card.rarity === 5 && sRankMult < 1) {
        w = Math.max(0.002, w * sRankMult);
      }
      return w;
    }) || pool[Math.floor(Math.random() * pool.length)];
    var res = this._giveCard ? this._giveCard(player, picked.id, false, opts && opts.source) : { ok: false };
    return {
      uid: res && res.card ? res.card.uid : null,
      id: picked.id,
      name: picked.name,
      desc: picked.desc || '',
      category: picked.category,
      rarity: picked.rarity,
      def: picked,
      pendingCardDef: (res && res.overflow) ? picked : null,
      overflow: !!(res && res.overflow)
    };
  };

  Engine.prototype.getGoalRouletteCandidates = function (excludeNodeId, guaranteedNodeId) {
    var md = (global.Momo && global.Momo.MapData) || {};
    var allProps = md.propertyNodes || [];
    var year = (this.state && this.state.currentYear) || 1;
    var pool = [];
    for (var i = 0; i < allProps.length; i++) {
      var n = allProps[i];
      if (!n || n.id === excludeNodeId || n.id === guaranteedNodeId) continue;
      if (year === 1 && n.id === 'honolulu') continue;
      pool.push(n);
    }
    // Fisher-Yates shuffle slice 31 + insert guaranteedNodeId (total 32 candidates)
    for (var k = pool.length - 1; k > 0; k--) {
      var r = Math.floor(Math.random() * (k + 1));
      var tmp = pool[k]; pool[k] = pool[r]; pool[r] = tmp;
    }
    var list = pool.slice(0, 31);
    var gNode = guaranteedNodeId && md.byId ? md.byId[guaranteedNodeId] : null;
    if (gNode) {
      var insIdx = Math.floor(Math.random() * (list.length + 1));
      list.splice(insIdx, 0, gNode);
    }
    var out = [];
    for (var m = 0; m < list.length; m++) {
      out.push({
        id: list[m].id,
        name: list[m].name,
        region: list[m].region || '',
        isDoubleGoal: !!list[m].isDoubleGoal
      });
    }
    return out;
  };

  var _origInitNewGame = Engine.prototype.initNewGame;
  Engine.prototype.initNewGame = function (options) {
    var st = _origInitNewGame.call(this, options);
    this._ensureSwitchState();
    if (options && typeof options.allow100xAlways === 'boolean') {
      this.state.allow100xAlways = options.allow100xAlways;
    }
    // Re-roll Turn 1 goal cleanly using Switch formula & disallow Honolulu on Y1T1
    if (this.state.goalNodeId === 'honolulu') {
      var next = this._pickNewGoal('honolulu');
      this.state.goalNodeId = next.nodeId;
      this.state.goalBonus = next.bonus;
    }
    return this.state;
  };

  Engine.prototype._pickNewGoal = function (excludeNodeId) {
    this._ensureSwitchState();
    var md = (global.Momo && global.Momo.MapData) || {};
    var allProps = md.propertyNodes || [];
    var year = (this.state && this.state.currentYear) || 1;
    var pool = [];
    for (var i = 0; i < allProps.length; i++) {
      var n = allProps[i];
      if (!n || n.id === excludeNodeId) continue;
      if (year <= 1 && n.id === 'honolulu') continue;
      pool.push(n);
    }
    var picked = pool.length ? pool[Math.floor(Math.random() * pool.length)] : (md.byId ? md.byId.sapporo : null);
    if (pool.length > 8 && excludeNodeId) {
      var dists = this.getDistances(excludeNodeId);
      var midPool = [];
      for (var k = 0; k < pool.length; k++) {
        var d = dists[pool[k].id];
        if (typeof d === 'number' && d >= 10 && d <= 52) midPool.push(pool[k]);
      }
      if (midPool.length > 0) picked = midPool[Math.floor(Math.random() * midPool.length)];
    }
    var targetId = picked ? picked.id : 'sapporo';
    // Both modes use the 3-year battle award, in units of 10,000 yen.
    var bonus = 40000 + 2000 * (year - 1);
    if (picked && picked.isDoubleGoal) bonus *= 2;
    var roulette16 = this.getGoalRouletteCandidates(excludeNodeId, targetId);
    if (this.state) this.state.lastRouletteCandidates = roulette16;
    return {
      nodeId: targetId,
      bonus: bonus,
      isDoubleGoal: !!(picked && picked.isDoubleGoal),
      roulette16: roulette16
    };
  };

  Engine.prototype.pickNextGoalRoulette = function (excludeNodeId) {
    var picked = this._pickNewGoal(excludeNodeId);
    var md = (global.Momo && global.Momo.MapData) || {};
    var winnerNode = (md.byId && picked && picked.nodeId) ? md.byId[picked.nodeId] : null;
    return {
      candidates: (picked && Array.isArray(picked.roulette16)) ? picked.roulette16 : [],
      winnerId: picked ? picked.nodeId : null,
      winnerNode: winnerNode,
      bonus: picked ? picked.bonus : 10000,
      isDoubleGoal: !!(picked && picked.isDoubleGoal)
    };
  };

  var _origGetPlayerAssets = Engine.prototype.getPlayerAssets;
  Engine.prototype.getPlayerAssets = function (playerIdx) {
    var base = _origGetPlayerAssets.call(this, playerIdx);
    if (!base || !this.state) return base;
    var bd = this.getPlayerAnnualBreakdown(playerIdx);
    base.propertyIncome = bd.propertyIncome;
    base.railwayIncome = bd.railwayIncome;
    base.momotaroBonus = bd.momotaroBonus;
    base.heroBonus = bd.heroBonus;
    base.economyMult = bd.economyMult;
    base.annualIncome = bd.totalIncome;
    base.totalAssets = base.money + base.propertyValue;
    return base;
  };

  Engine.prototype.getPlayerGoalDistance = function (playerOrIdx) {
    if (!this.state) return Infinity;
    var p = typeof playerOrIdx === 'number' ? this.state.players[playerOrIdx] : playerOrIdx;
    if (!p) return Infinity;
    var md = (global.Momo && global.Momo.MapData) || {};
    var zone = p.zone || (md.getZone ? md.getZone(p.nodeId) : 'earth');
    if (zone === 'galaxy') {
      var gn = md.byId ? md.byId[p.nodeId] : null;
      var gm = /^galaxy_(\d+)$/.exec(String(p.nodeId || ''));
      var seq = (gn && typeof gn.seq === 'number') ? gn.seq : (gm ? parseInt(gm[1], 10) : 1);
      return Math.max(0, 21 - seq);
    }
    if (zone === 'bombiras') return Infinity;
    return this.getShortestDistance(p.nodeId, this.state.goalNodeId);
  };


  Engine.prototype.canTakeover100x = function () {
    if (!this.state) return false;
    if (this.state.allow100xAlways) return true;
    return this.state.currentYear >= 60;
  };

  Engine.prototype.getBulkBuyQuote = function (playerIdx, nodeId, selectedIds) {
    if (!this.state) return null;
    var p = this.state.players[playerIdx];
    var md = (global.Momo && global.Momo.MapData) || {};
    var node = md.byId ? md.byId[nodeId] : null;
    if (!p || !node || !Array.isArray(node.properties)) return null;
    var owners = this.state.propertyOwners || {};
    var items = [];
    var totalCost = 0;
    var totalEstIncome = 0;
    // Simulate one-use discounts in the same order as buyPropertiesBulk, without spending cards.
    var buyer = Object.assign({}, p, { cards: p.cards.slice(), buffs: Object.assign({}, p.buffs) });
    var mult = this._getModeDef().incomeMult || 1;
    var order = Array.isArray(selectedIds)
      ? selectedIds.map(function (id) { return node.properties.find(function (pr) { return pr.id === id; }); })
      : node.properties;
    var seen = new Set();
    order.forEach(function (pr) {
      if (!pr || owners[pr.id] || seen.has(pr.id)) return;
      seen.add(pr.id);
      var disc = effectiveBuyPrice(buyer, pr.price, this.state.currentMonth);
      consumeDiscount(buyer, disc);
      var income = Math.round(pr.price * (pr.rate || 0.1) * mult);
      items.push({ prop: pr, price: disc.price, estIncome: income });
      totalCost += disc.price;
      totalEstIncome += income;
    }, this);
    return {
      nodeId: nodeId,
      nodeName: node.name,
      items: items,
      totalCost: totalCost,
      totalEstIncome: totalEstIncome,
      affordable: p.money >= totalCost && items.length > 0
    };
  };

  Engine.prototype.buyPropertiesBulk = function (playerIdx, nodeId, propIds) {
    if (!this.state || !Array.isArray(propIds) || propIds.length === 0) return { ok: false, reason: '物件が選択されていません。' };
    this._ensureSwitchState();
    var p = this.state.players[playerIdx];
    if (!p) return { ok: false, reason: 'プレイヤー不明' };
    var prevMonoOwner = this.getStationMonopolyOwner ? this.getStationMonopolyOwner(nodeId) : -1;
    var bought = [];
    var heroEvents = [];
    var totalPaid = 0;
    for (var i = 0; i < propIds.length; i++) {
      var r = this.buyProperty(playerIdx, propIds[i]);
      if (r && r.ok) {
        bought.push({ id: propIds[i], name: r.propName || propIds[i], cost: r.cost || 0 });
        totalPaid += (r.cost || 0);
        if (r.heroEntranceEvent) heroEvents.push(r.heroEntranceEvent);
      }
    }
    if (bought.length === 0) return { ok: false, reason: '資金不足などのため購入できませんでした。' };
    var nowMono = this.getStationMonopolyOwner ? this.getStationMonopolyOwner(nodeId) : -1;
    var achievedMono = (nowMono === playerIdx && prevMonoOwner !== playerIdx);
    if (achievedMono && p.stats) {
      var curMonoCount = this.getPlayerAssets(playerIdx).monopolyCount || 0;
      if (curMonoCount > (p.stats.maxMonopolies || 0)) p.stats.maxMonopolies = curMonoCount;
    }
    var boughtMomotaroLand = propIds.indexOf('oka_5') !== -1;
    return {
      ok: true,
      bought: bought,
      totalPaid: totalPaid,
      achievedMonopoly: achievedMono,
      boughtMomotaroLand: boughtMomotaroLand,
      heroEvents: heroEvents
    };
  };

  Engine.prototype.takeoverProperty100x = function (playerIdx, nodeId, propId) {
    if (!this.state) return { ok: false, reason: 'ゲーム未開始' };
    if (!this.canTakeover100x()) return { ok: false, reason: '100倍乗っ取りは60年目4月以降（または設定許可時）に解禁されます。' };
    this._ensureSwitchState();
    var p = this.state.players[playerIdx];
    var ownerInfo = this.state.propertyOwners[propId];
    var md = (global.Momo && global.Momo.MapData) || {};
    var pInfo = md.getPropertyById ? md.getPropertyById(propId) : null;
    if (!p || !ownerInfo || ownerInfo.ownerIdx === playerIdx || !pInfo) {
      return { ok: false, reason: '他社長の所有物件ではありません。' };
    }
    var cost = pInfo.price * 100;
    if (p.money < cost) return { ok: false, reason: '持ち金が足りません（100倍価格：' + cost + '万円）' };
    var prevMonoOwner = this.getStationMonopolyOwner ? this.getStationMonopolyOwner(nodeId) : -1;
    var prevOwner = this.state.players[ownerInfo.ownerIdx];
    p.money -= cost;
    if (prevOwner) prevOwner.money += pInfo.price;
    this.state.propertyOwners[propId] = { ownerIdx: playerIdx, level: ownerInfo.level || 1 };
    this._recomputeMonopoliesAndOwnership();
    if (p.stats) p.stats.steal100xCount = (p.stats.steal100xCount || 0) + 1;
    var monoRes = this._checkHeroOnMonopoly ? this._checkHeroOnMonopoly(playerIdx, nodeId, prevMonoOwner) : { monopolyAchieved: this.getStationMonopolyOwner(nodeId) === playerIdx };
    return { ok: true, prop: pInfo, cost: cost, prevOwnerName: prevOwner ? prevOwner.name : '', achievedMonopoly: !!monoRes.monopolyAchieved, heroEntranceEvent: monoRes.heroEntranceEvent || null };
  };

  Engine.prototype.depositCardBank = function (playerIdx, cardUid) {
    this._ensureSwitchState();
    var p = this.state.players[playerIdx];
    var bank = this.state.cardBank[playerIdx];
    if (!p || !bank) return { ok: false, reason: '対象プレイヤー不明' };
    if (bank.length >= 16) return { ok: false, reason: 'カードバンクは16枚で満杯です。' };
    var idx = -1;
    for (var i = 0; i < p.cards.length; i++) {
      if (p.cards[i] && p.cards[i].uid === cardUid) { idx = i; break; }
    }
    if (idx < 0) return { ok: false, reason: 'カードが見つかりません。' };
    var card = p.cards[idx];
    var def = getCardDef(card);
    if (def && (def.category === 'devil' || def.isDevil)) return { ok: false, reason: 'デビル系カードは預けられません！' };
    p.cards.splice(idx, 1);
    bank.push(card);
    this._syncPlayerFlags(p);
    return { ok: true, card: card, name: def ? def.name : card.id };
  };

  Engine.prototype.withdrawCardBank = function (playerIdx, bankIdx) {
    this._ensureSwitchState();
    var p = this.state.players[playerIdx];
    var bank = this.state.cardBank[playerIdx];
    var maxCards = this._getMaxCards ? this._getMaxCards() : 8;
    if (!p || !bank || !Number.isInteger(bankIdx) || bankIdx < 0 || bankIdx >= bank.length) return { ok: false, reason: 'カードが見つかりません。' };
    if (p.cards.length >= maxCards) return { ok: false, reason: '手持ちカードがいっぱいです。' };
    var card = bank.splice(bankIdx, 1)[0];
    var def = getCardDef(card);
    p.cards.push(card);
    this._syncPlayerFlags(p);
    return { ok: true, card: card, name: def ? def.name : card.id };
  };

  Engine.prototype.dubCardAtStation = function (playerIdx, cardUid) {
    var p = this.state.players[playerIdx];
    if (!p) return { ok: false, reason: 'プレイヤー不明' };
    var maxCards = this._getMaxCards ? this._getMaxCards() : 8;
    if (p.cards.length >= maxCards) return { ok: false, reason: 'カード袋がいっぱいでダビングできません！' };
    var found = null;
    for (var i = 0; i < p.cards.length; i++) {
      if (p.cards[i] && p.cards[i].uid === cardUid) { found = p.cards[i]; break; }
    }
    if (!found) return { ok: false, reason: '複製元カードがありません。' };
    var res = this._giveCard(p, found.id, false, 'ダビング駅');
    if (res.ok && found.turnsLeft) res.card.turnsLeft = found.turnsLeft;
    var def = getCardDef(found);
    return res && res.ok ? { ok: true, card: res.card || found, cardName: def ? def.name : found.id } : { ok: false, reason: '複製できませんでした。' };
  };

  Engine.prototype.refillShuyuAtStation = function (playerIdx) {
    var p = this.state.players[playerIdx];
    if (!p || !Array.isArray(p.cards)) return [];
    var c = (global.Momo && global.Momo.ContentData) || {};
    var byId = c.CARDS_BY_ID || {};
    var refilled = [];
    var hasShuyu = false;
    for (var i = 0; i < p.cards.length; i++) {
      var card = p.cards[i];
      if (!card) continue;
      var def = byId[card.id];
      var maxU = (def && typeof def.uses === 'number') ? def.uses : 0;
      if (maxU > 1 || (def && def.isShuyu) || card.id.indexOf('shuyu') !== -1) {
        hasShuyu = true;
        var topU = maxU > 1 ? maxU : 4;
        if (card.usesLeft == null || card.usesLeft >= topU) continue;
        card.usesLeft = topU;
        refilled.push((def && def.name) || card.id);
      }
    }
    if (!hasShuyu) {
      var gift = this._giveCard(p, 'kyuko_shuyu', false, '周遊駅');
      if (gift && gift.ok) refilled.push('急行周遊カード（新規進呈）');
      else if (gift && gift.overflow) refilled.push('カード袋がいっぱいのため「急行周遊カード」を新規進呈できませんでした');
    }
    return refilled;
  };

  Engine.prototype.getHeliportTargets = function (playerIdx, currentId) {
    var md = (global.Momo && global.Momo.MapData) || {};
    var dists = this.getDistances(this.state.goalNodeId);
    var isOnline = !!(this.state && this.state.isOnline);
    var out = [];
    var nodes = md.nodes || [];
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (!n || n.id === currentId) continue;
      if (isOnline && n.type === 'super_card') continue;
      if (n.type === 'heliport' || n.type === 'airport' || n.type === 'super_card' || n.id === this.state.goalNodeId) {
        out.push({
          nodeId: n.id,
          name: (global.Momo && global.Momo.Util && typeof global.Momo.Util.formatNodeName === 'function')
            ? global.Momo.Util.formatNodeName(n, n.id, { isOnline: isOnline })
            : n.name,
          type: n.type,
          distToGoal: typeof dists[n.id] === 'number' ? dists[n.id] : 99
        });
      }
    }
    out.sort(function (a, b) { return a.distToGoal - b.distToGoal; });
    return out.slice(0, 12);
  };

  Engine.prototype.warpViaHeliport = function (playerIdx, targetNodeId) {
    var p = this.state.players[playerIdx];
    var md = (global.Momo && global.Momo.MapData) || {};
    var node = md.byId ? md.byId[targetNodeId] : null;
    if (!p || !node) return { ok: false };
    p.nodeId = node.id;
    p.zone = md.getZone ? md.getZone(node.id) : 'earth';
    p.prevNodeId = null;
    var bombyTransfer = this._checkBombyLandingTransfer(playerIdx, node.id);
    var holeInOne = node.id === this.state.goalNodeId;
    var distAfter = this.getPlayerGoalDistance(playerIdx);
    var holeInOneBonus = 0;
    if (holeInOne) {
      holeInOneBonus = 5000;
      p.money += holeInOneBonus;
    }
    return {
      ok: true,
      node: node,
      isHelicopterFlight: true,
      holeInOne: holeInOne,
      holeInOneBonus: holeInOneBonus,
      distToGoal: distAfter,
      bombyTransfer: bombyTransfer
    };
  };

  Engine.prototype.investRailwayMinistry = function (playerIdx) {
    this._ensureSwitchState();
    var p = this.state.players[playerIdx];
    if (!p) return { ok: false, reason: '不明' };
    if (p.railInvested) {
      var div = 10000;
      p.money += div;
      return { ok: true, alreadyInvested: true, amount: div, msg: '鉄道省から特別補助金 ' + div + '万円を受領しました！' };
    }
    var cost = 50000;
    if (p.money < cost) return { ok: false, reason: '出資金5億円（50000万円）が不足しています！' };
    p.money -= cost;
    p.railInvested = true;
    return { ok: true, alreadyInvested: false, cost: cost, msg: '鉄道省に出資完了！以後すべての「鉄道」物件収益率が永続 +5% アップ！' };
  };

  Engine.prototype.enterGalaxyExpress = function (playerIdx) {
    this._ensureSwitchState();
    var p = this.state.players[playerIdx];
    if (!p) return { ok: false };
    p.nodeId = 'galaxy_1';
    p.zone = 'galaxy';
    p.prevNodeId = null;
    this.state.pendingSteps = 0;
    this.state.stepHistory = [];
    return { ok: true, nodeId: 'galaxy_1', name: '銀河入口駅' };
  };

  Engine.prototype.enterBombirasPlanet = function (playerIdx) {
    this._ensureSwitchState();
    var p = this.state.players[playerIdx];
    if (!p) return { ok: false };
    p.nodeId = 'bombiras_1';
    p.zone = 'bombiras';
    p.prevNodeId = null;
    p.bombirasTurns = 0;
    // Discard all cards and clear Zekkocho on arrival to Bombiras Planet
    var wipedCount = Array.isArray(p.cards) ? p.cards.length : 0;
    p.cards = [];
    p.zekkochoTurns = 0;
    p._zekkochoElapsed = 0;
    if (p.buffs) {
      p.buffs.zekkochoTurns = 0;
      p.buffs.chouZekkochoTurns = 0;
    }
    this.state.pendingSteps = 0;
    this.state.stepHistory = [];
    this.state.bombiras = {
      correctDoorIdx: Math.floor(Math.random() * 3)
    };
    this._syncPlayerFlags(p);
    return {
      ok: true,
      nodeId: 'bombiras_1',
      name: 'ボンビラス星・着陸点',
      wipedCards: wipedCount,
      correctDoorIdx: this.state.bombiras.correctDoorIdx
    };
  };

  Engine.prototype._pickBombirasReturnNode = function () {
    var lookup = getMapLookup();
    var goalId = this.state && this.state.goalNodeId;
    if (lookup.byId && lookup.byId.shimoda && goalId !== 'shimoda') return lookup.byId.shimoda;
    if (lookup.byId && lookup.byId.suzu && goalId !== 'suzu') return lookup.byId.suzu;
    if (lookup.byId && lookup.byId.tokyo && goalId !== 'tokyo') return lookup.byId.tokyo;
    var props = lookup.propertyNodes || [];
    for (var i = 0; i < props.length; i++) {
      if (props[i] && props[i].id !== goalId) return props[i];
    }
    return (lookup.byId && lookup.byId.tokyo) || { id: 'tokyo', name: '東京' };
  };

  Engine.prototype.resolveBombirasEscape = function (playerIdx, doorIdx) {
    this._ensureSwitchState();
    var p = this.state.players[playerIdx];
    if (!p) return { ok: false };
    p.bombirasTurns = (p.bombirasTurns || 0) + 1;
    var winDoor = (this.state.bombiras && typeof this.state.bombiras.correctDoorIdx === 'number')
      ? this.state.bombiras.correctDoorIdx
      : Math.floor(Math.random() * 3);
    var chosenDoor = (typeof doorIdx === 'number' && doorIdx >= 0 && doorIdx <= 2) ? doorIdx : 0;
    var escaped = (chosenDoor === winDoor);
    if (escaped) {
      var retNode = this._pickBombirasReturnNode();
      p.nodeId = retNode.id;
      p.zone = 'earth';
      p.prevNodeId = null;
      p.bombirasTurns = 0;
      this.state.pendingSteps = 0;
      this.state.stepHistory = [];
      // Re-roll correct door for next visitor
      this.state.bombiras = { correctDoorIdx: Math.floor(Math.random() * 3) };
      this._syncPlayerFlags(p);
      return {
        ok: true,
        escaped: true,
        doorIdx: chosenDoor,
        winDoor: winDoor,
        destNodeId: retNode.id,
        destName: retNode.name || retNode.id
      };
    }
    // Wrong door: warp back to bombiras_1
    p.nodeId = 'bombiras_1';
    p.zone = 'bombiras';
    p.prevNodeId = null;
    this.state.pendingSteps = 0;
    this.state.stepHistory = [];
    this._syncPlayerFlags(p);
    return {
      ok: true,
      escaped: false,
      doorIdx: chosenDoor,
      winDoor: winDoor,
      destNodeId: 'bombiras_1',
      destName: 'ボンビラス星・着陸点'
    };
  };

  Engine.prototype.activateZekkocho = function (playerIdx, isChou) {
    this._ensureSwitchState();
    if (!isValidPlayerIndex(this.state, playerIdx)) return null;
    var p = this.state.players[playerIdx];
    var cfg = getConfig();
    var minT = typeof cfg.ZEKKOCHO_MIN_TURNS === 'number' ? cfg.ZEKKOCHO_MIN_TURNS : 3;
    var maxT = typeof cfg.ZEKKOCHO_MAX_TURNS === 'number' ? cfg.ZEKKOCHO_MAX_TURNS : 6;
    if (!p.buffs) p.buffs = {};
    var dur;
    var alreadyActive = !!(p.zekkochoTurns > 0 || p.buffs.zekkochoTurns > 0 || p.buffs.chouZekkochoTurns > 0);
    if (alreadyActive) {
      // 絶好調中に再発動しても開始から最大6ターン目を超えないよう上限を維持
      var baseRemain = Math.max(p.zekkochoTurns || 0, p.buffs.zekkochoTurns || 0, p.buffs.chouZekkochoTurns || 0);
      var elapsed = typeof p._zekkochoElapsed === 'number' ? Math.max(0, p._zekkochoElapsed) : 0;
      var maxRemain = Math.max(0, maxT - elapsed);
      dur = Math.min(Math.max(baseRemain, minT), maxRemain);
    } else {
      p._zekkochoElapsed = 0;
      dur = minT + Math.floor(Math.random() * Math.max(1, maxT - minT + 1));
    }
    dur = Math.max(0, Math.min(maxT, Math.floor(dur)));
    p._zekkochoCooldown = 0;
    if (isChou && dur > 0) {
      p.buffs.chouZekkochoTurns = dur;
      p.buffs.zekkochoTurns = dur;
      p.zekkochoTurns = dur;
    } else {
      p.buffs.chouZekkochoTurns = 0;
      p.buffs.zekkochoTurns = dur;
      p.zekkochoTurns = dur;
      if (dur <= 0) p._zekkochoElapsed = 0;
    }
    this._syncPlayerFlags(p);
    return { playerIdx: playerIdx, isChou: !!(isChou && dur > 0), turns: dur };
  };

  var _origRollDice = Engine.prototype.rollDiceForCurrentPlayer;
  Engine.prototype.rollDiceForCurrentPlayer = function (cardUidOpt, customStepsOpt) {
    this._ensureSwitchState();
    var p = this.getCurrentPlayer();
    var cfg = getConfig();
    var maxDiceCap = (typeof cfg.MAX_DICE_COUNT === 'number' && cfg.MAX_DICE_COUNT >= 1) ? cfg.MAX_DICE_COUNT : 6;
    var isSpecialZone = !!(p && (p.zone === 'galaxy' || p.zone === 'bombiras'));
    var moveLimit = (p && !p.sleepTurns && !isSpecialZone) ? this.getTurnMovementLimit(p.idx) : 6;
    if (cardUidOpt && p && !isSpecialZone && moveLimit < 6) {
      var cardInstChk = null;
      for (var ci = 0; ci < (p.cards || []).length; ci++) {
        if (p.cards[ci] && p.cards[ci].uid === cardUidOpt) { cardInstChk = p.cards[ci]; break; }
      }
      var cardDefChk = cardInstChk ? getCardDef(cardInstChk) : null;
      if (cardDefChk && isRouteCard(cardDefChk)) {
        return { ok: false, reason: '通行止めや行き止まりで進めるマスが少ないため、この移動カードは使えません。' };
      }
    }
    var mustRevTarget = null;
    if (p && !(p.sleepTurns > 0) && p.reverseDriveTurns > 0) {
      p.reverseDriveTurns -= 1;
      var revCand = p._reverseMustFirstStepId || p._reverseTargetNodeId || p.prevNodeId || null;
      var revAdj = (getMapLookup().adj && getMapLookup().adj[p.nodeId]) || [];
      if (revCand && revAdj.indexOf(revCand) !== -1 && !(this.state.unchis && this.state.unchis[revCand] > 0)) {
        mustRevTarget = revCand;
      }
      p._reverseTargetNodeId = null;
    }
    var engine = this;
    function finishRoll(result) {
      if (!result || !result.ok || result.totalSteps <= 6 || isSpecialZone || !Object.keys(engine.state.unchis).length) return result;
      var available = engine.getReachableDestinations(result.totalSteps, p.idx, true).maxSteps;
      if (available >= result.totalSteps) return result;

      // Keep the displayed faces and the movement budget equal on short routes.
      var remaining = available;
      var values = [];
      result.diceValues.forEach(function (face) {
        if (remaining <= 0) return;
        var shown = Math.min(face, remaining);
        values.push(shown);
        remaining -= shown;
      });
      result.diceValues = result.dice = values;
      result.totalSteps = result.total = available;
      result.diceCount = values.length;
      engine.state.lastDiceValues = values.slice();
      engine.state.pendingSteps = available;
      return result;
    }
    var oidonRoll = !!(p && p.buffs && p.buffs.oidonRollPending);
    if (p && !p.sleepTurns && !cardUidOpt && !isSpecialZone && (moveLimit < 6 || oidonRoll)) {
      if (oidonRoll) p.buffs.oidonRollPending = false;
      if (p.ecoDiceTurns > 0) {
        p.ecoDiceTurns -= 1;
        moveLimit = Math.min(moveLimit, 3);
      }
      if (p.gyuhoTurns > 0) moveLimit = Math.min(moveLimit, 1);
      var steps = moveLimit ? 1 + Math.floor(Math.random() * moveLimit) : 0;
      var dice = steps ? [steps] : [];
      p.prevNodeId = null;
      p._reverseMustFirstStepId = mustRevTarget;
      this.state.stepHistory = [];
      this.state.lastDiceValues = dice.slice();
      this.state.pendingSteps = steps;
      this.state.turnStepSeed = Math.floor(Math.random() * 4294967296);
      this.state.phase = steps ? 'moving' : 'idle';
      return {
        ok: true, skipped: !steps, diceValues: dice, totalSteps: steps,
        forcedBy: oidonRoll ? 'oidon' : 'limited_route', reason: steps ? '' : '進めるマスがないため、このターンは移動できません。'
      };
    }
    if (p && customStepsOpt == null && !cardUidOpt) {
      if (p.ecoDiceTurns > 0) {
        p.ecoDiceTurns -= 1;
        var ecoVal = 1 + Math.floor(Math.random() * 3);
        var ecoRes = _origRollDice.call(this, null, ecoVal);
        if (ecoRes && !ecoRes.skipped) {
          this.state.pendingSteps = ecoVal;
          this.state.lastDiceValues = [ecoVal];
          this.state.phase = 'moving';
          ecoRes.diceValues = [ecoVal];
          ecoRes.dice = [ecoVal];
          ecoRes.totalSteps = ecoVal;
          ecoRes.total = ecoVal;
          ecoRes.isEcoDice = true;
          ecoRes.forcedBy = 'eco_dice';
        }
        p._reverseMustFirstStepId = mustRevTarget;
        return ecoRes;
      }
      if (p.buffs && p.buffs.chouZekkochoTurns > 0 && !(p.gyuhoTurns > 0)) {
        var chouCnt = Math.min(maxDiceCap, 6);
        var d6 = [];
        var s6 = 0;
        for (var i = 0; i < chouCnt; i++) { var v6 = 1 + Math.floor(Math.random() * 6); d6.push(v6); s6 += v6; }
        var r6 = _origRollDice.call(this, null, s6);
        if (r6 && !r6.skipped) {
          this.state.pendingSteps = s6;
          this.state.lastDiceValues = d6.slice();
          this.state.phase = 'moving';
          r6.diceValues = d6;
          r6.dice = d6;
          r6.diceCount = chouCnt;
          r6.totalSteps = s6;
          r6.total = s6;
          r6.isChouZekkocho = true;
          r6.forcedBy = 'chou_zekkocho';
        }
        p._reverseMustFirstStepId = mustRevTarget;
        return finishRoll(r6);
      }
      if (p.buffs && (p.buffs.zekkochoTurns > 0 || p.zekkochoTurns > 0) && !(p.gyuhoTurns > 0)) {
        var zCnt = Math.min(maxDiceCap, 3 + Math.floor(Math.random() * 3));
        var dz = [];
        var sz = 0;
        for (var k = 0; k < zCnt; k++) { var vz = 1 + Math.floor(Math.random() * 6); dz.push(vz); sz += vz; }
        var rz = _origRollDice.call(this, null, sz);
        if (rz && !rz.skipped) {
          this.state.pendingSteps = sz;
          this.state.lastDiceValues = dz.slice();
          this.state.phase = 'moving';
          rz.diceValues = dz;
          rz.dice = dz;
          rz.diceCount = zCnt;
          rz.totalSteps = sz;
          rz.total = sz;
          rz.isZekkocho = true;
          rz.forcedBy = 'zekkocho';
        }
        p._reverseMustFirstStepId = mustRevTarget;
        return finishRoll(rz);
      }
    }
    var rollOut = _origRollDice.call(this, cardUidOpt, customStepsOpt);
    if (p) p._reverseMustFirstStepId = (rollOut && rollOut.skipped) ? null : mustRevTarget;
    return finishRoll(rollOut);
  };

  var _origStepMove = Engine.prototype.stepMove;
  Engine.prototype.stepMove = function (targetNeighborId) {
    this._ensureSwitchState();
    var p = this.getCurrentPlayer();
    var res = _origStepMove.call(this, targetNeighborId);
    if (!res || !res.ok || !p) return res;
    if (res.undone) return res;
    var entry = this.state.stepHistory[this.state.stepHistory.length - 1];
    var md = (global.Momo && global.Momo.MapData) || {};
    var node = md.byId ? md.byId[p.nodeId] : null;
    if (!Array.isArray(res.events)) res.events = [];

    // 1. Oidon Steal on pass or stop!
    if (this.state.oidon && this.state.oidon.holderIdx >= 0 && this.state.oidon.holderIdx !== p.idx) {
      var oHolder = this.state.players[this.state.oidon.holderIdx];
      if (oHolder && oHolder.nodeId === p.nodeId) {
        var oldH = this.state.oidon.holderIdx;
        entry.oidonHolderBefore = oldH;
        entry.oidonTurnsLeftBefore = typeof this.state.oidon.turnsLeft === 'number' ? this.state.oidon.turnsLeft : 0;
        this.state.oidon.holderIdx = p.idx;
        res.events.push({
          type: 'oidon_stolen',
          fromIdx: oldH,
          fromName: oHolder.name,
          toIdx: p.idx,
          toName: p.name,
          nodeId: p.nodeId
        });
      }
    }

    // 2. Railway Passing Royalty
    if (node && Array.isArray(node.properties)) {
      var yearFactor = 1 + 0.2 * Math.max(0, (this.state.currentYear || 1) - 1);
      for (var i = 0; i < node.properties.length; i++) {
        var pr = node.properties[i];
        if (pr && (pr.category === '鉄道' || pr.isRailway)) {
          var own = this.state.propertyOwners[pr.id];
          if (own && own.ownerIdx !== p.idx) {
            var owner = own.ownerIdx;
            var royalty = Math.round(400 * yearFactor);
            if (!entry.railwayCredits) entry.railwayCredits = {};
            entry.railwayCredits[owner] = (entry.railwayCredits[owner] || 0) + royalty;
            this.state.railwayPassTotals[owner] = (this.state.railwayPassTotals[owner] || 0) + royalty;
          }
        }
      }
    }

    // 3. Galaxy 21 finish & Bombiras Escape Door stop extra steps cleanly!
    if (p.nodeId === 'galaxy_21' || (node && node.type === 'galaxy_goal')) {
      this.state.pendingSteps = 0;
      res.remainingSteps = 0;
      res.reachedGalaxyEnd = true;
    } else if (node && node.type === 'bombiras_escape') {
      this.state.pendingSteps = 0;
      res.remainingSteps = 0;
      res.reachedBombirasDoor = true;
    }
    return res;
  };

  var _origUseCard = Engine.prototype.useCard;
  Engine.prototype.useCard = function (playerIdx, cardUid, targetPayload) {
    this._ensureSwitchState();
    var p = this.state.players[playerIdx];
    var found = null;
    var foundIdx = -1;
    if (p && Array.isArray(p.cards)) {
      for (var i = 0; i < p.cards.length; i++) {
        if (p.cards[i] && p.cards[i].uid === cardUid) { found = p.cards[i]; foundIdx = i; break; }
      }
    }
    if (found) {
      var fDef = getCardDef(found);
      var specialWrapperIds = {
        ginga_tetsudo: true,
        chou_zekkocho: true,
        zekkocho: true,
        bombiras_escape_card: true,
        buttobi_shuyu: true,
        bukken_tobi_shuyu: true
      };
      if (specialWrapperIds[found.id]) {
        var chkSpec = this.canUseCard(playerIdx, cardUid);
        if (!chkSpec || !chkSpec.ok) return chkSpec;
      }
      var fName = (fDef && fDef.name) || found.id;
      if (found.id === 'ginga_tetsudo') {
        p.cards.splice(foundIdx, 1);
        this._syncPlayerFlags(p);
        var gx = this.enterGalaxyExpress(playerIdx);
        return { ok: true, card: found, cardId: found.id, cardName: fName, effectType: 'galaxy_warp', action: 'galaxy_warp', isGalaxyWarp: true, destNodeId: 'galaxy_1', destName: gx.name, finishTurn: false, message: fName + '発動！全21マスの宇宙路線・銀河鉄道へ出発！' };
      }
      if (found.id === 'chou_zekkocho') {
        p.cards.splice(foundIdx, 1);
        this._syncPlayerFlags(p);
        this.activateZekkocho(playerIdx, true);
        return { ok: true, card: found, cardId: found.id, cardName: fName, effectType: 'zekkocho', action: 'chou_zekkocho', isChouZekkocho: true, turns: p.buffs.chouZekkochoTurns, message: fName + '発動！虹のオーラで超・絶好調に突入！' };
      }
      if (found.id === 'zekkocho') {
        p.cards.splice(foundIdx, 1);
        this._syncPlayerFlags(p);
        this.activateZekkocho(playerIdx, false);
        return { ok: true, card: found, cardId: found.id, cardName: fName, effectType: 'zekkocho', action: 'zekkocho', isZekkocho: true, turns: p.buffs.zekkochoTurns, message: fName + '発動！黄金のオーラで絶好調に突入！' };
      }
      if (found.id === 'bombiras_escape_card') {
        p.cards.splice(foundIdx, 1);
        this._syncPlayerFlags(p);
        p.nodeId = 'tokyo';
        p.zone = 'earth';
        p.prevNodeId = null;
        p.bombirasTurns = 0;
        var escBombyTx = this._checkBombyLandingTransfer(playerIdx, 'tokyo');
        var escStop = this.resolveStopOnNode('tokyo');
        var escMsg = fName + '発動！ボンビラス星から地球の東京へ生還した！';
        if (escBombyTx) escMsg += ' さらに 貧乏神を ' + escBombyTx.toName + '社長に なすりつけた！！';
        return { ok: true, card: found, cardId: found.id, cardName: fName, effectType: 'warp', action: 'warp', movedTo: 'tokyo', destNodeId: 'tokyo', destName: '東京', isHelicopterFlight: true, bombyTransfer: escBombyTx, stopResult: escStop, message: escMsg };
      }
      if (found.id === 'buttobi_shuyu' || found.id === 'bukken_tobi_shuyu') {
        var md = (global.Momo && global.Momo.MapData) || {};
        var unchisMap = (this.state && this.state.unchis) || {};
        var target;
        if (found.id === 'bukken_tobi_shuyu') {
          var selected = this._pickPropertyWarpTarget(found.id, playerIdx, targetPayload && targetPayload.nodeId);
          if (!selected) return { ok: false, reason: '移動できる物件駅を選んでください。' };
          target = md.byId[selected.nodeId];
        } else {
          target = pickRandom((md.nodes || []).filter(function (n) {
            return n && !n.isAirRoute && n.id !== p.nodeId && n.region !== 'galaxy' &&
              n.region !== 'bombiras' && !(unchisMap[n.id] > 0);
          }));
        }
        if (found.usesLeft == null) found.usesLeft = (fDef && fDef.uses) || 4;
        found.usesLeft -= 1;
        if (found.usesLeft <= 0) p.cards.splice(foundIdx, 1);
        this._syncPlayerFlags(p);
        if (target) {
          p.nodeId = target.id;
          p.zone = 'earth';
          p.prevNodeId = null;
          p.bombirasTurns = 0;
          var shuyuBombyTx = this._checkBombyLandingTransfer(playerIdx, target.id);
          var distG = this.getPlayerGoalDistance(playerIdx);
          var hole = target.id === this.state.goalNodeId;
          var hBonus = hole ? 5000 : 0;
          if (hBonus) p.money += hBonus;
          var shuyuDestLabel = (global.Momo && global.Momo.Util && typeof global.Momo.Util.formatNodeName === 'function')
            ? global.Momo.Util.formatNodeName(target, target.id)
            : (target.name || target.id);
          var shuyuMsg = fName + 'で「' + shuyuDestLabel + '」へヘリ空輸完了！';
          if (shuyuBombyTx) shuyuMsg += ' さらに 貧乏神を ' + shuyuBombyTx.toName + '社長に なすりつけた！！';
          return {
            ok: true,
            card: found,
            cardId: found.id,
            cardName: fName,
            effectType: 'helicopter_warp',
            action: 'helicopter_warp',
            isHelicopterFlight: true,
            movedTo: target.id,
            destNodeId: target.id,
            destName: shuyuDestLabel,
            distToGoal: distG,
            holeInOne: hole,
            holeInOneBonus: hBonus,
            bombyTransfer: shuyuBombyTx,
            needsStopResolve: true,
            message: shuyuMsg
          };
        }
      }
    }
    var orig = _origUseCard.call(this, playerIdx, cardUid, targetPayload);
    if (orig && orig.ok && found && (found.id === 'buttobi' || found.id === 'hoshi_tobi' || found.id === 'bukken_tobi' || found.id === 'kita_he' || found.id === 'kin_buttobi')) {
      orig.isHelicopterFlight = true;
      orig.distToGoal = this.getPlayerGoalDistance(playerIdx);
      if (orig.stopResult && orig.stopResult.goalReached) {
        orig.holeInOne = true;
        orig.holeInOneBonus = 5000;
        if (p) p.money += 5000;
      }
    }
    return orig;
  };


  // Count months and completed turns globally, so passing the visitor cannot reset its cycle.
  Engine.prototype._advanceBombyForm = function (player) {
    var state = this.state;
    var bomby = state.bomby;
    if (!bomby || bomby.holderIdx < 0) return null;
    var holder = state.players[bomby.holderIdx];
    if (!holder) return null;

    var month = monthNumber(state);
    var turn = state.turnNumber;
    var limits = eventLimiter(state);
    var pCount = Math.max(1, Array.isArray(state.players) ? state.players.length : 4);
    if (!Array.isArray(bomby.transformHistoryMonths)) bomby.transformHistoryMonths = [];

    var from = bomby.form || 'normal';
    var to;
    if (from !== 'normal') {
      // Saves from older versions start their remaining lifetime when first loaded.
      if (!Number.isInteger(bomby.revertByTurn)) bomby.revertByTurn = turn + pCount * 3;
      if (turn + 1 < bomby.revertByTurn) return null;
      to = 'normal';
      bomby.revertByTurn = null;
      limits.bombyTransformMonth = month + 7;
    } else {
      if (!Number.isInteger(bomby.transformByMonth)) bomby.transformByMonth = month + 23;
      var lastTurnOfMonth = state.currentPlayerIdx === state.players.length - 1 && !(player.buffs && player.buffs.extraTurn);
      var due = month >= bomby.transformByMonth;
      if (holder.idx !== player.idx && !(due && lastTurnOfMonth)) return null;

      var recentTransforms = 0;
      for (var ti = 0; ti < bomby.transformHistoryMonths.length; ti++) {
        if ((month - bomby.transformHistoryMonths[ti]) < 24) {
          recentTransforms++;
        }
      }
      var chance = recentTransforms === 0 ? 0.065 : 0.011;
      var canRoll = month >= 4 && month >= limits.bombyTransformMonth &&
        month >= limits.rareBeatMonth && bomby.turnsHeld >= 2;
      if (!due && (!canRoll || Math.random() >= chance)) return null;

      var EVOLVED_FORMS = ['mini', 'pokon', 'big', 'king', 'destroy'];
      to = EVOLVED_FORMS[Math.floor(Math.random() * EVOLVED_FORMS.length)];
      bomby.transformHistoryMonths.push(month);
      bomby.transformHistoryMonths = bomby.transformHistoryMonths.filter(function (tm) {
        return (month - tm) <= 48;
      });
      bomby.transformByMonth = month + 24;
      bomby.revertByTurn = turn + pCount * 3 + 1;
      if (to === 'king' || to === 'destroy') bomby.kingAppeared = true;
    }

    bomby.form = to;
    bomby.turnsHeld = 0;
    limits.rareBeatMonth = Math.max(limits.rareBeatMonth, month + 2);
    var formDef = global.Momo.ContentData.BOMBIES[to];
    return {
      type: 'char_entrance',
      charId: 'bomby_' + to,
      name: formDef.name,
      role: 'bomby_transform',
      fromForm: from,
      targetIdx: holder.idx,
      quote: to === 'normal' ? 'いつもの貧乏神にもどった！' : formDef.transformQuote
    };
  };

  // 移動・徴収・資産の変更は進行役で確定する。演出側は受け取った結果を表示するだけ。
  Engine.prototype._resolvePrank = function (p, action, scale) {
    var state = this.state, md = getMap(), id = action.id;
    var result = { cost: 0, effect: action.effect || 'wind', text: '', destination: '' };
    var money = global.Momo.Util.formatMoney;
    function die() { return 1 + Math.floor(Math.random() * 6); }
    function choose(items) { return items[Math.floor(Math.random() * items.length)]; }
    function bill(cause, cost) {
      result.cost = Math.max(0, Math.round(cost));
      result.effect = result.cost ? 'coins' : '';
      result.text = cause + (result.cost ? '　' + money(result.cost) + 'を支払った！' : '　支払いはなし！');
      return result;
    }
    if (result.effect === 'wind') {
      var blocked = state.unchis || {};
      var distance = this.getDistances(state.goalNodeId);
      var from = this.getDistances(p.nodeId);
      var stations = (md.nodes || []).filter(function (n) {
        if (!n || !n.name || n.type !== 'property' || n.id === p.nodeId || n.id === state.goalNodeId ||
            blocked[n.id] > 0 || n.region === 'galaxy' || n.region === 'bombiras' || !(distance[n.id] > 0)) return false;
        if (id === 'wrong_platform') return from[n.id] > 0 && from[n.id] <= 6;
        if (id === 'pokon_headwind') return distance[n.id] > distance[p.nodeId] && from[n.id] <= 15;
        return true;
      });
      if (!stations.length || p.zone === 'galaxy' || p.zone === 'bombiras') {
        result.effect = '';
        result.text = '列車が線路に踏みとどまった！　移動はなし！';
        return result;
      }
      var dest = choose(stations);
      p.nodeId = dest.id;
      p.zone = 'earth';
      p.prevNodeId = p._reverseTargetNodeId = p._reverseMustFirstStepId = null;
      p.reverseDriveTurns = 0;
      result.destination = dest.name;
      result.text = (id === 'wrong_platform' ? '乗り換え先を間違えた！' :
        id === 'pokon_headwind' ? '向かい風で目的地が遠のいた！' : 'ハックション！　列車ごとひとっ飛び！') +
        '　「' + dest.name + '」に到着！';
      return result;
    }
    if (id === 'over_baggage') {
      return bill('手札' + p.cards.length + '枚に手荷物料金がかかった！', roundToHundred(p.cards.length * 400 * scale));
    }
    if (id === 'lunch_train') {
      var boxes = die() * 1000;
      return bill('貸し切り列車に駅弁を' + boxes + '個も注文した！', roundToHundred(boxes * 0.5 * scale));
    }
    if (id === 'mini_bank') return bill('1000万円未満の端数を貯金箱に入れちゃった！', Math.max(0, p.money) % 1000);
    if (id === 'mini_sweets') {
      var rolls = die();
      return bill('サイコロの目は' + rolls + '！　わたあめの屋台を' + rolls + '台お買い上げ！', rolls * 100);
    }
    if (id === 'mini_post') {
      var friends = state.players.filter(function (other) { return other.idx !== p.idx; });
      friends.forEach(function (other) { other.money += 100; });
      return bill('ほかの社長' + friends.length + '人に100万円ずつ同封して絵はがきを送った！', friends.length * 100);
    }
    if (id === 'pokon_spill') {
      return bill('つむじ風が財布を直撃！　持ち金の1割が舞い散った！', Math.floor(Math.max(0, p.money) / 10));
    }
    if (id === 'big_interest') {
      var a = die(), b = die();
      var fee = Math.max(2000, Math.max(0, -p.money) * 0.02) * (a + b) * (a === b ? 2 : 1);
      return bill('出目は' + a + 'と' + b + '！' + (a === b ? '　ゾロ目で利息が倍に！' : '　臨時の利息が発生！'), roundToHundred(fee));
    }
    if (id === 'big_weight') {
      p.gyuhoTurns = Math.max(p.gyuhoTurns || 0, 1);
      result.text = 'ビッグボンビーが重すぎる！　次のターンは牛歩で1マスしか進めない！';
      return result;
    }
    if (id === 'king_tribute') {
      var count = p.properties.length;
      return bill('物件' + count + '件分の献上金を要求された！', roundToHundred(Math.min(count, 12) * 2500 * scale));
    }
    if (id === 'destroy_track') {
      var lines = (getMapLookup().adj[p.nodeId] || []).length;
      return bill('駅から伸びる線路' + lines + '本を焼き尽くされた！　復旧費として', roundToHundred(lines * 3500 * scale));
    }
    if (result.effect === 'cards') {
      var valid = p.cards.filter(function (card) {
        var def = getCardDef(card);
        return def && !def.isDevil && def.category !== 'devil' && def.keepable !== false &&
          (id === 'destroy_fuel' || card.usesLeft > 1);
      });
      if (!valid.length) return bill('狙えるカードがないので車両を修理！', roundToHundred((id === 'pokon_punch' ? 800 : 4500) * scale));
      if (id === 'king_last_ride') {
        valid.forEach(function (card) { card.usesLeft = 1; });
        result.text = '周遊カード' + valid.length + '枚の残り回数が1回になった！';
      } else if (id === 'pokon_punch') {
        var ticket = choose(valid);
        ticket.usesLeft -= 1;
        result.text = '「' + getCardDef(ticket).name + '」に風穴が！　あと' + ticket.usesLeft + '回しか使えない！';
      } else {
        var fuel = valid.sort(function (left, right) { return (getCardDef(right).price || 0) - (getCardDef(left).price || 0); })[0];
        p.cards.splice(p.cards.indexOf(fuel), 1);
        this._syncPlayerFlags(p);
        result.text = '手札の「' + getCardDef(fuel).name + '」がボイラーの燃料になった！';
      }
      return result;
    }
    var owned = p.properties.map(function (pid) { return md.getPropertyById(pid); }).filter(Boolean);
    if (!owned.length) return bill('物件がないので解体の出張費を請求された！', roundToHundred(3000 * scale));
    var victims;
    if (id === 'king_auction') {
      victims = [owned.sort(function (left, right) { return right.price - left.price; })[0]];
      result.text = '一番高い「' + victims[0].name + '」を没収された！';
    } else if (id === 'big_mortgage') {
      victims = [choose(owned)];
      var payout = Math.round(victims[0].price / 4);
      p.money += payout;
      result.text = '「' + victims[0].name + '」を定価の4分の1の' + money(payout) + 'で手放した！';
    } else if (id === 'destroy_block') {
      var station = choose(owned);
      victims = owned.filter(function (shop) { return shop.stationId === station.stationId; }).slice(0, 3);
      result.text = station.stationName + 'の物件' + victims.length + '件が消滅！　' +
        victims.map(function (shop) { return shop.name; }).join('、');
    } else {
      throw new Error('Unknown prank: ' + id);
    }
    victims.forEach(function (victim) { delete state.propertyOwners[victim.id]; });
    this._recomputeMonopoliesAndOwnership();
    return result;
  };

  Engine.prototype._runBombyEndTurn = function (p, entranceEvent) {
    this._ensureSwitchState();
    var bomby = this.state.bomby;
    if (!bomby || bomby.holderIdx !== p.idx) return null;

    var c = (global.Momo && global.Momo.ContentData) || {};
    var bombies = c.BOMBIES || {};
    var md = (global.Momo && global.Momo.MapData) || {};
    var formDef = bombies[bomby.form] || bombies.normal || { id: 'normal', name: '貧乏神', actions: [] };
    bomby.turnsHeld = (bomby.turnsHeld || 0) + 1;
    if (p.stats) p.stats.bombyTurns = (p.stats.bombyTurns || 0) + 1;
    var transformedTo = entranceEvent ? bomby.form : null;

    var timeBombMsg = '';
    if (bomby.timeBomb) {
      bomby.timeBomb.countdown -= 1;
      if (bomby.timeBomb.countdown <= 0) {
        var tbDmg = roundToHundred(12000 + (this.state.currentYear || 1) * 4000);
        p.money -= tbDmg;
        if (p.stats) p.stats.bombyDamage = (p.stats.bombyDamage || 0) + tbDmg;
        var destroyedProperty = p.properties.length > 0;
        if (destroyedProperty) {
          var lostPid = p.properties[Math.floor(Math.random() * p.properties.length)];
          delete this.state.propertyOwners[lostPid];
          this._recomputeMonopoliesAndOwnership();
        }
        bomby.timeBomb = null;
        timeBombMsg = '【時限爆弾 大爆発！！】' + p.name + ' に ' + tbDmg + '万円の被害' + (destroyedProperty ? '。物件1件も失った！' : '！');
      } else {
        timeBombMsg = '【時限爆弾 カウントダウン：あと ' + bomby.timeBomb.countdown + 'ターン】';
      }
    }

    var defender = '';
    if (this._playerHasHeroAt(p.idx, 'okayama') && Math.random() < 0.28) {
      defender = '吉備津彦・桃太郎のきびだんごパワー';
    } else if (this._playerHasHeroAt(p.idx, 'kumamoto') && Math.random() < 0.35) {
      defender = '加藤清正の熊本城守備';
    }
    if (defender) {
      return {
        form: bomby.form, formDef: formDef, blocked: true,
        text: (timeBombMsg ? timeBombMsg + '\n' : '') + defender + 'で ' + formDef.name + ' の悪行を防いだ！',
        amountLost: 0, transformedTo: transformedTo, entranceEvent: entranceEvent, timeBombMsg: timeBombMsg
      };
    }

    var acts = Array.isArray(formDef.actions) && formDef.actions.length ? formDef.actions : [{ id: 'noop', name: 'おとなしくしていた', desc: '今月は何もしてこなかった！' }];
    var pool = acts.filter(function (a) { return (a.id || a.type) !== bomby.lastActionId; });
    if (!pool.length) pool = acts;
    var action = pool[Math.floor(Math.random() * pool.length)];
    var actId = action.id || action.type || 'noop';
    bomby.lastActionId = actId;
    var year = this.state.currentYear || 1;
    var modeMult = this.state.mode === 'battle3' ? 1.5 : 1.0;
    var scale = (1 + (year - 1) * 0.25) * modeMult;
    var amountLost = 0;
    var detailText = action.desc || action.text || '';
    var interactiveQuiz = null;
    var prank = null;

    if (action.effect || actId === 'sneeze_blow') {
      prank = this._resolvePrank(p, action, scale);
      amountLost = prank.cost;
      detailText = prank.text;
      p.money -= amountLost;
    } else if (actId === 'card_double_buy') {
      var shopPool = (c.CARDS || []).filter(function (x) { return x && x.price > 0 && x.category !== 'devil'; });
      var pickedC = shopPool.length ? shopPool[Math.floor(Math.random() * shopPool.length)] : null;
      if (pickedC) {
        amountLost = roundToHundred(pickedC.price * 2);
        p.money -= amountLost;
        var dbGive = this._giveCard(p, pickedC.id, true, '貧乏神');
        var displacedName = dbGive.replacedName;
        if (dbGive && dbGive.replaced && displacedName) {
          detailText = '「' + pickedC.name + '」を定価の2倍（' + amountLost + '万円）で買ってきたなのねん！（袋が満杯のため「' + displacedName + '」と入れ替わった！）';
        } else if (dbGive && dbGive.overflow && !dbGive.ok) {
          detailText = '「' + pickedC.name + '」を定価の2倍（' + amountLost + '万円）で買ってきたが、袋がデビル系で満杯だったなのねん！';
        } else {
          detailText = '「' + pickedC.name + '」を定価の2倍（' + amountLost + '万円）で買ってきたなのねん！';
        }
      }
    } else if (actId === 'paid_lottery') {
      var fee = roundToHundred(1500 * scale);
      p.money -= fee;
      if (Math.random() < 0.22) {
        var winL = roundToHundred(4500 * scale);
        p.money += winL;
        detailText = '参加費' + fee + '万円で福引…なんと当たり ' + winL + '万円獲得！';
      } else {
        amountLost = fee;
        detailText = '参加費' + fee + '万円を払って福引…ハズレのティッシュなのねん！';
      }
    } else if (actId === 'train_renewal') {
      amountLost = roundToHundred((2200 + Math.random() * 2000) * scale);
      p.money -= amountLost;
      detailText = '列車をド派手に改造して請求額 ' + amountLost + '万円なのねん！';
    } else if (actId === 'bomby_quiz') {
      var quizzes = Array.isArray(c.BOMBY_QUIZZES) ? c.BOMBY_QUIZZES : [];
      var qz = quizzes.length ? quizzes[Math.floor(Math.random() * quizzes.length)] : null;
      if (qz) {
        var penalty = roundToHundred(2500 * scale);
        this.state.pendingBombyQuiz = { playerIdx: p.idx, q: qz.q, choices: qz.choices.slice(), answerIdx: qz.answerIdx, explain: qz.explain, penalty: penalty };
        interactiveQuiz = this.state.pendingBombyQuiz;
        detailText = '貧乏神クイズ出題！正解すれば無罪、不正解なら ' + penalty + '万円！';
      }
    } else if (actId === 'sell_property_half' || actId === 'sell_property') {
      if (p.properties.length > 0) {
        var spid = p.properties[Math.floor(Math.random() * p.properties.length)];
        var sinfo = md.getPropertyById ? md.getPropertyById(spid) : null;
        var halfVal = sinfo ? Math.max(500, Math.round(sinfo.price * 0.5)) : 1000;
        delete this.state.propertyOwners[spid];
        this._recomputeMonopoliesAndOwnership();
        p.money += halfVal;
        detailText = (sinfo ? sinfo.name : '物件') + ' を勝手に半額（' + halfVal + '万円）で売却した！';
      } else {
        amountLost = roundToHundred(1200 * scale);
        p.money -= amountLost;
      }
    } else if (actId === 'drop_unchi') {
      detailText = this._dropBombyUnchi(5);
    } else if (actId === 'reverse_drive') {
      var revAdj = (md.adj && md.adj[p.nodeId]) || [];
      var unchisRev = (this.state && this.state.unchis) || {};
      var validRev = (p.prevNodeId && revAdj.indexOf(p.prevNodeId) !== -1 && !(unchisRev[p.prevNodeId] > 0))
        ? p.prevNodeId
        : null;
      if (!validRev && revAdj.length > 0) {
        var openRev = revAdj.filter(function (nid) { return !(unchisRev[nid] > 0); });
        if (openRev.length > 0) validRev = openRev[0];
      }
      if (validRev) {
        p.reverseDriveTurns = 1;
        p._reverseTargetNodeId = validRev;
        p._reverseMustFirstStepId = validRev;
        detailText = '「折り返し運転の呪い！」次のターンは来た道を引き返すのねん！';
      } else {
        detailText = '折り返し運転をしようとしたが、戻れる線路がなかったのねん！';
      }
    } else if (actId === 'kawara_wari') {
      var tiles = 4 + Math.floor(Math.random() * 11);
      amountLost = roundToHundred(tiles * 280 * scale);
      p.money -= amountLost;
      detailText = '瓦を' + tiles + '枚ぶち割って修繕費 ' + amountLost + '万円なのねん！';
    } else if (actId === 'eco_dice') {
      p.ecoDiceTurns = 1;
      detailText = '「省エネサイコロ！」次のサイコロは1〜3しか出ないのねん！';
    } else if (actId === 'lose_money_tiny' || actId === 'lose_money_tiny_2') {
      amountLost = roundToHundred((300 + Math.random() * 400) * scale);
      p.money -= amountLost;
      detailText = actId === 'lose_money_tiny_2' ? '落とした切符を' + amountLost + '万円で買い直した！' : 'ミニボンビーにおこづかい ' + amountLost + '万円をあげたのねん！';
    } else if (actId === 'big_debt_dice') {
      var dieB = 1 + Math.floor(Math.random() * 6);
      var baseDebt = Math.max(2500, Math.abs(Math.min(0, p.money)) * 0.18);
      amountLost = roundToHundred(baseDebt * dieB * 0.35 + 1500 * dieB);
      p.money -= amountLost;
      detailText = 'ビッグボンビーの出目「' + dieB + '」！借金が ' + amountLost + '万円も膨れ上がった！！';
    } else if (actId === 'hurricane_sweep' || actId === 'destroy_property') {
      var blownNames = [];
      for (var hp = 0; hp < 3 && p.properties.length > 0; hp++) {
        var bpid = p.properties[Math.floor(Math.random() * p.properties.length)];
        var bpInfo = md.getPropertyById ? md.getPropertyById(bpid) : null;
        if (bpInfo) blownNames.push(p.name + 'の' + bpInfo.name);
        delete this.state.propertyOwners[bpid];
        this._recomputeMonopoliesAndOwnership();
      }
      var curAdj = ((md.adj && md.adj[p.nodeId]) || []).concat([p.nodeId]);
      for (var oi = 0; oi < this.state.players.length; oi++) {
        var other = this.state.players[oi];
        if (!other || other.idx === p.idx) continue;
        if (curAdj.indexOf(other.nodeId) !== -1 && other.properties.length > 0) {
          var rpid = other.properties[Math.floor(Math.random() * other.properties.length)];
          var rpInfo = md.getPropertyById ? md.getPropertyById(rpid) : null;
          if (rpInfo) blownNames.push('巻き添え:' + other.name + 'の' + rpInfo.name);
          delete this.state.propertyOwners[rpid];
          this._recomputeMonopoliesAndOwnership();
        }
      }
      detailText = blownNames.length ? ('ポコンのハリケーンで【' + blownNames.join('・') + '】が吹き飛んだ！') : 'ハリケーン発生！持ち金が飛ばされた！';
      if (!blownNames.length) { amountLost = roundToHundred(3500 * scale); p.money -= amountLost; }
    } else if (actId === 'king_black_dice_10' || actId === 'king_dice10') {
      var blackDiceRolls = [];
      var sum10 = 0;
      for (var d10 = 0; d10 < 10; d10++) {
        var bdVal = 1 + Math.floor(Math.random() * 6);
        blackDiceRolls.push(bdVal);
        sum10 += bdVal;
      }
      var yearMult10 = 1 + 0.35 * Math.max(0, (this.state.currentYear || 1) - 1);
      amountLost = roundToHundred(sum10 * 600 * scale * yearMult10);
      p.money -= amountLost;
      detailText = '恐怖の黒いサイコロ10個振り！！出目合計「' + sum10 + '」で ' + amountLost + '万円を没収された！！';
      var blackDiceExtra = { blackDiceRolls: blackDiceRolls, isBlackDice: true, diceSum: sum10 };
    } else if (actId === 'king_discard_props_dice') {
      var propDice = 1 + Math.floor(Math.random() * 6);
      var destroyedProps = [];
      for (var dp = 0; dp < propDice && p.properties.length > 0; dp++) {
        var dpid = p.properties[Math.floor(Math.random() * p.properties.length)];
        var dpInfo = md.getPropertyById ? md.getPropertyById(dpid) : null;
        destroyedProps.push(dpInfo ? dpInfo.name : dpid);
        delete this.state.propertyOwners[dpid];
        this._recomputeMonopoliesAndOwnership();
      }
      if (destroyedProps.length > 0) {
        detailText = '物件吹き飛ばしサイコロ「' + propDice + '」！【' + destroyedProps.join('・') + '】をすべて粉砕された！！';
      } else {
        amountLost = roundToHundred(propDice * 2500 * scale);
        p.money -= amountLost;
        detailText = '物件吹き飛ばしサイコロ「' + propDice + '」！物件がないため ' + amountLost + '万円を巻き上げられた！！';
      }
    } else if (actId === 'king_buy_garbage') {
      amountLost = roundToHundred(5500 * scale);
      p.money -= amountLost;
      detailText = '超高額ゴミカード強制購入！ ' + amountLost + '万円を奪われた！';
      detailText += this._giveDevilCards(p, 2, true);
    } else if (actId === 'king_destroy_all_cards') {
      var wiped = p.cards.length;
      p.cards = [];
      this._syncPlayerFlags(p);
      detailText = '全カード破棄！！持っていたカード ' + wiped + '枚がすべて灰になった！！';
    } else if (actId === 'devil_party' || actId === 'replace_devil') {
      detailText = (actId === 'devil_party' ? 'デビルパーティー開宴！' : 'デビルカード増殖！') + this._giveDevilCards(p, 3, false);
    } else if (actId === 'force_warp') {
      var bEnter = this.enterBombirasPlanet(p.idx);
      detailText = '「ボンビラス星ツアーへようこそ！！」所持カード' + (bEnter && bEnter.wipedCards ? (bEnter.wipedCards + '枚を没収され、') : 'を没収され、') + '極悪赤字の星『ボンビラス星』へ連行された！！';
    } else if (actId === 'king_time_bomb') {
      if (bomby.timeBomb) {
        detailText = '仕掛けられていた時限爆弾のカウントダウンが続いている！';
      } else {
        bomby.timeBomb = { countdown: 3 };
        detailText = '「時限爆弾」を仕掛けられた！！あと3ターン以内に誰かになすりつけないと大爆発！！';
      }
    } else if (actId === 'king_5_vs_10') {
      var kRoll = 0, pRoll = 0;
      for (var k5 = 0; k5 < 5; k5++) kRoll += 1 + Math.floor(Math.random() * 6);
      for (var p10 = 0; p10 < 10; p10++) pRoll += 1 + Math.floor(Math.random() * 6);
      if (pRoll <= kRoll) {
        amountLost = roundToHundred(Math.max(10000, p.money * 0.5));
        p.money -= amountLost;
        detailText = '5対10勝負【王様:' + kRoll + ' vs 社長:' + pRoll + '】敗北！ ' + amountLost + '万円没収！！';
      } else {
        detailText = '5対10勝負【王様:' + kRoll + ' vs 社長:' + pRoll + '】奇跡の勝利で被害ゼロ！！';
      }
    } else if (actId === 'king_red_10x') {
      p.red10xTurns = 1;
      detailText = '「赤マス10倍の呪い！！」次にマイナス駅へ止まると損害が10倍になるぞ！！';
    } else if (actId === 'king_kakezan_oku') {
      var m1 = 1 + Math.floor(Math.random() * 6);
      var m2 = 1 + Math.floor(Math.random() * 6);
      amountLost = m1 * m2 * 10000;
      p.money -= amountLost;
      detailText = 'かけ算×1億円！！【' + m1 + ' × ' + m2 + ' = ' + (m1 * m2) + '億円】大請求！！';
    } else if (actId === 'destroy_trail_burn' || actId === 'destroy_nearby_properties') {
      var neighbors = ((md.adj && md.adj[p.nodeId]) || []).slice();
      var burnQueue = [p.nodeId].concat(neighbors);
      var burnedList = [];
      for (var bq = 0; bq < burnQueue.length; bq++) {
        var bNode = md.byId ? md.byId[burnQueue[bq]] : null;
        if (bNode && Array.isArray(bNode.properties)) {
          for (var pr = 0; pr < bNode.properties.length; pr++) {
            var bPropId = bNode.properties[pr].id;
            if (this.state.propertyOwners[bPropId] && Math.random() < 0.72) {
              burnedList.push(bNode.properties[pr].name);
              delete this.state.propertyOwners[bPropId];
            }
          }
        }
      }
      this._recomputeMonopoliesAndOwnership();
      amountLost = roundToHundred(8000 * scale);
      p.money -= amountLost;
      detailText = 'デストロイ号の炎上突進！！周囲物件【' + (burnedList.length ? burnedList.slice(0, 6).join('・') : '線路施設') + '】を破壊＆ ' + amountLost + '万円損害！！';
    } else if (actId === 'lose_card') {
      if (p.cards.length > 0) {
        var lcIdx = Math.floor(Math.random() * p.cards.length);
        var lcCard = p.cards.splice(lcIdx, 1)[0];
        var lcDef = getCardDef(lcCard);
        this._syncPlayerFlags(p);
        detailText = '「' + (lcDef ? lcDef.name : 'カード') + '」を吹き飛ばされた！！';
      } else {
        amountLost = roundToHundred(2000 * scale);
        p.money -= amountLost;
        detailText = 'カードがなかったので ' + amountLost + '万円を奪われた！！';
      }
    } else if (actId === 'lose_money_huge') {
      amountLost = roundToHundred(12000 * scale);
      p.money -= amountLost;
      detailText = '超特大損害！！ ' + amountLost + '万円が吹き飛んだ！！';
    } else if (actId === 'lose_money_big') {
      amountLost = roundToHundred(6000 * scale);
      p.money -= amountLost;
      detailText = 'ビッグな出費！！ ' + amountLost + '万円を失った！！';
    } else if (actId === 'lose_money') {
      amountLost = roundToHundred(2500 * scale);
      p.money -= amountLost;
      detailText = amountLost + '万円を巻き上げられた！！';
    } else if (actId === 'noop') {
      amountLost = 0;
      detailText = 'ミニボンビーはニコニコしているだけだった！被害ゼロ！';
    } else {
      amountLost = roundToHundred(2000 * scale);
      p.money -= amountLost;
    }

    if (p.stats && amountLost > 0) p.stats.bombyDamage = (p.stats.bombyDamage || 0) + amountLost;
    var fullText = (timeBombMsg ? timeBombMsg + '\n' : '') + detailText;

    var outRes = {
      form: bomby.form, formDef: formDef, blocked: false,
      actionId: actId, actionName: action.name || '', text: fullText,
      effect: prank ? prank.effect : (amountLost > 0 ? 'coins' :
        /property|properties|hurricane|discard_props|trail_burn/.test(actId) ? 'houses' :
        /card|devil/.test(actId) ? 'cards' : ''),
      destination: prank && prank.destination,
      amountLost: amountLost, transformedTo: transformedTo,
      entranceEvent: entranceEvent, interactiveQuiz: interactiveQuiz
    };
    if (typeof blackDiceExtra !== 'undefined' && blackDiceExtra) {
      outRes.blackDiceRolls = blackDiceExtra.blackDiceRolls;
      outRes.isBlackDice = true;
      outRes.diceSum = blackDiceExtra.diceSum;
    }
    if (typeof destroyedProps !== 'undefined' && Array.isArray(destroyedProps)) {
      outRes.destroyedProps = destroyedProps;
      outRes.propDice = propDice;
    }
    return outRes;
  };

  Engine.prototype.resolveBombyQuiz = function (playerIdx, choiceIdx) {
    var q = this.state && this.state.pendingBombyQuiz;
    if (!q || q.playerIdx !== playerIdx) return { ok: false };
    var p = this.state.players[playerIdx];
    var correct = choiceIdx === q.answerIdx;
    this.state.pendingBombyQuiz = null;
    if (!correct && p) {
      p.money -= q.penalty;
      if (p.stats) p.stats.bombyDamage = (p.stats.bombyDamage || 0) + q.penalty;
    }
    return { ok: true, correct: correct, answerName: q.choices[q.answerIdx], explain: q.explain, penalty: correct ? 0 : q.penalty };
  };


  // --- おいどん 全7種アクション（鹿児島周辺ランダム出現＋独占時召喚維持） ---
  Engine.prototype._runOidonEndTurn = function (p) {
    this._ensureSwitchState();
    var c = (global.Momo && global.Momo.ContentData) || {};
    var md = (global.Momo && global.Momo.MapData) || {};
    if (!this.state.oidon || this.state.oidon.holderIdx !== p.idx) {
      if (this.state.oidon && this.state.oidon.holderIdx < 0) {
        var gId = this.state.goalNodeId;
        var goal = md.byId[gId];
        var lastSlot = p.idx === this.state.players.length - 1 && !(p.buffs && p.buffs.extraTurn);
        if (lastSlot && this.state.currentYear >= 2 && goal && goal.region === 'kyushu' &&
            monthNumber(this.state) >= eventLimiter(this.state).oidonMonth && Math.random() < 0.035) {
          var rks = this.getPlayerRankings();
          var tgtIdx = rks.length ? rks[rks.length - 1].idx : p.idx;
          welcomeOidon(this.state, tgtIdx);
          var joinTxt = 'おいどん「おやっとさあ！今月からおいどんが手伝うごわす！」';
          return {
            type: 'oidon_join',
            playerIdx: tgtIdx,
            text: joinTxt,
            targetName: this.state.players[tgtIdx].name,
            entranceEvent: {
              type: 'char_entrance',
              charId: 'oidon',
              name: 'おいどん',
              role: 'oidon',
              targetIdx: tgtIdx,
              quote: joinTxt
            }
          };
        }
      }
      return null;
    }
    var actions = Array.isArray(c.OIDON_ACTIONS) ? c.OIDON_ACTIONS : [];
    var companion = this.state.oidon;
    var followup = companion.followupPending === true;
    companion.followupPending = false;
    if (followup && p.buffs) p.buffs.oidonRollPending = false;
    if (!followup) {
      companion.visits = (companion.visits || 0) + 1;
      companion.turnsLeft = Math.max(0, (companion.turnsLeft || 1) - 1);
    }
    var used = companion.used || (companion.used = {});
    var weights = { oidon_5dice_money:38, oidon_1dice_reroll:24, oidon_free_props_multi:18, oidon_super_card_world:(this.state && this.state.isOnline) ? 0 : 9,
      oidon_freeze_rivals:5, oidon_free_station_all:3, oidon_goal_warp_farewell:3 };
    if (!followup && Math.random() >= .60) {
      if (companion.turnsLeft) return null;
      companion.holderIdx = -1;
      eventLimiter(this.state).oidonMonth = monthNumber(this.state) + 13;
      return { type:'oidon', playerIdx:p.idx, left:true, isFarewell:true, text:'おいどんは別れを告げて、旅に出た。' };
    }
    var act = weightedItem(actions, function (a) {
      if (a.id === 'oidon_1dice_reroll' && (followup || (p.zone && p.zone !== 'earth'))) return 0;
      if (used[a.id] || (a.id === 'oidon_goal_warp_farewell' && companion.visits < 2)) return 0;
      return weights[a.id] || 0;
    }) || { id:'oidon_5dice_money' };
    if (act.id === 'oidon_free_station_all' || act.id === 'oidon_freeze_rivals') used[act.id] = true;
    var year = this.state.currentYear || 1;
    var amount = 0;
    var text = '';
    var isFarewell = false;
    var heroEntranceEvent = null;
    var goalEvent = null;

    if (act.id === 'oidon_5dice_money') {
      var sum5 = 0;
      for (var d = 0; d < 5; d++) sum5 += 1 + Math.floor(Math.random() * 6);
      amount = roundToHundred(sum5 * (350 + year * 120));
      p.money += amount;
      text = 'サイコロ5個（合計' + sum5 + '）のご祝儀！ ' + amount + '万円をくれたでごわす！！';
    } else if (act.id === 'oidon_free_props_multi') {
      var unowned = [];
      var pn = md.propertyNodes || [];
      for (var ni = 0; ni < pn.length; ni++) {
        var props = pn[ni].properties || [];
        for (var pi = 0; pi < props.length; pi++) {
          if (!this.state.propertyOwners[props[pi].id] && !props[pi].isMomotaroLand && props[pi].price <= 10000) unowned.push({ prop: props[pi], nodeId: pn[ni].id });
        }
      }
      var giftCount = 1 + Math.floor(Math.random() * 2);
      var giftedNames = [];
      var touchedNodes = {};
      for (var gc = 0; gc < giftCount && unowned.length > 0; gc++) {
        var pickIdx = Math.floor(Math.random() * unowned.length);
        var chosenP = unowned.splice(pickIdx, 1)[0];
        if (!touchedNodes[chosenP.nodeId]) {
          touchedNodes[chosenP.nodeId] = this.getStationMonopolyOwner ? this.getStationMonopolyOwner(chosenP.nodeId) : -1;
        }
        this.state.propertyOwners[chosenP.prop.id] = { ownerIdx: p.idx, level: 1 };
        giftedNames.push(chosenP.prop.name);
      }
      this._recomputeMonopoliesAndOwnership();
      var tKeys = Object.keys(touchedNodes);
      for (var tk = 0; tk < tKeys.length && !heroEntranceEvent; tk++) {
        var hm = this._checkHeroOnMonopoly ? this._checkHeroOnMonopoly(p.idx, tKeys[tk], touchedNodes[tKeys[tk]]) : null;
        if (hm && hm.heroEntranceEvent) heroEntranceEvent = hm.heroEntranceEvent;
      }
      text = giftedNames.length ? ('日本中の物件【' + giftedNames.join('・') + '】を無料で買ってくれたでごわす！！') : '物件がないのでお祝い金をくれたでごわす！';
      if (!giftedNames.length) { amount = roundToHundred(3000 + year * 800); p.money += amount; }
    } else if (act.id === 'oidon_free_station_all') {
      var candSt = [];
      var pn2 = md.propertyNodes || [];
      for (var s2 = 0; s2 < pn2.length; s2++) {
        if (pn2[s2].id === 'okayama') continue;
        var hasFree = (pn2[s2].properties || []).some(function (x) { return !this.state.propertyOwners[x.id]; }, this);
        var available = (pn2[s2].properties || []).reduce(function (sum, x) { return sum + (this.state.propertyOwners[x.id] ? 0 : x.price); }.bind(this), 0);
        if (hasFree && available <= 30000) candSt.push(pn2[s2]);
      }
      if (candSt.length) {
        var st = candSt[Math.floor(Math.random() * candSt.length)];
        var prevStMono = this.getStationMonopolyOwner ? this.getStationMonopolyOwner(st.id) : -1;
        for (var sp = 0; sp < st.properties.length; sp++) {
          if (!this.state.propertyOwners[st.properties[sp].id]) {
            this.state.propertyOwners[st.properties[sp].id] = { ownerIdx: p.idx, level: 1 };
          }
        }
        this._recomputeMonopoliesAndOwnership();
        var hm2 = this._checkHeroOnMonopoly ? this._checkHeroOnMonopoly(p.idx, st.id, prevStMono) : null;
        if (hm2 && hm2.heroEntranceEvent) heroEntranceEvent = hm2.heroEntranceEvent;
        text = 'なんと「' + st.name + '」の未購入物件を1駅まるごと無料独占プレゼントでごわす！！';
      } else {
        amount = roundToHundred(3500 + year * 900);
        p.money += amount;
        text = 'もう空き物件がないので特大ご祝儀 ' + amount + '万円でごわす！！';
      }
    } else if (act.id === 'oidon_1dice_reroll') {
      p.buffs.extraTurn = true;
      p.buffs.oidonRollPending = true;
      companion.followupPending = true;
      text = 'おいどんの助けでもう一度移動！サイコロ1個を振り、移動後にもう一度おいどんが手伝うでごわす！';
    } else if (act.id === 'oidon_super_card_world') {
      this.state.superCardMonth = true;
      var sc = this._grantRandomRarityCard(p, ['S', 'A'], { source: 'おいどん' });
      text = '今月は全国のカード駅を格上げ＆極上カード「' + (sc ? sc.name : 'スペシャルカード') + '」を進呈でごわす！！';
    } else if (act.id === 'oidon_freeze_rivals') {
      for (var fr = 0; fr < this.state.players.length; fr++) {
        var rival = this.state.players[fr];
        if (rival && rival.idx !== p.idx) {
          rival.sleepTurns = Math.max(rival.sleepTurns || 0, 1);
          if (rival.buffs) rival.buffs.skipTurns = Math.max(rival.buffs.skipTurns || 0, 1);
        }
      }
      text = '他の社長全員に「ちょっと待つでごわす！」して1ターン足止めしたでごわす！！';
    } else {
      var oldGoalId = this.state.goalNodeId;
      p.nodeId = oldGoalId;
      p.zone = 'earth';
      p.prevNodeId = null;
      var gNode = md.byId ? md.byId[oldGoalId] : null;
      amount = roundToHundred(this.state.goalBonus || 10000);
      if (gNode && gNode.isDoubleGoal) amount *= 2;
      p.money += amount;
      if (p.buffs) p.buffs.goalCount = (p.buffs.goalCount || 0) + 1;
      if (p.stats) p.stats.goals = (p.stats.goals || 0) + 1;
      var nextGoal = this._pickNewGoal(oldGoalId);
      this.state.previousGoalNodeId = oldGoalId;
      this.state.goalNodeId = nextGoal.nodeId;
      this.state.goalBonus = nextGoal.bonus;
      var newGNode = md.byId ? md.byId[nextGoal.nodeId] : null;
      var numPlayers = Math.max(1, this.state.players.length);
      var farthestIdx = (p.idx + 1) % numPlayers;
      var maxDist = -1;
      for (var fi = 0; fi < this.state.players.length; fi++) {
        if (fi === p.idx && numPlayers > 1) continue;
        var cp = this.state.players[fi];
        var cd = (cp.zone && cp.zone !== 'earth') ? 999999 : this.getShortestDistance(cp.nodeId, oldGoalId);
        if (!isFinite(cd)) cd = 999999;
        if (cd > maxDist) { maxDist = cd; farthestIdx = fi; }
      }
      if (this.state.bomby) {
        this.state.bomby.holderIdx = farthestIdx;
        this.state.bomby.turnsHeld = 0;
      }
      goalEvent = {
        type: 'goal',
        playerIdx: p.idx,
        playerName: p.name,
        stationId: oldGoalId,
        stationName: gNode ? gNode.name : oldGoalId,
        bonus: amount,
        newGoalNodeId: nextGoal.nodeId,
        newGoalName: newGNode ? newGNode.name : nextGoal.nodeId,
        newGoalBonus: nextGoal.bonus,
        roulette16: nextGoal.roulette16 || [],
        bombyTargetIdx: farthestIdx,
        bombyTargetName: this.state.players[farthestIdx] ? this.state.players[farthestIdx].name : ''
      };
      isFarewell = true;
      this.state.oidon.holderIdx = -1;
      this.state.oidon.turnsLeft = 0;
      text = '目的地「' + (gNode ? gNode.name : '') + '」まで直接ひとっ飛び到着でごわす（' + amount + '万円獲得）！！おいどんとはここでお別れでごわすな…！';
    }

    if (!isFarewell) {
      if (this.state.oidon.turnsLeft <= 0 && !companion.followupPending) {
        isFarewell = true;
        this.state.oidon.holderIdx = -1;
        text += '（おいどんは旅に出るでごわす！またどこかで！）';
      }
    }
    if (isFarewell) eventLimiter(this.state).oidonMonth = monthNumber(this.state) + 13;
    return { type: 'oidon', playerIdx: p.idx, actionId: act.id, amount: amount, text: text, left: isFarewell, isFarewell: isFarewell, goalEvent: goalEvent, heroEntranceEvent: heroEntranceEvent };
  };

  Engine.prototype.acceptHero = function (playerIdx, stationId) {
    this._ensureSwitchState();
    var p = this.state.players[playerIdx];
    if (!p) return { ok: false };
    if (!Array.isArray(p.heroes)) p.heroes = [];
    if (p.heroes.indexOf(stationId) === -1) {
      p.heroes.push(stationId);
      if (stationId === 'kyoto') p.kyotoJoinedTurn = this.state.turnNumber;
    }
    return { ok: true, stationId: stationId };
  };

  Engine.prototype.rejectHero = function (playerIdx, stationId) {
    this._ensureSwitchState();
    var p = this.state.players[playerIdx];
    if (!p) return { ok: false };
    if (p.rejectedHeroes.indexOf(stationId) === -1) p.rejectedHeroes.push(stationId);
    return { ok: true, stationId: stationId };
  };

  Engine.prototype.dismissHero = function (playerIdx, stationId) {
    this._ensureSwitchState();
    var p = this.state.players[playerIdx];
    if (!p || !Array.isArray(p.heroes)) return { ok: false };
    var idx = p.heroes.indexOf(stationId);
    if (idx !== -1) p.heroes.splice(idx, 1);
    return { ok: true, stationId: stationId };
  };

  var _origRunHeroesEndTurn = Engine.prototype._runHeroesEndTurn;
  Engine.prototype._runHeroesEndTurn = function (p) {
    var evs = [];
    var monthNo = monthNumber(this.state), limits = eventLimiter(this.state);
    if (p && Array.isArray(p.heroes) && p.heroes.indexOf('kyoto') !== -1 && this.state.currentYear >= 3 && p.money > 0 && monthNo >= (limits.heroMonth[p.idx] || 0) && this.state.turnNumber - (p.kyotoJoinedTurn || 0) >= 12 && Math.random() < .015) {
      var lossM = Math.floor(p.money * .25);
      p.money -= lossM;
      limits.heroMonth[p.idx] = monthNo + 4;
      var kyIdx = p.heroes.indexOf('kyoto');
      if (kyIdx !== -1) p.heroes.splice(kyIdx, 1);
      p.kyotoJoinedTurn = 0;
      if (!Array.isArray(p.rejectedHeroes)) p.rejectedHeroes = [];
      if (p.rejectedHeroes.indexOf('kyoto') === -1) p.rejectedHeroes.push('kyoto');
      evs.push({ type: 'hero_betrayal', heroId: 'hero_kyoto_mitsuhide', heroName: '明智光秀', playerIdx: p.idx, amount: -lossM, text: '【敵は本能寺にあり！！】明智光秀が突然裏切り、軍資金 ' + lossM + '万円を持ち逃げした！！' });
    }
    if (!evs.length) evs = _origRunHeroesEndTurn.call(this, p);
    return evs;
  };

  Engine.prototype.checkHermitMilestone = function (playerIdx) {
    this._ensureSwitchState();
    var p = this.state.players[playerIdx];
    if (!p) return null;
    if (eventLimiter(this.state).hermitTurn === this.state.turnNumber) return null;
    var claimed = this.state.hermitClaimed;
    var c = (global.Momo && global.Momo.ContentData) || {};
    var hm = c.HERMIT_MILESTONES || { goals: [5, 10, 20, 30, 50], properties: [20, 50, 100, 200, 300], netWorth: [100000, 1000000, 5000000, 10000000] };
    var assets = this.getPlayerAssets(playerIdx);
    var goals = (p.stats && p.stats.goals) || (p.buffs && p.buffs.goalCount) || 0;
    var props = assets.propertyCount || 0;
    var worth = assets.totalAssets || 0;
    var reward = null;
      for (var gi = 0; gi < hm.goals.length; gi++) {
        var gT = hm.goals[gi];
        if (goals >= gT && claimed.goals.indexOf(gT) === -1) {
          claimed.goals.push(gT);
          reward = { kind: '目的地到着', threshold: gT + '回目', cash: roundToHundred(3000 + gT * 800), cardRarity: ['S', 'A', 'B'] };
          break;
        }
      }
      if (!reward) {
        for (var pi = 0; pi < hm.properties.length; pi++) {
          var pT = hm.properties[pi];
          if (props >= pT && claimed.props.indexOf(pT) === -1) {
            claimed.props.push(pT);
            reward = { kind: '所持物件', threshold: pT + '件突破', cash: roundToHundred(2500 + pT * 120), cardRarity: ['A', 'B'] };
            break;
          }
        }
      }
      if (!reward) {
        var startCash = (this.state && typeof this.state.startMoney === 'number' && this.state.startMoney > 0)
          ? this.state.startMoney
          : ((this._getModeDef && this._getModeDef().startMoney) || 0);
        for (var wi = 0; wi < hm.netWorth.length; wi++) {
          var wT = hm.netWorth[wi];
          if (wT <= startCash) continue;
          // Guard legacy saves missing state.startMoney so Turn 1 never triggers netWorth milestones when all start above wT
          if (this.state.turnNumber <= this.state.players.length) {
            var allAboveStart = true;
            for (var aw = 0; aw < this.state.players.length; aw++) {
              if (this.getPlayerAssets(this.state.players[aw].idx).totalAssets < wT) {
                allAboveStart = false;
                break;
              }
            }
            if (allAboveStart) continue;
          }
          if (worth >= wT && claimed.worth.indexOf(wT) === -1) {
            claimed.worth.push(wT);
            reward = { kind: '総資産', threshold: (wT >= 10000 ? (wT / 10000) + '億円' : wT + '万円') + '突破', cash: roundToHundred(wT * 0.08), cardRarity: ['S', 'A', 'B'] };
            break;
          }
        }
      }
    if (!reward) return null;
    eventLimiter(this.state).hermitTurn = this.state.turnNumber;
    p.money += reward.cash;
    if (p.stats) p.stats.hermitCount = (p.stats.hermitCount || 0) + 1;
    var card = this._grantRandomRarityCard(p, reward.cardRarity, { source: '記念仙人' });
    return { type: 'hermit_milestone', playerIdx: p.idx, playerName: p.name, title: reward.kind + ' ' + reward.threshold + ' 記念！', cash: reward.cash, card: card, text: '記念仙人「一番乗りじゃ！祝・' + reward.kind + reward.threshold + '！お祝い金 ' + reward.cash + '万円' + (card && card.uid ? '＆「' + card.name + '」' : '') + 'を授けようぞ！」' };
  };

  Engine.prototype.runShockerRace = function (raceId) {
    this._ensureSwitchState();
    var c = (global.Momo && global.Momo.ContentData) || {};
    var races = c.SHOCKER_RACES || [];
    var limits = eventLimiter(this.state);
    var race = null;
    if (raceId) {
      for (var i = 0; i < races.length; i++) if (races[i].id === raceId) { race = races[i]; break; }
    }
    if (!race && races.length) {
      var pool = races.filter(function (r) { return races.length <= 1 || r.id !== limits.lastRaceId; });
      if (!pool.length) pool = races;
      race = pool[Math.floor(Math.random() * pool.length)];
    }
    if (!race) return null;
    limits.lastRaceId = race.id;
    var entries = [];
    for (var pi = 0; pi < this.state.players.length; pi++) {
      var p = this.state.players[pi];
      entries.push({ playerIdx: p.idx, name: p.name, color: p.color, score: Math.floor(Math.random() * 100) + 10 });
    }
    entries.sort(function (a, b) { return b.score - a.score; });
    var year = this.state.currentYear || 1;
    var firstPrize = roundToHundred(4000 + year * 1500);
    var secondPrize = roundToHundred(1500 + year * 500);
    var winner = this.state.players[entries[0].playerIdx];
    if (winner) {
      winner.money += firstPrize;
      if (winner.stats) winner.stats.raceWins = (winner.stats.raceWins || 0) + 1;
      var rc = this._grantRandomRarityCard(winner, ['S', 'A', 'B'], { source: 'レース優勝' });
      entries[0].prizeCard = rc && rc.uid ? rc.name : null;
      entries[0].prizeCardObj = rc || null;
    }
    if (entries[1] && this.state.players[entries[1].playerIdx]) this.state.players[entries[1].playerIdx].money += secondPrize;
    entries[0].prizeMoney = firstPrize;
    if (entries[1]) entries[1].prizeMoney = secondPrize;
    return {
      type: 'shocker_race',
      race: race,
      standings: entries,
      winnerIdx: winner ? winner.idx : -1,
      winnerName: winner ? winner.name : '',
      prize: firstPrize
    };
  };

  Engine.prototype._runNewsFlash = function (month, recentNews) {
    var state = this.state;
    var propertyIndex = getPropIndex();
    var byIndustry = Object.create(null);
    Object.keys(state.propertyOwners).forEach(function (id) {
      var property = propertyIndex[id] && propertyIndex[id].prop;
      var owner = state.propertyOwners[id];
      var player = owner && state.players[owner.ownerIdx];
      if (!property || !player || !property.category) return;
      var industry = byIndustry[property.category] || (byIndustry[property.category] = {});
      var share = industry[player.idx] || (industry[player.idx] = { count: 0, income: 0 });
      share.count++;
      share.income += Math.max(0, property.price * (Number(property.rate) || 0));
    });
    function hasPayout(category) {
      return Object.values(byIndustry[category] || {}).some(function (entry) { return entry.income > 0; });
    }
    var industries = Object.keys(byIndustry);
    var candidates = (getContent().NEWS_EVENTS || []).filter(function (news) {
      if (recentNews.indexOf(news.id) !== -1) return false;
      switch (news.type) {
        case 'industry_bonus': return hasPayout(news.category);
        case 'japan_no1': return industries.length > 0;
        case 'sakura_front': return [3, 4, 5].indexOf(month) !== -1;
        case 'autumn_front': return [9, 10, 11].indexOf(month) !== -1 && hasPayout('観光');
        case 'typhoon': return month >= 7 && month <= 10;
        case 'blizzard': return month === 12 || month <= 2;
        default: return false;
      }
    });
    var news = pickRandom(candidates);
    if (!news) return null;
    var year = state.currentYear;
    var format = getUtil().formatMoney || function (n) { return n + '万円'; };
    var affected = [];
    function pay(player, amount) {
      if (!amount) return;
      player.money += amount;
      affected.push(player.name + '社長 ' + (amount < 0 ? '-' : '+') + format(Math.abs(amount)));
    }
    var summary = '';
    if (news.type === 'typhoon' || news.type === 'blizzard') {
      var victim = pickRandom(state.players);
      pay(victim, -roundToHundred(1200 * (1 + (year - 1) * 0.2)));
      summary = news.type === 'typhoon' ? '修繕費' : '除雪費';
    } else if (news.type === 'japan_no1') {
      var category = pickRandom(industries);
      var entries = byIndustry[category];
      var best = Math.max.apply(null, Object.values(entries).map(function (entry) { return entry.count; }));
      Object.keys(entries).forEach(function (idx) {
        if (entries[idx].count === best) pay(state.players[idx], roundToHundred(2000 * (1 + (year - 1) * 0.2)));
      });
      summary = '「' + category + '」物件の保有件数1位に表彰賞金';
    } else {
      var industryName = news.type === 'industry_bonus' ? news.category : '観光';
      var holdings = byIndustry[industryName] || {};
      Object.keys(holdings).forEach(function (idx) {
        pay(state.players[idx], Math.round(holdings[idx].income * (news.mult || 0.5)));
      });
      if (news.type === 'sakura_front') {
        state.springNewsMonth = monthNumber(state);
        summary = '今月は青マス収入が25%アップ';
        if (affected.length) summary += '。観光物件に臨時配当';
      } else {
        summary = '「' + industryName + '」物件に臨時配当';
      }
    }
    if (affected.length) summary += '（' + affected.join(' / ') + '）';
    return { type: 'news_flash', news: news, affected: affected, effectSummary: '【影響】' + summary };
  };

  var _origEndTurn = Engine.prototype.endTurn;
  Engine.prototype.endTurn = function () {
    this._ensureSwitchState();
    var curP = this.getCurrentPlayer();
    var wasChouThisTurn = false;
    if (curP) {
      curP._reverseMustFirstStepId = null;
      if (curP.shuyuBanTurns > 0) curP.shuyuBanTurns -= 1;
      if (curP.buffs) {
        // Unified Zekkocho countdown: _origEndTurn decrements curP.zekkochoTurns by 1;
        // sync buffs.zekkochoTurns and buffs.chouZekkochoTurns strictly without Math.max inflation.
        if (typeof curP.zekkochoTurns !== 'number') curP.zekkochoTurns = curP.buffs.zekkochoTurns || 0;
        wasChouThisTurn = curP.buffs.chouZekkochoTurns > 0;
        if (curP.buffs.chouZekkochoTurns > 0) curP.buffs.chouZekkochoTurns = Math.max(0, curP.buffs.chouZekkochoTurns - 1);
        if (curP.stats) {
          var mc = this.getPlayerAssets(curP.idx).monopolyCount || 0;
          if (mc > (curP.stats.maxMonopolies || 0)) curP.stats.maxMonopolies = mc;
        }
      }
    }
    var wasZekThisTurn = !!(curP && (curP.zekkochoTurns > 0 || (curP.buffs && (curP.buffs.zekkochoTurns > 0 || curP.buffs.chouZekkochoTurns > 0))));
    var prevMonth = this.state.currentMonth;
    var res = _origEndTurn.call(this);
    if (!res) return res;
    if (curP && curP.buffs) {
      var cfgMaxZ = (getConfig() && typeof getConfig().ZEKKOCHO_MAX_TURNS === 'number') ? getConfig().ZEKKOCHO_MAX_TURNS : 6;
      var remainZ = Math.max(0, typeof curP.zekkochoTurns === 'number' ? curP.zekkochoTurns : 0);
      if (wasZekThisTurn) {
        curP._zekkochoElapsed = (curP._zekkochoElapsed || 0) + 1;
        if (curP._zekkochoElapsed >= cfgMaxZ) {
          remainZ = 0;
        }
      } else if (curP._zekkochoCooldown > 0) {
        curP._zekkochoCooldown -= 1;
      }
      if (remainZ <= 0) {
        curP.zekkochoTurns = 0;
        curP.buffs.zekkochoTurns = 0;
        curP.buffs.chouZekkochoTurns = 0;
        curP._zekkochoElapsed = 0;
        if (wasZekThisTurn) {
          curP._zekkochoCooldown = 16;
        }
      } else {
        curP.zekkochoTurns = remainZ;
        curP.buffs.zekkochoTurns = remainZ;
        curP.buffs.chouZekkochoTurns = wasChouThisTurn
          ? Math.max(0, Math.min(curP.buffs.chouZekkochoTurns, remainZ))
          : 0;
      }
    }
    if (!Array.isArray(res.events)) res.events = [];

    var nextP = this.getCurrentPlayer();
    if (nextP && !res.gameOver && !res.needSettlement && nextP.zone !== 'bombiras') {
      var nextZek = !!(nextP.zekkochoTurns > 0 || (nextP.buffs && (nextP.buffs.zekkochoTurns > 0 || nextP.buffs.chouZekkochoTurns > 0)));
      // Natural per-turn Zekkocho rates from Config: 0.5% normal + 0.1% chou = 0.6%
      if (!nextZek && !(nextP._zekkochoCooldown > 0)) {
        var cfgZ = getConfig();
        var zRate = typeof cfgZ.ZEKKOCHO_RATE === 'number' ? cfgZ.ZEKKOCHO_RATE : 0.005;
        var cRate = typeof cfgZ.CHOU_ZEKKOCHO_RATE === 'number' ? cfgZ.CHOU_ZEKKOCHO_RATE : 0.001;
        var zRoll = Math.random();
        if (zRoll < (zRate + cRate)) {
          var isChouRoll = zRoll < cRate;
          var actRes = this.activateZekkocho(nextP.idx, isChouRoll);
          res.events.push({
            type: isChouRoll ? 'chou_zekkocho' : 'zekkocho',
            playerIdx: nextP.idx,
            playerName: nextP.name,
            isChou: isChouRoll,
            turns: actRes ? actRes.turns : 3,
            text: isChouRoll
              ? (nextP.name + ' がレインボーの輝き『超・絶好調』に突入！！')
              : (nextP.name + ' が突然「絶好調」になった！！')
          });
        }
      }
    }

    if (res.monthAdvanced) {
      this.state.superCardMonth = false;
      var newM = this.state.currentMonth;
      var newY = this.state.currentYear;
      var limits = eventLimiter(this.state), monthNo = monthNumber(this.state);
      var newsResult;
      var raceEligible = [6, 9, 10].indexOf(newM) >= 0 && (newY >= 2 || (this.state.mode === 'battle3' && newM >= 9));
      var raceCooldownOk = (limits.raceYear == null) || ((newY - limits.raceYear) >= 2);
      if (monthNo >= limits.rareBeatMonth && raceEligible && raceCooldownOk && Math.random() < 0.06) {
        var race = this.runShockerRace();
        if (race) { res.events.push(race); limits.raceYear = newY; }
      } else if (monthNo >= limits.rareBeatMonth && monthNo >= limits.newsMonth && Math.random() < 0.04 &&
          (newsResult = this._runNewsFlash(newM, limits.recentNews))) {
        res.events.push(newsResult);
        limits.newsMonth = monthNo + 5;
        limits.rareBeatMonth = monthNo + 2;
        limits.recentNews = limits.recentNews.concat(newsResult.news.id).slice(-3);
      } else if (monthNo >= limits.rareBeatMonth && monthNo >= limits.seasonMonth && (res.seasonalEvent = this._runMonthlyRandomEvent(newM))) {
        limits.seasonMonth = monthNo + 6;
        limits.rareBeatMonth = monthNo + 2;
        res.events.push(res.seasonalEvent);
      } else if (monthNo >= limits.rareBeatMonth && monthNo >= limits.aidMonth && (res.aidEvent = this._runLastPlaceAidEvent())) {
        limits.aidMonth = monthNo + 12;
        res.events.push(res.aidEvent);
      }
    }
    if (this.state && !this.state.isOnline) this.saveGame();
    return res;
  };

  var _origComputeSettlement = Engine.prototype.computeSettlement;
  Engine.prototype.computeSettlement = function () {
    var sd = _origComputeSettlement.call(this);
    if (!sd || !Array.isArray(sd.rankings)) return sd;
    var c = (global.Momo && global.Momo.ContentData) || {};
    var eDef = (c.ECONOMY_STATES && c.ECONOMY_STATES[this.state.economy]) || { id: 'normal', name: '平年景気', mult: 1.0 };
    sd.economy = eDef;
    for (var i = 0; i < sd.rankings.length; i++) {
      var row = sd.rankings[i];
      var bd = this.getPlayerAnnualBreakdown(row.idx);
      row.propertyIncome = bd.propertyIncome;
      row.railwayIncome = bd.railwayIncome;
      row.momotaroBonus = bd.momotaroBonus;
      row.heroBonus = bd.heroBonus;
      row.economyMult = bd.economyMult;
    }
    return sd;
  };

  var _origCompleteSettlement = Engine.prototype.completeSettlement;
  Engine.prototype.completeSettlement = function () {
    var r = _origCompleteSettlement.call(this);
    this._ensureSwitchState();
    var passReset = {};
    var pLenSettle = (this.state && Array.isArray(this.state.players)) ? this.state.players.length : 8;
    for (var prIdx = 0; prIdx < pLenSettle; prIdx++) passReset[prIdx] = 0;
    if (this.state) this.state.railwayPassTotals = passReset;
    if (r && !r.gameOver && r.yearEnded && this.state) {
      r.events = Array.isArray(r.events) ? r.events : [];
      var c = (global.Momo && global.Momo.ContentData) || {};
      var curY = this.state.currentYear;
      var limits = eventLimiter(this.state);
      this.state.ginjiLuckyYear = false;
      var eligibleYear = this.state.mode === 'battle3' ? curY === 3 : curY >= 4;
      if (eligibleYear && (!limits.luckyYear || curY - limits.luckyYear >= 4) && Math.random() < (this.state.mode === 'battle3' ? 0.15 : 0.12)) {
        limits.luckyYear = curY;
        this.state.ginjiLuckyYear = true;
        r.events.push({
          type: 'ginji_lucky_year',
          year: curY,
          title: 'スリの銀次 当たり年 警告！！',
          text: curY + '年目4月！今年はスリの銀次の当たり年！持ち金1億円以上は物件駅でも要注意！'
        });
      }
      var economyWeights = { normal:45, boom:20, recession:18, bubble:9, depression:8 };
      var econKeys = curY >= 3 ? Object.keys(economyWeights) : ['normal','boom','recession'];
      var pickedE = weightedItem(econKeys, function (key) { return economyWeights[key]; });
      this.state.economy = pickedE;
      var eDef = (c.ECONOMY_STATES && c.ECONOMY_STATES[pickedE]) || { name: pickedE, desc: '' };
      r.events.push({ type: 'economy_shift', economy: pickedE, name: eDef.name, desc: eDef.desc });
      if (!this.state.isOnline) this.saveGame();
    }
    return r;
  };

  Engine.prototype.getJikenboAwards = function () {
    if (!this.state) return [];
    this._ensureSwitchState();
    var ps = this.state.players || [];
    if (ps.length === 0) return [];
    var self = this;
    var pickMax = function (fn, label, unit) {
      var values = ps.map(fn), val = Math.max.apply(null, values);
      if (!(val > 0)) return null;
      var tied = ps.filter(function (_, i) { return values[i] === val; });
      return { title: label, winner: tied.map(function (p) { return p.name; }).join('・'),
        color: tied[0].color, value: unit === '万円' ? Momo.Util.formatMoney(val) : val + unit };
    };
    return [
      pickMax(function (p) { return (p.stats && p.stats.goals) || 0; }, '目的地最多到着王', '回'),
      pickMax(function (p) { return (p.stats && p.stats.maxGoalStreak) || 0; }, '連続ゴール記録賞', '連続'),
      pickMax(function (p) { return Math.max((p.stats && p.stats.maxMonopolies) || 0, (self.getPlayerAssets(p.idx).monopolyCount || 0)); }, '最大独占都市王', '都市'),
      pickMax(function (p) { return self.getPlayerAssets(p.idx).propertyCount || 0; }, '日本全国物件コレクター', '件'),
      pickMax(function (p) { return (p.stats && p.stats.bombyTurns) || 0; }, '貧乏神と一番友達賞', 'ヶ月'),
      pickMax(function (p) { return (p.stats && p.stats.bombyDamage) || 0; }, 'ボンビー被害総額王', '万円'),
      pickMax(function (p) { return (p.stats && p.stats.ginjiLost) || 0; }, 'スリの銀次カモられ賞', '万円'),
      pickMax(function (p) { return (p.stats && p.stats.ginjiBlocked) || 0; }, '防犯・銀次撃退賞', '回')
    ].filter(Boolean);
  };

  var _origExportState2 = Engine.prototype.exportState;
  Engine.prototype.exportState = function () {
    var snap = _origExportState2.call(this);
    if (!snap || !this.state) return snap;
    snap.isOnline = !!this.state.isOnline;
    snap.moveSpeed = this.getMoveSpeed();
    snap.turnOrderShuffled = !!this.state.turnOrderShuffled;
    snap.economy = this.state.economy;
    snap.ginjiLuckyYear = !!this.state.ginjiLuckyYear;
    snap.lastGoalWinnerIdx = this.state.lastGoalWinnerIdx;
    snap.goalStreak = this.state.goalStreak || 0;
    snap.superCardMonth = !!this.state.superCardMonth;
    snap.allow100xAlways = !!this.state.allow100xAlways;
    snap.turnStepSeed = typeof this.state.turnStepSeed === 'number' ? this.state.turnStepSeed : 0;
    snap.eventLimiter = deepClone(eventLimiter(this.state));
    snap.oidon = deepClone({
      holderIdx: (this.state.oidon && typeof this.state.oidon.holderIdx === 'number') ? this.state.oidon.holderIdx : -1,
      turnsLeft: (this.state.oidon && typeof this.state.oidon.turnsLeft === 'number') ? this.state.oidon.turnsLeft : 0,
      visits: (this.state.oidon && typeof this.state.oidon.visits === 'number') ? this.state.oidon.visits : 0,
      used: deepClone((this.state.oidon && this.state.oidon.used) || {}),
      kagoshimaClaimed: !!(this.state.oidon && this.state.oidon.kagoshimaClaimed),
      activated: !!(this.state.oidon && this.state.oidon.activated)
    });
    if (Array.isArray(snap.players) && Array.isArray(this.state.players)) {
      for (var pi = 0; pi < snap.players.length; pi++) {
        if (snap.players[pi] && this.state.players[pi]) {
          var srcP = this.state.players[pi];
          var dstP = snap.players[pi];
          dstP.kyotoJoinedTurn = typeof srcP.kyotoJoinedTurn === 'number' ? srcP.kyotoJoinedTurn : 0;
          if (typeof srcP.origIdx === 'number') dstP.origIdx = srcP.origIdx;
          if (srcP.peerId !== undefined) dstP.peerId = srcP.peerId;
          if (srcP.slotKey !== undefined) dstP.slotKey = srcP.slotKey;
          if (srcP.activeHeroId !== undefined) dstP.activeHeroId = srcP.activeHeroId;
          dstP.zekkochoTurns = typeof srcP.zekkochoTurns === 'number' ? Math.max(0, srcP.zekkochoTurns) : 0;
          dstP._zekkochoElapsed = typeof srcP._zekkochoElapsed === 'number' ? Math.max(0, srcP._zekkochoElapsed) : 0;
          dstP._zekkochoCooldown = typeof srcP._zekkochoCooldown === 'number' ? Math.max(0, srcP._zekkochoCooldown) : 0;
          if (!dstP.buffs || typeof dstP.buffs !== 'object') dstP.buffs = {};
          dstP.buffs.zekkochoTurns = dstP.zekkochoTurns;
          dstP.buffs.chouZekkochoTurns = (srcP.buffs && typeof srcP.buffs.chouZekkochoTurns === 'number')
            ? Math.max(0, Math.min(srcP.buffs.chouZekkochoTurns, dstP.zekkochoTurns))
            : 0;
        }
      }
    }
    snap.bombiras = deepClone(this.state.bombiras || { correctDoorIdx: 0 });
    snap.cardBank = JSON.parse(JSON.stringify(this.state.cardBank || {}));
    snap.railwayPassTotals = JSON.parse(JSON.stringify(this.state.railwayPassTotals || {}));
    snap.lastRouletteCandidates = JSON.parse(JSON.stringify(this.state.lastRouletteCandidates || []));
    snap.hermitClaimed = JSON.parse(JSON.stringify(this.state.hermitClaimed || { goals: [], props: [], worth: [] }));
    snap.jikenboAwards = this.getJikenboAwards();
    return snap;
  };

  var _origImportState2 = Engine.prototype.importState;
  Engine.prototype.importState = function (raw, options) {
    var st = _origImportState2.call(this, raw, options);
    if (!st || !this.state) return st;
    if (raw && typeof raw === 'object') {
      if (typeof raw.isOnline === 'boolean') this.state.isOnline = raw.isOnline;
      if (typeof raw.moveSpeed === 'string') this.setMoveSpeed(raw.moveSpeed);
      if (typeof raw.turnOrderShuffled === 'boolean') this.state.turnOrderShuffled = raw.turnOrderShuffled;
      if (typeof raw.turnStepSeed === 'number') this.state.turnStepSeed = raw.turnStepSeed;
      if (raw.eventLimiter && typeof raw.eventLimiter === 'object') {
        this.state.eventLimiter = deepClone(raw.eventLimiter);
      }
      if (raw.oidon && typeof raw.oidon === 'object') {
        this.state.oidon = deepClone(raw.oidon);
      }
      if (raw.bombiras && typeof raw.bombiras === 'object') {
        this.state.bombiras = deepClone(raw.bombiras);
      }
      if (Array.isArray(raw.players) && Array.isArray(this.state.players)) {
        for (var pi = 0; pi < this.state.players.length; pi++) {
          if (raw.players[pi] && this.state.players[pi]) {
            var rP = raw.players[pi];
            var tP = this.state.players[pi];
            if (typeof rP.kyotoJoinedTurn === 'number') {
              tP.kyotoJoinedTurn = rP.kyotoJoinedTurn;
            }
            if (typeof rP.origIdx === 'number') tP.origIdx = rP.origIdx;
            if (rP.peerId !== undefined) tP.peerId = rP.peerId;
            if (rP.slotKey !== undefined) tP.slotKey = rP.slotKey;
            if (rP.activeHeroId !== undefined) tP.activeHeroId = rP.activeHeroId;
            if (typeof rP._zekkochoElapsed === 'number') tP._zekkochoElapsed = Math.max(0, Math.floor(rP._zekkochoElapsed));
            if (typeof rP._zekkochoCooldown === 'number') tP._zekkochoCooldown = Math.max(0, Math.floor(rP._zekkochoCooldown));
            if (typeof rP.zekkochoTurns === 'number') tP.zekkochoTurns = Math.max(0, Math.floor(rP.zekkochoTurns));
            if (rP.buffs && typeof rP.buffs === 'object') {
              if (!tP.buffs || typeof tP.buffs !== 'object') tP.buffs = {};
              if (typeof rP.buffs.zekkochoTurns === 'number') tP.buffs.zekkochoTurns = Math.max(0, Math.floor(rP.buffs.zekkochoTurns));
              if (typeof rP.buffs.chouZekkochoTurns === 'number') tP.buffs.chouZekkochoTurns = Math.max(0, Math.floor(rP.buffs.chouZekkochoTurns));
            }
          }
        }
      }
    }
    this._ensureSwitchState();
    return this.state;
  };

  Momo.Engine = Engine;
})(window);
