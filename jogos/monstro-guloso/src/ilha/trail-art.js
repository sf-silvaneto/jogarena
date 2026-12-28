import { bake, batch, flushBatch, instance, group, box, tube, hoop, ball } from './mesh.js'
import { clouds, orbits, ring, syrup } from './trails.js'
const { PI, sin, cos } = Math
const tau = PI*2, sides = [-1,1]
const red = 0xff344d, yellow = 0xffcf23, ink = 0x482749, white = 0xffffff

export function paintTrail(c,w,id) {
  c.scale(w/70,w/70)
  c.translate(35,35)
  c.lineCap = 'round'
  function rect(color,x,z,a,b,r=0) {
    c.fillStyle = color
    c.beginPath()
    c.roundRect(x-a/2,z-b/2,a,b,r)
    c.fill()
  }
  function disk(color,x,z,r,thickness) {
    c.beginPath()
    c.arc(x,z,r,0,tau)
    if (thickness) {
      c.lineWidth = thickness
      c.strokeStyle = color
      c.stroke()
    } else {
      c.fillStyle = color
      c.fill()
    }
  }
  function line(color,size,...points) {
    c.strokeStyle = color
    c.lineWidth = size
    c.beginPath()
    for (const point of points) c.lineTo(...point)
    c.stroke()
  }
  const ch = Math.floor(id/6)
  rect(['','#3ad5e5','#9293ec','#80d6fb','#6cbb5d'][ch],0,0,72,72)
  rect(['','#aaffef','#6352ba','#fffafe','#287659'][ch],0,0,37,37,3)
  rect(['','#ffe29c','#fff4ca','#aceaff','#addef1'][ch],0,0,35,35,2.5)
  const rainbow = ['#ff7f99','#ffac77','#ffe083','#8ee984','#50d6ed','#b38bff']
  if (ch === 1) {
    // Speckle the sand and trace the foam along the edge of the shallows.
    for (let i=0;i<104;i++) {
      const x = 16*sin(i*33), z = 16*cos(i*21)
      for (let n=0;n<3;n++) disk('#db9d5066',x+n*0.18,z+0.2*sin(n*5),0.069)
    }
    for (let i=0;i<320;i++) disk('#fff6be',16*sin(i*43),17*cos(i*21),0.035+(i%4)*0.026)
    if (id === 7) {
      disk('#fffbe1',0,0,7.8,3.4)
      disk('#53dbe3',0,0,7.8,2.75)
    }
    if (id === 8) {
      for (let i=0;i<28;i++) {
        const z = i*1.3-17, x = sin(i*0.35)*1.8+11
        disk('#fffce6',x,z,7)
        disk('#60e4ea',x+0.69,z,7)
      }
    }
    if (id === 6 || id === 11) {
      rect('#41cddd',0,-11,34,12,2)
      for (let i=-16;i<=16;i++) {
        const y = -6+0.52*cos(i*0.82)
        disk('#fff9e5',i,y,1.57)
        disk('#85eced',i,y-0.28,1.53)
        disk('#41cddd',i,y-0.71,1.43)
      }
      for (let i=0;i<36;i++) {
        const x = 16*sin(i*12), z = -11 + 4*cos(i*19)
        line('#99efff',0.097,[x-0.4,z],[x,z+0.13],[x+0.39,z])
      }
    }
    function dock(x,z,width,height) {
      rect('#a45334',x,z,width+0.25,height+0.25,0.22)
      for(let i=0;i<height;i++) {
        const y = z-height/2+i+0.5
        rect(i%3 ? '#edac63':'#fcc783',x,y,width,0.935,0.12)
        for(const s of sides) disk('#ce7646',x+s*(width/2-0.3),y,0.09)
      }
    }
    if (id===6) dock(0,-10,5,13)
    if (id===10) {
      for (const z of [-14,14]) dock(0,z,24,4)
      for (const x of [-10,0,10]) dock(x,0,4,25)
    }
    if (id===11) { dock(0,-6,30,5); dock(0,1,4,9) }
    if (id===9) for (const z of [-8.5,8.5]) rect('#ffb967',0,z,34,3,1)
  } else if (ch === 2) {
    for (let i=-4;i<=4;i++) for(let j=-4;j<=4;j++) {
      rect((i+j)%2 ? '#ffda94':'#ffe5ae',i*4,j*4,3.93,3.93,0.22)
      for (const s of sides) for (const u of sides) {
        disk('#e998513e',i*4+s,j*4+u,0.52)
        disk('#fff1ba80',i*4+s,j*4+u-0.08,0.48)
      }
    }
    if (id===12) for(const [x,z] of orbits) {
      line('#7767cf',6,[x*0.44,z*0.44],[x*1.82,z*1.82])
      line('#b0a1ff',5.3,[x*0.44,z*0.44],[x*1.82,z*1.82])
    }
    if (id===13) for (const [x,z] of orbits) {
      disk('#9874ba',x,z,4.4,2.5)
      disk('#ebd8ff',x,z,4.4,1.9)
    }
    if (id===14) line('#fff7d2',2,[0,-6],[-9,4],[9,4],[0,-6])
    if (id===15 || id===17) for (const z of [-7.5,7.5]) {
      for (let i=-17;i<=17;i++) rect('#a75d55',i,z,0.48,2.4,0.08)
      for (const s of sides) rect('#4e4765',0,z+s*0.75,36,0.27)
    }
  } else if (ch === 3) {
    for (let i=0;i<30;i++) {
      const [x,z]=ring(i,30,18)
      disk('#ffffff99',x,z,3+sin(i*16))
    }
    for (let i=1;i<=62;i++) {
      const x = 15*sin(i*47), z = 15*cos(i*31)
      const s = 0.24+0.1*sin(i)
      line('#ffffffbb',0.076,[x-s,z],[x+s,z])
      line('#ffffffbb',0.076,[x,z-s],[x,z+s])
    }
    if (id===20) {
      for (let i=0;i<clouds.length;i++) {
        const [x,z] = clouds[i]
        const [sx,sz] = clouds[i-1] || [0,0]
        const ribbon = rainbow[i]
        line('#f4fbff',1.15,[sx,sz],[x,z])
        line(ribbon,0.82,[sx,sz],[x,z])
        for (let n=1;n<9;n++) disk('#fff4d3',sx+(x-sx)*n/9,sz+(z-sz)*n/9,0.12)
      }
      clouds.forEach(([x,z],i) => {
        disk('#77b3ee',x,z,2.17)
        disk('#ffffff',x,z,2)
        disk('#6741bf',x,z-2.1,0.68)
        c.fillStyle = 'white'
        c.textAlign = 'center'
        c.font = 'bold 1px sans-serif'
        c.fillText(String(i+1),x,z-1.77)
      })
    }
    if (id===18 || id===19) {
      const points = Array.from({length:id===18?20:16},(_,i)=>id===18?ring(i,13,3+i*0.61):[9*sin(i*0.72),i*1.9-14])
      for (const [x,z] of points) disk('#fff7ed',x,z,1.45)
    }
    if (id===19) for (const [x,z] of syrup) {
      disk('#ad4e29',x,z,2.52)
      disk('#e98431',x,z-0.12,2.38)
      disk('#ffb645',x-1,z-1,0.6)
      disk('#ffe19e',x-0.26,z-1.51,0.21)
    }
    if (id===21) for (const [i,x] of [-10,-4,4,10].entries()) rect(rainbow[i]+'b8',x,0,3,27,1.5)
    if (id===22 || id===23) rainbow.forEach((color,i) => disk(color,0,0,8.5+0.62*i,0.65))
    if (id===23) for (const [x,z] of orbits) disk('#ffffff',x,z,1.9)
  } else {
    rect('#b5df67',0,0,35,35,2)
    for(let i=0;i<180;i++) {
      const x = 17*sin(i*89), z = 17*cos(i*59)
      line('#95ce54',0.13,[x-0.16,z-0.25],[x,z],[x+0.19,z-0.3])
    }
    if (id===25) for(let i=0;i<10;i++) disk('#df9a58',...ring(i,10,8),1.6)
    if (id===26 || id===29) {
      disk('#965a54',0,0,15.5)
      disk('#be7962',0,0,14.8)
      if (id===26) {
        disk('#8a797d',0,0,3)
        for(let i=0;i<25;i++) disk('#ab9991',...ring(i,25,9),1.46)
      } else {
        disk('#723d54',0,0,9.2)
        disk('#ff6926',0,0,8.5)
        for(let i=0;i<60;i++) {
          const [x,z] = ring(i*7,59,2.3+5.3*sin(i*41)**2)
          disk(i%2?'#ffab36':'#e1471d',x,z,0.18+i%5*0.061)
          disk('#ffda5a',x-0.07,z-0.07,0.09)
        }
        for(let i=0;i<3;i++) {
          line('#b75f31',3.05,[0,0],ring(i,3,13))
          line('#ffdd61',2.6,[0,0],ring(i,3,13))
          for (let j=3;j<=12;j+=2.4) {
            const [x,z] = ring(i,3,j)
            c.save()
            c.translate(x,z)
            c.rotate(-i*tau/3)
            line('#ff9e1e',0.32,[-0.64,-0.31],[0,0.31],[0.64,-0.31])
            c.restore()
          }
        }
        disk('#ffdf68',0,0,2.3)
      }
    }
    if (id===27 || id===28) for(let i=0;i<6;i++) rect('#d8d175',0,i*5-12.5,34,2.6,1.3)
  }
}

function parasol(p) {
  tube(p,0xfff1cd,0,1,0,0.09,2.1)
  tube(p,red,0,2.36,0,1.55,0.73,0.11,10)
  for (let i=0;i<10;i++) ball(p,i%2? red:white,sin(i*tau/10)*1.15,1.99,cos(i*tau/10)*1.15,0.49,0.26,0.49,8)
  ball(p,yellow,0,2.76,0,0.18)
}
function tower(p) {
  for (let i=0;i<3;i++) box(p,[0x7764ea,red,yellow][i],0,i*1.15+0.6,0,1.65,1.15,1.65,0.12).rotation.y=i*0.12
  tube(p,0x4985ff,0,4.17,0,1.35,1.5,0.08,8)
}
function cloud(p) {
  for (let i=-1;i<=1;i++) ball(p,white,i,0.72,0,1.12,i?0.78:1.39,1)
  for (const s of sides) {
    ball(p,ink,0.4*s,1,0.93,0.08,0.18,0.07)
    ball(p,0xffb6ce,0.74*s,0.74,0.87,0.19,0.1,0.09)
  }
}
function volcano(p) {
  tube(p,0x7d5259,0,1.8,0,3.6,3.6,1.35,9)
  tube(p,0xff532c,0,3.52,0,1.57,0.65,1.22,9)
  tube(p,yellow,0,3.86,0,0.98,0.12)
  for (let i=0;i<5;i++) {
    const lip = group(p)
    lip.rotation.y = i*tau/5
    ball(lip,0xff6c24,0,2.69,1.84,0.33,1.28,0.22).rotation.x=-0.56
  }
}
function wave(p) {
  box(p,0x0ca8e6,0,0.21,0,0.79,0.39,3.03,0.15)
  for(let i=-2;i<=2;i++) ball(p,white,0.31,0.49,i*0.6,0.29,0.32,0.42,8)
}
function crab(p) {
  ball(p,red,0,0.48,0,0.83,0.49,0.62)
  for (const s of sides) {
    ball(p,white,s*0.37,0.94,0.17,0.21)
    ball(p,ink,s*0.37,0.97,0.34,0.1)
    ball(p,red,s*0.97,0.73,0.04,0.41,0.47,0.32)
    for(let i=-1;i<=1;i++) ball(p,0xd6382b,s*0.75,0.2,i*0.39,0.4,0.12,0.09)
  }
}
function train(p) {
  box(p,red,0,0.64,0,4.92,0.68,1.65,0.13)
  box(p,0x277ef4,-1.32,1.45,0,1.72,1.86,1.6,0.12)
  box(p,yellow,-1.32,2.42,0,2.06,0.2,1.79,0.07)
  tube(p,0x2bd69f,0.87,1.38,0,0.66,2.85).rotation.z = PI/2
  tube(p,ink,1.76,2.07,0,0.28,0.99,0.47)
  for (const s of sides) {
    box(p,white,-1.32,1.66,s*0.81,1.16,0.77,0.09)
    for (const x of [-1.47,0,1.47]) {
      ball(p,ink,x,0.46,s*0.84,0.5,0.5,0.18)
      ball(p,yellow,x,0.46,s,0.23,0.23,0.08)
    }
  }
}
function gate(p) {
  tube(p,ink,0,0.54,0,0.077,1.08)
  ball(p,red,0,1.06,0,0.36)
  box(p,white,0,1.07,0.34,0.44,0.126,0.05)
}
function windsock(p) {
  tube(p,ink,0,1.02,0,0.06,2.1)
  for (let i=0;i<5;i++) tube(p,i%2 ? white:red,0.23+i*0.32,2.07,0,0.4-0.042*i,0.33,0.358-0.042*i).rotation.z=-PI/2
}
function wind(p) {
  for (const s of sides) box(p,white,0,0.47,s*0.27,1.3,0.12,0.24).rotation.y = -0.51*s
}
function foot(p) {
  ball(p,0x854159,0,0.108,0.36,1.59,0.071,1.45)
  for(let i=-1;i<=1;i++) ball(p,0x854159,i*1.31,0.12,-1.82+Math.abs(i)*0.47,0.56,0.096,0.86).rotation.y=-i*0.43
  hoop(p,red,0,0.09,0,4.49,0.09,44).rotation.x = PI/2
}
function lava(p) {
  for (const sign of sides) for(const x of [5.27,12.74]) {
    box(p,0xff3a19,x*sign,0.13,0,4.55,0.18,1.8,0.08)
    box(p,yellow,x*sign,0.24,0,4.4,0.09,0.5)
  }
}
function bridge(p) {
  box(p,white,0,0.05,0,2,0.08,2.89,0.04)
}

export const scenery = { parasol,tower,cloud,volcano,wave,crab,train,gate,windsock,wind,foot,lava,bridge }
export function trailArt(parent,mat) {
  const batches = new Map()
  function draw(kind,x,z,angle=0,size=1,height=size) {
    if (!batches.has(kind)) batches.set(kind,batch(parent,bake(scenery[kind]),mat,32))
    const b = batches.get(kind)
    instance(b,x,0,z,size,0,angle,0,height)
  }
  return (run,quiet) => {
    for (const b of batches.values()) {
      b.visible = false
      b.count = 0
    }
    const id = run.challenge?.id
    if (!(id >= 6)) return
    const ch = Math.floor(id/6)
    const kind = ['','parasol','tower','cloud','volcano'][ch]
    for (const side of sides) for (let i=-2;i<=2;i++) {
      const edge = side * (ch===4 ? 21.5 : 19.5)
      draw(kind,i*8,edge,0,0.97+0.19*cos(i*4))
      draw(kind,edge,i*8,0,0.92+0.22*sin(i*4))
    }
    for (const o of run.obstacles) {
      const pulse = quiet ? 0.5 : 0.5 + 0.5*sin(run.t*11)
      draw(o.kind,o.x,o.z,o.angle,o.size,o.warning ? 0.41+0.51*pulse : o.size)
    }
    if (id===22) for (const o of run.items)
      if (o.bridge && !o.hidden) draw('bridge',o.x,o.z,Math.atan2(o.x,o.z))
    for (const b of batches.values()) flushBatch(b)
  }
}
