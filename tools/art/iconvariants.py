# (2.51.3) Ko Ko: "windrunner ulti and w icon are the same. after entering bossing form, q w e skills have the same icons". Twenty-eight skills shared a picture with
# another skill of the same hero. Each now has its own, made from the game's own paintings (assets/icons): another subject, turned to the hero's colour.
# python3 tools/art/iconvariants.py [sheet.jpg]
import sys, numpy as np
from PIL import Image
D='assets/icons/'
V={ # new: (painting, hue 0..360, mirrored, share of the old colours' spread kept, saturation)
 'gale_arrow':('split_arrow',158,0,.4,.75),'downburst':('storm',165,0,.4,.8),'storm_eye':('frostorb',160,1,.4,.7),'gale_rush':('flamestep',160,0,.4,.7),'stormborne':('wingbeat',163,1,.4,.65),
 'turning_wind':('passive_flurry',160,1,.3,1.2),'gale_crossing':('snow_waltz',158,0,.4,.9),
 'red_horizon':('moon_arc',2,1,.3,1.5),'hold_line':('glacier_wall',42,0,.3,1.3),'dawnbreaker':('sun_wheel',44,1,.6,.9),
 'dragon_gaze':('veil',40,0,.4,1),'wyrm_snare':('briar_ring',38,1,.4,1.6),
 'shadow_swap':('blink',338,1,.4,1),'blackbrand':('twin_fangs',350,1,.4,1.1),'shadow_waltz':('snow_waltz',325,1,.4,1.2),'gathering_dark':('final_harvest',245,1,.4,.9),
 'fire_seed':('spring_rain',20,0,.3,1.5),'sunfall':('dawn_ring',18,0,.5,1.1),'absolute_cold':('annihilation',200,1,.3,.9),'long_winter':('cyclone',205,1,.3,1.6),
 'horizon_cut':('cleave',212,1,.3,.6),'thorn_lash':('there_and_back',105,0,.4,.9),'rootwake':('groundbreaker',95,1,.5,.85),
 'second_circle':('dawn_ring',272,1,.4,.9),'ley_meeting':('starwake',275,1,.4,1),'ley_collapse':('eclipse',285,1,.4,1.8),
 'quick_draw':('flintlock',170,1,.35,.9),'boarding_hook':('grapple',40,1,.4,.9),'last_broadside':('broadside',8,1,.3,1.3)}
# (2.80.0) the Bulwark's Vault, her thrust, and what her skills become just after Q (sim/shieldwork.js): python3 tools/art/iconvariants.py --only=shield [sheet.jpg]
SW={'shield_stomp':('groundbreaker',44,1,.35,.7),'vault':('skyfall',214,1,.35,.85),'shield_thrust':('riposte',40,1,.6,1.15),'dawn_wheel':('sun_wheel',46,1,.35,.95),'dawnquake':('frost_ring',44,0,.4,1.2),'falling_dawn':('falling_sun',46,1,.4,.9),'dawns_grip':('storm_eye',45,1,.35,1.7),'orbit_shield':('eye_of_the_storm',45,1,.4,2.4)}
if '--only=shield' in sys.argv: V=SW; sys.argv.remove('--only=shield')
# (2.81.0) the Berserker's reworked skills (sim/redwork.js): --only=red
RW={'pirouette':('snow_waltz',268,0,.35,1.1),'iai_2':('frozen_cross',212,1,.3,.7),'iai_3':('rising_cut',212,1,.3,.7),'blood_tether':('searing_chain',356,1,.35,1.1),'hellrush':('flamestep',6,1,.5,1.2)}
if '--only=red' in sys.argv: V=RW; sys.argv.remove('--only=red')
# (2.83.0) the Corsair's (sim/powderwork.js), until they are painted (tools/art/kits.js): --only=powder
PW={'updraft':('world_gale',150,0,.3,1.5),'homeward_arrow':('skirmish',158,1,.3,.8),'briar_wall':('thorn_lash',108,1,.4,1),'seed_pod':('cinderfall',96,1,.5,1),'ricochet_2':('split_arrow',40,1,.15,1),'ricochet_3':('wyrmstep',42,1,.1,1),'rime_prism':('hs_mp',208,0,.6,1.1),'frost_lance_2':('absolute_zero',206,1,.5,1),'frost_lance_3':('pierce_3',212,1,.3,.9),'ley_well':('eye_of_the_storm',272,0,.2,2.6),'searing_chain_2':('dawns_grip',18,1,.4,1.3),'searing_chain_3':('dawnquake',14,1,.5,1.3),'firefly':('wingbeat',24,0,.5,1.1),'powder_line':('line',30,1,.5,1.1)}
if '--only=powder' in sys.argv: V=PW; sys.argv.remove('--only=powder')
# (2.92.0) what the Berserker's and the Samurai's skills become (sim/warwork.js), and the hands of ice: --only=war
WW={'red_cyclone':('searing_chain_2',354,1,.35,1.1),'axe_storm':('whirl_of_blades',6,1,.35,1.3),'hammer_throw':('grapple',4,0,.35,1.1),'blood_meteor':('meteor',4,1,.12,1.05),'blood_storm':('eye_of_the_storm',354,0,.3,1.5),'crossed_moons':('twin_fangs',214,1,.35,.7),'no_breath':('sky_lance',212,1,.35,.6),'full_moon_ring':('eclipse',216,1,.35,.75),'moonrise':('ambush',216,1,.35,.7),'there_and_home':('lunge',212,1,.35,.65),'second_silence':('lotus',218,1,.35,.65),'cold_grasp':('dawns_grip',202,1,.35,.95),'palm_ride':('shield_ride',204,1,.08,.8)}
GW={'snapjaw':('lotus',104,0,.35,1),'thorn_row':('fire_line',98,1,.3,.9),'uprooted':('elder',70,1,.5,.9)} # (2.93.0) --only=grove
if '--only=grove' in sys.argv: V=GW; sys.argv.remove('--only=grove')
if '--only=war' in sys.argv: V=WW; sys.argv.remove('--only=war')
def turn(n,h,flip,keep,sat):
    a=np.asarray(Image.open(D+n+'.webp').convert('HSV')).astype(np.float32); H,S,L=a[...,0]*360/255,a[...,1],a[...,2]
    w=S*L; ang=np.deg2rad(H); mid=np.rad2deg(np.arctan2((np.sin(ang)*w).sum(),(np.cos(ang)*w).sum())); d=(H-mid+180)%360-180
    H=(h+np.clip(d,-90,90)*keep)%360; o=Image.fromarray(np.stack([H*255/360,np.clip(S*sat,0,255),L],-1).astype(np.uint8),'HSV').convert('RGB')
    return o.transpose(Image.FLIP_LEFT_RIGHT) if flip else o
out={k:turn(*v) for k,v in V.items()}
if 'orbit_shield' in out: # the thrown shield, small, in the middle of the whirl
    a=out['orbit_shield']; b=Image.open(D+'shield_line.webp').convert('RGB').resize(a.size); n=a.size[0]; c=b.crop((int(n*.08),int(n*.12),int(n*.92),int(n*.96))).resize((int(n*.66),)*2)
    y,x=np.mgrid[0:c.size[0],0:c.size[0]]/c.size[0]-.5; m=np.clip((.47-np.hypot(x,y))/.13,0,1); a.paste(c,(int(n*.17),)*2,Image.fromarray((m*255).astype(np.uint8)))
if 'powder_line' in out:
    from PIL import ImageChops, ImageEnhance
    op=lambda n: Image.open(D+n+'.webp').convert('RGB').resize((256,256)); crop=lambda im,x,y,w: im.crop((x,y,x+w,y+w)).resize((256,256),Image.LANCZOS)
    b=op('quick_draw').transpose(Image.FLIP_LEFT_RIGHT); c=ImageEnhance.Brightness(op('cinder_bloom')).enhance(.95); y,x=np.mgrid[0:256,0:256]/256.; m=np.clip((.62-np.hypot(x-.78,y-.24))/.3,0,1); out['flintlock_3']=Image.composite(ImageChops.lighter(b,c),b,Image.fromarray((m*255).astype(np.uint8)))
    out['flintlock_2']=op('grapeshot').transpose(Image.FLIP_LEFT_RIGHT); out['deck_gun']=crop(op('all_cannons'),38,40,180).transpose(Image.FLIP_LEFT_RIGHT)
    out['double_nothing']=ImageEnhance.Color(crop(op('loaded_dice'),78,78,170)).enhance(1.25)
    g=op('shield_line'); t=op('loaded_dice'); out['coin_toss']=g
for k,im in out.items(): im.save(D+k+'.webp',quality=86,method=6)
if len(sys.argv)>1:
    s=Image.new('RGB',(9*132,(len(out)+8)//9*132))
    for i,im in enumerate(out.values()): s.paste(im.resize((128,128)),(i%9*132,i//9*132))
    s.save(sys.argv[1],quality=88)
