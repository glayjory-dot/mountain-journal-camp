const {chromium}=require("playwright"),assert=require("node:assert/strict"),http=require("node:http"),fs=require("node:fs"),path=require("node:path");
const MIME={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".webp":"image/webp",".png":"image/png",".webmanifest":"application/manifest+json"};
(async()=>{const server=http.createServer((req,res)=>{try{const u=new URL(req.url,"http://localhost"),f=path.join(__dirname,u.pathname==="/"?"/index.html":u.pathname);res.setHeader("content-type",MIME[path.extname(f)]||"application/octet-stream");res.end(fs.readFileSync(f));}catch(e){res.writeHead(404);res.end();}});await new Promise(r=>server.listen(0,"127.0.0.1",r));const url="http://127.0.0.1:"+server.address().port+"/";const browser=await chromium.launch({executablePath:"/usr/bin/chromium",args:["--no-sandbox"],headless:true});try{
 const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true,isMobile:true});
 const page=await ctx.newPage(),errors=[];page.on("pageerror",e=>errors.push(e.message));page.on("response",r=>{if(r.status()>=400)errors.push(r.url()+" "+r.status());});page.on("dialog",d=>d.accept());
 // Seed a V2.1 saved player who has already arrived at the first campsite.
 await ctx.addInitScript(()=>{const k="shanlan_life_preview_v1";if(!localStorage.getItem(k)){localStorage.setItem(k,JSON.stringify({schema:1,stats:{energy:94,mood:79,skill:5,network:0,reputation:0,fund:561},owned:["transit"],worldTravel:{schema:1,location:"camp_pinglin",minutes:682,supplies:3,visited:["hub_north","camp_pinglin"],checked:["hub_north|market"],records:{"camp_pinglin~hub_north|transit":{best:100,count:1}},journal:[],companions:[],active:null}}));}});
 await page.goto(url);await page.waitForFunction(()=>window.ShanlanWorldUI&&window.ShanlanStayUI);
 const state=()=>page.evaluate(()=>ShanlanWorldUI.exportState()),fund=()=>page.evaluate(()=>Phase2Preview.view().life.stats.fund);
 assert.equal((await state()).stay.active,null);assert.equal(await fund(),561);
 await page.locator("#travelNav").tap();await page.getByRole("button",{name:"多日露營",exact:true}).tap();await page.getByRole("button",{name:"報到並開始露營 $15"}).tap();
 assert.equal(await fund(),546);
 for(const [i,k] of [[0,"旅人帳篷"],[1,"折疊餐桌"],[2,"營地燈"]]){
  await page.locator(".stay-kitcard").filter({hasText:k}).getByRole("button",{name:"選擇",exact:true}).tap();
  await page.getByRole("button",{name:"空營位 "+(i+1),exact:true}).tap();
  await page.waitForFunction(i=>ShanlanWorldUI.exportState().stay.active.slots[i]!==null,i);
 }
 await page.locator(".stay-kitcard").filter({hasText:"遮雨天幕"}).getByRole("button",{name:"$45 購買",exact:true}).tap();
 await page.locator(".stay-kitcard").filter({hasText:"遮雨天幕"}).getByRole("button",{name:"選擇",exact:true}).tap();
 await page.getByRole("button",{name:"空營位 4",exact:true}).tap();await page.waitForFunction(()=>ShanlanWorldUI.exportState().stay.active.slots[3]==="canopy");
 assert.equal(await fund(),501);assert.equal((await state()).stay.sites.camp_pinglin.bestLayout,4);
 await page.locator("#stayScene").scrollIntoViewIfNeeded();await page.screenshot({path:"/tmp/stay-mobile.png",fullPage:false});
 await page.getByRole("button",{name:"露營日常",exact:true}).tap();await page.getByRole("button",{name:/準備營地餐/}).tap();
 assert.equal((await state()).supplies,2);assert.equal((await state()).stay.sites.camp_pinglin.meals,1);
 // Approach the scheduled NPC and interact.
 await page.getByRole("button",{name:"與阿溪互動",exact:true}).tap();await page.getByRole("button",{name:"交換故事 +6",exact:true}).waitFor({state:"visible"});await page.waitForFunction(()=>!Array.from(document.querySelectorAll(".stay-person button")).find(b=>b.textContent==="交換故事 +6").disabled);
 await page.getByRole("button",{name:"交換故事 +6",exact:true}).tap();assert.equal((await state()).stay.sites.camp_pinglin.bond,6);
 await page.locator(".stay-event button").first().tap();assert.equal((await state()).stay.sites.camp_pinglin.events.length,1);
 while((await page.evaluate(()=>ShanlanWorldEngine.climate(ShanlanWorldUI.exportState()).hour))<18){await page.getByRole("button",{name:"等待2小時",exact:true}).tap();}
 await page.getByRole("button",{name:/睡到清晨/}).tap();assert.equal((await state()).stay.active.nights,1);assert.equal(await fund(),493);
 assert.equal((await state()).stay.active.fireUntil,0);
 await page.getByRole("button",{name:"旅行地圖",exact:true}).tap();await page.getByLabel("旅行目的地").selectOption("hub_north");assert(await page.getByText("請先收帳撤營，再前往下一站").isVisible());assert(await page.getByRole("button",{name:"搭車出發",exact:true}).isDisabled());
 // Reload and check the active camp/stats persisted, not duplicated.
 await page.reload();await page.waitForFunction(()=>window.ShanlanWorldUI);assert.equal((await state()).stay.active.nights,1);assert.equal(await fund(),493);assert(await page.locator("#stayScene").isVisible());
 await page.getByRole("button",{name:"生活手帳",exact:true}).tap();assert(await page.getByText("✓ 第一晚",{exact:true}).isVisible());assert(await page.getByText("✓ 營位布置師",{exact:true}).isVisible());
 await page.getByRole("button",{name:"露營日常",exact:true}).tap();
 if((await state()).stay.active.tidy<80)await page.getByRole("button",{name:"整理營位（整潔+30）",exact:true}).tap();
 await page.getByRole("button",{name:"收帳、撤營",exact:true}).tap();assert.equal((await state()).stay.active,null);assert((await state()).stay.sites.camp_pinglin.badges.includes("clean"));
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
 await page.waitForFunction(async()=>!!(await navigator.serviceWorker.ready).active);
 await ctx.setOffline(true);await page.reload();await page.waitForFunction(()=>window.ShanlanStayUI&&window.ShanlanWorldUI);await page.locator("#travelNav").tap();await page.getByRole("button",{name:"多日露營",exact:true}).tap();assert((await state()).stay.sites.camp_pinglin.badges.includes("clean"));assert.equal(await fund(),493);assert(await page.getByRole("button",{name:"報到並開始露營 $15"}).isVisible());assert.equal(errors.length,0,errors.join("\n"));
 console.log("PASS: real mobile Chromium touch gameplay, legacy V2.1 save, 4 placements, purchase & shared funds, NPC proximity, meal, event, sleep, travel lock, reload, cleanup, checkout, responsive layout and offline launch.");
 }finally{await browser.close();server.close();}})().catch(e=>{console.error(e);process.exit(1)});
