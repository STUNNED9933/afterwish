# Neve: the snow rabbit girl, on a townswoman's own body (n_hs_ingrid), repainted; ears, a star, a lantern.
import bpy,math,sys,numpy as np
from mathutils import Vector,Matrix
import cv2
D='/tmp/work/neve/'
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=D+'n_hs_ingrid.glb')
for o in list(bpy.data.objects):
    if o.name.startswith('Ico'): bpy.data.objects.remove(o)
arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]; body=[o for o in bpy.data.objects if o.type=='MESH'][0]
if arm.animation_data: arm.animation_data.action=None
for t in (arm.animation_data.nla_tracks if arm.animation_data else []): t.mute=True
for b in arm.pose.bones: b.matrix_basis=Matrix()
# the sheet: hers above, a strip of plain painted swatches below it for the new parts
S=1024; X=128; skin=cv2.imread(D+'skin.png'); sheet=np.zeros((S+X,S,3),np.uint8); sheet[:S]=skin
sw={}
def swatch(n,i,top,bot):
    x0=i*X; g=np.linspace(0,1,X)[:,None,None]; a=np.array(top[::-1],float); b=np.array(bot[::-1],float); sheet[S:S+X,x0:x0+X]=np.clip(a+(b-a)*g+np.random.default_rng(i).normal(0,2.2,(X,X,1)),0,255); sw[n]=i
swatch('fur',0,(255,255,255),(214,216,236)); swatch('pink',1,(255,196,204),(226,110,132)); swatch('gold',2,(255,232,150),(206,146,52)); swatch('glow',3,(255,250,214),(255,206,110)); swatch('iron',4,(120,124,150),(58,60,84)); swatch('ruby',5,(236,70,92),(150,24,46)); swatch('hair',6,(236,238,255),(150,160,222)); swatch('navy',7,(60,80,150),(24,32,78))
cv2.imwrite(D+'neve.png',sheet)
uvl=body.data.uv_layers.active.data
for l in uvl: l.uv=(l.uv[0],(l.uv[1]*S+X)/(S+X))
def uv(n,u,v): i=sw[n]; return ((i*X+6+u*(X-12))/S,(6+v*(X-12))/(S+X))
parts=[]
def mesh(name,verts,faces,uvs,bone):
    me=bpy.data.meshes.new(name); me.from_pydata(verts,[],faces); L=me.uv_layers.new(name=body.data.uv_layers.active.name); k=0
    for f,p in zip(faces,me.polygons):
        for q in f: L.data[k].uv=uvs[q] if not isinstance(uvs[0],list) else uvs[p.index][f.index(q)]; k+=1
        p.use_smooth=True
    o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o); o.data.materials.append(body.data.materials[0]); g=o.vertex_groups.new(name=bone); g.add(range(len(verts)),1,'REPLACE'); parts.append(o); return o
def ear(side):
    # a long ear: a spine from the crown, up and out, its tip folded over on her left; a cupped section, pink within
    n=15; m=14; L=.27; base=Vector((-.006,.014+side*.036,.975)); vs=[];uvs=[];fs=[]
    p=base.copy(); a=math.radians(13)*side; fwd=math.radians(-6); lean=0
    pts=[]
    for i in range(n+1):
        k=i/n; d=Vector((math.sin(fwd+lean),math.sin(a)*math.cos(lean),math.cos(a)*math.cos(fwd+lean))).normalized(); pts.append((p.copy(),d))
        p=p+d*(L/n)
        if side>0 and k>.5: lean+=math.radians(17)
        else: lean+=math.radians(.8)
    for i,(c,d) in enumerate(pts):
        k=i/n; w=.0115+.0235*math.sin(math.pi*min(1,(k*.86+.10)))**.85*(1 if k<.97 else .4); w*= (1-k**7*.92); t=.0105*(1-.55*k)
        sx=Vector((0,1,0)).cross(d).normalized(); sy=d.cross(sx).normalized(); f=sx # f: forward across the ear
        f=Vector((0,1,0)).cross(d).normalized()
        r=d.cross(f).normalized()
        for j in range(m):
            th=2*math.pi*j/m; cs,sn=math.cos(th),math.sin(th); x=cs*w; y=sn*t
            if sn>0: y=sn*t*.5-(1-abs(cs)**1.6)*t*1.1  # the front is hollow
            vs.append(c+r*x+f*y); front=sn>.15 and abs(cs)<.84 and k>.05 and k<.93
            uvs.append((front,.5+.5*cs,1-k))
    faces=[];fu=[]
    for i in range(n):
        for j in range(m):
            q=[i*m+j,i*m+(j+1)%m,(i+1)*m+(j+1)%m,(i+1)*m+j]; fr=all(uvs[z][0] for z in q) ; faces.append(q); fu.append([uv('pink' if fr else 'fur',.1+.8*uvs[z][1],.05+.9*(1-uvs[z][2])) for z in q])
    faces.append([n*m+j for j in range(m)]); fu.append([uv('fur',.5,.9)]*m)
    return mesh('ear%d'%side,vs,faces,fu,'Head')
def star(c,r,th,ax,name,bone,sn='gold'):
    # a four-pointed star, thick in the middle; ax: which way it faces
    z=Vector(ax).normalized(); u=Vector((0,0,1)); u=(u-z*u.dot(z)).normalized(); v=z.cross(u); vs=[Vector(c)+z*th,Vector(c)-z*th]
    for i in range(8):
        a=i*math.pi/4; q=r*(1 if i%2==0 else .34)*(1 if i%4==0 or i%2 else .74); vs.append(Vector(c)+u*math.cos(a)*q+v*math.sin(a)*q)
    fs=[];us=[]
    for i in range(8):
        a,b=2+i,2+(i+1)%8; fs.append([0,b,a]); us.append([uv(sn,.5,.95),uv(sn,.5,.4 if i%2 else .75),uv(sn,.5,.75 if i%2 else .4)]); fs.append([1,a,b]); us.append([uv(sn,.5,.3)]*3)
    o=mesh(name,vs,fs,us,bone)
    for p in o.data.polygons: p.use_smooth=False
    return o
def lathe(c,prof,n,name,bone):
    vs=[];fs=[];us=[]
    for r,h,_ in prof:
        for j in range(n): t=2*math.pi*j/n; vs.append(Vector(c)+Vector((math.cos(t)*r,math.sin(t)*r,h)))
    for i in range(len(prof)-1):
        for j in range(n): fs.append([i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j]); s=prof[i+1][2]; us.append([uv(s,(j%2)*.8+.1,.2),uv(s,((j+1)%2)*.8+.1,.2),uv(s,((j+1)%2)*.8+.1,.85),uv(s,(j%2)*.8+.1,.85)])
    o=mesh(name,vs,fs,us,bone)
    for p in o.data.polygons: p.use_smooth=n>8
    return o
ear(1); ear(-1)
def lock(y0,y1,z1,w,back=0):
    # a lock of the fringe: from the crown, over the brow, to a point
    P=[Vector((-.012,.014+y0*.35,.9985)),Vector((.030,.014+y0*.75,.9985-abs(y0)*.18)),Vector((.0585-abs(y0)*.32,.014+y0,.974-abs(y0)*.22)),Vector((.0715-abs(y1)*.42,.014+y1*.98,(z1+.974)/2-.004)),Vector((.0725-abs(y1)*.46,.014+y1,z1))]
    n=10; vs=[];uvs=[];fs=[];us=[]
    def bz(t):
        q=P[:]
        while len(q)>1: q=[q[i].lerp(q[i+1],t) for i in range(len(q)-1)]
        return q[0]
    for i in range(n+1):
        k=i/n; c=bz(k); d=(bz(min(1,k+.02))-bz(max(0,k-.02))).normalized(); out=(c-Vector((0,.014,.90))).normalized(); s=d.cross(out).normalized(); out=s.cross(d).normalized(); ww=w*(.55+.6*math.sin(math.pi*min(1,k*.75+.12)))*(1-k**4*.96)
        for a,b_ in ((-1,-.2),(-.55,.55),(0,.8),(.55,.55),(1,-.2)): vs.append(c+s*a*ww+out*b_*.0085*(1-k**5*.8)+out*.002)
    for i in range(n):
        for j in range(4): fs.append([i*5+j,i*5+j+1,(i+1)*5+j+1,(i+1)*5+j]); us.append([uv('hair',.1+.2*(j if z_ in (0,3) else j+1),1-(i+(z_>1))/n*.95) for z_ in range(4)])
    return mesh('lock',vs,fs,us,'Head')
for y0,y1,z1,w in ((.004,.010,.929,.011),(-.012,-.016,.934,.0105),(.020,.032,.926,.0115),(-.028,-.036,.927,.0115),(.036,.050,.905,.0105),(-.043,-.053,.902,.0105)): lock(y0,y1,z1,w)
star((.043,.068,.955),.026,.008,(.75,.62,.25),'star','Head'); star((.034,.082,.922),.013,.005,(.6,.8,.1),'star2','Head')
# the lantern she carries, hung from her right hand
# (2.50.0) hung from her belt now: in her hand it swung clear of her fingers and looked to float, and her hands are wanted for her poses
import os; c=Vector(eval(os.environ.get('LAN','(.071,-.114,.582)')))
z0=-.115
lathe(c+Vector((0,0,z0)),[(0,0,'gold'),(.034,0,'gold'),(.034,.007,'gold'),(.027,.010,'gold'),(.030,.056,'glow'),(.038,.058,'gold'),(.013,.079,'gold'),(.0045,.083,'gold'),(0,.084,'gold')],8,'lantern','Pelvis')
ring=[]; vs=[];fs=[];us=[]
for i in range(14):
    a=2*math.pi*i/14
    for j in range(5): b=2*math.pi*j/5; r=.017+.0028*math.cos(b); vs.append(c+Vector((.0028*math.sin(b),math.cos(a)*r,z0+.096+math.sin(a)*r)))
for i in range(14):
    for j in range(5): q=[i*5+j,i*5+(j+1)%5,((i+1)%14)*5+(j+1)%5,((i+1)%14)*5+j]; fs.append(q); us.append([uv('gold',.5,.5)]*4)
mesh('ring',vs,fs,us,'Pelvis')
# into her own mesh
for o in parts:
    o.parent=body.parent; o.matrix_world=Matrix(); bpy.context.view_layer.objects.active=o
    bm=o.modifiers
bpy.context.view_layer.update(); inv=body.matrix_world.inverted()
for o in parts: o.data.transform(inv); o.matrix_world=body.matrix_world; o.data.update()
import bmesh
for o in parts:
    b=bmesh.new(); b.from_mesh(o.data); bmesh.ops.recalc_face_normals(b,faces=b.faces); b.to_mesh(o.data); b.free()
bpy.ops.object.select_all(action='DESELECT'); 
for o in parts: o.select_set(True)
body.select_set(True); bpy.context.view_layer.objects.active=body; bpy.ops.object.join()
im=bpy.data.images.load(D+'neve.png'); im.pack()
for n in body.data.materials[0].node_tree.nodes:
    if n.type=='TEX_IMAGE': n.image=im
body.name='neve'; print('tris',sum(len(p.vertices)-2 for p in body.data.polygons))
for t in (arm.animation_data.nla_tracks if arm.animation_data else []): t.mute=False
bpy.ops.export_scene.gltf(filepath=D+'neve.glb',export_format='GLB',export_image_format='AUTO',export_animations=True,export_animation_mode='ACTIONS',export_skins=True,use_selection=False)
