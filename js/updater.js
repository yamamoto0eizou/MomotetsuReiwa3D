(function (global) {
  'use strict';

  var Momo = (global.Momo = global.Momo || {});

  var CURRENT_VERSION = '2026.11.30.15';
  var PRIMARY_CLOUD_BASE_URL = 'https://yamamoto0128.netlify.app/';
  var SECONDARY_MIRROR_BASE_URL = 'https://yamamoto0eizou.github.io/MomotetsuReiwa3D/';
  var NETLIFY_PLAY_URL = 'https://yamamoto0128.netlify.app/play.html';
  var REMOTE_BASE_URLS = [
    PRIMARY_CLOUD_BASE_URL,
    SECONDARY_MIRROR_BASE_URL
  ];
  var LOCAL_MANIFEST_URL = './js/version-manifest.js';
  var REQUEST_TIMEOUT_MS = 5000;
  var FILE_DOWNLOAD_TIMEOUT_MS = 30000;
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
    var trimmed = String(raw == null ? '' : raw).trim();
    if (!trimmed) return '';
    return trimmed.replace(/\/+$/, '') + '/';
  }

  function getSameOriginBaseUrl() {
    if (!isHttpOriginProtocol() || !global.location || !global.location.href) return '';
    try {
      return normalizeRemoteBaseUrl(new URL('./', global.location.href).href);
    } catch (e) {
      return '';
    }
  }

  function getOrderedMirrorBaseUrls() {
    var list = [];
    function pushUnique(url) {
      var norm = normalizeRemoteBaseUrl(url);
      if (norm && list.indexOf(norm) < 0) list.push(norm);
    }

    if (_remoteBaseOverride !== null) {
      var ov = normalizeRemoteBaseUrl(_remoteBaseOverride);
      if (!ov) return [];
      pushUnique(ov);
    }

    var sameOrigin = getSameOriginBaseUrl();
    if (sameOrigin) pushUnique(sameOrigin);
    for (var i = 0; i < REMOTE_BASE_URLS.length; i++) {
      pushUnique(REMOTE_BASE_URLS[i]);
    }
    return list;
  }

  function getRemoteBaseUrl() {
    if (_remoteBaseOverride !== null) {
      return normalizeRemoteBaseUrl(_remoteBaseOverride);
    }
    if (_activeRemoteBase) return normalizeRemoteBaseUrl(_activeRemoteBase);
    var mirrors = getOrderedMirrorBaseUrls();
    return mirrors.length > 0 ? mirrors[0] : PRIMARY_CLOUD_BASE_URL;
  }

  function setRemoteBaseUrl(url) {
    _remoteBaseOverride = url == null ? null : String(url);
    _activeRemoteBase = null;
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

  function readTextFromDirHandle(rootHandle, relPath) {
    var clean = String(relPath || '').replace(/^\/+/, '');
    var parts = clean.split('/').filter(Boolean);
    if (parts.length === 0) return Promise.resolve(null);
    var fileName = parts.pop();
    var dirPromise = Promise.resolve(rootHandle);
    for (var i = 0; i < parts.length; i++) {
      (function (seg) {
        dirPromise = dirPromise.then(function (curDir) {
          return curDir.getDirectoryHandle(seg);
        });
      })(parts[i]);
    }
    return dirPromise.then(function (targetDir) {
      return targetDir.getFileHandle(fileName);
    }).then(function (fileHandle) {
      return fileHandle.getFile();
    }).then(function (file) {
      return file.text();
    }).catch(function () {
      return null;
    });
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

  function getDownloadMirrorCandidates() {
    var out = [];
    function add(u) {
      var norm = normalizeRemoteBaseUrl(u);
      if (norm && out.indexOf(norm) < 0) out.push(norm);
    }
    if (_activeRemoteBase) add(_activeRemoteBase);
    add(getRemoteBaseUrl());
    var ordered = getOrderedMirrorBaseUrls();
    for (var i = 0; i < ordered.length; i++) {
      add(ordered[i]);
    }
    for (var j = 0; j < REMOTE_BASE_URLS.length; j++) {
      add(REMOTE_BASE_URLS[j]);
    }
    return out;
  }

  function downloadFileFromMirrors(relPath, targetVer, mirrorBases) {
    var bases = Array.isArray(mirrorBases) && mirrorBases.length > 0 ? mirrorBases : getDownloadMirrorCandidates();
    if (bases.length === 0) {
      return Promise.reject(new Error('No download mirror available for ' + relPath));
    }
    var lastErr = null;
    function tryAt(idx) {
      if (idx >= bases.length) {
        return Promise.reject(lastErr || new Error('All mirrors failed for ' + relPath));
      }
      var base = bases[idx];
      var fileUrl = base + relPath + '?v=' + encodeURIComponent(targetVer) + '&t=' + Date.now();
      return downloadArrayBufferXhr(fileUrl).then(function (buf) {
        _activeRemoteBase = base;
        return buf;
      }).catch(function (err) {
        lastErr = err;
        return tryAt(idx + 1);
      });
    }
    return tryAt(0);
  }

  function syncLocalFolder(manifest, opts) {
    if (_syncPromise) return _syncPromise;
    var options = opts || {};
    var interactive = options.interactive !== false;
    var mirrorBases = getDownloadMirrorCandidates();
    if (mirrorBases.length === 0) {
      return Promise.resolve({ ok: false, reason: 'no_remote_base' });
    }

    var target = manifest || _latestManifest;
    var filesPromise = (target && Array.isArray(target.files) && target.files.length > 0)
      ? Promise.resolve(target)
      : loadManifest().then(function (res) {
        return res && res.manifest ? res.manifest : target;
      });

    _syncPromise = filesPromise.then(function (resolvedManifest) {
      if (!resolvedManifest || !Array.isArray(resolvedManifest.files) || resolvedManifest.files.length === 0) {
        setProgressMessage('最新ファイル一覧の取得に失敗しました。通信状況をご確認のうえ再度お試しください。', true);
        return { ok: false, reason: 'no_files_list' };
      }

      var targetVer = String(resolvedManifest.version || CURRENT_VERSION);
      var pickPromise = loadSavedDirHandle().then(function (savedHandle) {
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
            var fileList = resolvedManifest.files.slice();
            var total = fileList.length;
            var done = 0;
            var activeMirrors = getDownloadMirrorCandidates();
            setDialogButtonsBusy(true);
            setProgressMessage('ローカルフォルダを更新中 (0 / ' + total + ')...', false);

            var seq = Promise.resolve();
            for (var fi = 0; fi < fileList.length; fi++) {
              (function (relPath) {
                seq = seq.then(function () {
                  return downloadFileFromMirrors(relPath, targetVer, activeMirrors).then(function (buf) {
                    return writeFileToDirHandle(rootHandle, relPath, buf);
                  }).then(function () {
                    done++;
                    setProgressMessage('ローカルフォルダを更新中 (' + done + ' / ' + total + ')：' + relPath, false);
                  });
                });
              })(fileList[fi]);
            }

            return seq.then(function () {
              return verifyWrittenVersion(rootHandle, fileList, targetVer);
            }).then(function (verified) {
              if (!verified) {
                setDialogButtonsBusy(false);
                setProgressMessage('上書き後のファイル検証で v' + targetVer + ' への反映を確認できませんでした。現在開いている「' + getTargetFolderDisplayName() + '」フォルダを選択して再度お試しください。', true);
                return { ok: false, reason: 'verify_mismatch' };
              }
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
            ? 'お使いのブラウザまたは file:// 環境ではフォルダへの直接書き込みが制限されています。下の「ブラウザ版（Netlify）を開く」から最新版をすぐに遊べます。'
            : 'このブラウザではローカルフォルダの上書き更新に対応していません（Chrome / Edge 最新版をご使用ください）。';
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
            var reloadUrl = new URL(global.location.href);
            reloadUrl.searchParams.set('v', version);
            reloadUrl.searchParams.set('t', String(Date.now()));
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
      var actionsRow = dialog.querySelector('.update-banner-actions') || (btnLocal && btnLocal.parentNode);
      if (!btnOpenWeb && actionsRow && typeof doc.createElement === 'function') {
        btnOpenWeb = doc.createElement('button');
        btnOpenWeb.type = 'button';
        btnOpenWeb.id = 'btn-update-open-web';
        btnOpenWeb.textContent = 'ブラウザ版（Netlify）を開く';
        if (btnCancel && btnCancel.parentNode === actionsRow) {
          actionsRow.insertBefore(btnOpenWeb, btnCancel);
        } else {
          actionsRow.appendChild(btnOpenWeb);
        }
      }
      if (btnOpenWeb) {
        btnOpenWeb.hidden = false;
        btnOpenWeb.textContent = 'ブラウザ版（Netlify）を開く';
        btnOpenWeb.onclick = function () {
          try {
            if (typeof global.open === 'function') {
              global.open(NETLIFY_PLAY_URL, '_blank', 'noopener');
            } else if (global.location) {
              global.location.href = NETLIFY_PLAY_URL;
            }
          } catch (eOpen) {}
        };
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
              if (!syncRes || !syncRes.ok) {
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
    var mirrors = getOrderedMirrorBaseUrls();
    if (mirrors.length === 0) {
      return loadManifestFromUrl(LOCAL_MANIFEST_URL, 'local');
    }

    var sameOrigin = getSameOriginBaseUrl();
    var shouldAlsoCheckCloud = isHttpOriginProtocol() &&
      _remoteBaseOverride === null &&
      sameOrigin &&
      mirrors[0] === sameOrigin &&
      sameOrigin !== PRIMARY_CLOUD_BASE_URL &&
      mirrors.indexOf(PRIMARY_CLOUD_BASE_URL) >= 0;

    function tryMirrorAt(idx) {
      if (idx >= mirrors.length) {
        return loadManifestFromUrl(LOCAL_MANIFEST_URL, 'local');
      }
      var base = mirrors[idx];
      return loadManifestFromUrl(base + 'js/version-manifest.js', 'remote').then(function (res) {
        if (!res || !res.manifest) {
          return tryMirrorAt(idx + 1);
        }
        var picked = { manifest: res.manifest, source: 'remote', remoteBase: base };
        if (idx === 0 && shouldAlsoCheckCloud) {
          return loadManifestFromUrl(PRIMARY_CLOUD_BASE_URL + 'js/version-manifest.js', 'remote').then(function (cloudRes) {
            if (cloudRes && cloudRes.manifest && compareVersions(cloudRes.manifest.version, picked.manifest.version) > 0) {
              picked = { manifest: cloudRes.manifest, source: 'remote', remoteBase: PRIMARY_CLOUD_BASE_URL };
            }
            _activeRemoteBase = picked.remoteBase;
            return picked;
          });
        }
        _activeRemoteBase = picked.remoteBase;
        return picked;
      });
    }

    return tryMirrorAt(0);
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

  if (global.document) {
    if (global.document.readyState === 'loading') {
      global.document.addEventListener('DOMContentLoaded', bindDomEvents);
    } else {
      bindDomEvents();
    }
  }

  Momo.Updater = {
    CURRENT_VERSION: CURRENT_VERSION,
    REMOTE_BASE_URLS: REMOTE_BASE_URLS.slice(),
    NETLIFY_PLAY_URL: NETLIFY_PLAY_URL,
    compareVersions: compareVersions,
    getRemoteBaseUrl: getRemoteBaseUrl,
    getRemoteBaseUrls: getOrderedMirrorBaseUrls,
    setRemoteBaseUrl: setRemoteBaseUrl,
    resolveGameRootHandle: resolveGameRootHandle,
    syncLocalFolder: syncLocalFolder,
    checkForUpdate: checkForUpdate,
    handleManifest: handleManifest,
    notifyTitleShown: notifyTitleShown
  };
})(window);
