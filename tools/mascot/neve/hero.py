# Neve standing, for the What's new page: python3 hero.py out.png
import bpy,math,sys,os
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.samples=96; s.cycles.use_denoising=True; s.render.film_transparent=True; s.view_settings.view_transform='Standard'
bpy.ops.import_scene.gltf(filepath='/tmp/work/neve2/neve_p.glb')
arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]
for o in bpy.data.objects:
    if o.name.startswith('Ico'): o.hide_render=True
arm.rotation_mode='XYZ'
act=[a for a in bpy.data.actions if a.name.startswith(sys.argv[2])][0]; arm.animation_data_create(); 
for t in arm.animation_data.nla_tracks: t.mute=True
arm.animation_data.action=act
try: arm.animation_data.action_slot=act.slots[0]
except Exception as e: print(e)
f0,f1=act.frame_range; s.frame_set(int(f0+(f1-f0)*float(sys.argv[3])))
arm.rotation_euler=(0,0,math.radians(float(sys.argv[4])))
w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.42,.5,.8,1); w.node_tree.nodes['Background'].inputs[1].default_value=.75
def light(e,loc,col,size):
    l=bpy.data.lights.new('l','AREA'); l.energy=e; l.color=col; l.size=size; o=bpy.data.objects.new('l',l); o.location=loc; o.rotation_euler=(Vector((0,0,.7))-Vector(loc)).to_track_quat('-Z','Y').to_euler(); s.collection.objects.link(o)
light(70,(-1.6,-2.4,2.4),(1,.93,.84),1.2); light(60,(2.2,1.6,1.9),(.55,.7,1),.8); light(25,(-2.2,1.4,1.2),(1,.7,.45),.6)
c=bpy.data.cameras.new('c'); c.lens=float(os.environ.get("LENS","70")); co=bpy.data.objects.new('c',c); s.collection.objects.link(co); s.camera=co; co.location=(0,-4.3,.92); co.rotation_euler=((Vector((0,0,float(os.environ.get("AIM",".60"))))-co.location).to_track_quat('-Z','Y')).to_euler()
s.render.resolution_x=int(os.environ.get('RX','640')); s.render.resolution_y=int(os.environ.get('RY','1200')); s.render.resolution_percentage=int(os.environ.get('PC','100')); s.render.filepath=sys.argv[1]; bpy.ops.render.render(write_still=True)
