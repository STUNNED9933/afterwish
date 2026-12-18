"""Afterwish player meshes. Run from repository root after node tools/avatars/unpack.mjs.
Blender 5.3 background mode. Coordinates in the modelling functions are right, up, forward (mm).
The packed game export uses the actual Blender meshes, shape keys, vertex colours and skin weights.
"""
import bpy, json, struct, math
import numpy as np
from math import sin, cos, pi, exp, sqrt
from pathlib import Path
from mathutils import Vector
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
    global v, faces, colors, zones, mods
    v,faces,colors,zones,mods = [],[],[],[],{}

def pt(p,c,zone=0,**keys):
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
            v[i]=(x*.89,y*.966,z*.95)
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
    o.hide_render=name in ('m','hair1','hair2','hair4','hair5','hair6')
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
        pt(((z-hz)*1000,(y-hy)*1000,(x-hx)*1000),tint,dye,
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
    rows=[(-114,237,132,'a47b49'),(-106,238,134,'f5d699'),(-101,239,135,'382d41'),
          (-94,238,135,'231d37'),(-72,232,129,'342b49'),(-67,230,128,'967355'),
          (-62,229,126,'342b49'),(-1,209,111,'231d37'),(4,156,102,'282439'),
          (-19,117,96,'322747'),(-24,83,86,'e8bc72'),(-19,78,80,'fde3aa'),(-27,54,55,'291d31')]
    def mantle(u,t):
        y,w,d,c=rows[round(t*(len(rows)-1))]
        phi=2*pi*u
        x=w*sin(phi)
        y-=max(0,cos(phi)-abs(sin(phi)))*58*(1-t)
        y+=smooth((abs(x)-78)/95)*19
        z=cos(phi)*d+4
        pt((x,y,z),col(c),plain,build=(x*.105,0,z*.08))
        k=smooth((abs(x)-60)/132)
        weights.append([(bone_ids['Spine02'],1-k),(bone_ids[('R' if x>0 else 'L')+'_Clavicle'],k)])
    grid(44,len(rows)-1,mantle,True)
    for d,w,h,c in [(134,28,37,'edbc64'),(140,20,29,'513422'),(144,16,24,'95e2e3')]:
        def brooch(u,v):
            r=1-abs(v*2-1)
            pt((w*sin(u*pi*2)*r,-105+h*(v*2-1),d+10*cos(u*pi*2)*r),col(c),plain,build=(0,0,11))
            weights.append([(bone_ids['Spine02'],1)])
        grid(8,2,brooch,True)
    finish(frame,dict(weights=weights,bones=src['bones']))

for frame in ('f','m'): costume(frame)
begin()
# Cubic interpolation through anatomical sections, from chin to crown.
def curve(arr,x):
    i=next((i for i in range(1,len(arr)) if arr[i][0]>=x),len(arr)-1)
    a,b,c,d=arr[max(0,i-2)],arr[i-1],arr[i],arr[min(i+1,len(arr)-1)]
    t=(x-b[0])/(c[0]-b[0])
    return [b[k]+.5*t*((c[k]-a[k])+t*((2*a[k]-5*b[k]+4*c[k]-d[k])+t*(-a[k]+3*b[k]-3*c[k]+d[k]))) for k in range(1,len(a))]

profile=[(-6,1,96,95),(0,28,110,57),(13,50,117,15),(32,73,117,-33),
 (54,94,119,-65),(81,107,123,-91),(101,109,121,-106),(121,110,119,-112),
 (143,111,124,-118),(171,112,125,-119),(202,109,116,-113),(230,97,104,-99),
 (254,72,78,-70),(269,43,49,-44),(277,1,6,5)]

def face(x,y,dims=None):
    w,f,b=dims or curve(profile,y)
    xx=abs(x)
    z=f-(f-b)*.5*(1-sqrt(max(0,1-(x/w)**2)))
    z+=gauss(xx-55,39)*(gauss(y-87,26)*3-gauss(y-114,17)*4+gauss(y-139,17)*3)
    z+=gauss(x,30)*(gauss(y-35,16)*4-gauss(y-18,6)*2)
    z+=gauss(x,13)*(gauss(y-103,40)*13+gauss(y-76,15)*13+gauss(y-69,8)*2)
    z+=gauss(xx-11,7)*gauss(y-69,9)*4
    return z

def morph(x,y,z):
    t=smooth((y+7)/30)*smooth((94-y)/54)
    return dict(jaw=(x*t*.14,0,0),nose=(0,0,gauss(x,16)*gauss(y-84,27)*7),
        masculine=(x*.04+x*t*.07,-6*smooth((60-y)/45),gauss(y-138,18)*4+gauss(x,20)*gauss(y-80,22)*4))

def face_vertex(u,v):
    t=(u-.5)*pi*2
    y=-6+283*v
    w,f,b=curve(profile,y)
    x=w*sin(t)
    z=face(x,y,(w,f,b)) if cos(t)>0 else (f+b+(f-b)*cos(t))*.5
    xx=abs(x)
    blush=gauss(xx-62,31)*gauss(y-83,21)
    shadow=gauss(xx-46,32)*gauss(y-119,17)
    tone=mix((1,.95,.95),(.89,.41,.41),.43*blush)
    tone=mix(tone,(.55,.26,.27),.65*shadow)
    tone=shade(tone,.66+.34*smooth((y+5)/27))
    pt((x,y,z),tone,skin,**morph(x,y,z))
grid(80,78,face_vertex,True)
# Neck and a turned, embroidered collar bridge the painted garments.
def band(rows,zone):
    for j in range(len(rows)-1):
        def ring(u,v):
            t=2*pi*u
            y,w,d,z,c=rows[j+int(v)]
            pt((w*sin(t),y,d*cos(t)+z),c,zone)
        grid(40,1,ring,True)
band([(-135,73,70,-3,(.55,.5,.49)),(-63,56,58,-2,(.72,.63,.61)),(-10,52,54,1,(.79,.67,.61)),(50,67,69,4,(.65,.58,.5))],skin)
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

for s in [-1,1]:
    def ear(x,y,z):
        return dict(ears=(s*max(0,abs(x)-105)*1.12,max(0,y-86)*.59,0))
    def wing(u,v):
        t=2*pi*u
        x=98+v*44
        y=88+v*v*45
        r=sin(v*pi)**.72
        pt((s*x,y+cos(t)*r*26,3-26*v+sin(t)*r*14),(.96,.77,.73),skin,**ear(s*x,y,0))
    grid(16,12,wing,True)
    ellipsoid(s*110,71,12,7,7,7,gold,0,ear)
    ellipsoid(s*110,54,12,4,12,4,(1,1,1),eyes,ear)
    def eyept(x,y,d,color,zone=0):
        z=face(x,y)+d
        dx=(x-45)*.19
        dy=(y-111)*.28
        def delta(dx,dy):
            return (s*dx,dy,face(x+dx,y+dy)-face(x,y))
        keys=morph(s*x,y,z)
        keys['masculine']=delta(0,-(y-111)*.19)
        pt((s*x,y,z),color,zone,eyeSize=delta(dx,dy),eyeGap=delta(7,0),**keys)
    def lid(t):
        mid=111+4*t
        r=max(0,1-t*t)**.74
        return mid+13*r,mid-9*r
    def eyegrid(u,v):
        k=2*u-1
        hi,lo=lid(k)
        x=45+29*k
        y=lo+(hi-lo)*v
        eyept(x,y,2.6+3*(1-k*k)*sin(pi*v),shade((.98,.94,.91),1-.4*v**4))
    grid(23,10,eyegrid)
    def iris(u,v):
        t=2*pi*u
        x=42+sin(t)*11.35*v
        hi,lo=lid((x-45)/29)
        y=min(hi,max(lo,113+cos(t)*12*v))
        if v<.47: eyept(x,y,7.5,col('191326'))
        elif v>.89: eyept(x,y,7,col('22182a'))
        else: eyept(x,y,7.4,shade((1,1,1),.15+.85*smooth((115-y)/12)),eyes)
    grid(32,12,iris,True)
    for dx,dy,r in [(-s*4,5,2.55),(s*5,-4,1.12)]:
        grid(10,1,lambda u,v:eyept(44+dx+v*cos(2*pi*u)*r,112+dy+v*sin(2*pi*u)*r,9,(1,1,1)),True)
    for top in (True,False):
        def lash(u,v):
            k=u*(2.23 if top else 2)-1
            hi,lo=lid(min(1,k))
            y=(hi+max(k-1,0)*27 if top else lo)
            w=(1+3.7*u)*smooth((1-u)*6) if top else -.98
            eyept(45+29*k,y+(v-.32)*w,8.5 if abs(k)<.44 else 5,col('241725' if top else '6f4147'))
        grid(33,2,lash)
    def eyebrow(u,v):
        x=16+u*64
        y=139+8*sin(pi*u)-3*u
        thick=(3.7+3*(1-u))*smooth((1-u)*3)*smooth(u*11)
        y+=v*thick
        z=face(x,y)+3
        keys=morph(x,y,z)
        keys['masculine']=(0,(v-1)*4,4)
        pt((s*x,y,z),shade(col('513746'),.56+.44*v),0,brow=(0,(u-.44)*17,0),**keys)
    grid(28,3,eyebrow)
    ellipsoid(s*8,67,face(8,67)+.8,2.65,1.22,1.2,col('7e4341'),0,morph)
def lips(u,v):
    k=2*u-1
    x=k*25
    y=38+2.7*k*k+(v-.5)*(1-k*k)*(12.5-2*gauss(k,.16))
    z=face(x,y)+1.8+sin(pi*v)*2
    c=col('c66a69') if v<.5 else col('984954')
    if abs(v-.5)<.06: c=col('672f38')
    keys=morph(x,y,z)
    keys['masculine']=(0,(.5-v)*3,1)
    pt((x,y,z),c,plain,mouth=(x*.28,0,-1.4*abs(k)),**keys)
grid(26,10,lips)
finish('Visage')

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
            r=radius*(.04+.96*sin(pi*(t**.78))**.61)
            base=len(v)
            for j in range(10):
                u=2*pi*j/10
                q=p+side*(r*sin(u))+front*(aspect*r*cos(u))
                light=(.34+.36*max(0,cos(u))+.21*gauss(j-1,.5)+.19*gauss(t-.41,.13))*(1-.5*t)*brightness
                pt(tuple(q),shade((1,.97,1),light),hair)
                k=(j+1)%10
                if i: faces.append((base+j-10,base+j,base+k,base+k-10))
    def cap(u,v):
        t=u*2*pi
        phi=(1-v)*(1.84-.71*cos(t))
        pt((121*sin(phi)*sin(t),152+140*cos(phi),138*sin(phi)*cos(t)-5),(.39,.37,.42),hair)
    grid(36,15,cap,True)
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
            lock([(23*k,275,14),(k*90,307,135),(k*110,194,158-68*k*k),
                  (k*105+13,156+12*cos(5*k)+sin(4*j)*9,144-61*k*k)],20,1.05+.23*cos(j*7))
        else:
            part=49 if style==1 else -23
            end=124+abs(k)*24 if style==1 else 188-75*abs(k)
            lock([(part,276,17),(part*.7+82*k,297,148-44*k*k),
                  (k*138,177,177-107*k*k),(k*106+(-59 if style==1 else 30*s),end+13*sin(7*j),139-66*k*k)],23,1.05+.19*sin(j*5))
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
scene.render.filepath=str(out/'studio.png')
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
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Afterwish.blend'),compress=True)
bpy.ops.render.render(write_still=True)
