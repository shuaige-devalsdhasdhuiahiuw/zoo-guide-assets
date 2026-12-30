/* 大层总览专用 · 建筑可视化基础工具
 * 只在总览沙盘加载；不修改、不引用小层动物沙盘的任何交互组件。
 */
(function () {
  'use strict';
  var T = window.THREE;
  if (!T) return;

  /* ---------- 随机数与数学 ---------- */
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function between(rnd, a, b) { return a + (b - a) * rnd(); }
  function pick(rnd, arr) { return arr[Math.floor(rnd() * arr.length) % arr.length]; }

  /* ---------- 程序化贴图绘制 ---------- */
  function paintNoise(ctx, size, rnd, count, palette, minR, maxR, aMin, aMax) {
    for (var i = 0; i < count; i++) {
      ctx.fillStyle = pick(rnd, palette);
      ctx.globalAlpha = between(rnd, aMin, aMax);
      var x = rnd() * size, y = rnd() * size, r = between(rnd, minR, maxR);
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function buildCanvases() {
    var c = {};
    var seed = 78123, rnd = rng(seed);

    /* 草坪：真实草色，降低卡通饱和度 */
    var grass = document.createElement('canvas'); grass.width = grass.height = 512;
    var g = grass.getContext('2d');
    g.fillStyle = '#8d9a77'; g.fillRect(0, 0, 512, 512);
    paintNoise(g, 512, rnd, 70, ['#7f8f67', '#96a37e', '#86956e', '#a1aa86', '#77865f'], 26, 88, 0.10, 0.24);
    var gp = ['#6c7e56', '#9caa7f', '#b5b992', '#73865b', '#8f9e72'];
    for (var i = 0; i < 5200; i++) {
      g.strokeStyle = pick(rnd, gp); g.globalAlpha = between(rnd, 0.12, 0.36); g.lineWidth = between(rnd, 0.55, 1.5);
      var gx = rnd() * 512, gy = rnd() * 512;
      g.beginPath(); g.moveTo(gx, gy); g.lineTo(gx + between(rnd, -2.6, 2.6), gy - between(rnd, 3, 10)); g.stroke();
    }
    g.globalAlpha = 1; c.grass = grass;

    /* 石材铺地：浅暖米灰 + 错缝板块 + 细骨料 */
    var pavers = document.createElement('canvas'); pavers.width = pavers.height = 512;
    var p = pavers.getContext('2d');
    p.fillStyle = '#cbbfa9'; p.fillRect(0, 0, 512, 512);
    var rows = 8, rowH = 64;
    for (var r = 0; r < rows; r++) {
      var offset = (r % 2) * 64;
      for (var col = -1; col < 5; col++) {
        var px = col * 128 + offset, pw = 128;
        var tone = between(rnd, 0, 1);
        p.fillStyle = ['#cec2ad', '#c7bba4', '#d5c9b5', '#c2b7a2', '#d0c6b4'][Math.floor(tone * 5)];
        p.fillRect(px + 2, r * rowH + 2, pw - 4, rowH - 4);
        p.globalAlpha = between(rnd, 0.15, 0.35);
        paintNoise(p, 512, rnd, 30, ['#b8ac97', '#e1d8c7', '#9f9482', '#eee7da'], 0.8, 3.2, 0.15, 0.4);
        p.globalAlpha = 1;
      }
      p.fillStyle = 'rgba(82,73,60,.48)'; p.fillRect(0, r * rowH - 1.5, 512, 3);
    }
    for (var vx = 0; vx <= 512; vx += 128) { p.fillStyle = 'rgba(82,73,60,.28)'; p.fillRect(vx - 1, 0, 2, 512); }
    c.pavers = pavers;

    /* 灰色石材步道 */
    var cool = document.createElement('canvas'); cool.width = cool.height = 512;
    var cp = cool.getContext('2d');
    cp.fillStyle = '#a9a69d'; cp.fillRect(0, 0, 512, 512);
    for (var cy = 0; cy < 8; cy++) for (var cx = 0; cx < 5; cx++) {
      cp.fillStyle = ['#aaa79f', '#a09d95', '#b0ada4', '#9c9991', '#a8a59c'][Math.floor(rnd() * 5)];
      cp.fillRect(cx * 128 + (cy % 2) * 42 + 1.5, cy * 64 + 1.5, 125, 61);
    }
    cp.strokeStyle = 'rgba(75,72,67,.32)'; cp.lineWidth = 3;
    for (var ly = 0; ly <= 512; ly += 64) { cp.beginPath(); cp.moveTo(0, ly); cp.lineTo(512, ly); cp.stroke(); }
    paintNoise(cp, 512, rnd, 1600, ['#8e8b84', '#bebbb2', '#78766f'], 0.5, 1.7, 0.12, 0.32);
    c.cool = cool;

    /* 清水混凝土 */
    var concrete = document.createElement('canvas'); concrete.width = concrete.height = 512;
    var cc = concrete.getContext('2d');
    cc.fillStyle = '#c9c5ba'; cc.fillRect(0, 0, 512, 512);
    paintNoise(cc, 512, rnd, 30, ['#bfbbb0', '#d3cfc4', '#c3bfb4', '#d9d5ca'], 30, 120, 0.10, 0.22);
    paintNoise(cc, 512, rnd, 2200, ['#b5b1a6', '#ddd9ce', '#a9a59b'], 0.5, 2.1, 0.12, 0.3);
    cc.strokeStyle = 'rgba(115,108,96,.14)'; cc.lineWidth = 1.2;
    for (var k = 0; k < 7; k++) { cc.beginPath(); cc.moveTo(rnd() * 512, 0); cc.bezierCurveTo(rnd() * 512, 180, rnd() * 512, 330, rnd() * 512, 512); cc.stroke(); }
    c.concrete = concrete;

    /* 自然分层石材墙 */
    var stone = document.createElement('canvas'); stone.width = stone.height = 512;
    var st = stone.getContext('2d');
    st.fillStyle = '#9f9687'; st.fillRect(0, 0, 512, 512);
    var y = 0, row = 0;
    while (y < 512) {
      var hh = 36 + Math.floor(rnd() * 24), x = -Math.floor(rnd() * 70);
      while (x < 512) {
        var ww = 64 + Math.floor(rnd() * 74);
        st.fillStyle = ['#a69d8d', '#938a7b', '#b1a897', '#877e70', '#a99f8e'][Math.floor(rnd() * 5)];
        st.fillRect(x + 1.5, y + 1.5, ww - 3, hh - 3);
        st.globalAlpha = 0.25; st.fillStyle = rnd() > 0.5 ? '#d0c7b5' : '#6c655a';
        st.fillRect(x + 4, y + 4, ww - 8, 2);
        st.globalAlpha = 1;
        x += ww;
      }
      st.fillStyle = 'rgba(66,59,50,.42)'; st.fillRect(0, y, 512, 2.4);
      y += hh; row++;
    }
    paintNoise(st, 512, rnd, 1300, ['#756d61', '#c4baa7', '#8d8476'], 0.5, 1.8, 0.10, 0.25);
    c.stone = stone;

    /* 深色岩壁 */
    var rock = document.createElement('canvas'); rock.width = rock.height = 512;
    var rc = rock.getContext('2d');
    rc.fillStyle = '#8a857b'; rc.fillRect(0, 0, 512, 512);
    paintNoise(rc, 512, rnd, 90, ['#777268', '#999389', '#6d6960', '#a09a8e', '#827b70'], 12, 56, 0.22, 0.52);
    for (var l = 0; l < 44; l++) {
      rc.strokeStyle = rnd() > 0.45 ? 'rgba(55,51,45,.34)' : 'rgba(191,184,170,.24)';
      rc.lineWidth = between(rnd, 1, 4); rc.beginPath();
      var sx = rnd() * 512, sy = rnd() * 512;
      rc.moveTo(sx, sy); rc.bezierCurveTo(sx + between(rnd, -50, 80), sy + 40, sx + between(rnd, -60, 90), sy + 110, sx + between(rnd, -30, 50), sy + 170);
      rc.stroke();
    }
    c.rock = rock;

    /* 温润木纹 */
    var wood = document.createElement('canvas'); wood.width = wood.height = 512;
    var wd = wood.getContext('2d');
    wd.fillStyle = '#9b6b42'; wd.fillRect(0, 0, 512, 512);
    for (var wi = 0; wi < 180; wi++) {
      wd.strokeStyle = rnd() > 0.48 ? 'rgba(70,40,20,.40)' : 'rgba(205,158,106,.34)';
      wd.globalAlpha = between(rnd, 0.22, 0.7); wd.lineWidth = between(rnd, 0.6, 2.4);
      var wy = rnd() * 512;
      wd.beginPath(); wd.moveTo(0, wy); wd.bezierCurveTo(160, wy + between(rnd, -9, 9), 330, wy + between(rnd, -12, 12), 512, wy + between(rnd, -6, 6)); wd.stroke();
    }
    wd.globalAlpha = 1;
    c.wood = wood;

    /* 深色木板 */
    var woodDark = document.createElement('canvas'); woodDark.width = woodDark.height = 512;
    var wdd = woodDark.getContext('2d'); wdd.drawImage(wood, 0, 0);
    wdd.fillStyle = 'rgba(52,34,22,.36)'; wdd.fillRect(0, 0, 512, 512);
    wdd.strokeStyle = 'rgba(35,23,15,.46)'; wdd.lineWidth = 2;
    for (var bx = 0; bx <= 512; bx += 64) { wdd.beginPath(); wdd.moveTo(bx, 0); wdd.lineTo(bx, 512); wdd.stroke(); }
    c.woodDark = woodDark;

    /* 树皮 */
    var bark = document.createElement('canvas'); bark.width = bark.height = 256;
    var bk = bark.getContext('2d'); bk.fillStyle = '#6c5a49'; bk.fillRect(0, 0, 256, 256);
    for (var bi = 0; bi < 130; bi++) {
      bk.strokeStyle = rnd() > 0.5 ? 'rgba(42,33,25,.42)' : 'rgba(143,118,92,.32)';
      bk.lineWidth = between(rnd, 0.8, 3.2); var bx0 = rnd() * 256;
      bk.beginPath(); bk.moveTo(bx0, 0); bk.bezierCurveTo(bx0 + between(rnd, -12, 12), 90, bx0 + between(rnd, -8, 12), 170, bx0 + between(rnd, -6, 7), 256); bk.stroke();
    }
    c.bark = bark;

    /* 种植屋面 / 苔藓 */
    var roof = document.createElement('canvas'); roof.width = roof.height = 512;
    var rf = roof.getContext('2d'); rf.fillStyle = '#71845c'; rf.fillRect(0, 0, 512, 512);
    paintNoise(rf, 512, rnd, 80, ['#82936a', '#627650', '#8c986e', '#75865e', '#5d7150'], 6, 42, 0.22, 0.45);
    paintNoise(rf, 512, rnd, 1600, ['#a5ad7b', '#4d6241', '#b1aa7e', '#8c9a6a'], 0.6, 2.5, 0.2, 0.45);
    c.roof = roof;

    /* 砂石 / 泥地 */
    var sand = document.createElement('canvas'); sand.width = sand.height = 512;
    var sd = sand.getContext('2d'); sd.fillStyle = '#b8a88a'; sd.fillRect(0, 0, 512, 512);
    paintNoise(sd, 512, rnd, 110, ['#c2b293', '#a9997b', '#cbbda0', '#a09175'], 9, 44, 0.10, 0.25);
    paintNoise(sd, 512, rnd, 3000, ['#94856b', '#dfd1b4', '#8a7b61'], 0.5, 2, 0.12, 0.34);
    c.sand = sand;

    /* 水面反射纹与法线扰动 */
    var water = document.createElement('canvas'); water.width = water.height = 512;
    var wt = water.getContext('2d');
    var wg = wt.createLinearGradient(0, 0, 512, 512);
    wg.addColorStop(0, '#2f6065'); wg.addColorStop(0.45, '#3e7775'); wg.addColorStop(1, '#275356');
    wt.fillStyle = wg; wt.fillRect(0, 0, 512, 512);
    for (var ri = 0; ri < 46; ri++) {
      wt.strokeStyle = 'rgba(216,236,225,' + between(rnd, 0.04, 0.12).toFixed(3) + ')';
      wt.lineWidth = between(rnd, 1, 4);
      var ry = rnd() * 512, rx = rnd() * 512, rw = between(rnd, 25, 105);
      wt.beginPath(); wt.moveTo(rx, ry); wt.bezierCurveTo(rx + rw * 0.3, ry - 3, rx + rw * 0.65, ry + 4, rx + rw, ry); wt.stroke();
    }
    c.water = water;

    var waterN = document.createElement('canvas'); waterN.width = waterN.height = 512;
    var wn = waterN.getContext('2d'); wn.fillStyle = '#8080ff'; wn.fillRect(0, 0, 512, 512);
    var wnr = rng(9011);
    for (var rj = 0; rj < 150; rj++) {
      var wy2 = wnr() * 512, wsx = wnr() * 512, wl = between(wnr, 20, 90);
      wn.strokeStyle = wnr() > 0.5 ? 'rgba(104,122,255,.58)' : 'rgba(165,132,255,.52)';
      wn.lineWidth = between(wnr, 1.2, 4);
      wn.beginPath(); wn.moveTo(wsx, wy2); wn.quadraticCurveTo(wsx + wl * 0.5, wy2 - 5, wsx + wl, wy2 + 1); wn.stroke();
    }
    c.waterNormal = waterN;

    /* 柔和圆形蒙版：地面色块与接触阴影 */
    var blob = document.createElement('canvas'); blob.width = blob.height = 128;
    var bl = blob.getContext('2d'); var bg = bl.createRadialGradient(64, 64, 4, 64, 64, 64);
    bg.addColorStop(0, 'rgba(255,255,255,1)'); bg.addColorStop(0.55, 'rgba(255,255,255,.72)'); bg.addColorStop(1, 'rgba(255,255,255,0)');
    bl.fillStyle = bg; bl.fillRect(0, 0, 128, 128); c.blob = blob;

    return c;
  }

  function makeTexture(renderer, canvas, rx, ry, isColor) {
    var t = new T.CanvasTexture(canvas);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.repeat.set(rx == null ? 1 : rx, ry == null ? 1 : ry);
    t.anisotropy = renderer && renderer.capabilities ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 4;
    if (isColor !== false) t.encoding = T.sRGBEncoding;
    t.needsUpdate = true;
    return t;
  }

  function PBR(o) {
    var m = new T.MeshStandardMaterial(o);
    if (m.color) m.color.convertSRGBToLinear();
    if (m.emissive) m.emissive.convertSRGBToLinear();
    if (o.envMapIntensity !== undefined) m.envMapIntensity = o.envMapIntensity;
    return m;
  }

  var waterMats = [];
  var forestStats = { trees: 0, broadleaf: 0, conifer: 0, willow: 0, bamboo: 0, shrubs: 0, outer: 0 };

  function createMaterials(renderer) {
    var cv = buildCanvases();
    var M = {};
    var grassMap = makeTexture(renderer, cv.grass, 0.045, 0.045);
    var grassBump = makeTexture(renderer, cv.grass, 0.045, 0.045, false);
    M.grass = PBR({ map: grassMap, bumpMap: grassBump, bumpScale: 0.35, roughness: 1, metalness: 0, envMapIntensity: 0.35 });

    var pav = makeTexture(renderer, cv.pavers, 1, 1);
    M.roadMain = PBR({ map: pav, roughness: 0.93, metalness: 0, color: 0xffffff, envMapIntensity: 0.35 });
    M.roadSecondary = PBR({ map: makeTexture(renderer, cv.cool, 1, 1), roughness: 0.95, metalness: 0, color: 0xffffff, envMapIntensity: 0.3 });
    M.curb = PBR({ color: 0x928a7c, roughness: 0.9, metalness: 0.02 });
    M.curbLight = PBR({ color: 0xc2b8a6, roughness: 0.88, metalness: 0.02 });
    M.roadEdge = PBR({ color: 0x6f665d, roughness: 0.85, metalness: 0.03 });

    M.concrete = PBR({ map: makeTexture(renderer, cv.concrete, 2, 2), roughness: 0.9, metalness: 0, color: 0xffffff, envMapIntensity: 0.38 });
    M.concreteWarm = PBR({ map: makeTexture(renderer, cv.concrete, 2, 2), roughness: 0.88, metalness: 0, color: 0xe1d7c4, envMapIntensity: 0.35 });
    M.plaster = PBR({ color: 0xe3ded1, roughness: 0.88, metalness: 0 });
    M.plasterDark = PBR({ color: 0x6e6d67, roughness: 0.86, metalness: 0.02 });
    M.stone = PBR({ map: makeTexture(renderer, cv.stone, 2.2, 1.4), roughness: 0.93, metalness: 0, color: 0xffffff, envMapIntensity: 0.3 });
    M.stoneWarm = PBR({ map: makeTexture(renderer, cv.stone, 2.2, 1.4), roughness: 0.94, metalness: 0, color: 0xe3d7c4, envMapIntensity: 0.28 });
    M.stoneDark = PBR({ map: makeTexture(renderer, cv.stone, 2, 1.4), roughness: 0.93, metalness: 0, color: 0x7d776d, envMapIntensity: 0.25 });
    M.rock = PBR({ map: makeTexture(renderer, cv.rock, 2.0, 2.0), roughness: 0.97, metalness: 0, color: 0xd3cec4, envMapIntensity: 0.3 });
    M.rockDark = PBR({ map: makeTexture(renderer, cv.rock, 2.0, 2.0), roughness: 0.97, metalness: 0, color: 0xa39c8f, envMapIntensity: 0.28 });

    M.wood = PBR({ map: makeTexture(renderer, cv.wood, 1.8, 1.4), roughness: 0.76, metalness: 0, color: 0xffffff, envMapIntensity: 0.38 });
    M.woodWarm = PBR({ map: makeTexture(renderer, cv.wood, 1.8, 1.4), roughness: 0.75, metalness: 0, color: 0xe4c39d, envMapIntensity: 0.38 });
    M.woodDark = PBR({ map: makeTexture(renderer, cv.woodDark, 1.6, 1.5), roughness: 0.8, metalness: 0, color: 0xb3a08c, envMapIntensity: 0.32 });
    M.bark = PBR({ map: makeTexture(renderer, cv.bark, 1.5, 2.1), roughness: 0.95, metalness: 0, bumpMap: makeTexture(renderer, cv.bark, 1.5, 2.1, false), bumpScale: 0.55, color: 0xb8a58d, envMapIntensity: 0.25 });

    M.roofGreen = PBR({ map: makeTexture(renderer, cv.roof, 2.4, 2.4), roughness: 0.95, metalness: 0, color: 0xffffff, envMapIntensity: 0.25 });
    M.sand = PBR({ map: makeTexture(renderer, cv.sand, 2, 2), roughness: 1, metalness: 0, color: 0xffffff, envMapIntensity: 0.28 });
    M.barkMulch = PBR({ map: makeTexture(renderer, cv.rock, 1.5, 1.5), color: 0x7b6b59, roughness: 1, metalness: 0, envMapIntensity: 0.2 });

    M.metal = PBR({ color: 0x494c49, roughness: 0.34, metalness: 0.82, envMapIntensity: 1.25 });
    M.metalLight = PBR({ color: 0xa9aaa4, roughness: 0.36, metalness: 0.78, envMapIntensity: 1.25 });
    M.bronze = PBR({ color: 0x6e5440, roughness: 0.36, metalness: 0.78, envMapIntensity: 1.15 });
    M.copper = PBR({ color: 0x9b6a4f, roughness: 0.44, metalness: 0.7, envMapIntensity: 1.05 });
    M.whiteMetal = PBR({ color: 0xd6d6cf, roughness: 0.42, metalness: 0.45, envMapIntensity: 1.05 });
    M.dark = PBR({ color: 0x282c2a, roughness: 0.82, metalness: 0.08 });

    M.glass = new T.MeshPhysicalMaterial({ color: 0x89acb0, roughness: 0.06, metalness: 0.05, transparent: true, opacity: 0.38, envMapIntensity: 1.75, clearcoat: 1, clearcoatRoughness: 0.06, side: T.DoubleSide, depthWrite: false, transparent: true });
    M.glassDark = new T.MeshPhysicalMaterial({ color: 0x3d565b, roughness: 0.08, metalness: 0.22, transparent: true, opacity: 0.78, envMapIntensity: 1.65, clearcoat: 1, clearcoatRoughness: 0.06, depthWrite: false });
    M.glassGreen = new T.MeshPhysicalMaterial({ color: 0x4f8376, roughness: 0.04, metalness: 0.08, transparent: true, opacity: 0.5, envMapIntensity: 1.95, clearcoat: 1, clearcoatRoughness: 0.04, side: T.DoubleSide, depthWrite: false });
    M.glassClear = new T.MeshPhysicalMaterial({ color: 0xacc6c9, roughness: 0.045, metalness: 0.04, transparent: true, opacity: 0.27, envMapIntensity: 1.85, clearcoat: 1, clearcoatRoughness: 0.04, side: T.DoubleSide, depthWrite: false });
    M.glass.color.convertSRGBToLinear(); M.glassDark.color.convertSRGBToLinear(); M.glassGreen.color.convertSRGBToLinear(); M.glassClear.color.convertSRGBToLinear();
    M.windowDark = PBR({ color: 0x2f4448, roughness: 0.12, metalness: 0.55, envMapIntensity: 1.7 });
    M.windowWarm = PBR({ color: 0x9a825c, roughness: 0.4, metalness: 0.05, emissive: 0xd5ab6e, emissiveIntensity: 0.22, envMapIntensity: 0.8 });
    M.lamp = PBR({ color: 0xffe1a4, emissive: 0xffcb7a, emissiveIntensity: 1.25, roughness: 0.5, metalness: 0 });
    M.tankWater = PBR({ color: 0x69aab7, roughness: 0.34, metalness: 0, emissive: 0x348390, emissiveIntensity: 0.85, envMapIntensity: 0.65 });

    M.water = new T.MeshPhysicalMaterial({
      color: 0xffffff, map: makeTexture(renderer, cv.water, 0.032, 0.032), roughness: 0.12, metalness: 0.05,
      transparent: true, opacity: 0.9, envMapIntensity: 1.5, clearcoat: 1, clearcoatRoughness: 0.08,
      normalMap: makeTexture(renderer, cv.waterNormal, 0.045, 0.045, false), normalScale: new T.Vector2(0.38, 0.38)
    });
    M.waterMapCanvas = cv.water;
    M.waterNormalCanvas = cv.waterNormal;

    M.leaf = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.87, metalness: 0, side: T.DoubleSide, envMapIntensity: 0.35, vertexColors: true });
    M.blade = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.94, metalness: 0, side: T.DoubleSide, vertexColors: true });
    M.bamboo = PBR({ color: 0x9ca76f, roughness: 0.78, metalness: 0 });
    M.soil = PBR({ color: 0x62594d, roughness: 1, metalness: 0 });
    M.flower = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0, vertexColors: true });

    M.painting = PBR({ color: 0x303a36, roughness: 0.9, metalness: 0 });

    var blobTex = makeTexture(renderer, cv.blob, 1, 1);
    M.blobTex = blobTex;
    window.__zooBlobTex = blobTex;
    M.shadowMat = new T.MeshBasicMaterial({ color: 0x1c251f, map: blobTex, transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    M.patchMats = {};
    /* 环境贴图主要用于玻璃、金属与水面反射；压低漫反射强度，避免整张沙盘发白 */
    Object.keys(M).forEach(function (k) {
      var mat = M[k];
      if (mat && mat.isMeshStandardMaterial && mat.envMapIntensity !== undefined) mat.envMapIntensity *= 0.52;
    });
    return M;
  }

  function addWaterMaterial(M, color, opacity) {
    var m = M.water.clone();
    m.color.setHex(color).convertSRGBToLinear();
    m.opacity = opacity;
    m.normalMap = M.water.normalMap.clone();
    m.normalMap.needsUpdate = true;
    m.map = M.water.map.clone();
    m.map.needsUpdate = true;
    m.transparent = true;
    waterMats.push(m);
    return m;
  }
  function updateWater(dt) {
    for (var i = 0; i < waterMats.length; i++) {
      if (waterMats[i].normalMap) waterMats[i].normalMap.offset.x = (waterMats[i].normalMap.offset.x + dt * 0.012) % 1;
    }
  }

  function makeEnvironment(renderer) {
    var c = document.createElement('canvas'); c.width = 1024; c.height = 512;
    var ctx = c.getContext('2d');
    var sky = ctx.createLinearGradient(0, 0, 0, 512);
    sky.addColorStop(0, '#6e9bb9'); sky.addColorStop(0.32, '#a8c8d8'); sky.addColorStop(0.52, '#f1e8d7'); sky.addColorStop(0.6, '#d8d0b9'); sky.addColorStop(1, '#797f70');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, 1024, 512);
    var rnd = rng(921);
    for (var i = 0; i < 46; i++) {
      var x = rnd() * 1024, y = between(rnd, 50, 235), w = between(rnd, 45, 130), h = between(rnd, 10, 28);
      var g = ctx.createRadialGradient(x, y, 1, x, y, w);
      g.addColorStop(0, 'rgba(255,252,242,.68)'); g.addColorStop(0.55, 'rgba(255,248,232,.25)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.save(); ctx.translate(x, y); ctx.scale(1, h / w); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, w, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    var sun = ctx.createRadialGradient(235, 132, 2, 235, 132, 95);
    sun.addColorStop(0, 'rgba(255,248,222,1)'); sun.addColorStop(0.16, 'rgba(255,239,205,.95)'); sun.addColorStop(0.4, 'rgba(255,226,180,.32)'); sun.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sun; ctx.beginPath(); ctx.arc(235, 132, 95, 0, Math.PI * 2); ctx.fill();
    var tex = new T.CanvasTexture(c); tex.mapping = T.EquirectangularReflectionMapping; tex.encoding = T.sRGBEncoding;
    var pmrem = new T.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    var env = pmrem.fromEquirectangular(tex).texture;
    tex.dispose(); pmrem.dispose();
    return env;
  }

  /* ---------- 几何与网格 ---------- */
  function mesh(parent, geo, mat, x, y, z, opt) {
    opt = opt || {};
    var m = new T.Mesh(geo, mat);
    m.position.set(x || 0, y || 0, z || 0);
    m.rotation.set(opt.rx || 0, opt.ry || 0, opt.rz || 0);
    m.castShadow = opt.cast !== false;
    m.receiveShadow = opt.receive !== false;
    if (opt.name) m.name = opt.name;
    if (opt.order != null) m.renderOrder = opt.order;
    parent.add(m);
    return m;
  }
  function addBox(parent, w, h, d, mat, x, yBottom, z, opt) {
    opt = opt || {};
    return mesh(parent, new T.BoxGeometry(w, h, d), mat, x, (yBottom || 0) + h / 2, z, opt);
  }
  function addCyl(parent, rTop, rBottom, h, seg, mat, x, yBottom, z, opt) {
    opt = opt || {};
    return mesh(parent, new T.CylinderGeometry(rTop, rBottom, h, seg || 12, 1, !!opt.open), mat, x, (yBottom || 0) + h / 2, z, opt);
  }
  function addBeam(parent, a, b, r, mat, opt) {
    opt = opt || {};
    var va = new T.Vector3(a[0], a[1], a[2]), vb = new T.Vector3(b[0], b[1], b[2]);
    var dir = vb.clone().sub(va), len = dir.length();
    var geo = new T.CylinderGeometry(opt.rTop != null ? opt.rTop : r, r, len, opt.seg || 6, 1);
    var m = new T.Mesh(geo, mat);
    m.position.copy(va).add(vb).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize());
    m.castShadow = opt.cast !== false; m.receiveShadow = opt.receive !== false;
    parent.add(m); return m;
  }
  function addSphere(parent, radius, mat, x, y, z, sx, sy, sz, opt) {
    opt = opt || {};
    var m = mesh(parent, new T.SphereGeometry(radius, 18, 12), mat, x, y, z, opt);
    m.scale.set(sx == null ? 1 : sx, sy == null ? 1 : sy, sz == null ? 1 : sz);
    return m;
  }
  function addShapePlane(parent, pts, mat, y, holes, opt) {
    var sh = shapeFromXZ(pts, holes);
    var geo = new T.ShapeGeometry(sh, 12);
    geo.rotateX(-Math.PI / 2);
    return mesh(parent, geo, mat, 0, y || 0, 0, Object.assign({ cast: false }, opt || {}));
  }
  function addExtrude(parent, pts, h, mats, yBase, opt) {
    opt = opt || {};
    var sh = pts && pts.isShape ? pts : shapeFromXZ(pts, opt.holes);
    var geo = new T.ExtrudeGeometry(sh, {
      depth: h, curveSegments: opt.curveSegments || 8, bevelEnabled: !!opt.bevel,
      bevelSegments: opt.bevelSegments || 2, bevelSize: opt.bevel || 0, bevelThickness: opt.bevel || 0
    });
    geo.rotateX(-Math.PI / 2);
    return mesh(parent, geo, mats, 0, yBase || 0, 0, { cast: opt.cast !== false, receive: opt.receive !== false, name: opt.name });
  }
  function shapeFromXZ(pts, holes) {
    var sh = new T.Shape();
    for (var i = 0; i < pts.length; i++) {
      var px = pts[i][0], py = -pts[i][1];
      if (i === 0) sh.moveTo(px, py); else sh.lineTo(px, py);
    }
    sh.closePath();
    if (holes) for (var h = 0; h < holes.length; h++) {
      var hp = holes[h], path = new T.Path();
      for (var j = 0; j < hp.length; j++) {
        var hx = hp[j][0], hy = -hp[j][1];
        if (j === 0) path.moveTo(hx, hy); else path.lineTo(hx, hy);
      }
      path.closePath(); sh.holes.push(path);
    }
    return sh;
  }
  function roundedRectPoints(cx, cz, w, d, r, seg) {
    r = Math.min(r || 4, w / 2, d / 2); seg = seg || 5;
    var pts = [], corners = [
      [cx + w / 2 - r, cz - d / 2 + r, -Math.PI / 2, 0],
      [cx + w / 2 - r, cz + d / 2 - r, 0, Math.PI / 2],
      [cx - w / 2 + r, cz + d / 2 - r, Math.PI / 2, Math.PI],
      [cx - w / 2 + r, cz - d / 2 + r, Math.PI, Math.PI * 1.5]
    ];
    for (var c = 0; c < 4; c++) {
      for (var s = 0; s <= seg; s++) {
        var a = corners[c][2] + (corners[c][3] - corners[c][2]) * s / seg;
        pts.push([corners[c][0] + Math.cos(a) * r, corners[c][1] + Math.sin(a) * r]);
      }
    }
    return pts;
  }
  function ellipsePoints(cx, cz, rx, rz, n, rotation, jitter) {
    var pts = [], cs = Math.cos(rotation || 0), sn = Math.sin(rotation || 0);
    for (var i = 0; i < n; i++) {
      var a = i / n * Math.PI * 2, rr = 1 + (jitter || 0) * Math.sin(a * 3 + 0.8) + (jitter || 0) * 0.55 * Math.cos(a * 5 - 0.4);
      var lx = Math.cos(a) * rx * rr, lz = Math.sin(a) * rz * rr;
      pts.push([cx + lx * cs - lz * sn, cz + lx * sn + lz * cs]);
    }
    return pts;
  }
  function scalePoints(pts, cx, cz, s, dy) {
    return pts.map(function (p) { return [cx + (p[0] - cx) * s, cz + (p[1] - cz) * s + (dy || 0)]; });
  }
  function smoothClosed(points, n) {
    var v = points.map(function (p) { return new T.Vector3(p[0], 0, p[1]); });
    var curve = new T.CatmullRomCurve3(v, true, 'centripetal');
    return curve.getSpacedPoints(n || Math.max(28, points.length * 4)).slice(0, -1).map(function (p) { return [p.x, p.z]; });
  }

  /* 采样一条道路并生成带状顶面 */
  function addRibbon(parent, pts, width, mat, y, opt) {
    opt = opt || {};
    var closed = opt.closed !== false;
    var curve = new T.CatmullRomCurve3(pts.map(function (p) { return new T.Vector3(p[0], 0, p[1]); }), closed, 'centripetal');
    var n = opt.segments || (closed ? 220 : 90);
    var pos = [], uv = [], idx = [], uAcc = 0, prev = null, lat = opt.latOffset || 0;
    for (var i = 0; i <= n; i++) {
      var t = i / n, p = curve.getPoint(t), tg = curve.getTangent(t);
      tg.y = 0; if (tg.lengthSq() < 0.0001) tg.set(0, 0, 1); tg.normalize();
      var nx = -tg.z, nz = tg.x, cx = p.x + nx * lat, cz = p.z + nz * lat;
      var hw = width / 2;
      pos.push(cx - nx * hw, 0, cz - nz * hw, cx + nx * hw, 0, cz + nz * hw);
      if (prev) uAcc += Math.hypot(p.x - prev.x, p.z - prev.z);
      var u = uAcc / (opt.tile || 44);
      uv.push(u, 0, u, 1);
      if (i < n) { var a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      prev = p;
    }
    var geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx); geo.computeVertexNormals();
    var mesh0 = mesh(parent, geo, mat, 0, y || 0, 0, { cast: false, receive: true });
    return mesh0;
  }

  function addRoad(parent, pts, opt) {
    opt = opt || {};
    var M = opt.M, w = opt.width || 32, y = opt.y == null ? 0.28 : opt.y;
    addRibbon(parent, pts, w + (opt.curbWide || 6), opt.curbMat || M.curb, y - 0.15, { closed: opt.closed !== false, tile: opt.tile, segments: opt.segments, latOffset: 0 });
    addRibbon(parent, pts, w, opt.mat || M.roadMain, y, { closed: opt.closed !== false, tile: opt.tile || 42, segments: opt.segments, latOffset: 0 });
    if (opt.inlay) {
      var off = w / 2 - 2.1;
      addRibbon(parent, pts, 1.3, opt.inlayMat || M.roadEdge, y + 0.035, { closed: opt.closed !== false, tile: 30, segments: opt.segments, latOffset: off });
      addRibbon(parent, pts, 1.3, opt.inlayMat || M.roadEdge, y + 0.035, { closed: opt.closed !== false, tile: 30, segments: opt.segments, latOffset: -off });
    }
  }

  /* 软边地面色块、建筑接触阴影 */
  function addGroundPatch(parent, x, z, rx, rz, color, opacity, rot) {
    var mat = new T.MeshBasicMaterial({ color: color, map: window.__zooBlobTex || null, transparent: true, opacity: opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    mat.color.convertSRGBToLinear();
    var geo = new T.CircleGeometry(1, 40); geo.rotateX(-Math.PI / 2);
    var m = new T.Mesh(geo, mat); m.position.set(x, 0.055, z); m.scale.set(rx, 1, rz); m.rotation.y = rot || 0; m.renderOrder = 1; parent.add(m); return m;
  }
  function addContactShadow(parent, x, z, rx, rz, opacity, rot) {
    var M = parent.userData.M;
    var mat = M.shadowMat.clone(); mat.opacity = opacity == null ? 0.42 : opacity;
    var geo = new T.CircleGeometry(1, 36); geo.rotateX(-Math.PI / 2);
    var m = new T.Mesh(geo, mat); m.position.set(x, 0.075, z); m.scale.set(rx, 1, rz); m.rotation.y = rot || 0; m.renderOrder = 2; parent.add(m); return m;
  }

  /* 建筑标识牌 */
  function addSign(parent, title, sub, w, h, x, yBottom, z, opt) {
    opt = opt || {};
    var cv = document.createElement('canvas'); cv.width = 1024; cv.height = 256;
    var ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, 1024, 256);
    if (opt.bg !== false) {
      ctx.fillStyle = opt.bg || 'rgba(38,45,40,.92)';
      roundRect(ctx, 16, 16, 992, 224, 28); ctx.fill();
      ctx.strokeStyle = opt.border || 'rgba(208,187,144,.65)'; ctx.lineWidth = 4;
      roundRect(ctx, 28, 28, 968, 200, 22); ctx.stroke();
    }
    ctx.fillStyle = opt.fg || '#f2ead9'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '700 ' + (opt.titleSize || 92) + 'px "Microsoft YaHei","PingFang SC",sans-serif';
    ctx.fillText(title, 512, sub ? 105 : 128);
    if (sub) {
      ctx.fillStyle = opt.subColor || 'rgba(226,210,177,.86)';
      ctx.font = '600 28px "Helvetica Neue",Arial,sans-serif';
      ctx.fillText(sub, 512, 190);
    }
    var tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding; tex.anisotropy = 8;
    var mat = new T.MeshBasicMaterial({ map: tex, transparent: true, opacity: 1, depthWrite: false, side: T.DoubleSide });
    if (opt.bg !== false) addBox(parent, w * 0.9, h * 0.82, 1.2, opt.backingMat || (parent.userData.M && parent.userData.M.dark) || new T.MeshStandardMaterial({ color: 0x282d29 }), x, yBottom + h * 0.09, z - 1.25, { ry: opt.ry || 0, cast: false });
    var m = new T.Mesh(new T.PlaneGeometry(w, h), mat);
    m.position.set(x, yBottom + h / 2, z); m.rotation.y = opt.ry || 0; parent.add(m); return m;
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }

  /* ---------- 树木与植被 ---------- */
  var leafGeo, bladeGeo, flowerGeo;
  function getLeafGeo() {
    if (leafGeo) return leafGeo;
    var s = new T.Shape();
    s.moveTo(0, -0.52); s.bezierCurveTo(0.24, -0.34, 0.38, 0.10, 0, 0.54);
    s.bezierCurveTo(-0.38, 0.10, -0.24, -0.34, 0, -0.52);
    leafGeo = new T.ShapeGeometry(s, 4); leafGeo.rotateX(-Math.PI / 2);
    var lc = []; for (var li = 0; li < leafGeo.attributes.position.count; li++) lc.push(1, 1, 1);
    leafGeo.setAttribute('color', new T.Float32BufferAttribute(lc, 3));
    return leafGeo;
  }
  function leafColor(hex, rnd) {
    var c = new T.Color(hex); c.offsetHSL(between(rnd, -0.015, 0.015), between(rnd, -0.06, 0.05), between(rnd, -0.07, 0.07));
    c.convertSRGBToLinear(); return c;
  }
  function buildLeaves(parent, items, M) {
    if (!items.length) return null;
    var mesh0 = new T.InstancedMesh(getLeafGeo(), M.leaf, items.length);
    var dummy = new T.Object3D();
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      dummy.position.set(it.p[0], it.p[1], it.p[2]);
      dummy.rotation.set(it.r[0], it.r[1], it.r[2], 'YXZ');
      dummy.scale.set(it.s * (it.w || 0.66), 1, it.s);
      dummy.updateMatrix(); mesh0.setMatrixAt(i, dummy.matrix);
      mesh0.setColorAt(i, it.c);
    }
    mesh0.instanceMatrix.needsUpdate = true; if (mesh0.instanceColor) mesh0.instanceColor.needsUpdate = true;
    mesh0.castShadow = true; mesh0.receiveShadow = true; mesh0.frustumCulled = false;
    parent.add(mesh0); return mesh0;
  }
  function leafItem(items, x, y, z, size, col, rnd, tilt) {
    items.push({ p: [x, y, z], r: [between(rnd, -tilt, tilt), rnd() * Math.PI * 2, between(rnd, -tilt * 0.48, tilt * 0.48)], s: size, c: col });
  }
  function trunk(parent, x, z, h, r, M, leanX, leanZ, cast) {
    var m = addCyl(parent, r * 0.56, r, h, 7, M.bark, x, 0.1, z, { rz: leanX || 0, rx: leanZ || 0, cast: cast !== false });
    return m;
  }

  function addBroadleaf(parent, x, z, s, rnd, M, opt) {
    opt = opt || {};
    forestStats.trees++; forestStats.broadleaf++;
    var g = new T.Group(); g.userData.M = M; parent.add(g); g.position.set(x, 0, z);
    var palettes = opt.palette || [0x48634a, 0x567452, 0x637e58, 0x70895f, 0x4d6a4e, 0x7c9362];
    var leanX = between(rnd, -0.055, 0.055), leanZ = between(rnd, -0.045, 0.045);
    var th = between(rnd, 24, 35) * s, tr = between(rnd, 1.7, 2.5) * s;
    trunk(g, 0, 0, th, tr, M, leanX, leanZ);
    var topX = -leanZ * th, topZ = leanX * th;
    /* 主枝：从主干上部向树冠边缘伸展 */
    var clusters = [];
    var n = 7;
    for (var i = 0; i < n; i++) {
      var ang = (i / n) * Math.PI * 2 + between(rnd, -0.35, 0.35);
      var rad = between(rnd, 16, 28) * s, cy = th + between(rnd, 8, 21) * s;
      var cx = topX + Math.cos(ang) * rad * 0.72, cz = topZ + Math.sin(ang) * rad * 0.72;
      addBeam(g, [topX, th * 0.8, topZ], [cx, cy, cz], between(rnd, 0.65, 1.1) * s, M.bark, { rTop: 0.28 * s, seg: 5 });
      clusters.push({ x: cx, z: cz, y: cy, rx: between(rnd, 13, 21) * s, ry: between(rnd, 8, 13) * s, rz: between(rnd, 13, 20) * s });
    }
    clusters.push({ x: topX, z: topZ, y: th + 23 * s, rx: 18 * s, ry: 12 * s, rz: 17 * s });
    clusters.push({ x: topX - 9 * s, z: topZ + 4 * s, y: th + 16 * s, rx: 13 * s, ry: 9 * s, rz: 12 * s });
    var items = [];
    var per = Math.round((opt.density || 28) * 1.42);
    for (var c = 0; c < clusters.length; c++) {
      var cl = clusters[c];
      for (var k = 0; k < per; k++) {
        var u = rnd() * 2 - 1, a = rnd() * Math.PI * 2, rr = Math.pow(rnd(), 0.42);
        var sq = Math.sqrt(1 - u * u);
        var lx = cl.x + Math.cos(a) * sq * cl.rx * rr, lz = cl.z + Math.sin(a) * sq * cl.rz * rr, ly = cl.y + u * cl.ry * (0.72 + 0.25 * rnd());
        var col = leafColor(pick(rnd, palettes), rnd);
        leafItem(items, lx, ly, lz, between(rnd, 6.7, 9.8) * s, col, rnd, 1.35);
      }
    }
    buildLeaves(g, items, M);
    addContactShadow(g, 4, 5, 29 * s, 24 * s, 0.25);
    return g;
  }

  function addConifer(parent, x, z, s, rnd, M, opt) {
    opt = opt || {};
    forestStats.trees++; forestStats.conifer++;
    var g = new T.Group(); g.userData.M = M; parent.add(g); g.position.set(x, 0, z);
    var palette = opt.palette || [0x334f43, 0x3d5b49, 0x46654f, 0x2f4a3e, 0x526e55];
    var h = between(rnd, 46, 62) * s;
    trunk(g, 0, 0, h * 0.9, 1.45 * s, M);
    var items = [];
    var tiers = 7;
    for (var t = 0; t < tiers; t++) {
      var f = t / (tiers - 1);
      var y = (13 + f * (h - 18)) * s;
      var maxR = (22 * (1 - f * 0.82) + 4) * s;
      var branches = 7 - Math.floor(f * 2);
      for (var b = 0; b < branches; b++) {
        var a = (b / branches) * Math.PI * 2 + t * 0.64 + between(rnd, -0.28, 0.28);
        var reach = maxR * between(rnd, 0.75, 1.08);
        var bx = Math.cos(a) * reach, bz = Math.sin(a) * reach;
        addBeam(g, [0, y + 2 * s, 0], [bx * 0.72, y - 2.2 * s, bz * 0.72], 0.32 * s, M.bark, { rTop: 0.12 * s, seg: 4, cast: false });
        var leafCount = 2;
        for (var k = 0; k < leafCount; k++) {
          var lr = reach * between(rnd, 0.42, 1.02), ang2 = a + between(rnd, -0.28, 0.28);
          var col = leafColor(pick(rnd, palette), rnd);
          leafItem(items, Math.cos(ang2) * lr, y - between(rnd, 0.8, 5.8) * s, Math.sin(ang2) * lr, between(rnd, 7.6, 11.4) * s, col, rnd, 1.1);
          leafItem(items, Math.cos(ang2 + 0.38) * lr * 0.8, y - between(rnd, 2.5, 8) * s, Math.sin(ang2 + 0.38) * lr * 0.8, between(rnd, 6.2, 9.4) * s, leafColor(pick(rnd, palette), rnd), rnd, 1.1);
        }
      }
    }
    for (var tip = 0; tip < 5; tip++) leafItem(items, between(rnd, -2, 2) * s, (h - 2 + tip * 1.6) * s, between(rnd, -2, 2) * s, between(rnd, 5, 7) * s, leafColor(pick(rnd, palette), rnd), rnd, 0.9);
    buildLeaves(g, items, M);
    addContactShadow(g, 4, 5, 17 * s, 15 * s, 0.22);
    return g;
  }

  function addAcacia(parent, x, z, s, rnd, M, opt) {
    opt = opt || {};
    forestStats.trees++; forestStats.broadleaf++;
    var g = new T.Group(); g.userData.M = M; parent.add(g); g.position.set(x, 0, z);
    var palette = opt.palette || [0x66764f, 0x78865a, 0x8b9361, 0x596b48, 0x7c8b5a];
    var th = between(rnd, 27, 35) * s;
    trunk(g, 0, 0, th, 1.7 * s, M);
    var clusters = [[-18, 2, 25, 6.5, 15], [12, 7, 23, 6.3, 17], [0, -13, 26, 7, 16], [24, -10, 17, 6, 12], [-25, -12, 16, 5.5, 11]];
    for (var i = 0; i < 3; i++) {
      var a = i * 2.1 + 0.4;
      addBeam(g, [0, th * 0.72, 0], [Math.cos(a) * 16 * s, th + 5 * s, Math.sin(a) * 16 * s], 0.92 * s, M.bark, { rTop: 0.38 * s, seg: 5 });
    }
    var items = [];
    for (var c = 0; c < clusters.length; c++) {
      var cl = clusters[c];
      addBeam(g, [0, th * 0.82, 0], [cl[0] * s, th + 7 * s, cl[1] * s], 0.62 * s, M.bark, { rTop: 0.22 * s, seg: 5 });
      for (var k = 0; k < 34; k++) {
        var a2 = rnd() * Math.PI * 2, rr = Math.sqrt(rnd());
        leafItem(items, (cl[0] + Math.cos(a2) * cl[2] * rr) * s, (th + cl[3] * (rnd() - 0.35)) * s, (cl[1] + Math.sin(a2) * cl[4] * rr) * s, between(rnd, 5.6, 8.2) * s, leafColor(pick(rnd, palette), rnd), rnd, 1.5);
      }
    }
    buildLeaves(g, items, M);
    addContactShadow(g, 5, 5, 29 * s, 26 * s, 0.2);
    return g;
  }

  function addWillow(parent, x, z, s, rnd, M) {
    forestStats.trees++; forestStats.willow++;
    var g = new T.Group(); g.userData.M = M; parent.add(g); g.position.set(x, 0, z);
    var palette = [0x788c5c, 0x879966, 0x6e8458, 0x93a26d, 0x7b8f60];
    var th = between(rnd, 28, 36) * s;
    trunk(g, 0, 0, th, 2.2 * s, M, 0.06, -0.05);
    var topX = 0.05 * th, topZ = -0.06 * th;
    var items = [];
    var hub = [[0, 4, 23, 9, 21], [-19, -9, 21, 8, 17], [20, 7, 20, 8, 17], [2, -21, 18, 7, 16]];
    for (var c = 0; c < hub.length; c++) {
      var cl = hub[c];
      for (var k = 0; k < 24; k++) {
        var a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd());
        leafItem(items, (cl[0] + Math.cos(a) * cl[2] * rr) * s, (th + cl[3] * (rnd() * 1.6 - 0.45)) * s, (cl[1] + Math.sin(a) * cl[4] * rr) * s, between(rnd, 5.4, 7.8) * s, leafColor(pick(rnd, palette), rnd), rnd, 1.3);
      }
    }
    for (var b = 0; b < 10; b++) {
      var ang = b / 10 * Math.PI * 2 + between(rnd, -0.25, 0.25), rad = between(rnd, 13, 25) * s;
      var bx = Math.cos(ang) * rad, bz = Math.sin(ang) * rad;
      var topY = th + between(rnd, 11, 19) * s;
      addBeam(g, [topX, th * 0.88, topZ], [bx, topY, bz], 0.5 * s, M.bark, { rTop: 0.16 * s, seg: 4, cast: false });
      for (var d = 0; d < 9; d++) {
        var ff = d / 8;
        var lx = bx + Math.cos(ang) * ff * 2 * s, lz = bz + Math.sin(ang) * ff * 2 * s;
        var ly = topY - ff * between(rnd, 19, 28) * s;
        leafItem(items, lx, ly, lz, between(rnd, 5.0, 7.1) * s, leafColor(pick(rnd, palette), rnd), rnd, 0.7);
      }
    }
    buildLeaves(g, items, M);
    addContactShadow(g, 5, 5, 27 * s, 24 * s, 0.22);
    return g;
  }

  function addBambooClump(parent, x, z, s, rnd, M, opt) {
    opt = opt || {};
    forestStats.bamboo++;
    var g = new T.Group(); g.userData.M = M; parent.add(g); g.position.set(x, 0, z);
    var palette = [0x6e8951, 0x7c965b, 0x899e61, 0x627d4d, 0x94a66c];
    var items = [], culms = opt.culms || 9;
    for (var c = 0; c < culms; c++) {
      var a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()) * 9 * s;
      var bx = Math.cos(a) * rr, bz = Math.sin(a) * rr, h = between(rnd, 33, 54) * s;
      var leanX = between(rnd, -0.05, 0.05), leanZ = between(rnd, -0.05, 0.05);
      addCyl(g, 0.48 * s, 0.7 * s, h, 5, M.bamboo, bx, 0, bz, { rz: leanX, rx: leanZ, cast: false });
      for (var n = 0; n < 4; n++) addCyl(g, 0.72 * s, 0.72 * s, 0.7 * s, 6, M.barkMulch, bx + Math.sin(leanX) * h * (0.25 + n * 0.18), h * (0.25 + n * 0.18), bz + Math.sin(leanZ) * h * (0.25 + n * 0.18), { rz: leanX, rx: leanZ, cast: false });
      var topX = bx - leanZ * h, topZ = bz + leanX * h;
      for (var l = 0; l < 10; l++) {
        var ly = topX !== undefined ? h * between(rnd, 0.58, 1.02) : h;
        var lx = bx + between(rnd, -7, 7) * s, lz = bz + between(rnd, -7, 7) * s;
        leafItem(items, topX + (lx - bx) * 0.85, ly + (l > 6 ? 3 * s : 0), topZ + (lz - bz) * 0.85, between(rnd, 6.3, 9.4) * s, leafColor(pick(rnd, palette), rnd), rnd, 1.05);
      }
    }
    buildLeaves(g, items, M);
    addContactShadow(g, 4, 4, 15 * s, 13 * s, 0.22);
    return g;
  }

  function addShrub(parent, x, z, s, rnd, M, palette) {
    forestStats.shrubs++;
    var g = new T.Group(); g.userData.M = M; parent.add(g); g.position.set(x, 0, z);
    palette = palette || [0x4c684c, 0x5c7854, 0x6e865b, 0x789064, 0x4a644a];
    var items = [], r = 9 * s;
    for (var i = 0; i < 34; i++) {
      var a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()), lx = Math.cos(a) * r * rr, lz = Math.sin(a) * r * rr;
      var ly = 2.5 + (1 - rr * 0.7) * between(rnd, 4, 11) * s;
      leafItem(items, lx, ly, lz, between(rnd, 4.0, 6.4) * s, leafColor(pick(rnd, palette), rnd), rnd, 1.1);
    }
    buildLeaves(g, items, M);
    return g;
  }

  function getBladeGeo() {
    if (bladeGeo) return bladeGeo;
    var geo = new T.PlaneGeometry(0.17, 1, 1, 2); geo.translate(0, 0.5, 0);
    var bc = []; for (var bi = 0; bi < geo.attributes.position.count; bi++) bc.push(1, 1, 1);
    geo.setAttribute('color', new T.Float32BufferAttribute(bc, 3));
    bladeGeo = geo; return geo;
  }
  function addReeds(parent, pts, count, rnd, M, opt) {
    opt = opt || {};
    var g = new T.Group(); g.userData.M = M; parent.add(g);
    var geo = getBladeGeo(), mat = M.blade;
    var mesh0 = new T.InstancedMesh(geo, mat, count), dummy = new T.Object3D();
    var colors = opt.colors || [0x87915f, 0x9a9b69, 0x75865b, 0xb3a477, 0x6f8054, 0xc1ad7c];
    var catCount = 0, catPos = [];
    for (var i = 0; i < count; i++) {
      var p = pts[Math.floor(rnd() * pts.length)];
      var x = p[0] + between(rnd, -5, 5), z = p[1] + between(rnd, -5, 5);
      var h = between(rnd, opt.minH || 12, opt.maxH || 26), w = between(rnd, 1.0, 2.2);
      dummy.position.set(x, 0.15, z); dummy.rotation.set(between(rnd, -0.22, 0.22), rnd() * Math.PI * 2, between(rnd, -0.25, 0.25)); dummy.scale.set(w, h, 1); dummy.updateMatrix(); mesh0.setMatrixAt(i, dummy.matrix);
      mesh0.setColorAt(i, leafColor(pick(rnd, colors), rnd));
      if (i % 7 === 0) { catCount++; catPos.push([x, h * 0.84 + 0.15, z]); }
    }
    mesh0.castShadow = false; mesh0.receiveShadow = true; mesh0.frustumCulled = false; mesh0.instanceMatrix.needsUpdate = true; if (mesh0.instanceColor) mesh0.instanceColor.needsUpdate = true; g.add(mesh0);
    if (catCount) {
      var cg = new T.CylinderGeometry(0.8, 0.95, 5.2, 6); cg.translate(0, 2.6, 0);
      var cm = new T.InstancedMesh(cg, PBR({ color: 0x6f523a, roughness: 0.95, metalness: 0 }), catCount);
      for (var j = 0; j < catCount; j++) { dummy.position.set(catPos[j][0], catPos[j][1], catPos[j][2]); dummy.rotation.set(0, rnd() * 3, 0); dummy.scale.set(1, between(rnd, 0.8, 1.25), 1); dummy.updateMatrix(); cm.setMatrixAt(j, dummy.matrix); }
      cm.castShadow = true; cm.instanceMatrix.needsUpdate = true; g.add(cm);
    }
    return g;
  }

  function getFlowerGeo() {
    if (flowerGeo) return flowerGeo;
    flowerGeo = new T.IcosahedronGeometry(1, 1);
    var fc = []; for (var fi = 0; fi < flowerGeo.attributes.position.count; fi++) fc.push(1, 1, 1);
    flowerGeo.setAttribute('color', new T.Float32BufferAttribute(fc, 3));
    return flowerGeo;
  }
  function addFlowers(parent, x, z, rx, rz, count, rnd, M, palette) {
    var g = new T.Group(); g.userData.M = M; parent.add(g);
    var mesh0 = new T.InstancedMesh(getFlowerGeo(), M.flower, count), dummy = new T.Object3D();
    palette = palette || [0xe8d8c1, 0xd6a4a5, 0xe6c572, 0xf1e8d8, 0xb7a6c4, 0xe4b28d];
    for (var i = 0; i < count; i++) {
      var a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd());
      var fx = x + Math.cos(a) * rx * rr, fz = z + Math.sin(a) * rz * rr;
      dummy.position.set(fx, 1.4 + rnd() * 2.6, fz); dummy.rotation.set(rnd() * 3, rnd() * 3, 0); dummy.scale.setScalar(between(rnd, 1.0, 2.1)); dummy.updateMatrix(); mesh0.setMatrixAt(i, dummy.matrix);
      mesh0.setColorAt(i, leafColor(pick(rnd, palette), rnd));
    }
    mesh0.castShadow = false; mesh0.instanceMatrix.needsUpdate = true; if (mesh0.instanceColor) mesh0.instanceColor.needsUpdate = true; mesh0.frustumCulled = false; g.add(mesh0);
    return g;
  }

  function addLilyPads(parent, cx, cz, rx, rz, count, rnd, M) {
    var g = new T.Group(); g.userData.M = M; parent.add(g);
    var geo = new T.CircleGeometry(1, 12, 0.22, Math.PI * 1.82); geo.rotateX(-Math.PI / 2);
    var mat = PBR({ color: 0x617e57, roughness: 0.8, metalness: 0, side: T.DoubleSide });
    var mesh0 = new T.InstancedMesh(geo, mat, count), dummy = new T.Object3D();
    for (var i = 0; i < count; i++) {
      var a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd());
      dummy.position.set(cx + Math.cos(a) * rx * rr, 0.34 + i * 0.001, cz + Math.sin(a) * rz * rr); dummy.rotation.set(0, rnd() * Math.PI * 2, 0); dummy.scale.set(between(rnd, 2, 4.3), 1, between(rnd, 2, 4.3)); dummy.updateMatrix(); mesh0.setMatrixAt(i, dummy.matrix);
      mesh0.setColorAt(i, leafColor(pick(rnd, [0x5c7955, 0x688560, 0x55714f, 0x7a8e66]), rnd));
    }
    mesh0.receiveShadow = true; mesh0.castShadow = false; mesh0.instanceMatrix.needsUpdate = true; g.add(mesh0);
    /* 少量莲花 */
    for (var k = 0; k < Math.min(6, Math.floor(count / 5)); k++) {
      var a2 = rnd() * Math.PI * 2, r2 = Math.sqrt(rnd());
      addSphere(g, 1.35, PBR({ color: k % 2 ? 0xe4b6b8 : 0xf1e1d5, roughness: 0.8, metalness: 0 }), cx + Math.cos(a2) * rx * r2 * 0.8, 0.8, cz + Math.sin(a2) * rz * r2 * 0.8, 1, 0.55, 1.2, { cast: false });
    }
    return g;
  }

  function addRock(parent, x, z, rx, ry, rz, seed, M, opt) {
    opt = opt || {};
    var geo = new T.IcosahedronGeometry(1, opt.detail == null ? 2 : opt.detail);
    var pos = geo.attributes.position, rnd = rng(seed || 7);
    function noise(x, y, z) {
      var a = Math.sin(x * 3.17 + 1.31) * Math.cos(z * 2.43 - 0.7);
      var b = Math.sin(y * 4.9 + z * 2.1) * 0.55;
      var c = Math.cos(x * 7.1 + y * 3.2 + z * 4.8) * 0.28;
      return 1 + 0.13 * a + 0.08 * b + 0.05 * c;
    }
    for (var i = 0; i < pos.count; i++) {
      var vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i), n = noise(vx + seed * 0.13, vy, vz - seed * 0.07);
      /* 压扁形成岩床的层理 */
      pos.setXYZ(i, vx * rx * n, (vy * (vy < 0 ? 0.58 : 0.92) * ry) * (0.92 + 0.04 * n), vz * rz * n);
    }
    pos.needsUpdate = true; geo.computeVertexNormals();
    var mat = opt.mat || (seed % 3 === 0 ? M.rockDark : M.rock);
    var m = mesh(parent, geo, mat, x, (opt.y || 0) + ry * 0.56, z, { ry: (seed % 11) * 0.57, rx: opt.rx || 0, rz: opt.rz || 0, cast: true, receive: true });
    if (opt.moss) {
      for (var k = 0; k < (opt.moss === true ? 2 : opt.moss); k++) {
        var mo = addSphere(m, 1, PBR({ color: k % 2 ? 0x627653 : 0x73855e, roughness: 1, metalness: 0 }), between(rnd, -0.38, 0.38), between(rnd, 0.52, 0.82), between(rnd, -0.34, 0.34), between(rnd, 0.22, 0.42), 0.1, between(rnd, 0.22, 0.42), { cast: false });
      }
    }
    return m;
  }

  window.ZooKit = {
    rng: rng, clamp: clamp, between: between, pick: pick,
    createMaterials: createMaterials, makeEnvironment: makeEnvironment, addWaterMaterial: addWaterMaterial, updateWater: updateWater,
    mesh: mesh, box: addBox, cyl: addCyl, beam: addBeam, sphere: addSphere,
    shapePlane: addShapePlane, extrude: addExtrude, shapeFromXZ: shapeFromXZ, roundedRectPoints: roundedRectPoints,
    ellipsePoints: ellipsePoints, scalePoints: scalePoints, smoothClosed: smoothClosed,
    ribbon: addRibbon, road: addRoad,
    stats: function () { return forestStats; },
    resetStats: function () { forestStats.trees = 0; forestStats.broadleaf = 0; forestStats.conifer = 0; forestStats.willow = 0; forestStats.bamboo = 0; forestStats.shrubs = 0; forestStats.outer = 0; },
    groundPatch: addGroundPatch, contactShadow: addContactShadow, sign: addSign,
    broadleaf: addBroadleaf, conifer: addConifer, acacia: addAcacia, willow: addWillow, bamboo: addBambooClump, bambooClump: addBambooClump,
    shrub: addShrub, reeds: addReeds, flowers: addFlowers, lilyPads: addLilyPads, rock: addRock
  };
})();
