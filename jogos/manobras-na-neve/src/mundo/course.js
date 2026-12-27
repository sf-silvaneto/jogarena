// The line geometry describes a scout's route through the terrain.
// Nothing in the skier's equations reads the selected line.
function route(id,name,zh,colour,points) {
  const features=points.map(([name,zh,kind,x,d,width,drop=0],i)=>({
    id:id+'-'+i,route:id,index:i,name,zh,kind,x,d,width,drop
  }));
  return lineThrough(id,name,zh,colour,features);
}
export function lineThrough(id,name,zh,colour,features){
  const knots=[{x:0,d:0},...features,{x:0,d:1078},{x:0,d:1100}];
  // Limit curves round landing zones. Wide open turns between consecutive crests.
  for (let i=0;i<knots.length;i++){
    const k=knots[i],l=knots[i-1],r=knots[i+1];
    const a=l?(k.x-l.x)/(k.d-l.d):0;
    const b=r?(r.x-k.x)/(r.d-k.d):0;
    k.slope=i===0?b*.75:!r||a*b<=0?0:2*a*b/(a+b);
  }
  return {id,name,zh,colour,features,knots};
}

export const lines=[
  route(0,'First Light','初曙','#94f3b0',[
    ['Silk Edge','絲綢稜','lip',3,87,50,1.4],
    ['Hush Basin','靜雪盆地','bowl',-33,208,90],
    ['Down Feather','羽絨岩','pillow',-16,340,44,2.4],
    ['Sun Dial','日晷','spine',44,490,49],
    ['Mica Step','雲母階','cliff',18,635,43,3.8],
    ['Wind Harp','風弦','lip',-39,805,55,1.8],
    ['Long Meadow','長雪原','bowl',-23,956,107]
  ]),
  route(1,'Split Needle','裂針峰','#62d6ff',[
    ['Flint Notch','燧石隘口','chute',-48,102,30],
    ['The Spindle','紡錘溝','couloir',-106,220,27],
    ['Crowstep','鴉階','cliff',-147,330,30,6],
    ['Sickle Ridge','鐮刀脊','spine',-140,440,24],
    ['Needle Eye','針眼','couloir',-193,553,20],
    ['Black Veil','黑紗','lip',-199,655,31,2.5],
    ['The Octave','八度崖','cliff',-156,764,34,8],
    ['Last Narrows','末隘','chute',-84,900,33]
  ]),
  route(2,'Crow Flight','飛鴉','#ff784e',[
    ['Kestrel','紅隼','lip',55,108,36,2.8],
    ['First Flight','初飛崖','cliff',114,223,36,9],
    ['Razorback','刀背脊','spine',129,346,30],
    ['The Belfry','鐘塔','cliff',176,456,42,14],
    ['Stone Choir','石群','pillow',206,583,39,5],
    ['High Court','天庭','cliff',177,694,50,18],
    ['Lockjaw','虎鉗','cliff',117,816,41,10],
    ['Falling Star','墜星','lip',61,931,33,1.7]
  ])
];
export const features=lines.flatMap(l=>l.features);
export function lineX(line,d) {
  if (typeof line==='number') line=lines[line];
  const k=line.knots;
  if(d<=0||d>=k[k.length-1].d) return 0;
  let i=1;
  while(k[i].d<d)i++;
  const a=k[i-1], b=k[i], h=b.d-a.d,u=(d-a.d)/h;
  return a.x+(b.x-a.x)*u*u*(3-2*u)+u*(1-u)*h*(a.slope*(1-u)-b.slope*u);
}
export function lineHeading(line,d){
  return Math.atan((lineX(line,d+1)-lineX(line,d-1))*.5);
}
