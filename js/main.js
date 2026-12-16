(function (global) {
  'use strict';

  var Momo = (global.Momo = global.Momo || {});

  var CPU_READ_MS = 400;
  var ONLINE_SAVE_KEY = 'momo.online.save.v1';

  function getMaxPlayers() {
    var mp = (Momo.Config && typeof Momo.Config.MAX_PLAYERS === 'number') ? Momo.Config.MAX_PLAYERS : 8;
    return Math.max(2, Math.min(8, mp));
  }

  function getMoveSpeedMult() {
    return (Momo.UI && typeof Momo.UI.getMoveSpeedMultiplier === 'function')
      ? Momo.UI.getMoveSpeedMultiplier()
      : 1.0;
  }

  function scaledSpeedMs(baseMs, minMs) {
    var v = Math.round((baseMs || CPU_READ_MS) * getMoveSpeedMult());
    return Math.max(minMs || 45, v);
  }

  function sleep(ms) {
    return new Promise(function (resolve) {
      setTimeout(resolve, ms);
    });
  }

  function pickShortestNeighbor(engine, nodeId, validNeighbors, goalNodeId) {
    if (!validNeighbors || validNeighbors.length === 0) return null;
    var dists = engine.getDistances(goalNodeId);
    var bestId = validNeighbors[0];
    var bestDist = typeof dists[bestId] === 'number' ? dists[bestId] : 99999;
    for (var i = 1; i < validNeighbors.length; i++) {
      var nb = validNeighbors[i];
      var d = typeof dists[nb] === 'number' ? dists[nb] : 99999;
      if (d < bestDist) {
        bestDist = d;
        bestId = nb;
      }
    }
    return bestId;
  }

  function pickNeighborByDirection(fromNode, validNeighbors, dirX, dirZ) {
    if (!fromNode || !validNeighbors || validNeighbors.length === 0) return null;
    var byId = (Momo.MapData && Momo.MapData.byId) || {};
    var dLen = Math.hypot(dirX, dirZ) || 1;
    var dx = dirX / dLen;
    var dz = dirZ / dLen;
    var bestId = null;
    var bestDot = 0.25;
    for (var i = 0; i < validNeighbors.length; i++) {
      var n = byId[validNeighbors[i]];
      if (!n) continue;
      var vx = n.x - fromNode.x;
      var vz = n.z - fromNode.z;
      var len = Math.hypot(vx, vz) || 1;
      var dot = (vx / len) * dx + (vz / len) * dz;
      if (dot > bestDot) {
        bestDot = dot;
        bestId = n.id;
      }
    }
    return bestId;
  }

  function AppController() {
    this.engine = null;
    this.renderer = null;
    this.netAdapter = null;

    this._gameToken = 0;
    this._onlineMode = false;
    this._isOnlineHost = false;
    this._localSlotIdx = 0;

    this._magnifierActive = false;
    this._overviewActive = false;
    this._reachableVisible = false;
    this._reachableRaf = null;
    this._shortestVisible = true;
    this._isAnimating = false;
    this._activeRemoteModalMeta = null;

    this._pendingHumanWaiter = null;
    this._pendingMoveWaiter = null;
    this._pendingNetActionWaiter = null;
    this._pendingNetActionQueue = [];
    this._pendingPropCardSyncResolve = null;
    this._activePrompt = null;
    this._pendingRouletteStop = null;
    this._promptSeq = 0;
    this._cutinSeq = 0;
    this._goal16Seq = 0;
    this._activeCutin = null;
    this._activeGoal16 = null;
    this._dismissedCutins = {};
    this._dismissedGoal16s = {};
    this._syncSeq = 0;
    this._eventSeq = 0;
    this._rouletteSeq = 0;
    this._chatSeq = 0;
    this._seenEventIds = [];
    this._seenEventSet = {};
    this._dismissedPrompts = {};
    this._stoppedRoulettes = {};
    this._currentGuestRouletteId = null;
    this._completedGuestStopKeys = {};
    this._handledHostStopKey = '';
    this._lastNetStateSeq = 0;
    this._commandBusy = false;
    this._activeMirrorSpec = null;
    this._guestActionLock = false;
    this._pendingGuestRefreshMeta = null;
    this._lastGuestSyncKey = '';
    this._turnActorIdx = null;
    this._inEndTurnPersonalPhase = false;
    this._waitingRemoteSlot = -1;
    this._guestCommandTurn = null;
    this._lastGuestSyncSeq = 0;
    this._guestActionSeq = 0;
    this._lastActionBySlot = {};
    this._awaitingActionSeq = 0;
    this._remoteCommandOpen = false;
    this._guestSentPromptId = null;
    this._guestEventQueue = Promise.resolve();
    this._guestWatchdogTimer = null;
    this._guestStuckCommandSince = 0;
    this._lastGuestWatchdogResyncAt = 0;
    this._flushingGuestTurnUI = false;
    this._guestAnimActive = false;
    this._guestAnimatingPlayerIdx = -1;
    this._guestOptimisticQueue = [];
    this._queuedGuestMoveInput = null;
    this._spectatorOverviewSynced = false;
    this._lastGuestUiSig = '';
    this._activeSkipContext = null;
    this._skipSeq = 0;
    this._onlinePassphrase = '';
    this._onlineHostName = '';
    this._activeOnlineSaveSlotIdx = 0;
    this._rejoinPopupPrompted = false;
    this._onlineContinueState = null;
  }

  AppController.prototype.boot = function () {
    var self = this;
    Momo.UI.init();

    var container = document.getElementById('webgl-container');
    var qualityKey = Momo.UI.getQualityKey();

    if (typeof Momo.Renderer3D === 'function') {
      this.renderer = new Momo.Renderer3D();
      var ok = this.renderer.init(container, qualityKey);
      if (!ok) {
        Momo.UI.setWebGLUnavailable(true);
      } else if (Momo.MapData && Array.isArray(Momo.MapData.nodes)) {
        this.renderer.buildWorld(Momo.MapData);
        this.renderer.setCameraFocus('tokyo', 1.0);
      }
    } else {
      Momo.UI.setWebGLUnavailable(true);
    }

    window.addEventListener('resize', function () {
      if (self.renderer && typeof self.renderer.resize === 'function') {
        self.renderer.resize();
      }
    });

    this._bindHUDCallbacks();
    this._bindKeyboard();
    this._bindGlobalTapAdvance();
    if (typeof Momo.UI.setMirrorHooks === 'function') {
      Momo.UI.setMirrorHooks({
        onModalCursor: function (idx) {
          if (!self._onlineMode || !self._activeMirrorSpec) return;
          self._emitNetSync('MODAL_CURSOR', {
            actorIdx: self._localSlotIdx,
            cursorIdx: idx
          });
        },
        onCommandCursor: function (idx) {
          if (!self._onlineMode || !self.engine) return;
          var st = self.engine.getState();
          if (!st || st.currentPlayerIdx !== self._localSlotIdx || st.phase !== 'idle') return;
          var p = st.players[self._localSlotIdx];
          self._emitNetSync('CMD_CURSOR', {
            actorIdx: self._localSlotIdx,
            actorName: p ? p.name : '',
            cursorIdx: idx
          });
        },
        onReachableCursor: function (idx, nodeId) {
          if (!self._onlineMode || !self.engine) return;
          var st = self.engine.getState();
          if (!st || st.currentPlayerIdx !== self._localSlotIdx || st.phase !== 'moving') return;
          self._emitNetSync('REACHABLE_CURSOR', {
            actorIdx: self._localSlotIdx,
            cursorIdx: idx,
            nodeId: nodeId || null
          });
        }
      });
    }
    if (typeof Momo.UI.setOverlayHooks === 'function') {
      Momo.UI.setOverlayHooks({
        onOverlayHidden: function () {
          if (self._onlineMode && !self._isOnlineHost) {
            self._flushPendingGuestTurnUI();
          }
        }
      });
    }
    if (typeof Momo.UI.bindChatActions === 'function') {
      Momo.UI.bindChatActions({
        onSend: function (text) {
          self._sendChatMessage(text);
        }
      });
    }
    this.showTitle();
  };

  AppController.prototype._touchNetActivity = function () {
    if (this._onlineMode && this.netAdapter && typeof this.netAdapter.touchHumanActivity === 'function') {
      this.netAdapter.touchHumanActivity();
    }
  };

  AppController.prototype._bindGlobalTapAdvance = function () {
    var self = this;
    var downPt = null;

    document.addEventListener('pointerdown', function (e) {
      downPt = { x: e.clientX || 0, y: e.clientY || 0 };
    }, true);

    document.addEventListener('click', function (e) {
      self._touchNetActivity();
      var target = e.target;
      if (target && target.closest) {
        if (target.closest('#chat-drawer-wrap, #toast-container, #online-modal')) return;
        if (target.closest('#hud-guides-idle button, #hud-guides-moving button, #command-menu button')) return;
      }

      var isDirectOverlayBtn = !!(target && target.closest && target.closest('#message-window, #btn-cutin-next, #btn-roulette-stop, #btn-settlement-next, #btn-gameover-title'));
      if (downPt && !isDirectOverlayBtn) {
        var dist = Math.hypot((e.clientX || 0) - downPt.x, (e.clientY || 0) - downPt.y);
        downPt = null;
        if (dist >= 14) return;
      } else {
        downPt = null;
      }

      if (self._activeSkipContext) {
        self._castSkipVote(self._localSlotIdx);
      }

      if (typeof Momo.UI.isGoalNewsOpen === 'function' && Momo.UI.isGoalNewsOpen()) {
        if (!target || !target.closest || !target.closest('#btn-goal-news-ok')) {
          var gNewsDecided = !(Momo.UI._goalNewsState && !Momo.UI._goalNewsState.decided);
          if (self._activeSkipContext && !gNewsDecided) return;
          if (self._activeGoal16) self._resolveActiveGoal16(self._activeGoal16.goal16Id);
          else Momo.UI.dismissGoalNewsRoulette();
        }
        return;
      }

      if (typeof Momo.UI.isRouletteOpen === 'function' && Momo.UI.isRouletteOpen()) {
        if (!target || !target.closest || (!target.closest('#btn-roulette-stop') && !target.closest('#roulette-capsule') && !target.closest('#roulette-layer'))) {
          if (typeof Momo.UI.advanceRoulette === 'function') Momo.UI.advanceRoulette();
          else if (typeof Momo.UI.isRouletteStoppable === 'function' && Momo.UI.isRouletteStoppable()) Momo.UI.requestRouletteStop();
        }
        return;
      }

      if (typeof Momo.UI.isMessageOpen === 'function' && Momo.UI.isMessageOpen()) {
        if (!target || !target.closest || !target.closest('#message-window')) {
          Momo.UI.advanceMessage();
        }
        return;
      }

      if (Momo.UI.isCutinOpen()) {
        if (!target || !target.closest || !target.closest('#btn-cutin-next')) {
          if (typeof Momo.UI.triggerCutinAdvance === 'function') Momo.UI.triggerCutinAdvance();
          else Momo.UI.dismissCutin();
        }
        return;
      }

      if (Momo.UI.isModalOpen() || Momo.UI.activeScreen === 'online') return;
      if (target && target.closest && target.closest('#modal-layer')) return;

      if (Momo.UI.activeScreen === 'settlement' && typeof Momo.UI._settlementConfirm === 'function') {
        if (!target || !target.closest || !target.closest('#btn-settlement-next')) {
          Momo.UI._settlementConfirm();
        }
        return;
      }

      // Final results accept only the explicit title button or keyboard confirmation.
    });
  };

  AppController.prototype._bindHUDCallbacks = function () {
    var self = this;
    Momo.UI.bindHUDActions({
      onCommand: function (cmd) {
        if (self._commandBusy || Momo.UI.isModalOpen() || Momo.UI.isCutinOpen() || Momo.UI.isMessageOpen()) return;
        self._touchNetActivity();
        if (self._pendingHumanWaiter) {
          var w = self._pendingHumanWaiter;
          self._pendingHumanWaiter = null;
          w({ type: 'command', cmd: cmd });
        } else if (self._onlineMode && !self._isOnlineHost && self.engine) {
          self._handleGuestCommand(cmd);
        }
      },
      onOpenOther: function () {
        self._openOtherMenu();
      },
      onToggleMagnifier: function () {
        self.toggleMagnifier();
      },
      onToggleOverview: function () {
        self.toggleOverview();
      },
      onCancelMagnifier: function () {
        self.setMagnifier(false);
      },
      onConfirmMagnifier: function () {
        if (self.renderer) self.renderer.confirmSelection();
      },
      onExitOverview: function () {
        self.setOverview(false);
      },
      onToggleReachable: function () {
        if (!self.engine) return;
        var st = self.engine.getState();
        // サイコロ演出中や移動待機外での誤トグルを防止
        if (!st || st.phase !== 'moving' || st.pendingSteps <= 0 || Momo.UI._lastControlMode !== 'moving') {
          return;
        }
        self._reachableVisible = !self._reachableVisible;
        Momo.UI.setReachableActive(self._reachableVisible);
        if (!self._reachableVisible) {
          self._syncReachableOverlay(st.currentPlayerIdx, self._onlineMode && !self._isOnlineHost);
          Momo.UI.showToast('いけるかな表示をオフにしました');
        } else {
          self._syncReachableOverlay(st.currentPlayerIdx, self._onlineMode && !self._isOnlineHost);
          Momo.UI.showToast('到達できる駅・マスを候補リスト表示中！');
        }
      },
      onShortestStep: function () {
        if (!self.engine || Momo.UI._lastControlMode !== 'moving') return;
        self._shortestVisible = !self._shortestVisible;
        if (typeof Momo.UI.setShortestActive === 'function') {
          Momo.UI.setShortestActive(self._shortestVisible);
        }
        self._updateShortestPathOverlay();
        Momo.UI.showToast(self._shortestVisible ? '最短ルート表示をオンにしました' : '最短ルート表示をオフにしました');
      }
    });
  };

  // Selection is complete. Close the local route list and its mirror once,
  // before any step is sent. Never generate another list while following a path.
  AppController.prototype._finishRouteSelection = function () {
    if (!this._reachableVisible) return;
    this._reachableVisible = false;
    this._stopReachableMarkerLoop();
    Momo.UI.setReachableActive(false);
    if (this._onlineMode) this._emitNetSync('REACHABLE_MIRROR', { open: false, details: [] });
  };

  AppController.prototype._syncReachableOverlay = function (playerIdx, isGuest) {
    if (!this.engine) return;
    var self = this;
    var st = this.engine.getState();
    var p = st && st.players ? st.players[playerIdx] : null;
    if (!this._reachableVisible || !st || st.phase !== 'moving' || !p || st.pendingSteps <= 0) {
      this._stopReachableMarkerLoop();
      if (this.renderer) {
        this.renderer.clearReachableHighlights();
        if (typeof this.renderer.setReachableFocus === 'function') {
          this.renderer.setReachableFocus(false);
        }
      }
      if (typeof Momo.UI.hideReachablePanel === 'function') {
        Momo.UI.hideReachablePanel();
      }
      if (this._onlineMode && st && st.currentPlayerIdx === this._localSlotIdx) {
        this._emitNetSync('REACHABLE_MIRROR', { open: false, details: [] });
      }
      return;
    }

    var details = null;
    if (typeof this.engine.getReachableDetails === 'function') {
      details = this.engine.getReachableDetails(st.pendingSteps, playerIdx);
    } else {
      var reach = this.engine.getReachableDestinations(st.pendingSteps, playerIdx);
      var dists = this.engine.getDistances(st.goalNodeId);
      var byId = (Momo.MapData && Momo.MapData.byId) || {};
      details = (reach.reachableNodeIds || []).map(function (nid) {
        var nd = byId[nid] || {};
        return {
          nodeId: nid,
          name: nd.name || nid,
          type: nd.type || 'blue',
          isAirRoute: !!nd.isAirRoute,
          distToGoal: typeof dists[nid] === 'number' ? dists[nid] : 999,
          path: (reach.pathsByNodeId && reach.pathsByNodeId[nid]) || [],
          canBuyProperty: false,
          canMonopoly: false
        };
      }).sort(function (a, b) { return a.distToGoal - b.distToGoal; });
    }

    var nodeIds = [];
    var detailsMap = {};
    for (var i = 0; i < details.length; i++) {
      nodeIds.push(details[i].nodeId);
      detailsMap[details[i].nodeId] = details[i];
    }

    var pickDest = function (destId) {
      if (isGuest) self._handleGuestMoveInput({ kind: 'dest', nodeId: destId });
      else self._resolveMoveInput({ kind: 'dest', nodeId: destId });
    };

    if (this.renderer) {
      this.renderer.showReachableHighlights(nodeIds, pickDest, detailsMap);
      if (typeof this.renderer.setReachableFocus === 'function') {
        this.renderer.setReachableFocus(true, p.nodeId, nodeIds);
      }
    }

    var mapById = (Momo.MapData && Momo.MapData.byId) || {};
    var pColors = (Momo.Config && Momo.Config.PLAYER_COLORS) || [];
    var bHolder = (st.bomby && typeof st.bomby.holderIdx === 'number') ? st.bomby.holderIdx : -1;
    var ctxPlayers = [];
    for (var pi = 0; pi < (st.players || []).length; pi++) {
      var pl = st.players[pi];
      if (!pl) continue;
      var plNode = pl.nodeId ? mapById[pl.nodeId] : null;
      ctxPlayers.push({
        idx: pi,
        name: pl.name || ((pi + 1) + 'P'),
        color: (pColors[pi] && pColors[pi].hex) || '#1d7ff2',
        nodeId: pl.nodeId,
        nodeName: (plNode && plNode.name) || pl.nodeId || '',
        hasBomby: bHolder === pi
      });
    }
    var gNd = st.goalNodeId ? mapById[st.goalNodeId] : null;
    var gDist = this.engine.getPlayerGoalDistance ? this.engine.getPlayerGoalDistance(playerIdx) : null;

    if (typeof Momo.UI.showReachablePanel === 'function') {
      Momo.UI.showReachablePanel(details, {
        context: {
          activeIdx: playerIdx,
          players: ctxPlayers,
          goalNodeId: st.goalNodeId,
          goalName: (gNd && gNd.name) || st.goalNodeId || '',
          goalDist: gDist,
          onFocusNode: function (nid) {
            if (self.renderer && nid) self.renderer.setCameraFocus(nid, 1.0);
            self._updateReachableMarkersNow(playerIdx);
          },
          onResetFocus: function () {
            if (self.renderer && typeof self.renderer.setReachableFocus === 'function') {
              self.renderer.setReachableFocus(true, p.nodeId, nodeIds);
            }
            self._updateReachableMarkersNow(playerIdx);
          }
        },
        onHoverItem: function (item) {
          if (self.renderer && item && item.nodeId) {
            self.renderer.setCameraFocus(item.nodeId, 1.05);
          }
        },
        onPickItem: function (item) {
          if (item && item.nodeId) pickDest(item.nodeId);
        }
      });
    }
    this._startReachableMarkerLoop(playerIdx);
    if (this._onlineMode && playerIdx === this._localSlotIdx) {
      // Spectators render station labels, never a path for each possible destination.
      var preview = details.map(function (item) {
        return { nodeId: item.nodeId, name: item.name, type: item.type,
          isAirRoute: item.isAirRoute, distToGoal: item.distToGoal,
          canBuyProperty: item.canBuyProperty, canMonopoly: item.canMonopoly };
      });
      this._emitNetSync('REACHABLE_MIRROR', { open: true, details: preview });
    }
  };

  AppController.prototype._updateShortestPathOverlay = function () {
    if (!this.renderer || !this.engine) return;
    var st = this.engine.getState();
    if (!st || st.phase !== 'moving' || !this._shortestVisible) {
      if (typeof this.renderer.clearShortestPath === 'function') {
        this.renderer.clearShortestPath();
      }
      return;
    }
    var p = st.players[st.currentPlayerIdx];
    if (!p) return;
    if (typeof this.engine.getShortestPathToGoal === 'function' && typeof this.renderer.showShortestPath === 'function') {
      var sp = this.engine.getShortestPathToGoal(p.nodeId);
      if (Array.isArray(sp) && sp.length >= 2) {
        this.renderer.showShortestPath(sp);
      } else if (typeof this.renderer.clearShortestPath === 'function') {
        this.renderer.clearShortestPath();
      }
    }
  };

  AppController.prototype._resolveMoveInput = function (payload) {
    if (this._isAnimating) return;
    this._touchNetActivity();
    if (this._pendingMoveWaiter) {
      var w = this._pendingMoveWaiter;
      this._pendingMoveWaiter = null;
      w(payload);
    } else if (this._onlineMode && !this._isOnlineHost && !this._guestActionLock) {
      this._handleGuestMoveInput(payload);
    }
  };

  AppController.prototype._bindKeyboard = function () {
    var self = this;
    window.addEventListener('keydown', function (e) {
      var updateDialog = document.getElementById('update-banner');
      if (updateDialog && updateDialog.open) return;
      var activeEl = document.activeElement;
      if (e.target && e.target.closest && e.target.closest('#chat-drawer-wrap')) return;
      if (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' || activeEl.tagName === 'SELECT')) {
        return;
      }
      self._touchNetActivity();

      var key = e.key;
      var lower = key.toLowerCase();

      if (self._activeSkipContext && (key === ' ' || key === 'Enter') && !e.repeat) {
        self._castSkipVote(self._localSlotIdx);
      }

      if (typeof Momo.UI.isGoalNewsOpen === 'function' && Momo.UI.isGoalNewsOpen()) {
        if ((key === ' ' || key === 'Enter') && !e.repeat) {
          e.preventDefault();
          var gKeyDecided = !(Momo.UI._goalNewsState && !Momo.UI._goalNewsState.decided);
          if (self._activeSkipContext && !gKeyDecided) return;
          if (self._activeGoal16) self._resolveActiveGoal16(self._activeGoal16.goal16Id);
          else Momo.UI.dismissGoalNewsRoulette();
        }
        return;
      }

      if (Momo.UI._transformation) {
        if ((key === ' ' || key === 'Enter') && !e.repeat) {
          e.preventDefault();
          Momo.UI._transformation.skip();
        }
        return;
      }

      if (typeof Momo.UI.isRouletteOpen === 'function' && Momo.UI.isRouletteOpen()) {
        if ((key === 'Enter' || key === ' ' || key === 'Spacebar') && !e.repeat) {
          e.preventDefault();
          e.stopPropagation();
          if (typeof Momo.UI.advanceRoulette === 'function') {
            Momo.UI.advanceRoulette();
          } else if (typeof Momo.UI.isRouletteStoppable === 'function' && Momo.UI.isRouletteStoppable()) {
            Momo.UI.requestRouletteStop();
          }
        }
        return;
      }

      if (typeof Momo.UI.isMessageOpen === 'function' && Momo.UI.isMessageOpen()) {
        if ((key === 'Enter' || key === ' ') && !e.repeat) {
          e.preventDefault();
          if (typeof Momo.UI.advanceMessage === 'function') {
            Momo.UI.advanceMessage();
          }
        }
        return;
      }

      if (Momo.UI.isCutinOpen()) {
        if ((key === 'Enter' || key === ' ') && !e.repeat) {
          e.preventDefault();
          if (typeof Momo.UI.triggerCutinAdvance === 'function') Momo.UI.triggerCutinAdvance();
          else Momo.UI.dismissCutin();
        }
        return;
      }

      if (Momo.UI.isModalOpen()) {
        return;
      }

      var screen = Momo.UI.activeScreen;
      if (screen === 'title') {
        if (key === 'ArrowUp' || lower === 'w') {
          e.preventDefault();
          Momo.UI.moveTitleCursor(-1);
        } else if (key === 'ArrowDown' || lower === 's') {
          e.preventDefault();
          Momo.UI.moveTitleCursor(1);
        } else if (key === 'Enter' || key === ' ') {
          e.preventDefault();
          Momo.UI.activateTitleSelection();
        }
        return;
      }

      if (screen === 'setup') {
        if (key === 'Enter') {
          e.preventDefault();
          Momo.UI.confirmSetupStart();
        } else if (key === 'Escape' || key === 'Backspace') {
          e.preventDefault();
          self.showTitle();
        }
        return;
      }

      if (screen === 'settlement') {
        if ((key === 'Enter' || key === ' ') && typeof Momo.UI._settlementConfirm === 'function') {
          e.preventDefault();
          Momo.UI._settlementConfirm();
        }
        return;
      }

      if (screen === 'gameover') {
        if (e.repeat && (key === 'Enter' || key === ' ')) {
          e.preventDefault();
          return;
        }
        if ((key === 'Enter' || key === ' ') && typeof Momo.UI._gameoverConfirm === 'function') {
          e.preventDefault();
          Momo.UI._gameoverConfirm();
        }
        return;
      }

      if (screen !== 'game' || !self.engine) return;

      if (self._magnifierActive) {
        if (key === 'Escape' || key === 'Backspace' || lower === 'c') {
          e.preventDefault();
          self.setMagnifier(false);
        } else if (key === 'Enter' || key === ' ') {
          e.preventDefault();
          if (self.renderer) self.renderer.confirmSelection();
        } else if (key === 'ArrowUp' || lower === 'w') {
          e.preventDefault();
          if (self.renderer) self.renderer.moveCursor(0, -1);
        } else if (key === 'ArrowDown' || lower === 's') {
          e.preventDefault();
          if (self.renderer) self.renderer.moveCursor(0, 1);
        } else if (key === 'ArrowLeft' || lower === 'a') {
          e.preventDefault();
          if (self.renderer) self.renderer.moveCursor(-1, 0);
        } else if (key === 'ArrowRight' || lower === 'd') {
          e.preventDefault();
          if (self.renderer) self.renderer.moveCursor(1, 0);
        }
        return;
      }

      if (self._overviewActive) {
        if (key === 'Escape' || key === 'Backspace' || lower === 'm') {
          e.preventDefault();
          self.setOverview(false);
        } else if (key === 'ArrowUp' || lower === 'w') {
          e.preventDefault();
          Momo.UI.panOverview(0, -68);
        } else if (key === 'ArrowDown' || lower === 's') {
          e.preventDefault();
          Momo.UI.panOverview(0, 68);
        } else if (key === 'ArrowLeft' || lower === 'a') {
          e.preventDefault();
          Momo.UI.panOverview(-68, 0);
        } else if (key === 'ArrowRight' || lower === 'd') {
          e.preventDefault();
          Momo.UI.panOverview(68, 0);
        } else if (key === '+' || key === '=') {
          e.preventDefault();
          Momo.UI.zoomOverview(1.25);
        } else if (key === '-' || key === '_') {
          e.preventDefault();
          Momo.UI.zoomOverview(0.8);
        } else if (key === '0') {
          e.preventDefault();
          Momo.UI.resetOverviewView();
        }
        return;
      }

      if (lower === 'c') {
        e.preventDefault();
        self.toggleMagnifier();
        return;
      }
      if (lower === 'm') {
        e.preventDefault();
        self.toggleOverview();
        return;
      }
      if (lower === 'o') {
        e.preventDefault();
        self._openOtherMenu();
        return;
      }

      var st = self.engine.getState();
      if (st && st.phase === 'moving' && (self._pendingMoveWaiter || (self._onlineMode && !self._isOnlineHost && st.currentPlayerIdx === self._localSlotIdx))) {
        if (lower === 'z' || key === 'Backspace') {
          e.preventDefault();
          self._resolveMoveInput({ kind: 'undo' });
          return;
        }
        if (lower === 'r') {
          e.preventDefault();
          document.getElementById('move-btn-reachable').click();
          return;
        }
        if (lower === 'f') {
          e.preventDefault();
          var shBtn = document.getElementById('move-btn-shortest');
          if (shBtn) shBtn.click();
          return;
        }
        var dirX = 0;
        var dirZ = 0;
        if (key === 'ArrowUp' || lower === 'w') dirZ = -1;
        else if (key === 'ArrowDown' || lower === 's') dirZ = 1;
        else if (key === 'ArrowLeft' || lower === 'a') dirX = -1;
        else if (key === 'ArrowRight' || lower === 'd') dirX = 1;

        if (dirX !== 0 || dirZ !== 0) {
          e.preventDefault();
          var curP = st.players[st.currentPlayerIdx];
          var fromNode = Momo.MapData && Momo.MapData.byId ? Momo.MapData.byId[curP.nodeId] : null;
          var valid = self.engine.getStepNeighbors(st.currentPlayerIdx);
          var picked = pickNeighborByDirection(fromNode, valid, dirX, dirZ);
          if (picked) {
            self._resolveMoveInput({ kind: 'step', nodeId: picked, dirX: dirX, dirZ: dirZ });
          }
          return;
        }
      }

      if (self._pendingHumanWaiter || (self._onlineMode && !self._isOnlineHost && st && st.phase === 'idle' && st.currentPlayerIdx === self._localSlotIdx)) {
        if (key === 'ArrowUp' || lower === 'w') {
          e.preventDefault();
          Momo.UI.moveCommandCursor(-1);
        } else if (key === 'ArrowDown' || lower === 's') {
          e.preventDefault();
          Momo.UI.moveCommandCursor(1);
        } else if (key === 'Enter' || key === ' ') {
          e.preventDefault();
          var selectedCmd = Momo.UI.getSelectedCommand();
          if (self._pendingHumanWaiter) {
            var w = self._pendingHumanWaiter;
            self._pendingHumanWaiter = null;
            w({ type: 'command', cmd: selectedCmd });
          } else {
            self._handleGuestCommand(selectedCmd);
          }
        }
      }
    });
  };

  /* ---------------------------------------------------------
     Title / Setup / Online Entry
     --------------------------------------------------------- */
  AppController.prototype.showTitle = function () {
    var self = this;
    this._gameToken++;
    this._stopGuestWatchdog();
    this._cancelPendingWaiters();
    this._clearBoardOverlays();
    this._inEndTurnPersonalPhase = false;
    this._turnActorIdx = null;
    this._waitingRemoteSlot = -1;
    this._remoteCommandOpen = false;
    this._guestCommandTurn = null;
    this._guestOptimisticQueue = [];
    this._queuedGuestMoveInput = null;
    this._spectatorOverviewSynced = false;

    if (this.netAdapter) {
      this.netAdapter.disconnect();
      this.netAdapter = null;
    }
    if (Momo.Network && Momo.Network.RoomDirectory) {
      Momo.Network.RoomDirectory.stopAnnouncing();
    }
    this._onlineMode = false;
    this._isOnlineHost = false;
    this._localSlotIdx = 0;
    if (typeof Momo.UI.clearChatMessages === 'function') {
      Momo.UI.clearChatMessages();
    }

    if (this.renderer) {
      this.renderer.setOverviewMode(false);
      this.renderer.setMagnifierMode(false);
      if (typeof this.renderer.setOnlineMode === 'function') {
        this.renderer.setOnlineMode(false);
      }
      if (typeof this.renderer.setTitleShowcaseMode === 'function') {
        this.renderer.setTitleShowcaseMode(true);
      } else if (Momo.MapData && Momo.MapData.byId && Momo.MapData.byId.tokyo) {
        this.renderer.setCameraFocus('tokyo', 1.0);
      }
    }

    Momo.UI.showTitleScreen({
      onSelectSolo: function () {
        self.openSetup('solo');
      },
      onSelectParty: function () {
        self.openSetup('party');
      },
      onSelectOnline: function () {
        self.openOnlineLobby();
      },
      onContinue: function () {
        if (typeof Momo.UI.openLocalSaveSelectModal === 'function' &&
            Momo.Engine && typeof Momo.Engine.listLocalSaves === 'function' &&
            typeof Momo.Engine.loadLocalSlot === 'function') {
          Momo.UI.openLocalSaveSelectModal(Momo.Engine.listLocalSaves(), {
            onRename: function (slotIdx, newName) {
              if (typeof Momo.Engine.renameLocalSlot === 'function') {
                Momo.Engine.renameLocalSlot(slotIdx, newName);
              }
              return Momo.Engine.listLocalSaves();
            },
            onDelete: function (slotIdx) {
              if (typeof Momo.Engine.clearLocalSlot === 'function') {
                Momo.Engine.clearLocalSlot(slotIdx);
              }
              return Momo.Engine.listLocalSaves();
            }
          }).then(function (picked) {
            if (!picked || picked.action !== 'load' || typeof picked.slotIdx !== 'number') return;
            var slotData = Momo.Engine.loadLocalSlot(picked.slotIdx);
            if (!slotData || !slotData.state) {
              Momo.UI.showToast('セーブデータの読み込みに失敗しました');
              return;
            }
            var eng = new Momo.Engine();
            if (!eng.importState(slotData.state)) {
              Momo.UI.showToast('セーブデータの読み込みに失敗しました');
              return;
            }
            if (typeof eng.setActiveSaveSlot === 'function') {
              eng.setActiveSaveSlot(picked.slotIdx);
            }
            self.engine = eng;
            self._onlineMode = false;
            self.startLoadedGame();
          });
          return;
        }
        var loaded = Momo.Engine && typeof Momo.Engine.loadGame === 'function' ? Momo.Engine.loadGame() : null;
        if (!loaded) {
          Momo.UI.showToast('セーブデータの読み込みに失敗しました');
          return;
        }
        self.engine = loaded;
        self._onlineMode = false;
        self.startLoadedGame();
      },
      onQualityChange: function (qualityKey) {
        if (self.renderer && typeof self.renderer.setQuality === 'function') {
          self.renderer.setQuality(qualityKey);
        }
      }
    });
    if (Momo.Updater && typeof Momo.Updater.notifyTitleShown === 'function') {
      Momo.Updater.notifyTitleShown();
    }
    this._refreshOnlineResumeUI({ allowPopup: true });
  };

  AppController.prototype._saveOnlineSession = function () {
    if (!this._onlineMode || !this._isOnlineHost || !this.engine) return;
    var passStr = this._onlinePassphrase || (this.netAdapter && typeof this.netAdapter.getLobbyInfo === 'function' && this.netAdapter.getLobbyInfo().roomId) || 'online';
    try {
      var st = this.engine.exportState();
      if (!st || st.phase === 'game_over') return;
      if (!this._onlineSaveId) this._onlineSaveId = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
      var payload = {
        saveId: this._onlineSaveId,
        passphrase: passStr,
        hostName: this._onlineHostName || (st.players && st.players[this._localSlotIdx] ? st.players[this._localSlotIdx].name : 'ホスト社長'),
        hostSlotIdx: this._localSlotIdx,
        state: st,
        savedAt: Date.now()
      };
      if (Momo.Network && typeof Momo.Network.saveOnlineSlot === 'function') {
        var slotIdx = (typeof this._activeOnlineSaveSlotIdx === 'number' && this._activeOnlineSaveSlotIdx >= 0 && this._activeOnlineSaveSlotIdx < 5)
          ? this._activeOnlineSaveSlotIdx
          : 0;
        Momo.Network.saveOnlineSlot(slotIdx, payload);
      }
      if (typeof localStorage !== 'undefined' && localStorage) {
        localStorage.setItem(ONLINE_SAVE_KEY, JSON.stringify(payload));
      }
      this._broadcastEvent({ type: 'ONLINE_AUTOSAVE', save: payload });
    } catch (e) {}
  };

  AppController.prototype._storeGuestOnlineSave = function (save) {
    var net = Momo.Network;
    if (!this._onlineMode || this._isOnlineHost || !net || !save || !save.passphrase ||
        !save.state || !Array.isArray(save.state.players) || !Number.isFinite(save.savedAt)) return;
    if (typeof save.saveId !== 'string' || !save.saveId) return;
    var slots = net.listOnlineSaves();
    var match = slots.find(function (slot) { return slot.data && slot.data.saveId === save.saveId; });
    var selected = match || slots.find(function (slot) { return slot.empty; });
    if (!selected) {
      var rolling = slots.filter(function (slot) { return slot.data && slot.data.guestAutosave; });
      selected = rolling.sort(function (a, b) { return a.savedAt - b.savedAt; })[0];
    }
    if (!selected || (match && match.savedAt >= save.savedAt)) return;
    net.saveOnlineSlot(selected.slotIdx, Object.assign({}, save, { guestAutosave: true }),
      match ? undefined : '対戦「' + save.passphrase + '」');
  };

  AppController.prototype._loadOnlineSession = function (slotIdxOpt) {
    try {
      if (Momo.Network && typeof Momo.Network.listOnlineSaves === 'function') {
        if (typeof slotIdxOpt === 'number' && typeof Momo.Network.getOnlineSaveSlot === 'function') {
          var one = Momo.Network.getOnlineSaveSlot(slotIdxOpt);
          if (one && !one.empty && one.data) return one.data;
        }
        var all = Momo.Network.listOnlineSaves();
        var best = null;
        for (var i = 0; i < all.length; i++) {
          var s = all[i];
          if (!s || s.empty || !s.data) continue;
          if (!best || (s.savedAt || 0) > (best.savedAt || 0)) best = s;
        }
        if (best && best.data) return best.data;
      }
      if (typeof localStorage === 'undefined' || !localStorage) return null;
      var raw = localStorage.getItem(ONLINE_SAVE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || !parsed.passphrase || !parsed.state || !Array.isArray(parsed.state.players)) return null;
      return parsed;
    } catch (e) {
      return null;
    }
  };

  AppController.prototype._pickBestOnlineSaveSlot = function () {
    if (!Momo.Network || typeof Momo.Network.listOnlineSaves !== 'function') return null;
    var all = Momo.Network.listOnlineSaves();
    var best = null;
    for (var i = 0; i < all.length; i++) {
      var s = all[i];
      if (!s || s.empty || !s.data) continue;
      if (!best || (s.savedAt || 0) > (best.savedAt || 0)) best = s;
    }
    return best;
  };

  AppController.prototype._clearOnlineSession = function () {
    try {
      if (typeof localStorage !== 'undefined' && localStorage) {
        localStorage.removeItem(ONLINE_SAVE_KEY);
      }
    } catch (e) {}
  };

  AppController.prototype._refreshOnlineResumeUI = function (opts) {
    var allowPopup = !!(opts && opts.allowPopup);
    var self = this;
    var bestSlot = this._pickBestOnlineSaveSlot();
    var saved = bestSlot ? bestSlot.data : this._loadOnlineSession();
    if (typeof Momo.UI.setOnlineContinueAvailable === 'function') {
      if (saved && saved.state) {
        var summary = bestSlot
          ? (bestSlot.name + '（' + bestSlot.summary + '）')
          : ('合言葉「' + saved.passphrase + '」 ' + (saved.state.currentYear || 1) + '年目' + (saved.state.currentMonth || 4) + '月（' + saved.state.players.length + '人）');
        Momo.UI.setOnlineContinueAvailable(true, summary, function () {
          self._openOnlineContinueLobby(bestSlot);
        });
      } else {
        Momo.UI.setOnlineContinueAvailable(false, '', null);
      }
    }
    var tabRejoin = (Momo.Network && typeof Momo.Network.getSavedRejoinInfo === 'function')
      ? Momo.Network.getSavedRejoinInfo({ tabOnly: true })
      : null;
    var anyRejoin = (Momo.Network && typeof Momo.Network.getSavedRejoinInfo === 'function')
      ? Momo.Network.getSavedRejoinInfo()
      : null;
    var rejoinInfo = tabRejoin || anyRejoin;
    if (typeof Momo.UI.renderOnlineRejoinBanner === 'function') {
      if (rejoinInfo && rejoinInfo.passphrase && (rejoinInfo.interrupted || !!tabRejoin)) {
        Momo.UI.renderOnlineRejoinBanner(rejoinInfo, function (rj) {
          self._rejoinOnlineRoom(rj);
        }, function () {
          if (Momo.Network && typeof Momo.Network.clearSavedRejoinInfo === 'function') {
            Momo.Network.clearSavedRejoinInfo();
          }
          self._refreshOnlineResumeUI();
        });
      } else {
        Momo.UI.renderOnlineRejoinBanner(null);
      }
    }
    var inRoom = !!(this._onlineMode || (this.netAdapter && this.netAdapter.getLobbyInfo && this.netAdapter.getLobbyInfo().connected));
    if (allowPopup && !inRoom && !this._rejoinPopupPrompted && rejoinInfo && rejoinInfo.passphrase && rejoinInfo.inGame && (rejoinInfo.interrupted || !!tabRejoin)) {
      if (typeof Momo.UI.showOnlineRejoinPopup === 'function') {
        this._rejoinPopupPrompted = true;
        Momo.UI.showOnlineRejoinPopup(rejoinInfo, function (rj) {
          self._rejoinOnlineRoom(rj);
        }, function () {
          if (Momo.Network && typeof Momo.Network.clearSavedRejoinInfo === 'function') {
            Momo.Network.clearSavedRejoinInfo();
          }
          self._refreshOnlineResumeUI();
        });
      }
    }
  };

  AppController.prototype._openOnlineContinueLobby = function (initialSlotOpt) {
    this.openOnlineLobby({ autoStartContinue: true, initialSaveSlot: initialSlotOpt || null });
  };

  AppController.prototype._resumeOnlineAsHost = function (saved) {
    if (!saved || !saved.passphrase || !saved.state) return;
    var self = this;
    this._onlinePassphrase = saved.passphrase;
    this._onlineSaveId = saved.saveId || '';
    this._onlineHostName = saved.hostName || 'ホスト社長';
    this.openOnlineLobby();
    var adapter = Momo.Network.createAdapter('auto');
    this.netAdapter = adapter;
    this._isOnlineHost = true;
    Momo.UI.updateOnlineLobby({ statusText: '前回のオンライン対局を再開中…', connecting: true });
    Promise.resolve(adapter.createRoom(saved.passphrase, this._onlineHostName, function (evt) {
      if (self._onlineNetEventHandler) self._onlineNetEventHandler(evt);
    })).then(function (res) {
      if (!res || !res.ok || self.netAdapter !== adapter) {
        Momo.UI.showToast((res && res.error) || 'オンライン再開に失敗しました');
        return;
      }
      self.engine = new Momo.Engine();
      self.engine.importState(saved.state);
      var st = self.engine.getState();
      if (st) {
        if (st.phase !== 'settlement' && st.phase !== 'game_over') {
          st.phase = 'idle';
          st.pendingSteps = 0;
          st.stepHistory = [];
        }
        st.isOnline = true;
        var hostSlot = typeof saved.hostSlotIdx === 'number' ? saved.hostSlotIdx : 0;
        if (hostSlot < 0 || hostSlot >= st.players.length) hostSlot = 0;
        self._localSlotIdx = hostSlot;
        for (var i = 0; i < st.players.length; i++) {
          if (i === hostSlot) {
            st.players[i].isHuman = true;
            st.players[i].isCPU = false;
          } else {
            // Guests will reclaim their human slot on rejoin; until then CPU keeps game moving
            st.players[i].isHuman = false;
            st.players[i].isCPU = true;
            if (!st.players[i].cpuType) st.players[i].cpuType = 'akaoni';
          }
        }
        if (typeof adapter.remapSlots === 'function') {
          adapter.remapSlots({}, hostSlot);
        }
        if (typeof adapter.setAllowResumeTakeover === 'function') {
          adapter.setAllowResumeTakeover(true);
        }
        if (typeof adapter.setMaxPlayers === 'function') {
          adapter.setMaxPlayers(st.players.length);
        }
      }
      self._onlineMode = true;
      self._isOnlineHost = true;
      Momo.UI.closeOnlineModal(false);
      if (typeof Momo.UI.hideOnlineRejoinPopup === 'function') {
        Momo.UI.hideOnlineRejoinPopup();
      }
      self._onlineContinueState = null;
      adapter.startGame({ config: { resumed: true }, state: self.engine.exportState() });
      Momo.UI.showToast('合言葉「' + saved.passphrase + '」でオンライン対局を再開しました！他プレイヤーは再参加できます');
      self.startLoadedGame();
    });
  };

  AppController.prototype._rejoinOnlineRoom = function (info) {
    if (!info || !info.passphrase) return;
    if (typeof Momo.UI.hideOnlineRejoinPopup === 'function') {
      Momo.UI.hideOnlineRejoinPopup();
    }
    if (info.isHost) {
      var saved = this._loadOnlineSession();
      if (saved && saved.passphrase === info.passphrase) {
        this._resumeOnlineAsHost(saved);
        return;
      }
    }
    var self = this;
    this.openOnlineLobby();
    var adapter = Momo.Network.createAdapter('auto');
    this.netAdapter = adapter;
    this._isOnlineHost = false;
    Momo.UI.updateOnlineLobby({ statusText: '前回の部屋「' + info.passphrase + '」へ再接続中…', connecting: true });
    Promise.resolve(adapter.joinRoom(info.passphrase, info.playerName || 'ゲスト社長', function (evt) {
      if (self._onlineNetEventHandler) self._onlineNetEventHandler(evt);
    }, {
      isRejoin: true,
      resumeTicket: info.resumeTicket || '',
      clientId: info.clientId || ''
    })).then(function (res) {
      if (!res || !res.ok) {
        Momo.UI.showToast((res && res.error) || '再参加に失敗しました（ホストが部屋を開いているか確認してください）');
      }
    });
  };

  AppController.prototype._beginSkipVote = function (onAllSkipped) {
    if (!this.engine) return;
    var st = this.engine.getState();
    var players = (st && Array.isArray(st.players)) ? st.players : [];
    if (!players.length) return;
    var skipId = 'sk_' + (++this._skipSeq);
    var votes = {};
    var humanCount = 0;
    for (var i = 0; i < players.length; i++) {
      var isCpuP = !players[i] || !players[i].isHuman || !!players[i].isCPU;
      votes[i] = isCpuP;
      if (!isCpuP) humanCount++;
    }
    this._activeSkipContext = {
      skipId: skipId,
      votes: votes,
      onAllSkipped: typeof onAllSkipped === 'function' ? onAllSkipped : null
    };
    if (typeof Momo.UI.renderSkipVoteHud === 'function') {
      Momo.UI.renderSkipVoteHud(players, votes);
    }
    if (this._onlineMode && this._isOnlineHost) {
      this._broadcastEvent({ type: 'SKIP_STATE', skipId: skipId, votes: votes });
    }
    if (humanCount === 0 && this._activeSkipContext && this._activeSkipContext.onAllSkipped) {
      var cb0 = this._activeSkipContext.onAllSkipped;
      this._endSkipVote();
      cb0();
    }
  };

  AppController.prototype._castSkipVote = function (slotIdx) {
    var ctx = this._activeSkipContext;
    if (!ctx || !this.engine) return;
    if (this._onlineMode && !this._isOnlineHost) {
      if (typeof this._localSlotIdx !== 'number' || this._localSlotIdx < 0) return;
      if (!ctx.votes[this._localSlotIdx]) {
        ctx.votes[this._localSlotIdx] = true;
        if (typeof Momo.UI.renderSkipVoteHud === 'function') {
          Momo.UI.renderSkipVoteHud(this.engine.getState().players || [], ctx.votes);
        }
        if (this.netAdapter && typeof this.netAdapter.sendAction === 'function') {
          this.netAdapter.sendAction({ type: 'SKIP_VOTE', skipId: ctx.skipId });
        }
      }
      return;
    }
    var sIdx = typeof slotIdx === 'number' ? slotIdx : this._localSlotIdx;
    if (typeof sIdx !== 'number' || sIdx < 0) return;
    ctx.votes[sIdx] = true;
    this._reevaluateSkipVote();
  };

  AppController.prototype._reevaluateSkipVote = function () {
    var ctx = this._activeSkipContext;
    if (!ctx || !this.engine) return;
    if (this._onlineMode && !this._isOnlineHost) return;
    var players = this.engine.getState().players || [];
    var allAgreed = true;
    for (var i = 0; i < players.length; i++) {
      var isCpuP = !players[i] || !players[i].isHuman || !!players[i].isCPU;
      if (isCpuP) ctx.votes[i] = true;
      if (!ctx.votes[i]) allAgreed = false;
    }
    if (typeof Momo.UI.renderSkipVoteHud === 'function') {
      Momo.UI.renderSkipVoteHud(players, ctx.votes);
    }
    if (this._onlineMode && this._isOnlineHost) {
      this._broadcastEvent({ type: 'SKIP_STATE', skipId: ctx.skipId, votes: ctx.votes });
    }
    if (allAgreed) {
      var cb = ctx.onAllSkipped;
      this._endSkipVote();
      if (typeof cb === 'function') cb();
    }
  };

  AppController.prototype._endSkipVote = function () {
    if (!this._activeSkipContext) return;
    this._activeSkipContext = null;
    if (typeof Momo.UI.hideSkipVoteHud === 'function') {
      Momo.UI.hideSkipVoteHud();
    }
    if (this._onlineMode && this._isOnlineHost) {
      this._broadcastEvent({ type: 'SKIP_END' });
    }
  };

  AppController.prototype._showChatBubble = function (slotIdx, text) {
    if (!this.renderer || typeof this.renderer.showMapChatBubble !== 'function' || !text) return;
    var colors = (Momo.Config && Momo.Config.PLAYER_COLORS) || [];
    var cObj = colors[slotIdx] || colors[0];
    var hex = (cObj && cObj.hex) || '#e63946';
    try {
      this.renderer.showMapChatBubble(slotIdx, String(text), hex);
    } catch (e) {}
  };

  AppController.prototype.openSetup = function (presetKind) {
    var self = this;
    Momo.UI.showSetupScreen(presetKind, {
      onBack: function () {
        self.showTitle();
      },
      onStart: function (setupConfig) {
        self.engine = new Momo.Engine();
        var slotIdx = (setupConfig && typeof setupConfig.saveSlotIdx !== 'undefined')
          ? Math.max(0, Math.min(4, parseInt(setupConfig.saveSlotIdx, 10) || 0))
          : 0;
        if (typeof self.engine.setActiveSaveSlot === 'function') {
          self.engine.setActiveSaveSlot(slotIdx);
        }
        self.engine.initNewGame(setupConfig);
        if (typeof self.engine.setActiveSaveSlot === 'function') {
          self.engine.setActiveSaveSlot(slotIdx);
        }
        self.engine.saveGame();
        self._onlineMode = false;
        self.startLoadedGame();
      }
    });
  };

  AppController.prototype.openOnlineLobby = function (lobbyOpts) {
    var self = this;
    var lOpts = (lobbyOpts && typeof lobbyOpts === 'object') ? lobbyOpts : {};
    if (this.netAdapter) {
      this.netAdapter.disconnect();
      this.netAdapter = null;
    }
    if (Momo.Network && Momo.Network.RoomDirectory) {
      Momo.Network.RoomDirectory.stopAnnouncing();
    }
    if (typeof Momo.UI.clearChatMessages === 'function') {
      Momo.UI.clearChatMessages();
    }
    this._onlineContinueState = null;

    var roomPublic = true;
    var roomPassphrase = '';
    var roomHostName = '';
    var announcedRoomId = '';
    var lastVersionChecked = '';

    function stopDirectory() {
      if (Momo.Network && Momo.Network.RoomDirectory) {
        Momo.Network.RoomDirectory.stopAnnouncing(announcedRoomId);
      }
      announcedRoomId = '';
    }

    function getMyLobbyPeerId() {
      if (!self.netAdapter || typeof self.netAdapter.getLobbyInfo !== 'function') return '';
      return String(self.netAdapter.getLobbyInfo().peerId || '');
    }

    function getMyLobbyName() {
      var uiSt = (Momo.UI && Momo.UI._onlineState) || {};
      var fallback = self._isOnlineHost ? (roomHostName || 'ホスト社長') : 'ゲスト社長';
      return String(uiSt.playerName || fallback).trim() || fallback;
    }

    function buildContinueSlotsFromSave(saveData) {
      var players = (saveData && saveData.state && Array.isArray(saveData.state.players)) ? saveData.state.players : [];
      var colors = (Momo.Config && Momo.Config.PLAYER_COLORS) || [];
      var out = [];
      for (var i = 0; i < players.length; i++) {
        var p = players[i] || {};
        var col = colors[i % colors.length] || { hex: '#1d7ff2' };
        out.push({
          idx: i,
          name: String(p.name || ((i + 1) + 'P社長')),
          money: typeof p.money === 'number' ? p.money : 0,
          colorHex: col.hex,
          claimType: 'none',
          claimedByPeerId: '',
          claimedByName: ''
        });
      }
      return out;
    }

    function canStartContinueState(cs) {
      if (!cs || !cs.continueMode || !cs.saveData || !cs.saveData.state || !Array.isArray(cs.slots) || cs.slots.length === 0) {
        return false;
      }
      for (var i = 0; i < cs.slots.length; i++) {
        var s = cs.slots[i];
        if (!s || (s.claimType !== 'human' && s.claimType !== 'cpu')) return false;
      }
      return true;
    }

    function findClaimedSlotIdx(slots, peerId) {
      if (!Array.isArray(slots) || !peerId) return -1;
      for (var i = 0; i < slots.length; i++) {
        if (slots[i] && slots[i].claimType === 'human' && slots[i].claimedByPeerId === peerId) {
          return slots[i].idx;
        }
      }
      return -1;
    }

    function syncContinueState() {
      var cs = self._onlineContinueState;
      if (!cs || !cs.continueMode) return;
      var myPid = getMyLobbyPeerId();
      var canStart = canStartContinueState(cs);
      Momo.UI.updateOnlineLobby({
        continueMode: true,
        continueSlots: cs.slots.slice(),
        continueSaveMeta: cs.saveMeta ? Object.assign({}, cs.saveMeta) : null,
        continueCanStart: canStart,
        myClaimedSlotIdx: findClaimedSlotIdx(cs.slots, myPid),
        myPeerId: myPid
      });
      if (self._isOnlineHost && self.netAdapter && typeof self.netAdapter.broadcastEvent === 'function') {
        self.netAdapter.broadcastEvent({
          type: 'ONLINE_CONTINUE_STATE',
          continueMode: true,
          continueSlots: cs.slots,
          continueSaveMeta: cs.saveMeta,
          continueCanStart: canStart
        });
      }
    }

    function adoptContinueSave(saveData, metaObj) {
      if (!saveData || !saveData.state || !Array.isArray(saveData.state.players)) return false;
      var stSave = saveData.state;
      var slots = buildContinueSlotsFromSave(saveData);
      var saveMode = stSave.mode === 'classic' ? 'classic' : 'battle3';
      var saveYears = parseInt(stSave.totalYears, 10) || (saveMode === 'battle3' ? 3 : 10);
      var saveYear = parseInt(stSave.currentYear, 10) || 1;
      var saveMonth = parseInt(stSave.currentMonth, 10) || 4;
      var defaultSummary = saveYear + '年目' + saveMonth + '月・' + slots.length + '人';
      var m = metaObj || {};
      self._onlineContinueState = {
        continueMode: true,
        saveData: saveData,
        saveMeta: {
          name: String(m.name || saveData.slotName || (saveData.passphrase ? ('合言葉「' + saveData.passphrase + '」') : 'オンラインセーブ')),
          summary: String(m.summary || defaultSummary),
          selectedByName: String(m.selectedByName || getMyLobbyName()),
          slotIdx: typeof m.slotIdx === 'number' ? m.slotIdx : 0,
          ownerPeerId: String(m.ownerPeerId || getMyLobbyPeerId())
        },
        slots: slots
      };
      if (self._isOnlineHost && self.netAdapter && typeof self.netAdapter.setMaxPlayers === 'function') {
        self.netAdapter.setMaxPlayers(slots.length || 4);
      }
      if (self._isOnlineHost && roomPublic && announcedRoomId && Momo.Network && Momo.Network.RoomDirectory) {
        Momo.Network.RoomDirectory.updateAnnouncement({
          roomId: announcedRoomId,
          mode: saveMode,
          years: saveMode === 'battle3' ? 3 : saveYears,
          maxPlayers: Math.max(2, Math.min(getMaxPlayers(), slots.length || 4))
        });
      }
      syncContinueState();
      return true;
    }

    function applyContinueClaim(peerId, peerName, slotIdx) {
      var cs = self._onlineContinueState;
      if (!cs || !cs.continueMode || !Array.isArray(cs.slots)) return;
      var target = null;
      for (var i = 0; i < cs.slots.length; i++) {
        if (cs.slots[i] && cs.slots[i].idx === slotIdx) { target = cs.slots[i]; break; }
      }
      if (!target) return;
      if (target.claimType === 'human' && target.claimedByPeerId && target.claimedByPeerId !== peerId) return;
      for (var j = 0; j < cs.slots.length; j++) {
        var s = cs.slots[j];
        if (s && s.claimType === 'human' && s.claimedByPeerId === peerId && s.idx !== slotIdx) {
          s.claimType = 'none';
          s.claimedByPeerId = '';
          s.claimedByName = '';
        }
      }
      target.claimType = 'human';
      target.claimedByPeerId = peerId;
      target.claimedByName = String(peerName || 'プレイヤー');
      syncContinueState();
    }

    function applyContinueUnclaim(peerId, slotIdx, allowHostOverride) {
      var cs = self._onlineContinueState;
      if (!cs || !cs.continueMode || !Array.isArray(cs.slots)) return;
      for (var i = 0; i < cs.slots.length; i++) {
        var s = cs.slots[i];
        if (s && s.idx === slotIdx && s.claimType === 'human') {
          if (s.claimedByPeerId === peerId || allowHostOverride) {
            s.claimType = 'none';
            s.claimedByPeerId = '';
            s.claimedByName = '';
            syncContinueState();
          }
          break;
        }
      }
    }

    function applyContinueSetCpu(peerId, slotIdx, allowHostOverride) {
      var cs = self._onlineContinueState;
      if (!cs || !cs.continueMode || !Array.isArray(cs.slots)) return;
      for (var i = 0; i < cs.slots.length; i++) {
        var s = cs.slots[i];
        if (s && s.idx === slotIdx) {
          if (s.claimType === 'human' && s.claimedByPeerId !== peerId && !allowHostOverride) return;
          s.claimType = 'cpu';
          s.claimedByPeerId = '';
          s.claimedByName = '';
          syncContinueState();
          break;
        }
      }
    }

    function startContinueHost(initialSlotOpt) {
      if (connectionPending || (self.netAdapter && self.netAdapter.getLobbyInfo().connected)) return;
      var pickedSlot = initialSlotOpt || self._pickBestOnlineSaveSlot();
      var saveData = pickedSlot && pickedSlot.data ? pickedSlot.data : self._loadOnlineSession();
      if (!saveData || !saveData.state || !Array.isArray(saveData.state.players)) {
        Momo.UI.showToast('オンラインつづきからのセーブデータが見つかりません');
        return;
      }
      var uiSt = (Momo.UI && Momo.UI._onlineState) || {};
      var pass = String(uiSt.passphrase || saveData.passphrase || ('もも' + (1000 + Math.floor(Math.random() * 9000)))).trim();
      var hostName = String(uiSt.playerName || saveData.hostName || 'ホスト社長').trim() || 'ホスト社長';
      self._activeOnlineSaveSlotIdx = (pickedSlot && typeof pickedSlot.slotIdx === 'number') ? pickedSlot.slotIdx : 0;
      stopDirectory();
      roomPassphrase = pass;
      roomHostName = hostName;
      self._onlinePassphrase = roomPassphrase;
      self._onlineHostName = roomHostName;
      roomPublic = (uiSt.isPublic !== false);
      self.netAdapter = Momo.Network.createAdapter('auto');
      self._isOnlineHost = true;
      connectionPending = true;
      var saveMode = saveData.state.mode === 'classic' ? 'classic' : 'battle3';
      var saveYears = parseInt(saveData.state.totalYears, 10) || (saveMode === 'battle3' ? 3 : 10);
      var saveCount = Math.max(2, Math.min(getMaxPlayers(), saveData.state.players.length || 4));
      Momo.UI.updateOnlineLobby({
        passphrase: pass,
        playerName: hostName,
        mode: saveMode,
        years: saveYears,
        playerCount: saveCount,
        statusText: '「つづきから」ルームを作成中…',
        connecting: true
      });
      var adapter = self.netAdapter;
      Promise.resolve(adapter.createRoom(roomPassphrase, roomHostName, onNetEvent)).then(function (res) {
        if (!res || !res.ok || self.netAdapter !== adapter) return;
        adoptContinueSave(saveData, {
          name: pickedSlot ? pickedSlot.name : (saveData.slotName || ('合言葉「' + pass + '」')),
          summary: pickedSlot ? pickedSlot.summary : ((saveData.state.currentYear || 1) + '年目' + (saveData.state.currentMonth || 4) + '月・' + saveCount + '人'),
          selectedByName: hostName,
          slotIdx: self._activeOnlineSaveSlotIdx,
          ownerPeerId: res.peerId || getMyLobbyPeerId()
        });
        Momo.UI.updateOnlineLobby({
          statusText: '「つづきから」ロビー準備完了！各社長で「参加する」または「CPUにする」を選んでください。'
        });
      }).finally(function () {
        if (self.netAdapter !== adapter) return;
        connectionPending = false;
        Momo.UI.updateOnlineLobby({ connecting: false });
      });
    }

    function maybeCheckPeerVersion(evt) {
      var upd = Momo.Updater;
      if (!evt || !upd || typeof upd.compareVersions !== 'function' || typeof upd.checkForUpdate !== 'function') return;
      var candidates = [];
      if (evt.appVersion) candidates.push(String(evt.appVersion));
      if (evt.member && evt.member.appVersion) candidates.push(String(evt.member.appVersion));
      if (Array.isArray(evt.members)) {
        for (var i = 0; i < evt.members.length; i++) {
          if (evt.members[i] && evt.members[i].appVersion) {
            candidates.push(String(evt.members[i].appVersion));
          }
        }
      }
      var localVer = upd.CURRENT_VERSION || '';
      for (var c = 0; c < candidates.length; c++) {
        var pv = candidates[c];
        if (pv && pv !== lastVersionChecked && upd.compareVersions(pv, localVer) > 0) {
          lastVersionChecked = pv;
          upd.checkForUpdate({ force: true });
          break;
        }
      }
    }

    function countLobbyMembers(members) {
      if (!Array.isArray(members) || !members.length) return 1;
      var count = 0;
      for (var i = 0; i < members.length; i++) {
        if (members[i] && members[i].connected !== false) count++;
      }
      return Math.max(1, count);
    }

    function getMemberNameByPeerId(peerId, fallbackName) {
      if (!self.netAdapter || typeof self.netAdapter.getLobbyInfo !== 'function') return fallbackName || 'ゲスト';
      var list = self.netAdapter.getLobbyInfo().members || [];
      for (var i = 0; i < list.length; i++) {
        if (list[i] && list[i].peerId === peerId) return list[i].name || fallbackName || 'ゲスト';
      }
      return fallbackName || 'ゲスト';
    }

    function onNetEvent(evt) {
      if (!evt) return;
      if (evt.type === 'room_created') {
        announcedRoomId = evt.roomId || '';
        var uiSt = (Momo.UI && Momo.UI._onlineState) || {};
        var mode = uiSt.mode === 'classic' ? 'classic' : 'battle3';
        var csNow = self._onlineContinueState;
        var annMaxP = (csNow && csNow.continueMode && Array.isArray(csNow.slots) && csNow.slots.length >= 2)
          ? Math.max(2, Math.min(getMaxPlayers(), csNow.slots.length))
          : Math.max(2, Math.min(getMaxPlayers(), parseInt(uiSt.playerCount, 10) || 4));
        if (self.netAdapter && typeof self.netAdapter.setMaxPlayers === 'function') {
          self.netAdapter.setMaxPlayers(annMaxP);
        }
        var createdTransport = (self.netAdapter && typeof self.netAdapter.getTransportLabel === 'function')
          ? self.netAdapter.getTransportLabel()
          : '';
        Momo.UI.updateOnlineLobby({
          connected: true,
          isHost: true,
          members: evt.members || [],
          myPeerId: evt.peerId || '',
          transportLabel: createdTransport,
          statusText: 'ルームを作成しました！同じ合言葉を友達に教えるか公開リストから参加できます。'
        });
        if (roomPublic && announcedRoomId && Momo.Network && Momo.Network.RoomDirectory) {
          Momo.Network.RoomDirectory.announceRoom({
            roomId: announcedRoomId,
            passphrase: roomPassphrase,
            hostName: roomHostName,
            memberCount: countLobbyMembers(evt.members),
            maxPlayers: annMaxP,
            mode: mode,
            years: mode === 'battle3' ? 3 : (uiSt.years || 10),
            started: false
          });
        }
      } else if (evt.type === 'joined') {
        maybeCheckPeerVersion(evt);
        var joinedTransport = (self.netAdapter && typeof self.netAdapter.getTransportLabel === 'function')
          ? self.netAdapter.getTransportLabel()
          : '';
        var joinedPatch = {
          connected: true,
          isHost: false,
          members: evt.members || [],
          myPeerId: evt.peerId || '',
          transportLabel: joinedTransport,
          statusText: '入室しました！ホストがゲームを開始するのを待っています…'
        };
        if (evt.assignedName) joinedPatch.playerName = evt.assignedName;
        Momo.UI.updateOnlineLobby(joinedPatch);
      } else if (evt.type === 'lobby_update' || evt.type === 'member_joined' || evt.type === 'member_left') {
        maybeCheckPeerVersion(evt);
        Momo.UI.updateOnlineLobby({ members: evt.members || [] });
        if (self._isOnlineHost && roomPublic && announcedRoomId && Momo.Network && Momo.Network.RoomDirectory) {
          var uiStUpd = (Momo.UI && Momo.UI._onlineState) || {};
          var csUpd = self._onlineContinueState;
          var updMaxP = (csUpd && csUpd.continueMode && Array.isArray(csUpd.slots) && csUpd.slots.length >= 2)
            ? Math.max(2, Math.min(getMaxPlayers(), csUpd.slots.length))
            : Math.max(2, Math.min(getMaxPlayers(), parseInt(uiStUpd.playerCount, 10) || 4));
          Momo.Network.RoomDirectory.updateAnnouncement({
            roomId: announcedRoomId,
            memberCount: countLobbyMembers(evt.members),
            maxPlayers: updMaxP
          });
        }
        if (self._isOnlineHost && self._onlineContinueState && self._onlineContinueState.continueMode && !self.activeGameRunning()) {
          if (evt.type === 'member_left' && evt.member && evt.member.peerId) {
            var slotsCont = self._onlineContinueState.slots || [];
            var changedCont = false;
            for (var sc = 0; sc < slotsCont.length; sc++) {
              if (slotsCont[sc] && slotsCont[sc].claimType === 'human' && slotsCont[sc].claimedByPeerId === evt.member.peerId) {
                slotsCont[sc].claimType = 'none';
                slotsCont[sc].claimedByPeerId = '';
                slotsCont[sc].claimedByName = '';
                changedCont = true;
              }
            }
            if (changedCont || evt.type === 'member_left') syncContinueState();
          } else {
            syncContinueState();
          }
        }
        if (self._isOnlineHost && evt.type === 'member_joined' && !(self._onlineContinueState && self._onlineContinueState.continueMode) && !self.activeGameRunning()) {
          var uiCfgNow = (Momo.UI && Momo.UI._onlineState) || {};
          if (self.netAdapter && typeof self.netAdapter.broadcastEvent === 'function') {
            self.netAdapter.broadcastEvent({
              type: 'LOBBY_CONFIG',
              mode: uiCfgNow.mode || 'battle3',
              years: uiCfgNow.mode === 'battle3' ? 3 : (uiCfgNow.years || 10),
              startMoney: uiCfgNow.startMoney || 10000,
              playerCount: Math.max(2, Math.min(getMaxPlayers(), parseInt(uiCfgNow.playerCount, 10) || 4))
            });
          }
        }
        if (evt.resumed && self._isOnlineHost && self.engine) {
          var resumedSt = self.engine.getState();
          var resumedP = resumedSt && resumedSt.players ? resumedSt.players[evt.member.slotIdx] : null;
          if (resumedP && resumedP.isCPU &&
              (resumedSt.currentPlayerIdx === evt.member.slotIdx ||
                (self._inEndTurnPersonalPhase && self._turnActorIdx === evt.member.slotIdx))) {
            // Give control back at the next turn boundary after the running CPU work completes.
            if (!self._deferredOnlineRejoin || self._deferredOnlineRejoin.token !== self._gameToken) {
              self._deferredOnlineRejoin = { token: self._gameToken, slots: new Set() };
            }
            self._deferredOnlineRejoin.slots.add(evt.member.slotIdx);
          } else if (resumedP) {
            resumedP.isHuman = true;
            resumedP.isCPU = false;
          }
          delete self._lastActionBySlot[evt.member.slotIdx];
          self.netAdapter.resumeGuest(evt.member.peerId, self.engine.exportState());
          self._broadcastState({ event: 'resumed', playerIdx: evt.member.slotIdx,
            recipientSlot: evt.member.slotIdx, recovery: true });
          if (self.activeGameRunning()) {
            Momo.UI.showToast((evt.member.name || (resumedP && resumedP.name) || 'プレイヤー') + 'が再参加しました');
          }
        }
        if (evt.type === 'member_left' && self._isOnlineHost && evt.member && typeof evt.member.slotIdx === 'number') {
          var leftSlot = evt.member.slotIdx;
          if (leftSlot < 0 || leftSlot === self._localSlotIdx) return;
          var stLeft = self.engine ? self.engine.getState() : null;
          var leftPlayer = (stLeft && stLeft.players) ? stLeft.players[leftSlot] : null;
          if (leftPlayer) {
            leftPlayer.isHuman = false;
            leftPlayer.isCPU = true;
            if (!leftPlayer.cpuType) leftPlayer.cpuType = 'akaoni';
          }
          if (self.activeGameRunning()) {
            Momo.UI.showToast((evt.member.name || (leftPlayer && leftPlayer.name) || 'プレイヤー') + 'が離脱したためCPUが引き継ぎます');
          }
          if (self._waitingRemoteSlot === leftSlot) {
            self._remoteCommandOpen = false;
          }
          if (self._activePrompt && (!self._activePrompt.canAnyoneAdvance || self._activePrompt.actorIdx === leftSlot)) {
            if (self._activePrompt.actorIdx === leftSlot) {
              self._resolveActivePrompt(self._activePrompt.promptId);
            }
          }
          if (self._pendingRouletteStop && self._pendingRouletteStop.actorIdx === leftSlot && typeof self._pendingRouletteStop.stop === 'function') {
            self._pendingRouletteStop.stop();
          }
          self._broadcastEvent({ type: 'CMD_PEEK_HIDE', actorIdx: leftSlot });
          self._broadcastEvent({ type: 'MODAL_MIRROR_CLOSE', actorIdx: leftSlot });
          self._broadcastEvent({ type: 'VIEW_SYNC', view: 'none', actorIdx: leftSlot });
          self._broadcastEvent({ type: 'REACHABLE_MIRROR', open: false, details: [], actorIdx: leftSlot });
          self._reevaluateSkipVote();
          if (self.engine && self.activeGameRunning()) {
            self._syncVisuals(false);
            self._broadcastState({ event: 'cpu_takeover', playerIdx: leftSlot });
          }
          var activeTurnSlot = stLeft ? stLeft.currentPlayerIdx : self._turnActorIdx;
          var isActivelyWaiting = (
            activeTurnSlot === leftSlot ||
            self._waitingRemoteSlot === leftSlot ||
            (self._activeRemoteModalMeta && self._activeRemoteModalMeta.slotIdx === leftSlot) ||
            (self._inEndTurnPersonalPhase && self._turnActorIdx === leftSlot)
          );
          if (!isActivelyWaiting) return;
          if (self._activeCutin) {
            self._resolveActiveCutin(self._activeCutin.cutinId);
          }
          if (self._activeGoal16) {
            self._resolveActiveGoal16(self._activeGoal16.goal16Id);
          }
          var discEvt = {
            type: 'member_left',
            fromSlotIdx: leftSlot,
            disconnected: true,
            turnEpoch: stLeft ? turnEpoch(stLeft) : ''
          };
          if (self._pendingNetActionWaiter) {
            var leaveWaiter = self._pendingNetActionWaiter;
            self._pendingNetActionWaiter = null;
            leaveWaiter(discEvt);
          } else {
            self._pendingNetActionQueue.push(discEvt);
          }
        }
      } else if (evt.type === 'error') {
        if (!self._onlineMode && self._isOnlineHost) {
          stopDirectory();
        }
        Momo.UI.updateOnlineLobby({ statusText: 'エラー: ' + (evt.message || '通信に失敗しました') });
        Momo.UI.showToast(evt.message || '通信エラー');
      } else if (evt.type === 'game_start') {
        if (!self._isOnlineHost) {
          self._startOnlineAsGuest(evt);
        }
      } else if (evt.type === 'state_sync') {
        if (!self._isOnlineHost) {
          self._onGuestStateSync(evt);
        }
      } else if (evt.type === 'game_event') {
        if (!self._isOnlineHost && evt.payload) {
          if (evt.payload.type === 'ONLINE_CONTINUE_STATE') {
            var myGuestPid = getMyLobbyPeerId();
            var cSlots = Array.isArray(evt.payload.continueSlots) ? evt.payload.continueSlots : [];
            Momo.UI.updateOnlineLobby({
              continueMode: !!evt.payload.continueMode,
              continueSlots: cSlots,
              continueSaveMeta: evt.payload.continueSaveMeta || null,
              continueCanStart: !!evt.payload.continueCanStart,
              myClaimedSlotIdx: findClaimedSlotIdx(cSlots, myGuestPid),
              myPeerId: myGuestPid,
              statusText: evt.payload.continueSaveMeta
                ? ('選択セーブ: ' + (evt.payload.continueSaveMeta.name || '') + '（' + (evt.payload.continueSaveMeta.summary || '') + '）')
                : undefined
            });
            return;
          }
          if (evt.payload.type === 'LOBBY_CONFIG') {
            Momo.UI.updateOnlineLobby({
              mode: evt.payload.mode || 'battle3',
              years: evt.payload.years || 3,
              startMoney: evt.payload.startMoney || 10000,
              playerCount: evt.payload.playerCount || 4
            });
            return;
          }
          if (evt.payload.type === 'HOST_TOAST' && evt.payload.message) {
            Momo.UI.showToast(evt.payload.message);
            return;
          }
          self._enqueueGuestGameEvent(evt.payload);
        }
      } else if (evt.type === 'action') {
        if (self._isOnlineHost && evt.action) {
          if (evt.action.type === 'ONLINE_CONTINUE_CLAIM') {
            var claimName = getMemberNameByPeerId(evt.fromPeerId, evt.action.playerName);
            applyContinueClaim(evt.fromPeerId, claimName, evt.action.slotIdx);
            return;
          }
          if (evt.action.type === 'ONLINE_CONTINUE_UNCLAIM') {
            applyContinueUnclaim(evt.fromPeerId, evt.action.slotIdx, false);
            return;
          }
          if (evt.action.type === 'ONLINE_CONTINUE_SET_CPU') {
            applyContinueSetCpu(evt.fromPeerId, evt.action.slotIdx, false);
            return;
          }
          if (evt.action.type === 'ONLINE_SAVE_PROPOSE') {
            if (self._onlineContinueState && self._onlineContinueState.continueMode && !self.activeGameRunning() && evt.action.saveData) {
              var propPlayers = evt.action.saveData.state && evt.action.saveData.state.players;
              var maxPropP = getMaxPlayers();
              if (!Array.isArray(propPlayers) || propPlayers.length < 2 || propPlayers.length > maxPropP) {
                return;
              }
              var propMeta = Object.assign({}, evt.action.saveMeta || {}, {
                selectedByName: getMemberNameByPeerId(evt.fromPeerId, evt.action.saveMeta && evt.action.saveMeta.selectedByName),
                ownerPeerId: evt.fromPeerId || (evt.action.saveMeta && evt.action.saveMeta.ownerPeerId) || ''
              });
              if (adoptContinueSave(evt.action.saveData, propMeta)) {
                var toastTxt = propMeta.selectedByName + 'がセーブ「' + propMeta.name + '」を選びました';
                Momo.UI.showToast(toastTxt);
                if (self.netAdapter && typeof self.netAdapter.broadcastEvent === 'function') {
                  self.netAdapter.broadcastEvent({ type: 'HOST_TOAST', message: toastTxt });
                }
              }
            }
            return;
          }
          if (evt.action.type === 'CHAT_MSG') {
            var lobbyChat = self.netAdapter ? self.netAdapter.getLobbyInfo() : null;
            var hostRoomId = (lobbyChat && lobbyChat.roomId) ? lobbyChat.roomId : '';
            var actRoomId = String(evt.action.roomId || '');
            if (hostRoomId && actRoomId && actRoomId !== hostRoomId) return;
            var chatPlayers = (self.engine && self.engine.getState() && self.engine.getState().players) || [];
            var senderPlayer = chatPlayers[evt.fromSlotIdx];
            var chatPayload = {
              type: 'CHAT_MSG',
              roomId: hostRoomId || actRoomId,
              msgId: evt.action.msgId || ('chat_' + (++self._chatSeq) + '_' + Date.now()),
              senderSlotIdx: typeof evt.fromSlotIdx === 'number' ? evt.fromSlotIdx : (evt.action.senderSlotIdx || 0),
              senderName: (senderPlayer && senderPlayer.name) || evt.action.senderName || 'ゲスト',
              text: evt.action.text || '',
              ts: evt.action.ts || Date.now()
            };
            if (typeof Momo.UI.appendChatMessage === 'function') {
              Momo.UI.appendChatMessage(chatPayload);
            }
            self._showChatBubble(chatPayload.senderSlotIdx, chatPayload.text);
            self._broadcastEvent(chatPayload);
            return;
          }
          if (evt.action.type === 'SKIP_VOTE') {
            self._castSkipVote(evt.fromSlotIdx);
            return;
          }
          if (evt.action.type === 'set_hero') {
            if (self.engine && typeof self.engine.setActiveHero === 'function') {
              self.engine.setActiveHero(evt.fromSlotIdx, evt.action.heroId);
              self._syncVisuals(false);
              self._broadcastState({ event: 'hero_selected', playerIdx: evt.fromSlotIdx });
            }
            return;
          }
          if (evt.action.type === 'ADVANCE_PROMPT') {
            self._onHostAdvancePrompt(evt.action.promptId, evt.fromSlotIdx);
            return;
          }
          if (evt.action.type === 'ADVANCE_CUTIN') {
            self._resolveActiveCutin(evt.action.cutinId);
            return;
          }
          if (evt.action.type === 'ADVANCE_GOAL16') {
            self._resolveActiveGoal16(evt.action.goal16Id);
            return;
          }
          if (evt.action.type === 'ROULETTE_STOP_REQ') {
            if (self._pendingRouletteStop && (self._pendingRouletteStop.canAnyoneStop || evt.fromSlotIdx === self._pendingRouletteStop.actorIdx)) {
              if (!evt.action.rouletteId || !self._pendingRouletteStop.rouletteId || evt.action.rouletteId === self._pendingRouletteStop.rouletteId) {
                var rawIdxVal = evt.action.landedIndex !== undefined ? evt.action.landedIndex : evt.action.landedIdx;
                var reqLanded = (typeof rawIdxVal === 'number' && isFinite(rawIdxVal))
                  ? Math.floor(rawIdxVal)
                  : undefined;
                self._pendingRouletteStop.stop(reqLanded);
              }
            }
            return;
          }
          if (evt.action.type === 'RELAY_MIRROR') {
            // Mirror messages describe views only. State and events originate on the host.
            if (['MODAL_CURSOR', 'CMD_CURSOR', 'REACHABLE_CURSOR', 'REACHABLE_MIRROR', 'VIEW_SYNC',
                 'MODAL_MIRROR', 'MODAL_MIRROR_CLOSE', 'CMD_PEEK_HIDE'].indexOf(evt.action.eventType) < 0) return;
            var mPayload = Object.assign({}, evt.action.payload || {}, {
              type: evt.action.eventType, fromSlotIdx: evt.fromSlotIdx
            });
            self._applySpectatorMirrorEvent(evt.action.eventType, mPayload);
            self._broadcastEvent(Object.assign({ type: evt.action.eventType }, mPayload));
            return;
          }
          if (evt.action.type === 'resync_request') {
            if (!self.engine || !self._onlineMode || !Number.isInteger(evt.fromSlotIdx)) return;
            var recovery = { recipientSlot: evt.fromSlotIdx, recovery: true };
            if (self._activeRemoteModalMeta && self._activeRemoteModalMeta.slotIdx === evt.fromSlotIdx) {
              self._broadcastState(Object.assign(
                { event: 'open_stop_modal', actorIdx: self._activeRemoteModalMeta.slotIdx },
                self._activeRemoteModalMeta.meta || {}, recovery
              ));
            } else {
              self._broadcastState(Object.assign({ event: 'resync' }, recovery));
            }
            return;
          }
          if (evt.action.turnEpoch && self.engine && evt.action.turnEpoch !== turnEpoch(self.engine.getState())) {
            self._broadcastState({ event:'action_rejected', rejectedSeq:evt.action.actionSeq, rejectedSlot:evt.fromSlotIdx });
            return;
          }
          if (self._pendingNetActionWaiter) {
            var waiter = self._pendingNetActionWaiter;
            self._pendingNetActionWaiter = null;
            waiter(evt);
          } else {
            // アニメーション中などに届いたゲスト操作をドロップせずキューへ保持
            self._pendingNetActionQueue.push(evt);
            if (self._pendingNetActionQueue.length > 32) {
              self._pendingNetActionQueue.shift();
            }
          }
        }
      } else if (evt.type === 'kicked') {
        Momo.UI.closeOnlineModal(false);
        self._onlineContinueState = null;
        self.showTitle();
        Momo.UI.showToast(evt.message || 'ルームから退出しました。');
      } else if (evt.type === 'room_expired') {
        stopDirectory();
        connectionPending = false;
        if (Momo.Network && typeof Momo.Network.clearSavedRejoinInfo === 'function') {
          Momo.Network.clearSavedRejoinInfo();
        }
        self._onlineContinueState = null;
        self.netAdapter = null;
        self._isOnlineHost = false;
        var expMsg = evt.message || (evt.reason === 'lobby_empty_timeout'
          ? '10分以上参加者が来なかったため、ルームを自動削除しました。'
          : '人間不在が15分続いたため、ルームを自動消去しました。');
        Momo.UI.showToast(expMsg, 6000);
        if (self.activeGameRunning()) {
          Momo.UI.closeOnlineModal(false);
          self._refreshOnlineResumeUI();
          self.showTitle();
        } else {
          Momo.UI.updateOnlineLobby({
            connected: false,
            isHost: false,
            connecting: false,
            continueMode: false,
            continueSlots: [],
            continueSaveMeta: null,
            continueCanStart: false,
            members: [],
            statusText: expMsg
          });
          self._refreshOnlineResumeUI();
        }
      } else if (evt.type === 'host_disconnected') {
        if (Momo.UI.activeScreen === 'gameover') return;
        Momo.UI.showToast(evt.message || 'ホストとの接続が切れました');
        if (self.activeGameRunning()) {
          self.showTitle();
        } else {
          Momo.UI.updateOnlineLobby({
            connected: false,
            continueMode: false,
            statusText: evt.message || 'ホストが退出しました。'
          });
        }
      }
    }

    self._onlineNetEventHandler = onNetEvent;
    self._refreshOnlineResumeUI();
    var connectionPending = false;
    var onlineCallbacks = {
      onCreateRoom: function (passphrase, playerName, isPublic) {
        if (connectionPending || (self.netAdapter && self.netAdapter.getLobbyInfo().connected)) return;
        stopDirectory();
        self._onlineContinueState = null;
        roomPassphrase = String(passphrase || '').trim();
        roomHostName = String(playerName || 'ホスト社長').trim() || 'ホスト社長';
        self._onlinePassphrase = roomPassphrase;
        self._onlineHostName = roomHostName;
        roomPublic = (isPublic !== false);
        self.netAdapter = Momo.Network.createAdapter('auto');
        self._isOnlineHost = true;
        connectionPending = true;
        Momo.UI.updateOnlineLobby({ statusText:'ルームを作成中…（数秒かかります）', connecting:true });
        var adapter = self.netAdapter;
        Promise.resolve(adapter.createRoom(roomPassphrase, roomHostName, onNetEvent)).finally(function () {
          if (self.netAdapter !== adapter) return;
          connectionPending = false;
          Momo.UI.updateOnlineLobby({ connecting:false });
        });
      },
      onJoinRoom: function (passphrase, playerName) {
        if (connectionPending || (self.netAdapter && self.netAdapter.getLobbyInfo().connected)) return;
        stopDirectory();
        self._onlineContinueState = null;
        roomPublic = false;
        self.netAdapter = Momo.Network.createAdapter('auto');
        self._isOnlineHost = false;
        connectionPending = true;
        Momo.UI.updateOnlineLobby({ statusText:'合言葉のルームを検索して接続中…', connecting:true });
        var adapter = self.netAdapter;
        Promise.resolve(adapter.joinRoom(passphrase, playerName, onNetEvent)).finally(function () {
          if (self.netAdapter !== adapter) return;
          connectionPending = false;
          Momo.UI.updateOnlineLobby({ connecting:false });
        });
      },
      onOnlineContinue: function () {
        startContinueHost();
      },
      onContinueClaimSlot: function (slotIdx) {
        if (!self.netAdapter) return;
        if (self._isOnlineHost) {
          applyContinueClaim(getMyLobbyPeerId(), getMyLobbyName(), slotIdx);
        } else {
          self.netAdapter.sendAction({ type: 'ONLINE_CONTINUE_CLAIM', slotIdx: slotIdx, playerName: getMyLobbyName() });
        }
      },
      onContinueUnclaimSlot: function (slotIdx) {
        if (!self.netAdapter) return;
        if (self._isOnlineHost) {
          applyContinueUnclaim(getMyLobbyPeerId(), slotIdx, false);
        } else {
          self.netAdapter.sendAction({ type: 'ONLINE_CONTINUE_UNCLAIM', slotIdx: slotIdx });
        }
      },
      onContinueSetSlotCpu: function (slotIdx) {
        if (!self.netAdapter) return;
        if (self._isOnlineHost) {
          applyContinueSetCpu(getMyLobbyPeerId(), slotIdx, true);
        } else {
          self.netAdapter.sendAction({ type: 'ONLINE_CONTINUE_SET_CPU', slotIdx: slotIdx });
        }
      },
      onContinueSelectLocalSave: function (localSlotIdx) {
        if (!Momo.Network || typeof Momo.Network.getOnlineSaveSlot !== 'function') return;
        var slotEntry = Momo.Network.getOnlineSaveSlot(localSlotIdx);
        if (!slotEntry || slotEntry.empty || !slotEntry.data || !slotEntry.data.state) {
          Momo.UI.showToast('空のスロットは選べません');
          return;
        }
        var metaPayload = {
          name: slotEntry.name,
          summary: slotEntry.summary,
          selectedByName: getMyLobbyName(),
          slotIdx: localSlotIdx,
          ownerPeerId: getMyLobbyPeerId()
        };
        if (self._isOnlineHost) {
          self._activeOnlineSaveSlotIdx = localSlotIdx;
          adoptContinueSave(slotEntry.data, metaPayload);
          Momo.UI.showToast('セーブ「' + slotEntry.name + '」を読み込みました');
        } else if (self.netAdapter) {
          self.netAdapter.sendAction({
            type: 'ONLINE_SAVE_PROPOSE',
            saveData: slotEntry.data,
            saveMeta: metaPayload
          });
          Momo.UI.showToast('セーブ「' + slotEntry.name + '」をルームに提案しました');
        }
      },
      onContinueRenameLocalSave: function (localSlotIdx, newName) {
        if (!Momo.Network || typeof Momo.Network.renameOnlineSlot !== 'function') return;
        var updated = Momo.Network.renameOnlineSlot(localSlotIdx, newName);
        if (!updated) return;
        Momo.UI.showToast('セーブ名「' + updated.name + '」を保存しました');
        var cs = self._onlineContinueState;
        if (self._isOnlineHost && cs && cs.continueMode && cs.saveMeta && cs.saveMeta.slotIdx === localSlotIdx && cs.saveMeta.ownerPeerId === getMyLobbyPeerId()) {
          cs.saveMeta.name = updated.name;
          syncContinueState();
        } else {
          Momo.UI.updateOnlineLobby({});
        }
      },
      onContinueDeleteLocalSave: function (localSlotIdx) {
        if (!Momo.Network || typeof Momo.Network.clearOnlineSaveSlot !== 'function') return;
        Momo.Network.clearOnlineSaveSlot(localSlotIdx);
        Momo.UI.showToast('スロット#' + (localSlotIdx + 1) + ' のセーブを削除しました');
        Momo.UI.updateOnlineLobby({});
        self._refreshOnlineResumeUI();
      },
      onContinueStart: function () {
        var cs = self._onlineContinueState;
        if (!self._isOnlineHost || !self.netAdapter || !canStartContinueState(cs)) return;
        var hostPid = getMyLobbyPeerId();
        var peerIdToSlotMap = {};
        var hostSlotIdx = -1;
        for (var i = 0; i < cs.slots.length; i++) {
          var s = cs.slots[i];
          if (s.claimType === 'human' && s.claimedByPeerId) {
            if (s.claimedByPeerId === hostPid) {
              hostSlotIdx = s.idx;
            } else {
              peerIdToSlotMap[s.claimedByPeerId] = s.idx;
            }
          }
        }
        if (typeof self.netAdapter.remapSlots === 'function') {
          self.netAdapter.remapSlots(peerIdToSlotMap, hostSlotIdx, true);
        }
        if (typeof self.netAdapter.setAllowResumeTakeover === 'function') {
          self.netAdapter.setAllowResumeTakeover(true);
        }
        stopDirectory();
        self.engine = new Momo.Engine();
        self.engine.importState(cs.saveData.state);
        self._onlineSaveId = cs.saveData.saveId || '';
        var stCont = self.engine.getState();
        if (stCont && Array.isArray(stCont.players)) {
          if (stCont.phase !== 'settlement' && stCont.phase !== 'game_over') {
            stCont.phase = 'idle';
            stCont.pendingSteps = 0;
            stCont.stepHistory = [];
          }
          if (typeof stCont.currentPlayerIdx !== 'number' || stCont.currentPlayerIdx < 0 || stCont.currentPlayerIdx >= stCont.players.length) {
            stCont.currentPlayerIdx = 0;
          }
          stCont.isOnline = true;
          for (var pi = 0; pi < stCont.players.length; pi++) {
            var pl = stCont.players[pi];
            var slotCfg = cs.slots[pi];
            if (!pl || !slotCfg) continue;
            if (slotCfg.claimType === 'human') {
              pl.isHuman = true;
              pl.isCPU = false;
              pl.peerId = slotCfg.claimedByPeerId || '';
              pl.isHostPlayer = (slotCfg.claimedByPeerId === hostPid);
            } else {
              pl.isHuman = false;
              pl.isCPU = true;
              if (!pl.cpuType) pl.cpuType = 'akaoni';
              pl.peerId = '';
              pl.isHostPlayer = false;
            }
          }
        }
        if (typeof self.netAdapter.setMaxPlayers === 'function' && stCont && Array.isArray(stCont.players)) {
          self.netAdapter.setMaxPlayers(stCont.players.length);
        }
        self._onlineMode = true;
        self._isOnlineHost = true;
        self._localSlotIdx = hostSlotIdx;
        if (!self._onlinePassphrase) {
          self._onlinePassphrase = roomPassphrase || (cs.saveData && cs.saveData.passphrase) || '';
        }
        self._onlineContinueState = null;
        if (cs.saveMeta && cs.saveMeta.ownerPeerId === hostPid && typeof cs.saveMeta.slotIdx === 'number') {
          self._activeOnlineSaveSlotIdx = Math.max(0, Math.min(4, cs.saveMeta.slotIdx));
        }
        Momo.UI.closeOnlineModal(false);
        if (typeof Momo.UI.hideOnlineRejoinPopup === 'function') {
          Momo.UI.hideOnlineRejoinPopup();
        }
        self.netAdapter.startGame({
          config: { resumed: true },
          state: self.engine.exportState(),
          slotMap: peerIdToSlotMap
        });
        self.startLoadedGame();
      },
      onKick: function (slotIdx) { if (self._isOnlineHost && self.netAdapter) self.netAdapter.kickGuest(slotIdx); },
      onLobbyConfigChange: function (cfg) {
        if (!self._isOnlineHost || !cfg) return;
        var maxP = getMaxPlayers();
        var mode = cfg.mode === 'classic' ? 'classic' : 'battle3';
        var years = mode === 'battle3' ? 3 : (cfg.years || 10);
        var pCount = Math.max(2, Math.min(maxP, parseInt(cfg.playerCount, 10) || 4));
        if (self.netAdapter && typeof self.netAdapter.setMaxPlayers === 'function') {
          self.netAdapter.setMaxPlayers(pCount);
        }
        if (roomPublic && announcedRoomId && Momo.Network && Momo.Network.RoomDirectory) {
          Momo.Network.RoomDirectory.updateAnnouncement({
            roomId: announcedRoomId,
            mode: mode,
            years: years,
            maxPlayers: pCount
          });
        }
        if (self.netAdapter && typeof self.netAdapter.broadcastEvent === 'function' && !(self._onlineContinueState && self._onlineContinueState.continueMode)) {
          self.netAdapter.broadcastEvent({
            type: 'LOBBY_CONFIG',
            mode: mode,
            years: years,
            startMoney: cfg.startMoney || 10000,
            playerCount: pCount
          });
        }
      },
      onStartOnline: function (cfg) {
        if (!self.netAdapter || !self._isOnlineHost) return;
        var lobby = self.netAdapter.getLobbyInfo();
        var membersBySlot = {};
        var maxSlot = 0;
        for (var i = 0; i < (lobby.members || []).length; i++) {
          var mem = lobby.members[i];
          membersBySlot[mem.slotIdx] = mem;
          if (mem.connected !== false && mem.slotIdx > maxSlot) maxSlot = mem.slotIdx;
        }
        var maxP = getMaxPlayers();
        var targetCount = Math.max(2, Math.min(maxP, parseInt(cfg.playerCount, 10) || 4), maxSlot + 1);
        targetCount = Math.min(maxP, targetCount);
        if (typeof self.netAdapter.setMaxPlayers === 'function') {
          self.netAdapter.setMaxPlayers(targetCount);
        }
        var cpuDefaults = ['mameoni', 'akaoni', 'gaki', 'enma', 'mameoni', 'akaoni', 'gaki', 'enma'];
        var players = [];
        for (var s = 0; s < targetCount; s++) {
          var m = membersBySlot[s];
          if (m && m.connected !== false) {
            players.push({
              name: m.name,
              isHuman: true,
              isCPU: false,
              cpuType: 'akaoni',
              charId: 'momotaro',
              peerId: m.peerId || '',
              isHostPlayer: !!m.isHost
            });
          } else {
            var ct = cpuDefaults[s % cpuDefaults.length];
            var def = Momo.Config.CPU_TYPES_BY_ID[ct];
            players.push({
              name: def ? (def.name + (s >= 4 ? (s - 3) : '')) : ('CPU' + (s + 1)),
              isHuman: false,
              isCPU: true,
              cpuType: ct,
              charId: ct,
              peerId: '',
              isHostPlayer: false
            });
          }
        }
        // Fair Fisher-Yates shuffle so Host is NOT always 1st / slot 0
        for (var sh = players.length - 1; sh > 0; sh--) {
          var randUnit = Math.random();
          if (typeof global.crypto !== 'undefined' && global.crypto && typeof global.crypto.getRandomValues === 'function') {
            var rBuf = new Uint32Array(1);
            global.crypto.getRandomValues(rBuf);
            randUnit = rBuf[0] / 4294967296;
          }
          var swapIdx = Math.floor(randUnit * (sh + 1));
          var tmpP = players[sh];
          players[sh] = players[swapIdx];
          players[swapIdx] = tmpP;
        }
        var peerIdToSlotMap = {};
        var hostSlotIdx = 0;
        for (var si = 0; si < players.length; si++) {
          if (players[si].isHostPlayer) {
            hostSlotIdx = si;
          }
          if (players[si].peerId) {
            peerIdToSlotMap[players[si].peerId] = si;
          }
        }
        if (typeof self.netAdapter.remapSlots === 'function') {
          self.netAdapter.remapSlots(peerIdToSlotMap, hostSlotIdx);
        }
        if (roomPublic && announcedRoomId && Momo.Network && Momo.Network.RoomDirectory) {
          Momo.Network.RoomDirectory.stopAnnouncing(announcedRoomId);
        }
        self.engine = new Momo.Engine();
        var initOpts = {
          mode: cfg.mode || 'battle3',
          totalYears: cfg.totalYears || cfg.years || (cfg.mode === 'classic' ? 10 : 3),
          players: players,
          isOnline: true,
          shuffleOrder: false
        };
        if (typeof cfg.startMoney === 'number' && cfg.startMoney > 0) {
          initOpts.startMoney = cfg.startMoney;
        }
        self.engine.initNewGame(initOpts);
        self._onlineSaveId = '';
        var initSpeed = (Momo.UI && typeof Momo.UI.getMoveSpeedKey === 'function') ? Momo.UI.getMoveSpeedKey() : 'normal';
        if (typeof self.engine.setMoveSpeed === 'function') {
          self.engine.setMoveSpeed(initSpeed);
        } else if (self.engine.state) {
          self.engine.state.moveSpeed = initSpeed;
        }
        self._onlineMode = true;
        self._isOnlineHost = true;
        self._localSlotIdx = hostSlotIdx;
        self._activeOnlineSaveSlotIdx = Math.max(0, Math.min(4, parseInt(cfg && cfg.saveSlotIdx, 10) || 0));
        self._onlineContinueState = null;

        Momo.UI.closeOnlineModal(false);
        if (typeof Momo.UI.hideOnlineRejoinPopup === 'function') {
          Momo.UI.hideOnlineRejoinPopup();
        }
        self.netAdapter.startGame({
          config: cfg,
          state: self.engine.exportState(),
          slotMap: peerIdToSlotMap
        });
        self.startLoadedGame();
      },
      onCancel: function () {
        stopDirectory();
        self._onlineContinueState = null;
        if (self.netAdapter) {
          self.netAdapter.disconnect();
          self.netAdapter = null;
        }
      }
    };
    if (typeof Momo.UI.bindOnlineModal === 'function') {
      Momo.UI.bindOnlineModal(onlineCallbacks);
    }
    Momo.UI.showOnlineModal(onlineCallbacks);
    if (lOpts.autoStartContinue) {
      startContinueHost(lOpts.initialSaveSlot || null);
    }
  };

  AppController.prototype._startOnlineAsGuest = function (evt) {
    if (!evt || !evt.state) return;
    this._stopGuestWatchdog();
    this._cancelPendingWaiters();
    this._clearBoardOverlays();
    clearTimeout(this._actionWatchdog);
    Momo.UI.closeOnlineModal(false);
    if (typeof Momo.UI.hideOnlineRejoinPopup === 'function') {
      Momo.UI.hideOnlineRejoinPopup();
    }
    this._onlineContinueState = null;
    if (this.renderer && typeof this.renderer.setTitleShowcaseMode === 'function') {
      this.renderer.setTitleShowcaseMode(false);
    }
    this.engine = new Momo.Engine();
    this.engine.importState(evt.state);
    var stGuest = this.engine.getState();
    if (stGuest) {
      stGuest.isOnline = true;
      if (evt.config && evt.config.resumed && stGuest.phase !== 'settlement' && stGuest.phase !== 'game_over') {
        stGuest.phase = 'idle';
        stGuest.pendingSteps = 0;
        stGuest.stepHistory = [];
      }
    }
    this._onlineMode = true;
    if (this.renderer && typeof this.renderer.setOnlineMode === 'function') {
      this.renderer.setOnlineMode(true);
    }
    this._isOnlineHost = false;
    var info = this.netAdapter ? this.netAdapter.getLobbyInfo() : { slotIdx: 1 };
    // Lobby indices precede the turn-order shuffle. Prefer the host's final peer map.
    var resolvedSlot = (evt.slotMap && info.peerId && Number.isInteger(evt.slotMap[info.peerId]))
      ? evt.slotMap[info.peerId] : (Number.isInteger(evt.slotIdx) ? evt.slotIdx
        : (Number.isInteger(info.slotIdx) ? info.slotIdx : 1));
    this._localSlotIdx = resolvedSlot;
    if (evt.state && evt.state.moveSpeed) {
      this._applySyncedMoveSpeed(evt.state.moveSpeed);
    }

    this._gameToken++;
    this._lastGuestSyncKey = '';
    this._lastGuestUiSig = '';
    this._guestAnimActive = false;
    this._guestOptimisticQueue = [];
    this._inEndTurnPersonalPhase = false;
    this._turnActorIdx = null;
    this._waitingRemoteSlot = -1;
    this._guestCommandTurn = null;
    this._guestStuckCommandSince = 0;
    this._lastGuestWatchdogResyncAt = 0;
    this._lastGuestSyncSeq = 0;
    this._guestActionSeq = 0;
    this._lastActionBySlot = {};
    this._awaitingActionSeq = 0;
    this._remoteCommandOpen = false;
    this._syncSeq = 0;
    this._pendingGuestRefreshMeta = null;
    this._pendingNetActionQueue = [];
    this._pendingPropCardSyncResolve = null;
    this._guestEventQueue = Promise.resolve();
    this._guestActionLock = false;
    this._seenEventIds = [];
    this._seenEventSet = {};
    this._dismissedPrompts = {};
    this._stoppedRoulettes = {};
    this._currentGuestRouletteId = null;
    this._completedGuestStopKeys = {};
    this._handledHostStopKey = '';
    this._activeMirrorSpec = null;
    this._commandBusy = false;
    if (typeof Momo.UI.clearChatMessages === 'function') {
      Momo.UI.clearChatMessages();
    }
    if (typeof Momo.UI.setChatPlayerColor === 'function') {
      Momo.UI.setChatPlayerColor(this._localSlotIdx);
    }
    this._syncChatRoomContext();
    Momo.UI.showHUD();
    this._syncVisuals(true);
    this._refreshGuestTurnUI();
    this._startGuestWatchdog();
  };

  AppController.prototype.activeGameRunning = function () {
    return Momo.UI.activeScreen === 'game' || Momo.UI.activeScreen === 'settlement';
  };

  AppController.prototype._cancelPendingWaiters = function () {
    if (this._pendingCardTrade) this._pendingCardTrade.finish();
    this._lastCardReply = null;
    this._shopReceipts = null;
    this._lastPropertyReceipt = null;
    if (this._pendingPropertyTrade) this._pendingPropertyTrade.finish({ ok: false });
    if (this._pendingHumanWaiter) {
      var w1 = this._pendingHumanWaiter;
      this._pendingHumanWaiter = null;
      w1(null);
    }
    if (this._pendingMoveWaiter) {
      var w2 = this._pendingMoveWaiter;
      this._pendingMoveWaiter = null;
      w2(null);
    }
    if (this._pendingNetActionWaiter) {
      var w3 = this._pendingNetActionWaiter;
      this._pendingNetActionWaiter = null;
      w3(null);
    }
    this._pendingNetActionQueue = [];
    if (this._pendingPropCardSyncResolve) {
      var rProp = this._pendingPropCardSyncResolve;
      this._pendingPropCardSyncResolve = null;
      rProp(false);
    }
    this._pendingGuestRefreshMeta = null;
    this._guestActionLock = false;
    this._dismissedPrompts = {};
    this._stoppedRoulettes = {};
    this._currentGuestRouletteId = null;
    if (this._activePrompt) {
      var ap = this._activePrompt;
      this._activePrompt = null;
      if (ap.resolve) ap.resolve();
    }
    this._activePrompt = null;
    this._activeCutin = null;
    this._activeGoal16 = null;
    this._pendingRouletteStop = null;
    this._activeMirrorSpec = null;
    this._activeRemoteModalMeta = null;
    this._commandBusy = false;
    if (typeof Momo.UI.hideMessage === 'function') Momo.UI.hideMessage();
    if (typeof Momo.UI.dismissCutin === 'function') Momo.UI.dismissCutin();
    if (typeof Momo.UI.dismissGoal16Roulette === 'function') Momo.UI.dismissGoal16Roulette();
    if (typeof Momo.UI.hideCharEntrance === 'function') Momo.UI.hideCharEntrance();
    if (typeof Momo.UI.hideMonthTransitionBanner === 'function') Momo.UI.hideMonthTransitionBanner();
    if (typeof Momo.UI.hideRoulette === 'function') Momo.UI.hideRoulette();
    if (typeof Momo.UI.closePropertyStationMenu === 'function') Momo.UI.closePropertyStationMenu(null);
    if (typeof Momo.UI.hideDiceRollBanner === 'function') Momo.UI.hideDiceRollBanner();
    if (typeof Momo.UI.hideSpectatorCommandPeek === 'function') Momo.UI.hideSpectatorCommandPeek();
  };

  AppController.prototype._clearBoardOverlays = function () {
    this._magnifierActive = false;
    this._overviewActive = false;
    this._stopOverviewMarkerLoop();
    this._stopReachableMarkerLoop();
    Momo.UI.setMagnifierUI(false);
    Momo.UI.setOverviewUI(false);
    if (this.renderer) {
      this.renderer.clearDirectionArrows();
      this.renderer.clearReachableHighlights();
      if (typeof this.renderer.setReachableFocus === 'function') {
        this.renderer.setReachableFocus(false);
      }
      if (typeof this.renderer.clearShortestPath === 'function') {
        this.renderer.clearShortestPath();
      }
      this.renderer.setMagnifierMode(false);
      this.renderer.setOverviewMode(false);
    }
    if (typeof Momo.UI.hideReachablePanel === 'function') {
      Momo.UI.hideReachablePanel();
    }
  };

  /* ---------------------------------------------------------
     World Sync, Magnifier, Overview, Other Menu
     --------------------------------------------------------- */
  AppController.prototype._syncVisuals = function (focusActive) {
    if (!this.engine) return;
    var state = this.engine.getState();

    if (this.renderer) {
      this.renderer.syncState(state);
      if (focusActive && !this._magnifierActive && !this._overviewActive) {
        var focusIdx = (this._inEndTurnPersonalPhase && Number.isInteger(this._turnActorIdx))
          ? this._turnActorIdx
          : state.currentPlayerIdx;
        var cur = state.players[focusIdx];
        if (cur && cur.nodeId) {
          this.renderer.setCameraFocus(cur.nodeId, 1.0);
        }
      }
    }

    var netLabel = '';
    if (this._onlineMode) {
      if (this._localSlotIdx < 0) {
        netLabel = this._isOnlineHost ? '通信対戦（ホスト観戦）' : '通信対戦（観戦中）';
      } else {
        netLabel = this._isOnlineHost
          ? ('通信対戦（ホスト ' + (this._localSlotIdx + 1) + 'P）')
          : ('通信対戦（' + (this._localSlotIdx + 1) + 'P）');
      }
    }

    Momo.UI.updateHUD(state, this.engine, {
      networkText: netLabel
    });
  };

  AppController.prototype._applySyncedMoveSpeed = function (speed) {
    if (!speed) return;
    if (Momo.UI && typeof Momo.UI.setMoveSpeed === 'function') {
      Momo.UI.setMoveSpeed(speed);
    } else if (Momo.UI && typeof Momo.UI.setMoveSpeedKey === 'function') {
      Momo.UI.setMoveSpeedKey(speed);
    }
  };

  AppController.prototype.toggleMagnifier = function () {
    this.setMagnifier(!this._magnifierActive);
  };

  AppController.prototype.setMagnifier = function (enabled) {
    if (!this.renderer || !this.engine) return;
    if (enabled && this._overviewActive) {
      this.setOverview(false);
    }
    this._magnifierActive = !!enabled;
    var self = this;

    if (enabled) {
      var st = this.engine.getState();
      var cur = st.players[st.currentPlayerIdx];
      if (cur && cur.nodeId) {
        this.renderer.setCameraFocus(cur.nodeId, 1.08);
      }
      this.renderer.setMagnifierMode(
        true,
        function onHoverNode(node) {
          var info = node ? self.engine.getStationInfo(node.id) : null;
          Momo.UI.updateMagnifierStation(info, self.engine.getState());
        },
        function onConfirmNode(node) {
          if (node) {
            self.renderer.setCameraFocus(node.id, 1.15);
            var info = self.engine.getStationInfo(node.id);
            Momo.UI.updateMagnifierStation(info, self.engine.getState());
            Momo.UI.showToast(node.name + ' を確認中');
          }
        }
      );
      var initialInfo = cur ? this.engine.getStationInfo(cur.nodeId) : null;
      Momo.UI.setMagnifierUI(true, initialInfo, st);
    } else {
      this.renderer.setMagnifierMode(false);
      Momo.UI.setMagnifierUI(false);
      this._syncVisuals(true);
    }
  };

  AppController.prototype.toggleOverview = function () {
    this.setOverview(!this._overviewActive);
  };

  AppController.prototype._stopReachableMarkerLoop = function () {
    if (this._reachableRaf) {
      cancelAnimationFrame(this._reachableRaf);
      this._reachableRaf = null;
    }
  };

  AppController.prototype._updateReachableMarkersNow = function (playerIdx) {
    if (!this._reachableVisible || this._overviewActive || !this.renderer || !this.engine) {
      return false;
    }
    var st = this.engine.getState();
    if (!st || st.phase !== 'moving' || st.pendingSteps <= 0) {
      return false;
    }
    if (typeof this.renderer.getOverviewMarkers === 'function' && typeof Momo.UI.updateReachableMarkers === 'function') {
      var markers = this.renderer.getOverviewMarkers(st);
      var byId = (Momo.MapData && Momo.MapData.byId) || {};
      if (markers) {
        markers.activeIdx = Number.isInteger(playerIdx) ? playerIdx : st.currentPlayerIdx;
        if (markers.goal) {
          markers.goal.nodeId = st.goalNodeId;
          markers.goal.dist = this.engine.getPlayerGoalDistance ? this.engine.getPlayerGoalDistance(markers.activeIdx) : null;
        }
        if (Array.isArray(markers.players) && Array.isArray(st.players)) {
          for (var mi = 0; mi < markers.players.length; mi++) {
            var mp = markers.players[mi];
            var sp = st.players[mp.idx];
            if (sp) {
              mp.nodeId = sp.nodeId;
              mp.nodeName = (Momo.Util && typeof Momo.Util.formatNodeName === 'function') ? Momo.Util.formatNodeName(byId[sp.nodeId], sp.nodeId || '') : ((byId[sp.nodeId] && byId[sp.nodeId].name) || sp.nodeId || '');
              mp.dist = this.engine.getPlayerGoalDistance ? this.engine.getPlayerGoalDistance(sp.idx) : null;
            }
          }
        }
        Momo.UI.updateReachableMarkers(markers);
      }
    }
    return true;
  };

  AppController.prototype._startReachableMarkerLoop = function (playerIdx) {
    var self = this;
    this._stopReachableMarkerLoop();
    // 初回は同期描画して、rAF が遅延・抑制される状況でもマーカーを即座に表示する
    if (!this._updateReachableMarkersNow(playerIdx)) {
      return;
    }
    function tick() {
      if (!self._updateReachableMarkersNow(playerIdx)) {
        self._reachableRaf = null;
        return;
      }
      self._reachableRaf = requestAnimationFrame(tick);
    }
    this._reachableRaf = requestAnimationFrame(tick);
  };

  AppController.prototype._stopOverviewMarkerLoop = function () {
    if (this._overviewRaf) {
      cancelAnimationFrame(this._overviewRaf);
      this._overviewRaf = null;
    }
  };

  AppController.prototype._startOverviewMarkerLoop = function () {
    var self = this;
    this._stopOverviewMarkerLoop();
    function tick() {
      if (!self._overviewActive || !self.renderer || !self.engine) {
        self._overviewRaf = null;
        return;
      }
      if (typeof self.renderer.getOverviewMarkers === 'function' && typeof Momo.UI.updateOverviewMarkers === 'function') {
        var st = self.engine.getState();
        var markers = self.renderer.getOverviewMarkers(st);
        if (markers && st) {
          if (markers.goal) markers.goal.nodeId = st.goalNodeId;
          if (Array.isArray(markers.players) && Array.isArray(st.players)) {
            for (var mi = 0; mi < markers.players.length; mi++) {
              var mp = markers.players[mi];
              var sp = st.players[mp.idx];
              if (sp) {
                mp.nodeId = sp.nodeId;
                mp.dist = self.engine.getPlayerGoalDistance ? self.engine.getPlayerGoalDistance(sp.idx) : null;
              }
            }
          }
        }
        Momo.UI.updateOverviewMarkers(markers);
      }
      self._overviewRaf = requestAnimationFrame(tick);
    }
    this._overviewRaf = requestAnimationFrame(tick);
  };

  AppController.prototype.setOverview = function (enabled) {
    if (!this.renderer || !this.engine) return;
    if (enabled && this._magnifierActive) {
      this.setMagnifier(false);
    }
    this._overviewActive = !!enabled;
    this.renderer.setOverviewMode(this._overviewActive);

    var st = this.engine.getState();
    var goalNode = (Momo.MapData && Momo.MapData.byId && st) ? Momo.MapData.byId[st.goalNodeId] : null;
    var goalLabel = goalNode ? ((Momo.Util && typeof Momo.Util.formatNodeName === 'function') ? Momo.Util.formatNodeName(goalNode) : (goalNode.name || '')) : '';
    Momo.UI.setOverviewUI(this._overviewActive, goalLabel);
    if (this._overviewActive) {
      this._startOverviewMarkerLoop();
    } else {
      this._stopOverviewMarkerLoop();
      this._syncVisuals(true);
    }
    if (this._onlineMode && st && st.currentPlayerIdx === this._localSlotIdx) {
      this._emitNetSync('VIEW_SYNC', {
        view: this._overviewActive ? 'fullmap' : 'none',
        actorIdx: this._localSlotIdx
      });
    }
  };

  AppController.prototype._openOtherMenu = function () {
    var self = this;
    if (!this.engine || Momo.UI.isModalOpen() || Momo.UI.isCutinOpen()) return Promise.resolve();
    return Momo.UI.openOtherMenuModal().then(function (act) {
      if (typeof act === 'string' && act.startsWith('kick:') && self._isOnlineHost && self.netAdapter) {
        self.netAdapter.kickGuest(Number(act.split(':')[1]));
      } else if (act === 'save') {
        if (self._onlineMode) {
          if (self._isOnlineHost) {
            self._saveOnlineSession();
            Momo.UI.showToast('オンラインセーブに保存しました！');
          } else {
            Momo.UI.showToast('セーブはホストのみ実行できます');
          }
        } else {
          self.engine.saveGame();
          Momo.UI.showToast('セーブしました！');
        }
      } else if (act === 'move_speed') {
        if (self._onlineMode && !self._isOnlineHost) {
          Momo.UI.showToast('進む速さはホストのみ変更できます');
          return;
        }
        if (typeof Momo.UI.cycleMoveSpeed === 'function') {
          var nextSpeed = Momo.UI.cycleMoveSpeed();
          if (self.engine && typeof self.engine.setMoveSpeed === 'function') {
            self.engine.setMoveSpeed(nextSpeed);
          } else if (self.engine && self.engine.getState()) {
            self.engine.getState().moveSpeed = nextSpeed;
          }
          Momo.UI.showToast('進む速さを「' + Momo.UI.getMoveSpeedLabel() + '」にしました');
          if (self._onlineMode && self._isOnlineHost) {
            self._broadcastEvent({ type: 'MOVE_SPEED', moveSpeed: nextSpeed });
            self._broadcastState({ event: 'move_speed', moveSpeed: nextSpeed });
          }
        }
      } else if (act === 'quality') {
        var nextKey = Momo.UI.toggleQuality();
        if (self.renderer) self.renderer.setQuality(nextKey);
        Momo.UI.showToast('画質を「' + Momo.Config.QUALITY_PRESETS[nextKey].label + '」にしました');
      } else if (act === 'cpu_auto') {
        var nextAuto = typeof Momo.UI.toggleCpuAutoAdvance === 'function' ? Momo.UI.toggleCpuAutoAdvance() : true;
        Momo.UI.showToast('CPUイベント自動送りを「' + (nextAuto ? 'ON' : 'OFF') + '」にしました');
      } else if (act === 'hero_select') {
        var stH = self.engine.getState();
        var hIdx = self._onlineMode ? self._localSlotIdx : (stH ? stH.currentPlayerIdx : 0);
        if (hIdx < 0) {
          Momo.UI.showToast('観戦中のため選択できません');
          return;
        }
        if (typeof Momo.UI.openHeroSelectModal === 'function') {
          Momo.UI.openHeroSelectModal(self.engine, hIdx).then(function (pickedHeroId) {
            if (!pickedHeroId) return;
            if (self._onlineMode && !self._isOnlineHost && self.netAdapter) {
              self.netAdapter.sendAction({ type: 'set_hero', heroId: pickedHeroId });
            } else {
              self._syncVisuals(false);
              self._broadcastState({ event: 'hero_selected', playerIdx: hIdx });
            }
          });
        }
      } else if (act === 'hero_dismiss') {
        var st = self.engine.getState();
        var cIdx = st ? st.currentPlayerIdx : 0;
        if (typeof Momo.UI.showHeroDismissModal === 'function') {
          Momo.UI.showHeroDismissModal(self.engine, cIdx);
        }
      } else if (act === 'toggle_100x') {
        Momo._allow100xAlways = !Momo._allow100xAlways;
        var st2 = self.engine.getState();
        if (st2) st2.allow100xAlways = Momo._allow100xAlways;
        Momo.UI.showToast('100倍乗っ取り解禁：「' + (Momo._allow100xAlways ? 'いつでも可' : '60年目4月〜') + '」');
      } else if (act === 'overview') {
        self.setOverview(true);
      } else if (act === 'title') {
        if (!self._onlineMode) self.engine.saveGame();
        self.showTitle();
      }
    });
  };

  /* ---------------------------------------------------------
     Main Local & Host Game Loop
     --------------------------------------------------------- */
  AppController.prototype.startLoadedGame = function () {
    var token = ++this._gameToken;
    this._stopGuestWatchdog();
    this._cancelPendingWaiters();
    this._clearBoardOverlays();
    clearTimeout(this._actionWatchdog);
    this._inEndTurnPersonalPhase = false;
    this._turnActorIdx = null;
    this._waitingRemoteSlot = -1;
    this._remoteCommandOpen = false;
    this._remotePathBusy = false;
    this._guestCommandTurn = null;
    this._guestActionSeq = 0;
    this._lastActionBySlot = {};
    this._awaitingActionSeq = 0;
    this._pendingNetActionQueue = [];
    this._guestOptimisticQueue = [];
    this._queuedGuestMoveInput = null;
    this._spectatorOverviewSynced = false;
    this._syncSeq = 0;
    this._completedGuestStopKeys = {};
    this._handledHostStopKey = '';
    this._dismissedPrompts = {};
    this._dismissedCutins = {};
    this._dismissedGoal16s = {};
    this._stoppedRoulettes = {};
    this._seenEventIds = [];
    this._seenEventSet = {};
    if (typeof Momo.UI.clearChatMessages === 'function') {
      Momo.UI.clearChatMessages();
    }
    if (typeof Momo.UI.setChatPlayerColor === 'function') {
      Momo.UI.setChatPlayerColor(this._localSlotIdx);
    }
    this._syncChatRoomContext();

    if (this.renderer && typeof this.renderer.setTitleShowcaseMode === 'function') {
      this.renderer.setTitleShowcaseMode(false);
    }
    if (this.engine && this.engine.state) {
      this.engine.state.isOnline = !!this._onlineMode;
      if (this.engine.state.phase !== 'settlement' && this.engine.state.phase !== 'game_over') {
        this.engine.state.phase = 'idle';
        this.engine.state.pendingSteps = 0;
        this.engine.state.stepHistory = [];
      }
    }
    if (this.renderer && typeof this.renderer.setOnlineMode === 'function') {
      this.renderer.setOnlineMode(!!this._onlineMode);
    }

    Momo.UI.showHUD();
    this._syncVisuals(true);

    var st = this.engine.getState();
    if (this._onlineMode && this._isOnlineHost && st && st.phase !== 'game_over') {
      this._saveOnlineSession();
    }
    if (st && st.phase === 'settlement' && st.settlementData) {
      var self = this;
      var isFinal = st.currentYear >= st.totalYears;
      if (this._onlineMode && this._isOnlineHost) {
        this._broadcastEvent({
          type: 'SETTLEMENT',
          settlementData: st.settlementData,
          isFinal: isFinal
        });
      }
      Momo.UI.showSettlementScreen(st.settlementData, isFinal).then(function () {
        if (token !== self._gameToken) return;
        var comp = self.engine.completeSettlement();
        if (comp && comp.gameOver) {
          var goAwards = typeof self.engine.getJikenboAwards === 'function' ? self.engine.getJikenboAwards() : [];
          self._broadcastEvent({ type: 'GAME_OVER_JIKENBO', rankings: comp.finalRankings, awards: goAwards });
          Momo.UI.showGameOverScreen(comp.finalRankings, self.engine.getState(), goAwards).then(function () {
            if (token === self._gameToken) self.showTitle();
          });
          return;
        }
        Momo.UI.showHUD();
        self._syncVisuals(true);
        self._runTurnLoop(token);
      });
      return;
    }

    if (st && st.phase === 'game_over') {
      var self2 = this;
      var goAwards2 = typeof this.engine.getJikenboAwards === 'function' ? this.engine.getJikenboAwards() : [];
      Momo.UI.showGameOverScreen(this.engine.getPlayerRankings(), st, goAwards2).then(function () {
        if (token === self2._gameToken) self2.showTitle();
      });
      return;
    }

    this._runTurnLoop(token);
  };

  function turnEpoch(state) {
    return [state.currentYear, state.currentMonth, state.turnNumber, state.currentPlayerIdx].join(':');
  }

  // A card action is committed only by the host. A repeated request can only
  // refresh a snapshot, never trade the same card a second time.
  AppController.prototype._commitCardTrade = function (idx, act) {
    var engine = this.engine;
    var kind = 'card_bank_updated';
    var result;
    if (act.type === 'buy_card') {
      kind = 'shop_updated';
      // Earlier guests send the same purchase token with a new sequence on retries.
      // Treat it as a receipt for this stop, never as the new card's identity.
      var epoch = turnEpoch(engine.getState());
      if (!this._shopReceipts || this._shopReceipts.epoch !== epoch) {
        this._shopReceipts = { epoch: epoch, seen: new Set() };
      }
      var receipt = typeof act.cardUid === 'string' ? act.cardUid.trim() : '';
      if (receipt && this._shopReceipts.seen.has(receipt)) {
        result = { ok: false, reason: '購入済みのカードです。' };
      } else {
        result = engine.buyCardFromShop(idx, act.cardId, act.replaceUid);
        if (receipt && result.ok) this._shopReceipts.seen.add(receipt);
      }
    } else if (act.type === 'sell_card') {
      kind = 'card_sold';
      result = engine.sellCardAtStation(idx, act.cardUid);
    } else if (act.type === 'card_bank_dep') {
      result = engine.depositCardBank(idx, act.cardUid);
    } else if (act.type === 'card_bank_wdr') {
      var bank = engine.getState().cardBank[idx] || [];
      var pos = bank.findIndex(function (c) { return c.uid && c.uid === act.cardUid; });
      result = engine.withdrawCardBank(idx, pos);
    } else {
      return { ok: false, reason: 'カード操作を確認できません。' };
    }
    if (this._onlineMode && this._isOnlineHost) {
      this._syncVisuals(false);
      if (Momo.UI && Momo.UI.refreshCardView) Momo.UI.refreshCardView(engine);
      var reply = { slot: idx, seq: act.actionSeq, result: result, epoch: turnEpoch(engine.getState()) };
      if (act.actionSeq) this._lastCardReply = reply;
      this._broadcastState({ event: kind, playerIdx: idx, cardReply: act.actionSeq ? reply : null });
    }
    return result;
  };

  AppController.prototype._cardStationProxy = function (idx) {
    var app = this;
    function trade(act) {
      if (!app._onlineMode || app._isOnlineHost) return app._commitCardTrade(idx, act);
      if (idx !== app._localSlotIdx || !app.netAdapter || app._pendingCardTrade) {
        return { ok: false, reason: 'カードの同期を待っています。' };
      }
      return new Promise(function (resolve) {
        var pending = {
          seq: app._guestActionSeq + 1, token: app._gameToken, epoch: turnEpoch(app.engine.getState()),
          finish: function (result) {
            if (app._pendingCardTrade !== pending) return;
            clearTimeout(timer);
            app._pendingCardTrade = null;
            resolve(result || { ok: false, reason: '手札を再確認してください。' });
          }
        };
        var attempts = 0;
        function recover() {
          if (app._pendingCardTrade !== pending) return;
          if (app.netAdapter && pending.token === app._gameToken) {
            app.netAdapter.sendAction({ type: 'resync_request' });
            if (++attempts < 4) { timer = setTimeout(recover, 2300); return; }
          }
          pending.finish({ ok: false, reason: '応答がありません。手札と所持金を確認してください。' });
        }
        var timer = setTimeout(recover, 1800);
        app._pendingCardTrade = pending;
        try { app._sendGuestAction(act); } catch (err) { pending.finish(); }
      });
    }
    return {
      getState: function () { return app.engine.getState(); },
      buyCardFromShop: function (_, id, replace) { return trade({ type: 'buy_card', cardId: id, replaceUid: replace || null }); },
      sellCardAtStation: function (_, uid) { return trade({ type: 'sell_card', cardUid: uid }); },
      depositCardBank: function (_, uid) { return trade({ type: 'card_bank_dep', cardUid: uid }); },
      withdrawCardBank: function (_, pos) {
        var card = (app.engine.getState().cardBank[idx] || [])[pos];
        if (!card) return { ok: false, reason: '手札を再確認してください。' };
        return trade({ type: 'card_bank_wdr', cardUid: card.uid });
      }
    };
  };

  AppController.prototype._sendGuestAction = function (action) {
    var state = this.engine.getState();
    action.turnEpoch = turnEpoch(state);
    action.actionSeq = ++this._guestActionSeq;
    this.netAdapter.sendAction(action);
    if (!this._guestActionLock) return;
    this._awaitingActionSeq = action.actionSeq;
    var self = this, seq = action.actionSeq;
    clearTimeout(this._actionWatchdog);
    function requestSnapshot() {
      if (!self._guestActionLock || self._awaitingActionSeq !== seq || !self.netAdapter || !self._onlineMode) return;
      if (typeof self._isGuestBusyAnim === 'function' && self._isGuestBusyAnim()) {
        self._actionWatchdog = setTimeout(requestSnapshot, 1200);
        return;
      }
      self.netAdapter.sendAction({ type: 'resync_request' });
      self._actionWatchdog = setTimeout(requestSnapshot, 1600);
    }
    this._actionWatchdog = setTimeout(requestSnapshot, 1200);
  };

  // A property transaction can consume a discount card. Await the same host
  // snapshot for the balance, ownership and hand before accepting more input.
  AppController.prototype._requestPropertyTrade = function (action) {
    var app = this;
    if (!app.netAdapter || app._pendingPropertyTrade) return Promise.resolve({ ok: false, reason: '取引を確認中です。' });
    return new Promise(function (resolve) {
      var timer;
      var request = {
        token: app._gameToken,
        epoch: turnEpoch(app.engine.getState()),
        seq: app._guestActionSeq + 1,
        finish: function (result) {
          if (app._pendingPropertyTrade !== request) return;
          clearTimeout(timer);
          app._pendingPropertyTrade = null;
          resolve(result || { ok: false, reason: '取引の結果を確認してください。' });
        }
      };
      app._pendingPropertyTrade = request;
      timer = setTimeout(function () {
        if (app._pendingPropertyTrade !== request) return;
        timer = setTimeout(function () { request.finish(); }, 5000);
        if (app.netAdapter) app.netAdapter.sendAction({ type: 'resync_request' });
      }, 2000);
      try { app._sendGuestAction(action); } catch (err) { request.finish(); }
    });
  };

  AppController.prototype._publishPropertyTrade = function (slot, act, result) {
    this._syncVisuals(false);
    if (Momo.UI && Momo.UI.refreshCardView) Momo.UI.refreshCardView(this.engine);
    this._lastPropertyReceipt = { bulkSlot: slot, bulkSeq: act.actionSeq, bulkResult: result,
      propertyEpoch: turnEpoch(this.engine.getState()) };
    this._broadcastState(Object.assign({ event: 'prop_updated' }, this._lastPropertyReceipt));
  };

  AppController.prototype._broadcastState = function (meta) {
    if (this._onlineMode && this._isOnlineHost && this.netAdapter) {
      var isEndPersonal = !!(this._inEndTurnPersonalPhase && Number.isInteger(this._turnActorIdx));
      var exported = this.engine.exportState();
      var m = Object.assign({}, meta || {}, {
        syncSeq: ++this._syncSeq,
        actorIdx: isEndPersonal ? this._turnActorIdx : exported.currentPlayerIdx,
        inEndTurnPersonalPhase: isEndPersonal,
        waitingRemoteSlot: Number.isInteger(this._waitingRemoteSlot) ? this._waitingRemoteSlot : -1
      });
      m.turnEpoch = turnEpoch(exported);
      m.ack = Object.assign({}, this._lastActionBySlot);
      m.commandOpen = !!(this._remoteCommandOpen && exported.phase === 'idle' &&
        !isEndPersonal && m.waitingRemoteSlot === exported.currentPlayerIdx);
      if (m.recovery) {
        if (this._lastCardReply && this._lastCardReply.slot === m.recipientSlot &&
            this._lastCardReply.epoch === m.turnEpoch) m.cardReply = this._lastCardReply;
        var receipt = this._lastPropertyReceipt;
        if (receipt && receipt.bulkSlot === m.recipientSlot && receipt.propertyEpoch === m.turnEpoch) Object.assign(m, receipt);
        m.promptId = this._activePrompt ? this._activePrompt.promptId : null;
        if (this._activePrompt && (this._activePrompt.actorIdx === m.recipientSlot || this._activePrompt.canAnyoneAdvance)) {
          m.prompt = this._activePrompt.spec;
        }
        m.cutinId = this._activeCutin ? this._activeCutin.cutinId : null;
        m.goal16Id = this._activeGoal16 ? this._activeGoal16.goal16Id : null;
        m.rouletteId = this._pendingRouletteStop ? this._pendingRouletteStop.rouletteId : null;
      }
      m.pathBusy = !!this._remotePathBusy;
      // 順序保証のためゲームイベントキュー経由の STATE_SYNC に一本化（メッセージ・サイコロアニメとの追い越し防止）
      this._broadcastEvent({ type: 'STATE_SYNC', state: exported, meta: m });
    }
  };

  AppController.prototype._waitNextNetAction = function (token) {
    var self = this;
    if (token !== this._gameToken) return Promise.resolve(null);
    if (this._pendingNetActionQueue && this._pendingNetActionQueue.length > 0) {
      return Promise.resolve(this._pendingNetActionQueue.shift());
    }
    return new Promise(function (resolve) {
      self._pendingNetActionWaiter = resolve;
    });
  };

  AppController.prototype._nextEventId = function () {
    return 'ev_' + (++this._eventSeq) + '_' + Date.now();
  };

  AppController.prototype._recordSeenEventId = function (id) {
    if (!id) return;
    if (this._seenEventSet[id]) return;
    this._seenEventSet[id] = true;
    this._seenEventIds.push(id);
    if (this._seenEventIds.length > 120) {
      var old = this._seenEventIds.shift();
      delete this._seenEventSet[old];
    }
  };

  AppController.prototype._broadcastEvent = function (payload) {
    if (this._onlineMode && this._isOnlineHost && this.netAdapter && typeof this.netAdapter.broadcastEvent === 'function') {
      var out = Object.assign({}, payload || {});
      if (!out.eventId) out.eventId = this._nextEventId();
      var slot = Number.isInteger(out.recipientSlot) ? out.recipientSlot : out.meta && out.meta.recipientSlot;
      this.netAdapter.broadcastEvent(out, slot);
    }
  };

  AppController.prototype._emitNetSync = function (eventType, payload) {
    if (!this._onlineMode || !this.netAdapter) return;
    var p = Object.assign({}, payload || {}, { fromSlotIdx: this._localSlotIdx });
    if (this._isOnlineHost) {
      this._broadcastEvent(Object.assign({ type: eventType }, p));
    } else if (typeof this.netAdapter.sendAction === 'function') {
      this.netAdapter.sendAction({ type: 'RELAY_MIRROR', eventType: eventType, payload: p });
    }
  };

  AppController.prototype._clearSpectatorViewSync = function () {
    if (this._spectatorOverviewSynced && this._overviewActive && this.renderer) {
      this._overviewActive = false;
      this._spectatorOverviewSynced = false;
      this.renderer.setOverviewMode(false);
      Momo.UI.setOverviewUI(false);
      this._stopOverviewMarkerLoop();
    } else {
      this._spectatorOverviewSynced = false;
    }
    if (Momo.UI._spectatorReachableOpen && typeof Momo.UI.hideReachablePanel === 'function') {
      Momo.UI.hideReachablePanel();
      Momo.UI._spectatorReachableOpen = false;
    }
    if (this.renderer && typeof this.renderer.clearReachableHighlights === 'function' && (!this.engine || !this.engine.getState() || this.engine.getState().currentPlayerIdx !== this._localSlotIdx)) {
      this.renderer.clearReachableHighlights();
    }
  };

  AppController.prototype._applySpectatorMirrorEvent = function (eventType, payload) {
    if (!payload || !this.engine) return;
    if (typeof payload.fromSlotIdx === 'number' && payload.fromSlotIdx === this._localSlotIdx) return;
    var curSt = this.engine.getState();
    var curIdx = (this._inEndTurnPersonalPhase && Number.isInteger(this._turnActorIdx))
      ? this._turnActorIdx
      : (curSt ? curSt.currentPlayerIdx : -1);
    // 自分の手番中に遅れて届いた相手の観戦ミラーイベントで自己メニュー/モーダルが潰れないよう保護
    if (eventType !== 'MODAL_MIRROR_CLOSE' && eventType !== 'VIEW_SYNC' && eventType !== 'REACHABLE_MIRROR' && curIdx === this._localSlotIdx) {
      return;
    }
    if (eventType !== 'MODAL_MIRROR_CLOSE' && eventType !== 'VIEW_SYNC' && eventType !== 'REACHABLE_MIRROR' &&
        Number.isInteger(payload.actorIdx) && curIdx >= 0 && payload.actorIdx !== curIdx) return;
    if (eventType === 'MODAL_MIRROR' && payload.spec && typeof Momo.UI.openSpectatorMirrorModal === 'function') {
      Momo.UI.openSpectatorMirrorModal(payload.spec, this.engine);
    } else if (eventType === 'MODAL_CURSOR' && typeof Momo.UI.updateSpectatorCursor === 'function') {
      Momo.UI.updateSpectatorCursor(payload.cursorIdx);
    } else if (eventType === 'MODAL_MIRROR_CLOSE') {
      if (typeof Momo.UI.closePropertyStationMenu === 'function' && Momo.UI._propMenuSpectator) {
        Momo.UI.closePropertyStationMenu(null);
      }
      if (Momo.UI._spectatorMode) {
        Momo.UI.closeModal(null);
      }
    } else if (eventType === 'CMD_CURSOR' && typeof Momo.UI.showSpectatorCommandPeek === 'function') {
      Momo.UI.showSpectatorCommandPeek(payload.actorIdx, payload.actorName, payload.cursorIdx);
    } else if (eventType === 'CMD_PEEK_HIDE' && typeof Momo.UI.hideSpectatorCommandPeek === 'function') {
      Momo.UI.hideSpectatorCommandPeek();
    } else if (eventType === 'REACHABLE_MIRROR') {
      if (curIdx === this._localSlotIdx) return;
      Momo.UI._spectatorReachableOpen = !!payload.open;
      if (payload.open) {
        var rDetails = Array.isArray(payload.details) ? payload.details : [];
        if (typeof Momo.UI.showReachablePanel === 'function') {
          Momo.UI.showReachablePanel(rDetails, {});
        }
        if (this.renderer && typeof this.renderer.showReachableHighlights === 'function') {
          var rNodeIds = [];
          var rDetailsMap = {};
          for (var ri = 0; ri < rDetails.length; ri++) {
            if (rDetails[ri] && rDetails[ri].nodeId) {
              rNodeIds.push(rDetails[ri].nodeId);
              rDetailsMap[rDetails[ri].nodeId] = rDetails[ri];
            }
          }
          this.renderer.showReachableHighlights(rNodeIds, null, rDetailsMap);
        }
      } else {
        if (typeof Momo.UI.hideReachablePanel === 'function') {
          Momo.UI.hideReachablePanel();
        }
        if (this.renderer && typeof this.renderer.clearReachableHighlights === 'function') {
          this.renderer.clearReachableHighlights();
        }
      }
    } else if (eventType === 'REACHABLE_CURSOR' && typeof Momo.UI.updateSpectatorReachableCursor === 'function') {
      Momo.UI.updateSpectatorReachableCursor(payload.cursorIdx);
    } else if (eventType === 'VIEW_SYNC') {
      if (payload.view === 'fullmap') {
        if (curIdx === this._localSlotIdx) return;
        if (!this._overviewActive && this.renderer) {
          this._overviewActive = true;
          this._spectatorOverviewSynced = true;
          this.renderer.setOverviewMode(true);
          var vsSt = this.engine.getState();
          var vsGoal = (Momo.MapData && Momo.MapData.byId && vsSt) ? Momo.MapData.byId[vsSt.goalNodeId] : null;
          var vsLbl = vsGoal ? ((Momo.Util && typeof Momo.Util.formatNodeName === 'function') ? Momo.Util.formatNodeName(vsGoal) : (vsGoal.name || '')) : '';
          Momo.UI.setOverviewUI(true, vsLbl);
          this._startOverviewMarkerLoop();
        }
      } else if (payload.view === 'none') {
        if (this._overviewActive && this._spectatorOverviewSynced && this.renderer) {
          this._overviewActive = false;
          this._spectatorOverviewSynced = false;
          this.renderer.setOverviewMode(false);
          Momo.UI.setOverviewUI(false);
          this._stopOverviewMarkerLoop();
        }
      }
    }
  };

  AppController.prototype._runMirroredModal = async function (actorIdx, spec, openFn) {
    var prevSpec = this._activeMirrorSpec;
    this._activeMirrorSpec = spec;
    if (this._onlineMode) {
      this._emitNetSync('MODAL_MIRROR', { actorIdx: actorIdx, spec: spec });
    }
    try {
      return await openFn();
    } finally {
      this._activeMirrorSpec = prevSpec;
      if (this._onlineMode) {
        if (prevSpec) {
          this._emitNetSync('MODAL_MIRROR', { actorIdx: actorIdx, spec: prevSpec });
        } else {
          this._emitNetSync('MODAL_MIRROR_CLOSE', { actorIdx: actorIdx });
        }
      }
    }
  };

  AppController.prototype._broadcastDiceRoll = function (playerIdx, nodeId, rollRes, cardName) {
    if (!rollRes || !this.engine) return;
    var st = this.engine.getState();
    var p = st && st.players ? st.players[playerIdx] : null;
    var vals = rollRes.diceValues || [1];
    var total = typeof rollRes.totalSteps === 'number'
      ? rollRes.totalSteps
      : vals.reduce(function (a, b) { return a + (Number(b) || 0); }, 0);
    if (typeof Momo.UI.showDiceRollBanner === 'function') {
      Momo.UI.showDiceRollBanner({
        playerIdx: playerIdx,
        playerName: p ? p.name : '',
        diceValues: vals,
        totalSteps: total,
        cardName: cardName || '',
        reveal: false
      });
    }
    this._broadcastEvent({
      type: 'DICE_ROLL',
      playerIdx: playerIdx,
      playerName: p ? p.name : '',
      nodeId: nodeId,
      diceValues: vals,
      totalSteps: total,
      cardName: cardName || ''
    });
  };

  AppController.prototype._revealDiceRollBanner = function (playerIdx, rollRes, cardName) {
    if (!rollRes || !this.engine || typeof Momo.UI.showDiceRollBanner !== 'function') return;
    var st = this.engine.getState();
    var p = st && st.players ? st.players[playerIdx] : null;
    var vals = rollRes.diceValues || [1];
    var total = typeof rollRes.totalSteps === 'number'
      ? rollRes.totalSteps
      : vals.reduce(function (a, b) { return a + (Number(b) || 0); }, 0);
    Momo.UI.showDiceRollBanner({
      playerIdx: playerIdx,
      playerName: p ? p.name : '',
      diceValues: vals,
      totalSteps: total,
      cardName: cardName || '',
      reveal: true
    });
  };

  AppController.prototype._onHostAdvancePrompt = function (promptId, fromSlotIdx) {
    var ap = this._activePrompt;
    if (!ap) return;
    if (promptId && ap.promptId !== promptId) return;
    if (!ap.canAnyoneAdvance && fromSlotIdx !== ap.actorIdx) return;
    if (Momo.UI.isMessageOpen() && Momo.UI.getMessagePromptId() === ap.promptId) {
      if (Momo.UI.isMessageTyping()) {
        Momo.UI.completeMessageTyping();
      }
      this._resolveActivePrompt(ap.promptId);
      return;
    }
    this._resolveActivePrompt(ap.promptId);
  };

  AppController.prototype._resolveActivePrompt = function (promptId) {
    var ap = this._activePrompt;
    if (!ap) return;
    if (promptId && ap.promptId !== promptId) return;
    if (ap.remoteAdvanceTimer) clearTimeout(ap.remoteAdvanceTimer);
    this._activePrompt = null;
    this._broadcastEvent({ type: 'DISMISS_PROMPT', promptId: ap.promptId });
    if (typeof Momo.UI.hideMessage === 'function') {
      Momo.UI.hideMessage();
    }
    if (ap.resolve) ap.resolve();
  };

  AppController.prototype._showSyncedMessage = async function (token, textOrParts, opts) {
    if (token !== this._gameToken) return;
    opts = opts || {};
    var self = this;
    if (this._activePrompt) {
      this._resolveActivePrompt(this._activePrompt.promptId);
    }
    if (typeof Momo.UI.isCutinOpen === 'function' && Momo.UI.isCutinOpen()) {
      Momo.UI.dismissCutin();
    }
    var promptId = 'p_' + (++this._promptSeq);
    var stMsg = this.engine ? this.engine.getState() : null;
    var actorIdx = typeof opts.actorIdx === 'number'
      ? opts.actorIdx
      : ((stMsg && typeof stMsg.currentPlayerIdx === 'number') ? stMsg.currentPlayerIdx : -1);
    var isSharedEvent = !!opts.sharedEvent;
    var actorPlayer = (stMsg && stMsg.players && actorIdx >= 0) ? stMsg.players[actorIdx] : null;
    var actorIsCpu = !actorPlayer || !actorPlayer.isHuman || !!actorPlayer.isCPU;
    var canAnyoneAdvance = isSharedEvent
      ? true
      : (opts.canAnyoneAdvance !== undefined ? !!opts.canAnyoneAdvance : actorIsCpu);
    if (!canAnyoneAdvance && this._onlineMode && this._isOnlineHost && actorIdx >= 0 && actorIdx !== this._localSlotIdx) {
      var member = this._findOnlineMember(actorIdx);
      if (!member || member.connected === false) {
        canAnyoneAdvance = true;
      }
    }
    var speaker = opts.speaker || '';
    var canLocalAdvance = !this._onlineMode || canAnyoneAdvance || actorIdx === this._localSlotIdx;

    var spec = {
      type: 'SHOW_MESSAGE',
      promptId: promptId,
      textOrParts: textOrParts,
      effect: opts.effect || '',
      speaker: speaker,
      actorIdx: actorIdx,
      canAnyoneAdvance: canAnyoneAdvance
    };
    this._broadcastEvent(spec);

    if (typeof Momo.UI.showMessage !== 'function') return;

    var autoCloseMs = 0;
    if (opts.autoCloseMs && opts.autoCloseMs > 0) {
      autoCloseMs = opts.autoCloseMs;
    } else if ((opts.autoAdvance && this._isCpuAutoEnabled()) ||
        (this._onlineMode && (actorIsCpu && actorIdx >= 0 || isSharedEvent && stMsg &&
          stMsg.players.every(function (player) { return !player.isHuman || player.isCPU; })))) {
      autoCloseMs = this._onlineMode ? scaledSpeedMs(CPU_READ_MS, 100) : 1000;
    }

    await new Promise(function (resolve) {
      self._activePrompt = {
        promptId: promptId,
        actorIdx: actorIdx,
        canAnyoneAdvance: canAnyoneAdvance,
        spec: spec,
        resolve: resolve
      };
      var msgPromise = Momo.UI.showMessage(textOrParts, {
        speaker: speaker,
        promptId: promptId,
        effect:opts.effect,
        autoCloseMs: autoCloseMs,
        onAdvance: function () {
          if (!canLocalAdvance) {
            Momo.UI.showToast('相手の操作待ちです');
            return;
          }
          self._resolveActivePrompt(promptId);
        }
      });
      if (msgPromise && typeof msgPromise.then === 'function') {
        msgPromise.then(function () {
          if (self._activePrompt && self._activePrompt.promptId === promptId) {
            var ap = self._activePrompt;
            self._activePrompt = null;
            self._broadcastEvent({ type: 'DISMISS_PROMPT', promptId: ap.promptId });
            if (ap.resolve) ap.resolve();
          }
        });
      }
    });
  };

  AppController.prototype._isCpuAutoEnabled = function () {
    if (this._onlineMode) return this._isOnlineHost;
    return !!(Momo.UI && typeof Momo.UI.getCpuAutoAdvance === 'function' && Momo.UI.getCpuAutoAdvance());
  };

  AppController.prototype._focusCameraSynced = function (nodeId, zoomLevel) {
    var state = this.engine && this.engine.getState();
    if (state) {
      var actor = state.players[Number.isInteger(this._turnActorIdx) ? this._turnActorIdx : state.currentPlayerIdx];
      if (actor) nodeId = actor.nodeId;
    }
    if (!nodeId || this._magnifierActive || this._overviewActive) return;
    if (this.renderer && typeof this.renderer.setCameraFocus === 'function') {
      this.renderer.setCameraFocus(nodeId, zoomLevel || 1.0);
    }
    if (this._onlineMode && this._isOnlineHost) {
      this._broadcastEvent({ type: 'CAMERA_FOCUS', nodeId: nodeId, zoom: zoomLevel || 1.0, actorIdx:this._turnActorIdx });
    }
  };

  AppController.prototype._resolveActiveCutin = function (cutinId) {
    var ac = this._activeCutin;
    if (!ac) return;
    if (cutinId && ac.cutinId !== cutinId) return;
    this._activeCutin = null;
    this._broadcastEvent({ type: 'DISMISS_CUTIN', cutinId: ac.cutinId });
    if (typeof Momo.UI.dismissCutin === 'function') {
      Momo.UI.dismissCutin();
    }
    if (ac.resolve) ac.resolve(true);
  };

  AppController.prototype._resolveActiveGoal16 = function (goal16Id) {
    var ag = this._activeGoal16;
    if (!ag) return;
    if (goal16Id && ag.goal16Id !== goal16Id) return;
    this._activeGoal16 = null;
    this._endSkipVote();
    this._broadcastEvent({ type: 'DISMISS_GOAL16', goal16Id: ag.goal16Id });
    if (typeof Momo.UI.dismissGoalNewsRoulette === 'function') {
      Momo.UI.dismissGoalNewsRoulette();
    }
    if (typeof Momo.UI.dismissGoal16Roulette === 'function') {
      Momo.UI.dismissGoal16Roulette();
    }
    if (ag.resolve) ag.resolve(true);
  };

  AppController.prototype._runSyncedGoal16Roulette = async function (token, goalEvent, isCPU) {
    if (token !== this._gameToken || !goalEvent) return;
    var hasNews = typeof Momo.UI.showGoalNewsRoulette === 'function';
    var has16 = typeof Momo.UI.showGoal16Roulette === 'function';
    if (!hasNews && !has16) return;
    var cands = Array.isArray(goalEvent.candidates) && goalEvent.candidates.length > 0
      ? goalEvent.candidates
      : (Array.isArray(goalEvent.roulette16) ? goalEvent.roulette16 : []);
    if (cands.length === 0) return;
    var self = this;
    var autoPickMs = (isCPU && this._isCpuAutoEnabled()) ? scaledSpeedMs(CPU_READ_MS, 120) : 0;
    var goal16Id = 'g16_' + (++this._goal16Seq);
    if (this._activeGoal16) this._resolveActiveGoal16(this._activeGoal16.goal16Id);

    this._broadcastEvent({
      type: 'GOAL_16_ROULETTE',
      goal16Id: goal16Id,
      goalEvent: goalEvent,
      autoCloseMs: autoPickMs
    });

    await new Promise(function (resolve) {
      var done = false;
      function finish() {
        if (done) return;
        done = true;
        self._endSkipVote();
        if (self._activeGoal16 && self._activeGoal16.goal16Id === goal16Id) {
          self._activeGoal16 = null;
        }
        resolve(true);
      }
      self._activeGoal16 = {
        goal16Id: goal16Id,
        resolve: finish
      };
      self._beginSkipVote(function () {
        self._resolveActiveGoal16(goal16Id);
      });
      var p = hasNews
        ? Momo.UI.showGoalNewsRoulette({
            candidates: cands,
            winnerId: goalEvent.newGoalNodeId || goalEvent.winnerId,
            winnerName: goalEvent.newGoalName || goalEvent.winnerName,
            bonus: typeof goalEvent.newGoalBonus === 'number' ? goalEvent.newGoalBonus : goalEvent.bonus,
            autoCloseMs: autoPickMs,
            onSkipVote: function () {
              self._castSkipVote(self._localSlotIdx);
            },
            onConfirm: function () {
              self._resolveActiveGoal16(goal16Id);
            }
          })
        : Momo.UI.showGoal16Roulette(goalEvent, autoPickMs, {
            onConfirm: function () {
              self._resolveActiveGoal16(goal16Id);
            }
          });
      if (p && typeof p.then === 'function') {
        p.then(function () {
          if (self._activeGoal16 && self._activeGoal16.goal16Id === goal16Id) {
            self._resolveActiveGoal16(goal16Id);
          } else {
            finish();
          }
        });
      }
    });
  };

  AppController.prototype._showCpuMirroredStep = async function (token, actorIdx, spec, messageParts) {
    if (token !== this._gameToken || !this.engine) return;
    var st = this.engine.getState();
    var actor = st && st.players ? st.players[actorIdx] : null;
    var actorName = (spec && spec.actorName) || (actor ? actor.name : '') || ((actorIdx + 1) + 'P');
    var fullSpec = Object.assign({ actorIdx: actorIdx, actorName: actorName }, spec || {});

    try {
      if (fullSpec.kind === 'command') {
        if (typeof Momo.UI.showSpectatorCommandPeek === 'function') {
          Momo.UI.showSpectatorCommandPeek(actorIdx, actorName, fullSpec.cursorIdx || 0);
        }
        if (this._onlineMode) {
          this._broadcastEvent({
            type: 'CMD_CURSOR',
            actorIdx: actorIdx,
            actorName: actorName,
            cursorIdx: fullSpec.cursorIdx || 0
          });
        }
      } else {
        if (typeof Momo.UI.openSpectatorMirrorModal === 'function') {
          Momo.UI.openSpectatorMirrorModal(fullSpec, this.engine);
        }
        if (this._onlineMode) {
          this._broadcastEvent({
            type: 'MODAL_MIRROR',
            actorIdx: actorIdx,
            spec: fullSpec
          });
          if (typeof fullSpec.cursorIdx === 'number') {
            this._broadcastEvent({
              type: 'MODAL_CURSOR',
              actorIdx: actorIdx,
              cursorIdx: fullSpec.cursorIdx
            });
          }
        }
      }

      if (token !== this._gameToken) return;
      await this._showSyncedMessage(token, messageParts, {
        speaker: actorName + '社長',
        actorIdx: actorIdx,
        canAnyoneAdvance: true,
        autoAdvance: true
      });
    } finally {
      if (fullSpec.kind === 'command') {
        if (typeof Momo.UI.hideSpectatorCommandPeek === 'function') {
          Momo.UI.hideSpectatorCommandPeek();
        }
        if (this._onlineMode) {
          this._broadcastEvent({ type: 'CMD_PEEK_HIDE', actorIdx: actorIdx });
        }
      } else {
        if (typeof Momo.UI.closePropertyStationMenu === 'function' && Momo.UI._propMenuSpectator) {
          Momo.UI.closePropertyStationMenu(null);
        }
        if (Momo.UI._spectatorMode && typeof Momo.UI.closeModal === 'function') {
          Momo.UI.closeModal(null);
        }
        if (this._onlineMode) {
          this._broadcastEvent({ type: 'MODAL_MIRROR_CLOSE', actorIdx: actorIdx });
        }
      }
    }
  };

  AppController.prototype._announceCardUsed = async function (token, playerIdx, cardName, cardDef, isCPU, fallbackDesc) {
    if (token !== this._gameToken || !this.engine) return;
    var st = this.engine.getState();
    var p = st && st.players ? st.players[playerIdx] : null;
    var pName = p ? p.name : ((playerIdx + 1) + 'P');
    var cName = cardName || (cardDef && cardDef.name) || 'カード';
    var desc = (cardDef && cardDef.desc) || fallbackDesc || '';
    var text = pName + '社長は 「' + cName + '」を 使った！' + (desc ? ('\n（' + desc + '）') : '');
    await this._showSyncedMessage(token, text, {
      speaker: pName + '社長（カード使用）',
      actorIdx: playerIdx,
      canAnyoneAdvance: !!isCPU,
      autoAdvance: !!isCPU
    });
  };

  AppController.prototype._runSyncedRoulette = async function (token, cfg, actorIdx, isCPU) {
    var items = (cfg && Array.isArray(cfg.items) && cfg.items.length > 0) ? cfg.items : [0];
    if (token !== this._gameToken) return 0;
    if (typeof Momo.UI.startRoulette !== 'function') return Math.floor(Math.random() * items.length);
    var self = this;
    var rouletteId = 'r_' + (++this._rouletteSeq);
    var cpuAuto = !!isCPU && this._isCpuAutoEnabled();
    var canAnyoneStop = !!isCPU && !cpuAuto;
    var canStopLocal = canAnyoneStop || (!isCPU && (!this._onlineMode || actorIdx === this._localSlotIdx));
    var stopRequested = false;
    var resolvedLandedIdx = 0;

    this._broadcastEvent({
      type: 'ROULETTE_START',
      rouletteId: rouletteId,
      kind: cfg.kind,
      items: items,
      actorName: cfg.actorName || '',
      actorIdx: actorIdx,
      canAnyoneStop: canAnyoneStop
    });

    function triggerStop(explicitIndex) {
      if (stopRequested) return;
      stopRequested = true;
      self._pendingRouletteStop = null;
      var targetIdx = (typeof explicitIndex === 'number' && isFinite(explicitIndex) && explicitIndex >= 0 && explicitIndex < items.length)
        ? Math.floor(explicitIndex)
        : undefined;
      var landed = 0;
      if (typeof Momo.UI.stopRoulette === 'function') {
        var rVal = (targetIdx !== undefined) ? Momo.UI.stopRoulette(targetIdx) : Momo.UI.stopRoulette();
        if (typeof rVal === 'number' && isFinite(rVal)) {
          landed = ((Math.floor(rVal) % items.length) + items.length) % items.length;
        } else if (targetIdx !== undefined) {
          landed = targetIdx;
        }
      } else if (targetIdx !== undefined) {
        landed = targetIdx;
      }
      resolvedLandedIdx = landed;
      self._broadcastEvent({
        type: 'ROULETTE_STOP',
        rouletteId: rouletteId,
        landedIndex: landed,
        winnerIndex: landed
      });
    }

    if (!cpuAuto) {
      this._pendingRouletteStop = {
        rouletteId: rouletteId,
        actorIdx: actorIdx,
        canAnyoneStop: canAnyoneStop,
        stop: triggerStop
      };
    }

    var ctrl = Momo.UI.startRoulette({
      kind: cfg.kind,
      items: items,
      actorName: cfg.actorName || '',
      canStop: canStopLocal,
      resultHoldMs: isCPU ? scaledSpeedMs(CPU_READ_MS, 80) : scaledSpeedMs(420, 120),
      onStopRequest: function () {
        if (canStopLocal) triggerStop();
      }
    });

    if (cpuAuto) {
      await sleep(scaledSpeedMs(CPU_READ_MS, 80));
      if (token !== this._gameToken) {
        if (typeof Momo.UI.hideRoulette === 'function') Momo.UI.hideRoulette();
        return 0;
      }
      triggerStop();
    } else if (isCPU && this._onlineMode) {
      // Online CPU: auto-stop smoothly after scaled spin time if nobody clicks earlier
      setTimeout(function () {
        if (token === self._gameToken && !stopRequested) {
          triggerStop();
        }
      }, scaledSpeedMs(850, 220));
    } else if (!isCPU && this._onlineMode && this._isOnlineHost && actorIdx !== this._localSlotIdx) {
      var member = this._findOnlineMember(actorIdx);
      if (!member || member.connected === false) {
        await sleep(scaledSpeedMs(600, 180));
        if (token === this._gameToken && !stopRequested) triggerStop();
      }
    }

    var res = await ctrl.done;
    this._pendingRouletteStop = null;
    if (typeof res === 'number' && isFinite(res)) {
      return ((Math.floor(res) % items.length) + items.length) % items.length;
    }
    return resolvedLandedIdx;
  };

  AppController.prototype._showSyncedCutin = async function (token, cutinData) {
    if (token !== this._gameToken) return;
    var self = this;
    var cd = Object.assign({}, cutinData || {});
    var waitForClick = !!cd.waitForClick || cd.autoCloseMs === 0 || (cd.isCPU && !this._isCpuAutoEnabled());
    if (waitForClick) {
      cd.autoCloseMs = 0;
    } else if (cd.isCPU) {
      if (cd.readDelayMs > 0) cd.readDelayMs = scaledSpeedMs(cd.readDelayMs, 120);
    }

    var cutinId = 'c_' + (++this._cutinSeq);
    cd.cutinId = cutinId;
    if (this._activeCutin) this._resolveActiveCutin(this._activeCutin.cutinId);

    this._broadcastEvent({ type: 'CUTIN', cutinData: cd });
    if (!waitForClick) {
      await Momo.UI.showCutin(cd);
      return;
    }

    await new Promise(function (resolve) {
      var done = false;
      function finish() {
        if (done) return;
        done = true;
        if (self._activeCutin && self._activeCutin.cutinId === cutinId) {
          self._activeCutin = null;
        }
        resolve(true);
      }
      self._activeCutin = {
        cutinId: cutinId,
        resolve: finish
      };
      cd.onAdvance = function () {
        self._resolveActiveCutin(cutinId);
      };
      var p = Momo.UI.showCutin(cd);
      if (p && typeof p.then === 'function') {
        p.then(function () {
          if (self._activeCutin && self._activeCutin.cutinId === cutinId) {
            self._resolveActiveCutin(cutinId);
          } else {
            finish();
          }
        });
      }
    });
  };

  AppController.prototype._showSyncedCharEntrance = async function (token, opts) {
    if (token !== this._gameToken) return;
    var o = Object.assign({}, opts || {});
    if (o.autoAdvance && this._isCpuAutoEnabled()) {
      o.autoCloseMs = scaledSpeedMs(o.autoCloseMs || CPU_READ_MS, 120);
    } else if (o.autoAdvance && !this._isCpuAutoEnabled()) {
      o.autoCloseMs = 0;
    }
    if (o.focusNodeId) {
      this._focusCameraSynced(o.focusNodeId, 1.32);
    }
    if (!this._onlineMode && typeof Momo.UI.showCharEntrance === 'function') {
      await Momo.UI.showCharEntrance(o);
      return;
    }
    this._broadcastEvent({ type: 'CHAR_ENTRANCE', opts: o });
    if (typeof Momo.UI.renderCharEntranceVisual === 'function') {
      Momo.UI.renderCharEntranceVisual(o);
    }
    await this._showSyncedMessage(token, o.quote || o.text || o.title || '', {
      speaker: o.speaker || o.name || o.badge || '',
      actorIdx: typeof o.actorIdx === 'number' ? o.actorIdx : (typeof o.targetIdx === 'number' ? o.targetIdx : -1),
      sharedEvent: o.sharedEvent !== undefined ? !!o.sharedEvent : true,
      canAnyoneAdvance: o.canAnyoneAdvance !== undefined ? !!o.canAnyoneAdvance : true,
      autoAdvance: !!o.autoAdvance
    });
    if (typeof Momo.UI.hideCharEntrance === 'function') Momo.UI.hideCharEntrance();
    this._broadcastEvent({ type: 'HIDE_OVERLAYS' });
  };

  AppController.prototype._showSyncedMonthBanner = async function (token, month, quote, cpuReadMs) {
    if (token !== this._gameToken) return;
    if (!this._onlineMode && typeof Momo.UI.showMonthTransitionBanner === 'function') {
      await Momo.UI.showMonthTransitionBanner(month, quote, cpuReadMs ? 1000 : 0);
      return;
    }
    this._broadcastEvent({ type: 'MONTH_BANNER', month: month, quote: quote || '' });
    if (typeof Momo.UI.playMonthCurtainTransition === 'function') {
      await Momo.UI.playMonthCurtainTransition(month);
    }
    var qTxt = quote || (Momo.Illustrations && Momo.Illustrations.getMonthQuote ? Momo.Illustrations.getMonthQuote(month) : '');
    await this._showSyncedMessage(token, '社長のみなさん！  ' + month + '月ですよ〜！' + (qTxt ? ('\n' + qTxt) : ''), {
      speaker: 'オートセーブ中',
      sharedEvent: true,
      canAnyoneAdvance: true
    });
    this._broadcastEvent({ type: 'MONTH_EXIT' });
    if (typeof Momo.UI.playMonthExitCurtainTransition === 'function') {
      await Momo.UI.playMonthExitCurtainTransition();
    } else if (typeof Momo.UI.hideMonthTransitionBanner === 'function') {
      Momo.UI.hideMonthTransitionBanner();
    }
    this._broadcastEvent({ type: 'HIDE_OVERLAYS' });
  };

  AppController.prototype._runTurnLoop = async function (token) {
    while (token === this._gameToken && this.engine) {
      try {
        var state = this.engine.getState();
        if (!state || state.phase === 'game_over') break;

        var pIdx = state.currentPlayerIdx;
        var player = state.players[pIdx];
        var rejoin = this._deferredOnlineRejoin;
        if (rejoin && rejoin.token === token) {
          rejoin.slots.forEach(function (slot) {
            var returningPlayer = state.players[slot];
            var returningMember = this._findOnlineMember(slot);
            if (returningPlayer && returningMember && returningMember.connected !== false) {
              returningPlayer.isHuman = true;
              returningPlayer.isCPU = false;
            }
          }, this);
          this._deferredOnlineRejoin = null;
        }
        this._inEndTurnPersonalPhase = false;
        this._turnActorIdx = pIdx;
        this._remoteCommandOpen = false;

        this._clearBoardOverlays();
        this._syncVisuals(true);
        this._broadcastState({ event: 'turn_start', playerIdx: pIdx });

        if (player.sleepTurns > 0) {
          Momo.UI.setTurnControlMode('busy', { statusText: player.name + '社長は冬眠中…' });
          await this._showSyncedCutin(token, {
            sceneType: 'card_cutin',
            charId: player.charId || 'momotaro',
            badge: '冬眠中',
            title: player.name + '社長はお休み！',
            text: player.name + '社長はすやすや冬眠しているため、このターンは行動できません！',
            kind: 'bad',
            autoCloseMs: 1050
          });
          if (token !== this._gameToken) return;
          await this._showSyncedMessage(token, player.name + '社長は すやすや冬眠中… このターンは お休み！', {
            speaker: player.name + '社長',
            actorIdx: pIdx,
            canAnyoneAdvance: (!player.isHuman || !!player.isCPU),
            autoAdvance: (!player.isHuman || !!player.isCPU)
          });
          if (token !== this._gameToken) return;
          this.engine.rollDiceForCurrentPlayer(null);
        } else if (this._onlineMode && this._isOnlineHost && player.isHuman && !player.isCPU && pIdx !== this._localSlotIdx) {
          var onlineMember = this._findOnlineMember(pIdx);
          if (!onlineMember || onlineMember.connected === false) {
            player.isHuman = false;
            player.isCPU = true;
            if (!player.cpuType) player.cpuType = 'akaoni';
            Momo.UI.showToast(player.name + 'が切断中のためCPUが代行します');
            this._broadcastState({ event: 'cpu_takeover', playerIdx: pIdx });
            await this._executeCPUTurn(token, pIdx);
          } else {
            await this._executeRemoteGuestTurn(token, pIdx);
          }
        } else if (player.isHuman && !player.isCPU) {
          await this._executeHumanTurn(token, pIdx);
        } else {
          await this._executeCPUTurn(token, pIdx);
        }

        if (token !== this._gameToken) return;

        var curPlayerEnd = this.engine.getState().players[pIdx];
        var endIsCpu = !curPlayerEnd || !curPlayerEnd.isHuman || !!curPlayerEnd.isCPU;
        var finished = await this._handleEndTurn(token, endIsCpu);
        if (finished === 'stop' || token !== this._gameToken) return;
      } catch (err) {
        console.error('[Momo] Turn loop error:', err);
        this._inEndTurnPersonalPhase = false;
        this._waitingRemoteSlot = -1;
        this._commandBusy = false;
        this._cancelPendingWaiters();
        this._clearBoardOverlays();
        if (typeof Momo.UI.showToast === 'function') {
          Momo.UI.showToast('進行エラーを復旧しました');
        }
        await sleep(300);
      }
    }
  };

  AppController.prototype._findOnlineMember = function (slotIdx) {
    if (!this.netAdapter) return null;
    var info = this.netAdapter.getLobbyInfo();
    var list = info.members || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].slotIdx === slotIdx) return list[i];
    }
    return null;
  };

  /* ---------------------------------------------------------
     Local Human Turn Execution
     --------------------------------------------------------- */
  AppController.prototype._executeHumanTurn = async function (token, playerIdx) {
    var turnActionDone = false;

    while (!turnActionDone && token === this._gameToken) {
      var state = this.engine.getState();
      var player = state.players[playerIdx];
      this._commandBusy = false;
      if (Momo.UI.isCutinOpen()) Momo.UI.dismissCutin();
      if (typeof Momo.UI.hideMessage === 'function' && Momo.UI.isMessageOpen()) Momo.UI.hideMessage();
      this._syncVisuals(true);
      Momo.UI.setTurnControlMode('command');
      if (this._onlineMode) {
        this._emitNetSync('CMD_CURSOR', {
          actorIdx: playerIdx,
          actorName: player.name,
          cursorIdx: Momo.UI.cmdCursor || 0
        });
      }

      var cmdInput = await new Promise(function (resolve) {
        this._pendingHumanWaiter = resolve;
      }.bind(this));
      if (this._onlineMode) {
        this._emitNetSync('CMD_PEEK_HIDE', { actorIdx: playerIdx });
      }
      if (token !== this._gameToken || !cmdInput) return;

      this._commandBusy = true;
      try {
        if (cmdInput.cmd === 'company') {
          await Momo.UI.openCompanyDetailsModal(state, this.engine, playerIdx);
          continue;
        }
        if (cmdInput.cmd === 'other') {
          await this._openOtherMenu();
          continue;
        }
        if (cmdInput.cmd === 'cards') {
          var bagOpts = this._getTurnCardBagOptions(player);
          var bagRes = await this._runMirroredModal(playerIdx, {
            kind: 'card_bag',
            actorIdx: playerIdx,
            actorName: player.name,
            options: bagOpts
          }, function () {
            return Momo.UI.openCardBagModal(player, bagOpts);
          });
          if (token !== this._gameToken) return;
          if (!bagRes || bagRes.action !== 'use' || !bagRes.cardUid) continue;

          var cardOutcome = await this._handleHumanUseCard(token, playerIdx, bagRes.cardUid);
          if (token !== this._gameToken) return;
          if (!cardOutcome.consumedTurn) continue;

          if (cardOutcome.enterMoving && cardOutcome.rollResult) {
            await this._handleHumanMovement(token, playerIdx, cardOutcome.rollResult);
            if (token !== this._gameToken) return;
            var stopResCard = this.engine.resolveStopOnNode(this.engine.getState().players[playerIdx].nodeId);
            await this._handleStopResult(token, playerIdx, stopResCard, false);
          }
          turnActionDone = true;
          continue;
        }

        if (cmdInput.cmd === 'roll') {
          Momo.UI.setTurnControlMode('rolling');
          var rollRes = this.engine.rollDiceForCurrentPlayer(null);
          if (!rollRes || !rollRes.ok) {
            Momo.UI.showToast((rollRes && rollRes.reason) || 'サイコロをふれませんでした');
            continue;
          }
          if (rollRes.skipped || rollRes.totalSteps <= 0) {
            await this._showSyncedMessage(token, (player.name + '社長は ') + (rollRes.reason || 'このターンは動けません！'), {
              speaker: player.name + '社長',
              actorIdx: playerIdx,
              canAnyoneAdvance: false
            });
            turnActionDone = true;
            continue;
          }
          this._broadcastDiceRoll(playerIdx, player.nodeId, rollRes, '');
          this._broadcastState({ event: 'moving', playerIdx: playerIdx });
          if (this.renderer) {
            this.renderer.setCameraFocus(player.nodeId, 1.0);
            await this.renderer.animateRollDice(rollRes.diceValues);
          }
          if (token !== this._gameToken) return;
          this._revealDiceRollBanner(playerIdx, rollRes, '');

          await this._handleHumanMovement(token, playerIdx, rollRes);
          if (token !== this._gameToken) return;

          var stopRes = this.engine.resolveStopOnNode(this.engine.getState().players[playerIdx].nodeId);
          await this._handleStopResult(token, playerIdx, stopRes, false);
          turnActionDone = true;
        }
      } catch (err) {
        console.error('[Momo] Command handler error:', err);
        Momo.UI.showToast('操作中にエラーが発生したためメニューへ戻りました');
      } finally {
        this._commandBusy = false;
      }
    }
  };

  AppController.prototype._getTurnCardBagOptions = function (player) {
    var opts = { disableMove:player.gyuhoTurns > 0 };
    if (this.engine.getTurnMovementLimit(player.idx) < 6) {
      opts.subtitle = '進めるマスが少ないため、移動カードは使えません。';
      opts.disabledCardUids = player.cards.filter(function (card) {
        return !this.engine.canUseCard(player.idx, card.uid).ok;
      }, this).map(function (card) { return card.uid; });
    }
    return opts;
  };

  AppController.prototype._pickUnchiTile = function (player) {
    return this._runMirroredModal(player.idx, {
      kind:'unchi_tile', actorIdx:player.idx, actorName:player.name
    }, function () { return Momo.UI.openUnchiTargetModal(this.engine); }.bind(this));
  };

  var REGION_LABELS_JA = {
    hokkaido: '北海道',
    tohoku: '東北',
    kanto: '関東',
    chubu: '中部',
    kansai: '近畿',
    kinki: '近畿',
    chugoku: '中国',
    shikoku: '四国',
    kyushu: '九州',
    okinawa: '沖縄',
    overseas: '海外',
    air: '空路',
    galaxy: '銀河鉄道',
    bombiras: 'ボンビラス星'
  };

  function formatRegionJa(reg) {
    if (!reg) return '';
    return REGION_LABELS_JA[reg] || reg;
  }

  AppController.prototype._buildWarpCandidatesForCard = function (cardId, playerIdx) {
    if (!this.engine || !Momo.MapData || !Array.isArray(Momo.MapData.nodes)) return [];
    if (typeof this.engine.getWarpCandidatesForCard === 'function') {
      var engCands = this.engine.getWarpCandidatesForCard(cardId, playerIdx);
      if (Array.isArray(engCands) && engCands.length > 0) {
        return engCands.map(function (c) {
          var regLabelE = formatRegionJa(c.region);
          var ndE = Momo.MapData.byId ? Momo.MapData.byId[c.nodeId || c.id] : null;
          var nameE = c.name || (ndE ? ((Momo.Util && typeof Momo.Util.formatNodeName === 'function') ? Momo.Util.formatNodeName(ndE, ndE.id) : ndE.name) : (c.nodeId || c.id));
          return {
            id: c.id || c.nodeId,
            nodeId: c.nodeId || c.id,
            name: nameE,
            sub: c.sub || ((cardId === 'hoshi_tobi' ? 'カード駅' : '物件駅') + (regLabelE ? ' / ' + regLabelE : '')),
            distToGoal: typeof c.distToGoal === 'number' ? c.distToGoal : 999
          };
        });
      }
    }
    var st = this.engine.getState();
    var p = st && st.players ? st.players[playerIdx] : null;
    if (!st || !p) return [];
    var curId = p.nodeId;
    var goalId = st.goalNodeId;
    var nodes = Momo.MapData.nodes;
    var out = [];

    if (cardId === 'hoshi_tobi') {
      for (var i = 0; i < nodes.length; i++) {
        var hn = nodes[i];
        if (!hn || hn.id === curId || !hn.name || hn.region === 'galaxy' || hn.region === 'bombiras') continue;
        if (hn.type === 'card_shop' || hn.type === 'nice_card') {
          var regLabelH = formatRegionJa(hn.region);
          var hName = (Momo.Util && typeof Momo.Util.formatNodeName === 'function') ? Momo.Util.formatNodeName(hn, hn.id) : hn.name;
          out.push({
            id: hn.id,
            nodeId: hn.id,
            name: hName,
            sub: (hn.type === 'nice_card' ? 'ナイスカード駅' : 'カード売場') + (regLabelH ? ' / ' + regLabelH : ''),
            distToGoal: this.engine.getShortestDistance(hn.id, goalId)
          });
        }
      }
      out.sort(function (a, b) { return (a.distToGoal || 999) - (b.distToGoal || 999); });
      return out;
    }

    return out;
  };

  AppController.prototype._handleHumanUseCard = async function (token, playerIdx, cardUid) {
    var state = this.engine.getState();
    var player = state.players[playerIdx];
    var check = this.engine.canUseCard(playerIdx, cardUid);
    if (!check || !check.ok) {
      Momo.UI.showToast((check && check.reason) || 'このカードは使えません');
      return { consumedTurn: false };
    }

    var payload = {};
    if ((check.def && (check.def.id === 'hoshi_tobi' || check.def.id === 'bukken_tobi' || check.def.id === 'bukken_tobi_shuyu')) || check.targetType === 'station') {
      var warpCands = this._buildWarpCandidatesForCard(check.def.id, playerIdx);
      if (warpCands.length > 0) {
        var gNodeW = Momo.MapData && Momo.MapData.byId ? Momo.MapData.byId[state.goalNodeId] : null;
        var gNodeLblW = gNodeW ? ((Momo.Util && typeof Momo.Util.formatNodeName === 'function') ? Momo.Util.formatNodeName(gNodeW) : (gNodeW.name || '')) : '';
        var wSub = '飛び先の駅を選んでください（現在の目的地: ' + gNodeLblW + '）';
        var chosenWarp = await this._runMirroredModal(playerIdx, {
          kind: 'warp_station',
          actorIdx: playerIdx,
          actorName: player.name,
          title: check.def.name,
          subtitle: wSub,
          candidates: warpCands
        }, function () {
          return Momo.UI.openWarpStationModal(player, check.def.name, wSub, warpCands);
        });
        if (!chosenWarp || token !== this._gameToken) return { consumedTurn: false };
        payload.nodeId = chosenWarp;
      }
    } else if (check.targetType === 'unchi_tile') {
      payload.nodeId = await this._pickUnchiTile(player);
      if (!payload.nodeId || token !== this._gameToken) return { consumedTurn:false };
    } else if (check.targetType === 'dice_value') {
      var chosen = await this._runMirroredModal(playerIdx, {
        kind: 'custom_dice',
        actorIdx: playerIdx,
        actorName: player.name,
        cardName: check.def.name
      }, function () {
        return Momo.UI.openCustomDiceModal(player, check.def.name);
      });
      if (!chosen) return { consumedTurn: false };
      payload.steps = chosen;
    } else if (check.targetType === 'own_card') {
      var copyOpts = {
        discardMode: true,
        excludeUid: cardUid,
        title: 'ダビングするカードを選択',
        subtitle: '複製したいカードを選んでください'
      };
      var copyPick = await this._runMirroredModal(playerIdx, {
        kind: 'card_bag',
        actorIdx: playerIdx,
        actorName: player.name,
        options: copyOpts
      }, function () {
        return Momo.UI.openCardBagModal(player, copyOpts);
      });
      if (!copyPick || !copyPick.cardUid) return { consumedTurn: false };
      payload.targetCardUid = copyPick.cardUid;
    } else if (check.targetType === 'player') {
      var targetIdx = await this._runMirroredModal(playerIdx, {
        kind: 'target_player',
        actorIdx: playerIdx,
        actorName: player.name,
        title: check.def.name,
        subtitle: check.def.desc
      }, function () {
        return Momo.UI.openTargetPlayerModal(state.players, playerIdx, check.def.name, check.def.desc);
      });
      if (targetIdx === null || targetIdx === undefined) return { consumedTurn: false };
      payload.targetIdx = targetIdx;
    }

    var res = this.engine.useCard(playerIdx, cardUid, payload);
    if (!res || !res.ok) {
      Momo.UI.showToast((res && res.reason) || 'カードの発動に失敗しました');
      return { consumedTurn: false };
    }

    if (res.effectType === 'roll') {
      this._broadcastState({ event: 'card_roll_announce', playerIdx: playerIdx });
      await this._announceCardUsed(token, playerIdx, res.cardName, check.def, false, res.message);
      if (token !== this._gameToken) return { consumedTurn: true };
      var r = res.rollResult;
      Momo.UI.setTurnControlMode('rolling');
      this._broadcastDiceRoll(playerIdx, player.nodeId, r, res.cardName || '');
      this._broadcastState({ event: 'moving', playerIdx: playerIdx });
      if (this.renderer) {
        this._focusCameraSynced(player.nodeId, 1.0);
        await this.renderer.animateRollDice(r.diceValues);
      }
      if (token !== this._gameToken) return { consumedTurn: true };
      this._revealDiceRollBanner(playerIdx, r, res.cardName || '');
      if (r.cardBroken) {
        Momo.UI.showToast((res.cardName || '周遊カード') + ' が割れてしまいました！');
      }
      return { consumedTurn: true, enterMoving: true, rollResult: r };
    }

    this._broadcastState({ event: 'card_used', message: res.message || res.cardName });
    this._syncVisuals(true);

    if (res.effectType === 'ashibumi') {
      await this._showSyncedCutin(token, {
        sceneType: 'card_cutin',
        charId: player.charId || 'momotaro',
        badge: 'カード発動',
        title: res.cardName,
        text: '足踏みカードで現在地にそのまま止まりました！',
        kind: 'good',
        autoCloseMs: 1100
      });
      if (token !== this._gameToken) return { consumedTurn: true };
      await this._handleStopResult(token, playerIdx, res.stopResult, false);
      return { consumedTurn: true };
    }

    if (res.openCardBank || res.action === 'open_card_bank') {
      if (typeof Momo.UI.showCardBankModal === 'function') {
        var bankEngine = this._cardStationProxy(playerIdx);
        await this._runMirroredModal(playerIdx, { kind: 'card_bank', actorIdx: playerIdx, actorName: player.name },
          function () { return Momo.UI.showCardBankModal(bankEngine, playerIdx); });
      }
      return { consumedTurn: false };
    }

    if (res.isGalaxyWarp) {
      if (this.renderer && this.renderer.flyHelicopterTo) await this.renderer.flyHelicopterTo('galaxy_1', 900);
      this._syncVisuals(true);
      Momo.UI.triggerImpactFX({ theme: 'purple', flash: 'white', telop: '銀河鉄道 出発！！', sub: '全21マスの宇宙路線へ突入！青マス収入5倍！！', speedlines: true, particles: 'sparkle', duration: 1800 });
      this._broadcastEvent({ type: 'VFX', opts: { theme: 'purple', flash: 'white', telop: '銀河鉄道 出発！！', sub: '青マス5倍＆終点で目的地直行！', speedlines: true, particles: 'sparkle', duration: 1800 } });
      await this._showSyncedCutin(token, {
        sceneType: 'galaxy_cutin',
        charId: 'momotaro',
        badge: '銀河鉄道カード',
        title: '宇宙路線「銀河鉄道」へ出発！',
        text: '全21マスの星屑レール！太陽駅ゴールで目的地直行！',
        kind: 'good',
        autoCloseMs: 1400
      });
      return { consumedTurn: true };
    }

    if (res.isChouZekkocho || res.isZekkocho) {
      var isChou = !!res.isChouZekkocho;
      var zVfx = {
        theme: isChou ? 'rainbow' : 'gold',
        flash: 'gold',
        telop: isChou ? '超・絶好調！！' : '絶好調！！',
        sub: player.name + '社長が' + (isChou ? 'サイコロ8個・青4倍の無敵モード突入！' : '青3倍＆駅格上げ・悪魔自動消去！'),
        speedlines: true,
        particles: isChou ? 'confetti' : 'sparkle',
        shake: 'light',
        duration: 1850
      };
      Momo.UI.triggerImpactFX(zVfx);
      this._broadcastEvent({ type: 'VFX', opts: zVfx });
      await this._showSyncedCutin(token, {
        sceneType: isChou ? 'chou_zekkocho_cutin' : 'zekkocho_cutin',
        charId: isChou ? 'chou_zekkocho' : 'zekkocho',
        badge: isChou ? '虹オーラ発動' : '好調オーラ',
        title: player.name + '社長 ' + (isChou ? '超・絶好調！！' : '絶好調！！'),
        text: zVfx.sub,
        kind: 'good',
        autoCloseMs: 1400
      });
      return { consumedTurn: false };
    }

    if (res.isHelicopterFlight && (res.destNodeId || res.movedTo)) {
      var hTarget = res.destNodeId || res.movedTo;
      if (this.renderer && this.renderer.flyHelicopterTo) await this.renderer.flyHelicopterTo(hTarget, scaledSpeedMs(1050, 260));
      this._syncVisuals(true);
      if (res.bombyTransfer) this._announceBombyTransfer(res.bombyTransfer);
      var holeMsg = res.holeInOne ? ('【ホールインワン！！】目的地直撃ボーナス +' + Momo.Util.formatMoney(res.holeInOneBonus || 5000) + '！！') : ('目的地まであと ' + (typeof res.distToGoal === 'number' ? res.distToGoal : '?') + 'マス！');
      var hVfx = { theme: 'cyan', flash: 'white', telop: res.holeInOne ? 'ホールインワン！！' : 'ヘリ空輸到着！！', sub: (res.destName || hTarget) + ' に着陸！（' + holeMsg + '）', speedlines: true, particles: 'sparkle', duration: 1700 };
      Momo.UI.triggerImpactFX(hVfx);
      this._broadcastEvent({ type: 'VFX', opts: hVfx });
      await this._showSyncedCutin(token, {
        sceneType: 'helicopter_cutin',
        charId: player.charId || 'momotaro',
        badge: 'ヘリコプター空輸',
        title: (res.destName || hTarget) + ' に空輸完了！',
        text: holeMsg,
        kind: 'good',
        autoCloseMs: 1400
      });
      if (res.needsStopResolve && token === this._gameToken) {
        var stStop = this.engine.resolveStopOnNode(hTarget);
        if (stStop) await this._handleStopResult(token, playerIdx, stStop, false);
      } else if (res.stopResult && token === this._gameToken) {
        await this._handleStopResult(token, playerIdx, res.stopResult, false);
      }
      return { consumedTurn: true };
    }

    if (res.effectType === 'open_card_bank') {
      await this._handleShopFlow(token, playerIdx, res.shopCards || []);
      return { consumedTurn: true };
    }

    if (res.effectType === 'warp') {
      if (this.renderer && res.movedTo) {
        this.renderer.setCameraFocus(res.movedTo, 1.0);
      }
      this._syncVisuals(true);
      if (res.bombyTransfer) this._announceBombyTransfer(res.bombyTransfer);
      await this._showSyncedCutin(token, {
        sceneType: 'card_cutin',
        charId: player.charId || 'momotaro',
        badge: 'ワープカード！',
        title: res.cardName,
        text: res.message,
        kind: 'good',
        autoCloseMs: 1100
      });
      if (token !== this._gameToken) return { consumedTurn: true };
      await this._handleStopResult(token, playerIdx, res.stopResult, false);
      return { consumedTurn: true };
    }

    await this._showSyncedCutin(token, {
      sceneType: 'card_cutin',
      charId: player.charId || 'momotaro',
      badge: 'カード発動！',
      title: res.cardName,
      text: res.message || (res.cardName + ' を使った！'),
      moneyDelta: typeof res.amount === 'number' ? res.amount : 0,
      kind: (res.effectType === 'blocked') ? 'bad' : 'good',
      autoCloseMs: 1100
    });
    if (token !== this._gameToken) return { consumedTurn: true };
    await this._showSyncedMessage(token, res.message || (player.name + '社長は 「' + res.cardName + '」を 使った！'), {
      speaker: player.name + '社長',
      actorIdx: playerIdx,
      canAnyoneAdvance: false
    });
    this._syncVisuals(true);
    if (res.heroEntranceEvent && token === this._gameToken) {
      await this._presentPropertyHeroRecruits(token, playerIdx, [res.heroEntranceEvent], false, false, player.nodeId);
    }
    return { consumedTurn: true };
  };

  AppController.prototype._handleHumanMovement = async function (token, playerIdx, rollRes) {
    this._reachableVisible = false;
    this._shortestVisible = true;
    Momo.UI.setReachableActive(false);
    if (typeof Momo.UI.setShortestActive === 'function') {
      Momo.UI.setShortestActive(true);
    }

    while (token === this._gameToken && this.engine.getState().pendingSteps > 0) {
      var st = this.engine.getState();
      var p = st.players[playerIdx];
      var validNeighbors = this.engine.getStepNeighbors(playerIdx);
      if (!validNeighbors || validNeighbors.length === 0) break;

      var reachable = this.engine.getReachableDestinations(st.pendingSteps, playerIdx);
      var stepChoices = typeof this.engine.getStepChoices === 'function'
        ? this.engine.getStepChoices(playerIdx)
        : null;
      var arrowOpts = stepChoices
        ? { shortestNodeId: stepChoices.shortestNodeId, backtrackNodeId: stepChoices.backtrackNodeId, choices: stepChoices.choices }
        : { shortestNodeId: pickShortestNeighbor(this.engine, p.nodeId, validNeighbors, st.goalNodeId) };

      Momo.UI.setTurnControlMode('moving', {
        diceValues: rollRes.diceValues,
        totalSteps: rollRes.totalSteps,
        remainingSteps: st.pendingSteps
      });

      if (this.renderer) {
        this.renderer.showDirectionArrows(p.nodeId, validNeighbors, function (nid) {
          this._resolveMoveInput({ kind: 'step', nodeId: nid });
        }.bind(this), arrowOpts);

        this._updateShortestPathOverlay();
      }
      this._syncReachableOverlay(playerIdx, false);

      var pick = await new Promise(function (resolve) {
        this._pendingMoveWaiter = resolve;
      }.bind(this));

      if (token !== this._gameToken || !pick) break;
      if (pick.kind === 'dest') this._finishRouteSelection();

      if (typeof Momo.UI.hideReachablePanel === 'function') {
        Momo.UI.hideReachablePanel();
      }
      if (this.renderer) {
        this.renderer.clearDirectionArrows();
        this.renderer.clearReachableHighlights();
        if (typeof this.renderer.setReachableFocus === 'function') {
          this.renderer.setReachableFocus(false);
        }
      }

      this._isAnimating = true;
      try {
        if (pick.kind === 'undo' && typeof this.engine.undoStep === 'function') {
          var undoRes = this.engine.undoStep();
          if (undoRes && undoRes.ok) {
            this._broadcastEvent({
              type: 'TRAIN_STEP',
              playerIdx: playerIdx,
              fromNodeId: undoRes.fromNodeId,
              prevNodeId: undoRes.prevNodeId !== undefined ? undoRes.prevNodeId : null,
              toNodeId: undoRes.toNodeId,
              remainingSteps: undoRes.remainingSteps,
              undone: true
            });
            if (this.renderer) {
              await this.renderer.animateTrainStep(playerIdx, undoRes.fromNodeId, undoRes.toNodeId, true);
            }
            this._syncVisuals(true);
            Momo.UI.setTurnControlMode('moving', { remainingSteps: undoRes.remainingSteps });
            if (undoRes.bombyReverted || undoRes.bombyTransferred) {
              this._broadcastState({ event: 'undo', step: undoRes });
            }
            if (undoRes.bombyReverted) {
              Momo.UI.showToast('貧乏神の状態を1歩前に戻しました');
            }
          }
        } else if (pick.kind === 'dest' && pick.nodeId) {
          var path = (reachable.pathsByNodeId && reachable.pathsByNodeId[pick.nodeId]) || [];
          for (var s = 0; s < path.length && token === this._gameToken; s++) {
            await this._performSingleStep(playerIdx, path[s]);
          }
        } else if (pick.kind === 'step' && pick.nodeId) {
          await this._performSingleStep(playerIdx, pick.nodeId);
        }
      } finally {
        this._isAnimating = false;
      }
    }

      if (typeof Momo.UI.hideReachablePanel === 'function') {
        Momo.UI.hideReachablePanel();
      }
      if (this.renderer) {
        this.renderer.clearDirectionArrows();
        this.renderer.clearReachableHighlights();
        if (typeof this.renderer.setReachableFocus === 'function') {
          this.renderer.setReachableFocus(false);
        }
        if (typeof this.renderer.clearShortestPath === 'function') {
          this.renderer.clearShortestPath();
        }
      }
    };

  AppController.prototype._performSingleStep = async function (playerIdx, neighborId, opts) {
    var stepRes = this.engine.stepMove(neighborId);
    if (!stepRes || !stepRes.ok) return null;

    this._broadcastEvent({
      type: 'TRAIN_STEP',
      playerIdx: playerIdx,
      fromNodeId: stepRes.fromNodeId,
      prevNodeId: stepRes.prevNodeId !== undefined ? stepRes.prevNodeId : stepRes.fromNodeId,
      toNodeId: stepRes.toNodeId,
      remainingSteps: stepRes.remainingSteps,
      speedScale: opts && opts.speedScale || 1,
      pathBusy: !!this._remotePathBusy,
      undone: !!stepRes.undone
    });

    if (this.renderer) {
      await this.renderer.animateTrainStep(playerIdx, stepRes.fromNodeId, stepRes.toNodeId, stepRes.undone, opts);
    }
    var hasStepSideEffect = !!(
      stepRes.bombyTransferred ||
      stepRes.bombyReverted ||
      (Array.isArray(stepRes.events) && stepRes.events.length > 0) ||
      (Array.isArray(stepRes.destroyEvents) && stepRes.destroyEvents.length > 0)
    );
    var stStepNow = this.engine.getState();
    var curPlayer = stStepNow.players[playerIdx];
    if (stepRes.remainingSteps > 0 && !hasStepSideEffect) {
      if (this.renderer) {
        if (!this._magnifierActive && !this._overviewActive && curPlayer && curPlayer.nodeId) {
          this.renderer.setCameraFocus(curPlayer.nodeId, 1.0);
        }
      }
      Momo.UI.updateHUD(stStepNow, this.engine);
    } else {
      this._syncVisuals(true);
    }
    var isLocalActor = !!(curPlayer && curPlayer.isHuman && (!this._onlineMode || playerIdx === this._localSlotIdx));
    if (stepRes.remainingSteps > 0) {
      if (isLocalActor) {
        Momo.UI.setTurnControlMode('moving', { remainingSteps: stepRes.remainingSteps });
      } else {
        Momo.UI.setTurnControlMode('busy', {
          remainingSteps: stepRes.remainingSteps,
          actorName: curPlayer ? curPlayer.name : '',
          statusText: (curPlayer ? curPlayer.name : '') + '社長 移動中…'
        });
      }
    } else {
      Momo.UI.setTurnControlMode('busy', {
        remainingSteps: 0,
        statusText: '駅に到着…'
      });
    }
    if (hasStepSideEffect || stepRes.remainingSteps <= 0) {
      this._broadcastState({ event: 'step', step: stepRes });
    }

    if (Array.isArray(stepRes.events)) {
      for (var se = 0; se < stepRes.events.length; se++) {
        if (stepRes.events[se] && stepRes.events[se].type === 'oidon_stolen') {
          var osEv = stepRes.events[se];
          var oStVfx = { theme: 'gold', flash: 'gold', telop: 'おいどん奪取！！', sub: osEv.toName + '社長がおいどんを連れていったでごわす！', speedlines: true, particles: 'confetti', duration: 1500 };
          Momo.UI.triggerImpactFX(oStVfx);
          this._broadcastEvent({ type: 'VFX', opts: oStVfx });
        }
      }
    }
    if (stepRes.undone && stepRes.bombyReverted) {
      Momo.UI.showToast('貧乏神の状態を1歩前に戻しました');
    }
    if (stepRes.bombyTransferred) {
      this._announceBombyTransfer({ toIdx: stepRes.bombyNewHolder });
    }
    if (Array.isArray(stepRes.destroyEvents) && stepRes.destroyEvents.length > 0) {
      var de = stepRes.destroyEvents[0];
      Momo.UI.showToast('デストロイ号が ' + de.stationName + ' の「' + de.propName + '」を破壊！');
    }
    return stepRes;
  };

  AppController.prototype._announceBombyTransfer = function (transferInfo) {
    if (!transferInfo || !this.engine) return;
    var st = this.engine.getState();
    if (!st) return;
    var toIdx = typeof transferInfo.toIdx === 'number' ? transferInfo.toIdx : transferInfo.bombyNewHolder;
    var newH = st.players && st.players[toIdx];
    var targetName = newH ? newH.name : (transferInfo.toName || '');
    if (!targetName) return;
    var form = transferInfo.form || (st.bomby && st.bomby.form) || 'normal';
    var bDef = (Momo.ContentData && Momo.ContentData.BOMBIES && Momo.ContentData.BOMBIES[form]) || { name: '貧乏神' };
    var trVfx = { theme: 'purple', flash: 'purple', telop: bDef.name + ' なすりつけ！！', sub: targetName + '社長にうつった！！', speedlines: true, particles: 'lightning', shake: 'light', duration: 1350 };
    Momo.UI.triggerImpactFX(trVfx);
    this._broadcastEvent({ type: 'VFX', opts: trVfx });
    Momo.UI.showToast(bDef.name + ' が ' + targetName + '社長になすりつけられた！');
  };

  /* ---------------------------------------------------------
     CPU Turn Execution (Shared Mirrored Screens & Click Advance)
     --------------------------------------------------------- */
  AppController.prototype._executeCPUTurn = async function (token, playerIdx) {
    var state = this.engine.getState();
    var player = state.players[playerIdx];
    this._focusCameraSynced(player.nodeId, 1.0);
    Momo.UI.setTurnControlMode('busy', { statusText: player.name + '社長（CPU）のターン' });
    await sleep(scaledSpeedMs(180, 60));
    if (token !== this._gameToken) return;

    var decision = Momo.AI && typeof Momo.AI.decideTurnAction === 'function'
      ? Momo.AI.decideTurnAction(this.engine, playerIdx)
      : { action: 'roll' };

    var willTryCard = !!(decision && decision.action === 'use_card' && decision.cardUid);
    await this._showCpuMirroredStep(token, playerIdx, {
      kind: 'command',
      cursorIdx: willTryCard ? 1 : 0
    }, player.name + '社長のターン！\n「' + (willTryCard ? 'カード' : 'サイコロ') + '」を えらんだ！');
    if (token !== this._gameToken) return;

    var rollRes = null;

    if (willTryCard) {
      var bagList = player.cards || [];
      var cardCursor = 0;
      var pickedCardInst = null;
      for (var ci = 0; ci < bagList.length; ci++) {
        if (bagList[ci] && bagList[ci].uid === decision.cardUid) {
          cardCursor = ci;
          pickedCardInst = bagList[ci];
          break;
        }
      }
      var pickedDef = (pickedCardInst && Momo.ContentData && Momo.ContentData.CARDS_BY_ID && Momo.ContentData.CARDS_BY_ID[pickedCardInst.id]) || {};
      var pickedName = pickedDef.name || (pickedCardInst && pickedCardInst.name) || 'カード';

      await this._showCpuMirroredStep(token, playerIdx, {
        kind: 'card_bag',
        cursorIdx: cardCursor,
        options: { disableMove: player.gyuhoTurns > 0 }
      }, player.name + '社長は カード袋から 「' + pickedName + '」を えらんだ！');
      if (token !== this._gameToken) return;

      var tPayload = decision.targetPayload || {};
      if (typeof tPayload.steps === 'number') {
        await this._showCpuMirroredStep(token, playerIdx, {
          kind: 'custom_dice',
          cardName: pickedName,
          cursorIdx: Math.max(0, Math.min(5, tPayload.steps - 1))
        }, player.name + '社長は 進むマス目に 「' + tPayload.steps + '」を えらんだ！');
        if (token !== this._gameToken) return;
      } else if (typeof tPayload.targetIdx === 'number' && state.players[tPayload.targetIdx]) {
        var tRowIdx = 0;
        var rowCounter = 0;
        for (var pi = 0; pi < state.players.length; pi++) {
          if (pi === playerIdx) continue;
          if (pi === tPayload.targetIdx) { tRowIdx = rowCounter; break; }
          rowCounter++;
        }
        await this._showCpuMirroredStep(token, playerIdx, {
          kind: 'target_player',
          title: pickedName,
          subtitle: pickedDef.desc || '',
          cursorIdx: tRowIdx
        }, player.name + '社長は 「' + pickedName + '」の対象に ' + state.players[tPayload.targetIdx].name + '社長を えらんだ！');
        if (token !== this._gameToken) return;
      }

      var cardRes = this.engine.useCard(playerIdx, decision.cardUid, tPayload);
      if (cardRes && cardRes.ok) {
        var usedDef = pickedDef && pickedDef.name ? pickedDef : ((Momo.ContentData && Momo.ContentData.CARDS_BY_ID && cardRes.cardId) ? Momo.ContentData.CARDS_BY_ID[cardRes.cardId] : null);
        if (cardRes.effectType === 'roll') {
          rollRes = cardRes.rollResult;
          this._broadcastState({ event: 'card_roll_announce', playerIdx: playerIdx });
          await this._announceCardUsed(token, playerIdx, cardRes.cardName, usedDef, true, cardRes.message);
          if (token !== this._gameToken) return;
          Momo.UI.setTurnControlMode('rolling');
          this._broadcastDiceRoll(playerIdx, player.nodeId, rollRes, cardRes.cardName || '');
          this._broadcastState({ event: 'moving', playerIdx: playerIdx });
          if (this.renderer) {
            this._focusCameraSynced(player.nodeId, 1.0);
            await this.renderer.animateRollDice(rollRes.diceValues);
          }
          if (token !== this._gameToken) return;
          this._revealDiceRollBanner(playerIdx, rollRes, cardRes.cardName || '');
        } else {
          this._broadcastState({ event: 'cpu_card', message: cardRes.message || cardRes.cardName });
        }
        if (cardRes.effectType === 'roll') {
          // handled above; fall through to CPU movement
        } else if (cardRes.effectType === 'ashibumi') {
          await this._announceCardUsed(token, playerIdx, cardRes.cardName, usedDef, true, '現在地にそのまま止まった！');
          if (token !== this._gameToken) return;
          await this._handleStopResult(token, playerIdx, cardRes.stopResult, true);
          return;
        } else if (cardRes.isGalaxyWarp) {
          await this._announceCardUsed(token, playerIdx, cardRes.cardName, usedDef, true, cardRes.message);
          if (token !== this._gameToken) return;
          if (this.renderer && this.renderer.flyHelicopterTo) await this.renderer.flyHelicopterTo('galaxy_1', 800);
          this._syncVisuals(true);
          var cGxVfx = { theme: 'purple', flash: 'white', telop: '銀河鉄道 出発！！', sub: player.name + '社長が宇宙路線へ突入！', speedlines: true, particles: 'sparkle', topBanner: true, duration: 1700 };
          Momo.UI.triggerImpactFX(cGxVfx);
          this._broadcastEvent({ type: 'VFX', opts: cGxVfx });
          await this._showSyncedCutin(token, { sceneType: 'galaxy_cutin', charId: player.charId || player.cpuType, badge: '銀河鉄道カード', title: '宇宙路線「銀河鉄道」へ出発！', text: '青マス5倍＆太陽駅ゴールで目的地直行！', kind: 'good', autoCloseMs: 1200, isCPU: true });
          return;
        } else if (cardRes.isChouZekkocho || cardRes.isZekkocho) {
          await this._announceCardUsed(token, playerIdx, cardRes.cardName, usedDef, true, cardRes.message);
          if (token !== this._gameToken) return;
          var isChouCpu = !!cardRes.isChouZekkocho;
          var cZVfx = { theme: isChouCpu ? 'rainbow' : 'gold', flash: 'gold', telop: isChouCpu ? '超・絶好調！！' : '絶好調！！', sub: player.name + '社長がパワー全開！', speedlines: true, particles: isChouCpu ? 'confetti' : 'sparkle', shake: 'light', topBanner: true, duration: 1650 };
          Momo.UI.triggerImpactFX(cZVfx);
          this._broadcastEvent({ type: 'VFX', opts: cZVfx });
          await this._showSyncedCutin(token, { sceneType: isChouCpu ? 'chou_zekkocho_cutin' : 'zekkocho_cutin', charId: isChouCpu ? 'chou_zekkocho' : 'zekkocho', badge: isChouCpu ? '虹オーラ' : '好調オーラ', title: player.name + '社長 ' + (isChouCpu ? '超・絶好調！！' : '絶好調！！'), text: cZVfx.sub, kind: 'good', autoCloseMs: 1150, isCPU: true });
          if (token !== this._gameToken) return;
          this._syncVisuals(true);
        } else if (cardRes.isHelicopterFlight && (cardRes.destNodeId || cardRes.movedTo)) {
          await this._announceCardUsed(token, playerIdx, cardRes.cardName, usedDef, true, cardRes.message);
          if (token !== this._gameToken) return;
          var cHeliTarget = cardRes.destNodeId || cardRes.movedTo;
          if (this.renderer && this.renderer.flyHelicopterTo) await this.renderer.flyHelicopterTo(cHeliTarget, 900);
          this._syncVisuals(true);
          if (cardRes.bombyTransfer) this._announceBombyTransfer(cardRes.bombyTransfer);
          var cHoleMsg = cardRes.holeInOne ? ('【ホールインワン！！】+' + Momo.Util.formatMoney(cardRes.holeInOneBonus || 5000)) : ('目的地まであと ' + (typeof cardRes.distToGoal === 'number' ? cardRes.distToGoal : '?') + 'マス');
          await this._showSyncedCutin(token, { sceneType: 'helicopter_cutin', charId: player.charId || player.cpuType, badge: 'ヘリ空輸', title: (cardRes.destName || cHeliTarget) + ' に着陸！', text: cHoleMsg, kind: 'good', autoCloseMs: 1100, isCPU: true });
          if (token !== this._gameToken) return;
          var cHeliStop = cardRes.needsStopResolve ? this.engine.resolveStopOnNode(cHeliTarget) : cardRes.stopResult;
          if (cHeliStop) await this._handleStopResult(token, playerIdx, cHeliStop, true);
          return;
        } else if (cardRes.effectType === 'warp') {
          this._syncVisuals(true);
          if (cardRes.bombyTransfer) this._announceBombyTransfer(cardRes.bombyTransfer);
          await this._announceCardUsed(token, playerIdx, cardRes.cardName, usedDef, true, cardRes.message);
          if (token !== this._gameToken) return;
          await this._showSyncedCutin(token, {
            sceneType: 'card_cutin',
            charId: player.charId || player.cpuType,
            badge: player.name + ' カード発動',
            title: cardRes.cardName,
            text: cardRes.message,
            kind: 'good',
            autoCloseMs: 1000,
            isCPU: true
          });
          if (token !== this._gameToken) return;
          await this._handleStopResult(token, playerIdx, cardRes.stopResult, true);
          return;
        } else if (cardRes.effectType === 'open_card_bank') {
          var shopList = cardRes.shopCards || [];
          var cpuBankPick = Momo.AI.decideCardShopPurchase(this.engine, playerIdx, shopList);
          var bankCursor = 0;
          if (cpuBankPick) {
            for (var bk = 0; bk < shopList.length; bk++) {
              if (shopList[bk] && shopList[bk].id === cpuBankPick.cardId) { bankCursor = bk; break; }
            }
          }
          var boughtName = '';
          if (cpuBankPick) {
            var bankRes = this.engine.buyCardFromShop(playerIdx, cpuBankPick.cardId, cpuBankPick.replaceUid);
            if (bankRes && bankRes.ok && bankRes.def) boughtName = bankRes.def.name;
          }
          this._syncVisuals(true);
          if (boughtName) this._broadcastState({ event: 'shop_updated' });
          await this._showCpuMirroredStep(token, playerIdx, {
            kind: 'card_shop',
            shopCards: shopList,
            cursorIdx: bankCursor
          }, boughtName
            ? (player.name + '社長は 「' + cardRes.cardName + '」で 「' + boughtName + '」を 手に入れた！')
            : (player.name + '社長は 「' + cardRes.cardName + '」を 使った！'));
          return;
        } else {
          this._syncVisuals(true);
          await this._showSyncedCutin(token, {
            sceneType: 'card_cutin',
            charId: player.charId || player.cpuType,
            badge: player.name + ' カード発動',
            title: cardRes.cardName,
            text: cardRes.message || (cardRes.cardName + 'を使った！'),
            moneyDelta: typeof cardRes.amount === 'number' ? cardRes.amount : 0,
            kind: 'good',
            autoCloseMs: 1000,
            isCPU: true
          });
          if (token !== this._gameToken) return;
          await this._showSyncedMessage(token, cardRes.message || (player.name + '社長は 「' + cardRes.cardName + '」を 使った！'), {
            speaker: player.name + '社長',
            actorIdx: playerIdx,
            canAnyoneAdvance: true,
            autoAdvance: true
          });
          if (cardRes.heroEntranceEvent && token === this._gameToken) {
            await this._presentPropertyHeroRecruits(token, playerIdx, [cardRes.heroEntranceEvent], true, false, player.nodeId);
          }
          return;
        }
      }
    }

    if (!rollRes) {
      Momo.UI.setTurnControlMode('rolling');
      rollRes = this.engine.rollDiceForCurrentPlayer(null);
      if (rollRes && rollRes.ok && !rollRes.skipped && rollRes.diceValues && rollRes.diceValues.length) {
        this._broadcastDiceRoll(playerIdx, player.nodeId, rollRes, '');
        this._broadcastState({ event: 'moving', playerIdx: playerIdx });
      }
      if (this.renderer && rollRes && rollRes.diceValues && rollRes.diceValues.length) {
        this._focusCameraSynced(player.nodeId, 1.0);
        await this.renderer.animateRollDice(rollRes.diceValues);
      }
      if (token !== this._gameToken) return;
      if (rollRes && rollRes.ok && !rollRes.skipped) {
        this._revealDiceRollBanner(playerIdx, rollRes, '');
      }
    }

    if (token !== this._gameToken || !rollRes || !rollRes.ok) return;
    if (rollRes.skipped && rollRes.forcedBy === 'limited_route') {
      await this._showSyncedMessage(token, player.name + '社長は ' + rollRes.reason, { actorIdx:playerIdx, canAnyoneAdvance:true, autoAdvance:true });
      return;
    }

    var remaining = this.engine.getState().pendingSteps;
    if (remaining > 0) {
      Momo.UI.setTurnControlMode('busy', {
        remainingSteps: remaining,
        actorName: player.name,
        statusText: player.name + '社長 移動中…'
      });
      var reachable = this.engine.getReachableDestinations(remaining, playerIdx);
      var chosenDest = Momo.AI && typeof Momo.AI.chooseDestination === 'function'
        ? Momo.AI.chooseDestination(this.engine, playerIdx, reachable)
        : null;
      var path = (chosenDest && reachable.pathsByNodeId && reachable.pathsByNodeId[chosenDest]) || null;

      if (path && path.length > 0) {
        for (var i = 0; i < path.length && token === this._gameToken; i++) {
          Momo.UI.setTurnControlMode('busy', {
            remainingSteps: this.engine.getState().pendingSteps,
            actorName: player.name,
            statusText: player.name + '社長 移動中…'
          });
          await this._performSingleStep(playerIdx, path[i]);
        }
      } else {
        while (token === this._gameToken && this.engine.getState().pendingSteps > 0) {
          Momo.UI.setTurnControlMode('busy', {
            remainingSteps: this.engine.getState().pendingSteps,
            actorName: player.name,
            statusText: player.name + '社長 移動中…'
          });
          var info = this.engine.getStepChoices(playerIdx);
          var valid = this.engine.getStepNeighbors(playerIdx).filter(function(id){return id !== info.backtrackNodeId;});
          if (!valid || valid.length === 0) break;
          var nextId = Momo.AI && typeof Momo.AI.chooseNextStep === 'function'
            ? Momo.AI.chooseNextStep(this.engine, playerIdx, valid)
            : valid[0];
          await this._performSingleStep(playerIdx, nextId || valid[0]);
        }
      }
    }

    if (token !== this._gameToken) return;
    var stopRes = this.engine.resolveStopOnNode(this.engine.getState().players[playerIdx].nodeId);
    await this._handleStopResult(token, playerIdx, stopRes, true);
  };

  /* ---------------------------------------------------------
     Stop Resolution (Goal, Ginji, Nodes, Shop, Property, Debt)
     --------------------------------------------------------- */
  AppController.prototype._waitRemoteStopModal = async function (token, guestIdx, modalMeta) {
    var self = this;
    var queuedHeroEvents = [];
    var curStPre = this.engine ? this.engine.getState() : null;
    var curPPre = (curStPre && curStPre.players) ? curStPre.players[guestIdx] : null;
    var memPre = this._findOnlineMember(guestIdx);
    if (!curPPre || !curPPre.isHuman || curPPre.isCPU || !memPre || memPre.connected === false) {
      if (curStPre) curStPre.phase = 'idle';
      this._syncVisuals(true);
      return queuedHeroEvents;
    }
    this._activeRemoteModalMeta = { slotIdx: guestIdx, meta: modalMeta || {} };
    try {
      while (token === this._gameToken) {
        var evt = await this._waitNextNetAction(token);
        if (token !== this._gameToken || !evt) return queuedHeroEvents;
        if (evt.fromSlotIdx !== guestIdx) continue;
        if (evt.disconnected) {
          this.engine.getState().phase = 'idle';
          this._syncVisuals(true);
          return queuedHeroEvents;
        }

        var act = evt.action || {};
        if (act.turnEpoch && (act.turnEpoch !== turnEpoch(this.engine.getState()) ||
            act.actionSeq <= (this._lastActionBySlot[guestIdx] || 0))) {
          this._broadcastState({ event: 'action_rejected', rejectedSeq: act.actionSeq, rejectedSlot: guestIdx });
          continue;
        }
        // A delayed shop/bank action cannot be applied to a different stop or seat.
        var openModal = modalMeta && modalMeta.modal;
        var cardAction = ['buy_card', 'sell_card', 'card_bank_dep', 'card_bank_wdr', 'use_prop_card'].indexOf(act.type) >= 0;
        var propertyTrade = ['buy_prop', 'buy_bulk', 'takeover_100x', 'sell_prop'].indexOf(act.type) >= 0;
        if (propertyTrade && (!act.turnEpoch || !Number.isSafeInteger(act.actionSeq) ||
            (openModal !== 'property' && !(openModal === 'selling' && act.type === 'sell_prop')) ||
            (act.type === 'buy_bulk' && !Array.isArray(act.propIds)) ||
            (act.nodeId && act.nodeId !== this.engine.getState().players[guestIdx].nodeId))) {
          this._broadcastState({ event:'action_rejected', rejectedSeq:act.actionSeq, rejectedSlot:guestIdx });
          continue;
        }
        if (cardAction && (!act.turnEpoch || !Number.isSafeInteger(act.actionSeq) ||
            (act.type === 'buy_card' && (openModal !== 'card_shop' || !Array.isArray(modalMeta.shopCards) ||
              !modalMeta.shopCards.some(function (card) { return card.id === act.cardId; }))) ||
            (act.type === 'sell_card' && openModal !== 'card_shop' && openModal !== 'card_sell') ||
            (act.type === 'use_prop_card' && openModal !== 'property') ||
            ((act.type === 'card_bank_dep' || act.type === 'card_bank_wdr') && openModal !== 'card_bank'))) {
          this._broadcastState({ event: 'action_rejected', rejectedSeq: act.actionSeq, rejectedSlot: guestIdx });
          continue;
        }
        if (act.actionSeq) this._lastActionBySlot[guestIdx] = act.actionSeq;
        if (act.type === 'buy_prop') {
          var rb = this.engine.buyProperty(guestIdx, act.propId);
          if (rb && rb.ok && rb.heroEntranceEvent) queuedHeroEvents.push(rb.heroEntranceEvent);
          this._publishPropertyTrade(guestIdx, act, rb);
        } else if (act.type === 'buy_bulk' && Array.isArray(act.propIds)) {
          var rbulk = this.engine.buyPropertiesBulk ? this.engine.buyPropertiesBulk(guestIdx, act.nodeId, act.propIds) : null;
          if (rbulk && rbulk.ok && Array.isArray(rbulk.heroEvents)) {
            for (var bhk = 0; bhk < rbulk.heroEvents.length; bhk++) queuedHeroEvents.push(rbulk.heroEvents[bhk]);
          }
          this._publishPropertyTrade(guestIdx, act, rbulk);
        } else if (act.type === 'takeover_100x') {
          var rt100 = this.engine.takeoverProperty100x ? this.engine.takeoverProperty100x(guestIdx, act.nodeId, act.propId) : null;
          if (rt100 && rt100.ok && rt100.heroEntranceEvent) queuedHeroEvents.push(rt100.heroEntranceEvent);
          this._publishPropertyTrade(guestIdx, act, rt100);
        } else if (cardAction && act.type !== 'use_prop_card') {
          this._commitCardTrade(guestIdx, act);
        } else if (act.type === 'modal_choice') {
          this.engine.getState().phase = 'idle';
          this._syncVisuals(true);
          queuedHeroEvents.modalChoice = act.value;
          return queuedHeroEvents;
        } else if (act.type === 'upgrade_prop') {
          this.engine.upgradeProperty(guestIdx, act.propId);
          this._syncVisuals(false);
          this._broadcastState({ event: 'prop_updated' });
        } else if (act.type === 'sell_prop') {
          this._publishPropertyTrade(guestIdx, act, this.engine.sellProperty(guestIdx, act.propId));
        } else if (act.type === 'use_prop_card') {
          var uProp = this.engine.useCard(guestIdx, act.cardUid, act.targetPayload || {});
          this._syncVisuals(false);
          if (uProp && uProp.heroEntranceEvent) queuedHeroEvents.push(uProp.heroEntranceEvent);
          this._broadcastState({ event: 'prop_card_used',
            message: (uProp && (uProp.message || uProp.reason || uProp.cardName)) || '' });
          if (uProp && uProp.ok) {
            var gpCard = this.engine.getState().players[guestIdx];
            await this._showSyncedMessage(token, uProp.message || ((gpCard ? gpCard.name : '') + '社長は 「' + (uProp.cardName || 'カード') + '」を 使った！'), {
              speaker: (gpCard ? gpCard.name : '') + '社長',
              actorIdx: guestIdx,
              canAnyoneAdvance: false
            });
          }
        } else if (act.type === 'fly_airport') {
          var fRes = this.engine.flyToAirport(guestIdx, act.destNodeId);
          this.engine.getState().phase = 'idle';
          this._syncVisuals(true);
          if (fRes && fRes.bombyTransfer) this._announceBombyTransfer(fRes.bombyTransfer);
          this._broadcastState({ event: 'flew' });
          if (fRes && fRes.ok) {
            var gp = this.engine.getState().players[guestIdx];
            await this._showSyncedMessage(token, (gp ? gp.name : '') + '社長は ' + fRes.destName + ' へ フライトした！', {
              speaker: (gp ? gp.name : '') + '社長',
              actorIdx: guestIdx,
              canAnyoneAdvance: false
            });
          }
          return queuedHeroEvents;
        } else if (act.type === 'finish_modal') {
          this.engine.getState().phase = 'idle';
          this._syncVisuals(true);
          return queuedHeroEvents;
        }
      }
      return queuedHeroEvents;
    } finally {
      if (this._activeRemoteModalMeta && this._activeRemoteModalMeta.slotIdx === guestIdx) {
        this._activeRemoteModalMeta = null;
      }
    }
  };

  AppController.prototype._presentPropertyHeroRecruits = async function (token, playerIdx, propHeroEvents, isCPU, isRemoteHuman, stationId) {
    var player = this.engine.getState().players[playerIdx];
    for (var hi = 0; hi < propHeroEvents.length && token === this._gameToken; hi++) {
      var he = propHeroEvents[hi];
      var hStId = he.stationId || stationId;
      if (!isCPU && typeof Momo.UI.showHeroOfferModal === 'function') {
        var heroObj = { id: he.charId || ('hero_' + hStId), name: he.name, trait: he.quote };
        var acceptedH = true;
        if (isRemoteHuman) {
          this.engine.getState().phase = 'station_modal';
          this._broadcastState({ event: 'open_stop_modal', modal: 'hero_offer', hero: heroObj, stationId: hStId });
          var hChoice = await this._waitRemoteStopModal(token, playerIdx, { modal: 'hero_offer', hero: heroObj, stationId: hStId });
          if (token !== this._gameToken) return;
          acceptedH = !hChoice || hChoice.modalChoice !== false;
          this.engine.getState().phase = 'idle';
        } else {
          acceptedH = await this._runMirroredModal(playerIdx, { kind: 'hero_offer', actorIdx: playerIdx, actorName: player.name, hero: heroObj }, function () {
            return Momo.UI.showHeroOfferModal(heroObj, player.name);
          });
        }
        if (token !== this._gameToken) return;
        if (!acceptedH) {
          if (this.engine.rejectHero) this.engine.rejectHero(playerIdx, hStId);
          if (this.engine.dismissHero) this.engine.dismissHero(playerIdx, hStId);
          this._syncVisuals(true);
          this._broadcastState({ event: 'hero_rejected' });
          continue;
        }
      }
      var hJoinVfx = { theme: 'gold', flash: 'gold', telop: (he.name || '歴史ヒーロー') + ' 仲間入り！！', sub: '強力な歴史パワーが味方についた！', speedlines: true, particles: 'confetti', topBanner: true, duration: 1700 };
      Momo.UI.triggerImpactFX(hJoinVfx);
      this._broadcastEvent({ type: 'VFX', opts: hJoinVfx });
      await this._showSyncedCharEntrance(token, {
        charId: he.charId || ('hero_' + hStId),
        targetIdx: playerIdx,
        badge: '歴史ヒーロー加入！',
        title: he.name || '歴史ヒーロー',
        quote: he.quote || ((he.name || '歴史ヒーロー') + ' が仲間になった！'),
        speaker: he.name || '歴史ヒーロー',
        focusNodeId: hStId,
        kind: 'good',
        autoAdvance: isCPU
      });
    }
  };

  AppController.prototype._handlePropertyStationMenuFlow = async function (token, playerIdx, nodeId, nodeName) {
    var heroEvents = [];
    var nextCursor = 0;
    while (token === this._gameToken) {
      var st = this.engine.getState();
      var p = st && st.players ? st.players[playerIdx] : null;
      if (!p) break;
      var choice = await this._runMirroredModal(playerIdx, {
        kind: 'prop_menu',
        actorIdx: playerIdx,
        actorName: p.name,
        nodeId: nodeId,
        stationName: nodeName,
        cursorIdx: nextCursor
      }, function () {
        return Momo.UI.openPropertyStationMenu(p, nodeId, nodeName, { initialCursor: nextCursor });
      });
      if (token !== this._gameToken || !choice || choice === 'quit') break;
      if (choice === 'buy') {
        var propModalRes = await this._runMirroredModal(playerIdx, {
          kind: 'property',
          actorIdx: playerIdx,
          actorName: p.name,
          nodeId: nodeId
        }, function () {
          var host = this;
          return Momo.UI.openPropertyBuyModal(p, nodeId, this.engine, null, function () {
            host._broadcastState({ event: 'prop_updated' });
          });
        }.bind(this));
        if (token !== this._gameToken) break;
        this._syncVisuals(true);
        this._broadcastState({ event: 'prop_updated' });
        if (propModalRes && Array.isArray(propModalRes.heroEvents)) {
          for (var hi = 0; hi < propModalRes.heroEvents.length; hi++) {
            heroEvents.push(propModalRes.heroEvents[hi]);
          }
        }
        nextCursor = 3;
      } else if (choice === 'sell') {
        while (token === this._gameToken) {
          var sellPropId = await this._runMirroredModal(playerIdx, {
            kind: 'prop_sell',
            actorIdx: playerIdx,
            actorName: p.name
          }, function () {
            return Momo.UI.openPropertySellModal(playerIdx, this.engine);
          }.bind(this));
          if (token !== this._gameToken || !sellPropId) break;
          var sRes = this.engine.sellProperty(playerIdx, sellPropId);
          if (sRes && sRes.ok) {
            this._syncVisuals(false);
            this._broadcastState({ event: 'prop_updated' });
            Momo.UI.showToast((sRes.propName || '物件') + 'を売却しました（+' + Momo.Util.formatMoney(sRes.refund || 0) + '）');
          } else {
            Momo.UI.showToast((sRes && sRes.reason) || '売却できませんでした');
          }
        }
        nextCursor = 1;
      } else if (choice === 'card') {
        var cardOpts = {
          onlyPropertyCards: true,
          title: '物件系カードをつかう',
          subtitle: '割引・乗っ取り・臨時収入カード等を選べます'
        };
        var pick = await this._runMirroredModal(playerIdx, {
          kind: 'card_bag',
          actorIdx: playerIdx,
          actorName: p.name,
          options: cardOpts
        }, function () {
          return Momo.UI.openCardBagModal(p, cardOpts);
        });
        if (token !== this._gameToken) break;
        if (pick && pick.action === 'use' && pick.cardUid) {
          var chk = this.engine.canUseCard(playerIdx, pick.cardUid);
          if (!chk || !chk.ok) {
            Momo.UI.showToast((chk && chk.reason) || 'このカードは使えません');
          } else {
            var payload = {};
            var cancelled = false;
            if (chk.targetType === 'player') {
              var tIdx = await this._runMirroredModal(playerIdx, {
                kind: 'target_player',
                actorIdx: playerIdx,
                actorName: p.name,
                title: chk.def.name,
                subtitle: chk.def.desc
              }, function () {
                return Momo.UI.openTargetPlayerModal(st.players, playerIdx, chk.def.name, chk.def.desc);
              });
              if (tIdx === null || tIdx === undefined) cancelled = true;
              else payload.targetIdx = tIdx;
            }
            if (!cancelled) {
              var uRes = this.engine.useCard(playerIdx, pick.cardUid, payload);
              if (uRes && uRes.ok) {
                if (uRes.heroEntranceEvent) heroEvents.push(uRes.heroEntranceEvent);
                this._syncVisuals(true);
                this._broadcastState({ event: 'prop_card_used', message: uRes.message || uRes.cardName });
                await this._showSyncedMessage(token, uRes.message || (p.name + '社長は 「' + (uRes.cardName || 'カード') + '」を 使った！'), {
                  speaker: p.name + '社長',
                  actorIdx: playerIdx,
                  canAnyoneAdvance: false
                });
              } else {
                Momo.UI.showToast((uRes && uRes.reason) || 'カードの発動に失敗しました');
              }
            }
          }
        }
        nextCursor = 0;
      }
    }
    var stEnd = this.engine.getState();
    if (stEnd && stEnd.phase === 'station_modal') stEnd.phase = 'idle';
    return heroEvents;
  };

  AppController.prototype._pickCpuCardReplaceUid = function (player, newCardDef) {
    if (!player || !Array.isArray(player.cards) || !newCardDef) return null;
    if (newCardDef.isDevil || newCardDef.category === 'devil') return null;
    var cardsById = (Momo.ContentData && Momo.ContentData.CARDS_BY_ID) || {};
    var priorityIds = {
      chou_zekkocho: 105, rikyu: 100, linear: 95, shinkansen_shuyu: 92, tada_bukken: 90,
      nozomi: 88, platinum: 87, nottori: 85, zekkocho: 83,
      tokkyu_shuyu: 81, dokusen_ouen: 80, chika_koto: 79,
      special: 78, san_mai: 77, rinji_kessan: 76, shinkansen_pass: 75,
      gold_card: 74, zoushi: 73, shinkansen: 72, bukken_tobi_shuyu: 70,
      kyuko_shuyu: 69, gold: 67, ittouchi: 65, silver_card: 63, dubbing: 62,
      bukken_tobi: 60, tokkyu: 58, bukken_guard: 57, buttobi: 55,
      silver: 54, takane_baikyaku: 53, oharai: 52, pato: 48, kyuko: 45
    };
    var newScore = priorityIds[newCardDef.id] || ((newCardDef.rarity || 1) * 15);
    var weakestUid = null;
    var weakestScore = Infinity;
    for (var i = 0; i < player.cards.length; i++) {
      var inst = player.cards[i];
      if (!inst || !inst.uid) continue;
      var def = cardsById[inst.id] || {};
      if (def.isDevil || def.category === 'devil' || def.keepable === false) continue;
      var sc = priorityIds[inst.id] || ((def.rarity || 1) * 15);
      if (sc < weakestScore) {
        weakestScore = sc;
        weakestUid = inst.uid;
      }
    }
    return (weakestUid && newScore > weakestScore) ? weakestUid : null;
  };

  AppController.prototype._resolveCardDrawOverflow = async function (token, playerIdx, cardId, cardDef, isCPU, isRemoteHuman, speakerLabel, autoAdvanceCpu) {
    if (token !== this._gameToken || !this.engine) return null;
    var st = this.engine.getState();
    var player = st && st.players ? st.players[playerIdx] : null;
    if (!player) return null;
    var cardsById = (Momo.ContentData && Momo.ContentData.CARDS_BY_ID) || {};
    var resolvedDef = cardDef || (cardId && cardsById[cardId]) || null;
    var resolvedId = cardId || (resolvedDef && resolvedDef.id) || null;
    if (!resolvedId) return null;
    if (!resolvedDef) resolvedDef = { id: resolvedId, name: resolvedId, desc: '' };
    var cName = resolvedDef.name || resolvedId || 'カード';
    var cDesc = resolvedDef.desc || '';
    var spk = speakerLabel || (player.name + '社長');
    var replaceUid = null;

    if (isCPU) {
      replaceUid = this._pickCpuCardReplaceUid(player, resolvedDef);
    } else if (isRemoteHuman) {
      this.engine.getState().phase = 'station_modal';
      this._broadcastState({ event: 'open_stop_modal', modal: 'card_replace', actorIdx: playerIdx, cardId: resolvedId, cardDef: resolvedDef });
      var wRes = await this._waitRemoteStopModal(token, playerIdx, { modal: 'card_replace', actorIdx: playerIdx, cardId: resolvedId, cardDef: resolvedDef });
      if (token !== this._gameToken) return null;
      var choice = wRes && wRes.modalChoice;
      if (choice && choice.action === 'replace' && choice.replaceUid) {
        replaceUid = choice.replaceUid;
      }
      if (this.engine.getState().phase === 'station_modal') {
        this.engine.getState().phase = 'idle';
      }
    } else if (typeof Momo.UI.openCardReplaceModal === 'function') {
      var repRes = await this._runMirroredModal(playerIdx, {
        kind: 'card_replace',
        actorIdx: playerIdx,
        actorName: player.name,
        cardDef: resolvedDef,
        options: { mode: 'draw' }
      }, function () {
        return Momo.UI.openCardReplaceModal(player, resolvedDef, { mode: 'draw' });
      });
      if (token !== this._gameToken) return null;
      if (repRes && repRes.action === 'replace' && repRes.replaceUid) {
        replaceUid = repRes.replaceUid;
      }
    }

    var res = typeof this.engine.resolvePendingCardDraw === 'function'
      ? this.engine.resolvePendingCardDraw(playerIdx, resolvedId, replaceUid || null)
      : { ok: true, discardedNew: true, cardId: resolvedId, cardName: cName, def: resolvedDef };
    if (res && !res.ok && replaceUid) {
      res = this.engine.resolvePendingCardDraw(playerIdx, resolvedId, null);
    }
    this._syncVisuals(true);
    this._broadcastState({ event: 'card_draw_resolved', playerIdx: playerIdx, cardUid: (res && res.card) ? res.card.uid : null });

    if (res && res.replaced) {
      var discarded = res.discardedCard && cardsById[res.discardedCard.id];
      var discName = (discarded && discarded.name) || 'カード';
      await this._showSyncedMessage(token, [
        { t: player.name + '社長は 「' + discName + '」を 捨てて、\n「' },
        { t: cName, tone: 'plus' },
        { t: '」を 手に入れた！' + (cDesc ? '（' + cDesc + '）' : '') }
      ], { effect: 'station_card', speaker: spk, actorIdx: playerIdx, canAnyoneAdvance: !!isCPU, autoAdvance: autoAdvanceCpu !== undefined ? !!autoAdvanceCpu : !!isCPU });
    } else {
      await this._showSyncedMessage(
        token,
        player.name + '社長は カード袋がいっぱいのため、「' + cName + '」を あきらめた！',
        { speaker: spk, actorIdx: playerIdx, canAnyoneAdvance: !!isCPU, autoAdvance: autoAdvanceCpu !== undefined ? !!autoAdvanceCpu : !!isCPU }
      );
    }
    return res;
  };

  AppController.prototype._handleStopResult = async function (token, playerIdx, stopRes, isCPU) {
    if (!stopRes || token !== this._gameToken) return;
    if (typeof Momo.UI.clearMovingHUD === 'function') {
      Momo.UI.clearMovingHUD();
    } else if (typeof Momo.UI.hideDiceRollBanner === 'function') {
      Momo.UI.hideDiceRollBanner();
    }
    var state = this.engine.getState();
    var stopKey = state.turnNumber + ':' + playerIdx + ':' + (stopRes.node ? stopRes.node.id : '');
    if (this._handledHostStopKey === stopKey) return;
    this._handledHostStopKey = stopKey;
    var player = state.players[playerIdx];
    var speakerLabel = player.name + '社長';
    var nodeName = (stopRes.node && stopRes.node.name) || '';
    var nodeType = stopRes.nodeType || (stopRes.node && stopRes.node.type) || '';
    var effectiveCpu = !!isCPU || !player || !player.isHuman || !!player.isCPU;
    isCPU = effectiveCpu;
    var isRemoteHuman = !isCPU && this._onlineMode && this._isOnlineHost && playerIdx !== this._localSlotIdx;

    this._syncVisuals(true);
    this._broadcastState({ event: 'stop_resolved', playerIdx: playerIdx });

    if (stopRes.goalReached && stopRes.goalEvent) {
      var ge = stopRes.goalEvent;
      this._focusCameraSynced(player.nodeId, 1.0);
      // The arrival stage owns the reveal, avoiding a second telop covering the train.
      await this._showSyncedCutin(token, {
        sceneType: 'goal_cutin',
        actorIdx: playerIdx,
        stationName: ge.stationName,
        streak: ge.streak || 1,
        isDoubleGoal: !!ge.isDoubleGoal,
        bonusCardName: ge.bonusCard && ge.bonusCard.uid ? ge.bonusCard.name : '',
        charId: player.charId || 'momotaro',
        badge: ge.isDoubleGoal ? '海外目標2倍！' : '目的地一番乗り！',
        title: ge.stationName + ' に到着！',
        text: player.name + '社長が援助金 ' + Momo.Util.formatMoney(ge.bonus) + ' を獲得！' +
          (ge.streak >= 2 ? ('【' + ge.streak + '連続到着ボーナス！】') : ''),
        moneyDelta: ge.bonus,
        kind: 'good',
        autoCloseMs: (isCPU && this._isCpuAutoEnabled()) ? 2400 : 0,
        readDelayMs: (isCPU && this._isCpuAutoEnabled()) ? scaledSpeedMs(CPU_READ_MS, 120) : 0,
        waitForClick: !isCPU || !this._isCpuAutoEnabled(),
        isCPU: isCPU
      });
      if (token !== this._gameToken) return;
      this._syncVisuals(false);
      this._focusCameraSynced(player.nodeId, 1.0);

      // Switch 16-station Destination Roulette!
      await this._runSyncedGoal16Roulette(token, ge, isCPU);
      if (token !== this._gameToken) return;

      this._focusCameraSynced(player.nodeId, 1.0);
      await this._showSyncedMessage(token, [
        { t: player.name + '社長が 目的地「' + ge.stationName + '」に 一番乗り！ 援助金 ' },
        { t: Momo.Util.formatMoney(ge.bonus), tone: 'plus' },
        { t: ' を獲得！ 次の目的地は「' + ge.newGoalName + '」に 決定！' },
        { t: ge.bonusCard && ge.bonusCard.uid ? '\n到着の副賞「' + ge.bonusCard.name + '」を獲得！' : '' }
      ], { speaker: speakerLabel, actorIdx: playerIdx, sharedEvent: true, canAnyoneAdvance: true, autoAdvance: isCPU });
      if (token !== this._gameToken) return;
      if (ge.bonusCard && ge.bonusCard.overflow && token === this._gameToken) {
        await this._resolveCardDrawOverflow(token, playerIdx, ge.bonusCard.id, ge.bonusCard.def, isCPU, isRemoteHuman, speakerLabel, isCPU);
        if (token !== this._gameToken) return;
      }

      // Big character entrance for Bomby attaching to farthest player from arrived goal
      var attachEv = null;
      var evList = stopRes.events || [];
      for (var ai = 0; ai < evList.length; ai++) {
        if (evList[ai] && evList[ai].type === 'bomby_attach') { attachEv = evList[ai]; break; }
      }
      var targetIdx = attachEv && typeof attachEv.targetIdx === 'number' ? attachEv.targetIdx : ge.bombyTargetIdx;
      var targetPlayer = (typeof targetIdx === 'number' && this.engine.getState().players[targetIdx]) || null;
      if (targetPlayer) {
        var bForm = (attachEv && attachEv.form) || (this.engine.getState().bomby && this.engine.getState().bomby.form) || 'normal';
        var bDefG = (Momo.ContentData && Momo.ContentData.BOMBIES && Momo.ContentData.BOMBIES[bForm]) || { name: '貧乏神' };
        this._focusCameraSynced(targetPlayer.nodeId, 1.12);
        var bVfx = { theme: 'purple', flash: 'purple', telop: '貧乏神 登場！！', sub: targetPlayer.name + '社長に憑依！！', speedlines: true, particles: 'lightning', shake: 'light', duration: 1500 };
        Momo.UI.triggerImpactFX(bVfx);
        this._broadcastEvent({ type: 'VFX', opts: bVfx });
        await this._showSyncedCharEntrance(token, {
          sceneType: 'bomby',
          actorIdx: targetIdx,
          charId: 'bomby_' + bForm,
          bombyType: bForm,
          targetIdx: targetIdx,
          badge: targetPlayer.name + '社長に 憑依！',
          title: targetPlayer.name + '社長に ' + bDefG.name + ' が憑依！',
          speaker: bDefG.name,
          quote: (attachEv && attachEv.quote) || ('「目的地から一番遠い ' + targetPlayer.name + '社長！ お世話になりますなのね〜！」'),
          kind: 'bad',
          focusNodeId: targetPlayer.nodeId,
          autoAdvance: isCPU
        });
        if (token !== this._gameToken) return;
      }
      // Restore camera back to the arriving player before continuing to station stop
      this._focusCameraSynced(player.nodeId, 1.0);
    }

    // Special Switch Station Prompt / Events (Bombiras Escape, Card Bank, Dubbing, Heliport, Railway Ministry, Super Card, Shuyu, Oidon Spawn, Hermit)
    var sEvents = stopRes.events || [];
    for (var sev = 0; sev < sEvents.length && token === this._gameToken; sev++) {
      var evItem = sEvents[sev];
      if (!evItem) continue;
      if (evItem.type === 'oidon_spawn') {
        var oiVfx = { theme: 'gold', flash: 'gold', telop: 'おいどん参上！！', sub: player.name + '社長についていくでごわす！', speedlines: true, particles: 'confetti', shake: 'light', duration: 1850 };
        Momo.UI.triggerImpactFX(oiVfx);
        this._broadcastEvent({ type: 'VFX', opts: oiVfx });
        await this._showSyncedCutin(token, { sceneType: 'oidon_cutin', charId: 'oidon', badge: '助っ人出現', title: '鹿児島一番乗り！おいどん登場！', text: '毎月とびきりの大盤振る舞いをするでごわす！！', kind: 'good', autoCloseMs: 1500 });
      } else if (evItem.type === 'super_card' && (evItem.card || (evItem.overflow && (evItem.pendingCardDef || evItem.def || evItem.cardId)))) {
        var scDef = evItem.pendingCardDef || evItem.def || evItem.card;
        var scName = (scDef && scDef.name) || 'スーパーカード';
        var scVfx = { theme: 'gold', flash: 'gold', telop: 'スーパーカード駅！！', sub: '超希少「' + scName + '」GET！！', speedlines: true, particles: 'sparkle', topBanner: true, duration: 1650 };
        Momo.UI.triggerImpactFX(scVfx);
        this._broadcastEvent({ type: 'VFX', opts: scVfx });
        if (evItem.overflow) {
          await this._resolveCardDrawOverflow(token, playerIdx, evItem.cardId || (scDef && scDef.id), scDef, isCPU, isRemoteHuman, speakerLabel, isCPU);
        } else {
          await this._showSyncedMessage(token, 'スーパーカード駅！ 超レア「' + scName + '」を 手に入れた！', { speaker: speakerLabel, actorIdx: playerIdx, canAnyoneAdvance: isCPU, autoAdvance: isCPU });
        }
      } else if (evItem.type === 'shuyu_refill') {
        var refillMessage = evItem.refilled && evItem.refilled.length
          ? '周遊駅：' + evItem.refilled.join('・')
          : '周遊駅：今回は支給・回復できるカードがありませんでした。';
        await this._showSyncedMessage(token, refillMessage, { speaker: speakerLabel, actorIdx: playerIdx, canAnyoneAdvance: isCPU, autoAdvance: isCPU });
      } else if (evItem.type === 'hermit_milestone') {
        var hmVfx = { theme: 'gold', flash: 'gold', telop: '記念仙人 祝福！！', sub: evItem.title, speedlines: true, particles: 'sparkle', topBanner: true, duration: 1800 };
        Momo.UI.triggerImpactFX(hmVfx);
        this._broadcastEvent({ type: 'VFX', opts: hmVfx });
        var hermitAutoMs = (isCPU && this._isCpuAutoEnabled()) ? 1600 : 0;
        await this._showSyncedCutin(token, {
          sceneType: 'hermit_cutin',
          charId: 'hermit',
          badge: '記念仙人',
          title: evItem.title,
          text: evItem.text,
          moneyDelta: evItem.cash || 0,
          kind: 'good',
          autoCloseMs: hermitAutoMs,
          waitForClick: hermitAutoMs === 0,
          isCPU: isCPU
        });
        if (evItem.card && evItem.card.overflow && token === this._gameToken) {
          await this._resolveCardDrawOverflow(token, playerIdx, evItem.card.id, evItem.card.def, isCPU, isRemoteHuman, speakerLabel, isCPU);
        }
      }
    }

    if (stopRes.specialStationPrompt && token === this._gameToken) {
      var self = this;
      var spPrompt = stopRes.specialStationPrompt;
      var askRemoteChoice = async function (modalKind) {
        self.engine.getState().phase = 'station_modal';
        self._broadcastState({ event: 'open_stop_modal', modal: modalKind, prompt: spPrompt });
        var wRes = await self._waitRemoteStopModal(token, playerIdx, { modal: modalKind, prompt: spPrompt });
        return wRes ? wRes.modalChoice : undefined;
      };
      if (spPrompt.kind === 'bombiras_escape') {
        var bDoor = isCPU
          ? Momo.AI.decideSpecialStationAction(this.engine, playerIdx, spPrompt).doorIdx
          : (isRemoteHuman ? await askRemoteChoice('bombiras_escape') : await this._runMirroredModal(playerIdx, { kind: 'bombiras_escape', actorIdx: playerIdx, actorName: player.name, prompt: spPrompt }, function () { return Momo.UI.showBombirasEscapeModal(spPrompt); }));
        if (typeof bDoor !== 'number') bDoor = 0;
        if (isCPU) {
          await this._showCpuMirroredStep(token, playerIdx, { kind: 'bombiras_escape', prompt: spPrompt, cursorIdx: bDoor }, player.name + '社長は ボンビラス星脱出ロケットで 「' + (bDoor + 1) + '号機」を えらんだ！');
          if (token !== this._gameToken) return;
        }
        var escRes = this.engine.resolveBombirasEscape(playerIdx, bDoor);
        this._syncVisuals(true);
        this._broadcastState({ event: 'bombiras_escape_done' });
        if (escRes && escRes.escaped) {
          var escVfx = { theme: 'cyan', flash: 'white', telop: 'ボンビラス星 脱出成功！！', sub: '地球の「東京」へ無事生還した！！', speedlines: true, particles: 'confetti', duration: 1800 };
          Momo.UI.triggerImpactFX(escVfx);
          this._broadcastEvent({ type: 'VFX', opts: escVfx });
        }
        await this._showSyncedMessage(token, (escRes && escRes.escaped) ? '大当たり！！脱出ロケット発射で東京へ帰還した！！' : 'ハズレ…まだボンビラス星から脱出できない！！', { speaker: speakerLabel, actorIdx: playerIdx, canAnyoneAdvance: isCPU, autoAdvance: isCPU });
      } else if (spPrompt.kind === 'card_bank' && !isCPU) {
        if (isRemoteHuman) {
          this.engine.getState().phase = 'station_modal';
          this._broadcastState({ event: 'open_stop_modal', modal: 'card_bank', prompt: spPrompt });
          await this._waitRemoteStopModal(token, playerIdx, { modal: 'card_bank', prompt: spPrompt });
        } else {
          await this._runMirroredModal(playerIdx, { kind: 'card_bank', actorIdx: playerIdx, actorName: player.name, prompt: spPrompt }, function () { return Momo.UI.showCardBankModal(self._cardStationProxy(playerIdx), playerIdx); });
        }
      } else if (spPrompt.kind === 'dubbing') {
        var dubUid = isCPU
          ? Momo.AI.decideSpecialStationAction(this.engine, playerIdx, spPrompt).cardUid
          : (isRemoteHuman ? await askRemoteChoice('dubbing') : await this._runMirroredModal(playerIdx, { kind: 'dubbing', actorIdx: playerIdx, actorName: player.name, prompt: spPrompt }, function () { return Momo.UI.showDubbingModal(self.engine, playerIdx); }));
        if (dubUid) {
          if (isCPU) {
            var dubIdx = 0;
            for (var dbi = 0; dbi < (player.cards || []).length; dbi++) {
              if (player.cards[dbi] && player.cards[dbi].uid === dubUid) { dubIdx = dbi; break; }
            }
            await this._showCpuMirroredStep(token, playerIdx, { kind: 'dubbing', prompt: spPrompt, cursorIdx: dubIdx }, player.name + '社長は ダビング駅で 複製するカードを えらんだ！');
            if (token !== this._gameToken) return;
          }
          var dRes = this.engine.dubCardAtStation(playerIdx, dubUid);
          this._syncVisuals(true);
          this._broadcastState({ event: 'dubbing_done' });
          if (dRes && dRes.ok) await this._showSyncedMessage(token, 'ダビング成功！「' + (dRes.cardName || 'カード') + '」を複製した！', { speaker: speakerLabel, actorIdx: playerIdx, canAnyoneAdvance: isCPU, autoAdvance: isCPU });
        }
      } else if (spPrompt.kind === 'heliport') {
        var hDest = isCPU
          ? Momo.AI.decideSpecialStationAction(this.engine, playerIdx, spPrompt).targetNodeId
          : (isRemoteHuman ? await askRemoteChoice('heliport') : await this._runMirroredModal(playerIdx, { kind: 'heliport', actorIdx: playerIdx, actorName: player.name, prompt: spPrompt }, function () { return Momo.UI.showHeliportModal(self.engine, playerIdx, spPrompt); }));
        if (hDest) {
          if (isCPU) {
            var heliIdx = 0;
            var hTargs = (spPrompt && spPrompt.targets) || [];
            for (var hti = 0; hti < hTargs.length; hti++) {
              if (hTargs[hti] && hTargs[hti].nodeId === hDest) { heliIdx = hti; break; }
            }
            await this._showCpuMirroredStep(token, playerIdx, { kind: 'heliport', prompt: spPrompt, cursorIdx: heliIdx }, player.name + '社長は ヘリポートの行き先を えらんだ！');
            if (token !== this._gameToken) return;
          }
          var wRes = this.engine.warpViaHeliport(playerIdx, hDest);
          if (wRes && wRes.ok) {
            if (this.renderer && this.renderer.flyHelicopterTo) await this.renderer.flyHelicopterTo(hDest, 1000);
            this._syncVisuals(true);
            if (wRes.bombyTransfer) this._announceBombyTransfer(wRes.bombyTransfer);
            this._broadcastState({ event: 'heliport_done' });
            var wNodeLabel = (Momo.Util && typeof Momo.Util.formatNodeName === 'function') ? Momo.Util.formatNodeName(wRes.node) : ((wRes.node && wRes.node.name) || '');
            await this._showSyncedMessage(token, 'ヘリ空輸完了！「' + wNodeLabel + '」に着陸！（目的地まであと' + wRes.distToGoal + 'マス' + (wRes.holeInOne ? ' / ホールインワン!!' : '') + '）', { speaker: speakerLabel, actorIdx: playerIdx, canAnyoneAdvance: isCPU, autoAdvance: isCPU });
          }
        }
      } else if (spPrompt.kind === 'railway_ministry') {
        var doInv = isCPU
          ? Momo.AI.decideSpecialStationAction(this.engine, playerIdx, spPrompt).invest
          : (isRemoteHuman ? await askRemoteChoice('railway_ministry') : await this._runMirroredModal(playerIdx, { kind: 'railway_ministry', actorIdx: playerIdx, actorName: player.name, prompt: spPrompt }, function () { return Momo.UI.showRailwayMinistryModal(self.engine, playerIdx, spPrompt); }));
        if (doInv) {
          if (isCPU) {
            await this._showCpuMirroredStep(token, playerIdx, { kind: 'railway_ministry', prompt: spPrompt }, player.name + '社長は 鉄道省への出資を 決めた！');
            if (token !== this._gameToken) return;
          }
          var rmRes = this.engine.investRailwayMinistry(playerIdx);
          this._syncVisuals(true);
          this._broadcastState({ event: 'railway_done' });
          if (rmRes && rmRes.ok) await this._showSyncedMessage(token, rmRes.msg, { speaker: '鉄道省', actorIdx: playerIdx, canAnyoneAdvance: isCPU, autoAdvance: isCPU });
          else if (rmRes && rmRes.reason && !isCPU && !isRemoteHuman) Momo.UI.showToast(rmRes.reason);
        }
      }
      if (this.engine.getState().phase === 'station_modal') {
        this.engine.getState().phase = 'idle';
        this._syncVisuals(true);
        this._broadcastState({ event: 'special_done' });
      }
      if (token !== this._gameToken) return;
    }

    if (stopRes.ginjiEvent) {
      var gj = stopRes.ginjiEvent;
      this._broadcastEvent({ type: 'GINJI_2STAGE', ginjiEvent: gj, autoCloseMs: isCPU ? 1100 : 1800 });
      if (typeof Momo.UI.showGinjiTwoStageFX === 'function' && gj.isTwoStage) {
        await Momo.UI.showGinjiTwoStageFX(gj, this.renderer, isCPU ? 1200 : 1900);
      } else {
        await this._showSyncedCutin(token, { sceneType: gj.blocked ? 'ginji_busted' : 'ginji_cutin', charId: gj.blocked ? 'pato' : 'ginji', title: 'スリの銀次！！', text: gj.revealText || '', autoCloseMs: 1300 });
      }
      if (token !== this._gameToken) return;
      this._syncVisuals(true);
      if (gj.blocked) {
        await this._showSyncedMessage(
          token,
          (gj.blockedBy === 'hero_mito' ? '水戸黄門の印籠が光り、' : (gj.blockedBy === 'hechhara' ? 'へっちゃらカードが働き、' : 'パトカードが出動し、')) + 'スリの銀次を 見事に撃退した！',
          { speaker: 'スリの銀次', actorIdx: playerIdx, canAnyoneAdvance: isCPU, autoAdvance: isCPU }
        );
      } else {
        await this._showSyncedMessage(token, [
          { t: (gj.revealText || 'スリの銀次に 持ち金をスられてしまった！') + ' 被害額 ' },
          { t: Momo.Util.formatMoney(gj.stolen), tone: 'minus' },
          { t: '…' }
        ], { speaker: 'スリの銀次', actorIdx: playerIdx, canAnyoneAdvance: isCPU, autoAdvance: isCPU });
      }
      if (token !== this._gameToken) return;
    }

    var events = stopRes.events || [];
    var findEvent = function (typeA, typeB) {
      for (var k = 0; k < events.length; k++) {
        if (events[k].type === typeA || (typeB && events[k].type === typeB)) return events[k];
      }
      return null;
    };

    var effType = stopRes.effectiveType || nodeType;

    if (effType === 'blue') {
      var blueEv = findEvent('blue');
      var blueR = stopRes.roulette || (blueEv && blueEv.roulette);
      await this._showSyncedMessage(token, player.name + '社長は プラス駅に 止まった！', {
        speaker: speakerLabel,
        actorIdx: playerIdx,
        canAnyoneAdvance: isCPU,
        autoAdvance: isCPU
      });
      if (token !== this._gameToken) return;
      var blueApplied = null;
      if (blueR && Array.isArray(blueR.items) && blueR.items.length > 0) {
        var blueLanded = await this._runSyncedRoulette(token, {
          kind: 'money_plus',
          items: blueR.items,
          actorName: speakerLabel
        }, playerIdx, isCPU);
        if (token !== this._gameToken) return;
        if (blueR.pending && typeof this.engine.applyRouletteResult === 'function') {
          blueApplied = this.engine.applyRouletteResult(playerIdx, blueR, blueLanded);
        }
        this._syncVisuals(false);
        this._broadcastState({ event: 'roulette_applied', playerIdx: playerIdx });
      }
      var plusAmt = (blueApplied && typeof blueApplied.amount === 'number')
        ? blueApplied.amount
        : (blueEv ? blueEv.amount : (blueR ? blueR.amount : 0));
      var blueZekko = !!( (blueApplied && blueApplied.zekkochoBoost) || (blueEv && blueEv.zekkochoBoost) );
      await this._showSyncedMessage(token, [
        { t: 'プラス ' },
        { t: Momo.Util.formatMoney(plusAmt), tone: 'plus' },
        { t: '！' + (blueZekko ? '（絶好調パワー！）' : '') }
      ], { effect:'station_credit', speaker: speakerLabel, actorIdx: playerIdx, canAnyoneAdvance: isCPU, autoAdvance: isCPU });
      if (token !== this._gameToken) return;
    } else if (effType === 'galaxy_blue') {
      var gBlueEv = findEvent('blue');
      var gAmt = gBlueEv ? gBlueEv.amount : 0;
      await this._showSyncedMessage(token, [
        { t: '銀河鉄道プラス駅！5倍パワーで ' },
        { t: Momo.Util.formatMoney(gAmt), tone: 'plus' },
        { t: ' を獲得！！' }
      ], { speaker: speakerLabel, actorIdx: playerIdx, canAnyoneAdvance: isCPU, autoAdvance: isCPU });
      if (token !== this._gameToken) return;
    } else if (effType === 'galaxy_card') {
      var gcEv = findEvent('nice_card');
      var gcDef = (gcEv && (gcEv.pendingCardDef || gcEv.def || gcEv.card)) || null;
      var gcName = (gcDef && gcDef.name) || '極上カード';
      if (gcEv && gcEv.overflow && (gcEv.cardId || gcDef)) {
        await this._resolveCardDrawOverflow(token, playerIdx, gcEv.cardId || (gcDef && gcDef.id), gcDef, isCPU, isRemoteHuman, speakerLabel, isCPU);
      } else {
        await this._showSyncedMessage(token, '銀河カード駅！ 「' + gcName + '」を 手に入れた！', { speaker: speakerLabel, actorIdx: playerIdx, canAnyoneAdvance: isCPU, autoAdvance: isCPU });
      }
      if (token !== this._gameToken) return;
    } else if (effType === 'bombiras_red') {
      var bRedEv = findEvent('red');
      var bLoss = Math.abs(bRedEv ? bRedEv.amount : 0);
      await this._showSyncedMessage(token, [
        { t: 'ボンビラス星の大赤字マス… ' },
        { t: Momo.Util.formatMoney(bLoss), tone: 'minus' },
        { t: ' の大損害！！' }
      ], { speaker: 'ボンビラス星', actorIdx: playerIdx, canAnyoneAdvance: isCPU, autoAdvance: isCPU });
      if (token !== this._gameToken) return;
    } else if (effType === 'red') {
      var redEv = findEvent('red');
      var redR = stopRes.roulette || (redEv && redEv.roulette);
      await this._showSyncedMessage(token, player.name + '社長は マイナス駅に 止まった！', {
        speaker: speakerLabel,
        actorIdx: playerIdx,
        canAnyoneAdvance: isCPU,
        autoAdvance: isCPU
      });
      if (token !== this._gameToken) return;
      var redApplied = null;
      if (redR && Array.isArray(redR.items) && redR.items.length > 0) {
        var redLanded = await this._runSyncedRoulette(token, {
          kind: 'money_minus',
          items: redR.items,
          actorName: speakerLabel
        }, playerIdx, isCPU);
        if (token !== this._gameToken) return;
        if (redR.pending && typeof this.engine.applyRouletteResult === 'function') {
          redApplied = this.engine.applyRouletteResult(playerIdx, redR, redLanded);
        }
        this._syncVisuals(false);
        this._broadcastState({ event: 'roulette_applied', playerIdx: playerIdx });
      }
      var lossAmt = Math.abs((redApplied && typeof redApplied.amount === 'number')
        ? redApplied.amount
        : (redEv ? redEv.amount : (redR ? redR.amount : 0)));
      var redShield = !!((redApplied && redApplied.shielded) || (redEv && redEv.shielded));
      var red10x = !!((redApplied && redApplied.red10x) || (redEv && redEv.red10x));
      await this._showSyncedMessage(token, [
        { t: 'マイナス ' },
        { t: Momo.Util.formatMoney(lossAmt), tone: 'minus' },
        { t: '…' + (redShield ? '（半減ガード！）' : '') + (red10x ? '（キング呪い10倍！！）' : '') }
      ], { effect:'station_debit', speaker: speakerLabel, actorIdx: playerIdx, canAnyoneAdvance: isCPU, autoAdvance: isCPU });
      if (token !== this._gameToken) return;
    } else if (effType === 'card' || effType === 'nice_card' || effType === 'sea_card') {
      var cardEv = findEvent('card_gain', 'nice_card_gain');
      var cardR = stopRes.roulette || (cardEv && cardEv.roulette);
      var stLabel = effType === 'nice_card' ? 'ナイスカード駅' : (effType === 'sea_card' ? '海のカードマス' : 'カード駅');
      var upgradedByZ = !!((cardEv && cardEv.upgradedByZekkocho) || (cardR && cardR.upgradedByZekkocho));
      await this._showSyncedMessage(token, player.name + '社長は ' + stLabel + (upgradedByZ ? '（絶好調で格上げ！）' : '') + 'に 止まった！', {
        speaker: speakerLabel,
        actorIdx: playerIdx,
        canAnyoneAdvance: isCPU,
        autoAdvance: isCPU
      });
      if (token !== this._gameToken) return;
      var cardApplied = null;
      if (cardR && Array.isArray(cardR.items) && cardR.items.length > 0) {
        var cardLanded = await this._runSyncedRoulette(token, {
          kind: effType === 'nice_card' ? 'nice_card' : 'card',
          items: cardR.items,
          actorName: speakerLabel
        }, playerIdx, isCPU);
        if (token !== this._gameToken) return;
        if (cardR.pending && typeof this.engine.applyRouletteResult === 'function') {
          cardApplied = this.engine.applyRouletteResult(playerIdx, cardR, cardLanded);
        }
        this._syncVisuals(false);
        this._broadcastState({ event: 'roulette_applied', playerIdx: playerIdx });
      }
      var cDefObj = (cardApplied && (cardApplied.pendingCardDef || cardApplied.def)) ||
        (cardEv && (cardEv.pendingCardDef || cardEv.def || cardEv.card)) ||
        (cardR && cardR.card) || null;
      var cId = (cardApplied && cardApplied.cardId) || (cardEv && cardEv.cardId) || (cDefObj && cDefObj.id) || null;
      var cName = (cDefObj && cDefObj.name) || (cardApplied && cardApplied.card && cardApplied.card.name) || 'カード';
      var cDesc = (cDefObj && cDefObj.desc) || '';
      var isCardOverflow = !!((cardApplied && cardApplied.overflow) || (cardEv && cardEv.overflow));
      if (isCardOverflow && (cId || cDefObj)) {
        await this._resolveCardDrawOverflow(token, playerIdx, cId, cDefObj, isCPU, isRemoteHuman, speakerLabel, isCPU);
      } else if (isCardOverflow) {
        await this._showSyncedMessage(
          token,
          player.name + '社長は 「' + cName + '」を 引いたが、カード袋がいっぱいで 受け取れなかった！',
          { speaker: speakerLabel, actorIdx: playerIdx, canAnyoneAdvance: isCPU, autoAdvance: isCPU }
        );
      } else {
        await this._showSyncedMessage(token, [
          { t: player.name + '社長は 「' },
          { t: cName, tone: 'plus' },
          { t: '」を 手に入れた！' + (cDesc ? '（' + cDesc + '）' : '') }
        ], { effect:'station_card', speaker: speakerLabel, actorIdx: playerIdx, canAnyoneAdvance: isCPU, autoAdvance: isCPU });
      }
      if (token !== this._gameToken) return;
    } else if (effType === 'takara') {
      var takaraEv = findEvent('takara');
      var takaraR = stopRes.roulette || (takaraEv && takaraEv.roulette);
      await this._showSyncedMessage(token, player.name + '社長は 宝くじ駅に 止まった！', {
        speaker: speakerLabel,
        actorIdx: playerIdx,
        canAnyoneAdvance: isCPU,
        autoAdvance: isCPU
      });
      if (token !== this._gameToken) return;
      var takaraApplied = null;
      if (takaraR && Array.isArray(takaraR.items) && takaraR.items.length > 0) {
        var takaraLanded = await this._runSyncedRoulette(token, {
          kind: 'takara',
          items: takaraR.items,
          actorName: speakerLabel
        }, playerIdx, isCPU);
        if (token !== this._gameToken) return;
        if (takaraR.pending && typeof this.engine.applyRouletteResult === 'function') {
          takaraApplied = this.engine.applyRouletteResult(playerIdx, takaraR, takaraLanded);
        }
        this._syncVisuals(false);
        this._broadcastState({ event: 'roulette_applied', playerIdx: playerIdx });
      }
      var prizeAmt = (takaraApplied && typeof takaraApplied.amount === 'number')
        ? takaraApplied.amount
        : (takaraEv ? takaraEv.amount : (takaraR ? takaraR.amount : 0));
      var prizeTier = (takaraApplied && (takaraApplied.tier || takaraApplied.label)) ||
        (takaraEv && takaraEv.tier) || (takaraR && takaraR.tier) || '';
      if (prizeAmt > 0) {
        await this._showSyncedMessage(token, [
          { t: 'おめでとう！ ' + prizeTier + ' 当選！ ' },
          { t: Momo.Util.formatMoney(prizeAmt), tone: 'plus' },
          { t: ' を獲得した！' }
        ], { effect:'station_prize', speaker: speakerLabel, actorIdx: playerIdx, canAnyoneAdvance: isCPU, autoAdvance: isCPU });
      } else {
        await this._showSyncedMessage(token, 'ざんねん！ 今回の宝くじは ハズレだった…', {
          speaker: speakerLabel,
          actorIdx: playerIdx,
          canAnyoneAdvance: isCPU,
          autoAdvance: isCPU
        });
      }
      if (token !== this._gameToken) return;
    } else if (nodeType === 'property' && stopRes.stationOptions) {
      await this._showSyncedMessage(token, player.name + '社長は 物件駅「' + nodeName + '」に 止まった！', {
        speaker: speakerLabel,
        actorIdx: playerIdx,
        canAnyoneAdvance: isCPU,
        autoAdvance: isCPU
      });
      if (token !== this._gameToken) return;
      var propHeroEvents = [];
      if (isCPU) {
        var buys = Momo.AI && typeof Momo.AI.decidePropertyPurchases === 'function'
          ? Momo.AI.decidePropertyPurchases(this.engine, playerIdx, stopRes.node.id)
          : [];
        await this._showCpuMirroredStep(token, playerIdx, {
          kind: 'prop_menu',
          nodeId: stopRes.node.id,
          stationName: nodeName,
          cursorIdx: buys.length > 0 ? 0 : 2
        }, player.name + '社長は 「' + (buys.length > 0 ? '買う' : 'やめる') + '」を えらんだ！');
        if (token !== this._gameToken) return;

        var boughtLabels = [];
        var firstBoughtPid = null;
        for (var b = 0; b < buys.length && token === this._gameToken; b++) {
          var act = buys[b];
          var bRes = this.engine.buyProperty(playerIdx, act.propId);
          if (bRes && bRes.ok) {
            if (!firstBoughtPid) firstBoughtPid = act.propId;
            boughtLabels.push('「' + bRes.propName + '」');
            if (bRes.heroEntranceEvent) propHeroEvents.push(bRes.heroEntranceEvent);
            this._syncVisuals(true);
            this._broadcastState({ event: 'prop_updated' });
          }
        }
        if (boughtLabels.length > 0) {
          var propCursor = 0;
          var stInfoCpu = this.engine.getStationInfo(stopRes.node.id);
          var stPropsCpu = (stInfoCpu && stInfoCpu.properties) || [];
          for (var spIdx = 0; spIdx < stPropsCpu.length; spIdx++) {
            if (stPropsCpu[spIdx] && stPropsCpu[spIdx].id === firstBoughtPid) { propCursor = spIdx; break; }
          }
          await this._showCpuMirroredStep(token, playerIdx, {
            kind: 'property',
            nodeId: stopRes.node.id,
            cursorIdx: propCursor
          }, player.name + '社長は ' + boughtLabels.join('・') + ' を 購入した！');
        }
        if (token !== this._gameToken) return;
      } else if (isRemoteHuman) {
        this.engine.getState().phase = 'property';
        this._broadcastState({ event: 'open_stop_modal', modal: 'property', nodeId: stopRes.node.id });
        propHeroEvents = (await this._waitRemoteStopModal(token, playerIdx, { modal: 'property', nodeId: stopRes.node.id })) || [];
        if (token !== this._gameToken) return;
      } else {
        propHeroEvents = await this._handlePropertyStationMenuFlow(token, playerIdx, stopRes.node.id, nodeName);
        if (token !== this._gameToken) return;
        this._syncVisuals(true);
      }
      await this._presentPropertyHeroRecruits(token, playerIdx, propHeroEvents, isCPU, isRemoteHuman, stopRes.node.id);
    } else if (nodeType === 'card_shop' && stopRes.shopCards && stopRes.shopCards.length > 0) {
      await this._showSyncedMessage(token, player.name + '社長は カード売場「' + nodeName + '」に 止まった！', {
        speaker: speakerLabel,
        actorIdx: playerIdx,
        canAnyoneAdvance: isCPU,
        autoAdvance: isCPU
      });
      if (token !== this._gameToken) return;
      if (isCPU) {
        var pick = Momo.AI && typeof Momo.AI.decideCardShopPurchase === 'function'
          ? Momo.AI.decideCardShopPurchase(this.engine, playerIdx, stopRes.shopCards)
          : null;
        var shopCursor = 0;
        var shopMsg = player.name + '社長は カードを 買わずに 店を出た。';
        if (pick) {
          for (var sk = 0; sk < stopRes.shopCards.length; sk++) {
            if (stopRes.shopCards[sk] && stopRes.shopCards[sk].id === pick.cardId) { shopCursor = sk; break; }
          }
          var sRes = this.engine.buyCardFromShop(playerIdx, pick.cardId, pick.replaceUid);
          if (sRes && sRes.ok) {
            shopMsg = player.name + '社長は カード売場で 「' + (sRes.def ? sRes.def.name : 'カード') + '」を 購入した！';
            this._syncVisuals(true);
            this._broadcastState({ event: 'shop_updated' });
          }
        }
        await this._showCpuMirroredStep(token, playerIdx, {
          kind: 'card_shop',
          shopCards: stopRes.shopCards,
          cursorIdx: shopCursor
        }, shopMsg);
        if (token !== this._gameToken) return;
      } else if (isRemoteHuman) {
        this.engine.getState().phase = 'card_shop';
        this._broadcastState({ event: 'open_stop_modal', modal: 'card_shop', shopCards: stopRes.shopCards });
        await this._waitRemoteStopModal(token, playerIdx, { modal: 'card_shop', shopCards: stopRes.shopCards });
        if (token !== this._gameToken) return;
      } else {
        await this._handleShopFlow(token, playerIdx, stopRes.shopCards);
        if (token !== this._gameToken) return;
      }
    } else if (nodeType === 'airport' && stopRes.airportOptions && stopRes.airportOptions.length > 0) {
      await this._showSyncedMessage(token, player.name + '社長は 「' + (nodeName || '空港') + '」に 止まった！', {
        speaker: speakerLabel,
        actorIdx: playerIdx,
        canAnyoneAdvance: isCPU,
        autoAdvance: isCPU
      });
      if (token !== this._gameToken) return;
      if (isCPU) {
        await this._showCpuMirroredStep(token, playerIdx, {
          kind: 'airport',
          airports: stopRes.airportOptions
        }, player.name + '社長は 今回は フライトしなかった。');
      } else if (isRemoteHuman) {
        this.engine.getState().phase = 'airport';
        this._broadcastState({ event: 'open_stop_modal', modal: 'airport', airportOptions: stopRes.airportOptions });
        await this._waitRemoteStopModal(token, playerIdx, { modal: 'airport', airportOptions: stopRes.airportOptions });
      } else {
        var destId = await this._runMirroredModal(playerIdx, {
          kind: 'airport',
          actorIdx: playerIdx,
          actorName: player.name,
          airports: stopRes.airportOptions
        }, function () {
          return Momo.UI.openAirportModal(player, stopRes.airportOptions);
        });
        if (token !== this._gameToken) return;
        if (destId) {
          var fRes = this.engine.flyToAirport(playerIdx, destId);
          if (fRes && fRes.ok) {
            this._syncVisuals(true);
            if (fRes.bombyTransfer) this._announceBombyTransfer(fRes.bombyTransfer);
            this._broadcastState({ event: 'airport_flight' });
            await this._showSyncedMessage(token, player.name + '社長は ' + fRes.destName + ' へ フライトした！', {
              speaker: speakerLabel,
              actorIdx: playerIdx,
              canAnyoneAdvance: isCPU
            });
          }
        }
      }
      if (token !== this._gameToken) return;
    } else if (nodeName) {
      await this._showSyncedMessage(token, player.name + '社長は 「' + nodeName + '」に 止まった！', {
        speaker: speakerLabel,
        actorIdx: playerIdx,
        canAnyoneAdvance: isCPU,
        autoAdvance: isCPU
      });
      if (token !== this._gameToken) return;
    }

    var updatedP = this.engine.getState().players[playerIdx];
    if (updatedP.money < 0 && updatedP.properties && updatedP.properties.length > 0) {
      if (isCPU) {
        var sales = Momo.AI && typeof Momo.AI.decideDebtSales === 'function'
          ? Momo.AI.decideDebtSales(this.engine, playerIdx, Math.abs(updatedP.money))
          : [];
        if (sales.length > 0) {
          await this._showCpuMirroredStep(token, playerIdx, {
            kind: 'debt_sell',
            cursorIdx: 0
          }, updatedP.name + '社長は 借金返済のため 物件を ' + sales.length + '件 売却した！');
          if (token !== this._gameToken) return;
          for (var si = 0; si < sales.length; si++) {
            this.engine.sellProperty(playerIdx, sales[si]);
          }
          this._syncVisuals(true);
          this._broadcastState({ event: 'prop_updated' });
        }
      } else if (isRemoteHuman) {
        this.engine.getState().phase = 'selling';
        this._broadcastState({ event: 'open_stop_modal', modal: 'selling' });
        await this._waitRemoteStopModal(token, playerIdx, { modal: 'selling' });
      } else {
        await this._runMirroredModal(playerIdx, {
          kind: 'debt_sell',
          actorIdx: playerIdx,
          actorName: updatedP.name
        }, function () {
          return Momo.UI.openDebtSellModal(playerIdx, this.engine);
        }.bind(this));
        if (token !== this._gameToken) return;
        this._syncVisuals(true);
      }
    }
  };

  AppController.prototype._handleShopFlow = async function (token, playerIdx, shopCards) {
    var self = this;
    var shopProxy = this._cardStationProxy(playerIdx);
    while (token === this._gameToken) {
      var st = this.engine.getState();
      var p = st.players[playerIdx];
      var res = await this._runMirroredModal(playerIdx, {
        kind: 'card_shop',
        actorIdx: playerIdx,
        actorName: p ? p.name : '',
        shopCards: shopCards
      }, function () {
        return Momo.UI.openCardShopModal(p, shopCards, shopProxy);
      });
      if (token !== this._gameToken || !res || res.done) break;
      if (res.openSell && typeof Momo.UI.openCardSellModal === 'function') {
        await this._runMirroredModal(playerIdx, {
          kind: 'card_sell',
          actorIdx: playerIdx,
          actorName: p ? p.name : ''
        }, function () {
          return Momo.UI.openCardSellModal(self.engine.getState().players[playerIdx], shopProxy);
        });
        if (token !== this._gameToken) break;
        this._syncVisuals(true);
        if (this._onlineMode && this._isOnlineHost) {
          this._broadcastState({ event: 'card_sold', playerIdx: playerIdx });
        }
        continue;
      }
      if (res.needReplace && res.buyCardId) {
        var curShopPlayer = self.engine.getState().players[playerIdx];
        var cardsByIdShop = (Momo.ContentData && Momo.ContentData.CARDS_BY_ID) || {};
        var shopCardDef = res.cardDef || cardsByIdShop[res.buyCardId] || { id: res.buyCardId, name: res.buyCardId, desc: '' };
        var rep = (typeof Momo.UI.openCardReplaceModal === 'function')
          ? await this._runMirroredModal(playerIdx, {
              kind: 'card_replace',
              actorIdx: playerIdx,
              actorName: curShopPlayer ? curShopPlayer.name : '',
              cardDef: shopCardDef,
              options: { mode: 'shop', price: shopCardDef.price }
            }, function () {
              return Momo.UI.openCardReplaceModal(curShopPlayer, shopCardDef, { mode: 'shop', price: shopCardDef.price });
            })
          : await this._runMirroredModal(playerIdx, {
              kind: 'card_bag',
              actorIdx: playerIdx,
              actorName: curShopPlayer ? curShopPlayer.name : '',
              options: { discardMode: true, title: '入れ替えるカードを選択', subtitle: '新しく買うカードの代わりに手放すカードを選んでください' }
            }, function () {
              return Momo.UI.openCardBagModal(curShopPlayer, { discardMode: true, title: '入れ替えるカードを選択', subtitle: '新しく買うカードの代わりに手放すカードを選んでください' });
            });
        if (token !== this._gameToken) break;
        var chosenRepUid = (rep && rep.action === 'replace' && rep.replaceUid)
          ? rep.replaceUid
          : ((rep && !rep.action && rep.cardUid) ? rep.cardUid : null);
        if (chosenRepUid) {
          var bRes = this.engine.buyCardFromShop(playerIdx, res.buyCardId, chosenRepUid);
          if (bRes && bRes.ok) {
            Momo.UI.showToast((bRes.def ? bRes.def.name : 'カード') + 'を購入しました！');
            this._syncVisuals(true);
            if (this._onlineMode && this._isOnlineHost) {
              this._broadcastState({ event: 'shop_updated', playerIdx: playerIdx });
            }
          } else if (bRes && bRes.reason) {
            Momo.UI.showToast(bRes.reason);
          }
        }
      }
    }
  };

  /* ---------------------------------------------------------
     End of Turn, Monthly Events, March Settlement
     --------------------------------------------------------- */
  AppController.prototype._handleEndTurn = async function (token, isCPU) {
    var prevIdx = this.engine.getState().currentPlayerIdx;
    var endRes = this.engine.endTurn();
    if (!endRes || token !== this._gameToken) return 'stop';

    var bombyEntrance = (endRes.events || []).find(function (event) {
      return event.type === 'char_entrance' && event.role === 'bomby_transform';
    });
    var hasPersonalEndTurn = !!(
      endRes.bombyResult ||
      (Array.isArray(endRes.passiveResults) && endRes.passiveResults.length > 0) ||
      (Array.isArray(endRes.heroResults) && endRes.heroResults.length > 0) ||
      endRes.kaijuResult ||
      endRes.oidonResult
    );
    var cpuReadMs = isCPU && this._isCpuAutoEnabled() ? scaledSpeedMs(CPU_READ_MS, 100) : 0;

    try {
      this._inEndTurnPersonalPhase = hasPersonalEndTurn;
      this._turnActorIdx = hasPersonalEndTurn ? prevIdx : this.engine.getState().currentPlayerIdx;
      if (bombyEntrance) {
        var reveal = Momo.UI.showBombyTransformFX(bombyEntrance);
        this._broadcastEvent({ type: 'BOMBY_TRANSFORM_FEINT', entranceEvent: bombyEntrance });
        await reveal;
        if (token !== this._gameToken) return 'stop';
      }
      this._syncVisuals(false);
      this._broadcastState({ event: 'end_turn' });

      if (endRes.bombyResult) {
        var br = endRes.bombyResult;
        var formId = br.form || 'normal';
        var bDef = (Momo.ContentData.BOMBIES && Momo.ContentData.BOMBIES[formId]) || { name: '貧乏神' };
        var titleTxt = br.blocked ? '悪行を阻止！' : br.actionName || bDef.name + ' の悪行！';
        var descTxt = br.text || '';
        var holderP = this.engine.getState().players[prevIdx];

        if (br.interactiveQuiz && token === this._gameToken) {
          var isRemoteQuizActor = !isCPU && this._onlineMode && this._isOnlineHost && holderP && holderP.isHuman && prevIdx !== this._localSlotIdx;
          var qResChoice = 0;
          if (isCPU) {
            qResChoice = Momo.AI.decideBombyQuizAnswer ? Momo.AI.decideBombyQuizAnswer(br.interactiveQuiz) : 0;
            await this._showCpuMirroredStep(token, prevIdx, {
              kind: 'bomby_quiz',
              quiz: br.interactiveQuiz,
              cursorIdx: qResChoice
            }, (holderP ? holderP.name : '') + '社長は クイズ「' + ((br.interactiveQuiz.choices && br.interactiveQuiz.choices[qResChoice]) || ((qResChoice + 1) + '番')) + '」を えらんだ！');
            if (token !== this._gameToken) return 'stop';
          } else if (isRemoteQuizActor) {
            this.engine.getState().phase = 'station_modal';
            this._broadcastState({ event: 'open_stop_modal', modal: 'bomby_quiz', quiz: br.interactiveQuiz });
            var qWait = await this._waitRemoteStopModal(token, prevIdx, { modal: 'bomby_quiz', quiz: br.interactiveQuiz });
            qResChoice = (qWait && typeof qWait.modalChoice === 'number') ? qWait.modalChoice : 0;
            this.engine.getState().phase = 'idle';
          } else {
            qResChoice = await this._runMirroredModal(prevIdx, { kind: 'bomby_quiz', actorIdx: prevIdx, actorName: holderP ? holderP.name : '', quiz: br.interactiveQuiz }, function () {
              return Momo.UI.showBombyQuizModal(br.interactiveQuiz);
            });
          }
          var qOutcome = this.engine.resolveBombyQuiz(prevIdx, qResChoice);
          this._syncVisuals(false);
          this._broadcastState({ event: 'quiz_done' });
          if (qOutcome && qOutcome.ok) {
            var qVfx = {
              theme: qOutcome.correct ? 'gold' : 'crimson',
              flash: qOutcome.correct ? 'gold' : 'red',
              telop: qOutcome.correct ? 'クイズ大正解！！' : '不正解！！罰金！！',
              sub: '正解：「' + qOutcome.answerName + '」' + (qOutcome.correct ? '' : (' / -' + Momo.Util.formatMoney(qOutcome.penalty))),
              speedlines: true,
              particles: qOutcome.correct ? 'confetti' : 'fire',
              shake: qOutcome.correct ? false : 'light',
              topBanner: true,
              duration: 1550
            };
            Momo.UI.triggerImpactFX(qVfx);
            this._broadcastEvent({ type: 'VFX', opts: qVfx });
            await this._showSyncedMessage(token, (qOutcome.correct ? '大正解！！ ' : 'ザンネン不正解… ') + (qOutcome.explain || ''), { speaker: bDef.name, actorIdx: prevIdx, canAnyoneAdvance: isCPU, autoAdvance: isCPU });
          }
        } else {
          var isBlackDice = !!(br.isBlackDice || Array.isArray(br.blackDiceRolls));
          await this._showSyncedCutin(token, {
            sceneType: isBlackDice ? 'king_black_dice_10' : 'bomby_cutin',
            charId: 'bomby_' + formId,
            bombyType: formId,
            targetIdx: prevIdx,
            badge: bDef.name,
            title: titleTxt,
            text: descTxt,
            moneyDelta: br.amountLost ? -br.amountLost : 0,
            kind: br.blocked ? 'good' : 'bad',
            blocked: !!br.blocked,
            blackDiceRolls: br.blackDiceRolls || null,
            diceSum: br.diceSum || 0,
            actionId: br.actionId || '',
            effect: isBlackDice ? '' : br.effect,
            destination: br.destination || '',
            payload: { form: formId, blackDiceRolls: br.blackDiceRolls || null, diceSum: br.diceSum || 0 },
            autoCloseMs: br.effect === 'wind' ? 2800 : br.effect ? 1750 : 1200,
            isCPU: isCPU
          });
          if (token !== this._gameToken) return 'stop';
          this._syncVisuals(false);
          var bParts = [{ t: descTxt }];
          if (br.amountLost && br.amountLost > 0) {
            bParts.push({ t: '（損害 ' });
            bParts.push({ t: Momo.Util.formatMoney(br.amountLost), tone: 'minus' });
            bParts.push({ t: '）' });
          }
          await this._showSyncedMessage(token, bParts, {
            speaker: bDef.name,
            actorIdx: prevIdx,
            canAnyoneAdvance: isCPU,
            autoAdvance: isCPU
          });
        }
        if (token !== this._gameToken) return 'stop';
      }

      if (Array.isArray(endRes.passiveResults) && endRes.passiveResults.length > 0) {
        var stPassive = this.engine.getState();
        for (var pi = 0; pi < endRes.passiveResults.length; pi++) {
          var pr = endRes.passiveResults[pi];
          if (!pr) continue;
          var prActorIdx = typeof pr.playerIdx === 'number' ? pr.playerIdx : prevIdx;
          var prActorP = (stPassive && stPassive.players) ? stPassive.players[prActorIdx] : null;
          var prIsCpu = !prActorP || !prActorP.isHuman || !!prActorP.isCPU;
          if (pr.evolution) {
            await this._showSyncedCutin(token, {
              sceneType: 'evolution_cutin', actorIdx: prActorIdx, autoCloseMs: 2250,
              evolution: pr.evolution, kind: pr.evolution.good ? 'good' : 'bad',
              title: (prActorP ? prActorP.name + '社長の' : '') + 'カードが進化！'
            });
            if (token !== this._gameToken) return 'stop';
          }
          var pParts = [{ t: pr.text || (pr.cardName + ' の効果が発動した！') }];
          if (pr.amount && pr.amount !== 0) {
            pParts.push({ t: ' ' });
            pParts.push({
              t: (pr.amount > 0 ? '+' : '-') + Momo.Util.formatMoney(Math.abs(pr.amount)),
              tone: pr.amount > 0 ? 'plus' : 'minus'
            });
          }
          await this._showSyncedMessage(token, pParts, {
            speaker: pr.cardName || '所持カード効果',
            actorIdx: prActorIdx,
            canAnyoneAdvance: prIsCpu,
            autoAdvance: prIsCpu
          });
          if (token !== this._gameToken) return 'stop';
          this._syncVisuals(false);
        }
      }

      if (Array.isArray(endRes.heroResults)) {
        for (var h = 0; h < endRes.heroResults.length; h++) {
          var hr = endRes.heroResults[h];
          var isBetray = hr.type === 'hero_betrayal';
          var hName = hr.heroName || (hr.hero && hr.hero.name) || '歴史ヒーロー';
          var hCharId = hr.heroId || (hr.hero && hr.hero.id ? (String(hr.hero.id).indexOf('hero_') === 0 ? hr.hero.id : ('hero_' + hr.hero.id)) : 'hero');
          var hParts = [{ t: hr.text || (hName + 'が 助けてくれた！') }];
          if (hr.amount && hr.amount !== 0) {
            hParts.push({ t: ' ' + (hr.amount > 0 ? '+' : '-') });
            hParts.push({ t: Momo.Util.formatMoney(Math.abs(hr.amount)), tone: hr.amount > 0 ? 'plus' : 'minus' });
          }
          if (isBetray) {
            var betVfx = { theme: 'purple', flash: 'red', telop: '明智光秀の裏切り！！', sub: '「敵は本能寺にあり！！」', speedlines: true, particles: 'fire', shake: 'heavy', duration: 1850 };
            Momo.UI.triggerImpactFX(betVfx);
            this._broadcastEvent({ type: 'VFX', opts: betVfx });
          }
          await this._showSyncedCharEntrance(token, {
            charId: hCharId,
            targetIdx: prevIdx,
            badge: isBetray ? '謀反・裏切り！！' : '歴史ヒーロー援護！',
            title: isBetray ? (hName + ' 裏切り！！') : (hName + ' 参上！'),
            speaker: hName,
            quote: hParts,
            kind: isBetray ? 'bad' : 'good',
            focusNodeId: this.engine.getState().players[prevIdx] ? this.engine.getState().players[prevIdx].nodeId : null,
            autoAdvance: isCPU
          });
          if (token !== this._gameToken) return 'stop';
        }
      }

      if (endRes.kaijuResult) {
        var kr = endRes.kaijuResult;
        var isGoodK = kr.kaiju ? !!kr.kaiju.good : true;
        var kName = kr.kaiju ? kr.kaiju.name : '名産怪獣';
        var kParts = [{ t: kr.text || (kName + 'が 現れた！') }];
        if (kr.amount) {
          kParts.push({ t: ' ' });
          kParts.push({
            t: (kr.amount > 0 ? '+' : '-') + Momo.Util.formatMoney(Math.abs(kr.amount)),
            tone: kr.amount > 0 ? 'plus' : 'minus'
          });
        }
        await this._showSyncedCharEntrance(token, {
          charId: (kr.kaiju && kr.kaiju.id) ? (String(kr.kaiju.id).indexOf('kaiju_') === 0 ? kr.kaiju.id : ('kaiju_' + kr.kaiju.id)) : 'kaiju',
          targetIdx: prevIdx,
          badge: '名産怪獣出現！',
          title: kName,
          speaker: kName,
          quote: kParts,
          kind: isGoodK ? 'good' : 'bad',
          autoAdvance: isCPU
        });
        if (token !== this._gameToken) return 'stop';
      }

      if (endRes.oidonResult) {
        var oid = endRes.oidonResult;
        var oidVfx = {
          theme: oid.isFarewell ? 'blue' : 'gold',
          flash: 'gold',
          telop: oid.isFarewell ? 'おいどん お別れ…' : 'おいどん大活躍！！',
          sub: oid.actionId === 'oidon_goal_warp_farewell' ? '目的地ワープ！！' : '太っ腹プレゼント発動！！',
          speedlines: true,
          particles: 'confetti',
          topBanner: true,
          duration: 1650
        };
        Momo.UI.triggerImpactFX(oidVfx);
        this._broadcastEvent({ type: 'VFX', opts: oidVfx });
        await this._showSyncedCharEntrance(token, {
          charId: oid.isFarewell ? 'oidon_bye' : 'oidon',
          targetIdx: prevIdx,
          badge: oid.isFarewell ? 'ありがとう おいどん！' : '助っ人 おいどん',
          title: oid.isFarewell ? 'おいどんとの感動のお別れ！' : 'おいどんの大盤振る舞い！',
          speaker: 'おいどん',
          quote: oid.text || 'おいどんが 大活躍したでごわす！',
          kind: 'good',
          focusNodeId: this.engine.getState().players[prevIdx] ? this.engine.getState().players[prevIdx].nodeId : null,
          autoAdvance: isCPU
        });
        if (token !== this._gameToken) return 'stop';
        if (oid.goalEvent && typeof Momo.UI.showGoal16Roulette === 'function' && Array.isArray(oid.goalEvent.roulette16) && oid.goalEvent.roulette16.length > 0) {
          this._broadcastState({ event: 'oidon_goal_warp' });
          var oidPlayer = this.engine.getState().players[prevIdx];
          if (oidPlayer && oidPlayer.nodeId) this._focusCameraSynced(oidPlayer.nodeId, 1.0);
          await this._runSyncedGoal16Roulette(token, oid.goalEvent, isCPU);
          if (token !== this._gameToken) return 'stop';
        }
        if (oid.heroEntranceEvent) {
          var ohe = oid.heroEntranceEvent;
          var oHeroVfx = { theme: 'gold', flash: 'gold', telop: (ohe.name || '歴史ヒーロー') + ' 仲間入り！！', sub: 'おいどんのお陰で独占達成！', speedlines: true, particles: 'confetti', topBanner: true, duration: 1700 };
          Momo.UI.triggerImpactFX(oHeroVfx);
          this._broadcastEvent({ type: 'VFX', opts: oHeroVfx });
          await this._showSyncedCharEntrance(token, {
            charId: ohe.charId || ('hero_' + ohe.stationId),
            targetIdx: prevIdx,
            badge: '歴史ヒーロー加入！',
            title: ohe.name || '歴史ヒーロー',
            quote: ohe.quote || ((ohe.name || '歴史ヒーロー') + ' が仲間になった！'),
            speaker: ohe.name || '歴史ヒーロー',
            focusNodeId: ohe.stationId,
            kind: 'good',
            autoAdvance: isCPU
          });
          if (token !== this._gameToken) return 'stop';
        }
      }
    } finally {
      this._inEndTurnPersonalPhase = false;
    }

    this._turnActorIdx = this.engine.getState().currentPlayerIdx;
    this._syncVisuals(false);
    if (hasPersonalEndTurn) {
      this._broadcastState({ event: 'end_turn_post' });
    }

    // Switch Monthly Events: Zekkocho, Year 8+ April Ginji Warning, Economy Shift, News Flash, Shocker O-no Race
    if (Array.isArray(endRes.events)) {
      for (var ei = 0; ei < endRes.events.length && token === this._gameToken; ei++) {
        var evObj = endRes.events[ei];
        if (!evObj) continue;
        if (evObj.type === 'zekkocho' || evObj.type === 'chou_zekkocho') {
          var isC = evObj.type === 'chou_zekkocho';
          var zv = { theme: isC ? 'rainbow' : 'gold', flash: 'gold', telop: isC ? '超・絶好調！！' : '絶好調！！', sub: evObj.text, speedlines: true, particles: 'confetti', shake: 'light', topBanner: true, duration: 1850 };
          Momo.UI.triggerImpactFX(zv);
          this._broadcastEvent({ type: 'VFX', opts: zv });
          await this._showSyncedCutin(token, { sceneType: isC ? 'chou_zekkocho_cutin' : 'zekkocho_cutin', charId: isC ? 'chou_zekkocho' : 'zekkocho', title: isC ? '超・絶好調突入！！' : '絶好調突入！！', text: evObj.text, autoCloseMs: 1450 });
        } else if (evObj.type === 'ginji_lucky_year') {
          var gv = { theme: 'crimson', flash: 'red', telop: 'スリの銀次 当たり年！！', sub: '物件駅でも出没警戒！！', speedlines: true, particles: 'fire', shake: 'light', topBanner: true, duration: 1900 };
          Momo.UI.triggerImpactFX(gv);
          this._broadcastEvent({ type: 'VFX', opts: gv });
          await this._showSyncedCutin(token, { sceneType: 'ginji_cutin', charId: 'ginji', title: evObj.title, text: evObj.text, autoCloseMs: 1700 });
        } else if (evObj.type === 'economy_shift') {
          var econDefE = (Momo.ContentData && Momo.ContentData.ECONOMY_STATES && Momo.ContentData.ECONOMY_STATES[evObj.economy]) || null;
          var econMultTxt = econDefE && typeof econDefE.mult === 'number' ? ('\n【影響】今年の決算で全物件の収益率 ×' + econDefE.mult + '倍') : '';
          var ecText = (evObj.desc || '') + econMultTxt;
          var ecVfx = { theme: (evObj.economy === 'boom' || evObj.economy === 'bubble') ? 'gold' : 'blue', flash: 'white', telop: '景気変動：' + evObj.name + '！', sub: ecText, speedlines: true, particles: 'sparkle', topBanner: true, duration: 1650 };
          Momo.UI.triggerImpactFX(ecVfx);
          this._broadcastEvent({ type: 'VFX', opts: ecVfx });
          await this._showSyncedCutin(token, { sceneType: 'economy_cutin', charId: 'momotaro', title: '今年の景気：「' + evObj.name + '」', text: ecText, autoCloseMs: 1500 });
        } else if (evObj.type === 'news_flash' && evObj.news) {
          var nwVfx = { theme: 'blue', flash: 'white', telop: '桃鉄ニュース速報！！', sub: evObj.news.title, speedlines: false, particles: 'sparkle', topBanner: true, duration: 1500 };
          Momo.UI.triggerImpactFX(nwVfx);
          this._broadcastEvent({ type: 'VFX', opts: nwVfx });
          var nwImpact = evObj.effectSummary
            ? ('\n' + evObj.effectSummary)
            : (evObj.affected && evObj.affected.length ? ('\n【影響】' + evObj.affected.join(' / ')) : '\n【影響】今回は全員の所持金に変化なし');
          await this._showSyncedCutin(token, { sceneType: 'news_cutin', charId: 'momotaro', badge: 'ニュース速報', title: evObj.news.title, text: evObj.news.desc + nwImpact, autoCloseMs: 1550 });
        } else if (evObj.type === 'shocker_race' && evObj.race) {
          var rv = { theme: 'gold', flash: 'white', telop: evObj.race.name, sub: '優勝：' + evObj.winnerName + '社長（+' + Momo.Util.formatMoney(evObj.prize) + '）', speedlines: true, particles: 'confetti', topBanner: true, duration: 1850 };
          Momo.UI.triggerImpactFX(rv);
          this._broadcastEvent({ type: 'VFX', opts: rv });
          var topStanding = evObj.standings && evObj.standings[0];
          var prizeCard = topStanding && topStanding.prizeCard;
          var prizeCardObj = topStanding && topStanding.prizeCardObj;
          var raceWinIdx = (typeof evObj.winnerIdx === 'number' && evObj.winnerIdx >= 0) ? evObj.winnerIdx : (topStanding ? topStanding.playerIdx : -1);
          var raceWinPlayer = (raceWinIdx >= 0 && this.engine.getState().players[raceWinIdx]) ? this.engine.getState().players[raceWinIdx] : null;
          var raceWinHuman = !!(raceWinPlayer && raceWinPlayer.isHuman && !raceWinPlayer.isCPU);
          var raceWaitClick = raceWinHuman || !this._isCpuAutoEnabled();
          await this._showSyncedCutin(token, {
            sceneType: 'race_cutin',
            charId: 'shocker_ono',
            badge: 'ショッカーO野 実況',
            title: evObj.race.name,
            text: '1着 ' + evObj.winnerName + '社長！賞金 ' + Momo.Util.formatMoney(evObj.prize) + ' 獲得！' + (prizeCard ? '\n副賞「' + prizeCard + '」' : ''),
            autoCloseMs: raceWaitClick ? 0 : 1700,
            waitForClick: raceWaitClick,
            isCPU: !raceWinHuman
          });
          if (prizeCardObj && prizeCardObj.overflow && raceWinPlayer && token === this._gameToken) {
            var raceWinIsRemote = !!(this._onlineMode && this._isOnlineHost && raceWinHuman && raceWinIdx !== this._localSlotIdx);
            var raceSpeaker = raceWinPlayer.name + '社長' + (!raceWinHuman ? ' (CPU)' : '');
            await this._resolveCardDrawOverflow(token, raceWinIdx, prizeCardObj.id, prizeCardObj.def, !raceWinHuman, raceWinIsRemote, raceSpeaker, !raceWinHuman);
          }
        }
      }
    }

    if (endRes.seasonalEvent && endRes.seasonalEvent.event) {
      var seasonal = endRes.seasonalEvent;
      var hasHumanInMatch = (this.engine.getState().players || []).some(function (pl) { return pl && pl.isHuman && !pl.isCPU; });
      var seasonalWaitClick = !!(seasonal.cardName && (hasHumanInMatch || !this._isCpuAutoEnabled()));
      await this._showSyncedCutin(token, {
        sceneType: 'season_news_cutin',
        badge: '季節ニュース',
        title: seasonal.event.name,
        text: seasonal.text,
        moneyDelta: seasonal.amount,
        autoCloseMs: seasonalWaitClick ? 0 : 2900,
        waitForClick: seasonalWaitClick,
        isCPU: !seasonalWaitClick
      });
      if (token !== this._gameToken) return 'stop';
    }

    if (endRes.aidEvent) {
      var ae = endRes.aidEvent;
      await this._showSyncedCutin(token, {
        sceneType: ae.sceneType || 'hero_cutin',
        charId: ae.charId || 'momotaro',
        badge: ae.badge || '臨時ニュース',
        title: ae.title || '援助金のお知らせ',
        text: ae.text || '',
        moneyDelta: ae.amount || 0,
        kind: 'good',
        autoCloseMs: 1300
      });
      if (token !== this._gameToken) return 'stop';
      this._syncVisuals(false);
      await this._showSyncedMessage(token, [
        { t: (ae.playerName || '') + '社長さんに 特別援助金 ' },
        { t: Momo.Util.formatMoney(ae.amount || 0), tone: 'plus' },
        { t: ' が贈られた！ 逆転を狙いましょう！' }
      ], { speaker: '桃鉄ニュース', sharedEvent: true, canAnyoneAdvance: true, autoAdvance: isCPU });
      if (token !== this._gameToken) return 'stop';
    }

    var curPlayer = this.engine.getState().players[prevIdx];
    var debtIsCpu = isCPU || !curPlayer || !curPlayer.isHuman || !!curPlayer.isCPU;
    if (curPlayer && curPlayer.money < 0 && curPlayer.properties && curPlayer.properties.length > 0) {
      if (debtIsCpu) {
        var sList = Momo.AI.decideDebtSales(this.engine, prevIdx, Math.abs(curPlayer.money));
        if (sList.length > 0) {
          await this._showCpuMirroredStep(token, prevIdx, {
            kind: 'debt_sell',
            cursorIdx: 0
          }, curPlayer.name + '社長は 借金返済のため 物件を売却した！');
          if (token !== this._gameToken) return 'stop';
          for (var si = 0; si < sList.length; si++) this.engine.sellProperty(prevIdx, sList[si]);
          this._syncVisuals(false);
          this._broadcastState({ event: 'prop_updated' });
        }
      } else if (this._onlineMode && this._isOnlineHost && prevIdx !== this._localSlotIdx) {
        try {
          this._inEndTurnPersonalPhase = true;
          this._turnActorIdx = prevIdx;
          this.engine.getState().phase = 'selling';
          this._broadcastState({ event: 'open_stop_modal', modal: 'selling', actorIdx: prevIdx });
          await this._waitRemoteStopModal(token, prevIdx, { modal: 'selling', actorIdx: prevIdx });
        } finally {
          this._inEndTurnPersonalPhase = false;
          this._turnActorIdx = this.engine.getState().currentPlayerIdx;
        }
      } else {
        await Momo.UI.openDebtSellModal(prevIdx, this.engine);
        if (token !== this._gameToken) return 'stop';
      }
    }

    if (endRes.needSettlement && endRes.settlementData) {
      var isFinal = this.engine.getState().currentYear >= this.engine.getState().totalYears;
      this._broadcastEvent({
        type: 'SETTLEMENT',
        settlementData: endRes.settlementData,
        isFinal: isFinal,
        autoCloseMs: cpuReadMs
      });
      await Momo.UI.showSettlementScreen(endRes.settlementData, isFinal, cpuReadMs);
      if (token !== this._gameToken) return 'stop';

      var comp = this.engine.completeSettlement();
      if (comp && comp.gameOver) {
        this._clearOnlineSession();
        if (Momo.Network && typeof Momo.Network.clearSavedRejoinInfo === 'function') {
          Momo.Network.clearSavedRejoinInfo();
        }
        var jAwards = this.engine.getJikenboAwards ? this.engine.getJikenboAwards() : [];
        this._broadcastState({ event: 'settlement_complete', comp: comp, rankings: comp.finalRankings, awards: jAwards });
        this._broadcastEvent({ type: 'GAME_OVER_JIKENBO', rankings: comp.finalRankings, awards: jAwards });
        await Momo.UI._switchShowGameOverScreen(comp.finalRankings, this.engine.getState(), jAwards);
        if (token === this._gameToken) this.showTitle();
        return 'stop';
      }
      this._broadcastState({ event: 'settlement_complete', comp: comp });
      Momo.UI.showHUD();
      this._syncVisuals(true);
      this._broadcastState({ event: 'new_fiscal_year' });
      if (this._onlineMode && this._isOnlineHost) {
        this._saveOnlineSession();
      } else if (!this._onlineMode) {
        this.engine.saveGame();
      }
      if (comp && Array.isArray(comp.events)) {
        for (var cei = 0; cei < comp.events.length && token === this._gameToken; cei++) {
          var cev = comp.events[cei];
          if (!cev) continue;
          if (cev.type === 'ginji_lucky_year') {
            var gv2 = { theme: 'crimson', flash: 'red', telop: 'スリの銀次 当たり年！！', sub: '物件駅でも出没警戒！！', speedlines: true, particles: 'fire', shake: 'light', topBanner: true, duration: 1900 };
            Momo.UI.triggerImpactFX(gv2);
            this._broadcastEvent({ type: 'VFX', opts: gv2 });
            await this._showSyncedCutin(token, { sceneType: 'ginji_cutin', charId: 'ginji', title: cev.title, text: cev.text, autoCloseMs: 1700 });
          } else if (cev.type === 'economy_shift') {
            var econDef2 = (Momo.ContentData && Momo.ContentData.ECONOMY_STATES && Momo.ContentData.ECONOMY_STATES[cev.economy]) || null;
            var econMultTxt2 = econDef2 && typeof econDef2.mult === 'number' ? ('\n【影響】今年の決算で全物件の収益率 ×' + econDef2.mult + '倍') : '';
            var ecText2 = (cev.desc || '') + econMultTxt2;
            var ecVfx2 = { theme: (cev.economy === 'boom' || cev.economy === 'bubble') ? 'gold' : 'blue', flash: 'white', telop: '景気変動：' + cev.name + '！', sub: ecText2, speedlines: true, particles: 'sparkle', topBanner: true, duration: 1650 };
            Momo.UI.triggerImpactFX(ecVfx2);
            this._broadcastEvent({ type: 'VFX', opts: ecVfx2 });
            await this._showSyncedCutin(token, { sceneType: 'economy_cutin', charId: 'momotaro', title: '今年の景気：「' + cev.name + '」', text: ecText2, autoCloseMs: 1500 });
          }
        }
        Momo.UI.updateHUD(this.engine.getState(), this.engine);
      }
    }

    if (endRes.monthAdvanced && !endRes.needSettlement) {
      if (!this._onlineMode) {
        this.engine.saveGame();
      } else if (this._isOnlineHost) {
        this._saveOnlineSession();
      }
      var curSt = this.engine.getState();
      await this._showSyncedMonthBanner(token, curSt.currentMonth, null, cpuReadMs);
      if (token !== this._gameToken) return 'stop';
    }

    return 'continue';
  };

  /* ---------------------------------------------------------
     Online Host Remote Turn & Guest Synchronization
     --------------------------------------------------------- */
  AppController.prototype._executeRemoteGuestTurn = async function (token, guestIdx) {
    var self = this;
    var st = this.engine.getState();
    var p = st.players[guestIdx];
    this._waitingRemoteSlot = guestIdx;
    try {
      Momo.UI.setTurnControlMode('busy', { statusText: '通信対戦: ' + p.name + '社長の操作を待っています…' });
      this._remoteCommandOpen = true;
      this._broadcastState({ event: 'remote_turn_ready', playerIdx: guestIdx });

      var done = false;
      while (!done && token === this._gameToken) {
        if (st.phase === 'moving' && st.pendingSteps > 0) {
          var remValid = this.engine.getStepNeighbors(guestIdx);
          if (!remValid || remValid.length === 0) {
            await this._handleStopResult(token, guestIdx, this.engine.resolveStopOnNode(p.nodeId), false);
            return;
          }
        }
        var evt = await this._waitNextNetAction(token);
        if (token !== this._gameToken || !evt) return;
        if (evt.fromSlotIdx !== guestIdx) continue;
        if (evt.disconnected) {
          if (evt.turnEpoch && evt.turnEpoch !== turnEpoch(st)) continue;
          p.isHuman = false;
          p.isCPU = true;
          if (!p.cpuType) p.cpuType = 'akaoni';
          this._remoteCommandOpen = false;
          this._waitingRemoteSlot = -1;
          this._activeRemoteModalMeta = null;
          this._broadcastEvent({ type: 'CMD_PEEK_HIDE', actorIdx: guestIdx });
          this._broadcastEvent({ type: 'MODAL_MIRROR_CLOSE', actorIdx: guestIdx });
          this._broadcastState({ event: 'cpu_takeover', playerIdx: guestIdx });
          await sleep(scaledSpeedMs(450, 120));
          if (token !== this._gameToken) return;
          if (st.phase === 'idle') {
            await this._executeCPUTurn(token, guestIdx);
          } else if (st.phase === 'moving') {
            var moveGuard = 0;
            while (token === this._gameToken && st.pendingSteps > 0 && moveGuard++ < 60) {
              var options = this.engine.getStepNeighbors(guestIdx);
              var choices = this.engine.getStepChoices(guestIdx);
              var filteredOpts = options.filter(function (id) { return id !== choices.backtrackNodeId; });
              if (!filteredOpts.length) break;
              var next = Momo.AI.chooseNextStep(this.engine, guestIdx, filteredOpts);
              if (!next || !await this._performSingleStep(guestIdx, next)) break;
            }
            if (token === this._gameToken) await this._handleStopResult(token, guestIdx, this.engine.resolveStopOnNode(p.nodeId), true);
          } else {
            st.phase = 'idle';
            this._syncVisuals(true);
          }
          return;
        }

        var act = evt.action || {};
        if (act.turnEpoch && (act.turnEpoch !== turnEpoch(st) || act.actionSeq <= (this._lastActionBySlot[guestIdx] || 0))) {
          this._broadcastState({ event:'action_rejected', rejectedSeq:act.actionSeq, rejectedSlot:guestIdx });
          continue;
        }
        var wantsCommand = act.type === 'roll' || act.type === 'use_card';
        var wantsMove = act.type === 'step' || act.type === 'move_path' || act.type === 'undo';
        if ((wantsCommand && (!this._remoteCommandOpen || st.phase !== 'idle')) ||
            (wantsMove && (st.phase !== 'moving' || st.pendingSteps <= 0))) {
          this._broadcastState({ event:'action_rejected', rejectedSeq:act.actionSeq, rejectedSlot:guestIdx });
          continue;
        }
        if (act.actionSeq) this._lastActionBySlot[guestIdx] = act.actionSeq;
        if (wantsCommand) this._remoteCommandOpen = false;
        if (act.type === 'roll') {
          if (st.currentPlayerIdx !== guestIdx || this.engine.getState().phase !== 'idle') continue;
          this._broadcastEvent({ type: 'CMD_PEEK_HIDE', actorIdx: guestIdx });
          var rRes = this.engine.rollDiceForCurrentPlayer(null);
          if (rRes && rRes.ok) {
            if (rRes.skipped || rRes.totalSteps <= 0) {
              this._waitingRemoteSlot = -1;
              this._broadcastState({ event: 'roll_skipped', playerIdx: guestIdx });
              await this._showSyncedMessage(token, (p.name + '社長は ') + (rRes.reason || 'このターンは動けません！'), {
                speaker: p.name + '社長',
                actorIdx: guestIdx,
                canAnyoneAdvance: false
              });
              done = true;
              continue;
            }
            Momo.UI.setTurnControlMode('rolling');
            this._broadcastDiceRoll(guestIdx, p.nodeId, rRes, '');
            this._broadcastState({ event: 'moving', playerIdx: guestIdx });
            if (this.renderer) {
              this.renderer.setCameraFocus(p.nodeId, 1.0);
              await this.renderer.animateRollDice(rRes.diceValues);
            }
            if (token !== this._gameToken) return;
            this._revealDiceRollBanner(guestIdx, rRes, '');
            this._syncVisuals(true);
            Momo.UI.setTurnControlMode('busy', {
              remainingSteps: this.engine.getState().pendingSteps,
              actorName: p.name,
              statusText: p.name + '社長 移動中…'
            });
          } else {
            this._remoteCommandOpen = true;
            this._broadcastState({ event: 'remote_turn_ready', playerIdx: guestIdx });
          }
        } else if (act.type === 'use_card') {
          if (this.engine.getState().phase !== 'idle') continue;
          var cardDefR = null;
          if (p && Array.isArray(p.cards) && Momo.ContentData && Momo.ContentData.CARDS_BY_ID) {
            for (var gci = 0; gci < p.cards.length; gci++) {
              if (p.cards[gci] && p.cards[gci].uid === act.cardUid) {
                cardDefR = Momo.ContentData.CARDS_BY_ID[p.cards[gci].id] || null;
                break;
              }
            }
          }
          var uRes = this.engine.useCard(guestIdx, act.cardUid, act.targetPayload || {});
          if (uRes && uRes.ok) {
            var isCardBankOpen = !!(uRes.openCardBank || uRes.action === 'open_card_bank');
            var isNonTurnCard = !!(uRes.isChouZekkocho || uRes.isZekkocho || isCardBankOpen);
            if (!isNonTurnCard && uRes.effectType !== 'roll') {
              this._waitingRemoteSlot = -1;
            }
            this._broadcastEvent({ type: 'CMD_PEEK_HIDE', actorIdx: guestIdx });
            if (uRes.effectType !== 'roll') {
              this._broadcastState({ event: 'card_used', message: uRes.message || uRes.cardName, nonTurnEnding: isNonTurnCard });
            } else {
              this._broadcastState({ event: 'card_roll_announce', playerIdx: guestIdx, cardName: uRes.cardName || '' });
            }
            if (uRes.effectType === 'roll') {
              await this._announceCardUsed(token, guestIdx, uRes.cardName, cardDefR, false, uRes.message);
              if (token !== this._gameToken) return;
              Momo.UI.setTurnControlMode('rolling');
              this._broadcastDiceRoll(guestIdx, p.nodeId, uRes.rollResult, uRes.cardName || '');
              this._broadcastState({ event: 'moving', playerIdx: guestIdx });
              if (this.renderer) {
                this._focusCameraSynced(p.nodeId, 1.0);
                await this.renderer.animateRollDice(uRes.rollResult.diceValues);
              }
              if (token !== this._gameToken) return;
              this._revealDiceRollBanner(guestIdx, uRes.rollResult, uRes.cardName || '');
              this._syncVisuals(true);
              Momo.UI.setTurnControlMode('busy', {
                remainingSteps: this.engine.getState().pendingSteps,
                actorName: p.name,
                statusText: p.name + '社長 移動中…'
              });
            } else if (isCardBankOpen) {
              this.engine.getState().phase = 'station_modal';
              this._syncVisuals(true);
              this._broadcastState({ event: 'open_stop_modal', modal: 'card_bank', prompt: { kind: 'card_bank' } });
              await this._waitRemoteStopModal(token, guestIdx, { modal: 'card_bank', prompt: { kind: 'card_bank' } });
              if (token !== this._gameToken) return;
              this.engine.getState().phase = 'idle';
              this._syncVisuals(true);
              this._remoteCommandOpen = true;
              this._broadcastState({ event: 'remote_turn_ready', playerIdx: guestIdx });
            } else if (uRes.effectType === 'ashibumi') {
              await this._showSyncedMessage(token, p.name + '社長は 「' + uRes.cardName + '」を 使って その場に 止まった！', {
                speaker: p.name + '社長',
                actorIdx: guestIdx,
                canAnyoneAdvance: false
              });
              if (token !== this._gameToken) return;
              await this._handleStopResult(token, guestIdx, uRes.stopResult, false);
              done = true;
            } else if (uRes.isGalaxyWarp) {
              if (this.renderer && this.renderer.flyHelicopterTo) await this.renderer.flyHelicopterTo('galaxy_1', 800);
              this._syncVisuals(true);
              var gGxVfx = { theme: 'purple', flash: 'white', telop: '銀河鉄道 出発！！', sub: '青マス5倍＆終点で目的地直行！', speedlines: true, particles: 'sparkle', topBanner: true, duration: 1800 };
              Momo.UI.triggerImpactFX(gGxVfx);
              this._broadcastEvent({ type: 'VFX', opts: gGxVfx });
              await this._showSyncedCutin(token, { sceneType: 'galaxy_cutin', charId: p.charId || 'momotaro', badge: '銀河鉄道カード', title: '宇宙路線「銀河鉄道」へ出発！', text: '全21マスの星屑レール！太陽駅ゴールで目的地直行！', kind: 'good', autoCloseMs: 1300 });
              done = true;
            } else if (isNonTurnCard) {
              var isChouG = !!uRes.isChouZekkocho;
              var gZVfx = { theme: isChouG ? 'rainbow' : 'gold', flash: 'gold', telop: isChouG ? '超・絶好調！！' : '絶好調！！', sub: p.name + '社長がパワー全開！', speedlines: true, particles: isChouG ? 'confetti' : 'sparkle', shake: 'light', topBanner: true, duration: 1700 };
              Momo.UI.triggerImpactFX(gZVfx);
              this._broadcastEvent({ type: 'VFX', opts: gZVfx });
              await this._showSyncedCutin(token, { sceneType: isChouG ? 'chou_zekkocho_cutin' : 'zekkocho_cutin', charId: isChouG ? 'chou_zekkocho' : 'zekkocho', badge: isChouG ? '虹オーラ' : '好調オーラ', title: p.name + '社長 ' + (isChouG ? '超・絶好調！！' : '絶好調！！'), text: gZVfx.sub, kind: 'good', autoCloseMs: 1200 });
              this._syncVisuals(true);
              this._remoteCommandOpen = true;
              this._broadcastState({ event: 'remote_turn_ready', playerIdx: guestIdx });
            } else if (uRes.isHelicopterFlight && (uRes.destNodeId || uRes.movedTo)) {
              var gHeliTarget = uRes.destNodeId || uRes.movedTo;
              if (this.renderer && this.renderer.flyHelicopterTo) await this.renderer.flyHelicopterTo(gHeliTarget, 950);
              this._syncVisuals(true);
              if (uRes.bombyTransfer) this._announceBombyTransfer(uRes.bombyTransfer);
              var gHoleMsg = uRes.holeInOne ? ('【ホールインワン！！】+' + Momo.Util.formatMoney(uRes.holeInOneBonus || 5000)) : ('目的地まであと ' + (typeof uRes.distToGoal === 'number' ? uRes.distToGoal : '?') + 'マス');
              await this._showSyncedCutin(token, { sceneType: 'helicopter_cutin', charId: p.charId || 'momotaro', badge: 'ヘリ空輸', title: (uRes.destName || gHeliTarget) + ' に空輸完了！', text: gHoleMsg, kind: 'good', autoCloseMs: 1200 });
              if (token !== this._gameToken) return;
              var gHeliStop = uRes.needsStopResolve ? this.engine.resolveStopOnNode(gHeliTarget) : uRes.stopResult;
              if (gHeliStop) await this._handleStopResult(token, guestIdx, gHeliStop, false);
              done = true;
            } else if (uRes.effectType === 'warp') {
              this._syncVisuals(true);
              if (uRes.bombyTransfer) this._announceBombyTransfer(uRes.bombyTransfer);
              await this._showSyncedCutin(token, {
                sceneType: 'card_cutin',
                charId: p.charId || 'momotaro',
                badge: 'ワープカード！',
                title: uRes.cardName,
                text: uRes.message,
                kind: 'good',
                autoCloseMs: 1100
              });
              if (token !== this._gameToken) return;
              await this._handleStopResult(token, guestIdx, uRes.stopResult, false);
              done = true;
            } else if (uRes.effectType === 'open_card_bank') {
              this.engine.getState().phase = 'card_shop';
              this._syncVisuals(true);
              this._broadcastState({ event: 'open_stop_modal', modal: 'card_shop', shopCards: uRes.shopCards || [] });
              await this._waitRemoteStopModal(token, guestIdx, { modal: 'card_shop', shopCards: uRes.shopCards || [] });
              done = true;
            } else {
              this._syncVisuals(true);
              await this._showSyncedCutin(token, {
                sceneType: 'card_cutin',
                charId: p.charId || 'momotaro',
                badge: 'カード発動！',
                title: uRes.cardName,
                text: uRes.message || (uRes.cardName + ' を使った！'),
                moneyDelta: typeof uRes.amount === 'number' ? uRes.amount : 0,
                kind: (uRes.effectType === 'blocked') ? 'bad' : 'good',
                autoCloseMs: 1100
              });
              if (token !== this._gameToken) return;
              await this._showSyncedMessage(token, uRes.message || (p.name + '社長は 「' + uRes.cardName + '」を 使った！'), {
                speaker: p.name + '社長',
                actorIdx: guestIdx,
                canAnyoneAdvance: false
              });
              done = true;
            }
          } else {
            this._remoteCommandOpen = true;
            this._broadcastState({ event: 'remote_turn_ready', playerIdx: guestIdx, message: uRes && (uRes.reason || uRes.error) });
          }
        } else if (act.type === 'step' || act.type === 'move_path') {
          var path = act.type === 'step' ? [act.neighborId] : act.path;
          if (!Array.isArray(path) || !path.length || path.length > st.pendingSteps) {
            this._broadcastState({ event:'action_rejected' });
            continue;
          }
          try {
            this._remotePathBusy = path.length > 1;
            var hasQueuedNextStep = !!(this._pendingNetActionQueue && this._pendingNetActionQueue.some(function (q) {
              return q && q.fromSlotIdx === guestIdx && q.action && (q.action.type === 'step' || q.action.type === 'move_path');
            }));
            var remoteStepOpts = { speedScale: (path.length > 1 || hasQueuedNextStep) ? 0.30 : 0.45 };
            for (var i = 0; i < path.length && token === this._gameToken && st.pendingSteps > 0; i++) {
              this._remotePathBusy = i + 1 < path.length;
              var step = await this._performSingleStep(guestIdx, path[i], remoteStepOpts);
              if (!step) { this._remotePathBusy = false; this._broadcastState({event:'action_rejected'}); break; }
            }
          } finally { this._remotePathBusy = false; }
          if (token === this._gameToken && st.pendingSteps <= 0) {
            this._waitingRemoteSlot = -1;
            await this._handleStopResult(token, guestIdx, this.engine.resolveStopOnNode(st.players[guestIdx].nodeId), false);
            done = true;
          }
        } else if (act.type === 'undo') {
          var und = this.engine.undoStep();
          if (und && und.ok) {
            this._broadcastEvent({
              type: 'TRAIN_STEP',
              playerIdx: guestIdx,
              fromNodeId: und.fromNodeId,
              prevNodeId: und.prevNodeId !== undefined ? und.prevNodeId : null,
              toNodeId: und.toNodeId,
              remainingSteps: und.remainingSteps,
              undone: true
            });
            if (this.renderer) {
              await this.renderer.animateTrainStep(guestIdx, und.fromNodeId, und.toNodeId, true);
            }
            Momo.UI.setTurnControlMode('busy', {
              remainingSteps: und.remainingSteps,
              actorName: p.name,
              statusText: p.name + '社長 移動中…'
            });
          }
          this._syncVisuals(true);
          if (und && (und.bombyReverted || und.bombyTransferred)) {
            this._broadcastState({ event: 'undo', step: und });
          }
        }
      }
    } finally {
      if (this._waitingRemoteSlot === guestIdx) {
        this._waitingRemoteSlot = -1;
      }
      this._remoteCommandOpen = false;
    }
  };

  AppController.prototype._enqueueGuestGameEvent = function (payload) {
    if (!payload) return;
    if (payload.type === 'STATE_SYNC' && payload.meta &&
        Number.isInteger(payload.meta.recipientSlot) && payload.meta.recipientSlot !== this._localSlotIdx) return;
    if (payload.eventId) {
      if (this._seenEventSet[payload.eventId]) return;
      this._recordSeenEventId(payload.eventId);
    }
    var self = this;

    // Saving must not wait for a spectator's presentation queue.
    if (payload.type === 'ONLINE_AUTOSAVE') {
      this._storeGuestOnlineSave(payload.save);
      return;
    }

    // Immediate non-blocking control signals so queued SHOW_MESSAGE / ROULETTE_START never deadlock
    if (payload.type === 'CHAT_MSG') {
      if (typeof Momo.UI.appendChatMessage === 'function') {
        Momo.UI.appendChatMessage(payload);
      }
      this._showChatBubble(typeof payload.senderSlotIdx === 'number' ? payload.senderSlotIdx : 0, payload.text);
      return;
    }
    if (payload.type === 'SKIP_STATE') {
      this._activeSkipContext = {
        skipId: payload.skipId || '',
        votes: payload.votes || {},
        onAllSkipped: null
      };
      if (this.engine && typeof Momo.UI.renderSkipVoteHud === 'function') {
        Momo.UI.renderSkipVoteHud(this.engine.getState().players || [], payload.votes || {});
      }
      return;
    }
    if (payload.type === 'SKIP_END') {
      this._activeSkipContext = null;
      if (typeof Momo.UI.hideSkipVoteHud === 'function') {
        Momo.UI.hideSkipVoteHud();
      }
      return;
    }
    if (payload.type === 'VIEW_SYNC') {
      this._applySpectatorMirrorEvent('VIEW_SYNC', payload);
      return;
    }
    if (payload.type === 'DISMISS_PROMPT') {
      if (payload.promptId) {
        this._dismissedPrompts[payload.promptId] = true;
      }
      if (typeof Momo.UI.isMessageOpen === 'function' && Momo.UI.isMessageOpen()) {
        if (!payload.promptId || Momo.UI.getMessagePromptId() === payload.promptId) {
          Momo.UI.hideMessage();
        }
      }
      this._flushPendingGuestTurnUI();
      return;
    }
    if (payload.type === 'DISMISS_CUTIN') {
      if (payload.cutinId) {
        this._dismissedCutins[payload.cutinId] = true;
      }
      if (Momo.UI.isCutinOpen && Momo.UI.isCutinOpen()) {
        if (!payload.cutinId || !Momo.UI.getCutinId || Momo.UI.getCutinId() === payload.cutinId) {
          Momo.UI.dismissCutin();
        }
      }
      this._flushPendingGuestTurnUI();
      return;
    }
    if (payload.type === 'DISMISS_GOAL16') {
      if (payload.goal16Id) {
        this._dismissedGoal16s[payload.goal16Id] = true;
      }
      if (typeof Momo.UI.dismissGoalNewsRoulette === 'function') {
        Momo.UI.dismissGoalNewsRoulette();
      }
      if (typeof Momo.UI.dismissGoal16Roulette === 'function') {
        Momo.UI.dismissGoal16Roulette();
      }
      this._flushPendingGuestTurnUI();
      return;
    }
    if (payload.type === 'MOVE_SPEED' && payload.moveSpeed) {
      this._applySyncedMoveSpeed(payload.moveSpeed);
      if (this.engine && typeof this.engine.setMoveSpeed === 'function') {
        this.engine.setMoveSpeed(payload.moveSpeed);
      } else if (this.engine && this.engine.getState()) {
        this.engine.getState().moveSpeed = payload.moveSpeed;
      }
      return;
    }
    if (payload.type === 'ROULETTE_STOP') {
      var stopIdx = (typeof payload.landedIndex === 'number' && isFinite(payload.landedIndex))
        ? Math.floor(payload.landedIndex)
        : payload.winnerIndex;
      if (payload.rouletteId && (!Momo.UI.isRouletteOpen || !Momo.UI.isRouletteOpen() || this._currentGuestRouletteId !== payload.rouletteId)) {
        this._stoppedRoulettes[payload.rouletteId] = { landedIndex: stopIdx, winnerIndex: stopIdx };
      }
      if (typeof Momo.UI.stopRoulette === 'function' && Momo.UI.isRouletteOpen && Momo.UI.isRouletteOpen()) {
        if (!payload.rouletteId || !this._currentGuestRouletteId || this._currentGuestRouletteId === payload.rouletteId) {
          Momo.UI.stopRoulette(stopIdx);
        }
      }
      this._flushPendingGuestTurnUI();
      return;
    }
    if (payload.type === 'MODAL_CURSOR' || payload.type === 'CMD_CURSOR' || payload.type === 'CMD_PEEK_HIDE' || payload.type === 'REACHABLE_CURSOR') {
      this._applySpectatorMirrorEvent(payload.type, payload);
      return;
    }

    // A recovery reply can release an obsolete prompt that is blocking this guest's queue.
    // Keep queued movement, live prompts and every other client's presentation intact.
    var meta = payload.type === 'STATE_SYNC' && payload.meta;
    var replayPrompt = null;
    if (meta && meta.recovery && meta.syncSeq > this._lastGuestSyncSeq) {
      if (Momo.UI.isMessageOpen() && Momo.UI.getMessagePromptId() !== meta.promptId) Momo.UI.hideMessage();
      if (Momo.UI.isCutinOpen() && Momo.UI.getCutinId() !== meta.cutinId && !meta.cutinId) Momo.UI.dismissCutin();
      if (meta.commandOpen && !meta.goal16Id && Momo.UI.isGoalNewsOpen()) Momo.UI.dismissGoalNewsRoulette();
      if (this._currentGuestRouletteId && this._currentGuestRouletteId !== meta.rouletteId &&
          Momo.UI.isRouletteOpen()) Momo.UI.hideRoulette();
      if (meta.prompt && (!Momo.UI.isMessageOpen() || Momo.UI.getMessagePromptId() !== meta.promptId)) {
        replayPrompt = meta.prompt;
      }
    }

    var token = this._gameToken;
    var queue = this._queuedGuestEvents;
    if (!queue || queue.token !== token) {
      queue = this._queuedGuestEvents = { token: token, steps: new Map(), prompts: new Set() };
    }
    var promptId = payload.type === 'SHOW_MESSAGE' && payload.promptId;
    if (promptId) {
      if (queue.prompts.has(promptId)) return;
      queue.prompts.add(promptId);
    }
    if (payload.type === 'TRAIN_STEP') {
      queue.steps.set(payload.playerIdx, (queue.steps.get(payload.playerIdx) || 0) + 1);
    }
    this._guestEventQueue = this._guestEventQueue.then(function () {
      if (token !== self._gameToken) return;
      var stepsAhead = 0;
      if (payload.type === 'TRAIN_STEP') {
        stepsAhead = queue.steps.get(payload.playerIdx) - 1;
        queue.steps.set(payload.playerIdx, stepsAhead);
      }
      return self._handleGuestGameEvent(payload, stepsAhead, token);
    }).catch(function (err) {
      console.warn('[Momo] Guest event failed:', payload.type, err);
    }).finally(function () {
      if (promptId) queue.prompts.delete(promptId);
    });
    if (replayPrompt && !queue.prompts.has(meta.promptId)) {
      delete this._dismissedPrompts[meta.promptId];
      this._enqueueGuestGameEvent(replayPrompt);
    }
  };

  // Remote paths are already paced by the host. Match its duration rather
  // than replaying short steps at walking speed and queuing station events.
  function playbackScale(payload, stepsAhead) {
    var scale = Number.isFinite(payload.speedScale) ? Math.max(.15, Math.min(1, payload.speedScale)) : 1;
    return scale * (stepsAhead >= 3 ? .35 : stepsAhead > 0 ? .55 : 1);
  }

  AppController.prototype._handleGuestGameEvent = async function (payload, stepsAhead, token) {
    if (!payload || !this.engine) return;
    var self = this;

    if (payload.type === 'STATE_SYNC') {
      if (payload.state) {
        this._onGuestStateSync({ state: payload.state, meta: payload.meta, fromGameEvent: true });
      }
      return;
    }

    if (payload.type === 'DICE_ROLL') {
      var stDice = this.engine.getState();
      var dp = stDice && stDice.players ? stDice.players[payload.playerIdx] : null;
      var diceVals = payload.diceValues || [1];
      var diceTotal = typeof payload.totalSteps === 'number'
        ? payload.totalSteps
        : diceVals.reduce(function (a, b) { return a + (Number(b) || 0); }, 0);
      var actorLabel = payload.playerName || (dp ? dp.name : '');
      if (typeof Momo.UI.showDiceRollBanner === 'function') {
        Momo.UI.showDiceRollBanner({
          playerIdx: payload.playerIdx,
          playerName: actorLabel,
          diceValues: diceVals,
          totalSteps: diceTotal,
          cardName: payload.cardName || '',
          reveal: false
        });
      }
      Momo.UI.setTurnControlMode('rolling');
      this._guestAnimActive = true;
      try {
        if (this.renderer) {
          if (payload.nodeId) this.renderer.setCameraFocus(payload.nodeId, 1.0);
          await this.renderer.animateRollDice(diceVals);
        }
      } finally {
        this._guestAnimActive = false;
      }
      if (typeof Momo.UI.showDiceRollBanner === 'function') {
        Momo.UI.showDiceRollBanner({
          playerIdx: payload.playerIdx,
          playerName: actorLabel,
          diceValues: diceVals,
          totalSteps: diceTotal,
          cardName: payload.cardName || '',
          reveal: true
        });
      }
      if (diceTotal > 0) {
        if (stDice) {
          stDice.phase = 'moving';
          stDice.pendingSteps = diceTotal;
          stDice.lastDiceValues = diceVals.slice();
          stDice.currentPlayerIdx = payload.playerIdx;
        }
        if (payload.playerIdx === this._localSlotIdx && dp && !dp.isCPU) {
          this._guestActionLock = false;
          this._awaitingActionSeq = 0;
          clearTimeout(this._actionWatchdog);
          this._refreshGuestTurnUI({ event: 'moving', forceArrows: true });
        } else {
          Momo.UI.setTurnControlMode('busy', {
            remainingSteps: diceTotal,
            actorName: actorLabel,
            statusText: actorLabel + '社長 移動中…'
          });
        }
      }
      this._flushPendingGuestTurnUI();
      return;
    }

    if (payload.type === 'TRAIN_STEP') {
      if (Momo.UI.isCutinOpen()) Momo.UI.dismissCutin();
      var stStep = this.engine ? this.engine.getState() : null;
      var spPre = stStep && stStep.players ? stStep.players[payload.playerIdx] : null;
      if (payload.playerIdx === this._localSlotIdx && this._guestOptimisticQueue && this._guestOptimisticQueue.length > 0) {
        var headOpt = this._guestOptimisticQueue[0];
        if (headOpt && headOpt.toNodeId === payload.toNodeId && headOpt.fromNodeId === payload.fromNodeId && !!headOpt.undone === !!payload.undone) {
          this._guestOptimisticQueue.shift();
          if (stStep && payload.remainingSteps > 0 && stStep.phase === 'moving' && this._guestOptimisticQueue.length === 0 && !this._guestAnimActive) {
            var hasArrowsNow = !!(this.renderer && Array.isArray(this.renderer._arrowItems) && this.renderer._arrowItems.length > 0);
            if (!hasArrowsNow) {
              this._refreshGuestTurnUI({ event: 'moving', forceArrows: true });
            }
          }
          return;
        }
        this._guestOptimisticQueue = [];
      }
      var trainObj = this.renderer && this.renderer._trains ? this.renderer._trains[payload.playerIdx] : null;
      var toNodeObj = this.renderer && this.renderer.byId ? this.renderer.byId[payload.toNodeId] : null;
      var alreadyAtDest = !!(
        spPre && spPre.nodeId === payload.toNodeId &&
        trainObj && trainObj.group && toNodeObj &&
        Math.hypot((trainObj.group.position.x || 0) - toNodeObj.x, (trainObj.group.position.z || 0) - toNodeObj.z) < 0.25
      );
      if (Momo.UI._spectatorReachableOpen) this._clearSpectatorViewSync();
      this._applyGuestTrainStepToState(stStep, payload);
      var sp = stStep && stStep.players ? stStep.players[payload.playerIdx] : null;
      if (this.renderer && !alreadyAtDest) {
        this._guestAnimActive = true;
        try {
          var guestStepOpts = { speedScale: playbackScale(payload, stepsAhead) };
          await this.renderer.animateTrainStep(payload.playerIdx, payload.fromNodeId, payload.toNodeId, payload.undone, guestStepOpts);
        } finally {
          if (token === undefined || token === this._gameToken) this._guestAnimActive = false;
        }
      }
      if (token !== undefined && token !== this._gameToken) return;
      if (stStep && this.renderer) {
        if (!this._magnifierActive && !this._overviewActive && payload.toNodeId) {
          this.renderer.setCameraFocus(payload.toNodeId, 1.0);
        }
        Momo.UI.updateHUD(stStep, this.engine);
      }
      if (typeof payload.remainingSteps === 'number') {
        if (payload.remainingSteps > 0) {
          if (payload.playerIdx === this._localSlotIdx) {
            Momo.UI.setTurnControlMode('moving', { remainingSteps: payload.remainingSteps });
          } else {
            Momo.UI.setTurnControlMode('busy', {
              remainingSteps: payload.remainingSteps,
              actorName: sp ? sp.name : '',
              statusText: (sp ? sp.name : '') + '社長 移動中…'
            });
          }
        } else {
          Momo.UI.setTurnControlMode('busy', {
            remainingSteps: 0,
            statusText: '駅に到着…'
          });
        }
      }
      if (payload.pathBusy || stepsAhead > 0 || (payload.playerIdx === this._localSlotIdx && this._guestActionLock)) return;
      if (payload.playerIdx === this._localSlotIdx && payload.remainingSteps > 0 && stStep && stStep.phase === 'moving') {
        this._refreshGuestTurnUI({ event: 'moving', forceArrows: true });
      } else {
        this._flushPendingGuestTurnUI();
      }
      return;
    }

    if (payload.type === 'VFX' && payload.opts && typeof Momo.UI.triggerImpactFX === 'function') {
      Momo.UI.triggerImpactFX(payload.opts);
      this._flushPendingGuestTurnUI();
      return;
    }

    if (payload.type === 'GINJI_2STAGE' && payload.ginjiEvent && typeof Momo.UI.showGinjiTwoStageFX === 'function') {
      await Momo.UI.showGinjiTwoStageFX(payload.ginjiEvent, this.renderer, payload.autoCloseMs || 1500);
      this._flushPendingGuestTurnUI();
      return;
    }

    if (payload.type === 'BOMBY_TRANSFORM_FEINT' && payload.entranceEvent && typeof Momo.UI.showBombyTransformFX === 'function') {
      await Momo.UI.showBombyTransformFX(payload.entranceEvent);
      this._flushPendingGuestTurnUI();
      return;
    }

    if (payload.type === 'CAMERA_FOCUS') {
      if (this.renderer && payload.nodeId && !this._magnifierActive && !this._overviewActive) {
        if (!Number.isInteger(payload.actorIdx) || payload.actorIdx === this._turnActorIdx) this._focusCameraSynced(payload.nodeId, payload.zoom);
      }
      return;
    }

    if (payload.type === 'GOAL_16_ROULETTE' && payload.goalEvent && (typeof Momo.UI.showGoalNewsRoulette === 'function' || typeof Momo.UI.showGoal16Roulette === 'function')) {
      if (payload.goal16Id && this._dismissedGoal16s[payload.goal16Id]) {
        delete this._dismissedGoal16s[payload.goal16Id];
        this._flushPendingGuestTurnUI();
        return;
      }
      var auto16 = typeof payload.autoCloseMs === 'number' ? payload.autoCloseMs : 1500;
      var geIn = payload.goalEvent;
      var onGoalConfirm = function () {
        if (payload.goal16Id && self.netAdapter) {
          self.netAdapter.sendAction({ type: 'ADVANCE_GOAL16', goal16Id: payload.goal16Id });
        } else {
          if (typeof Momo.UI.dismissGoalNewsRoulette === 'function') Momo.UI.dismissGoalNewsRoulette();
          if (typeof Momo.UI.dismissGoal16Roulette === 'function') Momo.UI.dismissGoal16Roulette();
        }
      };
      if (typeof Momo.UI.showGoalNewsRoulette === 'function') {
        await Momo.UI.showGoalNewsRoulette({
          candidates: geIn.candidates || geIn.roulette16 || [],
          winnerId: geIn.newGoalNodeId || geIn.winnerId,
          winnerName: geIn.newGoalName || geIn.winnerName,
          bonus: typeof geIn.newGoalBonus === 'number' ? geIn.newGoalBonus : geIn.bonus,
          autoCloseMs: auto16,
          onSkipVote: function () {
            self._castSkipVote(self._localSlotIdx);
          },
          onConfirm: onGoalConfirm
        });
      } else {
        await Momo.UI.showGoal16Roulette(geIn, auto16, { onConfirm: onGoalConfirm });
      }
      this._flushPendingGuestTurnUI();
      return;
    }

    if (payload.type === 'GAME_OVER_JIKENBO' && payload.rankings && typeof Momo.UI._switchShowGameOverScreen === 'function') {
      if (Momo.Network && typeof Momo.Network.clearSavedRejoinInfo === 'function') {
        Momo.Network.clearSavedRejoinInfo();
      }
      if (Momo.UI.activeScreen === 'gameover') return;
      var gt = this._gameToken;
      await Momo.UI._switchShowGameOverScreen(payload.rankings, this.engine.getState(), payload.awards || []);
      if (gt === this._gameToken) this.showTitle();
      return;
    }

    if (payload.type === 'CUTIN' && payload.cutinData) {
      var cd = Object.assign({}, payload.cutinData);
      if (cd.cutinId && this._dismissedCutins[cd.cutinId]) {
        delete this._dismissedCutins[cd.cutinId];
        this._flushPendingGuestTurnUI();
        return;
      }
      if (cd.autoCloseMs === undefined) cd.autoCloseMs = 1400;
      if (cd.autoCloseMs === 0 && cd.cutinId) {
        cd.onAdvance = function () {
          if (self.netAdapter) {
            self.netAdapter.sendAction({ type: 'ADVANCE_CUTIN', cutinId: cd.cutinId });
          }
        };
      }
      await Momo.UI.showCutin(cd);
      this._flushPendingGuestTurnUI();
      return;
    }

    if (payload.type === 'ROULETTE_START' && typeof Momo.UI.startRoulette === 'function') {
      if (Momo.UI.isCutinOpen()) Momo.UI.dismissCutin();
      if (payload.rouletteId && this._stoppedRoulettes[payload.rouletteId]) {
        delete this._stoppedRoulettes[payload.rouletteId];
        this._flushPendingGuestTurnUI();
        return;
      }
      this._currentGuestRouletteId = payload.rouletteId || null;
      var canStop = !!payload.canAnyoneStop || payload.actorIdx === this._localSlotIdx;
      var sentStop = false;
      this._guestAnimActive = true;
      try {
        var ctrl = Momo.UI.startRoulette({
          kind: payload.kind,
          items: payload.items || [],
          actorName: payload.actorName || '',
          canStop: canStop,
          resultHoldMs: scaledSpeedMs(420, 120),
          onStopRequest: function () {
            if (canStop && !sentStop && self.netAdapter) {
              sentStop = true;
              var localLanded = (typeof Momo.UI.stopRoulette === 'function') ? Momo.UI.stopRoulette() : undefined;
              var normLanded = (typeof localLanded === 'number' && isFinite(localLanded)) ? Math.floor(localLanded) : undefined;
              self.netAdapter.sendAction({
                type: 'ROULETTE_STOP_REQ',
                rouletteId: payload.rouletteId || '',
                landedIndex: normLanded,
                landedIdx: normLanded
              });
            }
          }
        });
        await ctrl.done;
      } finally {
        this._guestAnimActive = false;
        this._currentGuestRouletteId = null;
      }
      this._flushPendingGuestTurnUI();
      return;
    }

    if (payload.type === 'SHOW_MESSAGE' && typeof Momo.UI.showMessage === 'function') {
      if (Momo.UI.isCutinOpen()) Momo.UI.dismissCutin();
      if (payload.promptId && this._dismissedPrompts[payload.promptId]) {
        delete this._dismissedPrompts[payload.promptId];
        this._flushPendingGuestTurnUI();
        return;
      }
      this._guestSentPromptId = null;
      this._guestSentPromptAt = 0;
      var canAdvance = !!payload.canAnyoneAdvance || payload.actorIdx === this._localSlotIdx;
      await Momo.UI.showMessage(payload.textOrParts, {
        speaker: payload.speaker || '',
        promptId: payload.promptId,
        effect:payload.effect,
        onAdvance: function () {
          if (!canAdvance) {
            Momo.UI.showToast('相手の操作待ちです');
            return;
          }
          var nowTap = Date.now();
          if (self._guestSentPromptId === payload.promptId && (nowTap - (self._guestSentPromptAt || 0)) < 450) return;
          self._guestSentPromptId = payload.promptId;
          self._guestSentPromptAt = nowTap;
          if (payload.promptId) {
            self._dismissedPrompts[payload.promptId] = true;
          }
          if (self.netAdapter) {
            self.netAdapter.sendAction({ type: 'ADVANCE_PROMPT', promptId: payload.promptId });
          }
          if (typeof Momo.UI.hideMessage === 'function') {
            Momo.UI.hideMessage();
          }
        }
      });
      this._flushPendingGuestTurnUI();
      return;
    }

    if (payload.type === 'HIDE_OVERLAYS') {
      if (typeof Momo.UI.hideCharEntrance === 'function') Momo.UI.hideCharEntrance();
      if (typeof Momo.UI.hideMonthTransitionBanner === 'function') Momo.UI.hideMonthTransitionBanner();
      this._flushPendingGuestTurnUI();
      return;
    }

    if (payload.type === 'CHAR_ENTRANCE' && payload.opts) {
      var co = payload.opts;
      if (this.renderer && co.focusNodeId) this._focusCameraSynced(co.focusNodeId, 1.32);
      if (typeof Momo.UI.renderCharEntranceVisual === 'function') {
        Momo.UI.renderCharEntranceVisual(co);
      }
      this._flushPendingGuestTurnUI();
      return;
    }

    if (payload.type === 'MONTH_BANNER') {
      if (typeof Momo.UI.playMonthCurtainTransition === 'function') {
        await Momo.UI.playMonthCurtainTransition(payload.month);
      }
      this._flushPendingGuestTurnUI();
      return;
    }

    if (payload.type === 'MONTH_EXIT') {
      if (typeof Momo.UI.playMonthExitCurtainTransition === 'function') {
        await Momo.UI.playMonthExitCurtainTransition();
      } else if (typeof Momo.UI.hideMonthTransitionBanner === 'function') {
        Momo.UI.hideMonthTransitionBanner();
      }
      this._flushPendingGuestTurnUI();
      return;
    }

    if (payload.type === 'MODAL_MIRROR' || payload.type === 'MODAL_MIRROR_CLOSE' || payload.type === 'REACHABLE_MIRROR') {
      this._applySpectatorMirrorEvent(payload.type, payload);
      if (payload.type === 'MODAL_MIRROR_CLOSE') this._flushPendingGuestTurnUI();
      return;
    }

    if (payload.type === 'SETTLEMENT' && payload.settlementData) {
      if ((this.engine && this.engine.getState().phase === 'game_over') || Momo.UI.activeScreen === 'gameover') {
        return;
      }
      if (Momo.UI.isCutinOpen()) Momo.UI.dismissCutin();
      if (typeof Momo.UI.hideMessage === 'function') Momo.UI.hideMessage();
      var settleRes = Momo.UI.showSettlementScreen(payload.settlementData, !!payload.isFinal, payload.autoCloseMs || 0);
      if (settleRes && typeof settleRes.then === 'function') {
        settleRes.then(function () {
          self._flushPendingGuestTurnUI();
        });
      }
    }
  };

  AppController.prototype._isGuestBusyAnim = function () {
    var ceEl = document.getElementById('char-entrance-layer');
    return !!(this._guestAnimActive ||
      !!(this.renderer && this.renderer._animatingPlayerIdx >= 0) ||
      (typeof Momo.UI.isMessageOpen === 'function' && Momo.UI.isMessageOpen()) ||
      (typeof Momo.UI.isCutinOpen === 'function' && Momo.UI.isCutinOpen()) ||
      (typeof Momo.UI.isRouletteOpen === 'function' && Momo.UI.isRouletteOpen()) ||
      (typeof Momo.UI.isGoalNewsOpen === 'function' && Momo.UI.isGoalNewsOpen()) ||
      !!Momo.UI._goal16ForceClose ||
      !!Momo.UI._monthBannerOpen ||
      !!document.querySelector('.cine-overlay') ||
      !!(ceEl && !ceEl.classList.contains('hidden')));
  };

  AppController.prototype._stopGuestWatchdog = function () {
    if (this._guestWatchdogTimer) {
      clearInterval(this._guestWatchdogTimer);
      this._guestWatchdogTimer = null;
    }
    this._guestStuckCommandSince = 0;
  };

  AppController.prototype._guestCommandVisible = function () {
    var menu = document.getElementById('command-menu');
    return !!(menu && menu.getClientRects().length && getComputedStyle(menu).visibility === 'visible' &&
      !menu.classList.contains('is-spectator-cmd') && Momo.UI._lastControlMode === 'command');
  };

  AppController.prototype._startGuestWatchdog = function () {
    var self = this;
    this._stopGuestWatchdog();
    this._guestWatchdogTimer = setInterval(function () {
      if (!self._onlineMode || self._isOnlineHost || !self.engine) {
        self._guestStuckCommandSince = 0;
        return;
      }
      if (Momo.UI.activeScreen !== 'game' || self._magnifierActive || self._overviewActive) {
        self._guestStuckCommandSince = 0;
        return;
      }
      var st = self.engine.getState();
      var busyAnim = self._isGuestBusyAnim();
      if (!busyAnim && self._pendingGuestRefreshMeta) {
        self._flushPendingGuestTurnUI();
      }
      var isRemoteModalPhase = !!(st && ['property', 'card_shop', 'airport', 'selling', 'station_modal'].indexOf(st.phase) !== -1);
      var isMyActor = !!(st && (st.currentPlayerIdx === self._localSlotIdx ||
        (self._inEndTurnPersonalPhase && self._turnActorIdx === self._localSlotIdx)));
      var actor = st && st.players[self._localSlotIdx];
      if (busyAnim && isMyActor && actor && !actor.isCPU &&
          (Momo.UI.isMessageOpen() || Momo.UI.isRouletteOpen() || Momo.UI.isCutinOpen() || Momo.UI.isGoalNewsOpen())) {
        var overlayNow = Date.now();
        if (!self._guestBlockingOverlaySince) self._guestBlockingOverlaySince = overlayNow;
        if (overlayNow - self._guestBlockingOverlaySince >= 7000 &&
            overlayNow - (self._lastGuestWatchdogResyncAt || 0) >= 7000 && self.netAdapter) {
          self._lastGuestWatchdogResyncAt = overlayNow;
          self.netAdapter.sendAction({ type: 'resync_request' });
        }
      } else {
        self._guestBlockingOverlaySince = 0;
      }
      if (!st || !isMyActor || !actor || actor.isCPU || busyAnim || self._commandBusy || self._guestActionLock) {
        self._guestStuckCommandSince = 0;
        return;
      }
      if (st.phase === 'idle') {
        if (Momo.UI.isModalOpen()) {
          self._guestStuckCommandSince = 0;
          return;
        }
        if (self._guestCommandTurn === st.turnNumber && self._guestCommandVisible()) {
          self._guestStuckCommandSince = 0;
          return;
        }
        if (self._guestCommandTurn === st.turnNumber) {
          self._lastGuestUiSig = '';
          self._refreshGuestTurnUI();
          if (self._guestCommandVisible()) {
            self._guestStuckCommandSince = 0;
            return;
          }
        }
        var now = Date.now();
        if (!self._guestStuckCommandSince) self._guestStuckCommandSince = now;
        if (now - self._guestStuckCommandSince >= 1200 &&
            now - (self._lastGuestWatchdogResyncAt || 0) >= 2000 && self.netAdapter) {
          self._lastGuestWatchdogResyncAt = now;
          self.netAdapter.sendAction({ type: 'resync_request' });
        }
        return;
      }
      if (st.phase === 'moving' && st.pendingSteps > 0) {
        var arrowsShowingWd = !!(self.renderer && Array.isArray(self.renderer._arrowItems) && self.renderer._arrowItems.length > 0);
        if (Momo.UI.isModalOpen() || (Momo.UI._lastControlMode === 'moving' && (self._guestAnimActive || arrowsShowingWd))) {
          self._guestStuckCommandSince = 0;
          return;
        }
        var nowMv = Date.now();
        if (!self._guestStuckCommandSince) {
          self._guestStuckCommandSince = nowMv;
          return;
        }
        if (nowMv - self._guestStuckCommandSince > 900) {
          self._refreshGuestTurnUI({ event: 'moving', forceArrows: true });
          self._guestStuckCommandSince = nowMv;
        }
        return;
      }
      if (isRemoteModalPhase) {
        if (Momo.UI.isModalOpen() || Momo.UI._propMenuOpen) {
          self._guestStuckCommandSince = 0;
          return;
        }
        var nowMd = Date.now();
        if (!self._guestStuckCommandSince) {
          self._guestStuckCommandSince = nowMd;
          return;
        }
        if (nowMd - self._guestStuckCommandSince > 1500) {
          if (self._lastGuestSyncKey && !self._completedGuestStopKeys[self._lastGuestSyncKey]) {
            self._lastGuestSyncKey = '';
          }
          if (self.netAdapter && typeof self.netAdapter.sendAction === 'function' &&
              (nowMd - (self._lastGuestWatchdogResyncAt || 0)) >= 2000) {
            self._lastGuestWatchdogResyncAt = nowMd;
            self.netAdapter.sendAction({ type: 'resync_request' });
          }
          self._guestStuckCommandSince = nowMd;
        }
        return;
      }
      self._guestStuckCommandSince = 0;
    }, 650);
  };

  AppController.prototype._onGuestStateSync = function (evt) {
    if (!evt || !evt.state || !this.engine) return;
    if (Momo.UI && Momo.UI.activeScreen === 'gameover') return;
    if (evt.meta && typeof evt.meta.syncSeq === 'number') {
      if (evt.meta.syncSeq <= this._lastGuestSyncSeq) return;
      this._lastGuestSyncSeq = evt.meta.syncSeq;
    }
    if (evt.meta && evt.meta.event === 'moving') {
      this._shortestVisible = true;
      this._reachableVisible = false;
    }
    var incomingPre = evt.meta || {};
    var curStPre = this.engine.getState();
    var stepMetaPre = incomingPre.step || {};
    var hasRemoteSideEffect = !!(
      stepMetaPre.bombyTransferred ||
      stepMetaPre.bombyReverted ||
      (Array.isArray(stepMetaPre.events) && stepMetaPre.events.length > 0) ||
      (Array.isArray(stepMetaPre.destroyEvents) && stepMetaPre.destroyEvents.length > 0)
    );
    var hostAhead = !!(
      curStPre &&
      typeof evt.state.pendingSteps === 'number' &&
      typeof curStPre.pendingSteps === 'number' &&
      evt.state.pendingSteps < curStPre.pendingSteps
    );
    var keepOptimistic = !!(
      this._guestOptimisticQueue &&
      this._guestOptimisticQueue.length > 0 &&
      (incomingPre.event === 'step' || incomingPre.event === 'moving') &&
      !hasRemoteSideEffect &&
      !hostAhead &&
      incomingPre.rejectedSlot !== this._localSlotIdx &&
      evt.state.currentPlayerIdx === this._localSlotIdx &&
      evt.state.phase === 'moving' &&
      evt.state.pendingSteps > 0
    );
    if (keepOptimistic) {
      // Keep the predicted train position only. Hand and bank always follow the host.
      evt.state.players.forEach(function (source, i) {
        curStPre.players[i].cards = Momo.Util.deepClone(source.cards);
      });
      curStPre.cardBank = Momo.Util.deepClone(evt.state.cardBank || {});
      this.engine._syncAllPlayerFlags();
    } else {
      if (hasRemoteSideEffect || hostAhead || incomingPre.rejectedSlot === this._localSlotIdx || incomingPre.event === 'turn_start' || evt.state.pendingSteps <= 0 || evt.state.phase !== 'moving') {
        this._guestOptimisticQueue = [];
        this._queuedGuestMoveInput = null;
      }
      this.engine.importState(evt.state, { liveSync: true });
    }
    if (incomingPre.event === 'turn_start' || incomingPre.event === 'moving' || incomingPre.event === 'end_turn') {
      if (evt.state.currentPlayerIdx !== this._localSlotIdx) {
        this._clearSpectatorViewSync();
      } else if (incomingPre.event === 'turn_start' && this._spectatorOverviewSynced) {
        this._clearSpectatorViewSync();
      }
    }
    if (this.engine.state) this.engine.state.isOnline = true;
    if (evt.state.moveSpeed) {
      this._applySyncedMoveSpeed(evt.state.moveSpeed);
    }
    if (this.renderer && typeof this.renderer.setOnlineMode === 'function') {
      this.renderer.setOnlineMode(true);
    }
    var incoming = evt.meta || {};
    var trade = this._pendingCardTrade;
    if (trade && trade.token === this._gameToken) {
      var reply = incoming.cardReply;
      if (reply && reply.slot === this._localSlotIdx && reply.seq === trade.seq && reply.epoch === trade.epoch) {
        trade.finish(reply.result);
      } else if ((incoming.rejectedSlot === this._localSlotIdx && incoming.rejectedSeq === trade.seq) ||
                 turnEpoch(evt.state) !== trade.epoch) {
        trade.finish({ ok: false, reason: '操作が確定しなかったため、手札を同期しました。' });
      }
    }
    if (Momo.UI && Momo.UI.refreshCardView) Momo.UI.refreshCardView(this.engine);
    var purchase = this._pendingPropertyTrade;
    if (purchase && purchase.token === this._gameToken) {
      if (incoming.bulkSlot === this._localSlotIdx && incoming.bulkSeq === purchase.seq &&
          (!incoming.propertyEpoch || incoming.propertyEpoch === purchase.epoch)) {
        purchase.finish(incoming.bulkResult);
      } else if ((incoming.rejectedSlot === this._localSlotIdx && incoming.rejectedSeq === purchase.seq) ||
          turnEpoch(evt.state) !== purchase.epoch) {
        purchase.finish({ ok: false, reason: '物件と手札を再同期しました。' });
      }
    }
    this._inEndTurnPersonalPhase = !!incoming.inEndTurnPersonalPhase;
    this._turnActorIdx = Number.isInteger(incoming.actorIdx)
      ? incoming.actorIdx
      : evt.state.currentPlayerIdx;
    var isMyIdle = evt.state.currentPlayerIdx === this._localSlotIdx && evt.state.phase === 'idle' &&
      !this._inEndTurnPersonalPhase && this._turnActorIdx === this._localSlotIdx;
    var localPlayer = evt.state.players[this._localSlotIdx];
    this._guestCommandTurn = isMyIdle && localPlayer && !localPlayer.isCPU && incoming.commandOpen === true &&
      incoming.waitingRemoteSlot === this._localSlotIdx ? evt.state.turnNumber : null;
    if (this._guestCommandTurn !== null) {
      if (Momo.UI._propMenuSpectator) Momo.UI.closePropertyStationMenu();
      if (Momo.UI._spectatorMode) Momo.UI.closeModal(null);
      Momo.UI.hideSpectatorCommandPeek();
      if (Momo.UI._monthBannerOpen) Momo.UI.hideMonthTransitionBanner();
      var entrance = document.getElementById('char-entrance-layer');
      if (entrance && !entrance.classList.contains('hidden')) Momo.UI.hideCharEntrance();
    }
    var acknowledged = incoming.ack && (incoming.ack[this._localSlotIdx] || 0) >= this._awaitingActionSeq;
    var rejected = incoming.rejectedSlot === this._localSlotIdx && incoming.rejectedSeq === this._awaitingActionSeq;
    if (!incoming.pathBusy && (!this._awaitingActionSeq || acknowledged || rejected ||
        incoming.event === 'turn_start' || incoming.recovery)) {
      this._guestActionLock = false;
      this._awaitingActionSeq = 0;
      clearTimeout(this._actionWatchdog);
    }
    var st = this.engine.getState();
    if (this._pendingPropCardSyncResolve && evt.meta && (evt.meta.event === 'prop_card_used' || evt.meta.event === 'open_stop_modal')) {
      var propSyncRes = this._pendingPropCardSyncResolve;
      this._pendingPropCardSyncResolve = null;
      propSyncRes(true);
    }

    if (!evt.fromGameEvent && evt.meta && evt.meta.message) {
      Momo.UI.showToast(evt.meta.message);
    }

    // The host announces SETTLEMENT after the last player finishes any outstanding prompts.
    if (st.phase === 'game_over') {
      if (Momo.Network && typeof Momo.Network.clearSavedRejoinInfo === 'function') {
        Momo.Network.clearSavedRejoinInfo();
      }
      if (Momo.UI.activeScreen === 'gameover') return;
      var selfGo = this;
      var gtGo = this._gameToken;
      var goAwardsG = Array.isArray(incoming.awards)
        ? incoming.awards
        : (typeof this.engine.getJikenboAwards === 'function' ? this.engine.getJikenboAwards() : (st.jikenboAwards || []));
      var goRanksG = Array.isArray(incoming.rankings) ? incoming.rankings : this.engine.getPlayerRankings();
      var showGoFn = Momo.UI._switchShowGameOverScreen || Momo.UI.showGameOverScreen;
      showGoFn.call(Momo.UI, goRanksG, st, goAwardsG).then(function () {
        if (gtGo === selfGo._gameToken) selfGo.showTitle();
      });
      return;
    }

    if (Momo.UI.activeScreen !== 'game') {
      Momo.UI.showHUD();
    }
    var busyAnim = this._isGuestBusyAnim();
    var isAnimatingMove = !!(this._guestAnimActive || (this.renderer && this.renderer._animatingPlayerIdx >= 0));
    var suppressFocus = isAnimatingMove || (busyAnim && incoming.event !== 'turn_start' && incoming.event !== 'remote_turn_ready');
    if (!isAnimatingMove) {
      this._syncVisuals(!suppressFocus);
    }
    if (busyAnim) {
      var queued = this._pendingGuestRefreshMeta;
      if (!queued || queued.event !== 'open_stop_modal' || ['open_stop_modal','turn_start','end_turn','end_turn_post','remote_turn_ready'].includes(incoming.event)) {
        this._pendingGuestRefreshMeta = incoming;
      }
    } else {
      this._pendingGuestRefreshMeta = null;
      this._refreshGuestTurnUI(evt.meta);
    }
  };

  AppController.prototype._flushPendingGuestTurnUI = function () {
    if (!this.engine || !this._onlineMode || this._isOnlineHost) return;
    if (this._flushingGuestTurnUI) return;
    var busyAnim = this._isGuestBusyAnim();
    if (busyAnim) return;
    this._flushingGuestTurnUI = true;
    try {
      var st = this.engine.getState();
      var pendingMeta = this._pendingGuestRefreshMeta;
      this._pendingGuestRefreshMeta = null;
      var needsSpectatorBusy = !!(st && st.currentPlayerIdx !== this._localSlotIdx && Momo.UI._lastControlMode !== 'busy' && !Momo.UI.isModalOpen());
      var mine = st && st.currentPlayerIdx === this._localSlotIdx && !this._guestActionLock && !Momo.UI.isModalOpen();
      var missingCommands = mine && st.phase === 'idle' && this._guestCommandTurn === st.turnNumber && !this._guestCommandVisible();
      var missingArrows = mine && st.phase === 'moving' && st.pendingSteps > 0 &&
        !(this.renderer && this.renderer._arrowItems && this.renderer._arrowItems.length);
      if (pendingMeta || needsSpectatorBusy || missingCommands || missingArrows) {
        this._syncVisuals(true);
        this._refreshGuestTurnUI(pendingMeta || undefined);
      }
    } finally {
      this._flushingGuestTurnUI = false;
    }
  };

  AppController.prototype._refreshGuestTurnUI = function (meta) {
    if (!this.engine) return;
    var st = this.engine.getState();
    var openingModal = !!(meta && meta.event === 'open_stop_modal');
    if (!openingModal && st.phase === 'moving' && this._guestActionLock && st.currentPlayerIdx === this._localSlotIdx) return;
    if (openingModal && Momo.UI._spectatorMode) Momo.UI.closeModal(null);
    if (openingModal && Momo.UI._propMenuSpectator) Momo.UI.closePropertyStationMenu();
    var pIdx = (openingModal && meta && Number.isInteger(meta.actorIdx))
      ? meta.actorIdx
      : ((this._inEndTurnPersonalPhase && Number.isInteger(this._turnActorIdx))
        ? this._turnActorIdx
        : st.currentPlayerIdx);
    var p = st.players[pIdx];
    var uiSig = [
      st.turnNumber,
      pIdx,
      st.phase,
      p ? p.nodeId : '',
      st.pendingSteps || 0,
      openingModal ? (meta.modal || 'modal') : '',
      this._guestCommandTurn === st.turnNumber ? 'cmd' : ''
    ].join('|');

    var arrowsShowing = !!(this.renderer && Array.isArray(this.renderer._arrowItems) && this.renderer._arrowItems.length > 0);
    var forceArrows = !!(meta && meta.forceArrows);
    if (!openingModal && !forceArrows && pIdx === this._localSlotIdx && this._lastGuestUiSig === uiSig) {
      if ((st.phase === 'idle' && this._guestCommandVisible()) ||
          (st.phase === 'moving' && Momo.UI._lastControlMode === 'moving' && arrowsShowing)) {
        return;
      }
    }
    this._lastGuestUiSig = uiSig;

    this._stopReachableMarkerLoop();
    if (this.renderer) {
      this.renderer.clearDirectionArrows();
      this.renderer.clearReachableHighlights();
      if (typeof this.renderer.setReachableFocus === 'function') {
        this.renderer.setReachableFocus(false);
      }
      if (typeof this.renderer.clearShortestPath === 'function') {
        this.renderer.clearShortestPath();
      }
    }
    if (typeof Momo.UI.hideReachablePanel === 'function') {
      Momo.UI.hideReachablePanel();
    }

    if (pIdx !== this._localSlotIdx || (p && p.isCPU)) {
      if (st.phase !== 'moving' && typeof Momo.UI.hideDiceRollBanner === 'function') {
        Momo.UI.hideDiceRollBanner();
      }
      Momo.UI.setTurnControlMode('busy', {
        remainingSteps: st.pendingSteps,
        actorName: p.name,
        statusText: '通信対戦: ' + p.name + '社長のターン'
      });
      return;
    }

    var self = this;
    if (meta && meta.event === 'card_roll_announce') {
      Momo.UI.setTurnControlMode('rolling');
      return;
    }
    if (st.phase === 'idle' && !openingModal) {
      if (this._guestCommandTurn !== st.turnNumber || st.currentPlayerIdx !== this._localSlotIdx) {
        Momo.UI.setTurnControlMode('busy', { statusText: '手番の準備中…' });
        return;
      }
      if (typeof Momo.UI.hideDiceRollBanner === 'function') {
        Momo.UI.hideDiceRollBanner();
      }
      Momo.UI.setTurnControlMode('command');
      if (this._onlineMode) {
        this._emitNetSync('CMD_CURSOR', {
          actorIdx: pIdx,
          actorName: p.name,
          cursorIdx: Momo.UI.cmdCursor || 0
        });
      }
    } else if (st.phase === 'moving' && !openingModal) {
      if (!st.pendingSteps || st.pendingSteps <= 0) {
        Momo.UI.setTurnControlMode('busy', { remainingSteps: 0, statusText: '駅に到着…' });
        return;
      }
      var valid = this.engine.getStepNeighbors(pIdx);
      if (!valid || valid.length === 0) {
        Momo.UI.setTurnControlMode('busy', { remainingSteps: 0, statusText: '移動先を確認中…' });
        return;
      }
      var stepChoices = typeof this.engine.getStepChoices === 'function'
        ? this.engine.getStepChoices(pIdx)
        : null;
      var arrowOpts = stepChoices
        ? { shortestNodeId: stepChoices.shortestNodeId, backtrackNodeId: stepChoices.backtrackNodeId, choices: stepChoices.choices }
        : { shortestNodeId: pickShortestNeighbor(this.engine, p.nodeId, valid, st.goalNodeId) };

      Momo.UI.setTurnControlMode('moving', {
        diceValues: st.lastDiceValues,
        totalSteps: (st.lastDiceValues || []).reduce(function (a, b) { return a + b; }, 0),
        remainingSteps: st.pendingSteps
      });
      Momo.UI.setReachableActive(this._reachableVisible);
      if (typeof Momo.UI.setShortestActive === 'function') {
        Momo.UI.setShortestActive(this._shortestVisible);
      }

      if (this.renderer) {
        this.renderer.showDirectionArrows(p.nodeId, valid, function (nid) {
          self._handleGuestMoveInput({ kind: 'step', nodeId: nid });
        }, arrowOpts);
        this._updateShortestPathOverlay();
      }
      this._syncReachableOverlay(pIdx, true);
    } else if (openingModal && !Momo.UI.isModalOpen()) {
      var modalKind = (meta && meta.modal) || st.phase;
      var normKind = modalKind === 'station_modal' ? 'property' : modalKind;
      var stopModalKey = st.turnNumber + ':' + pIdx + ':' + normKind + ':' + p.nodeId;
      if (this._lastGuestSyncKey === stopModalKey || this._completedGuestStopKeys[stopModalKey]) return;
      this._lastGuestSyncKey = stopModalKey;
      if (typeof Momo.UI.hideDiceRollBanner === 'function') {
        Momo.UI.hideDiceRollBanner();
      }

      if (normKind === 'selling' || st.phase === 'selling') {
        var debtProxy = {
          getState: function () { return self.engine.getState(); },
          sellProperty: function (idx, propId) {
            return self._requestPropertyTrade({ type: 'sell_prop', propId: propId });
          }
        };
        this._runMirroredModal(pIdx, { kind: 'debt_sell', actorIdx: pIdx, actorName: p.name }, function () {
          return Momo.UI.openDebtSellModal(pIdx, debtProxy);
        }).then(function () {
          self._completedGuestStopKeys[stopModalKey] = true;
          if (self.netAdapter) self._sendGuestAction({ type: 'finish_modal' });
        });
      } else if (normKind === 'card_shop' && meta && Array.isArray(meta.shopCards)) {
        (async function () {
          var shopProxy = self._cardStationProxy(pIdx);
          var shopToken = self._gameToken;
          while (self._gameToken === shopToken) {
            var curShopP = self.engine.getState().players[pIdx];
            var res = await self._runMirroredModal(pIdx, {
              kind: 'card_shop',
              actorIdx: pIdx,
              actorName: curShopP ? curShopP.name : p.name,
              shopCards: meta.shopCards
            }, function () {
              return Momo.UI.openCardShopModal(curShopP, meta.shopCards, shopProxy);
            });
            if (!res || res.done) break;
            if (res.openSell && typeof Momo.UI.openCardSellModal === 'function') {
              var shopSellProxy = shopProxy;
              await self._runMirroredModal(pIdx, {
                kind: 'card_sell',
                actorIdx: pIdx,
                actorName: curShopP ? curShopP.name : p.name
              }, function () {
                return Momo.UI.openCardSellModal(self.engine.getState().players[pIdx], shopSellProxy);
              });
              continue;
            }
            if (res.needReplace && res.buyCardId) {
              var curShopGuestP = self.engine.getState().players[pIdx];
              var cardsByIdGShop = (Momo.ContentData && Momo.ContentData.CARDS_BY_ID) || {};
              var gShopCardDef = res.cardDef || cardsByIdGShop[res.buyCardId] || { id: res.buyCardId, name: res.buyCardId, desc: '' };
              var rep = (typeof Momo.UI.openCardReplaceModal === 'function')
                ? await self._runMirroredModal(pIdx, {
                    kind: 'card_replace',
                    actorIdx: pIdx,
                    actorName: curShopGuestP ? curShopGuestP.name : p.name,
                    cardDef: gShopCardDef,
                    options: { mode: 'shop', price: gShopCardDef.price }
                  }, function () {
                    return Momo.UI.openCardReplaceModal(curShopGuestP, gShopCardDef, { mode: 'shop', price: gShopCardDef.price });
                  })
                : await self._runMirroredModal(pIdx, {
                    kind: 'card_bag',
                    actorIdx: pIdx,
                    actorName: curShopGuestP ? curShopGuestP.name : p.name,
                    options: { discardMode: true, title: '入れ替えるカードを選択', subtitle: '新しく買うカードの代わりに手放すカードを選んでください' }
                  }, function () {
                    return Momo.UI.openCardBagModal(curShopGuestP, { discardMode: true, title: '入れ替えるカードを選択', subtitle: '新しく買うカードの代わりに手放すカードを選んでください' });
                  });
              var gRepUid = (rep && rep.action === 'replace' && rep.replaceUid)
                ? rep.replaceUid
                : ((rep && !rep.action && rep.cardUid) ? rep.cardUid : null);
              if (gRepUid) {
                var bRes = await shopProxy.buyCardFromShop(pIdx, res.buyCardId, gRepUid);
                if (bRes && !bRes.ok && bRes.reason) {
                  Momo.UI.showToast(bRes.reason);
                }
              }
            }
          }
          if (self._gameToken !== shopToken) return;
          self._completedGuestStopKeys[stopModalKey] = true;
          if (self.netAdapter) self._sendGuestAction({ type: 'finish_modal' });
        })();
      } else if (normKind === 'airport' && meta && Array.isArray(meta.airportOptions)) {
        this._runMirroredModal(pIdx, {
          kind: 'airport',
          actorIdx: pIdx,
          actorName: p.name,
          airports: meta.airportOptions
        }, function () {
          return Momo.UI.openAirportModal(p, meta.airportOptions);
        }).then(function (destId) {
          self._completedGuestStopKeys[stopModalKey] = true;
          if (destId && self.netAdapter) {
            self._sendGuestAction({ type: 'fly_airport', destNodeId: destId });
          } else if (self.netAdapter) {
            self._sendGuestAction({ type: 'finish_modal' });
          }
        });
      } else if (normKind === 'bombiras_escape') {
        this._runMirroredModal(pIdx, { kind: 'bombiras_escape', actorIdx: pIdx, actorName: p.name, prompt: meta.prompt || {} }, function () {
          return Momo.UI.showBombirasEscapeModal(meta.prompt || {});
        }).then(function (doorIdx) {
          self._completedGuestStopKeys[stopModalKey] = true;
          if (self.netAdapter) self._sendGuestAction({ type: 'modal_choice', value: typeof doorIdx === 'number' ? doorIdx : 0 });
        });
      } else if (normKind === 'card_bank') {
        this._runMirroredModal(pIdx, { kind: 'card_bank', actorIdx: pIdx, actorName: p.name, prompt: meta.prompt || {} }, function () {
          return Momo.UI.showCardBankModal(self._cardStationProxy(pIdx), pIdx);
        }).then(function () {
          self._completedGuestStopKeys[stopModalKey] = true;
          if (self.netAdapter) self._sendGuestAction({ type: 'finish_modal' });
        });
      } else if (normKind === 'dubbing') {
        this._runMirroredModal(pIdx, { kind: 'dubbing', actorIdx: pIdx, actorName: p.name, prompt: meta.prompt || {} }, function () {
          return Momo.UI.showDubbingModal(self.engine, pIdx);
        }).then(function (dubUid) {
          self._completedGuestStopKeys[stopModalKey] = true;
          if (self.netAdapter) self._sendGuestAction({ type: 'modal_choice', value: dubUid || null });
        });
      } else if (normKind === 'heliport') {
        this._runMirroredModal(pIdx, { kind: 'heliport', actorIdx: pIdx, actorName: p.name, prompt: meta.prompt || {} }, function () {
          return Momo.UI.showHeliportModal(self.engine, pIdx, meta.prompt || {});
        }).then(function (hDest) {
          self._completedGuestStopKeys[stopModalKey] = true;
          if (self.netAdapter) self._sendGuestAction({ type: 'modal_choice', value: hDest || null });
        });
      } else if (normKind === 'railway_ministry') {
        this._runMirroredModal(pIdx, { kind: 'railway_ministry', actorIdx: pIdx, actorName: p.name, prompt: meta.prompt || {} }, function () {
          return Momo.UI.showRailwayMinistryModal(self.engine, pIdx, meta.prompt || {});
        }).then(function (doInv) {
          self._completedGuestStopKeys[stopModalKey] = true;
          if (self.netAdapter) self._sendGuestAction({ type: 'modal_choice', value: !!doInv });
        });
      } else if (normKind === 'bomby_quiz' && meta && meta.quiz) {
        this._runMirroredModal(pIdx, { kind: 'bomby_quiz', actorIdx: pIdx, actorName: p.name, quiz: meta.quiz }, function () {
          return Momo.UI.showBombyQuizModal(meta.quiz);
        }).then(function (qChoice) {
          self._completedGuestStopKeys[stopModalKey] = true;
          if (self.netAdapter) self._sendGuestAction({ type: 'modal_choice', value: typeof qChoice === 'number' ? qChoice : 0 });
        });
      } else if (normKind === 'card_replace' && meta && (meta.cardDef || meta.cardId)) {
        var cardsByIdCR = (Momo.ContentData && Momo.ContentData.CARDS_BY_ID) || {};
        var crDef = meta.cardDef || cardsByIdCR[meta.cardId] || { id: meta.cardId, name: meta.cardId || 'カード', desc: '' };
        this._runMirroredModal(pIdx, {
          kind: 'card_replace',
          actorIdx: pIdx,
          actorName: p.name,
          cardDef: crDef,
          options: { mode: 'draw' }
        }, function () {
          return Momo.UI.openCardReplaceModal(p, crDef, { mode: 'draw' });
        }).then(function (repRes) {
          self._completedGuestStopKeys[stopModalKey] = true;
          var choiceVal = (repRes && repRes.action === 'replace' && repRes.replaceUid)
            ? { action: 'replace', replaceUid: repRes.replaceUid }
            : { action: 'discard_new' };
          if (self.netAdapter) self._sendGuestAction({ type: 'modal_choice', value: choiceVal });
        });
      } else if (normKind === 'card_sell') {
        var sellProxy = self._cardStationProxy(pIdx);
        this._runMirroredModal(pIdx, { kind: 'card_sell', actorIdx: pIdx, actorName: p.name }, function () {
          return Momo.UI.openCardSellModal(p, sellProxy);
        }).then(function () {
          self._completedGuestStopKeys[stopModalKey] = true;
          if (self.netAdapter) self._sendGuestAction({ type: 'finish_modal' });
        });
      } else if (normKind === 'hero_offer' && meta && meta.hero) {
        this._runMirroredModal(pIdx, { kind: 'hero_offer', actorIdx: pIdx, actorName: p.name, hero: meta.hero }, function () {
          return Momo.UI.showHeroOfferModal(meta.hero, p.name);
        }).then(function (accepted) {
          self._completedGuestStopKeys[stopModalKey] = true;
          if (self.netAdapter) self._sendGuestAction({ type: 'modal_choice', value: accepted !== false });
        });
      } else {
        var node = Momo.MapData && Momo.MapData.byId ? Momo.MapData.byId[p.nodeId] : null;
        if (node && node.type === 'property') {
          (async function () {
            var nextCursor = 0;
            while (true) {
              var curGP = self.engine.getState().players[pIdx];
              if (!curGP) break;
              var choice = await self._runMirroredModal(pIdx, {
                kind: 'prop_menu',
                actorIdx: pIdx,
                actorName: curGP.name,
                nodeId: node.id,
                stationName: (Momo.Util && typeof Momo.Util.formatNodeName === 'function') ? Momo.Util.formatNodeName(node, node.id) : (node.name || node.id),
                cursorIdx: nextCursor
              }, function () {
                var stnLbl = (Momo.Util && typeof Momo.Util.formatNodeName === 'function') ? Momo.Util.formatNodeName(node, node.id) : (node.name || node.id);
                return Momo.UI.openPropertyStationMenu(curGP, node.id, stnLbl, { initialCursor: nextCursor });
              });
              if (!choice || choice === 'quit') break;
              if (choice === 'buy') {
                await self._runMirroredModal(pIdx, {
                  kind: 'property',
                  actorIdx: pIdx,
                  actorName: curGP.name,
                  nodeId: node.id
                }, function () {
                  return Momo.UI.openPropertyBuyModal(curGP, node.id, {
                    getState: function () { return self.engine.getState(); },
                    getStationInfo: function (id) { return self.engine.getStationInfo(id); },
                    getEffectiveBuyPrice: function (i, c) { return self.engine.getEffectiveBuyPrice(i, c); },
                    canTakeover100x: function () { return self.engine.canTakeover100x ? self.engine.canTakeover100x() : false; },
                    getBulkBuyQuote: function (i, id, ids) { return self.engine.getBulkBuyQuote(i, id, ids); },
                    buyProperty: function (i, propId) {
                      return self._requestPropertyTrade({ type: 'buy_prop', propId: propId });
                    },
                    buyPropertiesBulk: function (i, stId, propIds) {
                      return self._requestPropertyTrade({ type: 'buy_bulk', nodeId: stId, propIds: propIds });
                    },
                    takeoverProperty100x: function (i, stId, propId) {
                      return self._requestPropertyTrade({ type: 'takeover_100x', nodeId: stId, propId: propId });
                    },
                  });
                });
                nextCursor = 3;
              } else if (choice === 'sell') {
                while (self.engine && Momo.UI.activeScreen === 'game') {
                  var gSellPropId = await self._runMirroredModal(pIdx, {
                    kind: 'prop_sell',
                    actorIdx: pIdx,
                    actorName: curGP.name
                  }, function () {
                    return Momo.UI.openPropertySellModal(pIdx, self.engine);
                  });
                  if (!gSellPropId) break;
                  var gSellRes = await self._requestPropertyTrade({ type: 'sell_prop', propId: gSellPropId });
                  if (gSellRes && gSellRes.ok) {
                    Momo.UI.showToast((gSellRes.propName || '物件') + 'を売却しました（+' + Momo.Util.formatMoney(gSellRes.refund || 0) + '）');
                  } else {
                    Momo.UI.showToast((gSellRes && gSellRes.reason) || '売却できませんでした');
                  }
                }
                nextCursor = 1;
              } else if (choice === 'card') {
                var cOpts = {
                  onlyPropertyCards: true,
                  title: '物件系カードをつかう',
                  subtitle: '割引・乗っ取り・臨時収入カード等を選べます'
                };
                var cPick = await self._runMirroredModal(pIdx, {
                  kind: 'card_bag',
                  actorIdx: pIdx,
                  actorName: curGP.name,
                  options: cOpts
                }, function () {
                  return Momo.UI.openCardBagModal(curGP, cOpts);
                });
                if (cPick && cPick.action === 'use' && cPick.cardUid) {
                  var cChk = self.engine.canUseCard(pIdx, cPick.cardUid);
                  if (!cChk || !cChk.ok) {
                    Momo.UI.showToast((cChk && cChk.reason) || '使えません');
                  } else {
                    var cPayload = {};
                    var cCancel = false;
                    if (cChk.targetType === 'player') {
                      var tgt = await self._runMirroredModal(pIdx, {
                        kind: 'target_player',
                        actorIdx: pIdx,
                        actorName: curGP.name,
                        title: cChk.def.name,
                        subtitle: cChk.def.desc
                      }, function () {
                        return Momo.UI.openTargetPlayerModal(self.engine.getState().players, pIdx, cChk.def.name, cChk.def.desc);
                      });
                      if (tgt === null || tgt === undefined) cCancel = true;
                      else cPayload.targetIdx = tgt;
                    }
                    if (!cCancel && self.netAdapter) {
                      var waitPropCardSync = new Promise(function (resolve) {
                        var done = false;
                        var finishSync = function (val) {
                          if (done) return;
                          done = true;
                          clearTimeout(tid);
                          if (self._pendingPropCardSyncResolve === finishSync) {
                            self._pendingPropCardSyncResolve = null;
                          }
                          resolve(val);
                        };
                        var tid = setTimeout(function () { finishSync(false); }, 8000);
                        self._pendingPropCardSyncResolve = finishSync;
                      });
                      self._sendGuestAction({ type: 'use_prop_card', cardUid: cPick.cardUid, targetPayload: cPayload });
                      await waitPropCardSync;
                    }
                  }
                }
                nextCursor = 0;
              }
            }
            self._completedGuestStopKeys[stopModalKey] = true;
            if (self.netAdapter) self._sendGuestAction({ type: 'finish_modal' });
          })();
        } else {
          this._completedGuestStopKeys[stopModalKey] = true;
          if (this.netAdapter) this._sendGuestAction({ type: 'finish_modal' });
        }
      }
    }
  };

  AppController.prototype._handleGuestCommand = async function (cmd) {
    if (!this.netAdapter || !this.engine) return;
    if (this._guestActionLock || this._commandBusy || Momo.UI.isModalOpen()) return;
    var st = this.engine.getState();
    var pIdx = this._localSlotIdx;
    if (pIdx !== st.currentPlayerIdx || st.phase !== 'idle' || this._guestCommandTurn !== st.turnNumber) return;
    var p = st.players[pIdx];
    this._commandBusy = true;

    try {
      if (cmd === 'company') {
        await Momo.UI.openCompanyDetailsModal(st, this.engine, pIdx);
        return;
      }
      if (cmd === 'other') {
        await this._openOtherMenu();
        return;
      }
      if (cmd === 'roll') {
        this._guestActionLock = true;
        if (this._onlineMode) this._emitNetSync('CMD_PEEK_HIDE', { actorIdx: pIdx });
        Momo.UI.setTurnControlMode('rolling');
        this._sendGuestAction({ type: 'roll' });
        return;
      }
      if (cmd === 'cards') {
        var bagOpts = this._getTurnCardBagOptions(p);
        var bagRes = await this._runMirroredModal(pIdx, {
          kind: 'card_bag',
          actorIdx: pIdx,
          actorName: p.name,
          options: bagOpts
        }, function () {
          return Momo.UI.openCardBagModal(p, bagOpts);
        });
        if (!bagRes || bagRes.action !== 'use' || !bagRes.cardUid) return;
        var chk = this.engine.canUseCard(pIdx, bagRes.cardUid);
        if (!chk || !chk.ok) {
          Momo.UI.showToast((chk && chk.reason) || '使えません');
          return;
        }
        var payload = {};
        if ((chk.def && (chk.def.id === 'hoshi_tobi' || chk.def.id === 'bukken_tobi' || chk.def.id === 'bukken_tobi_shuyu')) || chk.targetType === 'station') {
          var gWarpCands = this._buildWarpCandidatesForCard(chk.def.id, pIdx);
          if (gWarpCands.length > 0) {
            var gGoalNode = Momo.MapData && Momo.MapData.byId ? Momo.MapData.byId[st.goalNodeId] : null;
            var gGoalLbl = gGoalNode ? ((Momo.Util && typeof Momo.Util.formatNodeName === 'function') ? Momo.Util.formatNodeName(gGoalNode) : (gGoalNode.name || '')) : '';
            var gWSub = '飛び先の駅を選んでください（現在の目的地: ' + gGoalLbl + '）';
            var gChosenWarp = await this._runMirroredModal(pIdx, {
              kind: 'warp_station',
              actorIdx: pIdx,
              actorName: p.name,
              title: chk.def.name,
              subtitle: gWSub,
              candidates: gWarpCands
            }, function () {
              return Momo.UI.openWarpStationModal(p, chk.def.name, gWSub, gWarpCands);
            });
            if (!gChosenWarp) return;
            payload.nodeId = gChosenWarp;
          }
        } else if (chk.targetType === 'unchi_tile') {
          var turn = st.turnNumber;
          payload.nodeId = await this._pickUnchiTile(p);
          if (!payload.nodeId || !this.netAdapter || this.engine.getState().turnNumber !== turn) return;
        } else if (chk.targetType === 'dice_value') {
          var s = await this._runMirroredModal(pIdx, {
            kind: 'custom_dice',
            actorIdx: pIdx,
            actorName: p.name,
            cardName: chk.def.name
          }, function () {
            return Momo.UI.openCustomDiceModal(p, chk.def.name);
          });
          if (!s) return;
          payload.steps = s;
        } else if (chk.targetType === 'player') {
          var t = await this._runMirroredModal(pIdx, {
            kind: 'target_player',
            actorIdx: pIdx,
            actorName: p.name,
            title: chk.def.name,
            subtitle: chk.def.desc
          }, function () {
            return Momo.UI.openTargetPlayerModal(st.players, pIdx, chk.def.name, chk.def.desc);
          });
          if (t === null || t === undefined) return;
          payload.targetIdx = t;
        } else if (chk.targetType === 'own_card') {
          var dubOpts = { discardMode: true, excludeUid: bagRes.cardUid, title: 'ダビングするカードを選択', subtitle: '複製したいカードを選んでください' };
          var cp = await this._runMirroredModal(pIdx, {
            kind: 'card_bag',
            actorIdx: pIdx,
            actorName: p.name,
            options: dubOpts
          }, function () {
            return Momo.UI.openCardBagModal(p, dubOpts);
          });
          if (!cp || !cp.cardUid) return;
          payload.targetCardUid = cp.cardUid;
        }
        this._guestActionLock = true;
        if (this._onlineMode) this._emitNetSync('CMD_PEEK_HIDE', { actorIdx: pIdx });
        this._sendGuestAction({ type: 'use_card', cardUid: bagRes.cardUid, targetPayload: payload });
      }
    } finally {
      this._commandBusy = false;
      var curStAfter = this.engine ? this.engine.getState() : null;
      if (!this._guestActionLock && curStAfter && this._guestCommandTurn === curStAfter.turnNumber && curStAfter.currentPlayerIdx === pIdx && curStAfter.phase === 'idle') {
        Momo.UI.setTurnControlMode('command');
      }
    }
  };

  AppController.prototype._clearMoveOverlaysForStep = function () {
    this._stopReachableMarkerLoop();
    if (typeof Momo.UI.hideReachablePanel === 'function') {
      Momo.UI.hideReachablePanel();
    }
    if (this.renderer) {
      this.renderer.clearDirectionArrows();
      this.renderer.clearReachableHighlights();
      if (typeof this.renderer.setReachableFocus === 'function') {
        this.renderer.setReachableFocus(false);
      }
      if (typeof this.renderer.clearShortestPath === 'function') {
        this.renderer.clearShortestPath();
      }
    }
  };

  AppController.prototype._applyGuestTrainStepToState = function (stStep, payload) {
    if (!stStep || !stStep.players) return;
    var sp = stStep.players[payload.playerIdx];
    if (!sp || !payload.toNodeId) return;
    if (!Array.isArray(stStep.stepHistory)) stStep.stepHistory = [];
    if (payload.undone) {
      var popped = stStep.stepHistory.length > 0 ? stStep.stepHistory.pop() : null;
      sp.nodeId = payload.toNodeId;
      sp.prevNodeId = payload.prevNodeId !== undefined
        ? payload.prevNodeId
        : (popped && popped.prevNodeId !== undefined ? popped.prevNodeId : null);
    } else {
      stStep.stepHistory.push({
        fromNodeId: payload.fromNodeId || sp.nodeId,
        prevNodeId: payload.prevNodeId !== undefined ? payload.prevNodeId : sp.prevNodeId,
        toNodeId: payload.toNodeId
      });
      sp.nodeId = payload.toNodeId;
      sp.prevNodeId = payload.fromNodeId || sp.prevNodeId;
    }
    if (typeof payload.remainingSteps === 'number') {
      stStep.pendingSteps = payload.remainingSteps;
    }
  };

  AppController.prototype._handleGuestMoveInput = async function (payload) {
    if (!this.netAdapter || !this.engine || !payload) return;
    if (this._guestActionLock) return;
    var stPre = this.engine.getState();
    var pIdxPre = this._localSlotIdx;
    if (!stPre || pIdxPre !== stPre.currentPlayerIdx || stPre.phase !== 'moving' || !stPre.pendingSteps) {
      this._queuedGuestMoveInput = null;
      return;
    }
    if (this._guestAnimActive) {
      if (payload.kind === 'step' || payload.kind === 'shortest' || payload.kind === 'undo') {
        this._queuedGuestMoveInput = payload;
      }
      return;
    }
    var st = stPre;
    var pIdx = pIdxPre;
    var selfMove = this;
    function ensureMovingArrowsIfStillMoving() {
      var stNow = selfMove.engine ? selfMove.engine.getState() : null;
      var hasArrowsNow = !!(selfMove.renderer && Array.isArray(selfMove.renderer._arrowItems) && selfMove.renderer._arrowItems.length > 0);
      if (stNow && stNow.phase === 'moving' && stNow.pendingSteps > 0 && stNow.currentPlayerIdx === pIdx && !selfMove._guestAnimActive && !hasArrowsNow) {
        selfMove._refreshGuestTurnUI({ event: 'moving', forceArrows: true });
      }
    }

    if (payload.kind === 'undo') {
      if (typeof this.engine.undoStep !== 'function' || (this.engine.canUndoStep && !this.engine.canUndoStep())) {
        ensureMovingArrowsIfStillMoving();
        return;
      }
      var optUndo = this.engine.undoStep();
      if (!optUndo || !optUndo.ok) {
        ensureMovingArrowsIfStillMoving();
        return;
      }
      this._clearMoveOverlaysForStep();
      this._guestOptimisticQueue.push({
        fromNodeId: optUndo.fromNodeId,
        toNodeId: optUndo.toNodeId,
        undone: true
      });
      this._sendGuestAction({ type: 'undo' });
      Momo.UI.setTurnControlMode('moving', { remainingSteps: optUndo.remainingSteps });
      Momo.UI.updateHUD(this.engine.getState(), this.engine);
      this._guestAnimActive = true;
      try {
        if (this.renderer) {
          await this.renderer.animateTrainStep(pIdx, optUndo.fromNodeId, optUndo.toNodeId, true);
        }
      } finally {
        this._guestAnimActive = false;
      }
      var curAfterUndo = this.engine.getState();
      if (curAfterUndo && curAfterUndo.phase === 'moving' && curAfterUndo.pendingSteps > 0 && curAfterUndo.currentPlayerIdx === pIdx) {
        var queuedUndo = this._queuedGuestMoveInput;
        this._queuedGuestMoveInput = null;
        if (queuedUndo) {
          return this._handleGuestMoveInput(queuedUndo);
        }
        this._refreshGuestTurnUI({ event: 'moving', forceArrows: true });
      } else {
        this._queuedGuestMoveInput = null;
        this._flushPendingGuestTurnUI();
      }
      return;
    }

    if (payload.kind === 'shortest' || (payload.kind === 'step' && (payload.nodeId || typeof payload.dirX === 'number' || typeof payload.dirZ === 'number'))) {
      var targetNid = payload.nodeId;
      var validStepNeighbors = this.engine.getStepNeighbors(pIdx) || [];
      if (payload.kind === 'shortest') {
        targetNid = pickShortestNeighbor(this.engine, st.players[pIdx].nodeId, validStepNeighbors, st.goalNodeId);
      } else if (typeof payload.dirX === 'number' && typeof payload.dirZ === 'number') {
        var curStepNode = (Momo.MapData && Momo.MapData.byId) ? Momo.MapData.byId[st.players[pIdx].nodeId] : null;
        var dirPicked = pickNeighborByDirection(curStepNode, validStepNeighbors, payload.dirX, payload.dirZ);
        if (dirPicked) targetNid = dirPicked;
        else if (!targetNid || validStepNeighbors.indexOf(targetNid) < 0) {
          ensureMovingArrowsIfStillMoving();
          return;
        }
      } else if (!targetNid || validStepNeighbors.indexOf(targetNid) < 0) {
        ensureMovingArrowsIfStillMoving();
        return;
      }
      if (!targetNid) {
        ensureMovingArrowsIfStillMoving();
        return;
      }
      var optStep = this.engine.stepMove(targetNid);
      if (!optStep || !optStep.ok) {
        ensureMovingArrowsIfStillMoving();
        return;
      }
      this._clearMoveOverlaysForStep();
      this._guestOptimisticQueue.push({
        fromNodeId: optStep.fromNodeId,
        toNodeId: optStep.toNodeId,
        undone: !!optStep.undone
      });
      this._sendGuestAction(optStep.undone ? { type: 'undo' } : { type: 'step', neighborId: targetNid });
      if (optStep.remainingSteps > 0) {
        Momo.UI.setTurnControlMode('moving', { remainingSteps: optStep.remainingSteps });
      } else {
        Momo.UI.setTurnControlMode('busy', { remainingSteps: 0, statusText: '駅に到着…' });
      }
      Momo.UI.updateHUD(this.engine.getState(), this.engine);
      this._guestAnimActive = true;
      try {
        if (this.renderer) {
          await this.renderer.animateTrainStep(pIdx, optStep.fromNodeId, optStep.toNodeId, !!optStep.undone, { speedScale: .45 });
        }
      } finally {
        this._guestAnimActive = false;
      }
      var curAfterStep = this.engine.getState();
      if (curAfterStep && curAfterStep.phase === 'moving' && curAfterStep.pendingSteps > 0 && curAfterStep.currentPlayerIdx === pIdx) {
        var queuedStep = this._queuedGuestMoveInput;
        this._queuedGuestMoveInput = null;
        if (queuedStep) {
          return this._handleGuestMoveInput(queuedStep);
        }
        this._refreshGuestTurnUI({ event: 'moving', forceArrows: true });
      } else {
        this._queuedGuestMoveInput = null;
        this._flushPendingGuestTurnUI();
      }
      return;
    }

    if (payload.kind === 'dest' && payload.nodeId) {
      var reach = this.engine.getReachableDestinations(st.pendingSteps, pIdx);
      var path = reach.pathsByNodeId && reach.pathsByNodeId[payload.nodeId];
      if (path && path.length > 0) {
        this._queuedGuestMoveInput = null;
        this._finishRouteSelection();
        this._clearMoveOverlaysForStep();
        this._guestActionLock = true;
        this._sendGuestAction({ type: 'move_path', path: path });
      }
    }
  };

  AppController.prototype._getActiveChatRoom = function () {
    if (this._onlineMode && this.netAdapter && typeof this.netAdapter.getLobbyInfo === 'function') {
      var info = this.netAdapter.getLobbyInfo();
      var rId = (info && info.roomId) ? String(info.roomId) : ('online_' + this._gameToken);
      var shortTag = rId.replace(/^momo-reiwa-room-/, '');
      if (shortTag.length > 10) shortTag = shortTag.slice(0, 10);
      return {
        roomId: rId,
        roomLabel: 'ルーム ' + shortTag
      };
    }
    return {
      roomId: 'local_' + this._gameToken,
      roomLabel: 'ローカル対戦 #' + this._gameToken
    };
  };

  AppController.prototype._syncChatRoomContext = function () {
    if (typeof Momo.UI.setChatRoom !== 'function') return;
    var room = this._getActiveChatRoom();
    Momo.UI.setChatRoom(room.roomId, room.roomLabel);
  };

  AppController.prototype._sendChatMessage = function (text) {
    if (!this.engine) return;
    var clean = String(text || '').trim();
    if (!clean) return;
    this._touchNetActivity();
    this._syncChatRoomContext();
    var room = this._getActiveChatRoom();
    var st = this.engine.getState();
    var slotIdx = this._onlineMode ? this._localSlotIdx : (st ? st.currentPlayerIdx : 0);
    var senderP = (slotIdx >= 0 && st && st.players && st.players[slotIdx]) ? st.players[slotIdx] : null;
    var onlineFallbackName = (Momo.UI && Momo.UI._onlineState && Momo.UI._onlineState.playerName) || this._onlineHostName || '観戦者';
    var senderLabel = (senderP && senderP.name) || (slotIdx >= 0 ? ((slotIdx + 1) + 'P') : onlineFallbackName);
    var msgObj = {
      type: 'CHAT_MSG',
      roomId: room.roomId,
      msgId: 'chat_' + slotIdx + '_' + (++this._chatSeq) + '_' + Date.now(),
      senderSlotIdx: slotIdx,
      senderName: senderLabel,
      text: clean,
      ts: Date.now()
    };

    if (typeof Momo.UI.appendChatMessage === 'function') {
      Momo.UI.appendChatMessage(msgObj);
    }
    if (slotIdx >= 0) {
      this._showChatBubble(slotIdx, clean);
    }
    if (this._onlineMode && this.netAdapter) {
      if (this._isOnlineHost) {
        this._broadcastEvent(msgObj);
      } else if (typeof this.netAdapter.sendAction === 'function') {
        this.netAdapter.sendAction(msgObj);
      }
    }
  };

  Momo.App = new AppController();

  document.addEventListener('DOMContentLoaded', function () {
    Momo.App.boot();
  });
})(window);
