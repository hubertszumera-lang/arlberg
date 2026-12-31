"""Service worker z listą plików. Ikony robi tools/make_icons.cjs. Uruchom po każdej zmianie: python3 tools/make_sw.py"""
import os,json,hashlib
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'); os.chdir(R)
fs=[os.path.relpath(os.path.join(a,f),'.') for t in('css','js','vendor','data','icons') for a,_,b in os.walk(t) for f in b if not f.endswith('.txt') and a!='icons/app']+['index.html','login.html','manifest.webmanifest']
fs.sort(); h=hashlib.sha256()
for f in fs: h.update(f.encode()+open(f,'rb').read())
open('sw.js','w').write(f"""// Wygenerowane przez tools/make_sw.py
const V='arlberg-{h.hexdigest()[:10]}',FILES={json.dumps(['./']+[f for f in fs if f!='index.html'])};
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(async c=>{{for(let i=0;i<FILES.length;i+=12)await c.addAll(FILES.slice(i,i+12).map(f=>new Request(f,{{cache:'no-cache'}})));}}).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('arlberg-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;e.respondWith(caches.open(V).then(async c=>await c.match(e.request.mode==='navigate'&&!u.pathname.endsWith('login.html')?'./':e.request,{{ignoreSearch:true}})??fetch(e.request)));}});
""")
print(len(fs),'plików')
