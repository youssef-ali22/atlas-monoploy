// Plays many bot-only games and checks the books after every step.
const E=require('../public/engine.js');let bad=0;const stat={};
for(const map of E.OPT.map)for(const n of[2,4,8]){let rounds=[],steps=[],ends=0;const N=+process.argv[2]||40;const seen={};
 for(let g=0;g<N;g++){const set={map,max:8,teams:n>2&&g%3===1?2:0,teamBuild:g%2===0,roads:g%5!==0,even:g%3!==0,auction:g%4!==0,mort:g%7!==0};const st=E.create(set,Array.from({length:n},(_,i)=>({id:'b'+i,name:'B'+i,bot:true,color:'#000',char:'cat'})));let now=0,k=0,last=0;
  while(st.phase!=='over'&&k<25000){now+=2100;const b=JSON.stringify([st.phase,st.turn]);const ok=E.tick(st,now,2100);k++;
   if(ok)last=k;if(k-last>60){console.log('STUCK',map,n,b,st.players[st.turn]);bad++;break}
   if(ok)st.fx.forEach(f=>seen[f.k]=(seen[f.k]||0)+1);
   for(const p of st.players){const owe=p.owe.reduce((a,o)=>a+o.a,0);if((p.cash<0?-p.cash:0)!==owe||!Number.isFinite(p.cash)||p.cash%1){console.log('BOOKS',p,st.log.slice(-4));bad++;k=1e9;break}}
   for(const t in st.own)if(st.players[st.own[t].o].out||st.own[t].h>6){console.log('OWN',t);bad++;k=1e9}
  }
  if(st.phase==='over'){ends++;if(new Set(st.place).size!==n)bad++;rounds.push(st.round);if(Object.values(st.own).some(o=>o.h===6))seen.landmark=(seen.landmark||0)+1}}
 rounds.sort((a,b)=>a-b);console.log(map,n,'players: finished',ends+'/'+N,'median rounds',rounds[rounds.length>>1],'max',rounds.at(-1),JSON.stringify(seen))}
console.log('problems',bad);
