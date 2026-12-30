/* V2.5.0 — managed gathering plots, patient fishing, field kitchen and little camp stalls.
   Pure deterministic transactions; all actions use the shared world clock. */
(function(root){
"use strict";
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n)),int=(n,a,b,d=a)=>Number.isFinite(n)?clamp(Math.floor(n),a,b):d,dayOf=w=>Math.floor(w.minutes/1440)+1;
const GOODS={
 herb:["香草","🌿"],berry:["果莓","🫐"],mushroom:["栽培菇","🍄"],tea:["茶葉","🍃"],corn:["玉米","🌽"],seaweed:["海藻","🌱"],
 wood:["回收木料","🪵"],bamboo:["竹材","🎋"],stone:["石材","🪨"],
 creekfish:["溪魚（養殖）","🐟"],lakefish:["潭魚（養殖）","🐠"],seafish:["海魚（養殖）","🐟"],
 tisane:["山野花草茶","🍵"],jam:["果莓小點","🍓"],stew:["菇菇濃湯","🥣"],greentea:["手採山茶","🍵"],cornmeal:["玉米餐盒","🌽"],seaweedmeal:["海藻飯糰","🍙"],fishmeal:["香草魚餐盒","🍱"],picnic:["山林野餐盒","🥗"]
};
const BIOMES={
 river:["berry","wood","creekfish"],lake:["tea","wood","lakefish"],forest:["mushroom","wood",null],bamboo:["tea","bamboo",null],
 field:["corn","wood",null],alpine:["berry","stone",null],coast:["seaweed","stone","seafish"],canyon:["mushroom","stone","creekfish"]
};
const RECIPES=[
 {id:"tisane",req:{herb:1},energy:9,mood:7,price:20,xp:3},
 {id:"jam",req:{berry:2,herb:1},energy:20,mood:10,price:43,xp:6},
 {id:"stew",req:{mushroom:2,herb:1},energy:26,mood:8,price:47,xp:7},
 {id:"greentea",req:{tea:2,herb:1},energy:13,mood:17,price:40,xp:6},
 {id:"cornmeal",req:{corn:2,herb:1},energy:24,mood:8,price:45,xp:7},
 {id:"seaweedmeal",req:{seaweed:2,herb:1},energy:23,mood:9,price:46,xp:7},
 {id:"fishmeal",req:{herb:1},anyFish:true,energy:33,mood:13,price:63,xp:10},
 {id:"picnic",req:{berry:1,corn:1,mushroom:1},energy:36,mood:22,price:72,xp:12}
];
const localDish={berry:"jam",mushroom:"stew",tea:"greentea",corn:"cornmeal",seaweed:"seaweedmeal"};
const name=id=>GOODS[id]?.[0]||id,icon=id=>GOODS[id]?.[1]||"•",recipe=id=>RECIPES.find(r=>r.id===id),isFish=id=>["creekfish","lakefish","seafish"].includes(id);
function make(X){
 const maps=Object.create(null);
 function sites(loc){
  if(maps[loc])return maps[loc];const m=X.map(loc);if(!m)return[];
  const [food,material,fish]=BIOMES[m.biome]||BIOMES.forest,used=new Set(m.spots.map(p=>p.x+","+p.y)),connected=new Set(),q=[m.spawn];connected.add(m.spawn.x+","+m.spawn.y);
  for(let i=0;i<q.length;i++)for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=q[i].x+dx,y=q[i].y+dy,k=x+","+y;if(X.walkable(m,x,y)&&!connected.has(k)){connected.add(k);q.push({x,y});}}
  const nearLandmark=p=>m.spots.some(s=>Math.hypot(s.x-p.x,s.y-p.y)<1.75),pick=(a,filter=()=>true)=>{
    let pool=q.filter(p=>!used.has(p.x+","+p.y)&&!nearLandmark(p)&&Math.hypot(p.x-m.spawn.x,p.y-m.spawn.y)>1.6&&filter(p));if(!pool.length)pool=q.filter(p=>!used.has(p.x+","+p.y)&&filter(p));
    pool.sort((p,b)=>Math.hypot(p.x-a.x,p.y-a.y)-Math.hypot(b.x-a.x,b.y-a.y));if(!pool.length)return null;const p=pool[0];used.add(p.x+","+p.y);return p;
  };
  const station=m.spots.find(p=>p.id===(m.hub?"market":"lodge")),out=[];
  for(const [i,item] of ["herb",food,material].entries()){
   const spot=m.spots[(i+1)%m.spots.length],p=pick({x:spot.x+(i%2?3:-3),y:spot.y+2},p=>m.tiles[p.y*m.W+p.x]==="grass")||pick(spot);
   if(p)out.push({...p,id:"g"+i,kind:"gather",item,label:name(item)+"採集區",max:2});
  }
  if(fish){
   const nearWater=p=>[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>m.tiles[(p.y+dy)*m.W+p.x+dx]==="water");
   const p=pick({x:m.biome==="coast"||m.biome==="lake"?23:12,y:12},nearWater);
   if(p)out.push({...p,id:"fish",kind:"fish",item:fish,label:"管理式釣魚台",max:2});
  }
  const p=pick({x:station.x+2,y:station.y+1});
  if(p)out.push({...p,id:"kitchen",kind:"kitchen",label:"山居料理站"});
  return maps[loc]=out;
 }
 const ids=X.ids,allGoods=Object.keys(GOODS),total=ids.reduce((n,id)=>n+sites(id).length,0),fishTotal=ids.filter(id=>sites(id).some(p=>p.kind==="fish")).length;
 function fresh(){return{schema:1,bag:{},day:0,used:{},fishing:null,seen:[],recipes:[],gathered:0,caught:0,cooked:0,served:0,earned:0,xp:{gather:0,fish:0,cook:0},business:{},log:[]};}
 function normalize(raw,day=1,loc="",traveling=false){
  const s=fresh();s.day=day;if(!raw||raw.schema!==1)return s;
  for(const k of allGoods){const n=int(raw.bag?.[k],0,30);if(n)s.bag[k]=n;}
  for(const k of ["gathered","caught","cooked","served","earned"])s[k]=int(raw[k],0,9999999);
  for(const k of ["gather","fish","cook"])s.xp[k]=int(raw.xp?.[k],0,99999999);
  s.seen=[...new Set((Array.isArray(raw.seen)?raw.seen:[]).filter(k=>allGoods.includes(k)))];
  s.recipes=[...new Set((Array.isArray(raw.recipes)?raw.recipes:[]).filter(k=>RECIPES.some(r=>r.id===k)))];
  for(const id of ids){const b=raw.business?.[id];if(b&&typeof b==="object")s.business[id]={lv:int(b.lv,1,3),orders:int(b.orders,0,999999),last:int(b.last,0,day)};}
  if(raw.day===day)for(const id of ids)for(const p of sites(id)){const n=int(raw.used?.[id+"|"+p.id],0,p.max||0);if(n)s.used[id+"|"+p.id]=n;}
  const f=raw.fishing,point=f&&sites(loc).find(p=>p.id===f.site&&p.kind==="fish");
  if(!traveling&&f&&point&&f.loc===loc&&f.day===day&&(s.used[loc+"|"+point.id]||0)>0&&Number.isInteger(f.turn)&&f.turn>=0&&f.turn<9)
    s.fishing={loc,site:point.id,day,turn:f.turn,tension:int(f.tension,1,99,42),progress:int(f.progress,0,100),pattern:int(f.pattern,0,5)};
  for(const r of (Array.isArray(raw.log)?raw.log:[]).slice(0,35)){if(r&&ids.includes(r.loc)&&["gather","catch","cook","serve","upgrade"].includes(r.kind)&&allGoods.includes(r.item))s.log.push({loc:r.loc,kind:r.kind,item:r.item,day:int(r.day,1,day),count:int(r.count,1,100)});}
  return s;
 }
 const stock=(s,loc,p)=>p.max?Math.max(0,p.max-(s.used[loc+"|"+p.id]||0)):0;
 function add(s,id,n){s.bag[id]=Math.min(30,(s.bag[id]||0)+n);if(!s.seen.includes(id))s.seen.push(id);}
 function take(s,id,n){s.bag[id]-=n;if(s.bag[id]===0)delete s.bag[id];}
 function reqFor(s,r){if(!r)return null;const q={...r.req};if(r.anyFish){const fish=allGoods.find(k=>isFish(k)&&(s.bag[k]||0)>0);if(!fish)return null;q[fish]=1;}return Object.entries(q).every(([k,v])=>(s.bag[k]||0)>=v)?q:null;}
 const biz=(s,loc)=>s.business[loc]||{lv:1,orders:0,last:0};
 function order(w){const m=X.map(w.location);if(!m)return null;const s=normalize(w.wild,dayOf(w),w.location,!!w.active),b=biz(s,w.location),food=BIOMES[m.biome]?.[0]||"berry",fish=BIOMES[m.biome]?.[2],day=dayOf(w),choices=["tisane",localDish[food],...(fish?["fishmeal"]:[])];const r=recipe(choices[(day+ids.indexOf(w.location))%choices.length]);return{recipe:r.id,price:r.price+5*(b.lv-1),lv:b.lv,orders:b.orders,done:b.last===day};}
 function upgradeQuote(s,loc){const b=biz(s,loc),materials=["wood","bamboo","stone"].reduce((n,k)=>n+(s.bag[k]||0),0);return b.lv>=3?null:{lv:b.lv+1,fund:b.lv===1?60:120,need:b.lv===1?3:5,orders:b.lv===1?3:8,materials};}
 function act(w,cmd,id,p,stats){
  const fail=reason=>({ok:false,reason}),loc=w.location,m=X.map(loc),day=dayOf(w),s=normalize(w.wild,day,loc,!!w.active),local=sites(loc),point=local.find(n=>n.id===id),kitchen=local.find(n=>n.kind==="kitchen");
  if(!m||w.active)return fail("抵達下一站後才能操作。");
  const walk=!!p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&X.walkable(m,Math.round(p.x),Math.round(p.y)),near=n=>walk&&n&&Math.hypot(p.x-n.x,p.y-n.y)<=1.35;
  const saveLog=(kind,item,count)=>{s.log=[{loc,kind,item,day,count},...s.log].slice(0,35);};
  const done=(minutes,effect,msg)=>{const t=Math.min(10000000,w.minutes+minutes);return{ok:true,state:{...w,minutes:t,wild:normalize(s,Math.floor(t/1440)+1,loc)},effect,msg};};
  const use=n=>s.used[loc+"|"+n.id]=(s.used[loc+"|"+n.id]||0)+1;
  if(cmd==="fishCancel"){if(!s.fishing)return fail("目前沒有釣魚行程。");s.fishing=null;return done(0,{},"已收竿。");}
  if(s.fishing&&!["reel","release","land"].includes(cmd))return fail("請先完成釣魚或收竿。");
  if(cmd==="gather"){
   if(!point||point.kind!=="gather"||!near(point))return fail("請先走近指定採集區。");
   if(!stock(s,loc,point))return fail("本日採集量用完，明日恢復。");
   if(stats.energy<4)return fail("體力不足。");if((s.bag[point.item]||0)>28)return fail("此資材已滿，先使用材料。");
   use(point);add(s,point.item,2);s.gathered++;s.xp.gather+=4;saveLog("gather",point.item,2);return done(15,{energy:-4,mood:2},"取得 "+name(point.item)+" ×2");
  }
  if(cmd==="cast"){
   if(!point||point.kind!=="fish"||!near(point))return fail("請在釣魚台旁下竿。");
   if(!stock(s,loc,point))return fail("本日釣魚次數已滿。");if(stats.energy<5)return fail("體力不足。");
   if((s.bag[point.item]||0)>=30)return fail("魚獲背包已滿。");
   if(w.minutes%1440>1410)return fail("時間太晚，明日再釣。");
   use(point);s.fishing={loc,site:point.id,day,turn:0,tension:42,progress:0,pattern:(day+ids.indexOf(loc)+s.used[loc+"|"+point.id])%6};return done(10,{energy:-5},"魚兒咬鉤！平衡線張力，逐步收線。");
  }
  if(["reel","release","land"].includes(cmd)){
   const f=s.fishing,n=f&&local.find(x=>x.id===f.site);if(!f||!near(n))return fail("請回到釣魚台。");
   if(cmd==="land"){
    if(f.progress<100||f.tension<15||f.tension>82)return fail("魚還沒靠近或線張力不穩。");
    s.fishing=null;if((s.bag[n.item]||0)>=30)return done(0,{},"背包已滿，魚獲放回。");add(s,n.item,1);s.caught++;s.xp.fish+=10;saveLog("catch",n.item,1);return done(5,{mood:6},"釣到 "+name(n.item)+"！");
   }
   const pull=[5,12,3,17,8,10][(f.pattern+f.turn)%6];f.turn++;
   f.tension+=cmd==="reel"?18+pull:pull-28;
   if(cmd==="reel")f.progress=Math.min(100,f.progress+34);
   if(f.tension>=95||f.tension<=4||(f.turn>=9)){s.fishing=null;return done(0,{},"魚兒脫鉤了，下次再試。");}
   return done(0,{},cmd==="reel"?"已收線，注意張力。":"已放線，張力降低。");
  }
  if(cmd==="cook"){
   const r=recipe(id),q=reqFor(s,r);if(!near(kitchen))return fail("請先走到料理站。");if(!r||!q)return fail("材料不足。");if((s.bag[id]||0)>=30)return fail("料理庫存已滿。");if(stats.energy<2)return fail("烹飪需要2體力。");
   for(const [k,v] of Object.entries(q))take(s,k,v);add(s,id,1);if(!s.recipes.includes(id))s.recipes.push(id);s.cooked++;s.xp.cook+=r.xp;saveLog("cook",id,1);return done(20,{energy:-2,mood:2},"完成 "+name(id)+" ×1，可享用或供應旅客。");
  }
  if(cmd==="eat"){
   const r=recipe(id);if(!r||!(s.bag[id]>0))return fail("沒有這份料理。");
   if(stats.energy>=100&&stats.mood>=100)return fail("目前不需用餐。");
   take(s,id,1);return done(10,{energy:r.energy,mood:r.mood},"享用 "+name(id)+"。");
  }
  if(cmd==="serve"){
   if(!near(kitchen))return fail("請先走到料理站。");
   const o=order({...w,wild:s}),r=recipe(o.recipe);if(o.done)return fail("今日旅客訂單已完成。");if(id!==r.id||!(s.bag[id]>0))return fail("請準備今日指定料理。");
   take(s,id,1);s.business[loc]={lv:o.lv,orders:o.orders+1,last:day};s.served++;s.earned+=o.price;saveLog("serve",id,1);
   return done(15,{fund:o.price,mood:3},"完成旅客訂單，旅費 +$"+o.price);
  }
  if(cmd==="upgrade"){
   if(!near(kitchen))return fail("請到料理站升級。");const u=upgradeQuote(s,loc),b=biz(s,loc);if(!u)return fail("料理站已達最高等級。");
   if(b.orders<u.orders||stats.fund<u.fund||u.materials<u.need)return fail("訂單數、旅費或建材不足。");
   let left=u.need;for(const k of ["wood","bamboo","stone"]){const n=Math.min(left,s.bag[k]||0);if(n)take(s,k,n);left-=n;}
   s.business[loc]={...b,lv:u.lv};saveLog("upgrade","wood",u.need);return done(30,{fund:-u.fund},"料理站已升級至 Lv."+u.lv+"，訂單獎金提升。");
  }
  return fail("未知活動。");
 }
 return{fresh,normalize,sites,total,fishTotal,stock,reqFor,order,upgradeQuote,act,biz,ids};
}
const rank=x=>x>=1500?"山野職人":x>=600?"熟練玩家":x>=150?"生活達人":x>=40?"見習旅人":"初學者";
if(typeof module!=="undefined"&&module.exports){module.exports={make,GOODS,RECIPES,name,icon,rank,recipe,dayOf};return;}
const X=root.ShanlanExploreEngine,E=make(X);root.ShanlanWildEngine=E;root.ShanlanWildData={GOODS,RECIPES,name,icon,rank,recipe,dayOf};
})(typeof window!=="undefined"?window:globalThis);
