/* V2.2.0 — portable campsite life. All authoritative state and transactions use worldTravel. */
(function(root){
"use strict";
const KIT={
 tent:{name:"旅人帳篷",sprite:0,price:0,desc:"睡覺過夜"},
 canopy:{name:"遮雨天幕",sprite:1,price:45,desc:"雨天提升睡眠品質"},
 table:{name:"折疊餐桌",sprite:2,price:0,desc:"用餐與分享茶點"},
 fire:{name:"營火盆",sprite:3,price:32,desc:"晴朗黃昏營火"},
 lantern:{name:"營地燈",sprite:7,price:0,desc:"夜間聊天照明"},
 lounge:{name:"休憩椅組",sprite:11,price:38,desc:"休息恢復體力"}
};
const START=["tent","table","lantern"],PLOTS=6;
const BADGES={first:"第一晚",long:"三夜旅人",layout:"營位布置師",meal:"戶外餐桌",friend:"山林好友",story:"山海日記",clean:"無痕撤營"};
const EVENTS=[
 {id:"dawn",title:"山霧中的晨景",text:"晨光穿過薄霧，遠處輪廓慢慢清晰。",choices:[["留在營位欣賞",30,-1,7,0],["寫下晨光觀察",45,-2,5,0]]},
 {id:"rain",title:"天候轉雨",text:"雨點落在地布上；檢查裝備或在遮蔭下休息。",choices:[["檢查營位整潔",30,-3,2,16],["在安全遮蔭處整理手帳",45,0,5,0]]},
 {id:"wind",title:"風起的下午",text:"風聲把樹葉吹得沙沙響。",choices:[["巡視並整理自己的裝備",25,-3,3,12],["留在營位讀書",40,1,5,0]]},
 {id:"guest",title:"隔壁旅人道早",text:"陌生旅人笑著詢問這裡的景色。",choices:[["分享遊戲旅途故事",30,-1,6,0],["互相介紹已收錄景點",40,-2,5,0]]},
 {id:"food",title:"料理的香氣",text:"營區飄來溫暖香氣，想起幾道之前學會的料理。",choices:[["抄下一份料理靈感",30,-1,5,0],["規劃下次野餐",20,0,3,0]]},
 {id:"wild",title:"安靜的訪客",text:"營位旁一抹鳥影飛過。只從遠處欣賞，不靠近或餵食。",choices:[["安靜觀察",25,-1,6,0],["整理自然筆記",35,-2,4,0]]},
 {id:"stars",title:"星空下的手帳",text:"夜色深了，抬頭看看天空與樹影。",choices:[["坐著觀賞夜色",30,-1,8,0],["畫下一張星空手繪",45,-2,6,0]]},
 {id:"litter",title:"營位整理時間",text:"收起散落的包裝與自己的物品，把營位留給下一位旅人。",choices:[["分類並收好自己的垃圾",25,-3,4,26],["整理餐桌與裝備",25,-2,3,18]]}
];
const DAY_ACTIONS=["meal","nap","fire","chat","tea","help","event"];
const int=(x,min,max,d=min)=>Number.isFinite(x)?Math.min(max,Math.max(min,Math.floor(x))):d;
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n)), own=(o,k)=>Object.hasOwn(o,k);
const day=m=>Math.floor(m/1440)+1;
function make(camps){
 const ids=camps.map(c=>c.id),by=Object.fromEntries(camps.map(c=>[c.id,c]));
 const blank=()=>({visits:0,nights:0,bestLayout:0,meals:0,bond:0,events:[],clean:0,maxStay:0,badges:[]});
 const fresh=()=>({schema:1,kit:START.slice(),sites:{},active:null,journal:[]});
 function normalize(raw,location,traveling,minutes=0){
  const s=fresh();if(!raw||raw.schema!==1)return s;
  s.kit=[...new Set([...START,...(Array.isArray(raw.kit)?raw.kit.filter(k=>own(KIT,k)):[])])];
  for(const id of ids){const a=raw.sites?.[id];if(!a||typeof a!=="object")continue;const r=blank();
   for(const k of ["visits","nights","meals","clean","maxStay"])r[k]=int(a[k],0,99999);
   r.bestLayout=int(a.bestLayout,0,PLOTS);r.bond=int(a.bond,0,100);
   r.events=[...new Set((Array.isArray(a.events)?a.events:[]).filter(x=>EVENTS.some(e=>e.id===x)))];
   r.badges=badges(r);s.sites[id]=r;
  }
  const a=raw.active,seen=new Set();
  if(!traveling&&a&&ids.includes(location)&&a.camp===location&&a.started<=minutes&&Number.isFinite(a.started)){
   const slots=Array.from({length:PLOTS},(_,i)=>{const k=a.slots?.[i];if(!s.kit.includes(k)||seen.has(k))return null;seen.add(k);return k;});
   s.active={camp:location,started:int(a.started,0,minutes),slots,tidy:int(a.tidy,0,100,90),nights:int(a.nights,0,9999),lastNight:int(a.lastNight,-1,day(minutes),-1),dailyDay:int(a.dailyDay,0,day(minutes)),daily:[...new Set((Array.isArray(a.daily)?a.daily:[]).filter(k=>DAY_ACTIONS.includes(k)))],fireUntil:int(a.fireUntil,0,Math.min(10000000,minutes+120)),};
   s.sites[location]??=blank();
  }
  for(const r of (Array.isArray(raw.journal)?raw.journal:[]).slice(0,40)){if(!r||!ids.includes(r.camp)||!["checkin","sleep","meal","friend","event","checkout","layout"].includes(r.type))continue;s.journal.push({camp:r.camp,type:r.type,minute:int(r.minute,0,10000000),detail:typeof r.detail==="string"?r.detail.slice(0,70):""});}
  return s;
 }
 function badges(r){return Object.keys(BADGES).filter(k=>({first:r.nights>=1,long:r.maxStay>=3,layout:r.bestLayout>=4,meal:r.meals>=3,friend:r.bond>=60,story:r.events.length>=4,clean:r.clean>=1})[k]);}
 function count(s){return Object.values(s.sites).reduce((n,r)=>n+r.badges.length,0);}
 function schedule(minute,weather){
  const h=(minute%1440)/60;
  if(h<6||h>=22)return {id:"sleep",label:"休息中",present:false,x:83,y:67};
  if(weather==="rain")return {id:"rain",label:"在遮蔭處整理裝備",present:true,x:84,y:65};
  if(h<9)return {id:"dawn",label:"準備早餐",present:true,x:82,y:78};
  if(h<12)return {id:"walk",label:"散步與自然觀察",present:true,x:85,y:62};
  if(h<17)return {id:"rest",label:"午后閱讀",present:true,x:14,y:63};
  return {id:"talk",label:"晚間交流",present:true,x:84,y:83};
 }
 function eventFor(w,c){
  if(c.weather==="rain")return EVENTS[1];
  if(c.time==="night")return [EVENTS[6],EVENTS[7]][(day(w.minutes)+ids.indexOf(w.location))%2];
  const n=(day(w.minutes)+ids.indexOf(w.location)*3+Math.floor(w.minutes%1440/240))%6;
  return [EVENTS[0],EVENTS[2],EVENTS[3],EVENTS[4],EVENTS[5],EVENTS[7]][n];
 }
 function conditions(w,c){const a=w.stay?.active,slots=a?.slots||[];return {sleep:slots.includes("tent"),table:slots.includes("table"),rain:slots.includes("canopy"),fire:slots.includes("fire"),light:slots.includes("lantern"),lounge:slots.includes("lounge"),comfort:Math.min(100,slots.filter(Boolean).length*13+(a?.tidy||0)*.22),weather:c.weather};}
 function act(w,cmd,stats,climate){
  const fail=reason=>({ok:false,reason}),now=w.minutes;
  if(!ids.includes(w.location)||w.active)return fail("請先抵達營地");
  const s=normalize(w.stay,w.location,false,now),a=s.active,r=s.sites[w.location]||blank(),effect={};
  let minutes=0,supplies=w.supplies,msg="",entry=null;
  if(now>9990000)return fail("時間已達此版本上限");
  const log=(type,detail)=>entry={camp:w.location,type,detail,minute:now+minutes};
  const pay=n=>{effect.fund=-n;};const cost=n=>{effect.energy=-n;};const mood=n=>{effect.mood=n;};
  if(cmd==="checkin"){
   if(a)return fail("已在營位住宿中");
   s.active={camp:w.location,started:now,slots:Array(PLOTS).fill(null),tidy:90,nights:0,lastNight:-1,dailyDay:day(now),daily:[],fireUntil:0};
   r.visits=Math.min(99999,r.visits+1);minutes=15;pay(15);msg="已報到，選擇帳篷再點選地塊搭設。";log("checkin","營位報到");
  }else{
   if(!a)return fail("先完成營位報到");
   if(a.dailyDay!==day(now)){a.dailyDay=day(now);a.daily=[];}
   const c=conditions({stay:s},climate),has=k=>a.slots.includes(k),used=k=>a.daily.includes(k);
   const once=k=>{if(used(k))return false;a.daily.push(k);return true;};
   const [type,id,slotRaw]=cmd.split(":");
   if(type==="buy"){
    if(!own(KIT,id)||s.kit.includes(id)||!KIT[id].price)return fail("已擁有或不存在的營位道具");
    s.kit.push(id);pay(KIT[id].price);minutes=15;msg="已購買 "+KIT[id].name+"，可攜至各營地。";
   }else if(type==="place"){
    const slot=Number(slotRaw);if(!s.kit.includes(id)||!Number.isInteger(slot)||slot<0||slot>=PLOTS||a.slots[slot])return fail("請選擇空的營位地塊");
    const from=a.slots.indexOf(id);if(from!==-1)a.slots[from]=null;
    a.slots[slot]=id;minutes=10;cost(2);r.bestLayout=Math.max(r.bestLayout,a.slots.filter(Boolean).length);msg=KIT[id].name+" 已就位。";if(r.bestLayout===4&&r.badges.indexOf("layout")<0)log("layout","布置4種道具");
   }else if(type==="pack"){
    const slot=Number(id);if(!Number.isInteger(slot)||slot<0||slot>=PLOTS||!a.slots[slot])return fail("沒有可收起的道具");
    if(a.slots[slot]==="fire")a.fireUntil=0;msg=KIT[a.slots[slot]].name+" 已收入行囊。";a.slots[slot]=null;minutes=5;
   }else if(cmd==="meal"){
    if(!has("table"))return fail("先布置折疊餐桌");if(supplies<1)return fail("旅行補給不足，可到營地補給點補貨");
    if(!once("meal"))return fail("今日已準備過營地餐");supplies--;r.meals=Math.min(99999,r.meals+1);a.tidy=clamp(a.tidy-12,0,100);effect.energy=23;mood(8);minutes=45;msg="享用營地餐，體力與心情恢復。";log("meal","戶外餐桌料理");
   }else if(cmd==="buyfood"){
    if(supplies>=8)return fail("補給已滿");supplies++;pay(19);minutes=10;msg="營地補給 +1。";
   }else if(cmd==="nap"){
    if(!has("tent")&&!has("lounge"))return fail("先布置帳篷或休憩椅");if(!once("nap"))return fail("今日已休息過");
    effect.energy=has("lounge")?30:20;mood(3);minutes=120;msg="休息後恢復體力。";
   }else if(cmd==="fire"){
    if(!c.fire||!["dusk","night"].includes(climate.time)||climate.weather==="rain")return fail("需布置營火盆，且只在無雨黃昏或夜晚使用");
    if(!once("fire"))return fail("今日已完成營火時光");cost(1);mood(10);minutes=45;a.fireUntil=now+minutes+45;a.tidy=clamp(a.tidy-10,0,100);msg="營火時光完成，離開或睡覺前會熄火。";
   }else if(cmd==="clean"){
    if(a.tidy>=100)return fail("營位已整潔");cost(3);minutes=25;a.tidy=clamp(a.tidy+30,0,100);msg="已清潔營位。";
   }else if(cmd==="sleep"){
    if(!c.sleep)return fail("需先搭設帳篷");
    const t=now%1440,h=t/60,nightKey=h<6?day(now)-1:day(now);
    if(h>=6&&h<18)return fail("18:00 後才可過夜");
    if(nightKey<=a.lastNight)return fail("這一夜已記錄");
    minutes=h<6?390-t:1440-t+390;pay(8);a.lastNight=nightKey;a.nights=Math.min(9999,a.nights+1);a.fireUntil=0;
    r.nights=Math.min(99999,r.nights+1);r.maxStay=Math.max(r.maxStay,a.nights);a.tidy=clamp(a.tidy-8,0,100);
    effect.energy=climate.weather==="rain"&&!c.rain?42:58;mood(c.comfort>=65?10:6);msg="過夜完成，迎接新的一天。";log("sleep","第 "+a.nights+" 夜");
   }else if(cmd==="wait"){
    minutes=120;msg="時間已推進2小時。";
   }else if(["chat","tea","help"].includes(cmd)){
    if(!schedule(now,climate.weather).present)return fail("露友正在休息，06:00 到22:00再來");
    if(used(cmd))return fail("今天已完成此露友互動");
    if(cmd==="tea"&&(!c.table||supplies<1))return fail("分享茶點需要餐桌與1份補給");
    if(cmd==="help"&&stats.energy<5)return fail("體力不足");
    if(cmd==="chat"){minutes=25;r.bond=clamp(r.bond+6,0,100);mood(4);msg="和露友交換露營故事，好感度 +6。";}
    if(cmd==="tea"){minutes=40;supplies--;r.bond=clamp(r.bond+10,0,100);mood(6);a.tidy=clamp(a.tidy-5,0,100);msg="分享茶點，好感度 +10。";}
    if(cmd==="help"){minutes=40;cost(5);r.bond=clamp(r.bond+8,0,100);a.tidy=clamp(a.tidy+20,0,100);msg="一起整理營位，好感度 +8。";}
    once(cmd);log("friend",msg);
   }else if(type==="event"){
    if(used("event"))return fail("今天已記錄探索事件");
    const ev=eventFor(w,climate),ch=ev.id===id&&ev.choices[Number(slotRaw)];if(!ch)return fail("事件已隨時間改變");
    once("event");minutes=ch[1];effect.energy=ch[2];mood(ch[3]);a.tidy=clamp(a.tidy+ch[4],0,100);
    if(!r.events.includes(id))r.events.push(id);msg=ch[0]+"，記錄已收入手帳。";log("event",ev.title);
   }else if(cmd==="checkout"){
    minutes=30;const clean=a.tidy>=80&&a.nights>=1;a.fireUntil=0;if(clean)r.clean=Math.min(99999,r.clean+1);s.active=null;msg=clean?"已無痕撤營，全部道具已收入行囊。":"已撤營，道具已收入行囊。此次未取得無痕認證。";log("checkout",clean?"無痕撤營":"撤營完成");
   }else return fail("無效露營操作");
  }
  if(stats.fund+(effect.fund||0)<0||stats.energy+(effect.energy||0)<0)return fail("旅費或體力不足");
  r.badges=badges(r);s.sites[w.location]=r;
  if(entry)s.journal=[entry,...s.journal].slice(0,40);
  return {ok:true,state:{...w,minutes:Math.min(10000000,now+minutes),supplies,stay:s},effect,msg};
 }
 return {fresh,normalize,act,count,badges,blank,conditions,schedule,eventFor,by,ids};
}
if(typeof module!=="undefined"&&module.exports){module.exports={make,KIT,BADGES,EVENTS,START,PLOTS};return;}
const E=make(CAMPS);root.ShanlanStayEngine=E;
const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const $=id=>document.getElementById(id);
const btn=(label,cmd,disabled=false,cls="")=>'<button class="'+cls+'" '+(disabled?"disabled ":"")+'onclick="ShanlanWorldUI.act('+esc(JSON.stringify("stay:"+cmd))+')">'+esc(label)+'</button>';
const sprite=k=>'<span class="stay-sprite" style="--sx:'+((KIT[k].sprite%4)*100/3)+'%;--sy:'+Math.floor(KIT[k].sprite/4)*50+'%"></span>';
const P=[[29,65],[49,65],[69,65],[26,85],[50,85],[74,85]];
let pane="layout",select=null,chosen=-1,actor=[49,97],token=0,lastCamp="",walkBusy=false,npcNear=false,npcAt="";
const sync=w=>{if(lastCamp!==w.location){lastCamp=w.location;actor=[49,97];pane="layout";select=null;chosen=-1;npcNear=false;token++;walkBusy=false;}};
function art(w){const c=E.by[w.location];return c.region==="離島"||["camp_shimen","camp_kenting"].includes(c.id)?"coast-view.webp":"forest-view.webp";}
function face(id){const i=E.ids.indexOf(id);return '<span class="stay-face" style="--fx:'+((i%5)*25)+'%;--fy:'+Math.floor(i/5)*100/3+'%"></span>';}
function scene(w,c){
 const a=w.stay?.active,n=E.schedule(w.minutes,c.weather),data=root.ShanlanEcologyEngine.DATA[w.location],fire=a&&a.fireUntil>w.minutes&&c.weather!=="rain";
 return '<div id="stayScene" aria-label="自由布置營位，點選地面移動，點地塊放置設備" class="stay-scene journey-town" data-time="'+c.time+'" data-weather="'+c.weather+'" style="background-image:url(./assets/'+art(w)+')" onclick="ShanlanStayUI.ground(event)"><div class="journey-light"></div><span class="stay-scene-label">專屬營位 · '+(a?("第 "+(day(w.minutes)-day(a.started)+1)+" 日"):"待報到")+'</span>'+
 (a?P.map(([x,y],i)=>{const k=a.slots[i];return '<button aria-label="'+(k?KIT[k].name:"空營位 "+(i+1))+'" class="stay-plot '+(k?"occupied":"empty")+(chosen===i?" chosen":"")+'" style="left:'+x+'%;top:'+y+'%;z-index:'+(10+Math.round(y))+'" onclick="event.stopPropagation();ShanlanStayUI.walkTo('+i+')"><span class="stay-diamond"></span>'+(k?'<span class="stay-object '+(k==="fire"&&!fire?"unlit":"")+'">'+sprite(k)+'</span><span class="stay-plot-label">'+esc(KIT[k].name)+(k==="fire"?(fire?" · 燃燒":" · 熄滅"):"")+'</span>':'<span class="stay-plot-label">＋ '+(i+1)+'</span>')+'</button>';}).join(""):"")+
 (a&&n.present?'<button class="stay-npc" aria-label="與'+esc(data[0])+'互動" style="left:'+n.x+'%;top:'+n.y+'%;z-index:'+(10+n.y)+'" onclick="event.stopPropagation();ShanlanStayUI.walkTo(6)"><img src="./assets/traveler.webp" alt=""><small>'+esc(data[0])+' · '+esc(n.label)+'</small></button>':"")+
 '<div id="stayActor" class="stay-actor" style="left:'+actor[0]+'%;top:'+actor[1]+'%;z-index:'+(10+Math.round(actor[1]))+'"><img src="./assets/traveler.webp" alt="玩家"></div></div>';
}
function layout(w,c,stats){
 const a=w.stay.active,kit=w.stay.kit,k=a.slots[chosen],selectMsg=select?("已選擇 "+KIT[select].name+"，點選空地布置"):k?KIT[k].name+" · "+KIT[k].desc:"點選道具，再點選空地；點已放置的物件可移動或收起。";
 return '<div class="stay-guidance"><b>'+esc(selectMsg)+'</b><div class="stay-controls">'+(select?btn("取消選擇","clear"):"")+(k&&!select?btn("移動","select:"+k)+btn("收進行囊","pack:"+chosen):"")+'</div></div><h3>可攜式營位道具</h3><div class="stay-kit">'+Object.keys(KIT).map(id=>{const v=KIT[id],owned=kit.includes(id),placed=a.slots.includes(id);return '<div class="stay-kitcard '+(select===id?"picked":"")+'">'+sprite(id)+'<b>'+esc(v.name)+'</b><small>'+esc(v.desc)+'</small>'+btn(owned?(placed?"移動":"選擇"):"$"+v.price+" 購買",owned?"select:"+id:"buy:"+id,!owned&&stats.fund<v.price,select===id?"selected":"")+'</div>';}).join("")+'</div>';
}
function life(w,c,stats){
 const a=w.stay.active,d=E.conditions(w,c),r=w.stay.sites[w.location],n=E.schedule(w.minutes,c.weather),data=root.ShanlanEcologyEngine.DATA[w.location],daily=a.dailyDay===day(w.minutes)?a.daily:[],done=k=>daily.includes(k),hour=c.hour,ev=E.eventFor(w,c);
 return '<div class="stay-status"><div><small>舒適度</small><b>'+Math.round(d.comfort)+' / 100</b><progress max="100" value="'+d.comfort+'"></progress></div><div><small>整潔度</small><b>'+a.tidy+' / 100</b><progress max="100" value="'+a.tidy+'"></progress></div><div><small>住宿紀錄</small><b>'+a.nights+' 夜</b><span>本次住宿</span></div></div>'+
 '<div class="stay-actions">'+btn(done("meal")?"今日已用餐":"🍳 準備營地餐 · 補給1","meal",done("meal")||!d.table||w.supplies<1)+btn(done("nap")?"今日已休息":"午后休息2小時","nap",done("nap")||!d.sleep&&!d.lounge)+btn("🌙 睡到清晨 · $8","sleep",!d.sleep||hour>=6&&hour<18||a.lastNight>=(hour<6?c.day-1:c.day)||stats.fund<8)+btn(done("fire")?"今日營火完成":"🔥 營火時光","fire",done("fire")||!d.fire||!["dusk","night"].includes(c.time)||c.weather==="rain")+btn("整理營位（整潔+30）","clean",a.tidy>=100||stats.energy<3)+btn("購買補給 $19","buyfood",w.supplies>=8||stats.fund<19)+btn("等待2小時","wait")+'</div>'+
 '<div class="stay-person"><div class="stay-person-profile">'+face(w.location)+'<div><b>'+esc(data[0])+'</b><small>'+esc(data[1])+' · '+esc(n.label)+'</small><small>好感度 '+r.bond+'/100</small><progress max="100" value="'+r.bond+'"></progress></div></div><p>'+(!n.present?"露友現在睡覺，早上6點再來。":npcNear?"「"+esc(data[2])+"」":"點上方場景的露友，就能走到旁邊交流。")+'</p><div class="stay-actions">'+btn(done("chat")?"今日聊過":"交換故事 +6","chat",done("chat")||!n.present||!npcNear)+btn(done("tea")?"今日已分享":"分享茶點 +10","tea",done("tea")||!n.present||!npcNear||!d.table||w.supplies<1)+btn(done("help")?"今日已幫忙":"一起整理 +8","help",done("help")||!n.present||!npcNear||stats.energy<5)+'</div></div>'+
 '<div class="stay-event"><small>今日探索事件</small><h3>'+esc(ev.title)+'</h3><p>'+esc(ev.text)+'</p>'+(done("event")?"<p>今日事件已收錄。</p>":'<div class="stay-actions">'+ev.choices.map((v,i)=>btn(v[0],"event:"+ev.id+":"+i)).join("")+'</div>')+'</div>';
}
function book(w){
 const s=w.stay||E.fresh(),r=s.sites[w.location]||E.blank();
 return '<div class="stay-summary"><strong>營地生活認證 '+E.count(s)+' / '+(E.ids.length*Object.keys(BADGES).length)+'</strong><small>此地：'+r.visits+' 次報到・'+r.nights+' 夜・露友好感 '+r.bond+'/100</small></div><div class="stay-badges">'+Object.entries(BADGES).map(([id,n])=>'<div class="'+(r.badges.includes(id)?"earned":"")+'"><b>'+(r.badges.includes(id)?"✓ ":"○ ")+n+'</b><small>'+({first:"累積住宿1夜",long:"單次連住3夜",layout:"同時布置4件道具",meal:"準備3次營地餐",friend:"露友好感60",story:"收錄4種探索事件",clean:"過夜後整潔度≥80撤營"})[id]+'</small></div>').join("")+'</div><h3>全台營位手帳</h3><div class="stay-sites">'+E.ids.map(id=>{const z=s.sites[id];return '<div><span>'+esc(E.by[id].name)+'</span><small>'+(z?.nights||0)+' 夜 · '+(z?.badges.length||0)+'/7</small></div>';}).join("")+'</div><details class="stay-log"><summary>最近生活紀錄</summary>'+s.journal.slice(0,15).map(r=>'<div><b>第 '+day(r.minute)+' 日 · '+esc(E.by[r.camp].name)+'</b><small>'+esc(r.detail)+'</small></div>').join("")+'</details>';
}
function panel(w,c,stats){
 sync(w);const a=w.stay?.active;
 const n=E.schedule(w.minutes,c.weather);if(npcAt!==n.id||!n.present)npcNear=false;
 if(a&&!a.slots[chosen]&&!select&&chosen>=0)chosen=-1;
 const head=scene(w,c);
 if(!a)return head+'<div class="stay-checkin"><h3>留在這裡住幾天</h3><p>報到費 $15，住宿每晚 $8。帳篷與兩件入門道具已備妥；撤營會收回所有可攜道具。</p>'+btn("報到並開始露營 $15","checkin",stats.fund<15,"primary")+'</div>'+book(w);
 return head+'<div class="stay-tabs">'+[["layout","營位布置"],["life","露營日常"],["book","生活手帳"]].map(([id,n])=>btn(n,"pane:"+id,false,pane===id?"selected":"")).join("")+'</div>'+(pane==="layout"?layout(w,c,stats):pane==="life"?life(w,c,stats):book(w))+'<div class="stay-exit"><small>目前已住 '+a.nights+' 夜 · 整潔 '+a.tidy+'%。'+(a.nights>=1&&a.tidy>=80?"可取得無痕認證。":"過夜且整潔80以上可取得無痕認證。")+'</small>'+btn("收帳、撤營","checkout",false,"outline")+'</div>';
}
function ui(cmd,w,rerender,commit){
 sync(w);const a=w.stay?.active;
 if(cmd.startsWith("pane:")){pane=cmd.slice(5);select=null;chosen=-1;rerender();return;}
 if(cmd==="clear"){select=null;chosen=-1;rerender();return;}
 if(cmd.startsWith("select:")&&a){const k=cmd.slice(7);if(w.stay.kit.includes(k)){select=k;chosen=-1;pane="layout";rerender();$("stayScene")?.scrollIntoView?.({behavior:"smooth",block:"center"});}return;}
 if(cmd.startsWith("tile:")&&a){const i=Number(cmd.slice(5));if(!Number.isInteger(i)||i<0||i>=PLOTS)return;if(select&&!a.slots[i]){const k=select;select=null;chosen=i;commit("place:"+k+":"+i);return;}chosen=i;select=null;pane="layout";rerender();return;}
 if(cmd==="npc"&&a){npcNear=true;npcAt=E.schedule(w.minutes,root.ShanlanWorldEngine.climate(w).weather).id;pane="life";select=null;chosen=-1;rerender();return;}
 if(["chat","tea","help"].includes(cmd)&&!npcNear)return;
 if(cmd==="checkout"&&!confirm("收起所有道具並離開本次營位？已取得認證與手帳將保留。"))return;
 if(cmd==="checkin"){pane="layout";select=null;chosen=-1;actor=[49,97];}
 if(cmd==="checkout"){select=null;chosen=-1;npcNear=false;}
 commit(cmd);
}
function walk(x,y,cmd){
 const el=$("stayActor");if(!el)return;
 const id=++token,dist=Math.hypot(actor[0]-x,actor[1]-y),ms=Math.min(750,Math.max(180,dist*11));
 npcNear=false;walkBusy=true;actor=[clamp(x,7,94),clamp(y,53,97)];el.style.transition="left "+ms+"ms linear,top "+ms+"ms linear";el.style.left=actor[0]+"%";el.style.top=actor[1]+"%";el.style.zIndex=10+Math.round(actor[1]);
 setTimeout(()=>{if(id!==token||!$("stayScene")||root.Phase2Preview.view().tab!=="travel")return;walkBusy=false;root.ShanlanWorldUI.act("stay:"+(cmd||"ground"));},ms+10);
}
function ground(e){const rect=$("stayScene")?.getBoundingClientRect();if(!rect)return;walk((e.clientX-rect.left)*100/rect.width,(e.clientY-rect.top)*100/rect.height,"ground");}
function walkTo(i){const w=root.ShanlanWorldUI.exportState(),c=root.ShanlanWorldEngine.climate(w);if(i===6){const n=E.schedule(w.minutes,c.weather);if(n.present)walk(n.x-8,n.y+3,"npc");return;}const p=P[i];if(p)walk(p[0],Math.min(97,p[1]+7),"tile:"+i);}
root.ShanlanStayUI={panel,act(cmd,w,render,commit){if(cmd==="ground"){render();return;}if(walkBusy)return;ui(cmd,w,render,commit);},ground,walkTo,leave(){token++;walkBusy=false;},reset(){lastCamp="";token++;walkBusy=false;}};
})(typeof window!=="undefined"?window:globalThis);
