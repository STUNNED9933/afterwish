# (2.70.0) Every skill's picture, modelled and lit here: no generator, no download. Ko Ko, 26 December 2026: "they don't even fit their skill name ... and look like random unrememberable
# skill icons". The rules: one thing, large, that says what the skill DOES; it fits a circle (the bar's slots are round); it reads at 40 pixels; a path's pictures share its colour and no two
# share a shape.   python3 tools/art/skills/icons.py OUT [only,these]     (needs bpy 5 and Pillow)
import bpy, math, sys, os, random, re, time
from mathutils import Vector
from PIL import Image, ImageFilter, ImageChops, ImageDraw
HERE=os.path.dirname(os.path.abspath(__file__))
src=open(HERE+'/../items/icons.py').read(); src=src[:src.index('# --- the things')]; src=re.sub(r'^OUT=.*$','',src,flags=re.M); exec(src) # its materials and shapes: M P flat star gem torus lathe reset
OUT=sys.argv[1]; ONLY=set(sys.argv[2].split(',')) if len(sys.argv)>2 else None; os.makedirs(OUT,exist_ok=True)
PI=math.pi; UP=(PI/2,0,0)
L=lambda c,g=3:M(c,.3,0,g) # light itself
WHITE='fff8ec'
def at(o,loc=(0,0,0),rot=0,s=1,tilt=0):
    """Gather what was just made (since the mark) under one handle, turned in the picture's plane."""
    e=bpy.data.objects.new('h',None); bpy.context.collection.objects.link(e)
    for q in o: q.parent=e
    e.location=loc; e.rotation_euler=(tilt,rot,0); e.scale=(s,s,s); return e
class G:
    def __init__(self,**k): self.k=k
    def __enter__(self): self.was=set(bpy.data.objects); return self
    def __exit__(self,*a): at([o for o in bpy.data.objects if o not in self.was and o.parent is None],**self.k)
def arc(m,R,a0,a1,w,d=.05,y=0,cx=0,cz=0,n=40,both=False):
    """A stroke of light along a circle, thin where it starts and wide where it ends (both: thin at each end)."""
    o=[];i=[]
    for k in range(n+1):
        t=k/n; a=a0+(a1-a0)*t; q=w*(math.sin(PI*t)**.8 if both else (t**1.3)*(1 if t<.94 else (1-t)/.06)); o.append((math.cos(a)*(R+q*.35),math.sin(a)*(R+q*.35))); i.append((math.cos(a)*(R-q*.65),math.sin(a)*(R-q*.65)))
    v=[(x,z) for x,z in o]+[(x,z) for x,z in i]; k=n+1; me=bpy.data.meshes.new('a'); me.from_pydata([(x+cx,y,z+cz) for x,z in v],[],[(j,j+1,k+j+1,k+j) for j in range(n)]); q=bpy.data.objects.new('a',me); me.materials.append(m); bpy.context.collection.objects.link(q)
    s=q.modifiers.new('s','SOLIDIFY'); s.thickness=d; return q
def streak(m,x0,z0,x1,z1,w,y=0):
    """A line of speed: a point at its tail, a point just past its head."""
    a=math.atan2(z1-z0,x1-x0); l=math.hypot(x1-x0,z1-z0); c,s=math.cos(a),math.sin(a); pts=[(0,0),(l*.8,w/2),(l,0),(l*.8,-w/2)]; return flat(m,[(x0+c*p-s*q,z0+s*p+c*q) for p,q in pts],.03,(0,y,0),UP,0)
def spark(m,x,z,r,y=-.5,n=4,thin=.13,rot=0): return flat(m,star(n,r,r*thin,PI/2+rot),.03,(x,y,z),UP,0)
def crescent(m,R=.8,bite=.68,off=.34,d=.12,y=0,rot=0,cx=0,cz=0,n=44):
    """A moon: a round with a round taken out of it."""
    A=math.acos(max(-1,min(1,(R*R+off*off-bite*bite)/(2*R*off)))); B=math.atan2(R*math.sin(A),R*math.cos(A)-off); p=[(R*math.cos(a),R*math.sin(a)) for a in [A+(2*PI-2*A)*k/n for k in range(n+1)]]+[(off+bite*math.cos(a),bite*math.sin(a)) for a in [(2*PI-B)-(2*PI-2*B)*k/n for k in range(1,n)]]
    c,s=math.cos(rot),math.sin(rot); return flat(m,[(x*c-z*s+cx,x*s+z*c+cz) for x,z in p],d,(0,y,0),UP,.02)
# ---- arms. All point up from the hand at (0,0), about two high
def katana(L_=1.62,blade=None,cloth='a8283c',guard=True,y=0):
    b=blade or M('dfe8f6',.16,1,.12,'cfe0ff'); n=12; f=lambda t:.10*(t*t)*L_ # the curve of it
    e=[(f(k/n)+.062,.02+L_*k/n) for k in range(n)]+[(f(1)-.02,L_+.12)]; s=[(f(k/n)-.062,.02+L_*k/n) for k in range(n+1)][::-1]; flat(b,e+s,.075,(0,y,0),UP,.012)
    flat(L('ffffff',1.6),[(f(k/n)+.066,.06+L_*k/n) for k in range(n)]+[(f(k/n)+.034,.06+L_*k/n) for k in range(n)][::-1],.085,(0,y,0),UP,0) # the edge
    if guard: P('cylinder',GOLD(),(0,y,-.01),(1.25,.7,1),(0,0,0),radius=.135,depth=.055,bev=.015)
    P('cylinder',M(cloth,.7),(0,y,-.27),(1,.75,1),radius=.066,depth=.46,bev=.012); [gem(M('fff0d8',.5),.1,.045,(0,y-.05,-.12-.1*i),n=4,mid=0) for i in range(4)]; P('cylinder',GOLD(),(0,y,-.52),(1,.8,1),radius=.075,depth=.06,bev=.015)
def saya(L_=1.62,col='7a1428',y=0):
    n=12; f=lambda t:.10*(t*t)*L_; flat(M(col,.18,0,.05,coat=1),[(f(k/n)+.1,L_*k/n) for k in range(n+1)]+[(f(k/n)-.1,L_*k/n) for k in range(n+1)][::-1],.15,(0,y,0),UP,.05)
    for t in(.02,.3,.97): P('cylinder',GOLD(),(f(t),y,L_*t),(1.15,.9,1),(0,.2*t,0),radius=.105,depth=.07,bev=.015)
def petal(m,x,z,s,a,y=-.3): return flat(m,[(0,-.5),(.26,-.12),(.3,.22),(.13,.46),(0,.34),(-.13,.46),(-.3,.22),(-.26,-.12)],.05,(x,y,z),(PI/2,a,0),.02)
def scaled(o,s): o.scale=(s,s,s); return o
def chain(m,p0,p1,n,r=.085,y=0):
    a=math.atan2(p1[1]-p0[1],p1[0]-p0[0])
    for i in range(n): t=(i+.5)/n; o=torus(m,r,r*.3,(p0[0]+(p1[0]-p0[0])*t,y,p0[1]+(p1[1]-p0[1])*t),(PI/2 if i%2 else .5,-a if i%2 else 0,0)); o.scale=(1.35,1,1) if i%2 else (1.2,1,1)
def ground(col='3a2a30',z=-.72): P('uv_sphere',M(col,.95),(0,.2,z-.5),(1.15,.7,.55),segments=40,ring_count=20)
# ---- the paths' colours: the ground behind (middle, edge), the light behind the thing, its name for the light in it
HUE={'samurai':('8a2038','1c0a16','ff9ab0'),'mender':('b87a28','2a1608','ffe6a0'),'whale':('1f7a96','06202e','aef4ff')}
I={}
def icon(name,hue):
    def w(f): I[name]=(hue,f); return f
    return w
# ================================================================ Samurai
@icon('sam_iai','samurai') # Iai Slash: a dash through, and the cut left hanging behind him
def _():
    streak(L(WHITE,4),-1.02,-.62,1.02,.6,.2,.1); streak(L('ff8aa4',2.2),-.8,-.72,.7,.18,.09,.2); streak(L('ff8aa4',2.2),-.55,-.1,.95,.8,.07,.2)
    with G(loc=(-.52,-.35,-.42),rot=PI/2-.53,s=.86): katana()
@icon('sam_moon','samurai') # Crescent Moon: a moon thrown
def _():
    crescent(L('ffffff',2.4),.86,.72,.36,.1,0,PI*.96,.12); crescent(L('ff9ab0',1.6),.93,.82,.3,.06,.12,PI*.96,.06)
    for z,x,w in((.42,-.95,.1),(0,-1.02,.13),(-.42,-.95,.1)): streak(L('ffc8d4',2),x,z,x+.85,z*.86,w,.2)
@icon('sam_step','samurai') # Swift Step: the sandal, and the wind of it
def _():
    with G(loc=(.16,0,-.06),rot=-.32,s=1.18,tilt=.5):
        w=M('c08a54',.55); P('cube',w,(0,0,0),(.62,.27,.055),bev=.05); [P('cube',M('8a5a34',.6),(x,0,-.2),(.06,.25,.17),bev=.02) for x in(-.26,.26)]
        for s in(-1,1): o=torus(M('d8304c',.6),.25,.05,(.12,s*.12,.05),(PI/2,0,s*.5)); o.scale=(1.1,1,.95)
    for z,x0,x1,w in((.42,-1,-.12,.09),(.12,-1.05,-.42,.12),(-.2,-1.02,-.38,.1),(-.5,-.95,-.02,.09)): streak(L(WHITE,3),x1,z-.02,x0,z-.2,w,.1)
@icon('sam_way','samurai') # Way of the Sword: the blade upright before the sun
def _():
    P('cylinder',M('ff4a3a',.6,0,1.3),(0,.5,.12),(1,1,1),UP,radius=.72,depth=.05,vertices=64)
    with G(loc=(-.06,0,-.38),s=.86): katana()
@icon('sam_flash','samurai') # Flash Draw: an inch of steel, and a flash
def _():
    with G(loc=(.06,0,.0),rot=.92,s=1.0):
        with G(loc=(0,0,-.98),s=.62): saya(1.35)
        katana(.3); 
    spark(L('ffffff',5),-.03,.0,.72); spark(L('ffb0c0',3),-.03,.0,.5,-.45,rot=PI/4)
@icon('sam_breath','samurai') # One Breath: the ring closes, and the cut goes through it
def _():
    torus(L('ff7a94',2.6),.72,.045,(0,.1,0),UP); torus(L('ffffff',2.6),.44,.05,(0,.05,0),UP)
    for k in range(4): a=PI/4+k*PI/2; flat(L('ffd0da',2),[(-.1,0),(.1,0),(0,-.17)],.04,(math.cos(a)*.62,.0,math.sin(a)*.62),(PI/2,PI/2-a,0),0)
    streak(L('ffffff',5),-1.0,-.34,1.0,.34,.17,-.3)
@icon('sam_wait','samurai') # Waiting Blade: left standing in the earth, to be gone back to
def _():
    ground(); 
    with G(loc=(.06,0,.52),rot=PI-.1,s=.82): katana()
    o=torus(L('ff9ab0',2.6),.5,.035,(0,-.2,-.6),(.3,0,0)); o.scale=(1.3,1,1)
@icon('sam_sheath','samurai') # Quiet Sheath: put away, and the wounds open after
def _():
    with G(loc=(-.5,0,-.62),rot=.72,s=.92): saya(1.18)
    with G(loc=(-.5+math.sin(.72)*1.1,0,-.62+math.cos(.72)*1.1),rot=.72+PI,s=.92): katana(.02)
    m=M('ffb8cc',.5,0,.7); [scaled(petal(m,x,z,1,a),s) for x,z,a,s in((-.5,.5,.6,.36),(.55,-.35,2.2,.42),(-.08,.1,1.2,0.01),(.12,-.72,.2,.3),(-.75,.05,3,.26))]
@icon('sam_moons','samurai') # Hundred Moons: moons all round him
def _():
    o=[(-.8,-.34,.17,0),(-.52,.16,.23,1),(.0,.34,.42,2),(.52,.16,.23,3),(.8,-.34,.17,4)] # the moon through its month, over his blade
    for x,z,r,k in o:
        m=L('ffffff' if k==2 else 'ffc8d6',2.6 if k==2 else 1.9)
        if k==2: P('cylinder',m,(x,0,z),(1,1,1),UP,radius=r,depth=.1,vertices=64,bev=.02)
        else: crescent(m,r,r*.84,r*(.42 if k in(0,4) else .62),.1,0,PI if k<2 else 0,x,z)
    with G(loc=(-.62,-.2,-.62),rot=PI/2-.02,s=.72): katana()
@icon('sam_mirror','samurai') # Mirror Stance: what strikes the blade goes back
def _():
    with G(loc=(.3,0,-.42),rot=.0,s=.86): katana()
    streak(L('ffd8a0',3),-.95,.78,.24,.16,.16,-.2)
    with G(loc=(.2,-.25,.12),rot=-.5): flat(L('ff5a72',3),[(0,.09),(-.62,.09),(-.62,.26),(-1.05,0),(-.62,-.26),(-.62,-.09),(0,-.09)],.06,(0,0,0),UP,.0)
    spark(L('ffffff',5),.3,.14,.5)
@icon('sam_bloom','samurai') # Hundred Blossoms: a flower made of cuts
def _():
    m=M('ff9ab8',.45,0,.55)
    for k in range(5): a=k*math.tau/5; o=petal(m,math.sin(a)*.46,math.cos(a)*.46,1,a); o.scale=(1.15,1.15,1)
    spark(L('fff2b0',3),0,0,.3,-.5,10,.45); [streak(L('ffffff',4),math.cos(a)*-1.0,math.sin(a)*-1.0,math.cos(a),math.sin(a),.05,-.42) for a in(.5,2.1)]
@icon('sam_horizon','samurai') # Horizon Cut: the world cut in two
def _():
    for s,x in((1,.1),(-1,-.1)): n=30; flat(M('ff5a48' if s>0 else 'c83040',.6,0,1.1),[(math.cos(a)*.74+x,s*(math.sin(a)*.74+.07)) for a in [PI*k/n for k in range(n+1)]],.12,(0,.2,.0),UP,.02)
    streak(L('ffffff',5),-1.05,0,1.05,.0,.15,-.2)
# ================================================================ Mender
def bell(s=1,loc=(0,0,0),rot=0,m=None):
    with G(loc=loc,rot=rot,s=s):
        b=m or M('f0a840',.24,.75,.12); lathe(b,[(0,.62),(.14,.61),(.27,.52),(.34,.3),(.38,.0),(.46,-.28),(.6,-.48),(.62,-.56),(.55,-.56)]); torus(b,.13,.04,(0,0,.72),UP); torus(M('ffd890',.2,.7,.2),.6,.045,(0,0,-.52)); P('uv_sphere',M('7a4a1a',.4,.6),(0,-.1,-.62),(.13,.13,.13))
@icon('men_peal','mender') # Peal: a bell, swung
def _():
    bell(.98,(-.05,0,.06),.38); [arc(L('fff2c8',3),r,a-.42,a+.42,.1,both=True) for r in(.8,.97) for a in(PI*1.08,PI*1.92)]
@icon('men_lantern','mender') # Lantern Seed
def _():
    P('uv_sphere',L('ffb030',.8),(0,.6,-.05),(.72,.02,.72)); lantern_()
def lantern_():
    m=M('6a4426',.35,.7); P('cylinder',m,(0,0,-.62),radius=.42,depth=.12,bev=.03); P('cone',m,(0,0,.46),radius1=.52,radius2=.12,depth=.32,bev=.02); torus(m,.18,.04,(0,0,.78),UP); [P('cylinder',m,(math.cos(a)*.38,math.sin(a)*.38,-.12),radius=.035,depth=.96) for a in [k*PI/3+.26 for k in range(6)]]; P('uv_sphere',L('fff0c0',5),(0,0,-.16),(.2,.2,.3)); P('cylinder',M('ffd070',.2,0,1.2),(0,0,-.14),radius=.3,depth=.82)
@icon('men_lift','mender') # Lift: a feather, carried
def _():
    w=M('fff4dc',.5,0,.35)
    with G(loc=(.1,0,.05),rot=.7,s=1.0):
        pts=[(0,-.75),(.2,-.45),(.3,-.05),(.27,.38),(.0,.82),(-.2,.42),(-.27,0),(-.18,-.45)]; flat(w,pts,.07,(0,0,0),UP,.02); flat(M('d8a860',.4,.3),[(-.025,-1.0),(.025,-1.0),(.012,.7),(-.012,.7)],.1,(0,-.02,0),UP,0); [flat(M('e0a848',.6),[(0,0),(.3,.13),(.28,.07)],.09,(0,-.005,z),(PI/2,0,0),0) for z in(-.38,.1)]
    arc(L('ffe6a0',3),.88,PI*1.05,PI*1.62,.13,both=True); arc(L('ffe6a0',2.4),.7,PI*1.1,PI*1.5,.09,both=True)
@icon('men_farbell','mender') # Farbell: thrown, and gone to
def _():
    bell(.66,(.34,0,.3),-.5); n=9
    for i in range(n): t=i/(n-1); P('uv_sphere',L('fff0c0',3),(-.86+t*.9,.05,-.62+math.sin(t*PI*.55)*.62),(.035+.045*t,)*3)
    o=torus(L('ffd070',2.6),.3,.035,(-.6,-.1,-.7),(.25,0,0))
@icon('men_light','mender') # Kindly Light: out, and home
def _():
    m=L('fff0c0',3); R=.36; n=20 # out to the star and home again, one stroke
    o=[(-.86,.36+.12),(.3,.36+.12)]+[(.3+(R+.12)*math.sin(PI*k/n),(R+.12)*math.cos(PI*k/n)) for k in range(1,n)]+[(.3,-.36-.12),(-.36,-.36-.12)]; q=[(-.86,.36-.12),(.3,.36-.12)]+[(.3+(R-.12)*math.sin(PI*k/n),(R-.12)*math.cos(PI*k/n)) for k in range(1,n)]+[(.3,-.36+.12),(-.36,-.36+.12)]
    k=len(o); me=bpy.data.meshes.new('u'); me.from_pydata([(x,0,z) for x,z in o+q],[],[(i,i+1,k+i+1,k+i) for i in range(k-1)]); b=bpy.data.objects.new('u',me); me.materials.append(m); bpy.context.collection.objects.link(b); b.modifiers.new('s','SOLIDIFY').thickness=.12
    flat(m,[(-.34,-.08),(-.34,-.64),(-.92,-.36)],.12,(0,0,0),UP,.0); spark(L('ffffff',5),.7,0,.42); spark(L('ffc040',3),.7,0,.3,-.4,rot=PI/4)
@icon('men_wind','mender') # Second Wind: a halo for everyone
def _():
    o=torus(L('ffe08a',3),.36,.05,(0,-.1,.62),(.42,0,0)); w=M('fff8ea',.45,0,.45); w2=M('ffe2b0',.5,0,.35)
    fe=lambda l,b:[(0,0),(b,l*.35),(b*1.05,l*.72),(b*.6,l*.95),(0,l),(-b*.6,l*.9),(-b*.8,l*.6),(-b*.6,l*.25)]
    for s in(-1,1):
        for i,(l,a,b) in enumerate(((1.12,.5,.13),(1.06,.82,.13),(.94,1.16,.12),(.76,1.52,.11),(.56,1.9,.1))): flat(w if i%2==0 else w2,fe(l,b),.07,(s*.05,-.05*i,-.38),(PI/2,s*a,0),.02)
    P('uv_sphere',L('fff4d0',4),(0,-.35,-.34),(.13,.13,.13))
@icon('men_song','mender') # Evensong: the bell hung high, tolling over everyone
def _():
    bell(.66,(0,0,.32))
    for i,R in enumerate((.36,.62,.9)): torus(L(('ffffff','ffe6a0','ffc860')[i],2.6-.5*i),R,.04,(0,-.1,-.44),(.42,0,0))
# ================================================================ Whalesinger: the first three, to try the idea
def whale(m,m2):
    pts=[(-.98,.1),(-.8,.36),(-.4,.5),(.05,.42),(.42,.18),(.62,.1),(.78,.42),(.98,.56),(.92,.24),(.98,-.04),(.7,.0),(.42,-.12),(.0,-.32),(-.45,-.36),(-.85,-.2)]; flat(m,pts,.42,(0,0,0),UP,.14); flat(m2,[(-.96,.02),(-.6,-.02),(-.15,-.1),(.2,-.22),(-.45,-.34),(-.85,-.19)],.46,(0,-.01,0),UP,.03); flat(m,[(0,0),(.3,-.36),(.42,-.5),(.12,-.44),(-.12,-.14)],.1,(-.3,-.28,-.12),UP,.03); P('uv_sphere',M('0a2030',.2),(-.66,-.3,.12),(.05,.04,.05)); P('uv_sphere',L('ffffff',3),(-.675,-.34,.14),(.018,.012,.018))
WH=lambda:(M('5ad0ee',.3,0,.55,coat=1),M('e8fcff',.4,0,.5))
@icon('wha_call','whale') # the whale, and its song
def _():
    with G(loc=(.04,0,-.08),rot=-.12,s=.9): whale(*WH())
    [arc(L('e8ffff',3),r,PI*.3,PI*.7,.08,cx=-.42,cz=.32,both=True) for r in(.32,.5)]
@icon('wha_fluke','whale') # Fluke: the tail coming down
def _():
    with G(loc=(0,0,-.05),s=1.02): flat(WH()[0],[(-.13,-.95),(-.1,-.3),(-.2,.02),(-.55,.16),(-.92,.5),(-.72,.6),(-.3,.52),(0,.3),(.3,.52),(.72,.6),(.92,.5),(.55,.16),(.2,.02),(.1,-.3),(.13,-.95)],.2,(0,0,0),UP,.07)
    [P('uv_sphere',L('dffaff',2.4),(x,-.1,z),(r,r,r)) for x,z,r in((-.62,-.5,.07),(-.8,-.2,.05),(.66,-.46,.08),(.84,-.12,.05),(-.42,-.76,.09),(.45,-.78,.07))]
@icon('wha_breach','whale') # Breach: up through the ground
def _():
    with G(loc=(.05,.1,.12),rot=1.05,s=.86): whale(*WH())
    [streak(L('dffaff',3),x*.35,-.62,x,z,.11,-.3) for x,z in((-.85,.05),(-.6,.32),(.62,.3),(.86,-.02))]; torus(L('ffffff',3),.7,.05,(0,-.1,-.6),(.35,0,0))
# ---- the picture round it
def back(hue,S):
    mid,edge,lt=[tuple(int(h[i:i+2],16) for i in(0,2,4)) for h in HUE[hue]]; g=Image.new('L',(S,S)); d=g.load(); c=S/2
    for y in range(S):
        for x in range(S): d[x,y]=max(0,min(255,int(255*(1-(math.hypot(x-c,y-c*.92)/(S*.62))**1.5))))
    im=Image.composite(Image.new('RGB',(S,S),mid),Image.new('RGB',(S,S),edge),g); r=Image.new('L',(S,S),0); q=ImageDraw.Draw(r)
    for k in range(9): a=k*math.tau/9+.35; q.polygon([(c,c),(c+S*math.cos(a-.09),c+S*math.sin(a-.09)),(c+S*math.cos(a+.09),c+S*math.sin(a+.09))],fill=26) # faint rays: it is an event, not a thing on a shelf
    r=ImageChops.multiply(r.filter(ImageFilter.GaussianBlur(S/60)),g); return Image.composite(Image.new('RGB',(S,S),lt),im,r).convert('RGBA'),lt
def finish(p,hue,size=128):
    im=Image.open(p).convert('RGBA'); S=im.size[0]; bg,lt=back(hue,S); a=im.getchannel('A')
    halo=Image.new('RGBA',(S,S),lt+(0,)); halo.putalpha(a.filter(ImageFilter.GaussianBlur(S/11)).point(lambda v:int(v*.5))); out=Image.alpha_composite(bg,halo)
    dark=Image.new('RGBA',(S,S),(12,5,12,0)); dark.putalpha(a.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(S/90)).point(lambda v:int(v*.9))); out=Image.alpha_composite(Image.alpha_composite(out,dark),im)
    hot=ImageChops.multiply(out.convert('RGB'),out.convert('L').point(lambda v:0 if v<205 else int((v-205)*5)).convert('RGB')); out=ImageChops.screen(out.convert('RGB'),hot.filter(ImageFilter.GaussianBlur(S/26)).point(lambda v:int(v*.8)))
    return out.resize((size,size),Image.LANCZOS)
if __name__=='__main__':
    for k,(hue,f) in I.items():
        if ONLY and k not in ONLY: continue
        t=time.time(); reset(); S=bpy.context.scene; S.cycles.samples=24; S.camera.location=(0,-6,0); S.camera.rotation_euler=(PI/2,0,0); f(); p=f'{OUT}/{k}.png'; S.render.filepath=p; bpy.ops.render.render(write_still=True); finish(p,hue).save(f'{OUT}/{k}.webp',quality=92); print(k,round(time.time()-t,1),flush=True)
