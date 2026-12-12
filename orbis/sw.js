const CACHE='orbis-static-v6';
const ASSETS=['./','./index.html','./manifest.json'];

self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)).then(()=>self.skipWaiting()));
});

self.addEventListener('activate',event=>{
  event.waitUntil(
    caches.keys()
      .then(keys=>Promise.all(keys.filter(key=>key.startsWith('orbis-static-')&&key!==CACHE).map(key=>caches.delete(key))))
      .then(()=>self.clients.claim())
  );
});

self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const url=new URL(event.request.url);
  if(url.origin!==self.location.origin)return;

  const isDocument=event.request.mode==='navigate'||url.pathname.endsWith('/index.html')||url.pathname.endsWith('/');
  if(isDocument){
    event.respondWith((async()=>{
      const cached=await caches.match(event.request)||await caches.match('./index.html');
      try{
        const controller=new AbortController();
        const timeout=setTimeout(()=>controller.abort(),4500);
        try{
          const response=await fetch(event.request,{cache:'no-store',signal:controller.signal});
          if(response.ok){
            const copy=response.clone();
            caches.open(CACHE).then(cache=>cache.put(event.request,copy)).catch(()=>{});
          }
          return response;
        }finally{clearTimeout(timeout);}
      }catch(error){
        if(cached)return cached;
        return new Response('ORBIS está temporalmente sin conexión. Comprueba tu internet y vuelve a cargar.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
      }
    })());
    return;
  }

  event.respondWith((async()=>{
    const cached=await caches.match(event.request);
    if(cached)return cached;
    const response=await fetch(event.request);
    if(response.ok)caches.open(CACHE).then(cache=>cache.put(event.request,response.clone())).catch(()=>{});
    return response;
  })());
});
