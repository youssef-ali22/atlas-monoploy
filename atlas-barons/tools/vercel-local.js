// Runs the Vercel version on this computer for testing: static files, api/play.js, and a stand-in for
// Upstash's web address in front of a real Redis (redis-server --port 6399).
const http=require('http'),fs=require('fs'),path=require('path'),net=require('net');const PORT=+process.argv[2]||3500,RP=6399;let n=0;
const enc=a=>`*${a.length}\r\n`+a.map(x=>{x=Buffer.from(String(x));return `$${x.length}\r\n${x.toString('latin1')}\r\n`}).join('');
function parse(b,i=0){const e=b.indexOf('\r\n',i);if(e<0)return;const t=String.fromCharCode(b[i]),h=b.toString('utf8',i+1,e);let p=e+2;if(t==='+')return[h,p];if(t==='-')return[{error:h},p];if(t===':')return[+h,p];if(t==='$'){if(h==='-1')return[null,p];const l=+h;if(b.length<p+l+2)return;return[b.toString('utf8',p,p+l),p+l+2]}if(t==='*'){const o=[];for(let k=0;k<+h;k++){const r=parse(b,p);if(!r)return;o.push(r[0]);p=r[1]}return[o,p]}}
const call=a=>new Promise((ok,no)=>{const s=net.connect(RP,'127.0.0.1',()=>s.write(Buffer.from(enc(a),'latin1')));let b=Buffer.alloc(0);s.on('data',d=>{b=Buffer.concat([b,d]);const r=parse(b);if(r){s.end();ok(r[0])}});s.on('error',no)});
http.createServer((q,r)=>{let s='';q.on('data',d=>s+=d).on('end',async()=>{n++;const v=await call(JSON.parse(s)).catch(e=>({error:e.message}));setTimeout(()=>r.end(JSON.stringify(v&&v.error?v:{result:v})),4)})}).listen(PORT+1);
process.env.KV_REST_API_URL='http://127.0.0.1:'+(PORT+1);process.env.KV_REST_API_TOKEN='x';
const api=require('../api/play.js'),TY={html:'text/html',js:'text/javascript',css:'text/css',png:'image/png',webmanifest:'application/manifest+json'};
http.createServer((q,r)=>{const u=q.url.split('?')[0];if(u==='/count')return r.end(String(n));if(u==='/api/play')return api(q,r);const f=path.join(__dirname,'../public',u==='/'?'index.html':path.basename(u));fs.readFile(f,(e,d)=>{if(e){r.statusCode=404;return r.end()}r.setHeader('content-type',TY[f.split('.').pop()]||'text/plain');r.end(d)})}).listen(PORT,()=>console.log('http://localhost:'+PORT));
