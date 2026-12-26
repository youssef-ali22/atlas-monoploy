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
/* ---------- Desert Kings: carved sandstone, dunes at dusk ---------- */
desert:{ink:'#4a2413',dim:'#7c4a26',halo:'',road:'#ffe2a6',bg:['#6d2a22','#a8502d'],
 tile(w,h,{fill,corner,own,plate:cc,px}){if(cc){const S=k=>plate(cc,w-k,h-k,px),c=own?'#fff':'#c98f4d';return P(S(0),own?'#0006':'#8d5a2c',`transform="translate(0 ${2.200*px})"`)+P(S(0),own?fill:'#f4deb3')+P(S(5*px),'none',`stroke="${c}" stroke-opacity="${own?.6:.8}" stroke-width="${1.200*px}"`)}const X=w/2,Y=h/2,a=Math.min(w*.5-7,h*.42),f=own?fill:corner?'#e0b273':'#f4deb3';
  return P(rect(w,h,7),f)+P(`M${-X} ${Y-7}V${Y-7}H${X}V${Y-6}Q${X} ${Y} ${X-7} ${Y}H${-X+7}Q${-X} ${Y} ${-X} ${Y-7}z`,'#00000022')+(corner?'':P(`M${-a-3} ${-Y+a*1.300+4}V${-Y+a*.8}Q${-a} ${-Y+a*.35} 0 ${-Y+4}Q${a} ${-Y+a*.35} ${a+3} ${-Y+a*.8}V${-Y+a*1.300+4}`,'none',`stroke="${own?'#fff':'#c98f4d'}" stroke-opacity="${own?.45:.65}" stroke-width="2.500"`))+(own?P(rect(w-5,h-5,5),'none','stroke="#fff" stroke-opacity=".5" stroke-width="2.500"'):'')},
 quiet:['#5a2a1c','#ffe2a6'],group:()=>`fill="#ffdf9e" fill-opacity=".16"`,
 scene(w,h){const u=Math.min(w,h),g='d'+uid++,palm=(x,y,k)=>`<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 0q6-26 0-52" stroke="#3a1710" stroke-width="6" fill="none"/><path d="M0-52q-24-14-36 6 18-8 36-6zM0-52q24-14 36 6-18-8-36-6zM0-52q-14-22-32-18 20 4 32 18zM0-52q14-22 32-18-20 4-32 18zM0-52q0-16 8-24 4 12-8 24z" fill="#3a1710"/></g>`,camel=(x,y,k)=>`<path transform="translate(${x} ${y}) scale(${k})" d="M0 0l2-16-2-9q1-7 7-8 2-9 7-9t7 7q6-2 9 1l6-13q1-5 6-4l7 2-1 4-5 1-5 18q-2 7-7 8l1 18h-3l-3-16-12 1-1 15h-3l-2-15-3 15z" fill="#3a1710"/>`;
  return `<defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b1f22"/><stop offset=".55" stop-color="#a5452b"/><stop offset="1" stop-color="#d98142"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#${g})"/><circle cx="${w*.24}" cy="${h*.42}" r="${u*.17}" fill="#ffb65e" opacity=".55"/>${times(14,i=>`<circle cx="${(i*61.7%97)/97*w}" cy="${(i*i*17.3%36)/100*h}" r="${2+i%3}" fill="#ffe8c0" opacity=".5"/>`)}
  ${P(`M0 ${h*.68}Q${w*.2} ${h*.5} ${w*.45} ${h*.66}T${w} ${h*.58}V${h}H0z`,'#a34a2b')}${P(`M${w*.62} ${h*.64}l${u*.16} ${-u*.17} ${u*.16} ${u*.17}zM${w*.62+u*.24} ${h*.64}l${u*.1} ${-u*.1} ${u*.1} ${u*.1}z`,'#7e3324')}${P(`M0 ${h*.8}Q${w*.25} ${h*.62} ${w*.55} ${h*.78}T${w} ${h*.72}V${h}H0z`,'#8a3a26')}${camel(w*.6,h*.76,u/900)}${camel(w*.6+u*.09,h*.765,u/900)}${camel(w*.6+u*.18,h*.765,u/900)}${P(`M0 ${h*.92}Q${w*.3} ${h*.78} ${w*.6} ${h*.9}T${w} ${h*.86}V${h}H0z`,'#6d2a20')}${palm(w*.9,h*.9,u/520)}${palm(w*.9+u*.09,h*.93,u/700)}`}},
/* ---------- Crown Cities: ivory cards with gold frames on royal green ---------- */
crown:{ink:'#1d2b22',dim:'#7a5c17',halo:'',road:'#f0cf7a',bg:['#0f3325','#0b271d'],
 tile(w,h,{fill,corner,own,plate:cc,px}){if(cc){const c=own?'#fff':'#c9a03f';return P(plate(cc,w,h,px),own?fill:'#fbf6e6')+P(plate(cc,w-5*px,h-5*px,px),'none',`stroke="${c}" stroke-opacity="${own?.8:1}" stroke-width="${1.300*px}"`)}return P(notch(w,h,15),own?fill:corner?'#7a1f33':'#fbf6e6')+P(notch(w-9,h-9,13),'none',`stroke="${own?'#fff':'#c9a03f'}" stroke-opacity="${own?.75:1}" stroke-width="2.500"`)},corner:'#ffe9b0',
 quiet:['#f3e4b8','#c9a03f','#1d2b22','#7a5c17'],group:()=>`fill="none" stroke="#c9a03f" stroke-opacity=".55" stroke-width="2"`,
 scene(w,h){const u=Math.min(w,h),g='c'+uid++,B=h,k=u/760,cx=w*.5;const tower=(x,tw,th,c)=>P(`M${x-tw/2} ${B}V${B-th}h${tw}V${B}z`,c)+P(`M${x-tw*.65} ${B-th}l${tw*.65} ${-tw*1.150} ${tw*.65} ${tw*1.150}z`,'#256b50')+`<path d="M${x} ${B-th-tw*1.150}v${-tw*.6}" stroke="#c9a03f" stroke-width="3"/>`+P(`M${x} ${B-th-tw*1.750}l${tw*.6} ${tw*.18} ${-tw*.6} ${tw*.18}z`,'#a8324a')+P(`M${x-tw*.12} ${B-th*.62}v${-tw*.4}q${tw*.12} ${-tw*.25} ${tw*.24} 0v${tw*.4}z`,'#e9c667','opacity=".55"');const wall=(x,tw,th,c)=>P(`M${x-tw/2} ${B}V${B-th}${times(Math.max(3,Math.round(tw/(46*k))),(i)=>{const q=Math.max(3,Math.round(tw/(46*k))),s=tw/q;return `h${s*.5}v${14*k}h${s*.5}v${-14*k}`})}V${B}z`,c);
  return `<defs><pattern id="${g}" width="120" height="140" patternUnits="userSpaceOnUse"><path d="M60 6q26 30 26 52t-26 40q-26-18-26-40T60 6zM60 34q10 14 0 34-10-20 0-34zM0 76q26 30 26 52M120 76q-26 30-26 52M34 98q-20 6-26 28M86 98q20 6 26 28" fill="none" stroke="#2c6a4e" stroke-width="3"/></pattern><radialGradient id="${g}v"><stop offset="0" stop-color="#1f5a41"/><stop offset="1" stop-color="#103527"/></radialGradient></defs><rect width="${w}" height="${h}" fill="url(#${g}v)"/><rect width="${w}" height="${h}" fill="url(#${g})" opacity=".4"/>
  <g>${wall(cx,w*.96,120*k,'#174f3a')}${tower(cx-w*.4,70*k,210*k,'#174f3a')}${tower(cx+w*.4,70*k,230*k,'#174f3a')}${tower(cx-w*.22,84*k,170*k,'#1c5a43')}${tower(cx+w*.2,84*k,190*k,'#1c5a43')}${wall(cx,w*.5,90*k,'#12412f')}</g>
  <rect x="26" y="26" width="${w-52}" height="${h-52}" fill="none" stroke="#c9a03f" stroke-width="3" opacity=".7"/><rect x="36" y="36" width="${w-72}" height="${h-72}" fill="none" stroke="#c9a03f" stroke-width="1.500" opacity=".5"/>`}},
/* ---------- Neon Lanterns: glowing outlines over a night skyline ---------- */
neon:{ink:'#f4f0ff',dim:'#8ff0ff',halo:'',road:'#ff5fd0',bg:['#0b0820','#120a2e'],
 tile(w,h,{fill,corner,own,k,plate:cc,px}){const c=own?'#fff':corner?'#ffe066':k%2?'#ff4fc4':'#29e0ff';if(cc){const d=plate(cc,w-3*px,h-3*px,px);return P(d,own?fill:'#150f36',`stroke="${c}" stroke-opacity=".28" stroke-width="${4*px}"`)+P(d,own?fill:'#150f36',`stroke="${c}" stroke-width="${1.300*px}"`)}return P(cut(w-6,h-6,14),own?fill:'#150f36',`stroke="${c}" stroke-opacity=".28" stroke-width="9"`)+P(cut(w-6,h-6,14),own?fill:'#150f36',`stroke="${c}" stroke-width="2.500"`)},
 quiet:['#1c1145','#ff5fd0'],group:()=>`fill="none"`,
 scene(w,h){const u=Math.min(w,h),g='n'+uid++,k=u/1000,y=h*.8;const b=(x,bw,bh,c)=>P(`M${x} ${y}v${-bh}h${bw}v${bh}z`,c)+times(Math.floor(bh/(26*k)),r=>times(Math.max(1,Math.floor(bw/(20*k))),q=>(r*7+q*5+(x|0))%4?'':`<path d="M${x+q*20*k+6*k} ${y-bh+r*26*k+9*k}h${9*k}v${9*k}h${-9*k}z" fill="${(r+q)%3?'#ffd76b':'#57e6ff'}" opacity=".75"/>`));const n=Math.ceil(w/(78*k)),lan=(x,yy,s,c)=>`<path d="M${x} 0V${yy}" stroke="#ffffff55" stroke-width="2"/><g transform="translate(${x} ${yy}) scale(${s})"><circle cy="22" r="40" fill="${c}" opacity=".16"/><path d="M-9 0h18v4H-9zM-9 42h18v4H-9z" fill="#ffd76b"/><path d="M-10 4h20q14 18 0 38h-20q-14-20 0-38z" fill="${c}"/><path d="M-4 5q-7 18 0 36M4 5q7 18 0 36" stroke="#0004" stroke-width="2" fill="none"/><path d="M0 46v14" stroke="#ffd76b" stroke-width="3"/></g>`;
  return `<defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b0820"/><stop offset=".8" stop-color="#3a1257"/><stop offset="1" stop-color="#150a33"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#${g})"/><circle cx="${w*.3}" cy="${h*.4}" r="${u*.14}" fill="#ff7ad1" opacity=".28"/>${times(n,i=>b(i*78*k,(52+i*29%30)*k,(110+i*83%190)*k,i%2?'#1a1145':'#231455'))}
  ${P(`M0 ${y}H${w}V${h}H0z`,'#120a2e')}<g stroke="#ff4fc4" stroke-opacity=".5" stroke-width="2.500">${times(5,i=>`<path d="M0 ${y+(h-y)*i*i/20}H${w}"/>`)}${times(15,i=>`<path d="M${w*.5+(i-7)*w*.05} ${y}L${w*.5+(i-7)*w*.17} ${h}"/>`)}</g>${lan(w*.08,h*.12,.9*k*1.600,'#ff5a5f')}${lan(w*.16,h*.05,.7*k*1.600,'#ffab3d')}${lan(w*.25,h*.1,.6*k*1.600,'#ff4fc4')}`}},
/* ---------- Wild Horizon: chunky stickers over jungle and peaks ---------- */
wild:{ink:'#17332a',dim:'#0d6a55',halo:'',road:'#fff1a8',bg:['#0c5a57','#0a4a4c'],
 tile(w,h,{fill,corner,own,plate:cc,px}){if(cc){const d=plate(cc,w-2*px,h-2*px,px);return P(d,'#072f33',`transform="translate(0 ${2.200*px})"`)+P(d,own?fill:'#eaf5d3',`stroke="#fff" stroke-width="${2*px}" stroke-linejoin="round"`)}return P(rect(w,h,26),'#072f33','transform="translate(0 5)"')+P(rect(w-4,h-4,24),own?fill:corner?'#ffc44d':'#eaf5d3',`stroke="${own?'#fff':'#fff'}" stroke-width="5"`)},
 quiet:['#6b3f1f','#fff1a8'],group:()=>`fill="#c7ff9a" fill-opacity=".16"`,
 scene(w,h){const u=Math.min(w,h),g='w'+uid++,k=u/1000,leaf=(x,y,r,s,c)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M0 0C-70-40-84-130 0-230 84-130 70-40 0 0z" fill="${c}"/><path d="M0 0V-215M0-50l-46-34M0-50l46-34M0-95l-52-38M0-95l52-38M0-140l-36-30M0-140l36-30" stroke="#0a4a4c" stroke-width="7" fill="none" opacity=".55"/></g>`,peak=(x,y,s,c)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-190 0L-40-210 0-160 40-250 210 0z" fill="${c}"/><path d="M40-250l46 68-24-8-14 26-20-24-20 22-8 6-0 0z" fill="#e7fbf3" opacity=".8"/><path d="M-40-210l22 28-22-4-14 16-12-6z" fill="#e7fbf3" opacity=".8"/></g>`;
  return `<defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b5c66"/><stop offset=".6" stop-color="#1c8a7c"/><stop offset="1" stop-color="#2f9a6c"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#${g})"/><circle cx="${w*.28}" cy="${h*.36}" r="${u*.12}" fill="#ffd76b" opacity=".5"/><path d="M${w*.42} ${h*.2}q14-14 24 0 10-14 24 0M${w*.47} ${h*.27}q10-10 17 0 7-10 17 0" stroke="#e7fbf3" stroke-width="4" fill="none" opacity=".6"/>
  ${peak(w*.3,h*.88,1.100*k*1.200,'#13716c')}${peak(w*.66,h*.9,1.400*k*1.200,'#0f6664')}${P(`M0 ${h*.78}Q${w*.2} ${h*.68} ${w*.45} ${h*.78}T${w} ${h*.74}V${h}H0z`,'#12705a')}${P(`M0 ${h*.9}Q${w*.3} ${h*.8} ${w*.6} ${h*.9}T${w} ${h*.86}V${h}H0z`,'#0d5a4a')}${leaf(0,h,38,k*1.300,'#1f9a63')}${leaf(0,h,72,k*1.100,'#157a55')}${leaf(w,h,-34,k*1.300,'#1f9a63')}${leaf(w,h,-70,k*1.200,'#157a55')}${leaf(w,h,-8,k*.9,'#2fb377')}`}}};
return T})();
