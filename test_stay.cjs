const assert=require("node:assert/strict"),fs=require("node:fs");
const {make,KIT,BADGES,EVENTS}=require("./stay.js"),{make:worldFactory}=require("./travel.js");
const camps=JSON.parse(fs.readFileSync(__dirname+"/index.html","utf8").match(/CAMPS=(\[.*?\])\s*[,;]/s)[1]),E=make(camps),W=worldFactory(camps),stats={fund:1000,energy:100,mood:50};
let count=0;
for(const camp of camps){
 let w=W.normalize({...W.fresh(),location:camp.id,minutes:480}),wallet={...stats};
 const act=(cmd,success=true)=>{let r=E.act(w,cmd,wallet,W.climate(w));assert.equal(r.ok,success,cmd+" "+camp.id+" "+r.reason);if(r.ok){w=W.normalize(r.state);wallet.fund+=r.effect.fund||0;wallet.energy=Math.min(100,wallet.energy+(r.effect.energy||0));wallet.mood=Math.min(100,wallet.mood+(r.effect.mood||0));}return r;};
 assert(act("checkin").ok);assert.equal(wallet.fund,985);
 act("checkin",false);assert.equal(wallet.fund,985);
 assert(!W.quote(w,W.adj(camp.id)[0].to,W.modes(W.adj(camp.id)[0].edge)[0],["transit"],[]).ok);
 assert(!W.service(w,"wait",wallet).ok);
 act("sleep",false);act("place:canopy:0",false);act("place:tent:0");act("place:table:1");act("place:lantern:2");act("buy:canopy");act("buy:canopy",false);act("place:canopy:3");act("place:tent:3",false);
 assert.equal(w.stay.sites[camp.id].bestLayout,4);assert(w.stay.sites[camp.id].badges.includes("layout"));
 act("place:tent:4");assert.equal(w.stay.active.slots[0],null);assert.equal(w.stay.active.slots[4],"tent");
 act("pack:0",false);
 act("meal");assert.equal(w.supplies,1);act("meal",false);assert.equal(w.supplies,1);
 act("chat");act("chat",false);act("tea");act("help");
 const e=E.eventFor(w,W.climate(w));act("event:invalid:0",false);act("event:"+e.id+":0");act("event:"+e.id+":0",false);
 // Rest/clock, repeating 3 actual consecutive nights, departure and future camp.
 for(let i=0;i<3;i++){
  if(i){act("chat");act("meal",false); // no food; buy then meal
    act("buyfood");act("meal");act("help");}
  while(W.climate(w).hour<18)act("wait");
  const old=w.minutes;act("sleep");assert(w.minutes>old&&W.climate(w).hour===6);act("sleep",false);
 }
 assert.equal(w.stay.active.nights,3);assert.equal(w.stay.sites[camp.id].nights,3);assert(w.stay.sites[camp.id].badges.includes("long"));assert(w.stay.sites[camp.id].badges.includes("meal"));
 while(w.stay.active.tidy<80)act("clean");
 act("checkout");assert(!w.stay.active);assert(w.stay.kit.includes("canopy"));assert(w.stay.sites[camp.id].badges.includes("clean"));assert(w.stay.sites[camp.id].badges.includes("first"));
 const oldCount=E.count(w.stay);act("checkin");assert(w.stay.active.slots.every(v=>v===null));act("checkout");assert.equal(E.count(w.stay),oldCount);
 assert(W.quote(w,W.adj(camp.id)[0].to,W.modes(W.adj(camp.id)[0].edge)[0],["transit"],[]).ok);
 count++;
}
assert.equal(count,20);
const bad=E.normalize({schema:1,kit:["bogus"],sites:{bad:{nights:10},camp_pinglin:{nights:2,badges:["long"],bond:1e9}},active:{camp:"camp_pinglin",started:5,slots:["tent","tent","bogus"],tidy:-1,lastNight:1e10,daily:["meal","meal","other"]}}, "camp_pinglin",false,480);
assert.equal(bad.kit.length,3);assert.equal(bad.active.slots[1],null);assert.equal(bad.active.slots[2],null);assert.equal(bad.active.tidy,0);assert.deepEqual(bad.active.daily,["meal"]);assert(!bad.sites.camp_pinglin.badges.includes("long"));assert.equal(bad.sites.camp_pinglin.bond,100);assert(!bad.sites.bad);
assert(!E.normalize(bad,"camp_shimen",false,480).active);
assert(!E.normalize(bad,"camp_pinglin",true,480).active);
assert(!E.schedule(60,"clear").present&&E.schedule(8*60,"clear").present);
assert.notEqual(E.schedule(8*60,"clear").id,E.schedule(14*60,"clear").id);
assert.equal(E.schedule(14*60,"rain").id,"rain");
const w={...W.fresh(),location:camps[0].id};
assert(!E.act(w,"checkin",{fund:0,energy:100},W.climate(w)).ok);
const all=E.fresh();for(const c of camps)all.sites[c.id]={visits:1,nights:3,bestLayout:4,meals:3,bond:60,events:EVENTS.slice(0,4).map(x=>x.id),clean:1,maxStay:3};
assert.equal(E.count(E.normalize(all,camps[0].id,false,480)),140);
console.log("PASS: 20 camps × check-in, layout, inventory, time, overnight x3, NPC friendship, event protection, meals and supply consumption, no duplicate costs, cleanup, checkout, 140 unique badges and save validation.");
