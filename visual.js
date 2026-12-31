(function(){
"use strict";
const $=id=>document.getElementById(id);
const regions=["北部","中部","南部","東部","離島"];
const positions={
 camp_pinglin:[68,16],camp_shimen:[61,7],camp_lala:[61,25],camp_hsinchu:[51,22],
 camp_taian:[48,33],camp_ershui:[39,48],camp_sunmoon:[48,52],camp_qingjing:[59,45],camp_hehuanshan:[64,36],
 camp_alishan:[45,61],camp_namaxia:[44,71],camp_kenting:[40,92],camp_yilan:[75,25],camp_taroko:[73,48],camp_ruisui:[64,65],camp_chihpen:[53,80],
 camp_penghu:[17,50],camp_liuqiu:[24,82],camp_green:[79,79],camp_lanyu:[84,92]
};
const icons={北部:"🌲",中部:"⛰️",南部:"🌄",東部:"🌿",離島:"🌊"};
let region=regions[0],lastKey="",manualFire=null;
const view=()=>window.Phase2Preview.view();
const ART={north:"camp.webp",alpine:"alpine.webp",south:"south.webp",east:"east.webp",sea:"sea.webp"};
const ROUTE_CAMPS={
 north_first:["camp_pinglin","camp_shimen"],rail_lake:["camp_ershui","camp_sunmoon"],moto_forest:["camp_lala","camp_hsinchu"],
 moto_south:["camp_alishan","camp_namaxia"],car_east:["camp_taroko","camp_ruisui","camp_chihpen"],car_central:["camp_sunmoon","camp_qingjing","camp_hehuanshan"],
 island_ferry:["camp_penghu","camp_liuqiu"],camper_ring:["camp_pinglin","camp_sunmoon","camp_kenting","camp_taroko"]
};
const TIMES={day:"白天",dusk:"黃昏",night:"夜晚",dawn:"清晨"},WEATHERS={clear:"晴朗",rain:"雨勢",fog:"山霧"};
const ALBUM_KEY="shanlan_visual_album_v1";
let currentArt="north",currentCamp=null,siteMode="",actionToken="",albumPage=0;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
function sceneCamp(v){
 const m=v.longplay.active,r=v.life.route,routeCamps=r&&ROUTE_CAMPS[r.id];
 const id=m?.campId||(routeCamps&&routeCamps[Math.min(r.step,routeCamps.length-1)])||v.longplay.selected.camp;
 return CAMPS.find(c=>c.id===id)||CAMPS[0];
}
function artKey(c){
 if(c.region==="離島"||["camp_shimen","camp_kenting"].includes(c.id))return "sea";
 if(c.highAlt&&c.region!=="南部")return "alpine";
 if(c.region==="東部")return "east";
 if(c.region==="南部")return "south";
 return "north";
}
const NOTE_KEY="shanlan_visual_exploration_v1";
const ZONES={camp:"營地",trail:"自然步道",view:"觀景區"};
function zoneFile(c,zone){
 return zone==="camp"?ART[artKey(c)]:(artKey(c)==="sea"?"coast-":"forest-")+(zone==="trail"?"trail.webp":"view.webp");
}
function cleanNotes(raw){
 const seen=new Set(),out=[];
 for(const p of Array.isArray(raw)?raw:[]){if(!p||!CAMPS.some(c=>c.id===p.camp)||!["nature","lookout"].includes(p.kind))continue;
  const key=p.camp+"|"+p.kind;if(!seen.has(key)){seen.add(key);out.push({camp:p.camp,kind:p.kind});}}
 return out;
}
let notes=[];try{notes=cleanNotes(JSON.parse(ShanlanStorage.getItem(NOTE_KEY)))}catch(e){}
function saveNotes(){try{ShanlanStorage.setItem(NOTE_KEY,JSON.stringify(notes));return true;}catch(e){return false;}}
function renderNotes(){
 $("roamNotesCount").textContent=notes.length+" / 40";$("roamNotesGrid").innerHTML=notes.length?notes.map(n=>{
  const c=CAMPS.find(x=>x.id===n.camp),zone=n.kind==="nature"?"trail":"view";return '<article class="roam-note"><img loading="lazy" src="./assets/'+zoneFile(c,zone)+'" alt=""><div><strong>'+esc(c.name)+'</strong><small>'+(n.kind==="nature"?"🌿 自然觀察":"🔭 景觀紀錄")+'</small></div></article>';
 }).join(""):'<p class="muted">沿步道尋找觀察點，收錄你的第一筆紀錄。</p>';
}
function recordNote(kind){
 const c=sceneCamp(view());if(notes.some(n=>n.camp===c.id&&n.kind===kind)){$("sceneNotice").textContent="已收錄這個地標，還可以前往下一個營地探索。";return;}
 notes.unshift({camp:c.id,kind});const ok=saveNotes();renderNotes();roam.updateProgress();
 $("sceneNotice").textContent=(ok?"🌿 新地標已收錄：":"暫存紀錄，離開前請匯出存檔：")+c.name+" · "+(kind==="nature"?"自然觀察":"景觀紀錄");
}
function importNotes(raw){notes=cleanNotes(raw);saveNotes();renderNotes();roam.updateProgress();}
function onWorldSite(which){
 if(which.startsWith("eco_")){siteMode="";renderSite();ecology.start(which);return;}
 if(which==="nature"||which==="lookout"){siteMode="";renderSite();recordNote(which);return;}
 siteMode=which;renderSite();$("sitePanel").scrollIntoView?.({block:"nearest"});
}
const roam=window.ShanlanRoamUI.create({
 campName:()=>sceneCamp(view()).name,progress:()=>notes.length+"/40 地標",
 onSite:onWorldSite,onMove:()=>{if(siteMode){siteMode="";renderSite();}},
 onZone:()=>{siteMode="";renderSite();$("sceneNotice").textContent="";const fire=manualFire===null?$("scenePicture").dataset.time==="night"&&$("scenePicture").dataset.weather!=="rain":manualFire;
 $("campFire").classList.toggle("on",fire);$("fireHotspot")?.setAttribute("aria-pressed",String(fire));updateTaskMarkers();ecology.sync();}
});
const campTask=window.ShanlanCampUI.create({
 camps:CAMPS,view,context:()=>({camp:sceneCamp(view()).id,zone:roam.zone(),weather:$("scenePicture").dataset.weather,token:window.Phase2Preview.mealContext()}),
 lock:on=>roam.setLocked(on),onClose:()=>renderSite(),markers:()=>updateTaskMarkers(),
 notice:msg=>{$("sceneNotice").textContent=msg;},workshop:pane=>workshop(pane),
 meal:(id,type,token)=>window.Phase2Preview.campMeal(id,type,token),
 lightFire:()=>{if($("scenePicture").dataset.weather==="rain")return false;manualFire=true;refresh();return true;}
});
const ecology=window.ShanlanEcologyUI.create({
 camps:CAMPS,context:()=>{const v=view(),c=sceneCamp(v),d=dayWeather(v,c);return {camp:c.id,zone:roam.zone(),near:roam.state().near,time:d.time,weather:d.weather,token:d.key};},
 setSpots:list=>roam.setExtraSpots(list),lock:on=>roam.setLocked(on),notice:msg=>{$("sceneNotice").textContent=msg;}
});
function taskKinds(site){return site==="tent"?["tent","pack"]:site==="fire"?["fire"]:site==="food"?["cook"]:[];}
function updateTaskMarkers(){
 const markers=$("worldMarkers");
 if(!markers?.querySelectorAll)return;
 const c=sceneCamp(view());for(const b of markers.querySelectorAll("[data-site]")){
  const ks=taskKinds(b.dataset.site);b.dataset.taskDone=String(ks.length>0&&ks.every(k=>campTask.has(c.id,k)));
 }
}
function startTask(kind){
 const near=roam.state().near;if(roam.zone()!=="camp"||!taskKinds(near).includes(kind))return;
 if(campTask.open(kind))renderSite();
}
function site(which){roam.goSite(which);}
function walk(dx,dy){roam.step(dx,dy);}
function interact(){roam.interact();}
let focusMode=false,nativeMode=false;
function setFocus(on){
 focusMode=on;const scene=$("worldScene"),btn=$("roamFull");
 scene.classList.toggle("play-focus",on);document.body?.classList.toggle("play-focus-body",on);
 btn.setAttribute("aria-pressed",String(on));btn.textContent=on?"↙ 返回選單":"⛶ 全螢幕";
 roam.redraw();
}
async function exitFocus(){
 nativeMode=false;setFocus(false);
 try{if(rootOrientation()?.unlock)rootOrientation().unlock();}catch(e){}
 try{if(document.fullscreenElement===$("worldScene"))await document.exitFullscreen?.();}catch(e){}
}
function rootOrientation(){return window.screen?.orientation;}
async function full(){
 if(focusMode){await exitFocus();return;}
 setFocus(true);
 try{
  if($("worldScene").requestFullscreen){await $("worldScene").requestFullscreen();nativeMode=true;
   try{await rootOrientation()?.lock?.("landscape");}catch(e){/* User can rotate manually. */}
  }
 }catch(e){/* CSS immersive fallback, no lock required. */}
 roam.redraw();
}
document.addEventListener?.("fullscreenchange",()=>{if(nativeMode&&!document.fullscreenElement){nativeMode=false;setFocus(false);}});
document.addEventListener?.("keydown",e=>{if(e.key==="Escape"){if(ecology.active())ecology.close();else if(campTask.active())campTask.close();else if(focusMode)exitFocus();}});

function renderSite(){
 const panel=$("sitePanel");if(!panel)return;
 if(ecology.active()||campTask.active()||!["tent","food","fire"].includes(siteMode)){panel.hidden=true;return;}
 const c=sceneCamp(view()),stamp=k=>campTask.has(c.id,k)?" ✓":"";
 const taskButton=(kind,label)=>'<button onclick="ShanlanVisual.startTask(&quot;'+kind+'&quot;)">'+label+stamp(kind)+'</button>';
 let title="",desc="",actions="";
 if(siteMode==="tent"){title="帳篷與行囊";desc="搭設帳篷、清點裝備。";actions=taskButton("tent","搭設帳篷")+taskButton("pack","整理行囊")+'<button class="site-secondary" onclick="ShanlanVisual.workshop(&quot;pack&quot;)">檢查裝備</button>';}
 else if(siteMode==="fire"){title="營火圈";desc="點亮營位或熄滅營火。";actions=taskButton("fire","生火挑戰")+($("campFire").classList.contains("on")?'<button class="site-secondary" onclick="ShanlanVisual.toggleFire()">熄滅營火</button>':"");}
 else{title="炊事區";desc="選食譜、備料、控火。";actions=taskButton("cook","開始炊事")+'<button class="site-secondary" onclick="ShanlanVisual.workshop(&quot;food&quot;)">食材與食譜</button>';}
 panel.hidden=false;panel.innerHTML='<div><strong>'+title+'</strong><small>'+desc+'</small></div><div class="site-actions">'+actions+'</div><button class="site-close" aria-label="關閉營位操作" onclick="ShanlanVisual.closeSite()">×</button>';
}
function closeSite(){siteMode="";renderSite();}
function effects(keys,labels,values){
 return keys.map((k,i)=>values[i]?labels[k]+" "+(values[i]>0?"+":"")+values[i]:"").filter(Boolean).join(" · ");
}
function renderActions(v,weather) {
 const dock=$("actionDock"),m=v.longplay.active,route=v.life.route,L=window.ShanlanLifeEngine;
 if(!m&&!route){dock.hidden=true;dock.innerHTML="";actionToken="";return;}
 let choices=[],statText="",step=0;
 if(m){
  const row=A.E[m.deck[m.step]];if(!row)return;
  step=m.step;statText=A.keys.map(k=>names[k]+" "+m.stats[k]).join(" · ");
  choices=[0,1,2].map(i=>({label:row[4+i][0],effect:effects(A.keys,names,A.adjusted(m,i)),ok:A.feasible(m,i)}));
 }else{
  const r=L.ROUTES.find(x=>x.id===route.id),scene=r?.scenes[route.step];if(!scene)return;
  step=route.step;statText=L.routeKeys.map(k=>L.routeNames[k]+" "+route.stats[k]).join(" · ");
  choices=scene.choices.map(x=>({label:x.label,effect:effects(L.routeKeys,L.routeNames,x.effect),ok:L.canDelta(route.stats,L.routeKeys,x.effect)}));
 }
 actionToken=(m?"exp:":"life:")+weather.key;
 dock.hidden=false;
 dock.innerHTML='<div class="action-head"><strong>現場行動</strong><span>選擇將推進情境</span></div><p class="action-stats">'+esc(statText)+'</p>'+choices.map((c,i)=>'<button class="scene-action" '+(c.ok?'':'disabled ')+'onclick="ShanlanVisual.act('+i+',&quot;'+esc(actionToken)+'&quot;)"><span>'+esc(c.label)+'</span><small>'+esc(c.effect)+(c.ok?'':' · 資源不足')+'</small></button>').join("");
}
function act(i,token){
 const v=view(),d=dayWeather(v,sceneCamp(v));
 const current=(v.longplay.active?"exp:":v.life.route?"life:":"")+d.key;
 if(token!==actionToken||token!==current||!Number.isInteger(i)||i<0||i>2)return;
 actionToken="";
 if(v.longplay.active&&A.feasible(v.longplay.active,i)){if(v.tab!=="exp")window.Phase2Preview.tab("exp");choose(i);}
 else if(v.life.route){
  const L=window.ShanlanLifeEngine,r=L.ROUTES.find(x=>x.id===v.life.route.id),c=r?.scenes[v.life.route.step]?.choices[i];
  if(c&&L.canDelta(v.life.route.stats,L.routeKeys,c.effect)){if(v.tab!=="life"){window.Phase2Preview.tab("life");window.ShanlanLifeUI.tab("routes");}window.ShanlanLifeUI.act("routeChoice",{choice:i});}
 }
 refresh();
}
function albumNormalize(raw){
 const out=[],seen=new Set(),routes=window.ShanlanLifeEngine.ROUTES;
 for(const p of Array.isArray(raw)?raw.slice(0,4000):[]){
  if(!p||!CAMPS.some(c=>c.id===p.camp)||!Object.hasOwn(TIMES,p.time)||!Object.hasOwn(WEATHERS,p.weather))continue;
  const s=p.season===null?null:Number(p.season),r=p.route||null;
  if(s!==null&&(!Number.isInteger(s)||s<0||s>3))continue;
  if(r!==null&&!routes.some(x=>x.id===r))continue;
  if((s===null)!==(r!==null))continue;
  const zone=Object.hasOwn(ZONES,p.zone)?p.zone:"camp";const row={camp:p.camp,time:p.time,weather:p.weather,season:s,route:r,zone};
  const key=albumKey(row);if(seen.has(key))continue;seen.add(key);out.push(row);
 }
 return out;
}
function albumKey(p){return [p.camp,p.season,p.route,p.time,p.weather,p.zone||"camp"].join("|");}
let photos=[];try{photos=albumNormalize(JSON.parse(ShanlanStorage.getItem(ALBUM_KEY)))}catch(e){}
function saveAlbum(){try{ShanlanStorage.setItem(ALBUM_KEY,JSON.stringify(photos));return true;}catch(e){return false;}}
function importAlbum(raw){photos=albumNormalize(raw);saveAlbum();albumPage=0;renderAlbum();}
function photo(){
 const v=view(),m=v.longplay.active,r=v.life.route;
 if(!m&&!r){$("sceneNotice").textContent="出發後才能收集旅途照片。";return;}
 const c=sceneCamp(v),w=dayWeather(v,c),p={camp:c.id,season:m?m.season:null,route:r?r.id:null,time:w.time,weather:w.weather,zone:roam.zone()};
 if(photos.some(x=>albumKey(x)===albumKey(p))){$("sceneNotice").textContent="這張風景已在相簿中，可以探索其他營地或時段。";return;}
 photos.unshift(p);albumPage=0;const saved=saveAlbum();
 $("sceneNotice").textContent=saved?"📷 已收錄："+c.name+" · "+roam.zoneName()+" · "+w.label:"相片已暫存，瀏覽器無法儲存，離開前請匯出存檔。";
 const el=$("scenePicture");el.classList.toggle("photo-flash",true);
 if(typeof setTimeout==="function")setTimeout(()=>el.classList.toggle("photo-flash",false),300);
 renderAlbum();
}
function renderAlbum(){
 if(!$("albumGrid"))return;
 $("albumCount").textContent=photos.length+" 張";
 const pages=Math.max(1,Math.ceil(photos.length/12));albumPage=clamp(albumPage,0,pages-1);
 $("albumGrid").innerHTML=photos.length?photos.slice(albumPage*12,albumPage*12+12).map(p=>{
  const c=CAMPS.find(x=>x.id===p.camp),tag=p.route?window.ShanlanLifeEngine.ROUTES.find(r=>r.id===p.route).name:A.SEASONS[p.season]+"季";
  return '<article class="album-photo"><div class="photo-landscape" data-time="'+p.time+'" data-weather="'+p.weather+'"><img loading="lazy" src="./assets/'+zoneFile(c,p.zone||"camp")+'" alt="'+esc(c.name)+'的插畫"></div><strong>'+esc(c.name)+'</strong><small>'+esc(tag)+' · '+ZONES[p.zone||'camp']+' · '+TIMES[p.time]+' · '+WEATHERS[p.weather]+'</small></article>';
 }).join(""):'<p class="muted album-empty">你的第一張露營照片還在旅途中。</p>';
 $("albumPager").innerHTML=pages>1?'<button '+(albumPage===0?'disabled ':'')+'onclick="ShanlanVisual.albumPage(-1)">上一頁</button><span>'+(albumPage+1)+' / '+pages+'</span><button '+(albumPage===pages-1?'disabled ':'')+'onclick="ShanlanVisual.albumPage(1)">下一頁</button>':"";
}
function albumPageBy(d){albumPage+=d;renderAlbum();}

function setRegion(r){if(!regions.includes(r))return;region=r;mapRender()}
function select(id){
 const c=CAMPS.find(x=>x.id===id),v=view();if(!c||v.longplay.active||v.life.route)return;
 region=c.region;pick("camp",id);mapRender();refresh();
}
function mapRender(){
 const v=view(),s=v.longplay,active=s.active,selected=CAMPS.find(x=>x.id===(active?.campId||s.selected.camp))||CAMPS[0];
 const available=CAMPS.filter(c=>c.region===region),locked=!!active||!!v.life.route;
 const countFor=c=>Object.keys(s.records).filter(k=>k.startsWith(c.id+"|")).length;
 $("mapApp").innerHTML='<section class="map-card"><div class="subpanel-title"><h2>台灣探索地圖</h2><span>20 座遊戲營地</span></div><div class="region-tabs">'+regions.map(r=>'<button class="'+(r===region?'current':'')+'" onclick="ShanlanVisual.region(\''+r+'\')">'+r+'</button>').join('')+'</div><div class="map-layout"><div class="island-map" aria-label="台灣營地示意地圖"><div class="map-land"></div><i class="small-island" style="left:14%;top:48%;width:8%;height:5%"></i><i class="small-island" style="left:22%;top:80%;width:4%;height:4%"></i><i class="small-island" style="left:77%;top:78%;width:5%;height:4%"></i><i class="small-island" style="left:81%;top:90%;width:6%;height:4%"></i><span class="sea-label w">台灣海峽</span><span class="sea-label e">太平洋</span>'+available.map((c,i)=>'<button class="map-pin-v4 '+(c.id===selected.id?'selected ':'')+(countFor(c)?'completed':'')+'" style="left:'+positions[c.id][0]+'%;top:'+positions[c.id][1]+'%" title="'+esc(c.name)+'" aria-label="'+esc(c.name)+'" '+(locked?'disabled ':'')+'onclick="ShanlanVisual.select(\''+c.id+'\')">'+(countFor(c)?'✓':i+1)+'</button>').join('')+'<span class="map-region-note">遊戲示意圖</span></div><div class="camp-menu">'+available.map((c,i)=>'<button class="camp-list-btn '+(c.id===selected.id?'selected':'')+'" '+(locked?'disabled ':'')+'onclick="ShanlanVisual.select(\''+c.id+'\')"><span class="map-flag">'+(countFor(c)?'✓':icons[c.region])+'</span><span>'+esc(c.name)+'<small>'+c.region+' · '+countFor(c)+' / 48 認證</small></span></button>').join('')+'</div></div><div class="camp-detail"><div><strong>'+esc(selected.name)+'</strong><small>'+selected.region+' · '+(selected.highAlt?'高海拔':'一般營地')+' · '+countFor(selected)+' / 48 已認證</small></div><button onclick="ShanlanVisual.resume()">'+(locked?'返回行程':'規劃遠征')+'</button></div></section>';
}
function resume(){
 if(focusMode)exitFocus();const v=view();
 if(v.life.route){window.Phase2Preview.tab("life");window.ShanlanLifeUI.tab("routes");}
 else {window.Phase2Preview.tab("exp");}
 const dest=v.life.route?$("lifeApp"):$("app");
 dest?.scrollIntoView({behavior:"smooth",block:"start"});
}
function workshop(pane){if(campTask.active())campTask.close();if(focusMode)exitFocus();window.Phase2Preview.tab("gear");window.ShanlanGearUI.tab(pane);$("gearApp")?.scrollIntoView({behavior:"smooth",block:"start"});}
function dayWeather(v,c){
 const m=v.longplay.active,route=v.life.route;
 if(!m&&!route){const climate=window.ShanlanWorldUI?.sceneClimate(c.id);if(climate)return climate;return {time:"dusk",label:"黃昏",weather:"clear",weatherLabel:"晴朗",step:"行前準備",key:"home"};}
 const step=m?m.step:route.step,length=m?m.deck.length:window.ShanlanLifeEngine.ROUTES.find(r=>r.id===route.id)?.scenes.length||6;
 const phase=Math.min(3,Math.floor(step*4/Math.max(1,length))),time=["day","dusk","night","dawn"][phase],label=["白天","黃昏","夜晚","清晨"][phase];
 const event=m?A.E[m.deck[m.step]]:null;
 const condition=event?.[0]==="weather"?(m.season===3||c.highAlt?"fog":"rain"):"clear";
 return {time,label,weather:condition,weatherLabel:condition==="rain"?"雨勢氛圍":condition==="fog"?"山霧氛圍":"晴朗",step:(step+1)+" / "+length,key:(m?m.id:route.id)+":"+step};
}
function refresh(){
 const v=view(),s=v.longplay,m=s.active,route=v.life.route,c=sceneCamp(v);
 const r=route&&window.ShanlanLifeEngine.ROUTES.find(x=>x.id===route.id),event=m?A.E[m.deck[m.step]]:null,story=r?r.scenes[route.step]:null,weather=dayWeather(v,c);
 campTask.sync();const nextArt=artKey(c), key=c.id+"|"+weather.key; if(lastKey!==key){lastKey=key;manualFire=null;siteMode="";$("sceneNotice").textContent="";} if(currentCamp!==c.id||currentArt!==nextArt){currentCamp=c.id;currentArt=nextArt;roam.setCamp(c.id,nextArt,ART[nextArt]);}
 $("scenePicture").dataset.time=weather.time;$("scenePicture").dataset.weather=weather.weather;
 const fire=manualFire===null?weather.time==="night"&&weather.weather!=="rain":manualFire;
 $("campFire").classList.toggle("on",fire);$("fireHotspot")?.setAttribute("aria-pressed",String(fire));
 $("sceneLocation").textContent=c.name;
 $("sceneMeta").textContent=(m?A.SEASONS[m.season]+"季":r?r.name:"山林旅程")+" · "+weather.label+" · "+weather.weatherLabel;
 $("scenePhase").textContent=weather.step;
 $("sceneTitle").textContent=event?event[2]:story?story.title:"整理行囊，準備出發";
 $("sceneText").textContent=event?event[3]:story?story.text:"走近物件互動，沿步道探索新地區。";
 $("sceneCTA").textContent=m||route?"行程詳情":"規劃遠征";
 $("headFund").textContent="💰 "+v.life.stats.fund;
 $("headEnergy").textContent="⚡ "+(m?m.stats.stamina:route?route.stats.energy:v.life.stats.energy);
 $("headMood").textContent="⛺ "+Object.keys(s.records).length+"/960";
 $("photoBtn").disabled=!m&&!route;ecology.sync();renderSite();updateTaskMarkers();renderActions(v,weather);
 if(v.tab==="map"){if(!regions.includes(region))region=c.region;mapRender();}
}
function toggleFire(){
 const p=$("scenePicture");if(p.dataset.weather==="rain"){manualFire=false;$("sceneNotice").textContent="雨勢情境，營火視覺效果關閉。";refresh();return}
 manualFire=!$("campFire").classList.contains("on");$("sceneNotice").textContent=manualFire?"營火已點亮（場景裝飾，不消耗資源）。":"營火已熄滅。";refresh();
}
window.ShanlanVisual={refresh,region:setRegion,select,resume,workshop,toggleFire,walk,site,interact,closeSite,act,photo,albumPage:albumPageBy,exportAlbum:()=>photos.map(p=>({...p})),importAlbum,exportNotes:()=>notes.map(p=>({...p})),importNotes,run:roam.toggleRun,pose:roam.setPose,outfit:roam.setOutfit,zoom:roam.zoomBy,full,exportCharacter:roam.preferences,importCharacter:roam.importPrefs,characterState:roam.state,startTask,campAction:campTask.action,campTaskState:campTask.state,exportCampTasks:campTask.exportRecords,importCampTasks:campTask.importRecords,ecoAction:ecology.action,ecoPage:ecology.page,ecoState:ecology.state,exportEcology:ecology.exportRows,importEcology:ecology.importRows,ecoPatrol:roam.patrol};
$("scenePicture").setAttribute("tabindex","0");
$("scenePicture").setAttribute("aria-label","自由探索營地，使用虛擬搖桿、方向鍵或點選地面移動");
renderAlbum();renderNotes();
region=CAMPS.find(c=>c.id===view().longplay.selected.camp)?.region||regions[0];refresh();
if("serviceWorker" in navigator&&location.protocol!=="file:")navigator.serviceWorker.register("./sw.js",{scope:"./"}).catch(()=>{});
})();
