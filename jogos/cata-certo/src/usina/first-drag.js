import * as T from 'three';
import {paint,gradient,smooth,clamp,mix} from './kit.js';

// A wordless demonstration for players who haven't moved a piece yet.
// It's a cursor only, with no hit region and no control over the item.
export function firstDrag(scene){
 const tex=paint(192,192,(c,w,h)=>{
  c.translate(92,86);c.rotate(-.219);
  c.lineWidth=8;c.lineJoin=c.lineCap='round';
  const shape=new Path2D('M-30 54 Q-52 29 -61 9 C-67-3 -52-12 -43-2 L-31 10 V-55 A12 12 0 0 1-7-55 V-21 C2-32 16-29 19-17 C29-23 40-19 43-8 C58-11 66-2 64 12 L62 30 Q60 43 49 55 Z');
  c.shadowColor='#24170cb0';c.shadowBlur=7;c.shadowOffsetY=6;
  c.strokeStyle='#3c3326';c.fillStyle='#fff4d1';c.fill(shape);c.stroke(shape);c.shadowColor='transparent';
  c.fillStyle=gradient(c,0,-33,0,58,'#fffcef','#fff7d6','#eec983');c.fill(shape);
  const band=new Path2D('M-28 52H48Q55 52 55 59V70Q55 77 48 77H-28Q-35 77-35 70V59Q-35 52-28 52Z');
  c.fillStyle='#ffc637';c.fill(band);c.stroke(band);
  c.strokeStyle='#8f7045';c.lineWidth=4;
  c.stroke(new Path2D('M-7 -18V-1M18 -16V-1M41 -9V2'));
  c.fillStyle='#fffbde';c.beginPath();c.arc(38,64,5,0,7);c.fill();
 });
 const tapTex=paint(96,96,c=>{
   c.strokeStyle='#ffc744';c.lineWidth=7;c.shadowBlur=5;c.shadowColor='#492c19';
   c.beginPath();c.arc(48,48,39,0,7);c.stroke();
   c.strokeStyle='#fff4ac';c.lineWidth=2;c.stroke();
 });
 const cursor=new T.Sprite(new T.SpriteMaterial({map:tex,depthTest:false,depthWrite:false,toneMapped:false}));
 cursor.center.set(.302,.88);cursor.renderOrder=11;cursor.visible=false;scene.add(cursor);
 const tap=new T.Sprite(new T.SpriteMaterial({map:tapTex,depthTest:false,depthWrite:false,toneMapped:false}));
 tap.renderOrder=10;tap.visible=false;scene.add(tap);
 function update(enabled,guide,a,b,phone=0,path,touch){
  const t=(guide.t-1.414)%2.81;
  if(!enabled||t<0||t>1.88){cursor.visible=tap.visible=false;return}
  const u=smooth((t-.373)/1.089);
  // The touch lesson presses the cart itself. A mouse can trace the arc.
  if(touch)cursor.position.copy(b);
  else path.point(a,b,path.progress(u),cursor.position);
  const down=smooth((t-.141)/.151)*(1-smooth((t-(touch?.557:1.435))/.192));
  cursor.visible=!touch||t<.92;
  cursor.scale.setScalar((1+.785*phone)*(.531-.067*down)*(1-.166*u));
  cursor.material.opacity=.928*smooth(t/.197)*(1-smooth((t-(touch?.665:1.627))/.253));
  const pulse=t<1||touch?t-.198:t-1.441;
  tap.visible=pulse>0&&pulse<.395;
  tap.position.copy(cursor.position);
  if(tap.visible){
   const k=clamp(pulse/.395);
   tap.scale.setScalar((1+.64*phone)*mix(.166,.675,smooth(k)));tap.material.opacity=.84*(1-smooth(k));
  }
 }
 return {update,cursor};
}
