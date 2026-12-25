/* Hollow Pines - defense: weapons, guns, thrown things, traps, alarms, boards,
 * crafting and the workbench. The monster never dies: hits only scare it away. */
var HP = (window.HP = window.HP || {});

HP.combat = (function () {
  var C = {}, U = HP.util, I = HP.items;

  C.init = function (g) {
    g.gear = new HP.Gear(HP.save.get().gear);
    g.thrown = []; g.flares = []; g.traps = []; g.alarms = [];
    g.muzzle = 0;
    var p = g.player;
    p.atkT = 0; p.reloadT = 0; p.swingT = 0;
    if (g.gear.up.battery) p.batteryDrain *= 0.8;
    HP.Player.PACK_SIZE = g.gear.up.pack ? 5 : 4;
  };

  function tip(g, msg, s) { g.toast(msg, s || 2.5); }

  /* ---------- every frame ---------- */
  C.update = function (dt, g) {
    var inp = HP.input, p = g.player, gear = g.gear;
    p.atkT = Math.max(0, p.atkT - dt);
    p.swingT = Math.max(0, p.swingT - dt);
    g.muzzle = Math.max(0, g.muzzle - dt);
    if (g.flash) g.flash.t -= dt;
    if (p.reloadT > 0) {
      p.reloadT -= dt;
      if (p.reloadT <= 0) finishReload(g);
    }
    if (g.state === 'play' && !p.hidden) {
      if (inp.consume('attack')) C.attack(g);
      if (inp.consume('reload')) C.startReload(g);
      if (inp.consume('weapon')) { var w = gear.next(); p.reloadT = 0; tip(g, w ? 'In your hands: ' + I.weapons[w].name + '.' : 'You have no weapon yet. Search the camp.', 2); }
      if (inp.consume('tool')) C.useTool(g);
      if (inp.consume('nextTool')) { var t = gear.nextTool(); tip(g, t ? 'Tool: ' + I.tools[t].name + ' (' + gear.tools[t] + ').' : 'You have no tools. Craft some (C).', 2); }
    } else { inp.consume('attack'); inp.consume('tool'); }
    updateThrown(dt, g);
    updateTraps(dt, g);
    for (var i = g.flares.length - 1; i >= 0; i--) { g.flares[i].t -= dt; if (g.flares[i].t <= 0) g.flares.splice(i, 1); }
  };

  /* ---------- weapons ---------- */
  C.attack = function (g) {
    var p = g.player, gear = g.gear, id = gear.cur;
    if (p.atkT > 0 || p.reloadT > 0) return;
    if (!id) { tip(g, 'You have no weapon. Search the camp for one.'); return; }
    var d = I.weapons[id], st = gear.weapons[id];
    if (d.type === 'melee') {
      if (st.dur <= 0) { tip(g, 'Your ' + d.name.toLowerCase() + ' is broken. Repair it (C).'); return; }
      p.atkT = d.rate; p.swingT = 0.32;
      HP.audio.swing();
      g.emitNoise(p.x, p.y, d.noise * (gear.up.wrap ? 0.5 : 1), false, 'swing');
      var c = g.creature;
      if (c.active() && canHit(g, c, d.range + c.r, d.arc)) {
        st.dur--;
        HP.audio.hit();
        C.scare(g, d.fear, 'hit');
        if (st.dur <= 0) tip(g, 'CRACK! Your ' + d.name.toLowerCase() + ' breaks.', 3);
      }
      return;
    }
    /* a gun */
    if (st.mag <= 0) {
      HP.audio.dryFire(); p.atkT = 0.25;
      if (gear.ammo[d.ammo] > 0) C.startReload(g); else tip(g, 'Click. No ' + d.ammo + '.');
      return;
    }
    st.mag--; p.atkT = d.rate; g.muzzle = 0.07; g.shake = Math.max(g.shake, id === 'shotgun' ? 7 : 4);
    HP.audio.gunshot(id === 'shotgun');
    var cr = g.creature, spread = d.spread * (id === 'shotgun' && gear.up.choke ? 0.6 : 1), range = d.range * (id === 'shotgun' && gear.up.choke ? 1.3 : 1);
    var hit = cr.active() && canHit(g, cr, range, spread, true);
    if (hit) {
      var dist = U.dist(p.x, p.y, cr.x, cr.y);
      /* the shotgun is strongest close up */
      var fear = id === 'shotgun' ? d.fear * U.clamp(1.25 - dist / range, 0.5, 1) : d.fear;
      C.scare(g, fear, 'shot');
    }
    /* everything hears a gunshot. It is from you, so it comes... unless it runs */
    g.emitNoise(p.x, p.y, d.noise, true, 'gun');
    if (st.mag <= 0 && gear.ammo[d.ammo] > 0) tip(g, 'Empty. Press R to reload.', 2);
  };

  /* Is the creature in front of you, near enough, and no wall between? */
  function canHit(g, c, range, arc, isShot) {
    var p = g.player, d = U.dist(p.x, p.y, c.x, c.y);
    if (d > range) return false;
    var to = Math.atan2(c.y - p.y, c.x - p.x);
    var allow = arc + Math.atan2(c.r, Math.max(d, 1));
    if (Math.abs(U.angleDiff(p.angle, to)) > allow) return false;
    return C.lineClear(g.world, p.x, p.y, c.x, c.y, isShot);
  }
  /* Walk along the line in small steps and stop at a wall or a closed door. */
  C.lineClear = function (w, x0, y0, x1, y1) {
    var d = U.dist(x0, y0, x1, y1), n = Math.ceil(d / 8);
    for (var i = 1; i < n; i++) {
      var x = U.lerp(x0, x1, i / n), y = U.lerp(y0, y1, i / n), k;
      for (k = 0; k < w.solids.length; k++) {
        var r = w.solids[k];
        if (r.kind === 'furniture' || r.kind === 'prop') continue;
        if (x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h) return false;
      }
      for (k = 0; k < w.buildings.length; k++) { var dr = w.buildings[k].door; if (dr.locked && x > dr.x && x < dr.x + dr.w && y > dr.y && y < dr.y + dr.h) return false; }
    }
    return true;
  };

  /* Scare the monster. Enough fear and it runs away, then it comes back to this place. */
  C.scare = function (g, amount, how) {
    var c = g.creature, p = g.player;
    c.fear = (c.fear || 0) + amount;
    var pan = U.clamp((c.x - p.x) / 400, -1, 1);
    if (c.fear >= 100) {
      c.flee(p.x, p.y);
      HP.audio.shriek(pan);
      tip(g, 'It shrieks and runs into the trees! It will come back here. Find a new place to hide.', 5);
    } else {
      c.stun(0.5 + amount / 70);
      HP.audio.shriek(pan * 0.5);
      tip(g, how === 'shot' ? 'It flinches... but it is still coming!' : 'It staggers back!', 2);
    }
  };

  /* The monster grabs you. A bat or an axe can push it away one time. */
  C.grab = function (g) {
    var gear = g.gear, id = gear.melee();
    if (!id) return false;
    var st = gear.weapons[id];
    st.dur = Math.max(0, st.dur - 3);
    HP.audio.hit(); g.shake = 10;
    g.creature.fear = 100;
    g.creature.flee(g.player.x, g.player.y);
    HP.audio.shriek(0);
    tip(g, 'It grabs you! You hit it with the ' + I.weapons[id].name.toLowerCase() + ' and it lets go! RUN. Hide somewhere new.', 5);
    return true;
  };

  C.startReload = function (g) {
    var p = g.player, gear = g.gear, id = gear.cur;
    if (!id || p.reloadT > 0) return;
    var d = I.weapons[id], st = gear.weapons[id];
    if (d.type !== 'gun') return;
    if (st.mag >= gear.magSize(id)) { tip(g, 'It is full.', 1.5); return; }
    if (gear.ammo[d.ammo] <= 0) { tip(g, 'No ' + d.ammo + ' left. Craft some (C) or search more.'); return; }
    p.reloadT = d.reload * (gear.up.speedload ? 0.5 : 1);
    HP.audio.reload(id === 'shotgun');
  };
  function finishReload(g) {
    var gear = g.gear, id = gear.cur, d = id && I.weapons[id];
    if (!d || d.type !== 'gun') return;
    var st = gear.weapons[id], n = Math.min(gear.magSize(id) - st.mag, gear.ammo[d.ammo]);
    st.mag += n; gear.ammo[d.ammo] -= n;
    HP.audio.reload(id === 'shotgun');
  }

  /* ---------- tools: throw or put down ---------- */
  C.useTool = function (g) {
    var p = g.player, gear = g.gear, t = gear.tool;
    if (!gear.tools[t]) t = gear.nextTool();
    if (!t) { tip(g, 'You have no tools. Find cans, or craft (C).'); return; }
    var kind = I.tools[t].kind;
    if (kind === 'throw') {
      var aim = aimPoint(g, 250);
      g.thrown.push({ t: t, x0: p.x, y0: p.y, x1: aim.x, y1: aim.y, x: p.x, y: p.y, h: 30, time: 0, dur: 0.55 + aim.d / 900 });
      gear.tools[t]--;
      HP.audio.swing();
    } else if (kind === 'place') {
      var px = p.x + Math.cos(p.angle) * 24, py = p.y + Math.sin(p.angle) * 24;
      if (g.world.isBlocked(px, py, 6, true)) { tip(g, 'There is no room here.'); return; }
      gear.tools[t]--;
      if (t === 'traps') { g.traps.push({ x: px, y: py, armed: true }); tip(g, 'You set the bear trap. Do not step on it!'); HP.audio.trapSnap(0); }
      else { g.alarms.push({ x: px, y: py, cd: 0 }); tip(g, 'You hang the can alarm. It will ring if something walks by.'); HP.audio.clatter(0); }
      g.emitNoise(p.x, p.y, 100, false, 'place');
    } else {
      /* boards: nail them on the nearest door */
      var best = null, bd = 90;
      g.world.buildings.forEach(function (b) { var d = b.door; if (d.boarded) return; var dd = U.dist(p.x, p.y, d.cx, d.cy); if (dd < bd) { bd = dd; best = d; } });
      if (!best) { tip(g, 'Stand next to a door to nail boards on it.'); return; }
      if ((best.boards || 0) >= 3) { tip(g, 'This door has all the boards it can take.'); return; }
      gear.tools[t]--;
      best.boards = (best.boards || 0) + 1;
      HP.audio.hammer();
      g.emitNoise(p.x, p.y, 320, true, 'hammer');
      tip(g, 'You nail a board on the door (' + best.boards + '/3). That was loud!', 3);
    }
    if (!gear.tools[gear.tool]) gear.nextTool();
  };

  /* Where a throw lands: where you look (it stops at walls). */
  function aimPoint(g, maxD) {
    var p = g.player, a = p.angle, d = maxD, w = g.world;
    if (g.look && HP.settings.looks()) d = U.clamp(maxD * (1 + g.look.pitch * 1.5), 80, 340);
    var x = p.x, y = p.y, step = 10, n = Math.floor(d / step);
    for (var i = 1; i <= n; i++) {
      var nx = p.x + Math.cos(a) * i * step, ny = p.y + Math.sin(a) * i * step;
      if (!C.lineClear(w, x, y, nx, ny) || w.isBlocked(nx, ny, 3, false)) break;
      x = nx; y = ny;
    }
    return { x: x, y: y, d: U.dist(p.x, p.y, x, y) };
  }

  function updateThrown(dt, g) {
    for (var i = g.thrown.length - 1; i >= 0; i--) {
      var o = g.thrown[i];
      if (o.landed) {
        if (o.t === 'firecrackers') {
          o.fuse -= dt;
          if (o.fuse <= 0) {
            o.fuse = 0.22 + Math.random() * 0.15; o.bangs--;
            HP.audio.firecracker(U.clamp((o.x - g.player.x) / 400, -1, 1));
            g.emitNoise(o.x, o.y, 650, true, 'firecracker');
            g.flash = { x: o.x, y: o.y, t: 0.08 };
            if (o.bangs <= 0) g.thrown.splice(i, 1);
          }
        }
        continue;
      }
      o.time += dt;
      var k = Math.min(1, o.time / o.dur);
      o.x = U.lerp(o.x0, o.x1, k); o.y = U.lerp(o.y0, o.y1, k);
      o.h = 30 * (1 - k) + Math.sin(k * Math.PI) * (40 + o.dur * 40);
      if (k >= 1) land(g, o, i);
    }
  }
  function land(g, o, i) {
    var pan = U.clamp((o.x - g.player.x) / 400, -1, 1), c = g.creature;
    o.landed = true; o.h = 0;
    if (o.t === 'cans') {
      HP.audio.clatter(pan);
      g.emitNoise(o.x, o.y, 380, false, 'can');
      g.thrown.splice(i, 1);
    } else if (o.t === 'firecrackers') {
      HP.audio.fuse(); o.fuse = 1; o.bangs = 5;
    } else if (o.t === 'flares') {
      HP.audio.flare();
      g.flares.push({ x: o.x, y: o.y, t: 25, r: 170 });
      g.thrown.splice(i, 1);
      if (c.active() && U.dist(c.x, c.y, o.x, o.y) < 190) c.avoid(o.x, o.y, 190);
    }
  }

  function updateTraps(dt, g) {
    var c = g.creature, p = g.player, i;
    if (!c.active()) return;
    var pan = U.clamp((c.x - p.x) / 400, -1, 1);
    for (i = g.traps.length - 1; i >= 0; i--) {
      var t = g.traps[i];
      if (U.dist(c.x, c.y, t.x, t.y) < 22 && c.state !== 'flee' && c.state !== 'trapped') {
        g.traps.splice(i, 1);
        HP.audio.trapSnap(pan); HP.audio.shriek(pan);
        c.trap(6);
        g.emitNoise(t.x, t.y, 450, true, 'trap');
        tip(g, 'SNAP! Your bear trap caught it. You have a few seconds!', 3.5);
      }
    }
    g.alarms.forEach(function (a) {
      a.cd -= dt;
      if (a.cd <= 0 && U.dist(c.x, c.y, a.x, a.y) < 60) {
        a.cd = 10;
        HP.audio.alarm(U.clamp((a.x - p.x) / 400, -1, 1));
        tip(g, 'Your can alarm is ringing! It is near ' + where(g, a) + '.', 3.5);
      }
    });
  }
  /* "the kitchen", "the north", ... for alarm messages */
  function where(g, a) {
    var best = null, bd = 260;
    g.world.buildings.forEach(function (b) { var d = U.dist(a.x, a.y, b.x + b.w / 2, b.y + b.h / 2); if (d < bd) { bd = d; best = b; } });
    if (best) return best.name.toLowerCase().replace(/\b\w/g, function (m) { return m.toUpperCase(); });
    var p = g.player, dx = a.x - p.x, dy = a.y - p.y;
    return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'the east' : 'the west') : (dy > 0 ? 'the south' : 'the north');
  }

  /* Can the monster step here? It will not walk into a burning flare. */
  C.inFlare = function (g, x, y) {
    for (var i = 0; i < g.flares.length; i++) { var f = g.flares[i]; if (U.dist(x, y, f.x, f.y) < f.r) return f; }
    return null;
  };

  /* ---------- loot from stashes ---------- */
  C.give = function (g, item, found) {
    var gear = g.gear;
    switch (item.kind) {
      case 'weapon':
        var more = gear.addWeapon(item.w);
        if (more) found.push(more);
        else { found.push('a ' + I.weapons[item.w].name.toLowerCase()); if (item.mag) gear.weapons[item.w].mag = Math.min(item.mag, gear.magSize(item.w)); }
        return true;
      case 'ammo': gear.ammo[item.a] += item.n; found.push(I.label(item.a, item.n)); return true;
      case 'part': gear.parts[item.p] += item.n; found.push(I.label(item.p, item.n)); return true;
      case 'tool': gear.tools[item.t] += item.n; if (!gear.tools[gear.tool]) gear.tool = item.t; found.push(item.n + ' ' + I.tools[item.t].name.toLowerCase() + (item.n > 1 ? 's' : '')); return true;
    }
    return false;
  };

  /* ---------- crafting and upgrades (called by the screens) ---------- */
  C.craft = function (g, id) {
    var r = I.recipes.filter(function (q) { return q.id === id; })[0], gear = g.gear;
    if (!r || !gear.have(r.cost)) return false;
    if (r.gives.repair) {
      var m = gear.order.filter(function (w) { return I.weapons[w].type === 'melee'; });
      if (!m.length) { tip(g, 'You have no bat or axe to repair.'); return false; }
      m.forEach(function (w) { gear.weapons[w].dur = Math.min(gear.maxDur(w), gear.weapons[w].dur + r.gives.repair); });
    }
    gear.pay(r.cost);
    if (r.gives.tool) { gear.tools[r.gives.tool] += r.gives.n; gear.tool = r.gives.tool; }
    if (r.gives.ammo) gear.ammo[r.gives.ammo] += r.gives.n;
    HP.audio.craft();
    g.emitNoise(g.player.x, g.player.y, 110, false, 'craft');
    return true;
  };
  C.upgrade = function (g, id) {
    var u = I.upgrades.filter(function (q) { return q.id === id; })[0], gear = g.gear;
    if (!u || gear.up[id] || !gear.have(u.cost) || (u.need && !gear.weapons[u.need])) return false;
    gear.pay(u.cost);
    gear.up[id] = true;
    if (id === 'grip') gear.order.forEach(function (w) { if (I.weapons[w].type === 'melee') gear.weapons[w].dur = Math.round(gear.weapons[w].dur * 1.5); });
    if (id === 'battery') g.player.batteryDrain *= 0.8;
    if (id === 'pack') HP.Player.PACK_SIZE = 5;
    HP.audio.hammer();
    g.emitNoise(g.player.x, g.player.y, 200, false, 'bench');
    return true;
  };

  /* Text for the HUD weapon box */
  C.hudText = function (g) {
    var gear = g.gear, id = gear.cur, out = { name: 'No weapon', ammo: '', dur: -1, tool: '' };
    if (id) {
      var d = I.weapons[id], st = gear.weapons[id];
      out.name = d.name;
      if (d.type === 'gun') out.ammo = (g.player.reloadT > 0 ? 'reloading' : st.mag + ' | ' + gear.ammo[d.ammo]);
      else out.dur = st.dur / gear.maxDur(id);
    }
    var t = gear.tool;
    if (gear.tools[t] > 0) out.tool = I.tools[t].short + ' x' + gear.tools[t];
    return out;
  };

  return C;
})();
