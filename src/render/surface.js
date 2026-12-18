import { Color } from 'three';
import { DYES } from '../sim/appearance.js';

// Keep the class rig's rim light. Each avatar owns only its palette uniforms,
// while the two painted costume maps and the shader program are shared.
export function bindSurface(material) {
  const before = material.onBeforeCompile;
  const params = {
    awFace:{value:null}, awHasFace:{value:false}, awIris:{value:new Color()},
    awAtlas:{value:null}, awPainted:{value:false}, awMasculine:{value:false},
    awDye:{value:new Color()}, awSkin:{value:new Color()}, awHair:{value:new Color()},
  };
  material.customProgramCacheKey = () => 'aw-rim-surface-v2';
  material.onBeforeCompile = (shader,renderer)=>{
    before.call(material,shader,renderer);
    Object.assign(shader.uniforms,params);
    shader.vertexShader = 'attribute vec3 awRest; varying vec3 awP; attribute vec4 awSurface; varying vec4 awUV;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nawUV=awSurface; awP=awRest/16.;');
    shader.fragmentShader = declarations + shader.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n'+paint)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=awRough;');
  };
  return (look,texture,face)=>{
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
  varying vec3 awP;
  uniform sampler2D awFace,awAtlas;
  uniform bool awHasFace;
  uniform vec3 awIris;
`;
const paint = `
  vec2 st=awUV.xy;
  float region=awUV.z;
  float awRough=.68;
  if (abs(region-1.)<.1 && awPainted) {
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
    float u=st.x+.018*sin(st.y*8.+st.x*5.);
    float fine=1.-smoothstep(.009,.052,fwidth(u));
    float fibres=.16*sin(56.*u+st.y)+.13*sin(133.*u+st.y)+.1*cos(221.*u);
    float crest=exp(-pow(abs(st.y-.418+.053*sin(u*4.))*14.,2.));
    diffuseColor.rgb*=.78+fibres*fine+.23*crest;
    diffuseColor.rgb+=vec3(.047,.043,.051)*crest*(.7+fibres);
    awRough=.47;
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
    face=mix(face,awIris*(.21+value*1.42)+paint*.26,iris*.81);
    face+=vec3(.29,.27,.26)*exp(-dot(eye+vec2(.24,.27),eye+vec2(.24,.27))*34.);
    face+=awSkin*socket*.035;
    float hairValue=awMasculine ? min(.58,pow(max(.001,value),.6)*1.42) : value*.66;
    vec3 dyed=awHair*hairValue+vec3(.044,.042,.058)*hairValue*hairValue;
    diffuseColor.rgb=mix(face,dyed,hairMask);
    awRough=mix(.72,.49,hairMask)-iris*.21;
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
