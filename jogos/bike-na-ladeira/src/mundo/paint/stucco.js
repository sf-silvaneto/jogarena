// A small shared noise field. Sample at several scales for the plaster,
// runoff under old footings and pinholes through the top coat.
export function stucco(r){
  const grain=document.createElement('canvas')
  grain.width=640; grain.height=320
  const g=grain.getContext('2d')
  const image=g.createImageData(640,320)
  const p=image.data
  for(let i=0;i<p.length;i+=4){
    const v=r()
    p[i]=v<.5?32:246
    p[i+1]=v<.5?19:232
    p[i+2]=v<.5?27:215
    p[i+3]=v<.013?118:v>.994?137:42*r()
  }
  g.putImageData(image,0,0)
  return ({c,path,dot,line,grad,bg,box,r},age)=>{
    c.save()
    c.globalAlpha=.7*age
    for(let i=0;i<38;i++){
      const x=r()*640, y=r()>.48?310-r()*36:r()*300, size=1+r()**6*(y>244||y<52?18:8)
      c.save()
      c.translate(x,y); c.scale(size,size)
      path('M-1 0 L-.3 -.23 L-.15 -.5 L.2 -.65 L.4 -.4 L.75 -.5 L1 0 L.62 .1 L.55 .4 L-.32 .56 L-.35 .3 L-.8 .32Z','#cabaa8','#4e4038a0',.15)
      dot(.7,.6,.17,'#786963'); dot(-1.16,-.14,.14,'#e8ddc9')
      c.restore()
    }
    for(let i=0;i<48;i++){
      const x=r()*640, y=r()>.5?0:320
      box(x,y,r()*5,(y?-1:1)*r()*r()*100,'#41281121')
    }
    for(let i=0;i<3;i++){
      const x=r()*640, y=r()>.5?0:320
      c.save()
      c.translate(x,y); c.scale(r()-.5,y?-.45:.65)
      line('M0 0L15 6L13 29L-32 45L-56 73L-56 97L-82 110L-76 121L-97 140M-56 73L-122 83L-153 81','#261d17a1',3)
      c.restore()
    }
    bg(grad(0,0,0,320,'#402b332d','#eec38200','#ffe9be09','#ffdb8c04','#5f362386'))
    c.globalAlpha=.38*age
    c.drawImage(grain,Math.floor(250*r()),Math.floor(110*r()),128,64,0,0,640,320)
    c.globalAlpha=.21*age
    c.drawImage(grain,Math.floor(400*r()),Math.floor(200*r()),46,20,0,0,640,320)
    c.globalAlpha=.75*age
    c.drawImage(grain,0,0)
    c.restore()
  }
}
