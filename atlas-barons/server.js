// Atlas Barons online server. Start with: npm install && npm start
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const {WebSocketServer}=require('ws');
const E=require('./public/engine.js');
const PORT=process.env.PORT||3000,PUB=path.join(__dirname,'public');
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webmanifest':'application/manifest+json'};
const FILES=new Map(fs.readdirSync(PUB).map(f=>['/'+f,f]));FILES.set('/','index.html');
const server=http.createServer((q,r)=>{const u=q.url.split('?')[0];
  if(u==='/api/health'){r.writeHead(200,{'content-type':'application/json'});return r.end('{"atlas":true}')}
  const f=FILES.get(u);if(!f){r.writeHead(404);return r.end('Not found')}
  fs.readFile(path.join(PUB,f),(e,d)=>{if(e){r.writeHead(500);return r.end()}r.writeHead(200,{'content-type':TYPES[path.extname(f)]||'application/octet-stream','cache-control':'no-cache','x-content-type-options':'nosniff'});r.end(d)})});

const rooms=new Map(),MAX_ROOMS=300,AWAY=45000;
const ABC='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const code=()=>{let c;do c=Array.from({length:5},()=>ABC[crypto.randomInt(ABC.length)]).join('');while(rooms.has(c));return c};
const text=(s,n)=>String(s??'').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,n);
const send=(ws,o)=>{if(ws&&ws.readyState===1)ws.send(JSON.stringify(o))};
const BOTS=['Nadia','Omar','Lucía','Kenji','Priya','Mateo','Ingrid','Tariq','Zoe','Femi'];

const pub=r=>({code:r.code,host:r.host,set:r.set,started:!!r.st,chat:r.chat.slice(-40),votes:r.votes||{},wr:r.seats.filter(s=>s.wr).map(s=>s.id),seats:r.seats.map(s=>({id:s.id,name:s.name,color:s.color,char:s.char,face:s.face,level:s.level,team:s.team??null,bot:!!s.bot,on:!!(s.bot||s.ws),ready:true}))});
const all=(r,o)=>{const m=JSON.stringify(o);for(const w of r.socks)if(w.readyState===1)w.send(m)};
const sendRoom=r=>{for(const w of r.socks)send(w,{t:'room',room:pub(r),you:w.seat?w.seat.id:null})};
const game=(r,fx,w)=>({t:'game',st:E.hide(r.st,w.seat?w.seat.id:null),fx,now:Date.now()});
// Winner board, kept in wins.json next to this file. Counts games with at least two people.
const WF=path.join(__dirname,'wins.json');let WINS={};try{WINS=JSON.parse(fs.readFileSync(WF,'utf8'))}catch{}
function tally(r){if(!r.st||r.st.phase!=='over'||r.tallied)return;r.tallied=true;const win=E.champs(r.st).map(i=>r.st.players[i].id),l=r.seats.filter(s=>s.token&&!s.kicked&&r.st.players.some(p=>p.id===s.id));if(l.length<2)return;
  for(const s of l){const k=crypto.createHash('sha256').update(s.token).digest('hex').slice(0,16),x=WINS[k]=WINS[k]||{w:0,g:0};Object.assign(x,{name:s.name,char:s.char,face:s.face,color:s.color});x.g++;if(win.includes(s.id)&&!r.st.players.find(p=>p.id===s.id).bot)x.w++}fs.writeFile(WF,JSON.stringify(WINS),()=>{})}
const pushGame=r=>{tally(r);r.changed=Date.now();for(const w of r.socks)send(w,game(r,r.st.fx,w));r.st.fx=[]};
function freeColor(r,want){const used=r.seats.map(s=>s.color);return E.COLORS.includes(want)&&!used.includes(want)?want:E.COLORS.find(c=>!used.includes(c))}
function look(ws){return{name:ws.name||'Player',char:E.CHARS.includes(ws.char)?ws.char:E.CHARS[0],face:E.FACES.includes(ws.face)?ws.face:E.FACES[0]}}

function join(ws,r){
  let back=false;leaveSock(ws);ws.room=r;r.socks.add(ws);r.empty=0;
  let s=r.seats.find(s=>s.token&&s.token===ws.token);
  if(s){if(s.ws&&s.ws!==ws){const old=s.ws;old.seat=null;send(old,{t:'gone',m:'You opened this room in another tab.'});old.room=null;r.socks.delete(old)}
    if(!s.kicked){s.ws=ws;s.gone=0;ws.seat=s;if(r.st){const p=r.st.players.find(p=>p.id===s.id);if(p&&!s.bot&&p.bot){p.bot=false;back=true}}}}
  else if(!r.st&&r.seats.length<r.set.max){s={id:crypto.randomUUID().slice(0,8),token:ws.token,...look(ws),color:freeColor(r,ws.color),ws,gone:0};r.seats.push(s);ws.seat=s;if(!r.host)r.host=s.id}
  sendRoom(r);if(back)pushGame(r);else if(r.st)send(ws,game(r,[],ws))}
function leaveSock(ws,quit){const r=ws.room,s=ws.seat;if(!r)return;r.socks.delete(ws);ws.room=null;ws.seat=null;
  if(s&&s.ws===ws){s.ws=null;s.gone=Date.now();
    if(!r.st&&quit)r.seats=r.seats.filter(x=>x!==s);
    if(r.st&&quit){const p=r.st.players.find(p=>p.id===s.id);if(p)p.bot=true;pushGame(r)}
    if(quit)newHost(r)}
  sendRoom(r)}
function newHost(r){const h=r.seats.find(s=>s.id===r.host);if(h&&h.ws)return;
  const n=r.seats.find(s=>s.ws);if(n)r.host=n.id;else if(!h)r.host=null}

const H={
  hello(ws,m){if(typeof m.token!=='string'||m.token.length<16||m.token.length>64)return;ws.token=m.token;H.me(ws,m)},
  me(ws,m){ws.name=text(m.name,16)||'Player';ws.char=m.char;ws.face=m.face;ws.color=m.color;const r=ws.room,s=ws.seat;if(r&&s&&!r.st){Object.assign(s,look(ws));if(m.color!==s.color&&E.COLORS.includes(m.color)&&!r.seats.some(x=>x.color===m.color))s.color=m.color;sendRoom(r)}},
  list(ws){send(ws,{t:'list',rooms:[...rooms.values()].filter(r=>!r.set.priv&&!r.st&&r.seats.length<r.set.max&&r.seats.some(s=>s.ws)).slice(0,40).map(r=>({code:r.code,n:r.seats.length,max:r.set.max,map:r.set.map,cash:r.set.cash,host:(r.seats.find(s=>s.id===r.host)||{}).name}))})},
  create(ws,m){if(!ws.token)return;if(rooms.size>=MAX_ROOMS)return send(ws,{t:'err',m:'The server is full. Try again soon.'});leaveSock(ws,true);const r={code:code(),host:null,set:E.cleanSettings(m.set),seats:[],socks:new Set(),st:null,chat:[],changed:0,empty:0};rooms.set(r.code,r);join(ws,r)},
  join(ws,m){if(!ws.token)return;const r=rooms.get(text(m.code,8).toUpperCase());if(!r)return send(ws,{t:'gone',m:'That room no longer exists.'});if(ws.room===r)return;if(ws.room)leaveSock(ws,true);join(ws,r)},
  leave(ws){leaveSock(ws,true);send(ws,{t:'left'})},
  set(ws,m){const r=ws.room;if(!host(ws)||r.st)return;const s=E.cleanSettings({...r.set,...(m.set&&typeof m.set==='object'?m.set:{})});if(s.max<r.seats.length)s.max=r.seats.length;r.set=s;if(!s.bots)r.seats=r.seats.filter(x=>!x.bot);sendRoom(r)},
  level(ws,m){const r=ws.room;if(!host(ws)||r.st||!E.LEVELS.includes(m.level))return;const s=r.seats.find(s=>s.id===m.id&&s.bot);if(s){s.level=m.level;sendRoom(r)}},
  bot(ws,m){const r=ws.room;if(!host(ws)||r.st||!r.set.bots||r.seats.length>=r.set.max)return;const used=r.seats.map(s=>s.name);const free=BOTS.filter(b=>!used.includes(b));r.seats.push({id:crypto.randomUUID().slice(0,8),bot:true,level:E.LEVELS.includes(m.level)?m.level:'medium',face:E.FACES[crypto.randomInt(E.FACES.length)],name:free[crypto.randomInt(free.length)],char:E.CHARS[crypto.randomInt(E.CHARS.length)],color:freeColor(r)});sendRoom(r)},
  team(ws,m){const r=ws.room;if(!r||r.st||!ws.seat)return;const x=r.seats.find(x=>x.id===m.id);if(!x||!(host(ws)||x===ws.seat)||!Number.isInteger(m.team)||m.team<0||m.team>3)return;x.team=m.team;sendRoom(r)},
  kick(ws,m){const r=ws.room;if(!host(ws))return;const s=r.seats.find(s=>s.id===m.id);if(!s||s===ws.seat)return;
    if(r.st){const p=r.st.players.find(p=>p.id===s.id);if(!p||s.bot)return;p.bot=true;s.bot=true;s.kicked=true;if(s.ws)s.ws.seat=null;s.ws=null;say(r,null,`${s.name} was replaced by a bot`);pushGame(r)}
    else{r.seats=r.seats.filter(x=>x!==s);if(s.ws){const w=s.ws;send(w,{t:'gone',m:'The host removed you from the room.'});r.socks.delete(w);w.room=w.seat=null}}sendRoom(r)},
  pace(ws,m){const r=ws.room;if(host(ws)&&r.st&&E.OPT.pace.includes(m.pace)){r.st.set.pace=r.set.pace=m.pace;r.st.fx=[];pushGame(r)}},
  start(ws){const r=ws.room;if(!host(ws)||r.st)return;begin(r,ws)},
  wins(ws){send(ws,{t:'wins',wins:Object.values(WINS).sort((a,b)=>b.w-a.w||a.g-b.g).slice(0,20)})},
  vote(ws,m){const r=ws.room,s=ws.seat;if(!r||!s||!r.st||r.st.phase!=='over'||!E.OPT.map.includes(m.map))return;r.votes={...(r.votes||{}),[s.id]:m.map};if(r.seats.every(x=>x.bot||!x.ws||r.votes[x.id]))rematch(r,ws);else sendRoom(r)},
  rematch(ws){const r=ws.room;if(host(ws)&&r.st&&r.st.phase==='over')rematch(r,ws)},
  act(ws,m){const r=ws.room,s=ws.seat;if(!r||!r.st||!s)return;const i=r.st.players.findIndex(p=>p.id===s.id);const e=E.act(r.st,i,m.a,Date.now());if(e)send(ws,{t:'err',m:e});else{r.st.lag=E.busy(r.st.fx,r.st.set);pushGame(r)}},
  react(ws,m){const r=ws.room,s=ws.seat,now=Date.now();if(!r||!s||!Number.isInteger(m.e)||m.e<0||m.e>7||now-(s.ra||0)<1200)return;s.ra=now;all(r,{t:'re',id:s.id,e:m.e})},
  write(ws,m){const r=ws.room,s=ws.seat;if(!r||!s||!r.st||!!s.wr===!!m.on)return;s.wr=!!m.on;all(r,{t:'wr',wr:r.seats.filter(s=>s.wr).map(s=>s.id)})},
  chat(ws,m){const r=ws.room,s=ws.seat,x=text(m.m,200);if(r&&s&&x)say(r,s,x)},
  again(ws){const r=ws.room;if(!host(ws)||!r.st||r.st.phase!=='over')return;r.votes={};r.st=null;r.seats=r.seats.filter(s=>(s.bot&&!s.kicked)||s.ws);sendRoom(r)},
  ping(ws){send(ws,{t:'pong'})}};
// Starts a game with the people and bots in the room
function begin(r,ws){const bad=E.startError(r.set,r.seats);if(bad){sendRoom(r);return send(ws,{t:'err',m:bad})}r.votes={};r.tallied=false;r.st=E.create(r.set,r.seats);if(r.set.timer)r.st.deadline=Date.now()+r.set.timer*1000+3000;sendRoom(r);pushGame(r)}
function rematch(r,ws){r.set.map=E.votedMap(r.votes,r.set.map);r.st=null;r.seats=r.seats.filter(s=>(s.bot&&!s.kicked)||s.ws);begin(r,ws)}
const host=ws=>ws.room&&ws.seat&&ws.room.host===ws.seat.id;
function say(r,s,m){const c={n:s?s.name:null,c:s?s.color:null,m};r.chat.push(c);if(r.chat.length>80)r.chat.shift();all(r,{t:'chat',c})}

const wss=new WebSocketServer({server,path:'/ws',maxPayload:16384});
wss.on('connection',ws=>{ws.quota=40;ws.live=true;ws.on('pong',()=>ws.live=true);
  ws.on('message',d=>{if(--ws.quota<0)return;ws.live=true;let m;try{m=JSON.parse(d)}catch{return}
    if(m&&typeof m==='object'&&Object.hasOwn(H,m.t)){try{H[m.t](ws,m)}catch(e){console.error('message',m.t,e)}}});
  ws.on('close',()=>leaveSock(ws));ws.on('error',()=>{})});
setInterval(()=>{for(const w of wss.clients)w.quota=Math.min(40,w.quota+15)},1000);
setInterval(()=>{for(const w of wss.clients){if(!w.live){w.terminate();continue}w.live=false;w.ping()}},30000);
setInterval(()=>{const now=Date.now();for(const r of rooms.values()){try{
  if(!r.socks.size){r.empty=r.empty||now;if(now-r.empty>10*60000)rooms.delete(r.code);if(now-r.empty>AWAY)continue}
  const h=r.seats.find(s=>s.id===r.host);if((!h||(!h.ws&&now-h.gone>AWAY))&&r.seats.some(s=>s.ws)){newHost(r);sendRoom(r)}
  if(!r.st){const n=r.seats.length;r.seats=r.seats.filter(s=>s.bot||s.ws||now-s.gone<AWAY);if(n!==r.seats.length)sendRoom(r);continue}
  const away=i=>{const s=r.seats.find(s=>s.id===r.st.players[i].id);return s&&!s.ws&&now-s.gone>AWAY};
  const lag=(r.st.lag||0);if(E.tick(r.st,now,now-r.changed-lag,away)){r.st.lag=E.busy(r.st.fx,r.st.set);pushGame(r)}}catch(e){console.error('room',r.code,e)}}},250);
server.listen(PORT,()=>{console.log('Atlas Barons is running on http://localhost:'+PORT);
  if(!process.env.RENDER)for(const l of Object.values(require('os').networkInterfaces()))for(const a of l)if(a.family==='IPv4'&&!a.internal)console.log('Friends on the same Wi-Fi: http://'+a.address+':'+PORT)});
