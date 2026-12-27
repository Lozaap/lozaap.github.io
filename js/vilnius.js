/* A little pixel panorama. One static canvas under the moving stars. */
(() => {
  'use strict';
  const canvas = document.querySelector('[data-vilnius]');
  if (!canvas) return;
  const g = canvas.getContext('2d');
  if (!g) return;
  const W = canvas.width, H = canvas.height, shore = 251;
  let seed = 1937;
  function rand(a = 0, b = 1) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return a + (b - a) * seed / 4294967296;
  }
  const int = (a, b) => Math.floor(rand(a, b + 1));
  const pick = colors => colors[int(0, colors.length - 1)];
  const box = (x, y, w, h, color) => {
    g.fillStyle = color;
    g.fillRect(Math.floor(x), Math.floor(y), Math.round(w), Math.round(h));
  };
  function gradient(y, bottom, colors) {
    const grad = g.createLinearGradient(0, y, 0, bottom);
    for (const [stop, color] of colors) grad.addColorStop(stop, color);
    return grad;
  }
  function glow(x,y,r,color,falloff = 0.4) {
    const light = g.createRadialGradient(x, y, 0, x, y, r);
    light.addColorStop(0, color);
    light.addColorStop(falloff, color.slice(0,7)+'22');
    light.addColorStop(1, color.slice(0,7)+'00');
    box(x-r, y-r, 2*r, 2*r, light);
  }
  function line(x,y,x2,y2,c) {
    const n = Math.max(1,Math.abs(x2-x), Math.abs(y2-y));
    for (let i=0; i<=n; ++i) box(Math.round(x+(x2-x)*i/n),Math.round(y+(y2-y)*i/n),1,1,c);
  }
  function roof(x,y,w,h,c) {
    for(let i=0;i<h;i++) {
      const cut = Math.floor(i*w/(h*2));
      box(x+cut,y-i,w-cut*2,1,c);
    }
  }
  function pine(x,y,h,c) {
    box(x-1,y-h+1,2,h,c);
    for(let j=2;j<h*.92;j++) {
      const b = j/h, width = Math.max(1,Math.floor(j*(.14+.09*Math.sin(b*35))+rand(0,2)));
      box(x-width, y-h+j, width*2+1,1,c);
      line(x, y-h+j-2, x+width+int(0,2),y-h+j+int(0,2),c);
      line(x, y-h+j-2, x-width-int(0,2),y-h+j+int(0,2),c);
    }
  }
  const lights = ['#e88956','#ffb457','#ffd979','#f29c58','#ffe592'];
  const ink = '#0a0d19';
  // Twilight. The left stays dark underneath the introduction.
  box(0,0,W,H,gradient(0,237,[[0,ink],[.35,'#141932'],[.60,'#2d3059'],[.78,'#694d7d'],[.9,'#be6e7c'],[1,'#ffb075']]));
  glow(616,214,178,'#ff96574a');
  for(let i=0;i<38;i++) {
    const y=int(105,220),x=int(270,846),w=int(15,86);
    const color = y>175 ? pick(['#55366450','#ffaca534','#96639177']) : '#9182e01b';
    for(let j=0;j<int(3,10);j++) {
      const d=int(0,9);
      box(x+int(-18,10)+d*2,y+d,int(5,w),int(1,3),color);
    }
  }
  // Waxing crescent and earthshine.
  const mx=694, my=83, mr=15;
  glow(mx,my,72,'#ffdc7e33');
  glow(mx,my,32,'#ffe29448');
  for(let y=-mr;y<=mr;y++) for(let x=-mr;x<=mr;x++) {
    const d=Math.hypot(x,y);
    if(d<=mr && Math.hypot(x-6,y+5)>14)
      box(mx+x,my+y,1,1,d>14?'#ffcd72':'#fff0ac');
  }
  function ridge(y,amp,c,detail) {
    let edge=0;
    for(let x=0;x<W;++x) {
      edge = edge*.92+rand(-.8,.8);
      const top = y+Math.sin(x*.025)*amp+Math.sin(x*.06+y)*amp*.45 + edge;
      box(x,top-int(0,detail),1,shore-top+detail+1,c);
    }
  }
  ridge(207,9,'#8e5c78',2);
  ridge(214,7,'#624769',3);
  ridge(220,8,'#473961',3);
  function houses(start,end,y,far) {
    for(let x=start;x<end;) {
      const w=int(6,far?14:23), h=int(5,far?16:21), top=y-h;
      const front=pick(far?['#80536d','#734964','#6a485f']:['#443354','#4f3756','#312d4c','#5c3d53']);
      const shade=far?'#513858':'#282441';
      const edge=far?'#a46472':'#815161';
      box(x,top,w,h,front);
      box(x,top,Math.floor(w*.32),h,shade);
      const rh=int(3,7);
      box(x+w-4,top-rh-1,2,rh,shade);
      for(let j=0;j<rh;j++){
        const d=Math.round(j*.68);
        box(x+d-1,top-j,w-d*2+2,1,shade);
        if(j===rh-1)box(x+d,top-j,w-d*2,1,edge);
      }
      for(let j=top+3;j<y;j+=5) for(let k=x+2;k<x+w-1;k+=4)
        box(k,j,far?1:2,2,rand()<.44?pick(lights):shade);
      x+=w;
    }
  }
  houses(0,W,234,true);
  function spire(x,y,h,w,c,light) {
    const left=x-Math.floor(w/2), top=y-h;
    box(left,top,w,h,c);
    box(x,top,Math.floor(w/2),h,light);
    for(const dy of [0,3,11,14,24,27]) if(dy<h)box(left-1,top+dy,w+2,1,c);
    for(let a=5;a<h-4;a+=11) {
      box(x-2,top+a,1,4,'#ffbb6e'); box(x+2,top+a,1,4,'#ffd77f');
    }
    roof(left-1,top,w+2,8,c);
    roof(x-2,top-5,5,12,c);
    box(x,top-21,1,17,c); box(x-2,top-18,5,1,c);
    box(x,top-22,1,1,'#ffc471');
  }
  spire(785,229,40,9,'#352946','#724560');
  spire(806,229,40,9,'#352946','#724560');
  spire(482,233,26,8,'#3f3452','#6e495e');
  spire(505,233,26,8,'#3f3452','#6e495e');
  // Gediminas Hill.
  const hill = x => 193 + Math.min(60, Math.pow(Math.abs(x-649)/10,1.58)*1.8);
  for(let x=553;x<742;x++) {
    const y=hill(x)+int(0,3);
    box(x,y,1,260-y,'#3f304e');
    box(x,y+int(1,5),1,260-y,'#292342');
  }
  for(let x=558;x<739;x+=2) {
    const y=hill(x)+int(2,7);
    if(y>202) pine(x,y,int(4,11),'#332844');
  }
  for(let i=0;i<620;i++) {
    const x=int(557,749), y=hill(x)+int(4,48);
    box(x,y,int(1,5),int(1,3),pick(['#3a2a46','#44304b','#533044','#211e38']));
  }
  for(let x=610;x<698;x++){
    const y=hill(x)+3;
    box(x,y,1,5,'#69394c');
    if(x%4<2) box(x,y-2,1,3,'#69394c');
    if(x%8===0) box(x,y+2,1,1,'#ed9355');
  }
  for(let x=683;x>614;x--) {
    const t=(683-x)/69;
    const y=Math.round(207+21*t+Math.sin(t*7)*2);
    box(x,y,2,1,'#864e52');
    if(x%8===0){glow(x,y-1,5,'#ff943577');box(x,y-1,1,1,'#ffcf6d');}
  }
  function tower(x,y) {
    const wall=gradient(y,y+35,[[0,'#a0493e'],[.7,'#d46a41'],[1,'#f5964a']]);
    // Flag and railings
    box(x+1,y-22,1,24,'#17192e');
    for(let i=0;i<17;i++) {
      const k=y-22+Math.round(Math.sin(i*.4));
      for(let j=0;j<3;j++) box(x+2+i,k+j*3,1,3,['#ffca43','#318367','#be4148'][j]);
    }
    box(x-17,y-2,35,1,'#251d34');
    for(let i=-16;i<=17;i+=3)box(x+i,y-2,1,4,'#251d34');
    box(x-18,y,37,35,'#552337');
    box(x-16,y+1,9,33,'#80343a');
    box(x-7,y+1,16,34,wall);
    box(x+9,y+1,8,34,'#863535');
    for(let i=0;i<104;i++)box(x+int(-16,15),y+int(2,33),int(1,3),1,pick(['#ffcc7b40','#640d2438']));
    box(x-19,y,39,2,'#432337');
    for(const k of [3,11,21,32]) {
      box(x-18,y+k,37,1,'#6d2939');
      box(x-7,y+k+1,16,1,'#f18a4d');
    }
    for(const dx of [-13,-5,2,11])for(const dy of [5,14,24]){
      box(x+dx,y+dy,4,5,'#361c30');
      box(x+dx+1,y+dy-1,2,6,'#361c30');
      if(dy===5 || dx===2 || dy===24){
        box(x+dx+1,y+dy+1,2,4,dy===5?'#ffb352':'#f79246');
        box(x+dx+1,y+dy+1,1,3,'#ffdf83');
        glow(x+dx+1,y+dy+3,4,'#ff823358');
      }
    }
    for (const dx of [-17,-8,8,17]) {
      box(x+dx,y+3,1,30,'#652739');
      glow(x+dx,y+33,9,'#ff842f85');
    }
    box(x-19,y+34,39,3,'#492334');
    box(x-22,y+37,45,2,'#251f35');
  }
  tower(649,158);
  // Cathedral and separate bell tower.
  houses(0,W,247,false);
  const c='#28243f', stone='#926060';
  box(539,214,61,28,stone); box(568,214,32,28,'#543957');
  for(let i=0;i<11;i++) box(538+i,214-i,64-2*i,1,c);
  roof(536,215,35,14,'#f3a46b'); roof(539,214,29,11,'#aa6561');
  box(536,216,36,2,'#fbb46c');
  for(let i=0;i<6;i++) {
    box(539+i*6,219,3,19,'#ffbc74');box(539+i*6,219,1,19,'#ffe19a');
    box(543+i*6,222,1,13,c);
  }
  for(let i=0;i<4;i++)box(576+i*6,219,2,8,'#ffc26a');
  box(553,194,1,9,c); box(551,196,5,1,c);
  const bx=521;
  for(let i=0;i<3;i++) {
    const w=8-i, y=227-i*13;
    box(bx-w,y,2*w,14,'#e5a165');box(bx-w,y,w-1,14,'#754458');
    box(bx-w-1,y,2*w+2,2,c);
    for(let j=-1;j<2;j++)box(bx+j*4-1,y+4,2,6,c);
  }
  roof(514,201,15,12,c); roof(518,192,7,9,c); box(521,174,1,13,c); box(519,177,5,1,c);
  box(519,205,5,5,c); box(520,206,3,3,'#ffe093');
  // Dense riverside trees and pools of lamplight.
  for(let i=0;i<480;i++){
    const x=int(0,W), y=int(234,248)+(x>510&&x<587?5:0);
    const shade=pick(['#191a33','#241f39','#221e39']);
    for(let a=0;a<6;a++)box(x+int(-5,5), y+int(0,6),int(3,7),17,shade);
  }
  box(0,245,W,6,'#14172a');
  box(0,249,W,1,'#70404f');
  for(let i=0;i<175;i++)box(int(0,W),int(241,248),int(1,3),1,pick(lights));
  const lamps=[];
  for(let x=12;x<W;x+=int(12,21)) {
    box(x,239,1,7,ink);
    box(x-1,238,3,2,'#ffcb75');
    glow(x,239,10,'#ff993c99');box(x,238,1,1,'#fff6b8');
    lamps.push(x);
  }
  // Reflection in the Neris.
  box(0,shore,W,H-shore,gradient(shore,H,[[0,'#49355b'],[.56,'#1f2141'],[1,ink]]));
  for(let i=0;i<850;i++) box(int(0,W),int(shore,H),int(2,16),1,pick(['#9590e12b','#110d2a55','#14163388']));
  for(const x of lamps)for(let j=0;j<28;j++) {
    const d=int(0,30);
    g.globalAlpha=rand(.3,.94)*(1-d/34);
    box(x+int(-3,3)-2,shore+d,int(1,6),1,pick(lights));
  }
  g.globalAlpha=1;
  for(let i=0;i<110;i++)box(int(628,668),int(shore,shore+27),int(1,6),1,pick(['#ff8b3344','#fe9e6344','#f8935733']));
  // A low arched bridge.
  for(let x=687;x<855;x++) {
    const t=((x-687)%43-21)/21;
    const y=237+Math.floor(Math.abs(t)**3*13);
    box(x,233,1,y-232,'#16172f');
    box(x,y+1,1,1,'#cd7653');
    if(x%3===0)box(x,230,1,4,'#17172e');
    if(x%14===0){ box(x,225,1,9,ink); box(x-1,224,3,2,'#ffe28b');glow(x,225,9,'#ffad5288'); }
  }
  box(687,230,168,1,'#151326');
  box(687,233,168,1,'#ee9864');
  // The overlook. Distant trees and skyline fade behind the copy.
  const shade=g.createLinearGradient(0,0,W,0);
  for(const [f,v] of [[0,'ff'],[.23,'fa'],[.37,'ef'],[.46,'dc'],[.53,'94'],[.60,'22'],[.70,'00'],[.86,'05'],[1,'f8']])
    shade.addColorStop(f,ink+v);
  box(0,0,W,H,shade);
  for(let x=0;x<W;x++){
    const y=Math.min(305,274+Math.sin(x*.028)*8+26*Math.exp(-((x-605)**2)/4000));
    box(x,y+int(-2,2),1,57,ink);
    if(rand()<.4)line(x,Math.round(y)+3,x+int(-2,2),Math.floor(y)-int(1,5),ink);
  }
  for(let i=0;i<70;i++){
    const x=int(716,897),h=int(28,66)+Math.floor((x-716)*.54);
    pine(x,299,h,ink);
  }
  for(let i=0;i<60;i++){
    const x=int(112,437);
    pine(x,289,int(15,48),ink);
  }
  // A tiny observer in a saffron hoodie, and a cat.
  const traveler = [
    '       nnnnnn             ',
    '     nnhhhhaann           ',
    '    nhhhhaaaaoon          ',
    '    nhhhaaaaooon          ',
    '   nhhhaaaaoonnnn         ',
    '   nhhhaaaoonnnnn         ',
    '   nhhhaaoonnbssn         ',
    '   nhhhaoounbspsn         ',
    '    nhhaoounbsspn         ',
    '     nhhoouunnnn          ',
    '    nnhhaaouun            ',
    '   nahhhhhhhhhn           ',
    '  noahhhhhhaaahn          ',
    '  nooaahhhaahahn   nnnn   ',
    '  noooaaaaoahaahn nbbbnn  ',
    ' noouuoooooahhaonnnbbbbn  ',
    ' noouuuoooaoahhahnnbbbbn  ',
    ' nouuuuuoooonaahonnbbbbn  ',
    ' noouuuuuooonnaaahnoobbn  ',
    ' nouuuuuuoooonnnonnooon   ',
    ' nooooooouuuuonnnnnnbbn   ',
    '  nuuuuuuuuuunnnnnnbbn   ',
    '   nnnnnnnnnnnnnnnnnnn   '
  ];
  const cat=['n    n  ','nn  nn  ','nbbbbn  ','nbbbbn  ',' nbbn   ',' nbbbn  ',' nbbbn n','nbbbbn n','nbbbbn n','nnnnnnn '];
  const palette={n:ink,h:'#ffdb77',a:'#f6ae45',o:'#c76835',u:'#813848',b:'#25213c',s:'#f8a365',p:'#ffcc8b'};
  function sprite(pic,x,y) {
    pic.forEach((row,j)=>[...row].forEach((ch,i)=>{if(ch!==' ')box(x+i,y+j,1,1,palette[ch]);}));
  }
  // A rocky ledge, slightly higher than the waterline in the foreground.
  for(let x=418;x<561;x++) {
    const y=Math.floor(268+Math.max(0,x-532)*.9+Math.max(0,475-x)*.15);
    box(x,y,1,60,ink);
    if(x>481 && x<537 && rand()<.75)box(x,y,1,1,'#613948');
  }
  sprite(traveler,497,246);
  sprite(cat,485,258);
  // Rim light on the ears, back and tail.
  for(const [x,y] of [[490,258],[485,258],[489,259],[490,261],[489,263],[490,264],[490,265],[492,263],[492,264]])
    box(x,y,1,1,'#e38950');
  box(486,262,4,1,'#563955');
  box(489,261,1,1,'#ffcb6b');
  for(let i=0;i<76;i++) {
    const x=int(393,489);
    line(x,271,x+int(-3,3),int(259,269),ink);
  }
  box(0,H-19,W,19,gradient(H-19,H-1,[[0,ink+'00'],[1,ink]]));
})();
