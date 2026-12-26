import { Color, Vector2, Vector3 } from 'three';
import { DYES } from '../sim/appearance.js';

// Keep the class rig's rim light. Each avatar owns only its palette uniforms,
// while the two painted costume maps and the shader program are shared.
const AHEAD = new Vector2();
export function bindSurface(material) {
  const before = material.onBeforeCompile;
  const params = {
    awBlink:{get value(){return material.userData.awBlink || 0;}},
    awGaze:{get value(){return material.userData.awGaze || AHEAD;}}, awEyeAt:{value:new Vector3()}, awLids:{value:0},
    awFace:{value:null}, awHasFace:{value:false}, awIris:{value:new Color()},
    awAtlas:{value:null}, awPainted:{value:false}, awMasculine:{value:false},
    awRelief:{value:null}, awFaceRelief:{value:null},
    awDye:{value:new Color()}, awSkin:{value:new Color()}, awHair:{value:new Color()},
  };
  material.customProgramCacheKey = () => 'aw-rim-surface-v10';
  material.onBeforeCompile = (shader,renderer)=>{
    before.call(material,shader,renderer);
    Object.assign(shader.uniforms,params);
    shader.vertexShader = 'attribute vec3 awRest; varying vec3 awP; attribute vec4 awSurface; varying vec4 awUV;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nawUV=awSurface; awP=awRest/16.;');
    shader.fragmentShader = declarations + shader.fragmentShader
      .replace('+= uRim * pow(f, 3.0)', '+= awShine + uRim * awEdge * pow(f, 3.0)')
      .replace('#include <color_fragment>', '#include <color_fragment>\n'+paint)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=awRough;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=awMetal;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n'+relief);
  };
  return (look,texture,face,[relief,faceRelief]=[null,null],eye=null)=>{
    params.awEyeAt.value.set(...(eye ? eye.slice(0,3) : [0,0,1])); params.awLids.value=eye?.[3] || 0;
    params.awRelief.value=relief;
    params.awFaceRelief.value=faceRelief;
    params.awFace.value=face || null;
    params.awHasFace.value=!!face;
    params.awIris.value.set(DYES.eyes[look.eyes]);
    params.awAtlas.value=texture || null;
    params.awPainted.value=!!texture;
    params.awMasculine.value=look.body==='m';
    params.awDye.value.set(DYES.cloth[look.cloth]);
    params.awSkin.value.set(DYES.skin[look.skin]);
    params.awHair.value.set(DYES.hair[look.hair]);
  };
}

const declarations = `
  varying vec4 awUV;
  uniform vec3 awDye, awSkin, awHair;
  uniform bool awPainted, awMasculine;
  uniform float awBlink;
  varying vec3 awP;
  uniform sampler2D awFace,awAtlas;
  uniform bool awHasFace;
  uniform vec3 awIris;
  uniform float awLids; uniform vec3 awEyeAt; uniform vec2 awGaze;
  uniform sampler2D awRelief,awFaceRelief;
  float awStrand(float x) { float i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(fract(sin(i*12.9898)*43758.5453),fract(sin((i+1.)*12.9898)*43758.5453),f); }
`;
const paint = `
  vec2 st=awUV.xy;
  float region=awUV.z;
  float awRough=.68, awMetal=.03, awEdge=1.;
  vec3 awShine=vec3(0.);
  vec3 awTilt=vec3(0.,0.,1.);
  if (abs(region-5.)<.1) {
    // (23 Dec) The bodies of tools/models/kit/hero.py: painted cloth, leather and metal. Blue says which; dyed cloth is
    // painted in light and dark only and takes the player's colour. The vertex colour is the dark in the hollows.
    vec3 texel=awPainted ? texture2D(awAtlas,st).rgb : vec3(.5);
    vec3 made=awPainted ? texture2D(awRelief,st).rgb : vec3(.5,.5,0.);
    float dyed=1.-smoothstep(.08,.24,made.b), metal=smoothstep(.76,.9,made.b), hide=smoothstep(.4,.6,made.b)*(1.-metal);
    vec3 cloth=awDye*texel*.78+vec3(.012)*texel;
    if (!gl_FrontFacing) cloth*=.42;
    diffuseColor.rgb*=mix(texel,cloth,dyed);
    awTilt.xy=(made.rg*2.-1.004);
    awRough=mix(mix(.82,.5,hide),.34,metal);
    awMetal=.55*metal;
    awEdge=.36;
  } else if (abs(region-6.)<.1) {
    // the face, ears and neck: painted as a tint of the chosen skin; the second map says how much of a place is hair
    // (brows, the roots), iris, or neither (the white of the eye, lashes, lights)
    vec3 texel=awHasFace ? texture2D(awFace,st).rgb : vec3(.9);
    vec3 made=awHasFace ? texture2D(awFaceRelief,st).rgb : vec3(0.);
    vec3 flesh=awSkin*texel;
    flesh=mix(flesh,awHair*texel*1.15,made.r);
    flesh=mix(flesh,texel,made.b);
    if (made.g>.01) {
      // (24 Dec) The eye. The map says where it lies open and paints its white, shaded by the lid; the iris is drawn here, from the place on the face as
      // made (so it follows every slider), turned to where the hero looks, both eyes to the same place.
      float side=awP.x<0. ? -1. : 1.;
      vec2 from=vec2(awP.x-side*awEyeAt.x,awP.y-awEyeAt.y), e=from-awGaze*vec2(.36,.30)*awEyeAt.z;
      e.x+=side*.035*awEyeAt.z; // (a little towards each other: looking at someone, not through them)
      float r=length(e)/awEyeAt.z, soft=max(fwidth(r),.03), turnA=atan(e.y,e.x);
      float fibre=.5+.5*sin(turnA*31.+4.*sin(turnA*7.)), low=smoothstep(.55,-.9,e.y/awEyeAt.z);
      vec3 iris=awIris*.62*(.34+.86*low*smoothstep(.36,.8,r)+.16*fibre*smoothstep(.34,.6,r)*(1.-smoothstep(.75,.95,r)));
      iris=mix(iris,iris*iris*.5+vec3(.004),smoothstep(.72,1.,r)*.85);
      iris*=smoothstep(.36-soft,.42+soft,r);
      iris*=.22+.78*smoothstep(1.0,-.35,from.y/awEyeAt.z); // the lid's shadow on it
      vec3 ball=mix(iris+vec3(.004,.003,.004),texel,smoothstep(1.-soft,1.+soft,r));
      vec2 g1=(from-vec2(-.34,.36)*awEyeAt.z)/awEyeAt.z, g2=(from-vec2(.36,-.42)*awEyeAt.z)/awEyeAt.z;
      ball+=vec3(.92,.95,1.)*(smoothstep(.20,.12,length(g1*vec2(1.,1.15)))*.7+smoothstep(.13,.05,length(g2))*.22);
      if (awLids>.5 && awBlink>.01) { // a painted head has no lids to move: one is drawn coming down, with its lashes
        float edge=mix(1.05,-.74,awBlink)+.10*abs(from.x)/awEyeAt.z, y=from.y/awEyeAt.z, at=smoothstep(-.06,.06,y-edge);
        ball=mix(ball,mix(awSkin*mix(vec3(.60,.46,.42),vec3(.40,.28,.26),smoothstep(.1,1.,y)),vec3(.02,.012,.012),smoothstep(.30,.12,abs(y-edge-.08))*.95),at);
      }
      flesh=mix(flesh,ball,made.g); // (2.35.0: no fading as the lid comes down, it covers the eye now)
    }
    diffuseColor.rgb=flesh*mix(diffuseColor.rgb,vec3(1.),max(made.g*.8,made.b*.7));
    awRough=mix(mix(.58,.7,made.r),.72,made.g); // (2.68.0) the eye takes no light of its own: a lamp caught in one of them flashed as the head turned (its two small lights are painted, above)
    awEdge=.35;
  } else if (abs(region-8.)<.1) {
    awRough=.55;
    awEdge=.4;
  } else if (abs(region-9.)<.1) {
    // hair: locks, each with its own flow (st.x across, st.y root to tip); fine strands that fade out from afar, and
    // the band of light that lies across the strands whichever way they run
    float across=st.x*23.+st.y*1.6, calm=clamp(1.-fwidth(st.x)*26.,0.,1.);
    float strand=awStrand(across*2.6)*.6+awStrand(across*7.3+4.)*.4;
    diffuseColor.rgb*=(1.+(strand-.5)*.95*calm)*(.62+.50*smoothstep(0.,.55,st.y));
    vec3 q0=dFdx(-vViewPosition), q1=dFdy(-vViewPosition), nn=normalize(vNormal);
    vec3 flow=cross(q1,nn)*dFdx(st.y)+cross(nn,q0)*dFdy(st.y);
    vec3 along=flow*inversesqrt(max(dot(flow,flow),1e-20));
    vec3 toward=normalize(normalize(vViewPosition)+(viewMatrix*vec4(0.,1.05,0.,0.)).xyz);
    float lean=dot(along,toward)+(strand-.5)*.10*calm;
    awShine=awHair*(.10+.30*pow(max(0.,1.-lean*lean),34.))*pow(max(0.,1.-lean*lean),22.)*diffuseColor.g/max(.02,awHair.g)*1.6;
    awRough=.5;
    awEdge=.12; // (2.36.0) no bright outline round every lock
  } else if (abs(region-7.)<.1) {
    awRough=.16;
  } else if (abs(region-1.)<.1 && awPainted) {
    // Keep the painted folds, stitching, laces and metallic insets. Dye only
    // the coloured fabric. Warm exposed hands follow the chosen skin tone.
    vec3 texel=texture2D(awAtlas,st).rgb;
    float lum=dot(texel,vec3(.2126,.7152,.0722));
    float chroma=max(texel.r,texel.b)-texel.g;
    float panel=smoothstep(.006,.048,chroma);
    float flesh=smoothstep(.12,.3,texel.r)*smoothstep(.08,.18,texel.g)*smoothstep(.018,.09,texel.r-texel.b);
    float silver=smoothstep(.38,.72,lum);
    vec3 leather=texel*1.52+vec3(.003,.003,.006);
    vec3 fabric=awDye*clamp(lum*5.6+.045,.025,1.34)+texel*.24;
    vec3 dyed=mix(leather,fabric,clamp(panel+.1*awUV.w,0.,1.));
    dyed=mix(dyed,awHair*(.24+lum*.94),silver);
    diffuseColor.rgb=mix(dyed,awSkin*clamp(lum*1.9,.16,1.15),flesh);
    awRough=mix(.48,.78,panel);
  } else if (abs(region-2.)<.1) {
    // Flow coordinates are attached to each swept lock, independent of pose.
    float u=st.x+.022*sin(st.y*8.+st.x*5.)+.009*cos(15.*st.y+st.x*11.);
    float fine=1.-smoothstep(.009,.052,fwidth(u));
    float fibres=.16*sin(56.*u+st.y)+.13*sin(133.*u+st.y)+.1*cos(221.*u);
    float crest=exp(-pow(abs(st.y-.418+.053*sin(u*4.))*14.,2.));
    float glint=exp(-pow(abs(st.y-.59+.1*sin(8.*u))*19.,2.));
    float filament=sin(348.*u+sin(12.*st.y))*clamp(1.-fwidth(u)*80.,0.,1.);
    diffuseColor.rgb*=.83+fibres*fine+.14*crest+.11*filament;
    diffuseColor.rgb+=vec3(.029,.028,.032)*(crest+.27*glint)*(.67+fibres);
    awRough=.56-.1*crest;
  } else if (abs(region-3.)<.1 && awHasFace) {
    // Sample the original GLB's painted face, including brows, lips and lashes.
    // The mask is evaluated in the unmorphed bind pose, in millimetres.
    vec3 paint=texture2D(awFace,st).rgb;
    vec2 texelSize=1./vec2(textureSize(awFace,0));
    vec3 neighbours=texture2D(awFace,st+vec2(texelSize.x,0.)).rgb+
      texture2D(awFace,st-vec2(texelSize.x,0.)).rgb+
      texture2D(awFace,st+vec2(0.,texelSize.y)).rgb+
      texture2D(awFace,st-vec2(0.,texelSize.y)).rgb;
    paint=clamp(paint+(paint-neighbours*.25)*.44,0.,1.);
    float value=dot(paint,vec3(.2126,.7152,.0722));
    float x=abs(awP.x), z=awP.z;
    float y=awP.y-z*(awMasculine ? .06 : .105);
    float front=smoothstep(8.,72.,z);
    vec2 eye=(vec2(x,y)-(awMasculine?vec2(35.,116.):vec2(41.,113.)))/vec2(10.,6.8);
    float socket=exp(-dot(eye,eye)*.13)*front;
    float iris=(1.-smoothstep(.32,1.04,length(eye)))*front;
    float warm=paint.r-paint.b;
    float hairMask=awMasculine ? 1.-smoothstep(.012,.08,warm) : 1.-smoothstep(.002,.065,warm);
    hairMask*=smoothstep(40.,90.,y);
    hairMask=max(hairMask,max(smoothstep(176.,208.,y),1.-smoothstep(-52.,-16.,z)));
    hairMask*=1.-smoothstep(.1,.54,socket);
    vec3 skinTint=awSkin/(awMasculine?vec3(.64,.50,.407):vec3(.75,.6,.57));
    vec3 face=paint*mix(skinTint,vec3(.88),socket);
    // Iris, pupil and limbal ring follow the painted eye under every morph.
    vec2 local=eye*vec2(1.28,1.);
    float radius=length(local);
    float spokes=sin(atan(local.y,local.x)*27.+radius*4.);
    vec3 irisCol=awIris*(.52+value*1.6+.08*spokes)*(.85-.29*local.y);
    irisCol*=.14+.86*smoothstep(.26,.43,radius);
    irisCol*=1.-.65*smoothstep(.59,.88,radius);
    face=mix(face,irisCol+paint*.17,iris*.83);
    vec2 glint=local+vec2(.28*sign(awP.x),-.23);
    face+=vec3(.86,.86,.91)*exp(-dot(glint,glint)*58.)*front;
    face+=awSkin*socket*.055;
    float blush=exp(-pow(abs(x-49.)/23.,2.)-pow(abs(y-86.)/14.,2.))*front;
    face=mix(face,face*vec3(1.16,.86,.81),blush*.54);
    float lipY=awMasculine?51.:49.;
    float lips=exp(-pow(x/21.,2.)-pow(abs(y-lipY)/6.,2.))*front;
    face=mix(face,face*vec3(1.12,.8,.77),lips*.59);
    // Fine, surface-locked grain and a softer cheek highlight.
    vec2 cell=floor(st*2600.);
    float grain=fract(52.982*fract(dot(cell,vec2(.06711,.00584))))-.5;
    face*=1.+.048*grain*(1.-socket);
    float closed=awBlink*(1.-smoothstep(.72,1.71,length(eye*vec2(.77,1.21))))*front;
    float lidLine=exp(-pow(abs(eye.y+.19-.08*eye.x*eye.x)*7.,2.));
    face=mix(face,awSkin*vec3(.53,.39,.32)*(1.-.88*lidLine),closed);
    float hairValue=awMasculine ? min(.58,pow(max(.001,value),.6)*1.42) : value*.66;
    vec3 dyed=awHair*hairValue+vec3(.044,.042,.058)*hairValue*hairValue;
    diffuseColor.rgb=mix(face,dyed,hairMask);
    awRough=mix(.64,.52,hairMask)-iris*.27*(1.-awBlink)-lips*.13-blush*.05;
  } else if (abs(region-4.)<.1) {
    float hem=abs(st.y-.308);
    float motif=abs(fract(st.x*16.)-.5);
    float stitch=1.-smoothstep(.013,.024,abs(hem-.11*motif));
    float binding=smoothstep(.54,.72,st.x)*(1.-smoothstep(.73,.8,st.x));
    vec3 trim=vec3(.68,.38,.13);
    diffuseColor.rgb=mix(diffuseColor.rgb,trim,.52*stitch+.12*binding);
    awRough=.52;
  } else if (awUV.w>2.9 && awUV.w<3.1) {
    awRough=.25;
  }
`;
// The slopes are measured along the map's own directions, found again here from how the map lies on the screen.
const relief = `
  if (awTilt.x!=0. || awTilt.y!=0.) {
    vec3 awQ0=dFdx(-vViewPosition), awQ1=dFdy(-vViewPosition);
    vec2 awS0=dFdx(awUV.xy), awS1=dFdy(awUV.xy);
    vec3 awA=cross(awQ1,normal), awB=cross(normal,awQ0);
    vec3 awT=awA*awS0.x+awB*awS1.x, awU=awA*awS0.y+awB*awS1.y;
    float awD=max(dot(awT,awT),dot(awU,awU));
    awTilt.z=sqrt(max(.02,1.-dot(awTilt.xy,awTilt.xy)));
    if (awD>0.) normal=normalize((awT*awTilt.x+awU*awTilt.y)*inversesqrt(awD)*faceDirection+normal*awTilt.z);
  }
`;
