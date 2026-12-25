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
    /* craft and workbench buttons; the weapon box changes weapon (tap the tool line: change tool) */
    document.addEventListener('click', function (e) {
      var g = HP.game, b = e.target.closest('[data-craft],[data-up]');
      if (b && g.gear) {
        var ok = b.hasAttribute('data-craft') ? HP.combat.craft(g, b.getAttribute('data-craft')) : HP.combat.upgrade(g, b.getAttribute('data-up'));
        if (ok) g.toast(b.hasAttribute('data-craft') ? 'You made it. (That made a little noise.)' : 'Upgrade done!', 2);
        UI.drawCraft();
        return;
      }
      var wb = e.target.closest('#weapon');
      if (wb && g.gear && !UI.modal) HP.input.tap(e.target.closest('#wTool') ? 'nextTool' : 'weapon');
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
  /* ---- Craft sheet (C) and workbench (upgrades) share one screen ---- */
  UI.openCraft = function () { UI.craftMode = 'craft'; UI.drawCraft(); UI.showScreen('scrCraft'); };
  UI.openBench = function () { UI.craftMode = 'bench'; UI.drawCraft(); UI.showScreen('scrCraft'); };
  UI.drawCraft = function () {
    var g = HP.game, gear = g.gear, I = HP.items, bench = UI.craftMode === 'bench';
    if (!gear) return;
    $('craftTitle').textContent = bench ? 'Workbench - upgrades' : 'Craft';
    var have = [];
    Object.keys(I.parts).forEach(function (k) { have.push(I.parts[k] + ': ' + gear.parts[k]); });
    have.push('cans: ' + gear.tools.cans, 'bullets: ' + gear.ammo.bullets, 'shells: ' + gear.ammo.shells);
    $('craftParts').textContent = 'You have - ' + have.join(' | ');
    var list = $('craftList');
    list.textContent = '';
    (bench ? I.upgrades : I.recipes).forEach(function (r) {
      var row = document.createElement('div'); row.className = 'craft-row';
      var done = bench && gear.up[r.id], needW = bench && r.need && !gear.weapons[r.need];
      if (done) row.classList.add('done');
      var b = document.createElement('b'); b.textContent = r.name; row.appendChild(b);
      var p = document.createElement('p'); p.textContent = r.info + (needW ? ' (Find the ' + I.weapons[r.need].name.toLowerCase() + ' first.)' : ''); row.appendChild(p);
      var c = document.createElement('div'); c.className = 'cost';
      Object.keys(r.cost).forEach(function (k, i) {
        if (i) c.appendChild(document.createTextNode(', '));
        var sp = document.createElement('span'); sp.textContent = I.label(k, r.cost[k]);
        if (gear.count(k) < r.cost[k]) sp.className = 'no';
        c.appendChild(sp);
      });
      row.appendChild(c);
      var btn = document.createElement('button');
      btn.setAttribute(bench ? 'data-up' : 'data-craft', r.id);
      btn.textContent = done ? 'Done' : bench ? 'Build' : 'Make';
      btn.disabled = done || needW || !gear.have(r.cost);
      row.appendChild(btn);
      list.appendChild(row);
    });
  };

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
    /* weapon box and crosshair */
    if (g.gear) {
      var h = HP.combat.hudText(g);
      if ($('wName').textContent !== h.name) $('wName').textContent = h.name;
      if ($('wAmmo').textContent !== h.ammo) $('wAmmo').textContent = h.ammo;
      var tl = h.tool ? (HP.input.isTouchDevice() ? 'Tool: ' : 'G: ') + h.tool : '';
      if ($('wTool').textContent !== tl) $('wTool').textContent = tl;
      $('wDur').classList.toggle('hidden', h.dur < 0);
      if (h.dur >= 0) { var s = $('wDur').firstChild; s.style.width = Math.round(h.dur * 100) + '%'; s.style.background = h.dur < 0.3 ? '#d0553a' : '#9ccf72'; }
      $('cross').classList.toggle('hidden', !(HP.settings.looks() && !p.hidden));
      var five = document.querySelector('#pack [data-slot="4"]');
      if (five) five.classList.toggle('hidden', HP.Player.PACK_SIZE < 5);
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
