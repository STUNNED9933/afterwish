# the logo's snow rabbit: sitting up a little, looking over at the wish-star; fur, not a drawing
import bpy, math, sys
from mathutils import Vector, Matrix
out=sys.argv[1]; RES=int(sys.argv[2]); SPP=int(sys.argv[3])
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; C=S.collection
def lin(h):
    c=[((h>>s)&255)/255 for s in (16,8,0)]; return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c)+(1,)
def mat(n,col,rough=.8,**k):
    m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=lin(col); b.inputs['Roughness'].default_value=rough
    for a,v in k.items(): b.inputs[a.replace('_',' ')].default_value=v
    return m
# body from metaballs, so that it is one skin
mb=bpy.data.metaballs.new('b'); mb.resolution=.045; mb.render_resolution=.04; mb.threshold=.35; o=bpy.data.objects.new('b',mb); C.objects.link(o)
def el(p,r,s=(1,1,1),rot=(0,0,0)):
    e=mb.elements.new(type='ELLIPSOID'); e.co=p; e.radius=r; e.size_x,e.size_y,e.size_z=s; e.stiffness=2.0
    from mathutils import Euler; e.rotation=Euler(rot).to_quaternion(); return e
# faces -x (left); y across. a loaf that sits up on its forepaws
el((.62,0,.80),1.02,(1.0,.88,.92)); el((.12,-.02,.98),.86,(.8,.80,.95),(0,-.3,0)); el((-.26,-.06,1.30),.64,(.74,.76,.85),(0,-.25,0))
HA=math.radians(60); HF=Vector((-math.cos(HA),-math.sin(HA),0)); HS=Vector((HF.y,-HF.x,0)); HC=Vector((-.52,-.12,1.98)) # the head: which way it looks, its side, its middle
def H(f,s_,z): return tuple(HC+HF*f+HS*s_+Vector((0,0,z)))
el(H(0,0,0),.80,(.92,.92,.86),(0,0,HA)); el(H(.40,0,-.17),.42,(.9,1.05,.72),(0,0,HA)); el(H(.47,.13,-.22),.25); el(H(.47,-.13,-.22),.25); el(H(.40,0,-.34),.22)
for s in (-1,1):
    el((.72,s*.5,.52),.62,(1.0,.55,.8)); el((.28,s*.56,.16),.36,(1.7,.62,.45)); el((-.40,s*.24-.03,.66),.28,(.66,.66,1.7),(0,.12,0)); el((-.50,s*.25-.05,.14),.25,(1.2,.8,.5)); el(H(.16,s*.40,-.20),.40,(.85,.8,.8))
bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o); body=bpy.data.objects.new('body',me); C.objects.link(body)
for p in me.polygons: p.use_smooth=True
SKIN=mat('skin',0xf2f4fb,.9); me.materials.clear(); me.materials.append(SKIN); sm=body.modifiers.new('sm','SMOOTH'); sm.factor=.5; sm.iterations=6
FUR=mat('fur',0xfdfdff,.7,Sheen_Weight=.4,Emission_Strength=.07); FUR.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value=(.75,.85,1,1)
def hair(o,count,length,child=30,clump=.3,rough=.03,mat_=FUR):
    o.data.materials.append(mat_); p=o.modifiers.new('h','PARTICLE_SYSTEM').particle_system; s=p.settings; s.type='HAIR'; s.count=count; s.hair_length=length; s.hair_step=5; s.material=len(o.data.materials); s.child_type='INTERPOLATED'; s.rendered_child_count=child; s.child_percent=2; s.clump_factor=clump; s.clump_shape=.3; s.roughness_1=rough; s.roughness_2=rough; s.roughness_endpoint=rough; s.root_radius=1; s.tip_radius=.12; s.radius_scale=.0055
    s.tangent_factor=0; s.object_align_factor=(length*.55,0,-length*.35); s.length_random=.4; return p
hair(body,5200,.13)
# ears: a leaf each, cupped; the near one up, the far one turned a little back
def ear(s,base,rot,L=1.25,W=.27):
    n=14; m=9; v=[];f=[]
    for i in range(n+1):
        t=i/n; w=W*(math.sin(math.pi*min(1,t*.92+.10))**.75)*(1-.25*t); 
        for j in range(m+1):
            u=-1+2*j/m; v.append((u*w,.30*w*(1-u*u)*-1.4+.10*t*t,t*L))
    for i in range(n):
        for j in range(m): a=i*(m+1)+j; f.append((a,a+1,a+m+2,a+m+1))
    me=bpy.data.meshes.new('ear'); me.from_pydata(v,[],f); 
    for p in me.polygons: p.use_smooth=True
    e=bpy.data.objects.new('ear',me); C.objects.link(e); e.location=base; e.rotation_euler=rot; me.materials.append(SKIN); so=e.modifiers.new('s','SOLIDIFY'); so.thickness=.05; so.offset=1
    inn=bpy.data.objects.new('in',me.copy()); C.objects.link(inn); inn.location=base; inn.rotation_euler=rot; inn.scale=(.62,.8,.86); inn.data.materials.clear(); inn.data.materials.append(mat('in%d'%s,0xf0a8ba,.8,Subsurface_Weight=.3,Emission_Strength=.12)); inn.data.materials[0].node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value=(1,.45,.55,1); q=Matrix.Rotation(rot[2],3,'Z')@Matrix.Rotation(rot[1],3,'Y')@Matrix.Rotation(rot[0],3,'X'); inn.location=Vector(base)+q@Vector((0,-.10,.06))
    hair(e,900,.07,26,.2)
def eb(s_): return H(-.06,s_*.27,.50)
YAW=math.atan2(HF.y,HF.x)+math.pi/2
ear(-1,eb(-1),(.10,.24,YAW),1.42,.30); ear(1,eb(1),(.20,-.40,YAW),1.34,.29)
# tail
bpy.ops.mesh.primitive_uv_sphere_add(radius=.25,location=(1.52,0,.62)); t=bpy.context.object; t.data.materials.append(SKIN); hair(t,900,.17,30,.15,.05)
def ball(p,r,m,sc=(1,1,1),rot=(0,0,0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=20,radius=r,location=p,rotation=rot); b=bpy.context.object; b.scale=sc; b.data.materials.append(m); bpy.ops.object.shade_smooth(); return b
EYE=mat('eye',0x2a1430,.05,Coat_Weight=1); GL=mat('gl',0xffffff,.2,Emission_Strength=3); GL.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value=(1,1,1,1); IR=mat('ir',0xd0476e,.1,Coat_Weight=1,Emission_Strength=.25); IR.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value=(.9,.15,.32,1)

bpy.context.view_layer.update(); from mathutils.bvhtree import BVHTree
bv=BVHTree.FromPolygons([body.matrix_world@v.co for v in me.vertices],[p.vertices for p in me.polygons]) if False else BVHTree.FromObject(body,bpy.context.evaluated_depsgraph_get())
def on(f,s_,z): # where a line from the middle of the head, this way, comes out of it
    d=(HF*f+HS*s_+Vector((0,0,z))).normalized(); h=bv.ray_cast(HC+d*3,-d); return h[0],h[1]
def disc(p,n,r,m,out=0,flat=.42,tall=1.12):
    q=n.to_track_quat('Z','Y'); b=ball(p+n*out,r,m); b.rotation_euler=q.to_euler(); b.scale=(1,tall,flat); return b
RIM=mat('rim',0x3a2038,.5)
for s in (-1,1):
    p,n=on(.86,s*.52,-.03); n=(n*.55+(HF*.86+HS*s*.52).normalized()*.45).normalized(); disc(p,n,.182,RIM,-.012,.42); disc(p,n,.165,IR,.012,.46); disc(p+Vector((0,0,-.004)),n,.112,EYE,.052,.42,1.18)
    up=Vector((0,0,1)); sd=n.cross(up).normalized(); disc(p+up*.060-sd*.042,n,.042,GL,.092,.35,1.15); disc(p-up*.058+sd*.044,n,.021,GL,.090,.4)
p,n=on(1,0,-.36); disc(p,n,.060,mat('nose',0xf08aa0,.35),.03,.7,.75)
W=mat('wh',0xffffff,.4)
def line(P,r,m):
    cu=bpy.data.curves.new('w','CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; sp=cu.splines.new('NURBS'); sp.points.add(len(P)-1); sp.use_endpoint_u=True; sp.order_u=3
    for i,q in enumerate(P): sp.points[i].co=(*q,1)
    w=bpy.data.objects.new('w',cu); C.objects.link(w); cu.materials.append(m)
MO=mat('mo',0x8a4a62,.6); a=[on(1,x,z) for x,z in ((-.17,-.56),(-.09,-.60),(0,-.50),(.09,-.60),(.17,-.56))]; line([q+n_*.045 for q,n_ in a],.009,MO)
for s in (-1,1):
    p,n=on(.9,s*.30,-.42)
    for k in (-1,0,1): line([p+n*.03,p+n*.18+HS*s*.22+Vector((0,0,.03*k)),p+n*.14+HS*s*.50+Vector((0,0,.11*k-.02))],.0045,W)
    p,n=on(.72,s*.62,-.36); b=ball(p,.11,mat('ck%d'%s,0xffb8c8,.9,Alpha=.55)); b.rotation_euler=n.to_track_quat('Z','Y').to_euler(); b.scale=(1.2,.8,.5)
# light: a cold rim from behind, the star's gold from up left
wd=bpy.data.worlds.new('w'); S.world=wd; wd.use_nodes=True; wd.node_tree.nodes['Background'].inputs[0].default_value=(.55,.66,.95,1); wd.node_tree.nodes['Background'].inputs[1].default_value=.34
def area(p,to,e,size,col):
    L=bpy.data.lights.new('a','AREA'); L.energy=e; L.size=size; L.color=col; o=bpy.data.objects.new('a',L); C.objects.link(o); o.location=p; o.rotation_euler=(Vector(to)-Vector(p)).to_track_quat('-Z','Y').to_euler()
area((-3.2,-4.6,5.2),(0,0,1.3),330,1.8,(1,.94,.84)); area((3.5,3.5,3.5),(0,0,1.4),420,1.6,(.62,.8,1)); area((-4,2,1.5),(0,0,1.4),90,2,(1,.72,.8))
c=bpy.data.cameras.new('c'); c.lens=70; co=bpy.data.objects.new('c',c); C.objects.link(co); S.camera=co; eye=Vector((-2.6,-9.4,2.9)); to=Vector((.20,0,1.72)); co.location=eye; co.rotation_euler=(to-eye).to_track_quat('-Z','Y').to_euler()
S.render.engine='CYCLES'; S.cycles.device='CPU'; S.cycles.samples=SPP; S.cycles.use_denoising=True; S.cycles.max_bounces=6; S.render.film_transparent=True; S.render.resolution_x=int(RES*.92); S.render.resolution_y=RES; S.view_settings.view_transform='Khronos PBR Neutral'; S.render.image_settings.file_format='PNG'; S.render.image_settings.color_mode='RGBA'; S.render.filepath=out; bpy.ops.render.render(write_still=True)
