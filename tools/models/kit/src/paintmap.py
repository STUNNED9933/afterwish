"""her painted face, unwrapped like the shape: both sides, centred, as a tint of her own skin -> facepaint in faces.npz"""
import sys,numpy as np; sys.path[:0]=['/tmp/work/graft']; from ras import get,raster
from PIL import Image; from scipy.ndimage import gaussian_filter
S=.86; V,F,UV,im=get('keep_mage_f',2); V=V*S; V[:,1]+=86-184*S; V[:,0]+=14.957; d=np.load('/tmp/work/graft/t.npz'); 
z=V[(np.abs(V[:,1]-105)<2.5)&(np.abs(V[:,0])<4)&(V[:,2]>40)][:,2].max(); V[:,2]+=93.5-z; ZC=8.
c=V[F].mean(1); ph=np.degrees(np.arctan2(V[:,0],V[:,2]-ZC)); A=np.stack([ph,V[:,1],np.hypot(V[:,0],V[:,2]-ZC)],1); k=(np.abs(A[F][:,:,0]).max(1)<112)&((A[F][:,:,0].max(1)-A[F][:,:,0].min(1))<40)&(c[:,1]>-70)&(c[:,1]<150)
# the skin is the innermost thing inside the hood: keep what lies near her own shape
fz=np.load('/home/claude/body/tools/models/kit/faces.npz'); R0=fz['f']; r0=R0[np.clip((c[:,1]+60).round().astype(int),0,len(R0)-1),np.clip(np.abs(np.degrees(np.arctan2(c[:,0],c[:,2]-ZC))).round().astype(int),0,109)]; k&=np.abs(np.hypot(c[:,0],c[:,2]-ZC)-r0)<3.2
im2=np.asarray(Image.fromarray(im).resize((4096,4096),Image.LANCZOS)); C,R,_=raster(A,F[k],UV[k],im2,-110,110,-60,140,8.); ok=R>0; C=C[::-1]; ok=ok[::-1]
Image.fromarray(C[::-1].astype('u1')).save('/tmp/work/graft/pm.png'); np.savez_compressed('/tmp/work/graft/pm.npz',C=C.astype('u1'),ok=ok); print(C.shape,ok.mean())
