const assert=require("node:assert/strict");
require("./ecology.js");require("./base.js");
const A=global.ShanlanBaseEngine,E=global.ShanlanEcologyEngine;
let s=A.fresh(),p={eco:100,tasks:80,notes:40,expeditions:21,owned:[]};
const add=(k,x,y,r=false)=>{let a=A.place(s,p,k,x,y,r);assert(a.ok,a.msg);s=a.s;};
assert.equal(A.materials(s,{}),12);
assert(!A.place(s,p,"tent",0,0,false).ok);
add("tent",2,0);assert(!A.place(s,p,"table",2,0,false).ok);
add("table",3,1);add("canopy",4,2,true);
assert(!A.place(s,p,"shed",0,2,false).ok);
const ids=Object.keys(E.DATA),row=id=>({...E.blank(id),met:true,day:true,night:true,litter:E.LITTER.slice(),secret:true});
assert(A.guestReason(s,E.blank(ids[0])));
for(let i=0;i<2;i++){const r=A.host(s,row(ids[i]));assert(r.ok);s=r.s;}
assert.equal(A.expandReason(s,p),"");s.tier=2;
add("shed",6,0);add("kitchen",3,0);add("lounge",5,4);
for(let i=0;i<4;i++){while(A.chapter(s,ids[i])<2){const r=A.host(s,row(ids[i]));assert(r.ok,r.msg);s=r.s;}}
assert.equal(A.expandReason(s,p),"");s.tier=3;for(const k of ["deck","lantern"]){let found=false;outer:for(let y=0;y<7;y++)for(let x=0;x<10;x++){const r=A.place(s,p,k,x,y,false);if(r.ok){s=r.s;found=true;break outer;}}assert(found,k);}
s.team=[ids[0]];
for(const id of ids){while(A.chapter(s,id)<3){const r=A.host(s,row(id));assert(r.ok,r.msg);s=r.s;}}
assert.equal(s.guests.length,60);assert(!A.host(s,row(ids[0])).ok);assert.equal(A.affinity(s,row(ids[0])),100);
const before=A.materials(s,p),it=s.items.find(i=>i.kind==="tent"),next=A.place(s,p,it.id,0,3,false);assert(next.ok);s=next.s;assert.equal(A.materials(s,p),before);
const normal=A.normalize(JSON.parse(JSON.stringify(s)));assert.equal(normal.guests.length,60);assert.equal(normal.items.length,s.items.length);assert.equal(A.materials(normal,p),before);
assert.equal(A.normalize({...s,guests:[{camp:ids[0],chapter:3}]}).guests.length,0);
assert(A.path(s,[0,0],[0,6]));assert(!A.path(s,[0,0],[0,3]));
for(const k of Object.keys(A.VEH)){let d=A.startDrive(k);d.throttle=true;let limit=500;while(!d.done&&limit--){d.lane=A.GATES[k][d.attempts];d=A.tick(d);}assert(d.done);assert.equal(d.passed,A.GATES[k].length);}
console.log("PASS: 3 expansions/tiers, 8 distinct facilities, ownership/overlap/entry/connectivity, free movement, 60 story chapters, team bonus, save normalization, three vehicle courses");
