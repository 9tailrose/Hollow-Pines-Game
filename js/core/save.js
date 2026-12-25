/* Hollow Pines - saves progress in the browser (localStorage). */
var HP = (window.HP = window.HP || {});

HP.save = (function () {
  var KEY = 'hollowPines.save.v1';

  function fresh() {
    return { version: 1, currentNight: 1, completedNights: [], notesFound: [], introSeen: false, looted: [], gear: null };
  }

  var data = fresh();

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var d = JSON.parse(raw);
        if (d && d.version === 1) data = Object.assign(fresh(), d);
      }
    } catch (e) { /* Private mode or blocked storage: play without saving. */ }
    return data;
  }

  function write() {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { }
  }

  return {
    load: load,
    get: function () { return data; },
    hasProgress: function () { return data.introSeen || data.notesFound.length > 0; },
    reset: function () { data = fresh(); write(); },
    addNote: function (id) {
      if (data.notesFound.indexOf(id) === -1) { data.notesFound.push(id); write(); return true; }
      return false;
    },
    hasNote: function (id) { return data.notesFound.indexOf(id) !== -1; },
    setIntroSeen: function () { data.introSeen = true; write(); },
    /* Places already emptied. Later nights can use this so cans do not come back. */
    addLooted: function (ids) {
      ids.forEach(function (id) { if (data.looted.indexOf(id) === -1) data.looted.push(id); });
      write();
    },
    /* Weapons, ammo, parts and upgrades: saved when you survive a night */
    setGear: function (gear) { data.gear = gear; write(); },
    completeNight: function (n) {
      if (data.completedNights.indexOf(n) === -1) data.completedNights.push(n);
      var next = n + 1;
      if (HP.nights.get(next)) data.currentNight = next;
      write();
    },
    write: write
  };
})();
