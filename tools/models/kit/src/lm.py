import sys,numpy as np; sys.path.insert(0,'/tmp/work/graft'); from ras import get,raster
from PIL import Image,ImageDraw
o=Image.new('RGB',(1960,1000)); d=ImageDraw.Draw(o)
for i,n in enumerate(sys.argv[2:4]):
    V,F,UV,im=get(n,1); C,Z,N=raster(V,F,UV,im,-140,140,-60,226,3.5); o.paste(Image.fromarray(C.astype('u1')),(i*980,0))
    for g in range(-140,141,20): d.line((i*980+(g+140)*3.5,0,i*980+(g+140)*3.5,1000),fill=(255,0,0) if g==0 else (120,60,60)); d.text((i*980+(g+140)*3.5+2,2),str(g),fill=(255,255,0))
    for g in range(-60,226,20): d.line((i*980,(226-g)*3.5,i*980+980,(226-g)*3.5),fill=(60,120,60)); d.text((i*980+2,(226-g)*3.5),str(g),fill=(0,255,0))
o.save(sys.argv[1])
