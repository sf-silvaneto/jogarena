// Opening illustration. Draw once per viewport, before the WebGL station exists.
// All distances use logical pixels so the horizon survives a device rotation.
export function approach(c,width,height){
 const w=Math.round(width),h=Math.round(height);
 if(!w||!h)return;
 const k=Math.min(2,devicePixelRatio,1860/w,1320/h);
 const W=Math.floor(w*k),H=Math.floor(h*k);
 if(W===c.width&&H===c.height)return;
 c.width=W;c.height=H;
 const g=c.getContext('2d',{alpha:false,willReadFrequently:true});
 g.scale(W/w,H/h);
 let seed=100;
 const ran=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
 const mix=(a,b,t)=>a+(b-a)*t;
 const tall=Math.min(1,Math.max(0,(h/w-.57)/1.08)),U=Math.min(h,1.21*w);
 const water=h*mix(.645,.666,tall),sx=w*mix(.394,.461,tall),sy=water-.17*U;
 function rect(x,y,width,height,fill){
  g.fillStyle=fill;g.fillRect(x,y,width,height);
 }
 function path(color,...pts){
  g.beginPath();g.moveTo(pts[0],pts[1]);
  for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);
  g.closePath();g.fillStyle=color;g.fill();
 }
 function line(x,y,a,b,d,tint){
  g.strokeStyle=tint;g.lineWidth=d;g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.stroke();
 }
 function tone(x,y,X,Y,...colors){
  const t=g.createLinearGradient(x,y,X,Y);
  colors.forEach((c,i)=>t.addColorStop(i/(colors.length-1),c));
  return t;
 }
 function pool(x,y,r,...colors){
  const t=g.createRadialGradient(x,y,0,x,y,r);
  colors.forEach((c,i)=>t.addColorStop(i/(colors.length-1),c));
  rect(x-r,y-r,r+r,r+r,t);
 }
 function oval(x,y,a,b,col){
  g.beginPath();g.ellipse(x,y,a,b,0,0,6.284);g.fillStyle=col;g.fill();
 }
 rect(0,0,w,h,tone(0,0,0,water,'#4286bf','#7fbae1','#bcdcee','#ffe1b3','#ffb37b'));
 pool(sx,sy,.547*U,'#fffccd','#ffe29cec','#ffd3898c','#ffac5900');
 // Banks of peach cloud, with sunlit shoulders and a low shelf of fog.
 function cloud(x,y,length,alpha){
  g.globalAlpha=alpha;
  const shade=tone(0,y-length*.16,0,y,'#fffbe2','#fff2d0','#ffd8be','#eaa7a500');
  const parts=[[.12,.08],[.264,.114],[.402,.18],[.548,.139],[.7,.104],[.823,.084],[.912,.05]];
  const amp=.63+.44*ran();
  g.beginPath();
  for(const [u,s] of parts){
   const a=.94*s*length;
   g.moveTo(x+u*length+a,y);
   g.ellipse(x+u*length,y,a,.87*s*length*amp,0,0,6.284);
  }
  g.fillStyle=shade;g.fill();
  rect(x+length*.14,y+.004*length,length*.58,length*.003,'#ffecd691');
  g.globalAlpha=1;
 }
 cloud(-.059*w,.214*h,Math.min(.301*w,.61*h),.88);
 if(tall<.48)cloud(.081*w,.152*h,.118*w,.59);
 cloud(.811*w,(.152+.037*tall)*h,.162*w,.82);
 cloud(.728*w,.228*h,.103*w,.7);
 cloud(.827*w,.365*h,.249*w,.86);
 if(tall>.3)cloud(.24*w,.328*h,.207*w,.55);
 for(let i=0;i<25;i++)cloud((ran()-.076)*w,water-U*(.057+.139*ran()),(.041+ran()*.178)*U,.25+.46*ran());
 // The two sides of the bay sit at different depths in the evening mist.
 for(let j=0;j<3;j++){
  const colors=['#ea9f7799','#bf82679e','#876b66ac'];
  g.beginPath();g.moveTo(0,water);
  for(let i=0;i<=92;i++){
   const u=i/92;
   const shore=(1-u)**2+.48*Math.abs(u-.386);
   const v=shore*(.106-j*.021+.029*Math.sin(15*u+j)+.026*Math.cos(u*29-j*.51)+.014*ran());
   g.lineTo(w*u,water-(v+.012)*U);
  }
  g.lineTo(w,water);g.fillStyle=colors[j];g.fill();
 }
 function tower(x,y,b,d,kind,far){
  const side=far?'#af7f70':ran()>.44?'#63687b':'#766877';
  const warm=far?'#ffca90':'#ffdcab';
  const face=far?'#c38d72':'#978386';
  const r=x+b,t=y-d;
  const top=kind==='spire'?t+d*.458:t;
  rect(x,top,b,y-top,side);rect(x,top,b*.58,y-top,face);
  rect(x,top,b*.102,y-top,warm);
  if(kind==='spire'){
   path(side,x,top,x+b*.495,t,r,top+1);
   path(warm,x,top,x+.495*b,t,x+b*.31,top+.052*d);
   path(face,x+.25*b,top,x+b*.495,t,x+b*.62,top+1);
  }else if(kind==='round'){
   oval(x+b*.5,t,b*.5,b*.617,tone(x,t,r,t,warm,face,side));
   rect(x+b*.18,t,b*.15,d,'#ffd69296');
  }else if(!far){
   rect(x+b*.163,t-b*.12,b*.38,b*.14,face);
   if(ran()<.3)rect(x+b*.427,t-b*.426,1,b*.426,side);
  }
  const step=Math.max(1.86,U*.0062);
  for(let p=top+step*.61;p<y;p+=step){
    rect(x+.13*b,p,b*.79,.53,ran()>.39?'#38243d75':'#ffdfa963');
    if(ran()>.64)rect(x+b*ran()*.69,p,b*.183,1.1,'#ffdb9c');
  }
 }
 for(let i=0;i<72;i++){
   const x=(.424+ran()*.624)*w;
   tower(x,water,.012*U+ran()*.03*U,(.013+ran()*.133)*U,'',true);
 }
 tower(.755*w,water,.053*U,.22*U,'round',false);
 tower(.665*w,water,.046*U,.2*U,'spire',false);
 tower(.859*w,water,.049*U,.159*U,'',false);
 tower(.591*w,water,.037*U,.119*U,'',false);
 for(let i=0;i<39;i++)tower((.461+ran()*.577)*w,water,.014*U+ran()*.03*U,(.017+.068*ran())*U,'',false);
 rect(0,water-.206*U,w,.212*U,tone(0,water-.206*U,0,water,'#e3928100','#ffc88b71'));
 pool(sx,sy,.357*U,'#fff9ac','#ffcd77a9','#ffbb6100');
 oval(sx,sy,.042*U,.042*U,'#fffbd2');
 pool(sx,sy,.116*U,'#ffffdfa4','#fff8b463','#ffe09a00');
 // Reflected skyline and a tapering wedge of broken highlights.
 const base='#3e818c';
 rect(0,water,w,h-water,tone(0,water,0,h*.902,'#87a7ac','#63979c',base));
 // Keep one immutable strip of skyline for the reflections. Drawing a
 // canvas onto itself for every ripple can stall the first visible frame.
 const mirror=document.createElement('canvas');
 const band=Math.max(0,Math.floor((water*2-h*.891)*H/h)-1);
 mirror.width=W;mirror.height=Math.ceil(water*H/h)-band+6;
 mirror.getContext('2d',{alpha:false,willReadFrequently:true}).drawImage(c,0,-band);
 g.globalAlpha=.322;
 for(let y=water;y<h*.891;y+=2){
  const src=(water*2-y)*H/h;
  g.drawImage(mirror,0,src-band,W,Math.min(5,H-src),U*.012*(ran()-.5),y,w,2.2);
 }
 g.globalAlpha=1;
 rect(0,water,w,h-water,tone(0,water,0,h*.91,'#ffd89670','#37717f08','#1a585875'));
 rect(0,water,w,h-water,tone(sx-.41*U,0,sx+.41*U,0,'#ffa54a00','#ffc3745e','#ffd16bf5','#ffba6b67','#ffb85c00'));
 for(let i=0;i<1300;i++){
  const y=ran()*.246*h+water,x=ran()*w,q=(y-water)/h;
  const halo=Math.abs(x-sx)/U;
  const shine=halo<.021+ran()*(.046+q*.47);
  const color=shine?(ran()>.33?'#fffac8ea':'#fff0a494'):halo<.25?'#ffd49858':ran()>.5?'#fef0c754':'#1c5b7852';
  rect(x,y,(.003+.028*ran())*U,.22+ran()*(.765+q*4),color);
 }
 // Draw the two cables from common suspension points on the towers.
 const x1=.178*w,x2=w*(.588+.086*tall),span=x2-x1;
 const road=x=>water+U*(-.085+.041*(x-x1)/span);
 const rise=mix(.399,.302,tall);
 function suspension(x){
  const u=(x-x1)/span;
  if(u<0)return road(x)-U*(rise-.085)*Math.max(0,1+u*1.946)**1.52;
  if(u>1)return road(x)-U*.148*Math.max(0,1-(u-1)*1.672)**1.65;
  const fall=(1-u)*Math.sqrt(rise-.085)-u*Math.sqrt(.148);
  return road(x)-U*(fall*fall+.019*4*u*(1-u));
 }
 const half=x=>(.036-.016*(x-x1)/span)*U;
 const scale=x=>Math.max(.29,1-.436*(x-x1)/span);
 const cable='#ac4030',iron='#8e372d',sunny='#ff8e50';
 g.lineCap='round';
 for(const side of [-1,1]){
  const steps=115;
  for(let i=-68;i<183;i++){
   const x=x1+span*i/steps,b=x1+span*(i+1)/steps;
   const a=x+half(x)*side,d=b+half(b)*side;
   const t=suspension(x),s=suspension(b);
   if(i%4===0&&t<road(x))line(a,t,a,road(a)+2,Math.max(.52,U*.0027*scale(x)),side===1?'#9f4433':'#bf6946');
   line(a,t,d,s,U*.008*scale(x),side===1?cable:'#d96742');
   line(a,t-.003*U,d,s-.003*U,Math.max(.3,.0024*U*scale(x)),sunny);
  }
 }
 g.lineCap='butt';
 const toe=w*.98,bottom=x=>road(x)+.031*U*scale(x);
 path(iron,0,road(0),toe,road(toe),toe,bottom(toe),0,bottom(0));
 for(let i=0;i<92;i++){
  const a=w*i/92,b=w*(i+1)/92;
  const yt=road(a)+.009*U*scale(a),bt=bottom(b);
  line(a,yt,b,bt,.004*U*scale(a),'#db6843');
  line(b,yt,a,bt,.003*U*scale(a),'#af4a35');
 }
 for(const [dy,col,size] of [[.017,'#9c3a2b',.004],[.004,'#783836',.008],[0,'#f79053',.0034]]){
  line(0,road(0)+dy*U,toe,road(toe)+dy*U,size*U,col);
 }
 for(const x of [x2,x1]){
  const t=suspension(x),foot=water+.061*U*scale(x),d=half(x),v=road(x)-t;
  const flange=(X,Y,B,D)=>{
    rect(X,Y,B,D,tone(X,0,X+B,0,iron,cable,'#c64f35'));
    rect(X+B*.71,Y,B*.29,D,'#f57b42');rect(X+B*.92,Y,B*.08,D,'#ffad5f');
  };
  for(let i=0;i<4;i++){
    const y=t+(.023+i*.274)*v;
    rect(x-d,y,2*d,d*.387,iron);rect(x-d,y,d*2,d*.229,'#ce5536');
    rect(x-d,y,d*2,d*.032,sunny);
  }
  rect(x-d,road(x)+.755*d,d*2,1.22*d,iron);
  for(const side of [-1,1]){
    flange(x+side*d-d*.258,t-d*.361,d*.516,foot-t);
    rect(x+side*d-d*.258,t-d*.361,d*.516,d*.169,'#90392c');
    oval(x+side*d,t-d*.404,d*.078,d*.09,'#ffd997');
  }
  const footW=1.683*d;
  rect(x-footW,foot-1.026*d,2*footW,1.12*d,'#733a36');
  rect(x-footW,foot-.893*d,2.49*d,.61*d,'#ac4a32');
  rect(x-footW,foot-.17*d,2*footW,.272*d,'#e68e5f');
  for(let i=0;i<63;i++){
    const y=foot+.12*d+ran()*h*.13;
    const offset=d*(ran()-.5)*1.05;
    rect(x+offset-d*.99,y,d*1.64,.91,'#80373643');
    rect(x+offset+d*.76,y,d*.435,1.26,'#fd915a66');
  }
 }
 // Sea cliff, bluffs and a row of wind-shaped Monterey cypresses.
 const cliffX=.838*w,cliffW=w-cliffX;
 function hill(x){return water+.006*U-U*(.018*Math.sin(x*4.2)+.086*x+.007*Math.sin(12*x))}
 function cypress(x,y,s){
   const c=ran()>.5?'#314849':'#455144';
   line(x,y,x+.08*s,y-.96*s,.101*s,'#655344');
   line(x+.04*s,y-.32*s,x-.32*s,y-.86*s,.06*s,'#655344');
   for(let j=0;j<7;j++){
    const u=ran()-.5,X=x+u*s*.873,Y=y-s*(.885-.419*u*u+.134*ran());
    const a=s*(.108+.171*ran()),b=s*(.126+.054*ran());
    oval(X,Y,a,b,tone(X-a,Y-b,X+.014*s,Y+b,'#bf9050','#697044',c));
   }
 }
 for(let j=2;j<23;j++){
  const u=j/20,x=cliffX+cliffW*u;
  cypress(x,hill(u),U*(.012+.018*ran()+.025*u));
 }
 g.beginPath();g.moveTo(cliffX-.022*U,water+.025*U);
 for(let i=0;i<=30;i++){
  const u=i/30;g.lineTo(cliffX+cliffW*u,hill(u));
 }
 g.lineTo(w,water+.031*U);g.fillStyle=tone(cliffX,water-.068*U,cliffX,water+.036*U,'#847051','#78523f','#583b3a');g.fill();
 for(let i=0;i<20;i++){
  const u=i/19,x=cliffX+cliffW*u,y=hill(u)+U*(.004+.013*ran()),d=U*(.009+ran()*.018);
  path('#aa7352',x,y,x-.517*d,y+.2*d,x-.79*d,y+1.59*d,x+.121*d,y+.75*d);
  path('#805244',x,y,x+.65*d,y+.42*d,x+.17*d,y+1.56*d);
  path('#df9a5d',x,y,x-.58*d,y+.33*d,x-.95*d,y+1.26*d);
 }
 for(let i=0;i<26;i++){
  const x=w-(i/25)*(.168*w),y=water+U*(.018+.016*ran()),d=U*(.007+ran()*.018);
  oval(x,y-d*.22,d,d*.658,tone(x-d,y-d,x+d*.14,y,'#dea062','#8b5743','#563943'));
  rect(x-d*.9,y+d*.32,d*1.7,1.09,'#ffe5ad9a');
  for(let j=0;j<11;j++)rect(x-d*ran()*.9,y+d*.49+ran()*U*.059,d*.71,.73+ran(),'#5f3d3964');
 }
 for(const [x,y,s] of [[.732,.287,.028],[.765,.268,.020],[.803,.311,.016]]){
   const X=w*x,Y=h*(y+tall*.11),b=U*s;
   g.beginPath();g.moveTo(X-b,Y-b*.236);g.quadraticCurveTo(X-b*.225,Y-b*.38,X,Y+b*.15);
   g.quadraticCurveTo(X+b*.33,Y-b*.4,X+b,Y-b*.227);
   g.quadraticCurveTo(X+b*.24,Y-b*.129,X,Y+b*.34);
   g.quadraticCurveTo(X-b*.54,Y-b*.055,X-b,Y-b*.236);g.fillStyle='#354a58';g.fill();
 }
}
