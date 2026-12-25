/* Hollow Pines - the game scene: clock, interactions, events, win and lose. */
var HP = (window.HP = window.HP || {});

HP.game = (function () {
  var U = HP.util;
  var G = { cam: { x: 0, y: 0, scale: 1 } };

  /* Darkness over time. m = minutes after 17:00. */
  var darkKeys = [
    [0, [40, 25, 15, 0.06]], [150, [50, 28, 25, 0.22]], [210, [25, 22, 50, 0.5]],
    [240, [8, 14, 40, 0.76]], [660, [8, 14, 40, 0.78]], [720, [30, 22, 55, 0.66]],
    [780, [70, 45, 55, 0.4]], [840, [60, 50, 40, 0.12]]
  ];

  G.start = function (nightId) {
    var n = HP.nights.get(nightId) || HP.nights.list[0];
    G.night = n; G.settings = n.settings;
    G.world = new HP.World(n);
    G.player = new HP.Player(n.map.spawn.x, n.map.spawn.y, n.settings);
    G.player.keys = {};   // keys found this night: { id: name }
    G.creature = new HP.Creature(G, n.settings.creature);
    G.time = 0; G.realTime = 0; G.isNight = false;
    G.state = 'play'; G.paused = false;
    G.fired = {}; G.rings = []; G.shake = 0;
    G.radioOn = false; G.radioT = 0;
    G.hideFade = 0; G.lastHide = null;
    G.ambT = 5; G.heartT = 0; G.endT = 0;
    G.events = n.events.map(function (e) { return { min: U.clockToMinutes(e.at), run: e.run }; });
    G.world.inter.forEach(function (it) {
      if (it.kind === 'note' && HP.save.hasNote(it.note.id)) it.done = true;
      /* A night with keepLoot: true starts with places that were emptied before. */
      if (it.kind === 'stash' && n.keepLoot && HP.save.get().looted.indexOf(it.stash.id) !== -1) it.done = true;
    });
    var rnd = U.rng(99);
    G.fog = [];
    for (var i = 0; i < 40; i++) G.fog.push({ x: rnd() * n.map.width, y: rnd() * n.map.height, r: 160 + rnd() * 260, v: 6 + rnd() * 10 });
    G.updateCamera(0, true);
    HP.cam3d.init(G);
    HP.combat.init(G);
    if (HP.gl.ok) HP.render3d.setup(G.world);
    HP.audio.startWind(0.18);
    HP.ui.showHUD(true);
    HP.ui.showScreen(null);
    HP.ui.fade(0, 2);
  };

  G.stop = function () {
    HP.audio.stopAll();
    G.show3d(false);
    if (document.exitPointerLock && document.pointerLockElement) document.exitPointerLock();
    HP.ui.showHUD(false);
    HP.ui.prompt('');
  };

  G.clockMinutes = function () {
    var s = G.settings;
    if (G.time < s.dayLength) return G.time / s.dayLength * 240;
    return 240 + Math.min(1, (G.time - s.dayLength) / s.nightLength) * 540 + (G.state === 'dawn' ? G.endT * 6 : 0);
  };

  G.darkness = function () {
    var m = G.clockMinutes();
    for (var i = 0; i < darkKeys.length - 1; i++) {
      var a = darkKeys[i], b = darkKeys[i + 1];
      if (m <= b[0]) {
        var t = U.clamp((m - a[0]) / (b[0] - a[0]), 0, 1);
        return { r: U.lerp(a[1][0], b[1][0], t) | 0, g: U.lerp(a[1][1], b[1][1], t) | 0, b: U.lerp(a[1][2], b[1][2], t) | 0, a: U.lerp(a[1][3], b[1][3], t) };
      }
    }
    var l = darkKeys[darkKeys.length - 1][1];
    return { r: l[0], g: l[1], b: l[2], a: l[3] };
  };
  G.nightAmount = function () { return U.clamp((G.darkness().a - 0.06) / 0.7, 0, 1); };

  G.toast = function (msg, sec) { HP.ui.toast(msg, sec); };

  G.emitNoise = function (x, y, radius, loud, kind) {
    G.rings.push({ x: x, y: y, max: radius, t: 0, life: loud ? 0.8 : 0.6, loud: loud });
    G.creature.hear(x, y, radius, loud, kind);
  };

  G.playerNoisyIn = function (b) {
    var p = G.player;
    return G.world.buildingAt(p.x, p.y) === b && p.noise > 0;
  };

  /* ---- Called by night events ---- */
  G.startNight = function () {
    if (G.isNight) return;
    G.isNight = true;
    var p = G.player, best = null, bd = -1;
    G.night.map.creatureSpawns.forEach(function (s) {
      var d = U.dist(s[0], s[1], p.x, p.y);
      if (d > bd) { bd = d; best = s; }
    });
    G.creature.spawn(best[0], best[1]);
    HP.audio.startDrone();
    HP.audio.setLoopGain('wind', 0.3, 5);
  };

  G.creatureVisit = function () {
    var c = G.creature, p = G.player;
    if (!c.active() || c.state === 'search' || c.state === 'bang' || c.state === 'chase') return;
    var b = G.world.buildingAt(p.x, p.y);
    if (b && b.safe) { c.cooldowns[b.id] = 0; c.startSearch(b); }
    else c.investigate(p.x + (Math.random() - 0.5) * 260, p.y + (Math.random() - 0.5) * 260);
  };

  G.distantRadio = function () {
    if (G.radioOn) return;
    HP.audio.radioStatic(2, 0.25);
    G.toast('The radio on the tower crackles... but it is off?', 4);
  };

  /* ---- Interactions ---- */
  function key() { return HP.input.isTouchDevice() ? 'USE' : 'E'; }
  function hideKey() { return HP.input.isTouchDevice() ? 'HIDE' : 'H'; }

  function labelFor(it) {
    var k = key();
    switch (it.kind) {
      case 'note': return k + ': Read the note';
      case 'food': return k + ': Take ' + it.item.label;
      case 'battery': return k + ': Take the batteries';
      case 'water': return k + ': Drink from the well';
      case 'lake': return k + ': Drink lake water';
      case 'door': return k + ': ' + (it.door.locked ? 'Unlock the door' : 'Lock the door');
      case 'hide': return hideKey() + ': Hide ' + (it.spot === 'bed' ? 'under the bed' : 'in the closet');
      case 'read': return k + ': ' + (it.label || 'Look');
      case 'radio': return k + ': ' + (G.radioOn ? 'Turn the radio off' : 'Turn the radio on');
      case 'stash': return k + ': ' + it.stash.label;
      case 'workbench': return k + ': Use the workbench (upgrades)';
      case 'bush':
        if (!HP.save.hasNote('n1_berries')) return k + ': Eat the berries';
        return k + ': ' + (it.bush.berry === 'red' ? 'Eat red berries (safe)' : 'Eat white berries (bad!)');
      case 'lockdoor':
        var lk = it.door.lock;
        if (lk.type === 'code') return k + ': Use the keypad';
        return k + ': ' + (G.player.keys[lk.key] ? 'Unlock with ' + lk.name : 'Try the door');
    }
    return '';
  }

  function nearest() {
    var p = G.player, best = null, bd = 1e9;
    G.world.inter.forEach(function (it) {
      if (it.done) return;
      var d = U.dist(p.x, p.y, it.x, it.y);
      if (d < it.r && d < bd) { bd = d; best = it; }
    });
    return best;
  }

  function use(it) {
    var p = G.player, A = HP.audio;
    switch (it.kind) {
      case 'note':
        var isNew = HP.save.addNote(it.note.id);
        it.done = true;
        A.page();
        HP.ui.openNote(it.note.title, it.note.text, isNew);
        break;
      case 'food':
        it.done = true;
        if (G.addToPack({ type: 'food', label: it.item.label, amount: 40 })) { A.pickup(); G.toast('Put in your backpack: ' + it.item.label + '.', 3); }
        else { p.food = Math.min(100, p.food + 40); A.eat(); G.toast('Your backpack is full. You eat ' + it.item.label + ' now.', 3); }
        break;
      case 'battery':
        it.done = true; p.battery = Math.min(100, p.battery + 60); A.pickup();
        G.toast('You put new batteries in the flashlight.', 3);
        break;
      case 'water':
        p.water = 100; A.drink();
        G.emitNoise(it.x, it.y, 150, false, 'well');
        G.toast('Cold, clean water from the well.', 3);
        break;
      case 'lake':
        p.water = Math.min(100, p.water + 25); p.sick = 100; p.coughT = 5; A.drink();
        G.toast('The water tastes wrong. You feel sick...', 4);
        break;
      case 'door':
        var d = it.door;
        if (!d.locked && U.circleRect(p.x, p.y, p.r, d)) { G.toast('Step away from the door first.', 2); break; }
        d.locked = !d.locked; d.forced = false; A.lock();
        G.emitNoise(d.cx, d.cy, 120, false, 'door');
        G.toast(d.locked ? 'You lock the door.' : 'You unlock the door.', 2);
        break;
      case 'hide':
        enterHide(it);
        break;
      case 'read':
        var r = G.night.readables[it.key];
        A.page();
        HP.ui.openNote(r.title, r.text, false);
        break;
      case 'radio':
        useRadio(it);
        break;
      case 'stash': searchStash(it); break;
      case 'bush': eatBerries(it); break;
      case 'lockdoor': tryLockedDoor(it); break;
      case 'workbench': HP.ui.openBench(); break;
    }
  }

  /* Search a cupboard, desk, backpack...: take everything in it. */
  function searchStash(it) {
    var p = G.player, A = HP.audio, found = [], ate = [], note = null;
    it.done = true;
    A.noise({ type: 'lowpass', freq: 900, gain: 0.12, dur: 0.5 });
    G.emitNoise(it.x, it.y, 90, false, 'search');
    it.stash.give.forEach(function (g) {
      switch (g.kind) {
        case 'food':
          found.push(g.label);
          if (!G.addToPack({ type: 'food', label: g.label, amount: g.amount })) { p.food = Math.min(100, p.food + g.amount); ate.push(g.label); }
          break;
        case 'bottle':
          found.push('a bottle of water');
          if (!G.addToPack({ type: 'water', label: 'a bottle of water', amount: 35 })) { p.water = Math.min(100, p.water + 35); ate.push('the water'); }
          break;
        case 'battery': p.battery = Math.min(100, p.battery + 60); found.push('batteries'); break;
        case 'key': p.keys[g.key] = g.name; found.push(g.name); break;
        case 'note': note = G.night.notes.filter(function (n) { return n.id === g.note; })[0]; if (note) found.push('a note'); break;
        default: HP.combat.give(G, g, found);
      }
    });
    A.pickup();
    G.toast(found.length ? 'You find ' + found.join(', ') + '.' + (ate.length ? ' Your backpack is full, so you eat and drink ' + ate.join(', ') + ' now.' : '') : 'Nothing here.', 4);
    if (note) {
      var isNew = HP.save.addNote(note.id);
      A.page();
      HP.ui.openNote(note.title, note.text, isNew);
    }
  }

  /* ---- Backpack: carry up to 4 food or water items ---- */
  G.addToPack = function (item) {
    var pack = G.player.pack;
    if (pack.length >= HP.Player.PACK_SIZE) return false;
    pack.push(item);
    return true;
  };
  /* Use a slot (0..3), or 'best': the item for the lower bar. Eating is quiet. */
  G.usePack = function (index) {
    var p = G.player, pack = p.pack;
    if (!pack.length) { G.toast('Your backpack is empty.', 2); return; }
    if (index === 'best') {
      var want = p.food <= p.water ? 'food' : 'water';
      index = pack.findIndex(function (it) { return it.type === want; });
      if (index < 0) index = 0;
    }
    var it = pack[index];
    if (!it) return;
    pack.splice(index, 1);
    if (it.type === 'food') { p.food = Math.min(100, p.food + it.amount); HP.audio.eat(); G.toast('You eat ' + it.label + '.', 2.5); }
    else { p.water = Math.min(100, p.water + it.amount); HP.audio.drink(); G.toast('You drink ' + it.label + '.', 2.5); }
  };

  /* Berry bushes: red ones are food, white ones make you sick. */
  function eatBerries(it) {
    var p = G.player, b = it.bush;
    b.picks--; if (b.picks <= 0) it.done = true;
    HP.audio.rustle();
    G.emitNoise(it.x, it.y, 70, false, 'bush');
    if (b.berry === 'red') {
      p.food = Math.min(100, p.food + 15); HP.audio.eat();
      G.toast('Sweet red berries. A little better.', 3);
    } else {
      p.food = Math.min(100, p.food + 10); p.sick = 100; p.coughT = 4;
      G.toast('The white berries taste bitter. Your stomach hurts...', 4);
    }
  }

  function tryLockedDoor(it) {
    var p = G.player, d = it.door, lk = d.lock;
    if (lk.type === 'key') {
      if (p.keys[lk.key]) openLockedDoor(it, 'You unlock the door with ' + lk.name + '.');
      else { HP.audio.doorRattle(0.5); G.emitNoise(d.cx, d.cy, 80, false, 'door'); G.toast('It is locked. It needs a key.', 3); }
      return;
    }
    HP.ui.openKeypad(function (code) {
      if (code === lk.code) { HP.audio.keypadOk(); openLockedDoor(it, 'Click. The lock opens.'); return true; }
      HP.audio.buzz();
      G.emitNoise(d.cx, d.cy, 170, true, 'keypad');
      G.toast('BZZT! Wrong code. That was loud...', 3);
      return false;
    });
  }
  function openLockedDoor(it, msg) {
    it.door.locked = false; it.door.open = true; it.done = true;
    /* a hideout (ranger station): after you open it, you can lock it from inside */
    if (it.door.building.relock) G.world.inter.push({ kind: 'door', door: it.door, x: it.door.cx, y: it.door.cy, r: 56, done: false });
    HP.audio.doorOpen && HP.audio.doorOpen();
    G.toast(msg, 3);
  }

  function useRadio(it) {
    if (G.radioOn) { G.radioOn = false; G.toast('You turn the radio off.', 2); return; }
    G.radioOn = true;
    if (G.isNight) {
      G.radioT = 20;
      HP.audio.radioStatic(20, 1);
      G.toast('LOUD static fills the night! Something will hear this...', 5);
      var tw = G.world.props.filter(function (q) { return q.kind === 'tower'; })[0];
      var c = G.creature;
      if (c.active() && c.state !== 'search' && c.state !== 'bang') c.investigate(tw.x + tw.w / 2, tw.y + tw.h + 60);
    } else {
      G.radioT = 4;
      HP.audio.radioStatic(4, 0.6);
      G.toast('Only static... Was that a voice? It is too weak to hear.', 4);
    }
  }

  function enterHide(it) {
    var p = G.player;
    if (G.world.buildingAt(p.x, p.y) !== it.building) return;
    p.hidden = it.spot; p.hideSpot = it; p.light = false;
    G.lastHide = it.spot;
    p.x = it.furn.x + it.furn.w / 2; p.y = it.furn.y + it.furn.h / 2;
    HP.audio.noise({ type: 'lowpass', freq: 400, gain: 0.1, dur: 0.4 });
    G.toast(it.spot === 'bed' ? 'You hide under the bed. Stay still.' : 'You hide in the closet.', 3);
  }

  function exitHide() {
    var p = G.player, it = p.hideSpot;
    p.hidden = null; p.hideSpot = null;
    p.x = it.x; p.y = it.y;
    HP.audio.noise({ type: 'lowpass', freq: 400, gain: 0.1, dur: 0.3 });
  }

  /* ---- Win and lose ---- */
  G.lose = function (cause) {
    if (G.state !== 'play') return;
    G.state = 'caught'; G.endT = 0; G.loseCause = cause;
    G.creature.state = 'caught';
    G.shake = 8;
    HP.audio.caught();
    HP.audio.stopLoop('drone', 1);
    HP.ui.prompt('');
    HP.ui.fade(1, 1.4);
  };

  G.win = function () {
    if (G.state !== 'play') return;
    G.state = 'dawn'; G.endT = 0;
    HP.save.addLooted(G.world.inter.filter(function (it) { return it.kind === 'stash' && it.done; }).map(function (it) { return it.stash.id; }));
    HP.save.setGear(G.gear.save());   // weapons, parts and upgrades stay for the next night
    G.creature.state = 'dormant';
    if (G.player.hidden) exitHide();
    HP.audio.stopLoop('drone', 3);
    HP.audio.setLoopGain('wind', 0.1, 4);
    HP.audio.dawn();
    G.toast('06:00 - The sun comes up. You survived.', 5);
    HP.ui.prompt('');
  };

  /* ---- Update ---- */
  G.update = function (dt) {
    if (G.paused) return;
    var inp = HP.input, p = G.player, c = G.creature;
    G.realTime += dt; G.dt = dt;
    if (inp.consume('view')) G.cycleView();
    HP.cam3d.update(dt, G);

    if (G.state === 'play') {
      if (HP.debug && inp.consume('debugTime')) G.time += 20;
      if (HP.debug && inp.consume('debugCreature')) G.creatureVisit();
      G.time += dt * (p.hidden ? G.settings.hideTimeSpeed : 1);
      var m = G.clockMinutes();
      G.events.forEach(function (e, i) { if (!G.fired[i] && m >= e.min) { G.fired[i] = true; e.run(G); } });

      p.update(dt, G);

      /* Use and hide */
      var near = p.hidden ? null : nearest();
      if (p.hidden) HP.ui.prompt(hideKey() + ': Come out');
      else HP.ui.prompt(near ? labelFor(near) : '');
      if (inp.consume('use')) {
        if (p.hidden) exitHide();
        else if (near) use(near);
      }
      if (inp.consume('eat')) G.usePack('best');
      if (inp.consume('craft')) HP.ui.openCraft();
      for (var si = 1; si <= 5; si++) if (inp.consume('slot' + si)) G.usePack(si - 1);
      if (inp.consume('hide')) {
        if (p.hidden) exitHide();
        else if (near && near.kind === 'hide') use(near);
        else G.toast('Find a bed or a closet to hide in. (Cabin 3)', 3);
      }

      c.update(dt);
      HP.combat.update(dt, G);

      if (G.radioOn) { G.radioT -= dt; if (G.radioT <= 0) G.radioOn = false; }
      if (m >= 780) G.win();

      /* ambient sounds */
      G.ambT -= dt;
      if (G.ambT <= 0) {
        G.ambT = 6 + Math.random() * 10;
        var r = Math.random();
        if (G.world.buildingAt(p.x, p.y) || r < 0.3) HP.audio.creak(0.7);
        else if (G.isNight && r < 0.6) HP.audio.owl();
        else HP.audio.noise({ type: 'bandpass', freq: 3000, q: 0.5, gain: 0.03, attack: 0.6, dur: 2, bus: HP.audio.amb });
      }
      /* heartbeat when it is close */
      if (c.active()) {
        var d = U.dist(p.x, p.y, c.x, c.y);
        if (d < 380) {
          G.heartT -= dt;
          if (G.heartT <= 0) { G.heartT = 0.45 + d / 380 * 0.7; HP.audio.heartbeat(1 - d / 380); }
        }
      }
    } else {
      G.endT += dt;
      HP.ui.prompt('');
      if (G.state === 'caught') {
        var cc = G.creature;
        cc.x = U.lerp(cc.x, p.x, dt * 2); cc.y = U.lerp(cc.y, p.y, dt * 2);
        if (G.endT > 2.4 && G.state !== 'over') { G.state = 'over'; G.onLose(G.loseCause); }
      } else if (G.state === 'dawn') {
        if (G.endT > 5) { G.state = 'over'; G.onWin(); }
      }
    }

    /* effects */
    for (var i = G.rings.length - 1; i >= 0; i--) { G.rings[i].t += dt; if (G.rings[i].t > G.rings[i].life) G.rings.splice(i, 1); }
    G.fog.forEach(function (f) { f.x += f.v * dt; if (f.x > G.world.w + 300) f.x = -300; });
    G.shake = Math.max(0, G.shake - dt * 10);
    G.hideFade = U.lerp(G.hideFade, p.hidden ? 0.92 : 0, Math.min(1, dt * 4));
    G.updateCamera(dt, false);
    HP.ui.hud(G);
  };

  /* Camera: follows the player smoothly, looks a little ahead where they walk,
   * and moves slowly closer as the night gets darker. */
  G.updateCamera = function (dt, snap) {
    var c = G.cam, p = G.player, w = G.world;
    var ahead = p.hidden || !p.moving ? 0 : p.running ? 110 : 70;
    var k = function (rate) { return snap ? 1 : Math.min(1, dt * rate); };
    c.lx = U.lerp(c.lx || 0, (p.mvx || 0) * ahead, k(2.5));
    c.ly = U.lerp(c.ly || 0, (p.mvy || 0) * ahead, k(2.5));
    var base = c.base || 1;
    var zoom = base * (1 + 0.18 * G.nightAmount() + (p.hidden ? 0.08 : 0));
    c.scale = U.lerp(c.scale || base, zoom, k(0.8));
    c.ready = true;
    c.x = U.lerp(c.x, p.x + c.lx, k(3.5));
    c.y = U.lerp(c.y, p.y + c.ly, k(3.5));
    /* keep the view inside the map */
    if (w && c.vw) {
      var hw = c.vw / 2 / c.scale, hh = c.vh / 2 / c.scale;
      c.x = w.w > hw * 2 ? U.clamp(c.x, hw, w.w - hw) : w.w / 2;
      c.y = w.h > hh * 2 ? U.clamp(c.y, hh, w.h - hh) : w.h / 2;
      /* but never let the player get too near the screen edge (under the HUD) */
      var mx = Math.max(0, hw - 180 / c.scale), my = Math.max(0, hh - 150 / c.scale);
      c.x = U.clamp(c.x, p.x - mx, p.x + mx);
      c.y = U.clamp(c.y, p.y - my, p.y + my);
    }
  };

  /* Change the point of view (V key, or the View sign in the menus). */
  G.cycleView = function () {
    var v = HP.settings.nextView();
    if (v !== 'shoulder' && v !== 'first' && document.pointerLockElement) { G.viewSwitching = true; document.exitPointerLock(); }
    if (G.player) G.toast('View: ' + HP.settings.viewName() + (HP.settings.looks() ? (HP.input.isTouchDevice() ? '. Drag to look.' : '. Click to look with the mouse.') : ''), 2.5);
    if (HP.ui.refreshSettings) HP.ui.refreshSettings();
  };

  G.show3d = function (on) {
    var c = document.getElementById('game3d');
    if (c && c.style.display !== (on ? 'block' : 'none')) c.style.display = on ? 'block' : 'none';
  };

  G.draw = function (ctx, W, H, dpr) {
    var three = HP.settings.view() !== 'classic';
    G.show3d(three);
    if (!three) { HP.render.draw(ctx, G, W, H, dpr); return; }
    var c3 = document.getElementById('game3d');
    HP.render3d.draw(G, c3.width, c3.height);
    /* the 2D canvas on top only shows the hiding views and a soft dark frame */
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    var shx = 0;
    if (G.shake) { shx = (Math.random() - 0.5) * G.shake; c3.style.transform = 'translate(' + shx + 'px,' + (Math.random() - 0.5) * G.shake + 'px)'; }
    else if (c3.style.transform) c3.style.transform = '';
    var n = G.nightAmount();
    var vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,8,' + (0.25 + n * 0.45) + ')');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    G.drawHide3d(ctx, W, H);
  };

  /* Hiding views on top of the 3D picture: the dark bed frame, or the closet slats. */
  G.drawHide3d = function (ctx, W, H) {
    var p = G.player, a = G.hideFade || 0;
    if (a <= 0.01) return;
    if (p.hidden === 'bed' || (!p.hidden && G.lastHide === 'bed')) {
      ctx.save(); ctx.globalAlpha = a;
      var top = ctx.createLinearGradient(0, 0, 0, H * 0.4);
      top.addColorStop(0, '#020204'); top.addColorStop(0.7, '#050407'); top.addColorStop(1, 'rgba(5,4,7,0)');
      ctx.fillStyle = top; ctx.fillRect(0, 0, W, H * 0.4);
      var bot = ctx.createLinearGradient(0, H * 0.75, 0, H);
      bot.addColorStop(0, 'rgba(2,2,4,0)'); bot.addColorStop(1, 'rgba(2,2,4,0.9)');
      ctx.fillStyle = bot; ctx.fillRect(0, H * 0.75, W, H * 0.25);
      ctx.restore();
    } else HP.render.drawHideView(ctx, G, W, H);
  };

  /* Set by main.js */
  G.onLose = function () { };
  G.onWin = function () { };

  return G;
})();
