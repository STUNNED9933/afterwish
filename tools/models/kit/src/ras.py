import numpy as np, sys; sys.path.insert(0,'/tmp/work/graft'); from head import load
from PIL import Image, ImageDraw
def smooth(P,T,uv,n=2):
    """weld, then a few rounds of Loop-like midpoint subdivision with smoothing (the low mesh's facets would show)"""
    key=np.round(P*20000).astype(int); _,first,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); inv=inv.ravel(); V=P[first]; F=inv[T]; UV=uv[T]
    for _ in range(n):
        e=np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1); ue,ie=np.unique(e,axis=0,return_inverse=True); ie=ie.ravel(); m=len(F); cnt=np.bincount(ie)
        nb=np.zeros_like(V); c=np.zeros(len(V)); np.add.at(nb,ue[:,0],V[ue[:,1]]); np.add.at(nb,ue[:,1],V[ue[:,0]]); np.add.at(c,ue.ravel(),1); bd=np.zeros(len(V),bool); bd[ue[cnt==1].ravel()]=True
        opp=np.zeros((len(ue),3)); 
        for k,o in ((0,2),(1,0),(2,1)): np.add.at(opp,ie[k*m:(k+1)*m],V[F[:,o]])
        mid=np.where((cnt==2)[:,None],.375*(V[ue[:,0]]+V[ue[:,1]])+.125*opp,.5*(V[ue[:,0]]+V[ue[:,1]])); b=np.where(c>3,.0375*10/np.maximum(c,1),.1875); V2=np.where(bd[:,None],V,(1-c*b)[:,None]*V+b[:,None]*nb)
        a,bb,cc=(ie[k*m:(k+1)*m]+len(V) for k in range(3)); F2=np.concatenate([np.stack(x,1) for x in ((F[:,0],a,cc),(a,F[:,1],bb),(cc,bb,F[:,2]),(a,bb,cc))])
        A,B,C=UV[:,0],UV[:,1],UV[:,2]; ab,bc,ca=(A+B)/2,(B+C)/2,(C+A)/2; UV=np.concatenate([np.stack(x,1) for x in ((A,ab,ca),(ab,B,bc),(ca,bc,C),(ab,bc,ca))]); V=np.concatenate([V2,mid]); F=F2
    return V,F,UV
def raster(V,F,UV,im,x0,x1,y0,y1,s):
    """looking at the face: colour (linear lookup), depth, normal"""
    W=int((x1-x0)*s); H=int((y1-y0)*s); Z=np.full((H,W),-1e9); C=np.zeros((H,W,3)); N=np.zeros((H,W,3)); S=im.shape[0]
    fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); vn=np.zeros_like(V); [np.add.at(vn,F[:,k],fn) for k in range(3)]; vn/=np.linalg.norm(vn,axis=1,keepdims=True)+1e-9
    if (vn[:,2]*(V[:,2]-V[:,2].mean())).sum()<0: vn=-vn
    X=(V[:,0]-x0)*s; Y=(y1-V[:,1])*s
    for f,t in zip(F,UV):
        a,b,c=f; xs=X[f]; ys=Y[f]; l,r=int(max(0,np.floor(xs.min()))),int(min(W-1,np.ceil(xs.max()))); u,d=int(max(0,np.floor(ys.min()))),int(min(H-1,np.ceil(ys.max())))
        if l>r or u>d: continue
        gx,gy=np.meshgrid(np.arange(l,r+1),np.arange(u,d+1)); D=(ys[1]-ys[2])*(xs[0]-xs[2])+(xs[2]-xs[1])*(ys[0]-ys[2])
        if abs(D)<1e-9: continue
        w0=((ys[1]-ys[2])*(gx-xs[2])+(xs[2]-xs[1])*(gy-ys[2]))/D; w1=((ys[2]-ys[0])*(gx-xs[2])+(xs[0]-xs[2])*(gy-ys[2]))/D; w2=1-w0-w1; ok=(w0>=-1e-4)&(w1>=-1e-4)&(w2>=-1e-4); z=w0*V[a,2]+w1*V[b,2]+w2*V[c,2]; ok&=z>Z[u:d+1,l:r+1]
        if not ok.any(): continue
        q=(w0[...,None]*t[0]+w1[...,None]*t[1]+w2[...,None]*t[2])*S-.5; q=np.clip(q,0,S-1.001); i=q.astype(int); g=q-i; px,py=i[...,0],i[...,1]; fx,fy=g[...,:1],g[...,1:]; col=(im[py,px]*(1-fx)+im[py,px+1]*fx)*(1-fy)+(im[py+1,px]*(1-fx)+im[py+1,px+1]*fx)*fy
        Z[u:d+1,l:r+1][ok]=z[ok]; C[u:d+1,l:r+1][ok]=col[ok]; N[u:d+1,l:r+1][ok]=(w0[...,None]*vn[a]+w1[...,None]*vn[b]+w2[...,None]*vn[c])[ok]
    return C,Z,N
def get(n,up=1,least=.5):
    P,uv,T,w,H,B,im=load(n); keep=(w[T]>=least).all(1)|((P[T].mean(1)[:,1]>H[1]-.42*(least<.5))&(P[T].mean(1)[:,1]>-9))*(least<.5); Q=(P-H)[:,[2,1,0]]*[-1,1,1]*1000; V,F,UV=smooth(Q,T[keep],uv,up); return V,F,UV,im
if __name__=='__main__':
    out=sys.argv[1]; N=sys.argv[2:]; o=Image.new('RGB',(400*len(N),920))
    for i,n in enumerate(N):
        V,F,UV,im=get(n,2); C,Z,Nn=raster(V,F,UV,im,-110,110,-20,220,1.8); L=np.clip((Nn@np.array([-.45,.45,.77])),0,1)*.9+.1; o.paste(Image.fromarray(C.astype('u1')),(i*400,0)); o.paste(Image.fromarray((np.repeat(L[...,None],3,-1)*255*(Z>-1e8)[...,None]).astype('u1')),(i*400,460)); ImageDraw.Draw(o).text((i*400+4,4),n,fill=(255,60,60))
    o.save(out)
