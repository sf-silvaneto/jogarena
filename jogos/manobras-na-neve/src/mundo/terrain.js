// Horizontal metres x and d. Elevation zero is the platform. Rendering and physics
// read the same metre lattice. Each row is generated once, also in headless runs.
import {noise,stream,hash} from './noise.js';
import {features,lines,lineX} from './course.js';
export const HALF_WIDTH=480, FINISH=1100;
export const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
export function smooth(a,b,v) {
  const t=clamp((v-a)/(b-a));
  return t*t*(3-2*t);
}
const abs=Math.abs;
function ramp(v,w) {return v<=0?0:v>=w?v-w*.5:v*v/(2*w);}
function bell(v){const f=Math.max(0,1-v*v);return f*f;}
function crest(v) {return Math.max(0,1.03-Math.sqrt(.0009+v*v));}
export function base(d) {
  return -.18*d-.52*ramp(d-1,9)+.28*ramp(d-835,148)+.40*ramp(d-1002,73)
         -.95*ramp(-d-3,13)-.56*ramp(d-1170,100);
}

// Spurs descending from the two flanking peaks and the rock islands between bowls.
const ribs=[
  // x, d, half length, drift across the slope, half width, rise
  [-420,180,495,-.24,149,132],[-337,395,490,.12,78,78],
  [-401,707,362,.34,123,73],[412,220,470,.21,136,148],
  [303,322,390,.03,76,69],[405,655,355,-.34,151,87],
  [-11,169,139,-.15,15,4],[-76,345,243,-.021,45,24],
  [-76,685,289,-.06,39,23],[45,236,207,.06,43,22],
  [98,471,230,.15,41,21],[82,665,223,-.28,54,25],
  [-246,415,405,.03,48,39],[-273,725,220,.22,47,22],
  [251,589,240,-.07,30,16],[-160,807,125,.17,32,7],
];
// Extra cornices and cliff bands across the face, clear of the three suggestions.
const rand=stream(583);
const islands=[];
for(let i=0;i<700;i++){
  const x=rand()*1080-540,d=24+rand()*937;
  const w=10+rand()**1.8*45, r=10+rand()*62, h=(.15+.32*rand())*w;
  const k=rand()*.98-.49;
  if(lines.some(l=>[d-r*.8,d-r*.35,d,d+r*.2].some(y=>abs(x+(y-d)*k-lineX(l,y))<w*.88+17)))continue;
  if(islands.some(p=>Math.hypot((x-p[0])/(w+p[4]),(d-p[1])/(r+p[2]))<.49))continue;
  islands.push([x,d,r,k,w,h]);
}

const W=1153,H=1633,X0=576,D0=192;
const heights=new Float32Array(W*H), loaded=new Uint8Array(H);
// surface pack: red rock exposure, green wind crust, blue ice, alpha tracked
const snow=new Uint8Array(W*H*4);
const kinds=['powder','crust','ice','tracked','rock'];

// Fixed cross sections shared by all rows. Retain double precision until
// the final field assignment so lazy row order cannot affect the surface.
const crags=Float64Array.from({length:W},(_,i)=>smooth(18,105,abs(i-X0)));
const walls=Float64Array.from({length:W},(_,i)=>smooth(125,520,abs(i-X0)));
const shelves=Float64Array.from({length:W},(_,i)=>{
  const ax=abs(i-X0);
  return Math.min(75,ax*.38)*smooth(4,100,ax)+ramp(ax-8,18)*.08;
});
const rolls=Float64Array.from({length:W},(_,i)=>bell((i-X0+23)/310));

// Screen out candidates more than a bucket's width from this interval of
// the row. Warp, flutes, clump and crumb shift islands at most .41 * 13.58 m
// and spurs at most 13.58 m. Pad by 6 and 15 m respectively.
const bandShift=6, bandWidth=1<<bandShift, bins=Math.ceil(W/bandWidth);
function sortBands(items,where,extent){
  const buckets=Array.from({length:bins},()=>[]);
  for(const r of items){
    const centre=where(r)+X0,width=extent(r);
    const lo=Math.max(0,Math.floor((centre-width)/bandWidth));
    const hi=Math.min(bins-1,Math.floor((centre+width)/bandWidth));
    for(let i=lo;i<=hi;i++)buckets[i].push(r);
  }
  return buckets;
}

// Generate noise in scanline order. Successive samples along x usually
// share all four corner hashes, or cross one cell and share two.
function noiseRow(out,scale,y,offset=0,shift=0){
  const j=Math.floor(y);
  let v=y-j;v=v*v*(3-2*v);
  let old=-Infinity,a=0,b=0,c=0,d=0;
  for(let i=0;i<W;i++){
    const x=(i-X0+shift)*scale+offset;
    const k=Math.floor(x);
    let u=x-k;u=u*u*(3-2*u);
    if(old!==k){
      if(old+1===k){a=b;c=d;}
      else{a=hash(k,j);c=hash(k,j+1);}
      old=k;b=hash(k+1,j);d=hash(k+1,j+1);
    }
    out[i]=(a*(1-u)+b*u)*(1-v)+(c*(1-u)+d*u)*v;
  }
}
const [coarseRow,flutesRow,clumpRow,crumbRow,scourRow,flankRow,toeRow,staggerRow]=
  Array.from({length:8},()=>new Float64Array(W));

function makeRow(j) {
  if(loaded[j])return;
  loaded[j]=1;
  const d=j-D0,start=j*W;
  const a=lineX(0,d),b=lineX(1,d),c=lineX(2,d);
  const shoulder=smooth(5,170,d)*(1-smooth(770,1045,d));
  const floor=base(d);
  const ride=smooth(0,40,d)*(1-smooth(908,1058,d));
  const platform=1-smooth(1,19,abs(d));
  const upper=1-smooth(0,202,d);
  const blade=1-smooth(580,1020,d);
  const warp=5*Math.sin(d*.029)+3*Math.sin(d*.075);
  const activeKnots=features.filter(f=>d>f.d-104&&d<f.d+110);
  const activeBars=ribs.filter(r=>abs(d-r[1])<r[2]);
  const activeRocks=islands.filter(r=>d-r[1]>-r[2]&&d<r[1]+16);
  const track=1-smooth(5,95,d)+smooth(876,1045,d);

  const tail=smooth(1075,1320,d),wallFall=1-smooth(370,1080,d);
  const fall=smooth(850,1115,d),toeFall=smooth(1134,1392,d);
  const valley=19*smooth(910,986,d)*smooth(1077,1014,d);
  const teachA=smooth(-45,-6,d),teachB=smooth(211,158,d);

  const place=r=>r[0]+r[3]*(d-r[1]);
  const spurs=sortBands(activeBars,place,r=>r[4]*1.03+15);
  const islandsAt=sortBands(activeRocks,place,r=>r[4]+6);
  const cliffs=sortBands(activeKnots,f=>f.route===0?a:f.route===1?b:c,f=>f.width*.5+69);

  noiseRow(coarseRow,.0097,d*.007,5);
  noiseRow(flutesRow,.037,d*.017+4,0,.145*d);
  noiseRow(clumpRow,.105,d*.076,12);
  noiseRow(crumbRow,.33,.27*d);
  noiseRow(scourRow,.024,d*.019,117);
  if(fall)noiseRow(flankRow,.009,.004*d);
  if(toeFall)noiseRow(toeRow,.003,.006*d);
  if(activeKnots.some(f=>f.kind==='cliff'))noiseRow(staggerRow,.13,d*.034+13.9);
  for(let i=0;i<W;i++) {
    const x=i-X0, ax=abs(x);
    const gap=Math.min(abs(x-a),abs(x-b),abs(x-c));
    const outside=smooth(15,62,gap);
    const coarse=coarseRow[i];
    const flutes=flutesRow[i];
    const clump=clumpRow[i];
    const crumb=crumbRow[i];
    const cragginess=crags[i];
    const freedom=Math.max(outside*blade,tail,upper*cragginess);
    const terrain=clamp(ride+freedom);
    const wall=walls[i];
    const detail=(coarse*14+flutes*3.7+clump*1.12+crumb*.29);
    // A summit arête with a nearly flat pad, a long bowl below and steep flanks.
    let y=floor-143*wall*wallFall
      -upper*shelves[i]
      + (detail*freedom + ride*(4.2*coarse+flutes*.82+clump*.175+crumb*.049))
      -shoulder*rolls[i]*12;
    // Only the shelf directly under the corral is flat. The lower sidewalls
    // break into separate gullies, and another fall rolls off into the valley.
    const sidewall=fall?smooth(58,321,ax+coarse*25)*fall:0;
    if(sidewall)y+=sidewall*(-44-wall*76+detail*1.87+33*flankRow[i]);
    if(toeFall)y+=toeFall*(-.057*ax+16*coarse+21*toeRow[i]);
    let exposure=0,deposit=0;
    const offset=(warp+flutes*4+1.17*clump+.41*crumb)*terrain;
    const ix=i>>bandShift,bars=spurs[ix],rocks=islandsAt[ix],knots=cliffs[ix];
    for(let n=0;n<bars.length;n++){
      const r=bars[n],t=d-r[1],u=x-r[0]-r[3]*t+offset;
      // The rounded crest reaches its foot just outside the nominal width.
      // Cutting it at 1.0 left an abrupt step along the outlying spurs.
      if(abs(u)>=r[4]*1.03)continue;
      const env=bell(t/r[2])*smooth(9,32,gap);
      const f=crest(u/r[4]);
      y+=r[5]*(f*f*.44+f*.56)*env;
      exposure=Math.max(exposure,env*f*.58);
    }
    for(let n=0;n<rocks.length;n++){
      const r=rocks[n],t=d-r[1];
      const u=(x-r[0]-r[3]*t+offset*.41)/r[4];
      if(abs(u)>=1)continue;
      const q=t-u*r[4]*r[3]*.75+clump*3.6+crumb*1.48+flutes*5.3;
      const h=bell(u)*smooth(-r[2],-2,t)*smooth(5,-1,q)*smooth(9,20,gap);
      y+=r[5]*h;
      exposure=Math.max(exposure,h*smooth(-15,2,q)*1.4);
    }
    for(let n=0;n<knots.length;n++) {
      const f=knots[n],t=d-f.d;
      const u=x-(f.route===0?a:f.route===1?b:c);
      const w=f.width*.5;
      if(abs(u)>w+69) continue;
      const cross=u+flutes*2+clump*.76;
      const wind=clamp(abs(u)/w);
      const q=t+wind*(flutes*1.36+clump+crumb*.40)-u*f.slope*.55;
      if(f.kind==='cliff'){
        // The slab rises out of the face well above the cornice. Match landing slope below.
        const fractured=smooth(2.2,w*.56,abs(u))*smooth(26,9,abs(t));
        const stagger=staggerRow[i];
        // Weathering opens the ends of a tall scarp into sloping aprons.
        // The central takeoff and landing keep their original height and grade.
        const tall=smooth(6,14,f.drop);
        const end=tall*smooth(-48,-9,t)*smooth(38,12,t);
        const wear=end*smooth(.34,1.13,abs(u)/w);
        const shoulder=end*smooth(.29,.94,abs(u)/w);
        const lean=u*f.slope>0?1:-1;
        const depth=q+fractured*(5.8*stagger+2.9*clump+1.27*crumb)
          -wear*(2.3+4.2*flutes+1.75*clump)-shoulder*lean*6;
        const flank=smooth(w+14,w*.44,abs(cross+fractured*stagger*3.4));
        const fracture=1-shoulder*(.50+.12*lean+.17*flutes+.09*stagger);
        const wall=smooth(-75,-8,t)*smooth(3.4+wear*5,-.4-wear*1.9,depth)*fracture;
        const apron=shoulder*(.13-.07*stagger+.06*clump)*smooth(-2,6,depth)*smooth(28,7,depth);
        const ledge=.18*smooth(0,7,depth)*smooth(48,10,depth)+apron;
        y+=f.drop*flank*(wall+ledge)*(1+fractured*(.154*stagger+.1*clump+.05*crumb));
        deposit=Math.max(deposit,smooth(3,8,t)*smooth(68,50,t)*smooth(w+13,w*.67,abs(u)));
        exposure=Math.max(exposure,flank*fracture*smooth(.3,1.4,depth)*smooth(5,3,depth));
        // A smaller broken band follows the dipping strata beyond the
        // ends of the main wall, partly buried by the apron.
        if(tall>0&&abs(u)>w*.48){
          const splinter=abs(cross+2.4*stagger);
          const toe=tall*smooth(.48,.83,abs(u)/w)*smooth(1.76,1.05,splinter/w);
          const seam=q-lean*(2.1+abs(u)*.16)+4.1*flutes+2.4*clump+.72*crumb;
          const block=toe*smooth(-44,-7,seam);
          y+=f.drop*block*(.31+.12*stagger+.09*clump)*smooth(3.3,-.8,seam);
          exposure=Math.max(exposure,block*smooth(-1,1,seam)*smooth(4,2,seam));
        }
      }else if(f.kind==='lip'||f.kind==='pillow'){
        const h=bell(cross/(w+10));
        const scale=f.kind==='lip'?1:.77;
        y+=f.drop*h*smooth(-22*scale,0,q)*smooth(10*scale,.2,q);
      }else if(f.kind==='spine'){
        y+=(f.route===0?5:9)*bell(t/96)*crest((u+flutes*2)/(w+19));
      }else if(f.kind==='bowl'){
        y-=4.3*bell(t/106)*bell(cross/74);
      }else{
        // Two uneven ribs leave the snowy slot between their rock faces.
        const deep=f.kind==='couloir';
        const env=bell((t+(u<0?-7:11))/(deep?93:72))*smooth(13,32,abs(x-a));
        const dist=abs(cross)-w*.9+(flutes*2.35+clump*1.03+crumb*.94)*smooth(.42,.84,wind);
        if(dist>0){
          const shoulder=smooth(0,deep?12:16,dist)*smooth(47,14,dist)*env;
          y+=shoulder*(deep?19.8:12)*(1+clump*.18+crumb*.11+flutes*.16);
          exposure=Math.max(exposure,shoulder*(1-smooth(10,20,dist)));
        }
      }
    }
    // Irregular joints in exposed faces. The wind rounds the intervening
    // bowls and blends the broken edges back into their catchment below.
    const joints=smooth(.08,.8,exposure)*smooth(3.2,12.5,gap);
    if(joints>0){
      const stratum=noise((x+.23*d)*.26,(y+.34*x+.18*d)*.29);
      const scar=(1-Math.abs(stratum))**2;
      y+=joints*(crumb*1.54+(scar-.56)*1.36+clump*.76);
    }
    if(platform>0&&ax<10)y+=(-d*.065-y)*platform*smooth(10,4,ax);
    // A sheltered, shallow basin beside the upper face for the ski school.
    const school=teachA&&teachB?smooth(75,36,abs(x-222))*teachA*teachB:0;
    if(school>0){
      const bench=-110-.294*d+.0028*(x-222)**2+.3*flutes+.06*clump;
      y+=(bench-y)*school;
      exposure*=1-school;
      deposit=Math.max(deposit,school);
    }
    // The two moraines channel the last turns toward the corral. The
    // central floor and level outrun under the arch stay unchanged.
    if(valley)y+=valley*smooth(3,86,ax)*smooth(185,86,ax);
    heights[start+i]=y;
    const p=(start+i)*4;
    const scour=scourRow[i]+.27*clump+.07*crumb;
    snow[p]=clamp(exposure)*255;
    snow[p+1]=smooth(.21,.52,scour)*(1-deposit)*255;
    snow[p+2]=smooth(.70,.91,scour)*(1-deposit)*255;
    snow[p+3]=smooth(.19,.78,track+.21*clump)*smooth(130,45,ax)*255;
  }
}

export function terrainData(){
  for(let j=0;j<H;j++)makeRow(j);
  return {heights,snow,W,H,X0,D0};
}
function lattice(x,d,out){
  const ix=clamp(x+X0,0,W-1.00001),iz=clamp(d+D0,0,H-1.00001);
  const i=ix|0,j=iz|0,u=ix-i,v=iz-j,p=j*W+i;
  if(!loaded[j])makeRow(j);
  if(!loaded[j+1])makeRow(j+1);
  const a=heights[p],b=heights[p+1],c=heights[p+W],e=heights[p+W+1];
  const h=(a+(b-a)*u)*(1-v)+(c+(e-c)*u)*v;
  if(!out)return h;
  out.y=h;
  out.dx=(height(x+.75,d)-height(x-.75,d))/1.5;
  out.dd=(height(x,d+.75)-height(x,d-.75))/1.5;
  const k=(p+(u>.5?1:0)+(v>.5?W:0))*4;
  const rock=out.dx*out.dx+out.dd*out.dd>2.73||snow[k]>202;
  const code=rock?4:snow[k+3]>127?3:snow[k+2]>127?2:snow[k+1]>127?1:0;
  out.surface=kinds[code];
  out.depth=code===0?.56+clamp(.24-snow[k+1]/630,-.16,.24):code===1?.16:code===3?.12:.025;
  return out;
}
export function height(x,d){return lattice(x,d,null);}
export function sample(x,d,out={}){return lattice(x,d,out);}
