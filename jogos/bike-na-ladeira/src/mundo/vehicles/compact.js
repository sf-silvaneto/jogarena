import {panels,wheel,trim,white} from './frame.js'
import {tint} from '../mesh.js'

// Lower-density parked fleet for the mapped streets off the race corridor.
// Share the paint, glass and lamp atlas with the close vehicles.
const colors=[0x456074,0xe7e5da,0xbcbbb7,0xe1ddd8,0x284051,0xb64a39,0x595c5c,0xe5e4da,0x878686]
export function compact(m,decals,{L,p},id){
  const body=panels(m,p,decals)
  const {box,q,end,top,side,pane}=body
  const taxi=id%11===6,van=!taxi&&id%7===2,hatch=!taxi&&!van&&L<4.31
  const paint=taxi?0x222229:van?0xe6e4db:colors[(id*13)%colors.length]
  const cap=taxi?0xf5ac2d:paint
  const w=van?.868:.816,h=van?1.984:hatch?1.56:1.49
  const d=L*.5,f=van?-.74*d:-.56*d,b=van||hatch?.94*d:.72*d
  const front=van?-.45*d:-.22*d,rear=van?.88*d:hatch?.78*d:.39*d
  const r=van?.347:.318,x=van?.825:.723
  box(0,.56,0,2*w-.097,.652,L,paint,1)
  for(const s of [-1,1]){
    side(s*w,.592,0,L-.17,.546,paint,1)
    side(s*w,.276,0,L-.17,.094,tint(paint,.65),1)
    side(s*(w+.007),.387,0,L*.334,.062,trim)
    side(s*(w+.008),.764,-.256,.164,.041,trim)
    if(!van)side(s*(w+.008),.764,.665,.164,.041,trim)
    q([s*w,.864,-d+.085],[s*w,.864,d-.085],[s*(w-.062),.922,d-.025],[s*(w-.062),.922,-d+.025],paint,1)
    for(const t of [-1,1])q([s*w,.231,t*(d-.085)],[s*(w-.0485),.231,t*d],
      [s*(w-.0485),.886,t*d],[s*w,.864,t*(d-.085)],paint,1)
    q([.0485-w,.886,d*s],[w-.0485,.886,d*s],[w-.062,.922,(d-.025)*s],[.062-w,.922,(d-.025)*s],paint,1)
    const y=s*(w-.062),z=s*x
    const cabin=pane([y,.922,f],[y,.922,b],[z,h,rear],[z,h,front],0,s)
    cabin(0,0,1,1,cap,1)
    for(const [lo,hi] of van?[[.054,.358]]:[[.066,.463],[.512,.891]])
      cabin(lo,.071,hi,.919,0x99b2ba,2,'glass',.009)
    const upper=s>0?rear:front,lower=s>0?b:f
    const window=pane([.062-w,.922,lower],[w-.062,.922,lower],[x,h,upper],[-x,h,upper],2,s)
    window(0,0,1,1,cap,1)
    window(.047,.06,.953,.917,0xb2c5cb,2,'glass',.013)
    for(const t of [-1,1])wheel(body,(w+.024)*s,.30*L*t,r,id%3,false)
    end(0,.328,d*s+.018*s,w*1.911,.117,trim)
    end(0,.442,d*s+.024*s,.47,.144,white,0,'plate'+id%12)
    end(.547*s,.694,-d-.023,-s*.357,.161,white,3,'headlamp')
    end(.562*s,.712,d+.023,s*.323,.167,white,3,'tail')
  }
  top(0,.922,0,2*w-.125,L-.05,paint,1)
  top(0,h,(rear+front)*.5,x*2,rear-front,cap,1)
  end(0,.676,-d-.019,.735,.227,white,0,'grille')
  if(taxi)box(0,h+.055,.068,.338,.117,.146,0xffedc3)
}
