const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const source=fs.readFileSync(__dirname+"/index.html","utf8"),scripts=[...source.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);assert.equal(scripts.length,7);
const roamScript=fs.readFileSync(__dirname+"/roam.js","utf8"),campScript=fs.readFileSync(__dirname+"/camp.js","utf8"),ecoScript=fs.readFileSync(__dirname+"/ecology.js","utf8"),visual=fs.readFileSync(__dirname+"/visual.js","utf8"),nodes={},store={};function node(){let set=new Set();return{listeners:{},clientWidth:390,clientHeight:290,getBoundingClientRect(){return {left:0,top:0,width:this.clientWidth,height:this.clientHeight,bottom:this.clientHeight}},addEventListener(k,fn){this.listeners[k]=fn},setPointerCapture(){},innerHTML:"",textContent:"",hidden:false,dataset:{},style:{setProperty(k,v){this[k]=v}},attributes:{},classList:{toggle(k,v){if(v===undefined)v=!set.has(k);v?set.add(k):set.delete(k);return v},contains:k=>set.has(k)},setAttribute(k,v){this.attributes[k]=v},scrollIntoView(){}}}
const ids=[...source.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);for(const k of ids)nodes[k]=node();nodes.fireHotspot=node();nodes.roamJoystick.clientWidth=82;nodes.roamJoystick.clientHeight=82;
let queue=[],clock=0,frameid=0;function frames(n=1000,dt=16){for(let i=0;i<n&&queue.length;i++){const q=queue;queue=[];clock+=dt;q.forEach(f=>f(clock));}}
function load(saved={},custom={}){
 Object.assign(store,saved);queue=[];const ctx={requestAnimationFrame:f=>{queue.push(f);return ++frameid},innerHeight:800,document:{getElementById:k=>nodes[k]},localStorage:{getItem:k=>store[k]||null,setItem:(k,v)=>store[k]=v},confirm:()=>true,alert:()=>{},console,navigator:{},location:{protocol:"file:"}};
 Object.assign(ctx,custom);ctx.window=ctx;vm.createContext(ctx);scripts.forEach(s=>vm.runInContext(s,ctx));vm.runInContext(roamScript,ctx);vm.runInContext(campScript,ctx);vm.runInContext(ecoScript,ctx);vm.runInContext(visual,ctx);vm.runInContext(fs.readFileSync(__dirname+"/base.js","utf8"),ctx);vm.runInContext(fs.readFileSync(__dirname+"/stay.js","utf8"),ctx);vm.runInContext(fs.readFileSync(__dirname+"/explore.js","utf8"),ctx);vm.runInContext(fs.readFileSync(__dirname+"/wild.js","utf8"),ctx);vm.runInContext(fs.readFileSync(__dirname+"/garage.js","utf8"),ctx);vm.runInContext(fs.readFileSync(__dirname+"/travel.js","utf8"),ctx);return ctx;
}
const ctx=load(),run=s=>vm.runInContext(s,ctx),view=()=>run("Phase2Preview.view()"),gear=()=>JSON.parse(store.shanlan_gear_preview_v1),exp=()=>JSON.parse(store.shanlan_phase1_demo_preview);
assert.equal(view().tab,"map");assert.match(nodes.mapApp.innerHTML,/坪林溪畔新手營地/);
run('ShanlanVisual.region("離島")');assert.match(nodes.mapApp.innerHTML,/澎湖蒔裡/);run('ShanlanVisual.select("camp_penghu")');assert.equal(view().longplay.selected.camp,"camp_penghu");assert.match(nodes.sceneLocation.textContent,/澎湖/);assert.equal(nodes.campArt.src,"./assets/sea.webp");run('ShanlanVisual.select("camp_lala")');assert.equal(nodes.campArt.src,"./assets/alpine.webp");run('ShanlanVisual.select("camp_namaxia")');assert.equal(nodes.campArt.src,"./assets/south.webp");run('ShanlanVisual.select("camp_taroko")');assert.equal(nodes.campArt.src,"./assets/east.webp");const sx=parseFloat(nodes.traveler.style.left);run("ShanlanVisual.walk(-1,0)");assert(parseFloat(nodes.traveler.style.left)<sx);
const oldX=nodes.traveler.style.left;run('ShanlanVisual.site("tent")');assert.equal(nodes.traveler.style.left,oldX,"must not teleport");assert(nodes.roamAction.disabled);frames();assert(Math.abs(parseFloat(nodes.traveler.style.left)-29)<.01);assert.equal(nodes.roamAction.disabled,false);run("ShanlanVisual.interact()");assert.match(nodes.sitePanel.innerHTML,/檢查裝備/);
const joystick=nodes.roamJoystick,ev={pointerId:9,clientX:75,clientY:41,preventDefault(){}};const before=parseFloat(nodes.traveler.style.left);joystick.listeners.pointerdown(ev);frames(12);joystick.listeners.pointerup(ev);frames();assert(parseFloat(nodes.traveler.style.left)>before,"joystick movement");
run('ShanlanVisual.site("trail")');frames(100,250);run("ShanlanVisual.interact()");assert.equal(nodes.scenePicture.dataset.zone,"trail");assert.equal(nodes.campArt.src,"./assets/forest-trail.webp");run('ShanlanVisual.site("nature")');frames();run("ShanlanVisual.interact();ShanlanVisual.interact()");assert.equal(run("ShanlanVisual.exportNotes().length"),1);
run('ShanlanVisual.site("view")');frames();run("ShanlanVisual.interact()");assert.equal(nodes.scenePicture.dataset.zone,"view");assert.equal(nodes.campArt.src,"./assets/forest-view.webp");run('ShanlanVisual.site("lookout")');frames();run("ShanlanVisual.interact()");assert.equal(run("ShanlanVisual.exportNotes().length"),2);assert.match(nodes.roamNotesGrid.innerHTML,/太魯閣/);
run('ShanlanVisual.site("trail")');frames();run("ShanlanVisual.interact()");assert.equal(nodes.scenePicture.dataset.zone,"trail");run('ShanlanVisual.site("camp")');frames();run("ShanlanVisual.interact()");assert.equal(nodes.scenePicture.dataset.zone,"camp");
run('ShanlanVisual.select("camp_pinglin");ShanlanVisual.resume();start()');assert(exp().active);assert.equal(view().tab,"exp");assert.equal(nodes.scenePhase.textContent,"1 / 6");assert.equal(gear().travel.type,"exp");assert.equal(nodes.campArt.src,"./assets/camp.webp");assert.equal(nodes.actionDock.hidden,false);assert.match(nodes.actionDock.innerHTML,/現場行動/);run("ShanlanVisual.photo();ShanlanVisual.photo()");assert.equal(run("ShanlanVisual.exportAlbum().length"),1);assert.match(nodes.albumGrid.innerHTML,/坪林溪畔新手營地/);run('ShanlanVisual.site("trail")');frames();run("ShanlanVisual.interact();ShanlanVisual.photo();ShanlanVisual.photo()");assert.equal(run("ShanlanVisual.exportAlbum().length"),2);assert.match(nodes.albumGrid.innerHTML,/forest-trail.webp/);run('ShanlanVisual.site("camp")');frames();run("ShanlanVisual.interact()");
const original=exp().active;const choices=run('(function solve(m){if(m.status==="complete")return [];if(m.status!=="running")return null;for(let i=0;i<3;i++)if(A.feasible(m,i)){const ans=solve(A.apply(m,i));if(ans)return [i,...ans];}return null})(l.active)');assert(choices&&choices.length===6);
const time=new Set(),weather=new Set();for(const i of choices){time.add(nodes.scenePicture.dataset.time);weather.add(nodes.scenePicture.dataset.weather);const token=nodes.actionDock.innerHTML.match(/ShanlanVisual.act\(\d,&quot;([^&]+)&quot;\)/)[1];run("ShanlanVisual.act("+i+","+JSON.stringify(token)+")");run("ShanlanVisual.act("+i+","+JSON.stringify(token)+")");}
assert(time.has("night")&&time.has("dawn"));assert(weather.has("rain"));assert.equal(Object.keys(exp().records).length,1);assert.equal(gear().travel,null);
run('ShanlanVisual.workshop("pack")');assert.match(nodes.gearApp.innerHTML,/行前收納檢查/);assert.equal((nodes.gearApp.innerHTML.match(/class="item-art"/g)||[]).length,9);
run('ShanlanVisual.workshop("food")');assert.equal((nodes.gearApp.innerHTML.match(/class="item-art"/g)||[]).length,16);run('ShanlanGearUI.act({type:"cook",id:"egg_noodle"});ShanlanGearUI.act({type:"pack",id:"egg_noodle"})');assert.equal(gear().packed.egg_noodle,1);
run('ShanlanVisual.toggleFire()');assert.equal(nodes.fireHotspot.attributes["aria-pressed"],"true");
run('Phase2Preview.tab("life");ShanlanLifeUI.act("startRoute",{id:"north_first",vehicle:"transit"})');assert(view().life.route);assert.equal(gear().travel.type,"life");assert.equal(nodes.actionDock.hidden,false);run("ShanlanVisual.photo()");assert.equal(run("ShanlanVisual.exportAlbum().length"),3);const routeChoices=run('(function solve(s){if(!s.route)return s.routeRecords.north_first.completed>0?[]:null;for(let i=0;i<3;i++){const r=ShanlanLifeEngine.evolve(s,{type:"routeChoice",choice:i});if(r.ok){const a=solve(r.state);if(a)return[i,...a]}}return null})(Phase2Preview.view().life)');assert(routeChoices);for(const i of routeChoices){const token=nodes.actionDock.innerHTML.match(/ShanlanVisual.act\(\d,&quot;([^&]+)&quot;\)/)[1];run("ShanlanVisual.act("+i+","+JSON.stringify(token)+")");}assert.equal(view().life.routeRecords.north_first.completed,1);assert.equal(gear().travel,null);
const restored=load({...store});assert.equal(vm.runInContext("Object.keys(Phase2Preview.view().longplay.records).length",restored),1);assert.equal(vm.runInContext("Phase2Preview.view().life.routeRecords.north_first.completed",restored),1);
assert.equal(vm.runInContext("Phase2Preview.view().gear.packed.egg_noodle",restored),1);
assert.equal(vm.runInContext("ShanlanVisual.exportAlbum().length",restored),3);assert.equal(vm.runInContext("ShanlanVisual.exportNotes().length",restored),2);run('ShanlanVisual.importAlbum([{camp:"bad",time:"day",weather:"clear",season:0}])');assert.equal(run("ShanlanVisual.exportAlbum().length"),0);console.log("PASS: V1.6.1 actual scripts VM: continuous auto-walk, joystick, proximity, connected zones, notes and photos, actual scene action, album deduplication, map pins, region, 6 action expedition, day to night to dawn and rain, asset classes, cooking, fire, life route, existing save keys and reload.");
const p0=cmd=>vm.runInContext(cmd,restored),p0state=()=>p0("ShanlanVisual.characterState()");
assert.deepEqual(Array.from(p0('[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]].map(([x,y])=>ShanlanRoamEngine.DIRECTIONS[ShanlanRoamEngine.direction(x,y)])')),["E","SE","S","SW","W","NW","N","NE"]);
p0('ShanlanVisual.pose("sit")');assert.equal(p0state().pose,"sit");assert.equal(nodes.travelerSkin.style.backgroundPosition,"25% 100%");p0('ShanlanVisual.pose("crouch")');assert.equal(p0state().pose,"crouch");p0('ShanlanVisual.pose("sleep")');assert.equal(nodes.travelerSkin.style.backgroundPosition,"50% 100%");assert.equal(p0state().pose,"sleep");
p0('ShanlanVisual.walk(-1,0)');assert.equal(p0state().pose,"stand");assert.equal(p0state().dir,"W");
p0('ShanlanVisual.select("camp_shimen");ShanlanVisual.select("camp_pinglin")');
let x0=p0state().pos.x;p0('ShanlanVisual.walk(1,0)');let walking=p0state().pos.x-x0;
p0('ShanlanVisual.select("camp_shimen");ShanlanVisual.select("camp_pinglin");ShanlanVisual.run()');x0=p0state().pos.x;p0('ShanlanVisual.walk(1,0)');let running=p0state().pos.x-x0;
assert(running>walking*1.5,"Running faster");p0('ShanlanVisual.run()');
// Validate analog and automatic path speed without using discrete movement.
p0('ShanlanVisual.select("camp_shimen");ShanlanVisual.select("camp_pinglin")');x0=p0state().pos.x;nodes.roamJoystick.listeners.pointerdown(ev);frames(10,16);nodes.roamJoystick.listeners.pointerup(ev);frames();const analogWalk=p0state().pos.x-x0;
p0('ShanlanVisual.select("camp_shimen");ShanlanVisual.select("camp_pinglin");ShanlanVisual.run()');x0=p0state().pos.x;nodes.roamJoystick.listeners.pointerdown(ev);frames(10,16);nodes.roamJoystick.listeners.pointerup(ev);frames();const analogRun=p0state().pos.x-x0;
assert(analogRun>analogWalk*1.5,"Analog running faster");p0('ShanlanVisual.run()');
const w0=parseFloat(nodes.worldLayer.style.width);p0('ShanlanVisual.zoom(1)');assert.equal(p0state().zoom,1.45);assert(parseFloat(nodes.worldLayer.style.width)>w0);p0('ShanlanVisual.zoom(1);ShanlanVisual.zoom(1)');assert.equal(p0state().zoom,1.7);assert.equal(nodes.roamZoomIn.disabled,true);p0('ShanlanVisual.zoom(-1)');
p0('ShanlanVisual.outfit("blue")');assert.equal(nodes.traveler.dataset.outfit,"blue");assert.equal(JSON.parse(store.shanlan_visual_character_v1).outfit,"blue");
p0('ShanlanVisual.full()');assert(nodes.worldScene.classList.contains("play-focus"));p0('ShanlanVisual.full()');assert(!nodes.worldScene.classList.contains("play-focus"));
const final=load({...store});assert.equal(vm.runInContext("ShanlanVisual.exportCharacter().outfit",final),"blue");assert.equal(vm.runInContext("ShanlanVisual.exportCharacter().zoom",final),2);
vm.runInContext('ShanlanVisual.importCharacter({outfit:"invalid",zoom:999})',final);assert.equal(vm.runInContext("ShanlanVisual.exportCharacter().outfit",final),"olive");assert.equal(vm.runInContext("ShanlanVisual.exportCharacter().zoom",final),1);
console.log("PASS: V1.7.0 compass 8, all poses, move returns to standing, faster run (both discrete and analog), camera zoom limits, outfit selection, fullscreen CSS fallback, preferences persistence and validation");

// Synthetic pixel fixture: verify selective tint preserves flesh tones and transparent pixels.
const px=new Uint8ClampedArray(800*880*4),at=(x,y)=>(y*800+x)*4;
px.set([105,99,60,255],at(70,90));px.set([236,187,152,255],at(80,90));px.set([105,99,60,0],at(90,90));px.set([105,99,60,255],at(100,180));
const beforeTint=px.slice(),fakeCanvas={getContext(){return{drawImage(){},getImageData(){return{data:px}},putImageData(){}}},toDataURL(){return "data:image/webp;base64,test"}};
class FakeImage{constructor(){this.naturalWidth=800;this.naturalHeight=880;}set src(v){this.onload?.();}}
const tc=load({shanlan_visual_character_v1:JSON.stringify({outfit:"olive",zoom:1})},{Image:FakeImage,document:{getElementById:k=>nodes[k],createElement:()=>fakeCanvas}});
vm.runInContext('ShanlanVisual.outfit("blue")',tc);
assert(px[at(70,90)+2]>beforeTint[at(70,90)+2]);
for(const [x,y] of [[80,90],[90,90],[100,180]])assert.deepEqual(px.slice(at(x,y),at(x,y)+4),beforeTint.slice(at(x,y),at(x,y)+4));
assert.match(nodes.travelerSkin.style.backgroundImage,/data:image\/webp/);console.log("PASS: selective cloth tint changes olive fabric, preserves skin/transparent/non-torso sample pixels");
// Full P1 test against actual embedded engines and UI controller.
for(const k of Object.keys(store))delete store[k];
let simNow=1798272000000;
class SimDate extends Date{static now(){return simNow;}}
const pc=load({}, {Date:SimDate}),prun=s=>vm.runInContext(s,pc),pv=()=>prun("Phase2Preview.view()"),pt=()=>prun("ShanlanVisual.campTaskState()"),pf=()=>prun("ShanlanVisual.exportCampTasks()");
const paction=a=>prun("ShanlanVisual.campAction("+JSON.stringify(a)+")");
function moveTo(id){prun("ShanlanVisual.site("+JSON.stringify(id)+")");frames(500,200);prun("ShanlanVisual.interact()");}
function startTask(kind){prun("ShanlanVisual.startTask("+JSON.stringify(kind)+")");assert.equal(pt().kind,kind);}
moveTo("tent");assert.match(nodes.sitePanel.innerHTML,/搭設帳篷/);
startTask("tent");assert.equal(nodes.campTaskOverlay.hidden,false);const prevPos=JSON.stringify(prun("ShanlanVisual.characterState().pos"));prun("ShanlanVisual.walk(1,0)");assert.equal(JSON.stringify(prun("ShanlanVisual.characterState().pos")),prevPos);
paction({type:"tap",id:"stake0"});assert.equal(pt().moves.length,0);
for(const id of ["spread","poleL","poleR","stake0","stake1","stake2","stake3"])paction({type:"tap",id});
assert(pt().done);assert.equal(pf().length,1);assert.match(nodes.campTaskOverlay.innerHTML,/四角固定完成/);paction({type:"close"});assert(nodes.campTaskOverlay.hidden);
startTask("tent");for(const id of ["spread","poleL","poleR","stake0","stake1","stake2","stake3"])paction({type:"tap",id});assert.equal(pf().length,1);paction({type:"close"});
startTask("pack");paction({type:"packDone"});assert(!pt().done);for(const id of pt().items)paction({type:"tap",id});paction({type:"packDone"});assert(pt().done);assert.equal(pf().length,2);paction({type:"close"});
moveTo("fire");assert.match(nodes.sitePanel.innerHTML,/生火挑戰/);startTask("fire");paction({type:"tap",id:"light"});assert.equal(pt().moves.length,0);for(const id of ["wood0","wood1","wood2","light"])paction({type:"tap",id});assert(pt().done);assert.equal(pf().length,3);assert(nodes.campFire.classList.contains("on"));paction({type:"close"});
moveTo("food");startTask("cook");paction({type:"recipe",id:"egg_noodle",mode:"cook"});assert.equal(pt().stage,"ingredients");paction({type:"ingredient",id:"beans"});assert.equal(Object.keys(pt().added).length,0);
paction({type:"ingredient",id:"egg"});paction({type:"ingredient",id:"noodle"});assert.equal(pt().stage,"ready");
const initialGear=JSON.parse(JSON.stringify(pv().gear));paction({type:"heatStart"});const base=simNow;simNow=base+550;paction({type:"heatHit"});assert.equal(pt().hits,1);paction({type:"heatHit"});assert.equal(pt().hits,1,"cannot score twice in a single pass");simNow=base+1650;paction({type:"heatHit"});simNow=base+2750;paction({type:"heatHit"});assert(pt().done);assert.equal(pv().gear.ingredients.noodle,initialGear.ingredients.noodle-1);assert.equal(pv().gear.inventory.stove_base,initialGear.inventory.stove_base-1);assert.equal(pv().gear.meals.egg_noodle,1);assert.equal(pf().length,4);paction({type:"close"});
// Real field cooking from packed ingredients and actual one-meal-per-step limit.
prun('ShanlanGearUI.act({type:"packIngredient",id:"noodle"});ShanlanGearUI.act({type:"packIngredient",id:"egg"})');assert.equal(pv().gear.fieldPacked.noodle,1);
assert.equal(prun("ShanlanGearEngine.loadout(Phase2Preview.view().gear).ok"),true);
prun('ShanlanVisual.select("camp_ershui");ShanlanVisual.resume();start()');assert(pv().longplay.active);
moveTo("food");startTask("cook");assert.match(nodes.campTaskOverlay.innerHTML,/暖心蛋麵/);
paction({type:"recipe",id:"egg_noodle",mode:"cookCamp"});paction({type:"ingredient",id:"noodle"});paction({type:"ingredient",id:"egg"});paction({type:"heatStart"});
const b2=simNow;for(const delta of [550,1650,2750]){simNow=b2+delta;paction({type:"heatHit"});}
assert(pt().done);assert.equal(pv().gear.ingredients.noodle,0);assert.equal(pv().gear.fieldPacked.noodle,undefined);assert.equal(pv().gear.travel.lastMealStep,pv().longplay.active.step);
assert.equal(pv().gear.meals.egg_noodle,1,"field cooking directly consumed, no duplicate meal stock");assert.equal(pf().length,5);paction({type:"close"});
startTask("cook");assert.match(nodes.campTaskOverlay.innerHTML,/目前無可製作/);paction({type:"close"});
assert.equal(prun('Phase2Preview.campMeal("egg_noodle","cookCamp",Phase2Preview.mealContext()).ok'),false);
prun('ShanlanVisual.importCampTasks([...ShanlanVisual.exportCampTasks(),{camp:"bad",kind:"tent"},{camp:"camp_pinglin",kind:"tent"}])');assert.equal(pf().length,5);
const reloadP1=load({...store});assert.equal(vm.runInContext("ShanlanVisual.exportCampTasks().length",reloadP1),5);assert.equal(vm.runInContext("Phase2Preview.view().gear.ingredients.noodle||0",reloadP1),0);
console.log("PASS: all four interactive tasks, proximity and movement lock, wrong actions rejected, distinct timing beats, actual ingredient and durability consumption, real field cooking and meal limit, deduplicated records and reload.");
// P2 integration: actual interactive world travel, NPC patrol, cleanup, key conditions, persistence.
for(const k of Object.keys(store))delete store[k];
const ec=load({}, {Date:SimDate});const er=s=>vm.runInContext(s,ec);
const moveEco=id=>{er("ShanlanVisual.site("+JSON.stringify(id)+")");frames(500,100);er("ShanlanVisual.interact()");};
const ecoAction=a=>er("ShanlanVisual.ecoAction("+JSON.stringify(a)+")");
const ecoRows=()=>er("ShanlanVisual.exportEcology()");
const snap=()=>er("ShanlanVisual.characterState()");
const prevNpc=snap().extra.find(s=>s.id==="eco_npc").at.x;
er("for(let i=0;i<20;i++)ShanlanVisual.ecoPatrol(.18)");assert(snap().extra.find(s=>s.id==="eco_npc").at.x>prevNpc);
assert.equal(ecoRows().length,0);assert.equal(er("ShanlanVisual.ecoState()"),null);
moveEco("eco_npc");assert.match(nodes.ecoOverlay.innerHTML,/阿溪/);const prevEc=JSON.stringify(snap().pos);
er("ShanlanVisual.walk(1,0)");assert.equal(JSON.stringify(snap().pos),prevEc);
ecoAction("observe");assert.equal(ecoRows().length,0);ecoAction("accept");assert.equal(ecoRows()[0].met,true);ecoAction("accept");ecoAction("close");assert.equal(nodes.ecoOverlay.hidden,true);
moveEco("trail");assert.equal(snap().zone,"trail");assert.match(nodes.ecoMarkers.innerHTML,/藍鵲/);
moveEco("eco_wild");ecoAction("observe");ecoAction("close");assert.equal(ecoRows()[0].day,true);assert.equal(ecoRows()[0].night,false);
for(const k of ["paper","bottle","wrapper"]){moveEco("eco_litter_"+k);ecoAction("collect");ecoAction("close");assert(!snap().extra.some(s=>s.id==="eco_litter_"+k));}
assert.equal(ecoRows()[0].litter.length,3);moveEco("view");assert.equal(snap().zone,"view");assert.match(nodes.ecoMarkers.innerHTML,/溪光茶影/);
moveEco("eco_secret");ecoAction("sketch");ecoAction("close");assert.equal(ecoRows()[0].secret,true);assert.equal(nodes.ecoCount.textContent,"4 / 100");
// Start actual expedition and advance to night; existing travel logic remains authoritative for time.
er('ShanlanVisual.resume();start()');const nightPlan=er('(function solve(m){if(m.status==="complete")return [];if(m.status!=="running")return null;for(let i=0;i<3;i++)if(A.feasible(m,i)){const a=solve(A.apply(m,i));if(a)return[i,...a]}return null})(l.active)');assert(nightPlan);
for(const i of nightPlan){if(nodes.scenePicture.dataset.time==="night")break;const tok=nodes.actionDock.innerHTML.match(/ShanlanVisual.act\(\d,&quot;([^&]+)&quot;\)/)[1];er("ShanlanVisual.act("+i+","+JSON.stringify(tok)+")");}
assert.equal(nodes.scenePicture.dataset.time,"night");
if(snap().zone==="camp")moveEco("trail");else if(snap().zone==="view")moveEco("trail");
assert.match(nodes.ecoMarkers.innerHTML,/樹蛙/);moveEco("eco_wild");ecoAction("observe");ecoAction("close");
assert.equal(ecoRows()[0].night,true);assert.equal(nodes.ecoCount.textContent,"5 / 100");
const recovered=load({...store});assert.equal(vm.runInContext("ShanlanEcologyEngine.score(ShanlanVisual.exportEcology())",recovered),5);
assert.match(nodes.ecoRecords.innerHTML,/溪光茶影/);
console.log("PASS: V1.9.0 actual UI NPC patrol, route navigation and lock, day/night ecology, three unique cleanup objects, secret unlock, old-save integration and reload.");

// Phase 10 uses the actual UI bridge, export data, and original persistence keys.
for(const k of Object.keys(store))delete store[k];
const bc=load({}, {setTimeout:f=>{f();return 1},clearInterval:()=>{},setInterval:()=>1});
const br=s=>vm.runInContext(s,bc);
br('Phase2Preview.tab("base")');assert.equal(br('Phase2Preview.view().tab'),"base");assert(nodes.worldScene.hidden);assert.match(nodes.baseApp.innerHTML,/山嵐基地/);
br('ShanlanBaseUI.act("new:tent");ShanlanBaseUI.tile(1,0)');assert.equal(br('ShanlanBaseUI.exportState().items.length'),1);
br('ShanlanBaseUI.act("new:table");ShanlanBaseUI.tile(2,1)');assert.equal(br('ShanlanBaseUI.exportState().items.length'),2);
br('ShanlanBaseUI.act("inspect:i0");ShanlanBaseUI.act("store")');assert.equal(br('ShanlanBaseUI.exportState().items.find(x=>x.kind==="tent").x'),null);
br('ShanlanBaseUI.act("stored:i0");ShanlanBaseUI.tile(2,0)');assert.equal(br('ShanlanBaseUI.exportState().items.find(x=>x.kind==="tent").x'),2);
br('ShanlanBaseUI.act("pane:social")');assert.match(nodes.baseApp.innerHTML,/露友聯絡簿/);br('ShanlanVisual.importEcology([{camp:"camp_pinglin",met:true,day:true,night:true,litter:["paper","bottle","wrapper"],secret:true}]);ShanlanBaseUI.render();ShanlanBaseUI.act("host");ShanlanBaseUI.act("team")');assert.equal(br('ShanlanBaseUI.exportState().guests.length'),1);assert.equal(br('ShanlanBaseUI.exportState().team.length'),1);
br('ShanlanBaseUI.act("pane:drive");ShanlanBaseUI.act("drive:moto");ShanlanBaseUI.act("gas");ShanlanBaseUI.act("brake")');assert.match(nodes.baseApp.innerHTML,/封閉練習場/);
br('Phase2Preview.tab("map")');assert(!nodes.worldScene.hidden);assert(nodes.baseApp.hidden);
const br2=load({...store});assert.equal(vm.runInContext('ShanlanBaseUI.exportState().items.length',br2),2);assert.equal(vm.runInContext('ShanlanBaseUI.exportState().guests.length',br2),1);
console.log("PASS: V2.0.0 live script navigation, placement, storage, social and team unlock, training, base persistence, map restoration.");

// Phase 11: travel bridge shares persisted life stats, progress and arrival with original game.
for(const k of Object.keys(store))delete store[k];
const wc=load({}, {setTimeout:f=>{f();return 1},clearTimeout:()=>{},cancelAnimationFrame:()=>{},setInterval:()=>1});
const wr=s=>vm.runInContext(s,wc);
wr('Phase2Preview.tab("travel")');assert.equal(wr('Phase2Preview.view().tab'),"travel");assert(nodes.worldScene.hidden);assert.match(nodes.travelApp.innerHTML,/北境茶山小鎮/);
wr('ShanlanWorldUI.plan("camp_pinglin")');assert.match(nodes.travelApp.innerHTML,/搭車出發/);
const fund=wr('Phase2Preview.view().life.stats.fund');
wr('ShanlanWorldUI.act("start")');assert(wr('ShanlanWorldUI.exportState().active'));assert(wr('Phase2Preview.view().life.stats.fund')<fund);
const after=wr('Phase2Preview.view().life.stats.fund');
wr('Phase2Preview.tab("gear")');assert.equal(wr('Phase2Preview.view().tab'),"travel");
wr('ShanlanWorldUI.act("drive:go")');frames(160,100);
assert.equal(wr('ShanlanWorldUI.exportState().location'),"camp_pinglin");
assert.equal(wr('Phase2Preview.view().life.stats.fund'),after);
assert.equal(wr('ShanlanWorldUI.stamps()'),1);
wr('ShanlanWorldUI.act("camp")');assert.equal(wr('Phase2Preview.view().tab'),"map");assert.equal(wr('Phase2Preview.view().longplay.selected.camp'),"camp_pinglin");assert.match(nodes.sceneMeta.textContent,/白天|黃昏|夜晚|清晨/);
wr('Phase2Preview.tab("travel");ShanlanWorldUI.plan("hub_north");ShanlanWorldUI.act("start");ShanlanWorldUI.act("drive:go")');frames(30,100);
const beforeReload=wr('ShanlanWorldUI.exportState().active.dist');assert(beforeReload>0);
const charged=wr('Phase2Preview.view().life.stats.fund');
const reloadWorld=load({...store},{setTimeout:f=>{f();return 1},clearTimeout:()=>{},cancelAnimationFrame:()=>{},setInterval:()=>1});
const xw=s=>vm.runInContext(s,reloadWorld);
assert.equal(xw('Phase2Preview.view().tab'),"travel");assert.equal(xw('ShanlanWorldUI.exportState().active.dist'),beforeReload);assert.equal(xw('Phase2Preview.view().life.stats.fund'),charged);
xw('ShanlanWorldUI.act("drive:go")');frames(180,100);
assert.equal(xw('ShanlanWorldUI.exportState().location'),"hub_north");assert.equal(xw('Phase2Preview.view().life.stats.fund'),charged);
console.log("PASS: V2.1.0 real script bridge: shared travel funds, arrival, existing camp entry, climate, route persistence and resume without duplicate charge.");

// V2.2.0: exercise real bridge, existing V2.1 persisted funds and all lodging commands.
// Reload test has arrived at north hub; use actual travel engine to arrive again.
xw('Phase2Preview.tab("travel");ShanlanWorldUI.plan("camp_pinglin");ShanlanWorldUI.act("start");ShanlanWorldUI.act("drive:go")');frames(240,100);
assert.equal(xw('ShanlanWorldUI.exportState().location'),"camp_pinglin");
xw('ShanlanWorldUI.act("pane:stay")');assert.match(nodes.travelApp.innerHTML,/報到並開始露營/);
let prevFund=xw('Phase2Preview.view().life.stats.fund');
xw('ShanlanWorldUI.act("stay:checkin")');assert(xw('ShanlanWorldUI.exportState().stay.active'));
assert.equal(xw('Phase2Preview.view().life.stats.fund'),prevFund-15);
for(const [idx,k] of ["tent","table","lantern"].entries())xw('ShanlanWorldUI.act("stay:select:'+k+'");ShanlanWorldUI.act("stay:tile:'+idx+'")');
xw('ShanlanWorldUI.act("stay:buy:canopy");ShanlanWorldUI.act("stay:select:canopy");ShanlanWorldUI.act("stay:tile:3")');
assert.equal(xw('Phase2Preview.view().life.stats.fund'),prevFund-60);
assert.equal(xw('ShanlanWorldUI.exportState().stay.active.slots.filter(Boolean).length'),4);
xw('ShanlanWorldUI.act("stay:pane:life");ShanlanWorldUI.act("stay:meal")');
const sr=xw('ShanlanWorldUI.exportState()'),supply=sr.supplies;
xw('ShanlanWorldUI.act("stay:meal")');assert.equal(xw('ShanlanWorldUI.exportState().supplies'),supply);
xw('ShanlanWorldUI.act("stay:npc");ShanlanWorldUI.act("stay:chat")');
while(xw('ShanlanWorldEngine.climate(ShanlanWorldUI.exportState()).hour')<18)xw('ShanlanWorldUI.act("stay:wait")');
xw('ShanlanWorldUI.act("stay:sleep")');assert.equal(xw('ShanlanWorldUI.exportState().stay.active.nights'),1);
const afterNight=xw('Phase2Preview.view().life.stats.fund');assert.equal(afterNight,prevFund-68);
xw('ShanlanWorldUI.plan("hub_north");ShanlanWorldUI.act("start")');assert.equal(xw('ShanlanWorldUI.exportState().active'),null);assert.match(nodes.travelApp.innerHTML,/請先收帳撤營/);
const stayReload=load({...store},{setTimeout:f=>{f();return 1},clearTimeout:()=>{},cancelAnimationFrame:()=>{},setInterval:()=>1});
const sxr=s=>vm.runInContext(s,stayReload);
assert.equal(sxr('Phase2Preview.view().tab'),"travel");
assert.equal(sxr('ShanlanWorldUI.exportState().stay.active.nights'),1);
assert.equal(sxr('Phase2Preview.view().life.stats.fund'),afterNight);
assert.match(nodes.travelApp.innerHTML,/專屬營位/);
while(sxr('ShanlanWorldUI.exportState().stay.active.tidy')<80)sxr('ShanlanWorldUI.act("stay:clean")');
sxr('ShanlanWorldUI.act("stay:checkout")');assert.equal(sxr('ShanlanWorldUI.exportState().stay.active'),null);
assert(sxr('ShanlanWorldUI.exportState().stay.sites.camp_pinglin.badges.includes("clean")'));
assert.equal(sxr('Phase2Preview.view().life.stats.fund'),afterNight);
assert(sxr('ShanlanWorldUI.exportState().stay.kit.includes("canopy")'));
sxr('Phase2Preview.tab("base")');assert.match(nodes.baseApp.innerHTML,/山嵐基地/);
console.log("PASS: V2.2.0 actual JS UI bridge, V2.1→V2.2 persistence, campsite transactions, placement, consumption, night, lock on departure, reload, cleanup, badge to base.");

// V2.3.0 actual bridge, walkable terrain discovery, room entry, shared services and save compatibility.
sxr('Phase2Preview.tab("travel");ShanlanWorldUI.act("pane:explore")');assert.match(nodes.travelApp.innerHTML,/山海漫遊/);
assert.equal(sxr('ShanlanExploreEngine.total'),120);
let iniMood=sxr('Phase2Preview.view().life.stats.mood');
sxr('ShanlanExploreUI.focus("bridge")');frames(450,100);
assert.equal(sxr('ShanlanExploreUI.debug().near'),"bridge");
sxr('ShanlanExploreUI.interact()');assert.equal(sxr('ShanlanWorldUI.exportState().explore.found.camp_pinglin.length'),1);
assert.equal(sxr('Phase2Preview.view().life.stats.mood'),Math.min(100,iniMood+3));
sxr('ShanlanExploreUI.focus("lodge")');frames(450,100);
assert.equal(sxr('ShanlanExploreUI.debug().near'),"lodge");
sxr('ShanlanExploreUI.interact()');assert.equal(sxr('ShanlanExploreUI.debug().room'),"lodge");
assert.equal(sxr('ShanlanWorldUI.exportState().explore.found.camp_pinglin.length'),2);
sxr('ShanlanExploreUI.exitRoom()');assert.equal(sxr('ShanlanExploreUI.debug().room'),null);
const persistedExplore=sxr('ShanlanWorldUI.exportState().explore');
assert.equal(persistedExplore.positions.camp_pinglin.x,sxr('ShanlanExploreEngine.map("camp_pinglin").spots.find(p=>p.id==="lodge").x'));
const roamReload=load({...store},{setTimeout:f=>{f();return 1},clearTimeout:()=>{},cancelAnimationFrame:()=>{},setInterval:()=>1});
const r23=s=>vm.runInContext(s,roamReload);
r23('Phase2Preview.tab("travel");ShanlanWorldUI.act("pane:explore")');
assert.equal(r23('ShanlanWorldUI.exportState().explore.found.camp_pinglin.length'),2);
assert.equal(r23('ShanlanWorldUI.exportState().explore.positions.camp_pinglin.x'),persistedExplore.positions.camp_pinglin.x);
r23('ShanlanWorldUI.act("pane:route");ShanlanWorldUI.plan("hub_north");ShanlanWorldUI.act("start");ShanlanWorldUI.act("drive:go")');
frames(240,100);assert.equal(r23('ShanlanWorldUI.exportState().location'),"hub_north");
r23('ShanlanWorldUI.act("pane:explore");ShanlanExploreUI.focus("market")');frames(450,100);
assert.equal(r23('ShanlanExploreUI.debug().near'),"market");r23('ShanlanExploreUI.interact();ShanlanExploreUI.roomCounter()');
const beforeRoom=r23('Phase2Preview.view().life.stats.fund'),beforeSup=r23('ShanlanWorldUI.exportState().supplies');
r23('ShanlanExploreUI.roomService()');assert.equal(r23('Phase2Preview.view().life.stats.fund'),beforeRoom-16);assert.equal(r23('ShanlanWorldUI.exportState().supplies'),beforeSup+1);
r23('ShanlanExploreUI.exitRoom();ShanlanWorldUI.act("pane:route")');assert.equal(r23('ShanlanExploreUI.debug().visible'),false);
console.log("PASS V2.3.0: real UI bridge walking, discovery, lodge, position save/reload, town interior and payment using shared funds; departure preserved.");

// V2.4 real bridge: walk to resident, accept, walk to job location, receive verified funds exactly once.
r23('ShanlanWorldUI.act("pane:explore")');
assert.match(nodes.travelApp.innerHTML,/地方生活委託/);
assert.equal(r23('ShanlanExploreUI.debug().people.length'),3);
let oldCounter=nodes.headMood.textContent;let jobFund=r23('Phase2Preview.view().life.stats.fund'),jobEnergy=r23('Phase2Preview.view().life.stats.energy');
r23('ShanlanExploreUI.npcAction("keeper")');frames(450,100);r23('ShanlanExploreUI.npcAction("keeper")');
assert.equal(r23('ShanlanWorldUI.exportState().work.active.role'),"keeper");
assert.equal(r23('Phase2Preview.view().life.stats.fund'),jobFund);
r23('ShanlanExploreUI.workFinish()');frames(450,100);r23('ShanlanExploreUI.workFinish()');
assert.equal(r23('ShanlanWorldUI.exportState().work.completed'),1);
assert(r23('Phase2Preview.view().life.stats.fund')>jobFund);
assert.equal(r23('Phase2Preview.view().life.stats.energy'),jobEnergy-8);assert.equal(nodes.headMood.textContent,oldCounter);
const paid=r23('Phase2Preview.view().life.stats.fund');
assert.equal(r23('Phase2Preview.worldWork("finish","keeper",{x:5,y:18}).ok'),false);
assert.equal(r23('Phase2Preview.view().life.stats.fund'),paid);
const reload24=load({...store},{setTimeout:f=>{f();return 1},clearTimeout:()=>{},cancelAnimationFrame:()=>{},setInterval:()=>1});
assert.equal(vm.runInContext('ShanlanWorldUI.exportState().work.completed',reload24),1);
assert.equal(vm.runInContext('Phase2Preview.view().life.stats.fund',reload24),paid);
console.log("PASS V2.4 live UI bridge: local residents, accept/finish after walking, verified shared funds, stamina, duplicate rejection and persistence.");

// V2.5 actual UI: walk to harvest plot, collect ingredients, cook, eat, fulfill a local order, persist.
r23('ShanlanWorldUI.act("pane:explore");ShanlanExploreUI.wildTab("harvest")');
assert.match(nodes.travelApp.innerHTML,/山野生活/);
const beforeWild=r23('Phase2Preview.view().life.stats.energy');
r23('ShanlanExploreUI.wildAction("gather","g0")');frames(450,100);r23('ShanlanExploreUI.wildAction("gather","g0")');
assert.equal(r23('ShanlanWorldUI.exportState().wild.bag.herb'),2);
assert.equal(r23('Phase2Preview.view().life.stats.energy'),beforeWild-4);
r23('ShanlanExploreUI.wildAction("gather","g1")');frames(450,100);r23('ShanlanExploreUI.wildAction("gather","g1")');
r23('ShanlanExploreUI.wildTab("cook");ShanlanExploreUI.wildAction("cook","tisane")');frames(450,100);r23('ShanlanExploreUI.wildAction("cook","tisane")');
assert.equal(r23('ShanlanWorldUI.exportState().wild.bag.tisane'),1);
assert.equal(r23('ShanlanWorldUI.exportState().wild.bag.herb'),1);
r23('ShanlanExploreUI.wildAction("eat","tisane")');assert(!r23('ShanlanWorldUI.exportState().wild.bag.tisane'));
const todayDish=r23('ShanlanWildEngine.order(ShanlanWorldUI.exportState()).recipe');
r23('ShanlanExploreUI.wildAction("cook",'+JSON.stringify(todayDish)+')');
assert.equal(r23('ShanlanWorldUI.exportState().wild.bag['+JSON.stringify(todayDish)+']'),1);
const orderFund=r23('Phase2Preview.view().life.stats.fund');
r23('ShanlanExploreUI.wildTab("trade");ShanlanExploreUI.wildAction("serve",'+JSON.stringify(todayDish)+')');
assert.equal(r23('ShanlanWorldUI.exportState().wild.served'),1);assert(r23('Phase2Preview.view().life.stats.fund')>orderFund);
const afterOrder=r23('Phase2Preview.view().life.stats.fund');assert.equal(r23('Phase2Preview.worldWild("serve",'+JSON.stringify(todayDish)+',{x:10,y:10}).ok'),false);
assert.equal(r23('Phase2Preview.view().life.stats.fund'),afterOrder);
const reload25=load({...store},{setTimeout:f=>{f();return 1},clearTimeout:()=>{},cancelAnimationFrame:()=>{},setInterval:()=>1});
assert.equal(vm.runInContext('ShanlanWorldUI.exportState().wild.served',reload25),1);
assert.equal(vm.runInContext('Phase2Preview.view().life.stats.fund',reload25),afterOrder);
assert.equal(vm.runInContext('ShanlanWorldUI.exportState().work.completed',reload25),1);
console.log("PASS V2.5: real UI, walk to collection, inventory, cook, meal restoration, order and income, duplicate rejection, existing work and reload.");

// V2.6 real script bridge: garage purchases, rent, route quote, paid trip checkpoint and joystick.
const r26=s=>vm.runInContext(s,reload25);
r26('Phase2Preview.tab("travel");ShanlanWorldUI.act("pane:garage")');assert.match(nodes.travelApp.innerHTML,/我的露營機車/);
const f26=r26('Phase2Preview.view().life.stats.fund');
r26('ShanlanWorldUI.act("garage:rental");ShanlanWorldUI.act("garage:buy:tool");ShanlanWorldUI.act("garage:pack:tool")');
assert.equal(r26('Phase2Preview.view().life.stats.fund'),f26-40);
assert(r26('ShanlanWorldUI.exportState().garage.rental&&ShanlanWorldUI.exportState().garage.packed.includes("tool")'));
r26('ShanlanWorldUI.act("garage:tour:river");ShanlanWorldUI.act("garageNext")');
assert.match(nodes.travelApp.innerHTML,/騎機車出發/);
const fare26=r26('ShanlanWorldEngine.quote(ShanlanWorldUI.exportState(),"camp_pinglin","moto",Phase2Preview.view().life.owned,[]).cost');
r26('ShanlanWorldUI.act("start")');assert.equal(r26('Phase2Preview.view().life.stats.fund'),f26-40-fare26);
assert(r26('ShanlanWorldUI.exportState().active.ride.rented'));
let re26=load({...store},{setTimeout:f=>{f();return 1},clearTimeout:()=>{},cancelAnimationFrame:()=>{},setInterval:()=>1});const rr26=s=>vm.runInContext(s,re26);
assert.equal(rr26('Phase2Preview.view().life.stats.fund'),f26-40-fare26);assert(rr26('ShanlanWorldUI.exportState().active.ride.rented'));
rr26('ShanlanWorldUI.act("cancel")');assert.equal(rr26('ShanlanWorldUI.exportState().location'),"hub_north");
nodes.expTerrain=node();nodes.expTerrain.getContext=()=>null;nodes.expJoystick=node();nodes.expJoystick.clientWidth=100;nodes.expJoystick.clientHeight=100;nodes.expJoystickKnob=node();
rr26('ShanlanWorldUI.act("pane:explore");ShanlanExploreUI.immersive()');assert.match(nodes.travelApp.innerHTML,/class="exp-immersive"/);
const d26=rr26('(()=>{const p=ShanlanExploreUI.debug().pos,m=ShanlanExploreEngine.map("hub_north");for(const [x,y] of [[1,0],[-1,0],[0,1],[0,-1]])if(ShanlanExploreEngine.walkable(m,Math.round(p.x)+x,Math.round(p.y)+y))return {x,y,p};})()');
assert(d26);const ev26={pointerId:1,clientX:50+30*d26.x,clientY:50+30*d26.y,preventDefault(){}};
nodes.expJoystick.listeners.pointerdown(ev26);frames(55,16);nodes.expJoystick.listeners.pointerup(ev26);frames(40,16);
const post26=rr26('ShanlanExploreUI.debug().pos');assert(Math.hypot(post26.x-d26.p.x,post26.y-d26.p.y)>.5);
rr26('ShanlanExploreUI.immersive()');assert(!nodes.travelApp.innerHTML.includes('class="exp-immersive"'));
assert.equal(rr26('ShanlanWorldUI.exportState().wild.served'),1);
console.log("PASS V2.6: UI bridge garage, rental quote/purchase, paid-trip reload and cancellation, simulated pointer joystick movement, immersive mode and previous save retention.");

// V2.7: actual UI construction and isolated trial; formal storage must remain byte-for-byte unchanged.
const priorStore=JSON.stringify(store);
const demo27=load({...store},{location:{protocol:"file:",search:"?demo=yard"},setTimeout:f=>{f();return 1},clearTimeout:()=>{},cancelAnimationFrame:()=>{},setInterval:()=>1});
const r27=s=>vm.runInContext(s,demo27);
assert.equal(r27('Phase2Preview.view().tab'),"travel");
assert.equal(r27('ShanlanWorldUI.exportState().stay.active.layout.length'),4);
assert.equal(r27('ShanlanWorldUI.exportState().stay.kit.length'),15);
assert.equal(r27('Phase2Preview.view().life.stats.fund'),1500);
assert.match(nodes.travelApp.innerHTML,/9×7 地塊/);assert.equal((nodes.travelApp.innerHTML.match(/class="yard-cell/g)||[]).length,63);
nodes.stayScene=node();nodes.stayActor=node();nodes.yardHint=node();
r27('ShanlanStayUI.cell(4,5)');assert.equal(r27('ShanlanStayUI.debug().actor.join(",")'),"4,5");
r27('ShanlanWorldUI.act("stay:select:table");ShanlanWorldUI.act("stay:rotate")');assert.match(nodes.travelApp.innerHTML,/yard-build-tools/);
r27('ShanlanStayUI.cell(3,1)');assert(r27('ShanlanWorldUI.exportState().stay.active.layout.find(p=>p.id==="table").rot'));
r27('ShanlanWorldUI.act("stay:pane:design");ShanlanWorldUI.act("stay:style:light")');assert.equal(r27('Phase2Preview.view().life.stats.fund'),1535);
r27('ShanlanWorldUI.act("stay:style:light")');assert.equal(r27('Phase2Preview.view().life.stats.fund'),1535);
r27('ShanlanWorldUI.act("stay:pane:layout");ShanlanWorldUI.act("stay:remember");ShanlanWorldUI.act("stay:remove:lantern");ShanlanWorldUI.act("stay:restore")');assert.equal(r27('ShanlanWorldUI.exportState().stay.active.layout.length'),4);
r27('ShanlanStayUI.npc()');assert.match(nodes.travelApp.innerHTML,/露友長篇故事/);
r27('ShanlanWorldUI.act("stay:chapter")');assert.equal(r27('Phase2Preview.view().life.stats.fund'),1560);
assert.equal(r27('ShanlanWorldUI.exportState().stay.sites.camp_pinglin.chapter'),1);
assert.match(nodes.travelApp.innerHTML,/已收藏的故事/);
assert.equal(JSON.stringify(store),priorStore,"demo must never touch formal storage");
const demoReload=load({...store},{location:{protocol:"file:",search:"?demo=yard"},setTimeout:f=>{f();return 1}});
assert.equal(vm.runInContext('Phase2Preview.view().life.stats.fund',demoReload),1500);
assert.equal(JSON.stringify(store),priorStore);
console.log("PASS V2.7 actual UI bridge: 63 cells, path movement, rotation, one-time funds and story reward, blueprint, isolated trial reset, production save byte-identical.");
