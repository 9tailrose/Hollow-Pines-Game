/* Hollow Pines - small helper functions used by every other file. */
var HP = (window.HP = window.HP || {});

HP.util = {
  clamp: function (v, a, b) { return v < a ? a : v > b ? b : v; },
  lerp: function (a, b, t) { return a + (b - a) * t; },
  dist: function (ax, ay, bx, by) { var dx = ax - bx, dy = ay - by; return Math.sqrt(dx * dx + dy * dy); },
  angleDiff: function (a, b) {
    var d = b - a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  },
  /* Seeded random numbers, so the forest looks the same every time. */
  rng: function (seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6d2b79f5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  },
  pointInRect: function (x, y, r) { return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; },
  circleRect: function (cx, cy, cr, r) {
    var nx = HP.util.clamp(cx, r.x, r.x + r.w), ny = HP.util.clamp(cy, r.y, r.y + r.h);
    var dx = cx - nx, dy = cy - ny;
    return dx * dx + dy * dy < cr * cr;
  },
  inEllipse: function (x, y, e, pad) {
    var rx = e.rx + (pad || 0), ry = e.ry + (pad || 0);
    var dx = (x - e.x) / rx, dy = (y - e.y) / ry;
    return dx * dx + dy * dy < 1;
  },
  distToSegment: function (px, py, ax, ay, bx, by) {
    var dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
    var t = l ? HP.util.clamp(((px - ax) * dx + (py - ay) * dy) / l, 0, 1) : 0;
    return HP.util.dist(px, py, ax + dx * t, ay + dy * t);
  },
  /* "17:30" -> minutes after 17:00 (the start of each day in the game). */
  clockToMinutes: function (str) {
    var p = str.split(':'), m = parseInt(p[0], 10) * 60 + parseInt(p[1], 10);
    var start = 17 * 60;
    return (m - start + 1440) % 1440;
  },
  minutesToClock: function (min) {
    var m = Math.floor(17 * 60 + min) % 1440;
    var h = Math.floor(m / 60), mm = m % 60;
    return (h < 10 ? '0' : '') + h + ':' + (mm < 10 ? '0' : '') + mm;
  },
  roundRect: function (ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
};
