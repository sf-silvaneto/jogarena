import * as T from 'three';
import {airShader} from './atmosphere.js';
import { height, FINISH } from './terrain.js';
import { stream } from './noise.js';

// Match the air between snow and lens on the opaque signs and people.
export function haze(materials,mountainAir) {
  const sight={value:new T.Vector4(0,0,0,0)},target=new T.Vector3();
  for(const mat of materials) {
    const compile=mat.onBeforeCompile;
    mat.blending=T.CustomBlending;
    mat.blendSrc=T.SrcAlphaFactor;
    mat.blendDst=T.OneMinusSrcAlphaFactor;
    mat.onBeforeCompile=shader=>{
      compile.call(mat,shader);
      shader.uniforms.mountainAir=mountainAir;
      shader.uniforms.venueSight=sight;
      // Cut away foreground scenery along the camera-to-rider sight line.
      // Keep these in the opaque pass so feathered edges depth-test like
      // ordinary scenery, and cast the same shadow even during cutaways.
      shader.fragmentShader=airShader+'uniform vec4 venueSight;\n'+
        shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
          #include <clipping_planes_fragment>
          float lensRange=length(vViewPosition);
          float visual=smoothstep(.26,.64,lensRange);
          if(cameraPosition.z < -1046.&&venueSight.w<=0.){
            float centre=1.-smoothstep(.21,1.035,length(vViewPosition.xy));
            visual=mix(visual,smoothstep(.85,1.97,lensRange),centre);
            // An improvised line can cross directly through an upright.
            // Fade that entire column, including its sponsor stamps.
            vec2 nearPost=vec2(abs(cameraPosition.x)-14.694,cameraPosition.z+1100.);
            if(dot(nearPost,nearPost)<10.24&&lensRange<6.){
              vec3 w=cameraPosition-transpose(mat3(viewMatrix))*vViewPosition;
              if(abs(abs(w.x)-14.694)<1.42&&abs(w.z+1100.)<1.31){
                visual=min(visual,smoothstep(1.94,3.2,length(nearPost)));
              }
            }
          }
          if(venueSight.w>0. && lensRange<venueSight.w+1.){
            float depthTo=dot(-vViewPosition,venueSight.xyz);
            float radius=length(-vViewPosition-venueSight.xyz*depthTo);
            // The short pole camera sees more of the staff at arm's
            // length than the chase camera. Keep its cutaway narrower.
            float margin=mix(.59,.867,smoothstep(3.35,4.6,venueSight.w))-.054*depthTo;
            float behind=smoothstep(venueSight.w-.28,venueSight.w+.36,depthTo);
            visual=min(visual,mix(smoothstep(margin,margin+.411,radius),1.,behind));
            // The close overhead beam vanishes in one piece as the
            // chase camera passes through it. Leave the uprights as guides.
            if(cameraPosition.y>2.24 && abs(cameraPosition.z)<5.){
              vec3 w=cameraPosition-transpose(mat3(viewMatrix))*vViewPosition;
              if(abs(w.z+1.4)<.27&&w.y>2.43&&abs(w.x)<2.5)
                visual=smoothstep(2.13,3.30,abs(cameraPosition.z+1.4));
            }
          }
          if(visual<.004)discard;
        `).replace('#include <opaque_fragment>',`
          vec3 dye = sRGBTransferOETF(vec4(outgoingLight,1.)).rgb;
          outgoingLight=sRGBTransferEOTF(vec4(throughAir(dye,lensRange),1.)).rgb;
          #include <opaque_fragment>
          gl_FragColor.a=visual;
        `);
    };
  }
  return (s,camera)=>{
    sight.value.w=0;
    if(camera&&!camera.userData.still&&(s.d<18||s.d>FINISH-58)){
      target.set(s.x,s.y+.94,-s.d).applyMatrix4(camera.matrixWorldInverse);
      const distance=target.length();
      if(distance>1.38&&distance<10) {
        target.normalize();
        sight.value.set(target.x,target.y,target.z,distance);
      }
    }
  };
}

// Small, feathered patches put weight on the snow even on overcast days.
export function footShadows(parent,patches,prints=[],stripe=false) {
  const position=[],colour=[],index=[],moving=[];
  for(const [x,d,w,h,alpha,motion] of patches){
    const k=position.length/3,n=12;
    if(motion)moving.push({first:k*3,last:(k+n+1)*3,motion});
    position.push(x,height(x,d)+.011,-d);
    colour.push(.013,.043,.125,alpha);
    for(let i=0;i<n;i++){
      const a=i*Math.PI*2/n;
      const xx=x+w*Math.cos(a),dd=d+h*Math.sin(a);
      position.push(xx,height(xx,dd)+.01,-dd);
      colour.push(.013,.043,.125,0);
      index.push(k,k+1+i,k+1+(i+1)%n);
    }
  }
  // Impressions made by the starter and photographer. Draw a recessed
  // heel, three toe lugs and a raised lip in the same pass as the contacts.
  for(const [x,d,angle,alpha] of prints) {
    const c=Math.cos(angle),s=Math.sin(angle);
    function patch(u,v,w,h,strength,lip=false) {
      const k=position.length/3,n=10;
      for(let i=-1;i<n;i++) {
        const a=i*2*Math.PI/n;
        const across=u+(i<0?0:w*Math.cos(a)),ahead=v+(i<0?0:h*Math.sin(a));
        const xx=x+across*c+ahead*s,dd=d+ahead*c-across*s;
        position.push(xx,height(xx,dd)+.012,-dd);
        const opacity=i<0?strength:0;
        if(lip)colour.push(1.36,1.5,1.61,opacity);
        else colour.push(.033,.103,.27,opacity);
        if(i>=0)index.push(k,k+1+i,k+1+(i+1)%n);
      }
    }
    patch(0,0,.111,.21,alpha*.67);
    patch(0,-.089,.073,.073,alpha);
    for(let i=0;i<3;i++)patch(0,.013+.043*i,.079,.044,alpha);
    patch(.071*c,.071*s,.034,.116,alpha*.96,true);
  }
  // Dye sprayed across the snow between the two timing cells. The soft
  // edge, interruptions and slight drift follow the same snow as the skis.
  if(stripe){
    const random=stream(315);
    const coverage=[0,.073,.36,.69,.88,.8,.67,.42,.104,0];
    const n=coverage.length;
    for(let i=0;i<=442;i++){
      const x=(i/221-1)*13.427;
      const drift=.017*Math.sin(x*2.88)+.025*Math.cos(x*1.19);
      const wear=.85+.21*random()-.25*Math.pow(random(),4);
      for(let j=0;j<n;j++){
        const d=FINISH+drift+(j-4.5)*.041+random()*.03;
        const k=position.length/3;
        position.push(x,height(x,d)+.01,-d);
        colour.push(.874,.049,.018,coverage[j]*wear*(.74+.32*random()));
        if(i&&j)index.push(k-n-1,k-1,k,k-n-1,k,k-n);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setIndex(index);
  geo.setAttribute('position',new T.Float32BufferAttribute(position,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colour,4));
  const mat=new T.MeshBasicMaterial({
    vertexColors:true,transparent:true,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
  });
  parent.add(new T.Mesh(geo,mat));
  if(moving.length){
    const attr=geo.attributes.position;
    attr.setUsage(T.DynamicDrawUsage);
    return ()=>{
      attr.clearUpdateRanges();
      for(const {first,last,motion} of moving){
        for(let i=first;i<last;i+=3){
          attr.array[i]=position[i]+motion.x;
          attr.array[i+1]=position[i+1]+motion.y;
          attr.array[i+2]=position[i+2]+motion.z;
        }
        attr.addUpdateRange(first,last-first);
      }
      attr.needsUpdate=true;
    };
  }
}

// Project the finish site once per sun angle into a small single-channel
// mask. The surface shader takes over from the moving shadow camera at 13 m.
// The base is a nearly flat shelf, so every structure projects onto snow.
export function corralLight(parent,staff,renderer,uniforms){
  const eye=new T.OrthographicCamera(-60,60,36,-36,1,220);
  const centre=new T.Vector3(0,height(0,FINISH),-FINISH-5);
  const site=new T.Scene();
  site.background=new T.Color(0);
  site.overrideMaterial=new T.ShaderMaterial({
    side:T.DoubleSide,depthWrite:false,depthTest:false,
    vertexShader:`
      void main(){
        vec4 p=vec4(position,1.);
        #ifdef USE_INSTANCING
          p=instanceMatrix*p;
        #endif
        gl_Position=projectionMatrix*modelViewMatrix*p;
      }`,
    fragmentShader:'void main(){gl_FragColor=vec4(1.);}'
  });
  eye.layers.set(21);
  parent.traverse(o=>{if(o.castShadow)o.layers.enable(21);});
  const buffer=new T.WebGLRenderTarget(2048,1280,{
    format:T.RedFormat,minFilter:T.LinearMipmapLinearFilter,
    generateMipmaps:true,depthBuffer:false
  });
  uniforms.corral.value=buffer.texture;
  let baked;
  renderer.domElement.addEventListener('webglcontextrestored',()=>{baked=undefined;});
  return (s,sunDir,weather)=>{
    if(weather===baked||weather==='storm')return;
    const outer=parent.parent,prev=staff.visible,rt=renderer.getRenderTarget();
    staff.visible=true;
    eye.position.copy(centre).addScaledVector(sunDir,110);
    eye.lookAt(centre);
    site.add(parent);
    try{
      renderer.setRenderTarget(buffer);
      renderer.render(site,eye);
      uniforms.corralView.value.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse);
      baked=weather;
    }finally{
      outer.add(parent);
      staff.visible=prev;
      renderer.setRenderTarget(rt);
    }
  };
}
