# Portfolio of Miguel Lozano Pinilla

Fourth-year Computer Engineering student looking for a software engineering internship in Vilnius, from January to June 2027.

**Live site:** https://lozaap.github.io

## How it's built

Plain HTML, CSS and JavaScript, with no build step for the portfolio. The optional full Java game uses the CheerpJ browser runtime, loaded only when requested. The site is hosted on GitHub Pages.

```
├── index.html          Page structure and text: hero, projects, about, contact
├── 404.html            Page shown for addresses that don't exist
├── css/styles.css      Design: colours, type, layout (tokens at the top)
├── data/profile.js     Contact details: email, LinkedIn, university
├── data/projects.js    The projects, as a list of objects
├── js/main.js          Builds the project cards from the data; small interactions
├── js/dungeon.js       Crypt Run: playable mini-dungeon
├── js/lumen.js         Lumen Field: opt-in firefly physics
├── heirloom/           Original Java game launcher, JAR and MIT license
└── assets/             Icons, link-preview image and project images
```

### Crypt Run

A small procedural three-floor roguelike inspired by [Heirloom](https://github.com/Lozaap/OOP-Heilroom). Collect a key, battle turn-based enemies, find healing potions and deliberately descend the stairs. Defeat the Crypt Keeper on the final floor to escape. Keyboard and touch controls are supported. Rooms are connected by corridors, and a seeded random generator (mulberry32) makes a layout reproducible.

### Lumen Field

An optional canvas experiment: hold and sweep to collect glowing fireflies, release to form an orb, drag or flick orbs into each other and merge them into orbiting constellations. It uses pointer capture only within its canvas, bounded physics objects and reduced-motion support. Closing it or scrolling it off-screen pauses the animation. The portfolio remains usable without activating it.

### The original Heirloom

The [game page](heirloom/index.html) loads the original Java 21/Swing JAR from public source commit [3afb28f](https://github.com/Lozaap/OOP-Heilroom/commit/3afb28f5902d9c7ad5bea5bc6a9757777ca808c0). Select Start to load the CheerpJ 5.0 runtime, or download the JAR and run `java -jar heirloom.jar` with Java 21 or later. The original source and MIT license are preserved.

## Add a project

1. Open `data/projects.js` and copy one of the `{ ... }` blocks, including the comma after it.
2. Paste it where it should appear and change the text and links.
3. Add a screenshot to `assets/projects/` (1600 x 900 px, `.webp` or `.png`) and set `image` to its path.

`featured: true` shows a large card with the image; `featured: false` adds a compact row under "More projects".

## Run it locally

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

For the original Java game in the browser, use a server that supports byte-range requests (GitHub Pages does):

```bash
npx --yes http-server . -p 8080
# then visit http://localhost:8080/heirloom/
```

## Credits

Fonts: [Fira Sans](https://fonts.google.com/specimen/Fira+Sans) and [Anonymous Pro](https://fonts.google.com/specimen/Anonymous+Pro), both under the SIL Open Font License, served by Google Fonts. Interface icons are based on [Lucide](https://lucide.dev) (ISC license); the GitHub and LinkedIn logos belong to their owners.
