/* Hollow Pines - draws the world: ground, buildings, props, trees, light, fog. */
var HP = (window.HP = window.HP || {});

HP.render = (function () {
  var R = { light: null, lctx: null };
  var TX = HP.textures, U = HP.util;

  R.resize = function (pw, ph) {
    if (!R.light) { R.light = document.createElement('canvas'); R.lctx = R.light.getContext('2d'); }
    R.light.width = pw; R.light.height = ph;
  };

  function inView(v, x, y, pad) { return x > v.x - pad && x < v.x + v.w + pad && y > v.y - pad && y < v.y + v.h + pad; }

  /* ---------- Ground ---------- */
  function drawGround(ctx, w, v, t) {
    ctx.fillStyle = TX.patterns.grass;
    ctx.fillRect(v.x, v.y, v.w, v.h);
    /* clearings and paths */
    ctx.fillStyle = 'rgba(50,42,30,0.35)';
    w.clearings.forEach(function (c) { ctx.beginPath(); ctx.arc(c.x, c.y, c.r + 18, 0, 7); ctx.fill(); });
    ctx.fillStyle = TX.patterns.dirt;
    w.clearings.forEach(function (c) { ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, 7); ctx.fill(); });
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    w.paths.forEach(function (p) {
      ctx.beginPath();
      p.pts.forEach(function (q, i) { if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); });
      if (p.style === 'road') {
        /* old asphalt road: gravel edge, dark top, faded yellow line */
        ctx.strokeStyle = 'rgba(60,55,45,0.8)'; ctx.lineWidth = p.w + 22; ctx.stroke();
        ctx.strokeStyle = TX.patterns.asphalt; ctx.lineWidth = p.w; ctx.stroke();
        ctx.setLineDash([34, 30]); ctx.strokeStyle = 'rgba(200,170,70,0.45)'; ctx.lineWidth = 4; ctx.stroke(); ctx.setLineDash([]);
        return;
      }
      ctx.strokeStyle = 'rgba(50,42,30,0.35)'; ctx.lineWidth = p.w + 16; ctx.stroke();
      ctx.strokeStyle = TX.patterns.dirt; ctx.lineWidth = p.w; ctx.stroke();
    });
    /* lake */
    var L = w.lake;
    ctx.fillStyle = TX.patterns.sand;
    ctx.beginPath(); ctx.ellipse(L.x, L.y, L.rx + 30, L.ry + 30, 0, 0, 7); ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.ellipse(L.x, L.y, L.rx, L.ry, 0, 0, 7); ctx.clip();
    var off = (t * 6) % 128;
    ctx.translate(off, off * 0.3);
    ctx.fillStyle = TX.patterns.water;
    ctx.fillRect(L.x - L.rx - 140, L.y - L.ry - 140, L.rx * 2 + 280, L.ry * 2 + 280);
    ctx.restore();
    ctx.save();
    ctx.beginPath(); ctx.ellipse(L.x, L.y, L.rx, L.ry, 0, 0, 7); ctx.clip();
    for (var i = 0; i < 14; i++) {
      var px = L.x - L.rx + ((i * 137 + t * 9) % (L.rx * 2)), py = L.y - L.ry * 0.8 + (i * 61 % (L.ry * 1.6));
      ctx.strokeStyle = 'rgba(170,200,230,' + (0.08 + 0.06 * Math.sin(t + i)) + ')';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(px + 15, py - 3, px + 30, py); ctx.stroke();
    }
    var deep = ctx.createRadialGradient(L.x, L.y, 20, L.x, L.y, L.rx);
    deep.addColorStop(0, 'rgba(0,8,15,0.5)'); deep.addColorStop(1, 'rgba(0,8,15,0)');
    ctx.fillStyle = deep; ctx.fillRect(L.x - L.rx, L.y - L.ry, L.rx * 2, L.ry * 2);
    ctx.restore();
    ctx.strokeStyle = 'rgba(20,30,30,0.6)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(L.x, L.y, L.rx, L.ry, 0, 0, 7); ctx.stroke();
    /* dock */
    var D = w.dock;
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(D.x + 6, D.y + 8, D.w, D.h);
    ctx.save(); ctx.translate(D.x, D.y);
    ctx.fillStyle = TX.patterns.boards; ctx.fillRect(0, 0, D.w, D.h);
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    for (var k = 0; k < D.w; k += 18) ctx.fillRect(k, 0, 2, D.h);
    ctx.fillStyle = '#3b2a1c';
    [[4, -4], [D.w - 10, -4], [4, D.h - 2], [D.w - 10, D.h - 2]].forEach(function (q) { ctx.fillRect(q[0], q[1], 7, 7); });
    ctx.restore();
  }

  function drawFurniture(ctx, f, noShadow) {
    var x = f.x, y = f.y, W = f.w, H = f.h;
    if (!noShadow) { ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x + 4, y + 5, W, H); }
    switch (f.kind) {
      case 'bed':
        ctx.fillStyle = '#4a3322'; ctx.fillRect(x, y, W, H);
        ctx.fillStyle = '#7d8590'; ctx.fillRect(x + 4, y + 4, W - 8, H - 8);
        ctx.fillStyle = '#5c4a6a'; ctx.fillRect(x + 4, y + 34, W - 8, H - 38);
        ctx.strokeStyle = 'rgba(0,0,0,0.25)';
        for (var i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x + 6, y + 45 + i * 18); ctx.lineTo(x + W - 6, y + 48 + i * 18); ctx.stroke(); }
        ctx.fillStyle = '#c9c4b8'; U.roundRect(ctx, x + 10, y + 8, W - 20, 20, 6); ctx.fill();
        break;
      case 'closet':
        ctx.fillStyle = '#3d2a1c'; ctx.fillRect(x, y, W, H);
        ctx.fillStyle = '#4e3724'; ctx.fillRect(x + 3, y + 3, W / 2 - 4, H - 6); ctx.fillRect(x + W / 2 + 1, y + 3, W / 2 - 4, H - 6);
        ctx.fillStyle = '#b8a070'; ctx.fillRect(x + W / 2 - 5, y + H - 10, 3, 6); ctx.fillRect(x + W / 2 + 2, y + H - 10, 3, 6);
        break;
      case 'table':
        ctx.fillStyle = '#6a4a30'; U.roundRect(ctx, x, y, W, H, 4); ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.strokeRect(x + 3, y + 3, W - 6, H - 6);
        ctx.fillStyle = '#ddd'; ctx.beginPath(); ctx.arc(x + W * 0.3, y + H * 0.4, 5, 0, 7); ctx.fill();
        break;
      case 'rug':
        ctx.fillStyle = '#6b2f2a'; ctx.fillRect(x, y, W, H);
        ctx.strokeStyle = '#a0704a'; ctx.lineWidth = 2; ctx.strokeRect(x + 6, y + 6, W - 12, H - 12); ctx.lineWidth = 1;
        break;
      case 'counter':
        ctx.fillStyle = '#5b5550'; ctx.fillRect(x, y, W, H);
        ctx.fillStyle = '#77706a'; ctx.fillRect(x + 2, y + 2, W - 4, H - 10);
        ctx.fillStyle = '#3a6070'; ctx.fillRect(x + 20, y + 6, 30, 18);
        ctx.fillStyle = '#887'; ctx.fillRect(x + 120, y + 6, 14, 14); ctx.fillRect(x + 140, y + 8, 10, 12);
        break;
      case 'stove':
        ctx.fillStyle = '#1e1e22'; ctx.fillRect(x, y, W, H);
        ctx.strokeStyle = '#555'; ctx.lineWidth = 2;
        [[0.3, 0.3], [0.7, 0.3], [0.3, 0.72], [0.7, 0.72]].forEach(function (q) { ctx.beginPath(); ctx.arc(x + W * q[0], y + H * q[1], 8, 0, 7); ctx.stroke(); });
        ctx.lineWidth = 1;
        break;
      case 'boat':
        ctx.save(); ctx.translate(x + W / 2, y + H / 2);
        ctx.fillStyle = '#5a4130';
        ctx.beginPath(); ctx.moveTo(-W / 2, -H / 2 + 10); ctx.quadraticCurveTo(W / 2 - 20, -H / 2, W / 2, 0); ctx.quadraticCurveTo(W / 2 - 20, H / 2, -W / 2, H / 2 - 10); ctx.closePath(); ctx.fill();
        ctx.fillStyle = TX.patterns.boards; ctx.globalAlpha = 0.8;
        ctx.beginPath(); ctx.moveTo(-W / 2 + 6, -H / 2 + 16); ctx.quadraticCurveTo(W / 2 - 30, -H / 2 + 8, W / 2 - 12, 0); ctx.quadraticCurveTo(W / 2 - 30, H / 2 - 8, -W / 2 + 6, H / 2 - 16); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#2e2016'; ctx.lineWidth = 4;
        for (var r = -W / 2 + 30; r < W / 2 - 30; r += 28) { ctx.beginPath(); ctx.moveTo(r, -H / 2 + 8); ctx.lineTo(r, H / 2 - 8); ctx.stroke(); }
        ctx.fillStyle = '#6a6f77'; ctx.fillRect(-W / 2 + 10, -12, 46, 24);
        ctx.lineWidth = 1; ctx.restore();
        break;
      case 'bench':
        ctx.fillStyle = '#5e4128'; ctx.fillRect(x, y, W, H);
        ctx.fillStyle = '#999'; ctx.fillRect(x + 14, y + 10, 40, 6);
        ctx.fillStyle = '#7a5530'; ctx.fillRect(x + 54, y + 9, 12, 8);
        ctx.fillStyle = '#888'; ctx.fillRect(x + 90, y + 8, 6, 22); ctx.fillRect(x + 84, y + 8, 18, 6);
        break;
      case 'shelf':
        ctx.fillStyle = '#4b3523'; ctx.fillRect(x, y, W, H);
        ctx.fillStyle = '#8a7a5a'; ctx.fillRect(x + 6, y + 6, 16, 16); ctx.fillStyle = '#5a6a7a'; ctx.fillRect(x + 30, y + 8, 20, 14);
        break;
    }
  }


  /* ---------- Notes and items ---------- */
  function drawInteractable(ctx, it, t) {
    if (it.done) return;
    var x = it.x, y = it.y, pulse = 0.5 + 0.5 * Math.sin(t * 3 + x);
    if (it.kind === 'note') {
      var gl = ctx.createRadialGradient(x, y, 2, x, y, 26);
      gl.addColorStop(0, 'rgba(255,240,200,' + (0.25 + pulse * 0.2) + ')'); gl.addColorStop(1, 'rgba(255,240,200,0)');
      ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(x, y, 26, 0, 7); ctx.fill();
      ctx.save(); ctx.translate(x, y); ctx.rotate((x % 7) / 10 - 0.3);
      ctx.fillStyle = '#e6dcc4'; ctx.fillRect(-8, -10, 16, 20);
      ctx.strokeStyle = 'rgba(60,50,40,0.6)';
      for (var i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-5, -6 + i * 4); ctx.lineTo(5, -6 + i * 4); ctx.stroke(); }
      ctx.restore();
    } else if (it.kind === 'food') {
      ctx.fillStyle = 'rgba(255,230,160,' + (0.12 + pulse * 0.12) + ')'; ctx.beginPath(); ctx.arc(x, y, 18, 0, 7); ctx.fill();
      ctx.fillStyle = '#9aa0a6'; ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fill();
      ctx.fillStyle = '#b33a2a'; ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill();
      ctx.fillStyle = '#ccc'; ctx.beginPath(); ctx.arc(x, y, 2, 0, 7); ctx.fill();
    } else if (it.kind === 'battery') {
      ctx.fillStyle = 'rgba(200,255,180,' + (0.12 + pulse * 0.12) + ')'; ctx.beginPath(); ctx.arc(x, y, 18, 0, 7); ctx.fill();
      ctx.fillStyle = '#2a2a2a'; ctx.fillRect(x - 4, y - 8, 8, 16);
      ctx.fillStyle = '#d4a020'; ctx.fillRect(x - 4, y - 8, 8, 6);
      ctx.fillStyle = '#aaa'; ctx.fillRect(x - 2, y - 10, 4, 2);
    } else if (it.kind === 'stash') {
      /* a soft glow and small sparkles: "something to search here" */
      ctx.fillStyle = 'rgba(255,220,150,' + (0.08 + pulse * 0.1) + ')'; ctx.beginPath(); ctx.arc(x, y, 20, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,240,200,' + (0.4 + pulse * 0.5) + ')';
      [[-7, -4], [6, -8], [3, 6]].forEach(function (q, i) {
        var s = 1.5 + ((t * 2 + i) % 1) * 1.5;
        ctx.fillRect(x + q[0] - s, y + q[1] - 0.6, s * 2, 1.2); ctx.fillRect(x + q[0] - 0.6, y + q[1] - s, 1.2, s * 2);
      });
    }
  }


  /* ---------- 3D look: tilted top-down view ----------
   * The map stays flat (x, y). A thing with height z is drawn at (x, y - z).
   * Tall things are "drawables". We sort them by the y of their base and draw
   * back to front, so things in front hide things behind ("depth sorting"). */
  var WALL_H = 64, ROOF_RISE = 30;
  var FURN_H = { bed: 16, closet: 58, table: 20, rug: 0, counter: 28, stove: 30, boat: 26, bench: 24, shelf: 52 };

  function shade(ctx, x, y, w, h, top, bottom) {
    var g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, top); g.addColorStop(1, bottom);
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  }

  /* ---------- Cast shadows on the ground (moon is up-left) ---------- */
  function drawShadows(ctx, w, v) {
    [0.16, 0.12].forEach(function (a, layer) {
      var s = layer ? 0.7 : 1;
      ctx.fillStyle = 'rgba(0,0,0,' + a + ')';
      w.buildings.forEach(function (b) {
        if (!inView(v, b.x + b.w / 2, b.y + b.h / 2, b.w)) return;
        var dx = 60 * s, dy = 34 * s;
        ctx.beginPath();
        ctx.moveTo(b.x, b.y + b.h); ctx.lineTo(b.x + b.w, b.y + b.h); ctx.lineTo(b.x + b.w, b.y);
        ctx.lineTo(b.x + b.w + dx, b.y + dy); ctx.lineTo(b.x + b.w + dx, b.y + b.h + dy); ctx.lineTo(b.x + dx, b.y + b.h + dy);
        ctx.closePath(); ctx.fill();
      });
      w.trees.forEach(function (tr) {
        if (!inView(v, tr.x, tr.y, 160)) return;
        var hw = tr.r * 1.15 * 0.55, len = tr.r * 3.6 * s;
        ctx.beginPath();
        ctx.moveTo(tr.x - hw, tr.y); ctx.lineTo(tr.x + len * 0.75, tr.y + len * 0.42); ctx.lineTo(tr.x + hw, tr.y + 4);
        ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.ellipse(tr.x + 6, tr.y + 3, hw * 0.9, hw * 0.4, 0, 0, 7); ctx.fill();
      });
      w.junk.forEach(function (j) { ctx.fillRect(j.x + 14 * s, j.y + 10 * s, j.w + 10 * s, j.h + 8 * s); });
      w.props.forEach(function (p) {
        if (p.kind === 'tower') {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y + p.h); ctx.lineTo(p.x + p.w, p.y + p.h); ctx.lineTo(p.x + p.w + 200 * s, p.y + p.h + 120 * s); ctx.lineTo(p.x + 140 * s, p.y + p.h + 120 * s);
          ctx.closePath(); ctx.fill();
        } else if (p.kind === 'well') {
          ctx.beginPath(); ctx.ellipse(p.x + 26 * s, p.y + 12 * s, 40, 18, 0, 0, 7); ctx.fill();
        }
      });
    });
  }

  /* ---------- Furniture as small boxes ---------- */
  function drawFurniture3D(ctx, f) {
    var z = FURN_H[f.kind] || 0;
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(f.x + 4, f.y + 4, f.w + 4, f.h);
    if (z > 0) {
      var colors = { bed: '#3a2618', closet: '#33231a', table: '#4f3622', counter: '#3e3a36', stove: '#121214', boat: '#3d2c20', bench: '#46301d', shelf: '#3a2919' };
      shade(ctx, f.x, f.y + f.h - z, f.w, z, colors[f.kind] || '#3a2a1c', 'rgba(10,8,6,1)');
      ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.strokeRect(f.x, f.y + f.h - z, f.w, z);
      if (f.kind === 'closet') {
        ctx.fillStyle = '#4e3724'; ctx.fillRect(f.x + 4, f.y + f.h - z + 4, f.w / 2 - 6, z - 8); ctx.fillRect(f.x + f.w / 2 + 2, f.y + f.h - z + 4, f.w / 2 - 6, z - 8);
        ctx.fillStyle = '#b8a070'; ctx.fillRect(f.x + f.w / 2 - 6, f.y + f.h - z / 2, 3, 7); ctx.fillRect(f.x + f.w / 2 + 3, f.y + f.h - z / 2, 3, 7);
      }
      if (f.kind === 'stove') { ctx.fillStyle = '#333'; ctx.fillRect(f.x + 10, f.y + f.h - z + 8, f.w - 20, z - 14); }
    }
    ctx.save(); ctx.translate(0, -z);
    drawFurniture(ctx, f, true);
    ctx.restore();
  }

  /* ---------- Buildings ---------- */
  function wallFace(ctx, x, y, w, h, alpha) {
    ctx.save(); ctx.globalAlpha = alpha;
    ctx.fillStyle = TX.patterns.wall; ctx.fillRect(x, y, w, h);
    shade(ctx, x, y, w, h, 'rgba(255,240,210,0.06)', 'rgba(0,0,0,0.45)');
    ctx.fillStyle = '#4a4440'; ctx.fillRect(x, y + h - 6, w, 6);
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(x, y, w, 3);
    ctx.restore();
  }

  function drawDoorOnFace(ctx, b, top, bottom) {
    var d = b.door, dh = Math.min(50, bottom - top - 4), dy = bottom - dh;
    if (d.boarded) {
      ctx.fillStyle = '#2a1e14'; ctx.fillRect(d.x, dy, d.w, dh);
      ctx.fillStyle = '#6a5038';
      for (var i = 0; i < 3; i++) { ctx.save(); ctx.translate(d.x + d.w / 2, dy + 10 + i * 15); ctx.rotate(i % 2 ? 0.25 : -0.2); ctx.fillRect(-d.w / 2 - 6, -4, d.w + 12, 8); ctx.restore(); }
    } else if (d.lock && d.locked) {
      /* shut door with a padlock (key) or a small green keypad (code) */
      ctx.fillStyle = '#4a4440'; ctx.fillRect(d.x + 4, dy, d.w - 8, dh);
      ctx.fillStyle = TX.patterns.metal; ctx.globalAlpha *= 0.6; ctx.fillRect(d.x + 4, dy, d.w - 8, dh); ctx.globalAlpha /= 0.6;
      ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.strokeRect(d.x + 8, dy + 4, d.w - 16, dh - 8);
      if (d.lock.type === 'key') {
        ctx.strokeStyle = '#b9b2a0'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(d.x + d.w - 16, dy + dh / 2 - 4, 4, Math.PI, 0); ctx.stroke(); ctx.lineWidth = 1;
        ctx.fillStyle = '#c9a43a'; ctx.fillRect(d.x + d.w - 22, dy + dh / 2 - 4, 12, 10);
        ctx.fillStyle = '#222'; ctx.fillRect(d.x + d.w - 17, dy + dh / 2, 2, 4);
      } else {
        var kx = d.x + d.w + 6, ky = dy + 10;
        ctx.fillStyle = '#2a2e33'; ctx.fillRect(kx, ky, 12, 18);
        ctx.fillStyle = '#7dff9a'; ctx.fillRect(kx + 2, ky + 2, 8, 3);
        ctx.fillStyle = '#999'; for (var r2 = 0; r2 < 3; r2++) for (var c2 = 0; c2 < 2; c2++) ctx.fillRect(kx + 2 + c2 * 5, ky + 7 + r2 * 3.5, 3, 2);
      }
    } else if (b.lockable && d.locked) {
      ctx.fillStyle = '#5e4128'; ctx.fillRect(d.x + 4, dy, d.w - 8, dh);
      ctx.strokeStyle = 'rgba(0,0,0,0.5)';
      for (var k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(d.x + 4 + k * (d.w - 8) / 4, dy); ctx.lineTo(d.x + 4 + k * (d.w - 8) / 4, bottom); ctx.stroke(); }
      ctx.fillStyle = '#c9b06a'; ctx.fillRect(d.x + d.w - 18, dy + dh / 2 - 3, 10, 6);
    } else {
      ctx.fillStyle = '#07070a'; ctx.fillRect(d.x + 4, dy, d.w - 8, dh);
      if (b.lockable) { ctx.fillStyle = '#5e4128'; ctx.fillRect(d.x + 4, dy, 8, dh); }
    }
    ctx.fillStyle = '#2a1e14'; ctx.fillRect(d.x + 1, dy - 4, d.w - 2, 4);
  }

  function drawWindow(ctx, x, y, glow) {
    ctx.fillStyle = '#2a1e14'; ctx.fillRect(x - 2, y - 2, 30, 24);
    ctx.fillStyle = glow ? 'rgba(80,90,110,0.9)' : '#0d1218'; ctx.fillRect(x, y, 26, 20);
    ctx.fillStyle = 'rgba(160,180,210,0.12)'; ctx.fillRect(x + 2, y + 2, 10, 7);
    ctx.fillStyle = '#2a1e14'; ctx.fillRect(x + 12, y, 2, 20); ctx.fillRect(x, y + 9, 26, 2);
  }

  /* The outside of a building: front wall and a pitched roof. */
  function drawBuildingOutside(ctx, b, alpha) {
    var x = b.x, y = b.y, w = b.w, h = b.h, front = y + h, top = front - WALL_H;
    ctx.save(); ctx.globalAlpha = alpha;
    wallFace(ctx, x, top, w, WALL_H, 1);
    if (!b.door.boarded || true) {
      var d = b.door;
      if (d.x - x > 70) drawWindow(ctx, x + (d.x - x) / 2 - 13, top + 18, false);
      if (x + w - (d.x + d.w) > 70) drawWindow(ctx, d.x + d.w + (x + w - d.x - d.w) / 2 - 13, top + 18, false);
    }
    drawDoorOnFace(ctx, b, top, front);
    /* roof */
    var ov = 10, ridge = y + h / 2 - WALL_H - ROOF_RISE, backEave = y - WALL_H - 4, frontEave = top + 8;
    ctx.fillStyle = TX.patterns.roof;
    ctx.fillRect(x - ov, backEave, w + ov * 2, ridge - backEave);
    shade(ctx, x - ov, backEave, w + ov * 2, ridge - backEave, 'rgba(160,170,200,0.10)', 'rgba(255,255,255,0.03)');
    ctx.fillStyle = TX.patterns.roof;
    ctx.fillRect(x - ov, ridge, w + ov * 2, frontEave - ridge);
    shade(ctx, x - ov, ridge, w + ov * 2, frontEave - ridge, 'rgba(0,0,0,0.30)', 'rgba(0,0,0,0.12)');
    ctx.fillStyle = '#211a15'; ctx.fillRect(x - ov, ridge - 3, w + ov * 2, 6);
    ctx.fillStyle = '#2a201a'; ctx.fillRect(x - ov, frontEave - 2, w + ov * 2, 6);
    ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = 2;
    ctx.strokeRect(x - ov, backEave, w + ov * 2, frontEave + 4 - backEave);
    ctx.lineWidth = 1;
    if (b.id === 'kitchen') {
      var cx = x + w - 60, cy = ridge - 30;
      ctx.fillStyle = '#4a4440'; ctx.fillRect(cx, cy, 22, 34);
      ctx.fillStyle = '#5a534e'; ctx.fillRect(cx - 2, cy - 4, 26, 6);
      ctx.fillStyle = '#111'; ctx.fillRect(cx + 4, cy - 3, 14, 3);
    }
    if (b.boarded) {
      ctx.strokeStyle = 'rgba(30,25,20,0.8)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x + 30, ridge + 10); ctx.lineTo(x + 70, ridge + 40); ctx.stroke(); ctx.lineWidth = 1;
    }
    ctx.restore();
  }

  /* The inside of the building the player is in: back wall and side walls. */
  function drawBuildingBack(ctx, b) {
    var T = HP.WALL, x = b.x, y = b.y, w = b.w, h = b.h;
    wallFace(ctx, x, y - WALL_H + T, w, WALL_H, 1);
    if (b.id === 'cabin3') drawWindow(ctx, x + w / 2 - 13, y - WALL_H + T + 16, true);
    ctx.fillStyle = TX.patterns.wall;
    ctx.fillRect(x, y - WALL_H, T, h + WALL_H - 14); ctx.fillRect(x + w - T, y - WALL_H, T, h + WALL_H - 14);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(x, y - WALL_H, T, h + WALL_H - 14); ctx.fillRect(x + w - T, y - WALL_H, T, h + WALL_H - 14);
    ctx.fillStyle = '#3a2a1c'; ctx.fillRect(x, y - WALL_H, w, T);
  }
  /* A low front wall, so you can see into the room. */
  function drawBuildingLip(ctx, b) {
    var T = HP.WALL, d = b.door, y = b.y + b.h - 16;
    ctx.fillStyle = TX.patterns.wall;
    ctx.fillRect(b.x, y, d.x - b.x, 16); ctx.fillRect(d.x + d.w, y, b.x + b.w - d.x - d.w, 16);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(b.x, y, d.x - b.x, 16); ctx.fillRect(d.x + d.w, y, b.x + b.w - d.x - d.w, 16);
    ctx.fillStyle = '#4b3826'; ctx.fillRect(b.x, y - 3, d.x - b.x, 4); ctx.fillRect(d.x + d.w, y - 3, b.x + b.w - d.x - d.w, 4);
    if (b.lockable) {
      if (d.locked) { ctx.fillStyle = '#5e4128'; ctx.fillRect(d.x, y - 2, d.w, 18); ctx.fillStyle = '#c9b06a'; ctx.fillRect(d.x + d.w - 14, y + 4, 8, 6); }
      else { ctx.fillStyle = '#5e4128'; ctx.save(); ctx.translate(d.x + 2, y + 6); ctx.rotate(-1.1); ctx.fillRect(0, -3, d.w - 6, 6); ctx.restore(); }
    }
  }

  function drawLabel(ctx, b) {
    var d = b.door, lx = d.x + d.w + 28, ly = b.y + b.h + 30;
    ctx.fillStyle = '#3a2a1c'; ctx.fillRect(lx - 2, ly - 30, 4, 30);
    ctx.font = 'bold 11px Georgia, serif';
    var tw = ctx.measureText(b.name).width + 12;
    ctx.fillStyle = '#5e4630'; ctx.fillRect(lx - tw / 2, ly - 44, tw, 17);
    ctx.fillStyle = '#3a2a1c'; ctx.fillRect(lx - tw / 2, ly - 28, tw, 2);
    ctx.fillStyle = '#e8dcc0'; ctx.textAlign = 'center'; ctx.fillText(b.name, lx, ly - 31);
  }

  /* ---------- Junk walls: standing car doors, tires and planks ---------- */
  var JH = 46;
  function junkSegments(j) {
    var horiz = j.w > j.h, len = horiz ? j.w : j.h, seg = 56, rnd = U.rng(j.x * 7 + j.y), out = [];
    for (var o = 0; o < len; o += seg) {
      var kind = j.style === 'planks' ? 'plank' : j.style === 'car' ? (rnd() < 0.6 ? 'door' : 'tire') : ['plank', 'door', 'tire'][Math.floor(rnd() * 3)];
      var sl = Math.min(seg, len - o);
      out.push(horiz ? { x: j.x + o, y: j.y, w: sl, h: j.h, kind: kind, horiz: true, c: Math.floor(rnd() * 4) }
                     : { x: j.x, y: j.y + o, w: j.w, h: sl, kind: kind, horiz: false, c: Math.floor(rnd() * 4) });
    }
    return out;
  }
  function drawJunkSeg(ctx, s) {
    var top = s.y - JH, faceY = s.y + s.h - JH;
    var carColors = ['#4d5a66', '#6a4a40', '#3e4e40', '#5d5d60'];
    /* top */
    ctx.fillStyle = TX.patterns.wall; ctx.fillRect(s.x, top, s.w, s.h);
    if (s.kind === 'door') { ctx.globalAlpha = 0.55; ctx.fillStyle = carColors[s.c]; ctx.fillRect(s.x, top, s.w, s.h); ctx.globalAlpha = 1; }
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(s.x, top, s.w, s.h);
    if (!s.horiz) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(s.x, top, s.w, 2);
      if (s.kind === 'tire') { ctx.fillStyle = '#121212'; ctx.beginPath(); ctx.ellipse(s.x + s.w / 2, top + s.h / 2, s.w / 2 + 4, s.h / 2 - 8, 0, 0, 7); ctx.fill(); }
    }
    /* front face */
    if (s.kind === 'plank') {
      ctx.fillStyle = TX.patterns.wall; ctx.fillRect(s.x, faceY, s.w, JH);
      shade(ctx, s.x, faceY, s.w, JH, 'rgba(0,0,0,0.05)', 'rgba(0,0,0,0.5)');
      ctx.fillStyle = '#2b1f15'; ctx.fillRect(s.x, faceY - 4, 5, JH + 4);
    } else if (s.kind === 'door') {
      ctx.fillStyle = carColors[s.c]; U.roundRect(ctx, s.x + 1, faceY, s.w - 2, JH, 6); ctx.fill();
      ctx.fillStyle = TX.patterns.metal; ctx.globalAlpha = 0.5; ctx.fillRect(s.x + 1, faceY, s.w - 2, JH); ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(20,30,40,0.95)'; ctx.fillRect(s.x + 7, faceY + 4, s.w - 16, 16);
      ctx.fillStyle = '#aaa'; ctx.fillRect(s.x + s.w - 14, faceY + 26, 8, 3);
      shade(ctx, s.x, faceY, s.w, JH, 'rgba(0,0,0,0)', 'rgba(0,0,0,0.45)');
    } else {
      ctx.fillStyle = '#2e2a26'; ctx.fillRect(s.x, faceY, s.w, JH);
      for (var i = 0; i < 2; i++) {
        var ty = faceY + JH - 12 - i * 20;
        ctx.fillStyle = '#101010'; ctx.beginPath(); ctx.ellipse(s.x + s.w / 2, ty, s.w / 2 - 2, 11, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#2a2a2a'; ctx.beginPath(); ctx.ellipse(s.x + s.w / 2, ty - 3, s.w / 2 - 12, 5, 0, 0, 7); ctx.fill();
      }
    }
  }

  /* ---------- Props with height ---------- */
  function drawProp3D(ctx, p, g, t) {
    var x = p.x, y = p.y, i;
    switch (p.kind) {
      case 'campfire':
        ctx.fillStyle = '#2e2a27'; ctx.beginPath(); ctx.ellipse(x, y, 16, 11, 0, 0, 7); ctx.fill();
        for (i = 0; i < 10; i++) {
          var a = i / 10 * Math.PI * 2, sx = x + Math.cos(a) * 21, sy = y + Math.sin(a) * 14;
          ctx.fillStyle = '#4a4744'; ctx.beginPath(); ctx.ellipse(sx, sy, 7, 6, 0, 0, 7); ctx.fill();
          ctx.fillStyle = '#6f6c68'; ctx.beginPath(); ctx.ellipse(sx - 1, sy - 3, 6, 4, 0, 0, 7); ctx.fill();
        }
        ctx.strokeStyle = '#120d0a'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(x - 11, y - 2); ctx.lineTo(x + 9, y - 10); ctx.moveTo(x - 8, y - 10); ctx.lineTo(x + 10, y - 1); ctx.stroke();
        ctx.lineWidth = 1;
        break;
      case 'well':
        /* posts and roof behind, stone ring in front */
        ctx.fillStyle = '#3a2818'; ctx.fillRect(x - 36, y - 92, 6, 84); ctx.fillRect(x + 30, y - 92, 6, 84);
        ctx.fillStyle = '#4a3322'; ctx.fillRect(x - 38, y - 70, 76, 5);
        ctx.strokeStyle = '#8a7a5a'; ctx.beginPath(); ctx.moveTo(x + 6, y - 66); ctx.lineTo(x + 6, y - 40); ctx.stroke();
        ctx.fillStyle = '#6a5034'; ctx.fillRect(x, y - 42, 12, 11);
        ctx.fillStyle = '#4a3022';
        ctx.beginPath(); ctx.moveTo(x - 48, y - 86); ctx.lineTo(x, y - 116); ctx.lineTo(x + 48, y - 86); ctx.lineTo(x + 48, y - 80); ctx.lineTo(x - 48, y - 80); ctx.closePath(); ctx.fill();
        ctx.fillStyle = TX.patterns.roof; ctx.globalAlpha = 0.8;
        ctx.beginPath(); ctx.moveTo(x - 44, y - 86); ctx.lineTo(x, y - 112); ctx.lineTo(x + 44, y - 86); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
        ctx.fillStyle = '#55524e'; ctx.fillRect(x - 32, y - 22, 64, 22);
        ctx.fillStyle = TX.patterns.dirt; ctx.globalAlpha = 0.3; ctx.fillRect(x - 32, y - 22, 64, 22); ctx.globalAlpha = 1;
        ctx.strokeStyle = 'rgba(0,0,0,0.35)';
        for (i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x - 32, y - 15 + i * 7); ctx.lineTo(x + 32, y - 15 + i * 7); ctx.stroke(); }
        for (i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(x - 28 + i * 11 + (i % 2) * 4, y - 22); ctx.lineTo(x - 28 + i * 11 + (i % 2) * 4, y); ctx.stroke(); }
        ctx.beginPath(); ctx.ellipse(x, y, 32, 10, 0, 0, Math.PI); ctx.fillStyle = '#55524e'; ctx.fill();
        ctx.fillStyle = '#7a7672'; ctx.beginPath(); ctx.ellipse(x, y - 22, 32, 12, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#05090c'; ctx.beginPath(); ctx.ellipse(x, y - 22, 22, 7, 0, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(120,160,190,0.25)'; ctx.beginPath(); ctx.ellipse(x - 5, y - 23, 6, 2, 0, 0, 7); ctx.fill();
        break;
      case 'jobboard':
        ctx.fillStyle = '#2e2116'; ctx.fillRect(x - 36, y - 56, 5, 58); ctx.fillRect(x + 31, y - 56, 5, 58);
        ctx.fillStyle = '#5e4128'; ctx.fillRect(x - 38, y - 60, 76, 40);
        ctx.fillStyle = '#3a2a1c'; ctx.fillRect(x - 38, y - 62, 76, 4);
        for (i = 0; i < 5; i++) { ctx.fillStyle = i === 2 ? '#c9c0a8' : '#ddd4bf'; ctx.fillRect(x - 33 + i * 14, y - 54 + (i % 2) * 4, 11, 14); }
        ctx.fillStyle = '#d33'; for (i = 0; i < 5; i++) ctx.fillRect(x - 28 + i * 14, y - 54 + (i % 2) * 4, 2, 2);
        break;
      case 'tally':
        ctx.fillStyle = '#4a3828'; ctx.fillRect(x - 8, y - 40 - 70, 16, 150);
        shade(ctx, x - 8, y - 110, 16, 150, 'rgba(255,240,210,0.08)', 'rgba(0,0,0,0.4)');
        ctx.strokeStyle = 'rgba(230,220,200,0.65)';
        for (i = 0; i < 34; i++) { var ty = y - 104 + i * 4; ctx.beginPath(); ctx.moveTo(x - 5, ty); ctx.lineTo(x + 5, ty + (i % 5 === 4 ? -6 : 0)); ctx.stroke(); }
        break;
      case 'garden': break;
      case 'tower': drawTower3D(ctx, p, g, t); break;
      case 'towersign':
        ctx.fillStyle = '#3a2a1c'; ctx.fillRect(x - 2, y - 36, 4, 38);
        ctx.fillStyle = '#d9d2c2'; ctx.fillRect(x - 38, y - 62, 76, 28);
        ctx.strokeStyle = '#6a5a4a'; ctx.strokeRect(x - 38, y - 62, 76, 28);
        ctx.fillStyle = '#8a1a1a'; ctx.font = 'bold 8px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('DO NOT TURN IT', x, y - 51); ctx.fillText('ON AT NIGHT', x, y - 41);
        break;
      case 'radio':
        ctx.fillStyle = '#2c3034'; ctx.fillRect(x - 15, y - 10 - 18, 30, 20);
        ctx.fillStyle = '#3d4248'; ctx.fillRect(x - 15, y - 28 + 0, 30, 6);
        ctx.fillStyle = '#2a2e33'; ctx.fillRect(x - 15, y - 8, 30, 18);
        ctx.fillStyle = '#111'; ctx.fillRect(x - 11, y - 5, 12, 11);
        ctx.fillStyle = g.radioOn ? (Math.sin(t * 10) > 0 ? '#f33' : '#600') : '#400';
        ctx.beginPath(); ctx.arc(x + 8, y - 1, 3, 0, 7); ctx.fill();
        ctx.strokeStyle = '#999'; ctx.beginPath(); ctx.moveTo(x + 11, y - 28); ctx.lineTo(x + 18, y - 52); ctx.stroke();
        break;
      case 'log':
        ctx.save(); ctx.translate(x, y - 8); ctx.rotate(p.a || 0);
        ctx.fillStyle = '#3e2c1e'; U.roundRect(ctx, -36, -10, 72, 20, 9); ctx.fill();
        shade(ctx, -36, -10, 72, 20, 'rgba(255,230,200,0.12)', 'rgba(0,0,0,0.35)');
        ctx.fillStyle = '#8a6a48'; ctx.beginPath(); ctx.ellipse(34, 0, 5, 9, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = '#5a4430'; ctx.beginPath(); ctx.ellipse(34, 0, 2.5, 5, 0, 0, 7); ctx.stroke();
        ctx.restore();
        break;
      case 'rock':
        ctx.fillStyle = '#3e3f40'; ctx.beginPath(); ctx.ellipse(x, y - 8, 24, 16, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#6a6b6c'; ctx.beginPath(); ctx.ellipse(x - 3, y - 13, 19, 11, 0.2, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.beginPath(); ctx.ellipse(x - 8, y - 16, 8, 4, 0.2, 0, 7); ctx.fill();
        break;
      case 'crate':
        ctx.fillStyle = '#7a5a38'; ctx.fillRect(x - 17, y - 17 - 30, 34, 34);
        ctx.strokeStyle = '#4a3420'; ctx.lineWidth = 3; ctx.strokeRect(x - 15, y - 45, 30, 30); ctx.lineWidth = 1;
        ctx.fillStyle = '#5a4028'; ctx.fillRect(x - 17, y + 17 - 30, 34, 30);
        ctx.strokeStyle = '#3a2814'; ctx.lineWidth = 3; ctx.strokeRect(x - 15, y - 11, 30, 26);
        ctx.beginPath(); ctx.moveTo(x - 15, y - 11); ctx.lineTo(x + 15, y + 15); ctx.stroke(); ctx.lineWidth = 1;
        break;
      case 'tire':
        ctx.fillStyle = '#0d0d0d'; ctx.beginPath(); ctx.ellipse(x, y - 14, 15, 15, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#3a3a3a'; ctx.beginPath(); ctx.ellipse(x, y - 14, 7, 7, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = '#222'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y - 14, 11, 11, 0, 0, 7); ctx.stroke(); ctx.lineWidth = 1;
        break;
      case 'bus': drawBus(ctx, p); break;
      case 'pumps':
        [-30, 30].forEach(function (ox) {
          var px2 = x + ox;
          ctx.fillStyle = '#7a2a22'; ctx.fillRect(px2 - 12, y - 50, 24, 50);
          shade(ctx, px2 - 12, y - 50, 24, 50, 'rgba(255,220,200,0.12)', 'rgba(0,0,0,0.5)');
          ctx.fillStyle = '#d9d2c2'; ctx.fillRect(px2 - 8, y - 44, 16, 10);
          ctx.fillStyle = '#222'; ctx.fillRect(px2 - 6, y - 42, 12, 5);
          ctx.strokeStyle = '#111'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px2 + 12, y - 30); ctx.quadraticCurveTo(px2 + 20, y - 10, px2 + 14, y - 4); ctx.stroke(); ctx.lineWidth = 1;
        });
        ctx.fillStyle = '#55524e'; ctx.fillRect(x - 50, y - 6, 100, 8);
        break;
      case 'signpost':
        ctx.fillStyle = '#3a2a1c'; ctx.fillRect(x - 2, y - 44, 4, 46);
        ctx.font = 'bold 10px Georgia, serif';
        var sw = ctx.measureText(p.text).width + 14;
        ctx.fillStyle = '#5e4630'; ctx.fillRect(x - sw / 2, y - 58, sw, 16);
        ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x - sw / 2, y - 44, sw, 2);
        ctx.fillStyle = '#e8dcc0'; ctx.textAlign = 'center'; ctx.fillText(p.text, x, y - 46);
        break;
      case 'bush':
        var bc = ['#1e3a1e', '#2a4c26', '#356030'];
        [[0, -12, 20], [-11, -8, 13], [11, -9, 14], [0, -22, 13]].forEach(function (q, k2) {
          ctx.fillStyle = bc[k2 % 3]; ctx.beginPath(); ctx.arc(x + q[0], y + q[1], q[2], 0, 7); ctx.fill();
        });
        ctx.fillStyle = 'rgba(150,200,120,0.15)'; ctx.beginPath(); ctx.arc(x - 5, y - 24, 7, 0, 7); ctx.fill();
        var n = (p.picks || 0) * 5, rb = U.rng(Math.floor(x * 3 + y));
        for (var k3 = 0; k3 < n; k3++) {
          var bx = x + (rb() - 0.5) * 32, by2 = y - 6 - rb() * 24;
          ctx.fillStyle = p.berry === 'red' ? '#d0302a' : '#e8e4dc';
          ctx.beginPath(); ctx.arc(bx, by2, 2.6, 0, 7); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(bx - 1, by2 - 1.5, 1, 1);
        }
        break;
      case 'cardoor':
        ctx.fillStyle = '#5a3e3a'; U.roundRect(ctx, x - 30, y - 34, 60, 34, 6); ctx.fill();
        ctx.fillStyle = TX.patterns.metal; ctx.globalAlpha = 0.5; ctx.fillRect(x - 30, y - 34, 60, 34); ctx.globalAlpha = 1;
        ctx.fillStyle = '#141a20'; ctx.fillRect(x - 22, y - 30, 40, 13);
        shade(ctx, x - 30, y - 34, 60, 34, 'rgba(0,0,0,0)', 'rgba(0,0,0,0.4)');
        break;
    }
  }

  /* An old yellow school bus in the ditch. Empty. Broken windows. */
  function drawBus(ctx, p) {
    var x = p.x - 140, y = p.y - 45, W = 280, D = 90, H = 74, top = y + D - H;
    /* roof */
    ctx.fillStyle = '#9a7a22'; U.roundRect(ctx, x, y - H, W, D, 10); ctx.fill();
    shade(ctx, x, y - H, W, D, 'rgba(255,240,200,0.12)', 'rgba(0,0,0,0.25)');
    ctx.fillStyle = 'rgba(60,40,20,0.35)'; ctx.fillRect(x + 30, y - H + 20, 60, 30); ctx.fillRect(x + 160, y - H + 30, 40, 26);
    /* side */
    ctx.fillStyle = '#c99a2a'; ctx.fillRect(x, top, W, H);
    shade(ctx, x, top, W, H, 'rgba(0,0,0,0.05)', 'rgba(0,0,0,0.45)');
    ctx.fillStyle = '#1a1a1a'; ctx.fillRect(x, top + 40, W, 4); ctx.fillRect(x, top + 56, W, 3);
    for (var i = 0; i < 8; i++) {
      var wx = x + 22 + i * 31;
      ctx.fillStyle = '#0c1014'; ctx.fillRect(wx, top + 8, 24, 24);
      ctx.strokeStyle = 'rgba(180,200,220,0.35)'; ctx.beginPath();
      if (i % 3 === 0) { ctx.moveTo(wx + 2, top + 10); ctx.lineTo(wx + 14, top + 20); ctx.lineTo(wx + 22, top + 12); }
      else if (i % 3 === 1) { ctx.moveTo(wx + 4, top + 30); ctx.lineTo(wx + 12, top + 16); }
      ctx.stroke();
    }
    ctx.fillStyle = '#0c1014'; ctx.fillRect(x + W - 8, top + 6, 8, 30);
    ctx.fillStyle = '#1a1a1a'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('SCHOOL BUS', x + W / 2, top + 52);
    /* rust and wheels */
    ctx.fillStyle = 'rgba(110,50,20,0.45)'; ctx.fillRect(x + 6, top + 44, 50, 14); ctx.fillRect(x + 190, top + 46, 40, 12);
    [x + 50, x + 225].forEach(function (wx2, k) {
      ctx.fillStyle = '#0d0d0d'; ctx.beginPath(); ctx.ellipse(wx2, y + D - 2, 18, k ? 11 : 16, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#3a3a3a'; ctx.beginPath(); ctx.ellipse(wx2, y + D - 2, 7, k ? 4 : 6, 0, 0, 7); ctx.fill();
    });
    ctx.lineWidth = 1;
  }

  function drawGarden(ctx, p) {
    ctx.fillStyle = '#3b2e22'; ctx.fillRect(p.x, p.y, p.w, p.h);
    for (var row = 0; row < 5; row++) {
      ctx.fillStyle = '#2e241a'; ctx.fillRect(p.x + 14, p.y + 20 + row * 36, p.w - 28, 14);
      ctx.fillStyle = 'rgba(120,100,70,0.25)'; ctx.fillRect(p.x + 14, p.y + 20 + row * 36, p.w - 28, 3);
      for (var c2 = 0; c2 < 9; c2++) {
        var px = p.x + 30 + c2 * 32, py = p.y + 30 + row * 36;
        ctx.strokeStyle = '#6b5a3a'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(px - 2, py - 10, px - 8, py - 12);
        ctx.moveTo(px, py); ctx.quadraticCurveTo(px + 2, py - 12, px + 6, py - 16);
        ctx.moveTo(px, py); ctx.lineTo(px + 1, py - 18); ctx.stroke();
      }
    }
    ctx.lineWidth = 1;
  }
  /* Fence posts around the garden (front row is drawn in the sorted pass). */
  function drawFence(ctx, p, front) {
    var yy = front ? p.y + p.h + 4 : p.y - 4;
    ctx.fillStyle = '#4a3828';
    for (var i = 0; i <= p.w + 8; i += 40) {
      if (front && i > p.w / 2 - 30 && i < p.w / 2 + 20) continue;
      ctx.fillRect(p.x - 6 + i, yy - 26, 6, 26);
    }
    ctx.fillStyle = '#5a4430';
    ctx.fillRect(p.x - 6, yy - 20, front ? p.w / 2 - 24 : p.w + 14, 3);
    if (front) ctx.fillRect(p.x + p.w / 2 + 20, yy - 20, p.w / 2 - 12, 3);
    if (!front) { ctx.fillRect(p.x - 6, yy - 20, 3, p.h + 10); ctx.fillRect(p.x + p.w + 4, yy - 20, 3, p.h + 10); }
  }

  /* Radio tower: a tall metal frame going straight up. */
  function drawTower3D(ctx, p, g, t) {
    var x = p.x, y = p.y, W = p.w, H = p.h, cx = x + W / 2, cy = y + H / 2, TH = 300;
    function pt(px, py, z) { var k = z / TH * 0.6; return [U.lerp(px, cx, k), U.lerp(py, cy, k) - z]; }
    var corners = [[x + 6, y + 6], [x + W - 6, y + 6], [x + 6, y + H - 6], [x + W - 6, y + H - 6]];
    ctx.fillStyle = '#3a3a3c'; corners.forEach(function (c) { ctx.fillRect(c[0] - 7, c[1] - 7, 14, 10); });
    function leg(c, col, wdt) {
      var a = pt(c[0], c[1], 0), b = pt(c[0], c[1], TH);
      ctx.strokeStyle = col; ctx.lineWidth = wdt; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    }
    function brace(c1, c2, col) {
      ctx.strokeStyle = col; ctx.lineWidth = 1.5;
      for (var z = 0; z < TH; z += 50) {
        var a = pt(c1[0], c1[1], z), b = pt(c2[0], c2[1], z + 50), c = pt(c2[0], c2[1], z), d = pt(c1[0], c1[1], z + 50);
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.moveTo(c[0], c[1]); ctx.lineTo(d[0], d[1]);
        ctx.moveTo(a[0], a[1]); ctx.lineTo(c[0], c[1]); ctx.stroke();
      }
    }
    leg(corners[0], '#3c3f44', 3); leg(corners[1], '#3c3f44', 3);
    brace(corners[0], corners[1], '#3a3d42');
    brace(corners[0], corners[2], '#4a4d52'); brace(corners[1], corners[3], '#33363a');
    var tp = pt(cx, cy, TH);
    ctx.fillStyle = '#2e3135'; ctx.fillRect(tp[0] - 26, tp[1] - 6, 52, 14);
    ctx.fillStyle = '#44474c'; ctx.fillRect(tp[0] - 26, tp[1] - 12, 52, 7);
    ctx.fillStyle = '#3a3d42'; ctx.fillRect(tp[0] - 10, tp[1] - 30, 20, 20);
    ctx.strokeStyle = '#777'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(tp[0], tp[1] - 30); ctx.lineTo(tp[0], tp[1] - 90); ctx.stroke();
    ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(tp[0] - 14, tp[1] - 60); ctx.lineTo(tp[0] + 14, tp[1] - 60); ctx.stroke();
    ctx.fillStyle = g.radioOn && Math.sin(t * 6) > 0 ? '#ff3a2a' : '#5a1a14';
    ctx.beginPath(); ctx.arc(tp[0], tp[1] - 92, 4, 0, 7); ctx.fill();
    brace(corners[2], corners[3], '#55585e');
    leg(corners[2], '#5a5d62', 4); leg(corners[3], '#4a4d52', 4);
    ctx.lineWidth = 1;
    R.towerTop = { x: tp[0], y: tp[1] - 92 };
  }

  /* ---------- Trees (side view pines) ---------- */
  function treeSize(tr) { var w = tr.r * 2.3; return { w: w, h: w * TX.pineAspect }; }
  function drawTree(ctx, tr, alpha) {
    var s = treeSize(tr);
    ctx.save(); ctx.globalAlpha = alpha;
    ctx.drawImage(TX.pinesSide[tr.s % TX.pinesSide.length], tr.x - s.w / 2, tr.y + 6 - s.h, s.w, s.h);
    ctx.restore();
  }

  /* ---------- Build and sort the list of tall things ---------- */
  function collect(g, v, inside) {
    var w = g.world, p = g.player, list = [];
    function add(y, box, fn) { list.push({ y: y, box: box, fn: fn }); }
    w.trees.forEach(function (tr) {
      var s = treeSize(tr);
      if (!inView(v, tr.x, tr.y - s.h / 2, s.h)) return;
      add(tr.y, { x: tr.x - s.w * 0.45, y: tr.y - s.h, w: s.w * 0.9, h: s.h }, function (a) { drawTree(ctx_, tr, a); });
    });
    w.buildings.forEach(function (b) {
      if (!inView(v, b.x + b.w / 2, b.y, b.w + 200)) return;
      if (b === inside) {
        add(b.y, null, function () { drawBuildingBack(ctx_, b); });
        w.furniture.forEach(function (f) { if (f.building === b && FURN_H[f.kind]) add(f.y + f.h, null, function () { drawFurniture3D(ctx_, f); }); });
        add(b.y + b.h, null, function () { drawBuildingLip(ctx_, b); });
      } else {
        add(b.y + b.h, { x: b.x - 10, y: b.y - WALL_H - 10, w: b.w + 20, h: b.h + WALL_H }, function (a) { drawBuildingOutside(ctx_, b, a); });
      }
      add(b.y + b.h + 30, null, function () { drawLabel(ctx_, b); });
    });
    w.junk.forEach(function (j) {
      junkSegments(j).forEach(function (s) {
        if (!inView(v, s.x, s.y, 120)) return;
        add(s.y + s.h, { x: s.x, y: s.y - JH, w: s.w, h: s.h + JH }, function () { drawJunkSeg(ctx_, s); });
      });
    });
    w.props.forEach(function (pr) {
      if (pr.kind === 'garden') {
        add(pr.y - 4, null, function () { drawFence(ctx_, pr, false); });
        add(pr.y + pr.h + 4, null, function () { drawFence(ctx_, pr, true); });
        return;
      }
      if (!inView(v, pr.x, pr.y, 340)) return;
      var by = pr.kind === 'tower' ? pr.y + pr.h : pr.kind === 'well' ? pr.y + 10 : pr.kind === 'tally' ? pr.y + 40 : pr.kind === 'bus' ? pr.y + 45 : pr.kind === 'pumps' ? pr.y + 12 : pr.y + (pr.kind === 'crate' ? 17 : 4);
      var box = pr.kind === 'tower' ? { x: pr.x - 10, y: pr.y - 390, w: pr.w + 20, h: 480 } : pr.kind === 'well' ? { x: pr.x - 48, y: pr.y - 116, w: 96, h: 116 }
        : pr.kind === 'bus' ? { x: pr.x - 140, y: pr.y - 120, w: 280, h: 165 } : null;
      add(by, box, function (a) { ctx_.save(); ctx_.globalAlpha = a; drawProp3D(ctx_, pr, g, g.realTime); ctx_.restore(); });
    });
    add(p.y, null, function () { p.draw(ctx_); drawHeld(ctx_, g); });
    /* defense things: traps, alarms, flares and things in the air */
    (g.traps || []).forEach(function (tp) { add(tp.y, null, function () {
      ctx_.strokeStyle = '#8a8a8c'; ctx_.lineWidth = 3; ctx_.beginPath(); ctx_.arc(tp.x, tp.y, 11, 0, 7); ctx_.stroke(); ctx_.lineWidth = 1; }); });
    (g.alarms || []).forEach(function (a) { add(a.y, null, function () {
      ctx_.fillStyle = '#5a4430'; ctx_.fillRect(a.x - 1, a.y - 34, 3, 34); ctx_.fillRect(a.x + 25, a.y - 34, 3, 34);
      ctx_.strokeStyle = '#d8d0b0'; ctx_.beginPath(); ctx_.moveTo(a.x, a.y - 32); ctx_.lineTo(a.x + 26, a.y - 32); ctx_.stroke();
      ctx_.fillStyle = '#9aa0a6'; [6, 13, 20].forEach(function (o) { ctx_.fillRect(a.x + o - 2, a.y - 24, 5, 7); }); }); });
    (g.flares || []).forEach(function (f) { add(f.y, null, function () { ctx_.fillStyle = '#b8201a'; ctx_.fillRect(f.x - 7, f.y - 2, 14, 4); ctx_.fillStyle = '#ffd0b0'; ctx_.beginPath(); ctx_.arc(f.x + 8, f.y, 3, 0, 7); ctx_.fill(); }); });
    (g.thrown || []).forEach(function (o) { add(o.y, null, function () { ctx_.fillStyle = o.t === 'cans' ? '#9aa0a6' : '#c8281e'; ctx_.beginPath(); ctx_.arc(o.x, o.y - o.h, 4, 0, 7); ctx_.fill(); }); });
    var c = g.creature, crIn = w.buildingAt(c.x, c.y);
    if (c.active() && (!crIn || crIn === inside)) add(c.y, null, function () { c.draw(ctx_, R.lit); });
    list.sort(function (a, b) { return a.y - b.y; });
    return list;
  }
  var ctx_ = null;

  /* ---------- Main draw ---------- */
  R.draw = function (ctx, g, W, H, dpr) {
    var w = g.world, p = g.player, cam = g.cam, s = cam.scale;
    var shx = g.shake ? (Math.random() - 0.5) * g.shake : 0, shy = g.shake ? (Math.random() - 0.5) * g.shake : 0;
    var v = { x: cam.x - W / 2 / s - 60, y: cam.y - H / 2 / s - 60, w: W / s + 120, h: H / s + 400 };
    var inside = w.buildingAt(p.x, p.y);
    ctx_ = ctx;

    ctx.save();
    ctx.translate(W / 2 + shx, H / 2 + shy); ctx.scale(s, s); ctx.translate(-cam.x, -cam.y);
    drawGround(ctx, w, v, g.realTime);
    w.props.forEach(function (pr) { if (pr.kind === 'garden') drawGarden(ctx, pr); });
    drawShadows(ctx, w, v);
    w.buildings.forEach(function (b) {
      ctx.fillStyle = TX.patterns.floor; ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(b.x, b.y, b.w, 26);
    });
    w.furniture.forEach(function (f) { if (f.building === inside && !FURN_H[f.kind]) drawFurniture3D(ctx, f); });
    w.inter.forEach(function (it) { if (inView(v, it.x, it.y, 40)) drawInteractable(ctx, it, g.realTime); });
    R.lit = p.light && U.dist(p.x, p.y, g.creature.x, g.creature.y) < 340 && Math.abs(U.angleDiff(p.angle, Math.atan2(g.creature.y - p.y, g.creature.x - p.x))) < 0.5;

    var px = p.x, py = p.y - 22;
    collect(g, v, inside).forEach(function (d) {
      var a = 1;
      if (d.box && d.y > p.y && !p.hidden && px > d.box.x && px < d.box.x + d.box.w && py > d.box.y && py < d.box.y + d.box.h) a = 0.4;
      d.fn(a);
    });
    drawBoards(ctx, g);
    ctx.restore();

    drawLight(ctx, g, W, H, dpr, shx, shy);
    drawFog(ctx, g, W, H, s);
    drawRings(ctx, g, W, H, s);
    drawHideView(ctx, g, W, H);
  };

  /* The weapon in your hand, as a simple line, and boards on doors */
  function drawHeld(ctx, g) {
    var p = g.player, gear = g.gear;
    if (p.hidden || !gear || !gear.cur) return;
    var d = HP.items.weapons[gear.cur], a = p.angle + (d.type === 'melee' ? (p.swingT > 0 ? 1.4 * (p.swingT / 0.32) - 0.7 : -0.9) : 0);
    var len = d.type === 'melee' ? 34 : gear.cur === 'shotgun' ? 36 : 20;
    var x = p.x + Math.cos(p.angle - 1.3) * 9, y = p.y - 22 + Math.sin(p.angle - 1.3) * 5;
    ctx.strokeStyle = d.type === 'melee' ? (gear.cur === 'axe' ? '#8a5a34' : '#c49660') : '#2a2c30';
    ctx.lineWidth = d.type === 'melee' ? 4 : 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len * 0.6); ctx.stroke();
    if (g.muzzle > 0 && d.type === 'gun') { ctx.fillStyle = '#ffe2a0'; ctx.beginPath(); ctx.arc(x + Math.cos(a) * (len + 6), y + Math.sin(a) * (len + 6) * 0.6, 7, 0, 7); ctx.fill(); }
    ctx.lineWidth = 1; ctx.lineCap = 'butt';
  }
  function drawBoards(ctx, g) {
    g.world.buildings.forEach(function (b) {
      var d = b.door, n = d.boards || 0;
      for (var i = 0; i < n; i++) {
        ctx.fillStyle = '#7a5a3a';
        if (d.side === 'n' || d.side === 's') ctx.fillRect(d.x - 8, d.y + d.h - 20 - i * 14, d.w + 16, 7);
        else ctx.fillRect(d.x - 2, d.y - 8 + i * 14, d.w + 4, d.h + 16 > 30 ? 7 : 7);
      }
    });
  }

  /* ---------- Darkness and flashlight ---------- */
  function drawLight(ctx, g, W, H, dpr, shx, shy) {
    var l = R.lctx, p = g.player, s = g.cam.scale, dk = g.darkness();
    var sx = W / 2 + (p.x - g.cam.x) * s + shx, sy = H / 2 + (p.y - g.cam.y) * s + shy;
    l.setTransform(dpr, 0, 0, dpr, 0, 0);
    l.globalCompositeOperation = 'source-over';
    l.clearRect(0, 0, W, H);
    l.fillStyle = 'rgba(' + dk.r + ',' + dk.g + ',' + dk.b + ',' + dk.a + ')';
    l.fillRect(0, 0, W, H);
    l.globalCompositeOperation = 'destination-out';
    /* a little light around you so you always see yourself */
    var amb = l.createRadialGradient(sx, sy, 0, sx, sy, 110 * s);
    amb.addColorStop(0, 'rgba(0,0,0,0.55)'); amb.addColorStop(1, 'rgba(0,0,0,0)');
    l.fillStyle = amb; l.fillRect(sx - 120 * s, sy - 120 * s, 240 * s, 240 * s);
    /* radio light */
    if (g.radioOn) {
      var tw = R.towerTop;
      if (tw) {
        var rx = W / 2 + (tw.x - g.cam.x) * s, ry = H / 2 + (tw.y - g.cam.y) * s;
        var rg = l.createRadialGradient(rx, ry, 0, rx, ry, 90 * s);
        rg.addColorStop(0, 'rgba(0,0,0,' + (0.4 + 0.3 * Math.sin(g.realTime * 6)) + ')'); rg.addColorStop(1, 'rgba(0,0,0,0)');
        l.fillStyle = rg; l.fillRect(rx - 90 * s, ry - 90 * s, 180 * s, 180 * s);
      }
    }
    /* flares, a gun flash and firecracker flashes light up the dark */
    function hole(x, y, r, a) {
      var hx = W / 2 + (x - g.cam.x) * s, hy = H / 2 + (y - g.cam.y) * s;
      var hg = l.createRadialGradient(hx, hy, 0, hx, hy, r * s);
      hg.addColorStop(0, 'rgba(0,0,0,' + a + ')'); hg.addColorStop(1, 'rgba(0,0,0,0)');
      l.fillStyle = hg; l.fillRect(hx - r * s, hy - r * s, r * 2 * s, r * 2 * s);
    }
    (g.flares || []).forEach(function (f) { hole(f.x, f.y, f.r * 1.3, 0.8 + Math.random() * 0.15); });
    if (g.muzzle > 0) hole(p.x, p.y, 420, 0.9);
    if (g.flash && g.flash.t > 0) hole(g.flash.x, g.flash.y, 260, 0.8);
    var flick = 1;
    if (p.light) {
      if (p.battery < 20) flick = Math.random() < 0.08 ? 0.2 : 0.85 + Math.random() * 0.15;
      var len = 360 * s, half = 0.42;
      var cg = l.createRadialGradient(sx, sy, 10 * s, sx, sy, len);
      cg.addColorStop(0, 'rgba(0,0,0,' + 0.98 * flick + ')');
      cg.addColorStop(0.6, 'rgba(0,0,0,' + 0.85 * flick + ')');
      cg.addColorStop(1, 'rgba(0,0,0,0)');
      l.fillStyle = cg;
      l.beginPath(); l.moveTo(sx, sy); l.arc(sx, sy, len, p.angle - half, p.angle + half); l.closePath(); l.fill();
      l.beginPath(); l.moveTo(sx, sy); l.arc(sx, sy, len * 0.9, p.angle - half * 1.4, p.angle + half * 1.4); l.closePath();
      l.globalAlpha = 0.35; l.fill(); l.globalAlpha = 1;
    }
    l.globalCompositeOperation = 'source-over';
    ctx.drawImage(R.light, 0, 0, W, H);
    /* warm tint inside the light beam */
    if (p.light) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      var wg = ctx.createRadialGradient(sx, sy, 0, sx, sy, 360 * s);
      wg.addColorStop(0, 'rgba(60,50,25,' + 0.25 * flick + ')'); wg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = wg;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.arc(sx, sy, 360 * s, p.angle - 0.42, p.angle + 0.42); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    R.playerScreen = { x: sx, y: sy };
  }

  function drawFog(ctx, g, W, H, s) {
    var ps = R.playerScreen, night = g.nightAmount();
    ctx.save();
    g.fog.forEach(function (f) {
      var fx = W / 2 + (f.x - g.cam.x) * s, fy = H / 2 + (f.y - g.cam.y) * s, fr = f.r * s;
      if (fx < -fr || fy < -fr || fx > W + fr || fy > H + fr) return;
      var gr = ctx.createRadialGradient(fx, fy, 0, fx, fy, fr);
      gr.addColorStop(0, 'rgba(120,135,170,' + (0.05 + night * 0.05) + ')'); gr.addColorStop(1, 'rgba(120,135,170,0)');
      ctx.fillStyle = gr; ctx.fillRect(fx - fr, fy - fr, fr * 2, fr * 2);
    });
    /* far away things fade into fog */
    var near = (190 + (1 - night) * 250) * s, far = (520 + (1 - night) * 300) * s;
    var dg = ctx.createRadialGradient(ps.x, ps.y, near, ps.x, ps.y, far);
    dg.addColorStop(0, 'rgba(10,14,26,0)'); dg.addColorStop(1, 'rgba(10,14,26,' + (0.25 + night * 0.55) + ')');
    ctx.fillStyle = dg; ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  function drawRings(ctx, g, W, H, s) {
    g.rings.forEach(function (r) {
      var k = r.t / r.life;
      var x = W / 2 + (r.x - g.cam.x) * s, y = H / 2 + (r.y - g.cam.y) * s;
      ctx.strokeStyle = r.loud ? 'rgba(255,170,140,' + (0.35 * (1 - k)) + ')' : 'rgba(200,210,255,' + (0.18 * (1 - k)) + ')';
      ctx.lineWidth = r.loud ? 2.5 : 1.5;
      ctx.beginPath(); ctx.arc(x, y, r.max * k * s, 0, 7); ctx.stroke();
    });
  }

  R.drawHideView = function (ctx, g, W, H) { drawHideView(ctx, g, W, H); };
  function drawHideView(ctx, g, W, H) {
    var p = g.player;
    var a = g.hideFade || 0;
    if (a <= 0.01) return;
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = '#020204';
    if (p.hidden === 'bed' || (!p.hidden && g.lastHide === 'bed')) {
      ctx.fillRect(0, 0, W, H * 0.42); ctx.fillRect(0, H * 0.58, W, H * 0.42);
      var gr = ctx.createLinearGradient(0, H * 0.42, 0, H * 0.58);
      gr.addColorStop(0, '#020204'); gr.addColorStop(0.5, 'rgba(2,2,4,0.3)'); gr.addColorStop(1, '#020204');
      ctx.fillStyle = gr; ctx.fillRect(0, H * 0.42, W, H * 0.16);
    } else {
      /* closet: you look out between thin slats */
      ctx.beginPath(); ctx.rect(0, 0, W, H);
      for (var i = 0; i < 6; i++) ctx.rect(W * 0.3, H * (0.3 + i * 0.07), W * 0.4, H * 0.018);
      ctx.fill('evenodd');
    }
    ctx.restore();
  }

  return R;
})();
