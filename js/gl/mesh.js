/* Hollow Pines - builds 3D shapes from simple parts (boxes, cylinders, cones, spheres).
 * Colors are [r, g, b] from 0 to 1. "mat" is the material number (see glcore.js). */
var HP = (window.HP = window.HP || {});

HP.MeshBuilder = function () {
  this.v = [];
  this.min = [1e9, 1e9, 1e9]; this.max = [-1e9, -1e9, -1e9];
};

(function () {
  var M = HP.m4;
  function hex(c) {
    if (typeof c !== 'string') return c;
    var n = parseInt(c.slice(1), 16);
    return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
  }
  HP.hex = hex;

  /* Normal matrix = inverse transpose of the 3x3 part (correct for stretched shapes). */
  function nmat(m) {
    var a = m[0], b = m[1], c = m[2], d = m[4], e = m[5], f = m[6], g = m[8], h = m[9], i = m[10];
    var A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g;
    var det = a * A + b * B + c * C || 1;
    return [A / det, B / det, C / det, -(b * i - c * h) / det, (a * i - c * g) / det, -(a * h - b * g) / det,
      (b * f - c * e) / det, -(a * f - c * d) / det, (a * e - b * d) / det];
  }
  function tn(n, x, y, z) {
    var a = n[0] * x + n[1] * y + n[2] * z, b = n[3] * x + n[4] * y + n[5] * z, c = n[6] * x + n[7] * y + n[8] * z;
    var l = Math.hypot(a, b, c) || 1; return [a / l, b / l, c / l];
  }

  var P = HP.MeshBuilder.prototype;

  P.vert = function (p, n, col, mat) {
    this.v.push(p[0], p[1], p[2], n[0], n[1], n[2], col[0], col[1], col[2], mat || 0);
    for (var k = 0; k < 3; k++) { if (p[k] < this.min[k]) this.min[k] = p[k]; if (p[k] > this.max[k]) this.max[k] = p[k]; }
  };
  /* One flat triangle (points in world space). */
  P.tri = function (a, b, c, col, mat) {
    col = hex(col);
    var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1;
    var n = [nx / l, ny / l, nz / l];
    this.vert(a, n, col, mat); this.vert(b, n, col, mat); this.vert(c, n, col, mat);
  };
  P.quad = function (a, b, c, d, col, mat) { this.tri(a, b, c, col, mat); this.tri(a, c, d, col, mat); };

  /* Unit box: x and z from -0.5 to 0.5, y from 0 to 1, placed by matrix m. */
  var BOX = [
    [[0.5, 0, -0.5], [0.5, 1, -0.5], [0.5, 1, 0.5], [0.5, 0, 0.5], [1, 0, 0]],
    [[-0.5, 0, 0.5], [-0.5, 1, 0.5], [-0.5, 1, -0.5], [-0.5, 0, -0.5], [-1, 0, 0]],
    [[-0.5, 1, -0.5], [-0.5, 1, 0.5], [0.5, 1, 0.5], [0.5, 1, -0.5], [0, 1, 0]],
    [[-0.5, 0, 0.5], [-0.5, 0, -0.5], [0.5, 0, -0.5], [0.5, 0, 0.5], [0, -1, 0]],
    [[0.5, 0, 0.5], [0.5, 1, 0.5], [-0.5, 1, 0.5], [-0.5, 0, 0.5], [0, 0, 1]],
    [[-0.5, 0, -0.5], [-0.5, 1, -0.5], [0.5, 1, -0.5], [0.5, 0, -0.5], [0, 0, -1]]
  ];
  P.boxM = function (m, col, mat, noBottom) {
    col = hex(col);
    var nm = nmat(m), self = this;
    BOX.forEach(function (f, fi) {
      if (noBottom && fi === 3) return;
      var n = tn(nm, f[4][0], f[4][1], f[4][2]);
      var q = [0, 1, 2, 3].map(function (i) { return M.point(m, f[i][0], f[i][1], f[i][2]); });
      /* a little darker at the bottom of side faces: soft "ambient occlusion" */
      var dark = [col[0] * 0.78, col[1] * 0.78, col[2] * 0.78];
      var cb = f[4][1] === 0 ? dark : col, ct = col;
      var c = [cb, ct, ct, cb];
      if (f[4][1] !== 0) c = [col, col, col, col];
      [[0, 1, 2], [0, 2, 3]].forEach(function (t) {
        t.forEach(function (i) { self.vert(q[i], n, c[i], mat); });
      });
    });
  };
  /* Box with its bottom center at (x, y, z), size w (x) h (y) d (z), turned by ry. */
  P.box = function (x, y, z, w, h, d, col, mat, ry) { this.boxM(M.trs(x, y, z, ry || 0, w, h, d), col, mat); };

  /* Unit cylinder or cone: radius 1, y from 0 to 1. top = radius at the top (0 = cone). */
  P.cylM = function (m, col, mat, segs, top, caps) {
    col = hex(col); segs = segs || 10; top = top === undefined ? 1 : top;
    var nm = nmat(m), slope = (1 - top), self = this;
    var dark = [col[0] * 0.8, col[1] * 0.8, col[2] * 0.8];
    for (var i = 0; i < segs; i++) {
      var a0 = i / segs * Math.PI * 2, a1 = (i + 1) / segs * Math.PI * 2;
      var c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      var b0 = M.point(m, c0, 0, s0), b1 = M.point(m, c1, 0, s1), t0 = M.point(m, c0 * top, 1, s0 * top), t1 = M.point(m, c1 * top, 1, s1 * top);
      var n0 = tn(nm, c0, slope, s0), n1 = tn(nm, c1, slope, s1);
      self.vert(b0, n0, dark, mat); self.vert(t0, n0, col, mat); self.vert(t1, n1, col, mat);
      self.vert(b0, n0, dark, mat); self.vert(t1, n1, col, mat); self.vert(b1, n1, dark, mat);
      if (caps !== false && top > 0) { var tc = M.point(m, 0, 1, 0), nu = tn(nm, 0, 1, 0); self.vert(tc, nu, col, mat); self.vert(t1, nu, col, mat); self.vert(t0, nu, col, mat); }
      if (caps === 'both') { var bc = M.point(m, 0, 0, 0), nd = tn(nm, 0, -1, 0); self.vert(bc, nd, dark, mat); self.vert(b0, nd, dark, mat); self.vert(b1, nd, dark, mat); }
    }
  };
  P.cyl = function (x, y, z, r, h, col, mat, segs, top) { this.cylM(M.trs(x, y, z, 0, r, h, r), col, mat, segs, top); };

  /* Unit sphere, radius 1, center at 0. Smooth normals. */
  P.sphereM = function (m, col, mat, segs) {
    col = hex(col); segs = segs || 10;
    var rings = Math.max(4, Math.floor(segs / 2)), nm = nmat(m), self = this;
    function pt(i, j) {
      var th = j / rings * Math.PI, ph = i / segs * Math.PI * 2;
      return [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)];
    }
    for (var j = 0; j < rings; j++) for (var i = 0; i < segs; i++) {
      var a = pt(i, j), b = pt(i + 1, j), c = pt(i + 1, j + 1), d = pt(i, j + 1);
      [[a, b, c], [a, c, d]].forEach(function (t) {
        t.forEach(function (q) {
          var shade = 0.82 + 0.18 * (q[1] * 0.5 + 0.5);
          self.vert(M.point(m, q[0], q[1], q[2]), tn(nm, q[0], q[1], q[2]), [col[0] * shade, col[1] * shade, col[2] * shade], mat);
        });
      });
    }
  };
  P.sphere = function (x, y, z, r, col, mat, segs, sy) { this.sphereM(M.trs(x, y, z, 0, r, r * (sy || 1), r), col, mat, segs); };

  /* A box from point a to point b (a beam, log, arm...), thickness t. */
  P.beamM = function (a, b, t, col, mat, round) {
    var dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz) || 1;
    var u = [dx / L, dy / L, dz / L];
    var ref = Math.abs(u[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    var w = [u[1] * ref[2] - u[2] * ref[1], u[2] * ref[0] - u[0] * ref[2], u[0] * ref[1] - u[1] * ref[0]];
    var wl = Math.hypot(w[0], w[1], w[2]); w = [w[0] / wl, w[1] / wl, w[2] / wl];
    var v = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]];
    /* local y = along the beam, local x = w, local z = v */
    var m = new Float32Array([w[0] * t, w[1] * t, w[2] * t, 0, dx, dy, dz, 0, v[0] * t, v[1] * t, v[2] * t, 0, a[0], a[1], a[2], 1]);
    if (round) this.cylM(new Float32Array([w[0] * t / 2, w[1] * t / 2, w[2] * t / 2, 0, dx, dy, dz, 0, v[0] * t / 2, v[1] * t / 2, v[2] * t / 2, 0, a[0], a[1], a[2], 1]), col, mat, round, 1, 'both');
    else this.boxM(m, col, mat);
  };

  /* Pitched roof over a rectangle, ridge along x. eave = height of the low edges. */
  P.roof = function (x, z, w, d, eave, rise, ov, col, mat) {
    col = hex(col);
    var x0 = x - ov, x1 = x + w + ov, z0 = z - ov, z1 = z + d + ov, zm = z + d / 2, top = eave + rise, th = 5;
    var dark = [col[0] * 0.85, col[1] * 0.85, col[2] * 0.85];
    /* two slopes, with a little thickness */
    this.quad([x0, eave, z0], [x0, top, zm], [x1, top, zm], [x1, eave, z0], dark, mat);
    this.quad([x0, eave, z1], [x1, eave, z1], [x1, top, zm], [x0, top, zm], col, mat);
    this.quad([x0, eave - th, z0], [x1, eave - th, z0], [x1, top - th, zm], [x0, top - th, zm], dark, mat);
    this.quad([x0, eave - th, z1], [x0, top - th, zm], [x1, top - th, zm], [x1, eave - th, z1], dark, mat);
    this.quad([x0, eave - th, z0], [x0, eave, z0], [x1, eave, z0], [x1, eave - th, z0], dark, mat);
    this.quad([x0, eave - th, z1], [x1, eave - th, z1], [x1, eave, z1], [x0, eave, z1], dark, mat);
    /* gable ends (wall color triangles) */
    var gc = HP.hex('#5a4030');
    this.tri([x + 0.5, eave, z], [x + 0.5, eave, z + d], [x + 0.5, top - 3, zm], gc, mat);
    this.tri([x + w - 0.5, eave, z], [x + w - 0.5, top - 3, zm], [x + w - 0.5, eave, z + d], gc, mat);
    /* ridge beam */
    this.box(x0 + (x1 - x0) / 2, top - 2, zm, x1 - x0, 6, 8, '#2a201a', mat);
  };

  P.build = function () {
    if (!this.v.length) return null;
    return HP.gl.mesh(new Float32Array(this.v), { min: this.min.slice(), max: this.max.slice() });
  };
})();
