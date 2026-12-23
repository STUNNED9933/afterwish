import numpy as np; from scipy.ndimage import gaussian_filter
from PIL import Image
d=np.load('/tmp/work/graft/pm.npz'); C=(d['C'].astype(float)/255)**2.2; ok=d['ok'].astype(float)   # rows y -60.. (8/mm), cols phi -110..110 (8/deg)
Lh=C[:,:880][:,::-1]; Rh=C[:,880:]; lo=ok[:,:880][:,::-1]; ro=ok[:,880:]
ref=lambda H,o:np.median(H[(np.arange(1600)[:,None]>880)&(np.arange(1600)[:,None]<1100)&(np.arange(880)[None]>80)&(np.arange(880)[None]<200)&(o>0)],0)
a=Lh/ref(Lh,lo); b=Rh/ref(Rh,ro); wl=lo*1.; wr=ro*.55; H=(a*wl[...,None]+b*wr[...,None]); w=wl+wr
P,Y=np.meshgrid(np.arange(880)/8.,np.arange(1600)/8.-60)
bad=((Y>97)&(Y<110)&(P>6)&(P<44))|((P>14)&(P<50)&(Y>70)&(Y<97))|(Y>112)|((P>38)&(Y>88))|((Y<16)&(P<24)&(Y>2))|(Y<-20)|((P>30)&(Y<4))          # brows, eyes, hood, lips: painted sharp by us
H[bad]=0; w=np.where(bad,0,w)
def fill(H,w,s=9):
    out=gaussian_filter(H,(s,s,0)); ww=gaussian_filter(w,s); o=out/np.maximum(ww,1e-6)[...,None]; g=np.clip(ww*3,0,1)[...,None]
    for s2 in (24,60,150): q=gaussian_filter(H,(s2,s2,0))/np.maximum(gaussian_filter(w,s2),1e-9)[...,None]; o=np.where(ww[...,None]>.02,o,q); ww=np.where(ww>.02,ww,gaussian_filter(w,s2))
    return gaussian_filter(o,(5,5,0))
T=np.clip(fill(H,w)[::8,::8],.3,1.35); print(T.shape,T[[40,80,100,140]][:,[0,20,50,80]].round(2))
f=dict(np.load('/home/claude/body/tools/models/kit/faces.npz')); f['ft']=T.astype('f4'); np.savez_compressed('/home/claude/body/tools/models/kit/faces.npz',**f)
Image.fromarray((np.clip(T[::-1],0,1)**(1/2.2)*255).astype('u1')).resize((440,800)).save('/tmp/work/graft/tint.png')
