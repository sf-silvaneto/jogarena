import * as T from 'three';
import { stream } from './noise.js';

// Each bough has two sprays of needles. The first faces out from the side
// of the limb and the second fans out perpendicular to the first. Draw the
// individual shoots only once, then reuse them on every tree.
export function pineBrush() {
  const random=stream(9044);
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=1024;
  const ctx=canvas.getContext('2d');
  ctx.lineCap='round';
  function stroke(x,y,u,v,w,c){
    ctx.beginPath();
    ctx.moveTo(x,y);
    ctx.lineTo(u,v);
    ctx.lineWidth=w;
    ctx.strokeStyle=c;
    ctx.stroke();
  }
  function pillow(x,y,w,angle,lit) {
    // Uneven lips overhang the needles. Keep the reflected blue on the
    // underside and a narrow streak of light along the top.
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle*.5);
    const gradient=ctx.createLinearGradient(0,-w*.46,0,w*.51);
    gradient.addColorStop(0,lit?'#fffcf3':'#e4e9f3');
    gradient.addColorStop(.28,lit?'#f0f7fb':'#ccdce6');
    gradient.addColorStop(.54,'#b0c1d4');
    gradient.addColorStop(1,'#677a95');
    ctx.beginPath();
    for(let i=0;i<24;i++){
      const a=2*Math.PI*i/24;
      const r=w*(.79+random()*.29);
      ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r*.59);
    }
    ctx.closePath();
    ctx.fillStyle=gradient;
    ctx.fill();
    ctx.restore();
  }
  // Dark, shaded needles low on a branch. Olive tips where new wood
  // catches the sun. Short overlapping pillows of snow perch on the shoots.
  const shade=['#202823','#252c2a','#1b2526','#1a2022','#181f20'];
  const leaf=['#323e35','#41462f','#39473c','#424b3e','#303833'];
  const tips=['#555e41','#656847','#51583c','#606849','#747657'];
  const pick=arr=>arr[Math.floor(random()*arr.length)];
  function shoot(x,y,angle,len,lit,snow) {
    const c=Math.cos(angle),s=Math.sin(angle);
    const u=x+c*len,v=y+s*len;
    stroke(x,y,u,v,2.15,'#47362d');
    stroke(x,y,u,v,1.0,'#6d543c');
    const width=Math.min(9,len*.25);
    for(let j=0;j<len*.92;j++){
      const t=j/(len*.92);
      const a=angle+(j%2?1:-1)*(.23+random()*.96)*(1.22-.62*t);
      const d=(.68+random()*.91)*width;
      const x0=x+t*c*len,y0=y+t*s*len;
      const x1=x0+Math.cos(a)*d,y1=y0+Math.sin(a)*d;
      stroke(x0,y0,x1,y1,1.05+random()*1.3,pick(shade));
      if(random()>.25)stroke(x0,y0-1,x1,y1-1,.84+random()*.82,
        pick(lit&&t>.35&&random()>.58?tips:leaf));
    }
    if(snow&&len>17){
      const offset=.12+.28*random(),span=.48+.16*random();
      for(let k=0;k<3;k++){
        const t=offset+span*k/3,r=width*(.83+random()*.79);
        const cx=x+c*len*t,cy=y+s*len*t-width*.63;
        pillow(cx,cy,r,angle,lit);
      }
    }
  }
  for(let i=0;i<15;i++){
    ctx.save();
    ctx.translate((i%4)*256,(i>>2)*256);
    ctx.beginPath();
    ctx.rect(6,6,244,244);
    ctx.clip();
    const top=(i>=4&&i<8)||i===12||i===13;
    const snowy=i>=8;
    const rise=top?random()*9-4:random()*33-21;
    const sag=top?random()*13-6:random()*13+1;
    function stem(t){return [7+t*220,128+rise*t+sag*Math.sin(t*Math.PI)];}
    for(let j=0;j<10;j++) {
      const a=stem(j*.1),b=stem((j+1)*.1);
      stroke(...a,...b,7.6-.57*j,'#352a23');
      stroke(a[0],a[1]-1,b[0],b[1]-1,2.5-.21*j,'#755c45');
    }
    // Draw lower twigs first. The higher shoots overlap their bases.
    for(let side=1;side>=-1;side-=2)for(let j=0;j<8;j++){
      const t=.085+(.098*(j+random()*.78));
      const [x,y]=stem(t);
      const angle=side*(.56+random()*.69)*(.89-.19*t);
      const len=(top?105:82)*(.71+random()*.33)*(1-t*.55);
      const u=x+len*Math.cos(angle),v=y+len*Math.sin(angle);
      stroke(x,y,u,v,3.1,'#463b31');
      if(i===14){
        for(let k=1;k<=3;k++){
          const a=angle+(k%2?-.5:.66),xx=x+(u-x)*k*.24,yy=y+(v-y)*k*.24;
          stroke(xx,yy,xx+Math.cos(a)*len*.36,yy+Math.sin(a)*len*.36,1.5,'#514237');
        }
        continue;
      }
      for(let k=1;k<=4;k++){
        const a=angle+(k%2?-.7:.46)*(.7+random()*.4);
        shoot(x+(u-x)*k*.21,y+(v-y)*k*.21,a,Math.min(36,len*.61)*(.6+.62*random()),
          top||side<0,random()<(snowy?.51:.037)&&(side<0||top));
      }
      shoot(x+(u-x)*.45,y+(v-y)*.45,angle,len*.65,
        top||side<0,random()<(snowy?.89:.096)&&(side<0||top));
    }
    if(i!==14) {
      const [x,y]=stem(.75);
      shoot(x,y,rise/110-.11,64,true,snowy);
    }
    ctx.restore();
  }
  // The final cell adds furrows to the wood. A plain patch in the lower
  // right is reserved for the untextured sedge blades.
  ctx.fillStyle='#bbb';
  ctx.fillRect(788,788,216,216);
  for(let j=0;j<1200;j++){
    const x=792+random()*197,y=792+random()*164;
    const w=.8+random()*3.8;
    const d=8+random()*32;
    stroke(x,y,x-2+random()*4,y+d,w,pick(['#656565','#888','#999','#bbb','#ddd','#eee']));
  }
  ctx.fillStyle='#fff';
  ctx.fillRect(965,965,38,38);
  const tex=new T.CanvasTexture(canvas);
  tex.premultiplyAlpha=true;
  return tex;
}

// Project branch strokes into two small per-tree masks, one for each
// lighting direction. The live shadow map handles individual needles
// close to the skier. These softer silhouettes continue across the apron.
export function pineShadows() {
  // One byte per texel. The upper half holds the daytime silhouettes and
  // the lower half holds dawn. Reserve a 64 by 64 square for each tree.
  const alpha=new Uint8Array(2048*2048);
  const texture=new T.DataTexture(alpha,2048,2048,T.RedFormat);
  texture.generateMipmaps=true;
  texture.minFilter=T.LinearMipmapLinearFilter;
  texture.magFilter=T.LinearFilter;
  texture.needsUpdate=true;
  const axes=[new T.Vector3(-.8,.56,.285),new T.Vector3(-.83,.36,-.06)].map(sun=>{
    sun.normalize();
    const right=new T.Vector3(sun.z,0,-sun.x).normalize();
    const up=new T.Vector3().crossVectors(sun,right);
    return {right,up};
  });
  const delta=new T.Vector3(),base=new T.Vector3();
  let id,scale;
  function start(tree,i){
    id=i;
    scale=40/tree.h;
    base.set(tree.x,tree.y,-tree.d);
  }
  function stroke(offset,ax,ay,bx,by,width){
    const radius=.5*(1+Math.max(.55,width));
    const dx=bx-ax,dy=by-ay;
    const inv=1/(dx*dx+dy*dy+.00001);
    const left=Math.max(1,Math.floor(Math.min(ax,bx)-radius));
    const right=Math.min(62,Math.ceil(Math.max(ax,bx)+radius));
    const top=Math.max(1,Math.floor(Math.min(ay,by)-radius));
    const bottom=Math.min(62,Math.ceil(Math.max(ay,by)+radius));
    for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
      const u=x+.5-ax,v=y+.5-ay;
      const t=Math.max(0,Math.min(1,(u*dx+v*dy)*inv));
      const r=(u-t*dx)**2+(v-t*dy)**2;
      if(r>=radius*radius)continue;
      const p=offset+x+y*2048;
      alpha[p]=Math.max(alpha[p],Math.min(255,255*(radius-Math.sqrt(r))));
    }
  }
  function mark(a,b,w) {
    for(let i=0;i<2;i++) {
      const {right,up}=axes[i];
      const offset=(id%32)*64+((id>>5)+i*16)*64*2048;
      delta.subVectors(a,base);
      const x=32+scale*delta.dot(right),y=15+scale*delta.dot(up);
      delta.subVectors(b,base);
      stroke(offset,x,y,32+scale*delta.dot(right),15+scale*delta.dot(up),w*scale);
    }
  }
  return {start,mark,texture};
}
