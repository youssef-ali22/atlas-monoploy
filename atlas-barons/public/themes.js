// The look of each map: colours, the plate of each country and the picture in the middle. All original SVG.
self.THEMES=(()=>{
const P=(d,f,o='')=>`<path d="${d}" fill="${f}" ${o}/>`,times=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
let uid=0;
// Tile outlines, centred on 0,0
const rect=(w,h,r)=>`M${-w/2+r} ${-h/2}H${w/2-r}Q${w/2} ${-h/2} ${w/2} ${-h/2+r}V${h/2-r}Q${w/2} ${h/2} ${w/2-r} ${h/2}H${-w/2+r}Q${-w/2} ${h/2} ${-w/2} ${h/2-r}V${-h/2+r}Q${-w/2} ${-h/2} ${-w/2+r} ${-h/2}z`;
const notch=(w,h,r)=>`M${-w/2+r} ${-h/2}H${w/2-r}A${r} ${r} 0 0 0 ${w/2} ${-h/2+r}V${h/2-r}A${r} ${r} 0 0 0 ${w/2-r} ${h/2}H${-w/2+r}A${r} ${r} 0 0 0 ${-w/2} ${h/2-r}V${-h/2+r}A${r} ${r} 0 0 0 ${-w/2+r} ${-h/2}z`;
const cut=(w,h,r)=>`M${-w/2+r} ${-h/2}H${w/2}V${h/2-r}L${w/2-r} ${h/2}H${-w/2}V${-h/2+r}z`;
/* ---------- plates: every country has its own outline, different from all others on its map ---------- */
// Corner kinds: R round, N scooped, C cut, S step, D double step, B bracket, K star, A spire, Q square. [kind, along the width, along the height]
// Sizes above 1 are pixels, up to 1 a share of the side. Edge patterns: zig, scal, wave, bat (battlements), nick.
const all=(...c)=>[c,c,c,c],tb=(t,b)=>[t,t,b,b],Q=['Q',0,0];
const PLATE={
 ng:{c:all('R',15,15)},ke:{c:all(...Q),t:'zig',b:'zig'},jo:{c:all('D',11,11)},ma:{c:tb(['R',.5,13],Q)},za:{c:all('C',11,11)},eg:{c:tb(['C',8,.97],Q)},sa:{c:tb(['A',.5,11],['R',6,6])},ae:{c:tb(['S',9,9],Q)},
 pt:{c:all(...Q),t:'scal',b:'scal',s:'scal'},gr:{c:tb(['C',.5,9],Q)},es:{c:all('B',14,12)},nl:{c:tb(Q,['R',16,14]),t:'peak'},it:{c:tb(['R',.5,12],['S',4,5])},de:{c:all(...Q),t:'bat'},fr:{c:all('N',12,12)},gb:{c:tb(['N',6,6],['R',.5,11])},
 id:{c:[['C',14,14],Q,['C',14,14],Q]},in:{c:all('K',13,13)},th:{c:tb(['C',.5,10],['S',6,6])},cn:{c:all('S',9,9)},kr:{c:all('R',6,6),s:'nick'},au:{c:all('R',5,5),t:'wave',b:'wave'},jp:{c:tb(Q,['C',8,.97])},sg:{c:all('C',7,.5)},
 pe:{c:tb(['D',13,12],['R',3,3])},co:{c:all('R',18,18)},cl:{c:all('R',4,4),s:'zig'},ar:{c:tb(['N',12,12],['R',12,12])},mx:{c:all('R',4,4),t:'scal',b:'scal'},br:{c:[['R',24,24],['R',4,4],['R',24,24],['R',4,4]]},ca:{c:all('C',12,12)},us:{c:tb(['B',14,11],['R',.5,11])}};
function plate(cc,w,h,px){const p=PLATE[cc],X=w/2,Y=h/2,f=n=>+n.toFixed(1),sz=(v,L)=>v<=1?v*L:Math.min(v*px,L*.48);
 // corners clockwise from top left; i: direction arriving, o: direction leaving
 const G=[[-X,-Y,0,-1,1,0],[X,-Y,1,0,0,1],[X,Y,0,1,-1,0],[-X,Y,-1,0,0,-1]],E=[p.t,p.s,p.b,p.s];let d='',at;
 const pt=(x,y)=>f(x)+' '+f(y),go=(x,y)=>{d+=(d?'L':'M')+pt(x,y);at=[x,y]};
 G.forEach(([x,y,ix,iy,ox,oy],n)=>{const [k,rw,rh]=p.c[n],a=ix?sz(rw,w):sz(rh,h),b=ox?sz(rw,w):sz(rh,h);const L=(s,t)=>[x-ix*a*s+ox*b*t,y-iy*a*s+oy*b*t],q=(c,e)=>{d+='Q'+pt(...c)+' '+pt(...e)};
  if(n)edge(E[n-1],...L(1,0));else go(...L(1,0));
  if(k==='R')d+=`A${f(ix?a:b)} ${f(ix?b:a)} 0 0 1 ${pt(...L(0,1))}`;
  else if(k==='N')d+=`A${f(ix?a:b)} ${f(ix?b:a)} 0 0 0 ${pt(...L(0,1))}`;
  else if(k==='A')q(L(ix?.35:1,ix?.95:.35),L(0,1));
  else if(k==='B'){q(L(.5,0),L(.5,.5));q(L(0,.5),L(0,1))}
  else if(k==='K'){q(L(1,.5),L(.35,.35));q(L(.5,1),L(0,1))}
  else if(k==='S'){go(...L(1,1));go(...L(0,1))}
  else if(k==='D'){go(...L(1,.5));go(...L(.5,.5));go(...L(.5,1));go(...L(0,1))}
  else go(...L(0,1));at=L(0,1)});
 edge(p.s,...[G[0][0],G[0][1]+sz(p.c[0][2],h)]);
 function edge(k,x,y){const [x0,y0]=at,L=Math.hypot(x-x0,y-y0);if(!k||L<9*px)return go(x,y);const ux=(x-x0)/L,uy=(y-y0)/L,nx=-uy,ny=ux,P=(t,v)=>[x0+ux*t+nx*v,y0+uy*t+ny*v];
  if(k==='nick'){const r=Math.min(6*px,L*.2);go(...P(L/2-r,0));d+=`A${f(r)} ${f(r)} 0 0 0 ${pt(...P(L/2+r,0))}`;return go(x,y)}
  if(k==='peak'){const v=7*px;go(...P(L*.25,v));go(...P(L*.5,0));go(...P(L*.75,v));return go(x,y)}
  const step={zig:8,scal:9,wave:17,bat:11}[k]*px,m=Math.max(k==='bat'?1:2,Math.round(L/step)),s=L/m,z=Math.min(1,Math.max(.6,Math.min(w,h)/(46*px))),v={zig:4,scal:3.800,wave:4,bat:4.500}[k]*px*z;
  if(k==='bat'){for(let i=0;i<m;i++){go(...P(i*s+s*.28,0));go(...P(i*s+s*.28,v));go(...P(i*s+s*.72,v));go(...P(i*s+s*.72,0))}return go(x,y)}
  for(let i=0;i<m;i++){if(k==='zig'){go(...P((i+.5)*s,v));go(...P((i+1)*s,0))}else if(k==='scal')d+='Q'+pt(...P((i+.5)*s,v*2))+' '+pt(...P((i+1)*s,0));else d+='C'+pt(...P((i+.3)*s,0))+' '+pt(...P((i+.25)*s,v))+' '+pt(...P((i+.5)*s,v))+'S'+pt(...P((i+.7)*s,0))+' '+pt(...P((i+1)*s,0))}at=[x,y]}
 return d+'z'}
const T={
/* ---------- Desert Kings: ivory and gold tiles, a palace and dunes under a clear night ---------- */
desert:{ink:'#1c2a52',dim:'#94601a',halo:'',road:'#ffd98a',corner:'#1c2a52',bg:['#14234a','#0f1b3b'],
 tile(w,h,{fill,corner,own,plate:cc,px}){if(cc){const S=k=>plate(cc,w-k,h-k,px),c=own?'#fff':'#d49a34';return P(S(0),own?'#0006':'#b98327',`transform="translate(0 ${2.200*px})"`)+P(S(0),own?fill:'#fff6e0')+P(S(5*px),'none',`stroke="${c}" stroke-opacity="${own?.65:.95}" stroke-width="${1.300*px}"`)}
  const f=own?fill:corner?'#f2b84b':'#fff6e0',c=own?'#fff':corner?'#fff0c9':'#d49a34',X=w/2-5*px,Y=h/2-5*px,n=Math.min(9*px,X*.4,Y*.4);
  return P(rect(w,h,6*px),own?'#0006':'#b98327',`transform="translate(0 ${2.200*px})"`)+P(rect(w,h,6*px),f)+P(`M${-X+n} ${-Y}H${X-n}Q${X-n} ${-Y+n} ${X} ${-Y+n}V${Y-n}Q${X-n} ${Y-n} ${X-n} ${Y}H${-X+n}Q${-X+n} ${Y-n} ${-X} ${Y-n}V${-Y+n}Q${-X+n} ${-Y+n} ${-X+n} ${-Y}z`,'none',`stroke="${c}" stroke-opacity="${own?.6:.85}" stroke-width="${1.200*px}"`)},
 quiet:['#1c2f61','#ffd98a'],group:()=>`fill="#ffd98a" fill-opacity=".2"`,
 scene(w,h){const u=Math.min(w,h),g='d'+uid++,k=u/1000,y0=h*.7,cx=w*.5;
  const palm=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})" fill="#2c4a3a"><path d="M0 0q8-30 0-60" stroke="#4a2f1c" stroke-width="7" fill="none"/><path d="M0-60q-28-16-42 8 20-10 42-8zM0-60q28-16 42 8-20-10-42-8zM0-60q-16-26-38-20 24 4 38 20zM0-60q16-26 38-20-24 4-38 20zM0-60q0-18 9-28 5 14-9 28z"/></g>`;
  const camel=(x,y,s)=>`<path transform="translate(${x} ${y}) scale(${s})" d="M0 0l2-16-2-9q1-7 7-8 2-9 7-9t7 7q6-2 9 1l6-13q1-5 6-4l7 2-1 4-5 1-5 18q-2 7-7 8l1 18h-3l-3-16-12 1-1 15h-3l-2-15-3 15z" fill="#5b3216"/>`;
  // palace: walls, arches and gold domes
  const dome=(x,y,r,c='#f2b84b')=>P(`M${x-r} ${y}C${x-r*1.250} ${y-r*.9} ${x-r*.35} ${y-r*1.150} ${x} ${y-r*1.750}C${x+r*.35} ${y-r*1.150} ${x+r*1.250} ${y-r*.9} ${x+r} ${y}z`,c)+P(`M${x} ${y-r*1.750}C${x+r*.35} ${y-r*1.150} ${x+r*1.250} ${y-r*.9} ${x+r} ${y}H${x+r*.35}C${x+r*.6} ${y-r*.8} ${x+r*.15} ${y-r*1.200} ${x} ${y-r*1.750}z`,'#d8922a')+`<circle cx="${x}" cy="${y-r*1.850}" r="${r*.13}" fill="#ffe3a3"/>`;
  const arch=(x,y,a,hh,c)=>P(`M${x-a} ${y}V${y-hh}Q${x-a} ${y-hh-a*.9} ${x} ${y-hh-a*1.300}Q${x+a} ${y-hh-a*.9} ${x+a} ${y-hh}V${y}z`,c);
  const box=(x,bw,bh,c)=>`<rect x="${x-bw/2}" y="${y0-bh}" width="${bw}" height="${bh+h*.1}" fill="${c}"/>`,W=k*1.150;
  const tower=x=>box(x,46*W,270*W,'#e9cfa0')+`<rect x="${x-30*W}" y="${y0-270*W}" width="${60*W}" height="${12*W}" fill="#c99a52"/><rect x="${x-29*W}" y="${y0-190*W}" width="${58*W}" height="${8*W}" fill="#c99a52"/>`+arch(x,y0-212*W,9*W,24*W,'#ffd271')+dome(x,y0-270*W,24*W);
  const palace=tower(cx-300*W)+tower(cx+300*W)+box(cx,520*W,120*W,'#f3dfb6')+box(cx,250*W,190*W,'#fbeccb')+`<rect x="${cx-268*W}" y="${y0-126*W}" width="${536*W}" height="${10*W}" fill="#c99a52"/><rect x="${cx-132*W}" y="${y0-196*W}" width="${264*W}" height="${11*W}" fill="#c99a52"/>`+dome(cx,y0-196*W,84*W)+dome(cx-196*W,y0-126*W,40*W,'#4fb7b0')+dome(cx+196*W,y0-126*W,40*W,'#4fb7b0')+arch(cx,y0+30*W,36*W,120*W,'#24407d')+times(4,i=>arch(cx+[-226,-166,166,226][i]*W,y0,16*W,56*W,'#ffd271'))+times(2,i=>arch(cx+[-84,84][i]*W,y0-20*W,16*W,86*W,'#ffd271'));
  const star=(x,y,r)=>P(`M${x} ${y-r}Q${x} ${y} ${x+r} ${y}Q${x} ${y} ${x} ${y+r}Q${x} ${y} ${x-r} ${y}Q${x} ${y} ${x} ${y-r}z`,'#ffe9b8');
  return `<defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#14234a"/><stop offset=".45" stop-color="#2c4a86"/><stop offset=".72" stop-color="#e6b06a"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#${g})"/>
  ${times(16,i=>star((i*61.7%97)/97*w,(i*i*17.3%34)/100*h+h*.02,(5+i%3*3)*k*1.500))}<circle cx="${w*.2}" cy="${h*.2}" r="${u*.085}" fill="#fff3cf"/><circle cx="${w*.2-u*.03}" cy="${h*.2-u*.02}" r="${u*.016}" fill="#f0dca8"/><circle cx="${w*.2+u*.032}" cy="${h*.2+u*.022}" r="${u*.022}" fill="#f0dca8"/>
  ${P(`M0 ${h*.66}Q${w*.2} ${h*.58} ${w*.42} ${h*.66}T${w} ${h*.62}V${h}H0z`,'#dca057')}${palace}
  ${P(`M0 ${h*.74}Q${w*.25} ${h*.66} ${w*.55} ${h*.74}T${w} ${h*.7}V${h}H0z`,'#e2a552')}${P(`M0 ${h*.86}Q${w*.3} ${h*.74} ${w*.62} ${h*.85}T${w} ${h*.8}V${h}H0z`,'#cf8c3c')}${times(3,i=>camel(w*.12+u*.085*i,h*.8+u*.004*i,u/950))}${P(`M0 ${h*.95}Q${w*.35} ${h*.85} ${w*.7} ${h*.94}T${w} ${h*.9}V${h}H0z`,'#b8742c')}${palm(w*.9,h*.86,u/520)}${palm(w*.9+u*.07,h*.89,u/660)}${palm(w*.05,h*.95,u/600)}`}},
/* ---------- Crown Cities: ivory cards with gold frames on royal green ---------- */
crown:{ink:'#1d2b22',dim:'#7a5c17',halo:'',road:'#f0cf7a',bg:['#0f3325','#0b271d'],
 tile(w,h,{fill,corner,own,plate:cc,px}){if(cc){const c=own?'#fff':'#c9a03f';return P(plate(cc,w,h,px),own?fill:'#fbf6e6')+P(plate(cc,w-5*px,h-5*px,px),'none',`stroke="${c}" stroke-opacity="${own?.8:1}" stroke-width="${1.300*px}"`)}return P(notch(w,h,15),own?fill:corner?'#7a1f33':'#fbf6e6')+P(notch(w-9,h-9,13),'none',`stroke="${own?'#fff':'#c9a03f'}" stroke-opacity="${own?.75:1}" stroke-width="2.500"`)},corner:'#ffe9b0',
 quiet:['#f3e4b8','#c9a03f','#1d2b22','#7a5c17'],group:()=>`fill="none" stroke="#c9a03f" stroke-opacity=".55" stroke-width="2"`,
 scene(w,h){const u=Math.min(w,h),g='c'+uid++,B=h,k=u/760,cx=w*.5;const tower=(x,tw,th,c)=>P(`M${x-tw/2} ${B}V${B-th}h${tw}V${B}z`,c)+P(`M${x-tw*.65} ${B-th}l${tw*.65} ${-tw*1.150} ${tw*.65} ${tw*1.150}z`,'#256b50')+`<path d="M${x} ${B-th-tw*1.150}v${-tw*.6}" stroke="#c9a03f" stroke-width="3"/>`+P(`M${x} ${B-th-tw*1.750}l${tw*.6} ${tw*.18} ${-tw*.6} ${tw*.18}z`,'#a8324a')+P(`M${x-tw*.12} ${B-th*.62}v${-tw*.4}q${tw*.12} ${-tw*.25} ${tw*.24} 0v${tw*.4}z`,'#e9c667','opacity=".55"');const wall=(x,tw,th,c)=>P(`M${x-tw/2} ${B}V${B-th}${times(Math.max(3,Math.round(tw/(46*k))),(i)=>{const q=Math.max(3,Math.round(tw/(46*k))),s=tw/q;return `h${s*.5}v${14*k}h${s*.5}v${-14*k}`})}V${B}z`,c);
  return `<defs><pattern id="${g}" width="120" height="140" patternUnits="userSpaceOnUse"><path d="M60 6q26 30 26 52t-26 40q-26-18-26-40T60 6zM60 34q10 14 0 34-10-20 0-34zM0 76q26 30 26 52M120 76q-26 30-26 52M34 98q-20 6-26 28M86 98q20 6 26 28" fill="none" stroke="#2c6a4e" stroke-width="3"/></pattern><radialGradient id="${g}v"><stop offset="0" stop-color="#1f5a41"/><stop offset="1" stop-color="#103527"/></radialGradient></defs><rect width="${w}" height="${h}" fill="url(#${g}v)"/><rect width="${w}" height="${h}" fill="url(#${g})" opacity=".4"/>
  <g>${wall(cx,w*.96,120*k,'#174f3a')}${tower(cx-w*.4,70*k,210*k,'#174f3a')}${tower(cx+w*.4,70*k,230*k,'#174f3a')}${tower(cx-w*.22,84*k,170*k,'#1c5a43')}${tower(cx+w*.2,84*k,190*k,'#1c5a43')}${wall(cx,w*.5,90*k,'#12412f')}</g>
  <rect x="26" y="26" width="${w-52}" height="${h-52}" fill="none" stroke="#c9a03f" stroke-width="3" opacity=".7"/><rect x="36" y="36" width="${w-72}" height="${h-72}" fill="none" stroke="#c9a03f" stroke-width="1.500" opacity=".5"/>`}},
/* ---------- Blossom Bay: three calm colours, paper white, slate and coral (its key stays "neon" so old rooms still open) ---------- */
neon:{ink:'#38465a',dim:'#7c8897',halo:'',road:'#e8806f',corner:'#38465a',bg:['#46566b','#3c4a5d'],
 tile(w,h,{fill,corner,own,plate:cc,px}){const c=own?'#fff':'#c3ccd4',f=own?fill:corner?'#f7ddd5':'#ffffff',d=cc?plate(cc,w-1.500*px,h-1.500*px,px):rect(w-1.500*px,h-1.500*px,6*px);return P(d,f,`stroke="${c}" stroke-opacity="${own?.7:1}" stroke-width="${1.500*px}" stroke-linejoin="round"`)},
 quiet:['#ffffff','#e8806f','#38465a','#7c8897'],group:()=>`fill="#fff" fill-opacity=".16"`,
 scene(w,h){const u=Math.min(w,h),k=u/1000,hill=(y,a,c)=>P(`M0 ${h*y}Q${w*.22} ${h*(y-a)} ${w*.48} ${h*y}T${w} ${h*(y-a*.4)}V${h}H0z`,c),cloud=(x,y,s)=>`<g fill="#ffffff"><rect x="${x-95*s}" y="${y-16*s}" width="${190*s}" height="${32*s}" rx="${16*s}"/><circle cx="${x-28*s}" cy="${y-18*s}" r="${32*s}"/><circle cx="${x+26*s}" cy="${y-12*s}" r="${24*s}"/></g>`;
  const roof=(x,y,a)=>P(`M${x-a} ${y}q${a*.5} ${-a*.08} ${a*.62} ${-a*.36}h${a*.76}q${a*.12} ${a*.28} ${a*.62} ${a*.36}z`,'#5b6b80'),pag=(x,y,s)=>times(4,i=>`<rect x="${x-(52-i*8)*s}" y="${y-(i+1)*70*s}" width="${(104-i*16)*s}" height="${70*s}" fill="#f7f1ea"/><rect x="${x-9*s}" y="${y-(i+1)*70*s+34*s}" width="${18*s}" height="${26*s}" rx="${4*s}" fill="#e8806f"/>`+roof(x,y-(i+1)*70*s+14*s,(92-i*12)*s))+`<path d="M${x} ${y-292*s}v${-46*s}" stroke="#5b6b80" stroke-width="${7*s}" stroke-linecap="round"/>`;
  const bloom=(x,y,r)=>times(5,i=>`<circle cx="${x+Math.cos(i*1.257-1.570)*r*.62}" cy="${y+Math.sin(i*1.257-1.570)*r*.62}" r="${r*.5}" fill="#f3a89b"/>`)+`<circle cx="${x}" cy="${y}" r="${r*.26}" fill="#fff"/>`;
  const branch=`<g transform="translate(${w} 0) scale(${k*1.250})"><path d="M10 60Q-90 70-150 130T-300 190M-120 104q-20 50-70 70M-60 72q-40-10-80-4" fill="none" stroke="#6f5a55" stroke-width="11" stroke-linecap="round"/>${[[-300,190,24],[-250,168,18],[-190,176,26],[-150,122,24],[-140,66,20],[-96,92,18],[-60,74,24],[-215,205,15],[-20,58,20]].map(a=>bloom(...a)).join('')}</g>`;
  return `<rect width="${w}" height="${h}" fill="#f4ebdf"/><circle cx="${w*.3}" cy="${h*.36}" r="${u*.15}" fill="#e8806f"/>${cloud(w*.42,h*.3,1.100*k)}${cloud(w*.14,h*.46,.8*k)}${hill(.72,.13,'#c7d3da')}${hill(.79,.1,'#a5b6c1')}${pag(w*.76,h*.8,1.050*k)}${hill(.86,.08,'#8397a6')}${hill(.945,.05,'#667a8c')}${branch}`}},
/* ---------- Wild Horizon: chunky stickers over jungle and peaks ---------- */
wild:{ink:'#17332a',dim:'#0d6a55',halo:'',road:'#fff1a8',bg:['#0c5a57','#0a4a4c'],
 tile(w,h,{fill,corner,own,plate:cc,px}){if(cc){const d=plate(cc,w-2*px,h-2*px,px);return P(d,'#072f33',`transform="translate(0 ${2.200*px})"`)+P(d,own?fill:'#eaf5d3',`stroke="#fff" stroke-width="${2*px}" stroke-linejoin="round"`)}return P(rect(w,h,26),'#072f33','transform="translate(0 5)"')+P(rect(w-4,h-4,24),own?fill:corner?'#ffc44d':'#eaf5d3',`stroke="${own?'#fff':'#fff'}" stroke-width="5"`)},
 quiet:['#6b3f1f','#fff1a8'],group:()=>`fill="#c7ff9a" fill-opacity=".16"`,
 scene(w,h){const u=Math.min(w,h),g='w'+uid++,k=u/1000,leaf=(x,y,r,s,c)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M0 0C-70-40-84-130 0-230 84-130 70-40 0 0z" fill="${c}"/><path d="M0 0V-215M0-50l-46-34M0-50l46-34M0-95l-52-38M0-95l52-38M0-140l-36-30M0-140l36-30" stroke="#0a4a4c" stroke-width="7" fill="none" opacity=".55"/></g>`,peak=(x,y,s,c)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-190 0L-40-210 0-160 40-250 210 0z" fill="${c}"/><path d="M40-250l46 68-24-8-14 26-20-24-20 22-8 6-0 0z" fill="#e7fbf3" opacity=".8"/><path d="M-40-210l22 28-22-4-14 16-12-6z" fill="#e7fbf3" opacity=".8"/></g>`;
  return `<defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b5c66"/><stop offset=".6" stop-color="#1c8a7c"/><stop offset="1" stop-color="#2f9a6c"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#${g})"/><circle cx="${w*.28}" cy="${h*.36}" r="${u*.12}" fill="#ffd76b" opacity=".5"/><path d="M${w*.42} ${h*.2}q14-14 24 0 10-14 24 0M${w*.47} ${h*.27}q10-10 17 0 7-10 17 0" stroke="#e7fbf3" stroke-width="4" fill="none" opacity=".6"/>
  ${peak(w*.3,h*.88,1.100*k*1.200,'#13716c')}${peak(w*.66,h*.9,1.400*k*1.200,'#0f6664')}${P(`M0 ${h*.78}Q${w*.2} ${h*.68} ${w*.45} ${h*.78}T${w} ${h*.74}V${h}H0z`,'#12705a')}${P(`M0 ${h*.9}Q${w*.3} ${h*.8} ${w*.6} ${h*.9}T${w} ${h*.86}V${h}H0z`,'#0d5a4a')}${leaf(0,h,38,k*1.300,'#1f9a63')}${leaf(0,h,72,k*1.100,'#157a55')}${leaf(w,h,-34,k*1.300,'#1f9a63')}${leaf(w,h,-70,k*1.200,'#157a55')}${leaf(w,h,-8,k*.9,'#2fb377')}`}}};
return T})();
