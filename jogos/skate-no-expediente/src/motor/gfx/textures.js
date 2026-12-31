// Every surface in the game is baked on the GPU at start-up from a few lines of GLSL.
// surf(uv) returns albedo (linear), height, roughness, occlusion; the baker derives normals.
import * as THREE from 'three';

const LIB = /* glsl */`
precision highp float; precision highp int;
in vec2 vUv; out vec4 o; uniform vec2 px; uniform int mode; uniform float bump;
#define TAU 6.28318530718
uint uh(uint x){ x^=x>>16; x*=0x7feb352dU; x^=x>>15; x*=0x846ca68bU; x^=x>>16; return x; }
float h21(vec2 p){ ivec2 i=ivec2(floor(p)); return float(uh(uint(i.x)*73856093U ^ uh(uint(i.y)*19349663U)))/4294967295.0; }
vec2 h22(vec2 p){ return vec2(h21(p), h21(p+vec2(91.0,37.0))); }
vec3 h23(vec2 p){ return vec3(h22(p), h21(p+vec2(17.0,151.0))); }
vec2 md(vec2 p, vec2 s){ return p - s*floor(p/s); }
float vn(vec2 p, vec2 per){ vec2 i=floor(p), f=p-i; f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h21(md(i,per)),h21(md(i+vec2(1,0),per)),f.x),mix(h21(md(i+vec2(0,1),per)),h21(md(i+vec2(1,1),per)),f.x),f.y); }
float fbm(vec2 uv, vec2 per, int oct){ float a=.5,s=0.,n=0.; for(int i=0;i<oct;i++){ s+=a*vn(uv*per+float(i)*13.0,per); n+=a; per*=2.; a*=.5; } return s/n; }
float fb(vec2 uv, float per, int oct){ return fbm(uv, vec2(per), oct); }
// voronoi: x=F1, y=F2-F1, zw=cell id
vec4 vor(vec2 uv, vec2 per){ vec2 p=uv*per, i=floor(p), f=p-i; float a=9.,b=9.; vec2 id=vec2(0); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y), c=md(i+g,per), r=g+h22(c)-f; float d=dot(r,r); if(d<a){b=a;a=d;id=c;} else if(d<b) b=d; } return vec4(sqrt(a),sqrt(b)-sqrt(a),id); }
float cracks(vec2 uv, float per, float w){ vec2 q=uv+(vec2(fb(uv,8.,4),fb(uv+.37,8.,4))-.5)*.09; vec4 v=vor(q,vec2(per)); return smoothstep(w,0.,v.y); }
`;

const S = {
  terrazzo: { bump: 0.12, src: `void chips(inout vec3 c,inout float k,vec2 u,float per,float dens,float w,float sd){
      vec4 v=vor(u+(vec2(fb(u+sd,per*.5,2),fb(u+sd+.4,per*.5,2))-.5)*(.5/per),vec2(per)); float r=h21(v.zw+sd*31.), e=smoothstep(w,w+.05,v.y)*step(r,dens); float t=h21(v.zw+sd*17.+4.), g=.85+.3*fb(u+sd,per*4.,3);
      vec3 a=t<.24?vec3(.80,.77,.71):t<.42?vec3(.34,.335,.32):t<.56?vec3(.48,.265,.165):t<.70?vec3(.60,.46,.27):t<.83?vec3(.27,.335,.275):t<.93?vec3(.62,.57,.52):vec3(.055,.055,.06); c=mix(c,a*g,e); k=max(k,e); }
    void surf(vec2 u,out vec3 c,out float h,out float r,out float ao){ float big=fb(u,3.,4), fine=fb(u,200.,3); c=vec3(.665,.635,.585)*(.93+.10*big+.05*(fine-.5)); float k=0.; chips(c,k,u,96.,.5,.24,1.); chips(c,k,u,44.,.42,.20,2.); chips(c,k,u,21.,.30,.16,3.);
      float sm=smoothstep(.45,.8,fb(u+.3,5.,6)); h=.0015*fine-.0012*k; r=.15+.10*sm+.05*(1.-k)*fine; ao=1.; }` },
  zellige: { bump: 0.55, src: `void surf(vec2 u,out vec3 c,out float h,out float r,out float ao){
    float N=6.; vec2 p=u*N, id=md(floor(p),vec2(N)), f=fract(p); vec3 q=h23(id+3.), q2=h23(id+77.); vec2 e=min(f,1.-f); float wob=(fb(u,60.,3)-.5)*.022; float d=min(e.x,e.y)+wob, g=smoothstep(.030,.014,d); float chip=smoothstep(.62,.78,fb(u+q.xy,34.,4))*smoothstep(.09,.02,d);
    float cl=fb(u+q.xy,9.,5), fine=fb(u,140.,3); vec3 a=mix(vec3(.016,.082,.070),vec3(.060,.215,.170),smoothstep(.15,.95,q.x*.75+cl*.45)); a=mix(a,vec3(.10,.27,.215),.55*smoothstep(.78,.98,q.y)); a=mix(a,vec3(.010,.050,.050),.6*step(.86,q.z)); a*=.82+.42*cl; a=mix(a,a*1.7+.02,smoothstep(.13,.03,d)*.5); a=mix(a,vec3(.33,.235,.165),chip);
    c=mix(a,vec3(.42,.40,.36)*(.8+.3*fine),g); vec2 tl=(q2.xy-.5)*2.; h=(1.-g)*(.05+dot(f-.5,tl)*.055+.05*(fb(u+q2.xy,11.,3)-.5)+.004*fine)-chip*.012; r=mix(.10+.12*smoothstep(.5,.8,fb(u+.7,16.,4))+.5*chip,.9,g); ao=1.-.45*g; }` },
  hex: { bump: 0.5, src: `void surf(vec2 u,out vec3 c,out float h,out float r,out float ao){
    vec2 P=vec2(8.,14.); vec2 p=u*P; vec2 a0=vec2(floor(p.x)+.5,2.*floor(p.y*.5)+1.), b0=vec2(floor(p.x+.5),2.*floor(p.y*.5+.5)); vec2 s=vec2(1.,.57735*1.0); vec2 da=(p-a0)*vec2(1.,.57735*1.5), db=(p-b0)*vec2(1.,.57735*1.5); bool A=dot(da,da)<dot(db,db); vec2 d=A?da:db, id=A?a0:b0; id=md(id,P); vec2 q=abs(d); float hx=max(q.x,q.x*.5+q.y*.8660254); float e=.5-hx; vec3 rn=h23(id*3.+2.); float g=smoothstep(.045,.022,e+(fb(u,70.,3)-.5)*.02);
    float fl=0.; vec2 k=md(id,vec2(4.,7.)); if(abs(k.x-2.)<.1&&abs(k.y-4.)<.1) fl=1.; float cl=fb(u,5.,5), fine=fb(u,160.,3); vec3 a=mix(vec3(.60,.585,.55),vec3(.70,.685,.65),rn.x)*(.88+.2*cl); a=mix(a,vec3(.045,.05,.052)*(.8+.5*rn.y),fl); c=mix(a,vec3(.30,.285,.26)*(.8+.4*fine),g); h=(1.-g)*(.03+dot(d,rn.yz-.5)*.02)-.0; r=mix(.30+.12*cl,.9,g); ao=1.-.45*g; }` },
  plaster: { bump: 0.35, src: `void surf(vec2 u,out vec3 c,out float h,out float r,out float ao){ float big=fb(u,2.,5), mid=fb(u+.3,14.,5), fine=fb(u,120.,4); c=vec3(.60,.545,.47)*(.94+.08*big+.04*mid); h=.03*mid+.006*fine; r=.86; ao=1.; }` },
  porcelain: { bump: 0.05, src: `void surf(vec2 u,out vec3 c,out float h,out float r,out float ao){ float big=fb(u,2.,4), mid=fb(u+.2,7.,5), w=smoothstep(.55,.85,fbm(u+vec2(mid*.03,0.),vec2(26.,3.),5)); c=vec3(.80,.79,.765)*(.975+.04*big)*(1.-.035*w); h=.02*mid; r=.085+.10*w+.05*smoothstep(.5,.8,mid); ao=1.; }` },
  terry: { bump: 1.5, src: `void surf(vec2 u,out vec3 c,out float h,out float r,out float ao){ vec2 q=u+(vec2(fb(u,14.,3),fb(u+.5,14.,3))-.5)*.02; vec4 v=vor(q,vec2(64.)), w=vor(q+.37,vec2(130.)); float l=1.-smoothstep(.0,.62,v.x), s=1.-smoothstep(.0,.7,w.x), big=fb(u,5.,4); float t=l*.75+s*.35; c=vec3(.52+.42*t)*(.85+.25*big)*(.9+.2*h21(v.zw)); h=t*.055+big*.03; r=.97; ao=.45+.55*t; }` },
  oak: { bump: 0.35, src: `void surf(vec2 u,out vec3 c,out float h,out float r,out float ao){
    float warp=(fbm(u,vec2(3.,2.),4)-.5)*.16; float x=u.x+warp*.35; float ring=fbm(vec2(x,u.y),vec2(22.,1.),4), gr=fbm(vec2(x,u.y),vec2(110.,3.),4), pore=fbm(u,vec2(260.,12.),3); float cat=abs(fract(x*7.+ring*1.6)-.5)*2.; vec3 a=mix(vec3(.40,.245,.13),vec3(.60,.41,.245),smoothstep(.2,.8,ring*.55+cat*.3+gr*.3)); a*=.84+.3*gr; float po=smoothstep(.62,.72,pore); a*=1.-.38*po; c=a; h=gr*.008-po*.012; r=.36+.16*gr+.18*po; ao=1.-.3*po; }` },
  walnut: { bump: 0.35, src: `void surf(vec2 u,out vec3 c,out float h,out float r,out float ao){
    float warp=(fbm(u,vec2(3.,2.),4)-.5)*.2; float x=u.x+warp*.35; float ring=fbm(vec2(x,u.y),vec2(18.,1.),4), gr=fbm(vec2(x,u.y),vec2(120.,3.),4), pore=fbm(u,vec2(280.,14.),3); vec3 a=mix(vec3(.085,.043,.024),vec3(.23,.128,.070),smoothstep(.2,.8,ring*.7+gr*.4)); a*=.8+.4*gr; float po=smoothstep(.6,.72,pore); a*=1.-.4*po; c=a; h=gr*.008-po*.010; r=.34+.14*gr+.18*po; ao=1.-.3*po; }` },
  poplin: { bump: 0.6, src: `void surf(vec2 u,out vec3 c,out float h,out float r,out float ao){ vec2 q=u+(vec2(fb(u,18.,3),fb(u+.5,18.,3))-.5)*.004; vec2 p=q*240.; float wx=abs(sin(p.x*3.14159)), wy=abs(sin(p.y*3.14159)), chk=mod(floor(p.x)+floor(p.y),2.), weave=mix(wx,wy,chk); float slub=fbm(u,vec2(240.,8.),2), wr=1.-abs(2.*fb(u+.2,6.,5)-1.), wr2=1.-abs(2.*fb(u+vec2(.6),11.,4)-1.); float st=smoothstep(.40,.46,abs(fract(u.x*30.)-.5));
      c=mix(vec3(.47,.565,.68),vec3(.24,.35,.52),st*.6)*(.86+.14*weave)*(.95+.1*slub); h=weave*.0012+wr*.040+wr2*.018; r=.82; ao=.86+.14*weave; }` },
  wool: { bump: 0.9, src: `void surf(vec2 u,out vec3 c,out float h,out float r,out float ao){ vec2 p=u*150.; float tw=abs(sin((p.x+p.y)*3.14159*.5)), wx=abs(sin(p.x*3.14159)), wy=abs(sin(p.y*3.14159)); float weave=tw*.6+wx*wy*.4, fz=fb(u,220.,3), slub=fbm(u,vec2(150.,8.),3), wr=1.-abs(2.*fb(u+.1,5.,5)-1.); c=mix(vec3(.040,.044,.054),vec3(.105,.112,.130),weave*.6+slub*.5)*(.85+.3*fz); h=weave*.004+fz*.002+wr*.05; r=.92; ao=.7+.3*weave; }` },
  leather: { bump: 0.7, src: `void surf(vec2 u,out vec3 c,out float h,out float r,out float ao){ vec4 v=vor(u+(vec2(fb(u,30.,2),fb(u+.4,30.,2))-.5)*.02,vec2(70.)); float cr=smoothstep(.14,.0,v.y), mid=fb(u,9.,5), fine=fb(u,160.,3); c=vec3(.92)*(.82+.3*mid)*(1.-.35*cr); h=-.012*cr+.006*fine+.02*mid; r=.42+.2*cr+.15*(mid-.5); ao=1.-.4*cr; }` },
  skin: { bump: 0.6, src: `void surf(vec2 u,out vec3 c,out float h,out float r,out float ao){ vec4 v=vor(u,vec2(120.)); float pore=smoothstep(.20,.03,v.x), mid=fb(u,14.,5), big=fb(u,3.,5), fine=fb(u,200.,3), ln=smoothstep(.10,.0,v.y); c=mix(vec3(.62,.385,.275),vec3(.70,.475,.355),mid); c=mix(c,vec3(.64,.325,.235),.35*smoothstep(.5,.8,big)); c*=1.-.16*pore; h=-.008*pore-.004*ln+.004*fine; r=.50+.12*(mid-.5)+.10*pore; ao=1.-.25*pore; }` },
  steel: { bump: 0.35, src: `void surf(vec2 u,out vec3 c,out float h,out float r,out float ao){
    float mid=fb(u,10.,6), fine=fb(u,170.,3), scr=fbm(u,vec2(220.,3.),4), rust=smoothstep(.66,.76,fb(u+.4,9.,6)); c=mix(vec3(.50,.49,.47)*(.75+.4*scr),vec3(.20,.085,.035)*(.6+.8*fine),rust); h=fine*.008+scr*.005+rust*.012; r=mix(.26+.2*(scr-.5)+.2*mid,.85,rust); ao=1.-rust; }` }, // ao channel reused: metalness
  // the office
  ash: { bump: 0.22, src: `void surf(vec2 u,out vec3 c,out float h,out float r,out float ao){
    float N=3.; float pl=floor(u.x*N), e=min(fract(u.x*N),1.-fract(u.x*N)); vec2 v=vec2(u.x,u.y+h21(vec2(pl,3.))); float warp=(fbm(v,vec2(3.,2.),4)-.5)*.3; float x=v.x+warp*.12; float cat=abs(fract(x*9.+fbm(v,vec2(6.,1.),3)*2.2+h21(vec2(pl,9.)))-.5)*2., gr=fbm(vec2(x,v.y),vec2(150.,3.),4), pore=fbm(v,vec2(300.,10.),3), big=fb(u,3.,4);
    vec3 a=mix(vec3(.55,.42,.29),vec3(.66,.535,.39),smoothstep(.1,.85,cat*.55+gr*.5)); a*=(.92+.12*h21(vec2(pl,5.)))*(.92+.14*big); float po=smoothstep(.60,.72,pore)*smoothstep(.9,.2,cat); a*=1.-.15*po; float seam=smoothstep(.004,.001,e/N*3.); a*=1.-.35*seam;
    float cup=0.; { vec2 d=u-vec2(.63,.34); float q=length(d); cup=smoothstep(.006,.001,abs(q-.105)+.004*fb(u,20.,3))*smoothstep(.25,.6,fb(u+.2,5.,3)); } a*=1.-.30*cup; c=a; h=gr*.004-po*.006-seam*.02; r=.24+.14*gr+.16*po+.10*smoothstep(.5,.8,fb(u+.4,7.,5)); ao=1.-.2*po; }` },
  carpet: { bump: 1.2, src: `void surf(vec2 u,out vec3 c,out float h,out float r,out float ao){ vec2 T=vec2(2.); vec2 id=md(floor(u*T),T), f=fract(u*T); bool sw=mod(id.x+id.y,2.)>.5; vec2 q=sw?u.yx:u; vec2 p=q*vec2(96.,48.); p.y+=.5*mod(floor(p.x),2.); vec2 g=fract(p)-.5; vec2 ci=floor(p); float l=1.-smoothstep(.1,.62,length(g*vec2(1.,.8))); float rn=h21(md(ci,vec2(96.,48.))+7.), fz=fb(u,180.,3); vec3 a=mix(vec3(.105,.125,.150),vec3(.165,.190,.215),rn); a=mix(a,vec3(.42,.27,.08),step(.965,rn)); a*=sw?1.:.86; float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y)); c=a*(.45+.7*l)*(.85+.3*fz)*mix(.6,1.,smoothstep(.0,.012,e)); h=l*.04+.01*fz; r=.97; ao=.45+.55*l; }` },
  tweed: { bump: 1.1, src: `void surf(vec2 u,out vec3 c,out float h,out float r,out float ao){ vec2 q=u+(vec2(fb(u,10.,3),fb(u+.5,10.,3))-.5)*.006, p=q*54.; float chk=mod(floor(p.x)+floor(p.y),2.), wx=sin(fract(p.x)*3.14159), wy=sin(fract(p.y)*3.14159); float b=mix(wx*(.55+.45*wy),wy*(.55+.45*wx),chk), fz=fb(u,200.,3), n=h21(md(floor(p),vec2(54.))); c=vec3(.62+.30*n)*(.35+.75*b)*(.85+.3*fz); c=mix(c,vec3(.95,.75,.6)*b,.28*step(.88,n)); h=b*.05+fz*.012+.03*fb(u,3.,3); r=.95; ao=.4+.6*b; }` },
  cork: { bump: 0.9, src: `void surf(vec2 u,out vec3 c,out float h,out float r,out float ao){ vec4 v=vor(u+(vec2(fb(u,20.,3),fb(u+.4,20.,3))-.5)*.03,vec2(38.)), w=vor(u+.3,vec2(90.)); float n=h21(v.zw+4.), m=h21(w.zw+9.), e=smoothstep(.0,.14,v.y); c=mix(vec3(.36,.215,.115),vec3(.60,.42,.255),n*.7+m*.3)*(.72+.28*e); c=mix(c,vec3(.13,.07,.04),step(.93,m)*.8); h=.02*n*e-.02*step(.93,m); r=.9; ao=.7+.3*e; }` },
  // the kitchen
  marble: { bump: 0.05, src: `void surf(vec2 u,out vec3 c,out float h,out float r,out float ao){ vec2 w=vec2(fb(u,3.,5),fb(u+.43,3.,5))-.5; float a=abs(fbm(u+w*.35,vec2(4.,3.),5)-.5), b=abs(fbm(u+w*.5+.3,vec2(7.,9.),5)-.5), g=fb(u+w*.2,5.,5); float v=smoothstep(.055,.0,a)*smoothstep(.35,.62,fb(u+.7,3.,3)), f=smoothstep(.018,.0,b)*.6; float fine=fb(u,170.,3); c=vec3(.80,.785,.755)*(.93+.10*g); c=mix(c,vec3(.36,.355,.36),v*.70); c=mix(c,vec3(.52,.43,.30),f*.55); c*=.985+.03*fine; h=.0008*fine; r=.09+.08*smoothstep(.45,.8,fb(u+.3,5.,6))+.04*fine; ao=1.; }` },
  metro: { bump: 0.5, src: `void surf(vec2 u,out vec3 c,out float h,out float r,out float ao){ vec2 P=vec2(3.,6.), p=u*P; p.x+=.5*mod(floor(p.y),2.); vec2 id=md(floor(p),P), f=fract(p); vec3 q=h23(id+5.); vec2 e=min(f,1.-f)*vec2(2.,1.); float wob=(fb(u,50.,3)-.5)*.02, d=min(e.x,e.y)+wob, g=smoothstep(.040,.022,d); float cl=fb(u+q.xy,7.,4), fine=fb(u,140.,3); vec3 a=mix(vec3(.78,.77,.71),vec3(.86,.85,.80),q.x)*(.93+.10*cl); float bev=smoothstep(.13,.04,d); c=mix(a,vec3(.50,.47,.42)*(.8+.3*fine),g); h=(1.-g)*(.05-bev*.02+dot(f-.5,q.yz-.5)*.03+.02*(cl-.5)); r=mix(.08+.07*cl,.9,g); ao=1.-.45*g; }` },
  lino: { bump: 0.12, src: `void surf(vec2 u,out vec3 c,out float h,out float r,out float ao){ vec2 p=u*2., id=md(floor(p),vec2(2.)), f=fract(p), e=min(f,1.-f); float s=mod(id.x+id.y,2.), m=fbm(u+(vec2(fb(u,6.,4))-.5)*.05,vec2(30.,8.),5), k=fbm(u+.3,vec2(9.,34.),5), fine=fb(u,160.,3); vec3 a=s>.5?mix(vec3(.62,.585,.49),vec3(.74,.70,.60),mix(m,k,.4)):mix(vec3(.30,.085,.050),vec3(.46,.150,.085),mix(m,k,.4)); float g=smoothstep(.006,.003,min(e.x,e.y)); c=a*(.93+.12*fine)*(1.-.45*g); h=-.02*g+.002*fine; r=.30+.18*fb(u+.5,6.,5); ao=1.-.3*g; }` },
  gingham: { bump: 0.7, src: `void surf(vec2 u,out vec3 c,out float h,out float r,out float ao){ vec2 q=u+(vec2(fb(u,16.,3),fb(u+.5,16.,3))-.5)*.004, p=q*256., k=step(.5,fract(q*4.)); float wx=abs(sin(p.x*3.14159)), wy=abs(sin(p.y*3.14159)), chk=mod(floor(p.x)+floor(p.y),2.), w=mix(wx,wy,chk); float tw=mix(k.x,k.y,chk), t=mix((k.x+k.y)*.5,tw,.35); float wr=1.-abs(2.*fb(u+.2,3.,5)-1.), sl=fbm(u,vec2(256.,10.),2); c=mix(vec3(.84,.81,.74),vec3(.62,.075,.055),t)*(.80+.2*w)*(.94+.12*sl); h=w*.0016+wr*.020; r=.86; ao=.84+.16*w; }` },
  inox: { bump: 0.25, src: `void surf(vec2 u,out vec3 c,out float h,out float r,out float ao){ float br=fbm(u,vec2(3.,260.),3), sc=smoothstep(.70,.74,fbm(u+(vec2(fb(u,4.,3))-.5)*.2,vec2(12.,150.),4)), mid=fb(u,6.,5); c=vec3(.66,.665,.67)*(.88+.16*br); h=br*.004-sc*.006; r=.20+.13*(br-.5)+.16*mid+.10*sc; ao=1.; }` },
  cheese: { bump: 0.5, src: `void surf(vec2 u,out vec3 c,out float h,out float r,out float ao){ float big=fb(u,3.,4), mid=fb(u+.2,16.,4), fine=fb(u,120.,3); vec4 v=vor(u,vec2(7.)); float ho=smoothstep(.20,.13,v.x)*step(.62,h21(v.zw+3.)), sm=vor(u+.4,vec2(30.)).x; float hh=smoothstep(.16,.10,sm)*.5; c=mix(vec3(.86,.60,.20),vec3(.93,.72,.32),big)*(.94+.1*mid); c=mix(c,vec3(.60,.34,.07),ho*.7+hh*.35); h=-.10*ho-.02*hh+.006*mid+.002*fine; r=.44+.12*mid; ao=1.-.45*ho; }` },
  crust: { bump: 1.0, src: `void surf(vec2 u,out vec3 c,out float h,out float r,out float ao){ float big=fb(u,4.,5), mid=fb(u+.3,18.,5), fine=fb(u,140.,3); float cr=cracks(u,9.,.05)*.6; vec3 a=mix(vec3(.62,.345,.13),vec3(.34,.13,.035),smoothstep(.35,.7,big*.6+mid*.4)); a=mix(a,vec3(.82,.68,.50),smoothstep(.60,.75,fb(u+.6,9.,5))*.55); c=a*(.85+.3*fine)*(1.-.4*cr); h=.03*mid+.008*fine-.03*cr; r=.62+.2*mid; ao=1.-.35*cr; }` },
  grip: { bump: 1.6, src: `void surf(vec2 u,out vec3 c,out float h,out float r,out float ao){
    vec4 v=vor(u,vec2(230.)); float g=1.-v.x; float wear=smoothstep(.45,.8,fb(u,5.,6)); c=vec3(.018)*(.4+g)+wear*.022; c+=step(.985,h21(v.zw))*.25; h=g*.03; r=.88-.35*step(.97,h21(v.zw)); ao=1.; }` },
};

let quad, cam, scene;
export async function bakeTextures(renderer, size = 2048, only) {
  quad ??= new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); cam ??= new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); scene ??= new THREE.Scene().add(quad); quad.frustumCulled = false;
  const small = { carpet: 1024, tweed: 1024, cork: 1024, gingham: 1024, inox: 1024, cheese: 1024, crust: 1024, grip: 1024, skin: 1024, steel: 1024, leather: 1024, porcelain: 1024, plaster: 1024, wool: 1024, poplin: 2048, terry: 1024 }, out = {}, prev = renderer.getRenderTarget(), auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
  const lista = [];
  for (const [name, d] of Object.entries(S)) {
    if (only && !only.includes(name)) continue;
    const n = Math.min(size, small[name] || size);
    const mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: { px: { value: new THREE.Vector2(1 / n, 1 / n) }, mode: { value: 0 }, bump: { value: d.bump } },
      vertexShader: 'in vec3 position; in vec2 uv; out vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: LIB + d.src + `
      void main(){ vec3 c; float h,r,ao; surf(vUv,c,h,r,ao);
        if(mode==0){ o=vec4(max(c,0.),1.); return; }
        if(mode==1){ vec3 cc; float hx,hy,a,b; surf(vUv+vec2(px.x,0.),cc,hx,a,b); surf(vUv+vec2(0.,px.y),cc,hy,a,b); vec3 N=normalize(vec3((h-hx)*bump/px.x*.05,(h-hy)*bump/px.y*.05,1.)); o=vec4(N*.5+.5,1.); return; }
        o=vec4(clamp(ao,0.,1.),clamp(r,.03,1.),clamp(ao,0.,1.),1.); }` });
    lista.push({ name, n, mat });
  }
  { const juntos = new THREE.Scene(); for (const { mat } of lista) juntos.add(new THREE.Mesh(quad.geometry, mat)); const alvo = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }); renderer.setRenderTarget(alvo); const pronto = renderer.compileAsync(juntos, cam); renderer.setRenderTarget(prev); await pronto; alvo.dispose(); }
  for (const { name, n, mat } of lista) {
    quad.material = mat; const t = {};
    for (const [i, key] of ['map', 'normalMap', 'ormMap'].entries()) {
      const rt = new THREE.WebGLRenderTarget(n, n, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 16, colorSpace: i === 0 ? THREE.SRGBColorSpace : THREE.NoColorSpace });
      mat.uniforms.mode.value = i; renderer.setRenderTarget(rt); renderer.render(scene, cam); t[key] = rt.texture; (t.free ??= []).push(() => rt.dispose());
    }
    mat.dispose(); out[name] = t;
  }
  renderer.setRenderTarget(prev); renderer.shadowMap.autoUpdate = auto;
  return out;
}
