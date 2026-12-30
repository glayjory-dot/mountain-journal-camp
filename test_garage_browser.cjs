const {chromium}=require("playwright"),assert=require("node:assert/strict"),http=require("node:http"),fs=require("node:fs"),path=require("node:path");
const MIME={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".webp":"image/webp",".png":"image/png",".webmanifest":"application/manifest+json"};
(async()=>{const server=http.createServer((req,res)=>{try{const u=new URL(req.url,"http://localhost"),f=path.join(__dirname,u.pathname==="/"?"/index.html":u.pathname);res.setHeader("content-type",MIME[path.extname(f)]||"application/octet-stream");res.end(fs.readFileSync(f));}catch(e){res.writeHead(404);res.end();}});await new Promise(r=>server.listen(0,"127.0.0.1",r));const url="http://127.0.0.1:"+server.address().port+"/";const browser=await chromium.launch({executablePath:"/usr/bin/chromium",args:["--no-sandbox"],headless:true});try{
 const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true,isMobile:true});
 const page=await ctx.newPage(),errors=[];page.on("pageerror",e=>errors.push(e.message));page.on("response",r=>{if(r.status()>=400)errors.push(r.url()+" "+r.status());});page.on("dialog",d=>d.accept());
 await ctx.addInitScript(()=>{const k="shanlan_life_preview_v1";if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify({schema:1,stats:{energy:100,mood:79,skill:5,network:0,reputation:0,fund:900},owned:["transit"],worldTravel:{schema:1,location:"hub_north",minutes:480,supplies:2,visited:["hub_north"],records:{},journal:[],companions:[],active:null}}));});
 await page.goto(url);await page.waitForFunction(()=>window.ShanlanWorldUI&&window.ShanlanGarage);
 const state=()=>page.evaluate(()=>ShanlanWorldUI.exportState()),fund=()=>page.evaluate(()=>Phase2Preview.view().life.stats.fund);
 const tap=async(name)=>page.getByRole("button",{name,exact:true}).tap();
 await page.locator("#travelNav").tap();await tap("機旅車庫");
 assert(await page.getByText("我的露營機車",{exact:true}).isVisible());
 await tap("開啟租車 $35／段");assert((await state()).garage.rental);
 const toolCard=page.locator(".moto-pack article").filter({hasText:"備用工具包"});
 await toolCard.getByRole("button",{name:"$40 購買",exact:true}).tap();assert.equal(await fund(),860);
 await toolCard.getByRole("button",{name:"裝載",exact:true}).tap();assert((await state()).garage.packed.includes("tool"));
 await page.locator(".moto-tours article").filter({hasText:"北境溪海小旅行"}).getByRole("button",{name:"開始追蹤"}).tap();
 assert.equal((await state()).garage.tour.id,"river");
 await tap("規劃下一段");assert(await page.getByRole("button",{name:"騎機車出發"}).isEnabled());
 const quote=await page.evaluate(()=>{const w=ShanlanWorldUI.exportState();return ShanlanWorldEngine.quote(w,"camp_pinglin","moto",Phase2Preview.view().life.owned,[]);});
 await tap("騎機車出發");assert.equal(await fund(),860-quote.cost);assert((await state()).active.ride.rented);
 assert(await page.locator(".moto-rider").isVisible());
 // Mid-route reload restores paid trip, then use actual slow and lane control buttons.
 await page.reload();await page.waitForFunction(()=>window.ShanlanWorldUI);
 assert.equal(await fund(),860-quote.cost);assert((await state()).active.ride.rented);
 let lane=1,cue=await page.locator("#journeyCue").innerText();
 const align=async()=>{const m=(await page.locator("#journeyCue").innerText()).match(/([左中右])車道/);if(!m)return;const target="左中右".indexOf(m[1]);while(lane!==target){const left=lane>target;await tap(left?"◀ 左轉":"右轉 ▶");lane+=left?-1:1;}};
 await align();await tap("慢速巡航");
 const begin=Date.now();while((await state()).active&&Date.now()-begin<32000){if(await page.locator("#journeyCue").count())await align();await page.waitForTimeout(140);}
 assert.equal((await state()).location,"camp_pinglin");assert.equal((await state()).garage.rides,1);assert.equal((await state()).garage.tour.step,1);assert.equal((await state()).garage.fuel,100);assert.equal(await fund(),860-quote.cost);
 await tap("區域漫遊");await page.locator("#expStage").scrollIntoViewIfNeeded();await page.getByRole("button",{name:"切換沉浸模式"}).tap();
 assert(await page.locator("#expOutdoor.exp-immersive").isVisible());const rect=await page.locator("#expOutdoor").boundingBox();assert(rect.height>=825&&rect.x===0);
 const p=await page.evaluate(()=>{const d=ShanlanExploreUI.debug(),m=ShanlanExploreEngine.map("camp_pinglin");for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])if(ShanlanExploreEngine.walkable(m,Math.round(d.pos.x)+dx,Math.round(d.pos.y)+dy))return {pos:d.pos,dx,dy};return null;});assert(p);
 const pad=await page.locator("#expJoystick").boundingBox(),x=pad.x+pad.width/2+30*p.dx,y=pad.y+pad.height/2+30*p.dy;
 const client=await ctx.newCDPSession(page);await client.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y}]});await page.waitForTimeout(650);await client.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await page.waitForTimeout(400);
 const after=await page.evaluate(()=>ShanlanExploreUI.debug().pos);assert(Math.hypot(after.x-p.pos.x,after.y-p.pos.y)>.5,"touch joystick movement");
 await page.screenshot({path:"/tmp/shanlan260-immersive.png"});
 await page.getByRole("button",{name:"切換沉浸模式"}).tap();assert.equal(await page.locator(".exp-immersive").count(),0);
 await tap("機旅車庫");await page.locator(".moto-garage-head").scrollIntoViewIfNeeded();await page.screenshot({path:"/tmp/shanlan260-garage.png"});assert.equal((await state()).garage.tour.step,1);
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 // Ensure all PWA assets were populated and offline launch loads new UI.
 await page.waitForFunction(async()=>{const k=await caches.keys();return k.includes("mountain-journal-camp-v2.6.0-2")&&(await (await caches.open("mountain-journal-camp-v2.6.0-2")).keys()).length>=43;});
 await page.reload();await page.waitForFunction(()=>window.ShanlanWorldUI);await ctx.setOffline(true);await page.reload();await page.waitForFunction(()=>window.ShanlanWorldUI);assert.equal((await state()).garage.tour.step,1);assert((await state()).garage.packed.includes("tool"));await ctx.setOffline(false);
 assert.deepEqual(errors,[]);console.log("PASS: 390px touch browser, rental & packing, no double fee on reload, actual ride controls and route progress, full viewport, touch joystick and offline reload, no JS errors.");
 }finally{await browser.close();server.close();}})().catch(e=>{console.error(e);process.exit(1);});
