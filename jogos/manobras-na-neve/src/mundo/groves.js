import { sample, smooth } from './terrain.js';
import { lineX, lines } from './course.js';
import { stream } from './noise.js';

// The first few trees shelter in the lee of rock ribs. Larger stands mark
// the two sides of the apron. x, d, spread, number, height of leader.
const stands = [
  [-195,761,7,3,1.9],[18,783,5,4,1.6],[-72,808,4,3,1.8],
  [146,823,9,6,2.3],[-161,832,12,10,2.8],[-21,848,5,3,2.6],
  [74,855,6,4,2.6],[19,859,8,7,2.4],[-208,866,18,11,3.6],
  [-124,870,8,5,2.5],[-54,884,5,4,2.8],[124,887,18,13,3.6],
  [62,889,4,3,2.2],[-170,899,17,12,4.2],[-51,905,8,6,3.5],
  [-15,915,5,3,2.3],[34,919,9,6,3.5],[186,922,14,11,4.4],
  [-102,928,12,9,3.9],[81,932,10,7,3.4],[-41,940,4,3,2.3],
  [-186,943,23,16,4.7],[5,950,7,7,3.3],[117,957,18,14,4.7],
  [-79,965,17,13,4.3],[63,966,11,7,4.1],[12,971,4,2,2.5],
  [-141,977,27,18,4.6],[175,992,24,17,5.6],[-48,996,7,5,3.1],
  [105,1004,16,12,4.6],[49,1010,9,5,3.8],
  [-94,1027,23,16,5.4],[147,1036,20,12,4.1],[-165,1051,22,13,4.9],
  [80,1060,14,10,4.7],[-66,1072,10,7,4.2],[127,1080,14,12,5.1],
  [-113,1093,14,11,4.6],[-190,1110,22,14,5.6],[201,1114,21,13,5.3]
];
// A few solitary trees on the shoulders of the open runouts.
const scouts=[
  [-25.5,850.5,3,2,2.32],[-45.5,877,5,4,2.8],[-18,906,4,3,3.13],
  [-40,930,6,4,3.16],[-8,968,6,3,3.36],[-114,860,4,3,2.3],
  [-77,943,5,3,3.15],[65,892,3,2,2.7],[40,951,4,2,3.43]
];

// Lazily sample terrain so the positions can also be used in simulation.
// Each record contains the foot of the trunk and the visible height in metres.
let trees;
export function treeLayout() {
  if (trees) return trees;
  const random=stream(79657);
  trees=[];
  for(const stand of [...stands,...scouts]){
    const [cx,cd,r,n,size]=stand;
    const solitary=scouts.includes(stand);
    const aspect=random()*Math.PI;
    for(let i=0;i<n;i++) {
      const a=random()*Math.PI*2;
      const radius=i===0?0:Math.sqrt(random())*r;
      const dx=radius*Math.cos(a),dd=radius*Math.sin(a)*.56;
      const x=cx+dx*Math.cos(aspect)-dd*Math.sin(aspect);
      const d=cd+dd*Math.cos(aspect)+dx*Math.sin(aspect);
      const h=size*(i===0?1:.22+.83*random()**1.3);
      if(d>1000&&Math.abs(x)<42*smooth(974,1016,d)+6)continue;
      if(lines.some(l=>Math.abs(lineX(l,d)-x)<(solitary?7.9:11.5)+1.05*h))continue;
      const {y,dx:sx,dd:sd,surface}=sample(x,d);
      if(sx*sx+sd*sd>1.14||surface==='rock'||sx<-.5)continue;
      if(trees.some(t=>(x-t.x)**2+(d-t.d)**2<(.24*(t.h+h)+.24)**2))continue;
      const snag=!solitary&&h>1.6&&random()<.081;
      const seed=(random()*0x7fffffff)|0;
      trees.push({x,d,y,h,snag,seed});
    }
  }
  return trees;
}
