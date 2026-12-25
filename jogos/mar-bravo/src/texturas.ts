// As quatro imagens do mar, do ceu e dos respingos, desenhadas pela placa de video ao abrir. Nenhuma foto e nenhum arquivo.
import { ClampToEdgeWrapping, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, WebGLRenderTarget, type WebGLRenderer } from 'three';
import { clipCamera, fullScreen } from './nucleo/render/world.ts';

// Ruido que se repete a cada "per" casas, para a textura emendar com ela mesma.
const base = `
vec2 sorte(vec2 p) { vec3 q = fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q += dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float ruido(vec2 p, vec2 per) {
  vec2 i = floor(p), f = fract(p), u = f*f*f*(f*(f*6.-15.)+10.);
  float a = sorte(mod(i,per)).x, b = sorte(mod(i+vec2(1.,0.),per)).x, c = sorte(mod(i+vec2(0.,1.),per)).x, d = sorte(mod(i+1.,per)).x;
  return mix(mix(a,b,u.x),mix(c,d,u.x),u.y);
}
float nuvem(vec2 p, vec2 per) { float s = 0., a = .5; for (int i = 0; i < 7; i++) { s += a*ruido(p,per); p = p*2.+17.; per *= 2.; a *= .5; } return s; }
/** Distancia ate a borda entre as duas celulas mais proximas: vira a renda da espuma. */
float renda(vec2 p, vec2 per) {
  vec2 i = floor(p), f = fract(p); float a = 9., b = 9.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x,y); float d = length(g + sorte(mod(i+g,per)+7.) - f); if (d < a) { b = a; a = d; } else b = min(b,d); }
  return b - a;
}`;

const espuma = `void main() {
  vec2 p = vUv + .035*vec2(nuvem(vUv*6.,vec2(6.)),nuvem(vUv*6.+3.7,vec2(6.)));
  vec2 g = vec2(p.x*3.+p.y*3., p.y*7.-p.x*2.);
  float veio = 1.-abs(2.*nuvem(vUv*4.+.5*vec2(nuvem(vUv*5.,vec2(5.))),vec2(4.))-1.);
  float corpo = smoothstep(.80,.99,veio);
  float perto = smoothstep(.52,.95,veio);
  float r1 = 1.-smoothstep(.0,.16,renda(p*13.,vec2(13.)));
  float r2 = 1.-smoothstep(.0,.20,renda(p*31.+.4*r1,vec2(31.)));
  float r3 = 1.-smoothstep(.0,.26,renda(p*67.,vec2(67.)));
  float fio = max(r1*.75,max(r2*.62*(.3+perto),r3*.55*perto));
  float v = fio*(.12+.88*perto) + corpo*(.45+.3*nuvem(p*40.,vec2(40.)));
  gl_FragColor = vec4(vec3(clamp(v,0.,.95)),1.);
}`;
const metal = `void main() {
  float m = nuvem(vUv*5.,vec2(5.)), n = nuvem(vUv*23.+4.,vec2(23.)), g = ruido(vUv*340.,vec2(340.));
  float r = 1.-smoothstep(0.,.05,abs(nuvem(vUv*9.+m,vec2(9.))-.5));
  gl_FragColor = vec4(vec3(.64+.22*(m-.5)+.13*(n-.5)+.05*(g-.5)-.045*r),1.);
}`;
const respingo = `void main() {
  vec2 p = vUv-.5; float d = length(p*vec2(1.,1.25));
  vec2 q = mat2(.78,.62,-.62,.78)*p;
  float leque = nuvem(vec2(q.x*5.,q.y*14.)+9.,vec2(400.)), corpo = nuvem(p*7.+30.,vec2(400.));
  float massa = smoothstep(.46,.02,d+.42*(corpo-.5)+.25*(leque-.5));
  float v = massa*massa*(.25+.95*leque)*smoothstep(-.55,.25,-q.x+.2);
  for (int i = 0; i < 3; i++) {
    float e = 26.*pow(1.9,float(i)); vec2 c = floor(p*e), s = sorte(c+float(i)*31.);
    float gota = 1.-smoothstep(.05,.24,length(fract(p*e)-.25-.5*s));
    v += gota*step(.62,s.x)*smoothstep(.47,.12,d+.3*(leque-.5))*.55;
  }
  gl_FragColor = vec4(vec3(clamp(v,0.,1.)*smoothstep(.49,.36,length(p))),1.);
}`;
// O vao de luz fica em (0,74; 0,36), onde o jogo espera a luz do horizonte.
const ceu = `
float denso(vec2 p) {
  vec2 w = vec2(nuvem(p*vec2(5.,3.),vec2(900.)),nuvem(p*vec2(5.,3.)+41.,vec2(900.)));
  float n = nuvem(p*vec2(7.,6.)+1.5*w,vec2(900.)), f = 1.-abs(2.*nuvem(p*vec2(15.,12.)+2.2*w+8.,vec2(900.))-1.);
  return .72*n+.28*f;
}
void main() {
  vec2 p = vec2(vUv.x*3.,vUv.y), sol = vec2(.74*3.,.36), r = sol-p; float longe = length(r*vec2(.62,1.25));
  float d = denso(p+20.), perto = denso(p+20.+normalize(r+.0001)*.045);
  float borda = clamp((d-perto)*3.4,0.,1.), vao = exp(-longe*longe*7.), brecha = smoothstep(.62,.44,d);
  float v = .045 + .30*smoothstep(.34,.80,d)*(.5+.5*vUv.y) + borda*(.16+.95*vao) + brecha*(.05+.95*vao) + .16*vao;
  float chuva = nuvem(vec2(p.x*16.+p.y*2.2,p.y*1.3),vec2(900.));
  float baixo = 1.-smoothstep(.02,.30,vUv.y+.12*(d-.5));
  v = mix(v,.13+.17*chuva*chuva*2.+.36*exp(-pow((p.x-sol.x)*1.5,2.))*(.5+chuva),baixo*.8);
  vec3 cor = mix(vec3(.62,.86,1.),vec3(1.,.98,.92),clamp(v*1.1,0.,1.))*v;
  gl_FragColor = vec4(clamp(cor,0.,1.),1.);
}`;

export function criarTexturas(pintor: WebGLRenderer, leve: boolean) {
  const fazer = (l: number, a: number, codigo: string, repete: boolean) => {
    const alvo = new WebGLRenderTarget(l, a, { depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, wrapS: repete ? RepeatWrapping : ClampToEdgeWrapping, wrapT: repete ? RepeatWrapping : ClampToEdgeWrapping });
    alvo.texture.anisotropy = repete ? 4 : 1;
    const folha = fullScreen(base + codigo, {}), volta = pintor.getRenderTarget();
    pintor.setRenderTarget(alvo); pintor.render(folha, clipCamera); pintor.setRenderTarget(volta); folha.material.dispose();
    return alvo.texture;
  };
  const t = leve ? 512 : 1024;
  return { foam: fazer(1024, 1024, espuma, true), steel: fazer(t, t, metal, true), spray: fazer(t, t, respingo, false), sky: fazer(t * 2, t * .6875, ceu, false) };
}
