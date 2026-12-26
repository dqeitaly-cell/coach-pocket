const cacheName='pocket-static-v2', files=['./','index.html','style.css','app.js','192.png','512.png','manifest.webmanifest'].map(x=>new URL(x,self.registration.scope).href)
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(files))))
self.addEventListener('fetch',e=>{
 if(e.request.method==='GET'&&files.includes(e.request.url))e.respondWith(fetch(e.request).catch(()=>caches.match(e.request)))
})
