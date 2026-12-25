# (2.62.0) Dimension Step's and the Surge's icons (V), from the game's own paintings (assets/icons): the hourglass inside the violet ring, and the star in ember colours.
# python3 tools/art/stepicon.py
import numpy as np
from PIL import Image, ImageFilter
D='assets/icons/'
def hue(im,h,sat=1.0,keep=.3):
    a=np.asarray(im.convert('HSV')).astype(np.float32); H,S,L=a[...,0]*360/255,a[...,1],a[...,2]
    w=S*L; ang=np.deg2rad(H); mid=np.rad2deg(np.arctan2((np.sin(ang)*w).sum(),(np.cos(ang)*w).sum())); d=(H-mid+180)%360-180
    return Image.fromarray(np.stack([((h+np.clip(d,-90,90)*keep)%360)*255/360,np.clip(S*sat,0,255),L],-1).astype(np.uint8),'HSV').convert('RGB')
g=Image.open(D+'passive_swift.webp').convert('RGB'); r=Image.open(D+'second_circle.webp').convert('RGB').resize(g.size)
glass=np.asarray(g).astype(np.float32)/255; ring=np.asarray(hue(r,272,1.1)).astype(np.float32)/255
cool=np.asarray(hue(g,265,1.3,.5)).astype(np.float32)/255; lum=glass.max(-1,keepdims=True)
base=glass*np.clip(lum*1.1,0,1)*.55+cool*.6
out=1-(1-np.clip(base,0,1))*(1-np.clip(ring*1.05,0,1))
Image.fromarray((np.clip(out,0,1)*255).astype(np.uint8)).save(D+'dimension_step.webp',quality=88,method=6)
hue(Image.open(D+'nightstep.webp'),24,1.25).save(D+'surge.webp',quality=88,method=6)
