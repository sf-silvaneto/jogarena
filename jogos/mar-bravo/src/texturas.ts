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
  // Veios na diagonal, como rastro de vento, feitos de bolhas de quatro tamanhos. A torcida e pouca: muita rasga as bolhas em fiapos.
  vec2 dobra = vec2(nuvem(vUv*4.,vec2(4.)),nuvem(vUv*4.+9.3,vec2(4.)))-.5, miuda = vec2(nuvem(vUv*19.,vec2(19.)),nuvem(vUv*19.+5.1,vec2(19.)))-.5, fina = vec2(nuvem(vUv*67.,vec2(67.)),nuvem(vUv*67.+2.7,vec2(67.)))-.5;
  vec2 p = vUv + .12*dobra + .034*miuda + .009*fina, d = vec2(p.x+p.y,p.x-p.y);
  float veio = 1.-abs(2.*nuvem(d*vec2(2.,4.)+1.7,vec2(2.,4.))-1.), perto = smoothstep(.62,.94,veio), cheio = smoothstep(.88,1.,veio), falha = smoothstep(.36,.60,nuvem(vUv*11.+2.,vec2(11.)));
  float r1 = exp(-renda(p*12.,vec2(12.))*(22.-12.*cheio)), r2 = exp(-renda(p*27.+1.3,vec2(27.))*(15.-8.*cheio)), r3 = exp(-renda(p*58.+4.1,vec2(58.))*(9.-4.*cheio)), r4 = exp(-renda(p*121.+2.2,vec2(121.))*5.);
  float v = r1*(.30*falha+.62*perto) + r2*(.26*falha*(.3+perto)+.50*perto) + r3*(.08*falha+.34*perto) + r4*.12*perto + .20*cheio;
  gl_FragColor = vec4(vec3(clamp(1.3*v*(.72+.56*nuvem(vUv*23.+6.,vec2(23.)))-.05,0.,.95)),1.);
}`;
const metal = `void main() {
  // Tinta velha: escorridos finos de cima para baixo e lascas miudas. Mancha larga nao entra, porque no barco ela vira sujeira.
  vec2 p = vec2(vUv.x+.010*(nuvem(vUv*vec2(7.,5.),vec2(7.,5.))-.5),vUv.y);
  float largo = nuvem(p*vec2(36.,3.),vec2(36.,3.))-.5, fio = smoothstep(.46,.86,nuvem(p*vec2(150.,7.)+3.,vec2(150.,7.)))*smoothstep(.40,.66,nuvem(p*vec2(23.,4.)+8.,vec2(23.,4.)));
  float casca = nuvem(vUv*88.+11.,vec2(88.))-.5, lasca = nuvem(vUv*67.+6.,vec2(67.)), grao = ruido(vUv*340.,vec2(340.))-.5;
  gl_FragColor = vec4(vec3(.654+.045*largo-.085*fio+.095*casca+.045*grao-.085*smoothstep(.70,.78,lasca)),1.);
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
// Quanto ha de nuvem em cada ponto: massas grandes com gomos cada vez menores, mais achatadas perto do horizonte.
float massa(vec2 p) {
  vec2 q = vec2(p.x*1.1+.35*p.y,2.0*log(p.y+.62)), z; q += .30*(vec2(nuvem(q*2.3+5.,vec2(900.)),nuvem(q*2.3+47.,vec2(900.)))-.5);
  float gomo = 0., a = .5; z = q*vec2(4.2,5.6)+60.;
  for (int i = 0; i < 6; i++) { float g = 2.*ruido(z,vec2(900.))-1.; gomo += a*sqrt(g*g+.004); z = mat2(.8,.6,-.6,.8)*z*2.03+11.; a *= .55; }
  return 1.25*nuvem(q*vec2(1.5,2.6)+251.,vec2(900.))-.29+.58*gomo;
}
void main() {
  vec2 p = vec2(vUv.x*3.,vUv.y), sol = vec2(.74*3.,.36), r = sol-p, rumo = normalize(r+.0001);
  float longe = length(r*vec2(.75,1.25)), brilho = exp(-longe*longe*55.), halo = exp(-longe*2.3);
  // A luz atravessa as nuvens ate aqui: quanto mais nuvem no caminho, mais escuro.
  float d = massa(p), sombra = 0., perto = 0.;
  for (int i = 1; i < 7; i++) { float s = float(i), m = massa(p+rumo*min(length(r),.005*s*s)); if (i == 2) perto = m; sombra += max(0.,m-.40); }
  float luz = exp(-3.4*sombra), relevo = clamp((d-perto)*3.2,-.7,1.), cobre = smoothstep(.24,.46,d)*(1.-.55*brilho);
  // Atras da camada da frente ha outra, mais clara e mais lisa.
  float fundo = massa(p*vec2(.8,1.)+vec2(7.3,.12)), aberta = smoothstep(.62,.20,fundo);
  float vazio = .13+.13*aberta+.12*smoothstep(.2,.7,fundo)*smoothstep(.75,.45,fundo) + halo*(.16+.26*aberta) + brilho*(.75+.35*aberta);
  float nuv = .072+.150*(.42+relevo)*(.75+.7*halo) + luz*(.24+.62*halo+.55*brilho);
  float v = mix(vazio,max(.02,nuv),cobre);
  // Raios de luz e cortinas de chuva abaixo das nuvens, e o clarao baixo do horizonte.
  float ang = atan(r.x,max(.001,r.y+.03)), raio = .65*nuvem(vec2(ang*4.5+34.,3.),vec2(900.))+.35*nuvem(vec2(ang*13.+70.,p.y*2.),vec2(900.));
  float base = vUv.y+.26*(d-.45), baixo = 1.-smoothstep(.12,.34,base+.05*halo), chuva = .6*nuvem(vec2(p.x*7.+p.y*1.6+20.,p.y*.9),vec2(900.))+.4*nuvem(vec2(p.x*31.+p.y*7.,p.y*1.4),vec2(900.));
  float veu = .12+.21*smoothstep(.36,.68,chuva)*smoothstep(-.05,.25,vUv.y)*(1.-.6*halo) + (.14+.95*smoothstep(.28,.84,raio))*halo*smoothstep(-.18,.18,vUv.y) + .09*smoothstep(.12,.0,vUv.y);
  v = mix(v,veu,baixo*.92);
  vec3 cor = mix(vec3(.55,.88,1.),vec3(.95,1.,1.),smoothstep(.1,.75,v))*v;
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
