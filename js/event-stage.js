/* Event cinematography. Reuse the board's WebGL context, train liveries and character meshes. */
(function (global) {
  'use strict';

  var Momo = (global.Momo = global.Momo || {});
  var active = [];
  var TAU = Math.PI * 2;
  var MAX_TTL_TIER_A = 11000;
  var MAX_TTL_TIER_B = 3800;

  var palette = {
    goal: [0x8fdcf2, 0x3b6778, 0xf7bb5b],
    settlement: [0x8ed5ee, 0x445c74, 0xfbc774],
    finale: [0x1c1534, 0x3f2c52, 0xf7ca63],
    bomby: [0x170f28, 0x351e45, 0xe75475],
    galaxy: [0x080c24, 0x1d2659, 0x60a5fa],
    ginji: [0x262b40, 0x3e465c, 0xf7b657],
    oidon: [0x4c7c92, 0x3f5d6b, 0xfacc15],
    hero: [0x3d5c6e, 0x344652, 0xf5c85c],
    card: [0x396b75, 0x344e60, 0xffd167],
    news: [0x296a93, 0x274966, 0x69d4dc],
    season: [0xa6d8e9, 0x425d70, 0xf7b5c3]
  };

  function family(kind, data) {
    var k = String(kind || '');
    var id = String((data && data.charId) || '');
    if (k === 'goal' || k === 'goal_cutin') return 'goal';
    if (k === 'settlement') return 'settlement';
    if (k === 'finale') return 'finale';
    if (k === 'king-reveal' || k === 'destroy-reveal' || k === 'bomby' || k === 'bomby_cutin' || k === 'bomby_transform') return 'bomby';
    if (k === 'ginji' || k === 'ginji_cutin' || k === 'ginji_busted') return 'ginji';
    if (k === 'oidon' || k === 'oidon_cutin') return 'oidon';
    if (k === 'hero' || k === 'hero_cutin' || k === 'hermit_cutin') return 'hero';
    if (k === 'galaxy' || k === 'galaxy_cutin') return 'galaxy';
    if (k === 'season' || /helicopter|season|month/.test(k)) return 'season';
    if (/news|economy|race/.test(k)) return 'news';
    if (/^bomby|king|destroy|mini|pokon|big/.test(id)) return 'bomby';
    if (/ginji|pato/.test(id)) return 'ginji';
    if (/oidon/.test(id)) return 'oidon';
    if (/hero|hermit|kaiju/.test(id)) return 'hero';
    return 'card';
  }

  function isTheatreStage(kind, data, priority) {
    if (priority === 5) return true;
    var k = String(kind || '');
    var id = String((data && data.charId) || '');
    if (k === 'goal' || k === 'goal_cutin' || k === 'settlement' || k === 'finale') return true;
    if (k === 'king-reveal' || k === 'destroy-reveal' || k === 'bomby' || k === 'bomby_cutin' || k === 'bomby_transform') return true;
    if (k === 'ginji' || k === 'ginji_cutin' || k === 'ginji_busted') return true;
    if (k === 'oidon' || k === 'oidon_cutin' || k === 'hero' || k === 'hero_cutin' || k === 'hermit_cutin') return true;
    if (/^bomby|ginji|pato|oidon|hero|hermit|kaiju/.test(id) && k !== 'eventfx' && k !== 'card_cutin' && k !== 'galaxy_cutin') return true;
    return false;
  }

  function makeMat4(x, y, z, rx, ry, rz, sx, sy, sz) {
    var T = global.THREE;
    var m = new T.Matrix4();
    var q = new T.Quaternion();
    q.setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0, 'YXZ'));
    m.compose(
      new T.Vector3(x || 0, y || 0, z || 0),
      q,
      new T.Vector3(sx == null ? 1 : sx, sy == null ? 1 : sy, sz == null ? 1 : sz)
    );
    return m;
  }

  function mergeParts(parts) {
    var T = global.THREE;
    var prepared = [];
    var totalVerts = 0;
    var tmpPos = new T.Vector3();
    var tmpNorm = new T.Vector3();
    var normMat = new T.Matrix3();
    var col = new T.Color();

    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (!p || !p.geo) continue;
      var src = p.geo.index ? p.geo.toNonIndexed() : p.geo;
      if (!src.attributes.normal) src.computeVertexNormals();
      var posAttr = src.attributes.position;
      if (!posAttr) {
        if (src !== p.geo) src.dispose();
        continue;
      }
      totalVerts += posAttr.count;
      prepared.push({ geo: src, owns: src !== p.geo, color: p.color != null ? p.color : 0xffffff, matrix: p.matrix || null });
    }
    if (!totalVerts) return null;

    var positions = new Float32Array(totalVerts * 3);
    var normals = new Float32Array(totalVerts * 3);
    var colors = new Float32Array(totalVerts * 3);
    var offset = 0;

    for (var j = 0; j < prepared.length; j++) {
      var item = prepared[j];
      var pA = item.geo.attributes.position;
      var nA = item.geo.attributes.normal;
      var cnt = pA.count;
      col.set(item.color);
      if (item.matrix) normMat.getNormalMatrix(item.matrix);

      for (var v = 0; v < cnt; v++) {
        tmpPos.fromBufferAttribute(pA, v);
        if (item.matrix) tmpPos.applyMatrix4(item.matrix);
        if (nA) {
          tmpNorm.fromBufferAttribute(nA, v);
          if (item.matrix) tmpNorm.applyMatrix3(normMat).normalize();
        } else {
          tmpNorm.set(0, 1, 0);
        }
        var idx3 = (offset + v) * 3;
        positions[idx3] = tmpPos.x;
        positions[idx3 + 1] = tmpPos.y;
        positions[idx3 + 2] = tmpPos.z;
        normals[idx3] = tmpNorm.x;
        normals[idx3 + 1] = tmpNorm.y;
        normals[idx3 + 2] = tmpNorm.z;
        colors[idx3] = col.r;
        colors[idx3 + 1] = col.g;
        colors[idx3 + 2] = col.b;
      }
      offset += cnt;
      if (item.owns) item.geo.dispose();
    }

    var out = new T.BufferGeometry();
    out.setAttribute('position', new T.BufferAttribute(positions, 3));
    out.setAttribute('normal', new T.BufferAttribute(normals, 3));
    out.setAttribute('color', new T.BufferAttribute(colors, 3));
    out.computeBoundingSphere();
    return out;
  }

  function isLowSpec(board) {
    var narrow = typeof global.innerWidth === 'number' && global.innerWidth <= 780;
    var mediaLow = !!(global.matchMedia && global.matchMedia('(max-width:768px),(pointer:coarse)').matches);
    return !!(board && board.qualityKey === 'low') || narrow || mediaLow;
  }

  function isReducedMotion() {
    return !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function getPlayerHexNum(idx) {
    var cols = Momo.Config && Momo.Config.PLAYER_COLORS;
    if (cols && cols[idx] && typeof cols[idx].hexNum === 'number') return cols[idx].hexNum;
    var fallback = [0x1d7ff2, 0xef3b3b, 0xf2b705, 0x1eb955];
    return fallback[idx % 4];
  }

  function getEngineRankings(data) {
    if (data && Array.isArray(data.rankings) && data.rankings.length > 0) return data.rankings;
    var eng = Momo.App && Momo.App.engine;
    if (!eng || !eng.getState) return [];
    var st = eng.getState();
    if (st && st.settlementData && Array.isArray(st.settlementData.rankings) && st.settlementData.rankings.length > 0) {
      return st.settlementData.rankings;
    }
    if (typeof eng.getPlayerRankings === 'function') {
      return eng.getPlayerRankings() || [];
    }
    return [];
  }

  function detectBombyForm(kind, data) {
    if (kind === 'king-reveal') return 'king';
    if (kind === 'destroy-reveal') return 'destroy';
    var raw = (data && (data.bombyType || data.form || (data.payload && data.payload.form) || data.charId)) || 'normal';
    var clean = String(raw).replace(/^bomby_/, '');
    if (clean === 'mini' || clean === 'pokon' || clean === 'big' || clean === 'king' || clean === 'destroy' || clean === 'normal') {
      return clean;
    }
    if (/destroy/.test(clean)) return 'destroy';
    if (/king/.test(clean)) return 'king';
    if (/big/.test(clean)) return 'big';
    if (/pokon/.test(clean)) return 'pokon';
    if (/mini/.test(clean)) return 'mini';
    return 'normal';
  }

  // ---------------------------------------------------------------------------
  // Tier A: Full 3D Cinematic Stage
  // ---------------------------------------------------------------------------
  function Stage(board, kind, data) {
    var T = global.THREE;
    var self = this;
    var group = family(kind, data);
    var colors = palette[group] || palette.card;
    var scene = (this.scene = new T.Scene());
    var camera = (this.camera = new T.PerspectiveCamera(35, 1, 0.1, 140));
    scene.background = new T.Color(colors[0]);
    scene.fog = new T.FogExp2(colors[0], group === 'bomby' || group === 'finale' ? 0.022 : 0.024);

    this.owned = [];
    this.motion = [];
    this.trainX = 0;

    function owned(x) {
      if (x) self.owned.push(x);
      return x;
    }

    var geo = {
      box: owned(Momo.Diorama.building(1,1,1,.056)),
      cylinder: owned(new T.CylinderGeometry(1, 1, 1, 24)),
      ball: owned(new T.SphereGeometry(1, 16, 12)),
      ring: owned(new T.TorusGeometry(1, 0.065, 8, 40)),
      cone: owned(new T.ConeGeometry(1, 1, 12))
    };

    var materials = {};
    function material(color, luminous, extra) {
      var exKey = extra ? JSON.stringify(extra) : '';
      var key = color + '/' + !!luminous + '/' + exKey;
      if (materials[key]) return materials[key];
      var cfg = luminous
        ? Object.assign({ color: color }, extra || {})
        : Object.assign({ color: color, roughness: 0.56, metalness: color === colors[2] ? 0.28 : 0.08 }, extra || {});
      materials[key] = owned(luminous ? new T.MeshBasicMaterial(cfg) : new T.MeshStandardMaterial(cfg));
      return materials[key];
    }

    function prop(shape, color, x, y, z, sx, sy, sz, parent, luminous, extraMat) {
      var mesh = new T.Mesh(geo[shape] || shape, material(color, luminous, extraMat));
      mesh.position.set(x, y, z);
      mesh.scale.set(sx, sy, sz);
      (parent || scene).add(mesh);
      return mesh;
    }

    function mergedActor(parts, x, y, z, emissiveHex) {
      var g = owned(mergeParts(parts));
      if (!g) return null;
      var m = owned(new T.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.52,
        metalness: 0.10,
        emissive: emissiveHex || 0x000000,
        emissiveIntensity: emissiveHex ? 0.25 : 0
      }));
      var mesh = new T.Mesh(g, m);
      mesh.position.set(x || 0, y || 0, z || 0);
      scene.add(mesh);
      return mesh;
    }

    function cloneModel(source, size, x, y, z, height) {
      if (!source) return null;
      var root = new T.Group();
      var copy = source.clone(true);
      copy.position.set(0, 0, 0);
      copy.visible = true;
      copy.traverse(function (o) { o.visible = true; });
      root.add(copy);
      root.updateMatrixWorld(true);
      var bounds = new T.Box3().setFromObject(root);
      var ext = bounds.getSize(new T.Vector3());
      var center = bounds.getCenter(new T.Vector3());
      var scale = size / Math.max(0.01, height ? ext.y : Math.max(ext.x, ext.z));
      copy.position.sub(new T.Vector3(center.x, bounds.min.y, center.z));
      root.scale.setScalar(scale);
      root.position.set(x, y, z);
      scene.add(root);
      return root;
    }

    function train(idx, x, y, z, length) {
      var slot = (board._trains && (board._trains[idx] || board._trains[0])) || null;
      var model = slot && cloneModel(slot.glbTrainNode || slot.procTrainMesh, length, x, y, z, false);
      if (model) model.rotation.y = -Math.PI / 2;
      return model;
    }

    function motion(fn) {
      self.motion.push(fn);
    }

    function lights(isDark) {
      if (group === 'goal' || data.effect === 'wind') {
        scene.add(new T.HemisphereLight(0xfff6e4, 0x8096af, .73));
        var keyLight = new T.DirectionalLight(0xffedd6, .96);
        keyLight.position.set(-4, 8, 6);
        scene.add(keyLight);
        return;
      }
      scene.add(new T.HemisphereLight(isDark ? 0xa5b4fc : 0xfff4d9, isDark ? 0x1e1b4b : 0x7a8ca8, isDark ? 0.95 : 1.18));
      var sun = new T.DirectionalLight(isDark ? 0xe0e7ff : 0xffedce, isDark ? 1.45 : 1.75);
      sun.position.set(-5, 9, 7);
      scene.add(sun);
      var rim = new T.DirectionalLight(isDark ? 0xf43f5e : 0xb7e2ff, isDark ? 1.15 : 1.05);
      rim.position.set(5, 4, -7);
      scene.add(rim);
    }

    function instances(shape, color, transforms, luminous, colorList) {
      var mesh = new T.InstancedMesh(geo[shape], material(color, luminous), transforms.length);
      var o = new T.Object3D();
      var cTmp = new T.Color();
      for (var i = 0; i < transforms.length; i++) {
        var v = transforms[i];
        o.position.set(v[0], v[1], v[2]);
        o.scale.set(v[3], v[4], v[5]);
        o.rotation.set(v[8] || 0, v[6] || 0, v[7] || 0);
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
        if (colorList && colorList[i] != null) {
          cTmp.setHex(colorList[i]);
          mesh.setColorAt(i, cTmp);
        }
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      scene.add(mesh);
      owned(mesh);
      return mesh;
    }

    function track(z, yOff, length, parent) {
      var y = yOff || 0;
      var len = length || 42;
      var dst = parent || scene;
      prop('box', 0x647881, 0, y - 0.05, z, len, 0.16, 1.18, dst);
      prop('box', 0xcbd5e1, 0, y + 0.14, z - 0.38, len, 0.10, 0.075, dst);
      prop('box', 0xcbd5e1, 0, y + 0.14, z + 0.38, len, 0.10, 0.075, dst);
      for (var railSide of [-1,1]) prop('box',0x39485b,0,y+.102,z+railSide*.38,len,.048,.163,dst);
      var ties = [];
      var half = Math.floor(len * 0.9);
      for (var i = -half; i <= half; i++) {
        ties.push([i * 0.53, y + 0.045, z, 0.14, 0.14, 1.10]);
      }
      var tiesMesh = new T.InstancedMesh(geo.box, material(0x795846, false), ties.length);
      var o = new T.Object3D();
      for (var k = 0; k < ties.length; k++) {
        var v = ties[k];
        o.position.set(v[0], v[1], v[2]);
        o.scale.set(v[3], v[4], v[5]);
        o.updateMatrix();
        tiesMesh.setMatrixAt(k, o.matrix);
      }
      tiesMesh.instanceMatrix.needsUpdate = true;
      dst.add(tiesMesh);
      owned(tiesMesh);
    }

    function addFujiAndClouds(baseY) {
      var fy = baseY || 0;
      prop(owned(Momo.Diorama.fuji()),0xffffff,-6.5,fy,-18,3.86,3.47,3.37,null,false,{vertexColors:true});
      // Drifting 3D clouds
      var cloudSpecs = [
        [-11, fy + 5.8, -14, 1.4], [-3, fy + 6.4, -16, 1.1], [6.5, fy + 5.5, -15, 1.3], [11, fy + 6.1, -13, 1.0]
      ];
      var cloudParts = [];
      for (var ci = 0; ci < cloudSpecs.length; ci++) {
        var cs = cloudSpecs[ci];
        cloudParts.push([cs[0], cs[1], cs[2], cs[3] * 1.4, cs[3] * 0.65, cs[3] * 0.8]);
        cloudParts.push([cs[0] - cs[3] * 0.9, cs[1] - 0.15, cs[2], cs[3] * 0.95, cs[3] * 0.55, cs[3] * 0.7]);
        cloudParts.push([cs[0] + cs[3] * 0.9, cs[1] - 0.12, cs[2], cs[3] * 0.95, cs[3] * 0.55, cs[3] * 0.7]);
      }
      var cloudsMesh = instances('ball', 0xffffff, cloudParts, true);
      motion(function (t) {
        cloudsMesh.position.x = Math.sin(t * 0.25) * 0.8;
      });
    }

    function addSakuraCountryside(hasSakura) {
      prop('box', 0x9ec479, 0, -0.26, -4, 86, 0.34, 64);
      var hills = [];
      var trunks = [];
      var crowns = [];
      var crownCols = [];
      for (var i = 0; i < 19; i++) {
        var x = i * 2.9 - 27;
        var z = -10.5 - (i % 3) * 2.1;
        hills.push([x, -0.5, z, 3 + (i % 4), 2.1 + ((i * 7) % 5) * 0.45, 3.1]);
        var tx = x + 0.65;
        var tz = -5.6 - (i % 2) * 1.45;
        var isSak = hasSakura && (i % 2 === 0 || i % 5 === 1);
        trunks.push([tx, 0.45, tz, 0.13, 0.95, 0.13]);
        crowns.push([tx, 1.25, tz, isSak ? 0.82 : 0.68, isSak ? 0.78 : 0.82, isSak ? 0.82 : 0.68]);
        crownCols.push(isSak ? (i % 4 === 0 ? 0xff9ec5 : 0xffb7d5) : 0x6db36c);
      }
      instances('ball', 0x65a18a, hills);
      instances('cylinder', 0x7c543e, trunks);
      geo.grove = geo.grove || owned(Momo.Diorama.canopy(true).scale(2.32,2.72,2.32));
      instances('grove', 0xffffff, crowns, false, crownCols);
    }

    function addParticles(colorsArr, style, count, originFn) {
      var gType = style === 'steam' || style === 'firework' ? 'ball' : (style === 'koban' ? 'cylinder' : 'box');
      var mat = owned(new T.MeshBasicMaterial({ color: 0xffffff }));
      var mesh = new T.InstancedMesh(geo[gType], mat, count);
      mesh.frustumCulled = false;
      var cTmp = new T.Color();
      for (var i = 0; i < count; i++) {
        cTmp.setHex(colorsArr[i % colorsArr.length]);
        mesh.setColorAt(i, cTmp);
      }
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      scene.add(mesh);
      owned(mesh);
      var dummy = new T.Object3D();
      motion(function (t, p) {
        for (var i = 0; i < count; i++) {
          var phase = (t * (style === 'steam' ? 0.75 : 0.34) + i * 0.618) % 1;
          if (style === 'steam') {
            var ox = originFn ? originFn() : self.trainX;
            var k = (0.09 + phase * 0.34) * (1 - phase * 0.45);
            dummy.position.set(ox - 1.18 + phase * 0.85, 1.28 + phase * 1.75, 0.82 + 0.12 * Math.sin(i));
            dummy.scale.setScalar(k);
            dummy.rotation.set(phase * 2, phase * 3, i);
          } else if (style === 'koban') {
            var a = i * 1.7 + t * 2.2;
            var rad = 0.9 + phase * 2.3;
            dummy.position.set(Math.cos(a) * rad, 0.3 + Math.sin(phase * Math.PI) * 2.5, Math.sin(a) * rad * 0.7);
            dummy.rotation.set(t * 4 + i, t * 3 + i, phase * 5);
            dummy.scale.set(0.18, 0.035, 0.11);
          } else {
            var spread = style === 'stars' ? 16 : 9.5;
            var drift = style === 'sakura' ? Math.sin(t * 2 + i) * 1.4 : 0;
            dummy.position.set(Math.sin(i * 15.7 + phase * 0.7) * spread + drift, 6.8 - phase * 7.8, Math.cos(i * 2.9) * 3.8 - 1.5);
            var sz = style === 'stars' ? 0.05 : 0.11;
            dummy.scale.set(sz * (style === 'sakura' ? 1.4 : 1.2), sz * 0.45, sz * 0.85);
            dummy.rotation.set(i + phase * 4, phase * 6, phase * 5 + i);
          }
          dummy.updateMatrix();
          mesh.setMatrixAt(i, dummy.matrix);
        }
        mesh.instanceMatrix.needsUpdate = true;
      });
      return mesh;
    }

    function cloneSubjectForm(form) {
      if (form === 'mini' && board._miniProcGroup) return cloneModel(board._miniProcGroup, 2.25, 0, 0.04, 0, true);
      if (form === 'pokon' && board._pokonProcGroup) return cloneModel(board._pokonProcGroup, 2.55, 0, 0.04, 0, true);
      if (form === 'big' && board._bigProcGroup) return cloneModel(board._bigProcGroup, 3.25, 0, 0.04, 0, true);
      if (form === 'king' && board._kingProcGroup) return cloneModel(board._kingProcGroup, 3.05, 0, 0.04, 0, true);
      if (form === 'destroy' && board._destroyProcGroup) return cloneModel(board._destroyProcGroup, 3.05, 0, 0.04, 0, false);
      var normalObj = cloneModel(board._bombyGlbNode || board._bombyProcGroup, 2.65, 0, 0.04, 0, true);
      if (normalObj && board._bombyGlbNode && normalObj.children[0]) {
        normalObj.children[0].rotation.x += 0.14;
      }
      return normalObj;
    }

    function animateClonedSubParts(root, t) {
      if (!root) return;
      root.traverse(function (obj) {
        if (!obj.userData) return;
        if (obj.userData.animRole === 'pokonWind1') {
          obj.rotation.y = t * 5.2;
          obj.rotation.z = 0.24 + Math.sin(t * 3.1) * 0.10;
        } else if (obj.userData.animRole === 'pokonWind2') {
          obj.rotation.y = -t * 4.3;
          obj.rotation.z = -0.28 + Math.cos(t * 2.7) * 0.10;
        } else if (obj.userData.animRole === 'bigDiceOrbit') {
          obj.rotation.y = t * 2.4;
          obj.position.y = 1.18 + Math.sin(t * 3.2) * 0.10;
        } else if (obj.userData.animRole === 'bigOrbitDie') {
          obj.rotation.x = t * 3.0;
          obj.rotation.z = t * 2.4;
        }
      });
    }

    function createRedWhiteDie(size, x, y, z) {
      var cube = Momo.Diorama.rounded(size,size,size,size*.149,3);
      var pip1 = new T.CylinderGeometry(size * 0.22, size * 0.22, size * 0.05, 14);
      var pipS = new T.CylinderGeometry(size * 0.095, size * 0.095, size * 0.05, 10);
      var half = size * 0.495;
      var parts = [
        { geo: cube, color: 0xf8fafc, matrix: makeMat4(0, 0, 0) },
        { geo: pip1, color: 0xef4444, matrix: makeMat4(0, half, 0) },
        { geo: pip1, color: 0xef4444, matrix: makeMat4(0, 0, half, Math.PI / 2, 0, 0) },
        { geo: pipS, color: 0x0f172a, matrix: makeMat4(half, size * 0.2, size * 0.2, 0, 0, Math.PI / 2) },
        { geo: pipS, color: 0x0f172a, matrix: makeMat4(half, -size * 0.2, -size * 0.2, 0, 0, Math.PI / 2) },
        { geo: pipS, color: 0x0f172a, matrix: makeMat4(-half, size * 0.2, -size * 0.2, 0, 0, Math.PI / 2) },
        { geo: pipS, color: 0x0f172a, matrix: makeMat4(-half, 0, 0, 0, 0, Math.PI / 2) },
        { geo: pipS, color: 0x0f172a, matrix: makeMat4(-half, -size * 0.2, size * 0.2, 0, 0, Math.PI / 2) },
        { geo: pipS, color: 0x0f172a, matrix: makeMat4(-size * 0.18, size * 0.18, -half, Math.PI / 2, 0, 0) },
        { geo: pipS, color: 0x0f172a, matrix: makeMat4(size * 0.18, size * 0.18, -half, Math.PI / 2, 0, 0) },
        { geo: pipS, color: 0x0f172a, matrix: makeMat4(-size * 0.18, -size * 0.18, -half, Math.PI / 2, 0, 0) },
        { geo: pipS, color: 0x0f172a, matrix: makeMat4(size * 0.18, -size * 0.18, -half, Math.PI / 2, 0, 0) }
      ];
      var m = mergedActor(parts, x, y, z);
      cube.dispose(); pip1.dispose(); pipS.dispose();
      return m;
    }

    function createBlackDie(size, x, y, z) {
      var cube = Momo.Diorama.rounded(size,size,size,size*.149,3);
      var pip1 = new T.CylinderGeometry(size * 0.22, size * 0.22, size * 0.05, 14);
      var pipS = new T.CylinderGeometry(size * 0.095, size * 0.095, size * 0.05, 10);
      var half = size * 0.495;
      var parts = [
        { geo: cube, color: 0x111827, matrix: makeMat4(0, 0, 0) },
        { geo: pip1, color: 0xf43f5e, matrix: makeMat4(0, half, 0) },
        { geo: pip1, color: 0xf43f5e, matrix: makeMat4(0, 0, half, Math.PI / 2, 0, 0) },
        { geo: pipS, color: 0xfacc15, matrix: makeMat4(half, size * 0.2, size * 0.2, 0, 0, Math.PI / 2) },
        { geo: pipS, color: 0xfacc15, matrix: makeMat4(half, -size * 0.2, -size * 0.2, 0, 0, Math.PI / 2) },
        { geo: pipS, color: 0xfacc15, matrix: makeMat4(-half, size * 0.2, -size * 0.2, 0, 0, Math.PI / 2) },
        { geo: pipS, color: 0xfacc15, matrix: makeMat4(-half, 0, 0, 0, 0, Math.PI / 2) },
        { geo: pipS, color: 0xfacc15, matrix: makeMat4(-half, -size * 0.2, size * 0.2, 0, 0, Math.PI / 2) }
      ];
      var m = mergedActor(parts, x, y, z, 0x3b0764);
      cube.dispose(); pip1.dispose(); pipS.dispose();
      return m;
    }

    function createMiniHouse(colorWall, colorRoof, x, y, z) {
      var w = Momo.Diorama.building(.451,.36,.44,.046);
      var eave = Momo.Diorama.building(.53,.054,.53,.047);
      var r = new T.CylinderGeometry(.064,.389,.31,4);
      var door = new T.BoxGeometry(0.11, 0.17, 0.04);
      var win = new T.BoxGeometry(0.10, 0.10, 0.04);
      var m = mergedActor([
        { geo: w, color: colorWall, matrix: makeMat4(0, 0.17, 0) },
        { geo: eave, color: 0xf8fafc, matrix: makeMat4(0, 0.35, 0) },
        { geo: r, color: colorRoof, matrix: makeMat4(0, 0.49, 0, 0, Math.PI / 4, 0) },
        { geo: door, color: 0x78350f, matrix: makeMat4(-0.08, 0.09, 0.21) },
        { geo: win, color: 0xfef08a, matrix: makeMat4(0.10, 0.20, 0.21) }
      ], x, y, z);
      w.dispose(); eave.dispose(); r.dispose(); door.dispose(); win.dispose();
      return m;
    }

    function createDais() {
      prop('cylinder', colors[1], 0, -0.48, 0, 13.5, 0.62, 9.5);
      prop('cylinder', colors[2], 0, -0.19, 0, 6.8, 0.12, 4.3);
      prop('cylinder', colors[1], 0, -0.07, 0, 6.5, 0.14, 4.1);
      for (var j = 0; j < 2; j++) {
        var arch = prop('ring', j ? colors[1] : colors[2], 0, 1.6, -4.3 - j, 5.4 + j, 4.5 + j, 1);
        arch.rotation.z = 0.16 * j;
      }
      var bulbs = [];
      for (var i = 0; i < 25; i++) {
        var a = (Math.PI * i) / 24;
        bulbs.push([5.4 * Math.cos(a), 1.6 + 4.5 * Math.sin(a), -4.15, 0.09, 0.09, 0.09]);
      }
      instances('ball', 0xffe7a0, bulbs, true);
    }

    var idx = Number.isInteger(data.actorIdx) ? data.actorIdx : ((Momo.App && Momo.App._turnActorIdx) || 0);
    var reduced = isReducedMotion();
    var low = isLowSpec(board);
    var target = new T.Vector3(0, 1.32, 0);
    var startX = 3.5;
    var endX = 1.2;
    var camY = 3.0;
    var camZ = 9.8;
    var customCam = null;

    lights((group === 'bomby' && data.effect !== 'wind') || group === 'finale');

    // -------------------------------------------------------------------------
    // 1. GOAL STAGE (Sunlit platform, goal_station.glb, sakura, Mt. Fuji, kusudama, train.glb + steam + confetti)
    // -------------------------------------------------------------------------
    if (group === 'goal') {
      addSakuraCountryside(true);
      addFujiAndClouds(0);
      track(0.85, 0, 44);
      var station = cloneModel(board._goalStationGlbNode || board._goalHouseMesh, 4.3, -1.65, 0.04, -2.1, false);
      if (station) station.rotation.y = 0.10;
      // Sunlit station platform with golden tactile safety strip
      prop('box', 0xe5d6be, 0, 0.18, -0.92, 11.5, 0.36, 1.12);
      prop('box', 0xfacc15, 0, 0.37, -0.45, 11.5, 0.04, 0.12);

      // 3D Kusudama overhead that splits open at 'at-station' / 'grant'
      var kusuGroup = new T.Group();
      kusuGroup.position.set(2.85, 2.85, 0.15);
      kusuGroup.scale.setScalar(0.82);
      scene.add(kusuGroup);
      prop('cylinder', 0x9b7944, 0, 1.2, 0, 0.03, 2.2, 0.03, kusuGroup);
      var halfGeoL = owned(new T.SphereGeometry(.62,22,18,0,Math.PI,0,Math.PI));
      halfGeoL.rotateY(-Math.PI / 2);
      var halfGeoR = owned(new T.SphereGeometry(.62,22,18,0,Math.PI,0,Math.PI));
      halfGeoR.rotateY(Math.PI / 2);
      var kMatGold = material(0xfacc15, false, { side: T.DoubleSide });
      var kMatRed = material(0xe11d48, false, { side: T.DoubleSide });
      var kLeft = new T.Group();
      kLeft.position.set(0, 0.5, 0);
      var kLM = new T.Mesh(halfGeoL, kMatGold);
      kLM.position.set(0, -0.5, 0);
      kLeft.add(kLM);
      var kLRing = prop('ring', 0xe11d48, 0, -0.5, 0, 0.64, 0.64, 0.64, kLeft);
      kLRing.rotation.y = Math.PI / 2;
      kusuGroup.add(kLeft);

      var kRight = new T.Group();
      kRight.position.set(0, 0.5, 0);
      var kRM = new T.Mesh(halfGeoR, kMatRed);
      kRM.position.set(0, -0.5, 0);
      kRight.add(kRM);
      kusuGroup.add(kRight);

      var pennant = document.createElement('canvas');
      pennant.width = 144; pennant.height = 384;
      var ink = pennant.getContext('2d');
      ink.fillStyle = '#fff4cb'; ink.fillRect(0, 0, 144, 384);
      ink.strokeStyle = '#c63437'; ink.lineWidth = 10;
      ink.strokeRect(6, 6, 132, 372);
      ink.font = '900 90px sans-serif'; ink.textAlign = 'center';
      ['祝', '到', '着'].forEach(function (letter, j) {
        ink.fillStyle = j ? '#173b5f' : '#c9293a';
        ink.fillText(letter, 72, 108 + j * 116);
      });
      var bannerDrop = new T.Mesh(owned(new T.PlaneGeometry(.56, 1.5)),
        owned(new T.MeshBasicMaterial({ map: owned(new T.CanvasTexture(pennant)), side: T.DoubleSide })));
      kusuGroup.add(bannerDrop);
      bannerDrop.position.z = .05;
      bannerDrop.scale.y = 0.01;
      bannerDrop.visible = false;

      var engine = train(idx, 5.4, 0.18, 0.85, 3.5);
      // Platform sign with the confirmed destination.
      var sCv = document.createElement('canvas');
      sCv.width = 512; sCv.height = 224;
      var sCtx = sCv.getContext('2d');
      sCtx.fillStyle = '#f8fafc';
      sCtx.fillRect(0, 0, 512, 224);
      sCtx.strokeStyle = '#1e293b';
      sCtx.lineWidth = 14;
      sCtx.strokeRect(7, 7, 498, 210);
      sCtx.fillStyle = '#0f172a';
      sCtx.textAlign = 'center';
      sCtx.textBaseline = 'middle';
      var stShort = String(data.stationName || data.title || '目的地').replace(/\s*(?:に)?到着[！!]*$/, '').trim().slice(0, 10) || '目的地';
      var signFontPx = 80;
      while (signFontPx > 34) {
        sCtx.font = '900 ' + signFontPx + 'px sans-serif';
        if (sCtx.measureText(stShort).width <= 452) break;
        signFontPx -= 4;
      }
      sCtx.fillText(stShort, 256, 86);
      sCtx.fillStyle = '#16a34a';
      sCtx.fillRect(14, 152, 484, 58);
      sCtx.fillStyle = '#ef4444';
      sCtx.beginPath();
      sCtx.arc(256, 181, 14, 0, TAU);
      sCtx.fill();
      sCtx.fillStyle = '#ffffff';
      sCtx.font = '900 32px sans-serif';
      sCtx.fillText('ようこそ', 127, 181);
      sCtx.fillText('一番乗り', 385, 181);
      sCtx.font = '900 28px sans-serif';
      sCtx.fillText('◀', 38, 181);
      sCtx.fillText('▶', 474, 181);
      var signTex = owned(new T.CanvasTexture(sCv));
      signTex.minFilter = T.LinearFilter;
      var signFace = new T.Mesh(
        owned(new T.PlaneGeometry(3.2, 1.4)),
        owned(new T.MeshBasicMaterial({ map: signTex, side: T.DoubleSide }))
      );
      signFace.scale.setScalar(.83);
      signFace.position.set(-1.95, 2.22, -0.52);
      scene.add(signFace);
      prop('box', 0x334155, -2.95, 1.35, -0.68, 0.14, 2.3, 0.14);
      prop('box', 0x334155, -0.55, 1.35, -0.68, 0.14, 2.3, 0.14);

      // Locomotive glowing headlight beam sweeping onto the platform
      var beamGroup = null;
      if (engine) {
        beamGroup = new T.Group();
        beamGroup.position.set(-2.9, 0.78, 0);
        var beamCone = new T.Mesh(
          owned(new T.ConeGeometry(1.15, 3.6, 16, 1, true)),
          owned(new T.MeshBasicMaterial({
            color: 0xfffbeb,
            transparent: true,
            opacity: 0.24,
            blending: T.AdditiveBlending,
            depthWrite: false,
            side: T.DoubleSide
          }))
        );
        beamCone.rotation.z = -Math.PI / 2;
        beamGroup.add(beamCone);
        engine.add(beamGroup);
      }

      // Cheering 3D platform crowd (12 colorful onlookers + TV camera crew)
      var crowdCols = [0xec4899, 0x3b82f6, 0xf59e0b, 0x22c55e, 0xa855f7, 0xef4444];
      var pBodyGeo = new T.CylinderGeometry(.153,.195,.476,12);
      var pHeadGeo = new T.SphereGeometry(.161,12,9);
      var camBoxGeo = Momo.Diorama.building(.32,.221,.395,.041);
      var boomGeo = new T.CylinderGeometry(0.06, 0.06, 0.55, 8);
      var hairCap = owned(new T.SphereGeometry(.171,12,7,0,Math.PI*2,0,1.17));
      var crowdGroups = [];
      for (var cg = 0; cg < 3; cg++) {
        var cParts = [];
        for (var ci = 0; ci < 4; ci++) {
          var cx = -4.2 + (cg * 4 + ci) * 0.72;
          var cz = -0.35 - ((ci + cg) % 2) * 0.24;
          var colC = crowdCols[(cg * 4 + ci) % crowdCols.length];
          var hair = [0x38293a,0x562915,0x152444,0x864327][ci];
          var skin = [0xffd1a1,0xe19971,0xffb987,0xffcfab][(cg+ci)%4];
          function person(g,c,x,y,z,sx,sy,sz,rz) {
            cParts.push({geo:g,color:c,matrix:makeMat4(cx+x,y,cz+z,0,0,rz||0,sx,sy,sz)});
          }
          person(pBodyGeo,colC,0,.701,0,.879,.596,.83);
          person(pHeadGeo,skin,0,.974,0,1.09,1,1);
          person(hairCap,hair,0,.986,-.005,1.118,1.076,1.039);
          for(var side of [-1,1]) {
            person(pBodyGeo,0x192740,side*.068,.478,0,.293,.415,.354);
            person(pHeadGeo,0x272032,side*.064,.968,.147,.104,.148,.104);
            person(pHeadGeo,hair,side*.154,1.013,.004,.208,.479,.631);
            person(pBodyGeo,colC,side*.193,.784,0,.252,.449,.296,-side*.747);
            person(pHeadGeo,skin,side*.276,.886,.003,.31,.325,.307);
          }
          person(pHeadGeo,0x8a3933,0,.918,.151,.173,.065,.06);
          person(pBodyGeo,0xffeded,0,.811,0,.931,.088,.905);
        }
        if (cg === 2) {
          cParts.push({ geo: camBoxGeo, color: 0x0f172a, matrix: makeMat4(3.65, 0.88, -0.22, 0, -0.35, 0) });
          cParts.push({ geo: boomGeo, color: 0xc084fc, matrix: makeMat4(3.45, 1.32, -0.28, 0.25, 0, 0.85) });
        }
        var cMesh = mergedActor(cParts, 0, 0, 0);
        if (cMesh) crowdGroups.push(cMesh);
      }
      pBodyGeo.dispose(); pHeadGeo.dispose(); camBoxGeo.dispose(); boomGeo.dispose();

      addParticles([0xfffaf0, 0xffffff], 'steam', low ? 5 : 10, function () { return self.trainX; });
      var confettiMesh = addParticles([0xffc760, 0xff6b9d, 0x38bdf8, 0x4ade80], 'sakura', low ? 18 : 54);
      confettiMesh.visible = false;

      motion(function (t, p, cut) {
        var arriveP = reduced ? 1 : Math.min(1, p / .36);
        self.trainX = 5.5 - 5.35 * (1 - Math.pow(1 - arriveP, 2.15));
        if (beamGroup) beamGroup.visible = arriveP < .85;
        if (engine) engine.position.x = self.trainX;
        for (var cgi = 0; cgi < crowdGroups.length; cgi++) {
          crowdGroups[cgi].position.y = Math.abs(Math.sin(t * 6.5 + cgi * 1.1)) * 0.16;
        }
        var splitOpen = cut === 'at-station' || cut === 'grant';
        var openAng = splitOpen ? (reduced ? 0.92 : Math.min(0.95, Math.max(0, (p - .31) * 7.8))) : 0;
        kLeft.rotation.z = -openAng;
        kRight.rotation.z = openAng;
        kusuGroup.rotation.y = Math.sin(t * 1.4) * 0.18;
        if (openAng > 0.25) {
          bannerDrop.visible = true;
          var fall = reduced ? 1 : Math.min(1, Math.max(0, (p - .35) * 6));
          bannerDrop.scale.y = 1 - Math.pow(1 - fall, 3);
          bannerDrop.position.y = -.12 - bannerDrop.scale.y * .75;
          bannerDrop.rotation.z = reduced ? 0 : Math.sin(t * 6) * .055;
          confettiMesh.visible = true;
        }
      });
      customCam = function (cam, t, p, aspect) {
        var glide = reduced ? 1 : 1 - Math.pow(1 - Math.min(1, p / .56), 3);
        var portrait = Math.max(1, 1.31 / aspect);
        cam.fov = 37;
        cam.position.set(3.7 - glide * 2.5, 3.15 - glide * .42, (10.5 - glide * .95) * portrait);
        cam.lookAt(1.4 * (1 - glide), 1.18, 0);
      };

    // -------------------------------------------------------------------------
    // 2. SETTLEMENT STAGE (Cut1 sakura viaduct; Cut2 4P rising coin towers; Cut3 ranked train parade)
    // -------------------------------------------------------------------------
    } else if (group === 'settlement') {
      addSakuraCountryside(true);
      addFujiAndClouds(0.4);

      // Elevated sakura viaduct bridge
      var viaductGroup = new T.Group();
      scene.add(viaductGroup);
      prop('box', 0xd6d3d1, 0, 1.02, -0.6, 40, 0.28, 1.55, viaductGroup);
      prop('box', 0xb8b2a8, 0, 1.24, -1.32, 40, 0.22, 0.12, viaductGroup);
      prop('box', 0xb8b2a8, 0, 1.24, 0.12, 40, 0.22, 0.12, viaductGroup);
      for (var pIdx = -3; pIdx <= 3; pIdx++) {
        prop('box', 0xa8a29e, pIdx * 4.2, 0.45, -0.6, 0.65, 1.0, 1.15, viaductGroup);
      }
      track(-0.6, 1.18, 40, viaductGroup);

      var viaductTrain = train(idx, 5.2, 1.32, -0.6, 3.2);
      if (viaductTrain) viaductGroup.add(viaductTrain);
      addParticles([0xffb7d5, 0xffd1e3, 0xfbc774], 'sakura', low ? 16 : 44);

      // Cut 2: 4-player 3D golden coin towers rising proportionally to annual income
      var ranks = getEngineRankings(data);
      var maxIncome = 1;
      for (var ri = 0; ri < ranks.length; ri++) {
        maxIncome = Math.max(maxIncome, Math.abs(ranks[ri].annualIncome || 0), 1000);
      }
      var coinGroup = new T.Group();
      coinGroup.visible = false;
      scene.add(coinGroup);
      var towerEntries = [];
      var pCount = Math.max(2, Math.min(4, ranks.length || 4));
      for (var ti = 0; ti < pCount; ti++) {
        var rRow = ranks[ti] || { idx: ti, annualIncome: (4 - ti) * 2000 };
        var tx = (ti - (pCount - 1) * 0.5) * 1.95;
        var pColHex = getPlayerHexNum(rRow.idx);
        prop('cylinder', pColHex, tx, 0.08, 1.0, 0.64, 0.16, 0.64, coinGroup);
        prop('ring', 0xfacc15, tx, 0.18, 1.0, 0.66, 0.66, 0.66, coinGroup, true).rotation.x = -Math.PI / 2;
        var ratio = Math.max(0.10, Math.min(1.0, Math.max(0, rRow.annualIncome || 0) / maxIncome));
        var targetH = 0.28 + ratio * 2.65;
        var isNeg = (rRow.annualIncome || 0) < 0;
        var colStack = prop('cylinder', isNeg ? 0xef4444 : 0xfacc15, tx, 0.2, 1.0, 0.44, 0.05, 0.44, coinGroup);
        var capCoin = prop('cylinder', isNeg ? 0xfca5a5 : 0xfef08a, tx, 0.24, 1.0, 0.46, 0.06, 0.46, coinGroup, true);
        towerEntries.push({ stack: colStack, cap: capCoin, targetH: targetH });
      }

      // Cut 3: Ranked 3D train parade
      var paradeGroup = new T.Group();
      paradeGroup.visible = false;
      scene.add(paradeGroup);
      var paradeTrains = [];
      for (var pi = 0; pi < pCount; pi++) {
        var pRow = ranks[pi] || { idx: pi };
        var pt = train(pRow.idx, 3.8 + pi * 2.8, 0.18, 0.8 + (pi % 2) * 0.95, 2.35);
        if (pt) {
          paradeGroup.add(pt);
          paradeTrains.push({ model: pt, rank: pi, baseZ: 0.8 + (pi % 2) * 0.95 });
        }
      }
      track(0.8, 0, 40, paradeGroup);
      track(1.75, 0, 40, paradeGroup);

      var incomeStartT = null;
      motion(function (t, p, cut) {
        var activeCut = cut || (p < 0.24 ? 'march' : (p < 0.64 ? 'income' : 'assets'));
        viaductGroup.visible = activeCut === 'march';
        coinGroup.visible = activeCut === 'income';
        paradeGroup.visible = activeCut === 'assets';

        if (activeCut === 'march') {
          self.trainX = 5.2 - (t * 2.3);
          if (viaductTrain) viaductTrain.position.x = self.trainX;
        } else if (activeCut === 'income') {
          if (incomeStartT === null) incomeStartT = Math.min(t, 0.95);
          var grow = reduced ? 1 : Math.min(1, Math.max(0.12, (t - incomeStartT) / 1.05));
          var easeGrow = 1 - Math.pow(1 - grow, 3);
          for (var cIdx = 0; cIdx < towerEntries.length; cIdx++) {
            var tw = towerEntries[cIdx];
            var curH = tw.targetH * easeGrow;
            tw.stack.scale.y = curH;
            tw.stack.position.y = 0.16 + curH * 0.5;
            tw.cap.position.y = 0.18 + curH;
          }
        } else {
          for (var ptIdx = 0; ptIdx < paradeTrains.length; ptIdx++) {
            var pTr = paradeTrains[ptIdx];
            pTr.model.position.x = 3.2 - t * 1.45 + pTr.rank * 2.65;
            pTr.model.position.z = pTr.baseZ;
          }
        }
      });
      camY = 2.65;
      startX = 2.8;
      endX = 0.2;
      camZ = 9.9;

    // -------------------------------------------------------------------------
    // 3. FINALE STAGE (Lit stadium dais, 4 stepped podiums, spotlight sweep, Peach Trophy, multi-burst aerial fireworks)
    // -------------------------------------------------------------------------
    } else if (group === 'finale') {
      var fRanks = getEngineRankings(data);
      var race = new T.Group();
      var podiumStage = new T.Group();
      scene.add(race);
      var racers = data.racers || [];
      var width = Math.max(1, racers.length) * 1.65;
      var gateZ = -11.5;
      var trackColor = 0xa3c3d0;
      var sleeperColor = 0x614e63;
      var laneMeshes = [];
      prop('box', 0x383745, 0, -.19, -11.7, width + 2.1, .35, 38, race);
      // The landscape batches share the stage's primitive geometry and materials.
      var scenery = {
        city: { mesh: new T.Group(), sky: 0xb2cddd, ground: 0x687e83 },
        homes: { mesh: new T.Group(), sky: 0xa3c7d9, ground: 0x689358 },
        lake: { mesh: new T.Group(), sky: 0x99b0ca, ground: 0x587963 },
        hills: { mesh: new T.Group(), sky: 0xdcb7a0, ground: 0x788658 }
      };
      var landscapeCuts = {
        'race-start': scenery.city, 'race-suburb': scenery.homes, 'race-kaiju': scenery.homes,
        'race-storm': scenery.lake, 'race-gate': scenery.hills, 'race-arrival': scenery.hills
      };
      var raceGround = prop('box', 0xffffff, 0, -0.68, -17, width + 62, .65, 78, race, true);
      raceGround.material = owned(raceGround.material.clone());
      function landscapeParts(land, shape, poses, shades, luminous) {
        land.mesh.add(instances(shape, 0xffffff, poses, luminous, shades));
      }

      var towers = [], towerShades = [], windows = [], windowShades = [];
      var houses = [], houseShades = [], roofs = [], roofShades = [];
      var homeFrames = [], frontGardens = [], streetMarks = [];
      var trees = [], trunks = [], mountains = [], mountainShades = [], reflections = [];
      var facade = [0x4b7893, 0x8bb2bb, 0xc99d88, 0x6789ac, 0xc1bdac];
      var paint = [0xf0e3be, 0xffc69a, 0xacc7d2, 0xe4ebd2];
      var roofPaint = [0x905746, 0x475e7b, 0x475e65, 0xa2714c];
      [-1, 1].forEach(function (side) {
        var edge = width / 2;
        prop('box', 0x555965, side * (edge + 2.85), -.29, -12, 2.1, .11, 43, scenery.city.mesh);
        prop('box', 0xd5c6a9, side * (edge + 1.65), -.24, -12, .36, .17, 43, scenery.city.mesh);
        prop('box', 0xbfb8a3, side * (edge + 2.25), -.28, -10, 1.16, .12, 39, scenery.homes.mesh);
        for (var mark = 0; mark < 15; mark++) {
          streetMarks.push([side * (edge + 2.85), -.228, 7 - mark * 2.7, .07, .014, .84]);
        }
        for (var block = 0; block < 9; block++) {
          var z = 8 - block * 4.15;
          var x = side * (edge + 5.2 + (block % 2) * 2.5);
          var h = 2.4 + ((block * 13 + side + 17) % 9) * .62;
          towers.push([x, h / 2 - .32, z, 2.35, h, 2.45]);
          towerShades.push(facade[block % facade.length]);
          for (var floor = .65; floor < h - .32; floor += .56) {
            windows.push([x, floor - .28, z + 1.237, 1.84, .17, .028],
              [x - side * 1.185, floor - .28, z, .028, .17, 1.82]);
            windowShades.push(block % 3 === 0 ? 0xffe5a6 : 0xb2d9f0, 0x9abdd4);
          }
          var houseX = side * (edge + 4.25 + block % 3 * .32);
          var houseZ = z + side * .51;
          houses.push([houseX, .17, houseZ, 1.55, 1.03, 1.34]);
          houseShades.push(paint[block % paint.length]);
          roofs.push([houseX, .82, houseZ, 1.12, .78, 1.12, Math.PI / 4]);
          roofShades.push(roofPaint[block % roofPaint.length]);
          homeFrames.push([houseX - side * .781, .34, houseZ - .29, .025, .31, .33],
            [houseX, .35, houseZ + .68, .31, .29, .024], [houseX + .53, -.06, houseZ + .68, .22, .49, .025]);
          frontGardens.push([houseX, -.32, houseZ, 2.06, .08, 1.82]);
          if (block % 2 === 0) {
            var rearX = houseX + side * 2.3;
            houses.push([rearX, .28, houseZ - .64, 1.6, 1.25, 1.46]);
            houseShades.push(paint[(block + 1) % paint.length]);
            roofs.push([rearX, .99, houseZ - .64, 1.16, .74, 1.16, Math.PI / 4]);
            roofShades.push(roofPaint[(block + 1) % roofPaint.length]);
            homeFrames.push([rearX, .48, houseZ + .102, .46, .36, .024]);
          }
          var treeX = side * (edge + 3.07);
          trees.push([treeX, .93, houseZ + 1.17, .47, .66, .46]);
          trunks.push([treeX, .18, houseZ + 1.17, .13, 1.02, .13]);
        }
        for (var ridge = 0; ridge < 14; ridge++) {
          var depth = 7 - ridge * 3.2;
          var slopeHeight = 2.5 + (ridge * 7 % 13) * .38;
          mountains.push([side * (edge + 9.1 + ridge % 3 * 2.8), slopeHeight * .38 - .32,
            depth, 6.5 + ridge % 4, slopeHeight, 5.9, ridge * .48]);
          mountainShades.push([0x698776, 0x75966a, 0x51756c][ridge % 3]);
        }
      });
      landscapeParts(scenery.city, 'box', towers, towerShades);
      landscapeParts(scenery.city, 'box', windows, windowShades, true);
      scenery.city.mesh.add(instances('box', 0xe6d3a5, streetMarks, true));
      landscapeParts(scenery.homes, 'box', houses, houseShades);
      geo.houseRoof = owned(new T.ConeGeometry(1, 1, 4));
      landscapeParts(scenery.homes, 'houseRoof', roofs, roofShades);
      scenery.homes.mesh.add(instances('box', 0x537981, homeFrames, true));
      scenery.homes.mesh.add(instances('box', 0x86a56a, frontGardens, true));
      scenery.homes.mesh.add(instances('ball', 0x3f7651, trees, false));
      landscapeParts(scenery.homes, 'cone', mountains.filter(function (v) { return v[2] < -16; }), mountainShades);
      scenery.homes.mesh.add(instances('box', 0x685341, trunks, false));
      landscapeParts(scenery.hills, 'cone', mountains, mountainShades);
      scenery.hills.mesh.add(instances('cone', 0x487851, trees.map(function (v) {
        return [v[0] * 1.25, .8, v[2], .65, 2.14, .65];
      }), false));
      prop('box', 0x377f9d, width / 2 + 9.9, -.28, -14, 15.5, .10, 45, scenery.lake.mesh, true);
      prop('box', 0x57a4ac, width / 2 + 2.82, -.219, -14, 1.32, .025, 44, scenery.lake.mesh, true);
      prop('box', 0xc3ad7a, width / 2 + 1.97, -.24, -14, .57, .15, 44, scenery.lake.mesh, true);
      prop('box', 0x89664f, width / 2 + 3.75, -.14, -2.8, 4.12, .13, .88, scenery.lake.mesh);
      scenery.lake.mesh.add(instances('box', 0x6a5145,
        [[width / 2 + 5.5, .07, -2.42, .13, .50, .13], [width / 2 + 5.5, .07, -3.18, .13, .50, .13]], false));
      for (var glint = 0; glint < 28; glint++) {
        reflections.push([width / 2 + 3.2 + (glint * 11 % 17) * .72, -.181,
          4.5 - glint * 1.39, .55 + glint % 4 * .25, .012, .05 + glint % 3 * .033]);
      }
      scenery.lake.mesh.add(instances('box', 0xbddde3, reflections, true));
      landscapeParts(scenery.lake, 'cone', mountains.filter(function (v) { return v[0] < 0; })
        .concat(mountains.filter(function (v) { return v[2] < -26; }).map(function (v) {
          return [v[0] + 4, v[1], v[2] - 6.5, v[3] * 1.4, v[4] * 1.2, v[5], v[6]];
        })), mountainShades);
      var clouds = [];
      for (var puff = 0; puff < 16; puff++) {
        clouds.push([-32 + puff * 4.4, 5.8 + puff % 3 * .42,
          -43 - (puff % 4) * 1.4, 3.9 + puff % 3, .36, 1.5]);
      }
      race.add(instances('ball', 0xe9f1f1, clouds, true));
      Object.keys(scenery).forEach(function (key) { race.add(scenery[key].mesh); });

      var pathLamps = [];
      for (var side = -1; side <= 1; side += 2) {
        for (var lamp = 0; lamp < 11; lamp++) {
          pathLamps.push([side * (width / 2 + 0.76), 0.21, 6.4 - lamp * 1.76, 0.20, 0.14, 0.28]);
        }
      }
      race.add(instances('box', 0x78dffe, pathLamps, true));
      var sleeperCount = 41;
      var tracks = new T.InstancedMesh(geo.box, owned(new T.MeshStandardMaterial({ roughness: 0.78 })), racers.length * (sleeperCount + 2));
      race.add(tracks);
      owned(tracks);
      var trackPose = new T.Object3D();
      var trackTint = new T.Color();
      var railIndex = 0;
      function trackPart(x, z, sx, sz, tint) {
        var rail = sz > 1;
        trackPose.position.set(x, rail ? 0.10 : 0.035, z);
        trackPose.scale.set(sx, rail ? 0.09 : 0.08, sz);
        trackPose.updateMatrix();
        tracks.setMatrixAt(railIndex, trackPose.matrix);
        tracks.setColorAt(railIndex++, trackTint.setHex(tint));
      }
      var winnerX = 0;
      racers.forEach(function (row, i) {
        var x = (i - (racers.length - 1) / 2) * 1.65;
        if (row.idx === data.actorIdx) winnerX = x;
        trackPart(x - 0.38, -11.2, .12, 37, trackColor);
        trackPart(x + 0.38, -11.2, .12, 37, trackColor);
        for (var tie = 0; tie < sleeperCount; tie++) trackPart(x, 6.9 - tie * 0.89, 1.30, 0.19, sleeperColor);
        var color = getPlayerHexNum(row.idx);
        var engine = train(row.idx, x, 0.15, 6.1, 1.28) ||
          prop('box', color, x, 0.38, 6.1, 0.85, 0.52, 1.22);
        engine.rotation.y = Math.PI;
        race.add(engine);
        prop('box', color, x, 0.16, 7.15, 1.35, 0.19, 0.30, race, true);
        var signal = prop('ball', 0xff6657, x + 0.59, 0.8, -9.30, 0.16, 0.16, 0.16, race, true);
        signal.material = owned(signal.material.clone());
        prop('box', 0x314b60, x + 0.59, 0.39, -9.30, 0.10, 0.78, 0.10, race);
        laneMeshes.push({ engine: engine, signal: signal, order: i, winner: row.idx === data.actorIdx });
      });
      var terminus = new T.Group();
      race.add(terminus);
      prop('box', 0x293959, 0, 2.32, gateZ, width + 0.22, 0.62, 0.72, terminus);
      prop('box', 0x71d8e5, 0, 2.56, gateZ + 0.36, width + 0.4, 0.09, 0.13, terminus, true);
      prop('box', 0x304764, 0, 2.64, gateZ - 1.35, width + 0.9, 0.18, 3.05, terminus);
      prop('box', 0xf5ca71, 0, 2.13, gateZ - 1.25, width + 0.2, 0.055, 2.45, terminus, true);
      prop('box', 0x6d859a, 0, 1.54, gateZ - 2.49, width + .80, 1.10, .18, terminus);
      prop('box', 0x395064, 0, .48, gateZ - 2.91, width + 1.1, .46, 1.55, terminus);
      var stationWindows = [];
      for (var pane = -width / 2 + .49; pane < width / 2; pane += .82) {
        stationWindows.push([pane, 1.57, gateZ - 2.386, .67, .53, .023]);
      }
      terminus.add(instances('box', 0xe3c38c, stationWindows, true));
      [-1, 1].forEach(function (side) {
        prop('box', 0x293959, side * width / 2, 1.00, gateZ, 0.45, 2.4, 0.68, terminus);
      });
      var exitLamp = prop('box', 0xffd564, winnerX, 0.19, gateZ, 1.30, 0.20, 0.82, race, true);
      var kaiju = cloneSubjectForm('king');
      if (kaiju) {
        kaiju.scale.multiplyScalar(0.75);
        kaiju.position.set(-width * 0.44, 0, -2);
        race.add(kaiju);
      }
      var rockGeometry = owned(new T.DodecahedronGeometry(1, 0));
      var rock = new T.Group();
      race.add(rock);
      rock.position.set(winnerX < 0 ? width * 0.42 : -width * 0.42, 0, -7.2);
      prop(rockGeometry, 0x534a86, 0, 1.3, 0, 1.35, 1.62, 1.14, rock);
      prop(rockGeometry, 0x8972bf, -0.66, 0.65, 0.32, 0.71, 0.94, 0.63, rock);
      [-1, 1].forEach(function (eye) {
        prop(rockGeometry, 0x71d8e5, eye * 0.33, 1.68, 0.89, 0.22, 0.14, 0.17, rock, true);
      });
      var storm = new T.Group();
      race.add(storm);
      for (var cloud = 0; cloud < 5; cloud++) {
        prop('ball', cloud % 2 ? 0x433461 : 0x362f51, (cloud - 2) * width / 5,
          3.4 + Math.sin(cloud) * 0.28, -3.6, width / 4.6, 0.52, 0.71, storm);
      }
      var lightning = new T.Group();
      storm.add(lightning);
      prop('box', 0xaeebff, 0.24, 2.76, -3.07, 0.09, 1.2, 0.09, lightning, true).rotation.z = -0.50;
      prop('box', 0xaeebff, 0.12, 1.97, -3.07, 0.09, 0.70, 0.09, lightning, true).rotation.z = 0.65;
      var raceActive = false;
      var raceArrival = false;
      var previousRaceCut;
      var raceView;
      motion(function (t, p, cut) {
        raceActive = !!cut && cut.indexOf('race-') === 0;
        raceArrival = cut === 'race-arrival';
        race.visible = raceActive;
        podiumStage.visible = !raceActive;
        if (cut !== previousRaceCut) {
          previousRaceCut = cut;
          raceView = landscapeCuts[cut];
          Object.keys(scenery).forEach(function (key) { scenery[key].mesh.visible = scenery[key] === raceView; });
          scene.background.setHex(raceView ? raceView.sky : colors[0]);
          scene.fog.color.copy(scene.background);
          if (raceView) raceGround.material.color.setHex(raceView.ground);
        }
        if (!raceActive) return;
        terminus.visible = cut === 'race-gate' || raceArrival;
        if (kaiju) {
          kaiju.visible = cut === 'race-kaiju';
          kaiju.position.y = reduced ? 0 : Math.min(0, (p - 0.13) * 9 - 0.48);
          kaiju.rotation.y = reduced ? 0.4 : Math.sin(t * 1.2) * 0.28;
        }
        storm.visible = cut === 'race-storm';
        lightning.visible = !reduced && Math.sin(t * 3.1) > 0.70;
        rock.visible = cut === 'race-gate' || raceArrival;
        exitLamp.visible = raceArrival;
        laneMeshes.forEach(function (lane) {
          // Hold position as each obstacle strikes, then regain speed on the available track.
          var progress = 1.85 * Math.min(p, .19) +
            1.9 * Math.max(0, Math.min(p, .33) - .23) +
            1.7 * Math.max(0, Math.min(p, .57) - .42);
          if (reduced) progress = { 'race-start': 0.08, 'race-suburb': 0.21, 'race-kaiju': 0.29, 'race-storm': 0.48,
            'race-gate': 0.73, 'race-arrival': 0.91 }[cut] || 0;
          var stopAt = 0.57 + (lane.order % 4) * 0.048;
          var distance = Math.min(progress * (0.97 + lane.order % 3 * 0.027), lane.winner ? 0.76 : stopAt);
          if (lane.winner && raceArrival) {
            var approach = Math.min(1, Math.max(0, (p - 0.62) / 0.075));
            distance = reduced ? 1 : 0.74 + 0.26 * (1 - Math.pow(1 - approach, 2));
          }
          lane.engine.position.z = 6.1 - 18.35 * distance;
          lane.signal.material.color.setHex(lane.winner && raceArrival ? 0x61ffb1 : 0xff6657);
        });
      });
      var baseline = new Set(scene.children);
      createDais();
      // The centre is reserved for first place. Every company gets its own step.
      var fCount = fRanks.length;
      var podiumOrder = [];
      for (var orderIdx = 0; orderIdx < fCount; orderIdx++) {
        if (orderIdx % 2) podiumOrder.push(orderIdx);
        else podiumOrder.unshift(orderIdx);
      }
      var podiumSlots = {};
      var pitch = Math.min(1.66, 9.6 / fCount);
      podiumOrder.forEach(function (rIdx, slotPos) {
        var rItem = fRanks[rIdx];
        var px = (slotPos - (fCount - 1) / 2) * pitch;
        var ph = rIdx === 0 ? 1.55 : Math.max(.38, 1.22 - rIdx * .13);
        var stepGroup = new T.Group();
        scene.add(stepGroup);
        stepGroup.position.x = px;
        var pCol = getPlayerHexNum(rItem.idx);
        prop('box', rIdx === 0 ? 0xeaa02c : 0x314568, 0, ph * .5, -.35, pitch * .9, ph, 1.12, stepGroup);
        prop('box', pCol, 0, ph + .04, -.35, pitch * .94, .09, 1.18, stepGroup, true);
        var numberCanvas = document.createElement('canvas');
        numberCanvas.width = numberCanvas.height = 128;
        var ctx = numberCanvas.getContext('2d');
        ctx.font = '900 108px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff9d8';
        ctx.fillText(String(rIdx + 1), 64, 105);
        var side = Math.min(.65, ph);
        var numeral = new T.Mesh(owned(new T.PlaneGeometry(side, side)), owned(new T.MeshBasicMaterial({
          map: owned(new T.CanvasTexture(numberCanvas)), transparent: true, depthWrite: false
        })));
        numeral.position.set(0, ph * .53, .225);
        stepGroup.add(numeral);
        var pTrain = train(rItem.idx, 0, ph + .09, -.35, pitch * .91);
        if (pTrain) {
          stepGroup.add(pTrain);
          pTrain.rotation.y = -.48;
        }
        podiumSlots[rIdx] = { x: px, h: ph, group: stepGroup, train: pTrain, appeared: null };
      });

      // Giant Golden Peach Trophy spinning behind 1st place
      var profile = [[0, 0], [0.54, 0.02], [0.54, 0.15], [0.24, 0.24], [0.15, 0.49], [0.18, 0.72], [0.50, 0.89], [0.70, 1.20], [0.79, 1.65], [0.83, 1.74], [0.73, 1.75], [0.66, 1.49], [0.49, 1.18], [0, 0.99]];
      var cupGeo = owned(new T.LatheGeometry(profile.map(function (v) { return new T.Vector2(v[0], v[1]); }), 30));
      var cupGroup = new T.Group();
      scene.add(cupGroup);
      prop(cupGeo, 0xf7ca63, 0, 0, 0, 1, 1, 1, cupGroup);
      prop('ring', 0xf7ca63, -0.75, 1.32, 0, 0.30, 0.32, 0.45, cupGroup);
      prop('ring', 0xf7ca63, 0.75, 1.32, 0, 0.30, 0.32, 0.45, cupGroup);
      prop('cylinder',0x1d3658,0,.044,0,.56,.111,.56,cupGroup);
      prop('ring',0xffe7a0,0,1.686,0,.817,.817,.931,cupGroup).rotation.x=Math.PI/2;
      prop('ball',0x234e68,0,1.258,.722,.219,.257,.066,cupGroup);
      prop('ring',0xffd56c,0,1.254,.743,.223,.267,.495,cupGroup);
      // Golden Peach emblem atop trophy
      for (var cheek of [-1,1]) prop('ball', 0xff85a3, cheek*.153, 2.021, 0, .331, .398, .384, cupGroup).rotation.z=-cheek*.28;
      prop('cone', 0x4ade80, 0.18, 2.46, 0, 0.14, 0.24, 0.14, cupGroup).rotation.z = -0.5;
      cupGroup.scale.setScalar(1.15);
      cupGroup.position.set(0, 0.65, -2.25);

      // Sweeping 3D Volumetric Spotlight
      var spotPivot = new T.Group();
      spotPivot.position.set(0, 6.8, -0.35);
      scene.add(spotPivot);
      var spotConeGeo = owned(new T.CylinderGeometry(0.14, 1.28, 7.0, 18, 1, true));
      var spotMat = owned(new T.MeshBasicMaterial({
        color: 0xfff4b8,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
        side: T.DoubleSide
      }));
      var spotCone = new T.Mesh(spotConeGeo, spotMat);
      spotCone.position.y = -3.45;
      spotPivot.add(spotCone);
      var spotFloor = prop('cylinder', 0xfff4b8, 0, 0.03, -0.35, 1.15, 0.02, 1.15, null, true, { transparent: true, opacity: 0.42 });

      // Multi-burst 3D aerial fireworks shells (gold / pink / cyan)
      var fwColors = [0xfbca67, 0xff4d94, 0x38bdf8];
      var fwCount = low ? 10 : 22;
      var fwShells = [];
      for (var fi = 0; fi < 3; fi++) {
        var fwMat = owned(new T.MeshBasicMaterial({ color: fwColors[fi] }));
        var fwMesh = new T.InstancedMesh(geo.ball, fwMat, fwCount);
        fwMesh.frustumCulled = false;
        scene.add(fwMesh);
        owned(fwMesh);
        var dirs = [];
        for (var di = 0; di < fwCount; di++) {
          var theta = (di / fwCount) * TAU * 1.618;
          var phi = Math.acos(1 - (2 * (di + 0.5)) / fwCount);
          dirs.push([Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta)]);
        }
        fwShells.push({
          mesh: fwMesh,
          dirs: dirs,
          ox: (fi - 1) * 3.1,
          oy: 2.85 + (fi % 2) * 0.85,
          oz: -4.6 - (fi % 2) * 0.7,
          offset: fi * 0.33
        });
      }
      var fwDummy = new T.Object3D();
      var spotCurX = 0;

      motion(function (t, p, cut) {
        if (raceActive) return;
        cupGroup.rotation.y = reduced ? 0.35 : t * 1.05;
        cupGroup.position.y = 0.65 + Math.sin(t * 1.8) * 0.12;

        var lowestShown = 99;
        var focusRank = -1;
        if (cut && /^place-(\d+)$/.test(cut)) {
          lowestShown = parseInt(RegExp.$1, 10) - 1;
          focusRank = lowestShown;
        } else if (cut === 'anticipation') {
          lowestShown = 1;
          focusRank = -2;
        } else if (cut === 'champion' || cut === 'highlights') {
          lowestShown = 0;
          focusRank = 0;
        }

        for (var rKey in podiumSlots) {
          if (!Object.prototype.hasOwnProperty.call(podiumSlots, rKey)) continue;
          var rNum = parseInt(rKey, 10);
          var sl = podiumSlots[rKey];
          sl.group.visible = rNum >= lowestShown;
          if (!sl.group.visible) continue;
          if (sl.appeared === null) sl.appeared = t;
          var rise = reduced ? 1 : Math.min(1, (t - sl.appeared) / .62);
          sl.group.position.y = -(sl.h + 1.5) * Math.pow(1 - rise, 3);
          if (sl.train) sl.train.rotation.y = -.46 - (1 - rise) * .94;

        }

        var targetSpotX = 0;
        if (focusRank >= 0 && podiumSlots[focusRank]) {
          targetSpotX = podiumSlots[focusRank].x;
        } else if (focusRank === -2) {
          targetSpotX = Math.sin(t * 4.5) * 2.2;
        } else {
          targetSpotX = Math.sin(t * 1.6) * 2.4;
        }
        spotCurX += (targetSpotX - spotCurX) * (reduced ? 1 : 0.18);
        spotPivot.rotation.z = Math.atan2(spotCurX, 6.8);
        spotFloor.position.x = spotCurX;
        spotFloor.position.y = (focusRank >= 0 && podiumSlots[focusRank]) ? (podiumSlots[focusRank].h + 0.095) : 0.03;

        var celebrate = cut === 'champion' || cut === 'highlights';
        cupGroup.visible = celebrate;
        for (var sIdx = 0; sIdx < fwShells.length; sIdx++) {
          var sh = fwShells[sIdx];
          sh.mesh.visible = celebrate;
          if (!celebrate) continue;
          var cyc = reduced ? 0.45 : ((t * 0.72 + sh.offset) % 1);
          var burstR = 0.30 + cyc * 2.55;
          var droop = cyc * cyc * 0.72;
          var pScale = Math.max(0.01, (1 - cyc) * 0.16);
          for (var k = 0; k < sh.dirs.length; k++) {
            var d = sh.dirs[k];
            fwDummy.position.set(sh.ox + d[0] * burstR, sh.oy + d[1] * burstR - droop, sh.oz + d[2] * burstR);
            fwDummy.scale.setScalar(pScale);
            fwDummy.updateMatrix();
            sh.mesh.setMatrixAt(k, fwDummy.matrix);
          }
          sh.mesh.instanceMatrix.needsUpdate = true;
        }
      });
      scene.children.slice().forEach(function (child) {
        if (!baseline.has(child)) podiumStage.add(child);
      });
      scene.add(podiumStage);
      customCam = function (cam, t, p, aspect) {
        var portrait = Math.max(1, 1.12 / aspect);
        cam.fov = raceActive ? 43 : 35;
        if (raceActive) {
          var sweep = reduced ? 0 : Math.sin(t * 0.46) * .8;
          var onLake = raceView === scenery.lake;
          var inTown = raceView === scenery.city || raceView === scenery.homes;
          if (raceArrival && !reduced) {
            cam.position.set(winnerX + 5.7 * portrait, 4.6 * portrait, -1.4 + 2.1 * (1 - p));
            cam.lookAt(winnerX * 0.7, 0.5, -9.7);
          } else {
            var chase = reduced ? 0 : Math.min(8.3, p * 17);
            var suburb = previousRaceCut === 'race-suburb';
            var bank = onLake ? -3.5 : suburb ? 1.8 : 3.9;
            var height = (suburb ? 4.7 : inTown ? 6.8 : 8.3) + width * .26;
            cam.position.set(bank + sweep, height * portrait, (18.6 - chase) * portrait);
            cam.lookAt(onLake ? 1.4 : 0, -.18, 1.3 - chase);
          }
        } else {
          var fit = Math.max(1, (pitch * fCount + 1.4) / (6.4 * aspect));
          cam.position.set(reduced ? 0 : 1.35 - 1.65 * p, 3.5 * fit, (11.2 - 1.15 * p) * fit);
          cam.lookAt(0, 1.58, 0);
        }
      };

    // -------------------------------------------------------------------------
    // 4. BOMBY / KING-REVEAL / DESTROY-REVEAL STAGE
    // -------------------------------------------------------------------------
    } else if (group === 'bomby' && data.transformReveal) {
      var revealForm = detectBombyForm(kind, data);
      var returning = revealForm === 'normal';
      var glow = returning ? 0x8fe4ca : 0xb896fa;
      var revealModel = cloneSubjectForm(revealForm);
      var platform = new T.Group();
      scene.add(platform);
      prop('cylinder', 0x251d3e, 0, -0.20, 0, 2.25, 0.40, 2.25, platform);
      var platformRing = prop('ring', glow, 0, 0.02, 0, 1.97, 1.97, 0.63, platform, true);
      platformRing.rotation.x = -Math.PI / 2;
      var arcs = new T.Group();
      scene.add(arcs);
      for (var shard = 0; shard < 10; shard++) {
        var angle = shard * TAU / 10;
        var streak = prop('box', glow, Math.cos(angle) * 2.35, 0.48 + (shard % 3) * 0.35,
          Math.sin(angle) * 2.35, 0.06, 0.28 + (shard % 3) * 0.13, 0.06, arcs, true);
        streak.rotation.z = -.27;
      }
      if (revealModel) {
        var revealScale = revealModel.scale.x;
        motion(function (t, p) {
          var rise = reduced ? 1 : 1 - Math.pow(1 - Math.min(1, p / .33), 3);
          revealModel.scale.setScalar(revealScale * (.32 + .68 * rise));
          revealModel.position.y = .04 + .24 * (1 - rise);
          revealModel.rotation.y = reduced ? .14 : -.54 + .68 * rise;
          arcs.rotation.y = reduced ? .1 : t * .52;
          arcs.scale.setScalar(.70 + .30 * rise);
          animateClonedSubParts(revealModel, t);
        });
      }
      scene.background.setHex(0x0d0920);
      scene.fog.color.copy(scene.background);
      camY = 2.05;
      camZ = revealForm === 'destroy' ? 7.9 : 8.0;
      startX = 1.45;
      endX = .25;
      target.set(0, 1.05, 0);

    } else if (group === 'bomby' && data.effect === 'wind' && !data.blocked) {
      var sneeze = data.actionId === 'sneeze_blow';
      var gustForm = detectBombyForm(kind, data);
      scene.background.setHex(0x74cafa);
      scene.fog.color.setHex(0xc3eaff);
      addFujiAndClouds(-0.75);
      addSakuraCountryside(true);
      track(0.45, 0, 26);
      var blower = cloneSubjectForm(gustForm);
      var carriage = train(data.targetIdx || 0, -0.3, 0.2, 0.45, 1.95);
      var baseSize = blower ? blower.scale.x : 1;
      var windRings = [], windLines = [], puffs = [];
      for (var w = 0; w < 4; w++) {
        var gust = prop('ring', w % 2 ? 0xe8fdff : 0x43deff, 0, 0, 0, 1, 1, 1, null, true);
        gust.rotation.y = 1.16;
        gust.rotation.z = -0.3;
        windRings.push(gust);
      }
      for (var leaf = 0; leaf < (low ? 12 : 25); leaf++) {
        windLines.push(prop('ball', [0xffc3dd,0xffffff,0x8bf6ff,0xfff285][leaf % 4],
          0, 0, 0, 0.21, 0.031, 0.035, null, true));
      }
      for (var puff = 0; puff < 10; puff++) puffs.push(prop('ball', 0xfdfcff, 0, 0, 0, 1, 1, 1));
      function comicLabel(word, ink) {
        var canvas = document.createElement('canvas');
        canvas.width = 1024;
        canvas.height = 196;
        var pen = canvas.getContext('2d');
        pen.textAlign = 'center';
        pen.textBaseline = 'middle';
        pen.font = '1000 130px "Yu Gothic",Meiryo,sans-serif';
        pen.lineJoin = 'round';
        pen.strokeStyle = '#233353';
        pen.lineWidth = 36;
        pen.strokeText(word, 512, 106, 955);
        pen.strokeStyle = '#ffffff';
        pen.lineWidth = 22;
        pen.strokeText(word, 512, 98, 955);
        pen.fillStyle = ink;
        pen.fillText(word, 512, 98, 955);
        var tex = owned(new T.CanvasTexture(canvas));
        if (T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace;
        var sprite = new T.Sprite(owned(new T.SpriteMaterial({ map: tex, depthTest: false, depthWrite: false, fog: false })));
        sprite.renderOrder = 20;
        scene.add(sprite);
        return sprite;
      }
      var inhale = comicLabel(sneeze ? 'ハッ…' : 'おっと…', '#4b53c8');
      var blast = comicLabel(sneeze ? 'ハックション！' : gustForm === 'pokon' ? 'ビュオオッ！' : 'あれれっ！', '#f04426');
      var stop = comicLabel('「' + data.destination + '」に到着！', '#067c82');
      motion(function (t) {
        var time = reduced ? 2.35 : t;
        var breath = Math.min(1, time / 0.68);
        var flight = Math.max(0, Math.min(1, (time - 0.68) / 1.34));
        var impact = Math.max(0, time - 2.02);
        var pulse = Math.sin(breath * Math.PI);
        var burst = Math.sin(Math.min(1, flight * 3.6) * Math.PI);
        var hop = Math.max(0, 1 - impact * 2.7) * Math.abs(Math.sin(impact * 18));
        if (blower) {
          blower.position.set(-2.1, 0.1, 0);
          blower.rotation.set(-0.26 * pulse + 0.36 * burst, 0.82, 0.17 * pulse - 0.46 * burst);
          blower.scale.set(baseSize * (1 + pulse * 0.12), baseSize * (1 - pulse * 0.16 + burst * 0.06), baseSize);
          animateClonedSubParts(blower, time);
        }
        if (carriage) {
          carriage.position.set(-0.27 + 3.1 * flight, 0.2 + 7.6 * flight * (1 - flight) + hop * 0.36, 0.45);
          carriage.rotation.set(0.12 * Math.sin(flight * TAU), -Math.PI / 2 + TAU * flight, 0.34 * Math.sin(flight * TAU), 'ZXY');
        }
        windRings.forEach(function (ring, i) {
          var q = (time - 0.68 - i * 0.12) / 0.84;
          ring.visible = q > 0 && q < 1;
          if (!ring.visible) return;
          ring.position.set(-1.32 + q * 3.2, 1.54 + q * 0.46, 0.42);
          ring.scale.setScalar(0.88 * Math.sin(Math.PI * q) + 0.1);
        });
        windLines.forEach(function (line, i) {
          var q = (time - 0.63 - (i % 9) * 0.075) / 0.9;
          line.visible = q > 0 && q < 1;
          if (!line.visible) return;
          var a = i * 2.4 + q * 4;
          line.position.set(-1.37 + q * 6.8, 1.42 + Math.sin(a) * q * 1.65, 0.52 + Math.cos(a) * q);
          line.rotation.z = Math.sin(a) * 0.46;
        });
        puffs.forEach(function (cloud, i) {
          var radius = 0.32 + impact * 2;
          cloud.visible = impact > 0 && impact < 0.52;
          cloud.position.set(2.83 + Math.cos(i * 2.4) * radius, 0.18 + impact * (0.65 + i % 3), 0.52 + Math.sin(i * 2.4) * radius);
          cloud.scale.setScalar(Math.max(0.01, 0.36 - impact * 0.69));
        });
        [inhale, blast, stop].forEach(function (tag, i) {
          tag.visible = i === (time < 0.68 ? 0 : time < 2.02 ? 1 : 2);
          var width = i === 1 ? 4.05 + burst * 0.58 : 3.85;
          tag.position.set(i === 2 ? 1.48 : -0.08, i === 2 ? 2.52 : 3.19, 0.22);
          tag.scale.set(width, width * 196 / 1024, 1);
          tag.material.rotation = i === 2 ? 0 : 0.09;
        });
      });
      customCam = function (cam, t, p, aspect) {
        var follow = reduced ? 1 : Math.max(0, Math.min(1, (t - 0.64) / 1.45));
        var focus = -0.56 + 1.2 * follow;
        cam.position.set(focus, 2.86, Math.max(8.7, 12.2 / aspect));
        cam.lookAt(focus, 1.28, 0);
      };
    } else if (group === 'bomby') {
      var form = detectBombyForm(kind, data);
      var transforming = !!(data.role === 'bomby_transform' || kind === 'king-reveal' || kind === 'destroy-reveal');

      // Stormy dark dome + cracked ground dais
      var domeGeo = owned(new T.SphereGeometry(28, 18, 12, 0, TAU, 0, Math.PI * 0.56));
      var domeMat = owned(new T.MeshBasicMaterial({ color: 0x110a24, side: T.BackSide }));
      scene.add(new T.Mesh(domeGeo, domeMat));
      prop('cylinder', 0x241738, 0, -0.35, 0, 14, 0.55, 14);
      prop('cylinder', form === 'destroy' ? 0x7f1d1d : 0x4c1d95, 0, -0.04, 0, 4.6, 0.12, 4.6);

      // Storm cloud rings overhead
      var stormRing = prop('ring', 0x312e81, 0, 4.8, -1.5, 4.6, 4.6, 2.2);
      stormRing.rotation.x = Math.PI / 2;

      // Jagged 3D lightning bolts flashing in storm dome
      var boltParts = [];
      var seg = new T.BoxGeometry(0.14, 1.35, 0.14);
      boltParts.push({ geo: seg, color: 0xfef08a, matrix: makeMat4(0.15, 2.8, 0, 0, 0, -0.32) });
      boltParts.push({ geo: seg, color: 0xc084fc, matrix: makeMat4(-0.12, 1.7, 0, 0, 0, 0.42) });
      boltParts.push({ geo: seg, color: 0xfef08a, matrix: makeMat4(0.12, 0.65, 0, 0, 0, -0.28) });
      var boltGeo = owned(mergeParts(boltParts));
      seg.dispose();
      var boltMat = owned(new T.MeshBasicMaterial({ color: 0xffffff, vertexColors: true }));
      var bolts = [
        new T.Mesh(boltGeo, boltMat),
        new T.Mesh(boltGeo, boltMat),
        new T.Mesh(boltGeo, boltMat)
      ];
      bolts[0].position.set(-3.2, 0.6, -2.5);
      bolts[1].position.set(3.1, 0.8, -2.2);
      bolts[2].position.set(0.2, 1.4, -3.6);
      bolts.forEach(function (b) { scene.add(b); });

      // Dual expanding shockwave rings
      var shockA = prop('ring', form === 'destroy' ? 0xf43f5e : 0xa855f7, 0, 0.10, 0, 1.5, 1.5, 0.8, null, true, { transparent: true, opacity: 0.85 });
      shockA.rotation.x = -Math.PI / 2;
      var shockB = prop('ring', 0xfef08a, 0, 0.14, 0, 1.2, 1.2, 0.7, null, true, { transparent: true, opacity: 0.75 });
      shockB.rotation.x = -Math.PI / 2;

      var model = cloneSubjectForm(form);
      var before = null;
      if (transforming && form !== 'normal') {
        if (form === 'destroy') {
          // King shadow silhouette to smash through!
          before = cloneSubjectForm('king');
          if (before) {
            before.traverse(function (o) {
              if (o.isMesh) {
                o.material = material(0x1e1033, false, { emissive: 0x4c1d95, emissiveIntensity: 0.35 });
              }
            });
          }
        } else {
          before = cloneSubjectForm('normal');
        }
      }

      // Form-specific 3D spectacle props
      var pokonHouses = [];
      if (form === 'pokon') {
        var hCols = [[0xfef3c7, 0xdc2626], [0xdbeafe, 0x2563eb], [0xdcfce7, 0x16a34a]];
        for (var hi = 0; hi < 3; hi++) {
          pokonHouses.push(createMiniHouse(hCols[hi][0], hCols[hi][1], 0, 1.0 + hi * 0.7, 0));
        }
      }
      var bigDice = [];
      var isBlackDicePenalty = !!(
        data.blackDice ||
        kind === 'king_black_dice_10' ||
        /黒サイコロ/.test(String(data.title || '') + ' ' + String(data.text || '') + ' ' + String(data.actionId || ''))
      );
      if (isBlackDicePenalty) {
        var blkCnt = Math.max(3, Math.min(10, Number(data.diceCount) || 10));
        for (var bki = 0; bki < blkCnt; bki++) {
          bigDice.push(createBlackDie(0.56, 0, 3.0, 0));
        }
      } else if (!data.effect && (form === 'big' || form === 'king')) {
        var dCnt = form === 'king' ? 3 : 2;
        for (var bdi = 0; bdi < dCnt; bdi++) {
          bigDice.push(createRedWhiteDie(form === 'king' ? 0.64 : 0.78, 0, 3.0, 0));
        }
      }
      var firebox = null;
      if (form === 'destroy') {
        firebox = prop('ball', 0xff7b00, 0, 0.85, 1.25, 0.38, 0.32, 0.38, null, true);
        addParticles([0xff4500, 0xfacc15, 0xef4444], 'stars', low ? 14 : 34);
      }

      motion(function (t, p) {
        stormRing.rotation.z = t * 0.75;
        for (var bi = 0; bi < bolts.length; bi++) {
          bolts[bi].visible = !reduced && (((Math.floor(t * 9 + bi * 2.3)) % 5) === 0);
        }

        if (form === 'destroy' && transforming) {
          var smashP = 0.32;
          if (before) {
            before.visible = p < smashP + 0.14;
            if (p >= smashP) {
              var sh = Math.min(1, (p - smashP) / 0.14);
              before.scale.setScalar(1 + sh * 1.4);
              before.position.y = sh * 1.2;
              before.rotation.z = sh * 0.9;
            }
          }
          if (model) {
            var chargeP = Math.max(0, (p - (smashP - 0.06)) / (1 - smashP + 0.06));
            model.visible = p >= smashP - 0.06;
            var zAdv = -2.2 + Math.min(1, chargeP * 1.15) * 4.2;
            model.position.set(Math.sin(t * 18) * 0.05, 0.05 + Math.abs(Math.sin(t * 12)) * 0.08, zAdv);
            model.rotation.y = Math.sin(t * 3.5) * 0.10;
            if (firebox) {
              firebox.visible = model.visible;
              firebox.position.set(model.position.x, 0.82, zAdv + 1.15);
              var fPulse = 0.36 + Math.sin(t * 16) * 0.10;
              firebox.scale.set(fPulse, fPulse * 0.9, fPulse);
            }
          }
        } else {
          var morphT = before ? 0.30 : 0;
          if (before) {
            before.visible = p < morphT;
            var shrink = Math.max(0.05, 1 - p / morphT);
            before.rotation.y = t * 18;
            before.scale.setScalar(shrink * 1.5);
          }
          var emerged = before ? Math.max(0, Math.min(1, (p - morphT) / 0.18)) : 1;
          var popScale = emerged > 0 ? (emerged < 1 ? 1 + Math.sin(emerged * Math.PI) * 0.34 : 1) : 0.01;
          if (model) {
            model.visible = emerged > 0;
            if (form === 'king') {
              var descY = (1 - Math.min(1, p / 0.45)) * 1.8;
              model.position.y = 0.04 + descY + Math.sin(t * 2.0) * 0.06;
              model.rotation.y = 0.25 * Math.sin(t * 1.1);
            } else {
              model.position.y = 0.04 + (1 - emerged) * 1.2 + Math.sin(t * 2.4) * 0.06;
              model.rotation.y = 0.35 * Math.sin(t * 1.2);
            }
            if (before) {
              var origSc = model.userData.baseScale || (model.userData.baseScale = model.scale.x);
              model.scale.setScalar(origSc * popScale);
            }
            animateClonedSubParts(model, t);
          }
        }

        if (pokonHouses.length) {
          for (var hi = 0; hi < pokonHouses.length; hi++) {
            var ha = t * 3.4 + hi * (TAU / 3);
            var hRad = 1.65 + Math.sin(t * 2 + hi) * 0.25;
            pokonHouses[hi].position.set(Math.cos(ha) * hRad, 1.05 + ((t * 0.8 + hi * 0.33) % 1) * 1.4, Math.sin(ha) * hRad);
            pokonHouses[hi].rotation.set(t * 2.5, ha, t * 1.8);
          }
        }

        if (bigDice.length) {
          if (form === 'big') {
            for (var bd = 0; bd < bigDice.length; bd++) {
              var fallP = Math.min(1, ((t * 0.9 + bd * 0.3) % 1.4));
              var dX = bd === 0 ? -1.85 : 1.85;
              var bounce = fallP < 0.7 ? (1 - fallP / 0.7) * 3.8 : Math.abs(Math.sin((fallP - 0.7) * 10)) * 0.65 * (1 - fallP);
              bigDice[bd].position.set(dX, 0.42 + bounce, 0.8);
              bigDice[bd].rotation.set(t * 3 + bd, t * 4, bd);
            }
          } else {
            for (var kd = 0; kd < bigDice.length; kd++) {
              var ka = t * 1.85 + kd * (TAU / bigDice.length);
              bigDice[kd].position.set(Math.cos(ka) * 2.25, 1.85 + Math.sin(t * 2.6 + kd) * 0.32, Math.sin(ka) * 2.0);
              bigDice[kd].rotation.set(t * 2.1 + kd, t * 2.7, kd);
            }
          }
        }

        var shCyc = reduced ? 0.5 : (t * 1.15) % 1;
        var shScA = 1.1 + shCyc * 3.2;
        shockA.scale.set(shScA, shScA, 0.7);
        shockA.material.opacity = Math.max(0, (1 - shCyc) * 0.8);
        var shScB = 0.9 + ((shCyc + 0.5) % 1) * 2.8;
        shockB.scale.set(shScB, shScB, 0.7);
        shockB.material.opacity = Math.max(0, (1 - ((shCyc + 0.5) % 1)) * 0.65);
      });

      if (!transforming && !data.blocked && !isBlackDicePenalty && data.effect) {
        var debris = [];
        var isHouse = data.effect === 'houses', isCard = data.effect === 'cards', brake = data.effect === 'brake';
        var num = isHouse ? 4 : isCard ? 6 : brake ? 2 : low ? 10 : 18;
        for (var di = 0; di < num; di++) {
          var piece = new T.Group();
          if (isHouse) {
            var paint = [0xff6d54, 0x24acb2, 0x8892ff, 0xe96697][di];
            prop('box', 0xffedc0, 0, 0.42, 0, 0.74, 0.85, 0.57, piece);
            prop('box', paint, 0, 0.8, 0, 0.89, 0.14, 0.68, piece);
            prop('box', paint, -0.13, 0.92, 0, 0.35, 0.2, 0.32, piece);
            prop('box', 0x404364, 0, 0.18, 0.29, 0.19, 0.34, 0.03, piece);
            for (var col = -1; col <= 1; col++) prop('box', 0x59c6ed, col * 0.21, 0.56, 0.29, 0.14, 0.17, 0.03, piece, true);
          } else if (isCard) {
            prop('box', 0xfdf0b2, 0, 0, 0, 0.62, 0.9, 0.05, piece, true);
            prop('box', [0x1d84c9,0xf34e59,0x6363d1][di % 3], 0, 0, 0, 0.53, 0.81, 0.064, piece, true);
            prop('box', 0xffe472, 0, 0, 0, 0.28, 0.28, 0.074, piece, true).rotation.z = Math.PI / 4;
            for (var sign of [-1, 1]) prop('box', 0xffffff, 0, sign * 0.3, 0, 0.35, 0.034, 0.076, piece, true);
          } else if (brake) {
            prop('ring', 0xffb423, 0, 0.5, 0, 0.28, 0.28, 0.33, piece);
            prop('cylinder', 0x364868, 0, 0, 0, 0.55, 0.78, 0.55, piece);
            prop('cylinder', 0xffb423, 0, -0.32, 0, 0.58, 0.13, 0.58, piece);
            prop('box', 0xffe786, 0, 0.05, 0.55, 0.35, 0.11, 0.035, piece, true);
          } else {
            prop('cylinder', 0xe89808, 0, 0, 0, 0.172, 0.064, 0.172, piece).rotation.x = Math.PI / 2;
            prop('cylinder', 0xffdb45, 0, 0, 0, 0.144, 0.076, 0.144, piece, true).rotation.x = Math.PI / 2;
            prop('box', 0xfffdc0, 0, 0, 0, 0.037, 0.145, 0.089, piece, true);
          }
          scene.add(piece);
          debris.push(piece);
        }
        motion(function (t) {
          debris.forEach(function (piece, i) {
            var side = i % 2 ? 1 : -1;
            var tick = reduced ? 0.72 : Math.min(t, 1.75);
            if (isHouse || brake) {
              var fall = Math.max(0, Math.min(1, (tick - 0.24 - i * 0.135) / 0.73));
              var hit = Math.max(0, tick - 0.6);
              var height = brake ? 0.52 + Math.max(0, 3.4 - tick * tick * 10) + Math.abs(Math.sin(hit * 16)) * Math.max(0, 0.52 - hit) :
                0.14 + 3.2 * fall * (1 - fall);
              piece.position.set(side * (1.52 + Math.floor(i / 2) * 1.02), height, 0.86);
              piece.rotation.z = brake ? 0 : -side * fall * 1.55;
              piece.scale.y = brake ? 1 : 1 - fall * 0.8;
            } else {
              var x = Math.max(0, Math.min(1, (tick - (i % 6) * 0.088) / 1.23));
              piece.position.set(side * (1.12 + (1.82 + (i % 3) * 0.54) * x),
                0.44 + (7 + i % 5) * x * (1 - x), 0.63 + Math.sin(i * 2.3 + x * 3) * 0.53);
              piece.rotation.set(0.25, Math.sin(i + x * 6) * (isCard ? 0.8 : 1.45), side * (x * 5 + i));
              piece.scale.setScalar(Math.min(1, x * 8, (1 - x) * 6));
            }
          });
        });
      }

      if (form === 'king') {
        camY = 0.78;
        startX = -2.0;
        endX = 1.1;
        camZ = 8.4;
        target.set(0, 1.55, 0);
      } else if (form === 'destroy') {
        camY = 1.35;
        startX = 1.5;
        endX = -0.35;
        camZ = 8.6;
        target.set(0, 1.1, 0.5);
      } else {
        camY = 1.78;
        startX = -2.4;
        endX = 1.25;
        camZ = 8.2;
      }

    // -------------------------------------------------------------------------
    // 5. GINJI / GINJI_BUSTED STAGE (Hooded burglar + koban coins + drifting Momotetsu patrol car!)
    // -------------------------------------------------------------------------
    } else if (group === 'ginji') {
      var busted = kind === 'ginji_busted' || !!data.blocked;
      prop('box', 0x3f4758, 0, -0.22, 0, 44, 0.34, 34);
      prop('box', 0x262d3d, 0, 0.01, 0.6, 44, 0.06, 4.2);
      prop('box', 0xfef08a, 0, 0.05, 0.6, 44, 0.03, 0.14);

      // Switch-faithful Suri no Ginji (slim stylish rogue, spiky swept black hair w/ widow's peak & sideburns, sly eyes + smirk, white tenugui neck scarf, purple-indigo striped kimono + dark obi + bulging coin pouch)
      var gParts = [];
      var gTorso = new T.CylinderGeometry(0.24, 0.35, 0.94, 14);
      var gStripe = new T.BoxGeometry(0.055, 0.90, 0.04);
      var gObi = new T.CylinderGeometry(0.31, 0.32, 0.15, 14);
      var gPouch = new T.SphereGeometry(0.14, 10, 8);
      var gPouchTie = new T.CylinderGeometry(0.055, 0.075, 0.08, 8);
      var gTenuCol = new T.TorusGeometry(0.22, 0.07, 8, 16);
      gTenuCol.rotateX(Math.PI / 2);
      var gTenuTail = new T.BoxGeometry(0.095, 0.44, 0.05);
      var gArm = new T.CylinderGeometry(0.088, 0.092, 0.54, 10);
      var gHand = new T.SphereGeometry(0.088, 8, 8);
      var gFoot = new T.BoxGeometry(0.12, 0.06, 0.22);
      var gHead = new T.SphereGeometry(0.32, 16, 12);
      var gHairCap = new T.SphereGeometry(0.335, 14, 10, 0, TAU, 0, Math.PI * 0.54);
      var gSpike = new T.ConeGeometry(0.115, 0.38, 6);
      var gSideburn = new T.ConeGeometry(0.068, 0.26, 5);
      var gWidowPeak = new T.ConeGeometry(0.08, 0.17, 4);
      var gEyeW = new T.BoxGeometry(0.105, 0.048, 0.04);
      var gPupil = new T.SphereGeometry(0.03, 6, 6);
      var gBrow = new T.BoxGeometry(0.13, 0.036, 0.045);
      var gNose = new T.ConeGeometry(0.035, 0.08, 5);
      var gSmirk = new T.BoxGeometry(0.14, 0.032, 0.04);
      gParts.push({ geo: gTorso, color: 0x312e81, matrix: makeMat4(0, 0.47, 0) });
      for (var gsi = -2; gsi <= 2; gsi++) {
        gParts.push({ geo: gStripe, color: 0x6366f1, matrix: makeMat4(gsi * 0.09, 0.47, 0.28) });
      }
      gParts.push({ geo: gObi, color: 0x1e1b4b, matrix: makeMat4(0, 0.45, 0) });
      gParts.push({ geo: gPouch, color: 0xd97706, matrix: makeMat4(-0.34, 0.40, 0.16, 0, 0, 0, 1.0, 1.15, 0.9) });
      gParts.push({ geo: gPouchTie, color: 0xfacc15, matrix: makeMat4(-0.33, 0.52, 0.16) });
      gParts.push({ geo: gFoot, color: 0x78350f, matrix: makeMat4(-0.14, 0.03, 0.06) });
      gParts.push({ geo: gFoot, color: 0x78350f, matrix: makeMat4(0.14, 0.03, 0.06) });
      gParts.push({ geo: gTenuCol, color: 0xf8fafc, matrix: makeMat4(0, 0.91, 0.02) });
      gParts.push({ geo: gTenuTail, color: 0xf8fafc, matrix: makeMat4(-0.085, 0.72, 0.28, 0.10, 0, 0.14) });
      gParts.push({ geo: gTenuTail, color: 0xe2e8f0, matrix: makeMat4(0.085, 0.74, 0.28, 0.10, 0, -0.14) });
      gParts.push({ geo: gArm, color: 0x312e81, matrix: makeMat4(-0.35, 0.65, 0.06, 0, 0, 0.36) });
      gParts.push({ geo: gArm, color: 0x312e81, matrix: makeMat4(0.35, 0.69, 0.12, -0.35, 0, -0.36) });
      gParts.push({ geo: gHand, color: 0xffdfc4, matrix: makeMat4(-0.43, 0.42, 0.08) });
      gParts.push({ geo: gHand, color: 0xffdfc4, matrix: makeMat4(0.43, 0.48, 0.22) });
      gParts.push({ geo: gHead, color: 0xffdfc4, matrix: makeMat4(0, 1.19, 0.02) });
      gParts.push({ geo: gHairCap, color: 0x111827, matrix: makeMat4(0, 1.23, -0.02, -0.22, 0, 0) });
      gParts.push({ geo: gWidowPeak, color: 0x111827, matrix: makeMat4(0, 1.34, 0.31, Math.PI, 0, 0) });
      gParts.push({ geo: gSpike, color: 0x111827, matrix: makeMat4(0, 1.58, -0.08, -0.45, 0, 0) });
      gParts.push({ geo: gSpike, color: 0x111827, matrix: makeMat4(-0.23, 1.50, -0.04, -0.28, 0, 0.56) });
      gParts.push({ geo: gSpike, color: 0x111827, matrix: makeMat4(0.23, 1.50, -0.04, -0.28, 0, -0.56) });
      gParts.push({ geo: gSpike, color: 0x111827, matrix: makeMat4(-0.12, 1.54, -0.20, -0.68, 0, 0.25, 0.85, 0.85, 0.85) });
      gParts.push({ geo: gSpike, color: 0x111827, matrix: makeMat4(0.12, 1.54, -0.20, -0.68, 0, -0.25, 0.85, 0.85, 0.85) });
      gParts.push({ geo: gSideburn, color: 0x111827, matrix: makeMat4(-0.28, 1.13, 0.19, Math.PI, 0, -0.18) });
      gParts.push({ geo: gSideburn, color: 0x111827, matrix: makeMat4(0.28, 1.13, 0.19, Math.PI, 0, 0.18) });
      gParts.push({ geo: gBrow, color: 0x111827, matrix: makeMat4(-0.115, 1.26, 0.31, 0, 0, 0.18) });
      gParts.push({ geo: gBrow, color: 0x111827, matrix: makeMat4(0.115, 1.26, 0.31, 0, 0, -0.18) });
      gParts.push({ geo: gEyeW, color: 0xffffff, matrix: makeMat4(-0.105, 1.20, 0.31) });
      gParts.push({ geo: gEyeW, color: 0xffffff, matrix: makeMat4(0.105, 1.20, 0.31) });
      gParts.push({ geo: gPupil, color: 0x111827, matrix: makeMat4(-0.095, 1.20, 0.335) });
      gParts.push({ geo: gPupil, color: 0x111827, matrix: makeMat4(0.095, 1.20, 0.335) });
      gParts.push({ geo: gNose, color: 0xfdba74, matrix: makeMat4(0, 1.14, 0.34, Math.PI / 2, 0, 0) });
      gParts.push({ geo: gSmirk, color: 0x991b1b, matrix: makeMat4(0.025, 1.05, 0.315, 0, 0, 0.16) });
      var ginjiMesh = mergedActor(gParts, busted ? -0.4 : 0, 0.04, 0.5);
      gTorso.dispose(); gStripe.dispose(); gObi.dispose(); gPouch.dispose(); gPouchTie.dispose();
      gTenuCol.dispose(); gTenuTail.dispose(); gArm.dispose(); gHand.dispose(); gFoot.dispose();
      gHead.dispose(); gHairCap.dispose(); gSpike.dispose(); gSideburn.dispose(); gWidowPeak.dispose();
      gEyeW.dispose(); gPupil.dispose(); gBrow.dispose(); gNose.dispose(); gSmirk.dispose();

      // Flying gold koban coins
      addParticles([0xfacc15, 0xfde047, 0xf59e0b], 'koban', low ? 10 : 24);

      var patoGroup = null;
      var sirenBeam = null;
      if (busted) {
        patoGroup = new T.Group();
        scene.add(patoGroup);
        var pLow = new T.BoxGeometry(2.3, 0.44, 1.18);
        var pHigh = new T.BoxGeometry(1.3, 0.42, 1.08);
        var pGlass = new T.BoxGeometry(1.34, 0.30, 0.96);
        var pWheel = new T.CylinderGeometry(0.24, 0.24, 0.18, 12);
        pWheel.rotateX(Math.PI / 2);
        var pStar = new T.SphereGeometry(0.14, 8, 8);
        var pLamp = new T.SphereGeometry(0.11, 8, 6);
        var patoMesh = mergedActor([
          { geo: pLow, color: 0x0f172a, matrix: makeMat4(0, 0.34, 0) },
          { geo: pHigh, color: 0xffffff, matrix: makeMat4(0.12, 0.72, 0) },
          { geo: pGlass, color: 0x38bdf8, matrix: makeMat4(0.12, 0.74, 0) },
          { geo: pWheel, color: 0x111827, matrix: makeMat4(-0.68, 0.22, 0.58) },
          { geo: pWheel, color: 0x111827, matrix: makeMat4(0.68, 0.22, 0.58) },
          { geo: pWheel, color: 0x111827, matrix: makeMat4(-0.68, 0.22, -0.58) },
          { geo: pWheel, color: 0x111827, matrix: makeMat4(0.68, 0.22, -0.58) },
          { geo: pStar, color: 0xfacc15, matrix: makeMat4(0.05, 0.44, 0.59, 0, 0, 0, 1, 1, 0.2) },
          { geo: pLamp, color: 0xfef08a, matrix: makeMat4(-1.14, 0.36, -0.36) },
          { geo: pLamp, color: 0xfef08a, matrix: makeMat4(-1.14, 0.36, 0.36) }
        ], 0, 0, 0);
        pLow.dispose(); pHigh.dispose(); pGlass.dispose(); pWheel.dispose(); pStar.dispose(); pLamp.dispose();
        patoGroup.add(patoMesh);
        prop('cylinder', 0xef4444, 0.12, 1.02, 0, 0.14, 0.16, 0.14, patoGroup, true);
        sirenBeam = prop('box', 0xff3b3b, 0.12, 1.04, 0, 1.65, 0.10, 0.22, patoGroup, true, { transparent: true, opacity: 0.72 });
        patoGroup.position.set(6.5, 0.02, 0.75);
      }

      motion(function (t, p) {
        if (!busted) {
          if (ginjiMesh) {
            ginjiMesh.position.y = 0.04 + Math.abs(Math.sin(t * 5.2)) * 0.24;
            ginjiMesh.rotation.y = Math.sin(t * 2.4) * 0.42;
          }
        } else {
          var hitP = 0.44;
          var carIn = Math.min(1, p / hitP);
          var easeCar = 1 - Math.pow(1 - carIn, 3);
          if (patoGroup) {
            patoGroup.position.set(6.4 - easeCar * 6.0, 0.02, 0.75 - Math.sin(carIn * Math.PI) * 0.45);
            patoGroup.rotation.y = Math.sin(carIn * Math.PI) * 0.48;
          }
          if (sirenBeam) sirenBeam.rotation.y = t * 15.0;
          if (ginjiMesh) {
            if (p < hitP) {
              ginjiMesh.position.set(-0.4, 0.04 + Math.abs(Math.sin(t * 5)) * 0.14, 0.5);
              ginjiMesh.rotation.set(0, 0.35, 0);
            } else {
              var blast = (p - hitP) / (1 - hitP);
              ginjiMesh.position.set(-0.4 - blast * 11.5, 0.04 + blast * 6.8, 0.5 - blast * 3.0);
              ginjiMesh.rotation.set(blast * 8, blast * 12, blast * 10);
            }
          }
        }
      });
      camY = 2.05;
      startX = -1.6;
      endX = 1.4;
      camZ = 8.4;

    // -------------------------------------------------------------------------
    // 6. GALAXY STAGE (Deep cosmos, neon-blue glowing orbit track, holographic GOAL dock & rocket)
    // -------------------------------------------------------------------------
    } else if (group === 'galaxy') {
      var dockRing = prop('ring', 0xcbd5e1, 0, 0.08, 0, 2.3, 2.3, 1.8, null, false);
      dockRing.rotation.x = Math.PI / 2;
      var innerGlow = prop('ring', 0x38bdf8, 0, 0.12, 0, 1.35, 1.35, 1.2, null, true);
      innerGlow.rotation.x = Math.PI / 2;
      prop('cylinder', 0x1e3a8a, 0, 0.04, 0, 0.95, 0.14, 0.95, null, false);
      // Glowing neon-blue galactic rail ring & cross spokes
      prop('box', 0x38bdf8, 0, 0.02, -3.2, 14, 0.06, 0.36, null, true);
      prop('box', 0x38bdf8, 0, 0.02, 3.2, 14, 0.06, 0.36, null, true);
      prop('box', 0x38bdf8, -5.6, 0.02, 0, 0.36, 0.06, 6.8, null, true);
      prop('box', 0x38bdf8, 5.6, 0.02, 0, 0.36, 0.06, 6.8, null, true);

      // Holographic glowing blue GOAL canvas billboard
      var gCv = document.createElement('canvas');
      gCv.width = 256; gCv.height = 96;
      var gCtx = gCv.getContext('2d');
      gCtx.clearRect(0, 0, 256, 96);
      gCtx.shadowColor = '#38bdf8';
      gCtx.shadowBlur = 18;
      gCtx.font = '900 72px system-ui, sans-serif';
      gCtx.textAlign = 'center';
      gCtx.textBaseline = 'middle';
      gCtx.fillStyle = '#60a5fa';
      gCtx.fillText('GOAL', 128, 48);
      gCtx.lineWidth = 4;
      gCtx.strokeStyle = '#e0f2fe';
      gCtx.strokeText('GOAL', 128, 48);
      var gTex = owned(new T.CanvasTexture(gCv));
      gTex.minFilter = T.LinearFilter;
      var goalSign = new T.Mesh(
        owned(new T.PlaneGeometry(3.4, 1.25)),
        owned(new T.MeshBasicMaterial({ map: gTex, transparent: true, depthWrite: false, side: T.DoubleSide }))
      );
      goalSign.position.set(0, 2.05, -0.5);
      scene.add(goalSign);

      // Stylized orbital rocket & asteroids
      var rocket = prop(owned(Momo.Diorama.rocket()),0xffffff,-3.6,1.8,-.4,.76,.76,.76,null,false,{vertexColors:true});
      rocket.rotation.z = -Math.PI*.42;

      var galTrain = train(idx, 0, 0.22, 0.15, 2.4);
      addParticles([0xffffff, 0x93c5fd, 0xfef08a, 0xc084fc], 'stars', low ? 18 : 48);

      motion(function (t, p) {
        if (galTrain) galTrain.position.y = 0.22 + Math.sin(t * 2.5) * 0.08;
        if (rocket) {
          rocket.position.x = -3.8 + Math.sin(t * 1.1) * 0.45;
          rocket.position.y = 1.85 + Math.cos(t * 1.8) * 0.18;
        }
        goalSign.position.y = 2.05 + Math.sin(t * 2.4) * 0.10;
        innerGlow.rotation.z = t * 0.8;
      });
      camY = 2.6;
      startX = -2.2;
      endX = 1.6;
      camZ = 8.4;

    // -------------------------------------------------------------------------
    // 7. OIDON / HERO / HERMIT / KAIJU STAGE (Radiant golden halo rings, sakura blizzard & festival nobori banners)
    // -------------------------------------------------------------------------
    } else {
      createDais();
      var cid = String(data.charId || '');
      var subject = null;
      if (group === 'oidon' || /oidon/.test(cid)) {
        subject = cloneModel(board._oidonGroup, 3.15, 0, 0.05, 0, true);
      } else if (/hermit/.test(cid) || kind === 'hermit_cutin') {
        // Switch-faithful Kinen Sennin (seated cross-legged on fluffy multi-puff golden cloud, red fur-trimmed cap + white pom, thick arched white brows, jovial red nose, flowing white beard & mustache, magenta robe + lime collar & yellow obi, gnarled knotted staff w/ gourd)
        var hmCloudPuff = new T.SphereGeometry(0.46, 14, 10);
        var hmRobe = new T.CylinderGeometry(0.36, 0.60, 0.84, 16);
        var hmCollar = new T.TorusGeometry(0.31, 0.065, 8, 16);
        hmCollar.rotateX(Math.PI / 2);
        var hmObi = new T.CylinderGeometry(0.49, 0.52, 0.15, 14);
        var hmSleeve = new T.CylinderGeometry(0.145, 0.19, 0.50, 10);
        var hmHand = new T.SphereGeometry(0.11, 8, 8);
        var hmHead = new T.SphereGeometry(0.37, 16, 12);
        var hmNose = new T.SphereGeometry(0.088, 10, 8);
        var hmCheek = new T.SphereGeometry(0.072, 8, 8);
        var hmEye = new T.SphereGeometry(0.044, 6, 6);
        var hmBrow = new T.BoxGeometry(0.20, 0.078, 0.085);
        var hmMustache = new T.SphereGeometry(0.11, 8, 8);
        var hmBeard = new T.ConeGeometry(0.30, 0.78, 12);
        var hmCapTrim = new T.TorusGeometry(0.34, 0.095, 8, 18);
        hmCapTrim.rotateX(Math.PI / 2);
        var hmCapDome = new T.SphereGeometry(0.35, 16, 12, 0, TAU, 0, Math.PI * 0.56);
        var hmCapPom = new T.SphereGeometry(0.11, 10, 8);
        var hmStaff = new T.CylinderGeometry(0.05, 0.062, 1.54, 10);
        var hmStaffKnot = new T.SphereGeometry(0.085, 8, 8);
        var hmGourd = new T.SphereGeometry(0.11, 10, 8);
        subject = mergedActor([
          { geo: hmCloudPuff, color: 0xfef08a, matrix: makeMat4(0, 0.24, 0, 0, 0, 0, 1.70, 0.56, 1.40) },
          { geo: hmCloudPuff, color: 0xfde047, matrix: makeMat4(-0.62, 0.22, 0.10, 0, 0, 0, 1.0, 0.52, 1.0) },
          { geo: hmCloudPuff, color: 0xfde047, matrix: makeMat4(0.62, 0.22, 0.10, 0, 0, 0, 1.0, 0.52, 1.0) },
          { geo: hmCloudPuff, color: 0xfffbeb, matrix: makeMat4(-0.34, 0.26, 0.42, 0, 0, 0, 0.78, 0.44, 0.78) },
          { geo: hmCloudPuff, color: 0xfffbeb, matrix: makeMat4(0.34, 0.26, 0.42, 0, 0, 0, 0.78, 0.44, 0.78) },
          { geo: hmRobe, color: 0xdb2777, matrix: makeMat4(0, 0.78, 0) },
          { geo: hmObi, color: 0xfacc15, matrix: makeMat4(0, 0.66, 0) },
          { geo: hmCollar, color: 0x84cc16, matrix: makeMat4(0, 1.18, 0.02) },
          { geo: hmSleeve, color: 0xdb2777, matrix: makeMat4(-0.48, 0.88, 0.08, 0, 0, 0.46) },
          { geo: hmSleeve, color: 0xdb2777, matrix: makeMat4(0.48, 0.88, 0.12, -0.25, 0, -0.46) },
          { geo: hmHand, color: 0xffd7b5, matrix: makeMat4(-0.62, 0.68, 0.12) },
          { geo: hmHand, color: 0xffd7b5, matrix: makeMat4(0.62, 0.72, 0.22) },
          { geo: hmHead, color: 0xffd7b5, matrix: makeMat4(0, 1.49, 0.02) },
          { geo: hmCapTrim, color: 0xffffff, matrix: makeMat4(0, 1.70, 0.0) },
          { geo: hmCapDome, color: 0xdc2626, matrix: makeMat4(0, 1.70, 0.0) },
          { geo: hmCapPom, color: 0xffffff, matrix: makeMat4(0, 2.08, 0.0) },
          { geo: hmBrow, color: 0xffffff, matrix: makeMat4(-0.145, 1.58, 0.35, 0, 0, 0.24) },
          { geo: hmBrow, color: 0xffffff, matrix: makeMat4(0.145, 1.58, 0.35, 0, 0, -0.24) },
          { geo: hmEye, color: 0x111827, matrix: makeMat4(-0.125, 1.49, 0.35) },
          { geo: hmEye, color: 0x111827, matrix: makeMat4(0.125, 1.49, 0.35) },
          { geo: hmNose, color: 0xef4444, matrix: makeMat4(0, 1.43, 0.39) },
          { geo: hmCheek, color: 0xfb7185, matrix: makeMat4(-0.21, 1.39, 0.31) },
          { geo: hmCheek, color: 0xfb7185, matrix: makeMat4(0.21, 1.39, 0.31) },
          { geo: hmMustache, color: 0xffffff, matrix: makeMat4(-0.12, 1.34, 0.35, 0, 0, 0.22, 1.25, 0.65, 0.65) },
          { geo: hmMustache, color: 0xffffff, matrix: makeMat4(0.12, 1.34, 0.35, 0, 0, -0.22, 1.25, 0.65, 0.65) },
          { geo: hmBeard, color: 0xffffff, matrix: makeMat4(0, 1.09, 0.31, Math.PI, 0, 0) },
          { geo: hmStaff, color: 0x78350f, matrix: makeMat4(0.66, 0.90, 0.22, 0.10, 0, -0.10) },
          { geo: hmStaffKnot, color: 0x92400e, matrix: makeMat4(0.70, 1.28, 0.26) },
          { geo: hmStaffKnot, color: 0x92400e, matrix: makeMat4(0.74, 1.66, 0.29, 0, 0, 0, 1.2, 1.1, 1.2) },
          { geo: hmGourd, color: 0xf59e0b, matrix: makeMat4(0.84, 1.42, 0.30, 0, 0, 0, 0.85, 1.25, 0.85) }
        ], 0, 0.05, 0);
        hmCloudPuff.dispose(); hmRobe.dispose(); hmCollar.dispose(); hmObi.dispose(); hmSleeve.dispose();
        hmHand.dispose(); hmHead.dispose(); hmNose.dispose(); hmCheek.dispose(); hmEye.dispose();
        hmBrow.dispose(); hmMustache.dispose(); hmBeard.dispose(); hmCapTrim.dispose();
        hmCapDome.dispose(); hmCapPom.dispose(); hmStaff.dispose(); hmStaffKnot.dispose(); hmGourd.dispose();
      } else {
        // Distinct 3D meshes per Hero / Meisan Kaiju ID so every special character looks right
        cid = cid.replace(/^(hero_)+/, 'hero_').replace(/^(kaiju_)+/, 'kaiju_');
        if (cid === 'hero_kagoshima' && board._oidonGroup) {
          subject = cloneModel(board._oidonGroup, 3.10, 0, 0.05, 0, true);
        }
        var heroList = (global.Momo && global.Momo.ContentData && global.Momo.ContentData.HEROES) || [];
        var kaijuList = (global.Momo && global.Momo.ContentData && (global.Momo.ContentData.KAIJU || global.Momo.ContentData.KAIJUS)) || [];
        var heroMeta = null;
        var kaijuMeta = null;
        for (var hmi = 0; hmi < heroList.length; hmi++) {
          if (heroList[hmi] && (heroList[hmi].id === cid || ('hero_' + heroList[hmi].stationId) === cid)) { heroMeta = heroList[hmi]; break; }
        }
        for (var kmi = 0; kmi < kaijuList.length; kmi++) {
          if (kaijuList[kmi] && (kaijuList[kmi].id === cid || ('kaiju_' + kaijuList[kmi].stationId) === cid)) { kaijuMeta = kaijuList[kmi]; break; }
        }
        function parseColorHex(hexStr, fallback) {
          if (!hexStr || typeof hexStr !== 'string') return fallback;
          var parsed = parseInt(hexStr.replace('#', ''), 16);
          return isNaN(parsed) ? fallback : parsed;
        }
        if (subject) {
          // already resolved from board model (e.g., Oidon)
        } else if (/kaiju/.test(cid) || kaijuMeta) {
          var kCol = parseColorHex(kaijuMeta && kaijuMeta.color, data.kind === 'bad' ? 0xd90429 : 0x2b9348);
          var kParts = [];
          var kTorso = new T.SphereGeometry(0.54, 16, 12);
          var kBelly = new T.SphereGeometry(0.42, 12, 10);
          var kHead = new T.SphereGeometry(0.42, 14, 12);
          var kSnout = new T.BoxGeometry(0.36, 0.24, 0.34);
          var kHorn = new T.ConeGeometry(0.10, 0.38, 7);
          var kSpike = new T.ConeGeometry(0.11, 0.30, 5);
          var kArm = new T.CylinderGeometry(0.12, 0.14, 0.50, 8);
          var kTail = new T.ConeGeometry(0.20, 0.70, 8);
          var kEye = new T.SphereGeometry(0.08, 10, 8);
          var kPupil = new T.SphereGeometry(0.042, 6, 6);
          var kFang = new T.ConeGeometry(0.045, 0.15, 5);
          var kBar = new T.BoxGeometry(0.14, 0.78, 0.10);
          var kCyl = new T.CylinderGeometry(0.12, 0.12, 0.52, 10);
          var kRing = new T.TorusGeometry(0.36, 0.065, 8, 16);
          if (cid === 'kaiju_kushiro') {
            // Marimon: fuzzy emerald moss ball w/ golden crown & sparkling cute eyes
            kParts.push({ geo: kTorso, color: 0x15803d, matrix: makeMat4(0, 0.78, 0, 0, 0, 0, 1.38, 1.30, 1.38) });
            kParts.push({ geo: kArm, color: 0x16a34a, matrix: makeMat4(-0.74, 0.68, 0.10, 0, 0, 0.65) });
            kParts.push({ geo: kArm, color: 0x16a34a, matrix: makeMat4(0.74, 0.68, 0.10, 0, 0, -0.65) });
            kParts.push({ geo: kCyl, color: 0xfacc15, matrix: makeMat4(0, 1.54, 0, 0, 0, 0, 1.8, 0.35, 1.8) });
            kParts.push({ geo: kHorn, color: 0xfde047, matrix: makeMat4(-0.14, 1.70, 0.08, 0, 0, 0.25, 0.7, 0.6, 0.7) });
            kParts.push({ geo: kHorn, color: 0xfde047, matrix: makeMat4(0, 1.74, 0.12, 0, 0, 0, 0.75, 0.7, 0.75) });
            kParts.push({ geo: kHorn, color: 0xfde047, matrix: makeMat4(0.14, 1.70, 0.08, 0, 0, -0.25, 0.7, 0.6, 0.7) });
            kParts.push({ geo: kEye, color: 0xffffff, matrix: makeMat4(-0.22, 0.92, 0.68) });
            kParts.push({ geo: kEye, color: 0xffffff, matrix: makeMat4(0.22, 0.92, 0.68) });
            kParts.push({ geo: kPupil, color: 0x111827, matrix: makeMat4(-0.21, 0.92, 0.74) });
            kParts.push({ geo: kPupil, color: 0x111827, matrix: makeMat4(0.21, 0.92, 0.74) });
          } else if (cid === 'kaiju_yubari' || cid === 'kaiju_nagano' || cid === 'kaiju_matsuyama') {
            // Fruit Kaiju: Melomelon (T-stem melon), Ringon (crimson apple + leaf), Iyokander (citrus orange + leaf)
            var fruitCol = cid === 'kaiju_yubari' ? 0x84cc16 : (cid === 'kaiju_nagano' ? 0xdc2626 : 0xf97316);
            kParts.push({ geo: kTorso, color: fruitCol, matrix: makeMat4(0, 0.76, 0, 0, 0, 0, 1.32, 1.24, 1.32) });
            if (cid === 'kaiju_yubari') {
              kParts.push({ geo: kRing, color: 0xd9f99d, matrix: makeMat4(0, 0.76, 0, Math.PI / 2, 0, 0, 1.92, 1.92, 0.45) });
              kParts.push({ geo: kBar, color: 0x4d7c0f, matrix: makeMat4(0, 1.56, 0, 0, 0, 0, 0.55, 0.42, 0.55) });
              kParts.push({ geo: kBar, color: 0x4d7c0f, matrix: makeMat4(0, 1.72, 0, 0, 0, Math.PI / 2, 0.50, 0.62, 0.50) });
            } else {
              kParts.push({ geo: kBar, color: 0x78350f, matrix: makeMat4(0, 1.54, 0, 0, 0, 0.14, 0.48, 0.36, 0.48) });
              kParts.push({ geo: kHorn, color: 0x22c55e, matrix: makeMat4(0.22, 1.60, 0.04, 0, 0, -0.88, 1.1, 0.95, 0.5) });
            }
            kParts.push({ geo: kArm, color: fruitCol, matrix: makeMat4(-0.70, 0.68, 0.10, 0, 0, 0.65) });
            kParts.push({ geo: kArm, color: fruitCol, matrix: makeMat4(0.70, 0.68, 0.10, 0, 0, -0.65) });
            kParts.push({ geo: kEye, color: 0xffffff, matrix: makeMat4(-0.22, 0.90, 0.64) });
            kParts.push({ geo: kEye, color: 0xffffff, matrix: makeMat4(0.22, 0.90, 0.64) });
            kParts.push({ geo: kPupil, color: 0x111827, matrix: makeMat4(-0.21, 0.90, 0.71) });
            kParts.push({ geo: kPupil, color: 0x111827, matrix: makeMat4(0.21, 0.90, 0.71) });
          } else if (cid === 'kaiju_osaka') {
            // Takoyaking: golden-brown takoyaki sphere w/ dark sauce cap, toothpick spear & fiery eyes
            kParts.push({ geo: kTorso, color: 0xd97706, matrix: makeMat4(0, 0.78, 0, 0, 0, 0, 1.34, 1.24, 1.34) });
            kParts.push({ geo: kTorso, color: 0x451a03, matrix: makeMat4(0, 1.05, 0, 0, 0, 0, 1.18, 0.62, 1.18) });
            kParts.push({ geo: kCyl, color: 0xfde68a, matrix: makeMat4(0.32, 1.62, 0, 0, 0, -0.35, 0.32, 1.55, 0.32) });
            kParts.push({ geo: kArm, color: 0xea580c, matrix: makeMat4(-0.72, 0.66, 0.10, 0, 0, 0.65) });
            kParts.push({ geo: kArm, color: 0xea580c, matrix: makeMat4(0.72, 0.66, 0.10, 0, 0, -0.65) });
            kParts.push({ geo: kEye, color: 0xfef08a, matrix: makeMat4(-0.22, 0.88, 0.65) });
            kParts.push({ geo: kEye, color: 0xfef08a, matrix: makeMat4(0.22, 0.88, 0.65) });
            kParts.push({ geo: kPupil, color: 0x111827, matrix: makeMat4(-0.21, 0.88, 0.72) });
            kParts.push({ geo: kPupil, color: 0x111827, matrix: makeMat4(0.21, 0.88, 0.72) });
          } else if (cid === 'kaiju_shizuoka' || cid === 'kaiju_morioka') {
            // Teapot / Iron Kettle Kaiju (Chakatekin / Iron Nambu): round pot body, spout, arched handle & lid knob
            var potCol = cid === 'kaiju_morioka' ? 0x334155 : 0x16a34a;
            var potAcc = cid === 'kaiju_morioka' ? 0xef4444 : 0xfacc15;
            kParts.push({ geo: kTorso, color: potCol, matrix: makeMat4(0, 0.72, 0, 0, 0, 0, 1.24, 1.05, 1.24) });
            kParts.push({ geo: kCyl, color: potCol, matrix: makeMat4(0, 1.28, 0, 0, 0, 0, 2.8, 0.24, 2.8) });
            kParts.push({ geo: kEye, color: potAcc, matrix: makeMat4(0, 1.44, 0, 0, 0, 0, 1.4, 1.4, 1.4) });
            kParts.push({ geo: kRing, color: cid === 'kaiju_morioka' ? 0x1e293b : 0x78350f, matrix: makeMat4(0, 1.38, 0, 0, 0, 0, 1.45, 1.45, 0.75) });
            kParts.push({ geo: kCyl, color: potCol, matrix: makeMat4(-0.74, 0.92, 0.10, 0, 0, 0.85, 0.9, 0.9, 0.9) });
            kParts.push({ geo: kArm, color: potCol, matrix: makeMat4(0.68, 0.68, 0.14, -0.35, 0, -0.55) });
            kParts.push({ geo: kEye, color: potAcc, matrix: makeMat4(-0.20, 0.88, 0.62) });
            kParts.push({ geo: kEye, color: potAcc, matrix: makeMat4(0.20, 0.88, 0.62) });
          } else if (cid === 'kaiju_akita') {
            // Namahagen: fierce red oni face, twin gold horns, straw mino cloak & wooden deba cleaver
            kParts.push({ geo: kTorso, color: 0xd97706, matrix: makeMat4(0, 0.64, 0, 0, 0, 0, 1.15, 1.18, 1.05) });
            kParts.push({ geo: kHead, color: 0xdc2626, matrix: makeMat4(0, 1.38, 0.06) });
            kParts.push({ geo: kHorn, color: 0xfacc15, matrix: makeMat4(-0.22, 1.78, 0.08, 0, 0, 0.34) });
            kParts.push({ geo: kHorn, color: 0xfacc15, matrix: makeMat4(0.22, 1.78, 0.08, 0, 0, -0.34) });
            kParts.push({ geo: kArm, color: 0xb45309, matrix: makeMat4(-0.60, 0.76, 0.16, -0.35, 0, 0.45) });
            kParts.push({ geo: kArm, color: 0xb45309, matrix: makeMat4(0.60, 0.84, 0.22, -0.65, 0, -0.42) });
            kParts.push({ geo: kBar, color: 0xcbd5e1, matrix: makeMat4(0.76, 1.24, 0.42, 0.12, 0, -0.22, 1.45, 0.82, 0.45) });
            kParts.push({ geo: kEye, color: 0xfef08a, matrix: makeMat4(-0.16, 1.44, 0.42) });
            kParts.push({ geo: kEye, color: 0xfef08a, matrix: makeMat4(0.16, 1.44, 0.42) });
            kParts.push({ geo: kFang, color: 0xffffff, matrix: makeMat4(-0.12, 1.22, 0.44, Math.PI, 0, 0) });
            kParts.push({ geo: kFang, color: 0xffffff, matrix: makeMat4(0.12, 1.22, 0.44, Math.PI, 0, 0) });
          } else {
            // Classic bipedal kaiju silhouette (Gyozasaurus / Shisan / Okonomiyaking / Mentaikorn) w/ per-kaiju signature props
            kParts.push({ geo: kTorso, color: kCol, matrix: makeMat4(0, 0.64, 0, 0, 0, 0, 1.08, 1.18, 0.96) });
            kParts.push({ geo: kBelly, color: 0xfef3c7, matrix: makeMat4(0, 0.60, 0.25) });
            kParts.push({ geo: kTail, color: kCol, matrix: makeMat4(0, 0.42, -0.70, -Math.PI * 0.42, 0, 0) });
            kParts.push({ geo: kSpike, color: 0xfacc15, matrix: makeMat4(0, 0.94, -0.52, -0.65, 0, 0) });
            kParts.push({ geo: kSpike, color: 0xfacc15, matrix: makeMat4(0, 0.66, -0.58, -0.85, 0, 0) });
            kParts.push({ geo: kArm, color: kCol, matrix: makeMat4(-0.58, 0.72, 0.18, -0.45, 0, 0.42) });
            kParts.push({ geo: kArm, color: kCol, matrix: makeMat4(0.58, 0.72, 0.18, -0.45, 0, -0.42) });
            kParts.push({ geo: kHead, color: kCol, matrix: makeMat4(0, 1.36, 0.10) });
            kParts.push({ geo: kSnout, color: kCol, matrix: makeMat4(0, 1.25, 0.42) });
            if (cid === 'kaiju_naha') {
              kParts.push({ geo: kRing, color: 0xfacc15, matrix: makeMat4(0, 1.36, 0.02, 0, 0, 0, 1.35, 1.35, 1.1) });
            } else if (cid === 'kaiju_hiroshima') {
              kParts.push({ geo: kBar, color: 0xe2e8f0, matrix: makeMat4(0.72, 1.12, 0.42, 0, 0, -0.25, 1.6, 0.9, 0.3) });
            } else if (cid === 'kaiju_utsunomiya') {
              for (var gp = -2; gp <= 2; gp++) {
                kParts.push({ geo: kSpike, color: 0xfef3c7, matrix: makeMat4(gp * 0.14, 1.72, 0.06, 0, 0, -gp * 0.2, 0.7, 0.8, 0.7) });
              }
            } else {
              kParts.push({ geo: kHorn, color: 0xfde047, matrix: makeMat4(-0.22, 1.74, 0.06, 0, 0, 0.35) });
              kParts.push({ geo: kHorn, color: 0xfde047, matrix: makeMat4(0.22, 1.74, 0.06, 0, 0, -0.35) });
            }
            kParts.push({ geo: kEye, color: 0xfef08a, matrix: makeMat4(-0.17, 1.42, 0.45) });
            kParts.push({ geo: kEye, color: 0xfef08a, matrix: makeMat4(0.17, 1.42, 0.45) });
            kParts.push({ geo: kPupil, color: 0x111827, matrix: makeMat4(-0.17, 1.42, 0.51) });
            kParts.push({ geo: kPupil, color: 0x111827, matrix: makeMat4(0.17, 1.42, 0.51) });
            kParts.push({ geo: kFang, color: 0xffffff, matrix: makeMat4(-0.11, 1.12, 0.57, Math.PI, 0, 0) });
            kParts.push({ geo: kFang, color: 0xffffff, matrix: makeMat4(0.11, 1.12, 0.57, Math.PI, 0, 0) });
          }
          subject = mergedActor(kParts, 0, 0.04, 0);
          kTorso.dispose(); kBelly.dispose(); kHead.dispose(); kSnout.dispose(); kHorn.dispose();
          kSpike.dispose(); kArm.dispose(); kTail.dispose(); kEye.dispose(); kPupil.dispose();
          kFang.dispose(); kBar.dispose(); kCyl.dispose(); kRing.dispose();
        } else {
          var hBaseCol = parseColorHex(heroMeta && heroMeta.color, 0x1e3a8a);
          var sParts = [];
          var sBody = new T.LatheGeometry([[0,-.48],[.469,-.48],[.551,-.412],[.427,.122],[.418,.326],[.233,.48],[0,.48]].map(function (p) { return new T.Vector2(p[0],p[1]); }),16);
          var sCape = new T.BoxGeometry(0.98, 0.90, 0.10);
          var sObi = new T.CylinderGeometry(0.46, 0.48, 0.15, 14);
          var sArm = new T.CylinderGeometry(.105,.151,.527,10);
          var sHand = new T.SphereGeometry(0.095, 8, 8);
          var sHead = new T.SphereGeometry(0.34, 16, 12);
          var sEye = new T.SphereGeometry(0.048, 6, 6);
          var sBrow = new T.BoxGeometry(0.12, 0.032, 0.04);
          var sProp1 = new T.CylinderGeometry(0.22, 0.24, 0.30, 12);
          var sProp2 = Momo.Diorama.building(.66,.081,.66,.067);
          var sCrest = new T.ConeGeometry(0.14, 0.38, 6);
          var sHalo = new T.SphereGeometry(0.16, 10, 8);
          var sBeard = new T.ConeGeometry(0.17, 0.44, 8);
          var sBlade = new T.BoxGeometry(0.06, 0.88, 0.05);

          var isWestern = (cid === 'hero_sapporo' || cid === 'hero_odawara' || cid === 'hero_saitama' || cid === 'hero_kochi');
          var isBakumatsu = (cid === 'hero_nagasaki' || cid === 'hero_shimonoseki');
          var isMomotaro = (cid === 'hero_okayama');
          var isKomond = (cid === 'hero_mito');
          var isIzumo = (cid === 'hero_izumo');
          var isNaha = (cid === 'hero_naha');

          if (isWestern) {
            sParts.push({ geo: sBody, color: hBaseCol, matrix: makeMat4(0, 0.50, 0) });
            sParts.push({ geo: sObi, color: 0xf8fafc, matrix: makeMat4(0, 0.86, 0.08, 0, 0, 0, 0.62, 1.0, 0.72) });
            sParts.push({ geo: sArm, color: hBaseCol, matrix: makeMat4(-0.46, 0.62, 0.06, 0, 0, 0.35) });
            sParts.push({ geo: sArm, color: hBaseCol, matrix: makeMat4(0.46, 0.64, 0.10, -0.25, 0, -0.35) });
            sParts.push({ geo: sHand, color: 0xffd7b5, matrix: makeMat4(-0.56, 0.40, 0.08) });
            sParts.push({ geo: sHand, color: 0xffd7b5, matrix: makeMat4(0.56, 0.46, 0.22) });
            sParts.push({ geo: sHead, color: 0xffd7b5, matrix: makeMat4(0, 1.23, 0.02) });
            if (cid === 'hero_odawara') {
              // Commodore Perry admiral bicorne hat w/ gold trim
              sParts.push({ geo: sProp2, color: 0x0f172a, matrix: makeMat4(0, 1.54, 0.02, 0, 0, 0, 1.35, 3.2, 0.45) });
              sParts.push({ geo: sProp2, color: 0xfacc15, matrix: makeMat4(0, 1.64, 0.02, 0, 0, 0, 1.38, 0.6, 0.48) });
            } else {
              // Top hat w/ satin ribbon
              sParts.push({ geo: sProp2, color: 0x0f172a, matrix: makeMat4(0, 1.50, 0.02) });
              sParts.push({ geo: sProp1, color: 0x0f172a, matrix: makeMat4(0, 1.68, 0.02) });
              sParts.push({ geo: sProp1, color: 0xfacc15, matrix: makeMat4(0, 1.56, 0.02, 0, 0, 0, 1.04, 0.22, 1.04) });
            }
            if (cid === 'hero_sapporo' || cid === 'hero_odawara') {
              sParts.push({ geo: sBeard, color: 0xe2e8f0, matrix: makeMat4(0, 1.02, 0.29, Math.PI, 0, 0) });
            }
          } else if (isBakumatsu) {
            // Sakamoto Ryoma / Takasugi Shinsaku: hakama, haori jacket, spiky hair & katana
            sParts.push({ geo: sBody, color: hBaseCol, matrix: makeMat4(0, 0.50, 0) });
            sParts.push({ geo: sObi, color: 0xf8fafc, matrix: makeMat4(0, 0.46, 0) });
            sParts.push({ geo: sArm, color: hBaseCol, matrix: makeMat4(-0.46, 0.62, 0.06, 0, 0, 0.35) });
            sParts.push({ geo: sArm, color: hBaseCol, matrix: makeMat4(0.46, 0.64, 0.14, -0.35, 0, -0.35) });
            sParts.push({ geo: sBlade, color: 0xe2e8f0, matrix: makeMat4(-0.44, 0.46, 0.24, 0.85, 0, 0.25) });
            sParts.push({ geo: sHead, color: 0xffd7b5, matrix: makeMat4(0, 1.23, 0.02) });
            sParts.push({ geo: sProp1, color: 0x111827, matrix: makeMat4(0, 1.46, -0.02, 0, 0, 0, 1.38, 0.65, 1.38) });
            sParts.push({ geo: sCrest, color: 0x111827, matrix: makeMat4(0, 1.62, -0.14, -0.45, 0, 0, 0.8, 0.9, 0.8) });
          } else if (isMomotaro) {
            sParts.push({ geo: sBody, color: 0x1e3a8a, matrix: makeMat4(0, 0.50, 0) });
            sParts.push({ geo: sCape, color: 0xe11d48, matrix: makeMat4(0, 0.62, -0.18, 0.14, 0, 0) });
            sParts.push({ geo: sObi, color: 0xfacc15, matrix: makeMat4(0, 0.44, 0) });
            sParts.push({ geo: sArm, color: 0x1e3a8a, matrix: makeMat4(-0.46, 0.62, 0.06, 0, 0, 0.35) });
            sParts.push({ geo: sArm, color: 0x1e3a8a, matrix: makeMat4(0.46, 0.62, 0.06, 0, 0, -0.35) });
            sParts.push({ geo: sHead, color: 0xffd7b5, matrix: makeMat4(0, 1.23, 0.02) });
            sParts.push({ geo: sProp1, color: 0x111827, matrix: makeMat4(0, 1.56, -0.02, 0, 0, 0, 0.48, 0.88, 0.48) });
            sParts.push({ geo: sObi, color: 0xf8fafc, matrix: makeMat4(0, 1.39, 0.02, 0, 0, 0, 0.80, 0.72, 0.80) });
            sParts.push({ geo: sHalo, color: 0xf472b6, matrix: makeMat4(0, 1.41, 0.35, 0, 0, 0, 0.72, 0.72, 0.42) });
          } else if (isKomond) {
            sParts.push({ geo: sBody, color: 0x581c87, matrix: makeMat4(0, 0.50, 0) });
            sParts.push({ geo: sObi, color: 0xfacc15, matrix: makeMat4(0, 0.44, 0) });
            sParts.push({ geo: sArm, color: 0x581c87, matrix: makeMat4(-0.46, 0.62, 0.06, 0, 0, 0.35) });
            sParts.push({ geo: sArm, color: 0x581c87, matrix: makeMat4(0.46, 0.64, 0.20, -0.52, 0, -0.35) });
            sParts.push({ geo: sHead, color: 0xffd7b5, matrix: makeMat4(0, 1.23, 0.02) });
            sParts.push({ geo: sProp1, color: 0xd1d5db, matrix: makeMat4(0, 1.45, 0.0, 0, 0, 0, 1.38, 0.52, 1.38) });
            sParts.push({ geo: sBeard, color: 0xffffff, matrix: makeMat4(0, 1.00, 0.29, Math.PI, 0, 0) });
            // Gleaming gold Inro pillbox held up
            sParts.push({ geo: sHalo, color: 0xfacc15, matrix: makeMat4(0.48, 0.82, 0.45, 0, 0, 0, 0.58, 0.82, 0.35) });
          } else if (isIzumo) {
            sParts.push({ geo: sBody, color: 0xf8fafc, matrix: makeMat4(0, 0.50, 0) });
            sParts.push({ geo: sObi, color: 0x7c3aed, matrix: makeMat4(0, 0.44, 0) });
            sParts.push({ geo: sArm, color: 0xf8fafc, matrix: makeMat4(-0.46, 0.62, 0.06, 0, 0, 0.35) });
            sParts.push({ geo: sArm, color: 0xf8fafc, matrix: makeMat4(0.46, 0.62, 0.06, 0, 0, -0.35) });
            sParts.push({ geo: sHead, color: 0xffd7b5, matrix: makeMat4(0, 1.23, 0.02) });
            sParts.push({ geo: sProp1, color: 0x111827, matrix: makeMat4(0, 1.58, -0.02, 0, 0, 0, 0.72, 0.92, 0.72) });
            sParts.push({ geo: sHalo, color: 0xf1f5f9, matrix: makeMat4(-0.46, 1.08, -0.24, 0, 0, 0, 2.2, 2.3, 1.9) });
          } else {
            // Samurai Warlords w/ iconic per-hero kabuto crests, capes & weapons
            var helmCol = isNaha ? 0xdc2626 : hBaseCol;
            var crestCol = (cid === 'hero_sendai' || cid === 'hero_osaka' || cid === 'hero_hamamatsu' || cid === 'hero_kanazawa') ? 0xfacc15 : (cid === 'hero_niigata' ? 0xf8fafc : 0xfacc15);
            sParts.push({ geo: sBody, color: helmCol, matrix: makeMat4(0, 0.50, 0) });
            sParts.push({ geo: sCape, color: cid === 'hero_kyoto' ? 0x4c1d95 : (cid === 'hero_nagoya' ? 0xdc2626 : 0xb91c1c), matrix: makeMat4(0, 0.62, -0.32, 0.16, 0, 0) });
            sParts.push({ geo: sObi, color: crestCol, matrix: makeMat4(0, 0.44, 0) });
            sParts.push({ geo: sArm, color: helmCol, matrix: makeMat4(-0.46, 0.62, 0.06, 0, 0, 0.35) });
            sParts.push({ geo: sArm, color: helmCol, matrix: makeMat4(0.46, 0.64, 0.12, -0.25, 0, -0.35) });
            sParts.push({ geo: sBlade, color: 0xe2e8f0, matrix: makeMat4(0.62, 0.98, 0.28, 0.12, 0, -0.18) });
            sParts.push({ geo: sHead, color: 0xffd7b5, matrix: makeMat4(0, 1.23, 0.02) });
            sParts.push({ geo: sProp1, color: cid === 'hero_niigata' ? 0xf8fafc : (cid === 'hero_fukuoka' ? 0xdc2626 : 0x1e293b), matrix: makeMat4(0, 1.45, -0.02, 0, 0, 0, 1.48, 0.68, 1.48) });
            if (cid === 'hero_sendai') {
              // Date Masamune: iconic asymmetric golden crescent + black eyepatch
              sParts.push({ geo: sCrest, color: 0xfacc15, matrix: makeMat4(0.26, 1.68, 0.22, 0, 0, -0.78, 0.88, 1.78, 0.88) });
              sParts.push({ geo: sBrow, color: 0x0f172a, matrix: makeMat4(0.11, 1.25, 0.34, 0, 0, 0, 1.1, 2.2, 1.2) });
            } else if (cid === 'hero_osaka') {
              // Toyotomi Hideyoshi: radiant golden sunburst fan kabuto
              for (var hs = -2; hs <= 2; hs++) {
                sParts.push({ geo: sCrest, color: 0xfacc15, matrix: makeMat4(hs * 0.14, 1.72, -0.02, 0, 0, -hs * 0.34, 0.65, 1.45, 0.55) });
              }
            } else if (cid === 'hero_kofu') {
              // Takeda Shingen: fluffy white-furred Suwa kabuto + gold horns
              sParts.push({ geo: sHalo, color: 0xf8fafc, matrix: makeMat4(0, 1.54, -0.06, 0, 0, 0, 2.5, 1.4, 2.2) });
              sParts.push({ geo: sCrest, color: 0xfacc15, matrix: makeMat4(-0.18, 1.72, 0.14, 0, 0, 0.45) });
              sParts.push({ geo: sCrest, color: 0xfacc15, matrix: makeMat4(0.18, 1.72, 0.14, 0, 0, -0.45) });
            } else if (cid === 'hero_kumamoto' || cid === 'hero_kanazawa') {
              // Tall silver/gold eboshi kabuto
              sParts.push({ geo: sCrest, color: crestCol, matrix: makeMat4(0, 1.78, 0.04, 0, 0, 0, 1.18, 1.65, 1.18) });
            } else {
              sParts.push({ geo: sCrest, color: crestCol, matrix: makeMat4(-0.17, 1.64, 0.10, 0, 0, 0.50) });
              sParts.push({ geo: sCrest, color: crestCol, matrix: makeMat4(0.17, 1.64, 0.10, 0, 0, -0.50) });
            }
          }
          sParts.push({ geo: sBrow, color: 0x111827, matrix: makeMat4(-0.11, 1.32, 0.34, 0, 0, -0.14) });
          sParts.push({ geo: sBrow, color: 0x111827, matrix: makeMat4(0.11, 1.32, 0.34, 0, 0, 0.14) });
          sParts.push({ geo: sEye, color: 0x111827, matrix: makeMat4(-0.11, 1.25, 0.34) });
          sParts.push({ geo: sEye, color: 0x111827, matrix: makeMat4(0.11, 1.25, 0.34) });
          subject = mergedActor(sParts, 0, 0.04, 0);
          sBody.dispose(); sCape.dispose(); sObi.dispose(); sArm.dispose(); sHand.dispose();
          sHead.dispose(); sEye.dispose(); sBrow.dispose(); sProp1.dispose(); sProp2.dispose();
          sCrest.dispose(); sHalo.dispose(); sBeard.dispose(); sBlade.dispose();
        }
      }

      // Radiant golden halo rings behind & under hero
      var haloBack = prop('ring', 0xfacc15, 0, 1.55, -0.75, 1.75, 1.75, 0.8, null, true);
      var haloInner = prop('ring', 0xfef08a, 0, 1.55, -0.68, 1.25, 1.25, 0.6, null, true);
      var haloFloor = prop('ring', 0xfacc15, 0, 0.09, 0, 1.85, 1.85, 0.72, null, true);
      haloFloor.rotation.x = -Math.PI / 2;

      // 4 Festival Nobori Banners framing the 3D character
      var noboris = [];
      var noboriCols = [0xef4444, 0xfacc15, 0x2563eb, 0xf97316];
      var nPole = new T.CylinderGeometry(0.04, 0.04, 3.6, 8);
      var nArm = new T.CylinderGeometry(0.03, 0.03, 0.85, 6);
      nArm.rotateZ(Math.PI / 2);
      var nCloth = Momo.Diorama.cloth(.76,2.35,.04);
      var nStripe = new T.BoxGeometry(0.78, 0.34, 0.05);
      for (var ni = 0; ni < 4; ni++) {
        var sideSign = ni < 2 ? -1 : 1;
        var nx = sideSign * (2.25 + (ni % 2) * 1.15);
        var nz = -0.8 - (ni % 2) * 0.9;
        var nb = mergedActor([
          { geo: nPole, color: 0x78350f, matrix: makeMat4(0, 1.8, 0) },
          { geo: nArm, color: 0x78350f, matrix: makeMat4(sideSign * -0.4, 3.48, 0) },
          { geo: nCloth, color: noboriCols[ni], matrix: makeMat4(sideSign * -0.42, 2.25, 0) },
          { geo: nStripe, color: 0xffffff, matrix: makeMat4(sideSign * -0.42, 2.95, 0) }
        ], nx, 0, nz);
        noboris.push(nb);
      }
      nPole.dispose(); nArm.dispose(); nCloth.dispose(); nStripe.dispose();

      // Sakura blizzard
      addParticles([0xffa6c9, 0xffd1e3, 0xfef08a], 'sakura', low ? 18 : 48);

      motion(function (t, p) {
        if (subject) {
          subject.position.y = 0.06 + Math.sin(t * 2.2) * 0.08;
          subject.rotation.y = Math.sin(t * 0.9) * 0.32;
        }
        haloBack.rotation.z = t * 0.8;
        haloInner.rotation.z = -t * 1.25;
        var hp = 1.7 + Math.sin(t * 3.0) * 0.20;
        haloFloor.scale.set(hp, hp, 0.72);
        for (var nbi = 0; nbi < noboris.length; nbi++) {
          noboris[nbi].rotation.z = Math.sin(t * 2.8 + nbi) * 0.05;
        }
      });
      camY = 1.95;
      startX = -2.2;
      endX = 1.15;
      camZ = 8.6;
    }

    this.draw = function (now, dt, cut) {
      var aspect = board.camera.aspect || 1;
      camera.aspect = aspect;
      var t = reduced ? 1.25 : Math.max(0, dt / 1000);
      var p = reduced ? 0.78 : Math.min(1, t / (data.duration || 3.2));
      for (var i = 0; i < self.motion.length; i++) {
        self.motion[i](t, p, cut);
      }
      if (customCam) {
        customCam(camera, t, p, aspect);
      } else {
        var distance = camZ * Math.max(1, 0.98 / aspect);
        var bias = cut === 'income' || cut === 'assets' ? -0.26 : 0;
        camera.position.set(startX + (endX - startX) * p, camY + 0.32 * (1 - p), distance - 0.9 * p);
        camera.lookAt(target.x, target.y + bias, target.z);
      }
      camera.updateProjectionMatrix();
      board.renderer.render(scene, camera);
    };
  }

  Stage.prototype.dispose = function () {
    for (var i = 0; i < this.owned.length; i++) {
      var item = this.owned[i];
      if (item && typeof item.dispose === 'function') {
        try { item.dispose(); } catch (e) {}
      }
    }
    this.owned = [];
  };

  // ---------------------------------------------------------------------------
  // Tier B: On-Board 3D Camera Cuts & VFX
  // ---------------------------------------------------------------------------
  function classifyBoardCut(kind, data) {
    var k = String(kind || '');
    var d = data || {};
    var id = String(d.cardId || d.effectType || d.telop || d.title || '');
    var theme = String(d.theme || '');
    var part = String(d.particles || '');

    if (k === 'season' || k === 'season_reward') return 'season';
    if (k === 'station_credit' || k === 'station_debit' || k === 'station_prize') return 'coin';
    if (k === 'station_card') return 'card-reward';
    if (k === 'galaxy_cutin' || /galaxy/.test(k + ' ' + id)) return 'galaxy';
    if (d.kind === 'bad' || theme === 'crimson' || /bomby|kaiju|attack|debuff|steal|unchi|money_minus|devil|slump/.test(k + ' ' + id)) {
      return 'attack';
    }
    if (k === 'helicopter_cutin' || k === 'zekkocho_cutin' || k === 'chou_zekkocho_cutin' ||
        /express|shinkansen|linear|nozomi|super|speed|roll|zekkocho/.test(k + ' ' + id) || d.speedlines) {
      return 'express';
    }
    if (part === 'fire' || part === 'lightning') return 'attack';
    return 'celebrate';
  }

  function BoardCut(board, kind, data) {
    var T = global.THREE;
    var camera = board.camera.clone();
    var style = family(kind, data);
    var vfxMode = classifyBoardCut(kind, data);
    var low = isLowSpec(board);
    var quiet = isReducedMotion();
    var count = quiet ? 2 : (low ? 12 : 30); // 40% particles on mobile/low-spec
    var panDuration = low ? 0.34 : 0.45; // -25% pan duration on mobile/low-spec
    var unit = board._worldScale || 1;

    var scene = board.scene;
    var effects = new T.Group();
    var dummy = new T.Object3D();
    var target = new T.Vector3();
    var owned = [];

    var state = Momo.App && Momo.App.engine && Momo.App.engine.getState();
    var idx = Momo.App && Number.isInteger(Momo.App._turnActorIdx) ? Momo.App._turnActorIdx : data.actorIdx;
    var actor = state && state.players && state.players[idx];
    var node = actor && board.byId && board.byId[actor.nodeId];
    var air = !!(node && node.isAirRoute);

    var month = Number(data.month || (state && state.currentMonth) || 4);
    var seasonIdx = (month === 4 || month === 5 || month === 6 || month === 3) ? 0
      : ((month === 7 || month === 8 || month === 9) ? 1
      : ((month === 10 || month === 11) ? 2 : 3));

    var tint = (palette[style] && palette[style][2]) || 0xffd167;
    if (kind === 'station_debit') tint = 0xf16f65;
    else if (kind === 'station_credit' || kind === 'station_prize') tint = 0xffcd62;
    else if (kind === 'station_card') tint = 0x86e7ec;
    else if (vfxMode === 'attack') tint = 0xe85159;
    else if (vfxMode === 'express') tint = 0x38bdf8;
    else if (vfxMode === 'galaxy') tint = 0xa855f7;
    else if (vfxMode === 'season') {
      tint = [0xff9ec5, 0xfde047, 0xf97316, 0xe0f2fe][seasonIdx];
    }

    var ringCount = vfxMode === 'galaxy' ? 6 : (vfxMode === 'express' ? 4 : 3);
    var ringGeometry = new T.TorusGeometry(1, 0.055, 6, 36);
    var ringMaterial = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.82, depthWrite: false });
    var rings = new T.InstancedMesh(ringGeometry, ringMaterial, ringCount);
    rings.frustumCulled = false;

    var rainbowHex = [0xf43f5e, 0xf97316, 0xfacc15, 0x22c55e, 0x38bdf8, 0xa855f7];
    var cTmp = new T.Color();
    for (var rk = 0; rk < ringCount; rk++) {
      if (vfxMode === 'galaxy') cTmp.setHex(rainbowHex[rk % rainbowHex.length]);
      else if (vfxMode === 'express') cTmp.setHex(rk % 2 === 0 ? 0x38bdf8 : 0xfef08a);
      else cTmp.setHex(tint);
      rings.setColorAt(rk, cTmp);
    }
    if (rings.instanceColor) rings.instanceColor.needsUpdate = true;
    effects.add(rings);

    var pieceGeometry = null;
    if (vfxMode === 'express') {
      pieceGeometry = Momo.Diorama.building(.066,.066,1.43,.017);
    } else if (vfxMode === 'attack') {
      pieceGeometry = new T.OctahedronGeometry(0.18, 0);
    } else if (vfxMode === 'coin' || /money|economy|takara/.test(kind)) {
      pieceGeometry = new T.CylinderGeometry(0.16, 0.16, 0.055, 12);
    } else {
      pieceGeometry = Momo.Diorama.building(.158,.231,.053,.013);
    }
    var pieceMaterial = new T.MeshLambertMaterial({ color: 0xffffff, emissive: tint, emissiveIntensity: 0.25 });
    var pieces = new T.InstancedMesh(pieceGeometry, pieceMaterial, count);
    pieces.frustumCulled = false;

    var seasonColors = [
      [0xff9ec5, 0xffcde0, 0xffffff],
      [0xfde047, 0x38bdf8, 0xff6b9d],
      [0xf97316, 0xef4444, 0xfacc15],
      [0xffffff, 0xdbeafe, 0x93c5fd]
    ];
    for (var i = 0; i < count; i++) {
      if (vfxMode === 'galaxy') cTmp.setHex(rainbowHex[i % rainbowHex.length]);
      else if (vfxMode === 'season') cTmp.setHex(seasonColors[seasonIdx][i % 3]);
      else if (vfxMode === 'attack') cTmp.setHex(i % 3 === 0 ? 0xfacc15 : (i % 2 === 0 ? 0xef4444 : 0x9333ea));
      else if (vfxMode === 'express') cTmp.setHex(i % 2 === 0 ? 0x38bdf8 : 0xfef08a);
      else cTmp.setHex(i % 4 === 0 ? 0xfff3d3 : tint);
      pieces.setColorAt(i, cTmp);
    }
    if (pieces.instanceColor) pieces.instanceColor.needsUpdate = true;
    effects.add(pieces);

    owned.push(rings, pieces, ringGeometry, ringMaterial, pieceGeometry, pieceMaterial);

    var subject = style === 'bomby' ? board._bombyGroup : (style === 'oidon' ? board._oidonGroup : null);
    var savedPos = new T.Vector3();
    var savedRot = new T.Euler();

    this.draw = function (now, dt) {
      var t = quiet ? 1.25 : Math.max(0, dt / 1000);
      var u = quiet ? 1 : Math.min(1, t / panDuration);
      var easeOut = 1 - Math.pow(1 - u, 3);

      var base = board._camDesiredTarget || { x: 0, y: 0.36, z: 0 };
      var floorY = air ? Math.max(3.85, base.y || 3.85) : (node ? 0.36 : (base.y || 0.36));
      target.set(node ? node.x : base.x, floorY, node ? node.z : base.z);
      if (!Number.isInteger(data.targetIdx) && kind === 'eventfx') {
        target.set(base.x, air ? Math.max(3.85, base.y || 3.85) : (base.y || 0.36), base.z);
      }

      effects.position.copy(target);
      effects.scale.setScalar(unit);

      // Preserve air route camera floor targetY >= 3.85 & zoom <= 1.08
      var rawZoom = vfxMode === 'attack' ? 1.32 : (vfxMode === 'express' ? 1.26 : 1.21);
      var zoom = air ? Math.min(1.08, rawZoom) : rawZoom;
      var dist = (board._baseCamDist || 34) / zoom;
      var tilt = board._camPitchRad || ((52 * Math.PI) / 180);
      var sweep = 0;

      camera.copy(board.camera);
      var zoomTo = new T.Vector3(
        target.x,
        target.y + dist * Math.sin(tilt),
        target.z + dist * Math.cos(tilt)
      );
      if (!quiet && kind !== 'eventfx' && kind !== 'roulette') {
        camera.position.lerp(zoomTo, easeOut);
        camera.lookAt(target);
      }

      // Animate category-specific rings
      for (var k = 0; k < ringCount; k++) {
        var cyc = quiet ? (0.25 + k * 0.14) : ((t * (vfxMode === 'express' ? 1.3 : 0.78) + k / ringCount) % 1);
        if (vfxMode === 'galaxy') {
          var gR = 0.85 + Math.sin(cyc * Math.PI) * 0.75;
          dummy.position.set(0, 0.22 + cyc * 3.8, 0);
          dummy.rotation.set(-Math.PI / 2, 0, t * 2.2 + k);
          dummy.scale.set(gR, gR, 1);
        } else if (vfxMode === 'express') {
          var eR = 0.75 + cyc * 1.45;
          dummy.position.set(0, 0.55, -1.2 + cyc * 2.4);
          dummy.rotation.set(0, 0, t * 3.0 + k);
          dummy.scale.set(eR, eR, 1);
        } else if (vfxMode === 'attack') {
          var aR = 2.05 - cyc * 1.35;
          dummy.position.set(0, 0.24 + k * 0.24, 0);
          dummy.rotation.set(-Math.PI / 2, 0, -t * 2.5);
          dummy.scale.set(aR, aR, 1);
        } else {
          var sR = 0.85 + cyc * 1.35;
          dummy.position.set(0, 0.20 + 0.15 * k, 0);
          dummy.rotation.set(-Math.PI / 2, 0, t * 0.35);
          dummy.scale.set(sR, sR, 1);
        }
        dummy.updateMatrix();
        rings.setMatrixAt(k, dummy.matrix);
      }
      rings.instanceMatrix.needsUpdate = true;

      // Animate category-specific particles
      for (var j = 0; j < count; j++) {
        var ph = quiet ? ((j * 0.37) % 1) : ((j * 0.618 + t * (vfxMode === 'express' ? 1.4 : (vfxMode === 'attack' ? 0.78 : 0.42))) % 1);
        var ang = j * 2.399 + t * (vfxMode === 'attack' ? 3.2 : 1.1);
        if (vfxMode === 'express') {
          dummy.position.set(Math.cos(j * 1.7) * 1.65, 0.45 + (j % 4) * 0.42, -2.5 + ph * 5.0);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 0.75 + ph * 0.8);
        } else if (vfxMode === 'galaxy') {
          var radG = 0.75 + Math.sin(ph * Math.PI) * 1.15;
          dummy.position.set(Math.cos(ang) * radG, 0.2 + ph * 4.2, Math.sin(ang) * radG);
          dummy.rotation.set(t + ang, ang, ph * 6);
          dummy.scale.setScalar(0.8 + Math.sin(ph * Math.PI) * 0.7);
        } else if (vfxMode === 'attack') {
          var radA = 0.6 + (1 - ph) * 1.9;
          dummy.position.set(Math.cos(ang) * radA, 0.4 + Math.sin(ph * Math.PI) * 2.1, Math.sin(ang) * radA);
          dummy.rotation.set(t * 4 + j, ang, t * 3);
          dummy.scale.setScalar(0.75 + Math.sin(ph * Math.PI) * 0.6);
        } else if (vfxMode === 'coin') {
          var progress = quiet ? .6 : Math.min(1, Math.max(0, t * 1.32 - j * .022));
          var radius = (kind === 'station_prize' ? 2.5 : 1.3) * progress;
          var height = kind === 'station_debit' ? 3 * (1 - progress) : .15 + 3.4 * Math.sin(progress * Math.PI * .75);
          dummy.position.set(Math.cos(ang)*radius, height, Math.sin(ang)*radius);
          dummy.rotation.set(ang*.8,ang,t*3);
          dummy.scale.setScalar(progress > 0 && progress < 1 ? 1.2 - progress*.6 : .001);
        } else if (vfxMode === 'card-reward') {
          var spin = quiet ? .72 : Math.min(1,t * 1.3);
          dummy.position.set(Math.cos(ang)*spin*1.8, .25 + spin*2.6, Math.sin(ang)*spin*1.8);
          dummy.rotation.set(.1,ang,Math.sin(ang)*.35);
          dummy.scale.set(1.6,2.1,1);
        } else if (vfxMode === 'season') {
          if (seasonIdx === 1) {
            // Summer aerial firework sparks
            var spR = ph * 2.2;
            dummy.position.set(Math.cos(ang) * spR, 1.5 + Math.sin(j * 1.3) * spR - ph * ph * 0.6, Math.sin(ang) * spR);
            dummy.scale.setScalar(Math.max(0.1, (1 - ph) * 1.3));
          } else {
            // Spring sakura / Autumn maple / Winter snow
            var radS = 1.1 + Math.sin(ph * Math.PI) * 1.25;
            var sway = seasonIdx === 0 || seasonIdx === 2 ? Math.sin(t * 3 + j) * 0.45 : 0;
            dummy.position.set(Math.cos(ang) * radS + sway, 3.8 - ph * 3.5, Math.sin(ang) * radS);
            dummy.scale.setScalar(0.7 + Math.sin(ph * Math.PI) * 0.6);
          }
          dummy.rotation.set(t * 2 + j, ang, ph * 5);
        } else {
          var radC = 1.0 + Math.sin(ph * Math.PI) * 1.1;
          dummy.position.set(Math.cos(ang) * radC, 0.35 + Math.sin(ph * Math.PI) * 2.4, Math.sin(ang) * radC);
          dummy.rotation.set(t + ang, ang, ph * 5);
          dummy.scale.setScalar(0.72 + Math.sin(ph * Math.PI));
        }
        dummy.updateMatrix();
        pieces.setMatrixAt(j, dummy.matrix);
      }
      pieces.instanceMatrix.needsUpdate = true;

      if (subject && subject.visible) {
        savedPos.copy(subject.position);
        savedRot.copy(subject.rotation);
        subject.position.y += quiet ? 0 : Math.max(0, 1 - t / 0.65) * 2.5 * unit;
        if (data.role === 'bomby_transform' && !quiet) subject.rotation.y += Math.min(1, t / 0.65) * TAU;
      }

      scene.add(effects);
      try {
        board.renderer.render(scene, camera);
      } finally {
        scene.remove(effects);
        if (subject && subject.visible) {
          subject.position.copy(savedPos);
          subject.rotation.copy(savedRot);
        }
      }
    };

    this.dispose = function () {
      for (var oi = 0; oi < owned.length; oi++) {
        if (owned[oi] && typeof owned[oi].dispose === 'function') {
          try { owned[oi].dispose(); } catch (e) {}
        }
      }
      owned = [];
    };
  }

  // ---------------------------------------------------------------------------
  // Registry & Lifecycle Safety (Hard TTLs, Immediate #app[data-event-stage] Sync)
  // ---------------------------------------------------------------------------
  function syncAppAttr(chosenEntry) {
    var app = document.getElementById('app');
    if (!app) return;
    if (!chosenEntry) {
      if (app.hasAttribute('data-event-stage')) app.removeAttribute('data-event-stage');
      if (app.hasAttribute('data-event-stage-tier')) app.removeAttribute('data-event-stage-tier');
    } else {
      var tier = chosenEntry.isTheatre ? 'theatre' : 'board';
      if (app.dataset.eventStage !== chosenEntry.kind) {
        app.dataset.eventStage = chosenEntry.kind;
      }
      if (app.dataset.eventStageTier !== tier) {
        app.dataset.eventStageTier = tier;
      }
    }
  }

  function findNextChosenEntry() {
    var best = null;
    for (var i = active.length - 1; i >= 0; i--) {
      var e = active[i];
      if (!e.el || !e.el.isConnected || e.el.classList.contains('hidden')) continue;
      if (!best || e.priority > best.priority) best = e;
    }
    if (!best) return null;
    if (best.priority === 5 && !best.el.dataset.cut) return null;
    return best;
  }

  function remove(entry) {
    if (!entry || entry._removed) return;
    entry._removed = true;
    if (entry.ttlTimer) {
      clearTimeout(entry.ttlTimer);
      entry.ttlTimer = null;
    }
    if (entry.observer) {
      try { entry.observer.disconnect(); } catch (e) {}
      entry.observer = null;
    }
    if (entry.parentObserver) {
      try { entry.parentObserver.disconnect(); } catch (e) {}
      entry.parentObserver = null;
    }
    if (entry.stage && typeof entry.stage.dispose === 'function') {
      try { entry.stage.dispose(); } catch (e) {}
      entry.stage = null;
    }
    if (entry.el) {
      entry.el.classList.remove('event-stage-owner');
    }
    var idx = active.indexOf(entry);
    if (idx >= 0) active.splice(idx, 1);
    syncAppAttr(findNextChosenEntry());
  }

  function show(el, kind, data, priority) {
    var board = Momo.App && Momo.App.renderer;
    if (!el || !board || !board.webglAvailable) return;

    for (var i = active.length - 1; i >= 0; i--) {
      if (active[i].el === el) remove(active[i]);
    }

    var d = data || {};
    var prio = priority || 1;
    var isTheatre = isTheatreStage(kind, d, prio);
    var ttlMs = MAX_TTL_TIER_A;
    if (!isTheatre) {
      var rawB = d.duration > 0 ? d.duration + 350 : (d.durationMs > 0 ? d.durationMs + 350 : (d.autoCloseMs > 0 ? d.autoCloseMs + 350 : MAX_TTL_TIER_B));
      ttlMs = Math.min(MAX_TTL_TIER_B, Math.max(700, rawB));
    } else if (prio !== 5 && d.autoCloseMs > 0) {
      ttlMs = Math.min(MAX_TTL_TIER_A, Math.max(2400, d.autoCloseMs + 900));
    } else {
      ttlMs = kind === 'finale' ? Math.max(MAX_TTL_TIER_A, d.duration * 1000 + 1000) : MAX_TTL_TIER_A;
    }

    var entry = {
      el: el,
      kind: kind,
      data: d,
      priority: prio,
      isTheatre: isTheatre,
      stage: null,
      start: performance.now(),
      ttlMs: ttlMs,
      ttlTimer: null,
      observer: null,
      parentObserver: null,
      _removed: false
    };

    entry.ttlTimer = setTimeout(function () {
      remove(entry);
    }, ttlMs + 40);

    if (typeof global.MutationObserver === 'function') {
      try {
        entry.observer = new global.MutationObserver(function () {
          if (!entry.el.isConnected || entry.el.classList.contains('hidden')) {
            remove(entry);
          }
        });
        entry.observer.observe(el, { attributes: true, attributeFilter: ['class'] });

        if (el.parentNode) {
          entry.parentObserver = new global.MutationObserver(function () {
            if (!entry.el.isConnected) remove(entry);
          });
          entry.parentObserver.observe(el.parentNode, { childList: true });
        }
      } catch (e) {}
    }

    active.push(entry);
    if (prio !== 5 || el.dataset.cut) {
      el.classList.add('event-stage-owner');
    }
    syncAppAttr(findNextChosenEntry());
  }

  function dismiss(el) {
    var targetEl = typeof el === 'string' ? document.querySelector(el) : el;
    if (!targetEl) return false;
    var removedAny = false;
    for (var i = active.length - 1; i >= 0; i--) {
      if (active[i].el === targetEl) {
        remove(active[i]);
        removedAny = true;
      }
    }
    if (!active.length) syncAppAttr(null);
    return removedAny;
  }

  function clearNonTheatre() {
    for (var i = active.length - 1; i >= 0; i--) {
      var e = active[i];
      if (!e.isTheatre || !e.el || !e.el.isConnected || e.el.classList.contains('hidden')) {
        remove(e);
      }
    }
    syncAppAttr(findNextChosenEntry());
  }

  function clear() {
    while (active.length) remove(active[active.length - 1]);
    syncAppAttr(null);
  }

  Momo.EventStage = {
    show: show,
    dismiss: dismiss,
    clearNonTheatre: clearNonTheatre,
    clear: clear,
    render: function (board, now) {
      var chosen = null;
      var ts = typeof now === 'number' ? now : performance.now();
      for (var i = active.length - 1; i >= 0; i--) {
        var e = active[i];
        if (!e.el || !e.el.isConnected || e.el.classList.contains('hidden') || (ts - e.start >= e.ttlMs)) {
          remove(e);
          continue;
        }
        if (!chosen || e.priority > chosen.priority) chosen = e;
      }
      if (!chosen) {
        syncAppAttr(null);
        return false;
      }
      if (chosen.priority === 5 && !chosen.el.dataset.cut) {
        syncAppAttr(null);
        return false;
      }
      if (!chosen.stage) {
        try {
          chosen.stage = chosen.isTheatre
            ? new Stage(board, chosen.kind, chosen.data)
            : new BoardCut(board, chosen.kind, chosen.data);
        } catch (err) {
          remove(chosen);
          return false;
        }
      }
      chosen.el.classList.add('event-stage-owner');
      syncAppAttr(chosen);
      try {
        chosen.stage.draw(ts, Math.max(0, ts - chosen.start), chosen.el.dataset.cut);
      } catch (errDraw) {
        remove(chosen);
        return false;
      }
      return true;
    }
  };
})(window);
