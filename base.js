(function(root){
"use strict";
const E=root.ShanlanEcologyEngine, ids=Object.keys(E.DATA), KEY="shanlan_base_v1";
const CAT={
tent:["旅人帳篷",2,1,1,1,0],canopy:["遮陽天幕",3,2,1,1,1],table:["露友餐桌",2,1,1,1,2],fire:["安全營火盆",3,1,1,1,3],
shed:["裝備小屋",5,2,1,2,4],kitchen:["戶外料理區",5,2,1,2,5],deck:["山景觀景台",8,2,2,3,6],lantern:["手帳燈亭",4,1,1,3,7],lounge:["休憩客廳",6,2,1,2,11]};
const VEH={moto:["機車",8],car:["汽車",9],camper:["露營車",10]};
const SIZE=[[6,5],[8,6],[10,7]];
const STORIES=[
["帶來一罐坪林茶，說起第一次在溪畔露營。","一起畫出溪流觀察路線，為基地添上茶香。","把溪光茶影做成基地的第一張茶山手繪。"],
["帶著海風故事來喝茶。","一起整理海岸的無痕旅遊筆記。","在觀景台分享風車與潮聲的紀念畫。"],
["送來老樹的素描副本。","一起設計林間安靜觀察手帳。","將神木年輪的畫作掛在基地。"],
["聊起竹海清晨的霧。","一起製作竹林步道記錄卡。","在燈亭展出竹海霧笺。"],
["帶來山谷熱茶的故事。","一起烹調山林風味餐。","分享谷地暖霧的旅途回憶。"],
["帶來鐵道明信片。","一起整理各地搭車旅遊的經驗。","將鐵道田園明信片收入基地。"],
["聊起湖面不同時刻的光。","一起製作湖岸觀察筆記。","在觀景台讀湖面月痕手繪。"],
["帶來一張山間雲影照片。","一起練習構圖與光影觀察。","共賞雲頂草坡的紀念展。"],
["談起遠山與安全觀景步道。","一起規劃天候不佳時的備案。","將山稜星圖收入基地展冊。"],
["帶來阿里山茶香。","一起交換清晨手沖的心得。","在露台展示茶山曙光。"],
["分享低光觀察小生命的記錄。","一起設計安靜的夜間基地規則。","展示手繪流螢星河。"],
["說起南方海灣的色彩。","一起討論海岸垃圾減量。","在基地展出珊瑚色暮光。"],
["分享山海相望的故事。","一起做行前觀景與雨備手帳。","共賞山海交界畫作。"],
["帶來岩壁紋理的寫生。","一起裝訂地景寫生冊。","在觀景台讀峽谷光帶。"],
["聊起草原上的風。","一起規劃安靜觀星的活動。","在燈亭展出草原銀河。"],
["分享森林與蒸氣的印象。","一起泡熱茶，整理林間聲音筆記。","展出溫泉樹影。"],
["帶來玄岩海岸手繪。","一起整理離島減塑旅行筆記。","分享玄岩潮歌作品。"],
["分享在原地觀察海洋生物的心得。","一起製作友善海洋旅行小冊。","展出礁岩藍海的手繪。"],
["帶來海上朝陽的色彩記錄。","一起畫出不同時段的海色。","在基地舉辦朝陽海灣小展。"],
["分享尊重部落與生活界線的旅行心得。","一起編寫尊重在地的旅遊筆記。","在觀景台分享海灣星幕。"]
];
const fresh=()=>({schema:1,tier:1,items:[],guests:[],team:[],badges:[]});
const cap=(n,a,b)=>Math.max(a,Math.min(b,n));
const dim=(k,r)=>r?[CAT[k][3],CAT[k][2]]:[CAT[k][2],CAT[k][3]];
function cells(it){if(!Number.isInteger(it.x)||!Number.isInteger(it.y))return[];const [w,h]=dim(it.kind,it.rot);return Array.from({length:w*h},(_,i)=>[it.x+i%w,it.y+Math.floor(i/w)]);}
const key=(x,y)=>x+","+y;
function occupied(s,except){const map=new Map;for(const it of s.items)if(it.id!==except)for(const [x,y] of cells(it))map.set(key(x,y),it);return map;}
function path(s,from,to,except){
 const [w,h]=SIZE[s.tier-1], blocked=occupied(s,except), start=key(...from), end=key(...to);
 if(blocked.has(end)||to[0]<0||to[1]<0||to[0]>=w||to[1]>=h)return null;
 const queue=[from],prev=new Map([[start,null]]);
 for(let i=0;i<queue.length;i++){const [x,y]=queue[i],k=key(x,y);if(k===end){const out=[];let at=k;while(at){out.unshift(at.split(",").map(Number));at=prev.get(at);}return out;}
 for(const [nx,ny] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){const n=key(nx,ny);if(nx>=0&&ny>=0&&nx<w&&ny<h&&!blocked.has(n)&&!prev.has(n)){prev.set(n,k);queue.push([nx,ny]);}}}
 return null;
}
function valid(s,it){const [w,h]=SIZE[s.tier-1],b=occupied(s,it.id),cs=cells(it);
 if(!cs.length||cs.some(([x,y])=>x<0||y<0||x>=w||y>=h||(!x&&!y)||b.has(key(x,y))))return false;
 const next={...s,items:s.items.filter(x=>x.id!==it.id).concat(it)},o=occupied(next);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(!o.has(key(x,y))&&!path(next,[0,0],[x,y]))return false;
 return true;
}
function normalize(raw){
 const s=fresh();if(!raw||raw.schema!==1)return s;
 s.tier=cap(Number.isInteger(raw.tier)?raw.tier:1,1,3);
 for(const it of Array.isArray(raw.items)?raw.items.slice(0,50):[]){if(!it||!Object.hasOwn(CAT,it.kind)||CAT[it.kind][4]>s.tier||s.items.filter(a=>a.kind===it.kind).length>=2)continue;
 const n={id:"i"+s.items.length,kind:it.kind,rot:it.rot===true,x:it.x,y:it.y};if(!valid(s,n)){n.x=null;n.y=null;}s.items.push(n);}
 for(const id of ids){for(let chapter=1;chapter<=3;chapter++){const g=Array.isArray(raw.guests)?raw.guests.find(x=>x?.camp===id&&x.chapter===chapter):null;if(!g)break;s.guests.push({camp:id,chapter,bonus:chapter>1&&g.bonus===true});}}
 s.team=ids.filter(id=>Array.isArray(raw.team)&&raw.team.includes(id)&&s.guests.some(g=>g.camp===id)).slice(0,3);
 s.badges=Object.keys(VEH).filter(id=>Array.isArray(raw.badges)&&raw.badges.includes(id));return s;
}
function materials(s,p){return 12+Math.max(0,p.eco||0)+Math.max(0,p.tasks||0)+Math.max(0,p.notes||0)+Math.floor(Math.max(0,p.expeditions||0)/3)+Math.max(0,p.world||0)+Math.floor(Math.max(0,p.stay||0)/3)+Math.max(0,p.explore||0)+Math.floor(Math.max(0,p.roadViews||0)/5)+Math.min(40,Math.floor(Math.max(0,p.work||0)/5))+s.guests.reduce((n,g)=>n+2+(g.bonus?1:0),0)+s.badges.length*3-s.items.reduce((n,it)=>n+CAT[it.kind][1],0)-(s.tier>=2?5:0)-(s.tier>=3?10:0);}
function expandReason(s,p){const t=s.tier,types=new Set(s.items.map(x=>x.kind)).size;if(t===3)return "已達最大基地";if(types<(t===1?3:6)||s.guests.length<(t===1?2:8))return t===1?"需擁有3種設施、完成2段露友故事":"需擁有6種設施、完成8段露友故事";if(materials(s,p)<(t===1?5:10))return "材料不足";return "";}
function place(s,p,selection,x,y,rot){let it=s.items.find(i=>i.id===selection);
 if(!it){const k=selection;if(!Object.hasOwn(CAT,k)||CAT[k][4]>s.tier)return {ok:false,msg:"設施尚未解鎖"};if(s.items.filter(i=>i.kind===k).length>=2)return {ok:false,msg:"每種設施最多兩座"};if(materials(s,p)<CAT[k][1])return {ok:false,msg:"材料不足"};it={id:"i"+s.items.length,kind:k};}
 const next={...it,x,y,rot:!!rot};if(!valid(s,next))return {ok:false,msg:"無法放置：請避開邊界、入口、設施並保留通道"};
 return {ok:true,s:{...s,items:s.items.filter(i=>i.id!==it.id).concat(next)},msg:"設施已就位"};
}
const has=(s,...k)=>k.some(kind=>s.items.some(i=>i.kind===kind&&i.x!==null));
const chapter=(s,id)=>s.guests.filter(g=>g.camp===id).length;
function affinity(s,r){return Math.min(100,(r.met?10:0)+(r.day?15:0)+(r.night?15:0)+(E.cleaned(r)?20:0)+(r.secret?25:0)+chapter(s,r.camp)*5);}
function guestReason(s,r){const n=chapter(s,r.camp);if(n===3)return "已完成三段故事";if(!r.met)return "先在該營地遇見露友";if(n===0&&!has(s,"tent","table"))return "基地需放置帳篷或餐桌";if(n===1&&(!(r.day||r.night)||!E.cleaned(r)||!has(s,"kitchen","canopy")))return "需完成自然觀察、無痕淨山，並放置天幕或料理區";if(n===2&&(!r.night||!r.secret||!has(s,"deck","lantern")))return "需完成夜間觀察與秘境手繪，並放置觀景台或燈亭";return "";}
function host(s,r){const reason=guestReason(s,r);if(reason)return{ok:false,msg:reason};const n=chapter(s,r.camp)+1;return{ok:true,s:{...s,guests:s.guests.concat({camp:r.camp,chapter:n,bonus:n>1&&s.team.length>0})},msg:STORIES[ids.indexOf(r.camp)][n-1]};}
const GATES={moto:[0,1,2,1,0],car:[1,2,1,0,1,2],camper:[1,0,1,2,1,0,1]};
function startDrive(k){return {k,lane:1,dist:0,speed:0,throttle:false,passed:0,attempts:0,done:false};}
function tick(d){if(d.done)return d;const n={...d},limit={moto:.85,car:.72,camper:.55}[d.k],gates=GATES[d.k];n.speed=cap(n.speed+(n.throttle?.10:-.16),0,limit);n.dist=Math.min(gates.length*10,n.dist+n.speed);while(n.attempts<gates.length&&n.dist>=(n.attempts+1)*10){if(n.lane===gates[n.attempts])n.passed++;n.attempts++;}n.done=n.attempts===gates.length;return n;}
root.ShanlanBaseEngine={CAT,VEH,SIZE,fresh,normalize,cells,occupied,path,valid,materials,expandReason,place,affinity,guestReason,host,chapter,startDrive,tick,GATES};
if(!root.document)return;
const $=id=>document.getElementById(id);const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let s;try{s=normalize(JSON.parse(ShanlanStorage.getItem(KEY)));}catch(e){s=fresh();}
let pane="build",choice=null,rot=false,walker=[0,0],walkToken=0,guestId=ids[0],page=0,msg="",drive=null,timer=null;
const source=()=>{const v=root.Phase2Preview?.view(),vis=root.ShanlanVisual,eco=E.normalize(vis?.exportEcology()||[]),world=root.ShanlanWorldUI?.exportState();return {eco:E.score(eco),rows:eco,tasks:vis?.exportCampTasks()?.length||0,notes:vis?.exportNotes()?.length||0,expeditions:Object.keys(v?.longplay?.records||{}).length,world:root.ShanlanWorldUI?.stamps()||0,explore:root.ShanlanExploreEngine?root.ShanlanExploreEngine.ids.filter(id=>(world?.explore?.found?.[id]||[]).length===root.ShanlanExploreEngine.map(id).spots.length).length:0,roadViews:world?.roadViews?.length||0,work:world?.work?.completed||0,stay:root.ShanlanStayEngine?.count(world?.stay||root.ShanlanStayEngine.fresh())||0,owned:v?.life?.owned||[]};};
function save(){try{ShanlanStorage.setItem(KEY,JSON.stringify(s));}catch(e){msg+="（裝置儲存失敗，請匯出存檔）";}}
const button=(label,cmd,disabled=false,cls="")=>'<button class="'+cls+'" '+(disabled?"disabled ":"")+'onclick="ShanlanBaseUI.act('+esc(JSON.stringify(cmd))+')">'+esc(label)+'</button>';
const art=(i,cls="")=>'<span class="base-sprite '+cls+'" style="--sx:'+((i%4)*100/3)+'%;--sy:'+Math.floor(i/4)*50+'%"></span>';
const face=i=>'<span class="base-face" style="--fx:'+((i%5)*25)+'%;--fy:'+(Math.floor(i/5)*100/3)+'%"></span>';
function board(){const [w,h]=SIZE[s.tier-1],tw=68,th=34,ox=h*tw/2,oy=110,xy=(x,y)=>[ox+(x-y)*tw/2,oy+(x+y)*th/2];let html='<div class="base-board-scroll"><div class="base-board" style="width:'+((w+h)*tw/2+15)+'px;height:'+((w+h)*th/2+140)+'px">';const o=occupied(s);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const [a,b]=xy(x,y),it=o.get(key(x,y));html+='<button aria-label="'+(it?CAT[it.kind][0]:x||y?'草地 '+(x+1)+'-'+(y+1):'入口')+'" class="base-tile '+(it?"used":"")+'" style="left:'+a+'px;top:'+b+'px;z-index:1;--shade:'+(x+y)%3+'" onclick="ShanlanBaseUI.tile('+x+','+y+')">'+(!x&&!y?'入口':'')+'</button>';}
 for(const it of s.items){const cs=cells(it);if(!cs.length)continue;const [iw,ih]=dim(it.kind,it.rot),[a,b]=xy(it.x+(iw-1)/2,it.y+(ih-1)/2);html+='<button title="'+CAT[it.kind][0]+'" aria-label="'+CAT[it.kind][0]+'" class="base-object '+(choice?.id===it.id?"selected":"")+'" style="left:'+a+'px;top:'+(b+th+(iw+ih-2)*th/4)+'px;z-index:'+(10+it.x+it.y+iw+ih)+'" onclick="ShanlanBaseUI.act(\'inspect:'+it.id+'\')">'+art(CAT[it.kind][5],it.rot?"turned":"")+'</button>';}
 const [ax,ay]=xy(...walker);html+='<div id="baseWalker" class="base-walker" style="left:'+ax+'px;top:'+(ay+th)+'px;z-index:'+(11+walker[0]+walker[1])+'"><img src="./assets/traveler.webp" alt="玩家"></div></div></div>';return html;}
function build(p){const item=choice?.id?s.items.find(i=>i.id===choice.id):null;let selection=choice?CAT[choice.kind||item?.kind]?.[0]:"";return '<div class="base-instruction"><strong>'+(choice?esc(selection)+(choice.inspect?"：選擇操作":"：點選草地放置"):"自由行走：點選草地，角色會沿通道移動")+'</strong><div class="base-controls">'+(choice?button("取消","cancel")+button("旋轉方向","rotate",!!choice.inspect)+(item&&choice.inspect?button("移動","move")+button("收進倉庫","store"):""):"")+'</div></div>'+board()+'<div class="base-subhead"><h3>基地設施</h3><span>每類最多2座 · 格位 '+SIZE[s.tier-1].join(" × ")+'</span></div><div class="base-catalog">'+Object.entries(CAT).map(([k,d])=>'<button class="base-shop '+(choice?.kind===k?"picked":"")+'" onclick="ShanlanBaseUI.act(\'new:'+k+'\')" '+(d[4]>s.tier||materials(s,p)<d[1]||s.items.filter(x=>x.kind===k).length>=2?"disabled":"")+'>'+art(d[5])+'<strong>'+d[0]+'</strong><small>'+(d[4]>s.tier?"基地 Lv."+d[4]+" 解鎖":d[1]+" 材料 · "+d[2]+"×"+d[3])+'</small></button>').join("")+'</div><h3>倉庫</h3><div class="base-controls">'+(s.items.filter(i=>i.x===null).map(i=>button(CAT[i.kind][0]+" 再放置","stored:"+i.id)).join("")||"沒有收納中的設施")+'</div><div class="base-expand"><strong>基地擴建</strong><p>'+esc(expandReason(s,p)||"拓展營地並解鎖新設施")+'</p>'+button(s.tier===1?"擴建至 Lv.2（5材料）":"擴建至 Lv.3（10材料）","expand",!!expandReason(s,p))+'</div>';}
function social(p){const r=p.rows.find(x=>x.camp===guestId)||E.blank(guestId),i=ids.indexOf(guestId),n=chapter(s,guestId),reason=guestReason(s,r),a=affinity(s,r);return '<div class="base-subhead"><h3>露友聯絡簿</h3><span>第 '+(page+1)+' / 4 頁</span></div><div class="base-people">'+ids.slice(page*5,page*5+5).map(id=>'<button class="base-person '+(id===guestId?"picked":"")+'" onclick="ShanlanBaseUI.act(\'guest:'+id+'\')">'+face(ids.indexOf(id))+'<strong>'+E.DATA[id][0]+'</strong><small>'+chapter(s,id)+'/3</small></button>').join("")+'</div><div class="base-controls">'+button("上一頁","prev",page===0)+button("下一頁","next",page===3)+'</div><div class="base-social-card">'+face(i)+'<div><h3>'+E.DATA[guestId][0]+' · '+E.DATA[guestId][1]+'</h3><p>好感 '+a+' / 100 · 故事 '+n+' / 3</p><progress max="100" value="'+a+'"></progress></div></div><ol class="base-stories">'+STORIES[i].map((v,j)=>'<li>'+ (j<n?esc(v):"第 "+(j+1)+" 章 · 尚未收錄")+'</li>').join("")+'</ol><p>'+esc(reason||"已準備好招待露友")+'</p><div class="base-controls">'+button("邀請至基地","host",!!reason)+button(s.team.includes(guestId)?"退出基地團隊":"加入基地團隊","team",!s.team.includes(guestId)&&(a<55||!n||s.team.length>=3))+'</div><div class="base-expand"><h3>基地團隊 '+s.team.length+'/3</h3><p>'+(s.team.map(id=>E.DATA[id][0]).join("、")||"尚無團隊成員")+'</p><p>好感達55且完成至少1章可加入；第二、三章故事有團隊協助時，額外取得1材料。團隊目前僅協助基地招待。</p></div>';}
function driving(p){return '<h3>封閉練習場</h3><p>選擇車輛，依指示換道，踩油門通過檢查點；煞車可隨時停止加速。通過至少80%檢查點即可完成練習；擁有車輛才能獲一次認證與3材料。</p><div class="base-catalog">'+Object.entries(VEH).map(([k,v])=>'<button class="base-shop" onclick="ShanlanBaseUI.act(\'drive:'+k+'\')">'+art(v[1])+'<strong>'+v[0]+'</strong><small>'+(s.badges.includes(k)?"已認證":p.owned.includes(k)?"可取得認證":"試駕")+'</small></button>').join("")+'</div><div id="baseDrive"></div>';}
function render(){const el=$("baseApp");if(!el)return;const p=source();el.innerHTML='<section class="base-shell"><div class="base-header"><div><small>山嵐手帳 · V2.5.0</small><h2>山嵐基地</h2></div><div class="base-stat"><strong id="baseMaterialCount">'+materials(s,p)+'</strong>材料</div><div class="base-stat"><strong>Lv.'+s.tier+'</strong>基地</div><div class="base-stat"><strong>'+s.guests.length+'/60</strong>故事</div></div><div class="base-tabs">'+button("基地佈置","pane:build",false,pane==="build"?"picked":"")+button("露友與團隊","pane:social",false,pane==="social"?"picked":"")+button("駕駛訓練","pane:drive",false,pane==="drive"?"picked":"")+'</div><div class="base-message" role="status">'+esc(msg||"材料來自既有探索、生態、營地任務、遠征、旅行道路認證、地方委託及基地里程碑。每5件委託增加1材料（最多40）。")+'</div>'+(pane==="build"?build(p):pane==="social"?social(p):driving(p))+'</section>';if(pane==="drive"&&drive)renderDrive();}
function updateWalker(){const el=$("baseWalker");if(!el)return;const [w,h]=SIZE[s.tier-1];el.style.left=(h*34+(walker[0]-walker[1])*34)+"px";el.style.top=(144+(walker[0]+walker[1])*17)+"px";el.style.zIndex=11+walker[0]+walker[1];}
function tile(x,y){if(pane!=="build")return;const it=occupied(s).get(key(x,y));if(choice&&!choice.inspect){const r=place(s,source(),choice.id||choice.kind,x,y,rot);msg=r.msg;if(r.ok){s=r.s;choice=null;walkToken++;if(occupied(s).has(key(...walker)))walker=[0,0];save();}render();return;}
 if(it){act("inspect:"+it.id);return;}if(choice){choice=null;render();}const route=path(s,walker,[x,y]);if(!route){msg="沒有可通行的路線";render();return;}const token=++walkToken;route.slice(1).forEach((pos,i)=>setTimeout(()=>{if(token!==walkToken)return;walker=pos;updateWalker();},(i+1)*150));}
function stopDrive(){if(timer!==null)clearInterval(timer);timer=null;if(drive){drive.throttle=false;drive.speed=0;}}
function driveInfo(){if(!drive)return "";const d=drive,g=GATES[d.k],names=["左","中","右"];return d.done?"練習結束 · "+d.passed+"/"+g.length+"，"+(d.passed/g.length>=.8?"合格":"未合格"):"下一檢查點："+names[g[d.attempts]]+"車道 · "+Math.round((d.attempts+1)*10-d.dist)+"m · 通過 "+d.passed+"/"+g.length;}
function renderDrive(){const el=$("baseDrive");if(!el||!drive)return;const d=drive;el.innerHTML='<div class="drive-road"><div class="drive-lines"></div><div id="driveGate" class="drive-gate"></div><div id="driveCar" class="drive-car">'+art(VEH[d.k][1])+'</div></div><p id="driveInfo"></p><div class="base-controls drive-controls">'+button("◀ 左","left")+button("右 ▶","right")+button("油門 ▶","gas")+button("煞車 ■","brake")+button("重新練習","restart")+'</div>';updateDrive();}
function updateDrive(){if(!drive)return;const d=drive,g=GATES[d.k],info=$("driveInfo"),car=$("driveCar"),gate=$("driveGate");if(info)info.textContent=driveInfo()+" · 速度 "+Math.round(d.speed*60);if(car)car.style.left=(17+d.lane*33)+"%";if(gate){gate.style.left=(g[d.attempts]===undefined?50:17+g[d.attempts]*33)+"%";gate.style.top=(15+(d.dist%10)*6)+"%";gate.hidden=d.done;}if(d.done){stopDrive();if(d.passed/g.length>=.8&&source().owned.includes(d.k)&&!s.badges.includes(d.k)){s.badges.push(d.k);save();const m=$("baseMaterialCount");if(m)m.textContent=materials(s,source());if(info)info.textContent+=" · 取得認證＋3材料";}}}
function begin(k){stopDrive();drive=startDrive(k);render();timer=setInterval(()=>{if(root.Phase2Preview?.view()?.tab!=="base"||pane!=="drive"){stopDrive();return;}drive=tick(drive);updateDrive();},100);}
function act(cmd){const [a,b]=cmd.split(":"),p=source();msg="";
 if(a==="pane"){stopDrive();walkToken++;choice=null;pane=b;drive=null;}
 else if(a==="new"&&Object.hasOwn(CAT,b)){choice={kind:b};rot=false;}
 else if(a==="inspect"){const it=s.items.find(i=>i.id===b);if(it){choice={id:b,inspect:true};rot=it.rot;}}
 else if(a==="stored"){const it=s.items.find(i=>i.id===b);if(it){choice={id:b,inspect:false};rot=it.rot;}}
 else if(a==="move"&&choice?.id)choice.inspect=false;
 else if(a==="rotate"&&choice&&!choice.inspect){rot=!rot;msg=rot?"方向：已旋轉90°":"方向：原始方向";}
 else if(a==="cancel")choice=null;
 else if(a==="store"&&choice?.id){const it=s.items.find(i=>i.id===choice.id);if(it){it.x=null;it.y=null;save();}choice=null;msg="設施已收納，可免費再次放置";}
 else if(a==="expand"){const why=expandReason(s,p);if(why)msg=why;else{s.tier++;save();msg="基地已擴建！";}}
 else if(a==="guest"&&ids.includes(b))guestId=b;
 else if(a==="prev"||a==="next"){page=cap(page+(a==="next"?1:-1),0,3);guestId=ids[page*5];}
 else if(a==="host"){const r=host(s,p.rows.find(x=>x.camp===guestId)||E.blank(guestId));msg=r.msg;if(r.ok){s=r.s;save();}}
 else if(a==="team"){const r=p.rows.find(x=>x.camp===guestId)||E.blank(guestId);if(s.team.includes(guestId)){s.team=s.team.filter(x=>x!==guestId);save();}else if(s.team.length<3&&chapter(s,guestId)&&affinity(s,r)>=55){s.team.push(guestId);save();}}
 else if(a==="drive"&&Object.hasOwn(VEH,b)){begin(b);return;}
 else if(a==="restart"&&drive){begin(drive.k);return;}
 else if(drive&&!drive.done&&["left","right","gas","brake"].includes(a)){if(a==="left")drive.lane=cap(drive.lane-1,0,2);if(a==="right")drive.lane=cap(drive.lane+1,0,2);if(a==="gas"){drive.throttle=true;if(timer===null)timer=setInterval(()=>{if(root.Phase2Preview?.view()?.tab!=="base"){stopDrive();return;}drive=tick(drive);updateDrive();},100);}if(a==="brake")drive.throttle=false;updateDrive();return;}
 render();
}
root.ShanlanBaseUI={render,act,tile,leave(){stopDrive();walkToken++;},exportState:()=>normalize(s),importState(raw){stopDrive();walkToken++;s=normalize(raw);walker=[0,0];choice=null;drive=null;save();if(root.Phase2Preview?.view()?.tab==="base")render();}};
})(typeof window!=="undefined"?window:globalThis);
