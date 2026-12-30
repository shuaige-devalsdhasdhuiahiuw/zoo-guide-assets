/* 大层总览专用 · 真实建筑景观沙盘 v2
 * 与旧版 map3d.js 保持同一套对外接口：init / ready / projectPoint / toggleView / resetView / isTopView / stats
 * 仅由总览 index.html 加载；不涉及小层动物沙盘的任何组件或交互。
 */
(function () {
  'use strict';
  var T = window.THREE, K = window.ZooKit, B = window.ZooBuildings;
  var api = {
    init: function () {}, ready: function () { return false; },
    projectPoint: function () { return { x: 0, y: 0, visible: false }; },
    toggleView: function () { return false; }, resetView: function () {},
    isTopView: function () { return false; }, stats: function () { return {}; }
  };
  if (!T || !K || !B) { window.ZooMap3D = api; return; }

  var OX = 800, OZ = 550;
  var PARK = 'M 285 170 C 420 138 600 136 740 155 C 865 122 1005 134 1110 172 C 1215 198 1305 255 1348 335 C 1380 400 1400 470 1392 545 C 1418 630 1398 715 1352 775 C 1338 850 1250 915 1140 935 C 1015 975 870 960 756 928 C 640 972 500 958 408 914 C 300 884 232 800 222 706 C 158 630 140 520 176 424 C 148 348 170 250 236 198 C 254 182 268 174 285 170 Z';
  var FOV = 35;

  function parsePark(d, steps) {
    var nums = (d.match(/-?\d*\.?\d+/g) || []).map(Number), pts = [], i = 2, cx = nums[0], cy = nums[1];
    pts.push([cx, cy]);
    while (i + 5 < nums.length) {
      var x1 = nums[i], y1 = nums[i + 1], x2 = nums[i + 2], y2 = nums[i + 3], x3 = nums[i + 4], y3 = nums[i + 5]; i += 6;
      for (var s = 1; s <= steps; s++) {
        var t = s / steps, mt = 1 - t;
        var px = mt * mt * mt * cx + 3 * mt * mt * t * x1 + 3 * mt * t * t * x2 + t * t * t * x3;
        var py = mt * mt * mt * cy + 3 * mt * mt * t * y1 + 3 * mt * t * t * y2 + t * t * t * y3;
        pts.push([px, py]);
      }
      cx = x3; cy = y3;
    }
    return pts;
  }
  var PARK_PTS = parsePark(PARK, 9);
  var BBOX = (function () { var b = { xMin: 1e9, xMax: -1e9, zMin: 1e9, zMax: -1e9 }; PARK_PTS.forEach(function (p) { b.xMin = Math.min(b.xMin, p[0]); b.xMax = Math.max(b.xMax, p[0]); b.zMin = Math.min(b.zMin, p[1]); b.zMax = Math.max(b.zMax, p[1]); }); return b; })();
  function pointInPoly(x, z, poly) {
    var inside = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var xi = poly[i][0], zi = poly[i][1], xj = poly[j][0], zj = poly[j][1];
      if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / (zj - zi) + xi)) inside = !inside;
    }
    return inside;
  }
  function distSeg(px, pz, ax, az, bx, bz) {
    var dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz, t = l2 ? ((px - ax) * dx + (pz - az) * dz) / l2 : 0; t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
  }
  function distPoly(px, pz, pts, closed) {
    var d = 1e9, n = closed ? pts.length : pts.length - 1;
    for (var i = 0; i < n; i++) { var a = pts[i], b = pts[(i + 1) % pts.length]; d = Math.min(d, distSeg(px, pz, a[0], a[1], b[0], b[1])); }
    return d;
  }

  var renderer, scene, camera, canvas, opts = {}, view = { w: 1280, h: 800 };
  var TARGET, ENV_MAP = null, built = false, ready = false;
  var venues = [];
  var labelEls = [];
  var MAIN = [[345, 193], [650, 188], [980, 188], [1090, 202], [1140, 254], [1166, 342], [1168, 560], [1166, 790], [1150, 868], [1090, 904], [900, 923], [650, 925], [470, 921], [360, 897], [278, 851], [232, 770], [213, 650], [213, 470], [236, 302], [282, 236]];
  var CROSS = [[214, 650], [360, 650], [520, 650], [632, 650], [780, 650], [904, 650], [1050, 650], [1166, 650]];
  var VERT_A = [[632, 196], [628, 320], [629, 470], [632, 650], [632, 800], [630, 922]];
  var VERT_B = [[904, 652], [906, 780], [903, 922]];
  var VENUE_BOXES = [
    [245, 233, 614, 616], [920, 676, 1147, 911], [648, 660, 902, 906], [282, 660, 616, 912],
    [640, 232, 1144, 538], [730, 496, 1020, 640], [1194, 398, 1392, 897]
  ];

  function el(id) { return document.getElementById(id); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function computeBBox3(obj) {
    var box = new T.Box3(); obj.updateMatrixWorld(true); box.setFromObject(obj); return box;
  }

  /* ---------- 环境、灯光、背景与基座 ---------- */
  function setupStage() {
    scene = new T.Scene();
    scene.background = new T.Color(0xe9eee3).convertSRGBToLinear();
    scene.fog = new T.Fog(new T.Color(0xe9eee3).convertSRGBToLinear(), 3200, 6200);
    ENV_MAP = K.makeEnvironment(renderer);
    scene.environment = ENV_MAP;

    var aspect = view.w / Math.max(1, view.h);
    TARGET = new T.Vector3((BBOX.xMin + BBOX.xMax) / 2 - OX, 20, (BBOX.zMin + BBOX.zMax) / 2 - OZ);
    camera = new T.PerspectiveCamera(FOV, aspect, 12, 8500);
    camera.position.set(TARGET.x, TARGET.y + 800, TARGET.z + 1300); camera.lookAt(TARGET);

    /* 暖色日光 + 冷色天光 + 反向补光 */
    var hemi = new T.HemisphereLight(new T.Color(0xe3edf7).convertSRGBToLinear(), new T.Color(0x71654e).convertSRGBToLinear(), 0.34); scene.add(hemi);
    var sun = new T.DirectionalLight(new T.Color(0xffefd3).convertSRGBToLinear(), 1.16);
    sun.position.set(TARGET.x - 560, 1010, TARGET.z + 610); sun.target.position.copy(TARGET); sun.target.position.y = 5;
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -820; sun.shadow.camera.right = 820; sun.shadow.camera.top = 740; sun.shadow.camera.bottom = -740;
    sun.shadow.camera.near = 120; sun.shadow.camera.far = 2800; sun.shadow.bias = -0.00035; sun.shadow.normalBias = 0.06;
    scene.add(sun); scene.add(sun.target);
    var fill = new T.DirectionalLight(new T.Color(0xbfd6e8).convertSRGBToLinear(), 0.13); fill.position.set(TARGET.x + 720, 480, TARGET.z - 480); scene.add(fill);
    var rim = new T.DirectionalLight(new T.Color(0xffdfbd).convertSRGBToLinear(), 0.06); rim.position.set(TARGET.x + 200, 330, TARGET.z + 880); scene.add(rim);

    var root = new T.Group(); root.name = 'ZooOverview'; root.position.set(-OX, 0, -OZ); scene.add(root);

    // A level, feathered meadow extends beyond the original park perimeter.
    scene.background = new T.Color(0xf9fbf2).convertSRGBToLinear();
    return root;
  }

  function buildMeadow(root, M) {
    const mask = document.createElement('canvas');
    mask.width = 2100; mask.height = 1600;
    const ctx = mask.getContext('2d');
    ctx.fillStyle = 'black'; ctx.fillRect(0,0,2100,1600);
    ctx.translate(250,250);
    ctx.filter = 'blur(62px)';
    ctx.fillStyle = ctx.strokeStyle = 'white';
    ctx.lineWidth = 85;
    const outline = new Path2D(PARK);
    ctx.fill(outline); ctx.stroke(outline);
    const mat = M.grass.clone();
    for (const key of ['map','bumpMap']) {
      const tex = mat[key].clone();
      tex.repeat.set(94.5,72);
      tex.needsUpdate = true; mat[key] = tex;
    }
    mat.alphaMap = new T.CanvasTexture(mask);
    mat.transparent = true; mat.depthWrite = false;
    mat.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <alphamap_fragment>',
        'diffuseColor.a *= texture2D(alphaMap, vUv / vec2(94.5,72.0)).g;');
    };
    const lawn = new T.Mesh(new T.PlaneGeometry(2100,1600),mat);
    lawn.rotation.x = -Math.PI/2; lawn.position.set(800,-.08,550);
    lawn.receiveShadow = true; lawn.renderOrder = -20; root.add(lawn);
  }

  function buildRoads(root, M) {
    var g = new T.Group(); g.name = 'RoadNetwork'; root.add(g);
    /* 主干环路：暖色石材铺装、连续浅色路缘石、深色镶边 */
    K.road(g, MAIN, { M: M, width: 31, y: 0.275, mat: M.roadMain, curbMat: M.curbLight, curbWide: 6.2, inlay: true, inlayMat: M.roadEdge, tile: 46 });
    /* 东西主联系轴 */
    K.road(g, CROSS, { M: M, width: 21, y: 0.268, mat: M.roadSecondary, curbMat: M.curbLight, curbWide: 4.4, inlay: true, inlayMat: M.curb, tile: 40 });
    /* 南北向副路 */
    K.road(g, VERT_A, { M: M, width: 19, y: 0.27, mat: M.roadSecondary, curbMat: M.curbLight, curbWide: 4.2, inlay: true, inlayMat: M.curb, tile: 38 });
    K.road(g, VERT_B, { M: M, width: 18, y: 0.27, mat: M.roadSecondary, curbMat: M.curbLight, curbWide: 4.0, inlay: false, tile: 36 });
    /* 道路交会处：精致的石材铺装岛与深色收边 */
    [[632, 650], [904, 650]].forEach(function (p, i) {
      var c = K.mesh(g, new T.CircleGeometry(i ? 17 : 19, 40), M.roadEdge, p[0], 0.322, p[1], { rx: -Math.PI / 2, cast: false });
      var c2 = K.mesh(g, new T.CircleGeometry(i ? 13.5 : 15, 40), M.roadMain, p[0], 0.33, p[1], { rx: -Math.PI / 2, cast: false });
      var ring = K.mesh(g, new T.TorusGeometry(i ? 9.5 : 11, 0.6, 5, 32), M.bronze, p[0], 0.34, p[1], { rx: Math.PI / 2, cast: false });
    });
    return g;
  }

  function buildSecondaryGates(root, M) {
    var g = new T.Group(); g.name = 'SecondaryGates'; root.add(g);
    /* 西门：三开间石柱铜顶门廊 */
    K.ribbon(g, [[217, 455], [201, 455], [183, 455], [164, 455]], 18, M.curbLight, 0.13, { closed: false, tile: 26, segments: 20 });
    K.ribbon(g, [[217, 455], [201, 455], [183, 455], [164, 455]], 13.5, M.roadSecondary, 0.275, { closed: false, tile: 28, segments: 20 });
    K.box(g, 6.2, 19, 5.4, M.stoneWarm, 181, 0.25, 433); K.box(g, 6.2, 19, 5.4, M.stoneWarm, 181, 0.25, 477);
    K.box(g, 6.2, 17, 4.2, M.stoneWarm, 181, 0.25, 455);
    K.box(g, 15, 2.4, 52, M.copper, 181, 19.2, 455);
    for (var i = 0; i < 5; i++) K.box(g, 1.0, 18, 1.2, M.bronze, 174, 0.3, 439 + i * 8);
    K.sign(g, '西门', 'WEST GATE', 27, 6.2, 181, 16.2, 429.6, { titleSize: 102, bg: 'rgba(37,42,37,.9)', border: 'rgba(208,185,143,.6)' });
    /* 北门：与主环路垂直相接的紧凑入口 */
    K.ribbon(g, [[741, 192], [741, 176], [741, 164], [741, 154]], 17, M.curbLight, 0.13, { closed: false, tile: 24, segments: 12 });
    K.ribbon(g, [[741, 192], [741, 176], [741, 164], [741, 154]], 12.5, M.roadSecondary, 0.27, { closed: false, tile: 26, segments: 12 });
    K.box(g, 6.0, 17.5, 5.4, M.stoneWarm, 720, 0.25, 156); K.box(g, 6.0, 17.5, 5.4, M.stoneWarm, 762, 0.25, 156);
    K.box(g, 51, 2.2, 11.5, M.copper, 741, 17.8, 156.5);
    for (var k = 0; k < 5; k++) K.box(g, 0.9, 16.2, 1.0, M.bronze, 726 + k * 7.5, 0.3, 156);
    K.sign(g, '北门', 'NORTH GATE', 27, 6.2, 741, 14.7, 162.6, { titleSize: 102, bg: 'rgba(37,42,37,.9)', border: 'rgba(208,185,143,.6)' });
    return g;
  }

  /* ---------- 边界林带：只分布在园区边缘，避让场馆与道路 ---------- */
  function buildPerimeterTrees(root, M) {
    var rnd = K.rng(112233), added = [], n = PARK_PTS.length, tries = 0, target = 34;
    function blocked(x, z) {
      for (var i = 0; i < added.length; i++) if (Math.hypot(x - added[i][0], z - added[i][1]) < 34) return true;
      for (var v = 0; v < VENUE_BOXES.length; v++) { var b = VENUE_BOXES[v]; if (x > b[0] - 6 && x < b[2] + 6 && z > b[1] - 6 && z < b[3] + 6) return true; }
      if (distPoly(x, z, MAIN, true) < 25) return true;
      if (distPoly(x, z, CROSS, false) < 18) return true;
      if (distPoly(x, z, VERT_A, false) < 17) return true;
      if (distPoly(x, z, VERT_B, false) < 16) return true;
      /* 避让三处入口门廊与主要落客前场 */
      if (Math.hypot(x - 181, z - 455) < 34 || Math.hypot(x - 741, z - 156) < 35 || Math.hypot(x - 1340, z - 580) < 32) return true;
      return false;
    }
    while (added.length < target && tries < 1800) {
      tries++;
      var idx = Math.floor(rnd() * n), p = PARK_PTS[idx], a = PARK_PTS[(idx - 3 + n) % n], b = PARK_PTS[(idx + 3) % n];
      var dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l, off = 8 + rnd() * 74;
      var x = p[0] + nx * off + (rnd() - 0.5) * 16, z = p[1] + nz * off + (rnd() - 0.5) * 16;
      if (!pointInPoly(x, z, PARK_PTS) || blocked(x, z)) continue;
      var s = 0.56 + rnd() * 0.27, kind;
      if (z < 285 && rnd() < 0.55) kind = 'conifer';
      else if (x > 1040 && z < 545 && rnd() < 0.34) kind = 'willow';
      else if (x < 440 && z < 630 && rnd() < 0.28) kind = 'conifer';
      else kind = rnd() < 0.14 ? 'conifer' : 'broad';
      if (kind === 'conifer') K.conifer(root, x, z, s, rnd, M);
      else if (kind === 'willow') K.willow(root, x, z, s * 0.86, rnd, M);
      else K.broadleaf(root, x, z, s, rnd, M, {
        density: 25,
        palette: z < 300 ? [0x46624e, 0x557358, 0x657f5d, 0x4a6751] : [0x4d6750, 0x5e7858, 0x6f8560, 0x53705a]
      });
      added.push([x, z]);
    }
    K.stats().outer = added.length;
    return added.length;
  }

  /* ---------- 场馆建造与标签 ---------- */
  function buildContent(root, M) {
    K.resetStats();
    buildMeadow(root, M);
    buildRoads(root, M);
    buildSecondaryGates(root, M);
    var P = B._partial;
    // Tag only the original venue groups. Pick the nearest visible surface.
    opts.zones.forEach(function (zone) {
      var start = root.children.length;
      P[zone.key](root, M);
      root.children.slice(start).forEach(function (group) {
        group.userData.venue = zone.key;
        prepareLift(group,zone.key);
        venues.push(group);
      });
    });
    P.entrance(root, M);
    buildPerimeterTrees(root, M);
  }

  function buildLabels() {
    var layer = opts.labels; if (!layer) return;
    layer.innerHTML = ''; labelEls = [];
    opts.zones.forEach(function (l) {
      var s = opts.makeLabel(l);
      const lit=document.createElement('span');
      lit.className='lit';
      lit.setAttribute('aria-hidden','true');
      lit.textContent=l.name;
      s.append(lit);
      layer.appendChild(s); labelEls.push({ el: s, l: l });
    });
  }
  var tmpV = new T.Vector3();
  function updateLabels() {
    for (var i = 0; i < labelEls.length; i++) {
      var l = labelEls[i].l, p = api.projectPoint(l.x, l.y, l.z);
      var half = labelEls[i].el.offsetWidth / 2 + 8;
      p.x = clamp(p.x,half,view.w-half);
      labelEls[i].el.style.transform = 'translate(-50%,-50%) translate(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px)';
      labelEls[i].el.style.visibility = p.visible ? 'visible' : 'hidden';
    }
  }
  function projectPoint(x, y, z) {
    tmpV.set(x - OX, z || 0, y - OZ).project(camera);
    return { x: (tmpV.x * 0.5 + 0.5) * view.w, y: (-tmpV.y * 0.5 + 0.5) * view.h, visible: tmpV.z < 1 && tmpV.z > -1 };
  }

  // Fit the projected park outline at two elevations, preserving the tilt.
  function draw() {
    var w = canvas.clientWidth, h = canvas.clientHeight;
    if (!ready || !w || !h) return;
    const size=w+'x'+h+'@'+window.devicePixelRatio;
    if(size===stamp&&ordered.length)return;
    stamp=size;
    view.w = w; view.h = h;
    renderer.setPixelRatio(Math.min(Math.max(window.devicePixelRatio || 1,1.35), 2));
    renderer.setSize(w, h, false);
    camera.clearViewOffset();
    camera.aspect = w/h;
    camera.updateProjectionMatrix();
    var narrow = w/h < .83, yaw = narrow ? -1.51 : -.17, tilt = narrow ? .82 : .735;
    var low = 750, high = 7500, x1, x2, y1, y2;
    for (var step=0; step<18; step++) {
      var dist = (low+high)/2;
      camera.position.set(TARGET.x + dist*Math.cos(tilt)*Math.sin(yaw),
        TARGET.y + dist*Math.sin(tilt), TARGET.z + dist*Math.cos(tilt)*Math.cos(yaw));
      camera.lookAt(TARGET);
      camera.updateMatrixWorld(true);
      x1 = y1 = Infinity; x2 = y2 = -Infinity;
      PARK_PTS.forEach(function (pair) {
        [-31,70].forEach(function (height) {
          var p = projectPoint(pair[0],pair[1],height);
          x1 = Math.min(x1,p.x); x2 = Math.max(x2,p.x);
          y1 = Math.min(y1,p.y); y2 = Math.max(y2,p.y);
        });
      });
      if (x2-x1 > w*(narrow ? .94 : .953) || y2-y1 > h*(narrow ? .81 : .935)) low=dist;
      else high=dist;
    }
    camera.setViewOffset(w,h,(x1+x2-w)/2,(y1+y2)/2-h*(narrow ? .53 : .52),w,h);
    scene.fog.near = Math.max(3400,high*2.2);
    scene.fog.far = scene.fog.near+3400;
    updateLabels();
    cacheLayers();
  }

  // One piece of turf supports the whole habitat, including rocks and planting.
  // The original meadow stays visible when the habitat is at rest.
  const footprints = {
    primates: [423,432,382,343,61],
    panda: [1036,789,232,245,52],
    aquatic: [775,787,239,242,43],
    herbivore: [453,787,338,244,50],
    wetland: [899,372,480,297,87],
    reptile: [873,577,304,145,42]
  };
  const platforms = new Map();
  // Coordinates are in the park's x,z plane. Only the visible turf changes.
  // The original stationary picking polygons remain independent of these contours.
  const liftProfiles = {
    // 岩台与两段林间谷口
    primates: {
      colors:['#a58c5f','#82734b','#54583c'],height:36,
      rim:[[237,395],[268,301],[329,254],[416,268],[489,237],[571,259],[606,317],[594,399],[617,477],[589,558],[547,588],[491,574],[439,593],[390,620],[311,606],[267,558],[230,511],[249,457]]
    },
    // 熊猫馆背后的竹林双丘，前沿为弧形草坪
    panda: {
      colors:['#97b758','#638852','#33583c'],height:33,
      rim:[[923,796],[939,733],[956,693],[996,667],[1041,683],[1096,670],[1130,707],[1142,777],[1128,814],[1135,860],[1126,899],[1094,907],[1040,918],[1009,908],[966,909],[931,885],[922,842]]
    },
    // 两侧水湾与栈桥下的浅滩
    aquatic: {
      colors:['#88b99b','#418d89','#286469'],height:31,
      rim:[[658,728],[699,677],[780,676],[842,664],[893,708],[883,770],[901,834],[876,881],[840,890],[801,912],[754,902],[716,912],[670,886],[643,849],[667,789]]
    },
    // 草原沿主路收拢，象池外侧向前舒展
    herbivore: {
      colors:['#cbad60','#9c8e48','#676034'],height:34,
      rim:[[268,761],[285,703],[336,668],[435,673],[514,692],[580,680],[615,720],[598,786],[611,848],[569,902],[498,904],[433,896],[373,899],[326,896],[309,856],[279,811]]
    },
    // 以湖岸的浅湾围出向外伸展的羽翼
    wetland: {
      colors:['#8fb283','#4e8769','#355e52'],height:32,
      rim:[[648,344],[695,287],[779,278],[855,243],[923,256],[1000,225],[1075,261],[1128,324],[1142,392],[1099,468],[1032,491],[967,476],[909,512],[862,504],[792,530],[693,483],[661,423]]
    },
    // 蜿蜒浅溪与三座穹顶
    reptile: {
      colors:['#9cb070','#71815a','#415c45'],height:28,
      rim:[[716,574],[749,538],[803,541],[852,508],[887,523],[948,512],[1008,535],[1025,583],[1005,624],[960,639],[908,625],[862,638],[810,627],[759,643],[721,617]]
    }
  };




  // Fixed camera: cache one transparent, tightly cropped WebGL pass per venue.
  // The lawn under each venue is sampled from the same lit ground as its surroundings.
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let selected='',selectedAt=0,navigation=0,stamp='',ordered=[];
  function prepareLift(group,key) {
    const points=K.roundedRectPoints(...footprints[key],10);
    if(key==='herbivore')points.forEach(p=>{
      p[1]-=Math.max(0,380-p[0])*.32*clamp((p[1]-780)/100,0,1);
    });
    platforms.set(key,{group,points,key});
  }
  function cacheLayers(){
    const root=scene.getObjectByName('ZooOverview');
    const ratio=renderer.getPixelRatio(),bg=scene.background;
    const original=root.children.map(o=>o.visible);
    const fragment=document.createDocumentFragment();
    const next=[];
    // Freeze the common sunlight and shadow map. The first pass also serves
    // as a normal WebGL fallback if a canvas copy is unavailable.
    renderer.shadowMap.autoUpdate=false;
    renderer.shadowMap.needsUpdate=true;
    renderer.render(scene,camera);
    try {
      root.children.forEach(o=>o.visible=false);
      scene.background=null;
      renderer.setClearColor(0,0);
      for(const [key,item] of platforms){
        const {group}=item;
        const [cx,cz]=footprints[key];
        const profile=liftProfiles[key];
        const ground=K.smoothClosed(profile.rim,144).map(([x,z])=>projectPoint(x,z,0));
        const a=projectPoint(cx,cz,0),b=projectPoint(cx,cz,profile.height);
        const bounds=new T.Box3().setFromObject(group),verts=ground.slice();
        for(const v of [bounds.min,bounds.max])for(const u of [bounds.min,bounds.max])
          for(const h of [bounds.min,bounds.max])verts.push(projectPoint(v.x+OX,u.z+OZ,h.y));
        const xs=verts.map(p=>p.x),ys=verts.map(p=>p.y);
        const x=Math.max(0,Math.floor((Math.min(...xs)-16)*ratio));
        const y=Math.max(0,Math.floor((Math.min(...ys)-16)*ratio));
        const w=Math.min(canvas.width,Math.ceil((Math.max(...xs)+16)*ratio))-x;
        const h=Math.min(canvas.height,Math.ceil((Math.max(...ys)+24)*ratio))-y;
        if(w<=0||h<=0)continue;
        const layer=document.createElement('div');
        layer.className='venue-pass';layer.dataset.zone=key;layer.setAttribute('aria-hidden','true');
        layer.style.cssText='left:'+x/ratio+'px;top:'+y/ratio+'px;width:'+w/ratio+'px;height:'+h/ratio+'px';
        const side=document.createElement('canvas'),top=document.createElement('canvas');
        for(const part of [side,top]){part.width=w;part.height=h;layer.append(part)}
        const ctx=top.getContext('2d',{willReadFrequently:true});
        group.visible=true;
        renderer.setScissorTest(true);
        renderer.setScissor(x/ratio,(canvas.height-y-h)/ratio,w/ratio,h/ratio);
        renderer.render(scene,camera);
        ctx.drawImage(canvas,x,y,w,h,0,0,w,h);
        group.visible=false;
        // The alpha silhouette keeps roof, tree and mountain overhangs clickable
        // without traversing several thousand mesh objects on every pointermove.
        const rgba=ctx.getImageData(0,0,w,h).data,mask=new Uint8Array(w*h);
        for(let i=0;i<mask.length;i++)mask[i]=rgba[i*4+3];
        const outline=new Path2D();
        ground.forEach(p=>outline.lineTo(p.x*ratio-x,p.y*ratio-y));
        outline.closePath();
        const gc=side.getContext('2d');
        gc.shadowColor='rgba(27,53,26,.46)';gc.shadowOffsetY=7*ratio;gc.shadowBlur=11*ratio;
        const soil=gc.createLinearGradient(0,0,w,h);
        profile.colors.forEach((color,i)=>soil.addColorStop(i/2,color));
        gc.fillStyle=soil;gc.fill(outline);
        // A fine strata line remains inside the turf and follows its bends.
        gc.shadowColor='transparent';
        gc.save();gc.clip(outline);
        gc.translate(0,-Math.max(1,(a.y-b.y)*ratio*.26));
        gc.lineWidth=Math.max(1,ratio*1.45);
        gc.strokeStyle='rgba(252,241,185,.36)';gc.stroke(outline);
        gc.restore();
        const gain=Math.max(1,Math.min(1.012,1+(a.y-b.y)/view.h*.28));
        top.style.transformOrigin=(a.x-x/ratio)+'px '+(a.y-y/ratio)+'px';
        layer.style.setProperty('--lift','translate3d('+(b.x-a.x)+'px,'+(b.y-a.y)+'px,0) scale('+gain+')');
        next.push({key,layer,ctx,outline,x,y,w,h,mask,depth:a.y});
      }
      renderer.setScissorTest(false);
      scene.background=bg;
      root.children.forEach((o,i)=>o.visible=original[i]&&!o.userData.venue);
      renderer.render(scene,camera);
      next.sort((a,b)=>a.depth-b.depth);
      for(const tile of next){
        const {layer,ctx,outline,x,y,w,h}=tile;
        ctx.globalCompositeOperation='destination-over';
        ctx.clip(outline);
        ctx.drawImage(canvas,x,y,w,h,0,0,w,h);
        layer.classList.toggle('lifted',tile.key===selected);
        fragment.append(layer);
      }
      ordered.forEach(t=>t.layer.remove());
      ordered=next;
      canvas.parentNode.insertBefore(fragment,opts.labels);
    }catch(err){
      console.warn('场馆分层缓存不可用，保留完整的三维总览',err);
      ordered.forEach(t=>t.layer.remove());ordered=[];
      stamp='';
    }finally{
      renderer.setScissorTest(false);
      scene.background=bg;
      root.children.forEach((o,i)=>o.visible=original[i]);
      if(!ordered.length)renderer.render(scene,camera);
    }
  }
  function preview(key){
    if(key===selected||navigation||!ready)return;
    selected=key;selectedAt=performance.now();
    canvas.style.cursor=key?'pointer':'';
    labelEls.forEach(({el,l})=>el.classList.toggle('preview',l.key===key));
    ordered.forEach(t=>t.layer.classList.toggle('lifted',t.key===key));
  }
  api.clearPreview=function(){
    clearTimeout(navigation);navigation=0;
    if(canvas)preview('');
  };


  function bindPicking(){
    const frame=canvas.parentElement;
    const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),0);
    const ground=new T.Vector3();
    let down=null,moveFrame=0;
    function locate(e) {
      const label=e.target.closest('.zone-chip');
      if(label)return label.hash.slice(1);
      if(e.target!==canvas)return '';
      const r=canvas.getBoundingClientRect();
      ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera);
      // Test a stationary footprint first so the lower edge never dances out
      // from beneath the pointer as the model moves.
      if(ray.ray.intersectPlane(plane,ground)){
        for(const [id,item] of platforms) {
          if(pointInPoly(ground.x+OX,ground.z+OZ,item.points))return id;
        }
      }
      if(ordered.length){
        const ratio=renderer.getPixelRatio();
        const px=Math.floor((e.clientX-r.left)*ratio),py=Math.floor((e.clientY-r.top)*ratio);
        for(let i=ordered.length-1;i>=0;i--){
          const tile=ordered[i],u=px-tile.x,v=py-tile.y;
          if(u>=0&&u<tile.w&&v>=0&&v<tile.h&&tile.mask[v*tile.w+u]>50)return tile.key;
        }
        return '';
      }
      const hit=ray.intersectObjects(venues,true)[0];
      let o=hit && hit.object;
      while(o && !o.userData.venue)o=o.parent;
      return o?o.userData.venue:'';
    }
    function activate(key){
      if(!key || navigation)return;
      preview(key);
      const wait=reduced.matches?0:Math.max(0,205-(performance.now()-selectedAt));
      navigation=setTimeout(()=>{
        navigation=0;
        opts.enter(key);
      },wait);
    }
    function leave(){
      cancelAnimationFrame(moveFrame);
      down=null;preview('');
    }
    frame.addEventListener('pointermove',e=>{
      if(e.pointerType==='touch'||down||e.buttons||navigation)return;
      cancelAnimationFrame(moveFrame);
      moveFrame=requestAnimationFrame(()=>{
        if(canvas.clientWidth && !down)preview(locate(e));
      });
    });
    frame.addEventListener('pointerdown',e=>{
      cancelAnimationFrame(moveFrame);
      if(!e.isPrimary || e.button!==0){leave();return;}
      const key=locate(e);
      down={x:e.clientX,y:e.clientY,key};
      preview(key);
    });
    frame.addEventListener('pointerup',e=>{
      const origin=down;down=null;
      if(!origin || !e.isPrimary)return;
      if(Math.hypot(e.clientX-origin.x,e.clientY-origin.y)>7){preview('');return;}
      if(e.target===canvas && origin.key===locate(e))activate(origin.key);
    });
    frame.addEventListener('pointercancel',leave);
    frame.addEventListener('pointerleave',leave);
    window.addEventListener('blur',leave);
    window.addEventListener('hashchange',()=>{down=null;cancelAnimationFrame(moveFrame);});
    labelEls.forEach(({el,l})=>{
      el.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')preview(l.key);});
      el.addEventListener('focus',()=>{if(el.matches(':focus-visible'))preview(l.key);});
      el.addEventListener('blur',()=>{if(selected===l.key)preview('');});
      el.addEventListener('click',e=>{
        if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
        e.preventDefault();activate(l.key);
      });
    });
  }

  api.resetView = draw;

  api.init = function (options) {
    if (built) return;
    opts = options || {}; canvas = opts.canvas;
    if (!canvas) return;
    try {
      renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch (err) { console.warn('[ZooMap3D v2] WebGL 不可用，保留原 2D 降级路径：', err); return; }
    renderer.setPixelRatio(Math.min(Math.max(window.devicePixelRatio || 1,1.35), 2));
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.035;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.autoClear = true;
    view.w = canvas.clientWidth || window.innerWidth || 1280; view.h = canvas.clientHeight || window.innerHeight || 800;
    renderer.setSize(view.w, view.h, false);

    var M = K.createMaterials(renderer);
    M.grass.color.setRGB(.77,1.04,.79);
    M.stoneDark.color.multiplyScalar(1.18);
    var root = setupStage();
    buildContent(root, M);
    buildLabels();
    bindPicking();
    built = ready = true;
    draw();
    var pending;
    window.addEventListener('resize',function(){
      clearTimeout(pending);
      pending = setTimeout(draw,100);
    });
    canvas.addEventListener('webglcontextlost',function(e){e.preventDefault();ready=false;});
    canvas.addEventListener('webglcontextrestored',function(){stamp='';ready=true;draw();});
    var st = K.stats();
    console.info('[ZooMap3D v2] 红线内建筑景观沙盘已就绪', { trees: st.trees, bamboo: st.bamboo, shrubs: st.shrubs, labels: opts.zones.length });
  };
  api.ready = function () { return ready; };
  api.projectPoint = projectPoint;
  api.stats = function () { return K.stats(); };

  window.ZooMap3D = api;
})();
