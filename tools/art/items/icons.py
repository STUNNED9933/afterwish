# (2.52.0) A picture for every thing a hero can hold or buy. Ko Ko: "there needs to be icons for all the items from the shop so players can visualize the items and
# remember them". Small things modelled here and lit like the gear's own pictures. python3 tools/art/items/icons.py OUT [only,these]   (needs bpy 5)
import bpy, math, sys, os, random
from mathutils import Vector
OUT=sys.argv[-2] if len(sys.argv)>2 else sys.argv[-1]; ONLY=set(sys.argv[-1].split(',')) if len(sys.argv)>2 else None; os.makedirs(OUT,exist_ok=True)
def lin(h):
    c=[int(h[i:i+2],16)/255 for i in(0,2,4)]; return tuple(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in c)
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; S.render.engine='CYCLES'; S.cycles.samples=40; S.cycles.use_denoising=True; S.cycles.max_bounces=5; S.render.film_transparent=True; S.render.resolution_x=S.render.resolution_y=256; S.render.threads_mode='FIXED'; S.render.threads=2; S.view_settings.view_transform='Standard'; S.view_settings.exposure=-.35
    w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.32,.38,.55,1); w.node_tree.nodes['Background'].inputs[1].default_value=.55
    c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=2.12; o=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(o); e=math.radians(24); o.location=(0,-6*math.cos(e),6*math.sin(e)); o.rotation_euler=(math.pi/2-e,0,0); S.camera=o
    for loc,p,col,sz in [((-3,-3.4,4.2),520,'fff0d8',2),((3.4,-1.6,1.4),170,'9fc0ff',2.4),((.6,3.2,3.2),420,'ffe2b0',1.6)]:
        l=bpy.data.lights.new('l','AREA'); l.energy=p; l.color=lin(col); l.size=sz; q=bpy.data.objects.new('l',l); q.location=loc; q.rotation_euler=(Vector((0,0,0))-Vector(loc)).to_track_quat('-Z','Y').to_euler(); bpy.context.collection.objects.link(q)
def M(col,rough=.45,metal=0,glow=0,gc=None,trans=0,coat=0):
    m=bpy.data.materials.new('m'); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF'].inputs; b['Base Color'].default_value=(*lin(col),1); b['Roughness'].default_value=rough; b['Metallic'].default_value=metal; b['Coat Weight'].default_value=coat; b['Transmission Weight'].default_value=trans
    if glow: b['Emission Color'].default_value=(*lin(gc or col),1); b['Emission Strength'].default_value=glow*.55
    return m
GOLD=lambda:M('f0b040',.34,.55); STEEL=lambda:M('b8c0cc',.3,1); IRON=lambda:M('5c6472',.42,1); PAPER=lambda:M('e8d6ae',.8); WOOD=lambda:M('7a5232',.7); CLOTH=lambda c:M(c,.85)
def P(kind,m,loc=(0,0,0),scale=(1,1,1),rot=(0,0,0),bev=0,smooth=True,**k):
    getattr(bpy.ops.mesh,'primitive_'+kind+'_add')(location=loc,rotation=rot,**k); o=bpy.context.object; o.scale=scale; o.data.materials.append(m)
    if bev: b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=3
    if smooth: o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons)); 
    if smooth and bev: o.modifiers.new('w','WEIGHTED_NORMAL')
    return o
def lathe(m,prof,loc=(0,0,0),rot=(0,0,0),n=48,s=1):
    v=[];f=[];k=len(prof)
    for i in range(n):
        a=i/n*math.tau; v+=[(r*math.cos(a)*s,r*math.sin(a)*s,z*s) for r,z in prof]
    for i in range(n):
        for j in range(k-1): a=i*k+j; b=((i+1)%n)*k+j; f.append((a,b,b+1,a+1))
    me=bpy.data.meshes.new('l'); me.from_pydata(v,[],f); o=bpy.data.objects.new('l',me); o.location=loc; o.rotation_euler=rot; me.materials.append(m); me.polygons.foreach_set('use_smooth',[True]*len(f)); bpy.context.collection.objects.link(o); return o
def flat(m,pts,d=.16,loc=(0,0,0),rot=(math.pi/2,0,0),bev=.03):
    me=bpy.data.meshes.new('f'); n=len(pts); me.from_pydata([(x,y,z) for z in(-d/2,d/2) for x,y in pts],[],[tuple(range(n))[::-1],tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]); o=bpy.data.objects.new('f',me); o.location=loc; o.rotation_euler=rot; me.materials.append(m); bpy.context.collection.objects.link(o)
    if bev: b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=2
    return o
star=lambda n,R,r,a0=math.pi/2:[(math.cos(a0+i*math.pi/n)*(R if i%2==0 else r),math.sin(a0+i*math.pi/n)*(R if i%2==0 else r)) for i in range(2*n)]
def gem(m,h=1.0,r=.42,loc=(0,0,0),rot=(0,0,0),n=6,mid=.25):
    v=[(0,0,h/2)]+[(r*math.cos(i/n*math.tau),r*math.sin(i/n*math.tau),h*mid) for i in range(n)]+[(r*.92*math.cos(i/n*math.tau),r*.92*math.sin(i/n*math.tau),-h*.12) for i in range(n)]+[(0,0,-h/2)]
    f=[(0,1+i,1+(i+1)%n) for i in range(n)]+[(1+i,1+n+i,1+n+(i+1)%n,1+(i+1)%n) for i in range(n)]+[(1+2*n,1+n+(i+1)%n,1+n+i) for i in range(n)]
    me=bpy.data.meshes.new('g'); me.from_pydata(v,[],f); o=bpy.data.objects.new('g',me); o.location=loc; o.rotation_euler=rot; me.materials.append(m); bpy.context.collection.objects.link(o); b=o.modifiers.new('b','BEVEL'); b.width=.015; return o
def torus(m,R,r,loc=(0,0,0),rot=(0,0,0)): return P('torus',m,loc,(1,1,1),rot,major_radius=R,minor_radius=r,major_segments=64,minor_segments=16)
# --- the things
def potion(col,t):
    s=.76+.03*t; body={0:[(0,-.72),(.46,-.7),(.52,-.5),(.5,-.1),(.3,.18),(.17,.3),(.17,.62)],1:[(0,-.74),(.34,-.72),(.62,-.42),(.64,-.12),(.42,.2),(.18,.34),(.18,.62)],2:[(0,-.78),(.26,-.76),(.66,-.3),(.66,-.1),(.3,.3),(.17,.42),(.17,.66)],3:[(0,-.8),(.3,-.78),(.4,-.6),(.72,-.2),(.6,.1),(.24,.34),(.17,.46),(.17,.7)]}[min(3,t//2 if t<8 else 3)]
    lathe(M(col,.12,0,.55,coat=1),body,s=s); lathe(M('f4f0e4',.3),[(.17,body[-1][1]-.03),(.23,body[-1][1]),(.23,body[-1][1]+.07),(.15,body[-1][1]+.09)],s=s); P('cylinder',M('9a6a3e',.8),(0,0,(body[-1][1]+.14)*s),radius=.15*s,depth=.2*s,bev=.03)
    P('uv_sphere',M('ffffff',.2,0,1.4),(-.2*s,-.46*s,.02),(.05,.03,.11))
    if t>=2: torus(GOLD(),.2*s,.035*s,(0,0,(body[-1][1]-.12)*s))
    if t>=4: 
        for a in range(8): b=a/8*math.tau; gem(M('ffe9a0',.2,.4),.16,.05,(math.cos(b)*.5*s,math.sin(b)*.5*s,-.62*s))
        torus(GOLD(),.45*s,.04*s,(0,0,-.68*s))
    if t>=6: [flat(GOLD(),[(0,0),(.2,.1),(.42,.34),(.2,.26),(0,.16)],.05,(x*.5*s,-.05,.02),(math.pi/2,0,0 if x>0 else math.pi)) for x in(-1,1)]
def cube(col,frame,glow=.5,star_=False):
    r=(.42,.0,.62); P('cube',M(col,.12,.1,glow,coat=1),(0,0,0),(.52,.52,.52),r,bev=.05); o=P('cube',frame,(0,0,0),(.56,.56,.56),r,smooth=False); w=o.modifiers.new('w','WIREFRAME'); w.thickness=.11; b=o.modifiers.new('b','BEVEL'); b.width=.015
    if star_: [gem(M('fff6d8',.2,0,2),.3,.07,(x,-.7,z),n=4,mid=0) for x,z in[(-.62,.62),(.66,.42),(.5,-.66)]]
# (2.67.0) They are prisms, and look it: Ko Ko, 26 Dec 2026, "i also don't think we should call them cubes ... it might go into trade mark issues". A three-sided bar of cut glass, capped, hung
# aslant, a line of light down each face (it rolls lines); each kind has its own fittings as well as its colour.
def prism(col,cap,glow=.5,kind='',line='ffffff'):
    T=.5; up=Vector((math.sin(T),0,math.cos(T))); at=lambda t,y=0,x=0:(up.x*t+math.cos(T)*x,y,up.z*t-math.sin(T)*x); r=(0,T,0)
    o=P('cylinder',M(col,.07,.05,glow,coat=1),(0,0,0),(1,1,1),r,smooth=False,vertices=3,radius=.5,depth=1.34); o.rotation_mode='QUATERNION'; from mathutils import Quaternion as Q
    q=Q((0,1,0),T)@Q((0,0,1),math.radians(-68)); o.rotation_quaternion=q; b=o.modifiers.new('b','BEVEL'); b.width=.045; b.segments=2
    def plate(t,R,d,m,n=3): c=P('cylinder',m,at(t),(1,1,1),(0,0,0),smooth=False,vertices=n,radius=R,depth=d); c.rotation_mode='QUATERNION'; c.rotation_quaternion=q; e=c.modifiers.new('b','BEVEL'); e.width=.03; e.segments=2
    for s in(-1,1): plate(s*.68,.62,.15,cap)
    if kind!='dull':
        for s in(-1,1): plate(s*.84,.3,.18,cap)
    # the light in it, down two faces
    for a,w in((-128,.03),(-8,.022)):
        n=q@Vector((math.cos(math.radians(a+68)),math.sin(math.radians(a+68)),0)); c=P('cube',M(line,.2,0,2.6 if kind!='dull' else .5),n*.262,(w,w*.4,.46)); c.rotation_mode='QUATERNION'; c.rotation_quaternion=(n.to_track_quat('-Y','Z'))
        z=c.rotation_quaternion@Vector((0,0,1)); c.rotation_quaternion=z.rotation_difference(up)@c.rotation_quaternion
    if kind in('ring','rings'): torus(cap,.6,.05,(0,0,0),(0,T,0))
    if kind=='rings': torus(cap,.72,.035,(0,0,0),(.9,T-.5,0))
    if kind=='seal': plate(0,.565,.16,CLOTH('5a1420')); P('cylinder',M('ffd070',.35,.5),(-.02,-.44,.0),(1,1,1),(math.pi/2,0,0),radius=.25,depth=.1,bev=.04); flat(M('7a1a26',.5),star(5,.16,.07),.05,(-.02,-.51,0),(math.pi/2,0,0),.01)
    if kind in('ring','rings','spark'): [gem(M('fff6d8',.2,0,2.4),h,h*.24,(x,-.7,z),n=4,mid=0) for x,z,h in[(-.66,.5,.34),(.7,-.42,.26)]]
def shards(col,glow=.7,n=3): 
    for h,x,z,r in [(1.55,0,.05,.0),(1.05,-.45,-.2,.38),(.95,.44,-.25,-.42)][:n]: gem(M(col,.15,.05,glow,coat=1),h,.27*h/1.2,(x,0,z),(0,r,.3))
def ore(col): 
    random.seed(col)
    o=P('ico_sphere',M('5a5660',.9),(0,0,-.12),(.82,.7,.62),subdivisions=3,smooth=False)
    for v in o.data.vertices: v.co*=1+random.uniform(-.13,.13)
    for i in range(8): a=i*2.4; gem(M(col,.18,.35,.35,coat=1),.62,.15,(math.cos(a)*.42,-.28-.1*(i%3),math.sin(a)*.34+.02),(random.uniform(-.7,.7),math.cos(a)*.9,random.random()),n=5)
def scroll(col,seal='c03a2a'):
    r=(0,.5,.12); g=[P('cylinder',PAPER(),(0,0,0),(1,1,1),(0,math.pi/2-.5,0),radius=.36,depth=1.5,bev=.02)]
    for s in(-1,1): P('cylinder',WOOD(),(s*.86*math.cos(.5),0,s*.86*math.sin(.5)),(1,1,1),(0,math.pi/2-.5,0),radius=.17,depth=.24,bev=.04)
    torus(CLOTH(col),.38,.075,(0,0,0),(0,math.pi/2-.5,0)); P('cylinder',M(seal,.4,coat=1),(0,-.41,0),(1,1,1),(math.pi/2,0,0),radius=.2,depth=.1,bev=.04)
def paper(col,mark):
    flat(PAPER(),[(-.78,-.5),(.78,-.5),(.78,.5),(-.78,.5)],.07,(0,0,0),(math.pi/2,0.16,0),.05); flat(M(col,.6),[(-.78,-.5),(-.42,-.5),(-.42,.5),(-.78,.5)],.09,(0,-.005,0),(math.pi/2,.16,0),.03); flat(M(mark,.35,.4,.4),star(5,.32,.14),.08,(.18,-.08,.03),(math.pi/2,.16,0),.02); [flat(M('b09a70',.8),[(-.3,-.015),(.3,-.015),(.3,.015),(-.3,.015)],.02,(.2,-.05,z),(math.pi/2,.16,0),0) for z in(-.36,)]
def coin(face,rim,emb,n=5):
    P('cylinder',M(face,.3,.45),(0,0,0),(1,1,1),(math.pi/2-.12,0,.42),radius=.82,depth=.16,bev=.04); torus(M(rim,.25,.4),.8,.075,(0,0,0),(math.pi/2-.12,0,.42)); flat(M(emb,.25,1),star(n,.5,.22),.1,(.035,-.09,.01),(math.pi/2-.12,0,.42),.03)
def pile():
    random.seed(4)
    for i in range(26): a=random.random()*6.3; r=random.random()**.6*.72; z=-.5+.55*(1-r)*random.random()*1.4; P('cylinder',GOLD(),(math.cos(a)*r,math.sin(a)*r*.7,z),(1,1,1),(random.uniform(-.5,.5),random.uniform(-.5,.5),0),radius=.23,depth=.06,bev=.015)
def pouch(col='8a5a34'):
    lathe(CLOTH(col),[(0,-.72),(.5,-.7),(.74,-.4),(.7,-.05),(.42,.28),(.24,.4),(.36,.62),(.44,.72)]); torus(M('e0b050',.6),.25,.055,(0,0,.4)); [P('cylinder',GOLD(),(x,-.5,-.62+.1*i),(1,1,1),(.2*i,.3,0),radius=.22,depth=.06,bev=.015) for i,x in enumerate((-.6,.62,.42))]; flat(GOLD(),star(4,.22,.09),.05,(0,-.74,-.2),(math.pi/2-.2,0,0),.01)
def key(col): 
    m=M(col,.3,1); torus(m,.34,.1,(-.42,0,.42),(math.pi/2,0,0)); P('cylinder',m,(.16,0,-.16),(1,1,1),(0,-math.pi/4,0),radius=.09,depth=1.25,bev=.02); [P('cube',m,(.46+d,0,-.62+d*.1+.16),(.08,.06,.17),(0,-math.pi/4,0),bev=.02) for d in(-.02,.18)]; gem(M('ff6a4a',.15,0,.6),.3,.12,(-.42,-.05,.42),n=6)
def cog(m,R,loc,n=8,tilt=0):
    pts=[]
    for i in range(n): a=i/n*math.tau; w=math.pi/n*.5; pts+=[(math.cos(a+d)*r,math.sin(a+d)*r) for d,r in((-w*1.25,R*.76),(-w*.8,R),(w*.8,R),(w*1.25,R*.76))]
    flat(m,pts,.2,loc,(math.pi/2,tilt,0),.03); torus(IRON(),R*.36,.06,(loc[0],loc[1]-.1,loc[2]),(math.pi/2,0,0)); P('cylinder',M('1a1c22',.8),(loc[0],loc[1]-.02,loc[2]),(1,1,1),(math.pi/2,0,0),radius=R*.3,depth=.23)
def scrap(): cog(STEEL(),.62,(-.22,0,.16)); cog(M('b08a5a',.4,1),.42,(.5,-.12,-.4),7,.3); P('cube',IRON(),(-.5,-.1,-.62),(.34,.1,.08),(0,.3,.3),bev=.02)
def shield(col,trim,mark='ffffff'):
    pts=[(-.62,.62),(0,.78),(.62,.62),(.6,-.05),(.34,-.5),(0,-.8),(-.34,-.5),(-.6,-.05)]; flat(trim,[(x*1.12,y*1.12) for x,y in pts],.14,(0,.04,0)); flat(M(col,.25,.2,.35,coat=1),pts,.2,(0,-.02,0)); flat(M(mark,.3,.6,.5),star(4,.36,.12),.08,(0,-.14,.05),bev=.01)
def chest(col,trim):
    P('cube',M(col,.55),(0,0,-.3),(.74,.5,.36),(0,0,.42),bev=.05); o=P('cylinder',M(col,.55),(0,0,.06),(1,1,1),(math.pi/2,0,.42+math.pi/2),radius=.5,depth=1.48,bev=.03)
    c,s=math.cos(.42),math.sin(.42)
    for x in(-.62,0,.62): torus(trim,.51,.055,(x*c,x*s,.06),(math.pi/2,0,.42+math.pi/2)); P('cube',trim,(x*c+.5*s,x*s-.5*c,-.3),(.055,.03,.36),(0,0,.42),bev=.01)
    P('cube',trim,(.53*s,-.53*c,-.02),(.15,.05,.17),(0,0,.42),bev=.03); gem(M('fff0c0',.2,0,2),.2,.08,(.6*s,-.6*c,0))
def lantern(col): 
    m=M('4a3a2e',.4,.8); P('cylinder',m,(0,0,-.66),radius=.4,depth=.12,bev=.03); P('cone',m,(0,0,.56),radius1=.5,radius2=.1,depth=.36,bev=.02); torus(m,.16,.035,(0,0,.84),(math.pi/2,0,0)); P('cylinder',M(col,.2,0,1.6),(0,0,-.1),radius=.34,depth=1); [P('cylinder',m,(math.cos(a)*.4,math.sin(a)*.4,-.1),radius=.035,depth=1.05) for a in[i/6*math.tau+.2 for i in range(6)]]
def vial(col): 
    lathe(M(col,.15,0,.9,coat=1),[(0,-.7),(.36,-.68),(.42,-.5),(.42,.2),(.2,.42),(.2,.56)]); P('cylinder',M('9a6a3e',.8),(0,0,.66),radius=.18,depth=.24,bev=.04); [gem(M('ffffff',.2,0,2.5),.2,.05,(x,-.45,z),n=4,mid=0) for x,z in[(-.12,.02),(.16,-.25),(.02,-.48),(-.2,-.36)]]
def orb(col,trim=None): 
    P('uv_sphere',M(col,.1,0,.8,coat=1),(0,0,.05),(.62,.62,.62),segments=48,ring_count=24); P('uv_sphere',M('ffffff',.1,0,2.4),(-.2,-.54,.3),(.1,.04,.07)); t=trim or GOLD(); torus(t,.68,.05,(0,0,.05),(.5,.35,0)); P('cylinder',t,(0,0,-.66),radius=.34,depth=.14,bev=.04)
def flower(col): 
    g=M('4a8a3e',.6); P('cylinder',g,(.05,0,-.45),(1,1,1),(0,.12,0),radius=.045,depth=.9); [flat(g,[(0,0),(.2,.1),(.46,.05),(.22,-.09)],.03,(.05,0,-.5+.16*i),(math.pi/2,-.4 if i else .2,math.pi*i),.01) for i in(0,1)]
    for i in range(6): a=i/6*math.tau; P('uv_sphere',M(col,.45,0,.3),(math.cos(a)*.34,-.08,.3+math.sin(a)*.34),(.27,.09,.17),(0,-a,0),segments=20,ring_count=12)
    P('uv_sphere',M('ffd24a',.5,0,.5),(0,-.16,.3),(.17,.12,.17))
def starfire(col,c2): flat(M(col,.2,.1,1.1,coat=1),star(5,.95,.42),.34,(0,0,0),(math.pi/2,.15,0),.09); flat(M(c2,.2,0,2.4),star(5,.5,.2),.1,(0,-.2,0),(math.pi/2,.15,0),.03)
def hourglass(col): 
    [P('cylinder',GOLD(),(0,0,z),radius=.52,depth=.13,bev=.03) for z in(-.74,.74)]; lathe(M('dfeaf6',.08,0,.05,coat=1,trans=.75),[(.4,-.66),(.42,-.4),(.1,-.02),(.1,.02),(.42,.4),(.4,.66)]); lathe(M(col,.8,0,.4),[(0,-.24),(.2,-.36),(.38,-.5),(.38,-.66),(0,-.66)]); lathe(M(col,.8,0,.4),[(0,.08),(.09,.1),(.3,.34),(0,.36)]); [P('cylinder',GOLD(),(math.cos(a)*.47,math.sin(a)*.47,0),radius=.035,depth=1.4) for a in(.5,2.6,4.7)]
def spool(col): 
    [P('cylinder',WOOD(),(0,0,z),radius=.5,depth=.13,bev=.03) for z in(-.58,.58)]; [torus(M(col,.5,0,.35),.34+.03*(i%2),.075,(0,0,-.46+i*.115)) for i in range(9)]
def badge(col,trim,emb): P('cylinder',trim,(0,0,0),(1,1,1),(math.pi/2-.1,0,0),radius=.76,depth=.14,bev=.05,vertices=8); P('cylinder',M(col,.35,.2,coat=1),(0,-.05,0),(1,1,1),(math.pi/2-.1,0,0),radius=.6,depth=.14,bev=.03); emb()
def flame(col,c2,z=0): lathe(M(col,.4,0,1.5),[(0,-.5+z),(.3,-.42+z),(.44,-.12+z),(.34,.22+z),(.12,.6+z),(0,.92+z)]); lathe(M(c2,.4,0,3),[(0,-.46+z),(.2,-.36+z),(.26,-.1+z),(.12,.3+z),(0,.5+z)],loc=(0,-.26,0))
def block(col): P('cube',M(col,.55,0,.12),(0,0,-.05),(.6,.6,.5),(0,0,.62),bev=.08); flat(M('fff2c8',.3,0,1.6),star(4,.34,.1),.05,(-.3,-.62,-.02),(math.pi/2,0,-.95+.62),.01); P('cube',M(col,.55,0,.12),(.34,-.1,.6),(.26,.26,.2),(0,0,.3),bev=.05)
def book(col): P('cube',M(col,.6),(0,0,0),(.6,.17,.78),(.1,0,.35),bev=.04); P('cube',PAPER(),(.06,-.02,0),(.57,.13,.72),(.1,0,.35),bev=.01); flat(GOLD(),star(4,.36,.15),.06,(-.08,-.22,.02),(math.pi/2+.1,0,.35),.01)
def bag(col): 
    P('cube',CLOTH(col),(0,0,-.2),(.68,.4,.55),(0,0,.2),bev=.22); P('cube',CLOTH(col),(0,-.12,.12),(.7,.38,.2),(.25,0,.2),bev=.12); torus(M('5a3a24',.7),.34,.06,(0,0,.5),(math.pi/2,0,.2)); P('cube',GOLD(),(.02,-.56,-.06),(.12,.05,.14),(0,0,.2),bev=.03)
def hammer(): P('cylinder',WOOD(),(.12,0,-.2),(1,1,1),(0,-.6,0),radius=.1,depth=1.5,bev=.02); P('cube',STEEL(),(-.33,0,.45),(.52,.28,.28),(0,-.6,0),bev=.06); P('cube',GOLD(),(-.33,0,.45),(.11,.3,.3),(0,-.6,0),bev=.02)
def fish(col): 
    P('uv_sphere',M(col,.25,.4,.1,coat=1),(-.08,0,0),(.72,.24,.36),(0,-.3,0),segments=32,ring_count=16); flat(M(col,.3,.3),[(0,0),(.42,.36),(.3,0),(.42,-.36)],.07,(.5,0,.18),(math.pi/2,-.3,0)); flat(M(col,.3,.3),[(-.3,0),(.1,.3),(.3,.02)],.05,(-.02,0,.34),(math.pi/2,-.3,0)); P('uv_sphere',M('101418',.1),(-.55,-.17,-.12),(.06,.04,.06))
def plank(): [P('cube',M(c,.75),(0,-.1*i,-.42+.3*i),(.86,.24,.11),(0,0,.16*(i-1)),bev=.03) for i,c in enumerate(('8a5e38','a07044','7a5232'))]
def bottle(col,cap): lathe(M(col,.2,0,.3,coat=1),[(0,-.76),(.36,-.74),(.4,-.6),(.4,.1),(.16,.4),(.14,.7)]); P('cylinder',M(cap,.4,.6),(0,0,.76),radius=.18,depth=.16,bev=.03); flat(PAPER(),[(-.3,-.2),(.3,-.2),(.3,.2),(-.3,.2)],.03,(0,-.41,-.26),(math.pi/2,0,0),.01)
def ingot(col): [P('cube',M(col,.28,.9,.05),(x,y,z),(.52,.24,.15),(0,0,.3),bev=.05) for x,y,z in[(-.3,.1,-.42),(.34,.0,-.42),(0,-.05,-.1)]]
def leafs(col): 
    for i in range(5): a=-1.1+i*.55; flat(M(col if i%2 else '5a9a48',.6,0,.08),[(0,0),(.16,.3),(.12,.66),(0,.98),(-.12,.66),(-.16,.3)],.04,(0,-.05*i,-.6),(math.pi/2,-a,0),.01)
def orbs3(cols): [P('uv_sphere',M(c,.12,0,.7,coat=1),p,(.36,.36,.36)) for c,p in zip(cols,[(-.4,0,-.3),(.4,-.05,-.3),(0,-.1,.32)])]
def snowpal():
    w=M('eef4ff',.6,0,.12); P('uv_sphere',w,(0,0,-.42),(.52,.5,.46)); P('uv_sphere',w,(0,-.03,.3),(.36,.35,.34)); k=M('1c1e28',.5); [P('uv_sphere',k,(x,-.36,.38),(.05,.03,.06)) for x in(-.13,.13)]; P('cone',M('ff8a2a',.5),(0,-.46,.27),(1,1,1),(math.pi/2,0,0),radius1=.07,radius2=0,depth=.28)
    torus(CLOTH('c83a3a'),.31,.085,(0,-.02,.04)); P('cube',CLOTH('c83a3a'),(.2,-.38,-.14),(.075,.04,.18),(0,.2,0),bev=.03); P('cylinder',k,(0,0,.6),radius=.36,depth=.05,bev=.015); P('cylinder',k,(0,0,.76),radius=.24,depth=.32,bev=.03); [P('uv_sphere',k,(0,-.5,z),(.045,.03,.045)) for z in(-.28,-.48)]
def glowblade():
    r=.7; d=(math.sin(r),0,math.cos(r)); at=lambda t:(d[0]*t,0,d[2]*t); flat(M('9fe0ff',.15,.2,1.5,coat=1),[(-.12,-.3),(.12,-.3),(.12,.72),(0,.98),(-.12,.72)],.08,(0,0,0),(math.pi/2,r,0),.03); P('cube',GOLD(),at(-.34),(.3,.09,.06),(0,r,0),bev=.03); P('cylinder',M('3a3450',.7),at(-.58),(1,1,1),(0,r,0),radius=.06,depth=.42); P('uv_sphere',GOLD(),at(-.83),(.1,.1,.1))
    [flat(M('dff6ff',.2,0,3),star(4,.17,.05),.02,(x,-.2,z),(math.pi/2,0,0),.004) for x,z in((.12,.62),(.62,.2),(-.2,.28))]
def ribbon(): [P('cube',M('8a2a3a',.7),(x,.08,-.16),(.24,.03,.2),(0,0,0),bev=.02) for x in(-.7,.7)]; P('cube',M('c8404e',.6),(0,-.04,0),(.72,.05,.26),bev=.03); P('cube',GOLD(),(0,-.06,.24),(.72,.05,.03),bev=.01); P('cube',GOLD(),(0,-.06,-.24),(.72,.05,.03),bev=.01); flat(M('ffe08a',.3,.2,1.2),star(5,.24,.11),.05,(0,-.12,0),(math.pi/2,0,0),.01)
def gift(): P('cube',M('3a7ad0',.55),(0,0,-.16),(.52,.52,.42),(0,0,.5),bev=.04); P('cube',M('4a90ea',.5),(0,0,.32),(.57,.57,.1),(0,0,.5),bev=.03); g=M('ffd24a',.4,.2); P('cube',g,(0,0,.04),(.1,.585,.46),(0,0,.5),bev=.01); P('cube',g,(0,0,.04),(.585,.1,.46),(0,0,.5),bev=.01); [torus(g,.17,.055,(x,0,.56),(math.pi/2,.5*(1 if x>0 else -1),.2)) for x in(-.18,.18)]
def cocoa(): c=M('d8483a',.35,0,.05,coat=1); lathe(c,[(0,-.6),(.4,-.6),(.46,-.5),(.48,.3),(.42,.32),(.41,.16),(0,.16)],loc=(-.1,0,0)); torus(c,.24,.075,(.46,0,-.12),(math.pi/2,0,0)); P('cylinder',M('5a3220',.4),(-.1,0,.2),radius=.41,depth=.04); [P('cube',M('fff2ea',.7),(-.1+x,y,.29),(.1,.1,.08),(0,0,a),bev=.03) for x,y,a in((-.14,-.12,.3),(.12,-.05,.8),(-.02,.16,.1))]; torus(M('f4e0d0',.5),.475,.03,(-.1,0,-.3)); [flat(M('ffffff',.6,0,.5),[(-.03,-.14),(.05,-.05),(-.02,.04),(.04,.16),(-.05,.05),(.02,-.04)],.02,(x,-.1,.7),(math.pi/2,0,0),.004) for x in(-.26,.02)]
def tearplate(): flat(M('3a2a30',.5,.5),[(-.55,.5),(-.2,.62),(0,.5),(.2,.62),(.55,.5),(.46,-.2),(.2,-.62),(0,-.72),(-.2,-.62),(-.46,-.2)],.2,(0,0,0),(math.pi/2,0,0),.06); flat(M('ff8a3a',.2,0,2.2),[(.06,.42),(.16,.1),(.02,.0),(.14,-.3),(-.04,-.56),(-.0,-.2),(-.14,-.06),(-.0,.12)],.06,(0,-.12,0),(math.pi/2,0,0),.006); [P('uv_sphere',GOLD(),(x,-.12,.36),(.07,.05,.07)) for x in(-.38,.38)]
HP=['ff8a96','ff5a6c','ee3450','c81e40','d02a80','a8309a','d0542a','f0843a']; MP=['8ab8ff','5a90ff','3a6cf0','2a50d0','5a48e0','7a3ae0','2a90d0','2abab0']; ORE={10:'7fcf6a',30:'8fa0c0',50:'9fdcff',70:'c07ae8',90:'e8d8ff',100:'4ad0c8',120:'e07a4a',140:'dfe8f4',160:'ff6a2a',180:'ffe08a'}
I={**{f'hp{i+1}':(lambda c=c,i=i:potion(c,i)) for i,c in enumerate(HP)},**{f'mp{i+1}':(lambda c=c,i=i:potion(c,i)) for i,c in enumerate(MP)},**{f'ore{k}':(lambda c=c:ore(c)) for k,c in ORE.items()},
'gold':pile,'goldPurse':pouch,'exp':lambda:starfire('58d86a','d8ffd0'),'expVoucher':lambda:paper('3a9a58','58d86a'),'tickets':lambda:shards('8fe4ff'),'scrap':scrap,'dust':lambda:vial('d8a8ff'),'keys':lambda:key('ffb060'),'essence':lambda:orb('a898ff'),
'fragment':lambda:shards('ffc83a',.5),'eternalFragment':lambda:shards('ff3048',.8),'glass':lambda:gem(M('c9a6ff',.08,0,.7,coat=1),1.7,.52),'scarf':lambda:[torus(CLOTH('c83a2a'),.5,.2,(0,0,.18),(.3,0,0)),P('cube',CLOTH('c83a2a'),(.2,-.52,-.4),(.18,.07,.46),(0,.12,0),bev=.05)],'apScroll':lambda:scroll('58b878'),'spScroll':lambda:scroll('5a8ae0','e0b040'),
'lantern':lambda:lantern('8fd8ff'),'tearglass':lambda:gem(M('ff8a3a',.08,0,.9,coat=1),1.6,.5,n=8,mid=-.1),'jobToken':lambda:coin('d8a030','f0c860','7a4a10',4),'sand':lambda:hourglass('f0c878'),'starfire':lambda:starfire('ff8a2a','fff0b0'),'ward':lambda:shield('4aa0f0',STEEL()),'sigil':lambda:coin('6a3ab0','b080ff','e8c8ff',6),'coin':lambda:coin('e8b040','ffd878','b87818',5),
'elixir':lambda:potion('ffa030',7),'wishing':lambda:potion('ffe860',7),'herb':lambda:flower('8ff0b0'),'appearanceVoucher':lambda:paper('b070e0','dfa6ff'),'ember1':lambda:chest('8a3a20',M('ff9a3a',.3,1,.3)),'ember2':lambda:chest('8a4a20',M('ffb03a',.3,1,.3)),'ember3':lambda:chest('7a3a30',M('ff8a5a',.3,1,.3)),'ember4':lambda:chest('5a3080',M('c890ff',.3,1,.3)),'ember5':lambda:chest('8a2030',M('ff7a7a',.3,1,.3)),'ember6':lambda:chest('8a6a18',M('ffe07a',.3,1,.4)),'draught':lambda:potion('ff7a20',3),'token':lambda:bag('8a5a30'),
'starlit':lambda:prism('ffc62e',GOLD(),.8,'ring'),'aeon':lambda:prism('38e8bc',GOLD(),.8,'rings'),'prism':lambda:prism('8fa6c8',STEEL(),.12,'dull','dfeaff'),'prismCube':lambda:prism('48a8ff',GOLD(),.6),'sealedPrism':lambda:prism('f0506a',GOLD(),.55,'seal'),'wishglass':lambda:prism('d070ff',GOLD(),.7,'spark'),'cube':lambda:prism('e8a33a',GOLD(),.7),'starseal':lambda:badge('3a4a90',GOLD(),lambda:flat(GOLD(),star(8,.44,.2),.08,(0,-.16,0),(math.pi/2-.1,0,0),.01)),
'nightglass':lambda:(gem(M('5a3ae0',.06,0,.55,coat=1),1.75,.46,n=6,mid=.12),[flat(M('e8dcff',.2,0,3),star(4,r,r*.28),.02,(x,-.46,z),(math.pi/2,0,0),.004) for x,z,r in((-.1,.2,.2),(.14,-.18,.13),(-.12,-.42,.08))]),
'snowpal':snowpal,'glowblade':glowblade,'ribbon':ribbon,'gift':gift,'cocoa':cocoa,'tearplate':tearplate,
'skein':lambda:spool('d8c8ff'),'thread':lambda:spool('ffd86a'),'faith':lambda:flame('ff9a3a','fff0b0',-.12),'wishstone':lambda:block('8fa8d8'),'keepSigil':lambda:badge('2a6a5a',GOLD(),lambda:flat(GOLD(),star(4,.46,.16),.08,(0,-.16,0),(math.pi/2-.1,0,0),.01)),'seal':lambda:badge('b03030',M('d86a4a',.35),lambda:flat(M('ffd8b0',.4),star(3,.42,.2),.08,(0,-.16,0),(math.pi/2-.1,0,0),.01)),
'skillShard':lambda:shards('6affc0',.8),'cache':lambda:chest('5a4030',STEEL()),'book':lambda:book('3a4a90'),'nameToken':lambda:paper('e0a030','ffd24a'),'bagToken':lambda:bag('6a7a3a'),'hammer':hammer,'fish':lambda:fish('6ab8d8'),'plank':plank,'ingot':lambda:ingot('b8c4d8'),'ingot2':lambda:ingot('e8b850'),'leaf':lambda:leafs('8fd06a'),'ink':lambda:bottle('5a3aa8','e0b040'),'oil':lambda:bottle('e0a030','8a8a94'),'essence3':lambda:orbs3(['ff7a5a','5ab8ff','8fe06a']),'gem':lambda:gem(M('ff4a7a',.08,0,.5,coat=1),1.3,.62,n=8,mid=.18),'sticker':lambda:badge('f0a0c0',M('ffffff',.4),lambda:P('uv_sphere',M('ffffff',.4,0,.5),(0,-.18,0),(.26,.1,.24))),'ticket':lambda:paper('d04a5a','ffd24a'),'gearBox':lambda:chest('6a4a2a',GOLD())}
if __name__=='__main__':
    from PIL import Image, ImageFilter
    for k,f in I.items():
        if ONLY and k not in ONLY: continue
        reset(); f(); p=f'{OUT}/{k}.png'; bpy.context.scene.render.filepath=p; bpy.ops.render.render(write_still=True)
        im=Image.open(p).convert('RGBA'); a=im.getchannel('A'); sh=Image.new('RGBA',im.size,(6,8,18,0)); sh.putalpha(a.filter(ImageFilter.GaussianBlur(5)).point(lambda v:int(v*.85))); o=Image.alpha_composite(sh,im).resize((128,128),Image.LANCZOS); o.save(f'{OUT}/{k}.webp',quality=88,method=6); os.remove(p)
