import { Color } from 'three';
import { DYES } from '../sim/appearance.js';

// Keep the class rig's rim light. Each avatar owns only its palette uniforms,
// while the two painted costume maps and the shader program are shared.
export function bindSurface(material) {
  const before = material.onBeforeCompile;
  const params = {
    awAtlas:{value:null}, awPainted:{value:false}, awMasculine:{value:false},
    awDye:{value:new Color()}, awSkin:{value:new Color()}, awHair:{value:new Color()},
  };
  material.customProgramCacheKey = () => 'aw-rim-surface-v2';
  material.onBeforeCompile = (shader,renderer)=>{
    before.call(material,shader,renderer);
    Object.assign(shader.uniforms,params);
    shader.vertexShader = 'attribute vec4 awSurface; varying vec4 awUV;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nawUV=awSurface;');
    shader.fragmentShader = declarations + shader.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n'+paint)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=awRough;');
  };
  return (look,texture)=>{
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
  uniform sampler2D awAtlas;
  float awGrain(vec2 p) {
    vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
    v+=dot(v,v.yzx+33.33);
    return fract((v.x+v.y)*v.z);
  }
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
  } else if (abs(region-3.)<.1) {
    vec2 cheek=(st-vec2(.5,.316))*vec2(1.,1.35);
    float cheekMask=exp(-dot(cheek,cheek)*10.)*smoothstep(.02,.13,abs(cheek.x));
    float stipple=awGrain(floor(st*210.));
    // Warm the midtones and keep a little reflected light under the brow.
    diffuseColor.rgb+=awSkin*vec3(.04,.022,.018);
    if (awMasculine) {
      float jaw=1.-smoothstep(.09,.21,st.y-abs(cheek.x)*.22);
      diffuseColor.rgb*=1.-jaw*(.095+.136*stipple);
    }
    diffuseColor.rgb*=1.+(.035*(stipple-.5)-.2*step(.975,stipple)*cheekMask)*(1.-smoothstep(.003,.012,fwidth(st.x)));
    awRough=.66;
  } else if (abs(region-4.)<.1) {
    float hem=abs(st.y-.308);
    float motif=abs(fract(st.x*16.)-.5);
    float stitch=1.-smoothstep(.013,.024,abs(hem-.11*motif));
    float binding=smoothstep(.54,.72,st.x)*(1.-smoothstep(.73,.8,st.x));
    vec3 trim=vec3(.68,.38,.13);
    diffuseColor.rgb=mix(diffuseColor.rgb,trim,.52*stitch+.12*binding);
    awRough=.52;
  } else if (abs(region-5.)<.1) {
    diffuseColor.rgb=mix(diffuseColor.rgb,awSkin*vec3(.48,.232,.22),awMasculine ? .74 : .31);
    float line=abs(st.y-.5);
    diffuseColor.rgb*=.42+.61*smoothstep(.0,.14,line)+.09*awGrain(floor(st*90.));
    awRough=.54;
  } else if (abs(region-6.)<.1) {
    diffuseColor.rgb=mix(diffuseColor.rgb,awHair*.25,.37)*(.75+.26*sin(133.*st.x-4.*st.y));
  } else if (awUV.w>2.9 && awUV.w<3.1) {
    awRough=.25;
  }
`;
