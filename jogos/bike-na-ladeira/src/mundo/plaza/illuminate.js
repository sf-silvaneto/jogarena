import * as T from 'three'

// The same atlas layout as glass.js, at half resolution. Light comes from
// behind the sashes, so the trim, blinds and objects cut through it. Small
// marks on signs come from the day paint instead of a second set of text.
export function luminousGlass(material,paint){
  const c=document.createElement('canvas')
  c.width=paint.width/2;c.height=paint.height/2
  const g=c.getContext('2d')
  g.scale(.5,.5)
  function rect(color,...args){g.fillStyle=color;g.fillRect(...args)}
  rect('#000',0,0,paint.width,paint.height)
  function panel(x,y,w,h,draw){
    g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip()
    draw()
    g.restore()
  }
  function glow(x,y,r,...colors){
    const light=g.createRadialGradient(x,y,0,x,y,r)
    colors.forEach((c,j)=>light.addColorStop(j/colors.length,c))
    light.addColorStop(1,'#0000')
    g.save()
    g.globalCompositeOperation='lighter'
    rect(light,x-r,y-r,r*2,r*2)
    g.restore()
  }
  function fade(top,bottom,...colors){
    const light=g.createLinearGradient(0,top,0,bottom)
    colors.forEach((c,j)=>light.addColorStop(j/(colors.length-1),c))
    return light
  }
  function polygon(color,...points){
    g.beginPath();g.moveTo(...points[0])
    for(const p of points.slice(1))g.lineTo(...p)
    g.closePath()
    g.fillStyle=color;g.fill()
  }
  function oval(color,...points){
    g.fillStyle=color;g.beginPath()
    g.ellipse(...points,0,2*Math.PI);g.fill()
  }
  const ink='#100907'
  // A planter and leaves in silhouette against the kitchen light.
  function fern(x,y,k){
    g.save();g.translate(x,y);g.scale(k,k)
    for(let i=0;i<11;i++){
      const a=-1.22+.241*i,length=i%2?38:26
      oval(ink,Math.sin(a)*.87*length,-16-Math.cos(a)*length,5,length,a)
    }
    polygon(ink,[-18,-22],[18,-22],[14,0],[-14,0])
    g.restore()
  }
  // A cat on an upstairs sill. This is only a few pixels at speed.
  function cat(x,y){
    g.save();g.translate(x,y)
    oval(ink,0,-25,13,27,.17)
    oval(ink,-7,-10,16,11,0)
    polygon(ink,[-6,-41],[-8,-57],[-7,-72],[2,-63],[13,-64],[21,-71],[18,-49],[10,-39])
    g.lineWidth=7;g.strokeStyle=ink;g.beginPath()
    g.moveTo(-14,-5);g.bezierCurveTo(-53,2,-27,-28,-48,-29);g.stroke()
    g.restore()
  }
  function shade(x,y,col){
    rect(ink,x-1,0,3,y)
    polygon(col,[x-11,y],[x+11,y],[x+23,y+23],[x-23,y+23])
    oval('#fffbd4',x,y+23,22,4,0)
    glow(x,y+25,51,'#ffeaa7','#ec843617')
  }
  for(const i of [1,2,3,4,5,6])panel(i*192,0,192,288,()=>{
    if(i===1){
      rect(fade(0,288,'#462018','#bd6322','#eea147','#391008'),0,0,192,288)
      glow(63,138,101,'#5b461a','#2e210a')
      shade(60,67,'#59321b')
      // Backlit crockery.
      for(let j=0;j<5;j++){
        const x=108+14*j,y=112+j%2*14
        rect('#4a1d10',x,y,6,45)
        rect('#3d1d0f',x-3,y+9,12,166-y)
      }
      rect('#4a1d10',105,165,74,6)
      fern(47,255,.83)
      rect(ink,0,255,192,33)
    }else if(i===3){
      rect(fade(108,288,'#24374e','#4a7284','#0a192e'),0,0,192,288)
      glow(131,201,91,'#1c3f46','#33647f21')
      rect('#000',0,0,192,109)
      for(let y=4;y<108;y+=9)rect('#395767',0,y,192,2)
    }else if(i===5){
      rect(fade(0,288,'#321111','#903c1c','#d86537'),0,0,192,288)
      for(let y=0;y<221;y+=9)rect('#240f0b',0,y,192,6.5)
      rect(ink,0,218,192,7)
    }else{
      const amber=i===2
      rect(amber?'#99501e':'#a56139',0,0,192,288)
      glow(amber?123:78,163,181,amber?'#c88138':'#797146','#46351b')
      if(amber){
        // Cloth follows the two tiebacks in the daylight drawing.
        cat(129,256)
        rect(ink,0,256,192,32)
      }else if(i===4){
        rect(fade(0,288,'#1b1a2755','#67373829','#111a32ad'),0,0,192,288)
        rect('#201113bd',0,204,192,6)
        for(const x of [30,46,57,151,169]){
          rect('#7d2914',x,173+x%18,11,31-x%18)
          rect('#ee9c4c',x+1,195,7,2)
        }
      }else{
        rect('#2e1511',20,212,164,41)
        fern(68,213,1.13)
        shade(119,96,'#45302a')
      }
      for(const sign of [-1,1]){
        g.save();g.translate(96,0);g.scale(sign,1)
        const x=14+i*4
        g.beginPath();g.moveTo(x,0);g.quadraticCurveTo(x,130,78,173)
        g.lineTo(50,288);g.lineTo(96,288);g.lineTo(96,0);g.closePath();g.clip()
        rect(fade(0,288,'#340d09','#aa4112','#491208'),0,0,96,288)
        for(let j=0;j<7;j++)polygon('#f3cd6d4a',[x+6*j,0],[x+5+6*j,0],[80+j*2,176],[82+j*2,288],[56+j*4,288],[74+j*2,176])
        g.restore()
      }
    }
    // Mullions and the shadow of the top reveal.
    rect(fade(0,65,'#100009de','#14000000'),0,0,192,65)
    rect(ink,91,0,11,288)
    for(const y of i<4?[68,174]:[78])rect(ink,0,y-1,192,9)
    if(i<2)for(const x of [49,141])rect(ink,x,0,5,68)
    g.strokeStyle='#000';g.lineWidth=29;g.strokeRect(0,0,192,288)
  })
  // A cool-faced chemist, warmer food counters, one shop already closing.
  for(let i=0;i<6;i++)panel(i*256,288,256,288,()=>{
    const cool=i===5
    const tint=cool?'#6b9ba1':i===3?'#e4ad6d':'#cb6c29'
    rect(fade(0,227,'#130f1a',tint,cool?'#1d324b':'#33160e'),0,0,256,226)
    for(const x of [59,191]){
      if((i===4||i===3)&&x===59||(i===1||i===2)&&x===191)continue
      glow(x,87,105,cool?'#468aa3':'#945029',cool?'#255161':'#81531f')
      rect(ink,x,0,2,65)
      if(i===0||i===4){
        shade(x,52,'#53281a')
        continue
      }
      glow(x,66,31,'#fffffa',cool?'#a3d8ed':'#ffcc7e','#f4863438')
      oval('#ffffe7',x,66,7,7,0)
    }
    if(cool){
      for(let j=0;j<3;j++){
        rect('#edfff8',0,141+j*38,256,2)
        rect(fade(146+j*38,156+j*38,'#a2d3f3','#0e375a00'),0,146+j*38,256,10)
      }
    }
    // Keep the labels and goods visible in the brightest reflections.
    if(i!==3&&i!==2){
      for(let j=0;j<3;j++){
        const y=143+j*38
        for(let k=0;k<18;k++){
          const x=10+k*14
          if(i===0){
            const h=11+(j*7+k*13)%17
            rect('#180813ad',x,y-h,12,h)
          }else if(cool){
            rect('#2e4a5069',x,y-25,10,25)
            rect('#2e4a509f',x+2,y-34,6,11)
          }else oval('#3819079c',x,y-8,8,8,0)
        }
        rect('#291004bb',0,y,256,4)
      }
      if(i===4){
        rect(ink,142,82,86,61)
        const x=4*256+143,y=288+83
        g.drawImage(paint,x,y,83,59,143,83,83,59)
        fern(52,211,1.26)
      }
    }
    if(i===3||i===2){
      // A cafe seen through fluted door glass at promenade level.
      rect('#53271c',0,186,256,44)
      rect('#1c1316',0,182,256,7)
      for(let x=17;x<259;x+=17)rect('#401a152b',x,51,4,130)
      for(let x=159;x<251;x+=23){
        polygon('#441912',[x,182],[x-6,159],[x-3,159],[x-3,151],[x+2,151],[x+2,159],[x+6,159],[x+6,182])
        rect('#904020',x-3,166,7,10)
      }
      if(i===3)fern(41,191,1.77)
      else{
        rect('#432010',17,121,44,65)
        rect('#c0511d',21,126,36,53)
        for(let y=140;y<170;y+=7)rect('#ffbe77',26,y,26,3)
      }
      for(const x of [115,140])rect(ink,x,135,6,47)
    }
    for(const x of [44,81,168,205])rect(ink,x,0,6,44)
    if(i%2||i===2)for(const y of [104,167])rect(ink,0,y,256,5)
    rect(ink,0,43,256,9)
    for(const x of [0,122,245])rect(ink,x,0,12,288)
    rect('#000',0,226,256,62)
  })
  panel(512,832,256,192,()=>{
    for(const x of [9,51,177]){
      rect(fade(0,192,'#4c2a15','#deb876','#d59d5b','#633d16','#0b0604'),x,0,33,192)
      rect('#ffebad',x,46,33,5)
    }
    rect(ink,0,125,256,8)
  })
  function lettering(x,y,w,h,k){
    g.save()
    g.globalAlpha=k
    g.drawImage(paint,x,y,w,h,x,y,w,h)
    g.restore()
  }
  for(let i=0;i<32;i++){
    const x=i%4*384,y=(i<16?576:896)+(i>>2)*64
    lettering(x,y,384,64,[.69,.72,.31,.81,.93,.56,.05,.11][i%8])
  }
  for(let i=0;i<8;i++)lettering(i*192,1408,192,256,i===2?.45:.86)
  lettering(1280,1664,256,96,.76)
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=2
  material.emissiveMap=map
  material.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float roomGain; varying vec3 paneLight;\n'+shader.vertexShader
      .replace('#include <uv_vertex>',`
        #include <uv_vertex>
        float temp=fract(roomGain*19.+.5);
        paneLight=roomGain*mix(vec3(1.24,.88,.65),vec3(.76,1.12,1.35),temp);
        // Glass variants four and six share a sash, as do both doors.
        // Change the scene behind them independently of the day paint.
        vec2 panel=vEmissiveMapUv;
        if(temp>.35&&panel.y>.85&&panel.x>.75&&panel.x<.875)vEmissiveMapUv.x-=.25;
        if(temp>.43&&panel.y<.85&&panel.y>.7&&panel.x>.5&&panel.x<.66667)vEmissiveMapUv.x-=1./6.;`)
    shader.fragmentShader='varying vec3 paneLight;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      if(dusk>0.){
        vec3 source=texture2D(emissiveMap,vEmissiveMapUv).rgb;
        totalEmissiveRadiance += source*dusk*paneLight;
      }`)
  }
}
