/*
 * The night sky over Vilnius. Distances are CSS pixels, time is in seconds.
 * The canvases are transparent to input. No document-wide gesture handlers,
 * pointer capture, or scroll cancellation.
 */
(() => {
  'use strict';
  const sky = document.querySelector('[data-sky]');
  const land = document.querySelector('[data-vilnius]');
  const hero = sky && sky.closest('.hero');
  const ctx = sky && sky.getContext('2d');
  if (!ctx || !hero || !land) return;

  const intro = hero.querySelector('.intro');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width: 48rem)');
  const tau = 2 * Math.PI;
  const rand = (a,b) => a + Math.random()*(b-a);
  const clamp = (x,lo=0,hi=1) => Math.min(hi,Math.max(lo,x));
  const dist = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
  const lerp = (a,b,t) => a+(b-a)*t;
  const gold = '#ffda80', milk = '#fff5ce', blue = '#a4ceff', coral = '#ffadad';
  // Paths double back only where a figure has an interior fold or a face.
  const patterns = [
    { // Paper plane
      points:[[-61,-8],[60,-37],[19,41],[-4,19],[-21,32],[-22,6],[-8,13]],
      path:[0,1,2,3,4,5,0,5,1,6,3], color:gold
    },
    { // Cat
      points:[[-42,-2],[-39,-38],[-16,-20],[14,-20],[39,-38],[43,4],[32,26],[0,38],[-32,26],[-18,4],[17,4],[0,14]],
      path:[0,1,2,3,4,5,6,7,8,0], color:blue
    },
    { // Heart
      points:[[0,43],[-45,0],[-45,-23],[-28,-36],[-11,-32],[0,-19],[13,-32],[29,-36],[45,-23],[45,-1]],
      path:[0,1,2,3,4,5,6,7,8,9,0], color:coral
    },
    { // Sword
      points:[[41,-41],[34,-15],[-9,19],[-1,28],[-9,34],[-18,25],[-35,42],[-41,36],[-25,19],[-34,10],[-27,2],[-18,11],[15,-35]],
      path:[0,1,2,3,4,5,6,7,8,9,10,11,12,0], color:milk
    }
  ];
  const dipper = {
    points:[[-93,-33],[-55,-35],[-28,-14],[4,-9],[65,-27],[59,18],[17,26]],
    path:[0,1,2,3,4,5,6,3], color:milk
  };
  // Two overlapping constellations condense into a ringed planet.
  const planet = {
    points:Array.from({length:12},(_,i)=>[Math.cos(tau*i/12)*30,Math.sin(tau*i/12)*30]),
    path:[0,1,2,3,4,5,6,7,8,9,10,11,0], color:gold
  };

  let W=1, H=1, scale=1, moon, cat, field, copy, horizon;
  let time=0, frame=0, last=0, visible=true, nextMeteor=2.8, shapeIndex=0;
  let stars=[], forms=[], gathered=[], trail=[], sparks=[], meteors=[];
  let pointer=null, held=null, movedAt=0, walked=0;
  const glows = new Map();

  // Cache a soft disk for each colour instead of blurring every speck.
  function halo(x,y,r,color,alpha) {
    if (!glows.has(color)) {
      const sprite=document.createElement('canvas');
      sprite.width=sprite.height=64;
      const pen=sprite.getContext('2d');
      const gradient=pen.createRadialGradient(32,32,0,32,32,32);
      for(const [t,a] of [[0,'ff'],[.16,'94'],[.42,'34'],[1,'00']])
        gradient.addColorStop(t,color+a);
      pen.fillStyle=gradient;
      pen.fillRect(0,0,64,64);
      glows.set(color,sprite);
    }
    ctx.globalAlpha=clamp(alpha);
    ctx.drawImage(glows.get(color),x-r,y-r,2*r,2*r);
  }
  function star(x,y,r,c,a=1) {
    if (r>1.3) halo(x,y,r*6,c,a*.41);
    ctx.globalAlpha=clamp(a);
    ctx.fillStyle=c;
    if (r>2.2) {
      ctx.beginPath();
      ctx.moveTo(x,y-r*1.8);
      ctx.quadraticCurveTo(x+.24*r,y-.26*r,x+r*1.28,y);
      ctx.quadraticCurveTo(x+.24*r,y+.26*r,x,y+r*1.8);
      ctx.quadraticCurveTo(x-.24*r,y+.26*r,x-r*1.28,y);
      ctx.quadraticCurveTo(x-.24*r,y-.26*r,x,y-r*1.8);
      ctx.fill();
      ctx.fillStyle=milk;
      ctx.fillRect(x-.65,y-.65,1.3,1.3);
    } else {
      ctx.fillRect(Math.round(x)-r*.67,Math.round(y)-r*.67,r*1.34,r*1.34);
    }
  }
  function line(a,b,c,alpha,width=1) {
    ctx.beginPath();
    ctx.moveTo(a.x,a.y);
    ctx.lineTo(b.x,b.y);
    ctx.strokeStyle=c;
    ctx.lineWidth=width;
    ctx.globalAlpha=clamp(alpha);
    ctx.stroke();
  }
  function spark(p,c,count) {
    if(motion.matches) return;
    for(let i=0;i<count;i++){
      const a=rand(0,tau),speed=rand(24,153);
      sparks.push({x:p.x,y:p.y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,
        born:time, life:rand(.36,1.08), r:rand(.7,2.25), c});
    }
    if(sparks.length>130) sparks.splice(0,sparks.length-130);
  }
  function shoot(p,vx,vy,c=gold) {
    if(motion.matches) return;
    meteors.push({x:p.x,y:p.y,vx,vy,c,born:time,life:rand(.73,1.25)});
    if(meteors.length>12) meteors.shift();
  }
  function shower() {
    for(let i=0;i<7;i++)
      shoot({x:moon.x+rand(-W*.21,W*.14),y:field.top+rand(-100,35)},rand(-420,-175),rand(90,200),i%2?milk:blue);
    spark(moon,gold,28);
    nextMeteor=time+9;
  }
  function withinCopy(p) {
    return p.x>copy.left && p.x<copy.right && p.y>copy.top && p.y<copy.bottom;
  }
  function place(p,r) {
    return {
      x:clamp(p.x,field.left+r,W-r-9),
      y:clamp(p.y,field.top+r,field.bottom-r)
    };
  }
  function createForm(p,pattern,dots=[],quiet=false) {
    const target=place(p,52*scale);
    const start=dots.length ? dots : [p];
    const form={
      ...target,pattern,quiet,vx:0,vy:0,born:time-(quiet || motion.matches?2:0),
      start:pattern.points.map((_,i)=>({x:start[i%start.length].x-target.x,y:start[i%start.length].y-target.y}))
    };
    if(forms.length>=5) forms.shift();
    forms.push(form);
    if(!quiet) spark(p,pattern.color,15);
    return form;
  }
  function bloom(p) {
    const pattern=patterns[shapeIndex++%patterns.length];
    const form=createForm(p,pattern,gathered);
    gathered=[];
    walked=0;
    return form;
  }
  function dissolve(form,vx,vy) {
    forms=forms.filter(f=>f!==form);
    spark(form,form.pattern.color,23);
    shoot(form,vx,vy,form.pattern.color);
  }
  function merge(a,b) {
    const c={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
    forms=forms.filter(f=>f!==a && f!==b);
    const result=createForm(c,planet,[a,b]);
    spark(c,blue,32);
    if(held && (held.form===a || held.form===b)) { held.form=result; held.merged=true; }
    for(let i=0;i<4;i++) shoot(c,rand(-230,230),rand(-210,-100),i%2?blue:gold);
  }
  function scatter() {
    stars=[];
    const total=Math.min(340,Math.round(W*H/2900));
    for(let i=0;i<total;i++) {
      const x=rand(0,W), y=rand(0,horizon);
      const bright=i%14===0 && x>field.left && y>field.top;
      if(dist({x,y},moon)<moon.radius+13)continue;
      stars.push({x,y,homeX:x,homeY:y,vx:0,vy:0,r:bright?rand(2.4,4.7):rand(.57,1.65),
        phase:rand(0,tau),speed:rand(.45,1.76),fall:i%9===1 && y>field.top,
        c:i%7===0?gold:i%4===0?blue:milk});
    }
  }
  function layout() {
    const bounds=sky.getBoundingClientRect();
    const scene=land.getBoundingClientRect();
    const content=intro.getBoundingClientRect();
    const dpr=Math.min(devicePixelRatio||1,1.75);
    W=bounds.width;
    H=bounds.height;
    if(W<1 || H<1)return;
    sky.width=Math.round(W*dpr);
    sky.height=Math.round(H*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    const unit=scene.height/land.height;
    const project=(x,y)=>({x:scene.left-bounds.left+x*unit,y:scene.top-bounds.top+y*unit});
    moon={...project(694,83),radius:Math.max(23,unit*16)};
    cat=project(489,263);
    horizon=project(0,200).y;
    copy={left:content.left-bounds.left-10,right:content.right-bounds.left+10,
      top:content.top-bounds.top-14,bottom:content.bottom-bounds.top+13};
    field={left:narrow.matches?6:copy.right,top:narrow.matches?copy.bottom:hero.getBoundingClientRect().top-bounds.top+5,
      bottom:project(0,185).y};
    scale=clamp(Math.min(W/1080,(field.bottom-field.top)/185),.68,1.14);
    scatter();
    held=pointer=null;
    gathered=[]; sparks=[]; forms=[]; meteors=[]; trail=[]; walked=0;
    createForm(project(554,99),dipper,[],true);
    draw();
    schedule();
  }

  // Draw actual nearby lights into orbit. Each collected light leaves a
  // space in the sky until a fresh one drifts in from above.
  function collect(p) {
    let candidate, nearest=145;
    for(const s of stars) {
      if(s.hiddenUntil>time)continue;
      const d=dist(s,p);
      if(d<nearest) {nearest=d;candidate=s;}
    }
    if(!candidate)return;
    candidate.hiddenUntil=time+rand(2,4);
    gathered.push({x:candidate.x,y:candidate.y,vx:0,vy:0,c:candidate.c,phase:gathered.length*2.4});
    spark(candidate,candidate.c,3);
  }
  function drawField() {
    for(const s of stars) {
      if(s.hiddenUntil>time)continue;
      const t=s.phase+time*s.speed;
      const dim=withinCopy(s) ? .14 : (s.y<field.top && !narrow.matches ? .43 : 1);
      const fade=clamp((horizon-s.y)/65)*clamp((time-(s.hiddenUntil||-1))*2);
      const a=dim*fade*(.62+Math.sin(t)*.32);
      star(s.x,s.y,s.r*(.94+.14*Math.sin(t)),s.c,a);
    }
  }
  function drawForm(f) {
    const age=time-f.born, kind=f.pattern, quiet=f.quiet;
    const size=scale*(quiet ? .9 : 1);
    const fade=quiet ? .76 : clamp((15-age)/2.6);
    const rise=quiet?0:Math.sin(age*1.7)*3;
    const hover=pointer && dist(pointer,f)<70*scale;
    const light=hover?1:fade;
    const nodes=kind.points.map(([x,y],i)=>{
      const t=clamp((age-i*.015)/.59);
      const ease=t===1?1:1-Math.pow(2,-7*t)*Math.cos(8*t);
      return {
        x:f.x+lerp(f.start[i].x,x*size,ease),
        y:f.y+rise+lerp(f.start[i].y,y*size,ease)
      };
    });
    const trace=clamp((age-.17)/.84);
    if(kind===planet) {
      halo(f.x,f.y+rise,81*size,gold,.46*fade);
      ctx.save();
      ctx.translate(f.x,f.y+rise);
      ctx.rotate(-.43);
      ctx.globalAlpha=fade*trace;
      ctx.strokeStyle=gold;
      ctx.lineWidth=1.3;
      ctx.beginPath();
      ctx.ellipse(0,0,55*size,12*size,0,0,tau);
      ctx.stroke();
      star(Math.cos(age*2.2)*55*size,Math.sin(age*2.2)*12*size,4,milk,fade);
      ctx.restore();
    }
    for(let i=1;i<kind.path.length;i++){
      const a=nodes[kind.path[i-1]],b=nodes[kind.path[i]];
      const t=clamp(trace*(kind.path.length-1)-i+1);
      if(t<=0)break;
      const end={x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t)};
      line(a,end,kind.color,light*(hover ? .85 : quiet ? .48 : .73),quiet?1:1.35);
      if(t<1)star(end.x,end.y,3.8,milk,light);
    }
    nodes.forEach((v,i)=>{
      const flash=.5+.5*Math.sin(time*2.3+i*1.73);
      const r=(i%3===0?3.7:1.86)+.47*flash+(hover?1:0);
      star(v.x,v.y,r,kind.color,light*(.8+.2*flash));
    });
    if(!quiet && age<.64){
      ctx.beginPath();ctx.arc(f.x,f.y,age*117,0,tau);
      ctx.strokeStyle=kind.color;ctx.globalAlpha=(1-age/.64)*.47;ctx.stroke();
    }
  }
  function draw() {
    ctx.clearRect(0,0,W,H);
    drawField();
    forms.forEach(drawForm);
    for(const m of meteors) {
      const age=(time-m.born)/m.life;
      const a=clamp(Math.sin(age*Math.PI)*1.5);
      const start={x:m.x-m.vx*.24,y:m.y-m.vy*.24};
      const tail=ctx.createLinearGradient(start.x,start.y,m.x,m.y);
      tail.addColorStop(0,m.c+'00');tail.addColorStop(1,m.c);
      line(start,m,tail,a,.95);
      star(m.x,m.y,2.9,m.c,a);
    }
    for(let i=1;i<trail.length;i++){
      const a=clamp(1-(time-trail[i].born)/.34);
      line(trail[i-1],trail[i],gold,a*.4,a*1.65);
    }
    gathered.forEach((s,i)=>{
      if(i)line(gathered[i-1],s,gold,.22);
      star(s.x,s.y,2.9,s.c);
    });
    if(pointer && gathered.length) {
      halo(pointer.x,pointer.y,12+gathered.length*2.2,gold,.44);
      star(pointer.x,pointer.y,1.4+gathered.length*.36,milk);
    }
    for(const s of sparks){
      const a=clamp(1-(time-s.born)/s.life);
      star(s.x,s.y,s.r*Math.sqrt(a),s.c,a);
    }
    ctx.globalAlpha=1;
  }
  function approach(s,x,y,dt,k,drag) {
    const damping=Math.exp(-dt*drag);
    s.vx=(s.vx+(x-s.x)*k*dt)*damping;
    s.vy=(s.vy+(y-s.y)*k*dt)*damping;
    s.x+=s.vx*dt; s.y+=s.vy*dt;
  }
  function update(dt) {
    if(time>=nextMeteor) {
      shoot({x:rand(field.left+90,W),y:rand(field.top,field.bottom-85)},-250,92,milk);
      nextMeteor=time+rand(5.5,11);
    }
    for(const s of stars) {
      if(s.fall) {
        s.homeY+=dt*6;
        if(s.homeY>=horizon) {s.homeY=s.y=field.top; s.x=s.homeX=rand(0,W);}
      }
      const t=s.phase+time*.63;
      let x=s.homeX+Math.cos(t)*3, y=s.homeY+Math.sin(t)*3;
      if(pointer && !held?.form) {
        const pull=clamp(1-Math.hypot(pointer.x-x,pointer.y-y)/112);
        x+=pull*.6*(pointer.x-x);
        y+=pull*.6*(pointer.y-y);
      }
      approach(s,x,y,dt,71,11);
    }
    if(pointer) {
      gathered.forEach((s,i)=>{
        const orbit=9+i*1.6;
        const a=s.phase+time*3.1;
        approach(s,pointer.x+Math.cos(a)*orbit,pointer.y+Math.sin(a)*orbit,dt,540,27);
      });
      if(!held && time-movedAt>.32 && gathered.length>=3) bloom(pointer);
      if(!held && time-movedAt>1.3) {gathered=[];walked=0;pointer=null;}
    }
    forms=forms.filter(f=>f.quiet || time-f.born<15 || held?.form===f);
    for(const f of forms) {
      if(held?.form===f) {
        const p=place(pointer,39*scale);
        approach(f,p.x,p.y,dt,590,26);
        f.born=Math.max(time-4,f.born);
      }
      for(const other of forms) {
        if(f===other || dist(f,other)>65*scale)continue;
        if(time-f.born<.58 || time-other.born<.58)continue;
        merge(f,other);
        return;
      }
    }
    meteors=meteors.filter(m=>time-m.born<m.life);
    for(const m of meteors) {
      m.x+=dt*m.vx; m.y+=dt*m.vy;
      if(Math.random()<dt*17) spark(m,m.c,1);
    }
    sparks=sparks.filter(s=>time-s.born<s.life);
    for(const s of sparks){
      s.x+=s.vx*dt; s.y+=s.vy*dt;
      s.vx*=Math.exp(-dt*2); s.vy=s.vy*Math.exp(-dt*2)+dt*47;
    }
    trail=trail.filter(t=>time-t.born<.34);
  }
  function schedule() {
    if(frame || motion.matches || !visible || document.hidden)return;
    frame=requestAnimationFrame(loop);
  }
  function loop(now) {
    frame=0;
    const elapsed=now-last;
    if(!last || elapsed>=(pointer || sparks.length || meteors.length?12:40)) {
      const dt=last?Math.min(elapsed/1000,.04):.016;
      time+=dt; last=now;
      update(dt);
      draw();
    }
    schedule();
  }
  function pause() {
    cancelAnimationFrame(frame);
    frame=last=0;
    resetGesture();
    schedule();
  }
  function resetGesture() {
    held=pointer=null;
    gathered=[]; walked=0;
    trail=[];
  }
  function position(e) {
    const rect=sky.getBoundingClientRect();
    return {x:e.clientX-rect.left,y:e.clientY-rect.top};
  }
  function valid(e,p) {
    return e.isPrimary && !e.target.closest('a,button') && !withinCopy(p) && p.y>field.top-12;
  }
  function near(p) {
    return [...forms].reverse().find(f=>dist(f,p)<64*scale);
  }
  function move(e) {
    if(motion.matches || !e.isPrimary || (e.pointerType==='touch' && !held))return;
    const p=position(e);
    if(!held && (!valid(e,p) || e.buttons)) {leave();return;}
    const d=pointer?dist(pointer,p):0;
    if(d>.5 && pointer) {
      const dt=Math.max(.014,(e.timeStamp-pointer.stamp)/1000);
      if(held){
        held.vx=lerp(held.vx,(p.x-pointer.x)/dt,.48);
        held.vy=lerp(held.vy,(p.y-pointer.y)/dt,.48);
        held.dragged+=d;
      }
      if(!held?.form) {
        walked+=Math.min(d,150);
        while(walked>=31 && gathered.length<9) {
          collect(p); walked-=31;
        }
      }
      if(d<155 && (gathered.length || held)) {
        trail.push({...p,born:time});
        if(trail.length>34)trail.shift();
      }
    }
    pointer={...p,stamp:e.timeStamp};
    movedAt=time;
  }
  function down(e) {
    const p=position(e);
    if(e.button!==0 || !valid(e,p))return;
    pointer={...p,stamp:e.timeStamp};
    movedAt=time;
    held={form:near(p),vx:0,vy:0,dragged:0,onMoon:dist(p,moon)<=moon.radius+7,onCat:dist(p,cat)<21};
    if(held.form) gathered=[];
    else if(!motion.matches) for(let i=0;i<4;i++)collect(p);
  }
  function release(e) {
    if(!held || !e.isPrimary)return;
    const p=position(e);
    const {form,vx,vy,dragged,onMoon}=held;
    const flick=dragged>24 && Math.hypot(vx,vy)>290 && e.timeStamp-pointer.stamp<105;
    if(held.onCat && dragged<15) {
      createForm({x:cat.x,y:field.bottom-64*scale},patterns[1],[cat]);
      spark(cat,gold,13);
    } else if(!motion.matches && onMoon && dragged<15) shower();
    else if(form) {
      const target=nearOther(form,p);
      if(target && dragged>14) merge(form,target);
      else if(flick && !held.merged) dissolve(form,clamp(vx,-720,720),clamp(vy,-540,540));
      else if(dragged<10 && !held.merged) dissolve(form,p.x>W*.68?-400:400,-155);
      else {Object.assign(form,place(p,40*scale)); form.vx=form.vy=0;}
    } else {
      bloom(p);
      if(flick)shoot(p,clamp(vx,-630,630),clamp(vy,-420,420));
    }
    resetGesture();
    draw();
  }
  function nearOther(form,p) {
    return forms.find(f=>f!==form && dist(f,p)<72*scale);
  }
  function leave() {
    if(pointer && !held?.form && gathered.length>=3)bloom(pointer);
    resetGesture();
  }
  const opts={passive:true};
  hero.addEventListener('pointermove',move,opts);
  hero.addEventListener('pointerdown',down,opts);
  hero.addEventListener('pointerup',release,opts);
  hero.addEventListener('pointerleave',leave,opts);
  hero.addEventListener('pointercancel',resetGesture,opts);
  window.addEventListener('blur',resetGesture);
  document.addEventListener('visibilitychange',pause);
  motion.addEventListener('change',()=>{pause();layout();});
  if('IntersectionObserver' in window) {
    new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;pause();}).observe(hero);
  }
  if('ResizeObserver' in window) {
    const resize=new ResizeObserver(layout);
    [sky,land,intro].forEach(el=>resize.observe(el));
  } else window.addEventListener('resize',layout);
  layout();
})();
