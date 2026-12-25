/* Hollow Pines - the creature. It cannot see in the dark. It hears.
 * States: dormant -> wander -> investigate -> chase -> bang (locked door) -> search -> leave */
var HP = (window.HP = window.HP || {});

HP.Creature = function (game, cfg) {
  this.g = game; this.cfg = cfg;
  this.x = -999; this.y = -999; this.r = 16;
  this.state = 'dormant';
  this.path = []; this.repathT = 0;
  this.angle = 0; this.speed = 0;
  this.stepT = 0; this.breathT = 3;
  this.waitT = 0; this.loseT = 0;
  this.search = null;      // the cabin search plan
  this.cooldowns = {};     // building id -> seconds
  this.lastHeard = null;
  this.sway = 0;
  this.fear = 0;           // hits add fear. At 100 it runs away (it never dies)
  this.burned = {};        // building id -> true: you scared it there, so it searches everything there
  this.memory = null;      // where it was scared: it comes back here
};
/* States where it cannot catch you and does not listen */
HP.Creature.CALM = { stunned: 1, flee: 1, lurk: 1, trapped: 1, avoid: 1 };

HP.Creature.prototype = {
  active: function () { return this.state !== 'dormant'; },

  spawn: function (x, y) {
    this.x = x; this.y = y; this.state = 'wander'; this.path = [];
  },

  goTo: function (x, y) {
    this.path = HP.path.find(this.g.world.grid, this.x, this.y, x, y);
    this.dest = { x: x, y: y };
  },

  /* A noise happened. Can it hear it? */
  hear: function (x, y, radius, loud, kind) {
    if (!this.active() || this.state === 'search' || this.state === 'bang' || this.state === 'leave' || this.state === 'caught') return;
    if (HP.Creature.CALM[this.state]) return;
    var d = HP.util.dist(this.x, this.y, x, y);
    if (d > radius) return;
    this.lastHeard = { x: x, y: y, kind: kind };
    var p = this.g.player;
    var fromPlayer = HP.util.dist(x, y, p.x, p.y) < 30;
    if (fromPlayer && (loud && d < radius * 0.75 || d < 140)) { this.startChase(kind); return; }
    this.investigate(x, y);
  },

  investigate: function (x, y) {
    var b = this.g.world.buildingAt(x, y);
    if (b && b.safe) { this.startSearch(b); return; }
    this.state = 'investigate';
    this.goTo(x, y);
  },

  startChase: function (cause) {
    var p = this.g.player;
    var b = this.g.world.buildingAt(p.x, p.y);
    if (b && b.safe && this.state !== 'chase') { this.startSearch(b); return; }
    if (this.state !== 'chase') HP.audio.creatureBreath(1, 0);
    this.state = 'chase'; this.loseT = 0; this.repathT = 0; this.cause = cause;
  },

  /* Go to a cabin, get in, and look in the hiding places. */
  startSearch: function (b) {
    var burned = !!this.burned[b.id];
    if (!burned && this.cooldowns[b.id] > 0 && !this.g.playerNoisyIn(b)) { return; }
    this.state = 'search';
    this.search = { b: b, step: 'toDoor', thorough: false, checked: [], burned: burned };
    this.goTo(b.door.outside.x, b.door.outside.y);
  },

  leave: function () {
    var s = this.search;
    if (s) this.cooldowns[s.b.id] = this.cfg.cooldown;
    this.state = 'leave';
    this.search = null;
    var pts = this.g.night.map.patrol, p = pts[Math.floor(Math.random() * pts.length)];
    this.goTo(p[0], p[1]);
  },

  /* ---- Defense reactions ---- */
  stun: function (t) {
    if (this.state === 'flee' || this.state === 'lurk' || this.state === 'caught') return;
    if (this.state !== 'stunned') this.preStun = this.state;
    this.state = 'stunned'; this.waitT = Math.max(this.waitT || 0, t); this.path = [];
  },
  /* Scared away: run far from you, wait, then come back to the place where it was scared. */
  flee: function (px, py) {
    var g = this.g, w = g.world, U = HP.util;
    var b = w.buildingAt(px, py);
    if (!b || !b.safe) {
      b = null;
      w.buildings.forEach(function (q) { if (q.safe && U.dist(px, py, q.door.cx, q.door.cy) < 260) b = q; });
    }
    if (b) this.burned[b.id] = true;
    this.memory = { x: px, y: py, b: b };
    var pts = g.night.map.patrol, best = pts[0], bd = -1;
    pts.forEach(function (q) { var d = U.dist(q[0], q[1], px, py); if (d > bd) { bd = d; best = q; } });
    this.goTo(best[0], best[1]);
    this.state = 'flee'; this.search = null; this.fear = 0;
    this.returnT = 30 + Math.random() * 15;
  },
  trap: function (t) { this.state = 'trapped'; this.waitT = t; this.path = []; this.search = null; },
  /* Walk away from a burning flare */
  avoid: function (fx, fy, r) {
    var a = Math.atan2(this.y - fy, this.x - fx);
    this.state = 'avoid'; this.search = null;
    this.goTo(fx + Math.cos(a) * r * 1.8, fy + Math.sin(a) * r * 1.8);
  },
  comeBack: function () {
    var m = this.memory, g = this.g;
    this.memory = null;
    if (m && m.b) { this.cooldowns[m.b.id] = 0; this.state = 'wander'; this.startSearch(m.b); if (this.state === 'search') return; }
    if (m) this.investigate(m.x, m.y); else { this.state = 'wander'; this.path = []; }
    g.toast('You hear it coming back...', 3);
  },

  followPath: function (dt, speed) {
    if (!this.path.length) return true;
    var t = this.path[0];
    var dx = t.x - this.x, dy = t.y - this.y, d = Math.sqrt(dx * dx + dy * dy);
    var step = speed * dt;
    /* It will not step into the light of a burning flare */
    if (this.g.flares && this.g.flares.length && this.state !== 'flee' && this.state !== 'avoid' && d > 0) {
      var fx = this.x + dx / d * Math.min(step + 10, d), fy = this.y + dy / d * Math.min(step + 10, d);
      if (HP.combat.inFlare(this.g, fx, fy) && !HP.combat.inFlare(this.g, this.x, this.y)) { this.speed = 0; return false; }
    }
    /* Locked door in the way? */
    var w = this.g.world;
    for (var i = 0; i < w.buildings.length; i++) {
      var door = w.buildings[i].door;
      if (door.locked && d > 0) {
        var nx = this.x + dx / d * Math.min(step + 14, d), ny = this.y + dy / d * Math.min(step + 14, d);
        if (HP.util.circleRect(nx, ny, 10, door)) { this.startBang(door); return false; }
      }
    }
    if (d <= step) { this.x = t.x; this.y = t.y; this.path.shift(); }
    else {
      this.x += dx / d * step; this.y += dy / d * step;
      this.angle += HP.util.angleDiff(this.angle, Math.atan2(dy, dx)) * Math.min(1, dt * 6);
    }
    this.speed = speed;
    return this.path.length === 0;
  },

  startBang: function (door) {
    if (this.state === 'bang') return;
    this.prevState = this.state;
    this.state = 'bang'; this.bangDoor = door; this.waitT = this.cfg.bangTime + (door.boards || 0) * 6; this.bangT = 0;
    if (this.search) this.search.thorough = false;
    this.g.toast('Something is at the door...', 3);
  },

  update: function (dt) {
    if (!this.active()) return;
    var g = this.g, p = g.player, U = HP.util, cfg = this.cfg;
    for (var k in this.cooldowns) this.cooldowns[k] -= dt;
    this.sway += dt;
    this.fear = Math.max(0, this.fear - dt * 6);
    if (this.returnT > 0 && (this.state === 'flee' || this.state === 'lurk')) {
      this.returnT -= dt;
      if (this.returnT <= 0) this.comeBack();
    }
    /* standing in a flare's light? walk out of it */
    if (g.flares && g.flares.length && !HP.Creature.CALM[this.state] && this.state !== 'bang') {
      var fl = HP.combat.inFlare(g, this.x, this.y);
      if (fl) this.avoid(fl.x, fl.y, fl.r);
    }

    /* Sound: footsteps and breathing, louder when close */
    var d = U.dist(this.x, this.y, p.x, p.y);
    var vol = U.clamp(1 - d / 700, 0, 1);
    var pan = U.clamp((this.x - p.x) / 400, -1, 1);
    if (this.speed > 1 && this.state !== 'bang') {
      this.stepT -= dt * (this.speed / 60);
      if (this.stepT <= 0) { this.stepT = 0.9; HP.audio.creatureStep(vol * vol, pan); }
    }
    this.breathT -= dt;
    if (this.breathT <= 0) { this.breathT = 3 + Math.random() * 3; HP.audio.creatureBreath(vol * vol, pan); }

    /* It sees the flashlight if you point it at it from close. */
    if (p.light && !p.hidden && this.state !== 'search' && this.state !== 'bang' && !HP.Creature.CALM[this.state] && d < 300) {
      var toC = Math.atan2(this.y - p.y, this.x - p.x);
      if (Math.abs(U.angleDiff(p.angle, toC)) < 0.45 && HP.path.lineFree(g.world.grid, p.x, p.y, this.x, this.y)) this.startChase('light');
    }

    this.speed = 0;
    switch (this.state) {
      case 'wander':
        if (!this.path.length) {
          if (this.waitT > 0) { this.waitT -= dt; break; }
          var pts = g.night.map.patrol, q = pts[Math.floor(Math.random() * pts.length)];
          this.goTo(q[0], q[1]);
          this.waitT = 1 + Math.random() * 3;
        }
        this.followPath(dt, cfg.walkSpeed);
        break;

      case 'investigate':
        if (this.followPath(dt, cfg.searchSpeed)) {
          this.state = 'listen'; this.waitT = 3 + Math.random() * 2;
        }
        break;

      case 'listen':
        this.waitT -= dt;
        this.angle += Math.sin(this.sway * 1.5) * dt;
        if (this.waitT <= 0) { this.state = 'wander'; this.path = []; }
        break;

      case 'leave':
        if (this.followPath(dt, cfg.walkSpeed)) { this.state = 'wander'; this.waitT = 2; }
        break;

      case 'stunned':
        this.waitT -= dt;
        this.angle += Math.sin(this.sway * 9) * dt * 2;
        if (this.waitT <= 0) {
          if (d < 450 && !p.hidden) { this.state = 'chase'; this.repathT = 0; this.loseT = 0; this.cause = this.cause || 'outside'; }
          else if (this.preStun === 'search' && this.search) { var sb = this.search.b; this.state = 'wander'; this.cooldowns[sb.id] = 0; this.startSearch(sb); }
          else { this.state = 'wander'; this.path = []; }
        }
        break;

      case 'flee':
        if (this.followPath(dt, cfg.chaseSpeed * 1.15)) this.state = 'lurk';
        break;

      case 'lurk':
        break;   // it hides in the trees until returnT runs out

      case 'trapped':
        this.waitT -= dt;
        this.angle += Math.sin(this.sway * 14) * dt * 3;
        if (this.waitT <= 0) {
          if (d < 400 && !p.hidden) { this.state = 'chase'; this.repathT = 0; this.loseT = 0; }
          else { this.state = 'wander'; this.path = []; }
        }
        break;

      case 'avoid':
        if (this.followPath(dt, cfg.searchSpeed)) { this.state = 'wander'; this.path = []; this.waitT = 1; }
        break;

      case 'chase':
        this.repathT -= dt;
        if (this.repathT <= 0) { this.repathT = 0.4; this.goTo(p.x, p.y); }
        this.followPath(dt, cfg.chaseSpeed);
        if (p.noise > 0 || (p.light && d < 300)) { this.loseT = 0; this.lastHeard = { x: p.x, y: p.y }; }
        else this.loseT += dt;
        if (p.hidden) this.loseT += dt * 2;
        if (this.loseT > 3) {
          var b = g.world.buildingAt(p.x, p.y);
          if (b && b.safe) this.startSearch(b);
          else this.investigate(this.lastHeard ? this.lastHeard.x : p.x, this.lastHeard ? this.lastHeard.y : p.y);
        }
        break;

      case 'bang':
        this.waitT -= dt; this.bangT -= dt;
        if (this.bangT <= 0) { this.bangT = 0.8 + Math.random() * 0.5; HP.audio.doorRattle(Math.max(0.3, vol), pan); g.shake = 4; }
        if (this.waitT <= 0) {
          this.bangDoor.locked = false;
          this.bangDoor.forced = true;   // the player DID lock it: later searches check only the closet
          this.bangDoor.boards = 0;
          HP.audio.doorOpen(1, pan);
          g.toast('The door bursts open!', 3);
          this.state = this.prevState === 'search' ? 'search' : 'chase';
          if (this.state === 'chase') { this.repathT = 0; this.loseT = 0; }
          else { this.search.step = 'enter'; this.goTo(this.search.b.door.inside.x, this.search.b.door.inside.y); }
        }
        break;

      case 'search':
        this.updateSearch(dt, vol);
        break;
    }

    /* Caught? */
    if (this.state !== 'caught' && !HP.Creature.CALM[this.state] && !p.hidden && d < this.r + p.r) {
      if (HP.combat.grab(g)) return;   // a bat or axe pushes it away one time
      var inB = g.world.buildingAt(p.x, p.y);
      g.lose(inB ? 'inside' : (this.cause === 'light' ? 'light' : 'outside'));
    }
  },

  updateSearch: function (dt, vol) {
    var s = this.search, g = this.g, p = g.player, b = s.b, cfg = this.cfg;
    if (s.step === 'toDoor') {
      if (this.followPath(dt, cfg.searchSpeed)) {
        /* Did the player leave the door unlocked? Then it searches everything.
         * A door it broke open (forced) counts as locked. */
        s.thorough = s.burned || (!b.door.locked && !b.door.forced);
        s.step = 'enter';
        this.goTo(b.door.inside.x, b.door.inside.y);
      }
      return;
    }
    if (this.state !== 'search') return;
    if (s.step === 'enter') {
      if (this.followPath(dt, cfg.searchSpeed)) {
        s.queue = (s.thorough || s.burned) ? ['closet', 'bed'] : ['closet'];
        this.nextCheck();
      }
      return;
    }
    /* If the player is in the cabin and not hidden, it finds them. */
    if (!p.hidden && g.world.buildingAt(p.x, p.y) === b) {
      this.state = 'chase'; this.cause = 'inside'; this.repathT = 0; this.loseT = 0;
      return;
    }
    if (s.step === 'walk') {
      if (this.followPath(dt, cfg.searchSpeed * 0.8)) { s.step = 'check'; this.waitT = cfg.checkTime; s.opened = false; }
      return;
    }
    if (s.step === 'check') {
      var spot = b.spots[s.current];
      if (spot) this.angle += HP.util.angleDiff(this.angle, Math.atan2(spot.y + spot.h / 2 - this.y, spot.x + spot.w / 2 - this.x)) * Math.min(1, dt * 6);
      if (!s.opened) {
        s.opened = true;
        if (s.current === 'closet') HP.audio.closetOpen(Math.max(0.4, vol));
        else HP.audio.noise({ type: 'lowpass', freq: 300, gain: 0.4, dur: 0.6, brown: true });
        g.shake = 3;
      }
      this.waitT -= dt;
      if (this.waitT <= 0) {
        if (p.hidden === s.current && p.hideSpot && p.hideSpot.building === b) { g.lose(s.burned && s.current === 'bed' ? 'burned' : s.current); return; }
        this.nextCheck();
      }
      return;
    }
    if (s.step === 'out') {
      if (this.followPath(dt, cfg.searchSpeed)) this.leave();
    }
  },

  nextCheck: function () {
    var s = this.search;
    s.current = s.queue.shift();
    var spot = s.current && s.b.spots[s.current];
    if (spot) {
      s.step = 'walk';
      this.goTo(spot.use.x, spot.use.y);
    } else {
      s.step = 'out';
      this.goTo(s.b.door.outside.x, s.b.door.outside.y);
      this.g.toast('It is leaving...', 3);
    }
  },

  /* A tall, dark shape. No details, no gore. */
  /* Cartoon style, but still only a dark shape: soft curves, a cold outline,
   * and dark smoke that drifts off it. No details, no gore. */
  draw: function (ctx, lit) {
    if (!this.active()) return;
    var x = this.x, y = this.y, s = this.sway, U = HP.util;
    var face = Math.cos(this.angle) >= 0 ? 1 : -1;
    var moving = this.speed > 1;
    var step = moving ? Math.sin(s * 4.5) : 0;
    var hunt = this.state === 'chase' || this.state === 'bang';
    var OL = 'rgba(120,140,200,0.35)';
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    var sh = ctx.createRadialGradient(x, y, 2, x, y, 26);
    sh.addColorStop(0, 'rgba(0,0,0,0.6)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sh; ctx.beginPath(); ctx.ellipse(x, y, 26, 9, 0, 0, 7); ctx.fill();

    /* smoke wisps rising from the body */
    for (var i = 0; i < 6; i++) {
      var k = ((s * 0.35 + i / 6) % 1);
      var wx = x + Math.sin(i * 2.1 + s) * 10 - face * k * 14, wy = y - 30 - k * 80;
      ctx.fillStyle = 'rgba(6,6,12,' + (0.5 * (1 - k)) + ')';
      ctx.beginPath(); ctx.arc(wx, wy, 4 + k * 7, 0, 7); ctx.fill();
    }

    var dark = ctx.createLinearGradient(x - 16, y - 110, x + 16, y);
    dark.addColorStop(0, '#15151f'); dark.addColorStop(1, '#030306');
    ctx.strokeStyle = OL; ctx.lineWidth = 1.5;

    /* legs: thin, with soft knees */
    [[-1, step], [1, -step]].forEach(function (l) {
      ctx.fillStyle = dark; ctx.beginPath();
      var hx = x + l[0] * 5, kx = hx + l[1] * 6 + face * 2, fxp = hx + l[1] * 10;
      ctx.moveTo(hx - 3, y - 46); ctx.quadraticCurveTo(kx - 4, y - 24, fxp - 3, y - 1);
      ctx.lineTo(fxp + face * 7, y); ctx.lineTo(fxp + 3, y - 4);
      ctx.quadraticCurveTo(kx + 4, y - 24, hx + 3, y - 46); ctx.closePath();
      ctx.fill(); ctx.stroke();
    });

    /* body: a long, hunched, rounded shape */
    var lean = face * ((hunt ? 9 : 5) + Math.sin(s * 1.3) * 2);
    var breathe = 1 + Math.sin(s * 1.8) * 0.04;
    ctx.fillStyle = dark; ctx.beginPath();
    ctx.moveTo(x - 10, y - 44);
    ctx.bezierCurveTo(x - 17 * breathe, y - 62, x - 14 + lean * 0.6, y - 88, x - 7 + lean, y - 96);
    ctx.quadraticCurveTo(x + lean, y - 101, x + 7 + lean, y - 96);
    ctx.bezierCurveTo(x + 15 + lean * 0.6, y - 86, x + 17 * breathe, y - 62, x + 10, y - 44);
    ctx.quadraticCurveTo(x, y - 38, x - 10, y - 44);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    /* head: round, tilted, too small for the body */
    var hx = x + lean * 1.5 + face * 3, hy = y - 106 + Math.sin(s * 1.7) * 1.5;
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(face * (0.25 + Math.sin(s * 0.9) * 0.08));
    ctx.fillStyle = dark; ctx.beginPath(); ctx.ellipse(0, 0, 9, 12, 0, 0, 7); ctx.fill(); ctx.stroke();
    if (lit) {
      var glow = ctx.createRadialGradient(0, -1, 0, 0, -1, 10);
      glow.addColorStop(0, 'rgba(200,215,255,0.35)'); glow.addColorStop(1, 'rgba(200,215,255,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, -1, 10, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(235,240,255,0.95)';
      ctx.beginPath(); ctx.ellipse(face * 1 - 3.5, -1, 1.8, 2.4, 0, 0, 7); ctx.ellipse(face * 1 + 3.5, -1, 1.8, 2.4, 0, 0, 7); ctx.fill();
    }
    ctx.restore();

    /* very long arms with three thin fingers */
    var arm = Math.sin(s * 2) * 5 + (hunt ? -6 : 0);
    [[-1, arm], [1, -arm]].forEach(function (a) {
      var sx = x + a[0] * 9 + lean, sy = y - 88;
      var ex = x + a[0] * 20 + a[1] + (hunt ? face * 10 : 0), ey = y - (hunt ? 34 : 16);
      ctx.strokeStyle = '#050509'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(x + a[0] * 24 + lean, y - 62, ex, ey); ctx.stroke();
      ctx.lineWidth = 1.6;
      for (var f = -1; f <= 1; f++) {
        ctx.beginPath(); ctx.moveTo(ex, ey); ctx.quadraticCurveTo(ex + f * 3, ey + 6, ex + f * 4 + a[0] * 1, ey + 11); ctx.stroke();
      }
      ctx.strokeStyle = OL; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(sx - a[0] * 2, sy); ctx.quadraticCurveTo(x + a[0] * 27 + lean, y - 62, ex + a[0] * 2.5, ey); ctx.stroke();
    });
    ctx.restore();
  }
};
