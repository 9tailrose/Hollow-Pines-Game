/* Hollow Pines - the 3D cameras (points of view).
 *  high     : above and behind, like a drone that follows you.
 *  shoulder : behind your right shoulder. You aim with the mouse.
 *  first    : through your own eyes. You aim with the mouse.
 * When you hide, every view looks out from the hiding place. */
var HP = (window.HP = window.HP || {});

HP.cam3d = (function () {
  var C = {}, U = HP.util, M = HP.m4;

  C.init = function (g) {
    g.look = { yaw: g.player.angle, pitch: -0.08, bob: 0, eyeX: 0, eyeY: 0, eyeZ: 0, ready: false };
  };

  /* Turn the view with the mouse, a finger or the arrow keys. */
  C.update = function (dt, g) {
    var L = g.look, I = HP.input, p = g.player;
    if (!L) return;
    var d = I.takeLook();
    if (HP.settings.looks() && !p.hidden && g.state === 'play') {
      var sens = 0.0026 * (HP.settings.get('sens') || 1);
      L.yaw += d.x * sens;
      L.pitch = U.clamp(L.pitch - d.y * sens * 0.85, -1.05, 0.85);
      if (I.code('ArrowLeft')) L.yaw -= 2.4 * dt;
      if (I.code('ArrowRight')) L.yaw += 2.4 * dt;
      if (I.code('ArrowUp')) L.pitch = Math.min(0.85, L.pitch + 1.2 * dt);
      if (I.code('ArrowDown')) L.pitch = Math.max(-1.05, L.pitch - 1.2 * dt);
    } else if (!p.hidden) {
      /* in the other views, the look follows where you face, so a switch feels natural */
      L.yaw = p.angle;
    }
    L.bob = p.moving ? L.bob + dt * (p.running ? 13 : 8.5) : L.bob * 0.9;
  };

  function blockedAt(w, x, z) {
    for (var i = 0; i < w.solids.length; i++) {
      var r = w.solids[i];
      if (x > r.x - 5 && x < r.x + r.w + 5 && z > r.y - 5 && z < r.y + r.h + 5) return true;
    }
    return false;
  }

  /* Look-out point when hidden: from under the bed or between the closet slats, toward the door. */
  function hideCam(g) {
    var p = g.player, it = p.hideSpot, f = it && it.furn, b = it && it.building;
    if (!f || !b) return null;
    var cx = f.x + f.w / 2, cz = f.y + f.h / 2, d = b.door;
    var tx = d.cx, tz = d.cy;
    var dx = tx - cx, dz = tz - cz, l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    if (p.hidden === 'bed') {
      /* move to the edge of the bed nearest the door, and stay low */
      var reach = Math.min(f.w, f.h) / 2 - 6;
      return { eye: [cx + dx * reach, 11, cz + dz * reach], at: [tx, 14, tz], fov: 62 };
    }
    return { eye: [cx + dx * (f.h / 2 + 2), 46, cz + dz * (f.h / 2 + 2)], at: [tx, 36, tz], fov: 55 };
  }

  /* Build the camera for this frame. Returns eye, target, matrices and a few extras. */
  C.compute = function (g, W, H) {
    var view = HP.settings.view(), p = g.player, L = g.look, cam = g.cam, w = g.world;
    var aspect = W / Math.max(1, H), eye, at, fov = 45, near = 6, far = 5200, cut = 0;
    var hc = p.hidden ? hideCam(g) : null;
    var fwd = [Math.cos(L.yaw) * Math.cos(L.pitch), Math.sin(L.pitch), Math.sin(L.yaw) * Math.cos(L.pitch)];
    if (hc) {
      eye = hc.eye; at = hc.at; fov = hc.fov; near = 2; far = 2600;
    } else if (view === 'first') {
      var bob = Math.sin(L.bob) * (p.running ? 2.6 : 1.4);
      eye = [p.x, 47 + bob, p.y];
      at = [eye[0] + fwd[0] * 100, eye[1] + fwd[1] * 100, eye[2] + fwd[2] * 100];
      fov = 70; near = 2; far = 2600;
    } else if (view === 'shoulder') {
      var right = [-Math.sin(L.yaw), 0, Math.cos(L.yaw)];
      var piv = [p.x, 52, p.y];
      var want = [piv[0] - fwd[0] * 135 + right[0] * 34, piv[1] - fwd[1] * 95 + 22, piv[2] - fwd[2] * 135 + right[2] * 34];
      /* pull the camera in when a wall is behind you */
      var tMax = 1;
      for (var s = 1; s <= 16; s++) {
        var t = s / 16, x = U.lerp(piv[0], want[0], t), z = U.lerp(piv[2], want[2], t), y = U.lerp(piv[1], want[1], t);
        if (y < 96 && blockedAt(w, x, z)) { tMax = Math.max(0.12, (s - 1.5) / 16); break; }
      }
      eye = [U.lerp(piv[0], want[0], tMax), Math.max(12, U.lerp(piv[1], want[1], tMax)), U.lerp(piv[2], want[2], tMax)];
      at = [piv[0] + fwd[0] * 260 + right[0] * 34, piv[1] + fwd[1] * 260, piv[2] + fwd[2] * 260 + right[2] * 34];
      fov = 60; near = 3; far = 3600; cut = 0.07;
    } else {
      /* high and behind: the old map view, but in real 3D */
      var zoom = (cam.base || 1) / (cam.scale || 1);
      var dist = 620 * zoom;
      if (aspect < 1.25) dist *= Math.pow(1.25 / aspect, 0.45);
      var ang = 54 * Math.PI / 180;
      at = [cam.x, 18, cam.y + 30];
      eye = [at[0], at[1] + Math.sin(ang) * dist, at[2] + Math.cos(ang) * dist];
      near = 20; cut = 0.11;
    }
    var proj = M.perspective(fov * Math.PI / 180, aspect, near, far);
    var vmat = M.lookAt(eye, at, [0, 1, 0]);
    var vp = M.mul(proj, vmat);
    return { eye: eye, at: at, vp: vp, view: view, cut: cut, fwd: fwd, hidden: !!hc, aspect: aspect };
  };

  return C;
})();
