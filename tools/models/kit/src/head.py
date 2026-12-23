"""take the head off one of our own models: points in the Head bone's space, X right, Y up, Z front, in millimetres at the shared head's size"""
import json,numpy as np
from PIL import Image
def load(n):
    r=json.load(open(f'/tmp/work/graft/{n}.json')); P=np.array(r['position']); uv=np.array(r['uv']); J=np.array(r['skinIndex']); W=np.array(r['skinWeight']); T=np.array(r['tris']).reshape(-1,3); B=[b[0] for b in r['bones']]; h=B.index('Head'); H=np.array(r['bones'][h][1])
    w=(W*(J==h)).sum(1); return P,uv,T,w,H,B,np.asarray(Image.open(f'/tmp/work/graft/{n}.webp').convert('RGB'))
if __name__=='__main__':
    import sys
    for n in sys.argv[1:]:
        P,uv,T,w,H,B,im=load(n); q=P[w>.6]; print(n,im.shape,'pts',len(q),'head bone',H.round(3),'all',P.min(0).round(2),P.max(0).round(2),'head',q.min(0).round(3),q.max(0).round(3),'headtris',(w[T]>.6).all(1).sum())
