import {random} from '../math.js'

// The rightmost 512 pixels of the event atlas hold paint layers for the
// crowd. Skin and fabric are tinted per person before these are applied.
export function portraits(c){
  const navy='#111c35',red='#ef4224',ivory='#fff8e5',gold='#ffdc48',aqua='#1de2c6'
  const rand=random(0x19cf021)
  function shape(color,points){
    c.fillStyle=color
    c.beginPath()
    for(let j=0;j<points.length;j+=2)c.lineTo(points[j],points[j+1])
    c.closePath()
    c.fill()
  }
  function oval(x,y,w,h,color){
    c.beginPath()
    c.ellipse(x,y,w,h,0,0,Math.PI*2)
    c.fillStyle=color
    c.fill()
  }
  function curve(x,y,u,v,s,t,color,width){
    c.beginPath()
    c.moveTo(x,y)
    c.quadraticCurveTo(u,v,s,t)
    c.lineCap='round'
    c.lineWidth=width
    c.strokeStyle=color
    c.stroke()
  }
  function letters(word,x,y,w,h,color,font='900 italic 100px Arial Black, sans-serif'){
    c.font=font
    c.fillStyle=color
    c.textAlign='center'
    c.textBaseline='alphabetic'
    c.save()
    c.translate(x,y)
    c.scale(w/c.measureText(word).width,h/74)
    c.fillText(word,0,37)
    c.restore()
  }
  function cell(x,y,w,h,draw){
    c.save()
    c.translate(2048+x,y)
    c.beginPath()
    c.rect(0,0,w,h)
    c.clip()
    c.clearRect(0,0,w,h)
    draw()
    c.restore()
  }
  // UVs cover the forward half of the head and the 21 cm from chin
  // to crown. Brows, irises and mouth positions follow that projection.
  for(let i=0;i<16;i++)cell((i%4)*128,(i>>2)*128,128,128,()=>{
    const crew=i<4,long=i>=12,eyes=i%4
    const hair=long?'#47291b':'#251c18'
    const smile=eyes===1||eyes===2
    const gaze=rand()*2.8-1.4
    const raised=smile?5:0
    for(const s of [-1,1]){
      const x=64+s*(18+rand()*3),y=62+rand()*1.6
      oval(x+s*1.4,y+17,15,8,'#e0725435')
      curve(x-s*7,y+12,x+s*5,y+8,x+s*12,y+14,'#ffe0ae25',3)
      oval(x,y,13,8,'#6335282d')
      const c1=x-8,c2=x+8
      if(eyes===2&&!crew){
        curve(c1,y,x,y-7,c2,y-1,hair,2.3)
        curve(c1,y+2,x,y+7,c2,y+1,'#774d373d',1.4)
      }else{
        oval(x,y,8,long?4.1:3.6,'#ffe5c8')
        oval(x+gaze,y,3.8,3.9,i%3===1?'#61361e':'#30251c')
        oval(x+gaze,y,2.42,2.97,'#151315')
        oval(x-1+gaze,y-1,1.1,.93,'#fff4d2')
        curve(c1,y,x,y-7,c2,y-1,'#382621',long?2.7:2)
      }
      const b=50-raised
      curve(x-s*10,b,x+s*2,b-3.8,x+s*11,b+rand()*3-1,hair,long?2.9:4.1)
      if(long)curve(x+s*6,y-1,x+s*11,y-2,x+s*12,y-5,hair,1.1)
      if(smile)curve(x+s*8,y+1,x+s*12,y,x+s*14,y+3,'#562c2138',1.2)
      curve(64+s*7,66,64+s*8,72,64+s*5,78,'#763b2530',1.7)
      oval(64+s*4,81,2.5,1.3,'#683621b5')
    }
    const lips=long?'#923b37':'#642c28'
    if(crew){
      curve(53,98,64,i===3?96:102,75,98,lips,2.7)
    }else if(smile){
      shape(lips,[49,94,65,96,79,94,75,102,71,106,64,108,57,106,52,101])
      curve(53,97,64,101,75,97,'#fff3d8',3.8)
      oval(64,105,6,1.9,'#d07569')
    }else if(eyes===3){
      shape(lips,[51,93,56,91,64,92,74,91,78,94,72,105,64,108,56,106])
      curve(55,95,64,96,74,95,'#ffe8c9',3.2)
      oval(64,104,5.8,2,'#d16b62')
    }else{
      oval(64,99,8.74,8.13,lips)
      oval(64,99,6.94,6.18,'#3d1f1c')
      oval(64,103,4.7,2,'#d47257')
    }
    curve(58,112,64,115,70,112,'#54291c43',1.56)
    if(!long&&i%3===1){
      for(let k=0;k<146;k++){
        const x=27+rand()*74,y=85+rand()*42
        if((y>92&&y<110)&&Math.abs(x-64)<17)continue
        oval(x,y,.57,.9,'#27171275')
      }
    }
  })
  for(let i=0;i<8;i++)cell(i%2*256,512+(i>>1)*256,256,256,()=>{
    const band=(y,h,col)=>{
      c.fillStyle=col
      c.fillRect(0,y,256,h)
    }
    // Sports jerseys, sun-bleached stripes and a port tee.
    switch(i){
      case 0:
        band(38,46,'#101833b9')
        band(92,6,'#fff9e993')
        letters('JOGARENA',128,61,80,14,ivory)
        break
      case 1:
        band(0,72,'#1a2735b0')
        band(67,4,'#f6e9c8cb')
        band(71,9,'#ff4133c8')
        shape(red,[144,37,157,37,157,52,150,58,144,52])
        shape(ivory,[144,39,157,39,157,43,144,43])
        letters('VP',150,48,9,6,ivory)
        letters('17',128,111,44,57,ivory)
        break
      case 2:
        for(let j=0;j<12;j++)band(j*20+4,5,'#fffdeb89')
        break
      case 3:
        for(let j=0;j<3;j++)shape([ivory,red,navy][j],
          [78+j*16,73,91+j*16,73,119+j*16,136,106+j*16,136])
        letters('BRAVESCA',131,157,81,11,ivory)
        break
      case 4:
        oval(128,93,30,48,gold)
        shape(navy,[93,112,113,72,127,98,138,87,157,116,159,142,94,142])
        for(let j=0;j<3;j++)curve(95,113+8*j,131,96+8*j,159,119+8*j,aqua,4)
        letters('VALPO',128,156,66,17,ivory)
        break
      case 5:
        band(62,22,'#19283796')
        band(84,22,'#f9f2d98a')
        band(106,22,'#f55934aa')
        letters('CERRO',146,52,22,8,ivory)
        break
      default:
        if(i===6){
          letters('33',143,71,22,19,ivory)
          letters('NUDO',143,55,22,7,ivory)
        }else{
          shape('#19223027',[138,48,160,48,159,85,149,91,138,85])
          shape('#fffddd42',[138,48,160,48,160,51,138,51])
          shape(red,[156,54,160,54,160,60,156,60])
        }
    }
    // The collar and shoulder seam anchor the flat prints to the neck.
    // Creases taper out from the underarm instead of crossing the chest.
    const jersey=i===0||i===1||i===6
    curve(96,0,128,31,160,0,'#16131b49',7)
    curve(96,0,128,26,160,0,jersey?'#ffe9ba9e':'#ffe9ba35',3)
    for(const s of [-1,1]){
      const x=128+s*53
      curve(x-s*19,1,x-5*s,28,x,56,'#14142137',3)
      curve(x-s*22,1,x-8*s,28,x-3*s,54,jersey?'#fff1bfbb':'#fff9dc25',2)
      shape('#15112424',[x,51,x-5*s,85,x-28*s,111,x-6*s,74])
      shape('#fffbd218',[x,66,x-5*s,83,x-34*s,118,x-3*s,89])
      shape('#15112428',[x+s*2,94,x-23*s,101,x-4*s,100,x-6*s,154])
      curve(x,92,x-3*s,135,x+3*s,227,'#16131b22',2)
    }
    for(let k=0;k<25;k++){
      const x=rand()*256,y=159+rand()*95
      curve(x,y,x+18,y+rand()*12-6,x+rand()*25+17,y+8,'#160d050f',2+rand()*5)
    }
    band(232,5,'#18121819')
  })
  for(let i=0;i<4;i++)cell(0,1536+i*120,512,120,()=>{
    c.fillStyle=i===0?ivory:i===1?gold:i===2?navy:'#ffb0bc'
    c.fillRect(0,0,512,120)
    const ink=i===2?ivory:navy
    const spot=i===1||i===2?aqua:red
    c.strokeStyle=ink
    c.lineWidth=4
    c.strokeRect(12,8,488,104)
    letters(['¡DALE!','VAMOS 17','VALPO','A FONDO'][i],256,58,317,54,ink)
    for(const s of [-1,1]){
      const x=256+s*191
      oval(x-12,48,13,12,spot)
      oval(x+12,48,13,12,spot)
      shape(spot,[x-25,49,x+25,49,x,85])
    }
  })
}

