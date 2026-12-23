/* Hollow Pines - input. Keyboard and touch both write into one shared state. */
var HP = (window.HP = window.HP || {});

HP.input = (function () {
  var down = {};      // action -> true while held
  var pressed = {};   // action -> true for one frame
  var stick = { x: 0, y: 0, active: false, id: null, cx: 0, cy: 0 };
  var isTouch = false;

  var keyMap = {
    KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
    ShiftLeft: 'run', ShiftRight: 'run', KeyF: 'light', KeyE: 'use',
    KeyH: 'hide', KeyJ: 'journal', Escape: 'pause', KeyP: 'pause',
    Enter: 'confirm', Space: 'confirm', KeyQ: 'eat',
    Digit1: 'slot1', Digit2: 'slot2', Digit3: 'slot3', Digit4: 'slot4',
    BracketRight: 'debugTime', BracketLeft: 'debugCreature'
  };

  function press(action) {
    if (!down[action]) pressed[action] = true;
    down[action] = true;
  }
  function release(action) { down[action] = false; }

  window.addEventListener('keydown', function (e) {
    var a = keyMap[e.code];
    if (!a) return;
    if (e.code.indexOf('Arrow') === 0 || e.code === 'Space') e.preventDefault();
    if (!e.repeat) press(a);
  });
  window.addEventListener('keyup', function (e) {
    var a = keyMap[e.code];
    if (a) release(a);
  });
  window.addEventListener('blur', function () { down = {}; });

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
    isDown: function (a) { return !!down[a]; },
    wasPressed: function (a) { return !!pressed[a]; },
    consume: function (a) { var v = !!pressed[a]; pressed[a] = false; return v; },
    /* Movement direction: x, y in -1..1 and "strength" 0..1. */
    axis: function () {
      var x = 0, y = 0;
      if (down.left) x -= 1; if (down.right) x += 1;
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
