const cacheName='coach-pocket-training-v3', files=['./','index.html','style.css','app.js','192.png','512.png','manifest.webmanifest'].map(x=>new URL(x,self.registration.scope).href)
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(files))))
self.addEventListener('fetch',e=>{
 if(e.request.method==='GET'&&files.includes(e.request.url))e.respondWith(fetch(e.request,{cache:'no-cache'}).catch(()=>caches.open(cacheName).then(c=>c.match(e.request))))
})
