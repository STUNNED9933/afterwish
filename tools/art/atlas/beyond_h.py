# (2.51.3) the lie of the land for the places beyond: the Deep is one great stair going round and down, Caelum isles over a sea of cloud, Lacuna a country of six lands
if rid=='deep':
    QQ=[p for q in RP for p in q]; n_=len(QQ); hs=np.zeros_like(H); best_=np.full(U.shape,99.)
    for i,(a,b) in enumerate(zip(QQ,QQ[1:])):
        L2=(b[0]-a[0])**2+(b[1]-a[1])**2
        if L2<1e-6: continue
        UU=U+wob*1.4; VV=V+np.roll(wob,37,1)*1.4; t_=np.clip(((UU-a[0])*(b[0]-a[0])+(VV-a[1])*(b[1]-a[1]))/L2,0,1); d=np.hypot(UU-a[0]-t_*(b[0]-a[0]),VV-a[1]-t_*(b[1]-a[1])); k=d<best_; best_=np.where(k,d,best_); hs=np.where(k,3+13*(1-(i+t_)/(n_-1)),hs)
    r_=6.5+wob*5; out=ss(0,8,best_-r_); wall=1.2+r1*7+r2*2.4; H=hs+n2*.35+out*wall*ss(2,9,hs)+(1-ss(2,9,hs))*out*wall*.7
    x,y=pos['deep10']; well=ss(7.5,3.5,D(x,y)); H=H-well*.8
if rid=='caelum':
    bill=lambda f,s: 1-np.abs(vn(U*f+fbm(U*f,V*f,s,3)*1.2,V*f*1.3,s)*2-1)
    H=np.full_like(U,.12)+.05*n2; isle=np.zeros_like(H); TOP={'skyroad':3.2,'answers':5,'wants':6.6,'zenith':8.6}; RAD={'skyroad':9.5,'answers':10,'wants':9,'zenith':10}
    more=[(4,30,3.4,2.2),(24,20,4,3.4),(52,48,4.6,2.6),(74,43,5,3.4),(95,36,3.6,4),(45,12,3.2,5),(28,58,3,2)]
    for x,y,r,t,m_ in [(*pos[k],RAD[k],TOP[k],1) for k in pos]+[(*q,0) for q in more]:
        d=D(x,y)+wob*r*.55; k=ss(r*.93,r*.80,d); H=np.where(d<r*1.02,H*(1-k)+k*(t+n2*.25*(1 if m_ else 3)),H); isle=np.maximum(isle,k)
if rid=='lacuna':
    zs=ss(50,58,U+wob*10)*ss(33,27,V+wob*8)                  # the Seam: the ground in pieces over nothing
    zp=ss(20,15,V+wob*8)*ss(53,48,U+wob*8)*ss(13,18,U+wob*6) # the Pale Keep's land
    za=ss(62,70,U+wob*9)*ss(34,40,V+wob*7)                   # the burnt country
    hole=zs*ss(.46,.52,fbm(U*.11,V*.11,71,4)+.30*ss(1.4,4.2,rdist)-.30*ss(7,4,np.minimum.reduce([D(*p) for p in pos.values()])))
    H=H*(1-zs*.6); H=H*(1-hole)-hole*6
    rv=dist_to([(-4,40),(8,42),(17,52),(12,60),(6,57),(-4,64)],4); b=ss(4.4,1.8,rv); H=H*(1-b)+b*np.minimum(H,.25); k=ss(2.0,1.1,rv); H=H*(1-k)+k*np.minimum(H,-.4)
