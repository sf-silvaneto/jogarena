import {position,heading,LENGTH} from './course/survey.js'
import {corners} from './course/guidance.js'
import {mix,smooth} from './math.js'

const paint={0:'#e0ff34',27:'#ff5261',8:'#ff943d',64:'#3ee5ce'}
const ink='#071019'
const mapSize=420
const route=[]
let west=Infinity,east=-Infinity,north=Infinity,south=-Infinity
for(let s=0;s<=LENGTH;s+=12){
  const [x,,z]=position(s)
  west=Math.min(west,x);east=Math.max(east,x)
  north=Math.min(north,z);south=Math.max(south,z)
  route.push([x,z])
}
const scale=(mapSize-68)/Math.max(east-west,south-north)
function project(x,z){
  return [210+(x-(east+west)/2)*scale,210+(z-(south+north)/2)*scale]
}
export function mapPoint(s,offset=0){
  const [x,,z]=position(s,offset)
  return project(x,z)
}
export function nearestStation(x,y){
  let d=Infinity,station=0
  for(let i=0;i<route.length;i++){
    const [a,b]=project(...route[i])
    const gap=(a-x)**2+(b-y)**2
    if(gap<d){d=gap;station=12*i}
  }
  return station
}
const tight=corners.filter(c=>c.angle>Math.PI/2&&c.entry<30)
export function ridingMap(p){
  const [x,,z]=position(p.s,p.x,0)
  const yaw=heading(p.s)+Math.asin(p.vx/Math.max(4,p.v))
  const c=Math.cos(yaw),r=Math.sin(yaw)
  // When the rider brakes early, the two arms of a hairpin can
  // enter the map without their connecting bend. Hold the wider view
  // through the approach, closing in progressively at the apex.
  let span=110+450*smooth(0,90,p.v)
  for(const {apex} of tight){
    const d=apex-p.s
    if(d>0&&d<260)span=Math.max(span,110+180*smooth(23,145,d)*smooth(260,145,d))
  }
  const zoom=200/span
  const locate=(s,offset=0)=>{
    const [a,,b]=position(s,offset,0)
    return [100+zoom*((a-x)*c+(b-z)*r),134+zoom*((b-z)*c-(a-x)*r)]
  }
  return {zoom,locate}
}

function context(canvas,size,width){
  const pixels=Math.round((width||canvas.clientWidth||size)*devicePixelRatio)
  if(canvas.width!==pixels)canvas.width=canvas.height=pixels
  const c=canvas.getContext('2d')
  c.setTransform(pixels/size,0,0,pixels/size,0,0)
  c.clearRect(0,0,size,size)
  c.lineCap=c.lineJoin='round'
  return c
}
function stroke(c,path,color,width){
  c.lineWidth=width
  c.strokeStyle=color
  c.stroke(path)
}
function dot(c,x,y,color,r=5){
  c.beginPath()
  c.arc(x,y,r,0,Math.PI*2)
  c.fillStyle=color
  c.fill()
  c.strokeStyle=ink
  c.lineWidth=2
  c.stroke()
}

// Keep the measured position at the end of each leader. Move only
// overlapping symbols, sharing the displacement between the two bikes.
export function miniMarkers(race,{locate,zoom},previous){
  const markers=[]
  const dt=race.time-previous?.time
  const continuous=dt>=0&&dt<.18
  for(const b of race.rivals){
    if(Math.abs(b.s-race.player.s)*zoom>230)continue
    const [x,y]=locate(b.s,b.x)
    const old=continuous&&previous.markers.find(m=>m.number===b.number)
    // A marker squeezed against the arrow can get trapped on the
    // wrong side as a rider pulls out to pass. Fan nearby bikes out
    // by their actual side and gap, keeping each leader on the road.
    const dx=2*(b.x-race.player.x),ds=race.player.s-b.s
    // A quadratic falloff keeps depth between riders in the same lane.
    const overlap=Math.max(0,1-((x-100)/17)**2-((y-134)/23)**2)
    const spread=overlap/Math.max(.1,Math.hypot(dx,ds))
    // Relax the offset faster during a pass than in a settled pack.
    const keep=old?Math.exp(-(12+Math.abs(b.v-race.player.v))*dt):0
    const u=x+mix(17*dx*spread,old?old.u-old.x:0,keep)
    const v=y+mix(23*ds*spread,old?old.v-old.y:0,keep)
    markers.push({number:b.number,x,y,u,v})
  }
  for(let pass=0;pass<8;pass++){
    let moved=false
    for(let i=0;i<markers.length;i++){
      const a=markers[i]
      for(let j=0;j<i;j++){
        const b=markers[j],dx=a.u-b.u,dy=a.v-b.v
        const d=Math.hypot(dx,dy)
        if(d>=13)continue
        const scale=.5*(13-d)/(d||1)
        const x=d?dx*scale:6.5,y=dy*scale
        a.u+=x;a.v+=y;b.u-=x;b.v-=y
        moved=true
      }
      // The player's arrow is longer along the direction of travel.
      const x=a.u-100,y=a.v-134,d=Math.hypot(x/17,y/23)
      if(d>=1)continue
      a.u=100+(d?x/d:17)
      a.v=134+(d?y/d:0)
      moved=true
    }
    if(!moved)break
  }
  return {markers,time:race.time}
}

// Lay the timing stripe across the road, even when the rider sees it
// around a bend. The markers and player arrow remain in front of it.
function timingLine(c,locate,s){
  const [x,y]=locate(s),[a,b]=locate(s,1)
  c.save()
  c.translate(x,y)
  c.rotate(Math.atan2(b-y,a-x))
  c.fillStyle=ink
  c.fillRect(-13.5,-5.5,27,11)
  c.fillStyle='#fff'
  for(let i=0;i<6;i++)c.fillRect(i*4-12,i%2?0:-4,4,4)
  c.restore()
}

export function drawMini(canvas,race,corner,width,previous,finish=LENGTH){
  const c=context(canvas,200,width),p=race.player
  const view=ridingMap(p),{zoom,locate}=view
  const before=new Path2D(),after=new Path2D(),bend=new Path2D()
  const join=locate(p.s)
  after.moveTo(...join)
  const range=230/zoom
  const start=Math.floor((p.s-range)/4)*4
  const end=Math.min(p.s+range,finish)
  if(corner)bend.moveTo(...locate(Math.max(p.s,corner.turn)))
  for(let s=start;s<end;s+=4){
    const [x,y]=locate(s)
    if(s<p.s)before.lineTo(x,y)
    else after.lineTo(x,y)
    if(corner&&s>=p.s&&s>=corner.turn&&s<=corner.exit)bend.lineTo(x,y)
  }
  before.lineTo(...join)
  after.lineTo(...locate(end))
  stroke(c,before,ink,8)
  stroke(c,after,ink,10)
  stroke(c,before,'#8493a0',4)
  stroke(c,after,'#fff',6)
  if(corner){
    stroke(c,bend,paint[0],6)
    const target=p.s<corner.turn?corner.turn:corner.apex
    if(target<end){
      const [x,y]=locate(target)
      c.beginPath()
      c.arc(x,y,5,0,2*Math.PI)
      c.fillStyle=ink
      c.fill()
      c.lineWidth=2.5
      c.strokeStyle=paint[0]
      c.stroke()
    }
  }
  if(finish-p.s<range)timingLine(c,locate,finish)
  const layout=miniMarkers(race,view,previous),{markers}=layout
  for(const {x,y,u,v,number} of markers){
    if((x-u)**2+(y-v)**2<25)continue
    const stem=new Path2D()
    stem.moveTo(x,y);stem.lineTo(u,v)
    stroke(c,stem,ink,4)
    stroke(c,stem,paint[number],2)
  }
  for(const {u,v,number} of markers)dot(c,u,v,paint[number])
  const arrow=new Path2D('M100 120 L109 144 L100 140 L91 144 Z')
  stroke(c,arrow,ink,5)
  c.fillStyle=paint[0]
  c.fill(arrow)
  return layout
}
