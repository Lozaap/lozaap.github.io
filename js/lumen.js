/* A little patch of sky. Everything stays still until a pointer goes down. */
(() => {
  'use strict';
  const canvas = document.querySelector('[data-coast]');
  const hero = canvas?.closest('.hero');
  const g = canvas?.getContext('2d');
  if (!hero || !g) return;

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const moon = { x: 607, y: 156 };
  const distance = (a,b) => Math.hypot(a.x - b.x, a.y - b.y);
  const onMoon = p => distance(p, moon) <= 23.5;
  const inSky = p => ((p.x - 600) / 124) ** 2 + ((p.y - 86) / 52) ** 2 <= 1 && p.y >= 40
    && distance(p, moon) > 29 && (p.x < 679 || p.y < 95);
  const ease = t => 1 - (1-t) ** 3;
  const mix = (a,b,t) => ({x:a.x + (b.x-a.x)*t, y:a.y + (b.y-a.y)*t});
  const paths = [];
  const current = () => {
    const path = paths[paths.length - 1];
    return path && !path.closed ? path : null;
  };
  let hand = null, departing = null, frame = 0, visible = true;

  // Keep the landscape pixelated, with a finer grid for hairlines and movement.
  const background = document.createElement('canvas');
  const back = background.getContext('2d');
  if (!back) return;
  const w = canvas.width, h = canvas.height;
  background.width = w;
  background.height = h;
  back.drawImage(canvas, 0, 0);
  canvas.width = w*2;
  canvas.height = h*2;
  g.setTransform(2, 0, 0, 2, 0, 0);
  g.imageSmoothingEnabled = false;
  g.drawImage(background, 0, 0);

  function halo({x,y}, r, strength) {
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, 'rgba(255,215,132,' + strength + ')');
    grad.addColorStop(.38, 'rgba(255,188,93,' + strength * .38 + ')');
    grad.addColorStop(1, 'rgba(255,165,80,0)');
    g.fillStyle = grad;
    g.fillRect(x-r, y-r, r*2, r*2);
  }

  function glint(p, r, color) {
    const {x,y} = p;
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(x, y-r*1.35);
    g.quadraticCurveTo(x+.13*r, y-.14*r, x+r, y);
    g.quadraticCurveTo(x+.13*r, y+.14*r, x, y+r*1.35);
    g.quadraticCurveTo(x-.13*r, y+.14*r, x-r, y);
    g.quadraticCurveTo(x-.13*r, y-.14*r, x, y-r*1.35);
    g.fill();
    g.fillRect(x-.54, y-.54, 1.08, 1.08);
  }

  // A sparse, fixed scattering. These points never blink or follow the mouse.
  let seed = 1342;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  for (let i=0; i<170; i++) {
    const x = 440 + random()*320, y = 19 + random()*125;
    const alpha = Math.min(1, (x-438)/62, (y-18)/35, (144-y)/60);
    if (distance({x,y}, moon) < 40 || (x>675 && y>86) || (x<540 && y>102)) continue;
    const size = .48 + random()*.55;
    g.globalAlpha = alpha * (.22 + random()*.65);
    g.fillStyle = i%3 ? '#c1cbff' : '#ffe4ad';
    g.fillRect(x, y, size, size);
  }
  g.globalAlpha = 1;
  const guides = [[506,77,1.6],[542,56,2.4],[573,99,1.8],[604,72,2.1],
                  [646,49,1.5],[665,88,2.6],[702,69,1.35]];

  // Let drawn stars take the place of nearby guides instead of doubling up.
  function drawGuides() {
    for (const [x,y,r] of guides) {
      const hit = nearest({x,y,radius:14});
      if (hit) g.globalAlpha = Math.max(0, (distance(hit.point, {x,y}) - 6) / 8);
      halo({x,y}, r*3.1, .2);
      glint({x,y}, r, r>2 ? '#ffe4a8' : '#ece5df');
      g.globalAlpha = 1;
    }
  }

  // Restore only the part that can change, including the moon and the glows.
  const patch = { x:452, y:2, w:296, h:195 };
  background.width = patch.w*2;
  background.height = patch.h*2;
  back.drawImage(canvas, -patch.x*2, -patch.y*2);
  drawGuides();

  function queue() {
    if (!frame && visible && !document.hidden) frame = requestAnimationFrame(paint);
  }
  function progress(now, start, duration) {
    if (motion.matches || start == null) return 1;
    const t = (now - start) / duration;
    if (t < 1) queue();
    return Math.max(0, Math.min(1, t));
  }

  function thread(a, b, t, alpha=1) {
    if (t <= 0) return;
    const end = mix(a,b,ease(t));
    const bend = Math.min(6, distance(a,b)*.12) * (1-t);
    g.beginPath();
    g.moveTo(a.x, a.y);
    g.quadraticCurveTo((a.x+end.x)/2, (a.y+end.y)/2 + bend, end.x, end.y);
    g.lineWidth = .73;
    g.strokeStyle = 'rgba(255,224,170,' + (.67 * alpha) + ')';
    g.stroke();
    if (t < 1 && t > .04) halo(end, 3.8, .38);
  }

  // A single bead of light travels around a loop when its ends meet.
  function trace(points, t) {
    const edges = points.map((a,i) => distance(a, points[(i+1) % points.length]));
    let left = t * edges.reduce((a,b) => a+b, 0);
    for (let i=0; i<points.length; i++) {
      if (left <= edges[i]) {
        const pos = mix(points[i], points[(i+1)%points.length], left/(edges[i] || 1));
        halo(pos, 9, .45);
        glint(pos, 2.7, '#fffbe3');
        break;
      }
      left -= edges[i];
    }
  }

  function paint(now) {
    frame = 0;
    g.drawImage(background, patch.x, patch.y, patch.w, patch.h);
    drawGuides();
    if (departing) {
      const t = progress(now, departing.start, 970);
      for (const [i,point] of departing.stars.entries()) {
        const f = Math.max(0, (t - (i%7)*.023) / (1 - (i%7)*.023));
        const p = mix(point, moon, f*f*(3-2*f));
        p.y -= 16*Math.sin(f*Math.PI);
        g.globalAlpha = 1-f*f;
        halo(p, 8, .26);
        glint(p, 2.6*(1-f), '#fff3bb');
      }
      g.globalAlpha = 1;
      if (t === 1) departing = null;
    }
    for (const path of paths) {
      const pts = path.points;
      for (let i=1; i<pts.length; i++) {
        thread(pts[i-1], pts[i], progress(now, pts[i].born, 305));
      }
      if (path.closed) {
        thread(pts[pts.length-1], pts[0], progress(now, path.closed, 280));
        const t = progress(now, path.closed + 180, 1220);
        if (t > 0 && t < 1) trace(pts, t);
      }
      if (hand?.last && path === current() && hand.moved) {
        thread(pts[pts.length-1], hand.tip, 1, .68);
        halo(hand.tip, 6, .32);
        glint(hand.tip, 1.8, '#fff5ce');
      }
      for (const [i,p] of pts.entries()) {
        const t = progress(now, p.born, 490);
        const bloom = (1-t)**2 + .45*Math.sin(Math.PI*t);
        const held = hand?.point === p && (hand.moved || !hand.touch);
        const r = (i === 0 ? 3.75 : 2.85) + bloom*1.6 + (held ? 1 : 0);
        halo(p, 9 + 6*bloom + (held ? 4 : 0), .32 + .26*bloom);
        glint(p, r, '#ffdc89');
        glint(p, r*.64, '#fffae4');
      }
    }
  }

  function position(e) {
    const rect = canvas.getBoundingClientRect();
    const scale = w/rect.width;
    return {
      x:(e.clientX-rect.left)*scale, y:(e.clientY-rect.top)*h/rect.height,
      radius:e.pointerType === 'touch' ? Math.min(15, 17*scale) : Math.max(5, 10*scale)
    };
  }
  function nearest(p) {
    let hit = null, best = p.radius;
    for (const path of paths) {
      for (const point of path.points) {
        const d = distance(p, point);
        if (d < best) {
          best = d;
          hit = {path, point};
        }
      }
    }
    return hit;
  }
  function pin(p) {
    const point = {x:p.x, y:p.y, born:performance.now()};
    if (!current()) paths.push({points:[]});
    current().points.push(point);
    return point;
  }
  const total = () => paths.reduce((sum,path) => sum + path.points.length, 0);
  function close(path) {
    path.closed = performance.now();
  }
  function down(e) {
    if (hand || !e.isPrimary || e.button !== 0 || e.target.closest('a,button,.intro')) return;
    const p = position(e);
    const moonTap = onMoon(p) && paths.length > 0;
    if (!inSky(p) && !moonTap) return;
    const hit = moonTap ? null : nearest(p);
    if (!moonTap && !hit && total() >= 48) return;
    hand = {
      id:e.pointerId, touch:e.pointerType === 'touch', start:p, tip:p, moved:false,
      moonTap, drawing:!hit && !moonTap,
      path:hit?.path, point:hit?.point, original:hit && {...hit.point},
      priorLength:current()?.points.length || 0
    };
    // Let the browser recognise a vertical scroll before lighting anything.
    if (hand.drawing && !hand.touch) hand.last = pin(p);
    hero.setPointerCapture?.(e.pointerId);
    if (e.pointerType === 'mouse') hero.style.cursor = hit ? 'grabbing' : 'pointer';
    if (!hand.touch) queue();
  }

  function move(e) {
    if (!e.isPrimary) return;
    if (!hand) {
      if (e.pointerType !== 'mouse') return;
      const p = position(e);
      let cursor = '';
      if (!e.target.closest('a,button,.intro')) {
        if (inSky(p)) cursor = nearest(p) ? 'grab' : 'pointer';
        else if (onMoon(p) && paths.length) cursor = 'pointer';
      }
      if (hero.style.cursor !== cursor) hero.style.cursor = cursor;
      return;
    }
    if (e.pointerId !== hand.id) return;
    const p = position(e);
    if (!hand.moved && distance(hand.start,p) < (hand.touch ? 5 : 2.5)) return;
    if (!hand.moved && hand.touch && e.type === 'pointermove' &&
        Math.abs(p.y-hand.start.y) > Math.abs(p.x-hand.start.x)) return;
    hand.moved = true;
    if (hand.moonTap || !inSky(p)) return;
    hand.tip = p;
    if (hand.drawing) {
      if (!hand.last) hand.last = pin(hand.start);
      // Sample by distance so a slow hand and a quick swipe lay the same trail.
      const spacing = 23;
      let gap = distance(hand.last, p);
      while (gap >= spacing && total() < 48) {
        const next = mix(hand.last, p, spacing/gap);
        if (!inSky(next) || nearest({...next,radius:10})) break;
        hand.last = pin(next);
        gap = distance(hand.last,p);
      }
    } else {
      const dest = {x: hand.original.x + p.x - hand.start.x, y: hand.original.y + p.y - hand.start.y};
      if (!inSky(dest)) return;
      hand.point.x = dest.x;
      hand.point.y = dest.y;
    }
    queue();
  }

  function up(e) {
    if (!hand || e.pointerId !== hand.id) return;
    move(e);
    const p = position(e);
    if (hand.moonTap) {
      if (!hand.moved && onMoon(p)) {
        if (!motion.matches) departing = {stars:paths.flatMap(path=>path.points), start:performance.now()};
        paths.length = 0;
      }
    } else if (hand.drawing && !hand.last) {
      if (!hand.moved) pin(hand.start);
    } else if (hand.drawing && hand.moved) {
      const path = current();
      const first = path.points[0];
      if (path.points.length >= 3 && distance(first,hand.tip) < 14) {
        close(path);
      } else if (distance(hand.tip,hand.last)>10 && !nearest({...hand.tip,radius:9}) && total()<48) {
        pin(hand.tip);
      }
    } else if (hand.point && hand.moved && hand.path === current()) {
      const pts = hand.path.points;
      if (pts.length >= 4 && (hand.point === pts[0] || hand.point === pts[pts.length-1])
          && distance(pts[0],pts[pts.length-1]) <= 11) {
        pts.splice(pts.indexOf(hand.point), 1);
        close(hand.path);
      }
    } else if (hand.point && !hand.moved) {
      const {path, point} = hand;
      if (path === current() && path.points.length >= 3 && point === path.points[0]) {
        close(path);
      } else if (path === current() && point === path.points[path.points.length-1]) {
        path.points.pop();
        if (!path.points.length) paths.pop();
      } else if (path.closed) {
        path.closed = performance.now() - 280;
      }
    }
    hand = null;
    hero.style.cursor = '';
    queue();
  }

  // A scroll or pinch can cancel a tentative mark. Keep earlier work intact.
  function cancel(e) {
    if (!hand || (e?.pointerId != null && hand.id !== e.pointerId)) return;
    if (hand.last) {
      if (hand.priorLength) current().points.length = hand.priorLength;
      else paths.pop();
    } else if (hand.point) Object.assign(hand.point, hand.original);
    hand = null;
    hero.style.cursor = '';
    queue();
  }
  function refresh() {
    cancel();
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    if (visible && !document.hidden) queue();
  }
  const opts = {passive:true};
  hero.addEventListener('pointerdown', down, opts);
  hero.addEventListener('pointermove', move, opts);
  hero.addEventListener('pointerup', up, opts);
  hero.addEventListener('pointercancel', cancel, opts);
  hero.addEventListener('lostpointercapture', cancel, opts);
  hero.addEventListener('pointerleave', () => { if (!hand) hero.style.cursor = ''; }, opts);
  window.addEventListener('blur', cancel);
  window.addEventListener('scroll', cancel, opts);
  document.addEventListener('visibilitychange', refresh);
  motion.addEventListener?.('change', refresh);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting === visible) return;
      visible = entry.isIntersecting;
      refresh();
    }).observe(hero);
  }
})();
