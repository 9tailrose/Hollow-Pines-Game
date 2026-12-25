/* Hollow Pines - HTML screens: title, how to play, journal, notes, pause, win, lose, HUD. */
var HP = (window.HP = window.HP || {});

HP.ui = (function () {
  var UI = { modal: null, toastT: 0, onCommand: null, prev: null };
  function $(id) { return document.getElementById(id); }
  UI.$ = $;

  /* Show the current view and graphics choice on the option tags. */
  UI.refreshSettings = function () {
    var v = HP.settings.viewName(), q = HP.settings.get('quality') === 'high' ? 'High' : 'Low (faster)';
    if (!HP.gl.ok) { v = 'Classic 2D (no 3D here)'; q = '-'; }
    Array.prototype.forEach.call(document.querySelectorAll('.optView'), function (e) { e.textContent = v; });
    Array.prototype.forEach.call(document.querySelectorAll('.optQuality'), function (e) { e.textContent = q; });
  };

  UI.init = function (onCommand) {
    UI.onCommand = onCommand;
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-cmd]');
      if (!b) return;
      e.preventDefault();
      onCommand(b.getAttribute('data-cmd'), b);
    });
    /* tap or click a backpack slot to use it */
    document.addEventListener('click', function (e) {
      var s = e.target.closest('[data-slot]');
      if (s && HP.game.player && HP.game.state === 'play' && !UI.modal) HP.game.usePack(+s.getAttribute('data-slot'));
    });
    /* keypad buttons and number keys */
    document.addEventListener('click', function (e) {
      var k = e.target.closest('[data-k]');
      if (k) { e.preventDefault(); UI.keypadPress(k.getAttribute('data-k')); }
    });
    document.addEventListener('keydown', function (e) {
      if (!UI.isOpen('scrKeypad')) return;
      if (/^[0-9]$/.test(e.key)) UI.keypadPress(e.key);
      else if (e.key === 'Backspace') UI.keypadPress('BACK');
      else if (e.key === 'Enter') UI.keypadPress('OK');
    });
  };

  /* ---- Keypad (a code lock) ---- */
  var kp = { code: '', cb: null };
  UI.openKeypad = function (cb) {
    kp.code = ''; kp.cb = cb;
    showCode(false);
    UI.showScreen('scrKeypad');
  };
  function showCode(bad) {
    var d = $('kpDisplay');
    d.textContent = (kp.code + '____').slice(0, 4);
    d.classList.toggle('bad', !!bad);
  }
  UI.keypadPress = function (k) {
    if (!UI.isOpen('scrKeypad')) return;
    if (k === 'C') kp.code = '';
    else if (k === 'BACK') kp.code = kp.code.slice(0, -1);
    else if (k === 'OK') {
      if (kp.code.length < 4) return;
      /* the game answers true when the code is right */
      if (kp.cb && kp.cb(kp.code)) { UI.showScreen(null); return; }
      kp.code = ''; showCode(true);
      return;
    } else if (kp.code.length < 4) kp.code += k;
    HP.audio.keypadBeep();
    showCode(false);
  };

  UI.showScreen = function (id) {
    Array.prototype.forEach.call(document.querySelectorAll('.screen'), function (s) { s.classList.remove('show'); });
    if (id) $(id).classList.add('show');
    UI.modal = id;
  };
  UI.isOpen = function (id) { return UI.modal === id; };

  UI.showHUD = function (on) {
    $('hud').classList.toggle('hidden', !on);
    $('touch').classList.toggle('hidden', !(on && HP.input.isTouchDevice()));
  };

  UI.toast = function (msg, sec) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    UI.toastT = sec || 3;
  };

  UI.update = function (dt) {
    if (UI.toastT > 0) {
      UI.toastT -= dt;
      if (UI.toastT <= 0) $('toast').classList.remove('show');
    }
  };

  UI.prompt = function (text) {
    var p = $('prompt');
    text = text || '';
    if (p.getAttribute('data-text') !== text) {
      p.setAttribute('data-text', text);
      p.textContent = '';
      /* "E: Read the note" -> a key cap "E" and the words */
      var m = text.match(/^([A-Z]+): (.*)$/);
      if (m) {
        var k = document.createElement('kbd');
        k.textContent = m[1];
        p.appendChild(k);
        p.appendChild(document.createTextNode(m[2]));
      } else p.textContent = text;
    }
    p.classList.toggle('show', !!text);
  };

  UI.hud = function (g) {
    var p = g.player;
    $('clock').textContent = HP.util.minutesToClock(g.clockMinutes());
    $('nightName').textContent = g.night.name + (g.isNight ? ' - night' : ' - evening');
    $('objective').textContent = g.night.objective(g);
    $('barFood').style.width = p.food + '%';
    $('barWater').style.width = p.water + '%';
    $('barStamina').style.width = p.stamina + '%';
    $('barBattery').style.width = p.battery + '%';
    $('barFood').classList.toggle('low', p.food < 20);
    $('barWater').classList.toggle('low', p.water < 20);
    $('barBattery').classList.toggle('low', p.battery < 20);
    $('lightIcon').classList.toggle('on', p.light);
    /* backpack slots: only rebuild when something changes */
    var sig = p.pack.map(function (it) { return it.type + it.label; }).join('|');
    if (sig !== UI.packSig) {
      UI.packSig = sig;
      Array.prototype.forEach.call(document.querySelectorAll('#pack .slot'), function (el, i) {
        var it = p.pack[i];
        el.className = 'slot' + (it ? ' full ' + it.type : '');
        el.title = it ? (it.type === 'food' ? 'Eat ' : 'Drink ') + it.label + ' (' + (i + 1) + ')' : 'Empty';
        el.setAttribute('aria-label', el.title);
        el.innerHTML = '<i>' + (i + 1) + '</i>' + (it ? '<svg class="ico"><use href="#i-' + (it.type === 'food' ? 'food' : 'water') + '"/></svg>' : '');
      });
    }
    var names = Object.keys(p.keys || {}).map(function (k) { return p.keys[k]; });
    var kt = names.length ? 'Keys: ' + names.join(', ') : '';
    if ($('keys').textContent !== kt) { $('keys').textContent = kt; $('keys').classList.toggle('hidden', !kt); }
  };

  UI.openNote = function (title, text, isNew) {
    $('noteTitle').textContent = title;
    $('noteBody').textContent = text;
    $('noteNew').classList.toggle('hidden', !isNew);
    UI.showScreen('scrNote');
  };

  UI.openJournal = function (back) {
    UI.prev = back || null;
    var list = $('journalList'), body = $('journalBody');
    list.innerHTML = '';
    var found = [], total = 0;
    HP.nights.list.forEach(function (n) {
      n.notes.forEach(function (note) {
        total++;
        if (HP.save.hasNote(note.id)) found.push({ night: n, note: note });
      });
    });
    $('journalCount').textContent = 'Notes found: ' + found.length + ' of ' + total;
    if (!found.length) body.textContent = 'You have not found any notes yet. Look for glowing pieces of paper.';
    else body.textContent = 'Choose a note to read it again.';
    found.forEach(function (f, i) {
      var b = document.createElement('button');
      b.className = 'jitem';
      b.textContent = f.night.name + ': ' + f.note.title;
      b.addEventListener('click', function () {
        Array.prototype.forEach.call(list.children, function (c) { c.classList.remove('sel'); });
        b.classList.add('sel');
        body.textContent = f.note.text;
        body.scrollTop = 0;
        HP.audio.page();
      });
      list.appendChild(b);
    });
    UI.showScreen('scrJournal');
  };

  UI.caption = function (text) {
    var c = $('caption');
    c.textContent = text || '';
    c.classList.toggle('show', !!text);
  };

  UI.fade = function (opacity, seconds) {
    var f = $('fade');
    f.style.transition = 'opacity ' + (seconds || 1) + 's';
    f.style.opacity = opacity;
  };

  return UI;
})();
