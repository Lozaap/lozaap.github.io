/*
 * Lumen Field — an optional firefly physics playground.
 * Pointer capture stays inside the canvas. No libraries, surveillance, or
 * page-wide handlers. The animation stops when the field is closed or hidden.
 */
(function () {
  'use strict';
  const root=document.querySelector('[data-lumen]');
  const toggle=document.querySelector('[data-lumen-toggle]');
  if(!root||!toggle)return;
  const canvas=root.querySelector('[data-lumen-canvas]');
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx)return;
  const close=root.querySelector('[data-lumen-close]'), reset=root.querySelector('[data-lumen-reset]');
  const gather=root.querySelector('[data-lumen-gather]'), merge=root.querySelector('[data-lumen-merge]');
  const status=root.querySelector('[data-lumen-status]'), stats=root.querySelector('[data-lumen-stats]');
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  const rand=(a,b)=>a+Math.random()*(b-a);
  const TAU=Math.PI*2;
  const colours=['#a6efb8','#d1f6b6','#80e6c6','#a2d4f0'];
  let W=1,H=1,dpr=1,active=false,visible=true,frame=0,last=0;
  let motes=[],orbs=[],bursts=[],captured=0,total=0,nextId=0,drag=null,clock=0,refill=0;
  const MAX_MOTES=42,MAX_ORBS=12, MAX_BURSTS=8;
  const radius=o=>12+Math.min(16,Math.sqrt(o.mass)*3);
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

  function announce(s){status.textContent=s;}
  function counters(){
    const n=orbs.filter(o=>o.rank>1).length;
    stats.innerHTML='<span><b>'+orbs.length+'</b> '+(orbs.length===1?'orb':'orbs')+'</span><span><b>'+n+'</b> '+(n===1?'constellation':'constellations')+'</span><span><b>'+total+'</b> '+(total===1?'light':'lights')+' gathered</span>';
    root.dataset.orbs=String(orbs.length);
    root.dataset.constellations=String(n);
    root.dataset.collected=String(total);
    merge.disabled=orbs.length<2;
  }
  function newMote(x,y){
    return {x:x??rand(20,Math.max(21,W-20)),y:y??rand(30,Math.max(31,H-30)),
      vx:rand(-.36,.36),vy:rand(-.32,.32),r:rand(1.2,2.9),phase:rand(0,TAU),color:colours[Math.floor(rand(0,colours.length))]};
  }
  function seed(){
    motes=[];orbs=[];bursts=[];total=0;captured=0;drag=null;refill=0;clock=0;nextId=0;
    for(let i=0;i<MAX_MOTES;i++)motes.push(newMote());
    counters();announce('A quiet field, waiting for you.');draw();
  }
  function size(){
    if(!active)return;
    const rect=canvas.getBoundingClientRect();
    const nw=Math.max(1,rect.width),nh=Math.max(1,rect.height),oldW=W,oldH=H;
    dpr=Math.min(window.devicePixelRatio||1,2);
    W=nw;H=nh;canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    if(oldW>1&&oldH>1){
      for(const q of [...motes,...orbs,...bursts]){q.x=q.x*W/oldW;q.y=q.y*H/oldH;}
      for(const o of orbs)o.trail=[];
      draw();
    }else seed();
  }
  function start(){
    if(active)return;
    active=true;root.hidden=false;toggle.setAttribute('aria-expanded','true');
    toggle.lastChild.textContent=' Hide the lights';
    size();last=0;schedule();
    root.scrollIntoView({block:'start',behavior:motion.matches?'auto':'smooth'});
  }
  function stop(){
    if(!active)return;
    cancelDrag();active=false;root.hidden=true;toggle.setAttribute('aria-expanded','false');
    toggle.lastChild.textContent=' Catch the lights';
    cancelAnimationFrame(frame);frame=0;
    toggle.focus({preventScroll:true});
  }
  function schedule(){
    if(active&&visible&&!document.hidden&&!frame)frame=requestAnimationFrame(loop);
  }
  // Touch activation also handles browsers that suppress the synthetic click
  // immediately after a captured canvas gesture. The corresponding click is
  // ignored once, while keyboard and programmatic clicks stay available.
  function onActivate(button,fn){
    let touchedAt=-Infinity;
    button.addEventListener('pointerup',e=>{
      if(e.pointerType!=='touch'||button.disabled)return;
      const hit=document.elementFromPoint(e.clientX,e.clientY);
      if(!hit||!button.contains(hit))return;
      touchedAt=performance.now();e.preventDefault();fn(e);
    });
    button.addEventListener('click',e=>{
      if(e.detail>0&&performance.now()-touchedAt<650){e.preventDefault();return;}
      if(!button.disabled)fn(e);
    });
  }
  onActivate(toggle,()=>active?stop():start());
  onActivate(close,stop);
  onActivate(reset,()=>{cancelDrag();seed();announce('Field cleared. Begin again.');});
  document.addEventListener('visibilitychange',()=>{last=0;if(!document.hidden)schedule();else{cancelAnimationFrame(frame);frame=0;}});
  if('IntersectionObserver' in window)new IntersectionObserver(e=>{
    visible=e[0].isIntersecting;last=0;
    if(visible)schedule();else{cancelAnimationFrame(frame);frame=0;}
  },{rootMargin:'100px'}).observe(root);
  if('ResizeObserver' in window)new ResizeObserver(()=>{if(active)size();}).observe(canvas);
  else window.addEventListener('resize',size);
  if(motion.addEventListener)motion.addEventListener('change',()=>{if(motion.matches)for(const o of orbs){o.vx=0;o.vy=0;o.trail=[];}draw();});

  function putOrb(x,y,mass,vx=0,vy=0,rank=1){
    const o={id:++nextId,x:clamp(x,30,W-30),y:clamp(y,30,H-30),mass,rank,vx:motion.matches?0:clamp(vx,-13,13),vy:motion.matches?0:clamp(vy,-13,13),angle:rand(0,TAU),trail:[],cool:0};
    orbs.push(o);
    if(orbs.length>MAX_ORBS)mergePair(orbs[0],orbs[1]);
    return o;
  }
  function captureAt(x,y,range){
    for(let i=motes.length-1;i>=0;i--){
      const m=motes[i],d=Math.hypot(x-m.x,y-m.y);
      if(d<range){
        motes.splice(i,1);captured++;total++;
        if(!motion.matches)spark(x,y,1);
      }
    }
  }
  function spark(x,y,power){
    if(motion.matches)return;
    bursts.push({x,y,life:1,power});
    if(bursts.length>MAX_BURSTS)bursts.shift();
  }
  function mergePair(a,b){
    if(!a||!b||a===b)return null;
    const x=(a.x*a.mass+b.x*b.mass)/(a.mass+b.mass), y=(a.y*a.mass+b.y*b.mass)/(a.mass+b.mass);
    const vxa=(a.vx+b.vx)*.35,vya=(a.vy+b.vy)*.35;
    orbs=orbs.filter(o=>o!==a&&o!==b);
    const o=putOrb(x,y,a.mass+b.mass,vxa,vya,a.rank+b.rank);o.cool=18;
    spark(x,y,2.8);
    if(drag&&(drag.orb===a||drag.orb===b)){drag.orb=o;drag.offsetX=0;drag.offsetY=0;}
    counters();announce('Constellation formed! '+o.rank+' orbs, one luminous system.');
    return o;
  }
  onActivate(gather,()=>{
    if(!active)return;
    // Accessible equivalent: gather nearby motes into a stable orb.
    const clearance=m=>orbs.length?Math.min(...orbs.map(o=>distance(m,o))):1000;
    const far=motes.filter(m=>clearance(m)>65);
    const pool=far.length?far:motes;
    const target=pool.length?pool[Math.floor(rand(0,pool.length))]:newMote(W*.5,H*.5);
    const x=clamp(target.x,35,W-35),y=clamp(target.y,35,H-35);
    const nearest=motes.slice().sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y)).slice(0,6);
    if(!nearest.length){announce('Give the fireflies a moment to return.');return;}
    motes=motes.filter(m=>!nearest.includes(m));total+=nearest.length;
    putOrb(x,y,nearest.length);spark(x,y,2);counters();
    announce(nearest.length+' lights gathered into a new orb.');draw();
  });
  onActivate(merge,()=>{
    if(!active||orbs.length<2)return;
    mergePair(orbs[orbs.length-2],orbs[orbs.length-1]);draw();
  });
  function point(e){
    const rect=canvas.getBoundingClientRect();
    return {x:clamp(e.clientX-rect.left,0,W),y:clamp(e.clientY-rect.top,0,H)};
  }
  function closestOrb(p){
    return orbs.slice().reverse().find(o=>distance(o,p)<radius(o)+(o.rank>1?22:14));
  }
  canvas.addEventListener('pointerdown',e=>{
    if(!active||drag||(!e.isPrimary&&e.pointerType!=='touch')||(e.pointerType==='mouse'&&e.button!==0))return;
    e.preventDefault();canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);
    const p=point(e),orb=closestOrb(p);
    drag={id:e.pointerId,x:p.x,y:p.y,px:p.x,py:p.y,last:performance.now(),vx:0,vy:0,orb,offsetX:orb?orb.x-p.x:0,offsetY:orb?orb.y-p.y:0};
    if(orb){orb.vx=0;orb.vy=0;orb.trail=[];announce('Orb held. Drag, flick or collide.');}
    else{captured=0;captureAt(p.x,p.y,e.pointerType==='touch'?55:46);counters();announce('Gather the fireflies into a tiny sun.');}
    draw();
  });
  canvas.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    e.preventDefault();const p=point(e),now=performance.now(),dt=clamp(now-drag.last,8,50);
    const dx=p.x-drag.x,dy=p.y-drag.y;
    drag.vx=clamp(drag.vx*.28+(dx/dt*16)*.72,-15,15);drag.vy=clamp(drag.vy*.28+(dy/dt*16)*.72,-15,15);
    drag.px=drag.x;drag.py=drag.y;drag.x=p.x;drag.y=p.y;drag.last=now;
    if(drag.orb){
      drag.orb.x=clamp(p.x+drag.offsetX,15,W-15);drag.orb.y=clamp(p.y+drag.offsetY,15,H-15);
      const hit=orbs.find(o=>o!==drag.orb&&distance(o,drag.orb)<radius(o)+radius(drag.orb)+8);
      if(hit)mergePair(drag.orb,hit);
    }else{
      const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/22));
      for(let i=1;i<=n;i++)captureAt(drag.px+dx*i/n,drag.py+dy*i/n,e.pointerType==='touch'?56:46);
      counters();
    }
    draw();
  });
  function release(e){
    if(!drag||e.pointerId!==drag.id)return;
    const d=drag;drag=null;
    if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
    const stale=performance.now()-d.last>110;
    if(d.orb){
      d.orb.vx=motion.matches||stale?0:d.vx;d.orb.vy=motion.matches||stale?0:d.vy;
      announce(stale||Math.hypot(d.vx,d.vy)<1?'Orb released.':'Orb launched. Watch the light trail.');
    }else if(captured){
      const o=putOrb(d.x,d.y,captured,stale?0:d.vx*.33,stale?0:d.vy*.33);
      spark(o.x,o.y,1.8);announce(captured+' lights gathered into a new orb.');captured=0;
    }else announce('Sweep through a firefly to collect its light.');
    counters();draw();
  }
  function cancelDrag(){
    if(!drag)return;
    const id=drag.id;
    drag=null;
    captured=0;
    if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
  }
  canvas.addEventListener('pointerup',release);
  canvas.addEventListener('pointercancel',()=>{cancelDrag();draw();});
  canvas.addEventListener('lostpointercapture',()=>{if(drag){cancelDrag();draw();}});
  canvas.addEventListener('keydown',e=>{
    if(e.key==='Escape'){e.preventDefault();stop();}
    if(e.key===' '||e.key==='Enter'){e.preventDefault();gather.click();}
    if(e.key.toLowerCase()==='m'&&!merge.disabled){e.preventDefault();merge.click();}
  });

  function loop(now){
    frame=0;if(!active||!visible||document.hidden)return;
    const dt=last?clamp((now-last)/16.67,0.2,2):1;last=now;
    if(!motion.matches){
      clock+=dt;
      for(const m of motes){
        // Slow, irregular insect-like flight, not falling particles.
        m.x+=m.vx*dt+Math.sin(clock*.025+m.phase)*.24*dt;
        m.y+=m.vy*dt+Math.cos(clock*.018+m.phase)*.2*dt;
        if(m.x<13||m.x>W-13){m.vx*=-1;m.x=clamp(m.x,13,W-13);}
        if(m.y<24||m.y>H-24){m.vy*=-1;m.y=clamp(m.y,24,H-24);}
        if(drag&&!drag.orb){
          const dx=drag.x-m.x,dy=drag.y-m.y,d=Math.hypot(dx,dy);
          if(d<98&&d>1){m.x+=dx*.035*dt;m.y+=dy*.035*dt;}
        }
      }
      if(drag&&!drag.orb){
        const before=captured;captureAt(drag.x,drag.y,38);if(captured!==before)counters();
      }
      for(const o of orbs){
        o.angle+=.005*dt;
        if(o.cool>0)o.cool-=dt;
        if(drag&&drag.orb===o)continue;
        if(Math.hypot(o.vx,o.vy)>.18){
          if(o.trail.length>16)o.trail.shift();
          o.trail.push({x:o.x,y:o.y,life:1});
          o.x+=o.vx*dt;o.y+=o.vy*dt;
          const pad=radius(o)+8;
          if(o.x<pad||o.x>W-pad){o.x=clamp(o.x,pad,W-pad);o.vx*=-.72;}
          if(o.y<pad||o.y>H-pad){o.y=clamp(o.y,pad,H-pad);o.vy*=-.72;}
          o.vx*=Math.pow(.985,dt);o.vy*=Math.pow(.985,dt);
        }
        for(const t of o.trail)t.life-=.06*dt;
        o.trail=o.trail.filter(t=>t.life>0);
      }
      let hit=null;
      for(let i=0;i<orbs.length&&!hit;i++)for(let j=i+1;j<orbs.length&&!hit;j++){
        const a=orbs[i],b=orbs[j];
        if(a.cool>0||b.cool>0)continue;
        if(distance(a,b)<radius(a)+radius(b)*.78)hit=[a,b];
      }
      if(hit)mergePair(...hit);
      for(const b of bursts)b.life-=.055*dt;
      bursts=bursts.filter(b=>b.life>0);
    }
    refill+=dt;
    let changed=false;
    if(refill>9&&motes.length<MAX_MOTES){motes.push(newMote());refill=0;changed=true;}
    if(!motion.matches||changed)draw();schedule();
  }
  function glow(x,y,r,color,alpha=1){
    const g=ctx.createRadialGradient(x,y,0,x,y,r*3.3);
    const rgb=color.slice(1);
    g.addColorStop(0,'#'+rgb+'ee');g.addColorStop(.21,'#'+rgb+'90');g.addColorStop(1,'#'+rgb+'00');
    ctx.save();ctx.globalAlpha=clamp(alpha,0,1);ctx.fillStyle=g;ctx.fillRect(x-r*3.3,y-r*3.3,r*6.6,r*6.6);
    ctx.beginPath();ctx.arc(x,y,Math.max(1,r*.48),0,TAU);ctx.fillStyle='#edfff1';ctx.fill();ctx.restore();
  }
  function draw(){
    if(!active)return;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    const bg=ctx.createRadialGradient(W*.52,H*.48,5,W*.52,H*.48,Math.max(W,H)*.65);
    bg.addColorStop(0,'#132b1e');bg.addColorStop(.55,'#0c2015');bg.addColorStop(1,'#07130d');
    ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
    // Faint technical plotting grid; never competes with the actual light.
    ctx.strokeStyle='#8ccda90c';ctx.lineWidth=1;ctx.beginPath();
    for(let x=28;x<W;x+=32){ctx.moveTo(x,0);ctx.lineTo(x,H);}
    for(let y=28;y<H;y+=32){ctx.moveTo(0,y);ctx.lineTo(W,y);}
    ctx.stroke();
    for(const m of motes)glow(m.x,m.y,m.r,m.color,motion.matches?.8:.66+.25*Math.sin(clock*.06+m.phase));
    for(const o of orbs){
      const r=radius(o);
      for(let i=0;i<o.trail.length;i++){
        const t=o.trail[i];glow(t.x,t.y,2+i/6,'#a9f3c5',t.life*.35);
      }
      if(o.rank>1){
        const n=Math.min(8,3+o.rank),ring=Math.min(39,20+o.rank*4),points=[];
        for(let i=0;i<n;i++){
          const a=o.angle+i*TAU/n+Math.sin(i*2.7)*.18, rr=ring*(i%2?.76:1);
          points.push({x:o.x+Math.cos(a)*rr,y:o.y+Math.sin(a)*rr*.74});
        }
        ctx.save();ctx.strokeStyle='#a5efbc75';ctx.lineWidth=1.1;ctx.beginPath();
        points.forEach((p,i)=>{if(i===0)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);});ctx.closePath();
        for(const p of points){ctx.moveTo(o.x,o.y);ctx.lineTo(p.x,p.y);}
        ctx.stroke();
        ctx.beginPath();ctx.ellipse(o.x,o.y,ring+5,ring*.74+5,o.angle*.18,0,TAU);ctx.strokeStyle='#a5efbc30';ctx.stroke();ctx.restore();
        for(const p of points)glow(p.x,p.y,2.5,'#c7fae6',.95);
      }
      glow(o.x,o.y,r*.7,o.rank>1?'#96ebd4':'#b2ecc2',.95);
      ctx.save();ctx.strokeStyle=o.rank>1?'#bcf4e596':'#b5efca6b';ctx.lineWidth=1;
      ctx.beginPath();ctx.arc(o.x,o.y,r*.62,0,TAU);ctx.stroke();ctx.restore();
    }
    if(drag&&!drag.orb){
      const r=8+Math.min(18,captured*1.6);
      glow(drag.x,drag.y,r,'#bdf6c8',.8);
      ctx.save();ctx.strokeStyle='#a4e7b76b';ctx.setLineDash([3,5]);ctx.beginPath();ctx.arc(drag.x,drag.y,44,0,TAU);ctx.stroke();ctx.restore();
    }
    for(const b of bursts){
      ctx.save();ctx.globalAlpha=b.life*.65;ctx.strokeStyle='#c9ffe3';ctx.lineWidth=1.4;
      ctx.beginPath();ctx.arc(b.x,b.y,(1-b.life)*28*b.power+4,0,TAU);ctx.stroke();ctx.restore();
    }
  }
})();
