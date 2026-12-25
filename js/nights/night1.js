/* Hollow Pines - NIGHT 1: "The First Night".
 * Everything that belongs only to Night 1 is in this file:
 * settings, map, notes, items, timed events and hints.
 * Copy this file to make Night 2 (see js/nights/index.js).
 */
HP.nights.register({
  id: 1,
  name: 'Night 1',
  title: 'The First Night',

  /* ---------- Settings ---------- */
  settings: {
    dayLength: 300,          // seconds of real time from 17:00 to 21:00
    nightLength: 420,        // seconds of real time from 21:00 to 06:00
    hideTimeSpeed: 3,        // time runs 3x faster while you hide
    startFood: 55,
    startWater: 45,
    foodDrain: 0.11,         // points lost each second
    waterDrain: 0.15,
    batteryDrain: 0.25,
    creature: {
      walkSpeed: 55,
      searchSpeed: 85,
      chaseSpeed: 140,
      bangTime: 6,           // seconds it rattles a locked door
      checkTime: 2.2,        // seconds it checks the closet or bed
      cooldown: 90           // seconds before it visits the same cabin again
    }
  },

  /* ---------- Map ---------- */
  map: {
    width: 4300,
    height: 3100,
    seed: 211,
    spawn: { x: 2090, y: 1690 },
    clearings: [
      { x: 2150, y: 1600, r: 340 },
      { x: 2150, y: 1210, r: 260 },
      { x: 3230, y: 920, r: 200 },
      /* new places around the camp */
      { x: 1840, y: 470, r: 330 },   // cabins 4 and 5
      { x: 560, y: 640, r: 280 },    // ranger station
      { x: 760, y: 2620, r: 300 },   // crashed bus
      { x: 3760, y: 2600, r: 340 }   // old gas station
    ],
    paths: [
      { w: 46, pts: [[2150, 1600], [2230, 1350], [2230, 1190]] },
      { w: 46, pts: [[2150, 1600], [2430, 1510], [2646, 1450]] },
      { w: 46, pts: [[2150, 1600], [1900, 1750], [1730, 2010], [1605, 2090]] },
      { w: 40, pts: [[2150, 1600], [1900, 1870], [1890, 2090]] },
      { w: 40, pts: [[2150, 1600], [2370, 1850], [2550, 2015]] },
      { w: 40, pts: [[2646, 1450], [2950, 1210], [3210, 1010]] },
      { w: 40, pts: [[2150, 1600], [1850, 1350], [1470, 1250]] },
      { w: 40, pts: [[1850, 1350], [1850, 1170]] },
      /* new paths */
      { w: 40, pts: [[2150, 1600], [2025, 1260], [2025, 900], [1840, 770], [1840, 470]] },
      { w: 40, pts: [[1840, 470], [1200, 520], [560, 640]] },
      { w: 40, pts: [[1605, 2090], [1250, 2400], [820, 2600]] },
      { w: 40, pts: [[2646, 1450], [3300, 1500], [3620, 1900], [3640, 2740]] },
      /* the old road */
      { w: 120, style: 'road', pts: [[-100, 2920], [3900, 2920], [4130, 2700], [4130, -100]] }
    ],
    lake: { x: 3030, y: 2050, rx: 430, ry: 300 },
    dock: { x: 2540, y: 1995, w: 180, h: 40 },
    buildings: [
      { id: 'cabin1', name: 'CABIN 1', x: 1350, y: 1060, w: 240, h: 180, door: { side: 's', at: 0.5, w: 64 }, boarded: true },
      { id: 'cabin2', name: 'CABIN 2', x: 1730, y: 980, w: 240, h: 180, door: { side: 's', at: 0.5, w: 64 }, boarded: true },
      {
        id: 'cabin3', name: 'CABIN 3', x: 2080, y: 950, w: 300, h: 220,
        door: { side: 's', at: 0.5, w: 64 }, lockable: true, safe: true,
        furniture: [
          { kind: 'bed', x: 18, y: 22, w: 70, h: 120, use: { x: 112, y: 82 } },
          { kind: 'closet', x: 214, y: 14, w: 70, h: 40, use: { x: 249, y: 78 } },
          { kind: 'table', x: 220, y: 140, w: 54, h: 40 },
          { kind: 'rug', x: 110, y: 110, w: 80, h: 60, walk: true }
        ]
      },
      {
        id: 'kitchen', name: 'KITCHEN', x: 2550, y: 1210, w: 320, h: 230,
        door: { side: 's', at: 0.3, w: 70, open: true },
        furniture: [
          { kind: 'counter', x: 16, y: 14, w: 200, h: 36 },
          { kind: 'stove', x: 236, y: 14, w: 66, h: 52 },
          { kind: 'table', x: 130, y: 104, w: 90, h: 56 }
        ]
      },
      {
        id: 'workshop', name: 'WORKSHOP', x: 1290, y: 1770, w: 420, h: 280,
        door: { side: 's', at: 0.75, w: 72, open: true },
        furniture: [
          { kind: 'boat', x: 50, y: 60, w: 230, h: 90 },
          { kind: 'bench', x: 20, y: 222, w: 150, h: 40 },
          { kind: 'shelf', x: 320, y: 14, w: 80, h: 30 }
        ]
      },
      {
        id: 'cabin4', name: 'CABIN 4', x: 1440, y: 300, w: 240, h: 180,
        door: { side: 's', at: 0.5, w: 64, open: true }, lockable: true, safe: true,
        furniture: [
          { kind: 'bed', x: 18, y: 22, w: 70, h: 120, use: { x: 112, y: 82 } },
          { kind: 'shelf', x: 150, y: 14, w: 70, h: 30 },
          { kind: 'table', x: 150, y: 110, w: 60, h: 40 }
        ]
      },
      {
        id: 'cabin5', name: 'CABIN 5', x: 2050, y: 280, w: 260, h: 190,
        door: { side: 's', at: 0.4, w: 64, open: true }, lockable: true, safe: true,
        furniture: [
          { kind: 'bed', x: 172, y: 30, w: 70, h: 120, use: { x: 148, y: 90 } },
          { kind: 'table', x: 20, y: 70, w: 60, h: 44 },
          { kind: 'shelf', x: 20, y: 14, w: 80, h: 30 }
        ]
      },
      {
        id: 'ranger', name: 'RANGER STATION', x: 400, y: 330, w: 320, h: 220,
        door: { side: 's', at: 0.5, w: 64, lock: { type: 'key', key: 'rangerKey', name: "the ranger's key" } }, safe: true, relock: true,
        furniture: [
          { kind: 'table', x: 40, y: 30, w: 90, h: 50 },
          { kind: 'shelf', x: 220, y: 14, w: 80, h: 30 },
          { kind: 'bed', x: 230, y: 95, w: 70, h: 110, use: { x: 205, y: 150 } }
        ]
      },
      {
        id: 'shop', name: 'GAS & FOOD', x: 3480, y: 2480, w: 300, h: 200,
        door: { side: 's', at: 0.35, w: 64, open: true },
        furniture: [
          { kind: 'counter', x: 16, y: 14, w: 180, h: 36 },
          { kind: 'shelf', x: 220, y: 90, w: 60, h: 30 }
        ]
      },
      {
        id: 'store', name: 'STORE ROOM', x: 3840, y: 2500, w: 220, h: 180,
        door: { side: 's', at: 0.5, w: 64, lock: { type: 'code', code: '0719' } },
        furniture: [
          { kind: 'shelf', x: 20, y: 14, w: 180, h: 30 }
        ]
      }
    ],
    /* Walls built by the old survivors from wood and car parts. */
    junk: [
      { x: 1170, y: 750, w: 620, h: 28, style: 'car' },
      { x: 1890, y: 750, w: 720, h: 28, style: 'planks' },
      { x: 1130, y: 750, w: 28, h: 880, style: 'mixed' },
      { x: 2980, y: 1380, w: 28, h: 300, style: 'car' }
    ],
    props: [
      { kind: 'campfire', x: 2150, y: 1600 },
      { kind: 'well', x: 1900, y: 1870 },
      { kind: 'jobboard', x: 2370, y: 1450 },
      { kind: 'tally', x: 2522, y: 1330 },
      { kind: 'garden', x: 1730, y: 2090, w: 320, h: 200 },
      { kind: 'tower', x: 3210, y: 810, w: 90, h: 90 },
      { kind: 'towersign', x: 3180, y: 950 },
      { kind: 'radio', x: 3330, y: 930 },
      { kind: 'log', x: 2070, y: 1510 },
      { kind: 'log', x: 2240, y: 1670, a: 1.2 },
      { kind: 'rock', x: 2800, y: 1630 },
      { kind: 'rock', x: 1630, y: 1500 },
      { kind: 'crate', x: 2530, y: 1460 },
      { kind: 'crate', x: 1740, y: 1900 },
      { kind: 'tire', x: 1970, y: 1290 },
      { kind: 'cardoor', x: 2410, y: 1730 },
      /* new places */
      { kind: 'bus', x: 760, y: 2700 },
      { kind: 'pumps', x: 3640, y: 2800 },
      { kind: 'signpost', x: 1500, y: 560, text: '< RANGER STATION' },
      { kind: 'signpost', x: 2760, y: 1400, text: 'OLD ROAD >' },
      { kind: 'signpost', x: 1330, y: 2330, text: '< CRASHED BUS' },
      /* berry bushes: red ones are safe, white ones make you sick */
      { kind: 'bush', x: 2470, y: 1720, berry: 'red' },
      { kind: 'bush', x: 1880, y: 1450, berry: 'white' },
      { kind: 'bush', x: 1640, y: 640, berry: 'red' },
      { kind: 'bush', x: 2020, y: 620, berry: 'white' },
      { kind: 'bush', x: 720, y: 790, berry: 'red' },
      { kind: 'bush', x: 400, y: 760, berry: 'white' },
      { kind: 'bush', x: 1000, y: 2560, berry: 'red' },
      { kind: 'bush', x: 560, y: 2540, berry: 'white' },
      { kind: 'bush', x: 3400, y: 2620, berry: 'red' },
      { kind: 'bush', x: 3330, y: 2780, berry: 'white' }
    ],
    /* Places the creature walks between. */
    patrol: [
      [1250, 1450], [1550, 1350], [1950, 1450], [2350, 1350], [2750, 1550], [3150, 1450],
      [3350, 1150], [2850, 950], [2550, 1850], [2150, 1950], [1550, 2200], [1950, 2400],
      [2650, 2400], [3500, 1650], [1250, 2350], [2250, 1600],
      [1840, 470], [560, 680], [800, 2560], [3700, 2450], [3300, 1500], [1250, 2400],
      [2600, 2850], [1500, 2850], [1200, 520], [3640, 2100]
    ],
    creatureSpawns: [[150, 1500], [4000, 300], [2200, 3000], [3000, 250]]
  },

  /* ---------- Notes (each id must be unique in the whole game) ---------- */
  notes: [
    {
      id: 'n1_welcome', x: 2195, y: 1640, title: 'A note by the fire',
      text: 'If you are reading this, your bus crashed too.\n\nWe were all on buses. Different schools. Different years. The road out is gone. There is only the camp.\n\nWe tried to make a home here. Read our notes. They will keep you alive.\n\n- Ana'
    },
    {
      id: 'n1_walk', x: 1470, y: 1270, title: 'Torn page on a porch',
      text: 'It can\'t see you in the dark. It hears you.\n\nWalk slowly at night. NEVER run.\n\nRunning is how we lost Jamie.'
    },
    {
      id: 'n1_hide', x: 2260, y: 1080, title: 'Note on the cabin floor',
      text: 'Lock the door, then hide under the bed.\n\nIt always checks the closet.\n\nIf the door is open, it searches EVERYTHING. If the door is locked, it gets angry, but it only looks in the closet. Then it leaves.\n\nStay still until morning.'
    },
    {
      id: 'n1_water', x: 2575, y: 2015, title: 'Wet note on the dock',
      text: 'Water is safe only from the well, not the lake.\n\nTom drank from the lake. He coughed all night.\n\nIt heard him.'
    },
    {
      id: 'n1_garden', x: 1890, y: 2210, title: 'Sam\'s garden note',
      text: 'Day 140.\n\nThe garden died. Everything I plant dies in one night. Nothing grows here.\n\nWe eat the cans in the kitchen now. There are not many left.\n\n- Sam (water duty)'
    },
    {
      id: 'n1_boat', x: 1590, y: 1910, title: 'Plans for the boat',
      text: 'The boat is almost ready.\n\nWe need three more planks and a sail. Then we cross the lake and find the road on the other side.\n\nIt never goes near the water. Maybe it can\'t.\n\n- Mike'
    },
    {
      id: 'n1_battery', x: 1390, y: 1945, title: 'Workshop list',
      text: 'Spare batteries are on the shelf.\n\nThe flashlight makes no sound. But if it is close and you shine the light at it, it will SEE you.\n\nPoint the light at the ground when it is near. Or turn it off (F).'
    },
    {
      id: 'n1_radio', x: 3260, y: 970, title: 'Note taped to the tower',
      text: 'The radio works! Someone answered once. A voice. Then only static.\n\nBut the radio is LOUD. The night we used it, it came straight to the tower.\n\nDO NOT TURN IT ON AT NIGHT.\n\n(Unless you want it to go there and not to you.)'
    },
    {
      id: 'n1_day211', x: 2720, y: 1400, title: 'The last note',
      text: 'Day 211.\n\nAna is gone. Sam is gone. I am the last one.\n\nTonight I will lock the door and hide under the bed and wait for morning, like always.\n\nIf morning comes, I will finish the boat.\n\nIf you find this... I am sorry.'
    },
    {
      id: 'n1_berries', x: 2545, y: 1790, title: 'Note by a berry bush',
      text: 'Lee here (food duty).\n\nThe bushes have berries. The RED ones are fine to eat. They grow back every day.\n\nThe WHITE ones made Leo sick all night. He coughed and coughed.\n\nDo not eat the white ones.'
    },
    {
      id: 'n1_key', x: 2235, y: 420, title: 'Note in Cabin 5',
      text: 'I took the key to the ranger station. It is on the shelf in the workshop.\n\nThe ranger had food in there. And his log book.\n\nPut the key back when you are done!\n\n- Mike'
    },
    {
      id: 'n1_ranger', hidden: true, title: 'The ranger\'s log',
      text: 'June 3. I took the last camp supplies to the store room at the gas station on the old road. I locked it with the keypad.\n\nThe code is the day the camp opened: July 19.\n\n0 7 1 9\n\nJune 9. The kids say something walks in the woods at night. Tonight I will go and look.'
    },
    {
      id: 'n1_bus', hidden: true, title: 'Bus driver\'s list',
      text: 'Route 9 - Hollow Pines Summer Camp.\nPassengers: 31. Snacks: under the seats.\n\nOn the back, in pencil:\n\n"The gas station on the old road had food. The store room has a code lock. The ranger knows the code."'
    }
  ],

  /* ---------- Items ---------- */
  items: [
    { kind: 'food', x: 2610, y: 1280, label: 'canned beans' },
    { kind: 'food', x: 2820, y: 1370, label: 'canned peaches' },
    { kind: 'food', x: 2640, y: 1350, label: 'a granola bar' },
    { kind: 'battery', x: 1490, y: 2005 }
  ],

  /* ---------- Places to search (each gives everything once) ----------
   * give: food (label, amount), bottle (water), battery, key, note (id). */
  stashes: [
    { id: 's_workshop', x: 1650, y: 1845, label: 'Search the shelf', give: [{ kind: 'key', key: 'rangerKey', name: "the ranger's key" }, { kind: 'battery' }, { kind: 'part', p: 'scrap', n: 2 }, { kind: 'part', p: 'tape', n: 1 }, { kind: 'tool', t: 'traps', n: 1 }] },
    { id: 's_cabin4', x: 1625, y: 374, label: 'Search the cupboard', give: [{ kind: 'food', label: 'a can of soup', amount: 35 }, { kind: 'food', label: 'old crackers', amount: 20 }, { kind: 'part', p: 'planks', n: 2 }, { kind: 'part', p: 'nails', n: 2 }] },
    { id: 's_cabin5', x: 2110, y: 420, label: 'Search the backpack', give: [{ kind: 'food', label: 'trail mix', amount: 25 }, { kind: 'bottle' }, { kind: 'part', p: 'cloth', n: 2 }, { kind: 'tool', t: 'firecrackers', n: 1 }] },
    { id: 's_ranger_desk', x: 485, y: 438, label: 'Search the desk', give: [{ kind: 'weapon', w: 'revolver', mag: 3 }, { kind: 'ammo', a: 'bullets', n: 3 }, { kind: 'battery' }, { kind: 'note', note: 'n1_ranger' }] },
    { id: 's_ranger_shelf', x: 660, y: 402, label: 'Search the shelf', give: [{ kind: 'food', label: 'canned chili', amount: 40 }, { kind: 'bottle' }, { kind: 'part', p: 'powder', n: 1 }, { kind: 'tool', t: 'flares', n: 1 }] },
    { id: 's_bus_seats', x: 640, y: 2778, label: 'Search under the seats', give: [{ kind: 'food', label: 'a bag of chips', amount: 20 }, { kind: 'food', label: 'a chocolate bar', amount: 25 }, { kind: 'part', p: 'scrap', n: 2 }] },
    { id: 's_bus_pack', x: 880, y: 2778, label: 'Search a backpack', give: [{ kind: 'weapon', w: 'bat' }, { kind: 'bottle' }, { kind: 'note', note: 'n1_bus' }] },
    { id: 's_shop_counter', x: 3586, y: 2556, label: 'Search the counter', give: [{ kind: 'food', label: 'beef jerky', amount: 30 }, { kind: 'part', p: 'tape', n: 1 }, { kind: 'tool', t: 'firecrackers', n: 2 }] },
    { id: 's_shop_shelf', x: 3730, y: 2626, label: 'Search the shelves', give: [{ kind: 'bottle' }, { kind: 'part', p: 'cloth', n: 1 }, { kind: 'part', p: 'scrap', n: 1 }] },
    { id: 's_store_shelf', x: 3950, y: 2572, label: 'Search the shelves', give: [{ kind: 'food', label: 'canned stew', amount: 40 }, { kind: 'food', label: 'canned fruit', amount: 35 }, { kind: 'bottle' }, { kind: 'weapon', w: 'shotgun', mag: 1 }] },
    { id: 's_store_boxes', x: 3900, y: 2640, label: 'Search the boxes', give: [{ kind: 'food', label: 'canned beans', amount: 40 }, { kind: 'battery' }, { kind: 'ammo', a: 'shells', n: 2 }, { kind: 'part', p: 'powder', n: 2 }] },
    { id: 's_kitchen_bin', x: 2600, y: 1400, label: 'Search the trash bin', give: [{ kind: 'tool', t: 'cans', n: 3 }, { kind: 'part', p: 'cloth', n: 1 }] },
    { id: 's_dock_box', x: 2700, y: 1985, label: 'Search the toolbox', give: [{ kind: 'part', p: 'nails', n: 2 }, { kind: 'part', p: 'planks', n: 2 }, { kind: 'part', p: 'scrap', n: 1 }] },
    { id: 's_cabin3_box', x: 2330, y: 1120, label: 'Search the box under the table', give: [{ kind: 'tool', t: 'cans', n: 2 }, { kind: 'part', p: 'tape', n: 1 }] },
    { id: 's_workshop_axe', x: 1350, y: 1950, label: 'Look behind the boat', give: [{ kind: 'weapon', w: 'axe' }] }
  ],

  /* ---------- Things you can read ---------- */
  readables: {
    jobboard: { title: 'Job board', text: 'JOBS - WEEK 30\n\nWater ........ Sam\nFire watch .... Ana\nFood .......... Lee\nBoat .......... Mike\nGarden ........ Sam\n\nREMEMBER: Inside before dark. Lock up. Under the bed.' },
    tally: { title: 'Tally marks', text: 'Rows and rows of scratched marks. Groups of five.\n\nYou count them. 211.\n\nThe last mark is shaky. After it, nothing.' },
    towersign: { title: 'Sign on the tower', text: 'DO NOT TURN IT ON AT NIGHT.' },
    boat: { title: 'The half-built boat', text: 'A small boat made of doors, planks and car parts. The bottom is done. The sides are not. There is no sail.\n\nSomeone worked hard on this.' },
    bus: { title: 'The crashed bus', text: 'A yellow school bus, on its side in the ditch. The windows are broken. It is empty.\n\nIt is not your bus. It is older. Much older.' },
    boarded: { title: 'Nailed shut', text: 'The door is nailed shut from the outside. Someone did not want anything to get in. Or out.' }
  },

  /* ---------- Timed events (clock times) ---------- */
  events: [
    { at: '17:00', run: function (g) { g.toast('Find food and water before dark.', 5); } },
    { at: '17:20', run: function (g) { g.toast('Read the notes. They can help you.', 5); } },
    { at: '19:30', run: function (g) { g.toast('The sun is going down.', 4); } },
    { at: '20:30', run: function (g) { g.toast('Go inside soon. Cabin 3 has a lock. Eat from your backpack (Q) when you need it.', 6); } },
    { at: '21:00', run: function (g) { g.startNight(); g.toast('Something is moving in the trees...', 5); } },
    { at: '23:00', run: function (g) { HP.audio.owl(); } },
    { at: '23:40', run: function (g) { g.distantRadio(); } },
    { at: '01:00', run: function (g) { g.creatureVisit(); } },
    { at: '03:00', run: function (g) { g.creatureVisit(); } },
    { at: '05:00', run: function (g) { g.toast('The sky is getting lighter.', 4); } }
  ],

  /* ---------- What the player should do now ---------- */
  objective: function (g) {
    var p = g.player;
    if (!g.isNight) {
      if (p.food < 40) return 'Find food: kitchen, red berries, other cabins.';
      if (p.water < 40) return 'Find water: the well, or bottles.';
      return 'Explore. Before 21:00, go to Cabin 3.';
    }
    var b = g.world.buildingAt(p.x, p.y);
    var cr = g.creature;
    if (cr && (cr.state === 'flee' || cr.state === 'lurk')) return 'It ran away. It will come back to where you scared it. Hide somewhere new!';
    if (!b || !b.safe) return cr && cr.burned.cabin3 ? 'Cabin 3 is not safe now. Hide in Cabin 4, Cabin 5 or the ranger station.' : 'Walk slowly to Cabin 3.';
    if (cr && cr.burned[b.id]) return 'It knows this place now. Find a new place to hide!';
    if (!b.door.locked) return 'Lock the door (E at the door).';
    if (!p.hidden) return 'Hide under the bed (H).';
    return 'Stay still. Survive until 06:00.';
  },

  /* ---------- Hints on the "Try again" screen ---------- */
  hints: {
    closet: 'It always checks the closet. Hide under the bed.',
    bed: 'It searched everything because the door was open. Lock the door first.',
    inside: 'It heard you inside. Lock the door and hide under the bed.',
    outside: 'It hears running. Walk slowly at night, and get inside.',
    light: 'It saw your flashlight. Turn it off (F) when it is near.',
    burned: 'It came back to the place where you scared it. After you scare it away, hide somewhere new.'
  }
});
