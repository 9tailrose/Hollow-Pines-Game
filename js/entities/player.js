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
};

HP.Player.prototype = {
  canRun: function () { return this.stamina > 5 && this.food > 0 && this.water > 0; },

  update: function (dt, g) {
    var inp = HP.input, U = HP.util, w = g.world;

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

    if (this.hidden) { this.noise = 0; this.moving = false; this.running = false; return; }

    /* Movement */
    var ax = inp.axis();
    this.moving = ax.mag > 0;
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
      var target = Math.atan2(ax.y, ax.x);
      this.angle += U.angleDiff(this.angle, target) * Math.min(1, dt * 10);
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

  /* An upright figure for the tilted 3D view. */
  draw: function (ctx) {
    if (this.hidden) return;
    var x = this.x, y = this.y, a = this.angle;
    var c = Math.cos(a), s = Math.sin(a);
    var dir = Math.abs(c) > Math.abs(s) ? (c > 0 ? 'r' : 'l') : (s > 0 ? 'd' : 'u');
    var step = this.moving ? Math.sin(this.walkCycle) : 0;
    var bob = this.moving ? Math.abs(step) * 1.5 : 0;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath(); ctx.ellipse(x, y, 11, 4.5, 0, 0, 7); ctx.fill();
    /* legs */
    ctx.fillStyle = '#262c3c';
    if (dir === 'l' || dir === 'r') {
      ctx.fillRect(x - 3 + step * 4, y - 14, 5, 14); ctx.fillRect(x - 2 - step * 4, y - 14, 5, 14);
    } else {
      ctx.fillRect(x - 6, y - 14 + Math.max(0, step) * 2, 5, 14 - Math.max(0, step) * 2);
      ctx.fillRect(x + 1, y - 14 + Math.max(0, -step) * 2, 5, 14 - Math.max(0, -step) * 2);
    }
    ctx.fillStyle = '#1a1512';
    ctx.fillRect(x - 7, y - 3, 6, 3); ctx.fillRect(x + 1, y - 3, 6, 3);
    /* body: red hoodie */
    var by = y - 32 - bob;
    var bg = ctx.createLinearGradient(x - 9, 0, x + 9, 0);
    bg.addColorStop(0, '#a23a35'); bg.addColorStop(1, '#6e2421');
    ctx.fillStyle = bg;
    HP.util.roundRect(ctx, x - 9, by, 18, 20, 5); ctx.fill();
    /* arms */
    ctx.fillStyle = '#7a2724';
    var sw = step * 3;
    if (dir === 'l' || dir === 'r') {
      var fx = dir === 'r' ? 1 : -1;
      ctx.fillRect(x - 2 + sw * fx, by + 3, 5, 14);
      if (this.light) { ctx.fillRect(x, by + 6, 12 * fx, 5); ctx.fillStyle = '#ccc'; ctx.fillRect(x + 11 * fx - (fx < 0 ? 4 : 0), by + 5, 4, 7); }
    } else {
      ctx.fillRect(x - 13, by + 2 + sw, 5, 14); ctx.fillRect(x + 8, by + 2 - sw, 5, 14);
      if (this.light && dir === 'd') { ctx.fillStyle = '#ccc'; ctx.fillRect(x + 8, by + 15, 5, 5); }
    }
    /* head */
    var hy = by - 8;
    ctx.fillStyle = '#c99b78';
    ctx.beginPath(); ctx.arc(x, hy, 7.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#3a2518';
    ctx.beginPath();
    if (dir === 'u') ctx.arc(x, hy, 7.8, 0, 7);
    else if (dir === 'd') { ctx.arc(x, hy - 2, 7.8, Math.PI, Math.PI * 2); ctx.rect(x - 7.8, hy - 2, 2.5, 5); ctx.rect(x + 5.3, hy - 2, 2.5, 5); }
    else { var hx = dir === 'r' ? -1 : 1; ctx.arc(x + hx * 1.5, hy - 1.5, 7.8, Math.PI, Math.PI * 2); ctx.rect(x + hx * 2 - 4, hy - 2, 8, 6); }
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    if (dir === 'd') { ctx.fillRect(x - 3.5, hy + 1, 2, 2); ctx.fillRect(x + 1.5, hy + 1, 2, 2); }
    else if (dir === 'r') ctx.fillRect(x + 3, hy + 1, 2, 2);
    else if (dir === 'l') ctx.fillRect(x - 5, hy + 1, 2, 2);
    /* hood */
    ctx.fillStyle = '#6e2421';
    if (dir === 'u') ctx.fillRect(x - 6, by, 12, 4);
    ctx.restore();
  }
};
