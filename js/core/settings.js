/* Hollow Pines - player settings (point of view, graphics). Saved in localStorage. */
var HP = (window.HP = window.HP || {});

HP.settings = (function () {
  var KEY = 'hollowPines.settings.v1';
  var VIEWS = ['high', 'shoulder', 'first', 'classic'];
  var NAMES = { high: 'High & behind', shoulder: 'Over the shoulder', first: 'First person', classic: 'Classic 2D' };
  var S = { view: 'high', quality: /Mobi|Android|iPhone|iPad/.test(navigator.userAgent) ? 'low' : 'high', sens: 1 };
  try { var d = JSON.parse(localStorage.getItem(KEY) || '{}'); for (var k in d) S[k] = d[k]; } catch (e) { }
  /* for testing: ?view=first&quality=low in the address */
  var q = /[?&]view=(\w+)/.exec(location.search); if (q) S.view = q[1];
  q = /[?&]quality=(\w+)/.exec(location.search); if (q) S.quality = q[1];
  if (VIEWS.indexOf(S.view) < 0) S.view = 'high';

  function save() { try { localStorage.setItem(KEY, JSON.stringify({ view: S.view, quality: S.quality, sens: S.sens })); } catch (e) { } }

  return {
    VIEWS: VIEWS, NAMES: NAMES,
    get: function (k) { return S[k]; },
    set: function (k, v) { S[k] = v; save(); },
    /* the view that is really used: no 3D support -> classic */
    view: function () { return HP.gl && HP.gl.ok ? S.view : 'classic'; },
    nextView: function () {
      var list = HP.gl && HP.gl.ok ? VIEWS : ['classic'];
      S.view = list[(list.indexOf(S.view) + 1) % list.length]; save(); return S.view;
    },
    viewName: function () { return NAMES[this.view()]; },
    /* the views where you aim with the mouse or by dragging */
    looks: function () { var v = this.view(); return v === 'shoulder' || v === 'first'; }
  };
})();
