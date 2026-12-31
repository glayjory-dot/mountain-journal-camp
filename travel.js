(function(root){
"use strict";
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n)),num=(n,min,max,d=min)=>Number.isFinite(n)?clamp(Math.floor(n),min,max):d;
const HUBS=[
 {id:"hub_north",name:"北境茶山小鎮",region:"北部",art:"town-north.webp",x:62,y:13},
 {id:"hub_central",name:"中境山線鐵道鎮",region:"中部",art:"town-central.webp",x:47,y:44},
 {id:"hub_south",name:"南境港灣小鎮",region:"南部",art:"town-south.webp",x:40,y:79},
 {id:"hub_east",name:"東境山海驛站",region:"東部",art:"town-east.webp",x:72,y:49},
 {id:"hub_island",name:"離島船運驛站",region:"離島",art:"coast-view.webp",x:18,y:64}
];
const MODES={transit:{name:"大眾運輸",max:8,acc:6,fee:12,energy:3},moto:{name:"機車",max:11,acc:6,fee:8,energy:7,sprite:8},car:{name:"汽車",max:10,acc:5,fee:15,energy:5,sprite:9},camper:{name:"露營車",max:8,acc:3,fee:20,energy:4,sprite:10},ferry:{name:"渡輪",max:7,acc:4,fee:18,energy:4}};
const POINTS=[{id:"market",name:"地方補給店",x:19,y:67},{id:"inn",name:"旅人休息站",x:41,y:69},{id:"station",name:"交通轉乘站",x:74,y:66},{id:"board",name:"小鎮旅人手帳",x:88,y:82}];
const CAMP_POS={camp_pinglin:[73,17],camp_shimen:[63,5],camp_lala:[63,24],camp_hsinchu:[48,24],camp_taian:[43,34],camp_ershui:[31,49],camp_sunmoon:[49,53],camp_qingjing:[59,43],camp_hehuanshan:[65,37],camp_alishan:[44,63],camp_namaxia:[40,70],camp_kenting:[40,94],camp_yilan:[77,23],camp_taroko:[80,44],camp_ruisui:[70,64],camp_chihpen:[56,82],camp_penghu:[13,49],camp_liuqiu:[22,85],camp_green:[84,81],camp_lanyu:[84,94]};
const NPC=/^camp_[a-z]+$/;
function make(camps){
 const garageEngine=typeof module!=="undefined"&&module.exports?require("./garage.js"):root.ShanlanGarage;
 const exploreEngine=typeof module!=="undefined"&&module.exports?require("./explore.js").make(camps):root.ShanlanExploreEngine;
 const wildEngine=typeof module!=="undefined"&&module.exports?require("./wild.js").make(exploreEngine):root.ShanlanWildEngine;
 const stayEngine=typeof module!=="undefined"&&module.exports?require("./stay.js").make(camps):root.ShanlanStayEngine;
 const nodes=[...HUBS.map(h=>({...h,kind:"hub"})),...camps.map(c=>({...c,kind:"camp",x:(CAMP_POS[c.id]||[50,50])[0],y:(CAMP_POS[c.id]||[50,50])[1]}))],by=Object.assign(Object.create(null),Object.fromEntries(nodes.map(n=>[n.id,n])));
 const edges=[],add=(a,b,kind,len)=>edges.push({id:[a,b].sort().join("~"),a,b,kind,len});
 for(const [a,b,k,len] of [["hub_north","hub_central","road",112],["hub_central","hub_south","road",110],["hub_south","hub_east","road",126],["hub_east","hub_north","road",120],["hub_central","hub_east","mountain",138],["hub_south","hub_island","ferry",105],["hub_east","hub_island","ferry",112]])add(a,b,k,len);
 for(const c of camps){const h=HUBS.find(h=>h.region===c.region);if(h)add(h.id,c.id,c.region==="離島"?"ferry":c.highAlt?"mountain":"road",c.highAlt?90:64+(c.id.length%4)*6);}
 const edgeBy=Object.assign(Object.create(null),Object.fromEntries(edges.map(e=>[e.id,e]))),adj=id=>edges.filter(e=>e.a===id||e.b===id).map(e=>({edge:e,to:e.a===id?e.b:e.a}));
 const edge=(a,b)=>edgeBy[[a,b].sort().join("~")];
 function path(a,b){if(!by[a]||!by[b])return null;const q=[[a]],seen=new Set([a]);while(q.length){const p=q.shift(),x=p.at(-1);if(x===b)return p;for(const n of adj(x)){if(!seen.has(n.to)){seen.add(n.to);q.push([...p,n.to]);}}}return null;}
 const fresh=()=>({schema:1,location:"hub_north",minutes:480,supplies:2,visited:["hub_north"],checked:[],records:{},companions:[],journal:[],active:null,stay:stayEngine?.fresh()||null,explore:exploreEngine?.fresh()||null,roadViews:[],work:exploreEngine.workFresh(),wild:wildEngine.fresh(),garage:garageEngine.fresh()});
 const validComp=x=>typeof x==="string"&&NPC.test(x)&&by[x]?.kind==="camp";
 const modes=e=>e.kind==="ferry"?["ferry"]:["transit","moto","car","camper"];
 const unique=(v,allowed,limit)=>[...new Set((Array.isArray(v)?v:[]).filter(allowed))].slice(0,limit);
 const recordKey=(e,mode)=>e.id+"|"+mode;
 function normalize(x){
  const s=fresh();if(!x||x.schema!==1)return s;
  if(by[x.location])s.location=x.location;s.minutes=num(x.minutes,0,10000000,480);s.supplies=num(x.supplies,0,8,2);
  s.visited=unique(x.visited,k=>typeof k==="string"&&!!by[k],nodes.length);if(!s.visited.includes(s.location))s.visited.push(s.location);
  s.checked=unique(x.checked,k=>typeof k==="string"&&k.includes("|")&&HUBS.some(h=>POINTS.some(p=>k===h.id+"|"+p.id)),20);
  s.companions=unique(x.companions,validComp,2);
  const records=x.records&&typeof x.records==="object"?x.records:{};
  for(const e of edges)for(const m of modes(e)){const r=records[recordKey(e,m)];if(r&&typeof r==="object")s.records[recordKey(e,m)]={best:num(r.best,0,100),count:num(r.count,1,99999,1)};}
  for(const r of (Array.isArray(x.journal)?x.journal:[]).slice(0,60)){if(!r||!by[r.from]||!by[r.to]||!edge(r.from,r.to)||!modes(edge(r.from,r.to)).includes(r.mode))continue;s.journal.push({from:r.from,to:r.to,mode:r.mode,score:num(r.score,0,100),minute:num(r.minute,0,10000000),buddies:unique(r.buddies,validComp,2)});}
  const a=x.active,e=a&&edge(s.location,a.to);
  if(e&&a.from===s.location&&e.id===a.edge&&modes(e).includes(a.mode)&&Number.isFinite(a.dist)&&a.dist>=0&&a.dist<e.len){
   const gateCount=gates(e).filter(g=>g.at<=a.dist).length;
   s.active={from:s.location,to:a.to,edge:e.id,mode:a.mode,dist:clamp(a.dist,0,e.len-.001),speed:0,lane:num(a.lane,0,2,1),targetLane:num(a.targetLane,0,2,1),x:Number.isFinite(a.x)?clamp(a.x,0,2):1,cruise:false,cautious:false,score:num(a.score,0,100,100),gate:gateCount,buddies:unique(a.buddies,validComp,2),rest:a.rest===true,weather:["clear","rain","fog"].includes(a.weather)?a.weather:"clear"};
  }
  s.garage=garageEngine.normalize(x.garage);if(s.active?.mode==="moto")s.active.ride=garageEngine.normalizeRide(a.ride);
  s.roadViews=unique(x.roadViews,k=>typeof k==="string"&&!!edgeBy[k],edges.length);s.explore=exploreEngine?.normalize(x.explore)||null;
  s.work=exploreEngine.workNormalize(x.work,Math.floor(s.minutes/1440)+1,s.location);
  s.wild=wildEngine.normalize(x.wild,Math.floor(s.minutes/1440)+1,s.location,!!s.active);
  s.stay=stayEngine?.normalize(x.stay,s.location,!!s.active,s.minutes)||null;
  return s;
 }
 function climate(s,id=s.location){
  const day=Math.floor(s.minutes/1440)+1,minute=s.minutes%1440,hour=Math.floor(minute/60),season=Math.floor((day-1)/8)%4;
  const h=[...id].reduce((a,c)=>a+c.charCodeAt(0),0),w=(day*7+Math.floor(hour/4)*3+h+season*5)%10;
  const weather=w<2?"rain":w===2?"fog":"clear",time=hour<5||hour>=20?"night":hour<7?"dawn":hour>=17?"dusk":"day";
  return {day,hour,time,weather,season,clock:String(hour).padStart(2,"0")+":"+String(minute%60).padStart(2,"0")};
 }
 function quote(s,to,mode,owned,team){
  const e=edge(s.location,to);if(!e)return {ok:false,reason:"請選擇相鄰站點"};
  if(s.active)return {ok:false,reason:"行程尚未抵達"};
  if(s.stay?.active)return {ok:false,reason:"請先收帳撤營，再前往下一站"};
  if(!modes(e).includes(mode))return {ok:false,reason:"此路段僅支援對應交通方式"};
  if(!["transit","ferry","moto"].includes(mode)&&!owned.includes(mode))return {ok:false,reason:"請先在人生旅程中取得車輛"};
  const ride=mode==="moto"?garageEngine.quote(garageEngine.normalize(s.garage),s.supplies,e,climate(s,to),owned):null;
  if(ride&&!ride.ok)return ride;
  const buddies=s.companions.filter(x=>team.includes(x)).slice(0,2),m=MODES[mode],cost=m.fee+Math.ceil(e.len/6)+(ride?.fee||0),energy=Math.max(2,m.energy+Math.ceil(e.len/25)-buddies.length+(ride?.energy||0)),minutes=Math.round(e.len*(mode==="transit"?3:mode==="ferry"?3.5:2));
  return {ok:true,e,cost,energy,minutes,buddies,ride};
 }
 function start(s,to,mode,stats,owned,team){
  const q=quote(s,to,mode,owned,team);if(!q.ok)return q;
  if(stats.fund<q.cost||stats.energy<q.energy)return {ok:false,reason:"旅費或體力不足，先補給休息"};
  return {ok:true,state:{...s,garage:q.ride?garageEngine.rideStart(garageEngine.normalize(s.garage),q.ride):s.garage,active:{from:s.location,to,edge:q.e.id,mode,dist:0,speed:0,lane:1,targetLane:1,x:1,cruise:false,cautious:false,score:100,gate:0,buddies:q.buddies,rest:false,weather:climate(s,to).weather,ride:q.ride?garageEngine.normalizeRide(q.ride):null}},effect:{fund:-q.cost,energy:-q.energy}};
 }
 function gates(e){const seed=[...e.id].reduce((n,c)=>n+c.charCodeAt(0),0);return [0.28,.56,.84].map((f,i)=>({at:e.len*f,lane:(seed+i*2)%3,limit:e.kind==="mountain"?5.4:7.4,reason:e.kind==="mountain"?["山路彎道","山林交會區","最後彎道"][i]:["道路標線","行車緩行區","進站減速區"][i]}));}
 function control(a,cmd){if(!a)return a;const b={...a};if(cmd==="go"){b.cruise=true;b.cautious=false;}if(cmd==="slow"){b.cruise=true;b.cautious=true;}if(cmd==="brake")b.cruise=false;if(["moto","car","camper"].includes(a.mode)){if(cmd==="left")b.targetLane=Math.max(0,b.targetLane-1);if(cmd==="right")b.targetLane=Math.min(2,b.targetLane+1);}if(cmd==="rest"&&["transit","ferry"].includes(a.mode))b.rest=true;return b;}
 function tick(a,dt){
  if(!a)return null;const e=edgeBy[a.edge];if(!e)return null;
  dt=clamp(dt,0,.15);const b={...a},m=MODES[b.mode],auto=["transit","ferry"].includes(b.mode),wet=b.weather==="rain"?.8:b.weather==="fog"?.9:1;
  const burden=b.mode==="moto"&&b.ride?Math.min(.16,b.ride.weight/b.ride.cap*.16):0;
  const top=(b.cautious?(e.kind==="mountain"?4.8:6.4):m.max*(1-burden))*wet;b.speed=b.cruise?b.speed>top?Math.max(top,b.speed-m.acc*1.6*dt):Math.min(top,b.speed+m.acc*dt):Math.max(0,b.speed-m.acc*1.6*dt);b.x+=clamp(b.targetLane-b.x,-2.4*dt,2.4*dt);b.lane=Math.round(b.x);b.dist=Math.min(e.len,b.dist+b.speed*dt);
  const gs=gates(e);
  while(b.gate<gs.length&&b.dist>=gs[b.gate].at){const g=gs[b.gate];if(!auto&&(Math.abs(b.x-g.lane)>.48||b.speed>g.limit*wet+.25)){b.score=Math.max(0,b.score-20);b.speed*=.55;}b.gate++;}
  return b;
 }
 function finish(s,a){const e=edgeBy[a?.edge];if(!e||s.active?.edge!==a.edge||a.dist<e.len)return {ok:false,reason:"尚未抵達"};
  const key=recordKey(e,a.mode),old=s.records[key],minutes=Math.round(e.len*(a.mode==="transit"?3:a.mode==="ferry"?3.5:2));
  const now=Math.min(10000000,s.minutes+minutes),record={from:a.from,to:a.to,mode:a.mode,score:a.score,minute:now,buddies:a.buddies};
  const recordedRide=s.active.ride||null;
  return {ok:true,state:{...s,garage:garageEngine.advance(garageEngine.normalize(s.garage),{...a,ride:recordedRide},e),location:a.to,minutes:now,active:null,visited:unique([...s.visited,a.to],x=>!!by[x],nodes.length),records:{...s.records,[key]:{count:Math.min(99999,(old?.count||0)+1),best:Math.max(old?.best||0,a.score)}},journal:[record,...s.journal].slice(0,60)},effect:{energy:a.rest?2:0,mood:(a.score>=80?4:1)+(a.score>=80?(recordedRide?.mood||0):0)}};
 }
 function cancel(s){if(!s.active)return{ok:false,reason:"尚無行程"};const a=s.active,e=edgeBy[a.edge];return{ok:true,state:{...s,active:null,minutes:Math.min(10000000,s.minutes+Math.max(10,Math.round(a.dist/Math.max(1,e.len)*90)))},effect:{}};}
 function service(s,cmd,stats,team=[]){
  if(s.active)return{ok:false,reason:"抵達後才能補給"};
  if(s.stay?.active&&!cmd.startsWith("buddy:"))return{ok:false,reason:"露營住宿中，請在營位生活頁操作"};
  const hub=by[s.location].kind==="hub";let next={...s},effect={};
  if(cmd==="buy"){if(!hub||s.supplies>=8||stats.fund<16)return{ok:false,reason:"需在城鎮、旅費足夠且補給未滿"};next.supplies++;effect.fund=-16;next.minutes+=10;}
  else if(cmd==="eat"){if(s.supplies<1||stats.energy>=100)return{ok:false,reason:"目前不需用餐或補給不足"};next.supplies--;effect.energy=15;effect.mood=2;next.minutes+=20;}
  else if(cmd==="inn"){if(!hub||stats.fund<28)return{ok:false,reason:"旅人休息站需要28元"};effect={fund:-28,energy:40,mood:5};next.minutes+=360;}
  else if(cmd==="rest"){effect.energy=20;next.minutes+=180;}
  else if(cmd==="wait"){next.minutes+=180;}
  else if(cmd.startsWith("visit:")){const k=cmd.slice(6);if(!hub||!POINTS.some(p=>p.id===k))return{ok:false,reason:"沒有此據點"};const id=s.location+"|"+k;if(!next.checked.includes(id))next.checked=[...next.checked,id];}
  else if(cmd.startsWith("buddy:")){const id=cmd.slice(6);if(!validComp(id)||!team.includes(id))return{ok:false,reason:"請先在基地招募露友"};if(next.companions.includes(id))next.companions=next.companions.filter(x=>x!==id);else if(next.companions.length<2)next.companions=[...next.companions,id];else return{ok:false,reason:"最多兩位同行露友"};}
  else return{ok:false,reason:"無效操作"};
  next.minutes=Math.min(10000000,next.minutes);return{ok:true,state:next,effect};
 }
 function scenic(s,a){
  const e=edgeBy[a?.edge],self=a&&!["transit","ferry"].includes(a.mode);if(!e||s.active?.edge!==a.edge||s.active?.mode!==a.mode||a.from!==s.location||a.to!==s.active.to)return{ok:false,reason:"尚未出發"};
  if(s.roadViews.includes(e.id))return{ok:false,reason:"此路段景觀已收錄"};
  if(!Number.isFinite(a.dist)||Math.abs(a.dist-e.len*.5)>e.len*.095)return{ok:false,reason:"請接近中段景觀休憩點"};
  if(self&&(a.speed>.4||a.cruise))return{ok:false,reason:"請先煞車停妥，再拍照"};
  return {ok:true,state:{...s,active:{...a},roadViews:[...s.roadViews,e.id]},effect:{mood:3}};
 }
 function stamps(s){return edges.filter(e=>modes(e).some(m=>(s.records[recordKey(e,m)]?.best||0)>=80)).length;}
 return {nodes,by,edges,edgeBy,modes,adj,edge,path,fresh,normalize,climate,quote,start,gates,control,tick,finish,cancel,service,scenic,stamps,recordKey,garage:garageEngine};
}
root.ShanlanWorldFactory=make;
if(typeof module!=="undefined"&&module.exports){module.exports={make,HUBS,MODES,POINTS};return;}
const E=make(CAMPS);root.ShanlanWorldEngine=E;
const $=id=>document.getElementById(id),bridge=()=>root.Phase2Preview,view=()=>bridge().view(),state=()=>E.normalize(bridge().worldRead()),team=()=>root.ShanlanBaseUI?.exportState()?.team||[],ec=root.ShanlanEcologyEngine.DATA;
let S=state(),trip=S.active?{...S.active}:null,mode="transit",destination=null,pane=S.stay?.active?"stay":"local",message="",lastSave=0,lastFrame=0,raf=0,visible=false,mapOpen=false,point="",avatar=[50,83],anim=0,lastLocation=S.location;
const escape=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const name=id=>E.by[id]?.name||"",npc=id=>ec[id]?.[0]||"露友";
const button=(label,cmd,disabled=false,cls="")=>'<button class="'+cls+'" '+(disabled?"disabled ":"")+'onclick="ShanlanWorldUI.act('+escape(JSON.stringify(cmd))+')">'+escape(label)+'</button>';
const seasons=["春","夏","秋","冬"],times={dawn:"清晨",day:"白天",dusk:"黃昏",night:"夜晚"},weatherNames={clear:"晴朗",rain:"下雨",fog:"山霧"};
function commit(next,effect={}){
 const result=bridge().worldCommit(next,effect);
 if(!result.ok){message=result.reason;return false;}
 S=E.normalize(next);return true;
}
function result(r,okMsg){if(!r.ok){message=r.reason;render();return false;}if(!commit(r.state,r.effect)){render();return false;}message=okMsg;render();return true;}
function stats(){const v=view(),c=E.climate(S);return '<div class="journey-health"><div><small>旅行基金</small><strong>$'+v.life.stats.fund+'</strong></div><div><small>體力</small><strong>'+v.life.stats.energy+'</strong></div><div><small>補給</small><strong>'+S.supplies+'/8</strong></div><div><small>道路認證</small><strong>'+E.stamps(S)+'/'+E.edges.length+'</strong></div></div><div class="journey-clock">'+seasons[c.season]+'季 · 第 '+c.day+' 日　'+c.clock+' · '+times[c.time]+' · '+weatherNames[c.weather]+'</div>';}
function backdrop(n){if(n.kind==="hub")return n.art;return n.region==="離島"||["camp_shimen","camp_kenting"].includes(n.id)?"sea.webp":n.region==="東部"?"east.webp":n.highAlt?"alpine.webp":n.region==="南部"?"south.webp":"camp.webp";}
function meet(){return S.companions.filter(x=>team().includes(x));}
function head(){return '<div class="journey-header"><div><small>自由旅行 · 台灣山海</small><h2>'+escape(trip?name(trip.from)+" → "+name(trip.to):name(S.location))+'</h2></div><span class="journey-tag">'+S.visited.length+' / '+E.nodes.length+' 站</span></div>'+stats();}
const G=E.garage;
function garagePanel(){
 const g=S.garage,p=G.load(g,S.supplies),owned=view().life.owned.includes("moto"),fund=view().life.stats.fund,rt=g.tour&&G.TOUR[g.tour.id],fuelCost=Math.max(3,Math.ceil((100-g.fuel)*.6)),serviceCost=Math.max(5,Math.ceil((100-g.condition)*1.1)),btn=(label,cmd,dis=false,cls="")=>button(label,"garage:"+cmd,dis,cls);
 return '<section class="moto-garage"><div class="moto-garage-head"><div><small>機旅車庫 · 裝備與長途旅行</small><h3>我的露營機車</h3><p>'+(owned?"已持有自用機車":g.rental?"逐段租車模式 · 已開啟":"尚未持有機車 · 可先租用試玩")+'</p></div><div class="moto-art paint'+g.paint+'" aria-label="機車造型"></div></div>'+
 '<div class="moto-stats"><div><small>遊戲油量</small><strong>'+g.fuel+'%</strong><progress max="100" value="'+g.fuel+'"></progress></div><div><small>車況</small><strong>'+g.condition+'%</strong><progress max="100" value="'+g.condition+'"></progress></div><div><small>行李載重</small><strong class="'+(p.over?"over":"")+'">'+p.weight+' / '+p.cap+'</strong><progress max="'+p.cap+'" value="'+p.weight+'"></progress></div></div><div class="moto-actions">'+btn(g.rental?"關閉逐段租車":"開啟租車 $35／段","rental",owned,g.rental?"selected":"")+btn("補滿油量 $"+fuelCost,"fuel",!owned||g.fuel===100||fund<fuelCost)+btn("車況保養 $"+serviceCost,"service",!owned||g.condition===100||fund<serviceCost)+'</div><p class="journey-muted">'+(owned?"自用機車出發時扣油量與車況，所有遊戲站點皆可保養補充。":"租車每段另付$35，不扣自有機車油量與車況；自用車需在人生旅程取得。")+' 機旅配裝獨立於既有露營道具，影響旅途而非營位布置。行李載重、油量及路況均為虛構遊戲機制。</p>'+
 '<div class="moto-rack"><div><strong>'+G.RACKS[g.rack].name+'</strong><small>載重上限 '+p.cap+'，補給每份0.65重量</small></div>'+btn(g.rack<2?"升級置物 $"+G.RACKS[g.rack+1].price:"置物已滿級","rack",g.rack>=2||fund<G.RACKS[g.rack+1]?.price)+'</div><h3>露營行李配裝 <small>'+g.packed.length+'/16 件</small></h3><div class="moto-pack">'+G.ITEMS.map(i=>{const has=g.owned.includes(i.id),on=g.packed.includes(i.id);return '<article class="'+(on?"packed":"")+'"><div><strong>'+escape(i.name)+'</strong><small>'+i.weight.toFixed(1)+' 重量 · '+escape(i.desc)+'</small></div>'+btn(has?(on?"卸下":"裝載"):"$"+i.price+" 購買",has?"pack:"+i.id:"buy:"+i.id,!has&&fund<i.price,on?"selected":"")+'</article>'}).join("")+'</div>'+
 '<h3>車身造型</h3><div class="moto-paints">'+["青山通勤","奶油旅行","森林長途"].map((n,i)=>'<div><div class="moto-art paint'+i+'"></div>'+btn(n+(g.paint===i?" ✓":i> (g.done.length>=4?2:g.done.length>=1?1:0)?" 🔒":""),"paint:"+i,i>(g.done.length>=4?2:g.done.length>=1?1:0),i===g.paint?"selected":"")+'</div>').join("")+'</div><p class="journey-muted">完成1條與4條機旅路線，可解鎖旅行及長途造型。</p>'+
 '<h3>機旅路線收藏 '+g.done.length+'/8</h3><p class="journey-muted">依順序騎完每一段，安全分至少80；自由繞路不會扣除已完成段落。</p>'+(rt?'<div class="moto-tour-active"><b>'+escape(rt.name)+' · '+g.tour.step+'/'+(rt.route.length-1)+' 段</b><small>下一段：'+escape(name(rt.route[g.tour.step]))+' → '+escape(name(rt.route[g.tour.step+1]))+'</small>'+button(S.location===rt.route[g.tour.step]?"規劃下一段":"前往路線起點","garageNext",false,"primary")+btn("停止追蹤","drop")+'</div>':"")+'<div class="moto-tours">'+G.TOURS.map(t=>'<article><div><strong>'+escape(t.name)+(g.done.includes(t.id)?" ✓":"")+'</strong><small>'+(t.route.length-1)+' 段 · '+escape(name(t.route[0]))+'</small></div>'+btn(rt?.id===t.id?"追蹤中":g.done.includes(t.id)?"再次挑戰":"開始追蹤","tour:"+t.id,rt?.id===t.id)+'</article>').join("")+'</div><h3>機旅手帳</h3><div class="moto-records"><span>完成路段 <b>'+g.rides+'</b></span><span>安全通過 <b>'+g.safe+'</b></span><span>租用路段 <b>'+g.rented+'</b></span><span>旅程距離 <b>'+g.distance+'</b></span><span>輕裝 ≤8 <b>'+g.light+'</b></span><span>重裝 ≥18 <b>'+g.heavy+'</b></span><span>補油 <b>'+g.refills+'</b></span><span>保養 <b>'+g.services+'</b></span></div></section>';
}
function mapPanel(){const nextPath=destination?E.path(S.location,destination):null,to=nextPath?.[1],edge=to&&E.edge(S.location,to);
 if(edge&&!E.modes(edge).includes(mode))mode=edge.kind==="ferry"?"ferry":"transit";
 const q=edge?E.quote(S,to,mode,view().life.owned,team()):null;
 const lines=E.edges.map(e=>{const a=E.by[e.a],b=E.by[e.b],dx=b.x-a.x,dy=b.y-a.y;return '<i class="journey-link '+(e.kind==="ferry"?"ferry":"")+(nextPath?.some((p,i)=>i&&E.edge(nextPath[i-1],p)?.id===e.id)?" planned":"")+'" style="--x:'+a.x+'%;--y:'+a.y+'%;--len:'+Math.hypot(dx,dy)+'%;--angle:'+(Math.atan2(dy,dx)*180/Math.PI)+'deg"></i>';}).join("");
 const list=E.nodes.filter(n=>n.id!==S.location).map(n=>'<option value="'+n.id+'" '+(destination===n.id?"selected":"")+'>'+escape(n.name)+(S.visited.includes(n.id)?" ✓":"")+'</option>').join("");
 return '<div class="journey-map-card"><div class="journey-section-title"><h3>旅行路線</h3><small>虛構路網</small></div><div class="journey-map"><div class="map-land"></div><div class="journey-map-lines">'+lines+'</div>'+E.nodes.map(n=>'<button title="'+escape(n.name)+'" aria-label="'+escape(n.name)+'" class="journey-pin '+n.kind+(n.id===S.location?" here":"")+(n.id===destination?" dest":"")+(S.visited.includes(n.id)?" visited":"")+'" style="left:'+n.x+'%;top:'+n.y+'%" onclick="ShanlanWorldUI.plan(\''+n.id+'\')">'+(n.id===S.location?"●":n.kind==="hub"?"▣":"·")+'</button>').join("")+'</div><label class="journey-label">選擇目的地<select aria-label="旅行目的地" onchange="ShanlanWorldUI.plan(this.value)"><option value="">請選擇</option>'+list+'</select></label>'+(nextPath&&nextPath.length>1?'<div class="journey-route">'+nextPath.map((id,i)=>'<span class="'+(i===0?"current":"")+'">'+escape(name(id))+'</span>').join('<b>›</b>')+'</div><div class="journey-mode">'+E.modes(edge).map(m=>button(MODES[m].name+(edge.kind!=="ferry"&&m!=="transit"&&!view().life.owned.includes(m)?m==="moto"&&S.garage.rental?" · 租用":" 🔒":""),"mode:"+m,false,mode===m?"selected":"")).join("")+'</div><div class="journey-quote">'+(q?.ok?'<b>下一站 '+escape(name(to))+'</b><span>旅費 $'+q.cost+' · 體力 -'+q.energy+' · 遊戲時間 '+q.minutes+' 分鐘</span>'+(q.ride?'<small>機車行李 '+q.ride.weight+'/'+q.ride.cap+' · '+(q.ride.rented?'租車已含 $35':'油量 −'+q.ride.fuel+'% · 車況 −'+q.ride.wear+'%')+'</small>':''):escape(q?.reason||""))+'</div>'+button(edge.kind==="ferry"?"搭船出發":mode==="transit"?"搭車出發":mode==="moto"?"騎機車出發":"開始自駕","start",!q?.ok||view().life.stats.fund<q.cost||view().life.stats.energy<q.energy,"primary")+(mode==="moto"?button("檢查機旅配裝","pane:garage",false,"outline"):""):'<p class="journey-muted">點選地圖標記或下拉選單，規劃逐站旅程。</p>')+'</div>';
}
function localPanel(){
 const n=E.by[S.location],c=E.climate(S),hub=n.kind==="hub",names=meet();
 const people=names.map((id,i)=>'<div class="journey-buddy-sprite" style="left:'+(Math.max(6,avatar[0]-6*(i+1)))+'%;top:'+(Math.min(95,avatar[1]+2*(i+1)))+'%"><img src="./assets/traveler.webp" alt="'+escape(npc(id))+'"><small>'+escape(npc(id))+'</small></div>').join("");
 const scene='<div class="journey-town" id="journeyTown" data-time="'+c.time+'" data-season="'+c.season+'" data-weather="'+c.weather+'" style="background-image:url(./assets/'+backdrop(n)+')" onclick="ShanlanWorldUI.ground(event)"><div class="journey-light"></div>'+(hub?POINTS.map(p=>'<button class="journey-spot '+(point===p.id?"near":"")+'" style="left:'+p.x+'%;top:'+p.y+'%" onclick="event.stopPropagation();ShanlanWorldUI.walkTo(\''+p.id+'\')">'+escape(p.name)+(S.checked.includes(n.id+"|"+p.id)?" ✓":"")+'</button>').join(""):'')+'<div id="journeyAvatar" class="journey-avatar" style="left:'+avatar[0]+'%;top:'+avatar[1]+'%"><img src="./assets/traveler.webp" alt="玩家"></div>'+people+'<span class="journey-scene-title">'+escape(n.name)+'</span></div>';
 let actions="";
 if(hub){
  const p=POINTS.find(x=>x.id===point);
  actions='<div class="journey-local-note" role="status">'+(p?'已抵達 '+escape(p.name):"點選地面或據點，讓角色走過小鎮。")+'</div>';
  if(point==="market")actions+='<div class="journey-site-actions">'+button("購買旅行補給 $16","buy",S.supplies>=8||view().life.stats.fund<16)+button("前往原裝備工坊","gear")+'</div>';
  if(point==="inn")actions+='<div class="journey-site-actions">'+button("住宿休息 $28（體力+40）","inn",view().life.stats.fund<28)+button("原地歇息（體力+20）","rest")+'</div>';
  if(point==="station")actions+=button("規劃下一站","pane:route",false,"primary");
  if(point==="board")actions+='<div class="journey-local-note">小鎮印章 '+S.checked.filter(k=>k.startsWith(n.id+"|")).length+'/4。收錄全部據點，自由旅行紀錄更完整。</div>';
 }else actions='<div class="journey-site-actions">'+button(S.stay?.active?"返回住宿營位":"多日露營生活","pane:stay",false,"primary")+button("進入原有營地探索","camp")+(!S.stay?.active?button("營地休息（體力+20）","rest"):"")+'</div>';
 return scene+button("進入大型區域漫遊","pane:explore",false,"primary")+actions+(!S.stay?.active?'<div class="journey-site-actions">'+button("使用補給（體力+15）","eat",S.supplies===0||view().life.stats.energy>=100)+button("等待3小時","wait")+'</div>'+button("選擇下一站","pane:route",false,"primary"):"<p class=journey-muted>住宿中：請先撤營再出發。</p>");
}
function roadGallery(){
 return '<details class="exp-book"><summary>路途明信片 '+S.roadViews.length+' / '+E.edges.length+'</summary><div class="road-postcards">'+E.edges.map(e=>{const found=S.roadViews.includes(e.id),n=E.by[e.b];return '<article class="road-postcard '+(found?"collected":"locked")+'"><div class="road-card-art" '+(found?'style="background-image:url(./assets/'+backdrop(n)+')"':"")+'></div><strong>'+escape(name(e.a))+' ↔ '+escape(name(e.b))+'</strong><small>'+(found?"已收錄":e.kind==="ferry"?"搭船途中待收錄":"旅途中待收錄")+'</small></article>';}).join("")+'</div></details>';
}
function journalPanel(){
 const cs=team(),buddies=cs.length?cs.map(id=>button(npc(id)+(S.companions.includes(id)?" ✓ 同行":" 邀請"),"buddy:"+id,false,S.companions.includes(id)?"selected":"")).join(""):'<p class="journey-muted">先在山嵐基地完成故事、招募團隊，才能邀請最多2位露友同行。</p>';
 return '<h3>機旅手帳</h3><p class="journey-muted">機車 '+S.garage.rides+' 段 · 安全 '+S.garage.safe+' 段 · 路線收藏 '+S.garage.done.length+'/8</p>'+button("開啟機旅車庫","pane:garage")+'<h3>山居生活手帳</h3><p class="journey-muted">採集 '+S.wild.gathered+' 次 · 魚獲 '+S.wild.caught+' 尾 · 料理 '+S.wild.recipes.length+'/8 · 旅客訂單 '+S.wild.served+' 件 · 營業收入 $'+S.wild.earned+'</p><h3>地方職人手帳</h3><p class="journey-muted">'+root.ShanlanExploreEngine.workRank(S.work)+' · '+S.work.completed+' 件委託 · 累計旅費 $'+S.work.earned+' · '+Object.keys(S.work.sites).length+'/25 地區</p><h3>營地生活</h3><p class="journey-muted">已收錄 '+(root.ShanlanStayEngine?.count(S.stay||root.ShanlanStayEngine.fresh())||0)+' / 140 生活認證 · 布置 '+Object.values(S.stay.sites).reduce((n,r)=>n+r.styles.length,0)+' / 80 · 故事 '+Object.values(S.stay.sites).reduce((n,r)=>n+r.chapter,0)+' / 60。抵達營地後可展開多日露營。</p><h3>山海地標與交通明信片</h3><p class="journey-muted">地標 '+root.ShanlanExploreEngine.count(root.ShanlanExploreEngine.normalize(S.explore))+' / '+root.ShanlanExploreEngine.total+' · 路途明信片 '+S.roadViews.length+' / '+E.edges.length+'</p>'+roadGallery()+'<h3>同行露友</h3><div class="journey-site-actions">'+buddies+'</div><p class="journey-muted">每位同行隊友可降低本次路段1點體力消耗。</p><h3>旅行手帳</h3><div class="journey-counts"><span>到訪 '+S.visited.length+'/'+E.nodes.length+'</span><span>城鎮據點 '+S.checked.length+'/20</span><span>道路認證 '+E.stamps(S)+'/'+E.edges.length+'</span></div><div class="journey-log">'+(S.journal.length?S.journal.map(r=>'<article><strong>'+escape(name(r.from))+' → '+escape(name(r.to))+'</strong><small>'+MODES[r.mode].name+' · 第 '+(Math.floor(r.minute/1440)+1)+' 日 · '+r.score+' 分'+(r.buddies.length?' · 同行 '+r.buddies.map(npc).join("、"):"")+'</small></article>').join(""):'<p>完成第一段旅行後，自動留下路線紀錄。</p>')+'</div>';
}
function drivePanel(){
 const e=E.edgeBy[trip.edge],isAuto=["transit","ferry"].includes(trip.mode),m=MODES[trip.mode],n=E.by[trip.to],c=E.climate(S,n.id);
 return '<div class="journey-road" data-time="'+c.time+'" data-season="'+c.season+'" data-weather="'+trip.weather+'" style="background-image:url(./assets/'+backdrop(n)+')"><canvas id="journeyRoadCanvas" width="800" height="440" aria-label="移動中的虛構旅程道路"></canvas><div class="journey-light"></div><div class="journey-road-hud"><span>'+escape(m.name)+(trip.ride?.rented?" · 租用":"")+'</span><span id="journeySpeed">0</span><strong id="journeyScore">100 分</strong></div><div id="journeyVehicle" class="journey-vehicle '+(isAuto?"auto":"")+'" style="--sx:'+((m.sprite||9)%4*100/3)+'%;--sy:'+Math.floor((m.sprite||9)/4)*50+'%">'+(isAuto?(trip.mode==="ferry"?"⛴️":"🚆"):trip.mode==="moto"?'<span class="moto-rider paint'+(trip.ride?.paint||0)+'"></span>':'<span class="base-sprite"></span>')+'</div><div class="journey-road-caption" id="journeyCue"></div></div><div class="journey-progress"><span id="journeyPercent">0%</span><progress id="journeyProgress" max="'+e.len+'" value="'+trip.dist+'"></progress><span>'+escape(name(trip.to))+'</span></div><div class="journey-driving '+(isAuto?"auto":"")+'">'+(!isAuto?button("◀ 左轉","drive:left",false,"steer"):"")+button(isAuto?"繼續搭乘":"油門 / 巡航","drive:go",false,"accelerate")+(!isAuto?button("慢速巡航","drive:slow",false,"slow"):"")+button(isAuto?"暫停旅程":"煞車","drive:brake",false,"brake")+(!isAuto?button("右轉 ▶","drive:right",false,"steer"):"")+'</div>'+(isAuto?button(trip.rest?"休息中 ✓":"旅途中休息","drive:rest",trip.rest,"outline"):'<p class="journey-muted">依提示進入指定車道、提早煞車；超速或未對準會扣安全分。鍵盤 ← →、↑ 油門、↓ 煞車。</p>')+'<div class="drive-extras">'+(!isAuto?'<button id="driveHold" class="drive-hold">按住油門 · 鬆開煞車</button>':'<span class="road-collection">乘客可在中段拍照</span>')+'<button id="roadCollect" class="road-collect" onclick="ShanlanWorldUI.act(&quot;scenic&quot;)">收錄路途明信片</button></div><p class="road-collection" id="roadCollectHint"></p>'+button("中止旅程，返回出發站","cancel",false,"outline")+(trip.buddies.length?'<p class="journey-muted">同行：'+trip.buddies.map(npc).join("、")+'</p>':"");
}
function render(){
 const node=$("travelApp");if(!node)return;
 const prev=S.location;S=state();if(S.location!==lastLocation){lastLocation=S.location;avatar=[50,83];point="";anim++;}
 if(!S.active){trip=null;lastFrame=0;}else if(!trip||trip.edge!==S.active.edge||trip.from!==S.active.from||trip.to!==S.active.to)trip={...S.active};
 node.innerHTML='<div class="journey-shell">'+head()+(message?'<div class="journey-note" role="status">'+escape(message)+'</div>':"")+(trip?drivePanel():'<div class="journey-tabs">'+button("自由探索","pane:local",false,pane==="local"?"selected":"")+button("區域漫遊","pane:explore",false,pane==="explore"?"selected":"")+button("旅行地圖","pane:route",false,pane==="route"?"selected":"")+(E.by[S.location].kind==="camp"?button("多日露營","pane:stay",false,pane==="stay"?"selected":""):"")+button("機旅車庫","pane:garage",false,pane==="garage"?"selected":"")+button("旅行手帳","pane:journal",false,pane==="journal"?"selected":"")+'</div>'+(pane==="explore"?explorePanel():pane==="route"?mapPanel():pane==="garage"?garagePanel():pane==="journal"?journalPanel():pane==="stay"&&E.by[S.location].kind==="camp"?root.ShanlanStayUI.panel(S,E.climate(S),view().life.stats):localPanel()))+'</div>';
 if(trip){bindDriving();updateDrive();if(visible)loop();}else if(pane==="explore"){root.ShanlanExploreUI?.mount();}
}
function explorePanel(){
 const loc=S.location,ex=root.ShanlanExploreEngine;
 return root.ShanlanExploreUI.panel(S,E.climate(S),view().life.stats,{
  position(p){const now=state();if(now.location!==loc||now.active)return {ok:false};const r=ex.savePos(now,p);if(r.ok&&!commit(r.state,r.effect))return {ok:false};return r;},
  discover(id,p,enter){const now=state();if(now.location!==loc||now.active)return {ok:false,reason:"目前不在此區"};const r=ex.discover(now,id,p,enter);if(r.ok&&!commit(r.state,r.effect))return {ok:false,reason:message};return r;},
  wild(cmd,id,p){const r=bridge().worldWild(cmd,id,p);if(r.ok){S=state();message=r.msg;}return r;},
  work(cmd,id,p){const r=bridge().worldWork(cmd,id,p);if(r.ok){S=state();message=r.msg;}return r;},
  redraw:render,stats:()=>view().life.stats,
  service(cmd){if(cmd==="stay"||cmd==="route"){act("pane:"+cmd);return;}if(cmd==="gear"){bridge().tab("gear");return;}result(E.service(state(),cmd,view().life.stats,team()),cmd==="buy"?"已購買旅行補給。":"旅店休息完成，體力恢復。");}
 });
}
function bindDriving(){
 const b=$("driveHold");if(!b?.addEventListener)return;
 b.addEventListener("pointerdown",e=>{e.preventDefault();b.setPointerCapture?.(e.pointerId);act("drive:go");});
 for(const k of ["pointerup","pointercancel","lostpointercapture"])b.addEventListener(k,()=>{if(trip)act("drive:brake");});
 b.addEventListener("keydown",e=>{if(e.key===" "||e.key==="Enter"){e.preventDefault();if(!e.repeat)act("drive:go");}});
 b.addEventListener("keyup",e=>{if(e.key===" "||e.key==="Enter"){e.preventDefault();if(trip)act("drive:brake");}});
}
function updateDrive(){
 if(!trip)return;const e=E.edgeBy[trip.edge],g=E.gates(e)[trip.gate],isAuto=["transit","ferry"].includes(trip.mode),wet=trip.weather==="rain"?.8:trip.weather==="fog"?.9:1;
 const set=(id,val)=>{const el=$(id);if(el)el.textContent=val};
 set("journeySpeed","速度 "+Math.round(trip.speed*5));set("journeyScore",trip.score+" 分");set("journeyPercent",Math.floor(trip.dist/e.len*100)+"%");
 const pr=$("journeyProgress");if(pr)pr.value=trip.dist;
 const collect=$("roadCollect"),seen=S.roadViews.includes(e.id),near=Math.abs(trip.dist-e.len*.5)<=e.len*.095;
 if(collect){collect.disabled=seen||!near||(!isAuto&&(trip.speed>.4||trip.cruise));collect.textContent=seen?"已收錄 ✓":"收錄路途明信片";}
 set("roadCollectHint",seen?"本路段明信片已收錄 · "+S.roadViews.length+"/"+E.edges.length:near?(isAuto?"中段景觀已進入拍攝範圍":"中段休憩點：先煞車停妥再拍照"):"中段景觀休憩點位於路程約50%");

 set("journeyCue",isAuto?"旅程 "+Math.floor(trip.dist/e.len*100)+"% · "+weatherNames[trip.weather]:g?g.reason+" · "+["左","中","右"][g.lane]+"車道 · 限速 "+Math.floor(g.limit*wet*5)+" · 距檢查點 "+Math.max(0,Math.ceil(g.at-trip.dist)):"即將抵達 · 保持平穩");
 const vehicle=$("journeyVehicle");if(vehicle)vehicle.style.left=(24+trip.x*26)+"%";drawRoad(e,g);
}
function drawRoad(e,g){
 const canvas=$("journeyRoadCanvas");if(!canvas?.getContext)return;const ctx=canvas.getContext("2d");if(!ctx)return;
 const w=canvas.width,h=canvas.height,isFerry=e.kind==="ferry",horizon=h*.30;
 ctx.clearRect(0,0,w,h);
 if(isFerry){ctx.fillStyle="#426f83c8";ctx.fillRect(0,horizon,w,h-horizon);for(let i=0;i<14;i++){const y=horizon+(i*26+trip.dist*2)%((h-horizon));ctx.strokeStyle="#a3d5db90";ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo((Math.sin(i)*.5+.5)*w*.5,y);ctx.lineTo(Math.min(w,(Math.sin(i)*.5+.5)*w*.5+60+i*14),y);ctx.stroke();}return;}
 const bend=e.kind==="mountain"?85:45,curve=Math.sin(trip.dist*.04)*bend;
 const y=z=>horizon+(h-horizon)*z*z;
 const center=z=>w/2+curve*(1-z)*Math.sin(z*Math.PI/2+1);
 const width=z=>24+z*z*w*.91;
 function strip(z1,z2,l1,l2,fill){let x1=center(z1),x2=center(z2),w1=width(z1)/2,w2=width(z2)/2;ctx.fillStyle=fill;ctx.beginPath();ctx.moveTo(x1+w1*l1,y(z1));ctx.lineTo(x1+w1*l2,y(z1));ctx.lineTo(x2+w2*l2,y(z2));ctx.lineTo(x2+w2*l1,y(z2));ctx.closePath();ctx.fill();}
 for(let i=0;i<38;i++){const a=i/38,b=(i+1)/38;strip(a,b,-1.09,1.09,(Math.floor(i+trip.dist*.65)%2?"#b9b2a0":"#efe5cf"));strip(a,b,-1,1,(i+Math.floor(trip.dist*.8))%5===0?"#555b58":"#4a514e");if((Math.floor(i+trip.dist*.65)%6)<3){strip(a,b,-.34,-.326,"#f1e7c9");strip(a,b,.326,.34,"#f1e7c9");}}
 if(!S.roadViews.includes(e.id)&&trip.dist<e.len*.595){const d=e.len*.5-trip.dist,z=clamp(1-d/40,.08,.95);if(d>-e.len*.095){const x=center(z)+width(z)*.51,yy=y(z);ctx.fillStyle="#a2c19b";ctx.fillRect(x,yy-13,Math.max(12,38*z),12);ctx.fillStyle="#f4e8c3";ctx.font="bold "+Math.max(9,17*z)+"px sans-serif";ctx.fillText("景觀",x+2,yy-15);}}
 if(g){const delta=g.at-trip.dist;const z=clamp(1-delta/30,.08,.97),x=center(z)+((g.lane-1)*width(z)/3),yy=y(z),span=width(z)/3*.86;ctx.fillStyle="#f1c96dbe";ctx.fillRect(x-span/2,yy-3,span,6);ctx.strokeStyle="#fff1b9";ctx.lineWidth=2;ctx.strokeRect(x-span/2,yy-3,span,6);}
}
function checkpoint(force=false){
 if(!trip)return true;const r=commit({...S,active:{...trip}},{});if(!r){trip.cruise=false;trip.speed=0;message="行程存檔失敗，已暫停";return false;}return true;
}
function frame(t){
 raf=0;if(!visible||!trip)return;
 const dt=lastFrame?Math.min((t-lastFrame)/1000,.1):0;lastFrame=t;
 const oldGate=trip.gate;trip=E.tick(trip,dt);if(!trip)return;
 if(trip.dist>=E.edgeBy[trip.edge].len){const arrived=E.finish(S,trip);if(result(arrived,"已抵達 "+name(arrived.state.location)+"，旅行紀錄已儲存。")){trip=null;pane="local";message="已抵達 "+name(S.location)+"。"+(destination&&destination!==S.location?"下一段旅程可由旅行地圖繼續。":"");render();}return;}
 updateDrive();
 if((t-lastSave>1200&&trip.speed>0)||trip.gate!==oldGate){lastSave=t;if(!checkpoint()){render();return;}}
 loop();
}
function loop(){if(!raf&&typeof requestAnimationFrame==="function"&&visible&&trip&&(trip.cruise||trip.speed>0))raf=requestAnimationFrame(frame);}
function pause(){if(trip){trip.cruise=false;trip.speed=0;checkpoint(true);}if(raf&&typeof cancelAnimationFrame==="function")cancelAnimationFrame(raf);raf=0;lastFrame=0;}
function plan(id){if(pane==="explore")root.ShanlanExploreUI?.leave();if(!E.by[id]||id===S.location){destination=null;}else destination=id;pane="route";render();}
function walk(x,y,after=""){
 if(trip||pane!=="local"||E.by[S.location].kind!=="hub")return;
 x=clamp(x,8,94);y=clamp(y,60,94);point="";const id=++anim,start=avatar.slice(),duration=Math.min(850,180+Math.hypot(x-start[0],y-start[1])*9),el=$("journeyAvatar");if(!el)return;
 el.style.transition="left "+duration+"ms linear,top "+duration+"ms linear";el.style.left=x+"%";el.style.top=y+"%";
 document.querySelectorAll?.(".journey-buddy-sprite").forEach((b,i)=>{b.style.transition=el.style.transition;b.style.left=Math.max(6,x-6*(i+1))+"%";b.style.top=Math.min(95,y+2*(i+1))+"%";});
 avatar=[x,y];setTimeout(()=>{if(id!==anim||!visible||pane!=="local")return;if(after){point=after;const r=E.service(S,"visit:"+after,view().life.stats,team());if(r.ok)commit(r.state,r.effect);}render();},duration+20);
}
function walkTo(id){const p=POINTS.find(x=>x.id===id);if(p)walk(p.x,Math.min(94,p.y+9),id);}
function ground(event){const el=$("journeyTown"),r=el?.getBoundingClientRect?.();if(r&&r.width&&r.height&&E.by[S.location].kind==="hub")walk((event.clientX-r.left)*100/r.width,(event.clientY-r.top)*100/r.height);}
function act(cmd){
 if(view().tab!=="travel")return;message="";
 if(cmd.startsWith("pane:")&&!trip){if(pane==="explore"&&cmd!=="pane:explore")root.ShanlanExploreUI?.leave();root.ShanlanStayUI?.leave();pane=cmd.slice(5);if(pane==="stay"&&E.by[S.location].kind!=="camp")pane="local";anim++;render();return;}
 if(cmd.startsWith("stay:")&&!trip&&pane==="stay"){root.ShanlanStayUI.act(cmd.slice(5),S,render,action=>{const r=bridge().worldStay(action);if(r.ok){S=r.state;message=r.msg;}else message=r.reason;render();return r.ok;});return;}
 if(cmd.startsWith("garage:")&&!trip&&pane==="garage"){const action=cmd.slice(7);if(action.startsWith("tour:")&&S.garage.tour&&!confirm("改追蹤另一條機旅路線？目前未完成段落會重置。"))return;const r=G.act(S,action,view().life.stats,view().life.owned);result(r,r.msg);return;}
 if(cmd==="garageNext"&&!trip&&pane==="garage"&&S.garage.tour){const t=G.TOUR[S.garage.tour.id],from=t.route[S.garage.tour.step];mode="moto";plan(S.location===from?t.route[S.garage.tour.step+1]:from);return;}
 if(cmd.startsWith("mode:")&&!trip){mode=cmd.slice(5);render();return;}
 if(cmd==="start"&&!trip){root.ShanlanExploreUI?.leave();const target=E.path(S.location,destination)?.[1];const r=E.start(S,target,mode,view().life.stats,view().life.owned,team());if(r.ok){if(!commit(r.state,r.effect)){render();return;}trip={...S.active};lastFrame=0;lastSave=0;message="旅費已支付。選擇油門或繼續搭乘出發。";render();}else{message=r.reason;render();}return;}
 if(cmd==="scenic"&&trip){const r=E.scenic(S,trip);result(r,"已收錄路途明信片 · 心情+3。");return;}
 if(cmd.startsWith("drive:")&&trip){trip=E.control(trip,cmd.slice(6));if(cmd==="drive:brake"||cmd==="drive:rest")checkpoint(true);updateDrive();loop();return;}
 if(cmd==="cancel"&&trip){if(!confirm("返回原站？已支付旅費不退還。"))return;pause();if(result(E.cancel(S),"已返回原站，旅費不退還。")){trip=null;render();}return;}
 if(trip)return;
 if(cmd==="camp"&&E.by[S.location].kind==="camp"){root.ShanlanVisual.select(S.location);bridge().tab("map");return;}
 if(cmd==="gear"&&point==="market"){bridge().tab("gear");return;}
 if((cmd==="buy"&&point!=="market")||(cmd==="inn"&&point!=="inn"))return;
 const messages={buy:"已購買補給。",eat:"補給已使用。",inn:"休息完成，體力恢復。",rest:"休息完成，遊戲時間前進3小時。",wait:"時間前進3小時。"};
 result(E.service(S,cmd,view().life.stats,team()),messages[cmd]||"同行名單已更新。");
}
function leave(){root.ShanlanExploreUI?.leave();if(visible&&trip)pause();visible=false;anim++;root.ShanlanStayUI?.leave();}
function open(){if(visible){render();return;}visible=true;S=state();if(S.active)trip={...S.active};render();}
function sceneClimate(id){const s=state();if(s.location!==id||s.active||E.by[id]?.kind!=="camp")return null;const c=E.climate(s,id);return {time:c.time,label:times[c.time],weather:c.weather,weatherLabel:weatherNames[c.weather],step:"自由旅行 · "+seasons[c.season]+"季",key:"world:"+id+":"+s.minutes};}
if(typeof document.addEventListener==="function"){
 document.addEventListener("keydown",e=>{if(!visible||view().tab!=="travel"||!trip||["INPUT","SELECT","TEXTAREA","BUTTON"].includes(e.target?.tagName))return;const k={ArrowLeft:"left",ArrowRight:"right",ArrowUp:"go",ArrowDown:"brake"}[e.key];if(k){e.preventDefault();act("drive:"+k);}});
 document.addEventListener("visibilitychange",()=>{if(document.hidden&&visible&&trip)pause();else if(visible&&trip)loop();});
}
root.ShanlanWorldUI={open,leave,render,act,plan,ground,walkTo,sceneClimate,exportState:()=>state(),stamps:()=>E.stamps(state()),onImport(){visible=false;anim++;if(raf&&typeof cancelAnimationFrame==="function")cancelAnimationFrame(raf);raf=0;lastFrame=0;S=state();trip=S.active?{...S.active}:null;destination=null;pane=S.stay?.active?"stay":"local";point="";avatar=[50,83];root.ShanlanStayUI?.reset();root.ShanlanExploreUI?.reset();if(view().tab==="travel")open();}};
if(view().tab==="travel")open();
})(typeof window!=="undefined"?window:globalThis);
