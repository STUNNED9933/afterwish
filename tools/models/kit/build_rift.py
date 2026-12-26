# (2.68.0) The Echo Rift's own things: a glint (a small cut stone to run through) and a spire of its gates. python3 tools/models/kit/build_rift.py assets/models
import bpy, math, random, sys
OUT = sys.argv[-1]
def lin(h): return tuple((lambda v: v/12.92 if v <= .04045 else ((v+.055)/1.055)**2.4)(int(h[i:i+2], 16)/255) for i in (0, 2, 4))
def mat(name, col, rough, glow, gc=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF'].inputs
    b['Base Color'].default_value = (*lin(col), 1); b['Roughness'].default_value = rough; b['Metallic'].default_value = .1
    b['Emission Color'].default_value = (*lin(gc or col), 1); b['Emission Strength'].default_value = glow; return m
def stone(rings, n, m, bev, loc=(0, 0, 0), rot=(0, 0, 0), twist=0, jit=0):
    """A cut stone: rings of (radius, height), a point at each end where the radius is 0."""
    v, f, idx = [], [], []
    for k, (r, z) in enumerate(rings):
        if r == 0: idx.append([len(v)]); v.append((0, 0, z)); continue
        row = []
        for i in range(n):
            a = i/n*math.tau + twist*k; q = r*(1+random.uniform(-jit, jit)); row.append(len(v)); v.append((math.cos(a)*q, math.sin(a)*q, z+random.uniform(-jit, jit)*.3))
        idx.append(row)
    for a, b in zip(idx, idx[1:]):
        for i in range(n):
            j = (i+1) % n
            if len(a) == 1: f.append((a[0], b[j], b[i])[::-1])
            elif len(b) == 1: f.append((a[i], a[j], b[0]))
            else: f.append((a[i], a[j], b[j], b[i]))
    if len(idx[0]) > 1: f.append(tuple(idx[0])[::-1])
    me = bpy.data.meshes.new('s'); me.from_pydata(v, [], f); me.materials.append(m); o = bpy.data.objects.new('s', me); o.location = loc; o.rotation_euler = rot; bpy.context.collection.objects.link(o)
    if bev: b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 1; b.limit_method = 'ANGLE'; b.angle_limit = .3; me.materials.append(EDGE); b.material = 1
    return o
def save(name):
    bpy.ops.object.select_all(action='SELECT'); bpy.context.view_layer.objects.active = bpy.context.selected_objects[0]; bpy.ops.object.convert(target='MESH'); bpy.ops.object.join(); o = bpy.context.object
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    # colours into the corners (one material: it is drawn many times over)
    ca = o.data.color_attributes.new('Color', 'BYTE_COLOR', 'CORNER'); random.seed(3)
    for p in o.data.polygons:
        c = COL[o.data.materials[p.material_index].name]; k = random.uniform(.82, 1.12)
        for li in p.loop_indices: ca.data[li].color = (*[min(1, x*k) for x in c], 1)
    o.data.color_attributes.active_color = ca; o.data.color_attributes.render_color_index = 0
    one = bpy.data.materials.new('rift'); one.use_nodes = True; b = one.node_tree.nodes['Principled BSDF']; a = one.node_tree.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Color'; one.node_tree.links.new(a.outputs['Color'], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .22; b.inputs['Emission Color'].default_value = (1, 1, 1, 1); b.inputs['Emission Strength'].default_value = .1
    o.data.materials.clear(); o.data.materials.append(one)
    for p in o.data.polygons: p.material_index = 0
    bpy.ops.export_scene.gltf(filepath=f'{OUT}/{name}.glb', export_format='GLB', use_selection=True, export_yup=True, export_apply=True, export_vertex_color='ACTIVE'); print(name, len(o.data.polygons), 'faces')
COL = {'glint': lin('7fd4ff'), 'edge': (1, 1, 1), 'spire': lin('7a4ce0'), 'rock': lin('3c3450')}
for name in ('q_glint', 'q_riftspire'):
    bpy.ops.wm.read_factory_settings(use_empty=True); random.seed(8)
    EDGE = mat('edge', 'ffffff', .1, 1)
    if name == 'q_glint':
        stone([(0, -1), (.4, -.18), (.46, .1), (.3, .5), (0, .82)], 6, mat('glint', '7fd4ff', .1, 1), .045)
    else:
        S, R = mat('spire', '7a4ce0', .2, 1), mat('rock', '3c3450', .8, 0)
        for x, y, h, r, a, b in [(0, 0, 2.5, .34, .05, .02), (.42, .12, 1.6, .25, .2, .28), (-.4, -.08, 1.8, .26, -.12, -.24), (.12, -.34, 1.1, .2, .34, .1), (-.16, .32, 1.25, .2, -.3, -.1)]:
            stone([(r*.8, -.2), (r, h*.35), (r*.86, h*.74), (0, h)], 6, S, .03, (x, y, 0), (a, b, random.random()*3), .06, .06)
        for i in range(7): t = i/7*math.tau; stone([(.2, -.15), (.26, .06), (.16, .26), (0, .34)], 5, R, 0, (math.cos(t)*.55, math.sin(t)*.42, -.04), (random.uniform(-.4, .4), random.uniform(-.4, .4), t), 0, .16)
    save(name)
