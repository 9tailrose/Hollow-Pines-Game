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
};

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
    if (this.cooldowns[b.id] > 0 && !this.g.playerNoisyIn(b)) { return; }
    this.state = 'search';
    this.search = { b: b, step: 'toDoor', thorough: false, checked: [] };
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

  followPath: function (dt, speed) {
    if (!this.path.length) return true;
    var t = this.path[0];
    var dx = t.x - this.x, dy = t.y - this.y, d = Math.sqrt(dx * dx + dy * dy);
    var step = speed * dt;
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
    this.state = 'bang'; this.bangDoor = door; this.waitT = this.cfg.bangTime; this.bangT = 0;
    if (this.search) this.search.thorough = false;
    this.g.toast('Something is at the door...', 3);
  },

  update: function (dt) {
    if (!this.active()) return;
    var g = this.g, p = g.player, U = HP.util, cfg = this.cfg;
    for (var k in this.cooldowns) this.cooldowns[k] -= dt;
    this.sway += dt;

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
    if (p.light && !p.hidden && this.state !== 'search' && this.state !== 'bang' && d < 300) {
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
          HP.audio.doorOpen(1, pan);
          g.toast('The door bursts open!', 3);
          this.state = this.prevState === 'search' ? 'search' : 'chase';
          if (this.state === 'chase') { this.repathT = 0; this.loseT = 0; }
          else this.goTo(this.search.b.door.inside.x, this.search.b.door.inside.y);
        }
        break;

      case 'search':
        this.updateSearch(dt, vol);
        break;
    }

    /* Caught? */
    if (this.state !== 'caught' && !p.hidden && d < this.r + p.r) {
      var inB = g.world.buildingAt(p.x, p.y);
      g.lose(inB ? 'inside' : (this.cause === 'light' ? 'light' : 'outside'));
    }
  },

  updateSearch: function (dt, vol) {
    var s = this.search, g = this.g, p = g.player, b = s.b, cfg = this.cfg;
    if (s.step === 'toDoor') {
      if (this.followPath(dt, cfg.searchSpeed)) {
        /* Door not locked? Then it searches everything. */
        s.thorough = !b.door.locked && !s.banged;
        s.step = 'enter';
        this.goTo(b.door.inside.x, b.door.inside.y);
      }
      return;
    }
    if (this.state !== 'search') return;
    if (s.step === 'enter') {
      if (this.followPath(dt, cfg.searchSpeed)) {
        s.queue = s.thorough ? ['closet', 'bed'] : ['closet'];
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
        if (p.hidden === s.current) { g.lose(s.current); return; }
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
  /* A tall, thin, dark shape. No details, no gore. */
  draw: function (ctx, lit) {
    if (!this.active()) return;
    var x = this.x, y = this.y, s = this.sway;
    var face = Math.cos(this.angle) >= 0 ? 1 : -1;
    var moving = this.speed > 1;
    var step = moving ? Math.sin(s * 5) : 0;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath(); ctx.ellipse(x + 4, y + 2, 20, 7, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(3,3,6,0.97)'; ctx.lineCap = 'round';
    /* legs */
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x - 4, y - 44); ctx.lineTo(x - 6 + step * 8, y);
    ctx.moveTo(x + 4, y - 44); ctx.lineTo(x + 6 - step * 8, y); ctx.stroke();
    /* body: long and bent forward */
    var lean = face * (4 + Math.sin(s * 1.3) * 2);
    var g = ctx.createLinearGradient(x - 14, 0, x + 14, 0);
    g.addColorStop(0, 'rgba(14,14,24,1)'); g.addColorStop(1, 'rgba(2,2,4,1)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - 9, y - 42);
    ctx.quadraticCurveTo(x - 14 + lean * 0.5, y - 70, x - 8 + lean, y - 92);
    ctx.lineTo(x + 8 + lean, y - 92);
    ctx.quadraticCurveTo(x + 14 + lean * 0.5, y - 70, x + 9, y - 42);
    ctx.closePath(); ctx.fill();
    /* head */
    var hx = x + lean * 1.4 + face * 3, hy = y - 100 + Math.sin(s * 1.7) * 1.5;
    ctx.beginPath(); ctx.ellipse(hx, hy, 8, 11, face * 0.2, 0, 7); ctx.fill();
    /* very long arms */
    ctx.lineWidth = 3.5;
    var arm = Math.sin(s * 2) * 5;
    ctx.beginPath();
    ctx.moveTo(x - 8 + lean, y - 86); ctx.quadraticCurveTo(x - 22 + lean, y - 60 + arm, x - 18 + arm, y - 22);
    ctx.lineTo(x - 22 + arm, y - 12);
    ctx.moveTo(x + 8 + lean, y - 86); ctx.quadraticCurveTo(x + 22 + lean, y - 60 - arm, x + 18 - arm, y - 22);
    ctx.lineTo(x + 22 - arm, y - 12);
    ctx.stroke();
    /* a faint cold edge, so you can see the shape in moonlight */
    ctx.strokeStyle = 'rgba(140,155,200,0.22)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(x - 9, y - 42); ctx.quadraticCurveTo(x - 14 + lean * 0.5, y - 70, x - 8 + lean, y - 92); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(hx, hy, 8, 11, face * 0.2, Math.PI * 0.8, Math.PI * 1.6); ctx.stroke();
    if (lit) {
      ctx.fillStyle = 'rgba(225,230,255,0.85)';
      ctx.beginPath(); ctx.arc(hx + face * 2 - 3, hy - 1, 1.6, 0, 7); ctx.arc(hx + face * 2 + 3, hy - 1, 1.6, 0, 7); ctx.fill();
    }
    ctx.restore();
  }
};
