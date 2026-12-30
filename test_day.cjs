const assert=require("node:assert/strict"),camps=require("./world-camps.json"),X=require("./explore.js").make(camps),E=require("./travel.js").make(camps);
const stats={fund:100,energy:100,mood:60},names=new Set(),jobTypes=new Set();
for(const loc of X.ids){
 const m=X.map(loc);
 for(const [i,r] of X.roles.entries()){
  for(const hr of [1,8,13,18]){const sc=X.schedule(m,hr*60,i);for(const p of sc.points){assert(X.walkable(m,p.x,p.y));assert(X.route(m,m.spawn,p).length);}}
  for(let day=1;day<=4;day++){
   let w=E.normalize({...E.fresh(),location:loc,minutes:(day-1)*1440+480});
   const order=X.workOrder(w,r.id);names.add(order.worker);jobTypes.add(order.title);
   assert(!X.workAct(w,"accept",r.id,{x:0,y:0},stats).ok);
   const p=X.schedule(m,w.minutes,i).p,a=X.workAct(w,"accept",r.id,p,stats);assert(a.ok,loc+r.id);assert(!a.effect.fund);
   assert(!X.workAct(a.state,"accept",r.id,p,stats).ok);
   const dest=m.spots.find(p=>p.id===order.target);assert(!X.workAct(a.state,"finish",r.id,dest,{...stats,energy:0}).ok);
   const finish=X.workAct(a.state,"finish",r.id,dest,stats);assert(finish.ok);assert.equal(finish.effect.fund,order.pay);assert.equal(finish.state.work.completed,1);assert(!X.workAct(finish.state,"finish",r.id,dest,stats).ok);
   const saved=E.normalize(JSON.parse(JSON.stringify(finish.state)));assert.equal(saved.work.completed,1);assert.equal(saved.work.earned,order.pay);assert(!X.workAct(saved,"accept",r.id,X.schedule(m,saved.minutes,i).p,stats).ok);
  }
 }
}
assert.equal(names.size,75);assert.equal(jobTypes.size,12);
let w=E.normalize(E.fresh());
for(const [i,r] of X.roles.entries()){
 const m=X.map(w.location),a=X.workAct(w,"accept",r.id,X.schedule(m,w.minutes,i).p,stats);assert(a.ok);const target=m.spots.find(p=>p.id===a.state.work.active.target);const b=X.workAct(a.state,"finish",r.id,target,stats);assert(b.ok);w=b.state;
}
assert.equal(w.work.today.length,3);assert.equal(w.work.completed,3);
const next=E.normalize({...w,location:"camp_pinglin"});assert(!X.workAct(next,"accept","keeper",X.schedule(X.map(next.location),next.minutes,0).p,stats).ok);
const tomorrow=E.normalize({...next,minutes:next.minutes+1440});assert.equal(tomorrow.work.today.length,0);assert.equal(tomorrow.work.completed,3);assert(X.workAct(tomorrow,"accept","keeper",X.schedule(X.map(tomorrow.location),tomorrow.minutes,0).p,stats).ok);
assert(!X.workAct({...tomorrow,stay:{active:{}}},"accept","keeper",X.schedule(X.map(tomorrow.location),tomorrow.minutes,0).p,stats).ok);
assert.equal(X.workRank({xp:2400}),"山海生活職人");console.log("PASS: 75 named residents, 12 job types, 300 accept/finish cycles, 300 patrol schedules, daily cross-zone limit, reload, energy checks and duplicate prevention.");
