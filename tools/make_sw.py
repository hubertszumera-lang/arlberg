"""Ikony i service worker z listą plików. Uruchom po każdej zmianie: python3 tools/make_sw.py"""
import os,json,hashlib
from PIL import Image,ImageDraw
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'); os.chdir(R)
S=1024; im=Image.new('RGB',(S,S),'#0b7a4b'); d=ImageDraw.Draw(im)
d.polygon([(90,790),(430,250),(590,500),(680,390),(940,790)],fill='#ffffff')
d.polygon([(430,250),(590,500),(680,390),(940,790),(640,790),(520,560)],fill='#cfe0ea')
pts=[(445,330),(395,440),(470,530),(380,640),(455,790)]
d.line(pts,fill='#0b7a4b',width=40,joint='curve')
for s in(180,192,512): im.resize((s,s),Image.LANCZOS).save(f'icons/{s}.png')
im.save('ios/App/Assets.xcassets/AppIcon.appiconset/1024.png')
fs=[os.path.relpath(os.path.join(a,f),'.') for t in('css','js','vendor','data','icons') for a,_,b in os.walk(t) for f in b if not f.endswith('.txt')]+['index.html','manifest.webmanifest']
fs.sort(); h=hashlib.sha256()
for f in fs: h.update(f.encode()+open(f,'rb').read())
open('sw.js','w').write(f"""// Wygenerowane przez tools/make_sw.py
const V='arlberg-{h.hexdigest()[:10]}',FILES={json.dumps(['./']+[f for f in fs if f!='index.html'])};
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(async c=>{{for(let i=0;i<FILES.length;i+=12)await c.addAll(FILES.slice(i,i+12).map(f=>new Request(f,{{cache:'no-cache'}})));}}).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('arlberg-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;e.respondWith(caches.open(V).then(async c=>await c.match(e.request.mode==='navigate'?'./':e.request,{{ignoreSearch:true}})??fetch(e.request)));}});
""")
print(len(fs),'plików')
