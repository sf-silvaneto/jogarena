import * as T from 'three';
import { painted } from './alpine-kit.js';
import { stream } from './noise.js';

// All fabric signs share one 4:1 print atlas. Draw each sponsor mark by hand
// so even a flag seen edge on has a distinctive silhouette and colour.
const navy='#121f36',red='#ff4825',lime='#dcff3e',white='#fcfeff';
const prints=[
  ['JOGARENA',navy,white,red,0],
  ['CARAMELO',navy,white,lime,1],
  ['SUCURI',red,white,white,2],
  ['ARIRANHA',navy,white,red,3],
  ['JOGARENA',lime,navy,red,0],
  ['CHEGADA',red,white,navy,0],
  ['LARGADA',navy,white,lime,0],
  ['JOGARENA',navy,white,lime,4],
  ['ESCOLINHA','#087689',white,lime,0],
];
export function venuePrint() {
  const map=painted(1024,256*prints.length,(ctx)=>{
    const r=stream(1633);
    const fill=(c,x,y,w,h)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
    function shape(c,...points) {
      ctx.beginPath(); ctx.moveTo(points[0],points[1]);
      for(let i=2;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);
      ctx.closePath(); ctx.fillStyle=c;ctx.fill();
    }
    prints.forEach(([name,bg,fg,pop,code],i)=>{
      ctx.save(); ctx.translate(0,i*256);
      fill(bg,0,0,1024,256);
      shape('#ffffff09',0,0,166,0,23,256,0,256);
      shape('#00000013',1024,0,951,0,805,256,1024,256);
      fill(pop,17,20,7,216);fill(pop,1000,20,7,216);
      if(code===0){
        shape(pop,54,191,160,55,198,55,91,191);
        shape(fg,112,191,193,88,246,191,213,191,187,140,149,191);
      }else if(code===1){
        shape(pop,59,187,146,62,219,187,184,187,146,118,98,187);
        shape(fg,115,187,143,144,166,187);
        shape(fg,175,62,210,62,269,164,243,185);
      }else if(code===2){
        shape(fg,84,57,125,57,125,149,186,149,208,188,84,188);
        shape(fg,143,57,184,57,184,93,216,93,239,131,143,131);
      }else if(code===3){
        shape(pop,66,77,243,77,215,111,94,111);
        shape(fg,83,126,176,126,143,164,111,164);
        shape(fg,183,126,222,126,169,188,130,188);
      }else {
        for(let j=0;j<3;j++)shape(j===2?pop:fg,59+j*53,191,136+j*53,60,175+j*53,60,99+j*53,191);
      }
      ctx.translate(273,128);
      const font=code===2?'bold 130px serif':code===3?'900 136px sans-serif':'italic 900 136px sans-serif';
      ctx.font=font;ctx.fillStyle=fg;
      ctx.scale(687/ctx.measureText(name).width,1);
      ctx.fillText(name,0,48);
      ctx.restore();
      // Fine double-stitched hem with small specular creases.
      ctx.save();ctx.translate(0,i*256);
      for(const y of [6,245]){
        fill('#00000050',4,y,1016,4);
        for(let x=5;x<1020;x+=11)fill('#ffffff4f',x,y+1,7,2);
      }
      for(let l=0;l<11;l++) {
        let x=r()*1024,y=r()<.5?0:256;
        let x1=x+r()*80-40,y1=y+(128-y)*r();
        shape('#00000013',x,y,x+19,y,x1,y1);
        shape('#ffffff12',x+19,y,x+28,y,x1,y1);
      }
      ctx.restore();
    });
  });
  const material=new T.MeshLambertMaterial({map,side:T.DoubleSide});
  // Cloth reads correctly from either side. Stamps laminated to the
  // padded beams are one-sided so a camera cutaway can't reveal a reverse.
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
      `if(vMapUv.x>1.5&&!gl_FrontFacing)discard;
       vec2 sideUv=vec2(fract(vMapUv.x),vMapUv.y);
       if(!gl_FrontFacing)sideUv.x=1.-sideUv.x;
      `+T.ShaderChunk.map_fragment.replace('vMapUv','sideUv'));
  };
  return material;
}

// Vertices are in world space. Both stave-to-stave fence panels and feather
// flags can be batched despite differences in slope, size and pattern.
export class Banners {
  constructor() {
    this.p=[];this.uv=[];this.index=[];this.loose=[];
  }
  vertex(id,x,y,z,u,v,cols,i,j) {
    const n=this.p.length/3;
    this.p.push(x,y,z);
    this.uv.push(.003+.994*u,1-(id+.015+.97*v)/prints.length);
    if(i&&j) this.index.push(n-cols-2,n-cols-1,n-1,n-1,n-cols-1,n);
  }
  span(id,a,b,h,ripple=0) {
    // Endpoints define the lower edge. Text reads along a -> b.
    const nx=b[2]-a[2],nz=a[0]-b[0],width=Math.hypot(nx,nz);
    const cols=ripple?10:1, rows=ripple?3:1;
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++) {
      const u=i/cols,v=j/rows;
      const sag=ripple*Math.sin(u*Math.PI);
      const depth=sag/width*(.3+Math.sin(15*u+id+v)*.6+.3*Math.sin(74*u+7*v));
      const k=this.p.length;
      this.vertex(id,a[0]-u*nz+depth*nx,a[1]+(b[1]-a[1])*u+v*h-sag,
        a[2]+u*nx+depth*nz,u,1-v,cols,i,j);
      if(!ripple)this.uv[this.uv.length-2]+=2;
      else if(i&&i<cols&&j<rows){
        // Stitched eyelets at the corners and a fixed top cable. The
        // unsupported lower hem curls in the same gusts as the flags.
        const phase=1.06*a[0]+a[2]*.78+u*10-v*2.4;
        this.loose.push([k,sag*(1-v)*1.72,phase,-nz/width,nx/width,.29]);
      }
    }
    return this;
  }
  sign(id,x,y,z,w,h,yaw=0) {
    const ry=Math.cos(yaw)*w*.5,rz=-Math.sin(yaw)*w*.5;
    return this.span(id,[x-ry,y-h*.5,z-rz],[x+ry,y-h*.5,z+rz],h);
  }
  flag(id,x,y,z,h,w,yaw) {
    const a=Math.cos(yaw),b=-Math.sin(yaw);
    const cols=5,rows=23;
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++) {
      const u=i/cols,v=j/rows;
      const head=Math.min(1,Math.max(0,(v-.816)/.184));
      const f=w*(u+(1-u)*(.006+.021*v+.951*(1-Math.sqrt(1-head*head))));
      const q=y+h*(v+Math.pow(1-v,7)*.09*u);
      const wave=x*.39+z*.875+u*4-v*2.7;
      const k=this.p.length;
      this.vertex(id,x+f*a,q,z+f*b,v,u,cols,i,j);
      this.loose.push([k,f*.173,wave,a,b,.16]);
    }
  }
  mesh(parent,mat) {
    const geo=new T.BufferGeometry();
    const position=new T.Float32BufferAttribute(this.p,3);
    geo.setAttribute('position',position);
    geo.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));
    geo.setIndex(this.index);
    geo.computeVertexNormals();
    const mesh=new T.Mesh(geo,mat);
    mesh.castShadow=mesh.receiveShadow=true;
    parent.add(mesh);
    if(!this.loose.length)return null;
    position.setUsage(T.DynamicDrawUsage);
    geo.attributes.normal.setUsage(T.DynamicDrawUsage);
    return (time,wind)=>{
      const gust=wind*(.91+.19*Math.sin(time*1.83)+.11*Math.cos(time*3.77));
      const beat=time*(3.42+1.96*wind);
      for(const [k,f,phase,a,b,rise] of this.loose) {
        const wave=phase-beat;
        const p=(Math.sin(wave)+.321*Math.sin(phase*3-1.91*beat))*f*gust;
        position.array[k]=this.p[k]+p*b;
        position.array[k+1]=this.p[k+1]+rise*p;
        position.array[k+2]=this.p[k+2]-p*a;
      }
      position.needsUpdate=true;
      geo.computeVertexNormals();
    };
  }
}
