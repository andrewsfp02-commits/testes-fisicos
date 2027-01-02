/* Kinetra no navegador: abre sem internet depois da primeira vez (rua, quadra, iPhone). No app Android não é usado.
   Internet primeiro, para a versão nova entrar sozinha; sem resposta em 4 s, usa a cópia guardada. */
const C='kinetra-web-1';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);if(q.method!=='GET'||u.origin!==location.origin||/\/apk\/|\.mp4$/.test(u.pathname)||q.headers.has('range'))return;
  const k=u.origin+u.pathname,grande=/\/mp\//.test(u.pathname);
  e.respondWith((async()=>{const c=await caches.open(C),tem=await c.match(k);if(grande&&tem)return tem;
    const rede=fetch(q).then(r=>{if(r.ok&&r.status===200)c.put(k,r.clone()).catch(()=>{});return r});if(!tem)return rede;rede.catch(()=>{});
    return Promise.race([rede.catch(()=>tem),new Promise(r=>setTimeout(()=>r(tem),4000))])})())});
