/*
 * A small patch of sky to the left of the crescent. Coordinates refer to
 * the panorama's original pixels, so the sky travels with the illustration.
 * The resting scene is a still image. No extra layer or hit target is needed.
 */
(() => {
  'use strict';
  const city = document.querySelector('[data-vilnius]');
  const hero = city?.closest('.hero');
  const g = city?.getContext('2d');
  if (!g || !hero) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const warm = '#ffe09c', cool = '#c2dcff', white = '#fff6dc';
  const clamp = t => Math.max(0, Math.min(1, t));
  const ease = t => t * t * (3 - 2 * t);
  const mix = (a, b, t) => a + (b - a) * t;
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const now = () => performance.now() / 1000;

  // A boat for Sitges, a cat for the little observer on the riverbank.
  const boat = {
    points: [[-25,8],[-15,17],[14,17],[24,8],[0,8],[0,-23],[-20,4],[0,4],[5,-16],[19,4],[5,4]],
    edges: [[0,1,2,3,4,0],[4,5,6,7],[8,9,10,8]]
  };
  const cat = {
    points: [[-19,-16],[-8,-9],[7,-9],[18,-17],[20,5],[14,13],[0,18],[-13,13],[-20,5],[-8,2],[8,2],[0,7]],
    edges: [[0,1,2,3,4,5,6,7,8,0]]
  };
  const plane = {
    points: [[-26,-4],[25,-16],[8,16],[-2,9],[-10,15],[-10,3]],
    edges: [[0,1,2,3,4,5,0],[5,1,3]]
  };
  const heart = {
    points: [[0,18],[-19,0],[-19,-10],[-12,-16],[-5,-14],[0,-8],[6,-14],[13,-16],[19,-10],[19,0]],
    edges: [[0,1,2,3,4,5,6,7,8,9,0]]
  };
  const groups = [
    {x:563, y:92, color:warm, drawings:[boat,plane], count:0},
    {x:638, y:77, color:cool, drawings:[cat,heart], count:0}
  ];
  let seed = 1207;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  function point(x,y,color,opacity,light=0) {
    x = Math.round(x);
    y = Math.round(y);
    g.fillStyle = color;
    if (light > .02) {
      g.globalAlpha = clamp(opacity * light * .14);
      g.fillRect(x-2,y-2,5,5);
      g.globalAlpha = clamp(opacity * light * .74);
      g.fillRect(x-1,y,3,1);
      g.fillRect(x,y-1,1,3);
    }
    g.globalAlpha = clamp(opacity);
    g.fillRect(x,y,1,1);
  }

  // The sparse background never drifts behind text, controls or buildings.
  g.save();
  for (let i=0; i<92; i++) {
    const x = 611 + (random()-.5)*327;
    const y = 93 + (random()-.5)*134;
    const fade = 1 - ((x-611)/163)**2 - ((y-93)/67)**2;
    if (fade<.03 || Math.hypot(x-694,y-83)<22 || (x>638 && y>129)) continue;
    point(x,y,i%3 ? white : cool,(.2+random()*.65)*Math.sqrt(fade));
  }
  g.restore();

  // Save just the pixels used for drawing. All other pixels remain untouched.
  const backdrop = g.getImageData(490,30,242,111);
  for (const group of groups) {
    group.dots = Array.from({length:12}, (_,i) => {
      const angle = i*2.4 + random()*.55;
      const r = i ? 9+Math.sqrt(i)*8 : 0;
      return {x:group.x + Math.cos(angle)*r, y:group.y + Math.sin(angle)*r*.77,
        brightness:i ? .33+random()*.42 : .97};
    });
  }

  let focus=null, held=null, planet=null, frame=0, timer=0, visible=true;
  const active = s => !!s.drawing;

  function line(a,b,color,alpha,progress=1) {
    g.beginPath();
    g.moveTo(a.x+.5,a.y+.5);
    g.lineTo(mix(a.x,b.x,progress)+.5,mix(a.y,b.y,progress)+.5);
    g.lineWidth=.65;
    g.strokeStyle=color;
    g.globalAlpha=clamp(alpha);
    g.stroke();
  }

  // Pull the actual stars into place, then trace the outline one edge at a time.
  function drawGroup(s,t,rest) {
    const age = reduced.matches ? 2 : t-s.born;
    const shape = s.drawing;
    const weight = shape ? ease(clamp(age/.56))*ease(clamp((7-age)/1.5)) : 0;
    const anchor = held?.dragging && held.group===s ? held.current : s;
    const hover = !shape && !focus?.done && focus?.group===s ? clamp((t-focus.start)/.24) : 0;
    const nodes = s.dots.map((star,i) => {
      const target = shape?.points[i];
      if (target) return {
        x:mix(star.x,anchor.x + target[0],weight),
        y:mix(star.y,anchor.y + target[1],weight)
      };
      if (!hover) return star;
      const pull=.2*hover*clamp(1-distance(star,focus.p)/35);
      return {x:mix(star.x,focus.p.x,pull),y:mix(star.y,focus.p.y,pull)};
    });
    if (shape) {
      const edges=shape.edges.flatMap(path=>path.slice(1).map((b,i)=>[path[i],b]));
      const trace=clamp((age-.29)/.74)*edges.length;
      for(let i=0; i<trace; i++) {
        const [from,to]=edges[i], progress=clamp(trace-i);
        const a=nodes[from], b=nodes[to];
        line(a,b,s.color,.84*weight*rest,progress);
        if (progress<1) point(mix(a.x,b.x,progress),mix(a.y,b.y,progress),white,rest,.68);
      }
    }
    nodes.forEach((p,i)=>{
      const part = shape?.points[i];
      const opacity=mix(s.dots[i].brightness,part ? .98 : .13,weight);
      const shine=i===0 ? .58+.34*hover : (i%4===1 && part ? weight*.52 : 0);
      point(p.x,p.y,s.color,opacity*rest,shine);
    });
  }

  function drawPlanet(t) {
    const age = reduced.matches ? 1 : t-planet.born;
    const join = ease(clamp(age/.55));
    const opacity = ease(clamp((7-age)/1.55));
    const ring = opacity * ease(clamp((age-.32)/.48));
    const dots = planet.origins.map((p,i) => {
      const a=i/planet.origins.length*Math.PI*2;
      return {x:mix(p.x,601+Math.cos(a)*14,join),y:mix(p.y,85+Math.sin(a)*14,join)};
    });
    g.beginPath();
    g.ellipse(601,85,27,6,-.38,0,Math.PI*2);
    g.strokeStyle=warm;
    g.globalAlpha=ring*.9;
    g.lineWidth=.8;
    g.stroke();
    dots.forEach((p,i)=>{
      line(p,dots[(i+1)%dots.length],warm,ring*.75);
      point(p.x,p.y,i%2 ? white : warm,opacity,i%5===0 ? .55 : 0);
    });
    const x=Math.cos(age*2.3)*27, y=Math.sin(age*2.3)*6;
    point(601+x*.929+y*.371,85-x*.371+y*.929,cool,ring,1);
    return 1-opacity*.82;
  }

  function draw(t) {
    g.putImageData(backdrop,490,30);
    g.save();
    const rest = planet ? drawPlanet(t) : 1;
    groups.forEach(s=>drawGroup(s,t,rest));
    g.restore();
  }

  function reveal(group,t) {
    if (planet || active(group)) return;
    group.drawing=group.drawings[group.count++ % group.drawings.length];
    group.born=t;
  }

  function unite(t) {
    const origins=[];
    for(const s of groups) {
      const anchor=held?.dragging && s===held.group ? held.current : s;
      for(const [x,y] of s.drawing.points) origins.push({x:anchor.x+x,y:anchor.y+y});
      s.drawing=null;
    }
    planet={born:t,origins};
    focus=null;
  }

  function render() {
    frame=0;
    const t=now();
    if (!reduced.matches) {
      if (planet && t-planet.born>=7) planet=null;
      for (const s of groups) {
        if (active(s) && t-s.born>=7 && held?.group!==s) s.drawing=null;
      }
      if (focus && !focus.done && !held && t-focus.start>.4) reveal(focus.group,t);
      if (focus && active(focus.group)) focus.done=true;
    }
    draw(t);
    if (reduced.matches) return;
    const ages=groups.filter(active).map(s=>t-s.born);
    // Let the browser sleep between the last traced edge and the fade.
    if (planet || (focus && !focus.done) || ages.some(a=>a<1.04 || a>=5.5)) schedule();
    else if (ages.length) timer=setTimeout(schedule,(5.5-Math.max(...ages))*1000+1);
  }
  function schedule() {
    clearTimeout(timer);
    if (frame || !visible || document.hidden) return;
    frame=requestAnimationFrame(render);
  }

  // One soft-edged area of the artwork, independent of viewport and page zoom.
  function position(e) {
    if (!e.isPrimary || e.target.closest('a,button,.intro,.location')) return null;
    const rect=city.getBoundingClientRect();
    const x=(e.clientX-rect.left)*city.width/rect.width;
    const y=(e.clientY-rect.top)*city.height/rect.height;
    return ((x-611)/109)**2 + ((y-85)/44)**2 <= 1 ? {x,y} : null;
  }
  function nearest(p) {
    return distance(groups[0],p)<distance(groups[1],p) ? groups[0] : groups[1];
  }
  function resetPointer() {
    if (!focus && !held) return;
    held=focus=null;
    schedule();
  }
  function move(e) {
    if (!e.isPrimary || (!held && (reduced.matches || e.pointerType==='touch' || e.buttons))) return;
    const p=position(e);
    if (!p) { resetPointer(); return; }
    if (planet) return;
    if (held) {
      const d=distance(held.start,p);
      if (e.pointerType==='touch' && Math.abs(held.start.y-p.y)>7 && !held.dragging) {
        resetPointer();
        return;
      }
      if (!reduced.matches && d>5 && active(held.group) && groups.every(active)) {
        held.dragging=true;
        held.current={x:Math.min(651,Math.max(545,p.x)),y:Math.min(104,Math.max(66,p.y))};
        held.group.born=now()-1;
      }
      schedule();
      return;
    }
    const group=nearest(p);
    if (distance(p,group)>41) { resetPointer(); return; }
    if (focus?.group!==group) focus={group,start:now(),origin:p};
    focus.p=p;
    if (!active(group) && distance(focus.origin,p)>17 && now()-focus.start>.1) reveal(group,now());
    schedule();
  }
  function down(e) {
    if (e.button!==0) return;
    const p=position(e);
    if (!p) return;
    held={group:nearest(p),start:p};
    focus=null;
  }
  function up(e) {
    if (!held || !e.isPrimary) return;
    const p=position(e);
    if (!p) { resetPointer(); return; }
    const t=now();
    const tap=distance(held.start,p)<9;
    if (held.dragging) {
      if (groups.every(active) && nearest(p)!==held.group) unite(t);
    } else if (tap) {
      if (planet) planet=null;
      else if (groups.every(active)) unite(t);
      else reveal(active(held.group) ? groups.find(s=>!active(s)) : held.group,t);
    }
    resetPointer();
  }

  function reset() {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    frame=0;
    focus=held=planet=null;
    groups.forEach(s=>{s.drawing=null;});
    draw(now());
  }

  const opts={passive:true};
  hero.addEventListener('pointermove',move,opts);
  hero.addEventListener('pointerdown',down,opts);
  hero.addEventListener('pointerup',up,opts);
  hero.addEventListener('pointerleave',resetPointer,opts);
  hero.addEventListener('pointercancel',resetPointer,opts);
  window.addEventListener('blur',resetPointer);
  window.addEventListener('scroll',resetPointer,opts);
  document.addEventListener('visibilitychange',reset);
  reduced.addEventListener('change',reset);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      if (!visible) reset();
    }).observe(hero);
  }
  draw(now());
})();
