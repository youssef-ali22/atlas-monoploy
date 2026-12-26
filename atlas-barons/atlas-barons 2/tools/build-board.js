// Generates public/board.js (the four maps, prices and order of spaces) and public/flags.js.
// Every map has 36 spaces with two countries on each side. n: how many cities each country has; the weakest has only one. No country is on two maps.
// Edit a map below, then run: npm install && npm run build-board
const fs=require('fs');
// code: [country, landmark, three cities from cheapest to dearest]
const LAND={
 ng:['Nigeria','Zuma Rock',['Kano','Abuja','Lagos']],ke:['Kenya','Mount Kenya',['Kisumu','Mombasa','Nairobi']],
 jo:['Jordan','Petra',['Aqaba','Irbid','Amman']],ma:['Morocco','Hassan Tower',['Fez','Rabat','Marrakesh']],
 za:['South Africa','Table Mountain',['Durban','Pretoria','Cape Town']],eg:['Egypt','Pyramids of Giza',['Luxor','Alexandria','Cairo']],
 sa:['Saudi Arabia','Kingdom Centre',['Dammam','Jeddah','Riyadh']],ae:['UAE','Burj Khalifa',['Sharjah','Abu Dhabi','Dubai']],
 pt:['Portugal','Belém Tower',['Braga','Porto','Lisbon']],gr:['Greece','Parthenon',['Corfu','Rhodes','Athens']],
 es:['Spain','Sagrada Família',['Seville','Madrid','Barcelona']],nl:['Netherlands','Windmills',['Utrecht','Rotterdam','Amsterdam']],
 it:['Italy','Colosseum',['Naples','Milan','Rome']],de:['Germany','Brandenburg Gate',['Hamburg','Munich','Berlin']],
 fr:['France','Eiffel Tower',['Lyon','Nice','Paris']],gb:['United Kingdom','Big Ben',['Liverpool','Edinburgh','London']],
 id:['Indonesia','Borobudur',['Bandung','Surabaya','Jakarta']],in:['India','Taj Mahal',['Jaipur','Delhi','Mumbai']],
 th:['Thailand','Grand Palace',['Phuket','Chiang Mai','Bangkok']],cn:['China','Great Wall',['Chengdu','Shanghai','Beijing']],
 kr:['South Korea','Seoul Tower',['Daegu','Busan','Seoul']],au:['Australia','Sydney Opera House',['Perth','Melbourne','Sydney']],
 jp:['Japan','Mount Fuji',['Osaka','Kyoto','Tokyo']],sg:['Singapore','Skypark',['Changi','Sentosa','Marina Bay']],
 pe:['Peru','Machu Picchu',['Cusco','Arequipa','Lima']],co:['Colombia','Guatapé Rock',['Cali','Medellín','Bogotá']],
 cl:['Chile','Easter Island',['Arica','Valdivia','Santiago']],ar:['Argentina','Obelisco',['Córdoba','Mendoza','Buenos Aires']],
 mx:['Mexico','Chichén Itzá',['Cancún','Tijuana','Mexico City']],br:['Brazil','Christ the Redeemer',['Salvador','São Paulo','Rio']],
 ca:['Canada','CN Tower',['Montreal','Vancouver','Toronto']],us:['United States','Statue of Liberty',['Chicago','Los Angeles','New York']]};
// countries in order from START, four airports, two companies [name, icon], and the side road with its three stops
const MAPS={
 desert:{name:'Desert Kings',tag:'Golden dunes and tall towers, from Lagos to Dubai',cc:['ng','ke','jo','ma','za','eg','sa','ae'],n:[1,3,2,3,2,3,3,2],air:['Accra','Tunis','Muscat','Doha'],co:[['Solar Field','bolt'],['Desert Oil','drop']],road:['Caravan trail',['Oasis',20],['Toll gate',-40],['Bazaar',30]]},
 crown:{name:'Crown Cities',tag:'Castles, canals and royal squares of Europe',cc:['pt','gr','es','nl','it','de','fr','gb'],n:[1,3,3,2,3,2,2,3],air:['Oslo','Vienna','Zurich','Dublin'],co:[['River Power','bolt'],['Alpine Rail','rail']],road:['River road',['Old mill',20],['Bridge toll',-40],['Village inn',30]]},
 neon:{name:'Neon Lanterns',tag:'Bright night cities of Asia and the Pacific',cc:['id','in','th','cn','kr','au','jp','sg'],n:[1,3,3,2,2,3,3,2],air:['Manila','Hanoi','Colombo','Auckland'],co:[['Pulse Mobile','signal'],['Bullet Rail','rail']],road:['Night ferry',['Fish market',20],['Ferry toll',-40],['Tea house',30]]},
 wild:{name:'Wild Horizon',tag:'Jungles, peaks and coasts of the Americas',cc:['pe','co','cl','ar','mx','br','ca','us'],n:[1,3,2,3,3,2,2,3],air:['Panama','Quito','Havana','San José'],co:[['Falls Power','bolt'],['Coast Oil','drop']],road:['Jungle path',['Waterfall',20],['Rope toll',-40],['Camp fire',30]]}};
const CORNERS=[{t:'start',name:'START'},{t:'prison',name:'Prison'},{t:'vacation',name:'Vacation'},{t:'jail',name:'Go to prison'}];
const T={t:'treasure',name:'Treasure'},S={t:'surprise',name:'Surprise'},TAX={t:'tax',name:'Income tax',pct:10},LUX={t:'tax',name:'Luxury tax',amt:75};
const RT=[[60,2,10,30,90,160,250,50],[100,6,30,90,270,400,550,50],[140,10,50,150,450,625,750,100],[180,14,70,200,550,750,950,100],[220,18,90,250,700,875,1050,150],[260,22,110,330,800,975,1150,150],[300,26,130,390,900,1100,1275,200],[350,35,175,500,1100,1300,1500,200],[400,50,200,600,1400,1700,2000,200]];
function rents(p){let i=0;while(i<RT.length-2&&RT[i+1][0]<p)i++;const a=RT[i],b=RT[i+1],k=Math.min(1,(p-a[0])/(b[0]-a[0]));
 const v=a.map((x,j)=>x+(b[j]-x)*k);const r=v.slice(1,7).map((x,j)=>j?Math.round(x/5)*5:Math.round(x));r.push(Math.round(r[5]*1.6/10)*10);return{rent:r,house:Math.round(v[7]*.7/5)*5}}
function build(key){const m=MAPS[key];
 const city=k=>{const cc=m.cc[k],b=60+Math.round(k/7*31)*10;const L=LAND[cc][2].slice(-m.n[k]);return L.map((name,i)=>{const price=b+(i===L.length-1?(k===7?40:k?20:0):0);return{t:'city',cc,name,price,...rents(price)}})};
 const air=i=>({t:'airport',name:m.air[i]+' Airport',price:200}),co=i=>({t:'company',name:m.co[i][0],ic:m.co[i][1],price:150});
 const sides=[[...city(0),T,air(0),S,...city(1),TAX],[...city(2),co(0),air(1),...city(3),T],[...city(4),S,air(2),...city(5),co(1)],[...city(6),T,air(3),...city(7),LUX]];
 const tiles=sides.flatMap((s,k)=>[{...CORNERS[k]},...s.map(t=>({...t}))]),n=tiles.length,next=tiles.map((_,i)=>[(i+1)%n]);
 const [name,...stops]=m.road,from=23,to=31,ids=stops.map(([name,amt])=>{tiles.push({t:'quiet',name,amt,side:1});next.push([]);return tiles.length-1});next[from].push(ids[0]);ids.forEach((id,i)=>next[id]=[ids[i+1]??to]);
 tiles.forEach((t,i)=>t.next=next[i]);if(n!==36)throw Error('A map needs 36 spaces');console.log(m.name,n,'spaces',tiles.filter(t=>t.cc).length,'cities');
 return{name:m.name,tag:m.tag,n,tiles,roads:[{name,from,to,ids}],countries:m.cc}}
const COUNTRY=Object.fromEntries(Object.entries(LAND).map(([c,[name,mark]])=>[c,[name,'',mark]]));
{const all=Object.values(MAPS).flatMap(m=>m.cc);if(new Set(all).size!==all.length)throw Error('A country is on two maps')}
const out={country:COUNTRY,boards:Object.fromEntries(Object.keys(MAPS).map(k=>[k,build(k)]))};
fs.writeFileSync('public/board.js','// The four maps. Generated by tools/build-board.js\n(function(r){const B='+JSON.stringify(out).replace(/\{"t":/g,'\n{"t":')+';\nif(typeof module==="object"&&module.exports)module.exports=B;else r.BOARD=B})(typeof self!=="undefined"?self:this);\n');
const flags={};for(const c in COUNTRY)flags[c]='data:image/svg+xml,'+encodeURIComponent(fs.readFileSync('node_modules/circle-flags/flags/'+c+'.svg','utf8')).replace(/%20/g,' ').replace(/%3D/g,'=').replace(/%3A/g,':').replace(/%2F/g,'/').replace(/%22/g,"'");
fs.writeFileSync('public/flags.js','// Flags: circle-flags, MIT. Generated by tools/build-board.js\nself.FLAGS='+JSON.stringify(flags)+';\n');
