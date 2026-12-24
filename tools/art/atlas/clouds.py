import numpy as np
from PIL import Image
src=open('/tmp/work/atlas/lib.py').read(); i=src.index('# --- noise'); j=src.index('def lin('); exec(src[i:j])
def ball(R,seed):
    n=int(R*2.4); y,x=np.mgrid[-n:n+1,-n:n+1]/R; a=np.arctan2(y,x); k=1+.20*(fbm(np.cos(a)*1.6+seed,np.sin(a)*1.6,seed,4)-.5)*2+.10*(fbm(x*3+seed,y*3,seed+3,4)-.5)*2; r=np.hypot(x,y)/k
    A=ss(1.02,.55,r)**1.2; z=np.sqrt(np.clip(1.05-r*r,0,1)); bump=(fbm(x*2.6+seed*3,y*2.6,seed+9,5)-.5)*.5
    l=np.clip(.52+(-x*.34-y*.52)+z*.20+bump*.5,0,1); return A,l
def paint(W,H,P,seed):
    C=np.zeros((H,W,3)); Al=np.zeros((H,W)); B=[ball(R,seed+t) for t,R in enumerate((18,26,36,48,30,42))]
    lo,hi=np.array([.55,.63,.80]),np.array([1.,.99,.965]); r=np.random.default_rng(seed)
    for x,y,t,o in sorted(P,key=lambda p:p[1]):
        a,l=B[t]; n=a.shape[0]//2; x=int(x);y=int(y); x0,x1,y0,y1=max(0,x-n),min(W,x+n+1),max(0,y-n),min(H,y+n+1)
        if x0>=x1 or y0>=y1: continue
        s=(slice(y0-y+n,y1-y+n),slice(x0-x+n,x1-x+n)); aa=a[s]*o; ll=l[s][...,None]; c=lo*(1-ll)+hi*ll; T=(slice(y0,y1),slice(x0,x1)); C[T]=C[T]*(1-aa[...,None])+c*aa[...,None]; Al[T]=Al[T]*(1-aa)+aa
    C=np.where(Al[...,None]>1e-4,C/np.maximum(Al,1e-4)[...,None],1); return np.dstack([C.clip(0,1),Al.clip(0,1)])
O='/home/claude/m25/assets/art/atlas/'; r=np.random.default_rng(5); W,H=1600,992; P=[]
x=r.uniform(-20,W+20,9000); y=r.uniform(-20,H+20,9000); e=np.minimum(np.minimum(x,W-x),np.minimum(y,H-y)); lim=2+44*(fbm(x/170,y/170,4,3)-.2)+50*ss(260,30,np.minimum(np.hypot(x,y),np.minimum(np.hypot(W-x,y),np.minimum(np.hypot(x,H-y),np.hypot(W-x,H-y)))))
for a,b,c,d in zip(x,y,e,lim):
    if c<d: P.append((a,b,r.integers(0,6),.92))
A=paint(W,H,P[:1500],3); Image.fromarray((A*255).astype(np.uint8),'RGBA').save(O+'clouds.webp',quality=84,method=5)
w,h=600,400; P=[]
for i in range(210): t=r.uniform(0,6.283); q=r.uniform(0,1)**.5; P.append((w/2+np.cos(t)*q*225,h/2+np.sin(t)*q*128,r.integers(0,6),.9))
A=paint(w,h,P,8); Image.fromarray((A*255).astype(np.uint8),'RGBA').save(O+'patch.webp',quality=84,method=5)
a=Image.open('/tmp/work/atlas/world_draft.png').convert('RGBA').resize((1600,992)); a.alpha_composite(Image.open(O+'clouds.webp')); p=Image.open(O+'patch.webp').resize((330,220)); a.alpha_composite(p,(500,250)); a.convert('RGB').save('/tmp/work/atlas/c.jpg')
