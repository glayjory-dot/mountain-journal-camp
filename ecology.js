(function(root){
"use strict";
// Fictional encounters, drawn from general Taiwan mountain/coastal themes.
// All wildlife is observed in place; collectible items are litter or illustrated memories.
const DATA={
 camp_pinglin:["阿溪","溪畔志工","溪流繞過茶園，日落時石頭上的水紋很漂亮。","藍鵲","bird","樹蛙","frog","溪光茶影","溪水倒映茶樹，一道金光沿著水面滑過。"],
 camp_shimen:["阿風","海邊露友","風從海面來，放慢腳步便能聽見潮水的節奏。","海鳥","bird","寄居蟹","crab","風車潮聲","遠方風車與海浪在餘暉裡交錯。"],
 camp_lala:["小杉","森林記錄員","老樹的影子和新葉一起生長，慢慢看才有意思。","山鳥","bird","夜行鴞","owl","神木年輪","用線條描下老樹的粗糙樹皮與年輪意象。"],
 camp_hsinchu:["竹青","步道露友","竹葉被風吹得像水一樣，霧中尤其寧靜。","蝶影","butterfly","樹蛙","frog","竹海霧笺","白霧穿過竹間，綠色逐層淡去。"],
 camp_taian:["小泉","溫泉旅人","熱氣和山風相遇時，整個谷地像在呼吸。","林蝶","butterfly","樹蛙","frog","谷地暖霧","薄霧與山的輪廓留在手帳上。"],
 camp_ershui:["鐵豆","鐵道散步客","田野與老鐵道的聲音，各有自己的節奏。","田野鳥","bird","螢光","firefly","鐵道田園","遠望稻田與山線，把旅途畫成一張明信片。"],
 camp_sunmoon:["湖仔","湖岸露友","湖面不必每天都無風，波紋也是風景。","湖岸鳥","bird","夜鳴蛙","frog","湖面月痕","月色意象在水面展開一片銀光。"],
 camp_qingjing:["雲朵","山景攝影客","高地光線變化很快，先欣賞再記錄。","高地蝶","butterfly","夜行鴞","owl","雲頂草坡","雲的影子越過遠方草坡。"],
 camp_hehuanshan:["阿岳","觀景旅人","遠山一層又一層，風起就留在安全的遊戲步道。","高山鳥","bird","夜行鴞","owl","山稜星圖","把高山輪廓和想像的星圖描進手帳。"],
 camp_alishan:["茶仔","茶山朋友","茶園線條整理得真漂亮，望向遠方就能放鬆。","林間鳥","bird","夜行鴞","owl","茶山曙光","茶園的剪影在清晨的金光裡展開。"],
 camp_namaxia:["小燈","生態志工","觀察夜色時記得降低光線，別打擾小生命。","山谷蝶","butterfly","螢光","firefly","流螢星河","手帳畫下一道彷彿星光的山谷。"],
 camp_kenting:["南風","海岸旅人","沿著岸邊的遊戲步道走，浪聲會一直陪著你。","海岸鳥","bird","寄居蟹","crab","珊瑚色暮光","珊瑚色天空映照南方海灣。"],
 camp_yilan:["阿澳","山腳露友","大山和海在這裡靠得很近，光影轉變很有趣。","蝶影","butterfly","夜鳴蛙","frog","山海交界","山的影子似乎在海面停了一會。"],
 camp_taroko:["石語","峽谷寫生客","石壁的紋理像一本書，在遊戲的觀察區慢慢讀。","山鳥","bird","夜行鴞","owl","峽谷光帶","遠方岩壁之間留有一道明亮的線。"],
 camp_ruisui:["小牧","草原露友","草地被風揉成波浪，站著聽一會就很好。","草原蝶","butterfly","螢光","firefly","草原銀河","用點點星光記下夜空的想像。"],
 camp_chihpen:["暖暖","森林旅人","山林裡有許多細微聲音，不只是眼前景色。","林蝶","butterfly","夜鳴蛙","frog","溫泉樹影","蒸氣與樹影在山谷相遇。"],
 camp_penghu:["阿石","海島露友","島上的光線明亮，潮聲很有自己的韻律。","海鳥","bird","寄居蟹","crab","玄岩潮歌","黑色石岸與海水形成強烈對比。"],
 camp_liuqiu:["小灣","海洋觀察客","海岸生物只看不碰，也不要刻意靠近牠們。","海岸蝶","butterfly","寄居蟹","crab","礁岩藍海","以藍綠色描畫礁岩邊的海。"],
 camp_green:["海青","海島寫生客","天亮時海水從深藍慢慢變成淺色。","海鳥","bird","寄居蟹","crab","朝陽海灣","日出金線在海面散開的手帳畫。"],
 camp_lanyu:["蘭舟","旅遊寫生客","欣賞海島景色，也要尊重在地文化和生活界線。","海岸鳥","bird","寄居蟹","crab","海灣星幕","把海面與夜空畫在同一張紙上。"]
};
const KEY="shanlan_ecology_v1", LITTER=["paper","bottle","wrapper"];
const LABELS={paper:"紙屑",bottle:"空瓶",wrapper:"包裝袋"};
const STAMPS={met:"露友線索",day:"日間觀察",night:"夜間觀察",clean:"無痕淨山",secret:"秘境手繪"};
const escape=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const blank=camp=>({camp,met:false,day:false,night:false,litter:[],secret:false});
const cleaned=r=>LITTER.every(id=>r.litter.includes(id));
const unlocked=r=>r.met&&cleaned(r)&&(r.day||r.night);
function normalize(raw){
 const rows=new Map();
 for(const r of Array.isArray(raw)?raw.slice(0,100):[]){
  if(!r||!Object.hasOwn(DATA,r.camp))continue;
  const v=rows.get(r.camp)||blank(r.camp);
  v.met=v.met||r.met===true;v.day=v.day||r.day===true;v.night=v.night||r.night===true;
  v.litter=LITTER.filter(id=>v.litter.includes(id)||(Array.isArray(r.litter)&&r.litter.includes(id)));
  v.secret=(v.secret||r.secret===true);rows.set(v.camp,v);
 }
 return [...rows.values()].map(v=>({...v,secret:v.secret&&unlocked(v)})).filter(v=>v.met||v.day||v.night||v.litter.length||v.secret);
}
function score(rows){return normalize(rows).reduce((n,r)=>n+Number(r.met)+Number(r.day)+Number(r.night)+Number(cleaned(r))+Number(r.secret),0);}
function evolve(rows,camp,id,ctx){
 if(!Object.hasOwn(DATA,camp)||!ctx||ctx.near!==id)return {ok:false,rows};
 const all=normalize(rows),r=all.find(x=>x.camp===camp)||blank(camp);
 let msg="",changed=false;
 if(id==="eco_npc"&&ctx.zone==="camp"){changed=!r.met;r.met=true;msg=changed?"取得露友線索！":"已取得這位露友的線索。";}
 else if(id==="eco_wild"&&ctx.zone==="trail"){const k=ctx.time==="night"?"night":"day";changed=!r[k];r[k]=true;msg=changed?"生態觀察已記錄！":"這個時段已記錄，試試不同時段。";}
 else if(id.startsWith("eco_litter_")&&ctx.zone==="trail"){
  const k=id.slice(11);if(!LITTER.includes(k))return {ok:false,rows};
  changed=!r.litter.includes(k);if(changed)r.litter.push(k);msg=cleaned(r)?"步道清潔完成！":"已收拾 "+LABELS[k]+"（"+r.litter.length+"/3）。";
 }
 else if(id==="eco_secret"&&ctx.zone==="view"&&unlocked(r)){changed=!r.secret;r.secret=true;msg=changed?"秘境手繪已收進手帳！":"這張紀念畫已收錄。";}
 else return {ok:false,rows};
 return {ok:true,changed,msg,rows:normalize([...all.filter(x=>x.camp!==camp),r])};
}
function spots(camp,zone,time,rows){
 const d=DATA[camp];if(!d)return [];const r=rows.find(x=>x.camp===camp)||blank(camp);
 if(zone==="camp")return [{id:"eco_npc",label:"💬 "+d[0]+(r.met?" ✓":""),at:{x:35,y:89},radius:7,kind:"npc",patrol:[{x:35,y:89},{x:43,y:90}]}];
 if(zone==="trail"){
  const night=time==="night",wild={id:"eco_wild",label:(night?"🌙 ":"🔎 ")+d[night?5:3]+(r[night?"night":"day"]?" ✓":""),at:{x:30,y:68},radius:7,kind:d[night?6:4]};
  return [wild,...LITTER.map((k,i)=>({id:"eco_litter_"+k,label:"♻️ "+LABELS[k],at:[{x:34,y:88},{x:62,y:76},{x:72,y:88}][i],radius:6,kind:"litter"})).filter(s=>!r.litter.includes(s.id.slice(11)))];
 }
 if(zone==="view"&&unlocked(r))return [{id:"eco_secret",label:"💎 "+d[7]+(r.secret?" ✓":""),at:{x:48,y:74},radius:7,kind:"memory"}];
 return [];
}
const Engine={DATA,LITTER,STAMPS,normalize,score,evolve,spots,cleaned,unlocked,blank};
if(typeof module!=="undefined"&&module.exports)module.exports=Engine;root.ShanlanEcologyEngine=Engine;
function create(opts){
 const $=id=>document.getElementById(id);let rows=[],open=null,bookPage=0,signature="";
 try{rows=normalize(JSON.parse(ShanlanStorage.getItem(KEY)));}catch(e){}
 const row=camp=>rows.find(r=>r.camp===camp)||blank(camp);
 const save=()=>{try{ShanlanStorage.setItem(KEY,JSON.stringify(rows));return true;}catch(e){return false;}};
 function renderBook(){
  const count=$("ecoCount"),list=$("ecoRecords");if(!count||!list)return;
  count.textContent=score(rows)+" / 100";
  const pages=Math.ceil(opts.camps.length/5);bookPage=Math.max(0,Math.min(pages-1,bookPage));
  list.innerHTML='<p class="muted">每處營地 5 枚紀錄；夜間觀察須推進遠征或旅程至夜晚。露友線索＋任一時段觀察＋清理三件垃圾，可發現觀景區的隱藏紀念畫。</p>'+
   opts.camps.slice(bookPage*5,bookPage*5+5).map(c=>{const r=row(c.id),d=DATA[c.id],vals=[r.met,r.day,r.night,cleaned(r),r.secret];
   return '<article class="eco-book-row"><div><strong>'+escape(c.name)+'</strong><small>'+escape(d[0])+' · '+r.litter.length+'/3 淨山</small><div class="eco-stamps">'+Object.values(STAMPS).map((s,i)=>'<span class="'+(vals[i]?"earned":"")+'">'+(vals[i]?"✓ ":"")+s+'</span>').join("")+'</div>'+(r.secret?'<small>已收錄：'+escape(d[7])+'</small>':"")+'</div><span>'+vals.filter(Boolean).length+'/5</span></article>';}).join("")+
   '<div class="eco-pager"><button '+(bookPage===0?'disabled ':'')+'onclick="ShanlanVisual.ecoPage(-1)">上一頁</button><span>'+(bookPage+1)+' / '+pages+'</span><button '+(bookPage===pages-1?'disabled ':'')+'onclick="ShanlanVisual.ecoPage(1)">下一頁</button></div>';
 }
 function sync(force=false){
  const c=opts.context();const list=spots(c.camp,c.zone,c.time,rows);const sig=JSON.stringify([c.camp,c.zone,list]);
  if(force||sig!==signature){signature=sig;opts.setSpots(list);}
  if(open&&(open.camp!==c.camp||open.zone!==c.zone||open.token!==c.token))close();
 }
 const btn=(action,label,secondary=false)=>'<button '+(secondary?'class="eco-secondary" ':'')+'onclick="ShanlanVisual.ecoAction(&quot;'+action+'&quot;)">'+label+'</button>';
 function render(){
  const panel=$("ecoOverlay");if(!open){panel.hidden=true;return;}const c=opts.context(),d=DATA[open.camp],r=row(c.camp),id=open.id;let title="",tag="",body="",kind="",choices="";
  if(id==="eco_npc"){
   title=d[0]+" · "+d[1];tag="露友相遇";kind="npc";body=d[2]+" 遊戲觀景區藏著「"+d[7]+"」的紀念畫。先幫忙清理步道，再觀察一種生態，就能找到線索。";
   choices=btn("accept",r.met?"重新閱讀線索":"答應幫忙並記下線索")+btn("close","下次再聊",true);
  }else if(id==="eco_wild"){
   const night=c.time==="night";title=d[night?5:3];tag=night?"夜間生態":"日間生態";kind=d[night?6:4];
   body=c.weather==="rain"?"雨聲掩蓋了許多動靜，你遠遠記下此時的聲音與環境。":c.weather==="fog"?"霧氣在步道上流動，你停在安全的遊戲觀察點靜靜記錄。":night?"放低光線，留在觀察點，靜靜等待夜色中的小生命。":"不走近、不餵食，從步道遠遠觀察小生命。";
   choices=btn("observe",r[night?"night":"day"]?"查看觀察紀錄":"靜靜觀察，記入手帳")+btn("close","不打擾，離開",true);
  }else if(id.startsWith("eco_litter_")){
   title=LABELS[id.slice(11)];tag="無痕步道";kind="litter";body="步道上的虛擬廢棄物。把它收入垃圾袋，完成三處清潔。";choices=btn("collect","收拾入垃圾袋")+btn("close","稍後處理",true);
  }else{
   title=d[7];tag="隱藏紀念畫";kind="memory";body=d[8]+" 你取得的是遊戲手帳的手繪紀念，不帶走任何自然物。";choices=btn("sketch",r.secret?"再看一次手繪":"收錄手繪紀念")+btn("close","離開觀景點",true);
  }
  if(open.result){body=open.result+" "+body;choices=btn("close","返回探索");}
  panel.hidden=false;panel.innerHTML='<div class="eco-dialog-head"><div><small>'+escape(tag)+'</small><strong>'+escape(title)+'</strong></div><button aria-label="關閉探索互動" onclick="ShanlanVisual.ecoAction(&quot;close&quot;)">×</button></div><div class="eco-dialog-body"><div class="eco-card-art eco-'+kind+'" '+(kind==="npc"?'data-npc="1" style="--fx:'+((Object.keys(DATA).indexOf(open.camp)%5)*25)+'%;--fy:'+(Math.floor(Object.keys(DATA).indexOf(open.camp)/5)*100/3)+'%"':'')+' aria-hidden="true"></div><div class="eco-story"><p>'+escape(body)+'</p><div class="eco-choices">'+choices+'</div></div></div>';
 }
 function start(id){const c=opts.context();if(open||c.near!==id||!spots(c.camp,c.zone,c.time,rows).some(s=>s.id===id))return false;
  open={id,camp:c.camp,zone:c.zone,token:c.token,result:""};opts.lock(true);render();$("ecoOverlay").scrollIntoView?.({block:"start",behavior:"instant"});return true;}
 function close(){if(!open)return;open=null;$("ecoOverlay").hidden=true;opts.lock(false);sync();}
 function action(a){
  if(a==="close"){close();return;}if(!open||open.result)return;
  const c=opts.context(),id=open.id,expected=id==="eco_npc"?"accept":id==="eco_wild"?"observe":id.startsWith("eco_litter_")?"collect":"sketch";
  if(a!==expected||c.camp!==open.camp||c.zone!==open.zone||c.token!==open.token)return;
  const r=evolve(rows,c.camp,id,c);if(!r.ok)return;
  rows=r.rows;const saved=save();open.result=r.msg+(saved?"":"（請匯出存檔以保留紀錄）");
  opts.notice(open.result);renderBook();render(); // Remove collected markers only after closing the interaction.
 }
 function importRows(raw){close();rows=normalize(raw);save();renderBook();sync(true);}
 renderBook();
 return {sync,start,close,action,active:()=>!!open,exportRows:()=>normalize(rows),importRows,page:d=>{bookPage+=Math.sign(d);renderBook();},state:()=>open?{...open}:null};
}
root.ShanlanEcologyUI={create};
})(typeof window!=="undefined"?window:globalThis);
