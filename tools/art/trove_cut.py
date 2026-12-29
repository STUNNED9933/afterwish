# (2.102.0) Cuts the painted finds out of their black ground: python3 tools/art/trove_cut.py (from the repository; S is where the paintings are)
import glob,os
import numpy as np
from PIL import Image,ImageFilter,ImageDraw
from scipy.ndimage import label,binary_fill_holes,gaussian_filter,binary_opening
S='/mnt/user-data/uploads/output/afterwish/kits4/'; O='assets/icons/trove/'; T=[]
for f in sorted(glob.glob(S+'*_00001_.png')):
    n=os.path.basename(f)[:-11]; im=Image.open(f).convert('RGB')
    if n=='last_bell':
        w=im.width; c=round(w*.05); im.crop((c,c,w-c,w-c)).resize((280,280),Image.LANCZOS).save('assets/icons/last_bell.webp',quality=86,method=6); continue
    a=np.asarray(im).astype(float)/255; l=a.max(2); bg=np.median(np.r_[l[:20].ravel(),l[-20:].ravel(),l[:,:20].ravel(),l[:,-20:].ravel()]); m=gaussian_filter(l,1.5)>bg+.09; m=binary_opening(m,iterations=2); L,k=label(m); 
    sz=np.bincount(L.ravel()); sz[0]=0; keep=np.isin(L,[i for i in range(1,k+1) if sz[i]>sz.max()*.12]); solid=binary_fill_holes(keep); al=np.clip(gaussian_filter(solid.astype(float),1.6)*1.5-.25,0,1); glow=np.clip((l-bg-.03)*2.2,0,1); al=np.maximum(al,glow*.0+0)
    ys,xs=np.where(solid); x0,x1,y0,y1=xs.min(),xs.max(),ys.min(),ys.max(); r=max(x1-x0,y1-y0)*.56; cx,cy=(x0+x1)/2,(y0+y1)/2
    A=np.clip(a**.86*1.06,0,1); out=Image.fromarray(np.uint8(np.dstack([A,al])*255),'RGBA').crop((int(cx-r),int(cy-r),int(cx+r),int(cy+r))).resize((160,160),Image.LANCZOS); out.save(O+n+'.webp',quality=88,method=6); T.append((n,out))
sh=Image.new('RGB',(9*150,3*150),(34,40,58))
for i,(n,t) in enumerate(T): t2=t.resize((144,144)); sh.paste(t2,((i%9)*150,(i//9)*150),t2)
b=Image.open('assets/icons/last_bell.webp').resize((144,144)); sh.paste(b,(8*150,2*150)); sh.save('/tmp/shots/trove2.jpg',quality=90); print(len(T))
