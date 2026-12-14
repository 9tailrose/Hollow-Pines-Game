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

| Computer | Action |
| --- | --- |
| W A S D or arrow keys | Walk |
| Shift (hold) | Run (loud) |
| F | Flashlight on / off |
| E | Use, read, pick up |
| H | Hide / come out |
| J | Journal |
| Esc | Pause |

On a phone: use the joystick on the left (push it to the edge to run) and the buttons on the right
(Light, Use, Hide, Journal).

Progress (found notes and finished nights) is saved in the browser.

## Code structure

```
index.html            page, screens, script tags
style.css             styles
js/core/              helpers, input, sound, save, textures
js/nights/index.js    list of nights (read this file to add a night)
js/nights/night1.js   everything for Night 1: map, notes, items, settings, events, hints
js/world/             world builder, path finder, drawing and light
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
