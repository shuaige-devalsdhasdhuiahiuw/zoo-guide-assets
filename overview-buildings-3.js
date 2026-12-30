/* 大层总览专用 · 场馆建筑（三）：鸟禽湿地区、两栖爬行区、入口服务区 */
(function () {
  'use strict';
  var T = window.THREE, K = window.ZooKit, A = window.ZooAnimals, B = window.ZooBuildings;
  if (!T || !K || !A || !B) return;
  var PI = Math.PI, TAU = PI * 2, H = B._helpers;
  var plaza = H.plaza, curtain = H.curtain, glassFence = H.glassFence, boardwalkRail = H.boardwalkRail, palmInside = H.palmInside;
  function circlePts(cx, cz, r, n) { var p = []; for (var i = 0; i < n; i++) { var a = i / n * TAU; p.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } return p; }
  function offsetLine(pts, d) {
    var out = [];
    for (var i = 0; i < pts.length; i++) {
      var a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
      out.push([pts[i][0] - dz / l * d, pts[i][1] + dx / l * d]);
    }
    return out;
  }
  function pointsAlong(pts, step) {
    var out = [pts[0]], acc = 0;
    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), n = Math.max(1, Math.floor((acc + len) / step)); 
      for (var k = 1; k <= n; k++) { if (acc + k * step / n >= step) { out.push([a[0] + dx * k / n, a[1] + dz * k / n]); acc = 0; } }
    }
    return out;
  }

  /* =====================================================================
   * 05 鸟禽湿地区 · 芦汀飞羽
   * 以湖泊、岛屿、芦苇荡与木栈道为主体；低矮的翼形访客廊与观鸟塔点景
   * ===================================================================== */
  function buildWetland(parent, M) {
    var g = new T.Group(); g.userData.M = M; parent.add(g);
    var rnd = K.rng(7505), cx = 900, cz = 394;
    var lakeRaw = K.ellipsePoints(cx, cz, 194, 105, 22, 0.16, 0.105);
    var lake = K.smoothClosed(lakeRaw, 72);
    var bank = K.smoothClosed(K.scalePoints(lakeRaw, cx, cz, 1.078), 72);
    K.groundPatch(g, cx - 4, cz + 4, 135, 86, 0x8da183, 0.34, 0.1);
    K.shapePlane(g, bank, M.barkMulch, 0.18, null, { cast: false });
    K.shapePlane(g, K.smoothClosed(K.scalePoints(lakeRaw, cx, cz, 1.04), 72), M.sand, 0.215, null, { cast: false });
    K.shapePlane(g, lake, K.addWaterMaterial(M, 0x3f7978, 0.86), 0.29, null, { cast: false });
    K.contactShadow(g, 703, 305, 55, 43, 0.32);

    /* 三个大小不一的生态岛 */
    function island(ix, iz, rx, rz, seed, tree) {
      var p0 = K.ellipsePoints(ix, iz, rx, rz, 10, seed * 0.2, 0.11);
      K.extrude(g, p0, 0.45, [M.grass, M.sand], 0.23, { cast: false });
      for (var r = 0; r < Math.max(2, Math.round(rx / 8)); r++) {
        var a = r * 2.3 + seed, rr = 0.55 + (r % 2) * 0.18;
        K.rock(g, ix + Math.cos(a) * rx * rr, iz + Math.sin(a) * rz * rr, 7 + rnd() * 4, 5 + rnd() * 3, 6 + rnd() * 3, seed * 31 + r * 7, M, { moss: r % 2, y: 0.55 });
      }
      var ri = [], n = 25; for (var j = 0; j < n; j++) { var aa = j / n * TAU; ri.push([ix + Math.cos(aa) * rx * 0.82, iz + Math.sin(aa) * rz * 0.82]); }
      K.reeds(g, ri, Math.max(16, Math.round(rx * 1.1)), rnd, M, { minH: 12, maxH: 24, colors: [0x899060, 0xa49d6c, 0x798b5e, 0xb9a977] });
      if (tree) K.willow(g, ix - rx * 0.08, iz - rz * 0.06, 0.52, rnd, M);
      K.shrub(g, ix + rx * 0.25, iz + rz * 0.1, 0.52, rnd, M, [0x5d7554, 0x70845b, 0x829164]);
      return p0;
    }
    island(826, 371, 25, 15, 1, false);
    island(966, 425, 24, 14, 2, true);
    island(1037, 344, 17, 10, 3, false);
    /* 水生植物：睡莲与挺水芦苇带 */
    var shorePts = []; for (var sh = 0; sh < lake.length; sh += 2) shorePts.push(lake[sh]);
    K.reeds(g, shorePts, 440, rnd, M, { minH: 13, maxH: 31, colors: [0x7f8f60, 0x97996a, 0x6e8156, 0xb4a371, 0xc1ad7e, 0x8ca06b] });
    K.lilyPads(g, 885, 338, 26, 12, 22, rnd, M);
    K.lilyPads(g, 988, 397, 20, 11, 15, rnd, M);
    K.lilyPads(g, 764, 416, 18, 9, 12, rnd, M);

    /* 西岸翼形访客廊：低姿态、大挑檐，尽量让湖面成为绝对主角 */
    var deck = K.roundedRectPoints(704, 305, 102, 78, 17, 6);
    K.extrude(g, deck, 1.35, [M.woodWarm, M.woodDark], 0.2, { bevel: 0.45, bevelSegments: 1 });
    K.box(g, 62, 2.2, 42, M.stone, 700, 1.5, 300);
    K.box(g, 48, 12.8, 30, M.windowWarm, 700, 3.6, 300);
    curtain(g, M, 700, 3.4, 315.8, 57, 13.2, 0, { mat: M.glassDark, bays: 5, rows: 2, frame: M.bronze, backdrop: M.windowWarm, frameW: 0.9 });
    curtain(g, M, 724.4, 3.4, 300, 36, 12.8, PI / 2, { mat: M.glass, bays: 4, rows: 1, frame: M.bronze, backdrop: M.windowWarm, frameW: 0.8 });
    H.fins(g, M, 686, 3.6, 317.4, 38, 12.4, 9, 0, M.woodDark, 2.2, 0.8);
    /* 有机翼形绿化屋面 */
    var roofPts = K.smoothClosed([[651, 303], [663, 281], [692, 266], [727, 264], [750, 278], [753, 296], [739, 318], [718, 338], [684, 344], [657, 330]], 56);
    K.extrude(g, roofPts, 2.7, [M.roofGreen, M.copper], 16.9, { bevel: 0.9, bevelSegments: 2 });
    K.extrude(g, K.scalePoints(roofPts, 702, 303, 0.965), 0.3, [M.copper, M.copper], 19.6, { cast: false });
    /* 竖向格栅与栈台 */
    [656, 680, 728, 747].forEach(function (qx) { K.box(g, 1.5, 15.5, 1.5, M.woodDark, qx, 1.6, 323); });
    K.box(g, 98, 0.8, 3.4, M.bronze, 702, 15.5, 336.5);
    curtain(g, M, 702, 1.8, 330, 86, 11.5, 0, { mat: M.glass, bays: 6, rows: 1, frame: M.woodDark, backdrop: null, frameW: 0.75, frameD: 0.8 });
    glassFence(g, M, [[646, 345], [672, 361], [710, 365], [746, 353]], 1.5, 8.2, M.glass);
    /* 标识 */
    K.sign(g, '芦汀飞羽', 'REEDWATER · WETLAND AVIARY', 62, 12.6, 704, 11.1, 322.0, { titleSize: 88, bg: 'rgba(35,42,37,.92)', border: 'rgba(211,188,148,.63)' });
    K.box(g, 1.1, 4.6, 1.1, M.bronze, 674, 9.8, 322); K.box(g, 1.1, 4.6, 1.1, M.bronze, 734, 9.8, 322);

    /* 湖上木栈道：折线穿过两座小岛，形成完整观鸟环线 */
    var walk = [[750, 312], [786, 326], [811, 359], [836, 372], [869, 401], [905, 417], [942, 432], [969, 425], [1000, 410], [1028, 399], [1072, 380], [1105, 363]];
    K.ribbon(g, walk, 10.6, M.woodDark, 0.48, { closed: false, tile: 20, segments: 80 });
    K.ribbon(g, walk, 8.8, M.woodWarm, 0.62, { closed: false, tile: 20, segments: 80 });
    boardwalkRail(g, M, offsetLine(walk, 4.9), 0.62, 5.6);
    boardwalkRail(g, M, offsetLine(walk, -4.9), 0.62, 5.6);
    for (var pk = 2; pk < walk.length; pk += 2) K.cyl(g, 1.0, 1.15, 11, 7, M.woodDark, walk[pk][0], -1.0, walk[pk][1], {});
    /* 栈道旁的两座观鸟亭 */
    function birdHide(hx, hz, w, d, ry, deg) {
      var q = new T.Group(); g.add(q); q.position.set(hx, 0, hz); q.rotation.y = ry || 0;
      K.box(q, w, 1.0, d, M.woodDark, 0, 0.55, 0);
      [[-w / 2 + 2.2, -d / 2 + 2.2], [w / 2 - 2.2, -d / 2 + 2.2], [-w / 2 + 2.2, d / 2 - 2.2], [w / 2 - 2.2, d / 2 - 2.2]].forEach(function (c) { K.box(q, 1.5, 16, 1.5, M.woodDark, c[0], 1.4, c[1]); });
      K.box(q, w + 4, 1.9, d + 4, M.copper, 0, 17.2, 0, { rz: 0.06 });
      K.box(q, w + 2.5, 0.6, d + 2.5, M.woodWarm, 0, 16.3, 0);
      K.box(q, w - 2, 5.0, 0.45, M.glass, 0, 1.4, d / 2 - 0.6, { cast: false });
      K.box(q, w - 2, 5.0, 0.45, M.glass, 0, 1.4, -d / 2 + 0.6, { cast: false });
      K.box(q, w + 1.2, 6.4, 0.55, M.woodDark, 0, 1.3, d / 2 - 1.0);
      K.box(q, 0.45, 5.2, d - 1.2, M.glass, -w / 2 + 0.8, 1.4, 0, { cast: false });
      return q;
    }
    birdHide(836, 372, 23, 15, 0.25);
    birdHide(966, 419, 21, 14, -0.35);
    /* 东岸木构观鸟塔 */
    var tx = 1112, tz = 360;
    [[-8, -8], [8, -8], [-8, 8], [8, 8]].forEach(function (c) { K.box(g, 4.4, 55, 4.4, M.woodDark, tx + c[0], 0.35, tz + c[1]); });
    K.box(g, 24, 2.3, 24, M.woodDark, tx, 27, tz); K.box(g, 25, 2.4, 25, M.woodWarm, tx, 54, tz);
    K.box(g, 17, 12.5, 17, M.windowWarm, tx, 56.2, tz);
    curtain(g, M, tx, 56.2, tz + 8.8, 18, 12.5, 0, { mat: M.glassDark, bays: 3, rows: 1, frame: M.bronze, backdrop: M.windowWarm, frameW: 0.8 });
    curtain(g, M, tx + 8.8, 56.2, tz, 18, 12.5, PI / 2, { mat: M.glass, bays: 3, rows: 1, frame: M.bronze, backdrop: M.windowWarm, frameW: 0.8 });
    K.box(g, 27, 2.6, 28, M.copper, tx, 68.7, tz, { rz: -0.07 });
    K.box(g, 29, 0.8, 2.3, M.bronze, tx, 71.0, tz + 13);
    glassFence(g, M, [[tx - 12, tz + 12], [tx + 12, tz + 12]], 56.0, 7.5, M.glass);
    for (var st = 0; st < 11; st++) K.box(g, 11, 0.6, 3.0, M.woodWarm, tx - 9, 3 + st * 4.7, tz - 10 + (st % 2 ? 8 : -8), { ry: 0.42 });
    boardwalkRail(g, M, [[tx - 12, tz + 12], [tx + 12, tz + 12]], 56.0, 6.8);

    /* 鸟类：火烈鸟浅滩群、天鹅、鹤、孔雀 */
    [[782, 416, 0.82, 0.5], [802, 427, 0.76, 2.6], [1020, 447, 0.8, 1.4], [1038, 415, 0.74, 3.6], [736, 434, 0.68, 0.2]].forEach(function (c) { A.create('crane', g, c[0], c[1], { ry: c[3], s: c[2], y: 0.3 }); });
    A.create('peacock', g, 759, 350, { ry: 1.1, s: 0.82 }); A.create('peacock', g, 745, 367, { ry: 2.0, s: 0.74 });

    /* 岸线与外围植物：垂柳为主，只落在树冠不遮挡建筑与湖面的边缘 */
    K.willow(g, 683, 448, 0.82, rnd, M); K.willow(g, 1054, 499, 0.82, rnd, M); K.willow(g, 1102, 294, 0.76, rnd, M);
    K.broadleaf(g, 1118, 473, 0.72, rnd, M, { density: 22, palette: [0x516a52, 0x627b58, 0x74895e] });
    K.broadleaf(g, 663, 499, 0.68, rnd, M, { density: 20, palette: [0x586f54, 0x697f5a, 0x7a8c64] });
    K.conifer(g, 1090, 239, 0.65, rnd, M);
    K.acacia(g, 1030, 496, 0.56, rnd, M, { palette: [0x7f8c5b, 0x929c66, 0x748556] });
    K.shrub(g, 646, 342, 0.65, rnd, M, [0x5b7354, 0x6c825a, 0x7c8f63]); K.shrub(g, 746, 338, 0.58, rnd, M);
    K.flowers(g, 661, 343, 14, 6, 16, rnd, M, [0xe8d8c2, 0xd8b1a1, 0xe4c37e]); K.flowers(g, 757, 315, 16, 8, 18, rnd, M, [0xe4d6c1, 0xcfb28d, 0xd7a9a1]);
    A.person(g, 709, 335, { ry: 0.2, tone: 1, y: 1.55 }); A.person(g, 737, 341, { ry: 1.4, tone: 4, child: true, y: 1.55 });
    A.person(g, 812, 359, { ry: 0.8, tone: 5, y: 0.63, bag: true }); A.person(g, 904, 417, { ry: 2.4, tone: 2, y: 0.63 }); A.person(g, 981, 416, { ry: -0.4, tone: 7, y: 0.63 }); A.person(g, 1092, 369, { ry: 2.0, tone: 6, y: 0.63 });
    return g;
  }

  /* =====================================================================
   * 06 两栖爬行区 · 雾林温室
   * 三个不同尺度的玻璃穹顶 + 铜肋结构 + 热带雨林内景与鳄鱼池
   * ===================================================================== */
  function buildReptile(parent, M) {
    var g = new T.Group(); g.userData.M = M; parent.add(g);
    var rnd = K.rng(8606);
    K.groundPatch(g, 870, 576, 140, 72, 0x90a086, 0.46, 0);
    plaza(g, M, 850, 633, 186, 22, M.roadSecondary, 8, 0.16);
    K.contactShadow(g, 836, 570, 67, 61, 0.32);
    K.contactShadow(g, 923, 565, 43, 41, 0.25);
    K.contactShadow(g, 984, 590, 29, 27, 0.2);

    function dome(cx, cz, R, baseH, domeH, glassMat, meridians, seed) {
      K.cyl(g, R + 2.0, R + 3.0, baseH, 44, M.stoneWarm, cx, 0.25, cz, {});
      K.cyl(g, R + 2.3, R + 2.3, 0.85, 44, M.bronze, cx, baseH + 0.1, cz, { cast: false });
      var baseY = baseH + 0.32;
      K.shapePlane(g, circlePts(cx, cz, R - 0.8, 36), M.soil, baseY, null, { cast: false });
      /* 环形树皮覆盖区与草地斑块 */
      K.shapePlane(g, K.ellipsePoints(cx - R * 0.12, cz + R * 0.05, R * 0.6, R * 0.5, 20, 0.25, 0.08), M.grass, baseY + 0.04, null, { cast: false });
      var geo = new T.SphereGeometry(R, 36, 15, 0, TAU, 0, PI / 2);
      var dm = K.mesh(g, geo, glassMat, cx, baseY, cz, { cast: false, receive: false });
      dm.scale.y = domeH / R; dm.renderOrder = 5;
      /* 经向铜肋 */
      for (var mi = 0; mi < meridians; mi++) {
        var a = mi / meridians * TAU + (seed || 0), prev = null;
        for (var seg = 0; seg <= 7; seg++) {
          var t = seg / 7 * PI / 2, rr = R * Math.cos(t);
          var p = [cx + Math.cos(a) * rr, baseY + Math.sin(t) * domeH, cz + Math.sin(a) * rr];
          if (prev) K.beam(g, prev, p, seg < 2 ? 0.75 : 0.55, M.bronze, { seg: 6 });
          prev = p;
        }
      }
      /* 纬向铜环 */
      [0.30, 0.58, 0.82].forEach(function (t) {
        var rr = R * Math.cos(t);
        var ring = K.mesh(g, new T.TorusGeometry(rr, t === 0.30 ? 0.55 : 0.38, 5, 48), M.bronze, cx, baseY + Math.sin(t) * domeH, cz, { rx: PI / 2, cast: false });
      });
      K.cyl(g, 0.35, 1.25, 7.5, 8, M.bronze, cx, baseY + domeH - 0.8, cz, {});
      /* 基座竖向窗/通风格栅 */
      for (var v = 0; v < Math.round(R / 6); v++) {
        var va = v / Math.round(R / 6) * TAU;
        K.box(g, 5.0, baseH * 0.45, 0.7, M.windowDark, cx + Math.cos(va) * (R + 2.65), 0.8 + baseH * 0.25, cz + Math.sin(va) * (R + 2.65), { ry: -va + PI / 2, cast: false });
      }
      return baseY;
    }

    /* 主穹顶：最大的玻璃温室 */
    var y1 = dome(833, 567, 52, 7.0, 43.0, M.glassGreen, 14, 0.1);
    /* 中小穹顶与第三个育种温室 */
    var y2 = dome(922, 563, 33, 4.8, 26.0, M.glassGreen, 11, 0.4);
    var y3 = dome(983, 590, 21, 3.7, 15.5, M.glassGreen, 9, 0.8);
    /* 连接三个穹顶的玻璃连廊与铜框 */
    K.box(g, 6, 8.5, 16, M.glass, 888, 3.0, 566, { cast: false }); K.box(g, 6.8, 0.65, 17.5, M.bronze, 888, 11.3, 566);
    K.box(g, 10, 7.0, 11, M.glass, 957, 2.6, 574, { cast: false }); K.box(g, 10.8, 0.6, 12, M.bronze, 957, 9.5, 574);

    /* 主入口：清水混凝土门廊 + 铜色雨棚 */
    K.box(g, 7.0, 19, 10, M.concreteWarm, 808, 0.3, 622); K.box(g, 7.0, 19, 10, M.concreteWarm, 860, 0.3, 622);
    K.box(g, 67, 2.4, 15, M.copper, 834, 19.2, 624, { rz: 0.03 });
    K.box(g, 37, 16.0, 0.9, M.glassDark, 834, 0.3, 620.5, { cast: false });
    [815, 822, 829, 840, 848, 855].forEach(function (fx) { K.box(g, 0.85, 16, 1.8, M.bronze, fx, 0.3, 621.0, { cast: false }); });
    K.box(g, 41, 0.8, 18, M.woodWarm, 834, 18.2, 630);
    K.sign(g, '雾林温室', 'MISTFALL · AMPHIBIAN & REPTILE CONSERVATORY', 68, 12.4, 834, 14.6, 632.7, { titleSize: 88, bg: 'rgba(34,42,36,.93)', border: 'rgba(215,188,143,.64)' });

    /* 主穹顶内部：棕榈、蕨类、溪石与雾气，玻璃后清晰可见 */
    palmInside(g, M, 813, y1 + 0.02, 554, 0.92, rnd);
    palmInside(g, M, 856, y1 + 0.02, 548, 0.74, rnd);
    palmInside(g, M, 839, y1 + 0.02, 534, 0.58, rnd);
    var garden1 = new T.Group(); garden1.userData.M = M; garden1.position.y = y1 + 0.04; g.add(garden1);
    K.broadleaf(garden1, 820, 545, 0.46, rnd, M, { density: 28, palette: [0x477651, 0x57875c, 0x669466, 0x3e6d4c] });
    K.broadleaf(garden1, 861, 555, 0.37, rnd, M, { density: 25, palette: [0x4d7b54, 0x5f8c60, 0x709b6b] });
    K.shapePlane(g, K.ellipsePoints(847, 588, 22, 10, 22, 0.1, 0.11), K.addWaterMaterial(M, 0x3b7774, 0.82), y1 + 0.12, null, { cast: false });
    for (var rr = 0; rr < 6; rr++) { var ra = rr * 1.1; K.rock(g, 818 + Math.cos(ra) * 16, 572 + Math.sin(ra) * 12, 11, 8, 9, 900 + rr, M, { moss: rr % 2, y: y1 }); }
    for (var sh = 0; sh < 13; sh++) { var sa = sh * 2.3; K.shrub(g, 835 + Math.cos(sa) * 34, 565 + Math.sin(sa) * 27, 0.8 + rnd() * 0.38, rnd, M, [0x45694d, 0x557957, 0x60845d, 0x4a6a50, 0x6d8c60]); }
    K.flowers(g, 824, 574, 25, 14, 40, rnd, M, [0xe3d5c0, 0xd5a4a1, 0xdbbd73, 0xb89fc0, 0xd6c67e]); K.flowers(g, 858, 565, 16, 9, 20, rnd, M, [0xe5d9c8, 0xd6b894]);
    A.create('iguana', g, 866, 573, { ry: -0.8, s: 0.58, y: y1 + 0.15 });
    A.create('frog', g, 835, 595, { ry: 0.4, s: 0.64, y: y1 + 0.15 }); A.create('frog', g, 858, 594, { ry: 2.3, s: 0.5, y: y1 + 0.15 });

    /* 第二穹顶：雨林中的岩石与鬣蜥 */
    palmInside(g, M, 912, y2 + 0.02, 556, 0.56, rnd);
    var garden2 = new T.Group(); garden2.userData.M = M; garden2.position.y = y2 + 0.04; g.add(garden2);
    K.broadleaf(garden2, 921, 550, 0.31, rnd, M, { density: 26, palette: [0x4a7a55, 0x5d8d62, 0x6f9b6d] });
    K.rock(g, 929, 570, 18, 12, 14, 930, M, { moss: 2, y: y2 });
    for (var s2 = 0; s2 < 8; s2++) K.shrub(g, 920 + Math.cos(s2 * 1.3) * 20, 565 + Math.sin(s2 * 1.3) * 16, 0.62 + rnd() * 0.2, rnd, M, [0x486c50, 0x597d59, 0x668760, 0x739267]);
    K.flowers(g, 924, 576, 16, 10, 18, rnd, M, [0xd7c6b2, 0xc99599, 0xd9b879, 0xb9a4c5]);
    A.create('frog', g, 907, 581, { ry: -0.3, s: 0.52, y: y2 + 0.12 });
    A.create('iguana', g, 929, 569, { ry: 0.45, s: 0.42, y: y2 + 6.5 });

    /* 第三温室的溪池、雾林小景 */
    K.shapePlane(g, K.ellipsePoints(983, 592, 14, 9, 16, 0.2, 0.1), K.addWaterMaterial(M, 0x4b8177, 0.82), y3 + 0.1, null, { cast: false });
    for (var s3 = 0; s3 < 7; s3++) K.shrub(g, 983 + Math.cos(s3 * 1.25) * 13, 591 + Math.sin(s3 * 1.25) * 11, 0.5 + rnd() * 0.16, rnd, M, [0x476d52, 0x5a805c, 0x6e8a61, 0x7f9b6d]);
    A.create('frog', g, 980, 594, { ry: 0.8, s: 0.45, y: y3 + 0.12 }); A.create('frog', g, 990, 588, { ry: 2.0, s: 0.42, y: y3 + 0.12 });

    /* 室外鳄鱼池与岩石植物园 */
    var pond = K.ellipsePoints(759, 607, 24, 15, 20, 0.1, 0.08);
    K.shapePlane(g, K.scalePoints(pond, 759, 607, 1.12), M.sand, 0.2, null, { cast: false });
    K.shapePlane(g, K.scalePoints(pond, 759, 607, 0.93), K.addWaterMaterial(M, 0x557d71, 0.84), 0.3, null, { cast: false });
    [[738, 600, 10, 8, 10], [781, 612, 10, 7, 9], [747, 624, 8, 6, 8]].forEach(function (q, i) { K.rock(g, q[0], q[1], q[2], q[3], q[4], 940 + i, M, { moss: 1 }); });
    K.reeds(g, [[738, 608], [781, 602], [760, 593], [760, 622]], 32, rnd, M, { minH: 11, maxH: 21, colors: [0x839162, 0xa39f6c, 0x76885c] });
    A.create('crocodile', g, 751, 606, { ry: 0.15, s: 0.72, y: 0.31 });
    A.create('crocodile', g, 769, 617, { ry: 2.75, s: 0.54, y: 0.31 });
    K.rock(g, 1000, 553, 17, 14, 13, 951, M, { moss: 2 }); K.rock(g, 985, 540, 10, 8, 9, 953, M, { moss: 1 });
    K.rock(g, 751, 553, 15, 12, 12, 955, M, { moss: 1 });
    A.create('iguana', g, 998, 548, { ry: -1.0, s: 0.64, y: 13.0 });
    A.create('iguana', g, 992, 621, { ry: 0.3, s: 0.5, y: 0.35 });

    /* 外围植被：树很少，保留建筑轮廓和溪石空间 */
    K.broadleaf(g, 749, 515, 0.66, rnd, M, { density: 22, palette: [0x4d6a52, 0x5e7b5a, 0x708962, 0x465f4b] });
    K.conifer(g, 1009, 522, 0.64, rnd, M);
    K.broadleaf(g, 1008, 629, 0.65, rnd, M, { density: 20, palette: [0x566e54, 0x687f5c, 0x7a8e64] });
    K.shrub(g, 797, 631, 0.55, rnd, M); K.shrub(g, 874, 632, 0.55, rnd, M); K.shrub(g, 900, 620, 0.48, rnd, M); K.shrub(g, 958, 613, 0.46, rnd, M); K.shrub(g, 1011, 584, 0.52, rnd, M);
    K.flowers(g, 797, 624, 12, 5, 16, rnd, M, [0xe5d7c2, 0xd8aba2, 0xe3c37d, 0xc2a6c8]); K.flowers(g, 882, 625, 9, 4, 12, rnd, M, [0xe2d3bb, 0xd1ae86]);
    A.person(g, 820, 636, { ry: 0.2, tone: 5 }); A.person(g, 844, 638, { ry: 2.8, tone: 2, child: true }); A.person(g, 868, 635, { ry: -0.4, tone: 7, bag: true }); A.person(g, 833, 615, { ry: 1.7, tone: 1 });
    return g;
  }

  /* =====================================================================
   * 07 入口服务区 · 东入口游客中心
   * 水平展开的当代游客中心 + 东入口门廊 + 林荫停车场 + 服务驿站
   * ===================================================================== */
  function buildEntrance(parent, M) {
    var g = new T.Group(); g.userData.M = M; parent.add(g);
    var rnd = K.rng(9707);
    /* 到达前场：浅灰石材，嵌深色干线；主环路接入 */
    plaza(g, M, 1266, 590, 132, 168, M.roadSecondary, 18, 0.2);
    K.road(g, [[1160, 580], [1205, 580], [1256, 580], [1310, 580], [1370, 580]], { M: M, width: 24, y: 0.31, closed: false, mat: M.roadMain, tile: 32, inlay: true, inlayMat: M.roadEdge });
    /* 场地中央的铜色铺装细节 */
    var med = K.mesh(g, new T.CircleGeometry(24, 48), M.bronze, 1252, 0.405, 580, { rx: -PI / 2, cast: false });
    var med2 = K.mesh(g, new T.CircleGeometry(19, 48), M.roadSecondary, 1252, 0.415, 580, { rx: -PI / 2, cast: false });
    for (var rr = 0; rr < 8; rr++) { var ra = rr / 8 * TAU; K.box(g, 1.0, 0.08, 17, M.bronze, 1252 + Math.cos(ra) * 10, 0.43, 580 + Math.sin(ra) * 10, { ry: -ra, cast: false }); }

    /* 到达庭院：镜面水景 + 抬高种植池 + 树池坐凳，把空广场变成有层次的迎宾序列 */
    function bench(cx, cz, w) {
      K.box(g, w, 0.5, 3.4, M.woodWarm, cx, 1.2, cz);
      K.box(g, w, 0.42, 1.1, M.woodWarm, cx, 2.15, cz - 1.45);
      K.box(g, 1.0, 1.2, 3.0, M.bronze, cx - w / 2 + 1.3, 0.32, cz);
      K.box(g, 1.0, 1.2, 3.0, M.bronze, cx + w / 2 - 1.3, 0.32, cz);
    }
    function raisedBed(cx, cz, w, d, low) {
      var outer = K.roundedRectPoints(cx, cz, w, d, 2.4, 3);
      K.extrude(g, outer, 1.26, [M.stoneWarm, M.stoneWarm], 0.34, { cast: false });
      K.box(g, w - 2.6, 0.2, d - 2.6, M.soil, cx, 1.56, cz, { cast: false });
      var wrap = new T.Group(); wrap.userData.M = M; wrap.position.y = 1.72; g.add(wrap);
      [[-0.22, -0.18, 0.68], [0.22, 0.2, 0.62], [-0.04, 0.24, 0.64], [0.2, -0.2, 0.58]].forEach(function (a) {
        K.shrub(wrap, cx + a[0] * w, cz + a[1] * d, low ? 0.56 : 0.68, rnd, M, low ? [0x566f52, 0x698159, 0x7c9161, 0x8f9a6b] : [0x47644c, 0x587853, 0x68865b, 0x4d6a50]);
      });
      K.flowers(wrap, cx, cz, w * 0.31, d * 0.24, low ? 16 : 24, rnd, M, [0xe6d8c3, 0xd8a8a2, 0xe4c378, 0xefebde, 0xb5a2c1]);
      return wrap;
    }
    /* 前场反射水池 */
    K.extrude(g, K.roundedRectPoints(1287, 529, 66, 20, 6, 4), 0.32, [M.stoneDark, M.stoneDark], 0.72, { cast: false });
    K.shapePlane(g, K.roundedRectPoints(1287, 529, 60, 14, 4, 4), K.addWaterMaterial(M, 0x4c858c, 0.86), 1.055, null, { cast: false });
    for (var jf = 0; jf < 4; jf++) {
      var jx = 1263 + jf * 16.0, jetH = 6.5 + (jf % 2) * 1.8;
      K.cyl(g, 0.5, 0.75, 0.9, 8, M.metal, jx, 1.0, 529, {});
      K.cyl(g, 0.16, 0.46, jetH, 6, new T.MeshBasicMaterial({ color: 0xcfe5e6, transparent: true, opacity: 0.55, depthWrite: false }), jx, 1.9, 529, { cast: false });
    }
    var bedA = raisedBed(1213, 537, 16, 28, false);
    K.broadleaf(bedA, 1213, 537, 0.49, rnd, M, { density: 23, palette: [0x48644d, 0x597655, 0x6a835a] });
    var bedB = raisedBed(1305, 554, 42, 13, true);
    K.acacia(bedB, 1319, 554, 0.46, rnd, M, { palette: [0x7b895a, 0x8f9864, 0x6e7e51] });
    var bedC = raisedBed(1230, 619, 41, 20, false);
    K.broadleaf(bedC, 1219, 619, 0.5, rnd, M, { density: 23, palette: [0x4c6850, 0x5f7a58, 0x71875e] });
    var bedD = raisedBed(1304, 619, 36, 20, false);
    K.acacia(bedD, 1313, 619, 0.48, rnd, M, { palette: [0x778858, 0x8c9663, 0x6c7e51] });
    bench(1271, 555, 17);
    bench(1220, 650, 18); bench(1311, 650, 17); bench(1266, 667, 18);

    /* 游客中心建筑 */
    K.box(g, 126, 1.45, 82, M.stoneWarm, 1268, 0.3, 448);
    K.box(g, 106, 13.5, 62, M.windowWarm, 1268, 1.75, 448);
    curtain(g, M, 1268, 2.0, 480.0, 118, 13.2, 0, { mat: M.glassDark, bays: 9, rows: 1, frame: M.bronze, backdrop: M.windowWarm, frameW: 1.0, frameD: 1.2 });
    curtain(g, M, 1327, 2.0, 448, 70, 13.2, PI / 2, { mat: M.glass, bays: 5, rows: 1, frame: M.bronze, backdrop: M.windowWarm, frameW: 0.9 });
    curtain(g, M, 1209, 2.0, 448, 70, 13.2, -PI / 2, { mat: M.glass, bays: 5, rows: 1, frame: M.bronze, backdrop: M.windowWarm, frameW: 0.9 });
    H.fins(g, M, 1268, 2.3, 483.2, 114, 12.3, 15, 0, M.woodWarm, 2.8, 0.95);
    K.box(g, 132, 3.0, 87, M.concreteWarm, 1268, 15.25, 448);
    K.box(g, 122, 1.05, 76, M.roofGreen, 1268, 18.25, 448);
    K.box(g, 134, 0.9, 2.4, M.bronze, 1268, 18.0, 490.0);
    K.box(g, 71, 8.8, 36, M.windowWarm, 1282, 19.3, 446);
    curtain(g, M, 1282, 19.3, 464.5, 67, 8.9, 0, { mat: M.glassDark, bays: 5, rows: 1, frame: M.copper, backdrop: M.windowWarm, frameW: 0.9 });
    K.box(g, 79, 1.9, 46, M.copper, 1282, 28.1, 444);
    K.box(g, 74, 0.45, 38, M.roofGreen, 1282, 30.0, 444);
    /* 落客雨棚与主入口 */
    K.box(g, 37, 1.45, 20, M.copper, 1237, 13.55, 491.0, { rz: 0.035 });
    K.box(g, 4.6, 13.3, 4.6, M.woodDark, 1219, 0.35, 496.5); K.box(g, 4.6, 13.3, 4.6, M.woodDark, 1254, 0.35, 496.5);
    K.box(g, 25, 11.3, 0.8, M.glassDark, 1237, 0.35, 486.7, { cast: false });
    K.box(g, 0.75, 11.3, 1.0, M.bronze, 1237, 0.35, 487.5, { cast: false });
    K.box(g, 8, 0.3, 1.4, M.lamp, 1228, 12.7, 498.0, { cast: false }); K.box(g, 8, 0.3, 1.4, M.lamp, 1246, 12.7, 498.0, { cast: false });
    K.sign(g, '游客中心', 'VISITOR CENTRE · ARRIVAL', 48, 10.8, 1270, 19.4, 486.6, { titleSize: 90, bg: 'rgba(35,42,36,.92)', border: 'rgba(213,189,149,.65)' });
    K.box(g, 1.1, 4.0, 1.1, M.bronze, 1246, 17.2, 486.8); K.box(g, 1.1, 4.0, 1.1, M.bronze, 1294, 17.2, 486.8);

    /* 东入口大门：两根巨柱 + 水平铜屋面，跨过入口步道 */
    K.box(g, 11, 29, 11, M.stoneWarm, 1375, 0.25, 548); K.box(g, 11, 29, 11, M.stoneWarm, 1375, 0.25, 612);
    K.box(g, 13, 1.5, 15, M.bronze, 1375, 28.0, 548); K.box(g, 13, 1.5, 15, M.bronze, 1375, 28.0, 612);
    K.box(g, 20, 3.0, 82, M.copper, 1375, 29.2, 580);
    K.box(g, 17, 0.7, 76, M.woodWarm, 1375, 28.6, 580);
    for (var gf = 0; gf < 9; gf++) K.box(g, 0.7, 28, 1.2, M.bronze, 1370.5, 0.3, 558 + gf * 5.5);
    K.box(g, 80, 0.7, 8.5, M.glass, 1375, 28.0, 580, { ry: PI / 2, cast: false });
    K.sign(g, '重庆动物园', 'CHONGQING ZOO · EAST ARRIVAL', 43, 8.0, 1364.2, 20.4, 580, { ry: -PI / 2, titleSize: 92, bg: 'rgba(34,40,35,.94)', border: 'rgba(214,190,147,.68)' });
    plaza(g, M, 1360, 580, 28, 82, M.roadMain, 6, 0.2);

    /* 林荫停车场 */
    var pk = K.roundedRectPoints(1265, 766, 106, 178, 9, 4);
    K.extrude(g, pk, 0.2, [M.roadSecondary, M.curb], 0.07, { bevel: 0.25, cast: false });
    K.road(g, [[1265, 656], [1265, 684], [1265, 858], [1265, 894]], { M: M, width: 22, y: 0.32, closed: false, mat: M.roadMain, tile: 30, inlay: false });
    var carColors = [0x4b5d68, 0x7b4037, 0xb3a68b, 0x333a37, 0x6e7a7c, 0xb8b6aa, 0x384b53, 0x6b614e, 0x9a493f, 0x4d5c4b, 0x946d49, 0x8c8e89];
    for (var row = 0; row < 9; row++) {
      var zz = 696 + row * 17.2;
      K.box(g, 33, 0.06, 0.36, M.plaster, 1220 + 12, 0.295, zz, { cast: false }); K.box(g, 33, 0.06, 0.36, M.plaster, 1298 + 12, 0.295, zz, { cast: false });
      K.box(g, 0.36, 0.06, 17.0, M.plaster, 1219, 0.295, zz + 8.5, { cast: false }); K.box(g, 0.36, 0.06, 17.0, M.plaster, 1250, 0.295, zz + 8.5, { cast: false });
      K.box(g, 0.36, 0.06, 17.0, M.plaster, 1280, 0.295, zz + 8.5, { cast: false }); K.box(g, 0.36, 0.06, 17.0, M.plaster, 1311, 0.295, zz + 8.5, { cast: false });
      if (row % 3 !== 1) A.car(g, 1235, zz + 8.6, row % 2 ? 0 : PI, carColors[row % carColors.length], {});
      if (row % 3 !== 0) A.car(g, 1296, zz + 8.6, row % 2 ? PI : 0, carColors[(row + 4) % carColors.length], {});
    }
    /* 停车场边缘的植草沟、灯杆与海绵设施 */
    K.box(g, 3.0, 0.4, 158, M.soil, 1334, 0.25, 770); K.reeds(g, [[1334, 720], [1334, 750], [1334, 780], [1334, 810]], 24, rnd, M, { minH: 7, maxH: 15, colors: [0x7c8f5f, 0x9a9968, 0x6e8458] });
    for (var lamp = 0; lamp < 4; lamp++) { var lz = 692 + lamp * 44; K.cyl(g, 0.6, 0.9, 17, 6, M.bronze, 1317, 0.3, lz, {}); K.box(g, 7, 0.6, 1.0, M.bronze, 1313, 17.2, lz, { cast: false }); K.box(g, 4.5, 0.35, 0.7, M.lamp, 1311, 16.85, lz, { cast: false }); }
    K.shrub(g, 1214, 688, 0.62, rnd, M, [0x5d7554, 0x6f865a, 0x7f9162]); K.shrub(g, 1317, 869, 0.52, rnd, M);

    /* 南侧服务驿站：小体量木格栅 + 绿化屋面 */
    K.box(g, 98, 1.0, 34, M.stoneWarm, 1266, 0.28, 875);
    K.box(g, 82, 10.2, 22, M.windowWarm, 1266, 1.3, 875);
    curtain(g, M, 1266, 1.5, 887.1, 90, 10.2, 0, { mat: M.glassDark, bays: 7, rows: 1, frame: M.bronze, backdrop: M.windowWarm, frameW: 0.85 });
    H.fins(g, M, 1266, 1.8, 889.4, 86, 9.4, 13, 0, M.woodWarm, 2.4, 0.8);
    K.box(g, 108, 2.2, 43, M.concreteWarm, 1266, 11.9, 873);
    K.box(g, 100, 0.95, 36, M.roofGreen, 1266, 14.1, 873);
    K.box(g, 22, 0.35, 2.2, M.lamp, 1266, 11.2, 891, { cast: false });
    K.sign(g, '休憩驿站', 'GARDEN CAFÉ · RESTROOM', 46, 8.8, 1290, 11.8, 891.3, { titleSize: 92, bg: 'rgba(35,39,33,.91)', border: 'rgba(207,184,145,.55)' });

    /* 外围树木：极少，主要形成到达界面的林荫 */
    K.broadleaf(g, 1342, 473, 0.8, rnd, M, { density: 24, palette: [0x4f6851, 0x607a58, 0x72885e, 0x4a634d] });
    K.conifer(g, 1340, 652, 0.73, rnd, M); K.conifer(g, 1204, 880, 0.67, rnd, M); K.broadleaf(g, 1341, 847, 0.66, rnd, M, { density: 20, palette: [0x596f56, 0x6b805a, 0x7c8f64] });
    K.acacia(g, 1330, 580, 0.56, rnd, M, { palette: [0x7e8c5e, 0x909a68, 0x758456] });
    K.shrub(g, 1206, 519, 0.7, rnd, M); K.shrub(g, 1328, 518, 0.62, rnd, M); K.shrub(g, 1204, 656, 0.62, rnd, M); K.shrub(g, 1216, 858, 0.55, rnd, M);
    K.flowers(g, 1212, 512, 16, 6, 14, rnd, M, [0xe8d9c3, 0xdab09f, 0xe5c77e]); K.flowers(g, 1326, 512, 12, 5, 12, rnd, M, [0xe6d7c2, 0xd4b18a, 0xd9a59b]);
    K.box(g, 7.5, 20, 1.8, M.bronze, 1210, 0.35, 600); K.box(g, 9.2, 2.0, 2.4, M.copper, 1210, 20.2, 600);
    K.box(g, 4.6, 8, 0.4, M.glassDark, 1210, 12.5, 601.1, { cast: false });
    A.person(g, 1225, 607, { ry: 0.2, tone: 1 }); A.person(g, 1237, 611, { ry: 2.4, tone: 5, child: true }); A.person(g, 1246, 597, { ry: 1.5, tone: 2, bag: true }); A.person(g, 1279, 606, { ry: -0.8, tone: 4 });
    A.person(g, 1355, 628, { ry: 0.1, tone: 6 }); A.person(g, 1265, 700, { ry: 1.5, tone: 0 }); A.person(g, 1273, 694, { ry: -0.4, tone: 3 }); A.person(g, 1282, 877, { ry: 1.0, tone: 7 }); A.person(g, 1287, 639, { ry: 2.8, tone: 1 });
    return g;
  }

  B.wetland = buildWetland;
  B.reptile = buildReptile;
  B.entrance = buildEntrance;
  B._partial.wetland = buildWetland;
  B._partial.reptile = buildReptile;
  B._partial.entrance = buildEntrance;
})();
