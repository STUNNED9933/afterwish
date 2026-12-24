# painted, tileable surfaces: thousands of short brush strokes laid over a ground, wrapped at the edges
import numpy as np, cv2, sys
R=np.random.default_rng(7); N=512; out='/tmp/work/houses/tex/'
def hexc(h): return np.array([(h>>16)&255,(h>>8)&255,h&255],float)
def noise(n,oct=5,seed=0,ax=1,ay=1):
    r=np.random.default_rng(seed); a=np.zeros((n,n))
    for o in range(oct):
        k=2**(o+2); kx=max(1,int(k*ax)); ky=max(1,int(k*ay)); g=r.random((ky,kx)); g=np.pad(g,((0,1),(0,1)),mode='wrap')
        yy=np.linspace(0,ky,n,endpoint=False); xx=np.linspace(0,kx,n,endpoint=False); y0=yy.astype(int); x0=xx.astype(int); fy=(yy-y0)[:,None]; fx=(xx-x0)[None]; fy=fy*fy*(3-2*fy); fx=fx*fx*(3-2*fx)
        v=(g[y0][:,x0]*(1-fx)+g[y0][:,x0+1]*fx)*(1-fy)+(g[y0+1][:,x0]*(1-fx)+g[y0+1][:,x0+1]*fx)*fy; a+=v/2**o
    return (a-a.min())/(a.max()-a.min())
def strokes(img,count,L,W,ang,spread,col,a=.35,seed=1,mask=None):
    """col(x,y,r)->rgb"""
    r=np.random.default_rng(seed); n=img.shape[0]; S=2
    for i in range(count):
        x,y=r.random(2)*n; l=L*(.5+r.random()); w=max(1,W*(.5+r.random())); t=ang+r.normal()*spread
        if mask is not None and not mask(x,y,r): continue
        c=np.clip(col(x,y,r),0,255); pad=int(l/2+w+3); 
        P=np.zeros((2*pad,2*pad),np.float32); dx,dy=np.cos(t)*l/2,np.sin(t)*l/2; bend=r.normal()*l*.06
        pts=np.array([[pad-dx,pad-dy],[pad-dy/l*bend*2,pad+dx/l*bend*2],[pad+dx,pad+dy]]); cv2.polylines(P,[np.int32(pts*8)],False,1.0,max(1,int(round(w))),cv2.LINE_AA,3)
        # bristles: the stroke thins along its length
        P=cv2.GaussianBlur(P,(0,0),.7); al=a*(.5+.5*r.random())
        ys=(np.arange(2*pad)+int(y)-pad)%n; xs=(np.arange(2*pad)+int(x)-pad)%n; ix=np.ix_(ys,xs); K=(P*al)[...,None]; img[ix]=img[ix]*(1-K)+c*K
    return img
def save(img,name): cv2.imwrite(out+name+'.png',np.clip(img,0,255).astype(np.uint8)[...,::-1]); 
def ramp(cs): 
    cs=[hexc(c) for c in cs]
    def f(v): v=np.clip(v,0,.9999)*(len(cs)-1); i=int(v); return cs[i]*(1-(v-i))+cs[i+1]*(v-i)
    return f
# plaster: warm lime wash, dabbed on; cooler and stained low down is the geometry's vertex colour
M=noise(N,4,3); base=ramp([0xc9b795,0xddcfae,0xe9dfc4,0xf0e8d2]); img=np.zeros((N,N,3)); 
for y in range(0,N): 
    for x in range(0,N): img[y,x]=base(M[y,x]*.7+.15)
strokes(img,5200,30,6,.35,.7,lambda x,y,r: base(M[int(y)%N,int(x)%N]*.7+.15+r.normal()*.13),.4,2); strokes(img,900,16,2,.2,1.2,lambda x,y,r: hexc(0xb7a17c)+r.normal()*8,.28,3); save(img,'plaster')
# timber: grain runs along x
M=noise(N,5,5,.35,3); base=ramp([0x3e281c,0x5a3c29,0x74503a,0x916a4c]); img=np.zeros((N,N,3)); v=np.vectorize(lambda m:0)
lut=np.array([base(i/255) for i in range(256)]); img=lut[(M*255).astype(int)]
strokes(img,4200,90,3,0,.03,lambda x,y,r: base(M[int(y)%N,int(x)%N]+r.normal()*.2),.42,4); strokes(img,500,120,1,0,.02,lambda x,y,r: hexc(0x2a1a12),.5,5); strokes(img,420,70,1.4,0,.03,lambda x,y,r: hexc(0xc39a6c),.35,6)
for k in range(5):
    x,y=R.random(2)*N; 
    for q in range(5,0,-1):
        c=base(.1+.16*q); P=np.zeros((N,N),np.float32); cv2.ellipse(P,(int(x),int(y)),(int(q*4.5),int(q*2.4)),0,0,360,1,-1,cv2.LINE_AA); K=(P*.7)[...,None]; img=img*(1-K)+c*K
save(img,'timber')
# stone: broad facets, cool and warm by turns
M=noise(N,4,8); base=ramp([0x6d6a66,0x8a857c,0xa39c8e,0xbfb7a4]); lut=np.array([base(i/255) for i in range(256)]); img=lut[(M*255).astype(int)].copy()
strokes(img,3600,26,9,.6,.9,lambda x,y,r: base(M[int(y)%N,int(x)%N]+r.normal()*.18)+(np.array([10,3,-8]) if r.random()<.3 else np.array([-7,-1,8]) if r.random()<.4 else 0),.45,9); strokes(img,700,14,2,.5,1.4,lambda x,y,r: hexc(0xd6cfbd),.3,10); strokes(img,500,22,1.2,.8,1.5,lambda x,y,r: hexc(0x4c4844),.35,11); strokes(img,160,10,6,0,2,lambda x,y,r: hexc(0x7d8a58),.3,12); save(img,'stone')
# roof tiles, one paint for each colour: strokes run down the slope (along v)
for name,cs,hi,lo in (('roof_red',[0x7a3a2c,0x994b36,0xb0603f,0xc67b50],0xdd9c6c,0x4e241e),('roof_blue',[0x3c4d62,0x4d627a,0x627a90,0x7f97a6],0xa9bcc2,0x26323f),('roof_green',[0x45553a,0x5a6c46,0x748557,0x93a06c],0xb9c08a,0x2c3826),('roof_yellow',[0x8a6434,0xa67d42,0xc09853,0xd6b36b],0xecd394,0x5a3f22)):
    M=noise(N,4,20,2,1); base=ramp(cs); lut=np.array([base(i/255) for i in range(256)]); img=lut[(M*255).astype(int)].copy()
    strokes(img,3800,34,5,np.pi/2,.18,lambda x,y,r: base(M[int(y)%N,int(x)%N]+r.normal()*.2),.45,21); strokes(img,500,22,1.6,np.pi/2,.3,lambda x,y,r: hexc(hi),.35,22); strokes(img,420,26,1.4,np.pi/2,.25,lambda x,y,r: hexc(lo),.4,23); save(img,name)
S=np.zeros((N*2,N*4,3),np.uint8)
for i,k in enumerate(['plaster','timber','stone','roof_red','roof_blue','roof_green','roof_yellow']): S[(i//4)*N:(i//4)*N+N,(i%4)*N:(i%4)*N+N]=cv2.imread(out+k+'.png')
cv2.imwrite('/tmp/work/houses/tex.jpg',S)
