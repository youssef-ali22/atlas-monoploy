// Game rules. Runs the same in the browser (offline games) and on the server (online rooms).
(function(root){
const BOARD=typeof module==='object'&&module.exports?require('./board.js'):root.BOARD;
const COLORS=['#ff5a4f','#2f8fff','#22b573','#ffb52e','#a15cff','#ff7ac0','#12c4c4','#8a5a3b'];
const CHARS=['explorer','pilot','pharaoh','king','astronaut','ninja','chef','pirate','knight','wizard','hero','boss','cowboy','striker','diver','rocker'];
const FACES=['happy','grin','wink','cool','angry','sleepy','wow','nerd','moustache','cheeky','stars','smug'];
const LEVELS=['easy','medium','hard'];
const DEFAULTS={map:'desert',teams:0,teamRent:true,teamBuild:true,pace:'relaxed',max:4,cash:1500,priv:true,bots:true,dbl:true,pot:true,auction:true,jailRent:false,mort:true,even:true,shuffle:true,
  flights:true,events:true,roads:true,landmarks:true,missions:true,power:true,jackpot:100000,timer:60,rounds:0};
const OPT={map:Object.keys(BOARD.boards),teams:[0,2,3,4],pace:['relaxed','normal','fast'],max:[2,3,4,5,6,7,8],cash:[500,1000,1500,2000,2500,3000],rounds:[0,15,25,40]};
// Always part of the game, not a choice in the settings
const ALWAYS={landmarks:true,power:true,jackpot:100000,timer:60};
const BV=2;// board version: games saved on older boards are not opened
const JACKPOT=1000;
const FLY=100,BAIL=50,PASS=200,LAND=300;
const clone=o=>JSON.parse(JSON.stringify(o));
function rnd(n){const c=root.crypto||(typeof require==='function'&&require('crypto').webcrypto);const a=new Uint32Array(1);c.getRandomValues(a);return a[0]%n}
const pick=a=>a[rnd(a.length)];
function cleanSettings(x){const s={...DEFAULTS};x=x||{};for(const k in s){if(OPT[k]){const v=typeof s[k]==='number'?+x[k]:x[k];if(OPT[k].includes(v))s[k]=v}else if(typeof x[k]==='boolean'&&typeof s[k]==='boolean')s[k]=x[k]}return Object.assign(s,ALWAYS)}

const board=st=>BOARD.boards[st.set.map];
const tile=(st,t)=>board(st).tiles[t];
const cname=cc=>BOARD.country[cc][0];
const groupOf=(st,cc)=>board(st).tiles.map((t,i)=>t.cc===cc?i:-1).filter(i=>i>=0);
// Teams. same: on one side. shares: may also use each other's properties.
const TEAMS=[['Lions','#ffb52e'],['Falcons','#39a0ff'],['Sharks','#19c3a6'],['Wolves','#c07bff']];
const same=(st,a,b)=>a===b||!!st.set.teams&&st.players[a].team===st.players[b].team;
const shares=(st,a,b)=>a===b||!!st.set.teamBuild&&same(st,a,b);
// Which team each seat is on: chosen teams stay, everyone else fills the smallest team.
function teamsOf(set,seats){const n=set.teams;if(!n)return seats.map(()=>null);const c=Array(n).fill(0),r=seats.map(s=>Number.isInteger(s.team)&&s.team>=0&&s.team<n?(c[s.team]++,s.team):null);return r.map(t=>{if(t!=null)return t;const k=c.indexOf(Math.min(...c));c[k]++;return k})}
const startError=(set,seats)=>seats.length<2?'You need at least 2 players. Add a bot or invite a friend.':set.teams&&new Set(teamsOf(set,seats)).size<2?'Put players on at least 2 teams.':null;
const ownsAll=(st,p,cc)=>groupOf(st,cc).every(t=>st.own[t]&&shares(st,st.own[t].o,p));
const countType=(st,p,ty)=>Object.keys(st.own).filter(t=>st.own[t].o===p&&tile(st,t).t===ty).length;
const alive=st=>st.players.map((p,i)=>i).filter(i=>!st.players[i].out);
const evOn=(st,k)=>st.ev&&st.ev.k===k&&st.round>=st.ev.from&&st.round<=st.ev.to;
const EVENTS={
  boom:{n:'Tourism boom',d:cc=>`Rent in ${cname(cc)} is doubled`,cc:1},
  storm:{n:'Storm season',d:cc=>`Rent in ${cname(cc)} is halved`,cc:1},
  strike:{n:'Airline strike',d:()=>'Airports charge no rent and flights are grounded'},
  energy:{n:'Price surge',d:()=>'Companies charge double'},
  build:{n:'Building grants',d:()=>'Houses and hotels cost half'},
  bonus:{n:'Bull market',d:()=>'START pays double'}};
const evText=e=>EVENTS[e.k].d(e.cc);

const CARDS={treasure:[
  ['Your street-food stall goes viral',{c:120}],['You find old coins on the beach',{c:50}],['A tax refund arrives',{c:80}],['Your photo wins a travel prize',{c:100}],
  ['You sleep well and feel lucky: keep a Roll again card',{again:1}],['A friendly dealer smiles at you: keep a Roll again card',{again:1}],['You inherit a small vineyard',{c:150}],['Lost luggage: buy new clothes',{c:-60}],['Hotel minibar bill',{c:-40}],['Dentist visit abroad',{c:-100}],
  ['It is your birthday. Everyone gives you $25',{each:25}],['You treat everyone to dinner: $20 each',{each:-20}],['Back to START',{to:0}],
  ['The judge likes you: keep this pardon card',{pardon:1}],['An old friend works at the prison: keep this pardon card',{pardon:1}],['Customs finds a rare fossil in your bag',{jail:1}],['Roof repairs: $30 per house, $100 per hotel or landmark',{fix:[30,100]}],['You sell your startup shares',{c:200}]],
 surprise:[
  ['Catch the next flight: go to the nearest airport',{near:'airport'}],['Business meeting at the nearest company',{near:'company'}],['Wrong train: go back 3 spaces',{back:3}],
  ['Sprint to START',{to:0}],['Free trip to a surprise city',{city:1}],['Expired visa: go to prison',{jail:1}],['A lucky charm: keep a Roll again card',{again:1}],['You find a card in an old suitcase: keep this Roll again card',{again:1}],['You win a camel race',{c:100}],['Speeding ticket',{c:-30}],
  ['Your film is a hit',{c:160}],['Phone falls in the sea',{c:-80}],['Safety inspection: $25 per house, $115 per hotel or landmark',{fix:[25,115]}],
  ['Keep this pardon card for a rainy day',{pardon:1}],['You host a charity gala: pay everyone $40',{each:-40}],['Bank error in your favour',{c:75}],['Holiday! Go to Vacation',{vac:1}]]};

function create(set,players){
  set=cleanSettings(set);const tm=teamsOf(set,players);let ps=players.map((p,i)=>({id:p.id,team:tm[i],name:p.name,color:p.color,char:p.char,face:p.face,bot:!!p.bot,level:LEVELS.includes(p.level)?p.level:'medium',cash:set.cash,pos:0,jail:0,cards:0,rolls:0,skip:0,out:false,owe:[],asked:0}));
  if(set.shuffle)for(let i=ps.length-1;i>0;i--){const j=rnd(i+1);[ps[i],ps[j]]=[ps[j],ps[i]]}
  // teams take turns: one player from each team, then the next
  if(set.teams){const q=[];ps.forEach(p=>(q[p.team]=q[p.team]||[]).push(p));const g=q.filter(Boolean);ps=[];while(g.some(x=>x.length))g.forEach(x=>x.length&&ps.push(x.shift()))}
  const st={bv:BV,set,players:ps,own:{},turn:0,phase:'roll',dice:[1,1],doubles:0,again:false,flown:false,pot:0,round:1,log:[],trades:[],tid:1,auction:null,pend:null,ev:null,deadline:0,over:null,fx:[],place:[],hist:[ps.map(p=>p.cash)]};
  if(set.missions)st.players.forEach((p,i)=>newMission(st,i,0));log(st,-1,'The game begins. Good luck!');return st}
function log(st,p,m){st.log.push({p,m,n:(st.log.length?st.log[st.log.length-1].n:0)+1});if(st.log.length>80)st.log.shift()}
const fx=(st,o)=>st.fx.push(o);
const nm=(st,i)=>st.players[i].name;

function credit(st,to,x){if(x<=0)return;if(to==='pot'){if(st.set.pot)st.pot+=x}else if(typeof to==='number'&&!st.players[to].out)gain(st,to,x)}
function gain(st,i,x){const p=st.players[i];p.cash+=x;fx(st,{k:'cash',p:i,a:x});let left=x;while(left>0&&p.owe.length){const o=p.owe[0],k=Math.min(left,o.a);o.a-=k;left-=k;if(!o.a)p.owe.shift();credit(st,o.to,k)}}
function pay(st,i,x,to){x=Math.round(x);if(x<=0)return;const p=st.players[i],have=Math.max(0,p.cash);p.cash-=x;fx(st,{k:'cash',p:i,a:-x});const now=Math.min(have,x);if(x>now)p.owe.push({to,a:x-now});credit(st,to,now)}
function wealth(st,i){let w=st.players[i].cash;for(const t in st.own){const o=st.own[t];if(o.o!==i)continue;const T=tile(st,t);w+=o.m?T.price/2:T.price;for(let h=0;h<o.h;h++)w+=h===5?T.house*LM:T.house}return Math.round(w)}

function rentOf(st,t,dice){const o=st.own[t],T=tile(st,t);if(!o||o.m)return 0;
  if(T.t==='airport')return evOn(st,'strike')?0:[25,50,100,200,300,400][countType(st,o.o,'airport')-1];
  if(T.t==='company')return dice*[4,10,16,22][countType(st,o.o,'company')-1]*(evOn(st,'energy')?2:1);
  let r=T.rent[o.h];if(!o.h&&st.set.dbl&&ownsAll(st,o.o,T.cc))r*=2;
  if(evOn(st,'boom')&&st.ev.cc===T.cc)r*=2;if(evOn(st,'storm')&&st.ev.cc===T.cc)r=Math.round(r/2);return r}
// A landmark costs as much as LM hotels, and opens only after GUESTS rents were paid in the hotels of its country
const LM=6,GUESTS=3,guests=(st,cc)=>Math.min(GUESTS,groupOf(st,cc).reduce((n,k)=>n+(st.own[k]&&st.own[k].g||0),0));
const stepCost=(st,t,h)=>{const T=tile(st,t);const c=h===5?T.house*LM:T.house;return evOn(st,'build')?Math.round(c/2):c};
const sellValue=(st,t,h)=>{const T=tile(st,t);return Math.round((h===6?T.house*LM:T.house)/2)};

const flights=(st,i,from)=>Object.keys(st.own).map(Number).filter(t=>t!==from&&tile(st,t).t==='airport'&&!st.own[t].m&&shares(st,st.own[t].o,i));
// Secret missions: one at a time, up to three in a game. f: progress, n: goal, a: prize.
const held=(st,i)=>Object.keys(st.own).filter(t=>st.own[t].o===i);
const MISSIONS={
  air:{t:'Own 3 airports',n:3,a:300,f:(st,i)=>countType(st,i,'airport')},
  co:{t:'Own both companies',n:2,a:250,f:(st,i)=>countType(st,i,'company')},
  full:{t:'Complete 2 countries',n:2,a:400,f:(st,i)=>board(st).countries.filter(c=>ownsAll(st,i,c)).length},
  hotel:{t:'Have 2 hotels',n:2,a:400,f:(st,i)=>held(st,i).filter(t=>st.own[t].h>=5).length},
  house:{t:'Have houses in 3 cities',n:3,a:250,f:(st,i)=>held(st,i).filter(t=>st.own[t].h>0).length},
  side:{t:'Own a property on all 4 sides',n:4,a:200,f:(st,i)=>new Set(held(st,i).map(t=>Math.floor(t/(board(st).n/4)))).size},
  eight:{t:'Own 8 properties',n:8,a:300,f:(st,i)=>held(st,i).length},
  rich:{t:'Double your starting cash',n:1,a:300,f:(st,i)=>st.players[i].cash>=2*st.set.cash?1:0},
  vac:{t:'Take the Vacation money',n:1,a:250,f:(st,i)=>st.players[i].vac||0,ok:s=>s.pot},
  rent:{t:'Collect $1,000 of rent',n:1000,a:300,f:(st,i)=>st.players[i].got||0},
  mark:{t:'Build a landmark',n:1,a:500,f:(st,i)=>held(st,i).filter(t=>st.own[t].h===6).length,ok:s=>s.landmarks},
  deal:{t:'Make 2 trades',n:2,a:200,f:(st,i)=>st.players[i].deals||0}};
function newMission(st,i,done){const p=st.players[i],old=p.old||[],free=Object.keys(MISSIONS).filter(k=>!old.includes(k)&&(!MISSIONS[k].ok||MISSIONS[k].ok(st.set))&&MISSIONS[k].f(st,i)<MISSIONS[k].n);p.mis=done<3&&free.length?{k:pick(free),done}:{done};if(p.mis.k)p.old=[...old,p.mis.k]}
function checkMissions(st){if(!st.set.missions||st.phase==='over')return;for(const i of alive(st)){const p=st.players[i],M=p.mis&&MISSIONS[p.mis.k];if(!M||M.f(st,i)<M.n)continue;log(st,i,`${p.name} finished a secret mission (${M.t}) and got $${M.a}`);fx(st,{k:'say',p:i,m:`finished a secret mission: ${M.t}`,a:M.a,ic:'mission'});gain(st,i,M.a);newMission(st,i,p.mis.done+1)}}
// What one player may see: other players' missions stay secret.
const hide=(st,id)=>({...st,fx:undefined,players:st.players.map(p=>p.id===id||!p.mis?p:{...p,old:undefined,mis:{done:p.mis.done}})});
function settle(st){if(st.phase==='over')return;st.phase=st.again?'roll':'end';st.pend=null}
function toJail(st,i,why){const p=st.players[i],b=board(st);p.pos=b.tiles.findIndex(t=>t.t==='prison');p.jail=1;st.again=false;fx(st,{k:'jail',p:i,to:p.pos});log(st,i,`${p.name} went to prison${why?' ('+why+')':''}`);settle(st)}
function passStart(st,i,landed){const a=(landed?LAND:PASS)*(evOn(st,'bonus')?2:1);log(st,i,`${nm(st,i)} ${landed?'landed on':'passed'} START and got $${a}`);fx(st,{k:'say',p:i,m:landed?'landed on START':'passed START',a,ic:'start'});gain(st,i,a)}
const SIDE=3;
function walk(st,left){const i=st.turn,p=st.players[i];let path=[];
  while(left>0){const nx=tile(st,p.pos).next;let go=nx[0];
    // At the fork luck decides: one time in SIDE the player takes the side road
    if(nx.length>1&&st.set.roads&&rnd(SIDE)===0){go=nx[1];if(path.length)fx(st,{k:'move',p:i,path});path=[];say(st,i,`${p.name} took the ${board(st).roads.find(r=>r.ids[0]===go).name}`)}
    p.pos=go;path.push(p.pos);left--;if(p.pos===0){fx(st,{k:'move',p:i,path});path=[];passStart(st,i,left===0)}}
  if(path.length)fx(st,{k:'move',p:i,path});resolve(st)}
function jump(st,i,to,passes){const p=st.players[i];const from=p.pos;p.pos=to;fx(st,{k:'fly',p:i,from,to});if(passes&&to<from&&from<board(st).n)passStart(st,i,to===0)}
function resolve(st,opt){const i=st.turn,p=st.players[i],t=p.pos,T=tile(st,t);fx(st,{k:'land',p:i,t});
  const dsum=st.dice[0]+st.dice[1];
  if(T.price){const o=st.own[t];
    if(!o){st.phase='buy';st.pend={t};return}
    if(o.o===i||shares(st,o.o,i)||st.set.teamRent&&same(st,o.o,i)){
      if(shares(st,o.o,i)&&T.t==='airport'&&st.set.flights&&!st.flown&&!evOn(st,'strike')&&flights(st,i,t).length&&p.cash>=FLY){st.phase='fly';st.pend={t};return}
      return settle(st)}
    if(o.m){log(st,i,`${T.name} is mortgaged, so there is no rent`);return settle(st)}
    if(!st.set.jailRent&&st.players[o.o].jail){log(st,i,`${nm(st,o.o)} is in prison and can't collect rent`);return settle(st)}
    const r=rentOf(st,t,dsum);log(st,i,`${p.name} paid ${nm(st,o.o)} $${r} rent for ${T.name}`);st.players[o.o].got=(st.players[o.o].got||0)+r;fx(st,{k:'rent',p:i,to:o.o,a:r,t});pay(st,i,r,o.o);if(o.h===5&&st.set.landmarks&&guests(st,T.cc)<GUESTS){o.g=(o.g||0)+1;if(guests(st,T.cc)===GUESTS)say(st,o.o,`${nm(st,o.o)} can now open the landmark of ${cname(T.cc)}`)}return settle(st)}
  switch(T.t){
    case 'tax':{const a=T.pct?Math.max(0,Math.round(p.cash*T.pct/100)):T.amt;log(st,i,`${p.name} paid $${a} ${T.name.toLowerCase()}`);fx(st,{k:'say',p:i,m:`pays ${T.name.toLowerCase()}`,a:-a,ic:'tax'});pay(st,i,a,'pot');break}
    case 'quiet':if(T.amt>0){log(st,i,`${p.name} earned $${T.amt} at ${T.name}`);fx(st,{k:'say',p:i,m:`earns money at ${T.name}`,a:T.amt,ic:'quiet'});gain(st,i,T.amt)}else{log(st,i,`${p.name} paid $${-T.amt} at ${T.name}`);fx(st,{k:'say',p:i,m:`pays at ${T.name}`,a:T.amt,ic:'quiet'});pay(st,i,-T.amt,'pot')}break;
    case 'jail':return toJail(st,i);
    case 'vacation':p.skip=1;st.again=false;fx(st,{k:'say',p:i,m:st.pot?'goes on vacation and takes the pot':'goes on vacation and skips a turn',a:st.pot||0,ic:'vacation'});if(st.pot){log(st,i,`${p.name} is on vacation and picked up $${st.pot}`);const a=st.pot;st.pot=0;p.vac=1;gain(st,i,a)}else log(st,i,`${p.name} is on vacation and will skip a turn`);break;
    case 'treasure':case 'surprise':return card(st,i,T.t)}
  settle(st)}
function card(st,i,deck){const [m,e]=pick(CARDS[deck].filter(c=>!c[1].again||st.set.power)),p=st.players[i],b=board(st);fx(st,{k:'card',p:i,deck,m});log(st,i,`${p.name} drew: ${m}`);
  if(e.c)e.c>0?gain(st,i,e.c):pay(st,i,-e.c,'pot');
  if(e.each)for(const j of alive(st))if(j!==i)e.each>0?pay(st,j,e.each,i):pay(st,i,-e.each,j);
  if(e.pardon)p.cards++;if(e.again)p.rolls=(p.rolls||0)+1;
  if(e.fix){let a=0;for(const t in st.own)if(st.own[t].o===i){const h=st.own[t].h;a+=h>=5?e.fix[1]:h*e.fix[0]}if(a)pay(st,i,a,'pot')}
  if(e.jail)return toJail(st,i);
  let to=-1,pass=true;
  if(e.to!=null)to=e.to;if(e.vac)to=b.tiles.findIndex(t=>t.t==='vacation');
  if(e.near){to=p.pos;do to=(to+1)%b.n;while(b.tiles[to].t!==e.near)}
  if(e.city)to=pick(b.tiles.map((t,k)=>t.t==='city'?k:-1).filter(k=>k>=0));
  if(e.back){to=(p.pos-e.back+b.n)%b.n;pass=false}
  if(to>=0){jump(st,i,to,pass);if(to!==0)return resolve(st)}
  settle(st)}

function newRound(st){st.round++;st.hist.push(st.players.map((p,i)=>p.out?0:wealth(st,i)));if(st.hist.length>200)st.hist.shift();
  if(st.set.rounds&&st.round>st.set.rounds){const tot=x=>alive(st).filter(y=>same(st,x,y)).reduce((q,y)=>q+wealth(st,y),0);const a=alive(st).sort((x,y)=>(st.set.teams?tot(y)-tot(x)||st.players[x].team-st.players[y].team:0)||wealth(st,y)-wealth(st,x));st.place=[...a,...st.place];finish(st,a[0],'rounds');return}
  if(st.set.events){if(st.ev&&st.round>st.ev.to)st.ev=null;
    if(!st.ev&&st.round%4===3){const k=pick(Object.keys(EVENTS)),b=board(st);let cc;if(EVENTS[k].cc){const owned=[...new Set(Object.keys(st.own).map(t=>tile(st,t).cc).filter(Boolean))];cc=pick(owned.length?owned:b.countries)}
      st.ev={k,cc,from:st.round+1,to:st.round+2};log(st,-1,`Forecast for next round: ${EVENTS[k].n}. ${evText(st.ev)}`);fx(st,{k:'event',soon:1,ev:st.ev})}
    else if(st.ev&&st.round===st.ev.from){log(st,-1,`${EVENTS[st.ev.k].n}: ${evText(st.ev).toLowerCase().replace(cname(st.ev.cc||'eg').toLowerCase(),cname(st.ev.cc||'eg'))} for 2 rounds`);fx(st,{k:'event',ev:st.ev})}}}
function finish(st,w,why){st.phase='over';st.over={w,why,team:st.set.teams?st.players[w].team:null};st.auction=null;st.pend=null;st.trades=[];log(st,w,st.set.teams?`The ${TEAMS[st.players[w].team][0]} win the game!`:`${nm(st,w)} wins the game!`);fx(st,{k:'win',p:w})}
function nextTurn(st){st.doubles=0;st.again=false;st.flown=false;st.pend=null;
  for(let g=0;g<40;g++){const prev=st.turn;let n=prev;do n=(n+1)%st.players.length;while(st.players[n].out);
    st.turn=n;if(n<=prev){newRound(st);if(st.phase==='over')return}
    const p=st.players[n];if(p.skip){p.skip=0;log(st,n,`${p.name} is relaxing on vacation and skips a turn`);continue}break}
  st.phase='roll';fx(st,{k:'turn',p:st.turn})}
function startAuction(st,t,now){st.phase='auction';st.auction={t,bid:0,by:-1,end:now+15000,bids:[]};log(st,-1,`Auction: ${tile(st,t).name}`);fx(st,{k:'auction',t})}
function endAuction(st){const a=st.auction;st.auction=null;if(a.by>=0){pay(st,a.by,a.bid,'bank');st.own[a.t]={o:a.by,h:0,m:false};log(st,a.by,`${nm(st,a.by)} won ${tile(st,a.t).name} for $${a.bid}`);fx(st,{k:'buy',p:a.by,t:a.t,a:a.bid,won:1})}else log(st,-1,`No bids for ${tile(st,a.t).name}`);settle(st)}
const OFFER=60000;let clock=0;// trade offers stay open for one minute
// A log line that also shows in the list under the dice
const say=(st,i,m)=>{log(st,i,m);fx(st,{k:'log',p:i,m})};
function dropTrades(st){st.trades=st.trades.filter(t=>tradeOk(st,t))}
function tradeSide(st,i,s){const p=st.players[i];if(!p||p.out||!s||!Number.isInteger(s.cash)||s.cash<0||!Number.isInteger(s.cards)||s.cards<0||s.cards>p.cards||!Array.isArray(s.props)||new Set(s.props).size!==s.props.length)return false;
  if(s.cash>Math.max(0,p.cash))return false;
  return s.props.every(t=>{const o=st.own[t];if(!Number.isInteger(t)||!o||o.o!==i)return false;const cc=tile(st,t).cc;return !cc||groupOf(st,cc).every(k=>!st.own[k]||!st.own[k].h)})}
function tradeOk(st,t){return Number.isInteger(t.to)&&t.from!==t.to&&tradeSide(st,t.from,t.give)&&tradeSide(st,t.to,t.get)&&(t.give.cash+t.give.cards+t.give.props.length+t.get.cash+t.get.cards+t.get.props.length>0)}
function canBuild(st,i,t){const o=st.own[t],T=tile(st,t);if(!o||!shares(st,o.o,i)||T.t!=='city'||o.m)return false;const g=groupOf(st,T.cc);if(!ownsAll(st,i,T.cc)||g.some(k=>st.own[k].m))return false;
  if(o.h>=6)return false;if(o.h===5)return st.set.landmarks&&g.every(k=>st.own[k].h===5)&&guests(st,T.cc)>=GUESTS;
  return !st.set.even||g.every(k=>st.own[k].h>=o.h)}
function canSell(st,i,t){const o=st.own[t],T=tile(st,t);if(!o||o.o!==i||!o.h)return false;const g=groupOf(st,T.cc).filter(k=>st.own[k]&&st.own[k].o===i);if(o.h===6)return true;if(g.some(k=>st.own[k].h===6))return false;return !st.set.even||g.every(k=>st.own[k].h<=o.h)}
function canMort(st,i,t){const o=st.own[t],T=tile(st,t);if(!st.set.mort||!o||o.o!==i||o.m)return false;return !T.cc||groupOf(st,T.cc).every(k=>!st.own[k]||st.own[k].o!==i||!st.own[k].h)}
const unmortCost=T=>Math.round(T.price*.55);
const HOTEL=['','a house','a second house','a third house','a fourth house','a hotel'];

// Apply one action. Returns an error string, or null when it worked.
function act(st,i,a,now){
  const p=st.players[i];if(!p||p.out||st.phase==='over'||!a||typeof a!=='object')return 'Not possible now';
  st.fx=[];const mine=st.turn===i,ph=st.phase,free=mine&&ph!=='auction';const t=a.t,T=Number.isInteger(t)&&board(st).tiles[t];
  let e=run();if(e==null){dropTrades(st);checkMissions(st);if(st.phase==='auction'||st.phase==='over')st.deadline=0;else if(st.set.timer&&!((!mine||['propose','accept','decline','gift','free'].includes(a.k))&&st.deadline))st.deadline=now+st.set.timer*1000+busy(st.fx,st.set)}return e;
  function run(){switch(a.k){
    case 'roll':{if(!mine||ph!=='roll')return 'Not your roll';if(p.cash<0)return 'Pay your debt first';
      const d=st.dice=[1+rnd(6),1+rnd(6)],dbl=d[0]===d[1];fx(st,{k:'dice',p:i,d});if(st.set.jackpot&&rnd(st.set.jackpot)===0){log(st,i,`JACKPOT! ${p.name} won $${JACKPOT}`);fx(st,{k:'jack',p:i,a:JACKPOT});gain(st,i,JACKPOT)}
      if(p.jail){st.again=false;if(dbl){p.jail=0;say(st,i,`${p.name} rolled a double and left prison`);walk(st,d[0]+d[1])}
        else{p.jail++;if(p.jail>3){p.jail=0;say(st,i,`${p.name} served 3 turns and paid $${BAIL}`);pay(st,i,BAIL,'pot');walk(st,d[0]+d[1])}else{say(st,i,`${p.name} stays in prison`);settle(st)}}return null}
      st.doubles=dbl?st.doubles+1:0;if(st.doubles===3){toJail(st,i,'3 doubles');return null}
      st.again=dbl;st.flown=false;log(st,i,`${p.name} rolled ${d[0]} + ${d[1]}`);walk(st,d[0]+d[1]);return null}
    case 'bail':if(!mine||ph!=='roll'||!p.jail)return 'Not in prison';if(p.cash<BAIL)return 'Not enough cash';p.jail=0;pay(st,i,BAIL,'pot');say(st,i,`${p.name} paid $${BAIL} to leave prison`);return null;
    case 'pardon':if(!mine||ph!=='roll'||!p.jail||!p.cards)return 'No pardon card';p.jail=0;p.cards--;say(st,i,`${p.name} used a pardon card`);return null;
    case 'again':if(!mine||ph!=='end')return 'Use it after your roll, before you end your turn';if(!p.rolls)return 'No Roll again card';if(p.jail||p.skip)return 'You must rest this turn';if(p.cash<0)return 'Pay your debt first';p.rolls--;st.phase='roll';log(st,i,`${p.name} used a Roll again card`);fx(st,{k:'say',p:i,m:'plays a Roll again card',ic:'again'});return null;
    // only for games that were saved while players still chose the road themselves
    case 'choose':{if(!mine||ph!=='choose')return 'No choice now';const o=st.pend.opts[a.i];if(o==null||!Number.isInteger(a.i))return 'Bad choice';const left=st.pend.left-1;st.pend=null;p.pos=o;
      if(a.i>0){const r=board(st).roads.find(r=>r.ids[0]===o);say(st,i,`${p.name} took the ${r.name}`)}fx(st,{k:'move',p:i,path:[o]});walk(st,left);return null}
    case 'buy':{if(!mine||ph!=='buy')return 'Nothing to buy';const B=tile(st,st.pend.t);if(p.cash<B.price)return 'Not enough cash';pay(st,i,B.price,'bank');st.own[st.pend.t]={o:i,h:0,m:false};log(st,i,`${p.name} bought ${B.name} for $${B.price}`);fx(st,{k:'buy',p:i,t:st.pend.t,a:B.price});settle(st);return null}
    case 'pass':{if(!mine||ph!=='buy')return 'Nothing to pass';if(st.set.auction)startAuction(st,st.pend.t,now);else{say(st,i,`${p.name} didn't buy ${tile(st,st.pend.t).name}`);settle(st)}return null}
    case 'bid':{if(ph!=='auction')return 'No auction';const b=st.auction;if(!Number.isInteger(a.a)||![2,10,100].includes(a.a))return 'Bad bid';if(b.by===i)return 'You are already winning';const v=b.bid+a.a;if(p.cash<v)return 'Not enough cash';b.bid=v;b.by=i;b.end=now+8000;b.bids.unshift([i,v]);b.bids.length=Math.min(b.bids.length,6);fx(st,{k:'bid',p:i});return null}
    case 'fly':{if(!mine||ph!=='fly')return 'No flight now';if(a.t==null){settle(st);return null}const o=st.own[t];if(!T||!flights(st,i,p.pos).includes(t))return 'Pick another airport you own';if(p.cash<FLY)return 'Not enough cash';pay(st,i,FLY,'pot');st.flown=true;log(st,i,`${p.name} flew to ${T.name} for $${FLY}`);jump(st,i,t,false);settle(st);return null}
    case 'build':{if(!free)return 'Build on your own turn';if(!T||!canBuild(st,i,t))return 'You can\'t build there yet';const o=st.own[t],c=stepCost(st,t,o.h);if(p.cash<c)return 'Not enough cash';pay(st,i,c,'bank');o.h++;log(st,i,o.h===6?`${p.name} opened ${BOARD.country[T.cc][2]}, the landmark of ${cname(T.cc)}!`:`${p.name} built ${HOTEL[o.h]} in ${T.name}`);fx(st,{k:'build',p:i,t,h:o.h});return null}
    case 'sell':{if(!free)return 'Sell on your own turn';if(!T||!canSell(st,i,t))return 'You can\'t sell that now';const o=st.own[t],v=sellValue(st,t,o.h);o.h--;if(o.h<5)delete o.g;say(st,i,`${p.name} sold a building in ${T.name} for $${v}`);gain(st,i,v);return null}
    case 'mort':{if(!free)return 'Mortgage on your own turn';if(!T||!canMort(st,i,t))return 'You can\'t mortgage that';st.own[t].m=true;say(st,i,`${p.name} mortgaged ${T.name}`);gain(st,i,T.price/2);return null}
    case 'unmort':{if(!free)return 'Do this on your own turn';const o=st.own[t];if(!T||!o||o.o!==i||!o.m)return 'Not mortgaged';const c=unmortCost(T);if(p.cash<c)return 'Not enough cash';pay(st,i,c,'bank');o.m=false;say(st,i,`${p.name} paid off ${T.name}`);return null}
    case 'propose':{if(ph==='auction')return 'Wait for the auction';const side=s=>s&&({cash:s.cash|0,cards:s.cards|0,props:Array.isArray(s.props)?s.props.slice(0,80):[]});const tr={id:st.tid,from:i,to:a.to,give:side(a.give),get:side(a.get),at:now,exp:now+OFFER+(p.bot?2600:0)};
      if(!tr.give||!tr.get||!tradeOk(st,tr))return 'That trade isn\'t possible';if(st.trades.filter(x=>x.from===i).length>=4)return 'Too many open offers';st.tid++;st.trades.push(tr);log(st,i,`${p.name} offered ${nm(st,a.to)} a trade`);fx(st,{k:'offer',p:i,to:a.to,b:!!p.bot});return null}
    case 'accept':case 'decline':{if(a.k==='accept'&&ph==='auction')return 'Wait for the auction';const x=st.trades.find(x=>x.id===a.id);if(!x)return 'That offer is gone';if(a.k==='decline'){if(x.to!==i&&x.from!==i)return 'Not your offer';st.trades=st.trades.filter(y=>y!==x);say(st,i,x.from===i?`${p.name} withdrew an offer`:`${p.name} declined ${nm(st,x.from)}'s offer`);return null}
      if(x.to!==i)return 'Not your offer';if(!tradeOk(st,x))return 'That trade isn\'t possible any more';st.trades=st.trades.filter(y=>y!==x);
      for(const [f,to,s] of [[x.from,x.to,x.give],[x.to,x.from,x.get]]){s.props.forEach(k=>st.own[k].o=to);st.players[f].cards-=s.cards;st.players[to].cards+=s.cards;if(s.cash){pay(st,f,s.cash,to)}}
      for(const q of[x.from,x.to])st.players[q].deals=(st.players[q].deals||0)+1;log(st,i,`${nm(st,x.from)} and ${p.name} made a trade`);fx(st,{k:'deal',p:x.from,to:i});return null}
    case 'gift':case 'free':{const q=st.players[a.to];if(ph==='auction')return 'Wait for the auction';if(!st.set.teams||!Number.isInteger(a.to)||!q||q.out||a.to===i||!same(st,i,a.to))return 'You can only help a teammate';
      if(a.k==='gift'){if(!Number.isInteger(a.a)||a.a<1||p.cash<a.a)return 'Not enough cash';log(st,i,`${p.name} sent ${q.name} $${a.a}`);fx(st,{k:'gift',p:i,to:a.to,a:a.a});pay(st,i,a.a,a.to);return null}
      if(!q.jail)return `${q.name} is not in prison`;if(p.cash<BAIL)return 'Not enough cash';q.jail=0;log(st,i,`${p.name} paid $${BAIL} to free ${q.name} from prison`);fx(st,{k:'say',p:i,m:`pays to free ${q.name} from prison`,a:-BAIL,ic:'prison'});pay(st,i,BAIL,'pot');return null}
    case 'bankrupt':{if(ph==='auction')return 'Wait for the auction';p.out=true;p.owe=[];p.cash=0;p.jail=0;for(const k in st.own)if(st.own[k].o===i)delete st.own[k];st.place.unshift(i);log(st,i,`${p.name} went bankrupt`);fx(st,{k:'bust',p:i});
      for(const q of st.players)q.owe=q.owe.map(o=>o.to===i?{to:'bank',a:o.a}:o);
      const al=alive(st);if(al.every(x=>same(st,x,al[0]))){al.sort((x,y)=>wealth(st,y)-wealth(st,x));st.place.unshift(...al);finish(st,al[0],'last')}else if(mine)nextTurn(st);return null}
    case 'end':if(!mine||ph!=='end')return 'You can\'t end the turn yet';if(p.cash<0)return 'Pay your debt first';nextTurn(st);return null}
    return 'Unknown action'}}

/* ---------- computer players ---------- */
function worth(st,i,t){const T=tile(st,t),o=st.own[t];let w=T.price;
  if(T.cc){const g=groupOf(st,T.cc).filter(k=>+k!==+t),me=g.filter(k=>st.own[k]&&shares(st,st.own[k].o,i)).length;w*=1+.2*me;if(me===g.length)w=g.length===0?T.price*1.6:T.price*2.3;
    else if(g.length&&st.own[g[0]]&&g.every(k=>st.own[k]&&st.own[k].o===st.own[g[0]].o))w*=1.35}
  else if(T.t==='airport')w*=.95+.22*countType(st,i,'airport');
  return o&&o.m?w-T.price*.5:w}
function tradeScore(st,i,x){const got=x.to===i?x.give:x.get,lost=x.to===i?x.get:x.give,other=x.to===i?x.from:x.to;const s={...st,own:clone(st.own)};
  const before=[...got.props,...lost.props];[...got.props].forEach(t=>s.own[t].o=i);lost.props.forEach(t=>s.own[t].o=other);
  let v=got.cash-lost.cash*1.05+40*(got.cards-lost.cards);got.props.forEach(t=>v+=worth(s,i,t));lost.props.forEach(t=>{v-=worth(st,i,t);const cc=tile(st,t).cc;if(cc&&!same(st,i,other)&&ownsAll(s,other,cc))v-=tile(st,t).price*Math.max(.45,1.3-st.round/35)});return v}
function raise(st,i){const mineT=Object.keys(st.own).map(Number).filter(t=>st.own[t].o===i);
  const m=mineT.filter(t=>canMort(st,i,t)).sort((a,b)=>worth(st,i,a)-worth(st,i,b));if(m.length)return{k:'mort',t:m[0]};
  const s=mineT.filter(t=>canSell(st,i,t)).sort((a,b)=>tile(st,a).price-tile(st,b).price);if(s.length)return{k:'sell',t:s[0]};return{k:'bankrupt'}}
// What a bot would do right now, or null. calm=true: the cautious autopilot for absent people.
function think(st,i,calm){const p=st.players[i];if(!p||p.out||st.phase==='over')return null;const lv=p.level||'medium';
  if(st.phase==='auction'){if(calm)return null;const a=st.auction;if(a.by===i||a.by>=0&&same(st,a.by,i))return null;const T=tile(st,a.t),lim=Math.min(p.cash-(lv==='easy'?250:60),worth(st,i,a.t)*({easy:.55,medium:1,hard:1.12}[lv])*(.8+((i*37+a.t*13+st.round*7)%30)/100));const g=lim-a.bid;return g>=130?{k:'bid',a:100}:g>=12?{k:'bid',a:10}:g>=2?{k:'bid',a:2}:null}
  if(!calm){const x=st.trades.find(x=>x.to===i&&!(clock-x.at<(st.players[x.from].bot?6500:3500)));if(x)return tradeScore(st,i,x)>({easy:-50,medium:15,hard:25}[lv])&&p.cash-x.get.cash+x.give.cash>=0?{k:'accept',id:x.id}:{k:'decline',id:x.id}}
  if(!calm&&st.set.teams&&st.turn!==i){const q=st.players[st.turn];if(q.cash<0&&same(st,i,st.turn)&&p.cash+q.cash>=250)return{k:'gift',to:st.turn,a:-q.cash}}
  if(st.turn!==i)return null;
  if(!calm&&st.set.teams&&st.phase==='roll'&&p.cash>700){const j=alive(st).find(j=>j!==i&&st.players[j].jail&&same(st,i,j));if(j!=null)return{k:'free',to:j}}
  if(p.cash<0)return raise(st,i);
  const ph=st.phase;
  if(ph==='buy'){if(calm)return{k:'pass'};const T=tile(st,st.pend.t),w=worth(st,i,st.pend.t);if(lv==='easy')return p.cash>=T.price+250&&rnd(10)<7?{k:'buy'}:{k:'pass'};if(p.cash>=T.price+(w>T.price*2?0:lv==='hard'?20:60))return{k:'buy'};
    if(w>T.price*2){const m=Object.keys(st.own).map(Number).filter(t=>st.own[t].o===i&&canMort(st,i,t)&&worth(st,i,t)<w);let s=p.cash;m.forEach(t=>s+=tile(st,t).price/2);if(s>=T.price)return{k:'mort',t:m[0]}}return{k:'pass'}}
  if(ph==='choose')return{k:'choose',i:calm?0:(p.cash<250||(Object.keys(st.own).length>board(st).n*.6&&rnd(3)>0))?1:0};
  if(ph==='fly')return{k:'fly'};
  if(ph==='roll'&&p.jail&&!calm&&lv!=='easy'){if(p.cards)return{k:'pardon'};const open=board(st).tiles.filter((T,k)=>T.price&&!st.own[k]).length;if(open>8&&p.cash>300)return{k:'bail'}}
  if(!calm){const mineT=Object.keys(st.own).map(Number).filter(t=>st.own[t].o===i);
    const teamT=Object.keys(st.own).map(Number).filter(t=>shares(st,st.own[t].o,i)),b=teamT.filter(t=>canBuild(st,i,t)&&p.cash-stepCost(st,t,st.own[t].h)>=keep(st,i,lv)).sort((x,y)=>tile(st,y).price-tile(st,x).price);if(b.length)return{k:'build',t:b[0]};
    // Hard bots borrow against single properties to reach three houses quickly.
    if(lv==='hard'){const w=teamT.filter(t=>canBuild(st,i,t)&&st.own[t].h<3);if(w.length){const c=Math.min(...w.map(t=>stepCost(st,t,st.own[t].h))),spare=mineT.filter(t=>canMort(st,i,t)&&!(tile(st,t).cc&&ownsAll(st,i,tile(st,t).cc))).sort((x,y)=>worth(st,i,x)-worth(st,i,y));if(spare.length&&p.cash<c+keep(st,i,lv)&&spare.reduce((q,t)=>q+tile(st,t).price/2,p.cash)>=c+keep(st,i,lv))return{k:'mort',t:spare[0]}}}
    const u=mineT.filter(t=>st.own[t].m&&!(lv==='hard'&&mineT.some(k=>canBuild(st,i,k)&&st.own[k].h<3))&&p.cash-unmortCost(tile(st,t))>=(lv==='easy'?800:400));if(u.length)return{k:'unmort',t:u[0]};
    if(lv!=='easy'&&ph==='roll'&&p.asked<st.round-(lv==='hard'?1:2)){const pr=idea(st,i);if(pr)return pr}}
  if(ph==='end'&&!calm&&lv!=='easy'&&p.rolls&&!p.jail&&!p.skip&&p.cash>400&&board(st).tiles.filter((T,k)=>T.price&&!st.own[k]).length>6)return{k:'again'};
  return{k:ph==='roll'?'roll':'end'}}
// Cash a bot keeps back before building. Hard bots look at the rents waiting ahead of them.
function keep(st,i,lv){if(lv==='easy')return 550;if(lv==='medium')return 260;const n=board(st).n,pos=st.players[i].pos;let m=0;for(let d=2;d<=12;d++){const t=(pos+d)%n,o=st.own[t];if(o&&o.o!==i)m=Math.max(m,rentOf(st,t,7)*(d>=5&&d<=9?.55:.3))}return Math.max(90,Math.min(700,m))}
function idea(st,i){const p=st.players[i];for(const cc of board(st).countries){const g=groupOf(st,cc),miss=g.filter(t=>!st.own[t]||!shares(st,st.own[t].o,i));if(miss.length!==1||!st.own[miss[0]])continue;const t=miss[0],to=st.own[t].o;
    if(st.trades.some(x=>x.from===i&&x.to===to))continue;const T=tile(st,t);
    const swaps=Object.keys(st.own).map(Number).filter(k=>st.own[k].o===i&&tile(st,k).cc!==cc);for(const k of [...swaps.sort((a,b)=>worth(st,to,b)-worth(st,to,a)).slice(0,3),null]){
      const cash=Math.max(0,Math.min(p.cash-120,Math.round(T.price*(k==null?1.95:st.round>30?.8:.5)/10)*10));const x={from:i,to,give:{cash,cards:0,props:k==null?[]:[k]},get:{cash:0,cards:0,props:[t]}};
      if((cash||k!=null)&&tradeOk(st,x)&&tradeScore(st,i,x)>0&&(!st.players[to].bot||tradeScore(st,to,x)>15)){return{k:'propose',to,give:x.give,get:x.get}}}}
  // Late in the game rich bots also buy missing cities one by one from other bots, so a split board never gets stuck.
  if(st.round>30&&p.cash>1200)for(const cc of board(st).countries){const g=groupOf(st,cc),miss=g.filter(t=>!st.own[t]||!shares(st,st.own[t].o,i));if(miss.length!==2||miss.some(t=>!st.own[t]||!st.players[st.own[t].o].bot))continue;for(const t of miss){const to=st.own[t].o,cash=Math.min(p.cash-600,Math.round(tile(st,t).price*2.2/10)*10),x={from:i,to,give:{cash,cards:0,props:[]},get:{cash:0,cards:0,props:[t]}};if(cash>0&&!st.trades.some(y=>y.from===i&&y.to===to)&&tradeOk(st,x)&&tradeScore(st,to,x)>30)return{k:'propose',to,give:x.give,get:x.get}}}
  return null}
// Runs a bot step and remembers when a bot last made an offer, so it does not nag.
function botStep(st,i,now,calm){const a=think(st,i,calm);if(!a)return null;if(a.k==='propose')st.players[i].asked=st.round;const e=act(st,i,a,now);if(e&&a.k==='propose')return e;return e||a}
// Called on a clock. Returns true when it changed the game. delay: ms since the last change.
function tick(st,now,since,away){clock=now;if(st.phase==='over')return false;
  const late=st.trades.filter(x=>x.exp&&now>=x.exp);if(late.length){st.fx=[];st.trades=st.trades.filter(x=>!late.includes(x));for(const x of late)say(st,x.from,`${nm(st,x.from)}'s offer to ${nm(st,x.to)} ran out of time`);return true}
  if(st.phase==='auction'&&now>=st.auction.end){st.fx=[];endAuction(st);checkMissions(st);st.deadline=st.set.timer?now+st.set.timer*1000+4000:0;return true}
  const isBot=i=>st.players[i].bot;const pc=PACE[st.set.pace]||1,wait=st.phase==='auction'?600+900*pc:500+1300*pc;
  if(since>=wait)for(const i of alive(st))if(isBot(i)&&(st.phase!=='auction'||rnd(3)===0)){const r=botStep(st,i,now);if(r&&typeof r==='object')return true}
  if(st.phase==='auction')return false;
  const c=st.turn;if(!isBot(c)&&((st.deadline&&now>st.deadline&&since>1200)||(away&&away(c)&&since>1500))){const r=botStep(st,c,now,true);return !!r&&typeof r==='object'}
  return false}
// How long the walking, dice and card animations take, so bots wait for them.
const PACE={relaxed:1,normal:.6,fast:.3};
const TIME={dice:1700,step:360,fly:1500,say:2800,rent:3000,card:4600,event:4400,buy:1700,jail:2600,land:1500,deal:2200,gift:2200,jack:5200,offer:2600,bust:2600};
function busy(fx,set){let t=0;fx=fx||[];fx.forEach((f,i)=>{t+=f.k==='offer'?(f.b?2600:0):f.k==='move'?f.path.length*TIME.step:f.k==='jail'?TIME.fly+TIME.jail:f.k==='land'&&told(fx,i)?500:TIME[f.k]||0});return t*(PACE[set&&set.pace]||1)}
// A landing needs no message of its own when something bigger follows it.
const told=(fx,i)=>fx.slice(i+1).some(f=>['say','rent','card','jail','land','jack'].includes(f.k));
// After a game: who won, and which map the votes chose (a tie is settled by chance).
const champs=st=>st.over?st.players.map((p,i)=>i).filter(i=>i===st.over.w||st.over.team!=null&&st.players[i].team===st.over.team):[];
function votedMap(votes,cur){const c={};for(const m of Object.values(votes||{}))if(OPT.map.includes(m))c[m]=(c[m]||0)+1;const ks=Object.keys(c);if(!ks.length)return cur;const top=Math.max(...Object.values(c));return pick(ks.filter(k=>c[k]===top))}
const api={ALWAYS,LM,GUESTS,guests,OFFER,champs,votedMap,BV,JACKPOT,MISSIONS,hide,TEAMS,same,shares,teamsOf,startError,flights,busy,told,PACE,TIME,FACES,LEVELS,BOARD,COLORS,CHARS,DEFAULTS,OPT,FLY,BAIL,EVENTS,evText,cleanSettings,create,act,tick,think,rentOf,wealth,groupOf,ownsAll,countType,canBuild,canSell,canMort,stepCost,sellValue,unmortCost,evOn,tradeOk,alive,board,tile,rnd};
if(typeof module==='object'&&module.exports)module.exports=api;else root.ENGINE=api;
})(typeof self!=='undefined'?self:globalThis);
