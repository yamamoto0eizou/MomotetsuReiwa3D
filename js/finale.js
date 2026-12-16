// The last express. Both the HUD and the miniature railway read the same 60 s clock.
(function (Momo) {
  'use strict';
  var money = Momo.Util.formatMoney;
  var color = function (r) { return Momo.Config.PLAYER_COLORS[r.idx] || Momo.Config.PLAYER_COLORS[0]; };
  var clamp = function (x) { return Math.max(0, Math.min(1, x)); };
  var ease = function (x) { x = clamp(x); return x * x * (3 - 2 * x); };

  function sequence(ranks) {
    var list = [], at = 0;
    var n = ranks.length, lanes = ranks.slice().sort(function (a, b) { return a.idx - b.idx; });
    function shot(end, id, actor, left, label) {
      list.push({ id: id, actor: actor, left: left || n, label: label, at: at, end: end });
      at = end;
    }
    shot(3.2, 'panorama');
    shot(5.8, 'engines');
    shot(8, 'rush');
    // Use spare time in short fields for a tour of the companies, in seat order.
    var heats = Math.max(0, n - 1);
    var start = 47 - heats * [0, 0, 9, 8.5, 8, 6.5, 6.2, 5.6, 5.2][n];
    if (n <= 5) {
      var facts = n <= 2 ? ['property', 'income', 'cash'] : n === 3 ? ['property', 'income'] : ['property'];
      var step = (start - 8) / (facts.length * n + (n <= 2 ? 1 : 0));
      facts.forEach(function (fact, i) {
        lanes.forEach(function (r) { shot(at + step, 'profile', r, n, fact); });
        if (n <= 2 && i === 0) shot(at + step, 'bridge');
      });
    } else {
      if (start > 14) shot(11.6, 'bridge');
      shot(start, 'pack');
    }
    at = start;
    for (var k = n; k > 1; k--) {
      var end = start + (n - k + 1) * (47 - start) / heats;
      var span = end - at, r = ranks[k - 1];
      shot(at + span * .24, 'chase', r, k);
      shot(at + span * .21, 'brake', r, k);
      shot(end, 'out', r, k);
    }
    shot(49.3, 'sprint', ranks[0], 1);
    shot(51.6, 'tape', ranks[0], 1);
    shot(54.9, 'rise', ranks[0], 1);
    shot(57.6, 'cup', ranks[0], 1);
    shot(60, 'victory', ranks[0], 1);
    return list;
  }

  function play(ui, rankings, state, screen, reveal) {
    if (ui._ceremony) ui._ceremony.close();
    var ranks = rankings.slice(), order = ranks.slice().sort(function (a,b) { return a.idx - b.idx; });
    var years = state.totalYears || 3;
    var plan = sequence(ranks);
    var app = document.getElementById('app'), btn = document.getElementById('btn-gameover-title');
    var root = document.createElement('div');
    root.className = 'cine-overlay last-express';
    root.setAttribute('aria-label', '最終結果発表');
    root.innerHTML = '<div class="le-shade"></div><div class="le-streaks"></div>' +
      '<div class="le-header"><div class="le-logo">最終決戦</div><div class="le-lineup"></div></div>' +
      '<div class="le-pin"></div><div class="le-copy" aria-live="polite"></div>' +
      '<div class="le-clock"><i></i><b></b></div>';
    var rack = root.querySelector('.le-lineup'), info = root.querySelector('.le-copy');
    var pin = root.querySelector('.le-pin'), rail = root.querySelector('.le-clock i'), time = root.querySelector('.le-clock b');
    var clock = { ranks: ranks, lanes: order, reduced: window.matchMedia('(prefers-reduced-motion: reduce)').matches, pin: pin, t: 0 };
    function item(parent, tag, text) {
      var el = document.createElement(tag);
      el.textContent = text;
      parent.appendChild(el);
      return el;
    }
    var chips = order.map(function (r) {
      var chip = item(rack, 'div', '');
      chip.style.setProperty('--train', color(r).hex);
      item(chip, 'b', (r.idx + 1) + 'P');
      item(chip, 'span', r.name);
      item(chip, 'em', '');
      return chip;
    });
    rack.style.setProperty('--count', order.length);
    if (order.length > 4) rack.classList.add('le-many');
    var last = null;
    function cut(s) {
      var id = s.id, r = id === 'chase' ? null : s.actor, winner = s.at >= 49.3, out = id === 'out', atRisk = id === 'brake';
      var remaining = s.left - (out ? 1 : 0);
      root.dataset.cut = id;
      var tint = r ? color(r).hex : '#ffb718';
      root.style.setProperty('--train', tint);
      root.classList.toggle('le-gold', winner);
      root.classList.toggle('le-danger', out || atRisk);
      root.querySelector('.le-logo').textContent = winner ? '優勝決定' : s.at < 8 ? '最終決戦' : '残り ' + remaining + ' 社';
      chips.forEach(function (chip, j) {
        var row = order[j], rank = ranks.indexOf(row) + 1;
        var lost = rank > remaining;
        chip.className = lost ? 'le-lost' : row === r ? 'le-active' : '';
        if (row === r && out) chip.classList.add('le-just-out');
        chip.lastChild.textContent = lost || winner ? rank + '位' : '';
      });
      pin.style.visibility = 'hidden';
      if (r) pin.textContent = (r.idx + 1) + 'P';
      // Keep the winning caption in place across the last two camera cuts.
      if ((id === 'cup' || id === 'victory') && last && last.at >= 51.6) return;
      var headline, sub, title, badge = '';
      if (id === 'panorama') {
        headline = years + '年間の旅、完結。'; title = '最終結果発表'; sub = '総資産で決まる、最後の大勝負！';
      } else if (id === 'engines' || id === 'rush') {
        headline = '全 ' + order.length + ' 社が集結'; title = id === 'engines' ? '出発進行！' : '栄冠は誰の手に？';
      } else if (id === 'profile') {
        headline = {property: '物件資産', income: '年間収益', cash: '持ち金'}[s.label];
        title = r.name + '社長';
        badge = (r.idx + 1) + 'P';
        sub = s.label === 'income' ? money(r.annualIncome) + ' ／ 独占 ' + r.monopolyCount + '駅' :
          s.label === 'cash' ? money(r.money) : r.propertyCount + '件 ／ ' + money(r.propertyValue);
      } else if (id === 'bridge' || id === 'pack') {
        headline = '持ち金 ＋ 物件資産'; title = '総資産を集計中！'; sub = '総資産が同じなら、持ち金で勝負！';
      } else if (id === 'chase') {
        headline = '第 ' + s.left + ' 位 発表'; title = s.left === 2 ? '最後の一騎打ち！' : 'ここで止まるのは…';
      } else if (atRisk) {
        headline = '急ブレーキ！'; title = r.name + '社長'; badge = (r.idx + 1) + 'P';
      } else if (out) {
        headline = '第 ' + s.left + ' 位'; title = r.name + '社長'; badge = (r.idx + 1) + 'P';
        var upper = ranks[s.left-2], gap = upper.totalAssets - r.totalAssets;
        sub = '総資産 ' + money(r.totalAssets);
        if (gap > 0) sub += '　上位と ' + money(gap) + ' 差';
        else sub += upper.money > r.money ? '　持ち金で決着' : '　同額・席順で決着';
      } else if (id === 'sprint') {
        headline = '最後の一社'; title = 'ゴールへ一直線！';
      } else {
        headline = id === 'tape' ? 'ゴール！' : '総合優勝';
        title = r.name + '社長'; badge = (r.idx + 1) + 'P';
        sub = '総資産 ' + money(r.totalAssets);
      }
      var body = document.createElement('div');
      item(body,'strong', headline);
      var h = item(body,'div','');
      if (badge) item(h,'i',badge);
      var name = item(h,'b',title);
      if (title.length > 11) name.className = 'le-long';
      if (sub) item(body,'p',sub);
      if (out || s.at >= 51.6) item(body,'aside', out ? '脱落' : '1位');
      info.replaceChildren(body);
    }

    screen.inert = true;
    btn.disabled = true;
    app.classList.add('cine-playing');
    screen.classList.add('cine-covered');
    app.appendChild(root);
    var start = performance.now(), index = 0, raf, timer, ended = false;
    function close() {
      if (ended) return;
      ended = true;
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      root.remove();
      ui._dismissEventStage(root);
      screen.classList.remove('cine-covered');
      app.classList.remove('cine-playing');
      screen.inert = false;
      btn.disabled = false;
      if (ui._ceremony === control) ui._ceremony = null;
      ui._notifyOverlayHidden();
    }
    function tick() {
      if (ended) return;
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      var t = clock.t = (performance.now() - start) / 1000;
      if (t >= 60) { close(); reveal(); return; }
      while (index + 1 < plan.length && t >= plan[index].end) index++;
      var s = clock.shot = plan[index];
      clock.u = clamp((t - s.at) / (s.end - s.at));
      if (s !== last) { cut(s); last = s; }
      rail.style.transform = 'scaleX(' + (t / 60) + ')';
      var seconds = Math.ceil(60 - t);
      if (seconds !== clock.seconds) {
        time.textContent = seconds === 60 ? '1:00' : '0:' + ('0' + seconds).slice(-2);
        clock.seconds = seconds;
      }
      raf = requestAnimationFrame(tick);
      timer = setTimeout(tick, 120);
    }
    var control = ui._ceremony = { kind: 'finale', ready: false, close: close };
    tick();
    Momo.EventStage.show(root, 'finale', { duration: 60, actorIdx: ranks[0].idx, clock: clock }, 5);
  }



  function railway(ctx) {
    var T = window.THREE, scene = ctx.scene, clock = ctx.clock, prop = ctx.prop;
    var batch = ctx.instances, own = ctx.owned, lanes = clock.lanes, n = lanes.length;
    var pitch = 2.2, edge = n * pitch / 2, seed = 139;
    function rand() { seed = seed * 16807 % 2147483647; return seed / 2147483647; }
    function group(parent) { var g = new T.Group(); (parent || scene).add(g); return g; }
    function put(g, mesh) { g.add(mesh); return mesh; }
    function box(c,x,y,z,w,h,d,parent,lit) { return prop('box',c,x,y,z,w,h,d,parent,lit); }
    var PI = Math.PI, gold = 0xffbf31, light = 0xfffaab;
    var world = group(), podium = group();
    scene.fog = new T.FogExp2(0x635188, .024);
    scene.add(new T.HemisphereLight(0xfff2fb,0x677bc9,.68));
    var key = new T.DirectionalLight(0xfff2cb,.89);
    key.position.set(-4,6,5); scene.add(key);
    var rim = new T.DirectionalLight(0xf88cc5,.57);
    rim.position.set(3,5,-5); scene.add(rim);

    // Dusk over the bay. The horizon and the water share a painted light gradient.
    var sky = document.createElement('canvas'); sky.width = 16; sky.height = 512;
    var brush = sky.getContext('2d'), wash = brush.createLinearGradient(0,0,0,512);
    [[0,'#080d30'],[.34,'#182564'],[.45,'#815aba'],[.485,'#ff9081'],[.501,'#ffcf87'],[.55,'#424889'],[1,'#131735']].forEach(function (stop) {
      wash.addColorStop(stop[0], stop[1]);
    });
    brush.fillStyle = wash; brush.fillRect(0,0,16,512);
    var map = own(new T.CanvasTexture(sky));
    if (T.SRGBColorSpace) map.colorSpace = T.SRGBColorSpace;
    var skyDome = new T.Mesh(own(new T.SphereGeometry(90,48,48)),own(new T.MeshBasicMaterial({map:map,side:T.BackSide,fog:false})));
    scene.add(skyDome);
    prop('ball',0xfff0bc,-12,8,-45,4,4,4,scene,true,{fog:false});
    box(0x293c7d,0,-3.52,0,140,.2,140,scene,true);
    var stars = [], towers = [], hues = [], windows = [], bulbs = [], glitter = [];
    for (var k = 0; k < 260; k++) {
      var a = rand() * PI * 2, sz = .018 + rand() * .05;
      stars.push([42*Math.cos(a),5+rand()*25,42*Math.sin(a),sz,sz,sz]);
      glitter.push([(rand()-.5)*70,-3.39,(rand()-.5)*65,.3+rand()*2,.025,.05]);
    }
    batch('ball',0xfef5ce,stars,true);
    batch('box',0x8376ad,glitter,true);
    for (var i=0;i<96;i++) {
      var theta = i * 2 * PI / 96, radius = edge + 15 + rand()*10;
      var x = radius*Math.cos(theta), z = radius*Math.sin(theta), h = 3.1 + rand()*5.7;
      if (Math.abs(x) < edge + 1 && z < 0) continue;
      towers.push([x,h/2-3.4,z,1.95,h,1.72,-theta]);
      hues.push([0x232459,0x353e76,0x433572,0x585889][i%4]);
      for (var j=0;j<12;j++) {
        var y = h-3.74 - .5*Math.floor(j/2);
        if(y < -3.1 || rand()<.19) continue;
        var shift = j%2===0 ? .39 : -.39;
        windows.push([x-Math.cos(theta)+shift*Math.sin(theta),y,z-Math.sin(theta)-shift*Math.cos(theta),.04,.17,.52,-theta]);
        bulbs.push([0xffcf69,0xf5b0b3,0x9ddffa][j%3]);
      }
    }
    batch('box',0xffffff,towers,false,hues); batch('box',0xffffff,windows,true,bulbs);

    // Track, retaining wall, trestles, sleepers and runway lights scroll in whole 8 m sections.
    var moving = group(world), posts = group(moving), ties = [], steel = [], leds = [], colors = [], girders = [], poles = [];
    box(0x313456,0,-.35,0,2*edge+.6,.55,100,world);
    var cars = lanes.map(function (r, idx) {
      var cx = (idx-(n-1)/2)*pitch;
      var body = group(world);
      var loco = ctx.train(r.idx,0,.13,0,3);
      if (loco) { body.add(loco); loco.rotation.y = 0; }
      else {
        box(color(r).hexNum,0,.8,0,1.3,1.24,2.76,body);
        box(0x242448,0,1,.94,1.36,.52,.93,body);
      }
      for (var side=-1;side<=1;side+=2) {
        steel.push([cx+side*.45,.06,0,.105,.13,98]);
        box(color(r).hexNum,cx+side*.92,0,0,.095,.09,98,world,true);
      }
      for (var t=-40;t<=32;t+=.5) {
        ties.push([cx,-.01,t,1.51,.105,.21]);
        if (t%2===0) {
          leds.push([cx-.92,.047,t,.107,.04,.58]);
          colors.push(0xffffff);
        }
      }
      body.position.x = cx;
      var shadow = prop('cylinder',0x151230,0,.134,0,.86,.015,1.49,body,true,{transparent:true,opacity:.43,depthWrite:false});
      shadow.renderOrder=1;
      var beacon = prop('ring',0xff321e,0,.08,0,1,.77,1,body,true);
      beacon.rotation.x = PI/2;
      var lamp = new T.PointLight(0xff4128,2.2,4);
      lamp.position.set(0,1,1.3); body.add(lamp);
      return {obj:body,rank:clock.ranks.indexOf(r)+1,x:cx,beacon:beacon,lamp:lamp};
    });
    for (var b=-40;b<=32;b+=4) {
      for (var sign=-1;sign<=1;sign+=2) {
        var sideX = (edge+.31)*sign;
        girders.push([sideX,-1.75,b,.45,3.6,.45],[sideX,-1.5,b+2,.27,4.9,.26,0,0,PI*.3]);
        poles.push([sideX,.65,b,.13,1.42,.13]);
        poles.push([sideX,1.39,b,.23,.43,.23]);
      }
    }
    put(world,batch('box',0xbecbe5,steel));
    put(moving,batch('box',0x735469,ties));
    put(moving,batch('box',0xb75256,girders));
    put(posts,batch('box',0x3a3056,poles.filter(function (_,i) {return !(i%2);})));
    put(posts,batch('box',0xffec8d,poles.filter(function (_,i) {return i%2;}),true));
    put(moving,batch('box',0xffffff,leds,true,colors));
    // Golden finish arch and a split ribbon.
    var gate = group(world), tape = [];
    var winningX = cars[lanes.indexOf(clock.ranks[0])].x;
    [-1,1].forEach(function (sign) {
      var x = (edge+.9)*sign;
      box(gold,x,2.5,0,.38,5,.36,gate);
      box(light,x,2.5,.19,.12,4.7,.04,gate,true);
      var ribbon = group(gate); ribbon.position.set(x,1.05,0);
      var length = x-winningX;
      box(0xff3436,-length/2,0,0,Math.abs(length),.28,.055,ribbon,true);
      box(0xfff4d2,-length/2,.06,.03,Math.abs(length),.035,.02,ribbon,true);
      tape.push(ribbon);
    });
    box(gold,0,4.92,0,edge*2+2,.5,.39,gate);
    var checks = [];
    for (var q=-edge;q<edge;q+=.42) checks.push([q,4.98,.22,.21,.21,.04],[q+.21,4.77,.22,.21,.21,.04]);
    put(gate,batch('box',0x272149,checks,true));

    var sparks = [], smoke = [];
    for (var p=0;p<32;p++) sparks.push(prop('ball',p%2===0?0xff7e23:0xffed83,0,0,0,.04,.04,.16,world,true));
    for (var f=0;f<18;f++) smoke.push(prop('ball',f%3===0?0xe1d7eb:0xffefdd,0,0,0,.14,.14,.14,world));

    // A turned metal trophy, loop handles, fluted base and a rotating display turntable.
    var lift = group(podium), cup = group(lift);
    function disc(parent,c,y,r,h) { return prop('cylinder',c,0,y,0,r,h,r,parent); }
    disc(lift,0xa92842,-.73,4.4,1.24);
    disc(lift,gold,-.25,4.48,.13);
    disc(lift,0xffe296,-.08,4.3,.17);
    disc(lift,0x9d152c,.01,4,.08);
    var heroShadow=prop('cylinder',0x51142e,-1.05,.058,.05,1.15,.01,2.05,lift,true,{transparent:true,opacity:.44,depthWrite:false});
    heroShadow.rotation.y=.62;
    prop('cylinder',0x51142e,1.48,.059,.82,.89,.01,.86,lift,true,{transparent:true,opacity:.44,depthWrite:false});
    var hero = ctx.train(clock.ranks[0].idx,-1.05,.06,.05,4);
    if (hero) { lift.add(hero); hero.rotation.y = .62; }
    cup.position.set(1.48,.09,.82);
    disc(cup,0x232342,.14,.76,.28); disc(cup,gold,.31,.68,.09);
    var profile = [[.56,.37],[.45,.48],[.2,.58],[.15,.96],[.28,1.1],[.62,1.28],[.88,1.6],[.98,2.26],[1,2.38],[.91,2.38],[.77,1.66],[.42,1.44],[0,1.43]];
    prop(own(new T.LatheGeometry(profile.map(function (pt) {return new T.Vector2(pt[0],pt[1]);}),48)),gold,0,0,0,1,1,1,cup,false,{roughness:.16,metalness:.32,side:T.DoubleSide});
    [-1,1].forEach(function (sign) { prop('ring',gold,sign*.93,1.84,0,.41,.49,.68,cup); });
    prop('ring',light,0,2.35,0,1,1,.51,cup,true).rotation.x=PI/2;
    var star = new T.Shape();
    for (var y=0;y<10;y++) {
      var angle = PI/2 + y*PI/5, rr = y%2===0 ? .33 : .16;
      star[y?'lineTo':'moveTo'](rr*Math.cos(angle),rr*Math.sin(angle));
    }
    star.closePath();
    prop(own(new T.ExtrudeGeometry(star,{depth:.06,bevelSize:.025,bevelThickness:.025,bevelSegments:2})),0xfff7bd,0,1.87,.93,1,1,1,cup,true);

    // GPU batches keep the firework trails and confetti independent of frame rate.
    var bursts = [];
    for (var j=0;j<6;j++) {
      var rays = [];
      for (var ray=0;ray<46;ray++) {
        var ang = ray*PI/23, len=.65+rand()*.45;
        rays.push([len*Math.cos(ang),len*Math.sin(ang),rand()*.22,.072,.017,.017,0,ang]);
      }
      var m=put(podium,batch('box',[0xffad47,0xff71a1,0xfffcaa,0x81feea][j%4],rays,true));
      bursts.push(m);
    }
    var paper = [], tints = [];
    for (var u=0;u<240;u++) {
      paper.push([(rand()-.5)*18,rand()*16,-8+rand()*10,.085,.18,.03,rand()*PI,rand()*PI,rand()*PI]);
      tints.push([0xffef62,0xff4080,0xff9b11,0x8fffe8,0xffefbf][u%5]);
    }
    var rain = put(podium,batch('box',0xffffff,paper,true,tints));
    var pin = clock.pin, point = new T.Vector3(), to = new T.Vector3();
    function camera(cam, unused, progress, aspect) {
      var s=clock.shot, id=s.id, still=clock.reduced, t=still?s.at+.36:clock.t, u=still?.55:clock.u;
      var focus=cars[lanes.indexOf(s.actor)] || cars[0];
      var brake=id==='brake', out=id==='out', profile=id==='profile', sprint=id==='sprint', finish=id==='tape';
      world.visible = s.at < 51.6;
      podium.visible = !world.visible;
      moving.position.z = t*10%8;
      posts.scale.y = s.actor && id !== 'chase' ? .11 : .83;
      var position = brake ? ease(u) : out ? 1 : 0;
      cars.forEach(function (c,i) {
        var lost=c.rank>s.left, lead=c===focus && (profile||brake||out||sprint||finish);
        c.obj.visible=!lost;
        c.obj.position.z = lead ? 3.4 - 4.2*position : .75*Math.sin(t*2.5+i*2.1);
        if (brake || out) {
          if (!lead) c.obj.position.z += (brake ? u*5 : 5+u*24);
          c.obj.visible = !lost && (lead || !out || u<.15);
        }
        c.obj.position.y=still||out ? 0 : Math.abs(Math.sin(t*20+i))*.035;
        c.beacon.visible = c.lamp.visible = c===focus && (brake||out);
        c.beacon.scale.setScalar(1.23+.13*Math.sin(t*11));
      });
      var fx=focus.x, fz=focus.obj.position.z;
      if (out) moving.position.z = s.at*10%8;
      // Keep all surviving engines at track speed during wide angles.
      if (id==='chase') cars.forEach(function(c){ c.beacon.visible=false; });
      gate.visible = sprint || finish;
      gate.position.z = sprint ? 24-16*u : 8-13*u;
      tape.forEach(function (ribbon,i) {
        var swing = finish ? ease((u-.224)*5.6) : 0;
        ribbon.rotation.y=(i?1:-1)*swing*1.28; ribbon.rotation.z=(i?1:-1)*swing*.46;
      });
      sparks.forEach(function (o,i) {
        o.visible = !still && (brake || (out && u<.2));
        if (!o.visible) return;
        var age=(t*2.4+i*.19)%1;
        o.position.set(fx+(i%2?1:-1)*(.45+age*.67),.2+Math.sin(age*PI)*(.1+i%6*.08),fz+.8-age*2.8);
        o.rotation.x = (age-.5)*.87;
      });
      smoke.forEach(function (o,i) {
        var c = cars[i%n];
        if (brake||out||profile||sprint||finish) c=focus;
        o.visible=c.obj.visible && (!out||u<.55);
        if (!o.visible) return;
        var age=(t*.97+i*.381)%1;
        var steam=brake||out;
        o.position.set(c.x+(steam?(i%2?1:-1)*(.61+age*.85):.12*Math.sin(i)),steam?.24+age*.63:1.88+age*1.17,c.obj.position.z+(steam?.42:.35)-age*3.75);
        o.scale.setScalar(.06+Math.sin(age*PI)*.23);
      });

      var zoom=Math.max(1,1.55/aspect);
      function frame(x,y,z,tx,ty,tz,fov) {
        cam.fov=fov||38;
        to.set(tx,ty,tz);
        cam.position.set(x,y,z).sub(to).multiplyScalar(zoom).add(to);
        cam.lookAt(to);
      }
      var span=5.5+edge*1.72, sign=fx>0?1:-1;
      if (id==='panorama') frame(-edge*1.1+edge*u,8-4*u,span+6-6*u,0,-.3,0,40);
      else if (id==='engines') frame((u-.5)*edge*.54,1.65,span*.79,0,.53,0,49);
      else if (id==='rush'||id==='bridge') frame(edge+3,4+u*2,5-10*u,0,.3,0,51);
      else if (id==='pack'||id==='chase') frame((s.left%2?1:-1)*(1-u)*edge*.68,span*(.86-.48*u),span*.74,0,.07,0,43);
      else if (profile) frame(fx+sign*(4.6-u*2.1),2.15+u*.84,fz+4.9,fx,.55,fz,42);
      else if (brake) frame(fx+sign*2.9,1.24+1.22*u,fz+4.5,fx,.68,fz,43);
      else if (out) {
        var shake=still?0:.14*Math.max(0,1-5*u)*Math.sin(t*64);
        frame(fx+sign*(3.85-1.25*u),3.5-u+shake,fz+5.8+u,fx,.35,fz,39);
      } else if (sprint) frame(fx-sign*(2.6-2.3*u),1.84+u,fz+6.3,fx,.63,fz,43);
      else if (finish) frame(fx-sign*2.95,2+u*1.77,fz+6.3,fx,.47,fz,42);
      else {
        lift.position.y = id==='rise' ? -2.8*(1-ease(u*2.5)) : 0;
        cup.rotation.y = Math.sin(t*2)*.24;
        rain.position.y = -((t-51.6)*1.56);
        bursts.forEach(function (mesh,i) {
          var age=(t*.57+i*.27)%1;
          mesh.position.set((i%2?-1:1)*(3+i%3*2.6),4+i%3-age*age*2,-5-i);
          mesh.scale.setScalar(.1+3*(1-Math.pow(1-age,3)));
          mesh.visible=age<.87;
        });
        if (id==='rise') frame(-4+u*3,2.45+u,9.4-u*.7,0,.48,0,39);
        else if (id==='cup') frame(3-u*2,2.72,6.2+u,1,.98,.8,41);
        else frame(.5+1.7*u,3.2+u*1.9,9.32+u*1.5,0,.4,0,37);
      }
      skyDome.position.copy(cam.position);
      if (profile||brake||out||sprint||finish) {
        cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
        point.set(fx,2.32,fz).project(cam);
        pin.style.left=(50+point.x*50)+'%'; pin.style.top=Math.max(n>4?25:19,50-point.y*50)+'%';
        pin.style.visibility='visible';
      } else pin.style.visibility='hidden';
    }
    return camera;
  }
  Momo.Finale = { play: play, railway: railway, sequence: sequence };
})(window.Momo);
