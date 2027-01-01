# (tools/models/props.py) What stands about the towns: barrels, crates, sacks, timber, a stall, a bench. Modelled here with houses.py's tools, one mesh each on one painted sheet.
#   python3 props.py <outdir> [--shot]      (houses.py beside it; its paint in /tmp/work/houses/tex)
import sys, math, os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy, houses as H
from houses import *
from houses import Mesh, Vector, Matrix
H.UVS['deal']=1/1.7
QUAD={'timber':(0,0),'deal':(1,0),'stone':(0,1),'plaster':(1,1)}
IRON=(.15,.155,.19); CANVAS=(.86,.80,.66)
def tone(M,i0,col):
    for i in range(i0,len(M.col)): M.col[i]=tuple(a*b for a,b in zip(M.col[i],col))
def quad(M,mat,pts,col,out=None,two=False):
    P=[Vector(p) for p in pts]; n=(P[1]-P[0]).cross(P[2]-P[0]); 
    if out is not None and n.dot(Vector(out))<0: P=P[::-1]
    a=P[0]; X=(P[1]-P[0]).normalized(); Y=n.normalized().cross(X) if n.length>0 else Vector((0,0,1)); uv=[((p-a).dot(X)*.5+.1,(p-a).dot(Y)*.5+.1) for p in P]
    M.face(mat,P,uv,col); 
    if two: o_=n.normalized()*-.014 if n.length else Vector(); M.face(mat,[p+o_ for p in P[::-1]],uv[::-1],tuple(c*.7 for c in col) if not isinstance(col,list) else [tuple(k*.7 for k in c) for c in col][::-1])
def lathe(M,mat,c,prof,n,col,a0=0,caps=(None,None),axis=None,seams=0,uvk=.9):
    """rings of (radius,height) turned about an axis through c"""
    c=Vector(c); R=axis or Matrix.Identity(3); r=M.r; cs=[tint(r,.13) for _ in range(n)]
    f=lambda i,k:c+R@Vector((math.cos(a0+i/n*T)*prof[k][0],math.sin(a0+i/n*T)*prof[k][0],prof[k][1]))
    for i in range(n):
        ou=r.random()
        for k in range(len(prof)-1):
            P=[f(i,k),f(i+1,k),f(i+1,k+1),f(i,k+1)]; am=a0+(i+.5)/n*T; o=R@Vector((math.cos(am),math.sin(am),0)); w=T*prof[k][0]/n
            if abs(prof[k][0])<1e-4: P=P[1:]
            nn=(P[1]-P[0]).cross(P[2]-P[0]); m=sum(P,Vector())/len(P)-c; flat=abs(prof[k+1][1]-prof[k][1])<1e-4
            uv=[(ou+q[1]*uvk,ou+q[0]) for q in ((0,prof[k][1]),(w*uvk,prof[k][1]),(w*uvk,prof[k+1][1]),(0,prof[k+1][1]))][-len(P):]; cc=tuple(a*b for a,b in zip(col,cs[i]))
            if nn.dot(o if not flat else R@Vector((0,0,1)))<0: P,uv=P[::-1],uv[::-1]
            M.face(mat,P,uv,cc)
def planks(M,mat,c,X,Y,N,w,h,k,th=.03,tn=.15,gap=.01):
    """k boards side by side along X, each running along Y"""
    R=Matrix((X,Y,N)).transposed()
    H.LITE=True # (square-edged: they are many)
    for i in range(k): box(M,mat,Vector(c)+Vector(X)*(-w/2+(i+.5)*w/k),(w/k-gap,h,th),R,.012,tn,1,skip=((2,-1),) if N[2]<.5 else ())
    H.LITE=False
def barrel(M,c=(0,0,0),h=.92,w=.36,ax=None):
    n=12; c=Vector(c); R=ax or Matrix.Identity(3); pr=[(w*.80,0),(w*.94,h*.2),(w,h*.42),(w,h*.58),(w*.94,h*.8),(w*.80,h)]
    lathe(M,'deal',c,pr,n,(.82,.78,.74),axis=R); lathe(M,'timber',c,[(w*.80,h),(w*.70,h)],n,(1.6,1.55,1.5),axis=R); lathe(M,'timber',c,[(w*.70,h),(w*.70,h-.05)],n,(.7,.7,.7),axis=R); lathe(M,'deal',c,[(w*.70,h-.05),(0.0001,h-.05)],n,(.72,.66,.6),axis=R)
    for z,q in ((.09,.875),(.27,.985),(.73,.985),(.91,.875)): lathe(M,'plaster',c,[(w*q+.004,h*z-.028),(w*q+.022,h*z-.022),(w*q+.022,h*z+.022),(w*q+.004,h*z+.028)],n,IRON,axis=R)
def crate(M,c,s,h=None,a=0,mat='deal',lid=True,brace=True,sx=None):
    h=h or s; sx=sx or s; c=Vector(c); R0=rz(a); X,Y,Z=R0@Vector((1,0,0)),R0@Vector((0,1,0)),Vector((0,0,1)); t=.035; mid=c+Z*h/2
    for s_ in (-1,1):
        k=max(3,int(h/.2)); planks(M,mat,mid+Y*s_*(s/2-t),Z,X,Y*s_,h-.03,sx-.04,k,t); planks(M,mat,mid+X*s_*(sx/2-t),Z,Y,X*s_,h-.03,s-.04,k,t)
        for q in (-1,1):
            box(M,mat,mid+Y*s_*(s/2+.008)+X*q*(sx/2-.05),(.11,.045,h),R0,.014,.1,2,1.28); box(M,mat,mid+X*s_*(sx/2+.008)+Y*q*(s/2-.05),(.045,.11,h),R0,.014,.1,2,1.28)
            box(M,mat,mid+Y*s_*(s/2+.012)+Z*q*(h/2-.055),(sx-.2,.045,.10),R0,.014,.1,0,1.28); box(M,mat,mid+X*s_*(sx/2+.012)+Z*q*(h/2-.055),(.045,s-.2,.10),R0,.014,.1,1,1.28)
        if brace:
            L=math.hypot(sx-.26,h-.24); g=math.atan2(h-.24,sx-.26); box(M,mat,mid+Y*s_*(s/2+.004),(L,.035,.085),R0@Matrix.Rotation(-g*s_,3,'Y'),.012,.1,0,1.25)
            L=math.hypot(s-.26,h-.24); g=math.atan2(h-.24,s-.26); box(M,mat,mid+X*s_*(sx/2+.004),(.035,L,.085),R0@Matrix.Rotation(g*s_,3,'X'),.012,.1,1,1.25)
    if lid:
        k=max(4,int(sx/.2)); planks(M,mat,c+Z*(h+.005),X,Y,Z,sx+.03,s+.03,k,.04); 
        for q in (-1,1): box(M,mat,c+Z*(h+.035)+Y*q*(s/2-.12),(sx,.09,.035),R0,.012,.1,0,1.25)
    else:
        for i in range(2): planks(M,'timber',c+Z*(.05),X,Y,Z,sx-.08,s-.08,4,.03) if i==0 else None
def sack(M,c,s=.35,a=0,lie=False,col=CANVAS):
    n=9; i0=len(M.col); c=Vector(c); R=rz(a)
    if lie: R=R@Matrix.Rotation(math.pi/2-.12,3,'X'); 
    f=.72 if lie else 1; pr=[(.0001,0),(s*.80,.0),(s*1.0,s*.32),(s*1.02,s*.85),(s*.84,s*1.4),(s*.34,s*1.78),(s*.26,s*1.9),(s*.44,s*2.16),(s*.0001,s*2.04)]
    r=M.r; v0=len(M.v); lathe(M,'plaster',(0,0,0),pr,n,col,a0=r.random())
    for i in range(v0,len(M.v)):
        p=Vector(M.v[i]); k=1+.07*math.sin(p.x*9+p.z*7+s*20)+.05*math.sin(p.y*11-p.z*5); p=Vector((p.x*k,p.y*k*f,p.z)); p=R@p; p.z=max(p.z+(s*f*.92 if lie else 0),.0) ; M.v[i]=tuple(p+c)
    q=(c+R@Vector((0,0,s*1.84))+Vector((0,0,s*f*.92 if lie else 0))); lathe(M,'timber',q,[(s*.30,-.03),(s*.35,0),(s*.30,.03)],n,(1.7,1.4,1.0),axis=R)
def flag(M,col):
    lathe(M,'timber',(0,0,0),[(.045,0),(.035,1.18),(.0001,1.18)],6,(1.4,1.35,1.3)); lathe(M,'plaster',(0,0,1.18),[(.0001,-.02),(.06,.02),(.05,.05),(.0001,.14)],6,(1.25,.95,.4)); beam(M,(0,-.06,1.08),(0,1.02,1.08),.05,.05,(1,0,0))
    n=6; Y0,Y1=.05,.98
    x=lambda j,i:.05*math.sin(j*1.1+i*.5)*i/5
    for j in range(n):
        for i in range(5):
            a,b=j/n,(j+1)/n; g=lambda u,k:( x(u*n,k), Y0+(Y1-Y0)*u, 1.06-(.74+(.2*(1-abs(u*2-1)) if k==5 else 0) if k==5 else .148*k*1.0)); P=[g(a,i),g(b,i),g(b,i+1),g(a,i+1)]; s=.86+.2*math.sin(j*1.1+1); edge=(j in(0,n-1) or i==4); c=(1.15,.92,.45) if edge else col; quad(M,'plaster',P,tuple(k*s for k in c),(1,0,0),True)
    st=[]
    for s_ in (-1,1): # a star of four points, the town's
        cy,cz=(Y0+Y1)/2,.72; pts=[(s_*.075,cy+math.sin(i*T/8)*(.17 if i%2==0 else .05),cz+math.cos(i*T/8)*(.2 if i%2==0 else .05)) for i in range(8)]
        for i in range(8): quad(M,'plaster',[(s_*.08,cy,cz),pts[i],pts[(i+1)%8]],(1.2,1.05,.72),(s_,0,0))
def logs(M):
    ends=[]
    for z,row in ((.23,(-.48,0,.48)),(.62,(-.24,.24))):
        for y in row:
            L=2.75+M.r.uniform(-.2,.2); R=.235; o=M.r.uniform(-.1,.1); ax=Matrix.Rotation(math.pi/2,3,'Y'); lathe(M,'timber',(-L/2+o,y,z),[(R*.97,0),(R,L*.3),(R*.98,L*.7),(R,L)],9,(1.15,1.1,1.05),axis=ax,uvk=.5)
            for s_ in (-1,1):
                c=Vector((o+s_*(L/2),y,z)); n=9; rg=[c+Vector((0,math.cos(i*T/n)*R,math.sin(i*T/n)*R)) for i in range(n)]
                for i in range(n):
                    a,b=rg[i],rg[(i+1)%n]; quad(M,'deal',[a,b,c+(b-c)*.82,c+(a-c)*.82],(.55,.5,.46),(s_,0,0)); quad(M,'deal',[c+(a-c)*.82,c+(b-c)*.82,c+(b-c)*.4,c+(a-c)*.4],(1.3,1.2,1.05),(s_,0,0)); quad(M,'deal',[c+(a-c)*.4,c+(b-c)*.4,c],(1.05,.92,.75),(s_,0,0))
    for x in (-.8,.8): 
        for y in (-.74,.74): box(M,'timber',(x,y,.22),(.09,.07,.5),None,.015,.1,2)
def stonepile(M):
    r=M.r
    for z,k,w in ((.17,((-.6,-.4),(0,-.45),(.6,-.38),(-.62,.1),(0,.05),(.6,.12),(-.3,.5),(.35,.52)),.5),(.5,((-.32,-.22),(.3,-.2),(0,.25)),.48),(.82,((.02,-.02),),.46)):
        for x,y in k: box(M,'stone',(x+r.uniform(-.04,.04),y+r.uniform(-.04,.04),z),(w*r.uniform(.95,1.2),w*r.uniform(.8,.95),.33),rz(r.uniform(-.35,.35)),.05,.16)
def target_(M):
    c=Vector((0,-.10,.86)); n=16; tilt=Matrix.Rotation(-.16,3,'X'); N=tilt@Vector((0,-1,0)); U=tilt@Vector((0,0,1)); X=Vector((1,0,0)); at=lambda a,R_,d=0:c+X*math.cos(a)*R_+U*math.sin(a)*R_+N*d
    rings=[(.50,.45,(1.0,.74,.36)),(.45,.36,(.95,.90,.80)),(.36,.26,(.85,.28,.22)),(.26,.16,(.95,.90,.80)),(.16,.0,(.85,.28,.22))]
    for i in range(n):
        a,b=i/n*T,(i+1)/n*T; quad(M,'plaster',[at(a,.5),at(b,.5),at(b,.5,-.16),at(a,.5,-.16)],(.82,.60,.30),at((a+b)/2,1)-c); quad(M,'plaster',[at(a,.5,-.16),at(b,.5,-.16),c-N*.16],(.6,.45,.24),-N)
        for o,q,col in rings: 
            P=[at(a,o,.01),at(b,o,.01)]+([at(b,q,.01),at(a,q,.01)] if q else [c+N*.01]); quad(M,'plaster',P,tuple(k*M.r.uniform(.92,1.05) for k in col),N)
    for s_ in (-1,1): beam(M,(s_*.52,-.18,0),(s_*.12,.02,1.42),.08,.07,(0,-1,0),'deal')
    beam(M,(0,.46,0),(0,.05,1.36),.08,.07,(1,0,0),'deal'); beam(M,(-.42,-.13,.36),(.42,-.13,.36),.07,.06,(0,-1,0),'deal')
    for x,z,d in ((.12,.1,.5),(-.2,-.08,.46)): p=c+X*x+U*z; e=p+N*d; beam(M,p,e,.022,.022,(1,0,0),'deal',.004); [quad(M,'plaster',[e-N*.13,e-N*.02+q*.05,e+q*.05,e-N*.0],(.9,.9,.95),X,True) for q in (U,-U)]
def tent(M):
    a,h=1.12,2.05; cols=((.92,.86,.72),(.62,.24,.22)); n=5; r=M.r
    for s_ in (-1,1):
        for j in range(n):
            y0,y1=-a+2*a*j/n,-a+2*a*(j+1)/n; k=5
            for i in range(k):
                f=lambda t:(s_*(.03+a*t+.10*math.sin(t*math.pi)*-1), h*(1-t)+(.0)); (x0,z0),(x1,z1)=f(i/k),f((i+1)/k); quad(M,'plaster',[(x0,y0,z0),(x0,y1,z0),(x1,y1,z1),(x1,y0,z1)],tuple(c*(1-.1*(i/k)) for c in cols[j%2]),(s_,0,1),True)
        beam(M,(s_*1.18,-a-.03,-.02),(-s_*.12,-a-.03,h+.2),.075,.06,(0,-1,0)); beam(M,(s_*1.18,a+.03,-.02),(-s_*.12,a+.03,h+.2),.075,.06,(0,1,0))
        quad(M,'plaster',[(s_*1.02,-a+.02,0),(s_*.0,-a+.02,h-.05),(s_*.34,-a-.10,.62),(s_*.72,-a-.12,0)],(.98,.92,.78),(0,-1,0),True); quad(M,'plaster',[(0,a-.02,h-.05),(s_*1.0,a-.02,0),(0,a-.02,0)],(.84,.78,.66),(0,1,0),True)
    beam(M,(0,-a-.12,h),(0,a+.12,h),.07,.07,(1,0,0)); box(M,'plaster',(0,.2,.05),(1.3,1.5,.08),None,.02,.05); tone(M,len(M.col)-40,(.7,.35,.3)); lathe(M,'plaster',(-.35,.78,.16),[(.0001,-.02),(.14,-.02),(.16,.06),(.12,.16),(.0001,.17)],8,(.9,.85,.75))
def rack(M):
    for s_ in (-1,1): beam(M,(s_*.42,-.18,0),(s_*.42,.1,.98),.08,.07,(1,0,0)); beam(M,(s_*.42,.26,0),(s_*.42,.06,.9),.07,.06,(1,0,0))
    for z,y in ((.30,-.12),(.80,.03)): beam(M,(-.5,y,z),(.5,y,z),.09,.06,(0,-1,0),'deal')
    for i,x in enumerate((-.28,-.06,.16,.33)):
        b,t=Vector((x,-.30,.04)),Vector((x,.02,1.06)); d=(t-b).normalized(); X=Vector((1,0,0)); N=d.cross(X)
        if i==2: # an axe
            beam(M,b,b+d*.95,.045,.045,(0,-1,0),'deal'); q=b+d*.82; quad(M,'plaster',[q-d*.05,q+X*.17-d*.13,q+X*.19+d*.11,q+d*.05],(.72,.76,.84),-N,True)
        elif i==3: beam(M,b,b+d*1.2,.036,.036,(0,-1,0),'deal'); q=b+d*1.2; [quad(M,'plaster',[q,q+X*s_*.05+d*.07,q+d*.24],(.74,.78,.86),-N,True) for s_ in (-1,1)]
        else: # a sword, point down
            q=b+d*.72; [quad(M,'plaster',[b,b+X*s_*.045+d*.12,q+X*s_*.05,q-N*.012],(.76,.80,.88) if s_>0 else (.52,.55,.64),-N,True) for s_ in (-1,1)]; box(M,'plaster',q,(.24,.05,.045),None,.01,.05); tone(M,len(M.col)-60,(.9,.68,.32)); beam(M,q,q+d*.2,.04,.04,(0,-1,0),'timber'); blob(M,'plaster',q+d*.23,.04,(1.0,.78,.36))
def barrow(M):
    for s_ in (-1,1): beam(M,(s_*.17,1.12,.42),(s_*.40,-1.02,.62),.08,.07,(0,0,1)); beam(M,(s_*.36,-.42,0),(s_*.36,-.30,.56),.08,.07,(1,0,0)); beam(M,(s_*.36,-.30,.40),(s_*.30,.2,.44),.05,.05,(1,0,0))
    c=Vector((0,1.02,.29)); ax=Matrix.Rotation(math.pi/2,3,'Y'); 
    for x in (-.05,): lathe(M,'timber',c+Vector((x,0,0)),[(.20,0),(.28,0),(.28,.1),(.20,.1),(.20,0)],12,(1.1,1.05,1),axis=ax); lathe(M,'plaster',c+Vector((x+.015,0,0)),[(.281,0),(.292,0),(.292,.07),(.281,.07)],12,IRON,axis=ax)
    for k in range(3): a=k*math.pi/3; d=Vector((0,math.cos(a),math.sin(a))); beam(M,c-d*.21,c+d*.21,.05,.05,(1,0,0),'deal')
    beam(M,c-Vector((.24,0,0)),c+Vector((.24,0,0)),.05,.05,(0,0,1))
    b=[(-.26,-.48),(.26,-.48),(.24,.60),(-.24,.60)]; t=[(-.46,-.62),(.46,-.62),(.40,.78),(-.40,.78)]; z0,z1=.55,.86
    quad(M,'deal',[(*p,z0+.02) for p in b],(.7,.66,.62),(0,0,1)); quad(M,'deal',[(*p,z0-.02) for p in b],(.5,.46,.44),(0,0,-1))
    for i in range(4):
        j=(i+1)%4; m=Vector(((b[i][0]+b[j][0])/2,(b[i][1]+b[j][1])/2,0))-Vector((0,.05,0))
        for q in range(2): e=lambda u,w:Vector((b[u][0]+(t[u][0]-b[u][0])*w,b[u][1]+(t[u][1]-b[u][1])*w,z0+(z1-z0)*w)); P=[e(i,q*.5+.01),e(j,q*.5+.01),e(j,q*.5+.49),e(i,q*.5+.49)]; k=M.r.uniform(.85,1.1); quad(M,'deal',P,(k,k,k),m); inn=[p-m.normalized()*.04 for p in P]; quad(M,'deal',inn,(k*.7,k*.68,k*.66),-m)
        beam(M,e(i,1.0),e(j,1.0),.055,.05,(0,0,1),'timber')
    for q in range(16): blob(M,'plaster',(M.r.uniform(-.28,.28),M.r.uniform(-.42,.55),.80+M.r.uniform(-.02,.08)),M.r.uniform(.09,.14),(.95,.72,.32) if q%4 else (.55,.68,.34))
def bucket(M,arrows=False):
    h,w=(.52,.24) if arrows else (.44,.26); n=10; lathe(M,'deal',(0,0,0),[(w*.82,0),(w,h)],n,(.86,.8,.74)); lathe(M,'deal',(0,0,0),[(w,h),(w*.88,h)],n,(1.3,1.25,1.2)); 
    for z,q in ((.16,.86),(.82,.975)): lathe(M,'plaster',(0,0,0),[(w*q+.004,h*z-.025),(w*q+.016,h*z-.02),(w*q+.018,h*z+.02),(w*q+.004,h*z+.025)],n,IRON)
    for i in range(n): a,b=i/n*T,(i+1)/n*T; quad(M,'deal',[(math.cos(a)*w*.88,math.sin(a)*w*.88,h),(math.cos(b)*w*.88,math.sin(b)*w*.88,h),(math.cos(b)*w*.86,math.sin(b)*w*.86,h-.1),(math.cos(a)*w*.86,math.sin(a)*w*.86,h-.1)],(.5,.46,.44),(-math.cos((a+b)/2),-math.sin((a+b)/2),0)); quad(M,'plaster',[(0,0,h-.09),(math.cos(a)*w*.87,math.sin(a)*w*.87,h-.09),(math.cos(b)*w*.87,math.sin(b)*w*.87,h-.09)],(.22,.18,.16) if arrows else ((.34,.56,.72) if i%3 else (.62,.82,.95)),(0,0,1))
    if arrows:
        for i in range(9):
            a=i*2.4; q=Vector((math.cos(a)*.035*(i**.5)*1.5,math.sin(a)*.035*(i**.5)*1.5,.3)); d=Vector((math.cos(a)*.16,math.sin(a)*.16,1)).normalized(); e=q+d*M.r.uniform(.56,.70); beam(M,q,e,.02,.02,(1,0,0),'deal',.003); X=d.cross(Vector((math.sin(a),-math.cos(a),.1))).normalized(); Y=d.cross(X)
            for v in (X,-X,Y,-Y): quad(M,'plaster',[e-d*.16,e-d*.12+v*.045,e-d*.01+v*.045,e],(.92,.9,.88) if i%3 else (.78,.26,.22),v.cross(d),True)
    else:
        m=8; pts=[Vector((math.cos(math.pi*i/m)*w*1.02,.10+.03*math.sin(math.pi*i/m),h-.02+math.sin(math.pi*i/m)*.13)) for i in range(m+1)]; [beam(M,pts[i],pts[i+1],.022,.022,(0,1,0),'timber',.004) for i in range(m)]
def ladder(M):
    for s_ in (-1,1): beam(M,(s_*.46,.0,0),(s_*.40,.08,3.35),.10,.07,(1,0,0),'deal')
    for i in range(10): z=.28+i*.32; box(M,'deal',(0,.007+z*.0239,z),(.92,.055,.055),None,.012,.12,0)
def pallet(M):
    for y in (-.55,0,.55): box(M,'timber',(0,y,.08),(1.3,.12,.16),None,.015,.1)
    planks(M,'deal',(0,0,.19),(1,0,0),(0,1,0),(0,0,1),1.32,1.3,6,.045,.15,.04)
def rock(M,w,d,h):
    r=M.r; n=7; prof=[(1,0),(1.04,.25),(.86,.68),(.5,.94),(0,1)]; J=[[r.uniform(.84,1.14) for _ in range(n)] for _ in prof]; f=lambda i,k:Vector((math.cos((i%n)/n*T+k*.12)*prof[k][0]*J[k][i%n]*w/2,math.sin((i%n)/n*T+k*.12)*prof[k][0]*J[k][i%n]*d/2,prof[k][1]*h*(1 if k in(0,4) else J[k][(i+2)%n])))
    for k in range(4):
        for i in range(n):
            P=[f(i,k),f(i+1,k),f(i+1,k+1),f(i,k+1)][:4 if k<3 else 3]; q=(.80,.92,1.06,1.16)[k]*r.uniform(.9,1.08); 
            for tri in ([P] if len(P)==3 else [[P[0],P[1],P[2]],[P[0],P[2],P[3]]]): quad(M,'stone',tri,(q,q,q*.98),sum(tri,Vector())/3-Vector((0,0,h*.2)))
def lily(M):
    for x,y,R,a in ((0,0,.24,.3),(.17,.2,.13,2.1),(-.2,.14,.11,4)):
        n=9; pts=[Vector((x+math.cos(a+.25+i/(n)*(T-.5))*R,y+math.sin(a+.25+i/n*(T-.5))*R,.02+.012*(i%2))) for i in range(n+1)]
        for i in range(n): quad(M,'plaster',[(x,y,.012),pts[i],pts[i+1]],(.34,.56,.30) if i%2 else (.40,.64,.33),(0,0,1),True)
    for k in range(2):
        for i in range(6): a=i/6*T+k*.5; d=Vector((math.cos(a),math.sin(a),0)); s_=Vector((-d.y,d.x,0)); c=Vector((.02,-.03,.03)); quad(M,'plaster',[c,c+d*.05+s_*.024+Vector((0,0,.02+k*.02)),c+d*(.10-.03*k)+Vector((0,0,.04+k*.035)),c+d*.05-s_*.024+Vector((0,0,.02+k*.02))],(1.2,.86,1.0) if k else (1.2,1.12,1.2),(0,0,1),True)
def stall(M):
    W,D=2.3,1.15
    for sx in (-1,1):
        beam(M,(sx*W/2,-D/2,0),(sx*W/2,-D/2,2.12),.11,.11,(0,-1,0)); beam(M,(sx*W/2,D/2,0),(sx*W/2,D/2,2.62),.11,.11,(0,-1,0)); beam(M,(sx*W/2,-D/2-.32,1.98),(sx*W/2,D/2+.05,2.60),.08,.08,(1,0,0)); beam(M,(sx*W/2,-D/2,1.5),(sx*(W/2-.42),-D/2,2.0),.07,.06,(0,-1,0))
    beam(M,(-W/2-.1,-D/2,2.04),(W/2+.1,-D/2,2.04),.1,.09,(0,-1,0)); beam(M,(-W/2-.1,D/2,2.56),(W/2+.1,D/2,2.56),.1,.09,(0,-1,0))
    n=9; k=6; cols=((.95,.89,.76),(.70,.25,.22)) # the awning, sagging a little between its poles
    f=lambda u,t:(-W/2-.16+(W+.32)*u, D/2+.16-(D+.66)*t, 2.68-.66*t-.07*math.sin(t*math.pi)-.035*math.sin(u*math.pi)*math.sin(t*math.pi))
    for i in range(n):
        for j in range(k): quad(M,'plaster',[f(i/n,j/k),f((i+1)/n,j/k),f((i+1)/n,(j+1)/k),f(i/n,(j+1)/k)],tuple(c*(.94+.1*math.sin(j*1.2)) for c in cols[i%2]),(0,-.3,1),True)
        a,b=Vector(f(i/n,1)),Vector(f((i+1)/n,1)); m=(a+b)/2; quad(M,'plaster',[a,b,b-Vector((0,.02,.15)),m-Vector((0,.03,.26)),a-Vector((0,.02,.15))],cols[i%2],(0,-1,0),True)
    planks(M,'deal',(0,-.02,.90),(0,1,0),(1,0,0),(0,0,-1),D*.86,W+.1,4,.05); planks(M,'deal',(0,-D/2+.06,.46),(1,0,0),(0,0,1),(0,-1,0),W-.1,.84,11,.035); box(M,'timber',(0,-D/2+.02,.80),(W+.04,.07,.1),None,.015); box(M,'timber',(0,-D/2+.02,.12),(W-.1,.06,.1),None,.015)
    r=M.r
    for q,(x,col) in enumerate(((-.84,(.80,.24,.18)),(-.28,(.50,.68,.30)),(.28,(.95,.70,.28)),(.84,(.64,.46,.74)))): # its trays of goods, tipped to the buyer
        R=Matrix.Rotation(.26,3,'X'); c=Vector((x,-.16,1.02)); box(M,'timber',c,(.50,.56,.05),R,.01)
        for s_ in (-1,1): box(M,'deal',c+R@Vector((s_*.24,0,.05)),(.035,.56,.12),R,.01,.1,1); box(M,'deal',c+R@Vector((0,s_*.27,.05)),(.50,.035,.12),R,.01,.1,0)
        for i in range(4):
            for j in range(4): blob(M,'plaster',c+R@Vector((-.165+i*.11+r.uniform(-.015,.015),-.19+j*.125,.085+r.random()*.03)),r.uniform(.06,.078),tuple(k*r.uniform(.88,1.12) for k in col))
    for i in range(5): x=-.9+i*.45; e=Vector((x,D/2-.02,2.36)); beam(M,e+Vector((0,0,.2)),e,.015,.015,(0,1,0),'timber',.002); [blob(M,'plaster',e+Vector((r.uniform(-.05,.05),r.uniform(-.05,.05),-.07*j)),.085-.012*j,(.45,.58,.30) if i%2 else (.80,.62,.34)) for j in range(3)]
    crate(M,(W/2+.02,-D/2-.42,0),.44,.36,.2); barrel(M,(-W/2+.1,-D/2-.42,0),.62,.25)
def bench(M):
    for s_ in (-1,1): box(M,'timber',(s_*.6,0,.21),(.13,.36,.42),None,.03,.1,2); box(M,'timber',(s_*.6,0,.05),(.17,.50,.10),None,.03,.1,1)
    planks(M,'deal',(0,0,.45),(0,1,0),(1,0,0),(0,0,-1),.50,1.6,3,.07); beam(M,(-.6,0,.20),(.6,0,.20),.09,.06,(0,-1,0))
def lamp(M):
    for i,(w,z,h) in enumerate(((.62,.09,.18),(.46,.26,.18))): box(M,'stone',(0,0,z),(w,w,h),rz(.1*i),.04,.1)
    beam(M,(0,0,.3),(0,0,2.95),.17,.17,(0,-1,0)); i0=len(M.col); box(M,'plaster',(0,0,.62),(.21,.21,.07),None,.01,.05); tone(M,i0,IRON); box(M,'timber',(0,0,3.0),(.30,.30,.10),None,.03)
    beam(M,(-.12,0,2.78),(.86,0,2.78),.11,.10,(0,-1,0)); beam(M,(.02,0,2.22),(.52,0,2.74),.085,.08,(0,-1,0))
    c=Vector((.72,0,2.30)); beam(M,(.72,0,2.72),(.72,0,2.52),.03,.03,(0,1,0),'timber',.004)
    n=6; lathe(M,'plaster',c,[(.0001,.36),(.05,.33),(.21,.20),(.18,.18)],n,IRON); lathe(M,'plaster',c,[(.165,-.17),(.20,-.19),(.12,-.25),(.0001,-.27)],n,IRON)
    lathe(M,'plaster',c,[(.14,-.17),(.165,.18)],n,(1.39,1.2,.72))
    for i in range(n): a=i/n*T; d=Vector((math.cos(a),math.sin(a),0)); i0=len(M.col); beam(M,c+d*.155-Vector((0,0,.18)),c+d*.18+Vector((0,0,.19)),.028,.028,d,'plaster',.004); tone(M,i0,IRON)
    for i in range(9): a=i*2.4; blob(M,'plaster',(math.cos(a)*.36,math.sin(a)*.36,.06+.05*(i%2)),.10,(.36,.50,.26) if i%3 else (.86,.42,.46))
def firepit(M):
    r=M.r
    for i,(w,z,h) in enumerate(((1.02,.11,.22),(.80,.33,.22))):
        for sx in (-1,1):
            for sy in (-1,1): box(M,'stone',(sx*w/4,sy*w/4,z),(w/2-.015,w/2-.015,h),None,.035,.13)
    box(M,'stone',(0,0,1.02),(.50,.50,1.18),None,.05,.08); 
    for z in (.62,1.0,1.36): i0=len(M.col); box(M,'stone',(0,0,z),(.515,.515,.02),None,.004,.02); tone(M,i0,(.45,.45,.5))
    box(M,'stone',(0,0,1.68),(.72,.72,.16),None,.04,.08)
    c=Vector((0,0,1.76)); n=10; lathe(M,'plaster',c,[(.14,0),(.30,.10),(.42,.32),(.47,.32),(.33,.06),(.16,-.02)],n,IRON); lathe(M,'plaster',c,[(.40,.26),(.0001,.30)],n,(1.35,.52,.16))
    for i in range(5): a=i*T/5+.3; d=Vector((math.cos(a),math.sin(a),0)); beam(M,c+d*.36+Vector((0,0,.24)),c-d*.06+Vector((0,0,.62)),.10,.10,(0,0,1),'timber')
    for i in range(n): a=i/n*T; d=Vector((math.cos(a),math.sin(a),0)); i0=len(M.col); beam(M,c+d*.44+Vector((0,0,.30)),c+d*.48+Vector((0,0,.46)),.035,.03,d,'plaster',.004); tone(M,i0,IRON)
    i0=len(M.col); lathe(M,'plaster',c,[(.465,.44),(.49,.44),(.49,.48),(.465,.48),(.465,.44)],n,IRON)
def fountain(M):
    n=16; R=1.55; r=M.r
    for i in range(n):
        a=(i+.5)/n*T; d=Vector((math.cos(a),math.sin(a),0)); W=T*R/n
        box(M,'stone',d*R+Vector((0,0,.27)),(.30,W-.02,.54),rz(a),.035,.14); box(M,'stone',d*(R+.02)+Vector((0,0,.60)),(.44,W+.02,.13),rz(a),.035,.10)
        if i%2==0: box(M,'stone',d*(R+.16)+Vector((0,0,.30)),(.14,.24,.50),rz(a),.03,.1)
    lathe(M,'stone',(0,0,0),[(.62,.05),(.52,.34),(.34,.42),(.26,.55),(.22,1.15),(.30,1.34),(.40,1.42)],10,(1,1,1)); lathe(M,'stone',(0,0,1.42),[(.28,0),(.62,.16),(.86,.36),(.92,.40),(.84,.40),(.60,.24),(.0001,.18)],14,(1.04,1.03,1))
    lathe(M,'stone',(0,0,1.60),[(.17,0),(.12,.30),(.20,.42),(.28,.50),(.20,.50),(.0001,.46)],10,(1.05,1.04,1)); lathe(M,'plaster',(0,0,2.08),[(.06,0),(.14,.10),(.15,.18),(.08,.28),(.0001,.32)],8,(1.2,.92,.42))
def wardrum(M):
    """(2.117.0) a great drum of the Keep's, hung between two posts, its skin turned a little up: about 2.6 high"""
    W,H_,n=1.06,.62,20; tip=Matrix.Rotation(math.radians(74),3,'X'); c=Vector((0,-.02,1.36)); R=tip # its axis along y, leaning back
    prof=[(W*.86,-H_),(W*.97,-H_*.5),(W,0),(W*.97,H_*.5),(W*.86,H_)]
    lathe(M,'deal',c,prof,n,(.62,.30,.24),axis=R) # staves, stained red long ago
    for s_ in (-1,1):
        for r0,r1,z0,z1,col in ((.86,.80,0,.035,(.50,.38,.25)),(.80,.50,.035,.05,(.66,.53,.37)),(.50,.24,.05,.055,(.58,.45,.30)),(.24,0,.055,.05,(.42,.31,.20))): # the skin, one even hide, dark where it has been struck
            i0=len(M.col); lathe(M,'plaster',c,[(W*r0+.0001,s_*(H_+z0)),(W*r1+.0001,s_*(H_+z1))],n,(1,1,1),axis=R,uvk=.3)
            for i in range(i0,len(M.col)): k=M.r.uniform(.97,1.03); M.col[i]=tuple(a*k for a in col)
        lathe(M,'plaster',c,[(W*.875,s_*(H_-.14)),(W*.915,s_*(H_-.12)),(W*.915,s_*(H_+.0)),(W*.865,s_*(H_+.03))],n,IRON,axis=R)
    for z in (-.16,.16): lathe(M,'plaster',c,[(W*.99,z-.045),(W*1.02,z-.035),(W*1.02,z+.035),(W*.99,z+.045)],n,IRON,axis=R)
    for i in range(n): # rope from hoop to hoop, and a rivet by each
        a0,a1=i/n*T,(i+.5)/n*T; P=lambda a,z,r:c+R@Vector((math.cos(a)*r,math.sin(a)*r,z)); i0=len(M.col)
        for u,v in ((a0,a1),(a1,a0+T/n)):
            up=(u==a0); d=R@Vector((math.cos(u),math.sin(u),0)); beam(M,P(u,(H_-.14)*(1 if up else -1),W*.935),P(v,(H_-.14)*(-1 if up else 1),W*.935),.032,.032,d,'plaster',.003)
        tone(M,i0,(.86,.74,.50)); blob(M,'plaster',P(a1,H_-.06,W*.92),.030,(.62,.52,.30)); blob(M,'plaster',P(a1,-H_+.06,W*.92),.030,(.62,.52,.30))
    for s_ in (-1,1): # the posts, leaning in, and what they stand on
        beam(M,(s_*1.42,-.46,.06),(s_*1.20,0,2.42),.20,.20,(0,-1,0)); beam(M,(s_*1.42,.52,.06),(s_*1.21,.02,1.92),.17,.17,(0,1,0)); beam(M,(s_*1.42,-.82,.09),(s_*1.42,.86,.09),.20,.18,(1,0,0))
        i0=len(M.col); box(M,'plaster',(s_*1.13,0,1.36),(.24,.17,.17),None,.02); box(M,'plaster',(s_*1.27,-.03,1.36),(.30,.30,.10),None,.02); tone(M,i0,IRON)
        i0=len(M.col); lathe(M,'plaster',(s_*1.19,0,2.42),[(.15,-.06),(.15,.04),(.05,.20),(.0001,.34)],8,(.62,.52,.30)); 
    beam(M,(-1.5,.30,.30),(1.5,.30,.30),.15,.13,(0,-1,0)); beam(M,(-1.34,0,2.30),(1.34,0,2.30),.15,.15,(0,-1,0))
    for k,x in enumerate((-.66,.0,.66)): # the Keep's cloth over the bar
        w,h=.50,.44+.10*(k==1); quad(M,'plaster',[(x-w/2,-.095,2.26),(x+w/2,-.095,2.26),(x+w/2,-.15,2.26-h*.78),(x,-.155,2.26-h),(x-w/2,-.15,2.26-h*.78)],(.36,.17,.19) if k!=1 else (.50,.20,.20),(0,-1,0),True)
def stormbell(M):
    """(2.119.0) the storm bell of the cliffs, as high as a cottage, in a frame of its own: about 4.9 high"""
    n=22; BZ=(.40,.27,.12); c=Vector((0,0,1.02)); i0=len(M.col)
    prof=[(1.22,0),(1.26,.06),(1.18,.20),(1.02,.48),(.90,.86),(.83,1.26),(.78,1.62),(.66,1.88),(.44,2.02),(.16,2.08)]
    lathe(M,'plaster',c,prof,n,(1,1,1)); lathe(M,'plaster',c,[(1.22,0),(1.10,.03),(.92,.50),(.74,1.3),(.5,1.8),(.0001,1.9)],n,(.45,.45,.45))
    for z,r in ((.30,1.135),(.42,1.07),(1.46,.825),(1.56,.805)): lathe(M,'plaster',c,[(r-.01,z-.03),(r+.03,z-.018),(r+.03,z+.018),(r-.01,z+.03)],n,(1.25,1.2,1.05))
    for i in range(i0,len(M.col)): g=max(.45,sum(M.col[i])/3); M.col[i]=tuple((1+(g-1)*.35)*b if g>.6 else g*b for b in BZ) # (cast in one piece)
    i0=len(M.col); beam(M,(0,0,2.5),(0,0,1.0),.07,.07,(0,1,0),'plaster',.01); blob(M,'plaster',(0,0,.92),.19,(1,1,1)); beam(M,(-.16,0,3.1),(-.10,0,3.5),.10,.10,(0,1,0),'plaster',.01); beam(M,(.16,0,3.1),(.10,0,3.5),.10,.10,(0,1,0),'plaster',.01); tone(M,i0,IRON)
    beam(M,(-2.0,0,3.62),(2.0,0,3.62),.34,.32,(0,-1,0))
    for s_ in (-1,1):
        beam(M,(s_*2.05,-.95,.10),(s_*1.66,-.02,3.86),.28,.26,(s_,0,0)); beam(M,(s_*2.05,.95,.10),(s_*1.66,.02,3.86),.28,.26,(s_,0,0)); beam(M,(s_*2.05,-1.25,.13),(s_*2.05,1.25,.13),.30,.26,(s_,0,0)); beam(M,(s_*1.92,-.62,1.5),(s_*1.92,.62,1.5),.20,.18,(s_,0,0)); beam(M,(s_*1.72,0,2.7),(s_*1.0,0,3.5),.18,.16,(0,-1,0))
        for z in (3.5,3.74): i0=len(M.col); box(M,'plaster',(s_*1.68,0,z),(.10,.42,.06),None,.01); tone(M,i0,IRON)
    n2=5 # a little roof of boards over it
    for s_ in (-1,1):
        N=Vector((0,s_*.62,.78)).normalized(); Y=Vector((0,s_*.78,-.62)).normalized(); planks(M,'timber',Vector((0,0,4.66))+Y*.72,(1,0,0),Y,N,4.5,1.5,9,.07)
    beam(M,(-2.3,0,4.74),(2.3,0,4.74),.16,.12,(0,0,1)); beam(M,(-1.66,0,3.8),(-1.66,0,4.7),.18,.18,(0,-1,0)); beam(M,(1.66,0,3.8),(1.66,0,4.7),.18,.18,(0,-1,0))
RED,BLUE,GOLD,GREEN=(.74,.24,.21),(.30,.42,.66),(.92,.66,.26),(.40,.56,.32)
P={ 'barrel':lambda M:barrel(M),'bucket':lambda M:bucket(M),'arrows':lambda M:bucket(M,True),'crate':lambda M:crate(M,(0,0,0),.95,.9),'crate_s':lambda M:crate(M,(0,0,0),.6,.58),'crate_b':lambda M:crate(M,(0,0,0),.95,.9,0,'timber',True,False),
 'crate_bs':lambda M:crate(M,(0,0,0),.6,.58,0,'timber',True,False),'crate_long':lambda M:crate(M,(0,0,0),.86,.62,0,'deal',True,False,1.72),
 'crate_open':lambda M:(crate(M,(0,0,0),.92,.74,0,'deal',False,False),[blob(M,'plaster',(-.3+.15*(i%5),-.3+.15*(i//5),.56+M.r.random()*.07),.10,tuple(k*M.r.uniform(.9,1.1) for k in ((.84,.26,.2) if i%3 else (.72,.62,.26)))) for i in range(25)],planks(M,'deal',(.72,.0,.42),(0,1,0),Matrix.Rotation(-1.05,3,'Y')@Vector((1,0,0)),Matrix.Rotation(-1.05,3,'Y')@Vector((0,0,1)),.86,.9,4,.035)),
 'sack':lambda M:sack(M,(0,-.40,0),.29,math.pi,True),'flag_red':lambda M:flag(M,RED),'flag_blue':lambda M:flag(M,BLUE),'flag_yellow':lambda M:flag(M,GOLD),'flag_green':lambda M:flag(M,GREEN),'ladder':ladder,'pallet':pallet,'lumber':logs,'stone':stonepile,'target':target_,'tent':tent,'rack':rack,'barrow':barrow,
 'rock_a':lambda M:rock(M,1.3,1.25,.32),'rock_b':lambda M:rock(M,1.2,1.1,.58),'lily':lily,'lamp':lamp,'firepit':firepit,'fountain':fountain,'stall':stall,'bench':bench,'wardrum':wardrum,'stormbell':stormbell}
SOLO=('stall','bench','lamp','firepit','fountain','wardrum','stormbell')
def pack_uv(M):
    i=0
    for f,m in zip(M.f,M.m):
        k=len(f); uv=M.uv[i:i+k]; u0,v0=min(a for a,_ in uv),min(b for _,b in uv); u1,v1=max(a for a,_ in uv),max(b for _,b in uv); s=min(1,.94/max(u1-u0,1e-6)),min(1,.94/max(v1-v0,1e-6)); ou=.03+(u0%1)*max(0,.94-(u1-u0)*s[0]); ov=.03+(v0%1)*max(0,.94-(v1-v0)*s[1]); q=QUAD[m]
        for j in range(k): M.uv[i+j]=((q[0]+ou+(uv[j][0]-u0)*s[0])/2,(q[1]+ov+(uv[j][1]-v0)*s[1])/2)
        i+=k
def sheet(tex,out):
    from PIL import Image,ImageEnhance
    S=Image.new('RGB',(1024,1024)); g=lambda n:Image.open(f'{tex}/{n}.png').convert('RGB').resize((512,512)); t=g('timber'); deal=t.point([min(255,int(255*(i/255)**.62*k)) for k in (1.08,1.02,.94) for i in range(256)]) # planks of new wood: the timber's strokes, lighter
    for n,im in (('timber',t),('deal',deal),('stone',g('stone')),('plaster',g('plaster').point([min(255,int(i*k)) for k in (1.10,1.12,1.20) for i in range(256)]))): q=QUAD[n]; S.paste(im,(q[0]*512,(1-q[1])*512))
    S.save(out)
if __name__=='__main__':
    out=sys.argv[1]; only=[a for a in sys.argv[2:] if not a.startswith('--')]; os.makedirs(out,exist_ok=True); sheet('/tmp/work/houses/tex','sheet.png'); bpy.ops.wm.read_factory_settings(use_empty=True); objs=[]
    for id,f in P.items():
        if only and id not in only: continue
        M=Mesh(7); f(M); M.m0=M.m; pack_uv(M); M.m=['paint']*len(M.f); o=tomesh(M,id); bake_ao(o,20,.7); xs,ys,zs=[[v[a] for v in M.v] for a in range(3)]; print(id,'tris',sum(len(q)-2 for q in M.f),[round(v,2) for v in (min(xs),max(xs),min(ys),max(ys),max(zs))]); o.hide_render=False; objs.append(o); o.hide_set(False); o.location=(0,0,-200)
    for o in objs: o.location=(0,0,0)
    F=1/4.4
    if '--shot' in sys.argv:
        for i,o in enumerate(objs): o.location=((i%7)*2.7-8.1,-(i//7)*2.8+4.6,0); o.rotation_euler=(0,0,.45)
        m=bpy.data.materials['paint']; m.use_nodes=True; H.PAINT.clear(); H.PAINT['paint']='x'; im=os.path.abspath('sheet.png'); os.makedirs('t',exist_ok=True); os.system('cp sheet.png t/x.png'); g=None; shot(objs[0],'props.png','t',1400,(0,-17,16),(0,-.3,.2)); sys.exit()
    for o in objs:
        if o.name in SOLO: continue
        o.data.transform(Matrix.Scale(F,4))
    for name,pick in [('props',[o for o in objs if o.name not in SOLO])]+[(k,[o for o in objs if o.name==k]) for k in SOLO]:
        bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in pick]
        if pick: bpy.ops.export_scene.gltf(filepath=f'{out}/{name}.glb',export_format='GLB',use_selection=True,export_yup=True,export_vertex_color='ACTIVE',export_all_vertex_colors=False)
