/* Hollow Pines - textures drawn with code (grass, wood, water, dirt ...). */
var HP = (window.HP = window.HP || {});

HP.textures = (function () {
  var T = { patterns: {}, sprites: {} };
  var rnd = HP.util.rng(1234);

  function canvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }
  function rgb(r, g, b, a) { return 'rgba(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ',' + (a === undefined ? 1 : a) + ')'; }

  function grass() {
    var c = canvas(160, 160), x = c.getContext('2d');
    x.fillStyle = '#34482b'; x.fillRect(0, 0, 160, 160);
    for (var i = 0; i < 40; i++) {
      x.fillStyle = rgb(40 + rnd() * 20, 60 + rnd() * 25, 32 + rnd() * 12, 0.5);
      x.beginPath(); x.arc(rnd() * 160, rnd() * 160, 6 + rnd() * 14, 0, 7); x.fill();
    }
    for (i = 0; i < 700; i++) {
      var px = rnd() * 160, py = rnd() * 160, l = 2 + rnd() * 5;
      x.strokeStyle = rnd() < 0.5 ? rgb(70 + rnd() * 30, 95 + rnd() * 30, 50, 0.7) : rgb(25, 38, 20, 0.7);
      x.lineWidth = 1;
      x.beginPath(); x.moveTo(px, py); x.lineTo(px + rnd() * 2 - 1, py - l); x.stroke();
    }
    return c;
  }

  function dirt() {
    var c = canvas(128, 128), x = c.getContext('2d');
    x.fillStyle = '#5b4a37'; x.fillRect(0, 0, 128, 128);
    for (var i = 0; i < 500; i++) {
      x.fillStyle = rnd() < 0.5 ? 'rgba(40,30,20,0.5)' : 'rgba(120,100,75,0.4)';
      x.fillRect(rnd() * 128, rnd() * 128, 1 + rnd() * 2, 1 + rnd() * 2);
    }
    for (i = 0; i < 12; i++) {
      x.fillStyle = 'rgba(110,105,95,0.8)';
      x.beginPath(); x.ellipse(rnd() * 128, rnd() * 128, 2 + rnd() * 3, 1.5 + rnd() * 2, rnd() * 3, 0, 7); x.fill();
    }
    return c;
  }

  function planks(base, w, h, vertical) {
    var c = canvas(w, h), x = c.getContext('2d');
    var pw = 16, n = (vertical ? w : h) / pw;
    for (var i = 0; i < n; i++) {
      var shade = 0.8 + rnd() * 0.35;
      x.fillStyle = rgb(base[0] * shade, base[1] * shade, base[2] * shade);
      if (vertical) x.fillRect(i * pw, 0, pw, h); else x.fillRect(0, i * pw, w, pw);
      x.strokeStyle = 'rgba(0,0,0,0.25)';
      for (var g = 0; g < 6; g++) {
        x.beginPath();
        var o = i * pw + 2 + rnd() * (pw - 4);
        if (vertical) { x.moveTo(o, rnd() * h); x.lineTo(o + rnd() * 2 - 1, rnd() * h); }
        else { x.moveTo(rnd() * w, o); x.lineTo(rnd() * w, o + rnd() * 2 - 1); }
        x.stroke();
      }
      x.fillStyle = 'rgba(0,0,0,0.55)';
      if (vertical) x.fillRect(i * pw, 0, 1.5, h); else x.fillRect(0, i * pw, w, 1.5);
      var cut = rnd() * (vertical ? h : w);
      if (vertical) x.fillRect(i * pw, cut, pw, 1.5); else x.fillRect(cut, i * pw, 1.5, pw);
      x.fillStyle = 'rgba(20,15,10,0.6)';
      x.beginPath(); x.arc(vertical ? i * pw + 8 : rnd() * w, vertical ? rnd() * h : i * pw + 8, 1.2, 0, 7); x.fill();
    }
    return c;
  }

  function roof() {
    var c = canvas(64, 64), x = c.getContext('2d');
    x.fillStyle = '#3b302b'; x.fillRect(0, 0, 64, 64);
    for (var row = 0; row < 8; row++) {
      for (var col = 0; col < 5; col++) {
        var off = row % 2 ? 7 : 0, s = 0.75 + rnd() * 0.4;
        x.fillStyle = rgb(70 * s, 58 * s, 52 * s);
        x.fillRect(col * 14 + off - 7, row * 8, 13, 7);
        x.fillStyle = 'rgba(0,0,0,0.35)';
        x.fillRect(col * 14 + off - 7, row * 8 + 6, 13, 1.5);
      }
    }
    for (var i = 0; i < 30; i++) { x.fillStyle = 'rgba(70,90,50,0.35)'; x.fillRect(rnd() * 64, rnd() * 64, 2, 2); }
    return c;
  }

  function water() {
    var c = canvas(128, 128), x = c.getContext('2d');
    x.fillStyle = '#1a3543'; x.fillRect(0, 0, 128, 128);
    for (var i = 0; i < 60; i++) {
      x.strokeStyle = rnd() < 0.6 ? 'rgba(120,170,190,0.18)' : 'rgba(5,15,25,0.3)';
      x.lineWidth = 1 + rnd();
      var px = rnd() * 128, py = rnd() * 128, l = 6 + rnd() * 16;
      x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + l / 2, py - 2, px + l, py); x.stroke();
    }
    return c;
  }

  function sand() {
    var c = canvas(96, 96), x = c.getContext('2d');
    x.fillStyle = '#6b6047'; x.fillRect(0, 0, 96, 96);
    for (var i = 0; i < 400; i++) { x.fillStyle = rnd() < 0.5 ? 'rgba(40,35,25,0.4)' : 'rgba(150,140,110,0.3)'; x.fillRect(rnd() * 96, rnd() * 96, 1.5, 1.5); }
    return c;
  }

  /* Old cracked asphalt for the road. */
  function asphalt() {
    var c = canvas(96, 96), x = c.getContext('2d');
    x.fillStyle = '#2c2c2f'; x.fillRect(0, 0, 96, 96);
    for (var i = 0; i < 500; i++) { x.fillStyle = rnd() < 0.5 ? 'rgba(0,0,0,0.35)' : 'rgba(140,140,140,0.18)'; x.fillRect(rnd() * 96, rnd() * 96, 1.5, 1.5); }
    x.strokeStyle = 'rgba(0,0,0,0.5)'; x.lineWidth = 1;
    for (var k = 0; k < 3; k++) {
      var px = rnd() * 96, py = rnd() * 96;
      x.beginPath(); x.moveTo(px, py);
      for (var s = 0; s < 4; s++) { px += (rnd() - 0.5) * 24; py += (rnd() - 0.5) * 24; x.lineTo(px, py); }
      x.stroke();
    }
    return c;
  }

  function metal() {
    var c = canvas(64, 64), x = c.getContext('2d');
    x.fillStyle = '#5a6067'; x.fillRect(0, 0, 64, 64);
    for (var i = 0; i < 25; i++) {
      x.fillStyle = 'rgba(120,60,30,' + (0.2 + rnd() * 0.4) + ')';
      x.beginPath(); x.arc(rnd() * 64, rnd() * 64, 1 + rnd() * 5, 0, 7); x.fill();
    }
    return c;
  }

  /* Top-down pine tree: layers of dark needles. */
  function pine(seed, size) {
    var r = HP.util.rng(seed), c = canvas(size, size), x = c.getContext('2d'), m = size / 2;
    var layers = 4;
    for (var L = 0; L < layers; L++) {
      var rad = m * (1 - L * 0.2), spikes = 9 + L * 2, k = 0.55 + L * 0.04;
      var shade = 0.55 + L * 0.16;
      x.fillStyle = rgb(28 * shade, 58 * shade, 36 * shade);
      x.beginPath();
      for (var i = 0; i <= spikes * 2; i++) {
        var a = i / (spikes * 2) * Math.PI * 2 + L * 0.4;
        var rr = (i % 2 ? rad * k : rad) * (0.9 + r() * 0.12);
        x.lineTo(m + Math.cos(a) * rr, m + Math.sin(a) * rr);
      }
      x.closePath(); x.fill();
      x.strokeStyle = 'rgba(0,0,0,0.25)'; x.stroke();
    }
    x.fillStyle = 'rgba(90,70,45,0.9)'; x.beginPath(); x.arc(m, m, size * 0.04, 0, 7); x.fill();
    return c;
  }

  /* Side view pine: a trunk and layers of needles. Light comes from the left. */
  var PW = 120, PH = 204;
  function pineSide(seed) {
    var r = HP.util.rng(seed), c = canvas(PW, PH), x = c.getContext('2d'), m = PW / 2;
    var tg = x.createLinearGradient(m - 7, 0, m + 7, 0);
    tg.addColorStop(0, '#5a4330'); tg.addColorStop(1, '#2a1d14');
    x.fillStyle = tg; x.fillRect(m - 7, 150, 14, PH - 150);
    var tiers = 5;
    for (var i = 0; i < tiers; i++) {
      var bottom = 178 - i * 30 + r() * 4, top = bottom - 58, hw = (58 - i * 10) * (0.92 + r() * 0.12);
      var g = x.createLinearGradient(m - hw, 0, m + hw, 0);
      var lift = 0.85 + i * 0.05;
      g.addColorStop(0, rgb(52 * lift, 92 * lift, 58 * lift));
      g.addColorStop(0.45, rgb(32 * lift, 64 * lift, 40 * lift));
      g.addColorStop(1, rgb(14, 30, 20));
      x.fillStyle = g;
      x.beginPath();
      x.moveTo(m + (r() - 0.5) * 3, top);
      var n = 7;
      for (var k = 0; k <= n; k++) {
        var px = m + hw - (k / n) * hw * 2;
        var droop = (k % 2 === 0) ? 6 + r() * 6 : -2 + r() * 3;
        if (k === 0) x.lineTo(m + hw, bottom + droop - 4); else x.lineTo(px, bottom + droop);
      }
      x.closePath(); x.fill();
      x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 1.2; x.stroke();
      for (var s = 0; s < 26; s++) {
        var sx = m + (r() - 0.5) * hw * 1.6, sy = top + 14 + r() * (bottom - top - 14);
        if (Math.abs(sx - m) > (sy - top) / (bottom - top) * hw) continue;
        x.strokeStyle = sx < m ? 'rgba(120,160,110,0.35)' : 'rgba(0,10,5,0.35)';
        x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + (sx < m ? -4 : 4), sy + 3); x.stroke();
      }
    }
    return c;
  }

  T.init = function (ctx) {
    T.pinesSide = [];
    for (var j = 0; j < 4; j++) T.pinesSide.push(pineSide(301 + j * 17));
    T.pineAspect = PH / PW;
    T.sprites.grass = grass();
    T.sprites.dirt = dirt();
    T.sprites.floor = planks([110, 78, 50], 128, 128, false);
    T.sprites.wall = planks([70, 50, 34], 64, 64, true);
    T.sprites.roof = roof();
    T.sprites.water = water();
    T.sprites.sand = sand();
    T.sprites.metal = metal();
    T.sprites.asphalt = asphalt();
    T.sprites.boards = planks([95, 75, 55], 64, 64, false);
    T.pines = [];
    for (var i = 0; i < 5; i++) T.pines.push(pine(77 + i * 13, 128));
    Object.keys(T.sprites).forEach(function (k) {
      T.patterns[k] = ctx.createPattern(T.sprites[k], 'repeat');
    });
  };

  return T;
})();
