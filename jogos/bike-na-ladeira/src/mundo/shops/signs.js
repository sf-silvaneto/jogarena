// Last two rows of the atlas, shared with the shops around the fountain.
export function tradeSigns({g,rect,stroke,circle,frame,fade,rng,pick}){
  const cream='#fff3d0'
  const label=(str,x,y,w,font,color=cream)=>{
    g.font=font;g.textAlign='center';g.fillStyle=color;g.fillText(str,x,y,w)
  }
  const blades=[
    ['CAFÉ','#861e31'],['PAN','#c2601d'],['CICLOS','#154575'],
    ['FARMA','#139364'],['MÚSICA','#492065'],['HELADOS','#b43049'],
    ['JUGOS','#569c33'],['LIBROS','#295e62']
  ]
  for(let i=0;i<blades.length;i++)frame('blade'+i,i*192,1408,192,256,()=>{
    const [name,color]=blades[i]
    rect('#202134',0,0,192,256)
    rect(color,6,6,180,244)
    rect(fade(0,256,'#2216318a','#e9212100','#30132955'),6,6,180,244)
    g.strokeStyle=cream;g.lineWidth=3;g.strokeRect(11,11,170,234)
    circle(96,92,65,cream)
    circle(96,92,61,color)
    circle(96,92,55,cream)
    g.lineCap='round';g.lineJoin='round'
    const line=(w,...pts)=>stroke(color,w,...pts)
    if(!i){
      circle(125,97,14,color);circle(125,97,8,cream)
      circle(92,93,32,color);rect(cream,58,49,68,37)
      for(let x of [72,88,104])line(4,[x,61],[x+5,68],[x,77])
      line(6,[66,125],[120,125])
    }else if(i===1){
      g.translate(96,92);g.rotate(-.6)
      for(let x=-24;x<=24;x+=12)circle(x,0,20,color)
      for(let x of [-18,0,18])stroke(cream,6,[x-6,-13],[x+3,-2])
      g.rotate(.6);g.translate(-96,-92)
    }else if(i===2){
      for(let x of [68,124]){circle(x,102,19,color);circle(x,102,14,cream)}
      line(4,[68,102],[84,79],[114,79],[94,102],[68,102])
      line(4,[94,102],[80,69],[73,69],[87,69])
      line(5,[124,102],[108,67],[119,67])
    }else if(i===3){
      rect(color,82,50,28,84);rect(color,54,78,84,28)
    }else if(i===4){
      circle(78,114,14,color);circle(114,102,14,color)
      line(7,[90,114],[90,72],[126,60],[126,102])
      line(9,[90,79],[126,67])
    }else if(i===5){
      line(6,[77,93],[96,132],[115,93],[77,93])
      for(let a=0;a<6;a++)line(4,[78+3*a,94],[96,126])
      circle(82,80,15,color);circle(110,80,15,color);circle(96,66,15,color)
    }else if(i===6){
      circle(96,102,31,color);circle(96,102,27,'#ffb21a')
      line(6,[96,86],[96,55],[117,51])
      for(let a=0;a<6;a++)stroke(cream,3,[96,102],[96+22*Math.cos(a*1.047),102+22*Math.sin(a*1.047)])
    }else{
      for(let e of [1,-1])for(let y=65;y<120;y+=10)line(6,[96+e*5,y+8],[96+e*21,y],[96+e*39,y])
    }
    label(name,96,213,151,'900 52px sans-serif')
    for(let x of [20,172])for(let y of [19,237])circle(x,y,3,'#f1d599')
  })
  const shutters=[
    ['#444853','#f7697d','#311945','#f2f5ca','SUR'],
    ['#998374','#78e5af','#23222a','#c6fddb','VIDA'],
    ['#777e73','#e3d7c8','#151829','#f89320','Paz'],
    ['#697187','#ffb131','#2d2133','#ffd9ba','Sol']
  ]
  shutters.forEach(([base,fill,line,accent,text],i)=>frame('tag'+i,i*256,1664,256,256,()=>{
    rect(base,0,0,256,256)
    g.lineJoin=g.lineCap='round'
    for(let k=0;k<33;k++){
      const x=rng()*255,y=rng()*244
      stroke(pick(['#282334b7','#ece8d8ae','#241d31ac','#800737bf']),rng()*2+1,
        [x,y],[x+14,y-7],[x+5,y+17],[x+24,y-4],[x+12,y+17],[x+37,y-1],[x+25,y+21],[x+38,y+14],[x+9,y+26])
      for(let j=0;j<13;j++)circle(x+rng()*39,y+rng()*27,rng()*2,rng()>.4?'#301728b5':'#fff4cdab')
    }
    g.save();g.translate(121,169);g.rotate(-.17)
    g.font=i>1?'italic bold 135px Georgia,serif':'italic 900 127px Arial,sans-serif'
    g.textAlign='center'
    for(let [col,width,dx,dy] of [[accent,24,-2,6],[line,19,0,8],[line,14,0,0],[fill,4,0,0]]){
      g.strokeStyle=col;g.lineWidth=width;g.strokeText(text,dx,dy,211)
      if(col===fill){g.fillStyle=col;g.fillText(text,dx,dy,211)}
    }
    stroke(accent,6,[-99,19],[109,15],[36,28])
    g.restore()
    for(let j=0;j<23;j++){
      const y=j*11.5
      rect('#261a2c96',0,y,256,2)
      rect('#edeadb55',0,y+2,256,2)
      rect('#37292245',0,y+9,256,3)
    }
    rect(fade(0,256,'#1d172cb8','#46466500','#1b101c8a'),0,0,256,256)
    for(let x of [0,246]){rect('#271f25',x,0,10,256);rect(base,x+3,0,5,256)}
  }))
  frame('paper',1024,1664,256,256,()=>{
    // Bundles of local papers, with illustrations of the bay.
    for(let i=0;i<6;i++)for(let j=0;j<4;j++){
      const x=i*43,y=j*64,hue=pick(['#da8024','#035276','#334853','#ab2a29','#603934'])
      rect('#d8d6be',x,y,42,63)
      rect(hue,x+2,y+2,38,8)
      rect('#fef3c5',x+4,y+4,23,2)
      rect('#fef3c5',x+5,y+7,15,1)
      const v=x+4+(i%3===0?10:0)
      rect('#6596aa',v,y+13,24,20)
      circle(v+8,y+17,3,'#fed673')
      rect(hue,v+6,y+24,13,3)
      rect('#304355',v,y+28,24,5)
      rect('#605c4a',x+3,y+35,36,3)
      for(let r=40;r<59;r+=3){
        rect('#55545a',x+3,y+r,13+rng()*4,1)
        rect('#595459',x+22,y+r,12+rng()*4,1)
      }
    }
  })
  frame('diarios',1280,1664,256,96,()=>{
    rect('#133e3a',0,0,256,96)
    rect('#215d56',5,5,246,86)
    g.strokeStyle='#d2aa59';g.lineWidth=3;g.strokeRect(4,6,248,84)
    label('DIARIOS',128,64,218,'bold 55px Georgia,serif')
  })
  frame('portada',1280,1760,256,160,()=>{
    rect('#eee2bc',0,0,256,160)
    rect('#bd3922',4,5,248,41)
    label('¡CUMBRE!',128,39,218,'900 italic 37px Arial,sans-serif')
    rect('#204858',4,53,248,102)
    circle(107,98,37,'#efab28')
    for(let x=12;x<245;x+=16){
      const y=rng()*37
      rect(pick(['#b53f31','#438d86','#eba026']),x,124-y,16,y+22)
      rect('#352839',x+3,129-y,5,9)
    }
    label('VALPARAÍSO',144,144,188,'900 italic 32px Arial,sans-serif')
  })
}
