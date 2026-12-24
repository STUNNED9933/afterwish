# the snow rabbit, as a girl: a painted figure. White hair that goes ice blue at its ends, the logo rabbit's ruby eyes, a midnight cape edged with fur, the wish-star at her throat
import bpy, math, sys, random
from mathutils import Vector, Matrix, Euler
import numpy as np
out=sys.argv[1]; RES=int(sys.argv[2]); SPP=int(sys.argv[3]); VIEW=sys.argv[4] if len(sys.argv)>4 else 'hero'
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; C=S.collection; R=random.Random(4); T=math.tau
def lin(h):
    c=[((h>>s)&255)/255 for s in (16,8,0)]; return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c)
def mat(n,col,rough=.5,vc=False,bump=0,**k):
    m=bpy.data.materials.new(n); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*lin(col),1); b.inputs['Roughness'].default_value=rough
    for a,v in k.items(): b.inputs[a.replace('_',' ')].default_value=v
    if vc: a=nt.nodes.new('ShaderNodeVertexColor'); a.layer_name='C'; nt.links.new(a.outputs[0],b.inputs['Base Color'])
    if bump: t=nt.nodes.new('ShaderNodeTexCoord'); no=nt.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=60; bu=nt.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=bump; bu.inputs['Distance'].default_value=.02; nt.links.new(t.outputs['Object'],no.inputs['Vector']); nt.links.new(no.outputs['Fac'],bu.inputs['Height']); nt.links.new(bu.outputs['Normal'],b.inputs['Normal'])
    return m
def mesh(v,f,m,sub=1,cols=None,name='m'):
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(p) for p in v],[],f); o=bpy.data.objects.new(name,me); C.objects.link(o); me.materials.append(m)
    for p in me.polygons: p.use_smooth=True
    if cols is not None: a=me.color_attributes.new('C','FLOAT_COLOR','POINT'); a.data.foreach_set('color',[c for q in cols for c in (*q,1)])
    if sub: s=o.modifiers.new('s','SUBSURF'); s.levels=s.render_levels=sub
    return o
def ball(p,r,m,sc=(1,1,1),rot=(0,0,0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40,ring_count=24,radius=r,location=p,rotation=rot); b=bpy.context.object; b.scale=sc; b.data.materials.append(m); bpy.ops.object.shade_smooth(); return b
def cr(P,n):
    P=[Vector(p) for p in P]; Q=[P[0]*2-P[1]]+P+[P[-1]*2-P[-2]]; o=[]
    for i in range(1,len(Q)-2):
        for k in range(n): t=k/n; a,b,c,d=Q[i-1:i+3]; o.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return o+[P[-1]]
def swept(P,wid,thk,m,up=None,cols=None,n=8,seg=10,flat=1.0,cap=True,ridge=0):
    """a lock, a sleeve, an ear: a section swept down a curve. wid, thk: functions of t; up: the way its thickness looks (or out from the head)"""
    Q=cr(P,n); L=len(Q)-1; v=[];f=[];cc=[]
    for i,q in enumerate(Q):
        t=i/L; tg=(Q[min(L,i+1)]-Q[max(0,i-1)]).normalized(); u=(up(q) if callable(up) else Vector(up or (0,-1,0))); u=(u-tg*u.dot(tg)).normalized(); s=tg.cross(u); w,h=wid(t),thk(t)
        for k in range(seg): a=k/seg*T; ca,sa=math.cos(a),math.sin(a); rr=1+ridge*math.cos(a*6); v.append(q+s*ca*w*rr+u*sa*h*rr); 
        if cols: cc+=[cols(t)]*seg
    for i in range(L):
        for k in range(seg): a=i*seg+k; b=i*seg+(k+1)%seg; f.append((a,b,b+seg,a+seg))
    f.append(tuple(range(seg))[::-1]); f.append(tuple(L*seg+k for k in range(seg))); return mesh(v,f,m,1,cc if cols else None)
def lathe(prof,m,seg=64,fold=None,a0=0,a1=T,sub=1,solid=0,off=(0,0,0),sq=1):
    n=seg if a1-a0<T-.01 else seg; full=a1-a0>T-.01; v=[];f=[]; w=n if full else n+1
    for j,(r,z) in enumerate(prof):
        t=j/(len(prof)-1)
        for i in range(w): a=a0+(a1-a0)*i/n; k=1+(fold(a,t) if fold else 0); v.append((off[0]+math.cos(a)*r*k,off[1]+math.sin(a)*r*k*sq,off[2]+z))
    for j in range(len(prof)-1):
        for i in range(n): a=j*w+i; b=j*w+((i+1)%w if full else i+1); f.append((a,b,b+w,a+w))
    o=mesh(v,f,m,0)
    if solid: s=o.modifiers.new('so','SOLIDIFY'); s.thickness=solid; s.offset=1
    if sub: s=o.modifiers.new('s','SUBSURF'); s.levels=s.render_levels=sub
    return o
def hair(o,m,count,length,child=26,clump=.25,rough=.05,rad=.006,grav=0):
    o.data.materials.append(m); p=o.modifiers.new('h','PARTICLE_SYSTEM').particle_system; s=p.settings; s.type='HAIR'; s.count=count; s.hair_length=length; s.hair_step=5; s.material=len(o.data.materials); s.child_type='INTERPOLATED'; s.rendered_child_count=child; s.child_percent=2; s.clump_factor=clump; s.roughness_1=rough; s.roughness_2=rough; s.roughness_endpoint=rough; s.root_radius=1; s.tip_radius=.15; s.radius_scale=rad; s.length_random=.4
    if grav: s.object_align_factor=(0,0,-length*grav)
SKIN=mat('skin',0xffe3d6,.42,Subsurface_Weight=.22,Subsurface_Scale=.12); SKIN.node_tree.nodes['Principled BSDF'].inputs['Subsurface Radius'].default_value=(1,.35,.25)
FURM=mat('furm',0xffffff,.8,Emission_Strength=.10); FURM.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value=(.86,.92,1,1); UND=mat('und',0xe8edf8,.9)
HAIR=mat('hair',0xffffff,.34,vc=True,Coat_Weight=.25,Coat_Roughness=.25,Emission_Strength=0); CAPE=mat('cape',0x26305e,.72,Sheen_Weight=.5,bump=.25); LIN=mat('lin',0xb9c9ef,.6); DRESS=mat('dress',0xf7f3f0,.7,Sheen_Weight=.3,bump=.15); GOLD=mat('gold',0xf0bf55,.22,Metallic=1); BOOT=mat('boot',0x7a4a38,.45,bump=.2); TIGHT=mat('tight',0x39406e,.7,Sheen_Weight=.4); MIT=mat('mit',0xd9566a,.85,Sheen_Weight=.6,bump=.5); PINK=mat('pink',0xf5a9ba,.7,Subsurface_Weight=.2)
STAR=mat('star',0xfff0c0,.3,Emission_Strength=3.2); STAR.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value=(1,.80,.36,1); ICE=(.50,.70,1.0); WH=(.93,.95,1.0)
def hc(t,k=1.0): g=max(0,(t-.45)/.55)**1.3*k; return tuple(a*(1-g)+b*g for a,b in zip(WH,(.34,.58,.98)))
UP=.42; HZ=3.72+UP; HC=Vector((0,0,HZ)) # the head's middle; its radius is about 1
# ---- the head
v=[];f=[]; ns,nr=72,48
for j in range(nr+1):
    ph=math.pi*j/nr
    for i in range(ns):
        a=T*i/ns; x,y,z=math.sin(ph)*math.cos(a),math.sin(ph)*math.sin(a),math.cos(ph); t=max(0,-z)
        w=1-.40*t**1.7; x*=1.0*w; y*=(.94 if y<0 else .98)*(1-.22*t**1.5) ; z*=.98 if z>0 else .93
        if y<0: y-=.06*math.exp(-((z+.80)/.22)**2-(x/.26)**2); y+=.05*math.exp(-((z+.18)/.22)**2-((abs(x)-.42)/.24)**2)
        v.append(HC+Vector((x,y,z)))
for j in range(nr):
    for i in range(ns): a=j*ns+i; b=j*ns+(i+1)%ns; f.append((a,a+ns,b+ns,b))
FACE=mat('face',0xffe3d6,.42,Subsurface_Weight=.22,Subsurface_Scale=.12); FACE.node_tree.nodes['Principled BSDF'].inputs['Subsurface Radius'].default_value=(1,.35,.25)
nt=FACE.node_tree; tx=nt.nodes.new('ShaderNodeTexImage'); tx.image=bpy.data.images.load('/tmp/work/rabbit/face.png'); tx.extension='CLIP'; mx=nt.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.inputs[6].default_value=(*lin(0xffe3d6),1); nt.links.new(tx.outputs['Alpha'],mx.inputs[0]); nt.links.new(tx.outputs['Color'],mx.inputs[7]); b=nt.nodes['Principled BSDF']; nt.links.new(mx.outputs[2],b.inputs['Base Color']); nt.links.new(mx.outputs[2],b.inputs['Emission Color']); em=nt.nodes.new('ShaderNodeMath'); em.operation='MULTIPLY'; em.inputs[1].default_value=.38; nt.links.new(tx.outputs['Alpha'],em.inputs[0]); nt.links.new(em.outputs[0],b.inputs['Emission Strength'])
hd=mesh(v,f,FACE,1); uv=hd.data.uv_layers.new(name='UV'); 
for l in hd.data.loops: p=Vector(v[l.vertex_index])-HC; uv.data[l.index].uv=(p.x/2.4+.5,p.z/2.4+.5) if p.y<.1 else (0,0)
# ---- the hair: a cap, then locks laid over it
def capm():
    v=[];f=[];cc=[]; n,m_=64,26
    for j in range(m_+1):
        ph=math.pi*.62*j/m_
        for i in range(n): a=T*i/n; r=1.075; y=math.sin(ph)*math.sin(a); lim=1 if y>-.15 else 1; v.append(HC+Vector((math.sin(ph)*math.cos(a)*r,(y*r+.05)*1.0,math.cos(ph)*r*1.0+.02))); cc.append(WH)
    for j in range(m_):
        for i in range(n):
            a=j*n+i; b=j*n+(i+1)%n; p=v[a]-HC
            if p.y<-.45 and p.z<.62: continue
            if p.y<-.1 and p.z<.30: continue
            f.append((a,a+n,b+n,b))
    return mesh(v,f,HAIR,1,cc)
capm(); out_=lambda q:(q-HC-Vector((0,.0,-.1))).normalized()
def lock(P,w,h,tip=.9,up=out_,ice=1.0,root=.55): 
    P=[HC+Vector(p) for p in P]; sh=R.uniform(.90,1.0); return swept(P,lambda t:max(.004,w*(root+(1-root)*min(1,t*3.2))*(1-max(0,(t-.45)/.55)**1.55)),lambda t:max(.004,h*(.8+.2*min(1,t*3))*(1-max(0,(t-.5)/.5)**1.6)),HAIR,up,lambda t:tuple(c*q for c,q in zip(hc(t,ice),(sh*(.80+.20*min(1,t*2.6)),sh*(.84+.16*min(1,t*2.6)),1))),9,14,ridge=.08)
# bangs: from the crown, falling over the brow; swept to her left, one stray
for x0,x1,z1,w,b in ((-.06,-.10,.02,.24,.0),(-.16,-.40,-.02,.25,-.05),(.10,.22,.06,.24,.03),(-.28,-.70,-.16,.24,-.1),(.24,.52,.02,.24,.08),(.36,.80,-.22,.22,.1),(.0,.04,.12,.17,0)):
    y1=-math.sqrt(max(.05,1.10**2-x1*x1*.95-z1*z1*.4))-.02; lock([(x0*.6,-.22,1.09),(x0*1.15,-.72,.92),((x0*.5+x1*.62)+b*.4,-1.02,.52),(x1*.96+b*.2,y1,z1+.17),(x1*1.02+b*.5,y1+.03,z1-.12)],w,.085,ice=.35)
# beside the face, down to the collar
for s in (-1,1):
    lock([(s*.34,-.30,1.03),(s*.92,-.52,.62),(s*1.07,-.50,-.05),(s*.95,-.56,-.62),(s*.86,-.66,-1.10),(s*.98,-.70,-1.42)],.21,.10); lock([(s*.42,-.10,1.03),(s*1.05,-.16,.52),(s*1.17,-.12,-.20),(s*1.10,-.20,-.80),(s*1.20,-.24,-1.30)],.26,.12); lock([(s*.5,-.38,.95),(s*1.0,-.62,.40),(s*.99,-.70,-.10),(s*.90,-.76,-.46),(s*.98,-.80,-.72)],.115,.06,ice=.7)
# behind: long, loose, to the hips, flicking out at the ends
for k in range(15):
    a=math.pi*(-.04+1.08*k/14); ca,sa=math.cos(a),math.sin(a); L=2.55+.25*math.sin(k*2.1); fl=.34+.12*math.sin(k*1.7); lock([(ca*.35,sa*.35+.02,1.05),(ca*.98,sa*.98+.03,.50),(ca*1.13,sa*1.12+.05,-.25),(ca*1.05,sa*1.06+.08,-1.05),(ca*(1.12),sa*1.12+.12,-1.05-(L-1.05)*.55),(ca*(1.12+fl),sa*(1.12+fl)+.14,-L)],.30+.03*math.sin(k),.13)
# a small braid on her right, tied with a star
bx=[HC+Vector(p) for p in ((-.80,-.62,.36),(-1.02,-.66,-.10),(-1.05,-.72,-.62),(-.98,-.86,-1.12),(-.90,-.98,-1.52))]; Q=cr(bx,6)
for i in range(0,len(Q)-2):
    t=i/(len(Q)-2); r=.155*(1-.35*t); d=(Q[i+1]-Q[i]).normalized()
    for s in (-1,1): ball(Q[i]+Vector((s*.055,-.01,0)),r,HAIR if False else mat('br%d%d'%(i,s+1),0xffffff,.36),(.62,.6,.95),(0,s*.75,0)).data.materials[0].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(*hc(.2+t*.55),1)
lockend=Q[-2]; ball(lockend,.10,GOLD,(1,1,.6)); 
for s in (-1,0,1): swept([lockend,lockend+Vector((s*.10,-.02,-.16)),lockend+Vector((s*.13,0,-.36))],lambda t:.075*(1-t*.95),lambda t:.05*(1-t*.95),HAIR,(0,-1,0),lambda t:hc(.75+t*.25),6)
def star(c,r,m,n=(0,-1,0),pts=4,q=.36,th=.05,rot=0):
    n=Vector(n).normalized(); X=Vector((0,0,1)).cross(n).normalized(); Y=n.cross(X); v=[Vector(c)+n*th,Vector(c)-n*th]; k=pts*2
    for i in range(k): a=rot+T*i/k; rr=r if i%2==0 else r*q; v.append(Vector(c)+(X*math.sin(a)+Y*math.cos(a))*rr)
    f=[]
    for i in range(k): f+= [(0,2+i,2+(i+1)%k),(1,2+(i+1)%k,2+i)]
    me=bpy.data.meshes.new('st'); me.from_pydata(v,[],f); o=bpy.data.objects.new('st',me); C.objects.link(o); me.materials.append(m); bv=o.modifiers.new('b','BEVEL'); bv.width=.012; bv.segments=2; return o
star(lockend+Vector((0,-.13,.0)),.16,STAR,(0,-1,.1)); star(HC+Vector((.80,-1.20,.60)),.25,STAR,(.50,-.84,.25),rot=.2); star(HC+Vector((1.03,-1.03,.30)),.12,GOLD,(.72,-.7,.1),rot=.5)
# ---- the ears: tall, furred, one bent at its tip
def ear(s,P,W):
    P=[HC+Vector(p) for p in P]; up=Vector((s*.10,-1,0)); wf=lambda t:W*(.55+.45*math.sin(min(1,t*1.5)*math.pi/2))*(1-max(0,(t-.50)/.50)**2.2)+.004; e=swept(P,wf,lambda t:.095*(1-.6*t),UND,up,None,9,14); hair(e,FURM,1500,.075,24,.2,.03,.0055); swept([p+up*.098-Vector((0,0,-.05 if i==0 else 0)) for i,p in enumerate(P)],lambda t:wf(t)*.56,lambda t:.035*(1-.6*t),PINK,up,None,9,12)
ear(-1,[(-.40,.02,.92),(-.52,.02,1.45),(-.62,.05,2.0),(-.66,.10,2.62)],.245); ear(1,[(.40,.02,.92),(.58,.02,1.42),(.78,.0,1.92),(1.12,-.08,2.22),(1.46,-.22,2.10)],.245)
# her head a little on one side
tilt=bpy.data.objects.new('tilt',None); C.objects.link(tilt); tilt.location=HC+Vector((0,0,-.7)); bpy.context.view_layer.update()
for o in list(C.objects):
    if o is not tilt and o.parent is None: o.parent=tilt; o.matrix_parent_inverse=tilt.matrix_world.inverted()
tilt.rotation_euler=(.03,-.075,.10)
# ---- the body: about two of her heads
NZ=HZ-.93
swept([(0,.02,NZ+.25),(0,.03,NZ-.12)],lambda t:.20,lambda t:.19,SKIN,(0,-1,0))
fold=lambda a,t:.055*t*math.cos(a*11)+.02*t*math.cos(a*5+1)
body0=set(C.objects)
lathe([(.18,2.74),(.40,2.62),(.44,2.35),(.37,2.08),(.46,1.88),(.68,1.55),(.84,1.22),(.88,1.10)],DRESS,96,fold,solid=.03); lathe([(.56,1.42),(.74,1.16),(.82,.98),(.84,.94)],LIN,96,lambda a,t:.06*t*math.cos(a*16),solid=.02)
hem=lathe([(.86,1.02),(.94,1.07),(.95,1.15),(.87,1.18),(.83,1.10),(.86,1.02)],UND,64,lambda a,t:.055*math.cos(a*11)); hair(hem,FURM,2600,.10,24,.2,.05)
lathe([(.395,2.16),(.425,2.11),(.41,2.04),(.39,2.02)],BOOT,64); ball((0,-.425,2.09),.075,GOLD,(1,.4,1))
for z in (2.42,2.28): ball((0,-.475,z),.035,GOLD,(1,.6,1))
# the cape, open down the front
cz=2.80; cf=lambda a,t:.05*t*math.cos(a*9)+.015*t*math.cos(a*4)
A0,A1=-math.pi/2+.36,-math.pi/2+T-.36
lathe([(.26,cz),(.52,cz-.09),(.70,cz-.36),(.83,cz-.72),(.92,cz-1.0),(.95,cz-1.08)],CAPE,90,cf,A0,A1,solid=.035); lathe([(.25,cz-.02),(.50,cz-.11),(.67,cz-.38),(.80,cz-.72),(.89,cz-1.0),(.92,cz-1.06)],LIN,90,cf,A0+.02,A1-.02)
def trim(P,r,count,L=.11): t=swept(P,lambda t:r,lambda t:r,UND,(0,0,1),None,4,10); hair(t,FURM,count,L,26,.2,.06,.0058); return t
trim([(math.cos(a)*(.955*(1+cf(a,1))),math.sin(a)*(.955*(1+cf(a,1))),cz-1.08) for a in [A0+(A1-A0)*i/44 for i in range(45)]],.075,3600)
for a in (A0,A1): trim([(math.cos(a)*r*(1+cf(a,t)),math.sin(a)*r*(1+cf(a,t))-.02,z) for r,z,t in ((.34,cz-.04,0),(.54,cz-.11,.2),(.71,cz-.38,.4),(.84,cz-.72,.7),(.95,cz-1.07,1))],.062,1100,.095)
trim([(math.cos(a)*.40,math.sin(a)*.38,cz+.03-.05*math.cos(a+math.pi/2)) for a in [T*i/20-math.pi/2+.2 for i in range(19)]]+[(math.cos(-math.pi/2-.02)*.40,-.40,cz-.03)],.125,2600,.15)
star((0,-.62,cz-.10),.20,STAR,(0,-1,.25),5,.46,.06)
for s in (-1,1): swept([(s*.03,-.60,cz-.16),(s*.10,-.64,cz-.34),(s*.07,-.66,cz-.54)],lambda t:.022,lambda t:.022,GOLD,(0,-1,0)); ball((s*.07,-.67,cz-.60),.075,UND); hair(bpy.context.object,FURM,260,.055,22)
# arms: one on her hip under the cape's edge, one held up with a snowball-sized light
def arm(P,r0,r1,m,mit,mr=.19):
    swept(P,lambda t:r0+(r1-r0)*t,lambda t:r0+(r1-r0)*t,m,(0,-1,0),None,8,12); e=Vector(P[-1]); d=(e-Vector(P[-2])).normalized(); c=swept([e-d*.03,e+d*.09],lambda t:r1+.035,lambda t:r1+.035,UND,(0,-1,0) if abs(d.y)<.9 else (0,0,1)); hair(c,FURM,700,.075,24); h=e+d*.22; ball(h,mr,mit,(1,.88,1.05)); return h,d
h,d=arm([(.55,-.10,2.52),(.86,-.34,2.24),(1.02,-.62,2.22),(1.06,-.82,2.42)],.155,.125,DRESS,MIT); ball(h+Vector((-.15,-.05,.03)),.075,MIT,(1,1,1.4)); 
L=h+Vector((-.02,-.02,.50)); star(L,.27,STAR,(0,-1,.05),4,.34,.09); 
for i in range(9): a=i*2.4; ball(L+Vector((math.cos(a)*(.34+.05*(i%3)),-.05*math.sin(a),math.sin(a)*(.32+.06*(i%2)))),.016+.008*(i%3),STAR)
h,d=arm([(-.55,-.10,2.52),(-.88,-.20,2.20),(-1.10,-.34,1.92),(-1.24,-.46,1.72)],.155,.125,DRESS,MIT); ball(h+Vector((.10,-.10,.05)),.07,MIT,(1,1,1.3))
lp=h+Vector((-.02,-.10,-.14)); bpy.ops.mesh.primitive_torus_add(major_radius=.11,minor_radius=.014,location=lp,rotation=(math.pi/2,0,.3)); bpy.context.object.data.materials.append(GOLD)
GLASS=mat('glass',0xffe0a0,.35,Emission_Strength=2.2); GLASS.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value=(1,.66,.26,1); q=lp+Vector((0,0,-.12))
lathe([(.02,0),(.05,-.01),(.19,-.10),(.21,-.13),(.17,-.15)],GOLD,6,off=q,sub=0); lathe([(.15,-.14),(.165,-.28),(.14,-.42)],GLASS,6,off=q,sub=0); lathe([(.17,-.41),(.19,-.44),(.17,-.49),(.05,-.50)],GOLD,6,off=q,sub=0)
for k in range(6): a=T*k/6; swept([q+Vector((math.cos(a)*.158,math.sin(a)*.158,-.14)),q+Vector((math.cos(a)*.172,math.sin(a)*.172,-.28)),q+Vector((math.cos(a)*.148,math.sin(a)*.148,-.42))],lambda t:.012,lambda t:.012,GOLD,(0,-1,.1),None,3,6)
PL=bpy.data.lights.new('p','POINT'); PL.energy=18; PL.color=(1,.66,.30); PL.shadow_soft_size=.12; po=bpy.data.objects.new('p',PL); C.objects.link(po); po.location=q+Vector((0,-.30,-.28))
# legs and boots, a step out
for o in list(C.objects):
    if o not in body0 and o.type in('MESH','LIGHT') and o.parent is None: o.location.z+=UP
if True:
  for s,y,rz in ((-1,.02,-.20),(1,-.14,.26)):
    swept([(s*.24,.02,1.25+UP),(s*.235,y*.4,1.02),(s*.25,y,.52)],lambda t:.205-.055*t,lambda t:.205-.055*t,TIGHT,(0,-1,0),None,6,12); swept([(s*.25,y,.78),(s*.25,y,.44),(s*.25,y,.12)],lambda t:.180-.012*math.sin(t*3.1),lambda t:.185-.012*math.sin(t*3.1),BOOT,(0,-1,0),None,6,14); q=Matrix.Rotation(rz,3,'Z')@Vector((0,-.17,0)); ball((s*.25+q.x,y+q.y,.13),.205,BOOT,(.86,1.36,.64),(0,0,rz)); ball((s*.25+q.x*.8,y+q.y*.8,.03),.20,mat('sole%d'%s,0x3c2620,.7),(.90,1.40,.16),(0,0,rz)); c=lathe([(.195,.74),(.235,.78),(.235,.86),(.195,.90),(.17,.82),(.195,.74)],UND,32,off=(s*.25,y,0)); hair(c,FURM,800,.075,24)
    ball((s*.25+q.x*.35,y-.205,.70),.05,UND); hair(bpy.context.object,FURM,160,.04,20)
# tail
ball((0,.98,1.62+UP),.22,UND); hair(bpy.context.object,FURM,900,.16,28,.15,.06)
# ---- light and lens
W=bpy.data.worlds.new('w'); S.world=W; W.use_nodes=True; W.node_tree.nodes['Background'].inputs[0].default_value=(.66,.76,1,1); W.node_tree.nodes['Background'].inputs[1].default_value=.50
def area(p,to,e,size,col):
    L=bpy.data.lights.new('a','AREA'); L.energy=e; L.size=size; L.color=col; o=bpy.data.objects.new('a',L); C.objects.link(o); o.location=p; o.rotation_euler=(Vector(to)-Vector(p)).to_track_quat('-Z','Y').to_euler()
area((-4.2,-6.5,7.5),(0,0,2.8),560,1.8,(1,.94,.87)); area((5,4,5.5),(0,0,3),700,2,(.62,.80,1)); area((-5,3.5,3),(0,0,2.6),260,2,(.85,.80,1)); area((1.2,-8,3.6),(0,0,3.9),240,2.6,(1,.95,.93)); area((-3,-5,.6),(0,0,1.6),70,3,(1,.82,.70))
c=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',c); C.objects.link(co); S.camera=co; c.lens=78
eye,to,ar=({'hero':((-2.2,-16.4,4.2),(.05,0,3.16),.76),'face':((-1.0,-9.5,4.6),(0,0,4.2),1.0),'back':((6,13,5),(0,0,2.9),.78)})[VIEW]; co.location=eye; co.rotation_euler=(Vector(to)-Vector(eye)).to_track_quat('-Z','Y').to_euler()
S.render.engine='CYCLES'; S.cycles.device='CPU'; S.cycles.samples=SPP; S.cycles.use_denoising=True; S.cycles.max_bounces=6; S.render.film_transparent=True; S.render.resolution_x=int(RES*ar); S.render.resolution_y=RES; S.view_settings.view_transform='Khronos PBR Neutral'; S.render.image_settings.file_format='PNG'; S.render.image_settings.color_mode='RGBA'; S.render.filepath=out; bpy.ops.render.render(write_still=True)
