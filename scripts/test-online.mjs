// Run with node scripts/test-online.mjs. This test never opens a network connection.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

function client() {
  const ctx = vm.createContext({ console, document: { addEventListener() {} }, clearTimeout, setTimeout });
  ctx.window = ctx;
  for (const file of ['config', 'map_data', 'cards_events_data', 'engine', 'main']) {
    vm.runInContext(readFileSync(new URL('../js/' + file + '.js', import.meta.url), 'utf8'), ctx, { filename: file });
  }
  return ctx.Momo;
}
const host = client();
const guest = client();
const engine = new host.Engine();
const peer = new guest.Engine();
const hands = state => JSON.stringify(state.players.map(p => p.cards));
const sync = () => {
  const snap = JSON.parse(JSON.stringify(engine.exportState()));
  peer.importState(snap);
  assert.equal(hands(peer.getState()), hands(snap));
};
for (const mode of ['classic', 'battle3']) {
  for (let n = 2; n <= 8; n++) {
    for (const startMoney of [1000, 10000, 1000000]) {
      const state = engine.initNewGame({ mode, playerCount: n, startMoney, shuffleOrder: true, isOnline: true });
      const ids = new Set();
      for (const p of state.players) {
        assert.equal(p.cards.map(c => c.id).join(','), 'kyuko_shuyu,buttobi');
        assert.equal(p.money, startMoney);
        assert.equal(engine.checkHermitMilestone(p.idx), null);
        for (const c of p.cards) {
          assert.equal(c.source, '初期配布');
          assert.equal(c.usesLeft, host.ContentData.CARDS_BY_ID[c.id].uses || 1);
          ids.add(c.uid);
        }
      }
      assert.equal(ids.size, n * 2);
      sync();
      state.players[0].cards.pop();
      sync();
      assert.equal(peer.getState().players[0].cards.length, 1);
    }
  }
}
console.log('PASS 42 deals, shuffled seats, starting bonuses and resume');
const state = engine.initNewGame({ mode: 'battle3', isOnline: true, startMoney: 1000000, players: [{isHuman:true}, {isHuman:true}] });
const p = state.players[0];
const draw = engine._buildCardRoulette('nice_card', { playerIdx: 0 });
assert.equal(engine.applyRouletteResult(1, draw, 0).ok, false);
const resend = JSON.parse(JSON.stringify(draw));
engine.applyRouletteResult(0, draw, 1);
engine.applyRouletteResult(0, resend, 1);
assert.equal(p.cards.length, 3);
assert.equal(p.cards[2].id, draw.items[1].id);
assert.equal(p.cards[2].source, 'ナイスカード駅');
sync();
console.log('PASS card draw ownership and replay');
const app = host.App;
app.engine = engine;
app._onlineMode = app._isOnlineHost = true;
app._syncVisuals = () => {};
const sent = [];
app.netAdapter = {
  getLobbyInfo: () => ({members:[{slotIdx:0, connected:true}]}),
  broadcastEvent: event => sent.push(JSON.parse(JSON.stringify(event)))
};
let seq = 0;
const action = (type, arg={}) => ({fromSlotIdx:0,action:{type, actionSeq:++seq, turnEpoch:'1:4:1:0', ...arg}});
async function runModal(meta, events) {
  const queue = [...events, action('finish_modal')];
  app._waitNextNetAction = async () => queue.shift();
  await app._waitRemoteStopModal(app._gameToken, 0, meta);
  sync();
}
const buy = () => action('buy_card', {cardId:'buttobi', cardUid:'test-purchase'});
const shop = {modal:'card_shop',shopCards:[{id:'buttobi'}]};
const before = p.money;
await runModal({modal:'property'}, [buy()]);
await runModal(shop, [action('buy_card', {cardId:'kyuko_shuyu'})]);
assert.equal(p.money, before);
assert.equal(p.cards.length, 3);
const order = buy();
await runModal(shop, [order, order, buy()]);
assert.equal(p.money, before-host.ContentData.CARDS_BY_ID.buttobi.price);
assert.equal(p.cards.length, 4);
assert.equal(sent.filter(e => e.meta.event==='action_rejected').length, 3);
assert.equal(hands(sent.at(-1).state), hands(peer.getState()));
const first = p.cards[0].uid;
const second = p.cards[1].uid;
await runModal({modal:'card_bank'}, [
  action('card_bank_dep',{cardUid:first}),action('card_bank_dep',{cardUid:second}),
  action('card_bank_wdr',{bankIdx:0,cardUid:first}),action('card_bank_wdr',{bankIdx:0,cardUid:first})
]);
assert.equal(p.cards.at(-1).uid, first);
assert.equal(state.cardBank[0][0].uid, second);
assert.equal(engine.withdrawCardBank(0,undefined).ok,false);
console.log('PASS host shop inventory, repeated purchase and bank identity');
engine._giveCard(p,'gold',false,'テスト');
const properties = engine.getStationInfo('tokyo').properties;
const ids = [properties[1].id,properties[0].id];
const prior = hands(state);
const quote = engine.getBulkBuyQuote(0,'tokyo',ids);
assert.equal(hands(state), prior);
assert.equal(quote.totalCost, Math.round(properties[1].price*.1)+properties[0].price);
assert.equal(engine.buyPropertiesBulk(0,'tokyo',ids).totalPaid, quote.totalCost);
assert.equal(quote.totalEstIncome, properties[1].annualIncome+properties[0].annualIncome);
sync();
console.log('PASS one-use discounts, actual payment and annual income');

for (const year of [1, 2, 3, 4, 10, 100]) {
  for (const mode of ['classic', 'battle3']) {
    const st = engine.initNewGame({ mode, playerCount: 2, years: 100 });
    st.currentYear = year;
    const picked = engine._pickNewGoal('tokyo');
    const expected = (40000 + 2000 * (year - 1)) * (picked.isDoubleGoal ? 2 : 1);
    assert.equal(picked.bonus, expected);
    st.goalNodeId = picked.nodeId;
    st.goalBonus = expected;
    const player = engine.getCurrentPlayer();
    const money = player.money;
    player.nodeId = picked.nodeId;
    const { goalEvent: arrival, hermitEvent } = engine.resolveStopOnNode();
    assert.equal(arrival.bonus, expected);
    assert.equal(player.money - money, expected + (hermitEvent?.cash || 0));
  }
}
for (const [station, amount] of [['tokyo', 30000], ['honolulu', 64000]]) {
  engine.initNewGame({ mode: 'classic', playerCount: 2 });
  const old = engine.exportState();
  old.currentYear = 4;
  old.goalNodeId = station;
  old.goalBonus = amount;
  delete old.goalBonusVersion;
  engine.importState(old);
  engine.importState(engine.exportState());
  assert.equal(engine.goalBonus, amount + (station === 'honolulu' ? 20000 : 10000));
}
console.log('PASS goal awards, cash, Honolulu and one-time save migration');


// Every special action must resolve once on the host, including an empty inventory and debt.
{
  const forms = host.ContentData.BOMBIES;
  let tested = 0;
  for (const form of ['normal', 'mini', 'pokon', 'big', 'king', 'destroy']) {
    const actions = forms[form].actions;
    for (const action of actions.filter(a => a.effect || a.id === 'sneeze_blow')) {
      forms[form].actions = [action];
      for (const rich of [true, false]) {
        const s = engine.initNewGame({ mode:'classic', isOnline:true, playerCount:3 });
        const actor = s.players[0];
        s.bomby.holderIdx = 0;
        s.bomby.form = form;
        s.goalNodeId = 'osaka';
        actor.nodeId = 'tokyo';
        actor.money = rich ? 42200 : -2000;
        const oldCash = actor.money;
        if (!rich) actor.cards = [];
        if (rich) {
          const shops = host.MapData.nodes.find(n=>n.type==='property' && n.properties.length > 3 && n.id==='tokyo').properties;
          for (const shop of shops.slice(0,3)) s.propertyOwners[shop.id] = { ownerIdx:0, level:1 };
          engine._recomputeMonopoliesAndOwnership();
          assert.equal(actor.properties.length, 3);
        }
        const result = engine._runBombyEndTurn(actor, null);
        assert.equal(result.actionId,action.id);
        assert.ok(result.text && !/undefined|NaN/.test(result.text), action.id);
        assert.equal(actor.stats.bombyDamage || 0, result.amountLost, action.id);
        assert.ok(Number.isFinite(actor.money) && result.amountLost >= 0);
        if (action.id !== 'big_mortgage' || !rich) assert.equal(oldCash - actor.money,result.amountLost,action.id);
        if (action.effect === 'wind' || action.id === 'sneeze_blow') {
          assert.equal(result.effect,'wind',action.id);
          const dest = host.MapData.nodes.find(n=>n.id === actor.nodeId);
          assert.equal(dest.name,result.destination);
          assert.equal(dest.type,'property');
          assert.ok(!['osaka','tokyo'].includes(dest.id));
          if(action.id==='pokon_headwind') {
            const d = engine.getDistances('osaka');
            assert.ok(d[dest.id]>d.tokyo);
          }
        }
        if (rich && action.effect === 'houses') assert.equal(actor.properties.length, action.id === 'destroy_block' ? 0 : 2);
        if (rich && action.id === 'king_last_ride') assert.ok(actor.cards.every(c=>c.usesLeft === 1));
        if (rich && action.id === 'destroy_fuel') assert.equal(actor.cards.length, 1);
        if (action.id === 'big_weight') assert.equal(actor.gyuhoTurns,1);
        sync();
        assert.equal(peer.getState().players[0].money, actor.money);
        assert.equal(peer.getState().players[0].nodeId, actor.nodeId);
        assert.equal(JSON.stringify(peer.getState().propertyOwners), JSON.stringify(s.propertyOwners));
        tested++;
      }
    }
    forms[form].actions = actions;
  }
  assert.equal(tested,38);
  console.log('PASS',tested,'host/guest checks for 18 new pranks and sneeze');
}

{
  const s = engine.initNewGame({ mode:'battle3', isOnline:true, playerCount:2 });
  const p = s.players[0];
  s.bomby.holderIdx = 0;
  s.bomby.form = 'normal';
  const def = host.ContentData.BOMBIES.normal;
  const original = def.actions;
  def.actions = original.filter(a=>a.id==='sneeze_blow');
  for (const zone of ['galaxy','bombiras']) {
    p.zone = zone;
    const before = p.nodeId;
    assert.equal(engine._runBombyEndTurn(p,null).effect,'');
    assert.equal(p.nodeId,before);
    assert.equal(p.zone,zone);
  }
  p.zone = 'earth';
  def.actions = original.filter(a=>['sneeze_blow','over_baggage'].includes(a.id));
  for (const id of ['over_baggage','sneeze_blow','over_baggage']) {
    assert.equal(engine._runBombyEndTurn(p,null).actionId,id);
  }
  def.actions = original;
  console.log('PASS special zones and prevention of consecutive repeats');
}
