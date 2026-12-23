import sys,numpy as np; sys.path[:0]=['/tmp/work/graft','/home/claude/body/tools/models/kit']; from ras import raster
from PIL import Image; from scipy.ndimage import gaussian_filter
d=np.load('/tmp/work/graft/t.npz'); V=d['V'].copy(); F=d['F']; UV=d['UV']; im=d['im']
c=V[F].mean(1)
# the middle: the ridge of the nose, the lips and the chin stand furthest forward at their height
xs=[]; 
for y in np.arange(-20,120,4.):
    s=(np.abs(V[:,1]-y)<2.5)&(np.abs(V[:,0]+11)<16)&(V[:,2]>40); q=V[s]
    if len(q)>6: xs.append((y,q[q[:,2].argmax(),0],q[:,2].max()))
print([(int(a),round(b,1),round(z,1)) for a,b,z in xs]); cx=np.median([b for _,b,_ in xs]); print('middle',cx)
V[:,0]-=cx; z95=np.interp(105,[a for a,_,_ in xs],[z for *_,z in xs]); V[:,2]+=93.5-z95; ZC=8.
c=V[F].mean(1); A=np.stack([-np.degrees(np.arctan2(V[:,0],V[:,2]-ZC)),V[:,1],np.hypot(V[:,0],V[:,2]-ZC)],1); k=(A[F][:,:,0].min(1)>-6)&(A[F][:,:,0].max(1)<115)&(c[:,1]>-70)&(c[:,1]<150)
C,R,_=raster(A,F[k],UV[k],im,0,110,-60,140,4.); R[R<0]=np.nan; R=R[::-1]; C=C[::-1]   # rows: y from -60 up; columns: phi from 0
R=R[::4,::4]; ok=np.isfinite(R); print('filled',ok.mean(), 'R at eye line',R[int(86+60),[0,20,40,60]],'widest',np.nanmax(R*np.sin(np.radians(np.arange(110)))[None],1)[[30,60,90,120,146]])
np.savez('/tmp/work/graft/half.npz',R=R,C=C,ZC=ZC)
o=Image.fromarray(np.clip((np.nan_to_num(R)-20)*2.4,0,255).astype('u1')[::-1]).resize((880,1600)); w=Image.new('RGB',(1760,1600)); w.paste(Image.fromarray(C[::-1].astype('u1')).resize((880,1600)),(0,0)); w.paste(o.convert('RGB'),(880,0)); w.resize((880,800)).save('/tmp/work/graft/half.png')
