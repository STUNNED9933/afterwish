import sys,numpy as np; sys.path.insert(0,'/tmp/work/graft'); from ras import get,raster
from cyl import skin
from PIL import Image
from scipy.ndimage import gaussian_filter, distance_transform_edt, median_filter
S=.86; YE=184.; EY=86.; ZC=0.   # its size here, its eye line, ours
V,F,UV,im=get('keep_mage_f',2); V=V*S; V[:,1]+=EY-YE*S
print('chin..', V[:,1].min())
c=V[F].mean(1); uv=UV.mean(1)*1023; col=im[np.clip(uv[:,1].astype(int),0,1023),np.clip(uv[:,0].astype(int),0,1023)]
front=(np.abs(c[:,0])<58)&(c[:,1]>62)&(c[:,1]<106)&(c[:,2]>25); keep=skin(col)|front
z0=np.median(c[keep&(np.abs(c[:,0])>60)][:,2]) if (keep&(np.abs(c[:,0])>60)).any() else 0; print('axis',z0)
np.savez('/tmp/work/graft/t.npz',V=V,F=F[keep],UV=UV[keep],im=im)
ph=np.degrees(np.arctan2(c[:,0],c[:,2])); k=keep&(np.abs(ph)<112); G=F[k]; U=UV[k]
A=np.stack([np.degrees(np.arctan2(V[:,0],V[:,2])),V[:,1],np.hypot(V[:,0],V[:,2])],1); bad=(A[G][:,:,0].max(1)-A[G][:,:,0].min(1))>60
C,R,_=raster(A,G[~bad],U[~bad],im,-110,110,-60,140,4.); R[R<0]=np.nan
np.savez('/tmp/work/graft/cyl.npz',R=R,C=C)
m=np.nan_to_num((R-40)/70); o=Image.new('RGB',(R.shape[1],R.shape[0]*2)); o.paste(Image.fromarray(C.astype('u1')),(0,0)); o.paste(Image.fromarray((np.clip(m,0,1)*255).astype('u1')).convert('RGB'),(0,R.shape[0])); o.save('/tmp/work/graft/unwrap.png')
