"""(23 Dec) Small mesh kit shared by the build scripts in this folder (Claude Opus 5.6; Blender as a Python module). Blender axes: X right (viewer's), -Y front, Z up; metres."""
import bpy, bmesh, math, random, os
import numpy as np
from math import sin, cos, pi, sqrt, exp
from mathutils import Vector as V, Matrix
from mathutils.bvhtree import BVHTree

def hexc(h):
    return np.array([(((int(h[i:i+2],16)/255)+.055)/1.055)**2.4 if int(h[i:i+2],16)>10 else int(h[i:i+2],16)/255/12.92 for i in (0,2,4)])
def C(c): return hexc(c) if isinstance(c,str) else np.array(c,float)
def mix(a,b,t): t=min(1,max(0,t)); return C(a)*(1-t)+C(b)*t
def tri(a,m,b,t): return mix(a,m,t*2) if t<.5 else mix(m,b,t*2-1)
def sm(a,b,x):
    t=min(1,max(0,(x-a)/(b-a))); return t*t*(3-2*t)
def ga(x,w): return exp(-(x/w)**2)
def key(ts,x):
    """smooth (monotone-ish Catmull-Rom) interpolation through [(x, value or tuple)]"""
    xs=[t[0] for t in ts]; vs=[np.atleast_1d(np.array(t[1],float)) for t in ts]
    if x<=xs[0]: r=vs[0]
    elif x>=xs[-1]: r=vs[-1]
    else:
        i=max(k for k in range(len(xs)-1) if xs[k]<=x); h=xs[i+1]-xs[i]; t=(x-xs[i])/h
        def tan(k):
            if k==0 or k==len(xs)-1: return (vs[min(k+1,len(xs)-1)]-vs[max(k-1,0)])/(xs[min(k+1,len(xs)-1)]-xs[max(k-1,0)])
            a=(vs[k]-vs[k-1])/(xs[k]-xs[k-1]); b=(vs[k+1]-vs[k])/(xs[k+1]-xs[k])
            return np.where(a*b>0,2*a*b/np.where(a+b==0,1,a+b),0)
        r=(2*t**3-3*t*t+1)*vs[i]+(t**3-2*t*t+t)*h*tan(i)+(-2*t**3+3*t*t)*vs[i+1]+(t**3-t*t)*h*tan(i+1)
    return float(r[0]) if len(r)==1 else r
def spline(P,n):
    """n+1 points along a Catmull-Rom curve through P (any dimension)"""
    P=[np.array(p,float) for p in P]; Q=[2*P[0]-P[1]]+P+[2*P[-1]-P[-2]]; out=[]
    for k in range(n+1):
        u=k/n*(len(P)-1); i=min(int(u),len(P)-2); t=u-i; a,b,c,d=Q[i:i+4]
        out.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return out

class Kit:
    def __init__(s): s.v=[]; s.f=[]; s.c=[]; s.m=[]; s.s=[]; s.w=[]; s.ao=[]; s.mats=[]; s.bone=None; s.aok=1; s.face=None; s.ff=[]
    def mat(s,name,**k): s.mats.append((name,k)); return len(s.mats)-1
    def add(s,verts,faces,col,m=0,smooth=True,flip=None,w=None):
        """col: hex | fn(co)->rgb | list per vertex | dict face index->[rgb per corner]"""
        b=len(s.v); s.v+=[V(p) for p in verts]
        W=w if w is not None else s.bone
        s.w+=[(W(V(p)) if callable(W) else W) for p in verts]
        s.ao+=[s.aok]*len(verts)
        for i,f in enumerate(faces):
            s.f.append([b+k for k in f]); s.m.append(m); s.s.append(smooth); s.ff.append(s.face or (0,0,0))
            if isinstance(col,dict): s.c.append(col[i])
            elif isinstance(col,str) or (isinstance(col,np.ndarray) and col.shape==(3,)): s.c.append([C(col)]*len(f))
            elif callable(col): s.c.append([C(col(V(verts[k]))) for k in f])
            else: s.c.append([C(col[k]) for k in f])
    def loft(s,rings,col,m=0,smooth=True,caps=(True,True),w=None):
        n=len(rings[0]); vs=[p for r in rings for p in r]; fs=[]
        for j in range(len(rings)-1):
            for i in range(n):
                k=(i+1)%n; fs.append((j*n+i,j*n+k,(j+1)*n+k,(j+1)*n+i))
        cs=None
        if isinstance(col,list): cs=[C(c) for c in col for _ in range(n)] if len(col)==len(rings) else list(col)
        for e,j in ((0,0),(1,len(rings)-1)):
            if caps[e]:
                vs.append(sum((V(p) for p in rings[j]),V())/n); q=len(vs)-1
                if cs is not None: cs.append(cs[j*n])
                for i in range(n): fs.append((j*n+(i+1)%n,j*n+i,q) if e==0 else (j*n+i,j*n+(i+1)%n,q))
        s.add(vs,fs,cs if cs is not None else col,m,smooth,w=w)
    def tube(s,path,rad,col,m=0,n=8,smooth=True,side=None,shape=None,caps=(True,True),twist=0,w=None):
        """rad: list of r or (r_side, r_other). side: fixed reference vector for the cross-section's first axis"""
        P=[V(p) for p in path]; R=[]; ref=V(side) if side else None
        for k,p in enumerate(P):
            t=(P[min(k+1,len(P)-1)]-P[max(k-1,0)]).normalized()
            if ref is None: ref=t.orthogonal()
            a=(ref-t*ref.dot(t)).normalized()
            if not side: ref=a
            b=t.cross(a); r=rad[k] if isinstance(rad,list) else rad; ra,rb=r if hasattr(r,'__len__') else (r,r)
            R.append([p+a*(ra*(shape[i][0] if shape else cos(2*pi*i/n+twist*k)))+b*(rb*(shape[i][1] if shape else sin(2*pi*i/n+twist*k))) for i in range(len(shape) if shape else n)])
        s.loft(R,col,m,smooth,caps,w); return R
    def crystal(s,base,d,L,r,cb,ct,m=0,n=6,shoulder=.62,rnd=None,flat=1,side=None,back=.12,root=.55,edge='f2fcff',mid='2b86ea'):
        """faceted shard: narrow root, wide shoulder, off-centre tip; each facet gets its own tone and a light edge"""
        rnd=rnd or random; d=V(d).normalized(); a=V(side) if side else d.orthogonal(); a=(a-d*a.dot(d)).normalized(); b=d.cross(a)
        o=V(base); ph=rnd.uniform(0,6.28) if side is None else pi/n
        def ring(h,k): return [o+d*(L*(h+rnd.uniform(-.03,.03)*(h>0)))+(a*cos(ph+2*pi*i/n)+b*sin(ph+2*pi*i/n)*flat)*r*k*rnd.uniform(.86,1.1) for i in range(n)]
        vs=ring(0,root)+ring(shoulder,1)+[o+d*L+a*r*rnd.uniform(-.2,.2),o-d*L*back]; fs=[];cs={}
        def F(f,tone,hs):
            cs[len(fs)]=[mix(tri(cb,mid,ct,h),edge,.0+.55*(h>.95))*tone for h in hs]; fs.append(f)
        for i in range(n):
            k=(i+1)%n; q=rnd.uniform(.6,1.3)
            F((i,k,n+k,n+i),q,(0,0,shoulder,shoulder)); q=rnd.uniform(.75,1.6)
            F((n+i,n+k,2*n),q,(shoulder,shoulder,1)); F((k,i,2*n+1),.8,(0,0,0))
        s.add(vs,fs,cs,m,False)
    def plate(s,outline,centre,nrm,th,col,m=0,bevel=.7,colc=None,smooth=False):
        """double-sided faceted plate: outline points at the edge, raised centre ridge both sides"""
        n=len(outline); O=[V(p) for p in outline]; c=V(centre); k=V(nrm).normalized()
        vs=O+[c+k*th,c-k*th]; fs=[(i,(i+1)%n,n) for i in range(n)]+[((i+1)%n,i,n+1) for i in range(n)]
        s.add(vs,fs,col,m,smooth)
    def strip(s,path,nrm,wid,h,col,m=0,sink=.002,closed=False,smooth=False,w=None):
        """raised trim laid on a surface: trapezoid section; path points with surface normals"""
        P=[V(p) for p in path]; N=[V(q).normalized() for q in nrm]; n=len(P); R=[]
        for k in range(n):
            t=((P[(k+1)%n]-P[k-1]) if closed else (P[min(k+1,n-1)]-P[max(k-1,0)])).normalized(); b=N[k].cross(t).normalized()
            ww=wid[k] if hasattr(wid,'__len__') else wid
            R.append([P[k]-b*ww/2-N[k]*sink,P[k]-b*ww*.36+N[k]*h,P[k]+b*ww*.36+N[k]*h,P[k]+b*ww/2-N[k]*sink])
        if closed: R.append([p.copy() for p in R[0]])
        s.loft(R,col,m,smooth,(not closed,not closed),w)
    def sheet(s,fn,nu,nv,th,co,ci,m=0,mi=None,smooth=True,w=None):
        """closed cloth panel from fn(u,v), thickness th inward; co/ci(u,v) colours of the outside and the lining"""
        U=[i/nu for i in range(nu+1)]; W=[j/nv for j in range(nv+1)]; A=[];B=[];ca=[];cb=[]; e=1e-3; Ns=[]
        for v in W:
            for u in U:
                p=V(fn(u,v)); a=V(fn(min(1,u+e),v))-V(fn(max(0,u-e),v)); b=V(fn(u,min(1,v+e)))-V(fn(u,max(0,v-e)))
                n=a.cross(b); n=n.normalized() if n.length>1e-12 else V((0,0,1))
                A.append(p); Ns.append(n); ca.append(C(co(u,v))); cb.append(C(ci(u,v)))
        # the outside faces away from the body's axis (and up)
        g=-1 if sum(n.dot(V((p.x,p.y,.05))) for n,p in zip(Ns,A))<0 else 1
        B=[p-n*th*g for p,n in zip(A,Ns)]; k=nu+1; N=len(A); fs=[]
        for j in range(nv):
            for i in range(nu): q=(j*k+i,j*k+i+1,(j+1)*k+i+1,(j+1)*k+i); fs.append(q); fs.append(tuple(N+x for x in q[::-1]))
        rim=[i for i in range(k)]+[j*k+nu for j in range(1,nv+1)]+[nv*k+i for i in range(nu-1,-1,-1)]+[j*k for j in range(nv-1,0,-1)]
        for a,b in zip(rim,rim[1:]+rim[:1]): fs.append((b,a,a+N,b+N))
        s.add(A+B,fs,ca+cb,m,smooth,w=w)
    # ---- finish
    def build(s,name,ao=.6,dist=.12,angle=40,grad=None,rays=40,arm=None):
        me=bpy.data.meshes.new(name); me.from_pydata([p[:] for p in s.v],[],s.f)
        ob=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(ob)
        for nm,k in s.mats:
            mt=bpy.data.materials.new(nm); mt.use_nodes=True; nt=mt.node_tree; b=nt.nodes.get('Principled BSDF')
            a=nt.nodes.new('ShaderNodeVertexColor'); a.layer_name='Col'; nt.links.new(a.outputs['Color'],b.inputs['Base Color'])
            b.inputs['Metallic'].default_value=k.get('metal',0); b.inputs['Roughness'].default_value=k.get('rough',.7)
            if 'emit' in k: b.inputs['Emission Color'].default_value=(*C(k['emit']),1); b.inputs['Emission Strength'].default_value=k.get('power',1)
            mt.use_backface_culling=True; me.materials.append(mt)
        me.polygons.foreach_set('material_index',s.m); me.polygons.foreach_set('use_smooth',s.s)
        ca=me.color_attributes.new('Col','FLOAT_COLOR','CORNER')
        ca.data.foreach_set('color',np.array([(*np.clip(x,0,1),1) for c in s.c for x in c],np.float32).ravel())
        if arm:
            for i,w in enumerate(s.w):
                for bn,x in sorted((w or {'spine':1}).items(),key=lambda t:-t[1])[:4]:
                    if x>.01: (ob.vertex_groups.get(bn) or ob.vertex_groups.new(name=bn)).add([i],x,'REPLACE')
        me.attributes.new('ff','FLOAT_VECTOR','FACE').data.foreach_set('vector',np.array(s.ff,np.float32).ravel())
        al=me.attributes.new('aok','FLOAT','POINT'); al.data.foreach_set('value',s.ao)
        bm=bmesh.new(); bm.from_mesh(me)
        bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-6)
        bmesh.ops.dissolve_degenerate(bm,edges=bm.edges,dist=1e-6)
        bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS')
        bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
        ly=bm.faces.layers.float_vector['ff']
        for f in bm.faces:
            q=f[ly]
            if q.length>.5 and f.normal.dot(q)<0: f.normal_flip()
        bm.to_mesh(me); bm.free(); me.update()
        # ambient occlusion painted into the vertex colours
        bvh=BVHTree.FromPolygons([v.co[:] for v in me.vertices],[p.vertices[:] for p in me.polygons]); rnd=random.Random(1)
        D=[]
        for i in range(rays):
            z=sqrt((i+.5)/rays); a=i*2.39996; q=sqrt(1-z*z); D.append((q*cos(a),q*sin(a),z))
        A=np.zeros(len(me.vertices)); kk=me.attributes['aok'].data
        for v in me.vertices:
            n=v.normal; t=n.orthogonal().normalized(); b=n.cross(t); hit=0
            for x,y,z in D:
                r=bvh.ray_cast(v.co+n*.0015,t*x+b*y+n*z,dist)
                if r[0] is not None: hit+=1-r[3]/dist*.6
            A[v.index]=1-ao*kk[v.index].value*min(1,hit/rays)
        ca=me.color_attributes['Col']
        for l in me.loops:
            c=ca.data[l.index].color; k=A[l.vertex_index]; g=grad(me.vertices[l.vertex_index].co) if grad else 1
            # occluded areas go a little bluer, not just darker
            ca.data[l.index].color=(min(1,c[0]*k**1.15*g),min(1,c[1]*k**1.05*g),min(1,c[2]*k**.9*g),1)
        me.attributes.remove(me.attributes['aok']); me.attributes.remove(me.attributes['ff']); me.set_sharp_from_angle(angle=math.radians(angle))
        me.calc_loop_triangles(); print(name,'tris',len(me.loop_triangles)); return ob
def start(): bpy.ops.wm.read_factory_settings(use_empty=True); return Kit()
def export(path):
    bpy.ops.export_scene.gltf(filepath=path,export_format='GLB',export_yup=True,export_vertex_color='MATERIAL',export_apply=False,export_animations=False)
    print('wrote',path,os.path.getsize(path)//1024,'KB')
