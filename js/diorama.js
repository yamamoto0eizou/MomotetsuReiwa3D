// Geometry shared by the board, event stages and the asset exporter. Y up, front +Z.
(function (global) {
  'use strict';
  var T = global.THREE;
  if (!T) return;
  const pi = Math.PI, white = 0xfff2d4, ink = 0x18243f, glass = 0x215179, gold = 0xffb625;
  const red = 0xc43830, teal = 0x12676e, mint = 0x28a29b, sky = 0x73cae8;
  const paint = 0x176ce7;
  const sides = [-1, 1];
  // Put subdivisions at the bevels, keeping broad faces fully planar and their UVs continuous.
  function rounded(w, h, d, r, steps = 1) {
    const n = steps * 2 + 1, g = new T.BoxGeometry(w, h, d, n, n, n);
    const { position: p, normal: normal, uv } = g.attributes;
    const half = [w/2, h/2, d/2], a = new T.Vector3(), b = new T.Vector3();
    r = Math.min(...half, r);
    function map(u, s) {
      const i = Math.round((u/s + 1) * n/2);
      return i < steps + 1 ? -s + r*i/steps : s - r*(n-i)/steps;
    }
    for (let i=0; i<p.count; i++) {
      const side = Math.floor(i / ((n+1)*(n+1)));
      a.fromBufferAttribute(p,i);
      for (let j=0; j<3; j++) {
        const s = half[j], v = map(a.getComponent(j),s);
        a.setComponent(j,v);
        b.setComponent(j,Math.max(-s+r,Math.min(s-r,v)));
      }
      a.sub(b).normalize();
      normal.setXYZ(i,a.x,a.y,a.z);
      b.addScaledVector(a,r);
      p.setXYZ(i,b.x,b.y,b.z);
      const u = side<2 ? d : w, v = side===2 || side===3 ? d : h;
      uv.setXY(i,map(uv.getX(i)*u-u/2,u/2)/u+.5,map(uv.getY(i)*v-v/2,v/2)/v+.5);
    }
    return g;
  }

  // One indexed mesh per model. Construction pieces are thrown away after baking.
  function kit() {
    const pos=[], nor=[], rgb=[], indices=[];
    const v=new T.Vector3(), col=new T.Color(), m=new T.Matrix4(), nm=new T.Matrix3();
    function put(g,c,x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1) {
      m.makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ'));
      m.scale(new T.Vector3(sx,sy,sz)).setPosition(x,y,z);
      nm.getNormalMatrix(m);
      col.set(c);
      const offset=pos.length/3, {position:p,normal:n}=g.attributes;
      for(let i=0;i<p.count;i++){
        v.fromBufferAttribute(p,i).applyMatrix4(m);pos.push(v.x,v.y,v.z);
        v.fromBufferAttribute(n,i).applyNormalMatrix(nm);nor.push(v.x,v.y,v.z);
        rgb.push(col.r,col.g,col.b);
      }
      if(g.index){for(const i of g.index.array)indices.push(offset+i);}
      else for(let i=0;i<p.count;i++)indices.push(offset+i);
      g.dispose();
    }
    function box(c,x,y,z,w,h,d,r=0,rx=0,ry=0,rz=0){
      put(r?rounded(w,h,d,r):new T.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz);
    }
    function oval(c,x,y,z,w,h,d,n=10,rx=0,ry=0,rz=0){
      put(new T.SphereGeometry(1,n,Math.max(5,Math.ceil(n*.625))),c,x,y,z,rx,ry,rz,w,h,d);
    }
    function cyl(c,x,y,z,a,b,h,n=12,rx=0,ry=0,rz=0){
      put(new T.CylinderGeometry(a,b,h,n),c,x,y,z,rx,ry,rz);
    }
    function ring(c,x,y,z,r,t,rx=0,ry=0,rz=0,arc=2*pi){
      put(new T.TorusGeometry(r,t,6,24,arc),c,x,y,z,rx,ry,rz);
    }
    function beam(c,from,to,r,q=r,n=7){
      const a=new T.Vector3(...from), b=new T.Vector3(...to), delta=b.clone().sub(a);
      const g=new T.CylinderGeometry(q,r,delta.length(),n);
      g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize()));
      put(g,c,...a.lerp(b,.5).toArray());
    }
    function slab(c,points,depth,x,y,z,rx=0,ry=0,rz=0,bevel=.005){
      const g=new T.ExtrudeGeometry(new T.Shape(points.map(pt=>new T.Vector2(...pt))),
        {depth,bevelEnabled:!!bevel,bevelSize:bevel,bevelThickness:bevel,bevelSegments:1});
      g.translate(0,0,-depth/2);
      put(g,c,x,y,z,rx,ry,rz);
    }
    function finish(){
      const g=new T.BufferGeometry();
      for(const [k,data] of [['position',pos],['normal',nor],['color',rgb]])g.setAttribute(k,new T.Float32BufferAttribute(data,3));
      g.setIndex(indices);
      g.computeBoundingBox();
      return g;
    }
    return {box,oval,cyl,beam,ring,put,slab,finish};
  }

  function station(local=false) {
    const {box,cyl,oval,ring,slab,finish}=kit();
    const brick=local?0xcf6945:0xb84231, roof=local?0x29687e:teal;
    const end=local?1.12:1.64;
    box(0x586076,0,.045,0,2*end+.22,.09,1.42,local?0:.04);
    box(0xd8b797,0,.11,0,2*end+.12,.07,1.31,local?0:.025);
    box(gold,0,.151,.583,2*end,.014,.055);
    box(brick,0,.58,0,end*2,.9,.85);
    box(white,0,.245,0,end*2+.05,.105,.89);
    box(ink,0,1.01,0,end*2+.19,.095,1.025);
    for(const s of sides){
      box(roof,0,1.176,s*.26,end*2+.2,.085,.617,0,s*.52);
      box(mint,0,1.055,s*.535,end*2+.22,.052,.046);
      slab(brick,[[-.44,0],[.44,0],[0,.27]],.025,s*end,1.03,0,0,pi/2,0,0);
      for(let i=0;i<(local?1:2);i++){
        const x=s*(.771+.506*i);
        for(const f of local?[1]:sides){
          box(white,x,.576,.436*f,.341,.45,.042);
          cyl(white,x,.792,.436*f,.17,.17,.042,12,pi/2);
          box(glass,x,.578,.46*f,.246,.39,.02);
          cyl(glass,x,.77,.46*f,.123,.123,.02,12,pi/2);
          box(white,x,.606,.475*f,.021,.45,.022);
          box(white,x,.68,.475*f,.286,.023,.022);
          box(gold,x,.362,.479*f,.376,.05,.075);
        }
      }
      box(white,s*(end-.038),.63,0,.094,.73,.923);
      box(glass,s*(end+.006),.635,0,.042,.38,.46);
      box(white,s*(end+.02),.635,0,.031,.395,.043);
    }
    box(brick,0,.82,.04,.917,1.4,1.004);
    for(const s of sides){
      box(white,s*.424,.809,.05,.09,1.35,1.06);
      box(gold,s*.427,.324,.098,.129,.27,1.016);
    }
    box(ink,0,.497,.557,.536,.71,.06);
    cyl(ink,0,.786,.561,.267,.267,.057,18,pi/2);
    for(const s of sides)box(glass,s*.118,.48,.588,.206,.556,.02);
    box(gold,0,.47,.605,.023,.577,.02);
    box(white,0,.777,.6,.58,.052,.058);
    box(roof,0,.772,.758,.768,.058,.332,0,.154);
    box(gold,0,.75,.924,.781,.037,.026);
    box(white,0,1.49,.05,1.073,.104,1.176);
    box(ink,0,1.553,.05,1.108,.06,1.225);
    cyl(gold,0,1.207,.561,.246,.246,.08,24,pi/2);
    cyl(0xfffad7,0,1.207,.612,.207,.207,.03,24,pi/2);
    for(let i=0;i<12;i+=local?3:1){
      const a=i*pi/6;
      box(ink,.174*Math.sin(a),1.207+.174*Math.cos(a),.638,.016,i%3?.023:.045,.016,0,0,-a);
    }
    box(ink,-.043,1.246,.649,.024,.144,.02,0,0,0,.82);
    box(ink,.062,1.259,.653,.021,.183,.02,0,0,0,-.865);
    cyl(red,0,1.207,.663,.026,.026,.02,10,pi/2);
    if(local) {
      slab(roof,[[-.58,0],[.58,0],[0,.319]],1.23,0,1.554,.05);
      box(gold,0,1.88,.05,.05,.051,1.281);
    } else {
      cyl(roof,0,1.656,.05,.48,.546,.157,16);
      oval(roof,0,1.718,.05,.482,.432,.482,18);
      for(let i=0;i<8;i++){
        const a=i*pi*.25;
        ring(mint,0,1.711,.05,.464,.017,0,a,0,pi);
      }
      cyl(gold,0,2.154,.05,.065,.12,.14);
      cyl(ink,0,2.31,.05,.012,.051,.27);
      oval(gold,0,2.46,.05,.064,.064,.064);
      for(const s of sides){
        const x=s*1.472;
        box(brick,x,.827,.021,.501,1.312,1.036);
        box(white,x,1.44,.02,.584,.09,1.114);
        cyl(roof,x,1.606,.02,.198,.421,.31,4,0,pi/4);
        cyl(gold,x,1.805,.02,.018,.081,.15,8);
        box(white,x,.831,.556,.332,.77,.048);
        box(glass,x,.831,.583,.239,.674,.026);
        for(const y of [.737,.977])box(white,x,y,.607,.26,.036,.024);
        box(ink,x,.292,.569,.411,.205,.215,.038);
        for(let i=-1;i<2;i++)oval(0x267f49,x+i*.107,.415,.591,.104,.101+.025*(1-Math.abs(i)),.092,7);
        for(let i=0;i<4;i++)box(white,s*.429,.581+i*.205,.558,.135,.056,.081);
      }
    }
    const g=finish();
    if(local)g.scale(.50,.464,.456);
    return g;
  }

  function liner(color=paint) {
    const {box,oval,cyl,slab,finish}=kit();
    const pearl=0xb8cce4;
    // Fuselage and cockpit, then swept wings, fans and a raked vertical stabilizer.
    oval(pearl,0,.348,.006,.244,.234,.998,26);
    oval(ink,0,.424,.677,.197,.111,.213,24);
    oval(0x3879a6,0,.468,.721,.155,.088,.192,22);
    box(ink,0,.477,.774,.025,.024,.265,.006,.44);
    slab(color,[[-.94,.358],[-.91,.79],[-.776,.79],[-.481,.464]],.057,0,0,0,0,-pi/2);
    for(const s of sides){
      const wing=[[.085,-.244],[.957,.206],[.978,.376],[.115,.181]];
      slab(pearl,wing.map(([x,y])=>[s*x,y]),.068,0,.326,0,-pi/2);
      slab(color,[[.77,.115],[.981,.215],[.988,.376],[.758,.325]].map(([x,y])=>[x*s,y]),.071,0,.332,0,-pi/2);
      box(color,s*.971,.407,-.29,.031,.177,.171,.013,0,0,-.245*s);
      slab(color,[[.04,.492],[.428,.761],[.43,.858],[.039,.787]].map(([x,y])=>[s*x,y]),.04,0,.415,0,-pi/2);
      box(ink,s*.48,.28,.053,.072,.136,.162,.015);
      cyl(color,s*.48,.206,.08,.12,.093,.351,16,pi/2);
      cyl(pearl,s*.48,.206,.266,.126,.126,.046,16,pi/2);
      cyl(ink,s*.48,.206,.293,.098,.098,.013,16,pi/2);
      for(let i=0;i<5;i++)box(0x586b84,s*.48,.206,.302,.18,.009,.009,0,0,i*pi/5);
      oval(gold,s*.48,.206,.314,.033,.033,.033,8);
      for(let i=0;i<7;i++){
        const z=i*.128-.451, x=.244*Math.sqrt(1-z*z);
        oval(ink,x*s,.416,z,.016,.039,.036,8);
        oval(color,(x-.017)*s,.257,z,.02,.033,.108,8,0,-s*z*.27);
      }
      cyl(gold,s*.036,.682,-.835,.053,.053,.013,12,0,0,pi/2);
      oval(s<0?red:0x10ba6c,s*.995,.488,-.301,.023,.024,.035,8);
    }
    return finish();
  }

  function ship(color) {
    const {box,oval,cyl,beam,ring,slab,finish}=kit();
    const hull=[[-.317,.618],[.317,.618],[.369,.342],[.347,-.242],[.234,-.569],[0,-.807],[-.234,-.569],[-.347,-.242],[-.369,.342]];
    for(const [c,y,h,scale] of [[ink,.07,.104,.875],[red,.139,.06,.932],[color,.248,.15,1],[white,.327,.042,1.02],[0xd6924a,.357,.03,.947]]){
      slab(c,hull.map(([x,z])=>[x*scale,z*scale]),h,0,y,0,-pi/2,0,0,.012);
    }
    box(white,0,.476,-.08,.576,.234,.941,.042);
    box(ink,0,.574,-.09,.619,.043,.989,.02);
    box(white,0,.618,-.014,.567,.048,.758,.022);
    box(glass,0,.703,.147,.492,.132,.365,.042);
    box(white,0,.781,.147,.57,.056,.42,.024);
    for(let i=-1;i<=1;i++)box(white,.108*i,.702,.33,.018,.136,.022);
    for(const s of sides){
      for(let i=-2;i<3;i++)box(glass,s*.292,.487,-.085+i*.152,.018,.091,.101,.008);
      for(const z of [-.446,.27])ring(red,.304*s,.475,z,.064,.018,0,pi/2);
      for(let i=0;i<4;i++)cyl(ink,s*.36,.248,.188-i*.154,.032,.032,.025,10,0,0,pi/2);
      for(const z of [-.45,-.12,.24])cyl(white,s*.337,.433,z,.011,.011,.15,6);
      beam(white,[s*.337,.51,-.495],[s*.337,.51,.247],.014);
      beam(white,[s*.337,.51,.247],[0,.51,.768],.013);
    }
    cyl(color,0,.766,-.261,.099,.116,.265,14,-.171);
    cyl(white,0,.858,-.278,.105,.105,.054,14,-.171);
    cyl(ink,0,.907,-.286,.108,.105,.062,14,-.171);
    cyl(ink,0,.936,.115,.009,.019,.332,8);
    box(red,.086,1.054,.115,.156,.093,.015);
    oval(gold,0,.832,.223,.056,.05,.056);
    return finish();
  }

  function helicopter() {
    const {box,beam,cyl,oval,finish}=kit();
    const orange=0xf15924;
    oval(orange,0,.532,.096,.397,.389,.654,18);
    oval(ink,0,.613,.395,.375,.329,.424,18);
    oval(0x337ca0,0,.634,.477,.343,.291,.409,24);
    oval(orange,0,.64,.48,.018,.319,.425,22);
    oval(white,0,.334,.092,.369,.161,.596,16);
    oval(gold,0,.333,.7,.094,.077,.073);
    beam(orange,[0,.478,-.18],[0,.728,-1.39],.193,.049,12);
    box(orange,0,.76,-1.346,.069,.493,.182,.025,-.31);
    box(gold,0,.973,-1.414,.076,.088,.189,.023,-.31);
    box(white,0,.674,-1.11,.607,.045,.192,.022);
    for(const s of sides){
      box(glass,s*.383,.606,.041,.023,.233,.271,.011);
      box(white,s*.388,.451,.034,.023,.041,.267);
      cyl(ink,s*.174,.847,-.145,.095,.095,.422,12,pi/2);
      cyl(white,s*.174,.847,-.212,.102,.107,.137,12,pi/2);
      for(const z of [-.248,.338])beam(ink,[s*.18,.321,z],[s*.312,.052,z],.026);
      beam(ink,[s*.312,.056,-.511],[s*.312,.056,.654],.037);
      beam(ink,[s*.312,.056,.654],[s*.312,.131,.78],.037);
    }
    cyl(ink,0,.942,.08,.042,.065,.192);
    return finish();
  }

  function rotor(tail=false) {
    const {box,cyl,finish}=kit();
    const r=tail?.241:1.17;
    for(let i=0;i<3;i++){
      const a=i*2*pi/3, dx=Math.cos(a),dz=-Math.sin(a);
      box(ink,r*dx*.495,0,r*dz*.495,r,.022,r*.102,0,.104,a);
      box(gold,r*dx*.927,.002,r*dz*.927,r*.145,.03,r*.107,0,.104,a);
    }
    cyl(red,0,0,0,r*.075,r*.11,.084);
    const geo=finish();
    if(tail) geo.rotateZ(-pi/2);
    return geo;
  }



  function companion(){
    const {cyl,oval,box,beam,ring,finish}=kit();
    const robe=0x7055ad, fold=0x503287, skin=0xffbd85, pup=0xc5712b;
    for(const s of sides) {
      oval(ink,.267*s,.072,.046,.236,.071,.349);
      oval(white,.267*s,.126,.068,.202,.07,.312);
    }
    cyl(robe,0,.583,0,.454,.648,.862,24);
    oval(robe,0,.805,.014,.595,.459,.481,20);
    cyl(fold,0,.206,0,.639,.648,.092,24);
    cyl(white,0,.237,0,.648,.654,.029,24);
    for(let i=0;i<12;i++){
      const t=i*pi/6;
      beam(fold,[.501*Math.cos(t),.569,.501*Math.sin(t)],[.638*Math.cos(t),.252,.638*Math.sin(t)],.012,.015);
    }
    for(const s of sides){
      beam(white,[s*.356,1.145,.246],[-s*.091,.711,.541],.095,.091,10);
      beam(mint,[s*.383,1.12,.292],[-s*.059,.714,.571],.034,.032);
      beam(robe,[s*.371,.975,.035],[s*.691,.796,.348],.228,.229,14);
      beam(fold,[s*.68,.81,.335],[s*.703,.78,.367],.241,.237,14);
      oval(skin,s*.606,.807,.486,.155,.139,.139,12);
      oval(skin,s*.514,.884,.512,.069,.078,.071);
    }
    cyl(gold,0,.563,0,.576,.604,.169,20);
    cyl(red,0,.551,0,.599,.602,.051,20);
    for(const s of sides)oval(white,.096*s,.553,.599,.111,.065,.055,10,0,0,s*.36);
    oval(red,0,.554,.642,.066,.078,.045);
    oval(ink,0,1.592,-.078,.561,.551,.463,23);
    oval(skin,0,1.463,.038,.577,.492,.504,24);
    oval(ink,0,1.921,-.074,.388,.177,.366,18);
    cyl(gold,0,2.124,-.096,.111,.111,.084,14);
    oval(ink,0,2.212,-.004,.153,.106,.288,16);
    for(const s of sides) {
      oval(skin,s*.543,1.427,.033,.112,.144,.095);
      oval(0xf9836c,s*.582,1.425,.104,.048,.077,.024);
      oval(ink,.439*s,1.803,.128,.099,.231,.215,14,0,0,s*.48);
      oval(ink,s*.201,1.701,.457,.152,.049,.05,12,0,s*.364,s*.264);
      oval(ink,s*.201,1.529,.509,.048,.077,.035,12);
      oval(0xffffff,s*.187,1.561,.535,.018,.022,.015,8);
      oval(0xf28071,s*.347,1.391,.438,.086,.048,.026,12,0,s*.617);
    }
    oval(0xf89967,0,1.454,.536,.082,.061,.047,12);
    ring(0x762c2a,0,1.391,.518,.122,.017,0,0,pi+.18,pi-.36);
    oval(pup,0,.922,.598,.214,.186,.146,14);
    for(const s of sides){
      cyl(pup,s*.142,1.066,.569,.009,.097,.218,8,0,0,-s*.304);
      oval(ink,s*.085,.939,.732,.027,.032,.018,8);
      oval(white,s*.122,.769,.659,.065,.065,.072,10);
    }
    oval(white,0,.879,.727,.109,.077,.061);
    oval(ink,0,.902,.786,.036,.027,.021,8);
    return finish();
  }



  // A chamfered footprint with vertical UVs and separate normals at each edge.
  function building(w=1,h=1,d=1,bevel=.08) {
    const x=w/2,y=h/2,z=d/2,b=Math.min(x*.65,z*.65,bevel);
    const xy=[[-x+b,z],[x-b,z],[x,z-b],[x,-z+b],[x-b,-z],[-x+b,-z],[-x,-z+b],[-x,z-b]];
    const pos=[],uv=[],ix=[];
    for(let i=0;i<8;i++){
      const [u,v]=xy[i],[s,t]=xy[(i+1)%8],o=pos.length/3;
      pos.push(u,-y,v,s,-y,t,s,y,t,u,y,v);
      const reach=i%2?.04:1;
      uv.push(0,0,reach,0,reach,1,0,1);
      ix.push(o,o+1,o+2,o,o+2,o+3);
    }
    for(const sign of sides){
      const o=pos.length/3;
      for(const [u,v] of xy){pos.push(u,y*sign,v);uv.push(.5+u/w,.5-v/d);}
      for(let i=1;i<7;i++)ix.push(o,o+i+(sign<0?1:0),o+i+(sign>0?1:0));
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(ix);g.computeVertexNormals();return g;
  }

  function port(){
    const {cyl,box,ring,oval,finish}=kit();
    box(ink,0,.083,0,.78,.154,.78,.056);
    for(let i=0;i<7;i++)box(0xc37e45,0,.166,(i-3)*.102,.735,.036,.09);
    for(const s of sides) {
      cyl(white,s*.306,.233,.316,.043,.047,.163,7);
      cyl(ink,s*.306,.324,.316,.052,.052,.052,7);
    }
    for(let i=0;i<3;i++)cyl(i===1?red:white,0,.307+i*.214,0,.207-i*.029,.236-i*.029,.217,12);
    cyl(ink,0,.866,0,.253,.217,.071,16);
    cyl(gold,0,1,0,.117,.117,.216);
    ring(red,0,1.003,0,.218,.021,pi/2);
    for(let i=0;i<6;i++)cyl(ink,.211*Math.cos(i*pi/3),.944,.211*Math.sin(i*pi/3),.011,.011,.14,6);
    cyl(red,0,1.168,0,.034,.213,.178);
    oval(gold,0,1.266,0,.052,.052,.052);
    box(glass,0,.292,.229,.096,.168,.033);
    return finish();
  }

  function canopy(blossom=false){
    const {put,finish}=kit();
    for(let i=0;i<5;i++){
      const angle=i*pi*.4, s=i%2?.22:.24;
      put(new T.IcosahedronGeometry(s,0),white,.207*Math.sin(angle),-.059+i*.018,.202*Math.cos(angle),.16,angle,.4,1,blossom?.78:1.13,1);
    }
    put(new T.IcosahedronGeometry(.282,1),white,0,.119,0,0,.17,.2,1.05,blossom?.708:1.064,1);
    return finish();
  }
  function pine(){
    const points=[[0,0],[.412,.023],[.319,.17],[.16,.258],[.346,.241],[.209,.41],[.104,.45],[.256,.438],[.14,.61],[.05,.652],[.17,.642],[0,.932]];
    const g=new T.LatheGeometry(points.map(([x,y])=>new T.Vector2(x,y)),9);
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+.025*Math.cos(3*Math.atan2(p.getX(i),p.getZ(i))));
    g.computeVertexNormals();return g;
  }

  function landmark(type){
    const {box,cyl,oval,ring,beam,slab,finish}=kit();
    if(/skytree|tokyo_tower|tsutenkaku|kobe_tower/.test(type)){
      const high=type.includes('skytree'), main=high?0xbedbe7:red;
      const radius=[.664,.341,.212,.12,.061];
      for(let i=0;i<4;i++){
        const level=(k,n)=>[radius[n]*Math.cos(k*pi/2+pi/4),n*.762,radius[n]*Math.sin(k*pi/2+pi/4)];
        for(let j=0;j<4;j++){
          beam(main,level(j,i),level(j,i+1),.057-i*.01);
          beam(main,level(j,i),level(j+1,i+1),.027);
          beam(main,level(j+1,i),level(j,i+1),.027);
        }
        cyl(main,0,.762*(i+1),0,radius[i+1]+.049,radius[i+1]+.049,.065);
      }
      for(const [y,w] of [[1.56,.475],[2.948,.294]]){
        cyl(white,0,y,0,w,w*.791,.343,12);
        cyl(glass,0,y+.038,0,w+.018,w,.179,12);
        cyl(gold,0,y+.17,0,w+.049,w+.036,.041,12);
      }
      cyl(main,0,3.417,0,.062,.159,.702);
      for(let i=0;i<5;i++)cyl(i%2?white:red,0,3.851+i*.147,0,.046,.047,.149,8);
      oval(gold,0,4.549,0,.073,.078,.073);
      const g=finish();if(!high)g.scale(.901,.762,.901);return g;
    }
    if(/castle|pagoda|shuri/.test(type)){
      const pagoda=type.includes('pagoda'), n=pagoda?5:3, tint=type.includes('shuri')?red:teal;
      cyl(0x766873,0,.226,0,.819,1.094,.446,4,0,pi/4);
      for(let i=0;i<n;i++){
        const scale=1-i*(pagoda?.114:.19), y=.44+i*.489;
        box(pagoda?red:white,0,y+.18,0,scale,.385,scale*.836);
        for(const s of sides){
          for(let j=-1;j<=1;j++)box(ink,j*.286*scale,y+.19,s*.424*scale,.129*scale,.13,.026);
          box(tint,0,y+.401,s*.252*scale,scale*1.43,.074,scale*.684,0,s*.38);
          box(gold,0,y+.299,s*.563*scale,scale*1.46,.031,.049);
        }
        for(const s of sides)for(const f of sides){
          box(tint,s*.638*scale,y+.356,f*.54*scale,.189*scale,.085,.141,0,0,0,s*.396);
        }
      }
      const top=n*.489+.48;
      cyl(gold,0,top+.191,0,.014,.06,.427);
      for(const s of sides)oval(gold,s*.311,top+.062,0,.061,.119,.044,9,0,0,-s*.52);
      return finish();
    }
    if(/torii|gate|kaminarimon/.test(type)){
      for(const s of sides){
        cyl(red,s*.617,.764,0,.08,.099,1.523,10,0,0,s*.058);
        cyl(ink,s*.659,.126,0,.127,.137,.251,10);
        box(ink,s*.942,1.577,0,.406,.129,.426,0,0,0,s*.22);
      }
      box(red,0,1.143,0,1.808,.108,.133);box(red,0,1.442,0,1.98,.13,.234);
      box(ink,0,1.54,0,1.61,.126,.422);
      box(gold,0,1.296,0,.192,.286,.161,.026);
      if(type.includes('kaminarimon')){
        oval(red,0,.754,0,.259,.343,.249,12);
        for(const y of [.457,1.055])cyl(ink,0,y,0,.153,.153,.079);
      }
      return finish();
    }

    const bronze=0x388678, green=0x409850, stone=0x776e74, wood=0x8a4223;
    function tree(x,y,z,c,scale=1){
      beam(wood,[x,y,z],[x,y+.43*scale,z],.054*scale,.027*scale);
      for(const s of [-1,0,1]){
        oval(c,x+s*.178*scale,y+(.521-.102*Math.abs(s))*scale,z+s*.039*scale,.205*scale,.183*scale,.222*scale,8);
      }
    }
    function roof(x,y,z,w,d,c){
      for(const s of sides)box(c,x,y+.109*w,z+s*.263*d,w,.095,d*.611,0,s*.415);
      box(ink,x,y+.234*d,z,w+.043,.072,.079);
    }
    function house(x,y,z,w,d,h,c) {
      box(white,x,y+h/2,z,w,h,d);
      for(const s of sides){
        box(wood,x+s*.452*w,y+.5*h,z,.073,h,d+.043);
        box(glass,x+s*.274*w,y+h*.562,z+d*.5,w*.223,h*.383,.04);
      }
      box(wood,x,y+h*.36,z+d*.5,.174*w,.72*h,.052);
      roof(x,y+h,z,w*1.201,d*1.24,c);
    }
    function steam(x,z,y){
      for(let i=0;i<4;i++)oval(i%2?0xd7eaf4:white,x+.084*Math.sin(i*2),y+i*.169,z,.132+i*.022,.121+i*.015,.112,8);
    }

    if(type==='lighthouse')return port();
    if(type==='cave')type='mine';
    if(type==='farm'){
      box(green,0,.049,0,1.55,.098,1.296,.046);
      for(let i=0;i<5;i++){
        box(wood,-.349,.132,.188*i-.35,.659,.081,.139);
        for(let j=0;j<4;j++)oval(i%2?gold:0xa0c936,-.582+j*.151,.186,.188*i-.35,.076,.057,.069,6);
      }
      house(.376,.087,-.048,.565,.614,.481,red);
      cyl(white,.48,.418,.452,.145,.156,.672,9);
      cyl(red, .48,.844,.452,.021,.178,.198,9);
      return finish();
    }
    if(type==='lake'){
      oval(green,0,.047,0,.928,.123,.638,14);
      oval(0x307bba,0,.102,0,.762,.116,.517,16);
      oval(sky,.028,.172,.015,.644,.066,.369,14);
      tree(-.568,.107,-.281,green,.943);
      tree(-.284,.089,-.41,0x7fa631,.739);
      for(let i=0;i<3;i++)oval(stone,.37+.127*i,.126,-.362+.121*i,.102,.103,.124,6);
      return finish();
    }


    if(/shinjuku|yokohama|fukuoka/.test(type)){
      const twin=type.includes('shinjuku'), slim=type.includes('fukuoka');
      box(ink,0,.146,0,twin?1.741:1.19,.292,.978,.033);
      for(const s of twin?sides:[0]){
        const x=.399*s,w=slim?.515:.662,h=2.655+.347*s;
        box(0x306385,x,h*.5,0,w,h,.618,.046);
        for(let i=1;i<=8;i++)box(0x94bfd1,x,h*i/9,0,w+.023,.046,.642);
        for(const k of sides)box(white,x+k*(w/2-.068),h*.5,0,.052,h,.672);
        box(ink,x,h,0,w+.043,.147,.672,.033);
        for(const k of sides)box(0x7896ae,x+k*.131,h+.18,0,.235,.263,.517);
        if(slim)cyl(white,x,h+.549,0,.009,.043,.78);
      }
    } else if(/stadium|dome/.test(type)){
      const dome=type.includes('dome');
      cyl(0x9bb6c6,0,.218,0,.904,.846,.436,20);
      cyl(green,0,.436,0,.588,.59,.062,20);
      for(let i=0;i<14;i++){
        const a=i*pi/7;box(ink,.833*Math.sin(a),.25,.833*Math.cos(a),.16,.262,.141,0,0,a);
      }
      ring(white,0,.485,0,.738,.209,pi/2);
      if(dome)oval(0xdfeaf3,0,.49,0,.89,.352,.89,20);
      else for(const s of sides){
        cyl(ink,s*.653,.67,0,.031,.031,.621);
        box(gold,s*.653,.969,0,.238,.143,.071);
      }
    } else if(/panda|monkey|penguin|shisa/.test(type)){
      const bird=type.includes('penguin'),lion=type.includes('shisa'),monkey=type.includes('monkey');
      const hide=lion?0xc85b27:monkey?wood:ink,face=lion?gold:monkey?0xfa966f:white;
      oval(hide,0,.407,0,.396,.457,.339,12);
      oval(face,0,.377,.138,.316,.362,.244,12);
      oval(hide,0,.913,0,.439,.402,.368,14);
      oval(face,0,.917,.138,.409,.344,.288,14);
      for(const s of sides){
        if(!bird)oval(hide,s*.332,1.161,0,.151,.155,.14);
        oval(hide,s*.37,.479,.067,.109,.259,.121,9,0,0,s*.33);
        oval(bird?gold:hide,s*.231,.114,.181,.147,.088,.193);
        if(!bird&&!monkey)oval(hide,s*.156,.949,.387,.113,.146,.048,10,0,s*.239,-s*.233);
        oval(ink,s*.155,.953,.423,.052,.061,.034,9);
        oval(white,s*.143,.976,.45,.018,.019,.011,6);
        if(lion)for(let i=0;i<4;i++)oval(red,s*.369,.777+.133*i,.106,.133,.135,.131,7);
      }
      oval(bird?gold:ink,0,.849,.445,.066,.046,bird?.118:.041);
      if(monkey){ring(0x806965,0,.231,0,.583,.144,pi/2);cyl(sky,0,.214,0,.54,.54,.04);steam(-.436,0,.462);}
    } else if(type.includes('crane')){
      for(const s of sides)beam(ink,[s*.12,0,0],[s*.104,.55,0],.019);
      oval(white,0,.68,0,.38,.237,.259);
      for(const s of sides)oval(ink,.042,.736,s*.232,.343,.114,.084,10,0,0,-.149);
      beam(white,[-.197,.763,0],[-.343,1.277,.03],.107,.067);
      oval(white,-.384,1.308,.046,.133,.112,.105);
      oval(red,-.369,1.392,.016,.073,.055,.073);
      oval(ink,-.405,1.316,.14,.018,.022,.02,7);
      beam(gold,[-.46,1.29,.046],[-.798,1.253,.041],.05,.004);
    } else if(/statue|buddha/.test(type)){
      const sitting=type.includes('buddha');
      cyl(stone,0,.151,0,.562,.637,.302,8);
      cyl(bronze,0,.714,0,.248,sitting?.531:.313,.838);
      oval(bronze,0,1.314,0,.266,.293,.251);
      for(const s of sides){
        oval(ink,s*.092,1.331,.231,.047,.014,.017);
        beam(bronze,[s*.201,1.015,0],[s*.383,.738,.21],.146,.107);
        beam(bronze,[s*.383,.738,.21],[s*.133,.631,.383],.117,.088);
        if(sitting)oval(bronze,s*.285,.439,.232,.313,.17,.285);
      }
      if(sitting){
        for(let i=0;i<10;i++)oval(0x175652,.212*Math.cos(i*pi/5),1.498,.206*Math.sin(i*pi/5),.087,.112,.087,8);
        oval(gold,0,1.417,.224,.032,.032,.03);
      }else{
        cyl(0x1b5c58,0,1.546,0,.166,.316,.168,10);
        box(gold,0,1.582,.228,.207,.052,.038);
      }
    } else if(/clock|shrine|shirakawago|nebuta|onsen/.test(type)){
      const hot=type.includes('onsen'), clock=type.includes('clock');
      house(0,0,0,1.234,.772,.701,clock?red:teal);
      if(clock){
        house(0,.789,0,.563,.539,.596,red);
        cyl(ink,0,1.177,.308,.171,.171,.05,16,pi/2);
        cyl(white,0,1.177,.341,.149,.149,.03,16,pi/2);
        box(ink,0,1.235,.366,.021,.127,.015);box(ink,.046,1.182,.366,.104,.022,.017);
      }else if(hot) {
        cyl(sky,.412,.044,.515,.379,.386,.088);
        ring(stone,.412,.112,.515,.369,.072,pi/2);steam(.412,.515,.221);
      }else if(type.includes('nebuta')){
        for(let i=-2;i<=2;i++)oval(i%2?gold:red,i*.23,.48,.542,.122,.21,.116);
        for(const s of sides)cyl(ink,s*.436,.072,.147,.129,.129,.675,10,pi/2);
      }else if(type.includes('shrine')){
        for(const s of sides){cyl(red,s*.509,.35,.501,.051,.058,.703);box(gold,s*.601,.902,.036,.145,.056,.734);}
        box(wood,0,.105,.633,1.42,.131,.321);
      }else{
        slab(wood,[[-.713,0],[0,.873],[.713,0]],1.082,0,.629,0);
        for(const s of sides)box(0x86562c,s*.359,1.041,0,.108,1.241,1.214,0,0,0,s*.674);
        box(glass,0,.947,.558,.246,.21,.044);
      }
    } else if(/garden|plum|cherry|matsushima/.test(type)){
      const island=type.includes('matsushima'),flower=type.includes('plum')?0xed4076:type.includes('cherry')?0xff8cb7:green;
      oval(island?sky:green,0,.062,0,1.07,.118,.799);
      for(let i=-1;i<=1;i++){
        const h=i===0?.289:.178;
        oval(island?stone:0x558831,.584*i,h,.156*i,.381,h,.361,9);
        tree(.574*i,h*2-.04,.141*i,flower,i===0?1.339:.947);
      }
      if(type.includes('garden')){oval(sky,.179,.181,.417,.406,.046,.221);beam(red,[-.26,.257,.377],[.488,.257,.377],.057);}
    } else if(type.includes('bridge')){
      box(ink,0,.28,0,2.644,.115,.523);box(white,0,.348,0,2.65,.033,.201);
      for(const s of sides){
        for(const f of sides){
          box(white,s*.731,.673,f*.232,.098,1.346,.083);
          beam(ink,[s*1.281,.372,f*.231],[s*.731,1.32,f*.231],.023);
          beam(ink,[s*.731,1.32,f*.231],[0,.516,f*.231],.024);
          for(let j=1;j<5;j++)beam(white,[s*j*.145,.367,f*.231],[s*j*.145,.515+.161*j,f*.231],.011);
        }
        box(white,s*.731,1.314,0,.138,.096,.574);
      }
    } else if(type.includes('grape')){
      for(let level=0;level<4;level++)for(let i=0;i<=level;i++)
        oval(i%2?0x7147bc:0x8d49ae,(i-level/2)*.266,.172+.259*level,.097*Math.cos(i),.168,.167,.178);
      beam(wood,[0,1.039,0],[.073,1.361,0],.046);
      for(const s of sides)oval(green,.219*s,1.223,0,.25,.084,.16,9,0,0,s*.239);
    } else if(type.includes('windmill')){
      cyl(white,0,.594,0,.287,.438,1.192,12);
      cyl(red,0,1.379,0,.032,.411,.392);
      box(wood,0,.227,.404,.182,.389,.062);
      for(let i=0;i<4;i++){
        const a=i*pi/2+.481;
        beam(wood,[0,1.113,.475],[.883*Math.sin(a),1.113+.883*Math.cos(a),.475],.032);
        box(0xffdb8e,.589*Math.sin(a),1.113+.589*Math.cos(a),.475,.162,.534,.046,0,0,0,-a);
      }
      oval(gold,0,1.113,.501,.122,.122,.112);
    } else if(type.includes('hakodate')){
      const star=Array.from({length:10},(_,i)=>[(i%2?.579:1.089)*Math.sin(i*pi/5),(i%2?.579:1.089)*Math.cos(i*pi/5)]);
      slab(sky,star,.12,0,.07,0,-pi/2);slab(green,star.map(([x,z])=>[x*.849,z*.849]),.1,0,.16,0,-pi/2);
      house(0,.22,0,.529,.348,.23,teal);
    } else if(/volcano|mine/.test(type)){
      cyl(stone,0,.458,0,.399,1.095,.916,12);
      if(type.includes('mine')){
        box(wood,0,.347,.825,.723,.649,.266);
        box(ink,0,.292,.965,.497,.516,.034);
        for(const s of sides)box(ink,.145*s,.055,1.087,.041,.071,.446);
      } else {
        cyl(0xf05627,0,.949,0,.286,.34,.098);
        ring(ink,0,.963,0,.357,.043,pi/2);steam(.05,0,1.152);
      }
    } else if(/drift_ice|dunes/.test(type)){
      const ice=type.includes('ice');
      for(let i=-2;i<=2;i++) {
        const y=.172+.104*Math.cos(i*2);
        if(ice)cyl(i%2?0x92d8fa:0xe4f3ff,i*.422,y,Math.sin(i)*.293,.392,.416,y*2,6);
        else oval(i%2?0xd99947:0xe5be69,i*.417,y*.5,Math.sin(i)*.257,.613,y,.505,11);
      }
    } else return null;
    return finish();


  }

  function rocket(){
    const {cyl,ring,box,slab,oval,finish}=kit();
    cyl(white,0,.061,0,.552,.65,2.244,18);
    cyl(red,0,1.607,0,.154,.558,.914,18);
    oval(gold,0,2.107,0,.147,.187,.147);
    cyl(ink,0,-1.209,0,.495,.438,.389);
    cyl(gold,0,-1.59,0,.341,.061,.428);
    for(const s of sides){
      slab(red,[[s*.449,-.28],[s*.954,-.881],[s*1.017,-1.431],[s*.589,-1.116]],.194,0,0,0);
      box(gold,s*.712,-.869,.11,.12,.114,.018);
      cyl(glass,0,.477,s*.599,.268,.268,.147,16,pi/2);
      ring(gold,0,.477,s*.676,.249,.061);
    }
    for(const y of [-.83,1.016])cyl(ink,0,y,0,y<0?.657:.586,y<0?.672:.584,.128,18);
    return finish();
  }

  function cloth(width,height,depth){
    const g=new T.BoxGeometry(width,height,depth,8,6,1),p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i)/width+.5,y=.5-p.getY(i)/height;
      p.setZ(i,p.getZ(i)+.112*Math.sin(x*5.97+.718*y)*y);
    }
    g.computeVertexNormals();
    return g;
  }

  // Four-sided tapered section for repeating ties and steel rails.
  function section(w,h,d,taper) {
    const g=new T.BoxGeometry(w,h,d),p=g.attributes.position;
    for(let i=0;i<p.count;i++)if(p.getY(i)>0)p.setX(i,p.getX(i)*taper);
    g.computeVertexNormals();
    return g;
  }


  global.Momo=global.Momo||{};
  global.Momo.Diorama={rounded,building,station,liner,ship,helicopter,rotor,companion,port,canopy,pine,landmark,rocket,cloth,section,paint};
})(window);
