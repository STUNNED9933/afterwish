import cv2,numpy as np
g=np.load('/tmp/work/neve/geo.npz'); P,uv,T,V,N=[g[k] for k in ('P','uv','T','V','N')]; S=1024
im=cv2.imread('/tmp/work/neve/base.png').astype(np.float32)/255
pos=np.zeros((S,S,3),np.float32); has=np.zeros((S,S),np.uint8)
for t in T:
    q=uv[t].copy(); q[:,0]*=S; q[:,1]=(1-q[:,1])*S; p=P[V[t]].astype(np.float32)
    x0,y0=np.floor(q.min(0)).astype(int); x1,y1=np.ceil(q.max(0)).astype(int); x0=max(x0,0);y0=max(y0,0);x1=min(x1,S-1);y1=min(y1,S-1)
    if x1<x0 or y1<y0: continue
    X,Y=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5); a,b,c=q; d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
    if abs(d)<1e-9: continue
    l0=((b[1]-c[1])*(X-c[0])+(c[0]-b[0])*(Y-c[1]))/d; l1=((c[1]-a[1])*(X-c[0])+(a[0]-c[0])*(Y-c[1]))/d; l2=1-l0-l1; m=(l0>=-.02)&(l1>=-.02)&(l2>=-.02)
    if not m.any(): continue
    pos[y0:y1+1,x0:x1+1][m]=(l0[...,None]*p[0]+l1[...,None]*p[1]+l2[...,None]*p[2])[m]; has[y0:y1+1,x0:x1+1][m]=1
# spread positions into the gutters
k=np.ones((3,3),np.uint8)
for _ in range(12):
    nb=cv2.dilate(has,k); new=(nb>0)&(has==0); w=cv2.blur(has.astype(np.float32),(3,3))+1e-6; bl=cv2.blur(pos*has[...,None],(3,3))/w[...,None]; pos[new]=bl[new]; has=nb
soft=cv2.bilateralFilter(cv2.GaussianBlur(im,(0,0),1.6),9,.12,6)
hsv=cv2.cvtColor(soft,cv2.COLOR_BGR2HSV); H,Sa,Va=hsv[...,0],hsv[...,1],hsv[...,2]; x,y,z=pos[...,0],pos[...,1],pos[...,2]
sm=lambda a,lo,hi: np.clip((a-lo)/(hi-lo),0,1)
hand=(z<.565)&(np.abs(y-.014)>.17); face=(z>.80)
skin=(((H<30)|(H>350))&(Sa<.68)&(Va>.42)&(face|hand)).astype(np.float32)
neck=(z>.76)&(z<=.82)&(np.abs(y-.014)<.05); skin=np.maximum(skin,((H<28)&(Sa<.62)&(Va>.6)&neck).astype(np.float32))
yellow=np.maximum(sm(H,30,35)*(1-sm(H,58,66))*sm(Sa,.32,.42)*sm(Va,.3,.42), sm(H,21,27)*(1-sm(H,58,66))*sm(Sa,.62,.72)*sm(Va,.2,.3)*(z>.6))
warm=(face&((H<21)|(H>340))&(Sa<.8)).astype(np.float32); skin=np.maximum(skin*(1-(yellow>.5)*(H>22)),warm*(Va>.3)); yellow=yellow*(1-skin)
hz=((z>.785)&((x<.018)|(np.abs(y-.014)>.056)|(z>.957))).astype(np.float32)*(1-(Sa<.3)); wm=((H<70)|(H>345)).astype(np.float32); ear=((np.abs(np.abs(y-.014)-.065)<.012)&(np.abs(z-.895)<.022)&(x>-.02)&(H<20)).astype(np.float32); hz=hz*wm*(1-ear)*np.where(z<.875,((H>24)|(Va<.28)).astype(np.float32),1); skin=skin*(1-hz); yellow=np.maximum(yellow,hz); cream=((Sa<.52)&(H>24)&(z<.835)&(z>.66)&((x<.03)|(np.abs(y-.014)>.075))&(Va>.3)).astype(np.float32); yellow=yellow*(1-cream)
red=(np.maximum(1-sm(H,14,22),sm(H,325,338))*sm(Sa,.45,.6)*(1-skin)*(z<.8))
lum=im@np.array([.114,.587,.299],np.float32)
olv=sm(H,50,58)*(1-sm(H,110,130))
fur0=((z<.262)&(z>.165)).astype(np.float32)*(1-sm(Sa,.45,.6))*(np.maximum(1-olv,(z<.235).astype(np.float32)))*(1-skin)
collar=((z>.66)&(z<.83)).astype(np.float32)*(1-sm(Sa,.48,.58))*sm(Va,.26,.38)*(1-skin)*(1-sm(H,150,170)*(1-sm(H,235,250))*sm(Sa,.2,.3))
hem=((z>.37)&(z<.47)).astype(np.float32)*(1-sm(Sa,.4,.5))*sm(Va,.28,.42)*(1-skin)*(np.abs(y-.014)<.19)
olive=((z>.17)&(z<.405)&(np.abs(y-.014)<.13)).astype(np.float32)*(1-sm(red,.2,.5))*(1-sm(Sa,.5,.6))*(1-fur0)*sm(lum,.075,.12)
blue=sm(H,170,185)*(1-sm(H,230,245))*sm(Sa,.25,.4)*(1-skin)
fur=np.maximum(np.maximum(fur0,collar),hem)
boots=(z<=.15).astype(np.float32)
lum=im@np.array([.114,.587,.299],np.float32)
def tint(l,dark,mid,light): # bgr ramps on brightness 0..1
    l=np.clip(l,0,1)[...,None]; d,m,h=[np.array(c[::-1],np.float32)/255 for c in (dark,mid,light)]
    return np.where(l<.5,d+(m-d)*l*2,m+(h-m)*(l*2-1))
out=im.copy()
mix=lambda o,c,a: o*(1-a[...,None])+c*a[...,None]
s=lambda a: cv2.GaussianBlur(a.astype(np.float32),(0,0),1.3)
hair=tint((lum-.12)/.72,(92,92,146),(178,184,232),(240,242,255)); tip=tint((lum-.12)/.72,(70,84,160),(134,156,232),(206,220,255)); tk=np.clip((.79-z)/.13,0,1)[...,None]; hair=hair*(1-tk)+tip*tk
coat=tint((lum-.03)/.42,(14,18,44),(38,54,112),(98,126,196))
out=mix(out,coat,s(red)); out=mix(out,hair,s(yellow))
out=mix(out,tint((lum-.04)/.4,(70,74,104),(150,156,190),(226,228,244)),s(olive))
out=mix(out,tint((lum-.1)/.6,(110,24,40),(196,44,66),(255,140,150)),s(blue))
out=mix(out,tint((lum-.14)/.80,(140,142,172),(214,214,230),(255,254,252)),s(fur))
out=mix(out,out*np.array([1.06,.98,.92],np.float32)*1.0,s(boots*(1-fur)))
# a cooler, fairer skin, and warmth on the cheeks
out=mix(out,np.clip(im*np.array([1.42,1.22,1.05],np.float32)+.035,0,1),s(skin)*.85)
# eyes: larger, and ruby; a blush under each
def near(c,r): return np.exp(-(((pos-np.array(c,np.float32))**2).sum(-1))/(2*r*r))
src=out.copy(); YY,XX=np.mgrid[0:S,0:S].astype(np.float32)
eyes=[(787.5,784.5),(803.5,834.5)]
mx,my=XX.copy(),YY.copy()
for ex,ey in eyes:
    d=np.hypot(XX-ex,YY-ey); R=24; k=np.clip(1-d/R,0,1); k=k*k*(3-2*k); f=1-.44*k; mx=ex+(mx-ex)*f; my=ey+(my-ey)*f
out=cv2.remap(src,mx,my,cv2.INTER_CUBIC); pz=cv2.remap(z,mx,my,cv2.INTER_LINEAR)
L=out@np.array([.114,.587,.299],np.float32)
for ex,ey in eyes:
    d=np.hypot(XX-ex,YY-ey); zc=z[int(ey),int(ex)]; zone=np.clip(1-(d-11)/3,0,1)*(1-sm(L,.22,.36)); down=np.clip((zc-z)/.010+.35,0,1)
    out=mix(out,np.array([.16,.05,.42],np.float32)*(.25+.9*down[...,None])+np.array([.10,.10,.42],np.float32)*(down[...,None]**3),zone*.95)
bl=np.maximum(near((.05,.052,.888),.011),near((.05,-.024,.888),.011))*skin
out=mix(out,out*np.array([.80,.72,1.04],np.float32),bl*.55)
np.save('/tmp/work/neve/pos.npy',pos)
cv2.imwrite('/tmp/work/neve/skin.png',np.clip(out*255,0,255).astype(np.uint8)); f=out[690:900,720:900]; cv2.imwrite('/tmp/work/neve/face.png',cv2.resize(np.clip(f*255,0,255).astype(np.uint8),None,fx=5,fy=5,interpolation=cv2.INTER_CUBIC))
print('eye pos',[ [round(float(v),3) for v in pos[py,px]] for px,py in ((783,789),(803,834))])
