// The sun, and what the windows look out on. SUN is shared: it moves when the room changes.
import * as THREE from 'three';
export const SUN = new THREE.Vector3(-0.35, 0.37, 0.86).normalize();

/** vec3 view(vec3 p, vec3 d): far out of focus, in radiance, because this is what lights the room */
const VIEW = {
  // a garden at half past seven
  garden: `vec3 view(vec3 vP,vec3 d){ vec2 p=vec2(vP.x,vP.y)*.02; float y=vP.y+6.*sin(vP.x*.03)+10.*(n(p*3.)-.5); vec3 sky=mix(vec3(2.7,2.55,2.3),vec3(1.35,1.9,2.75),smoothstep(10.,120.,vP.y));
      float tree=smoothstep(26.,-6.,y+26.*(n(p*2.1+3.)-.5)-10.); vec3 g=mix(vec3(.30,.42,.13),vec3(.62,.70,.25),n(p*5.)); g=mix(g,vec3(.12,.19,.07),n(p*3.+8.)*.8); g+=bokeh(p,7.,0.)*.55+bokeh(p,12.,4.)*.35; vec3 c=mix(sky,g*1.35,tree);
      float s=max(dot(d,uS),0.); c+=vec3(3.2,2.2,1.2)*(pow(s,60.)*1.4+pow(s,9.)*.30); return c; }`,
  // the business district with the sun going down behind it
  city: `float tower(float x,float s,float k,out float id){ float q=x*s+k*7.3; id=floor(q)+k*31.; float f=fract(q), w=.30+.18*h(vec2(id,2.)); return smoothstep(.06,.0,abs(f-.5)-w)*(18.+46.*h(vec2(id,5.))*h(vec2(id,8.))); }
    vec3 view(vec3 vP,vec3 d){ float y=vP.y+16.; vec3 sky=mix(vec3(2.6,1.05,.36),vec3(1.05,.66,.62),smoothstep(0.,48.,y)); sky=mix(sky,vec3(.30,.36,.66),smoothstep(35.,150.,y)); sky*=.93+.14*n(vec2(vP.x*.012,vP.y*.05)+3.); sky+=vec3(1.4,.55,.22)*smoothstep(.55,.72,n(vec2(vP.x*.010,vP.y*.045)+9.))*smoothstep(130.,30.,y)*.55;
      vec3 c=sky; float a,b; float t1=tower(vP.x,.045,1.,a); c=mix(c,vec3(.62,.36,.30),smoothstep(3.,-3.,y-t1*1.25)*.85); float t2=tower(vP.x,.030,2.,b), m2=smoothstep(2.,-2.,y-t2); c=mix(c,vec3(.17,.125,.15)*(1.+.5*n(vP.xy*.1)),m2);
      vec2 g=vec2(vP.x*.30,vP.y*.26), i=floor(g); float lit=step(.62,h(i+b)); vec2 o=fract(g)-.5; c+=mix(vec3(2.3,1.25,.45),vec3(1.5,1.6,1.7),step(.8,h(i+3.)))*lit*m2*smoothstep(.5,.32,length(o))*.75; c+=bokeh(vP.xy*.02,5.,2.)*vec3(1.3,.55,.3)*smoothstep(4.,-14.,y)*.8;
      float s=max(dot(d,uS),0.); return c+vec3(5.,2.1,.65)*(pow(s,260.)*3.2+pow(s,24.)*.42+pow(s,5.)*.12); }`,
  // next door's garden at noon: washing on the line, a hedge, a very blue sky
  yard: `vec3 view(vec3 vP,vec3 d){ float y=vP.y; vec3 sky=mix(vec3(1.9,2.25,2.5),vec3(.62,1.25,2.45),smoothstep(5.,130.,y)); float cl=smoothstep(.50,.74,n(vP.xy*vec2(.014,.034)+2.)*.7+n(vP.xy*vec2(.04,.08))*.3); sky=mix(sky,vec3(3.1,3.05,2.95),cl*.85); vec2 p=vP.xy*.02; float hd=13.+5.*n(vec2(vP.x*.05,1.))+2.*n(vP.xy*.2); vec3 g=mix(vec3(.16,.30,.08),vec3(.46,.62,.18),n(p*7.)); g=mix(g,g*.45,n(p*4.+8.)*.8); g+=bokeh(p,9.,1.)*vec3(1.1,.75,.9)*.42; vec3 c=mix(g,sky,smoothstep(-2.,3.,y-hd));
      float tr=smoothstep(6.,-4.,length((vP.xy-vec2(-52.,30.))*vec2(1.,.9))-21.+7.*n(p*6.)); c=mix(c,g*1.15+bokeh(p,8.,6.)*vec3(1.5,1.1,1.6)*.6,tr); { float x=vP.x*.085+.4; vec2 i=vec2(floor(x),0.); float f=fract(x), w=smoothstep(.0,.05,f-.10)*smoothstep(.0,.05,.88-f), top=10.5-1.6*sin(3.1416*fract(vP.x*.02)), len=8.+4.*h(i); vec3 q=h(i+4.)<.35?vec3(1.9,1.85,1.7):h(i+4.)<.6?vec3(1.7,.55,.32):h(i+4.)<.8?vec3(.35,.75,1.3):vec3(1.8,1.35,.45); c=mix(c,q*(.75+.35*n(vec2(vP.x*.4,y*.05))),w*smoothstep(.8,-.8,y-top)*smoothstep(-.8,.8,y-top+len)); } c=mix(c,vec3(.55,.78,.26),smoothstep(-4.,-12.,y));
      float s=max(dot(d,uS),0.); return c+vec3(3.,2.6,2.)*(pow(s,60.)+pow(s,9.)*.22); }`,
};
export function makeOutside(kind = 'garden', dim = 0.92) {
  const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, toneMapped: false, fog: false, uniforms: { uS: { value: SUN }, uK: { value: 1.55 } }, vertexShader: 'varying vec3 vP; void main(){ vP=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }', fragmentShader: /* glsl */`
    varying vec3 vP; uniform vec3 uS; uniform float uK; float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    vec3 bokeh(vec2 p,float s,float k){ vec3 c=vec3(0.); vec2 q=p*s, i=floor(q); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=i+vec2(x,y); float a=h(g+k); vec2 o=g+vec2(h(g+1.7+k),h(g+5.3+k)); float d=length(q-o), r=.35+.4*h(g+9.+k); c+=smoothstep(r,r-.10,d)*step(.45,a)*mix(vec3(.55,.62,.16),vec3(1.3,1.05,.45),h(g+3.1+k)); } return c; }
    ${VIEW[kind]}
    void main(){ vec3 d=normalize(vP-vec3(-10.,4.,10.)); gl_FragColor=vec4(view(vP,d)*uK,1.); }` });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(520, 300), mat); o.position.set(-60, 30, 130); o.userData.dim = () => (mat.uniforms.uK.value = dim); return o; // the eye squints, the wall does not
}
