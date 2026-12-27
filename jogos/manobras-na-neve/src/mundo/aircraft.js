import * as T from 'three';
import {Kit} from './alpine-kit.js';
import {height,base,smooth} from './terrain.js';
import {judgeEye} from './sight.js';

const tau=2*Math.PI;
const {sin,cos,hypot,abs}=Math;
const above=(a,b,width)=>(a+b+hypot(a-b,width))*.5;
const red=0xe6381d, orange=0xff651d, ivory=0xf2f1df;
const navy=0x19293b, carbon=0x101925, rubber=0x222e38;
const steel=0xa4b0b5, grey=0x53616b, glass=0x142632, amber=0xfeb132;

// The pilot sweeps ahead of the skier, deeper into the valley in poor
// visibility. Compute the flight directly from the clock so a replay seek
// or a change of lens cannot move the aircraft.
export function flight(s,time,weather,out={}){
  const storm=weather==='storm';
  const phase=time*(storm?.087:.112)+1.35;
  const sweep=storm?145:103;
  const x=s.x*.54+sweep*sin(phase)+11*sin(.263*time+.42);
  const d=s.d+(storm?252:106)+53*cos(phase)+5*cos(.323*time+.12);
  const nominal=base(s.d);
  const cruise=nominal+(storm?46:-20)+8*sin(phase*2-.6);
  // Above the long lens' line of sight when crossing the camera axis.
  // Fly the broad profile of the face, clearing improvised ridge lines
  // and unusually big airs too. Round off the top of the pass and limit
  // the change in altitude as the helicopter banks across the sightline.
  const slope=(judgeEye.x-s.x)/(judgeEye.d-s.d);
  const across=(x-s.x-slope*(d-s.d))/hypot(1,slope);
  const body=above(nominal+5,s.y+1.2,9);
  const sight=body+(judgeEye.y-body)*(d-s.d)/(judgeEye.d-s.d);
  const arc=sight+28-.84*(hypot(across,10)-10);
  // A smooth terrain envelope avoids copying each short wave and cornice
  // into the aircraft movement. The outer shoulders need extra clearance.
  const ridge=17*smooth(98,380,d)*smooth(940,833,d)
    +17*smooth(870,974,d)*smooth(1110,1020,d)+30*smooth(209,348,abs(x));
  const terrain=above(base(d)+29+ridge,height(x,d)+20,7)+(storm?35:0);
  out.x=x;
  out.y=above(above(cruise,arc,13),terrain,11);
  out.d=d;
  out.pitch=-.079-.043*cos(phase)+.013*sin(.617*time+.4);
  out.yaw=-.86*cos(phase)-.22*cos(.263*time+.42)-.11;
  out.bank=.172*sin(phase)+.054*sin(.263*time+.42);
  return out;
}

export function launchDrone(s,time,out={}){
  const launch=smooth(.2,13,s.d);
  out.x=-2.33+.55*sin(.94*time)-3.2*launch;
  out.y=height(0,10.2)+4.39+.17*sin(1.47*time)+launch*3.1;
  out.d=10.21-.49*cos(time)+launch*1.32;
  out.pitch=-.12-.066*cos(time*2.13)+.065*launch;
  out.yaw=.52+.095*cos(.61*time)+.68*launch;
  out.bank=.065*sin(time*2.7)-.12*launch;
  return out;
}

export function airframePaint(){
  const mat=new T.MeshPhongMaterial({vertexColors:true,specular:0x27313c,shininess:38});
  mat.customProgramCacheKey=()=> 'airframe';
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float glass; varying float canopy;\n'+
      shader.vertexShader.replace('#include <begin_vertex>',`
        canopy=glass;
        #include <begin_vertex>
      `);
    shader.fragmentShader='varying float canopy;\n'+
      shader.fragmentShader.replace('#include <opaque_fragment>',`
        if(canopy>.5){
          vec3 ray=reflect(-normalize(vViewPosition),normal);
          vec3 r=inverseTransformDirection(ray,viewMatrix);
          float horizon=r.y+.062*sin(r.x*11.)*sin(r.z*17.);
          vec3 tint=mix(vec3(.018,.037,.048),vec3(.054,.132,.231),
                        smoothstep(-.1,.5,horizon));
          tint+=vec3(.104,.176,.203)*exp(-abs(horizon)*19.);
          outgoingLight=outgoingLight*.45+tint;
        }
        #include <opaque_fragment>
      `);
  };
  return mat;
}

function airframe(kit,parent,paint,windows=[]){
  const mesh=kit.mesh(parent,paint,false);
  const mask=new Uint8Array(kit.p.length/3);
  for(const i of windows)mask[i]=1;
  mesh.geometry.setAttribute('glass',new T.BufferAttribute(mask,1));
  return mesh;
}

// Each window shares its curved boundary with adjacent sheet metal.
// Separate overlays would flicker under the 2 km long lens.
function cabin(kit,windows){
  // Station, centre height, half beam, half height.
  const hull=[
    [-2.89,-.328,.035,.057],[-2.84,-.31,.31,.178],
    [-2.675,-.207,.585,.434],[-2.39,-.114,.805,.629],
    [-2.06,-.045,.925,.749],[-1.812,.005,.983,.82],
    [-1.736,.016,.993,.836],[-1.45,.039,1.035,.889],
    [-.65,.046,1.056,.922],[-.492,.047,1.06,.924],
    [.481,.06,1.014,.893],[.683,.06,1.004,.885],
    [1.173,.066,.933,.831],[1.33,.072,.905,.8],
    [1.766,.132,.78,.657],[2.235,.235,.59,.47],
    [2.704,.351,.337,.281],[2.93,.42,.255,.214]
  ];
  const arch=[0,.052,.31,.544,.706,.789,.956,1.382,1.653,1.843,
    1.927,2.076,2.154,2.36,2.45,2.69,Math.PI];
  const shared=new Map();
  for(const side of [-1,1]){
    function point(i,j,dye){
      const [z,y,w,h]=hull[i],a=arch[j];
      const key=(j===0||j===arch.length-1?1:side)*(i*128+j+1)*0x1000000+dye;
      if(shared.has(key))return shared.get(key);
      const square=v=>Math.sign(v)*Math.pow(abs(v),i<4?.95:.798);
      const id=kit.point(side*w*square(sin(a)),y+h*square(cos(a)),z,dye);
      shared.set(key,id);
      if(dye===glass)windows.push(id);
      return id;
    }
    for(let i=0;i<hull.length-1;i++)for(let j=0;j<arch.length-1;j++){
      const front=i>=1&&i<=4&&j>=1&&j<9;
      const door=(i===6||i===7)&&j>=5&&j<9||(i===9||i===11)&&j>=6&&j<8;
      const trim=i<=5&&j<10||i>=6&&i<=7&&j>=4&&j<10||
        (i===9||i===11)&&j>=5&&j<9;
      const stripe=j===11||j===12&&i>=11;
      const dye=front||door?glass:trim?carbon:stripe?ivory:j>13?navy:
        j===13?orange:i>=12&&j<=4?ivory:red;
      const a=point(i,j,dye),b=point(i+1,j,dye);
      const c=point(i+1,j+1,dye),d=point(i,j+1,dye);
      if(side>0)kit.quad(a,b,c,d);
      else kit.quad(a,d,c,b);
    }
  }
  kit.oval(carbon,0,-.328,-2.877,.092,.083,.06,8,4);
}

function boom(kit){
  // A narrow angled drive shaft and swept two-sided fin.
  const first=kit.p.length/3;
  kit.loft(red,[
    [2.51,.357,.327,-.333],[3.1,.247,.221,-.443],
    [3.242,.239,.216,-.467],[3.272,.237,.215,-.472,0,ivory],
    [5.154,.157,.148,-.769,0,ivory],[5.187,.156,.147,-.773],
    [5.443,.144,.139,-.81],[5.474,.143,.137,-.814,0,ivory],
    [5.71,.136,.13,-.85,0,ivory],[5.74,.135,.13,-.852],
    [6.57,.118,.116,-.972],[6.839,.081,.092,-1.01]
  ],12).transform(first,new T.Matrix4().makeRotationX(Math.PI*.5));
  kit.loft(red,[
    [.229,.03,.146,6.365],[.34,.062,.175,6.4],
    [.96,.106,.413,6.57],[1.237,.085,.451,6.652],
    [1.813,.062,.373,6.865],[1.854,.062,.363,6.878,0,ivory],
    [2.073,.046,.335,6.988,0,ivory],[2.114,.046,.336,7.003],
    [2.267,.034,.32,7.059]
  ],8,0,.69)
    .tube(steel,[-.135,1.245,6.71],[.245,1.245,6.71],.104,.073)
    .oval(grey,.258,1.245,6.71,.094,.112,.111,7,4)
    .tube(carbon,[0,.245,6.403],[0,-.13,6.914],.02)
    .tube(carbon,[0,-.13,6.914],[0,.295,6.612],.019);
  for(const sign of [-1,1]){
    const n=kit.p.length/3;
    kit.loft(ivory,[
      [0,.042,.371,4.946],[1.01,.036,.26,5.073],
      [1.037,.036,.26,5.073,0,red],[1.286,.029,.212,5.137,0,red]
    ],8,0,.719).transform(n,new T.Matrix4().makeRotationZ(sign*Math.PI*.5)
      .setPosition(0,.736,0));
    kit.loft(red,[
      [.649,.023,.12,5.15,sign*1.225],
      [.733,.033,.196,5.143,sign*1.259],[.923,.023,.125,5.242,sign*1.265]
    ],6);
  }
}

function nacelle(kit){
  // Intake cowls and heat-darkened exhausts, with the mast in between.
  const first=kit.p.length/3;
  kit.loft(ivory,[
    [-1.156,.364,.051,-.829],[-.824,.539,.158,-.93],
    [-.508,.631,.225,-1.034],[.239,.769,.34,-1.044],
    [1.072,.716,.343,-.955],[1.674,.518,.292,-.848],
    [2.02,.271,.187,-.68]
  ],12,0,.72).transform(first,new T.Matrix4().makeRotationX(Math.PI*.5));
  for(const side of [-1,1]){
    const a=.444*side;
    kit.tube(grey,[a,1.066,1.023],[a,1.082,1.661],.203,.172)
      .tube(carbon,[a,1.082,1.663],[a,1.083,1.691],.146,.144)
      .oval(carbon,.612*side,1.033,-.218,.132,.183,.391,8,4)
      .tube(steel,[side*.41,.892,-.842],[side*.615,1.228,-.062],.032);
    for(let i=0;i<3;i++){
      kit.bar(grey,.743*side,.957+.074*i,-.22,.02,.019,.412);
      kit.bar(grey,.735*side,1.015,.425+i*.096,.023,.196,.043,-.243);
    }
  }
  kit.tube(grey,[0,1.347,0],[0,1.469,0],.316,.215)
    .tube(carbon,[0,1.45,0],[0,1.862,0],.104)
    .tube(steel,[0,1.542,0],[0,1.63,0],.265,.247)
    .tube(grey,[0,1.82,0],[0,1.942,0],.337,.298);
  for(let i=0;i<4;i++){
    const a=i*Math.PI*.5+.48;
    kit.tube(steel,[.226*sin(a),1.56,.226*cos(a)],[.32*sin(a),1.839,.32*cos(a)],.029);
  }
}

function fittings(kit){
  for(const side of [-1,1]){
    const x=1.136*side;
    kit.tube(rubber,[x,-1.392,1.83],[x,-1.392,-1.9],.054)
      .tube(rubber,[x,-1.392,-1.9],[x,-1.318,-2.139],.054)
      .tube(rubber,[x,-1.318,-2.139],[x,-1.095,-2.374],.054,.041)
      .tube(grey,[x,-1.35,-.918],[x,-1.35,-.583],.067)
      .tube(grey,[x,-1.35,.94],[x,-1.35,1.239],.067)
      .tube(steel,[x*.965,-.805,-.88],[x*.965,-.805,.536],.026)
      .tube(steel,[x*.684,-.511,-.824],[x*.965,-.805,-.824],.023)
      .tube(steel,[x*.684,-.493,.48],[x*.965,-.805,.48],.023)
      .bar(grey,side*1.035,-.279,-.656,.049,.043,.187)
      .bar(grey,side*1.039,-.254,-.271,.046,.038,.188);
    for(const z of [-.813,1.073]){
      kit.tube(navy,[x*.397,-.593,z],[x*.91,-.877,z],.077,.07)
        .tube(navy,[x*.885,-.832,z],[x,-1.355,z],.07,.06);
    }
  }
  kit.tube(steel,[0,-.74,-1.865],[0,-.94,-1.865],.116)
    .tube(navy,[0,-.885,-1.865],[0,-.953,-1.865],.213)
    .tube(carbon,[0,.718,2.118],[0,1.225,2.374],.017,.008)
    .tube(carbon,[0,-.236,2.015],[0,-.59,2.152],.034,.018);
}

// Integrate a tapered blade over a short shutter interval. Outboard
// sections sweep through more air, so spread their opacity more thinly.
function rotor(radius,count,speed,chord,rise,tip){
  const position=[],rgba=[],index=[];
  const c=new T.Color(),samples=[0,.11,.36,.5,.64,.89,1];
  const radial=[.045,.086,.131,.198,.44,.79,.888,.906,.966,.981,1];
  for(let n=0;n<count;n++){
    for(let k=0;k<radial.length;k++){
      const u=radial[k],r=radius*u;
      const width=chord*(.48+.52*smooth(.1,.2,u)-.29*smooth(.66,1,u));
      const sweep=speed/238+width/r;
      const density=Math.min(1,width/(r*sweep)*1.53);
      c.set(k<2?grey:k===7||k===8?tip:k>5?carbon:rubber);
      for(let j=0;j<samples.length;j++){
        const offset=samples[j]-.5;
        const a=tau*n/count+sweep*offset-.043*u*u;
        const id=position.length/3;
        position.push(r*sin(a),rise*u*u-width*.21*offset,r*cos(a));
        rgba.push(c.r,c.g,c.b,density*(1-smooth(.22,.5,abs(offset))));
        const prev=id-samples.length;
        if(j&&k)index.push(prev-1,id-1,id,prev-1,id,prev);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(position,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgba,4));
  g.setIndex(index);
  return g;
}

function blurMaterial(){
  return new T.MeshBasicMaterial({vertexColors:true,transparent:true,
    depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
}

function place(body,f){
  body.position.set(f.x,f.y,-f.d);
  body.rotation.set(f.pitch,f.yaw,f.bank,'YXZ');
}

// The lens stays on the skier independently of body pitch and bank.
function gimbal(body,paint,y,z,radius){
  const kit=new Kit();
  kit.oval(carbon,0,0,0,1,1,1,10,6)
    .tube(grey,[0,0,.738],[0,0,1.093],.586,.569,10)
    .tube(0x102637,[0,0,1.093],[0,0,1.195],.487,.442,10)
    .tube(0x44729a,[0,0,1.195],[0,0,1.211],.337,.318,10);
  const pod=airframe(kit,body,paint);
  pod.position.set(0,y,z);
  pod.scale.setScalar(radius);
  const target=new T.Vector3(),forward=new T.Vector3(0,0,1),q=new T.Quaternion();
  return s=>{
    target.set(s.x,s.y+1.04,-s.d).sub(body.position)
      .applyQuaternion(q.copy(body.quaternion).invert()).sub(pod.position);
    pod.quaternion.setFromUnitVectors(forward,target.normalize());
  };
}

export function gateDrone(parent,paint){
  const body=new T.Group(),kit=new Kit(),stations=[];
  parent.add(body);
  kit.loft(carbon,[
    [-.059,.077,.143],[-.036,.122,.196],[.019,.134,.208],
    [.027,.137,.214,0,0,ivory],[.081,.116,.183,-.011,0,ivory],
    [.103,.064,.115,-.032,0,ivory]
  ],12,0,.687)
    .tube(steel,[0,-.04,.081],[0,-.126,.081],.031);
  for(const sign of [-1,1]){
    const x=sign*.366;
    kit.tube(carbon,[x*.247,0,0],[x*.633,-.29,-.028],.015)
      .tube(carbon,[x*.633,-.289,-.207],[x*.633,-.289,.153],.016)
      .tube(grey,[sign*.097,-.126,.106],[sign*.073,-.066,.075],.019)
      .oval(steel,sign*.092,-.159,.078,.013,.034,.033,7,4);
    for(const z of [-.273,.273]){
      kit.tube(carbon,[x*.198,.012,z*.31],[x,.072,z],.032,.021)
        .tube(ivory,[x*.197,.014,z*.31],[x*.48,.039,z*.548],.038,.032)
        .tube(carbon,[x,.034,z],[x,.108,z],.041)
        .tube(grey,[x,.095,z],[x,.137,z],.038,.029)
        .tube(carbon,[x,.137,z],[x,.152,z],.017)
        .oval(sign<0?0xff4321:0x9cfe42,x,.026,z,.037,.022,.037,7,4);
      stations.push({x,z,spin:sign*Math.sign(z)});
    }
  }
  airframe(kit,body,paint).castShadow=true;
  const aim=gimbal(body,paint,-.157,.094,.094);
  const props=new T.InstancedMesh(rotor(.221,3,397,.029,.002,amber),blurMaterial(),4);
  body.add(props);
  const pose={},rot=new T.Matrix4();
  return (s,time)=>{
    body.visible=s.d<90;
    if(!body.visible)return;
    place(body,launchDrone(s,time,pose));
    aim(s);
    for(let i=0;i<stations.length;i++){
      const {x,z,spin}=stations[i];
      props.setMatrixAt(i,rot.makeRotationY(time*spin*(394+1.7*i)+i)
        .setPosition(x,.142,z));
    }
    props.instanceMatrix.needsUpdate=true;
  };
}

// The close shadow map follows the rider. The helicopter's shadow falls a
// hundred metres farther down the face. Follow its sun ray with a small
// patch of the same metre grid and project the silhouette on that patch.
function movingShadow(scene){
  const geometry=new T.BufferGeometry(),w=41,h=27,index=[];
  const vertices=new T.BufferAttribute(new Float32Array(w*h*3),3);
  vertices.setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position',vertices);
  for(let j=1;j<h;j++)for(let i=1;i<w;i++){
    const k=j*w+i;
    index.push(k-w-1,k-w,k-1,k-1,k-w,k);
  }
  geometry.setIndex(index);
  const uniforms={
    origin:{value:new T.Vector3()},sun:{value:new T.Vector3()},
    up:{value:new T.Vector3()},aft:{value:new T.Vector3()},
    reach:{value:0},strength:{value:0},dye:{value:new T.Color()}
  };
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,
    polygonOffsetFactor:-2,polygonOffsetUnits:-2,uniforms,
    vertexShader:`
      uniform vec3 origin;
      varying vec3 shadowPoint;
      void main(){
        shadowPoint=position-origin;
        gl_Position=projectionMatrix*viewMatrix*vec4(position+vec3(0.,.075,0.),1.);
      }`,
    fragmentShader:`
      uniform vec3 sun,up,aft,dye;
      uniform float reach,strength;
      varying vec3 shadowPoint;
      vec3 projected(vec3 p){return p-sun*dot(p,sun);}
      float beam(vec3 p,vec3 a,vec3 b,float r,float blur){
        vec3 axis=b-a;
        float t=clamp(dot(p-a,axis)/max(.00001,dot(axis,axis)),0.,1.);
        float d=length(p-a-t*axis);
        return min(1.,r/blur)*(1.-smoothstep(r-blur,r+blur,d));
      }
      void main(){
        vec3 p=projected(shadowPoint);
        float fade=1.-smoothstep(9.,16.,abs(dot(shadowPoint,sun)+reach));
        vec3 face=normalize(cross(dFdx(shadowPoint),dFdy(shadowPoint)));
        fade*=smoothstep(.03,.34,dot(face,sun));
        float r=max(.0047*reach,.35*fwidth(length(p)))+.065;
        if(dot(p,p)>95.||fade<.001)discard;
        vec3 tail=projected(aft),mast=projected(up),side=projected(cross(up,aft));
        float shade=beam(p,-1.63*tail,1.22*tail,1.04,r);
        shade=max(shade,beam(p,-2.11*tail-.2*mast,-1.73*tail,.71,r));
        shade=max(shade,beam(p,.86*mast,.76*mast+tail,.577,r));
        shade=max(shade,beam(p,1.33*tail,6.67*tail+mast,.246,r));
        shade=max(shade,beam(p,6.43*tail+.35*mast,7.06*tail+2.13*mast,.316,r));
        vec3 fin=5.06*tail+.736*mast;
        shade=max(shade,beam(p,fin-1.2*side,fin+1.2*side,.189,r));
        vec3 gear=p+1.37*mast;
        shade=max(shade,beam(gear+1.106*side,-2.*tail,1.8*tail,.078,r));
        shade=max(shade,beam(gear-1.106*side,-2.*tail,1.8*tail,.078,r));
        vec3 rotor=shadowPoint-1.91*up;
        float radius=length(rotor-sun*dot(rotor,up)/max(.09,dot(sun,up)));
        float disc=.186/max(1.,radius)*(1.-smoothstep(5.64-r,5.64+r,radius));
        gl_FragColor=vec4(dye,strength*fade*max(shade,disc));
        #include <colorspace_fragment>
      }`
  });
  const mesh=new T.Mesh(geometry,mat);
  scene.add(mesh);
  let prevX,prevD;
  return (body,sun,camera,weather)=>{
    mesh.visible=false;
    if(!sun||!camera||weather==='storm')return;
    const p=body.position;
    let reach=0;
    while(reach<305){
      const gap=p.y-sun.y*reach-height(p.x-sun.x*reach,-p.z+sun.z*reach);
      if(gap<=0)break;
      reach+=Math.max(.75,Math.min(12,gap*.42));
    }
    if(reach>=305)return;
    const x=Math.round((p.x-sun.x*reach)/6)*6;
    const d=Math.round((-p.z+sun.z*reach)/6)*6;
    if(abs(x)>552||d>1422)return;
    // Hold each patch fixed until the shadow crosses the next six metres.
    if(x!==prevX||d!==prevD){
      for(let j=0;j<h;j++)for(let i=0;i<w;i++){
        const a=x+i-20,b=d+j-13;
        vertices.setXYZ(j*w+i,a,height(a,b),-b);
      }
      vertices.needsUpdate=true;
      geometry.computeBoundingSphere();
      prevX=x;prevD=d;
    }
    mesh.visible=true;
    const dist=camera.position.distanceTo(p);
    uniforms.origin.value.copy(p);
    uniforms.sun.value.copy(sun);
    uniforms.up.value.set(0,1,0).applyQuaternion(body.quaternion);
    uniforms.aft.value.set(0,0,1).applyQuaternion(body.quaternion);
    uniforms.reach.value=reach;
    uniforms.strength.value=.79*(1-smooth(145,305,reach))*Math.exp(-dist*.00014);
    uniforms.dye.value.setHex(weather==='dawn'?0x402b7a:0x163781);
  };
}

export function helicopter(scene,paint){
  const body=new T.Group(),kit=new Kit(),windows=[];
  scene.add(body);
  cabin(kit,windows);
  boom(kit);
  nacelle(kit);
  fittings(kit);
  airframe(kit,body,paint,windows);
  const aim=gimbal(body,paint,-1.122,-1.865,.245);
  const fade=blurMaterial();
  const main=new T.Mesh(rotor(5.642,3,37,.301,.169,ivory),fade);
  main.position.y=1.887;
  const tail=new T.Mesh(rotor(.934,3,171,.173,.009,amber),fade);
  tail.position.set(.258,1.245,6.71);
  // Keep the hub on the boom. Spin around the blade's local axis.
  tail.rotation.set(0,0,Math.PI*.5,'ZYX');
  const beacon=new T.Mesh(new T.SphereGeometry(.084,7,4),new T.MeshBasicMaterial({color:0xff461c}));
  beacon.position.set(0,2.289,7.11);
  body.add(main,tail,beacon);
  const pose={};
  const shadow=movingShadow(scene);
  function fly(s,time,weather,camera,sunDir){
    place(body,flight(s,time,weather,pose));
    aim(s);
    shadow(body,sunDir,camera,weather);
    // The tip path plane tilts a little ahead of the bank.
    main.rotation.set(.014*sin(time*.337),time*37,.022*cos(time*.112+1.35),'ZXY');
    tail.rotation.y=time*171;
    const distance=camera?camera.position.distanceTo(body.position):0;
    fade.opacity=Math.exp(-Math.pow(distance*(weather==='storm'?.001703:.000203),1.25));
    body.visible=fade.opacity>.025;
    const blink=(time*.86)%1;
    beacon.visible=fade.opacity>.26&&(blink<.075||blink>.15&&blink<.224);
  }
  return {body,fly};
}
