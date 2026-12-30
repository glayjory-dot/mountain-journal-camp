const assert=require("node:assert/strict"),fs=require("node:fs"),crypto=require("node:crypto");
const camps=require("./world-camps.json"),{make,W,H}=require("./explore.js"),X=make(camps),E=require("./travel.js").make(camps);
let world=E.fresh(),count=0,rooms=0;const unique=new Set();assert.equal(X.ids.length,25);assert.equal(X.total,120);
for(const id of X.ids){
 const m=X.map(id),start=m.spawn;assert.equal(m.tiles.length,W*H);unique.add(crypto.createHash("sha256").update(m.tiles.join(",")).digest("hex"));assert(X.walkable(m,start.x,start.y));
 assert(!X.walkable(m,0,0));const bad=m.tiles.findIndex(t=>t==="brush"||t==="water"||t==="rock");assert(bad>=0);assert(!X.walkable(m,bad%W,Math.floor(bad/W)));
 world={...world,location:id};let at=start;
 for(const spot of m.spots){
  const path=X.route(m,at,spot);assert(path.length>0,id+" "+spot.id);assert.deepEqual(path[0],at);assert.deepEqual(path.at(-1),{x:spot.x,y:spot.y});
  for(let i=1;i<path.length;i++){assert(X.walkable(m,path[i].x,path[i].y));assert.equal(Math.abs(path[i].x-path[i-1].x)+Math.abs(path[i].y-path[i-1].y),1);}
  assert(!X.discover(world,spot.id,{x:-2,y:-2},!!spot.room).ok);assert(!X.discover(world,spot.id,spot,!spot.room).ok);
  const r=X.discover(world,spot.id,spot,!!spot.room);assert(r.ok&&r.isNew);assert.equal(r.effect.mood,3);assert.equal(r.state.minutes,world.minutes+10);
  world=r.state;const dup=X.discover(world,spot.id,spot,!!spot.room);assert(!dup.isNew);assert.equal(dup.state.minutes,world.minutes);assert.deepEqual(dup.effect,{});
  world=dup.state;count++;if(spot.room)rooms++;at={x:spot.x,y:spot.y};
  assert.equal(X.savePos(world,at).state.explore.positions[id].x,at.x);
 }
}
assert.equal(unique.size,25);assert.equal(count,120);assert.equal(rooms,35);assert.equal(X.count(world.explore),120);assert.equal(X.roomCount(world.explore),35);assert.equal(world.explore.journal.length,120);
const stored=E.normalize(JSON.parse(JSON.stringify(world)));assert.equal(X.count(stored.explore),120);assert.equal(X.roomCount(stored.explore),35);
assert.equal(X.normalize({schema:1,found:{camp_pinglin:["bridge","bridge","unknown"],bogus:["x"]},positions:{camp_pinglin:{x:100,y:-5}}}).found.camp_pinglin.length,1);
const old=E.normalize({schema:1,location:"camp_pinglin",supplies:4,visited:["camp_pinglin"],stay:{schema:1,kit:["tent","table","lantern"],sites:{}}});
assert.equal(old.supplies,4);assert.equal(X.count(old.explore),0);assert.deepEqual(old.roadViews,[]);assert(!X.savePos({...old,active:{}},{x:5,y:18}).ok);
const stats={fund:100000,energy:100,mood:50},owned=["moto","car","camper"];let road=E.fresh();let n=0;
for(const e of E.edges){
 for(const mode of E.modes(e)){
  let s={...road,location:e.a,roadViews:road.roadViews.filter(x=>x!==e.id)};
  const st=E.start(s,e.b,mode,stats,owned,[]);assert(st.ok);const a=st.state.active;
  assert(!E.scenic(st.state,a).ok);const mid={...a,dist:e.len*.5,speed:5,cruise:true};
  if(!["transit","ferry"].includes(mode))assert(!E.scenic(st.state,mid).ok);
  const stop={...mid,speed:0,cruise:false};const r=E.scenic(st.state,stop);assert(r.ok);assert.equal(r.effect.mood,3);assert(!E.scenic(r.state,stop).ok);assert(E.normalize(r.state).roadViews.includes(e.id));road={...road,roadViews:[...new Set([...road.roadViews,e.id])]};n++;
 }
}
assert.equal(road.roadViews.length,27);assert.equal(n,90);assert.equal(E.normalize({...road,roadViews:[...road.roadViews,"bad",road.roadViews[0]]}).roadViews.length,27);
console.log("PASS: 25 distinct collision maps, all 120 landmarks reachable by contiguous routes, 35 rooms, save migration/dedup; 27 scenic postcards and 90 vehicle-mode checks.");
