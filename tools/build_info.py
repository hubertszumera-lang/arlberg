"""Karta ośrodka: strona z mapką (spis Skimap.org) i stromizna tras (teren AWS Terrarium) dla każdego ośrodka świata.
Uruchom po build_world.py: python3 tools/build_info.py <skimap index.geojson>. Wynik: world/info.json"""
import sys,os,json,math,glob,io,re,unicodedata,urllib.request,collections,time
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','world'); A=json.load(open(f'{R}/index.json')); Z=12
def dec(s):
    o=[];i=x=y=0
    while i<len(s):
        for k in(0,1):
            r=h=0
            while 1:
                b=ord(s[i])-63;i+=1;r|=(b&31)<<h;h+=5
                if b<32:break
            v=~(r>>1) if r&1 else r>>1
            if k: x+=v
            else: y+=v
        o.append((x/1e5,y/1e5))
    return np.array(o)
def norm(s): s=unicodedata.normalize('NFD',s.lower().replace('ß','ss').replace('ł','l')); return re.sub(r'[^a-z0-9]+',' ',''.join(c for c in s if not unicodedata.combining(c))).strip()
STOP=set('ski skigebiet area resort mountain club stacja narciarska osrodek narciarski station de la le les du skiarena arena center centre bergbahnen snow park the skilift lift lifte am im in an der die das and und et sankt st saint'.split())
words=lambda s:{w for w in norm(s).split() if len(w)>2 and w not in STOP}
# --- mapki
F=[f for f in json.load(open(sys.argv[1]))['features'] if (f.get('geometry') or {}).get('type')=='Point']; P=np.array([f['geometry']['coordinates'][:2] for f in F]); used=collections.Counter(); link={}
for i,a in enumerate(A):
    w,s,e,n=a[2:6]; c=math.cos(math.radians((s+n)/2)); dx=np.maximum(0,np.maximum(w-P[:,0],P[:,0]-e))*c*111; dy=np.maximum(0,np.maximum(s-P[:,1],P[:,1]-n))*111; d=np.hypot(dx,dy); mid=np.hypot((P[:,0]-(w+e)/2)*c*111,(P[:,1]-(s+n)/2)*111)
    best=None; A0=words(a[0]); near=words(a[8] if len(a)>8 else '')
    for j in np.where(d<9)[0]:
        p=F[j]['properties']; B=words(p['name']); same=len(A0&B)/max(1,min(len(A0),len(B))) if A0 and B else 0; town=bool(near&B); act=p.get('activities') or []
        if act and 'downhill' not in act: continue
        q=same*10+town*2.5-d[j]*1.1-mid[j]*.12-(3 if p.get('status') not in(None,'operating') else 0)
        if (same>=.5 or (d[j]<2.5 and (town or mid[j]<2.5))) and (best is None or q>best[0]): best=(q,j)
    if best: p=F[best[1]]['properties']; link[i]=(p['id'],p.get('official_website') or '',p['name'])
print('mapki',len(link),'z',len(A),'ze stroną',sum(1 for v in link.values() if v[1])); big=sorted(range(len(A)),key=lambda i:-(A[i][6]+A[i][7])); print('w 300 największych',sum(i in link for i in big[:300]),'bez:',[A[i][0] for i in big[:300] if i not in link][:20])
# --- trasy: punkty co ok. 30 m
cells={}
def cell(k):
    if k not in cells:
        f=f'{R}/{k}.json'; cells[k]=[(c,dec(s)) for c,_,_,s in json.load(open(f))['p']] if os.path.exists(f) else []
    return cells[k]
def res(co):
    c=math.cos(math.radians(co[0,1])); d=np.hypot(np.diff(co[:,0])*c,np.diff(co[:,1]))*111195; s=np.r_[0,np.cumsum(d)]
    if s[-1]<90: return None
    n=int(s[-1]//30); t=np.linspace(0,s[-1],n+1); return np.c_[np.interp(t,s,co[:,0]),np.interp(t,s,co[:,1])],s[-1]/n
line={}; need=collections.defaultdict(list); own=[]
def px(x,y): n=2**Z*256; r=math.radians(1); la=np.radians(y); return (x+180)/360*n,(1-np.arcsinh(np.tan(la))/math.pi)/2*n
for i,a in enumerate(A):
    w,s,e,n=a[2:6]; mine=[]
    for cx in range(math.floor((w-.1)/.5),math.floor((e+.1)/.5)+1):
        for cy in range(math.floor((s-.1)/.5),math.floor((n+.1)/.5)+1):
            for q,(c,co) in enumerate(cell(f'{cx}_{cy}')):
                m=co[len(co)//2]
                if not(w-.002<=m[0]<=e+.002 and s-.002<=m[1]<=n+.002): continue
                k=(cx,cy,q)
                if k not in line:
                    r=res(co); line[k]=None if r is None else [c,r[1],*px(r[0][:,0],r[0][:,1]),None]
                if line[k]: mine.append(k)
    own.append(mine)
todo=collections.defaultdict(list)
for k,l in line.items():
    if l:
        l[4]=np.zeros(len(l[2])); tx=((l[2]-.5)//256).astype(int); ty=((l[3]-.5)//256).astype(int)
        for u in set(zip(tx.tolist(),ty.tolist())): todo[u].append(k)
print('linie',len(line),'kafle',len(todo),flush=True)
if '--licz' in sys.argv: sys.exit()
bad=[]
def job(u):
    for t in range(5):
        try: b=urllib.request.urlopen(f'https://elevation-tiles-prod.s3.amazonaws.com/terrarium/{Z}/{u[0]}/{u[1]}.png',timeout=30).read(); break
        except Exception as e:
            if t==4: bad.append(u); return
            time.sleep(1+t)
    a=np.asarray(Image.open(io.BytesIO(b)).convert('RGB')).astype(np.float32); h=a[...,0]*256+a[...,1]+a[...,2]/256-32768
    for k in todo[u]:
        l=line[k]; x=l[2]-.5-u[0]*256; y=l[3]-.5-u[1]*256; m=(x>=0)&(x<256)&(y>=0)&(y<256); X=np.clip(x[m],0,254.999); Y=np.clip(y[m],0,254.999); i=X.astype(int); j=Y.astype(int); f=X-i; g=Y-j
        l[4][m]=h[j,i]*(1-f)*(1-g)+h[j,i+1]*f*(1-g)+h[j+1,i]*(1-f)*g+h[j+1,i+1]*f*g
t0=time.time()
with ThreadPoolExecutor(48) as ex: list(ex.map(job,todo))
print('teren',round(time.time()-t0),'s, brakuje',len(bad),flush=True)
# --- nachylenie wzdłuż trasy na odcinkach ok. 60 m, histogram co 2,5 stopnia
K=['green','blue','red','black']; out=[]
for i,a in enumerate(A):
    H=np.zeros((4,18)); S=[[] for _ in K]; km=[0]*4; lo,hi=9999,-999
    for k in own[i]:
        c,ds,_,_,h=line[k]
        if c not in K: continue
        q=K.index(c); km[q]+=float(ds)*(len(h)-1)/1000; lo=min(lo,h.min()); hi=max(hi,h.max()); g=np.degrees(np.arctan(np.abs(h[2:]-h[:-2])/(2*ds))) if len(h)>2 else np.array([]); g=g[g<50]
        S[q].append(g); H[q]+=np.histogram(np.minimum(g,44.9),18,(0,45))[0]*ds
    al=np.concatenate([x for s in S for x in s]) if any(S) and sum(map(len,S)) else np.array([]); med=lambda s:round(float(np.median(np.concatenate(s))),1) if s and sum(map(len,s))*30>=300 else 0
    gb=S[0]+S[1]; l=link.get(i); T=H.sum() or 1
    out.append([l[0] if l else 0,l[1] if l else '',round(float(np.median(al)),1) if len(al)*30>=300 else 0,med(gb),med(S[2]),med(S[3]),[round(v,1) for v in km],int(lo) if hi>0 else 0,int(hi) if hi>0 else 0,[[int(round(v/T*1000)) for v in r] for r in (H[0]+H[1],H[2],H[3])]])
json.dump(out,open(f'{R}/info.json','w'),ensure_ascii=False,separators=(',',':')); print('info.json KB',os.path.getsize(f'{R}/info.json')//1024)
for n in('Ski Arlberg','Jasna Low Tatras','Kasprowy Wierch','Sonnenkopf'):
    for i,a in enumerate(A):
        if a[0]==n: print(n,out[i][:9],link.get(i))
