/* Hollow Pines - starts everything and runs the main loop. */
var HP = (window.HP = window.HP || {});

HP.debug = /[?&]debug=1/.test(location.search);

HP.main = (function () {
  var M = { mode: 'title', howtoFrom: 'title', journalFrom: 'title' };
  var canvas, ctx, W = 0, H = 0, dpr = 1, last = 0;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    HP.render.resize(canvas.width, canvas.height);
    M.resize3d();
    var cam = HP.game.cam;
    cam.base = HP.util.clamp(Math.min(W, H) / 540, 0.8, 2.4);
    cam.vw = W; cam.vh = H;
    if (!cam.ready) cam.scale = cam.base;
  }

  /* The 3D canvas can use fewer pixels than the screen (Graphics: Low) to run faster. */
  M.resize3d = function () {
    var c3 = document.getElementById('game3d');
    if (!c3 || !HP.gl.ok) return;
    var k = HP.settings.get('quality') === 'high' ? Math.min(dpr, 1.5) : Math.min(dpr, 1) * 0.8;
    var rq = HP.debug && /[?&]res=([\d.]+)/.exec(location.search); if (rq) k = +rq[1];
    c3.width = Math.round(W * k); c3.height = Math.round(H * k);
    c3.style.width = W + 'px'; c3.style.height = H + 'px';
  };

  function refreshTitle() {
    HP.ui.$('btnContinue').classList.toggle('hidden', !HP.save.hasProgress());
    var d = HP.save.get();
    HP.ui.$('titleInfo').textContent = HP.save.hasProgress()
      ? 'Saved: ' + (HP.nights.get(d.currentNight) || HP.nights.list[0]).name + ' - ' + d.notesFound.length + ' notes found'
      : '';
  }

  M.toTitle = function () {
    if (M.mode === 'game') HP.game.stop();
    if (M.mode === 'intro') HP.intro.finish();
    HP.audio.stopAll();
    M.mode = 'title';
    refreshTitle();
    HP.ui.showHUD(false);
    HP.ui.showScreen('scrTitle');
    HP.ui.fade(0, 0.6);
  };

  M.playIntro = function () {
    M.mode = 'intro';
    HP.ui.showScreen(null);
    HP.ui.fade(0, 0.1);
    HP.intro.start(function () {
      HP.save.setIntroSeen();
      M.mode = 'howto';
      M.howtoFrom = 'intro';
      HP.ui.$('howtoBtn').textContent = 'Start ' + (HP.nights.get(HP.save.get().currentNight) || HP.nights.list[0]).name;
      HP.ui.showScreen('scrHowto');
    });
  };

  M.startNight = function (id) {
    if (M.mode === 'game') HP.game.stop();
    HP.input.clear();
    M.mode = 'game';
    HP.ui.fade(1, 0);
    HP.game.start(id);
  };

  function command(cmd) {
    HP.audio.init();
    var save = HP.save.get();
    switch (cmd) {
      case 'new':
        if (HP.save.hasProgress()) { HP.ui.showScreen('scrConfirm'); break; }
        HP.save.reset();
        M.playIntro();
        break;
      case 'confirmNew':
        HP.save.reset();
        M.playIntro();
        break;
      case 'cancelNew':
        HP.ui.showScreen('scrTitle');
        break;
      case 'continue':
        M.startNight(save.currentNight);
        break;
      case 'howto':
        M.howtoFrom = M.mode === 'game' ? 'pause' : 'title';
        HP.ui.$('howtoBtn').textContent = 'Back';
        HP.ui.showScreen('scrHowto');
        break;
      case 'howtoDone':
        if (M.howtoFrom === 'intro') M.startNight(save.currentNight);
        else if (M.howtoFrom === 'pause') HP.ui.showScreen('scrPause');
        else HP.ui.showScreen('scrTitle');
        break;
      case 'journal':
        M.journalFrom = M.mode === 'game' ? (HP.ui.isOpen('scrPause') ? 'pause' : 'game') : 'title';
        HP.ui.openJournal();
        break;
      case 'closeJournal':
        if (M.journalFrom === 'pause') HP.ui.showScreen('scrPause');
        else if (M.journalFrom === 'game') HP.ui.showScreen(null);
        else HP.ui.showScreen('scrTitle');
        break;
      case 'closeNote': HP.ui.showScreen(null); break;
      case 'closeKeypad': HP.ui.showScreen(null); break;
      case 'closeCraft': HP.ui.showScreen(null); break;
      case 'view': HP.game.cycleView(); break;
      case 'quality':
        HP.settings.set('quality', HP.settings.get('quality') === 'high' ? 'low' : 'high');
        M.resize3d(); HP.ui.refreshSettings();
        break;
      case 'pause': if (M.mode === 'game' && HP.game.state === 'play') HP.ui.showScreen('scrPause'); break;
      case 'resume': HP.ui.showScreen(null); break;
      case 'quit': case 'title': M.toTitle(); break;
      case 'retry': M.startNight(HP.game.night.id); break;
      case 'nextNight': M.startNight(save.currentNight); break;
      case 'skip': HP.intro.finish(); break;
    }
  }

  /* Keyboard shortcuts while a screen is open */
  function handleModalKeys() {
    var I = HP.input, ui = HP.ui;
    if (ui.isOpen('scrNote')) {
      if (I.consume('use') || I.consume('confirm') || I.consume('pause') || I.consume('journal')) ui.showScreen(null);
    } else if (ui.isOpen('scrCraft')) {
      if (I.consume('craft') || I.consume('pause') || I.consume('use')) ui.showScreen(null);
    } else if (ui.isOpen('scrKeypad')) {
      I.consume('use'); I.consume('confirm');
      if (I.consume('pause')) ui.showScreen(null);
    } else if (ui.isOpen('scrJournal')) {
      if (I.consume('journal') || I.consume('pause')) command('closeJournal');
    } else if (ui.isOpen('scrPause')) {
      if (I.consume('pause')) ui.showScreen(null);
      else if (I.consume('journal')) command('journal');
    } else if (ui.isOpen('scrHowto')) {
      if (I.consume('confirm') || I.consume('pause')) command('howtoDone');
    } else if (!ui.modal && M.mode === 'game' && HP.game.state === 'play') {
      if (I.consume('pause')) command('pause');
      else if (I.consume('journal')) command('journal');
    }
  }

  function loop(ts) {
    var dt = Math.min(0.05, (ts - last) / 1000 || 0);
    last = ts;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    handleModalKeys();
    HP.ui.update(dt);
    if (M.mode === 'game') {
      HP.game.paused = !!HP.ui.modal;
      HP.game.update(dt);
      HP.game.draw(ctx, W, H, dpr);
    } else if (M.mode === 'intro') {
      HP.intro.update(dt);
      HP.intro.draw(ctx, W, H);
    } else {
      HP.titleBg.update(dt);
      HP.titleBg.draw(ctx, W, H);
    }
    HP.input.endFrame();
    requestAnimationFrame(loop);
  }

  M.init = function () {
    canvas = document.getElementById('game');
    ctx = canvas.getContext('2d');
    HP.textures.init(ctx);
    HP.save.load();
    HP.input.setupTouch();
    HP.gl.init(document.getElementById('game3d'));
    HP.input.setupLook(canvas);
    /* Esc frees the mouse in the look views: then we pause the game */
    document.addEventListener('pointerlockchange', function () {
      if (document.pointerLockElement) return;
      if (HP.game.viewSwitching) { HP.game.viewSwitching = false; return; }
      if (M.mode === 'game' && HP.game.state === 'play' && !HP.ui.modal && HP.settings.looks()) command('pause');
    });
    HP.ui.init(command);
    HP.game.onLose = function (cause) {
      HP.ui.$('loseHint').textContent = 'Hint: ' + (HP.game.night.hints[cause] || HP.game.night.hints.outside);
      HP.ui.showHUD(false);
      HP.ui.showScreen('scrLose');
      HP.ui.fade(0, 1);
    };
    HP.game.onWin = function () {
      var n = HP.game.night;
      HP.save.completeNight(n.id);
      var next = HP.nights.get(n.id + 1);
      HP.ui.$('winText').textContent = 'You survived ' + n.name + '. Your progress is saved.';
      HP.ui.$('winNext').textContent = next ? 'Next: ' + next.name + '.' : 'Nights 2 to 5 are coming soon. Thank you for playing!';
      HP.ui.$('btnNext').classList.toggle('hidden', !next);
      HP.ui.$('btnReplay').setAttribute('data-cmd', 'retry');
      HP.ui.showHUD(false);
      HP.ui.showScreen('scrWin');
    };
    window.addEventListener('resize', resize);
    resize();
    HP.ui.refreshSettings();
    M.toTitle();
    requestAnimationFrame(loop);
  };

  return M;
})();

window.addEventListener('load', HP.main.init);
