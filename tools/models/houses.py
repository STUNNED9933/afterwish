# (tools/models/houses.py) Towns' buildings, modelled here: stone footings, a leaning timber frame, lime plaster, every roof tile its own.
#   python3 houses.py <id|all> <outdir> [--shot]
# Metres; the door faces -y in Blender, +z in the game. Materials are named (plaster, timber, stone, roof, glass, iron, cloth, leaf): render/buildings.js gives them their paint.
import bpy, math, sys, random, os
from mathutils import Vector, Matrix
import numpy as np
T=math.pi*2
LITE='--lite' in __import__('sys').argv # for a weak graphics card: the same buildings, square-edged, their tiles and stones larger
LIFT=.72 # (colours are kept to 1: the game multiplies them back)
class Mesh:
    def __init__(s,seed): s.v=[];s.f=[];s.uv=[];s.col=[];s.m=[];s.r=random.Random(seed)
    def face(s,mat,pts,uvs,col):
        i=len(s.v); s.v+= [tuple(p) for p in pts]; s.f.append(tuple(range(i,i+len(pts)))); s.uv+=uvs; s.col+=[col]*len(pts) if not isinstance(col,list) else col; s.m.append(mat)
UVS={'plaster':1/3.2,'timber':1/1.7,'stone':1/1.6,'roof':1/1.5,'glass':1,'iron':1,'cloth':1/1.5,'leaf':1}
def tint(r,a=.12,w=.04): k=1+r.uniform(-a,a); q=r.uniform(-w,w); return (k*(1+q),k,k*(1-q))
def box(M,mat,c,size,rot=None,ch=.02,tn=.12,along=0,edge=1.2,bend=0,skip=()):
    """a chamfered box: its edges catch the light. along: the axis its grain runs."""
    r=M.r; hx,hy,hz=[a/2 for a in size]; ch=0 if LITE else min(ch,hx*.6,hy*.6,hz*.6); R=rot or Matrix.Identity(3); c=Vector(c); base=tint(r,tn); h=(hx,hy,hz); ou,ov=r.random()*3,r.random()*3; k=UVS[mat]
    def P(x,y,z): return c+R@Vector((x,y,z+(bend*(1-(x/hx)**2) if bend else 0)))
    def uv(ax,p):
        a=[i for i in range(3) if i!=ax]
        if along in a: u,w=along,[i for i in a if i!=along][0]
        else: u,w=a
        return (p[u]*k+ou,p[w]*k+ov)
    def q(ax,L,lit):
        pts=[Vector(p) for p in L]; n=(pts[1]-pts[0]).cross(pts[2]-pts[0]); m=sum(pts,Vector())/len(pts)
        if n.dot(m)<0: pts=pts[::-1]
        M.face(mat,[P(*p) for p in pts],[uv(ax,p) for p in pts],tuple(min(1.6,b*lit) for b in base))
    for ax in range(3):
        a,b=[i for i in range(3) if i!=ax]
        for s in (-1,1):
            if (ax,s) in skip: continue
            L=[]
            for sa,sb in ((-1,-1),(1,-1),(1,1),(-1,1)): p=[0,0,0]; p[ax]=s*h[ax]; p[a]=sa*(h[a]-ch); p[b]=sb*(h[b]-ch); L.append(p)
            if bend and along in (a,b) and ax!=along:
                n=4; # split along so that a bend shows
                for i in range(n):
                    t0,t1=-1+2*i/n,-1+2*(i+1)/n; o=b if along==a else a; LL=[]
                    for ta,sb in ((t0,-1),(t1,-1),(t1,1),(t0,1)): p=[0,0,0]; p[ax]=s*h[ax]; p[along]=ta*(h[along]-ch); p[o]=sb*(h[o]-ch); LL.append(p)
                    q(ax,LL,1)
            else: q(ax,L,1)
    if LITE: return
    for ax in range(3):
        a,b=[i for i in range(3) if i!=ax]
        for sa in (-1,1):
            for sb in (-1,1):
                if (a,sa) in skip or (b,sb) in skip: continue
                L=[]
                for s,w in ((-1,0),(1,0),(1,1),(-1,1)):
                    p=[0,0,0]; p[ax]=s*(h[ax]-ch); 
                    if w==0: p[a]=sa*h[a]; p[b]=sb*(h[b]-ch)
                    else: p[a]=sa*(h[a]-ch); p[b]=sb*h[b]
                    L.append(p)
                q(a,L,edge)
    for sx in (-1,1):
        for sy in (-1,1):
            for sz in (-1,1):
                if (0,sx) in skip or (1,sy) in skip or (2,sz) in skip: continue
                q(0,[(sx*hx,sy*(hy-ch),sz*(hz-ch)),(sx*(hx-ch),sy*hy,sz*(hz-ch)),(sx*(hx-ch),sy*(hy-ch),sz*hz)],edge)
def rz(a): return Matrix.Rotation(a,3,'Z')
def beam(M,a,b,w,d,face,mat='timber',ch=.025,tn=.14,bend=0,skip=()):
    """a timber from a to b; face: the way its broad side looks"""
    a,b=Vector(a),Vector(b); X=(b-a); L=X.length; X.normalize(); Y=Vector(face)-X*X.dot(Vector(face)); Y.normalize(); Z=X.cross(Y); R=Matrix((X,Y,Z)).transposed(); box(M,mat,(a+b)/2,(L,d,w),R,ch,tn,0,1.22,bend,skip)
def wall(M,a,b,z0,z1,n,mat='plaster',step=.55,bow=.02):
    """a stretch of plaster, in panes small enough for shade to lie in; stained toward its foot and under its eaves"""
    r=M.r; a,b=Vector(a),Vector(b); L=(b-a).length; nx=max(1,int(L/step)); nz=max(1,int((z1-z0)/step)); d=(b-a)/nx; N=Vector(n); ou=r.random()*3
    jit=[[N*r.uniform(-bow,bow) if 0<i<nx and 0<j<nz else Vector() for j in range(nz+1)] for i in range(nx+1)]
    def col(z): t=(z-z0)/(z1-z0); s=.80+.2*min(1,t*2.4); return (s*1.0,s*.985,s*.95)
    for i in range(nx):
        for j in range(nz):
            p=[(i,j),(i+1,j),(i+1,j+1),(i,j+1)]; pts=[a+d*x+Vector((0,0,z0+(z1-z0)*y/nz))+jit[x][y] for x,y in p]; nn=(pts[1]-pts[0]).cross(pts[2]-pts[0]); uv=[(x*L/nx*UVS[mat]+ou,(z0+(z1-z0)*y/nz)*UVS[mat]) for x,y in p]; cc=[col(q.z) for q in pts]
            if nn.dot(N)<0: pts,uv,cc=pts[::-1],uv[::-1],cc[::-1]
            M.face(mat,pts,uv,cc)
def gable(M,y,n,x0,x1,z0,zt,mat='plaster'):
    xm=(x0+x1)/2; k=6
    for i in range(k):
        t0,t1=i/k,(i+1)/k; pts=[(x0+(xm-x0)*t0,y,z0+(zt-z0)*t0),(x1+(xm-x1)*t0,y,z0+(zt-z0)*t0),(x1+(xm-x1)*t1,y,z0+(zt-z0)*t1),(x0+(xm-x0)*t1,y,z0+(zt-z0)*t1)]
        if n>0: pts=pts[::-1]
        M.face(mat,pts,[(p[0]*UVS[mat],p[2]*UVS[mat]) for p in pts],(.97,.96,.93))
def stones(M,a,b,z0,h,n,thick=.26,rows=2,size=(.32,.62),mat='stone'):
    if LITE: rows=max(1,round(rows/1.7)); size=(size[0]*1.7,size[1]*1.7)
    a,b=Vector(a),Vector(b); L=(b-a).length; X=(b-a)/L; N=Vector(n); r=M.r; ang=math.atan2(X.y,X.x)
    for q in range(rows):
        x=-r.random()*.2; hh=h/rows
        while x<L:
            w=r.uniform(*size); x1=min(L+.02,x+w); x0=max(-.02,x)
            if x1-x0>.09:
                c=a+X*((x0+x1)/2)+N*r.uniform(-.015,.05); box(M,mat,(c.x,c.y,z0+hh*(q+.5)),(x1-x0-.018,thick,hh-.012),rz(ang)@Matrix.Rotation(r.uniform(-.03,.03),3,'Y'),.045,.17,0,1.16,0,((1,-1 if (rz(ang)@Vector((0,1,0))).dot(N)>0 else 1),)+(((2,-1),) if z0==0 and q==0 else ()))
            x=x1
def slope(M,ridge,eave,ylo,yhi,flare=.28,tw=.34,exp=.33,th=.055,mat='roof',mapf=None,holes=()):
    """tiles on one slope: from the ridge (x,z) down to the eave (x,z), along y from ylo to yhi. mapf turns (x,y,z) for a roof that runs the other way."""
    tw,exp=(tw*1.8,exp*1.7) if LITE else (tw,exp); r=M.r; rx,rz_=ridge; ex,ez=eave; L=math.hypot(ex-rx,ez-rz_); n=max(2,int(L/exp)); s=1 if ex>rx else -1; mf=mapf or (lambda p:p)
    def at(t):  # t 0 ridge..1 eave, lifting toward the eave
        z=rz_+(ez-rz_)*t+flare*max(0,t-.45)**2*2.2; return rx+(ex-rx)*t, z
    # the boards under them
    k=8
    for i in range(k):
        (x0,z0),(x1,z1)=at(i/k),at((i+1)/k); pts=[(x0,ylo+.04,z0-.02),(x0,yhi-.04,z0-.02),(x1,yhi-.04,z1-.02),(x1,ylo+.04,z1-.02)]; low=[(p[0],p[1],p[2]-.07) for p in pts]
        P=[Vector(mf(p)) for p in pts]; Q=[Vector(mf(p)) for p in low]; nn=(P[1]-P[0]).cross(P[2]-P[0])
        if nn.z<0: P=P[::-1]
        if (Q[1]-Q[0]).cross(Q[2]-Q[0]).z>0: Q=Q[::-1]
        M.face(mat,P,[(p.x*.5,p.y*.5) for p in P],(.5,.48,.46)); M.face('timber',Q,[(p.y*.5,p.x*.5) for p in Q],(.55,.52,.5))
    for i in range(n+1):
        t1=min(1.012,(i+1)/n+.012); t0=max(0,i/n-.10/ (n*.33)); 
        if i==n: break
        y=ylo-(tw*.5 if i%2 else 0)+r.uniform(-.03,.03)
        while y<yhi:
            w=tw*r.uniform(.86,1.14); y0,y1=max(ylo,y),min(yhi,y+w-.012); y+=w
            if y1-y0<.07: continue
            ym=(y0+y1)/2; tt=(i+.5)/n
            if any(h0<ym<h1 and u0<tt<u1 for h0,h1,u0,u1 in holes): continue
            (xa,za),(xb,zb)=at(t0),at(min(1.02,t1+r.uniform(-.012,.012))); up=r.uniform(.0,.03)+th
            A=tint(r,.17,.05); lite=tuple(c*1.24 for c in A); dark=tuple(c*.62 for c in A); sk=r.uniform(-.014,.014)
            n2=Vector((-(zb-za)*s*s,0,(xb-xa)*s)); nx,nz=(za-zb),(abs(xb-xa)); ln=math.hypot(nx,nz); nx,nz=nx/ln*s,nz/ln
            top=[(xa+nx*th*.4,y0,za+nz*th*.4),(xa+nx*th*.4,y1,za+nz*th*.4),(xb+nx*up,y1+sk,zb+nz*up),(xb+nx*up,y0+sk,zb+nz*up)]
            mid=[tuple(top[0][q]+(top[3][q]-top[0][q])*.86 for q in range(3)),tuple(top[1][q]+(top[2][q]-top[1][q])*.86 for q in range(3))]
            butt=[top[3],top[2],(xb-nx*.01,y1+sk,zb-nz*.01),(xb-nx*.01,y0+sk,zb-nz*.01)]
            ou,ov=r.random()*3,r.random()*3
            def put(pts,col,o):
                P=[Vector(mf(p)) for p in pts]; uv=[(p[1]*UVS[mat]+ou,(p[2]*1.3)*UVS[mat]+ov) for p in pts]; nn=(P[1]-P[0]).cross(P[2]-P[0]); O=Vector(mf((nx,0,nz)))-Vector(mf((0,0,0))) if o==0 else Vector(mf((s*abs(nz),0,-abs(nx))))-Vector(mf((0,0,0)))
                if nn.dot(O)<0: P,uv,col=P[::-1],uv[::-1],(col[::-1] if isinstance(col,list) else col)
                M.face(mat,P,uv,col)
            sh=tuple(c*.66 for c in A)
            put([top[0],top[1],mid[1],mid[0]],[sh,sh,A,A],0); put([mid[0],mid[1],top[2],top[3]],[A,A,lite,lite],0); put(butt,dark,1)
            if y0<=ylo+.001 or y1>=yhi-.001:
                yy=top[0][1] if y0<=ylo+.001 else top[1][1]; e=[(xa,yy,za-.03),(xb,yy,zb-.02),(xb+nx*up,yy,zb+nz*up),(xa+nx*th*.4,yy,za+nz*th*.4)]; P=[Vector(mf(p)) for p in e]; O=Vector(mf((0,-1 if y0<=ylo+.001 else 1,0)))-Vector(mf((0,0,0)))
                if (P[1]-P[0]).cross(P[2]-P[0]).dot(O)<0: P=P[::-1]
                M.face(mat,P,[(p.x,p.z) for p in P],dark)
    return at
def ridgecap(M,x,z,ylo,yhi,mapf=None,mat='roof'):
    r=M.r; y=ylo; mf=mapf or (lambda p:p); 
    while y<yhi-.05:
        w=min(yhi-y,r.uniform(.34,.42)); A=tint(r,.14); lift=r.uniform(0,.02); seg=5; prev=None
        for i in range(seg):
            a0,a1=math.pi*(.12+.76*i/seg),math.pi*(.12+.76*(i+1)/seg); R0,R1=.15,.17
            pts=[(x+math.cos(a0)*R0,y-.03,z-.08+math.sin(a0)*R0+lift),(x+math.cos(a1)*R0,y-.03,z-.08+math.sin(a1)*R0+lift),(x+math.cos(a1)*R1,y+w,z-.08+math.sin(a1)*R1+lift),(x+math.cos(a0)*R1,y+w,z-.08+math.sin(a0)*R1+lift)]
            P=[Vector(mf(p)) for p in pts]; 
            if (P[1]-P[0]).cross(P[2]-P[0]).z<0: P=P[::-1]
            M.face(mat,P,[(p.y*.6,p.x*.6) for p in P],tuple(c*(1.02+.16*math.sin((a0+a1)/2)) for c in A))
        e=[(x+math.cos(math.pi*(.12+.76*i/seg))*.17,y+w,z-.08+math.sin(math.pi*(.12+.76*i/seg))*.17+lift) for i in range(seg+1)]; P=[Vector(mf(p)) for p in e]; O=Vector(mf((0,1,0)))-Vector(mf((0,0,0)))
        if (P[1]-P[0]).cross(P[2]-P[0]).dot(O)<0: P=P[::-1]
        M.face(mat,P,[(p.x,p.z) for p in P],tuple(c*.6 for c in A)); y+=w
def window(M,c,n,w=.8,h=.95,shut=True,box_=False,arch=False,lit=True):
    """in a wall at c (its middle), looking along n"""
    N=Vector(n); X=Vector((-N.y,N.x,0)); c=Vector(c); R=Matrix((X,N,Vector((0,0,1)))).transposed(); r=M.r
    g=[c+X*x*w/2+Vector((0,0,z*h/2))+N*.03 for x,z in ((-1,-1),(1,-1),(1,1),(-1,1))]; 
    if (g[1]-g[0]).cross(g[2]-g[0]).dot(N)<0: g=g[::-1]
    M.face('glass',g,[(0,0),(1,0),(1,1),(0,1)],(1,1,1))
    for s in (-1,1): box(M,'timber',c+X*s*(w/2+.045)+N*.05,(.12,.13,h+.2),R,.018,.1,2)
    box(M,'timber',c+Vector((0,0,h/2+.06))+N*.06,(w+.34,.16,.15),R,.022,.1); box(M,'timber',c-Vector((0,0,h/2+.06))+N*.09,(w+.36,.24,.11),R,.022,.1)
    box(M,'timber',c+N*.05,(.05,.05,h),R,.01,.05,2); box(M,'timber',c+N*.05+Vector((0,0,h*.08)),(w,.05,.05),R,.01,.05)
    if shut:
        for s in (-1,1):
            a=r.uniform(.12,.4)*-s; S=R@Matrix.Rotation(a,3,'Z'); hinge=c+X*s*(w/2+.12)+N*.1
            for i in range(3): q=hinge+S@Vector((s*(.08+i*.15),0,0)); box(M,'cloth',q,(.14,.045,h+.06),S,.012,.1,2)
            for z in (-.3,.3): q=hinge+S@Vector((s*.23,.035,z*h)); box(M,'cloth',q,(.44,.03,.09),S,.01,.06)
    if box_:
        b=c-Vector((0,0,h/2+.2))+N*.24; box(M,'timber',b,(w+.16,.26,.2),R,.02,.1)
        for i in range(15):
            q=b+X*r.uniform(-.5,.5)*w+N*r.uniform(-.09,.12)+Vector((0,0,.13+r.random()*.1)); s=r.uniform(.05,.09); blob(M,'leaf',q,s,(.42,.62,.27) if i%3 else r.choice([(1.5,.42,.36),(1.6,1.05,.45),(1.4,.8,1.2)]))
def blob(M,mat,c,s,col):
    r=M.r; P=[Vector(p).normalized() for p in ((1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1))]; P=[Vector(c)+p*s*r.uniform(.8,1.25) for p in P]; k=r.uniform(.8,1.15)
    for a,b,d in ((0,2,4),(2,1,4),(1,3,4),(3,0,4),(2,0,5),(1,2,5),(3,1,5),(0,3,5)): M.face(mat,[P[a],P[b],P[d]],[(0,0),(1,0),(.5,1)],tuple(x*k*(1.12 if d==4 else .72) for x in col))
def door(M,c,n,w=1.05,h=2.15,arch=True,double=False):
    N=Vector(n); X=Vector((-N.y,N.x,0)); c=Vector(c); R=Matrix((X,N,Vector((0,0,1)))).transposed(); r=M.r; k=int(w/.2)
    g=[c+X*x*w/2+Vector((0,0,z*h))+N*.02 for x,z in ((-1,0),(1,0),(1,1),(-1,1))]
    if (g[1]-g[0]).cross(g[2]-g[0]).dot(N)<0: g=g[::-1]
    M.face('timber',g,[(0,0),(1,0),(1,1),(0,1)],(.3,.28,.27))
    for i in range(k): x=-w/2+(i+.5)*w/k; top=h-(.26*(2*x/w)**2 if arch else 0); box(M,'cloth',c+X*x+N*.06+Vector((0,0,top/2)),(w/k-.012,.07,top),R,.014,.12,2)
    for z in (.42,h-.6): box(M,'iron',c+N*.105+Vector((0,0,z)),(w*.86,.025,.07),R,.008,.05)
    blob(M,'iron',c+X*w*.32+N*.14+Vector((0,0,h*.48)),.05,(1.7,1.35,.6))
    for s in (-1,1): box(M,'timber',c+X*s*(w/2+.09)+N*.07+Vector((0,0,h/2)),(.19,.2,h),R,.03,.1,2)
    m=7
    for i in range(m):
        a0,a1=math.pi*(1-i/m),math.pi*(1-(i+1)/m); rr=w/2+.1; p0=c+X*math.cos(a0)*rr+Vector((0,0,h-.28+math.sin(a0)*.42))+N*.08; p1=c+X*math.cos(a1)*rr+Vector((0,0,h-.28+math.sin(a1)*.42))+N*.08
        if arch: beam(M,p0,p1+(p1-p0)*.06,.19,.2,N,'stone',.03,.14)
    if not arch: box(M,'timber',c+N*.08+Vector((0,0,h+.08)),(w+.55,.22,.2),R,.03,.1)
    for i,(ww,dd) in enumerate(((w+.7,.62),(w+.4,.34))): box(M,'stone',c+N*(dd/2+.02)+Vector((0,0,.07+.13*i)),(ww,dd,.14),R@Matrix.Rotation(r.uniform(-.02,.02),3,'Z'),.04,.12)
def lantern(M,p,n,arm=.42):
    p=Vector(p); N=Vector(n); box(M,'iron',p+N*arm/2,(.05,arm,.05) if abs(N.y)>.5 else (arm,.05,.05),None,.01,.04); q=p+N*arm-Vector((0,0,.26)); box(M,'glass',q,(.17,.17,.24),None,.02,0); 
    for z in (.14,-.14): box(M,'iron',q+Vector((0,0,z)),(.24,.24,.05),None,.015,.05)
    box(M,'iron',q+Vector((0,0,.2)),(.12,.12,.08),None,.02,.05)
def chimney(M,x,y,z0,z1,w=.62):
    r=M.r; z=z0
    while z<z1:
        h=r.uniform(.17,.25)
        for sx,sy,a,b in ((0,-1,w,.2),(0,1,w,.2),(-1,0,.2,w-.36),(1,0,.2,w-.36)): 
            k=2 if a>.4 or b>.4 else 1
            for i in range(k):
                oa=(i-.5)*a/2 if (k==2 and a>.4) else 0; ob=(i-.5)*b/2 if (k==2 and b>.4) else 0; box(M,'stone',(x+sx*(w/2-.1)+oa+r.uniform(-.012,.012),y+sy*(w/2-.1)+ob+r.uniform(-.012,.012),z+h/2),((a/k if a>.4 else a)-.012,(b/k if b>.4 else b)-.012,h-.012),None,.03,.17)
        z+=h
    box(M,'stone',(x,y,z+.05),(w+.2,w+.2,.13),None,.035,.1); 
    for s in (-1,1): box(M,'roof',(x+s*.14,y,z+.24),(.2,.2,.3),None,.04,.1,2)
def barrel(M,x,y,h=.85,w=.33):
    n=12; r=M.r
    def rad(t): return w*(.82+.36*math.sin(math.pi*t)*.55)
    lv=[0,.12,.17,.5,.83,.88,1]
    for i in range(n):
        A=tint(r,.12); a0,a1=i/n*T,(i+1)/n*T
        for t0,t1 in zip(lv,lv[1:]):
            hoop=(t0,t1) in ((.12,.17),(.83,.88)); k=1.03 if hoop else 1; pts=[(x+math.cos(a)*rad(t)*k,y+math.sin(a)*rad(t)*k,h*t) for a,t in ((a0,t0),(a1,t0),(a1,t1),(a0,t1))]; M.face('iron' if hoop else 'timber',pts,[(p[2]*.6,q*.1+i*.1) for q,p in enumerate(pts)],A if not hoop else (1,1,1))
    M.face('timber',[(x+math.cos(i/n*T)*rad(1)*.96,y+math.sin(i/n*T)*rad(1)*.96,h*.97) for i in range(n)],[(math.cos(i/n*T)*.2,math.sin(i/n*T)*.2) for i in range(n)],(.8,.78,.75))
def crate(M,x,y,s,a): 
    R=rz(a); box(M,'timber',(x,y,s/2),(s*.94,s*.94,s*.94),R,.02,.1)
    for sx in (-1,1):
        for sy in (-1,1): q=R@Vector((sx*s*.45,sy*s*.45,0)); box(M,'timber',(x+q.x,y+q.y,s/2),(.1,.1,s),R,.015,.1,2)
IN=((1,-1),)
def frame(M,x0,x1,y0,y1,z0,z1,sides,studs=1.05,rails=True,brace=True,skip=()):
    """posts, rails, studs and braces on the four walls"""
    r=M.r; W=.2; D=.13
    for x in (x0,x1):
        for y in (y0,y1): box(M,'timber',(x,y,(z0+z1)/2),(.26,.26,z1-z0),rz(r.uniform(-.03,.03)),.035,.12,2)
    for (a,b,n) in (((x0,y0),(x1,y0),(0,-1,0)),((x0,y1),(x1,y1),(0,1,0)),((x0,y0),(x0,y1),(-1,0,0)),((x1,y0),(x1,y1),(1,0,0))):
        if n[:2] not in sides: continue
        A,B,N=Vector((*a,0)),Vector((*b,0)),Vector(n); L=(B-A).length; X=(B-A)/L; o=N*.035
        beam(M,A+Vector((0,0,z0+.1))+o,B+Vector((0,0,z0+.1))+o,W,D+.05,N,skip=IN); beam(M,A+Vector((0,0,z1-.09))+o,B+Vector((0,0,z1-.09))+o,W+.03,D+.06,N,skip=IN)
        k=max(1,round(L/studs)); xs=[i*L/k for i in range(1,k)]
        for x in xs:
            if any(q[0]==n[:2] and abs(x-q[1])<q[2] for q in skip): continue
            beam(M,A+X*(x+r.uniform(-.04,.04))+Vector((0,0,z0+.15))+o,A+X*(x+r.uniform(-.05,.05))+Vector((0,0,z1-.15))+o,.16,D,N,skip=IN)
        if brace:
            for s in (0,1):
                bx=L/k; p=(A+X*(.12 if s==0 else L-.12)); q=(A+X*(bx*.92 if s==0 else L-bx*.92))
                if any(qq[0]==n[:2] and abs((bx/2 if s==0 else L-bx/2)-qq[1])<qq[2]*.9 for qq in skip): continue
                hi=z0+(z1-z0)*.93; beam(M,p+Vector((0,0,hi))+o,q+Vector((0,0,z0+.24))+o,.15,D-.02,N,bend=.05*(1 if s else -1),skip=IN)
def gableframe(M,y,n,x0,x1,z0,zt):
    xm=(x0+x1)/2; N=Vector((0,n,0)); o=N*.04; H=zt-z0; w=x1-x0
    beam(M,Vector((xm,y,z0))+o,Vector((xm,y,zt-.2))+o,.18,.13,N,skip=IN); zc=z0+H*.42; hw=w/2*(1-.42); beam(M,Vector((xm-hw,y,zc))+o,Vector((xm+hw,y,zc))+o,.17,.14,N,skip=IN)
    for s in (-1,1): beam(M,Vector((xm+s*w*.33,y,z0+.08))+o,Vector((xm+s*.1,y,zc-.05))+o,.14,.11,N,bend=.05,skip=IN)
def barge(M,at,y,mapf=None,w=.24):
    mf=mapf or (lambda p:p); k=7; P=[at(i/k*1.01) for i in range(k+1)]
    for i in range(k): 
        a=Vector(mf((P[i][0],y,P[i][1]-.09))); b=Vector(mf((P[i+1][0],y,P[i+1][1]-.09))); b=b+(b-a)*.05; F=Vector(mf((0,1,0)))-Vector(mf((0,0,0))); beam(M,a,b,w*(1-.12*i/k),.09,F)
def roof(M,x0,x1,y0,y1,ze,zr,over=.42,gab=.4,flare=.28,holes=((),())):
    """a gable roof whose ridge runs front to back. returns the top profile"""
    xm=(x0+x1)/2; pitch=(zr-ze)/(xm-x0); ez=ze-over*pitch; ats=[]
    for s,e,h in ((-1,x0-over,holes[0]),(1,x1+over,holes[1])):
        at=slope(M,(xm,zr),(e,ez),y0-gab,y1+gab,flare,holes=h); ats.append(at)
        for y in (y0-gab+.03,y1+gab-.03): barge(M,at,y)
        # rafter ends under the eave
        y=y0+.2
        while y<y1: xx,zz=at(.985); beam(M,(xx-s*.05,y,zz-.13),(e-s*(over+.1),y,ze-.08),.12,.1,(0,1,0)); y+=.55
    ridgecap(M,xm,zr+.035,y0-gab,y1+gab)
    return ats
def hang(M,p,n,kind):
    p=Vector(p); N=Vector(n); beam(M,p,p+N*.95,.1,.1,(0,0,1),'iron'); c=p+N*.55-Vector((0,0,.48)); R=Matrix.Identity(3) if abs(N.x)>.5 else rz(math.pi/2); box(M,'timber',c,(.72,.08,.56),R,.04,.05)
    for s in (-1,1): box(M,'iron',c+R@Vector((s*.25,0,.34)),(.03,.03,.16),None,.005,.02)
    f=c
    for sd in (-1,1):
        F=R@Vector((0,sd*.05,0))
        if kind=='mug': box(M,'glass',f+F,(.26,.02,.26),R,.02,0); box(M,'glass',f+F+R@Vector((.18,0,0)),(.05,.02,.16),R,.01,0)
        if kind=='anvil': box(M,'iron',f+F+Vector((0,0,.07)),(.36,.03,.1),R,.01,0); box(M,'iron',f+F-Vector((0,0,.05)),(.14,.03,.14),R,.01,0)
def cottage(M,W,D,opt):
    """W, D: over the eaves. a story and a half; plaster over stone"""
    ov,gb=.42,.4; x0,x1=-W/2+ov,W/2-ov; y0,y1=-D/2+gb,D/2-gb; zb=.5; ze=opt.get('ze',2.75); zr=opt.get('zr',5.7); r=M.r; j=opt.get('jetty',0)
    stones(M,(x0,y0,0),(x1,y0,0),0,zb,(0,-1,0)); stones(M,(x0,y1,0),(x1,y1,0),0,zb,(0,1,0)); stones(M,(x0,y0,0),(x0,y1,0),0,zb,(-1,0,0)); stones(M,(x1,y0,0),(x1,y1,0),0,zb,(1,0,0))
    z1=ze; dx=opt.get('door',0.0); L=x1-x0
    for a,b,n in (((x0,y0,0),(x1,y0,0),(0,-1,0)),((x0,y1,0),(x1,y1,0),(0,1,0)),((x0,y0,0),(x0,y1,0),(-1,0,0)),((x1,y0,0),(x1,y1,0),(1,0,0))): wall(M,a,b,zb*.6,z1,n)
    wx=opt.get('win',L*.31); sk=[((0,-1),dx-x0,.85),((0,-1),wx-x0,.66),((1,0),(y1-y0)*.5,.7),((-1,0),(y1-y0)*.5,.7),((0,1),L/2,.7)]
    if opt.get('win2') is not None: sk.append(((0,-1),opt['win2']-x0,.66))
    frame(M,x0,x1,y0,y1,zb,z1,((0,-1),(0,1),(-1,0),(1,0)),skip=sk)
    door(M,(dx,y0-.02,.24),(0,-1,0),1.0,2.02); window(M,(wx,y0,1.62),(0,-1,0),.72,.86,True,True)
    if opt.get('win2') is not None: window(M,(opt['win2'],y0,1.62),(0,-1,0),.72,.86,True,True)
    for s,x in ((-1,x0),(1,x1)): window(M,(x,(y0+y1)/2,1.62),(s,0,0),.8,.86,True,s>0)
    window(M,(0,y1,1.62),(0,1,0),.8,.86,True)
    gable(M,y0,-1,x0,x1,ze-.05,zr-.12); gable(M,y1,1,x0,x1,ze-.05,zr-.12); gableframe(M,y0,-1,x0,x1,ze,zr-.1); gableframe(M,y1,1,x0,x1,ze,zr-.1); window(M,(0,y0-.03,ze+(zr-ze)*.27),(0,-1,0),.56,.66,False)
    roof(M,x0,x1,y0,y1,ze,zr,ov,gb); cx=opt.get('chim',.9); chimney(M,cx,y1-.75,ze+(zr-ze)*(1-abs(cx)/((x1-x0)/2))-.55,zr+.55); lantern(M,(dx+.78,y0-.06,2.15),(0,-1,0))
    if opt.get('stuff'): barrel(M,x1-.32,y0-.42); crate(M,x0+.42,y0-.36,.5,.3)
def deform(M,sag,top,D,lean=.012,flat=1.2):
    """the settling of an old house: walls spread a little as they rise, the ridge sags"""
    for i,(x,y,z) in enumerate(M.v):
        k=1+lean*max(0,min(z,3)-.5); q=max(0,z-flat)/max(.1,top-flat); M.v[i]=(x*k,y*(1+lean*.5*max(0,min(z,3)-.5)),z-sag*q*q*max(0,1-(2*y/D)**2)+.012*math.sin(x*3.1+y*1.7)*min(1,z))

SW=lambda p:(p[1],p[0],p[2]) # a roof that runs side to side
def shell(M,x0,x1,y0,y1,z0,z1,mat='plaster'):
    for a,b,n in (((x0,y0,0),(x1,y0,0),(0,-1,0)),((x0,y1,0),(x1,y1,0),(0,1,0)),((x0,y0,0),(x0,y1,0),(-1,0,0)),((x1,y0,0),(x1,y1,0),(1,0,0))): wall(M,a,b,z0,z1,n,mat)
def footing(M,x0,x1,y0,y1,h,rows=2,size=(.32,.62),z=0,thick=.26):
    for a,b,n in (((x0,y0,0),(x1,y0,0),(0,-1,0)),((x0,y1,0),(x1,y1,0),(0,1,0)),((x0,y0,0),(x0,y1,0),(-1,0,0)),((x1,y0,0),(x1,y1,0),(1,0,0))): stones(M,a,b,z,h,n,thick,rows,size)
def sideroof(M,x0,x1,y0,y1,ze,zr,over=.42,gab=.4,flare=.28):
    """ridge from side to side; the slopes fall to the front and the back"""
    ym=(y0+y1)/2; pitch=(zr-ze)/(ym-y0); ez=ze-over*pitch
    for e in (y0-over,y1+over):
        at=slope(M,(ym,zr),(e,ez),x0-gab,x1+gab,flare,mapf=SW)
        for x in (x0-gab+.03,x1+gab-.03): barge(M,at,x,SW)
        x=x0+.2; s=1 if e>ym else -1
        while x<x1: yy,zz=at(.985); beam(M,(x,yy-s*.05,zz-.13),(x,e-s*(over+.1),ze-.08),.12,.1,(1,0,0)); x+=.55
    ridgecap(M,ym,zr+.035,x0-gab,x1+gab,SW)
def sidegables(M,x0,x1,y0,y1,ze,zr,win=True):
    ym=(y0+y1)/2
    for x,n in ((x0,-1),(x1,1)):
        k=6
        for i in range(k):
            t0,t1=i/k,(i+1)/k; H=zr-.12-ze+.05; pts=[(x,y0+(ym-y0)*t0,ze-.05+H*t0),(x,y1+(ym-y1)*t0,ze-.05+H*t0),(x,y1+(ym-y1)*t1,ze-.05+H*t1),(x,y0+(ym-y0)*t1,ze-.05+H*t1)]
            if n<0: pts=pts[::-1]
            M.face('plaster',pts,[(p[1]*.3,p[2]*.3) for p in pts],(.97,.96,.93))
        N=Vector((n,0,0)); o=N*.04; H=zr-ze; w=y1-y0; zc=ze+H*.42; hw=w/2*.58
        beam(M,Vector((x,ym,ze))+o,Vector((x,ym,zr-.3))+o,.18,.13,N); beam(M,Vector((x,ym-hw,zc))+o,Vector((x,ym+hw,zc))+o,.17,.14,N)
        for s_ in (-1,1): beam(M,Vector((x,ym+s_*w*.33,ze+.08))+o,Vector((x,ym+s_*.1,zc-.05))+o,.14,.11,N,bend=.05)
        if win: window(M,(x+n*.03,ym,ze+H*.25),(n,0,0),.5,.55,False)
def dormer(M,x,yf,zb,w=1.35,h=1.0,depth=2.0,rise=.85):
    x0,x1=x-w/2,x+w/2; wall(M,(x0,yf,0),(x1,yf,0),zb,zb+h,(0,-1,0)); wall(M,(x0,yf,0),(x0,yf+depth,0),zb,zb+h,(-1,0,0)); wall(M,(x1,yf,0),(x1,yf+depth,0),zb,zb+h,(1,0,0))
    for xx in (x0,x1): box(M,'timber',(xx,yf,zb+h/2),(.17,.17,h),None,.025,.1,2)
    beam(M,(x0,yf-.03,zb+.05),(x1,yf-.03,zb+.05),.15,.15,(0,-1,0)); beam(M,(x0-.1,yf-.03,zb+h-.03),(x1+.1,yf-.03,zb+h-.03),.16,.15,(0,-1,0)); window(M,(x,yf-.02,zb+h*.52),(0,-1,0),w*.46,h*.6,False)
    gable(M,yf,-1,x0,x1,zb+h-.03,zb+h+rise-.08); xm=x; zr=zb+h+rise; ze=zb+h; over=.24; p=rise/(w/2)
    for e in (x0-over,x1+over):
        at=slope(M,(xm,zr),(e,ze-over*p),yf-.26,yf+depth,.12,tw=.3,exp=.27); barge(M,at,yf-.24,None,.17)
    ridgecap(M,xm,zr+.03,yf-.26,yf+depth)
def home_a(M,W,D):
    cottage(M,W,D,dict(ze=2.65,zr=5.9,door=-1.05,win=.95,chim=1.15,stuff=True))
def home_b(M,W,D):
    ov,gb=.42,.36; x0,x1=-W/2+gb,W/2-gb; y0,y1=-D/2+ov,D/2-ov; ze,zr=2.75,5.75; footing(M,x0,x1,y0,y1,.5); shell(M,x0,x1,y0,y1,.3,ze)
    L=x1-x0; frame(M,x0,x1,y0,y1,.5,ze,((0,-1),(0,1),(-1,0),(1,0)),skip=[((0,-1),L/2,.85),((0,-1),L*.17,.62),((0,-1),L*.83,.62),((1,0),(y1-y0)/2,.7),((-1,0),(y1-y0)/2,.7),((0,1),L/2,.7)],brace=False)
    door(M,(0,y0-.02,.24),(0,-1,0),1.05,2.05); window(M,(x0+L*.17,y0,1.62),(0,-1,0),.62,.86,False,True); window(M,(x0+L*.83,y0,1.62),(0,-1,0),.62,.86,False,True); window(M,(0,y1,1.62),(0,1,0),.8,.86)
    for s_,x in ((-1,x0),(1,x1)): window(M,(x,0,1.62),(s_,0,0),.8,.86,True,True)
    sidegables(M,x0,x1,y0,y1,ze,zr); sideroof(M,x0,x1,y0,y1,ze,zr,ov,gb); dormer(M,-1.2,y0+.42,3.1); dormer(M,1.2,y0+.42,3.1); chimney(M,x1-.75,.55,4.2,6.6); lantern(M,(.85,y0-.06,2.2),(0,-1,0))
    # a hood over the door
    for s_ in (-1,1): beam(M,(s_*.72,y0-.02,2.35),(s_*.72,y0-.62,2.62),.1,.1,(1,0,0))
    slope(M,(y0+.02,3.0),(y0-.78,2.52),-.92,.92,.1,tw=.28,exp=.26,mapf=SW); barrel(M,x0+.35,y0-.4,.8,.3)
def tavern(M,W,D):
    ov,gb=.36,.42; x0,x1=-W/2+ov+.12,W/2-ov-.12; y0,y1=-D/2+gb+.18,D/2-gb-.1; z1=2.6; footing(M,x0,x1,y0,y1,z1,8,(.3,.6)); 
    X0,X1,Y0,Y1=x0-.12,x1+.12,y0-.18,y1+.1; z2=2.78; ze=4.7; zr=7.6; L=X1-X0
    k=8
    for i in range(k): xx=X0+.15+(L-.3)*i/(k-1); beam(M,(xx,Y0-.12,z1+.05),(xx,Y1+.1,z1+.05),.17,.17,(1,0,0))
    shell(M,X0,X1,Y0,Y1,z2-.05,ze); M.face('timber',[(X0,Y1,z2-.03),(X1,Y1,z2-.03),(X1,Y0,z2-.03),(X0,Y0,z2-.03)],[(0,0),(2,0),(2,2),(0,2)],(.5,.48,.46))
    frame(M,X0,X1,Y0,Y1,z2,ze,((0,-1),(0,1),(-1,0),(1,0)),studs=.95,skip=[((0,-1),L*.25,.6),((0,-1),L*.75,.6),((0,-1),L*.5,.3),((1,0),(Y1-Y0)/2,.6),((-1,0),(Y1-Y0)/2,.6),((0,1),L/2,.6)])
    for q in (.25,.75): window(M,(X0+L*q,Y0,z2+1.02),(0,-1,0),.78,.9,True,True)
    for s_,x in ((-1,X0),(1,X1)): window(M,(x,(Y0+Y1)/2,z2+1.02),(s_,0,0),.78,.9,True)
    window(M,(0,Y1,z2+1.02),(0,1,0),.78,.9)
    door(M,(0,y0-.18,.02),(0,-1,0),1.35,2.2); 
    for q in (-1,1): window(M,(q*1.62,y0-.18,1.45),(0,-1,0),.86,1.0,False,True)
    for s_,x in ((-1,x0),(1,x1)): window(M,(x+s_*.17,.1,1.45),(s_,0,0),.8,.9,False)
    gable(M,Y0,-1,X0,X1,ze-.05,zr-.12); gable(M,Y1,1,X0,X1,ze-.05,zr-.12); gableframe(M,Y0,-1,X0,X1,ze,zr-.1); gableframe(M,Y1,1,X0,X1,ze,zr-.1); window(M,(0,Y0-.03,ze+.85),(0,-1,0),.62,.74,False)
    roof(M,X0,X1,Y0,Y1,ze,zr,ov,gb-.06); chimney(M,1.3,Y1-.7,5.6,8.0,.7); hang(M,(-.98,y0-.1,2.5),(0,-1,0),'mug'); lantern(M,(.98,y0-.1,2.2),(0,-1,0)); barrel(M,x1-.3,y0-.5); barrel(M,x1-.95,y0-.55,.72,.28); crate(M,x0+.35,y0-.45,.52,.2)
def blacksmith(M,W,D):
    ov,gb=.4,.36; x0,x1=-W/2+gb,.75; y0,y1=-D/2+ov,D/2-ov; ze,zr=2.6,5.2; L=x1-x0; footing(M,x0,x1,y0,y1,1.15,4); shell(M,x0,x1,y0,y1,.9,ze); frame(M,x0,x1,y0,y1,1.15,ze,((0,-1),(0,1),(-1,0)),skip=[((0,-1),L*.3,.75),((0,-1),L*.74,.6),((-1,0),(y1-y0)/2,.6),((0,1),L/2,.6)],brace=False)
    door(M,(x0+L*.3,y0-.18,.02),(0,-1,0),1.05,2.1); window(M,(x0+L*.74,y0,1.75),(0,-1,0),.72,.7,True); window(M,(x0,0,1.75),(-1,0,0),.7,.7); window(M,((x0+x1)/2,y1,1.75),(0,1,0),.7,.7)
    ym=0; sidegables(M,x0,x1,y0,y1,ze,zr,False); sideroof(M,x0,x1,y0,y1,ze,zr,ov,gb)
    # the open forge: posts, a lean-to roof, the hearth and its flue
    X=W/2-.3
    for yy in (y0+.1,y1-.1): box(M,'timber',(X,yy,1.15),(.22,.22,2.3),None,.03,.1,2); box(M,'stone',(X,yy,.12),(.4,.4,.26),None,.05,.1); beam(M,(X,yy,1.7),(X-.55,yy,2.25),.12,.12,(0,1,0))
    beam(M,(X,y0-.05,2.32),(X,y1+.05,2.32),.2,.18,(1,0,0)); slope(M,(x1-.05,3.05),(X+.34,2.3),y0-.2,y1+.2,.1,tw=.34)
    footing(M,x1+.35,x1+1.35,y1-1.25,y1-.35,.85,3,(.25,.4)); box(M,'stone',(x1+.85,y1-.8,.8),(1.2,1.1,.14),None,.03,.1); chimney(M,x1+.85,y1-.62,.86,5.9,.85); box(M,'glass',(x1+.85,y1-1.08,1.0),(.5,.32,.22),None,.08,.1)
    for i in range(9): blob(M,'iron',(x1+.85+M.r.uniform(-.3,.3),y1-1.05+M.r.uniform(-.2,.15),.92),.08,(1.4,1.2,1.2))
    box(M,'timber',(x1+.95,y0+.75,.28),(.5,.42,.56),rz(.2),.05,.1,2); R=rz(.2); q=Vector((x1+.95,y0+.75,.56)); box(M,'iron',q+Vector((0,0,.06)),(.34,.24,.12),R,.02,.05); box(M,'iron',q+Vector((0,0,.17)),(.2,.16,.12),R,.02,.05); box(M,'iron',q+Vector((0,0,.29)),(.66,.24,.14),R,.03,.05); box(M,'iron',q+R@Vector((.42,0,.3)),(.24,.12,.09),R,.03,.05)
    barrel(M,x1+.45,y0+.2,.7,.27); hang(M,(x0+L*.3+.8,y0-.1,2.45),(0,-1,0),'anvil'); crate(M,x0+.3,y0-.42,.5,.25); lantern(M,(x0+L*.74+.62,y0-.06,2.3),(0,-1,0),.3)
def church(M,W,D):
    ov,gb=.34,.3; x0,x1=-1.05,W/2-gb; y0,y1=-D/2+ov+.35,D/2-ov; ze,zr=3.5,6.3; L=x1-x0; footing(M,x0,x1,y0,y1,.7); shell(M,x0,x1,y0,y1,.5,ze); 
    for q in range(4):
        for yy,n in ((y0,-1),(y1,1)): xx=x0+.35+(L-.5)*q/3; stones(M,(xx-.16,yy+n*.1,0),(xx+.16,yy+n*.1,0),0,ze-.4,(0,n,0),.34,9,(.3,.34))
    for q in range(3):
        xx=x0+.35+(L-.5)*(q+.5)/3
        for yy,n in ((y0,-1),(y1,1)): lancet(M,(xx,yy,1.95),(0,n,0),.52,1.45)
    sidegables(M,x0,x1,y0,y1,ze,zr,False); lancet(M,(x1,0,2.6),(1,0,0),.8,1.9); sideroof(M,x0,x1,y0,y1,ze,zr,ov,gb)
    # the tower
    tx0,tx1=-W/2+.12,-.72; tw=tx1-tx0; ty0,ty1=-D/2+.22,-D/2+.22+tw; H=6.3; footing(M,tx0,tx1,ty0,ty1,H,17,(.34,.66)); cx,cy=(tx0+tx1)/2,(ty0+ty1)/2; door(M,(cx,ty0-.18,.02),(0,-1,0),1.0,2.1); lancet(M,(cx,ty0-.18,3.6),(0,-1,0),.5,1.2); 
    for z in (4.7,H): box(M,'stone',(cx,cy,z),(tw+.42,tw+.42,.18),None,.05,.08)
    for n in ((0,-1,0),(0,1,0),(-1,0,0),(1,0,0)): c=(cx+n[0]*(tw/2+.17),cy+n[1]*(tw/2+.17),5.5); louvre(M,c,n,.62,1.0)
    spire(M,cx,cy,tw/2+.32,H+.1,3.1); 
def lancet(M,c,n,w,h):
    N=Vector(n); X=Vector((-N.y,N.x,0)); c=Vector(c); k=7; pts=[c+X*x*w/2+Vector((0,0,-h/2))+N*.04 for x in (-1,1)]; arc_=[c+X*math.cos(math.pi*i/k)*w/2+Vector((0,0,h/2-w*.6+math.sin(math.pi*i/k)*w*.6))+N*.04 for i in range(k+1)]
    P=pts+arc_; 
    if (P[1]-P[0]).cross(P[2]-P[0]).dot(N)<0: P=P[::-1]
    M.face('glass',P,[(0,0)]*len(P),[M.r.choice([(1.0,.9,.7),(.8,.9,1.5),(1.1,.6,.5),(.7,1.1,.8)]) for _ in P]); R=Matrix((X,N,Vector((0,0,1)))).transposed()
    for s_ in (-1,1): box(M,'stone',c+X*s_*(w/2+.07)+N*.06-Vector((0,0,w*.3)),(.16,.2,h-w*.6),R,.03,.12,2)
    for i in range(k): a,b=arc_[i],arc_[i+1]; beam(M,a+(a-c-Vector((0,0,h/2-w*.6))).normalized()*.06,b+(b-c-Vector((0,0,h/2-w*.6))).normalized()*.06+(b-a)*.1,.16,.2,N,'stone',.03,.12)
    box(M,'stone',c-Vector((0,0,h/2+.05))+N*.1,(w+.34,.28,.12),R,.03,.1); box(M,'iron',c+N*.06-Vector((0,0,w*.2)),(.035,.03,h*.86),R,.005,0); 
    for z in (-.2,.08,.3): box(M,'iron',c+N*.06+Vector((0,0,z*h)),(w*.95,.03,.03),R,.005,0)
def louvre(M,c,n,w,h):
    N=Vector(n); X=Vector((-N.y,N.x,0)); c=Vector(c); R=Matrix((X,N,Vector((0,0,1)))).transposed(); g=[c+X*x*w/2+Vector((0,0,z*h/2))+N*.03 for x,z in ((-1,-1),(1,-1),(1,1),(-1,1))]
    if (g[1]-g[0]).cross(g[2]-g[0]).dot(N)<0: g=g[::-1]
    M.face('timber',g,[(0,0),(1,0),(1,1),(0,1)],(.2,.19,.2))
    for i in range(5): box(M,'timber',c+N*.07+Vector((0,0,h*(-.4+.2*i))),(w,.13,.04),R@Matrix.Rotation(.6,3,'X'),.01,.1)
    for s_ in (-1,1): box(M,'timber',c+X*s_*(w/2+.05)+N*.08,(.12,.16,h+.14),R,.02,.1,2)
    box(M,'timber',c+N*.08+Vector((0,0,h/2+.1)),(w+.34,.2,.14),R,.02,.1)
def spire(M,cx,cy,hw,z0,h,cone=8,mat='roof',flare=.22):
    """a pointed roof of tiles, eight-sided"""
    r=M.r; rows=int(h/(.46 if LITE else .27)); R0=hw*1.12
    def rad(t): return R0*(1-t)+flare*max(0,.25-t)**1.2*1.6
    for i in range(rows):
        t0,t1=i/rows,(i+1)/rows; ra,rb=rad(t0)+.05,rad(t1)+.02; za,zb=z0+h*t0-.02,z0+h*t1+.03; n=max(5,int(T*ra/(.6 if LITE else .32))); off=(i%2)*.5
        for q in range(n):
            a0,a1=(q+off)/n*T,(q+off+.96)/n*T; A=tint(r,.17,.05); lift=r.uniform(0,.025); w=lambda a,R,z:(cx+math.cos(a)*R,cy+math.sin(a)*R,z); P=[w(a0,ra+lift,za),w(a1,ra+lift,za),w(a1,rb,zb),w(a0,rb,zb)]; ou,ov=r.random()*3,r.random()*3; sh=tuple(c*.68 for c in A); li=tuple(c*1.2 for c in A)
            M.face(mat,P,[(ou,ov),(ou+.2,ov),(ou+.2,ov+.24),(ou,ov+.24)],[li,li,sh,sh]); B=[w(a0,ra+lift-.05,za-.02),w(a1,ra+lift-.05,za-.02),P[1],P[0]]; M.face(mat,B,[(0,0)]*4,tuple(c*.6 for c in A))
    n=16; M.face('timber',[(cx+math.cos(-i/n*T)*rad(0),cy+math.sin(-i/n*T)*rad(0),z0-.03) for i in range(n)],[(0,0)]*n,(.5,.48,.46)); box(M,'iron',(cx,cy,z0+h+.22),(.06,.06,.6),None,.01,.05); blob(M,'glass',(cx,cy,z0+h+.5),.12,(1.1,.95,.6))
def windmill(M,W,D):
    n=12; H=5.0; r0,r1=1.95,1.45; rows=17; r=M.r; cy=.25
    for i in range(rows):
        z=H*i/rows; h=H/rows; R=r0+(r1-r0)*(i/rows); a=(i%2)*.13
        k=int(T*R/.5)
        for q in range(k): ang=(q+a*4)/k*T; w=T*R/k; box(M,'stone' if (i<4 or r.random()<.10) else 'plaster',(math.cos(ang)*R,cy+math.sin(ang)*R,z+h/2),(.2+r.uniform(0,.04) if i<4 else .2,w-.012 if i<4 else w+.02,h-.012 if i<4 else h+.01),rz(ang),.04 if i<4 else .012,.15 if i<4 else .035)
    for z,R in ((H*.30,r0-.0),(H-.05,r1+.1)):
        for q in range(16): a0,a1=q/16*T,(q+1)/16*T; beam(M,(math.cos(a0)*R,cy+math.sin(a0)*R,z),(math.cos(a1)*R*1.0,cy+math.sin(a1)*R,z),.2,.24,(math.cos((a0+a1)/2),math.sin((a0+a1)/2),0))
    door(M,(0,cy-r0-.02,.02),(0,-1,0),1.0,2.0); window(M,(0,cy-1.68,3.35),(0,-1,0),.55,.7,True)
    for s_ in (-1,1): window(M,(s_*1.76,cy,2.4),(s_,0,0),.55,.7,True)
    spire(M,0,cy,r1+.15,H,2.3); hub=Vector((0,cy-r1-.62,H+.35)); beam(M,(0,cy-.6,H+.42),hub+Vector((0,-.12,0)),.26,.26,(1,0,0)); box(M,'iron',hub,(.42,.26,.42),None,.08,.05)
    for q in range(4):
        a=q*math.pi/2+.42; u=Vector((math.cos(a),0,math.sin(a))); v=Vector((-math.sin(a),0,math.cos(a))); beam(M,hub+u*.1,hub+u*2.72,.12,.1,(0,-1,0))
        for i in range(8): p=hub+u*(.62+i*.28); beam(M,p-v*.06,p+v*.68,.05,.04,(0,-1,0),ch=.01)
        for w in (.34,.68): beam(M,hub+u*.6+v*w,hub+u*2.62+v*w,.05,.05,(0,-1,0),ch=.01)
        for i in range(5):
            c0=hub+u*(.62+i*.4)+Vector((0,-.05,0)); P=[c0+v*.06,c0+u*.39+v*.06,c0+u*.39+v*.66+Vector((0,-.06,0)),c0+v*.66+Vector((0,-.06,0))]; col=(1.03,1.0,.94) if i!=3 or q!=1 else (.9,.86,.78)
            if (P[1]-P[0]).cross(P[2]-P[0]).y>0: P=P[::-1]
            M.face('plaster',P,[(p.x*.4,p.z*.4) for p in P],col); M.face('plaster',[p+Vector((0,.015,0)) for p in P[::-1]],[(p.x*.4,p.z*.4) for p in P],(.8,.78,.74))
    for x,y in ((-1.75,-1.75),(-1.2,-2.0),(-1.5,-1.35)): sack(M,x,y)
    crate(M,1.65,-1.7,.55,.35)
def sack(M,x,y,s=.34):
    n=9; A=tint(M.r,.1); lv=[(0,.72),(.12,1),(.45,1.02),(.78,.7),(.9,.32),(1.0,.42)]
    for (t0,k0),(t1,k1) in zip(lv,lv[1:]):
        for i in range(n): a0,a1=i/n*T,(i+1)/n*T; pts=[(x+math.cos(a)*s*k,y+math.sin(a)*s*k,t*.72) for a,t,k in ((a0,t0,k0),(a1,t0,k0),(a1,t1,k1),(a0,t1,k1))]; M.face('plaster',pts,[(p[0],p[2]) for p in pts],tuple(c*(.62+.2*t0) for c in A))
    M.face('plaster',[(x+math.cos(i/n*T)*s*.42,y+math.sin(i/n*T)*s*.42,.72) for i in range(n)],[(0,0)]*n,(.5,.48,.42))
def awning(M,x0,x1,yb,yf,zb,zf,stripe=.36):
    n=max(3,round((x1-x0)/stripe)); 
    for i in range(n):
        a,b=x0+(x1-x0)*i/n,x0+(x1-x0)*(i+1)/n; mat='roof' if i%2==0 else 'plaster'; k=5; pr=None
        for q in range(k):
            t0,t1=q/k,(q+1)/k; sg=lambda t:zb+(zf-zb)*t-.16*math.sin(math.pi*t); y=lambda t:yb+(yf-yb)*t; P=[(a,y(t0),sg(t0)),(b,y(t0),sg(t0)),(b,y(t1),sg(t1)),(a,y(t1),sg(t1))]; Q=[Vector(p) for p in P]
            if (Q[1]-Q[0]).cross(Q[2]-Q[0]).z<0: Q=Q[::-1]
            M.face(mat,Q,[(p.x*.5,p.y*.5) for p in Q],(1.05,1.02,1.0)); M.face(mat,[p-Vector((0,0,.03)) for p in Q[::-1]],[(p.x*.5,p.y*.5) for p in Q],(.6,.58,.56))
        F=[(a,yf,zf),(b,yf,zf),(b,yf,zf-.16),((a+b)/2,yf,zf-.28),(a,yf,zf-.16)]; Q=[Vector(p) for p in F]
        if (Q[1]-Q[0]).cross(Q[2]-Q[0]).y>0: Q=Q[::-1]
        M.face(mat,Q,[(p.x*.5,p.z*.5) for p in Q],(1.0,.97,.95)); M.face(mat,[p+Vector((0,.02,0)) for p in Q[::-1]],[(p.x*.5,p.z*.5) for p in Q],(.65,.62,.6))
def goods(M,x0,x1,y,z,seed):
    r=random.Random(seed); x=x0+.24
    while x<x1-.2:
        k=r.choice(['fruit','bread','cloth','jar']); 
        if k in('fruit','bread'):
            box(M,'timber',(x,y,z+.08),(.44,.4,.16),None,.02,.1); c=r.choice([(1.5,.32,.22),(1.5,.9,.25),(.6,.95,.3),(1.3,.62,.2)]) if k=='fruit' else (1.25,.82,.42)
            for i in range(12): blob(M,'leaf',(x+r.uniform(-.17,.17),y+r.uniform(-.15,.15),z+.17+r.random()*.05),.065 if k=='fruit' else .085,c)
        elif k=='cloth':
            for i in range(3): box(M,'cloth' if i%2 else 'roof',(x,y,z+.05+.1*i),(.42-.03*i,.4,.09),rz(r.uniform(-.1,.1)),.03,.15)
        else:
            for dx in (-.1,.1): box(M,'roof',(x+dx,y+r.uniform(-.1,.1),z+.13),(.15,.15,.26),None,.05,.15,2)
        x+=.52
def market(M,W,D):
    # two stalls under striped cloth, and a little storehouse behind
    ov,gb=.3,.3; x0,x1=-W/2+gb+.1,W/2-gb-.1; y0,y1=.35,D/2-ov; ze,zr=2.35,4.2; footing(M,x0,x1,y0,y1,.45); shell(M,x0,x1,y0,y1,.3,ze); L=x1-x0; frame(M,x0,x1,y0,y1,.45,ze,((0,-1),(0,1),(-1,0),(1,0)),skip=[((0,-1),L/2,.8),((0,1),L/2,.6)],brace=False); door(M,(0,y0-.02,.05),(0,-1,0),1.0,1.95); window(M,(0,y1,1.45),(0,1,0),.7,.7); sidegables(M,x0,x1,y0,y1,ze,zr,False); sideroof(M,x0,x1,y0,y1,ze,zr,ov,gb,.14)
    for s_ in (-1,1):
        a,b=(-W/2+.12,-.62) if s_<0 else (.62,W/2-.12); yb,yf=.1,-D/2+.25
        for xx in (a+.1,b-.1): box(M,'timber',(xx,yf+.16,1.0),(.13,.13,2.0),None,.02,.1,2); box(M,'timber',(xx,yb,1.2),(.13,.13,2.4),None,.02,.1,2)
        awning(M,a,b,yb+.1,yf-.02,2.5,2.05); 
        for i in range(4): box(M,'timber',(a+.1+(b-a-.2)*(i+.5)/4,yf+.42,.45),((b-a-.2)/4-.02,.06,.86),None,.015,.12,2)
        box(M,'timber',((a+b)/2,yf+.72,.92),(b-a-.05,.78,.09),None,.02,.1); goods(M,a+.02,b-.02,yf+.66,.965,3+s_)
    crate(M,-.35,-.9,.42,.3); sack(M,.3,-.6,.27)
def well(M,W,D):
    R=.95; rows=4; r=M.r
    for i in range(rows):
        k=11
        for q in range(k): a=(q+(i%2)*.5)/k*T; box(M,'stone',(math.cos(a)*R,math.sin(a)*R,.12+.23*i),(.3,T*R/k-.02,.22),rz(a),.05,.17)
    for q in range(10): a=q/10*T; box(M,'stone',(math.cos(a)*(R+.02),math.sin(a)*(R+.02),1.0),(.42,T*R/10-.015,.13),rz(a),.04,.1)
    M.face('iron',[(math.cos(i/16*T)*.82,math.sin(i/16*T)*.82,.62) for i in range(16)],[(0,0)]*16,(1.2,2.2,3.0))
    for s_ in (-1,1): box(M,'timber',(s_*.95,0,1.55),(.17,.17,2.0),None,.025,.1,2); beam(M,(s_*.95,0,2.2),(s_*.5,0,2.52),.11,.1,(0,1,0))
    beam(M,(-1.2,0,1.95),(1.32,0,1.95),.13,.13,(0,1,0)); beam(M,(1.32,0,1.95),(1.32,0,1.6),.06,.06,(0,1,0),'iron'); beam(M,(1.32,0,1.62),(1.56,0,1.62),.07,.07,(0,1,0)); 
    for i in range(5): box(M,'plaster',(-.14+i*.07,0,1.95),(.06,.22,.22),None,.05,.05)
    beam(M,(.05,0,1.85),(.05,0,1.42),.03,.03,(0,1,0),'plaster',ch=.005); barrelat(M,.05,0,1.12,.3,.17)
    sideroof(M,-1.0,1.0,-.72,.72,2.55,3.35,.28,.28,.1)
def barrelat(M,x,y,z,h,w):
    i=len(M.v); barrel(M,x,y,h,w); M.v[i:]=[(a,b,c+z) for a,b,c in M.v[i:]]

def banner(M,p,n,w=.62,h=1.7):
    p=Vector(p); N=Vector(n); X=Vector((-N.y,N.x,0)); beam(M,p+X*(-w/2-.12)+N*.16,p+X*(w/2+.12)+N*.16,.07,.07,N,'iron'); k=6
    for i in range(k):
        t0,t1=i/k,(i+1)/k; f=lambda t:p-Vector((0,0,h*t))+N*(.17+.05*math.sin(t*5)); P=[f(t0)-X*w/2,f(t0)+X*w/2,f(t1)+X*w/2,f(t1)-X*w/2]
        if i==k-1: m=f(t1)-Vector((0,0,-.24)); P=[f(t0)-X*w/2,f(t0)+X*w/2,f(t1)+X*w/2,m,f(t1)-X*w/2]
        if (P[1]-P[0]).cross(P[2]-P[0]).dot(N)<0: P=P[::-1]
        M.face('roof',P,[(q.dot(X)*.5,q.z*.5) for q in P],(1.1,1.05,1.05)); M.face('roof',[q-N*.015 for q in P[::-1]],[(q.dot(X)*.5,q.z*.5) for q in P],(.6,.58,.58))
    star4(M,p-Vector((0,0,h*.42))+N*.23,N,.22)
def star4(M,c,N,r):
    N=Vector(N); X=Vector((-N.y,N.x,0)); Z=Vector((0,0,1)); P=[Vector(c)+(X*math.sin(k*math.pi/4)+Z*math.cos(k*math.pi/4))*(r if k%2==0 else r*.34) for k in range(8)]
    if (P[1]-P[0]).cross(P[2]-P[1]).dot(N)<0 and (P[2]-P[0]).cross(P[4]-P[0]).dot(N)<0: P=P[::-1]
    for k in range(8): t=[Vector(c)+N*.03,P[k],P[(k+1)%8]]; M.face('plaster',t if (t[1]-t[0]).cross(t[2]-t[0]).dot(N)>0 else t[::-1],[(0,0)]*3,(1.25,1.05,.6))
def rounds(M,cx,cy,r0,r1,z0,z1,h=.3,w=.5,seed=0):
    h,w=(h*1.7,w*1.6) if LITE else (h,w); r=M.r; n=max(1,int((z1-z0)/h)); hh=(z1-z0)/n
    for i in range(n):
        R=r0+(r1-r0)*i/n; k=int(T*R/w); a=(i%2)*.5
        for q in range(k): g=(q+a)/k*T; box(M,'stone',(cx+math.cos(g)*R,cy+math.sin(g)*R,z0+hh*(i+.5)),(.22+r.uniform(0,.05),T*R/k-.014,hh-.014),rz(g),.045,.17,1,1.16,0,((0,-1),))
def ringstone(M,cx,cy,R,z,h=.18,w=.3):
    k=int(T*R/.5)
    for q in range(k): g=q/k*T; box(M,'stone',(cx+math.cos(g)*R,cy+math.sin(g)*R,z),(w,T*R/k-.01,h),rz(g),.04,.1,1)
def crenel(M,cx,cy,R,z,n=9,h=.42):
    for q in range(n): g=(q+.5)/n*T; box(M,'stone',(cx+math.cos(g)*R,cy+math.sin(g)*R,z+h/2),(.26,T*R/n*.56,h),rz(g),.05,.14,1)
def tower_b(M,W,D):
    # a scholar's tower: round, stone, a lit gallery under a tall roof
    cy=.15; rounds(M,0,cy,1.62,1.28,0,6.1); ringstone(M,0,cy,1.66,.12,.26,.4); ringstone(M,0,cy,1.52,2.7); door(M,(0,cy-1.80,.02),(0,-1,0),1.0,2.1); lancet(M,(0,cy-1.62,3.9),(0,-1,0),.5,1.3)
    for a in (.35,math.pi-.35): n=(math.cos(a),math.sin(a)*-1,0); lancet(M,(n[0]*1.62,cy+n[1]*1.62,3.4),n,.46,1.2)
    for q in range(10): g=q/10*T; beam(M,(math.cos(g)*1.2,cy+math.sin(g)*1.2,5.55),(math.cos(g)*1.78,cy+math.sin(g)*1.78,6.1),.15,.15,(-math.sin(g),math.cos(g),0))
    ringstone(M,0,cy,1.72,6.16,.16,.42); n=10
    for q in range(n):
        g=q/n*T; g1=(q+1)/n*T; P=lambda a,z,R=1.62:(math.cos(a)*R,cy+math.sin(a)*R,z); box(M,'timber',P(g,7.1),(.2,.2,1.75),rz(g),.03,.1,2); mid=(g+g1)/2; N=(math.cos(mid),math.sin(mid),0); beam(M,P(g,6.72),P(g1,6.72),.14,.12,N); beam(M,P(g,7.92),P(g1,7.92),.2,.16,N); a,b=P(g,6.3,1.56),P(g1,6.3,1.56); wall(M,a,b,6.25,6.72,N,step=1); F=[P(g,6.75,1.54),P(g1,6.75,1.54),P(g1,7.9,1.54),P(g,7.9,1.54)]; F=[Vector(p) for p in F]
        if (F[1]-F[0]).cross(F[2]-F[0]).dot(Vector(N))<0: F=F[::-1]
        M.face('glass',F,[(0,0)]*4,(.95,.95,1.05)); beam(M,P(mid,6.75,1.58),P(mid,7.9,1.58),.05,.05,N,'timber',ch=.01)
    spire(M,0,cy,1.86,7.98,3.6); lantern(M,(.80,cy-1.66,2.3),(0,-1,0)); 
    for x,y in ((-1.75,-1.5),(-1.5,-1.85)): crate(M,x,y,.42,.3)
    barrel(M,1.75,-1.5,.8,.3); footing(M,-2.45,-1.5,.2,1.9,2.2,6); sideslope(M,-2.7,-1.35,0,2.1,2.25,3.3)
def sideslope(M,x0,x1,y0,y1,z0,z1): slope(M,(x1,z1),(x0,z0),y0,y1,.08,tw=.32)
def tower_a(M,W,D):
    # a watchtower: square stone, a timber lookout on top
    a=1.45; footing(M,-a,a,-a,a,4.6,14,(.34,.64)); 
    for z in (.12,): 
        for s_ in (-1,1): box(M,'stone',(0,s_*(a+.08),z),(2*a+.5,.36,.28),None,.05,.1); box(M,'stone',(s_*(a+.08),0,z),(.36,2*a+.5,.28),None,.05,.1,1)
    door(M,(0,-a-.18,.02),(0,-1,0),1.05,2.1); lancet(M,(0,-a-.18,3.5),(0,-1,0),.42,1.0)
    for s_ in (-1,1): lancet(M,(s_*(a+.18),0,2.8),(s_,0,0),.42,1.1)
    b=1.95
    for q in range(5):
        x=-a+.1+(2*a-.2)*q/4
        for s_ in (-1,1): beam(M,(x,s_*(a-.1),4.15),(x,s_*(b-.05),4.72),.14,.14,(1,0,0)); beam(M,(s_*(a-.1),x,4.15),(s_*(b-.05),x,4.72),.14,.14,(0,1,0))
    box(M,'timber',(0,0,4.78),(2*b+.2,2*b+.2,.16),None,.03,.08); 
    for A,B,n in (((-b,-b),(b,-b),(0,-1,0)),((-b,b),(b,b),(0,1,0)),((-b,-b),(-b,b),(-1,0,0)),((b,-b),(b,b),(1,0,0))):
        A,B=Vector((*A,0)),Vector((*B,0)); L=(B-A); 
        for i in range(12): c=A+L*(i+.5)/12; box(M,'timber',(c.x,c.y,5.3),(L.length/12-.015,.07,.95),rz(math.atan2(L.y,L.x)),.012,.13,2)
        beam(M,A+Vector((0,0,5.82)),B+Vector((0,0,5.82)),.13,.2,n)
    for x in (-b,b):
        for y in (-b,b): box(M,'timber',(x,y,5.95),(.22,.22,2.3),None,.03,.1,2)
    for s_ in (-1,1): beam(M,(-b,s_*b,7.0),(b,s_*b,7.0),.2,.2,(0,s_,0)); beam(M,(s_*b,-b,7.0),(s_*b,b,7.0),.2,.2,(s_,0,0))
    roof(M,-b,b,-b,b,7.05,9.0,.36,.36); banner(M,(-.95,-a-.02,4.2),(0,-1,0)); banner(M,(.95,-a-.02,4.2),(0,-1,0)); lantern(M,(.82,-a-.1,2.3),(0,-1,0),.3); barrel(M,a+.4,-a-.1,.8,.3); crate(M,-a-.42,-a+.1,.55,.2)
def barracks(M,W,D):
    ov,gb=.38,.34; x0,x1=-W/2+gb,W/2-gb; y0,y1=-D/2+ov+.2,D/2-ov; z1=2.7; footing(M,x0,x1,y0,y1,z1,8); z2=2.72; ze=4.5; zr=6.9; L=x1-x0; shell(M,x0,x1,y0,y1,z2-.05,ze); frame(M,x0,x1,y0,y1,z2,ze,((0,-1),(0,1),(-1,0),(1,0)),studs=.95,skip=[((0,-1),L*.5,.5),((0,-1),L*.16,.5),((0,-1),L*.84,.5),((1,0),(y1-y0)/2,.6),((-1,0),(y1-y0)/2,.6)])
    for q in (.16,.5,.84): window(M,(x0+L*q,y0,z2+.95),(0,-1,0),.62,.8,False)
    for s_,x in ((-1,x0),(1,x1)): window(M,(x,0,z2+.95),(s_,0,0),.7,.8); 
    door(M,(0,y0-.18,.02),(0,-1,0),1.6,2.25); 
    for s_ in (-1,1): banner(M,(s_*1.42,y0-.02,2.75),(0,-1,0),.7,1.9); lantern(M,(s_*.98,y0-.1,2.3),(0,-1,0),.3)
    sidegables(M,x0,x1,y0,y1,ze,zr); sideroof(M,x0,x1,y0,y1,ze,zr,ov,gb); chimney(M,-1.2,.7,5.2,7.6)
    # a rack of spears, and a shield by the door
    for i in range(4): beam(M,(x1-.95+i*.24,y0-.62,.05),(x1-.95+i*.24+.05,y0-.16,2.05),.05,.05,(1,0,0),ch=.01); box(M,'iron',(x1-.95+i*.24+.055,y0-.13,2.16),(.09,.03,.3),None,.02,0)
    beam(M,(x1-1.1,y0-.42,1.0),(x1-.05,y0-.42,1.0),.09,.09,(0,-1,0)); barrel(M,x0+.3,y0-.42,.8,.3)
def target(M,c,n,R=.62):
    c=Vector(c); N=Vector(n); X=Vector((-N.y,N.x,0)); Z=Vector((0,0,1)); 
    for i,(r_,mat,col) in enumerate(((1,'plaster',(1.05,.86,.52)),(.78,'roof',(1.1,1.0,1.0)),(.52,'plaster',(1.1,1.05,1.0)),(.26,'roof',(1.2,1.0,1.0)))):
        P=[c+(X*math.cos(k/18*T)+Z*math.sin(k/18*T))*R*r_+N*(.09+.012*i) for k in range(18)]
        if (P[1]-P[0]).cross(P[2]-P[1]).dot(N)<0: P=P[::-1]
        M.face(mat,P,[(q.dot(X),q.z) for q in P],col)
    for k in range(18): a,b=[c+(X*math.cos(g/18*T)+Z*math.sin(g/18*T))*R for g in (k,k+1)]; Q=[a-N*.08,b-N*.08,b+N*.09,a+N*.09]; m=(Q[1]-Q[0]).cross(Q[2]-Q[0]); Q=Q if m.dot(a-c)>0 else Q[::-1]; M.face('plaster',Q,[(0,0),(1,0),(1,.3),(0,.3)],(.8,.62,.36))
    for s_ in (-1,1): beam(M,c+X*s_*.12+Z*R*.9,Vector((c.x,c.y,0))+X*s_*.55-N*.1+Vector((0,0,.02)),.09,.09,N)
    beam(M,c+Z*R*.8-N*.1,Vector((c.x,c.y,0))-N*.75,.09,.09,X)
def archeryrange(M,W,D):
    ov,gb=.38,.34; x0,x1=-W/2+gb,1.0; y0,y1=-.7,D/2-ov; ze,zr=2.7,5.1; L=x1-x0; footing(M,x0,x1,y0,y1,.5); shell(M,x0,x1,y0,y1,.3,ze); frame(M,x0,x1,y0,y1,.5,ze,((0,-1),(0,1),(-1,0),(1,0)),skip=[((0,-1),L*.32,.85),((0,-1),L*.74,.7),((1,0),(y1-y0)/2,.6),((-1,0),(y1-y0)/2,.6)],brace=False); door(M,(x0+L*.32,y0-.02,.24),(0,-1,0),1.0,2.02); window(M,(x0+L*.74,y0,1.6),(0,-1,0),.8,.85,True,True); window(M,(x0,.6,1.6),(-1,0,0),.7,.8); window(M,(x1,.6,1.6),(1,0,0),.7,.8)
    sidegables(M,x0,x1,y0,y1,ze,zr,False); sideroof(M,x0,x1,y0,y1,ze,zr,ov,gb)
    # the porch the archers shoot from
    for x in (x0+.05,(x0+x1)/2,x1-.05): box(M,'timber',(x,-D/2+.42,1.2),(.18,.18,2.4),None,.03,.1,2); beam(M,(x,-D/2+.42,1.85),(x,-D/2+.95,2.5),.1,.1,(1,0,0))
    beam(M,(x0-.1,-D/2+.42,2.44),(x1+.1,-D/2+.42,2.44),.18,.18,(0,-1,0)); slope(M,(y0+.02,3.15),(-D/2+.1,2.42),x0-.25,x1+.25,.08,mapf=SW)
    for i in range(10): box(M,'timber',(x0+(L)*(i+.5)/10,-D/2+1.05,.13),(L/10-.015,1.35,.12),None,.015,.13,1)
    target(M,(1.98,.9,1.05),(-.3,-.954,0),.66); target(M,(2.15,-1.15,.8),(-.5,-.866,0),.5); 
    for i in range(5): beam(M,(x1+.25+i*.07,-.9,.05),(x1+.3+i*.09,-.74,1.0),.025,.025,(1,0,0),ch=.005)
    barrel(M,x1+.4,-.62,.62,.24); banner(M,(x0+L*.32+.95,y0,2.55),(0,-1,0),.5,1.2); chimney(M,x0+.7,.9,3.6,5.9)
def lumbermill(M,W,D):
    ov,gb=.38,.34; x0,x1=-W/2+gb,.35; y0,y1=-D/2+ov+.2,D/2-ov; ze,zr=2.7,5.3; L=x1-x0; footing(M,x0,x1,y0,y1,.9,3); 
    for a,b,n in (((x0,y0),(x1,y0),(0,-1)),((x0,y1),(x1,y1),(0,1)),((x0,y0),(x0,y1),(-1,0)),((x1,y0),(x1,y1),(1,0))): # boarded, not plastered
        A,B=Vector((*a,0)),Vector((*b,0)); d=B-A; k=int(d.length/.26)
        for i in range(k): c=A+d*(i+.5)/k; box(M,'timber',(c.x,c.y,.85+(ze-.85)/2),(d.length/k-.012,.08,ze-.85),rz(math.atan2(d.y,d.x)),.012,.2,2)
    for x in (x0,x1):
        for y in (y0,y1): box(M,'timber',(x,y,1.6),(.26,.26,2.3),None,.03,.1,2)
    door(M,(x0+L*.5,y0-.18,.02),(0,-1,0),1.2,2.1,False); window(M,(x0,0,1.75),(-1,0,0),.7,.7); sidegables(M,x0,x1,y0,y1,ze,zr,False); sideroof(M,x0,x1,y0,y1,ze,zr,ov,gb)
    X=W/2-.35
    for y in (y0+.15,y1-.15): box(M,'timber',(X,y,1.2),(.2,.2,2.4),None,.03,.1,2); beam(M,(X,y,1.8),(X-.5,y,2.4),.11,.11,(0,1,0))
    beam(M,(X,y0,2.46),(X,y1,2.46),.18,.18,(1,0,0)); slope(M,(x1-.05,3.2),(X+.35,2.42),y0-.2,y1+.2,.08)
    # the saw: a bench, a blade, a log half through it
    box(M,'timber',(1.35,-.2,.78),(.9,2.3,.12),None,.03,.1,1); 
    for yy in (-1.1,.7):
        for xx in (1.02,1.68): box(M,'timber',(xx,yy,.38),(.13,.13,.76),None,.02,.1,2)
    P=[Vector((1.35,-.25+math.cos(k/24*T)*(.52 if k%2 else .45),.88+math.sin(k/24*T)*(.52 if k%2 else .45))) for k in range(24)]; M.face('iron',P,[(0,0)]*24,(4.2,4.3,4.6)); M.face('iron',[p+Vector((.02,0,0)) for p in P[::-1]],[(0,0)]*24,(4.2,4.3,4.6)); log(M,(1.35,.05,1.02),(0,1,0),1.5,.17)
    for i,(xx,zz) in enumerate(((1.05,.2),(1.45,.2),(1.85,.2),(1.25,.54),(1.65,.54),(1.45,.88))): log(M,(xx,y1-.5,zz),(1,0,0) if False else (0,1,0),1.0,.2)
    for i in range(4): box(M,'timber',(x0+.9,y0-.45,.06+.09*i),(1.4,.24,.075),rz(M.r.uniform(-.08,.08)),.012,.12)
def log(M,c,d,L,R):
    c,d=Vector(c),Vector(d).normalized(); u=d.cross(Vector((0,0,1))).normalized(); v=d.cross(u); n=10; A=tint(M.r,.14); 
    for k in range(n):
        a0,a1=k/n*T,(k+1)/n*T; f=lambda a:u*math.cos(a)*R+v*math.sin(a)*R; Q=[c-d*L/2+f(a0),c-d*L/2+f(a1),c+d*L/2+f(a1),c+d*L/2+f(a0)]; m=(Q[1]-Q[0]).cross(Q[2]-Q[0]); Q=Q if m.dot(f((a0+a1)/2))>0 else Q[::-1]; M.face('timber',Q,[(q.dot(d)*.5,k*.08) for q in Q],tuple(x*.75 for x in A))
    for s_ in (-1,1):
        P=[c+d*s_*L/2+u*math.cos(k/n*T)*R+v*math.sin(k/n*T)*R for k in range(n)]
        if (P[1]-P[0]).cross(P[2]-P[1]).dot(d*s_)<0: P=P[::-1]
        M.face('plaster',P,[(0,0)]*n,(.95,.72,.46)); Q=[c+d*s_*(L/2+.004)+(p-c-d*s_*L/2)*.55 for p in P]; M.face('plaster',Q,[(0,0)]*n,(.78,.56,.34))
def watermill(M,W,D):
    ov,gb=.38,.34; x0,x1=-W/2+gb,1.35; y0,y1=-D/2+ov,D/2-ov; z1=1.9; ze,zr=3.5,6.1; L=x1-x0; footing(M,x0,x1,y0,y1,z1,6); shell(M,x0,x1,y0,y1,z1-.1,ze); frame(M,x0,x1,y0,y1,z1,ze,((0,-1),(0,1),(-1,0),(1,0)),skip=[((0,-1),L*.72,.6),((-1,0),(y1-y0)/2,.6)]); door(M,(x0+L*.33,y0-.18,.02),(0,-1,0),1.05,2.1); window(M,(x0+L*.72,y0,z1+.85),(0,-1,0),.66,.8,True,True); window(M,(x0,0,z1+.85),(-1,0,0),.66,.8,True); sidegables(M,x0,x1,y0,y1,ze,zr); sideroof(M,x0,x1,y0,y1,ze,zr,ov,gb); chimney(M,x0+.8,.8,4.6,6.9)
    c=Vector((x1+.62,-.1,1.55)); R=1.62; n=12
    for s_ in (-1,1):
        for k in range(n): a0,a1=k/n*T,(k+1)/n*T; f=lambda a,r_=R:c+Vector((s_*.34,math.cos(a)*r_,math.sin(a)*r_)); beam(M,f(a0),f(a1),.17,.08,(1,0,0)); 
        for k in range(6): a=k/6*T; beam(M,c+Vector((s_*.34,0,0)),c+Vector((s_*.34,math.cos(a)*R,math.sin(a)*R)),.12,.07,(1,0,0))
    for k in range(n): a=(k+.5)/n*T; box(M,'timber',c+Vector((0,math.cos(a)*(R-.12),math.sin(a)*(R-.12))),(.66,.34,.05),Matrix.Rotation(a,3,'X'),.01,.15)
    beam(M,c+Vector((-.8,0,0)),c+Vector((.55,0,0)),.26,.26,(0,-1,0)); M.face('iron',[(x1+.12,y0-.2,.03),(W/2+.12,y0-.2,.03),(W/2+.12,y1+.2,.03),(x1+.12,y1+.2,.03)],[(0,0)]*4,(1.6,3.4,4.6))
    stones(M,(W/2+.12,y0-.2,0),(W/2+.12,y1+.2,0),0,.24,(1,0,0),.24,1); barrel(M,x0+.35,y0-.42,.8,.3)
def wall_straight(M,W,D):
    for q,y,n in ((0,-D/2+.12,(0,-1,0)),(1,D/2-.12,(0,1,0))): stones(M,(-W/2,y,0),(W/2,y,0),0,3.0,n,.28,9,(.34,.7))
    for i in range(9): box(M,'stone',(-W/2+W*(i+.5)/9,0,3.05),(W/9-.01,D+.12,.16),None,.03,.1)
    for i in range(4):
        for y in (-D/2+.1,D/2-.1): box(M,'stone',(-W/2+W*(i+.5)/4,y,3.38),(W/4*.6,.26,.5),None,.05,.12)
def wall_tower(M,W,D): rounds(M,0,0,1.75,1.6,0,4.9); ringstone(M,0,0,1.8,.14,.28,.4); ringstone(M,0,0,1.82,4.95,.18,.5); crenel(M,0,0,1.86,5.03,9); [lancet(M,(math.cos(a)*1.84,math.sin(a)*1.84,2.9),(math.cos(a),math.sin(a),0),.34,1.1) for a in (-math.pi/2,0,math.pi/2,math.pi)]; spire(M,0,0,1.55,5.05,2.7)
def castle(M,W,D):
    a,b=3.0,2.7; footing(M,-a,a,-b,b,6.2,17,(.4,.8),0,.32); 
    for z in (3.2,6.25): box(M,'stone',(0,0,z),(2*a+.62,2*b+.62,.22),None,.05,.08)
    for A,B,n in (((-a,-b),(a,-b),0),((-a,b),(a,b),0),((-a,-b),(-a,b),1),((a,-b),(a,b),1)):
        k=6
        for i in range(k): t=(i+.5)/k; x=A[0]+(B[0]-A[0])*t; y=A[1]+(B[1]-A[1])*t; box(M,'stone',(x,y,6.62),((2*a/k*.6,.34,.6) if n==0 else (.34,2*b/k*.6,.6)),None,.05,.12)
    for sx in (-1,1):
        for sy in (-1,1):
            cx,cy=sx*(a+.25),sy*(b+.2); H=8.0 if sy>0 else 7.0; rounds(M,cx,cy,1.18,1.05,0,H,.33,.5); ringstone(M,cx,cy,1.24,.14,.3,.4); ringstone(M,cx,cy,1.24,H,.2,.42); spire(M,cx,cy,1.2,H+.08,2.9)
            for z in (3.9,H-1.3): n=(sx*.707,sy*.707,0); lancet(M,(cx+n[0]*1.27,cy+n[1]*1.27,z),n,.34,1.0)
    # the great hall's roof over it, and the gate
    shell(M,-1.9,1.9,-1.7,1.7,6.3,8.0,'plaster'); frame(M,-1.9,1.9,-1.7,1.7,6.3,8.0,((0,-1),(0,1),(-1,0),(1,0)),brace=False,skip=[((0,-1),1.9,.7)]); window(M,(0,-1.7,7.2),(0,-1,0),.8,.9,False); sidegables(M,-1.9,1.9,-1.7,1.7,8.0,10.3,False); sideroof(M,-1.9,1.9,-1.7,1.7,8.0,10.3,.36,.34)
    door(M,(0,-b-.24,.02),(0,-1,0),2.1,3.0); 
    for s_ in (-1,1): banner(M,(s_*1.75,-b-.18,5.6),(0,-1,0),.85,2.6); lantern(M,(s_*1.35,-b-.26,2.9),(0,-1,0),.36); lancet(M,(s_*(a+.2),0,4.6),(s_,0,0),.6,1.5)
    lancet(M,(0,-b-.2,4.75),(0,-1,0),.7,1.6)
def mine(M,W,D):
    """a way into the rock: a mound of it, a timbered mouth under a scrap of roof, rails, and a tub of ore"""
    r=M.r; nx,ny=(9,8) if LITE else (15,13); J=[[(r.uniform(-.16,.16),r.uniform(-.16,.16),r.uniform(-.28,.28)) for _ in range(ny+1)] for _ in range(nx+1)]; yf=-.75
    def at(i,j):
        u,v=-1+2*i/nx,-1+2*j/ny; x,y=u*W/2,v*D/2+.25; q=(abs(u)**2.6+abs(v)**2.6)**(1/2.6); h=3.9*max(0,1-q**2.4)**.62*(1+.16*math.sin(x*1.7+1)+.12*math.sin(y*2.3)); j_=J[i][j] if 0<i<nx and 0<j<ny else (0,0,0); z=max(0,h+j_[2]*min(1,h)); 
        if y<yf and abs(x)<1.25: z=0
        return Vector((x+j_[0],y+j_[1],round(z/.42)*.42*.55+z*.45 if z>.2 else -.12)) # (in ledges, as rock breaks)
    for i in range(nx):
        for j in range(ny):
            P=[at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1)]
            if max(p.z for p in P)<.03: continue
            for t in ([P[0],P[1],P[2]],[P[0],P[2],P[3]]):
                n=(t[1]-t[0]).cross(t[2]-t[0]).normalized(); g=sum(p.z for p in t)/3; k=r.uniform(.62,.80)+.16*max(0,n.z); moss=n.z>.72 and r.random()<.5; M.face('stone',t,[(p.x*.55+p.z*.2,p.y*.4+p.z*.55) for p in t],(k*.62,k*.86,k*.46) if moss else (k,k*.98,k*.95))
    y=-1.55; w=1.0; h=2.35
    M.face('glass' if 0 else 'iron',[(-w-.1,yf-.42,0),(w+.1,yf-.42,0),(w+.1,yf-.42,h),(-w-.1,yf-.42,h)],[(0,0)]*4,(.12,.1,.12))
    for s_ in (-1,1):
        M.face('timber',[(s_*w,y,0),(s_*w,yf+.1,0),(s_*w,yf+.1,h),(s_*w,y,h)][::(1 if s_<0 else -1)],[(0,0),(.5,0),(.5,1),(0,1)],(.55,.5,.5)); stones(M,(s_*(w+.62) if s_<0 else w+.1,y+.12,0),(-(w+.1) if s_<0 else w+.62,y+.12,0),0,1.9,(0,-1,0),.5,5,(.3,.6))
        for yy in (y,y+.55): beam(M,(s_*(w+.12),yy,0),(s_*(w-.02),yy,h),.26,.26,(0,-1,0))
        beam(M,(s_*(w-.05),y-.02,h-.62),(s_*(w-.60),y-.02,h-.02),.15,.14,(0,-1,0))
    for yy in (y,y+.55): beam(M,(-w-.45,yy,h+.08),(w+.45,yy,h+.08),.28,.28,(0,-1,0))
    M.face('timber',[(-w,y,h),(w,y,h),(w,yf+.1,h),(-w,yf+.1,h)],[(0,0),(1,0),(1,.5),(0,.5)],(.4,.36,.36)); sideroof(M,-w-.15,w+.15,y+.1,yf+.35,h+.52,h+1.35,.42,.3,.1); lantern(M,(w+.28,y-.06,h-.1),(0,-1,0),.34); lantern(M,(-w-.28,y-.06,h-.1),(0,-1,0),.34)
    for s_ in (-1,1): beam(M,(s_*.36,-D/2-.1,.09),(s_*.36,yf,.09),.07,.09,(0,0,1),'iron')
    for i in range(6): box(M,'timber',(r.uniform(-.03,.03),-D/2+.05+i*.36,.03),(1.15,.17,.08),rz(r.uniform(-.05,.05)),.015,.15)
    c=Vector((0,-D/2+.45,.30)) # the tub
    for s_ in (-1,1):
        box(M,'timber',c+Vector((s_*.36,0,.34)),(.07,.95,.55),Matrix.Rotation(s_*.12,3,'Y'),.02,.1,1); box(M,'timber',c+Vector((0,s_*.46,.34)),(.72,.07,.55),None,.02,.1,0); box(M,'iron',c+Vector((s_*.41,0,.56)),(.05,1.02,.06),None,.01); box(M,'iron',c+Vector((0,s_*.51,.56)),(.86,.05,.06),None,.01)
        for t in (-.28,.28):
            for i in range(8): a0,a1=i/8*T,(i+1)/8*T; M.face('iron',[tuple(c+Vector((s_*.46,t,-.06))),tuple(c+Vector((s_*.46,t+math.cos(a0)*.15,-.06+math.sin(a0)*.15))),tuple(c+Vector((s_*.46,t+math.cos(a1)*.15,-.06+math.sin(a1)*.15)))][::s_],[(0,0)]*3,(2.2,2.2,2.3))
    box(M,'timber',c+Vector((0,0,.08)),(.7,.9,.07),None,.01)
    for i in range(15): blob(M,'stone',c+Vector((r.uniform(-.26,.26),r.uniform(-.36,.36),.55+r.random()*.14)),r.uniform(.10,.17),(.75,.75,.8) if i%3 else (1.35,1.0,.5))
    barrel(M,1.85,-D/2+.35,.8,.3); crate(M,-1.75,-D/2+.35,.6,.3)
    for i in range(7): blob(M,'stone',(r.uniform(-2.4,-1.5) if i%2 else r.uniform(1.4,2.4),r.uniform(-2.0,-1.3),.1),r.uniform(.12,.22),(.8,.8,.8))
W0,D0=5.5,4.7
SPEC={k:dict(W=w,D=d,f=globals()[k],top=t,sag=s_) for k,w,d,t,s_ in (('home_a',W0,D0,5.9,.14),('home_b',W0,D0,5.75,.12),('tavern',W0,D0,7.6,.13),('blacksmith',W0,D0,5.2,.10),('church',W0,D0,9.4,0),('windmill',W0,D0,7.3,0),('market',W0,D0,4.2,.05),('well',3.1,2.6,3.35,.04),
  ('tower_a',W0,D0,9,.05),('tower_b',W0,D0,11,0),('barracks',W0,D0,6.9,.1),('archeryrange',W0,D0,5.1,.1),('lumbermill',W0,D0,5.3,.1),('watermill',W0,D0,6.1,.1),('mine',W0,D0,5,0),('wall_straight',4.2,.9,3.6,0),('wall_tower',4.4,4.4,8,0),('castle',9.5,8.7,11,0))}
def build(id,seed=3):
    S=SPEC[id]; M=Mesh(seed); S['f'](M,S['W'],S['D']); deform(M,S['sag'],S['top'],S['D']); return M
def tomesh(M,id):
    me=bpy.data.meshes.new(id); me.from_pydata(M.v,[],M.f); mats=sorted(set(M.m)); 
    for m in mats: me.materials.append(bpy.data.materials.get(m) or bpy.data.materials.new(m))
    me.polygons.foreach_set('material_index',[mats.index(m) for m in M.m]); u=me.uv_layers.new(name='UVMap'); u.data.foreach_set('uv',[c for q in M.uv for c in q]); 
    a=me.color_attributes.new('Paint','FLOAT_COLOR','CORNER'); a.data.foreach_set('color',[c for q in M.col for c in (*q,1.0)]); me.update(); o=bpy.data.objects.new(id,me); bpy.context.scene.collection.objects.link(o); return o
def bake_ao(o,samples=24,dist=1.3):
    S=bpy.context.scene; S.render.engine='CYCLES'; S.cycles.device='CPU'; S.cycles.samples=samples; W=bpy.data.worlds.new('w'); S.world=W; W.light_settings.distance=dist
    a=o.data.color_attributes.new('AO','FLOAT_COLOR','CORNER'); o.data.color_attributes.active_color=a; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
    bpy.ops.mesh.primitive_plane_add(size=30,location=(0,0,-.005)); g=bpy.context.object; g.select_set(False); o.select_set(True); bpy.context.view_layer.objects.active=o
    for i,m in enumerate(o.data.materials): m.use_nodes=True; m.node_tree.nodes['Principled BSDF'].inputs[0].default_value=(.2+.08*i,.5,.5,1) # (told apart, or packing makes them one)
    bpy.ops.object.bake(type='AO',target='VERTEX_COLORS'); bpy.data.objects.remove(g)
    n=len(o.data.loops); A=np.zeros(n*4,np.float32); a.data.foreach_get('color',A); P=np.zeros(n*4,np.float32); p=o.data.color_attributes['Paint']; p.data.foreach_get('color',P); A=A.reshape(-1,4); P=P.reshape(-1,4)
    ao=np.clip(A[:,:1],0,1)**.8; cool=np.array([[.80,.84,1.0]]); sh=ao+(1-ao)*.42*cool; P[:,:3]*=sh; P[:,:3]=np.clip(P[:,:3]*LIFT,0,1); p.data.foreach_set('color',P.ravel()); o.data.color_attributes.remove(o.data.color_attributes['AO']); o.data.color_attributes.active_color=o.data.color_attributes['Paint']
PAINT={'plaster':'plaster','timber':'timber','stone':'stone','roof':'roof_red','cloth':'timber'}
FLAT={'glass':(1,.72,.32),'iron':(.09,.085,.1),'leaf':(1,1,1)}
def shader(tex,roof='roof_red',cloth=(.33,.5,.52)):
    for m in bpy.data.materials:
        m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; b=n.get('Principled BSDF'); b.inputs['Roughness'].default_value=.9; k=m.name; vc=n.new('ShaderNodeVertexColor'); vc.layer_name='Paint'; up=n.new('ShaderNodeMix'); up.data_type='RGBA'; up.blend_type='MULTIPLY'; up.inputs[0].default_value=1; up.inputs[7].default_value=(1/LIFT,)*3+(1,); l.new(vc.outputs[0],up.inputs[6]); mx=n.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=1; mx.clamp_result=False; l.new(up.outputs[2],mx.inputs[7])
        if k in PAINT:
            t=n.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(f'{tex}/{roof if k=="roof" else PAINT[k]}.png'); 
            if k=='cloth':
                h=n.new('ShaderNodeMix'); h.data_type='RGBA'; h.blend_type='MULTIPLY'; h.inputs[0].default_value=1; h.inputs[7].default_value=(cloth[0]*4,cloth[1]*4,cloth[2]*4,1); l.new(t.outputs[0],h.inputs[6]); l.new(h.outputs[2],mx.inputs[6])
            else: l.new(t.outputs[0],mx.inputs[6])
        else: mx.inputs[6].default_value=(*FLAT.get(k,(1,1,1)),1)
        l.new(mx.outputs[2],b.inputs['Base Color'])
        if k=='glass': b.inputs['Emission Color'].default_value=(1,.62,.22,1); b.inputs['Emission Strength'].default_value=1.6
def shot(o,path,tex,res=760,eye=(6.2,-10.5,9.5),to=(0,0,2.9)):
    S=bpy.context.scene; shader(tex); g=bpy.data.meshes.new('g'); g.from_pydata([(-30,-30,0),(30,-30,0),(30,30,0),(-30,30,0)],[],[(0,1,2,3)]); go=bpy.data.objects.new('g',g); S.collection.objects.link(go); gm=bpy.data.materials.new('gm'); gm.use_nodes=True; gm.node_tree.nodes['Principled BSDF'].inputs[0].default_value=(.13,.2,.06,1); g.materials.append(gm)
    W=S.world or bpy.data.worlds.new('w'); S.world=W; W.use_nodes=True; W.node_tree.nodes['Background'].inputs[0].default_value=(.55,.66,.85,1); W.node_tree.nodes['Background'].inputs[1].default_value=.7
    L=bpy.data.lights.new('s','SUN'); L.energy=3.6; L.angle=.03; L.color=(1,.93,.82); lo=bpy.data.objects.new('s',L); S.collection.objects.link(lo); lo.rotation_euler=(.75,.25,-.6)
    c=bpy.data.cameras.new('c'); c.lens=46; co=bpy.data.objects.new('c',c); S.collection.objects.link(co); co.location=eye; co.rotation_euler=(Vector(to)-Vector(eye)).to_track_quat('-Z','Y').to_euler(); S.camera=co
    S.render.engine='CYCLES'; S.cycles.samples=24; S.cycles.use_denoising=True; S.render.resolution_x=res; S.render.resolution_y=res; S.view_settings.view_transform='Khronos PBR Neutral'; S.render.filepath=path; bpy.ops.render.render(write_still=True)
if __name__=='__main__':
    ids=list(SPEC) if sys.argv[1]=='all' else sys.argv[1].split(','); out=sys.argv[2]; os.makedirs(out,exist_ok=True)
    for id in ids:
        bpy.ops.wm.read_factory_settings(use_empty=True); M=build(id); o=tomesh(M,id); bake_ao(o); tris=sum(len(f)-2 for f in M.f); xs=[v[0] for v in M.v]; ys=[v[1] for v in M.v]; zs=[v[2] for v in M.v]; print(id,'tris',tris,'size',round(max(xs)-min(xs),2),round(max(ys)-min(ys),2),round(max(zs),2))
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.export_scene.gltf(filepath=f'{out}/{id}.glb',export_format='GLB',use_selection=True,export_yup=True,export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_texcoords=True,export_normals=True,export_materials='EXPORT')
        if '--shot' in sys.argv: shot(o,f'{out}/{id}.png','/tmp/work/houses/tex',760,*(((11,-18.5,15.5),(0,0,4.6)) if id=='castle' else ((7.4,-12.5,10.5),(0,0,4.0)) if id.startswith('tower') or id=='wall_tower' else ((6.2,-10.5,9.5),(0,0,2.9))))
