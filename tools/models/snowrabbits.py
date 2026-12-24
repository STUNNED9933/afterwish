# (2.42.0) The seven snow rabbits somebody has been building (story.js SIGNS nr1..nr7). python3 snowrabbits.py <out dir>
import bpy,bmesh,math,sys,os
import numpy as np
from mathutils import Vector,noise
import cv2
out=sys.argv[1]; os.makedirs(out,exist_ok=True); C=64
COL={'snow':((255,255,255),(196,208,236)),'coal':((70,70,78),(24,24,30)),'acorn':((176,120,60),(96,58,28)),'bone':((244,236,214),(190,176,146)),'sand':((226,190,126),(176,134,78)),'bead':((120,226,255),(30,110,200)),'cap':((236,86,70),(160,30,34)),'stem':((250,240,222),(206,190,164)),'wax':((255,246,214),(222,196,140)),'rope':((206,172,112),(130,98,56)),'wood':((156,108,66),(88,56,32)),'iron':((130,134,150),(62,66,82)),'red':((226,60,70),(140,22,40)),'pink':((255,188,196),(226,130,146)),'flame':((255,244,180),(255,150,50)),'twig':((120,84,56),(66,44,30))}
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
def rabbit(b,c=(0,0,0),k=1,eye='coal',ears=(1,1),earcol='snow',squash=1,low=None,nose='pink',lean=0):
    cx,cy,cz=c; P=lambda x,y,z:(cx+x*k,cy+y*k,cz+z*k*squash); w=1+(1-squash)*.7; zr=(cz,cz+.62*k*squash)
    b.ball(P(0,.06,.22),(.30*k*w,.36*k*w,.25*k*squash),'snow',16,10,.05*k,cz,zr)
    if low: b.ball(P(0,.06,.10),(.325*k*w,.385*k*w,.15*k),low,16,8,.05*k,cz)
    b.ball(P(0,-.22,.45),(.185*k,.18*k,.17*k),'snow',14,9,.03*k,None,zr)
    b.ball(P(0,.44*w,.22),(.09*k,.08*k,.09*k),'snow',10,7,.02*k,None,zr)
    for sx in (-1,1):
        b.ball(P(sx*.15,-.27,.05),(.085*k,.13*k,.06*k),'snow',10,6,.01*k,cz,zr)
        b.ball(P(sx*.105,-.365,.50),(.028*k,.022*k,.030*k),eye,8,6)
        L=ears[0 if sx<0 else 1]
        if earcol=='snow': b.ball(P(sx*(.075+lean*.02),-.17+.03,.60+.13*L),(.045*k,.032*k,.17*L*k),'snow',10,8,.012*k,None,zr,__import__('mathutils').Euler((.18,sx*.22,0)).to_matrix())
        else:
            b.tube([P(sx*.075,-.16,.58),P(sx*.10,-.15,.58+.15*L)],.026*k,'stem'); b.ball(P(sx*.105,-.15,.58+.16*L),(.095*k,.095*k,.055*k),earcol,12,7,0,cz+(.58+.145*L)*k)
        for h in (-.02,.02): b.tube([P(sx*.05,-.385,.42+h),P(sx*.19,-.40,.43+h*2.2)],.0045*k,'twig',4)
    b.ball(P(0,-.40,.44),(.02*k,.016*k,.016*k),nose,8,5)
def one(n,f): b=B(new()); f(b); b.save(f'aw_rabbit_{n}')
one(1,lambda b:rabbit(b,eye='acorn',ears=(1,.55)))
one(2,lambda b:rabbit(b,squash=.78,ears=(.7,.8)))
def tarn(b):
    rabbit(b,ears=(.8,1.05),nose='bone'); b.tube([(-.05,-.42,.44),(.05,-.45,.44)],.007,'bone',5)
    for x in (-.03,0,.03): b.tube([(x,-.435,.41),(x,-.435,.47)],.004,'bone',4)
    rabbit(b,(.42,-.18,0),.34,ears=(1,.8))
one(3,tarn)
one(4,lambda b:rabbit(b,eye='bead',ears=(.95,.75),low='sand'))
def spore(b):
    rabbit(b,ears=(1,.9),earcol='cap'); b.tube([(-.40,-.20,0),(-.40,-.20,.11)],.03,'wax',8); b.tube([(-.40,-.20,.11),(-.40,-.20,.13)],.005,'coal',4); b.ball((-.32,-.34,.02),(.022,.022,.018),'red',8,5)
one(5,spore)
def thunder(b):
    rabbit(b,ears=(.85,.85),lean=1)
    for y in (-.02,.16):
        b.tube([(math.cos(a)*.325,y+.02*math.sin(3*a),max(.01,.22+math.sin(a)*.27)) for a in [math.radians(t) for t in range(-35,216,18)]],.014,'rope',6)
    b.tube([(.27,.07,.08),(.46,.05,.03),(.52,.05,.02)],.012,'rope',6); b.tube([(.52,.05,-.05),(.55,.05,.16)],[.018,.026],'wood',6)
one(6,thunder)
def last(b):
    rabbit(b,ears=(1.1,1.1)); x,y=.52,-.05; n=12; b.tube([(x,y,0),(x,y,.20)],[.095,.125],'wood',n)
    for h,r in ((.045,.108),(.16,.124)): b.tube([(x+math.cos(a)*r,y+math.sin(a)*r,h) for a in [2*math.pi*i/14 for i in range(15)]],.008,'iron',5)
    b.ball((x,y,.20),(.112,.112,.035),'snow',12,6,.02); b.tube([(x-.12,y,.19),(x-.10,y-.05,.32),(x,y-.07,.37),(x+.10,y-.05,.32),(x+.12,y,.19)],.007,'iron',5)
one(7,last)
