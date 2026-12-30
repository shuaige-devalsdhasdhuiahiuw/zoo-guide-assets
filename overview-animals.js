/* 大层总览专用 · 更接近真实比例的动物、游客与车辆
 * 这些模型只服务总览沙盘，不会进入也不影响小层的独立动物沙盘。
 */
(function () {
  'use strict';
  var T = window.THREE, K = window.ZooKit;
  if (!T || !K) return;
  var posCache = {};
  function mat(hex, rough, metal, emissive) {
    var key = hex + '|' + (rough == null ? 0.86 : rough) + '|' + (metal || 0) + '|' + (emissive || 0);
    if (posCache[key]) return posCache[key];
    var m = new T.MeshStandardMaterial({ color: hex, roughness: rough == null ? 0.86 : rough, metalness: metal || 0, envMapIntensity: 0.35 });
    m.color.convertSRGBToLinear();
    if (emissive) { m.emissive = new T.Color(emissive).convertSRGBToLinear(); m.emissiveIntensity = 0.3; }
    posCache[key] = m; return m;
  }
  function ell(parent, material, x, y, z, sx, sy, sz, ry, rz) {
    var m = K.mesh(parent, new T.SphereGeometry(1, 16, 11), material, x, y, z, { ry: ry || 0, rz: rz || 0, cast: false });
    m.scale.set(sx, sy, sz); return m;
  }
  function limb(parent, a, b, r, material) { return K.beam(parent, a, b, r, material, { seg: 7, cast: false }); }
  function eyeDot(parent, x, y, z, r) { ell(parent, mat(0x1f1c19, 0.25, 0), x, y, z, r, r, r); }

  var BUILD = {};

  BUILD.tiger = function (g, o) {
    var orange = mat(o && o.albino ? 0xe3dccd : 0xb76b32, 0.9), cream = mat(0xd9cdb6, 0.92), stripe = mat(0x352b24, 0.92), nose = mat(0x4a2c29, 0.6);
    ell(g, orange, 0, 10.2, 0, 11.8, 5.2, 5.2);
    ell(g, cream, 0.5, 8.1, 0, 8.5, 2.3, 4.0);
    ell(g, orange, 10.5, 14.5, 0, 4.0, 3.9, 4.0);
    ell(g, cream, 13.3, 13.7, 0, 2.2, 1.7, 2.7);
    ell(g, nose, 15.1, 13.9, 0, 0.65, 0.55, 1.0);
    ell(g, orange, 8.7, 18.1, -2.7, 1.15, 1.35, 0.95); ell(g, orange, 8.7, 18.1, 2.7, 1.15, 1.35, 0.95);
    ell(g, cream, 9.0, 18.1, -2.7, 0.55, 0.7, 0.5); ell(g, cream, 9.0, 18.1, 2.7, 0.55, 0.7, 0.5);
    eyeDot(g, 13.2, 15.5, -2.55, 0.45); eyeDot(g, 13.2, 15.5, 2.55, 0.45);
    var legs = [[-6.6, -3.0, -3.2], [-6.6, 3.0, 3.2], [7.0, -2.7, 3.2], [7.0, 2.7, -3.2]];
    legs.forEach(function (l) {
      limb(g, [l[0], 8.6, l[1]], [l[0] + l[2], 2.4, l[1]], 1.65, orange);
      limb(g, [l[0] + l[2] * 0.6, 3.9, l[1]], [l[0] + l[2] * 0.68, 1.6, l[1]], 1.35, orange);
      ell(g, cream, l[0] + l[2], 0.85, l[1], 2.25, 1.25, 1.85);
    });
    limb(g, [-10.5, 12.0, 0], [-15.5, 15.5, 2.6], 1.15, orange);
    limb(g, [-15.5, 15.5, 2.6], [-18.8, 12.8, 5.4], 0.95, orange);
    limb(g, [-18.8, 12.8, 5.4], [-18.0, 10.4, 8.0], 0.72, stripe);
    for (var s = 0; s < 7; s++) {
      var xx = -8.2 + s * 2.72, sy = 15.1 - Math.abs(xx) * 0.035;
      ell(g, stripe, xx, sy, 0, 0.62, 0.34, 4.6);
      ell(g, stripe, xx + 0.3, 11.55, -4.75, 0.65, 2.05 + (s % 2) * 0.35, 0.36);
      ell(g, stripe, xx + 0.3, 11.55, 4.75, 0.65, 2.3 - (s % 2) * 0.3, 0.36);
      ell(g, stripe, 10.2 + (s % 3) * 0.4, 15.2 + (s % 2) * 0.65, (s % 2 ? 1 : -1) * 3.85, 0.42, 1.35, 0.28);
    }
    ell(g, stripe, -15.7, 14.5, 2.6, 0.4, 0.95, 1.35, -0.35, 0);
  };

  BUILD.lion = function (g) {
    var tan = mat(0xb38d57, 0.92), pale = mat(0xd8c8a5, 0.93), mane = mat(0x5e4029, 0.95), dark = mat(0x3a2d22, 0.85);
    ell(g, tan, 0, 11.0, 0, 12.2, 5.6, 5.5);
    ell(g, pale, 0.6, 8.8, 0, 8.8, 2.2, 4.0);
    ell(g, mane, 11.2, 14.1, 0, 5.8, 5.9, 5.7);
    ell(g, tan, 14.0, 14.1, 0, 3.6, 3.5, 3.5);
    ell(g, pale, 16.8, 13.0, 0, 2.1, 1.5, 2.4);
    ell(g, dark, 18.6, 13.0, 0, 0.7, 0.55, 1.0);
    ell(g, tan, 12.0, 19.0, -3.0, 1.3, 1.3, 0.9); ell(g, tan, 12.0, 19.0, 3.0, 1.3, 1.3, 0.9);
    eyeDot(g, 15.1, 15.4, -2.45, 0.42); eyeDot(g, 15.1, 15.4, 2.45, 0.42);
    [[-6.8, -3.1], [-6.8, 3.1], [7.1, -2.9], [7.1, 2.9]].forEach(function (l, i) {
      limb(g, [l[0], 9.0, l[1]], [l[0] + (i < 2 ? -1.4 : 1.4), 2.3, l[1]], 1.75, tan);
      ell(g, pale, l[0] + (i < 2 ? -1.5 : 1.5), 0.9, l[1], 2.2, 1.2, 1.8);
    });
    limb(g, [-10.8, 12.8, 0], [-16.5, 13.8, 2.0], 1.05, tan);
    limb(g, [-16.5, 13.8, 2.0], [-20.5, 9.8, 4.0], 0.8, tan);
    ell(g, mane, -20.2, 10.0, 4.0, 2.0, 2.8, 1.9);
    for (var k = 0; k < 7; k++) { var a = k / 7 * 6.28; ell(g, mane, 11.2 + Math.cos(a) * 4.6, 14.0 + Math.sin(a) * 4.6 * 0.88, (k % 2 ? -1 : 1) * 2.7, 2.8, 3.0, 2.5); }
  };

  BUILD.monkey = function (g, o) {
    var gold = mat(0xc18b47, 0.9), dark = mat(0x684a34, 0.9), face = mat(0xc9c7cb, 0.85), muzzle = mat(0xd9d4cd, 0.88);
    ell(g, gold, 0, 6.2, 0, 3.8, 4.2, 3.4, 0, 0.1);
    ell(g, dark, -1.4, 3.2, -2.6, 1.8, 2.4, 1.5, 0, 0.25); ell(g, dark, 1.9, 3.4, 2.7, 1.8, 2.4, 1.5, 0, -0.25);
    ell(g, dark, 1.9, 4.9, -3.2, 1.6, 2.5, 1.2, 0, -0.55); ell(g, dark, -2.1, 5.1, 3.1, 1.5, 2.4, 1.2, 0, 0.55);
    ell(g, gold, 0.8, 10.6, 0, 2.7, 2.6, 2.6);
    ell(g, face, 2.35, 10.45, 0, 1.55, 1.9, 2.0);
    ell(g, muzzle, 3.15, 9.8, 0, 1.05, 0.95, 1.25);
    ell(g, mat(0x2d2723, 0.7), 3.85, 9.85, 0, 0.38, 0.3, 0.6);
    ell(g, gold, -0.6, 12.9, -1.75, 0.9, 1.0, 0.6); ell(g, gold, -0.6, 12.9, 1.75, 0.9, 1.0, 0.6);
    eyeDot(g, 3.3, 11.1, -1.05, 0.26); eyeDot(g, 3.3, 11.1, 1.05, 0.26);
    limb(g, [-2.8, 4.5, 0], [-9.2, 1.6, -2.0], 0.8, gold); limb(g, [-9.2, 1.6, -2.0], [-7.8, 2.3, -5.0], 0.62, dark);
    if (o && o.lean) g.rotation.z = 0.0;
  };

  BUILD.panda = function (g, o) {
    var white = mat(0xded9cb, 0.96), black = mat(0x2d2c29, 0.94), pink = mat(0x9e7e7d, 0.7);
    var sitting = o && o.sitting;
    var by = sitting ? 8.5 : 11.0, bz = sitting ? 1.0 : 0;
    ell(g, white, -1.5, by, 0, 11.2, 6.7, 6.9);
    ell(g, black, -1.0, by + 3.2, 0, 9.6, 3.6, 6.7);
    ell(g, white, 8.6, by + 4.8, 0, 5.0, 5.0, 5.0);
    ell(g, black, 6.7, by + 8.8, -3.4, 1.8, 1.8, 1.35); ell(g, black, 6.7, by + 8.8, 3.4, 1.8, 1.8, 1.35);
    ell(g, white, 11.9, by + 4.2, 0, 2.9, 2.5, 3.3);
    ell(g, black, 14.35, by + 3.95, 0, 1.2, 1.0, 1.65);
    ell(g, black, 11.8, by + 6.05, -2.15, 1.45, 1.15, 1.0, 0, 0.4); ell(g, black, 11.8, by + 6.05, 2.15, 1.45, 1.15, 1.0, 0, -0.4);
    eyeDot(g, 12.45, by + 4.85, -2.1, 0.28); eyeDot(g, 12.45, by + 4.85, 2.1, 0.28);
    if (sitting) {
      ell(g, black, 4.8, 5.3, -4.3, 4.0, 5.6, 3.0, 0, -0.2);
      ell(g, black, 4.8, 5.3, 4.3, 4.0, 5.6, 3.0, 0, 0.2);
      ell(g, black, 7.0, 1.1, -5.0, 3.1, 1.5, 2.0); ell(g, black, 7.0, 1.1, 5.0, 3.1, 1.5, 2.0);
      ell(g, black, 5.7, 12.8, -2.1, 1.7, 3.8, 1.5, 0, -0.7); ell(g, black, 5.7, 12.8, 2.1, 1.7, 3.8, 1.5, 0, 0.7);
    } else {
      [[-7.4, -3.6], [-7.4, 3.6], [5.2, -3.7], [5.2, 3.7]].forEach(function (l) {
        limb(g, [l[0], by - 2.0, l[1]], [l[0] + (l[0] < 0 ? -1.0 : 1.0), 2.0, l[1]], 3.0, black);
        ell(g, black, l[0] + (l[0] < 0 ? -1.0 : 1.0), 1.0, l[1], 3.3, 1.5, 2.5);
      });
      ell(g, white, -11.2, by + 0.8, 0, 3.0, 2.8, 3.0);
    }
    if (o && o.bamboo) {
      var green = mat(0x68814f, 0.85);
      limb(g, [7.0, 13.0, -4.0], [15.5, 22.5, -4.2], 0.55, green);
      for (var b = 0; b < 4; b++) ell(g, mat(0x718c57, 0.9), 12.0 + b * 1.2, 18.0 + b * 1.0, -4.2, 2.6, 0.4, 0.9, 0.35, 0.35);
    }
  };

  BUILD.redPanda = function (g) {
    var rust = mat(0x9e4e2f, 0.94), dark = mat(0x3c2b26, 0.94), pale = mat(0xd8c7b2, 0.93), stripe = mat(0xb27e56, 0.94);
    ell(g, rust, 0, 5.7, 0, 7.5, 3.8, 3.8); ell(g, dark, 0.2, 3.4, 0, 5.6, 1.6, 3.0);
    ell(g, rust, 7.0, 8.0, 0, 3.1, 2.9, 3.1); ell(g, pale, 9.35, 7.5, 0, 1.45, 1.3, 2.0);
    ell(g, dark, 9.95, 7.25, 0, 0.55, 0.45, 0.85);
    ell(g, dark, 5.4, 10.5, -2.2, 1.05, 0.95, 0.65); ell(g, dark, 5.4, 10.5, 2.2, 1.05, 0.95, 0.65);
    ell(g, pale, 5.8, 8.7, -2.05, 1.1, 0.9, 0.65); ell(g, pale, 5.8, 8.7, 2.05, 1.1, 0.9, 0.65);
    [[-4.8, -2.4], [-4.8, 2.4], [4.6, -2.5], [4.6, 2.5]].forEach(function (l) { limb(g, [l[0], 4.4, l[1]], [l[0], 0.8, l[1]], 1.15, dark); ell(g, dark, l[0], 0.45, l[1], 1.5, 0.7, 1.1); });
    limb(g, [-6.4, 5.8, 0], [-12.5, 5.0, 1.2], 1.65, rust); limb(g, [-12.5, 5.0, 1.2], [-18.0, 4.2, -0.8], 1.4, stripe); limb(g, [-18.0, 4.2, -0.8], [-21.8, 2.8, 2.0], 1.1, dark);
    ell(g, stripe, -14.0, 4.9, 0.8, 0.7, 1.8, 1.9); ell(g, dark, -17.3, 4.2, -0.1, 0.6, 1.6, 1.5);
  };

  BUILD.elephant = function (g, o) {
    var skin = mat(0x89877f, 0.96), fold = mat(0x79766e, 0.96), ivory = mat(0xe2d9be, 0.76);
    var sc = o && o.calf ? 0.64 : 1;
    var b = new T.Group(); b.scale.setScalar(sc); g.add(b);
    ell(b, skin, 0, 16.5, 0, 14.2, 10.3, 9.0);
    ell(b, skin, 13.4, 19.0, 0, 6.7, 7.2, 6.6);
    ell(b, fold, 14.7, 19.2, -6.2, 1.4, 5.8, 4.7, -0.15, 0.12); ell(b, fold, 14.7, 19.2, 6.2, 1.4, 5.8, 4.7, 0.15, -0.12);
    limb(b, [18.2, 19.4, 0], [22.6, 12.6, 0], 2.75, skin); limb(b, [22.6, 12.6, 0], [22.0, 7.8, -1.6], 1.8, skin); limb(b, [22.0, 7.8, -1.6], [24.4, 5.6, -1.4], 1.25, skin);
    limb(b, [17.0, 15.8, -2.6], [24.0, 12.2, -2.8], 0.75, ivory, { rTop: 0.25, seg: 6 }); limb(b, [17.0, 15.8, 2.6], [24.0, 12.2, 2.8], 0.75, ivory, { rTop: 0.25, seg: 6 });
    [[-8.3, -5.3], [-8.3, 5.3], [7.2, -5.1], [7.2, 5.1]].forEach(function (l) {
      limb(b, [l[0], 12.0, l[1]], [l[0], 3.6, l[1]], 3.55, skin); limb(b, [l[0], 4.3, l[1]], [l[0], 1.6, l[1]], 2.65, skin);
      ell(b, fold, l[0], 0.9, l[1], 3.5, 1.4, 3.1);
      ell(b, fold, l[0], 8.0, l[1], 3.15, 1.0, 3.15, 0, 0.08);
    });
    limb(b, [-12.6, 18.0, 0], [-17.0, 14.4, 0.8], 1.25, fold); limb(b, [-17.0, 14.4, 0.8], [-18.0, 10.0, 2.0], 0.7, fold);
    eyeDot(b, 18.0, 20.8, -4.9, 0.42); eyeDot(b, 18.0, 20.8, 4.9, 0.42);
  };

  BUILD.giraffe = function (g, o) {
    var gold = mat(0xc59f62, 0.93), patch = mat(0x725238, 0.93), dark = mat(0x43362b, 0.9), cream = mat(0xd8c7a4, 0.93);
    ell(g, gold, 0, 31.0, 0, 9.0, 6.2, 5.8);
    [[-5.8, -2.8], [-5.8, 2.8], [5.5, -2.8], [5.5, 2.8]].forEach(function (l) {
      limb(g, [l[0], 27.5, l[1]], [l[0] + (l[0] < 0 ? -0.6 : 0.8), 14.0, l[1]], 1.65, gold);
      limb(g, [l[0] + (l[0] < 0 ? -0.4 : 0.6), 14.8, l[1]], [l[0] + (l[0] < 0 ? -0.6 : 0.8), 1.8, l[1]], 0.95, gold);
      ell(g, dark, l[0] + (l[0] < 0 ? -0.6 : 0.8), 0.85, l[1], 1.65, 0.8, 1.25);
    });
    limb(g, [6.3, 33.0, 0], [10.2, 61.0, 0], 2.55, gold, { rTop: 1.45, seg: 10 });
    ell(g, cream, 10.6, 60.0, 0, 1.5, 6.0, 1.4, 0, -0.15);
    ell(g, gold, 12.3, 63.8, 0, 3.4, 2.35, 2.35, 0, -0.18);
    ell(g, cream, 14.9, 63.0, 0, 1.65, 1.25, 1.65);
    ell(g, dark, 15.9, 63.2, 0, 0.5, 0.45, 0.9);
    limb(g, [11.3, 65.6, -1.2], [10.9, 68.5, -1.3], 0.36, dark); limb(g, [11.3, 65.6, 1.2], [10.9, 68.5, 1.3], 0.36, dark);
    ell(g, dark, 10.9, 68.65, -1.3, 0.62, 0.62, 0.62); ell(g, dark, 10.9, 68.65, 1.3, 0.62, 0.62, 0.62);
    ell(g, gold, 9.0, 65.0, -2.2, 1.55, 1.45, 1.0, -0.3, 0); ell(g, gold, 9.0, 65.0, 2.2, 1.55, 1.45, 1.0, 0.3, 0);
    for (var i = 0; i < 18; i++) {
      var a = i * 2.4, side = (i % 2 ? 1 : -1);
      ell(g, patch, betweenShade(i, -7.5, 7.5), 26 + betweenShade(i * 3, 3.0, 8.5), side * betweenShade(i * 5, 4.5, 5.55), betweenShade(i * 7, 1.0, 1.9), betweenShade(i * 9, 1.1, 1.9), 0.55);
    }
    for (var j = 0; j < 8; j++) ell(g, patch, 7.0 + j * 0.45, 37 + j * 2.8, (j % 2 ? 1 : -1) * (2.05 - j * 0.09), 1.4 - j * 0.05, 1.25, 0.5);
    limb(g, [-8.3, 30.4, 0], [-11.5, 24.2, 1.3], 0.72, gold); limb(g, [-11.5, 24.2, 1.3], [-10.8, 17.8, 2.4], 0.48, dark);
    eyeDot(g, 14.1, 64.4, -2.05, 0.32); eyeDot(g, 14.1, 64.4, 2.05, 0.32);
  };
  function betweenShade(i, a, b) { var x = Math.sin(i * 127.13 + 3.7) * 43758.5453; return a + (x - Math.floor(x)) * (b - a); }

  BUILD.zebra = function (g, o) {
    var white = mat(0xdad6ca, 0.94), dark = mat(0x2e2c29, 0.94);
    ell(g, white, 0, 13.8, 0, 9.1, 4.9, 4.7);
    ell(g, white, 8.9, 20.0, 0, 3.2, 3.6, 3.0, 0, -0.3);
    ell(g, white, 12.3, 20.6, 0, 2.65, 2.25, 2.35); ell(g, dark, 14.25, 20.1, 0, 1.0, 0.9, 1.25);
    limb(g, [8.3, 17.6, -1.9], [10.2, 22.1, -2.1], 0.65, white); limb(g, [8.3, 17.6, 1.9], [10.2, 22.1, 2.1], 0.65, white);
    limb(g, [7.8, 22.3, 0], [10.7, 23.6, -0.4], 0.75, dark);
    [[-5.8, -2.5], [-5.8, 2.5], [5.4, -2.5], [5.4, 2.5]].forEach(function (l) {
      limb(g, [l[0], 11.5, l[1]], [l[0] + (l[0] < 0 ? -0.7 : 0.8), 5.7, l[1]], 1.1, white);
      limb(g, [l[0] + (l[0] < 0 ? -0.5 : 0.6), 6.0, l[1]], [l[0] + (l[0] < 0 ? -0.7 : 0.8), 1.5, l[1]], 0.66, white);
      ell(g, dark, l[0] + (l[0] < 0 ? -0.7 : 0.8), 0.72, l[1], 1.15, 0.65, 0.95);
    });
    for (var s = 0; s < 9; s++) {
      var x = -7.4 + s * 1.84;
      ell(g, dark, x, 18.25 - Math.abs(x) * 0.055, 0, 0.55, 0.4, 4.15);
      ell(g, dark, x + 0.28, 14.1, -4.52, 0.55, 3.05 - (s % 2) * 0.45, 0.42);
      ell(g, dark, x + 0.28, 14.1, 4.52, 0.55, 2.75 + (s % 2) * 0.4, 0.42);
    }
    for (var n = 0; n < 6; n++) {
      ell(g, dark, 7.55 + n * 0.52, 17.8 + n * 1.12, (n % 2 ? 1 : -1) * 1.86, 0.48, 1.15, 0.52);
    }
    limb(g, [-8.7, 15.2, 0], [-12.0, 12.2, 1.0], 0.65, white); limb(g, [-12.0, 12.2, 1.0], [-12.7, 5.5, 1.8], 0.46, dark);
    eyeDot(g, 13.3, 21.4, -1.9, 0.28); eyeDot(g, 13.3, 21.4, 1.9, 0.28);
  };

  BUILD.rhino = function (g) {
    var grey = mat(0x8d867a, 0.96), dark = mat(0x6e685f, 0.96), horn = mat(0xcfc3a7, 0.72);
    ell(g, grey, 0, 14.0, 0, 13.0, 7.9, 7.1); ell(g, dark, -0.8, 12.8, 0, 11.2, 5.4, 7.25); ell(g, dark, 5.8, 14.5, 0, 3.1, 5.2, 7.05);
    ell(g, grey, 14.0, 12.8, 0, 6.4, 5.0, 5.2); ell(g, grey, 19.0, 11.5, 0, 4.0, 3.4, 3.7);
    limb(g, [19.4, 14.2, 0], [20.3, 21.4, 0], 1.55, horn, { rTop: 0.2, seg: 8 }); limb(g, [16.2, 15.9, 0], [16.8, 18.9, 0], 0.9, horn, { rTop: 0.15, seg: 7 });
    [[-7.0, -4.0], [-7.0, 4.0], [6.3, -4.1], [6.3, 4.1]].forEach(function (l) { limb(g, [l[0], 11.2, l[1]], [l[0], 3.0, l[1]], 3.0, grey); ell(g, dark, l[0], 1.2, l[1], 3.2, 1.25, 2.6); });
    ell(g, grey, 11.8, 19.0, -4.3, 1.8, 2.7, 1.1, -0.3, 0.25); ell(g, grey, 11.8, 19.0, 4.3, 1.8, 2.7, 1.1, 0.3, -0.25);
    limb(g, [-12.2, 14.2, 0], [-16.0, 10.7, 0.6], 1.1, dark);
    eyeDot(g, 17.2, 14.3, -4.65, 0.36); eyeDot(g, 17.2, 14.3, 4.65, 0.36);
  };

  BUILD.egret=function(g){
    const feather=mat(0xfbfaf4,.84),leg=mat(0x46413b,.78);
    ell(g,feather,0,11,0,5.7,2.8,2.84);
    [-1,1].forEach(z=>limb(g,[0,10,z],[-.7,.28,z],.26,leg));
    limb(g,[3,12,0],[5.4,17,0],1.16,feather);
    limb(g,[5.4,17,0],[3.5,22,0],.85,feather);
    ell(g,feather,4.3,22,0,2,1.4,1.4);
    limb(g,[5,22,0],[10.6,21.6,0],.43,mat(0xd69833,.7),{rTop:.06});
    for(let z of [-1,1])eyeDot(g,4.8,22.35,z*1.27,.29);
  };
  BUILD.pelican=function(g){
    const feather=mat(0xffebd4,.88),bill=mat(0xeeac56,.74);
    ell(g,feather,0,4.4,0,7.58,3.93,4.15);
    ell(g,mat(0xb9aaa3,.84),-2,6,0,6.2,2.11,4.05);
    limb(g,[3.7,5.5,0],[2.9,11.6,0],1.83,feather);
    ell(g,feather,3.33,12,0,2.68,2.27,2.02);
    ell(g,bill,7.37,10.11,0,4.78,1.65,1.81,0,-.21);
    limb(g,[4,12,0],[12.6,10,0],.64,bill);
    for(let z of [-1,1])eyeDot(g,4.28,12.62,z*1.8,.35);
  };
  BUILD.flamingo = function (g, o) {
    var pink = mat(0xd98f92, 0.9), pale = mat(0xedd5cd, 0.9), dark = mat(0x302b2a, 0.86), beak = mat(0x302a29, 0.65);
    ell(g, pink, 0, 14.0, 0, 5.0, 3.2, 3.2);
    ell(g, pale, -1.4, 14.7, 0, 3.8, 2.4, 2.8); ell(g, dark, -3.3, 14.5, 0, 2.4, 1.2, 1.8);
    limb(g, [3.2, 15.4, 0], [5.6, 23.0, 0], 0.9, pink); limb(g, [5.6, 23.0, 0], [3.0, 27.5, 0], 0.72, pale);
    limb(g, [3.0, 27.5, 0], [0.8, 26.7, 0], 0.64, pale);
    ell(g, pale, 0.2, 26.8, 0, 1.35, 1.25, 1.25);
    limb(g, [0.0, 26.6, 0], [-1.2, 25.4, 0], 0.42, beak, { rTop: 0.24, seg: 6 }); limb(g, [-1.2, 25.4, 0], [-0.8, 24.6, 0.5], 0.25, beak, { rTop: 0.2, seg: 5 });
    [-1.0, 1.2].forEach(function (z) {
      limb(g, [0.0, 12.2, z], [-0.4, 1.5, z], 0.3, pink); limb(g, [-0.4, 1.5, z], [2.1, 0.5, z], 0.25, dark);
      ell(g, mat(0xd2c5b5, 0.8), 2.5, 0.35, z, 1.15, 0.22, 0.75);
    });
    if (o && o.neck) g.rotation.z = 0.12;
  };

  BUILD.swan = function (g, o) {
    var black = o && o.black;
    var feather = mat(black ? 0x292b2b : 0xe3dfd4, 0.86), wing = mat(black ? 0x343737 : 0xd2cdc0, 0.9), beak = mat(black ? 0xc6482e : 0xd6873c, 0.7);
    ell(g, feather, 0, 6.0, 0, 7.4, 3.7, 3.9);
    ell(g, wing, -1.0, 7.5, 0, 5.7, 1.45, 3.5, 0, -0.14);
    limb(g, [4.2, 7.5, 0], [7.2, 14.3, 0], 1.05, feather); limb(g, [7.2, 14.3, 0], [4.4, 18.2, 0], 0.86, feather);
    ell(g, feather, 3.8, 18.0, 0, 1.85, 1.55, 1.65); ell(g, beak, 5.45, 17.5, 0, 1.5, 0.55, 0.85);
    ell(g, mat(0x292725, 0.6), 6.2, 17.3, 0, 0.45, 0.4, 0.65);
    ell(g, wing, -4.8, 5.8, -2.0, 2.5, 1.0, 2.0, -0.25, 0.4); ell(g, wing, -4.8, 5.8, 2.0, 2.5, 1.0, 2.0, 0.25, -0.4);
    eyeDot(g, 4.6, 18.5, -1.3, 0.26); eyeDot(g, 4.6, 18.5, 1.3, 0.26);
  };

  BUILD.crane = function (g) {
    var white = mat(0xe1ddd2, 0.88), black = mat(0x30302d, 0.88), red = mat(0xaa3f32, 0.8), beak = mat(0x8d826a, 0.68);
    ell(g, white, 0, 14.5, 0, 5.1, 3.1, 3.1);
    ell(g, black, -4.0, 14.2, 0, 2.1, 1.4, 1.4); ell(g, black, -4.6, 13.0, 0, 1.0, 2.8, 1.3, 0, 0.4);
    limb(g, [3.3, 16.0, 0], [5.2, 23.8, 0], 0.74, white); limb(g, [5.2, 23.8, 0], [3.6, 28.0, 0], 0.6, black);
    ell(g, white, 3.4, 28.0, 0, 1.35, 1.35, 1.35); ell(g, red, 3.4, 29.2, 0, 0.95, 0.5, 0.95);
    limb(g, [4.3, 27.9, 0], [7.0, 27.0, 0], 0.2, beak, { rTop: 0.05, seg: 5 });
    [-0.9, 1.0].forEach(function (z) { limb(g, [0.3, 12.6, z], [0.2, 1.2, z], 0.25, black); limb(g, [0.2, 1.2, z], [2.0, 0.35, z], 0.2, black); ell(g, black, 2.4, 0.28, z, 1.0, 0.18, 0.6); });
    eyeDot(g, 3.8, 28.5, -1.05, 0.18); eyeDot(g, 3.8, 28.5, 1.05, 0.18);
  };

  BUILD.peacock = function (g, o) {
    var blue = mat(0x276476, 0.55, 0.25), teal = mat(0x2c766d, 0.62, 0.15), gold = mat(0x9b8a4b, 0.7), eye = mat(0xd3b766, 0.65), white = mat(0xd7d3c7, 0.85);
    ell(g, blue, 0, 7.6, 0, 3.4, 4.8, 3.2, 0, 0.14);
    limb(g, [2.4, 11.0, 0], [3.0, 16.5, 0], 0.9, blue); ell(g, blue, 3.2, 17.0, 0, 1.6, 1.55, 1.55);
    limb(g, [4.4, 16.8, 0], [6.0, 16.3, 0], 0.28, gold, { rTop: 0.08, seg: 5 });
    ell(g, white, 2.7, 17.5, -1.35, 0.3, 0.48, 0.3); ell(g, white, 2.7, 17.5, 1.35, 0.3, 0.48, 0.3);
    [3.0, 4.0, 5.0, 6.0].forEach(function (h, i) { limb(g, [2.6, h, -0.6], [3.0, h - 0.3, -1.0 + i * 0.12], 0.12, blue, { seg: 4, rTop: 0.03 }); });
    [3.0, 4.0, 5.0].forEach(function (h, i) { limb(g, [2.6, h, 0.6], [3.0, h - 0.3, 1.0 - i * 0.12], 0.12, blue, { seg: 4, rTop: 0.03 }); });
    limb(g, [0.3, 3.8, -0.8], [0.3, 0.6, -0.8], 0.24, gold); limb(g, [0.3, 3.8, 0.8], [0.3, 0.6, 0.8], 0.24, gold);
    ell(g, white, 0.8, 0.2, -0.8, 0.8, 0.18, 0.45); ell(g, white, 0.8, 0.2, 0.8, 0.8, 0.18, 0.45);
    /* 展开的尾屏：半扇面 */
    for (var i = 0; i < 11; i++) {
      var a = -1.0 + i * 0.2, len = 14 + (i % 3) * 1.8;
      var tx = -2.0 - Math.cos(a) * len, ty = 7.5 + Math.sin(a) * len * 0.95;
      limb(g, [-1.0, 8.2, 0], [tx, ty, -1.0 - i * 0.05], 0.18, i % 2 ? teal : blue, { rTop: 0.08, seg: 5, cast: false });
      ell(g, teal, tx, ty, -1.08 - i * 0.05, 2.1, 0.85, 0.45, 0, -a + 0.1);
      ell(g, eye, tx, ty + 0.1, -1.18 - i * 0.05, 0.9, 0.48, 0.35, 0, -a + 0.1);
      ell(g, mat(0x315a55, 0.7), tx, ty + 0.1, -1.27 - i * 0.05, 0.36, 0.22, 0.25, 0, -a + 0.1);
    }
  };

  BUILD.crocodile = function (g) {
    var olive = mat(0x5d6650, 0.93), dark = mat(0x464f3e, 0.93), pale = mat(0x9a987a, 0.95);
    ell(g, olive, 0, 2.2, 0, 12.0, 2.0, 3.5); ell(g, pale, 0, 1.35, 0, 9.8, 0.9, 2.7);
    ell(g, olive, 11.5, 2.0, 0, 6.8, 1.45, 2.4); ell(g, olive, 17.2, 1.7, 0, 4.2, 1.05, 1.9);
    ell(g, olive, 5.3, 3.9, -1.7, 2.3, 1.3, 1.9); ell(g, olive, 5.3, 3.9, 1.7, 2.3, 1.3, 1.9);
    eyeDot(g, 6.0, 4.8, -1.8, 0.35); eyeDot(g, 6.0, 4.8, 1.8, 0.35);
    [[-5.2, -3.2], [-5.2, 3.2], [6.0, -3.2], [6.0, 3.2]].forEach(function (l) { limb(g, [l[0], 2.2, l[1] * 0.7], [l[0] + (l[0] < 0 ? -1.6 : 1.2), 0.6, l[1] * 1.55], 0.95, olive); ell(g, dark, l[0] + (l[0] < 0 ? -1.8 : 1.4), 0.35, l[1] * 1.65, 1.8, 0.55, 1.4); });
    limb(g, [-10.5, 2.0, 0], [-18.5, 1.0, 0.5], 2.1, olive, { rTop: 0.5, seg: 9 }); limb(g, [-18.5, 1.0, 0.5], [-23.0, 0.4, -1.0], 0.55, dark, { rTop: 0.2, seg: 7 });
    for (var i = 0; i < 10; i++) ell(g, dark, -8 + i * 1.8, 4.05, 0, 1.3, 0.55, 0.8);
    for (var j = 0; j < 6; j++) ell(g, dark, -14 - j * 1.1, 2.5 - j * 0.15, (j % 2 ? 1 : -1) * 0.8, 1.1, 0.48, 0.65);
  };

  BUILD.iguana = function (g) {
    var green = mat(0x50694b, 0.86), yellow = mat(0x9a9861, 0.86), dark = mat(0x344835, 0.88), orange = mat(0xa1764f, 0.82);
    ell(g, green, 0, 4.0, 0, 7.2, 3.1, 3.1); ell(g, yellow, 0.4, 2.5, 0, 6.0, 1.1, 2.5);
    ell(g, green, 7.2, 5.5, 0, 3.2, 2.9, 2.5); ell(g, yellow, 9.3, 4.7, 0, 1.8, 1.35, 1.8);
    ell(g, orange, 5.5, 7.2, -2.2, 1.45, 1.0, 1.45); ell(g, orange, 5.5, 7.2, 2.2, 1.45, 1.0, 1.45);
    [[-4.6, -2.6], [-4.6, 2.6], [4.7, -2.6], [4.7, 2.6]].forEach(function (l) { limb(g, [l[0], 3.8, l[1]], [l[0] + (l[0] < 0 ? -1.6 : 1.2), 0.9, l[1] * 1.65], 0.95, green); ell(g, dark, l[0] + (l[0] < 0 ? -1.7 : 1.3), 0.55, l[1] * 1.8, 1.6, 0.45, 1.15); });
    limb(g, [-6.5, 4.1, 0], [-13.5, 3.0, 1.4], 1.45, green); limb(g, [-13.5, 3.0, 1.4], [-19.6, 2.0, -0.8], 0.85, green); limb(g, [-19.6, 2.0, -0.8], [-21.0, 3.2, -3.8], 0.35, dark);
    ell(g, dark, 8.3, 7.6, -1.4, 0.72, 0.72, 0.72, 0.45, 0.3); ell(g, dark, 8.3, 7.6, 1.4, 0.72, 0.72, 0.72, -0.45, 0.3);
    eyeDot(g, 9.6, 6.3, -1.6, 0.3); eyeDot(g, 9.6, 6.3, 1.6, 0.3);
    limb(g, [6.7, 2.8, 0], [8.4, 2.2, 0], 0.75, orange);
    for (var i = 0; i < 11; i++) {
      var x = -5.5 + i * 1.15, yTop = 6.2 - Math.abs(x - 0.5) * 0.06;
      K.box(g, 0.42, (i < 8 ? 1.8 : 1.1), 0.45, dark, x, yTop, 0, { rz: 0.08, cast: false });
    }
  };

  BUILD.frog = function (g, o) {
    var blue = mat(0x3e75a2, 0.52, 0.1), dark = mat(0x1f292d, 0.6), yellow = mat(0xd7b94f, 0.7);
    ell(g, blue, 0, 2.7, 0, 3.7, 2.2, 2.9); ell(g, blue, 2.6, 3.8, 0, 2.4, 1.8, 2.2);
    ell(g, dark, 3.2, 4.9, -1.4, 0.85, 0.85, 0.85); ell(g, dark, 3.2, 4.9, 1.4, 0.85, 0.85, 0.85);
    ell(g, yellow, 3.7, 4.95, -1.4, 0.4, 0.4, 0.4); ell(g, yellow, 3.7, 4.95, 1.4, 0.4, 0.4, 0.4);
    [[-2.3, -2.7], [-2.3, 2.7], [2.3, -2.7], [2.3, 2.7]].forEach(function (l) { limb(g, [l[0], 2.2, l[1] * 0.65], [l[0] + (l[0] < 0 ? -1.9 : 1.0), 0.5, l[1] * 1.7], 0.85, blue); ell(g, blue, l[0] + (l[0] < 0 ? -2.1 : 1.2), 0.35, l[1] * 1.9, 1.45, 0.38, 1.1); });
    for (var i = 0; i < 5; i++) ell(g, dark, -1.8 + (i % 2) * 2.1, 3.8 - (i % 3) * 0.4, (i % 2 ? -1 : 1) * 1.7, 0.75, 0.7, 0.38);
  };

  function create(type, parent, x, z, opt) {
    opt = opt || {};
    var fn = BUILD[type]; if (!fn) return null;
    var g = new T.Group(); g.userData.M = parent.userData.M; parent.add(g);
    g.position.set(x, opt.y == null ? 0.34 : opt.y, z);
    g.rotation.y = opt.ry || 0; g.scale.setScalar(opt.s == null ? 1 : opt.s);
    fn(g, opt); return g;
  }

  var SCHEMES = [
    [0x334550, 0x5d6463, 0xd8c7a7], [0x755545, 0x4e565d, 0xcfc5b0], [0x4f6758, 0x6d6654, 0xdacdb4],
    [0xb8a17b, 0x44515a, 0xded3bd], [0x984f3c, 0x484c54, 0xdbcbb0], [0x5e7181, 0x807563, 0xe2d8c3],
    [0xc5bca8, 0x4f595e, 0xd9ceb7], [0x6d7659, 0x514e49, 0xd9cfba]
  ];
  function person(parent, x, z, opt) {
    opt = opt || {};
    var g = new T.Group(); g.userData.M = parent.userData.M; parent.add(g); g.position.set(x, 0.3, z); g.rotation.y = opt.ry || 0;
    var s = opt.child ? 0.68 : (opt.s || 1), sc = SCHEMES[(opt.tone || 0) % SCHEMES.length], rnd = K.rng(Math.floor((x * 31 + z * 17) * 13) + 7);
    var skinTone = [0xd9b697, 0xc99976, 0xe2c1a2, 0xb48765][(opt.tone || 0) % 4];
    limb(g, [-1.6 * s, 8.5 * s, 0], [-1.5 * s, 0.4 * s, 0.2], 0.95 * s, mat(sc[1], 0.9));
    limb(g, [1.6 * s, 8.5 * s, 0], [1.7 * s, 0.4 * s, -0.3 * s], 0.95 * s, mat(sc[1], 0.9));
    K.cyl(g, 2.0 * s, 2.45 * s, 6.5 * s, 9, mat(sc[0], 0.88), 0, 8.3 * s, 0, { cast: false });
    limb(g, [-2.2 * s, 13.9 * s, 0], [-3.0 * s, 9.0 * s, 0.3], 0.7 * s, mat(sc[0], 0.88));
    limb(g, [2.2 * s, 13.9 * s, 0], [3.0 * s, 9.0 * s, -0.3], 0.7 * s, mat(sc[0], 0.88));
    ell(g, mat(skinTone, 0.8), 0, 16.7 * s, 0, 1.9 * s, 2.0 * s, 1.8 * s);
    ell(g, mat(opt.hair || 0x2b2926, 0.9), 0, 17.75 * s, -0.18 * s, 1.97 * s, 1.12 * s, 1.86 * s);
    if (opt.bag) K.box(g, 2.8 * s, 3.2 * s, 1.4 * s, mat(0x73573d, 0.9), -3.0 * s, 8.7 * s, 0.2, { cast: false });
    return g;
  }
  function car(parent, x, z, ry, color, opt) {
    opt = opt || {};
    var g = new T.Group(); g.userData.M = parent.userData.M; parent.add(g); g.position.set(x, 0.34, z); g.rotation.y = ry || 0;
    var paint = mat(color, 0.36, 0.5), glass = mat(0x34454b, 0.16, 0.45), rubber = mat(0x242524, 0.94), lamp = mat(0xe6d5a8, 0.4, 0.1, 0xffd28d);
    K.box(g, 17.0, 3.2, 7.5, paint, 0, 1.55, 0);
    K.box(g, 9.8, 2.7, 6.7, glass, -0.7, 4.75, 0);
    K.box(g, 8.2, 0.5, 6.0, paint, -0.7, 7.4, 0);
    K.box(g, 2.1, 1.45, 6.75, paint, 5.9, 4.5, 0);
    [[-5.4, -3.85], [-5.4, 3.85], [5.2, -3.85], [5.2, 3.85]].forEach(function (w) {
      var wh = K.mesh(g, new T.CylinderGeometry(1.65, 1.65, 1.3, 12), rubber, w[0], 1.75, w[1], { rx: Math.PI / 2, cast: false });
      K.mesh(g, new T.CylinderGeometry(0.85, 0.85, 1.36, 10), mat(0xa8aaa6, 0.4, 0.7), w[0], 1.75, w[1], { rx: Math.PI / 2, cast: false });
    });
    K.box(g, 0.3, 1.0, 1.75, lamp, 8.5, 2.5, -2.45, { cast: false }); K.box(g, 0.3, 1.0, 1.75, lamp, 8.5, 2.5, 2.45, { cast: false });
    K.box(g, 0.25, 0.85, 1.55, mat(0x913d32, 0.5, 0.1, 0x8a1a12), -8.5, 2.65, -2.45, { cast: false }); K.box(g, 0.25, 0.85, 1.55, mat(0x913d32, 0.5, 0.1, 0x8a1a12), -8.5, 2.65, 2.45, { cast: false });
    return g;
  }

  window.ZooAnimals = { create: create, person: person, car: car };
})();
