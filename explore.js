/* V2.3.0: local roaming, connected terrain, room visits and landscape journal.
   World positions are in logical tiles. Rendering and input never mutate game currency. */
(function(root){
"use strict";
const W=32,H=22,TILE=64,FLAT=.72,CLAMP=(n,a,b)=>Math.max(a,Math.min(b,n)),int=(n,a,b,d=a)=>Number.isFinite(n)?CLAMP(Math.floor(n),a,b):d;
const CAMP_INFO={
 camp_pinglin:["river","溪聲木橋","茶園步道","河畔觀察坪","茶山遠眺","溪霧與茶香沿著河谷交會。"],
 camp_shimen:["coast","迎風石階","風車草原","潮岩觀景臺","海岸曙光","風車轉動，北海岸的浪花拍向礁石。"],
 camp_lala:["forest","巨木步道","苔蘚小徑","森林觀察臺","神木山谷","高大的老樹構成幽深森林，苔蘚包覆林下。"],
 camp_hsinchu:["bamboo","青竹曲徑","山嵐平台","竹林光影","雲霧山口","細竹與雲霧間有清靜的山徑。"],
 camp_taian:["river","溫泉溪橋","竹林石徑","暖霧休憩坪","山腰眺望","河谷的暖霧與竹林相映。"],
 camp_ershui:["field","田野木道","鐵道遠眺亭","水圳步橋","微風草原","遠處鐵道穿過平緩的田野。"],
 camp_sunmoon:["lake","湖畔木橋","水社晨光步道","靜水觀景臺","潭面暮色","湖面倒影隨光線和風變化。"],
 camp_qingjing:["alpine","草坡彎道","牧場遠眺區","高山花徑","雲頂露台","開闊草坡與高山雲海構成遠景。"],
 camp_hehuanshan:["alpine","高山石徑","風口避風坪","冷杉觀察點","稜線遠景臺","遠眺稜線，在遊戲步道安全範圍內觀察。"],
 camp_alishan:["forest","茶梯步徑","森林鐵道路口","曙光觀景區","茶園星空臺","茶梯與森林間的光線隨日夜變動。"],
 camp_namaxia:["river","溪谷小橋","幽林觀察坪","螢光草徑","谷地望星","夜間靜靜欣賞草間微光，不干擾野生動物。"],
 camp_kenting:["coast","椰影步道","珊瑚礁遠眺","海風休憩坪","南國落日臺","陽光下的海灣與岸邊植被。"],
 camp_yilan:["river","南澳石橋","山腳林徑","溪聲草坪","雨後遠山","濕潤山腳與清澈溪谷。"],
 camp_taroko:["canyon","峽口木橋","岩壁觀察臺","溪谷林蔭道","峽口遠景坪","從遊戲安全觀景區欣賞峽谷輪廓。"],
 camp_ruisui:["field","牧場白欄道","草原風車","田園觀察坪","星光原野","東部縱谷中有開闊草地與山脈。"],
 camp_chihpen:["forest","溫泉林徑","溪谷晨霧臺","樹蔭休息亭","森林遠眺","山林包圍的暖霧與樹影。"],
 camp_penghu:["coast","玄武岩遠眺","沙岸木徑","海灣草坡","沙灘星光臺","玄武岩岸與低矮植被映著開闊天空。"],
 camp_liuqiu:["coast","礁岸觀景亭","珊瑚草徑","海龜遠觀區","海島夕陽臺","由遠處觀察清澈海域，不觸碰野生動物。"],
 camp_green:["coast","火山岩遠景","朝日海風徑","海蝕觀察坪","海島晨光臺","火山島輪廓映在清晨的海面。"],
 camp_lanyu:["coast","部落文化遠眺","海灣山路","海岸休憩區","無光害觀星坪","尊重部落文化，在遊戲指定區域觀景。"]
};
const HUB_INFO={hub_north:["field","茶山小鎮"],hub_central:["field","鐵道山城"],hub_south:["coast","港灣小鎮"],hub_east:["river","山海驛站"],hub_island:["coast","離島驛站"]};
const BIOMES={
 river:{grass:"#78975d",dark:"#416e50",light:"#b1be83",trail:"#baa476",water:"#457e89",trees:"broad"},
 lake:{grass:"#73966a",dark:"#426b4d",light:"#bfca91",trail:"#c4ae85",water:"#4f8190",trees:"broad"},
 forest:{grass:"#5d8053",dark:"#315a46",light:"#97aa70",trail:"#a88762",water:"#476f70",trees:"pine"},
 bamboo:{grass:"#71985b",dark:"#3c703d",light:"#b5c584",trail:"#b2a172",water:"#407b7b",trees:"bamboo"},
 field:{grass:"#a2b477",dark:"#668550",light:"#d4cf93",trail:"#c3ac82",water:"#7196a4",trees:"broad"},
 alpine:{grass:"#93a277",dark:"#536951",light:"#c9c8a2",trail:"#ac9e86",water:"#597f90",trees:"pine"},
 coast:{grass:"#c4bd83",dark:"#8ca269",light:"#e7d2a3",trail:"#d9c09b",water:"#408e97",trees:"palm"},
 canyon:{grass:"#9da88a",dark:"#636f5c",light:"#c5bfac",trail:"#baac90",water:"#5c8a91",trees:"pine"}
};
const ROOMS={market:{name:"地方補給店",art:0,service:"buy",label:"購買補給 $16"},inn:{name:"旅人休息站",art:1,service:"inn",label:"住宿休息 $28 · 體力+40"},station:{name:"交通轉乘站",art:2,service:"route",label:"查看下一站路線"},lodge:{name:"營地遊客中心",art:3,service:"stay",label:"前往多日露營"}};
const own=(x,k)=>Object.hasOwn(x,k),xy=(x,y)=>({x,y}),key=(x,y)=>y*W+x;
function seed(s){let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;}
function rng(n){return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
function make(camps){
 const campBy=Object.fromEntries(camps.map(c=>[c.id,c])),ids=[...Object.keys(HUB_INFO),...camps.map(c=>c.id)],maps=Object.create(null);
 function build(id){
  if(!ids.includes(id))return null;
  const hub=own(HUB_INFO,id),info=hub?HUB_INFO[id]:CAMP_INFO[id]||["forest","森林步道","休憩木道","自然觀察臺","山海遠眺","山林風光。"],biome=info[0],r=rng(seed(id)),tiles=Array(W*H).fill("grass"),spots=[];
  const rand=(a,b)=>a+Math.floor(r()*(b-a+1)),set=(x,y,t)=>{if(x>=0&&x<W&&y>=0&&y<H)tiles[key(x,y)]=t;};
  // Natural boundaries: actual collision grid, not just painted walls.
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   if(x===0||x===W-1||y===0||y===H-1)set(x,y,"edge");
   else if(r()<.10)set(x,y,"brush");
  }
  if(["river","canyon"].includes(biome)){
   for(let y=1;y<H-1;y++){const xx=12+Math.round(Math.sin(y*.42+seed(id)%4)*2);for(let x=xx;x<xx+2;x++)set(x,y,"water");}
  }else if(["coast","lake"].includes(biome)){
   for(let y=1;y<H-1;y++){const xx=25+Math.round(Math.sin(y*.38+seed(id)%3)*2);for(let x=xx;x<W-1;x++)set(x,y,"water");}
  }
  if(["forest","bamboo","alpine","canyon"].includes(biome)){
   for(let i=0;i<46;i++){let x=rand(2,W-3),y=rand(2,H-3);if(tiles[key(x,y)]==="grass")set(x,y,biome==="alpine"||biome==="canyon"?"rock":"brush");}
  }
  const spawn=xy(5,18);
  const left=rand(5,8),middle=rand(15,17),right=rand(21,24),upper=rand(3,5),mid=rand(9,12);
  if(hub){
   spots.push({id:"market",name:ROOMS.market.name,x:left,y:upper,room:"market",sprite:4},
     {id:"inn",name:ROOMS.inn.name,x:middle,y:mid,room:"inn",sprite:5},
     {id:"station",name:ROOMS.station.name,x:right,y:upper+2,room:"station",sprite:6},
     {id:"board",name:"旅人公告亭",x:right-1,y:17,sprite:7,text:"下一站路線與地方旅行筆記。"});
  }else{
   spots.push({id:"bridge",name:info[1],x:left,y:upper+2,sprite:6,text:info[5]},
    {id:"trail",name:info[2],x:middle,y:upper,sprite:7,text:info[5]},
    {id:"observe",name:info[3],x:right,y:mid,sprite:11,text:info[5]},
    {id:"view",name:info[4],x:right-1,y:17,sprite:6,text:info[5]},
    {id:"lodge",name:ROOMS.lodge.name,x:left+1,y:14,room:"lodge",sprite:4});
  }
  function paintPath(a,b){
   let x=a.x,y=a.y;
   const hor=()=>{while(x!==b.x){x+=Math.sign(b.x-x);paint(x,y);}},ver=()=>{while(y!==b.y){y+=Math.sign(b.y-y);paint(x,y);}};
   function paint(x,y){for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(Math.abs(dx)+Math.abs(dy)>1||x+dx<1||y+dy<1||x+dx>=W-1||y+dy>=H-1)continue;const old=tiles[key(x+dx,y+dy)];set(x+dx,y+dy,old==="water"||old==="bridge"?"bridge":"path");}}
   paint(x,y);if(r()<.5){hor();ver();}else{ver();hor();}
  }
  // Branches join all landmarks. Paths across water become walkable boardwalks.
  let prev=spawn;for(const p of spots){paintPath(prev,p);prev=p;}paintPath(prev,spawn);
  for(const p of [spawn,...spots])for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const x=p.x+dx,y=p.y+dy;if(tiles[key(x,y)]!=="bridge")set(x,y,"clearing");}
  const labels=spots.map(p=>({...p}));return {id,hub,W,H,biome,tiles,spots:labels,spawn,caption:hub?HUB_INFO[id][1]:info[5]};
 }
 function map(id){if(!ids.includes(id))return null;return maps[id]||(maps[id]=build(id));}
 function walkable(m,x,y){return !!m&&Number.isInteger(x)&&Number.isInteger(y)&&x>=1&&x<W-1&&y>=1&&y<H-1&&!["edge","brush","water","rock"].includes(m.tiles[key(x,y)]);}
 function nearest(m,x,y){if(!m||!Number.isFinite(x)||!Number.isFinite(y))return m?.spawn||xy(5,18);x=CLAMP(Math.round(x),1,W-2);y=CLAMP(Math.round(y),1,H-2);if(walkable(m,x,y))return xy(x,y);let best=m.spawn,min=Infinity;for(let ty=1;ty<H-1;ty++)for(let tx=1;tx<W-1;tx++)if(walkable(m,tx,ty)){const d=(tx-x)**2+(ty-y)**2;if(d<min){min=d;best=xy(tx,ty);}}return best;}
 function route(m,from,to){if(!m)return[];const a=nearest(m,from.x,from.y),b=nearest(m,to.x,to.y),ak=key(a.x,a.y),bk=key(b.x,b.y),seen=new Int16Array(W*H).fill(-2),q=[ak];seen[ak]=-1;for(let i=0;i<q.length;i++){let k=q[i];if(k===bk)break;let x=k%W,y=Math.floor(k/W);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){let tx=x+dx,ty=y+dy,n=key(tx,ty);if(walkable(m,tx,ty)&&seen[n]===-2){seen[n]=k;q.push(n);}}}if(seen[bk]===-2)return [];const path=[];for(let k=bk;k!==-1;k=seen[k])path.unshift(xy(k%W,Math.floor(k/W)));return path;}
 const fresh=()=>({schema:1,found:{},positions:{},journal:[]});
 function normalize(raw){const s=fresh();if(!raw||raw.schema!==1)return s;
  for(const id of ids){const m=map(id),a=raw.found?.[id];if(Array.isArray(a)){const f=[...new Set(a.filter(k=>m.spots.some(p=>p.id===k)))];if(f.length)s.found[id]=f;}const p=raw.positions?.[id];if(p&&Number.isFinite(p.x)&&Number.isFinite(p.y))s.positions[id]=nearest(m,p.x,p.y);}
  for(const r of (Array.isArray(raw.journal)?raw.journal:[]).slice(0,120)){if(!r||!ids.includes(r.loc)||!map(r.loc).spots.some(p=>p.id===r.spot)||!s.found[r.loc]?.includes(r.spot))continue;if(!s.journal.some(x=>x.loc===r.loc&&x.spot===r.spot))s.journal.push({loc:r.loc,spot:r.spot,minute:int(r.minute,0,10000000)});}
  return s;
 }
 function count(s){return Object.values(s.found).reduce((sum,a)=>sum+a.length,0);}
 function roomCount(s){return ids.reduce((n,id)=>n+(s.found[id]||[]).filter(k=>map(id).spots.find(p=>p.id===k)?.room).length,0);}
 function savePos(w,p){if(w.active||!map(w.location))return{ok:false,reason:"旅程中無法行走"};const s=normalize(w.explore);s.positions[w.location]=nearest(map(w.location),p.x,p.y);return{ok:true,state:{...w,explore:s},effect:{}};}
 function discover(w,spotId,p,enter=false){const m=map(w.location),spot=m?.spots.find(s=>s.id===spotId);const fail=reason=>({ok:false,reason});
  if(!m||w.active||!spot||!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)||Math.hypot(p.x-spot.x,p.y-spot.y)>1.1)return fail("請先走近地標");
  if(!walkable(m,Math.round(p.x),Math.round(p.y)))return fail("地形阻擋");
  if(!!spot.room!==enter)return fail(spot.room?"進入室內以收錄地標":"此地標沒有室內");
  const s=normalize(w.explore),f=s.found[w.location]||[],isNew=!f.includes(spotId);
  s.positions[w.location]=nearest(m,p.x,p.y);
  if(isNew){s.found[w.location]=[...f,spotId];s.journal=[{loc:w.location,spot:spotId,minute:w.minutes},...s.journal].slice(0,120);}
  return {ok:true,state:{...w,explore:s,minutes:Math.min(10000000,w.minutes+(isNew?10:0))},effect:isNew?{mood:3}:{},msg:isNew?"已收錄「"+spot.name+"」 · 心情+3":"已收錄過「"+spot.name+"」",isNew,room:spot.room||null};
 }
 // Local stewardship contracts. Every payment is derived from canonical world state.
 const roles=[
  {id:"keeper",name:"阿森",title:"營地管理員",jobs:["整理訪客休息區","巡查營地步道","維護木橋環境","清點公共用品"],energy:8,minutes:45,pay:42,color:0},
  {id:"guide",name:"小晴",title:"山海嚮導",jobs:["繪製景點導覽紀錄","確認步道標示","更新旅人觀景筆記","巡查自然觀察區"],energy:10,minutes:60,pay:54,color:25},
  {id:"helper",name:"阿岳",title:"補給志工",jobs:["配送地方補給","整理旅人資訊","協助公共區清潔","補充休息站用品"],energy:9,minutes:50,pay:48,color:-26}
 ];
 const workFresh=()=>({schema:1,completed:0,earned:0,xp:0,day:0,today:[],active:null,sites:{},history:[]});
 const dayOf=w=>Math.floor(w.minutes/1440)+1;
 function schedule(m,minute,r){
  const hour=Math.floor(minute%1440/60),shift=hour<7||hour>=20?0:hour<12?1:hour<17?2:3;
  const anchor=m.spots[(r+shift)%m.spots.length],p=nearest(m,anchor.x+1,anchor.y+1);
  const candidates=[[0,0],[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>xy(p.x+dx,p.y+dy)).filter(q=>walkable(m,q.x,q.y));
  return {p,points:candidates.length?candidates:[p],status:["休息巡視","上午工作","午後巡查","黃昏整理"][shift]};
 }
 function workOrder(w,id){
  const m=map(w.location),i=roles.findIndex(r=>r.id===id);if(!m||i<0)return null;
  const r=roles[i],day=dayOf(w),variant=(seed(m.id)+day+i*3)%4,sc=schedule(m,w.minutes,i),target=m.spots[(i+day+1)%m.spots.length];
  return {role:r.id,worker:["林","陳","許","吳","郭","李","張","黃","蔡","劉","王","何","徐","周","鄭","謝","洪","葉","江","梁","羅","楊","蕭","賴","高"][ids.indexOf(m.id)]+["森","晴","岳"][i],title:r.jobs[variant],target:target.id,targetName:target.name,energy:r.energy,minutes:r.minutes,pay:r.pay+variant*3,day,loc:m.id,schedule:sc.status};
 }
 function workNormalize(raw,day,loc){
  const s=workFresh();s.day=day;if(!raw||raw.schema!==1)return s;
  s.completed=int(raw.completed,0,999999);s.earned=int(raw.earned,0,99999999);s.xp=int(raw.xp,0,9999999);
  if(raw.day===day)s.today=[...new Set((Array.isArray(raw.today)?raw.today:[]).filter(k=>typeof k==="string"&&ids.some(id=>roles.some(r=>k===id+"|"+r.id))))].slice(0,3);
  for(const id of ids){const n=int(raw.sites?.[id],0,999999);if(n)s.sites[id]=n;}
  for(const h of (Array.isArray(raw.history)?raw.history:[]).slice(0,30)){if(h&&ids.includes(h.loc)&&roles.some(r=>r.id===h.role))s.history.push({loc:h.loc,role:h.role,day:int(h.day,1,day),pay:int(h.pay,0,100)});}
  const a=raw.active,m=map(a?.loc),r=roles.find(x=>x.id===a?.role);
  if(a&&m&&r&&a.day===day&&a.loc===loc&&m.spots.some(p=>p.id===a.target)&&!s.today.includes(a.loc+"|"+a.role)){
   const o=workOrder({location:a.loc,minutes:(a.day-1)*1440},a.role);
   if(o&&o.target===a.target)s.active={loc:a.loc,role:a.role,day:a.day,target:o.target};
  }
  return s;
 }
 function workAct(w,cmd,id,p,stats){
  const fail=reason=>({ok:false,reason});if(w.active||w.stay?.active)return fail("請先完成旅程或撤營。");
  const m=map(w.location),day=dayOf(w),s=workNormalize(w.work,day,w.location),r=roles.find(x=>x.id===id);
  if(cmd==="cancel"){if(!s.active)return fail("目前沒有委託。");s.active=null;return{ok:true,state:{...w,work:s},effect:{},msg:"已取消委託。"};}
  if(!m||!r||!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)||!walkable(m,Math.round(p.x),Math.round(p.y)))return fail("請在可行走區域操作。");
  const o=workOrder(w,id),key=w.location+"|"+id,near=q=>Math.hypot(p.x-q.x,p.y-q.y)<=1.35;
  if(cmd==="accept"){
   if(s.active)return fail("請先完成目前委託。");if(s.today.length>=3)return fail("今日最多完成三份委託。");if(s.today.includes(key))return fail("這位同好今日的委託已完成。");
   const sc=schedule(m,w.minutes,roles.indexOf(r));
   if(!sc.points.some(near))return fail("請先靠近委託人。");
   if(stats.energy<o.energy)return fail("體力不足，先休息或補給。");
   s.active={loc:w.location,role:id,day,target:o.target};return{ok:true,state:{...w,work:s},effect:{},msg:"已接受："+o.title+"，前往 "+o.targetName+" 完成工作。"};
  }
  if(cmd!=="finish"||!s.active||s.active.role!==id)return fail("尚未接受此委託。");
  if(s.today.length>=3||s.today.includes(key))return fail("今日委託已滿。");
  const spot=m.spots.find(q=>q.id===s.active.target);if(!spot||!near(spot))return fail("請前往指定地標。");
  if(stats.energy<o.energy)return fail("體力不足，先休息或補給。");
  // Completion uses acceptance day so a late-night job can roll into the next day.
  s.active=null;s.today.push(key);s.completed=Math.min(999999,s.completed+1);s.earned=Math.min(99999999,s.earned+o.pay);s.xp=Math.min(9999999,s.xp+10);
  s.sites[w.location]=Math.min(999999,(s.sites[w.location]||0)+1);s.history=[{loc:w.location,role:id,day,pay:o.pay},...s.history].slice(0,30);
  const minutes=Math.min(10000000,w.minutes+o.minutes),next={...w,minutes,work:workNormalize(s,Math.floor(minutes/1440)+1,w.location)};
  return{ok:true,state:next,effect:{fund:o.pay,energy:-o.energy,mood:3},msg:"委託完成："+o.title+" · 旅費 +$"+o.pay+" · 職人 XP +10"};
 }
 function workRank(s){return s.xp>=2400?"山海生活職人":s.xp>=900?"地方經營夥伴":s.xp>=300?"熟練旅人":s.xp>=100?"山林助手":"新手志工";}
 return {map,ids,normalize,fresh,route,walkable,nearest,discover,savePos,count,roomCount,roles,schedule,workFresh,workNormalize,workOrder,workAct,workRank,total:ids.reduce((n,id)=>n+map(id).spots.length,0)};
}
root.ShanlanExploreFactory=make;
if(typeof module!=="undefined"&&module.exports){module.exports={make,W,H,ROOMS,BIOMES};return;}
const E=make(CAMPS);root.ShanlanExploreEngine=E;
const el=id=>document.getElementById(id),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const S={location:null,map:null,pos:null,trail:[],room:null,rpos:{x:.5,y:.9},target:null,dir:0,frame:0,raf:0,last:0,visible:false,callbacks:null,world:null,climate:null,near:null,note:"",assets:{},zoom:1.12,keys:new Set(),hold:null,clock:0,dirty:true,terrain:null,savedKey:"",people:[],npcFocus:null,camera:null,walkPhase:0,lastDraw:0,wildPane:"harvest",immersive:false,joystick:null};
function spriteImage(name){if(S.assets[name])return S.assets[name];if(typeof Image==="undefined")return null;const img=new Image();img.src="./assets/"+name;img.onload=()=>{S.dirty=true;draw();};S.assets[name]=img;return img;}
function ready(img){return img&&img.complete&&img.naturalWidth>0;}
function panel(w,c,stats,cb){
 S.world=w;S.climate=c;S.callbacks=cb;const changed=S.location!==w.location;
 if(changed){stop();S.immersive=false;S.location=w.location;S.map=E.map(w.location);S.pos={...(w.explore?.positions?.[w.location]||S.map.spawn)};S.trail=[];S.target=null;S.room=null;S.note="";S.terrain=null;S.savedKey="";S.near=null;S.camera={...S.pos};initPeople();}
 S.visible=true;const s=E.normalize(w.explore),m=S.map,found=s.found[w.location]||[];
 const buttons=m.spots.map(p=>'<button class="exp-landmark '+(found.includes(p.id)?"done":"")+'" onclick="ShanlanExploreUI.focus(\''+p.id+'\')"><span>'+(p.room?"⌂":"◈")+'</span><strong>'+esc(p.name)+'</strong><small>'+(found.includes(p.id)?"已收錄":"前往")+'</small></button>').join("");
 return '<div class="exp-summary"><div><strong>山海漫遊</strong><span>'+esc(m.caption)+'</span></div><b>'+found.length+'/'+m.spots.length+' 地標</b></div>'+
 '<div id="expOutdoor" class="'+(S.immersive?'exp-immersive':'')+'" '+(S.room?'hidden':'')+'><div class="exp-mapstage" id="expStage"><canvas id="expTerrain" width="960" height="520" aria-label="可自由行走的2.5D探索區域" tabindex="0"></canvas><canvas id="expMini" width="160" height="106" aria-label="區域小地圖"></canvas><div id="expCue" class="exp-cue" role="status">點地面行走，或者使用方向控制</div><div class="exp-zoom"><button class="exp-fullscreen-toggle" onclick="ShanlanExploreUI.immersive()" aria-label="切換沉浸模式">'+(S.immersive?'退出':'沉浸')+'</button><button onclick="ShanlanExploreUI.zoom(-1)" aria-label="縮小地圖">−</button><button onclick="ShanlanExploreUI.zoom(1)" aria-label="放大地圖">＋</button></div></div>'+
 '<div class="exp-ctrl"><div class="exp-joystick" id="expJoystick" role="group" aria-label="拖曳虛擬搖桿移動"><div class="exp-joystick-disc"></div><i id="expJoystickKnob"></i><span>移動</span></div><div class="exp-dpad" aria-label="移動控制"><button data-dir="up" aria-label="向上走">▲</button><button data-dir="left" aria-label="向左走">◀</button><button data-dir="down" aria-label="向下走">▼</button><button data-dir="right" aria-label="向右走">▶</button></div><button id="expInteract" class="exp-interact" disabled onclick="ShanlanExploreUI.interact()">靠近地標</button></div>'+
 '<button id="expWildNear" class="wild-near" hidden onclick="ShanlanExploreUI.wildNearAction()">場景活動</button><div id="expNote" class="exp-note" role="status">'+esc(S.note||"深色植被、岩石與水域不可通行；沿小徑或木橋移動。")+'</div><div class="exp-landmarks">'+buttons+'</div></div>'+
 '<div id="expRoom" '+(!S.room?'hidden':'')+'></div>'+(!S.room?wildDetails(w,stats)+workPanel(w):'')+
 '<details class="exp-book"><summary>山海地標手帳 '+E.count(s)+' / '+E.total+' · 室內 '+E.roomCount(s)+' / 35</summary><div>'+E.ids.map(id=>{const mm=E.map(id),row=s.found[id]||[],n=CAMPS.find(x=>x.id===id)?.name||HUB_INFO[id]?.[1]||id;return '<article><strong>'+esc(n)+'</strong><span>'+row.length+'/'+mm.spots.length+'</span><small>'+esc(mm.spots.filter(p=>row.includes(p.id)).map(p=>p.name).join("・")||"尚未探索")+'</small></article>';}).join("")+'</div></details>';
}
function initPeople(){
 const m=S.map;if(!m)return;const minute=S.world.minutes;
 S.people=E.roles.map((r,i)=>{const sc=E.schedule(m,minute,i),p={...sc.p};return {id:r.id,i,pos:p,path:[],wait:i*.7,dir:0,flip:false,phase:0,signature:sc.status,goal:0};});
 S.npcFocus=null;
}
function advancePeople(dt){
 if(!S.people?.length)return;const m=S.map;
 for(const n of S.people){
  const sc=E.schedule(m,S.world.minutes,n.i);
  if(n.signature!==sc.status){n.signature=sc.status;n.path=E.route(m,n.pos,sc.p);n.wait=0;n.goal=0;if(S.npcFocus===n.id)S.npcFocus=null;}
  if(S.npcFocus===n.id||(sc.points.some(p=>Math.hypot(n.pos.x-p.x,n.pos.y-p.y)<.9)&&Math.hypot(n.pos.x-S.pos.x,n.pos.y-S.pos.y)<1.1))continue;
  if(n.path.length){const p=n.path[0],dx=p.x-n.pos.x,dy=p.y-n.pos.y,d=Math.hypot(dx,dy),step=dt*1.45;n.dir=Math.abs(dx)>Math.abs(dy)?2:dy<0?4:0;n.flip=dx<0;n.phase+=dt*6;
   if(d<=step||d<.001){n.pos={...p};n.path.shift();if(!n.path.length)n.wait=1.5+n.i*.4;}
   else {n.pos.x+=dx/d*step;n.pos.y+=dy/d*step;}
  }else if((n.wait-=dt)<=0){
   n.goal=(n.goal+1)%sc.points.length;n.path=E.route(m,n.pos,sc.points[n.goal]);if(n.path.length&&Math.hypot(n.path[0].x-n.pos.x,n.path[0].y-n.pos.y)<.05)n.path.shift();if(!n.path.length)n.wait=1;
  }
 }
}
function workPanel(w){
 const s=E.workNormalize(w.work,Math.floor(w.minutes/1440)+1,w.location),a=s.active,siteCount=Object.keys(s.sites).length;
 const cards=E.roles.map((r,i)=>{const o=E.workOrder(w,r.id),done=s.today.includes(w.location+"|"+r.id),xp=i*25;
 return '<div class="exp-worker"><div class="exp-worker-face" style="--fx:'+xp+'%;--fy:'+((i+1)%4*100/3)+'%"></div><div><strong>'+esc(o.worker)+' · '+esc(r.title)+'</strong><small>'+esc(o.schedule)+' · '+esc(o.title)+'</small><small>'+esc(o.targetName)+' · $'+o.pay+' · 體力−'+o.energy+' · '+o.minutes+' 分</small></div><button id="expNpc'+r.id+'" onclick="ShanlanExploreUI.npcAction(\''+r.id+'\')" '+(done||s.today.length>=3||a?'disabled':'')+'>'+(done?'已完成':a?'委託中':s.today.length>=3?'今日已滿':'尋找同好')+'</button></div>';}).join("");
 const active=a?E.workOrder(w,a.role):null;
 return '<div class="exp-work"><div class="exp-work-head"><div><strong>地方生活委託</strong><small>'+E.workRank(s)+' · 職人 XP '+s.xp+' · 完成 '+s.completed+' 件</small></div><b>今日 '+s.today.length+'/3</b></div><div class="exp-work-stats"><span>累計旅費 $'+s.earned+'</span><span>服務地區 '+siteCount+'/25 · 建材 +'+Math.min(40,Math.floor(s.completed/5))+'</span></div>'+
 (w.stay?.active?'<p class="exp-note">住宿中，請完成收帳後再接委託。</p>':active?'<div class="exp-work-active"><strong>'+esc(active.title)+'</strong><small>前往 '+esc(active.targetName)+'，完成後領取旅費。離開本區或跨日會結束未完成委託。</small><div><button id="expWorkFinish" onclick="ShanlanExploreUI.workFinish()">前往工作地點</button><button class="outline" onclick="ShanlanExploreUI.workCancel()">取消</button></div></div>':cards)+
 '<details><summary>職人紀錄與升等</summary><p>100 XP 山林助手 · 300 XP 熟練旅人 · 900 XP 地方經營夥伴 · 2400 XP 山海生活職人。每日最多三件，遊戲跨日後更新。每5件獲1份基地材料，最多40份。</p><div>'+s.history.slice(0,7).map(h=>'<small class="exp-work-log">第 '+h.day+' 日 · '+esc(E.map(h.loc)?.hub?HUB_INFO[h.loc]?.[1]:CAMPS.find(c=>c.id===h.loc)?.name)+' · +$'+h.pay+'</small>').join("")+'</div></details></div>';
}
function npcAction(id){
 if(!S.visible||S.room||S.world.stay?.active)return;const n=S.people.find(x=>x.id===id);if(!n)return;const sc=E.schedule(S.map,S.world.minutes,n.i);if(!sc.points.some(p=>Math.hypot(n.pos.x-p.x,n.pos.y-p.y)<=1)){S.npcFocus=null;S.note="同好正在前往新的工作區域，稍後再尋找。";note();return;}
 if(Math.hypot(n.pos.x-S.pos.x,n.pos.y-S.pos.y)>1.25||S.trail.length){S.npcFocus=id;travelTo(E.nearest(S.map,n.pos.x,n.pos.y),true);S.note="前往 "+E.workOrder(S.world,id).worker+"，抵達後再按交談接案。";note();return;}
 const r=S.callbacks.work("accept",id,{...S.pos});S.npcFocus=null;S.note=r.msg||r.reason;if(r.ok){S.world=r.state;S.callbacks.redraw();}else note();
}
function workFinish(){
 const a=S.world.work?.active;if(!a||!S.visible||S.room)return;const p=S.map.spots.find(x=>x.id===a.target);if(!p)return;
 if(S.trail.length||Math.hypot(p.x-S.pos.x,p.y-S.pos.y)>1.25){travelTo(p);return;}
 const r=S.callbacks.work("finish",a.role,{...S.pos});S.note=r.msg||r.reason;if(r.ok){S.world=r.state;S.callbacks.redraw();}else note();
}
function workCancel(){const r=S.callbacks.work("cancel","",S.pos);S.note=r.msg||r.reason;if(r.ok){S.world=r.state;S.callbacks.redraw();}else note();}
function wildDetails(w,stats){
 const W=root.ShanlanWildEngine,D=root.ShanlanWildData;if(!W||!D)return"";const s=W.normalize(w.wild,D.dayOf(w),w.location),sites=W.sites(w.location),k=sites.find(x=>x.kind==="kitchen"),o=W.order(w);
 const b=(text,cmd,id,disabled=false,style="")=>'<button class="'+style+'" onclick="ShanlanExploreUI.wildAction(\''+cmd+'\',\''+id+'\')" '+(disabled?"disabled":"")+'>'+text+'</button>';
 const tab=(label,id)=>'<button class="'+(S.wildPane===id?'selected':'outline')+'" onclick="ShanlanExploreUI.wildTab(\''+id+'\')">'+label+'</button>';
 let body="";
 if(S.wildPane==="harvest"){
  body='<div class="wild-locations">'+sites.filter(n=>n.kind!=="kitchen").map(n=>{const inStock=W.stock(s,w.location,n),label=n.kind==="fish"?"下竿":"採集";return '<article><span class="wild-symbol">'+D.icon(n.item)+'</span><div><strong>'+esc(n.label)+'</strong><small>今日剩 '+inStock+'/'+n.max+' '+(n.kind==="fish"?"次 · 體力−5":"次 · 每次2份，體力−4")+'</small></div>'+b('前往 / '+label,n.kind==="fish"?"cast":"gather",n.id,!inStock||!!s.fishing)+'</article>';}).join("")+'</div>';
  if(s.fishing){const f=s.fishing,n=sites.find(x=>x.id===f.site);body='<div class="wild-fish"><div class="wild-fish-head"><strong>🎣 '+esc(n?.label||"釣魚")+'</strong><small>步驟 '+f.turn+'/9</small></div><div class="wild-meter"><label>魚線張力 <b>'+f.tension+'%</b></label><div class="wild-track tension"><i style="width:'+f.tension+'%"></i></div><small>張力15–82較穩，過緊就放線</small></div><div class="wild-meter"><label>收線進度 <b>'+f.progress+'%</b></label><div class="wild-track"><i style="width:'+f.progress+'%"></i></div></div><div class="wild-fish-btn">'+b("收線","reel","")+b("放線","release","",false,"outline")+b("撈魚","land","",f.progress<100||f.tension<15||f.tension>82)+b("收竿","fishCancel","",false,"outline")+'</div></div>'+body;}
  body+='<p class="wild-help">在遊戲管理式資源區活動。採集與釣魚次數於遊戲次日刷新。</p>';
 }else if(S.wildPane==="cook"){
  body='<div class="wild-kitchen">'+b("走到料理站","focus","kitchen",false,"outline")+'<span>料理站可烹調及供應旅客。</span></div><div class="wild-recipes">'+D.RECIPES.map(r=>{const req=Object.entries(r.req).map(([id,n])=>D.name(id)+'×'+n).join("・")+(r.anyFish?"・任一魚×1":""),n=s.bag[r.id]||0;return '<article><span class="wild-symbol">'+D.icon(r.id)+'</span><div><strong>'+D.name(r.id)+'</strong><small>'+req+'</small><small>體力+'+r.energy+' · 心情+'+r.mood+' · 庫存 '+n+'</small></div><div class="wild-recipe-btn">'+b("製作","cook",r.id,!W.reqFor(s,r)||!!s.fishing)+b("享用","eat",r.id,!n||!!s.fishing,"outline")+'</div></article>';}).join("")+'</div>';
 }else{
  const u=W.upgradeQuote(s,w.location),bb=W.biz(s,w.location);body='<div class="wild-order"><div><small>地方旅人供應站</small><strong>料理站 Lv.'+bb.lv+'</strong><span>本區已供應 '+bb.orders+' 件 · 全台累計 '+s.served+' 件</span></div><div class="wild-order-card"><span class="wild-symbol">'+D.icon(o.recipe)+'</span><div><small>今日預訂餐點</small><strong>'+D.name(o.recipe)+'</strong><small>旅費 +$'+o.price+' · 庫存 '+(s.bag[o.recipe]||0)+'</small></div>'+b(o.done?"已交付":"交付訂單","serve",o.recipe,o.done||!s.bag[o.recipe]||!!s.fishing)+'</div>'+(u?'<p>升級 Lv.'+u.lv+'：需 '+u.orders+' 件本區訂單、$'+u.fund+'、建材 '+u.need+'（現有 '+u.materials+'）。升級後每筆訂單報酬提高。</p>'+b("升級料理站","upgrade","kitchen",bb.orders<u.orders||stats.fund<u.fund||u.materials<u.need||!!s.fishing,"outline"):'<p>本區料理站已達最高等級。</p>')+'</div><p class="wild-help">每個地方每日一筆訂單，飯盒、建材與基金均沿用本次旅行紀錄。</p>';
 }
 const bags=Object.entries(s.bag).map(([id,n])=>'<span>'+D.icon(id)+' '+D.name(id)+' <b>'+n+'</b></span>').join("")||'<span>尚無資材，先去採集。</span>';
 return '<section class="wild-panel" id="wildPanel"><div class="wild-top"><div><strong>山野生活</strong><small>採集 '+s.gathered+' 次 · 魚獲 '+s.caught+' 尾 · 料理 '+s.recipes.length+'/8</small></div><b>'+Object.keys(s.business).length+'/25 供應站</b></div>'+
 '<div class="wild-tabs">'+tab("採集・釣魚","harvest")+tab("料理","cook")+tab("經營","trade")+'</div>'+body+
 '<details class="wild-bag"><summary>旅人資材袋 · '+Object.values(s.bag).reduce((n,v)=>n+v,0)+' 份</summary><div>'+bags+'</div></details><details class="wild-bag"><summary>技能手帳</summary><div><span>採集 '+D.rank(s.xp.gather)+' · '+s.xp.gather+' XP</span><span>釣魚 '+D.rank(s.xp.fish)+' · '+s.xp.fish+' XP</span><span>料理 '+D.rank(s.xp.cook)+' · '+s.xp.cook+' XP</span><span>營業收入 $'+s.earned+'</span></div></details></section>';
}
function wildNear(){return root.ShanlanWildEngine?.sites(S.location).find(n=>Math.hypot(n.x-S.pos.x,n.y-S.pos.y)<=1.25)||null;}
function wildNearAction(){const n=wildNear();if(!n||S.trail.length)return;if(n.kind==="kitchen"){S.immersive=false;S.wildPane="cook";S.callbacks.redraw();el("wildPanel")?.scrollIntoView?.({block:"nearest",behavior:"smooth"});}else{S.wildPane="harvest";wildAction(n.kind==="fish"?"cast":"gather",n.id);}}
function wildTab(id){if(!["harvest","cook","trade"].includes(id)||S.room)return;S.wildPane=id;S.callbacks.redraw();}
function wildAction(cmd,id){
 if(!S.visible||S.room||!S.callbacks.wild)return;const W=root.ShanlanWildEngine,sites=W.sites(S.location),k=sites.find(n=>n.id==="kitchen");
 const point=cmd==="gather"||cmd==="cast"||cmd==="focus"?sites.find(n=>n.id===id):["cook","serve","upgrade"].includes(cmd)?k:["land","release","reel"].includes(cmd)?sites.find(n=>n.id===S.world.wild?.fishing?.site):null;
 if(point&&(cmd==="focus"||S.trail.length||Math.hypot(point.x-S.pos.x,point.y-S.pos.y)>1.25)){travelTo(point);S.note="前往 "+point.label+"，抵達後再次點選操作。";note();return;}
 if(S.trail.length)return;
 const r=S.callbacks.wild(cmd,id,{...S.pos});S.note=r.msg||r.reason;if(r.ok){S.world=r.state;S.callbacks.redraw();}else note();
}
function drawWild(g,n){
 const D=root.ShanlanWildData,W=root.ShanlanWildEngine,s=S.world.wild,xx=n.x*TILE,yy=n.y*TILE*FLAT,im=S.assets["wild-atlas.webp"];
 ellipse(g,xx+5,yy+2,25,11,"#263e2f45");
 if(n.kind==="gather"){
  if(ready(im)&&!["wood","bamboo","stone"].includes(n.item)){const cw=im.naturalWidth/4,ch=im.naturalHeight/4;g.drawImage(im,2*cw,3*ch,cw,ch,xx-36,yy-61,72,72);}
  else if(n.item==="wood"||n.item==="bamboo"||n.item==="stone"){g.fillStyle=n.item==="stone"?"#82918a":"#97734d";g.fillRect(xx-13,yy-9,26,12);g.fillStyle="#c8bb90";g.fillRect(xx-10,yy-10,20,3);}
  else{for(let i=0;i<5;i++)ellipse(g,xx+(i-2)*6,yy-12+(i%2)*4,9,8,i%2?"#5c9250":"#7fa460");}
 }else if(n.kind==="fish"){
  if(ready(im)){const cw=im.naturalWidth/4,ch=im.naturalHeight/4;g.drawImage(im,3*cw,3*ch,cw,ch,xx-38,yy-68,76,76);}
  else{g.fillStyle="#946a45";g.fillRect(xx-22,yy-12,44,24);g.strokeStyle="#ead4ac";for(let i=-18;i<21;i+=9){g.beginPath();g.moveTo(xx+i,yy-11);g.lineTo(xx+i,yy+11);g.stroke();}}
 }else{const a=S.assets["base-atlas.webp"];if(ready(a)){const cw=a.naturalWidth/4,ch=a.naturalHeight/3;g.drawImage(a,cw,ch,cw,ch,xx-47,yy-86,94,94);}else{g.fillStyle="#b39360";g.fillRect(xx-25,yy-27,50,29);}}
 const label=n.kind==="kitchen"?"料理站":n.kind==="fish"?"釣魚台":D.name(n.item);const available=n.kind==="kitchen"||W.stock(s||W.fresh(),S.location,n)>0;
 g.textAlign="center";g.font="bold 11px sans-serif";const width=g.measureText(label).width+10;g.fillStyle=available?"#3b665ae8":"#696e65de";g.fillRect(xx-width/2,yy-47,width,16);g.fillStyle="#fff8e1";g.fillText(label,xx,yy-35);ellipse(g,xx,yy+5,5,3,available?"#f5d783":"#a3a69a");
}
function drawPerson(g,n){
 const atlas=S.assets["wild-atlas.webp"],x=n.pos.x*TILE,y=n.pos.y*TILE*FLAT,im=S.assets["traveler-atlas.webp"],r=E.roles[n.i];
 ellipse(g,x+2,y+1,13,6,"#21342d64");
 if(ready(atlas)){const cw=atlas.naturalWidth/4,ch=atlas.naturalHeight/4,col=n.dir===4?3:n.dir===2?(n.path.length?1+Math.floor(n.phase)%2:1):0;g.save();g.translate(x,y);if(n.flip&&n.dir===2)g.scale(-1,1);g.drawImage(atlas,col*cw,n.i*ch,cw,ch,-35,-74,70,74);g.restore();}
 else if(ready(im)){const cw=im.naturalWidth/5,ch=im.naturalHeight/4,row=n.path.length?1+Math.floor(n.phase)%2:0;g.save();g.translate(x,y);if(n.flip)g.scale(-1,1);g.filter="hue-rotate("+r.color+"deg) saturate(1.1)";g.drawImage(im,n.dir*cw,row*ch,cw,ch,-25,-69,50,69);g.restore();}
 else{ellipse(g,x,y-17,10,18,["#526d45","#b58b58","#647b94"][n.i]);}
 const label=E.workOrder(S.world,n.id).worker;g.font="bold 12px sans-serif";g.textAlign="center";const width=g.measureText(label).width+16;g.fillStyle="#254638e8";g.fillRect(x-width/2,y-86,width,17);g.fillStyle="#fff6da";g.fillText(label,x,y-74);
 ellipse(g,x,y+5,4,2.4,"#ffd686");
}
function mount(){if(!S.visible||!S.map)return;if(S.joystick!==null){S.joystick=null;S.hold=null;}if(S.room){renderRoom();return;}const canvas=el("expTerrain");if(!canvas?.getContext)return;resizeCanvas();canvas.addEventListener("pointerdown",e=>{if(e.button!=null&&e.button!==0)return;const r=canvas.getBoundingClientRect(),v=cam(canvas);const x=(e.clientX-r.left)*canvas.width/r.width,y=(e.clientY-r.top)*canvas.height/r.height;const target={x:(x-v.ox)/v.scale/TILE,y:(y-v.oy)/v.scale/(TILE*FLAT)},point=root.ShanlanWildEngine?.sites(S.location).find(n=>Math.hypot(n.x-target.x,n.y-target.y)<.66);if(point){if(point.kind==="kitchen"){S.immersive=false;S.wildPane="cook";travelTo(point);S.callbacks.redraw();}else{if(S.wildPane!=="harvest"){S.wildPane="harvest";S.callbacks.redraw();}wildAction(point.kind==="fish"?"cast":"gather",point.id);}}else travelTo(target);e.preventDefault();});
 document.querySelectorAll?.(".exp-dpad button").forEach(b=>{const dir=b.dataset.dir;const start=e=>{e.preventDefault();S.hold=dir;S.trail=[];stepDirection(dir);b.setPointerCapture?.(e.pointerId);loop();};b.addEventListener("pointerdown",start);for(const evt of ["pointerup","pointercancel","lostpointercapture"])b.addEventListener(evt,()=>{S.hold=null;});b.addEventListener("click",e=>{if(e.detail===0)stepDirection(dir);});});
 bindJoystick();spriteImage("base-atlas.webp");spriteImage("traveler-atlas.webp");spriteImage("interiors.webp");spriteImage("wild-atlas.webp");S.dirty=true;draw();updateCue();updateWorkButtons();loop();
}
function resizeCanvas(){const c=el("expTerrain");if(!S.visible||S.room||!c?.getContext)return;const r=c.getBoundingClientRect();if(r.width<=0||r.height<=0)return;const w=Math.min(960,Math.max(440,Math.round(r.width*1.5))),h=Math.min(1300,Math.max(180,Math.round(w*r.height/r.width)));if(c.width!==w||c.height!==h){c.width=w;c.height=h;S.dirty=true;draw();}}
function bindJoystick(){const pad=el("expJoystick"),knob=el("expJoystickKnob");if(!pad?.addEventListener)return;
 const update=e=>{if(S.joystick!==e.pointerId)return;const r=pad.getBoundingClientRect(),radius=Math.min(r.width,r.height)*.32,dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,len=Math.hypot(dx,dy);
 const scale=len>radius?radius/len:1;if(knob)knob.style.transform="translate(calc(-50% + "+dx*scale+"px),calc(-50% + "+dy*scale+"px))";
 const ux=len>radius*.24?dx/len:0,uy=len>radius*.24?dy/len:0,x=Math.abs(ux)>.38?Math.sign(ux):0,y=Math.abs(uy)>.38?Math.sign(uy):0;
 const d=x&&y?(y<0?"up":"down")+(x<0?"left":"right"):x<0?"left":x>0?"right":y<0?"up":y>0?"down":null;
 S.hold=d;if(d&&!S.trail.length)stepDirection(d);loop();e.preventDefault();};
 pad.addEventListener("pointerdown",e=>{if(S.joystick!==null)return;S.joystick=e.pointerId;pad.setPointerCapture?.(e.pointerId);if(S.trail.length){S.trail=[];S.pos=E.nearest(S.map,S.pos.x,S.pos.y);}S.npcFocus=null;update(e);});
 pad.addEventListener("pointermove",update);
 const release=e=>{if(S.joystick!==e.pointerId)return;S.joystick=null;S.hold=null;if(knob)knob.style.transform="translate(-50%,-50%)";if(!S.trail.length)checkpoint();};
 for(const evt of ["pointerup","pointercancel","lostpointercapture"])pad.addEventListener(evt,release);
}
function immersive(){if(!S.visible||S.room)return;S.immersive=!S.immersive;S.hold=null;S.joystick=null;S.callbacks.redraw();}
function cam(c){const scale=S.zoom*(c.height/520),ww=(W-1)*TILE*scale,hh=(H-1)*TILE*FLAT*scale;const cp=S.camera||S.pos,px=cp.x*TILE*scale,py=cp.y*TILE*FLAT*scale;return {scale,ox:CLAMP(c.width*.5-px,Math.min(0,c.width-ww-TILE*scale),0),oy:CLAMP(c.height*.54-py,Math.min(0,c.height-hh-TILE*FLAT*scale),0)};}
const hash=(x,y,k=0)=>((Math.imul(x+11,374761393)^Math.imul(y+23,668265263)^k)>>>0)%1000/1000;
function ellipse(ctx,x,y,rx,ry,color){ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();}
function terrain(){
 if(S.terrain)return S.terrain;const m=S.map,b=BIOMES[m.biome],c=document.createElement?.("canvas");if(!c?.getContext)return null;
 c.width=W*TILE;c.height=Math.ceil(H*TILE*FLAT);const g=c.getContext("2d");if(!g)return null;
 const h=TILE*FLAT,k=seed(m.id),r=rng(k),tile=(x,y)=>x>=0&&x<W&&y>=0&&y<H?m.tiles[key(x,y)]:"edge";
 g.fillStyle=b.grass;g.fillRect(0,0,c.width,c.height);
 // A continuous ground layer with broad natural colour patches; no alternating checkerboard.
 for(let i=0;i<1650;i++){const x=r()*c.width,y=r()*c.height;ellipse(g,x,y,12+r()*44,6+r()*22,r()>.48?b.light+"38":b.dark+"29");}
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const t=tile(x,y),xx=x*TILE,yy=y*h,r0=hash(x,y,k),ground=["grass","brush","rock","edge"].includes(t);
  g.save();g.translate(xx,yy);
  if(t==="edge"){g.fillStyle=b.dark;g.fillRect(-32,-h/2,64.5,h+.5);}
  if(t==="brush")ellipse(g,0,0,34,22,b.dark+"60");
  if(t==="path"||t==="clearing"||t==="bridge"||t==="water"){
   const water=t==="water",bridge=t==="bridge",same=(tx,ty)=>water?tile(tx,ty)==="water":["path","clearing","bridge"].includes(tile(tx,ty));
   const color=water?b.water:bridge?"#a78a61":b.trail;
   // Blend the boundary into neighbouring vegetation, preserving the underlying collision map.
   ellipse(g,0,0,37,27,water?"#a4c3af70":"#dac7a45e");
   g.fillStyle=color;g.fillRect(-30,-h/2+2,60,h-4);ellipse(g,0,0,34,h*.53,color);
   if(same(x-1,y))g.fillRect(-34,-h*.43,34,h*.86);if(same(x+1,y))g.fillRect(0,-h*.43,34,h*.86);
   if(same(x,y-1))g.fillRect(-29,-h/2-1,58,h/2+2);if(same(x,y+1))g.fillRect(-29,0,58,h/2+1);for(const dx of [-1,1])for(const dy of [-1,1])if(same(x+dx,y)&&same(x,y+dy)&&same(x+dx,y+dy))g.fillRect(dx>0?28:-33,dy>0?h/2-3:-h/2-1,5,4.5);
   if(water){for(let j=0;j<6;j++){g.strokeStyle=j%2?"#d6ece84d":"#1b526644";g.lineWidth=j%2?.8:1.5;g.beginPath();const a=hash(x+j,y,k)*40-20,py=hash(x,y+j,k)*34-17;g.moveTo(a,py);g.quadraticCurveTo(a+7,py+1.5,a+15+j,py);g.stroke();}}
   else if(bridge){g.fillStyle="#785c43";for(let i=-31;i<=31;i+=8)g.fillRect(i,-h/2,1.3,h);g.fillStyle="#d4b48b";g.fillRect(-32,-h/2,64,3);g.fillRect(-32,h/2-3,64,3);}
   else for(let i=0;i<34;i++){const px=hash(x+i*5,y+i,k)*56-28,py=hash(x+i,y+i*7,k+9)*39-19;ellipse(g,px,py,.7+hash(x+i,y)*2,.65,i%3?"#e7d3aa6c":"#776b4b3b");}
  }else if(ground){
   for(let i=0;i<39;i++){const px=hash(x+i*3,y+i,k)*64-32,py=hash(x+i,y+i*7,k+9)*h-h/2;
    g.strokeStyle=i%4===0?b.light+"a0":b.dark+"75";g.lineWidth=i%3===0?1.1:.7;g.beginPath();g.moveTo(px,py);g.lineTo(px+(i%3-1)*2,py-2-hash(x+i,y,k)*5);g.stroke();
    if(i%17===0&&r0>.62&&t==="grass")ellipse(g,px,py-2,1.5,1.5,i%2?"#f5e9ac":"#eadaba");
   }
   if(t==="rock")ellipse(g,3,0,26,13,"#696f6150");
  }
  g.restore();
 }
 S.terrain=c;return c;
}
function tree(g,x,y,t,b,i){const v=.75+hash(x|0,y|0,i)*.45;if(t==="rock"){ellipse(g,x+3,y,25*v,13*v,"#24372b42");g.fillStyle="#78847a";g.beginPath();g.moveTo(x-25*v,y);g.lineTo(x-19*v,y-23*v);g.lineTo(x+2*v,y-37*v);g.lineTo(x+23*v,y-17*v);g.lineTo(x+27*v,y);g.closePath();g.fill();g.fillStyle="#b4b9a2";g.beginPath();g.moveTo(x-19*v,y-23*v);g.lineTo(x+2*v,y-37*v);g.lineTo(x+10*v,y-12*v);g.closePath();g.fill();return;}
 ellipse(g,x+9,y+2,29*v,12*v,"#24392d55");
 const a=S.assets["wild-atlas.webp"];if(ready(a)&&(b.trees==="broad"||b.trees==="bamboo")){const cw=a.naturalWidth/4,ch=a.naturalHeight/4,col=b.trees==="bamboo"?1:0;g.drawImage(a,col*cw,3*ch,cw,ch,x-57*v,y-106*v,114*v,114*v);return;}
 if(b.trees==="bamboo"){for(let j=-2;j<=2;j++){g.strokeStyle=j%2?"#719b54":"#547c43";g.lineWidth=3*v;g.beginPath();g.moveTo(x+j*7,y);g.lineTo(x+j*9+4,y-68*v);g.stroke();for(let k=1;k<=3;k++)ellipse(g,x+j*8+(k%2?8:-8),y-k*18*v,10*v,3*v,"#749c56");}return;}
 if(b.trees==="palm"){g.strokeStyle="#94764f";g.lineWidth=5*v;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x-8,y-35*v,x-2,y-67*v);g.stroke();for(let j=0;j<6;j++){const a=j*Math.PI/3;g.strokeStyle=j%2?"#4d8052":"#729b5e";g.lineWidth=7;g.beginPath();g.moveTo(x-2,y-67*v);g.quadraticCurveTo(x+Math.cos(a)*26*v,y-75*v+Math.sin(a)*15*v,x+Math.cos(a)*35*v,y-63*v+Math.sin(a)*22*v);g.stroke();}return;}
 g.fillStyle="#6c5846";g.fillRect(x-3*v,y-35*v,6*v,36*v);
 if(b.trees==="pine"){for(let j=0;j<3;j++){const yy=y-(24+j*19)*v,rr=(28-j*5)*v;g.fillStyle=["#395e48","#4e7753","#669165"][j];g.beginPath();g.moveTo(x,yy-31*v);g.lineTo(x+rr,yy+9*v);g.lineTo(x-rr,yy+9*v);g.closePath();g.fill();}}
 else{
  for(let j=0;j<6;j++){const a=j*2.399,rx=Math.cos(a)*17*v,ry=Math.sin(a)*16*v;ellipse(g,x+rx,y-46*v+ry,24*v,20*v,["#365b43","#416b4b","#527a4e","#6b925d","#7da269","#4b754f"][j]);}
  for(let j=0;j<15;j++){const a=hash(Math.floor(x)+j,Math.floor(y),i)*6.28,rr=hash(j,Math.floor(y)+i)*23*v;ellipse(g,x+Math.cos(a)*rr,y-49*v+Math.sin(a)*rr*.76,(3+j%4)*v,(2+j%3)*v,j%3?"#9abd7855":"#224b3850");}
 }
}
function drawProp(g,p){const x=p.x*TILE,y=p.y*TILE*FLAT,im=S.assets["base-atlas.webp"];ellipse(g,x+8,y-3,43,16,"#2237293d");if(ready(im)){const col=p.sprite%4,row=Math.floor(p.sprite/4),cw=im.naturalWidth/4,ch=im.naturalHeight/3;g.drawImage(im,col*cw,row*ch,cw,ch,x-61,y-112,122,122);}else{g.fillStyle="#785e42";g.fillRect(x-20,y-43,40,43);}
 const found=S.world?.explore?.found?.[S.location]?.includes(p.id);ellipse(g,x,y+6,11,6,found?"#37785b":"#eccb79");g.fillStyle=found?"#fff5e0":"#4b432e";g.font="bold 12px sans-serif";g.textAlign="center";g.fillText(found?"✓":"·",x,y+10);
}
function drawPlayer(g){const x=S.pos.x*TILE,y=S.pos.y*TILE*FLAT,im=S.assets["traveler-atlas.webp"],moving=S.trail.length>0;ellipse(g,x,y,12,5,"#1d302c66");if(ready(im)){const cw=im.naturalWidth/5,ch=im.naturalHeight/4,col=[0,1,2,3,4][S.dir]||0,row=moving?1+Math.floor(S.walkPhase)%2:0;g.save();g.translate(x,y);if(S.flip)g.scale(-1,1);g.drawImage(im,col*cw,row*ch,cw,ch,-27,-75,54,75);g.restore();}else{ellipse(g,x,y-16,10,18,"#544936");}}
function draw(){
 if(!S.visible||S.room)return;const c=el("expTerrain");if(!c?.getContext||!S.pos)return;const g=c.getContext("2d");if(!g)return;const b=BIOMES[S.map.biome],v=cam(c),bg=terrain();g.clearRect(0,0,c.width,c.height);g.fillStyle=b.dark;g.fillRect(0,0,c.width,c.height);
 g.save();g.translate(v.ox,v.oy);g.scale(v.scale,v.scale);if(bg)g.drawImage(bg,0,0);else {g.fillStyle=b.grass;g.fillRect(0,0,W*TILE,H*TILE*FLAT);}
 // Water highlights animate subtly without rebuilding the cached ground.
 if(S.climate?.weather!=="rain")for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
  if(S.map.tiles[key(x,y)]!=="water")continue;const xx=x*TILE,yy=y*TILE*FLAT;if(xx*v.scale+v.ox< -40||xx*v.scale+v.ox>c.width+40||yy*v.scale+v.oy< -40||yy*v.scale+v.oy>c.height+40)continue;
  g.fillStyle="#e1f2e94d";g.fillRect(xx-18+Math.sin(S.frame*.028+y)*9,yy-8,16,1);g.fillRect(xx+6,yy+8+Math.sin(S.frame*.035+x)*3,12,1);
 }
 // Terrain has already been painted. Render depth sorted sprites to allow foreground occlusion.
 const objects=[],minX=Math.max(1,Math.floor(-v.ox/v.scale/TILE)-2),maxX=Math.min(W-2,Math.ceil((c.width-v.ox)/v.scale/TILE)+2),minY=Math.max(1,Math.floor(-v.oy/v.scale/TILE/FLAT)-2),maxY=Math.min(H-2,Math.ceil((c.height-v.oy)/v.scale/TILE/FLAT)+3);for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){const t=S.map.tiles[key(x,y)];if(t==="brush"||t==="rock")objects.push({y,render:()=>tree(g,x*TILE,y*TILE*FLAT,t,b,seed(S.location)%19)});}
 for(const p of S.map.spots)objects.push({y:p.y-.20,render:()=>drawProp(g,p)});
 for(const n of (root.ShanlanWildEngine?.sites(S.location)||[]))objects.push({y:n.y-.12,render:()=>drawWild(g,n)});
 for(const n of S.people)objects.push({y:n.pos.y,render:()=>drawPerson(g,n)});
 objects.push({y:S.pos.y,render:()=>drawPlayer(g)});
 objects.sort((a,b)=>a.y-b.y);for(const o of objects)o.render();
 for(const p of S.map.spots){const x=p.x*TILE,y=p.y*TILE*FLAT;g.textAlign="center";g.font="bold 14px sans-serif";const s=p.name;const len=g.measureText(s).width+16;g.fillStyle="#243c32df";g.fillRect(x-len/2,y-120,len,22);g.fillStyle="#fff8e8";g.fillText(s,x,y-104);}
 if(S.trail.length){g.strokeStyle="#f7dc8b";g.lineWidth=2;g.setLineDash([6,7]);g.beginPath();g.moveTo(S.pos.x*TILE,S.pos.y*TILE*FLAT);for(const p of S.trail)g.lineTo(p.x*TILE,p.y*TILE*FLAT);g.stroke();g.setLineDash([]);}
 g.restore();
 if(S.climate?.time==="night"||S.climate?.time==="dawn"||S.climate?.time==="dusk"){g.fillStyle=S.climate.time==="night"?"#13264576":S.climate.time==="dusk"?"#97533d26":"#a2bdc82e";g.fillRect(0,0,c.width,c.height);}
 if(S.climate?.weather==="rain"){g.strokeStyle="#dfebee72";g.lineWidth=1;for(let i=0;i<38;i++){const x=(i*89+S.frame*3)%c.width,y=(i*113+S.frame*8)%c.height;g.beginPath();g.moveTo(x,y);g.lineTo(x-12,y+24);g.stroke();}}else if(S.climate?.weather==="fog"){g.fillStyle="#e5ece252";g.fillRect(0,0,c.width,c.height);}
 mini(v,c);S.dirty=false;
}
function mini(v,c){const z=el("expMini");if(!z?.getContext)return;const g=z.getContext("2d");if(!g)return;const b=BIOMES[S.map.biome],sx=z.width/W,sy=z.height/H;g.fillStyle=b.grass;g.fillRect(0,0,z.width,z.height);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const t=S.map.tiles[key(x,y)];g.fillStyle=t==="water"?b.water:["path","clearing","bridge"].includes(t)?"#d6b986":["brush","edge","rock"].includes(t)?b.dark:b.grass;g.fillRect(x*sx,y*sy,sx+.2,sy+.2);}
 g.fillStyle="#fae6a4";for(const p of S.map.spots)g.fillRect(p.x*sx,p.y*sy,4,4);g.strokeStyle="#fff";g.lineWidth=1;g.strokeRect((-v.ox/v.scale/TILE)*sx,(-v.oy/v.scale/TILE/FLAT)*sy,(c.width/v.scale/TILE)*sx,(c.height/v.scale/TILE/FLAT)*sy);for(const n of (root.ShanlanWildEngine?.sites(S.location)||[]))ellipse(g,n.x*sx,n.y*sy,2,2,n.kind==="fish"?"#69e1e0":n.kind==="kitchen"?"#fbe3b1":"#e1ad69");for(const n of S.people)ellipse(g,n.pos.x*sx,n.pos.y*sy,2.1,2.1,"#fff2a5");ellipse(g,S.pos.x*sx,S.pos.y*sy,3.8,3.8,"#e98944");
}
function updateCue(){if(!S.pos||!S.map)return;const wn=wildNear(),wb=el("expWildNear");if(wb){wb.hidden=!!S.trail.length||!wn;if(wn)wb.textContent=wn.kind==="kitchen"?"🍳 使用料理站":wn.kind==="fish"?"🎣 釣魚台":"🌿 採集 "+root.ShanlanWildData.name(wn.item);}S.near=S.map.spots.find(p=>Math.hypot(p.x-S.pos.x,p.y-S.pos.y)<=1.05)||null;const cue=el("expCue"),btn=el("expInteract");if(cue)cue.textContent=S.trail.length?"行走中…":S.near?"已靠近 "+S.near.name:"點地面行走 · 沿小徑探索";if(btn){btn.disabled=!S.near||S.trail.length>0;btn.textContent=S.near?(S.near.room?"進入「":"收錄「")+S.near.name+"」":"靠近地標";}}
function travelTo(p,keepNPC=false){if(!S.visible||S.room)return;if(!keepNPC)S.npcFocus=null;const to=E.nearest(S.map,p.x,p.y),path=E.route(S.map,S.pos,to);if(path.length){S.trail=path;while(S.trail.length&&Math.hypot(S.pos.x-S.trail[0].x,S.pos.y-S.trail[0].y)<.04)S.trail.shift();S.target=to;S.dirty=true;updateCue();loop();}else{S.note="地形阻擋，請選擇相連小徑。";note();}}
function stepDirection(dir){S.npcFocus=null;if(S.room){roomStep(dir);return;}if(!S.map||S.trail.length)return;const d={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0],upleft:[-1,-1],upright:[1,-1],downleft:[-1,1],downright:[1,1]}[dir];if(!d)return;const x=Math.round(S.pos.x)+d[0],y=Math.round(S.pos.y)+d[1];if(!E.walkable(S.map,x,y)||(d[0]&&d[1]&&(!E.walkable(S.map,x-d[0],y)||!E.walkable(S.map,x,y-d[1])))){S.note="地形阻擋";note();return;}S.trail=[xy(x,y)];updateCue();loop();}
function note(){const n=el("expNote");if(n)n.textContent=S.note;}
function frame(t){S.raf=0;if(!S.visible||S.room)return;const dt=S.last?Math.max(0,Math.min(.06,(t-S.last)/1000)):.016;S.last=t;S.frame++;
 if(S.trail.length){const p=S.trail[0],dx=p.x-S.pos.x,dy=p.y-S.pos.y,d=Math.hypot(dx,dy),step=dt*5.3;S.walkPhase+=dt*9;S.dir=Math.abs(dx)>Math.abs(dy)?2:dy<0?4:0;S.flip=dx<0;
 if(d<=step||d<.001){S.pos={...p};S.trail.shift();if(!S.trail.length){updateCue();if(S.hold||S.keys.size)stepDirection(S.hold||[...S.keys].at(-1));else checkpoint();}}
 else{S.pos.x+=dx/d*step;S.pos.y+=dy/d*step;}
 }else if(S.hold||S.keys.size)stepDirection(S.hold||[...S.keys].at(-1));
 if(!S.camera)S.camera={...S.pos};const a=1-Math.exp(-dt*11);S.camera.x+=(S.pos.x-S.camera.x)*a;S.camera.y+=(S.pos.y-S.camera.y)*a;
 advancePeople(dt);updateWorkButtons();
 if(t-S.lastDraw>=32||S.dirty){draw();S.lastDraw=t;}if(S.trail.length||S.hold||S.keys.size||el("expTerrain")?.getContext)loop();else S.last=0;
}
function loop(){if(S.visible&&!S.room&&!S.raf&&typeof requestAnimationFrame==="function"&&!document.hidden&&(S.trail.length||S.hold||S.keys.size||el("expTerrain")?.getContext))S.raf=requestAnimationFrame(frame);}
function updateWorkButtons(){const w=S.world?.work;if(!w)return;for(const n of S.people){const b=el("expNpc"+n.id);if(b&&!b.disabled){const label=Math.hypot(n.pos.x-S.pos.x,n.pos.y-S.pos.y)<1.25&&!S.trail.length?"交談接案":"尋找同好";if(b.textContent!==label)b.textContent=label;}}const a=w.active,p=a&&S.map.spots.find(x=>x.id===a.target),b=el("expWorkFinish");if(b&&p)b.textContent=Math.hypot(p.x-S.pos.x,p.y-S.pos.y)<=1.25&&!S.trail.length?"完成委託":"前往工作地點";}
function checkpoint(){if(!S.visible||!S.pos||!S.callbacks)return;const p=E.nearest(S.map,S.pos.x,S.pos.y),k=p.x+","+p.y;if(k===S.savedKey)return;const r=S.callbacks.position(p);if(r?.ok){S.savedKey=k;S.world=r.state;}}
function stop(){if(S.raf&&typeof cancelAnimationFrame==="function")cancelAnimationFrame(S.raf);S.raf=0;S.last=0;S.lastDraw=0;S.trail=[];S.hold=null;S.joystick=null;S.npcFocus=null;S.keys.clear();}
function focus(id){if(S.room)return;const p=S.map?.spots.find(p=>p.id===id);if(p)travelTo(p);}
function interact(){if(!S.near||S.trail.length||S.room||!S.visible)return;const p=S.near,r=S.callbacks.discover(p.id,{...S.pos},!!p.room);if(!r?.ok){S.note=r?.reason||"請先走近";note();return;}S.world=r.state;S.note=r.msg+(p.text?" · "+p.text:"");if(p.room){stop();S.immersive=false;S.room=p.room;S.rpos={x:.5,y:.90};}S.callbacks.redraw();}
function roomStep(dir){const d={up:[0,-.08],down:[0,.08],left:[-.08,0],right:[.08,0]}[dir];if(!d)return;S.rpos.x=CLAMP(S.rpos.x+d[0],.12,.88);S.rpos.y=CLAMP(S.rpos.y+d[1],.57,.92);roomUpdate();}
function roomMove(e){if(!S.room)return;const c=el("expRoomScene"),r=c?.getBoundingClientRect();if(!r)return;S.rpos={x:CLAMP((e.clientX-r.left)/r.width,.12,.88),y:CLAMP((e.clientY-r.top)/r.height,.57,.92)};roomUpdate();}
function roomNear(){return Math.hypot(S.rpos.x-.53,S.rpos.y-.59)<.23;}
function roomUpdate(){const a=el("expRoomAvatar");if(a){a.style.left=S.rpos.x*100+"%";a.style.top=S.rpos.y*100+"%";}const b=el("expRoomAction");if(b)b.disabled=!roomNear()||roomBlocked();}
function roomBlocked(){const r=ROOMS[S.room];return !r||(S.room==="market"&&(S.world.supplies>=8||S.callbacks.stats().fund<16))||(S.room==="inn"&&S.callbacks.stats().fund<28);}
function renderRoom(){const box=el("expRoom"),r=ROOMS[S.room];if(!box||!r)return;
 box.innerHTML='<div class="exp-room-head"><strong>'+r.name+'</strong><button onclick="ShanlanExploreUI.exitRoom()">返回戶外</button></div><div class="exp-room-scene" id="expRoomScene" style="--room-x:'+(r.art%2*100)+'%;--room-y:'+Math.floor(r.art/2)*100+'%" onclick="ShanlanExploreUI.roomMove(event)"><button class="exp-room-spot" onclick="event.stopPropagation();ShanlanExploreUI.roomCounter()">服務櫃台</button><img id="expRoomAvatar" src="./assets/traveler.webp" alt="玩家" style="left:'+S.rpos.x*100+'%;top:'+S.rpos.y*100+'%"></div><p class="exp-note">移動到櫃台前即可使用服務。室內移動範圍為前方步行區。</p><button class="exp-interact" id="expRoomAction" onclick="ShanlanExploreUI.roomService()" '+(!roomNear()||roomBlocked()?"disabled":"")+'>'+r.label+'</button><div class="exp-room-extra">'+(S.room==="market"?'<button onclick="ShanlanExploreUI.roomGear()" class="outline">進入裝備工坊</button>':"")+'</div><div class="exp-note" role="status">'+esc(S.note)+'</div>';
}
function exitRoom(){S.room=null;S.note="已返回戶外："+(S.near?.name||"");S.callbacks.redraw();}
function roomCounter(){S.rpos={x:.53,y:.68};roomUpdate();}
function roomService(){if(!roomNear()||roomBlocked())return;const r=ROOMS[S.room];S.callbacks.service(r.service);}
function roomGear(){if(roomNear())S.callbacks.service("gear");else {S.note="請先走近櫃台";renderRoom();}}
function zoom(d){S.zoom=CLAMP(S.zoom+d*.20,.72,1.72);draw();}
function leave(){if(S.visible&&!S.room)checkpoint();stop();S.immersive=false;S.visible=false;}
function reset(){stop();S.visible=false;S.immersive=false;S.location=null;S.map=null;S.room=null;S.terrain=null;S.pos=null;S.note="";S.savedKey="";S.people=[];S.camera=null;S.npcFocus=null;}
if(document.addEventListener){document.addEventListener("keydown",e=>{if(!S.visible||["INPUT","SELECT","TEXTAREA","BUTTON"].includes(e.target?.tagName))return;const k={ArrowUp:"up",w:"up",ArrowDown:"down",s:"down",ArrowLeft:"left",a:"left",ArrowRight:"right",d:"right"}[e.key];if(k){e.preventDefault();if(S.room){roomStep(k);return;}if(!S.keys.has(k)){S.keys.add(k);S.trail=[];stepDirection(k);loop();}}else if(e.key==="Enter"&&!S.room){e.preventDefault();interact();}});document.addEventListener("keyup",e=>{const k={ArrowUp:"up",w:"up",ArrowDown:"down",s:"down",ArrowLeft:"left",a:"left",ArrowRight:"right",d:"right"}[e.key];if(k)S.keys.delete(k);});document.addEventListener("visibilitychange",()=>{if(document.hidden&&S.visible){checkpoint();stop();}else if(S.visible&&!S.room){loop();}});}
if(root.addEventListener)root.addEventListener("resize",resizeCanvas);
if(root.addEventListener)root.addEventListener("blur",()=>{if(S.visible){S.keys.clear();S.hold=null;S.joystick=null;}});
root.ShanlanExploreUI={panel,mount,leave,reset,focus,interact,zoom,immersive,npcAction,workFinish,workCancel,wildTab,wildAction,wildNearAction,roomMove,roomCounter,roomService,roomGear,exitRoom,debug:()=>({pos:S.pos&&{...S.pos},near:S.near?.id||null,room:S.room,visible:S.visible,path:S.trail.length,people:S.people.map(n=>({id:n.id,x:n.pos.x,y:n.pos.y})),work:S.world?.work})};
})(typeof window!=="undefined"?window:globalThis);
