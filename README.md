# Hollow Pines

A scary 2D top-down survival game for the web browser.
It uses only HTML, CSS and JavaScript (canvas). There are no libraries, no image files and no sound files.
All pictures are drawn with code. All sounds are made with the Web Audio API.

## Story

A group of students rides a bus on a school trip. The bus crashes.
You wake up alone in an old summer camp named Hollow Pines.
Other survivors lived here before you. They are gone. Something hunts in the camp at night.

## How to start the game

1. Download or clone this repository.
2. Open `index.html` in a web browser (Chrome, Firefox, Edge or Safari).

You can also use a small local web server:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

## How to play

- **Goal:** survive until 06:00 (morning).
- **Evening (17:00 - 21:00):** explore, eat food from the kitchen, drink water from the well, read the notes.
- **Night (21:00 - 06:00):** the creature walks the camp. It cannot see in the dark. It hears you.
  Walk slowly. Go to Cabin 3, lock the door, and hide under the bed.

### Points of view (the 3D views)

The game is real 3D, drawn with WebGL (the 3D drawing system that is built into the browser).
Press **V**, or use the **View** tag on the title or pause screen, to change the view:

| View | What you see | How you aim |
| --- | --- | --- |
| High & behind | From above, like a drone that follows you | You face where you walk |
| Over the shoulder | From behind your right shoulder | Mouse (click first), arrow keys, or drag on a phone |
| First person | Through your own eyes | Mouse (click first), arrow keys, or drag on a phone |
| Classic 2D | The old flat drawing | You face where you walk |

In Over the shoulder and First person, **W** walks where you look, **A** and **D** step to the side,
and the flashlight points where you look. Press **Esc** to free the mouse (the game pauses).
**Graphics: Low** turns off the moon shadows and uses fewer pixels, for slow phones.
If your browser has no WebGL 2, the game uses Classic 2D. Your choice is saved in the browser.

### Food and places around the camp

The map is about twice the size of the camp. Glowing sparkles show places you can search
(a cupboard, a desk, a backpack). You take everything in one search, and it makes a small noise.

- **Berry bushes:** red berries are safe and give a little food. White berries make you sick.
  A note near the campfire tells you which is which.
- **Cabins 4 and 5** (north, through the gap in the junk wall): food and a note.
- **Ranger station** (north-west): locked. The key is on the workshop shelf.
- **Crashed bus** (south-west, on the old road): snacks, water and a note.
- **Gas station** (south-east, on the old road): a small shop, and a store room with a code lock.
  The ranger's log has the code. A wrong code makes a loud buzz that the creature can hear.
- **Water bottles** give water without the noise of the well.

### Backpack

Food and water bottles go into your backpack (4 places). If it is full, you eat or drink the item at once.
Berries cannot be carried. Press **Q** to eat or drink the best item (the one for your lower bar),
or **1 - 4** for one place. On a phone, use the **Eat** button or tap a place. Eating is quiet and works while you hide.

Places in Night 1 are full again each time you play it. A later night can set `keepLoot: true`
to keep emptied places empty (the save remembers them in `looted`).

| Computer | Action |
| --- | --- |
| W A S D or arrow keys | Walk |
| Shift (hold) | Run (loud) |
| F | Flashlight on / off |
| E | Use, read, pick up |
| H | Hide / come out |
| Q | Eat or drink from the backpack |
| 1 - 4 | Use one backpack place |
| J | Journal |
| Esc | Pause |

On a phone: use the joystick on the left (push it to the edge to run) and the buttons on the right
(Light, Use, Hide, Eat, Journal).

Progress (found notes and finished nights) is saved in the browser.

## Code structure

```
index.html            page, screens, script tags
style.css             styles
js/core/              helpers, input, sound, save, textures, settings (view, graphics)
js/nights/index.js    list of nights (read this file to add a night)
js/nights/night1.js   everything for Night 1: map, notes, items, settings, events, hints
js/world/             world builder, path finder, drawing and light
js/gl/                the 3D engine (no library): math, shaders, shapes, models,
                      3D world builder, cameras (the 4 views) and the 3D drawing
js/entities/          the player and the creature
js/scenes/            screens, game logic, intro cutscene
js/main.js            start-up and main loop
```

## How to add Night 2

1. Copy `js/nights/night1.js` to `js/nights/night2.js`.
2. In the copy, change `id: 1` to `id: 2`. Change the name, map, notes, items, settings and events.
3. Give each note a new unique id (for example `n2_boat`).
4. In `index.html`, add `<script src="js/nights/night2.js"></script>` after the `night1.js` line.

## Test mode

Open the game with `?debug=1` at the end of the address.
Then `]` moves the clock forward, and `[` sends the creature to you.

## Defend yourself

You can find weapons, ammo and parts in the camp. You **cannot kill** the creature.
A hit only scares it. When its fear is full, it runs into the trees.
It comes back after 30–45 seconds, to the place where you scared it.
It then searches that building everywhere (bed and closet), even with the door locked.
So after a scare, hide in a **new** place: Cabin 4, Cabin 5 or the ranger station.

| Thing | Where | What it does |
| --- | --- | --- |
| Baseball bat, fire axe | Bus, workshop | Melee. Breaks after some hits. Pushes it off you one time. |
| Revolver, shotgun | Ranger desk, store room | Very loud. Ammo is rare. |
| Cans, firecrackers | Many places | Throw (G) to make noise far from you. |
| Flares | Ranger shelf | It will not walk into the red light. |
| Bear trap, can alarm | Workshop, craft | Holds it / rings when it walks by. |
| Boards | Craft | Nail on a door. It bangs longer. |

Craft with **C**. Upgrade weapons at the **workbench** in the workshop.
Weapons, parts and upgrades are saved when you survive a night.

Files: `js/core/items.js` (data), `js/entities/combat.js` (attacks, throws, traps).
