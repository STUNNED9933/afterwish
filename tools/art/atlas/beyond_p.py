marb=mat('marb','ece4d4',.45,spec=.5); gold=mat('goldb','e0b04a',.3,spec=.8)
def ring(name,x,y,r,n,size,a0=0,ky=.7): [put(name,x+math.cos(a0+i*6.283/n)*r,y+math.sin(a0+i*6.283/n)*r*ky,size,a0+i*6.283/n) for i in range(n)]
def menhirs(name,x,y,r,n,size,a0=0,ky=.7,col='8a8894'):
    m=mat('men'+col,col)
    for i in range(n): a=a0+i*6.283/n; X,Y=x+math.cos(a)*r,y+math.sin(a)*r*ky; h=size*(1+.4*((i*.618)%1)); rough_up(prim('cone',m,(X,-Y*KY,at(X,Y)+h*.45),(1,.6,1),(.10*math.sin(i*3),.12*math.cos(i*5),a),radius1=size*.36,radius2=size*.2,depth=h,vertices=10),.05)
if rid=='deep':
    lm=mat('lamp3','ffe0a0',emit='ffb85a',es=14); po=mat('post','2a2226')
    for j,(a,b) in enumerate(list(zip(QQ,QQ[1:]))[2::5]):
        r=math.atan2(b[1]-a[1],b[0]-a[0]); X,Y=a[0]-math.sin(r)*1.9*(1 if j%2 else -1),a[1]+math.cos(r)*1.9*(1 if j%2 else -1); z=at(X,Y); prim('cylinder',po,(X,-Y*KY,z+.8),vertices=6,radius=.09,depth=1.7); prim('uv_sphere',lm,(X,-Y*KY,z+1.75),(.3,.3,.36),segments=12,ring_count=8)
    x,y=pos['deep6']; put('env_ashspire',x+4,y-4.5,5.5); spires(x,y,9,'1a1416',9,4.5)
    x,y=pos['deep7']; put('env_drownedarch',x-8,y+1,5); put('env_drownedarch',x+9,y-3.4,4.4,.5); ring('env_courtpillar',x,y,6.4,7,2.2,.4)
    x,y=pos['deep8']; put('env_rootheart',x,y-3.5,7.5); grow(shroom('gcap','3a5a24','9aff4a',.9),int(900*K)+120,ss(14,6,D(x,y))*.5*ss(1.6,2.6,rdist),1.9,61,.5); grow(dead('root','4a3420'),int(1200*K)+100,ss(15,7,D(x,y))*.4*ss(1.4,2.2,rdist),2.6,62,.5)
    x,y=pos['deep9']; crystals(x,y,10,'cdb8ff',1.0,34,4.6,7); crystals(x,y+1,5.5,'fff0ff',1.8,9,3,9)
    x,y=pos['deep10']; menhirs('env_stillstone',x,y,6.6,9,2.3,.3)
    grow(rk_ if 0 else rock('dk','3a343e'),int(3500*K),.22*ss(1.6,2.6,rdist),1.0,63,.6)
    steps(1,33.5,8,29.5,11,'a08a70',2.4)
    # the dark between the Depths is not empty: small lights, old stones, crystal beds, a fallen colonnade
    crystals(12,50,5.5,'7affd8',1.1,13,2.4,21); crystals(27,38,4,'8ab0ff',1.0,9,2.2,22); crystals(60,33,3.6,'e0a0ff',1.0,8,2.0,23)
    grow(shroom('dcap','7a4a9a','ff9af0',.9),int(500*K)+80,ss(8,3,D(20,63))*.6,1.7,64,.5); grow(shroom('dcap2','3a6a9a','8ae0ff',.9),int(900*K)+80,ss(9,3,D(62,60))*.4*ss(1.6,2.6,rdist),1.6,65,.5)
    ring('env_courtpillar',62,60,5,7,2.3,.2); put('env_drownedarch',22,50,4.6,.4); put('env_drownedarch',28,57,3.6,1.2); [put('env_courtpillar',8+i*2.6,40+i*.5,2.0+.4*(i%2)) for i in range(5)]
if rid=='caelum':
    w=mat('cloud','ffffff',1,emit='dfe8ff',es=.10,spec=0); q=np.random.default_rng(5); L=[]
    for i in range(9): a=i*2.4; r=.16+.085*i; L.append(rough_up(prim('ico_sphere',w,(math.cos(a)*r,math.sin(a)*r*.8,.12+.5*(1-r)*q.uniform(.5,1)),(.42-.028*i,.42-.028*i,.34-.02*i),subdivisions=4),.10,.7))
    puff=join(L,'puff'); puff.location=(0,0,-500); bpy.ops.object.transform_apply(location=False); puff.data.polygons.foreach_set('use_smooth',np.ones(len(puff.data.polygons),bool))
    d_=ss(.40,.62,fbm(U*.06,V*.085,31,4))*(1-ss(.0,.02,isle)); r=np.random.default_rng(8); nn=int(5200*(.6 if DR else 1)); x=r.uniform(-4,104,nn); y=r.uniform(-4,76,nn); j,i=hat(x,y); near_=np.minimum.reduce([D(X,Y)-R for X,Y,R in [(*pos[k],RAD[k]) for k in pos]+[(X,Y,R) for X,Y,R,_ in more]]); ok=(r.uniform(0,1,nn)<d_[j,i]*.8+.07)&(near_[j,i]>.8); x,y=x[ok],y[ok]; sz=r.uniform(1.6,4.4,len(x))*(.7+.6*d_[hat(x,y)]); scatter(puff,np.stack([x,-y*KY,r.uniform(-.2,.5,len(x))],-1),sz,r.uniform(0,6.3,len(x)),'clouds')
    def bridge(a,b,za,zb,w=2.0):
        r=math.atan2(-(b[1]-a[1])*KY,b[0]-a[0]); L=math.hypot(b[0]-a[0],(b[1]-a[1])*KY); n=int(L/1.15)
        for i in range(n+1):
            t=i/n; q=np.random.default_rng(i+int(abs(a[0]))); lift=math.sin(t*math.pi)*1.1
            box(marb,a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,za+(zb-za)*t+lift+q.uniform(-.08,.08),.95,w,.34,r)
            if i%5==0: [prim('cone',gold,(a[0]+(b[0]-a[0])*t-math.sin(r)*s*w*.5,-(a[1]+(b[1]-a[1])*t)*KY+math.cos(r)*s*w*.5,za+(zb-za)*t+lift+.7),radius1=.16,radius2=.04,depth=1.1,vertices=6) for s in(-1,1)]
    P_=[pos[k] for k in P]; T_=[TOP[k] for k in P]; R_=[RAD[k] for k in P]
    for i in range(3):
        a,b=P_[i],P_[i+1]; L=math.hypot(b[0]-a[0],(b[1]-a[1])*1.25); f=lambda p,q,r: (p[0]+(q[0]-p[0])*r/L,p[1]+(q[1]-p[1])*r/L); bridge(f(a,b,R_[i]*.78),f(b,a,R_[i+1]*.78),T_[i]+.3,T_[i+1]+.3)
    bridge((-4,58),(8,51.5),2.2,3.4)
    x,y=pos['skyroad']; put('env_skygate',x+.5,y-3.6,5); ring('env_courtpillar',x,y,6,6,2,.5)
    x,y=pos['answers']; prim('cylinder',marb,(x,-y*KY,at(x,y)+.2),vertices=48,radius=4.4,depth=.5); prim('torus',gold,(x,-y*KY,at(x,y)+.48),major_radius=3.6,minor_radius=.13,major_segments=64); ring('env_courtpillar',x,y,6.6,10,2.4,.3)
    x,y=pos['wants']; put('env_wantaltar',x,y-3.4,4.6); [put('env_courtpillar',x+s*3.6,y+q,2.2) for s in(-1,1) for q in(-3,0,3)]
    x,y=pos['zenith']; put('env_zenithspire',x,y-1.6,8.4); ring('env_courtpillar',x,y,7,8,2.0,.2)
    blo=tree('blossom','f0b8c4','f8d4d8'); fir=tree('oak','6d8f52','8aa860'); q=isle*ss(.98,1,isle)*ss(5.5,7,near); grow(blo,int(2600*K)+200,q*.5,1.4,71); grow(fir,int(2600*K)+200,q*.5,1.4,72); 
    for i,(x,y,r,t) in enumerate(more): grow(fir if i%2 else blo,int(9000*K)+300,ss(r*.8,r*.5,D(x,y))*.55*isle,1.25,80+i)
if rid=='lacuna':
    green=(1-zp)*(1-zs)*(1-za)*F; autumn=ss(14,6,D(*pos['watchtower'])); wh=ss(14,9,D(*pos['brightwater']))
    grow(tree('oak','3a6428','5a7c34'),N,green*(1-autumn)*(1-wh*.8),1.8,1); grow(tree('aut','a8501c','cc8426'),N//2,green*autumn,1.9,2); grow(tree('blos','c8b8e8','e8d8ff'),N//5,ss(9,5,D(*pos['glade']))*.5*open_,1.6,3)
    grow(dead('pale','e8e4da'),N//2,zp*F*.45,2.1,4); grow(dead('burnt','1c1616'),N//2,za*F*.35,2.1,5)
    x,y=pos['palekeep']; glb('aw_castle',x,-(y-1)*KY,at(x,y-1)-.1,7,0,roof='c8c4bc'); [glb('aw_tower_a',x+a,-(y+b)*KY,at(x+a,y+b)-.1,2.4,0,roof='b8b4b0') for a,b in[(-6.5,0),(6.5,0)]]
    x,y=pos['throne']; put('env_wantaltar',x,y-2,4.4); ring('env_courtpillar',x,y,5,7,2,.4)
    x,y=pos['seam']; put('env_glasspillar',x,y-2.5,3.6); crystals(x,y,6,'ffb850',1.4,9,2.6)
    x,y=pos['lastmoment']; menhirs('env_stillstone',x,y,5,8,2.1); x,y=pos['holding']; put('env_zenithspire',x,y-2,5)
    x,y=pos['loosening']; [box(mat('slab','b89a70'),x+math.cos(i*2.4)*(2.5+i*.45),y+math.sin(i*2.4)*(2.5+i*.45)*.7,at(x,y)+1.6+((i*37)%7)*.45,1.5,1.2,.35,i) for i in range(12)]
    x,y=pos['archive']; put('env_drownedarch',x+1,y-2.5,5); x,y=pos['brightwater']; put('aw_windmill',x-5,y-4,3.6); put('aw_home_a',x+6,y-3.6,3)
    x,y=pos['watchtower']; put('aw_tower_b',x,y-2,4.2); put('aw_barracks',x+5.5,y+1.5,3)
    cr=mat('cairn','8c877c')
    x,y=pos['cairnfold']
    for i in range(9):
        a=i*.7+.4; X,Y=x+math.cos(a)*(5+i%3),y+math.sin(a)*(4+i%2)*.8; [rough_up(prim('ico_sphere',cr,(X,-Y*KY,at(X,Y)+.3+j*.62),(.8-.18*j,.7-.16*j,.42),subdivisions=2),.15) for j in range(4)]
    x,y=pos['ashden']; spires(x,y,6.5,'241a1a',10,3.6); x,y=pos['ashcourt']; put('env_ashspire',x,y-2.5,5); ring('env_courtpillar',x,y,5.4,6,2.1,.3); x,y=pos['brokencircle']; menhirs('env_stillstone',x,y,6,7,2.8,.2); glow
