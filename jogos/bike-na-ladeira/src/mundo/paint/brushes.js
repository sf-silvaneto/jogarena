// Authoring space is 640 × 320. Paths are original brush drawings.
// Keep tools local to the current wall, including the random stream.
export function brushes(c,r){
  c.lineJoin=c.lineCap='round'
  function paint(p,fill,stroke,width){
    if(fill){c.fillStyle=fill; c.fill(p)}
    if(stroke){c.strokeStyle=stroke; c.lineWidth=width; c.stroke(p)}
  }
  function path(d,fill,stroke,width=3){paint(new Path2D(d),fill,stroke,width)}
  function line(d,stroke,width=3){path(d,null,stroke,width)}
  function dot(x,y,a,fill,b=a,angle=0,stroke,width=3){
    const p=new Path2D()
    p.ellipse(x,y,a,b,angle,0,Math.PI*2)
    paint(p,fill,stroke,width)
  }
  function at(x,y,s,angle,fn,sy=s){
    c.save()
    c.translate(x,y); c.rotate(angle); c.scale(s,sy)
    fn()
    c.restore()
  }
  function grad(x,y,X,Y,...colors){
    const g=c.createLinearGradient(x,y,X,Y)
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
    return g
  }
  function box(x,y,w,h,color){c.fillStyle=color; c.fillRect(x,y,w,h)}
  function bg(color){box(0,0,640,320,color)}
  function glint(x,y,s,color){
    at(x,y,s/10,0,()=>path('M0 -14 Q1 -1 9 0 Q1 0 0 14 Q-1 1 -9 0 Q-1 -1 0 -14',color))
  }
  function rays(x,y,start,end,n,a,b,fill,angle=0){
    for(let i=0;i<n;i++){
      at(x,y,1,angle+i*2*Math.PI/n,()=>path('M'+start+' '+(-a)+' L'+end+' '+(-b)+' V'+b+' L'+start+' '+a+'Z',fill))
    }
  }
  function gull(x,y,s,angle,color){
    at(x,y,s/100,angle,()=>path('M-51 -16 Q-32 -20 -8 -6 L-5 -6 Q-1 -9 4 -6 L11 -7 Q34 -19 53 -13 Q33 -12 12 3 L2 6 L7 10 L-8 10 L-5 6 Q-30 -11 -51 -16',color))
  }
  return {c,r,path,line,dot,at,grad,box,bg,glint,rays,gull}
}
