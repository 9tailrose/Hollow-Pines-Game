/* Hollow Pines - moving 3D models (player, creature, doors, small items).
 * Each model is a set of parts. Parts are built once, and each frame we give
 * every part its own matrix (this is how arms and legs swing).
 * Models face +x. Map angle a turns them with ry = -a. */
var HP = (window.HP = window.HP || {});

HP.Models = function () {
  var M = HP.m4, self = this;
  function part(fn) { var b = new HP.MeshBuilder(); fn(b); return b.build(); }

  /* ---------- Player: smooth cartoon kid with a red hoodie ---------- */
  var SKIN = '#f0c39a', HOOD = '#b8322a', HOOD2 = '#8e241e', JEANS = '#34507a', SHOE = '#2a2522', HAIR = '#4a2e1c';
  this.p = {
    torso: part(function (b) {
      b.sphereM(M.trs(0, 13, 0, 0, 8.5, 11, 10), HOOD, 9, 12);
      b.box(0, 3, 0, 15, 4, 18, HOOD2, 9);
      b.sphereM(M.trs(2.5, 15, 0, 0, 7, 6, 7.5), HOOD, 9, 8);            // chest
      b.box(8.5, 9, 0, 1, 6, 10, HOOD2, 9);                                // pocket
      b.sphereM(M.trs(-8, 15, 0, 0, 5, 9, 9), '#55623a', 9, 10);         // backpack
      b.box(-12.5, 10, 0, 2, 7, 10, '#45512e', 9);
    }),
    head: part(function (b) {
      b.sphereM(M.trs(0, 0, 0, 0, 10.5, 10, 10.5), SKIN, 9, 14);
      /* hair: a cap of spheres, open at the face */
      b.sphereM(M.trs(-2, 3.5, 0, 0, 10.4, 8.5, 11), HAIR, 9, 12);
      b.sphereM(M.trs(3, 6.5, 0, 0, 8, 4.5, 9.5), HAIR, 9, 10);
      b.sphereM(M.trs(4, 7, 4, 0, 5, 3.5, 4), HAIR, 9, 8);
      /* hood rim behind the head */
      b.sphereM(M.trs(-5, -4, 0, 0, 7, 6, 11), HOOD2, 9, 10);
      /* nose and cheeks */
      b.sphere(10, -1.5, 0, 1.8, '#e8a882', 9, 6);
      b.sphere(8.2, -3.5, 5, 1.8, '#f2a38f', 9, 6); b.sphere(8.2, -3.5, -5, 1.8, '#f2a38f', 9, 6);
    }),
    eye: part(function (b) { b.sphereM(M.trs(0, 0, 0, 0, 1.2, 2.2, 1.6), '#1a1210', 9, 8); b.sphere(0.7, 0.8, 0.5, 0.55, '#ffffff', 5, 5); }),
    mouth: part(function (b) { b.box(0, 0, 0, 0.8, 1, 3.2, '#5a2a22', 9); }),
    leg: part(function (b) { b.cylM(M.trs(0, -14, 0, 0, 3.6, 14, 3.8), JEANS, 9, 8); b.sphereM(M.trs(2, -15, 0, 0, 5, 3, 3.6), SHOE, 9, 8); }),
    arm: part(function (b) { b.cylM(M.trs(0, -12, 0, 0, 3, 12, 3), HOOD, 9, 8); b.sphere(0, -13, 0, 3.2, SKIN, 9, 8); }),
    torch: part(function (b) { b.beamM([0, 0, 0], [9, 0, 0], 3.2, '#2d2f33', 9, 8); b.beamM([8, 0, 0], [12, 0, 0], 4.6, '#55585e', 9, 8); b.cyl(12.1, 0, 0, 0.1, 0.1, '#000', 0, 3); })
  };
  /* bright lens (glow) for when the flashlight is on */
  this.p.lens = part(function (b) { b.beamM([12, 0, 0], [12.6, 0, 0], 3.8, '#fff6d8', 5, 8); });

  /* ---------- Creature: very tall, thin, dark. No gore. ---------- */
  var DK = '#0c0b0f', DK2 = '#16141b';
  this.c = {
    body: part(function (b) {
      b.sphereM(M.trs(0, 0, 0, 0, 8, 30, 10), DK, 9, 12);
      b.sphereM(M.trs(1, 20, 0, 0, 9, 9, 13), DK2, 9, 10);    // hunched shoulders
      /* ragged "cloth" strips at the bottom */
      for (var i = 0; i < 9; i++) { var a = i / 9 * Math.PI * 2; b.cylM(M.trs(Math.cos(a) * 6, -36, Math.sin(a) * 7, a, 2.5, 14, 2), DK, 9, 4, 0.2, false); }
    }),
    head: part(function (b) {
      b.sphereM(M.trs(0, 0, 0, 0, 8, 10, 7.5), DK2, 9, 12);
      b.sphereM(M.trs(3, -6, 0, 0, 5, 4, 5), DK, 9, 8);
    }),
    eyes: part(function (b) { b.sphereM(M.trs(0, 0, 2.6, 0, 1, 1.3, 1.6), '#f4f1e2', 5, 6); b.sphereM(M.trs(0, 0, -2.6, 0, 1, 1.3, 1.6), '#f4f1e2', 5, 6); }),
    eyesDim: part(function (b) { b.sphereM(M.trs(0, 0, 2.6, 0, 1, 1.3, 1.6), '#2a2830', 9, 6); b.sphereM(M.trs(0, 0, -2.6, 0, 1, 1.3, 1.6), '#2a2830', 9, 6); }),
    arm: part(function (b) {
      b.cylM(M.trs(0, -28, 0, 0, 2.4, 28, 2.4), DK, 9, 6, 0.8);
      b.cylM(M.trs(0, -50, 0, 0, 2, 23, 2), DK2, 9, 6, 0.7);
      for (var f = -1; f <= 1; f++) b.beamM([0, -50, f * 1.2], [2 + Math.abs(f), -60, f * 2.5], 1, DK, 9);
    }),
    leg: part(function (b) { b.cylM(M.trs(0, -36, 0, 0, 3, 36, 3), DK, 9, 6, 0.8); b.sphereM(M.trs(3, -37, 0, 0, 5, 2, 3), DK, 9, 6); })
  };

  /* ---------- Doors and small things ---------- */
  this.door = part(function (b) {
    b.box(0.5, 0, 0, 1, 58, 1, '#000', 8);
    b.box(0.5, 0, 0, 1, 1, 1, '#000', 8);
  });
  this.doorPanel = function (w) {
    return part(function (b) {
      b.box(w / 2, 0, 0, w, 58, 4, '#6b4a30', 8);
      for (var i = 6; i < w - 2; i += 8) b.box(i, 0.5, 0, 1, 57, 4.6, '#4f3522', 8);
      b.box(w / 2, 14, 0, w - 4, 3, 5, '#4f3522', 8); b.box(w / 2, 44, 0, w - 4, 3, 5, '#4f3522', 8);
      b.sphere(w - 5, 30, 3, 1.6, '#c8b070', 0, 6); b.sphere(w - 5, 30, -3, 1.6, '#c8b070', 0, 6);
    });
  };
  this.panels = {};
  this.padlock = part(function (b) { b.box(0, 0, 0, 6, 7, 3, '#c9a43a'); b.beamM([-2, 7, 0], [2, 7, 0], 1.6, '#aaaaaa'); b.box(-2, 6, 0, 1.4, 3, 1.4, '#aaa'); b.box(2, 6, 0, 1.4, 3, 1.4, '#aaa'); });
  this.keypad = part(function (b) { b.box(0, 0, 0, 10, 14, 2, '#2a2d31'); b.box(0, 9, 1.1, 7, 3, 0.4, '#58e08a', 5); for (var i = 0; i < 9; i++) b.box(-2.5 + (i % 3) * 2.5, 1.5 + Math.floor(i / 3) * 2.4, 1.1, 1.6, 1.6, 0.4, '#777'); });
  this.note = part(function (b) {
    b.box(0, 0.3, 0, 12, 0.6, 15, '#e6dcc4', 0);
    for (var i = 0; i < 4; i++) b.box(0, 0.95, -4.5 + i * 3, 8, 0.15, 0.6, '#665a4a', 0);
  });
  this.can = part(function (b) { b.cyl(0, 0, 0, 5, 9, '#9aa0a6', 0, 10); b.cyl(0, 1.5, 0, 5.1, 6, '#b33a2a', 0, 10); });
  this.battery = part(function (b) { b.cyl(0, 0, 0, 3, 12, '#2a2a2a', 0, 8); b.cyl(0, 8, 0, 3.05, 4, '#d4a020', 0, 8); b.cyl(0, 12, 0, 1.2, 1.5, '#aaaaaa', 0, 6); });
  this.sparkle = part(function (b) { b.box(0, -2.5, 0, 0.6, 5, 0.6, '#fff4d0', 5); b.box(0, 0, 0, 5, 0.6, 0.6, '#fff4d0', 5); b.box(0, 0, 0, 0.6, 0.6, 5, '#fff4d0', 5); });
  this.berryRed = part(function (b) { [[0, 0, 0], [3, 1, 2], [-2, 2, 3], [1, 3, -2]].forEach(function (q) { b.sphere(q[0], q[1], q[2], 2.2, '#c8242a', 0, 6); }); });
  this.berryWhite = part(function (b) { [[0, 0, 0], [3, 1, 2], [-2, 2, 3], [1, 3, -2], [-3, -1, -2]].forEach(function (q) { b.sphere(q[0], q[1], q[2], 1.8, '#d6dac8', 0, 6); }); });
  this.ring = (function () {
    var b = new HP.MeshBuilder(), n = 48, c = [1, 1, 1];
    for (var i = 0; i < n; i++) {
      var a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2, r0 = 0.94, r1 = 1;
      var p = [[Math.cos(a0) * r0, 0, Math.sin(a0) * r0], [Math.cos(a0) * r1, 0, Math.sin(a0) * r1], [Math.cos(a1) * r1, 0, Math.sin(a1) * r1], [Math.cos(a1) * r0, 0, Math.sin(a1) * r0]];
      b.vert(p[0], [0, 1, 0], c, 5); b.vert(p[2], [0, 1, 0], c, 5); b.vert(p[1], [0, 1, 0], c, 5);
      b.vert(p[0], [0, 1, 0], c, 5); b.vert(p[3], [0, 1, 0], c, 5); b.vert(p[2], [0, 1, 0], c, 5);
    }
    return b.build();
  })();
  /* first-person hand with the flashlight */
  this.hand = part(function (b) {
    b.beamM([-2.6, -0.1, 0], [0.5, 0, 0], 0.85, HOOD, 9, 10);     // sleeve along +x
    b.beamM([0.35, 0, 0], [0.6, 0, 0], 0.95, HOOD2, 9, 10);     // cuff
    b.sphereM(M.trs(0.95, 0, 0, 0, 0.5, 0.42, 0.45), SKIN, 9, 8);
    b.beamM([0.7, 0.32, 0], [2.3, 0.32, 0], 0.36, '#2d2f33', 9, 8);
    b.beamM([2.2, 0.32, 0], [2.65, 0.32, 0], 0.52, '#55585e', 9, 8);
  });
  this.handLens = part(function (b) { b.beamM([2.65, 0.32, 0], [2.68, 0.32, 0], 0.44, '#fff6d8', 5, 8); });
  this.panel = function (w) { return self.panels[w] || (self.panels[w] = self.doorPanel(w)); };

  /* ---------- Weapons (they point along +x, the grip is at 0) ---------- */
  this.w = {
    bat: part(function (b) {
      b.beamM([-5, 0, 0], [10, 0, 0], 2.6, '#3a2a1c', 9, 8);
      b.beamM([9, 0, 0], [22, 0, 0], 3.8, '#b88a52', 9, 8);
      b.beamM([21, 0, 0], [36, 0, 0], 5.2, '#c49660', 9, 8);
      b.beamM([-6, 0, 0], [-5, 0, 0], 3.6, '#2a1e14', 9, 8);
    }),
    axe: part(function (b) {
      b.beamM([-5, 0, 0], [36, 0, 0], 2.6, '#8a5a34', 9, 8);
      b.box(33, -4, 0, 7, 16, 2.6, '#a8261c', 9);
      b.box(33, 9, 0, 6, 6, 2.2, '#a8261c', 9);
      b.box(33, -11, 0, 10, 8, 1.6, '#c8ccd0', 9);
    }),
    revolver: part(function (b) {
      b.boxM(M.mul(M.translate(-1.5, -9, 0), M.mul(M.rotZ(0.3), M.scale(3.2, 8, 2.6))), '#4a3020', 9);
      b.box(4, -1, 0, 9, 5, 3, '#2a2c30', 9);
      b.beamM([7, 2.3, 0], [7.01, 2.3, 0], 0.1, '#000', 9);
      b.beamM([3, 1.8, 0], [7, 1.8, 0], 4.4, '#3a3c40', 9, 8);
      b.beamM([7, 2.4, 0], [19, 2.4, 0], 1.9, '#2a2c30', 9, 8);
      b.box(18, 3.6, 0, 1, 1.2, 0.6, '#2a2c30', 9);
    }),
    shotgun: part(function (b) {
      b.boxM(M.mul(M.translate(-16, -4, 0), M.mul(M.rotZ(0.12), M.scale(16, 6, 3))), '#6a4228', 9);
      b.box(2, -2, 0, 12, 5, 3.4, '#2a2c30', 9);
      b.beamM([8, 1.4, 0.9], [40, 1.4, 0.9], 1.7, '#3a3c40', 9, 8);
      b.beamM([8, 1.4, -0.9], [40, 1.4, -0.9], 1.7, '#3a3c40', 9, 8);
      b.beamM([14, -1.2, 0], [26, -1.2, 0], 3.2, '#6a4228', 9, 8);
    })
  };
  this.muzzle = part(function (b) { b.sphereM(M.trs(0, 0, 0, 0, 7, 4, 4), '#ffe2a0', 5, 8); b.sphereM(M.trs(4, 0, 0, 0, 5, 2.5, 2.5), '#fff6d8', 5, 6); });

  /* ---------- Tools in the world ---------- */
  this.firecracker = part(function (b) { b.beamM([-4, 0, 0], [4, 0, 0], 2.4, '#c8281e', 0, 8); b.beamM([4, 0, 0], [7, 1.5, 0], 0.5, '#d8d0b0', 0, 4); });
  this.flare = part(function (b) { b.beamM([-7, 0, 0], [6, 0, 0], 2.8, '#b8201a', 0, 8); b.beamM([6, 0, 0], [9, 0, 0], 2.6, '#ffd0b0', 5, 8); });
  this.flareGlow = part(function (b) { b.sphere(0, 0, 0, 4, '#ff6a4a', 5, 8); });
  this.trap = part(function (b) {
    b.cyl(0, 0, 0, 13, 1.2, '#4a4a4c', 0, 14);
    b.cyl(0, 1.2, 0, 4, 1.4, '#6a6a6c', 0, 8);
    for (var i = 0; i < 12; i++) { var a = i / 12 * Math.PI * 2; b.cylM(M.trs(Math.cos(a) * 12, 1, Math.sin(a) * 12, 0, 1.2, 5, 1.2), '#8a8a8c', 0, 4, 0, false); }
  });
  this.alarm = part(function (b) {
    b.box(0, 0, 0, 2.5, 34, 2.5, '#5a4430');
    b.beamM([0, 32, 0], [0, 32, 26], 0.6, '#d8d0b0', 0);
    [6, 13, 20].forEach(function (z, i) { b.beamM([0, 32, z], [0, 24 - i, z], 0.3, '#d8d0b0', 0); b.cyl(0, 17 - i, z, 2.6, 6, '#9aa0a6', 0, 8); });
    b.box(0, 0, 26, 2.5, 34, 2.5, '#5a4430');
  });
  this.board = part(function (b) { b.box(0, 0, 0, 1, 1, 1, '#7a5a3a', 8); b.box(0.36, 0.42, 0.5, 0.04, 0.16, 0.1, '#b0b0b0', 8); b.box(-0.36, 0.42, 0.5, 0.04, 0.16, 0.1, '#b0b0b0', 8); });
};
