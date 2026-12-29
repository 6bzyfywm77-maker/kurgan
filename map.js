// kattaqorgon.json (Overpass API eksporti) -> o'yin xaritasi
(function(){
const lat0=39.910,lon0=66.260,M=111320,kx=M*Math.cos(lat0*Math.PI/180),LIM=4900;
const WIDTH={motorway:16,trunk:16,primary:15,secondary:13,tertiary:10,trunk_link:8,primary_link:8,secondary_link:8,tertiary_link:8,residential:7,unclassified:6,living_street:6,service:4};
let osm;
try{const r=new XMLHttpRequest();r.open('GET','kattaqorgon.json?v=10',false);r.send();if(r.status!==200&&r.status!==0)throw r.status;osm=JSON.parse(r.responseText)}
catch(e){document.getElementById('start').textContent='kattaqorgon.json topilmadi yoki o‘qilmadi. Faylni index.html yoniga qo‘ying va sahifani server orqali oching.';throw e}
const names=[''],ids=new Map([['',0]]),roads=[];
for(const el of osm.elements){
 const t=el.tags||{},w=WIDTH[t.highway];if(el.type!=='way'||!w||!el.geometry)continue;
 const name=t.name||'';if(!ids.has(name)){ids.set(name,names.length);names.push(name)}
 let p=[];const flush=()=>{if(p.length>=4)roads.push([w,ids.get(name),p]);p=[]};
 for(const g of el.geometry){
  const x=Math.round((g.lon-lon0)*kx),z=Math.round((lat0-g.lat)*M);
  if(Math.abs(x)>LIM||Math.abs(z)>LIM){flush();continue}
  p.push(x,z)}
 flush()}
window.GAME_DATA.map=[names,roads];
const B=[],A=[],P=[];
const pts=g=>{const p=[];for(const q of g||[]){const x=(q.lon-lon0)*kx,z=(lat0-q.lat)*M;if(Math.abs(x)>LIM||Math.abs(z)>LIM)return[];p.push([x,z])}if(p.length>3&&Math.hypot(p[0][0]-p[p.length-1][0],p[0][1]-p[p.length-1][1])<.5)p.pop();else return[];return p};
for(const el of osm.elements){const t=el.tags||{};
 if(el.type==='node'){if(t.name&&(t.amenity||t.shop))P.push([(t.name),(el.lon-lon0)*kx,(lat0-el.lat)*M]);continue}
 const kind=t.building?'b':(t.natural==='water'||t.waterway==='riverbank')?'w':(t.leisure==='park'||/^(grass|forest|orchard|meadow)$/.test(t.landuse))?'g':0;if(!kind)continue;
 for(const g of el.type==='way'?[el.geometry]:(el.members||[]).filter(q=>q.role==='outer').map(q=>q.geometry)){const p=pts(g);if(p.length<3)continue;
  if(kind!=='b'){A.push([kind,p]);continue}
  B.push([p,parseInt(t['building:levels'])||(/apartments/.test(t.building)?4:/school|college|public|commercial/.test(t.building)?2:1)]);
  if(t.name)P.push([t.name,p.reduce((s,q)=>s+q[0],0)/p.length,p.reduce((s,q)=>s+q[1],0)/p.length])}}
window.GAME_DATA.real={B,A,P};
})();
