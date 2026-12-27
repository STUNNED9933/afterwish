"""python -I tools/models/kit/src/frombust.py <head.glb> <name> : a head made on its own (Tripo, head only) into RAW, laid out as unpack.mjs lays out a whole hero's, for hero_own.py. (2.74.0)
Turned to face front, sized by its own height; hero_own.py measures and sets it from the places named in HEADS."""
import json, struct, sys, os, io, numpy as np
from PIL import Image
src, name = sys.argv[1:3]; turn = sys.argv[3] if len(sys.argv) > 3 else '+x'; mm = float(sys.argv[4]) if len(sys.argv) > 4 else 426.; RAW = os.environ.get('RAW', '/tmp/work/graft')
b = open(src, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20+n]); D = b[28+n:]
def acc(i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]; t = {5126: '<f4', 5125: '<u4', 5123: '<u2'}[a['componentType']]; o = v.get('byteOffset', 0)+a.get('byteOffset', 0); assert not v.get('byteStride') or v['byteStride'] == k*np.dtype(t).itemsize
    return np.frombuffer(D, t, a['count']*k, o).reshape(-1, k) if k > 1 else np.frombuffer(D, t, a['count'], o)
p = j['meshes'][0]['primitives'][0]; P, uv, T = acc(p['attributes']['POSITION']).astype(float), acc(p['attributes']['TEXCOORD_0']).astype(float), acc(p['indices']).reshape(-1, 3)
def thin(P, uv, T, share, face):
    """fewer triangles in the hair and the back of the head (its paint keeps its places); the face as it is"""
    import bpy, bmesh
    me = bpy.data.meshes.new('h'); me.from_pydata(P.tolist(), [], T.tolist()); l = me.uv_layers.new(name='u'); l.data.foreach_set('uv', uv[T.ravel()].ravel()); o = bpy.data.objects.new('h', me); bpy.context.collection.objects.link(o)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bm.to_mesh(me); bm.free(); C = np.array([v.co[:] for v in me.vertices]); g = o.vertex_groups.new(name='g')
    for i in np.where(~face(C))[0]: g.add([int(i)], 1., 'REPLACE')
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = share; m.vertex_group = 'g'; m.vertex_group_factor = 1.; m.use_collapse_triangulate = True; bpy.context.view_layer.update(); e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles()
    U = np.zeros(len(e.uv_layers[0].data)*2); e.uv_layers[0].data.foreach_get('uv', U); U = U.reshape(-1, 2); C = np.array([v.co[:] for v in e.vertices]); L = np.array([t.loops[:] for t in e.loop_triangles]); W = np.array([t.vertices[:] for t in e.loop_triangles])
    k = np.concatenate([W.reshape(-1, 1), np.round(U[L.ravel()]*65536)], 1); _, a, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); return C[W.ravel()[a]], U[L.ravel()[a]], inv.reshape(-1, 3)
X = {'+z': P, '+x': np.stack([-P[:, 2], P[:, 1], P[:, 0]], 1), '-z': P*[-1, 1, -1], '-x': np.stack([P[:, 2], P[:, 1], -P[:, 0]], 1)}[turn]*mm/1000   # right, up, front
if len(sys.argv) > 5: X, uv, T = thin(X, uv, T, float(sys.argv[5]), lambda C: (np.abs(C[:, 0]) < .075*mm/426) & (C[:, 2] > .02) & (C[:, 1] < (.35-.5+.31)*mm/1000*1.) & (C[:, 1] > -.12*mm/426))
Q = np.stack([X[:, 2], X[:, 1], -X[:, 0]], 1)   # ras.get's own turn, undone
H = [0., -.13*mm/426, 0.]; json.dump(dict(bones=[['Head', H]], tris=T.ravel().tolist(), position=Q.tolist(), uv=uv.tolist(), skinIndex=[[0, 0, 0, 0]]*len(Q), skinWeight=[[1, 0, 0, 0]]*len(Q)), open(f'{RAW}/{name}.json', 'w'))
v = j['bufferViews'][j['images'][0]['bufferView']]; o = v.get('byteOffset', 0); im = Image.open(io.BytesIO(D[o:o+v['byteLength']])).convert('RGB'); im.save(f'{RAW}/{name}.webp', quality=96); print(name, len(P), 'points', len(T), 'triangles', im.size, 'box', X.min(0).round(3), X.max(0).round(3))
