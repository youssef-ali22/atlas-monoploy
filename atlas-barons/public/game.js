// Screens, map, animation and connection.
{
const E=ENGINE,B=BOARD,A=ART,$=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const col=c=>/^#[0-9a-f]{6}$/i.test(c)?c:'#888888',money=n=>(n<0?'−$':'$')+Math.abs(n).toLocaleString('en-US');
const store={get(k,d){try{const v=localStorage.getItem('atlas.'+k);return v==null?d:JSON.parse(v)}catch{return d}},set(k,v){try{localStorage.setItem('atlas.'+k,JSON.stringify(v))}catch{}},del(k){try{localStorage.removeItem('atlas.'+k)}catch{}}};
const calm=matchMedia('(prefers-reduced-motion:reduce)');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const touch=matchMedia('(pointer:coarse)').matches;
const pf=p=>A.face(p.char,col(p.color),p.face);
const uid=()=>Array.from(crypto.getRandomValues(new Uint8Array(18)),b=>b.toString(16).padStart(2,'0')).join('');
const me={name:store.get('name',''),char:store.get('char',''),face:store.get('face',''),color:store.get('color',E.COLORS[E.rnd(8)]),token:store.get('token','')||uid()};store.set('token',me.token);if(!E.CHARS.includes(me.char))me.char=E.CHARS[E.rnd(E.CHARS.length)];if(!E.FACES.includes(me.face))me.face=E.FACES[0];
let online=false,mode=null,room=null,you=null,st=null,shown=null,queue=[],playing=false,skew=0,vol=store.get('vol',60),kit=store.get('kit','soft'),motion=store.get('motion',!calm.matches),look2='costume',tab='props',unread=false,local=null;
let html={};const put=(id,h)=>{if(html[id]!==h){html[id]=h;$(id).innerHTML=h}};
const toast=m=>{const t=$('toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('on'),3400)};
const show=id=>{for(const s of['home','lobby','game'])$(s).hidden=s!==id;if(id==='game'){resize();stayAwake()}};

/* ---------- sound ---------- */
// Soft mallet notes and small wooden taps through a little room echo. Two kits: soft and wood.
let ac,out,noise;
function audio(){if(ac){ac.resume();return}try{ac=new AudioContext()}catch{return}const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=4800;const cp=ac.createDynamicsCompressor();out=ac.createGain();out.connect(lp).connect(cp).connect(ac.destination);
  const n=ac.sampleRate*.9|0,ir=ac.createBuffer(2,n,ac.sampleRate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,3.500)}const rv=ac.createConvolver(),rg=ac.createGain();rv.buffer=ir;rg.gain.value=.16;out.connect(rv).connect(rg).connect(ac.destination);
  noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
for(const e of['pointerdown','touchend','click'])addEventListener(e,audio,{capture:true,passive:true});
const ready=()=>{if(!ac||!vol||document.hidden)return false;out.gain.value=vol/100;return true};
function part(f,t,d,v,type='sine'){const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime+t;o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(v,n+.008);g.gain.exponentialRampToValueAtTime(.0005,n+d);o.connect(g).connect(out);o.start(n);o.stop(n+d+.02)}
const ding=(f,t=0,v=.16,d=.7)=>{if(!ready())return;if(kit==='wood'){part(f/2,t,d*.45,v*1.300);part(f*2,t,.09,v*.35);part(f/2*3.930,t,.05,v*.25)}else{part(f,t,d,v);part(f*2,t,d*.5,v*.22);part(f*4,t,.1,v*.08)}};
const tap=(t=0,f=900,v=.3,d=.045)=>{if(!ready())return;const b=ac.createBufferSource(),q=ac.createBiquadFilter(),g=ac.createGain(),n=ac.currentTime+t;b.buffer=noise;q.type='bandpass';q.frequency.value=f;q.Q.value=4;g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+d);b.connect(q).connect(g).connect(out);b.start(n,Math.random()*.5,d+.02)};
const swish=(t=0,d=.35)=>{if(!ready())return;const b=ac.createBufferSource(),q=ac.createBiquadFilter(),g=ac.createGain(),n=ac.currentTime+t;b.buffer=noise;q.type='bandpass';q.Q.value=1.200;q.frequency.setValueAtTime(500,n);q.frequency.exponentialRampToValueAtTime(2600,n+d);g.gain.setValueAtTime(.001,n);g.gain.linearRampToValueAtTime(.12,n+d*.5);g.gain.exponentialRampToValueAtTime(.001,n+d);b.connect(q).connect(g).connect(out);b.start(n,0,d+.05)};
const C5=523.250,D5=587.330,E5=659.250,G5=783.990,A5=880,C6=1046.500,G4=392,E4=329.630,D4=293.660,C4=261.630,A3=220;
const SND={dice(){let t=0;for(let i=0;i<9;i++){tap(t,700+Math.random()*900,.34-.02*i,.05);t+=.07+i*.018}},step(i){tap(0,620,.22,.04);ding([C5,D5,E5,G5,A5,C6][i%6],0,.05,.25)},land(){ding(G4,0,.12,.5);ding(C5,.09,.12,.6)},
  up(){ding(G5,0,.11,.5);ding(C6,.1,.13,.8)},down(){ding(E4,0,.15,.5);ding(C4,.16,.15,.8)},buy(){ding(C5,0,.13);ding(E5,.1,.13);ding(G5,.2,.15,.9)},build(){tap(0,500,.4);tap(.17,560,.4);ding(E5,.36,.13)},
  card(){swish();ding(D5,.24,.12);ding(A5,.36,.12,.9)},jail(){ding(D4,0,.16,.7);ding(A3,.28,.18,1.100)},turn(){ding(E5,0,.12);ding(A5,.15,.14,.9)},bid(){tap(0,1000,.3);ding(G5,.02,.08,.3)},event(){[C5,G5,E5,C6].forEach((f,i)=>ding(f,i*.13,.12,.9))},
  win(){[C5,E5,G5,C6,G5,C6].forEach((f,i)=>ding(f,i*.17,.16,1.200))},bust(){[E5,D5,C5,G4].forEach((f,i)=>ding(f,i*.24,.13,.9))}};

/* ---------- map ---------- */
const svg=$('map'),NS='http://www.w3.org/2000/svg';let builtFor='',BD=B.boards.classic,shape='',upright=false,box={w:1000,h:700};
const IN={t:[0,1],b:[0,-1],l:[1,0],r:[-1,0]};// from a tile towards the middle of the board
// Lays the board out to fill a W x H area exactly. Long names get wider boxes, so all names share one large size.
const SETW=.47;// average letter width of the board font
const words=n=>n.length>8&&n.includes(' ')?[n.slice(0,n.lastIndexOf(' ')),n.slice(n.lastIndexOf(' ')+1)]:[n];
function arrange(b,W,H,z){const T=b.tiles,ci=['start','prison','vacation','jail'].map(k=>T.findIndex(t=>t.t===k)),rot=H>W?1:0,at=k=>(k+rot)%4;const M=W<950?8:12,IN=4,G=W<950?12:17,DS=Math.max(W<950?152:132,Math.min(200,W*.088)),sides=ci.map((c,k)=>T.slice(c+1,k<3?ci[k+1]:b.n));
  const gaps=s=>[G,...s.slice(1).map((t,i)=>t.cc&&t.cc===s[i].cc?IN:G),G],sum=a=>a.reduce((x,y)=>x+y,0),AW=W-2*DS-2*M;
  const need=t=>Math.max(5,t.cc||t.price?Math.max(...words(short(t.name)).map(x=>x.length)):0),PAD=11;
  // letter size that lets the fuller of the two rows fit
  const rows=[0,1,2,3].filter(k=>at(k)%2===0),fit=Math.min(...rows.map(k=>(AW-sum(gaps(sides[k]))-PAD*sides[k].length)/(sum(sides[k].map(need))*SETW)));
  b.fs=Math.min(36,fit);b.upName=fit*z<8.500;const DT=b.upName?(H>1500?242:205):158;const AH=H-2*DT-2*M;
  const corner=[[M+DS/2,M+DT/2],[W-M-DS/2,M+DT/2],[W-M-DS/2,H-M-DT/2],[M+DS/2,H-M-DT/2]];
  const set=(t,x,y,w,h,s)=>Object.assign(t,{x,y,w,h,s});
  sides.forEach((s,k)=>{const f=at(k),c=corner[f],g=gaps(s),L=f%2?AH:AW,room=L-sum(g);set(T[ci[k]],...c,DS,DT,'c');const wt=f%2||b.upName?s.map(()=>1):s.map(t=>PAD+need(t)*SETW*b.fs),tw=sum(wt);let p=0;
    s.forEach((t,i)=>{const u=room*wt[i]/tw;p+=g[i];const m=p+u/2;p+=u;if(f===0)set(t,M+DS+m,M+DT/2,u,DT,'t');else if(f===1)set(t,W-M-DS/2,M+DT+m,DS,u,'r');else if(f===2)set(t,W-M-DS-m,H-M-DT/2,u,DT,'b');else set(t,M+DS/2,H-M-DT-m,DS,u,'l')})});
  const inner=t=>[t.x+IN2[t.s][0]*t.w/2,t.y+IN2[t.s][1]*t.h/2];
  for(const rd of b.roads){const A=T[rd.from],C=T[rd.to],a=inner(A),c=inner(C),da=IN2[A.s],dc=IN2[C.s],n=128;const hug=[[a[0]+da[0]*n,a[1]+da[1]*n],[da[0]?a[0]+da[0]*n:c[0]+dc[0]*n,da[1]?a[1]+da[1]*n:c[1]+dc[1]*n],[c[0]+dc[0]*n,c[1]+dc[1]*n]];for(const j of[0,2])if(Math.abs(hug[1][0]-hug[j][0])<132&&Math.abs(hug[1][1]-hug[j][1])<70)hug[1][1]+=Math.sign(hug[2-j][1]-hug[1][1])*76;
    rd.ids.forEach((id,i)=>{const v=(i+1)/4,q=rot||H<1250?hug[i]:[a[0]+(c[0]-a[0])*v,a[1]+(c[1]-a[1])*v];set(T[id],q[0],q[1],122,62,'q')})}
  Object.assign(b,{W,H,DS:DS+M,DT:DT+M});upright=!!rot}
const IN2={t:[0,1],b:[0,-1],l:[1,0],r:[-1,0]};
function boardBack(b,roads,ids){const T=b.tiles;let s='',main='';
  for(let i=0;i<b.n;i++){const p=T[i],q=T[(i+1)%b.n];main+=`M${p.x} ${p.y}L${q.x} ${q.y}`}
  s+=`<path d="${main}" stroke="#8f7fd6" stroke-width="7" stroke-dasharray="1 13" stroke-linecap="round" fill="none"/>`;
  if(roads)for(const r of b.roads){const c=[r.from,...r.ids,r.to].map(i=>T[i]);s+=`<path d="M${c.map(t=>t.x+' '+t.y).join('L')}" fill="none" stroke="#ffd45c" stroke-width="6" stroke-dasharray="1 14" stroke-linecap="round"/>`}
  for(const cc of b.countries){const g=T.filter(t=>t.cc===cc),x0=Math.min(...g.map(t=>t.x-t.w/2)),x1=Math.max(...g.map(t=>t.x+t.w/2)),y0=Math.min(...g.map(t=>t.y-t.h/2)),y1=Math.max(...g.map(t=>t.y+t.h/2)),p=6;s+=`<rect ${ids?`id="cc-${cc}"`:''} x="${x0-p}" y="${y0-p}" width="${x1-x0+2*p}" height="${y1-y0+2*p}" rx="15" fill="#fff" fill-opacity=".09"/>`}
  return s}
function buildMap(st){const key=[st.set.map,st.set.roads,shape].join();if(builtFor===key)return;builtFor=key;const b=BD=E.board(st),z=Math.max(.36,Math.min(.85,Math.min(box.w,box.h)/1500));arrange(b,box.w/z,box.h/z,z);b.z=z;svg.setAttribute('viewBox',`0 0 ${b.W} ${b.H}`);const roads=st.set.roads;let s=boardBack(b,roads,true);
  b.tiles.forEach((t,i)=>{if(t.side&&!roads)return;s+=`<g class="tile" data-t="${i}" id="t${i}" transform="translate(${t.x} ${t.y})"></g>`});
  svg.innerHTML=s+'<g id="mark"></g><g id="hl"></g><g id="toks"></g>';tileCache={}}
let tileCache={},tokPos={};
const short=n=>n.replace(' Airport','');
const txt=(x,y,t,z,f='#fff',o='')=>`<text x="${x}" y="${y}" text-anchor="middle" font-size="${z}" font-weight="900" fill="${f}" ${o}>${esc(t)}</text>`;
const EDGE='stroke="#0007" stroke-width="2.500" paint-order="stroke"';
const size=(t,w,max)=>Math.min(max,w/(Math.max(2,t.length)*SETW));
// One box. The flag sits in the upper half; an owned box is filled with its owner's colour.
const INK='stroke="#120c2ab0" stroke-width="3.500" paint-order="stroke" stroke-linejoin="round"';
function tileSvg(T,o,foot,oc,fs=30,upName=false){const w=T.w,h=T.h,X=w/2,Y=h/2,q=o?INK:'',dim=o?'#fff':'#d5cdf5';let s='';
  if(T.t==='quiet')return `<rect x="${-X}" y="${-Y}" width="${w}" height="${h}" rx="31" fill="#241c45" stroke="#ffd45c" stroke-width="2.500"/>${txt(0,-3,T.name,size(T.name,104,23))}${txt(0,21,(T.amt>0?'+':'−')+'$'+Math.abs(T.amt),23,T.amt>0?'#7ee8ae':'#ff9d88')}`;
  const ico=(x,y,k)=>`<g transform="translate(${x-20*k} ${y-20*k}) scale(${k})">${A.I[A.icon(T)]}</g>`,flag=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r+2.500}" fill="#fff"/><image href="${FLAGS[T.cc]}" x="${x-r}" y="${y-r}" width="${2*r}" height="${2*r}"/>`;
  if(T.s==='c')return `<rect x="${-X}" y="${-Y}" width="${w}" height="${h}" rx="18" fill="#463c78"/>${ico(0,-16,Math.min(2,(h-62)/40))}${txt(0,Y-16,T.name,size(T.name,w-14,34))}`;
  s=`<rect x="${-X}" y="${-Y}" width="${w}" height="${h}" rx="11" fill="#332a5c"/>`;
  if(o)s+=`<rect x="${-X}" y="${-Y}" width="${w}" height="${h}" rx="11" fill="${oc}" ${o.m?'fill-opacity=".35"':''}/>${o.m?'':`<rect x="${-X+2}" y="${-Y+2}" width="${w-4}" height="${h-4}" rx="9" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2.500"/>`}`;
  const nm=short(T.name),n=o?o.h:0,houses=(cx,y,room)=>{if(!n||n===6)return '';if(n===5){const k=Math.min(1.400,room/22);return `<g transform="translate(${cx-10*k} ${y}) scale(${k})">${A.hotel(0,0)}</g>`}const k=Math.min(1.300,room/(n*14));return Array.from({length:n},(_,i)=>`<g transform="translate(${cx+(i-(n-1)/2)*14*k-6*k} ${y}) scale(${k})">${A.house(0,0,'#17a35c')}</g>`).join('')};
  if(T.s==='t'||T.s==='b'){
    if(upName){const r=Math.min(18,X-3);s+=T.cc?flag(0,-Y+r+6,r-1):ico(0,-Y+r+5,r/19);const f=o&&o.m?'M':foot;const z=Math.min(w*.74,34,(h-2*r-(f?40:16))/(nm.length*SETW));s+=`<text transform="translate(${z*.34} ${(2*r+8-(f?28:0))/2}) rotate(-90)" text-anchor="middle" font-size="${z}" fill="#fff" ${q}>${esc(nm)}</text>`;if(f)s+=txt(0,Y-8,f.replace('Dice × ','×'),size(f.replace('Dice × ','×'),w-3,25),dim,q);if(n&&n<6)s+=n===5?houses(0,-Y-6,w-4):houses(0,-Y-5,w)}
    else{const L=words(nm),z=Math.min(fs,...L.map(t=>size(t,w-7,36)));s+=T.cc?flag(0,-Y+38,18):ico(0,-Y+36,1.200);const mid=foot?-Y+92:-Y+100;L.forEach((t,i)=>s+=txt(0,mid+z*.34+(i-(L.length-1)/2)*z*.95,t,z,'#fff',q));if(foot)s+=txt(0,Y-10,foot,size(foot,w-8,27),dim,q);s+=houses(0,-Y+3,w-8)}}
  else{const L=w-14;
    if(h<64){s+=T.cc?flag(-X+20,0,Math.min(14,Y-5)):ico(-X+20,0,.8);s+=txt(18,9,nm,size(nm,w-48,27),'#fff',q);s+=houses(-X+20,-Y-3,34)}
    else{const row=-Y+h*.29,r=Math.min(18,h*.21),f=o&&o.m&&w<168?'M':foot,z=size(nm,L,Math.min(36,h*.43));const fz=Math.min(27,h*.3),fw=f.length*SETW*fz;
      if(T.cc){s+=flag(-X+r+9,row,r)+(f?txt(X-8-fw/2,row+fz*.34,f,Math.min(fz,size(f,L-2*r-8,27)),dim,q):'')+txt(0,Y-h*.13,nm,z,'#fff',q)+houses((-X+2*r+16+X-fw-12)/2,row-7,Math.max(16,w-2*r-fw-30))}
      else if(f)s+=ico(-X+r+9,row,r/17)+txt(X-8-Math.min(fw,L-2*r-8)/2,row+fz*.34,f,Math.min(fz,size(f,L-2*r-8,27)),dim,q)+txt(0,Y-h*.13,nm,z,'#fff',q);
      else s+=ico(-X+27,0,Math.min(1.100,h/52))+txt(24,z*.3,nm,size(nm,w-62,Math.min(30,h*.43)),'#fff',q)}}
  if(n===6){const k=IN[T.s],v=T.s==='t'||T.s==='b';s+=`<g transform="translate(${v?-36:k[0]>0?X+2:-X-70} ${v?(k[1]>0?Y+2:-Y-68):-36}) scale(1.150)">${A.L[T.cc]}</g>`}
  return s}
function drawTiles(st){const b=E.board(st);b.tiles.forEach((T,i)=>{const g=$('t'+i);if(!g)return;const o=st.own[i],key=o?[o.o,o.h,o.m,o.m?0:E.rentOf(st,i,1)].join():'';if(tileCache[i]===key)return;tileCache[i]=key;
  g.innerHTML=tileSvg(T,o,o?(o.m?'Mortgaged':T.t==='company'?'Dice × '+E.rentOf(st,i,1):'$'+E.rentOf(st,i,1)):T.price?'$'+T.price:'',o&&col(st.players[o.o].color),b.fs,b.upName)});
  for(const cc of b.countries){const g=E.groupOf(st,cc),o=st.own[g[0]],p=$('cc-'+cc);if(!p)continue;const full=o&&E.ownsAll(st,o.o,cc);p.setAttribute('stroke',full?col(st.players[o.o].color):'none');p.setAttribute('stroke-width',6)}}
const EDGE_OUT=26;
function spot(st,i,pos){const T=E.tile(st,pos),here=st.players.map((p,k)=>k).filter(k=>!st.players[k].out&&(tokPos[k]??st.players[k].pos)===pos),n=here.length||1,k=Math.max(0,here.indexOf(i)),d=IN[T.s]||[0,0];const v=d[0]!==0,off=(k-(n-1)/2)*Math.min(44,(v?96:130)/n);
  return{x:T.x+d[0]*(T.w/2+EDGE_OUT)+(v?0:off),y:T.y+d[1]*(T.h/2+EDGE_OUT)+(v?off:0)}}
// A glowing ring in the player's colour around the space they stand on.
function mark(s,i,pos){const m=$('mark'),p=s.players[i];if(!m)return;if(!p||p.out||s.phase==='over'){m.innerHTML='';return}const T=E.tile(s,pos),k=pos+p.color;if(m.dataset.k===k)return;m.dataset.k=k;m.innerHTML=`<rect class="glow" x="${T.x-T.w/2-6}" y="${T.y-T.h/2-6}" width="${T.w+12}" height="${T.h+12}" rx="19" fill="none" stroke="${col(p.color)}" stroke-width="16" opacity=".4"/><rect x="${T.x-T.w/2-4}" y="${T.y-T.h/2-4}" width="${T.w+8}" height="${T.h+8}" rx="17" fill="none" stroke="#fff" stroke-width="5"/>`}
function drawTokens(st){const g=$('toks');st.players.forEach((p,i)=>{let e=$('k'+i);if(p.out){e&&e.remove();return}const key=[p.char,p.color,p.face].join();if(!e||e.dataset.c!==key){e&&e.remove();e=document.createElementNS(NS,'g');e.id='k'+i;e.dataset.c=key;e.style.pointerEvents='none';e.innerHTML=`<g class="body"><g class="idle">${pf(p).replace('<svg','<svg x="-36" y="-42" width="72" height="72"')}</g></g><g class="cnt" display="none"><circle cy="-52" r="17" fill="#fff" stroke="${col(p.color)}" stroke-width="5"/><text y="-45" text-anchor="middle" font-size="21" font-weight="900" fill="#1c1537"></text></g>`;g.append(e)}
    const s=spot(st,i,tokPos[i]??p.pos);e.setAttribute('transform',`translate(${s.x} ${s.y})`);e.classList.toggle('now',i===st.turn&&st.phase!=='over');if(i===st.turn&&g.lastChild!==e)g.append(e)});mark(st,st.turn,tokPos[st.turn]??st.players[st.turn].pos)}
// The board fills the whole area; the controls sit in the space it leaves in the middle.
function resize(){const r=$('mapwrap').getBoundingClientRect(),g=st||shown;if(!r.width||!g)return;box={w:r.width,h:r.height};const now=Math.round(box.w)+'x'+Math.round(box.h);if(now!==shape||builtFor.split(',')[0]!==g.set.map){shape=now;buildMap(g);if(st){drawTiles(st);drawTokens(st)}}
  const b=BD,z=b.z,iw=box.w-2*b.DS*z-16,ih=box.h-2*b.DT*z-16;Object.assign($('middle').style,{left:b.DS*z+8+'px',top:b.DT*z+8+'px',width:iw+'px',height:ih+'px'});
  const c=$('game').classList;c.toggle('short',ih<360);c.toggle('tight',ih<500||iw<430);c.toggle('small',iw<270)}
addEventListener('resize',resize);new ResizeObserver(resize).observe($('mapwrap'));
svg.addEventListener('click',e=>{const t=e.target.closest('.tile');if(!t||!st)return;const i=+t.dataset.t;if(st.phase==='choose'&&mine(st.turn)&&st.pend.opts.includes(i))return send({k:'choose',i:st.pend.opts.indexOf(i)});deed(i)});

/* ---------- playing back what happened ---------- */
const speed=()=>document.hidden?0:queue.length>10?.15:E.PACE[st&&st.set.pace]||1,wait=ms=>{const s=speed();return s?sleep(ms*s):null};
function receive(m){if(m.now)skew=m.now-Date.now();queue.push(m);if(!playing)playAll()}
async function playAll(){playing=true;while(queue.length){const m=queue.shift();try{await play(m)}catch(e){console.error(e)}}playing=false;render()}
async function play(m){const first=!st;const old=st;if(first||old.set.map!==m.st.set.map){st=m.st;tokPos={}}
  if($('game').hidden)show('game');resize();
  if(old&&m.fx.length&&m.fx[0].k!=='cash')dockBusy(m);
  for(const p in m.st.players)if(old&&old.players[p])tokPos[p]=tokPos[p]??old.players[p].pos;
  cash=st.players.map(p=>p.cash);const F=m.fx;
  for(let i=0;i<F.length;i++){if(F[i].done)continue;
    // money that belongs to a message moves while the message is on screen
    if(NOTES.has(F[i].k))for(let j=i+1;j<F.length&&['cash','dice','move','land'].includes(F[j].k);j++){if(F[j].k!=='cash')break;F[j].done=1;effect(F[j],m.st,F,j)}
    await effect(F[i],m.st,F,i)}
  tokPos={};st=m.st;render()}
const NOTES=new Set(['say','rent','card','buy','deal']);let cash=[];
function dockBusy(m){if(m.fx.some(f=>['dice','move','fly','jail','card'].includes(f.k))){put('acts','<p>…</p>');put('deal','')}}
async function glide(i,to,s,ms,hop,left){const e=$('k'+i);if(!e)return;const a=spot(s,i,tokPos[i]??s.players[i].pos);tokPos[i]=to;const b=spot(s,i,to),k=speed(),body=e.querySelector('.body'),cnt=e.querySelector('.cnt');if(!k)return;
  if(left!=null){cnt.setAttribute('display','');cnt.querySelector('text').textContent=left}
  if(!motion){e.setAttribute('transform',`translate(${b.x} ${b.y})`);mark(s,i,to);await sleep(ms*k);return}
  const t0=performance.now(),d=ms*k*.8;await new Promise(r=>{const f=n=>{const u=Math.min(1,(n-t0)/d),q=u<.5?2*u*u:1-2*(1-u)*(1-u),up=Math.sin(u*Math.PI);e.setAttribute('transform',`translate(${a.x+(b.x-a.x)*q} ${a.y+(b.y-a.y)*q-up*hop})`);const sy=1+.12*up,tilt=Math.sign(b.x-a.x)*up*7;body.setAttribute('transform',`translate(0 28) rotate(${tilt}) scale(${2-sy} ${sy}) translate(0 -28)`);u<1?requestAnimationFrame(f):r()};requestAnimationFrame(f)});
  mark(s,i,to);puff(b);const t1=performance.now(),d2=ms*k*.2;await new Promise(r=>{const f=n=>{const u=Math.min(1,(n-t1)/d2),q=Math.sin(u*Math.PI)*.16;body.setAttribute('transform',`translate(0 28) scale(${1+q} ${1-q}) translate(0 -28)`);u<1?requestAnimationFrame(f):r()};requestAnimationFrame(f)});body.removeAttribute('transform')}
function puff(p){const g=document.createElementNS(NS,'ellipse');g.setAttribute('cx',p.x);g.setAttribute('cy',p.y+28);g.setAttribute('class','puff');$('hl').append(g);setTimeout(()=>g.remove(),600)}
// The coloured message under the dice: who, what happened, how much. It never blocks the buttons.
let noteT=0;const MORE=new Set(['say','rent','card','jail','land','buy','deal','move','fly','event','bust']);
function note(p,{ic,big,m,a,sub},ms,F,n){const P=st.players[p],c=P?col(P.color):'#5d4fa0';put('msg',`<div class="msg" style="--c:${c}"><div class="mh">${P?pf(P):A.svg('surprise')}</div><div class="mb"><b class="tag2" style="background:var(--c)">${P?esc(P.name):'World news'}</b><p>${m}</p>${sub?`<small>${sub}</small>`:''}</div>${a?`<strong class="${a>0?'plus':'minus'}">${a>0?'+':'−'}$${Math.abs(a).toLocaleString('en-US')}</strong>`:big||(ic&&P?A.svg(ic):'')}<button class="x" data-do="skip" aria-label="Close">✕</button></div>`);
  const k=speed();clearTimeout(noteT);noteT=setTimeout(()=>put('msg',''),Math.max(600,ms*k*1.150));
  // wait only when something else is about to happen in the same move
  return F.slice(n+1).some(f=>!f.done&&MORE.has(f.k))?wait(Math.min(ms,2300)):null}
const nameC=(s,i)=>`<span class="tag2" style="background:${col(s.players[i].color)}">${esc(s.players[i].name)}</span>`;
const flagOr=T=>T.cc?{big:`<img alt="" src="${FLAGS[T.cc]}">`}:{ic:A.icon(T)};
async function effect(f,s,F=[],n=0){const v=speed(),t=E.TIME;switch(f.k){
  case 'dice':SND.dice();rollTo(f.d);await wait(t.dice*.75);put('acts',`<p>${nameC(s,f.p)} rolled <b class="sum">${f.d[0]+f.d[1]}</b></p>`);put('deal','');await wait(t.dice*.25);break;
  case 'move':{const L=f.path.length;for(let i=0;i<L;i++){if(v)SND.step(i);await glide(f.p,f.path[i],s,t.step,34,L-i-1||null)}const c=$('k'+f.p)?.querySelector('.cnt');c&&c.setAttribute('display','none');drawTokens(s);break}
  case 'fly':swish();await glide(f.p,f.to,s,t.fly,150);break;
  case 'jail':SND.jail();await glide(f.p,f.to,s,t.fly,70);await note(f.p,{ic:'prison',m:'goes to prison'},t.jail,F,n);break;
  case 'land':{if(v)SND.land();mark(s,f.p,f.t);if(E.told(F,n)||E.tile(s,f.t).t==='start'){await wait(500);break}const T=E.tile(s,f.t),o=st.own[f.t]||s.own[f.t];if(T.price&&!o&&mine(f.p)&&!s.players[f.p].bot){put('msg','');await wait(350);break}await note(f.p,{...flagOr(T),m:T.t==='prison'?'is just visiting prison':`landed on <b>${esc(T.name)}</b>`,sub:o?(o.o===f.p?'Their own property':o.m?'Mortgaged, so no rent':'No rent this time'):T.price?`For sale: $${T.price}`:''},t.land,F,n);break}
  case 'say':await note(f.p,{ic:f.ic,m:esc(f.m),a:f.a},t.say,F,n);break;
  case 'rent':{const T=E.tile(s,f.t);await note(f.p,{...flagOr(T),m:`pays rent to ${nameC(s,f.to)}`,a:-f.a,sub:esc(T.name)},t.rent,F,n);break}
  case 'card':SND.card();await note(f.p,{ic:f.deck,m:`<b>${f.deck==='treasure'?'Treasure':'Surprise'}</b><br>${esc(f.m)}`},t.card,F,n);break;
  case 'event':SND.event();await note(-1,{ic:'surprise',m:`${f.soon?'Next round: ':''}<b>${E.EVENTS[f.ev.k].n}</b>`,sub:esc(E.evText(f.ev))},t.event,F,n);break;
  case 'buy':{SND.buy();const T=E.tile(s,f.t);await note(f.p,{...flagOr(T),m:`${f.won?'wins the auction for':'buys'} <b>${esc(T.name)}</b>`,a:-f.a},t.buy,F,n);break}
  case 'deal':SND.buy();await note(f.p,{m:`made a trade with ${nameC(s,f.to)}`},t.deal,F,n);break;
  case 'bust':SND.bust();await note(f.p,{ic:'jail',m:'is bankrupt and out of the game'},t.bust,F,n);break;
  case 'cash':{if(!v)break;f.a>0?SND.up():SND.down();cash[f.p]+=f.a;const e=document.querySelector(`.pl[data-p="${f.p}"]`);if(e){const b=e.querySelector('.money');b.textContent=money(cash[f.p]);html.players='';const d=document.createElement('span');d.className='float '+(f.a>0?'p':'m');d.textContent=(f.a>0?'+':'−')+'$'+Math.abs(f.a);e.append(d);setTimeout(()=>d.remove(),2200)}break}
  case 'build':SND.build();break;case 'bid':SND.bid();break;
  case 'auction':break;
  case 'turn':if(mine(f.p)&&!s.players[f.p].bot){SND.turn();try{navigator.vibrate&&navigator.vibrate(60)}catch{}}break;
  case 'win':SND.win();if(motion)confetti();break}}
function confetti(){const d=document.createElement('div');d.className='confetti';d.innerHTML=Array.from({length:70},()=>`<i style="left:${E.rnd(100)}%;background:${E.COLORS[E.rnd(8)]};animation-delay:${E.rnd(1500)}ms"></i>`).join('');document.body.append(d);setTimeout(()=>d.remove(),5500)}
const PIP={1:[5],2:[1,9],3:[1,5,9],4:[1,3,7,9],5:[1,3,5,7,9],6:[1,3,4,6,7,9]},ROT={1:[0,0],6:[0,180],2:[0,-90],5:[0,90],3:[-90,0],4:[90,0]};let spin=[0,0];
function dieHtml(z){const f=(n,t)=>`<i style="transform:${t} translateZ(${z}px)">${PIP[n].map(p=>`<b style="grid-area:${Math.ceil(p/3)}/${(p-1)%3+1}"></b>`).join('')}</i>`;return f(1,'')+f(6,'rotateY(180deg)')+f(2,'rotateY(90deg)')+f(5,'rotateY(-90deg)')+f(3,'rotateX(90deg)')+f(4,'rotateX(-90deg)')}
function rollTo(d,still){const D=$('dice');if(!D.firstChild){const z=parseFloat(getComputedStyle($('dice')).getPropertyValue('--z'))||23;D.innerHTML=`<div class="die">${dieHtml(z)}</div><div class="die">${dieHtml(z)}</div>`}
  [...D.children].forEach((e,i)=>{if(!still)spin[i]+=2;const r=ROT[d[i]];e.style.transform=`rotateX(${-14+r[0]+360*spin[i]}deg) rotateY(${(d[i]===3||d[i]===4?0:16)+r[1]+360*(spin[i]>>1)}deg)`})}

/* ---------- who am I ---------- */
const mine=i=>!!st&&st.players[i]&&!st.players[i].out&&(mode==='local'?!st.players[i].bot:st.players[i].id===you&&!st.players[i].bot);
const my=()=>{const l=st.players.map((_,i)=>i).filter(mine);return l.includes(st.turn)?st.turn:l.length?l[0]:-1};
function send(a,as){if(mode==='local'){const i=as??my();const e=E.act(st0(),i,a,Date.now());if(e)toast(e);else localPush()}else net({t:'act',a})}

/* ---------- game screen ---------- */
function render(){if(!st||$('game').hidden)return;buildMap(st);drawTiles(st);drawTokens(st);rollTo(st.dice,true);const i=my();
  const live=st.ev&&st.round>=st.ev.from;put('topbar',`<button class="chip" data-do="menu">Menu</button><span class="chip">Round ${st.round}${st.set.rounds?'/'+st.set.rounds:''}</span>${st.set.pot?`<span class="chip" title="Vacation pot">Pot <span class="money">${money(st.pot)}</span></span>`:''}<span class="chip" id="clock" hidden></span>${st.ev?`<span class="chip ${live?'ev':'soon'}">${live?'':'Next round: '}${esc(E.evText(st.ev))}</span>`:''}`);
  put('players',st.players.map((p,k)=>{const ts=Object.keys(st.own).filter(t=>st.own[t].o===k).length,full=E.board(st).countries.filter(c=>E.ownsAll(st,k,c));const badge=p.out?'Bankrupt':p.jail?'In prison':p.skip?'On vacation':'';return `<button class="pl ${k===st.turn&&st.phase!=='over'?'now':''} ${p.out?'out':''}" style="--c:${col(p.color)}" data-p="${k}" data-do="player">${pf(p)}<span class="nm">${esc(p.name)}${k===i&&mode!=='local'?' (you)':''}</span><span class="money ${p.cash<0?'neg':''}">${money(p.cash)}</span><span class="inf">${badge?`<em>${badge}</em>`:`${ts} ${ts===1?'property':'properties'}`}${full.map(c=>`<img alt="${B.country[c][0]}" title="Owns all of ${B.country[c][0]}" src="${FLAGS[c]}">`).join('')}</span></button>`}).join(''));
  {const p=st.players[st.turn],T=E.tile(st,p.pos);put('here',st.phase==='over'?'':`<button class="here" style="--c:${col(p.color)}" data-deed="${p.pos}">${pf(p)}<span><b>${esc(p.name)}</b> on ${esc(short(T.name))}</span>${T.cc?`<img alt="" src="${FLAGS[T.cc]}">`:A.svg(A.icon(T))}</button>`)}
  dock();side();if(openDeed!=null)deed(openDeed);if(tr)tradeDlg();if(st.phase==='over'&&!overSeen)overDlg()}
// Roll and End turn are the big button. Anything you must decide shows as a card under it.
function dock(){const t=st.turn,p=st.players[t],n=esc(p.name);let h='',d='';const B_=(a,l,c='',dis)=>`<button class="${c}" data-a='${JSON.stringify(a)}' ${dis?'disabled':''}>${l}</button>`;
  const card=(c,pic,title,sub,btns)=>`<div class="deal" style="--c:${c}"><div class="dt">${pic}<div><b>${title}</b><small>${sub}</small></div></div><div class="row">${btns}</div></div>`,pic=T=>T.cc?`<img alt="" src="${FLAGS[T.cc]}">`:A.svg(A.icon(T)),mc=col(p.color);
  if(st.phase==='over')h=`<button class="go" data-do="results">See results</button>`;
  else if(st.phase==='auction'){const a=st.auction,T=E.tile(st,a.t),ms=st.players.map((_,i)=>i).filter(mine);h='<p>Auction</p>';
    d=`<div class="deal auc" style="--c:${a.by>=0?col(st.players[a.by].color):'#5d4fa0'}"><div class="dt">${pic(T)}<div><b>${esc(short(T.name))}</b><small>${a.by>=0?`${esc(st.players[a.by].name)} is winning`:'Price $'+T.price+', no bids'}</small></div><strong>${money(a.bid)}</strong></div><div class="bar"><i id="abar"></i></div>${ms.map(i=>`${ms.length>1?`<small>${esc(st.players[i].name)}, ${money(st.players[i].cash)}</small>`:''}<div class="btns">${[2,10,100].map(v=>`<button class="${v===10?'go':''}" data-bid="${v}" data-as="${i}" ${a.by===i||st.players[i].cash<a.bid+v?'disabled':''}>+$${v}</button>`).join('')}</div>`).join('')}</div>`}
  else if(!mine(t))h=`<p>${({buy:'Thinking about buying',choose:'Choosing a road',fly:'At the airport',end:'Finishing the turn',roll:'About to roll'})[st.phase]||'Playing'}…</p>`;
  else if(p.cash<0){h='<p>You are in debt</p>';d=card(mc,A.svg('tax'),`You owe ${money(-p.cash)}`,'Sell buildings, mortgage or trade','<button data-tab="props" class="go">My properties</button><button data-do="bankrupt">Give up</button>')}
  else if(st.phase==='roll'){h=B_({k:'roll'},st.again?'Roll again':'Roll the dice','go');if(p.jail)d=card(mc,A.svg('prison'),`Prison, turn ${p.jail} of 3`,'Roll a double to leave free',B_({k:'bail'},'Pay $'+E.BAIL,'',p.cash<E.BAIL)+(p.cards?B_({k:'pardon'},'Pardon card'):''))}
  else if(st.phase==='buy'){const T=E.tile(st,st.pend.t);h='<p>Buy or auction</p>';d=card(mc,pic(T),esc(short(T.name)),p.cash<T.price?`$${T.price}. Mortgage, sell or trade to afford it`:T.t==='city'?`Rent from $${T.rent[0]}`:T.t==='airport'?'Rent from $25':'Rent: dice × 4',B_({k:'buy'},'Buy $'+T.price,'go',p.cash<T.price)+B_({k:'pass'},st.set.auction?'Auction':'Skip'))}
  else if(st.phase==='choose'){const r=E.board(st).roads.find(r=>r.ids[0]===st.pend.opts[1]);h='<p>Choose your road</p>';d=card(mc,A.svg('quiet'),`${st.pend.left} ${st.pend.left===1?'step':'steps'} left`,`${esc(r.name)}: short, no rent, nothing to buy`,B_({k:'choose',i:0},'Main road','go')+B_({k:'choose',i:1},esc(r.name)))}
  else if(st.phase==='fly'){h='<p>Your airport</p>';d=card(mc,A.svg('plane'),`Fly for $${E.FLY}?`,'To another airport you own',Object.keys(st.own).map(Number).filter(k=>k!==st.pend.t&&st.own[k].o===t&&!st.own[k].m&&E.tile(st,k).t==='airport').map(k=>B_({k:'fly',t:k},esc(short(E.tile(st,k).name)))).join('')+B_({k:'fly'},'Stay','go'))}
  else h=B_({k:'end'},'End turn','go');
  put('acts',h);put('deal',d);
  const hl=$('hl');if(hl)hl.innerHTML=st.phase==='choose'?st.pend.opts.map(o=>{const T=E.tile(st,o);return `<rect class="ring" x="${T.x-T.w/2-7}" y="${T.y-T.h/2-7}" width="${T.w+14}" height="${T.h+14}" rx="20" fill="none" stroke="#ff6b4a" stroke-width="7"/>`}).join(''):''}
setInterval(()=>{if(!st)return;const now=Date.now()+skew;const b=$('abar');if(b&&st.auction)b.style.width=Math.max(0,Math.min(100,(st.auction.end-now)/(st.auction.by<0?150:80)))+'%';const c=$('clock');if(c){const l=Math.ceil((st.deadline-now)/1000),on=!playing&&st.deadline&&st.phase!=='over'&&!st.players[st.turn].bot;c.hidden=!on;if(on)c.textContent=Math.max(0,l)+' s left'}},100);
const dots=h=>h===6?'landmark':h===5?'hotel':h?h+(h===1?' house':' houses'):'';
function deedRow(t){const T=E.tile(st,t),o=st.own[t];return `<button class="deed ${o.m?'m':''}" data-deed="${t}">${T.cc?`<img alt="" src="${FLAGS[T.cc]}">`:A.svg(A.icon(T))}<b>${esc(T.name)}</b><span>${o.m?'mortgaged':dots(o.h)||(T.t==='company'?'dice × '+E.rentOf(st,t,1):'$'+E.rentOf(st,t,1))}</span></button>`}
function propList(i){const ts=Object.keys(st.own).map(Number).filter(t=>st.own[t].o===i);if(!ts.length)return '';let h='';for(const cc of E.board(st).countries){const g=ts.filter(t=>E.tile(st,t).cc===cc);if(g.length)h+=`<div class="grp"><h4><img alt="" src="${FLAGS[cc]}">${B.country[cc][0]}<span>${g.length} of ${E.groupOf(st,cc).length}</span></h4>${g.map(deedRow).join('')}</div>`}const o=ts.filter(t=>!E.tile(st,t).cc);if(o.length)h+=`<div class="grp"><h4>Airports and companies</h4>${o.map(deedRow).join('')}</div>`;return h}
function sideText(x,flip){const one=s=>[s.cash?`<li class="money">${money(s.cash)}</li>`:'',...s.props.map(t=>`<li>${esc(E.tile(st,t).name)}</li>`),s.cards?`<li>${s.cards} pardon card${s.cards>1?'s':''}</li>`:''].join('')||'<li class="dim">Nothing</li>';return `<div class="two"><div>${esc(st.players[x.from].name)} gives<ul>${one(x.give)}</ul></div><div>${esc(st.players[x.to].name)} gives<ul>${one(x.get)}</ul></div></div>`}
function side(){const inc=st.trades.filter(x=>mine(x.to)).length;for(const b of $('tabs').children){b.setAttribute('aria-selected',b.dataset.tab===tab);b.classList.toggle('dot',b.dataset.tab==='trades'&&inc>0||b.dataset.tab==='chat'&&unread)}$('chattab').hidden=mode==='local';$('chatbox').hidden=tab!=='chat';$('tabbody').hidden=tab==='chat';
  const i=my();let h='';
  if(tab==='props')h=i<0?'<p class="dim">You are watching this game.</p>':propList(i)||'<p class="dim">You own nothing yet. Land on a city to buy it. Own a whole country to build there.</p>';
  if(tab==='trades'){h=i>=0&&st.phase!=='over'?'<button class="go" style="width:100%;margin-top:4px" data-do="newtrade">Offer a trade</button>':'';h+=st.trades.map(x=>`<div class="trade">${sideText(x)}<div class="row">${mine(x.to)?`<button class="go" data-tr="accept" data-id="${x.id}" data-as="${x.to}">Accept</button><button data-tr="counter" data-id="${x.id}" data-as="${x.to}">Negotiate</button><button data-tr="decline" data-id="${x.id}" data-as="${x.to}">Decline</button>`:mine(x.from)?`<button data-tr="decline" data-id="${x.id}" data-as="${x.from}">Withdraw</button>`:''}</div></div>`).join('')||'<p class="dim">No open offers.</p>'}
  if(tab==='log')h=st.log.slice().reverse().map(l=>`<div class="logl"><i style="background:${l.p>=0?col(st.players[l.p].color):'#b9aee6'}"></i><span>${esc(l.m)}</span></div>`).join('');
  put('tabbody',h)}
function drawChat(){if(!room)return;$('chatlog').innerHTML=room.chat.map(c=>`<div>${c.n?`<b style="color:${col(c.c)};filter:brightness(1.25)">${esc(c.n)}</b> `:''}${esc(c.m)}</div>`).join('');$('chatlog').scrollTop=1e6}

/* ---------- dialogs ---------- */
let openDeed=null,tr=null,overSeen=false;
const modal=h=>{put('modal',h);$('modal').hidden=!h;if(!h){openDeed=null;tr=null}};
function deed(t){openDeed=t;tr=null;const T=E.tile(st,t),o=st.own[t],i=my(),myT=i===st.turn&&mine(i)&&st.phase!=='auction'&&st.phase!=='over';const c=o?col(st.players[o.o].color):'#4b3f86';let b='',f='';
  if(o)b+=`<p style="margin-top:0">Owned by <b>${esc(st.players[o.o].name)}</b>${o.m?', mortgaged (no rent)':''}</p>`;
  if(T.t==='city'){const L=['Rent','1 house','2 houses','3 houses','4 houses','Hotel'];b+=`<table class="rents">${L.map((l,k)=>`<tr class="${o&&!o.m&&o.h===k?'on':''}"><td>${l}${k===0&&st.set.dbl?' (double with the full country)':''}</td><td>$${T.rent[k]}</td></tr>`).join('')}${st.set.landmarks?`<tr class="${o&&o.h===6?'on':''}"><td>${esc(B.country[T.cc][2])} (landmark)</td><td>$${T.rent[6]}</td></tr>`:''}</table><p class="dim" style="margin-bottom:0">Price $${T.price}. House or hotel $${T.house} each.${st.set.landmarks?` Landmark $${T.house*3}, one per country once every city there has a hotel.`:''}</p>`}
  else if(T.t==='airport'){const n=E.board(st).tiles.filter(x=>x.t==='airport').length;b+=`<table class="rents">${[25,50,100,200,300,400].slice(0,n).map((r,k)=>`<tr class="${o&&!o.m&&E.countType(st,o.o,'airport')===k+1?'on':''}"><td>${k+1} airport${k?'s':''} owned</td><td>$${r}</td></tr>`).join('')}</table><p class="dim">Price $200.${st.set.flights?` Land on one of yours to fly to another for $${E.FLY}.`:''}</p>`}
  else if(T.t==='company'){const n=E.board(st).tiles.filter(x=>x.t==='company').length;b+=`<table class="rents">${[4,10,16,22].slice(0,n).map((r,k)=>`<tr class="${o&&!o.m&&E.countType(st,o.o,'company')===k+1?'on':''}"><td>${k+1} ${k?'companies':'company'} owned</td><td>dice × ${r}</td></tr>`).join('')}</table><p class="dim">Price $150.</p>`}
  else b+=`<p style="margin:0">${({start:'Pass for $200. Land here exactly for $300.',treasure:'Draw a Treasure card. Mostly good news.',surprise:'Draw a Surprise card. It could be anything.',tax:T.pct?`Pay ${T.pct}% of your cash.`:`Pay $${T.amt}.`,prison:'Just visiting, unless you were sent here. Roll a double, pay $50 or use a pardon card to leave.',vacation:'Skip your next turn'+(st.set.pot?' and collect the vacation pot.':'.'),jail:'Go straight to prison. You don\'t pass START.',quiet:T.amt>0?`Earn $${T.amt}. Nobody can charge rent here.`:`Pay a $${-T.amt} toll. Nobody can charge rent here.`})[T.t]}</p>`;
  if(o&&mine(o.o)&&o.o===i){const B2=(a,l,on)=>`<button data-a='${JSON.stringify(a)}' ${on&&myT?'':'disabled'}>${l}</button>`;if(T.t==='city')f+=B2({k:'build',t},(o.h===5?'Build landmark':o.h===4?'Build hotel':'Build house')+(o.h<6?' $'+E.stepCost(st,t,o.h):''),E.canBuild(st,i,t)&&st.players[i].cash>=E.stepCost(st,t,o.h))+(o.h?B2({k:'sell',t},'Sell for $'+E.sellValue(st,t,o.h),E.canSell(st,i,t)):'');
    f+=o.m?B2({k:'unmort',t},'Pay off $'+E.unmortCost(T),st.players[i].cash>=E.unmortCost(T)):st.set.mort?B2({k:'mort',t},'Mortgage $'+T.price/2,E.canMort(st,i,t)):'';if(!myT)f+='<span class="dim">Available on your turn</span>';else if(T.cc&&!E.ownsAll(st,i,T.cc))f+=`<span class="dim">Own all of ${B.country[T.cc][0]} to build</span>`}
  else if(o&&i>=0&&st.phase!=='over'&&!st.players[i].out)f=`<button class="go" data-want="${t}">Offer a trade</button>`;
  modal(`<div class="dlg" role="dialog" aria-label="${esc(T.name)}"><div class="dhead" style="background:${c}">${T.cc?`<img alt="" src="${FLAGS[T.cc]}">`:A.svg(A.icon(T))}<div><h2>${esc(T.name)}</h2>${T.cc?B.country[T.cc][0]:''}</div>${o&&o.h===6?A.svg(T.cc,60):''}<button class="x" data-do="close" aria-label="Close">✕</button></div><div class="body">${b}</div>${f?`<div class="foot">${f}</div>`:''}</div>`)}
const blank=()=>({cash:0,cards:0,props:[]});
function newTrade(to,x){openDeed=null;const f=my();if(f<0)return;const others=st.players.map((_,i)=>i).filter(i=>i!==f&&!st.players[i].out);tr={from:f,to:others.includes(to)?to:others[0],give:blank(),get:blank(),...x};tradeDlg()}
function tradeDlg(){if(!tr||st.players[tr.from].out||st.players[tr.to].out||st.phase==='over')return modal('');const cl=(k,i)=>{const s=tr[k],p=st.players[i];s.props=s.props.filter(t=>st.own[t]&&st.own[t].o===i);s.cards=Math.min(s.cards,p.cards);const mx=Math.max(0,p.cash);s.cash=Math.min(s.cash,mx);
    const L=Object.keys(st.own).map(Number).filter(t=>st.own[t].o===i);return `<div><h3>${pf(p)}${esc(p.name)} gives</h3><label class="dim" for="n-${k}">Cash, up to ${money(mx)}</label><input type="number" inputmode="numeric" id="n-${k}" data-cash="${k}" min="0" max="${mx}" value="${s.cash}"><input type="range" aria-label="Cash" id="r-${k}" data-cash="${k}" min="0" max="${mx}" step="5" value="${s.cash}">${p.cards?`<button data-pc="${k}">Pardon cards: ${s.cards} of ${p.cards}</button>`:''}<div class="pickl">${L.map(t=>{const T=E.tile(st,t),b=T.cc&&E.groupOf(st,T.cc).some(x=>st.own[x]&&st.own[x].h);return `<button data-pick="${t}" data-side="${k}" aria-pressed="${s.props.includes(t)}" ${b?'disabled title="Sell the buildings first"':''}>${T.cc?`<img alt="" src="${FLAGS[T.cc]}">`:A.svg(A.icon(T))}${esc(T.name)}<span ${st.own[t].m?'title="Mortgaged"':''}>${st.own[t].m?'M':'$'+T.price}</span></button>`}).join('')||'<p class="dim">No properties</p>'}</div></div>`};
  const others=st.players.map((_,i)=>i).filter(i=>i!==tr.from&&!st.players[i].out);
  const act=document.activeElement&&document.activeElement.id;const h=`<div class="dlg" role="dialog" aria-label="Trade"><div class="dhead" style="background:#3a2f6b"><h2>Trade</h2><select data-with aria-label="Trade with" style="width:auto">${others.map(i=>`<option value="${i}" ${i===tr.to?'selected':''}>with ${esc(st.players[i].name)}</option>`).join('')}</select><button class="x" data-do="close" aria-label="Close">✕</button></div><div class="body"><div class="tcols">${cl('give',tr.from)}${cl('get',tr.to)}</div><small class="dim">M = mortgaged</small></div><div class="foot"><button class="go" data-do="sendtrade">Send offer</button><button data-do="close">Cancel</button></div></div>`;
  if(/^[nr]-/.test(act||'')&&tr.shown)return;tr.shown=1;const sc=[...document.querySelectorAll('.pickl')].map(e=>e.scrollTop);const keep=tr;modal(h);tr=keep;document.querySelectorAll('.pickl').forEach((e,i)=>e.scrollTop=sc[i]||0)}
function overDlg(){overSeen=true;openDeed=null;tr=null;const w=st.players[st.over.w],W=420,H=150,mx=Math.max(1,...st.hist.flat()),n=Math.max(1,st.hist.length-1);const host=mode==='local'||room&&room.host===you;
  modal(`<div class="dlg" role="dialog" aria-label="Results"><div class="body win">${pf(w)}<h2>${esc(w.name)} wins!</h2><p class="dim">${st.over.why==='rounds'?'Richest after '+st.set.rounds+' rounds':'Last one standing after '+st.round+' rounds'}</p><div class="rank">${st.place.map((i,k)=>`<div>${k+1} ${pf(st.players[i])}${esc(st.players[i].name)}<span class="money">${st.players[i].out?'Bankrupt':money(E.wealth(st,i))}</span></div>`).join('')}</div><p style="margin:0;text-align:start">Total wealth, round by round</p><svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Wealth over time">${st.players.map((p,i)=>`<polyline fill="none" stroke="${col(p.color)}" stroke-width="3" points="${st.hist.map((h,k)=>(4+k/n*(W-8)).toFixed(1)+','+(H-5-h[i]/mx*(H-12)).toFixed(1)).join(' ')}"/>`).join('')}</svg></div><div class="foot">${host?'<button class="go" data-do="again">Play again</button>':'<span class="dim">Waiting for the host to start another game</span>'}<button data-do="close">See the board</button><button data-do="quit">Leave</button></div></div>`)}
function menu(){const i=st?my():-1;modal(`<div class="dlg" role="dialog" aria-label="Menu"><div class="dhead" style="background:#3a2f6b"><h2>Menu</h2><button class="x" data-do="close" aria-label="Close">✕</button></div><div class="body" style="display:grid;gap:10px">${room?`<div>Room <span class="code">${esc(room.code)}</span></div><button data-do="copy">Copy room link</button>`:''}<label for="vol">Sound volume</label><input type="range" id="vol" min="0" max="100" step="5" value="${vol}"><div class="two"><button data-do="kit">Sound style: ${kit==='soft'?'soft bells':'wooden'}</button><button data-do="motion">Movement: ${motion?'animated':'simple'}</button></div>${st&&(mode==='local'||room&&room.host===you)?`<button data-do="pace">Game speed: ${st.set.pace||'relaxed'}</button>`:''}<button data-do="rules">How to play</button>${i>=0&&st.phase!=='over'?'<button data-do="bankrupt">Declare bankruptcy</button>':''}<button data-do="quit">Leave game</button></div></div>`)}
const confirmBox=(q,yes,d)=>modal(`<div class="dlg" role="dialog"><div class="body"><h2 style="font-size:24px">${q}</h2><p class="dim">${d}</p></div><div class="foot"><button class="go" data-do="${yes}">Yes</button><button data-do="close">No</button></div></div>`);
function rules(){modal(`<div class="dlg" role="dialog" aria-label="How to play"><div class="dhead" style="background:#3a2f6b"><h2>How to play</h2><button class="x" data-do="close" aria-label="Close">✕</button></div><div class="body" style="font-weight:500"><p style="margin-top:0">Roll, travel the world and buy the cities you land on. Others pay you rent when they land there. Last player with money wins.</p><p><b>Build.</b> Own every city in a country to build houses, then hotels. When all its cities have hotels, build its landmark.</p><p><b>Roads.</b> Some spaces have a second road through the middle of the board. It is short and rent-free, but there is nothing to buy.</p><p><b>Flights.</b> Land on your own airport and fly to another of yours for $${E.FLY}.</p><p><b>World events.</b> Every fourth round one is forecast. It starts a round later and lasts two rounds.</p><p><b>Doubles.</b> Roll again, but a third double in a row sends you to prison.</p><p style="margin-bottom:0"><b>Debt.</b> If your cash is below zero, sell, mortgage or trade before you end your turn.</p></div></div>`)}

/* ---------- lobby ---------- */
const SET=[['Game',[['pace','Game speed','How long moves and messages stay on screen',v=>({relaxed:'Relaxed',normal:'Normal',fast:'Fast'})[v]],['map','Board','34 cities in 12 countries, or 46 cities in 16',v=>({classic:'Classic, 56 spaces',grand:'Grand, 72 spaces'})[v]],['max','Maximum players','',v=>v],['priv','Private room','Only people with the link can join'],['bots','Allow bots',''],['cash','Starting cash','',v=>'$'+v],['timer','Turn timer','The game plays for you when time runs out',v=>v?v+' seconds':'Off'],['rounds','Game length','',v=>v?v+' rounds':'Last one standing']]],
 ['New in this game',[['landmarks','Landmarks','One big upgrade per country, above hotels'],['roads','Choose your route','Quiet side roads that cut a corner of the board'],['events','World events','Booms, storms and strikes, forecast a round ahead'],['flights','Flights','Fly between your own airports']]],
 ['Classic rules',[['dbl','Double rent on full countries','When there are no buildings'],['pot','Vacation cash','Taxes, tolls and fees go to whoever lands on Vacation'],['auction','Auction','Properties nobody buys go to the highest bidder'],['jailRent','Collect rent in prison',''],['mort','Mortgage','Borrow half the price of a property'],['even','Even build','Buildings must go up evenly across a country'],['shuffle','Random player order','']]]];
const LV={easy:'Easy',medium:'Medium',hard:'Hard'};
function lobby(){const L=mode==='local'?local:room,h=mode==='local'||room.host===you,s=L.set;const seats=L.seats;
  const row=([k,n,d,f])=>`<div class="opt"><div id="l-${k}">${n}${d?`<small>${d[0].toUpperCase()+d.slice(1)}</small>`:''}</div>${f?`<select data-set="${k}" id="s-${k}" aria-labelledby="l-${k}" ${h?'':'disabled'}>${E.OPT[k].map(v=>`<option value="${v}" ${s[k]===v?'selected':''}>${f(v)}</option>`).join('')}</select>`:`<button class="sw" role="switch" aria-checked="${s[k]}" aria-labelledby="l-${k}" data-sw="${k}" ${h?'':'disabled'}></button>`}</div>`;
  const hide=mode==='local'?['priv','bots','max']:[];
  put('lobby',`<div class="lob"><header><h2>${mode==='local'?'New game':'Room '+esc(room.code)}</h2><button data-do="quit">Leave</button></header><section class="panel"><h3>Players (${seats.length} of ${s.max})</h3>${mode==='local'?'':`<div class="link"><button class="go grow" data-do="copy">${touch&&navigator.share?'Invite friends':'Copy link to invite friends'}</button></div>`}${seats.map(p=>`<div class="seat">${pf(p)}<div class="grow">${mode==='local'&&!p.bot?`<input data-nm="${p.id}" id="nm-${p.id}" value="${esc(p.name)}" maxlength="16" aria-label="Player name">`:`${esc(p.name)}<br><small class="dim">${p.bot?(h?`<select data-lv="${p.id}" id="lv-${p.id}" aria-label="Bot difficulty">${E.LEVELS.map(l=>`<option value="${l}" ${l===p.level?'selected':''}>${LV[l]} bot</option>`).join('')}</select>`:LV[p.level]+' bot'):p.id===room?.host?'Host':p.on?'Ready':'Reconnecting…'}</small>`}</div>${h&&(mode==='local'?seats.indexOf(p)>0:p.id!==you)?`<button data-kick="${p.id}">Remove</button>`:''}</div>`).join('')}${seats.length<s.max?`<div class="seat free">${h?`${mode==='local'?'<button data-do="addhuman">Add player</button>':''}${s.bots?`<span>Add one bot:</span>${E.LEVELS.map(l=>`<button data-bot="${l}">${LV[l]}</button>`).join('')}`:''}${mode==='local'?'':'<span>or wait for a friend</span>'}`:'<span>Waiting for players</span>'}</div>`:''}${mode==='local'?'<p class="dim" style="margin-bottom:0">Add more people to pass one device around.</p>':you&&seats.some(p=>p.id===you)?'':'<p>This room is full, so you are watching.</p>'}</section><section class="panel">${h?`<div class="row"><p class="grow" style="margin:0">${Object.keys(E.DEFAULTS).every(k=>k==='max'&&mode==='local'||s[k]===E.DEFAULTS[k])?'All settings are on default':'Settings changed'}</p><button data-do="defaults">Reset to default</button></div>`:''}${SET.map(([t,o])=>`<h3>${t}</h3>${o.filter(x=>!hide.includes(x[0])).map(row).join('')}`).join('')}</section></div><div class="startbar">${h?`<button class="go" data-do="start" ${seats.length<2?'disabled':''}>Start game</button>${seats.length<2?'<span>Add at least one more player</span>':''}`:'<span>Waiting for the host to start</span>'}</div>`)}

/* ---------- home ---------- */
function home(){show('home');put('myface',A.face(me.char,me.color,me.face));$('chars').className=look2;put('looktabs',`<button data-do="costume" aria-pressed="${look2==='costume'}">Costume</button><button data-do="faces" aria-pressed="${look2==='face'}">Face</button>`);put('chars',look2==='costume'?E.CHARS.map(c=>`<button data-char="${c}" aria-label="${c}" aria-pressed="${c===me.char}">${A.face(c,me.color,me.face)}</button>`).join(''):E.FACES.map(c=>`<button data-face="${c}" aria-label="${c}" aria-pressed="${c===me.face}">${A.face(me.char==='knight'||me.char==='pirate'?'':me.char,me.color,c)}</button>`).join(''));put('colors',E.COLORS.map((c,i)=>`<button data-col="${c}" style="background:${c}" aria-label="Colour ${i+1}" aria-pressed="${c===me.color}"></button>`).join(''));
  const saved=store.get('save2',null);put('homeacts',`${saved?'<button class="go" data-do="resume">Continue your game</button>':''}${online?`<button class="go" data-do="create">Create a room</button><div class="two"><button data-do="list">Public rooms</button><button data-do="local">Play vs bots</button></div><form id="joinf" class="two"><input id="codein" placeholder="Room code" maxlength="5" autocomplete="off" aria-label="Room code"><button>Join</button></form><div id="publist" class="publist"></div>`:`<button class="${saved?'':'go'}" data-do="local">Play now</button><p class="note">Play against bots or pass one device around. Online rooms appear here once the game runs on your website.</p>`}<button class="quiet" data-do="rules" style="color:var(--ink)">How to play</button>`)}
$('nick').value=me.name;$('nick').addEventListener('input',e=>{me.name=e.target.value.trim();store.set('name',me.name);if(online)net({t:'me',...who()})});
{const b=B.boards.classic;{const z=Math.max(.36,Math.min(.85,Math.min(innerWidth,innerHeight)/1500));arrange(b,innerWidth/z,innerHeight/z,z)}document.querySelector('.homebg').innerHTML=`<svg viewBox="0 0 ${b.W} ${b.H}" preserveAspectRatio="xMidYMid meet">${boardBack(b,true)}${b.tiles.map(t=>`<g transform="translate(${t.x} ${t.y})">${tileSvg(t,null,t.price?'$'+t.price:'','',b.fs,b.upName)}</g>`).join('')}</svg>`}
const who=()=>({name:me.name||'Player',char:me.char,face:me.face,color:me.color,token:me.token});

/* ---------- offline games ---------- */
const NAMES=['Nadia','Omar','Lucía','Kenji','Priya','Mateo','Ingrid','Tariq','Zoe','Femi'];
const st0=()=>local.st;
function addSeat(bot,level){const u=local.seats,cs=E.COLORS.filter(c=>!u.some(s=>s.color===c)),hs=E.CHARS.filter(c=>!u.some(s=>s.char===c));const n=NAMES.filter(n=>!u.some(s=>s.name===n));u.push({id:uid().slice(0,8),bot,name:bot?n[E.rnd(n.length)]:'Player '+(u.length+1),color:cs[0],char:hs[E.rnd(hs.length)],face:E.FACES[E.rnd(E.FACES.length)],level})}
function startLocal(){mode='local';room=null;you=null;st=null;local={set:E.cleanSettings({max:8}),seats:[{id:'me',name:me.name||'Player',color:me.color,char:me.char,face:me.face}],st:null,changed:0,lag:0};show('lobby');lobby()}
function localPush(){local.changed=Date.now();const s=local.st;local.lag=E.busy(s.fx,s.set);const c=structuredClone({...s,fx:undefined});receive({st:c,fx:s.fx});s.fx=[];if(s.phase==='over')store.del('save2');else store.set('save2',{st:c})}
setInterval(()=>{if(mode!=='local'||!local?.st)return;const l=local;if(playing||document.hidden)return;if(E.tick(l.st,Date.now(),Date.now()-l.changed-l.lag))localPush()},200);
function begin(s){overSeen=false;st=null;queue=[];put('msg','');local.st=s;localPush()}

/* ---------- online ---------- */
// Two ways to reach the room: a live connection (server.js) or short requests (Vercel).
let ws,want=null,tries=0,poll=false,P={v:0,gv:0},chain=Promise.resolve(),pollT=0,beatT=0,lost=0;
const net=o=>{if(poll)return ask(o);if(ws&&ws.readyState===1)ws.send(JSON.stringify(o));else if(o.t!=='me'&&o.t!=='ping')toast('Reconnecting…')};
function hear(m){
  if(m.t==='room'){const had=room;mode='online';local=null;room=m.room;you=m.you;want=room.code;if(!had&&poll)tock();if(location.hash!=='#room-'+room.code)history.replaceState(null,'','#room-'+room.code);if(had&&m.fresh&&room.chat.length&&JSON.stringify(room.chat.at(-1))!==JSON.stringify(had.chat.at(-1))&&tab!=='chat')unread=true;drawChat();if(!room.started){st=null;queue=[];overSeen=false;modal('');show('lobby');lobby()}else{if(had&&!had.started){overSeen=false;st=null}if(st&&!playing)render()}}
  else if(m.t==='game')receive(m);
  else if(m.t==='chat'&&room){room.chat.push(m.c);drawChat();if(tab!=='chat'){unread=true;if(st)side()}}
  else if(m.t==='err')toast(m.m);
  else if(m.t==='gone'){toast(m.m);leave()}
  else if(m.t==='list')$('publist')&&($('publist').innerHTML=m.rooms.map(r=>`<button data-join="${esc(r.code)}"><span>${esc(r.host||'Room')}'s room</span><span>${Number(r.n)} of ${Number(r.max)}, ${r.map==='grand'?72:56} spaces</span></button>`).join('')||'<p class="note">No public rooms right now. Create one and switch off "Private room".</p>')}
function connect(){if(poll){if(want)ask({t:'join'});tock();return}
  ws=new WebSocket(location.origin.replace(/^http/,'ws')+'/ws');ws.onopen=()=>{tries=0;net({t:'hello',...who()});if(want)net({t:'join',code:want})};ws.onmessage=e=>hear(JSON.parse(e.data));
  ws.onclose=()=>{if(mode==='online')toast('Connection lost. Reconnecting…');clearTimeout(connect.t);connect.t=setTimeout(connect,Math.min(8000,700*2**tries++))}}
// One request at a time, so answers can't arrive out of order.
function ask(o){return chain=chain.then(async()=>{if(o.t==='ping'||(o.t==='me'&&!room)||(o.t==='sync'&&!room))return;const code=o.code||(o.t==='create'?undefined:want);if(o.t==='join'&&(!room||room.code!==code)){P={v:0,gv:0};want=code}if(o.t==='create')P={v:0,gv:0};const w=who();
    const c=new AbortController(),to=setTimeout(()=>c.abort(),12000);let j;try{const r=await fetch('api/play',{method:'POST',headers:{'content-type':'application/json'},signal:c.signal,body:JSON.stringify({...o,code,token:me.token,me:{name:w.name,char:w.char,face:w.face,color:w.color},v:P.v,gv:P.gv,seat:you})});j=await r.json();if(lost>1)toast('Connected again');lost=0}catch{if(++lost===2&&room)toast('Connection lost. Reconnecting…');if(o.t!=='sync'&&lost<2)toast('That did not go through. Try again.');return}finally{clearTimeout(to)}
    if(j.err)hear({t:'err',m:j.err});if(j.gone)return hear({t:'gone',m:j.gone});if(j.list)return hear({t:'list',rooms:j.list});if(o.t==='leave'||(want&&code&&want!==code))return;
    if(j.room&&j.v>P.v){hear({t:'room',room:j.room,you:j.you,fresh:P.v>0});if(j.st)hear({t:'game',st:j.st,fx:j.fx,now:j.now})}
    if(j.v>=P.v){P.v=j.v;if(j.gv!=null)P.gv=j.gv}}).catch(e=>console.error(e))}
// How often to look for news: quick in auctions, slow on your own turn or in the background.
const pace=()=>document.hidden?6000:!room?3000:!st?1200:st.phase==='auction'?800:st.phase==='over'?4000:mine(st.turn)?2600:1200;
function tock(){clearTimeout(pollT);if(!poll)return;pollT=setTimeout(async()=>{if(room){const b=Date.now()-beatT>14000;if(b)beatT=Date.now();await ask({t:'sync',beat:b})}tock()},pace())}
setInterval(()=>{if(ws&&ws.readyState===1)net({t:'ping'})},25000);
// Phones freeze pages in the background: catch up the moment the player comes back.
function wake(){if(document.hidden)return;stayAwake();if(poll){beatT=0;if(room)ask({t:'sync',beat:true});tock()}else if(online&&ws&&ws.readyState>1){tries=0;clearTimeout(connect.t);connect()}}
document.addEventListener('visibilitychange',wake);addEventListener('online',wake);addEventListener('pageshow',e=>{if(e.persisted)wake()});
let lock=null;async function stayAwake(){try{if(!$('game').hidden&&navigator.wakeLock&&!lock){lock=await navigator.wakeLock.request('screen');lock.addEventListener('release',()=>lock=null)}}catch{}}
function leave(){want=null;P={v:0,gv:0};if(lock)lock.release().catch(()=>{});room=null;you=null;st=null;local=null;mode=null;queue=[];builtFor='';modal('');if(location.hash)history.replaceState(null,'',location.pathname);home()}
const link=()=>location.origin+location.pathname+'#room-'+room.code;
const hashCode=()=>(location.hash.match(/^#room-([A-Z0-9]{5})$/i)||[])[1];
addEventListener('hashchange',()=>{const c=hashCode();if(online&&c&&(!room||room.code!==c.toUpperCase())){want=c.toUpperCase();net({t:'join',code:want})}});

/* ---------- clicks ---------- */
const DO={close(){modal('')},menu,rules,
  create(){net({t:'create',set:{}})},list(){net({t:'list'})},local:startLocal,resume(){const s=store.get('save2',null);if(!s)return home();mode='local';room=null;local={set:s.st.set,seats:s.st.players.map(p=>({id:p.id,name:p.name,color:p.color,char:p.char,face:p.face,bot:p.bot,level:p.level})),st:null,changed:0,lag:0};s.st.fx=[];if(s.st.auction)s.st.auction.end=Date.now()+12000;s.st.set=E.cleanSettings(s.st.set);if(s.st.deadline)s.st.deadline=Date.now()+60000;begin(s.st)},
  addhuman(){addSeat(false);lobby()},
  start(){if(mode==='local'){local.seats.forEach(s=>s.name=s.name.trim()||'Player');begin(E.create(local.set,local.seats))}else net({t:'start'})},
  async copy(){if(touch&&navigator.share){try{await navigator.share({title:'Atlas Barons',text:'Join my game! Room '+room.code,url:link()});return}catch(e){if(e.name==='AbortError')return}}try{await navigator.clipboard.writeText(link());toast('Link copied. Send it to your friends.')}catch{modal(`<div class="dlg"><div class="body"><label for="cp">Copy this link</label><input id="cp" readonly value="${esc(link())}"></div><div class="foot"><button data-do="close">Done</button></div></div>`);$('cp').select()}},
  skip(){clearTimeout(noteT);put('msg','')},panelx(){$('side').classList.remove('open')},kit(){kit=kit==='soft'?'wood':'soft';store.set('kit',kit);SND.buy();menu()},motion(){motion=!motion;store.set('motion',motion);still();menu()},
  pace(){const o=E.OPT.pace,n=o[(o.indexOf(st.set.pace||'relaxed')+1)%3];if(mode==='local'){st0().set.pace=n;st.set.pace=n;menu()}else{net({t:'pace',pace:n});st.set.pace=n;menu()}},
  defaults(){if(mode==='local'){local.set=E.cleanSettings({max:8});lobby()}else net({t:'set',set:{...E.DEFAULTS}});toast('All settings are back to default')},costume(){look2='costume';home()},faces(){look2='face';home()},
  quit(){if(mode==='online'){if(st&&st.phase!=='over'&&my()>=0)return confirmBox('Leave this game?','reallyquit','A bot takes over. You can come back with the same link.');net({t:'leave'})}leave()},reallyquit(){net({t:'leave'});leave()},
  bankrupt(){confirmBox('Declare bankruptcy?','reallybust','You lose everything and leave the game.')},reallybust(){modal('');send({k:'bankrupt'})},
  newtrade(){newTrade()},sendtrade(){const x=tr,f=tr.from;if(x.counter!=null)send({k:'decline',id:x.counter},f);send({k:'propose',to:x.to,give:x.give,get:x.get},f);modal('');tab='trades';side()},
  results(){overDlg()},again(){modal('');if(mode==='local'){st=null;local.st=null;show('lobby');lobby()}else net({t:'again'})},
  player(e){const i=+e.dataset.p;const p=st.players[i];const me_=my();const kick=mode==='online'&&room.host===you&&p.id!==you&&!p.bot&&!p.out;modal(`<div class="dlg" role="dialog" aria-label="${esc(p.name)}"><div class="dhead" style="background:#3a2f6b">${pf(p)}<h2>${esc(p.name)}</h2><button class="x" data-do="close" aria-label="Close">✕</button></div><div class="body"><p style="margin-top:0">Cash <span class="money">${money(p.cash)}</span>, total wealth <span class="money">${money(E.wealth(st,i))}</span></p>${propList(i)||'<p class="dim">No properties yet.</p>'}</div><div class="foot">${me_>=0&&i!==me_&&!p.out&&st.phase!=='over'?`<button class="go" data-trade="${i}">Offer a trade</button>`:''}${kick?`<button data-kick="${esc(p.id)}">Replace with a bot</button>`:''}</div></div>`)}};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;
  if(d.a){const a=JSON.parse(d.a);return send(a)}
  if(d.do)return DO[d.do](b);
  if(d.tab){const op=$('side').classList;if(op.contains('open')&&tab===d.tab)op.remove('open');else op.add('open');tab=d.tab;if(tab==='chat'){unread=false;side();$('chatlog').scrollTop=1e6}else side();return}
  if(d.deed)return deed(+d.deed);
  if(d.bid)return send({k:'bid',a:+d.bid},+d.as);
  if(d.want){const t=+d.want;return newTrade(st.own[t].o,{get:{cash:0,cards:0,props:[t]}})}
  if(d.trade)return newTrade(+d.trade);
    if(d.tr){const x=st.trades.find(x=>x.id===+d.id);if(!x)return;if(d.tr==='counter'){openDeed=null;tr={from:x.to,to:x.from,give:structuredClone(x.get),get:structuredClone(x.give),counter:x.id};return tradeDlg()}return send({k:d.tr,id:x.id},+d.as)}
  if(d.pick){const s=tr[d.side].props,t=+d.pick,i=s.indexOf(t);i<0?s.push(t):s.splice(i,1);return tradeDlg()}
  if(d.pc){const p=st.players[d.pc==='give'?tr.from:tr.to];tr[d.pc].cards=(tr[d.pc].cards+1)%(p.cards+1);return tradeDlg()}
  if(d.char||d.col||d.face){if(d.char)me.char=d.char;else if(d.face)me.face=d.face;else me.color=d.col;store.set('face',me.face);store.set('char',me.char);store.set('color',me.color);if(online)net({t:'me',...who()});return home()}
  if(d.bot){if(mode==='local'){addSeat(true,d.bot);lobby()}else net({t:'bot',level:d.bot});return}
  if(d.sw){const L=mode==='local'?local:room;setOpt(d.sw,!L.set[d.sw]);return}
  if(d.kick){if(mode==='local'){local.seats=local.seats.filter(s=>s.id!==d.kick);lobby()}else{net({t:'kick',id:d.kick});modal('')}return}
  if(d.join)return net({t:'join',code:d.join})});
function setOpt(k,v){const L=mode==='local'?local:room,s=E.cleanSettings({...L.set,[k]:v});if(mode==='local'){local.set=s;lobby()}else net({t:'set',set:{[k]:s[k]}})}
document.addEventListener('change',e=>{const d=e.target.dataset;if(d.lv){if(mode==='local'){local.seats.find(s=>s.id===d.lv).level=e.target.value;lobby()}else net({t:'level',id:d.lv,level:e.target.value});return}if(d.set)setOpt(d.set,isNaN(e.target.value)?e.target.value:+e.target.value);if('with' in d){tr.to=+e.target.value;tr.get=blank();tradeDlg()}});
document.addEventListener('input',e=>{const d=e.target.dataset;if(e.target.id==='vol'){vol=+e.target.value;store.set('vol',vol);clearTimeout(menu.t);menu.t=setTimeout(()=>SND.up(),120)}if(d.cash&&tr){const v=Math.max(0,Math.min(+e.target.max,Math.floor(+e.target.value)||0));tr[d.cash].cash=v;const o=$((e.target.id[0]==='n'?'r-':'n-')+d.cash);if(o)o.value=v}if(d.nm)local.seats.find(s=>s.id===d.nm).name=e.target.value.slice(0,16)});
document.addEventListener('submit',e=>{e.preventDefault();if(e.target.id==='joinf'){const c=$('codein').value.trim().toUpperCase();if(c)net({t:'join',code:c})}if(e.target.id==='chatbox'){const v=$('chatin').value.trim();if(v){net({t:'chat',m:v});$('chatin').value=''}}});
addEventListener('keydown',e=>{if(e.key==='Escape')modal('');if(e.key===' '&&st&&!$('game').hidden&&!/INPUT|SELECT|BUTTON|TEXTAREA/.test(document.activeElement.tagName)){const b=document.querySelector('#acts .go');if(b&&!b.disabled){e.preventDefault();b.click()}}});

const still=()=>document.documentElement.classList.toggle('still',!motion);still();
home();
const probe=async u=>{try{const r=await fetch(u);return r.ok?await r.json():null}catch{return null}};
(async()=>{const h=await probe('api/health')||{};online=!!h.atlas;let note='';if(!online){const v=await probe('api/play')||{};if(v.atlas&&v.store)online=poll=true;else if(v.atlas)note='Almost there: connect the free Upstash Redis database in Vercel (Storage), then redeploy.'}
  if(note){home();const n=document.querySelector('#homeacts .note');if(n)n.textContent=note}if(online){const c=hashCode();if(c)want=c.toUpperCase();connect();if(!mode)home()}})();
}
