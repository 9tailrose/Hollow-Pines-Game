/* Hollow Pines - the intro cutscene (bus -> dark -> crash sounds -> wake up in camp)
 * and the title screen background. Everything is drawn with code. */
var HP = (window.HP = window.HP || {});

HP.intro = (function () {
  var I = { t: 0, done: false, cues: null, onDone: null };
  var VW = 960, VH = 540, U = HP.util;

  var students = [
    { seat: 0, shirt: '#3f7fbf', skin: '#e0b48c', hair: '#2a1a10', hairStyle: 0 },
    { seat: 1, shirt: '#e0b030', skin: '#8d5a3b', hair: '#111', hairStyle: 1 },
    { seat: 2, shirt: '#8e2f2c', skin: '#c99b78', hair: '#3a2518', hairStyle: 0, hero: true },
    { seat: 3, shirt: '#4caf6a', skin: '#f1c9a5', hair: '#a0602a', hairStyle: 2 },
    { seat: 4, shirt: '#9a5ab0', skin: '#6b4430', hair: '#1a1010', hairStyle: 1 }
  ];
  var bubbles = [
    { t: 1.8, who: 0, text: 'Are we there yet?' },
    { t: 3.4, who: 3, text: 'Ha ha ha!', laugh: true },
    { t: 5.0, who: 1, text: 'Look! A deer!' },
    { t: 6.6, who: 4, text: 'Catch!' },
    { t: 8.2, who: 0, text: 'Best trip ever!' },
    { t: 9.6, who: 3, text: 'Want to play cards?' }
  ];

  function seatX(i) { return 130 + i * 165; }

  I.start = function (onDone) {
    I.t = 0; I.done = false; I.onDone = onDone;
    HP.audio.startBusMusic();
    HP.audio.startEngine();
    I.cues = [
      { t: 0.2, f: function () { HP.ui.caption('A school trip. Somewhere deep in the mountains.'); } },
      { t: 4.5, f: function () { HP.ui.caption(''); } },
      { t: 10.8, f: function () { HP.ui.caption('You feel sleepy. You close your eyes for a minute...'); } },
      { t: 13, f: function () { HP.audio.setLoopGain('engine', 0, 2); } },
      { t: 15, f: function () { HP.audio.stopBusMusic(); HP.audio.stopLoop('engine', 0.2); HP.ui.caption(''); } },
      { t: 15.6, f: function () { HP.ui.caption('[ tires screech ]'); HP.audio.tireScreech(); } },
      { t: 16.8, f: function () { HP.ui.caption('[ screams ]'); HP.audio.screams(); } },
      { t: 18.0, f: function () { HP.ui.caption('[ CRASH ]'); HP.audio.crash(); } },
      { t: 18.6, f: function () { HP.ui.caption('[ glass breaking ]'); HP.audio.glass(); } },
      { t: 20.6, f: function () { HP.ui.caption('[ silence ]'); HP.audio.ringing(); } },
      { t: 24.0, f: function () { HP.ui.caption(''); HP.audio.startWind(0.15); } },
      { t: 25.5, f: function () { HP.audio.chirp(0); HP.audio.chirp(0.3); } },
      { t: 27.5, f: function () { HP.ui.caption('Where... is everyone?'); } },
      { t: 31.5, f: function () { I.finish(); } }
    ];
    bubbles.forEach(function (b) {
      I.cues.push({ t: b.t, f: function () { HP.audio.chatter((seatX(students[b.who].seat) / VW) * 2 - 1, b.laugh); } });
    });
    I.cues.sort(function (a, b) { return a.t - b.t; });
    HP.ui.$('skipBtn').classList.remove('hidden');
  };

  I.finish = function () {
    if (I.done) return;
    I.done = true;
    HP.audio.stopBusMusic();
    HP.audio.stopLoop('engine', 0.2);
    HP.ui.caption('');
    HP.ui.$('skipBtn').classList.add('hidden');
    if (I.onDone) I.onDone();
  };

  I.update = function (dt) {
    if (I.done) return;
    I.t += dt;
    while (I.cues.length && I.cues[0].t <= I.t) I.cues.shift().f();
  };

  /* ---- Drawing ---- */
  function drawStudent(ctx, s, t, x, y) {
    var bob = Math.sin(t * 9 + s.seat) * 1.5 + Math.sin(t * 2.3 + s.seat) * 1;
    var talking = bubbles.some(function (b) { return b.who === s.seat && t > b.t && t < b.t + 1.5; });
    var asleep = s.hero && t > 11.5;
    var lean = asleep ? Math.min(1, (t - 11.5) / 1.5) * 0.25 : 0;
    var laugh = bubbles.some(function (b) { return b.who === s.seat && b.laugh && t > b.t && t < b.t + 1.5; });
    ctx.save();
    ctx.translate(x, y + bob);
    /* body */
    ctx.fillStyle = s.shirt;
    U.roundRect(ctx, -30, -10, 60, 80, 18); ctx.fill();
    /* arm (one waves when talking) */
    ctx.strokeStyle = s.shirt; ctx.lineWidth = 12; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(20, 10);
    if (talking && !laugh) ctx.lineTo(40 + Math.sin(t * 12) * 6, -20); else ctx.lineTo(35, 40);
    ctx.stroke();
    /* head */
    ctx.rotate(lean - (laugh ? 0.15 + Math.sin(t * 20) * 0.05 : 0));
    ctx.fillStyle = s.skin;
    ctx.beginPath(); ctx.arc(0, -38, 24, 0, 7); ctx.fill();
    ctx.fillStyle = s.hair;
    ctx.beginPath();
    if (s.hairStyle === 0) ctx.arc(-4, -44, 24, Math.PI * 0.9, Math.PI * 2.05);
    else if (s.hairStyle === 1) { ctx.arc(-2, -46, 22, Math.PI, Math.PI * 2); ctx.rect(-26, -48, 10, 24); }
    else { ctx.arc(-4, -42, 26, Math.PI * 0.8, Math.PI * 2.1); ctx.rect(-30, -44, 12, 40); }
    ctx.fill();
    /* face looks to the right (front of the bus) */
    ctx.fillStyle = '#1a1a1a';
    if (asleep) {
      ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(10, -38, 4, 0.2, Math.PI - 0.2); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(10, -40, 3, 0, 7); ctx.fill();
    }
    ctx.strokeStyle = '#5a2a20'; ctx.lineWidth = 2;
    ctx.beginPath();
    if (talking) { ctx.ellipse(16, -27, 4, 2 + Math.abs(Math.sin(t * 18)) * 3, 0, 0, 7); }
    else ctx.arc(14, -30, 4, 0.1, Math.PI * 0.8);
    ctx.stroke();
    ctx.restore();
    if (asleep && t > 12.2) {
      ctx.fillStyle = 'rgba(255,255,255,' + (0.5 + Math.sin(t * 3) * 0.3) + ')';
      ctx.font = 'bold 18px Georgia'; ctx.fillText('z', x + 30, y - 80 - (t * 10 % 20)); ctx.fillText('z', x + 42, y - 95 - (t * 10 % 20));
    }
  }

  function drawBubble(ctx, x, y, text, k) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, k * 4, (1 - k) * 4);
    ctx.font = '16px "Trebuchet MS", sans-serif';
    var w = ctx.measureText(text).width + 24;
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#333'; ctx.lineWidth = 2;
    U.roundRect(ctx, x - w / 2, y - 34, w, 30, 12); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 6, y - 5); ctx.lineTo(x, y + 8); ctx.lineTo(x + 6, y - 5); ctx.fill();
    ctx.fillStyle = '#222'; ctx.textAlign = 'center'; ctx.fillText(text, x, y - 14);
    ctx.restore();
  }

  function drawBus(ctx, t) {
    var shake = Math.sin(t * 30) * 0.8;
    ctx.save(); ctx.translate(0, shake);
    /* outside, seen through the windows */
    var sky = ctx.createLinearGradient(0, 60, 0, 250);
    sky.addColorStop(0, '#7fb8e0'); sky.addColorStop(1, '#d8eef7');
    ctx.fillStyle = sky; ctx.fillRect(0, 60, VW, 190);
    ctx.fillStyle = '#7f9fb0';
    for (var h = 0; h < 6; h++) { var hx = ((h * 260 - t * 20) % 1560 + 1560) % 1560 - 300; ctx.beginPath(); ctx.moveTo(hx, 250); ctx.lineTo(hx + 180, 140); ctx.lineTo(hx + 360, 250); ctx.fill(); }
    for (var i = 0; i < 14; i++) {
      var tx = ((i * 97 - t * 260) % 1360 + 1360) % 1360 - 200;
      var th = 70 + (i * 37 % 50);
      ctx.fillStyle = i % 2 ? '#2f5a35' : '#3a6b3e';
      ctx.beginPath(); ctx.moveTo(tx, 250); ctx.lineTo(tx + 25, 250 - th); ctx.lineTo(tx + 50, 250); ctx.fill();
    }
    /* bus wall and windows */
    ctx.fillStyle = '#e6d9b0';
    ctx.fillRect(0, 0, VW, 60);
    ctx.fillRect(0, 250, VW, 220);
    for (var w = 0; w <= 6; w++) ctx.fillRect(w * 165 - 14, 60, 28, 190);
    ctx.strokeStyle = '#a89a70'; ctx.lineWidth = 4;
    for (w = 0; w < 6; w++) ctx.strokeRect(w * 165 + 14, 64, 137, 182);
    ctx.fillStyle = '#c8b88a'; ctx.fillRect(0, 250, VW, 12);
    ctx.fillStyle = '#5a5550'; ctx.fillRect(0, 470, VW, 70);
    ctx.fillStyle = '#4a4540'; for (var f = 0; f < VW; f += 40) ctx.fillRect(f, 470, 2, 70);
    /* students and seats */
    students.forEach(function (s) {
      var x = seatX(s.seat);
      ctx.fillStyle = '#2f4f80'; U.roundRect(ctx, x - 60, 300, 26, 170, 10); ctx.fill();
      drawStudent(ctx, s, t, x, 350);
      ctx.fillStyle = '#365a92'; U.roundRect(ctx, x - 50, 400, 110, 40, 10); ctx.fill();
      ctx.fillStyle = '#2f4f80'; U.roundRect(ctx, x + 50, 300, 26, 170, 10); ctx.fill();
      ctx.fillStyle = '#888'; ctx.fillRect(x + 56, 290, 14, 12);
    });
    /* a paper ball flies from one student to another */
    if (t > 6.6 && t < 7.6) {
      var k = (t - 6.6), bx = U.lerp(seatX(4), seatX(1), k), by = 320 - Math.sin(k * Math.PI) * 140;
      ctx.fillStyle = '#f4f4f0'; ctx.beginPath(); ctx.arc(bx, by, 8, 0, 7); ctx.fill();
    }
    /* cards in student 3's hands */
    if (t > 9.6) { ctx.fillStyle = '#fff'; ctx.fillRect(seatX(3) + 32, 360, 14, 20); ctx.fillStyle = '#c33'; ctx.fillRect(seatX(3) + 36, 364, 4, 4); }
    bubbles.forEach(function (b) {
      if (t > b.t && t < b.t + 1.5) drawBubble(ctx, seatX(students[b.who].seat) + 10, 270, b.text, (t - b.t) / 1.5);
    });
    ctx.restore();
  }

  function drawCamp(ctx, t, k) {
    var sky = ctx.createLinearGradient(0, 0, 0, VH);
    sky.addColorStop(0, '#2a2350'); sky.addColorStop(0.5, '#a0505a'); sky.addColorStop(0.75, '#e09a60'); sky.addColorStop(1, '#3a2a28');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, VW, VH);
    /* far pines */
    for (var i = 0; i < 30; i++) {
      var x = i * 36 - 20, h = 120 + (i * 53 % 90);
      ctx.fillStyle = '#1e1a2a';
      ctx.beginPath(); ctx.moveTo(x, 380); ctx.lineTo(x + 22, 380 - h); ctx.lineTo(x + 44, 380); ctx.fill();
    }
    ctx.fillStyle = '#16131c'; ctx.fillRect(0, 375, VW, VH - 375);
    /* cabin silhouette */
    ctx.fillStyle = '#100e14';
    ctx.fillRect(640, 300, 180, 90); ctx.beginPath(); ctx.moveTo(625, 305); ctx.lineTo(730, 240); ctx.lineTo(835, 305); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(700, 330, 30, 40);
    /* camp arch and sign */
    ctx.fillStyle = '#2a1e16';
    ctx.fillRect(210, 190, 18, 220); ctx.fillRect(470, 190, 18, 220);
    ctx.fillRect(195, 185, 310, 16);
    ctx.save(); ctx.translate(350, 230); ctx.rotate(-0.06);
    ctx.fillStyle = '#5a4430'; ctx.fillRect(-120, -26, 240, 52);
    ctx.fillStyle = '#e8d8b0'; ctx.font = 'bold 26px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('HOLLOW PINES', 0, 9);
    ctx.font = '11px Georgia'; ctx.fillText('SUMMER CAMP', 0, 22);
    ctx.restore();
    /* ground in front, grass blades */
    ctx.fillStyle = '#0c0a10'; ctx.fillRect(0, 470, VW, 70);
    for (var g = 0; g < 80; g++) {
      var gx = g * 12, sw = Math.sin(t * 2 + g) * 3;
      ctx.strokeStyle = '#0a080c'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(gx, 540); ctx.lineTo(gx + sw, 470 - (g * 17 % 30)); ctx.stroke();
    }
    /* eyes opening: two eyelids */
    var open = k;
    var blink = (t > 26.4 && t < 26.6) || (t > 27.1 && t < 27.25) ? 0.1 : 1;
    open = open * blink;
    var lid = (VH / 2) * (1 - open);
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(VW, 0); ctx.lineTo(VW, lid); ctx.quadraticCurveTo(VW / 2, lid + 60 * open, 0, lid); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, VH); ctx.lineTo(VW, VH); ctx.lineTo(VW, VH - lid); ctx.quadraticCurveTo(VW / 2, VH - lid - 60 * open, 0, VH - lid); ctx.fill();
  }

  I.draw = function (ctx, W, H) {
    var t = I.t;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    var s = Math.min(W / VW, H / VH);
    ctx.save();
    ctx.translate((W - VW * s) / 2, (H - VH * s) / 2); ctx.scale(s, s);
    ctx.beginPath(); ctx.rect(0, 0, VW, VH); ctx.clip();
    if (t < 15) {
      drawBus(ctx, t);
      var a = 0;
      if (t < 1.5) a = 1 - t / 1.5;
      if (t > 12.5) a = Math.min(1, (t - 12.5) / 2);
      if (a > 0) { ctx.fillStyle = 'rgba(0,0,0,' + a + ')'; ctx.fillRect(0, 0, VW, VH); }
    } else if (t > 24.5) {
      var k = U.clamp((t - 24.8) / 2.5, 0, 1);
      var blur = Math.max(0, 6 - (t - 24.5) * 1.5);
      if (blur > 0.2) ctx.filter = 'blur(' + blur.toFixed(1) + 'px)';
      drawCamp(ctx, t, k);
      ctx.filter = 'none';
      if (t > 30.5) { ctx.fillStyle = 'rgba(0,0,0,' + Math.min(1, t - 30.5) + ')'; ctx.fillRect(0, 0, VW, VH); }
    }
    ctx.restore();
  };

  return I;
})();

/* ---------- Title screen background: moon, pines, drifting fog ---------- */
HP.titleBg = {
  t: 0,
  update: function (dt) { this.t += dt; },
  draw: function (ctx, W, H) {
    var t = this.t;
    var sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#05070f'); sky.addColorStop(1, '#141a2c');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    var mx = W * 0.75, my = H * 0.22, mr = Math.min(W, H) * 0.07;
    var glow = ctx.createRadialGradient(mx, my, mr * 0.5, mx, my, mr * 5);
    glow.addColorStop(0, 'rgba(170,190,230,0.25)'); glow.addColorStop(1, 'rgba(170,190,230,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#c8d2e8'; ctx.beginPath(); ctx.arc(mx, my, mr, 0, 7); ctx.fill();
    for (var layer = 0; layer < 3; layer++) {
      var base = H * (0.62 + layer * 0.12), c = 10 + layer * 6;
      ctx.fillStyle = 'rgb(' + (c - 4) + ',' + c + ',' + (c + 8) + ')';
      for (var i = -1; i < W / 40 + 2; i++) {
        var x = i * 44 + (layer * 23) - ((t * (3 + layer * 4)) % 44), h = H * 0.18 + ((i * 37 + layer * 11) % 7) * H * 0.02;
        ctx.beginPath(); ctx.moveTo(x - 26, base); ctx.lineTo(x, base - h); ctx.lineTo(x + 26, base); ctx.fill();
      }
      ctx.fillRect(0, base - 2, W, H - base + 2);
      var fg = ctx.createLinearGradient(0, base - H * 0.08, 0, base + H * 0.05);
      fg.addColorStop(0, 'rgba(90,100,130,0)'); fg.addColorStop(0.6, 'rgba(90,100,130,' + (0.1 + 0.05 * Math.sin(t * 0.5 + layer)) + ')'); fg.addColorStop(1, 'rgba(90,100,130,0)');
      ctx.fillStyle = fg; ctx.fillRect(0, base - H * 0.08, W, H * 0.13);
    }
    /* a faint campfire glow at the bottom, flickering */
    var fl = 0.16 + Math.sin(t * 7) * 0.02 + Math.sin(t * 13) * 0.015;
    var cg = ctx.createRadialGradient(W / 2, H * 1.05, 10, W / 2, H * 1.05, Math.max(W, H) * 0.55);
    cg.addColorStop(0, 'rgba(255,150,70,' + fl + ')'); cg.addColorStop(1, 'rgba(255,150,70,0)');
    ctx.fillStyle = cg; ctx.fillRect(0, 0, W, H);
    /* two faint eyes in the trees, now and then */
    var e = Math.sin(t * 0.4);
    if (e > 0.92) {
      ctx.fillStyle = 'rgba(210,220,255,' + ((e - 0.92) * 8) + ')';
      ctx.beginPath(); ctx.arc(W * 0.22, H * 0.7, 2, 0, 7); ctx.arc(W * 0.22 + 10, H * 0.7, 2, 0, 7); ctx.fill();
    }
  }
};
