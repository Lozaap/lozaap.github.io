# Portfolio of Miguel Lozano Pinilla

Fourth-year Computer Engineering student looking for a software engineering internship in Vilnius, from January to June 2027.

**Live site:** https://lozaap.github.io

## How it's built

Plain HTML, CSS and JavaScript. No framework, no dependencies and no build step: what is in this repository is exactly what the browser loads, one stylesheet and a few small scripts. It is hosted for free on GitHub Pages.

```
├── index.html          Page structure and text: hero, projects, about, contact
├── 404.html            Page shown for addresses that don't exist
├── css/styles.css      Design: colours, type, layout (tokens at the top)
├── data/profile.js     Contact details: email, LinkedIn, university
├── data/projects.js    The projects, as a list of objects
├── js/main.js          Builds the project cards from the data; small interactions
├── js/dungeon.js       The little roguelike in the hero
└── assets/             Icons, link-preview image and project images
```

### The dungeon in the hero

A small procedural generator, written for this site as a nod to [Heirloom](https://github.com/Lozaap/OOP-Heilroom), my roguelike in Java. It places non-overlapping rooms, joins them left to right with L-shaped corridors and walls in every floor tile. A breadth-first search finds the shortest walk when you click a tile, and also drives the reveal animation, which spreads outwards from the `@`. A seeded random generator (mulberry32) makes any layout reproducible.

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

## Credits

Fonts: [Fira Sans](https://fonts.google.com/specimen/Fira+Sans) and [Anonymous Pro](https://fonts.google.com/specimen/Anonymous+Pro), both under the SIL Open Font License, served by Google Fonts. Interface icons are based on [Lucide](https://lucide.dev) (ISC license); the GitHub and LinkedIn logos belong to their owners.
