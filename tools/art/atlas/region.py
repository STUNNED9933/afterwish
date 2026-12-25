import sys; sys.path.insert(0,'/tmp/work/atlas'); from lib import *
rid,Q=sys.argv[-2],sys.argv[-1]; DR=Q=='draft'; G=json.load(open('/tmp/work/atlas/regions.json'))[rid]; P=G['maps']; pos={k:tuple(m['at']) for k,m in P.items()}
ROOF={'greenwood':'b8442c','marches':'6a4038','frostfall':'3d6ea6','sunscar':'2b8f92','gloomcap':'7a4aa8','stormspire':'3f5a78','starfall':'5a4a9a','saltmere':'c65a34','amberwood':'7a2f22','veilmoor':'4f6a4a','ironroot':'4a4650','mirrorlake':'2f7fb0','gildedruin':'d8a63a','highcloud':'b03a3a','bonefields':'b5652f','deep':'4a3a3a','caelum':'c89a3a','lacuna':'c0603a'}[rid]
# ground: two colours, how high its hills are, how sharp, the rock's colour, snow line, trees (proto name, cover, size)
T={'greenwood':('4a7030','6f8a3c',2.6,1.3,'6d645c',99),'marches':('463c38','6a5244',3.6,1.3,'4c423e',99),'frostfall':('dce7f2','b0c6dc',7.5,1.5,'6f7682',1.5),'sunscar':('dcae66','c48a48',2.2,1.2,'a8683c',99),
'gloomcap':('3a3350','57466c',4.5,1.3,'4a4458',99),'stormspire':('66735f','8b949c',9.5,1.7,'626c78',6.5),'starfall':('55506c','7a7494',7.5,1.5,'4e4a60',5.5),'saltmere':('74905c','a3a77e',4.2,1.3,'6f6a66',99),
'amberwood':('9c5f26','c48a32',3.2,1.3,'6e4c34',99),'veilmoor':('46553f','5d6a4a',1.8,1.2,'5c625c',99),'ironroot':('8c4a34','ac6a46',6,1.3,'7a3e2c',99),'mirrorlake':('d5e2ee','a9c2da',5,1.5,'748494',1.2),
'gildedruin':('b0a078','d0c096',2.2,1.2,'9a8c70',99),'highcloud':('557f48','86a058',8,1.3,'74766e',99),'bonefields':('a99c56','c6b97c',2.4,1.2,'94866a',99),'deep':('4c4660','6c6078',3,1.3,'4a4458',99),'caelum':('dfe6f4','f6f4fa',0,1.3,'8e8a92',99),'lacuna':('566f38','84893f',3.4,1.3,'6a655a',99)}[rid]
seed=sum(map(ord,rid)); nx=700 if DR else (900 if rid=='lacuna' else 1300); ny=int(nx*80/108*KY); u=np.linspace(-4,104,nx); v=np.linspace(-4,76,ny); U,V=np.meshgrid(u,v); rng=np.random.default_rng(seed)
n1=fbm(U*.12,V*.12,seed,6); n2=fbm(U*.5,V*.5,seed+9,5); r1=ridge(U*.055,V*.055,seed+20,6); r2=ridge(U*.13,V*.13,seed+31,5); wob=(fbm(U*.16,V*.16,seed+44,4)-.5)
def D(x,y,ky=1.25): return np.hypot(U-x,(V-y)*ky)
def seg(ax,ay,bx,by,w=0): UU=U+wob*w; VV=V+np.roll(wob,37,1)*w; t=np.clip(((UU-ax)*(bx-ax)+(VV-ay)*(by-ay))/((bx-ax)**2+(by-ay)**2+1e-9),0,1); return np.hypot(UU-(ax+t*(bx-ax)),VV-(ay+t*(by-ay)))
def curve(a,b,bend,m=16): (ax,ay),(bx,by)=a,b; mx,my=(ax+bx)/2-(by-ay)*bend,(ay+by)/2+(bx-ax)*bend; return [((1-t)**2*ax+2*t*(1-t)*mx+t*t*bx,(1-t)**2*ay+2*t*(1-t)*my+t*t*by) for t in np.linspace(0,1,m)]
def along(P,w=0): r=np.full(U.shape,99.); 
def dist_to(PP,w=0):
    r=np.full(U.shape,99.)
    for a,b in zip(PP,PP[1:]): r=np.minimum(r,seg(*a,*b,w))
    return r
# --- the roads first: the hills keep off them
roads=[(pos[a],pos[b]) for a,b in G['links']]+[(pos[a],(lambda e:(-5 if e[0]<=5 else 105 if e[0]>=95 else e[0],-5 if e[1]<=7 and 5<e[0]<95 else e[1]))(G['exits'][r])) for a,r in G['out'] if r in G['exits']]
RP=[curve(a,b,.10 if i%2 else -.10) for i,(a,b) in enumerate(roads)]; rdist=np.full(U.shape,99.)
if not G['exits'] and rid!='lacuna': # the Far Lands: one road through all six, without corners
    Z=[pos[k] for k in P]; Z=[(2*Z[0][0]-Z[1][0],2*Z[0][1]-Z[1][1])]+Z+[(2*Z[-1][0]-Z[-2][0],2*Z[-1][1]-Z[-2][1])]
    cr=lambda a,b,c,d,t: tuple(.5*(2*b[i]+(c[i]-a[i])*t+(2*a[i]-5*b[i]+4*c[i]-d[i])*t*t+(3*b[i]-a[i]-3*c[i]+d[i])*t**3) for i in(0,1)); RP=[[cr(*Z[i:i+4],t) for t in np.linspace(0,1,16)] for i in range(len(Z)-3)]
if rid=='deep': RP=RP[:-1]
if rid=='caelum': RP=[]
for q in RP: rdist=np.minimum(rdist,dist_to(q,1.6))
flat=np.full(U.shape,1.)
for k,(x,y) in pos.items(): flat*=ss(3.6,9,D(x,y))
hill=flat*ss(1.2,5.5,rdist)
PK={'frostfall':9,'stormspire':10,'starfall':8,'highcloud':7,'mirrorlake':5,'ironroot':6,'marches':4,'saltmere':2,'gloomcap':3}.get(rid,0); far_=ss(5,14,np.minimum(rdist,np.minimum.reduce([D(x,y+3)-3 for x,y in pos.values()])))
H=PK*far_*(.15+r1**1.1*.95+r2*.18)+.5+n1*1.0+n2*.35+hill*(r1**T[3]*T[2]+r2*T[2]*.22)
if rid=='sunscar': H+=ss(.2,1,flat*ss(.8,3,rdist))*2.7*np.abs(np.sin((U*.22+V*.42+fbm(U*.07,V*.07,3,3)*9)))**1.4
if rid=='highcloud': q=1.15; H=np.floor(H*q)/q+.8*ss(.62,.95,(H*q)%1)/q
if rid=='ironroot': q=.62; H=H*.35+.65*(np.floor(H*q)/q+ss(.76,.95,(H*q)%1)/q)
if rid=='veilmoor': H=np.where(H<99,H-.35*ss(.5,.62,fbm(U*.09,V*.09,5,4))*0,H)
if rid in('deep','caelum','lacuna'): exec(open('/tmp/work/atlas/beyond_h.py').read())
c1,c2=lin(T[0]),lin(T[1]); g=ss(.40,.62,n1*.6+n2*.4)[...,None]; C=(c1*(1-g)+c2*g)*(.78+.44*fbm(U*1.2,V*1.2,11,4)[...,None]); E=np.zeros_like(C); cover=np.zeros_like(H)+1
wet=np.zeros_like(H); SEA=0.
def tintat(x,y,r,col,k=1,ky=1.25):
    global C; m=(ss(r*1.15,r*.55,D(x,y,ky)+wob*r*.9)*k)[...,None]; C=C*(1-m)+lin(col)*(.75+.5*n2[...,None])*m; return m[...,0]
def pool(x,y,rx,ry,dep=.8,s=3,rim=0,k_road=True):
    global H; q=np.hypot((U-x)/rx,(V-y)/ry)+(fbm(U*.3,V*.3,s,4)-.5)*.7; off=ss(1.4,2.6,rdist) if k_road else 1; b=ss(2.1,1.0,q); H=H*(1-b)+b*np.minimum(H,.22); k=ss(1.05,.8,q)*off; H=H*(1-k)+k*(-dep); 
    if rim: H=H+rim*ss(1.5,1.12,q)*ss(1.0,1.12,q)
    return k
def raise_(x,y,r,h,ky=1.25,p=1.): global H; k=ss(r,r*.35,D(x,y,ky)+wob*r*.7)**p; H=H+k*h; return k
def glow(mask,col,s): 
    global E; E+=mask[...,None]*lin(col)*s
cracks=lambda f=.35,lo=.88: ss(lo,.985,ridge(U*f,V*f,seed+77,3))
UP=lambda kk,h: np.where(kk>.01,np.maximum(H,kk*(h+.3)-.3),H)
late=[]            # things to stand on the ground once it is final
def sea(side):
    global H
    coast=side+(fbm(U*.07,V*.07,seed+5,6)-.5)*13; k=ss(-1.,2.4,coast); H=H*k-(1-k)*1.8*ss(1.5,-5,coast)-(1-k)*.25; return k
# --- the places
for k,m in P.items():
    x,y=pos[k]; kind=m['kind']
    if kind=='town': tintat(x,y,7,{'frostfall':'cbb79a','mirrorlake':'cbb79a','sunscar':'eed4a0','marches':'7a6656','gloomcap':'7a6a80','stormspire':'8f8a7c','starfall':'8a80a0'}.get(rid,'a08f62'),.55)
    if k=='oldgrowth': tintat(x,y,13,'2f4a22'); cover+=1.2*ss(15,6,D(x,y)); 
    if k=='thistledown': tintat(x,y,11,'8a9a3e'); cover*=ss(6,13,D(x,y)); late.append(('flowers',x,y,9,'c86ac0','e8d070'))
    if k=='fen': tintat(x,y,14,'4a5a34'); [pool(x+a,y+b,3.4,1.7,.4,i) for i,(a,b) in enumerate([(-7,-4),(6,-5),(9,3),(-8,5),(1,8),(13,-2)])]; late.append(('reeds',x,y,13))
    if k=='greenwood': pass
    if rid=='marches': pass
    if k in('ridge','cinderhollow'): glow(cracks()*ss(13,5,D(x,y))*ss(1,2,rdist),'ff5a1a',4)
    if k=='smoulder': tintat(x,y,14,'241c1a'); glow(cracks(.3,.8)*ss(15,6,D(x,y)),'ff4a12',7); glow(ss(3.2,.5,D(x,y)+wob*3),'ff6a1a',3)
    if k=='tarn': pool(x,y,9,4.6,.7,9,.4); late.append(('ice',x,y,8.6,4.2))
    if k=='longnight': glow(ss(4,.5,D(x,y)),'4a6aff',.7); cover+=ss(16,8,D(x,y))
    if k=='glassflats': tintat(x,y,12,'2a6a72'); late.append(('crystals',x,y,9,'7fd8d8',.4,16)); hold=ss(12,7,D(x,y)); H=H*(1-hold)+hold*(.6+.1*n2)
    if k=='singingsands': tintat(x,y,14,'e8c48a',.8); late.append(('spires',x,y,9,'d89a5a',9,4))
    if k=='sporefall': late.append(('caps',x,y,9,14,2.2))
    if k=='motherbed': tintat(x,y,12,'6a2a4a'); late.append(('bigcap',x,y))
    if k=='sickroom': late.append(('flowers',x,y,5,'e8e0d0','b8d8a0'))
    if k=='thunderhead': raise_(x,y,9,2.5); late.append(('spires',x,y,8,'5a6470',10,6))
    if k=='drownedstair': pool(x,y,7,4.2,1.2,8,1.2); late.append(('steps',x-6,y-6,x-1,y-1,9)); 
    if k=='wilds': tintat(x,y,16,'5a3428'); glow(cracks(.25,.86)*ss(17,8,D(x,y)),'ff6a2a',4); late.append(('spires',x,y,11,'4a3a38',12,5))
    if k=='maw': tintat(x,y,14,'2a2430'); glow(cracks()*ss(14,6,D(x,y)),'ff5a1a',4)
    if k=='glassfields': tintat(x,y,15,'16141e'); late.append(('crystals',x,y,12,'241f30',0,34))
    if k in('sanctum','cradle'): tintat(x,y,9,'cfc8ea',.7); glow(ss(9,3,D(x,y))*.12,'a88aff',1)
    if k=='starwell': d=D(x,y,1.35)+wob*3; H=H*ss(5,11,d)+(1-ss(5,11,d))*(.1+4.2*ss(3.2,7.4,d)*ss(11.5,8,d)); C*=(1-.6*ss(9,3,d))[...,None]; glow(ss(4.4,.3,d),'9a6bff',2.6); glow(ss(2,.1,d),'f0e8ff',6)
if rid=='greenwood':
    rv=dist_to([(66,-4),(60,10),(66,22),(57,33),(52,42),(44,48),(40,66)],5); b=ss(4.6,1.6,rv); H=H*(1-b)+b*np.minimum(H,.25); k=ss(1.6,.8,rv); H=H*(1-k)+k*np.minimum(H,-.25)
if rid in('saltmere',): KS=sea(np.minimum(V-(4+.0*U),1e9)*0+ (54-V)*.0 + np.minimum(np.minimum(seg(0,34,30,40)*0+14-seg(4,36,40,40),11-seg(40,40,55,30)),0)*0 + (13-np.minimum.reduce([seg(-4,30,20,36),seg(20,36,38,42),seg(38,42,54,26),seg(54,28,70,40),seg(70,40,104,56),seg(-4,2,30,2)*1.0])) )
if rid=='saltmere': kk=ss(7.5,5,D(84,28)+wob*4); H=UP(kk,2.0); kk=ss(1.6,.9,seg(70,42,84,29,2)); H=UP(kk,.75); kk=ss(5,3,D(92,12)+wob*3); H=UP(kk,2.6)
if rid=='mirrorlake':
    d=np.minimum.reduce([np.hypot((U-60)/33,(V-30)/20)])+wob*.5; k=ss(1.02,.9,d); H=H*(1-k)-k*.9; 
    for x,y,r in [(68,44,6.5),(16,34,5)]: kk=ss(r,r*.7,D(x,y)+wob*4); H=UP(kk,1.3)
    kk=ss(6,4,D(92,12)+wob*4); H=UP(kk,1.2)
if rid=='gildedruin':
    k=ss(.40,.52,fbm(U*.055,V*.055,seed+3,5)+.12*ss(24,40,U)-.10*(1-ss(3,7,rdist))); keep=1-np.minimum(ss(3,7,rdist),flat)*k; H=H*keep-(1-keep)*.8
if rid=='veilmoor':
    k=ss(.52,.58,fbm(U*.085,V*.085,seed+3,5))*ss(1.6,3,rdist)*ss(3.5,6,np.minimum.reduce([D(*p) for p in pos.values()])); H=H*(1-k)-k*.35
if rid=='amberwood':
    d=dist_to([(50,-4),(52,10),(53,20)],3); k=ss(2.6,1.2,d); late.append(('fall',)); C=C*(1-k[...,None])+lin('ffae2a')*k[...,None]; glow(k,'ff8a10',.35); pool(53,29.5,5,2.2,.01,3)
    k=ss(1.0,.7,np.hypot((U-53)/5,(V-30)/2.4)); H=H*(1-k)+k*.12; C=C*(1-k[...,None])+lin('ffae2a')*k[...,None]; glow(k,'ff8a10',.35)
if rid=='ironroot': d=D(84,28); H=H*ss(4,8,d)+(1-ss(4,8,d))*(-.0+.3); C*=(1-.8*ss(7,3,d))[...,None]
if rid=='bonefields': tintat(84,28,10,'5a3a34'); [pool(84+a,28+b,2.4,1.5,-.05,i) for i,(a,b) in enumerate([(-5,-3),(4,-4),(6,3),(-4,4)])]
if rid in('deep','caelum','lacuna'): exec(open('/tmp/work/atlas/beyond_c.py').read())
# --- roads, slope, snow, shore
gy,gx=np.gradient(H,v*KY,u); slope=np.hypot(gx,gy); k=ss(.75,1.6,slope)[...,None]; C=C*(1-k*.9)+lin(T[4])*(.6+.7*r2[...,None])*k*.9
if T[5]<50: s=(ss(T[5],T[5]+2,H+n2*1.6)*ss(2.4,1.2,slope))[...,None]; C=C*(1-s)+lin('eef4fb')*s
if 'longnight' in pos: x,y=pos['longnight']; m=ss(19,6,D(x,y)+wob*6)[...,None]; C=C*(1-m)+C*m*lin('27346a')*1.1
sh=(ss(.28,.05,H)*(H>-9))[...,None]; shore={'mirrorlake':'c8dae8','veilmoor':'3a4434','frostfall':'c8dae8','stormspire':'6a7078','greenwood':'8a8458'}.get(rid,'cdb584'); 
if rid not in('ironroot','amberwood','starfall','marches','deep','caelum','lacuna'): C=C*(1-sh*.8)+lin(shore)*sh*.8
bed=ss(0,-.6,H)[...,None]; C=C*(1-bed)+lin('2f6f74')*bed
rk=ss(.95,.5,rdist)*ss(.02,.12,H); ed=ss(1.4,.9,rdist)*(1-rk)*ss(.02,.12,H); C=C*(1-.35*ed[...,None]); rc={'gildedruin':'8f7a54','bonefields':'8a7648','deep':'8a7f86','lacuna':'d8c48e','marches':'a8937c','gloomcap':'b7a3c4','starfall':'c0b6d8','highcloud':'cfc6ae','frostfall':'c4a98a','mirrorlake':'c4a98a','sunscar':'f2dcae'}.get(rid,'dcc692'); C=C*(1-rk[...,None])+lin(rc)*(.8+.4*n2[...,None])*rk[...,None]; H=H-rk*.06
reset(); terrain(U,V,H,C,E,bump=.45); 
W={'veilmoor':('1c2f2c','4a6456'),'gildedruin':('1c5560','6ab0a4'),'mirrorlake':('4a86b4','a4cfe6'),'frostfall':('5a94c0','a8d2ea'),'greenwood':('1f5a62','4f9a90')}.get(rid,('123f63','3f9aa6'))
if (H<0).any() and rid=='lacuna':
    k=ss(50,56,U+wob*10)*ss(34,30,V+wob*8); k=k[...,None]; d_=np.clip(-H,0,3)[...,None]; wc=(lin('2f7fae')*(1-ss(0,1.2,d_))+lin('174f78')*ss(0,1.2,d_)); nb=fbm(U*.07,V*.09,91,5)[...,None]; st=(vn(U*7,V*7,55)>.93)[...,None]*1.; vc=lin('0b0818')*(1-ss(.45,.7,nb))+lin('2c1a4e')*ss(.45,.7,nb); terrain(U,V,np.full_like(U,-.02),wc*(1-k)+vc*k,k*(vc*.8+st*lin('ffe2b0')*1.6+ss(.955,.995,ridge(U*.08,V*.10,17,2))[...,None]*lin('ffb040')*1.1),bump=.05,name='water',rough=.35)
elif (H<0).any(): water(0.,*W,U,V,H,rough=.04 if rid=='mirrorlake' else .12)
# --- what stands there
def hat(x,y): i=np.clip(np.round((np.asarray(x)+4)/108*(nx-1)).astype(int),0,nx-1); j=np.clip(np.round((np.asarray(y)+4)/80*(ny-1)).astype(int),0,ny-1); return j,i
def at(x,y): j,i=hat(x,y); return max(.02,float(H[j,i]))
def put(name,x,y,size,rot=0,dz=0): return glb(name,x,-y*KY,at(x,y)+dz-.08,size,rot,roof=ROOF if name.startswith('aw_') else None)
SPOTS=[]
def grow(proto,N,mask,s,sd,sz=.35):
    r=np.random.default_rng(sd); x=r.uniform(-3,103,N); y=r.uniform(-3,75,N); j,i=hat(x,y); ok=(r.uniform(0,1,N)<mask[j,i])&(H[j,i]>.1); x,y,j,i=x[ok],y[ok],j[ok],i[ok]; scatter(proto,np.stack([x,-y*KY,H[j,i]-.05],-1),s*r.uniform(1-sz,1+sz,len(x)),r.uniform(0,6.3,len(x)),proto.name+str(sd))
near=np.minimum.reduce([D(*p) for p in pos.values()]); town=[pos[k] for k,m in P.items() if m['kind']=='town'] or [(-99,-99)]; open_=ss(1.3,2.2,rdist)*ss(3.4,5.2,near)*np.minimum.reduce([ss(8,10.5,D(*p)) for p in town]); cl=ss(.42,.58,fbm(U*.13,V*.13,seed+200,4)); gentle=ss(1.6,.8,slope); K=.3 if DR else 1; N=int(9000*K*(.7 if rid=='lacuna' else 1)); F=(open_*gentle*cover*(cl*.85+.1)).clip(0,1)
rk_=rock('rk',T[4]); rid=='caelum' or grow(rk_,int(N*.35),.12*open_,1.1,8,.6)
if rid=='greenwood': grow(tree('oak','2c5522','45702a'),N,F,1.9,1); grow(pine('fir','234a30','2f5c3a'),N//3,F*.5,1.8,2); d=D(38,12); grow(tree('old','234a1e','365f26'),N//6,ss(11,6,d)*ss(2.6,4,d)*.6*ss(1.2,2,rdist),3.6,3)
if rid=='marches': grow(dead('dead','2a211d'),N,F*.35,2.2,1); grow(pine('burnt','3a3230','4a3e3a'),N//2,F*.2,1.9,2)
if rid in('frostfall','mirrorlake'): grow(pine('snowfir','dfeaf4','5f8894'),N,F*(.75 if rid=='frostfall' else .6),1.9,1); grow(pine('fir','2c5a50','3a6b5c'),N//3,F*.3,1.8,2)
if rid=='sunscar': grow(rock('red','b0703c'),N//2,.10*open_,1.6,3,.6); grow(tree('palm','5f7a34','7a8f3e'),N//6,ss(8,5,D(44,14))*.25*open_,1.3,4)
if rid=='gloomcap': grow(shroom('cap','5a3c86','7ab8d8',.10),N,F*.24,1.8,1,.5); grow(shroom('cap2','9a4668','ff9ac0',.05),N//4,F*.2,2.8,2,.4); grow(shroom('cap3','c8b890','ffe0a0',.1),N//4,F*.4,1.2,3,.4)
if rid=='stormspire': grow(pine('fir','35544c','46695c'),N,F*.4,1.7,1)
if rid=='starfall': grow(rock('shard','6a6088'),N//2,.14*open_,1.5,3,.7)
if rid=='saltmere': grow(pine('fir','35604a','4a7a58'),N,F*.4,1.7,1); grow(tree('oak','3a5f34','557a40'),N//3,F*.35,1.5,2)
if rid=='amberwood': grow(tree('amb','b8641a','d8902a'),N,F,2.1,1); grow(tree('amb2','a03c1c','c85a24'),N//2,F*.6,2.1,2); grow(tree('amb3','a8701a','cc9226','5a3a20'),N//5,F*.5,3.4,3)
if rid=='veilmoor': grow(dead('dead','2c2a26'),N,F*.22,2.1,1); grow(tree('bog','44573e','586a4a'),N,F*.35,1.5,2)
if rid=='ironroot': grow(rock('ore','a85a3c'),N//2,.16*open_,1.5,3,.7); grow(dead('dead','3a2a22'),N//2,F*.12,1.7,4)
if rid=='gildedruin': grow(tree('oak','5a6a34','7a8440'),N,F*.3,1.6,1)
if rid=='highcloud': grow(pine('fir','2f5c3c','3f7048'),N,F*.4,1.7,1); grow(tree('blossom','d88aa0','ecb0bc'),N//3,F*.35,1.6,2); tea=tree('tea','3a6a2c','4a7c34'); st=(np.sin(H*9)>.2)*ss(16,10,D(36,46))*open_; grow(tea,N*2,st*.7,.55,3,.2)
if rid=='bonefields': grow(tree('bush','8a8a44','a09a50'),N,F*.22,1.0,1)
def village(x,y,homes,big,n=7,s=3.5,d=6.9):
    r=np.random.default_rng(seed); 
    if big: put(big[0],x,y-.8,big[1])
    for i in range(n):
        a=i/n*6.283+.45+r.uniform(-.2,.2); q=d+r.uniform(-.4,.7); X,Y=x+math.cos(a)*q*1.1,y+math.sin(a)*q*.78; j,ii=hat(X,Y)
        if rdist[j,ii]<1.6 or H[j,ii]<.05: continue
        put(homes[i%len(homes)],X,Y,s*r.uniform(.9,1.12),r.uniform(-.5,.5)+(3.14 if Y>y+1 else 0))
def crystals(x,y,r,col,es,n,h=2.4,sd=3):
    m=mat('cr'+col,col,.12,emit=col if es else None,es=es,spec=.8); q=np.random.default_rng(sd)
    for i in range(n):
        a=i*2.4; d=r*math.sqrt((i+.5)/n)*q.uniform(.8,1.1); X,Y=x+math.cos(a)*d,y+math.sin(a)*d*.75
        if np.hypot(X-x,Y-y)<2.6: continue
        hh=h*q.uniform(.5,1.3); prim('cone',m,(X,-Y*KY,at(X,Y)+hh*.4),rot=(q.uniform(-.35,.35),q.uniform(-.35,.35),a),radius1=hh*.2,radius2=0,depth=hh,vertices=6)
def ribs(x,y,n,step,R0,w,dx=1,dy=0,col='efe6cf',shape=None):
    m=mat('bone'+col,col)
    for i in range(n):
        s=(shape or (lambda t:1-.45*abs(t-.45)*2))(i/max(1,n-1)); X,Y=x+dx*step*i,y+dy*step*i
        bpy.ops.mesh.primitive_torus_add(location=(X,-Y*KY,at(X,Y)-.2),rotation=(math.pi/2,0,math.pi/2+math.atan2(-dy*KY,dx)),major_radius=R0*s,minor_radius=w*s,major_segments=36,minor_segments=8); bpy.context.object.data.materials.append(m)
def spires(x,y,r,col,n,h):
    m=mat('sp'+col,col)
    for i in range(n):
        a=i*2.4+.5; d=r*(.55+.45*((i*.618)%1)); X,Y=x+math.cos(a)*d,y+math.sin(a)*d*.75; j,ii=hat(X,Y)
        if rdist[j,ii]<1.5: continue
        hh=h*(.6+.7*((i*.37)%1)); rough_up(prim('cone',m,(X,-Y*KY,at(X,Y)+hh*.42),radius1=hh*.24,radius2=hh*.05,depth=hh,vertices=14),.0)
def box(m,x,y,z,sx,sy,sz,r=0): return prim('cube',m,(x,-y*KY,z),(sx,sy,sz),(0,0,r),size=1)
def steps(ax,ay,bx,by,n,col='9a938a',w=2.2):
    m=mat('st'+col,col); r=math.atan2(-(by-ay)*KY,bx-ax)
    for i in range(n): t=i/(n-1); X,Y=ax+(bx-ax)*t,ay+(by-ay)*t; box(m,X,Y,at(X,Y)+.18,abs(math.hypot(bx-ax,(by-ay)*KY))/n*.8,w,.35,r)
for q in late:
    if q[0]=='flowers': _,x,y,r,a,b=q; d=D(x,y); [grow(tree('fl'+c,c,c),int(2600*K),ss(r*1.2,r*.5,d)*.6*ss(1.1,1.6,rdist),.34,30+i,.3) for i,c in enumerate((a,b))]
    if q[0]=='reeds': grow(pine('reed','6f7a3a','848c48'),int(3000*K),ss(q[3]*1.1,q[3]*.6,D(q[1],q[2]))*.4*ss(1.1,1.7,rdist),.6,40)
    if q[0]=='crystals': crystals(q[1],q[2],q[3],q[4],q[5],q[6])
    if q[0]=='spires': spires(*q[1:])
    if q[0]=='steps': steps(*q[1:])
    if q[0]=='caps': [glb('env_rootheart',0,0,-400,1)]; grow(shroom('big','6a3a94','58c8d0',.35),int(500*K)+60,ss(q[3]*1.2,q[3]*.5,D(q[1],q[2]))*.35*ss(1.6,2.4,rdist),2.6,50,.4)
    if q[0]=='bigcap': o=shroom('mother','7a2448','ff7ab0',.25); scatter(o,[(q[1],-(q[2]-1.5)*KY,at(q[1],q[2]))],[8.5],np.array([.3]),'mother'); grow(o,int(400*K)+50,ss(12,6,D(q[1],q[2]))*ss(3,5,D(q[1],q[2]))*.3*ss(1.6,2.4,rdist),2.0,51,.5)
    if q[0]=='ice': m=mat('ice','cfe6f4',.08,spec=.7); prim('cylinder',m,(q[1],-q[2]*KY,.02),(q[3]*.86,q[4]*KY*.86,.02),vertices=48,radius=1,depth=1)
# bridges, wherever a road meets water
wd=mat('plank','7a5638'); wr=mat('rail2','5a3e28')
for q in RP:
    for (a,b),(c,d) in zip(q,q[1:]):
        L=math.hypot(c-a,(d-b)*KY); r=math.atan2(-(d-b)*KY,c-a)
        for t in np.arange(0,1,.42/max(L,.4)):
            x,y=a+(c-a)*t,b+(d-b)*t; j,i=hat(x,y)
            if H[j,i]<.03: box(wd,x,y,.36,.36,1.9,.12,r); [box(wr,x-math.sin(r)*w,y-math.cos(r)*w/KY,.72,.42,.10,.10,r) for w in(-.9,.9)]
H1=['aw_home_a','aw_home_b']
for k,m in P.items():
    x,y=pos[k]
    if m['kind']=='town':
        big={'town':('aw_castle',6),'charwick':('aw_blacksmith',4.4),'hearthstead':('aw_church',4.6),'saltgate':('aw_market',4.6),'lanternrest':('aw_tavern',4.6),'windbreak':('aw_windmill',4.4),'lastlight':('aw_tower_b',3),'brinemark':('aw_market',4.6),'sapwell':('aw_tavern',4.8),'bellhollow':('aw_church',5),'lampshaft':('aw_mine',5.4),'stiltwater':('aw_archeryrange',4.6),'tarnish':('aw_market',4.6),'mistcup':('aw_tavern',4.6),'ribcamp':('aw_market',4.2),'sunmere':('aw_market',5.6)}[k]
        village(x,y,H1+{'town':['aw_market','aw_windmill','aw_church'],'charwick':['aw_barracks'],'hearthstead':['aw_lumbermill'],'windbreak':['aw_tower_a'],'lastlight':['aw_tower_a'],'lampshaft':['aw_blacksmith']}.get(k,['aw_well']),big,9 if k=='town' else 7)
if rid=='marches':
    put('aw_castle',62,32.4,9); [put('aw_tower_a',62+a,34+b,2.6) for a,b in [(-8,-2),(8,-2),(-7,5),(7,5)]]; put('env_ashspire',84,21,5); [put('aw_tower_b',62+a,12,3.2) for a in(-3.2,3.2)]; put('aw_barracks',29,46,3.4)
if rid=='greenwood': put('aw_lumbermill',45,30.5,3.4); put('aw_watermill',58,29.5,3.4)
if rid=='frostfall': put('aw_tower_b',50,30,2.8); crystals(70,14,6,'7fa8ff',.6,9,3); put('aw_tower_a',26,43.5,2.4)
if rid=='sunscar': [put('env_asterhouse',68+a,22+b,3.8,a) for a,b in [(-5,-2),(0,-4),(5,-2),(-4,3),(4,3)]]; [put('env_courtpillar',86+math.cos(a)*4.4,12+math.sin(a)*3,2.2) for a in np.arange(0,6.2,.9)]; put('env_glasspillar',86,11,3.4); put('aw_well',38,31,2)
if rid=='gloomcap': put('env_rootheart',49,10.5,5)
if rid=='stormspire': put('env_tower',40,34.5,4.4); put('aw_tower_a',35,42,2.6); put('env_drownedarch',62,53,5); [put('aw_tower_b',12+a,27,2.2) for a in(-3,0,3)]
if rid=='starfall': put('env_zenithspire',60,27.5,6); put('env_wantaltar',60,9.5,4.6); crystals(84,30,8,'9a6bff',1.6,10,3); [put('env_stillstone',22+a,40+b,2.6) for a,b in[(-5,-3),(5,-3),(-4,5)]]
if rid=='saltmere':
    ribs(36,17,7,1.3,2.3,.16,col='5a4232'); ribs(66,17,5,1.1,1.7,.14,.8,.6,col='4c3a2e'); ribs(60,57,5,1.2,1.9,.14,.9,-.3,col='4c3a2e'); put('aw_tower_b',84,26,4.4); m=mat('lamp','fff0c0',emit='ffd27a',es=9); prim('uv_sphere',m,(84,-26*KY,at(84,26)+9.2),(.9,.9,.9)); put('aw_tower_b',92,11,3.4); prim('uv_sphere',m,(92,-11*KY,at(92,11)+7.3),(.8,.8,.8)); put('aw_tower_a',70,40,2.6); [box(mat('pier','6a4a34'),20+i*.0,41+i*.9,.35,3.2,.9,.14) for i in range(8)]
if rid=='amberwood':
    crystals(68,44,7,'ffa21f',.9,18,3.6); big=tree('heart','a8551a','d8902a','4a2e1c'); scatter(big,[(84,-26.5*KY,at(84,26.5))],[10.5],np.array([.4]),'heart'); m=mat('ring','c8873a'); m2=mat('ring2','7a4a22')
    for i,r in enumerate([4.6,3.6,2.6,1.6,.7]): prim('cylinder',m2 if i%2 else m,(92,-12*KY,at(92,12)+.3+i*.06),vertices=48,radius=r,depth=.5)
if rid=='veilmoor':
    st=mat('stone','8f958f')
    for i in range(11): a=i*.571; X,Y=52+math.cos(a)*4.8,24+math.sin(a)*3.2; box(st,X,Y,at(X,Y)+1.3,.9,.55,3+.8*((i*.37)%1),a)
    for a in(-1.2,1.2): box(st,52+a,23,at(52,23)+1.5,.7,.6,3.4)
    box(st,52,23,at(52,23)+3.4,3.6,.8,.55); g=mat('mound','4d6040'); prim('uv_sphere',g,(84,-26.5*KY,at(84,26.5)-.4),(6,5,3.4),segments=40,ring_count=20); [box(st,84+a,30.2,at(84,30)+.9,.6,.8,2.2) for a in(-1.1,1.1)]; box(st,84,30.2,at(84,30)+2.1,3.1,.9,.5); box(mat('dark','080a0c'),84,30.1,at(84,30)+.8,1.6,.5,1.9); crystals(92,12,4,'7fe0c0',1.2,6,2)
if rid=='ironroot':
    put('aw_mine',52,22,5.6); put('aw_mine',38,43,4.6); r=mat('rail','6a4a34'); 
    for q in RP[:3]:
        for (a,b),(c,d) in zip(q[::1],q[1::1]): [box(r,a+(c-a)*t,b+(d-b)*t,at(a+(c-a)*t,b+(d-b)*t)+.05,.22,1.5,.12,math.atan2(-(d-b)*KY,c-a)) for t in(0,.33,.66)]
    crystals(68,44,7,'58d8ff',1.6,16,2.6); rough_up(prim('ico_sphere',mat('black','0c0a12',.25,spec=.8),(84,-27*KY,at(84,27)+2),(3.2,3,3.4),subdivisions=5),.35,.5); crystals(92,12,4.5,'ff5ac8',1.4,9,2.4)
if rid=='mirrorlake':
    p=mat('stilt','7a5638'); [box(p,16+a,34+b,.5,1.6,1.2,.2) for a in range(-7,9,2) for b in(6.4,)]; w=mat('heron','f4f6f8')
    for i in range(14): a=i*2.4; d=1.5+i*.32; X,Y=68+math.cos(a)*d,44+math.sin(a)*d*.75; prim('cone',w,(X,-Y*KY,at(X,Y)+.7),radius1=.28,radius2=.03,depth=1.5,vertices=7)
    m=mat('mirror','e4f4ff',.03,emit='8fd0ff',es=.35,spec=1); prim('cylinder',m,(84,-28*KY,.06),vertices=64,radius=5,depth=.05); prim('torus',mat('mring','c8d8e8'),(84,-28*KY,.1),major_radius=5.1,minor_radius=.28,major_segments=64); crystals(92,12,4,'8fd0ff',1.2,8,3); put('env_drownedarch',52,23,4)
if rid=='gildedruin':
    au=mat('gold','e0a83c',.25,spec=.8)
    for x,y,r in [(68,42,3.4),(84,25.5,4),(92,10.5,2.6)]: prim('cylinder',mat('marble','d8ceb4'),(x,-y*KY,at(x,y)+1.1),vertices=28,radius=r,depth=2.4); prim('uv_sphere',au,(x,-y*KY,at(x,y)+2.3),(r*.96,r*.96,r*.9),segments=40,ring_count=20); prim('cone',au,(x,-y*KY,at(x,y)+2.3+r*1.05),radius1=.28,radius2=0,depth=1.6)
    for cx,cy,n,r in [(68,44,8,6),(84,28,8,6.6),(52,24,8,5)]: [put('env_courtpillar',cx+math.cos(a)*r,cy+math.sin(a)*r*.7,1.9) for a in np.arange(0,6.2,6.283/n)]
    put('env_drownedarch',52,22.5,5.4); grow(prim('cylinder',au,(0,0,-500),radius=.35,depth=.12) if 0 else rock('coin','e0a83c'),int(1500*K),ss(9,4,D(36,46))*.35*ss(1.1,1.6,rdist),.55,60)
if rid=='highcloud':
    steps(50,33,53,17,17,w=3); [put('env_skygate',84,26.5,4.6)]; [box(mat('torii','b83a2c'),52+a,20,at(52,20)+1.8,.4,.4,3.8) for a in(-2.2,2.2)]; box(mat('torii2','b83a2c'),52,20,at(52,20)+3.8,6,.55,.45); box(mat('torii3','b83a2c'),52,20,at(52,20)+3,5,.35,.3); steps(88,18,92,11,8,w=2.4)
    for i,c in enumerate(['e05a3a','f0c04a','5ab0d8','e87aa0','7ac070']): prim('cone',mat('kite'+c,c),(62+i*3.2,-(36+((i*7)%5)*1.2)*KY,at(66,42)+5+((i*3)%4)),(1,.15,1.3),(.3,.2,.5*i),radius1=1,radius2=0,depth=1.4,vertices=4)
if rid=='bonefields':
    ribs(13,28,3,2.6,5.2,.42,1,.1); ribs(30,42,6,1.7,2.6,.22,1,.35); m=mat('bone','efe6cf'); 
    for i in range(12): X,Y=43+i*1.7,29-i*.95+math.sin(i*.5)*.8; s=1.25-.05*abs(i-5); prim('ico_sphere',m,(X,-Y*KY,at(X,Y)+.6),(s*.75,s,s*.8),subdivisions=3); prim('cone',m,(X,-Y*KY,at(X,Y)+1.7*s),radius1=.34*s,radius2=.05,depth=1.9*s,vertices=7)
    sk=rough_up(prim('uv_sphere',m,(68,-41*KY,at(68,41)+1.6),(5.2,4.6,4.4),segments=48,ring_count=24),.05); bl=mat('eye','0c0906'); [prim('uv_sphere',bl,(68+a,-(43.2)*KY,at(68,41)+2.9),(1.65,1.3,1.75)) for a in(-2.05,2.05)]; [prim('uv_sphere',m,(68+a,-(43.6)*KY,at(68,41)+1.3),(1.5,1.2,.9)) for a in(-2.6,2.6)]; prim('cone',bl,(68,-44*KY,at(68,41)+1.1),radius1=.6,radius2=.1,depth=1.3,vertices=3); [box(m,68+a*.8,45.2,at(68,45)+.35,.6,.6,1.3) for a in range(-3,4)]; glow; ribs(88,14,4,2,3.2,.3,1,-.25)
if rid in('deep','caelum','lacuna'): exec(open('/tmp/work/atlas/beyond_p.py').read())
json.dump({k:[x,round(y-at(x,y)*math.cos(EL),2)] for k,(x,y) in pos.items()},open(f'/tmp/work/atlas/at_{rid}.json','w'))
render(f'/tmp/work/atlas/r_{rid}_{Q}.png',1200 if DR else 1800,744 if DR else 1116,16 if DR else 18,**({'deep':dict(sun=(2.3,'b8c4ff'),sunrot=(38,0,-60),sky=('6a7cc0',.75),exposure=.22),'caelum':dict(sun=(3.4,'ffe2b0'),sunrot=(52,0,-40),sky=('9ec0f4',.8),exposure=-.15)}.get(rid,{})))
