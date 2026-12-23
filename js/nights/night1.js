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
    width: 3000,
    height: 2200,
    seed: 211,
    spawn: { x: 1440, y: 1240 },
    clearings: [
      { x: 1500, y: 1150, r: 340 },
      { x: 1500, y: 760, r: 260 },
      { x: 2580, y: 470, r: 200 }
    ],
    paths: [
      { w: 46, pts: [[1500, 1150], [1580, 900], [1580, 740]] },
      { w: 46, pts: [[1500, 1150], [1780, 1060], [1996, 1000]] },
      { w: 46, pts: [[1500, 1150], [1250, 1300], [1080, 1560], [955, 1640]] },
      { w: 40, pts: [[1500, 1150], [1250, 1420], [1240, 1640]] },
      { w: 40, pts: [[1500, 1150], [1720, 1400], [1900, 1565]] },
      { w: 40, pts: [[1996, 1000], [2300, 760], [2560, 560]] },
      { w: 40, pts: [[1500, 1150], [1200, 900], [820, 800]] },
      { w: 40, pts: [[1200, 900], [1200, 720]] }
    ],
    lake: { x: 2380, y: 1600, rx: 430, ry: 300 },
    dock: { x: 1890, y: 1545, w: 180, h: 40 },
    buildings: [
      { id: 'cabin1', name: 'CABIN 1', x: 700, y: 610, w: 240, h: 180, door: { side: 's', at: 0.5, w: 64 }, boarded: true },
      { id: 'cabin2', name: 'CABIN 2', x: 1080, y: 530, w: 240, h: 180, door: { side: 's', at: 0.5, w: 64 }, boarded: true },
      {
        id: 'cabin3', name: 'CABIN 3', x: 1430, y: 500, w: 300, h: 220,
        door: { side: 's', at: 0.5, w: 64 }, lockable: true, safe: true,
        furniture: [
          { kind: 'bed', x: 18, y: 22, w: 70, h: 120, use: { x: 112, y: 82 } },
          { kind: 'closet', x: 214, y: 14, w: 70, h: 40, use: { x: 249, y: 78 } },
          { kind: 'table', x: 220, y: 140, w: 54, h: 40 },
          { kind: 'rug', x: 110, y: 110, w: 80, h: 60, walk: true }
        ]
      },
      {
        id: 'kitchen', name: 'KITCHEN', x: 1900, y: 760, w: 320, h: 230,
        door: { side: 's', at: 0.3, w: 70, open: true },
        furniture: [
          { kind: 'counter', x: 16, y: 14, w: 200, h: 36 },
          { kind: 'stove', x: 236, y: 14, w: 66, h: 52 },
          { kind: 'table', x: 130, y: 104, w: 90, h: 56 }
        ]
      },
      {
        id: 'workshop', name: 'WORKSHOP', x: 640, y: 1320, w: 420, h: 280,
        door: { side: 's', at: 0.75, w: 72, open: true },
        furniture: [
          { kind: 'boat', x: 50, y: 60, w: 230, h: 90 },
          { kind: 'bench', x: 20, y: 222, w: 150, h: 40 },
          { kind: 'shelf', x: 320, y: 14, w: 80, h: 30 }
        ]
      }
    ],
    /* Walls built by the old survivors from wood and car parts. */
    junk: [
      { x: 520, y: 300, w: 620, h: 28, style: 'car' },
      { x: 1240, y: 300, w: 720, h: 28, style: 'planks' },
      { x: 480, y: 300, w: 28, h: 880, style: 'mixed' },
      { x: 2330, y: 930, w: 28, h: 300, style: 'car' }
    ],
    props: [
      { kind: 'campfire', x: 1500, y: 1150 },
      { kind: 'well', x: 1250, y: 1420 },
      { kind: 'jobboard', x: 1720, y: 1000 },
      { kind: 'tally', x: 1872, y: 880 },
      { kind: 'garden', x: 1080, y: 1640, w: 320, h: 200 },
      { kind: 'tower', x: 2560, y: 360, w: 90, h: 90 },
      { kind: 'towersign', x: 2530, y: 500 },
      { kind: 'radio', x: 2680, y: 480 },
      { kind: 'log', x: 1420, y: 1060 },
      { kind: 'log', x: 1590, y: 1220, a: 1.2 },
      { kind: 'rock', x: 2150, y: 1180 },
      { kind: 'rock', x: 980, y: 1050 },
      { kind: 'crate', x: 1880, y: 1010 },
      { kind: 'crate', x: 1090, y: 1450 },
      { kind: 'tire', x: 1320, y: 840 },
      { kind: 'cardoor', x: 1760, y: 1280 }
    ],
    /* Places the creature walks between. */
    patrol: [
      [600, 1000], [900, 900], [1300, 1000], [1700, 900], [2100, 1100], [2500, 1000],
      [2700, 700], [2200, 500], [1900, 1400], [1500, 1500], [900, 1750], [1300, 1950],
      [2000, 1950], [2850, 1200], [600, 1900], [1600, 1150]
    ],
    creatureSpawns: [[200, 2000], [2850, 2050], [2850, 250], [200, 250]]
  },

  /* ---------- Notes (each id must be unique in the whole game) ---------- */
  notes: [
    {
      id: 'n1_welcome', x: 1545, y: 1190, title: 'A note by the fire',
      text: 'If you are reading this, your bus crashed too.\n\nWe were all on buses. Different schools. Different years. The road out is gone. There is only the camp.\n\nWe tried to make a home here. Read our notes. They will keep you alive.\n\n- Ana'
    },
    {
      id: 'n1_walk', x: 820, y: 820, title: 'Torn page on a porch',
      text: 'It can\'t see you in the dark. It hears you.\n\nWalk slowly at night. NEVER run.\n\nRunning is how we lost Jamie.'
    },
    {
      id: 'n1_hide', x: 1610, y: 630, title: 'Note on the cabin floor',
      text: 'Lock the door, then hide under the bed.\n\nIt always checks the closet.\n\nIf the door is open, it searches EVERYTHING. If the door is locked, it gets angry, but it only looks in the closet. Then it leaves.\n\nStay still until morning.'
    },
    {
      id: 'n1_water', x: 1925, y: 1565, title: 'Wet note on the dock',
      text: 'Water is safe only from the well, not the lake.\n\nTom drank from the lake. He coughed all night.\n\nIt heard him.'
    },
    {
      id: 'n1_garden', x: 1240, y: 1760, title: 'Sam\'s garden note',
      text: 'Day 140.\n\nThe garden died. Everything I plant dies in one night. Nothing grows here.\n\nWe eat the cans in the kitchen now. There are not many left.\n\n- Sam (water duty)'
    },
    {
      id: 'n1_boat', x: 940, y: 1460, title: 'Plans for the boat',
      text: 'The boat is almost ready.\n\nWe need three more planks and a sail. Then we cross the lake and find the road on the other side.\n\nIt never goes near the water. Maybe it can\'t.\n\n- Mike'
    },
    {
      id: 'n1_battery', x: 740, y: 1495, title: 'Workshop list',
      text: 'Spare batteries are on the shelf.\n\nThe flashlight makes no sound. But if it is close and you shine the light at it, it will SEE you.\n\nPoint the light at the ground when it is near. Or turn it off (F).'
    },
    {
      id: 'n1_radio', x: 2610, y: 520, title: 'Note taped to the tower',
      text: 'The radio works! Someone answered once. A voice. Then only static.\n\nBut the radio is LOUD. The night we used it, it came straight to the tower.\n\nDO NOT TURN IT ON AT NIGHT.\n\n(Unless you want it to go there and not to you.)'
    },
    {
      id: 'n1_day211', x: 2070, y: 950, title: 'The last note',
      text: 'Day 211.\n\nAna is gone. Sam is gone. I am the last one.\n\nTonight I will lock the door and hide under the bed and wait for morning, like always.\n\nIf morning comes, I will finish the boat.\n\nIf you find this... I am sorry.'
    }
  ],

  /* ---------- Items ---------- */
  items: [
    { kind: 'food', x: 1960, y: 830, label: 'canned beans' },
    { kind: 'food', x: 2170, y: 920, label: 'canned peaches' },
    { kind: 'food', x: 1990, y: 900, label: 'a granola bar' },
    { kind: 'battery', x: 1000, y: 1395 },
    { kind: 'battery', x: 840, y: 1555 }
  ],

  /* ---------- Things you can read ---------- */
  readables: {
    jobboard: { title: 'Job board', text: 'JOBS - WEEK 30\n\nWater ........ Sam\nFire watch .... Ana\nFood .......... Lee\nBoat .......... Mike\nGarden ........ Sam\n\nREMEMBER: Inside before dark. Lock up. Under the bed.' },
    tally: { title: 'Tally marks', text: 'Rows and rows of scratched marks. Groups of five.\n\nYou count them. 211.\n\nThe last mark is shaky. After it, nothing.' },
    towersign: { title: 'Sign on the tower', text: 'DO NOT TURN IT ON AT NIGHT.' },
    boat: { title: 'The half-built boat', text: 'A small boat made of doors, planks and car parts. The bottom is done. The sides are not. There is no sail.\n\nSomeone worked hard on this.' },
    boarded: { title: 'Nailed shut', text: 'The door is nailed shut from the outside. Someone did not want anything to get in. Or out.' }
  },

  /* ---------- Timed events (clock times) ---------- */
  events: [
    { at: '17:00', run: function (g) { g.toast('Find food and water before dark.', 5); } },
    { at: '17:20', run: function (g) { g.toast('Read the notes. They can help you.', 5); } },
    { at: '19:30', run: function (g) { g.toast('The sun is going down.', 4); } },
    { at: '20:30', run: function (g) { g.toast('Go inside soon. Cabin 3 has a lock.', 5); } },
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
      if (p.food < 40 || p.water < 40) return 'Find food (kitchen) and water (well).';
      return 'Explore. Before 21:00, go to Cabin 3.';
    }
    var b = g.world.buildingAt(p.x, p.y);
    if (!b || !b.safe) return 'Walk slowly to Cabin 3.';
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
    light: 'It saw your flashlight. Turn it off (F) when it is near.'
  }
});
