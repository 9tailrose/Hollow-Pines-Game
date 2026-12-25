/* Hollow Pines - builds the world (walls, doors, trees, things to use) from a night's map data.
 * Also contains the path finder the creature uses to walk around walls. */
var HP = (window.HP = window.HP || {});

HP.WALL = 12;

HP.World = function (night) {
  var U = HP.util, m = night.map, T = HP.WALL, self = this;
  this.night = night;
  this.w = m.width; this.h = m.height;
  this.lake = m.lake; this.dock = m.dock;
  this.paths = m.paths; this.clearings = m.clearings;
  this.solids = [];        // rectangles that block movement
  this.circles = [];       // circles that block movement
  this.buildings = [];
  this.furniture = [];
  this.props = [];
  this.junk = m.junk;
  this.trees = [];
  this.inter = [];         // things the player can use

  function solid(x, y, w, h, kind) { var r = { x: x, y: y, w: w, h: h, kind: kind || 'wall' }; self.solids.push(r); return r; }
  function addInter(o) { o.r = o.r || 48; o.done = false; self.inter.push(o); return o; }

  /* ---- Buildings: walls with a gap for the door ---- */
  m.buildings.forEach(function (bd) {
    var b = Object.assign({}, bd);
    b.inner = { x: b.x + T, y: b.y + T, w: b.w - T * 2, h: b.h - T * 2 };
    var d = b.door, dw = d.w, door = { building: b, locked: false, boarded: !!b.boarded, open: !!d.open, side: d.side };
    var sides = { n: [b.x, b.y, b.w, T], s: [b.x, b.y + b.h - T, b.w, T], w: [b.x, b.y, T, b.h], e: [b.x + b.w - T, b.y, T, b.h] };
    Object.keys(sides).forEach(function (s) {
      var r = sides[s];
      if (s !== d.side) { solid(r[0], r[1], r[2], r[3]); return; }
      if (s === 'n' || s === 's') {
        var cx = b.x + b.w * d.at;
        solid(r[0], r[1], cx - dw / 2 - r[0], T);
        solid(cx + dw / 2, r[1], r[0] + r[2] - (cx + dw / 2), T);
        door.x = cx - dw / 2; door.y = r[1]; door.w = dw; door.h = T;
        var dir = s === 's' ? 1 : -1;
        door.cx = cx; door.cy = r[1] + T / 2;
        door.outside = { x: cx, y: door.cy + dir * 34 };
        door.inside = { x: cx, y: door.cy - dir * 40 };
      } else {
        var cy = b.y + b.h * d.at;
        solid(r[0], r[1], T, cy - dw / 2 - r[1]);
        solid(r[0], cy + dw / 2, T, r[1] + r[3] - (cy + dw / 2));
        door.x = r[0]; door.y = cy - dw / 2; door.w = T; door.h = dw;
        var dx = s === 'e' ? 1 : -1;
        door.cx = r[0] + T / 2; door.cy = cy;
        door.outside = { x: door.cx + dx * 34, y: cy };
        door.inside = { x: door.cx - dx * 40, y: cy };
      }
    });
    if (door.boarded) {
      solid(door.x, door.y, door.w, door.h, 'boards');
      addInter({ kind: 'read', key: 'boarded', x: door.outside.x, y: door.outside.y - (d.side === 's' ? 14 : 0), label: 'Try the door' });
    } else if (b.lockable) {
      addInter({ kind: 'door', door: door, x: door.cx, y: door.cy, r: 56 });
    } else if (d.lock) {
      /* Locked with a key or a code: shut until the player opens it. */
      door.locked = true; door.lock = d.lock;
      addInter({ kind: 'lockdoor', door: door, x: door.outside.x, y: door.outside.y - 6, r: 50 });
    }
    b.door = door;
    b.spots = {};
    (b.furniture || []).forEach(function (f) {
      var wf = { kind: f.kind, x: b.x + f.x, y: b.y + f.y, w: f.w, h: f.h, building: b };
      if (f.use) wf.use = { x: b.x + f.use.x, y: b.y + f.use.y };
      self.furniture.push(wf);
      if (!f.walk) solid(wf.x, wf.y, wf.w, wf.h, 'furniture');
      if (f.kind === 'bed' || f.kind === 'closet') {
        b.spots[f.kind] = wf;
        addInter({ kind: 'hide', spot: f.kind, furn: wf, building: b, x: wf.use.x, y: wf.use.y, r: 44 });
      }
      if (f.kind === 'bench') addInter({ kind: 'workbench', x: wf.x + wf.w / 2, y: wf.y - 22, r: 54 });
      if (f.kind === 'boat') addInter({ kind: 'read', key: 'boat', x: wf.x + wf.w / 2, y: wf.y + wf.h + 20, r: 50, label: 'Look at the boat' });
    });
    self.buildings.push(b);
  });

  /* ---- Junk walls ---- */
  m.junk.forEach(function (j) { solid(j.x, j.y, j.w, j.h, 'junk'); });

  /* ---- Props ---- */
  m.props.forEach(function (p) {
    var q = Object.assign({}, p);
    switch (p.kind) {
      case 'campfire': self.circles.push({ x: p.x, y: p.y, r: 22 }); break;
      case 'well': self.circles.push({ x: p.x, y: p.y, r: 30 }); addInter({ kind: 'water', x: p.x, y: p.y, r: 62 }); break;
      case 'jobboard': solid(p.x - 36, p.y - 6, 72, 12, 'prop'); addInter({ kind: 'read', key: 'jobboard', x: p.x, y: p.y + 18, label: 'Read the job board' }); break;
      case 'tally': solid(p.x - 5, p.y - 40, 10, 80, 'prop'); addInter({ kind: 'read', key: 'tally', x: p.x - 16, y: p.y, label: 'Look at the marks' }); break;
      case 'tower': solid(p.x, p.y, p.w, p.h, 'prop'); break;
      case 'towersign': addInter({ kind: 'read', key: 'towersign', x: p.x, y: p.y, label: 'Read the sign' }); break;
      case 'radio': solid(p.x - 15, p.y - 10, 30, 20, 'prop'); addInter({ kind: 'radio', x: p.x, y: p.y + 10, r: 50 }); break;
      case 'log':
        var a = p.a || 0;
        for (var i = -1; i <= 1; i++) self.circles.push({ x: p.x + Math.cos(a) * i * 22, y: p.y + Math.sin(a) * i * 22, r: 11 });
        break;
      case 'rock': self.circles.push({ x: p.x, y: p.y, r: 20 }); break;
      case 'crate': solid(p.x - 17, p.y - 17, 34, 34, 'prop'); break;
      case 'tire': self.circles.push({ x: p.x, y: p.y, r: 14 }); break;
      case 'cardoor': solid(p.x - 30, p.y - 10, 60, 20, 'prop'); break;
      case 'bus':
        solid(p.x - 140, p.y - 45, 280, 90, 'prop');
        addInter({ kind: 'read', key: 'bus', x: p.x + 160, y: p.y + 10, r: 46, label: 'Look at the bus' });
        break;
      case 'pumps': solid(p.x - 50, p.y - 12, 100, 24, 'prop'); break;
      case 'signpost': self.circles.push({ x: p.x, y: p.y, r: 6 }); break;
      case 'bush':
        q.picks = 2;
        self.circles.push({ x: p.x, y: p.y, r: 16 });
        addInter({ kind: 'bush', bush: q, x: p.x, y: p.y + 4, r: 50 });
        break;
    }
    self.props.push(q);
  });

  /* ---- Lake water (bad water) ---- */
  addInter({ kind: 'lake', x: m.dock.x + m.dock.w - 10, y: m.dock.y + m.dock.h / 2, r: 50 });

  /* ---- Notes and items ---- */
  night.notes.forEach(function (n) { if (!n.hidden) addInter({ kind: 'note', note: n, x: n.x, y: n.y, r: 42 }); });
  (night.stashes || []).forEach(function (st) { addInter({ kind: 'stash', stash: st, x: st.x, y: st.y, r: 44 }); });
  night.items.forEach(function (it) { addInter({ kind: it.kind, item: it, x: it.x, y: it.y, r: 42 }); });

  /* ---- Trees (seeded, so they are the same every time) ---- */
  var rnd = U.rng(m.seed || 1);
  function blockedForTree(x, y) {
    var i;
    for (i = 0; i < m.clearings.length; i++) { var c = m.clearings[i]; if (U.dist(x, y, c.x, c.y) < c.r + 30) return true; }
    for (i = 0; i < self.buildings.length; i++) { var b = self.buildings[i]; if (U.circleRect(x, y, 70, b)) return true; }
    if (U.inEllipse(x, y, m.lake, 60)) return true;
    if (U.circleRect(x, y, 50, m.dock)) return true;
    for (i = 0; i < m.paths.length; i++) {
      var pts = m.paths[i].pts;
      for (var k = 0; k < pts.length - 1; k++) if (U.distToSegment(x, y, pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1]) < m.paths[i].w / 2 + 34) return true;
    }
    for (i = 0; i < m.props.length; i++) {
      var p = m.props[i];
      if (p.w) { if (U.circleRect(x, y, 50, p)) return true; }
      else if (U.dist(x, y, p.x, p.y) < 70) return true;
    }
    for (i = 0; i < m.junk.length; i++) if (U.circleRect(x, y, 34, m.junk[i])) return true;
    return false;
  }
  for (var gy = 30; gy < this.h; gy += 58) {
    for (var gx = 30; gx < this.w; gx += 58) {
      var tx = gx + (rnd() - 0.5) * 46, ty = gy + (rnd() - 0.5) * 46;
      var inCamp = tx > 1170 && tx < 3050 && ty > 780 && ty < 2350;
      if (rnd() > (inCamp ? 0.3 : 0.82)) continue;
      if (blockedForTree(tx, ty)) continue;
      var tr = { x: tx, y: ty, r: 34 + rnd() * 26, s: Math.floor(rnd() * 5), rot: rnd() * Math.PI * 2 };
      this.trees.push(tr);
      this.circles.push({ x: tx, y: ty, r: 11, tree: true });
    }
  }

  this.buildGrid();
};

HP.World.prototype = {
  /* Is a circle at x,y with radius r blocked? */
  isBlocked: function (x, y, r, ignoreDoors) {
    var U = HP.util, i;
    if (x < r + 20 || y < r + 20 || x > this.w - r - 20 || y > this.h - r - 20) return true;
    for (i = 0; i < this.solids.length; i++) if (U.circleRect(x, y, r, this.solids[i])) return true;
    for (i = 0; i < this.circles.length; i++) {
      var c = this.circles[i], rr = c.r + r;
      var dx = x - c.x, dy = y - c.y;
      if (dx * dx + dy * dy < rr * rr) return true;
    }
    if (U.inEllipse(x, y, this.lake, r * 0.6 - 10) && !U.pointInRect(x, y, this.dock)) return true;
    if (!ignoreDoors) {
      for (i = 0; i < this.buildings.length; i++) {
        var d = this.buildings[i].door;
        if (d.locked && U.circleRect(x, y, r, d)) return true;
      }
    }
    return false;
  },

  buildingAt: function (x, y) {
    for (var i = 0; i < this.buildings.length; i++) {
      if (HP.util.pointInRect(x, y, this.buildings[i].inner)) return this.buildings[i];
    }
    return null;
  },

  surfaceAt: function (x, y) {
    if (this.buildingAt(x, y) || HP.util.pointInRect(x, y, this.dock)) return 'wood';
    return 'grass';
  },

  /* A grid of 20 px cells. 1 = the creature cannot walk there. */
  buildGrid: function () {
    var cell = 20, W = Math.ceil(this.w / cell), H = Math.ceil(this.h / cell);
    var g = new Uint8Array(W * H), U = HP.util, self = this, pad = 6;
    function markRect(r) {
      var x0 = Math.max(0, Math.floor((r.x - pad) / cell)), x1 = Math.min(W - 1, Math.floor((r.x + r.w + pad) / cell));
      var y0 = Math.max(0, Math.floor((r.y - pad) / cell)), y1 = Math.min(H - 1, Math.floor((r.y + r.h + pad) / cell));
      for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) g[y * W + x] = 1;
    }
    this.solids.forEach(markRect);
    this.circles.forEach(function (c) {
      var rr = c.r + pad + 8;
      var x0 = Math.max(0, Math.floor((c.x - rr) / cell)), x1 = Math.min(W - 1, Math.floor((c.x + rr) / cell));
      var y0 = Math.max(0, Math.floor((c.y - rr) / cell)), y1 = Math.min(H - 1, Math.floor((c.y + rr) / cell));
      for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) {
        if (U.dist((x + 0.5) * cell, (y + 0.5) * cell, c.x, c.y) < rr) g[y * W + x] = 1;
      }
    });
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var px = (x + 0.5) * cell, py = (y + 0.5) * cell;
      if (U.inEllipse(px, py, self.lake, 14) && !U.pointInRect(px, py, self.dock)) g[y * W + x] = 1;
      if (x < 2 || y < 2 || x > W - 3 || y > H - 3) g[y * W + x] = 1;
    }
    this.grid = { cell: cell, w: W, h: H, b: g };
  }
};

/* ---------- A* path finder on the grid ---------- */
HP.path = {
  free: function (grid, x, y) { return x >= 0 && y >= 0 && x < grid.w && y < grid.h && !grid.b[y * grid.w + x]; },
  nearestFree: function (grid, cx, cy) {
    if (this.free(grid, cx, cy)) return [cx, cy];
    for (var r = 1; r < 12; r++) {
      for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
        if (this.free(grid, cx + dx, cy + dy)) return [cx + dx, cy + dy];
      }
    }
    return null;
  },
  lineFree: function (grid, ax, ay, bx, by) {
    var d = HP.util.dist(ax, ay, bx, by), steps = Math.ceil(d / (grid.cell * 0.4));
    for (var i = 1; i < steps; i++) {
      var t = i / steps;
      var cx = Math.floor((ax + (bx - ax) * t) / grid.cell), cy = Math.floor((ay + (by - ay) * t) / grid.cell);
      if (!this.free(grid, cx, cy)) return false;
    }
    return true;
  },
  find: function (grid, sx, sy, tx, ty) {
    var c = grid.cell, W = grid.w, H = grid.h;
    var s = this.nearestFree(grid, Math.floor(sx / c), Math.floor(sy / c));
    var t = this.nearestFree(grid, Math.floor(tx / c), Math.floor(ty / c));
    if (!s || !t) return [];
    var N = W * H, start = s[1] * W + s[0], goal = t[1] * W + t[0];
    var gS = new Float32Array(N).fill(1e9), came = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
    var heap = [], hf = [];
    function push(i, f) {
      heap.push(i); hf.push(f);
      var k = heap.length - 1;
      while (k > 0) {
        var p = (k - 1) >> 1;
        if (hf[p] <= hf[k]) break;
        var ti = heap[p]; heap[p] = heap[k]; heap[k] = ti;
        var tf = hf[p]; hf[p] = hf[k]; hf[k] = tf; k = p;
      }
    }
    function pop() {
      var top = heap[0], li = heap.pop(), lf = hf.pop();
      if (heap.length) {
        heap[0] = li; hf[0] = lf;
        var k = 0, n = heap.length;
        for (;;) {
          var l = k * 2 + 1, r = l + 1, m = k;
          if (l < n && hf[l] < hf[m]) m = l;
          if (r < n && hf[r] < hf[m]) m = r;
          if (m === k) break;
          var ti = heap[m]; heap[m] = heap[k]; heap[k] = ti;
          var tf = hf[m]; hf[m] = hf[k]; hf[k] = tf; k = m;
        }
      }
      return top;
    }
    function hcost(i) { var x = i % W, y = (i / W) | 0, dx = Math.abs(x - t[0]), dy = Math.abs(y - t[1]); return (dx + dy) + (1.414 - 2) * Math.min(dx, dy); }
    gS[start] = 0; push(start, hcost(start));
    var dirs = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
    var found = false, iter = 0;
    while (heap.length && iter++ < 40000) {
      var cur = pop();
      if (cur === goal) { found = true; break; }
      if (closed[cur]) continue;
      closed[cur] = 1;
      var cx = cur % W, cy = (cur / W) | 0;
      for (var k = 0; k < 8; k++) {
        var nx = cx + dirs[k][0], ny = cy + dirs[k][1];
        if (!this.free(grid, nx, ny)) continue;
        if (dirs[k][0] && dirs[k][1] && (!this.free(grid, cx + dirs[k][0], cy) || !this.free(grid, cx, cy + dirs[k][1]))) continue;
        var ni = ny * W + nx, ng = gS[cur] + dirs[k][2];
        if (ng < gS[ni]) { gS[ni] = ng; came[ni] = cur; push(ni, ng + hcost(ni)); }
      }
    }
    if (!found) return [];
    var pts = [], i = goal;
    while (i !== -1) { pts.push({ x: (i % W + 0.5) * c, y: (((i / W) | 0) + 0.5) * c }); i = came[i]; }
    pts.reverse();
    if (this.free(grid, Math.floor(tx / c), Math.floor(ty / c))) pts[pts.length - 1] = { x: tx, y: ty };
    /* Make the path smoother: skip points we can see past. */
    var out = [pts[0]], a = 0;
    while (a < pts.length - 1) {
      var b = pts.length - 1;
      while (b > a + 1 && !this.lineFree(grid, pts[a].x, pts[a].y, pts[b].x, pts[b].y)) b--;
      out.push(pts[b]); a = b;
    }
    out.shift();
    return out;
  }
};
