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
├── js/main.js          Builds the project cards and handles navigation
├── js/dungeon.js       Crypt Run: playable mini-dungeon
├── js/vilnius.js       Static Vilnius panorama and crescent moon
├── js/lumen.js         A small constellation effect on the same canvas
├── heirloom/           Original Java game launcher, JAR and MIT license
└── assets/             Icons, link-preview image and project images
```

### Crypt Run

From the Heirloom project, choose **Mini game** to open Crypt Run. It’s a three-floor roguelike inspired by [Heirloom](https://github.com/Lozaap/OOP-Heilroom). Collect a key, battle turn-based enemies, find healing potions and deliberately descend the stairs. Defeat the Crypt Keeper on the final floor to escape. Keyboard and touch controls are supported. Rooms are connected by corridors, and a seeded random generator (mulberry32) makes a layout reproducible.

### The sky over Vilnius

The city and the stars share one canvas. The artwork is still at rest. Only the small stretch of sky next to the moon responds. Linger over a cluster or tap to reveal a constellation. Bring two together, or tap again with both visible, to form a ringed planet. The first pair is a nod to summers in Sitges and the cat on the riverbank in Vilnius.

Pointer coordinates are mapped to the original 900 × 310 artwork, so the active area follows the skyline on narrow screens. Passive events leave scrolling, selections and links alone. Only the sky patch is redrawn. With reduced motion enabled, taps switch between still drawings.

### The original Heirloom

The [game page](heirloom/index.html) loads the original Java 21/Swing JAR from public source commit [3afb28f](https://github.com/Lozaap/OOP-Heilroom/commit/3afb28f5902d9c7ad5bea5bc6a9757777ca808c0). Select Start to load the CheerpJ 5.0 runtime, or download the JAR and run `java -jar heirloom.jar` with Java 21 or later. The original source and MIT license are preserved.

## Add a project

1. Open `data/projects.js` and copy one of the `{ ... }` blocks, including the comma after it.
2. Paste it where it should appear and change the text and links.
3. Add a 16:9 image to `assets/projects/`. Set `image` and `imageAlt`. The current PNG covers use nearest-neighbour scaling for pixel art. Use WebP for screenshots.

`featured: true` shows the image and project links. Setting `featured: false` adds a compact row under "More projects".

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

The site serves a Latin subset of [DM Sans](https://fonts.google.com/specimen/DM+Sans) locally, under the [SIL Open Font License](assets/fonts/OFL.txt). Interface icons are based on [Lucide](https://lucide.dev) (ISC license). The GitHub and LinkedIn logos belong to their owners.
