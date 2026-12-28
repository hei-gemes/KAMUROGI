// 端末にしまってある画像を、通信を待たずに出す（しまうのは js/assets.js）
// 画像だけを受け持つ。画面やルール（html・css・js）はいつも通り読み込むので、更新はすぐ届く
'use strict';
const IMG_CACHE='ayakashi-img'; // js/assets.js と同じ名前
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 const r=e.request;
 if(r.method!=='GET'||r.destination!=='image'||!r.url.startsWith(self.registration.scope+'img/')) return;
 e.respondWith(caches.open(IMG_CACHE).then(c=>c.match(r.url)).catch(()=>null).then(hit=>hit||fetch(r)));
});
