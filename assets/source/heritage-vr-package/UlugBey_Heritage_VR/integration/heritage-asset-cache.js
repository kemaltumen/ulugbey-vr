/* OPTIONAL: register after Quest cache behavior is tested. Revision URL must change on deployment.
   Scope only the independent WebXR application. No offline promise. */
const CACHE='ulugbey-heritage-assets-'+(new URL(self.location.href).searchParams.get('rev')||'dev');
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('ulugbey-heritage-assets-')&&k!==CACHE)await caches.delete(k);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const r=event.request,u=new URL(r.url);
 if(r.method!=='GET'||u.origin!==location.origin||!u.href.startsWith(self.registration.scope)||!/\.(glb|wasm|ktx2|json)$/.test(u.pathname))return;
 event.respondWith((async()=>{
  const c=await caches.open(CACHE),cached=await c.match(r);if(cached)return cached;
  const res=await fetch(r);if(res.ok&&!String(res.headers.get('content-type')).includes('text/html'))await c.put(r,res.clone());
  return res;
 })());
});
