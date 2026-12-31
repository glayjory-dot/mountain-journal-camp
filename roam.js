(function(root){
"use strict";
const RATIO=16/9, CELL=2, clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const dist=(a,b)=>Math.hypot((a.x-b.x)*RATIO,a.y-b.y);
const xy=(x,y)=>({x,y});
const rect=(x1,y1,x2,y2)=>[[x1,y1],[x2,y1],[x2,y2],[x1,y2]];
const campSpots=(north=false)=>[
 {id:"tent",label:"📦 帳篷",at:xy(north?24:29,73),radius:7},
 {id:"fire",label:"🔥 營火",at:xy(north?49:50,81),radius:7},
 {id:"food",label:"🍳 炊事",at:xy(76,74),radius:7},
 {id:"trail",label:"➜ 前往步道",at:xy(86,85),radius:7,zone:"trail",spawn:xy(17,86)}
];
const sharedGround=[[10,70],[17,64],[38,58],[45,57],[64,57],[88,61],[94,76],[91,90],[78,95],[21,95],[10,86]];
const normalCamp={ground:sharedGround,blocked:[rect(13,47,40,66),rect(42,65,60,77),rect(66,48,88,68)],spots:campSpots(),spawn:xy(57,89)};
const northCamp={ground:[[10,68],[18,63],[43,52],[48,48],[58,49],[86,58],[94,72],[92,90],[80,95],[18,95],[8,83]],blocked:[rect(12,38,45,65),rect(40,60,61,76),rect(56,69,67,78),rect(29,65,39,78),rect(58,40,88,64)],spots:campSpots(true),spawn:xy(56,90)};
const trailMap={ground:[[10,90],[11,66],[23,58],[79,57],[92,65],[93,90],[81,95],[18,95]],blocked:[rect(60,49,85,67)],spots:[
 {id:"camp",label:"← 返回營地",at:xy(17,86),zone:"camp",spawn:xy(86,85),radius:7},
 {id:"nature",label:"🌿 自然觀察",at:xy(49,67),radius:8},
 {id:"view",label:"➜ 前往觀景區",at:xy(86,86),zone:"view",spawn:xy(22,85),radius:7}
 ],spawn:xy(17,86)};
const viewMap={ground:[[10,89],[11,65],[24,56],[76,56],[90,64],[93,89],[79,95],[18,95]],blocked:[rect(62,49,86,62)],spots:[
 {id:"trail",label:"← 返回步道",at:xy(22,85),zone:"trail",spawn:xy(86,86),radius:7},
 {id:"lookout",label:"🔭 景觀紀錄",at:xy(74,76),radius:8},
 ],spawn:xy(17,86)};
const getLayout=(zone,art)=>zone==="trail"?trailMap:zone==="view"?viewMap:art==="north"?northCamp:normalCamp;
function inside(p,poly){
 let hit=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const a=poly[i],b=poly[j];if((a[1]>p.y)!==(b[1]>p.y)&&p.x<(b[0]-a[0])*(p.y-a[1])/(b[1]-a[1])+a[0])hit=!hit;
 }return hit;
}
function allowed(layout,p){
 if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y))return false;
 // Footprint margins make a traveler slide along solid objects instead of crossing their edges.
 return [[0,0],[-.9,0],[.9,0],[0,-1.4],[0,1.4]].every(([x,y])=>{
  const q=xy(p.x+x,p.y+y);return inside(q,layout.ground)&&!layout.blocked.some(poly=>inside(q,poly));
 });
}
function clear(layout,a,b){
 const n=Math.max(1,Math.ceil(dist(a,b)/1.1));
 for(let i=0;i<=n;i++){if(!allowed(layout,xy(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n)))return false;}return true;
}
function advance(layout,p,dx,dy){
 const n=Math.max(1,Math.ceil(Math.hypot(dx*RATIO,dy)/.85));let q={...p};
 for(let i=0;i<n;i++){
  const sx=dx/n,sy=dy/n,b=xy(q.x+sx,q.y+sy);
  if(allowed(layout,b))q=b;
  else {const x=xy(q.x+sx,q.y);if(allowed(layout,x))q=x;const y=xy(q.x,q.y+sy);if(allowed(layout,y))q=y;}
 }return q;
}
function grid(layout){
 const points=[];for(let x=0;x<=100;x+=CELL)for(let y=0;y<=100;y+=CELL)if(allowed(layout,xy(x,y)))points.push(xy(x,y));return points;
}
const key=p=>p.x+","+p.y;
function nearest(points,p,test=()=>true){
 let best=null,d=Infinity;for(const q of points){const t=dist(q,p);if(t<d&&test(q)){best=q;d=t;}}return best;
}
function path(layout,from,requested){
 if(!allowed(layout,from))return [];
 const pts=grid(layout);if(!pts.length)return [];
 const dest=allowed(layout,requested)?requested:nearest(pts,requested);
 if(!dest)return [];
 if(clear(layout,from,dest))return [dest];
 const start=nearest(pts,from,p=>clear(layout,from,p)),goal=nearest(pts,dest,p=>clear(layout,p,dest));
 if(!start||!goal)return [];
 const valid=new Map(pts.map(p=>[key(p),p])),g=new Map([[key(start),0]]),parents=new Map(),open=[start],closed=new Set(),goalKey=key(goal);
 while(open.length){
  let n=0;for(let i=1;i<open.length;i++)if(g.get(key(open[i]))+dist(open[i],goal)<g.get(key(open[n]))+dist(open[n],goal))n=i;
  const cur=open.splice(n,1)[0],id=key(cur);if(closed.has(id))continue;
  if(id===goalKey){
   let route=[dest,goal],k=id;while(parents.has(k)){const p=parents.get(k);route.push(p);k=key(p);}
   route=route.reverse();let result=[],origin=from;
   while(route.length){let far=0;for(let i=1;i<route.length;i++)if(clear(layout,origin,route[i]))far=i;const next=route[far];if(dist(origin,next)>.01)result.push(next);origin=next;route.splice(0,far+1);}
   return result;
  }
  closed.add(id);
  for(let dx=-CELL;dx<=CELL;dx+=CELL)for(let dy=-CELL;dy<=CELL;dy+=CELL){
   if(dx===0&&dy===0)continue;const q=valid.get(key(xy(cur.x+dx,cur.y+dy)));if(!q||closed.has(key(q))||!clear(layout,cur,q))continue;
   const nid=key(q),cost=g.get(id)+dist(cur,q);
   if(!g.has(nid)||cost<g.get(nid)){g.set(nid,cost);parents.set(nid,cur);open.push(q);}
  }
 }return [];
}
function nearby(layout,p){let best=null,d=Infinity;for(const s of layout.spots){const v=dist(s.at,p);if(v<=s.radius&&v<d){best=s;d=v;}}return best;}
// Screen-space compass: E, SE, S, SW, W, NW, N, NE. Mirror the three left-facing directions.
const DIRECTIONS=["E","SE","S","SW","W","NW","N","NE"];
const FRAME_COL=[2,1,0,1,2,3,4,3];
function direction(dx,dy){return (Math.round(Math.atan2(dy,dx*RATIO)/(Math.PI/4))+8)%8;}
const POSES=["stand","crouch","sit","sleep"], OUTFITS=["olive","blue","rust"];
const ZOOMS=[1,1.12,1.45,1.70], PREF_KEY="shanlan_visual_character_v1";
function cleanPrefs(p){return {outfit:OUTFITS.includes(p?.outfit)?p.outfit:"olive",zoom:Number.isInteger(p?.zoom)&&p.zoom>=0&&p.zoom<ZOOMS.length?p.zoom:1};}
const Engine={RATIO,dist,getLayout,allowed,advance,clear,path,nearby,direction,DIRECTIONS,cleanPrefs};
if(typeof module!=="undefined"&&module.exports)module.exports=Engine;
root.ShanlanRoamEngine=Engine;
function create(opts){
 const $=id=>document.getElementById(id);
 const stage=$("scenePicture"),layer=$("worldLayer"),sprite=$("traveler"),target=$("walkTarget"),markers=$("worldMarkers"),ecoMarkers=$("ecoMarkers"),joystick=$("roamJoystick"),knob=$("roamKnob");
 let campId="",art="north",campFile="camp.webp",zone="camp",layout=getLayout(zone,art),pos={...layout.spawn},route=[],last=0,frame=0,jx=0,jy=0,pointer=null,keys=new Set(),focusId="",moving=false,viewW=0,viewH=0,worldW=0,worldH=0,cameraX=0,cameraY=0;
 let prefs=cleanPrefs(null);try{prefs=cleanPrefs(JSON.parse(ShanlanStorage.getItem(PREF_KEY)));}catch(e){}
 let extra=[],targetSite="",patrolPhase=-Math.PI/2;
 let locked=false,pose="stand",dir=1,runMode=false,gait=0,drawnZoom=-1,atlasImage=null;
 const paletteCache=new Map(),atlasUrl="./assets/traveler-atlas.webp";
 const skin=$("travelerSkin"),runBtn=$("roamRun"),poseSelect=$("roamPose"),outfitSelect=$("roamOutfit");
 const savePrefs=()=>{try{ShanlanStorage.setItem(PREF_KEY,JSON.stringify(prefs));}catch(e){}};
 function syncTools(){
  runBtn.setAttribute("aria-pressed",String(runMode));runBtn.textContent=runMode?"🏃 奔跑中":"🚶 步行";
  poseSelect.value=pose;outfitSelect.value=prefs.outfit;
  $("roamZoomLabel").textContent=Math.round(ZOOMS[prefs.zoom]*100)+"%";
  $("roamZoomOut").disabled=prefs.zoom===0;$("roamZoomIn").disabled=prefs.zoom===ZOOMS.length-1;
 }
 function syncSkin(){
  const mirror=dir>=3&&dir<=5;
  sprite.dataset.dir=DIRECTIONS[dir];sprite.dataset.face=mirror?"left":"right";
  sprite.dataset.pose=pose;sprite.dataset.outfit=prefs.outfit;
  const isPose=pose!=="stand";
  const running=runMode||keys.has("shift"),beat=Math.floor(gait/(running?3.3:2.4))%4;
  const sprintFrame=!isPose&&moving&&running&&(dir===0||dir===4)&&beat%2===1;
  const row=isPose||sprintFrame?3:moving?[1,0,2,0][beat]:0;
  const col=isPose?POSES.indexOf(pose)-1:sprintFrame?3:FRAME_COL[dir];
  skin.style.backgroundPosition=(col*25)+"% "+(row/3*100)+"%";
  skin.style.transform=mirror&&!isPose?"scaleX(-1)":"scaleX(1)";
 }
 // Runtime palette recoloring is restricted to the torso of each sprite.
 // Green and olive cloth pixels are selected by hue and saturation; skin, hair,
 // footwear, and contrast are preserved. No additional image downloads.
 function tintAtlas(outfit){
  if(outfit==="olive"||!atlasImage||!document.createElement)return atlasUrl;
  if(paletteCache.has(outfit))return paletteCache.get(outfit);
  try{
   const canvas=document.createElement("canvas");canvas.width=atlasImage.naturalWidth;canvas.height=atlasImage.naturalHeight;
   const c=canvas.getContext("2d",{willReadFrequently:true});if(!c)return atlasUrl;
   c.drawImage(atlasImage,0,0);const data=c.getImageData(0,0,canvas.width,canvas.height),pixels=data.data;
   const cw=canvas.width/5,ch=canvas.height/4;
   for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){
    const row=Math.floor(y/ch),col=Math.floor(x/cw),v=(y%ch)/ch,u=(x%cw)/cw;
    const torso=row<3?v>.27&&v<.68:col===0||col===1?v>.52&&v<.84:col===2?v>.66&&u>.31&&u<.72:col===3?v>.28&&v<.75:false;
    if(!torso)continue;
    const i=(y*canvas.width+x)*4;if(pixels[i+3]<12)continue;
    const r=pixels[i]/255,g=pixels[i+1]/255,b=pixels[i+2]/255;
    const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min,l=(max+min)/2;
    if(d<.025||l<.045||l>.77)continue;
    const sat=d/(1-Math.abs(2*l-1));
    const hue=60*(max===r?((g-b)/d+6)%6:max===g?(b-r)/d+2:(r-g)/d+4);
    // Soft spectral boundaries avoid a hard tinted rectangle or recolored face.
    const hueWeight=clamp((hue-37)/9,0,1)*clamp((101-hue)/20,0,1);
    const weight=hueWeight*clamp((sat-.09)/.13,0,1)*clamp((.77-l)/.16,0,1)*.90;
    if(weight<.025)continue;
    const h=outfit==="blue"?202:19,ns=outfit==="blue"?Math.max(.34,sat):Math.max(.39,sat);
    const chroma=(1-Math.abs(2*l-1))*ns,xx=chroma*(1-Math.abs((h/60)%2-1)),m=l-chroma/2;
    const rgb=outfit==="blue"?[0,xx,chroma]:[chroma,xx,0];
    for(let k=0;k<3;k++)pixels[i+k]=Math.round(pixels[i+k]*(1-weight)+(rgb[k]+m)*255*weight);
   }
   c.putImageData(data,0,0);const url=canvas.toDataURL("image/webp",.9);paletteCache.set(outfit,url);return url;
  }catch(e){return atlasUrl;}
 }
 function updateNpcArt(){ $("worldScene")?.style.setProperty("--eco-npc-atlas",'url("'+tintAtlas("blue")+'")'); }
 function updateOutfitArt(){skin.style.backgroundImage='url("'+tintAtlas(prefs.outfit)+'")';}
 function setPose(p){
  if(locked)return;
  if(!POSES.includes(p))return;stop();pose=p;gait=0;syncTools();draw();
 }
 function stand(){if(pose!=="stand"){pose="stand";syncTools();}}
 function toggleRun(){runMode=!runMode;syncTools();draw();}
 function setOutfit(o){if(!OUTFITS.includes(o))return;prefs.outfit=o;savePrefs();updateOutfitArt();syncTools();draw();}
 function zoomBy(d){prefs.zoom=clamp(prefs.zoom+Math.sign(d),0,ZOOMS.length-1);savePrefs();syncTools();draw();}
 function importPrefs(raw){prefs=cleanPrefs(raw);savePrefs();updateOutfitArt();syncTools();draw();}
 function setDir(dx,dy){if(Math.hypot(dx*RATIO,dy)>.001)dir=direction(dx,dy);}
 // Keep the original image visible until the optimized sprite atlas has loaded.
 if(typeof Image==="function"){const img=new Image();img.onload=()=>{atlasImage=img;updateOutfitArt();updateNpcArt();sprite.dataset.atlas="ready";};img.src=atlasUrl;}else sprite.dataset.atlas="ready";
 syncTools();
 const raf=typeof root.requestAnimationFrame==="function"?root.requestAnimationFrame.bind(root):null;
 const zoneNames={camp:"營地",trail:"自然步道",view:"觀景區"};
 const zoneName=()=>zoneNames[zone];
 const file=()=>zone==="camp"?campFile:(art==="sea"?"coast-":"forest-")+(zone==="trail"?"trail.webp":"view.webp");
 function draw(){
  if(!sprite)return;
  const w=stage.clientWidth||700,h=stage.clientHeight||w/RATIO;
  if(w!==viewW||h!==viewH||drawnZoom!==prefs.zoom){viewW=w;viewH=h;drawnZoom=prefs.zoom;worldW=Math.max(w,h*RATIO)*ZOOMS[prefs.zoom];worldH=worldW/RATIO;layer.style.width=worldW+"px";layer.style.height=worldH+"px";}
  // Camera follows the world position, clamped to the image edges.
  cameraX=clamp(worldW*pos.x/100-viewW*.5,0,Math.max(0,worldW-viewW));
  cameraY=clamp(worldH*pos.y/100-viewH*.72,0,Math.max(0,worldH-viewH));
  layer.style.transform="translate("+(-cameraX)+"px,"+(-cameraY)+"px)";
  sprite.style.left=pos.x+"%";sprite.style.top=pos.y+"%";
  sprite.style.setProperty("--depth",String(.72+(pos.y-54)*.009));
  sprite.classList.toggle("moving",moving);syncSkin();
  if(route.length){const p=route[route.length-1];target.style.left=p.x+"%";target.style.top=p.y+"%";target.hidden=false;}else target.hidden=true;
  const near=nearby(layout,pos),id=near?.id||"";
  if(id!==focusId){focusId=id;const btn=$("roamAction");btn.disabled=!near;btn.textContent=near?near.label.replace(/^\S+\s/,""):"靠近物件";$("roamHint").textContent=near?"可以互動":"移動至物件附近";for(const el of [markers,ecoMarkers])if(typeof el?.querySelectorAll==="function")el.querySelectorAll("button").forEach(b=>b.classList.toggle("near",b.dataset.site===id));}
 }
 function stop(clearKeys=true){
  route=[];targetSite="";jx=jy=0;if(clearKeys)keys.clear();pointer=null;moving=false;knob.style.transform="translate(-50%,-50%)";draw();
 }
 function setZone(next,spawn){
  zone=next;layout={...getLayout(zone,art),spots:[...getLayout(zone,art).spots]};extra=[];patrolPhase=-Math.PI/2;if(ecoMarkers)ecoMarkers.innerHTML="";targetSite="";route=[];pos=allowed(layout,spawn)?{...spawn}:{...layout.spawn};
  moving=false;pose="stand";gait=0;syncTools();focusId="none";
  stage.dataset.zone=zone;stage.dataset.art=art;
  $("campArt").src="./assets/"+file();$("campArt").alt=opts.campName()+" · "+zoneName()+"遊戲插畫";
  $("campFire").hidden=zone!=="camp";
  markers.innerHTML=layout.spots.map(s=>'<button class="roam-marker" data-site="'+s.id+'" '+(s.id==="fire"?'id="fireHotspot" aria-pressed="false" ':'')+'style="left:'+s.at.x+'%;top:'+s.at.y+'%" onclick="ShanlanVisual.site(\''+s.id+'\')">'+s.label+'</button>').join("");
  $("roamZone").textContent=zoneName();$("roamCounter").textContent=opts.progress();
  draw();opts.onZone?.(zone);
 }
 function setExtraSpots(list){
  const base=getLayout(zone,art),old=extra;
  extra=list.filter(s=>allowed(base,s.at)).map(s=>({...s,at:{...s.at}}));
  for(const s of extra){const prev=old.find(x=>x.id===s.id);if(prev?.patrol&&s.patrol&&allowed(base,prev.at))s.at={...prev.at};}
  layout={...base,spots:[...base.spots,...extra]};
  if(targetSite&&!layout.spots.some(s=>s.id===targetSite)){route=[];targetSite="";}
  if(ecoMarkers)ecoMarkers.innerHTML=extra.map(s=>'<button class="roam-marker eco-marker" data-site="'+s.id+'" data-kind="'+s.kind+'" style="left:'+s.at.x+'%;top:'+s.at.y+'%" onclick="ShanlanVisual.site(\''+s.id+'\')"><span class="eco-actor" aria-hidden="true"></span>'+s.label+'</button>').join("");
  focusId="none";draw();
 }
 function patrol(dt=.18){
  if(locked||document.hidden||!extra.length)return;
  const bounds=stage.getBoundingClientRect();if(bounds.bottom<0||bounds.top>root.innerHeight)return;
  let changed=false;
  for(const s of extra){
   if(!s.patrol||s.id===targetSite||dist(s.at,pos)<10)continue;
   const from=s.patrol[0],to=s.patrol[1],v=(Math.sin(patrolPhase)+1)/2;
   const p=xy(from.x+(to.x-from.x)*v,from.y+(to.y-from.y)*v);
   if(!clear(layout,s.at,p))continue;
   const dx=p.x-s.at.x;s.at=p;changed=true;
   const b=ecoMarkers?.querySelector?.('[data-site="'+s.id+'"]');if(b){b.style.left=p.x+"%";b.style.top=p.y+"%";b.dataset.walk=dx>=0?"right":"left";b.dataset.beat=String((Math.floor(patrolPhase*6)%2+2)%2);}
  }
  // Do not accumulate phase while held for an approaching player, preventing jumps.
  if(changed){patrolPhase+=Math.min(dt,.4)*.65;draw();}
 }
 if(typeof root.setInterval==="function")root.setInterval(()=>patrol(.18),180);
 function setCamp(id,key,img){
  if(id===campId&&art===key)return;
  campId=id;art=key;campFile=img;stop();setZone("camp");
 }
 function input(){
  let x=jx,y=jy;
  if(keys.has("arrowleft")||keys.has("a"))x-=1;if(keys.has("arrowright")||keys.has("d"))x+=1;
  if(keys.has("arrowup")||keys.has("w"))y-=1;if(keys.has("arrowdown")||keys.has("s"))y+=1;
  const n=Math.hypot(x,y);if(n>1){x/=n;y/=n;}return {x,y};
 }
 function tick(dt){
  if(locked)return false;
  const inp=input(),speed=runMode||keys.has("shift")?45:28,old={...pos};let wants=Math.hypot(inp.x,inp.y)>.04;
  if(wants){
   stand();route=[];targetSite="";setDir(inp.x/RATIO,inp.y);pos=advance(layout,pos,inp.x*speed*dt/RATIO,inp.y*speed*dt);
  }else if(route.length){
   stand();let budget=speed*dt;
   while(route.length&&budget>.0001){const next=route[0],d=dist(pos,next);if(d<=budget){pos={...next};route.shift();budget-=d;}else{const t=budget/d;pos=xy(pos.x+(next.x-pos.x)*t,pos.y+(next.y-pos.y)*t);budget=0;}}
  }
  const dx=pos.x-old.x,dy=pos.y-old.y,d=dist(pos,old);if(d>.001){setDir(dx,dy);gait+=d;}
  const now=d>.001;if(now&&!moving)opts.onMove?.();if(!now)gait=0;moving=now;draw();
  return wants||route.length>0;
 }
 function animate(ts){
  frame=0;const dt=last?Math.min((ts-last)/1000,.35):.016;last=ts;
  if(tick(dt)&&raf)frame=raf(animate);else{last=0;moving=false;draw();}
 }
 function wake(){if(raf&&!frame){last=0;frame=raf(animate);}}
 function go(p,siteId=""){
  if(locked)return false;
  targetSite=siteId;route=path(layout,pos,p);if(route.length){stand();opts.onMove?.();draw();wake();}
  else{target.hidden=true;draw();}return route.length>0;
 }
 function goSite(id){if(locked)return false;const s=layout.spots.find(p=>p.id===id);if(!s)return false;if(nearby(layout,pos)?.id===id)return interact();return go(s.at,id);}
 function interact(){
  if(locked)return false;
  const near=nearby(layout,pos);if(!near)return false;
  route=[];targetSite="";moving=false;
  if(near.zone){stop();setZone(near.zone,near.spawn);}
  else opts.onSite(near.id);
  draw();return true;
 }
 function tap(e){
  if(locked)return;
  if(e.target.closest?.("button"))return;
  const r=stage.getBoundingClientRect();if(!worldW||!worldH)return;
  go(xy(clamp((e.clientX-r.left+cameraX)/worldW*100,0,100),clamp((e.clientY-r.top+cameraY)/worldH*100,0,100)));
 }
 function joy(e){
  if(locked)return;
  const r=joystick.getBoundingClientRect(),max=Math.min(r.width,r.height)*.34,dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,len=Math.hypot(dx,dy),scale=Math.min(1,max/Math.max(1,len));
  jx=dx*scale/max;jy=dy*scale/max;
  if(Math.hypot(jx,jy)<.12){jx=jy=0;}knob.style.transform="translate(calc(-50% + "+dx*scale+"px),calc(-50% + "+dy*scale+"px))";route=[];targetSite="";wake();
 }
 joystick.addEventListener?.("pointerdown",e=>{if(locked||pointer!==null)return;e.preventDefault();pointer=e.pointerId;joystick.setPointerCapture?.(pointer);joy(e);});
 joystick.addEventListener?.("pointermove",e=>{if(e.pointerId===pointer){e.preventDefault();joy(e);}});
 const release=e=>{if(e.pointerId!==pointer)return;pointer=null;jx=jy=0;knob.style.transform="translate(-50%,-50%)";wake();};
 for(const t of ["pointerup","pointercancel","lostpointercapture"])joystick.addEventListener?.(t,release);
 stage.addEventListener?.("click",tap);
 const arrows=new Set(["arrowleft","arrowright","arrowup","arrowdown","w","a","s","d"]);
 if(typeof document.addEventListener==="function"){
  document.addEventListener("keydown",e=>{const k=e.key.toLowerCase(),name=e.target?.tagName||"";if(locked||e.altKey||e.ctrlKey||e.metaKey||/INPUT|SELECT|TEXTAREA/.test(name)||e.target?.isContentEditable)return;
   const r=stage.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)return;
   if(k==="e"&&!e.repeat){e.preventDefault();interact();return;}
   if(k==="shift"){keys.add(k);return;}
   if(arrows.has(k)){e.preventDefault();keys.add(k);route=[];targetSite="";wake();}
  });
  document.addEventListener("keyup",e=>{keys.delete(e.key.toLowerCase());});
  document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();});
 }
 root.addEventListener?.("blur",()=>stop());
 root.addEventListener?.("resize",draw);
 if(typeof ResizeObserver!=="undefined")new ResizeObserver(draw).observe(stage);
 return {setCamp,setExtraSpots,patrol,goSite,interact,zoneName,zone:()=>zone,file,updateProgress:()=>{$("roamCounter").textContent=opts.progress();},
  setLocked:on=>{locked=!!on;if(locked)stop();},setPose,toggleRun,setOutfit,zoomBy,importPrefs,preferences:()=>({...prefs}),redraw:draw,
  step:(dx,dy)=>{if(locked)return;stand();route=[];targetSite="";const mult=runMode?1.6:1,q=advance(layout,pos,dx*4*mult,dy*6*mult);if(dist(q,pos)>.001)opts.onMove?.();setDir(dx*4,dy*6);pos=q;draw();},
  state:()=>({zone,pos:{...pos},route:route.map(p=>({...p})),near:nearby(layout,pos)?.id||null,pose,dir:DIRECTIONS[dir],runMode,zoom:ZOOMS[prefs.zoom],outfit:prefs.outfit,extra:extra.map(s=>({id:s.id,at:{...s.at}}))}),tick};
}
root.ShanlanRoamUI={create};
})(typeof window!=="undefined"?window:globalThis);
