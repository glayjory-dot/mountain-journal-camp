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
 return {map,ids,normalize,fresh,route,walkable,nearest,discover,savePos,count,roomCount,total:ids.reduce((n,id)=>n+map(id).spots.length,0)};
}
root.ShanlanExploreFactory=make;
if(typeof module!=="undefined"&&module.exports){module.exports={make,W,H,ROOMS,BIOMES};return;}
const E=make(CAMPS);root.ShanlanExploreEngine=E;
const el=id=>document.getElementById(id),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const S={location:null,map:null,pos:null,trail:[],room:null,rpos:{x:.5,y:.9},target:null,dir:0,frame:0,raf:0,last:0,visible:false,callbacks:null,world:null,climate:null,near:null,note:"",assets:{},zoom:1.12,keys:new Set(),hold:null,clock:0,dirty:true,terrain:null,savedKey:""};
function spriteImage(name){if(S.assets[name])return S.assets[name];if(typeof Image==="undefined")return null;const img=new Image();img.src="./assets/"+name;img.onload=()=>{S.dirty=true;draw();};S.assets[name]=img;return img;}
function ready(img){return img&&img.complete&&img.naturalWidth>0;}
function panel(w,c,stats,cb){
 S.world=w;S.climate=c;S.callbacks=cb;const changed=S.location!==w.location;
 if(changed){stop();S.location=w.location;S.map=E.map(w.location);S.pos={...(w.explore?.positions?.[w.location]||S.map.spawn)};S.trail=[];S.target=null;S.room=null;S.note="";S.terrain=null;S.savedKey="";S.near=null;}
 S.visible=true;const s=E.normalize(w.explore),m=S.map,found=s.found[w.location]||[];
 const buttons=m.spots.map(p=>'<button class="exp-landmark '+(found.includes(p.id)?"done":"")+'" onclick="ShanlanExploreUI.focus(\''+p.id+'\')"><span>'+(p.room?"⌂":"◈")+'</span><strong>'+esc(p.name)+'</strong><small>'+(found.includes(p.id)?"已收錄":"前往")+'</small></button>').join("");
 return '<div class="exp-summary"><div><strong>山海漫遊</strong><span>'+esc(m.caption)+'</span></div><b>'+found.length+'/'+m.spots.length+' 地標</b></div>'+
 '<div id="expOutdoor" '+(S.room?'hidden':'')+'><div class="exp-mapstage" id="expStage"><canvas id="expTerrain" width="960" height="520" aria-label="可自由行走的2.5D探索區域" tabindex="0"></canvas><canvas id="expMini" width="160" height="106" aria-label="區域小地圖"></canvas><div id="expCue" class="exp-cue" role="status">點地面行走，或者使用方向控制</div><div class="exp-zoom"><button onclick="ShanlanExploreUI.zoom(-1)" aria-label="縮小地圖">−</button><button onclick="ShanlanExploreUI.zoom(1)" aria-label="放大地圖">＋</button></div></div>'+
 '<div class="exp-ctrl"><div class="exp-dpad" aria-label="移動控制"><button data-dir="up" aria-label="向上走">▲</button><button data-dir="left" aria-label="向左走">◀</button><button data-dir="down" aria-label="向下走">▼</button><button data-dir="right" aria-label="向右走">▶</button></div><button id="expInteract" class="exp-interact" disabled onclick="ShanlanExploreUI.interact()">靠近地標</button></div>'+
 '<div id="expNote" class="exp-note" role="status">'+esc(S.note||"深色植被、岩石與水域不可通行；沿小徑或木橋移動。")+'</div><div class="exp-landmarks">'+buttons+'</div></div>'+
 '<div id="expRoom" '+(!S.room?'hidden':'')+'></div>'+
 '<details class="exp-book"><summary>山海地標手帳 '+E.count(s)+' / '+E.total+' · 室內 '+E.roomCount(s)+' / 35</summary><div>'+E.ids.map(id=>{const mm=E.map(id),row=s.found[id]||[],n=CAMPS.find(x=>x.id===id)?.name||HUB_INFO[id]?.[1]||id;return '<article><strong>'+esc(n)+'</strong><span>'+row.length+'/'+mm.spots.length+'</span><small>'+esc(mm.spots.filter(p=>row.includes(p.id)).map(p=>p.name).join("・")||"尚未探索")+'</small></article>';}).join("")+'</div></details>';
}
function mount(){if(!S.visible||!S.map)return;if(S.room){renderRoom();return;}const canvas=el("expTerrain");if(!canvas?.getContext)return;const rect=canvas.getBoundingClientRect();if(rect.width>0&&rect.height>0){canvas.width=Math.min(960,Math.max(440,Math.round(rect.width*1.5)));canvas.height=Math.round(canvas.width*rect.height/rect.width);}canvas.addEventListener("pointerdown",e=>{if(e.button!=null&&e.button!==0)return;const r=canvas.getBoundingClientRect(),v=cam(canvas);const x=(e.clientX-r.left)*canvas.width/r.width,y=(e.clientY-r.top)*canvas.height/r.height;travelTo({x:(x-v.ox)/v.scale/TILE,y:(y-v.oy)/v.scale/(TILE*FLAT)});e.preventDefault();});
 document.querySelectorAll?.(".exp-dpad button").forEach(b=>{const dir=b.dataset.dir;const start=e=>{e.preventDefault();S.hold=dir;S.trail=[];stepDirection(dir);b.setPointerCapture?.(e.pointerId);loop();};b.addEventListener("pointerdown",start);for(const evt of ["pointerup","pointercancel","lostpointercapture"])b.addEventListener(evt,()=>{S.hold=null;});b.addEventListener("click",e=>{if(e.detail===0)stepDirection(dir);});});
 spriteImage("base-atlas.webp");spriteImage("traveler-atlas.webp");spriteImage("interiors.webp");S.dirty=true;draw();updateCue();loop();
}
function cam(c){const scale=S.zoom*(c.height/520),ww=(W-1)*TILE*scale,hh=(H-1)*TILE*FLAT*scale;const px=S.pos.x*TILE*scale,py=S.pos.y*TILE*FLAT*scale;return {scale,ox:CLAMP(c.width*.5-px,Math.min(0,c.width-ww-TILE*scale),0),oy:CLAMP(c.height*.54-py,Math.min(0,c.height-hh-TILE*FLAT*scale),0)};}
const hash=(x,y,k=0)=>((Math.imul(x+11,374761393)^Math.imul(y+23,668265263)^k)>>>0)%1000/1000;
function ellipse(ctx,x,y,rx,ry,color){ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();}
function terrain(){if(S.terrain)return S.terrain;const m=S.map,b=BIOMES[m.biome],c=document.createElement?.("canvas");if(!c?.getContext)return null;c.width=W*TILE;c.height=Math.ceil(H*TILE*FLAT);const g=c.getContext("2d");if(!g)return null;
 g.fillStyle=b.grass;g.fillRect(0,0,c.width,c.height);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const t=m.tiles[key(x,y)],xx=x*TILE,yy=y*TILE*FLAT,r=hash(x,y,seed(m.id));
  g.save();g.translate(xx,yy);g.fillStyle=t==="water"?b.water:t==="edge"?b.dark:t==="path"||t==="clearing"?b.trail:t==="bridge"?"#ac8864":t==="rock"?"#8d9181":t==="brush"?b.dark:r>.55?b.light:b.grass;g.globalAlpha=t==="grass"?.48:1;g.fillRect(-TILE/2,-TILE*FLAT/2,TILE+.5,TILE*FLAT+.5);g.globalAlpha=1;
  if(t==="bridge"){g.fillStyle="#71593f";for(let i=-25;i<32;i+=10)g.fillRect(i,-TILE*FLAT/2,1.8,TILE*FLAT);g.fillStyle="#dbc29b";g.fillRect(-32,-22,64,3);g.fillRect(-32,19,64,3);}
  else if(t==="water"){for(let j=0;j<3;j++){g.strokeStyle="#d6ede448";g.lineWidth=1.3;g.beginPath();const a=hash(x+j,y)*35-18;g.moveTo(a,j*8-12);g.lineTo(a+18,j*8-11);g.stroke();}}
  else{for(let i=0;i<14;i++){const px=hash(x+i*3,y+i,67)*64-32,py=hash(x+i,y+i*7,99)*44-22;g.fillStyle=hash(x+i,y,5)>.5?"#20352821":"#f8eac528";g.fillRect(px,py,2+hash(x,i+y)*4,1.2);}}
  if(t==="clearing"){ellipse(g,0,0,26,15,"#e8d6a324");}
  g.restore();
 }
 S.terrain=c;return c;
}
function tree(g,x,y,t,b,i){const v=.75+hash(x|0,y|0,i)*.45;if(t==="rock"){ellipse(g,x+3,y,25*v,13*v,"#24372b42");g.fillStyle="#78847a";g.beginPath();g.moveTo(x-25*v,y);g.lineTo(x-19*v,y-23*v);g.lineTo(x+2*v,y-37*v);g.lineTo(x+23*v,y-17*v);g.lineTo(x+27*v,y);g.closePath();g.fill();g.fillStyle="#b4b9a2";g.beginPath();g.moveTo(x-19*v,y-23*v);g.lineTo(x+2*v,y-37*v);g.lineTo(x+10*v,y-12*v);g.closePath();g.fill();return;}
 ellipse(g,x+9,y+2,29*v,12*v,"#24392d55");
 if(b.trees==="bamboo"){for(let j=-2;j<=2;j++){g.strokeStyle=j%2?"#719b54":"#547c43";g.lineWidth=3*v;g.beginPath();g.moveTo(x+j*7,y);g.lineTo(x+j*9+4,y-68*v);g.stroke();for(let k=1;k<=3;k++)ellipse(g,x+j*8+(k%2?8:-8),y-k*18*v,10*v,3*v,"#749c56");}return;}
 if(b.trees==="palm"){g.strokeStyle="#94764f";g.lineWidth=5*v;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x-8,y-35*v,x-2,y-67*v);g.stroke();for(let j=0;j<6;j++){const a=j*Math.PI/3;g.strokeStyle=j%2?"#4d8052":"#729b5e";g.lineWidth=7;g.beginPath();g.moveTo(x-2,y-67*v);g.quadraticCurveTo(x+Math.cos(a)*26*v,y-75*v+Math.sin(a)*15*v,x+Math.cos(a)*35*v,y-63*v+Math.sin(a)*22*v);g.stroke();}return;}
 g.fillStyle="#6c5846";g.fillRect(x-3*v,y-35*v,6*v,36*v);
 if(b.trees==="pine"){for(let j=0;j<3;j++){const yy=y-(24+j*19)*v,rr=(28-j*5)*v;g.fillStyle=["#395e48","#4e7753","#669165"][j];g.beginPath();g.moveTo(x,yy-31*v);g.lineTo(x+rr,yy+9*v);g.lineTo(x-rr,yy+9*v);g.closePath();g.fill();}}
 else{for(let j=0;j<4;j++)ellipse(g,x+[-11,12,-4,3][j]*v,y-[36,40,59,29][j]*v,(23-j*1.8)*v,23*v,["#355e47","#416f4d","#729662","#578359"][j]);}
}
function drawProp(g,p){const x=p.x*TILE,y=p.y*TILE*FLAT,im=S.assets["base-atlas.webp"];ellipse(g,x+8,y-3,43,16,"#2237293d");if(ready(im)){const col=p.sprite%4,row=Math.floor(p.sprite/4),cw=im.naturalWidth/4,ch=im.naturalHeight/3;g.drawImage(im,col*cw,row*ch,cw,ch,x-61,y-112,122,122);}else{g.fillStyle="#785e42";g.fillRect(x-20,y-43,40,43);}
 const found=S.world?.explore?.found?.[S.location]?.includes(p.id);ellipse(g,x,y+6,11,6,found?"#37785b":"#eccb79");g.fillStyle=found?"#fff5e0":"#4b432e";g.font="bold 12px sans-serif";g.textAlign="center";g.fillText(found?"✓":"·",x,y+10);
}
function drawPlayer(g){const x=S.pos.x*TILE,y=S.pos.y*TILE*FLAT,im=S.assets["traveler-atlas.webp"],moving=S.trail.length>0;ellipse(g,x,y,12,5,"#1d302c66");if(ready(im)){const cw=im.naturalWidth/5,ch=im.naturalHeight/4,col=[0,1,2,3,4][S.dir]||0,row=moving?1+Math.floor(S.frame/10)%2:0;g.save();g.translate(x,y);if(S.flip)g.scale(-1,1);g.drawImage(im,col*cw,row*ch,cw,ch,-27,-75,54,75);g.restore();}else{ellipse(g,x,y-16,10,18,"#544936");}}
function draw(){
 if(!S.visible||S.room)return;const c=el("expTerrain");if(!c?.getContext||!S.pos)return;const g=c.getContext("2d");if(!g)return;const b=BIOMES[S.map.biome],v=cam(c),bg=terrain();g.clearRect(0,0,c.width,c.height);g.fillStyle=b.dark;g.fillRect(0,0,c.width,c.height);
 g.save();g.translate(v.ox,v.oy);g.scale(v.scale,v.scale);if(bg)g.drawImage(bg,0,0);else {g.fillStyle=b.grass;g.fillRect(0,0,W*TILE,H*TILE*FLAT);}
 // Terrain has already been painted. Render depth sorted sprites to allow foreground occlusion.
 const objects=[];for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const t=S.map.tiles[key(x,y)];if(t==="brush"||t==="rock")objects.push({y,render:()=>tree(g,x*TILE,y*TILE*FLAT,t,b,seed(S.location)%19)});}
 for(const p of S.map.spots)objects.push({y:p.y-.20,render:()=>drawProp(g,p)});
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
 g.fillStyle="#fae6a4";for(const p of S.map.spots)g.fillRect(p.x*sx,p.y*sy,4,4);g.strokeStyle="#fff";g.lineWidth=1;g.strokeRect((-v.ox/v.scale/TILE)*sx,(-v.oy/v.scale/TILE/FLAT)*sy,(c.width/v.scale/TILE)*sx,(c.height/v.scale/TILE/FLAT)*sy);ellipse(g,S.pos.x*sx,S.pos.y*sy,3.8,3.8,"#e98944");
}
function updateCue(){if(!S.pos||!S.map)return;S.near=S.map.spots.find(p=>Math.hypot(p.x-S.pos.x,p.y-S.pos.y)<=1.05)||null;const cue=el("expCue"),btn=el("expInteract");if(cue)cue.textContent=S.trail.length?"行走中…":S.near?"已靠近 "+S.near.name:"點地面行走 · 沿小徑探索";if(btn){btn.disabled=!S.near||S.trail.length>0;btn.textContent=S.near?(S.near.room?"進入「":"收錄「")+S.near.name+"」":"靠近地標";}}
function travelTo(p){if(!S.visible||S.room)return;const to=E.nearest(S.map,p.x,p.y),path=E.route(S.map,S.pos,to);if(path.length){S.trail=path;while(S.trail.length&&Math.hypot(S.pos.x-S.trail[0].x,S.pos.y-S.trail[0].y)<.04)S.trail.shift();S.target=to;S.dirty=true;updateCue();loop();}else{S.note="地形阻擋，請選擇相連小徑。";note();}}
function stepDirection(dir){if(S.room){roomStep(dir);return;}if(!S.map||S.trail.length)return;const d={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[dir];if(!d)return;const x=Math.round(S.pos.x)+d[0],y=Math.round(S.pos.y)+d[1];if(!E.walkable(S.map,x,y)){S.note="地形阻擋";note();return;}S.trail=[xy(x,y)];updateCue();loop();}
function note(){const n=el("expNote");if(n)n.textContent=S.note;}
function frame(t){S.raf=0;if(!S.visible||S.room)return;const dt=S.last?Math.min(.06,(t-S.last)/1000):.016;S.last=t;S.frame++;
 if(S.trail.length){const p=S.trail[0],dx=p.x-S.pos.x,dy=p.y-S.pos.y,d=Math.hypot(dx,dy),step=dt*5.8;S.dir=Math.abs(dx)>Math.abs(dy)?2:dy<0?4:0;S.flip=dx<0;
 if(d<=step||d<.001){S.pos={...p};S.trail.shift();if(!S.trail.length){updateCue();if(S.hold||S.keys.size)stepDirection(S.hold||[...S.keys].at(-1));else checkpoint();}}
 else{S.pos.x+=dx/d*step;S.pos.y+=dy/d*step;}
 }else if(S.hold||S.keys.size)stepDirection(S.hold||[...S.keys].at(-1));
 draw();if(S.trail.length||S.hold||S.keys.size)loop();else S.last=0;
}
function loop(){if(S.visible&&!S.room&&!S.raf&&typeof requestAnimationFrame==="function"&&(S.trail.length||S.hold||S.keys.size))S.raf=requestAnimationFrame(frame);}
function checkpoint(){if(!S.visible||!S.pos||!S.callbacks)return;const p=E.nearest(S.map,S.pos.x,S.pos.y),k=p.x+","+p.y;if(k===S.savedKey)return;const r=S.callbacks.position(p);if(r?.ok){S.savedKey=k;S.world=r.state;}}
function stop(){if(S.raf&&typeof cancelAnimationFrame==="function")cancelAnimationFrame(S.raf);S.raf=0;S.last=0;S.trail=[];S.hold=null;S.keys.clear();}
function focus(id){if(S.room)return;const p=S.map?.spots.find(p=>p.id===id);if(p)travelTo(p);}
function interact(){if(!S.near||S.trail.length||S.room||!S.visible)return;const p=S.near,r=S.callbacks.discover(p.id,{...S.pos},!!p.room);if(!r?.ok){S.note=r?.reason||"請先走近";note();return;}S.world=r.state;S.note=r.msg+(p.text?" · "+p.text:"");if(p.room){stop();S.room=p.room;S.rpos={x:.5,y:.90};}S.callbacks.redraw();}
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
function leave(){if(S.visible&&!S.room)checkpoint();stop();S.visible=false;}
function reset(){stop();S.visible=false;S.location=null;S.map=null;S.room=null;S.terrain=null;S.pos=null;S.note="";S.savedKey="";}
if(document.addEventListener){document.addEventListener("keydown",e=>{if(!S.visible||["INPUT","SELECT","TEXTAREA","BUTTON"].includes(e.target?.tagName))return;const k={ArrowUp:"up",w:"up",ArrowDown:"down",s:"down",ArrowLeft:"left",a:"left",ArrowRight:"right",d:"right"}[e.key];if(k){e.preventDefault();if(S.room){roomStep(k);return;}if(!S.keys.has(k)){S.keys.add(k);S.trail=[];stepDirection(k);loop();}}else if(e.key==="Enter"&&!S.room){e.preventDefault();interact();}});document.addEventListener("keyup",e=>{const k={ArrowUp:"up",w:"up",ArrowDown:"down",s:"down",ArrowLeft:"left",a:"left",ArrowRight:"right",d:"right"}[e.key];if(k)S.keys.delete(k);});document.addEventListener("visibilitychange",()=>{if(document.hidden&&S.visible){checkpoint();stop();}});}
if(root.addEventListener)root.addEventListener("blur",()=>{if(S.visible){S.keys.clear();S.hold=null;}});
root.ShanlanExploreUI={panel,mount,leave,reset,focus,interact,zoom,roomMove,roomCounter,roomService,roomGear,exitRoom,debug:()=>({pos:S.pos&&{...S.pos},near:S.near?.id||null,room:S.room,visible:S.visible,path:S.trail.length})};
})(typeof window!=="undefined"?window:globalThis);
