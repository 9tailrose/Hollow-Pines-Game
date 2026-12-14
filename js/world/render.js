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

  /* ---------- Shadows (soft: two layers) ---------- */
  function drawShadows(ctx, w, v) {
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    w.buildings.forEach(function (b) { ctx.fillRect(b.x + 16, b.y + 20, b.w, b.h); });
    w.trees.forEach(function (tr) { if (inView(v, tr.x, tr.y, 80)) { ctx.beginPath(); ctx.ellipse(tr.x + 14, tr.y + 18, tr.r * 1.05, tr.r * 0.9, 0, 0, 7); ctx.fill(); } });
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    w.buildings.forEach(function (b) { ctx.fillRect(b.x + 8, b.y + 10, b.w, b.h); });
    w.trees.forEach(function (tr) { if (inView(v, tr.x, tr.y, 80)) { ctx.beginPath(); ctx.ellipse(tr.x + 8, tr.y + 10, tr.r * 0.85, tr.r * 0.75, 0, 0, 7); ctx.fill(); } });
    w.junk.forEach(function (j) { ctx.fillRect(j.x + 6, j.y + 8, j.w, j.h); });
  }

  /* ---------- Buildings ---------- */
  function drawFurniture(ctx, f) {
    var x = f.x, y = f.y, W = f.w, H = f.h;
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x + 4, y + 5, W, H);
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

  function drawBuilding(ctx, b, t) {
    ctx.fillStyle = TX.patterns.floor;
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(b.inner.x, b.inner.y, b.inner.w, 10);
  }
  function drawWalls(ctx, w, b) {
    ctx.fillStyle = TX.patterns.wall;
    w.solids.forEach(function (s) {
      if (s.kind === 'wall' && s.x >= b.x - 1 && s.y >= b.y - 1 && s.x + s.w <= b.x + b.w + 1 && s.y + s.h <= b.y + b.h + 1) {
        ctx.fillRect(s.x, s.y, s.w, s.h);
      }
    });
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 2;
    ctx.strokeRect(b.x, b.y, b.w, b.h); ctx.lineWidth = 1;
    var d = b.door;
    if (d.boarded) {
      ctx.fillStyle = '#5a4530'; ctx.fillRect(d.x, d.y, d.w, d.h);
      ctx.strokeStyle = '#2a1e14'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(d.x - 6, d.y - 4); ctx.lineTo(d.x + d.w + 6, d.y + d.h + 4); ctx.moveTo(d.x - 6, d.y + d.h + 4); ctx.lineTo(d.x + d.w + 6, d.y - 4); ctx.stroke();
      ctx.lineWidth = 1;
    } else if (b.lockable) {
      ctx.fillStyle = '#6b4a2b';
      if (d.locked) {
        ctx.fillRect(d.x, d.y + 2, d.w, d.h - 4);
        ctx.fillStyle = '#c9b06a'; ctx.fillRect(d.x + d.w - 12, d.y + 3, 6, d.h - 6);
      } else {
        /* open: the door swings into the room */
        ctx.save(); ctx.translate(d.x + 2, d.y + d.h / 2);
        ctx.rotate(d.side === 's' ? -1.2 : 1.2);
        ctx.fillRect(0, -3, d.w - 4, 6);
        ctx.restore();
      }
    } else if (!d.open) {
      ctx.fillStyle = '#6b4a2b'; ctx.fillRect(d.x, d.y, d.w, d.h);
    }
  }
  function drawRoof(ctx, b, alpha) {
    if (alpha <= 0) return;
    ctx.save(); ctx.globalAlpha = alpha;
    var x = b.x - 8, y = b.y - 8, W = b.w + 16, H = b.h + 16;
    ctx.fillStyle = TX.patterns.roof; ctx.fillRect(x, y, W, H);
    var g = ctx.createLinearGradient(x, y, x, y + H);
    g.addColorStop(0, 'rgba(255,255,255,0.08)'); g.addColorStop(0.5, 'rgba(0,0,0,0)'); g.addColorStop(0.51, 'rgba(0,0,0,0.28)'); g.addColorStop(1, 'rgba(0,0,0,0.15)');
    ctx.fillStyle = g; ctx.fillRect(x, y, W, H);
    ctx.fillStyle = '#2a211c'; ctx.fillRect(x, y + H / 2 - 3, W, 6);
    ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = 2; ctx.strokeRect(x, y, W, H);
    if (b.id === 'kitchen') { ctx.fillStyle = '#333'; ctx.fillRect(x + W - 50, y + 20, 18, 18); }
    ctx.restore();
  }
  function drawLabel(ctx, b) {
    var d = b.door, lx, ly;
    if (d.side === 's') { lx = d.cx + d.w / 2 + 30; ly = b.y + b.h + 22; }
    else { lx = b.x + b.w + 30; ly = d.cy - d.h / 2 - 18; }
    ctx.fillStyle = '#4a3828'; ctx.fillRect(lx - 2, ly - 4, 4, 18);
    ctx.font = 'bold 11px Georgia, serif';
    var tw = ctx.measureText(b.name).width + 12;
    ctx.fillStyle = '#6a5038'; ctx.fillRect(lx - tw / 2, ly - 18, tw, 16);
    ctx.fillStyle = '#e8dcc0'; ctx.textAlign = 'center'; ctx.fillText(b.name, lx, ly - 6);
  }

  /* ---------- Junk walls (wood and old car parts) ---------- */
  function drawJunk(ctx, j) {
    var horiz = j.w > j.h, len = horiz ? j.w : j.h, seg = 56, rnd = U.rng(j.x * 7 + j.y);
    ctx.save(); ctx.translate(j.x, j.y);
    if (!horiz) { ctx.translate(j.w, 0); ctx.rotate(Math.PI / 2); }
    var th = horiz ? j.h : j.w;
    for (var o = 0; o < len; o += seg) {
      var kind = j.style === 'planks' ? 'plank' : j.style === 'car' ? (rnd() < 0.6 ? 'door' : 'tire') : ['plank', 'door', 'tire'][Math.floor(rnd() * 3)];
      var sw = Math.min(seg, len - o);
      if (kind === 'plank') {
        ctx.fillStyle = TX.patterns.wall; ctx.fillRect(o, 0, sw, th);
        ctx.fillStyle = '#2b1f15'; ctx.fillRect(o, -3, 5, th + 6);
      } else if (kind === 'door') {
        var c = ['#4d5a66', '#6a4a40', '#3e4e40', '#5d5d60'][Math.floor(rnd() * 4)];
        ctx.fillStyle = c; U.roundRect(ctx, o + 1, -2, sw - 2, th + 4, 6); ctx.fill();
        ctx.fillStyle = TX.patterns.metal; ctx.globalAlpha = 0.5; ctx.fillRect(o + 1, -2, sw - 2, th + 4); ctx.globalAlpha = 1;
        ctx.fillStyle = 'rgba(20,30,40,0.9)'; ctx.fillRect(o + 8, 4, sw - 22, th - 8);
        ctx.fillStyle = '#aaa'; ctx.fillRect(o + sw - 12, th / 2 - 2, 7, 3);
      } else {
        ctx.fillStyle = TX.patterns.wall; ctx.fillRect(o, 0, sw, th);
        ctx.fillStyle = '#151515';
        ctx.beginPath(); ctx.arc(o + sw / 2, th / 2, th / 2 + 6, 0, 7); ctx.fill();
        ctx.fillStyle = '#555'; ctx.beginPath(); ctx.arc(o + sw / 2, th / 2, 7, 0, 7); ctx.fill();
      }
    }
    ctx.restore();
  }

  /* ---------- Props ---------- */
  function drawProp(ctx, p, g, t) {
    var x = p.x, y = p.y, i;
    switch (p.kind) {
      case 'campfire':
        for (i = 0; i < 10; i++) { var a = i / 10 * Math.PI * 2; ctx.fillStyle = i % 2 ? '#6f6c68' : '#55524e'; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 20, y + Math.sin(a) * 20, 6, 0, 7); ctx.fill(); }
        ctx.fillStyle = '#3a3633'; ctx.beginPath(); ctx.arc(x, y, 14, 0, 7); ctx.fill();
        ctx.strokeStyle = '#1a1310'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(x - 10, y - 6); ctx.lineTo(x + 10, y + 6); ctx.moveTo(x - 9, y + 7); ctx.lineTo(x + 8, y - 8); ctx.stroke();
        ctx.lineWidth = 1;
        break;
      case 'well':
        ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.arc(x + 8, y + 10, 32, 0, 7); ctx.fill();
        ctx.fillStyle = '#6d6a66'; ctx.beginPath(); ctx.arc(x, y, 30, 0, 7); ctx.fill();
        for (i = 0; i < 14; i++) { var b = i / 14 * Math.PI * 2; ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.moveTo(x + Math.cos(b) * 20, y + Math.sin(b) * 20); ctx.lineTo(x + Math.cos(b) * 30, y + Math.sin(b) * 30); ctx.stroke(); }
        ctx.fillStyle = '#0c141a'; ctx.beginPath(); ctx.arc(x, y, 19, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(120,160,190,0.25)'; ctx.beginPath(); ctx.arc(x - 4, y - 4, 6, 0, 7); ctx.fill();
        ctx.fillStyle = '#4a3322'; ctx.fillRect(x - 36, y - 4, 72, 8);
        ctx.fillRect(x - 38, y - 8, 6, 16); ctx.fillRect(x + 32, y - 8, 6, 16);
        ctx.fillStyle = '#7a6040'; ctx.fillRect(x + 6, y - 12, 12, 10);
        break;
      case 'jobboard':
        ctx.fillStyle = '#3a2a1c'; ctx.fillRect(x - 38, y - 4, 6, 12); ctx.fillRect(x + 32, y - 4, 6, 12);
        ctx.fillStyle = '#6a4c30'; ctx.fillRect(x - 36, y - 8, 72, 14);
        ctx.fillStyle = '#d8d0bc';
        for (i = 0; i < 5; i++) ctx.fillRect(x - 32 + i * 14, y - 6, 10, 9);
        break;
      case 'tally':
        ctx.fillStyle = '#5c4632'; ctx.fillRect(x - 5, y - 40, 10, 80);
        ctx.strokeStyle = 'rgba(230,220,200,0.6)';
        for (i = 0; i < 26; i++) { ctx.beginPath(); ctx.moveTo(x - 3, y - 38 + i * 3); ctx.lineTo(x + 3, y - 38 + i * 3); ctx.stroke(); }
        break;
      case 'garden':
        ctx.fillStyle = '#3b2e22'; ctx.fillRect(p.x, p.y, p.w, p.h);
        for (var row = 0; row < 5; row++) {
          ctx.fillStyle = '#2e241a'; ctx.fillRect(p.x + 14, p.y + 20 + row * 36, p.w - 28, 14);
          for (var c2 = 0; c2 < 9; c2++) {
            var px = p.x + 30 + c2 * 32, py = p.y + 27 + row * 36;
            ctx.strokeStyle = '#6b5a3a'; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - 6, py - 7); ctx.moveTo(px, py); ctx.lineTo(px + 5, py - 8); ctx.moveTo(px, py); ctx.lineTo(px + 1, py - 10); ctx.stroke();
          }
        }
        ctx.lineWidth = 1;
        ctx.strokeStyle = '#5a4430'; ctx.lineWidth = 3; ctx.setLineDash([14, 8]);
        ctx.strokeRect(p.x - 4, p.y - 4, p.w + 8, p.h + 8); ctx.setLineDash([]); ctx.lineWidth = 1;
        ctx.fillStyle = '#3a2a1c';
        for (i = 0; i <= p.w; i += 40) { ctx.fillRect(p.x - 7 + i, p.y - 7, 6, 6); ctx.fillRect(p.x - 7 + i, p.y + p.h + 1, 6, 6); }
        break;
      case 'tower':
        drawTower(ctx, p, g, t, false);
        break;
      case 'towersign':
        ctx.fillStyle = '#3a2a1c'; ctx.fillRect(x - 2, y - 4, 4, 16);
        ctx.fillStyle = '#d9d2c2'; ctx.fillRect(x - 34, y - 22, 68, 22);
        ctx.fillStyle = '#8a1a1a'; ctx.font = 'bold 6.5px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('DO NOT TURN IT', x, y - 13); ctx.fillText('ON AT NIGHT', x, y - 5);
        break;
      case 'radio':
        ctx.fillStyle = '#3d4248'; ctx.fillRect(x - 15, y - 10, 30, 20);
        ctx.fillStyle = '#222'; ctx.fillRect(x - 11, y - 6, 12, 12);
        ctx.fillStyle = g.radioOn ? (Math.sin(t * 10) > 0 ? '#f33' : '#600') : '#400';
        ctx.beginPath(); ctx.arc(x + 8, y - 3, 3, 0, 7); ctx.fill();
        ctx.strokeStyle = '#999'; ctx.beginPath(); ctx.moveTo(x + 12, y - 10); ctx.lineTo(x + 18, y - 26); ctx.stroke();
        break;
      case 'log':
        ctx.save(); ctx.translate(x, y); ctx.rotate(p.a || 0);
        ctx.fillStyle = 'rgba(0,0,0,0.3)'; U.roundRect(ctx, -34, -7, 72, 20, 9); ctx.fill();
        ctx.fillStyle = '#4e3826'; U.roundRect(ctx, -36, -10, 72, 20, 9); ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.moveTo(-30, -3); ctx.lineTo(30, -3); ctx.moveTo(-28, 4); ctx.lineTo(26, 4); ctx.stroke();
        ctx.fillStyle = '#8a6a48'; ctx.beginPath(); ctx.ellipse(34, 0, 4, 9, 0, 0, 7); ctx.fill();
        ctx.restore();
        break;
      case 'rock':
        ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(x + 5, y + 6, 22, 17, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#5e5f60'; ctx.beginPath(); ctx.ellipse(x, y, 22, 17, 0.3, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.beginPath(); ctx.ellipse(x - 6, y - 5, 9, 6, 0.3, 0, 7); ctx.fill();
        break;
      case 'crate':
        ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x - 13, y - 12, 34, 34);
        ctx.fillStyle = '#7a5a38'; ctx.fillRect(x - 17, y - 17, 34, 34);
        ctx.strokeStyle = '#4a3420'; ctx.lineWidth = 3; ctx.strokeRect(x - 15, y - 15, 30, 30);
        ctx.beginPath(); ctx.moveTo(x - 15, y - 15); ctx.lineTo(x + 15, y + 15); ctx.stroke(); ctx.lineWidth = 1;
        break;
      case 'tire':
        ctx.fillStyle = '#121212'; ctx.beginPath(); ctx.arc(x, y, 15, 0, 7); ctx.fill();
        ctx.fillStyle = '#3a3a3a'; ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fill();
        break;
      case 'cardoor':
        ctx.save(); ctx.translate(x, y); ctx.rotate(0.3);
        ctx.fillStyle = '#5a3e3a'; U.roundRect(ctx, -30, -10, 60, 20, 5); ctx.fill();
        ctx.fillStyle = TX.patterns.metal; ctx.globalAlpha = 0.5; ctx.fillRect(-30, -10, 60, 20); ctx.globalAlpha = 1;
        ctx.fillStyle = '#1a2026'; ctx.fillRect(-22, -6, 30, 12);
        ctx.restore();
        break;
    }
  }

  function drawTower(ctx, p, g, t, top) {
    var x = p.x, y = p.y, W = p.w, H = p.h;
    var ox = -40, oy = -70; /* the top seems to lean toward the camera to show height */
    if (!top) {
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + W, y); ctx.lineTo(x + W + 160, y + H + 120); ctx.lineTo(x + 160, y + H + 120); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#2a2b2e'; ctx.fillRect(x, y, 12, 12); ctx.fillRect(x + W - 12, y, 12, 12); ctx.fillRect(x, y + H - 12, 12, 12); ctx.fillRect(x + W - 12, y + H - 12, 12, 12);
      ctx.strokeStyle = '#55585e'; ctx.lineWidth = 2;
      ctx.strokeRect(x + 6, y + 6, W - 12, H - 12);
      ctx.beginPath(); ctx.moveTo(x + 6, y + 6); ctx.lineTo(x + W - 6, y + H - 6); ctx.moveTo(x + W - 6, y + 6); ctx.lineTo(x + 6, y + H - 6); ctx.stroke();
      ctx.lineWidth = 1;
      return;
    }
    var cx = x + W / 2, cy = y + H / 2, tx = cx + ox, ty = cy + oy;
    ctx.strokeStyle = '#4a4d52'; ctx.lineWidth = 3;
    [[x + 6, y + 6], [x + W - 6, y + 6], [x + 6, y + H - 6], [x + W - 6, y + H - 6]].forEach(function (q) {
      ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.lineTo(tx + (q[0] - cx) * 0.3, ty + (q[1] - cy) * 0.3); ctx.stroke();
    });
    ctx.lineWidth = 1.5;
    for (var i = 1; i < 4; i++) {
      var k = i / 4, s = 1 - k * 0.7;
      ctx.strokeRect(cx + ox * k - W / 2 * s + 6, cy + oy * k - H / 2 * s + 6, (W - 12) * s, (H - 12) * s);
    }
    ctx.fillStyle = '#3a3d42'; ctx.fillRect(tx - 16, ty - 16, 32, 32);
    ctx.strokeStyle = '#777'; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx - 20, ty - 50); ctx.stroke();
    ctx.fillStyle = g.radioOn && Math.sin(t * 6) > 0 ? '#ff3a2a' : '#5a1a14';
    ctx.beginPath(); ctx.arc(tx - 20, ty - 50, 4, 0, 7); ctx.fill();
    ctx.lineWidth = 1;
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
    }
  }

  function drawTreeTop(ctx, tr, p) {
    var d = U.dist(tr.x, tr.y, p.x, p.y);
    ctx.save();
    ctx.globalAlpha = d < tr.r + 6 ? 0.45 : 1;
    ctx.translate(tr.x, tr.y); ctx.rotate(tr.rot);
    ctx.drawImage(TX.pines[tr.s], -tr.r, -tr.r, tr.r * 2, tr.r * 2);
    ctx.restore();
  }

  /* ---------- Main draw ---------- */
  R.draw = function (ctx, g, W, H, dpr) {
    var w = g.world, p = g.player, cam = g.cam, s = cam.scale, t = g.realTime;
    var shx = g.shake ? (Math.random() - 0.5) * g.shake : 0, shy = g.shake ? (Math.random() - 0.5) * g.shake : 0;
    var v = { x: cam.x - W / 2 / s - 60, y: cam.y - H / 2 / s - 60, w: W / s + 120, h: H / s + 120 };
    var inside = w.buildingAt(p.x, p.y);

    ctx.save();
    ctx.translate(W / 2 + shx, H / 2 + shy); ctx.scale(s, s); ctx.translate(-cam.x, -cam.y);
    drawGround(ctx, w, v, t);
    w.props.forEach(function (pr) { if (pr.kind === 'garden') drawProp(ctx, pr, g, t); });
    drawShadows(ctx, w, v);
    w.buildings.forEach(function (b) { drawBuilding(ctx, b, t); });
    w.furniture.forEach(function (f) { drawFurniture(ctx, f); });
    w.buildings.forEach(function (b) { drawWalls(ctx, w, b); });
    w.junk.forEach(function (j) { drawJunk(ctx, j); });
    w.props.forEach(function (pr) { if (pr.kind !== 'garden' && inView(v, pr.x, pr.y, 200)) drawProp(ctx, pr, g, t); });
    w.inter.forEach(function (it) { if (inView(v, it.x, it.y, 40)) drawInteractable(ctx, it, t); });
    p.draw(ctx);
    var lit = p.light && U.dist(p.x, p.y, g.creature.x, g.creature.y) < 340 && Math.abs(U.angleDiff(p.angle, Math.atan2(g.creature.y - p.y, g.creature.x - p.x))) < 0.5;
    var crIn = w.buildingAt(g.creature.x, g.creature.y);
    if (!crIn || crIn === inside) g.creature.draw(ctx, lit);
    w.buildings.forEach(function (b) {
      b.roofAlpha = U.lerp(b.roofAlpha === undefined ? 1 : b.roofAlpha, b === inside ? 0 : 1, 0.15);
      drawRoof(ctx, b, b.roofAlpha);
      drawLabel(ctx, b);
    });
    w.trees.forEach(function (tr) { if (inView(v, tr.x, tr.y, 70)) drawTreeTop(ctx, tr, p); });
    w.props.forEach(function (pr) { if (pr.kind === 'tower') drawTower(ctx, pr, g, t, true); });
    ctx.restore();

    drawLight(ctx, g, W, H, dpr, shx, shy);
    drawFog(ctx, g, W, H, s);
    drawRings(ctx, g, W, H, s);
    drawHideView(ctx, g, W, H);
  };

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
      var tw = g.world.props.filter(function (q) { return q.kind === 'tower'; })[0];
      if (tw) {
        var rx = W / 2 + (tw.x + 5 - g.cam.x) * s, ry = H / 2 + (tw.y - 25 - g.cam.y) * s;
        var rg = l.createRadialGradient(rx, ry, 0, rx, ry, 90 * s);
        rg.addColorStop(0, 'rgba(0,0,0,' + (0.4 + 0.3 * Math.sin(g.realTime * 6)) + ')'); rg.addColorStop(1, 'rgba(0,0,0,0)');
        l.fillStyle = rg; l.fillRect(rx - 90 * s, ry - 90 * s, 180 * s, 180 * s);
      }
    }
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
