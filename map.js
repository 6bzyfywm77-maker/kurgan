// kattaqorgon.json (Overpass API eksporti) -> o'yin xaritasi
(function(){
const lat0=39.910,lon0=66.260,M=111320,kx=M*Math.cos(lat0*Math.PI/180),LIM=4900;
const WIDTH={motorway:16,trunk:16,primary:15,secondary:13,tertiary:10,trunk_link:8,primary_link:8,secondary_link:8,tertiary_link:8,residential:7,unclassified:6,living_street:6,service:4};
let osm;
try{const r=new XMLHttpRequest();r.open('GET','kattaqorgon.json?v=7',false);r.send();if(r.status!==200&&r.status!==0)throw r.status;osm=JSON.parse(r.responseText)}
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
})();
