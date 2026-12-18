"""Afterwish player meshes. Run from repository root after node tools/avatars/unpack.mjs.
Blender 5.3 background mode. Coordinates in the modelling functions are right, up, forward (mm).
The packed game export uses the actual Blender meshes, shape keys, vertex colours and skin weights.
"""
import bpy, json, struct, math
import numpy as np
from math import sin, cos, pi, exp, sqrt
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import interpolate_bezier

root = Path.cwd()
out = root / 'out/avatar'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
meta, data = {}, bytearray()
scene = bpy.context.scene
skin, hair, eyes, cloth, plain = 1, 2, 3, 4, 0

def col(hexcode):
    return tuple(((int(hexcode[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4))

def shade(c,k):
    return tuple(min(1,v*k) for v in c)

def mix(c,d,t):
    return tuple(a*(1-t)+b*t for a,b in zip(c,d))

def smooth(x):
    x = min(1,max(0,x))
    return x*x*(3-2*x)

def gauss(x, w):
    return exp(-(x/w)**2)

def xyz(p):
    x,y,z = p
    return (x/1000,-z/1000,y/1000)

def mm(p):
    return [p.x*1000,p.z*1000,-p.y*1000]

def append(arr, dtype):
    while len(data)%4: data.append(0)
    offset = len(data)
    data.extend(np.array(arr,dtype=dtype).tobytes())
    return offset

def begin():
    global v, faces, colors, zones, mods, surfaces
    surfaces=[]
    v,faces,colors,zones,mods = [],[],[],[],{}

def pt(p,c,zone=0,surface=(0,0,0),**keys):
    surfaces.append(surface)
    for key,delta in keys.items():
        mods.setdefault(key,{})[len(v)] = delta
    v.append(p)
    colors.append(c)
    zones.append(zone)

def grid(n,m,fn,loop=False):
    base = len(v)
    for j in range(m+1):
        for i in range(n):
            fn(i/(n if loop else n-1),j/m)
            if i or loop:
                if j:
                    a=base+j*n+i
                    b=a-1 if i else a+n-1
                    faces.append((b-n,a-n,a,b))

def finish(name, raw=None):
    if not raw:
        for i,(x,y,z) in enumerate(v):
            v[i]=(x*.735,y*.826+9,z*.825+8)
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata([xyz(p) for p in v],[],faces)
    mesh.update()
    o=bpy.data.objects.new(name,mesh)
    scene.collection.objects.link(o)
    for poly in mesh.polygons: poly.use_smooth=True
    color=mesh.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
    color.data.foreach_set('color',np.array([(*rgb,1) for rgb in colors],np.float32).ravel())
    material=bpy.data.materials.new(name)
    material.use_nodes=True
    tree=material.node_tree
    vertex=tree.nodes.new('ShaderNodeVertexColor')
    vertex.layer_name='Pigment'
    preview=mesh.color_attributes.new(name='Studio preview',type='FLOAT_COLOR',domain='POINT')
    palette=[(1,1,1),col('ebb186'),col('594867'),col('3181ad'),col('415589')]
    preview.data.foreach_set('color',np.array([(*(np.array(c)*palette[z]),1) for c,z in zip(colors,zones)],np.float32).ravel())
    vertex.layer_name=preview.name
    tree.links.new(vertex.outputs['Color'],tree.nodes.get('Principled BSDF').inputs['Base Color'])
    mesh.materials.append(material)
    mesh.attributes.new('Palette','INT','POINT').data.foreach_set('value',np.array(zones,np.int32))
    if mods:
        o.shape_key_add(name='Basis')
    for key,deltas in mods.items():
        shape=o.shape_key_add(name=key, from_mix=False)
        shape.value=0
        shape.slider_min=-1
        for i,delta in deltas.items():
            if not raw: delta=tuple(x*k for x,k in zip(delta,(.735,.826,.825)))
            shape.data[i].co+=Vector(xyz(delta))
    if raw:
        for key,_ in raw['bones']: o.vertex_groups.new(name=key)
        for i,w in enumerate(raw['weights']):
            for j,x in w:
                if x: o.vertex_groups[j].add([i],x,'REPLACE')
    # Save only the affected points of each Blender shape key.
    mesh.calc_loop_triangles()
    coords=np.array([mm(t.co) for t in mesh.vertices])
    tri=[i for t in mesh.loop_triangles for i in t.vertices]
    packed = np.array([[*np.rint(np.sqrt(np.maximum(0,c.color[:3]))*255),z] for c,z in zip(mesh.color_attributes['Pigment'].data,zones)])
    row=meta[name]=dict(n=len(v),count=len(tri),pos=append(np.rint(coords*16),'<i2'),colors=append(packed,'u1'),index=append(tri,'<u2'),keys={})
    # Per-point material region, plus donor UVs or local coordinates for
    # the face, swept hair and mantle. Preserve seams through subdivision.
    row['surface']=append(np.rint(np.array(surfaces)*[65535,65535,1]),'<u2')
    if raw:
        layer=mesh.uv_layers.new(name='Costume')
        for loop in mesh.loops:
            u,t,kind=surfaces[loop.vertex_index]
            if kind==1: layer.data[loop.index].uv=(u,1-t)
        image=(out/(name+'.webp')).read_bytes()
        row['atlas']=[append(list(image),'u1'),len(image)]
    if mods:
        for shape in list(mesh.shape_keys.key_blocks)[1:]:
            delta=np.rint((np.array([mm(t.co) for t in shape.data])-coords)*32)
            active=np.flatnonzero(delta.any(axis=1))
            row['keys'][shape.name]=[append(np.column_stack((active,delta[active])),'<i2'),len(active)]
    if raw:
        row['bones']=raw['bones']
        links=[]
        for vertex in mesh.vertices:
            groups=sorted(vertex.groups,key=lambda g:-g.weight)[:4]
            links.extend([g.group for g in groups]+[0]*(4-len(groups)))
            links.extend([round(g.weight*255) for g in groups]+[0]*(4-len(groups)))
        row['weights']=append(links,'u1')
    o.hide_render=name in ('m','VisageM','hair1','hair2','hair4','hair5','hair6')
    o.hide_set(o.hide_render)
    return o

def costume(frame):
    src=json.loads((out/(frame+'.json')).read_text())
    atlas=bpy.data.images.load(str(out/(frame+'.webp')))
    w,h=atlas.size
    pix=np.empty(w*h*4,dtype=np.float32)
    atlas.pixels.foreach_get(pix)
    pix=pix.reshape(h,w,4)
    joints=dict(src['bones'])
    hx,hy,hz=joints['Head']
    hip=joints['Hip']
    begin()
    weights,cache=[],{}
    def vert(a,b):
        key=tuple(sorted([a,b]))
        if key in cache: return cache[key]
        cache[key]=len(v)
        x,y,z=[(i+j)*.5 for i,j in zip(src['position'][a],src['position'][b])]
        u,t=[(i+j)*.5 for i,j in zip(src['uv'][a],src['uv'][b])]
        rgb=pix[int((1-t)*h)%h,int(u*w)%w,:3]
        lum=float(rgb.mean())
        if abs(z-hz)>.56:
            dye=skin if lum>.24 else plain
            tint=shade((1,.93,.88),min(1,lum*1.95)) if dye else tuple(rgb*.42+.012)
        elif y>hip[1]-.18 and abs(z-hz)<.48:
            dye=cloth
            tint=shade((1,.98,1),min(1,.032+lum*2.6))
        else:
            dye=plain
            tint=tuple(np.minimum(.55,rgb*.8+.008))
        # Tuck the old braid into the coat under the new neckline.
        if frame=='f' and .22<y<.61 and .078<z-hz<.21:
            x-=max(0,x-.079)*smooth((z-hz-.078)/.044)
        if y>hy-.04:
            y=hy-.04+(y-hy+.04)*.22
        link={}
        for i in (a,b):
            for k,val in zip(src['skinIndex'][i],src['skinWeight'][i]):
                link[k]=link.get(k,0)+val*.5
        weights.append(sorted(link.items(),key=lambda v:-v[1])[:4])
        build=smooth((y-hip[1])/.32)*smooth((.56-abs(z-hz))/.3)
        middle=gauss(y-hip[1]-.115,.116)*smooth((.32-abs(z-hz))/.13)
        pt(((z-hz)*1000,(y-hy)*1000,(x-hx)*1000),tint,dye,(u,t,1),
           build=(build*(z-hz)*135,0,build*(x-hx)*130),
           waist=(middle*(z-hz)*180,0,middle*(x-hx)*120))
        return cache[key]
    for i in range(0,len(src['tris']),3):
        a,b,c=src['tris'][i:i+3]
        if any(src['position'][k][1]>hy-.033 and abs(src['position'][k][2]-hz)<.129 for k in (a,b,c)): continue
        if any(sum(val for j,val in zip(src['skinIndex'][k],src['skinWeight'][k]) if src['bones'][j][0]=='Head')>.42 for k in (a,b,c)): continue
        A,B,C=vert(a,a),vert(b,b),vert(c,c)
        D,E,F=vert(a,b),vert(b,c),vert(c,a)
        faces.extend([(A,D,F),(B,E,D),(C,F,E),(D,E,F)])
    # A new layered mantle covers the neckline, bound to the clavicles.
    bone_ids={key:i for i,(key,_) in enumerate(src['bones'])}
    # Contoured leather gorget with two piped edges and a layered enamel clasp.
    # Local coordinates follow the folds, even when the frame morphs.
    rows=[(-107,220,138,'492f21'),(-102,222,140,'e8b966'),(-98,222,140,'ffdea1'),
          (-94,218,138,'563a2b'),(-89,219,137,'1b1423'),(-84,218,138,'513849'),
          (-78,216,138,'362436'),(-74,213,137,'584052'),(-67,213,134,'292030'),
          (-57,213,131,'403142'),(-42,210,128,'392a3c'),(-37,211,129,'261b2d'),
          (-34,211,129,'c79757'),(-31,210,129,'f8d799'),(-27,205,124,'271a2a'),
          (-22,200,121,'584859'),(-13,192,113,'352d3f'),(-5,176,105,'191823'),
          (-4,147,96,'393349'),(-16,113,92,'151722'),(-18,93,85,'745339'),
          (-10,85,83,'dca858'),(-9,81,81,'392737'),(-21,53,58,'141126')]
    def mantle(u,t):
        y,w,d,c=rows[round(t*(len(rows)-1))]
        phi=2*pi*u
        x=w*sin(phi)
        y-=max(0,cos(phi)-abs(sin(phi))*.94)*51*(1-t)
        y+=smooth((abs(x)-78)/95)*16
        z=cos(phi)*d+2
        fold=sin(9*phi+t*3)*gauss(t-.67,.18)*5
        z+=fold*cos(phi)
        x+=fold*sin(phi)
        y+=sin(phi*6)*3
        pt((x*1.025,y*.92-5,z*1.025),col(c),plain,(abs(sin(phi)),t,4),build=(x*.105,0,z*.08))
        k=smooth((abs(x)-60)/132)
        weights.append([(bone_ids['Spine02'],1-k),(bone_ids[('R' if x>0 else 'L')+'_Clavicle'],k)])
    grid(80,len(rows)-1,mantle,True)
    def filigree(x,y,d,w,h,c,tilt=0,zone=plain):
        def gem(u,v):
            r=1-abs(v*2-1)
            a=sin(u*pi*2)*r
            z=d+min(9,w)*cos(u*pi*2)*r
            pt(((x+w*a+tilt*(v*2-1))*1.025,(y+h*(v*2-1))*.92-5,z*1.025),shade(col(c),.62+.36*v+.2*a),zone,build=(x*.1,0,11))
            weights.append([(bone_ids['Spine02'],1)])
        grid(8,4,gem,True)
    for s in (-1,1):
        for j in range(3):
            filigree(s*(27+j*12),-99+j*7,141-j*2,7,23-j*4,'fac97a',s*(13+j*2))
            filigree(s*(27+j*12),-99+j*7,145-j*2,3,16-j*3,'5e3624',s*(10+j*2))
        for j in range(4):
            filigree(s*(72+j*15),-82+j*4,132-j*5,3,5,'e1b478')
    filigree(0,-106,142,32,42,'45251a')
    filigree(0,-106,146,29,39,'f7cd85')
    filigree(0,-106,149,21,31,'583a2a')
    filigree(0,-105,153,18,28,'9dedff',zone=eyes)
    filigree(0,-146,148,5,10,'ffdf98')
    finish(frame,dict(weights=weights,bones=src['bones']))

for frame in ('f','m'): costume(frame)

# Cubic interpolation through anatomical sections, from chin to crown.
def curve(arr,x):
    i=next((i for i in range(1,len(arr)) if arr[i][0]>=x),len(arr)-1)
    a,b,c,d=arr[max(0,i-2)],arr[i-1],arr[i],arr[min(i+1,len(arr)-1)]
    t=(x-b[0])/(c[0]-b[0])
    return [b[k]+.5*t*((c[k]-a[k])+t*((2*a[k]-5*b[k]+4*c[k]-d[k])+t*(-a[k]+3*b[k]-3*c[k]+d[k]))) for k in range(1,len(a))]

# Neck and a turned, embroidered collar bridge the painted garments.
def neck():
    def ring(u,t):
        a=u*pi*2
        r=55+21*(1-t)**4+9*t**3
        shade_factor=.46+.36*gauss(t-.58,.38)-.13*gauss(t-.78,.15)
        pt((r*sin(a),t*185-135,r*cos(a)),shade((1,.89,.86),shade_factor),skin)
    grid(44,20,ring,True)
gold=col('ecc47e')

def ellipsoid(x,y,z,w,h,d,tint,zone=0,keys=None):
    def point(u,v):
        t=u*2*pi
        phi=(v-.5)*pi
        xx=x+w*cos(phi)*sin(t)
        yy=y+h*sin(phi)
        zz=z+d*cos(phi)*cos(t)
        pt((xx,yy,zz),tint,zone,**(keys(xx,yy,zz) if keys else {}))
    grid(14,8,point,True)

# Register the studio's two Tripo heads to the slider cage. Reproject their
# painted midtones and sculpted planes onto clean rings, excluding the old
# hair, brows and eyeballs. The new lids, brows and lips move independently.
def donor(name):
    src=json.loads((out/(name+'.json')).read_text())
    img=bpy.data.images.load(str(out/(name+'.webp')))
    w,h=img.size
    pix=np.array(img.pixels[:]).reshape(h,w,4)
    verts=(np.array(src['position'])-dict(src['bones'])['Head'])*1000
    tris=np.array(src['tris']).reshape(-1,3)
    uv=np.array(src['uv'])
    tree=BVHTree.FromPolygons(verts.tolist(),tris.tolist(),all_triangles=True)
    def sample(x,y):
        hit,_,idx,_=tree.ray_cast(Vector((300,y,x)),Vector((-1,0,0)))
        if idx is None: return None
        tri=tris[idx]
        a,b,c=verts[tri,1:]
        mat=np.array([a-c,b-c])
        if abs(np.linalg.det(mat))<.001: return None
        i,j=(np.array([y,x])-c)@np.linalg.inv(mat)
        u,t=np.array([i,j,1-i-j])@uv[tri]
        px,py=u*w-.5,(1-t)*h-.5
        x0,y0=math.floor(px),math.floor(py)
        rgb=sum(pix[(y0+l)%h,(x0+k)%w,:3]*(1-abs(px-x0-k))*(1-abs(py-y0-l))
                for k in range(2) for l in range(2))
        return hit.x,rgb
    return sample

def visage(male):
    begin()
    sample=donor('faceM' if male else 'faceF')
    center,chin,scale=(17,37,.79) if male else (45,40,.83)
    # Chin, mandibular angle, zygoma, temple and skull sections.
    profile=[(-7,1,92,91),(0,29,113,53),(12,46,119,18),(32,67,117,-34),
     (54,85,119,-69),(82,100,124,-91),(104,109,120,-107),(122,109,116,-114),
     (144,110,125,-119),(171,111,122,-120),(202,108,115,-114),(230,94,103,-98),
     (254,68,76,-69),(269,37,45,-42),(275,1,6,5)] if male else [
     (-6,1,96,95),(0,25,110,57),(13,45,115,15),(32,66,118,-33),
     (54,85,120,-65),(81,101,124,-91),(101,107,121,-106),(121,109,119,-112),
     (143,110,122,-118),(171,112,125,-119),(202,109,116,-113),(230,97,104,-99),
     (254,72,78,-70),(269,43,49,-44),(277,1,6,5)]

    def face(x,y,dims=None):
        w,f,b=dims or curve(profile,y)
        xx=abs(x)
        z=f-(f-b)*.5*(1-sqrt(max(0,1-(x/w)**2)))
        z+=gauss(xx-53,33)*(gauss(y-87,21)*6-gauss(y-117,17)*10+gauss(y-137,12)*(8 if male else 4))
        z-=gauss(xx-68,22)*gauss(y-59,23)*(5 if male else 3)
        z+=gauss(x,32)*(gauss(y-36,14)*4-gauss(y-19,6)*3)
        z+=gauss(x,14)*(gauss(y-102,46)*(21 if male else 16)+gauss(y-75,13)*18)
        z+=gauss(xx-12,7)*gauss(y-70,8)*9
        z-=gauss(xx-8,4)*gauss(y-66,3)*3
        z+=gauss(xx-4,3)*gauss(y-53,10)*1.4
        return z

    def morph(x,y,z):
        t=smooth((y+7)/29)*smooth((94-y)/62)
        return dict(jaw=(x*t*.113,0,0),nose=(0,0,gauss(x,17)*gauss(y-84,27)*9))

    def face_vertex(u,v):
        t=(u-.5)*pi*2
        y=-6+281*v
        w,f,b=curve(profile,y)
        x=w*sin(t)
        front=cos(t)>0
        z=face(x,y,(w,f,b)) if front else (f+b+(f-b)*cos(t))*.5
        xx=abs(x)
        blush=gauss(xx-58,32)*gauss(y-86,20)
        socket=gauss(xx-47,32)*gauss(y-118,16)
        tone=mix((1,.96,.95),(.84,.35,.32),(.22 if male else .47)*blush)
        tone=mix(tone,(.26,.10,.115),.84*socket)
        tone=mix(tone,(.72,.25,.20),gauss(x,19)*gauss(y-71,17)*.36)
        tone=shade(tone,1-.15*gauss(xx-18,7)*gauss(y-88,20)-.25*smooth((y-141)/46))
        tone=shade(tone,1-.24*gauss(y-24,5)*gauss(xx,18)-.25*gauss(y-62,4)*gauss(xx,16))
        tone=shade(tone,.71+.29*smooth((y+6)/34))
        if front and y<180:
            k=smooth((.87-xx/w)*4)*smooth((167-y)/33)*smooth((y+4)/21)
            k*=1-.97*gauss(xx-45,39)*gauss(y-116,22)
            k*=1-.94*gauss(xx,31)*gauss(y-39,10)
            if male: k*=1-smooth((y-113)/26)*smooth((xx-9)/32)
            # Sample both cheeks so lighting baked into a donor doesn't make
            # a second permanent shadow on a character that turns in the sun.
            samples=[sample(center+s*xx*scale,chin+y*(.90 if male else 1.01)) for s in [-1,1]]
            hits=[h for h in samples if h is not None and h[0]>47]
            if k>.005 and hits:
                pigment=np.mean([h[1] for h in hits],axis=0)
                neutral=np.array((.775,.665,.578) if male else (.80,.555,.416))
                detail=np.clip((pigment/neutral)**1.75,.29,1.23)
                tone=tuple(np.minimum(1,np.array(tone)*(1+(detail-1)*k*.72)))
                depth=sum(h[0] for h in hits)/len(hits)
                z+=k*.14*max(-12,min(12,depth-z*.86-(19 if male else 14)))
        pt((x,y,z),tone,skin,((x+128)/256,(y+8)/288,3),**morph(x,y,z))
    grid(116,100,face_vertex,True)
    neck()
    for s in [-1,1]:
        def ear(x,y,z):
            return dict(ears=(s*max(0,abs(x)-105)*.90,max(0,y-86)*.59,0))
        def wing(u,v):
            t=2*pi*u
            x=98+v*44
            y=88+v*v*45
            r=sin(v*pi)**.72
            fold=gauss(cos(t),.58)*sin(t)*r
            pt((s*x,y+cos(t)*r*26,3-26*v+sin(t)*r*16-fold*10),mix((.96,.77,.73),(.52,.21,.18),max(0,fold)),skin,**ear(s*x,y,0))
        grid(26,16,wing,True)
        ellipsoid(s*116,73,17,7,7,7,gold,0,ear)
        ellipsoid(s*116,57,16,2,13,2,gold,0,ear)
        ellipsoid(s*116,40,17,5,11,5,(1,1,1),eyes,ear)
        def eyept(x,y,d,color,zone=0):
            z=face(x,y)+d
            dx=(x-45)*.19
            dy=(y-111)*.28
            def delta(dx,dy):
                return (s*dx,dy,face(x+dx,y+dy)-face(x,y))
            keys=morph(s*x,y,z)

            pt((s*x,y,z),color,zone,eyeSize=delta(dx,dy),eyeGap=delta(7,0),**keys)
        def lid(t):
            mid=111+(4.3 if male else 3.2)*t
            r=max(0,1-t*t)**.74
            return mid+(7.1 if male else 9.1)*r,mid-(5.2 if male else 6.7)*r
        def eyegrid(u,v):
            k=2*u-1
            hi,lo=lid(k)
            x=45+26*k
            y=lo+(hi-lo)*v
            eyept(x,y,3.2+2*(1-k*k)*sin(pi*v),shade((.54,.465,.41),1-.35*v-.36*v**3-.44*abs(k)**3))
        grid(23,10,eyegrid)
        def iris(u,v):
            t=2*pi*u
            x=44+sin(t)*(9.2 if male else 10.6)*v
            hi,lo=lid((x-45)/26)
            y=min(hi,max(lo,112+cos(t)*(9.4 if male else 10.7)*v))
            if v<.52: eyept(x,y,6.9,col('100d17'))
            elif v>.88: eyept(x,y,6.6,col('22182a'))
            else:
                striae=1+.16*sin(19*t)+.12*cos(31*t+v)
                eyept(x,y,6.8,shade((1,.96,.87),(.14+1.08*smooth((116-y)/12))*striae),eyes)
        grid(64,12,iris,True)
        for dx,dy,r in [(-s*3.3,3.7,1.85),(s*4,-3,.88)]:
            grid(10,1,lambda u,v:eyept(44+dx+v*cos(2*pi*u)*r,112+dy+v*sin(2*pi*u)*r,9,(1,1,1)),True)
        # Sculpt the upper lid crease and the warm lower lid edge.
        def crease(u,v):
            k=2*u-1
            hi,lo=lid(k)
            lift=sin(pi*u)
            eyept(45+k*26.7,hi+lift*(4.7+v*2.3),2.2+v*.6,shade((.65,.37,.31),.7+v*.6),skin)
        grid(29,3,crease)
        for top in (True,False):
            def lash(u,v):
                k=u*(2.23 if top else 2)-1
                hi,lo=lid(min(1,k))
                y=(hi+max(k-1,0)*27 if top else lo)
                w=(1+(1.7 if male else 3.4)*u)*smooth((1-u)*6) if top else -.98
                eyept(45+26*k,y+(v-.32)*w,8.5 if abs(k)<.44 else 5,col('241725' if top else '6f4147'))
            grid(33,2,lash)
        def eyebrow(u,v):
            x=15+u*67
            y=(124+10*u if male else 130+3*u)+9*sin(pi*u**1.36)
            thick=((6.5 if male else 3.2)+3*(1-u))*smooth((1-u)*3)*smooth(u*11)
            y+=v*thick
            z=face(x,y)+3
            keys=morph(x,y,z)

            pt((s*x,y,z),shade(col('493533'),.5+.44*v+.22*sin(u*77+v*4)),0,(u,v,6),brow=(0,(u-.44)*17,0),**keys)
        grid(55,5,eyebrow)
        for i in range(2 if male else 6):
            def lash_tip(u,v):
                k=.42+i*.108+.175*v
                hi,_=lid(.42+i*.108)
                x=45+26*k
                y=hi+v*(3.4+i*.46)+u*(1-v)*2.1
                eyept(x,y,6.5,col('2b1c27'))
            grid(3,3,lash_tip)
        ellipsoid(s*8,67,face(8,67)+.8,2.65,1.22,1.2,col('7e4341'),0,morph)
    def lips(u,v):
        k=2*u-1
        x=k*(32 if male else 29)
        y=38+(1.5 if male else 2.8)*k*k+1.6*gauss(k,.2)+(v-.5)*(1-k*k)*((12 if male else 16)-2*gauss(k,.16)+1.5*gauss(abs(k)-.27,.19))
        z=face(x,y)+2.2+sin(pi*v)*1.8+gauss(v-.26,.17)*1.25
        c=col('c66a69') if v<.5 else col('984954')
        c=shade(c,.68+.32*(1-k*k)+.22*gauss(v-.3,.1))
        if abs(v-.5)<.055: c=col('592936')
        keys=morph(x,y,z)

        pt((x,y,z),c,plain,(u,v,5),mouth=(x*.28,0,-2.4*abs(k)),**keys)
    grid(53,16,lips)
    finish('VisageM' if male else 'VisageF')

visage(False)
visage(True)

# Spline ribbons with a central ridge and fine specular bands along the strand.
for style in range(1,7):
    begin()
    def lock(points,radius,brightness=1,aspect=.43):
        path=[Vector(p) for p in points]
        samples=interpolate_bezier(*path,13)
        last=None
        for i,p in enumerate(samples):
            t=i/(len(samples)-1)
            tangent=(samples[min(i+1,12)]-samples[max(i-1,0)]).normalized()
            normal=Vector((p.x,(p.y-150)*.48,p.z))
            direct=normal.normalized() if last is None else last
            side=tangent.cross(direct).normalized()
            front=side.cross(tangent).normalized()
            last=front
            r=radius*(.014+.986*sin(pi*(t**.74))**.73)
            base=len(v)
            for j in range(10):
                u=2*pi*j/10
                q=p+side*(r*sin(u))+front*(aspect*r*cos(u)*(1+.115*sin(3*u+t)))
                light=(.15+.47*max(0,cos(u))+.24*gauss(j-1,.5)+.19*gauss(t-.38,.13))*(1-.42*t)*brightness
                pt(tuple(q),shade((1,.94,.88),light),hair,((sin(u)+1)*.5,t,2))
                k=(j+1)%10
                if i: faces.append((base+j-10,base+j,base+k,base+k-10))
    def cap(u,v):
        t=u*2*pi
        phi=(1-v)*(1.84-.71*cos(t))
        pt((121*sin(phi)*sin(t),152+140*cos(phi),138*sin(phi)*cos(t)-5),(.39,.37,.42),hair)
    grid(36,15,cap,True)
    # Finer strands overlap the part and break up the outline of the crown.
    for j in range(-3,4):
        side=j/3
        lock([(-26,269,8),(-38+side*32,309,29),(73*side,291,-60),(104*side,212,-91)],13,1.03+.12*cos(j),.58)
    # flow from a side part to the nape
    for i in range(26):
        t=1.04+4.2*i/25
        x,z=sin(t),cos(t)
        end=(40,24,-26,-125,73,52)[style-1]+sin(i*5)*11
        lock([(10,276,10),(167*x,304,194*z),(133*x,112,139*z),(123*x,end,148*z-(42 if style==4 else 0))],
             27+cos(i*3)*4,.9+.23*sin(i*4))
    for s in [-1,1]:
        for j in range(3):
            end=(80,33,1,-77,90,24)[style-1]+j*10
            lock([(0,271,5),(129*s,276,94-j*18),(114*s,119,43+j*15),((92+j*7)*s,end,42+j*22)],22-j*3,1+.12*j)
        if style in [4,6]:
            for j in range(6):
                lock([(s*89,184,-58),(s*(202-j*8),151,-86),(s*(86+j*12),-44,-143+j*9),(s*(183-j*6),-152-j*14,-130+j*13)],38,.82+j*.04,.72)
            if style==6:
                ellipsoid(s*133,154,-83,36,16,37,gold)
    if style==2:
        ellipsoid(0,264,-91,66,66,72,(.67,.59,.56),hair)
        for j in range(8):
            lock([(j*5-20,287,-83),(j*11-38,312,-230),(j*13-40,36,-158),(j*18-69,-116,-239)],34,.91+j*.03)
        ellipsoid(0,261,-102,72,12,69,gold)
    for j in range(-6,7):
        k=j/6
        s=-1 if k<0 else 1
        if style==5:
            lock([(k*107,164+abs(k)*34,120-60*k*k),(k*129,246,163-78*k*k),
                  (k*112-33,307,105),(k*82-69,275+25*cos(4*j),-46)],25,1.08+.24*sin(j*3))
        elif style==2:
            lock([(k*109,188+12*cos(3*k),122-56*k*k),(k*147,278,144-100*k*k),
                  (k*112,322,8),(k*69,274+27*sin(j),-104)],20,.99+.23*sin(j*3))
        elif style==3:
            lock([(21*k-20,278,3),(k*92-36,312,130),(k*116-20,194,162-68*k*k),
                  (k*103+33,159+16*cos(5*k)+sin(4*j)*9,141-62*k*k)],18,1.02+.24*cos(j*7))
        else:
            part=49 if style==1 else -23
            end=124+abs(k)*24 if style==1 else 188-75*abs(k)
            lock([(part,276,17),(part*.7+82*k,297,148-44*k*k),
                  (k*138,177,177-107*k*k),(k*106+(-59 if style==1 else 30*s),end+13*sin(7*j),139-66*k*k)],23,1.05+.19*sin(j*5))
    for s in (-1,1):
        for j in range(3):
            # Fine, uneven wisps over the temples, tucked behind the fringe.
            lock([(s*49,256,53),(s*(114+j*4),243,102),(s*(89+j*3),128,103),
                  (s*(80+j*8),74+j*17+(37 if style==5 else 0),89-j*4)],4.7-j*.7,1.18)
    # Split the silhouette with individually swept, tapered secondary locks.
    for j in range(19):
        k=j/9-1
        s=-1 if k<0 else 1
        fringe=131+34*abs(k)+13*sin(j*19)
        if style in (1,3,4,6):
            part=52 if style==1 else -24
            finish_x=k*108+(-48 if style==1 else 29*s if style!=3 else 17)
            if style==3: fringe+=16
            if style in (4,6): fringe+=41-96*abs(k)
            lock([(part,267,11),(k*72+part,308,138-45*k*k),
                  (k*123-14,196,192-73*k*k),(finish_x,fringe,142-65*(finish_x/121)**2)],4+2.6*sin(j*3),1.15+.22*cos(j),.38)
        else:
            lock([(k*104,171+19*k*k,121-51*k*k),(k*149,238,177-78*k*k),
                  (k*135-31,322,82),(k*76-62,247+33*sin(j*3),-90)],6+3*cos(j),1.2,.39)
    finish('hair'+str(style))

header=json.dumps(meta,separators=(',',':')).encode()
header+=b' '*((-len(header))%4)
(root/'assets/models/avatars.bin').write_bytes(struct.pack('<I',len(header))+header+data)
scene.world=bpy.data.worlds.new('Studio')
scene.world.color=(.055,.075,.11)
scene.render.engine='CYCLES'
scene.cycles.samples=5
scene.render.resolution_x=560
scene.render.resolution_y=680
scene.render.resolution_percentage=100
scene.render.filepath=str(out/'studio-portraits.png')
def aim(o,target):
    o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(.38,-1.95,.18))
scene.camera=bpy.context.object
scene.camera.data.type='ORTHO'
scene.camera.data.ortho_scale=.76
aim(scene.camera,(0,0,.015))
for p,energy in [((-1,-1,2),88),((1,-1,.2),35),((0,1,1),100)]:
    bpy.ops.object.light_add(type='AREA',location=p)
    lamp=bpy.context.object
    lamp.data.energy=energy
    lamp.data.size=2
    aim(lamp,(0,0,0))
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Afterwish-portraits.blend'),compress=True)
bpy.ops.render.render(write_still=True)
