// Online rooms on Vercel. Every request loads the room from Redis, moves the game on, and saves it.
// Nothing stays in memory: the players' own requests keep the clock running.
// (On a normal computer or server, server.js does the same job with a live connection.)
const crypto=require('crypto');
const E=require('../public/engine.js');
// Storage: any Redis address in REDIS_URL (Redis Cloud and others), or Upstash's web address.
const URL_=()=>process.env.KV_REST_API_URL||process.env.UPSTASH_REDIS_REST_URL,TOKEN=()=>process.env.KV_REST_API_TOKEN||process.env.UPSTASH_REDIS_REST_TOKEN;
const DIRECT=()=>process.env.REDIS_URL||process.env.KV_URL,READY=()=>!!(URL_()&&TOKEN())||!!DIRECT();
const DAY=86400,ONLINE=40000,AWAY=50000,IDLE=15000;
const ABC='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',BOTS=['Nadia','Omar','Lucía','Kenji','Priya','Mateo','Ingrid','Tariq','Zoe','Femi'];
const text=(s,n)=>String(s??'').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,n);
const id=()=>crypto.randomUUID().slice(0,8);

// A small Redis connection, shared by all requests this copy of the function handles.
let line=null;
const pack=a=>Buffer.concat([Buffer.from(`*${a.length}\r\n`),...a.flatMap(x=>{const v=Buffer.from(String(x));return[Buffer.from(`$${v.length}\r\n`),v,Buffer.from('\r\n')]})]);
function read(b,i){const e=b.indexOf('\r\n',i);if(e<0)return;const h=b.toString('utf8',i+1,e),p=e+2;switch(b[i]){case 43:return[h,p];case 45:return[Error(h),p];case 58:return[+h,p];
  case 36:{const l=+h;if(l<0)return[null,p];return b.length<p+l+2?undefined:[b.toString('utf8',p,p+l),p+l+2]}
  case 42:{const o=[];let q=p;for(let k=0;k<+h;k++){const r=read(b,q);if(!r)return;o.push(r[0]);q=r[1]}return[o,q]}}return[Error('Unexpected reply'),b.length]}
function open(){if(line&&!line.dead)return line;const u=new URL(DIRECT()),port=+u.port||6379,host=u.hostname,tls=u.protocol==='rediss:';
  const s=tls?require('tls').connect({host,port,servername:host}):require('net').connect({host,port}),c=line={s,q:[],dead:false};let b=Buffer.alloc(0);s.setNoDelay(true);
  const end=e=>{if(c.dead)return;c.dead=true;s.destroy();for(const w of c.q.splice(0))w.no(e||Error('Database connection closed'))};
  s.on('data',d=>{b=b.length?Buffer.concat([b,d]):d;let i=0,r;while(i<b.length&&(r=read(b,i))){i=r[1];const w=c.q.shift();if(w)r[0] instanceof Error?w.no(Object.assign(r[0],{reply:true})):w.ok(r[0])}b=b.subarray(i)});
  s.on('error',end);s.on('close',()=>end());s.setTimeout(20000,()=>end());
  if(u.password)tell(c,u.username&&u.username!=='default'?['AUTH',decodeURIComponent(u.username),decodeURIComponent(u.password)]:['AUTH',decodeURIComponent(u.password)]).catch(end);
  const db=u.pathname.slice(1);if(/^[1-9]\d*$/.test(db))tell(c,['SELECT',db]).catch(end);return c}
function tell(c,cmd){return new Promise((ok,no)=>{const t=setTimeout(()=>{no(Error('The database did not answer'));c.s.destroy(Error('timeout'))},5000);const w={ok:v=>{clearTimeout(t);ok(v)},no:e=>{clearTimeout(t);no(e)}};c.q.push(w);c.s.write(pack(cmd))})}
async function redis(...cmd){
  if(URL_()&&TOKEN()){const r=await fetch(URL_(),{method:'POST',headers:{authorization:'Bearer '+TOKEN()},body:JSON.stringify(cmd)});const j=await r.json();if(j.error)throw Error(j.error);return j.result}
  // A resting function can wake up with a dead connection: try again once. Never repeat a save.
  try{return await tell(open(),cmd)}catch(e){if(e.reply||cmd[0]==='EVAL')throw e;return tell(open(),cmd)}}
// Saves only if nobody else changed the room since we read it.
const SAVE=`if (redis.call('GET',KEYS[1]) or '')~=ARGV[1] then return 0 end
redis.call('SET',KEYS[1],ARGV[2],'EX',ARGV[4])
if ARGV[3]~='' then redis.call('SET',KEYS[2],ARGV[3],'EX',ARGV[4]) end
return 1`;
// Winner board: counts wins per browser in games with at least two people. Tokens are stored only as a fingerprint.
const wid=t=>crypto.createHash('sha256').update(t).digest('hex').slice(0,16),pairs=v=>Array.isArray(v)?Object.fromEntries(v.flatMap((x,i)=>i%2?[]:[[x,v[i+1]]])):v||{};
function tally(r){if(!r.st||r.st.phase!=='over'||r.tallied)return null;r.tallied=true;const win=E.champs(r.st).map(i=>r.st.players[i].id),l=r.seats.filter(s=>s.token&&!s.kicked&&r.st.players.some(p=>p.id===s.id));return l.length<2?null:l.map(s=>({id:wid(s.token),win:win.includes(s.id)&&!r.st.players.find(p=>p.id===s.id).bot,look:JSON.stringify({name:s.name,char:s.char,face:s.face,color:s.color})}))}
async function record(l){for(const x of l){await redis('HSET','lb:n',x.id,x.look);await redis('HINCRBY','lb:g',x.id,1);if(x.win)await redis('HINCRBY','lb:w',x.id,1)}}
async function wins(){const [n,g,w]=(await Promise.all(['lb:n','lb:g','lb:w'].map(k=>redis('HGETALL',k)))).map(pairs);return Object.keys(n).map(k=>({...(typeof n[k]==='string'?JSON.parse(n[k]):n[k]),g:+g[k]||0,w:+w[k]||0})).sort((a,b)=>b.w-a.w||a.g-b.g).slice(0,20)}
const kM=c=>'m:'+c,kR=c=>'r:'+c,kP=c=>'p:'+c;
const meta=s=>{const [v,due]=String(s).split('|').map(Number);return{v,due}};
async function seen(c){const a=await redis('HGETALL',kP(c));const o={};if(Array.isArray(a))for(let i=0;i<a.length;i+=2)o[a[i]]=+a[i+1];else Object.assign(o,a||{});return o}
const beat=(c,seat)=>redis('HSET',kP(c),seat,Date.now());

// When the game next needs somebody to look at it.
function due(r,now){let d=now+IDLE;const s=r.st;if(!s||s.phase==='over')return d;const pc=E.PACE[s.set.pace]||1,bots=s.players.some(p=>p.bot&&!p.out);
  if(s.phase==='auction')return Math.min(s.auction.end,bots?Math.max(now+700,r.changed+r.lag+600+900*pc):s.auction.end);
  const cur=s.players[s.turn];if(cur.bot||s.trades.some(t=>s.players[t.to].bot)||s.set.teams&&cur.cash<0&&bots)d=Math.min(d,Math.max(now+300,r.changed+r.lag+500+1300*pc));
  if(s.deadline)d=Math.min(d,Math.max(now+500,s.deadline+100));return d}
function step(r,fx,now){r.gv++;r.lag=E.busy(fx,r.st.set);r.changed=now;r.steps.push({g:r.gv,fx});if(r.steps.length>12)r.steps.shift();r.st.fx=[]}

// Moves the clock on. Returns true if anything changed.
function advance(r,P,now){let ch=false;const last=s=>P[s.id]||s.at||0,on=r.seats.filter(s=>s.bot||now-last(s)<ONLINE).map(s=>s.id);
  if(on.join()!==(r.on||[]).join()){r.on=on;ch=true}
  const live=r.seats.filter(s=>!s.bot&&on.includes(s.id));const h=r.seats.find(s=>s.id===r.host);if((!h||h.bot||!on.includes(h.id))&&live.length&&live[0].id!==r.host){r.host=live[0].id;ch=true}
  if(!r.st){const n=r.seats.length;r.seats=r.seats.filter(s=>s.bot||now-last(s)<AWAY*2);return ch||n!==r.seats.length}
  const away=i=>{const s=r.seats.find(s=>s.id===r.st.players[i].id);return !!s&&!s.bot&&now-last(s)>AWAY};
  if(live.length&&E.tick(r.st,now,now-r.changed-r.lag,away)){step(r,r.st.fx,now);ch=true}return ch}

const FAIL=Symbol('busy');
// Loads the room, lets fn change it, saves it. Tries again if another player got there first.
async function change(code,fn){for(let n=0;n<8;n++){if(n)await new Promise(r=>setTimeout(r,20+Math.random()*60*n));
    const [m,raw]=await redis('MGET',kM(code),kR(code));if(m==null||raw==null)return null;const r=JSON.parse(raw),now=Date.now();if(r.v!==meta(m).v)continue;if(r.st&&r.st.bv!==E.BV)return null;r.set=E.cleanSettings(r.set);
    const P=await seen(code);const ticked=advance(r,P,now),res=fn?fn(r,now):undefined,ch=ticked||(fn&&res!==false);if(ch)r.v++;const won=ch?tally(r):null;
    const ok=await redis('EVAL',SAVE,2,kM(code),kR(code),m,r.v+'|'+due(r,now),ch?JSON.stringify(r):'',DAY);if(ok){if(won)await record(won).catch(e=>console.error('wins',e));return{r,res}}}
  return FAIL}

const color=(r,want)=>{const u=r.seats.map(s=>s.color);return E.COLORS.includes(want)&&!u.includes(want)?want:E.COLORS.find(c=>!u.includes(c))};
const looks=w=>({name:text(w.name,16)||'Player',char:E.CHARS.includes(w.char)?w.char:E.CHARS[0],face:E.FACES.includes(w.face)?w.face:E.FACES[0]});
const say=(r,s,m)=>{r.chat.push({n:s?s.name:null,c:s?s.color:null,m});if(r.chat.length>40)r.chat.shift()};
const pub=r=>({code:r.code,host:r.host,set:r.set,started:!!r.st,chat:r.chat,re:r.re||[],votes:r.votes||{},seats:r.seats.map(s=>({id:s.id,name:s.name,color:s.color,char:s.char,face:s.face,level:s.level,team:s.team??null,bot:!!s.bot,on:!!s.bot||(r.on||[]).includes(s.id)}))});
function view(r,token,gv){const s=r.seats.find(s=>s.token===token&&!s.kicked),o={v:r.v,gv:r.gv,now:Date.now(),room:pub(r),you:s?s.id:null};
  if(r.st&&gv!==r.gv){const first=r.steps.length?r.steps[0].g:0;o.st=E.hide(r.st,s?s.id:null);o.fx=gv&&gv>=first-1?r.steps.filter(x=>x.g>gv).flatMap(x=>x.fx):[]}return o}
async function listing(r){if(!r.set.priv&&!r.st&&r.seats.length<r.set.max&&r.seats.length)await redis('HSET','public',r.code,JSON.stringify({code:r.code,n:r.seats.length,max:r.set.max,map:r.set.map,host:(r.seats.find(s=>s.id===r.host)||{}).name,at:Date.now()}));else await redis('HDEL','public',r.code)}

function sit(r,b,now){let s=r.seats.find(s=>s.token&&s.token===b.token);r.out=(r.out||[]).filter(t=>t!==b.token);
  if(s){if(s.kicked)return;s.at=now;if(r.st){const p=r.st.players.find(p=>p.id===s.id);if(p&&p.bot&&!s.bot){p.bot=false;step(r,[],now)}}}
  else if(!r.st&&r.seats.length<r.set.max){s={id:id(),token:b.token,...looks(b.me||{}),color:color(r,(b.me||{}).color),at:now};r.seats.push(s);if(!r.host)r.host=s.id}
  if(s&&!(r.on||[]).includes(s.id))r.on=[...(r.on||[]),s.id]}

// Everything a player can ask for. Return false for "nothing changed", or a string to show as an error.
const DO={
  me(r,s,b){if(!s||r.st)return false;Object.assign(s,looks(b.me||{}));const c=(b.me||{}).color;if(c!==s.color&&E.COLORS.includes(c)&&!r.seats.some(x=>x.color===c))s.color=c},
  set(r,s,b,host){if(!host||r.st)return false;const n=E.cleanSettings({...r.set,...(b.set&&typeof b.set==='object'?b.set:{})});if(n.max<r.seats.length)n.max=r.seats.length;r.set=n;if(!n.bots)r.seats=r.seats.filter(x=>!x.bot)},
  bot(r,s,b,host){if(!host||r.st||!r.set.bots||r.seats.length>=r.set.max)return false;const free=BOTS.filter(n=>!r.seats.some(x=>x.name===n)),i=id();r.seats.push({id:i,bot:true,level:E.LEVELS.includes(b.level)?b.level:'medium',name:free[E.rnd(free.length)],char:E.CHARS[E.rnd(E.CHARS.length)],face:E.FACES[E.rnd(E.FACES.length)],color:color(r)});r.on.push(i)},
  level(r,s,b,host){const x=host&&!r.st&&E.LEVELS.includes(b.level)&&r.seats.find(x=>x.id===b.id&&x.bot);if(!x)return false;x.level=b.level},
  team(r,s,b,host){const x=r.seats.find(x=>x.id===b.id);if(!s||!x||r.st||!(host||x===s)||!Number.isInteger(b.team)||b.team<0||b.team>3)return false;x.team=b.team},
  kick(r,s,b,host,now){const x=host&&r.seats.find(x=>x.id===b.id);if(!x||x===s)return false;if(r.st){const p=r.st.players.find(p=>p.id===x.id);if(!p||x.bot)return false;p.bot=x.bot=x.kicked=true;x.level=x.level||'medium';say(r,null,x.name+' was replaced by a bot');step(r,[],now)}else{r.seats=r.seats.filter(y=>y!==x);if(x.token)r.out=[...(r.out||[]),x.token].slice(-20)}},
  start(r,s,b,host,now){if(!host||r.st)return false;const bad=E.startError(r.set,r.seats);if(bad)return bad;r.votes={};r.tallied=false;r.st=E.create(r.set,r.seats);if(r.set.timer)r.st.deadline=now+r.set.timer*1000+3000;r.steps=[];step(r,[],now)},
  act(r,s,b,host,now){if(!r.st||!s)return false;const e=E.act(r.st,r.st.players.findIndex(p=>p.id===s.id),b.a,now);if(e)return e;step(r,r.st.fx,now)},
  react(r,s,b,host,now){if(!s||!Number.isInteger(b.e)||b.e<0||b.e>7||now-(s.ra||0)<1200)return false;s.ra=now;r.rn=(r.rn||0)+1;r.re=[...(r.re||[]),{n:r.rn,id:s.id,e:b.e}].slice(-6)},
  chat(r,s,b){const m=text(b.m,200);if(!s||!m)return false;say(r,s,m)},
  pace(r,s,b,host,now){if(!host||!r.st||!E.OPT.pace.includes(b.pace))return false;r.st.set.pace=r.set.pace=b.pace;step(r,[],now)},
  // Rematch: everyone votes for a map; the last vote, or the host, starts the next game.
  vote(r,s,b,host,now){if(!s||!r.st||r.st.phase!=='over'||!E.OPT.map.includes(b.map))return false;r.votes={...(r.votes||{}),[s.id]:b.map};if(r.seats.every(x=>x.bot||!(r.on||[]).includes(x.id)||r.votes[x.id]))return DO.rematch(r,s,b,true,now)},
  rematch(r,s,b,host,now){if(!host||!r.st||r.st.phase!=='over')return false;const map=E.votedMap(r.votes,r.set.map);DO.again(r,s,b,true);r.set.map=map;const e=DO.start(r,s,b,true,now);if(e)say(r,null,e)},
  again(r,s,b,host){if(!host||!r.st||r.st.phase!=='over')return false;r.votes={};r.st=null;r.steps=[];r.seats=r.seats.filter(x=>(x.bot&&!x.kicked)||(r.on||[]).includes(x.id)&&!x.bot)},
  leave(r,s,b,host,now){if(!s)return false;if(r.st){const p=r.st.players.find(p=>p.id===s.id);if(p&&!p.out){p.bot=true;step(r,[],now)}}else r.seats=r.seats.filter(x=>x!==s);r.on=(r.on||[]).filter(x=>x!==s.id);s.at=0;if(host){const n=r.seats.find(x=>!x.bot&&r.on.includes(x.id));if(n)r.host=n.id}}};

async function handle(b){
  const code=text(b.code,8).toUpperCase();
  if(b.t==='list'){const h=await redis('HGETALL','public'),v=Array.isArray(h)?h.filter((_,i)=>i%2):Object.values(h||{}),now=Date.now();return{list:v.map(x=>typeof x==='string'?JSON.parse(x):x).filter(x=>now-x.at<10*60000).sort((x,y)=>y.at-x.at).slice(0,40)}}
  if(b.t==='wins')return{wins:await wins()};
  if(typeof b.token!=='string'||b.token.length<16||b.token.length>64)return{err:'Please refresh the page.'};
  if(b.t==='create'){for(let n=0;n<6;n++){const c=Array.from({length:5},()=>ABC[crypto.randomInt(ABC.length)]).join('');const now=Date.now(),r={code:c,v:1,gv:0,host:null,set:E.cleanSettings(b.set),seats:[],st:null,chat:[],steps:[],on:[],changed:now,lag:0};sit(r,b,now);
      if(await redis('EVAL',SAVE,2,kM(c),kR(c),'',r.v+'|'+due(r,now),JSON.stringify(r),DAY)){await beat(c,r.seats[0].id);await redis('EXPIRE',kP(c),DAY);await listing(r);return view(r,b.token,0)}}return{err:'Try again in a moment.'}}
  if(!/^[A-Z0-9]{5}$/.test(code))return{gone:'That room no longer exists.'};
  if(b.t==='sync'){const m=await redis('GET',kM(code));if(m==null)return{gone:'That room no longer exists.'};if(b.seat&&b.beat)await beat(code,text(b.seat,8));const x=meta(m);if(Date.now()<x.due){if(x.v===b.v)return{v:x.v,gv:b.gv,now:Date.now()};
      // someone else already moved the game on: just read it
      const raw=await redis('GET',kR(code));if(raw){const r=JSON.parse(raw);if((r.out||[]).includes(b.token))return{gone:'The host removed you from the room.'};return view(r,b.token,b.gv||0)}}}
  const at=b.t==='sync'?null:(r,now)=>{if(b.t==='join')return sit(r,b,now);const s=r.seats.find(s=>s.token===b.token&&!s.kicked);return Object.hasOwn(DO,b.t)?DO[b.t](r,s,b,!!s&&r.host===s.id,now):false};
  // an error leaves the room as it was
  let err=null;const out=await change(code,at&&((r,now)=>{const e=at(r,now);if(typeof e==='string'){err=e;return false}err=null;return e}));
  if(out===null)return{gone:'That room no longer exists.'};if(out===FAIL)return{err:'Busy, please try again.',v:b.v,gv:b.gv};
  const r=out.r,mine=r.seats.find(s=>s.token===b.token);
  if(b.t==='leave'){await listing(r);return{left:true}}
  if((r.out||[]).includes(b.token))return{gone:'The host removed you from the room.'};
  if(b.t==='join'&&mine){await beat(code,mine.id)}
  if(!r.st&&(b.t!=='sync'||b.beat)||b.t==='start')await listing(r);
  if(r.v===b.v)return{v:r.v,gv:r.gv,now:Date.now(),err};
  return{...view(r,b.token,b.gv||0),err}}

module.exports=async(q,res)=>{const send=(c,o)=>{res.statusCode=c;res.setHeader('content-type','application/json');res.setHeader('cache-control','no-store');res.end(JSON.stringify(o))};
  if(q.method!=='POST')return send(200,{atlas:true,poll:true,store:READY()});
  if(!READY())return send(200,{err:'Online rooms need a database. Connect a free Redis database in Vercel (Storage), then redeploy.'});
  let b=q.body;try{if(b===undefined){let s='';for await(const c of q){s+=c;if(s.length>20000)return send(413,{err:'Too large'})}b=s}if(typeof b==='string'||Buffer.isBuffer(b))b=JSON.parse(String(b))}catch{return send(400,{err:'Bad request'})}
  if(!b||typeof b!=='object'||JSON.stringify(b).length>20000)return send(400,{err:'Bad request'});
  try{send(200,await handle(b))}catch(e){console.error(b.t,e);send(500,{err:'The server had a problem. Trying again…',v:b.v,gv:b.gv})}};
