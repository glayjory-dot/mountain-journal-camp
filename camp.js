(function(root){
"use strict";
const KINDS=["tent","fire","cook","pack"];
const META={tent:{name:"搭帳實作",icon:"⛺"},fire:{name:"營火互動",icon:"🔥"},cook:{name:"營地炊事",icon:"🍳"},pack:{name:"行囊整理",icon:"🎒"}};
const KEY="shanlan_camp_tasks_v1",clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const escape=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const tentSteps=["spread","poleL","poleR","stake0","stake1","stake2","stake3"];
const fireSteps=["wood0","wood1","wood2","light"];
function normalize(raw,camps){
 const out=[],seen=new Set();for(const r of Array.isArray(raw)?raw:[]){
  if(!r||!camps.includes(r.camp)||!KINDS.includes(r.kind))continue;
  const k=r.camp+"|"+r.kind;if(seen.has(k))continue;seen.add(k);out.push({camp:r.camp,kind:r.kind});
 }return out;
}
function addRecord(records,camp,kind,camps){
 return normalize([...records,{camp,kind}],camps);
}
function make(kind,camp,token,items=[]){
 if(!KINDS.includes(kind))return null;
 return {kind,camp,token,moves:[],items:[...new Set(items)],stage:kind==="cook"?"choose":"play",recipe:null,recipeType:null,added:{},hits:0,misses:0,done:false,error:"",result:""};
}
function tapStep(t,id){
 if(!t||t.done||t.stage!=="play")return false;
 if(t.kind==="tent"){
  if(t.moves.includes(id)||!tentSteps.includes(id))return false;
  const stage=t.moves.includes("spread")?(t.moves.includes("poleL")&&t.moves.includes("poleR")?2:1):0;
  if(stage===0&&id!=="spread"||stage===1&&!["poleL","poleR"].includes(id)||stage===2&&!id.startsWith("stake"))return false;
  t.moves.push(id);return true;
 }
 if(t.kind==="fire"){
  if(!fireSteps.includes(id)||t.moves.includes(id)||id==="light"&&t.moves.filter(x=>x.startsWith("wood")).length!==3)return false;
  t.moves.push(id);return true;
 }
 if(t.kind==="pack"){
  if(!t.items.includes(id))return false;
  if(t.moves.includes(id))t.moves=t.moves.filter(x=>x!==id);else t.moves.push(id);
  return true;
 }
 return false;
}
function recipeChoices(v,gearEngine){
 const g=v.gear,c=v.longplay.active||v.life.route,step=c?.step,travel=!!c,choices=[];
 for(const r of gearEngine.RECIPES){
  const type=travel?"cookCamp":"cook",result=gearEngine.act(g,{type,id:r.id,step},v.life.stats.fund,v.life.owned);
  if(result.ok)choices.push({id:r.id,type,req:{...r.req},name:r.name});
  if(travel&&(g.packed[r.id]||0)>0&&gearEngine.act(g,{type:"eatTravel",id:r.id,step},v.life.stats.fund,v.life.owned).ok)choices.push({id:r.id,type:"eatTravel",req:{},name:r.name+"（便當）"});
 }return choices;
}
function addIngredient(t,id){
 if(t?.kind!=="cook"||t.stage!=="ingredients"||!t.recipe)return false;
 const need=t.recipe.req[id]||0;if((t.added[id]||0)>=need){t.error="這份料理不需要再加入此食材。";return false;}
 t.added[id]=(t.added[id]||0)+1;t.error="";
 if(Object.entries(t.recipe.req).every(([k,q])=>(t.added[k]||0)>=q))t.stage="ready";
 return true;
}
function heatAt(elapsed){
 const phase=((elapsed%2200)+2200)%2200/2200;return phase<.5?phase*200:(1-phase)*200;
}
function heatHit(t,value,beat){
 if(t?.kind!=="cook"||t.stage!=="heat"||t.done||!Number.isFinite(value))return false;
 if(value>=32&&value<=68){if(Number.isInteger(beat)&&beat===t.lastHeatBeat){t.error="等待下一次指針經過綠色區間。";return false;}t.lastHeatBeat=beat;t.hits++;t.error="";}else{t.misses++;t.error="火候未對準，重新抓準綠色區間。";}
 return t.hits>=3;
}
const Engine={KINDS,META,normalize,addRecord,make,tapStep,recipeChoices,addIngredient,heatAt,heatHit,tentSteps,fireSteps};
if(typeof module!=="undefined"&&module.exports)module.exports=Engine;
root.ShanlanCampEngine=Engine;
const GEAR_ART={tent:0,sleep:1,bag:2,stove:3,cookware:4,light:5,shelter:6,table:7,chair:8};
const ING_ICON={rice:"🍚",egg:"🥚",noodle:"🍜",beans:"☕",mushroom:"🍄",greens:"🥬",meat:"🥩",tea:"🍵",tofu:"⬜",ginger:"🫚",fruit:"🍎",seaweed:"🌿",sweetpotato:"🍠",corn:"🌽",sauce:"🧂",chicken:"🍗"};
function create(env){
 const $=id=>document.getElementById(id),overlay=$("campTaskOverlay"),G=root.ShanlanGearEngine;
 let records=[];try{records=normalize(JSON.parse(ShanlanStorage.getItem(KEY)),env.camps.map(x=>x.id));}catch(e){}
 let task=null,heatStart=0,frame=0;
 const persist=()=>{try{ShanlanStorage.setItem(KEY,JSON.stringify(records));return true;}catch(e){return false;}};
 const ctx=()=>env.context();
 function renderBook(){
  const count=$("campTaskCount"),box=$("campTaskRecords");if(!count||!box)return;
  count.textContent=records.length+" / "+(env.camps.length*4);
  box.innerHTML='<div class="task-book-totals">'+KINDS.map(k=>'<span>'+META[k].icon+' '+META[k].name+' <strong>'+records.filter(r=>r.kind===k).length+' / '+env.camps.length+'</strong></span>').join("")+'</div><div class="task-book-list">'+env.camps.map(c=>'<div class="task-book-row"><strong>'+escape(c.name)+'</strong><span>'+KINDS.map(k=>'<span class="task-stamp '+(records.some(r=>r.camp===c.id&&r.kind===k)?"collected":"")+'" title="'+META[k].name+'">'+META[k].icon+'</span>').join("")+'</span></div>').join("")+'</div>';
 }
 function importRecords(raw){records=normalize(raw,env.camps.map(x=>x.id));persist();renderBook();env.markers?.();}
 const has=(camp,kind)=>records.some(r=>r.camp===camp&&r.kind===kind);
 function stopHeat(){if(frame&&typeof root.cancelAnimationFrame==="function")root.cancelAnimationFrame(frame);frame=0;}
 function close(){
  stopHeat();task=null;overlay.hidden=true;overlay.innerHTML="";env.lock(false);env.onClose?.();
 }
 function sync(){if(task&&(!validContext()||ctx().zone!=="camp"))close();}
 function validContext(){const c=ctx();return task&&task.camp===c.camp&&task.token===c.token;}
 function open(kind){
  if(!KINDS.includes(kind)||task||ctx().zone!=="camp")return false;
  const c=ctx(),v=env.view(),g=v.gear;
  task=make(kind,c.camp,c.token,kind==="pack"?G.loadout(g,g.travel?.vehicle||g.vehicle).items:[]);
  if(kind==="tent"){const id=g.equipped.tent;if(!id||!(g.inventory[id]>0)||g.travel&&!g.travel.items.includes(id))task.error="沒有可用的帳篷，請先到裝備工坊配裝。";}
  if(kind==="fire"&&c.weather==="rain")task.error="雨勢情境中無法點亮營火，請等天候轉好。";
  if(kind==="pack"&&!task.items.length)task.error="目前沒有配裝，請先選擇裝備。";
  env.lock(true);overlay.hidden=false;render();overlay.scrollIntoView?.({block:"nearest"});return true;
 }
 function complete(message){
  if(!task||task.done||!validContext())return false;
  task.done=true;task.stage="complete";task.error="";task.result=message;
  const before=records.length;records=addRecord(records,task.camp,task.kind,env.camps.map(x=>x.id));task.newRecord=records.length>before;
  if(task.newRecord)persist();
  renderBook();env.markers?.();env.notice?.((task.newRecord?"新增營地生活紀錄：":"已完成本次操作：")+META[task.kind].name);
  stopHeat();render();return true;
 }
 function art(n){return '<div aria-hidden="true" class="task-object" style="--task-x:'+(n%4*100/3)+'%;--task-y:'+(Math.floor(n/4)*100)+'%"></div>';}
 function gearArt(i){const n=GEAR_ART[i?.slot]??2;return '<span aria-hidden="true" class="task-gear-art" style="background-position:'+(n%4*100/3)+'% '+(Math.floor(n/4)*50)+'%"></span>';}
 function btn(label,action,disabled=false,cls=""){return '<button type="button" class="task-btn '+cls+'" '+(disabled?"disabled ":"")+'onclick="ShanlanVisual.campAction('+escape(JSON.stringify(action)) +')">'+escape(label)+'</button>';}
 function pin(label,id,x,y,done=false){return '<button type="button" class="task-pin '+(done?"task-pin-done":"")+'" style="left:'+x+'%;top:'+y+'%" '+(done?"disabled ":"")+'onclick="ShanlanVisual.campAction('+escape(JSON.stringify({type:"tap",id}))+')">'+escape(done?"✓ "+label:label)+'</button>';}
 const progress=(v,total)=>'<div class="task-progress" aria-label="進度 '+v+' / '+total+'"><i style="width:'+Math.round(v/Math.max(1,total)*100)+'%"></i></div>';
 function startHeat(){
  if(!task||task.stage!=="ready")return;
  task.stage="heat";task.error="";task.lastHeatBeat=null;heatStart=Date.now();render();runHeat();
 }
 function runHeat(){
  if(!task||task.stage!=="heat"||task.done)return;
  const marker=$("campHeatNeedle");if(marker)marker.style.left=heatAt(Date.now()-heatStart)+"%";
  if(typeof root.requestAnimationFrame==="function")frame=root.requestAnimationFrame(runHeat);
 }
 function action(a){
  if(!task||!a||typeof a!=="object")return;
  if(!validContext()){close();return;}
  if(a.type==="close"){close();return;}
  if(a.type==="workshop"){const pane=a.pane==="food"?"food":"pack";close();env.workshop(pane);return;}
  if(task.done)return;
  const v=env.view(),g=v.gear;
  if(a.type==="tap"&&task.kind==="tent"){
   const id=g.equipped.tent;if(!id||!(g.inventory[id]>0)||g.travel&&!g.travel.items.includes(id))return;
   if(tapStep(task,a.id)){task.error="";if(task.moves.length===tentSteps.length){complete("帳篷已搭設，四角固定完成。");return;}}
  }else if(a.type==="tap"&&task.kind==="fire"){
   if(ctx().weather==="rain"){task.error="雨勢情境中暫停營火。";render();return;}
   if(tapStep(task,a.id)&&task.moves.length===fireSteps.length){if(env.lightFire()){complete("營火已點亮，回到營地可看見火光。");return;}task.moves.pop();task.error="天候不允許點火。";}
  }else if(a.type==="tap"&&task.kind==="pack"){tapStep(task,a.id);task.error="";}
  else if(a.type==="packDone"&&task.kind==="pack"){
   const load=G.loadout(g,g.travel?.vehicle||g.vehicle),same=load.items.length===task.items.length&&load.items.every(id=>task.items.includes(id));
   if(!same){task.error="配裝已變更，請重新開啟整理。";}
   else if(!task.items.length||task.moves.length!==task.items.length){task.error="還有裝備未放入行囊。";}
   else if(!load.ok){task.error=G.gate(g,g.travel?.vehicle||g.vehicle);}
   else{complete("配裝檢查通過，行囊整理完成。");return;}
  }else if(a.type==="recipe"&&task.kind==="cook"&&task.stage==="choose"){
   const r=recipeChoices(v,G).find(x=>x.id===a.id&&x.type===a.mode);
   if(!r){task.error="食材、配裝或時段不符合，請重新選擇。";}
   else{task.recipe=r;task.recipeType=r.type;task.added={};task.stage=Object.keys(r.req).length?"ingredients":"ready";task.error="";}
  }else if(a.type==="ingredient"){addIngredient(task,a.id);}
  else if(a.type==="heatStart"&&task.kind==="cook"){startHeat();return;}
  else if(a.type==="heatHit"&&task.kind==="cook"&&task.stage==="heat"){
   const elapsed=Date.now()-heatStart,done=heatHit(task,heatAt(elapsed),Math.floor(elapsed/1100));
   if(done){stopHeat();task.stage="committing";const cooked=env.meal(task.recipe.id,task.recipeType,task.token);
    if(cooked.ok){complete(cooked.message||"炊事完成！");return;}
    task.stage="choose";task.recipe=null;task.hits=0;task.lastHeatBeat=null;task.added={};task.error=cooked.reason||"無法完成料理";
   }
  }
  render();
 }
 function renderTent(){
  const moves=task.moves,stage=moves.includes("spread")?(moves.includes("poleL")&&moves.includes("poleR")?2:1):0;
  const g=env.view().gear,t=g.equipped.tent,valid=!!(t&&g.inventory[t]>0&&(!g.travel||g.travel.items.includes(t)));
  let pins="",tip="";
  if(!valid)tip="需要可用帳篷。";
  else if(stage===0){pins=pin("展開帳布","spread",50,64);tip="點選帳布，把帳篷展開。";}
  else if(stage===1){pins=pin("左營柱","poleL",24,46,moves.includes("poleL"))+pin("右營柱","poleR",76,46,moves.includes("poleR"));tip="點選兩側營柱。";}
  else{pins=[["左後角",21,40],["右後角",79,40],["左前角",21,84],["右前角",79,84]].map(([name,x,y],i)=>pin(name,"stake"+i,x,y,moves.includes("stake"+i))).join("");tip="點選畫面四角，把帳篷固定完成。";}
  return{board:art(stage)+(!task.done?pins:""),side:'<p class="task-guide">'+tip+'</p>'+progress(moves.length,7)+'<p class="task-numeric">'+moves.length+' / 7 個操作</p>'+(!valid?btn("前往裝備工坊",{type:"workshop",pane:"pack"}):"")};
 }
 function renderFire(){
  const n=task.moves.filter(x=>x.startsWith("wood")).length,can=ctx().weather!=="rain";
  const stage=task.done?6:n?5:4;
  const pins=can&&!task.done?(n<3?[["🪵 木材 A",20,76],["🪵 木材 B",50,86],["🪵 木材 C",80,76]].map(([name,x,y],i)=>pin(name,"wood"+i,x,y,task.moves.includes("wood"+i))).join(""):pin("點亮營火","light",50,82)):"";
  return{board:art(stage)+pins,side:'<p class="task-guide">'+(can?(n<3?"點選三份虛擬木材，放入營火圈。":"點亮營火。"):"目前為雨勢遊戲情境，暫停營火。")+'</p>'+progress(task.moves.length,4)+'<p class="task-numeric">'+task.moves.length+' / 4 個操作</p>'};
 }
 function renderPack(){
  const g=env.view().gear,load=G.loadout(g,g.travel?.vehicle||g.vehicle);
  const list=task.items.map(id=>{const i=G.byId[id],on=task.moves.includes(id);
   return '<button class="task-item '+(on?"task-item-packed":"")+'" onclick="ShanlanVisual.campAction('+escape(JSON.stringify({type:"tap",id}))+')" aria-pressed="'+on+'">'+gearArt(i)+'<span>'+escape(i.name)+'</span><small>'+escape((i.g/1000).toFixed(2)+" kg · "+(on?"已整理":"放入"))+'</small></button>';}).join("");
  return{board:art(3)+'<div class="pack-count">'+task.moves.length+' / '+task.items.length+'</div>',side:'<div class="task-load"><span>重量 <b>'+load.kg.toFixed(2)+' / '+load.limitKg+' kg</b></span><span>收納 <b>'+load.litres.toFixed(1)+' / '+load.limitL+' L</b></span></div>'+progress(task.moves.length,task.items.length)+'<div class="task-item-grid">'+list+'</div>'+btn("完成整理",{type:"packDone"},task.moves.length!==task.items.length||!task.items.length)+btn("調整配裝／食材",{type:"workshop",pane:"pack"},false,"task-secondary")};
 }
 function renderCook(){
  const v=env.view(),g=v.gear,travel=!!(v.longplay.active||v.life.route);
  let board=art(7),side="";
  if(task.stage==="choose"){
   const choices=recipeChoices(v,G);
   side='<p class="task-guide">'+(travel?"使用出發前已裝入的食材，或加熱便當。每時段只可享用一次。":"使用未分配的食材製作一份成品。")+'</p>';
   if(choices.length)side+='<div class="task-recipe-list">'+choices.map(r=>btn(r.name,{type:"recipe",id:r.id,mode:r.type})).join("")+'</div>';
   else side+='<p class="task-guide">目前無可製作的食譜：請確認食材、爐具、料理經驗及每時段用餐限制。</p>'+btn("查看料理研發／裝入食材",{type:"workshop",pane:"food"},false,"task-secondary");
  }else if(task.stage==="ingredients"){
   const r=task.recipe,available=travel?g.fieldPacked:g.ingredients;
   const candidates=[...new Set([...Object.keys(r.req),...Object.keys(available||{}).filter(id=>(available[id]||0)>0&&!Object.hasOwn(r.req,id)).slice(0,3)])];
   board+='<div class="task-ingredients-in">'+Object.entries(task.added).map(([id,q])=>'<span>'+ING_ICON[id]+' ×'+q+'</span>').join("")+'</div>';
   side='<p class="task-guide">'+escape(r.name)+'：'+Object.entries(r.req).map(([id,q])=>escape(G.ingBy[id].name)+' '+(task.added[id]||0)+' / '+q).join(" · ")+'</p><div class="task-item-grid">'+candidates.map(id=>btn((ING_ICON[id]||"🥣")+" "+G.ingBy[id].name,{type:"ingredient",id},(task.added[id]||0)>=(r.req[id]||Infinity))).join("")+'</div>';
  }else if(task.stage==="ready"){
   side='<p class="task-guide">備料完成。將火候指針停在綠色區間三次，才會真正完成料理。</p>'+btn("開始控火",{type:"heatStart"});
  }else if(task.stage==="heat"){
   side='<p class="task-guide">看到指針進入綠色區間時，按下鎖定火候。</p><div class="task-heat"><div class="task-heat-target"></div><i id="campHeatNeedle" style="left:'+heatAt(Date.now()-heatStart)+'%"></i></div>'+progress(task.hits,3)+'<p class="task-numeric">成功 '+task.hits+' / 3 · 重試 '+task.misses+'</p>'+btn("鎖定火候",{type:"heatHit"});
  }
  return{board,side};
 }
 function render(){
  if(!task)return;const m=META[task.kind],c=env.camps.find(x=>x.id===task.camp);
  let p=task.kind==="tent"?renderTent():task.kind==="fire"?renderFire():task.kind==="pack"?renderPack():renderCook();
  if(task.done)p.side='<div class="task-success"><div class="task-success-icon">✓</div><strong>'+escape(task.result)+'</strong><p>'+ (task.newRecord?"已收錄新的營地生活印章。":"此營地已收錄過此項紀錄。")+'</p>'+btn("返回營地",{type:"close"})+'</div>';
  overlay.innerHTML='<div class="task-head"><div><strong>'+m.icon+' '+m.name+'</strong><small>'+escape(c?.name||"營地")+'</small></div><button type="button" class="task-close" aria-label="關閉營地互動" onclick="ShanlanVisual.campAction({type:&quot;close&quot;})">×</button></div><div class="task-content"><div class="task-board" data-kind="'+task.kind+'">'+p.board+'</div><div class="task-side">'+p.side+(task.error?'<p class="task-error" role="status">'+escape(task.error)+'</p>':"")+'</div></div>';
 }
 renderBook();
 return{open,close,action,sync,has,active:()=>!!task,state:()=>task?JSON.parse(JSON.stringify(task)):null,exportRecords:()=>records.map(r=>({...r})),importRecords,renderBook};
}
root.ShanlanCampUI={create};
})(typeof window!=="undefined"?window:globalThis);
