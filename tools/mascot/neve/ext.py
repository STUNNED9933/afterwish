import bpy,numpy as np
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath='/tmp/work/neve/n_hs_ingrid.glb')
for o in bpy.data.objects: print(o.name,o.type,o.parent and o.parent.name,[round(x,3) for x in o.scale],len(o.data.vertices) if o.type=='MESH' else '')
arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]; print([ (b.name,[round(x,3) for x in (arm.matrix_world@b.head_local)]) for b in arm.data.bones])
m=[o for o in bpy.data.objects if o.type=='MESH' and len(o.data.vertices)>2000][0]
print(m.data.materials[0].name,[ (n.type,n.image.name if n.type=='TEX_IMAGE' else '') for n in m.data.materials[0].node_tree.nodes])
me=m.data; me.calc_loop_triangles(); P=np.array([m.matrix_world@v.co for v in me.vertices]); uv=np.empty(len(me.loops)*2); me.uv_layers.active.data.foreach_get('uv',uv); uv=uv.reshape(-1,2)
T=np.array([t.loops[:] for t in me.loop_triangles]); V=np.array([l.vertex_index for l in me.loops]); N=np.array([v.normal for v in me.vertices])
im=[i for i in bpy.data.images if i.size[0]>0][0]; im.filepath_raw='/tmp/work/neve/base.png'; im.file_format='PNG'; im.save()
np.savez('/tmp/work/neve/geo.npz',P=P,uv=uv,T=T,V=V,N=N); print(P.min(0),P.max(0),uv.min(0),uv.max(0))
print(m.data.color_attributes.keys(), [a.name for a in bpy.data.actions])
