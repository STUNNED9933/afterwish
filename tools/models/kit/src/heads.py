"""each original's own head (face and hair), in the Head bone's space, metres: for a viewer test"""
import sys,json,colorsys,numpy as np,io,base64; sys.path.insert(0,'/tmp/work/graft'); from head import load
from PIL import Image; from cyl import skin
from scipy.ndimage import gaussian_filter
S={'spec_shadowdancer_p':.93,'spec_bulwark_p':.95,'mage_p':.93,'spec_grovekeeper_p':.93,'spec_windrunner_p':.98,'spec_frostbinder_p':1.0,'rogue_p':1.0,'warrior_p':1.0,'r_traveller_mage':.95,'spec_samurai_p':1.0}
DY={'spec_shadowdancer_p':8}
def dye(im,mask,hexc):
    t=np.array([int(hexc[i:i+2],16) for i in (1,3,5)])/255.; L=(im/255.@[.3,.59,.11]); m=mask>.5; mid=np.percentile(L[m],60); k=gaussian_filter(mask.astype(float),.8)[...,None]; q=np.clip((L/mid)**1.15,0,1.75)[...,None]*t; q=q+np.clip(L/mid-1.25,0,1)[...,None]*.35; return (im*(1-k)+np.clip(q,0,1)*255*k).astype('u1')
def rast(uvT,S=1024):
    from PIL import ImageDraw; M=Image.new('L',(S,S)); d=ImageDraw.Draw(M); [d.polygon([tuple(p*S) for p in t],fill=255,outline=255) for t in uvT]; return np.asarray(M)>0
out={}
for n in sys.argv[1:]:
    P,uv,T,w,H,B,im=load(n); Q=(P-H)[:,[2,1,0]]*[-1,1,1]; c=Q[T].mean(1); u=uv[T].mean(1)*1023; col=im[np.clip(u[:,1].astype(int),0,1023),np.clip(u[:,0].astype(int),0,1023)]; sk=skin(col); r=np.hypot(c[:,0],c[:,2])
    hw=(w[T]>.5).all(1); front=c[:,2]>-.03; collar=(c[:,1]<.045)&(~sk|(r>.075))&front&(np.abs(c[:,0])<.2)
    keep=(w[T]>.3).any(1)&~collar&~((c[:,1]<-.02)&~sk&(r<.09)); keep|=sk&(c[:,1]>-.12)&(c[:,1]<.06)&(r<.075)
    if n=='mage_p' or 'grove' in n: pass
    F=T[keep]; us,inv=np.unique(F,return_inverse=True); hair=rast(uv[T[hw&~sk]])&~skin(im); hsv=im.max(2); eye=np.zeros_like(hair)
    d={'pos':(Q[us]*S.get(n,.95)).round(5).ravel().tolist(),'uv':uv[us].round(5).ravel().tolist(),'idx':inv.ravel().tolist(),'maps':{}}
    fa=(c[:,1]>.075)&(c[:,1]<.27)&(c[:,2]>.04)&(np.abs(c[:,0])<.085); facearea=rast(uv[T[hw&fa&sk]]); facearea=gaussian_filter(facearea.astype(float),6)>.35; hm=hair&~(facearea)
    for k,hx in (('own',None),('auburn','#8a4326'),('black','#2b2430'),('gold','#d9a441'),('violet','#7d62c4')):
        im2=im if hx is None else dye(im,hm,hx); b=io.BytesIO(); Image.fromarray(im2).save(b,'WEBP',quality=92); d['maps'][k]='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
    json.dump(d,open(f'/tmp/work/free/over/models/h_{n}.json','w')); print(n,keep.sum(),hm.mean().round(3))
