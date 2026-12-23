"""the skin of a model's face as a radius around the head's axis: R(phi, y); mirrored, hair and collar left out"""
import numpy as np, sys; sys.path.insert(0,'/tmp/work/graft'); from ras import get
from scipy.interpolate import griddata, LinearNDInterpolator
from scipy.ndimage import gaussian_filter
from PIL import Image, ImageDraw
PH=np.radians(np.linspace(-100,100,201)); 
def skin(rgb):
    r,g,b=[rgb[...,i]/255. for i in range(3)]; m=np.maximum(np.maximum(r,g),b); return (r>g*1.03)&(g>b*.98)&(m>.42)&(r-b>.045)
def field(n,pitch=0,zc=-8.,ys=np.arange(-60,230,1.)):
    V,F,UV,im=get(n,2); a=np.radians(pitch); V=V@np.array([[1,0,0],[0,np.cos(a),np.sin(a)],[0,-np.sin(a),np.cos(a)]])
    c=V[F].mean(1); uv=UV.mean(1)*1023; col=im[np.clip(uv[:,1].astype(int),0,1023),np.clip(uv[:,0].astype(int),0,1023)]; fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); 
    ph=np.arctan2(c[:,0],c[:,2]-zc); r=np.hypot(c[:,0],c[:,2]-zc); return dict(ph=ph,y=c[:,1],r=r,col=col,sk=skin(col),V=V,F=F,UV=UV,im=im)
if __name__=='__main__':
    N=sys.argv[2:]; o=Image.new('RGB',(330*len(N),660)); d=ImageDraw.Draw(o)
    for i,n in enumerate(N):   # profile and which triangles count as skin
        f=field(n); V=f['V']; c=V[f['F']].mean(1); s=1.4
        for (h,v,sk) in zip(c[:,2],c[:,1],f['sk']): d.point((i*330+100+h*s,300-v*s),fill=(255,190,150) if sk else (60,60,90))
        for (h,v,z,sk) in zip(c[:,0],c[:,1],c[:,2],f['sk']):
            if z>0: d.point((i*330+165+h*s,640-v*s),fill=(255,190,150) if sk else (60,60,90))
        d.text((i*330+4,4),n,fill=(255,255,0))
    o.save(sys.argv[1])
