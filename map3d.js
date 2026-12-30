/* 重庆动物园智能游览平台 · 3D 斜视沙盘
 * 依赖本地 vendor/three.min.js（r128）。
 * 用 Canvas 生成导览底图纹理，再在 Three.js 场景中搭建地块、园路、桃花溪与重点场馆模型；
 * 对外提供：init / projectPoint / toggleView / resetView / isTopView。
 */
(function () {
  'use strict';

  var T = window.THREE;
  var api = {
    init: function () {},
    ready: function () { return false; },
    projectPoint: function () { return { x: 0, y: 0, visible: false }; },
    toggleView: function () { return false; },
    resetView: function () {},
    isTopView: function () { return false; }
  };
  if (!T) {
    window.ZooMap3D = api;
    return;
  }

  var renderer, scene, camera, canvas, opts = {}, view = { w: 900, h: 620 };
  var target = new T.Vector3(0, 14, 14);
  var DEF = { yaw: 0.14, elev: 0.72, dist: 1230 };
  var TOP = { yaw: 0, elev: 1.39, dist: 1450 };
  var cam = { yaw: DEF.yaw, elev: DEF.elev, dist: DEF.dist };
  var camTween = null, topMode = false, ready = false;
  var birds = [], fish = [], pandaHeads = [], swans = [], crocs = [], mists = [], craneFliers = [];
  var tmpV = new T.Vector3();

  /* ---------------- 基础工具 ---------------- */
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function P(d) { return new Path2D(d); }
  function stdMat(color, o) {
    return new T.MeshStandardMaterial(Object.assign({ color: color, roughness: 0.82, metalness: 0 }, o || {}));
  }
  function add(parent, geo, color, x, y, z, o) {
    o = o || {};
    var mat = o.mat || (color && color.isMaterial ? color : (o.basic ? new T.MeshBasicMaterial({ color: color }) : stdMat(color, o.matOpts)));
    var m = new T.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = o.cast !== false;
    m.receiveShadow = o.receive !== false;
    if (o.ry) m.rotation.y = o.ry;
    if (o.rx) m.rotation.x = o.rx;
    if (o.rz) m.rotation.z = o.rz;
    parent.add(m);
    return m;
  }
  function addSign(parent, text, w, h, x, y, z, bg, ry) {
    var mat = new T.MeshBasicMaterial({ map: makeSignTex(text, bg || '#17342a'), transparent: true });
    var m = new T.Mesh(new T.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z);
    if (ry) m.rotation.y = ry;
    parent.add(m);
    return m;
  }
  function makeSignTex(text, bg) {
    var c = document.createElement('canvas');
    c.width = 384; c.height = 128;
    var x = c.getContext('2d');
    var r = 26;
    x.beginPath();
    x.moveTo(r + 6, 8); x.lineTo(378 - r, 8); x.quadraticCurveTo(378, 8, 378, 8 + r);
    x.lineTo(378, 120 - r); x.quadraticCurveTo(378, 120, 378 - r, 120);
    x.lineTo(r + 6, 120); x.quadraticCurveTo(6, 120, 6, 120 - r);
    x.lineTo(6, 8 + r); x.quadraticCurveTo(6, 8, r + 6, 8); x.closePath();
    x.fillStyle = bg; x.fill();
    x.lineWidth = 4; x.strokeStyle = 'rgba(255,255,255,.42)'; x.stroke();
    x.fillStyle = '#fff7e8';
    x.font = '700 64px "Microsoft YaHei", "PingFang SC", sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(text, 192, 68);
    var tx = new T.CanvasTexture(c);
    tx.encoding = T.sRGBEncoding;
    tx.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return tx;
  }

  function makePlaqueTex(title, sub) {
    var c = document.createElement('canvas');
    c.width = 512; c.height = 160;
    var x = c.getContext('2d');
    var r = 30;
    x.beginPath();
    x.moveTo(r, 6); x.lineTo(512 - r, 6); x.quadraticCurveTo(506, 6, 506, 6 + r);
    x.lineTo(506, 154 - r); x.quadraticCurveTo(506, 154, 512 - r, 154);
    x.lineTo(r, 154); x.quadraticCurveTo(6, 154, 6, 154 - r);
    x.lineTo(6, 6 + r); x.quadraticCurveTo(6, 6, r, 6); x.closePath();
    x.fillStyle = '#124f86'; x.fill();
    x.lineWidth = 5; x.strokeStyle = 'rgba(190,232,255,.75)'; x.stroke();
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#ffd44d';
    x.font = '900 78px "Microsoft YaHei", "PingFang SC", sans-serif';
    x.fillText(title, 256, 66);
    x.fillStyle = '#cdeeff';
    x.font = '700 22px "Arial Narrow", Arial, sans-serif';
    x.fillText(sub, 256, 128);
    var tx = new T.CanvasTexture(c);
    tx.encoding = T.sRGBEncoding;
    tx.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return tx;
  }
  function addPlaque(parent, title, sub, w, h, x, y, z, ry) {
    var mat = new T.MeshBasicMaterial({ map: makePlaqueTex(title, sub), transparent: true });
    var m = new T.Mesh(new T.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z);
    if (ry) m.rotation.y = ry;
    parent.add(m);
    return m;
  }

  /* ---------------- 底图几何（与精简全景图一致，1600×1100） ---------------- */
  var PARK = 'M 285 170 C 420 138 600 136 740 155 C 865 122 1005 134 1110 172 C 1215 198 1305 255 1348 335 C 1380 400 1400 470 1392 545 C 1418 630 1398 715 1352 775 C 1338 850 1250 915 1140 935 C 1015 975 870 960 756 928 C 640 972 500 958 408 914 C 300 884 232 800 222 706 C 158 630 140 520 176 424 C 148 348 170 250 236 198 C 254 182 268 174 285 170 Z';
  var ZONES = [
    { d: 'M 262 328 C 314 262 448 254 518 300 C 574 342 594 424 566 488 C 536 556 470 602 396 600 C 322 598 264 554 246 480 C 232 420 236 364 262 328 Z', fill: '#f6d7ae', stroke: '#cf6a2c' },
    { d: 'M 385 708 C 452 656 578 652 656 688 C 722 720 732 780 698 826 C 662 874 540 886 454 852 C 386 822 348 750 385 708 Z', fill: '#f6d7ae', stroke: '#cf6a2c' },
    { d: 'M 992 700 C 1042 658 1112 668 1136 722 C 1158 776 1140 844 1084 874 C 1022 900 966 878 948 822 C 932 770 946 730 992 700 Z', fill: '#f7cbb4', stroke: '#c25f33' },
    { d: 'M 628 310 C 700 242 862 224 1000 248 C 1100 264 1160 318 1150 390 C 1140 462 1070 508 984 496 C 916 488 868 454 808 462 C 750 472 678 452 652 406 C 630 370 626 342 628 310 Z', fill: '#bfe2c9', stroke: '#2f8157' },
    { d: 'M 768 548 C 805 512 908 512 944 546 C 970 578 956 620 906 634 C 852 648 800 632 778 604 C 758 578 754 562 768 548 Z', fill: '#d8cbf0', stroke: '#6a52a1' },
    { d: 'M 778 694 C 820 666 872 674 894 710 C 916 752 902 812 858 836 C 812 860 770 834 755 792 C 742 750 750 714 778 694 Z', fill: '#b8e2f4', stroke: '#2381b3' },
    { d: 'M 1218 354 C 1264 340 1312 366 1330 424 C 1348 492 1346 640 1334 744 C 1322 828 1284 884 1236 878 C 1202 874 1190 806 1190 722 C 1190 642 1180 540 1190 464 C 1198 402 1204 364 1218 354 Z', fill: '#dbe2e9', stroke: '#6c7885', dash: [10, 8] }
  ];
  var STREAM = 'M 1128 158 C 1250 174 1344 242 1394 340 C 1426 420 1444 530 1430 640 C 1417 740 1382 840 1316 910 C 1268 958 1200 978 1120 974';
  var MAIN_ROAD = 'M 96 330 L 218 330 C 228 292 244 234 334 208 L 1088 204 C 1136 204 1164 232 1164 286 L 1164 878 C 1164 900 1148 910 1116 911 L 468 902 C 412 898 362 878 324 846 C 278 806 224 750 224 700 L 224 386';
  var SUB_ROADS = [
    'M 612 208 L 612 642',
    'M 224 646 C 340 638 500 650 612 646 C 760 642 900 650 1156 648',
    'M 880 206 L 880 240',
    'M 502 648 L 502 660 M 832 650 L 832 668 M 1040 648 L 1040 654 M 858 636 L 858 648'
  ];
  var BRIDGES = ['M 1296 372 L 1452 372', 'M 1276 868 L 1414 868'];
  var TREES = [[252, 214, .85], [330, 188, .9], [430, 174, .85], [540, 170, .9], [646, 178, .85], [756, 170, .9], [866, 170, .85], [972, 180, .9], [1072, 198, .85], [1180, 234, .9], [1272, 292, .85], [1322, 372, .8], [1352, 470, .8], [1358, 570, .85], [1340, 680, .8], [1320, 780, .8], [1290, 860, .8], [198, 412, .8], [184, 492, .85], [180, 572, .8], [188, 650, .85], [212, 726, .8], [252, 786, .8], [292, 838, .75], [360, 884, .75], [1210, 912, .75]];
  var BUSHES = [[470, 928], [560, 936], [660, 942], [760, 940], [860, 934], [960, 930], [1052, 924], [1130, 916]];

  /* ---------------- 园区外围（扩展沙盘）：外圈绿带、外环路、溪流上下游、湖面与街屋 ---------------- */
  var SITE = { x0: -350, y0: -330, w: 2300, h: 1760 };
  var SITE_OX = 350, SITE_OY = 330;
  var RING = { x0: 36, y0: 8, x1: 1646, y1: 1100, r: 132 };
  var LAKE = { x: 1578, y: -138, rx: 158, ry: 72 };
  var STREAM_UP = 'M 1518 -72 C 1440 -30 1352 62 1290 116 C 1248 144 1192 152 1128 158';
  var STREAM_DOWN = 'M 1120 974 C 1142 1034 1206 1082 1310 1124 C 1432 1172 1580 1214 1724 1284 C 1812 1326 1884 1382 1950 1438';
  var STREAM_UP_POLY = [[1518, -72], [1470, -34], [1404, 24], [1336, 84], [1290, 116], [1248, 142], [1192, 152], [1128, 158]];
  var STREAM_DOWN_POLY = [[1120, 974], [1142, 1034], [1206, 1082], [1310, 1124], [1432, 1172], [1580, 1214], [1724, 1284], [1812, 1326], [1884, 1382], [1950, 1438]];
  var OUTER_GREEN = 'M 120 30 C 300 -26 560 -42 820 -30 C 1040 -20 1290 6 1500 62 C 1700 116 1800 240 1798 420 C 1796 560 1808 720 1784 880 C 1758 1010 1664 1100 1490 1156 C 1320 1212 1070 1236 840 1228 C 606 1218 344 1198 196 1128 C 60 1050 -66 922 -86 760 C -100 600 -96 420 -54 282 C -18 160 42 72 120 30 Z';
  var OUTER_AVENUES = ['M -350 -246 L 1950 -246', 'M -350 1392 L 1950 1392', 'M -270 -330 L -270 1430', 'M 1874 -330 L 1874 1430'];
  var OUTER_LINKS = ['M 620 8 L 620 -246', 'M 470 1100 L 470 1392', 'M 36 520 L -270 520', 'M 1646 470 L 1874 470'];
  /* 外圈街屋：[x, y, 宽, 深, 朝向, 墙面色号, 屋顶色号] */
  var OUTER_HOUSES = [
    [90, 1310, 58, 42, 0.04, 0, 0], [192, 1330, 50, 36, -0.05, 1, 2], [300, 1306, 62, 42, 0.03, 2, 1],
    [410, 1328, 52, 38, -0.04, 0, 1], [742, 1310, 60, 42, 0.05, 1, 0], [848, 1332, 50, 36, -0.03, 2, 2],
    [956, 1312, 58, 40, 0.04, 0, 2], [1070, 1334, 48, 36, -0.04, 1, 1], [1196, 1322, 56, 40, 0.03, 2, 0],
    [1396, 1318, 58, 40, -0.03, 0, 1], [1502, 1334, 48, 34, 0.04, 1, 2], [1604, 1316, 54, 38, -0.04, 2, 0],
    [-40, -150, 56, 40, 0.06, 1, 0], [120, -128, 54, 38, -0.04, 0, 2], [232, -160, 60, 42, 0.05, 2, 1],
    [350, -120, 50, 36, -0.03, 1, 0], [470, -150, 58, 40, 0.04, 0, 1], [720, -136, 56, 38, -0.05, 2, 2],
    [836, -158, 50, 36, 0.04, 1, 1], [956, -124, 60, 40, -0.02, 0, 2], [1080, -146, 52, 38, 0.05, 2, 0],
    [1200, -116, 56, 38, -0.03, 1, 2], [1310, -146, 50, 34, 0.04, 0, 1],
    [-170, 120, 54, 40, 0.08, 0, 1], [-160, 290, 56, 40, -0.1, 1, 0], [-172, 452, 50, 36, 0.07, 2, 2],
    [-162, 650, 58, 42, -0.08, 0, 2], [-174, 850, 52, 38, 0.06, 1, 1], [-100, 1178, 54, 38, 0.08, 1, 0]
  ];
  var ENTRANCE = {
    visitor: { x: 1258, y: 462, w: 80, d: 40 },
    gate: { x: 1262, y: 574 },
    lot: { x0: 1210, y0: 656, x1: 1330, y1: 858, n: 10 }
  };

  function drawStroke(ctx, d, color, width, cap, dash) {
    ctx.save();
    ctx.lineCap = cap || 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = color; ctx.lineWidth = width;
    if (dash) ctx.setLineDash(dash);
    ctx.stroke(P(d));
    ctx.restore();
  }

  function rrPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }

  /* 外环路圆角矩形中心线的有向距离（内部为负） */
  function ringSD(x, y) {
    var cx = (RING.x0 + RING.x1) / 2, cy = (RING.y0 + RING.y1) / 2;
    var hx = (RING.x1 - RING.x0) / 2 - RING.r, hy = (RING.y1 - RING.y0) / 2 - RING.r;
    var qx = Math.abs(x - cx) - hx, qy = Math.abs(y - cy) - hy;
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - RING.r;
  }

  function ringPath() {
    var r = RING.r, x0 = RING.x0, y0 = RING.y0, x1 = RING.x1, y1 = RING.y1;
    return P('M ' + (x0 + r) + ' ' + y0 + ' L ' + (x1 - r) + ' ' + y0 +
      ' Q ' + x1 + ' ' + y0 + ' ' + x1 + ' ' + (y0 + r) + ' L ' + x1 + ' ' + (y1 - r) +
      ' Q ' + x1 + ' ' + y1 + ' ' + (x1 - r) + ' ' + y1 + ' L ' + (x0 + r) + ' ' + y1 +
      ' Q ' + x0 + ' ' + y1 + ' ' + x0 + ' ' + (y1 - r) + ' L ' + x0 + ' ' + (y0 + r) +
      ' Q ' + x0 + ' ' + y0 + ' ' + (x0 + r) + ' ' + y0 + ' Z');
  }

  function drawCarTop(ctx, x, y, vertical, color) {
    ctx.save();
    ctx.translate(x, y);
    if (vertical) ctx.rotate(Math.PI / 2);
    ctx.fillStyle = 'rgba(30,40,30,.16)';
    ctx.beginPath(); ctx.ellipse(1.5, 2.5, 11, 5.6, 0, 0, 6.3); ctx.fill();
    ctx.fillStyle = color;
    var w = 20, h = 9.4, r = 3;
    ctx.beginPath();
    ctx.moveTo(-w / 2 + r, -h / 2); ctx.lineTo(w / 2 - r, -h / 2); ctx.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
    ctx.lineTo(w / 2, h / 2 - r); ctx.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
    ctx.lineTo(-w / 2 + r, h / 2); ctx.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
    ctx.lineTo(-w / 2, -h / 2 + r); ctx.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(32,52,64,.62)';
    ctx.fillRect(-3.6, -3.1, 7.4, 6.2);
    ctx.restore();
  }

  function drawSite(ctx) {
    var sr = 88172645;
    function rnd() { sr = (sr * 1664525 + 1013904223) >>> 0; return sr / 4294967296; }
    var testCv = document.createElement('canvas');
    testCv.width = SITE.w; testCv.height = SITE.h;
    var mask = testCv.getContext('2d');
    var og = new Path2D();
    og.addPath(P(OUTER_GREEN), new DOMMatrix([1, 0, 0, 1, SITE_OX, SITE_OY]));
    var parkTest = new Path2D();
    parkTest.addPath(P(PARK), new DOMMatrix([1, 0, 0, 1, SITE_OX, SITE_OY]));
    function inBelt(x, y) { return mask.isPointInPath(og, x + SITE_OX, y + SITE_OY); }
    function inParkM(x, y) { return mask.isPointInPath(parkTest, x + SITE_OX, y + SITE_OY); }
    function waterAt(x, y, m) {
      var dx = (x - LAKE.x) / (LAKE.rx + m), dy = (y - LAKE.y) / (LAKE.ry + m);
      if (dx * dx + dy * dy < 1) return true;
      return distToPoly(x, y, STREAM_UP_POLY) < m || distToPoly(x, y, STREAM_DOWN_POLY) < m;
    }
    function roadAt(x, y) {
      if (Math.abs(ringSD(x, y)) < 42) return true;
      if (Math.abs(x + 270) < 30 || Math.abs(x - 1874) < 30 || Math.abs(y + 246) < 30 || Math.abs(y - 1392) < 30) return true;
      if (Math.abs(x - 620) < 26 && y < 16) return true;
      if (Math.abs(x - 470) < 26 && y > 1092) return true;
      if (Math.abs(y - 520) < 24 && x < 44) return true;
      if (Math.abs(y - 470) < 24 && x > 1638) return true;
      return false;
    }
    function houseNear(x, y, m) {
      for (var h = 0; h < OUTER_HOUSES.length; h++) {
        var o = OUTER_HOUSES[h];
        if (Math.abs(x - o[0]) < o[2] * 0.62 + m && Math.abs(y - o[1]) < o[3] * 0.75 + m) return true;
      }
      return false;
    }

    /* 外圈绿带 */
    ctx.save();
    var green = P(OUTER_GREEN);
    var gr = ctx.createLinearGradient(-100, -60, 1820, 1240);
    gr.addColorStop(0, '#d7e9ce'); gr.addColorStop(.52, '#c7e0be'); gr.addColorStop(1, '#b6d5ad');
    ctx.fillStyle = gr; ctx.fill(green);
    ctx.lineWidth = 6; ctx.lineJoin = 'round'; ctx.strokeStyle = '#a5c7a4'; ctx.stroke(green);
    ctx.clip(green);
    ctx.strokeStyle = 'rgba(255,255,255,.15)'; ctx.lineWidth = 15;
    for (var gi = -7; gi < 26; gi++) {
      var lx = gi * 86 - 130;
      ctx.beginPath(); ctx.moveTo(lx, -50); ctx.lineTo(lx + 250, 1260); ctx.stroke();
    }
    ctx.restore();

    /* 绿带上的林地色块与野花 */
    for (var f = 0; f < 90; f++) {
      var fx = -60 + rnd() * 1850, fy = -40 + rnd() * 1290;
      if (!inBelt(fx, fy) || roadAt(fx, fy) || waterAt(fx, fy, 26)) continue;
      ctx.fillStyle = f % 3 === 0 ? 'rgba(122,174,120,.32)' : 'rgba(148,194,138,.28)';
      ctx.beginPath(); ctx.ellipse(fx, fy, 26 + rnd() * 30, 15 + rnd() * 15, rnd() * 3, 0, 6.3); ctx.fill();
    }
    var FLC = ['#f7d9e2', '#f4e3a4', '#ffffff', '#e9b7c5', '#d8e6b2'];
    for (var fl = 0; fl < 120; fl++) {
      var qx = -50 + rnd() * 1840, qy = -30 + rnd() * 1270;
      if (!inBelt(qx, qy) || roadAt(qx, qy) || waterAt(qx, qy, 16)) continue;
      ctx.fillStyle = FLC[fl % FLC.length];
      for (var pf = 0; pf < 5; pf++) {
        ctx.beginPath(); ctx.arc(qx + (rnd() - .5) * 34, qy + (rnd() - .5) * 22, 1.5 + rnd() * 1.4, 0, 6.3); ctx.fill();
      }
    }

    /* 外圈道路：外环大道 + 联络线 */
    OUTER_AVENUES.forEach(function (d) {
      drawStroke(ctx, d, '#c3ab84', 44);
      drawStroke(ctx, d, '#f1e3c6', 34);
      drawStroke(ctx, d, '#d3b78c', 1.8, 'round', [10, 12]);
    });
    OUTER_LINKS.forEach(function (d) {
      drawStroke(ctx, d, '#bda37b', 34);
      drawStroke(ctx, d, '#f1e3c6', 25);
    });

    /* 底板边缘的低层街屋屋顶（远郊肌理） */
    var ROOFC = ['#c98d6b', '#b3a48c', '#9aa6a0', '#d0b489', '#ad8873', '#c7b69b'];
    function roofBlock(px, py, pw, pd, ci, rot) {
      ctx.save(); ctx.translate(px, py); if (rot) ctx.rotate(rot);
      ctx.fillStyle = 'rgba(60,48,32,.14)'; ctx.fillRect(-pw / 2 + 3, -pd / 2 + 4, pw, pd);
      ctx.fillStyle = ROOFC[ci % ROOFC.length]; ctx.fillRect(-pw / 2, -pd / 2, pw, pd);
      ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fillRect(-pw / 2 + 2, -pd / 2 + 2, pw - 4, 2.2);
      ctx.strokeStyle = 'rgba(80,60,44,.35)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(-pw / 2, 0); ctx.lineTo(pw / 2, 0); ctx.stroke();
      ctx.restore();
    }
    var rb;
    for (rb = -326; rb < 1930; rb += 86) {
      if (rnd() < 0.16) continue;
      roofBlock(rb + 34, -302 + rnd() * 8, 56 + rnd() * 16, 34 + rnd() * 10, Math.floor(rnd() * 6), (rnd() - .5) * 0.05);
    }
    for (rb = -250; rb < 1350; rb += 92) {
      if (rnd() < 0.2) continue;
      roofBlock(-320 + rnd() * 6, rb + 40, 40, 62 + rnd() * 16, Math.floor(rnd() * 6), 0);
      roofBlock(1922 - rnd() * 6, rb + 52, 40, 58 + rnd() * 16, Math.floor(rnd() * 6), 0);
    }

    /* 街屋院落草坪 */
    OUTER_HOUSES.forEach(function (h) {
      ctx.save(); ctx.translate(h[0], h[1]); ctx.rotate(h[4]);
      var w = h[2] + 24, d = h[3] + 22;
      rrPath(ctx, -w / 2, -d / 2, w, d, 7);
      ctx.fillStyle = '#e8e0ca'; ctx.fill();
      ctx.strokeStyle = 'rgba(140,120,88,.42)'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.restore();
    });

    /* 外圈行道树与街角林带（平面树冠） */
    var PALS = [['#3f7f55', '#4f9364', '#63a874', '#7fbd8f'], ['#3a7a5e', '#468a6c', '#5a9c7c', '#7dbb9a'], ['#547f43', '#628f4d', '#74a25a', '#93bb77']];
    function paintTree(x, y, s, tone) {
      var pal = PALS[tone % 3];
      ctx.fillStyle = 'rgba(30,60,40,.12)';
      ctx.beginPath(); ctx.ellipse(x + 4 * s, y + 8 * s, 20 * s, 8 * s, 0, 0, 6.3); ctx.fill();
      ctx.fillStyle = pal[0]; ctx.beginPath(); ctx.arc(x - 8 * s, y + 3 * s, 13 * s, 0, 6.3); ctx.fill();
      ctx.fillStyle = pal[1]; ctx.beginPath(); ctx.arc(x + 8 * s, y + 2 * s, 12 * s, 0, 6.3); ctx.fill();
      ctx.fillStyle = pal[2]; ctx.beginPath(); ctx.arc(x, y - 7 * s, 15 * s, 0, 6.3); ctx.fill();
      ctx.fillStyle = pal[3]; ctx.beginPath(); ctx.arc(x - 4 * s, y - 11 * s, 6.5 * s, 0, 6.3); ctx.fill();
    }
    var pt = 0, tries = 0;
    while (pt < 230 && tries < 9000) {
      tries++;
      var tx = -84 + rnd() * 1870, ty = -40 + rnd() * 1260;
      if (inParkM(tx, ty) || roadAt(tx, ty) || waterAt(tx, ty, 34) || houseNear(tx, ty, 12)) continue;
      var inB = inBelt(tx, ty);
      if (!inB && !(tx > -336 && tx < 1936 && ty > -316 && ty < 1416)) continue;
      if (inB && Math.abs(ringSD(tx, ty)) < 52) continue;
      paintTree(tx, ty, 0.55 + rnd() * 0.34, Math.floor(rnd() * 6));
      pt++;
    }

    /* 外环路（含中央虚线与少量车辆） */
    var rp = ringPath();
    ctx.save(); ctx.lineJoin = 'round';
    ctx.strokeStyle = '#b89c74'; ctx.lineWidth = 54; ctx.stroke(rp);
    ctx.strokeStyle = '#f4e6c9'; ctx.lineWidth = 44; ctx.stroke(rp);
    ctx.strokeStyle = '#d3b78c'; ctx.lineWidth = 2; ctx.setLineDash([12, 12]); ctx.stroke(rp);
    ctx.restore();
    [[300, RING.y0, 0, '#e8ad58'], [760, RING.y0, 0, '#f2f3f1'], [1110, RING.y0, 0, '#7fb4d4'],
     [RING.x1, 300, 1, '#e07a5f'], [RING.x1, 700, 1, '#8fbf94'], [RING.x1, 930, 1, '#f2f3f1'],
     [420, RING.y1, 0, '#f2f3f1'], [930, RING.y1, 0, '#e8ad58'], [RING.x0, 380, 1, '#c9c3b8'], [RING.x0, 820, 1, '#7fb4d4']].forEach(function (c) {
      drawCarTop(ctx, c[0], c[1], c[2], c[3]);
    });
  }

  function drawEntranceSite(ctx) {
    /* 入口广场铺装 */
    ctx.fillStyle = '#f0e8d7'; ctx.strokeStyle = '#cfc2a8'; ctx.lineWidth = 2;
    rrPath(ctx, 1204, 434, 116, 62, 12); ctx.fill(); ctx.stroke();
    ctx.save();
    rrPath(ctx, 1204, 434, 116, 62, 12); ctx.clip();
    ctx.strokeStyle = 'rgba(178,158,124,.45)'; ctx.lineWidth = 1.4;
    for (var gx = 1218; gx < 1320; gx += 15) { ctx.beginPath(); ctx.moveTo(gx, 434); ctx.lineTo(gx, 496); ctx.stroke(); }
    for (var gy = 448; gy < 496; gy += 15) { ctx.beginPath(); ctx.moveTo(1204, gy); ctx.lineTo(1320, gy); ctx.stroke(); }
    ctx.restore();
    /* 游客中心经牌坊通往停车场的步道 */
    ctx.fillStyle = '#e9e0cd';
    rrPath(ctx, 1245, 492, 34, 166, 8); ctx.fill();
    /* 停车场 */
    var L = ENTRANCE.lot;
    ctx.fillStyle = '#d6d9d4'; ctx.strokeStyle = '#b3b7b0'; ctx.lineWidth = 2;
    rrPath(ctx, L.x0, L.y0, L.x1 - L.x0, L.y1 - L.y0, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c6cbc5';
    ctx.fillRect(L.x0 + 44, L.y0 + 9, L.x1 - L.x0 - 88, L.y1 - L.y0 - 18);
    var step = (L.y1 - L.y0 - 18) / L.n;
    ctx.strokeStyle = '#f8f8f4'; ctx.lineWidth = 1.8;
    for (var i = 0; i <= L.n; i++) {
      var yy = L.y0 + 9 + i * step;
      ctx.beginPath(); ctx.moveTo(L.x0 + 3, yy); ctx.lineTo(L.x0 + 45, yy); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(L.x1 - 45, yy); ctx.lineTo(L.x1 - 3, yy); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(L.x0 + 45, L.y0 + 9); ctx.lineTo(L.x0 + 45, L.y1 - 9); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(L.x1 - 45, L.y0 + 9); ctx.lineTo(L.x1 - 45, L.y1 - 9); ctx.stroke();
  }

  function drawSiteWater(ctx) {
    /* 溪流上下游延伸 */
    [STREAM_UP, STREAM_DOWN].forEach(function (d) {
      drawStroke(ctx, d, '#a8cfa0', 42, 'round');
      drawStroke(ctx, d, '#8fcbe3', 30, 'round');
      drawStroke(ctx, d, '#bde4f3', 11, 'round');
    });
    /* 上游湖面 */
    var lgr = ctx.createRadialGradient(LAKE.x - 46, LAKE.y - 18, 10, LAKE.x, LAKE.y, LAKE.rx);
    lgr.addColorStop(0, '#d7f2fc'); lgr.addColorStop(.6, '#9cd8ec'); lgr.addColorStop(1, '#74bfde');
    ctx.fillStyle = '#a8cfa0'; ctx.beginPath(); ctx.ellipse(LAKE.x, LAKE.y, LAKE.rx + 10, LAKE.ry + 9, 0, 0, 6.3); ctx.fill();
    ctx.fillStyle = lgr; ctx.beginPath(); ctx.ellipse(LAKE.x, LAKE.y, LAKE.rx, LAKE.ry, 0, 0, 6.3); ctx.fill();
    ctx.lineWidth = 3.4; ctx.strokeStyle = '#3f9dc2'; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    [[-70, 12, 46], [20, -18, 52], [62, 22, 38]].forEach(function (w) {
      ctx.beginPath(); ctx.moveTo(LAKE.x + w[0], LAKE.y + w[1]);
      ctx.quadraticCurveTo(LAKE.x + w[0] + w[2] * 0.5, LAKE.y + w[1] - 6, LAKE.x + w[0] + w[2], LAKE.y + w[1]); ctx.stroke();
    });
    /* 跨溪小桥（外环路、外环大道） */
    [['M 1352 8 L 1470 8', 25], ['M 1206 1100 L 1318 1100', 25], ['M 1834 1336 L 1924 1436', 30]].forEach(function (b) {
      drawStroke(ctx, b[0], '#b99a69', b[1] + 6);
      drawStroke(ctx, b[0], '#f6e3bd', b[1] - 8);
      drawStroke(ctx, b[0], '#d6b98a', 1.4, 'round', [6, 9]);
    });
    drawEntranceSite(ctx);
  }

  function makeGroundCanvas() {
    var cv = document.createElement('canvas');
    cv.width = SITE.w; cv.height = SITE.h;
    var ctx = cv.getContext('2d');
    ctx.save();
    ctx.translate(SITE_OX, SITE_OY);

    /* 底板纸面（覆盖整块扩展沙盘） */
    var bg = ctx.createLinearGradient(SITE.x0, SITE.y0, SITE.x0 + SITE.w, SITE.y0 + SITE.h);
    bg.addColorStop(0, '#f2ead6'); bg.addColorStop(.55, '#ece2cc'); bg.addColorStop(1, '#e3d8c0');
    ctx.fillStyle = bg; ctx.fillRect(SITE.x0, SITE.y0, SITE.w, SITE.h);
    ctx.fillStyle = 'rgba(141,131,104,.085)';
    for (var gy = SITE.y0 + 10; gy < SITE.y0 + SITE.h; gy += 40)
      for (var gx = SITE.x0 + 10; gx < SITE.x0 + SITE.w; gx += 40) {
        ctx.beginPath(); ctx.arc(gx, gy, 1.25, 0, 6.3); ctx.fill();
      }

    /* 园区外围：外圈绿带、外环大道、远郊街屋与环路 */
    drawSite(ctx);

    /* 园区绿地 */
    var park = P(PARK);
    var pg = ctx.createLinearGradient(300, 120, 1320, 980);
    pg.addColorStop(0, '#d3e8cd'); pg.addColorStop(.55, '#c5e0bf'); pg.addColorStop(1, '#b5d5b0');
    ctx.fillStyle = pg; ctx.fill(park);
    ctx.lineWidth = 6; ctx.strokeStyle = '#a9c9aa'; ctx.stroke(park);

    /* 片区色块 */
    ZONES.forEach(function (z) {
      var p = P(z.d);
      ctx.save();
      ctx.fillStyle = z.fill; ctx.fill(p);
      ctx.lineJoin = 'round';
      ctx.strokeStyle = z.stroke; ctx.lineWidth = 4.2;
      if (z.dash) ctx.setLineDash(z.dash);
      ctx.stroke(p);
      ctx.restore();
    });

    /* 桃花溪 */
    drawStroke(ctx, STREAM, '#a8cfa0', 42, 'round');
    drawStroke(ctx, STREAM, '#8fcbe3', 30, 'round');
    drawStroke(ctx, STREAM, '#bde4f3', 11, 'round');

    /* 园内树木 */
    ctx.save(); ctx.clip(park);
    TREES.forEach(function (t) {
      var x = t[0], y = t[1], s = t[2];
      if (x > 1280 && x < 1362 && y > 440 && y < 890) return;
      ctx.fillStyle = 'rgba(30,60,40,.10)';
      ctx.beginPath(); ctx.ellipse(x + 4 * s, y + 9 * s, 22 * s, 9 * s, 0, 0, 6.3); ctx.fill();
      ctx.fillStyle = '#3f7f55'; ctx.beginPath(); ctx.arc(x - 9 * s, y + 3 * s, 14 * s, 0, 6.3); ctx.fill();
      ctx.fillStyle = '#4f9364'; ctx.beginPath(); ctx.arc(x + 9 * s, y + 2 * s, 13 * s, 0, 6.3); ctx.fill();
      ctx.fillStyle = '#63a874'; ctx.beginPath(); ctx.arc(x, y - 8 * s, 16 * s, 0, 6.3); ctx.fill();
      ctx.fillStyle = '#7fbd8f'; ctx.beginPath(); ctx.arc(x - 4 * s, y - 12 * s, 7 * s, 0, 6.3); ctx.fill();
    });
    BUSHES.forEach(function (b) {
      ctx.fillStyle = '#4c8f62'; ctx.beginPath(); ctx.arc(b[0] - 7, b[1] + 2, 10, 0, 6.3); ctx.fill();
      ctx.fillStyle = '#68a878'; ctx.beginPath(); ctx.arc(b[0] + 6, b[1] - 1, 9, 0, 6.3); ctx.fill();
    });
    ctx.restore();

    /* 园路主游线 */
    drawStroke(ctx, MAIN_ROAD, '#b99a69', 29);
    drawStroke(ctx, MAIN_ROAD, '#f6e3bd', 20);
    drawStroke(ctx, MAIN_ROAD, '#d6b98a', 1.8, 'round', [7, 11]);
    SUB_ROADS.forEach(function (d) {
      drawStroke(ctx, d, '#c2a678', 16);
      drawStroke(ctx, d, '#f2dfb9', 10);
    });

    /* 跨溪桥 */
    BRIDGES.forEach(function (d) {
      drawStroke(ctx, d, '#b99a69', 25);
      drawStroke(ctx, d, '#f6e3bd', 17);
      drawStroke(ctx, d, '#d6b98a', 1.4, 'round', [6, 9]);
    });

    /* 水禽湖 */
    var lg = ctx.createLinearGradient(632, 392, 748, 446);
    lg.addColorStop(0, '#c6ebf9'); lg.addColorStop(1, '#7cc6e3');
    ctx.fillStyle = lg;
    ctx.beginPath(); ctx.ellipse(690, 418, 58, 26, 0, 0, 6.3); ctx.fill();
    ctx.lineWidth = 3.2; ctx.strokeStyle = '#3f9dc2'; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(646, 431); ctx.quadraticCurveTo(660, 425, 674, 431); ctx.quadraticCurveTo(688, 437, 702, 431); ctx.stroke();

    /* 溪流上下游、湖面、跨溪桥与入口服务区场地 */
    drawSiteWater(ctx);

    ctx.restore();
    return cv;
  }

  /* ---------------- 场景搭建 ---------------- */
  function buildLights() {
    scene.add(new T.HemisphereLight(0xffffff, 0x93aa93, 0.6));
    var sun = new T.DirectionalLight(0xfff1dc, 0.82);
    sun.position.set(620, 1280, 680);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    sun.shadow.camera.left = -1560; sun.shadow.camera.right = 1560;
    sun.shadow.camera.top = 1280; sun.shadow.camera.bottom = -1280;
    sun.shadow.camera.near = 120; sun.shadow.camera.far = 4300;
    sun.shadow.bias = -0.0006;
    if ('normalBias' in sun.shadow) sun.shadow.normalBias = 0.6;
    scene.add(sun);
    sun.target.position.set(0, 0, 0);
    scene.add(sun.target);
    scene.add(new T.AmbientLight(0xffffff, 0.05));
  }

  function buildGround() {
    /* 沙盘底板（扩展为园区 + 周边一体化沙盘） */
    var slab = add(scene, new T.BoxGeometry(SITE.w + 68, 22, SITE.h + 68), '#c4a97f', 0, -11, 0, { receive: false });
    slab.castShadow = true;
    var rim = add(scene, new T.BoxGeometry(SITE.w + 78, 8, SITE.h + 78), '#a98e64', 0, -25, 0, { receive: false, cast: false });

    /* 地图纹理平面 */
    var tex = new T.CanvasTexture(makeGroundCanvas());
    tex.encoding = T.sRGBEncoding;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    var plane = new T.Mesh(
      new T.PlaneGeometry(SITE.w, SITE.h),
      new T.MeshStandardMaterial({ map: tex, roughness: 1, metalness: 0 })
    );
    plane.rotation.x = -Math.PI / 2;
    plane.position.y = 0.15;
    plane.receiveShadow = true;
    scene.add(plane);
  }

  /* ------------- 场馆模型 ------------- */
  function makePanda() {
    var g = new T.Group();
    var white = stdMat('#fffdf7', { roughness: 0.9 });
    var black = stdMat('#232a26', { roughness: 0.85 });
    var b = add(g, new T.SphereGeometry(9, 16, 12), null, 0, 10, 0, { mat: white });
    b.scale.set(1, 0.95, 0.9);
    [[-6, 3, 3], [6, 3, 3], [-7.5, 10, 4], [7.5, 10, 4]].forEach(function (p) {
      add(g, new T.SphereGeometry(3.6, 12, 10), null, p[0], p[1], p[2], { mat: black });
    });
    var head = new T.Group();
    add(head, new T.SphereGeometry(7.2, 18, 14), null, 0, 0, 0, { mat: white });
    add(head, new T.SphereGeometry(2.6, 12, 10), null, -5.2, 6, -1, { mat: black });
    add(head, new T.SphereGeometry(2.6, 12, 10), null, 5.2, 6, -1, { mat: black });
    [-2.9, 2.9].forEach(function (x) {
      var e = add(head, new T.SphereGeometry(2.2, 12, 10), null, x, 1, 5.9, { mat: black });
      e.scale.set(1, 1.35, 0.45);
      add(head, new T.SphereGeometry(0.72, 8, 8), '#ffffff', x, 1.2, 6.65, { basic: true, cast: false, receive: false });
    });
    add(head, new T.SphereGeometry(1.1, 10, 8), null, 0, -1.4, 6.9, { mat: black });
    head.position.set(0, 20, 1.5);
    g.add(head);
    g.userData.head = head;
    return g;
  }

  function makeBamboo(parent, x, z, s) {
    var g = new T.Group();
    var green = stdMat('#5aa566', { roughness: 0.9 });
    var dgreen = stdMat('#448f52', { roughness: 0.9 });
    [0, 7, -6].forEach(function (dx, i) {
      var h = 30 + i * 5;
      add(g, new T.CylinderGeometry(1.6, 1.9, h, 8), null, dx, h / 2, i % 2 ? 4 : -2, { mat: green });
      var lf = add(g, new T.ConeGeometry(4.2, 11, 5), null, dx + 4.5, h - 2, i % 2 ? 5 : 0, { mat: dgreen });
      lf.rotation.z = -0.95;
      lf.castShadow = false;
      var lf2 = add(g, new T.ConeGeometry(3.6, 10, 5), null, dx - 4, h - 8, i % 2 ? 0 : 3, { mat: green });
      lf2.rotation.z = 1.0;
      lf2.castShadow = false;
    });
    g.position.set(x, 0, z);
    g.scale.setScalar(s);
    parent.add(g);
    return g;
  }

  /* 熊猫馆户外运动场：木栖架、滑梯、轮胎秋千、吊床、原木攀爬架与竹丛（对应实拍图） */
  function makePandaYard() {
    var g = new T.Group();
    var wood = stdMat('#bd8c5b', { roughness: 0.88 });
    var woodD = stdMat('#8a5f3a', { roughness: 0.9 });
    var woodL = stdMat('#d9b07c', { roughness: 0.82 });
    var dark = stdMat('#343a3a', { roughness: 0.82 });
    var hammockMat = stdMat('#5f7382', { roughness: 0.92 });

    /* 左侧木平台 */
    [[-19, -5], [-19, 8], [-3, -5], [-3, 8]].forEach(function (p) {
      add(g, new T.CylinderGeometry(1.7, 2.0, 14, 7), woodD, p[0], 7, p[1]);
    });
    add(g, new T.BoxGeometry(24, 2.2, 18), wood, -11, 14.2, 1.5);
    /* 平台护栏 */
    add(g, new T.BoxGeometry(24, 1.4, 1.2), woodD, -11, 20.5, -7.2);
    [-21, -11, -1].forEach(function (x) {
      add(g, new T.CylinderGeometry(0.8, 0.8, 6.4, 6), woodD, x, 17.4, -7.2);
    });
    /* 滑梯（朝向前方） */
    var slide = add(g, new T.BoxGeometry(6.2, 1.2, 17), woodL, -7, 7.6, 16.5);
    slide.rotation.x = 0.78;
    [-3.5, 3.5].forEach(function (dx) {
      var rail = add(g, new T.BoxGeometry(0.9, 2.6, 17), woodD, -7 + dx, 8.9, 16.5);
      rail.rotation.x = 0.78;
    });
    /* 爬梯 */
    [-23.6, -19.4].forEach(function (x) {
      var rail = add(g, new T.CylinderGeometry(0.7, 0.7, 19, 6), woodD, x, 7.2, -10.5);
      rail.rotation.x = 0.72;
    });
    for (var r = 0; r < 5; r++) {
      add(g, new T.BoxGeometry(4.6, 0.8, 1.0), wood, -21.5, 2.6 + r * 2.8, -13.4 + r * 2.1);
    }
    /* 右侧轮胎秋千攀爬架 */
    add(g, new T.CylinderGeometry(1.5, 1.8, 29, 7), woodD, 15, 14.5, -4);
    add(g, new T.CylinderGeometry(1.5, 1.8, 29, 7), woodD, 31, 14.5, -4);
    var bar = add(g, new T.CylinderGeometry(1.2, 1.2, 19, 8), woodD, 23, 28.4, -4);
    bar.rotation.z = Math.PI / 2;
    [17.5, 23, 28.5].forEach(function (x, i) {
      add(g, new T.CylinderGeometry(0.35, 0.35, 9, 5), dark, x, 23.6, -4);
      if (i !== 1) {
        var tire = add(g, new T.TorusGeometry(4.1, 1.8, 8, 18), dark, x, 15.6, -4);
        tire.rotation.y = 0.12 * (i ? -1 : 1);
      }
    });
    /* 吊床（中间横跨） */
    var hammock = add(g, new T.CylinderGeometry(4.4, 4.4, 13, 12, 1, true, 0, Math.PI), null, 4, 19.4, 4.4, { mat: hammockMat });
    hammock.rotation.z = Math.PI / 2;
    hammock.material.side = T.DoubleSide;
    add(g, new T.CylinderGeometry(0.35, 0.35, 7, 5), dark, -2.2, 21.2, 4.4).rotation.z = 0.95;
    add(g, new T.CylinderGeometry(0.35, 0.35, 7, 5), dark, 10.2, 21.2, 4.4).rotation.z = -0.95;
    /* 原木与木桩点缀 */
    [[12, 2.4, 13, 0.4], [18, 2.8, 16, -0.5], [24, 2.2, 11, 0.9]].forEach(function (l) {
      var log = add(g, new T.CylinderGeometry(2.3, 2.3, 13, 9), woodD, l[0], l[1], l[2]);
      log.rotation.z = Math.PI / 2;
      log.rotation.y = l[3];
    });
    /* 平台上的熊猫 */
    var p3 = makePanda(); p3.scale.setScalar(1.05); p3.position.set(-13, 15.4, 1); p3.rotation.y = 0.32; g.add(p3);
    /* 滑梯旁的熊猫 */
    var p4 = makePanda(); p4.scale.setScalar(0.92); p4.position.set(15, 0, 19); p4.rotation.y = -0.5; g.add(p4);
    pandaHeads.push(p3.userData.head, p4.userData.head);
    /* 竹丛 */
    makeBamboo(g, 33, -9, 0.62);
    makeBamboo(g, -27, -8, 0.56);
    return g;
  }

  function buildPandaHouse() {
    var g = new T.Group();
    g.position.set(1050 - 800, 0, 752 - 550);
    g.scale.setScalar(1.26);
    /* 方形台基与方形主体（原圆形馆改为方形现代馆舍） */
    add(g, new T.BoxGeometry(118, 8, 96), '#d9ccb5', 0, 4, 0);
    add(g, new T.BoxGeometry(92, 30, 68), '#fffaf0', 0, 23, 0);
    /* 深色檐口 */
    add(g, new T.BoxGeometry(102, 5, 78), '#3c4a46', 0, 40.5, 0);
    /* 双坡屋顶（方形平面，屋脊沿东西向） */
    var theta = 0.36, halfSpan = 43, plen = halfSpan / Math.cos(theta);
    var rise = plen / 2 * Math.sin(theta);
    [-1, 1].forEach(function (s) {
      var plane = add(g, new T.BoxGeometry(108, 3.4, plen), '#2f3a37', 0, 42.6 + rise / 2, s * halfSpan / 2);
      plane.rotation.x = s * theta;
    });
    var ridge = add(g, new T.CylinderGeometry(2.0, 2.0, 110, 8), '#242e2b', 0, 42.6 + rise + 0.3, 0);
    ridge.rotation.z = Math.PI / 2;
    /* 门、窗与馆名 */
    add(g, new T.BoxGeometry(14, 20, 4), '#5c4636', 0, 19, 35.6);
    var winMat = new T.MeshStandardMaterial({ color: '#ffe4aa', emissive: '#ffb84d', emissiveIntensity: 0.55, roughness: 0.6 });
    [-30, -16, 16, 30].forEach(function (x) {
      add(g, new T.BoxGeometry(x === -30 || x === 30 ? 8 : 7, 9.5, 2.2), null, x, 22.5, 34.9, { mat: winMat });
    });
    add(g, new T.BoxGeometry(40, 10.4, 1.8), '#233b34', 0, 33.4, 35.2);
    addSign(g, '熊猫馆', 38, 9.8, 0, 33.4, 36.2, '#17342a');
    /* 门口两只熊猫 */
    var p1 = makePanda(); p1.scale.setScalar(1.1); p1.position.set(-43, 0, 62); p1.rotation.y = 0.35; g.add(p1);
    var p2 = makePanda(); p2.scale.setScalar(0.82); p2.position.set(42, 0, 65); p2.rotation.y = -0.4; g.add(p2);
    pandaHeads.push(p1.userData.head, p2.userData.head);
    /* 竹子 */
    makeBamboo(g, 61, 42, 0.95);
    makeBamboo(g, -62, 38, 0.7);
    /* 馆后竹林背景 */
    makeBamboo(g, -72, -14, 0.82);
    makeBamboo(g, 70, -8, 0.78);
    makeBamboo(g, -30, -62, 0.76);
    makeBamboo(g, 28, -66, 0.82);
    makeBamboo(g, -52, -44, 0.68);
    /* 户外运动场 */
    var yard = makePandaYard();
    yard.scale.setScalar(0.92);
    yard.position.set(-3, 0, 82);
    g.add(yard);
    scene.add(g);
    return g;
  }

  function buildAviary() {
    var g = new T.Group();
    g.position.set(712 - 800, 0, 314 - 550);
    g.scale.setScalar(1.2);
    /* 方形台基与矮墙（原圆形穹顶改为方形网幕馆） */
    add(g, new T.BoxGeometry(122, 8, 102), '#d9ccb5', 0, 4, 0);
    add(g, new T.BoxGeometry(108, 12, 88), '#f1f7ee', 0, 14, 0);
    /* 网幕体：方形玻璃网棚 + 四坡网顶 */
    var netMat = new T.MeshPhongMaterial({ color: '#8ecf9c', transparent: true, opacity: 0.18, side: T.DoubleSide, depthWrite: false, shininess: 70 });
    var lineMat = new T.LineBasicMaterial({ color: '#2f7d57', transparent: true, opacity: 0.5 });
    var hw = 51, hd = 41, y0 = 20, y1 = 64, roofH = 13;
    var net = new T.Mesh(new T.BoxGeometry(hw * 2, y1 - y0, hd * 2), netMat);
    net.position.y = (y0 + y1) / 2; net.renderOrder = 2; g.add(net);
    var wire = new T.LineSegments(
      new T.WireframeGeometry(new T.BoxGeometry(hw * 2 + 0.8, y1 - y0 + 0.8, hd * 2 + 0.8)),
      lineMat
    );
    wire.position.y = (y0 + y1) / 2; wire.renderOrder = 3; g.add(wire);
    var roofMesh = new T.Mesh(new T.ConeGeometry(1, 1, 4), netMat);
    roofMesh.rotation.y = Math.PI / 4; roofMesh.scale.set(hw / 0.7071, roofH, hd / 0.7071);
    roofMesh.position.y = y1 + roofH / 2; roofMesh.renderOrder = 2; g.add(roofMesh);
    var roofWire = new T.LineSegments(new T.WireframeGeometry(new T.ConeGeometry(1, 1, 4)), lineMat);
    roofWire.rotation.y = Math.PI / 4; roofWire.scale.set(hw / 0.7071, roofH, hd / 0.7071);
    roofWire.position.y = y1 + roofH / 2; roofWire.renderOrder = 3; g.add(roofWire);
    /* 绿色钢结构立柱与横梁 */
    var frame = new T.MeshStandardMaterial({ color: '#3f8f63', roughness: 0.55, metalness: 0.15 });
    [[-hw, -hd], [-hw, hd], [hw, -hd], [hw, hd], [0, -hd], [0, hd]].forEach(function (pt) {
      add(g, new T.BoxGeometry(2.6, y1 - 8, 2.6), null, pt[0], (y1 + 8) / 2, pt[1], { mat: frame });
    });
    [-hd, hd].forEach(function (z) {
      add(g, new T.BoxGeometry(hw * 2 + 3, 2.8, 2.8), null, 0, y1, z, { mat: frame });
    });
    [-hw, hw].forEach(function (x) {
      add(g, new T.BoxGeometry(2.8, 2.8, hd * 2 + 3), null, x, y1, 0, { mat: frame });
    });
    /* 入口与铭牌 */
    add(g, new T.BoxGeometry(22, 26, 6), '#245c41', 0, 21, 45.5);
    add(g, new T.BoxGeometry(16, 18, 2.4), '#153f2c', 0, 17, 49.2);
    addSign(g, '鸟语林', 38, 12.6, 0, 33.5, 49.4, '#1f5c41');
    /* 林内树木 */
    [[-17, -8, 1], [15, -2, 1.08], [1, 15, 0.86]].forEach(function (t) {
      add(g, new T.CylinderGeometry(2.2, 2.8, 26, 8), '#8a6a48', t[0], 21, t[1]);
      var f1 = add(g, new T.IcosahedronGeometry(11, 0), '#5d9d6c', t[0], 42, t[1], { matOpts: { flatShading: true, roughness: 0.9 } });
      f1.scale.multiplyScalar(t[2]);
      var f2 = add(g, new T.IcosahedronGeometry(7, 0), '#6fae7c', t[0] + 6, 52, t[1] + 3, { matOpts: { flatShading: true, roughness: 0.9 } });
      f2.scale.multiplyScalar(t[2]);
    });
    /* 飞鸟 */
    [[0, 24, 50, 0.8, '#e8893f'], [1, 18, 46, 0.95, '#3f8f63'], [2, 28, 42, 0.65, '#2f8fc0']].forEach(function (b) {
      var bg = new T.Group();
      add(bg, new T.SphereGeometry(2.1, 10, 8), b[4], 0, 0, 0, { cast: false });
      var wl = add(bg, new T.BoxGeometry(5.2, 0.7, 2), b[4], -3.8, 0.6, 0, { cast: false });
      wl.rotation.z = 0.35;
      var wr = add(bg, new T.BoxGeometry(5.2, 0.7, 2), b[4], 3.8, 0.6, 0, { cast: false });
      wr.rotation.z = -0.35;
      g.add(bg);
      birds.push({ g: bg, r: b[1], y: b[2], speed: b[3], phase: b[0] * 2.1 });
    });
    scene.add(g);
    return g;
  }

  function makeFish(color) {
    var g = new T.Group();
    var mat = stdMat(color, { roughness: 0.55 });
    var body = add(g, new T.SphereGeometry(5, 14, 10), null, 0, 0, 0, { mat: mat });
    body.scale.set(1.65, 0.95, 0.72);
    var tail = add(g, new T.ConeGeometry(4.2, 7, 4), color, -10, 0, 0, { mat: mat });
    tail.rotation.z = -Math.PI / 2;
    tail.scale.set(1, 1, 0.45);
    var fin = add(g, new T.ConeGeometry(2.6, 5, 4), color, 0.5, 4.2, 0, { mat: mat });
    fin.scale.z = 0.5;
    add(g, new T.SphereGeometry(0.9, 8, 8), '#1a2a26', 5.2, 1.2, 2.9, { basic: true, cast: false, receive: false });
    return g;
  }

  function buildGoldfishHouse() {
    var g = new T.Group();
    g.position.set(796 - 800, 0, 712 - 550);
    g.scale.setScalar(1.06);
    add(g, new T.BoxGeometry(116, 6, 58), '#d9ccb5', 0, 3, 0);
    add(g, new T.BoxGeometry(100, 24, 42), '#fdf4e7', 0, 18, 0);
    /* 红柱 */
    [-46, -16, 16, 46].forEach(function (x) {
      add(g, new T.CylinderGeometry(2.2, 2.4, 24, 10), '#b8432f', x, 18, 22);
    });
    /* 门窗 */
    add(g, new T.BoxGeometry(20, 18, 2), '#2f5f5c', 0, 16.5, 21.3);
    var winMat = new T.MeshStandardMaterial({ color: '#ffe4aa', emissive: '#ffb84d', emissiveIntensity: 0.5, roughness: 0.6 });
    [-32, 32].forEach(function (x) {
      add(g, new T.BoxGeometry(10, 9, 1.6), null, x, 21, 21.2, { mat: winMat });
    });
    add(g, new T.BoxGeometry(41, 14, 2.2), '#1f4b49', 0, 23.2, 33.7);
    addSign(g, '金鱼馆', 38, 12.6, 0, 23.2, 35.0, '#1f5a58');
    /* 重檐屋顶 */
    var roof1 = add(g, new T.ConeGeometry(78, 20, 4), '#2f6d6c', 0, 40, 0);
    roof1.rotation.y = Math.PI / 4; roof1.scale.z = 0.62;
    add(g, new T.BoxGeometry(34, 8, 20), '#fdf4e7', 0, 54, 0);
    var roof2 = add(g, new T.ConeGeometry(44, 15, 4), '#2f6d6c', 0, 65.5, 0);
    roof2.rotation.y = Math.PI / 4; roof2.scale.z = 0.62;
    add(g, new T.SphereGeometry(3.2, 12, 10), '#e8b75a', 0, 75, 0);
    /* 门前金鱼池（缩至左前方，为鲸鲨馆让出位置） */
    var pond = add(g, new T.CylinderGeometry(25, 27, 2.4, 26), '#c9c0ae', -12, 1.2, 54);
    pond.scale.z = 0.52;
    var pwater = add(g, new T.CylinderGeometry(22.4, 22.4, 0.8, 26), '#5daecb', -12, 2.6, 54, { matOpts: { roughness: 0.2, metalness: 0.1 } });
    pwater.scale.z = 0.52;
    var pring = add(g, new T.TorusGeometry(13, 0.45, 4, 22), '#c9eef8', -12, 3.1, 54, { basic: true, cast: false, receive: false });
    pring.rotation.x = Math.PI / 2; pring.scale.z = 0.52; pring.material.transparent = true; pring.material.opacity = 0.55;
    /* 池中金鱼（游动动画） */
    [[-12, 54, 14, 6, '#f08a3c', 0.6, 0], [-12, 54, 10, 4.4, '#f2b33d', 0.78, 2.1], [-12, 54, 17, 5.4, '#e66b4a', 0.52, 4.2]].forEach(function (f) {
      var fg = makeFish(f[4]);
      fg.scale.setScalar(0.7);
      g.add(fg);
      fish.push({ g: fg, cx: f[0], cz: f[1], rx: f[2], rz: f[3], speed: f[5], phase: f[6] });
    });
    scene.add(g);
    return g;
  }

  function buildAmphibianHouse() {
    var g = new T.Group();
    g.position.set(870 - 800, 0, 580 - 550);
    g.scale.setScalar(1.1);
    /* 方形台基与方形主体（原圆形穹顶馆改为方形现代馆舍） */
    add(g, new T.BoxGeometry(118, 8, 94), '#d9ccb5', 0, 4, 0);
    add(g, new T.BoxGeometry(96, 24, 68), '#f4f1fa', 0, 20, 0);
    /* 紫色檐口与浅坡屋顶 */
    add(g, new T.BoxGeometry(106, 5, 78), '#8a73bd', 0, 34.5, 0);
    var theta = 0.3, halfSpan = 44, plen = halfSpan / Math.cos(theta);
    var rise = plen / 2 * Math.sin(theta);
    [-1, 1].forEach(function (s) {
      var plane = add(g, new T.BoxGeometry(104, 3.2, plen), '#6b58a0', 0, 37 + rise / 2, s * halfSpan / 2);
      plane.rotation.x = s * theta;
      [-24, 24].forEach(function (x) {
        var sk = add(g, new T.BoxGeometry(28, 2.2, 17), '#b9a9ec', x, 37 + rise / 2 + 1.3, s * halfSpan / 2, { matOpts: { roughness: 0.25, metalness: 0.1 } });
        sk.rotation.x = s * theta;
      });
    });
    var ridge = add(g, new T.CylinderGeometry(1.8, 1.8, 106, 8), '#4f3d86', 0, 37 + rise + 0.3, 0);
    ridge.rotation.z = Math.PI / 2;
    /* 门、窗与馆名 */
    add(g, new T.BoxGeometry(18, 20, 5), '#3c3358', 0, 18, 35.8);
    var winMat = new T.MeshStandardMaterial({ color: '#ffe4aa', emissive: '#ffb84d', emissiveIntensity: 0.5, roughness: 0.6 });
    [-31, 31].forEach(function (x) {
      add(g, new T.BoxGeometry(14, 9, 2.2), null, x, 21, 35.0, { mat: winMat });
    });
    add(g, new T.BoxGeometry(40, 10, 1.6), '#3a2f63', 0, 33.8, 39.5);
    addSign(g, '两栖爬行馆', 38, 9.4, 0, 33.8, 40.5, '#4d3d86');
    /* 门口小青蛙 */
    var fg = new T.Group();
    var gm = stdMat('#5c9e5b', { roughness: 0.8 });
    add(fg, new T.SphereGeometry(5.2, 12, 10), null, 0, 4.4, 0, { mat: gm }).scale.set(1.25, 0.85, 1.05);
    add(fg, new T.SphereGeometry(2.2, 10, 8), null, -2.8, 8.6, 2.2, { mat: gm });
    add(fg, new T.SphereGeometry(2.2, 10, 8), null, 2.8, 8.6, 2.2, { mat: gm });
    [-2.8, 2.8].forEach(function (x) {
      add(fg, new T.SphereGeometry(0.8, 8, 8), '#17342a', x, 9, 4.2, { basic: true, cast: false });
    });
    fg.position.set(-38, 0, 62); fg.rotation.y = 0.45; fg.scale.setScalar(1.05);
    g.add(fg);
    scene.add(g);
    return g;
  }

  function makeTiger() {
    var g = new T.Group();
    var orange = stdMat('#e8893f', { roughness: 0.78 });
    var dark = stdMat('#3d2a1c', { roughness: 0.8 });
    var cream = stdMat('#fff3e3', { roughness: 0.85 });
    var body = add(g, new T.SphereGeometry(10.5, 16, 12), null, 0, 13, 0, { mat: orange });
    body.scale.set(1.55, 0.86, 0.84);
    [-8, -2.5, 3.5, 9].forEach(function (x) {
      var s = add(g, new T.BoxGeometry(2, 1.3, 13.6), null, x, 20.6, 0, { mat: dark, cast: false });
      s.rotation.x = 0;
    });
    /* 四肢 */
    [[-9, 6, 5], [-9, 6, -5], [8, 6, 5], [8, 6, -5]].forEach(function (p) {
      add(g, new T.BoxGeometry(4.6, 11, 4.6), '#d9773c', p[0], p[1], p[2], { mat: stdMat('#d9773c', { roughness: 0.8 }) });
    });
    /* 头 */
    add(g, new T.SphereGeometry(7.4, 16, 12), null, 16, 18, 0, { mat: orange });
    add(g, new T.SphereGeometry(2.5, 10, 8), null, 13.4, 25, 4.6, { mat: orange });
    add(g, new T.SphereGeometry(2.5, 10, 8), null, 13.4, 25, -4.6, { mat: orange });
    add(g, new T.SphereGeometry(3.1, 10, 8), null, 21, 16.2, 0, { mat: cream }).scale.set(0.95, 0.8, 0.9);
    add(g, new T.SphereGeometry(1, 8, 8), '#3d2a1c', 23.4, 16.8, 0, { basic: true, cast: false });
    [0.55, -0.55].forEach(function (a) {
      add(g, new T.SphereGeometry(1.1, 8, 8), '#17342a', 19.6, 19.6, Math.sin(a) * 5.6, { basic: true, cast: false });
    });
    /* 尾巴 */
    var tail = add(g, new T.CylinderGeometry(1.4, 2, 13, 8), null, -17.5, 18, 2, { mat: orange });
    tail.rotation.z = 0.95;
    add(g, new T.SphereGeometry(2, 8, 8), null, -22.2, 24, 2, { mat: dark });
    return g;
  }

  function buildTigerHill() {
    var g = new T.Group();
    g.position.set(495 - 800, 0, 465 - 550);
    g.scale.setScalar(1.18);
    var rocks = [
      [0, 28, 0, 40, '#b3a086', 1.15, 0.9, 0.95],
      [-34, 16, 10, 22, '#9c8c74', 1, 0.9, 1],
      [30, 18, -6, 24, '#c1ad92', 1, 0.85, 1],
      [8, 16, 28, 20, '#a8987f', 1.05, 0.85, 0.95],
      [-14, 46, -8, 21, '#bca98e', 1.05, 0.85, 1],
      [16, 44, 10, 17, '#998a72', 1, 0.85, 1],
      [-40, 8, -18, 18, '#a3927a', 1, 0.9, 1],
      [38, 10, -22, 16, '#b7a58c', 1, 0.9, 1]
    ];
    rocks.forEach(function (r, i) {
      var m = add(g, new T.IcosahedronGeometry(r[3], 1), null, r[0], r[1], r[2], {
        mat: stdMat(r[4], { roughness: 0.96, flatShading: true })
      });
      m.scale.set(r[5], r[6], r[7]);
      m.rotation.set(i * 0.7, i * 1.3, i * 0.4);
    });
    /* 洞口 */
    add(g, new T.BoxGeometry(22, 18, 5), '#2d2822', 0, 17, 38.5);
    /* 山顶老虎 */
    var tiger = makeTiger();
    tiger.position.set(-8, 59, 2);
    tiger.rotation.y = -Math.PI / 2 + 0.3;
    tiger.scale.setScalar(1.06);
    g.add(tiger);
    /* 木质铭牌 */
    var board = add(g, new T.BoxGeometry(36, 15, 3), '#6f3f22', 43, 15, 36);
    board.rotation.y = -0.2;
    addSign(g, '虎山', 33, 11, 43.5, 15, 38.2, '#6f3f22', -0.2);
    scene.add(g);
    return g;
  }

  /* ------------- 新增场馆：鲸鲨馆 / 河马池 / 犀牛馆 / 鹤汀湿地（依据实拍图沙盘化） ------------- */
  function makeWhaleSharkStatue() {
    var g = new T.Group();
    var blue = stdMat('#2c7fd0', { roughness: 0.55 });
    var deep = stdMat('#215f9f', { roughness: 0.6 });
    var belly = stdMat('#eaf3fb', { roughness: 0.72 });
    var white = new T.MeshBasicMaterial({ color: 0xffffff });
    var lineMat = new T.MeshBasicMaterial({ color: 0xd8eeff, transparent: true, opacity: 0.5 });
    var eyeMat = new T.MeshBasicMaterial({ color: 0x142c44 });
    var mouthMat = new T.MeshBasicMaterial({ color: 0x0b2440 });
    var cy = 64, a = 14.8, b = 40, cc = 12;
    var body = add(g, new T.SphereGeometry(1, 26, 22), null, 0, cy, 0, { mat: blue });
    body.scale.set(a, b, cc);
    /* 浅色腹部（只露下段，保持蓝色主体与白斑） */
    var bellyMesh = add(g, new T.SphereGeometry(1, 22, 18), null, 0, cy - 10, 1.6, { mat: belly, cast: false });
    bellyMesh.scale.set(a * 0.56, b * 0.64, cc * 0.9);
    /* 张开的嘴与浅蓝唇圈 */
    var mouth = add(g, new T.SphereGeometry(1, 18, 12), null, 0, cy + b - 6.6, 10.4, { mat: mouthMat, cast: false });
    mouth.scale.set(10.8, 3.4, 3.8);
    var lip = add(g, new T.TorusGeometry(10.6, 1.3, 6, 28), null, 0, cy + b - 6.6, 12.4, { mat: stdMat('#6dbdf0', { roughness: 0.5 }) });
    lip.scale.y = 0.36;
    /* 眼睛 */
    [-12.6, 12.6].forEach(function (x) {
      add(g, new T.SphereGeometry(1.7, 10, 8), null, x, cy + 24, 3.2, { mat: eyeMat });
      add(g, new T.SphereGeometry(0.55, 6, 6), null, x * 1.05, cy + 24.4, 4.6, { mat: white, cast: false, receive: false });
    });
    /* 胸鳍：抬到浪尖之上，向两侧舒展 */
    [-1, 1].forEach(function (s) {
      var fin = new T.Group();
      fin.position.set(s * (a - 2), cy + 1, 3.5);
      var fm = add(fin, new T.ConeGeometry(6.6, 30, 6), null, s * 15, 0, 0, { mat: deep });
      fm.rotation.z = s > 0 ? -Math.PI / 2 - 0.5 : Math.PI / 2 + 0.5;
      fm.scale.set(1, 1, 0.4);
      [[5, 3.4], [10, 1.6], [14, 0.2], [8, -1.8], [13, -2.4]].forEach(function (p) {
        add(fin, new T.SphereGeometry(1.15, 6, 6), null, s * p[0], p[1], 3.1, { mat: white, cast: false, receive: false }).scale.set(1.1, 1.1, 0.35);
      });
      g.add(fin);
    });
    /* 背鳍 */
    var dorsal = add(g, new T.ConeGeometry(4.6, 12, 5), null, 0, cy - 3, -cc - 3.4, { mat: deep });
    dorsal.rotation.x = -0.35;
    /* 尾鳍（隐入浪中） */
    [-1, 1].forEach(function (s) {
      var tf = add(g, new T.ConeGeometry(5, 19, 5), null, s * 8, cy - b + 9, -4, { mat: deep });
      tf.rotation.z = s * 1.15; tf.scale.set(1, 1, 0.4);
    });
    /* 白色斑点 */
    var spotGeo = new T.SphereGeometry(1.25, 6, 6);
    for (var iy = 0; iy < 12; iy++) {
      var wy = cy - b + 7 + iy * 6.1;
      var ny = (wy - cy) / b;
      for (var ix = -6; ix <= 6; ix++) {
        var wx = ix * 2.55 + (iy % 2 ? 1.28 : 0);
        var nx = wx / a;
        var rr = nx * nx + ny * ny;
        if (rr > 0.84) continue;
        if (wy > cy + b - 14 && Math.abs(wx) < 10.6) continue;
        if (wy < cy - 16 && Math.abs(wx) < 7.6) continue;
        var wz = cc * Math.sqrt(1 - rr) + 1.2;
        var spot = add(g, spotGeo, null, wx, wy, wz, { mat: white, cast: false, receive: false });
        spot.scale.set(1.0, 1.0, 0.32);
      }
    }
    /* 雕塑表面的网格环线 */
    [cy - 26, cy - 12, cy + 2, cy + 16, cy + 29].forEach(function (wy) {
      var ny = (wy - cy) / b;
      var rr = Math.sqrt(Math.max(0.05, 1 - ny * ny));
      var ring = add(g, new T.TorusGeometry(a * rr + 0.5, 0.26, 4, 30), null, 0, wy, 0, { mat: lineMat, cast: false, receive: false });
      ring.rotation.x = Math.PI / 2;
      ring.scale.y = cc / a;
    });
    return g;
  }

  function buildWhaleSharkHall() {
    var g = new T.Group();
    g.position.set(852 - 800, 0, 792 - 550);
    /* 台基与台阶 */
    add(g, new T.BoxGeometry(72, 5, 48), '#d4c6aa', 0, 2.5, -2);
    add(g, new T.BoxGeometry(20, 1.4, 5), '#cfc2a6', 0, 0.9, 24);
    add(g, new T.BoxGeometry(18, 2.6, 3.4), '#c6b89c', 0, 1.9, 21.4);
    /* 蓝色主体建筑 */
    add(g, new T.BoxGeometry(58, 29, 30), '#2a7cc0', 0, 19.5, -5);
    [-25, 25].forEach(function (x) {
      add(g, new T.CylinderGeometry(11, 11, 29, 14), '#2f86c9', x, 19.5, -5);
    });
    /* 入口门洞（拱形） */
    add(g, new T.BoxGeometry(14, 15, 3), '#0d2f52', 0, 12.5, 11.2, { matOpts: { roughness: 0.4 } });
    var arch = add(g, new T.CylinderGeometry(7, 7, 3, 16, 1, false, 0, Math.PI), '#0d2f52', 0, 20, 11.2, { matOpts: { roughness: 0.4 } });
    arch.rotation.z = Math.PI; arch.rotation.x = Math.PI / 2;
    /* 门楣浪花雨棚 */
    var canopy = add(g, new T.SphereGeometry(8.4, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), '#58c4e0', 0, 22.2, 11.6, { matOpts: { roughness: 0.5 } });
    canopy.scale.set(1.2, 0.62, 0.72);
    addPlaque(g, '鲸鲨馆', 'WHALE SHARK AQUARIUM', 34, 10.6, 0, 28.6, 12.4);
    /* 巨型鲸鲨雕塑 */
    var shark = makeWhaleSharkStatue();
    shark.position.set(0, 17, 1);
    shark.scale.setScalar(0.8);
    shark.rotation.z = 0.05;
    g.add(shark);
    /* 层叠海浪 */
    var waveSpecs = [
      [-29, 15, 9, 11, 5.4, '#2a86c8', 0.5, 2.0],
      [-21, 10, 5, 8.5, 4.6, '#46b9dd', -0.4, 2.2],
      [-25, 24, 5, 12, 5.0, '#5dcbe6', 0.95, 1.9],
      [-15, 18, 6, 9.5, 4.2, '#2e9bd2', -0.7, 2.1],
      [29, 15, 9, 11, 5.4, '#2a86c8', Math.PI - 0.5, 2.0],
      [21, 10, 5, 8.5, 4.6, '#46b9dd', Math.PI + 0.4, 2.2],
      [25, 24, 5, 12, 5.0, '#5dcbe6', Math.PI - 0.95, 1.9],
      [15, 18, 6, 9.5, 4.2, '#2e9bd2', Math.PI + 0.7, 2.1],
      [0, 35, 2, 10.5, 4.2, '#57c9e2', Math.PI / 2, 1.45],
      [-11, 34, 4, 8.4, 3.8, '#3fb0da', 0.5, 1.8],
      [11, 34, 4, 8.4, 3.8, '#3fb0da', Math.PI - 0.5, 1.8]
    ];
    waveSpecs.forEach(function (w) {
      var m = add(g, new T.TorusGeometry(w[3], w[4], 7, 14, w[7]), null, w[0], w[1], w[2], { mat: stdMat(w[5], { roughness: 0.55 }) });
      m.rotation.z = w[6];
    });
    var blobGeo = new T.SphereGeometry(1, 12, 10);
    [[-27, 8, 8, 9, 7, 8, '#2b8fd0'], [27, 8, 8, 9, 7, 8, '#2b8fd0'], [-16, 7, 11, 7, 5.4, 6.5, '#3fb0da'], [16, 7, 11, 7, 5.4, 6.5, '#3fb0da']].forEach(function (b) {
      var m = add(g, blobGeo, null, b[0], b[1], b[2], { mat: stdMat(b[6], { roughness: 0.55 }) });
      m.scale.set(b[3], b[4], b[5]);
    });
    /* 门前小水池 */
    var pool = add(g, new T.CylinderGeometry(9, 10, 2, 18), '#cfc5ad', 24, 1, 24);
    pool.scale.z = 0.66;
    var pw = add(g, new T.CylinderGeometry(7.4, 7.4, 0.8, 18), '#4fa8d8', 24, 2.1, 24, { matOpts: { roughness: 0.18, metalness: 0.1 } });
    pw.scale.z = 0.66;
    scene.add(g);
    return g;
  }

  /* 河马 */
  function makeHippo(ph) {
    var g = new T.Group();
    var skin = stdMat('#847384', { roughness: 0.82 });
    var pink = stdMat('#b59b9e', { roughness: 0.86 });
    var dark = stdMat('#2c2530', { roughness: 0.8 });
    var body = add(g, new T.SphereGeometry(14, 16, 12), null, 0, 7, -2, { mat: skin });
    body.scale.set(1.05, 0.72, 1.52);
    add(g, new T.SphereGeometry(12, 14, 10), null, 0, 2.6, -2, { mat: pink }).scale.set(0.95, 0.42, 1.3);
    var head = new T.Group();
    head.position.set(0, 9, 16);
    add(head, new T.SphereGeometry(10, 14, 12), null, 0, 1, 0, { mat: skin }).scale.set(1.0, 0.86, 0.95);
    add(head, new T.SphereGeometry(9, 14, 10), null, 0, -2.2, 8.6, { mat: pink }).scale.set(1.15, 0.78, 0.82);
    [-3.4, 3.4].forEach(function (x) {
      add(head, new T.SphereGeometry(1.1, 8, 8), null, x, 2.4, 15.2, { mat: dark, cast: false }).scale.set(1.2, 0.6, 0.6);
      add(head, new T.SphereGeometry(2.8, 10, 8), null, x * 1.82, 6.4, 3.0, { mat: skin }).scale.set(1, 0.8, 1);
      add(head, new T.SphereGeometry(1.0, 8, 8), null, x * 1.86, 7.0, 5.3, { mat: dark, cast: false });
    });
    /* 小耳朵 */
    var ears = [];
    [-7.6, 7.6].forEach(function (x) {
      var eg = new T.Group();
      eg.position.set(x, 9.2, -1.4);
      add(eg, new T.SphereGeometry(1.8, 8, 8), null, 0, 1.5, 0, { mat: skin }).scale.set(0.75, 1.25, 0.6);
      ears.push(eg); head.add(eg);
    });
    /* 下颌（开合动画） */
    var jaw = new T.Group();
    jaw.position.set(0, -4.4, 2);
    add(jaw, new T.SphereGeometry(8.4, 12, 8), null, 0, -1.4, 9.4, { mat: pink }).scale.set(1.12, 0.36, 0.95);
    head.add(jaw);
    g.add(head);
    idle.push({ type: 'hippo', obj: head, jaw: jaw, ph: ph || 0 });
    return g;
  }

  function buildHippoPool() {
    var g = new T.Group();
    g.position.set(546 - 800, 0, 700 - 550);
    g.scale.setScalar(1.12);
    /* 外圈草地平台与石质池沿 */
    var pad = add(g, new T.CylinderGeometry(49, 52, 2.4, 30), '#b9c890', 0, 1.2, 0);
    pad.scale.z = 0.8;
    var rim = add(g, new T.TorusGeometry(39, 5.6, 8, 34), '#c9bfae', 0, 4.6, 0);
    rim.scale.set(1, 0.76, 1);
    rim.rotation.x = -Math.PI / 2;
    var water = add(g, new T.CylinderGeometry(38, 38, 1.4, 34), '#4d8f8b', 0, 4.4, 0, {
      matOpts: { roughness: 0.16, metalness: 0.12 }
    });
    water.scale.z = 0.76;
    var ripple = add(g, new T.TorusGeometry(22, 0.5, 4, 26), '#a6e0d4', 0, 5.2, 2, { basic: true, cast: false, receive: false });
    ripple.rotation.x = Math.PI / 2; ripple.scale.set(1, 0.76, 1);
    ripple.material.transparent = true; ripple.material.opacity = 0.55;
    var ripple2 = add(g, new T.TorusGeometry(12, 0.42, 4, 20), '#bdece2', 4, 5.2, 8, { basic: true, cast: false, receive: false });
    ripple2.rotation.x = Math.PI / 2; ripple2.scale.set(1, 0.76, 1);
    ripple2.material.transparent = true; ripple2.material.opacity = 0.45;
    /* 池后假山石与热带绿植 */
    [[-24, 9, -30, 9, '#8f8a80'], [-12, 11, -33, 10, '#a39c90'], [2, 13, -35, 11, '#908a81'], [16, 10, -32, 9, '#a79f93'], [28, 8, -27, 8, '#8d887f']].forEach(function (r, i) {
      var m = add(g, new T.IcosahedronGeometry(r[3], 1), null, r[0], r[1], r[2], { mat: stdMat(r[4], { roughness: 0.95, flatShading: true }) });
      m.scale.set(1.15, 0.9, 0.85); m.rotation.set(i * 0.6, i * 1.1, i * 0.4);
    });
    [[-40, 3, 6, 8], [-42, 2.4, -8, 7], [40, 3, 8, 8], [42, 2.4, -6, 7], [-30, 2.4, -22, 6.5], [34, 2.4, -18, 6.5], [-6, 2.4, -24, 6]].forEach(function (b, i) {
      var m = add(g, new T.IcosahedronGeometry(b[3], 0), null, b[0], b[1], b[2], { mat: stdMat(i % 2 ? '#4f8f5e' : '#63a56f', { roughness: 0.9, flatShading: true }) });
      m.scale.set(1.1, 0.78, 1.05);
    });
    /* 两只河马泡在水里 */
    [[-12, -4.9, -3, 0.5, 0.88, 0.2], [14, -5.4, 5, -0.45, 0.75, 1.7]].forEach(function (h) {
      var hippo = makeHippo(h[5]);
      hippo.scale.setScalar(h[4]);
      hippo.position.set(h[0], h[1], h[2]);
      hippo.rotation.y = h[3];
      g.add(hippo);
    });
    scene.add(g);
    return g;
  }

  /* 犀牛 */
  function makeRhino(opts) {
    opts = opts || {};
    var lying = !!opts.lying;
    var g = new T.Group();
    var grey = stdMat('#817a73', { roughness: 0.92 });
    var dgrey = stdMat('#665f59', { roughness: 0.92 });
    var horn = stdMat('#e9d9b6', { roughness: 0.45 });
    var dark = stdMat('#2a2520', { roughness: 0.8 });
    if (!lying) {
      [[-9, 7], [-9, -8], [9, 7], [9, -8]].forEach(function (p) {
        add(g, new T.CylinderGeometry(4.6, 4.0, 10, 9), null, p[0], 5, p[1], { mat: grey });
        add(g, new T.CylinderGeometry(4.4, 4.6, 2.2, 9), null, p[0], 1.2, p[1], { mat: dgrey });
      });
    } else {
      [-11, 11].forEach(function (x) {
        add(g, new T.SphereGeometry(5, 10, 8), null, x, 4, 9, { mat: dgrey }).scale.set(0.95, 0.58, 1.25);
      });
    }
    var body = add(g, new T.SphereGeometry(15, 16, 12), null, 0, lying ? 13 : 20, 0, { mat: grey });
    body.scale.set(1.05, 0.82, 1.5);
    /* 背甲褶皱 */
    [5, -2].forEach(function (z, i) {
      var fold = add(g, new T.TorusGeometry(14.2, 1.2, 5, 18, Math.PI), null, 0, (lying ? 16 : 23) + i * 0.6, z, { mat: dgrey, cast: false });
      fold.rotation.x = Math.PI / 2; fold.scale.set(1.05, 0.82, 1.1);
    });
    var head = new T.Group();
    head.position.set(0, lying ? 13.5 : 22.5, 19);
    add(head, new T.SphereGeometry(8.2, 14, 12), null, 0, -0.6, 4, { mat: grey }).scale.set(0.95, 0.9, 1.38);
    add(head, new T.SphereGeometry(6.2, 12, 10), null, 0, -4.0, 11.6, { mat: grey }).scale.set(1.0, 0.78, 0.92);
    /* 前后两支角 */
    var h1 = add(head, new T.ConeGeometry(3.0, 12, 8), null, 0, 3.6, 17.6, { mat: horn });
    h1.rotation.x = 0.5;
    var h2 = add(head, new T.ConeGeometry(2.3, 7.2, 8), null, 0, 1.8, 11.8, { mat: horn });
    h2.rotation.x = 0.42;
    [-6.2, 6.2].forEach(function (x) {
      add(head, new T.SphereGeometry(2.2, 8, 8), null, x, 6.2, -0.8, { mat: grey }).scale.set(0.6, 1.0, 0.6);
      add(head, new T.SphereGeometry(1.0, 8, 8), null, x * 0.9, 2.0, 8.3, { mat: dark, cast: false });
      add(head, new T.SphereGeometry(0.8, 8, 8), null, x * 0.55, -2.8, 17.4, { mat: dark, cast: false });
    });
    g.add(head);
    var tail = new T.Group();
    tail.position.set(0, lying ? 19 : 24, -21);
    add(tail, new T.CylinderGeometry(0.9, 0.65, 13, 6), null, 0, -6, -1, { mat: dgrey });
    add(tail, new T.SphereGeometry(1.6, 8, 8), null, 0, -13, -1, { mat: dark });
    g.add(tail);
    idle.push({ type: lying ? 'rhinoLying' : 'rhino', obj: head, ph: opts.ph || 0 });
    idle.push({ type: 'rhinoTail', obj: tail, ph: opts.ph || 0 });
    return g;
  }

  function buildRhinoHouse() {
    var g = new T.Group();
    g.position.set(398 - 800, 0, 724 - 550);
    g.scale.setScalar(1.1);
    /* 场地台基 */
    add(g, new T.BoxGeometry(88, 4, 50), '#cdbd9e', 0, 2, 3);
    /* 馆舍主体：砂石墙面 + 深色瓦顶 */
    add(g, new T.BoxGeometry(68, 28, 26), '#d9c29b', 0, 20, -8);
    [-31, 31].forEach(function (x) {
      add(g, new T.BoxGeometry(4.2, 28, 1.8), '#bfa57c', x, 20, 5.3);
    });
    add(g, new T.BoxGeometry(68, 3, 1.8), '#b89c72', 0, 32.5, 5.3);
    /* 大门 */
    add(g, new T.BoxGeometry(19, 23, 2.2), '#231c17', -9, 17.5, 5.4);
    add(g, new T.BoxGeometry(23, 3.2, 3.2), '#8a6a48', -9, 30.2, 5.8);
    /* 木窗 */
    add(g, new T.BoxGeometry(18, 13, 1.4), '#efe4cd', 18, 23, 5.7);
    add(g, new T.BoxGeometry(15, 10, 1.6), '#5d6e6e', 18, 23, 6.1, { matOpts: { roughness: 0.3 } });
    add(g, new T.BoxGeometry(15, 0.9, 1.9), '#efe4cd', 18, 23, 6.3);
    add(g, new T.BoxGeometry(0.9, 10, 1.9), '#efe4cd', 18, 23, 6.3);
    /* 双坡深色屋顶 */
    var roofMat = stdMat('#4a4039', { roughness: 0.95 });
    var roofF = add(g, new T.BoxGeometry(80, 3, 23), null, 0, 38.6, -8 + 9.6, { mat: roofMat });
    roofF.rotation.x = 0.56;
    var roofB = add(g, new T.BoxGeometry(80, 3, 23), null, 0, 38.6, -8 - 9.6, { mat: roofMat });
    roofB.rotation.x = -0.56;
    add(g, new T.BoxGeometry(82, 3.4, 4.4), '#3b322d', 0, 45.2, -8);
    /* 泥浴场 */
    var mud = add(g, new T.CylinderGeometry(11, 12, 1, 18), '#6d5e47', 2, 4.3, 33, { matOpts: { roughness: 0.3, metalness: 0.1 } });
    mud.scale.z = 0.55;
    var mudRim = add(g, new T.TorusGeometry(11.6, 1.5, 5, 22), '#9b8c74', 2, 4.6, 33);
    mudRim.rotation.x = Math.PI / 2; mudRim.scale.set(1, 0.55, 1);
    /* 原木围栏 */
    for (var i = 0; i < 11; i++) {
      add(g, new T.CylinderGeometry(1.8, 2.0, 11, 7), '#8a6a48', -42 + i * 8.4, 5.5, 44);
      add(g, new T.SphereGeometry(1.9, 8, 6), '#9b7a55', -42 + i * 8.4, 11.2, 44).scale.set(1, 0.5, 1);
    }
    add(g, new T.BoxGeometry(86, 1.6, 1.8), '#9b7a55', 0, 7.6, 44.6);
    add(g, new T.BoxGeometry(86, 1.6, 1.8), '#9b7a55', 0, 4.2, 44.6);
    /* 三头犀牛：一头卧在门口，两头分立左右 */
    var r1 = makeRhino({ lying: true, ph: 0.3 });
    r1.scale.setScalar(0.8); r1.position.set(-7, 0, 20); r1.rotation.y = 0.22; g.add(r1);
    var r2 = makeRhino({ ph: 1.5 });
    r2.scale.setScalar(0.76); r2.position.set(29, 0, 31); r2.rotation.y = -0.85; g.add(r2);
    var r3 = makeRhino({ ph: 2.8 });
    r3.scale.setScalar(0.64); r3.position.set(-33, 0, 32); r3.rotation.y = 0.85; g.add(r3);
    /* 角落灌木与石头 */
    [[-38, 36, 5, 4.4], [37, 38, 4.4, 4.2], [-38, 12, 4.2, 3.8], [40, 16, 4.0, 3.8]].forEach(function (b, i) {
      add(g, new T.IcosahedronGeometry(b[3], 0), null, b[0], b[2], b[1], { mat: stdMat(i % 2 ? '#5c9866' : '#4f8a5b', { roughness: 0.92, flatShading: true }) }).scale.set(1.15, 0.8, 1.05);
    });
    scene.add(g);
    return g;
  }

  /* 鹤类（涉禽） */
  function makeCrane(opts) {
    opts = opts || {};
    var flying = !!opts.flying;
    var g = new T.Group();
    var white = stdMat('#fbfaf3', { roughness: 0.85 });
    var black = stdMat('#2a2f30', { roughness: 0.8 });
    var red = stdMat('#d64535', { roughness: 0.7 });
    var grey = stdMat('#8c8f8a', { roughness: 0.8 });
    var bodyY = flying ? 18 : 17;
    if (!flying) {
      [-1.6, 1.6].forEach(function (x) {
        add(g, new T.CylinderGeometry(0.42, 0.34, 14, 6), black, x, 8, 0);
        add(g, new T.CylinderGeometry(0.3, 0.3, 6, 6), grey, x, 1.8, 1.4).rotation.x = Math.PI / 2;
      });
    }
    var body = add(g, new T.SphereGeometry(5.2, 12, 10), null, 0, bodyY, 0, { mat: white });
    body.scale.set(0.95, 0.78, 1.65);
    add(g, new T.ConeGeometry(2.6, 8, 6), black, 0, bodyY + 1, -9.5, { rx: -Math.PI / 2 - 0.35 }).scale.set(1, 1, 0.5);
    var wings = [];
    if (flying) {
      [-1, 1].forEach(function (side) {
        var wg = new T.Group();
        wg.position.set(side * 4.2, bodyY + 2.2, 0);
        add(wg, new T.BoxGeometry(22, 0.7, 7), null, side * 11, 0, 0, { mat: white });
        add(wg, new T.BoxGeometry(5.5, 0.8, 6.2), black, side * 20.4, 0, 0, { cast: false });
        wg.rotation.z = side * 0.22;
        g.add(wg); wings.push({ g: wg, side: side });
      });
    } else {
      add(g, new T.SphereGeometry(4.6, 10, 8), null, 0, bodyY + 0.8, -1.2, { mat: white }).scale.set(0.5, 0.65, 1.45);
      add(g, new T.SphereGeometry(2.6, 8, 8), null, 0, bodyY + 0.6, -6.4, { mat: black }).scale.set(0.55, 0.35, 1.45);
    }
    var neck = new T.Group();
    neck.position.set(0, flying ? 19 : 19.5, 4.2);
    var n1 = add(neck, new T.CylinderGeometry(1.15, 1.55, 9, 8), null, 0, 4.2, 1.2, { mat: white });
    n1.rotation.x = 0.38;
    var n2 = add(neck, new T.CylinderGeometry(0.95, 1.1, 8, 8), null, 0, 9.2, 2.6, { mat: white });
    n2.rotation.x = 0.95;
    var head = new T.Group();
    head.position.set(0, 12.4, 5.0);
    add(head, new T.SphereGeometry(1.9, 10, 8), null, 0, 0, 0, { mat: white }).scale.set(0.95, 0.9, 1.2);
    add(head, new T.SphereGeometry(1.1, 8, 8), null, 0, 1.3, 0.2, { mat: red }).scale.set(0.9, 0.55, 1.1);
    var beak = add(head, new T.ConeGeometry(0.65, 6.2, 6), null, 0, -0.4, 5.4, { mat: grey });
    beak.rotation.x = Math.PI / 2 + 0.06;
    [-1.35, 1.35].forEach(function (x) {
      add(head, new T.SphereGeometry(0.36, 6, 6), '#141c22', x, 0.2, 1.1, { basic: true, cast: false });
    });
    neck.add(head);
    g.add(neck);
    return { g: g, neck: neck, head: head, wings: wings, flying: flying };
  }

  function makeMistTexture() {
    var c = document.createElement('canvas');
    c.width = 256; c.height = 128;
    var x = c.getContext('2d');
    function blob(cx, cy, r, a) {
      var gr = x.createRadialGradient(cx, cy, 0, cx, cy, r);
      gr.addColorStop(0, 'rgba(255,255,255,' + a + ')');
      gr.addColorStop(0.55, 'rgba(255,255,255,' + (a * 0.5) + ')');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = gr;
      x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill();
    }
    blob(80, 76, 74, 0.9);
    blob(150, 64, 82, 0.82);
    blob(200, 82, 54, 0.65);
    blob(48, 62, 48, 0.5);
    var tx = new T.CanvasTexture(c);
    tx.encoding = T.sRGBEncoding;
    return tx;
  }

  function buildCraneWetland() {
    var g = new T.Group();
    g.position.set(906 - 800, 0, 416 - 550);
    g.scale.setScalar(1.1);
    /* 草甸浅滩 */
    var bank = add(g, new T.CylinderGeometry(50, 54, 4.2, 32), '#8fc06c', 0, 1.4, -2);
    bank.scale.z = 0.6;
    /* 浅水池 */
    var rim = add(g, new T.TorusGeometry(40, 2.2, 6, 34), '#cfc5ad', 0, 3.4, 24);
    rim.scale.set(1, 0.42, 1); rim.rotation.x = -Math.PI / 2;
    var water = add(g, new T.CylinderGeometry(40, 40, 1, 34), '#5ba7a6', 0, 3.6, 24, {
      matOpts: { roughness: 0.14, metalness: 0.1 }
    });
    water.scale.z = 0.42;
    var wring = add(g, new T.TorusGeometry(24, 0.5, 4, 26), '#bfeae2', -4, 4.2, 25, { basic: true, cast: false, receive: false });
    wring.rotation.x = Math.PI / 2; wring.scale.set(1, 0.42, 1);
    wring.material.transparent = true; wring.material.opacity = 0.5;
    /* 草甸花带 */
    var flowerGeo = new T.SphereGeometry(1.25, 6, 5);
    var fcols = ['#e2673a', '#f0a03c', '#e9896f', '#f4d35e', '#f7f1e3'];
    for (var i = 0; i < 34; i++) {
      var ang = i * 2.399, rr = 10 + (i % 7) * 5.2;
      var fx = Math.cos(ang) * rr, fz = -4 + Math.sin(ang) * rr * 0.38;
      if (fz > 6) fz = 6 - (i % 4) * 4;
      add(g, flowerGeo, null, fx, 3.9 + (i % 3) * 0.2, fz, { mat: new T.MeshBasicMaterial({ color: fcols[i % fcols.length] }), cast: false, receive: false });
    }
    /* 池边芦苇 */
    for (var r = 0; r < 12; r++) {
      var rx = -38 + r * 6.9 + (r % 2 ? 2 : 0);
      var rz = 31 - Math.abs(rx) * 0.26 + (r % 3) * 2.4;
      var hgt = 10 + (r % 3) * 2.2;
      add(g, new T.CylinderGeometry(0.5, 0.7, hgt, 5), '#6e9150', rx, 4.4 + hgt / 2, rz);
      add(g, new T.CylinderGeometry(0.95, 0.95, 3, 6), '#7a5a3a', rx, 4.4 + hgt + 1.2, rz);
    }
    /* 背景林：竹丛与树冠 */
    makeBamboo(g, -34, -16, 0.78);
    makeBamboo(g, -18, -22, 0.86);
    makeBamboo(g, 2, -25, 0.8);
    makeBamboo(g, 22, -21, 0.74);
    makeBamboo(g, 36, -14, 0.66);
    /* 鹤：三只站立 + 一只绕飞 */
    [[-19, 3.3, 2, 0.42, 1.0, 0.4], [1, 3.3, -3, -0.25, 1.05, 2.2], [17, 3.3, 5, -1.05, 0.95, 3.6]].forEach(function (c) {
      var cr = makeCrane();
      cr.g.position.set(c[0], c[1], c[2]);
      cr.g.rotation.y = c[3];
      cr.g.scale.setScalar(c[4]);
      g.add(cr.g);
      idle.push({ type: 'crane', obj: cr.neck, ph: c[5] });
    });
    var fly = makeCrane({ flying: true });
    fly.g.scale.setScalar(1.15);
    g.add(fly.g);
    craneFliers.push({ g: fly.g, wings: fly.wings, r: 30, h: 36, speed: 0.32, ph: 1.1 });
    /* 晨雾 */
    var mistTex = makeMistTexture();
    [[-30, 9, 2, 46, 17, 0.66, 0.5, 0.0], [-10, 13, 8, 58, 22, 0.62, 0.4, 1.6], [14, 10, 4, 52, 18, 0.64, 0.45, 3.0], [32, 12, 10, 44, 16, 0.6, 0.5, 4.4], [-22, 8, 22, 48, 15, 0.56, 0.42, 2.3], [8, 10, 20, 54, 16, 0.58, 0.38, 5.2], [28, 13, -12, 46, 18, 0.5, 0.36, 0.9], [0, 8, 14, 40, 12, 0.5, 0.4, 2.8]].forEach(function (m) {
      var mat = new T.SpriteMaterial({ map: mistTex, transparent: true, opacity: m[5], depthWrite: false, depthTest: false, color: 0xffffff });
      var spr = new T.Sprite(mat);
      spr.position.set(m[0], m[1], m[2]);
      spr.scale.set(m[3], m[4], 1);
      spr.renderOrder = 8;
      g.add(spr);
      mists.push({ spr: spr, mat: mat, x0: m[0], z: m[2], base: m[5], amp: m[6], ph: m[7] });
    });
    scene.add(g);
    return g;
  }

  /* 花境点缀：让沙盘边缘与场馆间更有生机 */
  function buildFlowerBeds() {
    var spots = [
      [372, 662, '#f0a03c'], [508, 668, '#e9896f'], [706, 874, '#f4d35e'], [944, 886, '#e2673a'],
      [1212, 462, '#f0a03c'], [1264, 388, '#e9896f'], [452, 678, '#f4d35e'], [1132, 642, '#e2673a'],
      [886, 606, '#e9896f'], [260, 652, '#f0a03c']
    ];
    var g = new T.Group();
    var geo = new T.SphereGeometry(1.5, 6, 5);
    var leafGeo = new T.IcosahedronGeometry(4.6, 0);
    spots.forEach(function (s, si) {
      var cx = s[0], cy = s[1];
      var leaf = add(g, leafGeo, null, cx - 800, 1.8, cy - 550, { mat: stdMat('#5a9665', { roughness: 0.92, flatShading: true }), cast: false });
      leaf.scale.set(1.35, 0.5, 1.0);
      for (var k = 0; k < 9; k++) {
        var a = k * 0.7 + si;
        var rr = 3 + (k % 3) * 3.2;
        var col = k % 3 === 0 ? '#fff7e6' : s[2];
        add(g, geo, null, cx - 800 + Math.cos(a) * rr * 1.6, 3.6 + (k % 2) * 0.8, cy - 550 + Math.sin(a) * rr, {
          mat: new T.MeshBasicMaterial({ color: col }), cast: false, receive: false
        });
      }
    });
    scene.add(g);
  }

  /* ---------------- 植被：阔叶乔木 / 针叶松柏 / 垂柳 / 竹丛 / 灌木，InstancedMesh 合并绘制 ---------------- */
  var forestStats = { trees: 0, broadleaf: 0, conifer: 0, willow: 0, bamboo: 0, shrubs: 0, outer: 0 };
  var parkCtx = null;

  function getParkCtx() {
    if (!parkCtx) {
      var cv = document.createElement('canvas');
      cv.width = 1600; cv.height = 1100;
      parkCtx = cv.getContext('2d');
    }
    return parkCtx;
  }

  function distToSeg(px, py, ax, ay, bx, by) {
    var dx = bx - ax, dy = by - ay;
    var t = ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1);
    t = clamp(t, 0, 1);
    return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
  }

  function distToPoly(px, py, pts) {
    var min = 1e9;
    for (var i = 0; i < pts.length - 1; i++) {
      var d = distToSeg(px, py, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
      if (d < min) min = d;
    }
    return min;
  }

  function buildTrees() {
    var seeded = 20261227;
    function rnd() { seeded = (seeded * 1664525 + 1013904223) >>> 0; return seeded / 4294967296; }

    var parkPath = P(PARK);
    var pctx = getParkCtx();

    /* 主路、次园路、桃花溪的近似折线（用作避让） */
    var MAIN_POLY = [[96,330],[218,330],[224,292],[244,234],[334,208],[1088,204],[1136,204],[1164,232],[1164,286],[1164,878],[1164,900],[1148,910],[1116,911],[468,902],[412,898],[362,878],[324,846],[278,806],[224,750],[224,700],[224,386]];
    var SUB_POLYS = [
      [[612,208],[612,642]],
      [[224,646],[400,644],[612,646],[780,642],[900,646],[1156,648]],
      [[880,206],[880,240]]
    ];
    var STREAM_POLY = [[1128,158],[1180,172],[1240,196],[1290,230],[1330,268],[1364,312],[1394,340],[1414,398],[1428,460],[1438,530],[1440,590],[1428,660],[1404,730],[1360,810],[1316,910],[1268,952],[1196,976],[1120,974]];

    /* 不宜种树的区域：场馆、动物活动场、水池 */
    var BLOCK = [
      [1050, 752, 64], [1048, 858, 46], [712, 314, 68], [796, 712, 44], [852, 792, 50],
      [870, 580, 44], [495, 465, 54], [546, 700, 40], [400, 726, 44], [906, 420, 56],
      [690, 418, 62], [642, 726, 26], [690, 700, 22], [492, 820, 26], [458, 782, 16],
      [656, 828, 24], [702, 830, 20], [546, 846, 24], [508, 870, 14], [356, 522, 24],
      [394, 562, 20], [306, 316, 20], [408, 306, 20], [330, 400, 22], [462, 348, 20],
      [936, 334, 22], [962, 368, 18], [766, 442, 18], [786, 414, 16], [748, 470, 15], [806, 452, 15],
      [944, 598, 26], [974, 800, 20], [1118, 812, 20], [700, 758, 22]
    ];

    function insidePark(x, y) { return pctx.isPointInPath(parkPath, x, y); }
    function isFree(x, y, placed, minGap) {
      if (!insidePark(x, y) || !insidePark(x + 24, y) || !insidePark(x - 24, y) || !insidePark(x, y + 24) || !insidePark(x, y - 24)) return false;
      for (var i = 0; i < BLOCK.length; i++) {
        var b = BLOCK[i], dx = x - b[0], dy = y - b[1], rr = b[2] + 12;
        if (dx * dx + dy * dy < rr * rr) return false;
      }
      /* 入口服务区广场（含停车场）留白 */
      if (x > 1215 && x < 1352 && y > 392 && y < 888) return false;
      if (distToPoly(x, y, MAIN_POLY) < 28) return false;
      for (var s = 0; s < SUB_POLYS.length; s++) if (distToPoly(x, y, SUB_POLYS[s]) < 20) return false;
      if (distToPoly(x, y, STREAM_POLY) < 42) return false;
      for (var t = 0; t < placed.length; t++) {
        var o = placed[t], ox = x - o[0], oy = y - o[1], g = o[3] || minGap;
        if (ox * ox + oy * oy < g * g) return false;
      }
      return true;
    }

    /* ---------- 实例化批次 ---------- */
    var dummy = new T.Object3D();
    var col = new T.Color();
    function Batch(geo, mat, cap, receive) {
      var mesh = new T.InstancedMesh(geo, mat, cap);
      mesh.castShadow = true;
      mesh.receiveShadow = !!receive;
      mesh.frustumCulled = false;
      this.mesh = mesh; this.cap = cap; this.n = 0;
    }
    Batch.prototype.add = function (x, y, z, sx, sy, sz, c, ry, rx, rz) {
      if (this.n >= this.cap) return;
      dummy.position.set(x, y, z);
      dummy.rotation.set(rx || 0, ry || 0, rz || 0);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      this.mesh.setMatrixAt(this.n, dummy.matrix);
      if (c) { col.set(c); this.mesh.setColorAt(this.n, col); }
      this.n++;
    };
    Batch.prototype.finish = function () {
      this.mesh.count = this.n;
      this.mesh.instanceMatrix.needsUpdate = true;
      if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
      if (this.n) scene.add(this.mesh);
    };

    var blobGeo = new T.SphereGeometry(1, 12, 9);
    var coneGeo = new T.ConeGeometry(1, 1, 10);
    var trunkGeo = new T.CylinderGeometry(0.72, 1.05, 1, 8);
    var shrubGeo = new T.SphereGeometry(1, 9, 6);
    var stalkGeo = new T.CylinderGeometry(0.8, 0.95, 1, 6);

    var leafMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88, metalness: 0 });
    var pineMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0, flatShading: true });
    var barkMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, metalness: 0 });
    var shrubMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0 });
    var stalkMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0 });

    var trunks = new Batch(trunkGeo, barkMat, 680, true);
    var canopy = new Batch(blobGeo, leafMat, 4600, false);
    var conifers = new Batch(coneGeo, pineMat, 460, false);
    var shrubs = new Batch(shrubGeo, shrubMat, 1900, false);
    var stalks = new Batch(stalkGeo, stalkMat, 240, false);

    var LEAF = ['#3f8257', '#499060', '#56996b', '#3a7850', '#63a576', '#4d8d63', '#6dae79', '#367048'];
    var PINE = ['#2a7050', '#2f7a56', '#35835c', '#276949', '#3f8c62'];
    var BARK = ['#8a6a48', '#7c5d3e', '#94734f', '#6f5338'];

    function addBroadleaf(x, y, s, tone) {
      var wx = x - 800, wz = y - 550;
      var h = 26 * s;
      trunks.add(wx, h / 2, wz, s * 2.2, h, s * 2.2, BARK[tone % BARK.length], tone * 1.7, 0, 0);
      var base = LEAF[tone % LEAF.length];
      var light = LEAF[(tone + 2) % LEAF.length];
      /* 少量季相色叶树（银杏 / 红枫 / 花树）点缀 */
      if (tone % 19 === 4) { base = '#d9a94a'; light = '#e9c368'; }
      else if (tone % 23 === 7) { base = '#d4865f'; light = '#e3a37d'; }
      else if (tone % 29 === 11) { base = '#e3a9b8'; light = '#f0c4d0'; }
      var r0 = (15 + (tone % 3) * 1.4) * s;
      canopy.add(wx, h + 10 * s, wz, r0 * 1.08, r0 * 0.86, r0 * 1.02, base, tone * 0.9);
      canopy.add(wx - 9 * s, h + 5 * s, wz + 4 * s, r0 * 0.78, r0 * 0.64, r0 * 0.78, base, tone + 0.4);
      canopy.add(wx + 8 * s, h + 6 * s, wz - 5 * s, r0 * 0.72, r0 * 0.6, r0 * 0.74, base, tone + 1.3);
      canopy.add(wx + 2 * s, h + 4 * s, wz + 9 * s, r0 * 0.66, r0 * 0.54, r0 * 0.68, base, tone + 2.1);
      canopy.add(wx - 1 * s, h + 22 * s, wz + 1 * s, r0 * 0.74, r0 * 0.66, r0 * 0.72, light, tone + 0.7);
      canopy.add(wx + 6 * s, h + 19 * s, wz + 2 * s, r0 * 0.5, r0 * 0.44, r0 * 0.5, light, tone + 1.9);
      canopy.add(wx - 6 * s, h + 17 * s, wz - 6 * s, r0 * 0.46, r0 * 0.4, r0 * 0.46, light, tone + 2.6);
    }

    function addConifer(x, y, s, tone) {
      var wx = x - 800, wz = y - 550;
      var h = 14 * s;
      trunks.add(wx, h / 2, wz, s * 1.8, h, s * 1.8, BARK[(tone + 3) % BARK.length], tone);
      var c0 = PINE[tone % PINE.length];
      var c1 = PINE[(tone + 1) % PINE.length];
      [[12, 12.5, 17], [22, 10.2, 16], [32, 8.2, 15], [41, 6.0, 13], [49, 3.8, 11]].forEach(function (L, i) {
        conifers.add(wx, (h - 4 * s) + L[0] * s, wz, L[1] * s, L[2] * s, L[1] * s, i % 2 ? c0 : c1, tone + i * 0.6);
      });
    }

    function addWillow(x, y, s, tone) {
      var wx = x - 800, wz = y - 550;
      var h = 30 * s;
      trunks.add(wx, h / 2, wz, s * 2.4, h, s * 2.4, '#7c6446', tone, 0.1, 0.08);
      var top = h + 6 * s;
      canopy.add(wx, top, wz, 16 * s, 9 * s, 15 * s, '#79b47e', tone);
      canopy.add(wx - 9 * s, top - 2 * s, wz + 3 * s, 10 * s, 7.5 * s, 10 * s, '#8bc08c', tone + 1);
      canopy.add(wx + 8 * s, top - 1 * s, wz - 4 * s, 10.5 * s, 7.5 * s, 10 * s, '#6fae78', tone + 2);
      for (var k = 0; k < 8; k++) {
        var a = k * 0.78 + tone;
        var rr = 13 * s;
        canopy.add(wx + Math.cos(a) * rr, top - 11 * s, wz + Math.sin(a) * rr * 0.9, 2.7 * s, 13 * s, 2.7 * s, k % 2 ? '#93c795' : '#7fb884', a);
      }
    }

    function addShrub(x, y, s, tone) {
      var wx = x - 800, wz = y - 550;
      var g = 2.7 * s;
      shrubs.add(wx, g * 0.74, wz, g, g * 0.86, g, LEAF[(tone + 3) % LEAF.length], tone);
      shrubs.add(wx + g * 0.9, g * 0.6, wz + g * 0.3, g * 0.78, g * 0.7, g * 0.78, LEAF[(tone + 5) % LEAF.length], tone + 1);
      shrubs.add(wx - g * 0.75, g * 0.55, wz - g * 0.4, g * 0.7, g * 0.62, g * 0.7, LEAF[(tone + 1) % LEAF.length], tone + 2);
      if (tone % 11 === 0) {
        shrubs.add(wx + g * 0.2, g * 1.42, wz + g * 0.1, g * 0.52, g * 0.36, g * 0.52, '#f0a6b4', tone);
      }
    }

    function addBamboo(x, y, s, tone) {
      var wx = x - 800, wz = y - 550;
      var n = 7 + (tone % 4);
      for (var k = 0; k < n; k++) {
        var a = k * 2.4 + tone * 0.7;
        var rr = (2 + (k % 3) * 2.3) * s;
        var bx = wx + Math.cos(a) * rr, bz = wz + Math.sin(a) * rr;
        var hh = (26 + (k % 4) * 5) * s;
        stalks.add(bx, hh / 2, bz, 1.1 * s, hh, 1.1 * s, k % 2 ? '#8fae5e' : '#7da24f', a, (k % 3 - 1) * 0.05, (k % 2 ? 0.05 : -0.05));
        canopy.add(bx + 0.4, hh - 1.5 * s, bz, 3.6 * s, 1.9 * s, 3.6 * s, k % 2 ? '#7fbd7f' : '#93cb8d', a);
        canopy.add(bx - 1.5 * s, hh - 6 * s, bz + 1.2 * s, 3.0 * s, 1.5 * s, 3.0 * s, '#6fae72', a + 1);
      }
    }

    /* ---------- 1. 原有 65 处手工点位（保证构图与构图骨架） ---------- */
    var BASE = [
      [330, 188, .9], [540, 170, .95], [756, 168, .9], [972, 180, .92], [1272, 292, .85], [1352, 470, .8],
      [1356, 580, .82], [1290, 860, .8], [212, 730, .8], [184, 492, .85], [292, 838, .78], [360, 884, .78],
      [280, 222, .8], [410, 176, .84], [476, 174, .8], [612, 166, .8], [700, 172, .82], [820, 166, .84],
      [902, 172, .8], [1044, 190, .84], [1132, 216, .8], [206, 398, .78], [190, 556, .8], [204, 626, .78],
      [266, 786, .76], [320, 858, .74], [1340, 400, .78], [1350, 520, .8], [1348, 604, .76], [1328, 720, .78],
      [1300, 822, .76], [1244, 902, .74],
      [288, 356, .72], [300, 452, .74], [290, 566, .76], [360, 330, .7],
      [678, 682, .72], [700, 782, .66], [408, 858, .76], [634, 872, .68], [334, 690, .68], [486, 668, .62], [612, 700, .6],
      [582, 562, .76], [662, 592, .72], [736, 610, .76], [702, 694, .72], [706, 776, .76], [714, 846, .74],
      [660, 482, .74], [744, 488, .72], [848, 262, .72], [886, 472, .76], [990, 482, .72], [1058, 472, .76],
      [1122, 402, .74], [1056, 274, .72],
      [782, 544, .66], [800, 624, .64],
      [962, 842, .68], [1138, 722, .72], [1142, 768, .62], [1112, 892, .68], [1140, 618, .64],
      [838, 466, .64], [978, 434, .62],
      [1232, 432, .72], [1248, 706, .72], [1258, 824, .7], [1322, 596, .7], [1238, 560, .68]
    ];

    var placed = [];
    BASE.forEach(function (t, i) {
      var x = t[0], y = t[1], s = t[2];
      if (x > 1196 && x < 1346 && y > 408 && y < 890) return;
      var nearLake = Math.hypot(x - 690, y - 418) < 118;
      var nearStream = distToPoly(x, y, STREAM_POLY) < 92;
      if (nearLake || nearStream) {
        addWillow(x, y, s, i);
        forestStats.willow++;
      } else if (i % 4 === 1) {
        addConifer(x, y, s, i);
        forestStats.conifer++;
      } else {
        addBroadleaf(x, y, s, i);
        forestStats.broadleaf++;
      }
      placed.push([x, y, s, 30]);
      forestStats.trees++;
    });

    /* ---------- 2. 随机补植：在园区空地内加密林木 ---------- */
    var extra = 0, tries = 0;
    while (extra < 92 && tries < 9000) {
      tries++;
      var x = 140 + rnd() * 1280, y = 136 + rnd() * 840;
      if (!isFree(x, y, placed, 30)) continue;
      var s = 0.62 + rnd() * 0.32;
      var tone = Math.floor(rnd() * 97);
      var nearLake2 = Math.hypot(x - 690, y - 418) < 120;
      var nearStream2 = distToPoly(x, y, STREAM_POLY) < 95;
      if (nearLake2 || nearStream2) {
        addWillow(x, y, s, tone);
        forestStats.willow++;
      } else if (tone % 5 === 0) {
        addConifer(x, y, s, tone);
        forestStats.conifer++;
      } else {
        addBroadleaf(x, y, s, tone);
        forestStats.broadleaf++;
      }
      placed.push([x, y, s, 30]);
      forestStats.trees++;
      extra++;
    }

    /* ---------- 3. 竹丛（熊猫馆后侧、鸟语林周边） ---------- */
    [[1112, 688, 0.95], [1000, 700, 0.85], [1022, 672, 0.75], [790, 334, 0.85], [642, 268, 0.8], [868, 340, 0.72]].forEach(function (b, i) {
      addBamboo(b[0], b[1], b[2], i);
      forestStats.bamboo++;
    });

    /* ---------- 4. 灌木：树脚灌丛 + 空地散植 ---------- */
    var shrubSpots = [];
    placed.forEach(function (t, i) {
      if (rnd() < 0.13) return;
      var n = rnd() < 0.42 ? 2 : 1;
      for (var k = 0; k < n; k++) {
        var a = rnd() * 6.28;
        var rr = (t[2] * 4.4 + 2) + rnd() * 10;
        var sx = t[0] + Math.cos(a) * rr, sy = t[1] + Math.sin(a) * rr;
        if (!insidePark(sx, sy)) continue;
        var ok = true;
        for (var q = 0; q < shrubSpots.length; q++) {
          if (Math.hypot(sx - shrubSpots[q][0], sy - shrubSpots[q][1]) < 14) { ok = false; break; }
        }
        if (!ok) continue;
        shrubSpots.push([sx, sy]);
        addShrub(sx, sy, 0.72 + rnd() * 0.3, i + k);
        forestStats.shrubs++;
      }
    });
    var st = 0;
    while (st < 70 && tries < 14000) {
      tries++;
      var sx2 = 140 + rnd() * 1280, sy2 = 136 + rnd() * 840;
      if (!isFree(sx2, sy2, shrubSpots, 18)) continue;
      shrubSpots.push([sx2, sy2]);
      addShrub(sx2, sy2, 0.7 + rnd() * 0.35, st);
      forestStats.shrubs++;
      st++;
    }

    /* ---------- 5. 园区外围：绿带与环路内侧林带（外围加密，沙盘周边不再空旷） ---------- */
    var maskCv2 = document.createElement('canvas');
    maskCv2.width = SITE.w; maskCv2.height = SITE.h;
    var maskCtx2 = maskCv2.getContext('2d');
    var beltPath2 = new Path2D();
    beltPath2.addPath(P(OUTER_GREEN), new DOMMatrix([1, 0, 0, 1, SITE_OX, SITE_OY]));
    var parkPath2 = new Path2D();
    parkPath2.addPath(P(PARK), new DOMMatrix([1, 0, 0, 1, SITE_OX, SITE_OY]));
    function inBelt2(ox, oy) { return maskCtx2.isPointInPath(beltPath2, ox + SITE_OX, oy + SITE_OY); }
    function inPark2(ox, oy) { return maskCtx2.isPointInPath(parkPath2, ox + SITE_OX, oy + SITE_OY); }
    function outsidePark2(ox, oy, m) {
      if (inPark2(ox, oy)) return false;
      for (var a = 0; a < 8; a++) {
        var ang = a * 0.7854;
        if (inPark2(ox + Math.cos(ang) * m, oy + Math.sin(ang) * m)) return false;
      }
      return true;
    }
    function lakeNear(ox, oy, m) {
      var dx = (ox - LAKE.x) / (LAKE.rx + m), dy = (oy - LAKE.y) / (LAKE.ry + m);
      return dx * dx + dy * dy < 1;
    }
    function waterNear2(ox, oy, m) {
      return lakeNear(ox, oy, m) || distToPoly(ox, oy, STREAM_UP_POLY) < m || distToPoly(ox, oy, STREAM_DOWN_POLY) < m;
    }
    function houseNear2(ox, oy, m) {
      for (var h = 0; h < OUTER_HOUSES.length; h++) {
        var o = OUTER_HOUSES[h];
        if (Math.abs(ox - o[0]) < o[2] * 0.62 + m && Math.abs(oy - o[1]) < o[3] * 0.75 + m) return true;
      }
      return false;
    }
    var outerSpots = [];
    function addOuterTree(ox, oy, tone, nearWater) {
      var s = 0.66 + rnd() * 0.26;
      if (nearWater || lakeNear(ox, oy, 70)) {
        addWillow(ox, oy, s, tone);
        forestStats.willow++;
      } else if (tone % 4 === 0) {
        addConifer(ox, oy, s, tone);
        forestStats.conifer++;
      } else {
        addBroadleaf(ox, oy, s, tone);
        forestStats.broadleaf++;
      }
      outerSpots.push([ox, oy]);
      forestStats.trees++;
      forestStats.outer++;
    }
    /* 5-1 环路与园区之间的环园林带 */
    var oc = 0, ot = 0;
    while (oc < 108 && ot < 12000) {
      ot++;
      var o1x = 62 + rnd() * 1558, o1y = 32 + rnd() * 1044;
      if (ringSD(o1x, o1y) > -42) continue;
      if (!outsidePark2(o1x, o1y, 26) || waterNear2(o1x, o1y, 40) || houseNear2(o1x, o1y, 14)) continue;
      var hit = false;
      for (var k1 = 0; k1 < outerSpots.length; k1++) {
        var dx1 = o1x - outerSpots[k1][0], dy1 = o1y - outerSpots[k1][1];
        if (dx1 * dx1 + dy1 * dy1 < 27 * 27) { hit = true; break; }
      }
      if (hit) continue;
      addOuterTree(o1x, o1y, Math.floor(rnd() * 97), false);
      oc++;
    }
    /* 5-2 外环路外侧的绿带林带 */
    oc = 0; ot = 0;
    while (oc < 74 && ot < 12000) {
      ot++;
      var o2x = -80 + rnd() * 1870, o2y = -36 + rnd() * 1270;
      if (ringSD(o2x, o2y) < 44 || !inBelt2(o2x, o2y)) continue;
      if (!outsidePark2(o2x, o2y, 28) || waterNear2(o2x, o2y, 42) || houseNear2(o2x, o2y, 14)) continue;
      var hit2 = false;
      for (var k2 = 0; k2 < outerSpots.length; k2++) {
        var dx2 = o2x - outerSpots[k2][0], dy2 = o2y - outerSpots[k2][1];
        if (dx2 * dx2 + dy2 * dy2 < 30 * 30) { hit2 = true; break; }
      }
      if (hit2) continue;
      var w2 = distToPoly(o2x, o2y, STREAM_DOWN_POLY) < 86 || distToPoly(o2x, o2y, STREAM_UP_POLY) < 86;
      addOuterTree(o2x, o2y, Math.floor(rnd() * 97), w2);
      oc++;
    }
    /* 5-3 外圈绿篱灌木 */
    oc = 0; ot = 0;
    while (oc < 130 && ot < 9000) {
      ot++;
      var o3x = -70 + rnd() * 1860, o3y = -30 + rnd() * 1250;
      if (!inBelt2(o3x, o3y) || Math.abs(ringSD(o3x, o3y)) < 42) continue;
      if (inPark2(o3x, o3y) || waterNear2(o3x, o3y, 28) || houseNear2(o3x, o3y, 8)) continue;
      addShrub(o3x, o3y, 0.68 + rnd() * 0.36, oc);
      forestStats.shrubs++;
      oc++;
    }

    trunks.finish();
    canopy.finish();
    conifers.finish();
    stalks.finish();
    shrubs.finish();
  }

  /* ------------- 动物模型（低多边形卡通，散养在各片区） ------------- */
  var idle = [];

  function makeGiraffe() {
    var g = new T.Group();
    var yellow = stdMat('#f0be54', { roughness: 0.8 });
    var spot = stdMat('#b3702b', { roughness: 0.85 });
    var dark = stdMat('#5d4326', { roughness: 0.85 });
    [[-9, 5], [-9, -5], [9, 5], [9, -5]].forEach(function (p) {
      add(g, new T.CylinderGeometry(2.1, 1.8, 26, 8), null, p[0], 13, p[1], { mat: yellow });
      add(g, new T.CylinderGeometry(2.2, 2.2, 2.6, 8), null, p[0], 1.5, p[1], { mat: dark });
    });
    var body = add(g, new T.SphereGeometry(11, 16, 12), null, 0, 32, 0, { mat: yellow });
    body.scale.set(1.42, 0.9, 0.85);
    [[-10, 36, 6], [-3, 38, 7.6], [5, 35, 7.6], [11, 37, 6], [-8, 31, 8.2], [2, 30, 8.6], [9, 31, 7.6], [-12, 33, -4.5]].forEach(function (p) {
      var sp = add(g, new T.SphereGeometry(2.6, 8, 8), null, p[0], p[1], p[2], { mat: spot, cast: false });
      sp.scale.set(1, 1.1, 0.4);
    });
    var tail = add(g, new T.CylinderGeometry(1, 0.7, 14, 6), null, -15, 29, -4, { mat: yellow });
    tail.rotation.z = -0.5;
    add(g, new T.SphereGeometry(1.6, 8, 8), null, -19.6, 22.4, -4, { mat: dark });
    var neck = new T.Group();
    neck.position.set(0, 35, 8);
    add(neck, new T.CylinderGeometry(2.6, 4.2, 30, 10), null, 0, 15, 0, { mat: yellow });
    /* 颈背鬃毛 */
    for (var mane = 0; mane < 7; mane++) {
      var my = 4 + mane * 4.2;
      add(neck, new T.ConeGeometry(1.0, 2.6, 5), '#8a5a2a', 0, my, -2.9 - mane * 0.1, { rx: Math.PI / 2, cast: false });
    }
    [[0, 11, 2.8], [1.2, 20, 2.4], [-1, 26, 2.1]].forEach(function (p) {
      var sp = add(neck, new T.SphereGeometry(2.2, 8, 8), null, p[0], p[1], p[2], { mat: spot, cast: false });
      sp.scale.set(1, 0.9, 0.4);
    });
    var head = new T.Group();
    head.position.set(0, 31, 2);
    var hb = add(head, new T.SphereGeometry(5.6, 14, 12), null, 0, 0, 3, { mat: yellow });
    hb.scale.set(0.95, 0.92, 1.35);
    add(head, new T.SphereGeometry(3.6, 10, 10), null, 0, -1.2, 9.6, { mat: spot }).scale.set(1, 0.85, 1.05);
    [-2.6, 2.6].forEach(function (x) {
      add(head, new T.CylinderGeometry(0.8, 1.0, 5.5, 6), null, x, 7.4, -0.5, { mat: dark });
      add(head, new T.SphereGeometry(1.3, 8, 8), null, x, 10.4, -0.5, { mat: dark });
      var ear = add(head, new T.SphereGeometry(2.6, 8, 8), null, x * 2.0, 4.4, -1.2, { mat: yellow });
      ear.scale.set(0.35, 1, 0.7);
    });
    [-3.2, 3.2].forEach(function (x) {
      add(head, new T.SphereGeometry(1.0, 10, 8), '#1d2622', x, 2.2, 4.2, { basic: true, cast: false, receive: false });
      add(head, new T.SphereGeometry(0.36, 8, 6), '#ffffff', x * 1.04, 2.52, 4.92, { basic: true, cast: false, receive: false });
      add(head, new T.SphereGeometry(0.45, 8, 6), '#5d4326', x * 0.55, 0.1, 12.55, { basic: true, cast: false, receive: false });
    });
    neck.add(head);
    g.add(neck);
    idle.push({ type: 'giraffe', obj: neck, ph: 0.4 });
    return g;
  }

  function makeElephant() {
    var g = new T.Group();
    var grey = stdMat('#98a2ab', { roughness: 0.88 });
    var dgrey = stdMat('#7b858e', { roughness: 0.88 });
    var ivory = stdMat('#fbf4e2', { roughness: 0.5 });
    [[-9, 6], [-9, -6], [9, 6], [9, -6]].forEach(function (p) {
      add(g, new T.CylinderGeometry(4.4, 5.0, 15, 12), null, p[0], 7.5, p[1], { mat: grey });
      add(g, new T.CylinderGeometry(5.0, 5.0, 2.2, 12), null, p[0], 1.2, p[1], { mat: dgrey });
      [-2.5, 0, 2.5].forEach(function (dx) {
        add(g, new T.SphereGeometry(1.15, 8, 6), '#e8dfc8', p[0] + dx, 1.0, p[1] + 4.6, { cast: false }).scale.set(1, 0.7, 0.8);
      });
    });
    /* 尾巴与尾毛 */
    add(g, new T.CylinderGeometry(1.5, 0.9, 14, 8), null, 0, 22, -14.5, { mat: grey }).rotation.x = -0.42;
    add(g, new T.SphereGeometry(1.9, 8, 8), '#3f4348', 0, 15.6, -17.6, { cast: false }).scale.set(1, 1.5, 1);
    var body = add(g, new T.SphereGeometry(14, 18, 14), null, 0, 25, -1, { mat: grey });
    body.scale.set(1.35, 1.0, 0.98);
    var head = add(g, new T.SphereGeometry(9.4, 14, 12), null, 0, 29, 13, { mat: grey });
    head.scale.set(1.0, 1.02, 0.95);
    [-11, 11].forEach(function (x) {
      var ear = add(g, new T.SphereGeometry(8.4, 12, 10), null, x, 31, 10, { mat: dgrey });
      ear.scale.set(0.26, 1.05, 0.92);
      ear.rotation.y = x > 0 ? -0.35 : 0.35;
    });
    [-3.6, 3.6].forEach(function (x) {
      add(g, new T.SphereGeometry(1.1, 10, 8), '#1d2622', x, 32, 21.4, { basic: true, cast: false, receive: false });
      add(g, new T.SphereGeometry(0.4, 8, 6), '#ffffff', x * 1.04, 32.35, 22.3, { basic: true, cast: false, receive: false });
    });
    /* 象牙 */
    [-4.2, 4.2].forEach(function (x) {
      var tk = add(g, new T.ConeGeometry(1.4, 9, 6), null, x, 23.6, 22, { mat: ivory });
      tk.rotation.x = 2.55; tk.rotation.z = x > 0 ? -0.25 : 0.25;
    });
    /* 鼻子（可摆动） */
    var trunk = new T.Group();
    trunk.position.set(0, 26.5, 20);
    add(trunk, new T.CylinderGeometry(2.4, 3.6, 12, 8), null, 0, -4, 2, { mat: grey }).rotation.x = 0.28;
    add(trunk, new T.CylinderGeometry(1.7, 2.4, 10, 8), null, 0, -11, 4.6, { mat: grey }).rotation.x = 0.12;
    add(trunk, new T.CylinderGeometry(1.3, 1.7, 7, 8), null, 0, -16.4, 5.2, { mat: dgrey }).rotation.x = -0.35;
    g.add(trunk);
    idle.push({ type: 'elephant', obj: trunk, ph: 1.4 });
    return g;
  }

  function makeZebra() {
    var g = new T.Group();
    var white = stdMat('#f7f4ec', { roughness: 0.85 });
    var black = stdMat('#2c3034', { roughness: 0.85 });
    [[-8, 4.6], [-8, -4.6], [8, 4.6], [8, -4.6]].forEach(function (p) {
      add(g, new T.CylinderGeometry(1.9, 1.7, 20, 10), null, p[0], 10, p[1], { mat: white });
      add(g, new T.CylinderGeometry(2.0, 2.1, 2.4, 10), null, p[0], 1.3, p[1], { mat: black });
      [6, 11, 16].forEach(function (yy) {
        add(g, new T.CylinderGeometry(2.0, 2.1, 1.5, 10), null, p[0], yy, p[1], { mat: black, cast: false });
      });
    });
    var body = add(g, new T.SphereGeometry(10.5, 18, 14), null, 0, 26, 0, { mat: white });
    body.scale.set(1.42, 0.9, 0.82);
    /* 斑纹：沿躯干横切的深色薄片 */
    [-11.5, -6.5, -1.5, 3.5, 8.5].forEach(function (x) {
      var f = Math.sqrt(Math.max(0.22, 1 - Math.pow(x / 14.7, 2)));
      var st = add(g, new T.BoxGeometry(1.9, 18.9 * f + 0.5, 17.2 * f + 0.5), null, x, 26, 0, { mat: black, cast: false });
      st.scale.set(1, 0.92, 0.86);
    });
    /* 鬃毛 */
    add(g, new T.BoxGeometry(20, 3.2, 2.2), null, 0, 36.8, 0, { mat: black });
    add(g, new T.CylinderGeometry(3.2, 5.2, 15, 10), null, 12, 34, 2, { mat: white }).rotation.z = -0.55;
    var head = add(g, new T.SphereGeometry(5.0, 12, 10), null, 19, 41, 4, { mat: white });
    head.scale.set(1.35, 0.9, 0.9);
    add(g, new T.SphereGeometry(3.0, 10, 8), null, 24.5, 39.4, 4.4, { mat: black }).scale.set(0.9, 0.8, 0.85);
    add(g, new T.BoxGeometry(2.6, 5, 1.4), null, 17.6, 47.2, 3.6, { mat: black });
    [-2.4].forEach(function (x) {
      add(g, new T.SphereGeometry(0.95, 10, 8), '#1d2622', 21.4, 43.2, 7.4, { basic: true, cast: false });
      add(g, new T.SphereGeometry(0.34, 8, 6), '#ffffff', 21.9, 43.55, 8.1, { basic: true, cast: false });
    });
    var tail = add(g, new T.CylinderGeometry(1.0, 0.6, 13, 6), null, -14.5, 24, -3, { mat: white });
    tail.rotation.z = -0.35;
    add(g, new T.SphereGeometry(1.7, 8, 8), null, -17.4, 17.4, -3, { mat: black });
    idle.push({ type: 'zebra', obj: head, ph: 2.2 });
    return g;
  }

  function makeDeer() {
    var g = new T.Group();
    var brown = stdMat('#c98c4e', { roughness: 0.85 });
    var cream = stdMat('#f3e2c4', { roughness: 0.88 });
    var antler = stdMat('#8a6a44', { roughness: 0.8 });
    [[-7, 4], [-7, -4], [7, 4], [7, -4]].forEach(function (p) {
      add(g, new T.CylinderGeometry(1.6, 1.25, 22, 8), null, p[0], 11, p[1], { mat: brown });
      add(g, new T.CylinderGeometry(1.4, 1.4, 2, 8), null, p[0], 1.1, p[1], { mat: stdMat('#5a4030', { roughness: 0.88 }) });
    });
    var body = add(g, new T.SphereGeometry(9.5, 14, 12), null, 0, 25, 0, { mat: brown });
    body.scale.set(1.4, 0.92, 0.82);
    add(g, new T.SphereGeometry(6.2, 12, 10), null, 0, 23.6, 4.2, { mat: cream }).scale.set(1.1, 0.9, 0.6);
    [[-8, 29, 4.5], [-3, 30.5, 6.6], [3, 29, 7.2], [8, 30, 5], [-5, 25, 7.2], [4, 24.6, 7.2]].forEach(function (p) {
      add(g, new T.SphereGeometry(1.25, 8, 8), '#f8ecd4', p[0], p[1], p[2], { basic: true, cast: false }).scale.set(1, 1, 0.5);
    });
    add(g, new T.SphereGeometry(2.2, 8, 8), '#f8ecd4', -9.5, 27.5, -4, { basic: true, cast: false });
    var neck = new T.Group();
    neck.position.set(0, 28, 6);
    add(neck, new T.CylinderGeometry(3.0, 4.2, 16, 10), null, 0, 8, 2, { mat: brown }).rotation.x = 0.35;
    var head = new T.Group();
    head.position.set(0, 17, 5);
    var hb = add(head, new T.SphereGeometry(4.8, 12, 10), null, 0, 0, 2, { mat: brown });
    hb.scale.set(0.95, 0.95, 1.35);
    add(head, new T.SphereGeometry(2.6, 10, 8), null, 0, -1.4, 7.6, { mat: cream }).scale.set(1, 0.85, 1);
    add(head, new T.SphereGeometry(1.3, 8, 8), '#2a2018', 0, -1.6, 10.0, { basic: true, cast: false });
    [-2.6, 2.6].forEach(function (x) {
      var ear = add(head, new T.SphereGeometry(2.8, 8, 8), null, x * 1.9, 3.4, -0.6, { mat: brown });
      ear.scale.set(0.4, 1.1, 0.7);
      ear.rotation.z = x > 0 ? -0.5 : 0.5;
      /* 鹿角 */
      var a1 = add(head, new T.CylinderGeometry(0.7, 0.9, 11, 6), null, x, 9, -1, { mat: antler });
      a1.rotation.z = x > 0 ? -0.35 : 0.35;
      var a2 = add(head, new T.CylinderGeometry(0.55, 0.7, 7, 6), null, x * 2.2, 12.4, -2, { mat: antler });
      a2.rotation.z = x > 0 ? -0.9 : 0.9;
      var a3 = add(head, new T.CylinderGeometry(0.5, 0.65, 6, 6), null, x * 1.4, 10.8, 1.6, { mat: antler });
      a3.rotation.x = 0.9; a3.rotation.z = x > 0 ? -0.3 : 0.3;
      add(head, new T.SphereGeometry(0.9, 8, 8), '#1d2622', x * 2.2, 0.8, 4.6, { basic: true, cast: false });
    });
    neck.add(head);
    g.add(neck);
    idle.push({ type: 'deer', obj: neck, ph: 3.1 });
    return g;
  }

  function makeLion(opts) {
    var female = !!(opts && opts.female);
    var g = new T.Group();
    var gold = stdMat(female ? '#e0ab62' : '#dea04a', { roughness: 0.82 });
    var mane = stdMat('#8e4a1d', { roughness: 0.92 });
    var cream = stdMat('#f7e4bd', { roughness: 0.88 });
    [[-8, 4.6], [-8, -4.6], [8, 4.6], [8, -4.6]].forEach(function (p) {
      add(g, new T.CylinderGeometry(3.0, 2.6, 13, 10), null, p[0], 6.5, p[1], { mat: gold });
      add(g, new T.SphereGeometry(2.8, 10, 8), null, p[0] + 0.6, 1.8, p[1] + 0.4, { mat: cream });
      [-1.5, 0, 1.5].forEach(function (dx) {
        add(g, new T.SphereGeometry(0.85, 8, 6), cream, p[0] + 0.6 + dx, 1.3, p[1] + 2.6, { cast: false }).scale.set(0.85, 0.8, 1.1);
      });
    });
    var body = add(g, new T.SphereGeometry(10.5, 18, 14), null, 0, 18, 0, { mat: gold });
    body.scale.set(female ? 1.3 : 1.4, 0.95, 0.86);
    var head = new T.Group();
    head.position.set(15, 25, 2.5);
    add(head, new T.SphereGeometry(female ? 7.2 : 8.6, 16, 12), null, 0, 0, 0, { mat: female ? gold : mane });
    var face = add(head, new T.SphereGeometry(6.4, 16, 12), null, 2.6, 0.4, 2.4, { mat: gold });
    face.scale.set(0.9, 0.95, 0.95);
    add(head, new T.SphereGeometry(3.0, 12, 8), null, 6.2, -1.8, 4.6, { mat: cream }).scale.set(0.85, 0.75, 0.8);
    add(head, new T.SphereGeometry(1.3, 10, 8), '#3b2416', 8.0, -0.8, 6.0, { basic: true, cast: false });
    [3.6, -1.4].forEach(function (z) {
      add(head, new T.SphereGeometry(1.0, 10, 8), '#1d2622', 5.2, 2.2, 3.6 + z * 0.82, { basic: true, cast: false });
      add(head, new T.SphereGeometry(0.32, 8, 6), '#ffffff', 5.45, 2.5, 3.9 + z * 0.86, { basic: true, cast: false });
      var ear = add(head, new T.SphereGeometry(2.0, 10, 8), null, 0, 5.6, z * 0.78, { mat: female ? gold : mane });
      ear.scale.set(0.7, 0.8, 0.8);
    });
    g.add(head);
    var tail = new T.Group();
    tail.position.set(-14, 20, 0);
    add(tail, new T.CylinderGeometry(0.9, 1.1, 14, 8), null, -5, 3, 0, { mat: gold }).rotation.z = 1.1;
    add(tail, new T.SphereGeometry(2.4, 10, 8), null, -11.5, 8.2, 0, { mat: mane });
    g.add(tail);
    idle.push({ type: 'lion', obj: tail, ph: 0.8 });
    idle.push({ type: 'lionhead', obj: head, ph: female ? 1.6 : 0.8 });
    return g;
  }

  function makeMonkey() {
    var g = new T.Group();
    var fur = stdMat('#8a5a36', { roughness: 0.9 });
    var tan = stdMat('#e9c9a0', { roughness: 0.88 });
    var body = add(g, new T.SphereGeometry(5.4, 12, 10), null, 0, 7, 0, { mat: fur });
    body.scale.set(1, 1.18, 0.9);
    add(g, new T.SphereGeometry(3.6, 10, 8), null, 0, 6.8, 3.4, { mat: tan }).scale.set(0.95, 1.1, 0.5);
    var head = add(g, new T.SphereGeometry(4.3, 12, 10), null, 0, 15.6, 0.6, { mat: fur });
    add(g, new T.SphereGeometry(3.0, 10, 8), null, 0, 14.8, 3.3, { mat: tan }).scale.set(1.05, 0.95, 0.55);
    [-3.8, 3.8].forEach(function (x) {
      var ear = add(g, new T.SphereGeometry(1.9, 8, 8), null, x, 16.4, 0.4, { mat: fur });
      ear.scale.set(0.55, 1, 0.7);
      add(g, new T.SphereGeometry(1.2, 8, 8), null, x, 16.4, 1.4, { mat: tan }).scale.set(0.45, 0.85, 0.6);
      add(g, new T.SphereGeometry(0.75, 8, 8), '#1d2622', x * 0.55, 16.4, 4.4, { basic: true, cast: false });
      /* 手臂 */
      add(g, new T.CylinderGeometry(1.5, 1.3, 9, 8), null, x * 0.9, 8.6, 2.6, { mat: fur }).rotation.x = 0.8;
      add(g, new T.SphereGeometry(1.6, 8, 8), null, x * 0.9, 4.6, 5.4, { mat: tan });
    });
    add(g, new T.SphereGeometry(1.1, 8, 8), '#5a3a26', 0, 14.2, 4.9, { basic: true, cast: false }).scale.set(1.4, 0.8, 0.7);
    /* 腿与尾巴 */
    [-2.8, 2.8].forEach(function (x) {
      add(g, new T.CylinderGeometry(1.6, 1.5, 8, 8), null, x, 4.8, 2.2, { mat: fur }).rotation.x = 1.15;
      add(g, new T.SphereGeometry(1.7, 8, 8), null, x, 2.4, 5.6, { mat: tan });
    });
    var tailG = new T.Group();
    var last = null;
    for (var k = 0; k < 6; k++) {
      var seg = add(tailG, new T.SphereGeometry(1.5 - k * 0.12, 8, 8), null, -1 - k * 2.6, 2 - k * 2.2 + k * k * 0.32, -2 - k * 1.1, { mat: fur, cast: false });
    }
    tailG.position.set(0, 6, -2);
    g.add(tailG);
    return g;
  }

  function makePeacock() {
    var g = new T.Group();
    var blue = stdMat('#2e78bd', { roughness: 0.55, metalness: 0.15 });
    var green = stdMat('#3aa56b', { roughness: 0.6, metalness: 0.12 });
    var deep = stdMat('#1f5c8c', { roughness: 0.6 });
    var gold = stdMat('#f3c84b', { roughness: 0.5 });
    [[-2.4, 0], [2.4, 0]].forEach(function (p) {
      add(g, new T.CylinderGeometry(0.7, 0.6, 9, 6), gold, p[0], 4.5, p[1]);
      [[-1.5, 0], [0.2, 1.4], [1.5, -0.4]].forEach(function (t) {
        add(g, new T.ConeGeometry(0.5, 3, 4), gold, p[0] + t[0], 0.4, t[1]);
      });
    });
    var body = add(g, new T.SphereGeometry(5.4, 12, 10), null, 0, 12.5, 0, { mat: blue });
    body.scale.set(0.95, 1.28, 1.0);
    var neck = add(g, new T.CylinderGeometry(1.7, 2.6, 10, 10), null, 0, 21, 1.4, { mat: deep });
    neck.rotation.x = 0.18;
    var head = add(g, new T.SphereGeometry(2.9, 12, 10), null, 0, 26.4, 2.6, { mat: blue });
    add(g, new T.ConeGeometry(1.2, 4, 6), gold, 0, 25.6, 6.2, { rx: Math.PI / 2 });
    [-1.2, 0, 1.2].forEach(function (x) {
      add(g, new T.CylinderGeometry(0.28, 0.3, 4.6, 5), null, x, 30.6, 2.4, { mat: deep });
      add(g, new T.SphereGeometry(0.75, 6, 6), gold, x, 33, 2.4);
    });
    [-1.9].forEach(function (x) {
      add(g, new T.SphereGeometry(0.6, 8, 8), '#141c22', x * 0.9, 27.2, 5.1, { basic: true, cast: false });
    });
    /* 开屏尾羽（可轻晃） */
    var fan = new T.Group();
    fan.position.set(0, 13.5, -3.6);
    for (var i = 0; i < 15; i++) {
      var a = (i - 7) * 0.155;
      var feather = new T.Group();
      var blade = add(feather, new T.SphereGeometry(2.6, 10, 8), null, 0, 13, 0, { mat: i % 2 ? green : '#48b57a', cast: false });
      blade.scale.set(0.68, 5.4, 0.28);
      var tip = add(feather, new T.SphereGeometry(1.9, 10, 8), null, 0, 25, 0.5, { mat: deep, cast: false });
      tip.scale.set(0.85, 1.05, 0.3);
      add(feather, new T.SphereGeometry(1.05, 8, 8), gold, 0, 25.4, 1.4, { cast: false });
      add(feather, new T.SphereGeometry(0.55, 8, 8), deep, 0, 25.4, 1.95, { basic: true, cast: false });
      feather.rotation.x = -0.34;
      feather.rotation.z = a;
      fan.add(feather);
    }
    g.add(fan);
    idle.push({ type: 'peacock', obj: fan, ph: 0.2 });
    return g;
  }

  function makeSwan() {
    var g = new T.Group();
    var white = stdMat('#ffffff', { roughness: 0.8 });
    var orange = stdMat('#f08a3c', { roughness: 0.6 });
    var dark = stdMat('#262c2e', { roughness: 0.7 });
    var body = add(g, new T.SphereGeometry(6.4, 14, 10), null, 0, 5.4, 0, { mat: white });
    body.scale.set(1, 0.72, 1.55);
    [-4.8].forEach(function (x) {
      var wing = add(g, new T.SphereGeometry(6.0, 12, 8), null, x, 7.4, -0.6, { mat: white });
      wing.scale.set(0.34, 0.72, 1.4);
    });
    add(g, new T.ConeGeometry(3.0, 7, 6), white, 0, 7.2, -8.4, { rx: -Math.PI / 2 - 0.5 });
    var neck = new T.Group();
    neck.position.set(0, 9, 6.4);
    var n1 = add(neck, new T.CylinderGeometry(1.1, 1.7, 10, 8), null, 0, 3.6, 1.8, { mat: white });
    n1.rotation.x = 0.42;
    var n2 = add(neck, new T.CylinderGeometry(0.95, 1.1, 6.4, 8), null, 0, 9.6, 4.4, { mat: white });
    n2.rotation.x = -0.18;
    var head = add(neck, new T.SphereGeometry(2.3, 10, 8), null, 0, 13.2, 5.6, { mat: white });
    head.scale.set(0.9, 0.9, 1.25);
    add(neck, new T.ConeGeometry(1.1, 4.2, 6), orange, 0, 12.6, 9.6, { rx: Math.PI / 2 });
    add(neck, new T.SphereGeometry(1.3, 8, 8), dark, 0, 13.2, 7.8, { rx: 0.3 }).scale.set(0.75, 0.75, 0.8);
    [-1.5].forEach(function (x) {
      add(neck, new T.SphereGeometry(0.55, 8, 8), '#141c22', x * 0.85, 14.0, 6.6, { basic: true, cast: false });
    });
    g.add(neck);
    /* 水面涟漪 */
    var ring = add(g, new T.TorusGeometry(10, 0.5, 4, 24), '#ffffff', 0, 0.9, 0, { basic: true, cast: false, receive: false });
    ring.rotation.x = Math.PI / 2;
    ring.material.transparent = true; ring.material.opacity = 0.55;
    g.userData.neck = neck;
    return g;
  }

  function makeFlamingo() {
    var g = new T.Group();
    var pink = stdMat('#f48fae', { roughness: 0.8 });
    var deep = stdMat('#e0668c', { roughness: 0.8 });
    var dark = stdMat('#2c2a2c', { roughness: 0.7 });
    add(g, new T.CylinderGeometry(0.55, 0.55, 15, 6), deep, 0, 7.5, 0);
    add(g, new T.CylinderGeometry(0.55, 0.55, 15, 6), deep, 1.2, 7.5, 0.6);
    var body = add(g, new T.SphereGeometry(5.6, 12, 10), null, 0, 18, 0.6, { mat: pink });
    body.scale.set(0.95, 0.85, 1.45);
    add(g, new T.ConeGeometry(2.4, 6, 6), deep, 0, 18.8, -7.4, { rx: -Math.PI / 2 - 0.4 });
    var wing = add(g, new T.SphereGeometry(5.0, 12, 8), null, -3.6, 19.2, -0.4, { mat: deep });
    wing.scale.set(0.32, 0.7, 1.3);
    var neck = new T.Group();
    neck.position.set(0, 21.6, 4.6);
    add(neck, new T.CylinderGeometry(0.9, 1.5, 8.4, 8), null, 0, 3.4, 1.2, { mat: pink }).rotation.x = 0.28;
    add(neck, new T.CylinderGeometry(0.85, 0.95, 7, 8), null, 0, 9.6, 1.6, { mat: pink }).rotation.x = 0.85;
    var head = add(neck, new T.SphereGeometry(2.1, 10, 8), null, 0, 11.4, 4.4, { mat: pink });
    head.scale.set(0.9, 0.92, 1.15);
    add(neck, new T.ConeGeometry(0.9, 4.4, 6), '#f7c9b0', 0, 10.4, 7.6, { rx: Math.PI / 2 + 0.55 });
    add(neck, new T.SphereGeometry(0.95, 8, 8), dark, 0, 10.0, 9.4, { rx: 0.6 });
    add(neck, new T.SphereGeometry(0.45, 8, 8), '#141c22', -1.0, 12.2, 5.4, { basic: true, cast: false });
    g.add(neck);
    g.userData.neck = neck;
    return g;
  }

  function makeCrocodile() {
    var g = new T.Group();
    var olive = stdMat('#6f8f4b', { roughness: 0.85 });
    var belly = stdMat('#c7b77a', { roughness: 0.88 });
    var dark = stdMat('#3e512b', { roughness: 0.85 });
    var body = add(g, new T.SphereGeometry(7.2, 14, 10), null, 0, 4.2, 0, { mat: olive });
    body.scale.set(1.15, 0.55, 2.15);
    add(g, new T.SphereGeometry(5.6, 12, 8), null, 0, 1.9, 1, { mat: belly }).scale.set(1.05, 0.4, 1.9);
    /* 背嵴 */
    for (var i = 0; i < 6; i++) {
      add(g, new T.ConeGeometry(1.25, 3.2, 4), dark, 0, 9.2 - i * 0.45, 8 - i * 3.0, { cast: false });
    }
    /* 体侧两列小鳞棘 */
    for (var s = 0; s < 5; s++) {
      [-5.2, 5.2].forEach(function (x) {
        add(g, new T.ConeGeometry(0.9, 2.0, 4), dark, x, 6.9 - s * 0.16, 9 - s * 3.4, { cast: false });
      });
    }
    /* 尾 */
    var tailG = new T.Group();
    tailG.position.set(0, 3.8, -14);
    add(tailG, new T.ConeGeometry(4.6, 18, 8), olive, 0, 0, 0, { rx: -Math.PI / 2 + 0.22 });
    add(tailG, new T.ConeGeometry(2.6, 10, 6), dark, 0, 0.4, -1, { rx: -Math.PI / 2 + 0.22, cast: false });
    g.add(tailG);
    /* 四肢 */
    [[-6.5, 7.5], [6.5, 7.5], [-6.5, -6.5], [6.5, -6.5]].forEach(function (p) {
      var leg = add(g, new T.SphereGeometry(2.7, 8, 8), olive, p[0], 2.6, p[1]);
      leg.scale.set(1, 0.55, 1.25);
      add(g, new T.SphereGeometry(1.7, 8, 8), dark, p[0] + (p[0] > 0 ? 1.4 : -1.4), 1.3, p[1] + 1.8).scale.set(1, 0.5, 1.3);
    });
    /* 头与可开合的上颚 */
    var head = new T.Group();
    head.position.set(0, 4.6, 13.6);
    add(head, new T.SphereGeometry(5.4, 14, 10), null, 0, 0, 2, { mat: olive }).scale.set(0.95, 0.58, 1.6);
    [-2.2, 2.2].forEach(function (x) {
      add(head, new T.SphereGeometry(1.9, 8, 8), olive, x, 2.8, 1.2);
      add(head, new T.SphereGeometry(0.85, 8, 8), '#f0d264', x, 3.6, 2.4, { basic: true, cast: false });
      add(head, new T.SphereGeometry(0.42, 8, 8), '#141c22', x, 3.7, 2.9, { basic: true, cast: false });
      add(head, new T.SphereGeometry(0.55, 8, 8), dark, x, 1.2, 7.2, { basic: true, cast: false });
    });
    var jaw = new T.Group();
    jaw.position.set(0, -1.2, 2);
    add(jaw, new T.SphereGeometry(4.6, 12, 8), null, 0, -0.8, 4.4, { mat: belly }).scale.set(0.9, 0.34, 1.8);
    for (var k = 0; k < 5; k++) {
      [-2.6, 2.6].forEach(function (x) {
        add(jaw, new T.ConeGeometry(0.55, 2.2, 5), '#fffaf0', x, 0.7, 1.4 + k * 1.6, { cast: false });
      });
    }
    head.add(jaw);
    g.add(head);
    g.userData.jaw = jaw;
    return g;
  }

  function makeRedPanda() {
    var g = new T.Group();
    var rust = stdMat('#c4612f', { roughness: 0.88 });
    var cream = stdMat('#f6ead4', { roughness: 0.88 });
    var dark = stdMat('#3a2a20', { roughness: 0.85 });
    var body = add(g, new T.SphereGeometry(6.4, 12, 10), null, 0, 8.2, 0, { mat: rust });
    body.scale.set(1.02, 0.95, 1.25);
    add(g, new T.SphereGeometry(4.4, 10, 8), null, 0, 7.4, 4.4, { mat: cream }).scale.set(0.95, 0.9, 0.55);
    var head = new T.Group();
    head.position.set(0, 16, 2.4);
    add(head, new T.SphereGeometry(5.0, 12, 10), null, 0, 0, 0, { mat: rust });
    add(head, new T.SphereGeometry(3.5, 10, 8), null, 0, -1.2, 3.4, { mat: cream }).scale.set(1.05, 0.85, 0.6);
    [-3.9, 3.9].forEach(function (x) {
      var ear = add(head, new T.ConeGeometry(2.0, 3.4, 8), null, x, 4.6, -0.4, { mat: rust });
      ear.rotation.z = x > 0 ? -0.3 : 0.3;
      add(head, new T.SphereGeometry(1.05, 8, 8), cream, x * 0.86, 4.6, 0.6).scale.set(0.9, 1, 0.45);
      add(head, new T.SphereGeometry(0.85, 8, 8), dark, x * 0.62, 1.4, 4.1, { basic: true, cast: false });
      add(head, new T.SphereGeometry(1.4, 8, 8), rust, x * 0.5, -1.2, 4.6).scale.set(1, 0.7, 0.5);
    });
    add(head, new T.SphereGeometry(1.0, 8, 8), '#2a1c16', 0, 0.4, 5.2, { basic: true, cast: false });
    g.add(head);
    [-3.6, 3.6].forEach(function (x) {
      add(g, new T.CylinderGeometry(1.5, 1.4, 6, 8), rust, x, 3.6, 1.2).rotation.x = 0.9;
      add(g, new T.SphereGeometry(1.7, 8, 8), dark, x, 1.8, 3.8);
    });
    /* 环纹大尾巴 */
    var tail = new T.Group();
    tail.position.set(0, 9, -7);
    for (var i = 0; i < 5; i++) {
      var seg = add(tail, new T.SphereGeometry(3.1 - i * 0.35, 10, 8), null, 0, 1.2 + i * 1.0 + i * i * 0.3, -i * 3.0, { mat: i % 2 ? cream : rust });
      seg.scale.set(1, 0.9, 1);
    }
    g.add(tail);
    g.userData.head = head;
    return g;
  }

  function makeTakin() {
    var g = new T.Group();
    var gold = stdMat('#d9a542', { roughness: 0.86 });
    var dark = stdMat('#4e3a2a', { roughness: 0.86 });
    var cream = stdMat('#f1e3bf', { roughness: 0.88 });
    [[-8, 4.6], [-8, -4.6], [8, 4.6], [8, -4.6]].forEach(function (p) {
      add(g, new T.CylinderGeometry(2.9, 2.6, 12, 8), null, p[0], 6, p[1], { mat: dark });
      add(g, new T.CylinderGeometry(2.8, 2.8, 2.2, 8), null, p[0], 1.1, p[1], { mat: '#2f251c' });
    });
    var body = add(g, new T.SphereGeometry(11, 14, 12), null, 0, 18, -1, { mat: gold });
    body.scale.set(1.05, 1.05, 1.55);
    add(g, new T.SphereGeometry(8.4, 12, 10), null, 0, 14.6, 8, { mat: cream }).scale.set(1, 0.9, 0.8);
    var head = new T.Group();
    head.position.set(0, 24, 15);
    var hb = add(head, new T.SphereGeometry(6.0, 12, 10), null, 0, 0, 0, { mat: gold });
    hb.scale.set(0.95, 0.95, 1.1);
    add(head, new T.SphereGeometry(3.9, 10, 8), null, 0, -2.2, 4.6, { mat: cream }).scale.set(0.95, 0.9, 1.0);
    add(head, new T.SphereGeometry(1.6, 8, 8), '#2a211a', 0, -1.6, 8.2, { basic: true, cast: false });
    [-3.4, 3.4].forEach(function (x) {
      var horn = add(head, new T.ConeGeometry(1.1, 6.4, 6), null, x, 4.6, 0.6, { mat: dark });
      horn.rotation.z = x > 0 ? -1.0 : 1.0;
      add(head, new T.SphereGeometry(1.0, 8, 8), '#1d1a16', x * 0.86, 2.2, 4.4, { basic: true, cast: false });
      var ear = add(head, new T.SphereGeometry(2.0, 8, 8), gold, x * 1.6, 1.6, -1);
      ear.scale.set(0.4, 0.9, 0.7);
    });
    g.add(head);
    idle.push({ type: 'takin', obj: head, ph: 1.9 });
    return g;
  }

  /* 袋鼠 */
  function makeKangaroo() {
    var g = new T.Group();
    var fur = stdMat('#b87848', { roughness: 0.9 });
    var belly = stdMat('#e9cfa8', { roughness: 0.9 });
    var dark = stdMat('#4a3324', { roughness: 0.85 });
    [-6.2, 6.2].forEach(function (x) {
      var thigh = add(g, new T.SphereGeometry(5.6, 14, 10), null, x, 11, -1, { mat: fur });
      thigh.scale.set(0.82, 1.25, 1.05);
      add(g, new T.CylinderGeometry(2.2, 2.6, 9, 10), null, x, 5.5, 2.6, { mat: fur }).rotation.x = 0.55;
      add(g, new T.SphereGeometry(3.4, 10, 8), null, x, 1.8, 6.4, { mat: dark }).scale.set(0.95, 0.5, 1.9);
    });
    [-2.8, 2.8].forEach(function (x) {
      add(g, new T.CylinderGeometry(1.5, 1.3, 9, 10), null, x, 24, 7.2, { mat: fur }).rotation.x = 0.85;
      add(g, new T.SphereGeometry(1.5, 8, 8), null, x, 21.6, 11.2, { mat: dark });
    });
    var body = add(g, new T.SphereGeometry(10.2, 18, 14), null, 0, 21, 0, { mat: fur });
    body.scale.set(0.96, 1.35, 1.08);
    body.rotation.x = 0.22;
    var bl = add(g, new T.SphereGeometry(7.6, 14, 10), null, 0, 17.5, 4.4, { mat: belly });
    bl.scale.set(0.86, 1.15, 0.72); bl.rotation.x = 0.2;
    add(g, new T.CylinderGeometry(1.6, 3.6, 24, 10), null, 0, 7.6, -13, { mat: fur }).rotation.x = 1.18;
    var neck = new T.Group();
    neck.position.set(0, 31, 3.5);
    add(neck, new T.CylinderGeometry(3.4, 5.2, 12, 12), null, 0, 5, 2.2, { mat: fur }).rotation.x = 0.34;
    var head = new T.Group();
    head.position.set(0, 13.5, 5.6);
    var hd = add(head, new T.SphereGeometry(4.8, 14, 12), null, 0, 0, 0, { mat: fur });
    hd.scale.set(0.92, 0.95, 1.12);
    add(head, new T.SphereGeometry(3.2, 12, 10), null, 0, -1.4, 4.4, { mat: fur }).scale.set(0.86, 0.78, 1.05);
    add(head, new T.SphereGeometry(1.5, 10, 8), '#2a1f18', 0, -1.0, 7.6, { basic: true, cast: false }).scale.set(1.2, 0.8, 0.7);
    [-3.9, 3.9].forEach(function (x) {
      var ear = add(head, new T.SphereGeometry(2.0, 10, 8), null, x * 0.92, 5.2, -0.6, { mat: fur });
      ear.scale.set(0.42, 1.35, 0.62); ear.rotation.z = x > 0 ? -0.28 : 0.28;
      add(head, new T.SphereGeometry(1.1, 8, 8), belly, x * 0.92, 5.0, 0.3).scale.set(0.3, 0.95, 0.45);
      add(head, new T.SphereGeometry(0.85, 10, 8), '#1d1712', x * 0.62, 1.6, 3.9, { basic: true, cast: false });
      add(head, new T.SphereGeometry(0.28, 8, 6), '#ffffff', x * 0.68, 1.86, 4.5, { basic: true, cast: false });
    });
    neck.add(head);
    g.add(neck);
    idle.push({ type: 'kangaroo', obj: neck, ph: 0.9 });
    return g;
  }

  /* 羊驼 */
  function makeAlpaca() {
    var g = new T.Group();
    var wool = stdMat('#f2e6cf', { roughness: 0.95 });
    var wool2 = stdMat('#e3d2b2', { roughness: 0.95 });
    var brown = stdMat('#b98a55', { roughness: 0.9 });
    [[-5, 3.4], [-5, -3.4], [5, 3.4], [5, -3.4]].forEach(function (p) {
      add(g, new T.CylinderGeometry(1.5, 1.3, 16, 10), null, p[0], 8, p[1], { mat: brown });
      add(g, new T.SphereGeometry(1.6, 8, 8), null, p[0], 0.9, p[1], { mat: '#6b5338' }).scale.set(1, 0.55, 1.1);
    });
    var body = add(g, new T.SphereGeometry(8.6, 16, 12), null, 0, 22, 0, { mat: wool });
    body.scale.set(1.1, 0.86, 1.3);
    [[-6, 26, 6], [5, 27, 5], [-3, 28, -5], [7, 25, -5], [0, 29, 0], [-8, 23, -2], [8, 22, 2]].forEach(function (p) {
      add(g, new T.SphereGeometry(3.2, 10, 8), null, p[0], p[1], p[2], { mat: wool2 });
    });
    var neck = new T.Group();
    neck.position.set(0, 27, 8);
    add(neck, new T.CylinderGeometry(2.4, 3.2, 15, 12), null, 0, 6, 1.2, { mat: wool });
    var head = new T.Group();
    head.position.set(0, 15.5, 2.6);
    var hd = add(head, new T.SphereGeometry(3.8, 14, 10), null, 0, 0, 0, { mat: wool });
    hd.scale.set(0.92, 0.95, 1.05);
    add(head, new T.SphereGeometry(2.3, 12, 8), null, 0, -0.9, 3.2, { mat: '#e8d9bf' }).scale.set(0.86, 0.78, 1.05);
    add(head, new T.SphereGeometry(1.0, 10, 8), '#3a2c22', 0, -0.6, 5.2, { basic: true, cast: false });
    [-2.3, 2.3].forEach(function (x) {
      var ear = add(head, new T.ConeGeometry(1.0, 4.4, 8), null, x, 4.0, -0.4, { mat: wool });
      ear.rotation.z = x > 0 ? -0.22 : 0.22;
      add(head, new T.SphereGeometry(0.62, 10, 8), '#1f1812', x * 0.66, 1.2, 2.7, { basic: true, cast: false });
      add(head, new T.SphereGeometry(0.22, 8, 6), '#ffffff', x * 0.7, 1.38, 3.16, { basic: true, cast: false });
    });
    neck.add(head);
    g.add(neck);
    idle.push({ type: 'alpaca', obj: neck, ph: 2.4 });
    return g;
  }

  /* 亚洲黑熊 */
  function makeBear() {
    var g = new T.Group();
    var dark = stdMat('#3b3129', { roughness: 0.95 });
    var pink = stdMat('#6d5a4a', { roughness: 0.95 });
    var cream = stdMat('#e8dcc2', { roughness: 0.9 });
    [[-8, 4.8], [-8, -4.8], [8, 4.8], [8, -4.8]].forEach(function (p) {
      add(g, new T.CylinderGeometry(3.6, 4.0, 15, 12), null, p[0], 7.5, p[1], { mat: dark });
      add(g, new T.SphereGeometry(4.3, 12, 8), null, p[0] + 0.4, 1.8, p[1] + 0.8, { mat: dark }).scale.set(1, 0.55, 1.15);
      [-2, 0, 2].forEach(function (dx) {
        add(g, new T.SphereGeometry(0.9, 8, 6), '#c9bda4', p[0] + 0.4 + dx, 1.1, p[1] + 3.9, { cast: false });
      });
    });
    var body = add(g, new T.SphereGeometry(12, 20, 16), null, 0, 25, 0, { mat: dark });
    body.scale.set(1.18, 1.0, 0.9);
    add(g, new T.SphereGeometry(7.4, 14, 10), null, 0, 33, -1, { mat: dark }).scale.set(1.0, 0.8, 0.95);
    /* 胸前浅色 V 形斑 */
    var v1 = add(g, new T.SphereGeometry(1.5, 8, 8), cream, 0, 30.6, 10.3, { cast: false });
    v1.scale.set(0.75, 2.8, 0.32);
    var v2 = add(g, new T.SphereGeometry(1.4, 8, 8), cream, 0, 32.4, 10.2, { cast: false });
    v2.scale.set(2.3, 0.5, 0.34);
    var head = new T.Group();
    head.position.set(0, 38, 8.5);
    add(head, new T.SphereGeometry(8.0, 18, 14), null, 0, 0, 0, { mat: dark });
    add(head, new T.SphereGeometry(4.6, 14, 10), null, 0, -2.4, 6.2, { mat: pink }).scale.set(1.0, 0.82, 0.92);
    add(head, new T.SphereGeometry(1.5, 10, 8), '#15110e', 0, -1.4, 10.2, { basic: true, cast: false });
    [-6.4, 6.4].forEach(function (x) {
      add(head, new T.SphereGeometry(2.8, 12, 8), null, x, 5.0, -0.8, { mat: dark });
      add(head, new T.SphereGeometry(1.5, 10, 8), pink, x, 5.0, 0.6).scale.set(0.8, 0.8, 0.5);
      add(head, new T.SphereGeometry(1.0, 10, 8), '#120e0b', x * 0.5, 1.9, 6.6, { basic: true, cast: false });
      add(head, new T.SphereGeometry(0.32, 8, 6), '#ffffff', x * 0.54, 2.14, 7.2, { basic: true, cast: false });
    });
    g.add(head);
    add(g, new T.SphereGeometry(3.0, 12, 8), null, 0, 22, -11.5, { mat: dark }).scale.set(1, 0.9, 0.8);
    idle.push({ type: 'bear', obj: head, ph: 1.1 });
    return g;
  }

  function placeAnimal(g, x, z, ry, s) {
    g.position.set(x - 800, 0, z - 550);
    g.rotation.y = ry || 0;
    g.scale.setScalar(s || 1);
    scene.add(g);
    return g;
  }

  /* ---------------- 园区外围街屋与入口服务区建筑 ---------------- */
  function buildOuterHouses() {
    var WALLS = ['#efe7d6', '#e8dfcc', '#f2e3cf'];
    var ROOFS = ['#b86b58', '#8d9399', '#7f9c8b'];
    var wallMats = WALLS.map(function (c) { return stdMat(c, { roughness: 0.9 }); });
    var roofMats = ROOFS.map(function (c) { return stdMat(c, { roughness: 0.82 }); });
    var glassMat = new T.MeshBasicMaterial({ color: 0x6d8b98 });
    var roofGeo = new T.ConeGeometry(1, 1, 4);
    OUTER_HOUSES.forEach(function (h, i) {
      var g = new T.Group();
      var w = h[2], d = h[3], hh = 14 + (i % 4) * 3.5;
      add(g, new T.BoxGeometry(w, hh, d), null, 0, hh / 2, 0, { mat: wallMats[h[5] % wallMats.length] });
      add(g, new T.BoxGeometry(w * 0.82, hh * 0.3, d + 0.8), null, 0, hh * 0.56, 0, { mat: glassMat, cast: false, receive: false });
      var roof = add(g, roofGeo, null, 0, hh + 7.5 + (i % 3), 0, { mat: roofMats[h[6] % roofMats.length] });
      roof.rotation.y = Math.PI / 4;
      roof.scale.set(w * 0.78, 15 + (i % 3) * 3, d * 0.78);
      g.position.set(h[0] - 800, 0, h[1] - 550);
      g.rotation.y = h[4];
      scene.add(g);
    });
  }

  function makeCar(color) {
    var g = new T.Group();
    var paint = stdMat(color, { roughness: 0.5, metalness: 0.12 });
    var glass = new T.MeshBasicMaterial({ color: 0x2c3f4a });
    var tyre = new T.MeshBasicMaterial({ color: 0x1f2529 });
    add(g, new T.BoxGeometry(17, 4.6, 8.4), null, 0, 4.6, 0, { mat: paint });
    add(g, new T.BoxGeometry(9.4, 3.8, 7.4), null, -0.8, 8.2, 0, { mat: paint });
    add(g, new T.BoxGeometry(9.8, 2.2, 7.7), null, -0.8, 8.4, 0, { mat: glass, cast: false });
    [[-5.6, 4.2], [-5.6, -4.2], [5.6, 4.2], [5.6, -4.2]].forEach(function (p) {
      var w = add(g, new T.CylinderGeometry(2.2, 2.2, 1.6, 10), null, p[0], 2.2, p[1], { mat: tyre, cast: false, receive: false });
      w.rotation.x = Math.PI / 2;
    });
    return g;
  }

  function buildEntrance() {
    /* 游客中心 */
    var V = ENTRANCE.visitor;
    var g = new T.Group();
    var wall = stdMat('#f4eddd', { roughness: 0.88 });
    var roofM = stdMat('#41775e', { roughness: 0.8 });
    var glass = stdMat('#5d8394', { roughness: 0.25, metalness: 0.25 });
    var gold = stdMat('#d8b35e', { roughness: 0.5, metalness: 0.2 });
    add(g, new T.BoxGeometry(V.w, 14, V.d), null, 0, 7, 0, { mat: wall });
    add(g, new T.BoxGeometry(V.w * 0.88, 7.2, 1.4), null, 0, 7.4, V.d / 2 + 0.3, { mat: glass });
    add(g, new T.BoxGeometry(V.w * 0.88, 7.2, 1.4), null, 0, 7.4, -V.d / 2 - 0.3, { mat: glass });
    add(g, new T.BoxGeometry(1.6, 7.2, V.d * 0.8), null, V.w / 2 + 0.3, 7.4, 0, { mat: glass });
    add(g, new T.BoxGeometry(1.6, 7.2, V.d * 0.8), null, -V.w / 2 - 0.3, 7.4, 0, { mat: glass });
    function gableRoof(parent, w, halfSpan, theta, baseY, mat) {
      var len = halfSpan / Math.cos(theta), rise = len / 2 * Math.sin(theta);
      [-1, 1].forEach(function (s) {
        var p = add(parent, new T.BoxGeometry(w, 2.6, len), null, 0, baseY + rise / 2, s * halfSpan / 2, { mat: mat });
        p.rotation.x = -s * theta;
      });
      return baseY + rise;
    }
    var vRidge = gableRoof(g, V.w + 12, V.d / 2 + 1.8, 0.34, 15, roofM);
    var vBar = add(g, new T.CylinderGeometry(1.7, 1.7, V.w + 14, 8), null, 0, vRidge + 0.5, 0, { mat: stdMat('#2e6450', { roughness: 0.8 }) });
    vBar.rotation.z = Math.PI / 2;
    add(g, new T.BoxGeometry(32, 5.2, 1.6), null, 0, 11.2, V.d / 2 + 1.4, { mat: gold });
    g.position.set(V.x - 800, 0, V.y - 550);
    scene.add(g);

    /* 入口牌坊（东大门） */
    var G = ENTRANCE.gate;
    var gg = new T.Group();
    var col = stdMat('#8d5b45', { roughness: 0.85 });
    var tile = stdMat('#4d7b66', { roughness: 0.8 });
    var tileDk = stdMat('#365e4e', { roughness: 0.82 });
    var stone = stdMat('#c9bda6', { roughness: 0.9 });
    [-26, 26].forEach(function (dx) {
      add(gg, new T.BoxGeometry(10, 3, 10), null, dx, 1.5, 0, { mat: stone });
      add(gg, new T.CylinderGeometry(2.8, 3.3, 24, 10), null, dx, 12, 0, { mat: col });
      add(gg, new T.SphereGeometry(3.4, 10, 8), null, dx, 24.6, 0, { mat: col });
    });
    add(gg, new T.BoxGeometry(62, 5, 6.4), null, 0, 24.4, 0, { mat: col });
    add(gg, new T.BoxGeometry(44, 4.2, 5.2), null, 0, 28.4, 0, { mat: col });
    var gRidge = gableRoof(gg, 70, 9.6, 0.42, 30.2, tile);
    var gBar = add(gg, new T.CylinderGeometry(1.8, 1.8, 66, 8), null, 0, gRidge + 0.4, 0, { mat: tileDk });
    gBar.rotation.z = Math.PI / 2;
    add(gg, new T.BoxGeometry(24, 4.8, 1.4), null, 0, 24.4, 3.5, { mat: gold });
    gg.position.set(G.x - 800, 0, G.y - 550);
    scene.add(gg);

    /* 停车场车辆 */
    var L = ENTRANCE.lot, step = (L.y1 - L.y0 - 18) / L.n;
    var CARC = ['#e6a04a', '#f4f4f2', '#7cb4d6', '#d96c5c', '#8fbe92', '#c9c2b6', '#5c7f9c', '#e8d06a'];
    [0, 1, 3, 4, 6, 8, 9].forEach(function (si, k) {
      var c = makeCar(CARC[k % CARC.length]);
      c.position.set(L.x0 + 25 - 800, 0.2, L.y0 + 9 + (si + 0.5) * step - 550);
      scene.add(c);
    });
    [0, 2, 3, 5, 6, 8].forEach(function (si, k) {
      var c = makeCar(CARC[(k + 3) % CARC.length]);
      c.position.set(L.x1 - 25 - 800, 0.2, L.y0 + 9 + (si + 0.5) * step - 550);
      c.rotation.y = Math.PI;
      scene.add(c);
    });
  }

  function buildAnimals() {
    /* 草食动物区 */
    placeAnimal(makeGiraffe(), 642, 726, -0.6, 1.18);
    placeAnimal(makeGiraffe(), 690, 700, -1.1, 0.86);
    placeAnimal(makeElephant(), 492, 820, 0.3, 1.06);
    placeAnimal(makeElephant(), 458, 782, 0.55, 0.56);
    placeAnimal(makeZebra(), 656, 828, -0.72, 1.1);
    placeAnimal(makeZebra(), 702, 830, 0.9, 0.94);
    placeAnimal(makeDeer(), 546, 846, 0.28, 1.08);
    placeAnimal(makeDeer(), 508, 870, -0.5, 0.62);
    placeAnimal(makeKangaroo(), 700, 758, -0.4, 0.98);
    /* 灵长猛兽区 */
    placeAnimal(makeLion(), 356, 522, -0.38, 1.16);
    placeAnimal(makeLion({ female: true }), 394, 562, -0.9, 0.98);
    placeAnimal(makeBear(), 330, 400, 0.5, 1.08);
    placeAnimal(makeMonkey(), 306, 316, 0.32, 1.32);
    placeAnimal(makeMonkey(), 408, 306, -0.28, 1.12);
    placeAnimal(makeAlpaca(), 462, 348, 0.35, 1.02);
    /* 鸟禽湿地区 */
    placeAnimal(makePeacock(), 936, 334, -0.45, 1.15);
    placeAnimal(makePeacock(), 962, 368, 0.6, 0.86);
    placeAnimal(makeFlamingo(), 766, 442, -0.55, 1.1);
    placeAnimal(makeFlamingo(), 786, 414, -0.25, 0.94);
    placeAnimal(makeFlamingo(), 748, 470, 0.3, 1.0);
    placeAnimal(makeFlamingo(), 806, 452, -0.8, 0.88);
    /* 两栖爬行区 */
    var croc = placeAnimal(makeCrocodile(), 944, 598, -1.3, 1.05);
    crocs.push(croc.userData);
    /* 熊猫珍稀区 */
    placeAnimal(makeRedPanda(), 974, 800, -0.45, 1.12);
    placeAnimal(makeTakin(), 1118, 812, 0.4, 1.08);
    /* 水禽湖天鹅 */
    var swanA = placeAnimal(makeSwan(), 672, 416, -0.6, 1.05);
    var swanB = placeAnimal(makeSwan(), 712, 424, 0.4, 0.88);
    swans.push({ g: swanA, cx: 678, cz: 418, r: 14, sp: 0.22, ph: 0.3, baseY: 1.4 });
    swans.push({ g: swanB, cx: 702, cz: 426, r: 9, sp: -0.3, ph: 2.6, baseY: 1.4 });
  }

  /* ---------------- 标签与投影 ---------------- */
  var ZONE_LABELS = [
    { name: '灵长猛兽区', x: 332, y: 398, z: 8, color: '#d9773c' },
    { name: '草食动物区', x: 525, y: 764, z: 8, color: '#d9773c' },
    { name: '熊猫珍稀区', x: 1008, y: 882, z: 8, color: '#cf6f44' },
    { name: '鸟禽湿地区', x: 1082, y: 318, z: 8, color: '#3f8f63' },
    { name: '两栖爬行区', x: 958, y: 538, z: 8, color: '#7a63ad' },
    { name: '水生动物区', x: 782, y: 860, z: 8, color: '#2f8fc0' },
    { name: '入口服务区', x: 1262, y: 636, z: 6, color: '#7c8794' }
  ];
  var labelEls = [];

  function buildLabels() {
    var layer = opts.labels;
    if (!layer) return;
    ZONE_LABELS.forEach(function (l) {
      var el = document.createElement('span');
      el.className = 'zone-chip';
      el.innerHTML = '<i style="background:' + l.color + '"></i>' + l.name;
      layer.appendChild(el);
      labelEls.push({ el: el, l: l });
    });
  }

  function updateLabels() {
    for (var i = 0; i < labelEls.length; i++) {
      var p = projectPoint(labelEls[i].l.x, labelEls[i].l.y, labelEls[i].l.z);
      labelEls[i].el.style.left = p.x.toFixed(1) + 'px';
      labelEls[i].el.style.top = p.y.toFixed(1) + 'px';
      labelEls[i].el.style.visibility = p.visible ? 'visible' : 'hidden';
    }
  }

  function syncSize() {
    var w = canvas.clientWidth || 0, h = canvas.clientHeight || 0;
    if (!w || !h) return;
    if (w === view.w && h === view.h) return;
    view.w = w; view.h = h;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function updateCamera() {
    /* 渲染距离取「用户期望距离」和「不越出沙盘的最大距离」的较小值，保证画面永远只在沙盘上 */
    var dist = Math.min(cam.dist, currentFitDistance());
    var ce = Math.cos(cam.elev);
    camera.position.set(
      target.x + dist * ce * Math.sin(cam.yaw),
      target.y + dist * Math.sin(cam.elev),
      target.z + dist * ce * Math.cos(cam.yaw)
    );
    camera.lookAt(target);
  }

  function projectPoint(x, y, z) {
    tmpV.set(x - 800, z || 0, y - 550).project(camera);
    return {
      x: (tmpV.x * 0.5 + 0.5) * view.w,
      y: (-tmpV.y * 0.5 + 0.5) * view.h,
      visible: tmpV.z < 1 && tmpV.z > -1
    };
  }

  /* 视角严格限制在沙盘范围内：计算某一角度下视口四角刚好落在沙盘内的最大相机距离 */
  var FIT_BOUNDS = { x: 1112, z: 838 }; /* 沙盘台面范围（略留内边距，不露出台面边缘） */
  var FIT_FOV = 35 * Math.PI / 180;

  function footprintInside(yaw, elev, dist, aspect) {
    var ce = Math.cos(elev), se = Math.sin(elev);
    /* 相机位置（与 updateCamera 一致） */
    var px = target.x + dist * ce * Math.sin(yaw);
    var py = target.y + dist * se;
    var pz = target.z + dist * ce * Math.cos(yaw);
    /* 视线前向 = 目标 - 相机 */
    var fx = target.x - px, fy = target.y - py, fz = target.z - pz;
    var fl = Math.sqrt(fx * fx + fy * fy + fz * fz) || 1;
    fx /= fl; fy /= fl; fz /= fl;
    /* 右向 = normalize(cross(forward, up)) */
    var rl = Math.sqrt(fz * fz + fx * fx) || 1;
    var rx = -fz / rl, rz = fx / rl;
    /* 上向 = cross(right, forward) */
    var ux = -rz * fy;
    var uy = rz * fx - rx * fz;
    var uz = rx * fy;
    var th = Math.tan(FIT_FOV / 2);
    var tx = th * aspect, ty = th;
    for (var i = 0; i < 4; i++) {
      var sx = (i & 1) ? 1 : -1, sy = (i & 2) ? 1 : -1;
      var dx = fx + rx * sx * tx + ux * sy * ty;
      var dy = fy + uy * sy * ty;
      var dz = fz + rz * sx * tx + uz * sy * ty;
      if (dy >= -1e-4) return false;
      var k = -py / dy;
      var gx = px + k * dx, gz = pz + k * dz;
      if (gx < -FIT_BOUNDS.x || gx > FIT_BOUNDS.x || gz < -FIT_BOUNDS.z || gz > FIT_BOUNDS.z) return false;
    }
    return true;
  }

  function fitDistance(yaw, elev, aspect) {
    var lo = 220, hi = 5200;
    if (footprintInside(yaw, elev, hi, aspect)) return hi;
    for (var i = 0; i < 24; i++) {
      var mid = (lo + hi) / 2;
      if (footprintInside(yaw, elev, mid, aspect)) lo = mid; else hi = mid;
    }
    return lo;
  }

  function currentFitDistance() {
    return fitDistance(cam.yaw, cam.elev, (camera && camera.aspect) || 1.6);
  }

  /* 默认视角：在当前屏幕比例下，取「最大取景」并整体放大一点，画面仍完全落在沙盘内 */
  var DEF_ZOOM = 0.88; /* 斜视默认视角放大倍率（数值越小越近，必须 >0；上限仍可用滚轮拉到 1.0 的全景） */
  function defView() {
    var aspect = (camera && camera.aspect) || 1.6;
    return { yaw: DEF.yaw, elev: DEF.elev, dist: fitDistance(DEF.yaw, DEF.elev, aspect) * DEF_ZOOM };
  }
  function topView() {
    var aspect = (camera && camera.aspect) || 1.6;
    return { yaw: TOP.yaw, elev: TOP.elev, dist: fitDistance(TOP.yaw, TOP.elev, aspect) };
  }

  function animateTo(to) {
    camTween = { from: { yaw: cam.yaw, elev: cam.elev, dist: cam.dist }, to: to, start: performance.now(), dur: 620 };
  }

  function setMode(m, notify) {
    topMode = m;
    if (notify && opts.onModeChange) opts.onModeChange(topMode ? 'top' : 'oblique');
  }

  function toggleView() {
    setMode(!topMode, true);
    animateTo(topMode ? topView() : defView());
    return topMode;
  }

  function resetView() {
    setMode(false, true);
    animateTo(defView());
  }

  /* ---------------- 交互控制 ---------------- */
  function bindControls() {
    var down = false, lastX = 0, lastY = 0, moved = 0;
    var pointers = {}, pinchDist = 0, pinchActive = false;

    function pointerCount() { return Object.keys(pointers).length; }
    function distOfPointers() {
      var ids = Object.keys(pointers);
      if (ids.length < 2) return 0;
      var a = pointers[ids[0]], b = pointers[ids[1]];
      return Math.hypot(a.x - b.x, a.y - b.y);
    }
    function maxZoom() { return currentFitDistance(); }

    canvas.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
      if (pointerCount() === 2) {
        /* 双指开始缩放 */
        pinchActive = true; down = false; camTween = null;
        pinchDist = distOfPointers();
        return;
      }
      down = true; moved = 0; lastX = e.clientX; lastY = e.clientY;
      camTween = null;
    });
    canvas.addEventListener('pointermove', function (e) {
      if (pointers[e.pointerId]) pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (pinchActive && pointerCount() >= 2) {
        var d = distOfPointers();
        if (pinchDist > 0 && d > 0) {
          var curP = Math.min(cam.dist, maxZoom());
          cam.dist = clamp(curP * pinchDist / d, 360, maxZoom());
          pinchDist = d;
        }
        return;
      }
      if (!down) return;
      var dx = e.clientX - lastX, dy = e.clientY - lastY;
      lastX = e.clientX; lastY = e.clientY;
      moved += Math.abs(dx) + Math.abs(dy);
      if (moved < 2) return;
      if (topMode) setMode(false, true);
      cam.yaw = clamp(cam.yaw - dx * 0.0042, -0.62, 0.62);
      cam.elev = clamp(cam.elev + dy * 0.0038, 0.60, 1.38);
      camTween = null;
    });
    function end(e) {
      if (e && e.pointerId !== undefined) delete pointers[e.pointerId];
      if (pointerCount() < 2) { pinchActive = false; pinchDist = 0; }
      down = false;
    }
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
    canvas.addEventListener('wheel', function (e) {
      e.preventDefault();
      camTween = null;
      var curW = Math.min(cam.dist, maxZoom());
      cam.dist = clamp(curW * Math.exp(e.deltaY * 0.0012), 360, maxZoom());
    }, { passive: false });
    canvas.addEventListener('dblclick', resetView);
  }

  /* ---------------- 主循环 ---------------- */
  function loop(now) {
    syncSize();
    if (camTween) {
      var k = Math.min(1, ((now || performance.now()) - camTween.start) / camTween.dur);
      var e = k * k * (3 - 2 * k);
      cam.yaw = camTween.from.yaw + (camTween.to.yaw - camTween.from.yaw) * e;
      cam.elev = camTween.from.elev + (camTween.to.elev - camTween.from.elev) * e;
      cam.dist = camTween.from.dist + (camTween.to.dist - camTween.from.dist) * e;
      if (k >= 1) camTween = null;
    }
    updateCamera();

    var t = (now || 0) / 1000;
    /* 鸟语林飞鸟 */
    for (var i = 0; i < birds.length; i++) {
      var b = birds[i];
      var a = t * b.speed + b.phase;
      b.g.position.set(Math.cos(a) * b.r, b.y + Math.sin(a * 2.2) * 3.2, Math.sin(a) * b.r * 0.72);
      b.g.rotation.y = -a;
      b.g.rotation.z = Math.sin(a * 2.2) * 0.18;
    }
    /* 金鱼池游鱼 */
    for (var j = 0; j < fish.length; j++) {
      var f = fish[j];
      var fa = t * f.speed + f.phase;
      f.g.position.set(f.cx + Math.cos(fa) * f.rx, 4.6 + Math.sin(fa * 2.4) * 1.1, f.cz + Math.sin(fa) * f.rz);
      f.g.rotation.y = -fa;
    }
    /* 熊猫轻轻点头 */
    for (var m = 0; m < pandaHeads.length; m++) {
      pandaHeads[m].rotation.z = Math.sin(t * 1.4 + m * 1.7) * 0.06;
    }
    /* 水禽湖天鹅游动 */
    for (var q = 0; q < swans.length; q++) {
      var sw = swans[q];
      var sa = t * sw.sp + sw.ph;
      sw.g.position.set(sw.cx - 800 + Math.cos(sa) * sw.r, sw.baseY, sw.cz - 550 + Math.sin(sa) * sw.r * 0.5);
      sw.g.rotation.y = -sa + (sw.sp > 0 ? Math.PI / 2 : -Math.PI / 2);
      sw.g.rotation.z = Math.sin(t * 1.6 + q) * 0.04;
    }
    /* 散养动物小动作 */
    for (var n = 0; n < idle.length; n++) {
      var it = idle[n], w = Math.sin(t * 1.3 + it.ph), w2 = Math.sin(t * 2.1 + it.ph * 1.7);
      if (it.type === 'giraffe') it.obj.rotation.x = w * 0.09;
      else if (it.type === 'deer') it.obj.rotation.x = w2 * 0.07;
      else if (it.type === 'elephant') { it.obj.rotation.x = w * 0.12; it.obj.rotation.z = w2 * 0.1; }
      else if (it.type === 'zebra') it.obj.rotation.z = Math.sin(t * 0.7 + it.ph) * 0.05;
      else if (it.type === 'lion') it.obj.rotation.z = Math.sin(t * 1.8 + it.ph) * 0.16;
      else if (it.type === 'lionhead') it.obj.rotation.y = Math.sin(t * 0.6 + it.ph) * 0.16;
      else if (it.type === 'peacock') it.obj.rotation.x = -0.02 + w * 0.05;
      else if (it.type === 'takin') it.obj.rotation.y = Math.sin(t * 0.55 + it.ph) * 0.22;
      else if (it.type === 'hippo') {
        it.obj.rotation.x = w * 0.07;
        it.obj.rotation.y = Math.sin(t * 0.45 + it.ph) * 0.14;
        if (it.jaw) it.jaw.rotation.x = Math.max(0, Math.sin(t * 0.7 + it.ph)) * 0.26;
        if (it.ears) {
          it.ears[0].rotation.z = Math.sin(t * 2.4 + it.ph) * 0.28;
          it.ears[1].rotation.z = -Math.sin(t * 2.4 + it.ph) * 0.28;
        }
      }
      else if (it.type === 'rhino') { it.obj.rotation.y = Math.sin(t * 0.5 + it.ph) * 0.18; it.obj.rotation.x = Math.max(0, Math.sin(t * 0.8 + it.ph)) * 0.09; }
      else if (it.type === 'rhinoLying') it.obj.rotation.x = -0.08 + Math.sin(t * 0.5 + it.ph) * 0.06;
      else if (it.type === 'rhinoTail') it.obj.rotation.z = Math.sin(t * 1.7 + it.ph) * 0.38;
      else if (it.type === 'kangaroo') { it.obj.rotation.x = Math.sin(t * 0.8 + it.ph) * 0.07; it.obj.rotation.z = Math.sin(t * 0.55 + it.ph) * 0.1; }
      else if (it.type === 'alpaca') it.obj.rotation.x = Math.sin(t * 1.05 + it.ph) * 0.1;
      else if (it.type === 'bear') { it.obj.rotation.y = Math.sin(t * 0.5 + it.ph) * 0.24; it.obj.rotation.x = Math.max(0, Math.sin(t * 0.42 + it.ph)) * 0.07; }
      else if (it.type === 'crane') {
        it.obj.rotation.x = Math.sin(t * 0.75 + it.ph) * 0.1 + Math.pow(Math.max(0, Math.sin(t * 0.42 + it.ph)), 4) * 0.42;
      }
    }
    for (var c = 0; c < crocs.length; c++) {
      crocs[c].jaw.rotation.x = 0.08 + Math.max(0, Math.sin(t * 1.1 + c)) * 0.3;
    }
    /* 鹤汀湿地晨雾飘动 */
    for (var mi = 0; mi < mists.length; mi++) {
      var ms = mists[mi];
      ms.spr.position.x = ms.x0 + Math.sin(t * 0.14 + ms.ph) * ms.amp * 11;
      ms.spr.position.z = ms.z + Math.cos(t * 0.11 + ms.ph) * 4;
      ms.mat.opacity = ms.base * (0.84 + 0.16 * Math.sin(t * 0.45 + ms.ph));
    }
    /* 绕飞的白鹤 */
    for (var cf = 0; cf < craneFliers.length; cf++) {
      var fl = craneFliers[cf];
      var fa2 = t * fl.speed + fl.ph;
      fl.g.position.set(Math.cos(fa2) * fl.r, fl.h + Math.sin(fa2 * 2) * 2.6, 4 + Math.sin(fa2) * fl.r * 0.62);
      fl.g.rotation.y = -fa2 + Math.PI / 2;
      for (var wi = 0; wi < fl.wings.length; wi++) {
        fl.wings[wi].g.rotation.z = fl.wings[wi].side * (0.24 + Math.sin(t * 5.2 + fa2) * 0.46);
      }
    }

    renderer.render(scene, camera);
    updateLabels();
    if (opts.onFrame) opts.onFrame();
  }

  /* ---------------- 初始化 ---------------- */
  api.init = function (options) {
    opts = options || {};
    canvas = opts.canvas;
    if (!canvas) return;
    try {
      renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
    } catch (err) {
      canvas.style.display = 'none';
      var msg = document.createElement('div');
      msg.className = 'map3d-fallback';
      msg.textContent = '当前浏览器未开启 WebGL，暂时无法显示 3D 沙盘。请开启硬件加速或更换浏览器后重试。';
      canvas.parentNode.appendChild(msg);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;

    scene = new T.Scene();
    camera = new T.PerspectiveCamera(35, 1600 / 1100, 10, 9000);

    buildLights();
    buildGround();
    buildTrees();
    buildOuterHouses();
    buildEntrance();
    buildPandaHouse();
    buildAviary();
    buildGoldfishHouse();
    buildWhaleSharkHall();
    buildAmphibianHouse();
    buildTigerHill();
    buildHippoPool();
    buildRhinoHouse();
    buildCraneWetland();
    buildFlowerBeds();
    buildAnimals();
    buildLabels();
    bindControls();

    if (window.ResizeObserver) {
      new ResizeObserver(syncSize).observe(canvas);
    } else {
      window.addEventListener('resize', syncSize);
    }
    syncSize();
    ready = true;
    cam.dist = defView().dist;
    updateCamera();
    renderer.setAnimationLoop(loop);
  };
  api.ready = function () { return ready; };
  api.projectPoint = projectPoint;
  api.toggleView = toggleView;
  api.resetView = resetView;
  api.isTopView = function () { return topMode; };
  api.stats = function () { return forestStats; };

  window.ZooMap3D = api;
})();
