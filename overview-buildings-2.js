/* 大层总览专用 · 场馆建筑（二）：水景湖、草食动物区 */
(function () {
  'use strict';
  var T = window.THREE, K = window.ZooKit, A = window.ZooAnimals, B = window.ZooBuildings;
  if (!T || !K || !A || !B) return;
  var PI = Math.PI, TAU = PI * 2, H = B._helpers;
  var plaza = H.plaza, curtain = H.curtain, glassFence = H.glassFence, boardwalkRail = H.boardwalkRail;

  /* =====================================================================
   * 03 水景湖 · 水景湖
   * 连续起伏的金属海浪屋面 + 整面观景玻璃水箱 + 室外潮池与跨水木栈桥
   * ===================================================================== */
  function buildAquatic(parent, M) {
    var g = new T.Group(); g.userData.M = M; parent.add(g);
    var rnd = K.rng(5303);
    K.groundPatch(g, 778, 832, 110, 86, 0x8fa29a, 0.36, 0);
    plaza(g, M, 778, 895, 186, 16, M.roadMain, 7, 0.18);
    K.contactShadow(g, 778, 739, 104, 72, 0.35);

    /* 建筑基座与石质后墙 */
    K.box(g, 186, 1.3, 112, M.concreteWarm, 778, 0.3, 734);
    K.box(g, 178, 10.5, 8, M.stoneWarm, 778, 0.5, 694);
    K.box(g, 178, 26, 7, M.stoneDark, 778, 11, 694);
    K.box(g, 176, 1.6, 14, M.concreteWarm, 778, 36.4, 695);
    K.box(g, 154, 0.6, 88, M.dark, 778, 1.35, 739);
    /* 水箱背景与室内灯带 */
    K.box(g, 136, 27.5, 1.0, M.tankWater, 778, 4.6, 761, { cast: false });
    K.box(g, 116, 0.4, 1.4, M.lamp, 778, 31.8, 764.5, { cast: false });
    [708, 742, 778, 814, 848].forEach(function (lx) { K.box(g, 0.45, 0.4, 1.4, M.lamp, lx, 31.2, 765, { cast: false }); });
    for (var b = 0; b < 8; b++) {
      var bx = 718 + b * 16.5, bz = 765.0;
      K.box(g, 0.25, 22, 0.25, M.metal, bx, 5, bz, { cast: false });
      K.beam(g, [bx, 29.6 + (b % 2) * 1.1, 765], [bx, 33.5 - (b % 2) * 0.6, 765], 0.14, M.metal, { seg: 4, cast: false });
    }
    /* 主玻璃立面 */
    curtain(g, M, 778, 2.0, 786.2, 140, 32.0, 0, { mat: M.glassClear, bays: 8, rows: 4, frame: M.bronze, frameW: 1.15, frameD: 1.5, transom: 1.1 });
    K.box(g, 13, 10.5, 94, M.stoneWarm, 704, 0.5, 739);
    K.box(g, 13, 10.5, 94, M.stoneWarm, 852, 0.5, 739);
    curtain(g, M, 707, 10.5, 739, 90, 23.5, PI / 2, { mat: M.glassClear, bays: 5, rows: 2, frame: M.bronze, frameW: 1.0 });
    curtain(g, M, 851, 10.5, 739, 90, 23.5, -PI / 2, { mat: M.glassClear, bays: 5, rows: 2, frame: M.bronze, frameW: 1.0 });
    H.fins(g, M, 778, 3, 788.6, 132, 30, 17, 0, M.bronze, 2.2, 0.7);

    /* 铜色主入口门廊，对应跨水栈桥 */
    K.box(g, 4.6, 13.5, 9, M.bronze, 757, 0.3, 790); K.box(g, 4.6, 13.5, 9, M.bronze, 799, 0.3, 790);
    K.box(g, 47, 2.2, 15, M.copper, 778, 13.6, 793.2);
    K.box(g, 34, 11.2, 0.8, M.glassDark, 778, 0.3, 789.3, { cast: false });
    K.box(g, 0.75, 11.2, 1.0, M.bronze, 778, 0.3, 790.0, { cast: false });
    K.box(g, 9, 0.3, 1.6, M.lamp, 769, 12.8, 797, { cast: false }); K.box(g, 9, 0.3, 1.6, M.lamp, 787, 12.8, 797, { cast: false });

    /* 连续波浪屋面：正弦曲线截面沿 x 方向挤出 */
    function waveTop(z) { return 39 + 6.0 * Math.cos((z - 740) * 0.08) + 2.8 * Math.sin((z - 740) * 0.17); }
    var zFront = 793.5, zBack = 682.5, xStart = 691, roofWidth = 174;
    (function () {
      var sh = new T.Shape(), n = 26, i, z;
      z = zFront; sh.moveTo(-z, waveTop(z) - 4.4);
      for (i = 0; i <= n; i++) { z = zFront + (zBack - zFront) * i / n; sh.lineTo(-z, waveTop(z) - 4.4); }
      sh.lineTo(-zBack, waveTop(zBack));
      for (i = n; i >= 0; i--) { z = zFront + (zBack - zFront) * i / n; sh.lineTo(-z, waveTop(z)); }
      sh.closePath();
      var geo = new T.ExtrudeGeometry(sh, { depth: roofWidth, curveSegments: 8, bevelEnabled: true, bevelSegments: 2, bevelSize: 0.8, bevelThickness: 0.8 });
      geo.rotateY(PI / 2);
      var roofG = new T.Group(); g.add(roofG); roofG.position.set(xStart, 0, 0);
      K.mesh(roofG, geo, [M.copper, M.whiteMetal], 0, 0, 0, {});
      for (z = 686; z <= 792; z += 8.2) K.box(g, roofWidth + 3.0, 0.52, 0.72, M.bronze, 778, waveTop(z) + 0.3, z, { cast: false });
      [712, 742, 778, 814, 846].forEach(function (xx) {
        for (z = 686; z < 792; z += 8.2) {
          var z2 = Math.min(792, z + 8.2);
          K.beam(g, [xx, waveTop(z) + 0.55, z], [xx, waveTop(z2) + 0.55, z2], 0.27, M.metalLight, { seg: 5, cast: false });
        }
      });
      K.beam(g, [xStart, waveTop(zFront) - 0.2, zFront], [xStart + roofWidth, waveTop(zFront) - 0.2, zFront], 0.72, M.copper, { seg: 7 });
      K.beam(g, [xStart, waveTop(zBack) - 0.2, zBack], [xStart + roofWidth, waveTop(zBack) - 0.2, zBack], 0.72, M.copper, { seg: 7 });
    })();
    /* 屋顶标识及支架 */
    K.box(g, 76, 11.8, 2.2, M.copper, 778, 37.2, 793.1);
    K.sign(g, '水景湖', 'WATERBIRD LAKE', 74, 11.0, 778, 37.6, 794.5, { titleSize: 88, bg: 'rgba(38,43,40,.94)', border: 'rgba(214,190,146,.64)' });
    K.box(g, 1.3, 6.0, 1.3, M.bronze, 744, 33.0, 793.2); K.box(g, 1.3, 6.0, 1.3, M.bronze, 812, 33.0, 793.2);

    /* 潮池：石材池岸、蓝绿水体与跨水栈桥 */
    var bank = K.roundedRectPoints(778, 838, 208, 104, 35, 7);
    var waterShape = K.roundedRectPoints(778, 838, 194, 90, 30, 7);
    K.shapePlane(g, bank, M.stoneWarm, 0.2, null, { cast: false });
    K.shapePlane(g, K.scalePoints(bank, 778, 838, 0.965), M.stoneDark, 0.215, null, { cast: false });
    K.shapePlane(g, waterShape, K.addWaterMaterial(M, 0x3d7f88, 0.82), 0.3, null, { cast: false });
    K.box(g, 43, 0.75, 119, M.woodDark, 778, 0.28, 842);
    K.box(g, 49, 0.36, 119, M.woodWarm, 778, 1.0, 842, { cast: false });
    glassFence(g, M, [[755.5, 790], [755.5, 897]], 0.3, 8.2, M.glass);
    glassFence(g, M, [[800.5, 790], [800.5, 897]], 0.3, 8.2, M.glass);
    K.contactShadow(g, 778, 841, 25, 59, 0.23);

    /* 池岸石组、湿地植物与水鸟 */
    [[683, 826, 12, 8, 10], [692, 870, 11, 7, 9], [871, 822, 10, 7, 11], [861, 874, 13, 8, 12], [874, 855, 8, 5, 8]].forEach(function (q, i) { K.rock(g, q[0], q[1], q[2], q[3], q[4], 300 + i, M, { moss: i % 2 }); });
    var edgePts = []; for (var e = 0; e < 26; e++) { var ea = e / 26 * TAU; edgePts.push([778 + Math.cos(ea) * 99, 838 + Math.sin(ea) * 44]); }
    K.reeds(g, edgePts, 92, rnd, M, { minH: 11, maxH: 22, colors: [0x7f8d60, 0x989a6e, 0x6e8057, 0xb2a274] });
    [['flamingo',710,838,.81,.5],['flamingo',722,847,.77,2.5],['egret',732,811,.88,1.2],
     ['egret',745,825,.83,2.3],['swan',830,850,1.1,.22],['swan',848,860,.96,3.4],
     ['pelican',835,814,.89,.3],['pelican',850,827,1,2.9]].forEach(([id,x,z,s,ry])=>{
      A.create(id,g,x,z,{s,ry,y:id==='swan'?-1.9:id==='pelican'?-.7:.33});
    });
    /* 池岸绿化与外围乔木 */
    K.willow(g, 665, 875, 0.8, rnd, M); K.willow(g, 887, 873, 0.78, rnd, M); K.willow(g, 664, 799, 0.72, rnd, M);
    K.conifer(g, 668, 705, 0.82, rnd, M); K.conifer(g, 888, 700, 0.78, rnd, M);
    K.broadleaf(g, 659, 902, 0.65, rnd, M, { density: 20, palette: [0x586b55, 0x6b7e5d, 0x7c8e67] });
    K.shrub(g, 688, 793, 0.64, rnd, M); K.shrub(g, 870, 799, 0.62, rnd, M); K.shrub(g, 690, 896, 0.72, rnd, M); K.shrub(g, 870, 894, 0.7, rnd, M);
    K.flowers(g, 689, 790, 16, 7, 16, rnd, M, [0xe3d5c0, 0xd3b98d, 0xc18e85]); K.flowers(g, 865, 790, 16, 7, 16, rnd, M, [0xe7dcc8, 0xd8b1a4]);
    A.person(g, 767, 891, { ry: 0.2, tone: 1 }); A.person(g, 789, 891, { ry: 2.8, tone: 4, child: true }); A.person(g, 778, 844, { ry: -0.2, tone: 5, bag: true }); A.person(g, 778, 810, { ry: 3.0, tone: 0 });
    return g;
  }

  /* =====================================================================
   * 04 草食动物区 · 金穗原野
   * 开放草原与自然围栏为主体 + 折叠金属屋面兽舍 + 轻质观景塔
   * ===================================================================== */
  function buildHerbivore(parent, M) {
    var g = new T.Group(); g.userData.M = M; parent.add(g);
    var rnd = K.rng(6404);
    K.groundPatch(g, 458, 826, 143, 74, 0xc8b480, 0.68, 0.05);
    K.groundPatch(g, 393, 867, 41, 21, 0xc7b38e, 0.7, -0.2);
    K.groundPatch(g, 508, 835, 56, 22, 0xcab68d, 0.52, 0.2);
    K.groundPatch(g, 507, 797, 38, 16, 0xb1ad7f, 0.44, -0.1);
    plaza(g, M, 398, 739, 180, 33, M.woodDark, 7, 0.22);
    plaza(g, M, 520, 718, 46, 96, M.roadSecondary, 8, 0.14);
    K.contactShadow(g, 391, 716, 108, 52, 0.31);
    K.contactShadow(g, 520, 703, 23, 20, 0.2);

    /* 草原兽舍：长向石墙 + 通透玻璃 + 四段折叠屋面 */
    K.box(g, 186, 1.1, 76, M.stone, 391, 0.3, 707);
    K.box(g, 22, 24, 42, M.stoneWarm, 316, 1.3, 707);
    K.box(g, 40, 15, 38, M.windowWarm, 351, 3.0, 708);
    K.box(g, 98, 14, 38, M.windowWarm, 418, 3.0, 707);
    K.box(g, 160, 0.8, 52, M.woodWarm, 391, 17.2, 710);
    curtain(g, M, 372, 3.2, 736.2, 80, 13.8, 0, { mat: M.glassDark, bays: 6, rows: 2, frame: M.bronze, backdrop: M.windowWarm, frameW: 0.9 });
    curtain(g, M, 430, 3.2, 729, 42, 13.8, 0, { mat: M.glass, bays: 4, rows: 1, frame: M.bronze, backdrop: M.windowWarm, frameW: 0.85 });
    K.box(g, 6, 17, 42, M.stoneWarm, 458, 0.5, 711);
    K.box(g, 5, 15, 44, M.woodDark, 309, 0.4, 708);
    var segW = 45;
    for (var rf = 0; rf < 4; rf++) {
      var rx = 306 + segW * (rf + 0.5), rz = 0.17 * (rf % 2 ? 1 : -1);
      K.box(g, segW + 3, 1.8, 79, rf % 2 ? M.whiteMetal : M.concreteWarm, rx, 23.2 + (rf % 2 ? 2.0 : 0), 708, { rz: rz });
      K.beam(g, [rx - segW / 2, 23.4 + (rf % 2 ? 0 : 0), 748.5], [rx + segW / 2, 23.4 + (rf % 2 ? 4.0 : 0), 748.5], 0.42, M.bronze, { seg: 6 });
    }
    K.box(g, 180, 0.85, 3.0, M.woodWarm, 391, 22.5, 750.5);
    [316, 350, 384, 418, 452, 478].forEach(function (px) {
      K.cyl(g, 1.35, 1.8, 22.5, 8, M.woodDark, px, 0.35, 744.5, {});
      K.beam(g, [px, 21.5, 744.5], [px, 25.0, 737], 0.45, M.woodDark, { seg: 5 });
    });
    K.box(g, 182, 0.7, 20, M.woodWarm, 392, 0.95, 744);
    glassFence(g, M, [[303, 753], [481, 753]], 1.3, 8.8, M.glass);
    K.box(g, 5.4, 35, 10, M.stoneDark, 322, 22.8, 706);
    K.box(g, 7.0, 1.8, 12, M.bronze, 322, 57.8, 706);
    /* 林间观景塔 */
    var tx = 521, tz = 703;
    [[-10, -10], [10, -10], [-10, 10], [10, 10]].forEach(function (q) { K.box(g, 4.2, 62, 4.2, M.concreteWarm, tx + q[0], 0.35, tz + q[1]); });
    K.box(g, 30, 2.4, 30, M.woodDark, tx, 29, tz); K.box(g, 28, 2.4, 28, M.woodDark, tx, 49, tz);
    K.box(g, 31, 2.8, 31, M.woodDark, tx, 62, tz);
    K.box(g, 22, 11.5, 22, M.windowWarm, tx, 65, tz);
    curtain(g, M, tx, 65, tz + 11.1, 22, 11.5, 0, { mat: M.glassDark, bays: 3, rows: 1, frame: M.bronze, backdrop: M.windowWarm, frameW: 0.9 });
    curtain(g, M, tx + 11.1, 65, tz, 22, 11.5, PI / 2, { mat: M.glass, bays: 3, rows: 1, frame: M.bronze, backdrop: M.windowWarm, frameW: 0.85 });
    K.box(g, 34, 2.8, 35, M.roofGreen, tx, 77.2, tz);
    K.box(g, 36, 0.8, 2.2, M.bronze, tx, 80.0, tz + 16.5); K.box(g, 36, 0.8, 2.2, M.bronze, tx, 80.0, tz - 16.5);
    for (var ts = 0; ts < 14; ts++) { var ty = 3.0 + ts * 4.25; K.box(g, 17, 0.6, 3.2, M.woodDark, tx - 10.8, ty, tz - 11 + (ts % 2 ? 9 : -9), { ry: 0.45 }); }
    glassFence(g, M, [[tx - 15, tz + 15], [tx + 15, tz + 15]], 64.7, 7.5, M.glass);

    /* 自然围栏：深色木桩 + 两道横杆，低矮而不遮挡草原 */
    var fencePts = [[318, 893], [338, 880], [322, 842], [322, 781], [346, 748], [388, 744], [478, 746], [492, 781], [492, 864], [510, 889], [558, 896], [591, 875], [596, 817], [581, 769], [552, 749]];
    boardwalkRail(g, M, fencePts, 0.35, 7.8, { mat: M.woodDark, postMat: M.woodDark });
    K.box(g, 3.6, 15, 3.6, M.woodDark, 494, 0.35, 894); K.box(g, 3.6, 15, 3.6, M.woodDark, 513, 0.35, 894);
    K.box(g, 25, 2.0, 3.0, M.woodDark, 503.5, 14.2, 894);
    boardwalkRail(g, M, [[338, 895], [480, 895]], 0.35, 7.4, { mat: M.woodDark, postMat: M.woodDark });

    /* 水坑与泥浴区 */
    var wh = K.ellipsePoints(558, 853, 30, 17, 20, 0.12, 0.08);
    K.shapePlane(g, K.scalePoints(wh, 558, 853, 1.12), M.sand, 0.2, null, { cast: false });
    K.shapePlane(g, K.scalePoints(wh, 558, 853, 0.94), K.addWaterMaterial(M, 0x64827b, 0.8), 0.3, null, { cast: false });
    for (var wr = 0; wr < 6; wr++) { var wa = wr * 1.05; K.rock(g, 558 + Math.cos(wa) * 31, 853 + Math.sin(wa) * 18, 7, 5, 7, 700 + wr, M, { moss: wr % 2 }); }
    K.reeds(g, [[531, 852], [585, 854], [557, 836], [557, 870]], 26, rnd, M, { minH: 10, maxH: 19, colors: [0xa5a16c, 0x8e9462, 0xbcae7c] });

    /* 动物群 */
    A.create('giraffe', g, 535, 790, { ry: -0.35, s: 0.95 });
    A.create('giraffe', g, 501, 820, { ry: 0.8, s: 0.84 });
    A.create('elephant', g, 427, 846, { ry: 0.25, s: 0.92 });
    A.create('elephant', g, 384, 858, { ry: 0.7, s: 0.92, calf: true });
    A.create('zebra', g, 485, 776, { ry: 2.2, s: 0.85 });
    A.create('zebra', g, 462, 884, { ry: -0.6, s: 0.8 });
    A.create('zebra', g, 541, 878, { ry: 3.6, s: 0.82 });
    A.create('rhino', g, 366, 809, { ry: 0.15, s: 0.72 });
    [[396, 826, 0.8], [411, 830, 0.68], [388, 836, 0.55]].forEach(function (h, i) { K.cyl(g, 5.8 * h[2], 6.8 * h[2], 10, 12, M.sand, h[0], 0.35, h[1], { rz: PI / 2, ry: i * 0.5 }); });
    K.box(g, 2.2, 10, 2.2, M.woodDark, 439, 0.35, 791); K.box(g, 2.2, 10, 2.2, M.woodDark, 455, 0.35, 791); K.box(g, 20, 2.0, 2.6, M.woodDark, 447, 9.6, 791); K.box(g, 18, 4, 2.2, M.sand, 447, 7.0, 791);

    /* 克制的金合欢与外围配植 */
    K.acacia(g, 334, 772, 0.82, rnd, M, { palette: [0x778657, 0x889460, 0x9aa06c, 0x6b7d50] });
    K.acacia(g, 586, 769, 0.8, rnd, M, { palette: [0x768657, 0x87935f, 0x979e69, 0x6e7e51] });
    K.acacia(g, 398, 889, 0.62, rnd, M, { palette: [0x7e8a5b, 0x959968, 0x878e5c] });
    K.broadleaf(g, 298, 861, 0.66, rnd, M, { density: 20, palette: [0x566d50, 0x687c59, 0x798a60] });
    K.conifer(g, 603, 706, 0.72, rnd, M);
    K.shrub(g, 304, 790, 0.62, rnd, M, [0x6a7958, 0x7c865f, 0x8b9066]); K.shrub(g, 486, 745, 0.55, rnd, M, [0x667654, 0x7b845a]);
    K.flowers(g, 308, 753, 16, 6, 14, rnd, M, [0xd8c6a2, 0xd7b782, 0xbc9b72]); K.flowers(g, 469, 760, 12, 5, 12, rnd, M, [0xdecfb1, 0xccb28a]);
    A.person(g, 352, 749, { ry: 0.2, tone: 1 }); A.person(g, 407, 749, { ry: 2.6, tone: 5, child: true }); A.person(g, 434, 749, { ry: -0.4, tone: 6 });
    A.person(g, 504, 896, { ry: 0.1, tone: 3 }); A.person(g, 524, 708, { ry: 1.4, tone: 4 }); A.person(g, 520, 684, { ry: 0.3, tone: 0, bag: true });
    K.sign(g, '金穗原野', 'GOLDEN SAVANNA · HERBIVORE MEADOW', 86, 15, 392, 27.0, 751.5, { titleSize: 88, bg: 'rgba(37,40,33,.92)', border: 'rgba(210,183,137,.65)' });
    K.box(g, 1.1, 8.0, 1.1, M.bronze, 355, 24.0, 751.9); K.box(g, 1.1, 8.0, 1.1, M.bronze, 430, 24.0, 751.9);
    return g;
  }

  B.aquatic = buildAquatic;
  B.herbivore = buildHerbivore;
  B._partial.aquatic = buildAquatic;
  B._partial.herbivore = buildHerbivore;
})();
