(function (global) {
  'use strict';

  var Momo = (global.Momo = global.Momo || {});
  window.Momo = Momo;

  var QUALITY_PRESETS = {
    low: {
      key: 'low',
      label: '超軽量 (Chromebook推奨)',
      maxDpr: 1.0,
      antialias: false,
      treeDensity: 0.55,
      buildingDetail: 'low',
      animations: 'reduced'
    },
    normal: {
      key: 'normal',
      label: '標準',
      maxDpr: 1.5,
      antialias: true,
      treeDensity: 1.0,
      buildingDetail: 'normal',
      animations: 'full'
    }
  };

  var PLAYER_COLORS = [
    { hex: '#1d7ff2', hexNum: 0x1d7ff2, light: '#68b0ff', dark: '#0d4fa8', name: '青' },
    { hex: '#ef3b3b', hexNum: 0xef3b3b, light: '#ff7a7a', dark: '#a61c1c', name: '赤' },
    { hex: '#f2b705', hexNum: 0xf2b705, light: '#ffe066', dark: '#b38200', name: '黄' },
    { hex: '#1eb955', hexNum: 0x1eb955, light: '#69e293', dark: '#0f7835', name: '緑' },
    { hex: '#9333ea', hexNum: 0x9333ea, light: '#c084fc', dark: '#6b21a8', name: '紫' },
    { hex: '#f97316', hexNum: 0xf97316, light: '#fdba74', dark: '#c2410c', name: 'オレンジ' },
    { hex: '#06b6d4', hexNum: 0x06b6d4, light: '#67e8f9', dark: '#0e7490', name: 'シアン' },
    { hex: '#ec4899', hexNum: 0xec4899, light: '#f9a8d4', dark: '#9d174d', name: 'ピンク' }
  ];

  var CPU_TYPES = [
    {
      id: 'mameoni',
      name: 'まめ鬼',
      rank: 1,
      levelName: '初級',
      desc: 'のんびりマイペース。カードはあまり使わず、近くの物件を少しずつ買うやさしい社長。'
    },
    {
      id: 'akaoni',
      name: '赤鬼',
      rank: 2,
      levelName: '中級下',
      desc: 'バランス重視の堅実派。移動系カードを使いながら着実に目的地を目指す。'
    },
    {
      id: 'gaki',
      name: '餓鬼',
      rank: 3,
      levelName: '中級',
      desc: '利益と邪魔のバランスが鋭い。お金があると高収益物件や攻撃カードも積極的に狙う。'
    },
    {
      id: 'enma',
      name: 'えんま',
      rank: 4,
      levelName: '上級',
      desc: '強力カードと独占路線を的確に選ぶ実力者。ボンビーのなすりつけも容赦ない。'
    },
    {
      id: 'sakuma',
      name: 'さくま鉄人',
      rank: 5,
      levelName: '最強',
      desc: '最適ルート・高額物件・危険回避・攻撃カードの全てを極めたシリーズ最強の鉄人。'
    }
  ];

  var CPU_TYPES_BY_ID = {};
  for (var i = 0; i < CPU_TYPES.length; i++) {
    var cpu = CPU_TYPES[i];
    CPU_TYPES_BY_ID[cpu.id] = cpu;
    Object.defineProperty(CPU_TYPES, cpu.id, {
      value: cpu,
      enumerable: false,
      configurable: true
    });
  }

  var startingHand = Object.freeze(['kyuko_shuyu', 'buttobi']);
  var GAME_MODES = {
    battle3: {
      id: 'battle3',
      name: '3年決戦！',
      label: '3年決戦！',
      years: 3,
      minYears: 3,
      maxYears: 3,
      startMoney: 10000,
      startCards: startingHand,
      incomeMult: 2.0,
      desc: '最初から1億円＆強力カード2枚所持！収益2倍の短期決戦モード。'
    },
    classic: {
      id: 'classic',
      name: 'いつもの桃鉄',
      label: 'いつもの桃鉄',
      years: 10,
      minYears: 1,
      maxYears: 100,
      startMoney: 1000,
      startCards: startingHand,
      incomeMult: 1.0,
      desc: '1年〜100年まで自由に設定できる王道の桃鉄モード（全員に急行周遊・ぶっとびの2枚付き）。'
    }
  };

  var _uidSeq = 0;

  var Util = {
    /**
     * Format an integer amount in 万円 to Japanese currency string.
     * Examples: 0 -> '0円', 8640 -> '8640万円', 14300 -> '1億4300万円', -180000 -> '-18億円'
     */
    formatMoney: function (manYen) {
      var num = Number(manYen);
      if (!isFinite(num)) return '0円';
      num = Math.round(num);
      if (num === 0) return '0円';

      var sign = num < 0 ? '-' : '';
      var abs = Math.abs(num);

      var cho = Math.floor(abs / 100000000);
      var oku = Math.floor((abs % 100000000) / 10000);
      var man = abs % 10000;

      var out = sign;
      if (cho > 0) out += cho + '兆';
      if (oku > 0) out += oku + '億';
      if (man > 0) out += man + '万';
      return out + '円';
    },

    uid: function (prefix) {
      _uidSeq = (_uidSeq + 1) % 1000000;
      var ts = Date.now().toString(36);
      var rnd = Math.floor(Math.random() * 1679616).toString(36);
      var seq = _uidSeq.toString(36);
      return (prefix ? prefix + '_' : '') + ts + '_' + seq + '_' + rnd;
    },

    clamp: function (v, min, max) {
      if (v < min) return min;
      if (v > max) return max;
      return v;
    },

    /**
     * Deterministic alphanumeric hash safe for PeerJS room IDs.
     */
    hashPassphrase: function (str) {
      var input = String(str == null ? '' : str).trim();
      if (!input) input = 'momo_default_room';

      var h1 = 0x811c9dc5;
      var h2 = 0x9e3779b9;
      for (var idx = 0; idx < input.length; idx++) {
        var code = input.charCodeAt(idx);
        h1 ^= code;
        h1 = Math.imul(h1, 0x01000193) >>> 0;
        h2 = Math.imul(h2 ^ (code + idx * 31), 0x85ebca6b) >>> 0;
        h2 ^= h2 >>> 13;
      }
      var p1 = ('0000000' + (h1 >>> 0).toString(36)).slice(-7);
      var p2 = ('0000000' + (h2 >>> 0).toString(36)).slice(-7);
      return p1 + p2;
    },

    pickRandom: function (arr) {
      if (!Array.isArray(arr) || arr.length === 0) return undefined;
      return arr[Math.floor(Math.random() * arr.length)];
    },

    shuffle: function (arr) {
      if (!Array.isArray(arr)) return [];
      var copy = arr.slice();
      for (var idx = copy.length - 1; idx > 0; idx--) {
        var swapIdx = Math.floor(Math.random() * (idx + 1));
        var tmp = copy[idx];
        copy[idx] = copy[swapIdx];
        copy[swapIdx] = tmp;
      }
      return copy;
    },

    deepClone: function (obj) {
      if (obj === null || typeof obj !== 'object') return obj;
      if (obj instanceof Date) return new Date(obj.getTime());
      if (Array.isArray(obj)) {
        var arrCopy = new Array(obj.length);
        for (var idx = 0; idx < obj.length; idx++) {
          arrCopy[idx] = Util.deepClone(obj[idx]);
        }
        return arrCopy;
      }
      var copy = {};
      var keys = Object.keys(obj);
      for (var k = 0; k < keys.length; k++) {
        var key = keys[k];
        copy[key] = Util.deepClone(obj[key]);
      }
      return copy;
    },

    isInternalNodeId: function (str) {
      var s = String(str == null ? '' : str).trim();
      if (!s) return true;
      if (/^(?:rail_fill|air|sea|ferry|space|galaxy|bombiras|fill|node|tile)(?:_[a-z0-9_]+)+$/i.test(s)) return true;
      if (/^[a-z0-9]+(?:_[a-z0-9]+)+$/i.test(s) && !/[^\x00-\x7f]/.test(s)) return true;
      return false;
    },

    formatNodeName: function (node, fallbackId, opts) {
      var options = opts || {};
      var isOnline = options.isOnline !== undefined
        ? !!options.isOnline
        : !!(Momo.App && (Momo.App._onlineMode || (Momo.App.engine && Momo.App.engine.state && Momo.App.engine.state.isOnline)));
      var n = node && typeof node === 'object' ? node : null;
      var rawName = n && n.name ? String(n.name).trim() : '';
      if (isOnline && n && n.type === 'super_card' && (!rawName || rawName === 'スーパーカード駅')) {
        return 'ナイスカード駅';
      }
      if (isOnline && rawName === 'スーパーカード駅') {
        return 'ナイスカード駅';
      }
      if (rawName && !Util.isInternalNodeId(rawName)) {
        return rawName;
      }
      var idStr = n && n.id ? String(n.id) : (fallbackId ? String(fallbackId) : '');
      var type = n && n.type ? String(n.type) : '';
      if (isOnline && (type === 'super_card' || type === 'galaxy_super_card')) {
        type = type === 'galaxy_super_card' ? 'galaxy_card' : 'nice_card';
      }
      if (n && n.isAirRoute && type !== 'airport') return '空路マス';
      var typeLabels = {
        property: '物件駅',
        blue: 'プラス駅',
        red: 'マイナス駅',
        card: 'カード駅',
        nice_card: 'ナイスカード駅',
        super_card: 'スーパーカード駅',
        takara: '宝くじ駅',
        card_shop: 'カード売場',
        airport: '空港駅',
        air: '空路マス',
        sea: '航路マス',
        sea_blue: '海のプラス駅',
        sea_red: '海のマイナス駅',
        sea_card: '海のカード駅',
        port: '港駅',
        card_bank: 'カードバンク駅',
        card_bank_station: 'カードバンク駅',
        dubbing: 'ダビング駅',
        dubbing_station: 'ダビング駅',
        heliport: 'ヘリポート駅',
        shuyu: '周遊駅',
        shuyu_station: '周遊駅',
        railway_ministry: '鉄道省駅',
        warp: 'ワープ駅',
        galaxy_blue: '銀河プラス駅',
        galaxy_card: '銀河カード駅',
        galaxy_super_card: '銀河スーパーカード駅',
        galaxy_goal: '太陽駅',
        bombiras_red: 'ボンビラス駅',
        bombiras_escape: 'ボンビラス脱出駅'
      };
      if (typeLabels[type]) return typeLabels[type];
      if (n && (n.isSea || type === 'sea')) return '航路マス';
      if (/^air_/i.test(idStr)) return '空路マス';
      if (/^sea_/i.test(idStr)) return '航路マス';
      if (/^galaxy_/i.test(idStr)) return '銀河マス';
      if (/^bombiras_/i.test(idStr)) return 'ボンビラスマス';
      return '線路マス';
    }
  };

  Momo.Config = {
    SAVE_KEY: 'momotetsu_reiwa_save_v1',
    SETTINGS_KEY: 'momotetsu_reiwa_settings_v1',
    MAX_PLAYERS: 8,
    MAX_DICE_COUNT: 6,
    MAX_CARDS: 8,
    PROPERTY_MAX_LEVEL: 1,
    ZEKKOCHO_RATE: 0.005,
    CHOU_ZEKKOCHO_RATE: 0.001,
    ZEKKOCHO_MIN_TURNS: 3,
    ZEKKOCHO_MAX_TURNS: 6,
    AIRPORT_FEE: 0,
    ONLINE: {
      IDLE_EXPIRE_MS: 900000,
      HEARTBEAT_MS: 30000,
      RECONNECT_RETRY_MS: 2000
    },
    MONTH_SEQUENCE: [4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2, 3],
    PROPERTY_CATEGORIES: ['農林', '水産', '食品', '商業', '観光', '工業', '鉄道'],
    QUALITY_PRESETS: QUALITY_PRESETS,
    PLAYER_COLORS: PLAYER_COLORS,
    CPU_TYPES: CPU_TYPES,
    CPU_TYPES_BY_ID: CPU_TYPES_BY_ID,
    GAME_MODES: GAME_MODES,
    DEFAULT_PLAYER_NAMES: ['ももたろう', 'あかおに', 'きじまる', 'いぬやま', 'さるかわ', 'きんたろう', 'うらしまた', 'かぐや']
  };

  Momo.Util = Util;
})(window);
