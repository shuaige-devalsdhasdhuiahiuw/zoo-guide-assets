/* 大层总览专用 · 六大场馆与入口服务区的建筑 / 生境模型
 * 所有尺寸都是场馆自身的真实几何尺寸；没有对整块总览做缩放。
 */
(function () {
  'use strict';
  var T = window.THREE, K = window.ZooKit, A = window.ZooAnimals;
  if (!T || !K) return;
  var PI = Math.PI, TAU = PI * 2;

  /* ---------- 本文件复用的建筑细部工具 ---------- */
  function arc(cx, cz, r, a0, a1, n) {
    var p = [];
    for (var i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; p.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); }
    return p;
  }
  function sector(cx, cz, rIn, rOut, a0, a1, n) {
    var o = arc(cx, cz, rOut, a0, a1, n), inn = arc(cx, cz, rIn, a1, a0, n);
    return o.concat(inn);
  }
  function circlePts(cx, cz, r, n) {
    var p = []; for (var i = 0; i < n; i++) { var a = i / n * TAU; p.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } return p;
  }
  function plaza(parent, M, x, z, w, d, mat, r, h) {
    var pts = K.roundedRectPoints(x, z, w, d, r == null ? 8 : r, 5);
    return K.extrude(parent, pts, h || 0.2, [mat || M.roadMain, M.curb], 0.08, { bevel: 0.45, bevelSegments: 1, cast: false });
  }
  function curtain(parent, M, x, yBottom, z, w, h, ry, opt) {
    opt = opt || {};
    var g = new T.Group(); g.userData.M = M; parent.add(g); g.position.set(x, yBottom, z); g.rotation.y = ry || 0;
    var gm = opt.mat || M.glassDark, fm = opt.frame || M.bronze;
    K.mesh(g, new T.PlaneGeometry(w, h), gm, 0, h / 2, 0, { cast: false, receive: false });
    if (opt.backdrop) K.mesh(g, new T.PlaneGeometry(w - 1.2, h - 1.2), opt.backdrop, 0, h / 2, -1.2, { cast: false, receive: false });
    var bays = opt.bays || Math.max(3, Math.round(w / 11)), rows = opt.rows || Math.max(1, Math.round(h / 9));
    var fw = opt.frameW || 0.85, fd = opt.frameD || 1.15;
    for (var b = 0; b <= bays; b++) K.box(g, fw, h + 0.4, fd, fm, -w / 2 + b * w / bays, -0.2, 0, { cast: false });
    for (var r = 0; r <= rows; r++) K.box(g, w + 0.5, opt.transom || fw * 0.9, fd, fm, 0, r * h / rows - (r === 0 ? 0.2 : fw * 0.45), 0, { cast: false });
    if (opt.midBand) K.box(g, w + 0.8, 1.15, fd + 0.9, opt.midBand, 0, opt.midBandY == null ? 0.8 : opt.midBandY, 0, { cast: false });
    return g;
  }
  function fins(parent, M, x, yBottom, z, w, h, count, ry, mat, depth, thick) {
    var g = new T.Group(); g.userData.M = M; parent.add(g); g.position.set(x, yBottom, z); g.rotation.y = ry || 0;
    for (var i = 0; i < count; i++) {
      var fx = -w / 2 + (count === 1 ? w / 2 : i * w / (count - 1));
      K.box(g, thick || 0.9, h, depth || 2.2, mat || M.bronze, fx, 0, 0, { cast: true });
    }
    return g;
  }
  function glassFence(parent, M, pts, baseY, h, mat) {
    var g = new T.Group(); g.userData.M = M; parent.add(g);
    for (var i = 0; i < pts.length - 1; i++) {
      var a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), ry = -Math.atan2(dz, dx);
      var mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
      K.box(g, len, h, 0.35, mat || M.glass, mx, baseY + h * 0.32, mz, { ry: ry, cast: false, receive: false });
      K.box(g, len + 1.4, 0.55, 0.65, M.bronze, mx, baseY + h + 0.25, mz, { ry: ry, cast: false });
      K.box(g, 0.85, h + 0.9, 0.85, M.bronze, a[0], baseY, a[1], { ry: ry });
    }
    var last = pts[pts.length - 1]; K.box(g, 0.85, h + 0.9, 0.85, M.bronze, last[0], baseY, last[1]);
    return g;
  }
  function boardwalkRail(parent, M, pts, y, h, opt) {
    opt = opt || {};
    var g = new T.Group(); g.userData.M = M; parent.add(g);
    var fx = opt.mat || M.woodDark, sx = opt.postMat || M.bronze;
    for (var i = 0; i < pts.length - 1; i++) {
      var a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), ang = Math.atan2(dz, dx);
      K.beam(g, [a[0], y + h, a[1]], [b[0], y + h, b[1]], 0.38, fx, { seg: 5, cast: false });
      K.beam(g, [a[0], y + h * 0.55, a[1]], [b[0], y + h * 0.55, b[1]], 0.3, fx, { seg: 5, cast: false });
      var n = Math.max(1, Math.round(len / 17));
      for (var q = 0; q <= n; q++) { if (q === n && i < pts.length - 2) continue; var t = q / n, px = a[0] + dx * t, pz = a[1] + dz * t; K.box(g, 0.62, h + 1.0, 0.62, sx, px, y, pz, { ry: -ang, cast: false }); }
    }
    return g;
  }
  function steps(parent, M, x, zFront, w, count, rise, run, mat) {
    for (var i = 0; i < count; i++) K.box(parent, w, 0.25 + (count - i) * rise, run, mat || M.stoneWarm, x, 0.3, zFront + i * run, { cast: false });
  }
  function palmInside(parent, M, x, y, z, s, rnd) {
    var g = new T.Group(); g.userData.M = M; parent.add(g); g.position.set(x, y, z);
    var trunkMat = M.woodDark, leafMat = new T.MeshStandardMaterial({ color: 0x3d7d51, roughness: 0.86, metalness: 0, side: T.DoubleSide, envMapIntensity: 0.35 });
    leafMat.color.convertSRGBToLinear();
    var lean = (rnd() - 0.5) * 0.15;
    K.cyl(g, 1.0 * s, 1.9 * s, 25 * s, 8, trunkMat, 0, 0, 0, { rz: lean, cast: true });
    var topX = -lean * 25 * s, topY = 25 * s;
    for (var i = 0; i < 13; i++) {
      var a = i / 13 * TAU + rnd() * 0.3, len = (16 + rnd() * 8) * s;
      var frond = K.mesh(g, new T.ConeGeometry(2.6 * s, len, 4), leafMat, topX + Math.cos(a) * len * 0.42, topY + 3 * s - Math.sin(i) * 1.8 * s, Math.sin(a) * len * 0.42, { ry: -a, rz: 1.06 + rnd() * 0.4, rx: 0.1, cast: true });
      frond.scale.z = 0.28;
    }
    K.sphere(g, 2.7 * s, trunkMat, topX, topY - 0.6 * s, 0, 1, 1, 1);
    return g;
  }

  /* =====================================================================
   * 01 灵长猛兽区 · 峭壁台地馆
   * 设计：嵌入岩壁的阶梯式台地建筑 + 崖壁瀑布 + 虎园干壕 + 灵长攀援场
   * ===================================================================== */
  function buildPrimates(parent, M) {
    var g = new T.Group(); g.userData.M = M; parent.add(g);
    var rnd = K.rng(3101);

    /* 场地：砂岩活动场、台地广场、种植岛 */
    K.groundPatch(g, 344, 524, 92, 70, 0xcbb58d, 0.88, 0.08);
    K.groundPatch(g, 526, 512, 72, 65, 0xb5aa82, 0.62, -0.2);
    K.groundPatch(g, 495, 446, 136, 34, 0x9f967f, 0.4, 0);
    plaza(g, M, 475, 407, 224, 38, M.roadMain, 12, 0.18);
    plaza(g, M, 469, 354, 210, 103, M.roadSecondary, 9, 0.22);
    K.contactShadow(g, 488, 365, 118, 66, 0.34);

    /* 主馆基座 / 台阶 */
    K.box(g, 206, 1.3, 102, M.concreteWarm, 470, 0.3, 351);
    K.box(g, 196, 10, 88, M.stoneWarm, 473, 1.5, 348);
    K.box(g, 170, 2.6, 72, M.concreteWarm, 478, 11.5, 347);
    steps(g, M, 470, 392, 76, 5, 1.05, 5.0, M.stoneWarm);

    /* 一层通透展厅：暖色内胆 + 高反射玻璃幕墙 */
    K.box(g, 154, 13, 54, M.windowWarm, 473, 14.1, 350);
    K.box(g, 164, 0.65, 60, M.woodWarm, 478, 27.1, 350);
    curtain(g, M, 473, 14.1, 382, 170, 13.3, 0, { mat: M.glassDark, bays: 9, rows: 1, frame: M.bronze, backdrop: M.windowWarm, frameW: 1.0, frameD: 1.0 });
    curtain(g, M, 557, 14.1, 348, 65, 13.3, PI / 2, { mat: M.glass, bays: 5, rows: 1, frame: M.bronze, backdrop: M.windowWarm, frameW: 0.9 });
    fins(g, M, 476, 14.3, 385, 166, 12.7, 13, 0, M.bronze, 2.8, 0.8);
    K.box(g, 182, 1.15, 3.4, M.woodWarm, 475, 27.0, 388);
    K.box(g, 190, 3.5, 81, M.concreteWarm, 473, 28.4, 350);
    K.box(g, 178, 1.15, 68, M.roofGreen, 473, 31.9, 350);
    /* 种植屋面女儿墙 */
    K.box(g, 186, 1.4, 2.0, M.concreteWarm, 473, 33.0, 316.5); K.box(g, 186, 1.4, 2.0, M.concreteWarm, 473, 33.0, 383.5);
    K.box(g, 2.0, 1.4, 70, M.concreteWarm, 380.5, 33.0, 350); K.box(g, 2.0, 1.4, 70, M.concreteWarm, 565.5, 33.0, 350);

    /* 二层退台展厅（绿色屋顶 + 木色百叶） */
    K.box(g, 112, 15.0, 48, M.stone, 505, 33.1, 346);
    K.box(g, 96, 13.2, 38, M.windowWarm, 505, 34.2, 346.5);
    curtain(g, M, 505, 34.0, 370.5, 106, 13.7, 0, { mat: M.glassDark, bays: 6, rows: 1, frame: M.bronze, backdrop: M.windowWarm, frameW: 0.9 });
    fins(g, M, 505, 34.3, 374, 102, 13.0, 11, 0, M.woodWarm, 2.6, 0.85);
    K.box(g, 122, 2.4, 58, M.concreteWarm, 505, 48.3, 346);
    K.box(g, 112, 1.0, 48, M.roofGreen, 505, 50.7, 346);
    K.box(g, 120, 1.1, 1.6, M.concreteWarm, 505, 51.5, 321.4); K.box(g, 120, 1.1, 1.6, M.concreteWarm, 505, 51.5, 370.6);
    /* 屋顶太阳能阵列，强调当代建筑构造 */
    for (var sr = 0; sr < 2; sr++) for (var sc = 0; sc < 5; sc++) {
      K.box(g, 13.0, 0.4, 8.5, M.windowDark, 478 + sc * 14.4, 52.2, 334 + sr * 11.5, { rx: -0.18, cast: false });
    }

    /* 西端竖向岩塔：建筑最具识别度的剪影 */
    K.box(g, 38, 47, 46, M.stoneWarm, 407, 1.4, 344);
    K.box(g, 30, 43, 1.0, M.windowWarm, 407, 4.5, 368.2, { cast: false });
    K.box(g, 11, 35, 1.4, M.windowDark, 401, 8.5, 369.0, { cast: false }); K.box(g, 11, 35, 1.4, M.windowDark, 414, 8.5, 369.0, { cast: false });
    curtain(g, M, 407, 5.0, 369.2, 31, 38, 0, { mat: M.glassDark, bays: 3, rows: 5, frame: M.bronze, backdrop: M.windowWarm, frameW: 0.85 });
    K.box(g, 42, 2.2, 52, M.concreteWarm, 407, 47.7, 342);
    K.box(g, 35, 1.1, 44, M.roofGreen, 407, 49.9, 342);
    K.box(g, 44, 1.0, 3.0, M.woodWarm, 407, 46.4, 368.8);

    /* 东侧入口门廊：铜色框架 + 玻璃门 */
    K.box(g, 5.2, 18, 7.0, M.bronze, 454, 0.3, 385); K.box(g, 5.2, 18, 7.0, M.bronze, 492, 0.3, 385);
    K.box(g, 47, 2.6, 9, M.copper, 473, 17.7, 385.5);
    K.box(g, 32, 15.6, 1.2, M.glassDark, 473, 0.3, 385.0, { cast: false });
    K.box(g, 0.9, 15.6, 1.6, M.bronze, 473, 0.3, 385.7, { cast: false });
    K.box(g, 36, 0.65, 14, M.woodWarm, 473, 20.3, 391.5);
    /* 入口雨棚下的暖光 */
    K.box(g, 12, 0.35, 2.0, M.lamp, 464, 19.4, 390, { cast: false }); K.box(g, 12, 0.35, 2.0, M.lamp, 482, 19.4, 390, { cast: false });

    /* 东侧室外大台阶与无障碍坡道 */
    for (var st = 0; st < 7; st++) K.box(g, 15, 0.8 + (6 - st) * 1.25, 5.5, M.stoneWarm, 572, 0.3, 385 + st * 5.2);
    for (var sl = 0; sl < 9; sl++) { K.beam(g, [579, 0.4 + sl * 0.9, 432], [579, 1.4 + sl * 0.9, 433.3], 0.22, M.bronze, { seg: 5, cast: false }); K.box(g, 0.4, 1.0, 5.5, M.glass, 582, 0.4 + sl * 0.9, 388 + sl * 5.2, { cast: false }); }

    /* 主标识 */
    K.sign(g, '峭壁台地', 'CLIFFSIDE · PRIMATE & PREDATOR HOUSE', 76, 17, 504, 36.3, 375.2, { titleSize: 84, bg: 'rgba(34,39,36,.93)', border: 'rgba(209,184,137,.65)' });

    /* 自然岩山：分层的露头岩壁与台地，不是“泥团” */
    K.rock(g, 318, 414, 48, 36, 31, 11, M, { moss: 2 });
    K.rock(g, 351, 385, 34, 27, 26, 21, M, { moss: 1 });
    K.rock(g, 294, 462, 39, 30, 30, 31, M, { moss: 2 });
    K.rock(g, 339, 451, 31, 22, 26, 41, M, { moss: 1 });
    K.rock(g, 309, 502, 26, 18, 20, 51, M, { moss: 1 });
    K.rock(g, 368, 481, 15, 12, 14, 61, M, { moss: 0 });
    K.rock(g, 279, 408, 16, 13, 16, 71, M, { moss: 1 });
    /* 岩壁上的耐候栈道 */
    K.box(g, 70, 0.8, 8, M.woodDark, 339, 43, 394);
    for (var p = 0; p < 5; p++) K.box(g, 11, 0.8, 5, M.woodWarm, 315 + p * 12, 46.5 + (p % 2) * 4, 394);
    K.beam(g, [304, 44, 394], [304, 47, 394], 0.35, M.bronze, { seg: 5 }); K.beam(g, [374, 44, 394], [374, 47, 394], 0.35, M.bronze, { seg: 5 });
    boardwalkRail(g, M, [[305, 387], [374, 387]], 43.5, 5.5);

    /* 瀑布：从岩台落入前景水池 */
    var fallMat = new T.MeshPhysicalMaterial({ color: 0xd6e9e5, roughness: 0.08, metalness: 0.0, transparent: true, opacity: 0.68, emissive: 0x8caeb1, emissiveIntensity: 0.28, depthWrite: false, side: T.DoubleSide });
    fallMat.color.convertSRGBToLinear(); fallMat.emissive.convertSRGBToLinear();
    K.box(g, 10, 35, 0.6, fallMat, 349, 18, 434.5, { rx: -0.08, cast: false });
    K.box(g, 2.2, 35, 0.5, M.plaster, 346, 18, 435.2, { cast: false }); K.box(g, 1.3, 34, 0.45, M.plaster, 352.2, 19, 435.4, { cast: false });
    for (var f = 0; f < 12; f++) K.box(g, 2.4 + rnd() * 5, 0.35, 1.6, M.plaster, 349 + (rnd() - 0.5) * 12, 16.5, 437 + rnd() * 5, { cast: false });
    /* 瀑下水池，池岸用自然石收边 */
    var poolOuter = K.ellipsePoints(354, 487, 25, 17, 20, 0.1, 0.05);
    K.shapePlane(g, poolOuter, M.stoneDark, 0.19, null, { cast: false });
    K.shapePlane(g, K.ellipsePoints(354, 487, 22.4, 14.3, 20, 0.1, 0.04), K.addWaterMaterial(M, 0x4e7c7e, 0.86), 0.27, null, { cast: false });
    for (var pr = 0; pr < 7; pr++) { var pa = pr / 7 * TAU; K.rock(g, 354 + Math.cos(pa) * 24, 487 + Math.sin(pa) * 16, 7.2 + rnd() * 3.5, 5 + rnd() * 2.5, 6.5 + rnd() * 3, 100 + pr, M, { moss: pr % 2 }); }

    /* 虎园：开敞砂地、栖架、玻璃安全界面 */
    K.box(g, 48, 1.4, 5.4, M.woodDark, 322, 0.46, 503, { ry: 0.23 });
    K.box(g, 36, 1.2, 4.5, M.woodWarm, 369, 0.9, 522, { ry: -0.42 });
    K.cyl(g, 3.0, 3.6, 17, 10, M.bark, 390, 0.35, 488, { rz: PI / 2, ry: 0.2 });
    K.cyl(g, 2.6, 3.0, 13, 10, M.bark, 303, 0.35, 489, { rz: PI / 2, ry: -0.3 });
    glassFence(g, M, [[277, 519], [287, 550], [309, 572], [343, 582], [377, 579], [402, 566], [416, 543]], 0.35, 11.5, M.glass);
    K.sign(g, '虎园 · 干壕观察廊', '', 42, 8.5, 353, 10.5, 584.5, { titleSize: 100, bg: 'rgba(40,44,40,.86)', border: 'rgba(201,180,143,.5)' });

    /* 灵长攀援场：晾木构架、栈台、绳桥、栖木 */
    var px = 527, pz = 509;
    K.groundPatch(g, px, pz + 4, 63, 55, 0xc4b291, 0.7, 0.15);
    var poles = [[498, 480, 38], [552, 483, 44], [520, 532, 36], [570, 542, 32], [478, 524, 28]];
    poles.forEach(function (q, i) { K.cyl(g, 1.45, 2.0, q[2], 8, M.woodDark, q[0], 0.35, q[1], { rz: (i % 2 ? 0.015 : -0.025) }); });
    K.box(g, 55, 1.2, 10, M.woodWarm, 525, 27, 481, { ry: 0.05 });
    K.box(g, 34, 1.2, 9, M.woodDark, 543, 19, 509, { ry: -0.38 });
    K.box(g, 28, 1.1, 8, M.woodWarm, 495, 16, 512, { ry: 0.32 });
    K.box(g, 28, 1.1, 8, M.woodWarm, 532, 34, 532, { ry: -0.15 });
    K.beam(g, [498, 39, 480], [552, 45, 483], 0.45, M.woodDark, { seg: 6 });
    K.beam(g, [498, 39, 480], [552, 45, 483], 0.35, M.woodDark, { seg: 6 });
    K.beam(g, [552, 18, 483], [543, 22, 509], 0.35, M.rope || M.woodDark, { seg: 5, cast: false });
    K.beam(g, [543, 22, 509], [532, 36, 532], 0.35, M.woodDark, { seg: 5, cast: false });
    K.beam(g, [532, 36, 532], [570, 34, 542], 0.35, M.woodDark, { seg: 5, cast: false });
    K.beam(g, [495, 18, 512], [478, 30, 524], 0.32, M.woodDark, { seg: 5, cast: false });
    for (var r = 0; r < 9; r++) K.box(g, 10, 0.45, 1.8, M.woodDark, 513 + r * 2.4, 40 - Math.sin(r * 0.7) * 2.2, 480 + r * 0.25);
    /* 高台下的木围栏和绿化 */
    glassFence(g, M, [[467, 496], [469, 534], [482, 560], [514, 577], [554, 579], [588, 561], [601, 527], [592, 494]], 0.35, 9.5, M.glass);

    /* 动物：老虎、狮子与金丝猴 */
    K.contactShadow(g, 318, 529, 24, 12, 0.23);
    A.create('tiger', g, 315, 531, { ry: -0.38, s: 0.91 });
    A.create('tiger', g, 307, 412, { ry: 0.82, s: 0.72, y: 52.0 });
    A.create('lion', g, 381, 514, { ry: 0.25, s: 0.68 });
    A.create('monkey', g, 531, 532, { ry: 0.1, s: 0.66, y: 34.7 });
    A.create('monkey', g, 542, 509, { ry: -0.5, s: 0.62, y: 20.1 });
    A.create('monkey', g, 492, 511, { ry: 0.8, s: 0.58, y: 16.7 });
    A.create('monkey', g, 567, 546, { ry: -1.6, s: 0.6, y: 0.3 });

    /* 人员与入口空间 */
    A.person(g, 446, 399, { ry: 0.4, tone: 1 }); A.person(g, 478, 402, { ry: -0.5, tone: 3 }); A.person(g, 502, 401, { ry: 2.3, tone: 5, child: true, bag: true });
    A.person(g, 523, 425, { ry: 1.1, tone: 2 }); A.person(g, 437, 426, { ry: -0.6, tone: 6 });

    /* 克制而自然的配植：场馆边界与入口广场，不遮挡立面 */
    K.shrub(g, 382, 405, 0.75, rnd, M, [0x536b50, 0x617b57, 0x70875c]); K.shrub(g, 563, 404, 0.85, rnd, M); K.shrub(g, 585, 449, 0.7, rnd, M);
    K.shrub(g, 286, 410, 0.7, rnd, M); K.shrub(g, 366, 314, 0.75, rnd, M);
    K.flowers(g, 382, 401, 25, 8, 20, rnd, M, [0xe2d5c0, 0xd1b08d, 0xbd8f86]);
    K.flowers(g, 567, 402, 18, 7, 14, rnd, M, [0xe3d8c5, 0xdbbb8e]);
    K.broadleaf(g, 268, 304, 0.86, rnd, M, { density: 24, palette: [0x486049, 0x567154, 0x65805b, 0x4f6a4d] });
    K.conifer(g, 300, 268, 0.86, rnd, M);
    K.conifer(g, 598, 277, 0.92, rnd, M);
    K.broadleaf(g, 588, 600, 0.81, rnd, M, { density: 24 });
    K.broadleaf(g, 254, 560, 0.76, rnd, M, { density: 22, palette: [0x59624e, 0x6d7557, 0x7e805d, 0x656f52] });
    K.conifer(g, 432, 256, 0.72, rnd, M);
    K.acacia(g, 450, 609, 0.64, rnd, M, { palette: [0x9a794f, 0xab8658, 0xb89463, 0x8a6b47] });
    return g;
  }

  /* =====================================================================
   * 02 熊猫珍稀区 · 云竹环院
   * 设计：大尺度 C 形环抱式竹院 + 双曲面绿化屋面 + 中心竹石内庭 + 小熊猫栈道
   * ===================================================================== */
  function buildPanda(parent, M) {
    var g = new T.Group(); g.userData.M = M; parent.add(g);
    var rnd = K.rng(4202), cx = 1040, cz = 780;
    var a0 = PI * 185 / 180, a1 = PI * 355 / 180;
    K.groundPatch(g, cx, cz + 8, 112, 114, 0x99a27c, 0.6, 0);
    plaza(g, M, cx, 891, 176, 30, M.roadMain, 13, 0.2);
    plaza(g, M, cx, 850, 82, 74, M.roadSecondary, 9, 0.18);
    K.extrude(g, sector(cx, cz, 51, 104, a0 - 0.05, a1 + 0.05, 30), 0.35, [M.stoneWarm, M.curb], 0.1, { bevel: 0.5, cast: false });
    K.contactShadow(g, cx + 2, cz - 5, 118, 106, 0.34);

    /* 环院建筑：三层构造带（石材基座 / 环幕玻璃 / 木吊顶）+ 绿化环屋面 */
    K.extrude(g, sector(cx, cz, 56, 93, a0, a1, 30), 2.9, [M.stoneWarm, M.stoneWarm], 0.35, { bevel: 0.35 });
    K.extrude(g, sector(cx, cz, 55.5, 93.5, a0, a1, 30), 0.55, [M.woodWarm, M.woodWarm], 3.2, { cast: false });
    /* 外侧玻璃幕墙：分段弦板形成弧面 */
    var panels = 24, dA = (a1 - a0) / panels;
    for (var i = 0; i < panels; i++) {
      var am = a0 + dA * (i + 0.5), chord = 2 * 93 * Math.sin(dA / 2) + 0.35, ry = -PI / 2 - am;
      var x = cx + Math.cos(am) * 93, z = cz + Math.sin(am) * 93;
      K.box(g, chord, 19.4, 0.45, M.glassDark, x, 3.7, z, { ry: ry, cast: false, receive: false });
      K.box(g, 1.1, 20.6, 1.25, M.bronze, cx + Math.cos(a0 + i * dA) * 93, 3.5, cz + Math.sin(a0 + i * dA) * 93, { ry: ry });
      /* 每跨的分格竖梃 */
      var midA = a0 + dA * (i + 0.25), midA2 = a0 + dA * (i + 0.75);
      [midA, midA2].forEach(function (ma) { K.box(g, 0.55, 19.3, 0.9, M.bronze, cx + Math.cos(ma) * 93.25, 3.8, cz + Math.sin(ma) * 93.25, { ry: -PI / 2 - ma, cast: false }); });
    }
    K.box(g, 0.55, 19.3, 0.95, M.bronze, cx + Math.cos(a1) * 93, 3.5, cz + Math.sin(a1) * 93, { ry: -PI / 2 - a1 });
    /* 两道横向遮阳带 */
    [10.4, 17.6].forEach(function (yy) {
      for (var t = 0; t < panels; t++) {
        var aa = a0 + dA * (t + 0.5), ch = 2 * 93.6 * Math.sin(dA / 2) + 0.1;
        K.box(g, ch, 0.85, 1.05, M.bronze, cx + Math.cos(aa) * 93.6, yy, cz + Math.sin(aa) * 93.6, { ry: -PI / 2 - aa, cast: false });
      }
    });
    /* 内侧玻璃廊：面向竹院 */
    for (var j = 0; j < 18; j++) {
      var bm = a0 + (a1 - a0) * (j + 0.5) / 18, ch2 = 2 * 56 * Math.sin((a1 - a0) / 18 / 2) + 0.25;
      K.box(g, ch2, 18.0, 0.4, M.glass, cx + Math.cos(bm) * 56, 3.8, cz + Math.sin(bm) * 56, { ry: -PI / 2 - bm, cast: false, receive: false });
      K.box(g, 0.8, 19, 0.95, M.bronze, cx + Math.cos(a0 + (a1 - a0) * j / 18) * 56, 3.6, cz + Math.sin(a0 + (a1 - a0) * j / 18) * 56, { ry: -PI / 2 - bm });
    }
    /* 室内木地板暖色与顶部木格栅，透过玻璃可见 */
    K.extrude(g, sector(cx, cz, 57, 91, a0, a1, 24), 0.28, [M.windowWarm, M.woodWarm], 3.6, { cast: false });
    for (var lv = 0; lv < 22; lv++) {
      var la = a0 + (a1 - a0) * (lv + 0.5) / 22;
      K.box(g, 28, 0.38, 0.6, M.woodWarm, cx + Math.cos(la) * 74, 20.0, cz + Math.sin(la) * 74, { ry: -PI / 2 - la, cast: false });
    }
    /* 两端石材端墙 */
    [a0, a1].forEach(function (an, idx) {
      var midR = 74.2, ex = cx + Math.cos(an) * midR, ez = cz + Math.sin(an) * midR;
      K.box(g, 33.5, 21.0, 5.5, M.stoneWarm, ex, 3.3, ez, { ry: -an });
      K.box(g, 10, 12.5, 6.0, M.windowDark, ex, 7.5, ez, { ry: -an, cast: false });
      K.box(g, 15.0, 1.2, 6.6, M.bronze, ex, 22.8, ez, { ry: -an, cast: false });
    });

    /* 木色悬挑檐口 + 绿化屋面 */
    K.extrude(g, sector(cx, cz, 50, 99.5, a0 - 0.028, a1 + 0.028, 34), 2.25, [M.woodWarm, M.woodWarm], 23.5, { cast: true });
    K.extrude(g, sector(cx, cz, 49, 101, a0 - 0.045, a1 + 0.045, 36), 3.7, [M.roofGreen, M.concreteWarm], 25.7, { bevel: 0.8, bevelSegments: 2 });
    K.extrude(g, sector(cx, cz, 97.2, 101.5, a0 - 0.047, a1 + 0.047, 40), 1.05, [M.concreteWarm, M.concreteWarm], 29.3, { cast: false });
    K.extrude(g, sector(cx, cz, 48.2, 51.6, a0 - 0.05, a1 + 0.05, 30), 1.0, [M.concreteWarm, M.concreteWarm], 29.3, { cast: false });
    /* 屋面天窗、光伏与设备 */
    [225, 270, 315].forEach(function (deg) {
      var an = deg * PI / 180, x = cx + Math.cos(an) * 75, z = cz + Math.sin(an) * 75;
      K.box(g, 15, 1.8, 10, M.bronze, x, 29.5, z, { ry: -an - PI / 2 });
      K.box(g, 12.6, 1.1, 7.8, M.glassDark, x, 31.3, z, { ry: -an - PI / 2, rx: 0.16, cast: false });
    });
    for (var sr = 0; sr < 4; sr++) K.box(g, 6.4, 0.35, 12.0, M.windowDark, cx + 61 + sr * 7.8, 31.2, cz - 31, { ry: -PI / 4 });
    K.cyl(g, 1.2, 1.5, 8, 10, M.bronze, cx + 22, 29.4, cz - 93, {}); K.cyl(g, 2.6, 5.2, 3.0, 14, M.metal, cx + 22, 37.0, cz - 93, {});
    /* 环院向西侧伸出的落客雨棚 */
    K.box(g, 26, 1.2, 12, M.copper, cx - 101, 15.5, cz - 9, { ry: 0.2 });
    K.cyl(g, 0.9, 1.2, 13.5, 8, M.bronze, cx - 111, 0.4, cz - 12, {});

    /* 竹院内部：竹、石、溪池与木栈道 */
    K.shapePlane(g, K.ellipsePoints(cx, cz + 5, 53, 53, 32), M.grass, 0.16, null, {})
    K.shapePlane(g, K.ellipsePoints(cx + 1, cz + 27, 30, 21, 24, 0.08, 0.07), M.sand, 0.26, null, {});
    K.shapePlane(g, K.ellipsePoints(cx + 8, cz + 26, 18.5, 11.5, 24, 0.12, 0.06), K.addWaterMaterial(M, 0x477676, 0.86), 0.34, null, {});
    K.rock(g, cx - 29, cz - 9, 20, 17, 15, 201, M, { moss: 2 });
    K.rock(g, cx + 30, cz - 8, 22, 16, 16, 205, M, { moss: 2 });
    K.rock(g, cx + 33, cz + 12, 13, 10, 11, 211, M, { moss: 1 });
    K.rock(g, cx - 34, cz + 25, 12, 8, 10, 213, M, { moss: 1 });
    /* 溪上汀步 */
    for (var sp = 0; sp < 7; sp++) K.box(g, 8.5, 1.1, 5.6, M.stoneWarm, cx - 21 + sp * 7.2, 0.28, cz + 16 + Math.sin(sp * 0.8) * 4.2, { ry: 0.15 });
    /* 弧形木平台 */
    K.extrude(g, sector(cx, cz, 44, 52, PI * 310 / 180, PI * 350 / 180, 12), 0.8, [M.woodDark, M.woodDark], 0.5, { bevel: 0.2 });
    for (var bp = 0; bp < 8; bp++) { var ba = PI * 318 / 180 + bp * 0.11; K.cyl(g, 0.65, 0.85, 22, 6, M.woodDark, cx + Math.cos(ba) * 45, 0.4, cz + Math.sin(ba) * 44, {}); }

    /* 小熊猫空中栈道：贴着东侧外廊向景观一侧延伸 */
    var wp = [[cx + 100, cz - 49], [cx + 105, cz - 10], [cx + 102, cz + 26], [cx + 88, cz + 55], [cx + 66, cz + 67]];
    K.ribbon(g, wp, 8.0, M.woodWarm, 10.2, { closed: false, tile: 20, segments: 48 });
    K.ribbon(g, wp, 9.2, M.woodDark, 9.8, { closed: false, tile: 20, segments: 48 });
    wp.forEach(function (q, idx) { if (idx < 4) K.cyl(g, 0.75, 0.95, 12, 7, M.woodDark, q[0] + 3.2, 0.25, q[1], {}); });
    boardwalkRail(g, M, wp.map(function (q) { return [q[0] + 4.0, q[1]]; }), 10.35, 5.2);
    A.create('redPanda', g, cx + 85, cz + 39, { ry: -0.7, s: 0.82, y: 10.9 });

    /* 动物：大熊猫在竹院，不遮挡建筑主体 */
    A.create('panda', g, cx - 12, cz + 8, { ry: -0.4, s: 0.82, sitting: true, bamboo: true });
    A.create('panda', g, cx + 22, cz - 4, { ry: 2.2, s: 0.76 });
    A.create('panda', g, cx - 26, cz + 33, { ry: 1.3, s: 0.56, sitting: true, y: 0.5 });

    /* 植被：竹丛和极少量乔木，突出环院与竹石内庭 */
    K.bambooClump(g, cx - 26, cz - 25, 0.86, rnd, M, { culms: 10 });
    K.bambooClump(g, cx + 25, cz + 30, 0.82, rnd, M, { culms: 9 });
    K.bambooClump(g, cx - 36, cz + 7, 0.74, rnd, M, { culms: 8 });
    K.bambooClump(g, cx + 59, cz - 58, 0.86, rnd, M, { culms: 9 });
    K.bambooClump(g, cx - 92, cz - 65, 0.8, rnd, M, { culms: 8 });
    K.bambooClump(g, cx + 43, cz + 58, 0.74, rnd, M, { culms: 8 });
    K.broadleaf(g, cx - 86, cz + 55, 0.74, rnd, M, { density: 22, palette: [0x536d52, 0x607b59, 0x738961, 0x49654d] });
    K.broadleaf(g, cx + 74, cz + 77, 0.65, rnd, M, { density: 22, palette: [0x5a7254, 0x6c825d, 0x7d8f69] });
    K.shrub(g, cx - 35, cz + 52, 0.65, rnd, M); K.shrub(g, cx + 45, cz + 16, 0.6, rnd, M); K.shrub(g, cx - 56, cz + 18, 0.65, rnd, M);
    K.flowers(g, cx + 38, cz + 42, 20, 10, 24, rnd, M, [0xe7d8c5, 0xd9a5a1, 0xe6c984, 0xf0e8d8, 0xba9dbb]);
    K.flowers(g, cx - 47, cz + 44, 16, 7, 16, rnd, M, [0xe1d3c0, 0xd1b18d, 0xe5c274]);
    K.lilyPads(g, cx + 12, cz + 27, 17, 9, 15, rnd, M);

    /* 入口广场及游人 */
    A.person(g, cx - 35, 886, { ry: 0.2, tone: 2 }); A.person(g, cx - 14, 898, { ry: 1.8, tone: 4, child: true }); A.person(g, cx - 3, 898, { ry: -0.2, tone: 0 });
    A.person(g, cx + 26, 886, { ry: 2.6, tone: 5 }); A.person(g, cx + 8, cz + 51, { ry: 0.4, tone: 7 }); A.person(g, cx - 10, cz + 43, { ry: -1.2, tone: 3, bag: true });
    K.sign(g, '云竹环院', 'CLOUD BAMBOO COURTYARD · PANDA HOUSE', 62, 15.5, cx - 66, 30.0, cz - 28, { titleSize: 88, bg: 'rgba(33,41,35,.93)', border: 'rgba(209,185,140,.65)' });
    /* 标识的支撑件 */
    K.box(g, 1.2, 10, 1.2, M.bronze, cx - 92, 26.8, cz - 28.2); K.box(g, 1.2, 10, 1.2, M.bronze, cx - 40, 26.8, cz - 28.2);
    return g;
  }

  window.ZooBuildings = { _helpers: { arc: arc, sector: sector, plaza: plaza, curtain: curtain, fins: fins, glassFence: glassFence, boardwalkRail: boardwalkRail, palmInside: palmInside }, _partial: { primates: buildPrimates, panda: buildPanda } };

  /* 后续场馆构建函数在文件末尾补充，并统一注册到 window.ZooBuildings */
})();
