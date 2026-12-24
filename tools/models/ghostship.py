# (2.44.0) The Ghost Captain's ship (render/ghostship.js): a small two-masted ship, 10 m, bow at +x. python3 ghostship.py <out dir>
import bpy,bmesh,math,sys,os
import numpy as np
from mathutils import Vector,noise
import cv2
out=sys.argv[1]; os.makedirs(out,exist_ok=True); C=64
COL={'hull':((168,206,204),(58,92,98)),'band':((214,190,130),(140,112,66)),'dark':((62,92,98),(24,42,50)),'deck':((186,206,196),(124,150,146)),'mast':((150,176,170),(84,110,110)),'sail':((242,252,248),(150,196,194)),'rope':((170,190,180),(110,134,130)),'gun':((70,86,96),(26,34,42)),'lamp':((255,252,214),(255,206,110))}
K=list(COL); W=C*len(K); sh=np.zeros((C,W,3),np.uint8)
for i,k in enumerate(K):
    g=np.linspace(0,1,C)[:,None,None]; a,b=[np.array(c[::-1],float) for c in COL[k]]; sh[:,i*C:(i+1)*C]=np.clip(a+(b-a)*g+np.random.default_rng(i).normal(0,4,(C,C,1)),0,255)
cv2.imwrite(out+'/r.webp',sh,[cv2.IMWRITE_WEBP_QUALITY,92]); cv2.imwrite(out+'/r.png',sh)
def new():
    bpy.ops.wm.read_factory_settings(use_empty=True); m=bpy.data.materials.new('rabbit'); m.use_nodes=True; n=m.node_tree; t=n.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(out+'/r.png'); n.links.new(t.outputs[0],n.nodes['Principled BSDF'].inputs['Base Color']); n.nodes['Principled BSDF'].inputs['Roughness'].default_value=.85; return m
class B:
    def __init__(s,m): s.m=m; s.bm=bmesh.new(); s.uv=s.bm.loops.layers.uv.new('UVMap')
    def add(s,vs,fs,col,zr=None,flat=False):
        i=K.index(col); lo=min(v[2] for v in vs); hi=max(v[2] for v in vs); lo,hi=zr or (lo,hi); V=[s.bm.verts.new(v) for v in vs]
        for f in fs:
            try: F=s.bm.faces.new([V[q] for q in f])
            except ValueError: continue
            F.smooth=not flat
            for l in F.loops: l[s.uv].uv=((i+.5)/len(K),.06+.88*max(0,min(1,(l.vert.co.z-lo)/max(1e-6,hi-lo))))
    def ball(s,c,r,col,n=14,m=9,rough=0,cut=None,zr=None,rot=None):
        vs=[];fs=[]; c=Vector(c)
        for i in range(m+1):
            ph=math.pi*i/m
            for j in range(n):
                th=2*math.pi*j/n; d=Vector((math.sin(ph)*math.cos(th),math.sin(ph)*math.sin(th),math.cos(ph))); p=Vector((d.x*r[0],d.y*r[1],d.z*r[2]))
                if rough: p+=d*noise.noise(Vector((c+p)*9))*rough
                if rot: p=rot@p
                p+=c
                if cut is not None: p.z=max(cut,p.z)
                vs.append(p)
        for i in range(m):
            for j in range(n): fs.append([i*n+j,(i+1)*n+j,(i+1)*n+(j+1)%n,i*n+(j+1)%n])
        s.add(vs,fs,col,zr)
    def tube(s,pts,r,col,n=6,flat=False):
        vs=[];fs=[]
        for i,p in enumerate(pts):
            p=Vector(p); d=(Vector(pts[min(i+1,len(pts)-1)])-Vector(pts[max(i-1,0)])).normalized(); u=d.cross(Vector((.3,.5,.8))).normalized(); v=d.cross(u); q=r[i] if isinstance(r,(list,tuple)) else r
            for j in range(n): a=2*math.pi*j/n; vs.append(p+u*math.cos(a)*q+v*math.sin(a)*q)
        for i in range(len(pts)-1):
            for j in range(n): fs.append([i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j])
        fs.append(list(range(n))); fs.append([(len(pts)-1)*n+j for j in range(n)]); s.add(vs,fs,col,flat=flat)
    def save(s,name):
        bmesh.ops.remove_doubles(s.bm,verts=s.bm.verts,dist=1e-5); bmesh.ops.recalc_face_normals(s.bm,faces=s.bm.faces); me=bpy.data.meshes.new(name); s.bm.to_mesh(me); me.materials.append(s.m); o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o)
        bpy.ops.export_scene.gltf(filepath=f'{out}/{name}.glb',export_format='GLB',export_yup=True); print(name,len(me.polygons))

import random
random.seed(4)
# the hull: ribs along its length; each a curve from the keel up to the rail
def rib(t):  # t: 0 stern .. 1 bow -> x, half breadth, keel z, rail z
    x=-4.6+9.2*t
    b=1.45*(math.sin(math.pi*min(1,(t*.86+.20)))**.55 if t<.93 else math.sin(math.pi*(.93*.86+.20))**.55*(1-(t-.93)/.07*.62))
    keel=.0+.55*max(0,(t-.72)/.28)**2.2*2.2+.35*max(0,(.14-t)/.14)**1.6
    rail=2.0+1.15*max(0,(.34-t)/.34)**.9+.75*max(0,(t-.70)/.30)**1.5
    return x,b,keel,rail
def side(t,u,out=0): # u: 0 keel .. 1 rail
    x,b,k,r=rib(t); y=b*(math.sin(min(1,u*1.55)*math.pi/2)**.72)*(1-.13*max(0,(u-.62)/.38)**1.3); return x+1.1*max(0,(t-.72)/.28)**2*(u-.55),(y+out),k+(r-k)*u
def hull(b):
    N,M=44,13
    for sg in (1,-1):
        for band,(u0,u1),o in (('hull',(0,.70),0),('dark',(.70,.80),.012),('hull',(.80,1),0)):
            vs=[];fs=[];m=max(3,int(M*(u1-u0))+1)
            for i in range(N+1):
                for j in range(m+1):
                    u=u0+(u1-u0)*j/m; pl=.018*(1 if int(u*15)%2 else 0); x,y,z=side(i/N,u,o+pl if u>.1 else 0); vs.append((x,sg*y,z))
            for i in range(N):
                for j in range(m): fs.append([i*(m+1)+j,(i+1)*(m+1)+j,(i+1)*(m+1)+j+1,i*(m+1)+j+1])
            b.add(vs,fs,band,zr=(0,3.0))
        for u,r in ((.70,.05),(.80,.05),(1.0,.075),(.45,.04)): b.tube([ (side(i/30,u)[0],sg*(side(i/30,u)[1]+.03),side(i/30,u)[2]) for i in range(31)],r,'band',6)
        for k in range(6): # the guns, three to each side fire: ports and barrels
            t=.26+.092*k; x,y,z=side(t,.75); b.tube([(x,sg*(y-.05),z),(x,sg*(y+.30),z+.02)],[.085,.07],'gun',8); b.ball((x,sg*(y+.30),z+.02),(.09,.05,.09),'gun',8,6)
    # transom and stem
    x,bb,k,r=rib(0); P=[(x,sg*side(0,u)[1],side(0,u)[2]) for sg in (1,) for u in [i/10 for i in range(11)]]; Q=[(p[0],-p[1],p[2]) for p in P]; b.add(P+Q,[[i,i+1,11+i+1,11+i] for i in range(10)],'hull',zr=(0,3.2))
    for z in (2.15,2.75): 
        for y in (-.62,0,.62): b.ball((x-.03,y,z),(.05,.19,.17),'lamp',8,6)
        b.tube([(x-.05,-1.15,z-.27),(x-.05,1.15,z-.27)],.05,'band')
    x,bb,k,r=rib(1); P=[(x,side(1,u)[1],side(1,u)[2]) for u in [i/10 for i in range(11)]]; Q=[(p[0],-p[1],p[2]) for p in P]; b.add(P+Q,[[i,i+1,11+i+1,11+i] for i in range(10)],'hull',zr=(0,3.2))
    b.tube([(side(1,u)[0]+.04,0,side(1,u)[2]) for u in [i/8 for i in range(9)]]+[(5.45,0,side(1,1)[2]+.28),(5.62,0,side(1,1)[2]+.30)],[.06]+[.11]*8+[.12,.05],'band',8)
    # decks: main, the raised stern and the forecastle
    def deck(t0,t1,u,dz=0):
        vs=[];fs=[];n=14
        for i in range(n+1):
            t=t0+(t1-t0)*i/n; x,y,z=side(t,u); vs+= [(x,-y+.05,z+dz),(x,y-.05,z+dz)]
        for i in range(n): fs.append([2*i,2*i+1,2*i+3,2*i+2])
        b.add(vs,fs,'deck',zr=(0,3))
    deck(.02,.98,.80); deck(.0,.24,.93); deck(.80,.99,.93)
    for t in (.24,.80):
        x,y,z=side(t,.80); x2,y2,z2=side(t,.93); b.add([(x,-y,z),(x,y,z),(x,y2,z2),(x,-y2,z2)],[[0,1,2,3]],'hull',zr=(0,3))
    # rail posts
    for sg in (1,-1):
        for i in range(2,40):
            t=i/41
            if .24<t<.80: x,y,z=side(t,1); b.tube([(x,sg*y,z),(x,sg*y,z+.26)],.028,'band',5)
        b.tube([(side(t,1)[0],sg*side(t,1)[1],side(t,1)[2]+.28) for t in [.24+.56*i/14 for i in range(15)]],.04,'band',5)
def sail(b,x,z0,z1,w0,w1,belly,holes=0,seed=1):
    n,m=14,10; vs=[];R=random.Random(seed); hem=[R.uniform(-.02,.30) if (j%3) else R.uniform(.05,.45) for j in range(n+1)]
    for i in range(m+1):
        v=i/m
        for j in range(n+1):
            s=j/n*2-1; w=w0+(w1-w0)*v; z=z0+(z1-z0)*v+(hem[j]*(1-v)**5); bel=belly*math.sin(math.pi*(.12+.80*(1-v)))*(1-.55*s*s); vs.append((x+.10+bel,s*w,z-.12*(1-s*s)*(v**6)))
    fs=[]; H={(R.randrange(1,m-2),R.randrange(1,n-1)) for _ in range(holes)}
    for i in range(m):
        for j in range(n):
            if (i,j) in H: continue
            fs.append([i*(n+1)+j,i*(n+1)+j+1,(i+1)*(n+1)+j+1,(i+1)*(n+1)+j])
    b.add(vs,fs,'sail',zr=(z0,z1)); b.tube([(x+.08,-w1*1.08,z1+.02),(x+.1,0,z1+.05),(x+.08,w1*1.08,z1+.02)],[.035,.065,.035],'mast',6)
def tri(b,A,Bp,Cc,belly):
    n=8; vs=[];fs=[];ix={}; A,Bp,Cc=Vector(A),Vector(Bp),Vector(Cc)
    for i in range(n+1):
        for j in range(n+1-i): a=i/n; c=j/n; p=A*(1-a-c)+Bp*a+Cc*c; p.y+=belly*4*a*c+belly*2*(1-a-c)*(a+c); ix[(i,j)]=len(vs); vs.append(tuple(p))
    for i in range(n):
        for j in range(n-i):
            fs.append([ix[(i,j)],ix[(i+1,j)],ix[(i,j+1)]])
            if j<n-i-1: fs.append([ix[(i+1,j)],ix[(i+1,j+1)],ix[(i,j+1)]])
    b.add(vs,fs,'sail')
b=B(new()); hull(b)
b.tube([(.95,0,1.3),(.95,0,4.4),(.9,0,8.3)],[.14,.12,.05],'mast',8); b.tube([(-2.25,0,1.6),(-2.3,0,4.6),(-2.4,0,7.2)],[.12,.10,.045],'mast',8)
b.tube([(3.9,0,2.6),(5.6,0,3.5),(7.0,0,4.15)],[.12,.09,.04],'mast',8)
sail(b,.95,2.95,5.25,1.95,1.75,.85,3,2); sail(b,.95,5.45,7.05,1.6,1.25,.6,2,5); sail(b,.95,7.2,8.0,1.1,.75,.32,0,3)
sail(b,-2.3,3.75,5.45,1.55,1.35,.65,2,7); sail(b,-2.35,5.6,6.8,1.2,.85,.42,1,9)
tri(b,(6.6,0,4.0),(1.1,0,7.0),(2.9,0,3.35),.35); tri(b,(5.4,0,3.45),(1.1,0,5.3),(2.2,0,3.1),.25)
# shrouds
for x0,zt in ((.95,6.9),(-2.3,5.5)):
    for sg in (1,-1):
        for dx in (-.55,-.15,.25,.6): x,y,z=side((x0+dx+4.6)/9.2,1); b.tube([(x,sg*y,z),(x0,sg*.08,zt)],.017,'rope',4)
        for k in range(1,9):
            f=k/10; x,y,z=side((x0-.55+4.6)/9.2,1); x2,y2,z2=side((x0+.6+4.6)/9.2,1); b.tube([(x+(x0-x)*f,sg*(y+(.08-y)*f),z+(zt-z)*f),(x2+(x0-x2)*f,sg*(y2+(.08-y2)*f),z2+(zt-z2)*f)],.012,'rope',4)
b.tube([(7.0,0,4.15),(.92,0,7.6)],.015,'rope',4); b.tube([(.9,0,8.1),(-2.4,0,7.0)],.015,'rope',4); b.tube([(-2.4,0,7.0),(-4.6,0,3.3)],.015,'rope',4)
for p in ((-4.75,0,3.75),(-4.6,.95,3.45),(-4.6,-.95,3.45)): b.tube([(p[0]+.1,p[1],p[2]-.55),(p[0],p[1],p[2]-.1)],.03,'band'); b.ball(p,(.15,.15,.2),'lamp',10,8); b.ball((p[0],p[1],p[2]+.2),(.11,.11,.05),'band',8,5)
# pennant
vs=[];fs=[]
for i in range(9): vs+=[(.9-i*.17,.10*math.sin(i*.9),8.28-.0*i-.012*i),(.9-i*.17,.10*math.sin(i*.9),8.28-.30*(1-i/8.5)-.012*i)]
for i in range(8): fs.append([2*i,2*i+1,2*i+3,2*i+2])
b.add(vs,fs,'band')
b.save('ghostship')
