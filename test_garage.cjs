const assert=require("node:assert/strict"),fs=require("node:fs"),{make}=require("./travel"),G=require("./garage");
const camps=JSON.parse(fs.readFileSync(__dirname+"/index.html","utf8").match(/CAMPS=(\[.*?\])\s*[,;]/s)[1]);
const E=make(camps),stats={fund:100000,energy:100,mood:50},owned=["transit","moto"],noBike=["transit"];
let s=E.fresh();
assert.equal(G.ITEMS.length,16);assert.equal(G.TOURS.length,8);assert.equal(G.RACKS.length,3);
let to="camp_pinglin";assert(!E.quote(s,to,"moto",noBike,[]).ok);
let r=G.act(s,"rental",stats,noBike);assert(r.ok&&r.state.garage.rental);s=r.state;
let q=E.quote(s,to,"moto",noBike,[]);assert(q.ok&&q.ride.rented&&q.ride.fee===35);
r=E.start(s,to,"moto",stats,noBike,[]);assert(r.ok&&r.state.garage.fuel===100&&r.state.garage.condition===100);
let run=E.control(r.state.active,"slow");for(let i=0;i<200;i++){const gate=E.gates(q.e)[run.gate];if(gate)run.targetLane=gate.lane;run=E.tick(run,.1);if(run.dist>=q.e.len)break;}
assert(run.dist>0);let save=E.normalize({...r.state,active:run});if(run.dist<q.e.len){assert(save.active&&save.active.ride.rented);assert.equal(save.active.speed,0);assert(!G.act(save,"pack:tent",stats,owned).ok);assert(!E.start(save,to,"moto",stats,noBike,[]).ok);}
const cancelled=E.cancel(r.state);assert(cancelled.ok&&cancelled.state.garage.fuel===100);
assert(!E.start(s,to,"moto",{fund:0,energy:100},noBike,[]).ok);
q=E.quote(s,to,"moto",owned,[]);assert(q.ok&&!q.ride.rented&&q.ride.fee===0);
r=E.start(s,to,"moto",stats,owned,[]);assert(r.ok);assert.equal(r.state.garage.fuel,100-q.ride.fuel);assert.equal(r.state.garage.condition,100-q.ride.wear);
assert(!E.quote({...s,garage:{...s.garage,fuel:0}},to,"moto",owned,[]).ok);
assert(!E.quote({...s,garage:{...s.garage,condition:15}},to,"moto",owned,[]).ok);
let g=r.state.garage;let isolated={...s,garage:g};let refill=G.act(isolated,"fuel",stats,owned);assert(refill.ok&&refill.state.garage.fuel===100&&refill.effect.fund<0&&refill.state.minutes===s.minutes+15);
let service=G.act(isolated,"service",stats,owned);assert(service.ok&&service.state.garage.condition===100);
assert(!G.act(s,"fuel",stats,noBike).ok);assert(!G.act(s,"buy:camera",{fund:0},owned).ok);
for(const i of G.ITEMS.filter(i=>i.price)){let buy=G.act(s,"buy:"+i.id,stats,owned);assert(buy.ok);s=buy.state;assert(!G.act(s,"buy:"+i.id,stats,owned).ok);s=G.act(s,"pack:"+i.id,stats,owned).state;}
assert(G.load(s.garage,s.supplies).over);assert(!E.quote(s,to,"moto",owned,[]).ok);
s=G.act(s,"rack",stats,owned).state;s=G.act(s,"rack",stats,owned).state;assert.equal(s.garage.rack,2);assert(!G.act(s,"rack",stats,owned).ok);
s=G.act(s,"pack:box",stats,owned).state;s=G.act(s,"pack:table",stats,owned).state;s=G.act(s,"pack:tarp",stats,owned).state;assert(!G.load(s.garage,s.supplies).over);
assert(!G.act(s,"paint:1",stats,owned).ok);
let legs=0;s=E.fresh();s=G.act(s,"rental",stats,noBike).state;
for(const t of G.TOURS){
 s={...s,location:t.route[0]};s=G.act(s,"tour:"+t.id,stats,noBike).state;
 for(let i=1;i<t.route.length;i++){
  const edge=E.edge(s.location,t.route[i]);assert(edge&&edge.kind!=="ferry");
  const started=E.start(s,t.route[i],"moto",stats,noBike,[]);assert(started.ok);let a=E.control(started.state.active,"slow"),steps=0;
  while(a.dist<edge.len&&steps++<3000){let gate=E.gates(edge)[a.gate];if(gate)a.targetLane=gate.lane;a=E.tick(a,.1);}
  assert(a.score===100&&a.dist===edge.len);const failed=E.finish(started.state,{...a,score:60});assert(failed.ok&&failed.state.garage.tour.step===i-1);
  const done=E.finish(started.state,a);assert(done.ok);assert(!E.finish(done.state,a).ok);s=E.normalize(JSON.parse(JSON.stringify(done.state)));legs++;
  if(i<t.route.length-1)assert.equal(s.garage.tour.step,i);
 }
 assert(s.garage.done.includes(t.id)&&s.garage.tour===null);
}
assert.equal(s.garage.done.length,8);assert.equal(s.garage.rides,legs);assert.equal(s.garage.rented,legs);assert.equal(s.garage.safe,legs);assert(G.act(s,"paint:2",stats,owned).ok);
const malformed=G.normalize({schema:1,fuel:999,condition:-10,owned:["__proto__","constructor","camera"],packed:["camera","camera","bad"],paint:99,tour:{id:"constructor",step:0}});assert.equal(malformed.fuel,100);assert.equal(malformed.condition,0);assert.deepEqual(malformed.packed,["camera"]);assert.equal(malformed.paint,0);assert.equal(malformed.tour,null);
assert.deepEqual(E.normalize({schema:1,location:"hub_north"}).garage,G.fresh());
console.log("PASS: 16 loadout items, 3 rack capacities, rental and owned fuel/wear, load limit, fund and duplicate checks, old save and malformed import, 8 tours / "+legs+" safe legs, unsafe does not progress, paint unlock.");
