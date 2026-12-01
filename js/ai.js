(function (global) {
  'use strict';

  var Momo = (global.Momo = global.Momo || {});

  function getCpuRank(engine, playerIdx) {
    var st = engine && engine.getState ? engine.getState() : null;
    var p = st && st.players ? st.players[playerIdx] : null;
    if (!p) return 2;
    var cpuMap = (Momo.Config && Momo.Config.CPU_TYPES_BY_ID) || {};
    var def = cpuMap[p.cpuType];
    return (def && typeof def.rank === 'number') ? def.rank : 2;
  }

  function getCardDef(cardOrId) {
    var id = typeof cardOrId === 'string' ? cardOrId : (cardOrId && cardOrId.id);
    if (!id) return null;
    return (Momo.ContentData && Momo.ContentData.CARDS_BY_ID && Momo.ContentData.CARDS_BY_ID[id]) || null;
  }

  function findCardByIds(cards, ids) {
    if (!Array.isArray(cards)) return null;
    for (var j = 0; j < ids.length; j++) {
      for (var i = 0; i < cards.length; i++) {
        if (cards[i] && cards[i].id === ids[j]) return cards[i];
      }
    }
    return null;
  }

  function pickBestRivalTarget(engine, selfIdx, preferCardRich) {
    var rankings = engine.getPlayerRankings();
    var st = engine.getState();
    var nPlayers = Math.max(1, (st && st.players && st.players.length) || rankings.length || 4);
    var bestIdx = (selfIdx + 1) % nPlayers;
    var bestScore = -Infinity;
    for (var i = 0; i < rankings.length; i++) {
      var r = rankings[i];
      if (r.idx === selfIdx) continue;
      var score = (nPlayers + 1 - r.rank) * 1000 + Math.round(r.totalAssets * 0.01);
      if (preferCardRich && r.player && Array.isArray(r.player.cards)) {
        score += r.player.cards.length * 400;
      }
      if (score > bestScore) {
        bestScore = score;
        bestIdx = r.idx;
      }
    }
    return bestIdx;
  }

  function scoreNodeLandingValue(engine, playerIdx, nodeId, rank) {
    var mapById = (Momo.MapData && Momo.MapData.byId) || {};
    var node = mapById[nodeId];
    if (!node) return 0;
    var st = engine.getState();
    var p = st.players[playerIdx];
    if (!p) return 0;

    if (node.type === 'property') {
      var info = engine.getStationInfo(nodeId);
      if (!info || !info.properties) return 40;
      var score = 0;
      var ownedMine = 0;
      var buyableCount = 0;
      var totalProps = info.properties.length;
      for (var i = 0; i < totalProps; i++) {
        var pr = info.properties[i];
        if (pr.ownerIdx === playerIdx) ownedMine++;
        if (pr.ownerIdx < 0 && p.money >= pr.buyCost) {
          buyableCount++;
          score += 90 + Math.round((pr.rate || 0.05) * 300);
        }
      }
      if (buyableCount > 0 && ownedMine + buyableCount === totalProps) {
        score += 350 + rank * 60; // monopoly bonus incentive
      }
      return score > 0 ? score : 25;
    }

    if (node.type === 'nice_card') return 190 + rank * 20;
    if (node.type === 'takara') return 145 + rank * 12;
    if (node.type === 'card' || node.type === 'sea_card') return 110 + rank * 10;
    if (node.type === 'card_shop') return (p.money >= 3000 && p.cards.length < 7) ? (120 + rank * 15) : 10;
    if (node.type === 'blue' || node.type === 'sea_blue' || node.type === 'port') return 95;
    if (node.type === 'airport') return 40;
    if (node.type === 'red' || node.type === 'sea_red') return -(140 + rank * 45);
    return 0;
  }

  var AI = {
    /**
     * Decide whether to use a card or roll normally at the start of CPU turn.
     * Returns { action: 'roll' } or { action: 'use_card', cardUid, targetPayload }
     */
    decideTurnAction: function (engine, playerIdx) {
      if (!engine || !engine.getState()) return { action: 'roll' };
      var state = engine.getState();
      var p = state.players[playerIdx];
      if (!p || p.sleepTurns > 0 || !Array.isArray(p.cards) || p.cards.length === 0) {
        return { action: 'roll' };
      }

      var rank = getCpuRank(engine, playerIdx);
      var distMap = engine.getDistances(state.goalNodeId);
      var goalDist = typeof distMap[p.nodeId] === 'number' ? distMap[p.nodeId] : 20;
      var hasBomby = state.bomby && state.bomby.holderIdx === playerIdx;

      // 1. Exorcise devils or debuffs immediately
      var hasDevilOrDebuff = p.gyuhoTurns > 0;
      for (var d = 0; d < p.cards.length; d++) {
        var cDef = getCardDef(p.cards[d]);
        if (cDef && cDef.isDevil) {
          hasDevilOrDebuff = true;
          break;
        }
      }
      if (hasDevilOrDebuff) {
        var oharai = findCardByIds(p.cards, ['oharai']);
        if (oharai && (rank >= 2 || Math.random() < 0.6)) {
          return { action: 'use_card', cardUid: oharai.uid, targetPayload: {} };
        }
      }

      // 2. Debt forgiveness (tokuseirei) when in debt
      if (p.money < -1000) {
        var tokusei = findCardByIds(p.cards, ['tokuseirei']);
        if (tokusei) {
          return { action: 'use_card', cardUid: tokusei.uid, targetPayload: {} };
        }
      }

      // Rank-based card eagerness (mameoni is passive, sakuma is ruthless)
      var useChance = [0.22, 0.45, 0.68, 0.85, 0.96][Math.max(0, Math.min(4, rank - 1))];

      // 3. Exact Special card to reach Goal or pass Bomby!
      var specialCard = findCardByIds(p.cards, ['special']);
      if (specialCard && p.gyuhoTurns <= 0) {
        if (goalDist >= 1 && goalDist <= 6 && (rank >= 2 || Math.random() < 0.5)) {
          return {
            action: 'use_card',
            cardUid: specialCard.uid,
            targetPayload: { steps: goalDist }
          };
        }
        if (hasBomby && rank >= 3) {
          for (var rp = 0; rp < state.players.length; rp++) {
            if (rp === playerIdx) continue;
            var rDistMap = engine.getDistances(state.players[rp].nodeId);
            var distToRival = rDistMap[p.nodeId];
            if (typeof distToRival === 'number' && distToRival >= 1 && distToRival <= 6) {
              return {
                action: 'use_card',
                cardUid: specialCard.uid,
                targetPayload: { steps: distToRival }
              };
            }
          }
        }
      }

      if (Math.random() > useChance) {
        return { action: 'roll' };
      }

      // 4. Extra turn / Zekkocho / Economy cards
      if (rank >= 3 && !(p.buffs && p.buffs.extraTurn)) {
        var sanMai = findCardByIds(p.cards, ['san_mai']);
        if (sanMai) return { action: 'use_card', cardUid: sanMai.uid, targetPayload: {} };
      }

      if (!hasBomby && p.zekkochoTurns <= 0 && rank >= 2) {
        var zekko = findCardByIds(p.cards, ['zekkocho']);
        if (zekko) return { action: 'use_card', cardUid: zekko.uid, targetPayload: {} };
      }

      var ittouchi = findCardByIds(p.cards, ['ittouchi']);
      if (ittouchi && rank >= 2) {
        return { action: 'use_card', cardUid: ittouchi.uid, targetPayload: {} };
      }

      // 4b. Property cards: free acquisition, upgrades, station support, dividends & discounts
      var tadaBukken = findCardByIds(p.cards, ['tada_bukken']);
      if (tadaBukken) {
        var curStInfo = engine.getStationInfo ? engine.getStationInfo(p.nodeId) : null;
        var hasUnownedHere = curStInfo && Array.isArray(curStInfo.properties) && curStInfo.properties.some(function (pr) { return pr.ownerIdx < 0; });
        if (hasUnownedHere || rank >= 2 || Math.random() < 0.7) {
          return { action: 'use_card', cardUid: tadaBukken.uid, targetPayload: {} };
        }
      }

      var dokusenOuen = findCardByIds(p.cards, ['dokusen_ouen']);
      if (dokusenOuen) {
        var curDInfo = engine.getStationInfo ? engine.getStationInfo(p.nodeId) : null;
        if (curDInfo && Array.isArray(curDInfo.properties)) {
          var canBuyHalf = curDInfo.properties.some(function (pr) {
            return pr.ownerIdx < 0 && p.money >= Math.round(pr.price * 0.5);
          });
          if (canBuyHalf) {
            return { action: 'use_card', cardUid: dokusenOuen.uid, targetPayload: {} };
          }
        }
      }

      var dividendCard = findCardByIds(p.cards, ['zoushi']);
      if (dividendCard && p.properties && p.properties.length >= 3) {
        return {action:'use_card', cardUid:dividendCard.uid};
      }

      var chikaKoto = findCardByIds(p.cards, ['chika_koto']);
      if (chikaKoto && Array.isArray(p.properties) && (p.properties.length >= 2 || (p.properties.length >= 1 && p.money < 5000))) {
        return { action: 'use_card', cardUid: chikaKoto.uid, targetPayload: {} };
      }

      var rinjiKessan = findCardByIds(p.cards, ['rinji_kessan']);
      if (rinjiKessan && Array.isArray(p.properties) && (p.properties.length >= 2 || (p.properties.length >= 1 && (p.money < 3000 || p.cards.length >= 7)))) {
        return { action: 'use_card', cardUid: rinjiKessan.uid, targetPayload: {} };
      }

      var activeDisc = (typeof p.propertyDiscount === 'number' && p.propertyDiscount > 0 && p.propertyDiscount < 1) ? p.propertyDiscount : 1;
      if (p.money >= 500) {
        var discCardOrder = [
          { id: 'platinum', mult: 0.1 },
          { id: 'gold_card', mult: 0.5 },
          { id: 'silver_card', mult: 0.7 }
        ];
        for (var dc = 0; dc < discCardOrder.length; dc++) {
          var dcCand = findCardByIds(p.cards, [discCardOrder[dc].id]);
          if (dcCand && discCardOrder[dc].mult < activeDisc) {
            return { action: 'use_card', cardUid: dcCand.uid, targetPayload: {} };
          }
        }
      }

      var takane = findCardByIds(p.cards, ['takane_baikyaku']);
      if (takane && Array.isArray(p.properties) && p.properties.length > 0) {
        var isFinalYear = (state.currentYear || 1) >= (state.totalYears || 3) && (state.currentMonth === 12 || state.currentMonth <= 3);
        if (p.money < 0 || (p.money < 1500 && hasBomby) || isFinalYear) {
          return { action: 'use_card', cardUid: takane.uid, targetPayload: {} };
        }
      }

      var rinji = findCardByIds(p.cards, ['rinji']);
      if (rinji) {
        return { action: 'use_card', cardUid: rinji.uid, targetPayload: {} };
      }

      var fuku = findCardByIds(p.cards, ['fukubukuro']);
      if (fuku && p.cards.length <= 6) {
        return { action: 'use_card', cardUid: fuku.uid, targetPayload: {} };
      }

      var dub = findCardByIds(p.cards, ['dubbing']);
      if (dub && p.cards.length >= 2 && rank >= 3) {
        var bestCopy = null;
        var bestRar = -1;
        for (var ci = 0; ci < p.cards.length; ci++) {
          if (p.cards[ci].uid === dub.uid) continue;
          var dDef = getCardDef(p.cards[ci]);
          if (dDef && !dDef.isDevil && dDef.rarity > bestRar) {
            bestRar = dDef.rarity;
            bestCopy = p.cards[ci];
          }
        }
        if (bestCopy && bestRar >= 3) {
          return {
            action: 'use_card',
            cardUid: dub.uid,
            targetPayload: { targetCardUid: bestCopy.uid }
          };
        }
      }

      // 5. Steal / Attack cards
      if (rank >= 2) {
        var vacuum = findCardByIds(p.cards, ['vacuum']);
        if (vacuum && Object.keys(state.unchis || {}).length > 0) {
          return { action: 'use_card', cardUid: vacuum.uid, targetPayload: {} };
        }

        var saikai = findCardByIds(p.cards, ['saikai']);
        if (saikai) {
          var ranks = engine.getPlayerRankings();
          if (ranks[ranks.length - 1] && ranks[ranks.length - 1].idx === playerIdx) {
            return { action: 'use_card', cardUid: saikai.uid, targetPayload: {} };
          }
        }

        if (rank >= 3) {
          var nottori = findCardByIds(p.cards, ['nottori']);
          if (nottori) {
            var owners = state.propertyOwners || {};
            var mapNodes = (Momo.MapData && Momo.MapData.nodes) || [];
            var bestNodeId = null;
            var bestPropId = null;
            var bestOwnerIdx = -1;
            var bestScoreN = -1;
            for (var mn = 0; mn < mapNodes.length; mn++) {
              var mNode = mapNodes[mn];
              if (!mNode || !Array.isArray(mNode.properties)) continue;
              for (var mp = 0; mp < mNode.properties.length; mp++) {
                var mProp = mNode.properties[mp];
                var mOwn = owners[mProp.id];
                if (!mOwn || mOwn.ownerIdx === playerIdx) continue;
                var victimP = state.players[mOwn.ownerIdx];
                var hasGuard = victimP && Array.isArray(victimP.cards) && victimP.cards.some(function (vc) {
                  return vc && vc.id === 'bukken_guard';
                });
                var valN = mProp.price * (mOwn.level || 1);
                if (rank >= 3 && hasGuard) valN = Math.round(valN * 0.05);
                if (valN > bestScoreN) {
                  bestScoreN = valN;
                  bestNodeId = mNode.id;
                  bestPropId = mProp.id;
                  bestOwnerIdx = mOwn.ownerIdx;
                }
              }
            }
            if (bestNodeId && bestOwnerIdx >= 0) {
              return {
                action: 'use_card',
                cardUid: nottori.uid,
                targetPayload: { targetIdx: bestOwnerIdx, nodeId: bestNodeId, propId: bestPropId }
              };
            }
          }

          var godatsu = findCardByIds(p.cards, ['godatsu']);
          if (godatsu) {
            var gTarget = pickBestRivalTarget(engine, playerIdx, false);
            if (state.players[gTarget] && state.players[gTarget].properties.length > 0) {
              return { action: 'use_card', cardUid: godatsu.uid, targetPayload: { targetIdx: gTarget } };
            }
          }

          var katanagari = findCardByIds(p.cards, ['katanagari']);
          if (katanagari) {
            var kTarget = pickBestRivalTarget(engine, playerIdx, true);
            if (state.players[kTarget] && state.players[kTarget].cards.length > 0) {
              return { action: 'use_card', cardUid: katanagari.uid, targetPayload: { targetIdx: kTarget } };
            }
          }

          var gyuho = findCardByIds(p.cards, ['gyuho']);
          if (gyuho) {
            return { action: 'use_card', cardUid: gyuho.uid, targetPayload: { targetIdx: pickBestRivalTarget(engine, playerIdx, false) } };
          }

          var tomin = findCardByIds(p.cards, ['tomin']);
          if (tomin) {
            return { action: 'use_card', cardUid: tomin.uid, targetPayload: { targetIdx: pickBestRivalTarget(engine, playerIdx, false) } };
          }

          var gosokkyu = findCardByIds(p.cards, ['gosokkyu']);
          if (gosokkyu) {
            var gsTarget = pickBestRivalTarget(engine, playerIdx, true);
            if (state.players[gsTarget] && state.players[gsTarget].cards.length > 0) {
              return { action: 'use_card', cardUid: gosokkyu.uid, targetPayload: { targetIdx: gsTarget } };
            }
          }

          var shuyuKinshi = findCardByIds(p.cards, ['shuyu_kinshi']);
          if (shuyuKinshi) {
            for (var sk = 0; sk < state.players.length; sk++) {
              if (sk === playerIdx) continue;
              for (var skc = 0; skc < state.players[sk].cards.length; skc++) {
                var skDef = getCardDef(state.players[sk].cards[skc]);
                if (skDef && skDef.isShuyu) {
                  return { action: 'use_card', cardUid: shuyuKinshi.uid, targetPayload: { targetIdx: sk } };
                }
              }
            }
          }
        }
      }

      // 6. Bomby shake-off via Summit / Jump
      if (hasBomby && rank >= 2) {
        var summit = findCardByIds(p.cards, ['summit']);
        if (summit && rank >= 3) {
          return { action: 'use_card', cardUid: summit.uid, targetPayload: {} };
        }
        var tele = findCardByIds(p.cards, ['teleport']);
        if (tele && goalDist > 12) {
          return { action: 'use_card', cardUid: tele.uid, targetPayload: { targetIdx: pickBestRivalTarget(engine, playerIdx, false) } };
        }
      }

      // 7. Jump cards when far from goal
      if (goalDist >= 16) {
        var mapById = (Momo.MapData && Momo.MapData.byId) || {};
        var curN = mapById[p.nodeId];
        var goalN = mapById[state.goalNodeId];
        if (curN && goalN && goalN.z < curN.z - 5) {
          var kita = findCardByIds(p.cards, ['kita_he']);
          if (kita) return { action: 'use_card', cardUid: kita.uid, targetPayload: {} };
        }
        if (goalDist >= 22) {
          var buttobi = findCardByIds(p.cards, ['buttobi']);
          if (buttobi && Math.random() < 0.75) {
            return { action: 'use_card', cardUid: buttobi.uid, targetPayload: {} };
          }
        }
      }

      var bukken = findCardByIds(p.cards, ['bukken_tobi']);
      if (bukken && goalDist > 8) {
        var ownedForWarp = engine.getPlayerOwnedProperties(playerIdx);
        var bestWarpStation = null;
        var bestWarpDist = goalDist - 3;
        for (var ow = 0; ow < ownedForWarp.length; ow++) {
          var owSt = ownedForWarp[ow].stationId;
          if (!owSt || owSt === p.nodeId) continue;
          var wDist = typeof distMap[owSt] === 'number' ? distMap[owSt] : 999;
          if (wDist < bestWarpDist) {
            bestWarpDist = wDist;
            bestWarpStation = owSt;
          }
        }
        if (bestWarpStation) {
          return { action: 'use_card', cardUid: bukken.uid, targetPayload: { nodeId: bestWarpStation } };
        }
        if (goalDist >= 16 && rank >= 2 && ownedForWarp.length === 0) {
          return { action: 'use_card', cardUid: bukken.uid, targetPayload: {} };
        }
      }

      // 8. Multi-dice movement cards scaled to distance (smart CPUs don't overshoot!)
      if (p.gyuhoTurns <= 0) {
        var minNeeded = rank >= 4 ? 7 : 4;
        if (goalDist >= minNeeded) {
          var moveOrder;
          if (goalDist >= 24) {
            moveOrder = ['rikyu', 'linear', 'nozomi', 'shinkansen_shuyu', 'shinkansen_pass', 'shinkansen', 'tokkyu_shuyu', 'tokkyu', 'kyuko_shuyu', 'kyuko'];
          } else if (goalDist >= 14) {
            moveOrder = ['nozomi', 'shinkansen_shuyu', 'shinkansen_pass', 'shinkansen', 'tokkyu_shuyu', 'tokkyu', 'kyuko_shuyu', 'kyuko'];
          } else if (goalDist >= 9) {
            moveOrder = ['tokkyu_shuyu', 'tokkyu', 'kyuko_shuyu', 'kyuko'];
          } else {
            moveOrder = ['kyuko_shuyu', 'kyuko'];
          }
          var moveCard = findCardByIds(p.cards, moveOrder);
          if (moveCard) {
            return { action: 'use_card', cardUid: moveCard.uid, targetPayload: {} };
          }
        }
      }

      return { action: 'roll' };
    },

    /**
     * Pick 1 adjacent nodeId from validNeighbors during step-by-step movement.
     */
    chooseNextStep: function (engine, playerIdx, validNeighbors) {
      if (!Array.isArray(validNeighbors) || validNeighbors.length === 0) return null;
      if (validNeighbors.length === 1) return validNeighbors[0];

      var state = engine.getState();
      var candidates = validNeighbors;
      if (typeof engine.getStepChoices === 'function') {
        var stepChoices = engine.getStepChoices(playerIdx);
        if (stepChoices && stepChoices.backtrackNodeId) {
          var forwardOnly = validNeighbors.filter(function (id) { return id !== stepChoices.backtrackNodeId; });
          if (forwardOnly.length > 0) candidates = forwardOnly;
        }
      }
      if (candidates.length === 1) return candidates[0];

      var rank = getCpuRank(engine, playerIdx);
      var goalDistMap = engine.getDistances(state.goalNodeId);
      var remaining = state.pendingSteps || 1;
      var hasBomby = state.bomby && state.bomby.holderIdx === playerIdx;
      var bombyHolder = (state.bomby && state.bomby.holderIdx >= 0) ? state.bomby.holderIdx : -1;

      var bestId = candidates[0];
      var bestScore = -Infinity;

      for (var i = 0; i < candidates.length; i++) {
        var nId = candidates[i];
        var gDist = typeof goalDistMap[nId] === 'number' ? goalDistMap[nId] : 40;
        var score = -gDist * 100;

        if (nId === state.goalNodeId && remaining === 1) {
          score += 100000;
        }

        for (var j = 0; j < state.players.length; j++) {
          if (j === playerIdx) continue;
          var other = state.players[j];
          if (other.nodeId === nId) {
            if (hasBomby) score += 8000;
            else if (bombyHolder === j) score -= (rank >= 2 ? 9000 : 3000);
          }
        }

        if (remaining === 1) {
          score += scoreNodeLandingValue(engine, playerIdx, nId, rank);
        }

        // Lower rank CPUs add playful randomness
        var noise = (5 - rank) * 28;
        if (noise > 0) {
          score += (Math.random() * 2 - 1) * noise;
        }

        if (score > bestScore) {
          bestScore = score;
          bestId = nId;
        }
      }

      return bestId;
    },

    /**
     * Pick best destination nodeId from getReachableDestinations() output.
     */
    chooseDestination: function (engine, playerIdx, reachable) {
      var nodeIds = Array.isArray(reachable)
        ? reachable
        : (reachable && Array.isArray(reachable.reachableNodeIds) ? reachable.reachableNodeIds : []);
      var pathsByNodeId = (reachable && reachable.pathsByNodeId) || {};
      if (nodeIds.length === 0) return null;
      if (nodeIds.length === 1) return nodeIds[0];

      var state = engine.getState();
      var rank = getCpuRank(engine, playerIdx);
      var goalDistMap = engine.getDistances(state.goalNodeId);
      var hasBomby = state.bomby && state.bomby.holderIdx === playerIdx;
      var bombyHolder = (state.bomby && state.bomby.holderIdx >= 0) ? state.bomby.holderIdx : -1;

      var bestDest = nodeIds[0];
      var bestScore = -Infinity;

      for (var i = 0; i < nodeIds.length; i++) {
        var destId = nodeIds[i];
        var gDist = typeof goalDistMap[destId] === 'number' ? goalDistMap[destId] : 40;
        var score = -gDist * 110;

        if (destId === state.goalNodeId) {
          score += 120000;
        }

        // Check path interactions with Bomby / rivals
        var path = pathsByNodeId[destId] || [destId];
        var currentBombyOnUs = hasBomby;
        for (var s = 0; s < path.length; s++) {
          var stepNode = path[s];
          for (var pIdx = 0; pIdx < state.players.length; pIdx++) {
            if (pIdx === playerIdx) continue;
            if (state.players[pIdx].nodeId === stepNode) {
              if (currentBombyOnUs) {
                score += 12000;
                currentBombyOnUs = false;
              } else if (bombyHolder === pIdx && !currentBombyOnUs) {
                score -= (rank >= 2 ? 12000 : 4000);
                currentBombyOnUs = true;
              }
            }
          }
        }

        score += scoreNodeLandingValue(engine, playerIdx, destId, rank);

        var noise = (5 - rank) * 35;
        if (noise > 0) {
          score += (Math.random() * 2 - 1) * noise;
        }

        if (score > bestScore) {
          bestScore = score;
          bestDest = destId;
        }
      }

      return bestDest;
    },

    /**
     * Decide property purchases at a property station.
     * Returns [{ action: 'buy', propId }]
     */
    decidePropertyPurchases: function (engine, playerIdx, nodeId) {
      var info = engine.getStationInfo(nodeId);
      var state = engine.getState();
      var p = state && state.players ? state.players[playerIdx] : null;
      if (!info || !p || !Array.isArray(info.properties) || p.money <= 0) return [];

      var rank = getCpuRank(engine, playerIdx);
      var cash = p.money;
      // Leave small safety reserve for lower-rank CPUs or late red-risk
      var reserve = rank === 1 ? Math.round(cash * 0.35) : (rank === 2 ? 1000 : 0);
      var maxBuys = rank === 1 ? 2 : 99;
      var actions = [];

      // Sort unowned candidates by ROI (rate) descending
      var unowned = [];
      for (var i = 0; i < info.properties.length; i++) {
        var pr = info.properties[i];
        if (pr.ownerIdx < 0) unowned.push(pr);
      }

      unowned.sort(function (a, b) {
        var roiA = (a.rate || 0.05) / Math.max(1, a.buyCost || 1);
        var roiB = (b.rate || 0.05) / Math.max(1, b.buyCost || 1);
        if ((b.rate || 0) !== (a.rate || 0)) return (b.rate || 0) - (a.rate || 0);
        return roiB - roiA;
      });

      // Sort unowned candidates by absolute discount savings first when discounted, else by ROI (rate) descending
      var hasActiveDisc = unowned.some(function (pr) { return pr.buyCost < pr.rawBuyCost; });
      if (hasActiveDisc && unowned.length > 1) {
        unowned.sort(function (a, b) {
          var savA = (a.rawBuyCost || a.price) - a.buyCost;
          var savB = (b.rawBuyCost || b.price) - b.buyCost;
          if (savB !== savA) return savB - savA;
          return (b.rate || 0) - (a.rate || 0);
        });
      }

      // Check if we can afford to monopolize the station right now (discount applies only ONCE)
      var totalUnownedCost = 0;
      var canMonopoly = unowned.length > 0;
      for (var m = 0; m < info.properties.length; m++) {
        var mp = info.properties[m];
        if (mp.ownerIdx >= 0 && mp.ownerIdx !== playerIdx) {
          canMonopoly = false;
          break;
        }
      }
      if (canMonopoly) {
        var monoDiscUsed = false;
        for (var uCost = 0; uCost < unowned.length; uCost++) {
          var upItem = unowned[uCost];
          if (!monoDiscUsed && upItem.discountCardId) {
            totalUnownedCost += upItem.buyCost;
            monoDiscUsed = true;
          } else {
            totalUnownedCost += upItem.rawBuyCost;
          }
        }
      }

      if (canMonopoly && cash >= totalUnownedCost && rank >= 2) {
        for (var u = 0; u < unowned.length; u++) {
          actions.push({ action: 'buy', propId: unowned[u].id });
          cash -= (u === 0 || !unowned[0].discountCardId ? unowned[u].buyCost : unowned[u].rawBuyCost);
        }
      } else {
        var discountConsumed = false;
        for (var b = 0; b < unowned.length; b++) {
          if (actions.length >= maxBuys) break;
          var item = unowned[b];
          var cost = discountConsumed ? item.rawBuyCost : item.buyCost;
          if (cash - cost >= reserve && cash >= cost) {
            actions.push({ action: 'buy', propId: item.id });
            cash -= cost;
            if (item.discountCardId) discountConsumed = true;
          }
        }
      }

      return actions;
    },

    /**
     * Decide whether to buy a card at a card shop / card bank.
     * Returns { cardId, replaceUid? } or null.
     */
    decideCardShopPurchase: function (engine, playerIdx, shopCards) {
      if (!Array.isArray(shopCards) || shopCards.length === 0) return null;
      var state = engine.getState();
      var p = state && state.players ? state.players[playerIdx] : null;
      if (!p || p.money <= 0) return null;

      var rank = getCpuRank(engine, playerIdx);
      if (rank === 1 && Math.random() < 0.5) return null;

      var maxCards = (Momo.Config && Momo.Config.MAX_CARDS) || 8;
      var priorityIds = {
        rikyu: 100, linear: 95, shinkansen_shuyu: 92, tada_bukken: 90,
        nozomi: 88, platinum: 87, nottori: 85, zekkocho: 83,
        tokkyu_shuyu: 81, dokusen_ouen: 80, chika_koto: 79,
        special: 78, san_mai: 77, rinji_kessan: 76, shinkansen_pass: 75,
        gold_card: 74, zoushi: 73, shinkansen: 72,
        kyuko_shuyu: 69, gold: 67, ittouchi: 65, silver_card: 63, dubbing: 62,
        bukken_tobi: 60, tokkyu: 58, bukken_guard: 57, buttobi: 55,
        silver: 54, takane_baikyaku: 53, oharai: 52, pato: 48, kyuko: 45
      };

      var reserve = rank >= 4 ? 1000 : 2500;
      var ownedCount = Array.isArray(p.properties) ? p.properties.length : 0;
      var bestCard = null;
      var bestScore = -1;

      for (var i = 0; i < shopCards.length; i++) {
        var c = shopCards[i];
        if (!c || c.price > p.money - reserve) continue;
        var sc = priorityIds[c.id] || (c.rarity * 15);
        if (ownedCount === 0 && (c.id === 'zoushi' || c.id === 'rinji_kessan' || c.id === 'chika_koto' || c.id === 'takane_baikyaku')) {
          sc = Math.round(sc * 0.55);
        } else if (ownedCount >= 4 && (c.id === 'rinji_kessan' || c.id === 'chika_koto' || c.id === 'zoushi' || c.id === 'bukken_guard')) {
          sc += 12;
        }
        if (sc > bestScore) {
          bestScore = sc;
          bestCard = c;
        }
      }

      if (!bestCard) return null;

      if (p.cards.length < maxCards) {
        return { cardId: bestCard.id };
      }

      // If full and rank >= 3, replace weakest keepable card if new card is notably better
      if (rank >= 3) {
        var weakest = null;
        var weakScore = Infinity;
        for (var k = 0; k < p.cards.length; k++) {
          var pc = p.cards[k];
          var def = getCardDef(pc);
          if (!def || def.isDevil || def.keepable === false) continue;
          var pSc = priorityIds[pc.id] || (def.rarity * 15);
          if (pSc < weakScore) {
            weakScore = pSc;
            weakest = pc;
          }
        }
        if (weakest && bestScore > weakScore + 18) {
          return { cardId: bestCard.id, replaceUid: weakest.uid };
        }
      }

      return null;
    },

    /**
     * Decide which owned properties to liquidate to cover deficit.
     * Returns array of propId strings.
     */
    decideDebtSales: function (engine, playerIdx, deficit) {
      var owned = engine.getPlayerOwnedProperties(playerIdx);
      if (!Array.isArray(owned) || owned.length === 0) return [];

      var state = engine.getState();
      var rank = getCpuRank(engine, playerIdx);
      var monopolies = (state && state.monopolies) || {};
      var targetDebt = typeof deficit === 'number'
        ? deficit
        : (state.players[playerIdx] && state.players[playerIdx].money < 0 ? Math.abs(state.players[playerIdx].money) : 0);

      // Sort least valuable / lowest ROI / non-monopoly first
      var sorted = owned.slice().sort(function (a, b) {
        var monoA = monopolies[a.stationId] === playerIdx ? 1 : 0;
        var monoB = monopolies[b.stationId] === playerIdx ? 1 : 0;
        if (rank >= 3 && monoA !== monoB) return monoA - monoB;
        var rateDiff = (a.rate || 0) - (b.rate || 0);
        if (Math.abs(rateDiff) > 0.001) return rateDiff;
        return (a.sellPrice || 0) - (b.sellPrice || 0);
      });

      var toSell = [];
      var covered = 0;
      for (var i = 0; i < sorted.length; i++) {
        if (covered >= targetDebt && targetDebt > 0) break;
        toSell.push(sorted[i].id);
        covered += (sorted[i].sellPrice || Math.max(100, Math.round(sorted[i].price * (sorted[i].level || 1) * 0.5)));
      }
      return toSell;
    }
  };

  AI.decideSpecialStationAction = function (engine, playerIdx, prompt) {
    if (!engine || !prompt) return { kind: prompt ? prompt.kind : 'noop' };
    var p = engine.state && engine.state.players ? engine.state.players[playerIdx] : null;
    if (!p) return { kind: prompt.kind };
    if (prompt.kind === 'bombiras_escape') {
      return { kind: 'bombiras_escape', doorIdx: Math.floor(Math.random() * 3) };
    }
    if (prompt.kind === 'heliport' && Array.isArray(prompt.targets) && prompt.targets.length > 0) {
      return { kind: 'heliport', targetNodeId: prompt.targets[0].nodeId };
    }
    if (prompt.kind === 'dubbing' && Array.isArray(p.cards) && p.cards.length > 0) {
      var byId = (global.Momo && global.Momo.ContentData && global.Momo.ContentData.CARDS_BY_ID) || {};
      var best = null;
      var bestRarity = -1;
      for (var i = 0; i < p.cards.length; i++) {
        var inst = p.cards[i];
        if (!inst) continue;
        var def = byId[inst.id] || inst;
        if (def.category === 'devil' || def.isDevil) continue;
        var rVal = typeof def.rarity === 'number' ? def.rarity : (def.rarity === 'S' ? 5 : (def.rarity === 'A' ? 4 : 3));
        if (rVal > bestRarity) {
          bestRarity = rVal;
          best = inst;
        }
      }
      return { kind: 'dubbing', cardUid: best ? best.uid : null };
    }
    if (prompt.kind === 'railway_ministry') {
      return { kind: 'railway_ministry', invest: !p.railInvested && p.money >= 75000 };
    }
    if (prompt.kind === 'card_bank') {
      return { kind: 'card_bank', action: 'skip' };
    }
    return { kind: prompt.kind };
  };

  AI.decideBombyQuizAnswer = function (quiz) {
    if (!quiz) return 0;
    if (Math.random() < 0.58 && typeof quiz.answerIdx === 'number') return quiz.answerIdx;
    return Math.floor(Math.random() * 3);
  };

  AI.decideShouldTakeover100x = function (engine, playerIdx, stationInfo) {
    if (!engine || !engine.canTakeover100x || !engine.canTakeover100x() || !stationInfo) return null;
    var p = engine.state.players[playerIdx];
    if (!p || p.money < 500000) return null;
    var props = stationInfo.properties || [];
    for (var i = 0; i < props.length; i++) {
      var pr = props[i];
      if (pr.ownerIdx >= 0 && pr.ownerIdx !== playerIdx && p.money >= pr.price * 120) {
        return pr.id;
      }
    }
    return null;
  };

  AI.chooseWarpCandidate = function (engine, playerIdx, candidates) {
    if (!Array.isArray(candidates) || candidates.length === 0) return null;
    var best = candidates[0];
    var bestDist = typeof best.distToGoal === 'number' ? best.distToGoal : 9999;
    for (var i = 1; i < candidates.length; i++) {
      var c = candidates[i];
      var d = typeof c.distToGoal === 'number' ? c.distToGoal : 9999;
      if (d < bestDist) {
        bestDist = d;
        best = c;
      }
    }
    return best ? (best.nodeId || best.id) : null;
  };

  AI.decideCardStationSell = function (engine, playerIdx) {
    var p = engine && engine.state && engine.state.players ? engine.state.players[playerIdx] : null;
    if (!p || !Array.isArray(p.cards) || p.cards.length === 0) return { sell: false };
    var maxCards = (global.Momo && global.Momo.Config && global.Momo.Config.MAX_CARDS) || 8;
    if (p.cards.length < maxCards && p.money >= 2000) return { sell: false };
    var byId = (global.Momo && global.Momo.ContentData && global.Momo.ContentData.CARDS_BY_ID) || {};
    var weakest = null;
    var lowestScore = Infinity;
    for (var i = 0; i < p.cards.length; i++) {
      var inst = p.cards[i];
      if (!inst) continue;
      var def = byId[inst.id] || inst;
      if (def.isDevil || def.category === 'devil' || def.unsellable || def.sellPrice === 0) continue;
      var sc = (def.rarity || 1) * 1000 + (def.price || 0);
      if (sc < lowestScore) {
        lowestScore = sc;
        weakest = inst;
      }
    }
    return weakest ? { sell: true, cardUid: weakest.uid } : { sell: false };
  };

  AI.decideActiveHero = function (engine, playerIdx) {
    var p = engine && engine.state && engine.state.players ? engine.state.players[playerIdx] : null;
    if (!p || !Array.isArray(p.heroes) || p.heroes.length === 0) return null;
    var byStation = (global.Momo && global.Momo.ContentData && global.Momo.ContentData.HEROES_BY_STATION) || {};
    var pref = ['kyoto', 'mito', 'kofu', 'osaka', 'sendai', 'nagoya', 'kagoshima', 'okayama'];
    for (var i = 0; i < pref.length; i++) {
      if (p.heroes.indexOf(pref[i]) !== -1) {
        var h = byStation[pref[i]];
        return (h && h.id) || pref[i];
      }
    }
    var first = byStation[p.heroes[0]];
    return (first && first.id) || p.heroes[0];
  };

  var _origDecideTurnAction = AI.decideTurnAction;
  AI.decideTurnAction = function (engine, playerIdx) {
    var st = engine && engine.state;
    var p = st && st.players ? st.players[playerIdx] : null;
    if (p && Array.isArray(p.cards)) {
      if (p.zone === 'bombiras') {
        for (var b = 0; b < p.cards.length; b++) {
          if (p.cards[b] && p.cards[b].id === 'bombiras_escape_card') {
            return { action: 'use_card', cardUid: p.cards[b].uid, targetPayload: {} };
          }
        }
        return { action: 'roll' };
      }
      if (p.zone === 'earth' && Math.random() < 0.72 && !(p.gyuhoTurns > 0)) {
        var priority = ['ginga_tetsudo', 'chou_zekkocho', 'buttobi_shuyu', 'bukken_tobi_shuyu'];
        for (var pr = 0; pr < priority.length; pr++) {
          for (var c = 0; c < p.cards.length; c++) {
            if (p.cards[c] && p.cards[c].id === priority[pr]) {
              if (priority[pr] === 'ginga_tetsudo' && st.bomby && st.bomby.holderIdx === playerIdx) continue;
              if (priority[pr] === 'chou_zekkocho' && p.buffs && p.buffs.chouZekkochoTurns > 0) continue;
              var tPayload = {};
              if (priority[pr] === 'bukken_tobi_shuyu' && typeof engine.getWarpCandidatesForCard === 'function') {
                var wCands = engine.getWarpCandidatesForCard('bukken_tobi_shuyu', playerIdx);
                var wPick = AI.chooseWarpCandidate(engine, playerIdx, wCands);
                if (wPick) tPayload.nodeId = wPick;
              }
              return { action: 'use_card', cardUid: p.cards[c].uid, targetPayload: tPayload };
            }
          }
        }
      }
    }
    return _origDecideTurnAction ? _origDecideTurnAction.call(AI, engine, playerIdx) : { action: 'roll' };
  };

  var _origChooseNextStep = AI.chooseNextStep;
  AI.chooseNextStep = function (engine, playerIdx, choices) {
    var p = engine && engine.state && engine.state.players ? engine.state.players[playerIdx] : null;
    var md = global.Momo && global.Momo.MapData;
    if (p && choices && choices.length > 0 && md && md.byId) {
      if (p.zone === 'galaxy') {
        var best = choices[0];
        var bestSeq = -1;
        for (var i = 0; i < choices.length; i++) {
          var cid = choices[i].nodeId || choices[i].id || choices[i];
          var cn = md.byId[cid];
          var gm = /^galaxy_(\d+)$/.exec(String(cid || ''));
          var cSeq = (cn && typeof cn.seq === 'number') ? cn.seq : (gm ? parseInt(gm[1], 10) : -1);
          if (cSeq > bestSeq) { bestSeq = cSeq; best = choices[i]; }
        }
        return best;
      }
      if (p.zone === 'bombiras') {
        var doors = ['bombiras_door_0', 'bombiras_door_1', 'bombiras_door_2'];
        var bestChoice = choices[0];
        var bestDoorDist = Infinity;
        for (var k = 0; k < choices.length; k++) {
          var bid = choices[k].nodeId || choices[k].id || choices[k];
          var bn = md.byId[bid];
          if (bn && bn.type === 'bombiras_escape') return choices[k];
          var minD = Infinity;
          for (var di = 0; di < doors.length; di++) {
            var d = engine.getShortestDistance ? engine.getShortestDistance(bid, doors[di]) : Infinity;
            if (typeof d === 'number' && d < minD) minD = d;
          }
          if (minD < bestDoorDist) {
            bestDoorDist = minD;
            bestChoice = choices[k];
          }
        }
        return bestChoice;
      }
    }
    return _origChooseNextStep ? _origChooseNextStep.call(AI, engine, playerIdx, choices) : (choices && choices[0]);
  };

  Momo.AI = AI;
})(window);
