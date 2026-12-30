const assert=require('node:assert/strict'),camps=require('./world-camps.json'),X=require('./explore.js').make(camps),W=require('./wild.js'),E=W.make(X),Travel=require('./travel.js').make(camps),stats={fund:2000,energy:75,mood:50};
let harvested=0,fish=0,sites=0;
const act=(w,cmd,id,p,stat=stats)=>E.act(w,cmd,id,p,stat);
for(const loc of X.ids){
 const m=X.map(loc),nodes=E.sites(loc),k=nodes.find(n=>n.kind==="kitchen");assert.equal(nodes.filter(n=>n.kind==="gather").length,3);assert(k);assert.equal(new Set(nodes.map(p=>p.x+","+p.y)).size,nodes.length);
 let w=Travel.normalize({...Travel.fresh(),location:loc});
 for(const n of nodes){
  sites++;assert(X.walkable(m,n.x,n.y)&&X.route(m,m.spawn,n).length);
  assert(!act(w,n.kind==="fish"?"cast":"gather",n.id,{x:0,y:0}).ok);
  if(n.kind==="gather"){
   for(let i=0;i<2;i++){const r=act(w,"gather",n.id,n);assert(r.ok);w=r.state;harvested++;assert.equal(w.wild.bag[n.item],(i+1)*2);}
   assert(!act(w,"gather",n.id,n).ok);assert(!act({...w,minutes:w.minutes+1440},"gather",n.id,n,{...stats,energy:0}).ok);
  }
  if(n.kind==="fish"){
   assert([[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>m.tiles[(n.y+dy)*m.W+n.x+dx]==="water"));
   for(let a=0;a<2;a++){
    let r=act(w,"cast",n.id,n);assert(r.ok);w=r.state;assert(!act(w,"land","",n).ok);
    while(w.wild.fishing&&w.wild.fishing.progress<100){
     const f=w.wild.fishing;r=act(w,f.tension>57?"release":"reel","",n);assert(r.ok);w=r.state;assert(w.wild.fishing,"reasonable fishing strategy should succeed");
    }
    while(w.wild.fishing.tension>82){r=act(w,"release","",n);assert(r.ok);w=r.state;}
    r=act(w,"land","",n);assert(r.ok);w=r.state;fish++;assert.equal(w.wild.bag[n.item],a+1);assert(!act(w,"land","",n).ok);
   }
   assert(!act(w,"cast",n.id,n).ok);
  }
 }
 const bag={...w.wild.bag},local=E.order(w),r=act(w,"cook",local.recipe,k);assert(r.ok,loc+local.recipe);w=r.state;assert.equal(w.wild.bag[local.recipe],1);assert(w.wild.recipes.includes(local.recipe));
 const paid=act(w,"serve",local.recipe,k);assert(paid.ok);assert.equal(paid.effect.fund,local.price);w=paid.state;assert(!act(w,"serve",local.recipe,k).ok);assert.equal(w.wild.served,1);
 const reload=Travel.normalize(JSON.parse(JSON.stringify(w)));assert.equal(reload.wild.served,1);assert.equal(reload.wild.earned,local.price);
 const tomorrow=Travel.normalize({...reload,minutes:reload.minutes+1440});assert.equal(E.stock(tomorrow.wild,loc,nodes[0]),2);assert(!E.order(tomorrow).done);
}
assert.equal(sites,115);assert.equal(harvested,150);assert.equal(fish,30);assert.equal(E.fishTotal,15);
let loc="hub_north",k=E.sites(loc).find(n=>n.kind==="kitchen"),w=Travel.normalize({...Travel.fresh(),wild:{...E.fresh(),bag:Object.fromEntries(Object.keys(W.GOODS).filter(id=>!W.RECIPES.some(r=>r.id===id)).map(id=>[id,30]))}});
for(const r of W.RECIPES){const cooked=act(w,"cook",r.id,k);assert(cooked.ok,r.id);w=cooked.state;const ate=act(w,"eat",r.id,k);assert(ate.ok);assert.equal(ate.effect.energy,r.energy);w=ate.state;assert(!act(w,"eat",r.id,k).ok);}
assert.equal(w.wild.recipes.length,8);
assert(!act(w,"upgrade","kitchen",k).ok);
for(let d=0;d<8;d++){
 w=Travel.normalize({...w,minutes:w.minutes+1440});const o=E.order(w);
 let r=act(w,"cook",o.recipe,k);assert(r.ok);w=r.state;r=act(w,"serve",o.recipe,k);assert(r.ok);w=r.state;
 if(d===2){r=act(w,"upgrade","kitchen",k);assert(r.ok);assert.equal(r.effect.fund,-60);w=r.state;assert.equal(w.wild.business[loc].lv,2);}
}
const up=act(w,"upgrade","kitchen",k);assert(up.ok);assert.equal(up.effect.fund,-120);assert.equal(up.state.wild.business[loc].lv,3);assert(!act(up.state,"upgrade","kitchen",k).ok);
let sane=E.normalize({schema:1,bag:{herb:900,evil:99,corn:-3},recipes:["tisane","tisane","bogus"]},2,loc);assert.equal(sane.bag.herb,30);assert.equal(sane.bag.evil,undefined);assert.deepEqual(sane.recipes,["tisane"]);
console.log("PASS: 115 reachable activity sites; 150 resource harvests, 30 successful fishing rounds with limits; all 8 recipes, 25 orders, storage, day refresh, upgrade levels and malformed import.");
