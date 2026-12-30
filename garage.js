(function(root){
"use strict";
const ITEMS=[
 ["tent","輕量雙人帳",3.0,0,"基本住宿裝備"],["sleep","睡袋防潮墊",2.4,0,"長程露營準備"],["cook","簡易炊事組",2.1,0,"山野餐食配裝"],["rain","防雨衣物",1.0,0,"雨霧路段體力減耗"],
 ["water","飲水與保溫瓶",2.2,0,"一般路段體力減耗"],["lamp","頭燈與照明",.6,24,"夜間交通體力減耗"],["tarp","收納天幕",3.4,65,"大重量露營配裝"],["chair","舒適折疊椅",2.6,45,"旅行抵達心情加成"],
 ["table","折疊桌",3.2,55,"重裝生活風格"],["coffee","手沖旅行組",1.3,30,"旅行抵達心情加成"],["tool","備用工具包",1.6,40,"機車車況耗損減少"],["camera","山海攝影組",1.1,75,"安全抵達心情加成"],
 ["winter","高山保暖衣物",2.5,52,"山路體力減耗"],["box","保溫食材箱",3.6,60,"重裝生活風格"],["power","行動充電組",1.2,48,"夜間路線配裝"],["first","旅行用品包",.7,22,"輕量路線配裝"]
].map(([id,name,weight,price,desc])=>({id,name,weight,price,desc}));
const BY=Object.assign(Object.create(null),Object.fromEntries(ITEMS.map(i=>[i.id,i])));
const START=ITEMS.filter(i=>!i.price).map(i=>i.id);
const RACKS=[{name:"基本置物",capacity:16,price:0},{name:"旅行後架",capacity:22,price:110},{name:"長途側袋",capacity:28,price:160}];
const TOURS=[
 ["river","北境溪海小旅行",["hub_north","camp_pinglin","hub_north","camp_shimen","hub_north"]],
 ["bamboo","桃竹雲霧之旅",["hub_north","camp_lala","hub_north","camp_hsinchu","hub_north"]],
 ["lake","中境湖山小巡遊",["hub_central","camp_taian","hub_central","camp_sunmoon","hub_central"]],
 ["alpine","高山雲海之旅",["hub_central","camp_qingjing","hub_central","camp_hehuanshan","hub_central"]],
 ["south","南境星空之旅",["hub_south","camp_alishan","hub_south","camp_namaxia","hub_south","camp_kenting","hub_south"]],
 ["east","東境山海之旅",["hub_east","camp_yilan","hub_east","camp_taroko","hub_east","camp_ruisui","hub_east"]],
 ["hot","東南溫泉巡遊",["hub_east","camp_chihpen","hub_east","hub_south","camp_kenting","hub_south"]],
 ["islandring","四境環島挑戰",["hub_north","hub_central","hub_south","hub_east","hub_north"]]
].map(([id,name,route])=>({id,name,route}));
const TOUR=Object.assign(Object.create(null),Object.fromEntries(TOURS.map(t=>[t.id,t])));
const num=(v,lo,hi,d=lo)=>Number.isFinite(v)?Math.max(lo,Math.min(hi,Math.floor(v))):d;
const uniq=(v,list)=>Array.isArray(v)?[...new Set(v.filter(x=>list.includes(x)))]:[];
const fresh=()=>({schema:1,fuel:100,condition:100,rack:0,owned:START.slice(),packed:START.slice(),rental:false,paint:0,rides:0,safe:0,rented:0,distance:0,refills:0,services:0,light:0,heavy:0,done:[],tour:null});
function normalize(x){
 const s=fresh();if(!x||x.schema!==1)return s;
 s.fuel=num(x.fuel,0,100,100);s.condition=num(x.condition,0,100,100);s.rack=num(x.rack,0,2);s.owned=[...new Set([...START,...uniq(x.owned,ITEMS.map(i=>i.id))])];s.packed=uniq(x.packed,s.owned);
 s.rental=x.rental===true;for(const k of ["rides","safe","rented","distance","refills","services","light","heavy"])s[k]=num(x[k],0,99999999);
 s.safe=Math.min(s.safe,s.rides);s.rented=Math.min(s.rented,s.rides);s.light=Math.min(s.light,s.rides);s.heavy=Math.min(s.heavy,s.rides);s.done=uniq(x.done,TOURS.map(t=>t.id));
 s.paint=num(x.paint,0,s.done.length>=4?2:s.done.length>=1?1:0);
 if(TOUR[x.tour?.id]&&Number.isInteger(x.tour.step)&&x.tour.step>=0&&x.tour.step<TOUR[x.tour.id].route.length-1)s.tour={id:x.tour.id,step:x.tour.step};
 return s;
}
function load(s,supplies=0){
 const weight=Math.round((s.packed.reduce((n,id)=>n+(BY[id]?.weight||0),0)+num(supplies,0,8)*.65)*10)/10,cap=RACKS[s.rack].capacity;
 return {weight,cap,ratio:weight/cap,over:weight>cap};
}
function quote(s,supplies,e,climate,owned){
 const rented=!owned.includes("moto");
 if(rented&&!s.rental)return {ok:false,reason:"尚未持有機車；可到機旅車庫開啟逐段租車。"};
 const p=load(s,supplies),weather=climate.weather;
 if(p.over)return {ok:false,reason:"裝備超出遊戲載重，請先減載。"};
 const fuel=Math.ceil(e.len/9*(1+p.ratio*.65))+(e.kind==="mountain"?4:0)+(weather==="rain"?2:0);
 const wear=Math.max(2,Math.ceil(e.len/32)+(e.kind==="mountain"?2:0)+(weather==="rain"?2:0)+(p.ratio>.8?2:0)-(s.packed.includes("tool")?2:0));
 if(!rented&&s.fuel<fuel)return {ok:false,reason:"油量不足，請先在車庫補充。"};
 if(!rented&&s.condition-wear<15)return {ok:false,reason:"車況不足，請先在車庫保養。"};
 let energy=Math.ceil(p.ratio*4)-(s.packed.includes("water")?1:0)-(weather!=="clear"&&s.packed.includes("rain")?2:0)-(e.kind==="mountain"&&s.packed.includes("winter")?2:0)-(climate.time==="night"&&s.packed.includes("lamp")?1:0);
 const mood=(s.packed.includes("chair")?2:0)+(s.packed.includes("coffee")?2:0)+(s.packed.includes("camera")?1:0);
 return {ok:true,...p,fuel,wear,rented,fee:rented?35:0,energy,mood,paint:s.paint};
}
function rideStart(s,q){return q.rented?s:{...s,fuel:s.fuel-q.fuel,condition:s.condition-q.wear};}
function normalizeRide(x){
 if(!x||typeof x!=="object")return null;
 return {weight:num(Math.round((Number.isFinite(x.weight)?x.weight:0)*10),0,280)/10,cap:num(x.cap,16,28,16),fuel:num(x.fuel,0,100),wear:num(x.wear,0,100),rented:x.rented===true,mood:num(x.mood,0,5),paint:num(x.paint,0,2)};
}
function advance(s,a,e){
 if(a.mode!=="moto")return s;
 const ride=normalizeRide(a.ride),n={...s,rides:Math.min(99999999,s.rides+1),safe:Math.min(99999999,s.safe+(a.score>=80?1:0)),distance:Math.min(99999999,s.distance+e.len),rented:Math.min(99999999,s.rented+(ride?.rented?1:0)),light:Math.min(99999999,s.light+(ride&&ride.weight<=8?1:0)),heavy:Math.min(99999999,s.heavy+(ride&&ride.weight>=18?1:0))};
 const t=s.tour&&TOUR[s.tour.id];
 if(t&&a.score>=80&&a.from===t.route[s.tour.step]&&a.to===t.route[s.tour.step+1]){
  const step=s.tour.step+1;
  if(step===t.route.length-1){n.done=[...new Set([...n.done,t.id])];n.tour=null;}else n.tour={id:t.id,step};
 }
 return n;
}
function act(w,cmd,stats,owned){
 const fail=reason=>({ok:false,reason}),s=normalize(w.garage),n={...s},isOwned=owned.includes("moto"),[op,id]=String(cmd).split(":");let cost=0,delta=0,msg="";
 if(w.active)return fail("行駛中無法調整車庫。");
 if(op==="rental"){n.rental=!s.rental;msg=n.rental?"已開啟逐段租車：每段加收$35，租車不消耗自有車況及油量。":"已關閉逐段租車。";}
 else if(op==="buy"){
  const i=BY[id];if(!i||s.owned.includes(id))return fail("裝備已取得或無效。");cost=i.price;n.owned=[...s.owned,id];msg="已購入 "+i.name+"，可加入行李。";
 }else if(op==="pack"){
  if(!s.owned.includes(id))return fail("尚未取得此裝備。");n.packed=s.packed.includes(id)?s.packed.filter(x=>x!==id):[...s.packed,id];msg="旅行行李已更新。";
 }else if(op==="rack"){
  if(s.rack>=2)return fail("置物已達最高級。");cost=RACKS[s.rack+1].price;n.rack++;msg="置物空間已升級。";
 }else if(op==="fuel"){
  if(!isOwned||s.fuel===100)return fail("尚未持有機車或油量已滿。");cost=Math.max(3,Math.ceil((100-s.fuel)*.6));n.fuel=100;n.refills++;delta=15;msg="已補滿遊戲油量。";
 }else if(op==="service"){
  if(!isOwned||s.condition===100)return fail("尚未持有機車或車況已滿。");cost=Math.max(5,Math.ceil((100-s.condition)*1.1));n.condition=100;n.services++;delta=45;msg="保養完成，車況恢復100%。";
 }else if(op==="paint"){
  const i=Number(id);if(![0,1,2].includes(i)||i>(s.done.length>=4?2:s.done.length>=1?1:0))return fail("需先完成指定機旅路線。");n.paint=i;msg="車身造型已更換。";
 }else if(op==="tour"){
  if(!TOUR[id])return fail("路線不存在。");n.tour={id,step:0};msg="已選擇路線："+TOUR[id].name+"。完成每段80分以上即可收錄。";
 }else if(op==="drop"){n.tour=null;msg="已停止追蹤路線，已收藏印章不會消失。";}
 else return fail("無效車庫操作。");
 if(stats.fund<cost)return fail("旅行基金不足。");
 return {ok:true,state:{...w,minutes:Math.min(10000000,w.minutes+delta),garage:n},effect:{fund:-cost},msg};
}
const D={ITEMS,BY,START,RACKS,TOURS,TOUR,fresh,normalize,load,quote,rideStart,normalizeRide,advance,act};
if(typeof module!=="undefined"&&module.exports)module.exports=D;else root.ShanlanGarage=D;
})(typeof window!=="undefined"?window:globalThis);
