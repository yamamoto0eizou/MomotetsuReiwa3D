(function (global) {
  'use strict';

  var Momo = (global.Momo = global.Momo || {});

  var CURRENT_VERSION = '2026.12.12.1';
  var DEFAULT_UPDATE_BASE_URL = 'https://momo-railway.chatter-heart.workers.dev/';
  var UPDATE_SERVER_STORAGE_KEY = 'momo.updateServer';
  var REQUEST_TIMEOUT_MS = 5000;
  var FILE_DOWNLOAD_TIMEOUT_MS = 30000;
  var ZIP_DOWNLOAD_TIMEOUT_MS = 120000;
  var ZIP_FOLDER = 'MomotetsuReiwa3D/';
  var MAX_ZIP_BYTES = 64 * 1024 * 1024;
  var MAX_UNPACKED_BYTES = 128 * 1024 * 1024;
  var AUTO_CHECK_DELAY_MS = 1200;
  var AUTO_CHECK_INTERVAL_MS = 180000;
  var FOCUS_CHECK_COOLDOWN_MS = 30000;

  var SESSION_AUTO_UPDATED_KEY = 'momo.autoUpdatedTo';
  var SESSION_SKIP_VERSION_KEY = 'momo.skipUpdateVersion';

  var IDB_NAME = 'momo_updater_fs_v1';
  var IDB_STORE = 'handles';
  var IDB_DIR_KEY = 'game_dir';

  var SKIP_SCAN_DIRS = {
    '.git': true,
    node_modules: true,
    js: true,
    css: true,
    assets: true,
    vendor: true,
    '.vscode': true,
    '.idea': true
  };

  var _intervalTimer = null;
  var _pendingCheckPromise = null;
  var _deferredManifest = null;
  var _deferredOpts = null;
  var _lastToastedVersion = null;
  var _latestManifest = null;
  var _latestManifestOpts = null;
  var _titleHooked = false;
  var _bannerVersion = null;
  var _syncPromise = null;
  var _lastCheckedAt = 0;
  var _remoteBaseOverride = null;
  var _activeRemoteBase = null;

  function isHttpOriginProtocol() {
    var proto = (global.location && global.location.protocol) ? String(global.location.protocol) : '';
    return proto === 'http:' || proto === 'https:';
  }

  function normalizeRemoteBaseUrl(raw) {
    try {
      var url = new URL(String(raw || '').trim());
      var loopback = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
      if ((url.protocol !== 'https:' && !(loopback && url.protocol === 'http:')) ||
          url.username || url.password || url.search || url.hash) return '';
      return url.href.replace(/\/+$/, '') + '/';
    } catch (e) {
      return '';
    }
  }

  function getSameOriginBaseUrl() {
    if (!isHttpOriginProtocol()) return '';
    return normalizeRemoteBaseUrl(new URL('./', global.location.href).href);
  }

  function getConfiguredBaseUrl() {
    if (_remoteBaseOverride !== null) return _remoteBaseOverride;
    try {
      var configured = normalizeRemoteBaseUrl(global.localStorage.getItem(UPDATE_SERVER_STORAGE_KEY));
      if (configured) return configured;
    } catch (e) {}
    return normalizeRemoteBaseUrl(DEFAULT_UPDATE_BASE_URL);
  }

  function getRemoteBaseUrl() {
    return _activeRemoteBase || getConfiguredBaseUrl() || getSameOriginBaseUrl();
  }

  function setRemoteBaseUrl(url, remember) {
    _remoteBaseOverride = url == null ? null : normalizeRemoteBaseUrl(url);
    _activeRemoteBase = null;
    _latestManifest = null;
    if (remember && _remoteBaseOverride) {
      try { global.localStorage.setItem(UPDATE_SERVER_STORAGE_KEY, _remoteBaseOverride); } catch (e) {}
    }
    return getRemoteBaseUrl();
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
      // ストレージ制限環境では無視する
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

  // ---------------------------------------------------------------------------
  // IndexedDB へのフォルダハンドル保存・復元（file:// でも制限がなければ利用）
  // ---------------------------------------------------------------------------
  function openHandleDb() {
    return new Promise(function (resolve) {
      if (!global.indexedDB) {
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

  // ---------------------------------------------------------------------------
  // play.html が存在するフォルダを自動検出（pathname一致 → 直下 → MomotetsuReiwa3D → 幅優先探索）
  // ---------------------------------------------------------------------------
  function getCurrentPlayAncestorNames() {
    try {
      var rawPath = (global.location && global.location.pathname) ? String(global.location.pathname) : '';
      var decoded = rawPath;
      try { decoded = decodeURIComponent(rawPath); } catch (eDec) {}
      var segs = decoded.replace(/\\/g, '/').split('/').filter(Boolean);
      if (segs.length > 0 && /\.html?$/i.test(segs[segs.length - 1])) {
        segs.pop();
      }
      if (segs.length > 0 && /^[A-Za-z]:$/.test(segs[0])) {
        segs.shift();
      }
      return segs;
    } catch (e) {
      return [];
    }
  }

  function getTargetFolderDisplayName() {
    var anc = getCurrentPlayAncestorNames();
    return anc.length > 0 ? anc[anc.length - 1] : 'MomotetsuReiwa3D';
  }

  function hasPlayHtml(dirHandle) {
    if (!dirHandle || typeof dirHandle.getFileHandle !== 'function') {
      return Promise.resolve(false);
    }
    return dirHandle.getFileHandle('play.html').then(function () {
      return true;
    }).catch(function () {
      return false;
    });
  }

  function isPriorityGameDirName(name, ancList) {
    var s = String(name || '');
    var lower = s.toLowerCase();
    if (ancList && ancList.indexOf(s) >= 0) return true;
    return lower.indexOf('momo') >= 0 || s.indexOf('桃鉄') >= 0;
  }

  function collectChildDirectories(dirHandle, ancList) {
    if (!dirHandle || typeof dirHandle.values !== 'function') {
      return Promise.resolve([]);
    }
    try {
      var iter = dirHandle.values();
      if (!iter || typeof iter.next !== 'function') {
        return Promise.resolve([]);
      }
      var list = [];
      function step() {
        return iter.next().then(function (res) {
          if (!res || res.done) return list;
          var entry = res.value;
          if (entry && entry.kind === 'directory' && entry.name && !SKIP_SCAN_DIRS[entry.name]) {
            list.push(entry);
          }
          return step();
        });
      }
      return step().then(function (dirs) {
        var targetTail = ancList && ancList.length > 0 ? ancList[ancList.length - 1] : '';
        dirs.sort(function (a, b) {
          var ta = (targetTail && a.name === targetTail) ? 0 : 1;
          var tb = (targetTail && b.name === targetTail) ? 0 : 1;
          if (ta !== tb) return ta - tb;
          var pa = isPriorityGameDirName(a.name, ancList) ? 0 : 1;
          var pb = isPriorityGameDirName(b.name, ancList) ? 0 : 1;
          if (pa !== pb) return pa - pb;
          return String(a.name).localeCompare(String(b.name));
        });
        return dirs;
      }).catch(function () {
        return [];
      });
    } catch (e) {
      return Promise.resolve([]);
    }
  }

  function tryResolveByPathTail(pickedHandle, ancList) {
    if (!pickedHandle || !pickedHandle.name || !ancList || ancList.length === 0) {
      return Promise.resolve(null);
    }
    var matchIdx = ancList.lastIndexOf(pickedHandle.name);
    if (matchIdx < 0) return Promise.resolve(null);

    var tail = ancList.slice(matchIdx + 1);
    var curPromise = Promise.resolve(pickedHandle);
    for (var i = 0; i < tail.length; i++) {
      (function (seg) {
        curPromise = curPromise.then(function (curDir) {
          if (!curDir || typeof curDir.getDirectoryHandle !== 'function') return null;
          return curDir.getDirectoryHandle(seg).catch(function () { return null; });
        });
      })(tail[i]);
    }
    return curPromise.then(function (candidate) {
      if (!candidate) return null;
      return hasPlayHtml(candidate).then(function (ok) {
        return ok ? candidate : null;
      });
    });
  }

  function resolveGameRootHandle(pickedHandle, ancestorsOpt) {
    if (!pickedHandle) return Promise.resolve({ handle: null, found: false });
    var ancList = Array.isArray(ancestorsOpt) ? ancestorsOpt : getCurrentPlayAncestorNames();

    // 1. 現在開いている play.html の祖先パス（location.pathname）と一致する配下を最優先で特定
    return tryResolveByPathTail(pickedHandle, ancList).then(function (pathMatched) {
      if (pathMatched) return { handle: pathMatched, found: true };

      // 2. 選ばれたフォルダ直下に play.html があるか確認
      return hasPlayHtml(pickedHandle).then(function (okDirect) {
        if (okDirect) return { handle: pickedHandle, found: true };

        // 3. 現在の末尾フォルダ名 または 直下の MomotetsuReiwa3D を確認
        var subNames = [];
        var tailName = ancList.length > 0 ? ancList[ancList.length - 1] : '';
        if (tailName) subNames.push(tailName);
        if (subNames.indexOf('MomotetsuReiwa3D') < 0) subNames.push('MomotetsuReiwa3D');

        function checkNamedSub(idx) {
          if (idx >= subNames.length || typeof pickedHandle.getDirectoryHandle !== 'function') {
            return Promise.resolve(null);
          }
          return pickedHandle.getDirectoryHandle(subNames[idx]).then(function (subDir) {
            return hasPlayHtml(subDir).then(function (okSub) {
              return okSub ? subDir : checkNamedSub(idx + 1);
            });
          }).catch(function () {
            return checkNamedSub(idx + 1);
          });
        }

        return checkNamedSub(0).then(function (namedSub) {
          if (namedSub) return { handle: namedSub, found: true };

          // 4. 配下を幅優先探索（最大深さ3・最大80フォルダ、Momotetsu系・pathname一致フォルダ優先）
          var queue = [{ handle: pickedHandle, depth: 0 }];
          var scanned = 0;
          var maxDepth = 3;
          var maxDirs = 80;

          function bfsNext() {
            if (queue.length === 0 || scanned >= maxDirs) {
              return Promise.resolve({ handle: null, found: false });
            }
            var item = queue.shift();
            scanned++;
            var checkPromise = item.depth === 0
              ? Promise.resolve(false)
              : hasPlayHtml(item.handle);

            return checkPromise.then(function (isRoot) {
              if (isRoot) return { handle: item.handle, found: true };
              if (item.depth >= maxDepth) return bfsNext();

              return collectChildDirectories(item.handle, ancList).then(function (children) {
                for (var i = 0; i < children.length; i++) {
                  queue.push({ handle: children[i], depth: item.depth + 1 });
                }
                return bfsNext();
              });
            });
          }

          return bfsNext();
        });
      });
    });
  }

  function openDirectoryPickerPreferGameDir(savedHandle) {
    if (typeof global.showDirectoryPicker !== 'function') {
      return Promise.reject(Object.assign(new Error('File System Access API unsupported'), { name: 'UnsupportedError' }));
    }
    var opts = {
      id: 'momo_reiwa_play_dir',
      mode: 'readwrite',
      startIn: savedHandle || 'downloads'
    };
    try {
      return global.showDirectoryPicker(opts).catch(function (err) {
        if (err && err.name === 'TypeError' && opts.startIn) {
          return global.showDirectoryPicker({ id: 'momo_reiwa_play_dir', mode: 'readwrite' });
        }
        throw err;
      });
    } catch (syncErr) {
      if (syncErr && syncErr.name === 'TypeError') {
        return global.showDirectoryPicker({ id: 'momo_reiwa_play_dir', mode: 'readwrite' });
      }
      return Promise.reject(syncErr);
    }
  }

  function downloadArrayBufferXhr(url, archiveSize) {
    return new Promise(function (resolve, reject) {
      var xhr = new global.XMLHttpRequest();
      xhr.open('GET', url, true);
      xhr.responseType = 'arraybuffer';
      xhr.timeout = archiveSize ? ZIP_DOWNLOAD_TIMEOUT_MS : FILE_DOWNLOAD_TIMEOUT_MS;
      if (archiveSize) {
        xhr.onprogress = function (event) {
          if (event.loaded > archiveSize) xhr.abort();
        };
        xhr.onabort = function () { reject(new Error('更新ZIPのサイズが配信情報と一致しません。')); };
      }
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

  async function resolveFileLocation(rootHandle, relPath, create) {
    var parts = relPath.split('/');
    var name = parts.pop();
    var dir = rootHandle;
    for (var i = 0; i < parts.length; i++) {
      dir = await dir.getDirectoryHandle(parts[i], { create: create });
    }
    return { dir: dir, name: name };
  }

  async function writeFileToDirHandle(rootHandle, relPath, arrayBuffer) {
    var target = await resolveFileLocation(rootHandle, relPath, true);
    var handle = await target.dir.getFileHandle(target.name, { create: true });
    var writable = await handle.createWritable();
    try {
      await writable.write(arrayBuffer);
      await writable.close();
    } catch (err) {
      if (typeof writable.abort === 'function') await writable.abort().catch(function () {});
      throw err;
    }
  }

  async function readFileFromDirHandle(rootHandle, relPath) {
    var target = await resolveFileLocation(rootHandle, relPath, false);
    var handle = await target.dir.getFileHandle(target.name);
    return handle.getFile();
  }

  function readTextFromDirHandle(rootHandle, relPath) {
    return readFileFromDirHandle(rootHandle, relPath).then(function (file) {
      return file.text();
    }).catch(function () { return null; });
  }

  function verifyWrittenVersion(rootHandle, fileList, targetVer) {
    var checks = [];
    if (fileList.indexOf('js/updater.js') >= 0) checks.push('js/updater.js');
    if (fileList.indexOf('js/version-manifest.js') >= 0) checks.push('js/version-manifest.js');
    if (checks.length === 0) return Promise.resolve(true);

    var p = Promise.resolve(true);
    for (var i = 0; i < checks.length; i++) {
      (function (relPath) {
        p = p.then(function (okSoFar) {
          if (!okSoFar) return false;
          return readTextFromDirHandle(rootHandle, relPath).then(function (txt) {
            if (typeof txt !== 'string') return false;
            return txt.indexOf(targetVer) >= 0;
          });
        });
      })(checks[i]);
    }
    return p;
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
    if (btnLocal) btnLocal.disabled = !!busy;
  }

  function releaseBase(serverBase, version) {
    return serverBase + 'releases/' + encodeURIComponent(version) + '/';
  }

  function verifyDownload(buffer, expected) {
    return global.crypto.subtle.digest('SHA-256', buffer).then(function (digest) {
      var hex = Array.from(new Uint8Array(digest)).map(function (byte) {
        return byte.toString(16).padStart(2, '0');
      }).join('');
      if (hex !== expected) throw new Error('配信ファイルの検証に失敗しました');
      return buffer;
    });
  }

  async function downloadRelease(manifest, files) {
    var base = releaseBase(manifest.serverBase, manifest.version);
    var archive = manifest.archive;
    var unpacked;
    if (archive) {
      if (!global.fflate || typeof global.fflate.unzipSync !== 'function') {
        throw new Error('ZIPを展開するためのファイルが見つかりません。');
      }
      setProgressMessage('更新ZIPをダウンロードしています…', false);
      var buffer = await downloadArrayBufferXhr(base + 'game.zip', archive.size);
      if (buffer.byteLength !== archive.size) throw new Error('更新ZIPのサイズが配信情報と一致しません。');
      await verifyDownload(buffer, archive.sha256);
      var names = new Set(files.map(function (file) { return ZIP_FOLDER + file; }));
      var totalSize = 0;
      unpacked = global.fflate.unzipSync(new Uint8Array(buffer), { filter: function (entry) {
        if (!names.delete(entry.name)) throw new Error('更新ZIPに予期しないファイルがあります。');
        totalSize += entry.originalSize;
        if (totalSize > MAX_UNPACKED_BYTES) throw new Error('展開後の更新ZIPが大きすぎます。');
        return true;
      }});
      if (names.size) throw new Error('更新ZIPに必要なファイルが含まれていません。');
    }
    var downloaded = [];
    for (var i = 0; i < files.length; i++) {
      var file = files[i];
      var body = unpacked ? unpacked[ZIP_FOLDER + file] : await downloadArrayBufferXhr(base + file);
      await verifyDownload(body, manifest.sha256[file]);
      downloaded.push({ path: file, data: body });
      setProgressMessage('更新ファイルを確認中 (' + downloaded.length + ' / ' + files.length + ')…', false);
    }
    return downloaded;
  }

  async function replaceRelease(rootHandle, files, targetVersion) {
    // Save the current bytes before writing. A File object alone can become unreadable after replacement.
    var backups = [];
    for (var i = 0; i < files.length; i++) {
      var path = files[i].path;
      var original = await readFileFromDirHandle(rootHandle, path).catch(function (err) {
        if (err.name !== 'NotFoundError') throw err;
        return null;
      });
      backups.push(original ? await original.arrayBuffer() : null);
    }

    var attempted = 0;
    try {
      for (var j = 0; j < files.length; j++) {
        attempted = j + 1;
        await writeFileToDirHandle(rootHandle, files[j].path, files[j].data);
      }
      var verified = await verifyWrittenVersion(rootHandle, files.map(function (file) { return file.path; }), targetVersion);
      if (!verified) throw new Error('上書き後にバージョンを確認できませんでした。');
    } catch (err) {
      var rollbackFailed = false;
      for (var k = attempted - 1; k >= 0; k--) {
        var old = backups[k];
        var relPath = files[k].path;
        try {
          if (old) await writeFileToDirHandle(rootHandle, relPath, old);
          else {
            var target = await resolveFileLocation(rootHandle, relPath, false);
            await target.dir.removeEntry(target.name);
          }
        } catch (rollbackErr) {
          if (rollbackErr.name !== 'NotFoundError') rollbackFailed = true;
        }
      }
      if (rollbackFailed) throw new Error('更新に失敗し、一部のファイルを復元できませんでした。更新をやり直してください。');
      throw err;
    }
  }

  function syncLocalFolder(manifest, opts) {
    if (_syncPromise) return _syncPromise;
    var options = opts || {};
    var interactive = options.interactive !== false;
    if (!getRemoteBaseUrl()) {
      return Promise.resolve({ ok: false, reason: 'no_remote_base' });
    }

    var target = manifest || _latestManifest;
    var filesPromise = (target && Array.isArray(target.files) && target.files.length > 0)
      ? Promise.resolve(target)
      : loadManifest().then(function (res) {
        return res && res.manifest ? res.manifest : target;
      });

    var initialPick = interactive ? openDirectoryPickerPreferGameDir(null).then(function (picked) {
      return { picked: picked };
    }) : null;
    if (initialPick) initialPick.catch(function () {});
    _syncPromise = filesPromise.then(function (resolvedManifest) {
      if (!resolvedManifest || !Array.isArray(resolvedManifest.files) || resolvedManifest.files.length === 0) {
        setProgressMessage('最新ファイル一覧の取得に失敗しました。通信状況をご確認のうえ再度お試しください。', true);
        return { ok: false, reason: 'no_files_list' };
      }

      var targetVer = resolvedManifest.version;
      // The picker must be opened from the original click, before an IndexedDB round trip.
      var pickPromise = initialPick || loadSavedDirHandle().then(function (savedHandle) {
        return ensureReadWritePermission(savedHandle, interactive).then(function (ok) {
          if (ok && savedHandle) {
            return resolveGameRootHandle(savedHandle).then(function (resolvedSaved) {
              if (resolvedSaved && resolvedSaved.found && resolvedSaved.handle) {
                return { rootHandle: resolvedSaved.handle, fromSaved: true };
              }
              if (!interactive) return null;
              return openDirectoryPickerPreferGameDir(savedHandle).then(function (picked) {
                return { picked: picked, fromSaved: false };
              });
            });
          }
          if (!interactive) return null;
          return openDirectoryPickerPreferGameDir(savedHandle).then(function (picked) {
            return { picked: picked, fromSaved: false };
          });
        });
      });

      return pickPromise.then(function (selection) {
        if (!selection) return { ok: false, reason: 'no_handle' };
        var rootPromise = selection.rootHandle
          ? Promise.resolve({ handle: selection.rootHandle, found: true })
          : resolveGameRootHandle(selection.picked);

        return rootPromise.then(function (resolved) {
          if (!resolved || !resolved.found || !resolved.handle) {
            setProgressMessage('選択したフォルダ（およびその配下）に play.html が見つかりませんでした。play.html が入っているフォルダ、またはその親フォルダを選択してください。', true);
            return { ok: false, reason: 'play_html_not_found' };
          }

          var rootHandle = resolved.handle;
          return saveDirHandle(rootHandle).then(function () {
            var fileList = resolvedManifest.files.filter(function (file) { return file !== 'play.html'; });
            fileList.push('play.html');
            var total = fileList.length;
            setDialogButtonsBusy(true);
            return downloadRelease(resolvedManifest, fileList).then(function (downloaded) {
              setProgressMessage('検証済みファイルを保存しています…', false);
              return replaceRelease(rootHandle, downloaded, targetVer);
            }).then(function () {
              setProgressMessage('更新完了（v' + targetVer + '）！最新版を読み込みます...', false);
              safeSessionSet(SESSION_AUTO_UPDATED_KEY, targetVer);
              if (Momo.UI && typeof Momo.UI.showToast === 'function') {
                Momo.UI.showToast('ローカルフォルダを v' + targetVer + ' へ更新しました');
              }
              setTimeout(function () {
                try {
                  var reloadUrl = new URL(global.location.href);
                  reloadUrl.searchParams.set('v', targetVer);
                  reloadUrl.searchParams.set('t', String(Date.now()));
                  global.location.href = reloadUrl.href;
                } catch (eReload) {
                  global.location.reload();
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
            ? 'お使いのブラウザまたは file:// 環境ではフォルダへの直接書き込みが制限されています。下の「更新ZIPをダウンロード」から新しいフォルダに展開できます。'
            : 'このブラウザではローカルフォルダの上書き更新に対応していません。「更新ZIPをダウンロード」をお使いください。';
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
    if (!manifest || !/^\d{4}\.\d{1,2}\.\d{1,2}\.\d+$/.test(manifest.version) ||
        !Array.isArray(manifest.files) || manifest.files.length > 160 ||
        !manifest.files.includes('play.html') || !manifest.files.includes('js/updater.js') ||
        !manifest.files.includes('js/version-manifest.js') || !manifest.sha256) return false;
    if (manifest.archive && (!Number.isInteger(manifest.archive.size) || manifest.archive.size <= 0 ||
        manifest.archive.size > MAX_ZIP_BYTES || !/^[0-9a-f]{64}$/.test(manifest.archive.sha256))) return false;
    return new Set(manifest.files).size === manifest.files.length && manifest.files.every(function (file) {
      return typeof file === 'string' && /^(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)+$/.test(file) &&
        /^(play\.html$|index\.html$|(?:js|css|assets|vendor)\/)/.test(file) &&
        /^[0-9a-f]{64}$/.test(manifest.sha256[file]);
    });
  }

  function showUpdateDialog(manifest) {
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
    setDialogButtonsBusy(false);

    var isHttp = isHttpOriginProtocol();
    var btnLocal = doc.getElementById('btn-update-local');
    var btnCancel = doc.getElementById('btn-update-cancel');
    var btnOpenWeb = doc.getElementById('btn-update-open-web');

    if (isHttp) {
      setProgressMessage('最新バージョン（v' + version + '）をブラウザでそのまま読み込めます。', false);
      if (btnOpenWeb) btnOpenWeb.hidden = true;
      if (btnLocal) {
        btnLocal.hidden = false;
        btnLocal.textContent = '今すぐ最新版を読み込む';
        btnLocal.onclick = function () {
          safeSessionSet(SESSION_AUTO_UPDATED_KEY, version);
          try {
            var reloadUrl = new URL('play.html', manifest.serverBase);
            reloadUrl.searchParams.set('v', version);
            global.location.href = reloadUrl.href;
          } catch (eReload) {
            global.location.reload();
          }
        };
      }
    } else {
      var hintFolder = getTargetFolderDisplayName();
      setProgressMessage('更新先対象: 「' + hintFolder + '」（play.html があるフォルダ）を自動検出して上書きします。', false);
      if (btnLocal) {
        btnLocal.hidden = false;
        btnLocal.textContent = 'ローカルフォルダを上書き更新';
        btnLocal.onclick = function () {
          syncLocalFolder(manifest, { interactive: true });
        };
      }
      if (btnOpenWeb) {
        btnOpenWeb.hidden = false;
        btnOpenWeb.textContent = '更新ZIPをダウンロード';
        btnOpenWeb.href = releaseBase(manifest.serverBase, version) + 'game.zip';
      }

    }

    function postponeUpdate() {
      safeSessionSet(SESSION_SKIP_VERSION_KEY, version);
      _deferredManifest = null;
      _deferredOpts = null;
      closeUpdateDialog();
    }

    if (btnCancel) btnCancel.onclick = postponeUpdate;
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
    var attempted = safeSessionGet(SESSION_AUTO_UPDATED_KEY) === version;
    if (!options.manual && attempted) return false;
    if (!options.manual && safeSessionGet(SESSION_SKIP_VERSION_KEY) === version) return false;

    _latestManifest = manifest;
    _latestManifestOpts = options;
    if (!canApplyUpdate()) {
      deferUpdate(manifest, options);
      if (_lastToastedVersion !== version && Momo.UI && typeof Momo.UI.showToast === 'function') {
        _lastToastedVersion = version;
        Momo.UI.showToast(
          isHttpOriginProtocol()
            ? ('最新バージョン v' + version + ' が公開されています。タイトルに戻ると最新版へ更新できます')
            : ('最新バージョン v' + version + ' が公開されています。タイトルに戻るとローカルフォルダを更新できます')
        );
      }
      return false;
    }

    var shown = showUpdateDialog(manifest);

    // file:// 環境のみ: 保存済みの play.html フォルダハンドル許可がある場合は自動で上書き更新を実行
    if (shown && !isHttpOriginProtocol() && !options.skipAutoLocalSync) {
      loadSavedDirHandle().then(function (savedHandle) {
        return hasGrantedPermission(savedHandle).then(function (granted) {
          if (!granted || !savedHandle) return;
          return resolveGameRootHandle(savedHandle).then(function (resolved) {
            if (!resolved || !resolved.found) return;
            return syncLocalFolder(manifest, { interactive: false }).then(function (syncRes) {
              if (!syncRes || (!syncRes.ok && !syncRes.error)) {
                setProgressMessage('自動上書きを完了できませんでした。下の「ローカルフォルダを上書き更新」ボタンからお試しください。', true);
              }
            });
          });
        });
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

  function loadManifest() {
    var base = getRemoteBaseUrl();
    if (!base) return Promise.resolve(null);
    return new Promise(function (resolve) {
      var xhr = new global.XMLHttpRequest();
      xhr.open('GET', base + 'version-manifest.json', true);
      xhr.responseType = 'json';
      xhr.timeout = REQUEST_TIMEOUT_MS;
      xhr.onload = function () {
        var manifest = xhr.response;
        if (xhr.status >= 200 && xhr.status < 300 && isUpdateManifest(manifest)) {
          _activeRemoteBase = base;
          manifest.serverBase = base;
          resolve({ manifest: manifest, source: 'remote' });
        } else {
          resolve(null);
        }
      };
      xhr.onerror = xhr.ontimeout = function () { resolve(null); };
      xhr.send();
    });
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
        if (!getRemoteBaseUrl()) {
          var server = global.prompt('更新サーバーの HTTPS URL を入力してください。');
          if (!server || !normalizeRemoteBaseUrl(server)) return;
          setRemoteBaseUrl(server, true);
        }
        btnCheck.disabled = true;
        checkForUpdate({ manual: true, force: true }).then(function (res) {
          if (!res || res.hasUpdate || !Momo.UI || typeof Momo.UI.showToast !== 'function') return;
          if (res.ok && res.source === 'remote') {
            Momo.UI.showToast('最新バージョンです（v' + CURRENT_VERSION + '）');
          } else {
            var replacement = normalizeRemoteBaseUrl(global.prompt(
              '更新情報を取得できませんでした。更新先を変更する場合は、配布元の HTTPS URL を入力してください。',
              getRemoteBaseUrl()
            ));
            if (replacement && replacement !== getRemoteBaseUrl()) {
              setRemoteBaseUrl(replacement, true);
              return checkForUpdate({ manual: true, force: true });
            } else {
              Momo.UI.showToast('更新情報を取得できませんでした。現在のバージョンで遊べます。');
            }
          }
        }).catch(function () {
          if (Momo.UI && typeof Momo.UI.showToast === 'function') {
            Momo.UI.showToast('更新の確認に失敗しました。もう一度お試しください。');
          }
        }).finally(function () {
          btnCheck.disabled = false;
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
    getConfiguredBaseUrl: getConfiguredBaseUrl,
    setRemoteBaseUrl: setRemoteBaseUrl,
    resolveGameRootHandle: resolveGameRootHandle,
    syncLocalFolder: syncLocalFolder,
    checkForUpdate: checkForUpdate,
    handleManifest: handleManifest,
    notifyTitleShown: notifyTitleShown
  };
})(window);
