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
 const v=view();
 if(v.life.route){window.Phase2Preview.tab("life");window.ShanlanLifeUI.tab("routes");}
 else {window.Phase2Preview.tab("exp");}
 const dest=v.life.route?$("lifeApp"):$("app");
 dest?.scrollIntoView({behavior:"smooth",block:"start"});
}
function workshop(pane){window.Phase2Preview.tab("gear");window.ShanlanGearUI.tab(pane);$("gearApp")?.scrollIntoView({behavior:"smooth",block:"start"});}
function dayWeather(v,c){
 const m=v.longplay.active,route=v.life.route;
 if(!m&&!route)return {time:"dusk",label:"黃昏",weather:"clear",weatherLabel:"晴朗",step:"行前準備",key:"home"};
 const step=m?m.step:route.step,length=m?m.deck.length:window.ShanlanLifeEngine.ROUTES.find(r=>r.id===route.id)?.scenes.length||6;
 const phase=Math.min(3,Math.floor(step*4/Math.max(1,length))),time=["day","dusk","night","dawn"][phase],label=["白天","黃昏","夜晚","清晨"][phase];
 const event=m?A.E[m.deck[m.step]]:null;
 const condition=event?.[0]==="weather"?(m.season===3||c.highAlt?"fog":"rain"):"clear";
 return {time,label,weather:condition,weatherLabel:condition==="rain"?"雨勢氛圍":condition==="fog"?"山霧氛圍":"晴朗",step:(step+1)+" / "+length,key:(m?m.id:route.id)+":"+step};
}
function refresh(){
 const v=view(),s=v.longplay,m=s.active,route=v.life.route,c=CAMPS.find(x=>x.id===(m?.campId||s.selected.camp))||CAMPS[0];
 const r=route&&window.ShanlanLifeEngine.ROUTES.find(x=>x.id===route.id),event=m?A.E[m.deck[m.step]]:null,story=r?r.scenes[route.step]:null,weather=dayWeather(v,c);
 if(lastKey!==weather.key){lastKey=weather.key;manualFire=null;$("sceneNotice").textContent="";}
 $("scenePicture").dataset.time=weather.time;$("scenePicture").dataset.weather=weather.weather;
 const fire=manualFire===null?weather.time==="night"&&weather.weather!=="rain":manualFire;
 $("campFire").classList.toggle("on",fire);$("fireHotspot").setAttribute("aria-pressed",String(fire));
 $("sceneLocation").textContent=r?r.name:c.name;
 $("sceneMeta").textContent=(m?A.SEASONS[m.season]+"季":"山林旅程")+" · "+weather.label+" · "+weather.weatherLabel;
 $("scenePhase").textContent=weather.step;
 $("sceneTitle").textContent=event?event[2]:story?story.title:"整理行囊，準備出發";
 $("sceneText").textContent=event?event[3]:story?story.text:"點選場景中的帳篷、營火或炊事區。";
 $("sceneCTA").textContent=m||route?"進行現場行動":"規劃遠征";
 $("headFund").textContent="💰 "+v.life.stats.fund;
 $("headEnergy").textContent="⚡ "+(m?m.stats.stamina:route?route.stats.energy:v.life.stats.energy);
 $("headMood").textContent="⛺ "+Object.keys(s.records).length+"/960";
 if(v.tab==="map"){if(!regions.includes(region))region=c.region;mapRender();}
}
function toggleFire(){
 const p=$("scenePicture");if(p.dataset.weather==="rain"){manualFire=false;$("sceneNotice").textContent="雨勢情境，營火視覺效果關閉。";refresh();return}
 manualFire=!$("campFire").classList.contains("on");$("sceneNotice").textContent=manualFire?"營火已點亮（場景裝飾，不消耗資源）。":"營火已熄滅。";refresh();
}
window.ShanlanVisual={refresh,region:setRegion,select,resume,workshop,toggleFire};
region=CAMPS.find(c=>c.id===view().longplay.selected.camp)?.region||regions[0];refresh();
if("serviceWorker" in navigator&&location.protocol!=="file:")navigator.serviceWorker.register("./sw.js",{scope:"./"}).catch(()=>{});
})();
