# (2.55.0) Neve's own face, without its creases, and lids to blink with: python3 face.py  (neve.glb -> neve_f.glb, which pose.py reads)
# Ko Ko, 25 December 2026: "there is a little wrinkle which makes her look older"; "just standing there and staring/ smiling and not blinking"; "no need to have the anime like face i just
# wanted to face to have less wrinkles". Her features are where they were. The cheeks between nose, mouth and jaw are evened (mesh and paint), and each eye has a lid of her own
# skin that lies folded away on a bone of its own and is laid over it for a blink.
import bpy,math,numpy as np,cv2
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree
D='/tmp/work/neve2/'; Y0=.014
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=D+'neve.glb')
for o in list(bpy.data.objects):
    if o.name.startswith('Ico'): bpy.data.objects.remove(o)
arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]; body=[o for o in bpy.data.objects if o.type=='MESH'][0]; me=body.data
if arm.animation_data: arm.animation_data.action=None
for t in (arm.animation_data.nla_tracks if arm.animation_data else []): t.mute=True
for b in arm.pose.bones: b.matrix_basis=Matrix()
sheet=cv2.imread(D+'neve.png').astype(np.float32); OH,W=sheet.shape[:2]; S=1024; EX=256; pos=np.load(D+'pos.npy')
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
P=np.array([v.co for v in me.vertices]); y=P[:,1]-Y0; x=P[:,0]; z=P[:,2]
CX=-.0120 # (the middle of her face, as she was made: a little to her right)
def soften(y,z): # where a face creases: beside the nose and mouth, under the eyes, the chin's corners; never the nose, the lips, the eyes themselves
    a=np.abs(np.asarray(y)-CX); k=ss(.843,.850,z)*ss(.8975,.890,z)*ss(.052,.042,a); nose=ss(.0135,.0095,a)*ss(.8705,.8735,z); lips=ss(.0205,.0165,a)*ss(.8560,.8590,z)*ss(.8715,.8685,z)
    return k*(1-np.maximum(nose,lips))
# --- the mesh: verts that share a place move together, each a little towards the middle of its neighbours, many times
key={}; gid=np.zeros(len(P),int)
for i,p in enumerate(P): gid[i]=key.setdefault((round(p[0],5),round(p[1],5),round(p[2],5)),len(key))
Q=np.zeros((len(key),3)); Q[gid]=P; nb=[set() for _ in key]
for e in me.edges: a,b=gid[e.vertices[0]],gid[e.vertices[1]]; (a!=b) and (nb[a].add(b),nb[b].add(a))
k=soften(Q[:,1]-Y0,Q[:,2])*(Q[:,0]>.012); act=[i for i in np.nonzero(k>.01)[0] if nb[i]]
for it in range(14):
    R=Q.copy()
    for i in act: m=Q[list(nb[i])].mean(0); R[i]=Q[i]+(m-Q[i])*k[i]*(.55 if it%2==0 else -.50) # (out and back in: evened, not shrunk)
    Q=R
for i in range(len(P)): me.vertices[i].co=Q[gid[i]]
print('evened',len(act),'moved at most',round(float(np.abs(Q[gid]-P).max()),4))
LN=np.array([l.normal[:] for l in me.corner_normals]) if 0 else np.array([n.vector[:] for n in me.corner_normals]); me.update()
VN=np.zeros((len(key),3)); 
for p in me.polygons:
    for i in p.vertices: VN[gid[i]]+=np.array(p.normal[:])*p.area
VN/=np.linalg.norm(VN,axis=1,keepdims=True)+1e-12; kg=soften(Q[:,1]-Y0,Q[:,2])*(Q[:,0]>.012)
for _ in range(3): VN=np.array([VN[i]+(VN[list(nb[i])].mean(0)-VN[i])*.5*(kg[i]>.01) if nb[i] else VN[i] for i in range(len(VN))]); VN/=np.linalg.norm(VN,axis=1,keepdims=True)+1e-12
for li,l in enumerate(me.loops): g=gid[l.vertex_index]; n_=LN[li]*(1-min(1,kg[g]*1.4))+VN[g]*min(1,kg[g]*1.4); LN[li]=n_/(np.linalg.norm(n_)+1e-12)
me.normals_split_custom_set([tuple(n) for n in LN])
# --- the paint: the same places, their own colour without the drawn lines
T=sheet[:S]; qx,qy,qz=pos[...,0],pos[...,1]-Y0,pos[...,2]; hsv=cv2.cvtColor(T/255,cv2.COLOR_BGR2HSV); skin=((hsv[...,0]<45)|(hsv[...,0]>330))&(hsv[...,2]>.42)&(qx>.0)&(qz>.835)&(qz<.955)
w=skin.astype(np.float32); num=cv2.GaussianBlur(T*w[...,None],(0,0),9); den=cv2.GaussianBlur(w,(0,0),9)[...,None]+1e-4; even=num/den
a=(soften(qy,qz)*skin).astype(np.float32); a=cv2.GaussianBlur(a,(0,0),1.5)[...,None]*.9; lift=np.maximum(even,T*.6+even*.4); T=T*(1-a)+lift*a
warm=((hsv[...,0]<55)|(hsv[...,0]>340)); edge=(qz>.90)&warm&(hsv[...,1]>.30)&(hsv[...,2]<.72)&((np.abs(qy)>.046)|(qz>.938)); lum=T@np.array([.114,.587,.299],np.float32)/255
lav=np.stack([np.interp(lum,[0,.45,1],[120,226,255]),np.interp(lum,[0,.45,1],[78,178,244]),np.interp(lum,[0,.45,1],[84,172,240])],-1); a=cv2.GaussianBlur(edge.astype(np.float32),(0,0),1.)[...,None]; T=T*(1-a)+lav*a # brown left over at her hair's edge
sheet[:S]=T
# --- her face seen straight on, in colour, with the eyes closed over in her own skin: what the lids are cut from
FN=512; FY=.128; FZ0,FZ1=.836,.960; acc=np.zeros((FN,FN,3)); cnt=np.zeros((FN,FN))
f=(qx>.030)&(np.abs(qy)<.066)&(qz>FZ0)&(qz<FZ1); u=((qy[f]/FY+.5)*FN).astype(int).clip(0,FN-1); v=((FZ1-qz[f])/(FZ1-FZ0)*FN).astype(int).clip(0,FN-1); np.add.at(acc,(v,u),T[f]); np.add.at(cnt,(v,u),1)
hole=(cnt==0); pic=np.zeros((FN,FN,3),np.uint8); pic[~hole]=(acc[~hole]/cnt[~hole][:,None]).clip(0,255); pic=cv2.inpaint(pic,hole.astype(np.uint8)*255,4,cv2.INPAINT_TELEA); cv2.imwrite(D+'front.png',pic)
EYES={1:(.0148,.9090),-1:(-.0388,.9075)}
exec(open(D+'eyes_at.py').read()) if __import__('os').path.exists(D+'eyes_at.py') else None
mask=np.zeros((FN,FN),np.uint8); U=lambda y_:(y_/FY+.5)*FN; Vv=lambda z_:(FZ1-z_)/(FZ1-FZ0)*FN
for s_,(ey,ez) in EYES.items(): cv2.ellipse(mask,((U(ey),Vv(ez)),(RX*2*FN/FY,RZ*2*FN/(FZ1-FZ0)),0),255,-1)
wide=np.zeros_like(mask)
for s_,(ey,ez) in EYES.items(): cv2.ellipse(wide,((U(ey),Vv(ez+.0012)),(RX*2.5*FN/FY,RZ*3.0*FN/(FZ1-FZ0)),0),255,-1)
src=pic.copy(); br=(cv2.cvtColor(src,cv2.COLOR_BGR2GRAY)<130); wide[br&(np.mgrid[0:FN,0:FN][0]<Vv(.900))]=255; wide[:int(Vv(.9335))]=255 # (never from the brow or the hair above it)
lid=cv2.inpaint(src,wide,5,cv2.INPAINT_TELEA); lid=cv2.GaussianBlur(lid,(0,0),9).astype(np.float32); core=np.zeros_like(mask)
for s_,(ey,ez) in EYES.items(): cv2.ellipse(core,((U(ey),Vv(ez)),(RX*1.62*FN/FY,RZ*1.55*FN/(FZ1-FZ0)),0),255,-1)
m=cv2.GaussianBlur(core.astype(np.float32)/255,(0,0),5)[...,None]; out_=cv2.inpaint(pic,mask,5,cv2.INPAINT_TELEA).astype(np.float32); lid=lid*m+out_*(1-m)
up=4; big=cv2.resize(lid.astype(np.float32),None,fx=up,fy=up,interpolation=cv2.INTER_CUBIC)
for s_,(ey,ez) in EYES.items(): # the lashes at rest
    t=np.linspace(-1,1,60); px=(U(ey+s_*t*RX*.80))*up; pz=Vv(ez-RZ*.30-(1-t**2)*RZ*.26+t*RZ*.06)*up; lay=np.zeros(big.shape[:2],np.float32)
    for i in range(59): cv2.line(lay,(int(px[i]*16),int(pz[i]*16)),(int(px[i+1]*16),int(pz[i+1]*16)),1,max(2,int(up*(1.5+1.3*(1-t[i]**2)))),cv2.LINE_AA,4)
    for q in(.62,.82,.98): i=int((q+1)/2*59); cv2.line(lay,(int(px[i]*16),int(pz[i]*16)),(int((px[i]+s_*up*5)*16),int((pz[i]+up*4.5)*16)),1,up,cv2.LINE_AA,4)
    lay=cv2.GaussianBlur(lay,(0,0),1.6)[...,None]*.92; big=big*(1-lay)+np.array([44,30,42],np.float32)*lay
strip=np.full((EX,W,3),200,np.uint8); slot={}; 
for n_,(s_,(ey,ez)) in enumerate(EYES.items()):
    MAR=1.12; y0,y1=ey-RX*MAR,ey+RX*MAR; z0,z1=ez-RZ*MAR,ez+RZ*MAR; c=big[int(Vv(z1)*up):int(Vv(z0)*up),int(U(y0)*up):int(U(y1)*up)]; c=cv2.resize(c,(EX,EX),interpolation=cv2.INTER_AREA); strip[:,n_*EX:(n_+1)*EX]=c.clip(0,255); slot[s_]=(n_*EX,y0,y1,z0,z1)
out=np.vstack([sheet.clip(0,255).astype(np.uint8),strip]); NH=out.shape[0]; cv2.imwrite(D+'neve_f.png',out)
for l in me.uv_layers.active.data: l.uv=(l.uv[0],(l.uv[1]*OH+EX)/NH)
# --- the lids: laid on her own face, a hair above it
me.update(); tree=BVHTree.FromPolygons([v.co[:] for v in me.vertices],[p.vertices[:] for p in me.polygons if all(me.vertices[i].co.x>.02 and abs(me.vertices[i].co.y-Y0)<.066 and .84<me.vertices[i].co.z<.945 for i in p.vertices)])
bpy.context.view_layer.objects.active=arm; bpy.ops.object.mode_set(mode='EDIT'); eb=arm.data.edit_bones
for n,s_ in(('LidL',1),('LidR',-1)): b=eb.new(n); b.head=(.045,Y0+EYES[s_][0],EYES[s_][1]); b.tail=b.head+Vector((0,0,.02)); b.parent=eb['Head']; b.use_connect=False
bpy.ops.object.mode_set(mode='OBJECT'); parts=[]
for n,s_ in(('LidL',1),('LidR',-1)):
    X0,y0,y1,z0,z1=slot[s_]; vs=[];uv=[];fs=[]; nu=nv=14; ey,ez=EYES[s_]
    for j in range(nv+1):
        for i in range(nu+1):
            a,b=i/nu*2-1,j/nv*2-1; u=.5+.5*a*math.sqrt(1-b*b/2)/1.02; v=.5+.5*b*math.sqrt(1-a*a/2)/1.02; yy,zz=y0+(y1-y0)*u,z1+(z0-z1)*v; h=tree.ray_cast(Vector((.2,Y0+yy,zz)),Vector((-1,0,0)))
            if h[0] is None: h=tree.find_nearest(Vector((.06,Y0+yy,zz)))
            rim=max(abs(a),abs(b)); vs.append(Vector((h[0].x+.0016*(1-rim**6)-.0002,Y0+yy,zz))); uv.append(((X0+u*EX)/W,1-(OH+v*EX)/NH))
    A=np.array(vs).reshape(nv+1,nu+1,3) # an even curve, over whatever the eye's own mesh does
    for _ in range(6): B=A.copy(); B[1:-1,1:-1,0]=np.maximum(A[1:-1,1:-1,0],(A[:-2,1:-1,0]+A[2:,1:-1,0]+A[1:-1,:-2,0]+A[1:-1,2:,0])/4); A=B
    vs=[tuple(q) for q in A.reshape(-1,3)]
    for j in range(nv):
        for i in range(nu): a=j*(nu+1)+i; fs.append((a,a+nu+1,a+nu+2,a+1))
    m_=bpy.data.meshes.new(n); m_.from_pydata(vs,[],fs); L=m_.uv_layers.new(name=me.uv_layers.active.name)
    for l in m_.loops: L.data[l.index].uv=uv[l.vertex_index]
    for p in m_.polygons: p.use_smooth=True
    m_.update()
    if m_.polygons[nu*7+7].normal.x<0: m_.flip_normals()
    o=bpy.data.objects.new(n,m_); bpy.context.scene.collection.objects.link(o); m_.materials.append(me.materials[0]); o.vertex_groups.new(name=n).add(range(len(vs)),1,'REPLACE'); parts.append(o)
bpy.ops.object.select_all(action='DESELECT')
if me.has_custom_normals:
    pass
for o in parts: o.parent=body.parent; o.matrix_world=body.matrix_world; o.select_set(True)
body.select_set(True); bpy.context.view_layer.objects.active=body; bpy.ops.object.join(); me=body.data
kf=soften(np.array([v.co.y-Y0 for v in me.vertices]),np.array([v.co.z for v in me.vertices]))
im=bpy.data.images.load(D+'neve_f.png'); im.pack()
for n in me.materials[0].node_tree.nodes:
    if n.type=='TEX_IMAGE': n.image=im
for t in (arm.animation_data.nla_tracks if arm.animation_data else []): t.mute=False
bpy.ops.export_scene.gltf(filepath=D+'neve_f.glb',export_format='GLB',export_image_format='AUTO',export_animations=True,export_animation_mode='ACTIONS',export_skins=True,export_rest_position_armature=True); print('ok')
