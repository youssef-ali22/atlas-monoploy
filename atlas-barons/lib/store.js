// Talks to the Redis database. Used by the rooms (api/play.js) and the accounts (lib/auth.js).
const crypto=require('crypto');
// Storage: any Redis address in REDIS_URL (Redis Cloud and others), or Upstash's web address.
const URL_=()=>process.env.KV_REST_API_URL||process.env.UPSTASH_REDIS_REST_URL,TOKEN=()=>process.env.KV_REST_API_TOKEN||process.env.UPSTASH_REDIS_REST_TOKEN;
const DIRECT=()=>process.env.REDIS_URL||process.env.KV_URL,READY=()=>!!(URL_()&&TOKEN())||!!DIRECT();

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
// Tokens are stored only as a fingerprint
const wid=t=>crypto.createHash('sha256').update(t).digest('hex').slice(0,16),pairs=v=>Array.isArray(v)?Object.fromEntries(v.flatMap((x,i)=>i%2?[]:[[x,v[i+1]]])):v||{};
module.exports={redis,READY,wid,pairs};
