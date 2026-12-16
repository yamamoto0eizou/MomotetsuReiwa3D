// Run with node scripts/test-online.mjs. This test never opens a network connection.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

function client() {
  const ctx = vm.createContext({ console, document: { addEventListener() {} }, clearTimeout, setTimeout });
  ctx.window = ctx;
  for (const file of ['config', 'map_data', 'cards_events_data', 'engine', 'main', 'finale']) {
    vm.runInContext(readFileSync(new URL('../js/' + file + '.js', import.meta.url), 'utf8'), ctx, { filename: file });
  }
  const random = vm.runInContext('Math', ctx);
  const normal = random.random;
  ctx.Momo.setRoll = value => { random.random = value == null ? normal : () => value; };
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
assert.notEqual(p.cards.at(-1).uid,'test-purchase');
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


{
  const settings = [
    ['angel',5,.12,'michael'],['michael',3,0,null],
    ['mini_devil',4,.15,'devil'],['devil',3,.08,'king_devil'],['king_devil',2,0,null]
  ];
  const s = engine.initNewGame({mode:'classic',isOnline:true,playerCount:2});
  const p = s.players[0];
  for(const [id,duration,chance,target] of settings) {
    const def=host.ContentData.CARDS_BY_ID[id];
    assert.equal(def.evolutionChance,chance);
    assert.equal(def.durationTurns,duration);
    assert.equal(def.evolvesTo,target);
    p.cards=[];
    const card=engine._giveCard(p,id,false,'テスト').card;
    assert.equal(card.turnsLeft,duration);
    host.setRoll(chance);
    for(let left=duration;left>0;left--) {
      if(left===1) host.setRoll(0);
      const cash=p.money, effects=engine._runPassiveCards(p);
      assert.equal(effects.length,1);
      assert.equal(effects[0].amount,p.money-cash);
      assert.equal(effects[0].amount>0,!def.isDevil);
      assert.equal(effects[0].evolution,undefined);
      assert.equal(p.cards.length,left===1 ? 0 : 1);
      if(left>1) assert.equal(card.turnsLeft,left-1);
      sync();
    }
    if(target) {
      host.setRoll(chance-.000001);
      const {card}=engine._giveCard(p,id,false,'テスト'), uid=card.uid;
      const trigger=engine._runPassiveCards(p);
      assert.equal(trigger.length,1);
      assert.equal(trigger[0].type,id);
      assert.equal(trigger[0].evolution.to,host.ContentData.CARDS_BY_ID[target].name);
      assert.equal(p.cards[0].uid,uid);
      assert.equal(card.id,target);
      assert.equal(card.turnsLeft,host.ContentData.CARDS_BY_ID[target].durationTurns);
      sync();
    }
  }
  host.setRoll(.8);
  p.cards=[];
  const angel=engine._giveCard(p,'angel',false).card;
  engine._runPassiveCards(p);
  assert.equal(engine.depositCardBank(0,angel.uid).ok,true);
  assert.equal(engine._runPassiveCards(p).length,0);
  sync();
  assert.equal(peer.getState().cardBank[0][0].turnsLeft,4);
  const legacy=JSON.parse(JSON.stringify(engine.exportState()));
  delete legacy.cardBank[0][0].turnsLeft;
  peer.importState(legacy);
  assert.equal(peer.getState().cardBank[0][0].turnsLeft,5);
  engine.withdrawCardBank(0,0);
  assert.equal(angel.turnsLeft,4);
  const michael=engine._giveCard(p,'michael',false).card;
  assert.equal(engine.sellCardAtStation(0,michael.uid).ok,false);
  const devil=engine._giveCard(p,'devil',false).card;
  assert.equal(engine.depositCardBank(0,devil.uid).ok,false);
  p.zekkochoTurns=1;
  const turn=engine.endTurn();
  assert.equal(turn.passiveResults.some(e=>e.type==='zekkocho_purge'),true);
  assert.equal(p.cards.some(c=>c.id==='devil'),false);
  assert.equal(angel.turnsLeft,3);
  sync();
  host.setRoll(null);
  p.cards=[];
  for(let i=0;i<engine._getMaxCards();i++)engine._giveCard(p,i===0?'buttobi':'king_devil',false);
  const report=engine._giveDevilCards(p,3,false);
  assert.ok(report.includes(host.ContentData.CARDS_BY_ID.buttobi.name));
  assert.ok(report.includes(host.ContentData.CARDS_BY_ID.mini_devil.name));
  const snapshot=hands(s);
  assert.match(engine._giveDevilCards(p,3,false),/変わらなかった/);
  assert.equal(hands(s),snapshot);
  sync();
  console.log('PASS exact durations, evolution thresholds, last turn, bank, save migration and full-hand events');
}
for (let n=2;n<=8;n++) {
  const rows=Array.from({length:n},(_,i)=>({idx:n-i-1}));
  const cuts=host.Finale.sequence(rows);
  assert.equal(cuts[0].at,0);
  assert.equal(cuts.at(-1).end,60);
  const gone=cuts.filter(s=>s.id==='out');
  assert.equal(gone.length,n-1);
  for(let i=0;i<cuts.length;i++){
    assert.ok(cuts[i].end>cuts[i].at);
    if(i) assert.ok(Math.abs(cuts[i-1].end-cuts[i].at)<1e-8);
  }
  gone.forEach((s,i)=>{assert.equal(s.actor,rows[n-1-i]);assert.equal(s.left,n-i);});
  assert.equal(cuts.at(-1).actor,rows[0]);
}
console.log('PASS contiguous 60-second finales and unique eliminations for 2–8 players');

{
  const st = engine.initNewGame({mode:'classic',playerCount:3});
  assert.equal(engine.getJikenboAwards().length,0);
  st.players[1].stats.goals=st.players[2].stats.goals=2;
  const awards=engine.getJikenboAwards();
  assert.equal(awards.length,1);
  assert.equal(awards[0].winner,st.players.slice(1).map(p=>p.name).join('・'));
  console.log('PASS zero records and shared awards');
}


{
  const s = engine.initNewGame({ mode:'battle3', playerCount:2, isOnline:true, startMoney:100000 });
  for (const phase of ['property','airport','station_modal','card_shop','selling']) {
    s.phase=phase;
    sync();
    assert.equal(peer.getState().phase,phase);
  }
  const p=s.players[0];
  const discount=engine._giveCard(p,'gold',false,'テスト').card;
  const next=engine.getStationInfo('tokyo').properties[0];
  const purchase=action('buy_prop',{propId:next.id});
  const oldMoney=p.money;
  await runModal({modal:'property',nodeId:'tokyo'},[purchase,purchase]);
  assert.equal(p.money,oldMoney-Math.round(next.price*.1));
  assert.ok(!p.cards.some(c=>c.uid===discount.uid));
  assert.equal(s.propertyOwners[next.id].ownerIdx,0);
  const accepted=sent.filter(e=>e.meta.bulkSeq===purchase.action.actionSeq);
  assert.equal(accepted.length,1);
  assert.equal(accepted[0].meta.bulkResult.ok,true);
  assert.equal(accepted[0].state.players[0].money,p.money);
  assert.equal(hands(accepted[0].state),hands(peer.getState()));
  const beforeSale=p.money;
  await runModal({modal:'card_shop'},[action('sell_prop',{propId:next.id})]);
  assert.equal(beforeSale,p.money);
  await runModal({modal:'selling'},[action('sell_prop',{propId:next.id})]);
  assert.ok(p.money>beforeSale);
  assert.equal(p.money,peer.getState().players[0].money);
  console.log('PASS station phases, single authoritative discounted purchase, replay, sale and balances');
}
{
  const a=guest.App,oldUI=guest.UI;
  a.engine=peer;
  a._localSlotIdx=0;
  a._guestOptimisticQueue=[];
  let redraws=0;
  const speed=[];
  a.renderer={animateTrainStep:async (...args)=>speed.push(args[4].speedScale),setCameraFocus:()=>{}};
  a._refreshGuestTurnUI=()=>{redraws++};
  guest.UI={isCutinOpen:()=>false,updateHUD:()=>{},setTurnControlMode:()=>{}};
  const s=peer.getState();
  s.phase='moving';
  const step={type:'TRAIN_STEP',playerIdx:0,fromNodeId:'tokyo',toNodeId:'ginza',remainingSteps:2,pathBusy:true,speedScale:.3};
  await a._handleGuestGameEvent(step,0);
  await a._handleGuestGameEvent({...step,fromNodeId:'ginza',toNodeId:'shinagawa',remainingSteps:1},2);
  assert.equal(redraws,0);
  assert.equal(speed[0],.3);
  assert.ok(speed[1]<.3);
  assert.equal(s.players[0].nodeId,'shinagawa');
  await a._handleGuestGameEvent({...step,fromNodeId:'shinagawa',toNodeId:'ginza',speedScale:undefined,pathBusy:false},0);
  assert.equal(redraws,1);
  assert.equal(speed[2],1);
  guest.UI=oldUI;
  console.log('PASS guest route timing, catch-up, intermediate steps and older host compatibility');
}

{
  const landing = JSON.parse(JSON.stringify(engine.exportState()));
  landing.phase='moving';
  landing.pendingSteps=0;
  landing.stepHistory=[{fromNodeId:'tokyo',toNodeId:'ginza'}];
  peer.importState(landing,{liveSync:true});
  assert.equal(peer.getState().phase,'moving');
  assert.equal(peer.getState().stepHistory.length,1);
  peer.importState(landing);
  assert.equal(peer.getState().phase,'idle');
  assert.equal(peer.getState().stepHistory.length,0);
  console.log('PASS landing step synchronization and independent offline recovery');
}
