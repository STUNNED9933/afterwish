# (2.50.0) Neve's own ways of standing, made on her own bones: python3 pose.py  (neve_f.glb -> neve_p.glb)
import bpy,math
from mathutils import Vector,Matrix,Quaternion
D='/tmp/work/neve2/'; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=D+'neve_f.glb'); C=bpy.context; sc=C.scene; sc.render.fps=30
for o in list(bpy.data.objects):
    if o.name.startswith('Ico'): bpy.data.objects.remove(o)
arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]; B=arm.pose.bones; ad=arm.animation_data
for t in ad.nla_tracks: t.mute=True
base=[a for a in bpy.data.actions if a.name.startswith('idle')][0]; ad.action=base; ad.action_slot=base.slots[0]; sc.frame_set(int(base.frame_range[0])); C.view_layer.update()
REST={b.name:(b.location.copy(),b.rotation_quaternion.copy(),b.scale.copy()) for b in B}
ad.action=None
MW=arm.matrix_world.copy(); up=Vector((0,0,1))
def W(n): return (MW@B[n].matrix).translation.copy()
def reset():
    for b in B: b.rotation_mode='QUATERNION'; l,r,s=REST[b.name]; b.location,b.rotation_quaternion,b.scale=l.copy(),r.copy(),s.copy()
    C.view_layer.update()
def rot(n,axis,deg): # about the bone's own head, in the world
    b=B[n]; h=W(n); M=MW@b.matrix; R=Matrix.Translation(h)@Matrix.Rotation(math.radians(deg),4,Vector(axis))@Matrix.Translation(-h); b.matrix=MW.inverted()@(R@M); C.view_layer.update()
def aim(n,child,to): # turn bone n so that its child goes toward `to`
    h=W(n); a=(W(child)-h).normalized(); q=a.rotation_difference((to-h).normalized()); b=B[n]; M=MW@b.matrix; b.matrix=MW.inverted()@(Matrix.Translation(h)@q.to_matrix().to_4x4()@Matrix.Translation(-h)@M); C.view_layer.update()
def ik(a,b,c,to,pole):
    A=W(a); l1=(W(b)-A).length; l2=(W(c)-W(b)).length; d=to-A; L=min(d.length,(l1+l2)*.995); u=d.normalized(); x=(l1*l1-l2*l2+L*L)/(2*L); h=math.sqrt(max(0,l1*l1-x*x)); p=(pole-u*pole.dot(u)).normalized(); aim(a,b,A+u*x+p*h); aim(b,c,A+u*L)
reset(); F=Vector((1,0,0)); Lf=Vector((0,1,0)) # she faces +x; her left is +y
FT={s:W(s+'_Foot') for s in 'LR'}; HIP=W('Hip'); SH=(W('L_Upperarm')+W('R_Upperarm'))/2; HEAD=W('Head'); print('hip',HIP,'sh',SH,'head',HEAD,'hand',W('L_Hand'),'elbow',W('L_Forearm'),FT)
def feet(dx=0,dy=0,dz=0,toe=0):
    b=B['Hip']; M=MW@b.matrix; M.translation=M.translation+Vector((dx,dy,dz)); b.matrix=MW.inverted()@M; C.view_layer.update()
    for s in 'LR':
        sg=1 if s=='L' else -1; q=(MW@B[s+'_Foot'].matrix).to_quaternion() if 0 else None
        ik(s+'_Thigh',s+'_Calf',s+'_Foot',FT[s]+Vector((toe*.012,0,toe*.030)),F+Lf*sg*.12)
        fb=B[s+'_Foot']; M=MW@fb.matrix; R=RF[s].copy(); 
        if toe: R=Quaternion(Lf,math.radians(24*toe))@R
        N=Matrix.LocRotScale(M.translation,R,M.to_scale()); fb.matrix=MW.inverted()@N; C.view_layer.update()
RF={s:(MW@B[s+'_Foot'].matrix).to_quaternion() for s in 'LR'}
def body(lean=0,side=0,turn=0,hl=0,hs=0,ht=0,dz=0,dy=0,dx=0,toe=0,hipside=0):
    hl-=12 # (the game looks down on her: she looks up)
    feet(dx,dy,dz,toe); rot('Waist',Lf,lean*.35); rot('Spine01',Lf,lean*.35); rot('Spine02',Lf,lean*.3)
    if hipside: rot('Pelvis',F,0)
    rot('Waist',F,side*.5); rot('Spine01',F,side*.5)
    if turn: rot('Spine01',up,turn*.5); rot('Spine02',up,turn*.5)
    rot('NeckTwist01',Lf,hl*.4); rot('Head',Lf,hl*.6); rot('NeckTwist01',F,hs*.35); rot('Head',F,hs*.65); rot('Head',up,ht)
def spot(n,f,l,u): # a point fixed to a bone's place, in the chest's own frame
    q=(MW@B['Spine02'].matrix).to_quaternion()@Q0.inverted(); return W(n)+q@Vector((f,l,u))
Q0=(MW@B['Spine02'].matrix).to_quaternion()
def behind(s,k=0): # a hand at the small of the back
    sg=1 if s=='L' else -1; c=(W('L_Upperarm')+W('R_Upperarm'))/2; q=(MW@B['Spine02'].matrix).to_quaternion()@Q0.inverted()
    t=c+q@Vector((-.098-(.012 if s=='R' else 0),sg*.022,-.268+(.012 if s=='R' else 0)+k)); ik(s+'_Upperarm',s+'_Forearm',s+'_Hand',t,q@Vector((-.55,sg*1.0,-.25)))
    aim(s+'_Hand',s+'_Hand',t) if 0 else None
def lids(name,t): # (2.55.0) shut for a blink: now and then, once twice running
    return any(a<=t<a+.13 for a in {'neve_idle':(.7,2.6,2.87,4.3),'neve_lean':(.35,1.7,3.1),'neve_shh':(.3,1.6,2.9),'neve_greet':(.3,1.5,2.2),'neve_cheeks':(.3,1.3,1.57,2.9)}[name])
def keyall(f):
    for b in B:
        b.keyframe_insert('rotation_quaternion',frame=f); 
        if b.name in('Hip','Pelvis','Root'): b.keyframe_insert('location',frame=f)
    k=1 if lids(ad.action.name,f/30) else .001
    for q in 'LR': B['Lid'+q].scale=(k,k,k); B['Lid'+q].keyframe_insert('scale',frame=f)
S=lambda x:0 if x<=0 else 1 if x>=1 else x*x*(3-2*x)
def hold(t,a,b,c,d): return S((t-a)/(b-a))*(1-S((t-c)/(d-c)))
TAU=math.tau
def stand(t): # the ground of every pose: hands behind, rocking on her heels
    p=TAU*t/5; return dict(side=2.2*math.sin(p),dy=.010*math.sin(p),hs=7*math.sin(p-.5)+5*math.sin(p*2)*.25,hl=-3+1.5*math.sin(p*2),lean=1.5+.8*math.sin(p*2),turn=4*math.sin(p-.3),toe=.30*(max(0,math.sin(p*2-.4))**2),dz=.012*(max(0,math.sin(p*2-.4))**2))
def mk(name,secs,fn):
    act=bpy.data.actions.new(name); ad.action=act; n=int(secs*30); last={}
    for f in range(0,n+1,2):
        reset(); fn(f/30); 
        for b in B: # the short way round
            q=b.rotation_quaternion
            if b.name in last and q.dot(last[b.name])<0: q.negate()
            last[b.name]=q.copy()
        keyall(f)
    print(name,act.frame_range)
def idle(t): body(**stand(t)); behind('L'); behind('R')
def lean(t): # she bends to look at you, and up into your face, head on one side
    k=hold(t,.1,.75,2.6,3.4); s=stand(t*0); d=dict(s); d.update(lean=1.5+24*k,hl=-3-22*k,hs=5*0+15*k*math.cos(max(0,t-1.0)*1.6 if 1<t<2.9 else 0),dx=-.030*k,dz=-.006*k,turn=-5*k,side=0,dy=0,toe=0); body(**d); behind('L',.01*k); behind('R',.01*k)
def shh(t): # a finger to her lips, up on her toes
    k=hold(t,.15,.7,2.7,3.3); d=dict(stand(0)); d.update(hs=-11*k,hl=-3+3*k,turn=9*k,lean=1.5+3*k,side=-3*k,dy=-.010*k,toe=.35*k,dz=.013*k); body(**d); behind('L'); h=W('Head'); a=W('R_Hand'); 
    q=(MW@B['Head'].matrix).to_quaternion()@QH.inverted(); mouth=h+q@Vector((.118,-.034,-.078)); c=(W('L_Upperarm')+W('R_Upperarm'))/2
    behind('R'); a=W('R_Hand'); m=S((t-.15)/.55)*(1-S((t-2.7)/.6)); mid=c+Vector((.10,-.17,-.16)); t2=a.lerp(mid,min(1,m*2)).lerp(mouth,max(0,m*2-1)) if m<1 else mouth
    ik('R_Upperarm','R_Forearm','R_Hand',t2,Vector((.15,-1,-.7)).lerp(Vector((-.5,-1,-.2)),1-min(1,m*2)))
    if m>.3: palm(k,'R')
QH=(MW@B['Head'].matrix).to_quaternion()
def palm(k,s): # the hand up, its fingers toward the sky
    b=B[s+'_Hand']; h=W(s+'_Hand'); f=(h-W(s+'_Forearm')).normalized(); want=f.lerp(Vector((.05,0,1)),.75*k).normalized(); q=f.rotation_difference(want); M=MW@b.matrix; b.matrix=MW.inverted()@(Matrix.Translation(h)@q.to_matrix().to_4x4()@Matrix.Translation(-h)@M); C.view_layer.update()
def greet(t): # both heels off the ground, a small quick wave by her cheek
    k=hold(t,.05,.45,1.9,2.5); hop=abs(math.sin(min(t,1.0)*TAU))*S(t/.2)*(1-S((t-.9)/.2)); d=dict(stand(0)); d.update(hs=10*k,hl=-5*k-3,side=3*k,toe=.5*hop+.25*k,dz=.022*hop+.010*k,turn=-6*k); body(**d); behind('L')
    behind('R'); a=W('R_Hand'); c=(W('L_Upperarm')+W('R_Upperarm'))/2; w=math.sin(t*TAU*2.6); up_=c+Vector((.10,-.192+.026*w,.024+.006*w)); mid=c+Vector((.09,-.20,-.16)); m=k; t2=a.lerp(mid,min(1,m*2)).lerp(up_,max(0,m*2-1)); ik('R_Upperarm','R_Forearm','R_Hand',t2,Vector((-.2,-1,-.8)))
    if m>.3: palm(k,'R'); rot('R_Hand',F,-18*w*k)
def cheeks(t): # both hands to her cheeks, a little wriggle
    k=hold(t,.1,.7,2.5,3.2); s=math.sin(t*TAU*1.1)*k; d=dict(stand(0)); d.update(hs=9*s,side=2.5*s,dy=.008*s,hl=-3-4*k,toe=.3*k,dz=.011*k,turn=0); body(**d); h=W('Head'); q=(MW@B['Head'].matrix).to_quaternion()@QH.inverted()
    for s_ in 'LR':
        sg=1 if s_=='L' else -1; behind(s_); a=W(s_+'_Hand'); c=(W('L_Upperarm')+W('R_Upperarm'))/2; to=h+q@Vector((.078,sg*.078,-.075)); mid=c+Vector((.10,sg*.17,-.15)); t2=a.lerp(mid,min(1,k*2)).lerp(to,max(0,k*2-1)); ik(s_+'_Upperarm',s_+'_Forearm',s_+'_Hand',t2,Vector((.1,sg*.9,-.9)))
        if k>.3: palm(k,s_)
mk('neve_idle',5,idle); mk('neve_lean',3.5,lean); mk('neve_shh',3.4,shh); mk('neve_greet',2.6,greet); mk('neve_cheeks',3.3,cheeks)
for a_ in bpy.data.actions: # an eye is one or another, never halfway
    if a_.name.startswith('neve_'):
        for cb in a_.layers[0].strips[0].channelbags:
            for fc in cb.fcurves:
                if fc.data_path.endswith('scale'):
                    for kp in fc.keyframe_points: kp.interpolation='CONSTANT'
keep={'neve_idle','neve_lean','neve_shh','neve_greet','neve_cheeks'}
for a in list(bpy.data.actions):
    if a.name not in keep: bpy.data.actions.remove(a)
for t in list(ad.nla_tracks): ad.nla_tracks.remove(t)
bpy.ops.export_scene.gltf(filepath=D+'neve_p.glb',export_format='GLB',export_image_format='AUTO',export_animations=True,export_animation_mode='ACTIONS',export_skins=True)
