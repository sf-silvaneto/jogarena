import * as T from 'three';
import {group,clamp,mix,smooth,ball} from '../kit.js';
import {patch,stroke,gauss} from './surfaces.js';

// The iris is evaluated in face coordinates. Its highlights and reflection
// travel more slowly than the pupil, like a convex, wet cornea.
function sclera(lupe){
 const aim={value:new T.Vector2()},r={value:lupe?.128:.137};
 const material=new T.ShaderMaterial({
  uniforms:{aim,r},
  vertexShader:`
   varying vec2 pt;varying vec2 st;
   void main(){
    st=uv;pt=position.xy;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec2 pt;varying vec2 st;
   uniform vec2 aim;
   uniform float r;
   float disk(float d,float x,float w){return 1.-smoothstep(x-w,x+w,d);}
   void main(){
    vec2 p=(pt-aim)/r;
    float d=length(p),theta=atan(p.y,p.x);
    float aa=clamp(.48*fwidth(d),.009,.22);
    float v=st.y;
    float edge=1.-pow(abs(2.*st.x-1.),2.4);
    float softShadow=1.-.54*pow(v,3.)-.13*pow(1.-v,8.);
    vec3 white=vec3(.814,.638,.394)*softShadow*mix(.441,1.,edge)+vec3(.038,.015,.001);
    white*=vec3(1.,.976,.95)*(.874+.126*edge);
    float spoke=sin(theta*37.+sin(theta*13.))*.05+sin(theta*56.+.87)*.04;
    vec3 iris=mix(vec3(.045,.011,.002),vec3(.39,.134,.019),clamp(.4-.7*p.y+spoke,0.,1.));
    iris=mix(iris,vec3(.025,.006,.002),smoothstep(.808,.969,d));
    iris=mix(iris,vec3(.009,.003,.002),disk(d,.696,aa));
    iris+=vec3(.074,.06,.066)*smoothstep(.18,.62,p.y)*(1.-smoothstep(.71,1.,d));
    vec3 c=mix(white,iris,disk(d,1.,aa));
    c=mix(c,vec3(1.,.982,.882),disk(length(p-vec2(-.312,.418)),.18,aa));
    c=mix(c,vec3(1.,.929,.75),disk(length(p-vec2(.225,.232)),.075,aa)*.87);
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`
 });
 return {material,aim:aim.value,r};
}

const PI=Math.PI,arc=x=>Math.pow(Math.max(0,1-x*x),.531),bow=t=>Math.max(0,Math.sin(PI*t));
function eye(parent,L,p,depth,side){
 const {material,aim,r}=sclera(L);
 const x0=side*(L?.392:.405),y0=.018,w=L?.218:.229;
 const globe=patch(parent,material,28,11);
 const line=stroke(parent,p.lash,25,6);
 const under=stroke(parent,p.crease,21,5);
 const lid=patch(parent,p.skin,22,4),fold=stroke(parent,p.crease,19,5);
 const brow=stroke(parent,p.brow,21,8);
 const lashes=L?[stroke(parent,p.lash,7,5),stroke(parent,p.lash,7,5)]:[];
 const key=[0,0,0,0,0,0,0];
 let initialized=false;
 return function act({blink=0,smile=.86,wide=0,wince=0,gazeX=0,gazeY=0,raise=0,tilt=0,concern=0}){
  const squeeze=clamp(wince*(side>0?1.08:.6));
  const opened=(1-blink)*(1-squeeze);
  const downward=clamp(-gazeY)*(1-wide*.886);
  const scale=1+wide*.04;
  const radius=(L?.118:.125)*(1-wide*.156);
  aim.set(x0+clamp(gazeX*.119-side*.016,-.126,.126),y0+.014+gazeY*.08+.01*smile);r.value=radius;
  const values=[opened,smile,wide,wince,raise,tilt,concern,downward];
  if(initialized&&!values.some((v,i)=>Math.abs(key[i]-v)>.003))return;
  for(let i=0;i<values.length;i++)key[i]=values[i];initialized=true;
  const width=w*scale;
  function at(t,v){
   const q=2*t-1,x=x0+q*width,b=arc(q)**.86,out=q*side;
   const top=(L?.209:.222)+.057*wide-.017*smile-.128*downward;
   const low=(L?.138:.141)+.057*wide-.036*smile+.033*downward;
   const base=y0+out*.01-.012*downward+(.006+.021*(1-opened))*b;
   const shut=base-.037*b+.079*smile*b;
   const y=mix(shut,base+b*mix(-low*(1+.1*out),top*(1-.035*out),v),opened);
   const sphere=Math.max(0,1-q*q-((y-y0)/.237)**2);
   const z=depth(x,y)+.011+.093*sphere;
   return [x,y,z];
  }
  globe.obj.visible=opened>.05;
  globe.set(at,false);
  lid.set((u,v)=>{
   const [x,y,z]=at(u,1),yy=y+(.113+.123*(1-opened)+.067*downward)*v*bow(u)**.69;
   return [x,yy,mix(z+.002,depth(x,yy)+.005,v)+.016*Math.sin(PI*v)*bow(u)];
  });
  line.set(t=>{
   const [x,y,z]=at(t,1);
   const weight=(L?.019:.012)*bow(t)**.36*(1+side*(t-.5)*.5);
   return [x,y,z+.004,weight,weight*.83];
  });
  under.set(t=>{
   const [x,y,z]=at(t,0);
   return [x,y-.002,z+.001,.0045*bow(t)**.48,.006];
  });
  fold.set(t=>{
   const [x,y,z]=at(t,1),yy=y+(.082+.104*(1-opened)+.044*downward)*bow(t)**.68;
   return [x,yy,mix(z,depth(x,yy),.82)+.011,.008*bow(t)**.69,.005];
  });
  for(const [i,lash] of lashes.entries()){
   const [x,y,z]=at(side>0?.921-i*.044:.079+i*.044,1);
   lash.set(t=>[x+side*t*(.082-i*.014),y+.013*t+.028*t*t,z+t*.012,.011*(1-t),.009*(1-t)]);
  }
  brow.set(t=>{
   const x=side*((L?.145:.141)+(L?.541:.568)*t);
   const y=.324-.039*downward+.065*raise+.057*tilt*side+(.088+.017*wide)*Math.sin(PI*.99*(t+.044))
    -.049*t+.075*wide+wince*(.057-.136*t)+concern*(.11-.16*t)
    +(L?.031:.016)*Math.cos(t*PI);
   const radius=(L?.053:.071)*smooth(t/.154)**.37*(1-Math.pow(t,2.618))**.817;
   return [x,y,depth(x,y)+.016,radius,radius*.689];
  });
 };
}

function mouth(parent,L,p,depth){
 p.tooth.vertexColors=true;
 const opening=patch(parent,p.inside,36,6),teeth=patch(parent,p.tooth,36,5),tongue=patch(parent,p.tongue,22,4);
 const mouthShadow=stroke(parent,p.darkLip,26,5);
 const lower=stroke(parent,p.lip,36,7),upper=stroke(parent,p.topLip,36,7);
 const corners=[stroke(parent,p.darkLip,9,5),stroke(parent,p.darkLip,9,5)];
 const key=[];
 return function act({smile=.86,open=0,round=0,wince=0,tilt=0}){
  const values=[smile,open,round,wince,tilt];
  if(key.length&&!values.some((v,i)=>Math.abs(key[i]-v)>.002))return;
  for(let i=0;i<values.length;i++)key[i]=values[i];
  const w=mix(.301+.152*smile+.058*wince,.169,round);
  const h=.007+open*(L?.201:.282)+.133*wince;
  const mid=-.601-.024*round+.008*smile;
  function at(t,v,offset=.013){
   const q=2*t-1,x=q*w,dy=arc(q);
   const center=mid+(.128*smile-.076*wince)*q*q+.026*q*tilt;
   const height=h*dy;
   const y=center+height*(v-.574);
   return [x,y,depth(x,y)+offset];
  }
  opening.set((u,v)=>at(u,v));
  teeth.obj.visible=(open>.121&&round<.925)||wince>.16;
  if(teeth.obj.visible)teeth.set((u,v)=>{
   const t=.073+u*.854;
   const k=(.604+.265*wince-.088*open)*bow(u)**.27*(1-.88*round);
   const tooth=.113*bow(u)*Math.pow(Math.abs(Math.sin(u*7*Math.PI)),7);
   const [x,y,z]=at(t,1-k*(1-v)*(1-tooth),.018);
   const cream=.415+.604*bow(u)**.493-.22*smooth((v-.68)/.33)-tooth*.384;
   return [x,y,z+.004*bow(u),cream,cream*.964,cream*.927];
  });
  mouthShadow.obj.visible=wince>.2;
  if(mouthShadow.obj.visible)mouthShadow.set(t=>{
   const [x,y,z]=at(.074+t*.852,.539,.022);
   return [x,y,z,.0048*bow(t)**.36*wince,.0043*wince];
  });
  tongue.obj.visible=open>.42;
  if(tongue.obj.visible)tongue.set((u,v)=>at(.192+.616*u,.29*bow(u)**.61*v,.018));
  lower.set(t=>{
   const [x,y,z]=at(t,0);
   const k=(L?.024:.016)*bow(t)**1.26+.015*round*bow(t)**.42;
   return [x,y-k*.83,z-.007,k,k];
  });
  upper.set(t=>{
   const [x,y,z]=at(t,1);
   const k=(L?.013:.009)*bow(t)**.7+.012*round*bow(t)**.42;
   return [x,y+k*.62,z-.011,k,k*.82];
  });
  for(const [i,side] of [-1,1].entries()){
   const [x,y]=at(i,.5);
   corners[i].set(t=>{
    const a=x+side*(.018*t-.024*t*t),b=y+.052*t-.015;
    return [a,b,depth(a,b)+.003,.008*bow(t)**.73*smile,.006*smile];
   });
  }
 };
}

export function expression(parent,L,p,depth){
 const parts=[eye(parent,L,p,depth,-1),eye(parent,L,p,depth,1),mouth(parent,L,p,depth)];
 return (pose={})=>parts.forEach(act=>act(pose));
}
