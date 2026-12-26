// Two real connections play through the room features. Usage: node tools/online-test.js ws://localhost:3000/ws
const WS=require('ws'),url=process.argv[2];const wait=ms=>new Promise(r=>setTimeout(r,ms));const need=(n,c)=>{console.log(c?'ok  ':'FAIL',n);if(!c)process.exitCode=1};
const C=(name,token)=>new Promise(res=>{const w=new WS(url),c={w,errs:[],s:o=>w.send(JSON.stringify(o)),act:a=>c.s({t:'act',a})};w.on('message',d=>{const m=JSON.parse(d);if(m.t==='room'){c.room=m.room;c.you=m.you}if(m.t==='game')c.st=m.st;if(m.t==='re')c.re=m;if(m.t==='wins')c.wins=m.wins;if(m.t==='err')c.errs.push(m.m);if(m.t==='gone')c.gone=m.m});w.on('open',()=>{c.s({t:'hello',token,name,char:'cat',color:'#ff5a4f'});res(c)})});
const c2=c=>c.st.players.every(p=>(p.id===c.you)===!!p.mis.k);
(async()=>{const T='a'.repeat(30),U='b'.repeat(30);let a=await C('Ana',T),b=await C('Ben',U);a.s({t:'create',set:{priv:false,roads:false}});await wait(200);const code=a.room.code;b.s({t:'list'});b.s({t:'join',code});await wait(200);
 need('both seated, different colours',a.room.seats.length===2&&a.room.seats[0].color!==a.room.seats[1].color);
 b.s({t:'set',set:{cash:3000}});b.s({t:'start'});await wait(150);need('guest cannot change settings or start',a.room.set.cash===1500&&!a.room.started);
 need('secret tokens never sent',!JSON.stringify(a.room).includes(U));
 a.s({t:'start'});await wait(200);need('game started for both',!!a.st&&!!b.st);
 const idx=c=>c.st.players.findIndex(p=>p.id===c.you);const cl=()=>idx(a)===a.st.turn?a:b;
 b.act({k:'roll'});a.act({k:'roll'});await wait(200);need('out-of-turn roll refused',a.errs.length+b.errs.length>=1);
 for(let i=0;i<60;i++){const c=cl(),s=a.st;if(Object.values(s.own).some(o=>o.o===idx(a))&&Object.values(s.own).some(o=>o.o===idx(b)))break;if(s.phase==='auction'){await wait(500);continue}c.act({k:s.phase==='buy'?'buy':s.phase==='fly'?'fly':s.phase});await wait(90)}
 const pa=+Object.keys(a.st.own).find(t=>a.st.own[t].o===idx(a)),pb=+Object.keys(a.st.own).find(t=>a.st.own[t].o===idx(b));
 a.act({k:'propose',to:idx(b),give:{cash:50,cards:0,props:[pa]},get:{cash:0,cards:0,props:[pb]}});await wait(150);const id=b.st.trades[0]?.id;a.act({k:'accept',id});await wait(100);need('proposer cannot accept own offer',b.st.own[pa].o===idx(a));
 b.act({k:'accept',id});await wait(150);need('trade swaps the cities',b.st.own[pa].o===idx(b)&&b.st.own[pb].o===idx(a));
 b.w.close();await wait(200);need('drop is noticed',!a.room.seats.find(s=>s.id===b.you).on);b=await C('Ben',U);b.s({t:'join',code});await wait(250);need('reconnect gets the same seat',b.you&&b.st&&b.room.seats.find(s=>s.id===b.you).on);
 b.s({t:'leave'});await wait(200);need('leaving hands over to a bot',a.st.players.find(p=>p.name==='Ben').bot);b.s({t:'join',code});await wait(200);need('returning takes the seat back',!a.st.players.find(p=>p.name==='Ben').bot);
 const x=await C('Eve','c'.repeat(30));x.s({t:'join',code});await wait(150);need('late visitor only watches',x.st&&x.you===null);
 b.act({k:'bankrupt'});await wait(200);need('winner declared',a.st.phase==='over');a.s({t:'again'});await wait(200);need('rematch returns to the lobby',!a.room.started);
 a.s({t:'set',set:{teams:2,map:'neon'}});a.s({t:'team',id:a.you,team:0});b.s({t:'team',id:b.you,team:0});b.s({t:'team',id:a.you,team:1});await wait(150);const tm=c=>a.room.seats.find(s=>s.id===c.you).team;need('players pick their own team only',tm(a)===0&&tm(b)===0&&a.room.set.map==='neon');
 const ne=a.errs.length;a.s({t:'start'});await wait(150);need('one team alone cannot start',!a.room.started&&a.errs.length>ne);b.s({t:'team',id:b.you,team:1});a.s({t:'start'});await wait(200);need('team game starts on the chosen map',a.room.started&&a.st.set.map==='neon'&&a.st.players[0].team!==a.st.players[1].team);
 need('missions stay secret',c2(a)&&c2(b));a.s({t:'react',e:3});await wait(100);need('reactions reach everyone',b.re&&b.re.e===3&&b.re.id===a.you);b.act({k:'gift',to:idx(a),a:100});await wait(100);need('no money to the other team',b.errs.at(-1)==='You can only help a teammate');
 b.act({k:'bankrupt'});await wait(150);a.s({t:'vote',map:'wild'});await wait(100);need('one vote does not start the rematch',a.st.phase==='over'&&b.room.votes[a.you]==='wild');b.s({t:'vote',map:'wild'});await wait(200);need('last vote starts the rematch on that map',b.st.phase!=='over'&&b.st.set.map==='wild'&&!Object.keys(b.room.votes).length);a.s({t:'wins'});await wait(100);need('winner board counts',a.wins.find(x=>x.name==='Ana'&&x.w>=2&&x.g>=2)&&!JSON.stringify(a.wins).includes(T));
 b.act({k:'bankrupt'});await wait(150);a.s({t:'again'});await wait(150);
 a.s({t:'kick',id:b.you});await wait(150);need('host can remove a player',!!b.gone);for(const j of ['{','[]','null','{"t":"constructor"}','{"t":"act","a":null}'])a.w.send(j);await wait(150);a.s({t:'ping'});need('junk messages survive',a.w.readyState===1);
 const f=await fetch(url.replace(/^ws/,'http').replace('/ws','/../server.js'));need('server files are not served',f.status===404);process.exit()})();
