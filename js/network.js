(function (global) {
  'use strict';

  var Momo = global.Momo = global.Momo || {};

  var REJOIN_STORAGE_KEY = 'momo.online.rejoin.v1';
  var CLIENT_ID_STORAGE_KEY = 'momo.peer.client';
  var TAB_ID_STORAGE_KEY = 'momo.peer.tab';
  var ONLINE_SAVES_KEY = 'momo.online.saves.v2';
  var LEGACY_ONLINE_SAVE_KEY = 'momo.online.save.v1';
  var ONLINE_SAVE_SLOT_COUNT = 5;
  var REJOIN_TTL_MS = 24 * 60 * 60 * 1000;

  var SERVER_CHOICE_KEY = 'momo.online.server';
  var LEGACY_SERVER_URL = 'https://yamamoto0128.netlify.app';
  var serverChoice = null;

  function getServerChoice() {
    if (serverChoice === null) {
      serverChoice = 'cloudflare';
      try {
        if (global.localStorage.getItem(SERVER_CHOICE_KEY) === 'legacy') serverChoice = 'legacy';
      } catch (e) {}
    }
    return serverChoice;
  }

  function setServerChoice(value) {
    if (value !== 'legacy' && value !== 'cloudflare') return;
    serverChoice = value;
    try { global.localStorage.setItem(SERVER_CHOICE_KEY, value); } catch (e) {}
  }

  function stripTrailingSlash(url) {
    return String(url || '').replace(/\/+$/, '');
  }

  function _resolveCloudEndpoints(options) {
    var opts = (options && typeof options === 'object') ? options : {};
    var explicitHttp = String(opts.httpBase || opts.endpointHttp || global.__MOMO_CLOUD_HTTP_BASE__ || '').trim();
    var explicitWs = String(opts.wsUrl || opts.endpoint || global.__MOMO_CLOUD_WS_URL__ || '').trim();
    if (explicitWs && !explicitHttp && /^wss?:\/\//i.test(explicitWs)) {
      explicitHttp = explicitWs.replace(/^ws/i, 'http').replace(/\/api\/ws\/?$/i, '');
    }
    if (explicitHttp && !explicitWs && /^https?:\/\//i.test(explicitHttp)) {
      explicitWs = stripTrailingSlash(explicitHttp).replace(/^http/i, 'ws') + '/api/ws';
    }
    if (explicitHttp || explicitWs) {
      return {
        httpBase: stripTrailingSlash(explicitHttp),
        wsUrl: explicitWs
      };
    }

    if ((opts.serverChoice || getServerChoice()) === 'legacy') {
      return { httpBase: LEGACY_SERVER_URL, wsUrl: LEGACY_SERVER_URL.replace(/^http/, 'ws') + '/api/ws' };
    }

    var loc = global.location;
    if (loc && (loc.protocol === 'http:' || loc.protocol === 'https:')) {
      var search = String(loc.search || '');
      var host = String(loc.host || '');
      var hostname = String(loc.hostname || '').toLowerCase();
      var isCloudOrLocalHost = (
        hostname === '127.0.0.1' ||
        hostname === 'localhost' ||
        hostname === 'netlify.app' ||
        hostname.endsWith('.netlify.app') || hostname.endsWith('.workers.dev')
      );
      if (search.indexOf('noCloudOrigin') < 0 && host && isCloudOrLocalHost) {
        var origin = stripTrailingSlash(loc.origin || (loc.protocol + '//' + host));
        var wsProto = loc.protocol === 'https:' ? 'wss:' : 'ws:';
        return {
          httpBase: origin,
          wsUrl: wsProto + '//' + host + '/api/ws'
        };
      }
    }

    var configured = Momo.Updater && Momo.Updater.getConfiguredBaseUrl && Momo.Updater.getConfiguredBaseUrl();
    if (configured) {
      var base = new URL(configured).origin;
      return { httpBase: base, wsUrl: base.replace(/^http/i, 'ws') + '/api/ws' };
    }
    return { httpBase: '', wsUrl: '' };
  }

  function _xhrJson(method, url, bodyObj, timeoutMs) {
    if (typeof global.XMLHttpRequest !== 'function' || !url) {
      return Promise.resolve({ ok: false, status: 0, data: null, error: 'xhr-unavailable' });
    }
    return new Promise(function (resolve) {
      var done = false;
      function finish(res) {
        if (done) return;
        done = true;
        resolve(res);
      }
      var xhr;
      try {
        xhr = new global.XMLHttpRequest();
        xhr.open(String(method || 'GET').toUpperCase(), url, true);
        xhr.timeout = (typeof timeoutMs === 'number' && timeoutMs > 0) ? timeoutMs : 3000;
        if (bodyObj !== undefined && bodyObj !== null) {
          xhr.setRequestHeader('Content-Type', 'application/json');
        }
      } catch (e) {
        finish({ ok: false, status: 0, data: null, error: 'xhr-open-failed' });
        return;
      }
      xhr.onload = function () {
        var st = typeof xhr.status === 'number' ? xhr.status : 0;
        var parsed = null;
        if (xhr.responseText) {
          try {
            parsed = JSON.parse(xhr.responseText);
          } catch (e) {
            parsed = null;
          }
        }
        finish({
          ok: st >= 200 && st < 300,
          status: st,
          data: parsed,
          error: (st >= 200 && st < 300) ? '' : ((parsed && (parsed.message || parsed.error)) || ('http-' + st))
        });
      };
      xhr.onerror = function () {
        finish({ ok: false, status: 0, data: null, error: 'network-error' });
      };
      xhr.ontimeout = function () {
        finish({ ok: false, status: 0, data: null, error: 'timeout' });
      };
      xhr.onabort = function () {
        finish({ ok: false, status: 0, data: null, error: 'aborted' });
      };
      try {
        xhr.send(bodyObj !== undefined && bodyObj !== null ? JSON.stringify(bodyObj) : null);
      } catch (e2) {
        finish({ ok: false, status: 0, data: null, error: 'xhr-send-failed' });
      }
    });
  }

  function getMaxPlayers() {
    var mp = (Momo.Config && typeof Momo.Config.MAX_PLAYERS === 'number') ? Momo.Config.MAX_PLAYERS : 8;
    return Math.max(2, Math.min(8, mp));
  }

  function randomHex32() {
    if (typeof global.crypto !== 'undefined' && global.crypto && typeof global.crypto.getRandomValues === 'function') {
      var bytes = new Uint32Array(4);
      global.crypto.getRandomValues(bytes);
      return Array.from(bytes, function (n) { return n.toString(16).padStart(8, '0'); }).join('');
    }
    var out = '';
    for (var i = 0; i < 32; i++) {
      out += Math.floor(Math.random() * 16).toString(16);
    }
    return out;
  }

  function getTabClientId() {
    var cid = '';
    try {
      if (typeof global.sessionStorage !== 'undefined' && global.sessionStorage) {
        cid = global.sessionStorage.getItem(CLIENT_ID_STORAGE_KEY) || '';
        if (!/^[a-f0-9]{32}$/.test(cid)) {
          cid = randomHex32();
          global.sessionStorage.setItem(CLIENT_ID_STORAGE_KEY, cid);
        }
        return cid;
      }
    } catch (e) {}
    return randomHex32();
  }

  function getTabInstanceId() {
    try {
      if (typeof global.sessionStorage !== 'undefined' && global.sessionStorage) {
        var tid = global.sessionStorage.getItem(TAB_ID_STORAGE_KEY) || '';
        if (!tid) {
          tid = randomHex32().slice(0, 16);
          global.sessionStorage.setItem(TAB_ID_STORAGE_KEY, tid);
        }
        return tid;
      }
    } catch (e) {}
    return '';
  }

  function saveRejoinInfo(info) {
    if (!info || !info.passphrase) return;
    var existing = null;
    try {
      if (typeof global.sessionStorage !== 'undefined' && global.sessionStorage) {
        var sRaw = global.sessionStorage.getItem(REJOIN_STORAGE_KEY);
        if (sRaw) existing = JSON.parse(sRaw);
      }
    } catch (e) {}
    var rec = {
      passphrase: String(info.passphrase || '').trim(),
      roomPeerId: String(info.roomPeerId || computeRoomId(info.passphrase)),
      playerName: String(info.playerName || '').trim(),
      slotIdx: typeof info.slotIdx === 'number' ? info.slotIdx : 0,
      isHost: !!info.isHost,
      serverChoice: info.serverChoice || getServerChoice(),
      resumeTicket: String(info.resumeTicket !== undefined ? info.resumeTicket : (existing && existing.resumeTicket) || ''),
      clientId: String(info.clientId !== undefined ? info.clientId : (existing && existing.clientId) || ''),
      tabId: String(info.tabId || getTabInstanceId() || ''),
      inGame: info.inGame !== undefined ? !!info.inGame : !!(existing && existing.inGame),
      interrupted: info.interrupted !== undefined ? !!info.interrupted : false,
      interruptedAt: info.interruptedAt || 0,
      savedAt: Date.now()
    };
    try {
      if (typeof global.sessionStorage !== 'undefined' && global.sessionStorage) {
        global.sessionStorage.setItem(REJOIN_STORAGE_KEY, JSON.stringify(rec));
        if (rec.roomPeerId && rec.resumeTicket) {
          global.sessionStorage.setItem('momo.room.' + rec.roomPeerId, rec.resumeTicket);
        }
      }
    } catch (e) {}
    try {
      if (typeof global.localStorage !== 'undefined' && global.localStorage) {
        global.localStorage.setItem(REJOIN_STORAGE_KEY, JSON.stringify(rec));
      }
    } catch (e) {}
  }

  function readRejoinFromStorage(storage) {
    try {
      if (!storage) return null;
      var raw = storage.getItem(REJOIN_STORAGE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || !parsed.passphrase) return null;
      if (parsed.savedAt && (Date.now() - parsed.savedAt) > REJOIN_TTL_MS) {
        storage.removeItem(REJOIN_STORAGE_KEY);
        return null;
      }
      return parsed;
    } catch (e) {
      return null;
    }
  }

  function getSavedRejoinInfo(opts) {
    var preferTab = !!(opts && opts.tabOnly);
    var tabRec = null;
    try {
      if (typeof global.sessionStorage !== 'undefined' && global.sessionStorage) {
        tabRec = readRejoinFromStorage(global.sessionStorage);
      }
    } catch (e) {}
    if (tabRec) return tabRec;
    if (preferTab) return null;
    try {
      if (typeof global.localStorage !== 'undefined' && global.localStorage) {
        return readRejoinFromStorage(global.localStorage);
      }
    } catch (e) {}
    return null;
  }

  function markRejoinInterrupted(roomPeerIdOpt) {
    var curTabId = getTabInstanceId();
    var updatedFromSession = null;
    try {
      if (typeof global.sessionStorage !== 'undefined' && global.sessionStorage) {
        var sRec = readRejoinFromStorage(global.sessionStorage);
        if (sRec && (!roomPeerIdOpt || sRec.roomPeerId === roomPeerIdOpt)) {
          sRec.interrupted = true;
          sRec.interruptedAt = Date.now();
          global.sessionStorage.setItem(REJOIN_STORAGE_KEY, JSON.stringify(sRec));
          updatedFromSession = sRec;
        }
      }
    } catch (e) {}
    try {
      if (typeof global.localStorage !== 'undefined' && global.localStorage) {
        if (updatedFromSession) {
          global.localStorage.setItem(REJOIN_STORAGE_KEY, JSON.stringify(updatedFromSession));
        } else {
          var lRec = readRejoinFromStorage(global.localStorage);
          if (lRec && (!roomPeerIdOpt || lRec.roomPeerId === roomPeerIdOpt) && (!curTabId || !lRec.tabId || lRec.tabId === curTabId)) {
            lRec.interrupted = true;
            lRec.interruptedAt = Date.now();
            global.localStorage.setItem(REJOIN_STORAGE_KEY, JSON.stringify(lRec));
          }
        }
      }
    } catch (e) {}
  }

  function clearSavedRejoinInfo() {
    var curTabId = getTabInstanceId();
    try {
      if (typeof global.sessionStorage !== 'undefined' && global.sessionStorage) {
        var sRec = readRejoinFromStorage(global.sessionStorage);
        if (sRec && sRec.roomPeerId) {
          global.sessionStorage.removeItem('momo.room.' + sRec.roomPeerId);
        }
        global.sessionStorage.removeItem(REJOIN_STORAGE_KEY);
      }
    } catch (e) {}
    try {
      if (typeof global.localStorage !== 'undefined' && global.localStorage) {
        var lRec = readRejoinFromStorage(global.localStorage);
        if (!lRec || !curTabId || !lRec.tabId || lRec.tabId === curTabId) {
          global.localStorage.removeItem(REJOIN_STORAGE_KEY);
        }
      }
    } catch (e) {}
  }

  function dedupeMemberName(desiredName, usedNames) {
    var base = String(desiredName || '').trim() || 'ゲスト社長';
    if (!usedNames || !usedNames[base]) return base;
    var suffix = 2;
    while (usedNames[base + suffix]) {
      suffix++;
    }
    return base + suffix;
  }

  function safeClone(val) {
    if (Momo.Util && typeof Momo.Util.deepClone === 'function') {
      return Momo.Util.deepClone(val);
    }
    if (val === undefined) return undefined;
    try {
      return JSON.parse(JSON.stringify(val));
    } catch (e) {
      return val;
    }
  }

  function fallbackHash(str) {
    var s = String(str || '').trim();
    var h1 = 2166136261 >>> 0;
    var h2 = 33554467 >>> 0;
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      h1 ^= c;
      h1 = Math.imul(h1, 16777619) >>> 0;
      h2 ^= (c + i);
      h2 = Math.imul(h2, 2654435761) >>> 0;
    }
    return h1.toString(36) + h2.toString(36);
  }

  function computeRoomId(passphrase) {
    var clean = String(passphrase || '').trim();
    var rawHash = (Momo.Util && typeof Momo.Util.hashPassphrase === 'function')
      ? Momo.Util.hashPassphrase(clean)
      : fallbackHash(clean);
    var safeHash = String(rawHash || fallbackHash(clean)).replace(/[^a-zA-Z0-9_-]/g, '');
    if (!safeHash) safeHash = fallbackHash(clean);
    return 'momo-reiwa-room-' + safeHash;
  }

  function formatPeerError(err) {
    var type = err && err.type ? String(err.type) : '';
    switch (type) {
      case 'unavailable-id':
        return 'この合言葉のルームは既に存在します。別の合言葉にするか「参加する」を選んでください。';
      case 'peer-unavailable':
        return '指定された合言葉のルームが見つかりません。ホストが部屋を開いているか確認してください。';
      case 'browser-incompatible':
        return 'お使いのブラウザはP2P通信（WebRTC）に対応していません。';
      case 'network':
      case 'socket-error':
      case 'socket-closed':
      case 'server-error':
      case 'webrtc':
        return 'オフラインまたはP2Pサーバーへ接続できません。オフライン環境では「ひとりで桃鉄」「みんなで桃鉄」をご利用ください。';
      case 'invalid-id':
        return 'ルームIDの生成に失敗しました。別の合言葉をお試しください。';
      default:
        return (err && err.message) ? String(err.message) : '通信エラーが発生しました。';
    }
  }

  /**
   * ネットワークアダプター基底クラス
   */
  function BaseNetworkAdapter(mode, options) {
    this.mode = mode || 'local';
    this.options = options || {};
    this._onEvent = null;
    this._connected = false;
    this._isHost = false;
    this._roomId = '';
    this._peerId = '';
    this._mySlotIdx = 0;
    this._started = false;
    this._members = [];
    this._idleExpireMs = (options && typeof options.idleExpireMs === 'number' && options.idleExpireMs > 0)
      ? options.idleExpireMs
      : 900000; // 15 minutes default
    this._idleExpireTimer = null;
    this._lobbyEmptyExpireMs = (options && typeof options.lobbyEmptyExpireMs === 'number' && options.lobbyEmptyExpireMs > 0)
      ? options.lobbyEmptyExpireMs
      : 600000; // 10 minutes default when no guest joins lobby
    this._lobbyEmptyExpireTimer = null;
    this._lastHumanActivityAt = 0;
    this._isExpiring = false;
  }

  BaseNetworkAdapter.prototype._clearIdleExpireTimer = function () {
    if (this._idleExpireTimer) {
      clearTimeout(this._idleExpireTimer);
      this._idleExpireTimer = null;
    }
  };

  BaseNetworkAdapter.prototype._clearLobbyEmptyTimer = function () {
    if (this._lobbyEmptyExpireTimer) {
      clearTimeout(this._lobbyEmptyExpireTimer);
      this._lobbyEmptyExpireTimer = null;
    }
  };

  BaseNetworkAdapter.prototype._resetLobbyEmptyTimer = function () {
    var self = this;
    this._clearLobbyEmptyTimer();
    if (!this._connected || !this._isHost || this._started) return;
    this._lobbyEmptyExpireTimer = setTimeout(function () {
      self._lobbyEmptyExpireTimer = null;
      if (self._connected && self._isHost && !self._started) {
        self._expireRoom('10分以上参加者が来なかったため、ルームを自動削除しました。', 'lobby_empty_timeout');
      }
    }, this._lobbyEmptyExpireMs);
  };

  BaseNetworkAdapter.prototype._resetIdleExpireTimer = function () {
    var self = this;
    this._clearIdleExpireTimer();
    if (!this._connected) return;
    this._lastHumanActivityAt = Date.now();
    this._idleExpireTimer = setTimeout(function () {
      self._idleExpireTimer = null;
      if (self._connected) {
        self._expireRoom('人間不在が15分続いたため、ルームを自動消去しました。', 'idle_timeout');
      }
    }, this._idleExpireMs);
  };

  BaseNetworkAdapter.prototype._notifyBeforeExpire = function () {
    // Subclasses may notify connected peers before tearing down
  };

  BaseNetworkAdapter.prototype._expireRoom = function (msg, reason) {
    if (!this._connected) return;
    var cb = this._onEvent;
    var text = String(msg || '人間不在が15分続いたため、ルームを自動消去しました。');
    var reasonStr = reason || 'idle_timeout';
    this._isExpiring = true;
    try {
      this._notifyBeforeExpire(text);
    } catch (e) {}
    clearSavedRejoinInfo();
    this.disconnect();
    this._isExpiring = false;
    if (typeof cb === 'function') {
      try {
        cb({ type: 'room_expired', reason: reasonStr, message: text });
      } catch (e) {}
    }
  };

  BaseNetworkAdapter.prototype.touchHumanActivity = function () {
    if (!this._connected) return false;
    this._resetIdleExpireTimer();
    return true;
  };

  BaseNetworkAdapter.prototype.sendHeartbeat = function () {
    return this.touchHumanActivity();
  };

  BaseNetworkAdapter.prototype.recordActivity = function () {
    return this.touchHumanActivity();
  };

  function isTurnProgress(payload) {
    return payload && payload.type === 'STATE_SYNC' && payload.meta && payload.meta.event === 'turn_start';
  }

  BaseNetworkAdapter.prototype._emit = function (evt) {
    if (evt.type === 'game_event' && isTurnProgress(evt.payload)) this._resetIdleExpireTimer();
    if (typeof this._onEvent === 'function') {
      try {
        this._onEvent(evt);
      } catch (e) {
        // コールバック側例外で通信ループが落ちないようにガード
      }
    }
  };

  BaseNetworkAdapter.prototype.getTransportLabel = function () {
    return 'ローカル';
  };

  BaseNetworkAdapter.prototype.getLobbyInfo = function () {
    return {
      mode: this.mode,
      transportLabel: this.getTransportLabel(),
      connected: !!this._connected,
      isHost: !!this._isHost,
      roomId: this._roomId || '',
      peerId: this._peerId || '',
      slotIdx: typeof this._mySlotIdx === 'number' ? this._mySlotIdx : 0,
      started: !!this._started,
      members: safeClone(this._members || [])
    };
  };

  BaseNetworkAdapter.prototype.createRoom = function () {
    return Promise.resolve({ ok: false, error: 'Not implemented' });
  };

  BaseNetworkAdapter.prototype.joinRoom = function () {
    return Promise.resolve({ ok: false, error: 'Not implemented' });
  };

  BaseNetworkAdapter.prototype.startGame = function () {
    return false;
  };

  BaseNetworkAdapter.prototype.sendStartSignal = function (payload) {
    return this.startGame(payload);
  };

  BaseNetworkAdapter.prototype.sendAction = function () {
    return false;
  };

  BaseNetworkAdapter.prototype.broadcastState = function () {
    return false;
  };

  BaseNetworkAdapter.prototype.broadcastEvent = function () {
    return false;
  };

  BaseNetworkAdapter.prototype.remapSlots = function (peerIdToSlotMap, hostSlotIdx) {
    if (typeof hostSlotIdx === 'number' && hostSlotIdx >= 0) {
      this._mySlotIdx = hostSlotIdx;
    }
    if (Array.isArray(this._members)) {
      for (var i = 0; i < this._members.length; i++) {
        var m = this._members[i];
        if (!m) continue;
        if (m.isHost && typeof hostSlotIdx === 'number') {
          m.slotIdx = hostSlotIdx;
        } else if (peerIdToSlotMap && typeof peerIdToSlotMap[m.peerId] === 'number') {
          m.slotIdx = peerIdToSlotMap[m.peerId];
        }
      }
      this._members.sort(function (a, b) { return a.slotIdx - b.slotIdx; });
    }
    return safeClone(this._members || []);
  };

  BaseNetworkAdapter.prototype.disconnect = function () {
    this._clearIdleExpireTimer();
    this._clearLobbyEmptyTimer();
    this._connected = false;
    this._started = false;
    this._roomId = '';
    this._peerId = '';
    this._mySlotIdx = 0;
    this._members = [];
  };

  /**
   * オフライン / 1台マルチプレイ用ローカルアダプター
   */
  function LocalAdapter(options) {
    BaseNetworkAdapter.call(this, 'local', options);
  }
  LocalAdapter.prototype = Object.create(BaseNetworkAdapter.prototype);
  LocalAdapter.prototype.constructor = LocalAdapter;

  LocalAdapter.prototype.createRoom = function (passphrase, playerName, onEvent) {
    this.disconnect();
    this._onEvent = typeof onEvent === 'function' ? onEvent : null;
    this._isHost = true;
    this._connected = true;
    this._mySlotIdx = 0;
    this._roomId = passphrase ? computeRoomId(passphrase) : 'local-room';
    this._peerId = 'local-host';
    this._members = [
      {
        slotIdx: 0,
        peerId: this._peerId,
        name: String(playerName || '1P社長'),
        isHost: true,
        connected: true
      }
    ];
    var info = this.getLobbyInfo();
    this._resetIdleExpireTimer();
    this._emit({ type: 'room_created', roomId: this._roomId, peerId: this._peerId, members: info.members });
    this._emit({ type: 'lobby_update', members: info.members });
    return Promise.resolve({
      ok: true,
      roomId: this._roomId,
      peerId: this._peerId,
      slotIdx: 0,
      isHost: true,
      members: info.members
    });
  };

  LocalAdapter.prototype.joinRoom = function (passphrase, playerName, onEvent) {
    this.disconnect();
    this._onEvent = typeof onEvent === 'function' ? onEvent : null;
    this._isHost = false;
    this._connected = true;
    this._mySlotIdx = 1;
    this._roomId = passphrase ? computeRoomId(passphrase) : 'local-room';
    this._peerId = 'local-guest';
    var cleanGuest = dedupeMemberName(playerName || '2P社長', { 'ホスト社長': true });
    this._members = [
      { slotIdx: 0, peerId: 'local-host', name: 'ホスト社長', isHost: true, connected: true },
      { slotIdx: 1, peerId: this._peerId, name: cleanGuest, isHost: false, connected: true }
    ];
    var info = this.getLobbyInfo();
    this._resetIdleExpireTimer();
    this._emit({ type: 'joined', roomId: this._roomId, peerId: this._peerId, slotIdx: 1, members: info.members });
    this._emit({ type: 'lobby_update', members: info.members });
    return Promise.resolve({
      ok: true,
      roomId: this._roomId,
      peerId: this._peerId,
      slotIdx: 1,
      isHost: false,
      members: info.members
    });
  };

  LocalAdapter.prototype.startGame = function (payload) {
    if (!this._connected) return false;
    this._started = true;
    this.touchHumanActivity();
    this._emit({
      type: 'game_start',
      config: payload && payload.config ? safeClone(payload.config) : null,
      state: payload && payload.state ? safeClone(payload.state) : safeClone(payload),
      members: safeClone(this._members)
    });
    return true;
  };

  LocalAdapter.prototype.sendAction = function (action) {
    if (!this._connected) return false;
    if (!action || action.isCpu !== true) {
      this.touchHumanActivity();
    }
    this._emit({
      type: 'action',
      action: safeClone(action),
      fromSlotIdx: this._mySlotIdx,
      fromPeerId: this._peerId
    });
    return true;
  };

  LocalAdapter.prototype.broadcastState = function (state, meta) {
    if (!this._connected) return false;
    this._emit({
      type: 'state_sync',
      state: safeClone(state),
      meta: meta ? safeClone(meta) : null
    });
    return true;
  };

  LocalAdapter.prototype.broadcastEvent = function (payload) {
    if (!this._connected) return false;
    if (isTurnProgress(payload)) this._resetIdleExpireTimer();
    if (payload && (payload.type === 'CHAT' || payload.type === 'chat' || (payload.isHuman === true && payload.isCpu !== true))) {
      this.touchHumanActivity();
    }
    this._emit({
      type: 'game_event',
      payload: safeClone(payload)
    });
    return true;
  };

  /**
   * PeerJS (WebRTC P2P) 合言葉ルームアダプター
   * ホストが `momo-reiwa-room-<hash>` の Peer ID を取得し、
   * ゲストからのアクションを受け取り、権威あるゲーム状態を全ゲストへ配信する。
   */
  function PeerJSAdapter(options) {
    BaseNetworkAdapter.call(this, 'peerjs', options);
    this._peer = null;
    this._hostConn = null;
    this._guestConns = {}; // { [peerId]: { conn, slotIdx, name, connected } }
    this._connectTimer = null;
    this._boundBeforeUnload = null;
    this._sessionNonce = 0;
    this._roomMaxPlayers = getMaxPlayers();
    this._allowResumeTakeover = false;
  }
  PeerJSAdapter.prototype = Object.create(BaseNetworkAdapter.prototype);
  PeerJSAdapter.prototype.constructor = PeerJSAdapter;

  PeerJSAdapter.prototype.setMaxPlayers = function (maxCount) {
    var hardMax = getMaxPlayers();
    var parsed = parseInt(maxCount, 10);
    if (!isFinite(parsed) || isNaN(parsed)) parsed = hardMax;
    this._roomMaxPlayers = Math.max(2, Math.min(hardMax, parsed));
    return this._roomMaxPlayers;
  };

  PeerJSAdapter.prototype.getTransportLabel = function () {
    return 'P2P (PeerJS)';
  };

  PeerJSAdapter.prototype._getPeerOptions = function () {
    var base = {};
    if (this.options && this.options.peerOptions && typeof this.options.peerOptions === 'object') {
      var k;
      for (k in this.options.peerOptions) {
        if (Object.prototype.hasOwnProperty.call(this.options.peerOptions, k)) {
          base[k] = this.options.peerOptions[k];
        }
      }
    }
    if (typeof base.debug !== 'number') {
      base.debug = 0; // コンソールノイズ抑制
    }
    if (!base.config) {
      base.config = {
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' },
          { urls: 'stun:stun.cloudflare.com:3478' }
        ]
      };
    }
    return base;
  };

  PeerJSAdapter.prototype._clearTimers = function () {
    if (this._connectTimer) {
      clearTimeout(this._connectTimer);
      this._connectTimer = null;
    }
    this._clearLobbyEmptyTimer();
  };

  PeerJSAdapter.prototype._hasConnectedGuests = function () {
    var keys = Object.keys(this._guestConns || {});
    for (var i = 0; i < keys.length; i++) {
      var g = this._guestConns[keys[i]];
      if (g && g.connected) return true;
    }
    return false;
  };

  PeerJSAdapter.prototype._attachUnloadGuard = function () {
    var self = this;
    if (this._boundBeforeUnload || typeof global.addEventListener !== 'function') return;
    this._boundBeforeUnload = function () {
      try {
        if (self._connected && self._started) {
          markRejoinInterrupted(self._roomId);
        }
        self.disconnect();
      } catch (e) {
        // ignore
      }
    };
    global.addEventListener('beforeunload', this._boundBeforeUnload);
    global.addEventListener('pagehide', this._boundBeforeUnload);
  };

  PeerJSAdapter.prototype._detachUnloadGuard = function () {
    if (this._boundBeforeUnload && typeof global.removeEventListener === 'function') {
      global.removeEventListener('beforeunload', this._boundBeforeUnload);
      global.removeEventListener('pagehide', this._boundBeforeUnload);
      this._boundBeforeUnload = null;
    }
  };

  PeerJSAdapter.prototype._rebuildHostMembers = function (hostName) {
    var hostSlot = (typeof this._mySlotIdx === 'number' && this._mySlotIdx >= -1) ? this._mySlotIdx : 0;
    var list = [
      {
        slotIdx: hostSlot,
        peerId: this._peerId,
        name: String(hostName || 'ホスト社長'),
        isHost: true,
        connected: true,
        appVersion: getLocalAppVersion()
      }
    ];
    var peerIds = Object.keys(this._guestConns);
    for (var i = 0; i < peerIds.length; i++) {
      var g = this._guestConns[peerIds[i]];
      if (g) {
        list.push({
          slotIdx: g.slotIdx,
          peerId: peerIds[i],
          name: g.name,
          isHost: false,
          connected: !!g.connected,
          appVersion: g.appVersion || ''
        });
      }
    }
    list.sort(function (a, b) { return a.slotIdx - b.slotIdx; });
    this._members = list;
    return safeClone(list);
  };

  PeerJSAdapter.prototype.remapSlots = function (peerIdToSlotMap, hostSlotIdx, unmappedToMinusOne) {
    if (!this._isHost) return safeClone(this._members || []);
    var maxP = getMaxPlayers();
    if (typeof hostSlotIdx === 'number' && hostSlotIdx >= -1 && hostSlotIdx < maxP) {
      this._mySlotIdx = hostSlotIdx;
    }
    if (peerIdToSlotMap && typeof peerIdToSlotMap === 'object') {
      var peerIds = Object.keys(this._guestConns);
      for (var i = 0; i < peerIds.length; i++) {
        var pid = peerIds[i];
        var mapped = peerIdToSlotMap[pid];
        if (typeof mapped === 'number' && mapped >= 0 && mapped < maxP) {
          this._guestConns[pid].slotIdx = mapped;
        } else if (unmappedToMinusOne) {
          this._guestConns[pid].slotIdx = -1;
        }
      }
    }
    return this._rebuildHostMembers(this._roomHostName);
  };

  PeerJSAdapter.prototype._findFreeSlotIdx = function () {
    var hardMax = getMaxPlayers();
    var maxP = (typeof this._roomMaxPlayers === 'number' && this._roomMaxPlayers >= 2)
      ? Math.min(hardMax, this._roomMaxPlayers)
      : hardMax;
    var used = {};
    var reserved = {};
    if (typeof this._mySlotIdx === 'number' && this._mySlotIdx >= 0) {
      used[this._mySlotIdx] = true;
    }
    var keys = Object.keys(this._guestConns);
    for (var i = 0; i < keys.length; i++) {
      var g = this._guestConns[keys[i]];
      if (g && typeof g.slotIdx === 'number' && g.slotIdx >= 0) {
        if (g.connected) used[g.slotIdx] = true;
        else if (this._started) reserved[g.slotIdx] = true;
      }
    }
    for (var s = 0; s < maxP; s++) {
      if (!used[s] && !reserved[s]) return s;
    }
    for (var r = 0; r < maxP; r++) {
      if (!used[r]) return r;
    }
    return -1;
  };

  PeerJSAdapter.prototype._sendToGuest = function (conn, payload) {
    if (!conn || !conn.open) return false;
    try {
      conn.send(payload);
      return true;
    } catch (e) {
      return false;
    }
  };

  PeerJSAdapter.prototype._broadcastToGuests = function (payload) {
    var keys = Object.keys(this._guestConns);
    var sent = 0;
    for (var i = 0; i < keys.length; i++) {
      var g = this._guestConns[keys[i]];
      if (g && g.connected && this._sendToGuest(g.conn, payload)) {
        sent++;
      }
    }
    return sent;
  };

  PeerJSAdapter.prototype.createRoom = function (passphrase, playerName, onEvent) {
    var self = this;
    this.disconnect();
    this._onEvent = typeof onEvent === 'function' ? onEvent : null;

    var cleanPass = String(passphrase || '').trim();
    if (!cleanPass) {
      var emptyMsg = '合言葉を入力してください。';
      this._emit({ type: 'error', code: 'empty-passphrase', message: emptyMsg });
      return Promise.resolve({ ok: false, code: 'empty-passphrase', error: emptyMsg });
    }

    if (typeof global.Peer !== 'function') {
      var noLibMsg = 'PeerJSが読み込まれていないかオフラインのため、ネット通信を利用できません。';
      this._emit({ type: 'error', code: 'peerjs-unavailable', message: noLibMsg });
      return Promise.resolve({ ok: false, code: 'peerjs-unavailable', error: noLibMsg });
    }

    var hostName = String(playerName || 'ホスト社長').trim() || 'ホスト社長';
    this._roomHostName = hostName;
    this._kickedClients = new Set();
    var roomPeerId = computeRoomId(cleanPass);
    var timeoutMs = (this.options && typeof this.options.connectTimeoutMs === 'number')
      ? this.options.connectTimeoutMs
      : 10000;
    var nonce = ++this._sessionNonce;

    this._isHost = true;
    this._roomId = roomPeerId;
    this._mySlotIdx = 0;
    this._started = false;
    this._attachUnloadGuard();

    return new Promise(function (resolve) {
      var settled = false;
      function finish(result) {
        if (settled) return;
        settled = true;
        self._clearTimers();
        resolve(result);
      }

      self._connectTimer = setTimeout(function () {
        if (nonce !== self._sessionNonce || settled) return;
        var msg = 'ルーム作成がタイムアウトしました。オフライン環境または接続制限の可能性があります。';
        self.disconnect();
        self._emit({ type: 'error', code: 'timeout', message: msg });
        finish({ ok: false, code: 'timeout', error: msg });
      }, timeoutMs);

      var peer;
      try {
        peer = new global.Peer(roomPeerId, self._getPeerOptions());
      } catch (err) {
        var initMsg = formatPeerError(err);
        self.disconnect();
        self._emit({ type: 'error', code: 'peer-init-failed', message: initMsg, error: err });
        finish({ ok: false, code: 'peer-init-failed', error: initMsg });
        return;
      }

      self._peer = peer;

      peer.on('open', function (id) {
        if (nonce !== self._sessionNonce) return;
        self._peerId = id;
        self._connected = true;
        self._resetIdleExpireTimer();
        self._resetLobbyEmptyTimer();
        saveRejoinInfo({
          passphrase: cleanPass,
          roomPeerId: roomPeerId,
          playerName: hostName,
          slotIdx: self._mySlotIdx,
          isHost: true,
          resumeTicket: '',
          clientId: '',
          inGame: false,
          interrupted: false
        });
        var members = self._rebuildHostMembers(hostName);
        self._emit({ type: 'room_created', roomId: roomPeerId, peerId: id, members: members });
        self._emit({ type: 'lobby_update', members: members });
        finish({
          ok: true,
          roomId: roomPeerId,
          peerId: id,
          slotIdx: 0,
          isHost: true,
          members: members
        });
      });

      peer.on('connection', function (conn) {
        if (nonce !== self._sessionNonce || !conn) return;
        var remotePeerId = conn.peer || ('guest-' + Math.random().toString(36).slice(2, 8));

        conn.on('data', function (raw) {
          if (nonce !== self._sessionNonce || !raw || typeof raw !== 'object') return;
          if (raw.type === 'join_request') {
            var clientId = typeof raw.clientId === 'string' && /^[a-f0-9]{32}$/.test(raw.clientId) ? raw.clientId : remotePeerId;
            var incomingTicket = (typeof raw.resumeTicket === 'string' && raw.resumeTicket) ? raw.resumeTicket : '';
            var priorId = null;
            if (self._started && incomingTicket) {
              priorId = Object.keys(self._guestConns).find(function (id) {
                var entry = self._guestConns[id];
                return entry && entry.ticket === incomingTicket;
              });
            }
            var alreadyHere = Object.keys(self._guestConns).some(function (id) {
              var entry = self._guestConns[id];
              if (!entry || !entry.connected || entry.clientId !== clientId) return false;
              // Allow same-session rapid reconnect if ticket matches the stale half-open connection
              if (priorId && id === priorId) return false;
              return true;
            });
            if (alreadyHere || self._kickedClients.has(clientId)) {
              if (self._guestConns[remotePeerId] && self._guestConns[remotePeerId].conn === conn) return;
              self._sendToGuest(conn, { type:'join_rejected', reason:alreadyHere ? 'この端末はすでにルームに参加しています。' : 'ホストが参加を取り消しました。' });
              setTimeout(function () { try { conn.close(); } catch (e) {} }, 180);
              return;
            }
            if (self._started && !priorId && clientId) {
              priorId = Object.keys(self._guestConns).find(function (id) {
                var entry = self._guestConns[id];
                return entry && !entry.connected && entry.clientId === clientId;
              });
            }
            if (priorId && self._guestConns[priorId] && self._guestConns[priorId].conn && self._guestConns[priorId].conn !== conn) {
              var staleEntry = self._guestConns[priorId];
              if (staleEntry._iceDropTimer) {
                clearTimeout(staleEntry._iceDropTimer);
                staleEntry._iceDropTimer = null;
              }
              staleEntry.connected = false;
              try { staleEntry.conn.close(); } catch (e) {}
            }
            var allowMidGameJoin = !!(self._allowResumeTakeover && self._started);
            if (self._started && !priorId && !allowMidGameJoin) {
              self._sendToGuest(conn, { type: 'join_rejected', reason: 'ゲームが既に開始されています。' });
              setTimeout(function () { try { conn.close(); } catch (e) {} }, 120);
              return;
            }
            var hardMaxP = getMaxPlayers();
            var maxP = (typeof self._roomMaxPlayers === 'number' && self._roomMaxPlayers >= 2)
              ? Math.min(hardMaxP, self._roomMaxPlayers)
              : hardMaxP;
            var existingEntry = self._guestConns[priorId || remotePeerId];
            if (priorId && priorId !== remotePeerId) delete self._guestConns[priorId];
            var slotIdx = (existingEntry && typeof existingEntry.slotIdx === 'number' && existingEntry.slotIdx >= 0 && existingEntry.slotIdx < maxP)
              ? existingEntry.slotIdx
              : self._findFreeSlotIdx();
            if (slotIdx < 0) {
              self._sendToGuest(conn, { type: 'join_rejected', reason: 'ルームが満員（最大' + maxP + '人）です。' });
              setTimeout(function () { try { conn.close(); } catch (e) {} }, 120);
              return;
            }
            var rawGuestName = String(raw.name || ('ゲスト' + (slotIdx + 1))).trim() || ('ゲスト' + (slotIdx + 1));
            var usedNames = {};
            var activeHostName = String(self._roomHostName || hostName || 'ホスト社長').trim() || 'ホスト社長';
            usedNames[activeHostName] = true;
            var gKeys = Object.keys(self._guestConns);
            for (var gk = 0; gk < gKeys.length; gk++) {
              var gKey = gKeys[gk];
              if (gKey === remotePeerId || (priorId && gKey === priorId)) continue;
              var gEntry = self._guestConns[gKey];
              if (gEntry && gEntry.connected && gEntry.name) {
                usedNames[String(gEntry.name).trim()] = true;
              }
            }
            var desiredName = (existingEntry && existingEntry.name && priorId) ? String(existingEntry.name).trim() : rawGuestName;
            var guestName = dedupeMemberName(desiredName, usedNames);
            var guestAppVersion = String(raw.appVersion || '').trim();
            var ticket = randomHex32();
            self._guestConns[remotePeerId] = {
              ticket: ticket, clientId: clientId, conn: conn,
              slotIdx: slotIdx,
              name: guestName,
              connected: true,
              appVersion: guestAppVersion
            };
            var hostAppVer = getLocalAppVersion();
            var members = self._rebuildHostMembers(hostName);
            self._sendToGuest(conn, {
              type: 'join_accepted', resumeTicket: ticket,
              roomId: self._roomId,
              slotIdx: slotIdx,
              assignedName: guestName,
              members: members,
              appVersion: hostAppVer
            });
            self._broadcastToGuests({ type: 'lobby_update', members: members, appVersion: hostAppVer });
            self._clearLobbyEmptyTimer();
            self._resetIdleExpireTimer();
            self._emit({
              type: 'member_joined', resumed: !!(priorId || allowMidGameJoin),
              member: { slotIdx: slotIdx, peerId: remotePeerId, name: guestName, clientId: clientId, isHost: false, connected: true, appVersion: guestAppVersion },
              members: members,
              appVersion: guestAppVersion
            });
            self._emit({ type: 'lobby_update', members: members, appVersion: hostAppVer });
            return;
          }

          if (raw.type === 'action') {
            var sender = self._guestConns[remotePeerId];
            if (!sender || sender.conn !== conn || !sender.connected) return;
            if (!raw.action || raw.action.isCpu !== true) {
              self._resetIdleExpireTimer();
            }
            self._emit({
              type: 'action',
              action: safeClone(raw.action),
              fromSlotIdx: sender.slotIdx,
              fromPeerId: remotePeerId
            });
            return;
          }

          if (raw.type === 'heartbeat') {
            if (self._guestConns[remotePeerId]) {
              self._resetIdleExpireTimer();
              self._sendToGuest(conn, { type: 'heartbeat_ack', ts: raw.ts || Date.now() });
            }
            return;
          }

          if (raw.type === 'chat') {
            if (self._guestConns[remotePeerId]) {
              self._resetIdleExpireTimer();
            }
            return;
          }

          if (raw.type === 'leave_room') {
            handleGuestDrop();
            return;
          }

          if (raw.type === 'ping') {
            self._sendToGuest(conn, { type: 'pong', ts: raw.ts || Date.now() });
          }
        });

        var iceDropTimer = null;
        var pcMonitored = null;

        function clearIceDropTimer() {
          if (iceDropTimer) {
            clearTimeout(iceDropTimer);
            iceDropTimer = null;
          }
          var curEntry = self._guestConns[remotePeerId];
          if (curEntry && curEntry._iceDropTimer) {
            clearTimeout(curEntry._iceDropTimer);
            curEntry._iceDropTimer = null;
          }
        }

        function handleIceStateChange(pc, overrideState) {
          if (nonce !== self._sessionNonce) {
            clearIceDropTimer();
            return;
          }
          var iceState = overrideState || (pc ? pc.iceConnectionState : '');
          var connState = pc ? pc.connectionState : '';
          if (iceState === 'failed' || iceState === 'closed' || connState === 'failed' || connState === 'closed') {
            clearIceDropTimer();
            handleGuestDrop();
            return;
          }
          if (iceState === 'disconnected' || connState === 'disconnected') {
            if (!iceDropTimer) {
              iceDropTimer = setTimeout(function () {
                iceDropTimer = null;
                if (nonce !== self._sessionNonce) return;
                var latestIce = pc ? pc.iceConnectionState : '';
                var latestConn = pc ? pc.connectionState : '';
                if (latestIce === 'connected' || latestIce === 'completed' || latestConn === 'connected') {
                  return;
                }
                handleGuestDrop();
              }, 2800);
              var activeEntry = self._guestConns[remotePeerId];
              if (activeEntry) activeEntry._iceDropTimer = iceDropTimer;
            }
            return;
          }
          if (iceState === 'connected' || iceState === 'completed' || connState === 'connected') {
            clearIceDropTimer();
          }
        }

        function attachPcMonitor() {
          var pc = conn && conn.peerConnection;
          if (!pc || pc === pcMonitored || typeof pc.addEventListener !== 'function') return;
          pcMonitored = pc;
          pc.addEventListener('iceconnectionstatechange', function () {
            handleIceStateChange(pc);
          });
          pc.addEventListener('connectionstatechange', function () {
            handleIceStateChange(pc);
          });
          handleIceStateChange(pc);
        }

        function handleGuestDrop() {
          clearIceDropTimer();
          if (nonce !== self._sessionNonce) return;
          var entry = self._guestConns[remotePeerId];
          if (!entry || entry.conn !== conn) return;
          if (self._started && entry.connected === false) return;
          if (!self._started) {
            delete self._guestConns[remotePeerId];
          } else {
            entry.connected = false;
          }
          var members = self._rebuildHostMembers(hostName);
          self._broadcastToGuests({ type: 'lobby_update', members: members });
          self._emit({
            type: 'member_left',
            member: { slotIdx: entry.slotIdx, peerId: remotePeerId, name: entry.name, isHost: false, connected: false },
            members: members
          });
          self._emit({ type: 'lobby_update', members: members });
          if (!self._started && !self._hasConnectedGuests()) {
            self._resetLobbyEmptyTimer();
          }
        }

        attachPcMonitor();
        conn.on('open', attachPcMonitor);
        conn.on('iceStateChanged', function (state) {
          attachPcMonitor();
          handleIceStateChange(conn && conn.peerConnection, state);
        });
        conn.on('close', handleGuestDrop);
        conn.on('error', handleGuestDrop);
      });

      peer.on('error', function (err) {
        if (nonce !== self._sessionNonce) return;
        var msg = formatPeerError(err);
        var code = (err && err.type) ? String(err.type) : 'peer-error';
        self._emit({ type: 'error', code: code, message: msg, error: err });
        if (!settled) {
          self.disconnect();
          finish({ ok: false, code: code, error: msg });
        }
      });

      peer.on('disconnected', function () {
        if (nonce !== self._sessionNonce) return;
        self._emit({ type: 'disconnected', message: 'シグナリングサーバーとの接続が一時切断されました。' });
      });
    });
  };

  PeerJSAdapter.prototype.joinRoom = function (passphrase, playerName, onEvent, joinOpts) {
    var self = this;
    this.disconnect();
    this._onEvent = typeof onEvent === 'function' ? onEvent : null;
    var opts = (joinOpts && typeof joinOpts === 'object') ? joinOpts : {};
    var isExplicitRejoin = !!opts.isRejoin;

    var cleanPass = String(passphrase || '').trim();
    if (!cleanPass) {
      var emptyMsg = '合言葉を入力してください。';
      this._emit({ type: 'error', code: 'empty-passphrase', message: emptyMsg });
      return Promise.resolve({ ok: false, code: 'empty-passphrase', error: emptyMsg });
    }

    if (typeof global.Peer !== 'function') {
      var noLibMsg = 'PeerJSが読み込まれていないかオフラインのため、ネット通信を利用できません。';
      this._emit({ type: 'error', code: 'peerjs-unavailable', message: noLibMsg });
      return Promise.resolve({ ok: false, code: 'peerjs-unavailable', error: noLibMsg });
    }

    var guestName = String(playerName || 'ゲスト社長').trim() || 'ゲスト社長';
    var roomPeerId = computeRoomId(cleanPass);
    var timeoutMs = (this.options && typeof this.options.connectTimeoutMs === 'number')
      ? this.options.connectTimeoutMs
      : 12000;
    var nonce = ++this._sessionNonce;

    this._isHost = false;
    this._roomId = roomPeerId;
    this._started = false;
    this._attachUnloadGuard();

    return new Promise(function (resolve) {
      var settled = false;
      function finish(result) {
        if (settled) return;
        settled = true;
        self._clearTimers();
        resolve(result);
      }

      self._connectTimer = setTimeout(function () {
        if (nonce !== self._sessionNonce || settled) return;
        var msg = 'ホストへの接続がタイムアウトしました。合言葉やホストの起動状況を確認してください。';
        self.disconnect();
        self._emit({ type: 'error', code: 'timeout', message: msg });
        finish({ ok: false, code: 'timeout', error: msg });
      }, timeoutMs);

      var peer;
      try {
        peer = new global.Peer(undefined, self._getPeerOptions());
      } catch (err) {
        var initMsg = formatPeerError(err);
        self.disconnect();
        self._emit({ type: 'error', code: 'peer-init-failed', message: initMsg, error: err });
        finish({ ok: false, code: 'peer-init-failed', error: initMsg });
        return;
      }

      self._peer = peer;

      peer.on('open', function (id) {
        if (nonce !== self._sessionNonce) return;
        self._peerId = id;
        var conn;
        try {
          conn = peer.connect(roomPeerId, { reliable: true });
        } catch (err) {
          var cMsg = formatPeerError(err);
          self.disconnect();
          self._emit({ type: 'error', code: 'connect-failed', message: cMsg, error: err });
          finish({ ok: false, code: 'connect-failed', error: cMsg });
          return;
        }

        if (!conn) {
          var noConnMsg = 'ホスト接続オブジェクトを作成できませんでした。';
          self.disconnect();
          self._emit({ type: 'error', code: 'connect-failed', message: noConnMsg });
          finish({ ok: false, code: 'connect-failed', error: noConnMsg });
          return;
        }

        self._hostConn = conn;

        var activeGuestClientId = '';

        conn.on('open', function () {
          if (nonce !== self._sessionNonce) return;
          try {
            var ticket = '';
            if (isExplicitRejoin) {
              if (typeof opts.resumeTicket === 'string' && opts.resumeTicket) {
                ticket = opts.resumeTicket;
              }
              if (typeof opts.clientId === 'string' && /^[a-f0-9]{32}$/.test(opts.clientId)) {
                activeGuestClientId = opts.clientId;
                try {
                  if (typeof global.sessionStorage !== 'undefined' && global.sessionStorage) {
                    global.sessionStorage.setItem(CLIENT_ID_STORAGE_KEY, activeGuestClientId);
                  }
                } catch (e) {}
              }
              if (!ticket || !activeGuestClientId) {
                var savedRj = getSavedRejoinInfo();
                if (savedRj && savedRj.roomPeerId === roomPeerId) {
                  if (!ticket && savedRj.resumeTicket) ticket = savedRj.resumeTicket;
                  if (!activeGuestClientId && savedRj.clientId && /^[a-f0-9]{32}$/.test(savedRj.clientId)) {
                    activeGuestClientId = savedRj.clientId;
                    try {
                      if (typeof global.sessionStorage !== 'undefined' && global.sessionStorage) {
                        global.sessionStorage.setItem(CLIENT_ID_STORAGE_KEY, activeGuestClientId);
                      }
                    } catch (e) {}
                  }
                }
              }
            } else {
              try {
                if (typeof global.sessionStorage !== 'undefined' && global.sessionStorage) {
                  ticket = global.sessionStorage.getItem('momo.room.' + roomPeerId) || '';
                }
              } catch (e) {}
            }
            if (!activeGuestClientId) {
              activeGuestClientId = getTabClientId();
            }
            conn.send({ type: 'join_request', name: guestName, resumeTicket: ticket, clientId: activeGuestClientId, appVersion: getLocalAppVersion() });
          } catch (err) {
            var sMsg = formatPeerError(err);
            self.disconnect();
            self._emit({ type: 'error', code: 'send-failed', message: sMsg, error: err });
            finish({ ok: false, code: 'send-failed', error: sMsg });
          }
        });

        conn.on('data', function (raw) {
          if (nonce !== self._sessionNonce || !raw || typeof raw !== 'object') return;
          if (raw.type === 'join_accepted') {
            try {
              if (raw.resumeTicket && typeof global.sessionStorage !== 'undefined' && global.sessionStorage) {
                global.sessionStorage.setItem('momo.room.' + roomPeerId, raw.resumeTicket);
              }
            } catch (e) {}
            self._connected = true;
            self._mySlotIdx = typeof raw.slotIdx === 'number' ? raw.slotIdx : 1;
            self._members = safeClone(raw.members || []);
            var acceptedName = String(raw.assignedName || guestName).trim() || guestName;
            saveRejoinInfo({
              passphrase: cleanPass,
              roomPeerId: roomPeerId,
              playerName: acceptedName,
              slotIdx: self._mySlotIdx,
              isHost: false,
              resumeTicket: raw.resumeTicket || '',
              clientId: activeGuestClientId,
              inGame: false,
              interrupted: false
            });
            var hostVer = String(raw.appVersion || '').trim();
            self._resetIdleExpireTimer();
            self._emit({
              type: 'joined',
              roomId: roomPeerId,
              peerId: self._peerId,
              slotIdx: self._mySlotIdx,
              assignedName: acceptedName,
              members: safeClone(self._members),
              appVersion: hostVer
            });
            self._emit({ type: 'lobby_update', members: safeClone(self._members), appVersion: hostVer });
            finish({
              ok: true,
              roomId: roomPeerId,
              peerId: self._peerId,
              slotIdx: self._mySlotIdx,
              isHost: false,
              members: safeClone(self._members),
              appVersion: hostVer
            });
            return;
          }

          if (raw.type === 'kicked') {
            try {
              if (typeof global.sessionStorage !== 'undefined' && global.sessionStorage) {
                global.sessionStorage.removeItem('momo.room.' + roomPeerId);
              }
            } catch (e) {}
            clearSavedRejoinInfo();
            self.disconnect();
            self._emit({ type:'kicked', message:'ホストがルームから退出させました。' });
            return;
          }

          if (raw.type === 'join_rejected') {
            var reason = String(raw.reason || '入室が拒否されました。');
            self.disconnect();
            self._emit({ type: 'error', code: 'join-rejected', message: reason });
            finish({ ok: false, code: 'join-rejected', error: reason });
            return;
          }

          if (raw.type === 'lobby_update') {
            self._members = safeClone(raw.members || []);
            self._emit({ type: 'lobby_update', members: safeClone(self._members), appVersion: String(raw.appVersion || '').trim() });
            return;
          }

          if (raw.type === 'game_start') {
            self._started = true;
            if (Array.isArray(raw.members)) {
              self._members = safeClone(raw.members);
              for (var mi = 0; mi < self._members.length; mi++) {
                if (self._members[mi] && self._members[mi].peerId === self._peerId && typeof self._members[mi].slotIdx === 'number') {
                  self._mySlotIdx = self._members[mi].slotIdx;
                  break;
                }
              }
            }
            if (raw.slotMap && typeof raw.slotMap[self._peerId] === 'number') {
              self._mySlotIdx = raw.slotMap[self._peerId];
            }
            var curRj = getSavedRejoinInfo({ tabOnly: true }) || getSavedRejoinInfo();
            if (curRj && curRj.roomPeerId === roomPeerId) {
              curRj.slotIdx = self._mySlotIdx;
              curRj.inGame = true;
              curRj.interrupted = false;
              saveRejoinInfo(curRj);
            }
            self._emit({
              type: 'game_start',
              config: raw.config ? safeClone(raw.config) : null,
              state: raw.state ? safeClone(raw.state) : null,
              slotIdx: self._mySlotIdx,
              slotMap: raw.slotMap ? safeClone(raw.slotMap) : null,
              members: safeClone(self._members)
            });
            return;
          }

          if (raw.type === 'state_sync') {
            self._emit({
              type: 'state_sync',
              state: safeClone(raw.state),
              meta: raw.meta ? safeClone(raw.meta) : null
            });
            return;
          }

          if (raw.type === 'GAME_EVENT') {
            self._emit({
              type: 'game_event',
              payload: safeClone(raw.payload)
            });
            return;
          }

          if (raw.type === 'room_expired') {
            var expMsg = String(raw.message || '人間不在が15分続いたため、ルームを自動消去しました。');
            var expCb = self._onEvent;
            self._isExpiring = true;
            self.disconnect();
            self._isExpiring = false;
            if (typeof expCb === 'function') {
              try { expCb({ type: 'room_expired', message: expMsg }); } catch (e) {}
            }
            return;
          }

          if (raw.type === 'host_disconnected') {
            self._emit({
              type: 'host_disconnected',
              message: String(raw.message || 'ホストが退出しました。')
            });
          }
        });

        conn.on('close', function () {
          if (nonce !== self._sessionNonce) return;
          if (!settled) {
            var msg = 'ホストとの接続が閉じられました。';
            self.disconnect();
            self._emit({ type: 'error', code: 'connection-closed', message: msg });
            finish({ ok: false, code: 'connection-closed', error: msg });
          } else {
            self._connected = false;
            self._emit({ type: 'host_disconnected', message: 'ホストとの接続が切れました。' });
          }
        });

        conn.on('error', function (err) {
          if (nonce !== self._sessionNonce) return;
          var msg = formatPeerError(err);
          self._emit({ type: 'error', code: 'connection-error', message: msg, error: err });
          if (!settled) {
            self.disconnect();
            finish({ ok: false, code: 'connection-error', error: msg });
          }
        });
      });

      peer.on('error', function (err) {
        if (nonce !== self._sessionNonce) return;
        var msg = formatPeerError(err);
        var code = (err && err.type) ? String(err.type) : 'peer-error';
        self._emit({ type: 'error', code: code, message: msg, error: err });
        if (!settled) {
          self.disconnect();
          finish({ ok: false, code: code, error: msg });
        }
      });
    });
  };

  PeerJSAdapter.prototype._notifyBeforeExpire = function (msg) {
    if (this._isHost && this._connected) {
      this._broadcastToGuests({ type: 'room_expired', message: msg });
    }
  };

  PeerJSAdapter.prototype.touchHumanActivity = function () {
    if (!this._connected) return false;
    this._resetIdleExpireTimer();
    if (!this._isHost && this._hostConn && this._hostConn.open) {
      try {
        this._hostConn.send({ type: 'heartbeat', ts: Date.now() });
      } catch (e) {}
    }
    return true;
  };

  PeerJSAdapter.prototype.kickGuest = function (slotIdx) {
    if (!this._isHost || !this._connected || typeof slotIdx !== 'number' || slotIdx < 0 || slotIdx === this._mySlotIdx) return false;
    var self = this;
    var peerId = Object.keys(this._guestConns).find(function (id) {
      return self._guestConns[id].slotIdx === slotIdx && self._guestConns[id].connected;
    });
    if (!peerId) return false;
    var entry = this._guestConns[peerId];
    this._kickedClients.add(entry.clientId);
    entry.ticket = null;
    entry.connected = false;
    this._sendToGuest(entry.conn, { type:'kicked' });
    if (!this._started) delete this._guestConns[peerId];
    var members = this._rebuildHostMembers(this._roomHostName);
    this._broadcastToGuests({ type:'lobby_update', members:members });
    this._emit({ type:'member_left', kicked: true, member:{slotIdx:slotIdx, peerId:peerId, name:entry.name, isHost:false, connected:false}, members:members });
    if (!this._started && !this._hasConnectedGuests()) {
      this._resetLobbyEmptyTimer();
    }
    setTimeout(function(){try{entry.conn.close();}catch(e){}},180);
    return true;
  };

  PeerJSAdapter.prototype.setAllowResumeTakeover = function (enabled) {
    this._allowResumeTakeover = !!enabled;
  };

  PeerJSAdapter.prototype.resumeGuest = function (peerId, state) {
    var entry = this._guestConns[peerId];
    if (this._isHost && this._started && entry && entry.connected) {
      var slotMap = {};
      slotMap[peerId] = entry.slotIdx;
      this._sendToGuest(entry.conn, {
        type: 'game_start',
        state: safeClone(state),
        slotMap: slotMap,
        members: safeClone(this._members)
      });
    }
  };

  PeerJSAdapter.prototype.startGame = function (payload) {
    if (!this._connected || !this._isHost) return false;
    this._started = true;
    this._clearLobbyEmptyTimer();
    this.touchHumanActivity();
    var hostRj = getSavedRejoinInfo({ tabOnly: true });
    if (hostRj && hostRj.roomPeerId === this._roomId) {
      hostRj.slotIdx = this._mySlotIdx;
      hostRj.inGame = true;
      hostRj.interrupted = false;
      saveRejoinInfo(hostRj);
    }
    var msg = {
      type: 'game_start',
      config: payload && payload.config ? safeClone(payload.config) : null,
      state: payload && payload.state ? safeClone(payload.state) : safeClone(payload),
      slotMap: payload && payload.slotMap ? safeClone(payload.slotMap) : null,
      members: safeClone(this._members)
    };
    this._broadcastToGuests(msg);
    this._emit({
      type: 'game_start',
      config: msg.config,
      state: msg.state,
      slotMap: msg.slotMap,
      members: msg.members
    });
    return true;
  };

  PeerJSAdapter.prototype.sendAction = function (action) {
    if (!this._connected) return false;
    var cloned = safeClone(action);
    if (!cloned || cloned.isCpu !== true) {
      this.touchHumanActivity();
    }
    if (this._isHost) {
      this._emit({
        type: 'action',
        action: cloned,
        fromSlotIdx: typeof this._mySlotIdx === 'number' ? this._mySlotIdx : 0,
        fromPeerId: this._peerId
      });
      return true;
    }
    if (!this._hostConn || !this._hostConn.open) return false;
    try {
      this._hostConn.send({ type: 'action', action: cloned });
      return true;
    } catch (e) {
      this._emit({ type: 'error', code: 'send-failed', message: '操作の送信に失敗しました。', error: e });
      return false;
    }
  };

  PeerJSAdapter.prototype.broadcastState = function (state, meta) {
    if (!this._connected || !this._isHost) return false;
    var msg = {
      type: 'state_sync',
      state: state,
      meta: meta || null
    };
    this._broadcastToGuests(msg);
    return true;
  };

  PeerJSAdapter.prototype.broadcastEvent = function (payload, recipientSlot) {
    if (!this._connected || !this._isHost) return false;
    if (isTurnProgress(payload)) this._resetIdleExpireTimer();
    if (payload && (payload.type === 'CHAT' || payload.type === 'chat' || (payload.isHuman === true && payload.isCpu !== true))) {
      this.touchHumanActivity();
    }
    var msg = {
      type: 'GAME_EVENT',
      payload: payload
    };
    if (Number.isInteger(recipientSlot)) {
      var guest = Object.values(this._guestConns).find(function (entry) {
        return entry.connected && entry.slotIdx === recipientSlot;
      });
      return !!guest && this._sendToGuest(guest.conn, msg);
    }
    this._broadcastToGuests(msg);
    return true;
  };

  PeerJSAdapter.prototype.disconnect = function () {
    this._sessionNonce++;
    this._clearIdleExpireTimer();
    this._clearTimers();
    this._detachUnloadGuard();

    if (this._isHost && this._connected && !this._isExpiring) {
      this._broadcastToGuests({ type: 'host_disconnected', message: 'ホストがルームを閉じました。' });
    } else if (!this._isHost && this._connected && !this._isExpiring && this._hostConn && this._hostConn.open) {
      try {
        this._hostConn.send({ type: 'leave_room', slotIdx: this._mySlotIdx, peerId: this._peerId });
      } catch (e) {}
    }

    var keys = Object.keys(this._guestConns);
    for (var i = 0; i < keys.length; i++) {
      var g = this._guestConns[keys[i]];
      if (g && g._iceDropTimer) {
        clearTimeout(g._iceDropTimer);
        g._iceDropTimer = null;
      }
      if (g && g.conn) {
        try { g.conn.close(); } catch (e) {}
      }
    }
    this._guestConns = {};

    if (this._hostConn) {
      try { this._hostConn.close(); } catch (e) {}
      this._hostConn = null;
    }

    if (this._peer) {
      try { this._peer.destroy(); } catch (e) {}
      this._peer = null;
    }

    this._connected = false;
    this._isHost = false;
    this._started = false;
    this._allowResumeTakeover = false;
    this._roomId = '';
    this._peerId = '';
    this._mySlotIdx = 0;
    this._members = [];
  };

  /**
   * CustomServerAdapter - 高速クラウド WebSocket (/api/ws) + HTTP中継 (/api/rooms) アダプター
   * PeerJSAdapter と完全互換のイベント・メソッド契約を持ち、Chromebook / 校内プロキシ環境でも高速・安定通信を実現する。
   */
  function CustomServerAdapter(options) {
    BaseNetworkAdapter.call(this, 'cloud', options);
    var resolved = _resolveCloudEndpoints(options);
    this.httpBase = resolved.httpBase;
    this.wsUrl = resolved.wsUrl;
    this.endpoint = this.wsUrl;
    this._transport = 'none'; // 'ws' | 'http' | 'none'
    this._socket = null;
    this._pingTimer = null;
    this._pollTimer = null;
    this._pollInFlight = false;
    this._joinRetryTimer = null;
    this._connectTimer = null;
    this._reconnectTimer = null;
    this._reconnecting = false;
    this._closingIntentionally = false;
    this._boundBeforeUnload = null;
    this._sessionNonce = 0;
    this._roomMaxPlayers = getMaxPlayers();
    this._allowResumeTakeover = false;
    this._roomHostName = '';
    this._passphrase = '';
    this._clientId = '';
    this._serverResumeTicket = '';
    this._guestConns = {};
    this._pendingGuestMeta = {};
    this._kickedClients = new Set();
    this._lastSeq = 0;
    this._pendingOutbound = [];
  }
  CustomServerAdapter.prototype = Object.create(BaseNetworkAdapter.prototype);
  CustomServerAdapter.prototype.constructor = CustomServerAdapter;

  CustomServerAdapter.prototype.getTransportLabel = function () {
    if (this._transport === 'http') return 'クラウドHTTP中継';
    if (this._transport === 'ws') return '高速クラウドWebSocket';
    return '高速クラウドWebSocket';
  };

  CustomServerAdapter.prototype.setMaxPlayers = function (maxCount) {
    var hardMax = getMaxPlayers();
    var parsed = parseInt(maxCount, 10);
    if (!isFinite(parsed) || isNaN(parsed)) parsed = hardMax;
    this._roomMaxPlayers = Math.max(2, Math.min(hardMax, parsed));
    return this._roomMaxPlayers;
  };

  CustomServerAdapter.prototype.setAllowResumeTakeover = function (enabled) {
    this._allowResumeTakeover = !!enabled;
  };

  CustomServerAdapter.prototype._clearTimers = function () {
    if (this._connectTimer) {
      clearTimeout(this._connectTimer);
      this._connectTimer = null;
    }
    if (this._joinRetryTimer) {
      clearInterval(this._joinRetryTimer);
      this._joinRetryTimer = null;
    }
    if (this._pingTimer) {
      clearInterval(this._pingTimer);
      this._pingTimer = null;
    }
    if (this._pollTimer) {
      clearTimeout(this._pollTimer);
      this._pollTimer = null;
    }
    if (this._reconnectTimer) {
      clearTimeout(this._reconnectTimer);
      this._reconnectTimer = null;
    }
    this._clearLobbyEmptyTimer();
  };

  CustomServerAdapter.prototype._attachUnloadGuard = function () {
    var self = this;
    if (this._boundBeforeUnload || typeof global.addEventListener !== 'function') return;
    this._boundBeforeUnload = function () {
      try {
        if (self._connected && self._started) {
          markRejoinInterrupted(self._roomId);
        }
        self.disconnect();
      } catch (e) {}
    };
    global.addEventListener('beforeunload', this._boundBeforeUnload);
    global.addEventListener('pagehide', this._boundBeforeUnload);
  };

  CustomServerAdapter.prototype._detachUnloadGuard = function () {
    if (this._boundBeforeUnload && typeof global.removeEventListener === 'function') {
      global.removeEventListener('beforeunload', this._boundBeforeUnload);
      global.removeEventListener('pagehide', this._boundBeforeUnload);
      this._boundBeforeUnload = null;
    }
  };

  CustomServerAdapter.prototype._hasConnectedGuests = function () {
    var keys = Object.keys(this._guestConns || {});
    for (var i = 0; i < keys.length; i++) {
      var g = this._guestConns[keys[i]];
      if (g && g.connected) return true;
    }
    return false;
  };

  CustomServerAdapter.prototype._rebuildHostMembers = function (hostName) {
    var hostSlot = (typeof this._mySlotIdx === 'number' && this._mySlotIdx >= -1) ? this._mySlotIdx : 0;
    var list = [
      {
        slotIdx: hostSlot,
        peerId: this._peerId,
        name: String(hostName || this._roomHostName || 'ホスト社長'),
        isHost: true,
        connected: true,
        appVersion: getLocalAppVersion()
      }
    ];
    var peerIds = Object.keys(this._guestConns);
    for (var i = 0; i < peerIds.length; i++) {
      var g = this._guestConns[peerIds[i]];
      if (g) {
        list.push({
          slotIdx: g.slotIdx,
          peerId: peerIds[i],
          name: g.name,
          isHost: false,
          connected: !!g.connected,
          appVersion: g.appVersion || ''
        });
      }
    }
    list.sort(function (a, b) { return a.slotIdx - b.slotIdx; });
    this._members = list;
    return safeClone(list);
  };

  CustomServerAdapter.prototype.remapSlots = function (peerIdToSlotMap, hostSlotIdx, unmappedToMinusOne) {
    if (!this._isHost) return safeClone(this._members || []);
    var maxP = getMaxPlayers();
    if (typeof hostSlotIdx === 'number' && hostSlotIdx >= -1 && hostSlotIdx < maxP) {
      this._mySlotIdx = hostSlotIdx;
    }
    if (peerIdToSlotMap && typeof peerIdToSlotMap === 'object') {
      var peerIds = Object.keys(this._guestConns);
      for (var i = 0; i < peerIds.length; i++) {
        var pid = peerIds[i];
        var mapped = peerIdToSlotMap[pid];
        if (typeof mapped === 'number' && mapped >= 0 && mapped < maxP) {
          this._guestConns[pid].slotIdx = mapped;
        } else if (unmappedToMinusOne) {
          this._guestConns[pid].slotIdx = -1;
        }
      }
    }
    return this._rebuildHostMembers(this._roomHostName);
  };

  CustomServerAdapter.prototype._findFreeSlotIdx = function () {
    var hardMax = getMaxPlayers();
    var maxP = (typeof this._roomMaxPlayers === 'number' && this._roomMaxPlayers >= 2)
      ? Math.min(hardMax, this._roomMaxPlayers)
      : hardMax;
    var used = {};
    var reserved = {};
    if (typeof this._mySlotIdx === 'number' && this._mySlotIdx >= 0) {
      used[this._mySlotIdx] = true;
    }
    var keys = Object.keys(this._guestConns);
    for (var i = 0; i < keys.length; i++) {
      var g = this._guestConns[keys[i]];
      if (g && typeof g.slotIdx === 'number' && g.slotIdx >= 0) {
        if (g.connected) used[g.slotIdx] = true;
        else if (this._started) reserved[g.slotIdx] = true;
      }
    }
    for (var s = 0; s < maxP; s++) {
      if (!used[s] && !reserved[s]) return s;
    }
    for (var r = 0; r < maxP; r++) {
      if (!used[r]) return r;
    }
    return -1;
  };

  CustomServerAdapter.prototype._sendEnvelope = function (envelope) {
    if (!envelope || typeof envelope !== 'object') return false;
    if (this._transport === 'ws') {
      if (!this._socket || this._socket.readyState !== 1) {
        if (this._connected && !this._closingIntentionally) {
          this._pendingOutbound.push(envelope);
          if (this._pendingOutbound.length > 128) this._pendingOutbound.shift();
          return true;
        }
        return false;
      }
      try {
        this._socket.send(JSON.stringify(envelope));
        return true;
      } catch (e) {
        return false;
      }
    }
    if (this._transport === 'http') {
      var body = {
        action: 'send',
        roomId: this._roomId,
        role: this._isHost ? 'host' : 'guest',
        peerId: this._peerId,
        clientId: this._clientId,
        resumeTicket: this._serverResumeTicket,
        kind: envelope.type,
        toPeerId: envelope.toPeerId,
        targetPeerId: envelope.targetPeerId,
        fromPeerId: envelope.fromPeerId || this._peerId,
        data: envelope.data,
        envelope: envelope
      };
      _xhrJson('POST', this.httpBase + '/api/rooms', body, 3500);
      return true;
    }
    return false;
  };

  CustomServerAdapter.prototype._sendToGuest = function (guestPeerId, payload) {
    if (!guestPeerId) return false;
    return this._sendEnvelope({
      type: 'TO_GUEST',
      roomId: this._roomId,
      toPeerId: guestPeerId,
      data: payload
    });
  };

  CustomServerAdapter.prototype._broadcastToGuests = function (payload) {
    return this._sendEnvelope({
      type: 'BROADCAST_GUESTS',
      roomId: this._roomId,
      data: payload
    });
  };

  CustomServerAdapter.prototype._sendToHost = function (payload) {
    return this._sendEnvelope({
      type: 'TO_HOST',
      roomId: this._roomId,
      fromPeerId: this._peerId,
      data: payload
    });
  };

  CustomServerAdapter.prototype._startWsPing = function () {
    var self = this;
    if (this._pingTimer) clearInterval(this._pingTimer);
    this._pingTimer = setInterval(function () {
      if (self._socket && self._socket.readyState === 1) {
        try {
          self._socket.send(JSON.stringify({ type: 'PING', ts: Date.now() }));
        } catch (e) {}
      }
    }, 20000);
  };

  CustomServerAdapter.prototype._startHttpPolling = function (nonce) {
    var self = this;
    if (this._pollTimer) {
      clearTimeout(this._pollTimer);
      this._pollTimer = null;
    }
    function scheduleNext(ms) {
      if (nonce !== self._sessionNonce || self._closingIntentionally || self._transport !== 'http') return;
      self._pollTimer = setTimeout(pollOnce, ms);
    }
    function pollOnce() {
      self._pollTimer = null;
      if (nonce !== self._sessionNonce || self._closingIntentionally || self._transport !== 'http') return;
      if (self._pollInFlight) {
        scheduleNext(180);
        return;
      }
      self._pollInFlight = true;
      _xhrJson('POST', self.httpBase + '/api/rooms', {
        action: 'poll',
        roomId: self._roomId,
        role: self._isHost ? 'host' : 'guest',
        peerId: self._peerId,
        clientId: self._clientId,
        resumeTicket: self._serverResumeTicket,
        sinceSeq: self._lastSeq
      }, 4000).then(function (res) {
        self._pollInFlight = false;
        if (nonce !== self._sessionNonce || self._closingIntentionally || self._transport !== 'http') return;
        if (res && res.data) {
          var msgs = Array.isArray(res.data.messages) ? res.data.messages : [];
          for (var i = 0; i < msgs.length; i++) {
            self._handleServerEnvelope(nonce, msgs[i]);
          }
          if (res.ok) {
            if (typeof res.data.lastSeq === 'number' && res.data.lastSeq > self._lastSeq) {
              self._lastSeq = res.data.lastSeq;
            }
            scheduleNext(msgs.length > 0 ? 150 : 220);
            return;
          }
        }
        scheduleNext(450);
      });
    }
    scheduleNext(140);
  };

  CustomServerAdapter.prototype._handleGuestDropById = function (remotePeerId) {
    if (!this._isHost || !remotePeerId) return;
    var entry = this._guestConns[remotePeerId];
    delete this._pendingGuestMeta[remotePeerId];
    if (!entry) return;
    if (this._started && entry.connected === false) return;
    if (!this._started) {
      delete this._guestConns[remotePeerId];
    } else {
      entry.connected = false;
    }
    var members = this._rebuildHostMembers(this._roomHostName);
    this._broadcastToGuests({ type: 'lobby_update', members: members });
    this._emit({
      type: 'member_left',
      member: { slotIdx: entry.slotIdx, peerId: remotePeerId, name: entry.name, isHost: false, connected: false },
      members: members
    });
    this._emit({ type: 'lobby_update', members: members });
    if (!this._started && !this._hasConnectedGuests()) {
      this._resetLobbyEmptyTimer();
    }
  };

  CustomServerAdapter.prototype._handleHostGuestJoinPayload = function (remotePeerId, raw) {
    if (!this._isHost || !remotePeerId || !raw) return;
    var meta = this._pendingGuestMeta[remotePeerId] || {};
    var rawClientId = raw.clientId || meta.clientId || '';
    var clientId = (typeof rawClientId === 'string' && /^[a-f0-9]{32}$/.test(rawClientId)) ? rawClientId : remotePeerId;
    var incomingTicket = (typeof raw.resumeTicket === 'string' && raw.resumeTicket) ? raw.resumeTicket : '';

    var existingSamePeer = this._guestConns[remotePeerId];
    if (existingSamePeer && existingSamePeer.connected && existingSamePeer.clientId === clientId) {
      var curMembers = this._rebuildHostMembers(this._roomHostName);
      this._sendToGuest(remotePeerId, {
        type: 'joined_ack',
        resumeTicket: existingSamePeer.ticket,
        roomId: this._roomId,
        slotIdx: existingSamePeer.slotIdx,
        assignedName: existingSamePeer.name,
        members: curMembers,
        appVersion: getLocalAppVersion()
      });
      return;
    }

    var priorId = null;
    if (this._started && incomingTicket) {
      var gIds0 = Object.keys(this._guestConns);
      for (var p0 = 0; p0 < gIds0.length; p0++) {
        var e0 = this._guestConns[gIds0[p0]];
        if (e0 && e0.ticket === incomingTicket) { priorId = gIds0[p0]; break; }
      }
    }
    var self = this;
    var alreadyHere = Object.keys(this._guestConns).some(function (id) {
      var entry = self._guestConns[id];
      if (!entry || !entry.connected || entry.clientId !== clientId) return false;
      if (priorId && id === priorId) return false;
      if (id === remotePeerId) return false;
      return true;
    });
    if (alreadyHere || this._kickedClients.has(clientId)) {
      this._sendToGuest(remotePeerId, {
        type: 'join_rejected',
        reason: alreadyHere ? 'この端末はすでにルームに参加しています。' : 'ホストが参加を取り消しました。'
      });
      return;
    }
    if (this._started && !priorId && clientId) {
      var gIds1 = Object.keys(this._guestConns);
      for (var p1 = 0; p1 < gIds1.length; p1++) {
        var e1 = this._guestConns[gIds1[p1]];
        if (e1 && !e1.connected && e1.clientId === clientId) { priorId = gIds1[p1]; break; }
      }
    }
    var allowMidGameJoin = !!(this._allowResumeTakeover && this._started);
    if (this._started && !priorId && !allowMidGameJoin) {
      this._sendToGuest(remotePeerId, { type: 'join_rejected', reason: 'ゲームが既に開始されています。' });
      return;
    }
    var hardMaxP = getMaxPlayers();
    var maxP = (typeof this._roomMaxPlayers === 'number' && this._roomMaxPlayers >= 2)
      ? Math.min(hardMaxP, this._roomMaxPlayers)
      : hardMaxP;
    var existingEntry = this._guestConns[priorId || remotePeerId];
    if (priorId && priorId !== remotePeerId) delete this._guestConns[priorId];
    var slotIdx = (existingEntry && typeof existingEntry.slotIdx === 'number' && existingEntry.slotIdx >= 0 && existingEntry.slotIdx < maxP)
      ? existingEntry.slotIdx
      : this._findFreeSlotIdx();
    if (slotIdx < 0) {
      this._sendToGuest(remotePeerId, { type: 'join_rejected', reason: 'ルームが満員（最大' + maxP + '人）です。' });
      return;
    }
    var rawGuestName = String(raw.name || meta.playerName || ('ゲスト' + (slotIdx + 1))).trim() || ('ゲスト' + (slotIdx + 1));
    var usedNames = {};
    var activeHostName = String(this._roomHostName || 'ホスト社長').trim() || 'ホスト社長';
    usedNames[activeHostName] = true;
    var gKeys = Object.keys(this._guestConns);
    for (var gk = 0; gk < gKeys.length; gk++) {
      var gKey = gKeys[gk];
      if (gKey === remotePeerId || (priorId && gKey === priorId)) continue;
      var gEntry = this._guestConns[gKey];
      if (gEntry && gEntry.connected && gEntry.name) {
        usedNames[String(gEntry.name).trim()] = true;
      }
    }
    var guestName = (existingEntry && existingEntry.name)
      ? existingEntry.name
      : dedupeMemberName(rawGuestName, usedNames);
    var ticket = (existingEntry && existingEntry.ticket) || randomHex32();
    var guestAppVersion = String(raw.appVersion || meta.appVersion || '').trim();
    this._guestConns[remotePeerId] = {
      peerId: remotePeerId,
      clientId: clientId,
      ticket: ticket,
      slotIdx: slotIdx,
      name: guestName,
      connected: true,
      appVersion: guestAppVersion
    };
    var hostAppVer = getLocalAppVersion();
    var members = this._rebuildHostMembers(activeHostName);
    this._sendToGuest(remotePeerId, {
      type: 'joined_ack',
      resumeTicket: ticket,
      roomId: this._roomId,
      slotIdx: slotIdx,
      assignedName: guestName,
      members: members,
      appVersion: hostAppVer
    });
    this._broadcastToGuests({ type: 'lobby_update', members: members, appVersion: hostAppVer });
    this._clearLobbyEmptyTimer();
    this._resetIdleExpireTimer();
    this._emit({
      type: 'member_joined',
      resumed: !!(priorId || allowMidGameJoin),
      member: { slotIdx: slotIdx, peerId: remotePeerId, name: guestName, clientId: clientId, isHost: false, connected: true, appVersion: guestAppVersion },
      members: members,
      appVersion: guestAppVersion
    });
    this._emit({ type: 'lobby_update', members: members, appVersion: hostAppVer });
  };

  CustomServerAdapter.prototype._handleServerEnvelope = function (nonce, env) {
    if (nonce !== this._sessionNonce || !env || typeof env !== 'object') return;
    if (typeof env.seq === 'number') {
      if (env.seq <= this._lastSeq) return;
      this._lastSeq = env.seq;
    }
    var t = env.type;
    if (t === 'PONG' || t === 'RECONNECTED') {
      // Do not jump _lastSeq on RECONNECTED because server replays missed messages right after RECONNECTED
      return;
    }
    if (t === 'ROOM_ERROR') {
      if (env.code === 'kicked' && !this._isHost) {
        try {
          if (typeof global.sessionStorage !== 'undefined' && global.sessionStorage) {
            global.sessionStorage.removeItem('momo.room.' + this._roomId);
          }
        } catch (e) {}
        var kickCb = this._onEvent;
        this.disconnect();
        if (typeof kickCb === 'function') {
          try { kickCb({ type: 'kicked', message: env.message || 'ホストにより退出させられました。' }); } catch (e2) {}
        }
      }
      return;
    }
    if (this._isHost) {
      if (t === 'GUEST_CONN_OPEN') {
        var gPid = String(env.guestPeerId || env.peerId || env.fromPeerId || '');
        if (gPid) {
          this._pendingGuestMeta[gPid] = {
            clientId: env.clientId || '',
            playerName: env.playerName || '',
            appVersion: env.appVersion || ''
          };
        }
        return;
      }
      if (t === 'GUEST_RECONNECTED') {
        var rejoinedPeer = String(env.guestPeerId || '');
        var returningGuest = this._guestConns[rejoinedPeer];
        if (returningGuest && !returningGuest.connected) {
          returningGuest.connected = true;
          var members = this._rebuildHostMembers(this._roomHostName);
          this._broadcastToGuests({ type: 'lobby_update', members: members });
          this._emit({ type: 'member_joined', resumed: this._started,
            member: { slotIdx: returningGuest.slotIdx, peerId: rejoinedPeer, name: returningGuest.name,
              clientId: returningGuest.clientId, isHost: false, connected: true, appVersion: returningGuest.appVersion },
            members: members });
          this._emit({ type: 'lobby_update', members: members });
        } else if (!returningGuest && !this._started && rejoinedPeer) {
          this._handleHostGuestJoinPayload(rejoinedPeer, {
            clientId: env.clientId, name: env.playerName, appVersion: env.appVersion
          });
        }
        return;
      }
      if (t === 'GUEST_DISCONNECTED') {
        var dropPid = String(env.guestPeerId || env.peerId || env.fromPeerId || '');
        this._handleGuestDropById(dropPid);
        return;
      }
      if (t === 'GUEST_DATA') {
        var fromPid = String(env.fromPeerId || env.guestPeerId || env.peerId || '');
        var raw = env.data;
        if (!fromPid || !raw || typeof raw !== 'object') return;
        if (raw.type === 'join_hello' || raw.type === 'join_request') {
          this._handleHostGuestJoinPayload(fromPid, raw);
          return;
        }
        if (raw.type === 'leave_room') {
          this._handleGuestDropById(fromPid);
          return;
        }
        if (raw.type === 'heartbeat') {
          if (this._guestConns[fromPid]) {
            this._resetIdleExpireTimer();
            this._sendToGuest(fromPid, { type: 'heartbeat_ack', ts: raw.ts || Date.now() });
          }
          return;
        }
        if (raw.type === 'action') {
          var sender = this._guestConns[fromPid];
          if (!sender || !sender.connected) return;
          if (!raw.action || raw.action.isCpu !== true) {
            this._resetIdleExpireTimer();
          }
          this._emit({
            type: 'action',
            action: safeClone(raw.action),
            fromSlotIdx: sender.slotIdx,
            fromPeerId: fromPid
          });
        }
      }
      return;
    }

    // Guest side
    if (t === 'HOST_LEFT') {
      this._connected = false;
      this._emit({
        type: 'host_disconnected',
        message: String(env.message || 'ホストとの接続が切れました。')
      });
      return;
    }
    if (t === 'HOST_DATA') {
      var hRaw = env.data;
      if (!hRaw || typeof hRaw !== 'object') return;
      if (hRaw.type === 'joined_ack' || hRaw.type === 'join_accepted') {
        if (this._joinRetryTimer) {
          clearInterval(this._joinRetryTimer);
          this._joinRetryTimer = null;
        }
        try {
          if (hRaw.resumeTicket && typeof global.sessionStorage !== 'undefined' && global.sessionStorage) {
            global.sessionStorage.setItem('momo.room.' + this._roomId, hRaw.resumeTicket);
          }
        } catch (e3) {}
        this._connected = true;
        this._mySlotIdx = typeof hRaw.slotIdx === 'number' ? hRaw.slotIdx : 1;
        this._members = safeClone(hRaw.members || []);
        var acceptedName = String(hRaw.assignedName || this._pendingJoinName || 'ゲスト社長').trim() || 'ゲスト社長';
        saveRejoinInfo({
          passphrase: this._passphrase,
          roomPeerId: this._roomId,
          playerName: acceptedName,
          slotIdx: this._mySlotIdx,
          isHost: false,
          resumeTicket: hRaw.resumeTicket || this._serverResumeTicket || '',
          clientId: this._clientId,
          inGame: false,
          interrupted: false
        });
        var hostVer = String(hRaw.appVersion || '').trim();
        this._resetIdleExpireTimer();
        if (typeof this._pendingJoinFinish === 'function') {
          var jf = this._pendingJoinFinish;
          this._pendingJoinFinish = null;
          this._emit({
            type: 'joined',
            roomId: this._roomId,
            peerId: this._peerId,
            slotIdx: this._mySlotIdx,
            assignedName: acceptedName,
            members: safeClone(this._members),
            appVersion: hostVer
          });
          this._emit({ type: 'lobby_update', members: safeClone(this._members), appVersion: hostVer });
          jf({
            ok: true,
            roomId: this._roomId,
            peerId: this._peerId,
            slotIdx: this._mySlotIdx,
            isHost: false,
            members: safeClone(this._members),
            appVersion: hostVer
          });
        } else {
          this._emit({ type: 'lobby_update', members: safeClone(this._members), appVersion: hostVer });
        }
        return;
      }
      if (hRaw.type === 'join_rejected') {
        if (this._joinRetryTimer) {
          clearInterval(this._joinRetryTimer);
          this._joinRetryTimer = null;
        }
        try {
          if (typeof global.sessionStorage !== 'undefined' && global.sessionStorage) {
            global.sessionStorage.removeItem('momo.room.' + this._roomId);
          }
        } catch (e4) {}
        var rejMsg = String(hRaw.reason || 'ルームへの参加が拒否されました。');
        var jfRej = this._pendingJoinFinish;
        this._pendingJoinFinish = null;
        this.disconnect();
        this._emit({ type: 'error', code: 'join-rejected', message: rejMsg });
        if (typeof jfRej === 'function') {
          jfRej({ ok: false, code: 'join-rejected', error: rejMsg, fallbackEligible: false });
        }
        return;
      }
      if (hRaw.type === 'kicked') {
        try {
          if (typeof global.sessionStorage !== 'undefined' && global.sessionStorage) {
            global.sessionStorage.removeItem('momo.room.' + this._roomId);
          }
        } catch (e5) {}
        var kCb = this._onEvent;
        this.disconnect();
        if (typeof kCb === 'function') {
          try { kCb({ type: 'kicked', message: 'ホストにより退出させられました。' }); } catch (e6) {}
        }
        return;
      }
      if (hRaw.type === 'lobby_update') {
        this._members = Array.isArray(hRaw.members) ? safeClone(hRaw.members) : [];
        for (var lm = 0; lm < this._members.length; lm++) {
          if (this._members[lm] && this._members[lm].peerId === this._peerId && typeof this._members[lm].slotIdx === 'number') {
            this._mySlotIdx = this._members[lm].slotIdx;
            break;
          }
        }
        this._emit({ type: 'lobby_update', members: safeClone(this._members), appVersion: String(hRaw.appVersion || '').trim() });
        return;
      }
      if (hRaw.type === 'game_start') {
        this._started = true;
        if (Array.isArray(hRaw.members)) {
          this._members = safeClone(hRaw.members);
          for (var gm = 0; gm < this._members.length; gm++) {
            if (this._members[gm] && this._members[gm].peerId === this._peerId && typeof this._members[gm].slotIdx === 'number') {
              this._mySlotIdx = this._members[gm].slotIdx;
              break;
            }
          }
        }
        if (hRaw.slotMap && typeof hRaw.slotMap[this._peerId] === 'number') {
          this._mySlotIdx = hRaw.slotMap[this._peerId];
        }
        var curRj = getSavedRejoinInfo({ tabOnly: true }) || getSavedRejoinInfo();
        if (curRj && curRj.roomPeerId === this._roomId) {
          curRj.slotIdx = this._mySlotIdx;
          curRj.inGame = true;
          curRj.interrupted = false;
          saveRejoinInfo(curRj);
        }
        this._emit({
          type: 'game_start',
          config: hRaw.config ? safeClone(hRaw.config) : null,
          state: hRaw.state ? safeClone(hRaw.state) : null,
          slotIdx: this._mySlotIdx,
          slotMap: hRaw.slotMap ? safeClone(hRaw.slotMap) : null,
          members: safeClone(this._members)
        });
        return;
      }
      if (hRaw.type === 'state_sync') {
        this._emit({
          type: 'state_sync',
          state: safeClone(hRaw.state),
          meta: hRaw.meta ? safeClone(hRaw.meta) : null
        });
        return;
      }
      if (hRaw.type === 'GAME_EVENT') {
        this._emit({
          type: 'game_event',
          payload: safeClone(hRaw.payload)
        });
        return;
      }
      if (hRaw.type === 'room_expired') {
        var expMsg = String(hRaw.message || '人間不在が15分続いたため、ルームを自動消去しました。');
        var expCb = this._onEvent;
        this._isExpiring = true;
        this.disconnect();
        this._isExpiring = false;
        if (typeof expCb === 'function') {
          try { expCb({ type: 'room_expired', message: expMsg }); } catch (e7) {}
        }
        return;
      }
      if (hRaw.type === 'host_disconnected') {
        this._connected = false;
        this._emit({
          type: 'host_disconnected',
          message: String(hRaw.message || 'ホストが退出しました。')
        });
      }
    }
  };

  CustomServerAdapter.prototype._scheduleWsReconnect = function (nonce, attempt) {
    var self = this;
    if (nonce !== this._sessionNonce || this._closingIntentionally || !this._connected) return;
    if (attempt > 4) {
      _xhrJson('POST', this.httpBase + '/api/rooms', {
        action: 'reconnect',
        roomId: this._roomId,
        role: this._isHost ? 'host' : 'guest',
        peerId: this._peerId,
        clientId: this._clientId,
        resumeTicket: this._serverResumeTicket,
        sinceSeq: this._lastSeq
      }, 2500).then(function (pRes) {
        if (nonce !== self._sessionNonce || self._closingIntentionally) return;
        if (pRes && pRes.ok && pRes.data) {
          self._reconnecting = false;
          self._transport = 'http';
          var pMsgs = Array.isArray(pRes.data.messages) ? pRes.data.messages : [];
          for (var pi = 0; pi < pMsgs.length; pi++) {
            self._handleServerEnvelope(nonce, pMsgs[pi]);
          }
          self._startHttpPolling(nonce);
          return;
        }
        self._reconnecting = false;
        self._connected = false;
        if (!self._isHost) {
          self._emit({ type: 'host_disconnected', message: 'クラウドサーバーとの接続が切れました。' });
        } else {
          self._emit({ type: 'error', code: 'socket-closed', message: 'クラウドサーバーとの接続が切断されました。' });
        }
      });
      return;
    }
    this._reconnecting = true;
    var delays = [300, 750, 1400, 2300];
    var waitMs = delays[Math.min(attempt - 1, delays.length - 1)];
    this._reconnectTimer = setTimeout(function () {
      self._reconnectTimer = null;
      if (nonce !== self._sessionNonce || self._closingIntentionally || !self._connected) return;
      if (typeof global.WebSocket !== 'function') {
        self._scheduleWsReconnect(nonce, 5);
        return;
      }
      var ws;
      try {
        ws = new global.WebSocket(self.wsUrl);
      } catch (e) {
        self._scheduleWsReconnect(nonce, attempt + 1);
        return;
      }
      var opened = false;
      var cTimer = setTimeout(function () {
        if (!opened) {
          try { ws.close(); } catch (e2) {}
        }
      }, 2200);
      ws.onopen = function () {
        clearTimeout(cTimer);
        if (nonce !== self._sessionNonce || self._closingIntentionally) {
          try { ws.close(); } catch (e3) {}
          return;
        }
        opened = true;
        self._socket = ws;
        self._transport = 'ws';
        self._reconnecting = false;
        self._startWsPing();
        try {
          ws.send(JSON.stringify({
            type: 'RECONNECT_ROOM',
            roomId: self._roomId,
            role: self._isHost ? 'host' : 'guest',
            peerId: self._peerId,
            clientId: self._clientId,
            resumeTicket: self._serverResumeTicket,
            lastSeq: self._lastSeq
          }));
          if (self._pendingOutbound && self._pendingOutbound.length > 0) {
            var q = self._pendingOutbound.splice(0, self._pendingOutbound.length);
            for (var qi = 0; qi < q.length; qi++) {
              ws.send(JSON.stringify(q[qi]));
            }
          }
        } catch (e4) {}
      };
      ws.onmessage = function (ev) {
        if (nonce !== self._sessionNonce) return;
        var parsed = null;
        try { parsed = JSON.parse(ev.data); } catch (e5) { parsed = null; }
        if (parsed) self._handleServerEnvelope(nonce, parsed);
      };
      ws.onerror = function () {};
      ws.onclose = function () {
        clearTimeout(cTimer);
        if (nonce !== self._sessionNonce || self._closingIntentionally) return;
        if (!opened) {
          self._scheduleWsReconnect(nonce, attempt + 1);
        } else if (self._socket === ws) {
          self._socket = null;
          self._scheduleWsReconnect(nonce, 1);
        }
      };
    }, waitMs);
  };

  CustomServerAdapter.prototype._tryHttpCreateRoom = function (nonce, cleanPass, roomPeerId, hostName, allowTakeover) {
    var self = this;
    return _xhrJson('GET', this.httpBase + '/api/health', null, 1600).then(function (hRes) {
      if (nonce !== self._sessionNonce) return { ok: false, code: 'cancelled', error: 'cancelled', fallbackEligible: false };
      if (!hRes || !hRes.ok || !hRes.data || !hRes.data.ok) {
        return { ok: false, code: 'cloud-unreachable', error: 'クラウドサーバーへ接続できません。', fallbackEligible: true };
      }
      return _xhrJson('POST', self.httpBase + '/api/rooms', {
        action: 'create',
        roomId: roomPeerId,
        passphrase: cleanPass,
        hostName: hostName,
        clientId: self._clientId,
        peerId: self._peerId,
        allowTakeover: allowTakeover,
        appVersion: getLocalAppVersion()
      }, 3000).then(function (cRes) {
        if (nonce !== self._sessionNonce) return { ok: false, code: 'cancelled', error: 'cancelled', fallbackEligible: false };
        if (!cRes || !cRes.ok || !cRes.data || cRes.data.ok === false) {
          var errCode = (cRes && cRes.data && cRes.data.code) || 'http-create-failed';
          var isTaken = (errCode === 'id-taken' || errCode === 'unavailable-id');
          var errMsg = isTaken
            ? 'この合言葉のルームは既に存在します。別の合言葉にするか「参加する」を選んでください。'
            : ((cRes && cRes.data && cRes.data.message) || 'ルーム作成に失敗しました。');
          return { ok: false, code: isTaken ? 'unavailable-id' : errCode, error: errMsg, fallbackEligible: !isTaken };
        }
        self._transport = 'http';
        self._peerId = String(cRes.data.peerId || self._peerId);
        self._serverResumeTicket = String(cRes.data.resumeTicket || '');
        self._lastSeq = typeof cRes.data.lastSeq === 'number' ? cRes.data.lastSeq : 0;
        self._connected = true;
        self._resetIdleExpireTimer();
        self._resetLobbyEmptyTimer();
        saveRejoinInfo({
          passphrase: cleanPass,
          roomPeerId: roomPeerId,
          playerName: hostName,
          slotIdx: self._mySlotIdx,
          isHost: true,
          resumeTicket: self._serverResumeTicket,
          clientId: self._clientId,
          inGame: false,
          interrupted: false
        });
        var members = self._rebuildHostMembers(hostName);
        self._startHttpPolling(nonce);
        self._emit({ type: 'room_created', roomId: roomPeerId, peerId: self._peerId, members: members });
        self._emit({ type: 'lobby_update', members: members });
        return {
          ok: true,
          roomId: roomPeerId,
          peerId: self._peerId,
          slotIdx: 0,
          isHost: true,
          members: members
        };
      });
    });
  };

  CustomServerAdapter.prototype.createRoom = function (passphrase, playerName, onEvent, createOpts) {
    var self = this;
    this.disconnect();
    this._onEvent = typeof onEvent === 'function' ? onEvent : null;
    this._closingIntentionally = false;

    var cleanPass = String(passphrase || '').trim();
    if (!cleanPass) {
      var emptyMsg = '合言葉を入力してください。';
      this._emit({ type: 'error', code: 'empty-passphrase', message: emptyMsg });
      return Promise.resolve({ ok: false, code: 'empty-passphrase', error: emptyMsg, fallbackEligible: false });
    }

    var hostName = String(playerName || 'ホスト社長').trim() || 'ホスト社長';
    this._passphrase = cleanPass;
    this._roomHostName = hostName;
    this._kickedClients = new Set();
    var roomPeerId = computeRoomId(cleanPass);
    var nonce = ++this._sessionNonce;
    this._isHost = true;
    this._roomId = roomPeerId;
    this._mySlotIdx = 0;
    this._started = false;
    this._clientId = getTabClientId();
    this._peerId = 'host-' + this._clientId.slice(0, 12);
    this._attachUnloadGuard();

    var allowTakeover = !!(this._allowResumeTakeover || (createOpts && createOpts.allowTakeover));
    var wsTimeoutMs = (this.options && typeof this.options.wsConnectTimeoutMs === 'number')
      ? this.options.wsConnectTimeoutMs
      : 1800;

    if (typeof global.WebSocket !== 'function' || (this.options && this.options.forceHttp)) {
      return this._tryHttpCreateRoom(nonce, cleanPass, roomPeerId, hostName, allowTakeover).then(function (res) {
        if (!res.ok && !res.fallbackEligible) {
          self._emit({ type: 'error', code: res.code, message: res.error });
        }
        return res;
      });
    }

    return new Promise(function (resolve) {
      var settled = false;
      var wsHandshook = false;
      var ws;
      function finish(res) {
        if (settled) return;
        settled = true;
        if (self._connectTimer) {
          clearTimeout(self._connectTimer);
          self._connectTimer = null;
        }
        resolve(res);
      }
      function fallbackToHttp() {
        if (settled) return;
        if (ws) {
          try { ws.onopen = ws.onmessage = ws.onerror = ws.onclose = null; ws.close(); } catch (e) {}
          ws = null;
        }
        self._socket = null;
        self._tryHttpCreateRoom(nonce, cleanPass, roomPeerId, hostName, allowTakeover).then(function (httpRes) {
          if (!httpRes.ok && !httpRes.fallbackEligible) {
            self._emit({ type: 'error', code: httpRes.code, message: httpRes.error });
          }
          finish(httpRes);
        });
      }

      self._connectTimer = setTimeout(function () {
        if (!wsHandshook) fallbackToHttp();
      }, wsTimeoutMs);

      try {
        ws = new global.WebSocket(self.wsUrl);
      } catch (err) {
        fallbackToHttp();
        return;
      }
      self._socket = ws;

      ws.onopen = function () {
        if (nonce !== self._sessionNonce || settled) return;
        try {
          ws.send(JSON.stringify({
            type: 'CREATE_ROOM',
            roomId: roomPeerId,
            passphrase: cleanPass,
            hostName: hostName,
            clientId: self._clientId,
            peerId: self._peerId,
            allowTakeover: allowTakeover,
            appVersion: getLocalAppVersion()
          }));
        } catch (e) {
          fallbackToHttp();
        }
      };

      ws.onmessage = function (ev) {
        if (nonce !== self._sessionNonce) return;
        var msg = null;
        try { msg = JSON.parse(ev.data); } catch (e2) { msg = null; }
        if (!msg || typeof msg !== 'object') return;
        if (!wsHandshook) {
          if (msg.type === 'ROOM_CREATED') {
            wsHandshook = true;
            self._transport = 'ws';
            self._peerId = String(msg.peerId || self._peerId);
            self._serverResumeTicket = String(msg.resumeTicket || '');
            if (typeof msg.seq === 'number') self._lastSeq = msg.seq;
            self._connected = true;
            self._startWsPing();
            self._resetIdleExpireTimer();
            self._resetLobbyEmptyTimer();
            saveRejoinInfo({
              passphrase: cleanPass,
              roomPeerId: roomPeerId,
              playerName: hostName,
              slotIdx: self._mySlotIdx,
              isHost: true,
              resumeTicket: self._serverResumeTicket,
              clientId: self._clientId,
              inGame: false,
              interrupted: false
            });
            var members = self._rebuildHostMembers(hostName);
            self._emit({ type: 'room_created', roomId: roomPeerId, peerId: self._peerId, members: members });
            self._emit({ type: 'lobby_update', members: members });
            finish({
              ok: true,
              roomId: roomPeerId,
              peerId: self._peerId,
              slotIdx: 0,
              isHost: true,
              members: members
            });
            return;
          }
          if (msg.type === 'ROOM_ERROR') {
            wsHandshook = true;
            var isTaken = (msg.code === 'id-taken' || msg.code === 'unavailable-id');
            var errTxt = isTaken
              ? 'この合言葉のルームは既に存在します。別の合言葉にするか「参加する」を選んでください。'
              : String(msg.message || 'ルーム作成に失敗しました。');
            self.disconnect();
            self._emit({ type: 'error', code: isTaken ? 'unavailable-id' : (msg.code || 'room-error'), message: errTxt });
            finish({ ok: false, code: isTaken ? 'unavailable-id' : (msg.code || 'room-error'), error: errTxt, fallbackEligible: false });
            return;
          }
        }
        self._handleServerEnvelope(nonce, msg);
      };

      ws.onerror = function () {
        if (!wsHandshook) fallbackToHttp();
      };

      ws.onclose = function () {
        if (nonce !== self._sessionNonce || self._closingIntentionally) return;
        if (!wsHandshook) {
          fallbackToHttp();
        } else if (self._socket === ws) {
          self._socket = null;
          self._scheduleWsReconnect(nonce, 1);
        }
      };
    });
  };

  CustomServerAdapter.prototype._beginGuestHelloHandshake = function (nonce, guestName, roomPeerId, joinTicket, totalWaitMs) {
    var self = this;
    this._pendingJoinName = guestName;
    var helloPayload = {
      type: 'join_hello',
      name: guestName,
      roomId: roomPeerId,
      clientId: this._clientId,
      resumeTicket: joinTicket,
      appVersion: getLocalAppVersion()
    };
    return new Promise(function (resolve) {
      var settled = false;
      var waitTimer = setTimeout(function () {
        if (settled || nonce !== self._sessionNonce) return;
        settled = true;
        self._pendingJoinFinish = null;
        var msg = 'ホストからの応答がタイムアウトしました。';
        self.disconnect();
        self._emit({ type: 'error', code: 'timeout', message: msg });
        resolve({ ok: false, code: 'timeout', error: msg, fallbackEligible: false });
      }, totalWaitMs || 8000);

      self._pendingJoinFinish = function (res) {
        if (settled) return;
        settled = true;
        clearTimeout(waitTimer);
        if (self._joinRetryTimer) {
          clearInterval(self._joinRetryTimer);
          self._joinRetryTimer = null;
        }
        resolve(res);
      };

      self._sendToHost(helloPayload);
      var retries = 0;
      self._joinRetryTimer = setInterval(function () {
        if (settled || nonce !== self._sessionNonce || retries++ >= 5) {
          if (self._joinRetryTimer) {
            clearInterval(self._joinRetryTimer);
            self._joinRetryTimer = null;
          }
          return;
        }
        self._sendToHost(helloPayload);
      }, 650);
    });
  };

  CustomServerAdapter.prototype._tryHttpJoinRoom = function (nonce, cleanPass, roomPeerId, guestName, joinTicket) {
    var self = this;
    return _xhrJson('GET', this.httpBase + '/api/health', null, 1600).then(function (hRes) {
      if (nonce !== self._sessionNonce) return { ok: false, code: 'cancelled', error: 'cancelled', fallbackEligible: false };
      if (!hRes || !hRes.ok || !hRes.data || !hRes.data.ok) {
        return { ok: false, code: 'cloud-unreachable', error: 'クラウドサーバーへ接続できません。', fallbackEligible: true };
      }
      return _xhrJson('POST', self.httpBase + '/api/rooms', {
        action: 'join',
        roomId: roomPeerId,
        playerName: guestName,
        clientId: self._clientId,
        peerId: self._peerId,
        resumeTicket: joinTicket,
        appVersion: getLocalAppVersion()
      }, 3000).then(function (jRes) {
        if (nonce !== self._sessionNonce) return { ok: false, code: 'cancelled', error: 'cancelled', fallbackEligible: false };
        if (!jRes || !jRes.ok || !jRes.data || jRes.data.ok === false) {
          var code = (jRes && jRes.data && jRes.data.code) || 'room-not-found';
          var notFound = (code === 'room-not-found' || code === 'peer-unavailable');
          var isAuthErr = (code === 'kicked' || code === 'join-rejected');
          var errMsg = notFound
            ? '指定された合言葉のルームが見つかりません。ホストが部屋を開いているか確認してください。'
            : ((jRes && jRes.data && jRes.data.message) || 'ルームへの接続に失敗しました。');
          return { ok: false, code: notFound ? 'peer-unavailable' : code, error: errMsg, fallbackEligible: !(notFound || isAuthErr) };
        }
        self._transport = 'http';
        self._peerId = String(jRes.data.peerId || self._peerId);
        self._serverResumeTicket = String(jRes.data.resumeTicket || joinTicket || '');
        self._lastSeq = typeof jRes.data.lastSeq === 'number' ? jRes.data.lastSeq : 0;
        self._startHttpPolling(nonce);
        return self._beginGuestHelloHandshake(nonce, guestName, roomPeerId, joinTicket, 8000);
      });
    });
  };

  CustomServerAdapter.prototype.joinRoom = function (passphrase, playerName, onEvent, joinOpts) {
    var self = this;
    this.disconnect();
    this._onEvent = typeof onEvent === 'function' ? onEvent : null;
    this._closingIntentionally = false;
    var opts = (joinOpts && typeof joinOpts === 'object') ? joinOpts : {};
    var isExplicitRejoin = !!opts.isRejoin;

    var cleanPass = String(passphrase || '').trim();
    if (!cleanPass) {
      var emptyMsg = '合言葉を入力してください。';
      this._emit({ type: 'error', code: 'empty-passphrase', message: emptyMsg });
      return Promise.resolve({ ok: false, code: 'empty-passphrase', error: emptyMsg, fallbackEligible: false });
    }

    var guestName = String(playerName || 'ゲスト社長').trim() || 'ゲスト社長';
    var roomPeerId = computeRoomId(cleanPass);
    var nonce = ++this._sessionNonce;
    this._passphrase = cleanPass;
    this._isHost = false;
    this._roomId = roomPeerId;
    this._started = false;

    var joinTicket = '';
    var activeGuestClientId = '';
    if (isExplicitRejoin) {
      if (typeof opts.resumeTicket === 'string' && opts.resumeTicket) joinTicket = opts.resumeTicket;
      if (typeof opts.clientId === 'string' && /^[a-f0-9]{32}$/.test(opts.clientId)) {
        activeGuestClientId = opts.clientId;
        try {
          if (typeof global.sessionStorage !== 'undefined' && global.sessionStorage) {
            global.sessionStorage.setItem(CLIENT_ID_STORAGE_KEY, activeGuestClientId);
          }
        } catch (e) {}
      }
      if (!joinTicket || !activeGuestClientId) {
        var savedRj = getSavedRejoinInfo();
        if (savedRj && savedRj.roomPeerId === roomPeerId) {
          if (!joinTicket && savedRj.resumeTicket) joinTicket = savedRj.resumeTicket;
          if (!activeGuestClientId && savedRj.clientId && /^[a-f0-9]{32}$/.test(savedRj.clientId)) {
            activeGuestClientId = savedRj.clientId;
            try {
              if (typeof global.sessionStorage !== 'undefined' && global.sessionStorage) {
                global.sessionStorage.setItem(CLIENT_ID_STORAGE_KEY, activeGuestClientId);
              }
            } catch (e2) {}
          }
        }
      }
    } else {
      try {
        if (typeof global.sessionStorage !== 'undefined' && global.sessionStorage) {
          joinTicket = global.sessionStorage.getItem('momo.room.' + roomPeerId) || '';
        }
      } catch (e3) {}
    }
    if (!activeGuestClientId) {
      activeGuestClientId = getTabClientId();
    }
    this._clientId = activeGuestClientId;
    this._peerId = 'guest-' + activeGuestClientId.slice(0, 12);
    this._attachUnloadGuard();

    var wsTimeoutMs = (this.options && typeof this.options.wsConnectTimeoutMs === 'number')
      ? this.options.wsConnectTimeoutMs
      : 1800;

    if (typeof global.WebSocket !== 'function' || (this.options && this.options.forceHttp)) {
      return this._tryHttpJoinRoom(nonce, cleanPass, roomPeerId, guestName, joinTicket).then(function (res) {
        if (!res.ok && !res.fallbackEligible) {
          self._emit({ type: 'error', code: res.code, message: res.error });
        }
        return res;
      });
    }

    return new Promise(function (resolve) {
      var settled = false;
      var wsRoomJoined = false;
      var ws;
      function finish(res) {
        if (settled) return;
        settled = true;
        if (self._connectTimer) {
          clearTimeout(self._connectTimer);
          self._connectTimer = null;
        }
        resolve(res);
      }
      function fallbackToHttp() {
        if (settled) return;
        if (ws) {
          try { ws.onopen = ws.onmessage = ws.onerror = ws.onclose = null; ws.close(); } catch (e) {}
          ws = null;
        }
        self._socket = null;
        self._tryHttpJoinRoom(nonce, cleanPass, roomPeerId, guestName, joinTicket).then(function (httpRes) {
          if (!httpRes.ok && !httpRes.fallbackEligible) {
            self._emit({ type: 'error', code: httpRes.code, message: httpRes.error });
          }
          finish(httpRes);
        });
      }

      self._connectTimer = setTimeout(function () {
        if (!wsRoomJoined) fallbackToHttp();
      }, wsTimeoutMs);

      try {
        ws = new global.WebSocket(self.wsUrl);
      } catch (err) {
        fallbackToHttp();
        return;
      }
      self._socket = ws;

      ws.onopen = function () {
        if (nonce !== self._sessionNonce || settled) return;
        try {
          ws.send(JSON.stringify({
            type: 'JOIN_ROOM',
            roomId: roomPeerId,
            playerName: guestName,
            clientId: self._clientId,
            peerId: self._peerId,
            resumeTicket: joinTicket,
            appVersion: getLocalAppVersion()
          }));
        } catch (e4) {
          fallbackToHttp();
        }
      };

      ws.onmessage = function (ev) {
        if (nonce !== self._sessionNonce) return;
        var msg = null;
        try { msg = JSON.parse(ev.data); } catch (e5) { msg = null; }
        if (!msg || typeof msg !== 'object') return;
        if (!wsRoomJoined) {
          if (msg.type === 'JOINED_ROOM') {
            wsRoomJoined = true;
            if (self._connectTimer) {
              clearTimeout(self._connectTimer);
              self._connectTimer = null;
            }
            self._transport = 'ws';
            self._peerId = String(msg.peerId || self._peerId);
            self._serverResumeTicket = String(msg.resumeTicket || joinTicket || '');
            if (typeof msg.seq === 'number') self._lastSeq = msg.seq;
            self._startWsPing();
            self._beginGuestHelloHandshake(nonce, guestName, roomPeerId, joinTicket, 8000).then(finish);
            return;
          }
          if (msg.type === 'ROOM_ERROR') {
            wsRoomJoined = true;
            var notFound = (msg.code === 'room-not-found' || msg.code === 'peer-unavailable');
            var errMsg = notFound
              ? '指定された合言葉のルームが見つかりません。ホストが部屋を開いているか確認してください。'
              : String(msg.message || 'ルームへの接続に失敗しました。');
            self.disconnect();
            self._emit({ type: 'error', code: notFound ? 'peer-unavailable' : (msg.code || 'room-error'), message: errMsg });
            finish({ ok: false, code: notFound ? 'peer-unavailable' : (msg.code || 'room-error'), error: errMsg, fallbackEligible: false });
            return;
          }
        }
        self._handleServerEnvelope(nonce, msg);
      };

      ws.onerror = function () {
        if (!wsRoomJoined) fallbackToHttp();
      };

      ws.onclose = function () {
        if (nonce !== self._sessionNonce || self._closingIntentionally) return;
        if (!wsRoomJoined) {
          fallbackToHttp();
        } else if (self._socket === ws) {
          self._socket = null;
          if (self._connected) {
            self._scheduleWsReconnect(nonce, 1);
          } else if (typeof self._pendingJoinFinish === 'function') {
            var jf = self._pendingJoinFinish;
            self._pendingJoinFinish = null;
            self.disconnect();
            var cMsg = 'ホストとの接続が閉じられました。';
            self._emit({ type: 'error', code: 'connection-closed', message: cMsg });
            jf({ ok: false, code: 'connection-closed', error: cMsg, fallbackEligible: false });
          }
        }
      };
    });
  };

  CustomServerAdapter.prototype._notifyBeforeExpire = function (msg) {
    if (this._isHost && this._connected) {
      this._broadcastToGuests({ type: 'room_expired', message: msg });
    }
  };

  CustomServerAdapter.prototype.touchHumanActivity = function () {
    if (!this._connected) return false;
    this._resetIdleExpireTimer();
    if (!this._isHost) {
      this._sendToHost({ type: 'heartbeat', ts: Date.now() });
    }
    return true;
  };

  CustomServerAdapter.prototype.kickGuest = function (slotIdx) {
    if (!this._isHost || !this._connected || typeof slotIdx !== 'number' || slotIdx < 0 || slotIdx === this._mySlotIdx) return false;
    var self = this;
    var peerId = Object.keys(this._guestConns).find(function (id) {
      return self._guestConns[id].slotIdx === slotIdx && self._guestConns[id].connected;
    });
    if (!peerId) return false;
    var entry = this._guestConns[peerId];
    this._kickedClients.add(entry.clientId);
    entry.ticket = null;
    entry.connected = false;
    this._sendToGuest(peerId, { type: 'kicked' });
    this._sendEnvelope({ type: 'KICK_GUEST', roomId: this._roomId, targetPeerId: peerId });
    if (!this._started) delete this._guestConns[peerId];
    var members = this._rebuildHostMembers(this._roomHostName);
    this._broadcastToGuests({ type: 'lobby_update', members: members });
    this._emit({
      type: 'member_left',
      kicked: true,
      member: { slotIdx: slotIdx, peerId: peerId, name: entry.name, isHost: false, connected: false },
      members: members
    });
    if (!this._started && !this._hasConnectedGuests()) {
      this._resetLobbyEmptyTimer();
    }
    return true;
  };

  CustomServerAdapter.prototype.resumeGuest = function (peerId, state) {
    var entry = this._guestConns[peerId];
    if (this._isHost && this._started && entry && entry.connected) {
      var slotMap = {};
      slotMap[peerId] = entry.slotIdx;
      this._sendToGuest(peerId, {
        type: 'game_start',
        state: safeClone(state),
        slotMap: slotMap,
        members: safeClone(this._members)
      });
    }
  };

  CustomServerAdapter.prototype.startGame = function (payload) {
    if (!this._connected || !this._isHost) return false;
    this._started = true;
    this._clearLobbyEmptyTimer();
    this.touchHumanActivity();
    var hostRj = getSavedRejoinInfo({ tabOnly: true });
    if (hostRj && hostRj.roomPeerId === this._roomId) {
      hostRj.slotIdx = this._mySlotIdx;
      hostRj.inGame = true;
      hostRj.interrupted = false;
      saveRejoinInfo(hostRj);
    }
    var msg = {
      type: 'game_start',
      config: payload && payload.config ? safeClone(payload.config) : null,
      state: payload && payload.state ? safeClone(payload.state) : safeClone(payload),
      slotMap: payload && payload.slotMap ? safeClone(payload.slotMap) : null,
      members: safeClone(this._members)
    };
    this._broadcastToGuests(msg);
    this._emit({
      type: 'game_start',
      config: msg.config,
      state: msg.state,
      slotMap: msg.slotMap,
      members: msg.members
    });
    return true;
  };

  CustomServerAdapter.prototype.sendAction = function (action) {
    if (!this._connected) return false;
    var cloned = safeClone(action);
    if (!cloned || cloned.isCpu !== true) {
      this.touchHumanActivity();
    }
    if (this._isHost) {
      this._emit({
        type: 'action',
        action: cloned,
        fromSlotIdx: typeof this._mySlotIdx === 'number' ? this._mySlotIdx : 0,
        fromPeerId: this._peerId
      });
      return true;
    }
    return this._sendToHost({ type: 'action', action: cloned });
  };

  CustomServerAdapter.prototype.broadcastState = function (state, meta) {
    if (!this._connected || !this._isHost) return false;
    return this._broadcastToGuests({
      type: 'state_sync',
      state: state,
      meta: meta || null
    });
  };

  CustomServerAdapter.prototype.broadcastEvent = function (payload, recipientSlot) {
    if (!this._connected || !this._isHost) return false;
    if (isTurnProgress(payload)) this._resetIdleExpireTimer();
    if (payload && (payload.type === 'CHAT' || payload.type === 'chat' || (payload.isHuman === true && payload.isCpu !== true))) {
      this.touchHumanActivity();
    }
    var msg = { type: 'GAME_EVENT', payload: payload };
    if (Number.isInteger(recipientSlot)) {
      var guests = this._guestConns;
      var peerId = Object.keys(guests).find(function (key) {
        return guests[key].connected && guests[key].slotIdx === recipientSlot;
      });
      return this._sendToGuest(peerId, msg);
    }
    return this._broadcastToGuests(msg);
  };

  CustomServerAdapter.prototype.disconnect = function () {
    this._closingIntentionally = true;
    this._sessionNonce++;
    this._reconnecting = false;
    this._pendingJoinFinish = null;
    this._clearIdleExpireTimer();
    this._clearTimers();
    this._detachUnloadGuard();

    if (this._connected && !this._isExpiring && this._roomId && this._peerId) {
      if (this._isHost) {
        this._broadcastToGuests({ type: 'host_disconnected', message: 'ホストがルームを閉じました。' });
      } else {
        this._sendToHost({ type: 'leave_room', slotIdx: this._mySlotIdx, peerId: this._peerId });
      }
      if (this._transport === 'ws' && this._socket && this._socket.readyState === 1) {
        try {
          this._socket.send(JSON.stringify({ type: 'LEAVE_ROOM', roomId: this._roomId, peerId: this._peerId }));
        } catch (e) {}
      } else if (this._transport === 'http') {
        _xhrJson('POST', this.httpBase + '/api/rooms', {
          action: 'leave',
          roomId: this._roomId,
          role: this._isHost ? 'host' : 'guest',
          peerId: this._peerId
        }, 1500);
      }
    }

    if (this._socket) {
      try {
        this._socket.onopen = this._socket.onmessage = this._socket.onerror = this._socket.onclose = null;
        this._socket.close();
      } catch (e2) {}
      this._socket = null;
    }

    this._transport = 'none';
    this._guestConns = {};
    this._pendingGuestMeta = {};
    this._pendingOutbound = [];
    this._allowResumeTakeover = false;
    BaseNetworkAdapter.prototype.disconnect.call(this);
  };

  /**
   * HybridAutoAdapter - クラウド WebSocket -> クラウド HTTP中継 -> PeerJS (P2P) 自動フォールバックアダプター
   */
  function HybridAutoAdapter(options) {
    BaseNetworkAdapter.call(this, 'auto', options);
    this._delegate = new CustomServerAdapter(options);
    this._savedMaxPlayers = getMaxPlayers();
    this._savedAllowTakeover = false;
  }
  HybridAutoAdapter.prototype = Object.create(BaseNetworkAdapter.prototype);
  HybridAutoAdapter.prototype.constructor = HybridAutoAdapter;

  HybridAutoAdapter.prototype.getTransportLabel = function () {
    return (this._delegate && typeof this._delegate.getTransportLabel === 'function')
      ? this._delegate.getTransportLabel()
      : '高速クラウドWebSocket';
  };

  HybridAutoAdapter.prototype.getLobbyInfo = function () {
    if (this._delegate && typeof this._delegate.getLobbyInfo === 'function') {
      var info = this._delegate.getLobbyInfo();
      info.transportLabel = this.getTransportLabel();
      return info;
    }
    return BaseNetworkAdapter.prototype.getLobbyInfo.call(this);
  };

  HybridAutoAdapter.prototype.setMaxPlayers = function (maxCount) {
    this._savedMaxPlayers = maxCount;
    if (this._delegate && typeof this._delegate.setMaxPlayers === 'function') {
      return this._delegate.setMaxPlayers(maxCount);
    }
    return maxCount;
  };

  HybridAutoAdapter.prototype.setAllowResumeTakeover = function (enabled) {
    this._savedAllowTakeover = !!enabled;
    if (this._delegate && typeof this._delegate.setAllowResumeTakeover === 'function') {
      this._delegate.setAllowResumeTakeover(enabled);
    }
  };

  HybridAutoAdapter.prototype.remapSlots = function (peerIdToSlotMap, hostSlotIdx, unmappedToMinusOne) {
    if (this._delegate && typeof this._delegate.remapSlots === 'function') {
      return this._delegate.remapSlots(peerIdToSlotMap, hostSlotIdx, unmappedToMinusOne);
    }
    return [];
  };

  HybridAutoAdapter.prototype._switchToPeerFallback = function () {
    if (this._delegate) {
      try { this._delegate.disconnect(); } catch (e) {}
    }
    var p2p = new PeerJSAdapter(this.options);
    p2p.setMaxPlayers(this._savedMaxPlayers);
    p2p.setAllowResumeTakeover(this._savedAllowTakeover);
    this._delegate = p2p;
    return p2p;
  };

  HybridAutoAdapter.prototype.createRoom = function (passphrase, playerName, onEvent, createOpts) {
    var self = this;
    var cloud = new CustomServerAdapter(this.options);
    cloud.setMaxPlayers(this._savedMaxPlayers);
    cloud.setAllowResumeTakeover(this._savedAllowTakeover);
    this._delegate = cloud;
    return cloud.createRoom(passphrase, playerName, onEvent, createOpts).then(function (res) {
      if (res && res.ok) return res;
      if (res && res.fallbackEligible && self._delegate === cloud) {
        if (self.options && self.options.serverChoice === 'legacy' && typeof global.Peer === 'function') {
          var p2p = self._switchToPeerFallback();
          return p2p.createRoom(passphrase, playerName, onEvent);
        }
        cloud._emit({ type: 'error', code: res.code, message: res.error });
      }
      return res;
    });
  };

  HybridAutoAdapter.prototype.joinRoom = function (passphrase, playerName, onEvent, joinOpts) {
    var self = this;
    var cloud = new CustomServerAdapter(this.options);
    cloud.setMaxPlayers(this._savedMaxPlayers);
    cloud.setAllowResumeTakeover(this._savedAllowTakeover);
    this._delegate = cloud;
    return cloud.joinRoom(passphrase, playerName, onEvent, joinOpts).then(function (res) {
      if (res && res.ok) return res;
      if (res && res.fallbackEligible && self._delegate === cloud) {
        if (self.options && self.options.serverChoice === 'legacy' && typeof global.Peer === 'function') {
          var p2p = self._switchToPeerFallback();
          return p2p.joinRoom(passphrase, playerName, onEvent, joinOpts);
        }
        cloud._emit({ type: 'error', code: res.code, message: res.error });
      }
      return res;
    });
  };

  HybridAutoAdapter.prototype.startGame = function (payload) {
    return this._delegate ? this._delegate.startGame(payload) : false;
  };

  HybridAutoAdapter.prototype.resumeGuest = function (peerId, state) {
    if (this._delegate && typeof this._delegate.resumeGuest === 'function') {
      return this._delegate.resumeGuest(peerId, state);
    }
  };

  HybridAutoAdapter.prototype.kickGuest = function (slotIdx) {
    return (this._delegate && typeof this._delegate.kickGuest === 'function')
      ? this._delegate.kickGuest(slotIdx)
      : false;
  };

  HybridAutoAdapter.prototype.sendAction = function (action) {
    return this._delegate ? this._delegate.sendAction(action) : false;
  };

  HybridAutoAdapter.prototype.broadcastState = function (state, meta) {
    return this._delegate ? this._delegate.broadcastState(state, meta) : false;
  };

  HybridAutoAdapter.prototype.broadcastEvent = function (payload, recipientSlot) {
    return this._delegate ? this._delegate.broadcastEvent(payload, recipientSlot) : false;
  };

  HybridAutoAdapter.prototype.touchHumanActivity = function () {
    return this._delegate ? this._delegate.touchHumanActivity() : false;
  };

  HybridAutoAdapter.prototype.disconnect = function () {
    if (this._delegate) {
      try { this._delegate.disconnect(); } catch (e) {}
    }
    BaseNetworkAdapter.prototype.disconnect.call(this);
  };

  function getLocalAppVersion() {
    return (Momo.Updater && Momo.Updater.CURRENT_VERSION) ? String(Momo.Updater.CURRENT_VERSION) : '';
  }

  function isCloudBypassedForQa() {
    return !!(global.__qaPeerBridgeInstalled && !global.__MOMO_FORCE_CLOUD__);
  }

  /**
   * PeerJS Rendezvous + localStorage + BroadcastChannel による公開ルームディレクトリ
   */
  var RoomDirectory = (function () {
    var DIR_PEER_ID = 'momo-reiwa-lobby-dir-v1';
    var LOCAL_KEY = 'momo.recentRooms.v2.';
    var BC_NAME = 'momo-reiwa-recent-rooms-v2';
    var ROOM_TTL_MS = 120000;
    var HEARTBEAT_MS = 15000;
    var PEER_TIMEOUT_MS = 2500;

    var _bc = null;
    var _bcBound = false;
    var _brokerPeer = null;
    var _brokerOpen = false;
    var _brokerStarting = null;
    var _brokerRooms = {};
    var _queryPeer = null;
    var _queryOpen = false;
    var _queryOpening = null;
    var _pendingQueries = [];
    var _activeAnnouncement = null;
    var _heartbeatTimer = null;
    var _unloadBound = false;
    var _peerOptions = { debug: 0 };

    function sanitizeRoom(entry, prev) {
      if (!entry || typeof entry !== 'object') return null;
      var pass = String(entry.passphrase || (prev && prev.passphrase) || '').trim();
      var rId = String(entry.roomId || (prev && prev.roomId) || (pass ? computeRoomId(pass) : '')).trim();
      if (!rId || !pass) return null;
      var now = Date.now();
      var createdAt = (typeof entry.createdAt === 'number' && entry.createdAt > 0)
        ? entry.createdAt
        : ((prev && typeof prev.createdAt === 'number') ? prev.createdAt : now);
      var updatedAt = (typeof entry.updatedAt === 'number' && entry.updatedAt > 0)
        ? entry.updatedAt
        : now;
      var maxAllowed = getMaxPlayers();
      var rawMax = entry.maxPlayers !== undefined
        ? entry.maxPlayers
        : (entry.playerCount !== undefined ? entry.playerCount : (prev ? prev.maxPlayers : maxAllowed));
      var maxPlayers = parseInt(rawMax, 10);
      if (isNaN(maxPlayers) || maxPlayers < 2) maxPlayers = maxAllowed;
      if (maxPlayers > maxAllowed) maxPlayers = maxAllowed;
      var memberCount = parseInt(entry.memberCount !== undefined ? entry.memberCount : (prev ? prev.memberCount : 1), 10);
      if (isNaN(memberCount) || memberCount < 1) memberCount = 1;
      if (memberCount > maxPlayers) memberCount = maxPlayers;
      var mode = (entry.mode || (prev && prev.mode) || 'battle3') === 'classic' ? 'classic' : 'battle3';
      var years = parseInt(entry.years !== undefined ? entry.years : (prev ? prev.years : (mode === 'battle3' ? 3 : 10)), 10);
      if (isNaN(years) || years < 1) years = (mode === 'battle3' ? 3 : 10);
      if (mode === 'battle3') years = 3;
      return {
        roomId: rId,
        passphrase: pass,
        hostName: String(entry.hostName || (prev && prev.hostName) || 'ホスト社長').trim() || 'ホスト社長',
        memberCount: memberCount,
        maxPlayers: maxPlayers,
        mode: mode,
        years: years,
        started: Boolean(entry.started !== undefined ? entry.started : (prev && prev.started)),
        appVersion: String(entry.appVersion || (prev && prev.appVersion) || getLocalAppVersion() || ''),
        createdAt: createdAt,
        updatedAt: updatedAt
      };
    }

    function pruneRoomList(list, now) {
      var ts = typeof now === 'number' ? now : Date.now();
      var byId = {};
      if (Array.isArray(list)) {
        for (var i = 0; i < list.length; i++) {
          var rec = sanitizeRoom(list[i]);
          if (!rec) continue;
          if ((ts - rec.updatedAt) > ROOM_TTL_MS) continue;
          var cur = byId[rec.roomId];
          if (!cur || rec.updatedAt >= cur.updatedAt) {
            byId[rec.roomId] = rec;
          }
        }
      }
      var out = [];
      var keys = Object.keys(byId);
      for (var k = 0; k < keys.length; k++) {
        out.push(byId[keys[k]]);
      }
      out.sort(function (a, b) {
        return (b.updatedAt - a.updatedAt) || (b.createdAt - a.createdAt);
      });
      return out;
    }

    function pruneBrokerRooms() {
      var now = Date.now();
      var keys = Object.keys(_brokerRooms);
      var out = [];
      for (var i = 0; i < keys.length; i++) {
        var r = _brokerRooms[keys[i]];
        if (!r || (now - r.updatedAt) > ROOM_TTL_MS) {
          delete _brokerRooms[keys[i]];
        } else {
          out.push(safeClone(r));
        }
      }
      return out;
    }

    function readLocalRooms() {
      var raw = '';
      try {
        if (typeof global.localStorage !== 'undefined' && global.localStorage) {
          raw = global.localStorage.getItem(LOCAL_KEY + getServerChoice()) || '';
        }
      } catch (e) { return []; }
      if (!raw) return [];
      try {
        var parsed = JSON.parse(raw);
        var pruned = pruneRoomList(parsed);
        if (Array.isArray(parsed) && pruned.length !== parsed.length) {
          writeLocalRooms(pruned);
        }
        return pruned;
      } catch (e) {
        return [];
      }
    }

    function writeLocalRooms(list) {
      var pruned = pruneRoomList(list).slice(0, 24);
      try {
        if (typeof global.localStorage !== 'undefined' && global.localStorage) {
          global.localStorage.setItem(LOCAL_KEY + getServerChoice(), JSON.stringify(pruned));
        }
      } catch (e) {}
      return pruned;
    }

    function upsertLocalRoom(record) {
      if (!record) return;
      var list = readLocalRooms().filter(function (r) { return r.roomId !== record.roomId; });
      list.unshift(safeClone(record));
      writeLocalRooms(list);
    }

    function removeLocalRoom(roomId) {
      if (!roomId) return;
      var list = readLocalRooms().filter(function (r) { return r.roomId !== roomId; });
      writeLocalRooms(list);
    }

    function ensureChannel() {
      if (_bcBound) return _bc;
      _bcBound = true;
      if (typeof global.BroadcastChannel !== 'function') return null;
      try {
        _bc = new global.BroadcastChannel(BC_NAME);
        _bc.onmessage = function (ev) {
          var d = ev && ev.data;
          if (!d || typeof d !== 'object' || d.serverChoice !== getServerChoice()) return;
          if (d.type === 'dir_register' && d.room) {
            var rec = sanitizeRoom(d.room);
            if (rec) {
              upsertLocalRoom(rec);
              if (_brokerOpen) _brokerRooms[rec.roomId] = rec;
            }
          } else if (d.type === 'dir_unregister' && d.roomId) {
            removeLocalRoom(d.roomId);
            if (_brokerOpen) delete _brokerRooms[d.roomId];
          }
        };
      } catch (e) {
        _bc = null;
      }
      return _bc;
    }

    function postChannel(payload) {
      var ch = ensureChannel();
      if (!ch) return;
      try { ch.postMessage(Object.assign({ serverChoice: getServerChoice() }, payload)); } catch (e) {}
    }

    function attachUnloadGuard() {
      if (_unloadBound || typeof global.addEventListener !== 'function') return;
      _unloadBound = true;
      function onUnload() {
        try { stopAnnouncing(); } catch (e) {}
        try { closeQueryClient(); } catch (e) {}
      }
      global.addEventListener('beforeunload', onUnload);
      global.addEventListener('pagehide', onUnload);
    }

    function destroyBroker() {
      _brokerOpen = false;
      _brokerStarting = null;
      _brokerRooms = {};
      if (_brokerPeer) {
        try { _brokerPeer.destroy(); } catch (e) {}
        _brokerPeer = null;
      }
    }

    function tryBecomeBroker() {
      if (_brokerOpen && _brokerPeer && !_brokerPeer.destroyed) {
        return Promise.resolve(true);
      }
      if (_brokerStarting) return _brokerStarting;
      if (typeof global.Peer !== 'function') return Promise.resolve(false);

      attachUnloadGuard();
      _brokerStarting = new Promise(function (resolve) {
        var settled = false;
        var timer = setTimeout(function () {
          done(false, true);
        }, PEER_TIMEOUT_MS);

        function done(ok, shouldDestroy) {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          if (shouldDestroy) destroyBroker();
          _brokerStarting = null;
          resolve(ok);
        }

        var peer;
        try {
          peer = new global.Peer(DIR_PEER_ID, _peerOptions);
        } catch (e) {
          done(false, false);
          return;
        }
        _brokerPeer = peer;

        peer.on('open', function () {
          if (_brokerPeer !== peer) {
            try { peer.destroy(); } catch (e) {}
            done(false, false);
            return;
          }
          _brokerOpen = true;
          if (_activeAnnouncement) {
            _brokerRooms[_activeAnnouncement.roomId] = safeClone(_activeAnnouncement);
          }
          done(true, false);
        });

        peer.on('connection', function (conn) {
          if (!conn) return;
          conn.on('data', function (msg) {
            if (!msg || typeof msg !== 'object') return;
            if (msg.type === 'dir_register' && msg.room) {
              var rec = sanitizeRoom(msg.room, _brokerRooms[msg.room.roomId]);
              if (rec) {
                pruneBrokerRooms();
                _brokerRooms[rec.roomId] = rec;
                upsertLocalRoom(rec);
                postChannel({ type: 'dir_register', room: rec });
                try { if (conn.open) conn.send({ type: 'dir_ack', roomId: rec.roomId }); } catch (e) {}
              }
            } else if (msg.type === 'dir_unregister' && msg.roomId) {
              delete _brokerRooms[msg.roomId];
              removeLocalRoom(msg.roomId);
              postChannel({ type: 'dir_unregister', roomId: msg.roomId });
            } else if (msg.type === 'dir_list') {
              var merged = pruneRoomList(pruneBrokerRooms().concat(readLocalRooms()));
              try {
                if (conn.open) conn.send({ type: 'dir_rooms', rooms: merged });
              } catch (e) {}
              setTimeout(function () { try { conn.close(); } catch (e) {} }, 100);
            }
          });
          conn.on('error', function () {});
        });

        peer.on('error', function () {
          if (!settled) {
            done(false, true);
          }
        });

        peer.on('close', function () {
          if (_brokerPeer === peer) {
            _brokerOpen = false;
            _brokerPeer = null;
          }
        });
      });
      return _brokerStarting;
    }

    function failPendingQueries(reason) {
      var list = _pendingQueries.slice();
      _pendingQueries = [];
      for (var i = 0; i < list.length; i++) {
        try { list[i]({ ok: false, reason: reason || 'error' }); } catch (e) {}
      }
    }

    function ensureQueryPeer(timeoutMs) {
      if (_queryOpen && _queryPeer && !_queryPeer.destroyed && !_queryPeer.disconnected) {
        return Promise.resolve(_queryPeer);
      }
      if (_queryOpening) return _queryOpening;
      if (typeof global.Peer !== 'function') return Promise.resolve(null);

      attachUnloadGuard();
      var waitMs = Math.min(timeoutMs || PEER_TIMEOUT_MS, PEER_TIMEOUT_MS);
      _queryOpening = new Promise(function (resolve) {
        var settled = false;
        var timer = setTimeout(function () {
          finish(null, true);
        }, waitMs);

        function finish(p, destroyCurrent) {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          if (destroyCurrent) {
            _queryOpen = false;
            if (_queryPeer) {
              try { _queryPeer.destroy(); } catch (e) {}
              _queryPeer = null;
            }
          }
          _queryOpening = null;
          resolve(p);
        }

        var peer;
        try {
          peer = new global.Peer(undefined, _peerOptions);
        } catch (e) {
          finish(null, false);
          return;
        }
        _queryPeer = peer;

        peer.on('open', function () {
          if (_queryPeer !== peer) {
            try { peer.destroy(); } catch (e) {}
            finish(null, false);
            return;
          }
          _queryOpen = true;
          finish(peer, false);
        });

        peer.on('error', function (err) {
          var code = err && err.type ? String(err.type) : 'peer-error';
          failPendingQueries(code);
          if (!settled) {
            finish(null, true);
          } else if (code === 'network' || code === 'socket-error' || code === 'socket-closed' || code === 'server-error') {
            _queryOpen = false;
            if (_queryPeer === peer) {
              try { peer.destroy(); } catch (e) {}
              _queryPeer = null;
            }
          }
        });

        peer.on('close', function () {
          if (_queryPeer === peer) {
            _queryOpen = false;
            _queryPeer = null;
          }
          failPendingQueries('closed');
        });
      });
      return _queryOpening;
    }

    function sendBrokerRpc(payload, expectReplyType, timeoutMs) {
      if (_brokerOpen && _brokerPeer && !_brokerPeer.destroyed) {
        if (payload.type === 'dir_register' && payload.room) {
          var r = sanitizeRoom(payload.room, _brokerRooms[payload.room.roomId]);
          if (r) {
            pruneBrokerRooms();
            _brokerRooms[r.roomId] = r;
          }
          return Promise.resolve({ ok: true, localBroker: true });
        }
        if (payload.type === 'dir_unregister' && payload.roomId) {
          delete _brokerRooms[payload.roomId];
          return Promise.resolve({ ok: true, localBroker: true });
        }
        if (payload.type === 'dir_list') {
          return Promise.resolve({ ok: true, rooms: pruneRoomList(pruneBrokerRooms().concat(readLocalRooms())) });
        }
      }
      if (typeof global.Peer !== 'function') {
        return Promise.resolve({ ok: false, reason: 'peerjs-unavailable' });
      }
      var tMs = (typeof timeoutMs === 'number' && timeoutMs > 0) ? timeoutMs : PEER_TIMEOUT_MS;
      return ensureQueryPeer(tMs).then(function (peer) {
        if (!peer || peer.destroyed) {
          return { ok: false, reason: 'query-peer-unavailable' };
        }
        return new Promise(function (resolve) {
          var settled = false;
          var conn = null;
          var timer = setTimeout(function () {
            done({ ok: false, reason: 'timeout' });
          }, tMs);

          function onFail(res) {
            done(res || { ok: false, reason: 'peer-error' });
          }
          _pendingQueries.push(onFail);

          function done(res) {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            var idx = _pendingQueries.indexOf(onFail);
            if (idx >= 0) _pendingQueries.splice(idx, 1);
            if (conn) {
              try { conn.close(); } catch (e) {}
            }
            resolve(res);
          }

          try {
            conn = peer.connect(DIR_PEER_ID, { reliable: true });
          } catch (e) {
            done({ ok: false, reason: 'connect-threw' });
            return;
          }
          if (!conn) {
            done({ ok: false, reason: 'no-conn' });
            return;
          }

          conn.on('open', function () {
            if (settled) return;
            try {
              conn.send(payload);
              if (!expectReplyType) {
                setTimeout(function () { done({ ok: true }); }, 60);
              }
            } catch (e) {
              done({ ok: false, reason: 'send-failed' });
            }
          });

          conn.on('data', function (msg) {
            if (settled || !msg || typeof msg !== 'object') return;
            if (expectReplyType && msg.type === expectReplyType) {
              done({ ok: true, rooms: Array.isArray(msg.rooms) ? msg.rooms : [] });
            }
          });

          conn.on('close', function () {
            if (!settled) done({ ok: false, reason: 'conn-closed' });
          });

          conn.on('error', function () {
            if (!settled) done({ ok: false, reason: 'conn-error' });
          });
        });
      });
    }

    function cloudDirRequest(method, bodyObj, timeoutMs) {
      if (isCloudBypassedForQa()) {
        return Promise.resolve({ ok: false, status: 0, data: null, error: 'qa-bypass' });
      }
      var ep = _resolveCloudEndpoints();
      if (!ep || !ep.httpBase) {
        return Promise.resolve({ ok: false, status: 0, data: null, error: 'no-endpoint' });
      }
      var tMs = Math.min((typeof timeoutMs === 'number' && timeoutMs > 0) ? timeoutMs : 3000, 3000);
      return _xhrJson(method, ep.httpBase + '/api/rooms', bodyObj, tMs);
    }

    function registerOrPromote(record) {
      if (!record) return Promise.resolve(false);
      var legacy = getServerChoice() === 'legacy';
      return cloudDirRequest('POST', { action: 'announce', room: record }, 3000).then(function (cloudRes) {
        if (cloudRes && cloudRes.ok && cloudRes.data && cloudRes.data.ok !== false) {
          return true;
        }
        if (!legacy) return false;
        return sendBrokerRpc({ type: 'dir_register', room: record }, null, PEER_TIMEOUT_MS).then(function (res) {
          if (res && res.ok) return true;
          if (!_activeAnnouncement || _activeAnnouncement.roomId !== record.roomId) return false;
          return tryBecomeBroker().then(function (promoted) {
            if (promoted) return true;
            if (!_activeAnnouncement || _activeAnnouncement.roomId !== record.roomId) return false;
            return sendBrokerRpc({ type: 'dir_register', room: _activeAnnouncement }, null, PEER_TIMEOUT_MS).then(function (retryRes) {
              return !!(retryRes && retryRes.ok);
            });
          });
        });
      });
    }

    function startHeartbeat() {
      if (_heartbeatTimer) {
        clearInterval(_heartbeatTimer);
        _heartbeatTimer = null;
      }
      _heartbeatTimer = setInterval(function () {
        if (!_activeAnnouncement) return;
        _activeAnnouncement.updatedAt = Date.now();
        upsertLocalRoom(_activeAnnouncement);
        postChannel({ type: 'dir_register', room: _activeAnnouncement });
        if (_brokerOpen && _brokerPeer && !_brokerPeer.destroyed) {
          pruneBrokerRooms();
          _brokerRooms[_activeAnnouncement.roomId] = safeClone(_activeAnnouncement);
        } else {
          registerOrPromote(_activeAnnouncement);
        }
      }, HEARTBEAT_MS);
    }

    function announceRoom(entry) {
      ensureChannel();
      attachUnloadGuard();
      var rec = sanitizeRoom(entry);
      if (!rec) return Promise.resolve(null);
      rec.createdAt = rec.createdAt || Date.now();
      rec.updatedAt = Date.now();
      _activeAnnouncement = rec;
      upsertLocalRoom(rec);
      postChannel({ type: 'dir_register', room: rec });
      startHeartbeat();
      return registerOrPromote(rec).then(function () {
        return safeClone(_activeAnnouncement);
      });
    }

    function updateAnnouncement(patch) {
      if (!_activeAnnouncement) return Promise.resolve(null);
      if (patch && patch.roomId && patch.roomId !== _activeAnnouncement.roomId) {
        return Promise.resolve(null);
      }
      var merged = safeClone(_activeAnnouncement);
      if (patch && typeof patch === 'object') {
        var keys = Object.keys(patch);
        for (var i = 0; i < keys.length; i++) {
          if (patch[keys[i]] !== undefined) {
            merged[keys[i]] = patch[keys[i]];
          }
        }
      }
      merged.updatedAt = Date.now();
      var rec = sanitizeRoom(merged, _activeAnnouncement);
      if (!rec) return Promise.resolve(null);
      _activeAnnouncement = rec;
      upsertLocalRoom(rec);
      postChannel({ type: 'dir_register', room: rec });
      return cloudDirRequest('POST', { action: 'update', roomId: rec.roomId, room: rec, patch: patch || {} }, 3000).then(function (cloudRes) {
        if (cloudRes && cloudRes.ok && cloudRes.data && cloudRes.data.ok !== false) {
          return safeClone(_activeAnnouncement);
        }
        if (_brokerOpen && _brokerPeer && !_brokerPeer.destroyed) {
          _brokerRooms[rec.roomId] = safeClone(rec);
          return safeClone(rec);
        }
        return registerOrPromote(rec).then(function () {
          return safeClone(_activeAnnouncement);
        });
      });
    }

    function stopAnnouncing(roomId) {
      var targetId = String(roomId || (_activeAnnouncement && _activeAnnouncement.roomId) || '').trim();
      if (_heartbeatTimer) {
        clearInterval(_heartbeatTimer);
        _heartbeatTimer = null;
      }
      if (_activeAnnouncement && (!roomId || _activeAnnouncement.roomId === targetId)) {
        _activeAnnouncement = null;
      }
      if (targetId) {
        removeLocalRoom(targetId);
        postChannel({ type: 'dir_unregister', roomId: targetId });
        cloudDirRequest('POST', { action: 'remove', roomId: targetId }, 2000);
      }
      if (_brokerOpen) {
        if (targetId) delete _brokerRooms[targetId];
        destroyBroker();
      } else if (targetId && _queryPeer && _queryOpen && !_queryPeer.destroyed) {
        sendBrokerRpc({ type: 'dir_unregister', roomId: targetId }, null, 1000);
      }
    }

    function fetchRecentRooms(timeoutMs) {
      ensureChannel();
      var localRooms = readLocalRooms();
      var legacy = getServerChoice() === 'legacy';
      var cloudTimeout = Math.min((typeof timeoutMs === 'number' && timeoutMs > 0) ? timeoutMs : 3000, 3000);
      return cloudDirRequest('GET', null, cloudTimeout).then(function (cloudRes) {
        if (cloudRes && cloudRes.ok && cloudRes.data && Array.isArray(cloudRes.data.rooms)) {
          return pruneRoomList(cloudRes.data.rooms.concat(localRooms));
        }
        if (!legacy) return localRooms;
        return sendBrokerRpc({ type: 'dir_list' }, 'dir_rooms', timeoutMs || PEER_TIMEOUT_MS).then(function (res) {
          var remoteRooms = (res && res.ok && Array.isArray(res.rooms)) ? res.rooms : [];
          return pruneRoomList(remoteRooms.concat(localRooms));
        }, function () {
          return localRooms;
        });
      }, function () {
        return localRooms;
      });
    }

    function closeQueryClient() {
      failPendingQueries('closed');
      _queryOpening = null;
      _queryOpen = false;
      if (_queryPeer) {
        try { _queryPeer.destroy(); } catch (e) {}
        _queryPeer = null;
      }
    }

    function setPeerOptions(opts) {
      _peerOptions = (opts && typeof opts === 'object') ? safeClone(opts) : { debug: 0 };
      if (typeof _peerOptions.debug !== 'number') _peerOptions.debug = 0;
    }

    return {
      DIR_PEER_ID: DIR_PEER_ID,
      ROOM_TTL_MS: ROOM_TTL_MS,
      HEARTBEAT_MS: HEARTBEAT_MS,
      announceRoom: announceRoom,
      updateAnnouncement: updateAnnouncement,
      stopAnnouncing: stopAnnouncing,
      fetchRecentRooms: fetchRecentRooms,
      closeQueryClient: closeQueryClient,
      setPeerOptions: setPeerOptions
    };
  })();

  /**
   * 5スロット永続オンラインセーブ管理 (momo.online.saves.v2)
   */
  function buildPlayersMeta(players) {
    if (!Array.isArray(players)) return [];
    var colors = (Momo.Config && Array.isArray(Momo.Config.PLAYER_COLORS)) ? Momo.Config.PLAYER_COLORS : [
      { hex: '#1d7ff2' }, { hex: '#ef3b3b' }, { hex: '#f2b705' }, { hex: '#1eb955' },
      { hex: '#9333ea' }, { hex: '#f97316' }, { hex: '#06b6d4' }, { hex: '#ec4899' }
    ];
    var out = [];
    for (var i = 0; i < players.length; i++) {
      var p = players[i] || {};
      var col = colors[i % colors.length] || { hex: '#1d7ff2' };
      out.push({
        idx: i,
        name: String(p.name || ((i + 1) + 'P社長')),
        money: typeof p.money === 'number' ? p.money : 0,
        colorHex: col.hex,
        prevIsHuman: !!(p.isHuman && !p.isCPU),
        cpuType: p.cpuType || 'akaoni',
        charId: p.charId || 'momotaro'
      });
    }
    return out;
  }

  function formatSaveSlotEntry(slotIdx, rawSlot) {
    var idx = Math.max(0, Math.min(ONLINE_SAVE_SLOT_COUNT - 1, parseInt(slotIdx, 10) || 0));
    var baseId = 'online_slot_' + idx;
    var defaultName = 'スロット ' + (idx + 1);
    if (!rawSlot || typeof rawSlot !== 'object' || !rawSlot.data || !rawSlot.data.state || !Array.isArray(rawSlot.data.state.players)) {
      var emptyName = (rawSlot && typeof rawSlot.name === 'string' && rawSlot.name.trim()) ? rawSlot.name.trim() : defaultName;
      return {
        slotIdx: idx,
        id: (rawSlot && rawSlot.id) || baseId,
        name: emptyName,
        empty: true,
        savedAt: 0,
        summary: '空スロット',
        mode: 'battle3',
        years: 3,
        currentYear: 1,
        currentMonth: 4,
        playerCount: 0,
        passphrase: '',
        playersMeta: [],
        data: null
      };
    }
    var data = safeClone(rawSlot.data);
    var st = data.state;
    var mode = st.mode === 'classic' ? 'classic' : 'battle3';
    var years = parseInt(st.totalYears, 10) || (mode === 'battle3' ? 3 : 10);
    var currentYear = parseInt(st.currentYear, 10) || 1;
    var currentMonth = parseInt(st.currentMonth, 10) || 4;
    var playerCount = st.players.length;
    var passphrase = String(data.passphrase || '').trim();
    var savedAt = (typeof rawSlot.savedAt === 'number' && rawSlot.savedAt > 0)
      ? rawSlot.savedAt
      : ((typeof data.savedAt === 'number' && data.savedAt > 0) ? data.savedAt : Date.now());
    var customName = (typeof rawSlot.name === 'string' && rawSlot.name.trim())
      ? rawSlot.name.trim()
      : (passphrase ? ('合言葉「' + passphrase + '」') : ('オンラインセーブ ' + (idx + 1)));
    var summary = currentYear + '年目' + currentMonth + '月・' + playerCount + '人';
    return {
      slotIdx: idx,
      id: rawSlot.id || baseId,
      name: customName,
      empty: false,
      savedAt: savedAt,
      summary: summary,
      mode: mode,
      years: years,
      currentYear: currentYear,
      currentMonth: currentMonth,
      playerCount: playerCount,
      passphrase: passphrase,
      playersMeta: buildPlayersMeta(st.players),
      data: data
    };
  }

  function readRawOnlineSlots() {
    var arr = new Array(ONLINE_SAVE_SLOT_COUNT);
    for (var i = 0; i < ONLINE_SAVE_SLOT_COUNT; i++) arr[i] = null;
    try {
      if (typeof global.localStorage === 'undefined' || !global.localStorage) return arr;
      var raw = global.localStorage.getItem(ONLINE_SAVES_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          for (var j = 0; j < ONLINE_SAVE_SLOT_COUNT; j++) {
            arr[j] = parsed[j] || null;
          }
          return arr;
        }
      }
      // Auto-migrate legacy momo.online.save.v1 into slot 0
      var legacyRaw = global.localStorage.getItem(LEGACY_ONLINE_SAVE_KEY);
      if (legacyRaw) {
        var legacyParsed = JSON.parse(legacyRaw);
        if (legacyParsed && legacyParsed.passphrase && legacyParsed.state && Array.isArray(legacyParsed.state.players)) {
          arr[0] = {
            id: 'online_slot_0',
            name: legacyParsed.slotName || ('合言葉「' + legacyParsed.passphrase + '」'),
            savedAt: legacyParsed.savedAt || Date.now(),
            data: legacyParsed
          };
          writeRawOnlineSlots(arr);
        }
      }
    } catch (e) {}
    return arr;
  }

  function writeRawOnlineSlots(arr) {
    try {
      if (typeof global.localStorage === 'undefined' || !global.localStorage) return;
      var out = new Array(ONLINE_SAVE_SLOT_COUNT);
      for (var i = 0; i < ONLINE_SAVE_SLOT_COUNT; i++) {
        out[i] = (Array.isArray(arr) && arr[i]) ? arr[i] : null;
      }
      global.localStorage.setItem(ONLINE_SAVES_KEY, JSON.stringify(out));
    } catch (e) {}
  }

  function listOnlineSaves() {
    var raw = readRawOnlineSlots();
    var out = [];
    for (var i = 0; i < ONLINE_SAVE_SLOT_COUNT; i++) {
      out.push(formatSaveSlotEntry(i, raw[i]));
    }
    return out;
  }

  function getOnlineSaveSlot(slotIdx) {
    var idx = parseInt(slotIdx, 10);
    if (isNaN(idx) || idx < 0 || idx >= ONLINE_SAVE_SLOT_COUNT) return null;
    var raw = readRawOnlineSlots();
    return formatSaveSlotEntry(idx, raw[idx]);
  }

  function saveOnlineSlot(slotIdx, saveObj, customNameOpt) {
    var idx = parseInt(slotIdx, 10);
    if (isNaN(idx) || idx < 0 || idx >= ONLINE_SAVE_SLOT_COUNT) idx = 0;
    if (!saveObj || !saveObj.state || !Array.isArray(saveObj.state.players)) return null;
    var raw = readRawOnlineSlots();
    var prev = raw[idx];
    var cleanData = safeClone(saveObj);
    var savedAt = (typeof cleanData.savedAt === 'number' && cleanData.savedAt > 0) ? cleanData.savedAt : Date.now();
    cleanData.savedAt = savedAt;
    var prevCustomName = (prev && typeof prev.name === 'string' && prev.name.trim() && !/^スロット\s*\d+$/.test(prev.name.trim()))
      ? prev.name.trim()
      : '';
    var chosenName = (typeof customNameOpt === 'string' && customNameOpt.trim())
      ? customNameOpt.trim()
      : (prevCustomName || (cleanData.slotName && String(cleanData.slotName).trim()) || (cleanData.passphrase ? ('合言葉「' + cleanData.passphrase + '」') : ('オンラインセーブ ' + (idx + 1))));
    raw[idx] = {
      id: (prev && prev.id) || ('online_slot_' + idx),
      name: chosenName,
      savedAt: savedAt,
      data: cleanData
    };
    writeRawOnlineSlots(raw);
    return formatSaveSlotEntry(idx, raw[idx]);
  }

  function renameOnlineSlot(slotIdx, newName) {
    var idx = parseInt(slotIdx, 10);
    if (isNaN(idx) || idx < 0 || idx >= ONLINE_SAVE_SLOT_COUNT) return null;
    var raw = readRawOnlineSlots();
    var cleanName = String(newName || '').trim().slice(0, 24);
    var cur = raw[idx];
    if (!cur || typeof cur !== 'object') {
      raw[idx] = {
        id: 'online_slot_' + idx,
        name: cleanName || ('スロット ' + (idx + 1)),
        savedAt: 0,
        data: null
      };
    } else {
      cur.name = cleanName || (cur.data && cur.data.passphrase ? ('合言葉「' + cur.data.passphrase + '」') : ('スロット ' + (idx + 1)));
    }
    writeRawOnlineSlots(raw);
    return formatSaveSlotEntry(idx, raw[idx]);
  }

  function clearOnlineSaveSlot(slotIdx) {
    var idx = parseInt(slotIdx, 10);
    if (isNaN(idx) || idx < 0 || idx >= ONLINE_SAVE_SLOT_COUNT) return false;
    var raw = readRawOnlineSlots();
    raw[idx] = null;
    writeRawOnlineSlots(raw);
    return true;
  }

  Momo.Network = {
    _resolveCloudEndpoints: _resolveCloudEndpoints,
    getServerChoice: getServerChoice,
    setServerChoice: setServerChoice,
    BaseNetworkAdapter: BaseNetworkAdapter,
    LocalAdapter: LocalAdapter,
    PeerJSAdapter: PeerJSAdapter,
    CustomServerAdapter: CustomServerAdapter,
    HybridAutoAdapter: HybridAutoAdapter,
    RoomDirectory: RoomDirectory,
    computeRoomId: computeRoomId,
    saveRejoinInfo: saveRejoinInfo,
    getSavedRejoinInfo: getSavedRejoinInfo,
    markRejoinInterrupted: markRejoinInterrupted,
    clearSavedRejoinInfo: clearSavedRejoinInfo,
    ONLINE_SAVE_SLOT_COUNT: ONLINE_SAVE_SLOT_COUNT,
    listOnlineSaves: listOnlineSaves,
    getOnlineSaveSlot: getOnlineSaveSlot,
    saveOnlineSlot: saveOnlineSlot,
    renameOnlineSlot: renameOnlineSlot,
    clearOnlineSaveSlot: clearOnlineSaveSlot,
    createAdapter: function (mode, options) {
      var m = String(mode || 'local').toLowerCase();
      if (m === 'auto') {
        if (isCloudBypassedForQa() && !(options && options.forceCloud)) {
          return new PeerJSAdapter(options);
        }
        var selected = Object.assign({ serverChoice: getServerChoice() }, options);
        return new HybridAutoAdapter(selected);
      }
      if (m === 'cloud' || m === 'custom' || m === 'server') {
        return new CustomServerAdapter(options);
      }
      if (m === 'peerjs' || m === 'p2p') {
        return new PeerJSAdapter(options);
      }
      return new LocalAdapter(options);
    }
  };
})(window);
