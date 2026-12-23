"""half.npz -> tools/models/kit/faces.npz : her radius around the head's axis, holes filled towards our own skull"""
import numpy as np,sys
from scipy.ndimage import gaussian_filter
d=np.load('/tmp/work/graft/half.npz'); R=d['R'].astype(float); ZC=float(d['ZC']); ph=np.arange(R.shape[1]); y=np.arange(R.shape[0])-60.
# our skull where hers is under a hood: an ellipse of the shared head's own widths (hair is cut to it)
yy=[-60,-30,0,30,60,86,105,128,140]; W=np.interp(y,yy,[40,46,56,66,73,75.5,77,75.5,72]); ZF=np.interp(y,yy,[60,70,80,88,92,93,94,92,88]); p=np.radians(ph)[None]
fb=1/np.sqrt((np.sin(p)/W[:,None])**2+(np.cos(p)/(ZF[:,None]-ZC))**2)
ok=np.isfinite(R)&(R>12); Y,P=np.meshgrid(y,ph,indexing='ij'); ok&=~((Y>112)|(P>62)&(Y>52)|(P>30)&(Y>99)|(P>42)&(Y>72)&(Y<100)|(P>100))   # the hood's own edge is not skin
D=np.where(ok,R-fb,0); fix=ok|(Y>122)|((P>86)&(Y>62)); D[~ok]=0
for _ in range(6000):
    a=np.pad(D,1,mode='edge'); n=(a[2:,1:-1]+a[:-2,1:-1]+a[1:-1,2:]+a[1:-1,:-2])/4; D=np.where(fix,D,n)
S=fb+D; S=np.where(ok,S,gaussian_filter(S,1.5)); S=gaussian_filter(np.concatenate([S[:,:0:-1],S],1),(.9,1.2))[:,len(ph)-1:]
# where the jaw ends, at each turn round the head
J=[]
for i in range(len(ph)):
    r=S[:,i]; top=np.interp(25,y,r); g=np.flatnonzero((y<25)&(r<.86*top)); J.append(y[g.max()] if len(g) else -24)
J=gaussian_filter(np.minimum.accumulate(np.array(J)[::-1])[::-1] if 0 else np.array(J,float),3); print('jaw',J[::10].round(1)); print('R',S[::20,::15].round(0))
np.savez_compressed('/home/claude/body/tools/models/kit/faces.npz',f=S.astype('f4'),fj=J.astype('f4'),fz=ZC)
