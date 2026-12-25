/* Hollow Pines - builds the 3D world once from the flat map (HP.World).
 * Map (x, y) -> 3D (x, height, y). Everything is made from simple shapes. */
var HP = (window.HP = window.HP || {});

HP.World3D = function (world) {
  var U = HP.util, M = HP.m4, self = this, CH = 600;
  this.world = world;
  this.chunks = {};          // static meshes split into squares, so we can skip what is off screen
  this.buildings = [];       // per building: walls, roof (the roof hides when you are inside)
  this.WALL_H = 80;

  function chunk(x, z) {
    var k = Math.floor(x / CH) + ',' + Math.floor(z / CH);
    return self.chunks[k] || (self.chunks[k] = new HP.MeshBuilder());
  }
  var rnd = U.rng(4242);

  /* ---------- Ground: a grid with colors for grass, dirt, sand and road ---------- */
  var cols = {
    grass: [HP.hex('#2c4627'), HP.hex('#35532d'), HP.hex('#3f5c31')],
    dirt: HP.hex('#6b5739'), sand: HP.hex('#7b6d4f'), road: HP.hex('#2f2f33'), gravel: HP.hex('#57524a'),
    lakebed: HP.hex('#1f2a26')
  };
  function smooth(e0, e1, x) { var t = U.clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function vn(x, z) { var a = Math.sin(x * 0.013 + z * 0.007) + Math.sin(x * 0.005 - z * 0.011) * 0.8 + Math.sin(x * 0.031 + z * 0.027) * 0.3; return a * 0.25 + 0.5; }
  function groundColor(x, z) {
    var n = vn(x, z), c = n < 0.45 ? mix(cols.grass[0], cols.grass[1], n / 0.45) : mix(cols.grass[1], cols.grass[2], (n - 0.45) / 0.55);
    var dirt = 0, road = 0, gravel = 0, i, k;
    world.clearings.forEach(function (cl) { dirt = Math.max(dirt, smooth(cl.r + 20, cl.r - 25, U.dist(x, z, cl.x, cl.y))); });
    world.paths.forEach(function (p) {
      for (k = 0; k < p.pts.length - 1; k++) {
        var d = U.distToSegment(x, z, p.pts[k][0], p.pts[k][1], p.pts[k + 1][0], p.pts[k + 1][1]);
        if (p.style === 'road') { road = Math.max(road, smooth(p.w / 2 + 2, p.w / 2 - 4, d)); gravel = Math.max(gravel, smooth(p.w / 2 + 16, p.w / 2 + 4, d)); }
        else dirt = Math.max(dirt, smooth(p.w / 2 + 10, p.w / 2 - 6, d) * 0.95);
      }
    });
    c = mix(c, mix(cols.dirt, cols.grass[0], 0.15 * n), dirt);
    c = mix(c, cols.gravel, gravel); c = mix(c, cols.road, road);
    var L = world.lake, e = Math.sqrt(Math.pow((x - L.x) / (L.rx + 40), 2) + Math.pow((z - L.y) / (L.ry + 40), 2));
    if (e < 1.15) c = mix(c, cols.sand, smooth(1.15, 1.0, e));
    if (e < 0.95) c = mix(cols.sand, cols.lakebed, smooth(0.95, 0.75, e));
    return c;
  }
  var GS = 25;
  for (var gz = 0; gz < world.h; gz += GS) for (var gx = 0; gx < world.w; gx += GS) {
    var b = chunk(gx + GS / 2, gz + GS / 2), up = [0, 1, 0];
    var p00 = [gx, 0, gz], p10 = [gx + GS, 0, gz], p11 = [gx + GS, 0, gz + GS], p01 = [gx, 0, gz + GS];
    var c00 = groundColor(gx, gz), c10 = groundColor(gx + GS, gz), c11 = groundColor(gx + GS, gz + GS), c01 = groundColor(gx, gz + GS);
    b.vert(p00, up, c00, 1); b.vert(p01, up, c01, 1); b.vert(p11, up, c11, 1);
    b.vert(p00, up, c00, 1); b.vert(p11, up, c11, 1); b.vert(p10, up, c10, 1);
  }
  /* ground outside the map (so the edge is not a black hole) */
  var far = new HP.MeshBuilder(), fc = HP.hex('#203a1f');
  [[-3000, -3000, world.w + 6000, 3000], [-3000, world.h, world.w + 6000, 3000], [-3000, 0, 3000, world.h], [world.w, 0, 3000, world.h]].forEach(function (r) {
    far.vert([r[0], -0.5, r[1]], [0, 1, 0], fc, 1); far.vert([r[0], -0.5, r[1] + r[3]], [0, 1, 0], fc, 1); far.vert([r[0] + r[2], -0.5, r[1] + r[3]], [0, 1, 0], fc, 1);
    far.vert([r[0], -0.5, r[1]], [0, 1, 0], fc, 1); far.vert([r[0] + r[2], -0.5, r[1] + r[3]], [0, 1, 0], fc, 1); far.vert([r[0] + r[2], -0.5, r[1]], [0, 1, 0], fc, 1);
  });
  this.farGround = far.build();

  /* ---------- Lake: a water surface (own material) and the dock ---------- */
  var L = world.lake, wb = new HP.MeshBuilder(), wc = HP.hex('#20384c');
  for (var i = 0; i < 48; i++) {
    var a0 = i / 48 * Math.PI * 2, a1 = (i + 1) / 48 * Math.PI * 2;
    wb.vert([L.x, 0.8, L.y], [0, 1, 0], wc, 7);
    wb.vert([L.x + Math.cos(a1) * L.rx, 0.8, L.y + Math.sin(a1) * L.ry], [0, 1, 0], wc, 7);
    wb.vert([L.x + Math.cos(a0) * L.rx, 0.8, L.y + Math.sin(a0) * L.ry], [0, 1, 0], wc, 7);
  }
  this.water = wb.build();
  var D = world.dock, db = chunk(D.x + D.w / 2, D.y + D.h / 2);
  for (var k = 0; k < D.w; k += 18) db.box(D.x + k + 8.5, 4, D.y + D.h / 2, 16, 3, D.h, k % 36 ? '#6e5236' : '#5e4630');
  [[4, -2], [D.w - 8, -2], [4, D.h + 2], [D.w - 8, D.h + 2]].forEach(function (q) { db.cyl(D.x + q[0], -6, D.y + q[1], 4, 14, '#3b2a1c', 0, 6); });

  /* ---------- Grass tufts and small stones ---------- */
  function onOpenGround(x, z) {
    if (world.isBlocked(x, z, 6, true) || world.buildingAt(x, z)) return false;
    var c = groundColor(x, z); return c[1] > c[0] * 1.15;   // green enough = grass
  }
  for (i = 0; i < 2600; i++) {
    var tx = rnd() * world.w, tz = rnd() * world.h;
    if (!onOpenGround(tx, tz)) continue;
    var tb = chunk(tx, tz), g = 0.8 + rnd() * 0.4, tc = [0.2 * g, 0.34 * g, 0.16 * g];
    for (var bl = 0; bl < 3; bl++) {
      var ang = rnd() * 6.28, lean = 3 + rnd() * 3;
      tb.cylM(M.mul(M.trs(tx + Math.cos(ang) * 3, 0, tz + Math.sin(ang) * 3, ang, 2.2, 7 + rnd() * 6, 2.2), M.rotZ((rnd() - 0.5) * 0.5)), tc, 6, 4, 0, false);
    }
    if (rnd() < 0.15) tb.sphere(tx + 8, 0, tz + 5, 3 + rnd() * 3, '#5a5a58', 0, 5, 0.6);
  }

  /* ---------- Trees: stacked cones on a trunk ---------- */
  var greens = [['#1d3a24', '#24472b', '#2c5432', '#356139'], ['#1b3324', '#21402b', '#294d33', '#30583a'], ['#203d22', '#28492a', '#2f5531', '#386236'], ['#1a3a2a', '#204632', '#28533a', '#2f5f42']];
  world.trees.forEach(function (tr) {
    var r = tr.r, b = chunk(tr.x, tr.y), gcol = greens[tr.s % greens.length];
    b.cyl(tr.x, 0, tr.y, r * 0.17, r * 1.1, '#3b2a1e', 0, 7, 0.7);
    for (var L2 = 0; L2 < 4; L2++) {
      var by = r * (0.55 + L2 * 0.95), rad = r * (1.3 - L2 * 0.26), h = r * (1.55 - L2 * 0.12);
      b.cylM(M.trs(tr.x, by, tr.y, tr.rot + L2, rad, h, rad), gcol[L2], 6, 9, 0, false);
      /* underside so cones look solid from below */
      b.cylM(M.trs(tr.x, by, tr.y, tr.rot + L2, rad, 0.01, rad), HP.hex(gcol[0]).map(function (v) { return v * 0.6; }), 6, 9, 1, false);
    }
  });

  /* ---------- Buildings ---------- */
  var T = HP.WALL, WH = this.WALL_H, WALLC = '#5a4030', DARK = '#3a2818';
  world.buildings.forEach(function (bd) {
    var bw = new HP.MeshBuilder(), roof = new HP.MeshBuilder(), inner = chunk(bd.x + bd.w / 2, bd.y + bd.h / 2);
    var d = bd.door;
    /* foundation stones */
    bw.box(bd.x + bd.w / 2, 0, bd.y + bd.h / 2, bd.w + 8, 6, bd.h + 8, '#4a4440', 0);
    /* floor */
    inner.box(bd.x + bd.w / 2, 0, bd.y + bd.h / 2, bd.w - 2, 6.5, bd.h - 2, '#6e4e32', 0);
    for (var fz = bd.y + 14; fz < bd.y + bd.h - 6; fz += 16) inner.box(bd.x + bd.w / 2, 6.5, fz, bd.w - 4, 0.3, 1.2, '#4a321f', 0);
    /* walls: N, S, W, E, with a gap for the door */
    function wallSeg(x0, z0, x1, z1, y0, y1) {
      var w = Math.max(x1 - x0, 0.1), dd = Math.max(z1 - z0, 0.1);
      bw.box(x0 + w / 2, y0, z0 + dd / 2, w, y1 - y0, dd, WALLC, 8);
      /* planks: thin dark lines on the outside and the inside */
      var horiz = w > dd, len = horiz ? w : dd;
      for (var o = 14; o < len - 4; o += 15) {
        if (horiz) { bw.box(x0 + o, y0, z0 - 0.4, 1.4, y1 - y0, dd + 0.8, DARK, 8); }
        else { bw.box(x0 - 0.4 + dd / 2, y0, z0 + o, w + 0.8, y1 - y0, 1.4, DARK, 8); }
      }
    }
    var x0 = bd.x, x1 = bd.x + bd.w, z0 = bd.y, z1 = bd.y + bd.h;
    function side(s, a0, a1) {
      if (s === 'n') wallSeg(a0, z0, a1, z0 + T, 6, WH);
      if (s === 's') wallSeg(a0, z1 - T, a1, z1, 6, WH);
      if (s === 'w') wallSeg(x0, a0, x0 + T, a1, 6, WH);
      if (s === 'e') wallSeg(x1 - T, a0, x1, a1, 6, WH);
    }
    ['n', 's', 'w', 'e'].forEach(function (s) {
      var horiz = s === 'n' || s === 's', a0 = horiz ? x0 : z0, a1 = horiz ? x1 : z1;
      if (s !== d.side) { side(s, a0, a1); return; }
      var g0 = horiz ? d.x : d.y, g1 = horiz ? d.x + d.w : d.y + d.h;
      side(s, a0, g0); side(s, g1, a1);
      /* above the door */
      if (horiz) bw.box((g0 + g1) / 2, 64, s === 'n' ? z0 + T / 2 : z1 - T / 2, g1 - g0, WH - 64, T, WALLC, 8);
      else bw.box(s === 'w' ? x0 + T / 2 : x1 - T / 2, 64, (g0 + g1) / 2, T, WH - 64, g1 - g0, WALLC, 8);
      /* door frame */
      if (horiz) {
        var fzz = s === 'n' ? z0 + T / 2 : z1 - T / 2;
        bw.box(g0 - 2, 6, fzz, 4, 60, T + 3, '#2a1e14', 8); bw.box(g1 + 2, 6, fzz, 4, 60, T + 3, '#2a1e14', 8);
        bw.box((g0 + g1) / 2, 64, fzz, g1 - g0 + 8, 4, T + 3, '#2a1e14', 8);
      }
    });
    /* windows on the long walls, away from the door */
    [z0, z1 - T].forEach(function (wz, k) {
      var sideName = k ? 's' : 'n';
      var spots = [bd.x + bd.w * 0.22, bd.x + bd.w * 0.78];
      spots.forEach(function (sx) {
        if (sideName === d.side && Math.abs(sx - (d.x + d.w / 2)) < d.w / 2 + 30) return;
        var outer = k ? wz + T + 0.6 : wz - 0.6;
        bw.box(sx, 30, outer + (k ? -0.3 : 0.3), 34, 26, 1.2, '#2a1e14', 8);
        bw.box(sx, 32, outer + (k ? 0.4 : -0.4), 28, 22, 0.8, '#0d1218', 8);
        bw.box(sx, 32, outer + (k ? 0.7 : -0.7), 2, 22, 0.6, '#2a1e14', 8);
        bw.box(sx, 42, outer + (k ? 0.7 : -0.7), 28, 2, 0.6, '#2a1e14', 8);
      });
    });
    /* roof */
    roof.roof(bd.x, bd.y, bd.w, bd.h, WH, 34 + Math.min(bd.h, 240) * 0.05, 12, '#3b3936', 8);
    for (var rz = 0; rz < 6; rz++) {
      var t2 = (rz + 0.5) / 6;
      /* rows of shingles: thin dark lines across the slopes */
      var yy = WH + 34 * (1 - Math.abs(t2 - 0.5) * 2) * 1.05, zz = bd.y - 12 + (bd.h + 24) * t2;
      if (Math.abs(t2 - 0.5) > 0.08) roof.box(bd.x + bd.w / 2, yy - 1, zz, bd.w + 24, 1.6, 2, '#2a2826', 8);
    }
    if (bd.id === 'kitchen') { roof.box(bd.x + bd.w - 60, WH + 10, bd.y + bd.h * 0.3, 24, 56, 24, '#4a4440', 8); roof.box(bd.x + bd.w - 60, WH + 64, bd.y + bd.h * 0.3, 28, 5, 28, '#5a534e', 8); }
    if (bd.boarded) {
      /* boards nailed across the door */
      for (var bi = 0; bi < 3; bi++) bw.boxM(M.mul(M.trs(d.x + d.w / 2, 18 + bi * 16, z1 + 1.5, 0, d.w + 14, 7, 3), M.rotZ(bi % 2 ? 0.22 : -0.18)), '#6a5038', 8);
      bw.box(d.x + d.w / 2, 6, z1 - T / 2, d.w, 58, 4, '#2a1e14', 8);
    }
    self.buildings.push({ b: bd, walls: bw.build(), roof: roof.build() });
  });

  /* ---------- Furniture ---------- */
  world.furniture.forEach(function (f) {
    var b = chunk(f.x + f.w / 2, f.y + f.h / 2), cx = f.x + f.w / 2, cz = f.y + f.h / 2, Y = 6.5;
    switch (f.kind) {
      case 'bed':
        [[f.x + 4, f.y + 4], [f.x + f.w - 4, f.y + 4], [f.x + 4, f.y + f.h - 4], [f.x + f.w - 4, f.y + f.h - 4]].forEach(function (q) { b.box(q[0], Y, q[1], 6, 12, 6, '#3a2618'); });
        b.box(cx, Y + 12, cz, f.w, 6, f.h, '#4a3322');
        b.box(cx, Y + 18, cz, f.w - 6, 7, f.h - 6, '#8a929c');
        b.box(cx, Y + 25, cz + 14, f.w - 4, 3, f.h - 36, '#5c4a6a');
        b.box(cx, Y + 25, f.y + 18, f.w - 22, 6, 18, '#d6d0c4');
        b.box(cx, Y, f.y + 2, f.w, 34, 4, '#3a2618');
        break;
      case 'closet':
        b.box(cx, Y, cz, f.w, 70, f.h, '#3d2a1c');
        b.box(cx - f.w / 4, Y + 4, f.y + f.h + 0.3, f.w / 2 - 4, 62, 1, '#4e3724'); b.box(cx + f.w / 4, Y + 4, f.y + f.h + 0.3, f.w / 2 - 4, 62, 1, '#4e3724');
        b.box(cx - 4, Y + 34, f.y + f.h + 1, 2, 8, 1.5, '#b8a070'); b.box(cx + 4, Y + 34, f.y + f.h + 1, 2, 8, 1.5, '#b8a070');
        break;
      case 'table':
        b.box(cx, Y + 22, cz, f.w, 4, f.h, '#6a4a30');
        [[f.x + 4, f.y + 4], [f.x + f.w - 4, f.y + 4], [f.x + 4, f.y + f.h - 4], [f.x + f.w - 4, f.y + f.h - 4]].forEach(function (q) { b.box(q[0], Y, q[1], 4, 22, 4, '#4f3622'); });
        b.cyl(f.x + f.w * 0.3, Y + 26, f.y + f.h * 0.4, 5, 1.5, '#dddddd', 0, 8);
        break;
      case 'rug': b.box(cx, Y, cz, f.w, 0.8, f.h, '#6b2f2a'); b.box(cx, Y + 0.2, cz, f.w - 12, 0.8, f.h - 12, '#7d3a30'); break;
      case 'counter':
        b.box(cx, Y, cz, f.w, 32, f.h, '#4e4945'); b.box(cx, Y + 32, cz, f.w + 2, 3, f.h + 2, '#77706a');
        b.box(f.x + 35, Y + 35, cz, 30, 4, 18, '#3a6070'); b.box(f.x + 127, Y + 35, cz, 12, 14, 12, '#888877');
        break;
      case 'stove':
        b.box(cx, Y, cz, f.w, 34, f.h, '#1e1e22');
        [[0.3, 0.3], [0.7, 0.3], [0.3, 0.72], [0.7, 0.72]].forEach(function (q) { b.cyl(f.x + f.w * q[0], Y + 34, f.y + f.h * q[1], 8, 1, '#444448', 0, 8); });
        b.box(cx, Y + 6, f.y + f.h + 0.3, f.w - 16, 20, 1, '#333338');
        break;
      case 'boat':
        b.box(cx, Y + 2, cz, f.w - 40, 12, f.h - 20, '#4a3424');
        b.box(cx - 10, Y + 2, f.y + 12, f.w - 30, 26, 6, '#5a4130'); b.box(cx - 10, Y + 2, f.y + f.h - 12, f.w - 30, 22, 6, '#5a4130');
        b.box(f.x + 14, Y + 2, cz, 8, 24, f.h - 24, '#5a4130');
        b.beamM([f.x + f.w - 50, Y + 8, f.y + 12], [f.x + f.w - 4, Y + 8, cz], 7, '#5a4130');
        b.beamM([f.x + f.w - 50, Y + 8, f.y + f.h - 12], [f.x + f.w - 4, Y + 8, cz], 7, '#5a4130');
        for (var rb = f.x + 40; rb < f.x + f.w - 50; rb += 28) b.box(rb, Y + 14, cz, 4, 3, f.h - 20, '#2e2016');
        b.box(f.x + 40, Y + 14, cz, 40, 8, 24, '#6a6f77');
        break;
      case 'bench':
        b.box(cx, Y + 26, cz, f.w, 4, f.h, '#5e4128');
        [[f.x + 5, f.y + 5], [f.x + f.w - 5, f.y + 5], [f.x + 5, f.y + f.h - 5], [f.x + f.w - 5, f.y + f.h - 5]].forEach(function (q) { b.box(q[0], Y, q[1], 5, 26, 5, '#46301d'); });
        b.box(f.x + 34, Y + 30, cz, 40, 3, 6, '#999999'); b.box(f.x + 60, Y + 30, cz, 12, 6, 8, '#7a5530'); b.box(f.x + 93, Y + 30, cz, 6, 4, 22, '#888888');
        break;
      case 'shelf':
        b.box(cx, Y, f.y + 3, f.w, 60, 4, '#3a2919');
        b.box(f.x + 2, Y, cz, 4, 60, f.h, '#3a2919'); b.box(f.x + f.w - 2, Y, cz, 4, 60, f.h, '#3a2919');
        [Y + 2, Y + 20, Y + 40, Y + 58].forEach(function (sy) { b.box(cx, sy, cz, f.w, 2.5, f.h, '#4b3523'); });
        var itemsC = ['#8a7a5a', '#5a6a7a', '#7a3a2a', '#c9b27a'];
        for (var si = 0; si < Math.floor(f.w / 18); si++) b.box(f.x + 10 + si * 18, Y + 22.5, cz, 10, 8 + (si % 3) * 3, f.h * 0.6, itemsC[si % 4]);
        break;
    }
  });

  /* ---------- Junk walls: car doors, tires and planks ---------- */
  var carColors = ['#4d5a66', '#6a4a40', '#3e4e40', '#5d5d60'];
  world.junk.forEach(function (j) {
    var horiz = j.w > j.h, len = horiz ? j.w : j.h, seg = 56, r2 = U.rng(j.x * 7 + j.y);
    for (var o = 0; o < len; o += seg) {
      var kind = j.style === 'planks' ? 'plank' : j.style === 'car' ? (r2() < 0.6 ? 'door' : 'tire') : ['plank', 'door', 'tire'][Math.floor(r2() * 3)];
      var sl = Math.min(seg, len - o), c = Math.floor(r2() * 4);
      var cx = horiz ? j.x + o + sl / 2 : j.x + j.w / 2, cz = horiz ? j.y + j.h / 2 : j.y + o + sl / 2;
      var b = chunk(cx, cz), W2 = horiz ? sl - 2 : j.w, D2 = horiz ? j.h : sl - 2, tilt = (r2() - 0.5) * 0.12;
      if (kind === 'plank') {
        for (var pk = 0; pk < 3; pk++) {
          var off = (pk - 1) * (horiz ? sl / 3 : 0), offz = (pk - 1) * (horiz ? 0 : sl / 3);
          b.boxM(M.mul(M.trs(cx + off, 0, cz + offz, 0, horiz ? sl / 3 - 2 : j.w * 0.7, 40 + r2() * 14, horiz ? j.h * 0.7 : sl / 3 - 2), M.rotZ(tilt)), pk % 2 ? '#5e4630' : '#6e5236', 8);
        }
      } else if (kind === 'door') {
        b.boxM(M.mul(M.trs(cx, 0, cz, 0, W2, 46, D2 * 0.5), M.rotZ(tilt)), carColors[c], 8);
        b.box(cx, 26, cz, horiz ? W2 - 14 : D2 * 0.55, 14, horiz ? D2 * 0.55 : D2 - 14, '#141a20', 8);
      } else {
        for (var ty = 0; ty < 3; ty++) { b.cyl(cx, ty * 15, cz, Math.min(W2, D2 + 10) / 2, 14, '#141414', 8, 12); b.cyl(cx, ty * 15 + 14.1, cz, Math.min(W2, D2 + 10) / 4, 0.5, '#2a2a2a', 8, 10); }
      }
    }
  });

  /* ---------- Props ---------- */
  this.radioPos = null; this.towerTop = null;
  world.props.forEach(function (p) {
    var x = p.x, z = p.y, b = chunk(x, z), i2;
    switch (p.kind) {
      case 'campfire':
        b.cyl(x, 0, z, 18, 0.6, '#262220', 0, 12);
        for (i2 = 0; i2 < 10; i2++) { var a = i2 / 10 * Math.PI * 2; b.sphere(x + Math.cos(a) * 22, 2, z + Math.sin(a) * 15, 7, i2 % 2 ? '#5a5754' : '#6f6c68', 0, 6, 0.7); }
        b.beamM([x - 13, 4, z - 4], [x + 11, 6, z + 6], 6, '#120d0a', 0, 6); b.beamM([x - 9, 5, z + 7], [x + 11, 4, z - 6], 6, '#1a120c', 0, 6);
        break;
      case 'well':
        b.cyl(x, 0, z, 32, 24, '#5f5c58', 0, 14); b.cyl(x, 24, z, 34, 3, '#7a7672', 0, 14);
        b.cyl(x, 23.5, z, 23, 0.8, '#05090c', 5, 14);
        b.box(x - 33, 0, z, 6, 92, 6, '#3a2818'); b.box(x + 33, 0, z, 6, 92, 6, '#3a2818');
        b.beamM([x - 36, 72, z], [x + 36, 72, z], 4, '#4a3322', 0, 6);
        b.box(x + 6, 42, z, 12, 11, 12, '#6a5034');
        b.roof(x - 44, z - 22, 88, 44, 88, 24, 2, '#4a3022', 0);
        break;
      case 'jobboard':
        b.box(x - 33, 0, z, 5, 62, 5, '#2e2116'); b.box(x + 33, 0, z, 5, 62, 5, '#2e2116');
        b.box(x, 22, z, 76, 40, 5, '#5e4128'); b.box(x, 62, z, 80, 4, 8, '#3a2a1c');
        for (i2 = 0; i2 < 5; i2++) b.box(x - 28 + i2 * 14, 34 + (i2 % 2) * 4, z + 2.8, 11, 14, 0.6, i2 === 2 ? '#c9c0a8' : '#ddd4bf');
        break;
      case 'tally':
        b.box(x, 0, z, 16, 150, 12, '#4a3828');
        for (i2 = 0; i2 < 34; i2++) b.box(x, 10 + i2 * 4, z + 6.2, i2 % 5 === 4 ? 13 : 10, 1, 0.5, '#d8cdb8');
        break;
      case 'garden':
        b.box(x + p.w / 2, 0, z + p.h / 2, p.w, 2, p.h, '#3b2e22');
        for (var row = 0; row < 5; row++) {
          b.box(x + p.w / 2, 2, z + 27 + row * 36, p.w - 28, 3, 14, '#2e241a');
          for (var c2 = 0; c2 < 9; c2++) { var px2 = x + 30 + c2 * 32, pz2 = z + 30 + row * 36; b.beamM([px2, 4, pz2], [px2 - 4, 16, pz2 - 2], 1.6, '#6b5a3a'); b.beamM([px2, 4, pz2], [px2 + 3, 18, pz2 + 1], 1.6, '#5b4a2a'); }
        }
        for (var fx = 0; fx <= p.w + 8; fx += 40) {
          b.box(x - 3 + fx, 0, z - 4, 6, 28, 6, '#4a3828');
          if (!(fx > p.w / 2 - 30 && fx < p.w / 2 + 20)) b.box(x - 3 + fx, 0, z + p.h + 4, 6, 28, 6, '#4a3828');
        }
        for (var fz2 = 0; fz2 <= p.h; fz2 += 40) { b.box(x - 6, 0, z + fz2, 6, 28, 6, '#4a3828'); b.box(x + p.w + 6, 0, z + fz2, 6, 28, 6, '#4a3828'); }
        b.box(x + p.w / 2, 20, z - 4, p.w + 14, 3, 3, '#5a4430'); b.box(x - 6, 20, z + p.h / 2, 3, 3, p.h + 8, '#5a4430'); b.box(x + p.w + 6, 20, z + p.h / 2, 3, 3, p.h + 8, '#5a4430');
        b.box(x + p.w / 4 - 12, 20, z + p.h + 4, p.w / 2 - 24, 3, 3, '#5a4430'); b.box(x + p.w * 0.75 + 16, 20, z + p.h + 4, p.w / 2 - 12, 3, 3, '#5a4430');
        break;
      case 'tower':
        var TH = 300, cx = x + p.w / 2, cz = z + p.h / 2;
        var corners = [[x + 6, z + 6], [x + p.w - 6, z + 6], [x + p.w - 6, z + p.h - 6], [x + 6, z + p.h - 6]];
        function pt(c, h) { var k = h / TH * 0.6; return [U.lerp(c[0], cx, k), h, U.lerp(c[1], cz, k)]; }
        corners.forEach(function (c, ci) {
          b.box(c[0], 0, c[1], 14, 6, 14, '#3a3a3c');
          b.beamM(pt(c, 0), pt(c, TH), 5, '#4a4d52');
          var n2 = corners[(ci + 1) % 4];
          for (var h = 0; h < TH; h += 50) {
            b.beamM(pt(c, h), pt(n2, h + 50), 2.2, '#3f4247'); b.beamM(pt(n2, h), pt(c, h + 50), 2.2, '#3f4247');
            b.beamM(pt(c, h + 50), pt(n2, h + 50), 2.5, '#45484d');
          }
        });
        b.box(cx, TH, cz, 52, 8, 52, '#2e3135'); b.box(cx, TH + 8, cz, 20, 20, 20, '#3a3d42');
        b.beamM([cx, TH + 28, cz], [cx, TH + 90, cz], 2.5, '#777777'); b.beamM([cx - 14, TH + 60, cz], [cx + 14, TH + 60, cz], 1.5, '#777777');
        self.towerTop = [cx, TH + 92, cz];
        break;
      case 'towersign': case 'signpost':
        b.box(x, 0, z, 4, 60, 4, '#3a2a1c');
        break;
      case 'radio':
        b.box(x, 0, z, 30, 6, 20, '#3d4248'); b.box(x, 6, z, 30, 22, 20, '#2c3034');
        b.box(x - 4, 10, z + 10.2, 12, 11, 0.6, '#111111');
        b.beamM([x + 11, 28, z], [x + 18, 54, z], 1.5, '#999999');
        self.radioPos = [x + 8, 18, z + 10.5];
        break;
      case 'log':
        var la = p.a || 0;
        b.beamM([x - Math.cos(la) * 36, 10, z - Math.sin(la) * 36], [x + Math.cos(la) * 36, 10, z + Math.sin(la) * 36], 20, '#3e2c1e', 0, 9);
        break;
      case 'rock': b.sphereM(M.trs(x, 2, z, x, 24, 15, 19), '#5a5b5c', 0, 7); break;
      case 'crate':
        b.box(x, 0, z, 34, 34, 34, '#7a5a38');
        b.beamM([x - 16, 1, z + 17.3], [x + 16, 33, z + 17.3], 3, '#4a3420'); b.box(x, 0, z, 35, 3, 35, '#4a3420'); b.box(x, 31, z, 35, 3, 35, '#4a3420');
        break;
      case 'tire': b.beamM([x - 6, 15, z], [x + 6, 15, z], 30, '#0d0d0d', 0, 12); b.beamM([x - 6.5, 15, z], [x + 6.5, 15, z], 13, '#3a3a3a', 0, 8); break;
      case 'cardoor':
        b.boxM(M.mul(M.trs(x, 0, z, 0.1, 60, 34, 6), M.rotZ(0.05)), '#5a3e3a');
        b.box(x - 2, 18, z + 3.2, 40, 13, 0.8, '#141a20');
        break;
      case 'bus':
        var bx = x, bz = z;
        b.box(bx, 8, bz, 280, 64, 90, '#c99a2a');
        b.box(bx, 72, bz, 276, 6, 86, '#a8801f');
        b.box(bx, 40, bz, 282, 4, 92, '#1a1a1a'); b.box(bx, 56, bz, 282, 3, 92, '#1a1a1a');
        for (i2 = 0; i2 < 8; i2++) { b.box(bx - 118 + i2 * 31, 44, bz + 45.4, 24, 24, 1, '#0c1014'); b.box(bx - 118 + i2 * 31, 44, bz - 45.4, 24, 24, 1, '#0c1014'); }
        b.box(bx + 140.5, 40, bz, 1, 30, 76, '#0c1014');
        b.box(bx - 130, 16, bz + 45.6, 46, 14, 1, '#6e3214'); b.box(bx + 70, 18, bz - 45.6, 40, 12, 1, '#6e3214');
        [bx - 90, bx + 85].forEach(function (wx, k2) { b.beamM([wx, 16, bz - 47], [wx, 16, bz + 47], 34, '#0d0d0d', 0, 12); b.beamM([wx, 16, bz - 48], [wx, 16, bz + 48], 14, '#3a3a3a', 0, 8); });
        break;
      case 'pumps':
        b.box(x, 0, z, 100, 6, 24, '#55524e');
        [-30, 30].forEach(function (o) { b.box(x + o, 6, z, 24, 50, 22, '#7a2a22'); b.box(x + o, 40, z + 11.2, 16, 10, 0.8, '#d9d2c2'); b.box(x + o, 41, z + 11.8, 12, 5, 0.6, '#222222'); b.beamM([x + o + 12, 30, z + 6], [x + o + 16, 8, z + 12], 2, '#111111'); });
        b.box(x, 70, z, 140, 5, 60, '#a49e90'); b.box(x, 66, z, 142, 4, 62, '#7a2a22'); b.box(x - 60, 6, z, 6, 64, 6, '#888888'); b.box(x + 60, 6, z, 6, 64, 6, '#888888');
        break;
      case 'bush':
        [[0, 12, 0, 18], [-11, 9, 3, 13], [11, 9, -2, 14], [2, 21, -1, 13], [-3, 10, -10, 12]].forEach(function (q, k2) {
          b.sphere(x + q[0], q[1], z + q[2], q[3], ['#1e3a1e', '#2a4c26', '#356030'][k2 % 3], 6, 8, 0.85);
        });
        break;
    }
  });

  /* ---------- Upload ---------- */
  this.list = [];
  Object.keys(this.chunks).forEach(function (k) { var m = self.chunks[k].build(); if (m) self.list.push(m); });
  this.chunks = null;
};
