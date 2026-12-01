(function (global) {
  'use strict';

  var Momo = (global.Momo = global.Momo || {});

  var CURRENT_VERSION = '2026.11.30.5';
  // GitHub Pages 上の最新配布先URL
  var REMOTE_BASE_URL = 'https://yamamoto0eizou.github.io/MomotetsuReiwa3D/';
  var LOCAL_MANIFEST_URL = './js/version-manifest.js';
  var REQUEST_TIMEOUT_MS = 5000;
  var FILE_DOWNLOAD_TIMEOUT_MS = 30000;
  var AUTO_CHECK_DELAY_MS = 1200;
  var AUTO_CHECK_INTERVAL_MS = 180000;
  var FOCUS_CHECK_COOLDOWN_MS = 30000;

  var MIGRATE_HASH_PREFIX = '#momo_migrate=';
  var SAVE_KEY = (Momo.Config && Momo.Config.SAVE_KEY) || 'momotetsu_reiwa_save_v1';
  var SETTINGS_KEY = (Momo.Config && Momo.Config.SETTINGS_KEY) || 'momotetsu_reiwa_settings_v1';
  var MAX_MIGRATE_HASH_CHARS = 1500000;

  var SESSION_AUTO_UPDATED_KEY = 'momo.autoUpdatedTo';
  var SESSION_SKIP_VERSION_KEY = 'momo.skipUpdateVersion';

  var IDB_NAME = 'momo_updater_fs_v1';
  var IDB_STORE = 'handles';
  var IDB_DIR_KEY = 'game_dir';

  var _intervalTimer = null;
  var _pendingCheckPromise = null;
  var _deferredManifest = null;
  var _deferredOpts = null;
  var _lastToastedVersion = null;
  var _latestManifest = null;
  var _latestManifestOpts = null;
  var _titleHooked = false;
  var _bannerVersion = null;
  var _applyingVersion = null;
  var _syncPromise = null;
  var _lastCheckedAt = 0;
  var _remoteBaseOverride = null;

  function safeStorageGet(key) {
    try {
      return global.localStorage ? global.localStorage.getItem(key) : null;
    } catch (e) {
      return null;
    }
  }

  function safeStorageSet(key, val) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(key, String(val));
        return true;
      }
    } catch (e) {
      // Ignore storage failures in restricted contexts
    }
    return false;
  }

  function encodeBase64UrlUtf8(str) {
    var bytes = typeof TextEncoder === 'function'
      ? new TextEncoder().encode(String(str))
      : null;
    var bin = '';
    if (bytes) {
      for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    } else {
      bin = unescape(encodeURIComponent(String(str)));
    }
    return global.btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function decodeBase64UrlUtf8(b64u) {
    var s = String(b64u || '').replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = global.atob(s);
    if (typeof TextDecoder === 'function') {
      var arr = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      return new TextDecoder('utf-8').decode(arr);
    }
    return decodeURIComponent(escape(bin));
  }

  function packMigrationHash() {
    try {
      var saveRaw = safeStorageGet(SAVE_KEY);
      var settingsRaw = safeStorageGet(SETTINGS_KEY);
      if (!saveRaw && !settingsRaw) return '';
      var payloadObj = {
        save: saveRaw ? JSON.parse(saveRaw) : null,
        settings: settingsRaw ? JSON.parse(settingsRaw) : null,
        fromVersion: CURRENT_VERSION,
        migratedAt: Date.now()
      };
      var encoded = encodeBase64UrlUtf8(JSON.stringify(payloadObj));
      var hashStr = MIGRATE_HASH_PREFIX + encoded;
      if (hashStr.length > MAX_MIGRATE_HASH_CHARS) return '';
      return hashStr;
    } catch (e) {
      return '';
    }
  }

  function importMigratedDataFromHash() {
    var loc = global.location;
    if (!loc || !loc.hash || loc.hash.indexOf(MIGRATE_HASH_PREFIX) !== 0) {
      return { imported: false };
    }
    var rawPayload = loc.hash.slice(MIGRATE_HASH_PREFIX.length);
    var ampIdx = rawPayload.indexOf('&');
    if (ampIdx >= 0) rawPayload = rawPayload.slice(0, ampIdx);
    var result = { imported: false, importedSave: false, importedSettings: false };
    try {
      var jsonStr = decodeBase64UrlUtf8(rawPayload);
      var data = JSON.parse(jsonStr);
      if (data && typeof data === 'object') {
        if (data.save && typeof data.save === 'object') {
          var existingSaveRaw = safeStorageGet(SAVE_KEY);
          var existingSave = null;
          if (existingSaveRaw) {
            try { existingSave = JSON.parse(existingSaveRaw); } catch (e0) { existingSave = null; }
          }
          var inSavedAt = Number(data.save.savedAt || 0);
          var curSavedAt = Number((existingSave && existingSave.savedAt) || 0);
          if (!existingSave || (isFinite(inSavedAt) && inSavedAt > curSavedAt)) {
            if (safeStorageSet(SAVE_KEY, JSON.stringify(data.save))) {
              result.importedSave = true;
              result.imported = true;
            }
          }
        }
        if (data.settings && typeof data.settings === 'object') {
          var existingSettingsRaw = safeStorageGet(SETTINGS_KEY);
          if (!existingSettingsRaw) {
            if (safeStorageSet(SETTINGS_KEY, JSON.stringify(data.settings))) {
              result.importedSettings = true;
              result.imported = true;
            }
          }
        }
      }
    } catch (e) {
      // Ignore malformed migration hash
    } finally {
      try {
        if (global.history && typeof global.history.replaceState === 'function') {
          global.history.replaceState(null, '', loc.pathname + loc.search);
        }
      } catch (e2) {}
    }
    return result;
  }

  function normalizeRemoteBaseUrl(raw) {
    var trimmed = String(raw == null ? '' : raw).trim();
    if (!trimmed) return '';
    return trimmed.replace(/\/+$/, '') + '/';
  }

  function getRemoteBaseUrl() {
    var v = _remoteBaseOverride !== null ? _remoteBaseOverride : REMOTE_BASE_URL;
    return normalizeRemoteBaseUrl(v);
  }

  function setRemoteBaseUrl(url) {
    _remoteBaseOverride = url == null ? null : String(url);
    return getRemoteBaseUrl();
  }

  function isRemoteOriginSelf() {
    var remoteBase = getRemoteBaseUrl();
    if (!remoteBase || !global.location) return false;
    try {
      var remoteUrl = new URL(remoteBase, global.location.href);
      return global.location.protocol !== 'file:' && remoteUrl.origin === global.location.origin;
    } catch (e) {
      return false;
    }
  }

  function safeSessionGet(key) {
    try {
      return global.sessionStorage ? global.sessionStorage.getItem(key) : null;
    } catch (e) {
      return null;
    }
  }

  function safeSessionSet(key, val) {
    try {
      if (global.sessionStorage) {
        global.sessionStorage.setItem(key, String(val));
      }
    } catch (e) {
      // Ignore storage failures in restricted contexts
    }
  }

  function parseVersionTuple(v) {
    var cleaned = String(v == null ? '' : v).trim().replace(/^v/i, '');
    if (!cleaned) return [0];
    var parts = cleaned.split('.');
    var out = [];
    for (var i = 0; i < parts.length; i++) {
      var n = parseInt(parts[i], 10);
      out.push(isFinite(n) ? n : 0);
    }
    return out;
  }

  function compareVersions(a, b) {
    var pa = parseVersionTuple(a);
    var pb = parseVersionTuple(b);
    var len = Math.max(pa.length, pb.length);
    for (var i = 0; i < len; i++) {
      var na = i < pa.length ? pa[i] : 0;
      var nb = i < pb.length ? pb[i] : 0;
      if (na > nb) return 1;
      if (na < nb) return -1;
    }
    return 0;
  }

  function getUpdateTargetUrl(manifest) {
    var remoteBase = getRemoteBaseUrl();
    var targetVer = String((manifest && manifest.version) || CURRENT_VERSION);
    var url = remoteBase
      ? new URL(remoteBase + 'play.html', global.location.href)
      : new URL(global.location.href);
    url.searchParams.set('v', targetVer);
    url.searchParams.set('t', Date.now());
    if (remoteBase && (url.origin !== global.location.origin || global.location.protocol === 'file:')) {
      var migrateHash = packMigrationHash();
      if (migrateHash) url.hash = migrateHash;
    }
    return url.href;
  }

  // ---------------------------------------------------------------------------
  // IndexedDB DirectoryHandle Persistence + Browser Direct Local Overwrite
  // ---------------------------------------------------------------------------
  function openHandleDb() {
    return new Promise(function (resolve) {
      if (!global.indexedDB || (global.location && global.location.protocol === 'file:')) {
        resolve(null);
        return;
      }
      var settled = false;
      var timer = setTimeout(function () {
        if (!settled) { settled = true; resolve(null); }
      }, 400);
      function done(val) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(val);
      }
      try {
        var req = global.indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = function () {
          var db = req.result;
          if (!db.objectStoreNames.contains(IDB_STORE)) {
            db.createObjectStore(IDB_STORE);
          }
        };
        req.onsuccess = function () { done(req.result); };
        req.onerror = function () { done(null); };
        req.onblocked = function () { done(null); };
      } catch (e) {
        done(null);
      }
    });
  }

  function loadSavedDirHandle() {
    return openHandleDb().then(function (db) {
      if (!db) return null;
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(IDB_STORE, 'readonly');
          var req = tx.objectStore(IDB_STORE).get(IDB_DIR_KEY);
          req.onsuccess = function () { resolve(req.result || null); };
          req.onerror = function () { resolve(null); };
        } catch (e) {
          resolve(null);
        }
      });
    });
  }

  function saveDirHandle(handle) {
    return openHandleDb().then(function (db) {
      if (!db) return false;
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(IDB_STORE, 'readwrite');
          var req = tx.objectStore(IDB_STORE).put(handle, IDB_DIR_KEY);
          req.onsuccess = function () { resolve(true); };
          req.onerror = function () { resolve(false); };
        } catch (e) {
          resolve(false);
        }
      });
    });
  }

  function hasGrantedPermission(handle) {
    if (!handle || typeof handle.queryPermission !== 'function') return Promise.resolve(false);
    return handle.queryPermission({ mode: 'readwrite' }).then(function (state) {
      return state === 'granted';
    }).catch(function () {
      return false;
    });
  }

  function ensureReadWritePermission(handle, interactive) {
    if (!handle) return Promise.resolve(false);
    return hasGrantedPermission(handle).then(function (granted) {
      if (granted) return true;
      if (!interactive || typeof handle.requestPermission !== 'function') return false;
      return handle.requestPermission({ mode: 'readwrite' }).then(function (state) {
        return state === 'granted';
      }).catch(function () {
        return false;
      });
    });
  }

  function resolveGameRootHandle(pickedHandle) {
    if (!pickedHandle) return Promise.resolve(null);
    return pickedHandle.getFileHandle('play.html').then(function () {
      return pickedHandle;
    }).catch(function () {
      return pickedHandle.getDirectoryHandle('MomotetsuReiwa3D').then(function (subDir) {
        return subDir.getFileHandle('play.html').then(function () {
          return subDir;
        }).catch(function () {
          return pickedHandle;
        });
      }).catch(function () {
        return pickedHandle;
      });
    });
  }

  function downloadArrayBufferXhr(url) {
    return new Promise(function (resolve, reject) {
      var xhr = new global.XMLHttpRequest();
      xhr.open('GET', url, true);
      xhr.responseType = 'arraybuffer';
      xhr.timeout = FILE_DOWNLOAD_TIMEOUT_MS;
      xhr.onload = function () {
        if (xhr.status >= 200 && xhr.status < 300 && xhr.response) {
          resolve(xhr.response);
        } else {
          reject(new Error('HTTP ' + xhr.status + ' for ' + url));
        }
      };
      xhr.onerror = function () { reject(new Error('Network error for ' + url)); };
      xhr.ontimeout = function () { reject(new Error('Timeout for ' + url)); };
      xhr.send();
    });
  }

  function writeFileToDirHandle(rootHandle, relPath, arrayBuffer) {
    var clean = String(relPath || '').replace(/^\/+/, '');
    var parts = clean.split('/').filter(Boolean);
    if (parts.length === 0) return Promise.reject(new Error('Empty path'));
    var fileName = parts.pop();

    var dirPromise = Promise.resolve(rootHandle);
    for (var i = 0; i < parts.length; i++) {
      (function (seg) {
        dirPromise = dirPromise.then(function (curDir) {
          return curDir.getDirectoryHandle(seg, { create: true });
        });
      })(parts[i]);
    }

    return dirPromise.then(function (targetDir) {
      return targetDir.getFileHandle(fileName, { create: true });
    }).then(function (fileHandle) {
      return fileHandle.createWritable();
    }).then(function (writable) {
      return writable.write(arrayBuffer).then(function () {
        return writable.close();
      });
    });
  }

  function setProgressMessage(text, isError) {
    var doc = global.document;
    var el = doc && doc.getElementById('update-progress-text');
    if (el) {
      el.textContent = text || '';
      el.hidden = !text;
      el.style.color = isError ? '#b91c1c' : '#1e3a8a';
      el.style.background = isError ? 'rgba(220, 38, 38, 0.12)' : 'rgba(37, 99, 235, 0.10)';
    }
  }

  function setDialogButtonsBusy(busy) {
    var doc = global.document;
    if (!doc) return;
    var btnLocal = doc.getElementById('btn-update-local');
    var btnNow = doc.getElementById('btn-update-now');
    if (btnLocal) btnLocal.disabled = !!busy;
    if (btnNow) btnNow.disabled = !!busy;
  }

  function syncLocalFolder(manifest, opts) {
    if (_syncPromise) return _syncPromise;
    var options = opts || {};
    var interactive = options.interactive !== false;
    var remoteBase = getRemoteBaseUrl();
    if (!remoteBase) {
      return Promise.resolve({ ok: false, reason: 'no_remote_base' });
    }

    var target = manifest || _latestManifest;
    var filesPromise = (target && Array.isArray(target.files) && target.files.length > 0)
      ? Promise.resolve(target)
      : loadManifestFromUrl(remoteBase + 'js/version-manifest.js', 'remote').then(function (res) {
        return res && res.manifest ? res.manifest : target;
      });

    _syncPromise = filesPromise.then(function (resolvedManifest) {
      if (!resolvedManifest || !Array.isArray(resolvedManifest.files) || resolvedManifest.files.length === 0) {
        setProgressMessage('最新ファイル一覧を取得できなかったため、下の「オンライン最新版で開く」をご利用ください。', true);
        return { ok: false, reason: 'no_files_list' };
      }

      var targetVer = String(resolvedManifest.version || CURRENT_VERSION);
      var pickPromise = loadSavedDirHandle().then(function (savedHandle) {
        return ensureReadWritePermission(savedHandle, interactive).then(function (ok) {
          if (ok && savedHandle) return savedHandle;
          if (!interactive) return null;
          if (typeof global.showDirectoryPicker !== 'function') {
            throw Object.assign(new Error('File System Access API unsupported'), { name: 'UnsupportedError' });
          }
          return global.showDirectoryPicker({ id: 'momo_reiwa_dir', mode: 'readwrite' });
        });
      });

      return pickPromise.then(function (rawHandle) {
        if (!rawHandle) return { ok: false, reason: 'no_handle' };
        return resolveGameRootHandle(rawHandle).then(function (rootHandle) {
          return saveDirHandle(rootHandle).then(function () {
            var fileList = resolvedManifest.files.slice();
            var total = fileList.length;
            var done = 0;
            setDialogButtonsBusy(true);
            setProgressMessage('ローカルフォルダを更新中 (0 / ' + total + ')...', false);

            var seq = Promise.resolve();
            for (var fi = 0; fi < fileList.length; fi++) {
              (function (relPath) {
                seq = seq.then(function () {
                  var fileUrl = remoteBase + relPath + '?v=' + encodeURIComponent(targetVer) + '&t=' + Date.now();
                  return downloadArrayBufferXhr(fileUrl).then(function (buf) {
                    return writeFileToDirHandle(rootHandle, relPath, buf);
                  }).then(function () {
                    done++;
                    setProgressMessage('ローカルフォルダを更新中 (' + done + ' / ' + total + ')：' + relPath, false);
                  });
                });
              })(fileList[fi]);
            }

            return seq.then(function () {
              setProgressMessage('更新完了（v' + targetVer + '）！再読み込みします...', false);
              safeSessionSet(SESSION_AUTO_UPDATED_KEY, targetVer);
              if (Momo.UI && typeof Momo.UI.showToast === 'function') {
                Momo.UI.showToast('ローカルフォルダを v' + targetVer + ' へ更新しました');
              }
              setTimeout(function () {
                if (global.location.protocol === 'file:') {
                  global.location.reload();
                } else {
                  var reloadUrl = new URL(global.location.href);
                  reloadUrl.searchParams.set('v', targetVer);
                  reloadUrl.searchParams.set('t', Date.now());
                  global.location.replace(reloadUrl.href);
                }
              }, 350);
              return { ok: true, version: targetVer, count: total };
            });
          });
        });
      }).catch(function (err) {
        setDialogButtonsBusy(false);
        var errName = err && err.name ? err.name : '';
        if (errName === 'AbortError') {
          setProgressMessage('フォルダ選択がキャンセルされました。', false);
          return { ok: false, reason: 'cancelled' };
        }
        if (errName === 'SecurityError' || errName === 'UnsupportedError') {
          var guide = global.location && global.location.protocol === 'file:'
            ? 'ブラウザのセキュリティ制限により、file:// 画面からはフォルダ直接上書きが許可されていません。下の「オンライン最新版で開く（セーブ引継ぎ）」をご利用ください（公開URLからはフォルダ上書きも可能です）。'
            : 'このブラウザではフォルダ直接上書きに対応していません。下の「オンライン最新版で開く（セーブ引継ぎ）」をご利用ください。';
          setProgressMessage(guide, true);
          return { ok: false, reason: errName };
        }
        setProgressMessage('ローカル更新中にエラーが発生しました: ' + (err && err.message ? err.message : String(err)), true);
        return { ok: false, reason: 'error', error: err };
      });
    }).finally(function () {
      _syncPromise = null;
    });

    return _syncPromise;
  }

  function closeUpdateDialog() {
    _bannerVersion = null;
    var dialog = global.document && global.document.getElementById('update-banner');
    if (dialog && dialog.open) dialog.close();
  }

  function canApplyUpdate() {
    return !!Momo.UI && Momo.UI.activeScreen === 'title';
  }

  function deferUpdate(manifest, options) {
    closeUpdateDialog();
    _deferredManifest = manifest;
    _deferredOpts = options;
  }

  function isUpdateManifest(manifest) {
    return !!manifest && /^\d+(\.\d+){1,3}$/.test(String(manifest.version || ''));
  }

  function applyUpdate(manifest, opts) {
    var target = manifest || _latestManifest;
    if (!isUpdateManifest(target) || compareVersions(target.version, CURRENT_VERSION) <= 0) return null;

    var options = opts || _latestManifestOpts || {};
    if (!canApplyUpdate()) {
      deferUpdate(target, options);
      return null;
    }

    var targetVersion = String(target.version);
    if (_applyingVersion === targetVersion) return null;
    var nextUrl = getUpdateTargetUrl(target);
    closeUpdateDialog();
    _applyingVersion = targetVersion;
    safeSessionSet(SESSION_AUTO_UPDATED_KEY, targetVersion);
    global.location.replace(nextUrl);
    return nextUrl;
  }

  function showUpdateDialog(manifest, opts) {
    var doc = global.document;
    var dialog = doc && doc.getElementById('update-banner');
    if (!dialog || typeof dialog.showModal !== 'function') return false;

    var version = String(manifest.version);
    if (dialog.open && _bannerVersion === version) return true;
    _bannerVersion = version;
    doc.getElementById('update-release-version').textContent = '現在 v' + CURRENT_VERSION + ' → 最新 v' + version;
    var notes = doc.getElementById('update-release-notes');
    notes.textContent = String(manifest.notes || '');
    notes.hidden = !notes.textContent;
    setProgressMessage('', false);
    setDialogButtonsBusy(false);

    var btnLocal = doc.getElementById('btn-update-local');
    if (btnLocal) {
      btnLocal.hidden = isRemoteOriginSelf();
      btnLocal.onclick = function () {
        syncLocalFolder(manifest, { interactive: true });
      };
    }

    doc.getElementById('btn-update-now').onclick = function () {
      applyUpdate(manifest, opts);
    };

    function postponeUpdate() {
      safeSessionSet(SESSION_SKIP_VERSION_KEY, version);
      _deferredManifest = null;
      _deferredOpts = null;
      closeUpdateDialog();
    }

    doc.getElementById('btn-update-cancel').onclick = postponeUpdate;
    dialog.oncancel = function (event) {
      event.preventDefault();
      postponeUpdate();
    };

    if (!dialog.open) dialog.showModal();
    return true;
  }

  function handleManifest(manifest, opts) {
    var options = opts || {};
    if (!isUpdateManifest(manifest) || compareVersions(manifest.version, CURRENT_VERSION) <= 0) return false;

    var version = String(manifest.version);
    var params = new URLSearchParams(global.location.search);
    var attempted = safeSessionGet(SESSION_AUTO_UPDATED_KEY) === version ||
      (params.has('t') && params.get('v') === version);
    if (_applyingVersion === version || (!options.manual && attempted)) return false;
    if (!options.manual && safeSessionGet(SESSION_SKIP_VERSION_KEY) === version) return false;

    _latestManifest = manifest;
    _latestManifestOpts = options;
    if (!canApplyUpdate()) {
      deferUpdate(manifest, options);
      if (_lastToastedVersion !== version && Momo.UI && typeof Momo.UI.showToast === 'function') {
        _lastToastedVersion = version;
        Momo.UI.showToast('最新バージョン v' + version + ' が公開されています。タイトルに戻ると更新できます');
      }
      return false;
    }

    var shown = showUpdateDialog(manifest, options);

    // 保存済みのローカルフォルダ許可がある場合は、ブラウザ単体から自動でローカルフォルダを上書き更新する
    if (shown && !isRemoteOriginSelf() && !options.skipAutoLocalSync) {
      loadSavedDirHandle().then(function (savedHandle) {
        return hasGrantedPermission(savedHandle);
      }).then(function (granted) {
        if (granted) {
          syncLocalFolder(manifest, { interactive: false }).then(function (syncRes) {
            if (!syncRes || !syncRes.ok) {
              setProgressMessage('自動上書きを完了できませんでした。下のボタンから手動更新またはオンライン版をご利用ください。', true);
            }
          });
        }
      }).catch(function () {});
    }

    return shown;
  }

  function notifyTitleShown() {
    if (!_deferredManifest || !canApplyUpdate()) return false;
    var manifest = _deferredManifest;
    var options = _deferredOpts;
    _deferredManifest = null;
    _deferredOpts = null;
    return handleManifest(manifest, options);
  }

  function loadManifestFromUrl(manifestUrl, sourceLabel) {
    var doc = global.document;
    return new Promise(function (resolve) {
      var script = doc.createElement('script');
      var previousCallback = global.__momoOnVersionManifest;
      var previousManifest = global.__MOMO_LATEST_MANIFEST__;
      var received = null;
      var settled = false;
      var timeout = setTimeout(function () { finish(null); }, REQUEST_TIMEOUT_MS);

      function finish(manifest) {
        if (settled) return;
        settled = true;
        clearTimeout(timeout);
        global.__momoOnVersionManifest = previousCallback;
        if (script.parentNode) script.parentNode.removeChild(script);
        if (!isUpdateManifest(manifest)) {
          global.__MOMO_LATEST_MANIFEST__ = previousManifest;
          resolve(null);
          return;
        }
        resolve({ manifest: manifest, source: sourceLabel || 'local' });
      }

      global.__momoOnVersionManifest = function (manifest) {
        received = manifest;
      };
      script.async = true;
      script.src = manifestUrl + '?t=' + Date.now();
      script.onload = function () {
        var result = global.__MOMO_LATEST_MANIFEST__;
        finish(received || (result !== previousManifest ? result : null));
      };
      script.onerror = function () { finish(null); };
      (doc.head || doc.body || doc.documentElement).appendChild(script);
    });
  }

  function loadManifest() {
    var remoteBase = getRemoteBaseUrl();
    if (remoteBase) {
      return loadManifestFromUrl(remoteBase + 'js/version-manifest.js', 'remote').then(function (res) {
        if (res && res.manifest) return res;
        return loadManifestFromUrl(LOCAL_MANIFEST_URL, 'local');
      });
    }
    return loadManifestFromUrl(LOCAL_MANIFEST_URL, 'local');
  }

  function checkForUpdate(opts) {
    var options = opts || {};
    var params = new URLSearchParams(global.location.search);
    if (params.has('qa') && options.force !== true && options.manual !== true) {
      return Promise.resolve({ ok: true, skipped: true, hasUpdate: false, manifest: null });
    }
    if (!global.document) {
      return Promise.resolve({ ok: false, hasUpdate: false, manifest: null });
    }
    if (_pendingCheckPromise) return _pendingCheckPromise;

    _lastCheckedAt = Date.now();
    _pendingCheckPromise = loadManifest().then(function (loaded) {
      var manifest = loaded && loaded.manifest ? loaded.manifest : null;
      var source = loaded && loaded.source ? loaded.source : null;
      var hasUpdate = !!manifest && compareVersions(manifest.version, CURRENT_VERSION) > 0;
      if (hasUpdate) handleManifest(manifest, options);
      return { ok: !!manifest, source: source, hasUpdate: hasUpdate, manifest: manifest };
    }).finally(function () {
      _pendingCheckPromise = null;
    });
    return _pendingCheckPromise;
  }

  function hookTitleScreen() {
    if (_titleHooked) return;
    if (Momo.UI && typeof Momo.UI.showTitleScreen === 'function') {
      _titleHooked = true;
      var origShowTitle = Momo.UI.showTitleScreen;
      Momo.UI.showTitleScreen = function () {
        var r = origShowTitle.apply(this, arguments);
        notifyTitleShown();
        return r;
      };
    }
  }

  function bindDomEvents() {
    var doc = global.document;
    if (!doc) return;
    hookTitleScreen();

    var versionTextEl = doc.getElementById('title-version-text');
    if (versionTextEl) {
      versionTextEl.textContent = 'v' + CURRENT_VERSION;
    }

    var btnCheck = doc.getElementById('btn-check-update');
    if (btnCheck && !btnCheck._updaterBound) {
      btnCheck._updaterBound = true;
      btnCheck.addEventListener('click', function () {
        if (btnCheck.disabled) return;
        btnCheck.disabled = true;
        checkForUpdate({ manual: true, force: true }).then(function (res) {
          btnCheck.disabled = false;
          if (!res || res.hasUpdate || !Momo.UI || typeof Momo.UI.showToast !== 'function') return;
          if (res.ok && res.source === 'remote') {
            Momo.UI.showToast('最新バージョンです（v' + CURRENT_VERSION + '）');
          } else {
            Momo.UI.showToast('オンラインの更新情報を取得できませんでした（手元の v' + CURRENT_VERSION + ' で遊べます）');
          }
        });
      });
    }

    setTimeout(function () {
      hookTitleScreen();
      checkForUpdate();
    }, AUTO_CHECK_DELAY_MS);

    function checkWhenVisible() {
      if (doc.visibilityState === 'hidden' || Date.now() - _lastCheckedAt < FOCUS_CHECK_COOLDOWN_MS) return;
      checkForUpdate();
    }

    if (_intervalTimer === null) {
      doc.addEventListener('visibilitychange', checkWhenVisible);
      _intervalTimer = setInterval(checkWhenVisible, AUTO_CHECK_INTERVAL_MS);
    }
  }

  importMigratedDataFromHash();

  if (global.document) {
    if (global.document.readyState === 'loading') {
      global.document.addEventListener('DOMContentLoaded', bindDomEvents);
    } else {
      bindDomEvents();
    }
  }

  Momo.Updater = {
    CURRENT_VERSION: CURRENT_VERSION,
    compareVersions: compareVersions,
    getRemoteBaseUrl: getRemoteBaseUrl,
    setRemoteBaseUrl: setRemoteBaseUrl,
    packMigrationHash: packMigrationHash,
    importMigratedDataFromHash: importMigratedDataFromHash,
    getUpdateTargetUrl: getUpdateTargetUrl,
    syncLocalFolder: syncLocalFolder,
    checkForUpdate: checkForUpdate,
    handleManifest: handleManifest,
    applyUpdate: applyUpdate,
    notifyTitleShown: notifyTitleShown
  };
})(window);
