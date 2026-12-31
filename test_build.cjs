const assert=require("node:assert/strict"),fs=require("node:fs"),{make,KIT,STYLE,WIDTH,HEIGHT,ENTRY,ANCHORS,valid,route,blocked,footprint}=require("./stay"),Wf=require("./travel").make;
const camps=JSON.parse(fs.readFileSync(__dirname+"/index.html","utf8").match(/CAMPS=(\[.*?\])\s*[,;]/s)[1]),E=make(camps),W=Wf(camps);
const ids=Object.keys(KIT);assert.equal(ids.length,15);assert.equal(WIDTH*HEIGHT,63);
const original=["tent","canopy","table","fire","lantern","lounge"],perms=a=>a.length?a.flatMap(x=>perms(a.filter(y=>y!==x)).map(p=>[x,...p])):[[]];
const legacyPerm=perms(original);let migrated=0,styles=0,chapters=0;
for(const c of camps){
 for(const row of legacyPerm){const s=E.normalize({schema:1,kit:original,active:{camp:c.id,started:0,slots:row}},c.id,false,480);assert.deepEqual(s.active.slots,row);assert.equal(s.active.layout.length,6);migrated++;}
 let w=W.normalize({...W.fresh(),location:c.id,minutes:480,supplies:8}),wallet={fund:20000,energy:100,mood:50};
 function act(cmd,ok=true){const before=JSON.stringify(w),r=E.act(w,cmd,wallet,W.climate(w));assert.equal(r.ok,ok,c.id+" "+cmd+" "+r.reason);assert.equal(JSON.stringify(w),before,"pure transaction");if(r.ok){w=W.normalize(r.state);wallet.fund+=r.effect.fund||0;wallet.energy=Math.min(100,wallet.energy+(r.effect.energy||0));wallet.mood=Math.min(100,wallet.mood+(r.effect.mood||0));}return r;}
 act("checkin");act("build:tent:4:6:0",false);act("build:tent:8:6:0",false);act("build:tent:0:0:9",false);act("build:tent::0:0",false);
 act("build:tent:0:0:0");act("build:table:0:0:0",false);act("build:table:2:0:1");assert(w.stay.active.layout.find(p=>p.id==="table").rot);
 act("build:table:2:0:1",false);act("build:lantern:5:0:0");act("style:light");act("style:light",false);styles++;
 act("remember");const plan=JSON.stringify(w.stay.sites[c.id].plan);act("remove:lantern");act("restore");assert.equal(JSON.stringify(w.stay.active.layout),plan);
 // Acquire new equipment once. Try for all 15 simultaneously if a connected arrangement exists.
 for(const k of ids.filter(v=>!w.stay.kit.includes(v))){act("buy:"+k);act("buy:"+k,false);}
 function clear(){for(const p of w.stay.active.layout.slice())act("remove:"+p.id);}
 function place(k){if(w.stay.active.layout.some(p=>p.id===k))return;for(let y=0;y<HEIGHT;y++)for(let x=0;x<WIDTH;x++)for(const rot of [false,true])if(valid(c,w.stay.active.layout,{id:k,x,y,rot})){act("build:"+k+":"+x+":"+y+":"+(rot?1:0));return;}assert.fail("no space "+k);}
 for(const id of ["cozy","chef","rain"]){clear();const target=[...new Set([...STYLE[id].need,"tent","table","lantern","fire"])].slice(0,Math.max(6,STYLE[id].need.length));for(const k of target)place(k);assert(E.meetsStyle(w.stay.active.layout,id));const before=wallet.fund;act("style:"+id);assert.equal(wallet.fund,before+STYLE[id].reward);act("style:"+id,false);styles++;}
 // Test connectivity for final layout and collision boundary.
 const layout=w.stay.active.layout;const locked=blocked(c,layout);for(let y=0;y<HEIGHT;y++)for(let x=0;x<WIDTH;x++)if(!locked.has(x+","+y)){const p=route(c,layout,ENTRY,[x,y]);assert(p&&p.every(v=>!locked.has(v.join(","))));}
 assert.equal(new Set(layout.flatMap(p=>footprint(p).map(v=>v.join(",")))).size,layout.reduce((n,p)=>n+footprint(p).length,0));
 // Test story conditions and all 3 chapters; own actual daily/overnight actions.
 clear();for(const k of ["tent","table","lantern","coffee","water","drying","crate","canopy","hammock","stove"])place(k);
 // First verify new prop effects. Each uses guarded daily action.
 wallet.energy=50;let beforeSupply=w.supplies;act("brew");assert.equal(w.supplies,beforeSupply-1);act("brew",false);act("wash");act("wash",false);act("dry");act("dry",false);act("organize");act("organize",false);
 while(W.climate(w).hour<6||W.climate(w).hour>=22)act("wait");
 // Allow actual story unlock through daily relationship actions.
 for(let i=0;i<3;i++){
  while(W.climate(w).hour<6||W.climate(w).hour>=22)act("wait");
  // use newly earned bond on each successive game day until chapter requirement met.
  let guard=0;
  while(E.storyReason(w.stay.sites[c.id],w.stay.active)){
   assert(++guard<20,"chapter reachable");
   if(W.climate(w).hour>=19)act("sleep");while(W.climate(w).hour<6)act("wait");
   let today=w.stay.active.dailyDay===W.climate(w).day?w.stay.active.daily:[];
   if(!today.includes("chat"))act("chat");
   if(!today.includes("tea")){if(w.supplies<1)act("buyfood");act("tea");}
   if(!today.includes("help"))act("help");
   if(!E.storyReason(w.stay.sites[c.id],w.stay.active)&&W.climate(w).hour<22)break;
   while(W.climate(w).hour<18)act("wait");act("sleep");
  }
  while(W.climate(w).hour<6||W.climate(w).hour>=22)act("wait");
  const prev=wallet.fund;act("chapter");assert.equal(wallet.fund,prev+25*(i+1));assert.equal(w.stay.sites[c.id].chapter,i+1);act("chapter",false);chapters++;
  while(W.climate(w).hour<18)act("wait");act("sleep");
 }
 // Restored plans and all achievements survive checkout and next visit.
 act("checkout");assert.equal(w.stay.active,null);assert(w.stay.sites[c.id].plan.length>=10);assert.equal(w.stay.sites[c.id].styles.length,4);assert.equal(w.stay.sites[c.id].chapter,3);
 act("checkin");act("restore");assert(w.stay.active.layout.length>=10);act("chapter",false);act("checkout");
}
assert.equal(migrated,14400);assert.equal(styles,80);assert.equal(chapters,60);
const c=camps[0],mal=E.normalize({schema:1,kit:ids,active:{camp:c.id,started:0,layout:[{id:"tent",x:0,y:0},{id:"tent",x:5,y:0},{id:"table",x:0,y:0},{id:"coffee",x:999,y:0},{id:"water",x:4,y:6}]}},c.id,false,480);
assert.deepEqual(mal.active.layout.map(p=>p.id),["tent"]);
console.log("PASS: 14,400 V2.6 layouts, all 20 camps, 63-grid collisions/rotation/walkability, 80 style awards, 60 story chapters, four equipment interactions, blueprint restore, duplicate and malformed save protection.");
