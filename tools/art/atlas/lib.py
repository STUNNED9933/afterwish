import bpy, numpy as np, math, os, json
from mathutils import Vector
M='/tmp/work/atlas/m/'
EL=math.radians(54); KY=1/math.sin(EL)
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
# --- noise
def _h(ix,iy,s):
    n=(ix*374761393+iy*668265263+s*1274126177)&0xffffffff; n=((n^(n>>13))*1274126177)&0xffffffff; return ((n^(n>>16))&0xffff)/65535.
def vn(x,y,s=0):
    ix=np.floor(x).astype(np.int64); iy=np.floor(y).astype(np.int64); fx=x-ix; fy=y-iy; fx=fx*fx*fx*(fx*(fx*6-15)+10); fy=fy*fy*fy*(fy*(fy*6-15)+10)
    a=_h(ix,iy,s); b=_h(ix+1,iy,s); c=_h(ix,iy+1,s); d=_h(ix+1,iy+1,s); return (a+(b-a)*fx)*(1-fy)+(c+(d-c)*fx)*fy
def fbm(x,y,s=0,o=5,g=.5):
    r=0;a=1;t=0
    for i in range(o): r=r+a*vn(x*2**i+17.3*i,y*2**i-9.1*i,s+i); t+=a; a*=g
    return r/t
def ridge(x,y,s=0,o=5):
    r=0;a=1;t=0
    for i in range(o): r=r+a*(1-np.abs(vn(x*2**i+5.7*i,y*2**i+3.3*i,s+i)*2-1))**2; t+=a; a*=.5
    return r/t
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def lin(h):
    h=h.lstrip('#'); c=np.array([int(h[i:i+2],16)/255 for i in (0,2,4)]); return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
# --- scene pieces
def mat(name,col,rough=.85,emit=None,es=0,trans=0,spec=.3):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*lin(col),1); b.inputs['Roughness'].default_value=rough; b.inputs['Specular IOR Level'].default_value=spec
    if emit: b.inputs['Emission Color'].default_value=(*lin(emit),1); b.inputs['Emission Strength'].default_value=es
    return m
def terrain(U,V,H,C,E=None,bump=.35,name='land',rough=.92):
    ny,nx=H.shape; co=np.stack([U,-V*KY,H],-1).reshape(-1,3).astype(np.float32)
    idx=np.arange(nx*ny).reshape(ny,nx); q=np.stack([idx[:-1,:-1],idx[1:,:-1],idx[1:,1:],idx[:-1,1:]],-1).reshape(-1,4)
    me=bpy.data.meshes.new(name); me.vertices.add(len(co)); me.vertices.foreach_set('co',co.ravel()); n=len(q)
    me.loops.add(n*4); me.loops.foreach_set('vertex_index',q.ravel().astype(np.int32)); me.polygons.add(n); me.polygons.foreach_set('loop_start',np.arange(0,n*4,4,dtype=np.int32)); me.polygons.foreach_set('use_smooth',np.ones(n,bool)); me.update()
    def attr(k,A):
        a=me.color_attributes.new(k,'FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.concatenate([A,np.ones(A.shape[:2]+(1,))],-1).astype(np.float32).ravel())
    attr('col',C); 
    if E is not None: attr('em',E)
    m=bpy.data.materials.new(name); m.use_nodes=True; N=m.node_tree.nodes; L=m.node_tree.links; b=N['Principled BSDF']; a=N.new('ShaderNodeAttribute'); a.attribute_name='col'; L.new(a.outputs['Color'],b.inputs['Base Color']); b.inputs['Roughness'].default_value=rough; b.inputs['Specular IOR Level'].default_value=.2
    if E is not None: e=N.new('ShaderNodeAttribute'); e.attribute_name='em'; L.new(e.outputs['Color'],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=1
    if bump:
        g=N.new('ShaderNodeNewGeometry'); t=N.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=9; t.inputs['Detail'].default_value=6; L.new(g.outputs['Position'],t.inputs['Vector']); u=N.new('ShaderNodeBump'); u.inputs['Strength'].default_value=bump; u.inputs['Distance'].default_value=.12; L.new(t.outputs['Fac' if 'Fac' in t.outputs else 0],u.inputs['Height']); L.new(u.outputs['Normal'],b.inputs['Normal'])
    me.materials.append(m); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); return o
def water(level,deep,shallow,U,V,H,rough=.12):
    # a sheet whose colour goes by the depth under it
    ny,nx=H.shape; s=3; u=U[::s,::s]; v=V[::s,::s]; d=np.clip((level-H[::s,::s]),0,3); k=(1-np.exp(-d*2.2))[...,None]; foam=(ss(.16,.02,d)*(.4+.6*vn(u*4,v*4,77)))[...,None]
    C=lin(shallow)*(1-k)+lin(deep)*k; C=C*(.72+.56*fbm(u*.12+3,v*.2,71,5))[...,None]*(.93+.14*vn(u*1.1+fbm(u*.5,v*.5,8,3)*4,v*3.2,72))[...,None]; C=C*(1-foam*.75)+foam*.75*np.array([.8,.88,.9]); o=terrain(u,v,np.full_like(u,level),C,bump=.12,name='water',rough=rough); return o
def join(objs,name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0]; bpy.ops.object.join(); o=bpy.context.view_layer.objects.active; o.name=name; return o
def prim(kind,m,loc=(0,0,0),scale=(1,1,1),rot=(0,0,0),**k):
    getattr(bpy.ops.mesh,'primitive_'+kind+'_add')(location=loc,rotation=rot,**k); o=bpy.context.object; o.scale=scale; bpy.ops.object.transform_apply(location=False,rotation=True,scale=True); o.data.materials.append(m); return o
def rough_up(o,amt,s=1.7):
    n=len(o.data.vertices); c=np.empty(n*3); o.data.vertices.foreach_get('co',c); c=c.reshape(-1,3); k=1+amt*(vn(c[:,0]*s*3+9,c[:,1]*s*3+c[:,2]*s*4,5)*2-1); c*=k[:,None]; o.data.vertices.foreach_set('co',c.ravel()); o.data.update(); return o
def tree(name,leaf,leaf2,trunk='4a3524'):
    a=mat(name+'l',leaf); b=mat(name+'m',leaf2); t=mat(name+'t',trunk); L=[prim('cone',t,(0,0,.35),radius1=.1,radius2=.06,depth=.8,vertices=6)]
    for i,(x,y,z,r) in enumerate([(0,0,.95,.52),(.3,.12,.78,.36),(-.28,-.1,.8,.38),(.05,-.3,.75,.33),(-.05,.25,1.15,.34)]):
        L.append(rough_up(prim('ico_sphere',a if i%2 else b,(x,y,z),(r,r,r*.85),subdivisions=3),.22))
    return hide(join(L,name))
def pine(name,leaf,leaf2,trunk='3a2a20'):
    a=mat(name+'l',leaf); b=mat(name+'m',leaf2); t=mat(name+'t',trunk); L=[prim('cone',t,(0,0,.2),radius1=.09,radius2=.05,depth=.5,vertices=6)]
    for i in range(4): L.append(prim('cone',a if i%2 else b,(0,0,.5+i*.3),radius1=.46-.1*i,radius2=.02,depth=.55,vertices=9))
    return hide(join(L,name))
def dead(name,col):
    m=mat(name,col); L=[prim('cone',m,(0,0,.45),radius1=.08,radius2=.02,depth=1,vertices=5)]
    for i in range(5): a=i*2.4; L.append(prim('cone',m,(math.cos(a)*.17,math.sin(a)*.17,.5+.1*i),rot=(math.sin(a)*-.9,math.cos(a)*.9,0),radius1=.035,radius2=.008,depth=.5,vertices=4))
    return hide(join(L,name))
def shroom(name,cap,glow,g=1.5):
    m=mat(name+'c',cap,.55,emit=glow,es=g); s=mat(name+'s','dccfba'); d=mat(name+'d','f2e8dc'); L=[prim('cone',s,(0,0,.55),radius1=.17,radius2=.10,depth=1.2,vertices=9)]
    c=prim('uv_sphere',m,(0,0,1.08),(.56,.56,.34),segments=20,ring_count=12); v=c.data.vertices
    for q in v: q.co.z=max(q.co.z,-.07)
    L.append(c)
    for i in range(8): a=i*2.4; r=.10+.36*((i*.618)%1); L.append(prim('uv_sphere',d,(math.cos(a)*r,math.sin(a)*r,1.08+.34*math.sqrt(max(0,1-(r/.56)**2))),(.055+.03*(i%3),.055+.03*(i%3),.03),segments=8,ring_count=5))
    return hide(join(L,name))
def rock(name,col):
    return hide(rough_up(prim('ico_sphere',mat(name,col),(0,0,.1),(.5,.42,.4),subdivisions=3),.6,.9))
def hide(o): o.location=(0,0,-500); bpy.ops.object.transform_apply(location=False); o.data.polygons.foreach_set('use_smooth',np.zeros(len(o.data.polygons),bool)); return o
def scatter(proto,P,S,R,name):
    if not len(P): return
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(p) for p in P],[],[]); a=me.attributes.new('s','FLOAT','POINT'); a.data.foreach_set('value',np.asarray(S,np.float32)); a=me.attributes.new('r','FLOAT_VECTOR','POINT'); a.data.foreach_set('vector',np.stack([np.zeros(len(P)),np.zeros(len(P)),R],-1).astype(np.float32).ravel())
    o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); g=bpy.data.node_groups.new(name,'GeometryNodeTree'); g.interface.new_socket('Geometry',in_out='INPUT',socket_type='NodeSocketGeometry'); g.interface.new_socket('Geometry',in_out='OUTPUT',socket_type='NodeSocketGeometry'); N=g.nodes; L=g.links
    i=N.new('NodeGroupInput'); u=N.new('NodeGroupOutput'); p=N.new('GeometryNodeInstanceOnPoints'); ob=N.new('GeometryNodeObjectInfo'); ob.inputs['Object'].default_value=proto; ob.inputs['As Instance'].default_value=True
    sa=N.new('GeometryNodeInputNamedAttribute'); sa.data_type='FLOAT'; sa.inputs['Name'].default_value='s'; ra=N.new('GeometryNodeInputNamedAttribute'); ra.data_type='FLOAT_VECTOR'; ra.inputs['Name'].default_value='r'
    out=lambda n:[s for s in n.outputs if s.enabled and s.name=='Attribute'][0]
    L.new(i.outputs[0],p.inputs['Points']); L.new(ob.outputs['Geometry'],p.inputs['Instance']); L.new(out(sa),p.inputs['Scale']); L.new(out(ra),p.inputs['Rotation']); L.new(p.outputs[0],u.inputs[0]); md=o.modifiers.new('g','NODES'); md.node_group=g; return o
_g={}
PAINT={"plaster":("e6d6b8",0),"stone":("a39c92",0),"timber":("6b4a32",0),"leaf":("5b7d3a",0),"iron":("3a3840",0),"glass":("ffc070",2.2),"cloth":("c9563c",0)}
def glb(name,x,y,z,size,rot=0,emit=0,roof=None):
    """a model of the game's own, `size` units wide, standing at x,y,z"""
    src=name; name=name+(roof or '')
    if name not in _g:
        before=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=M+src+'.glb'); new=[o for o in bpy.data.objects if o not in before]; ms=[o for o in new if o.type=='MESH']; bpy.context.view_layer.update(); pts=np.array([o.matrix_world@Vector(c) for o in ms for c in o.bound_box]); lo=pts.min(0); hi=pts.max(0); col=bpy.data.collections.new(name); 
        if roof:
            for o in ms:
                for sl in o.material_slots:
                    k=sl.material.name.split('.')[0]
                    if k=='roof': kk='roof'+roof; c=(roof,0)
                    elif k in PAINT: kk='aw'+k; c=PAINT[k]
                    else: continue
                    sl.material=bpy.data.materials.get(kk) or mat(kk,c[0],.8,emit=c[0] if c[1] else None,es=c[1])
        for o in new:
            for c in list(o.users_collection): c.objects.unlink(o)
            col.objects.link(o)
        col.instance_offset=((lo[0]+hi[0])/2,(lo[1]+hi[1])/2,lo[2]); _g[name]=(col,max(hi[0]-lo[0],hi[1]-lo[1]),hi[2]-lo[2])
    col,w,h=_g[name]; e=bpy.data.objects.new(name,None); e.instance_type='COLLECTION'; e.instance_collection=col; e.location=(x,y,z); s=size/w; e.scale=(s,s,s); e.rotation_euler=(0,0,rot); bpy.context.collection.objects.link(e); return e
def render(out,W,H,samples=40,page=(100,62),sun=(3.6,'fff0d8'),sunrot=(48,0,-38),sky=('9db8dc',.75),exposure=0,look='AgX - Medium High Contrast'):
    sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=samples; sc.cycles.use_denoising=True; sc.cycles.max_bounces=4; sc.cycles.diffuse_bounces=2; sc.cycles.glossy_bounces=2; sc.cycles.use_adaptive_sampling=True; sc.cycles.adaptive_threshold=.03; sc.render.threads_mode='FIXED'; sc.render.threads=2
    c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=page[0]; c.clip_end=1000; o=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(o); cx,cy=page[0]/2,-page[1]/2*KY; d=200; o.location=(cx,cy-d*math.cos(EL),d*math.sin(EL)); o.rotation_euler=(math.pi/2-EL,0,0); sc.camera=o
    l=bpy.data.lights.new('s','SUN'); l.energy=sun[0]; l.color=tuple(lin(sun[1])); l.angle=.03; lo=bpy.data.objects.new('s',l); lo.rotation_euler=[math.radians(a) for a in sunrot]; bpy.context.collection.objects.link(lo)
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; b=w.node_tree.nodes['Background']; b.inputs[0].default_value=(*lin(sky[0]),1); b.inputs[1].default_value=sky[1]
    sc.view_settings.view_transform='AgX'; sc.view_settings.look=look; sc.view_settings.exposure=exposure; sc.render.resolution_x=W; sc.render.resolution_y=H; sc.render.image_settings.file_format='PNG'; sc.render.filepath=out; bpy.ops.render.render(write_still=True)
