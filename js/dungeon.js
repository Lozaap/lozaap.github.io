/*
 * dungeon.js: the little roguelike in the hero.
 *
 * Every visit generates a new dungeon: rooms joined by corridors, a few piles
 * of gold and the stairs down. The @ is you. Move with the arrow keys (or
 * WASD, or hjkl like the classic roguelikes), or click a tile to walk there.
 * Taking the stairs (>) generates the next level.
 *
 * To remove it, delete this file, its <script> tag in index.html and the
 * <figure class="dungeon"> block.
 */
(function () {
  'use strict';

  const root = document.querySelector('[data-dungeon]');
  if (!root) return;

  const screen = root.querySelector('[data-dungeon-screen]');
  const svg = root.querySelector('[data-dungeon-map]');
  const hud = root.querySelector('[data-dungeon-hud]');
  const newButton = root.querySelector('[data-dungeon-new]');
  if (!screen || !svg) return;

  // Optional attributes on the <figure>: data-cols, data-rows, data-seed,
  // data-torch and data-static (no animation). Used for the preview images.
  const COLS = Number(root.dataset.cols) || 34;
  const ROWS = Number(root.dataset.rows) || 17;
  const TILE_W = 10;           // one monospace cell, in SVG units
  const TILE_H = 16;
  const BASELINE = 13;         // where the text sits inside a cell
  const TORCH = Number(root.dataset.torch) || 92;   // light radius around the @

  const ROCK = 0;
  const FLOOR = 1;
  const WALL = 2;
  const GOLD = '$';
  const STAIRS = '>';
  const GLYPH = { wall: '#', floor: '·', gold: '$', stairs: '&gt;' };
  const DIRECTIONS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const KEYS = {
    ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
    w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
    k: [0, -1], j: [0, 1], h: [-1, 0], l: [1, 0]
  };

  const animate = !root.hasAttribute('data-static') &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let seed = Number(root.dataset.seed) || randomSeed();
  let depth = 1;
  let gold = 0;
  let level = null;      // { grid, items, player }
  let tiles = [];        // the <text> of each cell, by index
  let playerNode = null;
  let torchNode = null;
  let walkTimer = null;

  svg.setAttribute('viewBox', '0 0 ' + COLS * TILE_W + ' ' + ROWS * TILE_H);
  svg.style.aspectRatio = COLS * TILE_W + ' / ' + ROWS * TILE_H;

  buildLevel();

  screen.addEventListener('keydown', function (event) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const move = KEYS[event.key.length === 1 ? event.key.toLowerCase() : event.key];
    if (!move) return;
    event.preventDefault();
    stopWalking();
    step(move[0], move[1]);
  });

  screen.addEventListener('click', function (event) {
    const matrix = svg.getScreenCTM();
    if (!matrix) return;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    walkTo(Math.floor(point.x / TILE_W), Math.floor(point.y / TILE_H));
  });

  if (newButton) {
    newButton.addEventListener('click', function () {
      seed = randomSeed();
      buildLevel();
    });
  }


  /* Level --------------------------------------------------------------- */

  function buildLevel() {
    stopWalking();
    level = generate(mulberry32(seed + depth * 7919));
    render();
    updateHud();
  }

  // Classic recipe: place rooms that don't overlap, join them left to right
  // with L-shaped corridors, then wall in every floor tile.
  function generate(rand) {
    const int = function (min, max) { return min + Math.floor(rand() * (max - min + 1)); };

    for (let attempt = 0; attempt < 50; attempt++) {
      const grid = new Uint8Array(COLS * ROWS);
      const rooms = [];

      for (let tries = 0; tries < 400 && rooms.length < 7; tries++) {
        const w = int(4, 9);
        const h = int(3, 5);
        const room = { x: int(1, COLS - w - 1), y: int(1, ROWS - h - 1), w: w, h: h };
        if (!rooms.some(function (other) { return overlaps(room, other); })) rooms.push(room);
      }
      if (rooms.length < 4 && attempt < 49) continue;

      rooms.sort(function (a, b) { return a.x - b.x; });
      rooms.forEach(function (room) {
        for (let y = room.y; y < room.y + room.h; y++) {
          for (let x = room.x; x < room.x + room.w; x++) grid[y * COLS + x] = FLOOR;
        }
      });
      for (let i = 1; i < rooms.length; i++) {
        dig(grid, centre(rooms[i - 1]), centre(rooms[i]), rand() < 0.5);
      }
      for (let i = 0; i < grid.length; i++) {
        if (grid[i] === ROCK && touchesFloor(grid, i % COLS, Math.floor(i / COLS))) grid[i] = WALL;
      }

      const items = new Map();
      const player = randomCell(rooms[0], rand);
      const stairs = randomCell(rooms[rooms.length - 1], rand);
      if (stairs.x !== player.x || stairs.y !== player.y) items.set(stairs.y * COLS + stairs.x, STAIRS);

      const piles = int(3, 4);
      for (let placed = 0, guard = 0; placed < piles && guard < 200; guard++) {
        const cell = randomCell(rooms[int(0, rooms.length - 1)], rand);
        const index = cell.y * COLS + cell.x;
        if (items.has(index) || (cell.x === player.x && cell.y === player.y)) continue;
        items.set(index, GOLD);
        placed++;
      }

      return { grid: grid, items: items, player: player };
    }
  }

  function overlaps(a, b) {
    const gap = 2;
    return a.x - gap < b.x + b.w && a.x + a.w + gap > b.x &&
           a.y - gap < b.y + b.h && a.y + a.h + gap > b.y;
  }

  function centre(room) {
    return { x: room.x + Math.floor(room.w / 2), y: room.y + Math.floor(room.h / 2) };
  }

  function randomCell(room, rand) {
    return { x: room.x + Math.floor(rand() * room.w), y: room.y + Math.floor(rand() * room.h) };
  }

  function dig(grid, from, to, horizontalFirst) {
    const corner = horizontalFirst ? { x: to.x, y: from.y } : { x: from.x, y: to.y };
    digLine(grid, from, corner);
    digLine(grid, corner, to);
  }

  function digLine(grid, from, to) {
    const dx = Math.sign(to.x - from.x);
    const dy = Math.sign(to.y - from.y);
    let x = from.x;
    let y = from.y;
    grid[y * COLS + x] = FLOOR;
    while (x !== to.x || y !== to.y) {
      x += dx;
      y += dy;
      grid[y * COLS + x] = FLOOR;
    }
  }

  function touchesFloor(grid, x, y) {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS && grid[ny * COLS + nx] === FLOOR) return true;
      }
    }
    return false;
  }

  function isFloor(x, y) {
    return x >= 0 && y >= 0 && x < COLS && y < ROWS && level.grid[y * COLS + x] === FLOOR;
  }


  /* Drawing -------------------------------------------------------------- */

  function render() {
    const grid = level.grid;
    const dist = distancesFrom(level.player);
    const out = [
      '<defs><radialGradient id="dungeon-torch">' +
        '<stop offset="0" stop-color="#f0b43c" stop-opacity="0.16"/>' +
        '<stop offset="1" stop-color="#f0b43c" stop-opacity="0"/>' +
      '</radialGradient></defs>',
      '<circle class="dungeon__torch" r="' + TORCH + '" fill="url(#dungeon-torch)"/>'
    ];

    for (let i = 0; i < grid.length; i++) {
      if (grid[i] === ROCK) continue;
      const x = i % COLS;
      const y = Math.floor(i / COLS);
      const item = level.items.get(i);
      const kind = item === GOLD ? 'gold' : item === STAIRS ? 'stairs' : grid[i] === WALL ? 'wall' : 'floor';
      out.push(
        '<text class="tile tile--' + kind + '" data-i="' + i + '" x="' + centreX(x) + '" y="' + baselineY(y) +
        '" style="--d:' + Math.max(dist[i], 0) + '">' + GLYPH[kind] + '</text>'
      );
    }
    out.push('<text class="tile tile--player" style="--d:0">@</text>');

    svg.innerHTML = out.join('');
    tiles = [];
    svg.querySelectorAll('[data-i]').forEach(function (node) {
      tiles[Number(node.getAttribute('data-i'))] = node;
    });
    playerNode = svg.querySelector('.tile--player');
    torchNode = svg.querySelector('.dungeon__torch');

    // Restart the reveal: tiles appear outwards from the @, like exploring.
    svg.classList.remove('is-revealing');
    if (animate) {
      void svg.getBoundingClientRect();
      svg.classList.add('is-revealing');
    }
    placePlayer();
  }

  function placePlayer() {
    const p = level.player;
    const px = centreX(p.x);
    const py = p.y * TILE_H + TILE_H / 2;

    playerNode.setAttribute('x', px);
    playerNode.setAttribute('y', baselineY(p.y) + 1);
    torchNode.setAttribute('cx', px);
    torchNode.setAttribute('cy', py);

    // Tiles get dimmer the further they are from the torch.
    tiles.forEach(function (node, i) {
      const x = i % COLS;
      const y = Math.floor(i / COLS);
      const d = Math.hypot(centreX(x) - px, y * TILE_H + TILE_H / 2 - py);
      const light = Math.max(0, 1 - d / (TORCH * 1.7));
      node.style.fillOpacity = (0.3 + 0.7 * light).toFixed(2);
    });
  }

  function centreX(x) { return x * TILE_W + TILE_W / 2; }
  function baselineY(y) { return y * TILE_H + BASELINE; }

  function updateHud() {
    if (hud) hud.innerHTML = '<span>Depth <b>' + depth + '</b></span><span>Gold <b>' + gold + '</b></span>';
  }


  /* Moving --------------------------------------------------------------- */

  // Returns 'blocked', 'moved' or 'descended'.
  function step(dx, dy) {
    const p = level.player;
    const nx = p.x + dx;
    const ny = p.y + dy;
    if (!isFloor(nx, ny)) return 'blocked';
    p.x = nx;
    p.y = ny;
    placePlayer();
    return pickUp(ny * COLS + nx);
  }

  function pickUp(index) {
    const item = level.items.get(index);
    if (item === GOLD) {
      level.items.delete(index);
      gold += 5 + Math.floor(Math.random() * 21);
      tiles[index].textContent = GLYPH.floor;
      tiles[index].setAttribute('class', 'tile tile--floor');
      updateHud();
    } else if (item === STAIRS) {
      depth += 1;
      buildLevel();
      return 'descended';
    }
    return 'moved';
  }

  function walkTo(tx, ty) {
    const target = nearestFloor(tx, ty);
    if (!target) return;
    const path = findPath(level.player, target);
    stopWalking();
    if (!path.length) return;

    let n = 0;
    const tick = function () {
      const next = path[n++];
      const result = step(next.x - level.player.x, next.y - level.player.y);
      if (result !== 'moved' || n >= path.length) {
        walkTimer = null;
        return;
      }
      walkTimer = setTimeout(tick, animate ? 45 : 0);
    };
    tick();
  }

  function stopWalking() {
    clearTimeout(walkTimer);
    walkTimer = null;
  }

  function nearestFloor(tx, ty) {
    for (let r = 0; r <= 3; r++) {
      let best = null;
      let bestDistance = Infinity;
      for (let y = ty - r; y <= ty + r; y++) {
        for (let x = tx - r; x <= tx + r; x++) {
          if (!isFloor(x, y)) continue;
          const d = Math.abs(x - tx) + Math.abs(y - ty);
          if (d < bestDistance) {
            best = { x: x, y: y };
            bestDistance = d;
          }
        }
      }
      if (best) return best;
    }
    return null;
  }

  // Breadth-first search over floor tiles: the shortest walk between two cells.
  function findPath(from, to) {
    const start = from.y * COLS + from.x;
    const goal = to.y * COLS + to.x;
    if (start === goal) return [];

    const parent = new Int32Array(COLS * ROWS).fill(-1);
    parent[start] = start;
    const queue = [start];

    for (let head = 0; head < queue.length && parent[goal] === -1; head++) {
      const i = queue[head];
      const x = i % COLS;
      const y = Math.floor(i / COLS);
      DIRECTIONS.forEach(function (d) {
        const nx = x + d[0];
        const ny = y + d[1];
        const n = ny * COLS + nx;
        if (isFloor(nx, ny) && parent[n] === -1) {
          parent[n] = i;
          queue.push(n);
        }
      });
    }
    if (parent[goal] === -1) return [];

    const path = [];
    for (let i = goal; i !== start; i = parent[i]) {
      path.push({ x: i % COLS, y: Math.floor(i / COLS) });
    }
    return path.reverse();
  }

  // Steps from the @ to every tile, for the reveal animation.
  function distancesFrom(start) {
    const grid = level.grid;
    const dist = new Int16Array(COLS * ROWS).fill(-1);
    const first = start.y * COLS + start.x;
    const queue = [first];
    dist[first] = 0;

    for (let head = 0; head < queue.length; head++) {
      const i = queue[head];
      const x = i % COLS;
      const y = Math.floor(i / COLS);
      DIRECTIONS.forEach(function (d) {
        const nx = x + d[0];
        const ny = y + d[1];
        const n = ny * COLS + nx;
        if (nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS && grid[n] === FLOOR && dist[n] === -1) {
          dist[n] = dist[i] + 1;
          queue.push(n);
        }
      });
    }

    // Walls appear just after the floor next to them.
    for (let i = 0; i < grid.length; i++) {
      if (grid[i] !== WALL) continue;
      const x = i % COLS;
      const y = Math.floor(i / COLS);
      let best = Infinity;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
          const d = dist[ny * COLS + nx];
          if (grid[ny * COLS + nx] === FLOOR && d >= 0 && d < best) best = d;
        }
      }
      dist[i] = best === Infinity ? 0 : best + 1;
    }
    return dist;
  }


  /* Randomness ------------------------------------------------------------ */

  function randomSeed() {
    return 1 + Math.floor(Math.random() * 2147483646);
  }

  // Small seeded random generator (mulberry32): same seed, same dungeon.
  function mulberry32(a) {
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
})();
