/* Hollow Pines - the player: movement, noise, flashlight, food and water. */
var HP = (window.HP = window.HP || {});

HP.Player = function (x, y, s) {
  this.x = x; this.y = y; this.r = 12;
  this.angle = -Math.PI / 2;
  this.moving = false; this.running = false;
  this.walkSpeed = 95; this.runSpeed = 175;
  this.stamina = 100;
  this.food = s.startFood; this.water = s.startWater; this.battery = 100;
  this.foodDrain = s.foodDrain; this.waterDrain = s.waterDrain; this.batteryDrain = s.batteryDrain;
  this.light = false;
  this.hidden = null;       // null, 'bed' or 'closet'
  this.hideSpot = null;
  this.sick = 0;            // seconds of coughing left (from lake water)
  this.coughT = 6;
  this.stepT = 0; this.walkCycle = 0;
  this.noise = 0;           // 0 = silent, 1 = walking, 2 = running
  this.weakWarned = false;
  this.pack = [];           // backpack: up to 4 items { type: 'food' or 'water', label, amount }
};
HP.Player.PACK_SIZE = 4;

HP.Player.prototype = {
  canRun: function () { return this.stamina > 5 && this.food > 0 && this.water > 0; },

  update: function (dt, g) {
    var inp = HP.input, U = HP.util, w = g.world;
    this.t = (this.t || 0) + dt;
    this.blinkT = (this.blinkT === undefined ? 3 : this.blinkT) - dt;
    if (this.blinkT < -0.14) this.blinkT = 2.5 + Math.random() * 3;
    var c = g.creature;
    this.scared = !!(c && c.active() && U.dist(this.x, this.y, c.x, c.y) < 320);

    /* Flashlight */
    if (inp.consume('light')) {
      if (this.battery <= 0) { g.toast('The battery is dead. Find batteries.', 3); }
      else {
        this.light = !this.light;
        HP.audio.noise({ type: 'highpass', freq: 3000, gain: 0.08, dur: 0.03 });
      }
    }
    if (this.light) {
      this.battery = Math.max(0, this.battery - this.batteryDrain * dt);
      if (this.battery <= 0) { this.light = false; g.toast('The flashlight dies.', 3); }
    }

    /* Food and water go down slowly */
    this.food = Math.max(0, this.food - this.foodDrain * dt);
    this.water = Math.max(0, this.water - this.waterDrain * dt);
    if ((this.food <= 0 || this.water <= 0) && !this.weakWarned) {
      this.weakWarned = true;
      g.toast(this.food <= 0 ? 'You are too hungry to run.' : 'You are too thirsty to run.', 4);
    }
    if (this.food > 0 && this.water > 0) this.weakWarned = false;

    /* Coughing (from lake water) makes noise */
    if (this.sick > 0) {
      this.sick -= dt; this.coughT -= dt;
      if (this.coughT <= 0) {
        this.coughT = 7 + Math.random() * 8;
        HP.audio.cough();
        g.emitNoise(this.x, this.y, 380, true, 'cough');
      }
    }

    if (this.hidden) { this.noise = 0; this.moving = false; this.running = false; this.mvx = this.mvy = 0; return; }

    /* Movement */
    var ax = inp.axis();
    /* Over the shoulder / First person: W walks where the camera looks */
    var lk = g.look && HP.settings.looks();
    if (lk) {
      var yaw = g.look.yaw, fx = Math.cos(yaw), fy = Math.sin(yaw);
      var mx = -fy * ax.x + fx * -ax.y, my = fx * ax.x + fy * -ax.y;
      ax = { x: mx, y: my, mag: ax.mag, stick: ax.stick };
      this.angle = yaw;
    }
    this.moving = ax.mag > 0;
    var am = Math.hypot(ax.x, ax.y) || 1;
    this.mvx = this.moving ? ax.x / am : 0; this.mvy = this.moving ? ax.y / am : 0;
    var wantRun = inp.isDown('run') || (ax.stick && ax.mag > 0.95);
    this.running = this.moving && wantRun && this.canRun();
    var speed = 0;
    if (this.moving) speed = this.running ? this.runSpeed : this.walkSpeed * (ax.stick ? Math.max(0.55, ax.mag) : 1);
    if (this.running) this.stamina = Math.max(0, this.stamina - 22 * dt);
    else this.stamina = Math.min(100, this.stamina + (this.food > 0 && this.water > 0 ? 14 : 4) * dt);

    if (this.moving) {
      var nx = this.x + ax.x * speed * dt, ny = this.y + ax.y * speed * dt;
      if (!w.isBlocked(nx, this.y, this.r)) this.x = nx;
      if (!w.isBlocked(this.x, ny, this.r)) this.y = ny;
      if (!lk) {
        var target = Math.atan2(ax.y, ax.x);
        this.angle += U.angleDiff(this.angle, target) * Math.min(1, dt * 10);
      }
      this.walkCycle += dt * speed * 0.08;
      this.stepT -= dt;
      if (this.stepT <= 0) {
        this.stepT = this.running ? 0.28 : 0.5;
        var surf = w.surfaceAt(this.x, this.y);
        HP.audio.footstep(surf, this.running);
        if (this.running) g.emitNoise(this.x, this.y, 460, true, 'run');
        else g.emitNoise(this.x, this.y, surf === 'wood' ? 130 : 105, false, 'walk');
      }
    } else {
      this.stepT = 0.1;
    }
    this.noise = !this.moving ? 0 : this.running ? 2 : 1;
  },

  /* Smooth cartoon character: big head, soft shapes, dark outline. */
  draw: function (ctx) {
    if (this.hidden) return;
    var x = this.x, y = this.y, a = this.angle, U = HP.util, t = this.t || 0;
    var c = Math.cos(a), s = Math.sin(a);
    var dir = Math.abs(c) > Math.abs(s) * 0.9 ? (c > 0 ? 'r' : 'l') : (s > 0 ? 'd' : 'u');
    var side = dir === 'l' || dir === 'r', fx = dir === 'l' ? -1 : 1;
    var step = this.moving ? Math.sin(this.walkCycle) : 0;
    var bob = this.moving ? Math.abs(step) * (this.running ? 3 : 2) : Math.sin(t * 2.2) * 0.6;
    var OL = 'rgba(25,12,10,0.85)';
    function blob(fill, path) { ctx.fillStyle = fill; ctx.beginPath(); path(); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 1.6; ctx.stroke(); }
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    /* soft shadow */
    var sh = ctx.createRadialGradient(x, y, 1, x, y, 14);
    sh.addColorStop(0, 'rgba(0,0,0,0.45)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sh; ctx.beginPath(); ctx.ellipse(x, y, 15, 6, 0, 0, 7); ctx.fill();

    /* legs and shoes */
    var legY = y - 15;
    var lx1, lx2, ly1 = 0, ly2 = 0;
    if (side) { lx1 = x - 3 + step * 5; lx2 = x + 1 - step * 5; }
    else { lx1 = x - 5; lx2 = x + 2; ly1 = Math.max(0, step) * 3; ly2 = Math.max(0, -step) * 3; }
    [[lx2, ly2], [lx1, ly1]].forEach(function (l) {
      blob('#2f3a56', function () { U.roundRect(ctx, l[0] - 0.5, legY - l[1], 5, 13, 2.5); });
      blob('#efe8dc', function () { ctx.ellipse(l[0] + 2 + (side ? fx * 1.5 : 0), y - 1.5 - l[1], side ? 5 : 3.8, 2.6, 0, 0, 7); });
    });

    var by = y - 33 - bob;
    /* backpack (seen from the back or the side) */
    if (dir === 'u') blob('#3c6a8a', function () { U.roundRect(ctx, x - 9, by + 2, 18, 15, 5); });
    if (side) blob('#3c6a8a', function () { U.roundRect(ctx, x - fx * 13 - 3, by + 3, 7, 13, 3); });

    /* back arm */
    var armSw = step * 4;
    function arm(ax, ay, swing, holding) {
      ctx.save(); ctx.translate(ax, ay); ctx.rotate(swing * 0.12);
      blob('#9c2f2b', function () { U.roundRect(ctx, -2.8, 0, 5.6, 12, 2.8); });
      blob('#e2b493', function () { ctx.arc(0, 12.5, 2.8, 0, 7); });
      if (holding) {
        blob('#4a4d55', function () { U.roundRect(ctx, -2, 12, 4, 7, 1.5); });
        ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(0, 19.5, 1.8, 0, 7); ctx.fill();
      }
      ctx.restore();
    }
    if (!side) arm(x + (dir === 'd' ? -10 : 10), by + 4, -armSw, false);
    else arm(x - fx * 3, by + 4, -armSw * fx, false);

    /* body: hoodie with pocket and strings */
    var hg = ctx.createLinearGradient(x - 10, by, x + 10, by + 20);
    hg.addColorStop(0, '#d0463f'); hg.addColorStop(1, '#8a2723');
    blob(hg, function () { U.roundRect(ctx, x - 9.5, by, 19, 20, 7); });
    if (dir === 'd') {
      ctx.strokeStyle = 'rgba(60,10,10,0.6)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(x - 5, by + 13); ctx.quadraticCurveTo(x, by + 16, x + 5, by + 13); ctx.stroke();
      ctx.strokeStyle = '#f2e6d0'; ctx.beginPath(); ctx.moveTo(x - 2.5, by + 2); ctx.lineTo(x - 2.5, by + 8); ctx.moveTo(x + 2.5, by + 2); ctx.lineTo(x + 2.5, by + 8); ctx.stroke();
    }
    if (side) { ctx.fillStyle = 'rgba(60,10,10,0.35)'; ctx.fillRect(x + fx * 1 - 4, by + 12, 8, 3); }
    /* backpack straps (front) */
    if (dir === 'd') { ctx.strokeStyle = '#2b4f68'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 7, by + 1); ctx.lineTo(x - 6, by + 12); ctx.moveTo(x + 7, by + 1); ctx.lineTo(x + 6, by + 12); ctx.stroke(); }

    /* front arm (holds the flashlight when it is on) */
    if (!side) arm(x + (dir === 'd' ? 10 : -10), by + 4, armSw, this.light && dir === 'd');
    else {
      if (this.light) {
        ctx.save(); ctx.translate(x + fx * 4, by + 6); ctx.rotate(-fx * Math.PI / 2 + (fx > 0 ? 0 : 0));
        blob('#9c2f2b', function () { U.roundRect(ctx, -2.8, 0, 5.6, 10, 2.8); });
        blob('#4a4d55', function () { U.roundRect(ctx, -2.2, 9, 4.4, 8, 1.5); });
        ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(0, 17.5, 2, 0, 7); ctx.fill();
        ctx.restore();
      } else arm(x + fx * 2, by + 4, armSw * fx, false);
    }

    /* head: big and round */
    var hy = by - 10, hr = 11;
    var sk = ctx.createRadialGradient(x - 3, hy - 4, 2, x, hy, hr + 2);
    sk.addColorStop(0, '#f3c9a6'); sk.addColorStop(1, '#c9916c');
    blob(sk, function () { ctx.arc(x, hy, hr, 0, 7); });
    /* hair */
    ctx.fillStyle = '#4a2c1c'; ctx.strokeStyle = OL; ctx.lineWidth = 1.6;
    ctx.beginPath();
    if (dir === 'u') { ctx.arc(x, hy, hr + 0.6, 0, 7); }
    else if (dir === 'd') {
      ctx.moveTo(x - hr - 0.5, hy + 2);
      ctx.arc(x, hy, hr + 0.6, Math.PI * 1.02, Math.PI * 1.98);
      ctx.quadraticCurveTo(x + 4, hy - 8, x - 2, hy - 5); ctx.quadraticCurveTo(x - 6, hy - 3, x - hr - 0.5, hy + 2);
    } else {
      /* top of the head and the back, with a small fringe at the front */
      ctx.moveTo(x - fx * (hr + 0.6), hy + 6);
      ctx.lineTo(x - fx * (hr + 0.6), hy);
      ctx.quadraticCurveTo(x - fx * (hr + 1), hy - hr - 1.5, x + fx * 3, hy - hr - 0.6);
      ctx.quadraticCurveTo(x + fx * (hr + 1), hy - hr + 2, x + fx * (hr + 0.3), hy - 3);
      ctx.quadraticCurveTo(x + fx * 4, hy - 5, x + fx * 1, hy - 3);
      ctx.quadraticCurveTo(x - fx * 3, hy + 1, x - fx * 4, hy + 6);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,220,180,0.25)'; ctx.beginPath(); ctx.ellipse(x - 4, hy - 7, 4, 1.6, -0.4, 0, 7); ctx.fill();

    /* face */
    if (dir !== 'u') {
      var blink = this.blinkT < 0;
      var big = this.scared ? 1.25 : 1;
      var ex = side ? [x + fx * 5] : [x - 4, x + 4], ey = hy + 1;
      ex.forEach(function (e) {
        if (blink) { ctx.strokeStyle = '#2a1a14'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(e - 2, ey); ctx.lineTo(e + 2, ey); ctx.stroke(); return; }
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(e, ey, 2.4 * big, 3 * big, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#2a1a14'; ctx.beginPath(); ctx.arc(e + (side ? fx * 0.8 : 0), ey + 0.5, 1.5 * big, 0, 7); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(e + 0.6, ey - 0.6, 0.5, 0, 7); ctx.fill();
      });
      /* eyebrows: worried when it is near */
      ctx.strokeStyle = '#3a2418'; ctx.lineWidth = 1.3;
      ex.forEach(function (e, i) {
        var tilt = this.scared ? (side ? -1.5 : (i === 0 ? 1.5 : -1.5)) : 0;
        ctx.beginPath(); ctx.moveTo(e - 2.2, ey - 4.5 + tilt); ctx.lineTo(e + 2.2, ey - 4.5 - tilt); ctx.stroke();
      }, this);
      /* cheeks and mouth */
      ctx.fillStyle = 'rgba(230,110,100,0.35)';
      if (!side) { ctx.beginPath(); ctx.arc(x - 6.5, hy + 5, 1.8, 0, 7); ctx.arc(x + 6.5, hy + 5, 1.8, 0, 7); ctx.fill(); }
      ctx.strokeStyle = '#6a2a22'; ctx.lineWidth = 1.2; ctx.beginPath();
      var mx = side ? x + fx * 6 : x;
      if (this.scared) ctx.ellipse(mx, hy + 6.5, 1.4, 1.8, 0, 0, 7);
      else ctx.arc(mx, hy + 4.5, 2, 0.3, Math.PI - 0.3);
      ctx.stroke();
      if (side) { ctx.fillStyle = '#d9a07c'; ctx.beginPath(); ctx.arc(x + fx * (hr - 0.5), hy + 2.5, 1.6, 0, 7); ctx.fill(); }
    }
    ctx.restore();
  }
};
