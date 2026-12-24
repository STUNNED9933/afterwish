import sys; sys.path.insert(0,'/tmp/work/atlas'); from lib import *
Q=sys.argv[-1]; DRAFT=Q=='draft'
R={ # name:(x,y,radius,height,base,alt)
'greenwood':(23,44,8.5,.5,'4a7030','6f8a3c'),'marches':(36,37,7,.8,'4a3f3a','6e5344'),'frostfall':(46,26,8,2.0,'dfe9f3','b4c8dc'),'sunscar':(59,35,8,.6,'dcae66','c48a48'),
'gloomcap':(71,45,7,.6,'3f3550','55406a'),'stormspire':(75,27,7,1.6,'6d7a86','8b949c'),'starfall':(60,14,7,2.2,'55506c','7a7494'),
'saltmere':(9,33,6.5,.7,'7d9468','a9b08a'),'amberwood':(17,18,8,.7,'a86a2a','c98a34'),'veilmoor':(40,51.5,8,.25,'4a5a48','5d6c50'),'ironroot':(89,38,7,1.3,'96513a','b4704a'),
'mirrorlake':(33,11,7.5,.9,'d5e2ee','a9c2da'),'gildedruin':(83,51.5,7,.4,'b9a57c','d6c69c'),'highcloud':(90,16,7.5,1.8,'557f48','86a058'),'bonefields':(59,52,7.5,.45,'b8a868','cfc088')}
names=list(R); nx=700 if DRAFT else 1300; ny=int(nx*70/108*KY); u=np.linspace(-4,104,nx); v=np.linspace(-4,66,ny); U,V=np.meshgrid(u,v)
wx=U+(fbm(U*.16,V*.16,1,5)-.5)*9; wy=V+(fbm(U*.16,V*.16,40,5)-.5)*9
D=np.stack([np.hypot(wx-R[n][0],(wy-R[n][1])*1.05)/R[n][2] for n in names])
W=np.exp(-(D**2)*5.5)+1e-9; WN=W/W.sum(0)
sd=-np.log((np.exp(-D*4.2)).sum(0))/4.2           # smooth distance to the nearest country
coast=1.3-sd+(fbm(U*.35,V*.35,9,5)-.5)*.42
# straits: the sea reaches in between the outer countries
def seg(ax,ay,bx,by): t=np.clip(((U-ax)*(bx-ax)+(V-ay)*(by-ay))/((bx-ax)**2+(by-ay)**2),0,1); return np.hypot(U-(ax+t*(bx-ax)),V-(ay+t*(by-ay)))
jag=(fbm(U*.4,V*.4,14,5)-.5)*2.6
for a,b,r in [('frostfall','starfall',4.2),('starfall','stormspire',3.8),('stormspire','gloomcap',4),('stormspire','sunscar',3.5),('ironroot','highcloud',3),('marches','frostfall',4),('veilmoor','marches',3.4),('saltmere','amberwood',3),('saltmere','greenwood',3),('mirrorlake','frostfall',3),('gloomcap','ironroot',2.6)]: coast=np.maximum(coast,(r-seg(*R[a][:2],*R[b][:2])+jag)*.16)
coast=np.maximum(coast,(3.1-np.hypot(U-47,(V-9.5)*1.1)+jag*.6)*.2)   # Lacuna's own ground
coast=np.minimum(coast,(np.minimum(np.minimum(U-1.5,98.5-U),np.minimum(V-3,58.6-V))+jag*.8)*.3)
land=ss(-.03,.16,coast)
w=dict(zip(names,WN)); own=D.argmin(0)
hb=sum(w[n]*R[n][3] for n in names)
n1=fbm(U*.5,V*.5,60,6); r1=ridge(U*.22,V*.22,70,6); r2=ridge(U*.42,V*.42,80,6)
def near(n,a,b): d=np.hypot(U-R[n][0],V-R[n][1]); return ss(b,a,d)
flat=1-.86*sum(near(n,1.6,4.2) for n in names).clip(0,1)   # each place stands on level ground
H=hb*.55+n1*.9-.2
H+=flat*(w['frostfall']*(r1**1.5*5.5)+w['mirrorlake']*r1**2*3.4+w['starfall']*r1**1.3*4.6+w['stormspire']*r1**1.6*5.2+w['highcloud']*r1**1.6*3.6+w['ironroot']*r2*2.2+w['marches']*r2*1.5+w['saltmere']*r2*.8+w['amberwood']*r1*1.2+w['gloomcap']*r2*1.0)
# the mountain's spine from the pass up to the crater and across to the spires
def seg(ax,ay,bx,by): t=np.clip(((U-ax)*(bx-ax)+(V-ay)*(by-ay))/((bx-ax)**2+(by-ay)**2),0,1); return np.hypot(U-(ax+t*(bx-ax)),V-(ay+t*(by-ay)))
sp=np.minimum(np.minimum(seg(47,19,55,9),seg(65,17,73,20)),np.minimum(seg(52,20,62,22),seg(40,18,44,16))); H+=flat*ss(6.5,0,sp)*(1.2+r1**1.4*5.2)
dn=flat*w['sunscar']; H+=dn*(.75*np.abs(np.sin((U*.7+V*1.2+fbm(U*.25,V*.25,33,3)*9)))**1.4)
st=w['highcloud']*ss(.25,.6,w['highcloud']); H=H*(1-st*.8)+st*.8*(np.floor(H*2.2)/2.2+.25*ss(.6,1,(H*2.2)%1))
me=w['ironroot']*ss(.3,.6,w['ironroot']); H=H*(1-me*.7)+me*.7*(np.floor(H*1.3)/1.3+.6*ss(.72,.95,(H*1.3)%1))
# the crater
d=np.hypot(U-60,(V-14)*1.1)+ (fbm(U*.9,V*.9,5,3)-.5)*.8; H=np.where(d<6,H*ss(2.5,6,d)+(1-ss(2.5,6,d))*(1.2+ss(1.2,3.1,d)*2.1*ss(5.2,3.2,d)),H)
def pool(x,y,rx,ry,dep=.8,s=3): 
    global H; q=np.hypot((U-x)/rx,(V-y)/ry)+(fbm(U*.8,V*.8,s,3)-.5)*.5; k=ss(1,.7,q); H=H*(1-k)+k*(-dep); return k
SEA=0.0
H=H*land+(1-land)*(-1.6)+ (land-1)*.6*n1; H=np.where(land>.02,np.maximum(H,(land-.35)*.5) ,H)
fr=pool(33.5,13.2,3.6,1.7); pool(27.5,50.5,1.5,.8,.5,4)
for i,(x,y) in enumerate([(37,54.5),(43,55),(45,50.5),(36,49.5),(40.5,56.3)]): pool(x,y,1.5,.8,.35,20+i)
pool(82,55.3,3,1.3,.5,31); pool(63,56,1.4,.6,.4,32)
# rivers down from the snow to the sea
def river(P,wd=.32):
    global H; k=np.zeros_like(H)
    for (a,b),(c,e) in zip(P,P[1:]): k=np.maximum(k,ss(wd,wd*.35,seg2(a,b,c,e)))
    H=H*(1-k)+k*np.minimum(H,-.12); return k
UU=U+(fbm(U*.6,V*.6,90,3)-.5)*2.4; VV=V+(fbm(U*.6,V*.6,95,3)-.5)*2.4
def seg2(ax,ay,bx,by): t=np.clip(((UU-ax)*(bx-ax)+(VV-ay)*(by-ay))/((bx-ax)**2+(by-ay)**2),0,1); return np.hypot(UU-(ax+t*(bx-ax)),VV-(ay+t*(by-ay)))
rv=river([(40,26),(33,29),(28,34),(28.5,41),(27,48),(29,57)]); rv=np.maximum(rv,river([(63,24),(66,31),(65,40),(66,49),(70,60)]))
gy,gx=np.gradient(H,v*KY,u); slope=np.hypot(gx,gy)
# --- colour
g=n1[...,None]; C=0
for i,n in enumerate(names): C=C+WN[i][...,None]*(lin(R[n][4])*(1-ss(.42,.62,g))+lin(R[n][5])*ss(.42,.62,g))
C=C*(.8+.4*fbm(U*2.2,V*2.2,11,4)[...,None])
rockc=lin('6d645c')*(.7+.6*r2[...,None]); k=ss(.9,2.0,slope)[...,None]; tint=(w['ironroot']*1.2+w['sunscar']).clip(0,1)[...,None]; rk=rockc*(1-tint)+lin('8a4a30')*tint*(.8+.4*g); C=C*(1-k*.85)+rk*k*.85
snow=(ss(2.6,3.8,H+n1)*(w['frostfall']+w['starfall']+w['stormspire']*.8+w['mirrorlake']+.6*w['highcloud']*0).clip(0,1)*ss(2.6,1.3,slope))[...,None]; C=C*(1-snow)+lin('eef4fb')*snow
sand=(ss(.22,.05,H)*land*(1-w['frostfall']-w['mirrorlake']).clip(0,1))[...,None]; C=C*(1-sand)+lin('cdb584')*sand
fi=(ss(1.1,1.5,w['highcloud']*2.4)*(.5+.5*np.sin(H*14)))[...,None]*.25; C=C*(1-fi)+lin('c6d27a')*fi
bed=ss(0,-.5,H)[...,None]; C=C*(1-bed)+lin('2f6f74')*bed
# --- light of its own
E=np.zeros_like(C); cr=ridge(U*.9,V*.9,123,3); k=(ss(.86,.97,cr)*w['marches']*ss(.45,.8,w['marches'])*flat)[...,None]; E+=k*lin('ff5a1a')*5; C*=1-k*.6
k=(ss(2.4,.2,d))[...,None]; E+=k*lin('9a6bff')*2.4+ss(1.1,.1,d)[...,None]*lin('e8dcff')*5; C=C*(1-k*.7)
# a rift: Lacuna
rl=np.abs((U-47)+.35*(V-9)+ (fbm(U*1.3,V*1.3,55,3)-.5)*1.4); 
# the Deep, by Haven
dp=np.hypot(U-17.5,(V-50.5)*1.2)+(fbm(U*1.5,V*1.5,66,3)-.5)*.5
k=ss(.75,.1,rl)*ss(4.2,2.2,np.hypot(U-47,V-9)); H=H*(1-k)+k*(H*.2-.1); C=C*(1-k[...,None]*.7); E+=(k**2)[...,None]*lin('7ad8ff')*3.2+(ss(.2,.02,rl)*ss(3.6,2,np.hypot(U-47,V-9)))[...,None]*lin('f4fcff')*5
k=ss(1.5,.5,dp); H=H*(1-k)+k*(.06); C=C*(1-k[...,None]*.85); E+=(ss(1.15,.1,dp)**2)[...,None]*lin('ff4a2a')*3; H=np.where((dp>1.2)&(dp<2),H+.35*ss(2,1.6,dp)*ss(1.2,1.5,dp),H)
# --- roads: pale tracks along the mountain road
road=[('greenwood','marches'),('marches','frostfall'),('frostfall','sunscar'),('sunscar','gloomcap'),('gloomcap','stormspire'),('stormspire','starfall')]
far=[('saltmere','greenwood'),('saltmere','amberwood'),('amberwood','mirrorlake'),('greenwood','veilmoor'),('veilmoor','bonefields'),('bonefields','gildedruin'),('gildedruin','ironroot'),('ironroot','highcloud')]
def track(a,b,wd,bend,i): 
    ax,ay=R[a][:2]; bx,by=R[b][:2]; mx,my=(ax+bx)/2-(by-ay)*bend,(ay+by)/2+(bx-ax)*bend; P=[((1-t)**2*ax+2*t*(1-t)*mx+t*t*bx,(1-t)**2*ay+2*t*(1-t)*my+t*t*by) for t in np.linspace(0,1,14)]
    r=np.full(U.shape,99.)
    for (p,q),(s,t) in zip(P,P[1:]):
        r=np.minimum(r,np.hypot(*(lambda k:(U+(n1-.5)*1.2-(p+k*(s-p)),V-(q+k*(t-q))))(np.clip(((U-p)*(s-p)+(V-q)*(t-q))/((s-p)**2+(t-q)**2),0,1))))
    return ss(wd,wd*.45,r)
rd=np.zeros_like(H)
for i,(a,b) in enumerate(road): rd=np.maximum(rd,track(a,b,.36,.12 if i%2 else -.12,i))
for i,(a,b) in enumerate(far): rd=np.maximum(rd,.8*track(a,b,.24,.1 if i%2 else -.1,i))
rd*=ss(.0,.1,H); k=rd[...,None]; H=H; C=C*(1-k*.85)+lin('ecd9a8')*k*.85
reset(); terrain(U,V,H*1.0,C,E); water(SEA,'123f63','3f9aa6',U,V,H)
# --- what grows
rng=np.random.default_rng(4)
def hat(x,y): i=np.clip(((x+4)/108*(nx-1)).round().astype(int),0,nx-1); j=np.clip(((y+4)/70*(ny-1)).round().astype(int),0,ny-1); return j,i
def grow(proto,N,mask,s,seed,sz=.35):
    r=np.random.default_rng(seed); x=r.uniform(-2,102,N); y=r.uniform(-2,64,N); j,i=hat(x,y); ok=(r.uniform(0,1,N)<mask[j,i])&(H[j,i]>.12)&(rd[j,i]<.15); x,y,j,i=x[ok],y[ok],j[ok],i[ok]; scatter(proto,np.stack([x,-y*KY,H[j,i]-.03],-1),s*r.uniform(1-sz,1+sz,len(x)),r.uniform(0,6.3,len(x)),proto.name+str(seed))
near2=lambda x,y,r:ss(r+.6,r,np.hypot(U-x,V-y))
cl=ss(.44,.58,fbm(U*.45,V*.45,200,4)); gentle=ss(1.7,.9,slope); place=(1-sum(near(n,1.9,3.2) for n in names)-near2(17.5,50.5,2)-near2(47,9,1.6)).clip(0,1); K=(.25 if DRAFT else 1)
f=lambda n,a=.3,b=.6: ss(a,b,w[n])
T=tree('oak','2c5522','45702a'); T2=tree('amb','c9751c','e0a02c'); T3=pine('fir','2c5a3c','3a6b46'); T4=pine('snowfir','dfeaf4','6f94a0'); T5=dead('dead','2a211d'); T6=shroom('cap','5a3c86','7ab8d8',.10); T7=shroom('cap2','9a4668','ff9ac0',.05); T8=rock('rk','8d867d'); T9=rock('rk2','b07a4c'); T10=tree('bog','4d6046','64735a')
n=int(26000*K)*2
grow(T,n,(cl*.9+.06)*f('greenwood')*gentle*place,.62,1); grow(T2,n,(cl*.9+.2).clip(0,1)*f('amberwood')*gentle*place,.8,2); grow(T3,n,cl*.7*(f('marches',.2,.5)*0+f('highcloud')*.8+f('saltmere')*.5+f('stormspire')*.4+f('greenwood',.1,.4)*.35)*gentle*place,.55,3); grow(T4,n,(cl*.8+.05)*(f('frostfall')+f('mirrorlake'))*gentle*place,.62,4); grow(T5,int(n*.4),(.35*f('marches')+.12*f('veilmoor')+.05*f('bonefields'))*place,.75,5)
grow(T6,int(n*.6),(cl*.6+.1)*f('gloomcap')*place,.75,6); grow(T7,int(n*.25),(cl*.5+.05)*f('gloomcap')*place,1.05,7); grow(T8,int(n*.3),.16*(f('stormspire')+f('starfall')+f('saltmere')+f('veilmoor')*.7)*place,.55,8,.6); grow(T9,int(n*.3),.14*(f('sunscar')+f('ironroot')*1.6+f('bonefields')*.4)*place,.6,9,.6); grow(T10,n,(cl*.45)*f('veilmoor')*place,.55,10)
# --- what was built there: a landmark for each, from the game's own models
def at(x,y): j,i=hat(np.array([x]),np.array([y])); return max(0.05,float(H[j[0],i[0]]))
ROOF={'greenwood':'b8442c','marches':'6a4038','frostfall':'3d6ea6','sunscar':'2b8f92','gloomcap':'7a4aa8','stormspire':'3f5a78','starfall':'5a4a9a','saltmere':'c65a34','amberwood':'7a2f22','veilmoor':'4f6a4a','ironroot':'4a4650','mirrorlake':'2f7fb0','gildedruin':'d8a63a','highcloud':'b03a3a','bonefields':'b5652f'}
def put(name,x,y,size,rot=0,dz=0):
    n=min(names,key=lambda n:math.hypot(x-R[n][0],y-R[n][1])); return glb(name,x,-y*KY,at(x,y)+dz-.04,size,rot,roof=ROOF[n] if name.startswith('aw_') else None)
def village(x,y,k,seed,big=None,n=6):
    r=np.random.default_rng(seed)
    if big: put(big[0],x,y-.5,big[1],big[2] if len(big)>2 else 0)
    for i in range(n): a=i/n*6.283+r.uniform(-.3,.3); d=2.15+r.uniform(-.15,.4); put(k[i%len(k)],x+math.cos(a)*d*1.15,y+math.sin(a)*d*.85,r.uniform(1.15,1.4),r.uniform(-.5,.5)+(3.14 if i%2 else 0))
homes=['aw_home_a','aw_home_b']
village(23,44,homes+['aw_market'],1,('aw_castle',2.6),8); put('aw_windmill',26.6,41.6,1.2); put('aw_church',20,42.2,1.3)
village(36,37,['aw_barracks','aw_tower_a','aw_blacksmith'],2,('env_ashspire',2.4),5)
village(46,26,homes+['aw_lumbermill'],3,('aw_church',1.8),5); village(59,35,['aw_market','aw_home_a','aw_well'],4,('aw_tower_b',1.5),5); village(71,45,['aw_home_b','aw_tavern'],5,('env_rootheart',2.6),4)
village(75,27,['aw_home_a','aw_watermill'],6,('env_tower',1.6),4); put('env_zenithspire',60,14,1.6)
village(9,33,homes,7,('aw_tower_a',1.6),5); village(17,18,homes,8,('aw_tavern',1.7),5); village(40,51.5,['aw_home_b'],9,None,3); village(89,38,['aw_home_a','aw_blacksmith'],10,('aw_mine',2.3),4); village(33,10,homes,11,('aw_archeryrange',1.6),4)
put('env_drownedarch',83,51.5,2.6); village(83,51.5,['env_courtpillar','env_courtpillar','aw_home_a'],12,None,6); village(90,16,homes,13,('aw_church',1.7),5); village(59,52,['aw_market'],14,None,4)
st8=mat('stone','8f958f')
for i in range(9): a=i*.7; x,y=40+math.cos(a)*1.1,50.1+math.sin(a)*.7; prim('cube',st8,(x,-y*KY,at(x,y)+.35),(.1,.07,.42),(0,0,a),size=2)
bone=mat('bone','efe6cf')
for i in range(7):
    s=1-.5*abs(i-2.5)/4; x=56.6+i*.85
    for sg in (-1,1): bpy.ops.mesh.primitive_torus_add(location=(x,-(52.2)*KY,at(x,52)-.1),rotation=(math.pi/2,0,math.pi/2),major_radius=1.5*s,minor_radius=.12*s,major_segments=28,minor_segments=8); bpy.context.object.data.materials.append(bone)
gold=mat('gold','e0a83c',.25,spec=.8)
prim('uv_sphere',gold,(83,-50*KY,at(83,50)+.5),(.9,.9,.8),segments=28,ring_count=14)
cry=mat('cry','b79bff',.15,emit='9a6bff',es=2.2)
for i in range(6): a=i*1.05; prim('cone',cry,(60+math.cos(a)*2.4,-(14+math.sin(a)*1.4)*KY,at(60+math.cos(a)*2.4,14+math.sin(a)*1.4)+.3),(1,1,1),(.3*math.sin(a),.3*math.cos(a),0),radius1=.22,radius2=0,depth=1.2,vertices=6)
# Caelum: islands in the air, east of the crater
def isle(x,y,z,s,seed):
    o=prim('ico_sphere',mat('isr'+str(seed),'7c7468'),(0,0,0),(1,1,1),subdivisions=5); c=np.empty(len(o.data.vertices)*3); o.data.vertices.foreach_get('co',c); c=c.reshape(-1,3); a=1+.35*(fbm(c[:,0]*2+seed,c[:,1]*2+c[:,2],seed,4)*2-1); top=c[:,2]>0; c[:,0]*=a; c[:,1]*=a; c[:,2]=np.where(top,c[:,2]*.16,c[:,2]*(1.25+.8*fbm(c[:,0]*3,c[:,1]*3,seed+3,3))*(1-.25*np.hypot(c[:,0],c[:,1]))); o.data.vertices.foreach_set('co',(c*s).ravel()); o.location=(x,-y*KY,z); 
    g=prim('uv_sphere',mat('isg'+str(seed),'8fb868'),(x,-y*KY,z+.05*s),(.93*s,.93*s,.2*s),segments=30,ring_count=10); return z+.2*s
z=isle(76,14,6,1.9,3); glb('env_skygate',76,-14*KY,z,1.7); isle(79.4,12.6,6.8,.8,8); isle(73.2,12.2,6.4,.7,12); isle(78,16.8,5.2,.6,15)
if not DRAFT or 1: json.dump({n:[R[n][0],round(R[n][1]-at(R[n][0],R[n][1])*math.cos(EL),2)] for n in names},open('/tmp/work/atlas/world_at.json','w'))
render('/tmp/work/atlas/world_%s.png'%Q,1200 if DRAFT else 2560,744 if DRAFT else 1587,16 if DRAFT else 56)
