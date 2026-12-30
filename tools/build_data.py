"""Buduje dane mapy z Overture Maps (OSM) i AWS Terrain Tiles.
Uruchom: python3 build_data.py <katalog z *.parquet z Overture> <katalog cache>"""
import sys,os,json,math,io,urllib.request,collections
from concurrent.futures import ThreadPoolExecutor
import numpy as np, pyarrow.parquet as pq
from PIL import Image
from shapely import wkb
from shapely.geometry import box, mapping, shape
from shapely.ops import unary_union, linemerge
import contourpy
SRC,CACHE=sys.argv[1],sys.argv[2]; os.makedirs(CACHE,exist_ok=True)
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','data')
W,S_,E,N=10.04,47.075,10.325,47.29
B=box(W,S_,E,N)
def rows(n): return pq.read_table(f'{SRC}/{n}.parquet').to_pylist()
def tags(x): return dict(x.get('source_tags') or [])
def name(x): return (x.get('names') or {}).get('primary')
def rnd(g,p=5):
    def r(c): return [round(c[0],p),round(c[1],p)] if isinstance(c[0],(int,float)) else [r(i) for i in c]
    return {'type':g['type'],'coordinates':r(g['coordinates'])}
def fc(name_,fs):
    s=json.dumps({'type':'FeatureCollection','features':fs},ensure_ascii=False,separators=(',',':'))
    open(f'{OUT}/{name_}','w').write(s); print(name_,len(fs),len(s)//1024,'KB')
def F(g,**p): return {'type':'Feature','properties':{k:v for k,v in p.items() if v is not None},'geometry':rnd(mapping(g))}
# --- DEM
def tile(z,x,y):
    f=f'{CACHE}/{z}_{x}_{y}.png'
    if not os.path.exists(f):
        d=urllib.request.urlopen(f'https://elevation-tiles-prod.s3.amazonaws.com/terrarium/{z}/{x}/{y}.png',timeout=60).read(); open(f,'wb').write(d)
    a=np.asarray(Image.open(f).convert('RGB')).astype(float); return a[...,0]*256+a[...,1]+a[...,2]/256-32768
def xy(lon,lat,z): 
    n=2**z; return (lon+180)/360*n,(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n
Z=13; tiles=[]
for z in range(9,Z+1):
    x0,y0=xy(W,N,z); x1,y1=xy(E,S_,z)
    tiles+=[(z,x,y) for x in range(int(x0),int(x1)+1) for y in range(int(y0),int(y1)+1)]
with ThreadPoolExecutor(12) as ex: T=dict(zip(tiles,ex.map(lambda t:tile(*t),tiles)))
tot=0
for (z,x,y),a in T.items():
    v=np.round((a+32768)*2)/2; r=(v//256); g=np.floor(v-r*256); b=(v%1)*256
    os.makedirs(f'{OUT}/dem/{z}/{x}',exist_ok=True); p=f'{OUT}/dem/{z}/{x}/{y}.png'
    Image.fromarray(np.dstack([r,g,b]).astype('uint8')).save(p,optimize=True); tot+=os.path.getsize(p)
print('dem',len(T),tot//1024,'KB')
xs=sorted({x for z,x,y in tiles if z==Z}); ys=sorted({y for z,x,y in tiles if z==Z})
M=np.vstack([np.hstack([T[(Z,x,y)] for x in xs]) for y in ys]); X0,Y0,n=xs[0],ys[0],2**Z
def elev(lon,lat):
    x,y=xy(lon,lat,Z); px=(x-X0)*256-.5; py=(y-Y0)*256-.5
    i,j=int(np.clip(py,0,M.shape[0]-2)),int(np.clip(px,0,M.shape[1]-2)); f,g=py-i,px-j
    return M[i,j]*(1-f)*(1-g)+M[i+1,j]*f*(1-g)+M[i,j+1]*(1-f)*g+M[i+1,j+1]*f*g
# siatka do obliczania wysokości w aplikacji (~37 m)
nx,ny=560,640
G=np.array([[elev(W+(E-W)*i/(nx-1),N-(N-S_)*j/(ny-1)) for i in range(nx)] for j in range(ny)])
np.round(G*2).astype('<i2').tofile(f'{OUT}/elev.bin')
json.dump(dict(w=W,s=S_,e=E,n=N,nx=nx,ny=ny,scale=.5),open(f'{OUT}/elev.json','w'))
# warstwice
sm=M.copy()
for _ in range(2): sm[1:-1,1:-1]=(sm[1:-1,1:-1]*4+sm[:-2,1:-1]+sm[2:,1:-1]+sm[1:-1,:-2]+sm[1:-1,2:])/8
sm=sm[::2,::2]
def ll(px,py):
    x=X0+(px*2+.5)/256; y=Y0+(py*2+.5)/256
    return x/n*360-180, math.degrees(math.atan(math.sinh(math.pi*(1-2*y/n))))
cg=contourpy.contour_generator(z=sm); cs=[]
from shapely.geometry import LineString
for h in range(1000,3000,50):
    for l in cg.lines(h):
        if len(l)<25: continue
        g=LineString([ll(*p) for p in l]).simplify(.00006).intersection(B)
        for q in (getattr(g,'geoms',[g])):
            if q.geom_type=='LineString' and not q.is_empty and q.length>.002: cs.append(F(q,h=h,m=1 if h%200==0 else None))
fc('contours.geojson',cs)
# --- trasy
P=[];A=[]
COL={'novice':'blue','easy':'blue','intermediate':'red','advanced':'black','expert':'black','extreme':'black','freeride':'route'}
for x in rows('land_use'):
    if x['subtype']!='winter_sports' or x['class'] not in('downhill','connection'): continue
    g=wkb.loads(x['geometry']); t=tags(x)
    if not g.intersects(B) or 'piste:abandoned' in t or 'construction' in t: continue
    c=COL.get(t.get('piste:difficulty')); gr=t.get('piste:grooming')
    if x['class']=='connection': c=c or 'link'
    if gr=='backcountry' or t.get('piste:difficulty')=='freeride': c='route'
    c=c or 'link'
    if g.geom_type in('Polygon','MultiPolygon'): A.append(F(g.simplify(.00003),c=c)); continue
    if g.geom_type!='LineString': continue
    ref=t.get('piste:ref') or t.get('ref'); nm=t.get('piste:name') or name(x)
    if nm:
        for pre in('Skiroute - ','Skiroute ','Piste '): nm=nm.removeprefix(pre)
        if ref and nm.startswith(ref+' '): nm=nm[len(ref)+1:]
        if nm.isdigit() and not ref: ref,nm=nm,None
        if nm==ref: nm=None
    P.append((c,ref,nm,g.simplify(.00002)))
# łączenie odcinków tej samej trasy
grp=collections.defaultdict(list)
for c,r,m,g in P: grp[(c,r,m) if (r or m) else (c,r,m,id(g))].append(g)
fs=[];pid=0
for k,gs in grp.items():
    g=linemerge(gs) if len(gs)>1 else gs[0]
    for q in getattr(g,'geoms',[g]):
        co=list(q.coords)
        if elev(*co[0])<elev(*co[-1]): q=LineString(co[::-1])
        co=list(q.coords); fs.append(F(q,id=pid,c=k[0],ref=k[1],name=k[2],top=round(elev(*co[0])),bot=round(elev(*co[-1])))); pid+=1
fc('pistes.geojson',fs); fc('areas.geojson',A)
print(collections.Counter(f['properties']['c'] for f in fs), 'z nazwą/nr',sum(('ref' in f['properties'] or 'name' in f['properties']) for f in fs))
# --- wyciągi
K={'gondola','cable_car','chair_lift','mixed_lift','t-bar','platter','j-bar','drag_lift','rope_tow','magic_carpet'}
L=[]
for x in rows('infrastructure'):
    if x['subtype']!='aerialway' or x['class'] not in K: continue
    g=wkb.loads(x['geometry'])
    if g.geom_type!='LineString' or not g.intersects(B): continue
    co=list(g.coords)
    if elev(*co[0])>elev(*co[-1])+3: co=co[::-1]
    t=tags(x); L.append(F(LineString(co),id=len(L),name=name(x),k=x['class'],ref=t.get('ref'),bot=round(elev(*co[0])),top=round(elev(*co[-1]))))
fc('lifts.geojson',L)
# --- tło
def poly(rs,sel,tol=.00012,mina=2e-7):
    u=unary_union([wkb.loads(x['geometry']).buffer(0) for x in rs if sel(x) and wkb.loads(x['geometry']).geom_type.endswith('Polygon')]).intersection(B).simplify(tol)
    return [q for q in getattr(u,'geoms',[u]) if q.geom_type=='Polygon' and q.area>mina]
land=rows('land')
bg=[F(q,k='forest') for q in poly(land,lambda x:x['subtype']=='forest')]
bg+=[F(q,k='rock') for q in poly(land,lambda x:x['class'] in('bare_rock','rock'),mina=1e-6)]
bg+=[F(q,k='town') for q in poly(rows('land_use'),lambda x:x['subtype']=='residential')]
if os.path.exists(f'{SRC}/water.parquet'): bg+=[F(q,k='water') for q in poly(rows('water'),lambda x:True,tol=.00005,mina=3e-7)]
fc('ground.geojson',bg)
rd=[]
for x in rows('segment'):
    if x['class'] in('trunk','primary','secondary','tertiary','residential','unclassified','living_street') or x['subtype']=='rail':
        g=wkb.loads(x['geometry']).intersection(B)
        for q in getattr(g,'geoms',[g]):
            if q.geom_type=='LineString' and not q.is_empty: rd.append(F(q.simplify(.00003),k='rail' if x['subtype']=='rail' else 'main' if x['class'] in('trunk','primary','secondary') else 'minor'))
fc('roads.geojson',rd)
pk=[]
for x in land:
    if x['class']=='peak' and name(x):
        g=wkb.loads(x['geometry'])
        if g.geom_type=='Point' and B.contains(g): pk.append(F(g,k='peak',name=name(x),h=int(x.get('elevation') or elev(g.x,g.y))))
for nm,lo,la in [('St. Anton',10.2660,47.1290),('St. Christoph',10.2120,47.1275),('Stuben',10.1590,47.1405),('Zürs',10.1640,47.1700),('Lech',10.1420,47.2075),('Oberlech',10.1380,47.2160),('Zug',10.1140,47.1985),('Warth',10.1830,47.2580),('Schröcken',10.0910,47.2580),('Klösterle',10.0870,47.1300)]:
    if B.contains(shape({'type':'Point','coordinates':[lo,la]})): pk.append(F(shape({'type':'Point','coordinates':[lo,la]}),k='town',name=nm,h=round(elev(lo,la))))
fc('points.geojson',pk)
