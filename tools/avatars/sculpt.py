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

def finish(name, raw=None, atlas_name=None):
    accessory=not raw and not atlas_name
    if accessory:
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
            if accessory: delta=tuple(x*k for x,k in zip(delta,(.735,.826,.825)))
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
    if raw or atlas_name:
        layer=mesh.uv_layers.new(name='Face' if atlas_name else 'Costume')
        for loop in mesh.loops:
            u,t,kind=surfaces[loop.vertex_index]
            if kind in (1,3): layer.data[loop.index].uv=(u,1-t)
        tex=tree.nodes.new('ShaderNodeTexImage')
        tex.image=bpy.data.images.load(str(out/(name+'.webp')),check_existing=True)
        tex.image.pack()
        mask=mesh.color_attributes.new('Paint','FLOAT_COLOR','POINT')
        mask.data.foreach_set('color',np.array([(float(s[2] in (1,3)),0,0,1) for s in surfaces],np.float32).ravel())
        region=tree.nodes.new('ShaderNodeVertexColor')
        region.layer_name='Paint'
        blend=tree.nodes.new('ShaderNodeMixRGB')
        tree.links.new(region.outputs['Color'],blend.inputs[0])
        tree.links.new(vertex.outputs['Color'],blend.inputs[1])
        tree.links.new(tex.outputs['Color'],blend.inputs[2])
        tree.links.new(blend.outputs[0],tree.nodes.get('Principled BSDF').inputs['Base Color'])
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

# Original Tripo topology and UV islands, with local subdivisions for the
# morph controls. Every face triangle comes from the corresponding GLB.
def tripo_head(male):
    name='VisageM' if male else 'VisageF'
    src=json.loads((out/(name+'.json')).read_text())
    image=bpy.data.images.load(str(out/(name+'.webp')))
    w,h=image.size
    pixels=np.array(image.pixels[:]).reshape(h,w,4)
    begin()
    hx,hy,hz=dict(src['bones'])['Head']
    center,chin,depth=(17,37,37) if male else (16,25,0)
    scale=.95 if male else 1.04
    original=[((z-hz)*1000-center,(y-hy)*1000-chin,(x-hx)*1000-depth) for x,y,z in src['position']]
    cache={}
    def vertex(ids):
        # A sorted quartet identifies corners, quarter edges and internal points.
        key=tuple(sorted(ids))
        if key in cache: return cache[key]
        cache[key]=len(v)
        x,y,z=[sum(original[i][k] for i in ids)/4 for k in range(3)]
        u,t=[sum(src['uv'][i][k] for i in ids)/4 for k in range(2)]
        rgb=pixels[int((1-t)*h)%h,int(u*w)%w,:3]
        ax=abs(x)
        side=1 if x>0 else -1
        eye_y=108 if male else 95
        gap=37 if male else 40
        dx=ax-gap
        dy=y-eye_y
        front=smooth((z-29)/42)
        eye=gauss(dx,24)*gauss(dy,14)*front
        nose=gauss(x,14)*gauss(y-(64 if male else 55),26)*front
        lip=gauss(x,28)*gauss(y-(39 if male else 34),13)*front
        mandible=gauss(y-32,36)*smooth((ax-8)/28)*smooth((z+21)/65)
        temple=gauss(y-86,28)*smooth((ax-54)/19)*gauss(z,47)
        arch=gauss(dx,27)*gauss(dy-15,10)*front
        keys=dict(jaw=(x*.155*mandible,0,0),eyeSize=(side*dx*.32*eye,dy*.48*eye,eye*1.4),
            eyeGap=(side*6.2*eye,0,0),brow=(0,(dx*.39+2)*arch,arch),
            nose=(x*.13*nose,0,10*nose),mouth=(x*.37*lip,0,lip),
            ears=(side*19*temple,temple*10,0))
        # Keep the painted fringe and scalp. Sweep, lift or shorten their own
        # vertices. For the mage, gather the original long tail behind the nape.
        crown=smooth((y-135)/89)
        locks=smooth((ax-53)/35)*smooth((y-58)/53)
        back=smooth((-z-44)/64)
        tail=0 if male else smooth((-z-103)/29)
        tuck=tail*max(0,195-y)
        tip=tail*smooth((170-y)/124)
        y+=tuck*.66
        z+=tail*max(0,-z-114)*.69+tip*76
        x-=tail*(.26*x)+tip*.65*x
        y-=crown*max(0,y-215)*(.32 if male else .62)
        keys.update(hair1=(27*crown+locks*6,9*crown,12*crown),
            hair2=(-x*.09*crown,30*crown-.53*tuck,-20*crown-34*tail-78*tip),
            hair3=(side*locks*6,-36*locks-19*back,-5*crown),
            hair4=(side*locks*11,-58*locks-30*back-.85*tuck,-12*back-89*tip),
            hair5=(-.125*x*crown, -23*crown+12*back,-.13*z*crown),
            hair6=(side*locks*8,14*crown,0))
        # Lift the chin to compensate for the donor rig's resting head pitch.
        angle=.06 if male else .12
        pt((x*scale,(y+angle*z)*scale+14,(z-angle*(y-96))*scale+6),tuple(rgb**2.2),plain,(u,t,3),**keys)
        return cache[key]
    def split(a,b,c,n):
        if n==0:
            faces.append((vertex(a),vertex(b),vertex(c)))
            return
        ab,bc,ca=a[::2]+b[::2],b[::2]+c[::2],c[::2]+a[::2]
        split(a,ab,ca,n-1)
        split(b,bc,ab,n-1)
        split(c,ca,bc,n-1)
        split(ab,bc,ca,n-1)
    # Crop below the mandible, excluding the original scarf, collar and torso.
    def keep(p):
        x,y,z=p
        if not male and z < -143 and abs(x)<75: return y>-20
        if y>52: return abs(x)<122
        if not male and abs(x)<38 and z>5: return y>-12
        if z>49 and abs(x)<67: return y>-8
        if not male: return y>19 and abs(x)<62 and z>-34
        return y>18 and abs(x)<77 and z>(-141 if male else -109)
    # UV seams are split in the GLB. Weld only for the smoothing stencil so
    # the two sides stay coincident without altering their texture coordinates.
    def position_id(p):
        return tuple(round(a,3) for a in p)
    group={}
    weld=[group.setdefault(position_id(p),len(group)) for p in original]
    source=[tri for tri in zip(*[iter(src['tris'])]*3) if all(keep(original[i]) for i in tri)]
    neighbours={}
    for j,tri in enumerate(source):
        for i in tri: neighbours.setdefault(weld[i],[]).append(j)
    todo=set(range(len(source)))
    count=0
    while todo:
        stack=[todo.pop()]
        component=[]
        while stack:
            tri=source[stack.pop()]
            component.append(tri)
            for i in tri:
                for j in neighbours[weld[i]]:
                    if j in todo:
                        stack.append(j)
                        todo.remove(j)
        if len(component)<8: continue
        for a,b,c in component:
            split([a]*4,[b]*4,[c]*4,2)
            count+=1
    verts,ids=np.unique(np.round(np.array(v),4),axis=0,return_inverse=True)
    ids=ids.ravel()
    tri=ids[np.array(faces)]
    edges=np.concatenate([tri[:,[0,1]],tri[:,[1,2]],tri[:,[2,0]]])
    edges=np.unique(np.concatenate([edges,edges[:,::-1]]),axis=0)
    a,b=edges.T
    degree=np.bincount(a,minlength=len(verts)).clip(min=1)[:,None]
    strength=np.where((verts[:,2]>49)&(verts[:,1]<165),.56,.34)[:,None]
    for _ in range(7):
        dest=np.zeros_like(verts)
        np.add.at(dest,a,verts[b])
        verts+=strength*(dest/degree-verts)
    v[:]=verts[ids].tolist()
    print(name,'source triangles',count,'vertices',len(v))
    # The donor necklines are open. Overlap their cut edges from inside with
    # a rounded nape under the hair, keeping the original jaw and face intact.
    def nape(u,t):
        a=u*2*pi
        phi=(t-.5)*pi
        r=cos(phi)
        x=(62 if male else 67)*sin(a)*r
        z=(70 if male else 71)*cos(a)*r-(39 if male else 36)
        y=123+90*sin(phi)
        c=.145+.27*smooth((y-15)/126)+.043*sin(a*31+phi*5)
        pt((x,y,z),shade((1,.9,.82),c*.66),hair,((sin(a)+1)*.5,t,2))
    grid(68,38,nape,True)
    # An inset neck joins the skinned outfit under the jaw.
    def neck(u,t):
        a=u*2*pi
        r=(45 if male else 40)+13*(1-t)**4+8*t**3
        pt((r*sin(a),t*205-91,r*cos(a)-7),shade((1,.88,.81),.49+.28*gauss(t-.5,.2)),skin)
    grid(44,20,neck,True)
    finish(name,atlas_name=name)
    meta[name]['source']='spec_windrunner_p' if male else 'mage_p'
    meta[name]['sourceTriangles']=count

tripo_head(False)
tripo_head(True)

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

# Spline ribbons with a central ridge and fine specular bands along the strand.
for style in (2,4,6):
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
    for s in (-1,1):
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
scene.render.filepath=str(out/'studio-tripo.png')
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
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Afterwish-Tripo.blend'),compress=True)
bpy.ops.render.render(write_still=True)
