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
    # Heads and hair share the new shorter neck. Leave the animation
    # skeleton intact so the original clips and weapons still match.
    if not raw:
        for i,(x,y,z) in enumerate(v):
            v[i]=(x,y-32,z)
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
        # Compress the raised back straps under the shoulder wrap. Fade out
        # below the hem and at the arm sockets so sleeves keep their volume.
        depth=hx-x
        tuck=smooth((y-hy+.21)/.11)*smooth((.245-abs(z-hz))/.1)
        x+=max(0,depth-.086)*tuck*.72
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
        back=smooth((.19-cos(phi))/.77)*(1-smooth((t-.63)/.32))
        z-=back*(58 if frame=='m' else 43)
        x*=1+.09*back
        y+=back*8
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
    # Raised, lined collar. The back rises into the hairline; overlap
    # the mantle rather than leaving gaps when the head turns.
    piping=[(-73,97,90,'211b2b'),(-44,86,82,'332334'),(-28,76,73,'593644'),
            (-25,76,72,'c28f53'),(-22,75,71,'f5cc80'),(-20,73,69,'231828'),
            (-9,69,65,'3d2836'),(-6,70,66,'684856'),(-4,71,66,'c8945c'),
            (-1,71,66,'ffc679'),(1,67,64,'523332'),(-3,62,59,'1c1724'),
            (-13,54,54,'261b2b'),(-21,35,32,'191221')]
    def collar(u,t):
        y,w,d,c=piping[round(t*(len(piping)-1))]
        a=2*pi*u
        x=w*sin(a)
        z=d*cos(a)-6
        y+=(-17*cos(a)-9*max(0,cos(a)-abs(sin(a))*1.2))*smooth(t*3)
        pt((x,y,z),col(c))
        k=.27+.63*smooth(t*1.45)
        weights.append([(bone_ids['Spine02'],1-k),(bone_ids['NeckTwist02'],k)])
    grid(72,len(piping)-1,collar,True)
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
        # Keep the original face and its UVs. Fit the integrated donor hair
        # inside the groom using a smooth falloff above the brows and ears.
        side_mask=smooth((ax-49)/28)*smooth((y-83)/39)
        crown=smooth((y-122)/28)
        side_mask=max(side_mask,smooth((ax-43)/23)*smooth((y-102)/27))
        rear=smooth((-z-19)/50)
        shell=max(crown,side_mask,rear)
        scale_down=1-.24*shell
        x*=scale_down
        z*=1-.44*shell
        y-=max(0,y-135)*.48*shell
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
        if not male and z < -117: return False
        if y>52: return abs(x)<114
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
        r=(43 if male else 39)+22*(1-t)**4+8*t**3
        pt((r*sin(a),t*170-67,r*cos(a)-7),shade((1,.88,.81),.36+.39*gauss(t-.36,.20)),skin)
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

# Groom each cut from the crown down. A continuous underlayer closes the
# Tripo hairline at the temples and nape even when seen from below.
def hairstyle(style):
    begin()
    def lock(points,radius,brightness=1,aspect=.43,blunt=0):
        path=[Vector(p) for p in points]
        samples=interpolate_bezier(*path[:4],16)
        for index in range(3,len(path)-1,3):
            samples.extend(interpolate_bezier(*path[index:index+4],16)[1:])
        end=len(samples)-1
        last=None
        for i,p in enumerate(samples):
            t=i/end
            tangent=(samples[min(i+1,end)]-samples[max(i-1,0)]).normalized()
            normal=Vector((p.x,(p.y-136)*.68,p.z+9))
            direct=normal.normalized() if last is None else last
            side=tangent.cross(direct).normalized()
            front=side.cross(tangent).normalized()
            last=front
            r=radius*(.018+.982*sin(pi*t**.74)**.60+blunt*t**4)
            base=len(v)
            for j in range(10):
                u=2*pi*j/10
                q=p+side*(r*sin(u))+front*(aspect*r*cos(u)*(1+.12*sin(3*u+t)))
                light=(.24+.49*max(0,cos(u))+.13*gauss(j-1,.6)+.16*gauss(t-.38,.15))*(1-.32*t)*brightness
                pt(tuple(q),shade((1,.94,.91),light),hair,((sin(u)+1)*.5,t,2))
                k=(j+1)%10
                if i: faces.append((base+j-10,base+j,base+k,base+k-10))
        if blunt: faces.append(tuple(range(base,base+10)))

    def cap(u,t):
        a=u*pi*2
        # Short, shaped sideburns; the neckline follows the occipital bone.
        length=2.46-.45*cos(a)-.80*smooth((cos(a)-.30)/.59)
        length+=.043*sin(9*a)+.026*cos(15*a)
        if style==3: length+=.09
        if style==4: length+=.064*cos(7*a)*max(0,cos(a))
        phi=.001+t*length
        flow=17*a+2.8*sin(phi)*sin(a)+.51*sin(4*a+phi)
        r=sin(phi)*(1+.017*cos(flow)+.009*cos(2*flow))
        w=93 if style==5 else 99
        height=111 if style==5 else 121
        x=w*r*sin(a)
        z=(111 if style==5 else 119)*r*cos(a)-13
        y=132+height*cos(phi)
        light=(.40+.09*cos(flow)+.045*sin(3*flow)+.04*cos(6*flow))*(1-.49*t**3)
        pt((x,y,z),shade((1,.95,.95),light),hair,((1+cos(flow))*.5,t,2))
    grid(112,30,cap,True)

    # Tapered locks overlap around the back. For tied cuts the strands
    # gather towards the fastening, for the bob the ends form a crisp edge.
    for j in range(25):
        a=1.12+4.04*j/24
        x,z=sin(a),cos(a)
        d=sin(j*19.3)
        if style==3:
            ends=22+6*d+15*max(0,-z)
            lock([(x*8,248,z*5),(172*x,253,188*z-14),(108*x,69,125*z-22),(92*x,ends,101*z-21)],22,1+.14*d,.51,.50)
        elif style==4:
            end=-164-80*abs(z)+d*42
            # One continuous ribbon over the crown, out over the collar
            # and back into an S bend. Neighbouring waves vary in phase.
            side=sin(a+.37)
            lock([(x*12,246,-9),(148*x,268+9*d,168*z-31),
                  (110*x,188,133*z-28),(119*x,114,141*z-50),
                  (128*x,40,149*z-72),(164*x+32*side+14*d,30+12*d,108*z-150),
                  (151*x+14*side,-48,107*z-166),(124*x-5*side,-128,103*z-182),
                  (110*x-24*side+12*d,end+47,142*z-127),(155*x+28*d,end,127*z-146)],27,.93+.20*d,.58)
        elif style==2:
            lock([(x*32,25+abs(x)*42+13*d,z*57-17),(128*x,86,163*z-38),(130*x,221,143*z-74),(x*27,249,-76)],18,1+.18*d,.40)
        elif style==6:
            s=1 if x>0 else -1
            lock([(x*34,27+abs(x)*52+d*14,55*z-20),(103*x,64,162*z-37),(151*x,186,144*z-44),(s*89,192,-65)],19,.93+.11*d)
        elif style==5:
            lock([(x*22,215,z*30),(119*x,252,150*z-28),(129*x,108,157*z-14),(46*x-14,22+21*d+24*abs(x),63*z-22)],14,.84+.09*d,.35)
        else:
            lock([(-22,236,-9),(159*x,297,178*z-19),(99*x,114,114*z-26),(109*x-25,42+26*d+22*sin(2*a),96*z-41)],24,1+.18*d,.50)

    if style==1:
        # Off-centre part and a long, diagonal fringe.
        for j in range(13):
            k=j/12
            lock([(-78,201,26),(-89+65*k,279,153),(114*k+42,208,134-74*k),(49+70*k,109+80*k+9*sin(4*j),100-81*k)],23-4*k,.93+.22*cos(j*2))
        for j in range(5):
            lock([(-52,223,5),(-99,257,46+j*13),(-106,171,72-j*7),(-112+j*6,89+14*j,46-j*5)],17,.83+.05*j)
    elif style==2:
        # Coiled topknot, double gold band and loose temple pieces.
        for j in range(-6,7):
            k=j/6
            lock([(81*k,171-36*k*k+6*sin(5*j),90-38*k*k),(114*k,236,130-56*k*k),(78*k,273,-31),(25*k,247,-96)],19,.99+.16*cos(j))
        ellipsoid(0,266,-73,61,55,59,(.49,.45,.40),hair)
        for j in range(16):
            a=j*pi/8
            lock([(27*sin(a),229,-73+27*cos(a)),(93*sin(a+.55),242,-73+90*cos(a+.55)),(73*sin(a+1.4),331,-73+73*cos(a+1.4)),(7*sin(a),315,-73)],19,1+.14*sin(7*a),.68)
        for y in [231,239]: ellipsoid(0,y,-74,53,6,52,gold)
        for s in (-1,1):
            for j in range(3): lock([(s*56,210,45),(s*102,182,93),(s*(103-j*5),113,35),(s*(74+j*6),39+14*j,72)],8-j,1.08)
    elif style==3:
        # Graduated blunt bangs, shaped ends just below the jaw.
        for j in range(-8,9):
            k=j/8
            lock([(-17,239,-9),(88*k,265,121),(100*k,186,119-47*k*k),(83*k+9,143-19*k*k+3*sin(j*5),102-38*k*k)],14,.98+.14*cos(5*j),.45,.38)
        for s in (-1,1):
            for j in range(4):
                lock([(s*28,238,17),(s*116,233,89),(s*108,104,67-j*8),(s*(76+j*5),19+j*5,74-j*8)],15,.93+.07*j,.50,.48)
    elif style==4:
        # Open centre part with waves falling in front of the shoulders.
        for s in (-1,1):
            for j in range(6):
                lock([(s*2,221,59),(s*80,268-j*4,126-j*4),(s*(122-j*3),155,85-j*10),(s*91,43-j*8,78-j*9)],22,.91+.14*sin(j))
            for j in range(4):
                lock([(s*82,195,72),(s*(121-j*5),93,63),(s*86,13,163),(s*(122+j*6),-72-j*14,179-j*4)],16,.95+.1*j,.65)
    elif style==5:
        # A lifted, short crest and close tapered sides.
        for j in range(-8,9):
            k=j/8
            lock([(80*k,154-29*k*k+6*cos(j*3),84-39*k*k),(103*k,219,132-71*k*k),(96*k+13,279,52),(66*k+39,224+19*cos(j*4)-48*k*k,-98+22*sin(j*3))],19,1+.18*cos(j*4),.58)
    else:
        for j in range(-6,7):
            k=j/6
            lock([(12,243,12),(76*k,261,124),(120*k,182,131-62*k*k),(70*k+(20 if j>=0 else -20),128+31*abs(k),98-59*k*k)],17,.99+.14*cos(j*5))
        for s in (-1,1):
            for j in range(10):
                a=j*pi/5
                lock([(s*97,181,-67),(s*(192+52*cos(a)),253,-66+63*sin(a)),(s*(123+48*cos(a)),43,-169+62*sin(a)),(s*(176+21*cos(a)), -107+34*sin(3*a),-151+33*sin(a))],28,1+.2*sin(a),.77)
            ellipsoid(s*105,190,-66,23,28,29,gold)
            ellipsoid(s*107,190,-43,13,17,11,(.85,.92,1),eyes)
    finish('hair'+str(style))

for style in range(1,7): hairstyle(style)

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
scene.render.filepath=str(out/'studio-hair.png')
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
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Afterwish-Hair.blend'),compress=True)
bpy.ops.render.render(write_still=True)
