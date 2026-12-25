if rid=='deep':
    dk=ss(5,15,best_)[...,None]; C=C*(1-dk*.35)*1.25
    x,y=pos['deep6']; tintat(x,y,15,'1e1614'); glow(cracks(.3,.82)*ss(16,6,D(x,y))*ss(1,2,rdist),'ff5212',9)
    x,y=pos['deep7']; tintat(x,y,15,'16343a',.95)
    for i,(a,b,rx,ry) in enumerate([(-9.5,3.4,4.4,2.7),(9.5,-3,4.8,2.8),(0,-6.4,5.4,2),(12,6.6,3.6,2.2),(-2,6.6,4,1.8)]):
        k=ss(1.05,.8,np.hypot((U-x-a)/rx,(V-y-b)/ry)+wob*.7)*ss(1.4,2.4,rdist); C=C*(1-k[...,None])+lin('0e5a60')*k[...,None]; glow(k*(.6+.6*vn(U*1.3,V*1.3,5)),'18a8a0',.35); glow(ss(.25,.5,k)*ss(1,.6,k),'a8fff0',.5); H=H-k*.3
    x,y=pos['deep8']; tintat(x,y,15,'2a3416',.95); glow(cracks(.42,.8)*ss(16,7,D(x,y))*ss(1,2,rdist),'7aff3a',1.6)
    x,y=pos['deep9']; tintat(x,y,15,'6a5a88',.9); glow(ss(12,3,D(x,y))*.1,'c0a0ff',1.2)
    x,y=pos['deep10']; tintat(x,y,12,'08080c',1); glow(ss(1.3,.2,D(x,y)),'ffffff',5); glow(ss(9,.5,D(x,y)),'8fa0e0',.30)
    glow(ss(9,1,D(2,30)),'ffc070',.5)
    # the gulf between the upper stair and the lowest floor: a river of cold light runs down it, and pale mist lies where it is deepest
    low=ss(3.2,.6,H)*ss(9,14,D(x,y))*ss(3,6,best_); riv=dist_to([(46.5,46),(47,54),(44.5,61),(41,68),(37,80)],4); rk0=ss(2.6,1.1,riv); C=C*(1-rk0[...,None])+lin('2a6a9a')*rk0[...,None]; glow(rk0*(.5+.7*vn(U*1.1,V*2.2,9)),'5ab8ff',.5); glow(ss(8,2,riv)*(1-rk0),'3a5ac0',.10); H=H-rk0*.4
    for a,b,r,c in [(12,50,7,'5a8a7a'),(20,63,6,'8a5a9a'),(62,60,7,'5a6aa8'),(60,33,5,'7a5a8a'),(27,38,5,'5a6a90')]: tintat(a,b,r,c,.5)
if rid=='caelum':
    m=isle[...,None]; g_=ss(.45,.6,n1*.5+n2*.5)[...,None]; top=(lin('8fa56a')*(1-g_)+lin('b8b98a')*g_)*(.8+.4*n2[...,None]); shade=ss(-.1,1.5,H)[...,None]
    sky_=(lin('5f8fd8')*(1-g_)+lin('86b0ea')*g_); C=sky_*(1-m)+top*m; E=E+(1-m)*sky_*.35
    for k,r in {'skyroad':5,'answers':7,'wants':6,'zenith':6.4}.items(): tintat(*pos[k],r,'e9e0cc',.95)
if rid=='lacuna':
    def zone(m,col,k=1):
        global C; m=(m*k)[...,None]; C=C*(1-m)+lin(col)*(.72+.55*n2[...,None])*m
    zone(zp,'cbc8c0',.92); zone(zs,'8a6a48',.85); zone(za,'2a2426',.92); glow(cracks(.3,.86)*za*ss(1,2,rdist),'ff5a1a',5)
    C=C*(1-hole[...,None])+lin('050408')*hole[...,None]; th=ss(.94,.99,ridge(U*.16+3,V*.16,13,2))*zs; glow(th*ss(.8,1.4,rdist),'ffb040',2.2); glow(hole*ss(.86,.96,ridge(U*.5,V*.5,19,3)),'5a3aa8',.8)
    x,y=pos['glade']; tintat(x,y,9,'5a7a6a'); x,y=pos['tear']; glow(ss(1.3,.2,np.abs((U-x)*1.0+(V-y)*.25+wob*2.4))*ss(8,2,np.abs(V-y+2)),'cfe0ff',7); tintat(x,y,9,'4a5a7a'); 
    x,y=pos['brightwater']; tintat(x,y,12,'c0a044'); late.append(('flowers',x,y,9,'d84a30','f0d060')); x,y=pos['archive']; tintat(x,y,7,'5a7a78')
    x,y=pos['watchtower']; tintat(x,y,10,'8a5a2c',.8); x,y=pos['cairnfold']; tintat(x,y,11,'6f8a4a',.9)
    x,y=pos['holding']; glow(ss(5,.5,D(x,y)),'ffe0a0',1.6)
