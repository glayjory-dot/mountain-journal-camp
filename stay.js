/* V2.7.0 — campsite construction, navigation, layout collections and local stories. */
(function(root){
"use strict";
const KIT={
 tent:{name:"旅人帳篷",sprite:0,price:0,desc:"睡覺過夜"},
 canopy:{name:"遮雨天幕",sprite:1,price:45,desc:"雨天提升睡眠品質"},
 table:{name:"折疊餐桌",sprite:2,price:0,desc:"用餐與分享茶點"},
 fire:{name:"營火盆",sprite:3,price:32,desc:"晴朗黃昏營火"},
 lantern:{name:"營地燈",sprite:7,price:0,desc:"夜間聊天照明"},
 lounge:{name:"休憩椅組",sprite:11,price:38,desc:"休息恢復體力"},
 stove:{name:"戶外料理爐",art:0,price:54,desc:"料理額外回復8體力"},
 hammock:{name:"木架吊床",art:1,price:58,desc:"午休額外回復體力"},
 water:{name:"便攜洗滌水桶",art:2,price:34,desc:"清洗器具，提升整潔"},
 drying:{name:"晾曬衣架",art:3,price:38,desc:"晾曬裝備，提升整潔"},
 crate:{name:"戶外收納箱",art:4,price:29,desc:"睡前整理可省清潔消耗"},
 mat:{name:"野餐地墊",art:5,price:25,desc:"提升營位舒適度"},
 string:{name:"暖光串燈",art:6,price:48,desc:"夜色氛圍，提升舒適"},
 wind:{name:"折疊擋風屏",art:7,price:43,desc:"雨霧天睡眠額外回復"},
 coffee:{name:"手沖咖啡站",art:8,price:65,desc:"消耗補給換取舒心茶歇"}
};
const START=["tent","table","lantern"],PLOTS=6;
const WIDTH=9,HEIGHT=7,ENTRY=[4,6],ANCHORS=[[0,0],[3,0],[6,0],[0,3],[3,3],[6,3]];
const DIMS={tent:[2,2],canopy:[2,2],table:[2,1],fire:[1,1],lantern:[1,1],lounge:[2,1],stove:[1,1],hammock:[2,1],water:[1,1],drying:[2,1],crate:[1,1],mat:[2,1],string:[2,1],wind:[2,1],coffee:[1,1]};
const THEMES={
 creek:{name:"溪畔草坪",art:"camp.webp",color:"#7c9b70",rocks:[[8,0],[8,1],[0,6]],motif:"水聲"},
 coast:{name:"海風砂地",art:"coast-view.webp",color:"#bcad83",rocks:[[8,0],[0,5],[0,6]],motif:"潮汐"},
 woods:{name:"山林營位",art:"forest-view.webp",color:"#708d62",rocks:[[8,0],[8,1],[0,6],[8,6]],motif:"林影"},
 alpine:{name:"高山平台",art:"alpine.webp",color:"#879080",rocks:[[8,0],[8,1],[8,5],[0,6]],motif:"雲海"},
 east:{name:"山海草原",art:"east.webp",color:"#8caa77",rocks:[[8,0],[8,4],[0,6]],motif:"山海"},
 south:{name:"南境暖坡",art:"south.webp",color:"#a1a876",rocks:[[8,0],[8,5],[0,6]],motif:"暖風"}
};
const STYLE={
 light:{name:"輕量旅人",desc:"帳篷、餐桌、營燈，總道具3至5件",reward:35,need:["tent","table","lantern"],min:3,max:5},
 cozy:{name:"森林美學",desc:"吊床、地墊、串燈、營燈，總道具至少6件",reward:75,need:["hammock","mat","string","lantern"],min:6,max:15},
 chef:{name:"戶外料理職人",desc:"餐桌、料理爐、水桶、咖啡站，總道具至少6件",reward:85,need:["table","stove","water","coffee"],min:6,max:15},
 rain:{name:"山雨應對師",desc:"帳篷、天幕、擋風屏、晾曬架、收納箱，總道具至少6件",reward:90,need:["tent","canopy","wind","drying","crate"],min:6,max:15}
};
const themeFor=c=>c.region==="離島"||["camp_shimen","camp_kenting"].includes(c.id)?THEMES.coast:c.highAlt?THEMES.alpine:c.region==="東部"?THEMES.east:c.region==="南部"?THEMES.south:["camp_pinglin","camp_ershui","camp_sunmoon"].includes(c.id)?THEMES.creek:THEMES.woods;
function theme(c){const t=themeFor(c),i=[...c.id].reduce((n,x)=>n+x.charCodeAt(0),0);return {...t,rocks:[...t.rocks],variant:i%5};}
const coord=(x,y)=>x+","+y;
const inBounds=(x,y)=>Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x<WIDTH&&y<HEIGHT;
const dimensions=(id,rot)=>rot?[DIMS[id][1],DIMS[id][0]]:DIMS[id];
function footprint(p){if(!p||!own(DIMS,p.id)||!inBounds(p.x,p.y))return[];const [w,h]=dimensions(p.id,p.rot);return Array.from({length:w*h},(_,i)=>[p.x+i%w,p.y+Math.floor(i/w)]);}
function blocked(c,layout,except){const b=new Set(theme(c).rocks.map(v=>coord(...v)));for(const p of layout)if(p.id!==except)for(const v of footprint(p))b.add(coord(...v));return b;}
function paths(c,layout,start=ENTRY,except){const b=blocked(c,layout,except),q=[start],prev=new Map([[coord(...start),null]]);if(!inBounds(...start)||b.has(coord(...start)))return new Map();for(let i=0;i<q.length;i++){const [x,y]=q[i],k=coord(x,y);for(const [a,z] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){const n=coord(a,z);if(inBounds(a,z)&&!b.has(n)&&!prev.has(n)){q.push([a,z]);prev.set(n,k);}}}return prev;}
function route(c,layout,start,end){const prev=paths(c,layout,start),k=coord(...end);if(!prev.has(k))return null;const out=[];for(let at=k;at!==null;at=prev.get(at))out.unshift(at.split(",").map(Number));return out;}
function valid(c,layout,p){const f=footprint(p),b=blocked(c,layout,p.id);if(!f.length||f.some(([x,y])=>!inBounds(x,y)||coord(x,y)===coord(...ENTRY)||b.has(coord(x,y))))return false;
 const next=layout.filter(x=>x.id!==p.id).concat(p),locked=blocked(c,next);const reachable=paths(c,next);if(reachable.size!==WIDTH*HEIGHT-locked.size)return false;
 // Every prop must border a walkable tile, so removing one can never reveal a sealed pocket.
 return next.every(it=>footprint(it).some(([x,y])=>[[x+1,y],[x-1,y],[x,y+1],[x,y-1]].some(v=>reachable.has(coord(...v)))));
}
function cleanLayout(c,raw,kit){const out=[];for(const x of Array.isArray(raw)?raw.slice(0,Object.keys(KIT).length):[]){if(!x||!kit.includes(x.id)||out.some(p=>p.id===x.id))continue;const p={id:x.id,x:x.x,y:x.y,rot:x.rot===true};if(valid(c,out,p))out.push(p);}return out;}
function legacy(c,slots,kit){return cleanLayout(c,ANCHORS.map(([x,y],i)=>({id:slots?.[i],x,y,rot:false})),kit);}
function slotsFor(layout){return ANCHORS.map(([x,y])=>layout.find(p=>p.x===x&&p.y===y)?.id||null);}
function meetsStyle(layout,id){const v=STYLE[id];return !!v&&layout.length>=v.min&&layout.length<=v.max&&v.need.every(k=>layout.some(p=>p.id===k));}
const STORY_LOCAL=["溪光與茶香","北岸海風","神木的年輪","竹林霧笺","谷地暖湯","鐵道田園","湖岸倒影","雲頂草原","山稜星圖","茶山晨光","流螢山谷","珊瑚暮色","山海相望","峽谷岩紋","牧場銀河","林泉樹影","玄岩潮歌","礁岸藍海","海島朝陽","部落海灣"];
const STORY_TEXT=[
 ["露友把溪聲錄進手帳，說第一次背帳過來時連營釘都忘了帶。","你們為下次茶山之旅畫了一張雨備清單，約定還要一起喝早茶。","露友把溪畔的茶香明信片交給你，說熟悉的水聲讓每次重逢都像回家。"],
 ["北岸的風搖著燈繩，露友聊起第一次見到海上夕陽。","你們試著把營位的布置草圖留在手帳，記下海風讓人學會耐心。","他送你一幅白色風車的速寫，邀你下次再來聽海。"],
 ["露友指著高大的樹影，說在森林裡慢慢走是他最喜歡的事。","清晨霧散，你們分享一杯熱飲，聊起如何輕裝又珍惜山林。","露友拿出神木年輪的手繪，請你把它收進旅途回憶。"],
 ["霧從竹梢滑下來，露友分享自己如何用文字記錄山色。","你們一起在手帳畫下竹葉，約定再收集不同季節的綠。","他送你一張墨綠色的竹海書籤，紀念幾趟不期而遇的旅程。"],
 ["露友端著熱茶，談到山谷裡最喜歡的安靜早晨。","你們交換暖食與裝備整理的心得，把一夜的小插曲寫成趣事。","他把谷地暖霧圖留給你，說不必趕路也能享受每一站。"],
 ["火車聲遠遠傳來，露友拿出以前收集的車票造型紀念卡。","你們在餐桌交換旅行路線，約好有一天慢慢搭車繞一圈。","露友把自己畫的田園鐵道明信片送給你，紀念這些慢旅行。"],
 ["露友看著湖面，說每個早晨的倒影都不同。","你們在帳篷旁一起寫下湖色觀察，聊起沿途錯過的風景。","他送來湖岸月痕手繪，當作重逢與湖光的紀念。"],
 ["露友把遠山輪廓畫進筆記，笑說雲總是比畫筆跑得快。","你們在營位交換相片構圖心得，約定下次帶著更輕的行囊。","露友送你雲頂草坡的小畫，祝你每趟出發都能自在。"],
 ["露友坐在平台看遠山，說最難忘的是等待雲霧散去的時刻。","你們在布置好的營位整理高山旅程的回憶，聊起山中的日夜。","他展開一幅山稜星圖，請你把這份安靜收藏起來。"],
 ["茶香隨晨霧飄來，露友分享自己喜愛的山中早晨。","你們一邊喝熱飲一邊聊手沖，寫下屬於兩人的旅途配方。","他送你一張茶山曙光小畫，紀念又一次晨光下的重逢。"],
 ["夜色讓山谷格外安靜，露友笑著翻開低光觀察筆記。","你們交換自然手帳，約定只留下文字與回憶，不打擾小生命。","他分享一幅流螢星河畫作，將這段夜間旅行變成紀念。"],
 ["露友拿出畫著珊瑚色海面的明信片，說海濱日落總讓人放慢腳步。","你們一起整理營位，聊起海邊生活與無痕旅行。","露友送來南方海灣的暮光手繪，祝你下一站也有好天氣。"],
 ["露友分享從山腳看向海面的速寫，說山海交界怎麼拍都好看。","你們泡一杯茶，整理旅行中各種風景，做成一頁雨天也能讀的手帳。","他送你一張山海交界畫作，紀念這幾次相遇。"],
 ["露友帶著岩壁紋理的素描，聊起大地的顏色與時間。","你們一起把地景速寫裝訂成小冊，約好下次再記錄不同角度。","他把峽谷光帶的一頁留給你，說每個旅人都有自己的觀察方式。"],
 ["草原上的夜色讓露友想起第一次觀星，他翻出舊星圖和你分享。","你們聊起夜間的安靜時光，把喜愛的星空顏色記進手帳。","他送你草原銀河的圖卡，紀念這段平靜的旅人友誼。"],
 ["露友在林蔭下泡茶，談起每次聞到森林氣味便覺得自在。","你們一邊整理裝備一邊交換聲音筆記，記錄林間的一日。","他送你林泉樹影小畫，希望你回到家也記得這份放鬆。"],
 ["露友分享海岸岩石的線稿，說潮聲每天都像新的故事。","你們談起海島生活，把減少旅行垃圾的小方法寫在手帳。","他送來玄岩潮歌的圖卡，替離島旅行留下一頁。"],
 ["露友手上有藍海的觀察筆記，說最喜歡遠遠欣賞海洋生物。","你們合寫一張尊重海洋生活的小卡，約好把記錄留給未來。","他把礁岸的藍色手繪贈給你，提醒自己永遠珍惜每次相遇。"],
 ["露友說朝陽是他旅行中最喜歡的時刻，拿出幾張晨光圖。","你們一起比較海面在不同時刻的顏色，寫下各自的印象。","他送你海上朝陽的明信片，祝福你在每趟旅程找到新的起點。"],
 ["露友在營位分享海灣速寫，也聊到尊重在地文化與生活界線。","你們把旅途中想記住的禮貌與風景整理成一本小手帳。","他送你一張海灣星幕圖，說再訪時仍歡迎你帶著尊重與好奇心。"]
];
const storyText=(i,n)=>STORY_TEXT[i]?.[n-1]||"你們交換旅途記憶。";
const storyTitle=(i,n)=>[STORY_LOCAL[i]+"・初識","旅行約定・"+STORY_LOCAL[i],"珍藏回憶・"+STORY_LOCAL[i]][n-1];
const STORY_NEED=[{bond:20,nights:0,desc:"好感20、已布置餐桌"},{bond:45,nights:1,desc:"好感45、累積住1夜、本次布置5件"},{bond:75,nights:3,desc:"好感75、累積住3夜、取得任一布置認證"}];
function storyReason(r,a){if(r.chapter>=3)return "三章已完成";const q=STORY_NEED[r.chapter];if(r.bond<q.bond||r.nights<q.nights)return q.desc;
 if(r.chapter===0&&!a.layout.some(p=>p.id==="table")||r.chapter===1&&a.layout.length<5||r.chapter===2&&!r.styles.length)return q.desc;return "";}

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
const DAY_ACTIONS=["meal","nap","fire","chat","tea","help","event","brew","wash","dry","chapter","organize"];
const int=(x,min,max,d=min)=>Number.isFinite(x)?Math.min(max,Math.max(min,Math.floor(x))):d;
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n)), own=(o,k)=>Object.hasOwn(o,k);
const day=m=>Math.floor(m/1440)+1;
function make(camps){
 const ids=camps.map(c=>c.id),by=Object.fromEntries(camps.map(c=>[c.id,c]));
 const blank=()=>({visits:0,nights:0,bestLayout:0,meals:0,bond:0,events:[],clean:0,maxStay:0,badges:[],styles:[],chapter:0,plan:[]});
 const fresh=()=>({schema:1,kit:START.slice(),sites:{},active:null,journal:[]});
 function normalize(raw,location,traveling,minutes=0){
  const s=fresh();if(!raw||raw.schema!==1)return s;
  s.kit=[...new Set([...START,...(Array.isArray(raw.kit)?raw.kit.filter(k=>own(KIT,k)):[])])];
  for(const id of ids){const a=raw.sites?.[id];if(!a||typeof a!=="object")continue;const r=blank();
   for(const k of ["visits","nights","meals","clean","maxStay"])r[k]=int(a[k],0,99999);
   r.bestLayout=int(a.bestLayout,0,Object.keys(KIT).length);r.bond=int(a.bond,0,100);r.styles=Object.keys(STYLE).filter(k=>Array.isArray(a.styles)&&a.styles.includes(k));r.chapter=int(a.chapter,0,3);r.plan=cleanLayout(by[id],a.plan,s.kit);
   r.events=[...new Set((Array.isArray(a.events)?a.events:[]).filter(x=>EVENTS.some(e=>e.id===x)))];
   r.badges=badges(r);s.sites[id]=r;
  }
  const a=raw.active,seen=new Set();
  if(!traveling&&a&&ids.includes(location)&&a.camp===location&&a.started<=minutes&&Number.isFinite(a.started)){
   const layout=Array.isArray(a.layout)?cleanLayout(by[location],a.layout,s.kit):legacy(by[location],a.slots,s.kit);const slots=slotsFor(layout);
   s.active={camp:location,started:int(a.started,0,minutes),slots,layout,tidy:int(a.tidy,0,100,90),nights:int(a.nights,0,9999),lastNight:int(a.lastNight,-1,day(minutes),-1),dailyDay:int(a.dailyDay,0,day(minutes)),daily:[...new Set((Array.isArray(a.daily)?a.daily:[]).filter(k=>DAY_ACTIONS.includes(k)))],fireUntil:int(a.fireUntil,0,Math.min(10000000,minutes+120)),};
   s.sites[location]??=blank();
  }
  for(const r of (Array.isArray(raw.journal)?raw.journal:[]).slice(0,40)){if(!r||!ids.includes(r.camp)||!["checkin","sleep","meal","friend","event","checkout","layout","style","chapter","activity"].includes(r.type))continue;s.journal.push({camp:r.camp,type:r.type,minute:int(r.minute,0,10000000),detail:typeof r.detail==="string"?r.detail.slice(0,70):""});}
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
 function conditions(w,c){const a=w.stay?.active,slots=a?.layout?.map(p=>p.id)||a?.slots||[];return {sleep:slots.includes("tent"),table:slots.includes("table"),rain:slots.includes("canopy"),fire:slots.includes("fire"),light:slots.includes("lantern"),lounge:slots.includes("lounge"),comfort:Math.min(100,slots.filter(Boolean).length*9+(a?.tidy||0)*.22+(slots.includes("mat")?8:0)+(slots.includes("string")?6:0)),weather:c.weather};}
 function act(w,cmd,stats,climate){
  const fail=reason=>({ok:false,reason}),now=w.minutes;
  if(!ids.includes(w.location)||w.active||typeof cmd!=="string")return fail("請先抵達營地");const camp=by[w.location];
  const s=normalize(w.stay,w.location,false,now),a=s.active,r=s.sites[w.location]||blank(),effect={};
  let minutes=0,supplies=w.supplies,msg="",entry=null;
  if(now>9990000)return fail("時間已達此版本上限");
  const log=(type,detail)=>entry={camp:w.location,type,detail,minute:now+minutes};
  const pay=n=>{effect.fund=-n;};const cost=n=>{effect.energy=-n;};const mood=n=>{effect.mood=n;};
  if(cmd==="checkin"){
   if(a)return fail("已在營位住宿中");
   s.active={camp:w.location,started:now,slots:Array(PLOTS).fill(null),layout:[],tidy:90,nights:0,lastNight:-1,dailyDay:day(now),daily:[],fireUntil:0};
   r.visits=Math.min(99999,r.visits+1);minutes=15;pay(15);msg="已報到，選擇帳篷再點選地塊搭設。";log("checkin","營位報到");
  }else{
   if(!a)return fail("先完成營位報到");
   if(a.dailyDay!==day(now)){a.dailyDay=day(now);a.daily=[];}
   const c=conditions({stay:s},climate),has=k=>a.layout.some(p=>p.id===k),used=k=>a.daily.includes(k);
   const once=k=>{if(used(k))return false;a.daily.push(k);return true;};
   const [type,id,slotRaw,yRaw,rotRaw]=cmd.split(":");
   const updateLayout=next=>{a.layout=next;a.slots=slotsFor(next);r.bestLayout=Math.max(r.bestLayout,next.length);if(!has("fire"))a.fireUntil=0;};
   function place(id,x,y,rot){if(!s.kit.includes(id)||!valid(camp,a.layout,{id,x,y,rot}))return false;updateLayout(a.layout.filter(p=>p.id!==id).concat({id,x,y,rot}));return true;}
   if(type==="buy"){
    if(!own(KIT,id)||s.kit.includes(id)||!KIT[id].price)return fail("已擁有或不存在的營位道具");
    s.kit.push(id);pay(KIT[id].price);minutes=15;msg="已購買 "+KIT[id].name+"，可攜至各營地。";
   }else if(type==="place"||type==="build"){
    let x,y,rot=false;
    if(type==="place"){const slot=Number(slotRaw);if(!Number.isInteger(slot)||slot<0||slot>=PLOTS||a.slots[slot])return fail("請選擇空的營位地塊");[x,y]=ANCHORS[slot];}
    else{if(!/^[0-8]$/.test(slotRaw||"")||!/^[0-6]$/.test(yRaw||"")||!["0","1"].includes(rotRaw))return fail("無效放置座標");x=Number(slotRaw);y=Number(yRaw);rot=rotRaw==="1";}
    const existing=a.layout.find(p=>p.id===id);if(existing&&existing.x===x&&existing.y===y&&existing.rot===rot)return fail("道具已在此位置");
    if(!place(id,x,y,rot))return fail("無法放置：請避開障礙、入口及其他裝備，並保留通道。");
    if(id==="fire")a.fireUntil=0;minutes=10;cost(2);msg=KIT[id].name+" 已就位。";if(r.bestLayout>=4&&!r.badges.includes("layout"))log("layout","布置4種道具");
   }else if(type==="pack"||type==="remove"){
    const k=type==="pack"?a.slots[Number(id)]:id;if(!a.layout.some(p=>p.id===k))return fail("沒有可收起的道具");
    updateLayout(a.layout.filter(p=>p.id!==k));msg=KIT[k].name+" 已收入行囊。";minutes=5;
   }else if(cmd==="remember"){
    if(!a.layout.length)return fail("先布置營位再保存配置");r.plan=a.layout.map(p=>({...p}));msg="已記住此營地的配置。";
   }else if(cmd==="restore"){
    const plan=cleanLayout(camp,r.plan,s.kit);if(!plan.length)return fail("尚無可套用的配置");if(JSON.stringify(plan)===JSON.stringify(a.layout))return fail("目前已使用相同配置");updateLayout(plan);a.fireUntil=0;cost(plan.length*2);minutes=plan.length*10;msg="已依保存配置重新布置。";
   }else if(type==="style"){
    if(!own(STYLE,id)||r.styles.includes(id)||!meetsStyle(a.layout,id))return fail("尚未符合布置認證或已領取");
    r.styles.push(id);effect.fund=STYLE[id].reward;mood(5);minutes=15;msg="取得 "+STYLE[id].name+" 認證，獎勵 $"+STYLE[id].reward+"。";log("style",STYLE[id].name);
   }else if(cmd==="chapter"){
    if(!schedule(now,climate.weather).present||used("chapter"))return fail("今日已交流或露友休息中");const reason=storyReason(r,a);if(reason)return fail(reason);
    once("chapter");r.chapter++;minutes=40;cost(3);effect.fund=25*r.chapter;mood(8);msg=storyTitle(ids.indexOf(w.location),r.chapter)+" 完成。 "+storyText(ids.indexOf(w.location),r.chapter);log("chapter",msg);
   }else if(["brew","wash","dry","organize"].includes(cmd)){
    const req={brew:"coffee",wash:"water",dry:"drying",organize:"crate"}[cmd];if(!has(req)||used(cmd))return fail("需要布置對應道具且每天限一次");
    if(cmd==="brew"){if(supplies<1)return fail("需要一份旅行補給");supplies--;minutes=25;effect.energy=9;mood(13);msg="享用手沖咖啡，心情+13。";}
    if(cmd==="wash"){minutes=25;cost(2);a.tidy=clamp(a.tidy+22,0,100);msg="洗淨餐具，整潔+22。";}
    if(cmd==="dry"){if(climate.weather==="rain"&&!has("canopy"))return fail("雨天需先布置天幕再整理濕裝備");minutes=40;cost(2);a.tidy=clamp(a.tidy+18,0,100);mood(3);msg=climate.weather==="rain"?"在遮蔭區整理濕裝備，整潔+18。":"晾曬裝備，整潔+18。";}
    if(cmd==="organize"){minutes=20;cost(1);a.tidy=clamp(a.tidy+15,0,100);msg="收納行囊，整潔+15。";}
    once(cmd);log("activity",msg);
   }else if(cmd==="meal"){
    if(!has("table"))return fail("先布置折疊餐桌");if(supplies<1)return fail("旅行補給不足，可到營地補給點補貨");
    if(!once("meal"))return fail("今日已準備過營地餐");supplies--;r.meals=Math.min(99999,r.meals+1);a.tidy=clamp(a.tidy-12,0,100);effect.energy=23+(has("stove")?8:0);mood(8);minutes=45;msg="享用營地餐，體力與心情恢復。";log("meal","戶外餐桌料理");
   }else if(cmd==="buyfood"){
    if(supplies>=8)return fail("補給已滿");supplies++;pay(19);minutes=10;msg="營地補給 +1。";
   }else if(cmd==="nap"){
    if(!has("tent")&&!has("lounge")&&!has("hammock"))return fail("先布置帳篷或休憩椅");if(!once("nap"))return fail("今日已休息過");
    effect.energy=has("hammock")?36:has("lounge")?30:20;mood(3);minutes=120;msg="休息後恢復體力。";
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
    r.nights=Math.min(99999,r.nights+1);r.maxStay=Math.max(r.maxStay,a.nights);a.tidy=clamp(a.tidy-(has("crate")?4:8),0,100);
    effect.energy=(climate.weather==="rain"&&!c.rain?42:58)+(has("wind")&&climate.weather!=="clear"?6:0);mood(c.comfort>=65?10:6);msg="過夜完成，迎接新的一天。";log("sleep","第 "+a.nights+" 夜");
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
    minutes=30;const clean=a.tidy>=80&&a.nights>=1;a.fireUntil=0;if(clean)r.clean=Math.min(99999,r.clean+1);if(a.layout.length)r.plan=a.layout.map(p=>({...p}));s.active=null;msg=clean?"已無痕撤營，全部道具已收入行囊。":"已撤營，道具已收入行囊。此次未取得無痕認證。";log("checkout",clean?"無痕撤營":"撤營完成");
   }else return fail("無效露營操作");
  }
  if(stats.fund+(effect.fund||0)<0||stats.energy+(effect.energy||0)<0)return fail("旅費或體力不足");
  r.badges=badges(r);s.sites[w.location]=r;
  if(entry)s.journal=[entry,...s.journal].slice(0,40);
  return {ok:true,state:{...w,minutes:Math.min(10000000,now+minutes),supplies,stay:s},effect,msg};
 }
 return {fresh,normalize,act,count,badges,blank,conditions,schedule,eventFor,by,ids,theme,valid,blocked,route,paths,footprint,meetsStyle,storyReason,storyTitle};
}
if(typeof module!=="undefined"&&module.exports){module.exports={make,KIT,BADGES,EVENTS,START,PLOTS,WIDTH,HEIGHT,ENTRY,ANCHORS,DIMS,STYLE,STORY_NEED,theme,valid,blocked,route,paths,footprint,meetsStyle,storyReason,storyTitle};return;}
const E=make(CAMPS);root.ShanlanStayEngine=E;
const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const $=id=>document.getElementById(id);
const btn=(label,cmd,disabled=false,cls="")=>'<button class="'+cls+'" '+(disabled?"disabled ":"")+'onclick="ShanlanWorldUI.act('+esc(JSON.stringify("stay:"+cmd))+')">'+esc(label)+'</button>';
const sprite=k=>{const v=KIT[k];return v.art!==undefined?'<span class="stay-sprite new-prop" style="--sx:'+(v.art%3*50)+'%;--sy:'+Math.floor(v.art/3)*50+'%"></span>':'<span class="stay-sprite" style="--sx:'+(v.sprite%4*100/3)+'%;--sy:'+Math.floor(v.sprite/4)*50+'%"></span>';};
let pane="layout",select=null,chosen=null,rot=false,actor=ENTRY.slice(),token=0,lastCamp="",lastStart=-1,walkBusy=false,npcNear=false,npcAt="",gesture="",effectUntil=0;
const sync=w=>{const started=w.stay?.active?.started??-1;if(lastCamp!==w.location||lastStart!==started){lastCamp=w.location;lastStart=started;actor=ENTRY.slice();pane="layout";select=null;chosen=null;rot=false;npcNear=false;token++;walkBusy=false;gesture="";}};
function art(w){return theme(E.by[w.location]).art;}
function face(id){const i=E.ids.indexOf(id);return '<span class="stay-face" style="--fx:'+((i%5)*25)+'%;--fy:'+Math.floor(i/5)*100/3+'%"></span>';}
const pos=(x,y)=>'left:'+((x+.5)*100/WIDTH)+'%;top:'+((y+.5)*100/HEIGHT)+'%;';
const at=(a,x,y)=>a.layout.find(p=>footprint(p).some(v=>v[0]===x&&v[1]===y));
const campNow=w=>E.by[w.location];
function npcSpot(w){const a=w.stay.active,n=E.schedule(w.minutes,root.ShanlanWorldEngine.climate(w).weather),p=paths(campNow(w),a.layout),tx=n.x>50?7:1,ty=n.y>70?5:2;return [...p.keys()].map(k=>k.split(",").map(Number)).filter(v=>coord(...v)!==coord(...ENTRY)).sort((a,b)=>Math.hypot(a[0]-tx,a[1]-ty)-Math.hypot(b[0]-tx,b[1]-ty))[0]||ENTRY;}
function yard(w,c){
 const a=w.stay.active,camp=campNow(w),t=theme(camp),n=E.schedule(w.minutes,c.weather),data=root.ShanlanEcologyEngine.DATA[w.location],rock=new Set(t.rocks.map(v=>coord(...v))),fire=a.fireUntil>w.minutes&&c.weather!=="rain";
 if(blocked(camp,a.layout).has(coord(...actor)))actor=ENTRY.slice();
 const selected=a.layout.find(p=>p.id===chosen),current=select?KIT[select]:null;
 let cells="",props="";
 for(let y=0;y<HEIGHT;y++)for(let x=0;x<WIDTH;x++){const p=at(a,x,y),entry=coord(x,y)===coord(...ENTRY),stone=rock.has(coord(x,y)),can=select&&valid(camp,a.layout,{id:select,x,y,rot});const cls=(entry?" entrance":stone?" rock":p?" occupied":"")+(can?" valid-target":"")+(p?.id===chosen?" chosen":"")+(select&&!can?" forbidden":"");
  cells+='<button type="button" aria-label="'+esc(entry?"營位入口":stone?"地形障礙 "+(x+1)+"-"+(y+1):p?KIT[p.id].name+" "+(x+1)+"-"+(y+1):"地塊 "+(x+1)+"-"+(y+1))+'" class="yard-cell'+cls+'" style="'+pos(x,y)+'--tile-shade:'+((x*7+y*13+t.variant)%3)+'" '+(stone?"disabled ":"")+'onclick="ShanlanStayUI.cell('+x+','+y+')">'+(entry?'入口':stone?'<i></i>':"")+'</button>';
 }
 for(const p of a.layout){const [ww,hh]=dimensions(p.id,p.rot);const glowing=(p.id==="fire"&&fire||["lantern","string"].includes(p.id)&&["night","dusk"].includes(c.time));props+='<div class="yard-prop '+(p.id===chosen?"picked ":"")+(glowing?"glow ":"")+(p.id==="fire"&&!fire?"unlit ":"")+(p.rot?"turned":"")+'" style="'+pos(p.x+(ww-1)/2,p.y+hh-1)+'width:'+Math.min(34,ww*100/WIDTH*1.13)+'%;z-index:'+(20+(p.y+hh)*10)+'">'+sprite(p.id)+(p.id===chosen?'<small>'+esc(KIT[p.id].name)+'</small>':'')+(p.id==="fire"&&fire?'<i class="yard-flame"></i>':"")+'</div>';}
 if(n.present&&!select){const [nx,ny]=npcSpot(w);props+='<button class="yard-npc" aria-label="與'+esc(data[0])+'互動" style="'+pos(nx,ny)+'z-index:'+(30+ny*10)+'" onclick="ShanlanStayUI.npc()"><img src="./assets/traveler.webp" alt=""><small>'+esc(data[0])+'</small></button>';}
 const moving=Date.now()<effectUntil?gesture:"";
 return '<div class="yard-info"><span>'+esc(t.name)+' · 9×7 地塊</span><b>'+a.layout.length+'/'+Object.keys(KIT).length+' 件</b></div>'+(select?'<div class="yard-build-tools"><b>'+esc(KIT[select].name)+' · '+dimensions(select,rot).join("×")+'格</b>'+btn("旋轉","rotate",DIMS[select][0]===DIMS[select][1])+btn("取消","clear")+'</div>':"")+'<div id="stayScene" class="camp-yard '+(select?"building ":"")+'" data-time="'+c.time+'" data-weather="'+c.weather+'" style="--yard-color:'+t.color+'"><div class="yard-floor"></div><div class="yard-grid">'+cells+props+'<div id="stayActor" class="yard-actor '+moving+'" style="'+pos(...actor)+'z-index:'+(31+actor[1]*10)+'"><img src="./assets/traveler.webp" alt="玩家"></div></div><div class="yard-weather"></div></div><div class="yard-nav"><div class="yard-pad"><button aria-label="向上移動" onclick="ShanlanStayUI.step(0,-1)">▲</button><button aria-label="向左移動" onclick="ShanlanStayUI.step(-1,0)">◀</button><button aria-label="向下移動" onclick="ShanlanStayUI.step(0,1)">▼</button><button aria-label="向右移動" onclick="ShanlanStayUI.step(1,0)">▶</button></div><small id="yardHint" role="status">'+(current?esc("選擇 "+(rot?"旋轉後 ":"")+current.name+" · 綠色地塊可放置"):selected?esc(KIT[selected.id].name+" 已選擇"):"點空地行走，點裝備操作")+'</small></div>';
}
function scene(w,c){
 const a=w.stay?.active,t=theme(campNow(w));
 return '<div class="yard-landscape journey-town" data-time="'+c.time+'" data-weather="'+c.weather+'" style="background-image:url(./assets/'+art(w)+')"><div class="journey-light"></div><span class="stay-scene-label">專屬營位 · '+(a?("第 "+(day(w.minutes)-day(a.started)+1)+" 日"):"待報到")+'</span><span class="yard-landscape-caption">'+esc(t.name)+' · '+esc(t.motif)+'</span></div>'+(a?yard(w,c):"");
}
const INTERACT={tent:["午休","nap"],table:["享用營地餐","meal"],fire:["點亮營火","fire"],lounge:["午休","nap"],hammock:["躺在吊床休息","nap"],stove:["準備營地餐","meal"],water:["清洗器具","wash"],drying:["晾曬整理","dry"],crate:["整理收納","organize"],coffee:["沖煮咖啡","brew"]};
function layout(w,c,stats){
 const a=w.stay.active,kit=w.stay.kit,k=a.layout.find(p=>p.id===chosen),r=w.stay.sites[w.location],selected=select?KIT[select]:null,d=select?dimensions(select,rot):null,canRot=k&&dimensions(k.id,false)[0]!==dimensions(k.id,false)[1],act=k&&INTERACT[k.id];
 return '<div class="stay-guidance"><b>'+esc(selected?("準備布置 "+selected.name+"（"+d[0]+"×"+d[1]+"格）"):k?KIT[k.id].name+" · "+KIT[k.id].desc:"從行囊選擇道具，再點綠色地塊。已布置的道具可移動、旋轉及收起。")+'</b><div class="stay-controls">'+(selected?"":k?btn("移動","select:"+k.id)+(canRot?btn("原地旋轉","turn:"+k.id):"")+btn("收進行囊","remove:"+k.id)+(act?'<button class="selected" onclick="ShanlanStayUI.interact()"> '+esc(act[0])+'</button>':""):"")+'</div></div><div class="yard-plan">'+btn("記住配置","remember",!a.layout.length)+btn("套用上次配置","restore",!r.plan.length)+'<small>撤營自動記住配置，重訪時可付出布置時間及體力復原。</small></div><h3>可攜式營位道具 <small>'+kit.length+'/15</small></h3><div class="stay-kit">'+Object.keys(KIT).map(id=>{const v=KIT[id],owned=kit.includes(id),placed=a.layout.some(p=>p.id===id);return '<div class="stay-kitcard '+(select===id?"picked":"")+'">'+sprite(id)+'<b>'+esc(v.name)+'</b><small>'+DIMS[id].join("×")+' 格 · '+esc(v.desc)+'</small>'+btn(owned?(placed?"移動":"選擇"):"$"+v.price+" 購買",owned?"select:"+id:"buy:"+id,!owned&&stats.fund<v.price,select===id?"selected":"")+'</div>';}).join("")+'</div>';
}
function design(w){const a=w.stay.active,r=w.stay.sites[w.location];return '<div class="yard-style-head"><h3>營位風格圖鑑</h3><p>每座營地各有4種布置認證；改變裝備組合並驗收，首次取得可領旅費。</p></div><div class="yard-styles">'+Object.entries(STYLE).map(([id,v])=>{const done=r.styles.includes(id),ready=meetsStyle(a.layout,id);return '<article class="'+(done?"earned":"")+'"><div><b>'+esc(v.name)+(done?" ✓":"")+'</b><small>'+esc(v.desc)+'</small><small>'+v.need.map(k=>(a.layout.some(p=>p.id===k)?"✓ ":"○ ")+KIT[k].name).join(" · ")+'</small></div>'+btn(done?"已收錄":ready?"驗收 +$"+v.reward:"尚未達成","style:"+id,done||!ready)+'</article>';}).join("")+'</div>';
}
function life(w,c,stats){
 const a=w.stay.active,d=E.conditions(w,c),r=w.stay.sites[w.location],n=E.schedule(w.minutes,c.weather),data=root.ShanlanEcologyEngine.DATA[w.location],daily=a.dailyDay===day(w.minutes)?a.daily:[],done=k=>daily.includes(k),hour=c.hour,ev=E.eventFor(w,c);
 return '<div class="stay-status"><div><small>舒適度</small><b>'+Math.round(d.comfort)+' / 100</b><progress max="100" value="'+d.comfort+'"></progress></div><div><small>整潔度</small><b>'+a.tidy+' / 100</b><progress max="100" value="'+a.tidy+'"></progress></div><div><small>住宿紀錄</small><b>'+a.nights+' 夜</b><span>本次住宿</span></div></div>'+
 '<div class="stay-actions">'+btn(done("meal")?"今日已用餐":"🍳 準備營地餐 · 補給1","meal",done("meal")||!d.table||w.supplies<1)+btn(done("nap")?"今日已休息":"午后休息2小時","nap",done("nap")||!d.sleep&&!d.lounge&&!a.layout.some(p=>p.id==="hammock"))+btn("🌙 睡到清晨 · $8","sleep",!d.sleep||hour>=6&&hour<18||a.lastNight>=(hour<6?c.day-1:c.day)||stats.fund<8)+btn(done("fire")?"今日營火完成":"🔥 營火時光","fire",done("fire")||!d.fire||!["dusk","night"].includes(c.time)||c.weather==="rain")+btn("整理營位（整潔+30）","clean",a.tidy>=100||stats.energy<3)+btn("購買補給 $19","buyfood",w.supplies>=8||stats.fund<19)+btn("等待2小時","wait")+'</div>'+
 '<h3>裝備互動</h3><div class="stay-actions">'+[["brew","coffee","手沖咖啡・補給1"],["wash","water","清洗器具"],["dry","drying","晾曬裝備"],["organize","crate","整理收納"]].map(([cmd,id,label])=>btn(done(cmd)?"今日完成："+label:label,cmd,done(cmd)||!a.layout.some(p=>p.id===id)||cmd==="brew"&&w.supplies<1||cmd==="dry"&&c.weather==="rain"&&!d.rain)).join("")+'</div>'+
 '<div class="stay-person"><div class="stay-person-profile">'+face(w.location)+'<div><b>'+esc(data[0])+'</b><small>'+esc(data[1])+' · '+esc(n.label)+'</small><small>好感度 '+r.bond+'/100</small><progress max="100" value="'+r.bond+'"></progress></div></div><p>'+(!n.present?"露友現在睡覺，早上6點再來。":npcNear?"「"+esc(data[2])+"」":"點上方場景的露友，就能走到旁邊交流。")+'</p><div class="stay-actions">'+btn(done("chat")?"今日聊過":"交換故事 +6","chat",done("chat")||!n.present||!npcNear)+btn(done("tea")?"今日已分享":"分享茶點 +10","tea",done("tea")||!n.present||!npcNear||!d.table||w.supplies<1)+btn(done("help")?"今日已幫忙":"一起整理 +8","help",done("help")||!n.present||!npcNear||stats.energy<5)+'</div></div>'+
 '<div class="yard-story"><small>露友長篇故事 · '+r.chapter+'/3 章</small><h3>'+esc(r.chapter>=3?"故事珍藏完成":storyTitle(E.ids.indexOf(w.location),r.chapter+1))+'</h3><p>'+esc(r.chapter===0?"初次相識，聽露友分享這片風景。":r.chapter===1?"在營地住一晚後，交換各自旅行的約定。":r.chapter===2?"把這些年對山海的喜愛，整理成共同收藏的記憶。":"你與露友已留下三章回憶。回到這裡隨時可以再聊天。")+'</p><small>'+esc(storyReason(r,a)||"條件已達成，走近露友即可交流")+'</small>'+btn(r.chapter>=3?"已完成":"開啟下一章故事","chapter",r.chapter>=3||!!storyReason(r,a)||done("chapter")||!npcNear||!n.present)+(r.chapter?'<details><summary>已收藏的故事</summary>'+Array.from({length:r.chapter},(_,i)=>'<h4>'+esc(storyTitle(E.ids.indexOf(w.location),i+1))+'</h4><p>'+esc(storyText(E.ids.indexOf(w.location),i+1))+'</p>').join('')+'</details>':'')+'</div>'+
 '<div class="stay-event"><small>今日探索事件</small><h3>'+esc(ev.title)+'</h3><p>'+esc(ev.text)+'</p>'+(done("event")?"<p>今日事件已收錄。</p>":'<div class="stay-actions">'+ev.choices.map((v,i)=>btn(v[0],"event:"+ev.id+":"+i)).join("")+'</div>')+'</div>';
}
function book(w){
 const s=w.stay||E.fresh(),r=s.sites[w.location]||E.blank(),styleCount=Object.values(s.sites).reduce((n,r)=>n+r.styles.length,0),storyCount=Object.values(s.sites).reduce((n,r)=>n+r.chapter,0);
 return '<div class="stay-summary"><strong>營地生活認證 '+E.count(s)+' / '+(E.ids.length*Object.keys(BADGES).length)+'</strong><small>此地：'+r.visits+' 次報到・'+r.nights+' 夜・露友好感 '+r.bond+'/100</small><small>風格認證 '+styleCount+'/80 · 露友故事 '+storyCount+'/60</small></div><div class="stay-badges">'+Object.entries(BADGES).map(([id,n])=>'<div class="'+(r.badges.includes(id)?"earned":"")+'"><b>'+(r.badges.includes(id)?"✓ ":"○ ")+n+'</b><small>'+({first:"累積住宿1夜",long:"單次連住3夜",layout:"同時布置4件道具",meal:"準備3次營地餐",friend:"露友好感60",story:"收錄4種探索事件",clean:"過夜後整潔度≥80撤營"})[id]+'</small></div>').join("")+'</div><h3>全台營位手帳</h3><div class="stay-sites">'+E.ids.map(id=>{const z=s.sites[id];return '<div><span>'+esc(E.by[id].name)+'</span><small>'+(z?.nights||0)+' 夜 · '+(z?.badges.length||0)+'/7 · 布置 '+(z?.styles.length||0)+'/4 · 故事 '+(z?.chapter||0)+'/3</small></div>';}).join("")+'</div><details class="stay-log"><summary>最近生活紀錄</summary>'+s.journal.slice(0,15).map(r=>'<div><b>第 '+day(r.minute)+' 日 · '+esc(E.by[r.camp].name)+'</b><small>'+esc(r.detail)+'</small></div>').join("")+'</details>';
}
function panel(w,c,stats){
 sync(w);const a=w.stay?.active;
 const n=E.schedule(w.minutes,c.weather);if(npcAt!==n.id||!n.present)npcNear=false;
 if(a&&chosen&&!a.layout.some(p=>p.id===chosen)&&!select)chosen=null;
 const head=scene(w,c);
 if(!a)return head+'<div class="stay-checkin"><h3>留在這裡住幾天</h3><p>報到費 $15，住宿每晚 $8。帳篷與兩件入門道具已備妥；撤營會收回所有可攜道具。</p>'+btn("報到並開始露營 $15","checkin",stats.fund<15,"primary")+'</div>'+book(w);
 return head+'<div class="stay-tabs">'+[["layout","營位布置"],["life","露營日常"],["design","風格認證"],["book","生活手帳"]].map(([id,n])=>btn(n,"pane:"+id,false,pane===id?"selected":"")).join("")+'</div>'+(pane==="layout"?layout(w,c,stats):pane==="life"?life(w,c,stats):pane==="design"?design(w):book(w))+'<div class="stay-exit"><small>目前已住 '+a.nights+' 夜 · 整潔 '+a.tidy+'%。'+(a.nights>=1&&a.tidy>=80?"可取得無痕認證。":"過夜且整潔80以上可取得無痕認證。")+'</small>'+btn("收帳、撤營","checkout",false,"outline")+'</div>';
}
function ui(cmd,w,rerender,commit){
 sync(w);const a=w.stay?.active;
 if(cmd.startsWith("pane:")){pane=cmd.slice(5);select=null;chosen=null;rerender();return;}
 if(cmd==="ground"){rerender();return;}
 if(cmd==="clear"){select=null;chosen=null;rot=false;rerender();return;}
 if(cmd==="rotate"&&select){rot=!rot;rerender();return;}
 if(cmd.startsWith("select:")&&a){const k=cmd.slice(7);if(w.stay.kit.includes(k)){select=k;chosen=null;rot=a.layout.find(p=>p.id===k)?.rot||false;pane="layout";rerender();$("stayScene")?.scrollIntoView?.({behavior:"smooth",block:"center"});}return;}
 if(cmd.startsWith("turn:")&&a){const p=a.layout.find(p=>p.id===cmd.slice(5));if(p)commit("build:"+p.id+":"+p.x+":"+p.y+":"+(p.rot?0:1));return;}
 if(cmd.startsWith("cell:")&&a){const [,sx,sy]=cmd.split(":"),x=Number(sx),y=Number(sy);if(!inBounds(x,y))return;if(select){
   const k=select;if(!valid(campNow(w),a.layout,{id:k,x,y,rot})){hint("此地無法放置，請選擇綠色地塊。");return;}
   const oldRot=rot;select=null;chosen=k;const ok=commit("build:"+k+":"+x+":"+y+":"+(oldRot?1:0));if(!ok){select=k;chosen=null;rot=oldRot;rerender();}return;
  }const p=at(a,x,y);if(p){chosen=p.id;pane="layout";rerender();}return;
 }
 if(cmd.startsWith("tile:")&&a){const i=Number(cmd.slice(5));if(!Number.isInteger(i)||i<0||i>=PLOTS)return;if(select&&!a.slots[i]){const k=select;select=null;chosen=k;commit("place:"+k+":"+i);return;}chosen=a.slots[i];select=null;pane="layout";rerender();return;}
 if(cmd==="npc"&&a){npcNear=true;npcAt=E.schedule(w.minutes,root.ShanlanWorldEngine.climate(w).weather).id;pane="life";select=null;chosen=null;rerender();return;}
 if(["chat","tea","help","chapter"].includes(cmd)&&!npcNear)return;
 if(cmd==="checkout"&&!confirm("收起所有道具並離開本次營位？會記住配置，已取得認證與手帳將保留。"))return;
 if(cmd==="restore"&&a?.layout.length&&!confirm("套用上次配置將替換現在的營位布置，並消耗布置體力及時間。確定？"))return;
 if(cmd==="checkin"){pane="layout";select=null;chosen=null;actor=ENTRY.slice();}
 if(cmd==="checkout"){select=null;chosen=null;npcNear=false;}
 if(["nap","fire","meal","brew","wash","dry","organize","sleep"].includes(cmd)){gesture=cmd;effectUntil=Date.now()+2200;}
 const success=commit(cmd);if(!success){gesture="";effectUntil=0;rerender();}
}
function hint(text){const el=$("yardHint");if(el)el.textContent=text;}
function moveRoute(path,after){if(!path?.length||walkBusy)return;const id=++token;walkBusy=true;npcNear=false;
 const next=i=>{if(id!==token)return;const el=$("stayActor");if(!el){walkBusy=false;return;}
  if(i>=path.length){walkBusy=false;el.classList?.remove?.("walking");if(after)after();return;}
  actor=path[i];el.classList?.add?.("walking");el.style.left=(actor[0]+.5)*100/WIDTH+"%";el.style.top=(actor[1]+.5)*100/HEIGHT+"%";el.style.zIndex=31+actor[1]*10;setTimeout(()=>next(i+1),150);
 };next(1);
}
const state=()=>root.ShanlanWorldUI.exportState();
function cell(x,y){const w=state(),a=w.stay?.active;if(!a||walkBusy)return;if(select||at(a,x,y)){root.ShanlanWorldUI.act("stay:cell:"+x+":"+y);return;}
 const p=route(campNow(w),a.layout,actor,[x,y]);if(!p){hint("這裡無法通行。");return;}moveRoute(p,()=>{root.ShanlanWorldUI.act("stay:ground");hint("已抵達地塊 "+(x+1)+"-"+(y+1));});
}
function step(dx,dy){if(select||walkBusy)return;const w=state(),a=w.stay?.active;if(!a)return;const p=[actor[0]+dx,actor[1]+dy];if(!inBounds(...p)||blocked(campNow(w),a.layout).has(coord(...p))){hint("前方有障礙。");return;}cell(...p);}
function npc(){const w=state(),a=w.stay?.active;if(!a||select||walkBusy)return;const n=E.schedule(w.minutes,root.ShanlanWorldEngine.climate(w).weather);if(!n.present)return;moveRoute(route(campNow(w),a.layout,actor,npcSpot(w)),()=>root.ShanlanWorldUI.act("stay:npc"));}
function interact(){const w=state(),a=w.stay?.active,p=a?.layout.find(p=>p.id===chosen),act=p&&INTERACT[p.id];if(!act||walkBusy)return;const options=footprint(p).flatMap(([x,y])=>[[x-1,y],[x+1,y],[x,y-1],[x,y+1]]).map(v=>route(campNow(w),a.layout,actor,v)).filter(Boolean).sort((a,b)=>a.length-b.length);if(!options.length){hint("找不到通往道具的路徑。");return;}moveRoute(options[0],()=>root.ShanlanWorldUI.act("stay:"+act[1]));}
function walkTo(i){if(i===PLOTS){npc();return;}const p=ANCHORS[i];if(p)cell(...p);}
function leave(){token++;walkBusy=false;}
root.ShanlanStayUI={panel,act(cmd,w,render,commit){if(walkBusy)return;ui(cmd,w,render,commit);},cell,step,npc,interact,walkTo,leave,reset(){lastCamp="";lastStart=-1;leave();},debug(){return {actor:actor.slice(),select,chosen,rot,walkBusy};}};
})(typeof window!=="undefined"?window:globalThis);
