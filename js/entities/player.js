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

  draw: function (ctx) {
    if (this.hidden) return;
    var x = this.x, y = this.y, a = this.angle;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(x + 4, y + 6, 14, 11, 0, 0, 7); ctx.fill();
    ctx.translate(x, y); ctx.rotate(a + Math.PI / 2);
    var sw = this.moving ? Math.sin(this.walkCycle) * 6 : 0;
    /* feet */
    ctx.fillStyle = '#2a2420';
    ctx.beginPath(); ctx.ellipse(-5, -sw, 3.5, 5, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(5, sw, 3.5, 5, 0, 0, 7); ctx.fill();
    /* body: red hoodie */
    ctx.fillStyle = '#8e2f2c';
    ctx.beginPath(); ctx.ellipse(0, 0, 12, 8, 0, 0, 7); ctx.fill();
    /* arms */
    ctx.fillStyle = '#7a2724';
    ctx.beginPath(); ctx.ellipse(-12, sw * 0.6, 3.5, 5.5, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(12, -sw * 0.6 - (this.light ? 4 : 0), 3.5, 5.5, 0, 0, 7); ctx.fill();
    if (this.light) { ctx.fillStyle = '#bbb'; ctx.fillRect(10.5, -14, 3, 6); }
    /* head and hair */
    ctx.fillStyle = '#c99b78';
    ctx.beginPath(); ctx.arc(0, -1, 6.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#3a2518';
    ctx.beginPath(); ctx.arc(0, 1, 6.6, 0, Math.PI); ctx.fill();
    ctx.restore();
  }
};
