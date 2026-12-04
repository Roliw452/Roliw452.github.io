/* Formplan Service Worker */
const CACHE='formplan-d6568e83f0';
const FILES=["./", "index.html", "manifest.webmanifest", "fotos.js", "icon-192.png", "icon-512.png"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()));});
/* Alte Formplan-Speicher löschen und Formplan-Kopien aus fremden Speichern (z. B. vom Spiel auf derselben Seite) entfernen */
const SCOPE=new URL('./',self.location).pathname;
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.map(k=>{
  if(k===CACHE||k===CACHE+'-f')return null;
  if(k.indexOf('formplan-')===0)return caches.delete(k);
  return caches.open(k).then(c=>c.keys().then(rs=>Promise.all(rs.filter(q=>new URL(q.url).pathname.indexOf(SCOPE)===0).map(q=>c.delete(q)))));
}))).then(()=>self.clients.claim()));});
/* Tipp auf die Pausen-Mitteilung: zurück in die App */
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{for(const c of cs){if(c.url.indexOf(self.registration.scope)===0&&'focus' in c)return c.focus();}return self.clients.openWindow('./');}));});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.hostname==='api.anthropic.com')return;
  /* Schriften: aus dem Speicher, im Hintergrund auffrischen */
  if(u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com'){
    e.respondWith(caches.open(CACHE+'-f').then(c=>c.match(r).then(hit=>{const net=fetch(r).then(res=>{if(res.ok||res.type==='opaque')c.put(r,res.clone());return res;}).catch(()=>hit);return hit||net;})));
    return;
  }
  if(u.origin!==location.origin)return;
  /* Eigene Dateien: sofort aus dem Speicher, Netz nur als Reserve */
  e.respondWith(caches.open(CACHE).then(c=>c.match(r,{ignoreSearch:true})).then(hit=>hit||fetch(r.mode==='navigate'?new Request(r.url,{cache:'no-cache'}):r).then(res=>{if(res.ok){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp));}return res;}).catch(()=>caches.match('index.html'))));
});
