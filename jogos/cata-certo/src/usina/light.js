import * as T from 'three';
import {plane,flat,mat,paint,gradient,block} from './kit.js';

// Warm warehouse walls and long banks of windows for the specular reflections.
export function windowLight(renderer,scene){
 const env=new T.Scene();
 env.background=new T.Color(0x49434a);
 const wall=(w,h,yaw,y,hex,power=1,r=9)=>{
  let s=plane(env,w,h,flat(new T.Color(hex).multiplyScalar(power)),Math.sin(yaw)*r,y,Math.cos(yaw)*r);
  s.lookAt(0,y,0);
 };
 wall(15,6,-1.75,4,0xffdab0,4.2);wall(14,2,0,6,0xffedcf,1.7);
 wall(20,4,Math.PI,2.3,0xffdbab,2.25);
 wall(12,7,1.25,2.5,0xb5d7ff,.98);wall(15,6,0,-2,0x5d5251);
 for(const yaw of [-1.25,-1.7,-2.15,1.37,1.62,3])wall(.28,7,yaw,3.4,0x222630,1,7.4);
 for(const x of [-5,0,5]){
  const p=plane(env,2,16,flat(0xffddb3),x,8,0);p.rotation.x=Math.PI*.5;
 }
 const pm=new T.PMREMGenerator(renderer);
 const rt=pm.fromScene(env,.035,.1,60,{size:128});
 scene.environment=rt.texture;pm.dispose();
}
export function illuminate(renderer,scene){
 windowLight(renderer,scene);
 scene.background=new T.Color(0xfbc992);scene.environmentIntensity=.48;
 scene.fog=new T.FogExp2(0xffd1a0,.016);
 renderer.toneMappingExposure=1.04;
 const sky=new T.HemisphereLight(0xfff6eb,0xffc1a4,1.0);
 const sun=new T.DirectionalLight(0xffd39a,3.9);
 sun.position.set(-6.3,6.2,-3.15);sun.target.position.set(.45,.6,.1);sun.castShadow=true;
 sun.shadow.mapSize.set(1536,1536);
 Object.assign(sun.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:.1,far:24});
 sun.shadow.normalBias=.012;sun.shadow.bias=-.00025;sun.shadow.radius=2;
 const fill=new T.DirectionalLight(0xffdcc0,1.12);
 fill.position.set(-1.35,1.5,4);
 const rim=new T.DirectionalLight(0xaed5ff,.72);
 rim.position.set(3,2,-4);
 scene.add(sky,sun,sun.target,fill,rim);
 return {sky,sun,rim,fill};
}
