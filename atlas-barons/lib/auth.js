// Accounts: sign in with Google, Facebook, Discord or Apple. Playing without an account always works.
// We ask each company only for a player number and a public name: no e-mail, no friends, no posting.
// The keys are read from the settings of the Vercel project and never reach the browser.
const crypto=require('crypto');
const {redis,READY,wid}=require('./store.js');const E=require('../public/engine.js');
const env=k=>(process.env[k]||'').trim(),rand=n=>crypto.randomBytes(n).toString('base64url'),sha=t=>crypto.createHash('sha256').update(t).digest('hex');
const text=(s,n)=>String(s??'').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,n);
const KEEP=60*86400;// a sign-in lasts 60 days
const form=async(url,o)=>{const r=await fetch(url,{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded',accept:'application/json'},body:new URLSearchParams(o),signal:AbortSignal.timeout(8000)}),j=await r.json().catch(()=>({}));if(!r.ok||j.error)throw Error('token '+r.status+' '+JSON.stringify(j.error||'').slice(0,120));return j};
const read=async(url,t)=>{const r=await fetch(url,{headers:{authorization:'Bearer '+t,accept:'application/json'},signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error('profile '+r.status);return r.json()};
// The answer comes straight from the company over a secure line; still check that it is for us, fresh, and for this sign-in.
const claims=(j,c)=>{const p=JSON.parse(Buffer.from(String(j.id_token).split('.')[1],'base64url'));if(![].concat(p.aud).includes(c.id)||!c.iss.includes(p.iss)||p.exp*1000<Date.now()||p.nonce!==c.nonce)throw Error('id token does not match');return p};
// Apple wants a password that we sign ourselves with the private key
function appleSecret(){const b=o=>Buffer.from(JSON.stringify(o)).toString('base64url'),now=Math.floor(Date.now()/1000),head=b({alg:'ES256',kid:env('APPLE_KEY_ID')})+'.'+b({iss:env('APPLE_TEAM_ID'),iat:now,exp:now+300,aud:'https://appleid.apple.com',sub:env('APPLE_CLIENT_ID')});return head+'.'+crypto.sign('sha256',Buffer.from(head),{key:env('APPLE_PRIVATE_KEY').replace(/\\n/g,'\n'),dsaEncoding:'ieee-p1363'}).toString('base64url')}
const WITH={
  google:{need:['GOOGLE_CLIENT_ID','GOOGLE_CLIENT_SECRET'],page:'https://accounts.google.com/o/oauth2/v2/auth',ask:{scope:'openid profile',prompt:'select_account'},
    async who(x){const p=claims(await form('https://oauth2.googleapis.com/token',{...x.base,client_secret:env('GOOGLE_CLIENT_SECRET')}),{id:x.base.client_id,iss:['https://accounts.google.com','accounts.google.com'],nonce:x.nonce});return{sub:p.sub,name:p.given_name||p.name}}},
  facebook:{need:['FACEBOOK_CLIENT_ID','FACEBOOK_CLIENT_SECRET'],page:'https://www.facebook.com/dialog/oauth',ask:{scope:'public_profile'},
    async who(x){const t=await form('https://graph.facebook.com/oauth/access_token',{...x.base,client_secret:env('FACEBOOK_CLIENT_SECRET')}),p=await read('https://graph.facebook.com/me?fields=id,name',t.access_token);return{sub:p.id,name:String(p.name||'').split(' ')[0]}}},
  discord:{need:['DISCORD_CLIENT_ID','DISCORD_CLIENT_SECRET'],page:'https://discord.com/oauth2/authorize',ask:{scope:'identify'},
    async who(x){const t=await form('https://discord.com/api/oauth2/token',{...x.base,client_secret:env('DISCORD_CLIENT_SECRET')}),p=await read('https://discord.com/api/users/@me',t.access_token);return{sub:p.id,name:p.global_name||p.username}}},
  apple:{need:['APPLE_CLIENT_ID','APPLE_TEAM_ID','APPLE_KEY_ID','APPLE_PRIVATE_KEY'],page:'https://appleid.apple.com/auth/authorize',ask:{response_mode:'query'},
    async who(x){const p=claims(await form('https://appleid.apple.com/auth/token',{...x.base,client_secret:appleSecret()}),{id:x.base.client_id,iss:['https://appleid.apple.com'],nonce:x.nonce});return{sub:p.sub,name:''}}}};
const ready=p=>WITH[p].need.every(k=>env(k)),cid=p=>env(WITH[p].need[0]);

const cookies=q=>Object.fromEntries(String(q.headers.cookie||'').split(/; */).map(c=>{const i=c.indexOf('=');return[c.slice(0,i),c.slice(i+1)]}));
const bake=(n,v,age)=>`${n}=${v}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${age}`,SID='__Host-atlas',ST='__Host-atlas-in';
const host=q=>String(q.headers['x-forwarded-host']||q.headers.host),site=q=>(String(q.headers['x-forwarded-proto']||'http').split(',')[0])+'://'+host(q);
const back=(q,p)=>`${site(q)}/api/auth/${p}`,okToken=t=>typeof t==='string'&&/^[\w-]{16,64}$/.test(t);
const load=async uid=>{const a=uid&&await redis('GET','acct:'+uid);return a?{...(typeof a==='string'?JSON.parse(a):a),uid}:null},save=a=>redis('SET','acct:'+a.uid,JSON.stringify({...a,uid:undefined}));
const session=async q=>{const s=cookies(q)[SID];return s?load(await redis('GET','sess:'+sha(s))):null};
const looks=w=>({name:text(w&&w.name,16),char:w&&E.CHARS.includes(w.char)?w.char:E.CHARS[0],face:w&&E.FACES.includes(w.face)?w.face:E.FACES[0],color:w&&E.COLORS.includes(w.color)?w.color:E.COLORS[0]});
const shown=a=>a&&{name:a.name,char:a.char,face:a.face,color:a.color,token:a.token,named:!!a.named,links:Object.keys(a.links||{})};
// Wins earned before signing in move to the account
async function moveWins(from,to){if(from===to)return;const a=wid(from),b=wid(to),g=+await redis('HGET','lb:g',a)||0,w=+await redis('HGET','lb:w',a)||0;if(!g)return;const n=await redis('HGET','lb:n',a);await redis('HINCRBY','lb:g',b,g);if(w)await redis('HINCRBY','lb:w',b,w);if(!await redis('HGET','lb:n',b)&&n)await redis('HSET','lb:n',b,typeof n==='string'?n:JSON.stringify(n));for(const k of['lb:n','lb:g','lb:w'])await redis('HDEL',k,a)}

const send=(res,c,o,cookie)=>{res.statusCode=c;res.setHeader('content-type','application/json');res.setHeader('cache-control','no-store');if(cookie)res.setHeader('set-cookie',cookie);res.end(JSON.stringify(o))};
async function account(q,res){try{
  const on=Object.fromEntries(Object.keys(WITH).map(p=>[p,READY()&&ready(p)]));
  if(q.method!=='POST')return send(res,200,{on,user:READY()?shown(await session(q)):null});
  // only our own pages may ask for changes
  let o='';try{o=new URL(q.headers.origin).host}catch{}if(o!==host(q)||!String(q.headers['content-type']).startsWith('application/json'))return send(res,403,{err:'Not allowed'});
  let b=q.body;if(b===undefined){let s='';for await(const c of q){s+=c;if(s.length>4000)return send(res,413,{err:'Too large'})}b=s}
  try{if(typeof b==='string'||Buffer.isBuffer(b))b=JSON.parse(String(b))}catch{b=null}if(!b||typeof b!=='object')return send(res,400,{err:'Bad request'});
  const a=await session(q);
  if(b.t==='go'){if(!Object.hasOwn(WITH,b.p)||!on[b.p])return send(res,200,{err:'This sign-in is not set up yet.'});
    const state=rand(24),nonce=rand(16),W=WITH[b.p];await redis('SET','in:'+sha(state),JSON.stringify({p:b.p,nonce,uid:a?a.uid:null,token:okToken(b.token)?b.token:null,look:looks(b.look),room:/^[A-Z0-9]{5}$/.test(b.room)?b.room:''}),'EX',900);
    return send(res,200,{url:W.page+'?'+new URLSearchParams({response_type:'code',client_id:cid(b.p),redirect_uri:back(q,b.p),state,...(W.ask.scope&&!W.ask.scope.includes('openid')?{}:{nonce}),...W.ask})},bake(ST,state,900))}
  if(!a)return send(res,200,{err:'You are signed out.',user:null});
  if(b.t==='save'){const l=looks(b.look);await save({...a,...l,name:l.name||a.name,named:!!a.named||(b.named===true&&!!l.name)});return send(res,200,{ok:true})}
  if(b.t==='out'){await redis('DEL','sess:'+sha(cookies(q)[SID]));return send(res,200,{ok:true},bake(SID,'',0))}
  if(b.t==='delete'){for(const [p,s] of Object.entries(a.links||{}))await redis('DEL',`idp:${p}:${s}`);for(const k of['lb:n','lb:g','lb:w'])await redis('HDEL',k,wid(a.token));await redis('DEL','tok:'+wid(a.token));await redis('DEL','acct:'+a.uid);await redis('DEL','sess:'+sha(cookies(q)[SID]));return send(res,200,{ok:true},bake(SID,'',0))}
  send(res,400,{err:'Bad request'})}catch(e){console.error('account',e);send(res,500,{err:'The server had a problem. Please try again.'})}}

// Back from Google, Facebook, Discord or Apple
const done=p=>async(q,res)=>{const go=(to,...c)=>{res.statusCode=302;res.setHeader('cache-control','no-store');res.setHeader('set-cookie',[bake(ST,'',0),...c]);res.setHeader('location',to);res.end()};let room='';
  try{const u=new URL(q.url,'http://x').searchParams,state=u.get('state')||'';
    if(!READY()||!ready(p)||!state||cookies(q)[ST]!==state)return go('/?login=failed');
    const raw=await redis('GET','in:'+sha(state));await redis('DEL','in:'+sha(state));const s=raw&&(typeof raw==='string'?JSON.parse(raw):raw);if(!s||s.p!==p)return go('/?login=failed');room=s.room?'#room-'+s.room:'';
    if(!u.get('code'))return go('/?login=cancel'+room);
    const w=await WITH[p].who({nonce:s.nonce,base:{grant_type:'authorization_code',code:u.get('code'),redirect_uri:back(q,p),client_id:cid(p)}});if(!w.sub||!/^[\w.-]{1,120}$/.test(w.sub))throw Error('no player number');
    const key=`idp:${p}:${w.sub}`,now=await session(q);let a=await load(await redis('GET',key));
    if(s.uid){// adding one more way to sign in to an open account
      if(!now||now.uid!==s.uid)return go('/?login=failed'+room);if(a&&a.uid!==now.uid)return go('/?login=taken'+room);
      await redis('SET',key,now.uid);await save({...now,links:{...now.links,[p]:w.sub}});return go('/?login=linked'+room)}
    const owner=s.token?await load(await redis('GET','tok:'+wid(s.token))):null;
    if(a){if(s.token&&!owner)await moveWins(s.token,a.token)}
    else{const token=s.token&&!owner?s.token:rand(24);a={uid:rand(12),...s.look,name:s.look.name||text(w.name,16)||'Player',token,links:{[p]:w.sub}};await save(a);await redis('SET','tok:'+wid(token),a.uid);await redis('SET',key,a.uid)}
    const sid=rand(32);await redis('SET','sess:'+sha(sid),a.uid,'EX',KEEP);go('/?login=ok'+room,bake(SID,sid,KEEP))
  }catch(e){console.error('sign in',p,e.message);go('/?login=failed'+room)}};
module.exports={account,done};
