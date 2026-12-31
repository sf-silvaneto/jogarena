import {Vector3} from 'three';
import {clamp,mix} from './kit.js';
import {CY,CZ0,CZ1} from './carts.js';
import {BELT_Y} from './line.js';

// A cart column widens towards the front lip, then narrows slightly on
// the label. Derive both slopes from the stationary mesh so a lifting
// cart cannot move its own hit area.
export function dropZones(bins,project){
 const point=new Vector3();
 let back,front,foot,middle,lip,top,width,half;
 const row=(y,z)=>{
  const [x,py]=project(point.set(bins[3].x,y,z));
  return {y:py,pitch:x-half};
 };
 function resize(w){
  width=w;half=w*.5;
  back=row(CY,CZ0);front=row(CY,CZ1);foot=row(.005,CZ1);
  middle=row(CY,(CZ0+CZ1)/2);
  // On a narrow screen keep a thumb within 8 CSS px of the trim in
  // the actual cart column, including fractional touch coordinates.
  // Cap that margin on shallow landscape carts to leave room to swipe.
  lip=back.y-Math.min(Math.max(8,.017*w),.35*(middle.y-back.y));
  // Include the silhouette of a lifted prop grazing the far rim.
  top=Math.min(row(BELT_Y,1).y,back.y)-Math.max(9,Math.min(40,.021*w));
 }
 function pitch(y){
  const a=y>front.y?front:back,b=y>front.y?foot:front;
  return mix(a.pitch,b.pitch,clamp((y-a.y)/(b.y-a.y)));
 }
 function chuteAt(hand,prev){
  if(!hand||hand.y+hand.offset<top-(prev?4:0))return null;
  const dx=pitch(hand.y);
  const u=(hand.x-half)/dx+2;
  // Schmitt trigger at each visible seam. Jitter stays put, while
  // deliberate crossings and jumps of several carts take effect at once.
  if(prev&&Math.abs(u-bins.indexOf(prev))<=.5+Math.min(.042,6/dx))return prev;
  return bins[clamp(Math.floor(u+.5),0,4)];
 }
 // A finger sits below the prop. Even at the bottom of the screen the
 // visible center stays above the mouth, in the same perspective column.
 function drawnX(x,y,drawY){
  const u=(clamp(x,0,width)-half)/pitch(y);
  return half+clamp(u,-2.39,2.39)*pitch(drawY);
 }
 return {resize,chuteAt,drawnX,pitch,get rear(){return back.y},get lip(){return lip},get middle(){return middle.y},get center(){return half}};
}
