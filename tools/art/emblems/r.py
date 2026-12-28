import bpy, sys, math
from mathutils import Vector, Matrix
A=sys.argv[sys.argv.index('--')+1:]
for spec in A:
  name,tilt,k=spec.split(':'); tilt=float(tilt); k=float(k)
  bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f'/tmp/work/em/{name}.glb')
  ms=[o for o in bpy.data.objects if o.type=='MESH']; P=[o.matrix_world@Vector(c) for o in ms for c in o.bound_box]; lo=Vector([min(p[i] for p in P) for i in range(3)]); hi=Vector([max(p[i] for p in P) for i in range(3)]); mid=(lo+hi)/2; d=hi-lo; L=max(d); ax=sorted(range(3),key=lambda i:-d[i])
  print(name,tuple(round(x,2) for x in d))
  up=Vector([1.0 if i==ax[0] else 0 for i in range(3)]); side=Vector([1.0 if i==ax[1] else 0 for i in range(3)]); fwd=side.cross(up)
  S=bpy.context.scene; root=bpy.data.objects.new('r',None); S.collection.objects.link(root)
  M=Matrix((side,up,fwd)).to_4x4(); R=Matrix.Rotation(math.radians(tilt),4,'Z')@Matrix.Rotation(math.radians(-22),4,'Y')@M@Matrix.Translation(-mid)
  for o in ms: o.matrix_world=R@o.matrix_world
  cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); S.collection.objects.link(cam); cam.data.type='PERSP'; cam.data.lens=85; cam.location=(0,0,L*3.6*k); S.camera=cam
  for e,loc,col,sz in ((900,(2.2,2.5,3),(1,.95,.85),1.5),(1500,(-2.6,1.2,-1.6),(1,.72,.35),1),(700,(2.8,-1.5,-1.4),(.5,.7,1),1)):
    l=bpy.data.objects.new('l',bpy.data.lights.new('l','AREA')); l.data.energy=e*L*L*.09; l.data.color=col; l.data.size=sz*L*.6; l.location=Vector(loc)*L*.6; l.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler(); S.collection.objects.link(l)
  w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.3,.34,.45,1); w.node_tree.nodes['Background'].inputs[1].default_value=.7
  S.render.engine='CYCLES'; S.cycles.samples=48; S.cycles.use_denoising=False; S.render.film_transparent=True; S.render.resolution_x=1024; S.render.resolution_y=1536; S.view_settings.view_transform='Standard'; S.render.image_settings.file_format='PNG'; S.render.image_settings.color_mode='RGBA'; S.render.filepath=f'/tmp/work/em/{name}.png'; bpy.ops.render.render(write_still=True)
