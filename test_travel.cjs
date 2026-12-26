const assert=require("node:assert/strict"),fs=require("node:fs");
const {make,HUBS,MODES,POINTS}=require("./travel.js");
const html=fs.readFileSync(__dirname+"/index.html","utf8"),camps=JSON.parse(html.match(/CAMPS=(\[.*?\])\s*[,;]/s)[1]),E=make(camps);
let s=E.fresh(),stats={fund:100000,energy:100,mood:50};const owned=["transit","moto","car","camper"];
assert.equal(E.nodes.length,25);assert.equal(E.edges.length,27);for(const a of E.nodes)for(const b of E.nodes){let p=E.path(a.id,b.id);assert(p&&p[0]===a.id&&p.at(-1)===b.id);for(let i=1;i<p.length;i++)assert(E.edge(p[i-1],p[i]));}
let combos=0;
for(const e of E.edges)for(const mode of E.modes(e)){
 const w={...s,location:e.a,visited:[e.a]};
 const q=E.quote(w,e.b,mode,owned,[]),start=E.start(w,e.b,mode,stats,owned,[]);assert(q.ok&&start.ok);
 assert.equal(start.effect.fund,-q.cost);assert.equal(start.effect.energy,-q.energy);
 let a=E.control(start.state.active,["transit","ferry"].includes(mode)?"go":"slow"),steps=0;
 while(a.dist<e.len&&steps++<3000){let g=E.gates(e)[a.gate];if(g)a.targetLane=g.lane;a=E.tick(a,.1);}
 assert(a.dist===e.len,"finish "+e.id+" "+mode);assert(a.score===100,"safe score "+e.id+" "+mode+" "+a.score);
 const r=E.finish(start.state,a);assert(r.ok);assert.equal(r.state.location,e.b);assert.deepEqual(r.state.active,null);assert.equal(E.stamps(r.state),1);assert(r.state.minutes>s.minutes);
 assert(!E.finish(r.state,a).ok,"no replay arrival");combos++;
}
assert(!E.start(s,"hub_central","car",stats,["transit"],[]).ok);
assert(!E.start(s,"hub_island","ferry",stats,owned,[]).ok);
assert(!E.start(s,"camp_pinglin","transit",{fund:0,energy:100},owned,[]).ok);
const buddy=camps[0].id;
let q=E.quote(s,"camp_pinglin","transit",owned,[]);s=E.service(s,"buddy:"+buddy,stats,[buddy]).state;assert(E.quote(s,"camp_pinglin","transit",owned,[buddy]).energy===q.energy-1);
let r=E.start(s,"camp_pinglin","transit",stats,owned,[buddy]);assert(r.ok);assert.deepEqual(r.state.active.buddies,[buddy]);const a=E.control(r.state.active,"go");let d=a;for(let i=0;i<25;i++)d=E.tick(d,.1);const save=E.normalize({...r.state,active:d});assert(save.active.dist>0);assert(save.active.speed===0&&!save.active.cruise);assert(!E.start(save,"hub_central","transit",stats,owned,[]).ok);assert(E.cancel(save).state.location==="hub_north");
for(const h of HUBS)for(const p of POINTS){const v=E.service({...s,location:h.id},"visit:"+p.id,stats);assert(v.ok);assert.equal(E.service(v.state,"visit:"+p.id,stats).state.checked.length,1);}
assert(E.service(s,"buy",stats).state.supplies===3);assert(E.service(s,"eat",{...stats,energy:70}).effect.energy===15);assert(E.service(s,"rest",stats).effect.energy===20);assert(E.climate({...s,minutes:20*60}).time==="night");assert(E.climate({...s,minutes:8*1440+480}).season===1);assert(E.normalize({schema:1,location:"__proto__",supplies:999,checked:["hub_north|bogus|market"]}).location==="hub_north");assert.equal(E.normalize({schema:1,location:"hub_north",supplies:99}).supplies,8);
const failStart=E.start(E.fresh(),"hub_central","moto",stats,owned,[]);let f=E.control(failStart.state.active,"go");while(f.dist<E.edgeBy[f.edge].len){f=E.tick(f,.1);}assert(f.score<80,"unsafe driving should lose score");
console.log("PASS:",E.nodes.length,"locations,",E.edges.length,"connected roads/ferries,",combos,"playable edge/transport combinations; save reload, no duplicate charge, companion effect, station check-ins, purchases, clock, weather and unsafe driving penalties.");
