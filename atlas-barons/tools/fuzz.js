// Throws random and broken actions at the rules to make sure nothing breaks.
const E=require('../public/engine.js');const ks=['roll','bail','pardon','choose','buy','pass','bid','fly','build','sell','mort','unmort','propose','accept','decline','end','bankrupt','x',null];const v=()=>[null,undefined,-1,0,1,2,5,10,40,1e9,1.5,'a',{},[],NaN,'__proto__'][E.rnd(16)];let ok=0;
for(let g=0;g<150;g++){const st=E.create({map:g%2?'grand':'classic',timer:30},[0,1,2,3].map(i=>({id:''+i,name:'P',color:'#000000',char:'cat',bot:i>1})));let now=0;
 for(let k=0;k<1500&&st.phase!=='over';k++){now+=1500;const i=E.rnd(4),kk=ks[E.rnd(E.rnd(30)?16:19)];const own=()=>Object.keys(st.own).map(Number).filter(t=>E.rnd(9)===0);const a={k:kk,t:E.rnd(3)?E.rnd(80):v(),i:v(),a:v(),id:E.rnd(st.tid+1),to:E.rnd(4),give:E.rnd(5)?{cash:E.rnd(300),cards:0,props:own()}:v(),get:E.rnd(5)?{cash:E.rnd(300),cards:0,props:own()}:{cash:v(),cards:v(),props:v()}};
  if(!E.act(st,i,a,now))ok++;E.tick(st,now,2100);for(const p of st.players){const o=p.owe.reduce((x,y)=>x+y.a,0);if(!Number.isInteger(p.cash)||Math.max(0,-p.cash)!==o||p.cards<0)throw Error('books '+JSON.stringify([a,p]))}}}
console.log('fuzz ok, accepted',ok);
