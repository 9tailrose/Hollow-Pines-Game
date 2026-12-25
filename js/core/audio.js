/* Hollow Pines - all sounds are made here with the Web Audio API. No sound files. */
var HP = (window.HP = window.HP || {});

HP.audio = (function () {
  var A = {
    ctx: null, master: null, music: null, sfx: null, amb: null,
    whiteBuf: null, brownBuf: null, loops: {}, musicTimer: null, enabled: true
  };

  function now() { return A.ctx.currentTime; }

  A.init = function () {
    if (A.ctx) { if (A.ctx.state === 'suspended') A.ctx.resume(); return; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { A.enabled = false; return; }
    A.ctx = new AC();
    var comp = A.ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 6;
    comp.connect(A.ctx.destination);
    A.master = A.ctx.createGain(); A.master.gain.value = 0.9; A.master.connect(comp);
    A.music = A.ctx.createGain(); A.music.gain.value = 0.5; A.music.connect(A.master);
    A.sfx = A.ctx.createGain(); A.sfx.gain.value = 1; A.sfx.connect(A.master);
    A.amb = A.ctx.createGain(); A.amb.gain.value = 0.8; A.amb.connect(A.master);

    var len = A.ctx.sampleRate * 2;
    A.whiteBuf = A.ctx.createBuffer(1, len, A.ctx.sampleRate);
    A.brownBuf = A.ctx.createBuffer(1, len, A.ctx.sampleRate);
    var w = A.whiteBuf.getChannelData(0), b = A.brownBuf.getChannelData(0), last = 0;
    for (var i = 0; i < len; i++) {
      var r = Math.random() * 2 - 1;
      w[i] = r;
      last = (last + 0.02 * r) / 1.02;
      b[i] = last * 3.5;
    }
  };

  function ok() { return A.enabled && A.ctx; }

  function panner(pan, dest) {
    if (A.ctx.createStereoPanner) {
      var p = A.ctx.createStereoPanner();
      p.pan.value = HP.util.clamp(pan || 0, -1, 1);
      p.connect(dest);
      return p;
    }
    return dest;
  }

  /* A short burst of filtered noise. */
  A.noise = function (o) {
    if (!ok()) return;
    var t = now() + (o.delay || 0);
    var src = A.ctx.createBufferSource();
    src.buffer = o.brown ? A.brownBuf : A.whiteBuf;
    src.loop = true;
    var f = A.ctx.createBiquadFilter();
    f.type = o.type || 'bandpass';
    f.frequency.setValueAtTime(o.freq || 1000, t);
    if (o.freqTo) f.frequency.exponentialRampToValueAtTime(o.freqTo, t + (o.dur || 0.2));
    f.Q.value = o.q || 1;
    var g = A.ctx.createGain();
    var peak = o.gain || 0.2, at = o.attack || 0.005, dur = o.dur || 0.2;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + at);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(panner(o.pan, o.bus || A.sfx));
    src.start(t, Math.random() * 1.5);
    src.stop(t + dur + 0.05);
  };

  /* A short musical or "voice" tone. */
  A.tone = function (o) {
    if (!ok()) return;
    var t = now() + (o.delay || 0);
    var osc = A.ctx.createOscillator();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.freq || 440, t);
    if (o.slideTo) osc.frequency.exponentialRampToValueAtTime(o.slideTo, t + (o.dur || 0.3));
    if (o.vibrato) {
      var lfo = A.ctx.createOscillator(), lg = A.ctx.createGain();
      lfo.frequency.value = o.vibratoRate || 6; lg.gain.value = o.vibrato;
      lfo.connect(lg); lg.connect(osc.frequency); lfo.start(t); lfo.stop(t + (o.dur || 0.3) + 0.1);
    }
    var g = A.ctx.createGain();
    var peak = o.gain || 0.15, at = o.attack || 0.01, dur = o.dur || 0.3;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + at);
    g.gain.setValueAtTime(peak, t + Math.max(at, dur * (o.hold || 0)));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    var node = osc;
    if (o.filter) {
      var f = A.ctx.createBiquadFilter();
      f.type = o.filter; f.frequency.value = o.filterFreq || 1200; f.Q.value = o.q || 1;
      osc.connect(f); node = f;
    }
    node.connect(g); g.connect(panner(o.pan, o.bus || A.sfx));
    osc.start(t); osc.stop(t + dur + 0.05);
  };

  /* ---------- Game sounds ---------- */
  A.footstep = function (surface, running, vol) {
    vol = vol === undefined ? 1 : vol;
    var g = (running ? 0.22 : 0.08) * vol;
    if (surface === 'wood') {
      A.noise({ type: 'lowpass', freq: 500, gain: g, dur: 0.09 });
      A.tone({ freq: 110 + Math.random() * 20, gain: g * 0.6, dur: 0.08 });
      if (Math.random() < 0.08) A.creak(0.4);
    } else {
      A.noise({ type: 'bandpass', freq: 500 + Math.random() * 400, q: 0.8, gain: g, dur: running ? 0.12 : 0.09 });
    }
  };

  A.creatureStep = function (vol, pan) {
    if (vol < 0.01) return;
    A.noise({ type: 'lowpass', freq: 200, gain: 0.5 * vol, dur: 0.3, pan: pan, brown: true });
    A.tone({ freq: 48, slideTo: 35, gain: 0.35 * vol, dur: 0.25, pan: pan });
    if (Math.random() < 0.25) A.noise({ type: 'bandpass', freq: 1500, q: 2, gain: 0.06 * vol, dur: 0.15, pan: pan, delay: 0.05 });
  };

  A.creatureBreath = function (vol, pan) {
    if (vol < 0.02) return;
    A.noise({ type: 'bandpass', freq: 300, freqTo: 180, q: 3, gain: 0.18 * vol, attack: 0.4, dur: 1.4, pan: pan, brown: true });
  };

  A.creak = function (vol) {
    vol = vol || 1;
    A.tone({ type: 'sawtooth', freq: 140 + Math.random() * 60, slideTo: 90 + Math.random() * 50, gain: 0.05 * vol, dur: 0.5 + Math.random() * 0.5, filter: 'bandpass', filterFreq: 600, q: 8, vibrato: 6, vibratoRate: 18, attack: 0.1 });
  };

  A.owl = function () {
    var p = Math.random() * 1.6 - 0.8;
    A.tone({ freq: 390, slideTo: 340, gain: 0.05, dur: 0.45, attack: 0.08, pan: p, bus: A.amb });
    A.tone({ freq: 380, slideTo: 330, gain: 0.05, dur: 0.6, attack: 0.08, pan: p, delay: 0.6, bus: A.amb });
  };

  A.lock = function () {
    A.noise({ type: 'highpass', freq: 3000, gain: 0.2, dur: 0.04 });
    A.tone({ type: 'square', freq: 900, gain: 0.05, dur: 0.03, delay: 0.06 });
    A.noise({ type: 'bandpass', freq: 1800, q: 4, gain: 0.2, dur: 0.06, delay: 0.12 });
  };

  A.doorRattle = function (vol, pan) {
    for (var i = 0; i < 3; i++) {
      A.noise({ type: 'lowpass', freq: 260, gain: 0.5 * vol, dur: 0.18, delay: i * 0.13, pan: pan, brown: true });
      A.noise({ type: 'bandpass', freq: 2200, q: 3, gain: 0.12 * vol, dur: 0.06, delay: i * 0.13 + 0.02, pan: pan });
    }
  };

  A.doorOpen = function (vol, pan) {
    A.tone({ type: 'sawtooth', freq: 220, slideTo: 120, gain: 0.08 * (vol || 1), dur: 1.2, filter: 'bandpass', filterFreq: 700, q: 10, vibrato: 10, vibratoRate: 22, attack: 0.2, pan: pan });
  };

  A.closetOpen = function (vol) {
    A.doorOpen(vol * 0.8, 0);
    A.noise({ type: 'lowpass', freq: 300, gain: 0.3 * vol, dur: 0.25, delay: 0.9, brown: true });
  };

  /* Leaves moving: picking berries. */
  A.rustle = function () {
    for (var i = 0; i < 3; i++) A.noise({ type: 'highpass', freq: 2500, gain: 0.06, dur: 0.18, delay: i * 0.12 });
  };
  /* Keypad: a short beep for each button, a buzz for a wrong code, two notes for the right one. */
  A.keypadBeep = function () { A.tone({ type: 'square', freq: 1200, gain: 0.03, dur: 0.06 }); };
  A.buzz = function () { A.tone({ type: 'sawtooth', freq: 110, gain: 0.18, dur: 0.7, hold: 0.8 }); A.tone({ type: 'square', freq: 116, gain: 0.08, dur: 0.7, hold: 0.8 }); };
  A.keypadOk = function () {
    A.tone({ type: 'square', freq: 880, gain: 0.04, dur: 0.1 });
    A.tone({ type: 'square', freq: 1320, gain: 0.04, dur: 0.15, delay: 0.1 });
    A.noise({ type: 'bandpass', freq: 3000, gain: 0.15, dur: 0.08, delay: 0.3 });
  };

  /* ---- Defense sounds (all made from noise and tones) ---- */
  A.gunshot = function (big) {
    A.noise({ type: 'lowpass', freq: big ? 2600 : 3800, freqTo: 200, gain: big ? 1.1 : 0.9, dur: big ? 0.9 : 0.6, q: 0.7 });
    A.noise({ type: 'highpass', freq: 2500, gain: 0.5, dur: 0.08 });
    A.tone({ type: 'sine', freq: big ? 70 : 95, slideTo: 35, gain: 0.6, dur: 0.35 });
    A.noise({ type: 'lowpass', freq: 600, gain: 0.25, dur: 1.6, delay: 0.15, brown: true });   // echo in the trees
  };
  A.dryFire = function () { A.noise({ type: 'highpass', freq: 4000, gain: 0.12, dur: 0.03 }); };
  A.reload = function (big) {
    A.noise({ type: 'bandpass', freq: 2200, gain: 0.12, dur: 0.05, q: 4 });
    A.noise({ type: 'bandpass', freq: big ? 900 : 1800, gain: 0.14, dur: 0.07, q: 3, delay: big ? 0.35 : 0.25 });
  };
  A.swing = function () { A.noise({ type: 'bandpass', freq: 700, freqTo: 2400, gain: 0.12, dur: 0.22, q: 1.5 }); };
  A.hit = function () {
    A.noise({ type: 'lowpass', freq: 500, gain: 0.6, dur: 0.25, brown: true });
    A.tone({ type: 'sine', freq: 120, slideTo: 50, gain: 0.4, dur: 0.2 });
  };
  A.shriek = function (pan) {   // the monster is scared: a high, hurt cry (not a scream of pain)
    A.tone({ type: 'sawtooth', freq: 900, slideTo: 380, gain: 0.08, dur: 0.9, pan: pan });
    A.tone({ type: 'sawtooth', freq: 1250, slideTo: 520, gain: 0.05, dur: 0.8, pan: pan, delay: 0.05 });
    A.noise({ type: 'bandpass', freq: 1500, gain: 0.12, dur: 0.8, q: 2, pan: pan });
  };
  A.firecracker = function (pan) { A.noise({ type: 'highpass', freq: 900, gain: 0.7, dur: 0.12, pan: pan }); A.tone({ type: 'square', freq: 180, slideTo: 60, gain: 0.15, dur: 0.1, pan: pan }); };
  A.fuse = function () { A.noise({ type: 'highpass', freq: 5000, gain: 0.06, dur: 1.0 }); };
  A.flare = function () { A.noise({ type: 'highpass', freq: 3000, gain: 0.2, dur: 1.4, attack: 0.05 }); A.noise({ type: 'lowpass', freq: 800, gain: 0.08, dur: 3, delay: 0.5, brown: true }); };
  A.clatter = function (pan) { for (var i = 0; i < 3; i++) A.noise({ type: 'bandpass', freq: 3000 + i * 700, gain: 0.25 - i * 0.06, dur: 0.07, q: 6, delay: i * 0.09, pan: pan }); };
  A.trapSnap = function (pan) { A.noise({ type: 'highpass', freq: 1500, gain: 0.8, dur: 0.1, pan: pan }); A.tone({ type: 'square', freq: 220, slideTo: 90, gain: 0.2, dur: 0.15, pan: pan }); };
  A.alarm = function (pan) { for (var i = 0; i < 6; i++) A.noise({ type: 'bandpass', freq: 2600 + (i % 3) * 600, gain: 0.3, dur: 0.06, q: 8, delay: i * 0.08, pan: pan }); };
  A.hammer = function () { for (var i = 0; i < 4; i++) { A.noise({ type: 'lowpass', freq: 900, gain: 0.5, dur: 0.08, delay: i * 0.28 }); A.tone({ type: 'square', freq: 300, gain: 0.05, dur: 0.04, delay: i * 0.28 }); } };
  A.craft = function () { A.noise({ type: 'bandpass', freq: 1500, gain: 0.1, dur: 0.3, q: 2 }); A.noise({ type: 'bandpass', freq: 800, gain: 0.1, dur: 0.2, q: 2, delay: 0.3 }); };

  A.pickup = function () {
    A.tone({ freq: 660, gain: 0.08, dur: 0.15 });
    A.tone({ freq: 880, gain: 0.08, dur: 0.25, delay: 0.1 });
  };

  A.page = function () {
    for (var i = 0; i < 4; i++) A.noise({ type: 'bandpass', freq: 2500 + Math.random() * 2000, q: 1, gain: 0.07, dur: 0.07, delay: i * 0.05 });
  };

  A.drink = function () {
    for (var i = 0; i < 6; i++) A.tone({ freq: 300 + Math.random() * 300, slideTo: 700 + Math.random() * 300, gain: 0.05, dur: 0.08, delay: i * 0.14 });
  };

  A.eat = function () {
    for (var i = 0; i < 5; i++) A.noise({ type: 'bandpass', freq: 1800, q: 1.5, gain: 0.12, dur: 0.06, delay: i * 0.18 });
  };

  A.cough = function () {
    A.noise({ type: 'bandpass', freq: 700, q: 1.2, gain: 0.35, dur: 0.18 });
    A.noise({ type: 'bandpass', freq: 600, q: 1.2, gain: 0.3, dur: 0.2, delay: 0.25 });
  };

  A.heartbeat = function (vol) {
    A.tone({ freq: 60, slideTo: 40, gain: 0.35 * vol, dur: 0.15 });
    A.tone({ freq: 55, slideTo: 38, gain: 0.25 * vol, dur: 0.15, delay: 0.22 });
  };

  A.radioStatic = function (seconds, vol) {
    vol = vol || 1;
    for (var i = 0; i < seconds * 4; i++) {
      A.noise({ type: 'bandpass', freq: 2000 + Math.random() * 1500, q: 0.6, gain: (0.08 + Math.random() * 0.12) * vol, dur: 0.24, delay: i * 0.25 });
    }
    A.tone({ type: 'square', freq: 1200, gain: 0.03 * vol, dur: 0.1, delay: 0.4 });
    A.tone({ type: 'square', freq: 900, gain: 0.03 * vol, dur: 0.1, delay: 0.6 });
  };

  A.caught = function () {
    A.noise({ type: 'lowpass', freq: 120, freqTo: 900, gain: 0.6, attack: 0.3, dur: 1.4, brown: true });
    A.tone({ type: 'sawtooth', freq: 55, slideTo: 30, gain: 0.25, dur: 1.8, filter: 'lowpass', filterFreq: 300 });
  };

  A.dawn = function () {
    var notes = [523, 659, 784, 1046];
    notes.forEach(function (f, i) {
      A.tone({ freq: f, gain: 0.07, dur: 2.5, delay: i * 0.35, attack: 0.02, bus: A.music });
      A.tone({ freq: f * 2, gain: 0.02, dur: 1.5, delay: i * 0.35, bus: A.music });
    });
    for (var i = 0; i < 8; i++) A.chirp(1 + i * 0.4 + Math.random() * 0.3);
  };

  A.chirp = function (delay) {
    var f = 2500 + Math.random() * 1500, p = Math.random() * 2 - 1;
    A.tone({ freq: f, slideTo: f * 1.4, gain: 0.03, dur: 0.08, delay: delay, pan: p, bus: A.amb });
    A.tone({ freq: f * 1.1, slideTo: f * 0.9, gain: 0.03, dur: 0.1, delay: delay + 0.1, pan: p, bus: A.amb });
  };

  /* ---------- Loops (wind, night drone, bus engine) ---------- */
  A.startLoop = function (name, build) {
    if (!ok() || A.loops[name]) return;
    A.loops[name] = build();
  };
  A.stopLoop = function (name, fade) {
    var l = A.loops[name];
    if (!l) return;
    var t = now(), f = fade || 1;
    l.gain.gain.cancelScheduledValues(t);
    l.gain.gain.setValueAtTime(l.gain.gain.value, t);
    l.gain.gain.linearRampToValueAtTime(0, t + f);
    l.nodes.forEach(function (n) { try { n.stop(t + f + 0.1); } catch (e) { } });
    delete A.loops[name];
  };
  A.setLoopGain = function (name, v, time) {
    var l = A.loops[name];
    if (!l) return;
    var t = now();
    l.gain.gain.cancelScheduledValues(t);
    l.gain.gain.setValueAtTime(l.gain.gain.value, t);
    l.gain.gain.linearRampToValueAtTime(v, t + (time || 1));
  };

  A.startWind = function (level) {
    A.startLoop('wind', function () {
      var src = A.ctx.createBufferSource(); src.buffer = A.brownBuf; src.loop = true;
      var f = A.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 450; f.Q.value = 2;
      var lfo = A.ctx.createOscillator(); lfo.frequency.value = 0.08;
      var lg = A.ctx.createGain(); lg.gain.value = 250;
      lfo.connect(lg); lg.connect(f.frequency);
      var g = A.ctx.createGain(); g.gain.value = 0;
      g.gain.linearRampToValueAtTime(level || 0.25, now() + 2);
      src.connect(f); f.connect(g); g.connect(A.amb);
      src.start(); lfo.start();
      return { gain: g, nodes: [src, lfo] };
    });
  };

  A.startDrone = function () {
    A.startLoop('drone', function () {
      var o1 = A.ctx.createOscillator(), o2 = A.ctx.createOscillator();
      o1.frequency.value = 55; o2.frequency.value = 55.6; o2.type = 'triangle';
      var f = A.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 200;
      var g = A.ctx.createGain(); g.gain.value = 0;
      g.gain.linearRampToValueAtTime(0.06, now() + 6);
      o1.connect(f); o2.connect(f); f.connect(g); g.connect(A.amb);
      o1.start(); o2.start();
      return { gain: g, nodes: [o1, o2] };
    });
  };

  A.startEngine = function () {
    A.startLoop('engine', function () {
      var src = A.ctx.createBufferSource(); src.buffer = A.brownBuf; src.loop = true;
      var f = A.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 140;
      var o = A.ctx.createOscillator(); o.frequency.value = 38; o.type = 'sawtooth';
      var of = A.ctx.createGain(); of.gain.value = 0.04;
      var g = A.ctx.createGain(); g.gain.value = 0;
      g.gain.linearRampToValueAtTime(0.35, now() + 1);
      src.connect(f); f.connect(g); o.connect(of); of.connect(f);
      g.connect(A.amb); src.start(); o.start();
      return { gain: g, nodes: [src, o] };
    });
  };

  /* ---------- Bus music: a light, happy loop ---------- */
  A.startBusMusic = function () {
    if (!ok() || A.musicTimer) return;
    var melody = [72, 76, 79, 76, 74, 77, 81, 77, 72, 76, 79, 84, 83, 79, 76, 74];
    var chords = [[60, 64, 67], [65, 69, 72], [67, 71, 74], [60, 64, 67]];
    var step = 0, beat = 0.25, next = now() + 0.1;
    function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }
    A.musicTimer = setInterval(function () {
      while (next < now() + 0.3) {
        var d = next - now();
        var m = melody[step % melody.length];
        if (step % 2 === 0 || Math.random() < 0.6) A.tone({ type: 'triangle', freq: mtof(m), gain: 0.06, dur: beat * 0.9, delay: d, bus: A.music });
        if (step % 4 === 0) {
          var c = chords[Math.floor(step / 4) % chords.length];
          c.forEach(function (n) { A.tone({ type: 'sine', freq: mtof(n - 12), gain: 0.035, dur: beat * 3.8, delay: d, attack: 0.05, bus: A.music }); });
          A.tone({ type: 'sine', freq: mtof(c[0] - 24), gain: 0.07, dur: beat * 1.5, delay: d, bus: A.music });
        }
        if (step % 2 === 1) A.noise({ type: 'highpass', freq: 7000, gain: 0.015, dur: 0.04, delay: d, bus: A.music });
        step++; next += beat;
      }
    }, 100);
  };
  A.stopBusMusic = function () {
    if (A.musicTimer) { clearInterval(A.musicTimer); A.musicTimer = null; }
  };

  /* Kids talking: short "voice" tones with changing pitch. */
  A.chatter = function (pan, laugh) {
    var base = 220 + Math.random() * 180;
    var n = laugh ? 5 : 3 + Math.floor(Math.random() * 4);
    for (var i = 0; i < n; i++) {
      var f = laugh ? base * (1.3 - i * 0.06) : base * (0.85 + Math.random() * 0.4);
      A.tone({ type: 'sawtooth', freq: f, slideTo: f * (0.8 + Math.random() * 0.4), gain: 0.025, dur: laugh ? 0.12 : 0.1 + Math.random() * 0.1, delay: i * (laugh ? 0.14 : 0.12), filter: 'bandpass', filterFreq: 900 + Math.random() * 600, q: 3, pan: pan, bus: A.amb });
    }
  };

  /* ---------- The crash: sounds only, no pictures ---------- */
  A.tireScreech = function () {
    A.tone({ type: 'sawtooth', freq: 1400, slideTo: 900, gain: 0.08, dur: 1.4, filter: 'bandpass', filterFreq: 1800, q: 6, vibrato: 40, vibratoRate: 30, attack: 0.1 });
    A.noise({ type: 'bandpass', freq: 2500, q: 3, gain: 0.15, attack: 0.1, dur: 1.4 });
  };
  A.screams = function () {
    for (var i = 0; i < 5; i++) {
      var f = 500 + Math.random() * 400;
      A.tone({ type: 'sawtooth', freq: f, slideTo: f * (1.1 + Math.random() * 0.3), gain: 0.05, dur: 1.2 + Math.random() * 0.4, delay: i * 0.12, filter: 'bandpass', filterFreq: 1100 + Math.random() * 500, q: 4, vibrato: 18, vibratoRate: 7, attack: 0.08, pan: Math.random() * 1.6 - 0.8 });
    }
  };
  A.crash = function () {
    A.noise({ type: 'lowpass', freq: 3000, freqTo: 200, gain: 0.9, dur: 2.2, brown: false });
    A.noise({ type: 'lowpass', freq: 200, gain: 0.9, dur: 2.5, brown: true });
    A.tone({ freq: 60, slideTo: 25, gain: 0.6, dur: 1.5 });
    for (var i = 0; i < 6; i++) A.noise({ type: 'bandpass', freq: 400 + Math.random() * 800, q: 2, gain: 0.3, dur: 0.3, delay: 0.2 + Math.random() * 1.2 });
  };
  A.glass = function () {
    A.noise({ type: 'highpass', freq: 4000, gain: 0.3, dur: 0.6 });
    for (var i = 0; i < 18; i++) A.tone({ freq: 2500 + Math.random() * 4000, gain: 0.03 + Math.random() * 0.03, dur: 0.15 + Math.random() * 0.4, delay: Math.random() * 1.2, pan: Math.random() * 2 - 1 });
  };
  A.ringing = function () {
    A.tone({ freq: 4200, gain: 0.02, dur: 5, attack: 0.5 });
  };

  A.stopAll = function () {
    A.stopBusMusic();
    Object.keys(A.loops).forEach(function (k) { A.stopLoop(k, 0.5); });
  };

  return A;
})();
