/* This cache and worker are limited to the mountain-journal-camp repository. */
const PREFIX="mountain-journal-camp-";
const CACHE=PREFIX+"v2.7.0-1";
const FILES=["./","./index.html","./visual.css?v=2700","./visual.js?v=2700","./manifest.webmanifest","./roam.js?v=2700","./camp.js?v=2700","./ecology.js?v=2700","./base.js?v=2700","./base.css?v=2700","./wild.js?v=2700","./garage.js?v=2700","./travel.js?v=2700","./travel.css?v=2700","./stay.js?v=2700","./stay.css?v=2700","./explore.js?v=2700","./explore.css?v=2700","./assets/campsite-atlas.webp","./assets/moto-atlas.webp","./assets/wild-atlas.webp","./assets/interiors.webp","./assets/town-north.webp","./assets/town-central.webp","./assets/town-south.webp","./assets/town-east.webp","./assets/base-atlas.webp","./assets/npc-atlas.webp","./assets/ecology-atlas.webp","./assets/camp-actions.webp","./assets/camp.webp","./assets/forest-trail.webp","./assets/forest-view.webp","./assets/coast-trail.webp","./assets/coast-view.webp","./assets/alpine.webp","./assets/south.webp","./assets/east.webp","./assets/sea.webp","./assets/traveler.webp","./assets/traveler-atlas.webp","./assets/gear-atlas.webp","./assets/icon-192.png","./assets/icon-512.png"];
self.addEventListener("install",e=>e.waitUntil((async()=>{const c=await caches.open(CACHE);await c.addAll(FILES.map(x=>new Request(x,{cache:"reload"})));await self.skipWaiting();})()));
self.addEventListener("activate",e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith(PREFIX)&&k!==CACHE)await caches.delete(k);await self.clients.claim();})()));
self.addEventListener("fetch",e=>{
 const u=new URL(e.request.url);if(e.request.method!=="GET"||!u.href.startsWith(self.registration.scope))return;
 if(e.request.mode==="navigate"){e.respondWith(fetch(e.request).then(r=>{if(!r.ok)return r;const copy=r.clone();e.waitUntil(caches.open(CACHE).then(c=>c.put("./index.html",copy)));return r;}).catch(()=>caches.open(CACHE).then(c=>c.match("./index.html"))));return;}
 if(!FILES.some(f=>new URL(f,self.registration.scope).href===u.href))return;
 e.respondWith(caches.open(CACHE).then(async c=>{const cached=await c.match(e.request);if(cached)return cached;const r=await fetch(e.request);if(r.ok)await c.put(e.request,r.clone());return r;}));
});
