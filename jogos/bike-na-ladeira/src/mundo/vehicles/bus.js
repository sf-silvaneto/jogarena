import {panels,trim,shell,white,metal,rubber} from './frame.js'
import {point} from '../route.js'
import {bed} from '../ground.js'

const blue=0x123958,cream=0xf2e7cf,red=0xce4021,yellow=0xe89e21
const half=5.24
const width=2.492
const side=width*.455

function glazing({box,rod,side:panel}){
  // The near bank of sliding windows is open. Seats, grab rails and
  // stanchions are visible through it, with tinted glass opposite.
  const room=half-.24,L=room*2
  box(0,1.356,0,side*2.014,.092,L,0x555657)
  box(0,2.84,0,side*2.002,.31,L+.025,cream)
  for(const s of [-1,1]){
    const x=s*side
    if(s<0)panel(x,2.049,0,L,1.321,cream)
    if(s>0){
      // Leave the side facing the race open between the pillars.
      const post=(z,w)=>box(x,2.017,z,.065,1.388,w,cream)
      post(-4.79,.42);post(4.725,.55)
    }
    panel(s*(side+.009),2.774,0,L-.04,.072,red)
    panel(s*(side+.012),2.854,0,L-.04,.038,blue)
    panel(s*(side+.013),2.955,0,L-.02,.048,trim)
    for(let i=0;i<8;i++){
      const z=i*1.12-3.925
      const threshold=s>0&&(i===0||i===7)
      if(threshold){
        box(side+.061,1.557,z,.082,2.153,1.04,rubber)
        for(const dz of [-.244,.244]){
          panel(side+.111,1.552,z+dz,.445,2.053,blue)
          panel(side+.119,2.06,z+dz,.385,.948,0xaac1cb,2,'glass')
          panel(side+.119,1.041,z+dz,.385,.896,0x548099,2)
          panel(side+.123,.58,z+dz,.401,.087,metal)
        }
        box(side+.067,.385,z,.216,.074,1.09,yellow)
        continue
      }
      box(x,2.048,z-.546,.074,1.339,.101,cream)
      box(x,2.048,z+.546,.074,1.339,.101,cream)
      box(x,1.447,z,.115,.18,1.099,cream)
      box(x,2.588,z,.096,.217,1.099,trim)
      panel(x*1.05,2.58,z,.947,.169,0xa6bec3,2,'glass')
      box(x,2.006,z+.009,.075,.997,.033,metal,3)
      box(x,1.54,z,.09,.054,1.092,trim)
      if(s<0){
        panel(x*1.048,2.024,z,1,.93,0x8098aa,2,'glass')
        panel(x*.979,2.024,z,1,.93,0x708a9b,2,'glass')
      }
      else{
        box(.453,1.988,z-.38,.04,1.169,.042,yellow)
        rod([.397,2.537,z-.492],[.397,2.537,z+.53],.024,yellow)
      }
    }
  }
  for(const s of [-1,1])for(let i=0;i<8;i++){
    const x=s*.654,z=4.208-i*1.05
    if(s>0&&(i===0||i===7))continue
    box(x,1.744,z,.711,.671,.112,0x21476a)
    box(x,2.028,z-.047,.686,.211,.107,i%3?0x326072:0x854530)
    rod([x-.245,2.174,z],[x+.245,2.174,z],.024,yellow)
    for(const u of [-.245,.245])rod([x+u,2.171,z],[x+u,2.075,z],.024,yellow)
  }
}

function cabin({box,rod,end,side:panel,pane}){
  const a=half-.042,b=half-.238
  for(const s of [-1,1]){
    const A=side*1.017
    const screen=pane([-A,1.312,s*a],[A,1.312,s*a],[side,2.959,s*b],[-side,2.959,s*b],2,s)
    screen(0,0,1,1,cream,1)
    screen(.029,.024,.973,.786,rubber,0,null,.011)
    for(const u of [.049,.515])screen(u,.045,u+.438,.76,0x9ab4c1,2,'glass',.019)
    if(s<0)screen(.936,.8,.068,.974,white,0,'route',.023)
    else screen(.381,.791,.65,.957,white,0,'roof',.021)
    for(const x of [-1,1]){
      const jamb=pane([x*side,1.308,b*s],[x*A,1.308,s*a],[x*side,2.96,s*b],[x*side,2.96,(b-.124)*s],0,x)
      jamb(0,0,1,1,cream)
    }
    end(0,.764,s*(half+.011),2.14,.267,0x1a3042)
    end(0,.401,s*(half+.027),.518,.156,white,0,'plate10')
    end(0,1.133,s*(half+.013),2.18,.092,cream)
    end(0,1.212,s*(half+.018),2.08,.05,red)
    for(const x of [-.861,.861]){
      end(x,.766,s*(half+.021),.425,.198,white,3,s<0?'headlamp':'tail')
      end(x,.424,s*(half+.023),.173,.062,0xf18b2d)
    }
  }
  end(0,.848,-half-.018,1.142,.362,white,0,'grille')
  end(0,.807,half+.022,1.1,.291,white,0,'grille')
  for(const s of [-1,1]){
    rod([s*.87,1.398,-half-.017],[s*.15,1.696,-half+.013],.015,trim)
    rod([s*.12,1.65,-half+.011],[s*.784,1.752,-half+.023],.024,trim)
    rod([s*1.034,2.69,-half+.146],[s*1.362,2.61,-half-.078],.035,trim)
    rod([s*1.362,2.61,-half-.078],[s*1.375,2.327,-half+.07],.024,trim)
    box(s*1.378,2.162,-half+.088,.17,.373,.123,trim)
    end(s*1.378,2.162,-half+.157,.147,.334,metal,3)
    for(const x of [-.931,-.702,.702,.931])end(x,2.948,s*(half-.188),.122,.061,0xf99d34)
    const x=s*(width*.488)
    panel(x,1.207,0,6.01,.11,cream)
    panel(x*1.002,1.129,0,6.068,.048,red)
    panel(x*1.01,.836,0,3.76,.619,white,1,'side')
    panel(x*1.012,.428,0,4.265,.074,red)
  }
}

function roof({box,rod,top,q}){
  const z=half-.173
  box(0,3.035,0,2.18,.13,z*2,cream)
  for(const s of [-1,1]){
    q([s*side,2.977,-z],[s*side,2.977,z],[s*1.071,3.124,z],[s*1.071,3.124,-z],cream,1)
    rod([s*1.095,3.09,z],[s*1.095,3.09,-z],.036,red)
    for(const x of [.852,.926])box(x*s,3.136,0,.025,.024,9.684,metal)
  }
  top(0,3.124,0,2.153,z*2,cream,1)
  for(let i=0;i<19;i++)box(0,3.129,-4.8+i*.535,1.86,.009,.016,0xbeb4a4)
  // Roof graphics read for just a few frames in the helmet view.
  box(0,3.138,-.19,1.782,.038,3.68,blue)
  q([.873,3.161,1.622],[.873,3.161,-1.999],[-.873,3.161,-1.999],[-.873,3.161,1.622],white,1,'roof')
  box(0,3.196,3.241,1.718,.148,1.81,0xa4a49f)
  box(0,3.281,3.241,1.656,.025,1.675,0xe2e3d9)
  for(const s of [-1,1])top(s*.39,3.303,3.518,.733,.733,white,0,'fan')
  top(0,3.301,2.78,1.418,.477,white,0,'grille')
  for(const z of [-3.103,-4.007]){
    box(0,3.161,z,1.225,.077,.65,trim)
    box(0,3.219,z,1.217,.073,.628,cream)
    box(0,3.267,z,1.094,.041,.482,0xc1c4ba)
  }
}

export function micro(m,decals,p){
  const frame=panels(m,p,decals)
  shell(frame,half*2,width,1.348,.469,[-2.748,2.748],blue,0)
  glazing(frame)
  cabin(frame)
  roof(frame)
}

export function coach(m,decals,line,lip,stands){
  const s=lip.s+lip.span*.5
  const origin=point(line,s,.242)
  const level=bed(line,s)+.384
  const c=Math.cos(origin.angle),u=Math.sin(origin.angle)
  // Local +X points back up the race lane. The bus faces camera right.
  const p=(x,y,z)=>[origin.x-u*x-c*z,level+y,origin.z+c*x-u*z]
  const frame=panels(m,p,decals)
  frame.box(0,-3,0,3.562,6,11.576,0x777570)
  frame.top(0,.004,0,3.5,11.548,0x5b5b57)
  frame.top(0,.008,0,2.189,10.472,0x383939)
  frame.top(0,.012,0,1.936,10.404,0x202226)
  for(const side of [-1,1]){
    frame.top(side*1.592,.01,0,.115,11.426,0xf4d386)
    for(let n=0;n<21;n++)frame.top(side*1.74,.012,-5.36+.534*n,.076,.253,0xe0e1d7)
    for(let n=0;n<7;n++)frame.side(side*1.783,-1.529,-4.93+1.645*n,.041,3.052,0x595958)
  }
  // The route placard is visible in both directions from the cross street.
  frame.rod([-1.47,0,-5.494],[-1.47,2.384,-5.494],.05,blue)
  frame.rod([-1.47,.681,-5.494],[-1.47,.81,-5.494],.052,yellow)
  frame.box(-1.47,2.415,-5.494,.544,.888,.076,blue)
  for(const s of [-1,1])frame.end(-1.47,2.415,-5.494+.04*s,-s*.521,.861,white,0,'stop')
  micro(m,decals,p)
  // The coach is backed up to the service bay of the mapped tin shed.
  // Route 8's old dispatch office has been turned into a grandstand.
  const F=(x,y,z=0)=>p(-x,y,6.03-z)
  const {box,end,rod}=panels(m,F,decals)
  for(const x of [-4,0,4]){
    box(x,1.6,-.03,3.94,5.36,.32,trim)
    for(let i=0;i<28;i++){
      const y=-.95+i*.183
      box(x,y,.14,3.78,.171,.039,i<12?blue:i===13?cream:0x508895)
      end(x,y+.074,.165,3.78,.016,metal)
    }
    for(const side of [-1,1]){
      box(x+side*1.88,1.54,.26,.121,5.4,.24,cream)
      box(x+side*1.9,1.38,.41,.15,1.95,.064,rubber)
      for(let j=0;j<5;j++)end(x+side*1.9,.67+j*.35,.46,.142,.16,yellow)
    }
  }
  box(0,4.26,.42,12.07,.25,1.9,blue)
  box(0,4.72,1.36,12.04,1.05,.09,red)
  end(0,4.76,1.418,5.96,1.02,white,0,'depot')
  for(const x of [-4.5,4.5])end(x,4.72,1.418,2.83,.46,white,0,'side')
  for(let n=0;n<20;n++){
    const x=n*.59-5.63
    if(n%4===1)continue
    const [u,y,v]=F(x,4.402,.9)
    stands?.push({x:u,y,z:v,s,pose:'stand',angle:origin.angle+Math.PI/2})
  }
  for(let j=0;j<4;j++){
    const x=-4.5+j*3
    box(x,6.12,.1,2.83,1.8,.23,cream)
    end(x,6.12,.239,2.7,1.66,white,2,'glass')
    for(const u of [-.9,0,.9])box(x+u,6.12,.26,.054,1.68,.056,red)
    box(x,6.48,.26,2.84,.047,.056,red)
  }
  box(0,7.24,.36,12.26,.17,1.5,blue)
  box(0,7.21,1.28,12.26,.226,.47,red)
  for(const x of [-5.98,-3,0,3,5.98]){
    rod([x,4.24,1.31],[x,7.19,1.31],.041,cream)
    rod([x,7.21,1.42],[x,6.69,.19],.044,rubber)
  }
}
