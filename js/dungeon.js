/*
 * Crypt Run: a small original browser mini-game inspired by Heirloom.
 * It is not the full Java game. Explore, collect keys, fight turn-based
 * monsters and use the stairs deliberately. Three floors make a short run.
 */
(function () {
  'use strict';

  const root = document.querySelector('[data-dungeon]');
  if (!root) return;

  const screen = root.querySelector('[data-dungeon-screen]');
  const svg = root.querySelector('[data-dungeon-map]');
  const hud = root.querySelector('[data-dungeon-hud]');
  const newButton = root.querySelector('[data-dungeon-new]');
  const log = root.querySelector('[data-dungeon-log]');
  const actionButton = root.querySelector('[data-dungeon-action]');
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
  const KEY = 'k', POTION = '+', MAX_HP = 16, FINAL_FLOOR = 3;
  const GLYPH = { wall:'#', floor:'·', gold:'$', stairs:'&gt;', locked:'&gt;', key:'k', potion:'+', enemy:'g', boss:'B' };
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
  let hp = MAX_HP;
  let hasKey = false;
  let turn = 0;
  let ended = false;
  let level = null;      // { grid, items, player }
  let tiles = [];        // the <text> of each cell, by index
  let playerNode = null;
  let torchNode = null;


  svg.setAttribute('viewBox', '0 0 ' + COLS * TILE_W + ' ' + ROWS * TILE_H);
  svg.style.aspectRatio = COLS * TILE_W + ' / ' + ROWS * TILE_H;

  buildLevel();

  screen.addEventListener('keydown', function (event) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'Enter' || event.key === '>') { event.preventDefault(); descend(); return; }
    if (event.key === ' ') { event.preventDefault(); waitTurn(); return; }
    const move = KEYS[event.key.length === 1 ? event.key.toLowerCase() : event.key];
    if (!move) return;
    event.preventDefault();
    step(move[0], move[1]);
  });

  screen.addEventListener('click', function (event) {
    screen.focus({preventScroll:true});
    const matrix = svg.getScreenCTM();
    if (!matrix) return;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    const tx = Math.floor(point.x / TILE_W), ty = Math.floor(point.y / TILE_H);
    const dx = tx-level.player.x, dy=ty-level.player.y;
    if (Math.abs(dx)+Math.abs(dy) === 1) step(dx,dy);
    else if (dx===0 && dy===0 && onStairs()) descend();
    else if (!ended) say('Choose an adjacent tile, or use the arrow controls.');
  });

  const buttons = {up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
  root.querySelectorAll('[data-move]').forEach(function(button){
    button.addEventListener('click', function(){
      const d=buttons[button.dataset.move]; if(d) step(d[0],d[1]);
    });
  });
  if (actionButton) actionButton.addEventListener('click',descend);
  if (newButton) newButton.addEventListener('click', function () {
    seed=randomSeed();depth=1;gold=0;hp=MAX_HP;ended=false;turn=0;buildLevel();
    say('New run. Find the key, fight monsters and reach the stairs.');
    screen.focus({preventScroll:true});
  });

  /* Level --------------------------------------------------------------- */

  function buildLevel() {
    hasKey = false;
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

      const items = new Map(), enemies = [];
      const player = randomCell(rooms[0],rand);
      const stairs = randomCell(rooms[rooms.length-1],rand);
      const startIndex = player.y*COLS+player.x;
      items.set(stairs.y*COLS+stairs.x,STAIRS);

      function placeItem(kind, roomList) {
        for(let guard=0;guard<400;guard++) {
          const cell=randomCell(roomList[int(0,roomList.length-1)],rand), index=cell.y*COLS+cell.x;
          if(index===startIndex || items.has(index)) continue;
          items.set(index,kind);return;
        }
      }
      const middle=rooms.slice(1,-1);
      const keyRooms=middle.length?middle:rooms.slice(1);
      placeItem(KEY,keyRooms);
      for(let i=0;i<4;i++)placeItem(GOLD,rooms);
      for(let i=0;i<2;i++)placeItem(POTION,rooms);
      const count=depth===1?2:3;
      for(let i=0;i<count+(depth===FINAL_FLOOR?1:0);i++){
        const boss=i===count;
        const choices=boss?[rooms[rooms.length-1]]:rooms.slice(1);
        for(let guard=0;guard<400;guard++){
          const cell=randomCell(choices[int(0,choices.length-1)],rand);
          const index=cell.y*COLS+cell.x;
          if(items.has(index)||index===startIndex||enemies.some(e=>e.x===cell.x&&e.y===cell.y)||Math.abs(cell.x-player.x)+Math.abs(cell.y-player.y)<5)continue;
          enemies.push({x:cell.x,y:cell.y,hp:boss?8:3,boss:boss});
          break;
        }
      }
      return { grid: grid, items: items, player: player, enemies: enemies, seen:new Set() };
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
      const kind = itemKind(i);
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

    // Keep explored rooms in view, but don't reveal unseen monsters.
    tiles.forEach(function (node, i) {
      const x = i % COLS, y = Math.floor(i / COLS);
      const d = Math.hypot(x-p.x,y-p.y);
      if (d<=4.2) level.seen.add(i);
      const kind=itemKind(i);
      const visible=d<=4.2;
      const hiddenEnemy=(kind==='enemy'||kind==='boss')&&!visible;
      const shown=hiddenEnemy?'floor':kind;
      node.setAttribute('class','tile tile--'+shown);
      node.textContent=shown==='stairs'||shown==='locked'?'>':GLYPH[shown];
      node.style.fillOpacity = !level.seen.has(i) ? '0.18' : visible ? Math.max(.58,1-d/8).toFixed(2) : '.48';
    });
  }
  function itemKind(i) {
    const x=i%COLS,y=Math.floor(i/COLS);
    const enemy=level.enemies.find(e=>e.x===x&&e.y===y);
    if(enemy)return enemy.boss?'boss':'enemy';
    const item=level.items.get(i);
    return item===GOLD?'gold':item===KEY?'key':item===POTION?'potion':
      item===STAIRS?(hasKey?'stairs':'locked'):level.grid[i]===WALL?'wall':'floor';
  }

  function centreX(x) { return x * TILE_W + TILE_W / 2; }
  function baselineY(y) { return y * TILE_H + BASELINE; }

  function updateHud() {
    if(hud)hud.innerHTML='<span>Floor <b>'+depth+'/'+FINAL_FLOOR+'</b></span><span>HP <b>'+hp+'/'+MAX_HP+'</b></span><span>Gold <b>'+gold+'</b></span><span>Key <b>'+(hasKey?'✓':'–')+'</b></span>';
    if(actionButton){
      actionButton.disabled=ended||!onStairs()||!hasKey||level.enemies.some(e=>e.boss);
      actionButton.textContent=depth===FINAL_FLOOR?'Escape ↵':'Descend ↵';
    }
  }
  function say(message) { if(log)log.textContent=message; }
  function onStairs() { return level.items.get(level.player.y*COLS+level.player.x)===STAIRS; }
  function descend() {
    if(ended)return;
    if(!onStairs()){say('Find the stairs marked >.');return;}
    if(!hasKey){say('The stairs are locked. Find the key k.');return;}
    if(level.enemies.some(e=>e.boss)){say('Defeat the Crypt Keeper first.');return;}
    if(depth===FINAL_FLOOR){ended=true;say('VICTORY! You escaped the crypt with '+gold+' gold. Start a new run to play again.');updateHud();return;}
    depth++;hp=Math.min(MAX_HP,hp+3);buildLevel();
    say(depth===FINAL_FLOOR?'Final floor. Defeat the Crypt Keeper B and find the key.':'Floor '+depth+'. Your health recovered by up to 3 HP. Find the key again.');
  }

  /* Turn-based movement and combat --------------------------------------- */
  function step(dx,dy) {
    if(ended)return;
    const p=level.player,nx=p.x+dx,ny=p.y+dy;
    if(!isFloor(nx,ny)){say('A wall blocks your way.');return;}
    const enemy=level.enemies.find(e=>e.x===nx&&e.y===ny);
    let message='';
    if(enemy){
      enemy.hp-=2;
      if(enemy.hp<=0){
        level.enemies=level.enemies.filter(e=>e!==enemy);
        gold+=enemy.boss?30:6;
        message=enemy.boss?'Crypt Keeper defeated! Find the key and escape.':'Monster defeated. +6 gold.';
      }else message=(enemy.boss?'Crypt Keeper':'Monster')+' hit. '+enemy.hp+' HP remaining.';
    }else{
      p.x=nx;p.y=ny;
      const i=ny*COLS+nx,item=level.items.get(i);
      if(item===GOLD){level.items.delete(i);gold+=5;message='+5 gold.';}
      if(item===KEY){level.items.delete(i);hasKey=true;message='Key found. The stairs are unlocked.';}
      if(item===POTION){level.items.delete(i);const heal=Math.min(MAX_HP-hp,6);hp+=heal;message='Potion: +'+heal+' HP.';}
      if(item===STAIRS)message=!hasKey?'Locked stairs. Find the key k.':level.enemies.some(e=>e.boss)?'Defeat the Crypt Keeper first.':'Stairs unlocked. Press Enter or Descend.';
    }
    finishTurn(message);
  }
  function waitTurn(){if(!ended)finishTurn('You wait.');}
  function finishTurn(message) {
    const p=level.player;
    turn++;
    let damage=0;
    for(const enemy of level.enemies){
      const distance=Math.abs(enemy.x-p.x)+Math.abs(enemy.y-p.y);
      if(distance===1){damage+=enemy.boss?2:1;continue;}
      if(distance>6||turn%2===0)continue;
      const path=findPath(enemy,p), next=path[0];
      if(!next||(next.x===p.x&&next.y===p.y)||level.enemies.some(e=>e!==enemy&&e.x===next.x&&e.y===next.y))continue;
      enemy.x=next.x;enemy.y=next.y;
    }
    if(damage){hp=Math.max(0,hp-damage);message+=(message?' ':'')+'You take '+damage+' damage.';}
    if(hp===0){ended=true;message='GAME OVER. You reached floor '+depth+' with '+gold+' gold. Start a new run.';}
    if(message)say(message);
    placePlayer();updateHud();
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
