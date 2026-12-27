/* An imaginary coast at dusk, painted once in the coordinates of the pixel art. */
(() => {
  'use strict';
  const canvas = document.querySelector('[data-coast]');
  if (!canvas) return;
  const g = canvas.getContext('2d');
  if (!g) return;
  const W = canvas.width, H = canvas.height, shore = 208;
  let seed = 187;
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
  const ink = '#0a0d19';
  const blue = '#191833';
  const gold = '#ffdb8d';
  const moonX=607, moonY=156, radius=23;

  // A cool upper sky leaves the navigation and the introduction undisturbed.
  box(0,0,W,H,gradient(0,shore,[
    [0,ink],[.22,'#11152f'],[.45,'#272853'],[.62,'#494179'],
    [.76,'#95639d'],[.9,'#eb8087'],[.975,'#ffb176'],[1,'#ffd495']
  ]));
  glow(moonX,192,134,'#ff8a572e',.64);
  // Long bands of cloud, with a warm rim along their lower edge.
  function cloud(x,y,w,h,body,shade,rim) {
    for(let i=0;i<w;i++){
      const k=i/w, peak=Math.sin(k*Math.PI);
      const n=1+.22*Math.sin(k*21)+.16*Math.sin(k*37+6)+.32*Math.cos(k*11);
      const high=Math.round(peak*n*h*.72)+int(0,1);
      const low=Math.round(peak*h*.19*(1+Math.sin(k*10)));
      box(x+i,y-high,1,high+low,body);
      box(x+i,y-Math.min(high,Math.floor(h*.12)),1,low+1,shade);
      if(rand()<.79)box(x+i,y+low,1,1,rim);
    }
    for(let i=0;i<8;i++){
      const width=int(6,w*.6);
      box(x+int(-8,w-width+8),y+int(2,7),width,1,rand()<.6?shade:rim);
    }
  }
  for(const [x,y,w,h] of [[455,108,89,6],[668,95,101,9],[704,88,45,3],[405,139,145,14],[636,128,81,5]])
    cloud(x,y,w,h,'#8172aa54','#8a73ac51','#ed9dc333');
  const moonLight=g.createRadialGradient(moonX,moonY,radius*.48,moonX,moonY,89);
  moonLight.addColorStop(0,'#ffef9bae');
  moonLight.addColorStop(.21,'#ffd89450');
  moonLight.addColorStop(.5,'#ffb98429');
  moonLight.addColorStop(1,'#ffaa7200');
  box(moonX-90,moonY-90,180,180,moonLight);
  for(let y=-radius;y<=radius;y++) {
    const half=Math.floor(Math.sqrt(radius**2-y**2));
    box(moonX-half,moonY+y,2*half+1,1,y<-10?'#fff5cd':y<5?'#ffedb4':y<14?'#ffe496':'#ffda88');
  }
  // Tiny patches of earthshine on the disc.
  for(const [x,y,w] of [[-13,-8,3],[-15,-6,6],[-11,-5,4],[-14,-3,3],[7,10,5],[9,9,6],[10,7,3],[0,-17,4],[12,-9,2]])
    box(moonX+x,moonY+y,w,2,'#ffb97943');
  cloud(451,164,132,17,'#724c89','#9f598e','#ff9e8877');
  cloud(688,151,143,20,'#70477a','#905082','#ffa298ad');
  cloud(546,175,59,3,'#ec8a85','#f99e86','#ffb57894');
  cloud(618,170,54,4,'#e08291','#f39388','#ffba909e');
  cloud(544,191,38,2,'#f59680','#ffa476','#ffd98c8c');
  for(let i=0;i<105;i++){
    const y=int(123,202),x=int(451,814);
    if(Math.hypot(x-moonX,y-moonY)>38)
      box(x,y,int(4,23),1,y<156?'#ffacd228':'#ffc19442');
  }

  // Successive headlands taper into the haze.
  function land(points,base,color,roughness=1) {
    const profile=[];
    let jitter=0;
    for(let i=1;i<points.length;i++){
      const [x0,y0]=points[i-1],[x1,y1]=points[i];
      for(let x=x0;x<x1;x++) {
        const h=y0+(y1-y0)*(x-x0)/(x1-x0);
        jitter=.74*jitter+rand(-roughness,roughness);
        const y=Math.min(base,Math.round(h+jitter));
        profile[x]=y;
        box(x,y,1,base-y,color);
      }
    }
    return profile;
  }
  land([[358,151],[453,160],[489,177],[520,167],[542,185],[555,183],[570,193],[589,198],[599,208]],208,'#ac5b83',.91);
  land([[620,208],[651,191],[677,190],[697,178],[724,185],[755,152],[798,168],[880,142]],208,'#aa547d',.87);
  land([[338,177],[450,146],[505,188],[525,185],[560,201],[567,201],[582,210]],210,'#684376');
  land([[625,210],[650,202],[676,190],[689,190],[731,169],[749,181],[790,134],[864,156]],210,'#754378');

  // Open sea and broken columns of reflected light.
  box(0,shore,W,H-shore,gradient(shore,H,[
    [0,'#e08185'],[.07,'#935f93'],[.22,'#58477d'],[.46,'#312f61'],[.75,'#161c3c'],[1,ink]
  ]));
  for(let j=0;j<1750;j++){
    const t=rand(),dy=Math.floor(t*92),x=int(363,843);
    box(x,shore+dy,int(1,7+14*t),1,pick(['#241e485c','#16184269','#fc96a42d','#9ea0f442','#25255d51']));
  }
  function reflection(x,y,spread,n) {
    for(let i=0;i<n;++i) {
      const t=rand()**1.5, d=Math.floor(t*67);
      const offset=(rand()+rand()-1)*(spread+t*28);
      g.globalAlpha=(1-t)*rand(.25,.96);
      box(x+offset,y+d,int(1,7+8*t),1,pick([gold,'#ff9665','#ffe6a3','#fe9c78']));
    }
    g.globalAlpha=1;
  }
  reflection(moonX-2,208,19,335);
  reflection(694,220,15,168);
  for(let i=0;i<86;i++){
    const y=int(208,238);
    box(moonX+int(-7,6),y,int(1,6),1,pick(['#ffedaf','#ffba6f','#ffd385']));
  }
  // A distant fishing village on the left.
  const west=land([[346,147],[464,174],[492,193],[515,196],[532,202],[546,214]],214,'#312555');
  for(let x=428;x<535;x+=int(4,10)) {
    const y=west[x]-int(0,8);
    box(x,y,6,9,blue);
    roof(x-1,y,8,4,'#281d3a');
    for(let j=0;j<3;j++){
      const dx=x+int(0,5),dy=y+int(1,6);
      box(dx,dy,1,1,gold);
      glow(dx,dy,4,'#ff925344');
    }
    for(let j=0;j<6;j++)box(x+int(-2,3),215+int(0,13),int(1,4),1,'#ffa76778');
  }
  for(let x=387;x<499;x+=int(2,5))pine(x,192,int(7,24),'#222044');
  // A sailboat for the summers on the coast.
  const boatX=565;
  line(boatX,198,boatX,223,blue);
  for(let i=1;i<=19;i++){
    const w=Math.ceil(i*.54);
    box(boatX-w-1,199+i,w,1,i<11?'#ffdfa1':'#ed9780');
    if(i>4)box(boatX+2,199+i,Math.ceil((i-3)*.52),1,'#8e5371');
  }
  box(boatX-13,221,26,1,'#ffd193');
  for(let j=0;j<4;j++)box(boatX-14+j,222+j,28-2*j,1,blue);
  for(let j=0;j<27;j++)box(boatX+int(-11,7),226+int(0,8),int(2,7),1,pick(['#ffa07a70','#1f1c47ab']));
  // A crag and the keeper's house.
  const rock=land([[635,218],[641,210],[651,207],[655,195],[670,187],[681,181],[696,176],[716,180],[735,187],[746,180],[775,188],[829,172]],220,'#2e234b');
  for(let x=644; x<808; x+=int(2,7)) {
    const top=rock[x],w=int(2,9),len=int(5,219-top),edge=pick(['#ea8562','#b75d64','#995263']);
    for(let k=0;k<len;k++){
      const xx=x-Math.floor(k*.3);
      if(rock[xx]>top+k)continue;
      box(xx,top+k,w,1,k<4?'#6c4359':'#453056');
      if(k<6 || rand()>.69)box(xx,top+k,1,1,edge);
    }
  }
  land([[629,221],[646,216],[666,212],[679,217],[706,209],[743,213],[758,191],[812,180]],223,'#191a38',.83);
  for(let j=0;j<108;j++)box(int(638,790),int(223,226),int(2,8),1,pick(['#dd807f80','#a18bb673','#302456']));
  for(let x=731;x<801;x+=int(2,6))pine(x,189,int(7,32),'#22213c');
  for(let x=660;x<681;x+=4)pine(x,190,int(6,16),'#302244');
  function cottage(x,y){
    box(x,y,25,11,'#582f40');
    box(x,y,10,11,'#ea8552');
    roof(x-2,y,14,9,'#492440');
    roof(x,y,10,6,'#ea8552');
    for(let j=0;j<9;j++)box(x+12-j*.75,y-8+j,12+j,1,j===0?'#ffad5e':'#993e42');
    box(x+18,y-10,3,7,'#4e2838');
    for(const dx of [3,12,19]) {
      box(x+dx,y+2,4,6,blue);
      box(x+dx,y+3,3,4,gold);
      box(x+dx+1,y+3,1,4,'#ea7b33');
      glow(x+dx+1,y+4,7,'#ffb9527d');
    }
  }
  cottage(707,170);
  // Light over the bay.
  function lighthouse(x,y) {
    for(let i=0;i<101;i++){
      const wide=Math.round(2+i*.186);
      g.globalAlpha=(1-i/101)**2*.38;
      box(x-i,y-wide,1,wide*2,'#ffecac');
    }
    g.globalAlpha=1;
    const dark='#33203a', red='#bb4140';
    for(let j=0;j<52;j++) {
      const w=7+Math.floor(j/11), stripe=(j>6 && j<17) || (j>28 && j<38);
      box(x-w-1,y+10+j,2*w+2,1,dark);
      box(x-w,y+10+j,2*w-1,1,stripe?'#883645':'#997084');
      box(x-w,y+10+j,w+4,1,stripe?red:'#efaa77');
      box(x-w,y+10+j,w,1,stripe?'#ef5942':'#ffd691');
      box(x-w,y+10+j,2,1,stripe?'#ff9661':'#fff0aa');
    }
    for(const dy of [22,44]) {
      box(x-3,y+dy,4,6,dark);
      box(x-3,y+dy+1,2,4,gold);
    }
    box(x-4,y+54,6,8,dark);box(x-3,y+55,3,7,'#eb743e');
    box(x-12,y+62,25,2,blue);
    box(x-11,y+9,22,3,dark);
    box(x-9,y+12,18,1,'#993e42');
    for(let i=-11;i<12;i+=3)box(x+i,y+4,1,5,dark);
    box(x-12,y+4,24,1,blue);
    box(x-7,y-6,14,13,dark);
    box(x-6,y-5,12,10,'#ff8b38');
    box(x-5,y-4,9,8,'#ffed97');
    box(x-3,y-3,5,6,'#fffdda');
    for(const dx of [-5,3])box(x+dx,y-5,1,11,'#aa4634');
    roof(x-10,y-6,20,7,dark);
    roof(x-8,y-7,14,5,red);
    line(x-9,y-7,x,y-13,'#ff9460');
    box(x-1,y-17,1,7,blue);
    box(x-1,y-18,1,1,gold);
    glow(x,y,28,'#ffb035c7');
    glow(x,y,12,'#ffea76dc');
    box(x-2,y-2,4,5,'#fffde0');
  }
  lighthouse(694,117);
  for(let i=0;i<34;i++) {
    const x=653+i, y=195-Math.round(i*.33+Math.sin(i*.25));
    box(x,y,1,2,'#b55b55');
    if(!(i%8)) {box(x,y-2,1,3,gold);glow(x,y-2,6,'#ff8b4773');}
  }

  // A veil behind the text, continued out to both edges of the canvas.
  const shade=g.createLinearGradient(0,0,W,0);
  for(const [x,a] of [[0,'ff'],[.32,'fd'],[.43,'ee'],[.485,'da'],[.52,'99'],[.57,'41'],[.62,'05'],[.7,'00'],[.8,'0b'],[.91,'cd'],[1,'ff']])
    shade.addColorStop(x,ink+a);
  box(0,0,W,H,shade);

  // The headlands in the foreground frame the open water.
  land([[264,191],[381,219],[436,233],[471,251],[488,263],[527,263],[539,272],[555,274],[578,293],[598,302],[628,302],[660,292],[681,281],[696,273],[709,264],[748,256],[770,249],[895,238]],H,ink,1.35);
  for(let i=0;i<69;i++){
    const x=int(718,845);
    pine(x,286,int(31,57)+Math.floor((x-718)*.6),ink);
  }
  for(const [x,h] of [[753,99],[733,58],[741,72],[768,123],[462,77],[472,52],[443,98],[425,111]])pine(x,261,h,ink);
  for(let x=390;x<469;x+=int(2,7))pine(x,253,int(24,56),ink);
  for(let i=0;i<54;i++) {
    const x=int(527,732),y=int(271,297);
    if(Math.hypot((x-607)*.52,y-308)>39 && x>684)line(x,y,x+int(-5,5),y-int(4,13),ink);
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
  // A shelf of rock where the two friends sit.
  for(let x=457;x<558;x++) {
    const k=x-519,top=258+Math.floor(Math.max(0,Math.abs(k)-22)*.72);
    box(x,top,1,40,ink);
    box(x,top,1,int(1,3),pick(['#573147','#251d35','#84414a']));
    if(rand()>.72)box(x,top+int(4,6),int(1,4),2,'#241e3a');
  }
  sprite(traveler,506,236);
  sprite(cat,535,248);
  for(const [x,y] of [[0,0],[5,0],[4,1],[5,3],[4,5],[5,6],[5,7],[7,5],[7,6]])
    box(535+x,248+y,1,1,'#ec905c');
  box(536,252,4,1,'#634669');
  box(539,251,1,1,'#ffcd70');
  for(let i=0;i<63;i++) {
    const x=int(447,503);
    line(x,260,x+int(-4,3),int(246,259),ink);
  }
  for(let i=0;i<14;i++){
    const x=int(472,499), y=int(235,251);
    box(x,y,1,1,pick(['#e77b51','#ffce7b'])); glow(x,y,4,'#e56e4557');
  }
  box(0,269,W,41,gradient(269,H-1,[[0,ink+'00'],[.64,ink+'be'],[1,ink]]));
})();
