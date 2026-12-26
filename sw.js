/* Lets the installed game start without internet. The game itself always comes fresh from the website when there is a connection;
   the copy is only used offline or when the connection is very slow. Music is kept once it has been heard: raise KEEP when a track changes. */
const KEEP='lanternfall-1',HOME=new URL('./',self.location).href;
self.addEventListener('install',e=>{
  self.skipWaiting();
  e.waitUntil(caches.open(KEEP).then(c=>c.addAll(['./','manifest.json','icon-192.png','icon-512.png'].map(u=>new Request(u,{cache:'reload'})))));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('lanternfall-')&&k!==KEEP).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
const good=r=>r&&r.status===200&&r.type==='basic'&&!r.redirected;
self.addEventListener('fetch',e=>{
  const q=e.request,u=new URL(q.url);
  if(q.method!=='GET'||u.origin!==self.location.origin)return;
  const page=u.origin+u.pathname===HOME||u.href.split(/[?#]/)[0]===HOME+'index.html',song=/\/music\/\d+\.js$/.test(u.pathname);
  if(!page&&!song&&!/\/(manifest\.json|icon-[\w-]+\.png)$/.test(u.pathname))return;
  const key=page?HOME:u.origin+u.pathname;
  e.respondWith((async()=>{
    const c=await caches.open(KEEP),old=await c.match(key);
    if(song&&old)return old;
    const net=fetch(q).then(async r=>{if(good(r))await c.put(key,r.clone()).catch(()=>{});return r;});
    e.waitUntil(net.catch(()=>{}));
    if(!old)return net;
    return Promise.race([net.then(r=>r.status<500?r:old,()=>old),new Promise(f=>setTimeout(()=>f(old),5000))]);
  })());
});