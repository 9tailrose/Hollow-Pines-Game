/* Hollow Pines - weapons, tools, parts, recipes and upgrades (data only).
 * The monster never dies. A hit only adds "fear". At 100 fear it runs away. */
var HP = (window.HP = window.HP || {});

HP.items = {
  /* Weapons you hold. dur = how many good hits before it breaks (durability). */
  weapons: {
    bat: { name: 'Baseball bat', type: 'melee', dur: 5, range: 74, arc: 0.95, fear: 45, noise: 230, rate: 0.7 },
    axe: { name: 'Fire axe', type: 'melee', dur: 7, range: 80, arc: 0.85, fear: 60, noise: 250, rate: 0.85 },
    revolver: { name: 'Revolver', type: 'gun', ammo: 'bullets', mag: 6, range: 560, spread: 0.06, fear: 40, noise: 760, rate: 0.45, reload: 1.8 },
    shotgun: { name: 'Shotgun', type: 'gun', ammo: 'shells', mag: 2, range: 320, spread: 0.24, fear: 100, noise: 840, rate: 0.9, reload: 2.4 }
  },
  /* Tools: throw them (G) or put them down (G). Z picks the tool. */
  tools: {
    cans: { name: 'Empty can', short: 'Can', kind: 'throw' },
    firecrackers: { name: 'Firecracker', short: 'Firecracker', kind: 'throw' },
    flares: { name: 'Road flare', short: 'Flare', kind: 'throw' },
    traps: { name: 'Bear trap', short: 'Trap', kind: 'place' },
    alarms: { name: 'Can alarm', short: 'Alarm', kind: 'place' },
    boards: { name: 'Barricade boards', short: 'Boards', kind: 'door' }
  },
  ammo: { bullets: 'bullets', shells: 'shells' },
  /* Parts you collect to craft and upgrade */
  parts: {
    scrap: 'scrap metal', cloth: 'cloth', tape: 'tape', powder: 'gunpowder', planks: 'planks', nails: 'nails'
  },
  /* Crafting (C). cost: parts or tools; gives: what you get. */
  recipes: [
    { id: 'firecracker', name: 'Firecracker', info: 'Throw it. A loud bang pulls the monster away.', cost: { powder: 1, cloth: 1 }, gives: { tool: 'firecrackers', n: 1 } },
    { id: 'flare', name: 'Road flare', info: 'A bright red light. The monster stays away from it.', cost: { powder: 1, tape: 1, scrap: 1 }, gives: { tool: 'flares', n: 1 } },
    { id: 'alarm', name: 'Can alarm', info: 'Cans on a string. They ring when it walks past.', cost: { cans: 2, cloth: 1 }, gives: { tool: 'alarms', n: 1 } },
    { id: 'trap', name: 'Bear trap', info: 'Holds the monster for a few seconds. Loud snap.', cost: { scrap: 3, tape: 1 }, gives: { tool: 'traps', n: 1 } },
    { id: 'boards', name: 'Barricade boards', info: 'Nail them on a door. It takes longer to break in.', cost: { planks: 2, nails: 2 }, gives: { tool: 'boards', n: 1 } },
    { id: 'bullets', name: '2 bullets', info: 'For the revolver.', cost: { powder: 1, scrap: 1 }, gives: { ammo: 'bullets', n: 2 } },
    { id: 'shells', name: '1 shell', info: 'For the shotgun.', cost: { powder: 2, scrap: 1 }, gives: { ammo: 'shells', n: 1 } },
    { id: 'repair', name: 'Repair your bat or axe', info: 'Tape and metal. +3 hits.', cost: { tape: 1, scrap: 1 }, gives: { repair: 3 } }
  ],
  /* Upgrades at the workbench in the Workshop. They stay after you survive a night. */
  upgrades: [
    { id: 'cylinder', name: 'Bigger cylinder', info: 'Revolver holds 8 bullets.', need: 'revolver', cost: { scrap: 4, tape: 2 } },
    { id: 'speedload', name: 'Speed loader', info: 'Reload twice as fast.', cost: { scrap: 3, tape: 1 } },
    { id: 'choke', name: 'Shotgun choke', info: 'Tighter spread, longer range.', need: 'shotgun', cost: { scrap: 4, tape: 2 } },
    { id: 'grip', name: 'Taped grip', info: 'Bat and axe last 50% longer.', cost: { tape: 2, cloth: 2 } },
    { id: 'wrap', name: 'Cloth wrap', info: 'Your swings make half the noise.', cost: { cloth: 3 } },
    { id: 'battery', name: 'Better battery', info: 'The flashlight lasts 25% longer.', cost: { scrap: 2, tape: 1 } },
    { id: 'pack', name: 'Bigger backpack', info: 'One more backpack slot (5).', cost: { cloth: 4, tape: 2 } }
  ],
  /* Name of anything in a cost or a gift list */
  label: function (k, n) {
    var I = HP.items, s = I.parts[k] || I.ammo[k] || (I.tools[k] && I.tools[k].name.toLowerCase() + 's') || k;
    return n === undefined ? s : n + ' ' + s;
  }
};

/* Everything you carry for defense. Saved after a night you survive. */
HP.Gear = function (saved) {
  var s = saved || {};
  this.weapons = s.weapons || {};      // id -> { dur, mag }
  this.order = s.order || [];          // weapons in pick-up order
  this.cur = s.cur || null;            // weapon in your hands
  this.ammo = Object.assign({ bullets: 0, shells: 0 }, s.ammo);
  this.parts = Object.assign({ scrap: 0, cloth: 0, tape: 0, powder: 0, planks: 0, nails: 0 }, s.parts);
  this.tools = Object.assign({ cans: 0, firecrackers: 0, flares: 0, traps: 0, alarms: 0, boards: 0 }, s.tools);
  this.tool = s.tool || 'cans';
  this.up = s.up || {};
};
HP.Gear.prototype = {
  def: function (id) { return HP.items.weapons[id || this.cur]; },
  maxDur: function (id) { return Math.round(HP.items.weapons[id].dur * (this.up.grip ? 1.5 : 1)); },
  magSize: function (id) { return id === 'revolver' && this.up.cylinder ? 8 : HP.items.weapons[id].mag; },
  addWeapon: function (id) {
    if (this.weapons[id]) {   // a second one: take its ammo or fix the old one
      var d = HP.items.weapons[id];
      if (d.type === 'gun') { this.ammo[d.ammo] += Math.ceil(d.mag / 2); return 'more ' + d.ammo; }
      this.weapons[id].dur = this.maxDur(id); return 'a fresh ' + d.name.toLowerCase();
    }
    var w = HP.items.weapons[id];
    this.weapons[id] = w.type === 'gun' ? { mag: 0 } : { dur: this.maxDur(id) };
    this.order.push(id);
    this.cur = id;
    return null;
  },
  /* the melee weapon that can push it away when it grabs you */
  melee: function () {
    var best = null, self = this;
    this.order.forEach(function (id) { if (HP.items.weapons[id].type === 'melee' && self.weapons[id].dur > 0) best = id; });
    return best;
  },
  next: function () {
    if (!this.order.length) return null;
    var i = this.order.indexOf(this.cur);
    this.cur = this.order[(i + 1) % this.order.length];
    return this.cur;
  },
  nextTool: function () {
    var keys = Object.keys(HP.items.tools), i = keys.indexOf(this.tool);
    for (var k = 1; k <= keys.length; k++) { var t = keys[(i + k) % keys.length]; if (this.tools[t] > 0) { this.tool = t; return t; } }
    return null;
  },
  have: function (cost) {
    for (var k in cost) if (this.count(k) < cost[k]) return false;
    return true;
  },
  count: function (k) { return k in this.parts ? this.parts[k] : k in this.tools ? this.tools[k] : k in this.ammo ? this.ammo[k] : 0; },
  pay: function (cost) {
    for (var k in cost) {
      if (k in this.parts) this.parts[k] -= cost[k];
      else if (k in this.tools) this.tools[k] -= cost[k];
      else if (k in this.ammo) this.ammo[k] -= cost[k];
    }
  },
  save: function () {
    return JSON.parse(JSON.stringify({ weapons: this.weapons, order: this.order, cur: this.cur, ammo: this.ammo, parts: this.parts, tools: this.tools, tool: this.tool, up: this.up }));
  }
};
