# (tools/models/plaza.py) The towns' squares, painted: every stone laid by itself, worn where people walk, moss in the joints, the rim broken into the grass.
#   python3 plaza.py <outdir> [id ...]     writes <id>.webp (1024 x 1024, with alpha at the rim)
import numpy as np, cv2, sys, os, math, colorsys
N=1024; C=N/2
def hsl(h,s,l): r,g,b=colorsys.hls_to_rgb((h%360)/360,l/100,s/100); return np.array([r,g,b])*255
def noise(n,oct=4,seed=0,k0=3):
    r=np.random.default_rng(seed); a=np.zeros((n,n),np.float32)
    for o in range(oct): k=k0*2**o; a+=cv2.resize(r.random((k+3,k+3)).astype(np.float32),(n,n),interpolation=cv2.INTER_CUBIC)/2**o
    return (a-a.min())/(a.max()-a.min())
def soft(poly,r,wob,cut=.16):
    """a stone's outline: corners knocked off, sides never quite straight"""
    P=np.array(poly,float); out=[]; n=len(P)
    for i in range(n):
        a,b,c=P[i-1],P[i],P[(i+1)%n]; u=(a-b)*cut*r.uniform(.5,1.3); v=(c-b)*cut*r.uniform(.5,1.3); lim=9
        u*=min(1,lim/max(1e-6,np.hypot(*u))); v*=min(1,lim/max(1e-6,np.hypot(*v)))
        for t in (0,.5,1): out.append(b+u*(1-t)**2+v*t**2)
        d=c-b; L=np.hypot(*d); m=int(L/26)
        for j in range(1,m): q=b+v+(d-v)*(j/m)*.94; out.append(q+np.array([-d[1],d[0]])/max(L,1e-6)*r.normal()*wob)
    return np.array(out)
class Paint:
    def __init__(s,P,seed):
        s.P=P; s.r=np.random.default_rng(seed); h0,h1,l0,l1=P['stone']; s0,s1=P.get('sat',(30,44)); s.h=(h0,h1); s.l=(l0,l1); s.s=(s0,s1)
        g=noise(N,5,seed+1,6)[...,None]; j=hsl((h0+h1)/2,s0*.8,max(7,l0*.50)); s.img=(j*(.75+.5*g)).astype(np.float32); s.a=np.zeros((N,N),np.float32); s.wear=noise(N,3,seed+2,2); s.moss=noise(N,4,seed+3,4); s.n=0
    def col(s,k=0): r=s.r; return hsl(r.uniform(*s.h)+r.normal()*3,r.uniform(*s.s),r.uniform(*s.l)+k)
    def stone(s,poly,col=None,inset=2.6,wob=.7,alpha=1):
        r=s.r; P=np.array(poly,float); c=P.mean(0); d=P-c; L=np.hypot(d[:,0],d[:,1])[:,None]; P=c+d*np.maximum(.2,1-inset/np.maximum(L,1)*1.25); Q=soft(P,r,wob)+r.normal(size=2)*.6
        x0,y0=np.floor(Q.min(0)).astype(int)-4; x1,y1=np.ceil(Q.max(0)).astype(int)+4; x0,y0=max(0,x0),max(0,y0); x1,y1=min(N,x1),min(N,y1)
        if x1-x0<4 or y1-y0<4: return
        h,w=y1-y0,x1-x0; q=np.int32((Q-[x0,y0])*16); m=np.zeros((h,w),np.float32); cv2.fillPoly(m,[q],1.0,cv2.LINE_AA,4); m=cv2.GaussianBlur(m,(0,0),.6)
        col=s.col() if col is None else np.array(col,float); wr=s.wear[y0:y1,x0:x1]; T=np.ones((h,w,3),np.float32)*col*(.86+.22*r.random()) 
        T*=(.90+.20*wr)[...,None]
        ang=r.uniform(0,math.pi); k=int(6+w*h/170)
        for _ in range(k): # brush strokes, most of them one way
            x,y=r.random()*w,r.random()*h; l=r.uniform(8,26); t=ang+r.normal()*.35; dx,dy=math.cos(t)*l/2,math.sin(t)*l/2; f=np.zeros((h,w),np.float32); cv2.line(f,(int((x-dx)*8),int((y-dy)*8)),(int((x+dx)*8),int((y+dy)*8)),1.0,int(r.integers(2,7)),cv2.LINE_AA,3); f=cv2.GaussianBlur(f,(0,0),.8)*r.uniform(.12,.36); cc=col*r.uniform(.74,1.28)+r.normal(size=3)*4; T=T*(1-f[...,None])+cc*f[...,None]
        D=cv2.distanceTransform((m>.5).astype(np.uint8),cv2.DIST_L2,5); gx=cv2.Sobel(D,cv2.CV_32F,1,0,ksize=5)/16; gy=cv2.Sobel(D,cv2.CV_32F,0,1,ksize=5)/16
        rim=np.clip(1-D/5.5,0,1); lit=np.clip((gx*.55+gy*.85),-1.4,1.4)*rim # light from the top left
        T*=(1+.42*lit)[...,None]; T*=(1-.20*np.clip(1-D/9,0,1))[...,None]
        if r.random()<.17 and min(h,w)>26: # a crack
            pt=np.array([r.random()*w,r.random()*h]); t=r.uniform(0,T_); pts=[pt.copy()]
            for _ in range(7): t+=r.normal()*.6; pt=pt+np.array([math.cos(t),math.sin(t)])*r.uniform(4,9); pts.append(pt.copy())
            f=np.zeros((h,w),np.float32); cv2.polylines(f,[np.int32(np.array(pts)*8)],False,1.0,1,cv2.LINE_AA,3); T*=(1-.55*f)[...,None]
        for _ in range(int(r.integers(0,4))): cv2.circle(T,(int(r.random()*w),int(r.random()*h)),int(r.integers(1,3)),tuple(float(v)*.62 for v in col),-1,cv2.LINE_AA)
        K=(m*alpha)[...,None]; sub=s.img[y0:y1,x0:x1]; sub[:]=sub*(1-K)+T*K; A=s.a[y0:y1,x0:x1]; A[:]=np.maximum(A,cv2.dilate(m,np.ones((5,5)))*alpha); s.n+=1
    def finish(s,shape):
        yy,xx=np.mgrid[0:N,0:N].astype(np.float32); d=np.hypot(xx-C,yy-C)/C; lum=s.img.mean(2); joint=np.clip((lum.mean()*.62-lum)/18,0,1)
        far=np.clip((d-.35)/.55,0,1) if shape!='square' else np.clip((np.maximum(abs(xx-C),abs(yy-C))/C-.4)/.5,0,1)
        mk=np.clip((s.moss*1.25+far*.55-.86)*3,0,1); mj=cv2.GaussianBlur(joint*mk,(0,0),1.5); g=np.array(s.P.get('moss',(74,92,44)),np.float32); s.img=s.img*(1-mj[...,None]*.9)+g*(.7+.6*noise(N,3,9,40))[...,None]*mj[...,None]*.9
        f=np.clip(s.wear*1.5-.55,0,1)*(1-far); s.img=s.img*(1+.10*f[...,None]) # paler where they walk
        return np.dstack([np.clip(s.img,0,255),np.clip(cv2.GaussianBlur(s.a,(0,0),.9),0,1)*255]).astype(np.uint8)
T_=2*math.pi
def lost(p,d,edge=.93):
    """near the rim, a stone may be gone"""
    return d>edge and p.r.random()<(d-edge)/(1.02-edge)*.62
def ring(p,r0,r1,w,cols=None,rad=0,lose=False,step=None):
    r=p.r; n=max(6,int(round(T_*(r0+r1)/2/w))); off=r.random()*T_; e=np.cumsum(r.uniform(.72,1.28,n)); e=np.concatenate([[0],e/e[-1]])*T_+off
    for i in range(n):
        a0,a1=e[i],e[i+1]; k=max(2,int((a1-a0)*r1/22)+1); jr=r.normal(size=2)*1.2
        P=[(C+math.cos(a)*(r1+jr[0]),C+math.sin(a)*(r1+jr[0])) for a in np.linspace(a0,a1,k)]+[(C+math.cos(a)*(r0+jr[1]),C+math.sin(a)*(r0+jr[1])) for a in np.linspace(a1,a0,k)]
        if lose and lost(p,(r0+r1)/2/C): continue
        p.stone(P,cols(i) if cols else None)
def flags(p,x0,y0,x1,y1,u,skip=None,rot=0,big=.34):
    """flags of several sizes on one grid: 1x1, 2x1, 1x2, 2x2, fitted as a mason would"""
    r=p.r; nx=int(round((x1-x0)/u)); ny=int(round((y1-y0)/u)); used=np.zeros((ny,nx),bool); ux=(x1-x0)/nx; uy=(y1-y0)/ny; jx=r.normal(size=(ny+1,nx+1))*u*.05; jy=r.normal(size=(ny+1,nx+1))*u*.05; ca,sa=math.cos(rot),math.sin(rot)
    def at(i,j): x,y=x0+i*ux+(jx[j,i] if 0<i<nx else 0),y0+j*uy+(jy[j,i] if 0<j<ny else 0); X,Y=x-C,y-C; return (C+X*ca-Y*sa,C+X*sa+Y*ca)
    for j in range(ny):
        for i in range(nx):
            if used[j,i]: continue
            q=r.random(); w,h=(2,2) if q<big*.55 else (2,1) if q<big*1.3 else (1,2) if q<big*1.9 else (3,2) if q<big*2.05 else (1,1)
            while w>1 and (i+w>nx or used[j:j+h,i:i+w].any()): w-=1
            while h>1 and (j+h>ny or used[j:j+h,i:i+w].any()): h-=1
            used[j:j+h,i:i+w]=True; P=[at(i,j)]+([at(i+w,j)])+[at(i+w,j+h)]+[at(i,j+h)]; c=np.mean(P,0)
            if skip and skip(c): continue
            p.stone(P)
def wedge(p,cx,cy,a,r0,r1,w0,col,parts=3,tip=False):
    """a ray, in parts"""
    X=np.array([math.cos(a),math.sin(a)]); Y=np.array([-X[1],X[0]]); o=np.array([cx,cy])
    for i in range(parts):
        t0,t1=i/parts,(i+1)/parts; q0,q1=r0+(r1-r0)*t0,r0+(r1-r0)*t1; h0,h1=w0*(1-t0),w0*(1-t1); P=[o+X*q0-Y*h0,o+X*q1-Y*h1]+([o+X*q1+Y*h1] if h1>.5 else [])+[o+X*q0+Y*h0]; p.stone(P,np.array(col)*p.r.uniform(.88,1.12),1.8)
def polyr(k,r,rot=math.pi/8): return [(C+math.cos(rot+i*T_/k)*r,C+math.sin(rot+i*T_/k)*r) for i in range(k)]
GOLD=(214,164,78); PALE=(226,204,156); TERRA=(158,84,56)
def make(id,P):
    p=Paint(P,sum(map(ord,id))*7+3); r=p.r; sh=P.get('shape','round'); inl=P.get('inlay','ring'); hole=P.get('hole',.0)*C; cp=P.get('compass',(GOLD,PALE)); 
    R=C-10
    if sh=='round':
        rad=[hole or 34]; 
        while rad[-1]<R-52: rad.append(rad[-1]+r.uniform(40,58))
        rad[-1]=R
        if not hole: p.stone(polyr(9,34,0))
        for i in range(len(rad)-1): ring(p,rad[i],rad[i+1],r.uniform(52,70),lose=i==len(rad)-2)
    elif sh=='octagon':
        inr=R*math.cos(math.pi/8); inside=lambda c,m=0: all((c[0]-C)*math.cos(k*T_/8)+(c[1]-C)*math.sin(k*T_/8)<inr-m for k in range(8)); flags(p,16,16,N-16,N-16,46,lambda c: not inside(c,18) or math.hypot(c[0]-C,c[1]-C)<hole)
        V0,V1=polyr(8,R-44),polyr(8,R)
        for k in range(8):
            a0,a1,b0,b1=map(np.array,(V0[k],V0[(k+1)%8],V1[k],V1[(k+1)%8])); n=6
            for i in range(n):
                if r.random()<.05: continue
                t0,t1=i/n,(i+1)/n; p.stone([a0+(a1-a0)*t0,a0+(a1-a0)*t1,b0+(b1-b0)*t1,b0+(b1-b0)*t0],P.get('edge') and np.array(P['edge'])*r.uniform(.85,1.15))
    else:
        m=54; flags(p,m,m,N-m,N-m,48,lambda c: math.hypot(c[0]-C,c[1]-C)<hole)
        for s_ in range(4): # a kerb of long stones
            x=10; 
            while x<N-10:
                w=r.uniform(62,104); x1=min(N-10,x+w); x1=N-10 if N-10-x1<34 else x1
                if s_%2==0 or (x>m-20 and x1<N-m+20) or True:
                    lo,hi=(10,m); a,b=(x,x1)
                    if s_>1: a,b=max(a,m),min(b,N-m)
                    if b-a>16 and r.random()>.05: Q={0:[(a,lo),(b,lo),(b,hi),(a,hi)],1:[(a,N-hi),(b,N-hi),(b,N-lo),(a,N-lo)],2:[(lo,a),(hi,a),(hi,b),(lo,b)],3:[(N-hi,a),(N-lo,a),(N-lo,b),(N-hi,b)]}[s_]; p.stone(Q,P.get('edge') and np.array(P['edge'])*r.uniform(.82,1.15))
                x=x1
    if P.get('sun'):
        for a in range(8): pass
        cv2.circle(p.img,(int(C),int(C)),212,tuple(float(v)*.62 for v in p.img.mean((0,1))),-1,cv2.LINE_AA); ring(p,176,212,58,lambda i:TERRA if i%2 else PALE)
        for q in range(2): ring(p,(78,126)[q],(126,176)[q],(44,50)[q])
        for k in range(16): wedge(p,C,C,k*T_/16,74,(172 if k%2 else 300),(17 if k%2 else 25),(206,128,58) if k%2 else (232,184,88),2 if k%2 else 4)
        ring(p,34,74,34,lambda i:(236,190,96)); p.stone(polyr(8,34,0),(246,208,122))
    elif inl=='compass':
        q=P.get('r',150); cv2.circle(p.img,(int(C),int(C)),q,tuple(float(v)*.6 for v in p.img.mean((0,1))),-1,cv2.LINE_AA); ring(p,q-30,q,46,lambda i:np.array(cp[1])*(.8 if i%2 else 1)); ring(p,34,q-30,50)
        for k in range(8): wedge(p,C,C,k*T_/8+math.pi/8*0,26,(q-34)*(1 if k%2==0 else .66),(18 if k%2==0 else 13),cp[0] if k%2==0 else cp[1],3 if k%2==0 else 2)
        p.stone(polyr(8,28,0),cp[0])
    elif inl=='ring': q=P.get('r',300); cv2.circle(p.img,(int(C),int(C)),q,tuple(float(v)*.55 for v in p.img.mean((0,1))),24,cv2.LINE_AA); ring(p,q-13,q+13,40,lambda i:np.array(cp[1])*r.uniform(.75,1.0))
    return p.finish(sh)
S={ 'town':dict(stone=(24,40,40,52),sat=(7,14),inlay='compass',cp=1,compass=((176,96,64),(196,184,158)),r=170),'yard':dict(stone=(24,40,38,50),sat=(7,13)),
 'dusk_gate':dict(shape='square',stone=(212,226,34,46),sat=(6,12),compass=(GOLD,(150,156,172))),'net_yard':dict(stone=(196,212,42,56),sat=(9,16)),'physic_garden':dict(shape='octagon',stone=(70,104,42,54),sat=(8,16),moss=(84,118,52)),'roll_yard':dict(shape='square',stone=(33,42,56,66),sat=(20,30)),
 'sunmere':dict(shape='square',stone=(31,40,55,67),sat=(30,46),sun=True,edge=TERRA),'charwick':dict(stone=(16,28,30,42),sat=(9,17)),'hearthstead':dict(stone=(205,216,54,66),sat=(9,16)),'saltgate':dict(shape='square',stone=(35,44,58,70),sat=(20,32),inlay='compass',compass=((92,132,150),(232,220,196))),'lanternrest':dict(stone=(150,172,32,43),sat=(10,20)),
 'windbreak':dict(shape='square',stone=(208,222,42,54),sat=(8,14)),'lastlight':dict(shape='octagon',stone=(246,260,36,48),sat=(12,22),inlay='compass',compass=(GOLD,(196,186,222)))
 ,'brinemark':dict(stone=(190,206,26,37),sat=(9,15)),'sapwell':dict(stone=(26,38,36,50),sat=(18,28),compass=(GOLD,(214,170,110))),'bellhollow':dict(shape='octagon',stone=(150,172,24,36),sat=(7,13)),'lampshaft':dict(shape='square',stone=(18,30,26,37),sat=(9,16)),'stiltwater':dict(stone=(204,220,36,50),sat=(11,19)),'tarnish':dict(shape='square',stone=(38,47,46,58),sat=(28,42)),'mistcup':dict(shape='octagon',stone=(18,32,56,69),sat=(8,15),inlay='compass',compass=((176,70,58),(236,226,212))),'ribcamp':dict(stone=(34,44,54,66),sat=(14,24))}
if __name__=='__main__':
    out=sys.argv[1]; os.makedirs(out,exist_ok=True)
    from PIL import Image
    for id in sys.argv[2:] or S: im=make(id,S[id]); Image.fromarray(im,'RGBA').save(f'{out}/{id}.webp',quality=84,method=5)
