"""Paczki tras i wyciągów z całego świata (Overture Maps / OpenStreetMap) do katalogu world/.
Uruchom: python3 tools/build_world.py <katalog z land_use/, infrastructure/, land/, division/ w *.parquet>"""
import sys,os,json,math,glob,shutil,collections
import numpy as np, pyarrow.parquet as pq
from shapely import wkb,STRtree
from shapely.geometry import LineString,Point,box
from shapely.ops import linemerge
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
SRC=sys.argv[1]; OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','world'); CELL=.5
def rows(n):
    for f in sorted(glob.glob(f'{SRC}/{n}/*.parquet')): yield from pq.read_table(f).to_pylist()
def nm(x): return ((x.get('names') or {}).get('primary') or '').strip()[:60] or None
def tags(x): return dict(x.get('source_tags') or [])
def enc(co):
    o=[];py=px=0
    for x,y in co:
        a,b=round(y*1e5),round(x*1e5)
        for d in(a-py,b-px):
            v=~(d<<1) if d<0 else d<<1
            while v>=32: o.append(chr((32|(v&31))+63)); v>>=5
            o.append(chr(v+63))
        py,px=a,b
    return ''.join(o)
COL={'novice':'green','easy':'blue','intermediate':'red','advanced':'black','expert':'black','extreme':'black','freeride':'route'}
NA={**COL,'easy':'green','intermediate':'blue'}  # Ameryka Północna, Australia i Nowa Zelandia mają inne kolory
def col(d,x,y): return (NA if (x<-50 and y>14) or (x>110 and y<-10) else COL).get(d)
P=collections.defaultdict(list); areas=[]
for x in rows('land_use'):
    g=wkb.loads(x['geometry']); t=tags(x)
    if x['class']=='winter_sports':
        if nm(x) and g.geom_type.endswith('Polygon'): areas.append((nm(x),g))
        continue
    if g.geom_type!='LineString' or any(k.split(':')[0] in('abandoned','disused','construction','proposed') or k=='piste:abandoned' for k in t): continue
    c=col(t.get('piste:difficulty'),*g.coords[0]) or 'link'
    if x['class']=='connection' and not t.get('piste:difficulty'): c='link'
    if t.get('piste:grooming')=='backcountry': c='route'
    ref=(t.get('piste:ref') or t.get('ref') or '')[:12] or None; n=(t.get('piste:name') or nm(x) or '').strip()[:60] or None
    if n and ref and n.startswith(ref+' '): n=n[len(ref)+1:]
    if n and n.isdigit() and not ref: ref,n=n,None
    if n==ref: n=None
    g=g.simplify(.00003); k=(c,ref,n,*(round(v*20) for v in g.coords[0])) if ref or n else (c,None,None,x['id'])
    P[k].append(g)
pistes=[(k[0],k[1],k[2],LineString(q.coords)) for k,gs in P.items() for m in [linemerge(gs) if len(gs)>1 else gs[0]] for q in getattr(m,'geoms',[m])]
lifts=[(x['class'],nm(x),g.simplify(.00005)) for x in rows('infrastructure') for g in [wkb.loads(x['geometry'])] if g.geom_type=='LineString' and x['class']!='rope_tow' or g.geom_type=='LineString' and nm(x)]
print('trasy',len(pistes),'wyciągi',len(lifts),'obrysy',len(areas))
# --- skupiska: linie połączone końcami bliżej niż ok. 350 m
L=[('p',*p) for p in pistes]+[('l',l[0],None,l[1],l[2]) for l in lifts]; pts=[];own=[]
for i,r in enumerate(L):
    co=np.array(r[4].coords); 
    for q in co[::max(1,len(co)//6)].tolist()+[co[-1].tolist()]: pts.append(q); own.append(i)
pts=np.array(pts); own=np.array(own); rad=np.radians(pts)
xyz=np.c_[np.cos(rad[:,1])*np.cos(rad[:,0]),np.cos(rad[:,1])*np.sin(rad[:,0]),np.sin(rad[:,1])]*6371000
pr=cKDTree(xyz).query_pairs(350,output_type='ndarray'); n=len(L)
_,comp=connected_components(coo_matrix((np.ones(len(pr)),(own[pr[:,0]],own[pr[:,1]])),shape=(n,n)),directed=False)
# --- miejscowości i szczyty
T=[(nm(x),x.get('country'),*wkb.loads(x['geometry']).coords[0],x.get('class')) for x in rows('division') if nm(x)]
def sph(a): r=np.radians(np.array(a)); return np.c_[np.cos(r[:,1])*np.cos(r[:,0]),np.cos(r[:,1])*np.sin(r[:,0]),np.sin(r[:,1])]*6371000
TT=cKDTree(sph([(t[2],t[3]) for t in T]))
BIG=[t for t in T if t[4] in('city','town','village')]; TB=cKDTree(sph([(t[2],t[3]) for t in BIG]))
def around(name,x,y): # miejscowości obok, żeby szukać po nich
    d,i=TB.query(sph([(x,y)])[0],k=5); return ', '.join(BIG[j][0] for a,j in zip(d,i) if a<9000 and BIG[j][0]!=name)
def town(x,y): d,i=TT.query(sph([(x,y)])[0]); return T[i],d
mid=[r[4].interpolate(.5,normalized=True) for r in L]; tree=STRtree(mid); idx=[]; cover=set()
for name,g in areas:
    g=g.buffer(0); inn=[int(i) for i in tree.query(g,predicate='intersects')]; np_=sum(L[i][0]=='p' for i in inn); nl=len(inn)-np_
    if not nl or not np_: continue
    b=[min(L[i][4].bounds[0] for i in inn),min(L[i][4].bounds[1] for i in inn),max(L[i][4].bounds[2] for i in inn),max(L[i][4].bounds[3] for i in inn)]
    if (b[2]-b[0])/.04395*((b[3]-b[1])/.04395/math.cos(math.radians(b[1])))>280: continue  # za duży na jeden telefon; zostają części
    cover.update(inn); idx.append((name,b,np_,nl,frozenset(inn)))
grp=collections.defaultdict(list)
for i,c in enumerate(comp): grp[c].append(i)
for c,inn in grp.items():
    np_=sum(L[i][0]=='p' for i in inn); nl=len(inn)-np_
    if not nl or not np_ or sum(i in cover for i in inn)>.5*len(inn): continue
    b=[min(L[i][4].bounds[0] for i in inn),min(L[i][4].bounds[1] for i in inn),max(L[i][4].bounds[2] for i in inn),max(L[i][4].bounds[3] for i in inn)]
    t,d=town((b[0]+b[2])/2,(b[1]+b[3])/2)
    if d<15000: idx.append((t[0],b,np_,nl,frozenset(inn)))
out=[];seen=set()
for name,b,np_,nl,inn in sorted(idx,key=lambda r:-(r[2]+r[3])):
    if (name,inn) in seen: continue
    seen.add((name,inn)); out.append([name,town((b[0]+b[2])/2,(b[1]+b[3])/2)[0][1] or '',*(round(v,3) for v in b),np_,nl,around(name,(b[0]+b[2])/2,(b[1]+b[3])/2)])
[os.remove(f) for f in glob.glob(f'{OUT}/*.json') if os.path.basename(f) not in('flagi.json','info.json')]; os.makedirs(OUT,exist_ok=True); D=lambda o:json.dumps(o,ensure_ascii=False,separators=(',',':'))
open(f'{OUT}/index.json','w').write(D(out))
# --- komórki: tylko tam, gdzie jest ośrodek z wyciągiem
C=collections.defaultdict(lambda:{'p':[],'l':[],'k':[],'t':[]}); cell=lambda x,y:(math.floor(x/CELL),math.floor(y/CELL))
good={c for c,i in grp.items() if any(L[j][0]=='l' for j in i)}|{comp[i] for i in cover}
for i,(t,a,ref,name,g) in enumerate(L):
    if comp[i] not in good: continue
    c=C[cell(*g.interpolate(.5,normalized=True).coords[0])]; c['p' if t=='p' else 'l'].append([a,ref,name,enc(g.coords)] if t=='p' else [a,name,enc(g.coords)])
near=STRtree([box(*o[2:6]).buffer(.012) for o in out]); hit=lambda x,y:len(near.query(Point(x,y),predicate='intersects'))>0
for x in rows('land'):
    if nm(x):
        g=wkb.loads(x['geometry'])
        if g.geom_type=='Point' and cell(g.x,g.y) in C and hit(g.x,g.y): C[cell(g.x,g.y)]['k'].append([nm(x),int(x.get('elevation') or 0),round(g.x,5),round(g.y,5)])
for name,_,x,y,_c in T:
    if cell(x,y) in C and hit(x,y): C[cell(x,y)]['t'].append([name,round(x,5),round(y,5)])
for (x,y),v in C.items(): open(f'{OUT}/{x}_{y}.json','w').write(D(v))
S=[os.path.getsize(f) for f in glob.glob(f'{OUT}/*')]
print('ośrodki',len(out),'pliki',len(S),'razem MB',round(sum(S)/1e6,1),'największy KB',max(S)//1024,'spis KB',os.path.getsize(f'{OUT}/index.json')//1024)
for o in out[:25]: print(o)
