import cairocffi as cairo, math
N=1536; U=N/2.4 # px per unit; the face is x,z from -1.2..1.2
def P(x,z): return (N/2+x*U, N/2-z*U)
def draw(path,smile=1):
    S=cairo.ImageSurface(cairo.FORMAT_ARGB32,N,N); c=cairo.Context(S); c.set_line_cap(cairo.LINE_CAP_ROUND); c.set_line_join(cairo.LINE_JOIN_ROUND)
    def rad(x,z,r0,r1,stops,sx=1,sy=1):
        px,py=P(x,z); g=cairo.RadialGradient(px,py,r0*U,px,py,r1*U)
        for t,(r,gg,b,a) in stops: g.add_color_stop_rgba(t,r,gg,b,a)
        return g
    # blush, and a little warmth on the nose
    for s in (-1,1):
        c.save(); px,py=P(s*.60,-.50); c.translate(px,py); c.scale(1.5,.82); g=cairo.RadialGradient(0,0,0,0,0,.17*U); g.add_color_stop_rgba(0,1,.47,.52,.62); g.add_color_stop_rgba(.55,1,.5,.55,.32); g.add_color_stop_rgba(1,1,.5,.55,0); c.set_source(g); c.arc(0,0,.17*U,0,7); c.fill(); c.restore()
        for k in range(3): a=P(s*(.54+k*.055),-.475); b=P(s*(.52+k*.055),-.535); c.move_to(*a); c.line_to(*b); c.set_source_rgba(.93,.32,.42,.55); c.set_line_width(.012*U); c.stroke()
    for s in (-1,1):
        ex,ez=s*.385,-.20; w,h=.205,.275
        def E(x,z): return P(ex+s*x,ez+z) # x outward
        def eyeshape():
            c.move_to(*E(-w*.92,.06)); c.curve_to(*E(-w*.72,h*1.02),*E(w*.35,h*1.22),*E(w*1.02,h*.42)); c.curve_to(*E(w*1.14,-.02),*E(w*.86,-h*.72),*E(w*.30,-h*.90)); c.curve_to(*E(-w*.30,-h*1.02),*E(-w*.92,-h*.62),*E(-w*.92,.06)); c.close_path()
        c.save(); eyeshape(); c.clip()
        c.set_source_rgb(.985,.975,1); c.paint(); g=cairo.LinearGradient(*E(0,h),*E(0,h*.1)); g.add_color_stop_rgba(0,.55,.5,.72,.75); g.add_color_stop_rgba(1,.8,.8,.95,0); c.set_source(g); c.paint()
        # iris: ruby at the top, rose light pooling at the foot
        ix,iz=-.012,-.012; rx,rz=.158,.222
        def ell(cx,cz,a,b): 
            px,py=E(cx,cz); c.save(); c.translate(px,py); c.scale(a*U,b*U); c.new_sub_path(); c.arc(0,0,1,0,2*math.pi); c.restore()
        ell(ix,iz,rx,rz); g=cairo.LinearGradient(*E(0,iz+rz),*E(0,iz-rz)); 
        for t,q in ((0,(.24,.03,.14)),(.32,(.62,.06,.22)),(.62,(.95,.24,.40)),(1,(1,.70,.76))): g.add_color_stop_rgb(t,*q)
        c.set_source(g); c.fill_preserve(); c.set_source_rgb(.26,.03,.14); c.set_line_width(.018*U); c.stroke()
        ell(ix,iz+.015,.070,.110); c.set_source_rgb(.16,.01,.09); c.fill()
        for k in range(9): a=math.pi*(1.08+.84*k/8); c.move_to(*E(ix+math.cos(a)*rx*.55,iz+math.sin(a)*rz*.55)); c.line_to(*E(ix+math.cos(a)*rx*.86,iz+math.sin(a)*rz*.86)); c.set_source_rgba(1,.86,.88,.55); c.set_line_width(.010*U); c.stroke()
        # the wish-star in her eye, and two soft lights (the same side in both eyes)
        lx=-.062*s; px,py=E(ix+lx*1.0,iz+.095); 
        def star(px,py,R,q=.30):
            c.save(); c.translate(px,py)
            for k in range(8): a=k*math.pi/4; r=R if k%2==0 else R*q; (c.move_to if k==0 else c.line_to)(math.cos(a)*r,math.sin(a)*r)
            c.close_path(); c.restore()
        ell(ix+lx,iz+.092,.050,.062); c.set_source_rgb(1,1,1); c.fill(); q=E(ix-lx*1.05,iz-.095); star(q[0],q[1],.052*U); c.set_source_rgba(1,.96,.90,.95); c.fill(); ell(ix-lx*.4,iz-.150,.030,.018); c.set_source_rgba(1,.9,.92,.8); c.fill()
        c.restore()
        # lashes
        c.move_to(*E(-w*1.0,.045)); c.curve_to(*E(-w*.74,h*1.04),*E(w*.36,h*1.26),*E(w*1.05,h*.44)); c.line_to(*E(w*1.42,h*.52)); c.curve_to(*E(w*1.05,h*.86),*E(w*.50,h*1.48),*E(-w*.25,h*1.20)); c.curve_to(*E(-w*.72,h*1.0),*E(-w*.95,h*.55),*E(-w*1.0,.045)); c.close_path(); c.set_source_rgb(.22,.13,.24); c.fill()
        for (a,b) in (((w*1.02,h*.36),(w*1.40,h*.22)),((w*1.05,h*.50),(w*1.52,h*.64))): c.move_to(*E(*a)); c.line_to(*E(*b)); c.set_source_rgb(.22,.13,.24); c.set_line_width(.022*U); c.stroke()
        c.move_to(*E(w*.95,-h*.35)); c.curve_to(*E(w*.75,-h*.80),*E(w*.35,-h*.98),*E(-w*.12,-h*.98)); c.set_source_rgba(.45,.22,.32,.85); c.set_line_width(.014*U); c.stroke()
        c.move_to(*E(-w*.55,h*1.34)); c.curve_to(*E(-w*.1,h*1.62),*E(w*.6,h*1.58),*E(w*1.05,h*1.05)); c.set_source_rgba(.78,.42,.46,.7); c.set_line_width(.012*U); c.stroke()
        # brow: one a touch higher, she knows something
        up=.03 if s>0 else 0; c.move_to(*E(-w*.55,h*1.86+up)); c.curve_to(*E(w*.0,h*2.12+up*1.5),*E(w*.55,h*2.10+up*1.5),*E(w*1.05,h*1.80+up)); c.set_source_rgb(.66,.70,.84); c.set_line_width(.030*U); c.stroke()
    c.move_to(*P(-.012,-.455)); c.line_to(*P(.014,-.475)); c.set_source_rgba(.85,.42,.42,.8); c.set_line_width(.016*U); c.stroke()
    # mouth: a small open smile, a hint of two front teeth
    c.move_to(*P(-.105,-.60)); c.curve_to(*P(-.06,-.622),*P(-.03,-.612),*P(0,-.606)); c.curve_to(*P(.03,-.612),*P(.07,-.622),*P(.115,-.590)); c.curve_to(*P(.10,-.70),*P(.05,-.742),*P(.0,-.742)); c.curve_to(*P(-.055,-.742),*P(-.095,-.69),*P(-.105,-.60)); c.close_path(); c.set_source_rgb(.60,.12,.20); c.fill_preserve(); c.save(); c.clip(); px,py=P(0,-.77); g=cairo.RadialGradient(px,py,0,px,py,.10*U); g.add_color_stop_rgb(0,1,.56,.56); g.add_color_stop_rgb(1,.93,.42,.46); c.set_source(g); c.arc(px,py,.085*U,0,7); c.fill()
    c.set_source_rgb(1,1,1)
    for a in (-.030,.002): x,y=P(a,-.600); c.rectangle(x,y,.028*U,.034*U); 
    c.fill(); c.restore()
    c.move_to(*P(-.118,-.592)); c.curve_to(*P(-.06,-.622),*P(-.03,-.612),*P(0,-.606)); c.curve_to(*P(.03,-.612),*P(.07,-.622),*P(.128,-.580)); c.set_source_rgb(.45,.10,.18); c.set_line_width(.016*U); c.stroke()
    S.write_to_png(path)
if __name__=='__main__': draw('/tmp/work/rabbit/face.png')
