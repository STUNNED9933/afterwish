import sys
from PIL import Image, ImageFilter, ImageEnhance, ImageChops, ImageDraw
import numpy as np
A='/home/claude/m25/assets/'
def comp(out,wep,bg,tint,two=False,sc=1.0):
    W,H=1024,1536; b=Image.open(bg).convert('RGB'); k=max(W/b.width,H/b.height); b=b.resize((int(b.width*k)+1,int(b.height*k)+1)); x=(b.width-W)//2; b=b.crop((x,0,x+W,H)).filter(ImageFilter.GaussianBlur(9)); b=ImageEnhance.Brightness(b).enhance(.42)
    y,xx=np.mgrid[0:H,0:W]; r=np.hypot((xx-W/2)/W,(y-H*.45)/H*1.15); g=np.clip(1-r/.55,0,1)**2; v=np.clip(1.15-r*1.1,0,1)
    a=np.asarray(b).astype(np.float32)*v[...,None]+np.array(tint,np.float32)*g[...,None]*.55; b=Image.fromarray(np.clip(a,0,255).astype(np.uint8))
    w=Image.open(wep).convert('RGBA')
    if sc!=1: n=w.resize((int(W*sc),int(H*sc)),Image.LANCZOS); w=Image.new('RGBA',(W,H)); w.paste(n,((W-n.width)//2,(H-n.height)//2))
    bb=w.getbbox(); cx,cy=(bb[0]+bb[2])//2,(bb[1]+bb[3])//2; m=Image.new('RGBA',(W,H)); m.paste(w,(W//2-cx,int(H*.45)-cy)); w=m
    if two: f=w.transpose(Image.FLIP_LEFT_RIGHT); t=Image.new('RGBA',(W,H)); t.alpha_composite(f); t.alpha_composite(w); w=t
    al=w.split()[3]; halo=al.filter(ImageFilter.GaussianBlur(38)); hl=Image.composite(Image.new('RGB',(W,H),tuple(tint)),Image.new('RGB',(W,H)),halo); b=ImageChops.add(b,hl); sh=al.filter(ImageFilter.GaussianBlur(10)); b.paste((0,0,0),(10,16),sh.point(lambda q:int(q*.45)))
    b.paste(w.convert('RGB'),(0,0),al)
    b.save(A+f'portraits/class/large/{out}.webp',quality=86,method=6); b.resize((640,960),Image.LANCZOS).save(A+f'portraits/class/{out}.webp',quality=86,method=6)
