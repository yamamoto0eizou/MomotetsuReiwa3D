(function (global) {
  'use strict';

  var Momo = (global.Momo = global.Momo || {});

  // ---------------------------------------------------------------------------
  // Deterministic PRNG & Geometry / Texture Utilities
  // ---------------------------------------------------------------------------
  function createRng(seed) {
    var s = (seed >>> 0) || 123456789;
    return function () {
      s |= 0;
      s = (s + 0x6d2b79f5) | 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function mergeGeometries(parts, opts) {
    if (!parts || parts.length === 0) return null;
    var THREE = global.THREE;
    opts = opts || {};
    var withColors = !!opts.withColors;
    var copyUv = !!opts.copyUv;
    var planarUvScale = typeof opts.planarUvScale === 'number' ? opts.planarUvScale : 0;
    var needUv = copyUv || planarUvScale !== 0;

    var totalVerts = 0;
    var prepared = [];
    var tmpPos = new THREE.Vector3();
    var tmpNorm = new THREE.Vector3();
    var normalMat = new THREE.Matrix3();
    var col = new THREE.Color();

    for (var i = 0; i < parts.length; i++) {
      var part = parts[i];
      if (!part || !part.geo) continue;
      var src = part.geo.index ? part.geo.toNonIndexed() : part.geo;
      if (!src.attributes.normal) {
        src.computeVertexNormals();
      }
      var posAttr = src.attributes.position;
      if (!posAttr) {
        if (src !== part.geo) src.dispose();
        continue;
      }
      totalVerts += posAttr.count;
      prepared.push({
        geo: src,
        ownsGeo: src !== part.geo,
        color: part.color != null ? part.color : 0xffffff,
        vertexColors: part.vertexColors === true,
        matrix: part.matrix || null
      });
    }

    if (totalVerts === 0) return null;

    var positions = new Float32Array(totalVerts * 3);
    var normals = new Float32Array(totalVerts * 3);
    var colors = withColors ? new Float32Array(totalVerts * 3) : null;
    var uvs = needUv ? new Float32Array(totalVerts * 2) : null;
    var offset = 0;

    for (var j = 0; j < prepared.length; j++) {
      var item = prepared[j];
      var g = item.geo;
      var pAttr = g.attributes.position;
      var nAttr = g.attributes.normal;
      var uAttr = copyUv ? g.attributes.uv : null;
      var colorAttr = item.vertexColors ? g.attributes.color : null;
      var count = pAttr.count;
      if (withColors) col.set(item.color);
      if (item.matrix) normalMat.getNormalMatrix(item.matrix);

      for (var v = 0; v < count; v++) {
        tmpPos.fromBufferAttribute(pAttr, v);
        if (item.matrix) tmpPos.applyMatrix4(item.matrix);

        if (nAttr) {
          tmpNorm.fromBufferAttribute(nAttr, v);
          if (item.matrix) tmpNorm.applyMatrix3(normalMat).normalize();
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

        if (colors) {
          colors[idx3] = colorAttr ? colorAttr.getX(v) : col.r;
          colors[idx3 + 1] = colorAttr ? colorAttr.getY(v) : col.g;
          colors[idx3 + 2] = colorAttr ? colorAttr.getZ(v) : col.b;
        }

        if (uvs) {
          var idx2 = (offset + v) * 2;
          if (planarUvScale !== 0) {
            uvs[idx2] = tmpPos.x * planarUvScale;
            uvs[idx2 + 1] = -tmpPos.z * planarUvScale;
          } else if (uAttr) {
            uvs[idx2] = uAttr.getX(v);
            uvs[idx2 + 1] = uAttr.getY(v);
          }
        }
      }

      offset += count;
      if (item.ownsGeo) g.dispose();
    }

    var merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    if (colors) merged.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    if (uvs) merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    merged.computeBoundingSphere();
    return merged;
  }

  function mergeColoredGeometries(parts, opts) {
    var o = opts ? Object.assign({}, opts, { withColors: true }) : { withColors: true };
    return mergeGeometries(parts, o);
  }

  function mergePlainGeometries(parts, opts) {
    var o = opts ? Object.assign({}, opts, { withColors: false }) : { withColors: false };
    return mergeGeometries(parts, o);
  }

  function makeMatrix(x, y, z, rx, ry, rz, sx, sy, sz) {
    var THREE = global.THREE;
    var m = new THREE.Matrix4();
    var q = new THREE.Quaternion();
    var e = new THREE.Euler(rx || 0, ry || 0, rz || 0, 'YXZ');
    q.setFromEuler(e);
    m.compose(
      new THREE.Vector3(x || 0, y || 0, z || 0),
      q,
      new THREE.Vector3(sx == null ? 1 : sx, sy == null ? 1 : sy, sz == null ? 1 : sz)
    );
    return m;
  }

  function createRoundedRectShape(w, d, radius) {
    var THREE = global.THREE;
    var hw = w * 0.5;
    var hd = d * 0.5;
    var r = Math.min(radius, hw * 0.45, hd * 0.45);
    var shape = new THREE.Shape();
    shape.moveTo(-hw + r, -hd);
    shape.lineTo(hw - r, -hd);
    shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
    shape.lineTo(hw, hd - r);
    shape.quadraticCurveTo(hw, hd, hw - r, hd);
    shape.lineTo(-hw + r, hd);
    shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
    shape.lineTo(-hw, -hd + r);
    shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
    return shape;
  }

  function createGableRoofGeometry(width, height, depth) {
    var THREE = global.THREE;
    var shape = new THREE.Shape();
    shape.moveTo(-width * 0.5, 0);
    shape.lineTo(width * 0.5, 0);
    shape.lineTo(0, height);
    shape.closePath();
    var geo = new THREE.ExtrudeGeometry(shape, {
      depth: depth,
      bevelEnabled: false
    });
    geo.translate(0, 0, -depth * 0.5);
    return geo;
  }

  function createLocalStationGeometry() {
    var THREE = global.THREE;
    var box = new THREE.BoxGeometry(1, 1, 1);
    var roof = createGableRoofGeometry(1.26, 0.29, 0.58);
    var clock = new THREE.CylinderGeometry(0.5, 0.5, 1, 14);
    clock.rotateX(Math.PI / 2);
    var parts = [];
    function add(color, x, y, z, width, height, depth, geometry) {
      parts.push({ geo: geometry || box, color: color, matrix: makeMatrix(x, y, z, 0, 0, 0, width, height, depth) });
    }

    // Weathered platform edge, pale paving, platform trim, and yellow tactile strip on the track side.
    add(0x536451, 0, 0.002, 0.06, 1.32, 0.016, 0.79);
    add(0x626c78, 0, 0.036, 0.06, 1.29, 0.038, 0.77);
    add(0xdce5ea, 0, 0.071, 0.075, 1.24, 0.043, 0.73);
    add(0x94a3b8, 0, 0.094, 0.325, 1.20, 0.008, 0.014);
    add(0xeabb38, 0, 0.097, 0.403, 1.14, 0.009, 0.056);
    for (var i = 0; i < 8; i++) {
      add(0xffdb65, (i - 3.5) * 0.137, 0.105, 0.403, 0.063, 0.010, 0.029);
    }

    // Main stucco walls, stone plinth, timber corner pilasters & upper frieze trim.
    add(0xf6ecd8, 0, 0.26, -0.04, 1.04, 0.345, 0.43);
    add(0xc5ad8e, 0, 0.135, -0.035, 1.06, 0.08, 0.445);
    add(0x5f8591, 0, 0.398, -0.03, 1.07, 0.036, 0.455);
    add(0x7c5a44, -0.515, 0.26, 0.175, 0.045, 0.34, 0.045);
    add(0x7c5a44, 0.515, 0.26, 0.175, 0.045, 0.34, 0.045);

    // Sliding entrance doorway with warm transom glow, mullion, and granite step.
    add(0x453b43, 0, 0.232, 0.185, 0.28, 0.25, 0.045);
    add(0x7dc4d0, 0, 0.235, 0.212, 0.215, 0.206, 0.015);
    add(0xfff3c4, 0, 0.315, 0.215, 0.21, 0.036, 0.012);
    add(0x76604e, 0, 0.233, 0.225, 0.02, 0.209, 0.01);
    add(0x78787b, 0, 0.107, 0.242, 0.36, 0.026, 0.075);

    // Side windows with warm interior glow, mullions, sill ledges, awning posts, and platform bench.
    for (var side = -1; side <= 1; side += 2) {
      var windowX = side * 0.325;
      add(0x6a5446, windowX, 0.277, 0.187, 0.242, 0.148, 0.038);
      add(0x95cbd2, windowX, 0.277, 0.21, 0.192, 0.108, 0.016);
      add(0xfef08a, windowX, 0.252, 0.214, 0.186, 0.045, 0.010);
      add(0xf2e5ca, windowX, 0.277, 0.223, 0.018, 0.11, 0.009);
      add(0xf2e5ca, windowX, 0.277, 0.223, 0.19, 0.015, 0.009);
      add(0xb58c6a, windowX, 0.19, 0.226, 0.268, 0.022, 0.052);
      add(0x795342, side * 0.501, 0.206, 0.306, 0.038, 0.239, 0.039);
      add(0xf2e8da, side * 0.501, 0.104, 0.306, 0.055, 0.03, 0.055);
    }
    // Cozy wooden platform bench on the right side
    add(0x9a643d, 0.34, 0.135, 0.275, 0.20, 0.022, 0.055);
    add(0x5b3b24, 0.27, 0.112, 0.275, 0.022, 0.038, 0.045);
    add(0x5b3b24, 0.41, 0.112, 0.275, 0.022, 0.038, 0.045);

    // Striped canopy awning with crisp sign valance trim.
    add(0x315968, 0, 0.342, 0.254, 1.14, 0.042, 0.236);
    for (var ast = -3; ast <= 3; ast++) {
      add(ast % 2 === 0 ? 0xf8fafc : 0x3b6f80, ast * 0.152, 0.326, 0.365, 0.145, 0.024, 0.022);
    }
    // Small hanging station signboard under canopy
    add(0x1e293b, 0, 0.365, 0.376, 0.32, 0.064, 0.018);
    add(0xffffff, 0, 0.365, 0.386, 0.28, 0.044, 0.008);

    // Overhanging roof eaves, pitched tile roof, ridge cap, finials, and station clock gable.
    add(0xf6eee0, 0, 0.427, -0.038, 1.24, 0.035, 0.585);
    add(0x6e3f45, 0, 0.442, -0.038, 1, 1, 1, roof);
    add(0xb37c74, 0, 0.728, -0.038, 0.078, 0.046, 0.60);
    add(0xfacc15, 0, 0.752, 0.245, 0.055, 0.055, 0.055);
    add(0xfacc15, 0, 0.752, -0.32, 0.055, 0.055, 0.055);
    for (var seam = -2; seam <= 2; seam++) {
      add(0x956162, 0, 0.451, -0.038 + seam * 0.115, 1.005, 1, 0.018, roof);
    }
    add(0x382f36, 0, 0.528, 0.256, 0.172, 0.172, 0.045, clock);
    add(0xffedc6, 0, 0.528, 0.282, 0.132, 0.132, 0.012, clock);
    add(0x4a382e, 0, 0.540, 0.291, 0.010, 0.042, 0.009);
    add(0x4a382e, 0.017, 0.525, 0.291, 0.038, 0.010, 0.009);

    var result = mergeColoredGeometries(parts);
    box.dispose();
    roof.dispose();
    clock.dispose();
    return result;
  }

  function createFujiGeometry() {
    var THREE = global.THREE;
    var sectors = 48;
    var profile = [
      [1.58, 0.022, 0x5f7954], [1.41, 0.082, 0x547461], [1.23, 0.18, 0x4d7073],
      [1.05, 0.315, 0x486783], [0.90, 0.50, 0x43648b], [0.77, 0.71, 0x46668f],
      [0.65, 0.95, 0x425c83], [0.55, 1.20, 0x47628a], [0.47, 1.42, 0x547193],
      [0.45, 1.46, 0xc8dfed], [0.38, 1.64, 0xe0edf6], [0.29, 1.84, 0xe9f2f7],
      [0.213, 2.02, 0xf0f6f8], [0.155, 2.21, 0xf4f9f8], [0.081, 2.16, 0xb8cedf]
    ];
    var positions = [];
    var colors = [];
    var indices = [];
    var color = new THREE.Color();
    for (var row = 0; row < profile.length; row++) {
      var ring = profile[row];
      var boundary = row === 8 || row === 9;
      for (var sector = 0; sector < sectors; sector++) {
        var angle = sector * Math.PI * 2 / sectors;
        var ridge = Math.sin(angle * 7 + 0.48) * 0.55 + Math.sin(angle * 11 - 0.91) * 0.27 + Math.sin(angle * 3) * 0.18;
        var snowTongue = Math.pow(Math.max(0, Math.cos(angle * 6 - 0.6)), 4) * 0.14;
        var drift = Math.sin(angle * 5 - 0.30) * 0.075 + ridge * 0.15 - snowTongue;
        var radius = ring[0] * (1 + ridge * 0.052) - (boundary ? drift * 0.47 : 0);
        var height = ring[1] + (boundary ? drift : Math.sin(angle * 3 + 0.38) * (row > 11 ? 0.031 : 0.014));
        positions.push(Math.cos(angle) * radius, height, Math.sin(angle) * radius * 0.94);
        color.set(ring[2]).multiplyScalar(1 + ridge * (row < 9 ? 0.115 : 0.049));
        colors.push(color.r, color.g, color.b);
        if (row === 0) continue;
        var next = (sector + 1) % sectors;
        var base = (row - 1) * sectors;
        indices.push(base + sector, base + sectors + sector, base + next,
          base + next, base + sectors + sector, base + sectors + next);
      }
    }
    var craterFloor = positions.length / 3;
    positions.push(0, 2.118, 0);
    color.setHex(0xa9bcd2);
    colors.push(color.r, color.g, color.b);
    var rim = (profile.length - 1) * sectors;
    for (var i = 0; i < sectors; i++) {
      indices.push(rim + i, craterFloor, rim + (i + 1) % sectors);
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  function createArrowGeometry() {
    var THREE = global.THREE;
    var shape = new THREE.Shape();
    // 2D sleek arrow pointing +Y in shape space -> rotated to point +Z in world space
    shape.moveTo(-0.14, -0.30);
    shape.lineTo(0.14, -0.30);
    shape.lineTo(0.14, 0.04);
    shape.lineTo(0.34, 0.04);
    shape.lineTo(0.0, 0.46);
    shape.lineTo(-0.34, 0.04);
    shape.lineTo(-0.14, 0.04);
    shape.closePath();
    var geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.025,
      bevelSegments: 2
    });
    geo.rotateX(Math.PI / 2);
    geo.center();
    return geo;
  }

  function createUnchiSwirlGeometry() {
    var THREE = global.THREE;
    var turns = 2.65;
    var steps = 54;
    var radialSegs = 10;
    var stride = radialSegs + 1;
    var positions = [];
    var indices = [];
    var up = new THREE.Vector3(0, 1, 0);
    var tangent = new THREE.Vector3();
    var uVec = new THREE.Vector3();
    var vVec = new THREE.Vector3();

    function spineAt(t) {
      var angle = t * turns * Math.PI * 2;
      var rad = 0.34 * (1 - 0.86 * Math.pow(t, 0.92));
      var yy = 0.11 + 0.50 * t;
      return new THREE.Vector3(Math.cos(angle) * rad, yy, Math.sin(angle) * rad);
    }

    for (var i = 0; i <= steps; i++) {
      var t = i / steps;
      var c = spineAt(t);
      var cNext = spineAt(Math.min(1, t + 0.01));
      var cPrev = spineAt(Math.max(0, t - 0.01));
      tangent.subVectors(cNext, cPrev).normalize();
      uVec.crossVectors(up, tangent);
      if (uVec.lengthSq() < 1e-5) uVec.set(1, 0, 0);
      uVec.normalize();
      vVec.crossVectors(tangent, uVec).normalize();

      var endTaper = t > 0.85 ? Math.max(0.08, (1 - t) / 0.15) : 1;
      var startTaper = t < 0.08 ? (0.45 + 0.55 * (t / 0.08)) : 1;
      var tubeR = (0.145 - 0.075 * t) * endTaper * startTaper;

      for (var j = 0; j <= radialSegs; j++) {
        var phi = (j / radialSegs) * Math.PI * 2;
        var cp = Math.cos(phi);
        var sp = Math.sin(phi);
        positions.push(
          c.x + (uVec.x * cp + vVec.x * sp) * tubeR,
          c.y + (uVec.y * cp + vVec.y * sp) * tubeR,
          c.z + (uVec.z * cp + vVec.z * sp) * tubeR
        );
      }
    }

    for (var i2 = 0; i2 < steps; i2++) {
      for (var j2 = 0; j2 < radialSegs; j2++) {
        var a = i2 * stride + j2;
        var b = (i2 + 1) * stride + j2;
        var cIdx = (i2 + 1) * stride + (j2 + 1);
        var d = i2 * stride + (j2 + 1);
        indices.push(a, d, cIdx, a, cIdx, b);
      }
    }

    var swirlGeo = new THREE.BufferGeometry();
    swirlGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    swirlGeo.setIndex(indices);
    swirlGeo.computeVertexNormals();

    var tip = new THREE.ConeGeometry(0.115, 0.25, 12);
    var basePad = new THREE.CylinderGeometry(0.34, 0.39, 0.13, 16);
    var glossBead = new THREE.SphereGeometry(0.052, 8, 6);
    var eyeOval = new THREE.SphereGeometry(0.064, 10, 8);
    var eyeShine = new THREE.SphereGeometry(0.024, 6, 6);
    var eyeShineSm = new THREE.SphereGeometry(0.013, 6, 6);
    var cheek = new THREE.SphereGeometry(0.058, 8, 6);
    var smile = new THREE.TorusGeometry(0.055, 0.014, 6, 12, Math.PI);
    var merged = mergeColoredGeometries([
      { geo: basePad, color: 0xeab308, matrix: makeMatrix(0, 0.065, 0) },
      { geo: swirlGeo, color: 0xffe14d, matrix: makeMatrix(0, 0, 0) },
      { geo: tip, color: 0xfff58c, matrix: makeMatrix(-0.025, 0.70, 0.025, 0.22, 0, 0.26) },
      // Glossy specular shine beads on the swirl tiers
      { geo: glossBead, color: 0xfffbeb, matrix: makeMatrix(-0.18, 0.44, 0.24, 0, 0, 0, 1.3, 0.65, 0.65) },
      { geo: glossBead, color: 0xfffbeb, matrix: makeMatrix(-0.12, 0.58, 0.16, 0, 0, 0, 0.95, 0.55, 0.55) },
      // Switch風のつやつや縦長黒目＋ダブル白ハイライト＋ピンクのほっぺ＋にっこり口
      { geo: eyeOval, color: 0x1e1b18, matrix: makeMatrix(-0.098, 0.34, 0.335, 0, 0, 0, 0.92, 1.48, 0.72) },
      { geo: eyeOval, color: 0x1e1b18, matrix: makeMatrix(0.098, 0.34, 0.335, 0, 0, 0, 0.92, 1.48, 0.72) },
      { geo: eyeShine, color: 0xffffff, matrix: makeMatrix(-0.114, 0.382, 0.378) },
      { geo: eyeShine, color: 0xffffff, matrix: makeMatrix(0.082, 0.382, 0.378) },
      { geo: eyeShineSm, color: 0xffffff, matrix: makeMatrix(-0.082, 0.312, 0.376) },
      { geo: eyeShineSm, color: 0xffffff, matrix: makeMatrix(0.114, 0.312, 0.376) },
      { geo: cheek, color: 0xfb7185, matrix: makeMatrix(-0.195, 0.26, 0.315, 0, 0, 0, 1.28, 0.78, 0.6) },
      { geo: cheek, color: 0xfb7185, matrix: makeMatrix(0.195, 0.26, 0.315, 0, 0, 0, 1.28, 0.78, 0.6) },
      { geo: smile, color: 0x78350f, matrix: makeMatrix(0, 0.265, 0.352, 0, 0, Math.PI) }
    ]);
    swirlGeo.dispose();
    tip.dispose();
    basePad.dispose();
    glossBead.dispose();
    eyeOval.dispose();
    eyeShine.dispose();
    eyeShineSm.dispose();
    cheek.dispose();
    smile.dispose();
    return merged;
  }

  function createSquareFrameGeometry(size, thickness) {
    var THREE = global.THREE;
    var hs = size * 0.5;
    var th = thickness;
    var barH = new THREE.BoxGeometry(size + th, 0.06, th);
    var barV = new THREE.BoxGeometry(th, 0.06, size - th);
    var merged = mergePlainGeometries([
      { geo: barH, matrix: makeMatrix(0, 0, -hs) },
      { geo: barH, matrix: makeMatrix(0, 0, hs) },
      { geo: barV, matrix: makeMatrix(-hs, 0, 0) },
      { geo: barV, matrix: makeMatrix(hs, 0, 0) }
    ]);
    barH.dispose();
    barV.dispose();
    return merged;
  }

  function createSmoothHillGeometry() {
    var THREE = global.THREE;
    // LatheGeometryはprofileが下→上(y=0→1)の順で外向き法線になる
    var profile = [
      new THREE.Vector2(1.0, 0.0),
      new THREE.Vector2(0.90, 0.14),
      new THREE.Vector2(0.72, 0.42),
      new THREE.Vector2(0.46, 0.74),
      new THREE.Vector2(0.22, 0.94),
      new THREE.Vector2(0.0, 1.0)
    ];
    var geo = new THREE.LatheGeometry(profile, 14);
    geo.computeVertexNormals();
    var pos = geo.attributes.position;
    var colors = new Float32Array(pos.count * 3);
    for (var i = 0; i < pos.count; i++) {
      var t = Math.max(0, Math.min(1, pos.getY(i)));
      // Vertical luminance gradient so base is deep shaded & summit glows sunlit
      var r = 0.56 + t * 0.44;
      var g = 0.62 + t * 0.38;
      var b = 0.54 + t * 0.38;
      colors[i * 3] = r;
      colors[i * 3 + 1] = g;
      colors[i * 3 + 2] = b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }

  function createPineCrownGeometry() {
    var THREE = global.THREE;
    var c1 = new THREE.ConeGeometry(0.44, 0.38, 8);
    var c2 = new THREE.ConeGeometry(0.36, 0.36, 8);
    var c3 = new THREE.ConeGeometry(0.27, 0.32, 8);
    var c4 = new THREE.ConeGeometry(0.17, 0.26, 7);
    var merged = mergePlainGeometries([
      { geo: c1, matrix: makeMatrix(0, 0.20, 0) },
      { geo: c2, matrix: makeMatrix(0, 0.39, 0, 0, 0.38, 0) },
      { geo: c3, matrix: makeMatrix(0, 0.56, 0, 0, 0.76, 0) },
      { geo: c4, matrix: makeMatrix(0, 0.72, 0, 0, 1.14, 0) }
    ]);
    c1.dispose();
    c2.dispose();
    c3.dispose();
    c4.dispose();
    return merged;
  }

  function createBroadleafCrownGeometry() {
    var THREE = global.THREE;
    var main = new THREE.IcosahedronGeometry(0.34, 1);
    var lobe = new THREE.IcosahedronGeometry(0.23, 1);
    var top = new THREE.IcosahedronGeometry(0.20, 1);
    var merged = mergePlainGeometries([
      { geo: main, matrix: makeMatrix(0, 0.04, 0, 0, 0, 0, 1.04, 0.92, 1.04) },
      { geo: lobe, matrix: makeMatrix(-0.20, -0.05, 0.13) },
      { geo: lobe, matrix: makeMatrix(0.20, -0.05, -0.10) },
      { geo: lobe, matrix: makeMatrix(0.05, -0.06, 0.20) },
      { geo: top, matrix: makeMatrix(-0.04, 0.22, -0.04, 0, 0, 0, 1.1, 0.85, 1.1) }
    ]);
    main.dispose();
    lobe.dispose();
    top.dispose();
    return merged;
  }

  // ---------------------------------------------------------------------------
  // Procedural Diorama CanvasTextures (Grass, Snow, Ocean, Pavement, Buildings, Tiles)
  // ---------------------------------------------------------------------------
  function createMeadowTexture(cfg) {
    var THREE = global.THREE;
    var c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    var ctx = c.getContext('2d');
    var rng = createRng(cfg.seed);

    ctx.fillStyle = cfg.base;
    ctx.fillRect(0, 0, 512, 512);

    for (var i = 0; i < (cfg.patches || 140); i++) {
      ctx.fillStyle = cfg.tones[i % cfg.tones.length];
      var x = rng() * 512;
      var y = rng() * 512;
      var rx = 22 + rng() * 48;
      var ry = 16 + rng() * 36;
      var rot = rng() * Math.PI;
      // Stepped Switch-style contour plateaus + soft edge shadow
      for (var ox = -512; ox <= 512; ox += 512) {
        for (var oy = -512; oy <= 512; oy += 512) {
          if (x + ox < -70 || x + ox > 582 || y + oy < -70 || y + oy > 582) continue;
          ctx.beginPath();
          ctx.ellipse(x + ox, y + oy, rx, ry, rot, 0, Math.PI * 2);
          ctx.fill();
          if (i % 3 === 0) {
            ctx.strokeStyle = 'rgba(30, 80, 12, 0.14)';
            ctx.lineWidth = 2.0;
            ctx.stroke();
          }
        }
      }
    }

    if (cfg.tuftColor) {
      ctx.strokeStyle = cfg.tuftColor;
      ctx.lineWidth = 2;
      for (var t = 0; t < 180; t++) {
        var tx = rng() * 512;
        var ty = rng() * 512;
        ctx.beginPath();
        ctx.moveTo(tx - 4, ty + 3);
        ctx.lineTo(tx, ty - 4);
        ctx.lineTo(tx + 4, ty + 3);
        ctx.stroke();
      }
    }
    if (cfg.speckA && cfg.speckB) {
      for (var f = 0; f < 90; f++) {
        ctx.fillStyle = f % 3 === 0 ? cfg.speckA : cfg.speckB;
        ctx.beginPath();
        ctx.arc(rng() * 512, rng() * 512, 2.2 + rng() * 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function createGrassTexture() {
    return createMeadowTexture({
      seed: 1001,
      base: '#84d828',
      tones: ['#9ce334', '#b7ee42', '#70c422', '#58aa1e'],
      tuftColor: '#489618',
      speckA: '#fef08a',
      speckB: '#d9f99d'
    });
  }

  function createAutumnTexture() {
    return createMeadowTexture({
      seed: 1003,
      base: '#e3be3a',
      tones: ['#d4ab2b', '#eccf52', '#f4dc6b', '#c69d22'],
      tuftColor: '#b3891a',
      speckA: '#f97316',
      speckB: '#fef08a'
    });
  }

  function createSnowTexture() {
    return createMeadowTexture({
      seed: 1002,
      base: '#f5faff',
      tones: ['#e5f1fc', '#ffffff', '#d8e9f8', '#edf6ff'],
      patches: 120
    });
  }

  function createOceanTexture() {
    var THREE = global.THREE;
    var c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    var ctx = c.getContext('2d');
    var rng = createRng(2002);

    ctx.fillStyle = '#1b76d2';
    ctx.fillRect(0, 0, 512, 512);

    // Gentle ocean current ribbons
    for (var i = 0; i < 45; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(37, 136, 232, 0.45)' : 'rgba(20, 96, 184, 0.35)';
      ctx.beginPath();
      ctx.ellipse(rng() * 512, rng() * 512, 34 + rng() * 60, 12 + rng() * 20, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp Switch-style stylized white/aqua wave arcs
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.38)';
    ctx.lineWidth = 2.0;
    ctx.lineCap = 'round';
    for (var w = 0; w < 58; w++) {
      var wx = rng() * 480 + 16;
      var wy = rng() * 480 + 16;
      ctx.beginPath();
      ctx.arc(wx, wy, 7 + rng() * 6, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }

    // Subtle dark-blue fish silhouettes
    ctx.fillStyle = 'rgba(12, 68, 140, 0.42)';
    for (var fi = 0; fi < 14; fi++) {
      var fx = 30 + rng() * 452;
      var fy = 30 + rng() * 452;
      var dir = fi % 2 === 0 ? 1 : -1;
      ctx.save();
      ctx.translate(fx, fy);
      ctx.scale(dir, 1);
      ctx.beginPath();
      ctx.ellipse(0, 0, 9, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-8, 0);
      ctx.lineTo(-14, -4);
      ctx.lineTo(-14, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(32, 32);
    return tex;
  }

  function createPavementTexture() {
    var THREE = global.THREE;
    var c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    var ctx = c.getContext('2d');

    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(0, 0, 512, 512);

    // Dense Switch miniature urban diorama blocks w/ tree-lined green borders & bustling rooftops (Image 3 style!)
    var roofPalette = ['#f1f5f9', '#e2e8f0', '#dbeafe', '#fef3c7', '#e0e7ff', '#d1fae5', '#cbd5e1', '#f3e8ff', '#bae6fd'];
    var subRng = createRng(7331);
    for (var gx = 0; gx < 2; gx++) {
      for (var gy = 0; gy < 2; gy++) {
        var bx = gx * 256 + 20;
        var by = gy * 256 + 20;
        var bw = 216;
        var bh = 216;
        // Sidewalk base
        ctx.fillStyle = '#cfd8e3';
        ctx.fillRect(bx, by, bw, bh);
        // Green street-tree hedge ring lining each block
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 9;
        ctx.strokeRect(bx + 4.5, by + 4.5, bw - 9, bh - 9);
        for (var td = 0; td < 5; td++) {
          var off = 24 + td * 42;
          ctx.fillStyle = td % 2 === 0 ? '#15803d' : '#4ade80';
          ctx.beginPath(); ctx.arc(bx + off, by + 5, 5.2, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(bx + off, by + bh - 5, 5.2, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(bx + 5, by + off, 5.2, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(bx + bw - 5, by + off, 5.2, 0, Math.PI * 2); ctx.fill();
        }
        // Dense inner alley background & 3x3 miniature building parcels
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(bx + 15, by + 15, bw - 30, bh - 30);
        for (var sx = 0; sx < 3; sx++) {
          for (var sy = 0; sy < 3; sy++) {
            var px = bx + 20 + sx * 60;
            var py = by + 20 + sy * 60;
            var pw = 54;
            var ph = 54;
            // Subtle east/south cast shadow for crisp 3D depth
            ctx.fillStyle = '#64748b';
            ctx.fillRect(px + 3, py + 3, pw, ph);
            if ((gx + gy + sx + sy) % 8 === 0) {
              // Mini urban pocket park / courtyard
              ctx.fillStyle = '#86efac';
              ctx.fillRect(px, py, pw, ph);
              ctx.fillStyle = '#16a34a';
              ctx.beginPath(); ctx.arc(px + 18, py + 18, 8, 0, Math.PI * 2); ctx.fill();
              ctx.beginPath(); ctx.arc(px + 37, py + 34, 7, 0, Math.PI * 2); ctx.fill();
            } else {
              var colIdx = (Math.floor(subRng() * 100) + gx * 3 + gy * 5 + sx + sy) % roofPalette.length;
              ctx.fillStyle = roofPalette[colIdx];
              ctx.fillRect(px, py, pw, ph);
              ctx.strokeStyle = '#64748b';
              ctx.lineWidth = 1.6;
              ctx.strokeRect(px + 0.8, py + 0.8, pw - 1.6, ph - 1.6);
              // Parapet rim
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(px + 5, py + 5, pw - 10, ph - 10);
              ctx.fillStyle = roofPalette[(colIdx + 2) % roofPalette.length];
              ctx.fillRect(px + 8, py + 8, pw - 16, ph - 16);
              // Penthouse / HVAC / skylight detail
              if (subRng() > 0.42) {
                ctx.fillStyle = '#94a3b8';
                ctx.fillRect(px + 13, py + 13, 14, 11);
                ctx.fillStyle = '#cbd5e1';
                ctx.fillRect(px + 15, py + 15, 10, 7);
              }
              if (subRng() > 0.55) {
                ctx.fillStyle = '#38bdf8';
                ctx.fillRect(px + 31, py + 29, 10, 12);
              }
            }
          }
        }
      }
    }

    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, 509, 509);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.setLineDash([12, 14]);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(256, 0); ctx.lineTo(256, 512);
    ctx.moveTo(0, 256); ctx.lineTo(512, 256);
    ctx.stroke();
    ctx.setLineDash([]);

    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function createBuildingFacadeTexture() {
    var THREE = global.THREE;
    var c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    var ctx = c.getContext('2d');

    ctx.fillStyle = '#eceef2';
    ctx.fillRect(0, 0, 256, 256);

    // Subtle floor bands and cornice trim
    var cols = 4;
    var rows = 8;
    var padX = 12;
    var padY = 10;
    var cellW = (256 - padX * 2) / cols;
    var cellH = (256 - padY * 2) / rows;
    for (var r = 0; r < rows; r++) {
      var fy = padY + r * cellH;
      ctx.fillStyle = 'rgba(100,116,139,0.16)';
      ctx.fillRect(0, fy, 256, 2);
      for (var col = 0; col < cols; col++) {
        var wx = padX + col * cellW + 5;
        var wy = fy + 4;
        var ww = cellW - 10;
        var wh = cellH - 8;
        // Dark crisp window frame
        ctx.fillStyle = '#475569';
        ctx.fillRect(wx - 1.5, wy - 1.5, ww + 3, wh + 3);
        // Varied sunlit sky-blue / warm-lit interior / deep glass panes
        var hash = (r * 7 + col * 3) % 11;
        ctx.fillStyle = hash === 0 ? '#fef08a' : (hash % 3 === 0 ? '#bae6fd' : '#5b7f9e');
        ctx.fillRect(wx, wy, ww, wh);
        // Crisp diagonal sky reflection highlight
        ctx.fillStyle = 'rgba(255,255,255,0.42)';
        ctx.fillRect(wx, wy, ww, 3.5);
        // Sill ledge
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(wx - 2, wy + wh + 1, ww + 4, 2);
      }
    }
    // Ground-floor striped storefront awning strip at bottom
    var awY = 236;
    for (var st = 0; st < 8; st++) {
      ctx.fillStyle = st % 2 === 0 ? '#dc2626' : '#ffffff';
      ctx.fillRect(st * 32, awY, 32, 12);
    }
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 248, 256, 8);

    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function createTileAtlasTexture() {
    var THREE = global.THREE;
    var size = 256;
    var slots = 16;
    var c = document.createElement('canvas');
    c.width = size * slots;
    c.height = size;
    var ctx = c.getContext('2d');

    function roundRectPath(x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }

    function drawSwitchTileFrame(slotIdx, outerBg, innerRimHex) {
      var ox = slotIdx * size;
      ctx.fillStyle = outerBg || '#ffffff';
      ctx.fillRect(ox, 0, size, size);
      // Outer subtle bevel border
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 4;
      ctx.strokeRect(ox + 2, 2, size - 4, size - 4);
      // Inner raised pedestal rim
      roundRectPath(ox + 12, 12, size - 24, size - 24, 24);
      ctx.fillStyle = innerRimHex || '#e2e8f0';
      ctx.fill();
      return ox;
    }

    function drawColoredTile(slotIdx, topHex, botHex, outerHex, labelText, textHex, outlineHex) {
      var ox = drawSwitchTileFrame(slotIdx, outerHex || '#ffffff', '#cbd5e1');

      var grad = ctx.createLinearGradient(0, 18, 0, size - 18);
      grad.addColorStop(0, topHex);
      grad.addColorStop(0.55, topHex);
      grad.addColorStop(1, botHex);
      roundRectPath(ox + 18, 18, size - 36, size - 36, 20);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.28)';
      ctx.lineWidth = 5;
      ctx.stroke();

      // Switch-style crisp top glass specular highlight
      ctx.save();
      roundRectPath(ox + 24, 24, size - 48, 56, 14);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
      ctx.fill();
      ctx.restore();

      if (labelText) {
        ctx.save();
        ctx.font = '900 ' + (labelText.length > 1 ? 104 : 156) + 'px "Arial Black", "Hiragino Maru Gothic ProN", "Yu Gothic UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 14;
        ctx.strokeStyle = outlineHex || 'rgba(15, 23, 42, 0.35)';
        ctx.strokeText(labelText, ox + size * 0.5, size * 0.53);
        ctx.fillStyle = textHex || '#ffffff';
        ctx.fillText(labelText, ox + size * 0.5, size * 0.53);
        ctx.restore();
      }
    }

    // Slot 0: Switch 1 Property Station Tile (crisp white tile + cream station w/ cyan bays + iconic magenta-purple gable roof!)
    drawSwitchTileFrame(0, '#ffffff', '#e2e8f0');
    roundRectPath(18, 18, size - 36, size - 36, 20);
    ctx.fillStyle = '#f8fafc';
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 4;
    ctx.stroke();
    // Cream lower facade
    roundRectPath(40, 114, size - 80, 108, 10);
    ctx.fillStyle = '#fef3c7';
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 6;
    ctx.stroke();
    // Cyan station windows
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(54, 136, 36, 42);
    ctx.fillRect(size - 90, 136, 36, 42);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 4;
    ctx.strokeRect(54, 136, 36, 42);
    ctx.strokeRect(size - 90, 136, 36, 42);
    // Window mullion lines
    ctx.beginPath();
    ctx.moveTo(72, 136); ctx.lineTo(72, 178);
    ctx.moveTo(size - 72, 136); ctx.lineTo(size - 72, 178);
    ctx.stroke();
    // Arched station wooden gate
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.arc(size * 0.5, 174, 24, Math.PI, 0);
    ctx.lineTo(size * 0.5 + 24, 222);
    ctx.lineTo(size * 0.5 - 24, 222);
    ctx.closePath();
    ctx.fill();
    // Iconic vivid Switch magenta-purple pitched gable roof
    ctx.beginPath();
    ctx.moveTo(22, 122);
    ctx.lineTo(size * 0.5, 34);
    ctx.lineTo(size - 22, 122);
    ctx.closePath();
    var roofGrad = ctx.createLinearGradient(0, 34, 0, 122);
    roofGrad.addColorStop(0, '#e879f9');
    roofGrad.addColorStop(1, '#c026d3');
    ctx.fillStyle = roofGrad;
    ctx.fill();
    ctx.strokeStyle = '#701a75';
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.fillStyle = '#9333ea';
    ctx.fillRect(28, 108, size - 56, 16);
    // Gold station clock crest
    ctx.fillStyle = '#fef08a';
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(size * 0.5, 76, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Slot 1: blue (+), Slot 2: red (-), Slot 3: card (vivid gold yellow w/ 2 fanned cards)
    drawColoredTile(1, '#3898ff', '#0050db', '#ffffff', '＋', '#ffffff', '#003594');
    drawColoredTile(2, '#ff4d55', '#cc101a', '#ffffff', '－', '#ffffff', '#7f0912');
    drawColoredTile(3, '#fff14d', '#e5a400', '#ffffff');
    var ox3 = 3 * size;
    ctx.save();
    ctx.translate(ox3 + size * 0.5, size * 0.53);
    // Back card
    ctx.save();
    ctx.rotate(-0.22);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 7;
    roundRectPath(-50, -56, 76, 102, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    roundRectPath(-40, -45, 56, 46, 6);
    ctx.fill();
    ctx.restore();
    // Front card
    ctx.save();
    ctx.translate(16, 6);
    ctx.rotate(0.16);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 7;
    roundRectPath(-38, -50, 76, 102, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f97316';
    roundRectPath(-28, -40, 56, 46, 6);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.arc(0, 25, 11, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.restore();

    // Slot 4: card_shop (white pedestal + green frame + sharp ★)
    var ox4 = drawSwitchTileFrame(4, '#ffffff', '#dcfce7');
    roundRectPath(ox4 + 18, 18, size - 36, size - 36, 20);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#00a838';
    ctx.lineWidth = 12;
    ctx.stroke();
    ctx.fillStyle = '#00b140';
    ctx.strokeStyle = '#047857';
    ctx.lineWidth = 5;
    ctx.beginPath();
    for (var si = 0; si < 10; si++) {
      var rad = si % 2 === 0 ? 80 : 35;
      var ang = (si * Math.PI) / 5 - Math.PI / 2;
      var sx = ox4 + size * 0.5 + Math.cos(ang) * rad;
      var sy = size * 0.53 + Math.sin(ang) * rad;
      if (si === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Slot 5: nice_card (vivid yellow outer frame + crisp white plate + green 'N')
    var ox5 = drawSwitchTileFrame(5, '#ffe100', '#fef08a');
    roundRectPath(ox5 + 22, 22, size - 44, size - 44, 18);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#ca8a04';
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.fillStyle = '#00a838';
    ctx.strokeStyle = '#065f46';
    ctx.lineWidth = 6;
    ctx.font = '900 162px "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeText('N', ox5 + size * 0.5, size * 0.54);
    ctx.fillText('N', ox5 + size * 0.5, size * 0.54);

    // Slot 6: airport (white frame + vivid blue rim + jet silhouette)
    var ox6 = drawSwitchTileFrame(6, '#ffffff', '#bae6fd');
    roundRectPath(ox6 + 18, 18, size - 36, size - 36, 20);
    ctx.fillStyle = '#f8fafc';
    ctx.fill();
    ctx.strokeStyle = '#0066ff';
    ctx.lineWidth = 12;
    ctx.stroke();
    ctx.fillStyle = '#0066ff';
    ctx.save();
    ctx.translate(ox6 + size * 0.5, size * 0.5);
    ctx.scale(2.0, 2.0);
    ctx.beginPath();
    ctx.moveTo(0, -39); ctx.lineTo(7, -18); ctx.lineTo(38, 5); ctx.lineTo(38, 14);
    ctx.lineTo(7, 4); ctx.lineTo(6, 24); ctx.lineTo(18, 34); ctx.lineTo(18, 40);
    ctx.lineTo(0, 34); ctx.lineTo(-18, 40); ctx.lineTo(-18, 34); ctx.lineTo(-6, 24);
    ctx.lineTo(-7, 4); ctx.lineTo(-38, 14); ctx.lineTo(-38, 5); ctx.lineTo(-7, -18);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Slot 7: takara (crimson & white celebration frame + bold 宝)
    var ox7 = drawSwitchTileFrame(7, '#ffffff', '#fee2e2');
    roundRectPath(ox7 + 18, 18, size - 36, size - 36, 20);
    ctx.fillStyle = '#fffdf7';
    ctx.fill();
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 12;
    ctx.stroke();
    ctx.fillStyle = '#111827';
    ctx.font = '900 144px "Hiragino Mincho ProN", "Yu Gothic UI", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('宝', ox7 + size * 0.5, size * 0.54);

    // Slots 8..15: Switch Special Stations & Galaxy/Bombiras Tiles
    drawColoredTile(8, '#fef08a', '#f59e0b', '#ffffff', 'S', '#b91c1c', '#ffffff');     // super_card
    drawColoredTile(9, '#2563eb', '#1e3a8a', '#ffffff', 'B', '#fde047', '#0f172a');     // card_bank_station
    drawColoredTile(10, '#22c55e', '#15803d', '#ffffff', 'x2', '#ffffff', '#14532d');   // dubbing_station
    drawColoredTile(11, '#fb923c', '#c2410c', '#ffffff', '周', '#fef08a', '#7c2d12');   // shuyu_station
    drawColoredTile(12, '#0ea5e9', '#0369a1', '#ffffff', 'H', '#fde047', '#0c4a6e');    // heliport
    drawColoredTile(13, '#7c3aed', '#4c1d95', '#ffffff', '鉄', '#fef08a', '#2e1065');   // railway_ministry
    drawColoredTile(14, '#312e81', '#0f172a', '#ffffff', '★', '#fde047', '#1e1b4b');   // galaxy
    drawColoredTile(15, '#991b1b', '#27070a', '#ffffff', '－', '#fca5a5', '#000000');   // bombiras

    var tex = new THREE.CanvasTexture(c);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    return tex;
  }

  function createKarakusaTexture() {
    var THREE = global.THREE;
    var c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#dcfce7';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    var swirls = [
      [26, 28], [88, 32], [56, 74], [24, 102], [98, 98]
    ];
    for (var i = 0; i < swirls.length; i++) {
      var sx = swirls[i][0];
      var sy = swirls[i][1];
      ctx.beginPath();
      ctx.arc(sx, sy, 14, 0, Math.PI * 1.65);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(sx + 10, sy - 6, 7, Math.PI * 0.4, Math.PI * 1.9);
      ctx.stroke();
    }
    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function createBiHeadbandTexture() {
    var THREE = global.THREE;
    var c = document.createElement('canvas');
    c.width = 256;
    c.height = 64;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 256, 64);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 252, 60);
    ctx.fillStyle = '#111827';
    ctx.font = '900 42px "Hiragino Maru Gothic ProN", "Yu Gothic UI", "Meiryo", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('び', 128, 34);
    return new THREE.CanvasTexture(c);
  }

  function pointSegmentDistSq(px, pz, ax, az, bx, bz) {
    var vx = bx - ax;
    var vz = bz - az;
    var wx = px - ax;
    var wz = pz - az;
    var c1 = vx * wx + vz * wz;
    if (c1 <= 0) return wx * wx + wz * wz;
    var c2 = vx * vx + vz * vz;
    if (c2 <= c1) {
      var dx = px - bx;
      var dz = pz - bz;
      return dx * dx + dz * dz;
    }
    var b = c1 / c2;
    var projX = ax + b * vx;
    var projZ = az + b * vz;
    var ex = px - projX;
    var ez = pz - projZ;
    return ex * ex + ez * ez;
  }

  function pointInPolygon(px, pz, pts) {
    var inside = false;
    for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      var xi = pts[i][0], zi = pts[i][1];
      var xj = pts[j][0], zj = pts[j][1];
      var intersect = ((zi > pz) !== (zj > pz)) &&
        (px < ((xj - xi) * (pz - zi)) / ((zj - zi) || 1e-7) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function getSeasonForMonth(month) {
    if (month === 4 || month === 5 || month === 6) return 'spring';
    if (month === 7 || month === 8 || month === 9) return 'summer';
    if (month === 10 || month === 11) return 'autumn';
    return 'winter';
  }

  var WORLD_COORD_COMPACT = 0.58;

  function getNodeBaseY(node) {
    if (!node || !node.isAirRoute) return 0.23;
    var step = typeof node.airStep === 'number' ? node.airStep : 3;
    if (step <= 1) return 1.35;
    if (step === 2) return 2.45;
    return 3.50;
  }

  function getNodeSurfaceY(node) {
    if (!node || !node.isAirRoute) return 0.36;
    return getNodeBaseY(node) + 0.13;
  }

  function getTrainBaseY(node) {
    if (!node || !node.isAirRoute) return 0.36;
    return getNodeSurfaceY(node) + 0.22;
  }

  /**
   * Compact world XY coordinates inside Renderer3D without mutating Momo.MapData.
   */
  function cloneScaledMapEntities(mapData, cs) {
    var srcNodes = Array.isArray(mapData.nodes) ? mapData.nodes : [];
    var scaledNodes = new Array(srcNodes.length);
    for (var i = 0; i < srcNodes.length; i++) {
      var sn = srcNodes[i];
      var cn = {};
      for (var k in sn) {
        if (Object.prototype.hasOwnProperty.call(sn, k)) cn[k] = sn[k];
      }
      cn.x = (sn.x || 0) * cs;
      cn.z = (sn.z || 0) * cs;
      scaledNodes[i] = cn;
    }

    var srcLands = Array.isArray(mapData.landmasses) ? mapData.landmasses : [];
    var scaledLands = new Array(srcLands.length);
    for (var l = 0; l < srcLands.length; l++) {
      var sl = srcLands[l];
      var cl = {};
      for (var lk in sl) {
        if (Object.prototype.hasOwnProperty.call(sl, lk)) cl[lk] = sl[lk];
      }
      if (Array.isArray(sl.points)) {
        cl.points = sl.points.map(function (pt) { return [pt[0] * cs, pt[1] * cs]; });
      }
      if (typeof sl.x === 'number') cl.x = sl.x * cs;
      if (typeof sl.z === 'number') cl.z = sl.z * cs;
      if (typeof sl.w === 'number') cl.w = sl.w * cs;
      if (typeof sl.d === 'number') cl.d = sl.d * cs;
      scaledLands[l] = cl;
    }

    var srcUrban = Array.isArray(mapData.urbanZones) ? mapData.urbanZones : [];
    var scaledUrban = new Array(srcUrban.length);
    for (var u = 0; u < srcUrban.length; u++) {
      var su = srcUrban[u];
      scaledUrban[u] = {
        x: (su.x || 0) * cs,
        z: (su.z || 0) * cs,
        w: (su.w || 6) * cs,
        d: (su.d || 6) * cs
      };
    }

    var srcLmk = Array.isArray(mapData.landmarks) ? mapData.landmarks : [];
    var scaledLmk = new Array(srcLmk.length);
    for (var m = 0; m < srcLmk.length; m++) {
      var sm = srcLmk[m];
      var cm = {};
      for (var mk in sm) {
        if (Object.prototype.hasOwnProperty.call(sm, mk)) cm[mk] = sm[mk];
      }
      cm.x = (sm.x || 0) * cs;
      cm.z = (sm.z || 0) * cs;
      scaledLmk[m] = cm;
    }

    var srcWater = Array.isArray(mapData.waterways) ? mapData.waterways : [];
    var scaledWater = new Array(srcWater.length);
    for (var w = 0; w < srcWater.length; w++) {
      var sw = srcWater[w];
      var cw = {};
      for (var wk in sw) {
        if (Object.prototype.hasOwnProperty.call(sw, wk)) cw[wk] = sw[wk];
      }
      if (Array.isArray(sw.points)) {
        cw.points = sw.points.map(function (pt) { return [pt[0] * cs, pt[1] * cs]; });
      }
      if (typeof sw.width === 'number') {
        cw.width = sw.width * cs;
      }
      scaledWater[w] = cw;
    }

    return {
      nodes: scaledNodes,
      landmasses: scaledLands,
      urbanZones: scaledUrban,
      landmarks: scaledLmk,
      waterways: scaledWater
    };
  }

  function createYenBadgeTexture() {
    var THREE = global.THREE;
    var c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    var ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 128, 128);

    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.arc(64, 66, 56, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(64, 62, 54, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(64, 62, 46, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.font = '900 72px "Hiragino Maru Gothic ProN", "Yu Gothic UI", "Meiryo", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#ffffff';
    ctx.strokeText('¥', 64, 65);
    ctx.fillStyle = '#dc2626';
    ctx.fillText('¥', 64, 65);

    var tex = new THREE.CanvasTexture(c);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    return tex;
  }

  // ---------------------------------------------------------------------------
  // Embedded GLB Utilities (HSL Texture Shifting, Grounding & Bright Lambert)
  // ---------------------------------------------------------------------------
  var PLAYER_TRAIN_HUES = [212, 0, 46, 138, 272, 24, 188, 330];

  function decodeBase64ToArrayBuffer(b64) {
    var bin = global.atob(b64);
    var len = bin.length;
    var u8 = new Uint8Array(len);
    for (var i = 0; i < len; i++) {
      u8[i] = bin.charCodeAt(i);
    }
    return u8.buffer;
  }

  function rgb01ToHsl(r, g, b) {
    var max = Math.max(r, g, b);
    var min = Math.min(r, g, b);
    var delta = max - min;
    var l = (max + min) * 0.5;
    if (delta < 1e-4) return [0, 0, l];
    var s = l > 0.5 ? delta / (2 - max - min) : delta / (max + min);
    var hue;
    if (max === r) hue = ((g - b) / delta + (g < b ? 6 : 0)) * 60;
    else if (max === g) hue = ((b - r) / delta + 2) * 60;
    else hue = ((r - g) / delta + 4) * 60;
    return [hue, s, l];
  }

  function hslToRgb01(hDeg, s, l) {
    var h = (((hDeg % 360) + 360) % 360) / 360;
    if (s <= 0) return [l, l, l];
    var q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    var p = 2 * l - q;
    function hue2rgb(t) {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 0.5) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    }
    return [hue2rgb(h + 1 / 3), hue2rgb(h), hue2rgb(h - 1 / 3)];
  }

  /**
   * Brighten & saturate baked GLB textures (removing dark muddy AO while keeping crisp black/white).
   */
  function createEnhancedGlbTexture(srcTex, maxDim, satBoost) {
    var THREE = global.THREE;
    var img = srcTex && srcTex.image;
    if (!img) return null;
    var w = Math.min(maxDim || 1024, img.width || 1024);
    var h = Math.min(maxDim || 1024, img.height || 1024);
    if (w <= 0 || h <= 0) return null;

    var canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    var ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, w, h);

    var imgData = ctx.getImageData(0, 0, w, h);
    var d = imgData.data;
    var boost = satBoost || 1.18;
    for (var i = 0; i < d.length; i += 4) {
      var hsl = rgb01ToHsl(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255);
      var l = hsl[2];
      if (l <= 0.06 || l >= 0.94) continue;
      // Gently lift deep muddy baked shadows while preserving midtone/highlight contrast
      var newL = l < 0.42 ? l + (0.42 - l) * 0.24 : l;
      var newS = hsl[1] > 0.08 ? Math.min(0.96, hsl[1] * boost + 0.02) : hsl[1];
      var rgb = hslToRgb01(hsl[0], newS, newL);
      d[i] = Math.round(rgb[0] * 255);
      d[i + 1] = Math.round(rgb[1] * 255);
      d[i + 2] = Math.round(rgb[2] * 255);
    }
    ctx.putImageData(imgData, 0, 0);

    var cTex = new THREE.CanvasTexture(canvas);
    cTex.flipY = srcTex.flipY !== undefined ? srcTex.flipY : false;
    cTex.needsUpdate = true;
    return cTex;
  }

  /**
   * Shift saturated paint hues of a baked locomotive texture into bright vivid player colors
   * while lifting dull baked shadows and preserving black iron, wheels, white trim, and accents.
   */
  function createPlayerTrainTextures(srcTex, targetHues, maxDim) {
    var THREE = global.THREE;
    var img = srcTex && srcTex.image;
    if (!img) return null;
    var w = Math.min(maxDim || 512, img.width || 512);
    var h = Math.min(maxDim || 512, img.height || 512);
    if (w <= 0 || h <= 0) return null;

    var baseCanvas = document.createElement('canvas');
    baseCanvas.width = w;
    baseCanvas.height = h;
    var baseCtx = baseCanvas.getContext('2d');
    if (!baseCtx) return null;
    baseCtx.drawImage(img, 0, 0, w, h);

    var srcData = baseCtx.getImageData(0, 0, w, h).data;
    var totalPixels = w * h;
    var hueArr = new Float32Array(totalPixels);
    var satArr = new Float32Array(totalPixels);
    var lightArr = new Float32Array(totalPixels);
    var maskArr = new Uint8Array(totalPixels);
    var satCount = 0;
    var blueCount = 0;

    for (var i = 0, p = 0; i < srcData.length; i += 4, p++) {
      var hsl = rgb01ToHsl(srcData[i] / 255, srcData[i + 1] / 255, srcData[i + 2] / 255);
      var hue = hsl[0];
      var s = hsl[1];
      var l = hsl[2];
      hueArr[p] = hue;
      satArr[p] = s;
      lightArr[p] = l;
      if (s <= 0.20 || l <= 0.06 || l >= 0.93) continue;

      maskArr[p] = (hue >= 170 && hue <= 290) ? 2 : 1;
      satCount++;
      if (maskArr[p] === 2) blueCount++;
    }

    // Target dominant blue paint when present; otherwise shift all saturated paint pixels.
    var minMask = blueCount >= satCount * 0.25 ? 2 : 1;
    var baseHueCenter = minMask === 2 ? 228 : 0;
    var flipY = srcTex.flipY !== undefined ? srcTex.flipY : false;
    var outTextures = [];

    for (var ti = 0; ti < targetHues.length; ti++) {
      var targetHue = targetHues[ti];
      var outCanvas = document.createElement('canvas');
      outCanvas.width = w;
      outCanvas.height = h;
      var outCtx = outCanvas.getContext('2d');
      var imgData = outCtx.createImageData(w, h);
      var out = imgData.data;
      out.set(srcData);

      for (var k = 0, o = 0; k < totalPixels; k++, o += 4) {
        var l0 = lightArr[k];
        if (maskArr[k] >= minMask) {
          var newH = minMask === 2
            ? targetHue + (hueArr[k] - baseHueCenter) * 0.30
            : targetHue;
          var newS = Math.min(0.98, satArr[k] * 1.15 + 0.06);
          var newL = targetHue === 46
            ? Math.max(0.42, Math.min(0.68, l0 * 1.12 + 0.03))
            : Math.max(0.35, Math.min(0.66, l0 * 1.06 + 0.02));
          var rgb = hslToRgb01(newH, newS, newL);
          out[o] = Math.round(rgb[0] * 255);
          out[o + 1] = Math.round(rgb[1] * 255);
          out[o + 2] = Math.round(rgb[2] * 255);
        } else if (l0 > 0.09 && l0 < 0.90) {
          // Subtle shadow lift on non-painted details while keeping dark wheels & white trim crisp
          var liftL = l0 < 0.48 ? l0 + (0.48 - l0) * 0.20 : l0;
          var liftS = satArr[k] > 0.10 ? Math.min(0.96, satArr[k] * 1.12) : satArr[k];
          var rgb2 = hslToRgb01(hueArr[k], liftS, liftL);
          out[o] = Math.round(rgb2[0] * 255);
          out[o + 1] = Math.round(rgb2[1] * 255);
          out[o + 2] = Math.round(rgb2[2] * 255);
        }
      }

      outCtx.putImageData(imgData, 0, 0);
      var cTex = new THREE.CanvasTexture(outCanvas);
      cTex.flipY = flipY;
      cTex.needsUpdate = true;
      outTextures.push(cTex);
    }

    return outTextures;
  }

  /**
   * Center XZ, ground min.y at Y=0, rotate around Y so model faces +Z, and normalize scale.
   */
  function normalizeGlbScene(sceneRoot, opts) {
    var THREE = global.THREE;
    opts = opts || {};
    sceneRoot.updateMatrixWorld(true);
    var box = new THREE.Box3().setFromObject(sceneRoot);
    var size = new THREE.Vector3();
    var center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    sceneRoot.position.set(-center.x, -box.min.y, -center.z);

    var wrapper = new THREE.Group();
    wrapper.add(sceneRoot);
    if (opts.rotY) {
      wrapper.rotation.y = opts.rotY;
    }

    var scale = 1;
    if (opts.targetLength && Math.max(size.x, size.z) > 1e-4) {
      scale = opts.targetLength / Math.max(size.x, size.z);
    } else if (opts.targetHeight && size.y > 1e-4) {
      scale = opts.targetHeight / size.y;
    } else if (opts.targetMaxDim && Math.max(size.x, size.y, size.z) > 1e-4) {
      scale = opts.targetMaxDim / Math.max(size.x, size.y, size.z);
    }
    wrapper.scale.set(scale, scale, scale);
    return wrapper;
  }

  /**
   * Replace dark metallic PBR materials with bright MeshLambertMaterial for Chromebook speed & Switch clarity.
   */
  function applyBrightLambertToGlb(root, trackFn, texOverride, extraOpts) {
    var THREE = global.THREE;
    extraOpts = extraOpts || {};
    var createdMats = [];
    root.traverse(function (obj) {
      if (!obj.isMesh) return;
      if (extraOpts.trackGeo !== false && obj.geometry) {
        trackFn(obj.geometry);
      }
      var oldMat = obj.material;
      var oldTex = oldMat && oldMat.map ? oldMat.map : null;
      var useTex = texOverride || oldTex || null;
      if (useTex && !texOverride) {
        trackFn(useTex);
      }
      var hasVCol = !!(obj.geometry && obj.geometry.attributes && obj.geometry.attributes.color);
      var mat = trackFn(new THREE.MeshLambertMaterial({
        map: useTex,
        emissiveMap: useTex,
        emissive: new THREE.Color(extraOpts.emissive !== undefined ? extraOpts.emissive : 0xffffff),
        emissiveIntensity: extraOpts.emissiveIntensity !== undefined ? extraOpts.emissiveIntensity : 0.25,
        color: extraOpts.color !== undefined ? extraOpts.color : 0xffffff,
        side: oldMat && oldMat.side !== undefined ? oldMat.side : THREE.FrontSide,
        vertexColors: hasVCol
      }));
      obj.material = mat;
      createdMats.push(mat);
    });
    return createdMats;
  }

  // ---------------------------------------------------------------------------
  // Renderer3D Class
  // ---------------------------------------------------------------------------
  function Renderer3D(containerEl, qualityKey) {
    this.container = null;
    this.qualityKey = qualityKey || 'low';
    this.webglAvailable = false;

    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.worldGroup = null;

    this.mapData = null;
    this.nodeList = [];
    this.byId = {};
    this.nodeIndexById = {};
    this.landmasses = [];
    this.urbanZones = [];
    this._gridStep = 3.6;
    this._worldScale = 1.0;
    this._tileSize = 1.62;

    this._disposables = [];
    this._worldDisposables = [];
    this._activeTrackList = null;
    this._rafId = 0;
    this._clockStart = performance.now();
    this._lastTime = performance.now();

    // Camera state (Switch Momotetsu fov=34, ~52 deg downward diorama tilt)
    this._camPitchRad = (52 * Math.PI) / 180;
    this._baseCamDist = 34.0;
    this._camTarget = { x: 0, y: 0.36, z: 0 };
    this._camDesiredTarget = { x: 0, y: 0.36, z: 0 };
    this._camDist = 34.0;
    this._camDesiredDist = 34.0;
    this._mapBounds = { minX: -120, maxX: 120, minZ: -120, maxZ: 120, cx: 0, cz: 0, spanX: 120, spanZ: 120 };
    this._sceneLights = [];
    this._oceanMat = null;
    this._reachDimActive = false;
    this._tileTopMat = null;
    this._tileBrightAttr = null;
    this._tileBrightArray = null;
    this._tileCount = 0;
    this._airDiscMat = null;

    this._overviewMode = false;
    this._savedCamBeforeOverview = null;
    this._titleShowcaseMode = false;
    this._titleShowcaseAnchors = null;

    // Magnifier state
    this._magnifier = {
      enabled: false,
      onHoverNode: null,
      onConfirmNode: null,
      hoveredNode: null,
      cursorGroup: null
    };

    // Interactive direction arrows & reachable tile highlights
    this._arrowsMesh = null;
    this._arrowOutlinesMesh = null;
    this._arrowItems = [];
    this._arrowNeighborMap = {};
    this._adjById = {};
    this._onPickArrow = null;
    this._arrowOrigin = null;
    this._arrowViewport = null;
    this._arrowHudRefreshAt = 0;
    this._airDiscMesh = null;
    this._airDiscNodes = [];
    this._lastGoalNodeId = null;

    this._reachableMesh = null;
    this._reachablePillarMesh = null;
    this._reachableSelfRing = null;
    this._reachableSelfNodeId = null;
    this._yenPoolMesh = null;
    this._reachableNodeIds = [];
    this._yenItems = [];
    this._reachableNodeSet = {};
    this._onPickReachable = null;
    this._savedCamBeforeReachable = null;

    this._shortestPathMesh = null;
    this._shortestPathCount = 0;

    this._edgeKindMap = {};
    this._lastPropertyOwners = {};

    // Terrain & scenery state
    this._terrainMaterial = null;
    this._grassTex = null;
    this._autumnTex = null;
    this._snowTex = null;
    this._foliageMesh = null;
    this._pineMesh = null;
    this._sakuraMesh = null;
    this._treeTrunkMesh = null;
    this._pineTrunkMesh = null;
    this._sakuraTrunkMesh = null;
    this._buildingBodyMesh = null;
    this._buildingTopMesh = null;
    this._buildingRoofDetailMesh = null;
    this._officeBuildingIndices = [];
    this._mountainBodyMesh = null;
    this._static3DPropMeshes = [];
    this._sprite2DMeshes = [];
    this._sprite2DShadowMesh = null;
    this._animated2DSprites = [];
    this._sceneryDebug = null;
    this._sceneryCounts = {
      trees: 0,
      pines: 0,
      sakura: 0,
      buildings: 0,
      staticProps: 0,
      sprites: 0
    };
    this._treeSeeds = [];
    this._pineSeeds = [];
    this._lastSeason = null;
    this._lastMonth = 4;
    this._skyMood = 'normal';
    this._inGalaxyState = false;
    this._focusRegion = null;
    this._galaxyDecorGroup = null;
    this._galaxyGoalBadge = null;
    this._galaxyRocketGroup = null;

    this._tileBaseMesh = null;
    this._signMesh = null;
    this._signMonopolyAttr = null;
    this._signPositions = [];
    this._signSlotByNodeId = {};

    this._trains = [];
    this._trainGroup = null;
    this._animatingPlayerIdx = -1;
    this._currentPlayerIdx = 0;

    this._bombyGroup = null;
    this._bombyParts = null;
    this._bombyProcGroup = null;
    this._miniProcGroup = null;
    this._pokonProcGroup = null;
    this._pokonWindRings = null;
    this._bigProcGroup = null;
    this._bigDiceOrbit = null;
    this._kingProcGroup = null;
    this._destroyProcGroup = null;
    this._bombyGlbNode = null;
    this._kingBombyGlbNode = null;
    this._kingBombyMats = [];
    this._bombyHolderIdx = -1;
    this._bombyForm = 'normal';
    this._bombyVortexScale = 0.95;
    this._bombyTargetPos = new global.THREE.Vector3();
    this._bombyHasPos = false;
    this._bombyPrevHolderIdx = -1;
    this._isOnlineMode = false;
    this._tileUvAttr = null;
    this._tileUvArray = null;
    this._superCardTileInfos = null;
    this._tileSlotMap = null;

    this._helicopterGroup = null;
    this._heliMainRotor = null;
    this._heliTailRotor = null;
    this._heliShadowMesh = null;

    this._oidonGroup = null;
    this._oidonAuraMesh = null;
    this._oidonHolderIdx = -1;
    this._oidonBaseY = 0.36;

    this._goalGroup = null;
    this._goalHouseMesh = null;
    this._goalStationGlbNode = null;
    this._goalBeaconMesh = null;
    this._goalPinGroup = null;
    this._goalRingMesh = null;

    this._disposed = false;
    this._glbLoaded = { train: false, bomby: false, king_bomby: false, goal_station: false, plane: false };

    this._unchiMesh = null;
    this._unchiWarningMesh = null;
    this._trainShadowMesh = null;
    this._diceMesh = null;
    this._diceShadowMesh = null;
    this._activeDiceObjs = [];
    this._diceFadeOut = null;
    this._pendingPromises = [];
    this._stationApronById = {};
    this._houseMesh = null;
    this._houseSlotByNodeId = {};
    this._houseMatrixByNodeId = {};
    this._hiddenHouseNodeId = null;

    // Pointer / raycaster state
    this._raycaster = null;
    this._boardPlane = null;
    this._pointer = {
      down: false,
      pointerId: null,
      downX: 0,
      downY: 0,
      lastX: 0,
      lastY: 0,
      maxDelta: 0,
      pinchDist: 0,
      touches: {}
    };

    // Reusable scratch objects (zero per-frame GC)
    this._tmpVec3 = null;
    this._tmpVec3b = null;
    this._tmpMat4 = null;
    this._tmpQuat = null;
    this._tmpColor = null;
    this._yAxis = null;

    this._boundHandlers = null;

    if (containerEl) {
      this.init(containerEl, qualityKey);
    }
  }

  Renderer3D.prototype._track = function (res) {
    if (res) {
      var list = this._activeTrackList || this._disposables;
      list.push(res);
    }
    return res;
  };

  Renderer3D.prototype._getPreset = function (qualityKey) {
    var presets = (Momo.Config && Momo.Config.QUALITY_PRESETS) || {};
    return presets[qualityKey] || presets.low || {
      key: 'low',
      maxDpr: 1.0,
      antialias: false,
      treeDensity: 0.55,
      buildingDetail: 'low',
      animations: 'reduced'
    };
  };

  // ---------------------------------------------------------------------------
  // Init & WebGL Setup
  // ---------------------------------------------------------------------------
  Renderer3D.prototype.init = function (containerEl, qualityKey) {
    if (!containerEl) return false;
    if (this.renderer) {
      this.dispose();
    }

    this.container = containerEl;
    this.qualityKey = qualityKey || this.qualityKey || 'low';
    var preset = this._getPreset(this.qualityKey);
    var THREE = global.THREE;

    if (!THREE) {
      this._showWebGLFallback('3Dライブラリ (Three.js) の読み込みに失敗しました。');
      return false;
    }

    var width = Math.max(1, containerEl.clientWidth || global.innerWidth || 1280);
    var height = Math.max(1, containerEl.clientHeight || global.innerHeight || 720);

    var renderer = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !!preset.antialias,
        alpha: false,
        powerPreference: 'high-performance'
      });
    } catch (e) {
      renderer = null;
    }

    if (!renderer || !renderer.getContext()) {
      this._showWebGLFallback();
      return false;
    }

    this.webglAvailable = true;
    this.renderer = renderer;
    this.renderer.shadowMap.enabled = false;
    this.renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, preset.maxDpr || 1.0));
    this.renderer.setSize(width, height, false);
    this.renderer.setClearColor(0x52b6f0, 1);

    var existingFallback = containerEl.querySelector('#webgl-fallback');
    if (existingFallback) {
      existingFallback.classList.add('hidden');
    }

    var canvas = this.renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.touchAction = 'none';
    canvas.style.cursor = 'grab';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute(
      'aria-label',
      '桃太郎電鉄 3D日本全国ボードマップ。ドラッグで移動、スクロールで拡大縮小、矢印や駅をクリックして操作します。'
    );
    containerEl.appendChild(canvas);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x5ebdf2);
    this.scene.fog = new THREE.Fog(0x7ccdfa, 160, 560);

    // Switch Momotetsu fov=34 camera (far=2200 so full-Japan overview never clips)
    this.camera = new THREE.PerspectiveCamera(34, width / height, 1.0, 2200);

    // Scratch allocations
    this._raycaster = new THREE.Raycaster();
    this._boardPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.32);
    this._tmpVec3 = new THREE.Vector3();
    this._tmpVec3b = new THREE.Vector3();
    this._tmpMat4 = new THREE.Matrix4();
    this._tmpQuat = new THREE.Quaternion();
    this._tmpQuat2 = new THREE.Quaternion();
    this._tmpColor = new THREE.Color();
    this._yAxis = new THREE.Vector3(0, 1, 0);
    this._zAxis = new THREE.Vector3(0, 0, 1);

    // Balanced daylight Switch diorama lighting (front fill keeps GLBs bright without clipping asphalt)
    var hemi = new THREE.HemisphereLight(0xf8fbff, 0x56805a, 0.78);
    this.scene.add(hemi);

    var sun = new THREE.DirectionalLight(0xfff7e8, 0.70);
    sun.position.set(42, 68, 46);
    this.scene.add(sun);

    var fill = new THREE.DirectionalLight(0xdbeafe, 0.30);
    fill.position.set(-22, 34, 52);
    this.scene.add(fill);

    this._sceneLights = [
      { light: hemi, base: 0.78, sky: 0xf8fbff, ground: 0x56805a },
      { light: sun, base: 0.70, col: 0xfff7e8 },
      { light: fill, base: 0.30, col: 0xdbeafe }
    ];

    // Textured cobalt-blue ocean plane with stylized waves & fish
    var oceanTex = this._track(createOceanTexture());
    oceanTex.repeat.set(60, 60);
    var oceanGeo = this._track(new THREE.PlaneGeometry(1800, 1800));
    oceanGeo.rotateX(-Math.PI / 2);
    var oceanMat = this._track(new THREE.MeshLambertMaterial({
      map: oceanTex,
      color: 0xffffff
    }));
    this._oceanMat = oceanMat;
    var oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    oceanMesh.position.y = -0.52;
    this.scene.add(oceanMesh);

    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);

    this._trainGroup = new THREE.Group();
    this.scene.add(this._trainGroup);

    this._buildTrains();
    this._buildBomby();
    this._buildOidon();
    this._buildHelicopter();
    this._buildGoalBeacon();
    this._buildUnchiPool();
    this._buildDirectionArrowsPool();
    this._buildReachablePool();
    this._buildShortestPathPool();
    this._buildMagnifierCursor();
    this._initDicePool();

    this._disposed = false;
    this._glbLoaded = { train: false, bomby: false, king_bomby: false, goal_station: false, plane: false };

    this._updateCameraTransform();
    this._bindEvents();
    this._loadEmbeddedModels();
    this._startLoop();

    return true;
  };

  Renderer3D.prototype._showWebGLFallback = function (customMsg) {
    this.webglAvailable = false;
    if (!this.container) return;
    var existing = this.container.querySelector('#webgl-fallback');
    if (existing) {
      existing.classList.remove('hidden');
      if (customMsg) {
        var p = existing.querySelector('p');
        if (p) p.textContent = customMsg;
      }
      return;
    }
    var div = document.createElement('div');
    div.className = 'webgl-fallback-inline';
    div.style.cssText = 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:#1f5fa6;color:#fff;font-family:sans-serif;text-align:center;padding:24px;';
    div.innerHTML = '<div style="background:#fffbeb;color:#1e293b;border:4px solid #334155;border-radius:18px;padding:22px 28px;max-width:440px;">' +
      '<h2 style="margin:0 0 8px;">3D表示が利用できません</h2>' +
      '<p style="margin:0;font-size:14px;">' + (customMsg || 'お使いの環境ではWebGLが無効です。') + '</p></div>';
    this.container.appendChild(div);
  };

  // ---------------------------------------------------------------------------
  // World Builder
  // ---------------------------------------------------------------------------
  Renderer3D.prototype.buildWorld = function (mapData) {
    if (!this.webglAvailable || !mapData) return;

    this._clearWorldGroup();

    this.mapData = mapData;
    var scaledMap = cloneScaledMapEntities(mapData, WORLD_COORD_COMPACT);
    this.nodeList = scaledMap.nodes;
    this.byId = {};
    this.nodeIndexById = {};
    this._signSlotByNodeId = {};

    this._gridStep = (typeof mapData.gridStep === 'number' && mapData.gridStep > 0 ? mapData.gridStep : 3.6) * WORLD_COORD_COMPACT;

    // Measure median nearest-neighbor distance between compacted nodes to calibrate diorama proportions
    var nnDists = [];
    for (var ni = 0; ni < this.nodeList.length; ni++) {
      var nA = this.nodeList[ni];
      var bestD = Infinity;
      for (var nj = 0; nj < this.nodeList.length; nj++) {
        if (ni === nj) continue;
        var nB = this.nodeList[nj];
        var dd = Math.hypot(nB.x - nA.x, nB.z - nA.z);
        if (dd < bestD) bestD = dd;
      }
      if (isFinite(bestD)) nnDists.push(bestD);
    }
    nnDists.sort(function (a, b) { return a - b; });
    var medianStep = nnDists.length > 0 ? nnDists[Math.floor(nnDists.length * 0.5)] : this._gridStep;

    // Calibrate ~2 train-lengths center-to-center rail spacing with clean tile & sign clearances
    this._worldScale = Math.max(0.92, Math.min(1.65, medianStep / 4.2));
    this._tileSize = 1.66 * this._worldScale;
    this._baseCamDist = Math.max(22, medianStep * 5.6);

    var minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (var i = 0; i < this.nodeList.length; i++) {
      var n = this.nodeList[i];
      this.byId[n.id] = n;
      this.nodeIndexById[n.id] = i;
      if (n.x < minX) minX = n.x;
      if (n.x > maxX) maxX = n.x;
      if (n.z < minZ) minZ = n.z;
      if (n.z > maxZ) maxZ = n.z;
    }
    if (!isFinite(minX)) {
      minX = -60; maxX = 60; minZ = -60; maxZ = 60;
    }

    this.landmasses = scaledMap.landmasses;
    for (var l = 0; l < this.landmasses.length; l++) {
      var lm = this.landmasses[l];
      if (Array.isArray(lm.points)) {
        for (var lp = 0; lp < lm.points.length; lp++) {
          var pt = lm.points[lp];
          if (pt && typeof pt[0] === 'number' && typeof pt[1] === 'number') {
            minX = Math.min(minX, pt[0]);
            maxX = Math.max(maxX, pt[0]);
            minZ = Math.min(minZ, pt[1]);
            maxZ = Math.max(maxZ, pt[1]);
          }
        }
      } else if (typeof lm.x === 'number' && typeof lm.w === 'number') {
        minX = Math.min(minX, lm.x - lm.w * 0.5);
        maxX = Math.max(maxX, lm.x + lm.w * 0.5);
        minZ = Math.min(minZ, lm.z - lm.d * 0.5);
        maxZ = Math.max(maxZ, lm.z + lm.d * 0.5);
      }
    }

    this.urbanZones = scaledMap.urbanZones;
    this.waterways = scaledMap.waterways || [];

    this._mapBounds = {
      minX: minX - 6,
      maxX: maxX + 6,
      minZ: minZ - 6,
      maxZ: maxZ + 6,
      cx: (minX + maxX) * 0.5,
      cz: (minZ + maxZ) * 0.5,
      spanX: Math.max(30, maxX - minX),
      spanZ: Math.max(30, maxZ - minZ)
    };

    var edges = Array.isArray(mapData.edges) ? mapData.edges : [];
    this._edgeKindMap = {};
    this._adjById = {};
    for (var ek = 0; ek < edges.length; ek++) {
      var ed = edges[ek];
      if (!ed || !this.byId[ed.a] || !this.byId[ed.b]) continue;
      var kd = ed.kind || 'rail';
      this._edgeKindMap[ed.a + '|' + ed.b] = kd;
      this._edgeKindMap[ed.b + '|' + ed.a] = kd;
      if (!this._adjById[ed.a]) this._adjById[ed.a] = {};
      if (!this._adjById[ed.b]) this._adjById[ed.b] = {};
      this._adjById[ed.a][ed.b] = true;
      if (!ed.oneWay) {
        this._adjById[ed.b][ed.a] = true;
      }
    }
    var landmarks = scaledMap.landmarks;

    // Compute title showcase anchors (Tokyo -> Mt. Fuji / Shinjuku)
    var tokyoN = this.byId.tokyo || this.nodeList[0];
    var fujiLmk = null;
    for (var f = 0; f < landmarks.length; f++) {
      if (String(landmarks[f].type || landmarks[f].id).toLowerCase().indexOf('fuji') >= 0) {
        fujiLmk = landmarks[f];
        break;
      }
    }
    var fujiNode = fujiLmk || this.byId.fujiyoshida || this.byId.shinjuku || tokyoN;
    if (tokyoN && fujiNode) {
      this._titleShowcaseAnchors = {
        ax: tokyoN.x,
        az: tokyoN.z,
        bx: fujiNode.x,
        bz: fujiNode.z
      };
    }

    this._activeTrackList = this._worldDisposables;
    try {
      this._buildLandmasses(this.landmasses);
      this._buildUrbanZones(this.urbanZones);
      this._buildEdges(edges);
      this._buildTiles(this.nodeList, landmarks);
      this._buildPortMarkers(this.nodeList, edges);
      this._buildStationSigns(this.nodeList, edges, landmarks);
      this._buildLandmarks(landmarks);
      this._buildScenery(this.landmasses, this.urbanZones, this.nodeList, edges, landmarks);
      this._buildGalaxyDecor(edges);
    } finally {
      this._activeTrackList = null;
    }

    // Default camera focus on Tokyo
    var startNode = tokyoN;
    if (startNode) {
      this.setCameraFocus(startNode.id || startNode.x, typeof startNode.id === 'string' ? 1.0 : startNode.z, 1.0);
      this._camTarget.x = startNode.x;
      this._camTarget.y = startNode.isAirRoute ? Math.max(3.85, getTrainBaseY(startNode)) : 0.36;
      this._camTarget.z = startNode.z;
      this._camDist = this._camDesiredDist;
    } else {
      this.setCameraFocus(this._mapBounds.cx, this._mapBounds.cz, 1.0);
    }

    this._lastSeason = null;
    this._applySeasonColors(4);
    this._updateCameraTransform();
  };

  Renderer3D.prototype._clearWorldGroup = function () {
    this._tileTopMat = null;
    this._tileBrightAttr = null;
    this._tileBrightArray = null;
    this._tileCount = 0;
    this._airDiscMat = null;
    this._reachDimActive = false;
    this._skyMood = 'normal';
    this._inGalaxyState = false;
    this._focusRegion = null;
    this._galaxyDecorGroup = null;
    this._galaxyGoalBadge = null;
    this._galaxyRocketGroup = null;
    if (this.worldGroup) {
      while (this.worldGroup.children.length > 0) {
        this.worldGroup.remove(this.worldGroup.children[0]);
      }
    }
    for (var i = 0; i < this._worldDisposables.length; i++) {
      try {
        if (this._worldDisposables[i] && typeof this._worldDisposables[i].dispose === 'function') {
          this._worldDisposables[i].dispose();
        }
      } catch (e) {}
    }
    this._worldDisposables = [];
    this._terrainMaterial = null;
    this._grassTex = null;
    this._airDiscMesh = null;
    this._airDiscNodes = [];
    this._arrowNeighborMap = {};
    this._adjById = {};
    this._autumnTex = null;
    this._snowTex = null;
    this._foliageMesh = null;
    this._pineMesh = null;
    this._sakuraMesh = null;
    this._treeTrunkMesh = null;
    this._pineTrunkMesh = null;
    this._sakuraTrunkMesh = null;
    this._buildingBodyMesh = null;
    this._buildingTopMesh = null;
    this._buildingRoofDetailMesh = null;
    this._officeBuildingIndices = [];
    this._mountainBodyMesh = null;
    this._static3DPropMeshes = [];
    this._sprite2DMeshes = [];
    this._sprite2DShadowMesh = null;
    this._animated2DSprites = [];
    this._sceneryDebug = null;
    this._tileBaseMesh = null;
    this._signMesh = null;
    this._signMonopolyAttr = null;
    this._signPositions = [];
    this._edgeKindMap = {};
    this._stationApronById = {};
    this._houseMesh = null;
    this._houseSlotByNodeId = {};
    this._houseMatrixByNodeId = {};
    this._hiddenHouseNodeId = null;
  };

  Renderer3D.prototype._getEdgeKind = function (aId, bId) {
    if (!aId || !bId || !this._edgeKindMap) return 'rail';
    return this._edgeKindMap[aId + '|' + bId] || 'rail';
  };

  Renderer3D.prototype._isPointOnLand = function (x, z) {
    for (var i = 0; i < this.landmasses.length; i++) {
      var lm = this.landmasses[i];
      if (Array.isArray(lm.points) && lm.points.length >= 3) {
        if (pointInPolygon(x, z, lm.points)) return true;
      } else if (typeof lm.x === 'number' && typeof lm.w === 'number') {
        var hw = lm.w * 0.5 - 0.5;
        var hd = lm.d * 0.5 - 0.5;
        if (x >= lm.x - hw && x <= lm.x + hw && z >= lm.z - hd && z <= lm.z + hd) {
          return true;
        }
      }
    }
    return false;
  };

  Renderer3D.prototype._buildLandmasses = function (landmasses) {
    var THREE = global.THREE;
    if (!landmasses || landmasses.length === 0) return;

    var shallowParts = [];
    var cliffParts = [];
    var topParts = [];

    for (var i = 0; i < landmasses.length; i++) {
      var lm = landmasses[i];
      var shapeTop = null;
      var shapeShallow = null;
      var cx = lm.x || 0;
      var cz = lm.z || 0;

      if (Array.isArray(lm.points) && lm.points.length >= 3) {
        shapeTop = new THREE.Shape();
        for (var p = 0; p < lm.points.length; p++) {
          var pt = lm.points[p];
          if (p === 0) shapeTop.moveTo(pt[0], -pt[1]);
          else shapeTop.lineTo(pt[0], -pt[1]);
        }
        shapeTop.closePath();
        shapeShallow = shapeTop;
        cx = 0;
        cz = 0;
      } else {
        var w = Math.max(2.0, lm.w || 6);
        var d = Math.max(2.0, lm.d || 6);
        var rad = Math.min(2.2, w * 0.24, d * 0.24);
        shapeTop = createRoundedRectShape(w, d, rad);
        shapeShallow = createRoundedRectShape(w + 2.2, d + 2.2, rad + 0.9);
      }

      var yJitter = (i % 11) * 0.003;

      var shallowGeo = new THREE.ExtrudeGeometry(shapeShallow, {
        depth: 0.14,
        bevelEnabled: Array.isArray(lm.points) && lm.points.length >= 3,
        bevelThickness: 0.03,
        bevelSize: 1.45,
        bevelSegments: 2,
        curveSegments: 5
      });
      shallowGeo.rotateX(-Math.PI / 2);
      shallowParts.push({
        geo: shallowGeo,
        matrix: makeMatrix(cx, -0.50 + yJitter, cz)
      });

      var cliffGeo = new THREE.ExtrudeGeometry(shapeTop, {
        depth: 0.24,
        bevelEnabled: true,
        bevelThickness: 0.02,
        bevelSize: 0.56,
        bevelSegments: 2,
        curveSegments: 5
      });
      cliffGeo.rotateX(-Math.PI / 2);
      cliffParts.push({
        geo: cliffGeo,
        matrix: makeMatrix(cx, -0.34 + (i % 7) * 0.002, cz)
      });

      var topGeo = new THREE.ExtrudeGeometry(shapeTop, {
        depth: 0.09,
        bevelEnabled: true,
        bevelThickness: 0.02,
        bevelSize: 0.12,
        bevelSegments: 1,
        curveSegments: 5
      });
      topGeo.rotateX(-Math.PI / 2);
      topParts.push({
        geo: topGeo,
        matrix: makeMatrix(cx, 0.01 + yJitter, cz)
      });
    }

    var shallowMerged = this._track(mergePlainGeometries(shallowParts));
    var cliffMerged = this._track(mergePlainGeometries(cliffParts));
    var topMerged = this._track(mergePlainGeometries(topParts, { planarUvScale: 1 / (8.8 * this._worldScale) }));

    for (var k = 0; k < shallowParts.length; k++) shallowParts[k].geo.dispose();
    for (var k2 = 0; k2 < cliffParts.length; k2++) cliffParts[k2].geo.dispose();
    for (var k3 = 0; k3 < topParts.length; k3++) topParts[k3].geo.dispose();

    if (shallowMerged) {
      var shallowMat = this._track(new THREE.MeshLambertMaterial({ color: 0x4ccce8 }));
      this.worldGroup.add(new THREE.Mesh(shallowMerged, shallowMat));
    }
    if (cliffMerged) {
      var cliffMat = this._track(new THREE.MeshLambertMaterial({ color: 0xab773e }));
      this.worldGroup.add(new THREE.Mesh(cliffMerged, cliffMat));
    }
    if (topMerged) {
      this._grassTex = this._track(createGrassTexture());
      this._autumnTex = this._track(createAutumnTexture());
      this._snowTex = this._track(createSnowTexture());
      this._terrainMaterial = this._track(new THREE.MeshLambertMaterial({
        map: this._grassTex,
        color: 0xffffff
      }));
      this.worldGroup.add(new THREE.Mesh(topMerged, this._terrainMaterial));
    }

    // Inland Rivers & Lakes (using world-compacted coordinates so rivers never cross sea or islands)
    var waterways = Array.isArray(this.waterways) ? this.waterways : [];
    if (waterways.length > 0) {
      var bankParts = [];
      var waterParts = [];
      for (var wi = 0; wi < waterways.length; wi++) {
        var ww = waterways[wi];
        if (!ww || !Array.isArray(ww.points)) continue;
        if (ww.kind === 'lake' && ww.points.length >= 3) {
          var lShape = new THREE.Shape();
          for (var lp = 0; lp < ww.points.length; lp++) {
            var lpt = ww.points[lp];
            if (lp === 0) lShape.moveTo(lpt[0], -lpt[1]);
            else lShape.lineTo(lpt[0], -lpt[1]);
          }
          lShape.closePath();
          var bGeo = new THREE.ExtrudeGeometry(lShape, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.35, bevelSegments: 1, curveSegments: 4 });
          bGeo.rotateX(-Math.PI / 2);
          bankParts.push({ geo: bGeo, matrix: makeMatrix(0, 0.168, 0) });
          var wGeo = new THREE.ShapeGeometry(lShape, 4);
          wGeo.rotateX(-Math.PI / 2);
          waterParts.push({ geo: wGeo, matrix: makeMatrix(0, 0.188, 0) });
        }
      }
      if (bankParts.length > 0) {
        var bankMerged = this._track(mergePlainGeometries(bankParts));
        for (var bi = 0; bi < bankParts.length; bi++) bankParts[bi].geo.dispose();
        if (bankMerged) {
          this.worldGroup.add(new THREE.Mesh(bankMerged, this._track(new THREE.MeshLambertMaterial({ color: 0xe6d39c }))));
        }
      }
      if (waterParts.length > 0) {
        var waterMerged = this._track(mergePlainGeometries(waterParts));
        for (var wj = 0; wj < waterParts.length; wj++) waterParts[wj].geo.dispose();
        if (waterMerged) {
          this.worldGroup.add(new THREE.Mesh(waterMerged, this._track(new THREE.MeshLambertMaterial({ color: 0x38bdf8 }))));
        }
      }
    }
  };

  Renderer3D.prototype._buildUrbanZones = function (urbanZones) {
    if (!urbanZones || urbanZones.length === 0) return;
    var THREE = global.THREE;
    var parts = [];
    var cellStep = 5.4;

    for (var i = 0; i < urbanZones.length; i++) {
      var uz = urbanZones[i];
      var w = Math.max(2, uz.w || 6);
      var d = Math.max(2, uz.d || 6);
      var cx = uz.x || 0;
      var cz = uz.z || 0;
      var cols = Math.max(1, Math.round(w / cellStep));
      var rows = Math.max(1, Math.round(d / cellStep));
      var cw = w / cols;
      var cd = d / rows;
      var x0 = cx - w * 0.5 + cw * 0.5;
      var z0 = cz - d * 0.5 + cd * 0.5;

      for (var r = 0; r < rows; r++) {
        for (var c = 0; c < cols; c++) {
          var sx = x0 + c * cw;
          var sz = z0 + r * cd;
          if (!this._isPointOnLand(sx, sz) ||
              !this._isPointOnLand(sx - cw * 0.36, sz - cd * 0.36) ||
              !this._isPointOnLand(sx + cw * 0.36, sz + cd * 0.36)) {
            continue;
          }
          var shape = createRoundedRectShape(cw + 0.38, cd + 0.38, 0.45);
          var geo = new THREE.ExtrudeGeometry(shape, {
            depth: 0.028,
            bevelEnabled: true,
            bevelThickness: 0.008,
            bevelSize: 0.08,
            bevelSegments: 1,
            curveSegments: 2
          });
          geo.rotateX(-Math.PI / 2);
          parts.push({
            geo: geo,
            matrix: makeMatrix(sx, 0.148 + ((i + r + c) % 5) * 0.0005, sz)
          });
        }
      }
    }

    var merged = parts.length > 0 ? this._track(mergePlainGeometries(parts, { planarUvScale: 1 / (4.4 * this._worldScale) })) : null;
    for (var k = 0; k < parts.length; k++) parts[k].geo.dispose();

    if (merged) {
      var paveTex = this._track(createPavementTexture());
      var paveMat = this._track(new THREE.MeshLambertMaterial({
        map: paveTex,
        color: 0xe8edf3
      }));
      this.worldGroup.add(new THREE.Mesh(merged, paveMat));
    }
  };

  Renderer3D.prototype._buildEdges = function (edges) {
    var THREE = global.THREE;
    var ws = this._worldScale;
    var railEdges = [];
    var oneWayArrows = [];
    var seaMarkers = [];
    var airDashMatrices = [];
    var airCloudMatrices = [];
    var sleeperMatrices = [];

    for (var i = 0; i < edges.length; i++) {
      var edge = edges[i];
      var a = this.byId[edge.a];
      var b = this.byId[edge.b];
      if (!a || !b) continue;

      var dx = b.x - a.x;
      var dz = b.z - a.z;
      var len = Math.hypot(dx, dz);
      if (len < 0.05) continue;

      var kind = edge.kind || 'rail';
      var angle = Math.atan2(dx, dz);
      var mx = (a.x + b.x) * 0.5;
      var mz = (a.z + b.z) * 0.5;

      if (kind === 'rail') {
        var drawLen = Math.max(0.25, len - this._tileSize * 0.86);
        railEdges.push({ mx: mx, mz: mz, len: drawLen, angle: angle });
        if (edge.oneWay) {
          oneWayArrows.push({ mx: mx, mz: mz, angle: angle });
        }

        var step = 0.42 * ws;
        var count = Math.max(2, Math.floor(drawLen / step));
        var startRatio = (len - drawLen) * 0.5 / len;
        var endRatio = 1 - startRatio;
        for (var s = 0; s <= count; s++) {
          var t = startRatio + (endRatio - startRatio) * (s / count);
          var sx = a.x + dx * t;
          var sz = a.z + dz * t;
          sleeperMatrices.push(makeMatrix(sx, 0.258, sz, 0, angle, 0, ws, 1, ws));
        }
      } else if (kind === 'sea') {
        var seaCount = Math.max(2, Math.floor(len / (1.35 * ws)));
        for (var sc = 1; sc < seaCount; sc++) {
          var st = sc / seaCount;
          var wx = a.x + dx * st;
          var wz = a.z + dz * st;
          seaMarkers.push(makeMatrix(wx, 0.06, wz, 0, angle, 0, ws * 1.05, ws * 1.05, ws * 1.05));
        }
      } else if (kind === 'air') {
        var ya = a.isAirRoute ? getNodeBaseY(a) + 0.08 : 0.36;
        var yb = b.isAirRoute ? getNodeBaseY(b) + 0.08 : 0.36;
        var dashStep = 0.72 * ws;
        var airCount = Math.max(4, Math.floor(len / dashStep));
        for (var ac = 1; ac < airCount; ac++) {
          var at = ac / airCount;
          var smoothAt = at * at * (3 - 2 * at);
          var ax = a.x + dx * at;
          var az = a.z + dz * at;
          var ay = ya + (yb - ya) * smoothAt + (a.isAirRoute && b.isAirRoute ? Math.sin(at * Math.PI) * 0.14 * ws : 0);
          airDashMatrices.push(makeMatrix(ax, ay, az, 0, angle, 0, ws, ws, ws));
        }

        // Subtle fluffy cloud clusters flanking high sky routes
        var cloudStep = 3.85 * ws;
        var cloudCount = Math.max(1, Math.floor(len / cloudStep));
        var px = -dz / len;
        var pz = dx / len;
        for (var cc = 1; cc < cloudCount; cc++) {
          var ct = cc / cloudCount;
          var smoothCt = ct * ct * (3 - 2 * ct);
          var side = (cc % 2 === 0 ? 1 : -1) * (0.76 * ws);
          var cx = a.x + dx * ct + px * side;
          var cz = a.z + dz * ct + pz * side;
          var cy = ya + (yb - ya) * smoothCt + (cc % 3) * 0.08 - 0.12;
          var cScale = ws * (0.52 + (cc % 3) * 0.10);
          airCloudMatrices.push(makeMatrix(cx, cy, cz, 0, angle + cc * 0.7, 0, cScale, cScale * 0.72, cScale));
        }
      }
    }

    if (railEdges.length > 0) {
      // Wide prominent Switch-style white-bordered light-gray railbed (1 draw call!)
      var bedOuterGeo = new THREE.BoxGeometry(0.86 * ws, 0.045, 1.0);
      var bedInnerGeo = new THREE.BoxGeometry(0.70 * ws, 0.06, 1.0);
      var ballastGeo = this._track(mergeColoredGeometries([
        { geo: bedOuterGeo, color: 0xf1f5f9, matrix: makeMatrix(0, 0, 0) },
        { geo: bedInnerGeo, color: 0x9ca6b2, matrix: makeMatrix(0, 0.012, 0) }
      ]));
      bedOuterGeo.dispose();
      bedInnerGeo.dispose();

      var ballastMat = this._track(new THREE.MeshLambertMaterial({ vertexColors: true }));
      var ballastMesh = new THREE.InstancedMesh(ballastGeo, ballastMat, railEdges.length);
      ballastMesh.frustumCulled = false;
      for (var r = 0; r < railEdges.length; r++) {
        var re = railEdges[r];
        ballastMesh.setMatrixAt(r, makeMatrix(re.mx, 0.232, re.mz, 0, re.angle, 0, 1, 1, re.len));
      }
      ballastMesh.instanceMatrix.needsUpdate = true;
      this.worldGroup.add(ballastMesh);

      var leftRail = new THREE.BoxGeometry(0.08 * ws, 0.065, 1.0);
      var rightRail = new THREE.BoxGeometry(0.08 * ws, 0.065, 1.0);
      var twinGeo = this._track(mergePlainGeometries([
        { geo: leftRail, matrix: makeMatrix(-0.21 * ws, 0, 0) },
        { geo: rightRail, matrix: makeMatrix(0.21 * ws, 0, 0) }
      ]));
      leftRail.dispose();
      rightRail.dispose();

      var railMat = this._track(new THREE.MeshPhongMaterial({
        color: 0xf1f5f9,
        specular: 0xffffff,
        shininess: 90
      }));
      var railMesh = new THREE.InstancedMesh(twinGeo, railMat, railEdges.length);
      railMesh.frustumCulled = false;
      for (var r2 = 0; r2 < railEdges.length; r2++) {
        var re2 = railEdges[r2];
        railMesh.setMatrixAt(r2, makeMatrix(re2.mx, 0.292, re2.mz, 0, re2.angle, 0, 1, 1, re2.len));
      }
      railMesh.instanceMatrix.needsUpdate = true;
      this.worldGroup.add(railMesh);
    }

    // 3. Bold dark charcoal sleepers ladder
    if (sleeperMatrices.length > 0) {
      var sleeperGeo = this._track(new THREE.BoxGeometry(0.62 * ws, 0.05, 0.14 * ws));
      var sleeperMat = this._track(new THREE.MeshLambertMaterial({ color: 0x2a303a }));
      var sleeperMesh = new THREE.InstancedMesh(sleeperGeo, sleeperMat, sleeperMatrices.length);
      sleeperMesh.frustumCulled = false;
      for (var sl = 0; sl < sleeperMatrices.length; sl++) {
        sleeperMesh.setMatrixAt(sl, sleeperMatrices[sl]);
      }
      sleeperMesh.instanceMatrix.needsUpdate = true;
      this.worldGroup.add(sleeperMesh);
    }

    // 3b. Bold Switch-style one-way rail directional chevron markers
    if (oneWayArrows.length > 0) {
      var owHeadGeo = new THREE.ConeGeometry(0.42 * ws, 0.62 * ws, 3);
      owHeadGeo.rotateY(Math.PI);
      owHeadGeo.rotateX(Math.PI / 2);
      var owShaftGeo = new THREE.BoxGeometry(0.24 * ws, 0.07 * ws, 0.42 * ws);
      var owGeo = this._track(mergeColoredGeometries([
        { geo: owHeadGeo, color: 0xfacc15, matrix: makeMatrix(0, 0.03, 0.18 * ws) },
        { geo: owShaftGeo, color: 0xf59e0b, matrix: makeMatrix(0, 0.02, -0.22 * ws) }
      ]));
      owHeadGeo.dispose();
      owShaftGeo.dispose();

      var owMat = this._track(new THREE.MeshBasicMaterial({ vertexColors: true }));
      var owMesh = new THREE.InstancedMesh(owGeo, owMat, oneWayArrows.length);
      owMesh.frustumCulled = false;
      owMesh.renderOrder = 2;
      for (var owa = 0; owa < oneWayArrows.length; owa++) {
        var owe = oneWayArrows[owa];
        owMesh.setMatrixAt(owa, makeMatrix(owe.mx, 0.34, owe.mz, 0, owe.angle, 0, 1, 0.45, 1));
      }
      owMesh.instanceMatrix.needsUpdate = true;
      this.worldGroup.add(owMesh);
    }

    // 4. Sea round deep-navy + white-foam wake markers (zero mystery white dashes!)
    if (seaMarkers.length > 0) {
      var navyRingGeo = new THREE.CylinderGeometry(0.28, 0.32, 0.04, 12);
      var foamCapGeo = new THREE.CylinderGeometry(0.15, 0.19, 0.05, 10);
      var seaGeo = this._track(mergeColoredGeometries([
        { geo: navyRingGeo, color: 0x0c3c78, matrix: makeMatrix(0, 0, 0) },
        { geo: foamCapGeo, color: 0xf0f9ff, matrix: makeMatrix(0, 0.015, 0) }
      ]));
      navyRingGeo.dispose();
      foamCapGeo.dispose();

      var seaMat = this._track(new THREE.MeshLambertMaterial({ vertexColors: true }));
      var seaMesh = new THREE.InstancedMesh(seaGeo, seaMat, seaMarkers.length);
      seaMesh.frustumCulled = false;
      for (var sm = 0; sm < seaMarkers.length; sm++) {
        seaMesh.setMatrixAt(sm, seaMarkers[sm]);
      }
      seaMesh.instanceMatrix.needsUpdate = true;
      this.worldGroup.add(seaMesh);
    }

    // 5. Air route white-rimmed red dot markers ascending into sky (45ca6416.jpg)
    if (airDashMatrices.length > 0) {
      var dotRimGeo = new THREE.CylinderGeometry(0.185, 0.20, 0.075, 14);
      var dotCoreGeo = new THREE.CylinderGeometry(0.115, 0.125, 0.095, 12);
      var dashGeo = this._track(mergeColoredGeometries([
        { geo: dotRimGeo, color: 0xffffff, matrix: makeMatrix(0, 0, 0) },
        { geo: dotCoreGeo, color: 0xff1e27, matrix: makeMatrix(0, 0.014, 0) }
      ]));
      dotRimGeo.dispose();
      dotCoreGeo.dispose();

      var dashMat = this._track(new THREE.MeshBasicMaterial({
        vertexColors: true
      }));
      var dashMesh = new THREE.InstancedMesh(dashGeo, dashMat, airDashMatrices.length);
      dashMesh.frustumCulled = false;
      for (var ad = 0; ad < airDashMatrices.length; ad++) {
        dashMesh.setMatrixAt(ad, airDashMatrices[ad]);
      }
      dashMesh.instanceMatrix.needsUpdate = true;
      this.worldGroup.add(dashMesh);
    }

    if (airCloudMatrices.length > 0) {
      var cCore = new THREE.SphereGeometry(0.32, 9, 7);
      var cSide = new THREE.SphereGeometry(0.23, 8, 6);
      var cloudGeo = this._track(mergePlainGeometries([
        { geo: cCore, matrix: makeMatrix(0, 0.02, 0) },
        { geo: cSide, matrix: makeMatrix(-0.24, -0.02, 0.06) },
        { geo: cSide, matrix: makeMatrix(0.24, -0.02, -0.05) }
      ]));
      cCore.dispose();
      cSide.dispose();

      var cloudMat = this._track(new THREE.MeshLambertMaterial({
        color: 0xffffff,
        emissive: 0x262626
      }));
      var cloudMesh = new THREE.InstancedMesh(cloudGeo, cloudMat, airCloudMatrices.length);
      cloudMesh.frustumCulled = false;
      for (var aci = 0; aci < airCloudMatrices.length; aci++) {
        cloudMesh.setMatrixAt(aci, airCloudMatrices[aci]);
      }
      cloudMesh.instanceMatrix.needsUpdate = true;
      this.worldGroup.add(cloudMesh);
    }
  };

  // ---------------------------------------------------------------------------
  // Board Tiles (High-Res Atlas) & Upright Purple-Roofed Station Houses
  // ---------------------------------------------------------------------------
  Renderer3D.prototype._buildTiles = function (nodes, landmarks) {
    var THREE = global.THREE;
    if (!nodes || nodes.length === 0) return;

    landmarks = Array.isArray(landmarks) ? landmarks : [];
    var count = nodes.length;
    var ts = this._tileSize;

    // 1. White square pedestal w/ subtle dark bottom rim (1 draw call)
    var rim = new THREE.BoxGeometry(ts * 1.03, 0.06, ts * 1.03);
    var body = new THREE.BoxGeometry(ts, 0.14, ts);
    var baseGeo = this._track(mergeColoredGeometries([
      { geo: rim, color: 0x475569, matrix: makeMatrix(0, -0.04, 0) },
      { geo: body, color: 0xf8fafc, matrix: makeMatrix(0, 0.03, 0) }
    ]));
    rim.dispose();
    body.dispose();

    var baseMat = this._track(new THREE.MeshLambertMaterial({ vertexColors: true }));
    var baseMesh = new THREE.InstancedMesh(baseGeo, baseMat, count);
    baseMesh.frustumCulled = false;

    // 2. High-res procedural tile top cap via InstancedBufferGeometry (1 draw call)
    var tileOffsets = new Float32Array(count * 3);
    var tileScales = new Float32Array(count);
    var tileUvRects = new Float32Array(count * 4);
    var tileIsRound = new Float32Array(count);
    var tileBright = new Float32Array(count);

    var SLOT_MAP = {
      property: 0,
      blue: 1,
      red: 2,
      card: 3,
      card_shop: 4,
      nice_card: 5,
      airport: 6,
      takara: 7,
      super_card: 8,
      card_bank_station: 9,
      dubbing_station: 10,
      shuyu_station: 11,
      heliport: 12,
      railway_ministry: 13,
      galaxy_blue: 1,
      galaxy_card: 3,
      galaxy_super_card: 8,
      galaxy_goal: 14,
      bombiras_red: 15,
      bombiras_escape: 12,
      sea_blue: 1,
      sea_red: 2,
      sea_card: 3,
      port: 1
    };

    var superCardTileInfos = [];
    var stationHouseMatrices = [];
    var stationHouseIds = [];
    var airDiscMatrices = [];
    var airDiscNodes = [];
    var airShadowMatrices = [];
    var runwayMatrices = [];
    var ws = this._worldScale || 1;

    var mapEdges = (this.mapData && Array.isArray(this.mapData.edges)) ? this.mapData.edges : [];
    var dirsByNode = {};
    var edgeSegs = [];
    for (var me = 0; me < mapEdges.length; me++) {
      var med = mapEdges[me];
      if (!med) continue;
      var naNode = this.byId[med.a];
      var nbNode = this.byId[med.b];
      if (!naNode || !nbNode) continue;
      edgeSegs.push([naNode.x, naNode.z, nbNode.x, nbNode.z]);
      var edx = nbNode.x - naNode.x;
      var edz = nbNode.z - naNode.z;
      var edLen = Math.hypot(edx, edz);
      if (edLen > 0.001) {
        if (!dirsByNode[med.a]) dirsByNode[med.a] = [];
        if (!dirsByNode[med.b]) dirsByNode[med.b] = [];
        dirsByNode[med.a].push({ ux: edx / edLen, uz: edz / edLen, ang: Math.atan2(edx, edz) });
        dirsByNode[med.b].push({ ux: -edx / edLen, uz: -edz / edLen, ang: Math.atan2(-edx, -edz) });
      }
    }

    var BASE_APRON_DIRS = [
      [0, -1, 2.4],
      [-0.7071, -0.7071, 1.9],
      [0.7071, -0.7071, 1.9],
      [-1, 0, 1.6],
      [1, 0, 1.6],
      [-0.7071, 0.7071, 0.4],
      [0.7071, 0.7071, 0.4],
      [0, 1, -0.2]
    ];
    var placedAprons = [];
    this._stationApronById = {};
    this._houseSlotByNodeId = {};
    this._houseMatrixByNodeId = {};

    var self = this;
    function computeSafeApron(node, baseY) {
      var nDirs = dirsByNode[node.id] || [];
      var cands = [];
      for (var bi = 0; bi < BASE_APRON_DIRS.length; bi++) {
        cands.push({
          ux: BASE_APRON_DIRS[bi][0],
          uz: BASE_APRON_DIRS[bi][1],
          bias: BASE_APRON_DIRS[bi][2]
        });
      }
      if (nDirs.length >= 2) {
        var sorted = nDirs.slice().sort(function (a, b) { return a.ang - b.ang; });
        for (var si = 0; si < sorted.length; si++) {
          var a1 = sorted[si].ang;
          var a2 = si + 1 < sorted.length ? sorted[si + 1].ang : sorted[0].ang + Math.PI * 2;
          var mid = (a1 + a2) * 0.5;
          var mux = Math.sin(mid);
          var muz = Math.cos(mid);
          var mBias = muz < -0.2 ? 2.2 : (muz < 0.35 ? 1.5 : 0.2);
          cands.push({ ux: mux, uz: muz, bias: mBias });
        }
      }

      var radii = [ts * 0.91, ts * 1.00];
      var eThr = ts * 0.68;
      var eThrSq = eThr * eThr;
      var nThr = ts * 1.40;
      var aThr = ts * 1.05;
      var lmThr = 1.85 * ws;

      var bestScore = -Infinity;
      var bestAx = node.x;
      var bestAz = node.z - ts * 0.88;
      var bestUx = 0;
      var bestUz = -1;

      for (var ri = 0; ri < radii.length; ri++) {
        var rDist = radii[ri];
        var rBonus = ri === 0 ? 0.85 : 0.0;
        for (var ci = 0; ci < cands.length; ci++) {
          var cd = cands[ci];
          var ax = node.x + cd.ux * rDist;
          var az = node.z + cd.uz * rDist;
          var score = cd.bias + rBonus;

          score += self._isPointOnLand(ax, az) ? 3.5 : -9.0;

          for (var di = 0; di < nDirs.length; di++) {
            var dot = cd.ux * nDirs[di].ux + cd.uz * nDirs[di].uz;
            if (dot > 0.35) {
              score -= (dot - 0.35) * 45 + 12;
            } else if (dot > 0.05) {
              score -= dot * 4.0;
            }
          }

          for (var es = 0; es < edgeSegs.length; es++) {
            var sg = edgeSegs[es];
            var minSx = sg[0] < sg[2] ? sg[0] : sg[2];
            var maxSx = sg[0] > sg[2] ? sg[0] : sg[2];
            if (ax < minSx - eThr || ax > maxSx + eThr) continue;
            var minSz = sg[1] < sg[3] ? sg[1] : sg[3];
            var maxSz = sg[1] > sg[3] ? sg[1] : sg[3];
            if (az < minSz - eThr || az > maxSz + eThr) continue;
            var dSq = pointSegmentDistSq(ax, az, sg[0], sg[1], sg[2], sg[3]);
            if (dSq < eThrSq) {
              score -= (eThr - Math.sqrt(dSq)) * 24;
            }
          }

          for (var nn = 0; nn < count; nn++) {
            var nd = nodes[nn];
            if (nd.id === node.id || nd.isAirRoute) continue;
            if (Math.abs(nd.x - ax) > nThr || Math.abs(nd.z - az) > nThr) continue;
            var d2 = Math.hypot(nd.x - ax, nd.z - az);
            if (d2 < nThr) {
              score -= (nThr - d2) * 18;
            }
          }

          for (var lmi = 0; lmi < landmarks.length; lmi++) {
            var lmk = landmarks[lmi];
            var lmx = lmk.x || 0;
            var lmz = lmk.z || 0;
            if (Math.abs(lmx - ax) > lmThr || Math.abs(lmz - az) > lmThr) continue;
            var d4 = Math.hypot(lmx - ax, lmz - az);
            if (d4 < lmThr) {
              score -= (lmThr - d4) * 8;
            }
          }

          for (var pai = 0; pai < placedAprons.length; pai++) {
            var pa = placedAprons[pai];
            if (Math.abs(pa.x - ax) > aThr || Math.abs(pa.z - az) > aThr) continue;
            var d5 = Math.hypot(pa.x - ax, pa.z - az);
            if (d5 < aThr) {
              score -= (aThr - d5) * 16;
            }
          }

          if (score > bestScore) {
            bestScore = score;
            bestAx = ax;
            bestAz = az;
            bestUx = cd.ux;
            bestUz = cd.uz;
          }
        }
      }

      var facingYaw = Math.atan2(node.x - bestAx, node.z - bestAz);
      if (Math.abs(bestUz) < 0.35) {
        facingYaw = bestUx < 0 ? 0.62 : -0.62;
      } else if (bestUz < -0.35) {
        facingYaw = facingYaw * 0.78;
      } else {
        facingYaw = -bestUx * 0.45;
      }

      return {
        x: bestAx,
        z: bestAz,
        ux: bestUx,
        uz: bestUz,
        yaw: facingYaw,
        baseY: baseY
      };
    }

    var MAJOR_BUILDING_HUBS = {
      tokyo: true, shinjuku: true, yokohama: true, osaka: true, kyoto: true,
      kobe: true, nagoya: true, sapporo: true, sendai: true, fukuoka: true,
      hiroshima: true, naha: true, kanazawa: true, niigata: true, takamatsu: true,
      kagoshima: true, kumamoto: true, hakodate: true, asahikawa: true,
      okayama: true, matsuyama: true, shizuoka: true, utsunomiya: true, chiba: true
    };
    function shouldPlaceStationBuilding(node) {
      if (!node || node.type !== 'property') return false;
      if (MAJOR_BUILDING_HUBS[node.id]) return true;
      var s = String(node.id || '');
      var h = 2166136261;
      for (var hi = 0; hi < s.length; hi++) {
        h ^= s.charCodeAt(hi);
        h = (h * 16777619) >>> 0;
      }
      return (h % 100) < 22;
    }

    for (var i = 0; i < count; i++) {
      var node = nodes[i];
      var t = node.type || 'blue';
      var scale = t === 'property' ? 1.06 : 0.96;
      var isAirTile = !!node.isAirRoute;
      var baseY = getNodeBaseY(node);
      var capY = baseY + 0.105;

      if (isAirTile) {
        // Hide square pedestal under elevated circular sky disc, while drawing circular station icon atop disc!
        baseMesh.setMatrixAt(i, makeMatrix(node.x, -50, node.z, 0, 0, 0, 0.0001, 0.0001, 0.0001));
        tileOffsets[i * 3] = node.x;
        tileOffsets[i * 3 + 1] = baseY + 0.145;
        tileOffsets[i * 3 + 2] = node.z;
        tileScales[i] = ts * 0.92;
        tileIsRound[i] = 1.0;

        airDiscNodes.push(node);
        airDiscMatrices.push(makeMatrix(node.x, baseY, node.z, 0, 0, 0, 1, 1, 1));
        airShadowMatrices.push(makeMatrix(
          node.x,
          this._getShadowSurfaceY(node.x, node.z),
          node.z,
          0, 0, 0,
          ts * 0.96, 1, ts * 0.84
        ));
      } else {
        baseMesh.setMatrixAt(i, makeMatrix(node.x, baseY, node.z, 0, 0, 0, scale, 1, scale));
        tileOffsets[i * 3] = node.x;
        tileOffsets[i * 3 + 1] = capY;
        tileOffsets[i * 3 + 2] = node.z;
        tileScales[i] = scale * ts * 0.94;
        tileIsRound[i] = 0.0;

        var apron = computeSafeApron(node, baseY);
        this._stationApronById[node.id] = apron;
        if (shouldPlaceStationBuilding(node)) {
          var hScale = ts * 0.50;
          var hMat = makeMatrix(apron.x, baseY - 0.02, apron.z, 0, apron.yaw, 0, hScale, hScale, hScale);
          this._houseSlotByNodeId[node.id] = stationHouseMatrices.length;
          this._houseMatrixByNodeId[node.id] = hMat;
          stationHouseIds.push(node.id);
          stationHouseMatrices.push(hMat);
          placedAprons.push({ x: apron.x, z: apron.z });
        }
      }

      if (t === 'super_card' || t === 'galaxy_super_card') {
        superCardTileInfos.push({ idx: i, type: t });
      }
      var effType = (this._isOnlineMode && t === 'super_card') ? 'nice_card'
        : ((this._isOnlineMode && t === 'galaxy_super_card') ? 'galaxy_card' : t);
      var slotIdx = SLOT_MAP[effType] != null ? SLOT_MAP[effType] : 1;
      tileUvRects[i * 4] = slotIdx / 16.0;
      tileUvRects[i * 4 + 1] = 0.0;
      tileUvRects[i * 4 + 2] = 1.0 / 16.0;
      tileUvRects[i * 4 + 3] = 1.0;
    }

    // Build sleek airport tarmac runway extensions pointing toward connected air routes
    for (var ei = 0; ei < mapEdges.length; ei++) {
      var ed = mapEdges[ei];
      if (!ed || ed.kind !== 'air') continue;
      var na = this.byId[ed.a];
      var nb = this.byId[ed.b];
      if (!na || !nb) continue;
      var ap = na.type === 'airport' && nb.isAirRoute ? na : (nb.type === 'airport' && na.isAirRoute ? nb : null);
      var dst = ap === na ? nb : na;
      if (!ap || !dst) continue;
      var rdx = dst.x - ap.x;
      var rdz = dst.z - ap.z;
      var rLen = Math.hypot(rdx, rdz);
      if (rLen < 0.2) continue;
      var rAng = Math.atan2(rdx, rdz);
      var ux = rdx / rLen;
      var uz = rdz / rLen;
      runwayMatrices.push(makeMatrix(ap.x + ux * (ts * 1.15), 0.205, ap.z + uz * (ts * 1.15), 0, rAng, 0, ws, 1, ws));
    }

    baseMesh.instanceMatrix.needsUpdate = true;
    this.worldGroup.add(baseMesh);
    this._tileBaseMesh = baseMesh;

    var tileAtlasTex = this._track(createTileAtlasTexture());
    var topPlane = new THREE.PlaneGeometry(1, 1);
    topPlane.rotateX(-Math.PI / 2);

    var topInstGeo = this._track(new THREE.InstancedBufferGeometry());
    topInstGeo.index = topPlane.index;
    topInstGeo.attributes.position = topPlane.attributes.position;
    topInstGeo.attributes.uv = topPlane.attributes.uv;
    topInstGeo.instanceCount = count;

    topInstGeo.setAttribute('aOffset', new THREE.InstancedBufferAttribute(tileOffsets, 3));
    topInstGeo.setAttribute('aScale', new THREE.InstancedBufferAttribute(tileScales, 1));
    var uvRectAttr = new THREE.InstancedBufferAttribute(tileUvRects, 4);
    topInstGeo.setAttribute('aUvRect', uvRectAttr);
    topInstGeo.setAttribute('aIsRound', new THREE.InstancedBufferAttribute(tileIsRound, 1));
    var brightAttr = new THREE.InstancedBufferAttribute(tileBright, 1);
    topInstGeo.setAttribute('aBright', brightAttr);

    var topMat = this._track(new THREE.ShaderMaterial({
      uniforms: {
        uTileAtlas: { value: tileAtlasTex },
        uReachDim: { value: 1.0 }
      },
      vertexShader: [
        'attribute vec3 aOffset;',
        'attribute float aScale;',
        'attribute vec4 aUvRect;',
        'attribute float aIsRound;',
        'attribute float aBright;',
        'varying vec2 vUv;',
        'varying vec2 vLocalUv;',
        'varying vec4 vUvRect;',
        'varying float vIsRound;',
        'varying float vBright;',
        'void main() {',
        '  vec3 worldPos = aOffset + position * aScale;',
        '  vLocalUv = uv;',
        '  vUvRect = aUvRect;',
        '  vIsRound = aIsRound;',
        '  vBright = aBright;',
        '  vUv = vec2(aUvRect.x + uv.x * aUvRect.z, aUvRect.y + uv.y * aUvRect.w);',
        '  gl_Position = projectionMatrix * modelViewMatrix * vec4(worldPos, 1.0);',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform sampler2D uTileAtlas;',
        'uniform float uReachDim;',
        'varying vec2 vUv;',
        'varying vec2 vLocalUv;',
        'varying vec4 vUvRect;',
        'varying float vIsRound;',
        'varying float vBright;',
        'void main() {',
        '  float brightMult = (vBright > 0.5) ? 1.18 : uReachDim;',
        '  if (vIsRound > 0.5) {',
        '    vec2 d = vLocalUv - vec2(0.5);',
        '    float r2 = dot(d, d);',
        '    if (r2 > 0.235) discard;',
        '    if (r2 > 0.195) {',
        '      vec3 rimCol = clamp(vec3(0.88, 0.96, 1.0) * brightMult, 0.0, 1.0);',
        '      gl_FragColor = vec4(rimCol, 1.0);',
        '      return;',
        '    }',
        '    vec2 shrunkUv = (vLocalUv - vec2(0.5)) * 0.80 + vec2(0.5);',
        '    vec2 rUv = vec2(vUvRect.x + shrunkUv.x * vUvRect.z, vUvRect.y + shrunkUv.y * vUvRect.w);',
        '    vec4 rc = texture2D(uTileAtlas, rUv);',
        '    gl_FragColor = vec4(clamp(rc.rgb * brightMult, 0.0, 1.0), 1.0);',
        '    return;',
        '  }',
        '  vec4 c = texture2D(uTileAtlas, vUv);',
        '  gl_FragColor = vec4(clamp(c.rgb * brightMult, 0.0, 1.0), 1.0);',
        '}'
      ].join('\n')
    }));

    var topMesh = new THREE.Mesh(topInstGeo, topMat);
    topMesh.frustumCulled = false;
    this.worldGroup.add(topMesh);
    this._tileTopMat = topMat;
    this._tileBrightAttr = brightAttr;
    this._tileBrightArray = tileBright;
    this._tileUvAttr = uvRectAttr;
    this._tileUvArray = tileUvRects;
    this._superCardTileInfos = superCardTileInfos;
    this._tileSlotMap = SLOT_MAP;
    this._tileCount = count;

    // 3. Detailed station and platform modules on track-free aprons.
    if (stationHouseMatrices.length > 0) {
      var houseGeo = this._track(createLocalStationGeometry());
      var houseMat = this._track(new THREE.MeshLambertMaterial({ vertexColors: true }));
      var houseMesh = new THREE.InstancedMesh(houseGeo, houseMat, stationHouseMatrices.length);
      houseMesh.frustumCulled = false;
      for (var st = 0; st < stationHouseMatrices.length; st++) {
        houseMesh.setMatrixAt(st, stationHouseMatrices[st]);
      }
      houseMesh.instanceMatrix.needsUpdate = true;
      this.worldGroup.add(houseMesh);
      this._houseMesh = houseMesh;
    }

    // 4. White-rimmed sky-pedestal circular discs for air routes (1 draw call; top station icon drawn above!)
    this._airDiscNodes = airDiscNodes;
    if (airDiscMatrices.length > 0) {
      var discRimGeo = new THREE.CylinderGeometry(ts * 0.56, ts * 0.52, 0.22, 24);
      var discCoreGeo = new THREE.CylinderGeometry(ts * 0.47, ts * 0.47, 0.24, 24);
      var airDiscGeo = this._track(mergeColoredGeometries([
        { geo: discRimGeo, color: 0xffffff, matrix: makeMatrix(0, 0, 0) },
        { geo: discCoreGeo, color: 0x38bdf8, matrix: makeMatrix(0, 0.015, 0) }
      ]));
      discRimGeo.dispose();
      discCoreGeo.dispose();

      var airDiscMat = this._track(new THREE.MeshLambertMaterial({ vertexColors: true }));
      this._airDiscMat = airDiscMat;
      var airDiscMesh = new THREE.InstancedMesh(airDiscGeo, airDiscMat, airDiscMatrices.length);
      airDiscMesh.frustumCulled = false;
      for (var adi = 0; adi < airDiscMatrices.length; adi++) {
        airDiscMesh.setMatrixAt(adi, airDiscMatrices[adi]);
      }
      airDiscMesh.instanceMatrix.needsUpdate = true;
      this.worldGroup.add(airDiscMesh);
      this._airDiscMesh = airDiscMesh;
    }

    // 5. Airport tarmac runways w/ piano-key thresholds, edge curbs & mini control tower (1 draw call)
    if (runwayMatrices.length > 0) {
      var rwW = 1.16 * ts / ws;
      var rwL = 1.48 * ts / ws;
      var apApronGeo = new THREE.BoxGeometry(rwW, 0.06, rwL);
      var apCurbGeo = new THREE.BoxGeometry(0.10, 0.072, rwL * 0.98);
      var apStripeGeo = new THREE.BoxGeometry(0.10, 0.074, 0.26);
      var apKeyGeo = new THREE.BoxGeometry(0.10, 0.074, 0.22);
      var apLightGeo = new THREE.BoxGeometry(0.09, 0.082, 0.09);
      var apTowerBase = new THREE.BoxGeometry(0.26, 0.22, 0.26);
      var apTowerShaft = new THREE.CylinderGeometry(0.09, 0.11, 0.36, 8);
      var apTowerCab = new THREE.CylinderGeometry(0.18, 0.12, 0.14, 8);
      var apTowerRoof = new THREE.CylinderGeometry(0.20, 0.20, 0.04, 8);
      var apTowerBeacon = new THREE.SphereGeometry(0.045, 6, 6);

      var endZ = rwL * 0.39;
      var curbX = rwW * 0.47;
      var runwayGeo = this._track(mergeColoredGeometries([
        { geo: apApronGeo, color: 0x475569, matrix: makeMatrix(0, 0, 0) },
        { geo: apCurbGeo, color: 0xcbd5e1, matrix: makeMatrix(-curbX, 0.008, 0) },
        { geo: apCurbGeo, color: 0xcbd5e1, matrix: makeMatrix(curbX, 0.008, 0) },
        { geo: apStripeGeo, color: 0xffffff, matrix: makeMatrix(0, 0.012, -0.36) },
        { geo: apStripeGeo, color: 0xffffff, matrix: makeMatrix(0, 0.012, 0.0) },
        { geo: apStripeGeo, color: 0xffffff, matrix: makeMatrix(0, 0.012, 0.36) },
        { geo: apKeyGeo, color: 0xffffff, matrix: makeMatrix(-0.50, 0.012, -endZ) },
        { geo: apKeyGeo, color: 0xffffff, matrix: makeMatrix(-0.24, 0.012, -endZ) },
        { geo: apKeyGeo, color: 0xffffff, matrix: makeMatrix(0.24, 0.012, -endZ) },
        { geo: apKeyGeo, color: 0xffffff, matrix: makeMatrix(0.50, 0.012, -endZ) },
        { geo: apKeyGeo, color: 0xffffff, matrix: makeMatrix(-0.50, 0.012, endZ) },
        { geo: apKeyGeo, color: 0xffffff, matrix: makeMatrix(-0.24, 0.012, endZ) },
        { geo: apKeyGeo, color: 0xffffff, matrix: makeMatrix(0.24, 0.012, endZ) },
        { geo: apKeyGeo, color: 0xffffff, matrix: makeMatrix(0.50, 0.012, endZ) },
        { geo: apLightGeo, color: 0xff1e27, matrix: makeMatrix(-curbX, 0.016, -0.52) },
        { geo: apLightGeo, color: 0xff1e27, matrix: makeMatrix(curbX, 0.016, -0.52) },
        { geo: apLightGeo, color: 0xfef08a, matrix: makeMatrix(-curbX, 0.016, 0.0) },
        { geo: apLightGeo, color: 0xfef08a, matrix: makeMatrix(curbX, 0.016, 0.0) },
        { geo: apLightGeo, color: 0xff1e27, matrix: makeMatrix(-curbX, 0.016, 0.52) },
        { geo: apLightGeo, color: 0xff1e27, matrix: makeMatrix(curbX, 0.016, 0.52) },
        { geo: apTowerBase, color: 0xe2e8f0, matrix: makeMatrix(-curbX - 0.14, 0.12, -0.42) },
        { geo: apTowerShaft, color: 0xf8fafc, matrix: makeMatrix(-curbX - 0.14, 0.40, -0.42) },
        { geo: apTowerCab, color: 0x0284c7, matrix: makeMatrix(-curbX - 0.14, 0.64, -0.42) },
        { geo: apTowerRoof, color: 0xf8fafc, matrix: makeMatrix(-curbX - 0.14, 0.73, -0.42) },
        { geo: apTowerBeacon, color: 0xef4444, matrix: makeMatrix(-curbX - 0.14, 0.78, -0.42) }
      ]));
      apApronGeo.dispose();
      apCurbGeo.dispose();
      apStripeGeo.dispose();
      apKeyGeo.dispose();
      apLightGeo.dispose();
      apTowerBase.dispose();
      apTowerShaft.dispose();
      apTowerCab.dispose();
      apTowerRoof.dispose();
      apTowerBeacon.dispose();

      var runwayMat = this._track(new THREE.MeshLambertMaterial({ vertexColors: true }));
      var runwayMesh = new THREE.InstancedMesh(runwayGeo, runwayMat, runwayMatrices.length);
      runwayMesh.frustumCulled = false;
      for (var rwi = 0; rwi < runwayMatrices.length; rwi++) {
        runwayMesh.setMatrixAt(rwi, runwayMatrices[rwi]);
      }
      runwayMesh.instanceMatrix.needsUpdate = true;
      this.worldGroup.add(runwayMesh);
    }

    // 6. Sea/land oval drop shadows directly beneath elevated air-route discs (1 draw call)
    if (airShadowMatrices.length > 0) {
      var shadGeo = this._track(new THREE.CircleGeometry(0.88, 16));
      shadGeo.rotateX(-Math.PI / 2);
      var shadMat = this._track(new THREE.MeshBasicMaterial({
        color: 0x062044,
        transparent: true,
        opacity: 0.32,
        depthWrite: false
      }));
      var shadMesh = new THREE.InstancedMesh(shadGeo, shadMat, airShadowMatrices.length);
      shadMesh.frustumCulled = false;
      for (var shm = 0; shm < airShadowMatrices.length; shm++) {
        shadMesh.setMatrixAt(shm, airShadowMatrices[shm]);
      }
      shadMesh.instanceMatrix.needsUpdate = true;
      this.worldGroup.add(shadMesh);
    }
  };

  Renderer3D.prototype._getShadowSurfaceY = function (x, z) {
    for (var i = 0; i < this.landmasses.length; i++) {
      var lm = this.landmasses[i];
      if (!lm) continue;
      if (Array.isArray(lm.points) && lm.points.length >= 3) {
        if (pointInPolygon(x, z, lm.points)) return 0.20;
      } else if (typeof lm.x === 'number' && typeof lm.w === 'number') {
        var hw = (lm.w || 0) * 0.5;
        var hd = (lm.d || 0) * 0.5;
        if (Math.abs(x - lm.x) <= hw && Math.abs(z - lm.z) <= hd) return 0.20;
      }
    }
    return -0.31;
  };

  Renderer3D.prototype._buildPortMarkers = function (nodes, edges) {
    var THREE = global.THREE;
    var ws = this._worldScale;
    var ts = this._tileSize;

    // Collect edge directions per node so harbor lighthouse avoids blocking rails or sea paths
    var dirsByNode = {};
    for (var e = 0; e < edges.length; e++) {
      var ed = edges[e];
      var a = this.byId[ed.a];
      var b = this.byId[ed.b];
      if (!a || !b) continue;
      if (!dirsByNode[ed.a]) dirsByNode[ed.a] = [];
      if (!dirsByNode[ed.b]) dirsByNode[ed.b] = [];
      var dx = b.x - a.x;
      var dz = b.z - a.z;
      var l = Math.hypot(dx, dz) || 1;
      dirsByNode[ed.a].push([dx / l, dz / l]);
      dirsByNode[ed.b].push([-dx / l, -dz / l]);
    }

    var portMatrices = [];
    var corners = [
      [0.64, -0.64],
      [-0.64, -0.64],
      [0.64, 0.64],
      [-0.64, 0.64]
    ];

    for (var i = 0; i < nodes.length; i++) {
      var node = nodes[i];
      if (!node || !node.isPort) continue;
      var nDirs = dirsByNode[node.id] || [];
      var bestCorner = corners[0];
      var bestDot = Infinity;
      for (var c = 0; c < corners.length; c++) {
        var cx = corners[c][0];
        var cz = corners[c][1];
        var cl = Math.hypot(cx, cz);
        var nx = cx / cl;
        var nz = cz / cl;
        var maxDot = -1;
        for (var d = 0; d < nDirs.length; d++) {
          var dot = nx * nDirs[d][0] + nz * nDirs[d][1];
          if (dot > maxDot) maxDot = dot;
        }
        if (maxDot < bestDot) {
          bestDot = maxDot;
          bestCorner = corners[c];
        }
      }
      var px = node.x + bestCorner[0] * ts;
      var pz = node.z + bestCorner[1] * ts;
      var py = node.isAirRoute ? 0.65 : 0.24;
      portMatrices.push(makeMatrix(px, py, pz, 0, 0, 0, ws * 0.88, ws * 0.88, ws * 0.88));
    }

    if (portMatrices.length === 0) return;

    // Red & white striped port lighthouse + deep navy harbor pier (1 draw call)
    var dockGeo = new THREE.BoxGeometry(0.76, 0.14, 0.76);
    var bollardGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.22, 8);
    var tier1Geo = new THREE.CylinderGeometry(0.24, 0.28, 0.28, 12);
    var tier2Geo = new THREE.CylinderGeometry(0.20, 0.24, 0.26, 12);
    var tier3Geo = new THREE.CylinderGeometry(0.16, 0.20, 0.26, 12);
    var lampGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.16, 10);
    var capGeo = new THREE.ConeGeometry(0.22, 0.22, 12);

    var portGeo = this._track(mergeColoredGeometries([
      { geo: dockGeo, color: 0x1e3a8a, matrix: makeMatrix(0, 0.07, 0) },
      { geo: bollardGeo, color: 0xf8fafc, matrix: makeMatrix(-0.26, 0.18, 0.26) },
      { geo: tier1Geo, color: 0xf8fafc, matrix: makeMatrix(0, 0.28, 0) },
      { geo: tier2Geo, color: 0xef4444, matrix: makeMatrix(0, 0.55, 0) },
      { geo: tier3Geo, color: 0xf8fafc, matrix: makeMatrix(0, 0.81, 0) },
      { geo: lampGeo, color: 0xfef08a, matrix: makeMatrix(0, 1.02, 0) },
      { geo: capGeo, color: 0xdc2626, matrix: makeMatrix(0, 1.21, 0) }
    ]));

    dockGeo.dispose();
    bollardGeo.dispose();
    tier1Geo.dispose();
    tier2Geo.dispose();
    tier3Geo.dispose();
    lampGeo.dispose();
    capGeo.dispose();

    var portMat = this._track(new THREE.MeshLambertMaterial({ vertexColors: true }));
    var portMesh = new THREE.InstancedMesh(portGeo, portMat, portMatrices.length);
    portMesh.frustumCulled = false;
    for (var pm = 0; pm < portMatrices.length; pm++) {
      portMesh.setMatrixAt(pm, portMatrices[pm]);
    }
    portMesh.instanceMatrix.needsUpdate = true;
    this.worldGroup.add(portMesh);
  };

  // ---------------------------------------------------------------------------
  // Direct Ground-Placed Station Name Plaques (Zero Black Poles, Auto-Fitted Width!)
  // ---------------------------------------------------------------------------
  Renderer3D.prototype._buildStationSigns = function (nodes, edges, landmarks) {
    var THREE = global.THREE;
    landmarks = Array.isArray(landmarks) ? landmarks : [];
    var propNodes = [];
    for (var i = 0; i < nodes.length; i++) {
      if (nodes[i].type === 'property') propNodes.push(nodes[i]);
    }
    if (propNodes.length === 0) return;

    var maxTex = (this.renderer && this.renderer.capabilities && this.renderer.capabilities.maxTextureSize) || 2048;
    var atlasSize = maxTex >= 2048 ? 2048 : 1024;
    var cols = 8;
    var rows = Math.max(8, Math.ceil(propNodes.length / cols));
    var cellW = Math.floor(atlasSize / cols);
    var cellH = Math.floor(atlasSize / rows);

    var canvas = document.createElement('canvas');
    canvas.width = atlasSize;
    canvas.height = atlasSize;
    var ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, atlasSize, atlasSize);

    var edgeSegs = [];
    for (var e = 0; e < edges.length; e++) {
      var ea = this.byId[edges[e].a];
      var eb = this.byId[edges[e].b];
      if (ea && eb) edgeSegs.push([ea.x, ea.z, eb.x, eb.z]);
    }

    var ts = this._tileSize;
    var ws = this._worldScale;
    var signW = 2.40 * ws;
    var signH = 0.82 * ws;

    var count = propNodes.length;
    var offsets = new Float32Array(count * 3);
    var scales = new Float32Array(count * 2);
    var uvRects = new Float32Array(count * 4);
    var monopolies = new Float32Array(count * 4);

    // Candidate offsets near the ground right in front/beside the station tile (NO black poles!)
    var candidates = [
      [0, ts * 0.88],
      [0, -ts * 0.92],
      [-ts * 1.04, ts * 0.28],
      [ts * 1.04, ts * 0.28],
      [-ts * 0.98, -ts * 0.42],
      [ts * 0.98, -ts * 0.42]
    ];
    var placedSignPositions = [];
    var apronPositions = [];
    for (var ai = 0; ai < propNodes.length; ai++) {
      var aid = propNodes[ai].id;
      if (this._houseSlotByNodeId && this._houseSlotByNodeId[aid] == null) continue;
      var aap = this._stationApronById && this._stationApronById[aid];
      if (aap) apronPositions.push({ id: aid, x: aap.x, z: aap.z });
    }

    for (var p = 0; p < count; p++) {
      var node = propNodes[p];
      this._signSlotByNodeId[node.id] = p;

      var bestOx = 0;
      var bestOz = ts * 0.85;
      var bestScore = -Infinity;

      for (var c = 0; c < candidates.length; c++) {
        var cx = node.x + candidates[c][0];
        var cz = node.z + candidates[c][1];
        var score = c === 0 ? 1.2 : (c === 1 ? 0.5 : 0.0);

        for (var nn = 0; nn < nodes.length; nn++) {
          var nd = nodes[nn];
          if (nd.id === node.id) continue;
          var d2 = Math.hypot(nd.x - cx, nd.z - cz);
          if (d2 < 1.55 * ws) score -= (1.55 * ws - d2) * 4.5;
        }
        for (var es = 0; es < edgeSegs.length; es++) {
          var sg = edgeSegs[es];
          var dSq = pointSegmentDistSq(cx, cz, sg[0], sg[1], sg[2], sg[3]);
          if (dSq < 0.72 * ws * ws) score -= (0.85 * ws - Math.sqrt(dSq)) * 3.8;
        }
        for (var ps = 0; ps < placedSignPositions.length; ps++) {
          var sp = placedSignPositions[ps];
          var d3 = Math.hypot(sp.x - cx, sp.z - cz);
          if (d3 < 2.48 * ws) score -= (2.48 * ws - d3) * 5.0;
        }
        for (var lmIdx = 0; lmIdx < landmarks.length; lmIdx++) {
          var lmk = landmarks[lmIdx];
          var d4 = Math.hypot((lmk.x || 0) - cx, (lmk.z || 0) - cz);
          if (d4 < 2.1 * ws) score -= (2.1 * ws - d4) * 3.5;
        }
        for (var apIdx = 0; apIdx < apronPositions.length; apIdx++) {
          var app = apronPositions[apIdx];
          if (Math.abs(app.x - cx) > 1.35 * ws || Math.abs(app.z - cz) > 1.35 * ws) continue;
          var d5 = Math.hypot(app.x - cx, app.z - cz);
          if (d5 < 1.35 * ws) score -= (1.35 * ws - d5) * (app.id === node.id ? 6.5 : 4.5);
        }

        if (score > bestScore) {
          bestScore = score;
          bestOx = candidates[c][0];
          bestOz = candidates[c][1];
        }
      }

      var sx = node.x + bestOx;
      var sz = node.z + bestOz;
      var sy = 0.36;
      placedSignPositions.push({ x: sx, z: sz });

      offsets[p * 3] = sx;
      offsets[p * 3 + 1] = sy;
      offsets[p * 3 + 2] = sz;
      scales[p * 2] = 1.0;
      scales[p * 2 + 1] = 1.0;

      // Draw character-fitted crisp plaque inside atlas cell (transparent outside fitted rect)
      var colIdx = p % cols;
      var rowIdx = Math.floor(p / cols);
      var px = colIdx * cellW;
      var py = rowIdx * cellH;
      var pad = 4;
      var innerW = cellW - pad * 2;
      var innerH = cellH - pad * 2;

      var label = (global.Momo && global.Momo.Util && typeof global.Momo.Util.formatNodeName === 'function')
        ? global.Momo.Util.formatNodeName(node, node.id)
        : (node.name || node.id);
      var fontSize = Math.round(innerH * 0.62);
      var maxTextW = innerW - 30;
      while (fontSize > 13) {
        ctx.font = '900 ' + fontSize + 'px "Hiragino Maru Gothic ProN", "Yu Gothic UI", "Meiryo", sans-serif';
        if (ctx.measureText(label).width <= maxTextW) break;
        fontSize -= 2;
      }
      var textW = ctx.measureText(label).width;
      var borderW = Math.max(2, Math.round(innerH * 0.05));
      var fitW = Math.min(innerW, Math.max(Math.round(innerH * 1.32), Math.round(textW + borderW * 4 + 26)));
      var boxX = px + Math.round((cellW - fitW) * 0.5);
      var boxY = py + pad;
      var rad = Math.min(10, Math.round(innerH * 0.24));

      // Soft drop shadow + clean Switch rounded white pill (no heavy black outline!)
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(boxX + rad, boxY + 2);
      ctx.lineTo(boxX + fitW - rad, boxY + 2);
      ctx.quadraticCurveTo(boxX + fitW, boxY + 2, boxX + fitW, boxY + 2 + rad);
      ctx.lineTo(boxX + fitW, boxY + innerH - rad);
      ctx.quadraticCurveTo(boxX + fitW, boxY + innerH, boxX + fitW - rad, boxY + innerH);
      ctx.lineTo(boxX + rad, boxY + innerH);
      ctx.quadraticCurveTo(boxX, boxY + innerH, boxX, boxY + innerH - rad);
      ctx.lineTo(boxX, boxY + 2 + rad);
      ctx.quadraticCurveTo(boxX, boxY + 2, boxX + rad, boxY + 2);
      ctx.closePath();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(boxX + rad, boxY);
      ctx.lineTo(boxX + fitW - rad, boxY);
      ctx.quadraticCurveTo(boxX + fitW, boxY, boxX + fitW, boxY + rad);
      ctx.lineTo(boxX + fitW, boxY + innerH - 3 - rad);
      ctx.quadraticCurveTo(boxX + fitW, boxY + innerH - 3, boxX + fitW - rad, boxY + innerH - 3);
      ctx.lineTo(boxX + rad, boxY + innerH - 3);
      ctx.quadraticCurveTo(boxX, boxY + innerH - 3, boxX, boxY + innerH - 3 - rad);
      ctx.lineTo(boxX, boxY + rad);
      ctx.quadraticCurveTo(boxX, boxY, boxX + rad, boxY);
      ctx.closePath();
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = '#46566b';
      ctx.lineWidth = borderW;
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, px + cellW * 0.5, boxY + (innerH - 3) * 0.53);

      var u0 = (px + pad) / atlasSize;
      var uW = innerW / atlasSize;
      var vBottom = 1.0 - (py + pad + innerH) / atlasSize;
      var vH = innerH / atlasSize;

      uvRects[p * 4] = u0;
      uvRects[p * 4 + 1] = vBottom;
      uvRects[p * 4 + 2] = uW;
      uvRects[p * 4 + 3] = vH;
    }

    var atlasTex = this._track(new THREE.CanvasTexture(canvas));
    atlasTex.minFilter = THREE.LinearFilter;
    atlasTex.magFilter = THREE.LinearFilter;
    atlasTex.generateMipmaps = false;
    atlasTex.needsUpdate = true;

    var basePlane = new THREE.PlaneGeometry(signW, signH);
    basePlane.translate(0, signH * 0.5, 0);

    var instGeo = this._track(new THREE.InstancedBufferGeometry());
    instGeo.index = basePlane.index;
    instGeo.attributes.position = basePlane.attributes.position;
    instGeo.attributes.uv = basePlane.attributes.uv;
    instGeo.instanceCount = count;

    instGeo.setAttribute('aOffset', new THREE.InstancedBufferAttribute(offsets, 3));
    instGeo.setAttribute('aScale', new THREE.InstancedBufferAttribute(scales, 2));
    instGeo.setAttribute('aUvRect', new THREE.InstancedBufferAttribute(uvRects, 4));
    this._signMonopolyAttr = new THREE.InstancedBufferAttribute(monopolies, 4);
    instGeo.setAttribute('aMonopoly', this._signMonopolyAttr);

    // Tilted toward the 52 deg diorama camera (-0.82 rad around X) resting cleanly on the board!
    var signMat = this._track(new THREE.ShaderMaterial({
      uniforms: {
        uAtlas: { value: atlasTex }
      },
      vertexShader: [
        'attribute vec3 aOffset;',
        'attribute vec2 aScale;',
        'attribute vec4 aUvRect;',
        'attribute vec4 aMonopoly;',
        'varying vec2 vAtlasUv;',
        'varying vec4 vMonopoly;',
        'void main() {',
        '  vec3 p = vec3(position.x * aScale.x, position.y * aScale.y, position.z);',
        '  float c = 0.68222;',
        '  float s = -0.73115;',
        '  vec3 tilted = vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c);',
        '  vec3 worldPos = aOffset + tilted;',
        '  vAtlasUv = vec2(aUvRect.x + uv.x * aUvRect.z, aUvRect.y + uv.y * aUvRect.w);',
        '  vMonopoly = aMonopoly;',
        '  gl_Position = projectionMatrix * modelViewMatrix * vec4(worldPos, 1.0);',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform sampler2D uAtlas;',
        'varying vec2 vAtlasUv;',
        'varying vec4 vMonopoly;',
        'void main() {',
        '  vec4 tex = texture2D(uAtlas, vAtlasUv);',
        '  if (tex.a < 0.25) discard;',
        '  if (vMonopoly.a >= 0.5) {',
        '    float lum = dot(tex.rgb, vec3(0.299, 0.587, 0.114));',
        '    float ink = 1.0 - smoothstep(0.20, 0.74, lum);',
        '    vec3 filled = mix(vMonopoly.rgb, vec3(1.0), ink);',
        '    gl_FragColor = vec4(filled, 1.0);',
        '    return;',
        '  }',
        '  gl_FragColor = vec4(tex.rgb, 1.0);',
        '}'
      ].join('\n'),
      side: THREE.DoubleSide
    }));

    var signMesh = new THREE.Mesh(instGeo, signMat);
    signMesh.frustumCulled = false;
    this.worldGroup.add(signMesh);
    this._signMesh = signMesh;
    this._signPositions = placedSignPositions;
  };

  // ---------------------------------------------------------------------------
  // Regional Landmarks (Merged vertex-colored geometries -> 2 draw calls total!)
  // ---------------------------------------------------------------------------
  Renderer3D.prototype._buildLandmarks = function (landmarks) {
    if (!landmarks || landmarks.length === 0) return;
    var THREE = global.THREE;

    var matteParts = [];
    var glassParts = [];

    var boxGeo = new THREE.BoxGeometry(1, 1, 1);
    var cylGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
    var coneGeo = new THREE.ConeGeometry(0.5, 1, 10);
    var sphereGeo = new THREE.SphereGeometry(0.5, 10, 8);
    var torusGeo = new THREE.TorusGeometry(0.5, 0.12, 8, 16);
    var fujiGeo = null;

    function addMatte(geo, color, x, y, z, rx, ry, rz, sx, sy, sz) {
      matteParts.push({ geo: geo, color: color, matrix: makeMatrix(x, y, z, rx, ry, rz, sx, sy, sz) });
    }
    function addGlass(geo, color, x, y, z, rx, ry, rz, sx, sy, sz) {
      glassParts.push({ geo: geo, color: color, matrix: makeMatrix(x, y, z, rx, ry, rz, sx, sy, sz) });
    }

    for (var i = 0; i < landmarks.length; i++) {
      var lm = landmarks[i];
      var id = String(lm.id || '').toLowerCase();
      var type = String(lm.type || id).toLowerCase();
      var x = lm.x || 0;
      var z = lm.z || 0;
      var s = (lm.scale || 1.0) * this._worldScale * 0.84;

      if (type.indexOf('skytree') >= 0) {
        addMatte(cylGeo, 0xe2e8f0, x, 1.5 * s, z, 0, 0, 0, 0.72 * s, 3.0 * s, 0.72 * s);
        addGlass(cylGeo, 0x38bdf8, x, 2.2 * s, z, 0, 0, 0, 0.92 * s, 0.25 * s, 0.92 * s);
        addGlass(cylGeo, 0x38bdf8, x, 3.15 * s, z, 0, 0, 0, 0.62 * s, 0.22 * s, 0.62 * s);
        addMatte(coneGeo, 0xf8fafc, x, 3.9 * s, z, 0, 0, 0, 0.34 * s, 1.5 * s, 0.34 * s);
        addMatte(cylGeo, 0xef4444, x, 4.7 * s, z, 0, 0, 0, 0.08 * s, 0.6 * s, 0.08 * s);
      } else if (type.indexOf('shinjuku') >= 0 || type.indexOf('twin') >= 0) {
        // Stepped Shinjuku Metropolitan Twin Towers with podium, window bands & twin crowns
        addMatte(boxGeo, 0xcbd5e1, x, 0.22 * s, z, 0, 0, 0, 1.48 * s, 0.44 * s, 0.76 * s);
        addGlass(boxGeo, 0x648bb5, x - 0.36 * s, 1.42 * s, z, 0, 0, 0, 0.56 * s, 2.5 * s, 0.56 * s);
        addGlass(boxGeo, 0x769ec9, x + 0.36 * s, 1.62 * s, z, 0, 0, 0, 0.56 * s, 2.9 * s, 0.56 * s);
        for (var sb = 0; sb < 4; sb++) {
          addMatte(boxGeo, 0xe2e8f0, x - 0.36 * s, (0.78 + sb * 0.52) * s, z, 0, 0, 0, 0.59 * s, 0.08 * s, 0.59 * s);
          addMatte(boxGeo, 0xe2e8f0, x + 0.36 * s, (0.88 + sb * 0.56) * s, z, 0, 0, 0, 0.59 * s, 0.08 * s, 0.59 * s);
        }
        addMatte(boxGeo, 0xdbeafe, x - 0.36 * s, 2.78 * s, z, 0, 0, 0, 0.44 * s, 0.28 * s, 0.44 * s);
        addMatte(boxGeo, 0xdbeafe, x + 0.36 * s, 3.18 * s, z, 0, 0, 0, 0.44 * s, 0.28 * s, 0.44 * s);
        addMatte(cylGeo, 0x94a3b8, x + 0.36 * s, 3.48 * s, z, 0, 0, 0, 0.06 * s, 0.40 * s, 0.06 * s);
      } else if (type.indexOf('tokyo_tower') >= 0 || type.indexOf('tsutenkaku') >= 0 || type.indexOf('kobe_tower') >= 0) {
        // Multi-part Tokyo Tower: FootTown base, 4-leg red/white tapered steel frame, main + top decks & spire
        addMatte(boxGeo, 0xe2e8f0, x, 0.20 * s, z, 0, 0, 0, 1.24 * s, 0.36 * s, 1.24 * s);
        addMatte(coneGeo, 0xef4444, x, 0.85 * s, z, 0, Math.PI / 4, 0, 1.18 * s, 1.10 * s, 1.18 * s);
        addMatte(coneGeo, 0xf8fafc, x, 1.48 * s, z, 0, Math.PI / 4, 0, 0.82 * s, 0.65 * s, 0.82 * s);
        addMatte(coneGeo, 0xef4444, x, 2.08 * s, z, 0, Math.PI / 4, 0, 0.56 * s, 0.72 * s, 0.56 * s);
        addMatte(boxGeo, 0xffffff, x, 1.32 * s, z, 0, 0, 0, 0.76 * s, 0.28 * s, 0.76 * s);
        addGlass(boxGeo, 0x38bdf8, x, 1.32 * s, z, 0, 0, 0, 0.80 * s, 0.14 * s, 0.80 * s);
        addMatte(boxGeo, 0xffffff, x, 2.24 * s, z, 0, 0, 0, 0.46 * s, 0.22 * s, 0.46 * s);
        addGlass(boxGeo, 0x38bdf8, x, 2.24 * s, z, 0, 0, 0, 0.49 * s, 0.11 * s, 0.49 * s);
        addMatte(cylGeo, 0xef4444, x, 2.86 * s, z, 0, 0, 0, 0.14 * s, 0.85 * s, 0.14 * s);
        addMatte(cylGeo, 0xf8fafc, x, 3.45 * s, z, 0, 0, 0, 0.06 * s, 0.55 * s, 0.06 * s);
      } else if (type.indexOf('yokohama_tower') >= 0 || type.indexOf('fukuoka_tower') >= 0) {
        // Multi-part Yokohama Landmark / Fukuoka Tower: stepped podium, chamfered tiered skyscraper, glowing sky-deck & spire
        addMatte(boxGeo, 0xe2e8f0, x, 0.24 * s, z, 0, 0, 0, 1.36 * s, 0.44 * s, 1.36 * s);
        addGlass(boxGeo, 0x60a5fa, x, 1.05 * s, z, 0, 0, 0, 0.96 * s, 1.25 * s, 0.96 * s);
        addMatte(boxGeo, 0xf1f5f9, x, 1.68 * s, z, 0, 0, 0, 1.02 * s, 0.12 * s, 1.02 * s);
        addGlass(boxGeo, 0x38bdf8, x, 2.22 * s, z, 0, 0, 0, 0.72 * s, 1.02 * s, 0.72 * s);
        addMatte(boxGeo, 0xf8fafc, x, 2.78 * s, z, 0, 0, 0, 0.78 * s, 0.14 * s, 0.78 * s);
        addGlass(boxGeo, 0xfef08a, x, 2.94 * s, z, 0, 0, 0, 0.54 * s, 0.22 * s, 0.54 * s);
        addMatte(cylGeo, 0xcbd5e1, x, 3.32 * s, z, 0, 0, 0, 0.08 * s, 0.62 * s, 0.08 * s);
      } else if (type.indexOf('pagoda') >= 0) {
        for (var pg = 0; pg < 4; pg++) {
          var pw = (1.15 - pg * 0.16) * s;
          addMatte(boxGeo, 0x78350f, x, (0.35 + pg * 0.48) * s, z, 0, 0, 0, pw * 0.65, 0.32 * s, pw * 0.65);
          addMatte(coneGeo, 0x1e293b, x, (0.58 + pg * 0.48) * s, z, 0, Math.PI / 4, 0, pw, 0.24 * s, pw);
        }
        addMatte(cylGeo, 0xfacc15, x, 2.5 * s, z, 0, 0, 0, 0.08 * s, 0.65 * s, 0.08 * s);
      } else if (type.indexOf('shuri') >= 0) {
        addMatte(boxGeo, 0x94a3b8, x, 0.24 * s, z, 0, 0, 0, 1.5 * s, 0.4 * s, 1.1 * s);
        addMatte(boxGeo, 0xdc2626, x, 0.72 * s, z, 0, 0, 0, 1.2 * s, 0.56 * s, 0.85 * s);
        addMatte(coneGeo, 0xb91c1c, x, 1.18 * s, z, 0, Math.PI / 4, 0, 1.45 * s, 0.42 * s, 1.05 * s);
      } else if (type.indexOf('windmill') >= 0) {
        addMatte(cylGeo, 0x9a3412, x, 0.75 * s, z, 0, 0, 0, 0.65 * s, 1.4 * s, 0.65 * s);
        addMatte(coneGeo, 0x1e293b, x, 1.62 * s, z, 0, 0, 0, 0.75 * s, 0.45 * s, 0.75 * s);
        addMatte(boxGeo, 0xf8fafc, x, 1.25 * s, z + 0.38 * s, 0, 0, 0.78, 1.45 * s, 0.14 * s, 0.06 * s);
        addMatte(boxGeo, 0xf8fafc, x, 1.25 * s, z + 0.38 * s, 0, 0, -0.78, 1.45 * s, 0.14 * s, 0.06 * s);
      } else if (type.indexOf('drift_ice') >= 0) {
        addGlass(boxGeo, 0xe0f2fe, x, 0.18 * s, z, 0, 0.3, 0, 1.4 * s, 0.32 * s, 1.1 * s);
        addGlass(coneGeo, 0xffffff, x - 0.25 * s, 0.52 * s, z, 0, 0.2, 0, 0.85 * s, 0.65 * s, 0.85 * s);
        addGlass(coneGeo, 0xbae6fd, x + 0.35 * s, 0.44 * s, z + 0.2 * s, 0, 0.6, 0, 0.7 * s, 0.5 * s, 0.7 * s);
      } else if (type.indexOf('hakodate_star') >= 0) {
        addMatte(cylGeo, 0x22c55e, x, 0.20 * s, z, 0, 0, 0, 1.55 * s, 0.26 * s, 1.55 * s);
        addMatte(boxGeo, 0xf8fafc, x, 0.46 * s, z, 0, 0, 0, 0.55 * s, 0.32 * s, 0.55 * s);
        addMatte(cylGeo, 0xe2e8f0, x + 0.45 * s, 0.85 * s, z, 0, 0, 0, 0.22 * s, 1.5 * s, 0.22 * s);
      } else if (type.indexOf('dunes') >= 0) {
        addMatte(sphereGeo, 0xfbbf24, x - 0.35 * s, 0.25 * s, z, 0, 0, 0, 1.5 * s, 0.62 * s, 1.2 * s);
        addMatte(sphereGeo, 0xf59e0b, x + 0.45 * s, 0.20 * s, z + 0.2 * s, 0, 0, 0, 1.2 * s, 0.5 * s, 1.0 * s);
      } else if (type.indexOf('penguin') >= 0) {
        addMatte(sphereGeo, 0x1e293b, x, 0.55 * s, z, 0, 0, 0, 0.68 * s, 0.95 * s, 0.65 * s);
        addMatte(sphereGeo, 0xffffff, x, 0.52 * s, z + 0.14 * s, 0, 0, 0, 0.52 * s, 0.75 * s, 0.48 * s);
        addMatte(coneGeo, 0xf97316, x, 0.92 * s, z + 0.36 * s, Math.PI / 2, 0, 0, 0.18 * s, 0.28 * s, 0.18 * s);
      } else if (type.indexOf('crane') >= 0) {
        addMatte(sphereGeo, 0xffffff, x, 0.62 * s, z, 0, 0, 0, 0.55 * s, 0.75 * s, 0.75 * s);
        addMatte(cylGeo, 0xffffff, x, 1.05 * s, z + 0.2 * s, 0.2, 0, 0, 0.14 * s, 0.65 * s, 0.14 * s);
        addMatte(sphereGeo, 0xdc2626, x, 1.38 * s, z + 0.26 * s, 0, 0, 0, 0.2 * s, 0.18 * s, 0.2 * s);
      } else if (type.indexOf('statue') >= 0) {
        addMatte(boxGeo, 0x64748b, x, 0.28 * s, z, 0, 0, 0, 0.95 * s, 0.48 * s, 0.95 * s);
        addMatte(cylGeo, 0x1e293b, x, 0.92 * s, z, 0, 0, 0, 0.44 * s, 0.85 * s, 0.44 * s);
        addMatte(sphereGeo, 0x334155, x, 1.44 * s, z, 0, 0, 0, 0.34 * s, 0.34 * s, 0.34 * s);
      } else if (type.indexOf('matsushima') >= 0) {
        addMatte(coneGeo, 0x4b7a53, x - 0.5 * s, 0.25 * s, z, 0, 0, 0, 0.7 * s, 0.55 * s, 0.7 * s);
        addMatte(coneGeo, 0x22c55e, x + 0.45 * s, 0.32 * s, z + 0.25 * s, 0, 0, 0, 0.85 * s, 0.7 * s, 0.85 * s);
        addMatte(coneGeo, 0x16a34a, x, 0.28 * s, z - 0.45 * s, 0, 0, 0, 0.65 * s, 0.5 * s, 0.65 * s);
      } else if (type.indexOf('dome') >= 0) {
        // Tokyo Dome: stadium ring base, ribbed pillowy white air-dome roof, crossed roof ribs & blue fascia ring
        addMatte(cylGeo, 0xcbd5e1, x, 0.32 * s, z, 0, 0, 0, 1.92 * s, 0.56 * s, 1.92 * s);
        addMatte(sphereGeo, 0xffffff, x, 0.64 * s, z, 0, 0, 0, 1.80 * s, 0.88 * s, 1.80 * s);
        addMatte(torusGeo, 0x2563eb, x, 0.60 * s, z, Math.PI / 2, 0, 0, 1.82 * s, 1.82 * s, 0.48 * s);
        addMatte(torusGeo, 0xdbeafe, x, 0.66 * s, z, 0, 0, 0, 1.72 * s, 0.84 * s, 0.22 * s);
        addMatte(torusGeo, 0xdbeafe, x, 0.66 * s, z, 0, Math.PI / 2, 0, 1.72 * s, 0.84 * s, 0.22 * s);
        addGlass(boxGeo, 0x38bdf8, x, 0.30 * s, z + 0.94 * s, 0, 0, 0, 0.56 * s, 0.32 * s, 0.14 * s);
      } else if (type.indexOf('stadium') >= 0) {
        addMatte(cylGeo, 0xd6b078, x, 0.32 * s, z, 0, 0, 0, 1.9 * s, 0.5 * s, 1.45 * s);
        addMatte(torusGeo, 0xf8fafc, x, 0.58 * s, z, Math.PI / 2, 0, 0, 1.75 * s, 1.35 * s, 0.7 * s);
        addMatte(boxGeo, 0x22c55e, x, 0.36 * s, z, 0, 0, 0, 1.05 * s, 0.48 * s, 0.72 * s);
      } else if (type.indexOf('kaminarimon') >= 0 || type.indexOf('gate') >= 0 || type.indexOf('torii') >= 0) {
        addMatte(cylGeo, 0xdc2626, x - 0.52 * s, 0.68 * s, z, 0, 0, 0, 0.16 * s, 1.25 * s, 0.16 * s);
        addMatte(cylGeo, 0xdc2626, x + 0.52 * s, 0.68 * s, z, 0, 0, 0, 0.16 * s, 1.25 * s, 0.16 * s);
        addMatte(boxGeo, 0x1e293b, x, 1.35 * s, z, 0, 0, 0, 1.55 * s, 0.22 * s, 0.44 * s);
        addMatte(boxGeo, 0xdc2626, x, 1.22 * s, z, 0, 0, 0, 1.35 * s, 0.14 * s, 0.32 * s);
        if (type.indexOf('kaminarimon') >= 0) {
          addMatte(sphereGeo, 0xef4444, x, 0.88 * s, z, 0, 0, 0, 0.42 * s, 0.54 * s, 0.42 * s);
        }
      } else if (type.indexOf('fuji') >= 0) {
        var fs = Math.max(s * 1.22, 2.4);
        if (!fujiGeo) fujiGeo = createFujiGeometry();
        matteParts.push({
          geo: fujiGeo,
          vertexColors: true,
          matrix: makeMatrix(x, 0, z, 0, 0, 0, fs, fs, fs)
        });
      } else if (type.indexOf('volcano') >= 0 || type.indexOf('sakurajima') >= 0 || type.indexOf('aso') >= 0) {
        addMatte(coneGeo, 0x4b4453, x, 0.95 * s, z, 0, 0, 0, 2.5 * s, 1.9 * s, 2.5 * s);
        addMatte(sphereGeo, 0xf97316, x, 1.85 * s, z, 0, 0, 0, 0.48 * s, 0.28 * s, 0.48 * s);
        addMatte(sphereGeo, 0xd1d5db, x + 0.15 * s, 2.35 * s, z, 0, 0, 0, 0.55 * s, 0.45 * s, 0.55 * s);
      } else if (type.indexOf('panda') >= 0) {
        addMatte(sphereGeo, 0xffffff, x, 0.52 * s, z, 0, 0, 0, 0.85 * s, 0.78 * s, 0.82 * s);
        addMatte(sphereGeo, 0xffffff, x, 1.05 * s, z, 0, 0, 0, 0.72 * s, 0.65 * s, 0.68 * s);
        addMatte(sphereGeo, 0x18181b, x - 0.28 * s, 1.36 * s, z, 0, 0, 0, 0.26 * s, 0.26 * s, 0.26 * s);
        addMatte(sphereGeo, 0x18181b, x + 0.28 * s, 1.36 * s, z, 0, 0, 0, 0.26 * s, 0.26 * s, 0.26 * s);
        addMatte(sphereGeo, 0x18181b, x - 0.15 * s, 1.08 * s, z + 0.28 * s, 0, 0, 0, 0.18 * s, 0.22 * s, 0.14 * s);
        addMatte(sphereGeo, 0x18181b, x + 0.15 * s, 1.08 * s, z + 0.28 * s, 0, 0, 0, 0.18 * s, 0.22 * s, 0.14 * s);
        addMatte(sphereGeo, 0x18181b, x - 0.42 * s, 0.55 * s, z + 0.1 * s, 0, 0, 0, 0.28 * s, 0.36 * s, 0.28 * s);
        addMatte(sphereGeo, 0x18181b, x + 0.42 * s, 0.55 * s, z + 0.1 * s, 0, 0, 0, 0.28 * s, 0.36 * s, 0.28 * s);
      } else if (type.indexOf('grape') >= 0 || type.indexOf('fruit') >= 0) {
        var gp = [
          [0, 0.45, 0], [-0.24, 0.72, 0.1], [0.24, 0.72, 0.1], [0, 0.72, -0.2],
          [-0.26, 1.0, -0.05], [0.26, 1.0, -0.05], [0, 1.02, 0.22]
        ];
        for (var g = 0; g < gp.length; g++) {
          addGlass(sphereGeo, 0x7e22ce, x + gp[g][0] * s, gp[g][1] * s, z + gp[g][2] * s, 0, 0, 0, 0.36 * s, 0.36 * s, 0.36 * s);
        }
        addMatte(boxGeo, 0x22c55e, x, 1.28 * s, z, 0, 0.4, 0, 0.55 * s, 0.1 * s, 0.42 * s);
      } else if (type.indexOf('castle') >= 0) {
        addMatte(boxGeo, 0x7c8594, x, 0.32 * s, z, 0, 0, 0, 1.45 * s, 0.55 * s, 1.45 * s);
        addMatte(boxGeo, 0xf8fafc, x, 0.76 * s, z, 0, 0, 0, 1.02 * s, 0.44 * s, 1.02 * s);
        addMatte(boxGeo, 0x1e293b, x, 1.0 * s, z, 0, 0, 0, 1.24 * s, 0.16 * s, 1.24 * s);
        addMatte(boxGeo, 0xf8fafc, x, 1.28 * s, z, 0, 0, 0, 0.68 * s, 0.42 * s, 0.68 * s);
        addMatte(coneGeo, 0x1e293b, x, 1.66 * s, z, 0, Math.PI / 4, 0, 0.98 * s, 0.42 * s, 0.98 * s);
        addGlass(boxGeo, 0xfacc15, x, 1.92 * s, z, 0, 0, 0, 0.24 * s, 0.16 * s, 0.12 * s);
      } else if (type.indexOf('clock') >= 0) {
        addMatte(boxGeo, 0xfefefe, x, 0.48 * s, z, 0, 0, 0, 1.15 * s, 0.85 * s, 0.95 * s);
        addMatte(boxGeo, 0xdc2626, x, 0.98 * s, z, 0, 0, 0, 1.28 * s, 0.22 * s, 1.08 * s);
        addMatte(boxGeo, 0xfefefe, x, 1.38 * s, z, 0, 0, 0, 0.5 * s, 0.65 * s, 0.5 * s);
        addMatte(coneGeo, 0xdc2626, x, 1.88 * s, z, 0, Math.PI / 4, 0, 0.66 * s, 0.45 * s, 0.66 * s);
        addMatte(cylGeo, 0xfacc15, x, 1.48 * s, z + 0.25 * s, Math.PI / 2, 0, 0, 0.28 * s, 0.06 * s, 0.28 * s);
      } else if (type.indexOf('shisa') >= 0) {
        addMatte(boxGeo, 0x94a3b8, x, 0.22 * s, z, 0, 0, 0, 1.2 * s, 0.34 * s, 0.7 * s);
        addMatte(sphereGeo, 0xd97706, x - 0.32 * s, 0.62 * s, z, 0, 0, 0, 0.52 * s, 0.56 * s, 0.52 * s);
        addMatte(sphereGeo, 0xea580c, x + 0.32 * s, 0.62 * s, z, 0, 0, 0, 0.52 * s, 0.56 * s, 0.52 * s);
      } else if (type.indexOf('shirakawago') >= 0) {
        // Iconic steep thatched Gassho-zukuri farmhouses (pair)
        for (var sh = -1; sh <= 1; sh += 2) {
          var sxOff = sh * 0.48 * s;
          var szOff = sh * 0.22 * s;
          addMatte(boxGeo, 0x78350f, x + sxOff, 0.22 * s, z + szOff, 0, 0.2, 0, 0.62 * s, 0.36 * s, 0.78 * s);
          addMatte(boxGeo, 0xfef3c7, x + sxOff, 0.22 * s, z + szOff + 0.38 * s, 0, 0.2, 0, 0.36 * s, 0.22 * s, 0.06 * s);
          addMatte(coneGeo, 0x92623a, x + sxOff, 0.78 * s, z + szOff, 0, Math.PI / 4 + 0.2, 0, 0.96 * s, 0.92 * s, 1.05 * s);
          addMatte(boxGeo, 0x5c3a21, x + sxOff, 1.22 * s, z + szOff, 0, 0.2, 0, 0.12 * s, 0.08 * s, 0.62 * s);
        }
      } else if (type.indexOf('nebuta') >= 0) {
        // Glowing Aomori Nebuta festival float (red/gold warrior lantern on wheeled cart)
        addMatte(boxGeo, 0x1e293b, x, 0.22 * s, z, 0, 0, 0, 1.35 * s, 0.30 * s, 1.05 * s);
        addGlass(sphereGeo, 0xfef08a, x, 0.85 * s, z, 0, 0, 0, 1.15 * s, 0.92 * s, 0.95 * s);
        addGlass(sphereGeo, 0xef4444, x, 1.05 * s, z + 0.26 * s, 0, 0, 0, 0.62 * s, 0.52 * s, 0.42 * s);
        addGlass(coneGeo, 0xf97316, x - 0.52 * s, 1.32 * s, z, 0, 0, 0.45, 0.32 * s, 0.65 * s, 0.32 * s);
        addGlass(coneGeo, 0xf97316, x + 0.52 * s, 1.32 * s, z, 0, 0, -0.45, 0.32 * s, 0.65 * s, 0.32 * s);
      } else if (type.indexOf('sado_mine') >= 0 || type.indexOf('mine') >= 0) {
        // Split mountain of Sado Gold Mine (Doyu-no-Wareto) + golden koban glitter
        addMatte(coneGeo, 0x57534e, x - 0.45 * s, 0.72 * s, z, 0, 0, 0.14, 1.15 * s, 1.45 * s, 1.15 * s);
        addMatte(coneGeo, 0x44403c, x + 0.45 * s, 0.72 * s, z, 0, 0, -0.14, 1.15 * s, 1.45 * s, 1.15 * s);
        addGlass(boxGeo, 0xfacc15, x, 0.26 * s, z + 0.36 * s, 0, 0.2, 0, 0.46 * s, 0.26 * s, 0.32 * s);
        addGlass(sphereGeo, 0xfde047, x, 0.48 * s, z + 0.36 * s, 0, 0, 0, 0.32 * s, 0.22 * s, 0.28 * s);
      } else if (type.indexOf('garden') >= 0 || type.indexOf('kenrokuen') >= 0) {
        // Kenrokuen Kotoji stone lantern + serene pond + pine bough
        addGlass(cylGeo, 0x38bdf8, x, 0.08 * s, z, 0, 0, 0, 1.65 * s, 0.10 * s, 1.35 * s);
        addMatte(cylGeo, 0x94a3b8, x - 0.16 * s, 0.44 * s, z, 0, 0, 0.24, 0.14 * s, 0.75 * s, 0.14 * s);
        addMatte(cylGeo, 0x94a3b8, x + 0.16 * s, 0.44 * s, z, 0, 0, -0.24, 0.14 * s, 0.75 * s, 0.14 * s);
        addGlass(boxGeo, 0xfef08a, x, 0.86 * s, z, 0, 0, 0, 0.32 * s, 0.24 * s, 0.32 * s);
        addMatte(coneGeo, 0x64748b, x, 1.12 * s, z, 0, Math.PI / 4, 0, 0.72 * s, 0.32 * s, 0.72 * s);
        addMatte(sphereGeo, 0x15803d, x - 0.58 * s, 0.65 * s, z - 0.2 * s, 0, 0, 0, 0.65 * s, 0.42 * s, 0.65 * s);
      } else if (type.indexOf('plum') >= 0) {
        // Mito Kairakuen crimson & pink plum grove + pavilion
        addMatte(boxGeo, 0x78350f, x, 0.34 * s, z, 0, 0, 0, 0.75 * s, 0.46 * s, 0.65 * s);
        addMatte(coneGeo, 0x1e293b, x, 0.74 * s, z, 0, Math.PI / 4, 0, 1.05 * s, 0.38 * s, 0.95 * s);
        addMatte(sphereGeo, 0xf43f5e, x - 0.58 * s, 0.45 * s, z + 0.28 * s, 0, 0, 0, 0.62 * s, 0.52 * s, 0.62 * s);
        addMatte(sphereGeo, 0xfb7185, x + 0.58 * s, 0.48 * s, z - 0.18 * s, 0, 0, 0, 0.65 * s, 0.54 * s, 0.65 * s);
      } else if (type.indexOf('shrine') >= 0) {
        // Grand Japanese Shrine (Nikko gold-trimmed / Ise cypress / Izumo shimenawa rope)
        var isNikko = type.indexOf('nikko') >= 0;
        var isIzumo = type.indexOf('izumo') >= 0;
        addMatte(boxGeo, isNikko ? 0xf8fafc : 0xd6b88d, x, 0.42 * s, z, 0, 0, 0, 1.25 * s, 0.64 * s, 0.95 * s);
        addMatte(coneGeo, isNikko ? 0x1e293b : 0x5c3a21, x, 1.02 * s, z, 0, Math.PI / 4, 0, 1.58 * s, 0.58 * s, 1.28 * s);
        if (isNikko) {
          addGlass(boxGeo, 0xfacc15, x, 0.72 * s, z + 0.48 * s, 0, 0, 0, 0.95 * s, 0.20 * s, 0.10 * s);
          addGlass(boxGeo, 0xfacc15, x, 1.32 * s, z, 0, 0, 0, 0.85 * s, 0.14 * s, 0.18 * s);
        } else if (isIzumo) {
          // Iconic giant braided Shimenawa rope across front
          addMatte(cylGeo, 0xeab308, x, 0.58 * s, z + 0.52 * s, 0, 0, Math.PI / 2, 0.24 * s, 1.15 * s, 0.24 * s);
        } else {
          // Ise Shrine chigi crossed roof finials
          addGlass(boxGeo, 0xfacc15, x - 0.36 * s, 1.38 * s, z, 0, 0, 0.48, 0.10 * s, 0.52 * s, 0.10 * s);
          addGlass(boxGeo, 0xfacc15, x + 0.36 * s, 1.38 * s, z, 0, 0, -0.48, 0.10 * s, 0.52 * s, 0.10 * s);
        }
      } else if (type.indexOf('onsen') >= 0 || type.indexOf('monkey') >= 0) {
        if (type.indexOf('dogo') >= 0) {
          // Historic 3-story wooden Dogo Onsen Honkan with red lantern & heron spire
          addMatte(boxGeo, 0x92400e, x, 0.44 * s, z, 0, 0, 0, 1.32 * s, 0.68 * s, 0.96 * s);
          addMatte(boxGeo, 0x1e293b, x, 0.84 * s, z, 0, 0, 0, 1.48 * s, 0.14 * s, 1.12 * s);
          addMatte(boxGeo, 0xfef3c7, x, 1.12 * s, z, 0, 0, 0, 0.66 * s, 0.44 * s, 0.62 * s);
          addMatte(coneGeo, 0x1e293b, x, 1.48 * s, z, 0, Math.PI / 4, 0, 0.96 * s, 0.34 * s, 0.92 * s);
          addGlass(sphereGeo, 0xef4444, x, 1.14 * s, z + 0.32 * s, 0, 0, 0, 0.20 * s, 0.22 * s, 0.12 * s);
        } else if (type.indexOf('beppu') >= 0) {
          // Steaming crimson/cobalt Beppu Hell hot spring + rising white steam puffs
          addGlass(cylGeo, 0xef4444, x, 0.14 * s, z, 0, 0, 0, 1.55 * s, 0.20 * s, 1.55 * s);
          addMatte(torusGeo, 0x78716c, x, 0.22 * s, z, Math.PI / 2, 0, 0, 1.55 * s, 1.55 * s, 0.9 * s);
          addMatte(sphereGeo, 0xf8fafc, x - 0.22 * s, 0.72 * s, z, 0, 0, 0, 0.48 * s, 0.42 * s, 0.48 * s);
          addMatte(sphereGeo, 0xffffff, x + 0.20 * s, 1.12 * s, z - 0.1 * s, 0, 0, 0, 0.56 * s, 0.48 * s, 0.56 * s);
        } else {
          addGlass(cylGeo, 0x38bdf8, x, 0.14 * s, z, 0, 0, 0, 1.45 * s, 0.2 * s, 1.45 * s);
          addMatte(torusGeo, 0x78716c, x, 0.22 * s, z, Math.PI / 2, 0, 0, 1.45 * s, 1.45 * s, 0.9 * s);
          addMatte(sphereGeo, 0x854d0e, x, 0.42 * s, z, 0, 0, 0, 0.5 * s, 0.5 * s, 0.5 * s);
          addMatte(sphereGeo, 0xfca5a5, x, 0.46 * s, z + 0.18 * s, 0, 0, 0, 0.3 * s, 0.25 * s, 0.22 * s);
          addMatte(boxGeo, 0xffffff, x, 0.68 * s, z, 0, 0, 0, 0.26 * s, 0.08 * s, 0.22 * s);
        }
      } else if (type.indexOf('bridge') >= 0) {
        addMatte(boxGeo, 0xe2e8f0, x, 0.32 * s, z, 0, 0, 0, 2.35 * s, 0.16 * s, 0.44 * s);
        addMatte(boxGeo, 0xef4444, x - 0.72 * s, 0.78 * s, z, 0, 0, 0, 0.16 * s, 1.38 * s, 0.48 * s);
        addMatte(boxGeo, 0xef4444, x + 0.72 * s, 0.78 * s, z, 0, 0, 0, 0.16 * s, 1.38 * s, 0.48 * s);
        // Suspension cross-beams & cable arcs
        addMatte(boxGeo, 0xf8fafc, x - 0.72 * s, 1.25 * s, z, 0, 0, 0, 0.22 * s, 0.09 * s, 0.52 * s);
        addMatte(boxGeo, 0xf8fafc, x + 0.72 * s, 1.25 * s, z, 0, 0, 0, 0.22 * s, 0.09 * s, 0.52 * s);
        addMatte(boxGeo, 0xcbd5e1, x, 0.96 * s, z + 0.20 * s, 0, 0, 0, 1.44 * s, 0.05 * s, 0.05 * s);
        addMatte(boxGeo, 0xcbd5e1, x, 0.96 * s, z - 0.20 * s, 0, 0, 0, 1.44 * s, 0.05 * s, 0.05 * s);
      } else if (type.indexOf('buddha') >= 0 || type.indexOf('daibutsu') >= 0) {
        // Kamakura Daibutsu: stone base, lotus pedestal, seated bronze knees/shoulders, head curls (ushnisha) & golden urna
        addMatte(boxGeo, 0x64748b, x, 0.16 * s, z, 0, 0, 0, 1.38 * s, 0.28 * s, 1.24 * s);
        addMatte(cylGeo, 0x5c7c73, x, 0.34 * s, z, 0, 0, 0, 1.24 * s, 0.18 * s, 1.12 * s);
        addMatte(sphereGeo, 0x4b776e, x, 0.56 * s, z + 0.08 * s, 0, 0, 0, 1.18 * s, 0.42 * s, 0.96 * s);
        addMatte(coneGeo, 0x4b776e, x, 0.94 * s, z, 0, 0, 0, 0.96 * s, 0.88 * s, 0.82 * s);
        addMatte(sphereGeo, 0x3d665d, x, 1.06 * s, z, 0, 0, 0, 0.86 * s, 0.36 * s, 0.56 * s);
        addMatte(sphereGeo, 0x4b776e, x, 1.44 * s, z, 0, 0, 0, 0.54 * s, 0.56 * s, 0.54 * s);
        addMatte(sphereGeo, 0x365b53, x, 1.74 * s, z, 0, 0, 0, 0.28 * s, 0.24 * s, 0.28 * s);
        addGlass(sphereGeo, 0xfacc15, x, 1.48 * s, z + 0.27 * s, 0, 0, 0, 0.09 * s, 0.09 * s, 0.09 * s);
      } else if (type.indexOf('ferris') >= 0) {
        addMatte(torusGeo, 0xf8fafc, x, 1.35 * s, z, 0, 0, 0, 1.75 * s, 1.75 * s, 0.45 * s);
        addMatte(boxGeo, 0xef4444, x - 0.3 * s, 0.7 * s, z, 0, 0, 0.25, 0.12 * s, 1.45 * s, 0.12 * s);
        addMatte(boxGeo, 0xef4444, x + 0.3 * s, 0.7 * s, z, 0, 0, -0.25, 0.12 * s, 1.45 * s, 0.12 * s);
        // Colorful passenger gondolas around rim
        var gCols = [0xef4444, 0xfacc15, 0x3b82f6, 0x22c55e, 0xec4899, 0xf97316];
        for (var gi = 0; gi < 6; gi++) {
          var ga = (gi / 6) * Math.PI * 2;
          addGlass(boxGeo, gCols[gi], x + Math.cos(ga) * 0.86 * s, 1.35 * s + Math.sin(ga) * 0.86 * s, z, 0, 0, 0, 0.18 * s, 0.20 * s, 0.18 * s);
        }
      } else if (type.indexOf('cherry') >= 0 || type.indexOf('sakura') >= 0) {
        addMatte(cylGeo, 0x78350f, x, 0.24 * s, z, 0, 0, 0, 0.22 * s, 0.46 * s, 0.22 * s);
        addMatte(sphereGeo, 0xff8ab8, x, 0.62 * s, z, 0, 0, 0, 1.15 * s, 0.68 * s, 1.15 * s);
        addMatte(sphereGeo, 0xffb3d1, x - 0.35 * s, 0.52 * s, z + 0.22 * s, 0, 0, 0, 0.72 * s, 0.50 * s, 0.72 * s);
        addMatte(sphereGeo, 0xffb3d1, x + 0.35 * s, 0.56 * s, z - 0.18 * s, 0, 0, 0, 0.70 * s, 0.48 * s, 0.70 * s);
      } else {
        addMatte(boxGeo, 0x94a3b8, x, 0.22 * s, z, 0, 0, 0, 1.05 * s, 0.36 * s, 1.05 * s);
        addMatte(boxGeo, 0xf8fafc, x, 0.65 * s, z, 0, 0, 0, 0.72 * s, 0.6 * s, 0.72 * s);
        addMatte(coneGeo, 0xef4444, x, 1.18 * s, z, 0, Math.PI / 4, 0, 1.05 * s, 0.5 * s, 1.05 * s);
      }
    }

    boxGeo.dispose();
    cylGeo.dispose();
    coneGeo.dispose();
    sphereGeo.dispose();
    torusGeo.dispose();

    var matteMerged = this._track(mergeColoredGeometries(matteParts));
    if (fujiGeo) fujiGeo.dispose();
    if (matteMerged) {
      var matteMat = this._track(new THREE.MeshLambertMaterial({ vertexColors: true }));
      this.worldGroup.add(new THREE.Mesh(matteMerged, matteMat));
    }

    var glassMerged = this._track(mergeColoredGeometries(glassParts));
    if (glassMerged) {
      var glassMat = this._track(new THREE.MeshPhongMaterial({
        vertexColors: true,
        specular: 0xe0f2fe,
        shininess: 75
      }));
      this.worldGroup.add(new THREE.Mesh(glassMerged, glassMat));
    }
  };

  // ---------------------------------------------------------------------------
  // Procedural Japan Scenery (Window-Grid City Buildings, Trees, Sakura, Mountains)
  // ---------------------------------------------------------------------------
  Renderer3D.prototype._buildScenery = function (landmasses, urbanZones, nodes, edges, landmarks) {
    var THREE = global.THREE;
    if (!landmasses || landmasses.length === 0) return;

    var rng = createRng(20260401);
    var preset = this._getPreset(this.qualityKey);

    var edgeSegs = [];
    for (var e = 0; e < edges.length; e++) {
      var a = this.byId[edges[e].a];
      var b = this.byId[edges[e].b];
      if (a && b) edgeSegs.push([a.x, a.z, b.x, b.z]);
    }

    var self = this;
    var ws = this._worldScale;
    var signPositions = this._signPositions || [];
    var placedPoints = [];

    function getLandmarkClearRadius(lm, scaleW) {
      var id = String(lm.id || '').toLowerCase();
      var type = String(lm.type || id).toLowerCase();
      var s = (lm.scale || 1.0) * scaleW * 0.84;
      if (type.indexOf('fuji') >= 0) {
        var fs = Math.max((lm.scale || 1.0) * scaleW * 0.84 * 1.22, 2.4);
        return 1.58 * fs + 1.25 * scaleW;
      }
      if (type.indexOf('volcano') >= 0 || type.indexOf('sakurajima') >= 0 || type.indexOf('aso') >= 0) {
        return 1.45 * s + 0.9 * scaleW;
      }
      if (type.indexOf('dome') >= 0 || type.indexOf('stadium') >= 0) {
        return 1.35 * s + 0.85 * scaleW;
      }
      if (
        type.indexOf('skytree') >= 0 || type.indexOf('shinjuku') >= 0 || type.indexOf('twin') >= 0 ||
        type.indexOf('tokyo_tower') >= 0 || type.indexOf('yokohama_tower') >= 0 ||
        type.indexOf('fukuoka_tower') >= 0 || type.indexOf('kobe_tower') >= 0 ||
        type.indexOf('castle') >= 0 || type.indexOf('shuri') >= 0 ||
        type.indexOf('dunes') >= 0 || type.indexOf('drift_ice') >= 0
      ) {
        return 1.20 * s + 0.85 * scaleW;
      }
      return 1.05 * s + 0.75 * scaleW;
    }

    var landmarkClearList = [];
    var fujiPosDebug = null;
    for (var lmIdx = 0; lmIdx < (landmarks ? landmarks.length : 0); lmIdx++) {
      var lmObj = landmarks[lmIdx];
      var lmRad = getLandmarkClearRadius(lmObj, ws);
      landmarkClearList.push({ x: lmObj.x || 0, z: lmObj.z || 0, r: lmRad });
      var lmTypeStr = String(lmObj.type || lmObj.id || '').toLowerCase();
      if (lmTypeStr.indexOf('fuji') >= 0) {
        fujiPosDebug = { x: lmObj.x || 0, z: lmObj.z || 0, r: lmRad };
      }
    }

    function isOnLand5(px, pz, rad) {
      if (!self._isPointOnLand(px, pz)) return false;
      if (rad <= 0) return true;
      return (
        self._isPointOnLand(px + rad, pz) &&
        self._isPointOnLand(px - rad, pz) &&
        self._isPointOnLand(px, pz + rad) &&
        self._isPointOnLand(px, pz - rad)
      );
    }

    function getNearestRegion(px, pz) {
      var bestD2 = Infinity;
      var bestRegion = 'kanto';
      for (var ni = 0; ni < nodes.length; ni++) {
        var nd = nodes[ni];
        if (!nd || !nd.region || nd.isAirRoute) continue;
        var dx = nd.x - px;
        var dz = nd.z - pz;
        var d2 = dx * dx + dz * dz;
        if (d2 < bestD2) {
          bestD2 = d2;
          bestRegion = String(nd.region).toLowerCase();
        }
      }
      return bestRegion;
    }

    function isClear(px, pz, nodePad, edgePad, selfRadius, isBuilding) {
      for (var i = 0; i < nodes.length; i++) {
        var nd = nodes[i];
        var d2 = (nd.x - px) * (nd.x - px) + (nd.z - pz) * (nd.z - pz);
        if (d2 < nodePad * nodePad) return false;
      }
      for (var sIdx = 0; sIdx < signPositions.length; sIdx++) {
        var sp = signPositions[sIdx];
        var sdx = px - sp.x;
        var sdz = pz - sp.z;
        if (sdx * sdx + sdz * sdz < 2.8 * ws * ws) return false;
        if (isBuilding && Math.abs(sdx) < 1.45 * ws && sdz > 0 && sdz < 2.55 * ws) return false;
      }
      for (var j = 0; j < landmarkClearList.length; j++) {
        var lmC = landmarkClearList[j];
        var minD = lmC.r + selfRadius;
        var dl2 = (lmC.x - px) * (lmC.x - px) + (lmC.z - pz) * (lmC.z - pz);
        if (dl2 < minD * minD) return false;
      }
      for (var k = 0; k < edgeSegs.length; k++) {
        var s = edgeSegs[k];
        if (pointSegmentDistSq(px, pz, s[0], s[1], s[2], s[3]) < edgePad * edgePad) return false;
      }
      for (var p = 0; p < placedPoints.length; p++) {
        var pp = placedPoints[p];
        var minP = pp.r + selfRadius + 0.18 * ws;
        var dp2 = (pp.x - px) * (pp.x - px) + (pp.z - pz) * (pp.z - pz);
        if (dp2 < minP * minP) return false;
      }
      return true;
    }

    function isInUrbanZone(px, pz, pad) {
      var p = typeof pad === 'number' ? pad : 0;
      for (var u = 0; u < urbanZones.length; u++) {
        var uz = urbanZones[u];
        var hw = (uz.w || 6) * 0.5 + p;
        var hd = (uz.d || 6) * 0.5 + p;
        if (px >= uz.x - hw && px <= uz.x + hw && pz >= uz.z - hd && pz <= uz.z + hd) {
          return true;
        }
      }
      return false;
    }

    // 1. Diverse City District Buildings: cute colored-roof houses + neutral beige/white/glass offices
    var buildingList = [];
    var MAX_BUILDINGS = 1150;

    if (urbanZones && urbanZones.length > 0) {
      var perZoneLimit = Math.max(45, Math.floor(MAX_BUILDINGS / urbanZones.length));
      for (var u = 0; u < urbanZones.length && buildingList.length < MAX_BUILDINGS; u++) {
        var uz = urbanZones[u];
        var hw = (uz.w || 6) * 0.5 - 0.75 * ws;
        var hd = (uz.d || 6) * 0.5 - 0.75 * ws;
        var cell = 1.38 * ws;
        var zoneCount = 0;
        for (var gx = uz.x - hw; gx <= uz.x + hw && zoneCount < perZoneLimit && buildingList.length < MAX_BUILDINGS; gx += cell) {
          for (var gz = uz.z - hd; gz <= uz.z + hd && zoneCount < perZoneLimit && buildingList.length < MAX_BUILDINGS; gz += cell) {
            var bx = gx + (rng() - 0.5) * 0.25 * ws;
            var bz = gz + (rng() - 0.5) * 0.25 * ws;
            if (!this._isPointOnLand(bx, bz)) continue;
            var isLowHouse = rng() < 0.56;
            var bh = isLowHouse ? ((0.38 + rng() * 0.34) * ws) : ((0.78 + rng() * 1.45) * ws);
            var bw = isLowHouse ? ((0.70 + rng() * 0.22) * ws) : ((0.58 + rng() * 0.26) * ws);
            var bd = isLowHouse ? ((0.68 + rng() * 0.22) * ws) : ((0.58 + rng() * 0.26) * ws);
            var bRad = Math.max(bw, bd) * 0.65;
            if (!isClear(bx, bz, 1.85 * ws, 1.15 * ws, bRad, true)) continue;

            buildingList.push({ x: bx, z: bz, w: bw, h: bh, d: bd, isHouse: isLowHouse });
            placedPoints.push({ x: bx, z: bz, r: bRad });
            zoneCount++;
          }
        }
      }
    } else {
      var cityIds = ['tokyo', 'shinjuku', 'shinagawa', 'akihabara', 'ueno', 'osaka', 'nagoya', 'yokohama', 'kobe', 'fukuoka', 'sapporo', 'sendai'];
      for (var c = 0; c < cityIds.length && buildingList.length < MAX_BUILDINGS; c++) {
        var city = this.byId[cityIds[c]];
        if (!city) continue;
        for (var tries = 0; tries < 55 && buildingList.length < MAX_BUILDINGS; tries++) {
          var bx2 = city.x + (rng() - 0.5) * 8.0 * ws;
          var bz2 = city.z + (rng() - 0.5) * 8.0 * ws;
          if (!this._isPointOnLand(bx2, bz2)) continue;
          var bRad2 = 0.68 * ws * 0.65;
          if (!isClear(bx2, bz2, 1.85 * ws, 1.15 * ws, bRad2, true)) continue;
          var isH2 = rng() < 0.55;
          var bh2 = isH2 ? ((0.38 + rng() * 0.34) * ws) : ((0.75 + rng() * 1.40) * ws);
          buildingList.push({ x: bx2, z: bz2, w: 0.68 * ws, h: bh2, d: 0.68 * ws, isHouse: isH2 });
          placedPoints.push({ x: bx2, z: bz2, r: bRad2 });
        }
      }
    }

    if (buildingList.length > 0) {
      var facadeTex = this._track(createBuildingFacadeTexture());
      var bGeo = this._track(new THREE.BoxGeometry(1, 1, 1));
      var bMat = this._track(new THREE.MeshPhongMaterial({
        map: facadeTex,
        color: 0xffffff,
        specular: 0xd0eaff,
        shininess: 35
      }));
      var bMesh = new THREE.InstancedMesh(bGeo, bMat, buildingList.length);
      bMesh.frustumCulled = false;

      // Low pitched/pyramid cap geometry for colorful Japanese residential + office roofs
      var topGeo = this._track(createGableRoofGeometry(1.06, 0.24, 1.06));
      var topMat = this._track(new THREE.MeshLambertMaterial({ color: 0xffffff }));
      var bTopMesh = new THREE.InstancedMesh(topGeo, topMat, buildingList.length);
      bTopMesh.frustumCulled = false;

      // Rooftop mechanical penthouse + AC chiller + water tank for taller urban office towers (1 draw call)
      var officeList = [];
      this._officeBuildingIndices = [];
      for (var oi = 0; oi < buildingList.length; oi++) {
        if (!buildingList[oi].isHouse) {
          officeList.push(buildingList[oi]);
          this._officeBuildingIndices.push(oi);
        }
      }
      if (officeList.length > 0) {
        var rPent = new THREE.BoxGeometry(0.42, 0.20, 0.36);
        var rAc = new THREE.BoxGeometry(0.22, 0.12, 0.20);
        var rTank = new THREE.CylinderGeometry(0.10, 0.10, 0.22, 8);
        var rAnt = new THREE.CylinderGeometry(0.015, 0.02, 0.36, 5);
        var roofDetailGeo = this._track(mergeColoredGeometries([
          { geo: rPent, color: 0xcbd5e1, matrix: makeMatrix(-0.14, 0.10, -0.10) },
          { geo: rAc, color: 0x94a3b8, matrix: makeMatrix(0.22, 0.06, 0.16) },
          { geo: rTank, color: 0xe2e8f0, matrix: makeMatrix(0.20, 0.14, -0.18) },
          { geo: rAnt, color: 0x64748b, matrix: makeMatrix(-0.24, 0.34, -0.18) }
        ]));
        rPent.dispose(); rAc.dispose(); rTank.dispose(); rAnt.dispose();
        var roofDetailMat = this._track(new THREE.MeshLambertMaterial({ vertexColors: true }));
        var roofDetailMesh = new THREE.InstancedMesh(roofDetailGeo, roofDetailMat, officeList.length);
        roofDetailMesh.frustumCulled = false;
        for (var odi = 0; odi < officeList.length; odi++) {
          var ob = officeList[odi];
          roofDetailMesh.setMatrixAt(odi, makeMatrix(ob.x, ob.h + 0.18 + 0.07 * ws, ob.z, 0, (odi % 4) * (Math.PI * 0.5), 0, ob.w, ws, ob.d));
        }
        roofDetailMesh.instanceMatrix.needsUpdate = true;
        this._buildingRoofDetailMesh = roofDetailMesh;
        this.worldGroup.add(roofDetailMesh);
      }

      var bCol = new THREE.Color();
      var rCol = new THREE.Color();
      var wallPalette = [0xf8fafc, 0xfef3c7, 0xe8dfd1, 0xdbeafe, 0xd1d5db, 0xfde2e4];
      var houseRoofPalette = [0xd9483b, 0x2563eb, 0x2e9e5b, 0x8c5a3c, 0xf97316];
      var officeRoofPalette = [0x94a3b8, 0xcbd5e1, 0x64748b, 0x7dd3fc];

      for (var bi = 0; bi < buildingList.length; bi++) {
        var bld = buildingList[bi];
        bMesh.setMatrixAt(bi, makeMatrix(bld.x, bld.h * 0.5 + 0.18, bld.z, 0, 0, 0, bld.w, bld.h, bld.d));
        var roofHScale = bld.isHouse ? (1.05 * ws) : (0.28 * ws);
        var roofRotY = (bi % 2) * (Math.PI * 0.5);
        bTopMesh.setMatrixAt(bi, makeMatrix(bld.x, bld.h + 0.18, bld.z, 0, roofRotY, 0, bld.w, roofHScale, bld.d));
        bCol.setHex(wallPalette[bi % wallPalette.length]);
        bMesh.setColorAt(bi, bCol);
        rCol.setHex(bld.isHouse ? houseRoofPalette[bi % houseRoofPalette.length] : officeRoofPalette[bi % officeRoofPalette.length]);
        bTopMesh.setColorAt(bi, rCol);
      }
      bMesh.instanceMatrix.needsUpdate = true;
      if (bMesh.instanceColor) bMesh.instanceColor.needsUpdate = true;
      bTopMesh.instanceMatrix.needsUpdate = true;
      if (bTopMesh.instanceColor) bTopMesh.instanceColor.needsUpdate = true;

      this._buildingBodyMesh = bMesh;
      this._buildingTopMesh = bTopMesh;
      this._sceneryCounts.buildings = buildingList.length;
      this.worldGroup.add(bMesh);
      this.worldGroup.add(bTopMesh);
    }

    // 2. Rounded hills, low greenery and flowering shrubs.
    var mtnList = [];
    var pineList = [];
    var treeList = [];
    var sakuraList = [];
    var MAX_MTNS = 190;
    var MAX_PINES = 850;
    var MAX_TREES = 900;
    var MAX_SAKURA = 450;

    var rectLands = [];
    var totalArea = 0;
    for (var li = 0; li < landmasses.length; li++) {
      var lmk = landmasses[li];
      if (typeof lmk.x === 'number' && typeof lmk.w === 'number' && typeof lmk.d === 'number') {
        var area = Math.max(1, lmk.w * lmk.d);
        totalArea += area;
        rectLands.push({ lm: lmk, cumArea: totalArea });
      }
    }

    function sampleLandPoint() {
      if (rectLands.length === 0) return null;
      var pick = rng() * totalArea;
      var chosen = rectLands[rectLands.length - 1].lm;
      for (var ri = 0; ri < rectLands.length; ri++) {
        if (pick <= rectLands[ri].cumArea) {
          chosen = rectLands[ri].lm;
          break;
        }
      }
      return [
        chosen.x + (rng() - 0.5) * Math.max(1, chosen.w - 1.2),
        chosen.z + (rng() - 0.5) * Math.max(1, chosen.d - 1.2)
      ];
    }

    // Pass A: Rounded hills/mountains (strict urban clearance + 5-point land check)
    for (var mAttempt = 0; mAttempt < 2800 && mtnList.length < MAX_MTNS; mAttempt++) {
      var mpt = sampleLandPoint();
      if (!mpt) break;
      var mpx = mpt[0];
      var mpz = mpt[1];
      var mh = (1.0 + rng() * 0.95) * ws;
      var mr = (1.35 + rng() * 0.85) * ws;
      if (!isOnLand5(mpx, mpz, mr * 0.75)) continue;
      if (isInUrbanZone(mpx, mpz, mr + 1.65 * ws)) continue;
      if (!isClear(mpx, mpz, mr + 1.45 * ws, mr + 0.95 * ws, mr, false)) continue;
      mtnList.push({ x: mpx, z: mpz, h: mh, r: mr });
      placedPoints.push({ x: mpx, z: mpz, r: mr });
    }

    // Pass B: 8 Static 3D Background Props (strictly static — NEVER animated in _tick!)
    var staticPropTypes = ['volcano', 'farm', 'lake', 'cave', 'onsen', 'windmill', 'lighthouse', 'torii'];
    var staticPropBuckets = {};
    for (var spb = 0; spb < staticPropTypes.length; spb++) staticPropBuckets[staticPropTypes[spb]] = [];
    var regionPropWeights = {
      kyushu: ['volcano', 'onsen', 'volcano', 'farm', 'lighthouse', 'torii'],
      okinawa: ['lighthouse', 'lake', 'torii', 'cave'],
      shikoku: ['torii', 'onsen', 'lighthouse', 'farm', 'cave'],
      chugoku: ['torii', 'cave', 'lake', 'farm', 'onsen'],
      kansai: ['torii', 'lake', 'onsen', 'farm', 'cave'],
      chubu: ['lake', 'onsen', 'farm', 'cave', 'volcano', 'torii'],
      kanto: ['farm', 'torii', 'lake', 'lighthouse', 'onsen'],
      tohoku: ['farm', 'windmill', 'onsen', 'volcano', 'lake', 'cave'],
      hokkaido: ['windmill', 'farm', 'lake', 'volcano', 'lighthouse', 'onsen']
    };
    var TARGET_STATIC_PROPS = 84;
    var MIN_PER_STATIC_PROP = 5;
    var totalStaticPlaced = 0;
    for (var spAttempt = 0; spAttempt < 6000 && totalStaticPlaced < TARGET_STATIC_PROPS; spAttempt++) {
      var spt = sampleLandPoint();
      if (!spt) break;
      var spx = spt[0];
      var spz = spt[1];
      var propScale = (0.95 + rng() * 0.30) * ws;
      var propR = 1.25 * propScale;
      if (!isOnLand5(spx, spz, propR * 0.7)) continue;
      if (isInUrbanZone(spx, spz, propR + 1.2 * ws)) continue;
      if (!isClear(spx, spz, propR + 1.75 * ws, propR + 1.35 * ws, propR + 0.55 * ws, false)) continue;

      // Guarantee minimum 5 of each type before freely weighting by region
      var chosenProp = null;
      var minDeficit = 0;
      for (var dIdx = 0; dIdx < staticPropTypes.length; dIdx++) {
        var dtKey = staticPropTypes[dIdx];
        var def = MIN_PER_STATIC_PROP - staticPropBuckets[dtKey].length;
        if (def > minDeficit) {
          minDeficit = def;
          chosenProp = dtKey;
        }
      }
      if (!chosenProp) {
        var regP = getNearestRegion(spx, spz);
        var wList = regionPropWeights[regP] || staticPropTypes;
        chosenProp = wList[Math.floor(rng() * wList.length)];
        if (staticPropBuckets[chosenProp].length >= 16) {
          chosenProp = staticPropTypes[Math.floor(rng() * staticPropTypes.length)];
        }
      }
      staticPropBuckets[chosenProp].push({ x: spx, z: spz, s: propScale, rotY: rng() * Math.PI * 2 });
      placedPoints.push({ x: spx, z: spz, r: propR });
      totalStaticPlaced++;
    }

    // Pass C: 8 Animated Momotetsu-style 2D Sprites (from window.Momo.MAP_DECOR_SPRITES)
    var spriteKinds = ['peach', 'boar', 'apple', 'mikan', 'onsen_monkey', 'cow', 'bear', 'crab'];
    var spriteBuckets = {};
    for (var skb = 0; skb < spriteKinds.length; skb++) spriteBuckets[spriteKinds[skb]] = [];
    var regionSpriteWeights = {
      kyushu: ['mikan', 'onsen_monkey', 'cow', 'boar'],
      okinawa: ['mikan', 'crab', 'cow'],
      shikoku: ['mikan', 'boar', 'peach', 'crab'],
      chugoku: ['peach', 'boar', 'peach', 'crab'],
      kansai: ['crab', 'mikan', 'boar', 'peach'],
      chubu: ['onsen_monkey', 'mikan', 'crab', 'apple', 'boar'],
      kanto: ['peach', 'boar', 'mikan', 'onsen_monkey'],
      tohoku: ['apple', 'peach', 'cow', 'bear', 'boar'],
      hokkaido: ['cow', 'bear', 'crab', 'apple']
    };
    var spriteMapData = (global.Momo && global.Momo.MAP_DECOR_SPRITES) || null;
    var TARGET_SPRITES = 100;
    var MIN_PER_SPRITE = 8;
    var totalSpritesPlaced = 0;
    if (spriteMapData) {
      for (var srAttempt = 0; srAttempt < 6500 && totalSpritesPlaced < TARGET_SPRITES; srAttempt++) {
        var srpt = sampleLandPoint();
        if (!srpt) break;
        var srx = srpt[0];
        var srz = srpt[1];
        var spSc = (1.55 + rng() * 0.30) * ws;
        var spriteR = spSc * 0.62;
        if (!isOnLand5(srx, srz, spriteR * 0.65)) continue;
        if (isInUrbanZone(srx, srz, 1.35 * ws)) continue;
        if (!isClear(srx, srz, 1.85 * ws, 1.55 * ws, spriteR, false)) continue;

        var chosenKind = null;
        var minSpDef = 0;
        for (var sdIdx = 0; sdIdx < spriteKinds.length; sdIdx++) {
          var dk = spriteKinds[sdIdx];
          if (!spriteMapData[dk]) continue;
          var sDef = MIN_PER_SPRITE - spriteBuckets[dk].length;
          if (sDef > minSpDef) {
            minSpDef = sDef;
            chosenKind = dk;
          }
        }
        if (!chosenKind) {
          var regS = getNearestRegion(srx, srz);
          var swList = regionSpriteWeights[regS] || spriteKinds;
          chosenKind = swList[Math.floor(rng() * swList.length)];
          if (!spriteMapData[chosenKind] || spriteBuckets[chosenKind].length >= 18) {
            chosenKind = spriteKinds[Math.floor(rng() * spriteKinds.length)];
          }
        }
        if (!spriteMapData[chosenKind]) continue;
        spriteBuckets[chosenKind].push({
          kind: chosenKind,
          x: srx,
          z: srz,
          scale: spSc,
          speed: 2.2 + rng() * 1.4,
          rotSpeed: 1.6 + rng() * 1.1,
          phase: rng() * Math.PI * 2
        });
        placedPoints.push({ x: srx, z: srz, r: spriteR });
        totalSpritesPlaced++;
      }
    }

    // Pass D: Sakura, Pines, and Broadleaf Trees in remaining open countryside
    for (var attempt = 0; attempt < 9000; attempt++) {
      var pt = sampleLandPoint();
      if (!pt) break;
      var px = pt[0];
      var pz = pt[1];
      if (!this._isPointOnLand(px, pz)) continue;
      if (isInUrbanZone(px, pz, 1.15 * ws)) continue;

      var roll = rng();
      if (roll < 0.22 && sakuraList.length < MAX_SAKURA) {
        var ss = (0.85 + rng() * 0.40) * ws;
        var sRad = 0.72 * ss;
        if (!isClear(px, pz, 1.85 * ws, 1.75 * ws, sRad, false)) continue;
        sakuraList.push({ x: px, z: pz, s: ss, seed: rng() });
        placedPoints.push({ x: px, z: pz, r: sRad });
      } else if (roll < 0.60 && pineList.length < MAX_PINES) {
        var ps = (0.85 + rng() * 0.48) * ws;
        var pRad = 0.72 * ps;
        if (!isClear(px, pz, 1.85 * ws, 1.75 * ws, pRad, false)) continue;
        pineList.push({ x: px, z: pz, s: ps, seed: rng() });
        placedPoints.push({ x: px, z: pz, r: pRad });
      } else if (treeList.length < MAX_TREES) {
        var ts = (0.82 + rng() * 0.45) * ws;
        var tRad = 0.72 * ts;
        if (!isClear(px, pz, 1.85 * ws, 1.75 * ws, tRad, false)) continue;
        treeList.push({ x: px, z: pz, s: ts, seed: rng() });
        placedPoints.push({ x: px, z: pz, r: tRad });
      }

      if (pineList.length >= MAX_PINES && treeList.length >= MAX_TREES && sakuraList.length >= MAX_SAKURA) {
        break;
      }
    }

    if (mtnList.length > 0) {
      // Soft rounded Switch-style hills with sunlit yellow-green vertex gradient (NO snow cap!)
      var mGeo = this._track(createSmoothHillGeometry());
      var mMat = this._track(new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true }));
      var mMesh = new THREE.InstancedMesh(mGeo, mMat, mtnList.length);
      mMesh.frustumCulled = false;

      var mCol = new THREE.Color(0x9ce83c);
      for (var mi = 0; mi < mtnList.length; mi++) {
        var mt = mtnList[mi];
        mMesh.setMatrixAt(mi, makeMatrix(mt.x, 0.125, mt.z, 0, mi * 0.7, 0, mt.r, mt.h, mt.r));
        mMesh.setColorAt(mi, mCol);
      }
      mMesh.instanceMatrix.needsUpdate = true;
      if (mMesh.instanceColor) mMesh.instanceColor.needsUpdate = true;
      this._mountainBodyMesh = mMesh;
      this.worldGroup.add(mMesh);
    }

    if (treeList.length > 0) {
      var crownGeo = this._track(createBroadleafCrownGeometry());
      var crownMat = this._track(new THREE.MeshLambertMaterial({ color: 0xffffff }));
      var crownMesh = new THREE.InstancedMesh(crownGeo, crownMat, treeList.length);
      crownMesh.frustumCulled = false;

      this._treeSeeds = [];
      var initTreeCol = new THREE.Color(0x7ae83a);
      for (var ti = 0; ti < treeList.length; ti++) {
        var tr = treeList[ti];
        crownMesh.setMatrixAt(ti, makeMatrix(tr.x, 0.42 * tr.s + 0.12, tr.z, 0, tr.seed * 6, 0, tr.s, tr.s * 0.96, tr.s));
        crownMesh.setColorAt(ti, initTreeCol);
        this._treeSeeds.push(tr.seed);
      }
      crownMesh.instanceMatrix.needsUpdate = true;
      if (crownMesh.instanceColor) crownMesh.instanceColor.needsUpdate = true;

      this._foliageMesh = crownMesh;
      this._sceneryCounts.trees = treeList.length;
      this.worldGroup.add(crownMesh);
    }

    if (pineList.length > 0) {
      var pineGeo = this._track(createPineCrownGeometry());
      var pineMat = this._track(new THREE.MeshLambertMaterial({ color: 0xffffff }));
      var pineMesh = new THREE.InstancedMesh(pineGeo, pineMat, pineList.length);
      pineMesh.frustumCulled = false;

      this._pineSeeds = [];
      var initPineCol = new THREE.Color(0x288830);
      for (var pi = 0; pi < pineList.length; pi++) {
        var pn = pineList[pi];
        pineMesh.setMatrixAt(pi, makeMatrix(pn.x, 0.24 * pn.s + 0.12, pn.z, 0, pn.seed * 6, 0, pn.s, pn.s, pn.s));
        pineMesh.setColorAt(pi, initPineCol);
        this._pineSeeds.push(pn.seed);
      }
      pineMesh.instanceMatrix.needsUpdate = true;
      if (pineMesh.instanceColor) pineMesh.instanceColor.needsUpdate = true;

      this._pineMesh = pineMesh;
      this._sceneryCounts.pines = pineList.length;
      this.worldGroup.add(pineMesh);
    }

    if (sakuraList.length > 0) {
      var sCrownGeo = this._track(createBroadleafCrownGeometry());
      var sCrownMat = this._track(new THREE.MeshLambertMaterial({ color: 0xffffff }));
      var sCrownMesh = new THREE.InstancedMesh(sCrownGeo, sCrownMat, sakuraList.length);
      sCrownMesh.frustumCulled = false;

      var initSakuraCol = new THREE.Color(0xff94bd);
      for (var si = 0; si < sakuraList.length; si++) {
        var sk = sakuraList[si];
        sCrownMesh.setMatrixAt(si, makeMatrix(sk.x, 0.40 * sk.s + 0.12, sk.z, 0, sk.seed * 6, 0, sk.s * 1.1, sk.s * 0.88, sk.s * 1.1));
        sCrownMesh.setColorAt(si, initSakuraCol);
      }
      sCrownMesh.instanceMatrix.needsUpdate = true;
      if (sCrownMesh.instanceColor) sCrownMesh.instanceColor.needsUpdate = true;

      this._sakuraMesh = sCrownMesh;
      this._sceneryCounts.sakura = sakuraList.length;
      this.worldGroup.add(sCrownMesh);
    }

    // Shared warm brown trunks split per foliage kind so low-quality density hides trunks together with canopies
    var totalTrunks = treeList.length + pineList.length + sakuraList.length;
    if (totalTrunks > 0) {
      var trunkGeo = this._track(new THREE.CylinderGeometry(0.065, 0.105, 0.34, 6));
      var trunkMat = this._track(new THREE.MeshLambertMaterial({ color: 0x7c4a26 }));
      if (treeList.length > 0) {
        var tTrunkMesh = new THREE.InstancedMesh(trunkGeo, trunkMat, treeList.length);
        tTrunkMesh.frustumCulled = false;
        for (var tti = 0; tti < treeList.length; tti++) {
          var trt = treeList[tti];
          tTrunkMesh.setMatrixAt(tti, makeMatrix(trt.x, 0.17 * trt.s + 0.12, trt.z, 0, 0, 0, trt.s, trt.s, trt.s));
        }
        tTrunkMesh.instanceMatrix.needsUpdate = true;
        this._treeTrunkMesh = tTrunkMesh;
        this.worldGroup.add(tTrunkMesh);
      }
      if (pineList.length > 0) {
        var pTrunkMesh = new THREE.InstancedMesh(trunkGeo, trunkMat, pineList.length);
        pTrunkMesh.frustumCulled = false;
        for (var pti = 0; pti < pineList.length; pti++) {
          var pnt = pineList[pti];
          pTrunkMesh.setMatrixAt(pti, makeMatrix(pnt.x, 0.15 * pnt.s + 0.12, pnt.z, 0, 0, 0, pnt.s * 0.9, pnt.s * 0.95, pnt.s * 0.9));
        }
        pTrunkMesh.instanceMatrix.needsUpdate = true;
        this._pineTrunkMesh = pTrunkMesh;
        this.worldGroup.add(pTrunkMesh);
      }
      if (sakuraList.length > 0) {
        var sTrunkMesh = new THREE.InstancedMesh(trunkGeo, trunkMat, sakuraList.length);
        sTrunkMesh.frustumCulled = false;
        for (var sti = 0; sti < sakuraList.length; sti++) {
          var skt = sakuraList[sti];
          sTrunkMesh.setMatrixAt(sti, makeMatrix(skt.x, 0.17 * skt.s + 0.12, skt.z, 0, 0, 0, skt.s, skt.s, skt.s));
        }
        sTrunkMesh.instanceMatrix.needsUpdate = true;
        this._sakuraTrunkMesh = sTrunkMesh;
        this.worldGroup.add(sTrunkMesh);
      }
    }

    // 3. 8 Static 3D Background Props (merged colored geometries -> 8 InstancedMeshes, strictly static!)
    this._static3DPropMeshes = [];
    var staticPropCounts = {};
    var propSharedMat = this._track(new THREE.MeshLambertMaterial({ vertexColors: true }));
    var pBox = new THREE.BoxGeometry(1, 1, 1);
    var pCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
    var pCone = new THREE.ConeGeometry(0.5, 1, 10);
    var pSphere = new THREE.SphereGeometry(0.5, 10, 8);
    var pTorus = new THREE.TorusGeometry(0.5, 0.14, 8, 16);

    function buildStaticPropGeo(kind) {
      var pts = [];
      function addP(geo, col, x, y, z, rx, ry, rz, sx, sy, sz) {
        pts.push({ geo: geo, color: col, matrix: makeMatrix(x, y, z, rx, ry, rz, sx, sy, sz) });
      }
      if (kind === 'volcano') {
        addP(pCone, 0x6b4c3b, 0, 0.58, 0, 0, 0, 0, 1.85, 1.16, 1.85);
        addP(pCyl, 0x4a3228, 0, 1.06, 0, 0, 0, 0, 0.62, 0.16, 0.62);
        addP(pSphere, 0xef4444, 0, 1.14, 0, 0, 0, 0, 0.44, 0.22, 0.44);
        addP(pSphere, 0xf97316, 0, 1.22, 0, 0, 0, 0, 0.26, 0.16, 0.26);
        addP(pSphere, 0xf8fafc, -0.08, 1.46, 0.04, 0, 0, 0, 0.44, 0.34, 0.44);
        addP(pSphere, 0xffffff, 0.14, 1.72, -0.06, 0, 0, 0, 0.56, 0.40, 0.52);
        addP(pSphere, 0xf1f5f9, 0.34, 1.92, -0.10, 0, 0, 0, 0.46, 0.32, 0.44);
      } else if (kind === 'farm') {
        addP(pBox, 0x8b5a2b, 0, 0.05, 0, 0, 0, 0, 1.80, 0.10, 1.45);
        for (var fr = -2; fr <= 2; fr++) {
          addP(pBox, fr % 2 === 0 ? 0x22c55e : 0x65a30d, -0.16, 0.13, fr * 0.24, 0, 0, 0, 1.15, 0.11, 0.15);
        }
        addP(pBox, 0xfef3c7, 0.60, 0.30, -0.22, 0, 0, 0, 0.48, 0.42, 0.48);
        addP(pCone, 0xdc2626, 0.60, 0.64, -0.22, 0, Math.PI / 4, 0, 0.68, 0.32, 0.68);
        addP(pCyl, 0x78350f, 0.56, 0.26, 0.38, 0, 0, 0, 0.06, 0.48, 0.06);
        addP(pBox, 0x78350f, 0.56, 0.38, 0.38, 0, 0, 0, 0.38, 0.05, 0.05);
        addP(pSphere, 0xfde047, 0.56, 0.52, 0.38, 0, 0, 0, 0.16, 0.16, 0.16);
      } else if (kind === 'lake') {
        addP(pCyl, 0x7cb342, 0, 0.06, 0, 0, 0, 0, 1.95, 0.12, 1.65);
        addP(pCyl, 0xd4a373, 0, 0.09, 0, 0, 0, 0, 1.72, 0.10, 1.42);
        addP(pCyl, 0x38bdf8, 0, 0.11, 0, 0, 0, 0, 1.54, 0.08, 1.24);
        addP(pSphere, 0x94a3b8, -0.68, 0.20, 0.34, 0, 0, 0, 0.34, 0.24, 0.28);
        addP(pSphere, 0x64748b, 0.62, 0.18, -0.32, 0, 0, 0, 0.28, 0.20, 0.26);
        addP(pSphere, 0x22c55e, -0.76, 0.32, -0.26, 0, 0, 0, 0.32, 0.28, 0.32);
      } else if (kind === 'cave') {
        addP(pSphere, 0x78716c, 0, 0.42, -0.06, 0, 0, 0, 1.85, 1.28, 1.52);
        addP(pTorus, 0x57534e, 0, 0.36, 0.54, 0, 0, 0, 0.96, 0.92, 0.72);
        addP(pCyl, 0x0f172a, 0, 0.34, 0.42, Math.PI / 2, 0, 0, 0.74, 0.42, 0.68);
        addP(pSphere, 0xa8a29e, -0.68, 0.18, 0.52, 0, 0, 0, 0.34, 0.26, 0.30);
        addP(pSphere, 0xa8a29e, 0.68, 0.16, 0.54, 0, 0, 0, 0.30, 0.24, 0.28);
      } else if (kind === 'onsen') {
        addP(pCyl, 0x38bdf8, 0, 0.14, 0, 0, 0, 0, 1.48, 0.20, 1.48);
        for (var rk = 0; rk < 8; rk++) {
          var ra = (rk / 8) * Math.PI * 2;
          addP(pSphere, rk % 2 === 0 ? 0x78716c : 0x94a3b8, Math.cos(ra) * 0.74, 0.22, Math.sin(ra) * 0.74, 0, 0, 0, 0.42, 0.32, 0.42);
        }
        addP(pCyl, 0xdc2626, 0.44, 0.30, 0.54, 0, 0, 0, 0.26, 0.18, 0.26);
        addP(pSphere, 0xf8fafc, -0.14, 0.64, 0.0, 0, 0, 0, 0.40, 0.30, 0.40);
        addP(pSphere, 0xffffff, 0.16, 0.92, -0.06, 0, 0, 0, 0.46, 0.34, 0.46);
      } else if (kind === 'windmill') {
        addP(pCyl, 0xf8fafc, -0.28, 0.62, 0, 0, 0, 0, 0.62, 1.24, 0.62);
        addP(pCone, 0xdc2626, -0.28, 1.44, 0, 0, 0, 0, 0.76, 0.42, 0.76);
        addP(pBox, 0xfef3c7, -0.28, 1.05, 0.34, 0, 0, 0.78, 1.38, 0.13, 0.05);
        addP(pBox, 0xfef3c7, -0.28, 1.05, 0.34, 0, 0, -0.78, 1.38, 0.13, 0.05);
        addP(pBox, 0xf8fafc, 0.46, 0.30, 0.08, 0, 0, 0, 0.76, 0.52, 0.62);
        addP(pCone, 0xef4444, 0.46, 0.72, 0.08, 0, Math.PI / 4, 0, 0.98, 0.36, 0.84);
      } else if (kind === 'lighthouse') {
        addP(pCyl, 0xe2e8f0, 0, 0.10, 0, 0, 0, 0, 0.94, 0.20, 0.94);
        addP(pCyl, 0xf8fafc, 0, 0.44, 0, 0, 0, 0, 0.56, 0.48, 0.56);
        addP(pCyl, 0xef4444, 0, 0.82, 0, 0, 0, 0, 0.48, 0.30, 0.48);
        addP(pCyl, 0xf8fafc, 0, 1.14, 0, 0, 0, 0, 0.42, 0.34, 0.42);
        addP(pTorus, 0x2563eb, 0, 1.36, 0, Math.PI / 2, 0, 0, 0.56, 0.56, 0.35);
        addP(pCyl, 0xfef08a, 0, 1.48, 0, 0, 0, 0, 0.32, 0.24, 0.32);
        addP(pSphere, 0xdc2626, 0, 1.66, 0, 0, 0, 0, 0.38, 0.28, 0.38);
      } else {
        // torii (vermilion shrine gate + stone path + wooden mini shrine)
        addP(pBox, 0x94a3b8, 0, 0.04, 0.06, 0, 0, 0, 0.76, 0.08, 1.56);
        addP(pCyl, 0xdc2626, -0.38, 0.52, 0.44, 0, 0, 0, 0.13, 0.96, 0.13);
        addP(pCyl, 0xdc2626, 0.38, 0.52, 0.44, 0, 0, 0, 0.13, 0.96, 0.13);
        addP(pBox, 0xdc2626, 0, 0.84, 0.44, 0, 0, 0, 0.98, 0.10, 0.14);
        addP(pBox, 0x1e293b, 0, 1.02, 0.44, 0, 0, 0, 1.18, 0.14, 0.22);
        addP(pBox, 0xd6b88d, 0, 0.32, -0.44, 0, 0, 0, 0.66, 0.52, 0.54);
        addP(pCone, 0x5c3a21, 0, 0.76, -0.44, 0, Math.PI / 4, 0, 0.96, 0.42, 0.82);
      }
      return mergeColoredGeometries(pts);
    }

    for (var stIdx = 0; stIdx < staticPropTypes.length; stIdx++) {
      var spType = staticPropTypes[stIdx];
      var spItems = staticPropBuckets[spType] || [];
      staticPropCounts[spType] = spItems.length;
      if (spItems.length === 0) continue;
      var spGeo = this._track(buildStaticPropGeo(spType));
      var spMesh = new THREE.InstancedMesh(spGeo, propSharedMat, spItems.length);
      spMesh.frustumCulled = false;
      for (var spi = 0; spi < spItems.length; spi++) {
        var itm = spItems[spi];
        spMesh.setMatrixAt(spi, makeMatrix(itm.x, 0.12, itm.z, 0, itm.rotY, 0, itm.s, itm.s, itm.s));
      }
      spMesh.instanceMatrix.needsUpdate = true;
      this.worldGroup.add(spMesh);
      this._static3DPropMeshes.push({ type: spType, mesh: spMesh, count: spItems.length });
    }
    pBox.dispose(); pCyl.dispose(); pCone.dispose(); pSphere.dispose(); pTorus.dispose();
    this._sceneryCounts.staticProps = totalStaticPlaced;

    // 4. 8 Animated Momotetsu-style 2D Sprites (8 InstancedMeshes + 1 shared drop-shadow InstancedMesh = 9 draw calls)
    this._sprite2DMeshes = [];
    this._animated2DSprites = [];
    var spriteCounts = {};
    var allSpriteShadowList = [];
    if (spriteMapData && totalSpritesPlaced > 0) {
      var spritePlaneGeo = this._track(new THREE.PlaneGeometry(1, 1));
      var fruitSet = { peach: true, apple: true, mikan: true };
      for (var skIdx = 0; skIdx < spriteKinds.length; skIdx++) {
        var skName = spriteKinds[skIdx];
        var skItems = spriteBuckets[skName] || [];
        spriteCounts[skName] = skItems.length;
        if (skItems.length === 0 || !spriteMapData[skName]) continue;

        var img = new global.Image();
        var tex = this._track(new THREE.Texture(img));
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.generateMipmaps = false;
        (function (tRef) {
          img.onload = function () { tRef.needsUpdate = true; };
        })(tex);
        img.src = spriteMapData[skName];
        if (img.complete) tex.needsUpdate = true;

        var spMat = this._track(new THREE.MeshBasicMaterial({
          map: tex,
          transparent: true,
          alphaTest: 0.15,
          depthWrite: false,
          side: THREE.DoubleSide
        }));
        var spInstMesh = new THREE.InstancedMesh(spritePlaneGeo, spMat, skItems.length);
        spInstMesh.frustumCulled = false;
        var meshSlotIdx = this._sprite2DMeshes.length;
        this._sprite2DMeshes.push(spInstMesh);

        for (var sj = 0; sj < skItems.length; sj++) {
          var sItm = skItems[sj];
          var baseY = 0.16 + sItm.scale * 0.50;
          spInstMesh.setMatrixAt(sj, makeMatrix(sItm.x, baseY, sItm.z, 0, 0, 0, sItm.scale, sItm.scale, sItm.scale));
          this._animated2DSprites.push({
            kind: skName,
            meshIdx: meshSlotIdx,
            instIdx: sj,
            x: sItm.x,
            baseY: baseY,
            z: sItm.z,
            scale: sItm.scale,
            speed: sItm.speed,
            rotSpeed: sItm.rotSpeed,
            phase: sItm.phase,
            isFruit: !!fruitSet[skName]
          });
          allSpriteShadowList.push({ x: sItm.x, z: sItm.z, scale: sItm.scale });
        }
        spInstMesh.instanceMatrix.needsUpdate = true;
        this.worldGroup.add(spInstMesh);
      }

      if (allSpriteShadowList.length > 0) {
        var shGeo = this._track(new THREE.CircleGeometry(0.46, 14));
        shGeo.rotateX(-Math.PI / 2);
        var shMat = this._track(new THREE.MeshBasicMaterial({
          color: 0x0f172a,
          transparent: true,
          opacity: 0.28,
          depthWrite: false
        }));
        var shMesh = new THREE.InstancedMesh(shGeo, shMat, allSpriteShadowList.length);
        shMesh.frustumCulled = false;
        for (var shi = 0; shi < allSpriteShadowList.length; shi++) {
          var shItm = allSpriteShadowList[shi];
          shMesh.setMatrixAt(shi, makeMatrix(shItm.x, 0.145, shItm.z, 0, 0, 0, shItm.scale * 0.78, 1, shItm.scale * 0.62));
        }
        shMesh.instanceMatrix.needsUpdate = true;
        this._sprite2DShadowMesh = shMesh;
        this.worldGroup.add(shMesh);
      }
    }
    this._sceneryCounts.sprites = this._animated2DSprites.length;

    // Debug metadata for automated overlap & placement verification
    this._sceneryDebug = {
      mountains: mtnList.map(function (m) { return { x: m.x, z: m.z, r: m.r, h: m.h }; }),
      sakura: sakuraList.map(function (sk) { return { x: sk.x, z: sk.z, s: sk.s }; }),
      fujiPos: fujiPosDebug,
      staticPropCounts: staticPropCounts,
      spriteCounts: spriteCounts,
      sprites: this._animated2DSprites.map(function (sp) { return { kind: sp.kind, x: sp.x, z: sp.z, scale: sp.scale }; })
    };

    this._applyQualitySceneryCounts(preset);
  };

  Renderer3D.prototype._applyQualitySceneryCounts = function (preset) {
    var density = preset && typeof preset.treeDensity === 'number' ? preset.treeDensity : 1.0;
    var bRatio = preset && preset.buildingDetail === 'low' ? 0.58 : 1.0;

    var tc = Math.max(0, Math.floor(this._sceneryCounts.trees * density));
    if (this._foliageMesh) this._foliageMesh.count = tc;
    if (this._treeTrunkMesh) this._treeTrunkMesh.count = tc;

    var pc = Math.max(0, Math.floor(this._sceneryCounts.pines * density));
    if (this._pineMesh) this._pineMesh.count = pc;
    if (this._pineTrunkMesh) this._pineTrunkMesh.count = pc;

    var sc = Math.max(0, Math.floor(this._sceneryCounts.sakura * density));
    if (this._sakuraMesh) this._sakuraMesh.count = sc;
    if (this._sakuraTrunkMesh) this._sakuraTrunkMesh.count = sc;

    if (this._buildingBodyMesh) {
      var bc = Math.max(0, Math.floor(this._sceneryCounts.buildings * bRatio));
      this._buildingBodyMesh.count = bc;
      if (this._buildingTopMesh) this._buildingTopMesh.count = bc;
      if (this._buildingRoofDetailMesh && Array.isArray(this._officeBuildingIndices)) {
        var rc = 0;
        for (var oi = 0; oi < this._officeBuildingIndices.length; oi++) {
          if (this._officeBuildingIndices[oi] < bc) rc++;
        }
        this._buildingRoofDetailMesh.count = rc;
      }
    }
  };

  // ---------------------------------------------------------------------------
  // Dynamic Entities: 3-Car Deformed Express/Shinkansen Trains (~1.4x scale!)
  // ---------------------------------------------------------------------------
  Renderer3D.prototype._buildTrains = function () {
    var THREE = global.THREE;
    var maxPlayers = (Momo.Config && Momo.Config.MAX_PLAYERS) || 8;
    this._maxPlayers = maxPlayers;
    var pColors = (Momo.Config && Momo.Config.PLAYER_COLORS) || [
      { hexNum: 0x1d7ff2 },
      { hexNum: 0xef3b3b },
      { hexNum: 0xf2b705 },
      { hexNum: 0x1eb955 },
      { hexNum: 0x9333ea },
      { hexNum: 0xf97316 },
      { hexNum: 0x06b6d4 },
      { hexNum: 0xec4899 }
    ];

    this._trains = [];
    for (var i = 0; i < maxPlayers; i++) {
      var colorHex = pColors[i] ? pColors[i].hexNum : 0x1d7ff2;
      var root = new THREE.Group();
      root.visible = false;

      var bodyParts = [];
      // Car 1 (Front bullet express locomotive)
      var nose = new THREE.SphereGeometry(0.24, 10, 8);
      var car1 = new THREE.BoxGeometry(0.46, 0.34, 0.62);
      var stripe1 = new THREE.BoxGeometry(0.48, 0.11, 0.58);
      var roof1 = new THREE.BoxGeometry(0.40, 0.07, 0.56);
      var glass = new THREE.BoxGeometry(0.38, 0.12, 0.18);
      var lamp = new THREE.SphereGeometry(0.06, 6, 6);
      var skirt = new THREE.BoxGeometry(0.48, 0.10, 1.98);

      // Car 2 (Middle passenger coach)
      var car2 = new THREE.BoxGeometry(0.44, 0.32, 0.56);
      var stripe2 = new THREE.BoxGeometry(0.46, 0.11, 0.50);
      var roof2 = new THREE.BoxGeometry(0.38, 0.06, 0.52);

      // Car 3 (Rear passenger coach)
      var car3 = new THREE.BoxGeometry(0.44, 0.32, 0.56);
      var stripe3 = new THREE.BoxGeometry(0.46, 0.11, 0.50);
      var roof3 = new THREE.BoxGeometry(0.38, 0.06, 0.52);

      // Chassis undercarriage
      bodyParts.push({ geo: skirt, color: 0x1e293b, matrix: makeMatrix(0, 0.07, -0.10) });

      // Lead car (+Z forward)
      bodyParts.push({ geo: nose, color: colorHex, matrix: makeMatrix(0, 0.25, 0.80, 0, 0, 0, 0.92, 0.72, 1.25) });
      bodyParts.push({ geo: car1, color: colorHex, matrix: makeMatrix(0, 0.27, 0.48) });
      bodyParts.push({ geo: stripe1, color: 0xffffff, matrix: makeMatrix(0, 0.31, 0.48) });
      bodyParts.push({ geo: roof1, color: 0xf8fafc, matrix: makeMatrix(0, 0.46, 0.48) });
      bodyParts.push({ geo: glass, color: 0x0f172a, matrix: makeMatrix(0, 0.37, 0.74, -0.25, 0, 0) });
      bodyParts.push({ geo: lamp, color: 0xfde047, matrix: makeMatrix(-0.14, 0.22, 1.00) });
      bodyParts.push({ geo: lamp, color: 0xfde047, matrix: makeMatrix(0.14, 0.22, 1.00) });

      // Car 2 (Middle)
      bodyParts.push({ geo: car2, color: colorHex, matrix: makeMatrix(0, 0.26, -0.18) });
      bodyParts.push({ geo: stripe2, color: 0xffffff, matrix: makeMatrix(0, 0.30, -0.18) });
      bodyParts.push({ geo: roof2, color: 0xf8fafc, matrix: makeMatrix(0, 0.44, -0.18) });

      // Car 3 (Rear)
      bodyParts.push({ geo: car3, color: colorHex, matrix: makeMatrix(0, 0.26, -0.82) });
      bodyParts.push({ geo: stripe3, color: 0xffffff, matrix: makeMatrix(0, 0.30, -0.82) });
      bodyParts.push({ geo: roof3, color: 0xf8fafc, matrix: makeMatrix(0, 0.44, -0.82) });

      // SL Smokestack funnel on front locomotive roof
      var stackGeo = new THREE.CylinderGeometry(0.068, 0.048, 0.16, 8);
      var stackRimGeo = new THREE.CylinderGeometry(0.078, 0.068, 0.03, 8);
      bodyParts.push({ geo: stackGeo, color: 0x1e293b, matrix: makeMatrix(0, 0.55, 0.64) });
      bodyParts.push({ geo: stackRimGeo, color: 0xfacc15, matrix: makeMatrix(0, 0.635, 0.64) });

      nose.dispose();
      car1.dispose();
      stripe1.dispose();
      roof1.dispose();
      glass.dispose();
      lamp.dispose();
      skirt.dispose();
      car2.dispose();
      stripe2.dispose();
      roof2.dispose();
      car3.dispose();
      stripe3.dispose();
      roof3.dispose();
      stackGeo.dispose();
      stackRimGeo.dispose();

      var trainGeo = this._track(mergeColoredGeometries(bodyParts));
      var trainMat = this._track(new THREE.MeshPhongMaterial({
        vertexColors: true,
        specular: 0xffffff,
        shininess: 55
      }));
      var procTrainMesh = new THREE.Mesh(trainGeo, trainMat);
      procTrainMesh.scale.set(0.95, 1.04, 0.95);

      // Wrapper group lets procedural train show immediately and swap cleanly to train.glb
      var trainMesh = new THREE.Group();
      trainMesh.add(procTrainMesh);
      root.add(trainMesh);

      // SL billowing white steam puffs above front smokestack (hidden in airplane mode)
      var steamGroup = new THREE.Group();
      steamGroup.position.set(0, 0.72, 0.62);
      var puffLower = new THREE.SphereGeometry(0.15, 8, 7);
      var puffUpper = new THREE.SphereGeometry(0.11, 7, 6);
      var steamGeo = this._track(mergePlainGeometries([
        { geo: puffLower, matrix: makeMatrix(0, 0.06, 0) },
        { geo: puffUpper, matrix: makeMatrix(0, 0.24, -0.14) }
      ]));
      puffLower.dispose();
      puffUpper.dispose();
      var steamMat = this._track(new THREE.MeshLambertMaterial({
        color: 0xffffff,
        emissive: 0x334155,
        transparent: true,
        opacity: 0.90
      }));
      steamGroup.add(new THREE.Mesh(steamGeo, steamMat));
      root.add(steamGroup);

      // Sleek 3D Jetliner Airplane model (auto-morphed on air routes)
      var fuseGeo = new THREE.CylinderGeometry(0.19, 0.17, 1.18, 12);
      fuseGeo.rotateX(Math.PI / 2);
      var noseConeGeo = new THREE.ConeGeometry(0.19, 0.42, 12);
      noseConeGeo.rotateX(Math.PI / 2);
      var tailConeGeo = new THREE.ConeGeometry(0.16, 0.34, 12);
      tailConeGeo.rotateX(-Math.PI / 2);
      var cockpitGeo = new THREE.BoxGeometry(0.24, 0.11, 0.20);
      var cheatStripeGeo = new THREE.BoxGeometry(0.39, 0.06, 1.05);
      var wingBoxGeo = new THREE.BoxGeometry(0.76, 0.055, 0.34);
      var podGeo = new THREE.CylinderGeometry(0.065, 0.075, 0.24, 10);
      podGeo.rotateX(Math.PI / 2);
      var vFinGeo = new THREE.BoxGeometry(0.06, 0.40, 0.30);
      var hStabGeo = new THREE.BoxGeometry(0.66, 0.045, 0.18);

      var planeGeo = this._track(mergeColoredGeometries([
        { geo: fuseGeo, color: 0xf8fafc, matrix: makeMatrix(0, 0.24, 0.02) },
        { geo: noseConeGeo, color: 0xf8fafc, matrix: makeMatrix(0, 0.24, 0.80) },
        { geo: tailConeGeo, color: 0xf8fafc, matrix: makeMatrix(0, 0.24, -0.72) },
        { geo: cockpitGeo, color: 0x0f172a, matrix: makeMatrix(0, 0.34, 0.60, -0.25, 0, 0) },
        { geo: cheatStripeGeo, color: colorHex, matrix: makeMatrix(0, 0.24, 0.02) },
        { geo: wingBoxGeo, color: colorHex, matrix: makeMatrix(-0.42, 0.20, -0.02, 0, 0.34, -0.05) },
        { geo: wingBoxGeo, color: colorHex, matrix: makeMatrix(0.42, 0.20, -0.02, 0, -0.34, 0.05) },
        { geo: podGeo, color: 0x334155, matrix: makeMatrix(-0.34, 0.11, 0.04) },
        { geo: podGeo, color: 0x334155, matrix: makeMatrix(0.34, 0.11, 0.04) },
        { geo: vFinGeo, color: colorHex, matrix: makeMatrix(0, 0.48, -0.62, -0.26, 0, 0) },
        { geo: hStabGeo, color: colorHex, matrix: makeMatrix(0, 0.28, -0.64) }
      ]));

      fuseGeo.dispose();
      noseConeGeo.dispose();
      tailConeGeo.dispose();
      cockpitGeo.dispose();
      cheatStripeGeo.dispose();
      wingBoxGeo.dispose();
      podGeo.dispose();
      vFinGeo.dispose();
      hStabGeo.dispose();

      var planeMat = this._track(new THREE.MeshPhongMaterial({
        vertexColors: true,
        specular: 0xffffff,
        shininess: 65
      }));
      var procPlaneMesh = new THREE.Mesh(planeGeo, planeMat);
      var planeMesh = new THREE.Group();
      planeMesh.add(procPlaneMesh);
      planeMesh.scale.set(1.42, 1.42, 1.42);
      planeMesh.visible = false;
      root.add(planeMesh);

      // Cute toy-style Ferry / Cruise Ship 3D model for sea routes & ports (1 merged mesh!)
      var sHull = new THREE.BoxGeometry(0.68, 0.24, 1.24);
      var sBow = new THREE.ConeGeometry(0.48, 0.56, 4);
      sBow.rotateX(Math.PI / 2);
      sBow.rotateZ(Math.PI / 4);
      var sStripe = new THREE.BoxGeometry(0.71, 0.08, 1.18);
      var sDeck = new THREE.BoxGeometry(0.60, 0.06, 1.06);
      var sCabin = new THREE.BoxGeometry(0.50, 0.28, 0.68);
      var sBridge = new THREE.BoxGeometry(0.42, 0.16, 0.34);
      var sWin = new THREE.BoxGeometry(0.44, 0.09, 0.36);
      var sFunnel = new THREE.CylinderGeometry(0.09, 0.11, 0.34, 10);
      var sFunnelTop = new THREE.CylinderGeometry(0.095, 0.095, 0.08, 10);
      var sWake = new THREE.TorusGeometry(0.62, 0.045, 6, 18);
      sWake.rotateX(Math.PI / 2);
      var shipGeo = this._track(mergeColoredGeometries([
        { geo: sHull, color: 0xf8fafc, matrix: makeMatrix(0, 0.14, -0.04) },
        { geo: sBow, color: 0xf8fafc, matrix: makeMatrix(0, 0.14, 0.84, 0, 0, 0, 1.0, 0.52, 1.0) },
        { geo: sStripe, color: colorHex, matrix: makeMatrix(0, 0.14, -0.04) },
        { geo: sDeck, color: 0xd97706, matrix: makeMatrix(0, 0.28, -0.04) },
        { geo: sCabin, color: 0xffffff, matrix: makeMatrix(0, 0.44, -0.10) },
        { geo: sBridge, color: 0xf8fafc, matrix: makeMatrix(0, 0.62, 0.06) },
        { geo: sWin, color: 0x38bdf8, matrix: makeMatrix(0, 0.62, 0.08) },
        { geo: sFunnel, color: colorHex, matrix: makeMatrix(0, 0.74, -0.24, -0.12, 0, 0) },
        { geo: sFunnelTop, color: 0x1e293b, matrix: makeMatrix(0, 0.90, -0.26, -0.12, 0, 0) },
        { geo: sWake, color: 0xe0f2fe, matrix: makeMatrix(0, 0.03, 0.02, 0, 0, 0, 0.85, 1.0, 1.48) }
      ]));
      sHull.dispose(); sBow.dispose(); sStripe.dispose(); sDeck.dispose(); sCabin.dispose();
      sBridge.dispose(); sWin.dispose(); sFunnel.dispose(); sFunnelTop.dispose(); sWake.dispose();
      var shipMat = this._track(new THREE.MeshPhongMaterial({
        vertexColors: true,
        specular: 0xffffff,
        shininess: 55
      }));
      var shipRoot = new THREE.Group();
      shipRoot.add(new THREE.Mesh(shipGeo, shipMat));
      shipRoot.scale.set(1.22, 1.22, 1.22);
      shipRoot.visible = false;
      root.add(shipRoot);

      // Zekkocho gold aura ring
      var auraGeo = this._track(new THREE.TorusGeometry(0.92, 0.075, 8, 24));
      auraGeo.rotateX(Math.PI / 2);
      var auraMat = this._track(new THREE.MeshBasicMaterial({
        color: 0xffd700,
        transparent: true,
        opacity: 0.88
      }));
      var auraMesh = new THREE.Mesh(auraGeo, auraMat);
      auraMesh.position.y = 0.08;
      auraMesh.visible = false;
      root.add(auraMesh);

      // Sea/ground oval drop shadow projected under flying airplane
      var pShadowGeo = this._track(new THREE.CircleGeometry(0.92, 16));
      pShadowGeo.rotateX(-Math.PI / 2);
      var pShadowMat = this._track(new THREE.MeshBasicMaterial({
        color: 0x062044,
        transparent: true,
        opacity: 0.38,
        depthWrite: false
      }));
      var planeShadowMesh = new THREE.Mesh(pShadowGeo, pShadowMat);
      planeShadowMesh.position.y = -0.30;
      planeShadowMesh.visible = false;
      this.scene.add(planeShadowMesh);

      this._trainGroup.add(root);
      this._trains.push({
        slotIdx: i,
        group: root,
        trainMesh: trainMesh,
        procTrainMesh: procTrainMesh,
        glbTrainNode: null,
        planeMesh: planeMesh,
        procPlaneMesh: procPlaneMesh,
        glbPlaneNode: null,
        shipRoot: shipRoot,
        planeShadowMesh: planeShadowMesh,
        steamGroup: steamGroup,
        steamBaseY: 0.72,
        auraMesh: auraMesh,
        nodeId: null,
        yaw: 0,
        isAirMode: false,
        isSeaMode: false
      });
    }

    // Shared soft ground-contact shadow InstancedMesh under trains (1 draw call for all players)
    var tShadowGeo = this._track(new THREE.CircleGeometry(0.86, 16));
    tShadowGeo.rotateX(-Math.PI / 2);
    var tShadowMat = this._track(new THREE.MeshBasicMaterial({
      color: 0x0f172a,
      transparent: true,
      opacity: 0.32,
      depthWrite: false
    }));
    var trainShadowMesh = new THREE.InstancedMesh(tShadowGeo, tShadowMat, maxPlayers);
    trainShadowMesh.frustumCulled = false;
    for (var sIdx = 0; sIdx < maxPlayers; sIdx++) {
      trainShadowMesh.setMatrixAt(sIdx, makeMatrix(0, -80, 0, 0, 0, 0, 0.0001, 0.0001, 0.0001));
    }
    trainShadowMesh.instanceMatrix.needsUpdate = true;
    this._trainGroup.add(trainShadowMesh);
    this._trainShadowMesh = trainShadowMesh;
  };

  Renderer3D.prototype._buildBomby = function () {
    var THREE = global.THREE;
    var root = new THREE.Group();
    root.visible = false;
    var procGroup = new THREE.Group();
    root.add(procGroup);

    var karakusaTex = this._track(createKarakusaTexture());
    var biTex = this._track(createBiHeadbandTexture());

    var torsoGeo = this._track(new THREE.SphereGeometry(0.36, 12, 10));
    var torsoMat = this._track(new THREE.MeshLambertMaterial({ color: 0x3b66a8 }));
    var torsoMesh = new THREE.Mesh(torsoGeo, torsoMat);
    torsoMesh.position.y = 0.34;
    procGroup.add(torsoMesh);

    var armBase = new THREE.SphereGeometry(0.13, 8, 8);
    var armsGeo = this._track(mergePlainGeometries([
      { geo: armBase, matrix: makeMatrix(-0.34, 0.40, 0.08) },
      { geo: armBase, matrix: makeMatrix(0.34, 0.40, 0.08) }
    ]));
    armBase.dispose();
    var armMat = this._track(new THREE.MeshLambertMaterial({ color: 0xffe0c4 }));
    procGroup.add(new THREE.Mesh(armsGeo, armMat));

    var headGeo = this._track(new THREE.SphereGeometry(0.29, 14, 12));
    var headMat = this._track(new THREE.MeshLambertMaterial({ color: 0xffd6b8 }));
    var headMesh = new THREE.Mesh(headGeo, headMat);
    headMesh.position.y = 0.84;
    procGroup.add(headMesh);

    var noseGeo = this._track(new THREE.SphereGeometry(0.085, 8, 8));
    var noseMat = this._track(new THREE.MeshLambertMaterial({ color: 0xef4444 }));
    var noseMesh = new THREE.Mesh(noseGeo, noseMat);
    noseMesh.position.set(0, 0.82, 0.28);
    procGroup.add(noseMesh);

    var eyeBase = new THREE.SphereGeometry(0.065, 8, 8);
    var eyesGeo = this._track(mergePlainGeometries([
      { geo: eyeBase, matrix: makeMatrix(-0.10, 0.87, 0.25) },
      { geo: eyeBase, matrix: makeMatrix(0.10, 0.87, 0.25) }
    ]));
    eyeBase.dispose();
    var eyeMat = this._track(new THREE.MeshBasicMaterial({ color: 0xffffff }));
    procGroup.add(new THREE.Mesh(eyesGeo, eyeMat));

    var pupilBase = new THREE.SphereGeometry(0.032, 6, 6);
    var pupilsGeo = this._track(mergePlainGeometries([
      { geo: pupilBase, matrix: makeMatrix(-0.10, 0.865, 0.305) },
      { geo: pupilBase, matrix: makeMatrix(0.10, 0.865, 0.305) }
    ]));
    pupilBase.dispose();
    var pupilMat = this._track(new THREE.MeshBasicMaterial({ color: 0x111827 }));
    procGroup.add(new THREE.Mesh(pupilsGeo, pupilMat));

    var hoodGeo = this._track(new THREE.SphereGeometry(0.325, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62));
    var hoodMat = this._track(new THREE.MeshLambertMaterial({ map: karakusaTex, color: 0xffffff }));
    var hoodMesh = new THREE.Mesh(hoodGeo, hoodMat);
    hoodMesh.position.y = 0.87;
    hoodMesh.rotation.x = -0.35;
    procGroup.add(hoodMesh);

    var bandGeo = this._track(new THREE.BoxGeometry(0.36, 0.14, 0.08));
    var bandMat = this._track(new THREE.MeshBasicMaterial({ map: biTex }));
    var bandMesh = new THREE.Mesh(bandGeo, bandMat);
    bandMesh.position.set(0, 0.99, 0.295);
    procGroup.add(bandMesh);

    var crownGeo = this._track(new THREE.ConeGeometry(0.28, 0.34, 6));
    var crownMat = this._track(new THREE.MeshLambertMaterial({ color: 0xfacc15 }));
    var crownMesh = new THREE.Mesh(crownGeo, crownMat);
    crownMesh.position.y = 1.24;
    crownMesh.visible = false;
    procGroup.add(crownMesh);

    // Switch-faithful 3D procedural character models (King, Destroy, Mini, Pokon, Big)
    // 1. King Bomby (muscular blue-purple torso & abs, multi-layered roaring flame hair, jeweled gold crown, red royal sash w/ gold trim, studded cuffs, jagged green leaf loincloth w/ white band, fierce eyes + fangs + gold teeth)
    var kbChest = new THREE.CylinderGeometry(0.70, 0.54, 0.80, 14);
    var kbPec = new THREE.SphereGeometry(0.28, 10, 8);
    var kbBelly = new THREE.SphereGeometry(0.56, 12, 10);
    var kbDeltoid = new THREE.SphereGeometry(0.26, 10, 8);
    var kbHead = new THREE.SphereGeometry(0.55, 16, 12);
    var kbJaw = new THREE.BoxGeometry(0.66, 0.24, 0.42);
    var kbNose = new THREE.SphereGeometry(0.11, 8, 8);
    var kbHairBack = new THREE.ConeGeometry(0.56, 0.86, 9);
    var kbFlame = new THREE.ConeGeometry(0.19, 0.62, 7);
    var kbFlameSm = new THREE.ConeGeometry(0.13, 0.42, 6);
    var kbCrownBand = new THREE.CylinderGeometry(0.30, 0.25, 0.15, 12);
    var kbCrownProng = new THREE.ConeGeometry(0.085, 0.24, 5);
    var kbJewel = new THREE.SphereGeometry(0.055, 6, 6);
    var kbSash = new THREE.BoxGeometry(0.24, 0.94, 0.80);
    var kbSashTrim = new THREE.BoxGeometry(0.28, 0.96, 0.76);
    var kbWaist = new THREE.CylinderGeometry(0.58, 0.60, 0.15, 14);
    var kbLeaf = new THREE.ConeGeometry(0.20, 0.42, 4);
    var kbArm = new THREE.CylinderGeometry(0.20, 0.17, 0.64, 10);
    var kbCuff = new THREE.CylinderGeometry(0.22, 0.22, 0.13, 12);
    var kbFist = new THREE.SphereGeometry(0.23, 10, 8);
    var kbLeg = new THREE.CylinderGeometry(0.21, 0.17, 0.44, 10);
    var kbFoot = new THREE.SphereGeometry(0.20, 8, 6);
    var kbEyeW = new THREE.SphereGeometry(0.125, 10, 8);
    var kbIrisR = new THREE.SphereGeometry(0.072, 8, 8);
    var kbPupilK = new THREE.SphereGeometry(0.036, 6, 6);
    var kbBrow = new THREE.BoxGeometry(0.25, 0.07, 0.09);
    var kbMouth = new THREE.BoxGeometry(0.58, 0.20, 0.20);
    var kbGoldTooth = new THREE.BoxGeometry(0.115, 0.12, 0.11);
    var kbFang = new THREE.ConeGeometry(0.06, 0.20, 6);
    var kingParts = [
      { geo: kbChest, color: 0x6336a8, matrix: makeMatrix(0, 0.86, 0) },
      { geo: kbPec, color: 0x7c4cc9, matrix: makeMatrix(-0.24, 1.02, 0.44, 0, 0, 0, 1.05, 0.82, 0.72) },
      { geo: kbPec, color: 0x7c4cc9, matrix: makeMatrix(0.24, 1.02, 0.44, 0, 0, 0, 1.05, 0.82, 0.72) },
      { geo: kbBelly, color: 0x7647bf, matrix: makeMatrix(0, 0.74, 0.18, 0, 0, 0, 1.02, 0.88, 0.88) },
      { geo: kbDeltoid, color: 0x7647bf, matrix: makeMatrix(-0.68, 1.12, 0.04) },
      { geo: kbDeltoid, color: 0x7647bf, matrix: makeMatrix(0.68, 1.12, 0.04) },
      { geo: kbWaist, color: 0xf8fafc, matrix: makeMatrix(0, 0.48, 0) },
      { geo: kbSashTrim, color: 0xfacc15, matrix: makeMatrix(0, 0.86, 0.11, 0, 0, 0.68) },
      { geo: kbSash, color: 0xe11d48, matrix: makeMatrix(0, 0.86, 0.13, 0, 0, 0.68) },
      { geo: kbArm, color: 0x6336a8, matrix: makeMatrix(-0.78, 0.86, 0.10, 0, 0, 0.38) },
      { geo: kbArm, color: 0x6336a8, matrix: makeMatrix(0.78, 0.86, 0.10, 0, 0, -0.38) },
      { geo: kbCuff, color: 0xfacc15, matrix: makeMatrix(-0.90, 0.62, 0.16, 0, 0, 0.38) },
      { geo: kbCuff, color: 0xfacc15, matrix: makeMatrix(0.90, 0.62, 0.16, 0, 0, -0.38) },
      { geo: kbFist, color: 0x7647bf, matrix: makeMatrix(-0.95, 0.48, 0.22) },
      { geo: kbFist, color: 0x7647bf, matrix: makeMatrix(0.95, 0.48, 0.22) },
      { geo: kbLeg, color: 0x6336a8, matrix: makeMatrix(-0.27, 0.24, 0) },
      { geo: kbLeg, color: 0x6336a8, matrix: makeMatrix(0.27, 0.24, 0) },
      { geo: kbFoot, color: 0x582c9c, matrix: makeMatrix(-0.27, 0.06, 0.10, 0, 0, 0, 1.0, 0.55, 1.35) },
      { geo: kbFoot, color: 0x582c9c, matrix: makeMatrix(0.27, 0.06, 0.10, 0, 0, 0, 1.0, 0.55, 1.35) },
      { geo: kbCuff, color: 0xfacc15, matrix: makeMatrix(-0.27, 0.14, 0, 0, 0, 0, 0.92, 1, 0.92) },
      { geo: kbCuff, color: 0xfacc15, matrix: makeMatrix(0.27, 0.14, 0, 0, 0, 0, 0.92, 1, 0.92) },
      { geo: kbHead, color: 0x7647bf, matrix: makeMatrix(0, 1.58, 0.04) },
      { geo: kbJaw, color: 0x6b3eb3, matrix: makeMatrix(0, 1.36, 0.28) },
      { geo: kbNose, color: 0xa855f7, matrix: makeMatrix(0, 1.54, 0.54, 0, 0, 0, 1.15, 0.85, 0.85) },
      // Multi-layered roaring flame hair (crimson outer, fiery orange mid, bright gold core)
      { geo: kbHairBack, color: 0xdc2626, matrix: makeMatrix(0, 2.06, -0.15, -0.35, 0, 0) },
      { geo: kbFlame, color: 0xef4444, matrix: makeMatrix(-0.48, 1.94, -0.02, 0, 0, 0.68) },
      { geo: kbFlame, color: 0xef4444, matrix: makeMatrix(0.48, 1.94, -0.02, 0, 0, -0.68) },
      { geo: kbFlameSm, color: 0xef4444, matrix: makeMatrix(-0.52, 1.72, -0.08, 0, 0, 0.95) },
      { geo: kbFlameSm, color: 0xef4444, matrix: makeMatrix(0.52, 1.72, -0.08, 0, 0, -0.95) },
      { geo: kbFlame, color: 0xf97316, matrix: makeMatrix(-0.25, 2.22, -0.04, -0.18, 0, 0.30) },
      { geo: kbFlame, color: 0xf97316, matrix: makeMatrix(0.25, 2.22, -0.04, -0.18, 0, -0.30) },
      { geo: kbFlame, color: 0xfacc15, matrix: makeMatrix(0, 2.40, -0.04, -0.12, 0, 0) },
      { geo: kbFlameSm, color: 0xfef08a, matrix: makeMatrix(0, 2.24, 0.04, -0.05, 0, 0) },
      // Jeweled royal crown
      { geo: kbCrownBand, color: 0xfacc15, matrix: makeMatrix(0, 2.08, 0.18, 0.16, 0, 0) },
      { geo: kbCrownProng, color: 0xfde047, matrix: makeMatrix(-0.17, 2.22, 0.22) },
      { geo: kbCrownProng, color: 0xfde047, matrix: makeMatrix(0, 2.27, 0.29) },
      { geo: kbCrownProng, color: 0xfde047, matrix: makeMatrix(0.17, 2.22, 0.22) },
      { geo: kbJewel, color: 0xef4444, matrix: makeMatrix(0, 2.09, 0.46) },
      { geo: kbJewel, color: 0x38bdf8, matrix: makeMatrix(-0.18, 2.08, 0.40) },
      { geo: kbJewel, color: 0x38bdf8, matrix: makeMatrix(0.18, 2.08, 0.40) },
      // Fierce eyes, angled red brows, grinning jaw w/ gold teeth & sharp fangs
      { geo: kbBrow, color: 0xe11d48, matrix: makeMatrix(-0.21, 1.78, 0.52, 0, 0, -0.28) },
      { geo: kbBrow, color: 0xe11d48, matrix: makeMatrix(0.21, 1.78, 0.52, 0, 0, 0.28) },
      { geo: kbEyeW, color: 0xffffff, matrix: makeMatrix(-0.20, 1.66, 0.49) },
      { geo: kbEyeW, color: 0xffffff, matrix: makeMatrix(0.20, 1.66, 0.49) },
      { geo: kbIrisR, color: 0xdc2626, matrix: makeMatrix(-0.19, 1.65, 0.57) },
      { geo: kbIrisR, color: 0xdc2626, matrix: makeMatrix(0.19, 1.65, 0.57) },
      { geo: kbPupilK, color: 0x111827, matrix: makeMatrix(-0.19, 1.65, 0.63) },
      { geo: kbPupilK, color: 0x111827, matrix: makeMatrix(0.19, 1.65, 0.63) },
      { geo: kbMouth, color: 0x2e1065, matrix: makeMatrix(0, 1.36, 0.49) },
      { geo: kbGoldTooth, color: 0xfacc15, matrix: makeMatrix(-0.08, 1.37, 0.57) },
      { geo: kbGoldTooth, color: 0xfacc15, matrix: makeMatrix(0.08, 1.37, 0.57) },
      { geo: kbFang, color: 0xffffff, matrix: makeMatrix(-0.23, 1.32, 0.56, Math.PI, 0, 0) },
      { geo: kbFang, color: 0xffffff, matrix: makeMatrix(0.23, 1.32, 0.56, Math.PI, 0, 0) },
      { geo: kbFang, color: 0xffffff, matrix: makeMatrix(-0.14, 1.30, 0.56, 0, 0, 0, 0.75, 0.75, 0.75) },
      { geo: kbFang, color: 0xffffff, matrix: makeMatrix(0.14, 1.30, 0.56, 0, 0, 0, 0.75, 0.75, 0.75) }
    ];
    for (var kli = 0; kli < 10; kli++) {
      var kla = (kli / 10) * Math.PI * 2;
      kingParts.push({
        geo: kbLeaf,
        color: kli % 2 === 0 ? 0x16a34a : 0x15803d,
        matrix: makeMatrix(Math.sin(kla) * 0.54, 0.33, Math.cos(kla) * 0.54, Math.PI, 0, -Math.sin(kla) * 0.28)
      });
    }
    var kingGeo = this._track(mergeColoredGeometries(kingParts));
    kbChest.dispose(); kbPec.dispose(); kbBelly.dispose(); kbDeltoid.dispose();
    kbHead.dispose(); kbJaw.dispose(); kbNose.dispose(); kbHairBack.dispose();
    kbFlame.dispose(); kbFlameSm.dispose(); kbCrownBand.dispose(); kbCrownProng.dispose();
    kbJewel.dispose(); kbSash.dispose(); kbSashTrim.dispose(); kbWaist.dispose();
    kbLeaf.dispose(); kbArm.dispose(); kbCuff.dispose(); kbFist.dispose();
    kbLeg.dispose(); kbFoot.dispose(); kbEyeW.dispose(); kbIrisR.dispose();
    kbPupilK.dispose(); kbBrow.dispose(); kbMouth.dispose(); kbGoldTooth.dispose(); kbFang.dispose();
    var kingMat = this._track(new THREE.MeshLambertMaterial({ vertexColors: true }));
    var kingProcGroup = new THREE.Group();
    kingProcGroup.add(new THREE.Mesh(kingGeo, kingMat));
    kingProcGroup.rotation.x = -0.18;
    kingProcGroup.visible = false;
    root.add(kingProcGroup);
    this._kingProcGroup = kingProcGroup;

    // 2. Destroy-go (charcoal-iron riveted chassis, spoked red-rimmed wheels + side rods, purple tiled cab roof & boiler bands, wine-red side fins w/ gold trim, SL demon face w/ glowing eyes + brow + ivory tusks, slatted crimson cowcatcher, erupting fire smokestack)
    var dkChassis = new THREE.BoxGeometry(1.22, 0.32, 1.94);
    var dkBoiler = new THREE.CylinderGeometry(0.55, 0.55, 1.50, 16);
    dkBoiler.rotateX(Math.PI / 2);
    var dkBand = new THREE.CylinderGeometry(0.575, 0.575, 0.08, 16);
    dkBand.rotateX(Math.PI / 2);
    var dkFace = new THREE.CylinderGeometry(0.60, 0.58, 0.26, 16);
    dkFace.rotateX(Math.PI / 2);
    var dkFin = new THREE.BoxGeometry(0.14, 0.58, 1.20);
    var dkFinTrim = new THREE.BoxGeometry(0.16, 0.08, 1.24);
    var dkStack = new THREE.CylinderGeometry(0.20, 0.15, 0.56, 12);
    var dkCollar = new THREE.CylinderGeometry(0.25, 0.25, 0.11, 12);
    var dkSpike = new THREE.ConeGeometry(0.075, 0.20, 5);
    var dkFlame = new THREE.ConeGeometry(0.21, 0.64, 7);
    var dkHeadlight = new THREE.CylinderGeometry(0.16, 0.16, 0.18, 12);
    dkHeadlight.rotateX(Math.PI / 2);
    var dkTusk = new THREE.ConeGeometry(0.088, 0.50, 8);
    var dkCow = new THREE.ConeGeometry(0.48, 0.48, 4);
    var dkWheel = new THREE.CylinderGeometry(0.27, 0.27, 1.32, 14);
    dkWheel.rotateZ(Math.PI / 2);
    var dkWheelRim = new THREE.CylinderGeometry(0.21, 0.21, 1.35, 12);
    dkWheelRim.rotateZ(Math.PI / 2);
    var dkRod = new THREE.BoxGeometry(0.07, 0.09, 1.32);
    var dkCab = new THREE.BoxGeometry(1.16, 0.74, 0.68);
    var dkCabWin = new THREE.BoxGeometry(1.20, 0.28, 0.32);
    var dkRoof = createGableRoofGeometry(1.36, 0.26, 0.84);
    var dkBrow = new THREE.BoxGeometry(0.24, 0.08, 0.10);
    var dkMouth = new THREE.BoxGeometry(0.56, 0.18, 0.16);
    var dkTooth = new THREE.BoxGeometry(0.09, 0.10, 0.08);
    var dkEye = new THREE.SphereGeometry(0.11, 10, 8);
    var destroyGeo = this._track(mergeColoredGeometries([
      { geo: dkChassis, color: 0x1e293b, matrix: makeMatrix(0, 0.34, 0) },
      { geo: dkWheel, color: 0x334155, matrix: makeMatrix(0, 0.27, -0.58) },
      { geo: dkWheel, color: 0x334155, matrix: makeMatrix(0, 0.27, 0.04) },
      { geo: dkWheel, color: 0x334155, matrix: makeMatrix(0, 0.27, 0.64) },
      { geo: dkWheelRim, color: 0xdc2626, matrix: makeMatrix(0, 0.27, -0.58) },
      { geo: dkWheelRim, color: 0xdc2626, matrix: makeMatrix(0, 0.27, 0.04) },
      { geo: dkWheelRim, color: 0xdc2626, matrix: makeMatrix(0, 0.27, 0.64) },
      { geo: dkRod, color: 0xfacc15, matrix: makeMatrix(-0.69, 0.27, 0.03) },
      { geo: dkRod, color: 0xfacc15, matrix: makeMatrix(0.69, 0.27, 0.03) },
      { geo: dkBoiler, color: 0x581c87, matrix: makeMatrix(0, 0.88, 0.10) },
      { geo: dkBand, color: 0xfacc15, matrix: makeMatrix(0, 0.88, -0.15) },
      { geo: dkBand, color: 0xfacc15, matrix: makeMatrix(0, 0.88, 0.35) },
      { geo: dkBand, color: 0xfacc15, matrix: makeMatrix(0, 0.88, 0.72) },
      { geo: dkCab, color: 0x1e293b, matrix: makeMatrix(0, 1.08, -0.56) },
      { geo: dkCabWin, color: 0xf97316, matrix: makeMatrix(0, 1.18, -0.54) },
      { geo: dkRoof, color: 0x6d28d9, matrix: makeMatrix(0, 1.44, -0.56) },
      { geo: dkFin, color: 0x9f1239, matrix: makeMatrix(-0.64, 0.88, 0.24, -0.14, 0.12, 0) },
      { geo: dkFin, color: 0x9f1239, matrix: makeMatrix(0.64, 0.88, 0.24, -0.14, -0.12, 0) },
      { geo: dkFinTrim, color: 0xfacc15, matrix: makeMatrix(-0.66, 1.16, 0.26, -0.14, 0.12, 0) },
      { geo: dkFinTrim, color: 0xfacc15, matrix: makeMatrix(0.66, 1.16, 0.26, -0.14, -0.12, 0) },
      { geo: dkFace, color: 0x6d28d9, matrix: makeMatrix(0, 0.90, 0.90) },
      { geo: dkHeadlight, color: 0xfde047, matrix: makeMatrix(0, 1.36, 0.98) },
      { geo: dkBrow, color: 0xfacc15, matrix: makeMatrix(-0.22, 1.14, 1.04, 0, 0, -0.28) },
      { geo: dkBrow, color: 0xfacc15, matrix: makeMatrix(0.22, 1.14, 1.04, 0, 0, 0.28) },
      { geo: dkEye, color: 0xef4444, matrix: makeMatrix(-0.21, 1.01, 1.04) },
      { geo: dkEye, color: 0xef4444, matrix: makeMatrix(0.21, 1.01, 1.04) },
      { geo: dkMouth, color: 0x1e0836, matrix: makeMatrix(0, 0.74, 1.02) },
      { geo: dkTooth, color: 0xfacc15, matrix: makeMatrix(-0.10, 0.74, 1.10) },
      { geo: dkTooth, color: 0xfacc15, matrix: makeMatrix(0.10, 0.74, 1.10) },
      { geo: dkTusk, color: 0xf8fafc, matrix: makeMatrix(-0.36, 0.68, 1.16, Math.PI * 0.42, 0.24, 0) },
      { geo: dkTusk, color: 0xf8fafc, matrix: makeMatrix(0.36, 0.68, 1.16, Math.PI * 0.42, -0.24, 0) },
      { geo: dkCow, color: 0xdc2626, matrix: makeMatrix(0, 0.28, 1.16, Math.PI / 2, Math.PI / 4, 0, 1.30, 0.94, 0.74) },
      { geo: dkStack, color: 0x6d28d9, matrix: makeMatrix(0, 1.62, 0.42) },
      { geo: dkCollar, color: 0xfacc15, matrix: makeMatrix(0, 1.80, 0.42) },
      { geo: dkSpike, color: 0xfde047, matrix: makeMatrix(-0.20, 1.90, 0.42, 0, 0, 0.35) },
      { geo: dkSpike, color: 0xfde047, matrix: makeMatrix(0.20, 1.90, 0.42, 0, 0, -0.35) },
      { geo: dkSpike, color: 0xfde047, matrix: makeMatrix(0, 1.90, 0.60, 0.35, 0, 0) },
      { geo: dkFlame, color: 0xf97316, matrix: makeMatrix(0, 2.12, 0.42) },
      { geo: dkFlame, color: 0xef4444, matrix: makeMatrix(-0.10, 2.04, 0.40, 0, 0, 0.28, 0.85, 0.88, 0.85) },
      { geo: dkFlame, color: 0xfacc15, matrix: makeMatrix(0.08, 2.22, 0.44, 0, 0, -0.22, 0.68, 0.80, 0.68) }
    ]));
    dkChassis.dispose(); dkBoiler.dispose(); dkBand.dispose(); dkFace.dispose(); dkFin.dispose();
    dkFinTrim.dispose(); dkStack.dispose(); dkCollar.dispose(); dkSpike.dispose(); dkFlame.dispose();
    dkHeadlight.dispose(); dkTusk.dispose(); dkCow.dispose(); dkWheel.dispose(); dkWheelRim.dispose();
    dkRod.dispose(); dkCab.dispose(); dkCabWin.dispose(); dkRoof.dispose(); dkBrow.dispose();
    dkMouth.dispose(); dkTooth.dispose(); dkEye.dispose();
    var destroyMat = this._track(new THREE.MeshLambertMaterial({ vertexColors: true }));
    var destroyProcGroup = new THREE.Group();
    destroyProcGroup.add(new THREE.Mesh(destroyGeo, destroyMat));
    destroyProcGroup.rotation.x = -0.14;
    destroyProcGroup.visible = false;
    root.add(destroyProcGroup);
    this._destroyProcGroup = destroyProcGroup;

    // 3. Mini Bomby (baby sitting on glossy white duck potty w/ sculpted tail/wings & orange beak, puffy white diaper, green 'bi' romper + white collar, yellow pacifier w/ ring, glossy eyes + catchlights, brown topknot + red bow hair-tie, tiny feathered white wings)
    var mpDuckBody = new THREE.SphereGeometry(0.47, 16, 12);
    var mpDuckRim = new THREE.CylinderGeometry(0.39, 0.45, 0.14, 14);
    var mpDuckHead = new THREE.SphereGeometry(0.25, 14, 10);
    var mpDuckBill = new THREE.BoxGeometry(0.26, 0.085, 0.24);
    var mpDuckTail = new THREE.ConeGeometry(0.15, 0.28, 8);
    var mpDuckWing = new THREE.SphereGeometry(0.16, 10, 8);
    var mpDiaper = new THREE.SphereGeometry(0.34, 14, 10);
    var mpRomper = new THREE.CylinderGeometry(0.26, 0.33, 0.46, 14);
    var mpCollar = new THREE.CylinderGeometry(0.29, 0.32, 0.095, 14);
    var mpBiBadge = new THREE.CylinderGeometry(0.11, 0.11, 0.05, 12);
    mpBiBadge.rotateX(Math.PI / 2);
    var mpArm = new THREE.CylinderGeometry(0.085, 0.085, 0.33, 8);
    var mpHand = new THREE.SphereGeometry(0.095, 8, 8);
    var mpWing = new THREE.SphereGeometry(0.18, 10, 8);
    var mpHead = new THREE.SphereGeometry(0.45, 16, 12);
    var mpEar = new THREE.SphereGeometry(0.09, 8, 8);
    var mpCheek = new THREE.SphereGeometry(0.095, 8, 8);
    var mpEye = new THREE.SphereGeometry(0.062, 10, 8);
    var mpEyeShine = new THREE.SphereGeometry(0.022, 6, 6);
    var mpPacifier = new THREE.CylinderGeometry(0.115, 0.115, 0.08, 12);
    mpPacifier.rotateX(Math.PI / 2);
    var mpPacRing = new THREE.TorusGeometry(0.085, 0.022, 6, 12);
    var mpTie = new THREE.SphereGeometry(0.095, 8, 8);
    var mpBow = new THREE.BoxGeometry(0.24, 0.09, 0.08);
    var mpKnot = new THREE.ConeGeometry(0.15, 0.28, 10);
    var miniGeo = this._track(mergeColoredGeometries([
      { geo: mpDuckBody, color: 0xf8fafc, matrix: makeMatrix(0, 0.28, -0.02, 0, 0, 0, 1.02, 0.64, 1.26) },
      { geo: mpDuckRim, color: 0x38bdf8, matrix: makeMatrix(0, 0.46, -0.04) },
      { geo: mpDuckHead, color: 0xf8fafc, matrix: makeMatrix(0, 0.56, 0.48) },
      { geo: mpDuckBill, color: 0xf97316, matrix: makeMatrix(0, 0.52, 0.72) },
      { geo: mpDuckTail, color: 0xf8fafc, matrix: makeMatrix(0, 0.42, -0.58, -0.78, 0, 0) },
      { geo: mpDuckWing, color: 0xe2e8f0, matrix: makeMatrix(-0.44, 0.30, -0.04, 0, 0, 0.18, 0.5, 0.75, 1.35) },
      { geo: mpDuckWing, color: 0xe2e8f0, matrix: makeMatrix(0.44, 0.30, -0.04, 0, 0, -0.18, 0.5, 0.75, 1.35) },
      { geo: mpEye, color: 0x111827, matrix: makeMatrix(-0.12, 0.63, 0.66, 0, 0, 0, 0.78, 0.78, 0.78) },
      { geo: mpEye, color: 0x111827, matrix: makeMatrix(0.12, 0.63, 0.66, 0, 0, 0, 0.78, 0.78, 0.78) },
      { geo: mpDiaper, color: 0xffffff, matrix: makeMatrix(0, 0.58, -0.04, 0, 0, 0, 1.02, 0.80, 1.02) },
      { geo: mpRomper, color: 0x22c55e, matrix: makeMatrix(0, 0.80, -0.04) },
      { geo: mpCollar, color: 0xffffff, matrix: makeMatrix(0, 1.01, -0.04) },
      { geo: mpBiBadge, color: 0xfacc15, matrix: makeMatrix(0, 0.80, 0.28) },
      { geo: mpArm, color: 0xffdfc4, matrix: makeMatrix(-0.35, 0.86, 0.06, 0, 0, 0.52) },
      { geo: mpArm, color: 0xffdfc4, matrix: makeMatrix(0.35, 0.86, 0.06, 0, 0, -0.52) },
      { geo: mpHand, color: 0xffdfc4, matrix: makeMatrix(-0.48, 0.74, 0.09) },
      { geo: mpHand, color: 0xffdfc4, matrix: makeMatrix(0.48, 0.74, 0.09) },
      { geo: mpWing, color: 0xf8fafc, matrix: makeMatrix(-0.24, 0.90, -0.34, 0, 0.35, 0.25, 1.35, 0.82, 0.34) },
      { geo: mpWing, color: 0xf8fafc, matrix: makeMatrix(0.24, 0.90, -0.34, 0, -0.35, -0.25, 1.35, 0.82, 0.34) },
      { geo: mpHead, color: 0xffdfc4, matrix: makeMatrix(0, 1.40, 0.02) },
      { geo: mpEar, color: 0xffcfa8, matrix: makeMatrix(-0.44, 1.38, 0.0) },
      { geo: mpEar, color: 0xffcfa8, matrix: makeMatrix(0.44, 1.38, 0.0) },
      { geo: mpCheek, color: 0xfb7185, matrix: makeMatrix(-0.25, 1.29, 0.37) },
      { geo: mpCheek, color: 0xfb7185, matrix: makeMatrix(0.25, 1.29, 0.37) },
      { geo: mpEye, color: 0x111827, matrix: makeMatrix(-0.15, 1.42, 0.43) },
      { geo: mpEye, color: 0x111827, matrix: makeMatrix(0.15, 1.42, 0.43) },
      { geo: mpEyeShine, color: 0xffffff, matrix: makeMatrix(-0.17, 1.45, 0.48) },
      { geo: mpEyeShine, color: 0xffffff, matrix: makeMatrix(0.13, 1.45, 0.48) },
      { geo: mpPacifier, color: 0xfacc15, matrix: makeMatrix(0, 1.25, 0.47) },
      { geo: mpPacRing, color: 0xfde047, matrix: makeMatrix(0, 1.18, 0.52, 0.35, 0, 0) },
      { geo: mpTie, color: 0xef4444, matrix: makeMatrix(0, 1.83, 0.0) },
      { geo: mpBow, color: 0xef4444, matrix: makeMatrix(0, 1.84, 0.05) },
      { geo: mpKnot, color: 0x5c3a21, matrix: makeMatrix(0, 1.98, 0.0) }
    ]));
    mpDuckBody.dispose(); mpDuckRim.dispose(); mpDuckHead.dispose(); mpDuckBill.dispose();
    mpDuckTail.dispose(); mpDuckWing.dispose(); mpDiaper.dispose(); mpRomper.dispose();
    mpCollar.dispose(); mpBiBadge.dispose(); mpArm.dispose(); mpHand.dispose();
    mpWing.dispose(); mpHead.dispose(); mpEar.dispose(); mpCheek.dispose();
    mpEye.dispose(); mpEyeShine.dispose(); mpPacifier.dispose(); mpPacRing.dispose();
    mpTie.dispose(); mpBow.dispose(); mpKnot.dispose();
    var miniMat = this._track(new THREE.MeshLambertMaterial({ vertexColors: true }));
    var miniProcGroup = new THREE.Group();
    miniProcGroup.add(new THREE.Mesh(miniGeo, miniMat));
    miniProcGroup.visible = false;
    root.add(miniProcGroup);
    this._miniProcGroup = miniProcGroup;

    // 4. Pokon (pale-blue/lavender imp, sculpted purple swirl hair curls, lotus gold crown, ornate gold neck collar + emerald gem, magenta cloth, 8-petal gold sun staff + orbiting wind rings)
    var pkTorso = new THREE.CylinderGeometry(0.27, 0.35, 0.66, 12);
    var pkCloth = new THREE.CylinderGeometry(0.33, 0.42, 0.26, 12);
    var pkCollar = new THREE.TorusGeometry(0.28, 0.065, 8, 16);
    pkCollar.rotateX(Math.PI / 2);
    var pkGem = new THREE.SphereGeometry(0.088, 10, 8);
    var pkArm = new THREE.CylinderGeometry(0.09, 0.08, 0.44, 8);
    var pkCuff = new THREE.CylinderGeometry(0.115, 0.115, 0.085, 10);
    var pkHead = new THREE.SphereGeometry(0.39, 16, 12);
    var pkEar = new THREE.ConeGeometry(0.11, 0.28, 6);
    var pkSwirl = new THREE.SphereGeometry(0.185, 10, 8);
    var pkSwirlRing = new THREE.TorusGeometry(0.14, 0.055, 8, 14);
    var pkCrownBase = new THREE.CylinderGeometry(0.24, 0.17, 0.14, 10);
    var pkPetal = new THREE.ConeGeometry(0.095, 0.24, 5);
    var pkEyeMask = new THREE.SphereGeometry(0.095, 10, 8);
    var pkEyeY = new THREE.SphereGeometry(0.058, 8, 8);
    var pkSmirk = new THREE.BoxGeometry(0.16, 0.04, 0.05);
    var pkPole = new THREE.CylinderGeometry(0.042, 0.045, 1.42, 8);
    var pkSunCenter = new THREE.SphereGeometry(0.125, 10, 8);
    var pkSunPetal = new THREE.ConeGeometry(0.065, 0.18, 5);
    var pokonParts = [
      { geo: pkTorso, color: 0xa5b4fc, matrix: makeMatrix(0, 0.56, 0) },
      { geo: pkCloth, color: 0xe11d48, matrix: makeMatrix(0, 0.36, 0) },
      { geo: pkCollar, color: 0xfacc15, matrix: makeMatrix(0, 0.89, 0) },
      { geo: pkGem, color: 0x10b981, matrix: makeMatrix(0, 0.88, 0.31) },
      { geo: pkArm, color: 0xa5b4fc, matrix: makeMatrix(-0.35, 0.64, 0.06, 0, 0, 0.44) },
      { geo: pkArm, color: 0xa5b4fc, matrix: makeMatrix(0.35, 0.68, 0.12, -0.35, 0, -0.44) },
      { geo: pkCuff, color: 0xfacc15, matrix: makeMatrix(-0.45, 0.50, 0.06, 0, 0, 0.44) },
      { geo: pkCuff, color: 0xfacc15, matrix: makeMatrix(0.45, 0.56, 0.18, -0.35, 0, -0.44) },
      { geo: pkHead, color: 0xa5b4fc, matrix: makeMatrix(0, 1.25, 0.02) },
      { geo: pkEar, color: 0x93c5fd, matrix: makeMatrix(-0.44, 1.29, 0.0, 0, 0, 1.28) },
      { geo: pkEar, color: 0x93c5fd, matrix: makeMatrix(0.44, 1.29, 0.0, 0, 0, -1.28) },
      { geo: pkSwirl, color: 0x6d28d9, matrix: makeMatrix(-0.23, 1.50, 0.19) },
      { geo: pkSwirl, color: 0x6d28d9, matrix: makeMatrix(0.23, 1.50, 0.19) },
      { geo: pkSwirlRing, color: 0x7c3aed, matrix: makeMatrix(-0.26, 1.50, 0.28, 0, 0.3, 0) },
      { geo: pkSwirlRing, color: 0x7c3aed, matrix: makeMatrix(0.26, 1.50, 0.28, 0, -0.3, 0) },
      { geo: pkSwirl, color: 0x5b21b6, matrix: makeMatrix(0, 1.58, -0.06, 0, 0, 0, 1.45, 1.0, 1.25) },
      { geo: pkCrownBase, color: 0xfacc15, matrix: makeMatrix(0, 1.75, 0.02) },
      { geo: pkPetal, color: 0xfde047, matrix: makeMatrix(-0.18, 1.88, 0.04, 0, 0, 0.38) },
      { geo: pkPetal, color: 0xfde047, matrix: makeMatrix(0, 1.92, 0.15) },
      { geo: pkPetal, color: 0xfde047, matrix: makeMatrix(0.18, 1.88, 0.04, 0, 0, -0.38) },
      { geo: pkPetal, color: 0xf59e0b, matrix: makeMatrix(0, 1.89, -0.14, -0.32, 0, 0) },
      { geo: pkEyeMask, color: 0xf472b6, matrix: makeMatrix(-0.14, 1.27, 0.35, 0, 0, 0, 1.25, 0.92, 0.5) },
      { geo: pkEyeMask, color: 0xf472b6, matrix: makeMatrix(0.14, 1.27, 0.35, 0, 0, 0, 1.25, 0.92, 0.5) },
      { geo: pkEyeY, color: 0xfef08a, matrix: makeMatrix(-0.14, 1.27, 0.39) },
      { geo: pkEyeY, color: 0xfef08a, matrix: makeMatrix(0.14, 1.27, 0.39) },
      { geo: pkSmirk, color: 0x881337, matrix: makeMatrix(0, 1.11, 0.38, 0, 0, 0.08) },
      { geo: pkPole, color: 0x92400e, matrix: makeMatrix(0.58, 0.78, 0.24, 0.12, 0, -0.14) },
      { geo: pkSunCenter, color: 0xf97316, matrix: makeMatrix(0.68, 1.52, 0.32) }
    ];
    for (var psp = 0; psp < 8; psp++) {
      var psa = (psp / 8) * Math.PI * 2;
      pokonParts.push({
        geo: pkSunPetal,
        color: psp % 2 === 0 ? 0xfacc15 : 0xfde047,
        matrix: makeMatrix(0.68 + Math.cos(psa) * 0.17, 1.52 + Math.sin(psa) * 0.17, 0.32, 0, 0, psa - Math.PI / 2)
      });
    }
    var pokonGeo = this._track(mergeColoredGeometries(pokonParts));
    pkTorso.dispose(); pkCloth.dispose(); pkCollar.dispose(); pkGem.dispose();
    pkArm.dispose(); pkCuff.dispose(); pkHead.dispose(); pkEar.dispose(); pkSwirl.dispose();
    pkSwirlRing.dispose(); pkCrownBase.dispose(); pkPetal.dispose(); pkEyeMask.dispose();
    pkEyeY.dispose(); pkSmirk.dispose(); pkPole.dispose(); pkSunCenter.dispose(); pkSunPetal.dispose();
    var pokonMat = this._track(new THREE.MeshLambertMaterial({ vertexColors: true }));
    var pokonProcGroup = new THREE.Group();
    pokonProcGroup.add(new THREE.Mesh(pokonGeo, pokonMat));
    var windGeo1 = this._track(new THREE.TorusGeometry(0.76, 0.048, 8, 28, Math.PI * 1.68));
    windGeo1.rotateX(Math.PI / 2);
    var windMat1 = this._track(new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.78 }));
    var windRing1 = new THREE.Mesh(windGeo1, windMat1);
    windRing1.position.y = 0.42;
    windRing1.userData.animRole = 'pokonWind1';
    pokonProcGroup.add(windRing1);
    var windGeo2 = this._track(new THREE.TorusGeometry(0.96, 0.04, 8, 30, Math.PI * 1.55));
    windGeo2.rotateX(Math.PI / 2);
    var windMat2 = this._track(new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.72 }));
    var windRing2 = new THREE.Mesh(windGeo2, windMat2);
    windRing2.position.y = 0.88;
    windRing2.rotation.z = 0.35;
    windRing2.userData.animRole = 'pokonWind2';
    pokonProcGroup.add(windRing2);
    this._pokonWindRings = [windRing1, windRing2];
    pokonProcGroup.rotation.x = -0.14;
    pokonProcGroup.visible = false;
    root.add(pokonProcGroup);
    this._pokonProcGroup = pokonProcGroup;

    // 5. Big Bomby (plump burgundy/maroon robe w/ gold hem trim + drooping hood tipped with detailed mini Earth globe, fluffy white fur collar, shadow hood face w/ wide white eyes + pink-rimmed toothy grin, charcoal gloves, 2 chest pins, giant karakusa green furoshiki bundle)
    var bbSkirt = new THREE.CylinderGeometry(0.56, 0.84, 0.98, 16);
    var bbHem = new THREE.TorusGeometry(0.83, 0.055, 8, 18);
    bbHem.rotateX(Math.PI / 2);
    var bbBelly = new THREE.SphereGeometry(0.69, 14, 12);
    var bbCollar = new THREE.TorusGeometry(0.47, 0.14, 10, 18);
    bbCollar.rotateX(Math.PI / 2);
    var bbHoodOuter = new THREE.SphereGeometry(0.58, 16, 12);
    var bbHoodShadow = new THREE.SphereGeometry(0.43, 12, 10);
    var bbHoodTail = new THREE.ConeGeometry(0.34, 0.68, 10);
    var bbGlobeSea = new THREE.SphereGeometry(0.19, 12, 10);
    var bbGlobeLand = new THREE.SphereGeometry(0.11, 8, 8);
    var bbEyeW = new THREE.SphereGeometry(0.105, 10, 8);
    var bbMouthRim = new THREE.BoxGeometry(0.44, 0.17, 0.10);
    var bbTeeth = new THREE.BoxGeometry(0.36, 0.095, 0.115);
    var bbToothGap = new THREE.BoxGeometry(0.024, 0.10, 0.125);
    var bbGlove = new THREE.SphereGeometry(0.21, 10, 8);
    var bbPin = new THREE.CylinderGeometry(0.088, 0.088, 0.055, 12);
    bbPin.rotateX(Math.PI / 2);
    var bbSack = new THREE.SphereGeometry(0.55, 14, 12);
    var bbSackKnot = new THREE.ConeGeometry(0.16, 0.28, 8);
    var bbSwirl = new THREE.TorusGeometry(0.19, 0.042, 6, 12);
    var bigGeo = this._track(mergeColoredGeometries([
      { geo: bbSkirt, color: 0x6b2737, matrix: makeMatrix(0, 0.49, 0) },
      { geo: bbHem, color: 0xfacc15, matrix: makeMatrix(0, 0.05, 0) },
      { geo: bbBelly, color: 0x7f1d32, matrix: makeMatrix(0, 0.72, 0.08) },
      { geo: bbCollar, color: 0xf8fafc, matrix: makeMatrix(0, 1.19, 0.04) },
      { geo: bbPin, color: 0xfacc15, matrix: makeMatrix(-0.18, 0.96, 0.65) },
      { geo: bbPin, color: 0x38bdf8, matrix: makeMatrix(0.16, 0.94, 0.66) },
      { geo: bbGlove, color: 0x1e293b, matrix: makeMatrix(-0.70, 0.76, 0.28) },
      { geo: bbGlove, color: 0x1e293b, matrix: makeMatrix(0.66, 0.92, 0.22) },
      { geo: bbHoodOuter, color: 0x6b2737, matrix: makeMatrix(0, 1.56, -0.04) },
      { geo: bbHoodTail, color: 0x6b2737, matrix: makeMatrix(0, 2.05, -0.33, -0.78, 0, 0) },
      { geo: bbGlobeSea, color: 0x2563eb, matrix: makeMatrix(0, 2.26, -0.62) },
      { geo: bbGlobeLand, color: 0x22c55e, matrix: makeMatrix(0.08, 2.30, -0.53) },
      { geo: bbGlobeLand, color: 0x16a34a, matrix: makeMatrix(-0.10, 2.22, -0.66, 0, 0, 0, 0.8, 0.7, 0.8) },
      { geo: bbGlobeLand, color: 0xf8fafc, matrix: makeMatrix(0, 2.41, -0.62, 0, 0, 0, 0.75, 0.35, 0.75) },
      { geo: bbHoodShadow, color: 0x0f172a, matrix: makeMatrix(0, 1.51, 0.23) },
      { geo: bbEyeW, color: 0xffffff, matrix: makeMatrix(-0.15, 1.59, 0.60) },
      { geo: bbEyeW, color: 0xffffff, matrix: makeMatrix(0.15, 1.59, 0.60) },
      { geo: bbMouthRim, color: 0xf472b6, matrix: makeMatrix(0, 1.38, 0.60) },
      { geo: bbTeeth, color: 0xffffff, matrix: makeMatrix(0, 1.38, 0.62) },
      { geo: bbToothGap, color: 0x0f172a, matrix: makeMatrix(-0.08, 1.38, 0.63) },
      { geo: bbToothGap, color: 0x0f172a, matrix: makeMatrix(0.08, 1.38, 0.63) },
      // Giant green karakusa furoshiki bundle with top ears & multiple swirl motifs
      { geo: bbSack, color: 0x4d7c0f, matrix: makeMatrix(0.32, 1.18, -0.60, 0, 0, 0, 1.16, 1.06, 0.96) },
      { geo: bbSackKnot, color: 0x65a30d, matrix: makeMatrix(0.18, 1.72, -0.58, 0, 0, 0.42) },
      { geo: bbSackKnot, color: 0x65a30d, matrix: makeMatrix(0.46, 1.72, -0.58, 0, 0, -0.42) },
      { geo: bbSwirl, color: 0xa3e635, matrix: makeMatrix(0.38, 1.20, -1.08) },
      { geo: bbSwirl, color: 0xa3e635, matrix: makeMatrix(0.76, 1.14, -0.62, 0, Math.PI / 2, 0, 0.82, 0.82, 0.82) }
    ]));
    bbSkirt.dispose(); bbHem.dispose(); bbBelly.dispose(); bbCollar.dispose(); bbHoodOuter.dispose();
    bbHoodShadow.dispose(); bbHoodTail.dispose(); bbGlobeSea.dispose(); bbGlobeLand.dispose();
    bbEyeW.dispose(); bbMouthRim.dispose(); bbTeeth.dispose(); bbToothGap.dispose(); bbGlove.dispose();
    bbPin.dispose(); bbSack.dispose(); bbSackKnot.dispose(); bbSwirl.dispose();
    var bigMat = this._track(new THREE.MeshLambertMaterial({ vertexColors: true }));
    var bigProcGroup = new THREE.Group();
    bigProcGroup.add(new THREE.Mesh(bigGeo, bigMat));
    var bigDiceOrbit = new THREE.Group();
    bigDiceOrbit.position.set(0, 1.18, 0);
    bigDiceOrbit.userData.animRole = 'bigDiceOrbit';
    var bdCube = new THREE.BoxGeometry(0.28, 0.28, 0.28);
    var bdPip1 = new THREE.CylinderGeometry(0.068, 0.068, 0.024, 12);
    var bdPip2 = new THREE.CylinderGeometry(0.032, 0.032, 0.024, 8);
    var redWhiteDieGeo = this._track(mergeColoredGeometries([
      { geo: bdCube, color: 0xffffff, matrix: makeMatrix(0, 0, 0) },
      { geo: bdPip1, color: 0xef4444, matrix: makeMatrix(0, 0.145, 0) },
      { geo: bdPip1, color: 0xef4444, matrix: makeMatrix(0, 0, 0.145, Math.PI / 2, 0, 0) },
      { geo: bdPip2, color: 0x111827, matrix: makeMatrix(0.145, 0.055, 0.055, 0, 0, Math.PI / 2) },
      { geo: bdPip2, color: 0x111827, matrix: makeMatrix(0.145, -0.055, -0.055, 0, 0, Math.PI / 2) },
      { geo: bdPip2, color: 0x111827, matrix: makeMatrix(-0.145, 0.055, 0.0, 0, 0, Math.PI / 2) },
      { geo: bdPip2, color: 0x111827, matrix: makeMatrix(-0.145, -0.055, 0.06, 0, 0, Math.PI / 2) }
    ]));
    bdCube.dispose(); bdPip1.dispose(); bdPip2.dispose();
    var dieOrbitMat = this._track(new THREE.MeshLambertMaterial({ vertexColors: true }));
    for (var bdi = 0; bdi < 2; bdi++) {
      var dieMesh = new THREE.Mesh(redWhiteDieGeo, dieOrbitMat);
      var bAngle = bdi * Math.PI;
      dieMesh.position.set(Math.cos(bAngle) * 1.02, 0, Math.sin(bAngle) * 1.02);
      dieMesh.userData.animRole = 'bigOrbitDie';
      bigDiceOrbit.add(dieMesh);
    }
    bigProcGroup.add(bigDiceOrbit);
    this._bigDiceOrbit = bigDiceOrbit;
    bigProcGroup.visible = false;
    root.add(bigProcGroup);
    this._bigProcGroup = bigProcGroup;

    var vortexGeo = this._track(new THREE.RingGeometry(0.75, 1.35, 24));
    vortexGeo.rotateX(-Math.PI / 2);
    var vortexMat = this._track(new THREE.MeshBasicMaterial({
      color: 0x7e22ce,
      transparent: true,
      opacity: 0.74,
      side: THREE.DoubleSide
    }));
    var vortexMesh = new THREE.Mesh(vortexGeo, vortexMat);
    vortexMesh.position.y = 0.26;
    vortexMesh.visible = false;
    this.scene.add(vortexMesh);

    this.scene.add(root);
    this._bombyGroup = root;
    this._bombyProcGroup = procGroup;
    this._bombyGlbNode = null;
    this._kingBombyGlbNode = null;
    this._kingBombyMats = [];
    this._bombyParts = {
      torsoMat: torsoMat,
      headMat: headMat,
      noseMat: noseMat,
      eyeMat: eyeMat,
      hoodMesh: hoodMesh,
      hoodMat: hoodMat,
      bandMesh: bandMesh,
      crownMesh: crownMesh,
      crownMat: crownMat,
      vortexMesh: vortexMesh,
      vortexMat: vortexMat
    };
  };

  Renderer3D.prototype._buildOidon = function () {
    var THREE = global.THREE;
    var root = new THREE.Group();
    root.visible = false;

    // Switch-faithful Oidon: plump sumo silhouette, wisteria kimono + layered light-blue/white collar, crisp white obi w/ knot, warm smiling face w/ thick black inverted-eight brows, chonmage + white cord, adorable Shiba puppy peeking from chest
    var kimonoGeo = new THREE.CylinderGeometry(0.47, 0.68, 0.92, 16);
    var bellyGeo = new THREE.SphereGeometry(0.58, 14, 12);
    var collarB = new THREE.BoxGeometry(0.34, 0.26, 0.14);
    var collarW = new THREE.BoxGeometry(0.25, 0.21, 0.155);
    var obiGeo = new THREE.CylinderGeometry(0.60, 0.62, 0.17, 16);
    var obiKnot = new THREE.BoxGeometry(0.24, 0.18, 0.16);
    var armGeo = new THREE.CylinderGeometry(0.16, 0.15, 0.56, 10);
    var handGeo = new THREE.SphereGeometry(0.14, 8, 8);
    var headGeo = new THREE.SphereGeometry(0.40, 16, 12);
    var earGeo = new THREE.SphereGeometry(0.08, 8, 8);
    var hairGeo = new THREE.SphereGeometry(0.415, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52);
    var mageGeo = new THREE.CylinderGeometry(0.085, 0.115, 0.32, 10);
    var cordGeo = new THREE.CylinderGeometry(0.125, 0.125, 0.065, 10);
    var browGeo = new THREE.BoxGeometry(0.17, 0.07, 0.06);
    var eyeGeo = new THREE.SphereGeometry(0.048, 8, 8);
    var shineGeo = new THREE.SphereGeometry(0.016, 6, 6);
    var noseGeo = new THREE.SphereGeometry(0.06, 8, 8);
    var smileGeo = new THREE.TorusGeometry(0.08, 0.018, 6, 12, Math.PI);
    var cheekGeo = new THREE.SphereGeometry(0.072, 8, 8);
    var pupHead = new THREE.SphereGeometry(0.18, 12, 10);
    var pupMuzzle = new THREE.SphereGeometry(0.098, 10, 8);
    var pupEar = new THREE.ConeGeometry(0.06, 0.135, 6);
    var pupPaw = new THREE.SphereGeometry(0.055, 8, 6);
    var pupDot = new THREE.SphereGeometry(0.026, 6, 6);

    var oidonGeo = this._track(mergeColoredGeometries([
      { geo: kimonoGeo, color: 0x7c5eb8, matrix: makeMatrix(0, 0.46, 0) },
      { geo: bellyGeo, color: 0x8668c2, matrix: makeMatrix(0, 0.45, 0.06, 0, 0, 0, 1.0, 0.85, 0.92) },
      { geo: collarB, color: 0x93c5fd, matrix: makeMatrix(0, 0.84, 0.39) },
      { geo: collarW, color: 0xf8fafc, matrix: makeMatrix(0, 0.84, 0.41) },
      { geo: obiGeo, color: 0xf8fafc, matrix: makeMatrix(0, 0.47, 0) },
      { geo: obiKnot, color: 0xe2e8f0, matrix: makeMatrix(0, 0.47, -0.60) },
      { geo: armGeo, color: 0x7c5eb8, matrix: makeMatrix(-0.56, 0.62, 0.06, 0, 0, 0.38) },
      { geo: armGeo, color: 0x7c5eb8, matrix: makeMatrix(0.56, 0.62, 0.06, 0, 0, -0.38) },
      { geo: handGeo, color: 0xffd7b5, matrix: makeMatrix(-0.68, 0.38, 0.10) },
      { geo: handGeo, color: 0xffd7b5, matrix: makeMatrix(0.68, 0.38, 0.10) },
      { geo: headGeo, color: 0xffd7b5, matrix: makeMatrix(0, 1.22, 0.02) },
      { geo: earGeo, color: 0xffcfa8, matrix: makeMatrix(-0.40, 1.20, 0.0) },
      { geo: earGeo, color: 0xffcfa8, matrix: makeMatrix(0.40, 1.20, 0.0) },
      { geo: hairGeo, color: 0x111827, matrix: makeMatrix(0, 1.26, 0.0, -0.25, 0, 0) },
      { geo: mageGeo, color: 0x111827, matrix: makeMatrix(0, 1.64, 0.02, 0.55, 0, 0) },
      { geo: cordGeo, color: 0xf8fafc, matrix: makeMatrix(0, 1.58, 0.02, 0.55, 0, 0) },
      { geo: browGeo, color: 0x111827, matrix: makeMatrix(-0.145, 1.32, 0.39, 0, 0, -0.28) },
      { geo: browGeo, color: 0x111827, matrix: makeMatrix(0.145, 1.32, 0.39, 0, 0, 0.28) },
      { geo: eyeGeo, color: 0x111827, matrix: makeMatrix(-0.125, 1.22, 0.38) },
      { geo: eyeGeo, color: 0x111827, matrix: makeMatrix(0.125, 1.22, 0.38) },
      { geo: shineGeo, color: 0xffffff, matrix: makeMatrix(-0.135, 1.24, 0.42) },
      { geo: shineGeo, color: 0xffffff, matrix: makeMatrix(0.115, 1.24, 0.42) },
      { geo: noseGeo, color: 0xfdba74, matrix: makeMatrix(0, 1.15, 0.42) },
      { geo: smileGeo, color: 0x7c2d12, matrix: makeMatrix(0, 1.09, 0.39, 0, 0, Math.PI) },
      { geo: cheekGeo, color: 0xfb7185, matrix: makeMatrix(-0.23, 1.12, 0.33) },
      { geo: cheekGeo, color: 0xfb7185, matrix: makeMatrix(0.23, 1.12, 0.33) },
      // Adorable Shiba puppy peeking out of kimono chest
      { geo: pupHead, color: 0xc26d27, matrix: makeMatrix(0, 0.80, 0.52) },
      { geo: pupMuzzle, color: 0xf8fafc, matrix: makeMatrix(0, 0.75, 0.64) },
      { geo: pupEar, color: 0xc26d27, matrix: makeMatrix(-0.13, 0.97, 0.52, 0, 0, 0.24) },
      { geo: pupEar, color: 0xc26d27, matrix: makeMatrix(0.13, 0.97, 0.52, 0, 0, -0.24) },
      { geo: pupPaw, color: 0xf8fafc, matrix: makeMatrix(-0.14, 0.64, 0.61) },
      { geo: pupPaw, color: 0xf8fafc, matrix: makeMatrix(0.14, 0.64, 0.61) },
      { geo: pupDot, color: 0x111827, matrix: makeMatrix(-0.065, 0.82, 0.67) },
      { geo: pupDot, color: 0x111827, matrix: makeMatrix(0.065, 0.82, 0.67) },
      { geo: pupDot, color: 0x111827, matrix: makeMatrix(0, 0.77, 0.72) }
    ]));
    kimonoGeo.dispose(); bellyGeo.dispose(); collarB.dispose(); collarW.dispose(); obiGeo.dispose();
    obiKnot.dispose(); armGeo.dispose(); handGeo.dispose(); headGeo.dispose(); earGeo.dispose();
    hairGeo.dispose(); mageGeo.dispose(); cordGeo.dispose(); browGeo.dispose(); eyeGeo.dispose();
    shineGeo.dispose(); noseGeo.dispose(); smileGeo.dispose(); cheekGeo.dispose();
    pupHead.dispose(); pupMuzzle.dispose(); pupEar.dispose(); pupPaw.dispose(); pupDot.dispose();

    var oidonMat = this._track(new THREE.MeshLambertMaterial({ vertexColors: true }));
    var bodyMesh = new THREE.Mesh(oidonGeo, oidonMat);
    bodyMesh.rotation.x = -0.18;
    root.add(bodyMesh);

    var auraGeo = this._track(new THREE.RingGeometry(0.62, 0.92, 20));
    auraGeo.rotateX(-Math.PI / 2);
    var auraMat = this._track(new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide
    }));
    var auraMesh = new THREE.Mesh(auraGeo, auraMat);
    auraMesh.position.y = 0.06;
    root.add(auraMesh);

    this.scene.add(root);
    this._oidonGroup = root;
    this._oidonAuraMesh = auraMesh;
    this._oidonHolderIdx = -1;
    this._oidonBaseY = 0.36;
  };

  Renderer3D.prototype._buildHelicopter = function () {
    var THREE = global.THREE;
    var root = new THREE.Group();
    root.visible = false;

    var hullMain = new THREE.SphereGeometry(0.47, 16, 12);
    var hullBelly = new THREE.BoxGeometry(0.78, 0.24, 1.02);
    var hullStripe = new THREE.BoxGeometry(0.84, 0.08, 0.94);
    var cabinGlass = new THREE.SphereGeometry(0.40, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56);
    var sideWin = new THREE.BoxGeometry(0.86, 0.18, 0.34);
    var enginePod = new THREE.CylinderGeometry(0.11, 0.13, 0.48, 10);
    enginePod.rotateX(Math.PI / 2);
    var exhaust = new THREE.CylinderGeometry(0.06, 0.07, 0.14, 8);
    exhaust.rotateX(Math.PI / 2);
    var tailBoom = new THREE.CylinderGeometry(0.085, 0.15, 1.18, 10);
    tailBoom.rotateX(Math.PI / 2);
    var tailFin = new THREE.BoxGeometry(0.075, 0.46, 0.30);
    var tailFinCap = new THREE.BoxGeometry(0.085, 0.10, 0.24);
    var hStab = new THREE.BoxGeometry(0.60, 0.055, 0.20);
    var skidBar = new THREE.CylinderGeometry(0.035, 0.035, 1.24, 8);
    skidBar.rotateX(Math.PI / 2);
    var skidTip = new THREE.CylinderGeometry(0.035, 0.035, 0.22, 8);
    skidTip.rotateX(Math.PI * 0.28);
    var skidStrut = new THREE.CylinderGeometry(0.026, 0.026, 0.30, 6);
    var mast = new THREE.CylinderGeometry(0.055, 0.075, 0.24, 10);
    var swash = new THREE.CylinderGeometry(0.12, 0.12, 0.05, 10);
    var emblem = new THREE.SphereGeometry(0.095, 8, 6);

    var heliGeo = this._track(mergeColoredGeometries([
      { geo: hullMain, color: 0xf8fafc, matrix: makeMatrix(0, 0.48, 0.12, 0, 0, 0, 0.94, 0.80, 1.40) },
      { geo: hullBelly, color: 0xef4444, matrix: makeMatrix(0, 0.30, 0.10) },
      { geo: hullStripe, color: 0xfacc15, matrix: makeMatrix(0, 0.42, 0.06) },
      { geo: cabinGlass, color: 0x38bdf8, matrix: makeMatrix(0, 0.56, 0.35, 0.42, 0, 0, 0.89, 0.74, 1.06) },
      { geo: sideWin, color: 0x7dd3fc, matrix: makeMatrix(0, 0.54, -0.02) },
      { geo: enginePod, color: 0xe2e8f0, matrix: makeMatrix(0, 0.78, -0.04) },
      { geo: exhaust, color: 0x334155, matrix: makeMatrix(-0.10, 0.78, -0.30) },
      { geo: exhaust, color: 0x334155, matrix: makeMatrix(0.10, 0.78, -0.30) },
      { geo: tailBoom, color: 0xef4444, matrix: makeMatrix(0, 0.48, -0.82) },
      { geo: tailFin, color: 0xffffff, matrix: makeMatrix(0, 0.68, -1.34, -0.25, 0, 0) },
      { geo: tailFinCap, color: 0xef4444, matrix: makeMatrix(0, 0.88, -1.40, -0.25, 0, 0) },
      { geo: hStab, color: 0xef4444, matrix: makeMatrix(0, 0.48, -1.16) },
      { geo: skidBar, color: 0x334155, matrix: makeMatrix(-0.35, 0.06, 0.10) },
      { geo: skidBar, color: 0x334155, matrix: makeMatrix(0.35, 0.06, 0.10) },
      { geo: skidTip, color: 0x334155, matrix: makeMatrix(-0.35, 0.13, 0.78) },
      { geo: skidTip, color: 0x334155, matrix: makeMatrix(0.35, 0.13, 0.78) },
      { geo: skidStrut, color: 0x475569, matrix: makeMatrix(-0.31, 0.18, 0.35, 0, 0, -0.22) },
      { geo: skidStrut, color: 0x475569, matrix: makeMatrix(0.31, 0.18, 0.35, 0, 0, 0.22) },
      { geo: skidStrut, color: 0x475569, matrix: makeMatrix(-0.31, 0.18, -0.18, 0, 0, -0.22) },
      { geo: skidStrut, color: 0x475569, matrix: makeMatrix(0.31, 0.18, -0.18, 0, 0, 0.22) },
      { geo: mast, color: 0x1e293b, matrix: makeMatrix(0, 0.90, 0.08) },
      { geo: swash, color: 0xfacc15, matrix: makeMatrix(0, 0.94, 0.08) },
      { geo: emblem, color: 0xfacc15, matrix: makeMatrix(0, 0.38, 0.76, 0, 0, 0, 1.0, 0.72, 0.5) }
    ]));
    hullMain.dispose(); hullBelly.dispose(); hullStripe.dispose(); cabinGlass.dispose();
    sideWin.dispose(); enginePod.dispose(); exhaust.dispose(); tailBoom.dispose();
    tailFin.dispose(); tailFinCap.dispose(); hStab.dispose(); skidBar.dispose();
    skidTip.dispose(); skidStrut.dispose(); mast.dispose(); swash.dispose(); emblem.dispose();
    var heliMat = this._track(new THREE.MeshPhongMaterial({
      vertexColors: true,
      specular: 0xffffff,
      shininess: 65
    }));
    root.add(new THREE.Mesh(heliGeo, heliMat));

    var bladeA = new THREE.BoxGeometry(2.35, 0.03, 0.14);
    var bladeB = new THREE.BoxGeometry(0.14, 0.03, 2.35);
    var hub = new THREE.CylinderGeometry(0.11, 0.11, 0.09, 10);
    var tip = new THREE.BoxGeometry(0.16, 0.035, 0.16);
    var mainRotorGeo = this._track(mergeColoredGeometries([
      { geo: bladeA, color: 0x1e293b, matrix: makeMatrix(0, 0, 0) },
      { geo: bladeB, color: 0x1e293b, matrix: makeMatrix(0, 0, 0) },
      { geo: tip, color: 0xfacc15, matrix: makeMatrix(-1.12, 0, 0) },
      { geo: tip, color: 0xfacc15, matrix: makeMatrix(1.12, 0, 0) },
      { geo: tip, color: 0xfacc15, matrix: makeMatrix(0, 0, -1.12) },
      { geo: tip, color: 0xfacc15, matrix: makeMatrix(0, 0, 1.12) },
      { geo: hub, color: 0xef4444, matrix: makeMatrix(0, 0.02, 0) }
    ]));
    bladeA.dispose(); bladeB.dispose(); hub.dispose(); tip.dispose();
    var rotorMat = this._track(new THREE.MeshLambertMaterial({ vertexColors: true }));
    var mainRotor = new THREE.Mesh(mainRotorGeo, rotorMat);
    mainRotor.position.set(0, 0.99, 0.08);
    root.add(mainRotor);
    this._heliMainRotor = mainRotor;

    var tBlade = new THREE.BoxGeometry(0.03, 0.42, 0.07);
    var tBlade2 = new THREE.BoxGeometry(0.03, 0.07, 0.42);
    var tailRotorGeo = this._track(mergeColoredGeometries([
      { geo: tBlade, color: 0xfacc15, matrix: makeMatrix(0, 0, 0) },
      { geo: tBlade2, color: 0xfacc15, matrix: makeMatrix(0, 0, 0) }
    ]));
    tBlade.dispose(); tBlade2.dispose();
    var tailRotor = new THREE.Mesh(tailRotorGeo, rotorMat);
    tailRotor.position.set(0.07, 0.72, -1.36);
    root.add(tailRotor);
    this._heliTailRotor = tailRotor;

    var hShadowGeo = this._track(new THREE.CircleGeometry(0.95, 16));
    hShadowGeo.rotateX(-Math.PI / 2);
    var hShadowMat = this._track(new THREE.MeshBasicMaterial({
      color: 0x062044,
      transparent: true,
      opacity: 0.34,
      depthWrite: false
    }));
    var hShadow = new THREE.Mesh(hShadowGeo, hShadowMat);
    hShadow.visible = false;
    this.scene.add(hShadow);
    this._heliShadowMesh = hShadow;

    this.scene.add(root);
    this._helicopterGroup = root;
  };

  Renderer3D.prototype._buildGoalBeacon = function () {
    var THREE = global.THREE;
    var root = new THREE.Group();
    root.visible = false;

    var ringGeo = this._track(new THREE.RingGeometry(0.76, 1.02, 24));
    ringGeo.rotateX(-Math.PI / 2);
    var ringMat = this._track(new THREE.MeshBasicMaterial({
      color: 0xff7a12,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide
    }));
    var ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.position.y = 0.25;
    root.add(ringMesh);

    // Grand Switch-Momotetsu style Destination Station Building (stepped terrace + clock dormer + gold cornice)
    var gSubBaseGeo = new THREE.BoxGeometry(1.48, 0.06, 0.74);
    var gBaseGeo = new THREE.BoxGeometry(1.40, 0.08, 0.68);
    var gWallGeo = new THREE.BoxGeometry(1.26, 0.46, 0.56);
    var gTrimGeo = new THREE.BoxGeometry(0.50, 0.62, 0.62);
    var gDoorGeo = new THREE.BoxGeometry(0.32, 0.30, 0.65);
    var gDoorGlassGeo = new THREE.BoxGeometry(0.20, 0.24, 0.66);
    var gCanopyGeo = new THREE.BoxGeometry(0.56, 0.05, 0.20);
    var gWinFrameGeo = new THREE.BoxGeometry(0.22, 0.18, 0.59);
    var gWinGeo = new THREE.BoxGeometry(0.16, 0.13, 0.60);
    var gEaveGeo = new THREE.BoxGeometry(1.46, 0.05, 0.66);
    var gRoofGeo = createGableRoofGeometry(1.44, 0.40, 0.64);
    var gDormerGeo = createGableRoofGeometry(0.54, 0.34, 0.68);
    var gRidgeGeo = new THREE.BoxGeometry(0.12, 0.07, 0.66);
    var gClockRimGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.06, 12);
    gClockRimGeo.rotateX(Math.PI / 2);
    var gClockFaceGeo = new THREE.CylinderGeometry(0.10, 0.10, 0.07, 12);
    gClockFaceGeo.rotateX(Math.PI / 2);
    var gArchPillarGeo = new THREE.CylinderGeometry(0.055, 0.065, 0.82, 8);
    var gArchRingGeo = new THREE.TorusGeometry(0.56, 0.06, 8, 18, Math.PI);
    var gRibbonGeo = new THREE.BoxGeometry(0.18, 0.12, 0.08);
    var gFinialGeo = new THREE.SphereGeometry(0.08, 8, 8);

    var goalHouseGeo = this._track(mergeColoredGeometries([
      { geo: gSubBaseGeo, color: 0x64748b, matrix: makeMatrix(0, 0.03, 0) },
      { geo: gBaseGeo, color: 0xdbe4f0, matrix: makeMatrix(0, 0.09, 0) },
      { geo: gWallGeo, color: 0xfffdf7, matrix: makeMatrix(0, 0.36, 0) },
      { geo: gTrimGeo, color: 0xfef3c7, matrix: makeMatrix(0, 0.44, 0) },
      { geo: gDoorGeo, color: 0x1e293b, matrix: makeMatrix(0, 0.28, 0) },
      { geo: gDoorGlassGeo, color: 0x38bdf8, matrix: makeMatrix(0, 0.27, 0) },
      { geo: gCanopyGeo, color: 0x6d28d9, matrix: makeMatrix(0, 0.42, 0.38) },
      { geo: gWinFrameGeo, color: 0x1e293b, matrix: makeMatrix(-0.42, 0.38, 0) },
      { geo: gWinFrameGeo, color: 0x1e293b, matrix: makeMatrix(0.42, 0.38, 0) },
      { geo: gWinGeo, color: 0xfde68a, matrix: makeMatrix(-0.42, 0.38, 0) },
      { geo: gWinGeo, color: 0xfde68a, matrix: makeMatrix(0.42, 0.38, 0) },
      { geo: gEaveGeo, color: 0xfbbf24, matrix: makeMatrix(0, 0.60, 0) },
      { geo: gRoofGeo, color: 0x7c3aed, matrix: makeMatrix(0, 0.61, 0) },
      { geo: gDormerGeo, color: 0x5b21b6, matrix: makeMatrix(0, 0.72, 0) },
      { geo: gRidgeGeo, color: 0xfbbf24, matrix: makeMatrix(0, 1.01, 0) },
      { geo: gClockRimGeo, color: 0xfbbf24, matrix: makeMatrix(0, 0.80, 0.34) },
      { geo: gClockFaceGeo, color: 0xffffff, matrix: makeMatrix(0, 0.80, 0.345) },
      // Festive red-and-gold goal welcome arch + center ribbon bow in front of station
      { geo: gArchPillarGeo, color: 0xe11d48, matrix: makeMatrix(-0.56, 0.45, 0.48) },
      { geo: gArchPillarGeo, color: 0xe11d48, matrix: makeMatrix(0.56, 0.45, 0.48) },
      { geo: gArchRingGeo, color: 0xfacc15, matrix: makeMatrix(0, 0.84, 0.48) },
      { geo: gRibbonGeo, color: 0xe11d48, matrix: makeMatrix(-0.10, 1.40, 0.50, 0, 0, 0.35) },
      { geo: gRibbonGeo, color: 0xe11d48, matrix: makeMatrix(0.10, 1.40, 0.50, 0, 0, -0.35) },
      { geo: gFinialGeo, color: 0xfef08a, matrix: makeMatrix(0, 1.40, 0.52) }
    ]));

    gSubBaseGeo.dispose();
    gBaseGeo.dispose();
    gWallGeo.dispose();
    gTrimGeo.dispose();
    gDoorGeo.dispose();
    gDoorGlassGeo.dispose();
    gCanopyGeo.dispose();
    gWinFrameGeo.dispose();
    gWinGeo.dispose();
    gEaveGeo.dispose();
    gRoofGeo.dispose();
    gDormerGeo.dispose();
    gRidgeGeo.dispose();
    gClockRimGeo.dispose();
    gClockFaceGeo.dispose();
    gArchPillarGeo.dispose();
    gArchRingGeo.dispose();
    gRibbonGeo.dispose();
    gFinialGeo.dispose();

    var goalHouseMat = this._track(new THREE.MeshLambertMaterial({ vertexColors: true }));
    var goalHouseMesh = new THREE.Mesh(goalHouseGeo, goalHouseMat);
    goalHouseMesh.position.set(0, 0.14, -1.42);
    root.add(goalHouseMesh);

    var beamGeo = this._track(new THREE.CylinderGeometry(0.16, 0.56, 5.8, 12, 1, true));
    var beamMat = this._track(new THREE.MeshBasicMaterial({
      color: 0xffb347,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false
    }));
    var beamMesh = new THREE.Mesh(beamGeo, beamMat);
    beamMesh.position.y = 3.35;
    root.add(beamMesh);

    var pinGroup = new THREE.Group();
    var orangeMat = this._track(new THREE.MeshPhongMaterial({
      color: 0xff6b00,
      emissive: 0xc2410c,
      specular: 0xffe4b5,
      shininess: 85
    }));
    var headSphereGeo = new THREE.SphereGeometry(0.54, 16, 12);
    var tipConeGeo = new THREE.ConeGeometry(0.46, 0.82, 14);
    tipConeGeo.rotateX(Math.PI);
    var pinBodyGeo = this._track(mergePlainGeometries([
      { geo: headSphereGeo, matrix: makeMatrix(0, 0.64, 0, 0, 0, 0, 1.0, 1.0, 0.55) },
      { geo: tipConeGeo, matrix: makeMatrix(0, 0.16, 0, 0, 0, 0, 1.0, 1.0, 0.55) }
    ]));
    headSphereGeo.dispose();
    tipConeGeo.dispose();
    pinGroup.add(new THREE.Mesh(pinBodyGeo, orangeMat));

    var whiteDotGeo = this._track(new THREE.CylinderGeometry(0.24, 0.24, 0.64, 16));
    whiteDotGeo.rotateX(Math.PI / 2);
    var whiteDotMat = this._track(new THREE.MeshBasicMaterial({ color: 0xffffff }));
    var whiteDot = new THREE.Mesh(whiteDotGeo, whiteDotMat);
    whiteDot.position.y = 0.66;
    pinGroup.add(whiteDot);

    // Grand Goal Monument: rotating golden Star Crown + rainbow pillar rings + red-white GOAL flag
    var starProng = new THREE.ConeGeometry(0.22, 0.56, 4);
    var crownRing = new THREE.TorusGeometry(0.68, 0.09, 8, 20);
    crownRing.rotateX(Math.PI / 2);
    var pedRing = new THREE.TorusGeometry(0.86, 0.08, 8, 22);
    pedRing.rotateX(Math.PI / 2);
    var starParts = [
      { geo: crownRing, color: 0xfacc15, matrix: makeMatrix(0, 1.48, 0) },
      { geo: pedRing, color: 0xfef08a, matrix: makeMatrix(0, -0.35, 0) }
    ];
    for (var spk = 0; spk < 6; spk++) {
      var ska = (spk / 6) * Math.PI * 2;
      starParts.push({
        geo: starProng,
        color: spk % 2 === 0 ? 0xfde047 : 0xff7a12,
        matrix: makeMatrix(Math.cos(ska) * 0.66, 1.72, Math.sin(ska) * 0.66, 0, -ska, -0.22)
      });
    }
    var monumentGeo = this._track(mergeColoredGeometries(starParts));
    starProng.dispose(); crownRing.dispose(); pedRing.dispose();
    pinGroup.add(new THREE.Mesh(monumentGeo, this._track(new THREE.MeshLambertMaterial({ vertexColors: true }))));

    // Red-white GOAL flag billboard perched atop the monument
    var gFlagCv = document.createElement('canvas');
    gFlagCv.width = 256; gFlagCv.height = 96;
    var gfCtx = gFlagCv.getContext('2d');
    gfCtx.fillStyle = '#e11d48';
    gfCtx.fillRect(0, 0, 256, 96);
    gfCtx.fillStyle = '#ffffff';
    gfCtx.fillRect(8, 8, 240, 80);
    gfCtx.fillStyle = '#e11d48';
    gfCtx.fillRect(14, 14, 228, 68);
    gfCtx.font = '900 54px system-ui, sans-serif';
    gfCtx.textAlign = 'center';
    gfCtx.textBaseline = 'middle';
    gfCtx.fillStyle = '#fef08a';
    gfCtx.fillText('GOAL', 128, 50);
    var gFlagTex = this._track(new THREE.CanvasTexture(gFlagCv));
    gFlagTex.minFilter = THREE.LinearFilter;
    var gFlagMesh = new THREE.Mesh(
      this._track(new THREE.PlaneGeometry(2.1, 0.80)),
      this._track(new THREE.MeshBasicMaterial({ map: gFlagTex, side: THREE.DoubleSide }))
    );
    gFlagMesh.position.set(0, 2.38, 0);
    pinGroup.add(gFlagMesh);

    // Rainbow glowing halo rings ascending the beacon beam
    var rbColors = [0xff4d94, 0xfacc15, 0x38bdf8];
    for (var rbi = 0; rbi < 3; rbi++) {
      var rbGeo = this._track(new THREE.TorusGeometry(0.95 - rbi * 0.14, 0.055, 8, 24));
      rbGeo.rotateX(Math.PI / 2);
      var rbMesh = new THREE.Mesh(rbGeo, this._track(new THREE.MeshBasicMaterial({
        color: rbColors[rbi],
        transparent: true,
        opacity: 0.72
      })));
      rbMesh.position.y = 0.75 + rbi * 0.72;
      root.add(rbMesh);
    }

    pinGroup.position.y = 2.85;
    root.add(pinGroup);

    this.scene.add(root);
    this._goalGroup = root;
    this._goalHouseMesh = goalHouseMesh;
    this._goalStationGlbNode = null;
    this._goalBeaconMesh = beamMesh;
    this._goalPinGroup = pinGroup;
    this._goalRingMesh = ringMesh;
  };

  Renderer3D.prototype._loadEmbeddedModels = function () {
    var THREE = global.THREE;
    if (!this.webglAvailable || !THREE || typeof THREE.GLTFLoader !== 'function') return;
    var embedded = global.Momo && global.Momo.EmbeddedModels;
    if (!embedded) return;

    var self = this;
    var loader = new THREE.GLTFLoader();
    var specs = [
      { key: 'train', method: '_installGlbTrain', arg: false },
      { key: 'bomby', method: '_installGlbBomby', arg: false },
      { key: 'goal_station', method: '_installGlbGoalStation', arg: false },
      { key: 'plane', method: '_installGlbPlane' }
    ];

    for (var i = 0; i < specs.length; i++) {
      (function (spec) {
        var b64 = embedded[spec.key];
        if (!b64 || typeof b64 !== 'string') return;
        try {
          var buf = decodeBase64ToArrayBuffer(b64);
          loader.parse(
            buf,
            '',
            function (gltf) {
              if (self._disposed || !self.scene || !self.renderer) return;
              self[spec.method](gltf, spec.arg);
              self._glbLoaded[spec.key] = true;
            },
            function () {}
          );
        } catch (e) {}
      })(specs[i]);
    }
  };

  Renderer3D.prototype._installGlbTrain = function (gltf) {
    if (!gltf || !gltf.scene || !this._trains || this._trains.length === 0) return;
    var self = this;
    var srcTex = null;
    gltf.scene.traverse(function (obj) {
      if (!srcTex && obj.isMesh && obj.material && obj.material.map) {
        srcTex = obj.material.map;
      }
    });

    var playerTexs = srcTex ? createPlayerTrainTextures(srcTex, PLAYER_TRAIN_HUES, 512) : null;
    var trackFn = function (res) { return self._track(res); };

    for (var i = 0; i < this._trains.length; i++) {
      var train = this._trains[i];
      if (!train || !train.trainMesh) continue;
      var clone = i === 0 ? gltf.scene : gltf.scene.clone(true);
      var texForPlayer = playerTexs && playerTexs[i] ? trackFn(playerTexs[i]) : null;
      applyBrightLambertToGlb(clone, trackFn, texForPlayer, {
        trackGeo: i === 0,
        color: 0xffffff,
        emissive: 0xffffff,
        emissiveIntensity: 0.22
      });

      // train.glb front smokebox faces -X; +90deg Y aligns front to +Z forward rail direction.
      var wrapped = normalizeGlbScene(clone, { rotY: Math.PI / 2, targetLength: 2.00 });
      if (train.glbTrainNode && train.glbTrainNode.parent) {
        train.glbTrainNode.parent.remove(train.glbTrainNode);
      }
      train.trainMesh.add(wrapped);
      train.glbTrainNode = wrapped;
      if (train.procTrainMesh) {
        train.procTrainMesh.visible = false;
      }
      train.steamBaseY = 0.98;
      if (train.steamGroup) {
        train.steamGroup.position.set(0, 0.98, 0.64);
      }
    }

    if (playerTexs && srcTex && typeof srcTex.dispose === 'function') {
      try { srcTex.dispose(); } catch (e) {}
    }
  };

  Renderer3D.prototype._installGlbBomby = function (gltf, isKing) {
    if (!gltf || !gltf.scene || !this._bombyGroup) return;
    var self = this;
    var trackFn = function (res) { return self._track(res); };
    var rawTex = null;
    gltf.scene.traverse(function (obj) {
      if (!rawTex && obj.isMesh && obj.material && obj.material.map) {
        rawTex = obj.material.map;
      }
    });
    var boostedTex = rawTex ? createEnhancedGlbTexture(rawTex, 1024, isKing ? 1.18 : 1.12) : null;
    if (boostedTex) trackFn(boostedTex);
    var mats = applyBrightLambertToGlb(gltf.scene, trackFn, boostedTex, {
      color: isKing ? 0xffffff : 0xefefef,
      emissive: 0xffffff,
      emissiveIntensity: isKing ? 0.24 : 0.22
    });
    if (boostedTex && rawTex && rawTex !== boostedTex && typeof rawTex.dispose === 'function') {
      try { rawTex.dispose(); } catch (e) {}
    }
    // Slight backward pitch faces the 52-deg diorama camera so face/eyes stay clear under hat/flames
    gltf.scene.rotation.x = isKing ? -0.34 : -0.26;
    var wrapped = normalizeGlbScene(gltf.scene, { targetHeight: isKing ? 2.85 : 2.20 });
    wrapped.visible = false;
    this._bombyGroup.add(wrapped);

    if (isKing) {
      if (this._kingBombyGlbNode && this._kingBombyGlbNode.parent) {
        this._kingBombyGlbNode.parent.remove(this._kingBombyGlbNode);
      }
      this._kingBombyGlbNode = wrapped;
      this._kingBombyMats = mats;
    } else {
      if (this._bombyGlbNode && this._bombyGlbNode.parent) {
        this._bombyGlbNode.parent.remove(this._bombyGlbNode);
      }
      this._bombyGlbNode = wrapped;
    }

    this._syncBombyVisuals();
  };

  Renderer3D.prototype._installGlbPlane = function (gltf) {
    if (!gltf || !gltf.scene || !this._trains || !this._trains.length) return;
    var self = this;
    var sourceTexture = null;
    gltf.scene.traverse(function (obj) {
      if (!sourceTexture && obj.isMesh && obj.material && obj.material.map) {
        sourceTexture = obj.material.map;
      }
    });

    var playerTextures = sourceTexture ? createPlayerTrainTextures(sourceTexture, PLAYER_TRAIN_HUES, 512) : null;
    var track = function (resource) { return self._track(resource); };
    for (var i = 0; i < this._trains.length; i++) {
      var train = this._trains[i];
      var model = gltf.scene.clone(true);
      var playerTexture = playerTextures ? track(playerTextures[i]) : null;
      applyBrightLambertToGlb(model, track, playerTexture, { trackGeo: i === 0, emissiveIntensity: 0.18 });
      var wrapped = normalizeGlbScene(model, { targetLength: 2.00 });
      if (train.glbPlaneNode) train.planeMesh.remove(train.glbPlaneNode);
      train.planeMesh.add(wrapped);
      train.glbPlaneNode = wrapped;
      train.procPlaneMesh.visible = false;
    }

    if (playerTextures) sourceTexture.dispose();
  };

  Renderer3D.prototype._installGlbGoalStation = function (gltf) {
    if (!gltf || !gltf.scene || !this._goalGroup) return;
    var self = this;
    applyBrightLambertToGlb(gltf.scene, function (res) { return self._track(res); }, null, {
      color: 0xffffff,
      emissive: 0x101018
    });
    var wrapped = normalizeGlbScene(gltf.scene, { targetMaxDim: 1.42 });
    wrapped.position.set(0, 0.14, -1.42);
    if (this._goalStationGlbNode && this._goalStationGlbNode.parent) {
      this._goalStationGlbNode.parent.remove(this._goalStationGlbNode);
    }
    this._goalGroup.add(wrapped);
    this._goalStationGlbNode = wrapped;
    if (this._goalHouseMesh) {
      this._goalHouseMesh.visible = false;
    }
    if (this._lastGoalNodeId) {
      this._updateGoalBeacon(this._lastGoalNodeId);
    }
  };

  Renderer3D.prototype._getBombyPlacement = function (ws, isAir) {
    var form = this._bombyForm || 'normal';
    var useNormalGlb = (form === 'normal' && !!this._bombyGlbNode);
    if (useNormalGlb) {
      return {
        offX: -0.64 * ws,
        offZ: -0.38 * ws,
        offY: isAir ? 0.28 * ws : 0.38 * ws
      };
    }
    if (form === 'king' || form === 'destroy' || form === 'big') {
      return {
        offX: -0.78 * ws,
        offZ: -0.34 * ws,
        offY: isAir ? 0.30 * ws : 0.34 * ws
      };
    }
    if (form === 'mini' || form === 'pokon') {
      return {
        offX: -0.62 * ws,
        offZ: -0.38 * ws,
        offY: isAir ? 0.30 * ws : 0.38 * ws
      };
    }
    return {
      offX: -0.34 * ws,
      offZ: -0.54 * ws,
      offY: isAir ? 0.65 * ws : 0.96 * ws
    };
  };

  Renderer3D.prototype._syncBombyVisuals = function () {
    if (!this._bombyGroup || !this._bombyParts) return;
    var ws = this._worldScale || 1;
    var form = this._bombyForm || 'normal';
    var bp = this._bombyParts;
    var train = (this._bombyHolderIdx >= 0 && this._trains) ? this._trains[this._bombyHolderIdx] : null;
    var isAir = !!(train && train.isAirMode);

    var useNormalGlb = form === 'normal' && !!this._bombyGlbNode;
    var useMiniProc = form === 'mini' && !!this._miniProcGroup;
    var usePokonProc = form === 'pokon' && !!this._pokonProcGroup;
    var useBigProc = form === 'big' && !!this._bigProcGroup;
    var useKingProc = form === 'king' && !!this._kingProcGroup;
    var useDestroyProc = form === 'destroy' && !!this._destroyProcGroup;
    var useProcFallback = !useNormalGlb && !useMiniProc && !usePokonProc && !useBigProc && !useKingProc && !useDestroyProc;

    if (this._bombyGlbNode) this._bombyGlbNode.visible = useNormalGlb;
    if (this._kingBombyGlbNode) this._kingBombyGlbNode.visible = false;
    if (this._miniProcGroup) this._miniProcGroup.visible = useMiniProc;
    if (this._pokonProcGroup) this._pokonProcGroup.visible = usePokonProc;
    if (this._bigProcGroup) this._bigProcGroup.visible = useBigProc;
    if (this._kingProcGroup) this._kingProcGroup.visible = useKingProc;
    if (this._destroyProcGroup) this._destroyProcGroup.visible = useDestroyProc;
    if (this._bombyProcGroup) this._bombyProcGroup.visible = useProcFallback;

    var formVisuals = {
      normal:  { scale: 1.00, vortexColor: 0x6366f1, vortexOpacity: 0.52, vortexScale: 0.78 },
      mini:    { scale: 0.96, vortexColor: 0xfde047, vortexOpacity: 0.72, vortexScale: 0.75 },
      pokon:   { scale: 1.00, vortexColor: 0xff7a59, vortexOpacity: 0.76, vortexScale: 0.88 },
      big:     { scale: 1.08, vortexColor: 0x9333ea, vortexOpacity: 0.80, vortexScale: 1.04 },
      king:    { scale: 1.28, vortexColor: 0x6b21a8, vortexOpacity: 0.88, vortexScale: 1.22 },
      destroy: { scale: 1.14, vortexColor: 0xe11d48, vortexOpacity: 0.90, vortexScale: 1.24 }
    };
    var fv = formVisuals[form] || formVisuals.normal;

    if (useProcFallback) {
      bp.crownMesh.visible = false;
      bp.hoodMesh.visible = true;
      bp.bandMesh.visible = true;
      bp.torsoMat.color.setHex(0x3b66a8);
      bp.headMat.color.setHex(0xffd6b8);
      bp.hoodMat.color.setHex(0xffffff);
      bp.eyeMat.color.setHex(0xffffff);
      var fbScale = 1.12 * ws;
      this._bombyGroup.scale.set(fbScale, fbScale, fbScale);
    } else {
      var gScale = fv.scale * ws * 1.10;
      this._bombyGroup.scale.set(gScale, gScale, gScale);
    }

    bp.vortexMesh.visible = !!this._bombyGroup.visible;
    bp.vortexMat.color.setHex(fv.vortexColor);
    bp.vortexMat.opacity = fv.vortexOpacity;
    this._bombyVortexScale = fv.vortexScale;

    var place = this._getBombyPlacement(ws, isAir);
    var trainNode = (train && train.nodeId) ? this.byId[train.nodeId] : null;
    var trainFloorY = trainNode ? getTrainBaseY(trainNode) : (isAir ? 3.85 : 0.36);
    var vortexY = trainNode && trainNode.isAirRoute ? (getNodeSurfaceY(trainNode) + 0.03) : 0.38;
    this._bombyBaseY = trainFloorY + place.offY;
    if (train) {
      var targetX = train.group.position.x + place.offX;
      var targetZ = train.group.position.z + place.offZ;
      this._bombyTargetPos.set(targetX, this._bombyBaseY, targetZ);
      var dxSnap = targetX - this._bombyGroup.position.x;
      var dzSnap = targetZ - this._bombyGroup.position.z;
      var farJump = (dxSnap * dxSnap + dzSnap * dzSnap) > (18 * ws) * (18 * ws);
      if (!this._bombyHasPos || this._bombyPrevHolderIdx !== this._bombyHolderIdx || farJump) {
        this._bombyGroup.position.set(targetX, this._bombyBaseY, targetZ);
        bp.vortexMesh.position.set(targetX, vortexY, targetZ);
      } else {
        bp.vortexMesh.position.y = vortexY;
      }
      this._bombyHasPos = true;
      this._bombyPrevHolderIdx = this._bombyHolderIdx;
    } else {
      this._bombyHasPos = false;
      this._bombyPrevHolderIdx = -1;
    }
    if (!this._bombyGroup.visible) {
      bp.vortexMesh.visible = false;
      this._bombyHasPos = false;
      this._bombyPrevHolderIdx = -1;
    }
  };
  Renderer3D.prototype._syncBombyVisual = Renderer3D.prototype._syncBombyVisuals;

  Renderer3D.prototype._buildUnchiPool = function () {
    var THREE = global.THREE;
    var unchiGeo = this._track(createUnchiSwirlGeometry());
    var unchiMat = this._track(new THREE.MeshPhongMaterial({
      vertexColors: true,
      specular: 0xffffff,
      shininess: 68
    }));
    var mesh = new THREE.InstancedMesh(unchiGeo, unchiMat, 32);
    mesh.count = 0;
    mesh.visible = false;
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    this._unchiMesh = mesh;

    // Translucent X warning ring around each unchi blocker (1 shared InstancedMesh)
    var ringGeo = new THREE.RingGeometry(0.67, 0.87, 32);
    ringGeo.rotateX(-Math.PI / 2);
    var barA = new THREE.BoxGeometry(1.40, 0.03, 0.20);
    var warnGeo = this._track(mergeColoredGeometries([
      { geo: ringGeo, color: 0xbd2539, matrix: makeMatrix(0, 0.04, 0) },
      { geo: barA, color: 0xfacc15, matrix: makeMatrix(0, 0.035, 0, 0, Math.PI / 4, 0) },
      { geo: barA, color: 0xfacc15, matrix: makeMatrix(0, 0.035, 0, 0, -Math.PI / 4, 0) }
    ]));
    ringGeo.dispose();
    barA.dispose();
    var warnMat = this._track(new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.90,
      depthWrite: false,
      side: THREE.DoubleSide
    }));
    var warnMesh = new THREE.InstancedMesh(warnGeo, warnMat, 32);
    warnMesh.count = 0;
    warnMesh.visible = false;
    warnMesh.frustumCulled = false;
    this.scene.add(warnMesh);
    this._unchiWarningMesh = warnMesh;
  };

  Renderer3D.prototype._buildDirectionArrowsPool = function () {
    var THREE = global.THREE;
    var arrowGeo = this._track(createArrowGeometry());
    // Draw arrow silhouettes and faces after the board so scenery cannot hide a choice.
    var arrowMat = this._track(new THREE.MeshLambertMaterial({
      color: 0xffffff,
      transparent: true,
      depthTest: false,
      depthWrite: false
    }));
    var mesh = new THREE.InstancedMesh(arrowGeo, arrowMat, 12);
    var defaultCol = new THREE.Color(0xffd400);
    for (var i = 0; i < 12; i++) {
      mesh.setColorAt(i, defaultCol);
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.count = 0;
    mesh.visible = false;
    mesh.frustumCulled = false;
    mesh.renderOrder = 1001;
    this.scene.add(mesh);
    this._arrowsMesh = mesh;

    // Bold dark 3D silhouette outline backing behind every arrow for sharp contrast over grass/white tiles/water
    var outlineMat = this._track(new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      depthTest: false,
      depthWrite: false
    }));
    var outlineMesh = new THREE.InstancedMesh(arrowGeo, outlineMat, 12);
    var defaultOutCol = new THREE.Color(0x1e1408);
    for (var j = 0; j < 12; j++) {
      outlineMesh.setColorAt(j, defaultOutCol);
    }
    if (outlineMesh.instanceColor) outlineMesh.instanceColor.needsUpdate = true;
    outlineMesh.count = 0;
    outlineMesh.visible = false;
    outlineMesh.frustumCulled = false;
    outlineMesh.renderOrder = 1000;
    this.scene.add(outlineMesh);
    this._arrowOutlinesMesh = outlineMesh;
  };

  Renderer3D.prototype._buildReachablePool = function () {
    var THREE = global.THREE;
    var frameGeo = this._track(createSquareFrameGeometry(1.90, 0.24));
    var frameMat = this._track(new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.96
    }));
    var mesh = new THREE.InstancedMesh(frameGeo, frameMat, 512);
    mesh.count = 0;
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    this._reachableMesh = mesh;

    // Vertical glowing light pillars for high-visibility 「いけるかな」 targets (1 draw call)
    var pillarGeo = this._track(new THREE.CylinderGeometry(0.32, 0.76, 2.9, 12, 1, true));
    var pillarMat = this._track(new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.56,
      side: THREE.DoubleSide,
      depthWrite: false
    }));
    var pillarMesh = new THREE.InstancedMesh(pillarGeo, pillarMat, 512);
    pillarMesh.count = 0;
    pillarMesh.frustumCulled = false;
    this.scene.add(pillarMesh);
    this._reachablePillarMesh = pillarMesh;

    // Floating Switch-style Yellow Circle + Red ¥ badge pool for buyable stations
    var yenTex = this._track(createYenBadgeTexture());
    var yenGeo = this._track(new THREE.PlaneGeometry(1.42, 1.42));
    yenGeo.rotateX(-0.58);
    var yenMat = this._track(new THREE.MeshBasicMaterial({
      map: yenTex,
      transparent: true,
      alphaTest: 0.35,
      side: THREE.DoubleSide
    }));
    var yenMesh = new THREE.InstancedMesh(yenGeo, yenMat, 160);
    yenMesh.count = 0;
    yenMesh.frustumCulled = false;
    this.scene.add(yenMesh);
    this._yenPoolMesh = yenMesh;

    // Single pulsing ground halo ring marking active player's current station in 「いけるかな」
    var selfRingGeo = this._track(new THREE.RingGeometry(0.75, 1.20, 28));
    selfRingGeo.rotateX(-Math.PI / 2);
    var selfRingMat = this._track(new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false
    }));
    var selfRing = new THREE.Mesh(selfRingGeo, selfRingMat);
    selfRing.visible = false;
    selfRing.frustumCulled = false;
    selfRing.renderOrder = 3;
    this.scene.add(selfRing);
    this._reachableSelfRing = selfRing;
  };

  Renderer3D.prototype._buildShortestPathPool = function () {
    var THREE = global.THREE;
    var pathGeo = this._track(new THREE.BoxGeometry(0.46, 0.055, 1.0));
    var pathMat = this._track(new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.46,
      depthWrite: false
    }));
    var pathMesh = new THREE.InstancedMesh(pathGeo, pathMat, 512);
    pathMesh.count = 0;
    pathMesh.frustumCulled = false;
    this.scene.add(pathMesh);
    this._shortestPathMesh = pathMesh;
  };

  Renderer3D.prototype._buildMagnifierCursor = function () {
    var THREE = global.THREE;
    var grp = new THREE.Group();
    grp.visible = false;

    var frameGeo = this._track(createSquareFrameGeometry(1.86, 0.16));
    var frameMat = this._track(new THREE.MeshBasicMaterial({
      color: 0x14b8a6
    }));
    grp.add(new THREE.Mesh(frameGeo, frameMat));

    var outerGeo = this._track(createSquareFrameGeometry(2.06, 0.08));
    var outerMat = this._track(new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
    grp.add(new THREE.Mesh(outerGeo, outerMat));

    grp.position.y = 0.28;
    this.scene.add(grp);
    this._magnifier.cursorGroup = grp;
  };

  Renderer3D.prototype._initDicePool = function () {
    var THREE = global.THREE;
    var pips = {
      1: [[0.5, 0.5]],
      2: [[0.28, 0.28], [0.72, 0.72]],
      3: [[0.26, 0.26], [0.5, 0.5], [0.74, 0.74]],
      4: [[0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72]],
      5: [[0.26, 0.26], [0.74, 0.26], [0.5, 0.5], [0.26, 0.74], [0.74, 0.74]],
      6: [[0.28, 0.24], [0.72, 0.24], [0.28, 0.5], [0.72, 0.5], [0.28, 0.76], [0.72, 0.76]]
    };

    var c = document.createElement('canvas');
    c.width = 768;
    c.height = 128;
    var ctx = c.getContext('2d');

    for (var face = 1; face <= 6; face++) {
      var ox = (face - 1) * 128;
      // Warm glossy ivory face with rounded beveled border shading
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(ox, 0, 128, 128);
      var grad = ctx.createRadialGradient(ox + 52, 46, 8, ox + 64, 64, 72);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.78, '#f8fafc');
      grad.addColorStop(1, '#dce3ec');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(ox + 18, 6);
      ctx.lineTo(ox + 110, 6);
      ctx.quadraticCurveTo(ox + 122, 6, ox + 122, 18);
      ctx.lineTo(ox + 122, 110);
      ctx.quadraticCurveTo(ox + 122, 122, ox + 110, 122);
      ctx.lineTo(ox + 18, 122);
      ctx.quadraticCurveTo(ox + 6, 122, ox + 6, 110);
      ctx.lineTo(ox + 6, 18);
      ctx.quadraticCurveTo(ox + 6, 6, ox + 18, 6);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 4;
      ctx.stroke();

      var pts = pips[face];
      var r = face === 1 ? 25 : 12.5;
      for (var i = 0; i < pts.length; i++) {
        var px = ox + pts[i][0] * 128;
        var py = pts[i][1] * 128;
        // Subtle recessed rim around each pip
        ctx.fillStyle = face === 1 ? '#be123c' : '#334155';
        ctx.beginPath();
        ctx.arc(px, py + 1.5, r + 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = face === 1 ? '#ef4444' : '#0f172a';
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
        // Specular catchlight inside each pip
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath();
        ctx.arc(px - r * 0.28, py - r * 0.28, r * 0.28, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    var atlasTex = this._track(new THREE.CanvasTexture(c));
    atlasTex.minFilter = THREE.LinearFilter;
    atlasTex.magFilter = THREE.LinearFilter;
    atlasTex.generateMipmaps = false;

    // Rounded/beveled 3D die geometry (subdivided cube with soft-clamped corners)
    var diceGeo = this._track(new THREE.BoxGeometry(1.15, 1.15, 1.15, 3, 3, 3));
    var dPos = diceGeo.attributes.position;
    var halfE = 1.15 * 0.5;
    var innerE = halfE - 0.14;
    for (var dv = 0; dv < dPos.count; dv++) {
      var vx = dPos.getX(dv);
      var vy = dPos.getY(dv);
      var vz = dPos.getZ(dv);
      var cx = Math.max(-innerE, Math.min(innerE, vx));
      var cy = Math.max(-innerE, Math.min(innerE, vy));
      var cz = Math.max(-innerE, Math.min(innerE, vz));
      var dx = vx - cx;
      var dy = vy - cy;
      var dz = vz - cz;
      var dl = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (dl > 0.0001) {
        var scaleR = 0.14 / dl;
        dPos.setXYZ(dv, cx + dx * scaleR, cy + dy * scaleR, cz + dz * scaleR);
      }
    }
    diceGeo.computeVertexNormals();
    var uvAttr = diceGeo.attributes.uv;
    var facePips = [2, 5, 1, 6, 3, 4];
    var vertsPerFace = Math.floor(uvAttr.count / 6);
    for (var f = 0; f < 6; f++) {
      var slot = facePips[f] - 1;
      for (var v = 0; v < vertsPerFace; v++) {
        var vi = f * vertsPerFace + v;
        var u = uvAttr.getX(vi);
        var vv = uvAttr.getY(vi);
        uvAttr.setXY(vi, (slot + 0.03 + u * 0.94) / 6.0, 0.03 + vv * 0.94);
      }
    }
    uvAttr.needsUpdate = true;

    var diceMat = this._track(new THREE.MeshPhongMaterial({
      map: atlasTex,
      specular: 0xffffff,
      shininess: 72
    }));
    var diceMesh = new THREE.InstancedMesh(diceGeo, diceMat, 12);
    diceMesh.count = 0;
    diceMesh.visible = false;
    diceMesh.frustumCulled = false;
    this.scene.add(diceMesh);
    this._diceMesh = diceMesh;

    var dShadowGeo = this._track(new THREE.CircleGeometry(0.68, 16));
    dShadowGeo.rotateX(-Math.PI / 2);
    var dShadowMat = this._track(new THREE.MeshBasicMaterial({
      color: 0x0f172a,
      transparent: true,
      opacity: 0.34,
      depthWrite: false
    }));
    var diceShadowMesh = new THREE.InstancedMesh(dShadowGeo, dShadowMat, 12);
    diceShadowMesh.count = 0;
    diceShadowMesh.visible = false;
    diceShadowMesh.frustumCulled = false;
    this.scene.add(diceShadowMesh);
    this._diceShadowMesh = diceShadowMesh;
  };

  // ---------------------------------------------------------------------------
  // Sync Game State
  // ---------------------------------------------------------------------------
  Renderer3D.prototype._buildGalaxyDecor = function (edges) {
    var THREE = global.THREE;
    if (!this.worldGroup || !this.nodeList) return;
    var gNodes = [];
    for (var i = 0; i < this.nodeList.length; i++) {
      if (this.nodeList[i] && this.nodeList[i].region === 'galaxy') {
        gNodes.push(this.nodeList[i]);
      }
    }
    if (gNodes.length === 0) return;

    var minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    var goalNode = gNodes[gNodes.length - 1];
    for (var gi = 0; gi < gNodes.length; gi++) {
      var gn = gNodes[gi];
      if (gn.x < minX) minX = gn.x;
      if (gn.x > maxX) maxX = gn.x;
      if (gn.z < minZ) minZ = gn.z;
      if (gn.z > maxZ) maxZ = gn.z;
      if (gn.type === 'galaxy_goal') goalNode = gn;
    }
    var gCx = (minX + maxX) * 0.5;
    var gCz = (minZ + maxZ) * 0.5;
    var ws = this._worldScale || 1;

    var gGroup = new THREE.Group();
    gGroup.visible = true;
    this.worldGroup.add(gGroup);
    this._galaxyDecorGroup = gGroup;

    // 1. Neon-blue glowing starlight rail strips connecting galaxy edges (1 draw call)
    var railParts = [];
    var unitBox = new THREE.BoxGeometry(1, 1, 1);
    var listEdges = Array.isArray(edges) ? edges : [];
    for (var ei = 0; ei < listEdges.length; ei++) {
      var ed = listEdges[ei];
      if (!ed) continue;
      var na = this.byId[ed.a];
      var nb = this.byId[ed.b];
      if (!na || !nb || na.region !== 'galaxy' || nb.region !== 'galaxy') continue;
      var dx = nb.x - na.x;
      var dz = nb.z - na.z;
      var len = Math.hypot(dx, dz);
      if (len < 0.1) continue;
      var yaw = Math.atan2(dx, dz);
      var mx = (na.x + nb.x) * 0.5;
      var mz = (na.z + nb.z) * 0.5;
      railParts.push({
        geo: unitBox,
        color: 0x38bdf8,
        matrix: makeMatrix(mx, 0.04, mz, 0, yaw, 0, 0.55 * ws, 0.04, len)
      });
      railParts.push({
        geo: unitBox,
        color: 0xe0f2fe,
        matrix: makeMatrix(mx, 0.065, mz, 0, yaw, 0, 0.18 * ws, 0.03, len)
      });
    }
    unitBox.dispose();
    if (railParts.length > 0) {
      var railGeo = this._track(mergeColoredGeometries(railParts));
      var railMat = this._track(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.92 }));
      gGroup.add(new THREE.Mesh(railGeo, railMat));
    }

    // 2. Circular space dock + orbiting asteroids at galaxy_goal (1 draw call)
    var gx = goalNode.x;
    var gz = goalNode.z;
    var dockParts = [];
    var outerRing = new THREE.TorusGeometry(4.6 * ws, 0.36 * ws, 8, 28);
    outerRing.rotateX(Math.PI / 2);
    var innerRing = new THREE.TorusGeometry(2.6 * ws, 0.22 * ws, 8, 24);
    innerRing.rotateX(Math.PI / 2);
    var spoke = new THREE.BoxGeometry(9.0 * ws, 0.18 * ws, 0.35 * ws);
    var corePad = new THREE.CylinderGeometry(1.7 * ws, 2.0 * ws, 0.24 * ws, 20);
    var asteroidGeo = new THREE.DodecahedronGeometry(0.65 * ws, 0);
    dockParts.push({ geo: outerRing, color: 0xcbd5e1, matrix: makeMatrix(gx, 0.14, gz) });
    dockParts.push({ geo: innerRing, color: 0x38bdf8, matrix: makeMatrix(gx, 0.18, gz) });
    dockParts.push({ geo: spoke, color: 0x94a3b8, matrix: makeMatrix(gx, 0.12, gz, 0, 0, 0) });
    dockParts.push({ geo: spoke, color: 0x94a3b8, matrix: makeMatrix(gx, 0.12, gz, 0, Math.PI * 0.5, 0) });
    dockParts.push({ geo: spoke, color: 0x64748b, matrix: makeMatrix(gx, 0.12, gz, 0, Math.PI * 0.25, 0) });
    dockParts.push({ geo: corePad, color: 0x1e3a8a, matrix: makeMatrix(gx, 0.08, gz) });
    var spanR = Math.max(12, (maxX - minX) * 0.55);
    for (var ai = 0; ai < 10; ai++) {
      var aAng = ai * 0.628 + 0.4;
      var aRad = spanR * (0.45 + (ai % 3) * 0.28);
      var aSc = 0.65 + (ai % 4) * 0.32;
      dockParts.push({
        geo: asteroidGeo,
        color: ai % 2 === 0 ? 0x475569 : 0x334155,
        matrix: makeMatrix(gCx + Math.cos(aAng) * aRad, -0.3 + (ai % 3) * 1.1, gCz + Math.sin(aAng) * aRad, ai, ai * 0.7, 0, aSc, aSc * 0.78, aSc)
      });
    }
    outerRing.dispose(); innerRing.dispose(); spoke.dispose(); corePad.dispose(); asteroidGeo.dispose();
    var dockGeo = this._track(mergeColoredGeometries(dockParts));
    var dockMat = this._track(new THREE.MeshLambertMaterial({ vertexColors: true }));
    gGroup.add(new THREE.Mesh(dockGeo, dockMat));

    // 3. Space Rocket hovering beside the GOAL station (1 draw call)
    var rNose = new THREE.ConeGeometry(0.62 * ws, 1.35 * ws, 12);
    var rBody = new THREE.CylinderGeometry(0.62 * ws, 0.68 * ws, 2.1 * ws, 12);
    var rBand = new THREE.CylinderGeometry(0.66 * ws, 0.66 * ws, 0.35 * ws, 12);
    var rFin = new THREE.BoxGeometry(0.14 * ws, 0.9 * ws, 0.75 * ws);
    var rThruster = new THREE.ConeGeometry(0.45 * ws, 0.85 * ws, 10);
    var rGeo = this._track(mergeColoredGeometries([
      { geo: rNose, color: 0xf97316, matrix: makeMatrix(0, 1.72 * ws, 0) },
      { geo: rBody, color: 0xf1f5f9, matrix: makeMatrix(0, 0, 0) },
      { geo: rBand, color: 0x0f172a, matrix: makeMatrix(0, 0.55 * ws, 0) },
      { geo: rBand, color: 0xf97316, matrix: makeMatrix(0, -0.55 * ws, 0) },
      { geo: rFin, color: 0xea580c, matrix: makeMatrix(-0.72 * ws, -0.82 * ws, 0) },
      { geo: rFin, color: 0xea580c, matrix: makeMatrix(0.72 * ws, -0.82 * ws, 0) },
      { geo: rThruster, color: 0xfacc15, matrix: makeMatrix(0, -1.35 * ws, 0, Math.PI, 0, 0) }
    ]));
    rNose.dispose(); rBody.dispose(); rBand.dispose(); rFin.dispose(); rThruster.dispose();
    var rMesh = new THREE.Mesh(rGeo, this._track(new THREE.MeshLambertMaterial({ vertexColors: true })));
    rMesh.position.set(gx - 5.2 * ws, 1.65 * ws, gz + 0.6 * ws);
    rMesh.rotation.z = -Math.PI * 0.44;
    rMesh.rotation.y = 0.25;
    gGroup.add(rMesh);
    this._galaxyRocketGroup = rMesh;

    // 4. Holographic glowing GOAL sign above galaxy_goal (1 draw call)
    var cv = document.createElement('canvas');
    cv.width = 256; cv.height = 96;
    var ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, 256, 96);
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 18;
    ctx.font = '900 72px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#60a5fa';
    ctx.fillText('GOAL', 128, 48);
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#e0f2fe';
    ctx.strokeText('GOAL', 128, 48);
    var goalTex = this._track(new THREE.CanvasTexture(cv));
    goalTex.minFilter = THREE.LinearFilter;
    var gPlane = this._track(new THREE.PlaneGeometry(5.8 * ws, 2.2 * ws));
    var gSignMat = this._track(new THREE.MeshBasicMaterial({
      map: goalTex,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide
    }));
    var gSign = new THREE.Mesh(gPlane, gSignMat);
    gSign.position.set(gx, 2.9 * ws, gz - 0.8 * ws);
    gSign.rotation.x = -0.35;
    gGroup.add(gSign);
    this._galaxyGoalBadge = gSign;

    // 5. Starfield around the galaxy sector (1 Points draw call)
    var starCnt = 220;
    var sPos = new Float32Array(starCnt * 3);
    var sCol = new Float32Array(starCnt * 3);
    var starPalette = [0xffffff, 0x93c5fd, 0xfef08a, 0xc084fc];
    var sc = new THREE.Color();
    for (var si = 0; si < starCnt; si++) {
      var sx = gCx + (Math.sin(si * 12.9898) * 0.5) * (spanR * 2.8);
      var sy = -2.2 + ((si * 19) % 14) * 0.75;
      var sz = gCz + (Math.cos(si * 78.233) * 0.5) * (spanR * 2.6);
      sPos[si * 3] = sx;
      sPos[si * 3 + 1] = sy;
      sPos[si * 3 + 2] = sz;
      sc.setHex(starPalette[si % starPalette.length]);
      sCol[si * 3] = sc.r;
      sCol[si * 3 + 1] = sc.g;
      sCol[si * 3 + 2] = sc.b;
    }
    var starGeo = this._track(new THREE.BufferGeometry());
    starGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(sCol, 3));
    var starMat = this._track(new THREE.PointsMaterial({ size: 0.75, vertexColors: true, sizeAttenuation: true }));
    gGroup.add(new THREE.Points(starGeo, starMat));

    // 6. Midnight cosmos backdrop disk + nebula ring + glowing warp-gate arch at galaxy_goal
    var cosmosR = Math.max(18, spanR * 1.65);
    var cosmosDisk = new THREE.Mesh(
      this._track(new THREE.CircleGeometry(cosmosR, 32)),
      this._track(new THREE.MeshBasicMaterial({ color: 0x05081e, side: THREE.DoubleSide }))
    );
    cosmosDisk.rotation.x = -Math.PI / 2;
    cosmosDisk.position.set(gCx, -0.22, gCz);
    gGroup.add(cosmosDisk);

    var nebulaRing = new THREE.Mesh(
      this._track(new THREE.RingGeometry(cosmosR * 0.72, cosmosR * 0.96, 36)),
      this._track(new THREE.MeshBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.24, side: THREE.DoubleSide }))
    );
    nebulaRing.rotation.x = -Math.PI / 2;
    nebulaRing.position.set(gCx, -0.18, gCz);
    gGroup.add(nebulaRing);

    var warpArch = new THREE.Mesh(
      this._track(new THREE.TorusGeometry(2.1 * ws, 0.22 * ws, 10, 28, Math.PI)),
      this._track(new THREE.MeshBasicMaterial({ color: 0x7dd3fc }))
    );
    warpArch.position.set(gx, 0.25, gz);
    gGroup.add(warpArch);

    // -------------------------------------------------------------------------
    // 7. Bombiras Planet ("Ice & Fire" theme + 3 Fate Doors)
    // -------------------------------------------------------------------------
    var bNodes = [];
    for (var bi = 0; bi < this.nodeList.length; bi++) {
      var bn = this.nodeList[bi];
      if (bn && (bn.region === 'bombiras' || String(bn.id || '').indexOf('bombiras_') === 0)) {
        bNodes.push(bn);
      }
    }
    if (bNodes.length > 0) {
      var bMinX = Infinity, bMaxX = -Infinity, bMinZ = Infinity, bMaxZ = -Infinity;
      var doorNodes = [];
      for (var bni = 0; bni < bNodes.length; bni++) {
        var bnd = bNodes[bni];
        if (bnd.x < bMinX) bMinX = bnd.x;
        if (bnd.x > bMaxX) bMaxX = bnd.x;
        if (bnd.z < bMinZ) bMinZ = bnd.z;
        if (bnd.z > bMaxZ) bMaxZ = bnd.z;
        if (bnd.type === 'bombiras_escape' || String(bnd.id || '').indexOf('bombiras_door') === 0) {
          doorNodes.push(bnd);
        }
      }
      var bCx = (bMinX + bMaxX) * 0.5;
      var bCz = (bMinZ + bMaxZ) * 0.5;
      var bSpan = Math.max(16 * ws, Math.hypot(bMaxX - bMinX, bMaxZ - bMinZ) * 0.72 + 8 * ws);

      var bGroup = new THREE.Group();
      this.worldGroup.add(bGroup);
      this._bombirasDecorGroup = bGroup;

      // Toxic purple planetary disk
      var planetDisk = new THREE.Mesh(
        this._track(new THREE.CylinderGeometry(bSpan, bSpan * 1.04, 0.28, 32)),
        this._track(new THREE.MeshLambertMaterial({ color: 0x3b135c }))
      );
      planetDisk.position.set(bCx, -0.02, bCz);
      bGroup.add(planetDisk);

      // Left side: Fire & Lava rocks/volcanoes; Right side: Ice crystals; 3 Fate Doors
      var bfParts = [];
      var bCone = new THREE.ConeGeometry(0.5, 1, 7);
      var bBox = new THREE.BoxGeometry(1, 1, 1);
      var bSphere = new THREE.SphereGeometry(0.5, 10, 8);
      var bTorus = new THREE.TorusGeometry(0.5, 0.14, 8, 16, Math.PI);

      // Lava volcanoes on left (-X) side (inner + outer clusters visible in normal camera)
      for (var lv = 0; lv < 7; lv++) {
        var la = (lv / 6) * Math.PI - Math.PI * 0.5;
        var radL = bSpan * (lv % 2 === 0 ? 0.46 : 0.72);
        var lx = bCx - Math.cos(la) * radL - 1.5 * ws;
        var lz = bCz + Math.sin(la) * (bSpan * 0.52);
        var ls = (1.6 + (lv % 3) * 0.75) * ws;
        bfParts.push({ geo: bCone, color: 0x451a03, matrix: makeMatrix(lx, 0.55 * ls, lz, 0, lv, 0, ls, ls * 1.15, ls) });
        bfParts.push({ geo: bSphere, color: 0xf97316, matrix: makeMatrix(lx, 1.05 * ls, lz, 0, 0, 0, ls * 0.36, ls * 0.22, ls * 0.36) });
      }
      // Ice crystal clusters on right (+X) side (inner + outer clusters)
      for (var ic = 0; ic < 7; ic++) {
        var ia = (ic / 6) * Math.PI - Math.PI * 0.5;
        var radR = bSpan * (ic % 2 === 0 ? 0.46 : 0.72);
        var ix = bCx + Math.cos(ia) * radR + 1.5 * ws;
        var iz = bCz + Math.sin(ia) * (bSpan * 0.52);
        var isc = (1.4 + (ic % 3) * 0.65) * ws;
        bfParts.push({ geo: bCone, color: 0x38bdf8, matrix: makeMatrix(ix, 0.65 * isc, iz, 0.12, ic, 0.14, isc * 0.55, isc * 1.45, isc * 0.55) });
        bfParts.push({ geo: bCone, color: 0xbae6fd, matrix: makeMatrix(ix + 0.4 * ws, 0.45 * isc, iz + 0.3 * ws, -0.18, ic, -0.22, isc * 0.40, isc * 1.05, isc * 0.40) });
      }
      // 3 Grand Fate Doors at escape nodes
      var doorColors = [0xfacc15, 0x38bdf8, 0xf43f5e];
      for (var di = 0; di < doorNodes.length; di++) {
        var dn = doorNodes[di];
        var dCol = doorColors[di % doorColors.length];
        bfParts.push({ geo: bBox, color: 0x1e1b4b, matrix: makeMatrix(dn.x, 1.45 * ws, dn.z - 0.85 * ws, 0, 0, 0, 2.2 * ws, 2.7 * ws, 0.36 * ws) });
        bfParts.push({ geo: bBox, color: dCol, matrix: makeMatrix(dn.x, 1.40 * ws, dn.z - 0.66 * ws, 0, 0, 0, 1.55 * ws, 2.15 * ws, 0.16 * ws) });
        bfParts.push({ geo: bTorus, color: 0xfacc15, matrix: makeMatrix(dn.x, 2.65 * ws, dn.z - 0.75 * ws, 0, 0, 0, 2.35 * ws, 2.1 * ws, 0.65 * ws) });
        bfParts.push({ geo: bSphere, color: 0xfef08a, matrix: makeMatrix(dn.x, 3.65 * ws, dn.z - 0.75 * ws, 0, 0, 0, 0.46 * ws, 0.46 * ws, 0.46 * ws) });
      }
      bCone.dispose(); bBox.dispose(); bSphere.dispose(); bTorus.dispose();
      if (bfParts.length > 0) {
        var bfGeo = this._track(mergeColoredGeometries(bfParts));
        bGroup.add(new THREE.Mesh(bfGeo, this._track(new THREE.MeshLambertMaterial({ vertexColors: true }))));
      }
    }
  };

  Renderer3D.prototype._applyAtmosphere = function (gameState) {
    if (!this.webglAvailable || !this.scene) return;
    if (gameState) {
      var ps = Array.isArray(gameState.players) ? gameState.players : [];
      var curP = ps[this._currentPlayerIdx] || ps[0] || null;
      var curN = (curP && curP.nodeId && this.byId) ? this.byId[curP.nodeId] : null;
      this._inGalaxyState = !!(curP && (curP.zone === 'galaxy' || (curN && curN.region === 'galaxy')));
    }

    var useGalaxy = !!(this._inGalaxyState || this._focusRegion === 'galaxy');
    var form = this._bombyForm || 'normal';
    var hasEvilBomby = this._bombyHolderIdx >= 0 && (form === 'king' || form === 'destroy' || form === 'big' || form === 'hurricane');
    var mood = useGalaxy ? 'galaxy' : (hasEvilBomby ? 'bomby_purple' : 'normal');
    this._skyMood = mood;

    var dim = !!this._reachDimActive;
    var lightMul = dim ? 0.62 : 1.0;

    if (this._galaxyDecorGroup) {
      this._galaxyDecorGroup.visible = true;
    }

    if (mood === 'bomby_purple') {
      // キングボンビー／デストロイ／ビッグ／ハリケーン出現時の不気味な紫空＆盤面トーン
      if (this.scene.background) this.scene.background.setHex(dim ? 0x280d42 : 0x3b155e);
      if (this.scene.fog && this.scene.fog.color) this.scene.fog.color.setHex(dim ? 0x371454 : 0x562080);
      if (this._sceneLights && this._sceneLights.length >= 3) {
        var h0 = this._sceneLights[0];
        if (h0 && h0.light) { h0.light.color.setHex(0xc084fc); h0.light.groundColor.setHex(0x2e104d); h0.light.intensity = h0.base * 0.92 * lightMul; }
        var s0 = this._sceneLights[1];
        if (s0 && s0.light) { s0.light.color.setHex(0xd8b4fe); s0.light.intensity = s0.base * 0.88 * lightMul; }
        var f0 = this._sceneLights[2];
        if (f0 && f0.light) { f0.light.color.setHex(0xa855f7); f0.light.intensity = f0.base * 1.15 * lightMul; }
      }
      if (this._oceanMat && this._oceanMat.color) this._oceanMat.color.setHex(dim ? 0x33154d : 0x4a206b);
      if (this._terrainMaterial && this._terrainMaterial.color) {
        this._terrainMaterial.color.setHex(dim ? 0x62398a : 0x7e4eb0);
        this._terrainMaterial.needsUpdate = true;
      }
      return;
    }

    if (mood === 'galaxy') {
      // 銀河鉄道モードの宇宙空間＆ネオンスターライト
      if (this.scene.background) this.scene.background.setHex(dim ? 0x050818 : 0x080c24);
      if (this.scene.fog && this.scene.fog.color) this.scene.fog.color.setHex(dim ? 0x0c1028 : 0x141840);
      if (this._sceneLights && this._sceneLights.length >= 3) {
        var h1 = this._sceneLights[0];
        if (h1 && h1.light) { h1.light.color.setHex(0x93c5fd); h1.light.groundColor.setHex(0x1e1b4b); h1.light.intensity = h1.base * 0.95 * lightMul; }
        var s1 = this._sceneLights[1];
        if (s1 && s1.light) { s1.light.color.setHex(0xe0f2fe); s1.light.intensity = s1.base * 0.92 * lightMul; }
        var f1 = this._sceneLights[2];
        if (f1 && f1.light) { f1.light.color.setHex(0x818cf8); f1.light.intensity = f1.base * 1.1 * lightMul; }
      }
      if (this._oceanMat && this._oceanMat.color) this._oceanMat.color.setHex(0x070a20);
      if (this._terrainMaterial && this._terrainMaterial.color) {
        this._terrainMaterial.color.setHex(0x312e81);
        this._terrainMaterial.needsUpdate = true;
      }
      return;
    }

    // 通常モード（青空＆季節色）
    if (this.scene.background) this.scene.background.setHex(dim ? 0x345e85 : 0x5ebdf2);
    if (this.scene.fog && this.scene.fog.color) this.scene.fog.color.setHex(dim ? 0x4575a0 : 0x7ccdfa);
    if (this._sceneLights && this._sceneLights.length >= 3) {
      var h2 = this._sceneLights[0];
      if (h2 && h2.light) { h2.light.color.setHex(h2.sky || 0xf8fbff); h2.light.groundColor.setHex(h2.ground || 0x56805a); h2.light.intensity = h2.base * lightMul; }
      var s2 = this._sceneLights[1];
      if (s2 && s2.light) { s2.light.color.setHex(s2.col || 0xfff7e8); s2.light.intensity = s2.base * lightMul; }
      var f2 = this._sceneLights[2];
      if (f2 && f2.light) { f2.light.color.setHex(f2.col || 0xdbeafe); f2.light.intensity = f2.base * lightMul; }
    }
    if (this._oceanMat && this._oceanMat.color) this._oceanMat.color.setHex(dim ? 0x7a93ab : 0xffffff);
    this._applySeasonColors(this._lastMonth || 4, true);
  };

  Renderer3D.prototype.syncState = function (gameState) {
    if (!this.webglAvailable || !gameState) return;

    if (typeof gameState.currentPlayerIdx === 'number') {
      this._currentPlayerIdx = gameState.currentPlayerIdx;
    }
    this._lastPropertyOwners = gameState.propertyOwners || {};
    this._lastMonth = gameState.currentMonth || 4;
    this._applySeasonColors(this._lastMonth, false);
    this._updateStationMonopolies(this._lastPropertyOwners, gameState.monopolies || {});
    this._updateTrains(gameState.players || []);
    this._updateBomby(gameState.bomby, gameState.players || []);
    this._updateOidon(gameState.oidon, gameState.players || []);
    this._updateGoalBeacon(gameState.goalNodeId);
    this._updateUnchis(gameState.unchis || {});
    this._applyAtmosphere(gameState);
  };

  Renderer3D.prototype._applySeasonColors = function (month, force) {
    var season = getSeasonForMonth(month);
    if (!force && season === this._lastSeason) return;
    this._lastSeason = season;

    if (this._terrainMaterial) {
      if (season === 'winter' && this._snowTex) {
        this._terrainMaterial.map = this._snowTex;
        this._terrainMaterial.color.setHex(0xffffff);
      } else if (season === 'autumn' && this._autumnTex) {
        this._terrainMaterial.map = this._autumnTex;
        this._terrainMaterial.color.setHex(0xffffff);
      } else {
        if (this._grassTex) this._terrainMaterial.map = this._grassTex;
        if (season === 'summer') this._terrainMaterial.color.setHex(0x88dd80);
        else this._terrainMaterial.color.setHex(0xf2f7e8);
      }
      this._terrainMaterial.needsUpdate = true;
    }

    if (this._foliageMesh && this._foliageMesh.instanceColor) {
      var col = this._tmpColor;
      var autumnPalette = [0xf97316, 0xf59e0b, 0xef4444, 0xfacc15];
      var winterPalette = [0xf4f9ff, 0xe4f1fc, 0xcbe3f7, 0xd8ebfa];
      for (var i = 0; i < this._sceneryCounts.trees; i++) {
        var seed = this._treeSeeds[i] || 0;
        if (season === 'spring') col.setHex(seed > 0.5 ? 0x76ea38 : 0x92f444);
        else if (season === 'summer') col.setHex(seed > 0.5 ? 0x32a83c : 0x248e32);
        else if (season === 'autumn') col.setHex(autumnPalette[i % autumnPalette.length]);
        else col.setHex(winterPalette[i % winterPalette.length]);
        this._foliageMesh.setColorAt(i, col);
      }
      this._foliageMesh.instanceColor.needsUpdate = true;
    }

    if (this._pineMesh && this._pineMesh.instanceColor) {
      var pCol = this._tmpColor;
      var autumnPinePalette = [0x8ea828, 0xc49a22, 0xd97706];
      var winterPinePalette = [0xdcf0fc, 0xc4dff5, 0xeef8ff];
      for (var pi = 0; pi < this._sceneryCounts.pines; pi++) {
        var pSeed = this._pineSeeds[pi] || 0;
        if (season === 'spring') pCol.setHex(pSeed > 0.5 ? 0x24822e : 0x329836);
        else if (season === 'summer') pCol.setHex(pSeed > 0.5 ? 0x186b24 : 0x227c2c);
        else if (season === 'autumn') pCol.setHex(autumnPinePalette[pi % autumnPinePalette.length]);
        else pCol.setHex(winterPinePalette[pi % winterPinePalette.length]);
        this._pineMesh.setColorAt(pi, pCol);
      }
      this._pineMesh.instanceColor.needsUpdate = true;
    }

    if (this._sakuraMesh && this._sakuraMesh.instanceColor) {
      var sCol = this._tmpColor;
      for (var s = 0; s < this._sceneryCounts.sakura; s++) {
        if (season === 'spring') sCol.setHex(s % 2 === 0 ? 0xff8fbe : 0xffaad0);
        else if (season === 'summer') sCol.setHex(0x32a442);
        else if (season === 'autumn') sCol.setHex(s % 2 === 0 ? 0xf97316 : 0xea580c);
        else sCol.setHex(s % 2 === 0 ? 0xf2f8ff : 0xdbeeff);
        this._sakuraMesh.setColorAt(s, sCol);
      }
      this._sakuraMesh.instanceColor.needsUpdate = true;
    }

    if (this._mountainBodyMesh && this._mountainBodyMesh.instanceColor) {
      var mCol = this._tmpColor;
      if (season === 'spring') mCol.setHex(0x9ce83c);
      else if (season === 'summer') mCol.setHex(0x68c63a);
      else if (season === 'autumn') mCol.setHex(0xf5be3c);
      else mCol.setHex(0xd6ebfa);
      for (var m = 0; m < this._mountainBodyMesh.count; m++) {
        this._mountainBodyMesh.setColorAt(m, mCol);
      }
      this._mountainBodyMesh.instanceColor.needsUpdate = true;
    }
  };

  Renderer3D.prototype._updateStationMonopolies = function (propertyOwners, monopolies) {
    if (!this._signMonopolyAttr) return;
    // 物件所有者・独占状態の簡易シグネチャで前回と同一なら全駅ループをスキップ
    var poKeys = propertyOwners ? Object.keys(propertyOwners) : [];
    var moKeys = monopolies ? Object.keys(monopolies) : [];
    var sigParts = [poKeys.length, moKeys.length];
    for (var si = 0; si < poKeys.length; si++) {
      var pk = poKeys[si];
      var pr = propertyOwners[pk];
      sigParts.push(pk + ':' + (pr ? pr.ownerIdx : -1));
    }
    for (var mi = 0; mi < moKeys.length; mi++) {
      var mk = moKeys[mi];
      sigParts.push('m:' + mk + ':' + monopolies[mk]);
    }
    var nextMonoSig = sigParts.join('|');
    if (this._lastMonopolySig === nextMonoSig) return;
    this._lastMonopolySig = nextMonoSig;

    var pColors = (Momo.Config && Momo.Config.PLAYER_COLORS) || [];
    var arr = this._signMonopolyAttr.array;
    var col = this._tmpColor;
    if (!this._lastMonoOwnerByNode) this._lastMonoOwnerByNode = {};
    var anyChanged = false;

    for (var i = 0; i < this.nodeList.length; i++) {
      var node = this.nodeList[i];
      if (node.type !== 'property') continue;
      var slot = this._signSlotByNodeId[node.id];
      if (slot == null) continue;

      var monoOwner = -1;
      if (monopolies && typeof monopolies[node.id] === 'number') {
        monoOwner = monopolies[node.id];
      } else {
        var props = node.properties;
        if (Array.isArray(props) && props.length > 0) {
          var firstRec = propertyOwners[props[0].id];
          if (firstRec && typeof firstRec.ownerIdx === 'number') {
            var cand = firstRec.ownerIdx;
            var allMatch = true;
            for (var p = 1; p < props.length; p++) {
              var rec = propertyOwners[props[p].id];
              if (!rec || rec.ownerIdx !== cand) {
                allMatch = false;
                break;
              }
            }
            if (allMatch) monoOwner = cand;
          }
        }
      }

      if (this._lastMonoOwnerByNode[node.id] === monoOwner) continue;
      this._lastMonoOwnerByNode[node.id] = monoOwner;
      anyChanged = true;

      var base = slot * 4;
      if (monoOwner >= 0 && pColors[monoOwner]) {
        col.setHex(pColors[monoOwner].hexNum);
        arr[base] = col.r;
        arr[base + 1] = col.g;
        arr[base + 2] = col.b;
        arr[base + 3] = 1.0;
      } else {
        arr[base] = 0;
        arr[base + 1] = 0;
        arr[base + 2] = 0;
        arr[base + 3] = 0.0;
      }
    }
    if (anyChanged) this._signMonopolyAttr.needsUpdate = true;
  };

  function isSeaNode(node) {
    if (!node) return false;
    var t = String(node.type || '');
    return t === 'port' || t.indexOf('sea_') === 0 || !!node.isSeaRoute;
  }

  Renderer3D.prototype._setTrainShadowSlot = function (slotIdx, x, y, z, yaw, scale, visible) {
    var maxP = this._maxPlayers || (this._trains ? this._trains.length : 8);
    if (!this._trainShadowMesh || slotIdx == null || slotIdx < 0 || slotIdx >= maxP) return;
    if (!visible) {
      this._tmpVec3.set(0, -80, 0);
      this._tmpVec3b.set(0.0001, 0.0001, 0.0001);
      this._tmpQuat.set(0, 0, 0, 1);
    } else {
      var sc = scale || 1;
      this._tmpVec3.set(x, y, z);
      this._tmpVec3b.set(sc * 0.44, 1, sc * 1.12);
      this._tmpQuat.setFromAxisAngle(this._yAxis, yaw || 0);
    }
    this._tmpMat4.compose(this._tmpVec3, this._tmpQuat, this._tmpVec3b);
    this._trainShadowMesh.setMatrixAt(slotIdx, this._tmpMat4);
    this._trainShadowMesh.instanceMatrix.needsUpdate = true;
  };

  Renderer3D.prototype._setTrainVisualMode = function (train, modeOrAir) {
    if (!train) return;
    var isAir = modeOrAir === true || modeOrAir === 'air';
    var isSea = !isAir && modeOrAir === 'sea';
    train.isAirMode = isAir;
    train.isSeaMode = isSea;
    if (train.trainMesh) train.trainMesh.visible = !isAir && !isSea;
    if (train.steamGroup) train.steamGroup.visible = !isAir && !isSea;
    if (train.shipRoot) train.shipRoot.visible = isSea;
    if (train.planeMesh) {
      train.planeMesh.visible = isAir;
      train.planeMesh.rotation.x = 0;
    }
    if (train.planeShadowMesh) {
      train.planeShadowMesh.visible = isAir && train.group.visible;
    }
    if (isAir || isSea || !train.group.visible) {
      this._setTrainShadowSlot(train.slotIdx, 0, -80, 0, 0, 0, false);
    }
  };

  Renderer3D.prototype._hideTrain = function (train) {
    if (!train) return;
    train.group.visible = false;
    if (train.trainMesh) train.trainMesh.visible = false;
    if (train.shipRoot) train.shipRoot.visible = false;
    if (train.planeMesh) train.planeMesh.visible = false;
    if (train.planeShadowMesh) train.planeShadowMesh.visible = false;
    if (train.steamGroup) train.steamGroup.visible = false;
    if (train.auraMesh) train.auraMesh.visible = false;
    this._setTrainShadowSlot(train.slotIdx, 0, -80, 0, 0, 0, false);
    train.isAirMode = false;
    train.isSeaMode = false;
    train.nodeId = null;
    train.hasPos = false;
  };

  Renderer3D.prototype._updateTrains = function (players) {
    var ws = this._worldScale || 1;
    var maxP = this._trains ? this._trains.length : 8;
    var stackOffsets = [
      [-0.47 * ws, -0.38 * ws],
      [0.47 * ws, -0.38 * ws],
      [-0.47 * ws, 0.38 * ws],
      [0.47 * ws, 0.38 * ws],
      [0.0, -0.58 * ws],
      [0.0, 0.58 * ws],
      [-0.64 * ws, 0.0],
      [0.64 * ws, 0.0]
    ];

    var byNode = {};
    for (var i = 0; i < players.length && i < maxP; i++) {
      var pl = players[i];
      if (!pl || !pl.nodeId) continue;
      if (!byNode[pl.nodeId]) byNode[pl.nodeId] = [];
      byNode[pl.nodeId].push(i);
    }

    for (var idx = 0; idx < maxP; idx++) {
      var train = this._trains[idx];
      if (!train) continue;
      var p = idx < players.length ? players[idx] : null;
      if (!p || !p.nodeId || !this.byId[p.nodeId] || this._titleShowcaseMode) {
        this._hideTrain(train);
        continue;
      }
      train.group.visible = true;
      train.auraMesh.visible = (p.zekkochoTurns || 0) > 0;

      if (this._animatingPlayerIdx === idx) {
        continue;
      }

      var node = this.byId[p.nodeId];
      var isAir = !!(node && node.isAirRoute);
      var isSea = !isAir && isSeaNode(node);
      this._setTrainVisualMode(train, isAir ? 'air' : (isSea ? 'sea' : 'rail'));

      var group = byNode[p.nodeId] || [idx];
      var slot = group.indexOf(idx);
      var offX = 0;
      var offZ = 0;
      var scale = 0.86 * ws;

      if (group.length > 1) {
        var off = stackOffsets[slot % stackOffsets.length];
        offX = off[0];
        offZ = off[1];
        scale = (group.length > 4 ? 0.48 : 0.57) * ws;
      }

      var baseY = getTrainBaseY(node);
      var targetX = node.x + offX;
      var targetZ = node.z + offZ;
      var targetYaw = train.group.rotation.y;
      if (p.prevNodeId && this.byId[p.prevNodeId] && p.prevNodeId !== p.nodeId) {
        var prev = this.byId[p.prevNodeId];
        targetYaw = Math.atan2(node.x - prev.x, node.z - prev.z);
      }

      train.baseY = baseY;
      train.nodeId = p.nodeId;
      train.yaw = targetYaw;
      if (!train.targetPos) train.targetPos = { x: targetX, y: baseY, z: targetZ };
      else { train.targetPos.x = targetX; train.targetPos.y = baseY; train.targetPos.z = targetZ; }
      train.targetScale = scale;
      train.targetYaw = targetYaw;
      train.shadowSurfY = getNodeSurfaceY(node) + 0.012;

      var dx = targetX - train.group.position.x;
      var dz = targetZ - train.group.position.z;
      var farJump = (dx * dx + dz * dz) > (16 * ws) * (16 * ws);
      if (!train.hasPos || farJump) {
        train.group.position.set(targetX, baseY, targetZ);
        train.group.scale.set(scale, scale, scale);
        train.group.rotation.y = targetYaw;
        train.hasPos = true;
        if (train.planeShadowMesh) {
          train.planeShadowMesh.visible = isAir;
          if (isAir) {
            var shY = this._getShadowSurfaceY(targetX, targetZ);
            train.planeShadowMesh.position.set(targetX, shY, targetZ);
            train.planeShadowMesh.scale.set(scale * 0.72, 1, scale * 0.62);
          }
        }
        this._setTrainShadowSlot(
          idx,
          targetX,
          train.shadowSurfY,
          targetZ,
          targetYaw,
          scale,
          !isAir && train.group.visible
        );
      }
    }
  };

  Renderer3D.prototype._updateBomby = function (bomby, players) {
    if (!this._bombyGroup) return;
    if (this._titleShowcaseMode || !bomby || typeof bomby.holderIdx !== 'number' || bomby.holderIdx < 0 || !players[bomby.holderIdx]) {
      this._bombyGroup.visible = false;
      if (this._bombyParts && this._bombyParts.vortexMesh) {
        this._bombyParts.vortexMesh.visible = false;
      }
      this._bombyHolderIdx = -1;
      return;
    }

    this._bombyHolderIdx = bomby.holderIdx;
    this._bombyForm = bomby.form || 'normal';
    var train = this._trains[bomby.holderIdx];
    this._bombyGroup.visible = !!(train && train.group.visible);
    this._syncBombyVisuals();
  };

  Renderer3D.prototype._getOidonPlacement = function (ws, isAir) {
    return {
      offX: 0.70 * ws,
      offZ: -0.34 * ws,
      offY: isAir ? 0.28 * ws : 0.36 * ws
    };
  };

  Renderer3D.prototype._updateOidon = function (oidon, players) {
    if (!this._oidonGroup) return;
    var holderIdx = (oidon && typeof oidon.holderIdx === 'number') ? oidon.holderIdx : -1;
    var holderPlayer = (holderIdx >= 0 && players && players[holderIdx]) ? players[holderIdx] : null;
    // Bomby has display priority over historical heroes; also respect activeHeroId when multiple heroes are owned
    var blockedByBomby = holderIdx >= 0 && this._bombyHolderIdx === holderIdx && this._bombyGroup && this._bombyGroup.visible;
    var activeHero = holderPlayer && holderPlayer.activeHeroId ? String(holderPlayer.activeHeroId) : '';
    var blockedByOtherHero = activeHero && activeHero !== 'hero_kagoshima' && activeHero !== 'oidon';
    if (this._titleShowcaseMode || !holderPlayer || blockedByBomby || blockedByOtherHero) {
      this._oidonGroup.visible = false;
      this._oidonHolderIdx = -1;
      this._oidonHasPos = false;
      this._oidonPrevHolderIdx = -1;
      return;
    }

    this._oidonHolderIdx = holderIdx;
    var train = this._trains[holderIdx];
    this._oidonGroup.visible = !!(train && train.group.visible);
    if (!this._oidonGroup.visible) {
      this._oidonHasPos = false;
      this._oidonPrevHolderIdx = -1;
      return;
    }

    var ws = this._worldScale || 1;
    var isAir = !!(train && train.isAirMode);
    var place = this._getOidonPlacement(ws, isAir);
    var trainNode = (holderPlayer.nodeId && this.byId[holderPlayer.nodeId]) || ((train && train.nodeId) ? this.byId[train.nodeId] : null);
    var trainFloorY = trainNode ? getTrainBaseY(trainNode) : (isAir ? 3.85 : 0.36);
    this._oidonBaseY = trainFloorY + place.offY;
    this._oidonGroup.scale.setScalar(ws * 1.12);
    if (train) {
      var baseX = train.targetPos ? train.targetPos.x : (trainNode ? trainNode.x : train.group.position.x);
      var baseZ = train.targetPos ? train.targetPos.z : (trainNode ? trainNode.z : train.group.position.z);
      var yaw = typeof train.yaw === 'number' ? train.yaw : 0;
      var ox = baseX - Math.sin(yaw) * 0.85 * ws + place.offX * 0.45;
      var oz = baseZ - Math.cos(yaw) * 0.85 * ws + place.offZ * 0.45;
      if (!this._oidonTargetPos) this._oidonTargetPos = { x: ox, y: this._oidonBaseY, z: oz };
      else { this._oidonTargetPos.x = ox; this._oidonTargetPos.y = this._oidonBaseY; this._oidonTargetPos.z = oz; }
      var dxO = ox - this._oidonGroup.position.x;
      var dzO = oz - this._oidonGroup.position.z;
      var farJumpO = (dxO * dxO + dzO * dzO) > (18 * ws) * (18 * ws);
      if (!this._oidonHasPos || this._oidonPrevHolderIdx !== this._oidonHolderIdx || farJumpO) {
        this._oidonGroup.position.set(ox, this._oidonBaseY, oz);
      }
      this._oidonHasPos = true;
      this._oidonPrevHolderIdx = this._oidonHolderIdx;
    }
  };

  Renderer3D.prototype._restoreHiddenStationHouse = function () {
    if (!this._hiddenHouseNodeId || !this._houseMesh) {
      this._hiddenHouseNodeId = null;
      return;
    }
    var prevSlot = this._houseSlotByNodeId[this._hiddenHouseNodeId];
    var prevMat = this._houseMatrixByNodeId[this._hiddenHouseNodeId];
    if (prevSlot != null && prevMat) {
      this._houseMesh.setMatrixAt(prevSlot, prevMat);
      this._houseMesh.instanceMatrix.needsUpdate = true;
    }
    this._hiddenHouseNodeId = null;
  };

  Renderer3D.prototype._updateGoalBeacon = function (goalNodeId) {
    this._lastGoalNodeId = goalNodeId || null;
    this._restoreHiddenStationHouse();
    if (!this._goalGroup) return;
    var node = goalNodeId ? this.byId[goalNodeId] : null;
    if (!node || this._titleShowcaseMode) {
      this._goalGroup.visible = false;
      return;
    }
    var ws = this._worldScale || 1;
    var ts = this._tileSize || (1.66 * ws);
    var gScale = ws * 1.10;
    var surfY = getNodeSurfaceY(node);
    this._goalGroup.visible = true;
    this._goalGroup.scale.set(gScale, gScale, gScale);
    this._goalGroup.position.set(node.x, (surfY + 0.01) - 0.25 * gScale, node.z);

    if (this._houseMesh && this._houseSlotByNodeId[goalNodeId] != null) {
      var hSlot = this._houseSlotByNodeId[goalNodeId];
      this._houseMesh.setMatrixAt(hSlot, makeMatrix(node.x, -50, node.z, 0, 0, 0, 0.0001, 0.0001, 0.0001));
      this._houseMesh.instanceMatrix.needsUpdate = true;
      this._hiddenHouseNodeId = goalNodeId;
    }

    var ap = this._stationApronById ? this._stationApronById[goalNodeId] : null;
    var lx = 0;
    var lz = -(ts * 0.96) / gScale;
    var ly = 0.14;
    var yaw = 0;
    if (ap) {
      var radPush = ts * 0.10;
      lx = (ap.x + (ap.ux || 0) * radPush - node.x) / gScale;
      lz = (ap.z + (ap.uz || 0) * radPush - node.z) / gScale;
      var apronY = (ap.baseY != null ? ap.baseY : getNodeBaseY(node)) - 0.02;
      ly = (apronY - this._goalGroup.position.y) / gScale;
      yaw = ap.yaw || 0;
    }
    if (this._goalHouseMesh) {
      this._goalHouseMesh.position.set(lx, ly, lz);
      this._goalHouseMesh.rotation.y = yaw;
    }
    if (this._goalStationGlbNode) {
      this._goalStationGlbNode.position.set(lx, ly, lz);
      this._goalStationGlbNode.rotation.y = yaw;
    }
  };

  Renderer3D.prototype._updateUnchis = function (unchis) {
    if (!this._unchiMesh) return;
    var ws = this._worldScale || 1;
    var modelScale = 1.58 * ws;
    var warningScale = 1.42 * ws;
    var keys = Object.keys(unchis);
    var idx = 0;
    for (var i = 0; i < keys.length && idx < 32; i++) {
      var nodeId = keys[i];
      if ((unchis[nodeId] || 0) <= 0) continue;
      var node = this.byId[nodeId];
      if (!node) continue;
      var sy = getNodeSurfaceY(node);
      this._unchiMesh.setMatrixAt(idx, makeMatrix(
        node.x, sy, node.z, 0, 0, 0, modelScale, modelScale * 1.10, modelScale
      ));
      if (this._unchiWarningMesh) {
        this._unchiWarningMesh.setMatrixAt(idx, makeMatrix(
          node.x, sy, node.z, 0, 0, 0, warningScale, 1, warningScale
        ));
      }
      idx++;
    }
    this._unchiMesh.count = idx;
    this._unchiMesh.visible = idx > 0;
    this._unchiMesh.instanceMatrix.needsUpdate = true;
    if (this._unchiWarningMesh) {
      this._unchiWarningMesh.count = idx;
      this._unchiWarningMesh.visible = idx > 0;
      this._unchiWarningMesh.instanceMatrix.needsUpdate = true;
    }
  };

  // ---------------------------------------------------------------------------
  // Animations: Dice & Train Step
  // ---------------------------------------------------------------------------
  Renderer3D.prototype.animateRollDice = function (diceValues) {
    var self = this;
    var values = Array.isArray(diceValues) ? diceValues : [diceValues || 1];
    if (values.length === 0) values = [1];

    if (!this.webglAvailable || !this._diceMesh) {
      return Promise.resolve();
    }

    this._clearDice();
    var THREE = global.THREE;
    var preset = this._getPreset(this.qualityKey);
    var duration = preset.animations === 'reduced' ? 560 : 750;

    var ws = this._worldScale || 1;
    var dScale = 0.92 * ws;
    var anchorX = this._camTarget.x;
    var anchorZ = this._camTarget.z;
    var activeTrain = this._trains[this._currentPlayerIdx];
    var maxFloorY = 0.36;
    if (activeTrain && activeTrain.group && activeTrain.group.visible) {
      anchorX = activeTrain.group.position.x;
      anchorZ = activeTrain.group.position.z;
      var trainNode = activeTrain.nodeId ? this.byId[activeTrain.nodeId] : null;
      if (trainNode) {
        maxFloorY = Math.max(maxFloorY, getTrainBaseY(trainNode), getNodeSurfaceY(trainNode));
      } else if (typeof activeTrain.baseY === 'number') {
        maxFloorY = Math.max(maxFloorY, activeTrain.baseY);
      }
    }
    var count = Math.min(values.length, 12);
    var cols = Math.min(count, 4);
    var spacing = 1.55 * dScale;

    var placements = [];
    for (var pi = 0; pi < count; pi++) {
      var col = pi % cols;
      var row = Math.floor(pi / cols);
      var rowCount = Math.ceil(count / cols);
      var ox = (col - (cols - 1) * 0.5) * spacing;
      var oz = (row - (rowCount - 1) * 0.5) * spacing;
      var dX = anchorX + ox;
      var dZ = anchorZ + oz;
      var nearN = this._findClosestNode(dX, dZ, (this._tileSize || 1.48) * 1.15);
      if (nearN) {
        maxFloorY = Math.max(maxFloorY, getNodeSurfaceY(nearN));
      }
      var dShY = nearN
        ? (nearN.isAirRoute ? getNodeSurfaceY(nearN) : getNodeSurfaceY(nearN) + 0.016)
        : (this._isPointOnLand(dX, dZ) ? 0.21 : 0.03);
      placements.push({ dX: dX, dZ: dZ, dShY: dShY });
    }

    var topY = maxFloorY + 5.20 * ws * 0.9;
    var baseThrowY = maxFloorY + 2.50 * ws * 0.9;
    var arcH = 2.75 * ws * 0.9;
    var landBaseY = maxFloorY + 2.20 * ws * 0.9;
    var bounceH = 0.42 * ws * 0.9;

    var tiltQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.36);

    function targetQuatForValue(val) {
      var q = new THREE.Quaternion();
      var e = new THREE.Euler(0, 0, 0, 'XYZ');
      if (val === 6) e.set(Math.PI, 0, 0);
      else if (val === 2) e.set(0, 0, Math.PI / 2);
      else if (val === 5) e.set(0, 0, -Math.PI / 2);
      else if (val === 3) e.set(-Math.PI / 2, 0, 0);
      else if (val === 4) e.set(Math.PI / 2, 0, 0);
      q.setFromEuler(e);
      return tiltQ.clone().multiply(q);
    }

    var spinE = new THREE.Euler();
    var spinQ = new THREE.Quaternion();
    var posV = new THREE.Vector3();
    var scaleV = new THREE.Vector3(dScale, dScale, dScale);

    for (var i = 0; i < count; i++) {
      var val = Math.max(1, Math.min(6, Math.round(values[i] || 1)));
      var pl = placements[i];
      var targetQ = targetQuatForValue(val);
      this._activeDiceObjs.push({
        baseX: pl.dX,
        baseZ: pl.dZ,
        y: topY,
        shadowY: pl.dShY,
        scale: dScale,
        startSpin: new THREE.Euler(i * 1.1, i * 1.7, i * 0.9),
        targetQ: targetQ
      });
      posV.set(pl.dX, topY, pl.dZ);
      this._tmpMat4.compose(posV, targetQ, scaleV);
      this._diceMesh.setMatrixAt(i, this._tmpMat4);
    }
    this._diceMesh.renderOrder = 20;
    this._diceMesh.count = count;
    this._diceMesh.visible = true;
    this._diceMesh.instanceMatrix.needsUpdate = true;
    this._syncDiceShadows(1);

    return this._runTimedAnimation(duration, function (p, tNow) {
      var settleRatio = 0.68;
      for (var d = 0; d < self._activeDiceObjs.length; d++) {
        var obj = self._activeDiceObjs[d];
        if (p < settleRatio) {
          var tp = p / settleRatio;
          obj.y = baseThrowY + Math.sin(tp * Math.PI) * arcH;
          spinE.set(
            obj.startSpin.x + tp * Math.PI * 5,
            obj.startSpin.y + tp * Math.PI * 4,
            obj.startSpin.z + tp * Math.PI * 3
          );
          spinQ.setFromEuler(spinE);
        } else {
          var sp = (p - settleRatio) / (1 - settleRatio);
          var bounce = Math.abs(Math.sin(sp * Math.PI * 1.5)) * (1 - sp) * bounceH;
          obj.y = landBaseY + bounce;
          spinQ.copy(obj.targetQ);
        }
        posV.set(obj.baseX, obj.y, obj.baseZ);
        self._tmpMat4.compose(posV, spinQ, scaleV);
        self._diceMesh.setMatrixAt(d, self._tmpMat4);
      }
      self._diceMesh.instanceMatrix.needsUpdate = true;
      self._syncDiceShadows(1);

      if (p >= 1) {
        self._diceFadeOut = { start: tNow, duration: 380 };
      }
    });
  };

  Renderer3D.prototype._runTimedAnimation = function (duration, stepFn) {
    var self = this;
    return new Promise(function (resolve) {
      var start = performance.now();
      var done = false;
      var safetyTimer = null;

      function finish(tNow) {
        if (done) return true;
        done = true;
        if (safetyTimer) {
          global.clearTimeout(safetyTimer);
          safetyTimer = null;
        }
        stepFn(1, tNow);
        resolve();
        return true;
      }

      var entry = {
        resolve: function () {
          finish(performance.now());
        },
        update: function (now) {
          var tNow = Math.max(now, performance.now());
          var p = Math.min(1, Math.max(0, tNow - start) / duration);
          if (p >= 1) {
            return finish(tNow);
          }
          stepFn(p, tNow);
          return false;
        }
      };

      safetyTimer = global.setTimeout(function () {
        if (done) return;
        var idx = self._pendingPromises.indexOf(entry);
        if (idx >= 0) self._pendingPromises.splice(idx, 1);
        finish(performance.now());
      }, duration + 260);

      self._pendingPromises.push(entry);
    });
  };

  Renderer3D.prototype._syncDiceShadows = function (fadeMult) {
    if (!this._diceShadowMesh) return;
    var count = this._activeDiceObjs ? this._activeDiceObjs.length : 0;
    this._diceShadowMesh.count = count;
    this._diceShadowMesh.visible = count > 0;
    if (count === 0) return;
    var fm = typeof fadeMult === 'number' ? fadeMult : 1;
    var idQ = this._diceShadowIdQuat || (this._diceShadowIdQuat = new global.THREE.Quaternion());
    for (var i = 0; i < count; i++) {
      var obj = this._activeDiceObjs[i];
      var shY = obj.shadowY != null ? obj.shadowY : 0.36;
      var hAbove = Math.max(0, obj.y - shY);
      var elev = Math.max(0.45, 1.0 - hAbove * 0.10);
      var s = Math.max(0.01, (obj.scale || 1) * elev * fm);
      this._tmpVec3.set(obj.baseX, shY, obj.baseZ);
      this._tmpVec3b.set(s, 1, s);
      this._tmpMat4.compose(this._tmpVec3, idQ, this._tmpVec3b);
      this._diceShadowMesh.setMatrixAt(i, this._tmpMat4);
    }
    this._diceShadowMesh.instanceMatrix.needsUpdate = true;
  };

  Renderer3D.prototype._clearDice = function () {
    if (this._diceMesh) {
      this._diceMesh.count = 0;
      this._diceMesh.visible = false;
      this._diceMesh.instanceMatrix.needsUpdate = true;
    }
    if (this._diceShadowMesh) {
      this._diceShadowMesh.count = 0;
      this._diceShadowMesh.visible = false;
      this._diceShadowMesh.instanceMatrix.needsUpdate = true;
    }
    this._activeDiceObjs = [];
    this._diceFadeOut = null;
  };

  Renderer3D.prototype.animateTrainStep = function (playerIdx, fromNodeId, toNodeId, undone, opts) {
    var self = this;
    var fromNode = this.byId[fromNodeId];
    var toNode = this.byId[toNodeId];
    var train = this._trains[playerIdx];

    if (!this.webglAvailable || !fromNode || !toNode || !train) {
      return Promise.resolve();
    }

    var ws = this._worldScale || 1;
    var preset = this._getPreset(this.qualityKey);
    var edgeKind = this._getEdgeKind(fromNodeId, toNodeId);
    var isAirFlight = (edgeKind === 'air' || !!fromNode.isAirRoute || !!toNode.isAirRoute);
    var isSeaVoyage = !isAirFlight && (edgeKind === 'sea' || isSeaNode(fromNode) || isSeaNode(toNode));
    var duration = isAirFlight ? 460 : (isSeaVoyage ? 420 : 400);
    if (opts && typeof opts.speedScale === 'number' && opts.speedScale > 0) {
      duration = Math.max(60, Math.round(duration * opts.speedScale));
    }
    var targetYaw = Math.atan2(toNode.x - fromNode.x, toNode.z - fromNode.z);
    var startYaw = train.group.rotation.y;
    if (undone) { duration = 140; targetYaw = startYaw; }
    var diffYaw = ((targetYaw - startYaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    var startY = fromNode.isAirRoute ? getTrainBaseY(fromNode) : (isAirFlight ? 0.56 : 0.36);
    var endY = toNode.isAirRoute ? getTrainBaseY(toNode) : (isAirFlight ? 0.56 : 0.36);

    train.group.visible = true;
    this._setTrainVisualMode(train, isAirFlight ? 'air' : (isSeaVoyage ? 'sea' : 'rail'));

    this._animatingPlayerIdx = playerIdx;

    if (!this._overviewMode && !this._magnifier.enabled && !this._titleShowcaseMode) {
      this._camDesiredTarget.x = toNode.x;
      this._camDesiredTarget.y = toNode.isAirRoute ? Math.max(3.85, getTrainBaseY(toNode)) : 0.36;
      this._camDesiredTarget.z = toNode.z;
      if (toNode.isAirRoute) {
        this._camDesiredDist = Math.max(this._camDesiredDist, this._baseCamDist / 1.08);
      }
    }

    return this._runTimedAnimation(duration, function (p) {
      var ease = 1 - Math.pow(1 - p, 2);

      var cx = fromNode.x + (toNode.x - fromNode.x) * ease;
      var cz = fromNode.z + (toNode.z - fromNode.z) * ease;
      var smoothStep = ease * ease * (3 - 2 * ease);
      var arc = Math.sin(p * Math.PI) * (isAirFlight ? 0.55 : 0.08) * ws;
      var curY = startY + (endY - startY) * smoothStep + arc;

      train.group.visible = true;
      train.group.position.set(cx, curY, cz);
      train.group.rotation.y = startYaw + diffYaw * Math.min(1, p * 2.5);
      if (isAirFlight && train.planeMesh) {
        var slopePitch = endY > startY + 0.5 ? -0.28 * Math.sin(p * Math.PI)
          : (endY < startY - 0.5 ? 0.24 * Math.sin(p * Math.PI) : -Math.cos(p * Math.PI) * 0.12);
        train.planeMesh.rotation.x = slopePitch;
      }
      if (train.planeShadowMesh) {
        train.planeShadowMesh.visible = isAirFlight;
        if (isAirFlight) {
          var shScale = train.group.scale.x * (0.85 - Math.min(0.30, curY * 0.06));
          train.planeShadowMesh.position.set(cx, self._getShadowSurfaceY(cx, cz), cz);
          train.planeShadowMesh.scale.set(shScale, 1, shScale * 0.85);
        }
      }
      self._setTrainShadowSlot(
        playerIdx,
        cx,
        0.352 - Math.sin(p * Math.PI) * 0.035,
        cz,
        train.group.rotation.y,
        train.group.scale.x,
        !isAirFlight
      );

      if (self._bombyHolderIdx === playerIdx && self._bombyGroup) {
        var bPlace = self._getBombyPlacement(ws, isAirFlight);
        self._bombyBaseY = curY + bPlace.offY;
        self._bombyTargetPos.set(cx + bPlace.offX, self._bombyBaseY, cz + bPlace.offZ);
        self._bombyHasPos = true;
        if (self._bombyParts && self._bombyParts.vortexMesh) {
          var stepVortexY = isAirFlight ? Math.max(0.38, curY - 0.20) : 0.38;
          self._bombyParts.vortexMesh.position.y = stepVortexY;
        }
      }
      if (self._oidonHolderIdx === playerIdx && self._oidonGroup) {
        var oPlace = self._getOidonPlacement(ws, isAirFlight);
        self._oidonBaseY = curY + oPlace.offY;
        var oTrailX = cx - Math.sin(train.group.rotation.y) * 0.85 * ws + oPlace.offX * 0.45;
        var oTrailZ = cz - Math.cos(train.group.rotation.y) * 0.85 * ws + oPlace.offZ * 0.45;
        if (!self._oidonTargetPos) self._oidonTargetPos = { x: oTrailX, y: self._oidonBaseY, z: oTrailZ };
        else { self._oidonTargetPos.x = oTrailX; self._oidonTargetPos.y = self._oidonBaseY; self._oidonTargetPos.z = oTrailZ; }
        self._oidonHasPos = true;
      }

      if (p >= 1) {
        var endAir = !!toNode.isAirRoute;
        var endSea = !endAir && isSeaNode(toNode);
        var finalY = getTrainBaseY(toNode);
        self._setTrainVisualMode(train, endAir ? 'air' : (endSea ? 'sea' : 'rail'));
        train.baseY = finalY;
        train.group.position.set(toNode.x, finalY, toNode.z);
        train.nodeId = toNodeId;
        train.yaw = targetYaw;
        if (!train.targetPos) train.targetPos = { x: toNode.x, y: finalY, z: toNode.z };
        else { train.targetPos.x = toNode.x; train.targetPos.y = finalY; train.targetPos.z = toNode.z; }
        train.targetYaw = targetYaw;
        train.targetScale = train.group.scale.x;
        train.shadowSurfY = getNodeSurfaceY(toNode) + 0.012;
        train.hasPos = true;
        self._setTrainShadowSlot(
          playerIdx,
          toNode.x,
          getNodeSurfaceY(toNode) + 0.012,
          toNode.z,
          targetYaw,
          train.group.scale.x,
          !endAir
        );
        if (self._bombyHolderIdx === playerIdx && self._bombyGroup) {
          var endPlace = self._getBombyPlacement(ws, endAir);
          self._bombyBaseY = finalY + endPlace.offY;
          self._bombyTargetPos.set(toNode.x + endPlace.offX, self._bombyBaseY, toNode.z + endPlace.offZ);
          self._bombyHasPos = true;
          if (self._bombyParts && self._bombyParts.vortexMesh) {
            var endVortexY = endAir ? (getNodeSurfaceY(toNode) + 0.03) : 0.38;
            self._bombyParts.vortexMesh.position.y = endVortexY;
          }
        }
        if (self._oidonHolderIdx === playerIdx && self._oidonGroup) {
          var endOPlace = self._getOidonPlacement(ws, endAir);
          self._oidonBaseY = finalY + endOPlace.offY;
          var endOX = toNode.x - Math.sin(targetYaw) * 0.85 * ws + endOPlace.offX * 0.45;
          var endOZ = toNode.z - Math.cos(targetYaw) * 0.85 * ws + endOPlace.offZ * 0.45;
          if (!self._oidonTargetPos) self._oidonTargetPos = { x: endOX, y: self._oidonBaseY, z: endOZ };
          else { self._oidonTargetPos.x = endOX; self._oidonTargetPos.y = self._oidonBaseY; self._oidonTargetPos.z = endOZ; }
          self._oidonHasPos = true;
        }
        self._animatingPlayerIdx = -1;
      }
    });
  };

  // ---------------------------------------------------------------------------
  // 3D Shortest Route Ribbon, Multi-Color Arrows & Reachable + ¥ Badges
  // ---------------------------------------------------------------------------
  Renderer3D.prototype.showShortestPath = function (nodeIdArray) {
    this.clearShortestPath();
    if (!this.webglAvailable || !this._shortestPathMesh) return;
    if (!Array.isArray(nodeIdArray) || nodeIdArray.length < 2) return;

    var THREE = global.THREE;
    var ws = this._worldScale || 1;
    var segEuler = new THREE.Euler(0, 0, 0, 'YXZ');
    var idx = 0;

    for (var i = 0; i < nodeIdArray.length - 1 && idx < 512; i++) {
      var a = this.byId[nodeIdArray[i]];
      var b = this.byId[nodeIdArray[i + 1]];
      if (!a || !b) continue;

      var ya = getNodeSurfaceY(a) + 0.06;
      var yb = getNodeSurfaceY(b) + 0.06;
      var dx = b.x - a.x;
      var dy = yb - ya;
      var dz = b.z - a.z;
      var horizDist = Math.hypot(dx, dz);
      var dist3 = Math.hypot(dx, dy, dz);
      if (dist3 < 0.05) continue;

      var yaw = Math.atan2(dx, dz);
      var pitch = -Math.atan2(dy, Math.max(0.001, horizDist));
      segEuler.set(pitch, yaw, 0, 'YXZ');
      this._tmpQuat.setFromEuler(segEuler);
      this._tmpVec3.set((a.x + b.x) * 0.5, (ya + yb) * 0.5, (a.z + b.z) * 0.5);
      this._tmpVec3b.set(ws, 1, dist3 + 0.18 * ws);
      this._tmpMat4.compose(this._tmpVec3, this._tmpQuat, this._tmpVec3b);
      this._shortestPathMesh.setMatrixAt(idx, this._tmpMat4);
      idx++;
    }

    this._shortestPathCount = idx;
    this._shortestPathMesh.count = idx;
    this._shortestPathMesh.instanceMatrix.needsUpdate = true;
  };

  Renderer3D.prototype.clearShortestPath = function () {
    if (this._shortestPathMesh) {
      this._shortestPathMesh.count = 0;
      this._shortestPathMesh.instanceMatrix.needsUpdate = true;
    }
    this._shortestPathCount = 0;
  };

  Renderer3D.prototype.showDirectionArrows = function (fromNodeId, neighborNodeIds, onPickNode, opts) {
    this.clearDirectionArrows();
    if (!this.webglAvailable || !this.byId[fromNodeId] || !this._arrowsMesh) return;
    if (!Array.isArray(neighborNodeIds) || neighborNodeIds.length === 0) return;

    var THREE = global.THREE;
    var fromNode = this.byId[fromNodeId];
    this._arrowOrigin = fromNode;
    this._arrowHudRefreshAt = 0;
    this._onPickArrow = typeof onPickNode === 'function' ? onPickNode : null;
    var shortestId = opts && opts.shortestNodeId ? opts.shortestNodeId : null;
    var backtrackId = opts && opts.backtrackNodeId ? opts.backtrackNodeId : null;

    if (fromNode.isAirRoute && !this._overviewMode && !this._magnifier.enabled) {
      this._camDesiredTarget.y = Math.max(3.85, this._camDesiredTarget.y || 3.85);
      this._camDesiredDist = Math.max(this._camDesiredDist, this._baseCamDist / 1.08);
    }

    var adjForOrigin = (this._adjById && this._adjById[fromNodeId]) ? this._adjById[fromNodeId] : null;
    if (!adjForOrigin && global.Momo && global.Momo.MapData && Array.isArray(global.Momo.MapData.edges)) {
      adjForOrigin = {};
      var fallbackEdges = global.Momo.MapData.edges;
      for (var fe = 0; fe < fallbackEdges.length; fe++) {
        var fed = fallbackEdges[fe];
        if (!fed) continue;
        if (fed.a === fromNodeId) adjForOrigin[fed.b] = true;
        else if (!fed.oneWay && fed.b === fromNodeId) adjForOrigin[fed.a] = true;
      }
    }

    var choiceById = {};
    if (opts && Array.isArray(opts.choices)) {
      for (var c = 0; c < opts.choices.length; c++) {
        var ch = opts.choices[c];
        if (ch && ch.nodeId) choiceById[ch.nodeId] = ch;
      }
    }

    var baseScale = Math.max(1.15, (this._worldScale || 1) * 1.14);
    var fromH = getNodeSurfaceY(fromNode);
    var col = this._tmpColor;
    var outCol = new THREE.Color();
    var idx = 0;
    this._arrowNeighborMap = {};
    var seenNb = {};
    for (var i = 0; i < neighborNodeIds.length && idx < 12; i++) {
      var nbId = neighborNodeIds[i];
      if (!nbId || seenNb[nbId]) continue;
      var nb = this.byId[nbId];
      if (!nb || nb === fromNode) continue;
      // Strict edge verification: never render an arrow toward a ghost or non-adjacent node (including backtrack)
      if (!adjForOrigin || !adjForOrigin[nbId]) continue;
      seenNb[nbId] = true;

      var dx = nb.x - fromNode.x;
      var dz = nb.z - fromNode.z;
      var dist = Math.hypot(dx, dz);
      if (dist <= 0.001) continue;
      var ux = dx / dist;
      var uz = dz / dist;
      var yaw = Math.atan2(ux, uz);

      var chRec = choiceById[nbId];
      var isBacktrack = !!((backtrackId && nbId === backtrackId) || (chRec && chRec.isBacktrack));
      var isShortest = !!((shortestId && nbId === shortestId) || (chRec && chRec.isShortest));
      var kind = isBacktrack ? 'backtrack' : (isShortest ? 'shortest' : 'normal');

      // 3-color direction arrows: pink shortest (1.34x), sky-blue normal (0.96x), amber-gold backtrack (0.96x)
      var aScale = baseScale * 0.96;
      if (isShortest && !isBacktrack) {
        aScale = baseScale * 1.34;
        col.setHex(0xff2e93);
        outCol.setHex(0x4a044e);
      } else if (isBacktrack) {
        aScale = baseScale * 0.96;
        col.setHex(0xf59e0b);
        outCol.setHex(0x451a03);
      } else {
        col.setHex(0x38bdf8);
        outCol.setHex(0x0f172a);
      }

      // Leave room on short links, even with the larger arrow outlines.
      var maxScale = dist * 0.45;
      aScale = Math.min(aScale, maxScale);
      var nbH = getNodeSurfaceY(nb);
      var ayBase = Math.max(fromH, nbH);
      var ay = ayBase + 0.76 * aScale;
      var placeDist = Math.min(dist * 0.50, this._tileSize * 1.15, Math.max(this._tileSize * 0.84, dist * 0.36));
      var bx = fromNode.x + ux * placeDist;
      var bz = fromNode.z + uz * placeDist;

      this._arrowsMesh.setMatrixAt(idx, makeMatrix(bx, ay + 0.04 * aScale, bz, 0, yaw, 0, aScale, aScale, aScale));
      this._arrowsMesh.setColorAt(idx, col);
      if (this._arrowOutlinesMesh) {
        this._arrowOutlinesMesh.setMatrixAt(
          idx,
          makeMatrix(bx, ay - 0.03 * aScale, bz, 0, yaw, 0, aScale * 1.22, aScale * 0.92, aScale * 1.22)
        );
        this._arrowOutlinesMesh.setColorAt(idx, outCol);
      }
      this._arrowNeighborMap[nbId] = true;
      this._arrowItems.push({
        baseX: bx,
        baseZ: bz,
        ay: ay,
        ayBase: ayBase,
        maxScale: maxScale,
        scale: aScale,
        kind: kind,
        ux: ux,
        uz: uz,
        yaw: yaw,
        neighborNodeId: nbId
      });
      idx++;
    }
    this._arrowsMesh.count = idx;
    this._arrowsMesh.visible = idx > 0;
    this._arrowsMesh.instanceMatrix.needsUpdate = true;
    if (this._arrowsMesh.instanceColor) {
      this._arrowsMesh.instanceColor.needsUpdate = true;
    }
    if (this._arrowOutlinesMesh) {
      this._arrowOutlinesMesh.count = idx;
      this._arrowOutlinesMesh.visible = idx > 0;
      this._arrowOutlinesMesh.instanceMatrix.needsUpdate = true;
      if (this._arrowOutlinesMesh.instanceColor) {
        this._arrowOutlinesMesh.instanceColor.needsUpdate = true;
      }
    }
    if (idx === 0) {
      this.clearDirectionArrows();
      return;
    }
    this._arrowHudRefreshAt = 0;
    this._updateDirectionArrowTransforms(0, performance.now());
  };

  Renderer3D.prototype._getArrowViewport = function (now) {
    if (this._arrowViewport && now < this._arrowHudRefreshAt) return this._arrowViewport;
    var canvas = this.renderer.domElement.getBoundingClientRect();
    this._arrowHudRefreshAt = now + 100;
    this._arrowViewport = { width: canvas.width, height: canvas.height, boxes: [], chatOpen: false };
    return this._arrowViewport;
  };

  Renderer3D.prototype._updateDirectionArrowTransforms = function (elapsedSec, now) {
    if (!this.renderer || !this.camera || !this._arrowItems.length) return;
    var camera = this.camera;
    var viewport = this._getArrowViewport(now);
    var width = viewport.width;
    var height = viewport.height;
    if (!width || !height) return;

    camera.updateMatrixWorld();
    var depthMatrix = camera.matrixWorldInverse.elements;
    var projection = camera.projectionMatrix.elements;
    var point = this._tmpVec3;
    var dimensions = this._tmpVec3b;
    var bob = Math.sin(elapsedSec * 5.2) * 0.12;
    var backBob = -Math.sin(elapsedSec * 4.6) * 0.14;
    var backLift = Math.sin(elapsedSec * 4.6) * 0.05;

    for (var i = 0; i < this._arrowItems.length; i++) {
      var arrow = this._arrowItems[i];
      var shortest = arrow.kind === 'shortest';
      var backtrack = arrow.kind === 'backtrack';
      var pulse = shortest ? (1 + 0.08 * Math.sin(elapsedSec * 7)) : 1;
      var slide = (backtrack ? backBob : bob) * arrow.scale;
      var x = arrow.baseX + arrow.ux * slide;
      var z = arrow.baseZ + arrow.uz * slide;
      var scale = arrow.scale * pulse;
      var yBase = arrow.ayBase != null ? arrow.ayBase : (arrow.ay - 0.76 * arrow.scale);
      var y = yBase + 0.76 * scale + (backtrack ? backLift : 0);
      var depth = -(depthMatrix[2] * x + depthMatrix[6] * y + depthMatrix[10] * z + depthMatrix[14]);
      if (depth > camera.near) {
        // Stabilize the perceived size in CSS pixels across zoom levels while keeping the arrow strictly on-edge.
        var pixelsPerUnit = height * projection[5] / (2 * depth);
        if (pixelsPerUnit > 0.001) {
          var minSize = shortest ? 52 : 44;
          var maxSize = shortest ? 74 : 62;
          var screenSize = Math.max(minSize, Math.min(maxSize, scale * pixelsPerUnit));
          scale = Math.min(arrow.maxScale || (arrow.scale * 1.4), screenSize / pixelsPerUnit);
          y = yBase + 0.76 * scale + (backtrack ? backLift : 0);
        }
      }

      point.set(x, y + 0.04 * scale, z);
      this._tmpQuat.setFromAxisAngle(this._yAxis, arrow.yaw);
      dimensions.set(scale, scale, scale);
      this._tmpMat4.compose(point, this._tmpQuat, dimensions);
      this._arrowsMesh.setMatrixAt(i, this._tmpMat4);

      if (this._arrowOutlinesMesh) {
        dimensions.set(scale * 1.22, scale * 0.92, scale * 1.22);
        point.y = y - 0.03 * scale;
        this._tmpMat4.compose(point, this._tmpQuat, dimensions);
        this._arrowOutlinesMesh.setMatrixAt(i, this._tmpMat4);
      }
    }
    this._arrowsMesh.instanceMatrix.needsUpdate = true;
    this._arrowsMesh.boundingSphere = null;
    if (this._arrowOutlinesMesh) {
      this._arrowOutlinesMesh.instanceMatrix.needsUpdate = true;
      this._arrowOutlinesMesh.boundingSphere = null;
    }
  };

  Renderer3D.prototype.clearDirectionArrows = function () {
    if (this._arrowsMesh) {
      this._arrowsMesh.count = 0;
      this._arrowsMesh.visible = false;
      this._arrowsMesh.instanceMatrix.needsUpdate = true;
    }
    if (this._arrowOutlinesMesh) {
      this._arrowOutlinesMesh.count = 0;
      this._arrowOutlinesMesh.visible = false;
      this._arrowOutlinesMesh.instanceMatrix.needsUpdate = true;
    }
    this._arrowItems = [];
    this._arrowNeighborMap = {};
    this._onPickArrow = null;
    this._arrowOrigin = null;
    this._arrowViewport = null;
    this._arrowHudRefreshAt = 0;
  };

  Renderer3D.prototype._setReachableDim = function (enabled, nodeIds) {
    var active = !!enabled;
    this._reachDimActive = active;
    this._applyAtmosphere();
    if (this._tileTopMat && this._tileTopMat.uniforms && this._tileTopMat.uniforms.uReachDim) {
      this._tileTopMat.uniforms.uReachDim.value = active ? 0.52 : 1.0;
    }
    if (this._tileBrightArray && this._tileBrightAttr) {
      for (var ti = 0; ti < this._tileBrightArray.length; ti++) {
        this._tileBrightArray[ti] = 0.0;
      }
      if (active && Array.isArray(nodeIds)) {
        for (var ni = 0; ni < nodeIds.length; ni++) {
          var nIdx = this.nodeIndexById[nodeIds[ni]];
          if (typeof nIdx === 'number' && nIdx >= 0 && nIdx < this._tileBrightArray.length) {
            this._tileBrightArray[nIdx] = 1.0;
          }
        }
      }
      this._tileBrightAttr.needsUpdate = true;
    }
  };

  Renderer3D.prototype.showReachableHighlights = function (nodeIds, onPickNode, detailsMapOpt) {
    this.clearReachableHighlights();
    if (!this.webglAvailable || !this._reachableMesh) return;
    if (!Array.isArray(nodeIds) || nodeIds.length === 0) return;

    this._onPickReachable = typeof onPickNode === 'function' ? onPickNode : null;
    this._reachableNodeIds = [];
    this._yenItems = [];
    this._reachableNodeSet = {};
    this._setReachableDim(true, nodeIds);

    var ws = this._worldScale || 1;
    var rScale = 0.98 * ws;
    var owners = this._lastPropertyOwners || {};
    var idx = 0;
    var yenIdx = 0;

    for (var i = 0; i < nodeIds.length && idx < 512; i++) {
      var id = nodeIds[i];
      var node = this.byId[id];
      if (!node) continue;
      var surfY = getNodeSurfaceY(node);

      this._reachableNodeIds.push(id);
      this._reachableNodeSet[id] = true;
      this._reachableMesh.setMatrixAt(idx, makeMatrix(node.x, surfY, node.z, 0, 0, 0, rScale, 1, rScale));
      if (this._reachablePillarMesh) {
        this._reachablePillarMesh.setMatrixAt(idx, makeMatrix(node.x, surfY + 1.45 * ws, node.z, 0, 0, 0, ws, ws, ws));
      }
      idx++;

      // Show Switch-style floating yellow ¥ marker when station has buyable properties (larger bounce if canMonopoly!)
      if (this._yenPoolMesh && yenIdx < 160 && node.type === 'property' && Array.isArray(node.properties)) {
        var det = detailsMapOpt && detailsMapOpt[id] ? detailsMapOpt[id] : null;
        var hasBuyable = false;
        var isMonopoly = !!(det && det.canMonopoly);
        if (det) {
          hasBuyable = !!det.canBuyProperty;
        } else {
          for (var pi = 0; pi < node.properties.length; pi++) {
            var pr = node.properties[pi];
            if (pr && !owners[pr.id]) {
              hasBuyable = true;
              break;
            }
          }
        }
        if (hasBuyable) {
          var baseScale = (isMonopoly ? 1.45 : 1.13) * ws;
          this._yenItems.push({ nodeId: id, baseScale: baseScale, isMonopoly: isMonopoly });
          this._yenPoolMesh.setMatrixAt(yenIdx, makeMatrix(node.x, surfY + 1.25 * ws, node.z, 0, 0, 0, baseScale, baseScale, baseScale));
          yenIdx++;
        }
      }
    }
    this._reachableMesh.count = idx;
    this._reachableMesh.instanceMatrix.needsUpdate = true;

    if (this._reachablePillarMesh) {
      this._reachablePillarMesh.count = idx;
      this._reachablePillarMesh.instanceMatrix.needsUpdate = true;
    }
    if (this._yenPoolMesh) {
      this._yenPoolMesh.count = yenIdx;
      this._yenPoolMesh.instanceMatrix.needsUpdate = true;
    }
  };

  Renderer3D.prototype.clearReachableHighlights = function () {
    this._setReachableDim(false);
    if (this._reachableMesh) {
      this._reachableMesh.count = 0;
      this._reachableMesh.instanceMatrix.needsUpdate = true;
    }
    if (this._reachablePillarMesh) {
      this._reachablePillarMesh.count = 0;
      this._reachablePillarMesh.instanceMatrix.needsUpdate = true;
    }
    if (this._yenPoolMesh) {
      this._yenPoolMesh.count = 0;
      this._yenPoolMesh.instanceMatrix.needsUpdate = true;
    }
    if (this._reachableSelfRing) {
      this._reachableSelfRing.visible = false;
    }
    this._reachableSelfNodeId = null;
    this._reachableNodeIds = [];
    this._yenItems = [];
    this._reachableNodeSet = {};
    this._onPickReachable = null;
  };

  Renderer3D.prototype.setReachableFocus = function (enabled, centerNodeId, reachableNodeIds) {
    if (!this.webglAvailable || this._overviewMode || this._titleShowcaseMode) return;
    if (enabled) {
      this._reachableSelfNodeId = centerNodeId || null;
      var selfNode = centerNodeId ? this.byId[centerNodeId] : null;
      if (this._reachableSelfRing) {
        if (selfNode) {
          var wsRing = this._worldScale || 1;
          this._reachableSelfRing.position.set(selfNode.x, getNodeSurfaceY(selfNode) + 0.08, selfNode.z);
          this._reachableSelfRing.scale.set(wsRing, wsRing, 1);
          this._reachableSelfRing.visible = true;
        } else {
          this._reachableSelfRing.visible = false;
        }
      }
      if (!this._savedCamBeforeReachable) {
        this._savedCamBeforeReachable = {
          x: this._camDesiredTarget.x,
          y: this._camDesiredTarget.y,
          z: this._camDesiredTarget.z,
          dist: this._camDesiredDist
        };
      }
      var list = Array.isArray(reachableNodeIds) ? reachableNodeIds.slice() : [];
      if (centerNodeId) list.push(centerNodeId);
      var minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
      var cnt = 0;
      for (var i = 0; i < list.length; i++) {
        var nd = this.byId[list[i]];
        if (!nd) continue;
        if (nd.x < minX) minX = nd.x;
        if (nd.x > maxX) maxX = nd.x;
        if (nd.z < minZ) minZ = nd.z;
        if (nd.z > maxZ) maxZ = nd.z;
        cnt++;
      }
      if (cnt > 0) {
        var cx = (minX + maxX) * 0.5;
        var cz = (minZ + maxZ) * 0.5;
        var centerNode = centerNodeId ? this.byId[centerNodeId] : null;
        var spanX = Math.max(18, maxX - minX + this._tileSize * 4);
        var spanZ = Math.max(18, maxZ - minZ + this._tileSize * 4);
        var aspect = (this.camera && this.camera.aspect) ? this.camera.aspect : 1.777;
        var halfFov = ((this.camera ? this.camera.fov : 34) * Math.PI / 180) * 0.5;
        var tanHalf = Math.tan(halfFov);
        var needDist = Math.max(
          this._baseCamDist * 1.28,
          (spanZ * 0.52) / (tanHalf * Math.sin(this._camPitchRad) * 0.78),
          (spanX * 0.56) / (tanHalf * aspect * 0.74)
        );
        var maxDist = Math.max(120, this._baseCamDist * 2.8);
        this._camDesiredTarget.x = Math.max(this._mapBounds.minX, Math.min(this._mapBounds.maxX, cx + spanX * 0.08));
        this._camDesiredTarget.y = (centerNode && centerNode.isAirRoute) ? Math.max(3.85, getTrainBaseY(centerNode)) : 0.36;
        this._camDesiredTarget.z = Math.max(this._mapBounds.minZ, Math.min(this._mapBounds.maxZ, cz));
        this._camDesiredDist = (centerNode && centerNode.isAirRoute)
          ? Math.max(this._baseCamDist / 1.08, Math.min(maxDist, needDist))
          : Math.min(maxDist, needDist);
      }
    } else {
      if (this._reachableSelfRing) this._reachableSelfRing.visible = false;
      this._reachableSelfNodeId = null;
      if (this._savedCamBeforeReachable) {
        this._camDesiredTarget.x = this._savedCamBeforeReachable.x;
        this._camDesiredTarget.y = typeof this._savedCamBeforeReachable.y === 'number' ? this._savedCamBeforeReachable.y : 0.36;
        this._camDesiredTarget.z = this._savedCamBeforeReachable.z;
        this._camDesiredDist = this._savedCamBeforeReachable.dist;
        this._savedCamBeforeReachable = null;
      }
    }
  };

  // ---------------------------------------------------------------------------
  // Camera, Overview, Magnifier & Title Showcase Modes
  // ---------------------------------------------------------------------------
  Renderer3D.prototype.setOnlineMode = function (isOnline) {
    this._isOnlineMode = !!isOnline;
    if (!this._tileUvAttr || !this._tileUvArray || !this._superCardTileInfos || !this._tileSlotMap) return;
    for (var k = 0; k < this._superCardTileInfos.length; k++) {
      var info = this._superCardTileInfos[k];
      var eff = this._isOnlineMode
        ? (info.type === 'galaxy_super_card' ? 'galaxy_card' : 'nice_card')
        : info.type;
      var slotIdx = this._tileSlotMap[eff] != null ? this._tileSlotMap[eff] : 8;
      this._tileUvArray[info.idx * 4] = slotIdx / 16.0;
    }
    this._tileUvAttr.needsUpdate = true;
  };

  Renderer3D.prototype.setTitleShowcaseMode = function (enabled) {
    var next = !!enabled;
    if (next === this._titleShowcaseMode) return;
    this._titleShowcaseMode = next;

    if (next) {
      this._savedCamBeforeReachable = null;
      this.clearDirectionArrows();
      this.clearReachableHighlights();
      this.clearShortestPath();
      this._restoreHiddenStationHouse();
      if (this._goalGroup) this._goalGroup.visible = false;
      if (this._bombyGroup) this._bombyGroup.visible = false;
      if (this._oidonGroup) this._oidonGroup.visible = false;
      if (this._helicopterGroup) this._helicopterGroup.visible = false;
      if (this._heliShadowMesh) this._heliShadowMesh.visible = false;
      if (this._bombyParts && this._bombyParts.vortexMesh) {
        this._bombyParts.vortexMesh.visible = false;
      }
      for (var t = 0; t < this._trains.length; t++) {
        this._hideTrain(this._trains[t]);
      }
      if (this._titleShowcaseAnchors) {
        this._camDesiredTarget.x = this._titleShowcaseAnchors.ax;
        this._camDesiredTarget.y = 0.36;
        this._camDesiredTarget.z = this._titleShowcaseAnchors.az;
        this._camTarget.x = this._titleShowcaseAnchors.ax;
        this._camTarget.y = 0.36;
        this._camTarget.z = this._titleShowcaseAnchors.az;
        this._camDesiredDist = this._baseCamDist * 1.05;
        this._camDist = this._camDesiredDist;
      }
    }
    this._syncDefaultCursor();
  };

  Renderer3D.prototype._getCamDistBounds = function () {
    return {
      min: Math.max(12, this._baseCamDist * 0.48),
      max: Math.max(115, this._baseCamDist * 3.0)
    };
  };

  Renderer3D.prototype.setCameraFocus = function (x, z, zoomLevel) {
    if (!this.webglAvailable) return;
    var targetY = 0.36;
    var isAirNode = false;
    if (typeof x === 'string') {
      var n = this.byId[x];
      if (!n) return;
      zoomLevel = typeof z === 'number' ? z : 1.0;
      isAirNode = !!n.isAirRoute;
      targetY = isAirNode ? Math.max(3.85, getTrainBaseY(n)) : 0.36;
      var nextRegion = n.region || null;
      if (nextRegion !== this._focusRegion) {
        this._focusRegion = nextRegion;
        this._applyAtmosphere();
      }
      x = n.x;
      z = n.z;
    }
    if (typeof x !== 'number' || typeof z !== 'number') return;

    var zl = typeof zoomLevel === 'number' && zoomLevel > 0 ? zoomLevel : 1.0;
    zl = Math.max(0.28, Math.min(isAirNode ? 1.08 : 2.4, zl));

    var clampedX = Math.max(this._mapBounds.minX, Math.min(this._mapBounds.maxX, x));
    var clampedZ = Math.max(this._mapBounds.minZ, Math.min(this._mapBounds.maxZ, z));
    if (Math.abs(clampedX - this._camDesiredTarget.x) > 0.01) this._camDesiredTarget.x = clampedX;
    if (Math.abs(targetY - (this._camDesiredTarget.y || 0)) > 0.01) this._camDesiredTarget.y = targetY;
    if (Math.abs(clampedZ - this._camDesiredTarget.z) > 0.01) this._camDesiredTarget.z = clampedZ;

    if (!this._overviewMode) {
      var bounds = this._getCamDistBounds();
      var nextDist = Math.max(bounds.min, Math.min(bounds.max, this._baseCamDist / zl));
      if (Math.abs(nextDist - this._camDesiredDist) > 0.01) this._camDesiredDist = nextDist;
    }
  };

  Renderer3D.prototype.focusOnNode = function (nodeId, zoomLevel) {
    this.setCameraFocus(nodeId, zoomLevel);
  };

  Renderer3D.prototype.setOverviewMode = function (enabled) {
    if (!this.webglAvailable) return;
    var next = !!enabled;
    if (next === this._overviewMode) return;
    this._overviewMode = next;

    if (next) {
      this._savedCamBeforeOverview = {
        x: this._camDesiredTarget.x,
        y: this._camDesiredTarget.y,
        z: this._camDesiredTarget.z,
        dist: this._camDesiredDist
      };
      this._camDesiredTarget.x = this._mapBounds.cx;
      this._camDesiredTarget.y = 0;
      var aspect = (this.camera && this.camera.aspect) ? this.camera.aspect : 1.777;
      var halfFov = ((this.camera ? this.camera.fov : 34) * Math.PI / 180) * 0.5;
      var tanHalf = Math.tan(halfFov);
      var pitch = (68 * Math.PI) / 180;
      var sinP = Math.sin(pitch);
      var cosP = Math.cos(pitch);
      var hz = this._mapBounds.spanZ * 0.5;
      var hx = this._mapBounds.spanX * 0.5;
      var fillY = 0.88;
      var slopeInv = sinP / (tanHalf * fillY);
      var asymShiftZ = Math.min(hz * 0.16, hz * (cosP / slopeInv));
      var distZ = hz * (slopeInv - (cosP * cosP) / slopeInv);
      var distX = hx / (tanHalf * aspect * 0.88) + Math.max(0, hz - asymShiftZ) * cosP;
      this._camDesiredTarget.z = this._mapBounds.cz + asymShiftZ;
      this._camDesiredDist = Math.max(76, distZ, distX);
      if (this.scene && this.scene.fog) {
        this.scene.fog.near = Math.max(900, this._camDesiredDist * 1.25);
        this.scene.fog.far = Math.max(2000, this._camDesiredDist * 2.6);
      }
    } else {
      if (this._savedCamBeforeOverview) {
        this._camDesiredTarget.x = this._savedCamBeforeOverview.x;
        this._camDesiredTarget.y = typeof this._savedCamBeforeOverview.y === 'number' ? this._savedCamBeforeOverview.y : 0.36;
        this._camDesiredTarget.z = this._savedCamBeforeOverview.z;
        this._camDesiredDist = this._savedCamBeforeOverview.dist;
      }
      if (this.scene && this.scene.fog) {
        this.scene.fog.near = 160;
        this.scene.fog.far = 560;
      }
    }
    this._syncDefaultCursor();
  };

  Renderer3D.prototype.setMagnifierMode = function (enabled, onHoverNode, onConfirmNode) {
    this._magnifier.enabled = !!enabled;
    this._magnifier.onHoverNode = typeof onHoverNode === 'function' ? onHoverNode : null;
    this._magnifier.onConfirmNode = typeof onConfirmNode === 'function' ? onConfirmNode : null;
    this._magnifier.hoveredNode = null;

    if (this._magnifier.cursorGroup) {
      var mBase = 0.98 * (this._worldScale || 1);
      this._magnifier.cursorGroup.scale.set(mBase, 1, mBase);
      this._magnifier.cursorGroup.visible = this._magnifier.enabled;
    }
    if (this._magnifier.enabled) {
      this._camTarget.x = this._camDesiredTarget.x;
      this._camTarget.z = this._camDesiredTarget.z;
      this._updateCameraTransform();
      this._evaluateMagnifierCenter(true);
    }
  };

  Renderer3D.prototype.moveCursor = function (dx, dz) {
    if (!this.webglAvailable || !this._magnifier.enabled) return;
    var stepScale = Math.max(this._gridStep * 1.5, 4.5);
    this._camDesiredTarget.x = Math.max(
      this._mapBounds.minX,
      Math.min(this._mapBounds.maxX, this._camDesiredTarget.x + (dx || 0) * stepScale)
    );
    this._camDesiredTarget.z = Math.max(
      this._mapBounds.minZ,
      Math.min(this._mapBounds.maxZ, this._camDesiredTarget.z + (dz || 0) * stepScale)
    );
    this._camTarget.x = this._camDesiredTarget.x;
    this._camTarget.z = this._camDesiredTarget.z;
    this._updateCameraTransform();
    this._evaluateMagnifierCenter(false);
  };

  Renderer3D.prototype.confirmSelection = function () {
    if (!this._magnifier.enabled) return;
    if (this._magnifier.onConfirmNode && this._magnifier.hoveredNode) {
      this._magnifier.onConfirmNode(this._magnifier.hoveredNode);
    }
  };

  Renderer3D.prototype._evaluateMagnifierCenter = function (forceNotify) {
    if (!this._magnifier.enabled) return;
    var snapRadius = Math.max(3.6, this._tileSize * 1.75);
    var node = this._findClosestNode(this._camTarget.x, this._camTarget.z, snapRadius);
    var prev = this._magnifier.hoveredNode;

    if (this._magnifier.cursorGroup) {
      if (node) {
        this._magnifier.cursorGroup.visible = true;
        this._magnifier.cursorGroup.position.set(node.x, getNodeSurfaceY(node) + 0.01, node.z);
      } else {
        this._magnifier.cursorGroup.visible = true;
        this._magnifier.cursorGroup.position.set(this._camTarget.x, 0.37, this._camTarget.z);
      }
    }

    if (forceNotify || (node ? node.id : null) !== (prev ? prev.id : null)) {
      this._magnifier.hoveredNode = node || null;
      if (this._magnifier.onHoverNode) {
        this._magnifier.onHoverNode(this._magnifier.hoveredNode);
      }
    }
  };

  Renderer3D.prototype._findClosestNode = function (wx, wz, maxRadius) {
    var best = null;
    var bestD2 = maxRadius * maxRadius;
    for (var i = 0; i < this.nodeList.length; i++) {
      var n = this.nodeList[i];
      var dx = n.x - wx;
      var dz = n.z - wz;
      var d2 = dx * dx + dz * dz;
      if (d2 <= bestD2) {
        bestD2 = d2;
        best = n;
      }
    }
    return best;
  };

  Renderer3D.prototype._updateCameraTransform = function () {
    if (!this.camera) return;
    var pitch = this._overviewMode ? (68 * Math.PI) / 180 : this._camPitchRad;
    var dist = this._camDist;
    var dy = Math.sin(pitch) * dist;
    var dz = Math.cos(pitch) * dist;
    var ty = this._overviewMode ? 0 : (this._camTarget.y || 0);

    this.camera.position.set(this._camTarget.x, ty + dy, this._camTarget.z + dz);
    this.camera.lookAt(this._camTarget.x, ty, this._camTarget.z);
  };

  // ---------------------------------------------------------------------------
  // Quality, Resize, Dispose & Render Loop
  // ---------------------------------------------------------------------------
  Renderer3D.prototype.setQuality = function (qualityKey) {
    this.qualityKey = qualityKey || 'low';
    var preset = this._getPreset(this.qualityKey);
    if (this.renderer) {
      this.renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, preset.maxDpr || 1.0));
      this.resize();
    }
    this._applyQualitySceneryCounts(preset);
  };

  Renderer3D.prototype.resize = function () {
    if (!this.webglAvailable || !this.renderer || !this.camera || !this.container) return;
    var w = Math.max(1, this.container.clientWidth || global.innerWidth || 1280);
    var h = Math.max(1, this.container.clientHeight || global.innerHeight || 720);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this._arrowHudRefreshAt = 0;
  };

  Renderer3D.prototype.getDrawCalls = function () {
    if (!this.renderer || !this.renderer.info || !this.renderer.info.render) return 0;
    return this.renderer.info.render.calls || 0;
  };

  Renderer3D.prototype._startLoop = function () {
    var self = this;
    function frame(now) {
      self._rafId = global.requestAnimationFrame(frame);
      self._tick(now);
    }
    this._rafId = global.requestAnimationFrame(frame);
  };

  Renderer3D.prototype._tick = function (now) {
    var dt = Math.min(0.05, Math.max(0.001, (now - this._lastTime) / 1000));
    this._lastTime = now;
    var elapsedSec = (now - this._clockStart) / 1000;

    // 1. Pending async animations (dice roll, train step)
    for (var i = this._pendingPromises.length - 1; i >= 0; i--) {
      if (this._pendingPromises[i].update(now)) {
        this._pendingPromises.splice(i, 1);
      }
    }

    // Smooth fade/shrink out of dice after resolve
    if (this._diceFadeOut && this._diceMesh && this._activeDiceObjs.length > 0) {
      var fp = Math.max(0, Math.max(now, performance.now()) - this._diceFadeOut.start) / this._diceFadeOut.duration;
      if (fp >= 1) {
        this._clearDice();
      } else {
        for (var di = 0; di < this._activeDiceObjs.length; di++) {
          var dobj = this._activeDiceObjs[di];
          var s = Math.max(0.01, (1 - fp) * (dobj.scale || 1));
          this._tmpVec3b.set(s, s, s);
          this._tmpVec3.set(dobj.baseX, dobj.y, dobj.baseZ);
          this._tmpMat4.compose(this._tmpVec3, dobj.targetQ, this._tmpVec3b);
          this._diceMesh.setMatrixAt(di, this._tmpMat4);
        }
        this._diceMesh.instanceMatrix.needsUpdate = true;
        this._syncDiceShadows(Math.max(0, 1 - fp));
      }
    }

    // 2. Title showcase slow scenic drift (Tokyo <-> Mt. Fuji)
    if (this._titleShowcaseMode && this._titleShowcaseAnchors && !this._overviewMode) {
      var mixT = (Math.sin(elapsedSec * 0.16) + 1) * 0.5;
      var anc = this._titleShowcaseAnchors;
      this._camDesiredTarget.x = anc.ax + (anc.bx - anc.ax) * mixT;
      this._camDesiredTarget.z = anc.az + (anc.bz - anc.az) * mixT;
      this._camDesiredDist = this._baseCamDist * (0.98 + 0.10 * Math.sin(elapsedSec * 0.25));
    }

    // 3. Smooth camera damping + impact screen shake
    var lerpFactor = 1 - Math.exp(-10 * dt);
    this._camTarget.x += (this._camDesiredTarget.x - this._camTarget.x) * lerpFactor;
    this._camTarget.y += ((this._camDesiredTarget.y || 0) - (this._camTarget.y || 0)) * lerpFactor;
    this._camTarget.z += (this._camDesiredTarget.z - this._camTarget.z) * lerpFactor;
    this._camDist += (this._camDesiredDist - this._camDist) * lerpFactor;
    this._updateCameraTransform();
    if (this._shakeUntil && now < this._shakeUntil && this.camera) {
      var remainFrac = Math.max(0, (this._shakeUntil - now) / (this._shakeDur || 400));
      var amp = (this._shakeAmp || 1.2) * remainFrac;
      this.camera.position.x += (Math.sin(now * 0.085) * 0.7 + (Math.random() - 0.5) * 0.6) * amp;
      this.camera.position.y += (Math.cos(now * 0.11) * 0.55) * amp;
      this.camera.position.z += (Math.cos(now * 0.075) * 0.7) * amp;
    }

    // 4. Goal beacon float + rotation
    if (this._goalGroup && this._goalGroup.visible) {
      if (this._goalPinGroup) {
        this._goalPinGroup.position.y = 2.75 + Math.sin(elapsedSec * 3.1) * 0.26;
        this._goalPinGroup.rotation.y = elapsedSec * 1.8;
        var gPinScale = this._reachDimActive ? 1.28 : 1.0;
        this._goalPinGroup.scale.setScalar(gPinScale);
      }
      if (this._goalRingMesh) {
        var gs = 1 + Math.sin(elapsedSec * 4.0) * 0.12;
        this._goalRingMesh.scale.set(gs, gs, 1);
      }
    }

    // 5. Bomby & Oidon companion bobbing + Pokon wind rings / Big Bomby orbiting dice / vortex spin
    var ws = this._worldScale || 1;
    if (this._bombyGroup && this._bombyGroup.visible) {
      var train = this._trains[this._bombyHolderIdx];
      if (train && this._bombyHasPos) {
        var tx = this._bombyTargetPos.x;
        var ty = this._bombyTargetPos.y;
        var tz = this._bombyTargetPos.z;
        var bx = this._bombyGroup.position.x;
        var bz = this._bombyGroup.position.z;
        var chaseDist = Math.hypot(tx - bx, tz - bz);
        if (chaseDist > 18 * ws) {
          this._bombyGroup.position.set(tx, ty, tz);
        } else {
          var followAlpha = 1 - Math.exp(-2.6 * Math.min(dt, 0.08));
          this._bombyGroup.position.x += (tx - bx) * followAlpha;
          this._bombyGroup.position.z += (tz - bz) * followAlpha;
          var hop = chaseDist > 0.12 * ws
            ? Math.abs(Math.sin(elapsedSec * 7.8)) * 0.22 * ws
            : Math.sin(elapsedSec * 3.8) * 0.10 * ws;
          this._bombyGroup.position.y += ((ty + hop) - this._bombyGroup.position.y) * Math.min(1, followAlpha * 1.45);
          if (chaseDist > 0.18 * ws) {
            var chaseYaw = Math.atan2(tx - bx, tz - bz);
            var curBYaw = this._bombyGroup.rotation.y;
            var dBYaw = ((chaseYaw - curBYaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
            this._bombyGroup.rotation.y = curBYaw + dBYaw * Math.min(1, followAlpha * 1.4);
          } else {
            var dRest = ((0 - this._bombyGroup.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
            this._bombyGroup.rotation.y += dRest * Math.min(1, followAlpha);
          }
        }
        if (this._bombyParts && this._bombyParts.vortexMesh) {
          this._bombyParts.vortexMesh.position.x = this._bombyGroup.position.x;
          this._bombyParts.vortexMesh.position.z = this._bombyGroup.position.z;
        }
      } else if (train && this._animatingPlayerIdx !== this._bombyHolderIdx) {
        var bBaseY = typeof this._bombyBaseY === 'number' ? this._bombyBaseY : (0.36 + 0.96 * ws);
        this._bombyGroup.position.y = bBaseY + Math.sin(elapsedSec * 4.2) * 0.10 * ws;
      }
      if (this._pokonProcGroup && this._pokonProcGroup.visible && this._pokonWindRings) {
        this._pokonWindRings[0].rotation.y = elapsedSec * 5.2;
        this._pokonWindRings[0].rotation.z = 0.24 + Math.sin(elapsedSec * 3.1) * 0.10;
        this._pokonWindRings[1].rotation.y = -elapsedSec * 4.3;
        this._pokonWindRings[1].rotation.z = -0.28 + Math.cos(elapsedSec * 2.7) * 0.10;
      }
      if (this._bigProcGroup && this._bigProcGroup.visible && this._bigDiceOrbit) {
        this._bigDiceOrbit.rotation.y = elapsedSec * 2.1;
        this._bigDiceOrbit.position.y = 1.18 + Math.sin(elapsedSec * 3.2) * 0.10;
        for (var bdc = 0; bdc < this._bigDiceOrbit.children.length; bdc++) {
          var bDie = this._bigDiceOrbit.children[bdc];
          bDie.rotation.x = elapsedSec * 2.8 + bdc * 1.5;
          bDie.rotation.z = elapsedSec * 2.2 + bdc * 0.9;
        }
      }
      if (this._bombyParts && this._bombyParts.vortexMesh.visible) {
        this._bombyParts.vortexMesh.rotation.z = elapsedSec * 2.2;
        var vBase = this._bombyVortexScale || 0.95;
        var vs = ws * vBase * (1 + Math.sin(elapsedSec * 5.0) * 0.10);
        this._bombyParts.vortexMesh.scale.set(vs, vs, 1);
      }
    }
    if (this._oidonGroup && this._oidonGroup.visible) {
      var oTrain = this._trains[this._oidonHolderIdx];
      if (oTrain) {
        var oBaseY = typeof this._oidonBaseY === 'number' ? this._oidonBaseY : (0.36 + 0.36 * ws);
        if (this._oidonHasPos && this._oidonTargetPos) {
          var oAlpha = 1 - Math.exp(-2.8 * Math.min(dt, 0.08));
          var odx = this._oidonTargetPos.x - this._oidonGroup.position.x;
          var odz = this._oidonTargetPos.z - this._oidonGroup.position.z;
          var oDist = Math.hypot(odx, odz);
          this._oidonGroup.position.x += odx * oAlpha;
          this._oidonGroup.position.z += odz * oAlpha;
          var oHop = oDist > 0.12 * ws
            ? Math.abs(Math.sin(elapsedSec * 7.2)) * 0.18 * ws
            : Math.sin(elapsedSec * 3.8 + 1.0) * 0.08 * ws;
          var oTargetY = oBaseY + oHop;
          this._oidonGroup.position.y += (oTargetY - this._oidonGroup.position.y) * Math.min(1, oAlpha * 1.4);
        } else {
          this._oidonGroup.position.y = oBaseY + Math.sin(elapsedSec * 3.8 + 1.0) * 0.08 * ws;
        }
      }
    }
    if (this._helicopterGroup && this._helicopterGroup.visible) {
      if (this._heliMainRotor) this._heliMainRotor.rotation.y = elapsedSec * 28.0;
      if (this._heliTailRotor) this._heliTailRotor.rotation.x = elapsedSec * 34.0;
    }

    // 6. Smooth online train gliding, Zekkocho golden aura pulse, SL steam puffs & airborne jetliner hover bob
    var trainGlideAlpha = 1 - Math.exp(-12.0 * Math.min(dt, 0.08));
    for (var ti = 0; ti < this._trains.length; ti++) {
      var tr = this._trains[ti];
      if (!tr.group.visible) continue;
      if (this._animatingPlayerIdx !== ti && tr.hasPos && tr.targetPos) {
        var tdx = tr.targetPos.x - tr.group.position.x;
        var tdz = tr.targetPos.z - tr.group.position.z;
        var tdy = tr.targetPos.y - tr.group.position.y;
        var curSc = tr.group.scale.x;
        var dSc = (tr.targetScale || curSc) - curSc;
        var dTYaw = (((tr.targetYaw || 0) - tr.group.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        if (Math.abs(tdx) > 0.002 || Math.abs(tdz) > 0.002 || Math.abs(tdy) > 0.002 || Math.abs(dSc) > 0.002 || Math.abs(dTYaw) > 0.002) {
          tr.group.position.x += tdx * trainGlideAlpha;
          tr.group.position.z += tdz * trainGlideAlpha;
          if (!tr.isAirMode) tr.group.position.y += tdy * trainGlideAlpha;
          var nextSc = curSc + dSc * trainGlideAlpha;
          tr.group.scale.set(nextSc, nextSc, nextSc);
          tr.group.rotation.y += dTYaw * trainGlideAlpha;
          if (tr.planeShadowMesh && tr.isAirMode) {
            var pShY = this._getShadowSurfaceY(tr.group.position.x, tr.group.position.z);
            tr.planeShadowMesh.visible = true;
            tr.planeShadowMesh.position.set(tr.group.position.x, pShY, tr.group.position.z);
            tr.planeShadowMesh.scale.set(nextSc * 0.72, 1, nextSc * 0.62);
          }
          this._setTrainShadowSlot(
            ti,
            tr.group.position.x,
            typeof tr.shadowSurfY === 'number' ? tr.shadowSurfY : 0.352,
            tr.group.position.z,
            tr.group.rotation.y,
            nextSc,
            !tr.isAirMode && tr.group.visible
          );
        }
      }
      if (tr.auraMesh && tr.auraMesh.visible) {
        var zs = 1 + Math.sin(elapsedSec * 5.5 + ti) * 0.12;
        tr.auraMesh.scale.set(zs, zs, 1);
      }
      if (tr.steamGroup && tr.steamGroup.visible) {
        var stPhase = elapsedSec * 4.6 + ti * 1.4;
        var stBaseY = typeof tr.steamBaseY === 'number' ? tr.steamBaseY : 0.90;
        tr.steamGroup.position.y = stBaseY + Math.sin(stPhase) * 0.08;
        var sScale = 0.92 + Math.sin(stPhase * 1.3) * 0.14;
        tr.steamGroup.scale.set(sScale, sScale, sScale);
      }
      if (tr.isAirMode && this._animatingPlayerIdx !== ti) {
        var trBaseY = typeof tr.baseY === 'number' ? tr.baseY : 3.85;
        tr.group.position.y = trBaseY + Math.sin(elapsedSec * 3.4 + ti) * 0.14;
      }
    }

    // 7. Direction arrows stay legible as the camera and HUD move.
    this._updateDirectionArrowTransforms(elapsedSec, now);

    // 8. Reachable glowing frames, vertical light pillars & jumping buyable/monopoly ¥ markers
    if (this._reachableMesh && this._reachableMesh.count > 0) {
      var rScale = 0.98 * ws;
      var pulse = rScale * (1 + Math.sin(elapsedSec * 5.5) * 0.08);
      var pilScaleXZ = ws * (0.94 + Math.sin(elapsedSec * 4.5) * 0.08);
      var pilScaleY = ws * (0.95 + Math.sin(elapsedSec * 3.8) * 0.12);
      this._tmpQuat.set(0, 0, 0, 1);
      for (var ri = 0; ri < this._reachableNodeIds.length && ri < 512; ri++) {
        var rNode = this.byId[this._reachableNodeIds[ri]];
        if (!rNode) continue;
        var rSurfY = getNodeSurfaceY(rNode);
        this._tmpVec3.set(rNode.x, rSurfY, rNode.z);
        this._tmpVec3b.set(pulse, 1, pulse);
        this._tmpMat4.compose(this._tmpVec3, this._tmpQuat, this._tmpVec3b);
        this._reachableMesh.setMatrixAt(ri, this._tmpMat4);

        if (this._reachablePillarMesh) {
          this._tmpVec3.set(rNode.x, rSurfY + 1.45 * pilScaleY, rNode.z);
          this._tmpVec3b.set(pilScaleXZ, pilScaleY, pilScaleXZ);
          this._tmpMat4.compose(this._tmpVec3, this._tmpQuat, this._tmpVec3b);
          this._reachablePillarMesh.setMatrixAt(ri, this._tmpMat4);
        }
      }
      this._reachableMesh.instanceMatrix.needsUpdate = true;
      if (this._reachablePillarMesh) {
        this._reachablePillarMesh.instanceMatrix.needsUpdate = true;
        if (this._reachablePillarMesh.material) {
          this._reachablePillarMesh.material.opacity = 0.44 + Math.sin(elapsedSec * 5.2) * 0.16;
        }
      }
    }
    if (this._reachableSelfRing && this._reachableSelfRing.visible) {
      var ringPulse = ws * (1 + Math.sin(elapsedSec * 5.0) * 0.14);
      this._reachableSelfRing.scale.set(ringPulse, ringPulse, 1);
      if (this._reachableSelfRing.material) {
        this._reachableSelfRing.material.opacity = 0.62 + Math.sin(elapsedSec * 5.0) * 0.28;
      }
    }

    if (this._yenPoolMesh && this._yenItems.length > 0) {
      for (var yi = 0; yi < this._yenItems.length && yi < 160; yi++) {
        var yItem = this._yenItems[yi];
        var yNode = this.byId[yItem.nodeId];
        if (!yNode) continue;
        var yBob = yItem.isMonopoly
          ? Math.abs(Math.sin(elapsedSec * 6.4 + yi * 0.4)) * 0.52 * ws
          : Math.sin(elapsedSec * 4.8 + yi * 0.4) * 0.14 * ws;
        var ys = yItem.baseScale * (1 + Math.sin(elapsedSec * 5.0 + yi * 0.4) * (yItem.isMonopoly ? 0.18 : 0.06));
        if (yItem.isMonopoly) {
          this._tmpQuat.setFromAxisAngle(this._yAxis, elapsedSec * 4.2 + yi * 0.5);
        } else {
          this._tmpQuat.setFromAxisAngle(this._yAxis, Math.sin(elapsedSec * 2.2 + yi * 0.4) * 0.28);
        }
        this._tmpVec3.set(yNode.x, getNodeSurfaceY(yNode) + 1.32 * ws + yBob, yNode.z);
        this._tmpVec3b.set(ys, ys, ys);
        this._tmpMat4.compose(this._tmpVec3, this._tmpQuat, this._tmpVec3b);
        this._yenPoolMesh.setMatrixAt(yi, this._tmpMat4);
      }
      this._yenPoolMesh.instanceMatrix.needsUpdate = true;
    }

    // 9. Magnifier reticle gentle pulse
    if (this._magnifier.enabled && this._magnifier.cursorGroup) {
      var mBase = 0.98 * ws;
      var ms = mBase * (1 + Math.sin(elapsedSec * 4.5) * 0.05);
      this._magnifier.cursorGroup.scale.set(ms, 1, ms);
    }

    // 10. Shortest route crisp semi-transparent white guide ribbon
    if (this._shortestPathMesh && this._shortestPathCount > 0 && this._shortestPathMesh.material) {
      this._shortestPathMesh.material.opacity = 0.46;
    }

    // 11. Unchi playful puyo-puyo bounce, animated 2D map sprites & Galaxy space dock floating props
    if (this._unchiMesh && this._unchiMesh.visible) {
      this._unchiMesh.position.y = Math.abs(Math.sin(elapsedSec * 4.2)) * 0.12 * ws;
    }
    if (this._animated2DSprites && this._animated2DSprites.length > 0 && this._sprite2DMeshes && this.camera) {
      var camQuat = this.camera.quaternion;
      for (var spi = 0; spi < this._animated2DSprites.length; spi++) {
        var sp = this._animated2DSprites[spi];
        var spMesh = this._sprite2DMeshes[sp.meshIdx];
        if (!spMesh) continue;
        var bounceY = sp.isFruit
          ? Math.abs(Math.sin(elapsedSec * sp.speed + sp.phase)) * 0.42 * ws
          : (0.5 + 0.5 * Math.sin(elapsedSec * sp.speed + sp.phase)) * 0.28 * ws;
        var zRot = sp.isFruit
          ? Math.sin(elapsedSec * sp.rotSpeed + sp.phase) * 0.24
          : Math.sin(elapsedSec * sp.rotSpeed + sp.phase) * 0.16;
        this._tmpQuat2.setFromAxisAngle(this._zAxis, zRot);
        this._tmpQuat.copy(camQuat).multiply(this._tmpQuat2);
        this._tmpVec3.set(sp.x, sp.baseY + bounceY, sp.z);
        this._tmpVec3b.set(sp.scale, sp.scale, sp.scale);
        this._tmpMat4.compose(this._tmpVec3, this._tmpQuat, this._tmpVec3b);
        spMesh.setMatrixAt(sp.instIdx, this._tmpMat4);
      }
      for (var smi = 0; smi < this._sprite2DMeshes.length; smi++) {
        this._sprite2DMeshes[smi].instanceMatrix.needsUpdate = true;
      }
    }
    if (this._galaxyDecorGroup && this._galaxyDecorGroup.visible) {
      if (this._galaxyRocketGroup) {
        this._galaxyRocketGroup.position.y = 1.65 * ws + Math.sin(elapsedSec * 2.1) * 0.25 * ws;
      }
      if (this._galaxyGoalBadge) {
        var gsPulse = 1 + Math.sin(elapsedSec * 3.2) * 0.06;
        this._galaxyGoalBadge.scale.set(gsPulse, gsPulse, 1);
      }
    }

    if (this._mapChatBubbles && this._mapChatBubbles.length > 0) {
      this._updateMapChatBubbles(now);
    }

    if (this.renderer && this.scene && this.camera) {
      if (!Momo.EventStage || !Momo.EventStage.render(this, now)) this.renderer.render(this.scene, this.camera);
    }
  };

  // ---------------------------------------------------------------------------
  // Mouse & Touch Camera Controls + Raycast Picking (<6px click threshold)
  // ---------------------------------------------------------------------------
  Renderer3D.prototype._bindEvents = function () {
    var self = this;
    var dom = this.renderer.domElement;

    function onPointerDown(e) {
      if (!self.webglAvailable || self._titleShowcaseMode) return;
      self._pointer.touches[e.pointerId] = { x: e.clientX, y: e.clientY };

      var keys = Object.keys(self._pointer.touches);
      if (keys.length === 2) {
        var t1 = self._pointer.touches[keys[0]];
        var t2 = self._pointer.touches[keys[1]];
        self._pointer.pinchDist = Math.hypot(t2.x - t1.x, t2.y - t1.y);
        self._pointer.maxDelta = 999;
        return;
      }

      if (e.button !== undefined && e.button !== 0) return;
      self._pointer.down = true;
      self._pointer.pointerId = e.pointerId;
      self._pointer.downX = e.clientX;
      self._pointer.downY = e.clientY;
      self._pointer.lastX = e.clientX;
      self._pointer.lastY = e.clientY;
      self._pointer.maxDelta = 0;
    }

    function onPointerMove(e) {
      if (self._titleShowcaseMode) return;
      if (self._pointer.touches[e.pointerId]) {
        self._pointer.touches[e.pointerId].x = e.clientX;
        self._pointer.touches[e.pointerId].y = e.clientY;
      }

      var keys = Object.keys(self._pointer.touches);
      if (keys.length === 2) {
        var t1 = self._pointer.touches[keys[0]];
        var t2 = self._pointer.touches[keys[1]];
        var curDist = Math.hypot(t2.x - t1.x, t2.y - t1.y);
        if (self._pointer.pinchDist > 0 && curDist > 0) {
          var ratio = self._pointer.pinchDist / curDist;
          var pBounds = self._getCamDistBounds();
          self._camDesiredDist = Math.max(pBounds.min, Math.min(pBounds.max, self._camDesiredDist * ratio));
        }
        self._pointer.pinchDist = curDist;
        return;
      }

      if (!self._pointer.down || e.pointerId !== self._pointer.pointerId) {
        if (!self._pointer.down && e.target === dom) {
          self._updateHoverCursor(e.clientX, e.clientY);
        }
        return;
      }

      var dx = e.clientX - self._pointer.lastX;
      var dy = e.clientY - self._pointer.lastY;
      self._pointer.lastX = e.clientX;
      self._pointer.lastY = e.clientY;

      var totalDelta = Math.hypot(e.clientX - self._pointer.downX, e.clientY - self._pointer.downY);
      if (totalDelta > self._pointer.maxDelta) self._pointer.maxDelta = totalDelta;

      if (self._pointer.maxDelta >= 4 && !self._overviewMode) {
        dom.style.cursor = 'grabbing';
        var panSpeed = self._camDist * 0.00145;
        self._camDesiredTarget.x = Math.max(
          self._mapBounds.minX,
          Math.min(self._mapBounds.maxX, self._camDesiredTarget.x - dx * panSpeed)
        );
        self._camDesiredTarget.z = Math.max(
          self._mapBounds.minZ,
          Math.min(self._mapBounds.maxZ, self._camDesiredTarget.z - dy * panSpeed)
        );
        self._camTarget.x = self._camDesiredTarget.x;
        self._camTarget.z = self._camDesiredTarget.z;

        if (self._magnifier.enabled) {
          self._evaluateMagnifierCenter(false);
        }
      }
    }

    function onPointerUp(e) {
      delete self._pointer.touches[e.pointerId];
      if (Object.keys(self._pointer.touches).length < 2) {
        self._pointer.pinchDist = 0;
      }

      if (self._pointer.down && e.pointerId === self._pointer.pointerId) {
        var totalDelta = Math.hypot(e.clientX - self._pointer.downX, e.clientY - self._pointer.downY);
        var wasClick = Math.max(self._pointer.maxDelta, totalDelta) < 6;
        self._pointer.down = false;
        self._pointer.pointerId = null;

        if (wasClick) {
          self._handleBoardClick(e.clientX, e.clientY);
        }
        if (e.target === dom) {
          self._updateHoverCursor(e.clientX, e.clientY);
        } else {
          self._syncDefaultCursor();
        }
      }
    }

    function onPointerLeave() {
      if (!self._pointer.down) {
        dom.style.cursor = 'auto';
      }
    }

    function onWheel(e) {
      if (!self.webglAvailable || self._overviewMode || self._titleShowcaseMode) return;
      e.preventDefault();
      var delta = e.deltaY > 0 ? 1.12 : 0.89;
      var wBounds = self._getCamDistBounds();
      self._camDesiredDist = Math.max(wBounds.min, Math.min(wBounds.max, self._camDesiredDist * delta));
    }

    function onResize() {
      self.resize();
    }

    dom.addEventListener('pointerdown', onPointerDown);
    global.addEventListener('pointermove', onPointerMove);
    global.addEventListener('pointerup', onPointerUp);
    global.addEventListener('pointercancel', onPointerUp);
    dom.addEventListener('pointerleave', onPointerLeave);
    dom.addEventListener('wheel', onWheel, { passive: false });
    global.addEventListener('resize', onResize);

    this._boundHandlers = {
      dom: dom,
      onPointerDown: onPointerDown,
      onPointerMove: onPointerMove,
      onPointerUp: onPointerUp,
      onPointerLeave: onPointerLeave,
      onWheel: onWheel,
      onResize: onResize
    };
  };

  Renderer3D.prototype._syncDefaultCursor = function () {
    if (!this.renderer || !this.renderer.domElement) return;
    if (this._pointer && this._pointer.down && this._pointer.maxDelta >= 4 && !this._overviewMode) {
      this.renderer.domElement.style.cursor = 'grabbing';
    } else if (!this._overviewMode && !this._titleShowcaseMode) {
      this.renderer.domElement.style.cursor = 'grab';
    } else {
      this.renderer.domElement.style.cursor = 'auto';
    }
  };

  Renderer3D.prototype._pickBoardTarget = function (clientX, clientY) {
    if (!this.renderer || !this.camera || !this._raycaster) return null;

    var rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) {
      return null;
    }

    var ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    var ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;
    this._raycaster.setFromCamera({ x: ndcX, y: ndcY }, this.camera);

    // 1. Direction Arrows (and dark outline rims) have highest priority when active
    if (this._arrowsMesh && this._arrowsMesh.visible && this._arrowItems.length > 0 && this._onPickArrow) {
      var arrowTargets = this._arrowOutlinesMesh ? [this._arrowsMesh, this._arrowOutlinesMesh] : [this._arrowsMesh];
      var arrowHits = this._raycaster.intersectObjects(arrowTargets, false);
      if (arrowHits.length > 0 && typeof arrowHits[0].instanceId === 'number') {
        var arrowItem = this._arrowItems[arrowHits[0].instanceId];
        if (arrowItem && arrowItem.neighborNodeId) {
          return { kind: 'arrow', nodeId: arrowItem.neighborNodeId };
        }
      }
    }

    // 2. Tile & sky-disc picking (supports magnifier, reachable targets, and clicking adjacent choice tiles directly)
    var hasArrowChoices = !!(this._arrowItems.length > 0 && this._onPickArrow);
    var needTilePick = !!(this._magnifier.enabled || (this._reachableNodeIds.length > 0 && this._onPickReachable) || hasArrowChoices);
    if (!needTilePick) return null;

    var hitNode = null;
    var bestHitDist = Infinity;
    if (this._tileBaseMesh) {
      var tileHits = this._raycaster.intersectObject(this._tileBaseMesh, false);
      if (tileHits.length > 0 && typeof tileHits[0].instanceId === 'number') {
        hitNode = this.nodeList[tileHits[0].instanceId] || null;
        if (hitNode) bestHitDist = tileHits[0].distance;
      }
    }
    if (this._airDiscMesh && this._airDiscNodes.length > 0) {
      var airHits = this._raycaster.intersectObject(this._airDiscMesh, false);
      if (airHits.length > 0 && typeof airHits[0].instanceId === 'number' && airHits[0].distance < bestHitDist) {
        hitNode = this._airDiscNodes[airHits[0].instanceId] || hitNode;
      }
    }
    if (!hitNode) {
      // Elevation-aware ray-to-node proximity fallback (accurate for both ground and stepped air discs)
      var ray = this._raycaster.ray;
      var pickR = this._tileSize * 0.85;
      var pickR2 = pickR * pickR;
      var bestCandDist2 = pickR2;
      if (Math.abs(ray.direction.y) > 1e-4) {
        for (var ci = 0; ci < this.nodeList.length; ci++) {
          var cand = this.nodeList[ci];
          if (!this._magnifier.enabled && !this._arrowNeighborMap[cand.id] && !this._reachableNodeSet[cand.id]) continue;
          var cy = getNodeSurfaceY(cand);
          var tPlane = (cy - ray.origin.y) / ray.direction.y;
          if (tPlane <= 0) continue;
          var hx = ray.origin.x + ray.direction.x * tPlane;
          var hz = ray.origin.z + ray.direction.z * tPlane;
          var d2 = (cand.x - hx) * (cand.x - hx) + (cand.z - hz) * (cand.z - hz);
          if (d2 <= bestCandDist2) {
            bestCandDist2 = d2;
            hitNode = cand;
          }
        }
      }
    }
    if (!hitNode) return null;

    if (this._magnifier.enabled) {
      return { kind: 'magnifier', node: hitNode };
    }
    if (hasArrowChoices && this._arrowNeighborMap[hitNode.id]) {
      return { kind: 'arrow', nodeId: hitNode.id };
    }
    if (this._reachableNodeSet[hitNode.id] && this._onPickReachable) {
      return { kind: 'reachable', nodeId: hitNode.id };
    }
    return null;
  };

  /**
   * Project all active players & destination node onto 2D viewport CSS coordinates for Overview Map markers.
   */
  Renderer3D.prototype.getOverviewMarkers = function (gameState) {
    if (!this.webglAvailable || !this.camera || !this.renderer || !this.renderer.domElement) {
      return { players: [], goal: null, width: 0, height: 0 };
    }
    var dom = this.renderer.domElement;
    var rect = dom.getBoundingClientRect();
    var w = rect.width || dom.clientWidth || global.innerWidth || 1280;
    var h = rect.height || dom.clientHeight || global.innerHeight || 720;

    this.camera.updateMatrixWorld();
    this.camera.updateProjectionMatrix();

    var pColors = (Momo.Config && Momo.Config.PLAYER_COLORS) || [
      { hex: '#1d7ff2' },
      { hex: '#ef3b3b' },
      { hex: '#f2b705' },
      { hex: '#1eb955' }
    ];
    var players = (gameState && Array.isArray(gameState.players)) ? gameState.players : [];
    var bombyHolder = (gameState && gameState.bomby && typeof gameState.bomby.holderIdx === 'number')
      ? gameState.bomby.holderIdx
      : this._bombyHolderIdx;
    var bombyForm = (gameState && gameState.bomby && gameState.bomby.form)
      ? gameState.bomby.form
      : (this._bombyForm || 'normal');
    var goalId = (gameState && gameState.goalNodeId) ? gameState.goalNodeId : this._lastGoalNodeId;

    var self = this;
    function projectPt(wx, wy, wz) {
      self._tmpVec3.set(wx, wy, wz);
      self._tmpVec3.project(self.camera);
      return {
        screenX: (self._tmpVec3.x * 0.5 + 0.5) * w,
        screenY: (-self._tmpVec3.y * 0.5 + 0.5) * h,
        visible: self._tmpVec3.z >= -1 && self._tmpVec3.z <= 1,
        behindCamera: self._tmpVec3.z > 1
      };
    }

    var outPlayers = [];
    var maxOverviewP = Math.max(players.length, this._trains ? this._trains.length : 8);
    for (var i = 0; i < maxOverviewP; i++) {
      var tr = this._trains[i];
      var pl = i < players.length ? players[i] : null;
      var nodeId = (pl && pl.nodeId) || (tr && tr.nodeId);
      var node = nodeId ? this.byId[nodeId] : null;
      if (!node && (!tr || !tr.group.visible)) continue;

      var wx = (tr && tr.group.visible) ? tr.group.position.x : node.x;
      var wy = ((tr && tr.group.visible) ? tr.group.position.y : getTrainBaseY(node)) + 0.8;
      var wz = (tr && tr.group.visible) ? tr.group.position.z : node.z;
      var proj = projectPt(wx, wy, wz);
      var color = (pColors[i] && pColors[i].hex) || '#1d7ff2';
      var hasBomby = bombyHolder === i;

      outPlayers.push({
        idx: i,
        name: (pl && pl.name) || ((i + 1) + 'P'),
        color: color,
        nodeId: nodeId || null,
        nodeName: (node && node.name) || '',
        screenX: proj.screenX,
        screenY: proj.screenY,
        visible: proj.visible,
        behindCamera: proj.behindCamera,
        hasBomby: hasBomby,
        bombyForm: hasBomby ? bombyForm : null
      });
    }

    var outGoal = null;
    var goalNode = goalId ? this.byId[goalId] : null;
    if (goalNode) {
      var gProj = projectPt(goalNode.x, getNodeSurfaceY(goalNode) + 2.0, goalNode.z);
      outGoal = {
        nodeId: goalNode.id,
        name: goalNode.name || '',
        screenX: gProj.screenX,
        screenY: gProj.screenY,
        visible: gProj.visible,
        behindCamera: gProj.behindCamera
      };
    }

    return { players: outPlayers, goal: outGoal, unchis: (gameState && gameState.unchis) || {}, width: w, height: h };
  };

  Renderer3D.prototype._updateHoverCursor = function (clientX, clientY) {
    if (!this.renderer || !this.renderer.domElement) return;
    var dom = this.renderer.domElement;
    if (this._titleShowcaseMode) {
      dom.style.cursor = 'auto';
      return;
    }
    if (this._pointer && this._pointer.down && this._pointer.maxDelta >= 4 && !this._overviewMode) {
      dom.style.cursor = 'grabbing';
      return;
    }
    var pick = this._pickBoardTarget(clientX, clientY);
    if (pick) {
      dom.style.cursor = 'pointer';
    } else {
      dom.style.cursor = !this._overviewMode ? 'grab' : 'auto';
    }
  };

  Renderer3D.prototype._handleBoardClick = function (clientX, clientY) {
    var pick = this._pickBoardTarget(clientX, clientY);
    if (!pick) return;

    if (pick.kind === 'arrow' && this._onPickArrow) {
      this._onPickArrow(pick.nodeId);
      return;
    }

    if (pick.kind === 'magnifier' && pick.node) {
      this._camDesiredTarget.x = pick.node.x;
      this._camDesiredTarget.y = pick.node.isAirRoute ? Math.max(3.85, getTrainBaseY(pick.node)) : 0.36;
      this._camDesiredTarget.z = pick.node.z;
      this._camTarget.x = pick.node.x;
      this._camTarget.y = this._camDesiredTarget.y;
      this._camTarget.z = pick.node.z;
      if (pick.node.isAirRoute) {
        this._camDesiredDist = Math.max(this._camDesiredDist, this._baseCamDist / 1.08);
        this._camDist = Math.max(this._camDist, this._baseCamDist / 1.08);
      }
      this._updateCameraTransform();
      this._evaluateMagnifierCenter(true);
      return;
    }

    if (pick.kind === 'reachable' && this._onPickReachable) {
      this._onPickReachable(pick.nodeId);
    }
  };

  Renderer3D.prototype.dispose = function () {
    if (Momo.EventStage) Momo.EventStage.clear();
    this._disposed = true;
    if (this._rafId) {
      global.cancelAnimationFrame(this._rafId);
      this._rafId = 0;
    }

    for (var p = 0; p < this._pendingPromises.length; p++) {
      try {
        this._pendingPromises[p].resolve();
      } catch (e) {}
    }
    this._pendingPromises = [];

    this.clearDirectionArrows();
    this.clearReachableHighlights();
    this.clearShortestPath();
    this._clearDice();
    if (this._helicopterGroup) this._helicopterGroup.visible = false;
    if (this._heliShadowMesh) this._heliShadowMesh.visible = false;
    this._clearWorldGroup();

    if (this._boundHandlers) {
      var b = this._boundHandlers;
      b.dom.removeEventListener('pointerdown', b.onPointerDown);
      global.removeEventListener('pointermove', b.onPointerMove);
      global.removeEventListener('pointerup', b.onPointerUp);
      global.removeEventListener('pointercancel', b.onPointerUp);
      if (b.onPointerLeave) {
        b.dom.removeEventListener('pointerleave', b.onPointerLeave);
      }
      b.dom.removeEventListener('wheel', b.onWheel);
      global.removeEventListener('resize', b.onResize);
      this._boundHandlers = null;
    }

    for (var i = 0; i < this._disposables.length; i++) {
      try {
        if (this._disposables[i] && typeof this._disposables[i].dispose === 'function') {
          this._disposables[i].dispose();
        }
      } catch (e) {}
    }
    this._disposables = [];

    if (this.renderer) {
      if (this.renderer.domElement && this.renderer.domElement.parentNode) {
        this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
      }
      try {
        this.renderer.dispose();
      } catch (e) {}
      this.renderer = null;
    }

    this.scene = null;
    this.camera = null;
    this.webglAvailable = false;
  };

  Renderer3D.prototype.showMapChatBubble = function (playerIdx, text, colorHex) {
    var hostContainer = this.container || (global.document && global.document.getElementById('hud-layer'));
    if (!hostContainer || !text) return;
    var msg = String(text).trim().slice(0, 48);
    if (!msg) return;
    if (!this._mapChatLayer) {
      var hostEl = (global.document && global.document.getElementById('hud-layer')) || hostContainer;
      var layer = document.createElement('div');
      layer.className = 'momo-map-chat-layer';
      layer.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:46;';
      hostEl.appendChild(layer);
      this._mapChatLayer = layer;
    }
    if (!this._mapChatBubbles) this._mapChatBubbles = [];

    var pColors = (Momo.Config && Momo.Config.PLAYER_COLORS) || [];
    var accent = colorHex || (pColors[playerIdx] && pColors[playerIdx].hex) || '#1d7ff2';

    var el = document.createElement('div');
    el.className = 'momo-map-chat-bubble';
    el.style.cssText = [
      'position:absolute;left:0;top:0;transform:translate(-50%,-100%);',
      'background:#fffdf5;color:#4b3523;font-weight:900;font-size:13.5px;line-height:1.3;',
      'padding:8px 18px 8px 14px;border-radius:999px;border:2.5px solid #e6d5b8;',
      'box-shadow:0 6px 18px rgba(45,30,15,0.25);white-space:nowrap;max-width:250px;',
      'overflow:visible;opacity:0;will-change:transform,opacity;'
    ].join('');
    var txtSpan = document.createElement('span');
    txtSpan.textContent = msg;
    el.appendChild(txtSpan);

    // 社長色のコンマ／しっぽ風バッジを右下に配置（あつもり風）
    var dot = document.createElement('span');
    dot.style.cssText = 'position:absolute;right:8px;bottom:-4px;width:11px;height:11px;border-radius:50% 50% 2px 50%;background:' + accent + ';border:2px solid #fffdf5;box-shadow:0 2px 4px rgba(0,0,0,0.22);';
    el.appendChild(dot);

    this._mapChatLayer.appendChild(el);
    var now = performance.now();
    this._mapChatBubbles.push({
      playerIdx: playerIdx,
      el: el,
      createdAt: now,
      duration: 4200
    });
    if (this._mapChatBubbles.length > 6) {
      var old = this._mapChatBubbles.shift();
      if (old && old.el && old.el.parentNode) old.el.parentNode.removeChild(old.el);
    }
    this._updateMapChatBubbles(now);
  };

  Renderer3D.prototype._updateMapChatBubbles = function (now) {
    if (!this._mapChatBubbles || !this.camera || !this.renderer) return;
    var rect = this.renderer.domElement.getBoundingClientRect();
    var w = rect.width || 1280;
    var h = rect.height || 720;
    var ws = this._worldScale || 1;
    var perPlayerCount = {};

    for (var i = this._mapChatBubbles.length - 1; i >= 0; i--) {
      var b = this._mapChatBubbles[i];
      var age = now - b.createdAt;
      if (age >= b.duration) {
        if (b.el && b.el.parentNode) b.el.parentNode.removeChild(b.el);
        this._mapChatBubbles.splice(i, 1);
        continue;
      }
      var alpha = age < 220 ? (age / 220) : (age > b.duration - 450 ? Math.max(0, (b.duration - age) / 450) : 1);
      var tr = this._trains && this._trains[b.playerIdx];
      var trRoot = tr && (tr.root || tr.group);
      var wx = 0, wy = 2.0, wz = 0;
      if (trRoot && trRoot.visible) {
        wx = trRoot.position.x;
        wy = trRoot.position.y + 1.85 * ws;
        wz = trRoot.position.z;
      } else {
        b.el.style.opacity = '0';
        continue;
      }
      this._tmpVec3.set(wx, wy, wz);
      this._tmpVec3.project(this.camera);
      if (this._tmpVec3.z > 1) {
        b.el.style.opacity = '0';
        continue;
      }
      var stackIdx = perPlayerCount[b.playerIdx] || 0;
      perPlayerCount[b.playerIdx] = stackIdx + 1;
      var sx = Math.max(80, Math.min(w - 80, (this._tmpVec3.x * 0.5 + 0.5) * w));
      var sy = Math.max(54, Math.min(h - 24, (-this._tmpVec3.y * 0.5 + 0.5) * h - stackIdx * 36));
      b.el.style.opacity = String(alpha.toFixed(2));
      b.el.style.transform = 'translate(' + Math.round(sx) + 'px,' + Math.round(sy) + 'px) translate(-50%,-100%)';
    }
  };

  Renderer3D.prototype.triggerShake = function (intensity, durationMs) {
    this._shakeAmp = typeof intensity === 'number' ? intensity : 1.4;
    this._shakeDur = typeof durationMs === 'number' ? durationMs : 550;
    this._shakeUntil = performance.now() + this._shakeDur;
  };

  Renderer3D.prototype.flyHelicopterTo = function (targetNodeId, durationMs) {
    var target = this.byId ? this.byId[targetNodeId] : null;
    if (!target || !this.webglAvailable) return Promise.resolve();
    var self = this;
    var dur = Math.max(400, durationMs || 1100);
    var ws = this._worldScale || 1;
    var activeTrain = (this._trains && this._trains[this._currentPlayerIdx]) ? this._trains[this._currentPlayerIdx] : null;
    var hasTrainStart = !!(activeTrain && activeTrain.group && activeTrain.group.visible);
    var startX = hasTrainStart ? activeTrain.group.position.x : this._camDesiredTarget.x;
    var startY = hasTrainStart ? activeTrain.group.position.y : (this._camDesiredTarget.y || 0.36);
    var startZ = hasTrainStart ? activeTrain.group.position.z : this._camDesiredTarget.z;
    var endY = target.isAirRoute ? Math.max(3.85, getTrainBaseY(target)) : 0.36;
    var startDist = this._camDesiredDist;
    var peakDist = Math.max(startDist * 1.45, 78, target.isAirRoute ? this._baseCamDist / 1.08 : 0);
    var endDist = target.isAirRoute ? Math.max(startDist, this._baseCamDist / 1.08) : startDist;
    var yaw = Math.atan2(target.x - startX, target.z - startZ);
    var heliScale = 1.05 * ws;
    var cruiseLift = 5.4 * ws;

    if (this._helicopterGroup) {
      this._helicopterGroup.visible = true;
      this._helicopterGroup.scale.set(heliScale, heliScale, heliScale);
      this._helicopterGroup.rotation.set(0, yaw, 0);
      this._helicopterGroup.position.set(startX, startY + 0.8 * ws, startZ);
    }
    if (this._heliShadowMesh) {
      this._heliShadowMesh.visible = true;
      this._heliShadowMesh.position.set(startX, this._getShadowSurfaceY(startX, startZ), startZ);
    }

    return this._runTimedAnimation(dur, function (p) {
      var ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      var arc = Math.sin(p * Math.PI);
      var hx = startX + (target.x - startX) * ease;
      var hz = startZ + (target.z - startZ) * ease;
      var hy = startY + (endY - startY) * ease + arc * cruiseLift;

      if (self._helicopterGroup) {
        self._helicopterGroup.visible = p < 1;
        self._helicopterGroup.position.set(hx, hy + 0.65 * ws, hz);
        self._helicopterGroup.rotation.set(arc * 0.24, yaw, 0);
      }
      if (self._heliShadowMesh) {
        self._heliShadowMesh.visible = p < 1;
        var shSc = heliScale * Math.max(0.55, 1.05 - arc * 0.35);
        self._heliShadowMesh.position.set(hx, self._getShadowSurfaceY(hx, hz), hz);
        self._heliShadowMesh.scale.set(shSc, 1, shSc);
      }

      self._camDesiredTarget.x = startX + (target.x - startX) * ease;
      self._camDesiredTarget.y = target.isAirRoute
        ? Math.max(3.85, startY + (endY - startY) * ease)
        : (startY + (endY - startY) * ease);
      self._camDesiredTarget.z = startZ + (target.z - startZ) * ease;
      self._camDesiredDist = startDist + (peakDist - startDist) * arc + (endDist - startDist) * ease * (1 - arc);
    });
  };

  Momo.Renderer3D = Renderer3D;
})(window);
