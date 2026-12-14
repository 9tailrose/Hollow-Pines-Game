/* Hollow Pines - the list of nights.
 *
 * HOW TO ADD A NEW NIGHT (for example Night 2):
 *   1. Copy js/nights/night1.js to js/nights/night2.js.
 *   2. In the copy, change "id: 1" to "id: 2" and change the name, map, notes,
 *      items, settings and events.
 *   3. Give every note a new, unique id (for example "n2_radio").
 *   4. In index.html, add <script src="js/nights/night2.js"></script>
 *      after the night1.js line.
 *   That is all. When the player survives Night 1, the save file moves
 *   them to Night 2 automatically.
 */
var HP = (window.HP = window.HP || {});

HP.nights = {
  list: [],
  byId: {},
  register: function (def) {
    this.list.push(def);
    this.byId[def.id] = def;
  },
  get: function (id) { return this.byId[id] || null; }
};
