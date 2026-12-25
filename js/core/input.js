/* Hollow Pines - input. Keyboard and touch both write into one shared state. */
var HP = (window.HP = window.HP || {});

HP.input = (function () {
  var down = {};      // action -> true while held
  var pressed = {};   // action -> true for one frame
  var stick = { x: 0, y: 0, active: false, id: null, cx: 0, cy: 0 };
  var isTouch = false;
  var codes = {};     // raw key codes held (arrows turn in the look views)
  var look = { dx: 0, dy: 0, id: null, lx: 0, ly: 0, drag: false };

  var keyMap = {
    KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
    ShiftLeft: 'run', ShiftRight: 'run', KeyF: 'light', KeyE: 'use',
    KeyH: 'hide', KeyJ: 'journal', Escape: 'pause', KeyP: 'pause',
    Enter: 'confirm', Space: 'confirm', KeyQ: 'eat',
    Digit1: 'slot1', Digit2: 'slot2', Digit3: 'slot3', Digit4: 'slot4', Digit5: 'slot5', KeyV: 'view',
    KeyK: 'attack', KeyR: 'reload', KeyX: 'weapon', KeyG: 'tool', KeyZ: 'nextTool', KeyC: 'craft',
    BracketRight: 'debugTime', BracketLeft: 'debugCreature'
  };

  function press(action) {
    if (!down[action]) pressed[action] = true;
    down[action] = true;
  }
  function release(action) { down[action] = false; }

  window.addEventListener('keydown', function (e) {
    codes[e.code] = true;
    var a = keyMap[e.code];
    if (!a) return;
    if (e.code.indexOf('Arrow') === 0 || e.code === 'Space') e.preventDefault();
    if (!e.repeat) press(a);
  });
  window.addEventListener('keyup', function (e) {
    codes[e.code] = false;
    var a = keyMap[e.code];
    if (a) release(a);
  });
  window.addEventListener('blur', function () { down = {}; codes = {}; });

  /* ---- Looking around (Over the shoulder and First person) ----
   * Mouse: with "pointer lock" the mouse arrow hides and every move turns the view.
   * Without the lock, hold a mouse button and drag. On phones, drag a finger. */
  function looking() { return HP.settings && HP.settings.looks() && HP.main && HP.main.mode === 'game'; }
  window.addEventListener('mousemove', function (e) {
    if (!looking()) return;
    /* some browsers send one big jump when the lock starts: ignore very large moves */
    var mx = e.movementX || 0, my = e.movementY || 0;
    if (Math.abs(mx) > 200 || Math.abs(my) > 200) return;
    if (document.pointerLockElement || look.drag) { look.dx += mx; look.dy += my; }
  });
  window.addEventListener('mouseup', function () { look.drag = false; });
  window.addEventListener('wheel', function (e) {
    if (HP.main && HP.main.mode === 'game' && !(HP.ui && HP.ui.modal) && Math.abs(e.deltaY) > 4) { press('weapon'); release('weapon'); }
  }, { passive: true });
  function setupLook(canvas) {
    canvas.addEventListener('mousedown', function (e) {
      var inGame = HP.main && HP.main.mode === 'game';
      /* a click attacks (in the look views: once the mouse is locked) */
      if (inGame && e.button === 0 && (!looking() || document.pointerLockElement)) { press('attack'); release('attack'); }
      if (!looking()) return;
      look.drag = true;
      if (!document.pointerLockElement && canvas.requestPointerLock) {
        try { var r = canvas.requestPointerLock(); if (r && r.catch) r.catch(function () { }); } catch (err) { }
      }
    });
    canvas.addEventListener('touchstart', function (e) {
      if (!looking() || look.id !== null) return;
      var t = e.changedTouches[0];
      look.id = t.identifier; look.lx = t.clientX; look.ly = t.clientY;
    }, { passive: true });
    canvas.addEventListener('touchmove', function (e) {
      for (var i = 0; i < e.changedTouches.length; i++) {
        var t = e.changedTouches[i];
        if (t.identifier !== look.id) continue;
        look.dx += (t.clientX - look.lx) * 1.6; look.dy += (t.clientY - look.ly) * 1.6;
        look.lx = t.clientX; look.ly = t.clientY;
      }
    }, { passive: true });
    function end(e) { for (var i = 0; i < e.changedTouches.length; i++) if (e.changedTouches[i].identifier === look.id) look.id = null; }
    canvas.addEventListener('touchend', end); canvas.addEventListener('touchcancel', end);
  }

  /* ---- Touch joystick and buttons ---- */
  function setupTouch() {
    var stickEl = document.getElementById('stick');
    var knob = document.getElementById('knob');
    var maxR = 50;

    function moveKnob(tx, ty) {
      var dx = tx - stick.cx, dy = ty - stick.cy;
      var len = Math.sqrt(dx * dx + dy * dy);
      if (len > maxR) { dx = dx / len * maxR; dy = dy / len * maxR; }
      stick.x = dx / maxR; stick.y = dy / maxR;
      knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    }
    stickEl.addEventListener('touchstart', function (e) {
      e.preventDefault();
      isTouch = true;
      var t = e.changedTouches[0];
      var r = stickEl.getBoundingClientRect();
      stick.cx = r.left + r.width / 2; stick.cy = r.top + r.height / 2;
      stick.id = t.identifier; stick.active = true;
      moveKnob(t.clientX, t.clientY);
    }, { passive: false });
    stickEl.addEventListener('touchmove', function (e) {
      e.preventDefault();
      for (var i = 0; i < e.changedTouches.length; i++) {
        var t = e.changedTouches[i];
        if (t.identifier === stick.id) moveKnob(t.clientX, t.clientY);
      }
    }, { passive: false });
    function end(e) {
      for (var i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === stick.id) {
          stick.active = false; stick.x = 0; stick.y = 0; stick.id = null;
          knob.style.transform = 'translate(0,0)';
        }
      }
    }
    stickEl.addEventListener('touchend', end);
    stickEl.addEventListener('touchcancel', end);

    var btns = document.querySelectorAll('#touch [data-act]');
    Array.prototype.forEach.call(btns, function (b) {
      var act = b.getAttribute('data-act');
      b.addEventListener('touchstart', function (e) { e.preventDefault(); isTouch = true; press(act); b.classList.add('on'); }, { passive: false });
      b.addEventListener('touchend', function (e) { e.preventDefault(); release(act); b.classList.remove('on'); }, { passive: false });
      b.addEventListener('mousedown', function () { press(act); });
      b.addEventListener('mouseup', function () { release(act); });
    });
  }

  return {
    setupTouch: setupTouch,
    setupLook: setupLook,
    code: function (c) { return !!codes[c]; },
    /* how far the view was turned since the last frame (in pixels) */
    takeLook: function () { var d = { x: look.dx, y: look.dy }; look.dx = 0; look.dy = 0; return d; },
    tap: function (a) { press(a); release(a); },
    isDown: function (a) { return !!down[a]; },
    wasPressed: function (a) { return !!pressed[a]; },
    consume: function (a) { var v = !!pressed[a]; pressed[a] = false; return v; },
    /* Movement direction: x, y in -1..1 and "strength" 0..1. */
    axis: function () {
      var x = 0, y = 0;
      /* in the look views the arrow keys turn, so only A and D step sideways */
      var turnKeys = HP.settings && HP.settings.looks();
      if (turnKeys) { if (codes.KeyA) x -= 1; if (codes.KeyD) x += 1; }
      else { if (down.left) x -= 1; if (down.right) x += 1; }
      if (down.up) y -= 1; if (down.down) y += 1;
      if (x || y) { var l = Math.sqrt(x * x + y * y); return { x: x / l, y: y / l, mag: 1, stick: false }; }
      if (stick.active) {
        var m = Math.sqrt(stick.x * stick.x + stick.y * stick.y);
        if (m > 0.15) return { x: stick.x / m, y: stick.y / m, mag: Math.min(1, m), stick: true };
      }
      return { x: 0, y: 0, mag: 0, stick: false };
    },
    endFrame: function () { pressed = {}; },
    isTouchDevice: function () {
      return isTouch || ('ontouchstart' in window) || (navigator.maxTouchPoints > 0 && window.matchMedia('(pointer: coarse)').matches);
    },
    clear: function () { down = {}; pressed = {}; }
  };
})();
