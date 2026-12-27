import * as T from 'three'

export const ink=0x11121a, carbon=0x1e2229, rubber=0x17151a, iron=0x424552, alloy=0x999eac
export const chrome=0xe3e4e1, bronze=0xf6ac50, cobalt=0x086ad1, chalk=0xfff2dc

// Salitre, Marea, Faro. Slot zero is bare hardware.
const palettes=Array.from({length:3},()=>[new T.Color()])
function swatch(...colors){
  const slot=palettes[0].length
  colors.forEach((hex,i)=>palettes[i].push(new T.Color(hex)))
  return {slot,base:colors[0]}
}

const navy=0x0b1c35,sea=0x14ddcb,flare=0xff4c30,foam=0xfff9ea,gold=0xfddd49
export const accent   = swatch(flare,sea,gold)
export const cloth    = swatch(navy,0x122a4d,0x251d40)
export const seam     = swatch(0x82352e,0x085f70,0xa35526)
export const stripe   = swatch(0xf34824,0x13a492,0xffae34)
export const number   = swatch(navy,0x122a4d,0x251d40)
export const bib      = swatch(foam,sea,gold)
export const yoke     = swatch(flare,0x109cbe,flare)
export const trim     = swatch(0x193253,sea,0x563754)
export const panel    = swatch(navy,0x0c3350,flare)
export const backhand = swatch(0x18213a,0x175061,0x321e46)
export const emblem   = swatch(foam,gold,foam)
export const shell    = swatch(foam,sea,gold)
export const lens     = swatch(0x61bfea,0xe9a64f,0x736fcd)
export const paint    = swatch(flare,0x10aebb,gold)
export const mint     = swatch(sea,gold,flare)
export const bar      = swatch(carbon,0x1f2d45,0x321830)
export const armFlash = swatch(flare,sea,flare)
export const legFlash = swatch(navy,0x122a4d,0x251d40)

// Gloss and metal content are stored per vertex, so hardware, paint and
// fabric can share the same draw and still catch the sun differently.
const finishes=new Map([
  [ink,[.3,.1]], [carbon,[.49,.19]], [rubber,[.05,0]],
  [iron,[.64,.63]], [alloy,[.73,.69]], [chrome,[.92,.82]],
  [paint,[.78,.24]], [mint,[.55,.13]], [bronze,[.8,.78]], [cobalt,[.61,.46]],
])
const matte=[.12,0]
export const finish=color=>finishes.get(color) || finishes.get(color.base) || matte

// Unroll the two halves of a sleeve, jersey or helmet in the vertex shader.
// Working in the rest pose keeps the print attached while joints stretch.
const unwrap=`
  paper=position.xy;
  if(dye>0){
    vColor.rgb=dyes[dye]*coat.w;
    float x=max(abs(position.x),.00001);
    if(dye==${bib.slot} || dye==${yoke.slot}){
      float mid=.023*sin(3.14159*position.y)-.01;
      paper=vec2(.147*atan(.79*x,position.z-mid),position.y*.554);
    } else if(dye==${trim.slot} || dye==${panel.slot}){
      paper=vec2(.057*atan(x,position.z),.294*position.y);
    } else if(dye==${shell.slot}){
      paper=vec2(.122*atan(x,position.z-.013),position.y);
    } else if(dye==${backhand.slot}){
      paper=position.xz+vec2(0.,.42*position.y);
    } else if(dye==${paint.slot}){
      paper=position.xy+position.z*vec2(.12,-.49);
    }
  }`

// Keep the numeral field quiet at distance and leave small piping, decals
// and hardware in solid colours.
const print=`
  vec3 blue=vec3(.004,.013,.045);
  vec3 scarlet=vec3(1.,.071,.022);
  vec3 tide=vec3(.007,.725,.597);
  vec3 yellow=vec3(1.,.723,.069);
  vec3 cream=vec3(1.,.946,.831);
  vec3 accent=kitId==0?scarlet:kitId==1?tide:yellow;
  if(dye==${bib.slot} || dye==${yoke.slot} || dye==${backhand.slot} ||
     dye==${trim.slot} || dye==${panel.slot} || dye==${shell.slot} || dye==${paint.slot}){
    float width=length(fwidth(paper));
    float detail=1.-smoothstep(.008,.032,width);
    vec3 contrast=kitId==0?tide:kitId==1?yellow:scarlet;
    vec2 uv=paper;
    bool jersey=dye==${bib.slot};
    bool frame=dye==${paint.slot};
    bool lid=dye==${shell.slot};
    bool glove=dye==${backhand.slot};

    // Diagonal fields meet like a hillside of stepped roofs. The colours
    // fold back towards the spine. Keep the rear number panel clear.
    if(jersey||lid){
      float x=uv.x,y=uv.y;
      if(lid){x*=1.4;y=.284+1.58*y;}
      float side=smoothstep(.113,.153,x);
      float drop=y-.61*x;
      float key=.009+.25*width;
      float flank=smoothstep(.246-key,.246+key,drop);
      diffuseColor.rgb=mix(diffuseColor.rgb,blue,side*(1.-flank));
      float cut=drop+.047+.015*floor(x*26.);
      float strip=1.-smoothstep(.018-key,.018+key,abs(cut-.195));
      diffuseColor.rgb=mix(diffuseColor.rgb,contrast,side*strip);
      float line=1.-smoothstep(.006,.012,abs(drop-.216));
      diffuseColor.rgb=mix(diffuseColor.rgb,accent,side*line);
      if(lid){
        float meridian=1.-smoothstep(.042,.046,abs(x-.115));
        diffuseColor.rgb=mix(diffuseColor.rgb,accent,meridian);
        diffuseColor.rgb=mix(diffuseColor.rgb,blue,smoothstep(.131,.133,paper.y));
        roughnessFactor=.385;
      }
    }else{
      vec2 q=uv;
      if(glove)q=vec2(abs(q.x),q.y)*1.75;
      float wave=q.y+.58*q.x-.08;
      if(kitId==1)wave+=.009*sin(35.*q.x+11.*q.y);
      if(kitId==2)wave+=.026*floor(22.*q.x);
      float stripe=abs(fract(9.4*wave)-.5);
      vec3 band=wave<0.?accent:contrast;
      float weight=(frame?.42:glove?.86:.66)*detail;
      float thin=1.-smoothstep(.038,.062,stripe);
      diffuseColor.rgb=mix(diffuseColor.rgb,band,thin*weight);
      float fade=1.-smoothstep(.1,.5,stripe);
      vec2 dots=q*vec2(156.,145.);
      dots.x+=.5*floor(dots.y);
      float stamp=1.-smoothstep(.04,.26,length(fract(dots)-.5));
      float pattern=fade*stamp*(1.-smoothstep(.25,.82,length(fwidth(dots))));
      diffuseColor.rgb=mix(diffuseColor.rgb,band,.41*pattern);
      if(frame){
        float edge=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
        diffuseColor.rgb+=.072*edge*edge*cream;
        roughnessFactor=.246;
      }
    }
  }
  // Perforated running fabric and the two rows of overlock stitching
  // are only resolved on the nearest sleeves. Fade out at a distance.
  if(dye==${panel.slot} || dye==${trim.slot} || dye==${backhand.slot}){
    bool glove=dye==${backhand.slot};
    vec2 uv=glove?vPart.xz+vec2(0.,.42*vPart.y):vec2(.052*atan(vPart.x,vPart.z),vPart.y);
    vec2 dots=uv*vec2(138.,175.);
    float aa=length(fwidth(dots));
    float keep=1.-smoothstep(.29,.88,aa);
    dots.x+=.5*floor(dots.y);
    vec2 st=fract(dots)-.5;
    float vent=1.-smoothstep(.083,.172+aa*.32,length(st));
    float cuff=smoothstep(.134,.18,abs(uv.y));
    float thread=1.-smoothstep(.004,.008,abs(abs(uv.x)-.052));
    thread*=step(.25,fract(uv.y*102.+.2));
    diffuseColor.rgb*=1.-keep*(vent*(glove?.61:.47)+thread*cuff*.32);
    if(glove){
      float rib=abs(uv.x)*.51+uv.y;
      float stripe=1.-smoothstep(.0015,.003,abs(rib-.051));
      diffuseColor.rgb*=1.-.41*stripe;
    }
  }
  // Bold diagonal flashes wrap around the elbow and run down each
  // outside seam. The narrow pale trim catches light through the folds.
  if(dye==${armFlash.slot} || dye==${legFlash.slot}){
    bool sleeve=dye==${armFlash.slot};
    float h=paper.y;
    float cut=sleeve?.31*(h-.58)+.5*vPart.z : abs(paper.x)-.058-.19*vPart.z-.16*abs(h-.24);
    float width=max(.001,.5*fwidth(cut));
    vec3 band=sleeve?blue:accent;
    diffuseColor.rgb=mix(diffuseColor.rgb,band,smoothstep(-width,width,cut));
    float pipe=1.-smoothstep(.004-width,.004+width,abs(cut));
    diffuseColor.rgb=mix(diffuseColor.rgb,cream,pipe*min(1.,.005/width));
  }
`

export function kitMaterials() {
  const lit=new T.MeshStandardMaterial({vertexColors:true})
  const kitId={value:0}, dyes={value:palettes[0]}
  function kit(id){
    const selected=Number.isInteger(id)&&palettes[id]?id:0
    kitId.value=selected
    dyes.value=palettes[selected]
  }
  lit.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{kitId,dyes})
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`
      #include <common>
      attribute vec4 coat;
      uniform int kitId;
      uniform vec3 dyes[${palettes[0].length}];
      flat varying int dye;
      varying vec2 paper;
      varying vec2 vCoat;
      varying vec3 vPart;`).replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vCoat = coat.xy;
      dye = int(coat.z);
      ${unwrap}
      vPart = position * vec3(1., length(modelMatrix[1].xyz), 1.);`)
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`
      #include <common>
      uniform int kitId;
      flat varying int dye;
      varying vec2 paper;
      varying vec2 vCoat;
      varying vec3 vPart;`).replace('#include <metalnessmap_fragment>',`
      #include <metalnessmap_fragment>
      roughnessFactor = .85 - .650 * vCoat.x;
      metalnessFactor = vCoat.y;
      vec2 weave = (vPart.xy + vPart.z * vec2(.92, -.30)) * 1950.;
      vec2 fade = vec2(1.) - smoothstep(vec2(.4), vec2(3.), fwidth(weave));
      diffuseColor.rgb *= 1. + .07 * (1.-vCoat.x) * dot(sin(weave), fade);`)
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+print)
      .replace('#include <opaque_fragment>',`
      // Recover the coloured fill reaching this surface, including open
      // sky, lamps and the very small amount of light inside a house.
      vec3 bounce = reflectedLight.indirectDiffuse / max(vec3(.001),material.diffuseColor);
      vec3 view = normalize(vViewPosition);
      vec3 ray = reflect(-view,normal);
      float elevation = inverseTransformDirection(ray,viewMatrix).y;
      vec3 sky = mix(vec3(.31,.26,.23),vec3(.28,.50,.89), smoothstep(-.23,.15,elevation));
      sky += 1.1 * (1. - smoothstep(.0,.14,abs(elevation-.06)));
      vec3 tint = mix(vec3(.058),diffuseColor.rgb,vCoat.y);
      outgoingLight += sky * tint * vCoat.x * smoothstep(-.018,.1,dot(bounce,vec3(.333)));
      // The matte weave picks up broad grazing highlights from the
      // surroundings, particularly on the shoulders and padded joints.
      float edge = 1.-clamp(dot(normal,view),0.,1.);
      float fabric = 1.-smoothstep(.15,.52,vCoat.x);
      float sheen = .011 + edge*edge*(.25+.16*elevation);
      outgoingLight += fabric * (.51*reflectedLight.indirectDiffuse + sheen*bounce);
      #include <opaque_fragment>`)
  }
  // Main and shadow passes use the same camera layer mask. Keep hidden
  // helmet parts in that mask, but omit their depth and colour writes.
  const shadowOnly=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false})
  return {lit,shadowOnly,kit}
}
