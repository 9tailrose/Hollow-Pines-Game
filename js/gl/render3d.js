/* Hollow Pines - draws one 3D frame.
 * 1) Shadow pass: the moon "sees" the scene and stores how far things are.
 * 2) Main pass: every surface gets moonlight, the flashlight, small lamps and fog.
 * 3) Effects: noise rings. The 2D canvas on top adds the hiding views. */
var HP = (window.HP = window.HP || {});

HP.render3d = (function () {
  var R = {}, U = HP.util, M = HP.m4, gl, W3 = null, MD = null, cur = null;
  var IDENT = M.ident();

  function lerp3(a, b, t) { return [U.lerp(a[0], b[0], t), U.lerp(a[1], b[1], t), U.lerp(a[2], b[2], t)]; }
  function norm(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }

  /* Build the 3D world for a new night (called by game.start). */
  R.setup = function (world) {
    if (!HP.gl.ok) return;
    gl = HP.gl.gl;
    if (!MD) MD = new HP.Models();
    if (cur === world) return;
    var t0 = performance.now();
    W3 = new HP.World3D(world);
    R.signs = makeSigns(world);
    cur = world;
    R.buildMs = Math.round(performance.now() - t0);
  };

  /* Building name boards: text drawn on a small canvas, used as a texture. */
  function makeSigns(world) {
    var out = [];
    world.buildings.forEach(function (b) {
      var c = document.createElement('canvas'), x = c.getContext('2d');
      c.width = 256; c.height = 64;
      x.fillStyle = '#5e4630'; x.fillRect(0, 0, 256, 64);
      x.fillStyle = '#4a3624'; for (var i = 0; i < 4; i++) x.fillRect(0, 15 + i * 16, 256, 2);
      x.strokeStyle = '#2e2116'; x.lineWidth = 6; x.strokeRect(3, 3, 250, 58);
      x.fillStyle = '#efe2c4'; x.font = 'bold 30px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      var name = b.name, size = 30;
      while (x.measureText(name).width > 230 && size > 14) { size -= 2; x.font = 'bold ' + size + 'px Georgia, serif'; }
      x.fillText(name, 128, 34);
      var d = b.door, nx = 0, nz = 0;
      if (d.side === 's') nz = 1; else if (d.side === 'n') nz = -1; else if (d.side === 'e') nx = 1; else nx = -1;
      /* the board stands beside the door, facing out */
      var px = d.outside.x + (nz ? 52 : 0) + nx * 6, pz = d.outside.y + (nx ? 52 : 0) + nz * 6;
      var ry = Math.atan2(nx, nz);   // turn so the board faces (nx, nz)
      var hw = 30, hh = 7.5;
      var data = new Float32Array([
        -hw, 0, 0, 0, 0, 1, 0, 1, hw, 0, 0, 0, 0, 1, 1, 1, hw, 2 * hh, 0, 0, 0, 1, 1, 0,
        -hw, 0, 0, 0, 0, 1, 0, 1, hw, 2 * hh, 0, 0, 0, 1, 1, 0, -hw, 2 * hh, 0, 0, 0, 1, 0, 0]);
      var post = new HP.MeshBuilder();
      post.box(0, 0, -1.5, 4, 56, 3, '#3a2a1c');
      post.box(0, 39, -2, hw * 2 + 4, 19, 1.5, '#2e2116');
      out.push({ mesh: HP.gl.texMesh(data), tex: HP.gl.texture(c), post: post.build(), m: M.trs(px, 0, pz, ry), mq: M.mul(M.trs(px, 0, pz, ry), M.translate(0, 40, 0)) });
    });
    return out;
  }

  /* ---------- Model posing (player, creature, doors, items) ---------- */
  function list(g, cam) {
    var out = [], p = g.player, t = g.realTime;
    function add(mesh, m, tint, glow) { out.push({ mesh: mesh, m: m, tint: tint || null, glow: !!glow }); }

    /* doors */
    g.world.buildings.forEach(function (b) {
      var d = b.door;
      if (d.boarded) return;
      var T = HP.WALL, horiz = d.side === 'n' || d.side === 's', w = horiz ? d.w : d.h, m;
      var hx, hz, ryC, ryO;
      if (d.side === 's') { hx = d.x; hz = b.y + b.h - T / 2; ryC = 0; ryO = Math.PI / 2; }
      else if (d.side === 'n') { hx = d.x; hz = b.y + T / 2; ryC = 0; ryO = -Math.PI / 2; }
      else if (d.side === 'w') { hx = b.x + T / 2; hz = d.y; ryC = -Math.PI / 2; ryO = 0; }
      else { hx = b.x + b.w - T / 2; hz = d.y; ryC = -Math.PI / 2; ryO = -Math.PI; }
      d.anim = U.lerp(d.anim === undefined ? (d.locked ? 0 : 1) : d.anim, d.locked ? 0 : 1, Math.min(1, (g.dt || 0.016) * 7));
      var ry = U.lerp(ryC, ryO, d.anim * 0.92);
      add(MD.panel(w), M.trs(hx, 6, hz, ry));
      if (d.locked && d.lock) {
        var ox = d.outside.x - d.cx, oz = d.outside.y - d.cy, ol = Math.hypot(ox, oz) || 1; ox /= ol; oz /= ol;
        var face = Math.atan2(ox, oz);
        if (d.lock.type === 'key') add(MD.padlock, M.trs(d.cx + ox * 4.5 + (horiz ? 9 : 0), 28, d.cy + oz * 4.5 + (horiz ? 0 : 9), face));
        else add(MD.keypad, M.trs(d.cx + ox * 8 + (horiz ? d.w / 2 + 14 : 0), 30, d.cy + oz * 8 + (horiz ? 0 : d.h / 2 + 14), face));
      }
    });

    /* things you can pick up or use */
    g.world.inter.forEach(function (it) {
      if (it.done) return;
      if (Math.abs(it.x - cam.eye[0]) > 1600 || Math.abs(it.y - cam.eye[2]) > 1600) return;
      var bob = Math.sin(t * 2.5 + it.x) * 1.5;
      if (it.kind === 'note') add(MD.note, M.trs(it.x, 7, it.y, (it.x % 7) / 10 - 0.3), null);
      else if (it.kind === 'food') add(MD.can, M.trs(it.x, 7, it.y, it.x));
      else if (it.kind === 'battery') add(MD.battery, M.trs(it.x, 7, it.y, it.x));
      else if (it.kind === 'stash') {
        for (var k = 0; k < 3; k++) {
          var ph = (t * 0.8 + k / 3) % 1, s = Math.sin(ph * Math.PI) * 1.2;
          add(MD.sparkle, M.trs(it.x + [-7, 6, 2][k], 14 + k * 6 + ph * 10, it.y + [-4, 3, 8][k], t + k, s), [1, 1, 1, 1], true);
        }
      } else if (it.kind === 'bush') {
        var q = it.bush, n = q.picks || 0, pos = [[8, 16, 10], [-10, 12, 8], [3, 26, -6], [12, 10, -6], [-6, 22, 4], [-12, 8, -6]];
        for (var j = 0; j < Math.min(n * 3, 6); j++) add(q.berry === 'white' ? MD.berryWhite : MD.berryRed, M.trs(q.x + pos[j][0], pos[j][1], q.y + pos[j][2], j));
      }
    });

    /* the player (not in first person: you ARE the camera) */
    if (!p.hidden && (cam.view !== 'first' || cam.hidden)) posePlayer(p, add, t, g);
    defenseItems(g, add, t);
    /* the creature */
    var c = g.creature;
    if (c.active()) poseCreature(c, g, add, R.lit, t);
    return out;
  }

  /* Thrown things, flares, traps, can alarms and boards on doors */
  function defenseItems(g, add, t) {
    (g.thrown || []).forEach(function (o) {
      var mesh = o.t === 'cans' ? MD.can : o.t === 'flares' ? MD.flare : MD.firecracker;
      add(mesh, M.mul(M.trs(o.x, o.h + 3, o.y, t * 9), M.rotZ(o.landed ? 1.57 : t * 12)));
      if (o.landed && o.t === 'firecrackers') add(MD.flareGlow, M.trs(o.x + 6, 4, o.y, 0, 0.3 + Math.random() * 0.3), null, true);
    });
    (g.flares || []).forEach(function (f) {
      add(MD.flare, M.trs(f.x, 3, f.y, f.x));
      add(MD.flareGlow, M.trs(f.x + Math.cos(-f.x) * 8, 4, f.y - Math.sin(-f.x) * 8, 0, 0.9 + Math.random() * 0.4), null, true);
    });
    (g.traps || []).forEach(function (tp) { add(MD.trap, M.trs(tp.x, 0.5, tp.y, tp.x)); });
    (g.alarms || []).forEach(function (a) {
      var shake = a.cd > 8 ? Math.sin(t * 40) * 0.08 : 0;
      add(MD.alarm, M.trs(a.x, 0, a.y, a.x + shake));
    });
    var T = HP.WALL;
    g.world.buildings.forEach(function (b) {
      var d = b.door, n = d.boards || 0;
      for (var i = 0; i < n; i++) {
        var horiz = d.side === 'n' || d.side === 's', y = 16 + i * 17;
        var ox = d.side === 'e' ? T / 2 + 3 : d.side === 'w' ? -T / 2 - 3 : 0, oz = d.side === 's' ? T / 2 + 3 : d.side === 'n' ? -T / 2 - 3 : 0;
        var len = (horiz ? d.w : d.h) + 18;
        var m = M.mul(M.trs(d.cx + ox, y, d.cy + oz, horiz ? 0 : Math.PI / 2), M.mul(M.rotZ(i % 2 ? 0.16 : -0.12), M.scale(len, 8, 3)));
        add(MD.board, m);
      }
    });
  }

  function posePlayer(p, add, t, g) {
    var base = M.trs(p.x, 0, p.y, -p.angle);
    var step = p.moving ? Math.sin(p.walkCycle) : 0, run = p.running ? 1.5 : 1;
    var bob = p.moving ? Math.abs(Math.cos(p.walkCycle)) * 1.6 : Math.sin(t * 2) * 0.4;
    var scared = (p.scaredT || 0) > 0;
    function at() { var m = base; for (var i = 0; i < arguments.length; i++) m = M.mul(m, arguments[i]); return m; }
    add(MD.p.leg, at(M.translate(0, 15, 4.5), M.rotZ(step * 0.55 * run)));
    add(MD.p.leg, at(M.translate(0, 15, -4.5), M.rotZ(-step * 0.55 * run)));
    add(MD.p.torso, at(M.translate(0, 12 + bob, 0), M.rotZ(p.running ? -0.18 : 0)));
    var aa = p.light ? 1.25 : 0.25 - step * 0.5 * run;
    add(MD.p.arm, at(M.translate(0, 33 + bob, 10.5), M.rotZ(aa)));
    /* the other hand holds the weapon */
    var gear = g && g.gear, wid = gear && gear.cur, wd = wid && HP.items.weapons[wid];
    var al = step * 0.55 * run, theta = 0;
    if (wd) {
      if (wd.type === 'gun') { al = 1.45 - (p.atkT > wd.rate - 0.12 ? 0.25 : 0); theta = al - Math.PI / 2 + 0.05; }
      else {
        var k = p.swingT / 0.32;
        al = p.swingT > 0 ? -0.1 + 2.1 * k : 0.35 + step * 0.2;
        theta = al + 0.85;
      }
    }
    add(MD.p.arm, at(M.translate(0, 33 + bob, -10.5), M.rotZ(al)));
    if (wd) {
      var wh = at(M.translate(13 * Math.sin(al), 33 + bob - 13 * Math.cos(al), -10.5), M.rotZ(theta));
      add(MD.w[wid], wh);
      if (g.muzzle > 0 && wd.type === 'gun') add(MD.muzzle, M.mul(wh, M.translate(wid === 'shotgun' ? 44 : 23, 1.8, 0)), null, true);
    }
    var hand = at(M.translate(13 * Math.sin(aa), 33 + bob - 13 * Math.cos(aa), 10.5), M.rotZ(aa - Math.PI / 2 + (p.light ? 0.25 : 0.3)));
    add(MD.p.torch, hand);
    if (p.light) add(MD.p.lens, hand, null, true);
    var head = at(M.translate(1, 46 + bob, 0), M.rotY(scared ? Math.sin(t * 30) * 0.06 : 0));
    add(MD.p.head, head);
    var blink = p.blinkT < 0 ? 0.15 : 1, es = scared ? 1.3 : 1;
    add(MD.p.eye, M.mul(head, M.mul(M.translate(9.2, 1.5, 3.8), M.scale(es, es * blink, es))));
    add(MD.p.eye, M.mul(head, M.mul(M.translate(9.2, 1.5, -3.8), M.scale(es, es * blink, es))));
    add(MD.p.mouth, M.mul(head, M.mul(M.translate(9.9, -5.2, 0), M.scale(1, scared ? 2.6 : 1, scared ? 0.7 : 1))));
  }

  function poseCreature(c, g, add, lit, t) {
    var sc = 0.88, s = c.sway, moving = c.speed > 1, step = moving ? Math.sin(s * 4.5) : 0;
    var hunt = c.state === 'chase' || c.state === 'bang';
    var base = M.mul(M.trs(c.x, 0, c.y, -c.angle), M.scale(sc, sc, sc));
    function at() { var m = base; for (var i = 0; i < arguments.length; i++) m = M.mul(m, arguments[i]); return m; }
    add(MD.c.leg, at(M.translate(0, 38, 5), M.rotZ(step * 0.45)));
    add(MD.c.leg, at(M.translate(0, 38, -5), M.rotZ(-step * 0.45)));
    var hurt = c.state === 'stunned' || c.state === 'trapped';
    var lean = hurt ? 0.35 + Math.sin(t * 20) * 0.05 : c.state === 'flee' ? -0.5 : hunt ? -0.32 : -0.12;
    var body = at(M.translate(0, 66, 0), M.rotZ(lean + Math.sin(t * 1.3) * 0.03));
    add(MD.c.body, body);
    var reach = hurt ? 2.3 : hunt ? 1.0 : 0.1;
    add(MD.c.arm, M.mul(body, M.mul(M.translate(2, 22, 11), M.rotZ(reach + step * 0.4 + Math.sin(t * 2.1) * 0.05))));
    add(MD.c.arm, M.mul(body, M.mul(M.translate(2, 22, -11), M.rotZ(reach - step * 0.4 + Math.sin(t * 1.7) * 0.05))));
    var head = M.mul(body, M.mul(M.translate(6, 36, 0), M.mul(M.rotZ(hunt ? 0.25 : -0.15), M.rotY(Math.sin(t * 0.7) * 0.25))));
    add(MD.c.head, head);
    add(lit ? MD.c.eyes : MD.c.eyesDim, M.mul(head, M.translate(6.6, 1, 0)), null, lit);
  }

  /* ---------- Light settings from the time of day ---------- */
  function lights(g) {
    var dk = g.darkness(), n = U.clamp(dk.a / 0.82, 0, 1);
    var dusk = U.clamp(1 - Math.abs(n - 0.35) / 0.3, 0, 1);
    var sunDay = [1.05, 0.96, 0.84], sunDusk = [1.0, 0.6, 0.38], moon = [0.3, 0.36, 0.58];
    var sun = n < 0.35 ? lerp3(sunDay, sunDusk, n / 0.35) : lerp3(sunDusk, moon, U.clamp((n - 0.35) / 0.45, 0, 1));
    var amb = lerp3([0.42, 0.46, 0.54], [0.075, 0.085, 0.14], Math.pow(n, 0.8));
    var fogDay = [0.6, 0.66, 0.7], fogDusk = [0.42, 0.33, 0.33], fogNight = [0.012, 0.018, 0.035];
    var fog = n < 0.35 ? lerp3(fogDay, fogDusk, n / 0.35) : lerp3(fogDusk, fogNight, U.clamp((n - 0.35) / 0.5, 0, 1));
    var sky = lerp3([0.5, 0.6, 0.75], [0.1, 0.13, 0.22], n);
    var dens = U.lerp(1 / 2600, 1 / 720, Math.pow(n, 1.2));
    /* the sun goes down in the west; the moon is high in the south-east */
    var sunDir = n < 0.5 ? norm([-0.55, U.lerp(0.85, 0.45, n * 2), -0.35]) : norm([0.35, 0.8, 0.45]);
    return { sun: sun, amb: amb, fog: fog, sky: sky, dens: dens, dir: sunDir, n: n, dusk: dusk };
  }

  /* ---------- One frame ---------- */
  R.draw = function (g, pw, ph) {
    if (!W3) return;
    var cam = HP.cam3d.compute(g, pw, ph), L = lights(g), p = g.player, quality = HP.settings.get('quality');
    R.cam = cam;
    R.lit = p.light && U.dist(p.x, p.y, g.creature.x, g.creature.y) < 340 && Math.abs(U.angleDiff(p.angle, Math.atan2(g.creature.y - p.y, g.creature.x - p.x))) < 0.5;
    var items = list(g, cam);
    var inside = g.world.buildingAt(p.x, p.y);
    var focus = cam.view === 'high' && !cam.hidden ? [g.cam.x, 0, g.cam.y] : [p.x, 0, p.y];

    /* ----- 1) shadows from the moon / sun ----- */
    var shadowOn = quality === 'high';
    var svp = null;
    if (shadowOn) {
      var S = HP.gl.shadow, ext = cam.view === 'high' ? 760 : 900;
      var sc = [focus[0] + (cam.view === 'high' ? 0 : cam.fwd[0] * 380), 0, focus[2] + (cam.view === 'high' ? 0 : cam.fwd[2] * 380)];
      /* snap to texels so shadows do not shimmer when you walk */
      var texel = ext * 2 / S.size; sc[0] = Math.round(sc[0] / texel) * texel; sc[2] = Math.round(sc[2] / texel) * texel;
      var leye = [sc[0] + L.dir[0] * 1200, L.dir[1] * 1200, sc[2] + L.dir[2] * 1200];
      svp = M.mul(M.ortho(-ext, ext, -ext, ext, 10, 2800), M.lookAt(leye, sc, [0, 1, 0]));
      gl.bindFramebuffer(gl.FRAMEBUFFER, S.fb);
      gl.viewport(0, 0, S.size, S.size);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.colorMask(false, false, false, false);
      gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4);
      gl.disable(gl.CULL_FACE);
      var dp = HP.gl.progs.depth;
      gl.useProgram(dp.p);
      gl.uniformMatrix4fv(dp.u.uVP, false, svp);
      gl.uniformMatrix4fv(dp.u.uModel, false, IDENT);
      var spl = M.frustum(svp);
      W3.list.forEach(function (m) { if (M.boxVisible(spl, m.bounds.min, m.bounds.max)) HP.gl.draw(m); });
      W3.buildings.forEach(function (bb) {
        if (bb.walls && M.boxVisible(spl, bb.walls.bounds.min, bb.walls.bounds.max)) HP.gl.draw(bb.walls);
        if (bb.roof && M.boxVisible(spl, bb.roof.bounds.min, bb.roof.bounds.max)) HP.gl.draw(bb.roof);
      });
      items.forEach(function (it) { if (it.glow) return; gl.uniformMatrix4fv(dp.u.uModel, false, it.m); HP.gl.draw(it.mesh); });
      gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.colorMask(true, true, true, true);
      gl.enable(gl.CULL_FACE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    /* ----- 2) the main pass ----- */
    gl.viewport(0, 0, pw, ph);
    gl.clearColor(L.fog[0], L.fog[1], L.fog[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    var P = HP.gl.progs.main;
    gl.useProgram(P.p);
    setLight(P, g, cam, L, svp, shadowOn, pw, ph);
    gl.uniformMatrix4fv(P.u.uVP, false, cam.vp);
    gl.uniformMatrix4fv(P.u.uModel, false, IDENT);
    gl.uniform4f(P.u.uTint, 1, 1, 1, 1);
    /* see-through circle around the player for walls, roofs and leaves in the way */
    var pp = M.project(cam.vp, p.x, 30, p.y), dcam = Math.hypot(cam.eye[0] - p.x, cam.eye[1] - 30, cam.eye[2] - p.y);
    if (cam.cut > 0 && !cam.hidden && pp.w > 0) { gl.uniform3f(P.u.uCutP, pp.x * 0.5 + 0.5, pp.y * 0.5 + 0.5, dcam - 26); gl.uniform1f(P.u.uCutR, cam.cut); }
    else gl.uniform1f(P.u.uCutR, 0);
    gl.uniform2f(P.u.uRes, pw, ph);

    var fr = M.frustum(cam.vp), drawn = 0;
    HP.gl.draw(W3.farGround);
    W3.list.forEach(function (m) { if (M.boxVisible(fr, m.bounds.min, m.bounds.max)) { HP.gl.draw(m); drawn++; } });
    gl.disable(gl.CULL_FACE);   // walls and roofs are seen from both sides
    W3.buildings.forEach(function (bb) {
      if (bb.walls && M.boxVisible(fr, bb.walls.bounds.min, bb.walls.bounds.max)) HP.gl.draw(bb.walls);
      var hideRoof = bb.b === inside && (cam.view === 'high' || cam.hidden || cam.view === 'shoulder');
      if (bb.roof && !hideRoof && M.boxVisible(fr, bb.roof.bounds.min, bb.roof.bounds.max)) HP.gl.draw(bb.roof);
    });
    HP.gl.draw(W3.water);
    gl.uniform1f(P.u.uCutR, 0);
    items.forEach(function (it) {
      gl.uniformMatrix4fv(P.u.uModel, false, it.m);
      if (it.tint) gl.uniform4f(P.u.uTint, it.tint[0], it.tint[1], it.tint[2], it.tint[3]);
      HP.gl.draw(it.mesh);
      if (it.tint) gl.uniform4f(P.u.uTint, 1, 1, 1, 1);
    });
    gl.enable(gl.CULL_FACE);
    R.drawnChunks = drawn;

    /* ----- signs (text textures) ----- */
    var TP = HP.gl.progs.tex;
    gl.useProgram(TP.p);
    setLight(TP, g, cam, L, svp, shadowOn, pw, ph);
    gl.uniformMatrix4fv(TP.u.uVP, false, cam.vp);
    gl.uniform1f(TP.u.uAlpha, 1);
    gl.disable(gl.CULL_FACE);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(TP.u.uTex, 0);
    R.signs.forEach(function (s) {
      gl.uniformMatrix4fv(TP.u.uModel, false, s.mq);
      gl.bindTexture(gl.TEXTURE_2D, s.tex);
      HP.gl.draw(s.mesh);
    });
    gl.useProgram(P.p);
    gl.uniformMatrix4fv(P.u.uModel, false, IDENT);
    R.signs.forEach(function (s) { gl.uniformMatrix4fv(P.u.uModel, false, s.m); HP.gl.draw(s.post); });

    /* ----- 3) noise rings on the ground (see-through, glowing) ----- */
    if (g.rings.length) {
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE); gl.depthMask(false);
      g.rings.forEach(function (r) {
        var k = r.t / r.life, rad = Math.max(1, r.max * k);
        gl.uniformMatrix4fv(P.u.uModel, false, M.trs(r.x, 2.5, r.y, 0, rad, 1, rad));
        if (r.loud) gl.uniform4f(P.u.uTint, 1, 0.66, 0.55, 0.45 * (1 - k)); else gl.uniform4f(P.u.uTint, 0.78, 0.82, 1, 0.25 * (1 - k));
        HP.gl.draw(MD.ring);
      });
      gl.depthMask(true); gl.disable(gl.BLEND);
      gl.uniform4f(P.u.uTint, 1, 1, 1, 1);
    }

    /* ----- 4) first person: your own hand with the flashlight ----- */
    if (cam.view === 'first' && !cam.hidden && !p.hidden) {
      gl.clear(gl.DEPTH_BUFFER_BIT);
      var hp = M.perspective(60 * Math.PI / 180, cam.aspect, 0.5, 50);
      gl.uniformMatrix4fv(P.u.uVP, false, hp);
      gl.uniform3f(P.u.uCam, 0, 0, 0);
      gl.uniform1f(P.u.uFogDens, 0);
      gl.uniform1f(P.u.uShadowOn, 0);
      var sw = Math.sin(g.look.bob) * 0.12, sv = Math.abs(Math.cos(g.look.bob)) * 0.1;
      /* in "view space" the camera looks down -z; the hand points forward (-z) */
      var hm = M.mul(M.translate(2.0 + sw, -1.55 - sv + (p.light ? 0.15 : -0.3), -4.3), M.mul(M.rotY(Math.PI / 2 + 0.18), M.rotZ(0.08)));
      /* light the hand as if it were at the player */
      gl.uniform3f(P.u.uSpotPos, 0, 0, 0);
      gl.uniform3f(P.u.uSpotDir, 0, 0, -1);
      gl.uniformMatrix4fv(P.u.uModel, false, hm);
      HP.gl.draw(MD.hand);
      if (p.light) HP.gl.draw(MD.handLens);
      /* the weapon in the other hand */
      var fid = g.gear && g.gear.cur;
      if (fid) {
        var fd = HP.items.weapons[fid], fm;
        if (fd.type === 'gun') {
          var kick = p.atkT > fd.rate - 0.1 ? 0.35 : 0;
          fm = M.mul(M.translate(-1.25 + sw, -1.35 - sv + kick * 0.3, -3.4 + kick), M.mul(M.rotY(Math.PI / 2 + 0.12), M.mul(M.rotZ(kick * 0.6), M.scale(0.075, 0.075, 0.075))));
        } else {
          var sk = p.swingT / 0.32, sa = p.swingT > 0 ? -0.6 + 2.8 * sk : 1.15;
          fm = M.mul(M.translate(-1.9 + sw + (p.swingT > 0 ? (1 - sk) * 1.6 : 0), -2.2 - sv, -4.2), M.mul(M.rotY(Math.PI / 2 - 0.25), M.mul(M.rotZ(sa), M.scale(0.075, 0.075, 0.075))));
        }
        gl.uniformMatrix4fv(P.u.uModel, false, fm);
        HP.gl.draw(MD.w[fid]);
        if (g.muzzle > 0 && fd.type === 'gun') { gl.uniformMatrix4fv(P.u.uModel, false, M.mul(fm, M.translate(fid === 'shotgun' ? 44 : 23, 1.8, 0))); HP.gl.draw(MD.muzzle); }
      }
    }
  };

  function setLight(P, g, cam, L, svp, shadowOn, pw, ph) {
    var p = g.player, t = g.realTime;
    gl.uniform3f(P.u.uCam, cam.eye[0], cam.eye[1], cam.eye[2]);
    gl.uniform3f(P.u.uSunDir, L.dir[0], L.dir[1], L.dir[2]);
    gl.uniform3f(P.u.uSunCol, L.sun[0], L.sun[1], L.sun[2]);
    gl.uniform3f(P.u.uAmb, L.amb[0], L.amb[1], L.amb[2]);
    gl.uniform3f(P.u.uSky, L.sky[0], L.sky[1], L.sky[2]);
    gl.uniform3f(P.u.uFogCol, L.fog[0], L.fog[1], L.fog[2]);
    gl.uniform1f(P.u.uFogDens, L.dens);
    if (P.u.uTime) gl.uniform1f(P.u.uTime, t);
    /* the flashlight */
    var flick = 1;
    if (p.light && p.battery < 20) flick = Math.random() < 0.08 ? 0.2 : 0.85 + Math.random() * 0.15;
    R.flick = flick;
    var a = p.angle, look = HP.settings.looks() && !cam.hidden;
    var dir = look ? cam.fwd : norm([Math.cos(a), -0.1, Math.sin(a)]);
    var sp = look && cam.view === 'first' ? [cam.eye[0] + Math.cos(a) * 6 - Math.sin(a) * 8, cam.eye[1] - 10, cam.eye[2] + Math.sin(a) * 6 + Math.cos(a) * 8]
      : [p.x + Math.cos(a) * 14 - Math.sin(a) * 9, 30, p.y + Math.sin(a) * 14 + Math.cos(a) * 9];
    var on = p.light && !p.hidden ? 1 : 0, sk = (1.3 + L.n * 1.5) * flick * on;
    gl.uniform3f(P.u.uSpotPos, sp[0], sp[1], sp[2]);
    gl.uniform3f(P.u.uSpotDir, dir[0], dir[1], dir[2]);
    gl.uniform3f(P.u.uSpotCol, 1.25 * sk, 1.12 * sk, 0.86 * sk);
    gl.uniform2f(P.u.uSpotCos, Math.cos(0.46), Math.cos(0.22));
    gl.uniform1f(P.u.uSpotRange, 470);
    /* small lamps: a dim glow around you, the radio, notes and stashes */
    var pl = [], pc = [];
    function lamp(x, y, z, r, c) { if (pl.length >= 32) return; pl.push(x, y, z, r); pc.push(c[0], c[1], c[2]); }
    var nn = L.n;
    lamp(p.x, 70, p.y, 150, [0.12 * nn, 0.13 * nn, 0.19 * nn]);
    /* gun flash, firecracker flash and burning flares */
    if (g.muzzle > 0) lamp(p.x + Math.cos(p.angle) * 30, 40, p.y + Math.sin(p.angle) * 30, 520, [2.6, 2.0, 1.2]);
    if (g.flash && g.flash.t > 0) { lamp(g.flash.x, 20, g.flash.y, 300, [2.2, 1.7, 1.0]); }
    (g.flares || []).forEach(function (f) { var fk = 0.85 + Math.random() * 0.25; lamp(f.x, 22, f.y, f.r * 1.6, [1.9 * fk, 0.35 * fk, 0.22 * fk]); });
    /* when you hide, a little cold moonlight comes in at the door, so you can watch it */
    if (p.hidden && p.hideSpot && p.hideSpot.building) { var hd = p.hideSpot.building.door; lamp(hd.cx, 40, hd.cy, 260, [0.35 * nn + 0.1, 0.4 * nn + 0.1, 0.6 * nn + 0.12]); }
    if (g.radioOn && W3.radioPos) { var rb = 0.5 + 0.5 * Math.sin(t * 6); lamp(W3.radioPos[0], W3.radioPos[1] + 10, W3.radioPos[2] + 10, 110, [1.2 * rb, 0.15 * rb, 0.1 * rb]); }
    if (W3.towerTop && nn > 0.3 && Math.sin(t * 3) > 0) lamp(W3.towerTop[0], W3.towerTop[1], W3.towerTop[2], 160, [0.9, 0.1, 0.06]);
    var near = [];
    g.world.inter.forEach(function (it) {
      if (it.done || (it.kind !== 'note' && it.kind !== 'stash' && it.kind !== 'food' && it.kind !== 'battery')) return;
      var d = Math.abs(it.x - p.x) + Math.abs(it.y - p.y);
      if (d < 1100) near.push({ it: it, d: d });
    });
    near.sort(function (a2, b2) { return a2.d - b2.d; });
    near.slice(0, 5).forEach(function (o) {
      var pulse = 0.6 + 0.4 * Math.sin(t * 3 + o.it.x), k = (0.25 + nn * 0.6) * pulse;
      lamp(o.it.x, 22, o.it.y, 62, o.it.kind === 'battery' ? [0.5 * k, 0.9 * k, 0.45 * k] : [1.0 * k, 0.85 * k, 0.55 * k]);
    });
    var cnt = pl.length / 4;
    while (pl.length < 32) { pl.push(0, -999, 0, 1); pc.push(0, 0, 0); }
    gl.uniform4fv(P.u.uPL, pl);
    gl.uniform3fv(P.u.uPLC, pc);
    gl.uniform1i(P.u.uPLN, cnt);
    /* shadow map */
    gl.uniform1f(P.u.uShadowOn, shadowOn ? 1 : 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, HP.gl.shadow.tex);
    gl.uniform1i(P.u.uShadowMap, 1);
    if (svp) gl.uniformMatrix4fv(P.u.uShadowVP, false, svp);
  }

  return R;
})();
