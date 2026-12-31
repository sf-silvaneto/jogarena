// O campo em 3D. Tudo parte do que foi gravado em assets/: o relevo e o chao viram uma malha pintada por um shader; as arvores, copias de poucos modelos.
// O desenho so mostra: quem decide a partida e partida.ts.
import * as T from 'three';
import { abrirGzip, CHAO, LONGE, partes, PASSO, RAIO, type Campo, type Especie } from './campo.ts';
import { desenho, nuvens, texturaDaGrama, tingirSombra, type Grama } from './pintura.ts';
import { criarGolfista } from './golfista.ts';
import { sortear, type Capivara } from './partida.ts';

type Cores = Record<'rough' | 'semi' | 'fairway' | 'fringe' | 'green' | 'sky' | 'sand' | 'water' | 'rock' | 'waterTint' | 'tree' | 'sunColor' | 'sombra' | 'volta', string> & { sun: number; exposicao: number; chaos: Record<string, string>; mata: string[] | null };
export interface Arvores { cores: Cores; especies: Especie[]; modelos: { perto: T.BufferGeometry; longe: T.BufferGeometry }[][] }
/** Os modelos de uma paisagem, ja com a cor de cada parte. */
export async function lerArvores(cru: Uint8Array<ArrayBuffer>): Promise<Arvores> {
  const { cab, bytes } = partes<{ cores: Cores; especies: Especie[] }>(await abrirGzip(cru));
  const linhas = (u: Uint8Array, passo: number) => { const l = u.length / passo, r = new Uint8Array(u.length); for (let c = 0; c < passo; c++) for (let i = 0; i < l; i++) r[i * passo + c] = u[c * l + i]!; return r; };
  const ler = ([n, i]: [number, number]) => {
    const g = new T.BufferGeometry(), pos = new Int16Array(linhas(bytes(n * 6), 6).buffer), p = new Float32Array(n * 3); for (let k = 0; k < p.length; k++) p[k] = pos[k]! / 8192;
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(linhas(bytes(n * 3), 3).buffer), 3, true)); g.setAttribute('tinta', new T.BufferAttribute(linhas(bytes(n * 4), 4), 4, true));
    g.setIndex(new T.BufferAttribute(new Uint16Array(linhas(bytes(i * 2), 2).buffer), 1)); return g;
  };
  return { ...cab, modelos: cab.especies.map(e => e.modelos.map(m => ({ perto: ler(m.perto), longe: ler(m.longe) }))) };
}

const RUIDO = `float ru(vec2 p){return texture2D(uRuido,p).r;}`;
/** Um quadradinho de manchas que se repete sem emenda: serve a grama, a agua e as nuvens. */
function ruido() {
  const n = 256, d = new Uint8Array(n * n * 4), s = sortear(11), grade = [8, 16, 32, 64, 128].map(k => Float32Array.from({ length: k * k }, () => s()));
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let v = 0, soma = 0; grade.forEach((g, o) => { const k = 8 << o, u = x / n * k, w = y / n * k, i = Math.floor(u), j = Math.floor(w), a = u - i, b = w - j, A = a * a * (3 - 2 * a), B = b * b * (3 - 2 * b), em = (p: number, q: number) => g[(q % k) * k + p % k]!, peso = 1 / (1 << o) ** .75; v += peso * ((em(i, j) * (1 - A) + em(i + 1, j) * A) * (1 - B) + (em(i, j + 1) * (1 - A) + em(i + 1, j + 1) * A) * B); soma += peso; });
    d.set([v / soma * 255, 0, 0, 255], (y * n + x) * 4);
  }
  const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
/** Capivara: do rabo ao focinho em um tubo so, que engorda na barriga e fica reto no focinho; orelhas, olhos e patas entram por cima. */
function modeloDaCapivara() {
  const pos: number[] = [], nor: number[] = [], cor: number[] = [], ind: number[] = [], parte = (h: T.BufferGeometry, pinta: (x: number, y: number, z: number) => T.Color) => { const b = pos.length / 3, p = h.attributes.position!, n = h.attributes.normal!; for (let i = 0; i < p.count; i++) { const c = pinta(p.getX(i), p.getY(i), p.getZ(i)); pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); cor.push(c.r, c.g, c.b); } for (const i of h.index!.array) ind.push(b + i); };
  const PELO = new T.Color('#947052'), BARRIGA = new T.Color('#6f5138'), FOCINHO = new T.Color('#5d4636'), ESCURO = new T.Color('#2a1f18'), PATA = new T.Color('#5a4332'), t = new T.Color(), suave = (a: number, b: number, v: number) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
  // z, altura do meio, meia largura, meia altura
  const aneis = [[-.52, .4, .005, .005], [-.505, .4, .07, .08], [-.46, .41, .135, .15], [-.37, .425, .195, .205], [-.22, .43, .232, .238], [-.02, .435, .238, .238], [.14, .455, .222, .232], [.26, .505, .188, .21], [.35, .57, .155, .182], [.43, .62, .138, .158], [.52, .64, .126, .138], [.61, .632, .114, .122], [.69, .62, .108, .114], [.735, .612, .096, .1], [.755, .61, .06, .062], [.758, .61, .004, .004]], G = 18, P: number[] = [], I: number[] = [];
  aneis.forEach(([z, y, l, a], k) => { const quina = 1 - .22 * suave(.4, .7, z!); for (let i = 0; i <= G; i++) { const g = i / G * 6.2832, c = Math.cos(g), n = Math.sin(g); P.push(Math.sign(c) * Math.abs(c) ** quina * l!, y! + Math.sign(n) * Math.abs(n) ** quina * a!, z!); if (k && i < G) { const q = k * (G + 1) + i, r = q - G - 1; I.push(r, r + 1, q, q, r + 1, q + 1); } } });
  const corpo = new T.BufferGeometry(); corpo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); corpo.setIndex(I); corpo.computeVertexNormals(); { const n = corpo.attributes.normal!; for (let k = 0; k < aneis.length; k++) { const a = k * (G + 1), b = a + G, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), m = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / m, y / m, z / m); n.setXYZ(b, x / m, y / m, z / m); } }
  parte(corpo, (_, y, z) => t.copy(BARRIGA).lerp(PELO, suave(.24, .5, y)).lerp(FOCINHO, suave(.56, .72, z) * .85));
  const peca = (x: number, y: number, z: number, sx: number, sy: number, sz: number, c: T.Color, rx = 0, rz = 0) => parte(new T.SphereGeometry(1, 10, 7).applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, 0, rz)), new T.Vector3(sx, sy, sz))), () => c);
  for (const l of [-1, 1]) {
    peca(l * .098, .775, .4, .034, .042, .02, PATA, -.3, -l * .35); peca(l * .127, .695, .525, .017, .02, .022, ESCURO); peca(l * .048, .652, .748, .017, .013, .012, ESCURO);
    for (const [z, grossa] of [[-.29, 1.15], [.2, 1]] as const) { const g = new T.CylinderGeometry(.07 * grossa, .045, .36, 9, 3); g.translate(l * .115, .19, z); parte(g, (_, y) => t.copy(ESCURO).lerp(PATA, suave(.02, .12, y)).lerp(BARRIGA, suave(.16, .28, y))); peca(l * .115, .03, z + .025, .052, .032, .07, ESCURO); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(cor, 3)); g.setIndex(ind); return g;
}

/** Um tufo de mato: folhas finas que abrem para fora, mais claras na ponta. A luz bate nele como bate no chao, para os dois combinarem. */
function modeloDoTufo() {
  const pos: number[] = [], cor: number[] = [], ind: number[] = [], s = sortear(3); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28 + s(), cx = Math.cos(a), cz = Math.sin(a), h = .65 + s() * .5, abre = .25 + s() * .5, l = .07 + s() * .04, b = pos.length / 3, r = .12 * s(); [[0, l, .82], [.5, l * .8, 1], [1, 0, 1.28]].forEach(([k, w, t]) => { const f = r + abre * k! * k!, y = h * k!; for (const q of w ? [-1, 1] : [0]) { pos.push(cx * f - cz * w! * q, y, cz * f + cx * w! * q); cor.push(t!, t!, t! * .9); } }); ind.push(b, b + 1, b + 2, b + 2, b + 1, b + 3, b + 2, b + 3, b + 4); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('color', new T.Float32BufferAttribute(cor, 3)); g.setIndex(ind); return g;
}

const PERTO_NEVOA = 230, LONGE_NEVOA = 1500;
export type Cena = ReturnType<typeof criarCena>;
export function criarCena(tela: HTMLCanvasElement, leve: boolean) {
  const renderer = new T.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.shadowMap.autoUpdate = false; renderer.toneMapping = T.CustomToneMapping;
  const cena = new T.Scene(), camera = new T.PerspectiveCamera(50, 1, .05, 2600), uRuido = { value: ruido() }, tempo = { value: 0 }, uSol = { value: new T.Vector3(.4, .6, -.5).normalize() };
  const luz = new T.HemisphereLight('#cce5ff', '#777855', .95), sol = new T.DirectionalLight('#fff0d6', 3.05); sol.castShadow = true; sol.shadow.mapSize.setScalar(leve ? 1536 : 2560); sol.shadow.bias = -.0012; sol.shadow.normalBias = .35; cena.add(luz, sol, sol.target); cena.fog = new T.Fog('#c5d8e6', PERTO_NEVOA, LONGE_NEVOA); const uNevoa = { cor: { value: new T.Color('#c5d8e6') }, faixa: { value: new T.Vector2(PERTO_NEVOA, LONGE_NEVOA) } }, uGrama = { value: texturaDaGrama() };

  // --- ceu: degrade, sol e nuvens lentas
  const uCeu = { uNuvens: { value: nuvens(7) }, tempo, uSol, alto: { value: new T.Color('#64bcdf') }, baixo: { value: new T.Color('#c5d8e6') }, brilho: { value: new T.Color('#fff0d6') } };
  const ceu = new T.Mesh(new T.SphereGeometry(2000, 24, 14), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: uCeu, vertexShader: 'varying vec3 d;void main(){d=normalize(position);vec4 p=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.);gl_Position=p.xyww;}', fragmentShader: `varying vec3 d;uniform sampler2D uNuvens;uniform float tempo;uniform vec3 uSol,alto,baixo,brilho;
void main(){vec3 n=normalize(d);float h=max(n.y,0.);vec3 c=mix(baixo,alto,pow(h,.55));float s=max(dot(n,uSol),0.);c+=brilho*pow(s,64.)*.35;
vec2 q=n.xz/(h+.3)/6.+tempo*.00035;vec4 a=texture2D(uNuvens,q);float g=texture2D(uNuvens,q+uSol.xz*.018).g,some=smoothstep(.02,.14,h);
c=mix(c,vec3(1.),smoothstep(.44,.6,a.b)*.42*smoothstep(.2,.5,h));
vec3 clara=vec3(.98,.98,.97),escura=mix(baixo,vec3(.60,.58,.78),.62);float sombra=smoothstep(.5,.58,g)*.8+smoothstep(.68,.74,g)*.2;c=mix(c,mix(clara,escura,sombra*.75),smoothstep(.485,.515,a.r)*.96*some);
c+=vec3(1.,.93,.75)*smoothstep(.9994,.9997,s)*2.;gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); ceu.renderOrder = -10; ceu.frustumCulled = false; cena.add(ceu);

  // --- o que troca a cada buraco
  let grupo = new T.Group(), campo: Campo | null = null, arvores: Arvores | null = null, soltar: (() => void)[] = [], velhos: (() => void)[] = [], deCima = false; const uCorte = { value: leve ? 75 : 150 }, uDeCima = { value: 0 }; cena.add(grupo);
  interface Copias { perto: T.InstancedMesh; longe: T.InstancedMesh; quais: number[]; rasteira: boolean } let copias: Copias[] = [], matrizes = new Float32Array(0), tons = new Float32Array(0);
  const ultimaVista = { p: new T.Vector3(1e9, 0, 0), d: new T.Vector3() };
  // As copas nao recebem a sombra do campo: ja vem pintadas mais escuras por dentro. A borda pega a cor do ceu, e e o que separa uma arvore da outra.
  const uBorda = { value: new T.Color('#c5d8e6') }, uSolCor = { value: new T.Color('#fff0d6') }, matArvore = desenho({ side: T.DoubleSide }); matArvore.onBeforeCompile = s => {
    Object.assign(s.uniforms, { tempo, uBorda, uSolCor, uSol }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 tinta;varying vec4 vTinta;uniform float tempo;')
      .replace('#include <begin_vertex>', 'vec3 transformed=position;float folha=step(.5,tinta.a),mole=(tinta.a-folha*.502)*2.;vTinta=vec4(pow(tinta.rgb,vec3(2.2)),folha);\n#ifdef USE_INSTANCING\nfloat fase=instanceMatrix[3].x*.13+instanceMatrix[3].z*.17,bal=position.y*position.y*.012+mole*.006;transformed.x+=sin(tempo*1.3+fase)*bal;transformed.z+=cos(tempo*1.05+fase*1.3)*bal*.7;\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vTinta;uniform vec3 uBorda,uSolCor,uSol;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=vTinta.rgb*mix(.72,1.,vTinta.a);')
      .replace('#include <opaque_fragment>', 'vec3 olho=normalize(vViewPosition);float beira=pow(1.-clamp(dot(normal,olho),0.,1.),4.),tras=max(dot(-olho,(viewMatrix*vec4(uSol,0.)).xyz),0.);outgoingLight+=(uBorda+uSolCor*tras*tras*.9)*diffuseColor.rgb*(beira*.35*vTinta.a);\n#include <opaque_fragment>');
  };
  const pedra = new T.IcosahedronGeometry(1, 1); { const p = pedra.attributes.position!, s = new T.Vector3(); for (let i = 0; i < p.count; i++) { s.fromBufferAttribute(p, i); const k = .82 + .3 * Math.abs(Math.sin(s.x * 3.1 + s.y * 5.3) * Math.cos(s.z * 4.7 + s.x)); p.setXYZ(i, s.x * k, s.y * k, s.z * k); } pedra.computeVertexNormals(); }

  let tapete = new Uint8Array(0);
  /** Quanto cada pedaco do chao fica debaixo de folhas. */
  function sombraDasCopas(c: Campo) {
    const { cx, cz, x0, z0 } = c.dados, o = new Float32Array(cx * cz);
    for (const p of c.plantas) { if (p.h < 1.2 || !dentroDaCaixa(c, p.x, p.z)) continue; const R = Math.max(.8, Math.min(6, p.r * 1.15)) / CHAO, u = (p.x - x0) / CHAO, w = (p.z - z0) / CHAO; for (let j = Math.max(0, Math.ceil(w - R)); j < Math.min(cz, w + R); j++) for (let i = Math.max(0, Math.ceil(u - R)); i < Math.min(cx, u + R); i++) { const d = ((i - u) ** 2 + (j - w) ** 2) / (R * R); if (d < 1) { const q = j * cx + i, v = (1 - d) * (1 - d) * .85; o[q] = 1 - (1 - o[q]!) * (1 - v); } } }
    return o;
  }
  const dentroDaCaixa = (c: Campo, x: number, z: number, f = 0) => { const { x0, z0, nx, nz } = c.dados; return x > x0 - f && z > z0 - f && x < x0 + (nx - 1) * PASSO + f && z < z0 + (nz - 1) * PASSO + f; };
  function chaoPerto(c: Campo, cores: Cores) {
    const { nx, nz, cx, cz, x0, z0, chaos } = c.dados, g = new T.BufferGeometry(), pos = new Float32Array(nx * nz * 3), ind = new Uint32Array((nx - 1) * (nz - 1) * 6); let k = 0;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const q = (j * nx + i) * 3; pos[q] = x0 + i * PASSO; pos[q + 1] = c.alturas[j * nx + i]! / 100; pos[q + 2] = z0 + j * PASSO; }
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i; ind.set([a, a + nx, a + 1, a + 1, a + nx, a + nx + 1], k); k += 6; }
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setIndex(new T.BufferAttribute(ind, 1)); g.computeVertexNormals();
    // Duas imagens com meio metro por ponto: a cor do mato, e onde ha grama aparada, green e areia. O shader devolve a borda lisa.
    const cor = new Uint8Array(cx * cz * 4), mascara = new Uint8Array(cx * cz * 4), sombra = sombraDasCopas(c), paleta = chaos.map(n => corDo(n, cores)), tipo = chaos.map(n => n === 'fairway' ? 0 : n === 'green' ? 1 : n === 'sand' ? 2 : n === 'semi' || n === 'fringe' ? 3 : n === 'tee' ? 0 : -1), agua = chaos.indexOf('water'), cru = new Uint8Array(cx * cz * 4);
    for (let i = 0; i < cx * cz; i++) { const n = c.chaos[i]!, p = paleta[n]!, t = tipo[n]!; cor[i * 4] = p[0]!; cor[i * 4 + 1] = p[1]!; cor[i * 4 + 2] = p[2]!; cor[i * 4 + 3] = n === agua ? 255 : 0; if (t >= 0) cru[i * 4 + t] = 255; }
    const borrar = (de: Uint8Array, para: Uint8Array, canais: number[], r: number) => { const meio = new Uint8Array(de.length), w = 2 * r + 1; for (const q of canais) { for (let j = 0; j < cz; j++) { let s = 0; for (let i = -r; i <= r; i++) s += de[(j * cx + Math.max(0, i)) * 4 + q]!; for (let i = 0; i < cx; i++) { meio[(j * cx + i) * 4 + q] = s / w; s += de[(j * cx + Math.min(cx - 1, i + r + 1)) * 4 + q]! - de[(j * cx + Math.max(0, i - r)) * 4 + q]!; } } for (let i = 0; i < cx; i++) { let s = 0; for (let j = -r; j <= r; j++) s += meio[(Math.max(0, j) * cx + i) * 4 + q]!; for (let j = 0; j < cz; j++) { para[(j * cx + i) * 4 + q] = s / w; s += meio[(Math.min(cz - 1, j + r + 1) * cx + i) * 4 + q]! - meio[(Math.max(0, j - r) * cx + i) * 4 + q]!; } } } };
    borrar(cru, mascara, [0, 1, 2, 3], 1); const corLisa = new Uint8Array(cor.length); borrar(cor, corLisa, [0, 1, 2], 4); borrar(cor, corLisa, [3], 1);
    // Debaixo das copas o chao fica mais escuro e mais frio.
    for (let i = 0; i < cx * cz; i++) { const o = sombra[i]!; if (o > 0) { const k = Math.min(1, o) * .62; corLisa[i * 4]! *= Math.sqrt(1 - k * .95); corLisa[i * 4 + 1]! *= Math.sqrt(1 - k * .9); corLisa[i * 4 + 2]! *= Math.sqrt(1 - k * .78); } } tapete = corLisa;
    const textura = (d: Uint8Array<ArrayBuffer>, srgb: boolean) => { const t = new T.DataTexture(d, cx, cz); t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = leve ? 4 : 8; if (srgb) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; soltar.push(() => t.dispose()); return t; };
    const tCor = textura(corLisa, true), tMascara = textura(mascara, false), medida = new T.Vector4(x0, z0, 1 / (cx * CHAO), 1 / (cz * CHAO)), m = desenho();
    const cor3 = (h: string) => ({ value: new T.Color(h) }), u = { tCor: { value: tCor }, tMascara: { value: tMascara }, medida: { value: medida }, uRuido, uGrama, saida: { value: new T.Vector2(...c.dados.tee) }, cFair: cor3(cores.fairway), cGreen: cor3(cores.green), cSemi: cor3(cores.semi), cFranja: cor3(cores.fringe), cAreia: cor3(cores.sand) };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP;uniform sampler2D tCor,tMascara,uRuido,uGrama;uniform vec4 medida;uniform vec2 saida;uniform vec3 cFair,cGreen,cSemi,cFranja,cAreia;${RUIDO}`)
        .replace('#include <color_fragment>', `vec2 uvC=(vP.xz-medida.xy)*medida.zw;vec4 mata=texture2D(tCor,uvC);vec4 mk=texture2D(tMascara,uvC);
vec2 p=vP.xz;float g1=ru(p*.021),g2=ru(p*.083+.37),g3=ru(p*.31+.11);float dMato=texture2D(uGrama,p/2.8).r-.5,dMeio=texture2D(uGrama,p/2.1+.3).g-.5,dFino=texture2D(uGrama,p.yx/1.35).g-.5,dAreia=texture2D(uGrama,p/1.6).b-.5;
vec4 k=smoothstep(vec4(.41+(g3-.5)*.12),vec4(.59+(g3-.5)*.12),mk);float seco=smoothstep(.5,.78,g2*.6+g1*.4);
vec3 cc=mata.rgb*(.80+.40*g1)*(1.+dMato*1.15);cc=mix(cc,cc*vec3(1.16,1.05,.74),seco*.55);
vec3 semi=cSemi*(.93+.14*g1)*(1.+dMeio*.8);cc=mix(cc,semi,smoothstep(.41,.59,mk.a+mk.r+mk.g));
float naSaida=1.-step(26.,distance(p,saida)),onda=mix((p.y*.96+p.x*.27)*.44,p.x*2.62,naSaida),fio=max(fwidth(onda),.03),faixa=clamp(sin(onda)/fio,-1.,1.)*(1.-smoothstep(.8,2.4,fio));
float junto=1.-smoothstep(3.,16.,length(vViewPosition)),lamina=junto>0.?(texture2D(uGrama,p*2.1).g-.5)*.9+(texture2D(uGrama,p.yx*4.7+.2).g-.5)*.6:0.;vec3 fw=cFair*(.965+.115*faixa)*(.93+.14*g1)*(1.+dFino*.85+lamina*junto);fw=mix(fw,fw*vec3(1.2,1.06,.72),seco*.4);cc=mix(cc,fw,k.r);
float franja=smoothstep(.05,.3,mk.g)*(1.-k.b);cc=mix(cc,cFranja*(1.+dMeio*.6),franja);
float xad=smoothstep(-.2,.2,sin(p.x*2.1))+smoothstep(-.2,.2,sin(p.y*2.1))-1.;cc=mix(cc,cGreen*(1.+.055*xad)*(1.+dFino*.45+lamina*junto*.5),k.g);float beirada=smoothstep(.3,.5,mk.r)*(1.-smoothstep(.5,.72,mk.r))*(1.-mk.g)*(1.-mk.b);cc*=1.-.2*beirada;
float labio=smoothstep(.12,.42,mk.b)*(1.-smoothstep(.5,.62,mk.b));cc*=1.-.34*labio;
float rastelo=sin((p.x*.55+p.y+g2*7.)*17.);vec3 ar=cAreia*(.93+.1*g2)*(1.+dAreia*.9)*(1.+.035*rastelo*(1.-smoothstep(12.,45.,length(vViewPosition))));ar*=1.-.2*(1.-smoothstep(.55,.95,mk.b));cc=mix(cc,ar,k.b);
float funda=smoothstep(.2,.8,mata.a);cc=mix(cc,cc*vec3(.42,.47,.42),funda);diffuseColor.rgb=cc;`);
    };
    const malha = new T.Mesh(g, m); malha.receiveShadow = true; soltar.push(() => { g.dispose(); m.dispose(); }); grupo.add(malha); return tCor;
  }
  const corDo = (n: string, c: Cores) => { const s = new T.Color(n === 'water' ? '#8b7d58' : n === 'sand' ? c.sand : c.chaos[n] ?? c.rough).getHex(T.SRGBColorSpace); return [s >> 16, s >> 8 & 255, s & 255]; };
  function morros(c: Campo, cores: Cores) {
    const { m, centro, x0, z0, nx, nz, chaos } = c.dados, pos = new Float32Array(m * m * 3), cor = new Float32Array(m * m * 3), ind: number[] = [], x1 = x0 + (nx - 1) * PASSO, z1 = z0 + (nz - 1) * PASSO, t = new T.Color(), bosque = new Float32Array(m * m), s = sortear(5);
    for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
      const q = j * m + i, x = i * LONGE - RAIO, z = centro + j * LONGE - RAIO, n = chaos[c.longeChao[q]!]!, p = corDo(n, cores), dentro = x > x0 && x < x1 && z > z0 && z < z1, longe = Math.hypot(x, z - centro) / RAIO;
      pos[q * 3] = x; pos[q * 3 + 1] = c.longe[q]! / 20 - (dentro ? 5 : 0) + (n === 'water' ? -1.5 : Math.max(0, longe - .82) * 60 * s()); pos[q * 3 + 2] = z; t.setRGB(p[0]! / 255, p[1]! / 255, p[2]! / 255, T.SRGBColorSpace); bosque[q] = cores.mata && ['rough', 'pinestraw', 'native'].includes(n) ? Math.min(1, Math.max(0, (longe * RAIO - 260) / 160)) : 0; t.multiplyScalar(.92 + s() * .16); t.toArray(cor, q * 3);
    }
    for (let j = 0; j < m - 1; j++) for (let i = 0; i < m - 1; i++) { const a = j * m + i, x = i * LONGE - RAIO, z = centro + j * LONGE - RAIO; if (x > x0 && x + LONGE < x1 && z > z0 && z + LONGE < z1) continue; ind.push(a, a + m, a + 1, a + 1, a + m, a + m + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(cor, 3)); g.setAttribute('bosque', new T.BufferAttribute(bosque, 1)); g.setIndex(ind); g.computeVertexNormals(); const mat = desenho({ vertexColors: true }), f = cores.mata ?? ['#000', '#000', '#000'], uM = { uRuido, uGrama, m0: { value: new T.Color(f[0]) }, m1: { value: new T.Color(f[1]) }, m2: { value: new T.Color(f[2]) } };
    // La longe a mata e pintada: manchas de copas com tres verdes, mais escuras entre uma e outra.
    mat.onBeforeCompile = s => { Object.assign(s.uniforms, uM); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float bosque;varying float vB;varying vec2 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=bosque;vQ=position.xz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vB;varying vec2 vQ;uniform sampler2D uRuido,uGrama;uniform vec3 m0,m1,m2;${RUIDO}`).replace('#include <color_fragment>', '#include <color_fragment>\nfloat a=ru(vQ*.0042),b=ru(vQ*.019+.4),e=texture2D(uGrama,vQ/2.8).r-.5;diffuseColor.rgb*=(.84+.32*b)*(1.+e*1.1);vec3 copa=mix(mix(m0,m1,smoothstep(.42,.52,a)),m2,smoothstep(.56,.62,b))*(.62+.76*b);diffuseColor.rgb=mix(diffuseColor.rgb,copa,vB*smoothstep(.34,.46,a*.5+b*.5));'); }; grupo.add(new T.Mesh(g, mat)); soltar.push(() => { g.dispose(); mat.dispose(); });
    // Uma saia fecha a emenda entre a malha fina e a grossa.
    const sp: number[] = [], si: number[] = [], borda = (x: number, z: number) => { const y = c.terreno(x, z), l = sp.length / 3; sp.push(x, y, z, x, y - 14, z); if (l) si.push(l - 2, l - 1, l, l, l - 1, l + 1); }; for (let x = x0; x <= x1; x += 4) borda(x, z0); for (let z = z0; z <= z1; z += 4) borda(x1, z); for (let x = x1; x >= x0; x -= 4) borda(x, z1); for (let z = z1; z >= z0; z -= 4) borda(x0, z);
    const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3)); sg.setIndex(si); sg.computeVertexNormals(); const sm = desenho({ color: cores.rough, side: T.DoubleSide }); grupo.add(new T.Mesh(sg, sm)); soltar.push(() => { sg.dispose(); sm.dispose(); });
  }
  function agua(c: Campo, cores: Cores, tCor: T.Texture) {
    const { cx, cz, x0, z0, lagos, mar } = c.dados, fazer = (perto: boolean) => new T.ShaderMaterial({ fog: false, transparent: perto, uniforms: { uRuido, tempo, uSol, tCor: { value: tCor }, medida: { value: new T.Vector4(x0, z0, 1 / (cx * CHAO), 1 / (cz * CHAO)) }, funda: { value: new T.Color(cores.water).lerp(new T.Color(cores.waterTint), .4).multiplyScalar(.7) }, rasa: { value: new T.Color(cores.waterTint) }, ceuAlto: uCeu.alto, ceuBaixo: uCeu.baixo, faixaN: uNevoa.faixa },
      vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: `varying vec3 vW;uniform sampler2D uRuido,tCor;uniform float tempo;uniform vec3 uSol,funda,rasa,ceuAlto,ceuBaixo;uniform vec2 faixaN;uniform vec4 medida;${RUIDO}
void main(){vec2 uvC=(vW.xz-medida.xy)*medida.zw;float a=1.;${perto ? 'a=smoothstep(.12,.5,texture2D(tCor,uvC).a);if(a<.02)discard;' : ''}vec3 v=cameraPosition-vW;float d=length(v);v/=d;vec2 p=vW.xz*.06;float e=.02,q=1./(1.+d*.012);
#define onda(o) (ru(p+o+tempo*vec2(.011,.007))+ru((p+o)*2.3-tempo*vec2(.013,.017))*.6)
float h=onda(vec2(0.));vec3 n=normalize(vec3((h-onda(vec2(e,0.)))*1.5*q,1.,(h-onda(vec2(0.,e)))*1.5*q));float fr=.05+.8*pow(1.-max(dot(n,v),0.),4.);vec3 r=reflect(-v,n);vec3 ceu=mix(ceuBaixo,ceuAlto,smoothstep(0.,.6,r.y));vec3 c=mix(mix(rasa,funda,smoothstep(.45,1.,a*.7+h*.2)),ceu,fr);float brilha=smoothstep(.985,.992,dot(r,uSol)+h*.012);c+=vec3(1.,.95,.8)*brilha*.7;${perto ? 'float espuma=smoothstep(.16,.3,a)*(1.-smoothstep(.45,.75,a+h*.12-.08));c=mix(c,vec3(.9,.96,.95),espuma*.55);' : ''}c=mix(c,ceuBaixo,smoothstep(faixaN.x,faixaN.y,d));gl_FragColor=vec4(c,a*.95);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
    const perto = fazer(true); soltar.push(() => perto.dispose()); for (const [x, z, n, r] of lagos) { const g = new T.CircleGeometry(r * 1.35, 40); g.rotateX(-Math.PI / 2); const d = new T.Mesh(g, perto); d.position.set(x, n, z); grupo.add(d); soltar.push(() => g.dispose()); }
    if (mar !== null) { const g = new T.PlaneGeometry(4200, 4200); g.rotateX(-Math.PI / 2); const longe = fazer(false), d = new T.Mesh(g, longe); d.position.set(0, mar, c.dados.centro); grupo.add(d); soltar.push(() => { g.dispose(); longe.dispose(); }); }
  }
  function mata(c: Campo, a: Arvores) {
    const n = c.plantas.length, m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), s = sortear(c.dados.nx * 31 + n), v = new T.Vector3(), esc = new T.Vector3(), cor = new T.Color(); matrizes = new Float32Array(n * 16); tons = new Float32Array(n * 3); const quais = a.modelos.map(l => l.map(() => [] as number[])), fora = a.modelos.map(l => l.map(() => [] as number[]));
    c.plantas.forEach((p, i) => { const esp = a.especies[p.especie]!, h = esp.rasteira ? Math.min(p.h, Math.max(.3, p.r / esp.raio)) : p.h * (.92 + s() * .16), l = h * (.9 + s() * .22); m.compose(v.set(p.x, p.y - .12 - h * .012, p.z), q.setFromEuler(e.set((s() - .5) * .08, s() * 6.28, (s() - .5) * .08)), esc.set(l, h, l)); m.toArray(matrizes, i * 16); cor.setRGB(.88 + s() * .26, .92 + s() * .18, .86 + s() * .24).multiplyScalar(.9 + p.tom * .2); cor.toArray(tons, i * 3); const j = Math.floor(s() * a.modelos[p.especie]!.length); (dentroDaCaixa(c, p.x, p.z, 200) ? quais : fora)[p.especie]![j]!.push(i); });
    figurar(c, a, quais, fora);
    copias = []; a.modelos.forEach((l, k) => l.forEach((g, j) => { const lista = quais[k]![j]!; if (!lista.length) return; const criar = (geo: T.BufferGeometry, max: number) => { const im = new T.InstancedMesh(geo, matArvore, max); im.instanceColor = new T.InstancedBufferAttribute(new Float32Array(max * 3), 3); im.frustumCulled = false; im.castShadow = true; im.instanceMatrix.setUsage(T.DynamicDrawUsage); grupo.add(im); soltar.push(() => im.dispose()); return im; }; copias.push({ perto: criar(g.perto, Math.min(lista.length, leve ? 40 : 160)), longe: criar(g.longe, lista.length), quais: lista, rasteira: a.especies[k]!.rasteira }); }));
    const { pedras } = c.dados; if (pedras.length) { const mat = desenho({ color: a.cores.chaos.rock ?? a.cores.rock }), im = new T.InstancedMesh(pedra, mat, pedras.length); pedras.forEach(([x, z, sx, sy, sz], i) => { m.compose(v.set(x!, c.terreno(x!, z!) + sy! * .3, z!), q.setFromEuler(e.set(s() * .4, s() * 6, s() * .4)), esc.set(sx!, sy!, sz!)); im.setMatrixAt(i, m); }); im.castShadow = im.receiveShadow = true; grupo.add(im); soltar.push(() => { im.dispose(); mat.dispose(); }); }
  }
  // --- a mata de longe: cada modelo vira uma figura, pintada uma vez de frente e outra de cima. Dois triangulos por arvore, em um desenho so.
  const CL = 128, CA = 256, estudio = new T.Scene(), luz2 = luz.clone(), sol2 = new T.DirectionalLight('#fff', 3.05), lente = new T.OrthographicCamera(); estudio.add(luz2, sol2, sol2.target);
  let folha: T.WebGLRenderTarget | null = null, repintar: (() => void) | null = null;
  const quadro = new T.PlaneGeometry(1, 1), uFolha = { value: null as T.Texture | null }, uGrade = { value: new T.Vector2(8, 1) }, matFigura = new T.ShaderMaterial({ side: T.DoubleSide, alphaToCoverage: true, uniforms: { uFolha, uGrade, uCorte, uDeCima, nCor: uNevoa.cor, nFaixa: uNevoa.faixa },
    vertexShader: `attribute vec3 iPos,iTom;attribute vec4 iTam;uniform vec2 uGrade;uniform float uCorte,uDeCima;varying vec2 vU;varying vec3 vTom;varying float vD;
void main(){vec2 v=cameraPosition.xz-iPos.xz;float d=length(v);vD=d;vTom=iTom;float cel=floor(iTam.w+.5),col=mod(cel,uGrade.x),lin=floor(cel/uGrade.x);vec3 p=iPos;vec2 q=position.xy;
if(uDeCima>.5){p+=vec3(-q.x*2.*iTam.x,iTam.z*.8,q.y*2.*iTam.x);vU=vec2((col+q.x+.5)/uGrade.x,(lin+(q.y+.5)/3.)/uGrade.y);}
else{if(d<uCorte){gl_Position=vec4(2.,2.,2.,1.);return;}vec2 f=-v/d;p+=vec3(-f.y,0.,f.x)*(q.x*2.*iTam.x);p.y+=mix(iTam.y,iTam.z,q.y+.5);vU=vec2((col+q.x+.5)/uGrade.x,(lin+1./3.+(q.y+.5)*2./3.)/uGrade.y);}
gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform sampler2D uFolha;uniform vec3 nCor;uniform vec2 nFaixa;varying vec2 vU;varying vec3 vTom;varying float vD;
void main(){vec4 c=texture2D(uFolha,vU);float a=clamp((c.a-.42)/max(fwidth(c.a),.02)+.5,0.,1.);if(a<.25)discard;gl_FragColor=vec4(mix(c.rgb*vTom,nCor,smoothstep(nFaixa.x,nFaixa.y,vD)),a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
  function figurar(c: Campo, a: Arvores, dentro: number[][][], fora: number[][][]) {
    const lista: { g: T.BufferGeometry; raio: number; y0: number; y1: number; quem: [number, number] }[] = []; a.modelos.forEach((l, e) => { if (!a.especies[e]!.rasteira) l.forEach((g, j) => { g.perto.computeBoundingBox(); const b = g.perto.boundingBox!; lista.push({ g: g.perto, raio: Math.max(-b.min.x, b.max.x, -b.min.z, b.max.z) * 1.03, y0: b.min.y, y1: b.max.y * 1.02, quem: [e, j] }); }); });
    const colunas = 8, linhas = Math.max(1, Math.ceil(lista.length / colunas)); folha?.dispose(); const f = folha = new T.WebGLRenderTarget(colunas * CL, linhas * (CA + CL), { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, colorSpace: T.SRGBColorSpace, samples: 4 }); f.texture.anisotropy = 4; f.scissorTest = true; uFolha.value = f.texture; uGrade.value.set(colunas, linhas);
    repintar = () => {
      const cor = renderer.getClearColor(new T.Color()), alfa = renderer.getClearAlpha(), sombra = renderer.shadowMap.needsUpdate, limpa = renderer.autoClear; renderer.shadowMap.needsUpdate = false; renderer.autoClear = false; renderer.setClearColor(new T.Color(a.cores.tree).multiplyScalar(.5), 0);
      luz2.color.copy(luz.color); luz2.groundColor.copy(luz.groundColor); sol2.color.copy(sol.color); sol2.position.copy(uSol.value).multiplyScalar(10);
      f.viewport.set(0, 0, f.width, f.height); f.scissor.copy(f.viewport); renderer.setRenderTarget(f); renderer.clear();
      lista.forEach((l, i) => { const m = new T.Mesh(l.g, matArvore), x = i % colunas * CL, y = Math.floor(i / colunas) * (CA + CL), M = (l.y0 + l.y1) / 2; estudio.add(m); lente.left = -l.raio; lente.right = l.raio; lente.near = .1; lente.far = 60;
        for (const cima of [true, false]) { lente.top = cima ? l.raio : (l.y1 - l.y0) / 2; lente.bottom = -lente.top; lente.updateProjectionMatrix(); if (cima) { lente.up.set(0, 0, 1); lente.position.set(0, 20, 0); lente.lookAt(0, 0, 0); } else { lente.up.set(0, 1, 0); lente.position.set(0, M, -20); lente.lookAt(0, M, 0); } f.viewport.set(x, cima ? y : y + CL, CL, cima ? CL : CA); f.scissor.set(x + 1, (cima ? y : y + CL) + 1, CL - 2, (cima ? CL : CA) - 2); renderer.setRenderTarget(f); renderer.render(estudio, lente); }
        estudio.remove(m); });
      renderer.setRenderTarget(null); renderer.setClearColor(cor, alfa); renderer.autoClear = limpa; renderer.shadowMap.needsUpdate = sombra;
    }; repintar();
    const pos: number[] = [], tam: number[] = [], tom: number[] = [], por = (x: number, y: number, z: number, larg: number, alt: number, cel: number, r: number, g: number, b: number) => { const l = lista[cel]!; pos.push(x, y, z); tam.push(l.raio * larg, l.y0 * alt, l.y1 * alt, cel); tom.push(r, g, b); };
    lista.forEach((l, cel) => { const [e, j] = l.quem; for (const i of [...dentro[e]![j]!, ...fora[e]![j]!]) { const o = i * 16, larg = Math.hypot(matrizes[o]!, matrizes[o + 1]!, matrizes[o + 2]!), alt = Math.hypot(matrizes[o + 4]!, matrizes[o + 5]!, matrizes[o + 6]!); por(matrizes[o + 12]!, matrizes[o + 13]!, matrizes[o + 14]!, larg, alt, cel, tons[i * 3]!, tons[i * 3 + 1]!, tons[i * 3 + 2]!); } });
    // Nos morros, a mesma mata continua: as especies e a quantidade saem do que ha em volta do buraco.
    const beira: [Campo['plantas'][number], number][] = []; lista.forEach((l, cel) => { for (const i of fora[l.quem[0]]![l.quem[1]]!) beira.push([c.plantas[i]!, cel]); lista[cel] = l; }); const { m, centro, chaos } = c.dados;
    const vizinhas = beira.length > 40 ? beira : lista.flatMap((l, cel) => dentro[l.quem[0]]![l.quem[1]]!.map(i => [c.plantas[i]!, cel] as (typeof beira)[number])).filter(([p]) => p.h > 3); if (vizinhas.length) {
      const s = sortear(99), quantas = Math.min(leve ? 1800 : 4200, vizinhas.length * 3); for (let v = 0, feitas = 0; feitas < quantas && v < quantas * 4; v++) {
        const x = (s() * 2 - 1) * (RAIO - 20), z = centro + (s() * 2 - 1) * (RAIO - 20); if (dentroDaCaixa(c, x, z, 300)) continue; const i = Math.round((x + RAIO) / LONGE), j = Math.round((z - centro + RAIO) / LONGE), n = chaos[c.longeChao[j * m + i]!]!; if (n === 'water' || n === 'rock' || n === 'sand' || n === 'fairway' || n === 'green' || (Math.sin(x * .021 + z * .013) + Math.sin(z * .027 - x * .009) < -.5)) continue;
        const [p, cel] = vizinhas[Math.floor(s() * vizinhas.length)]!, h = p.h * (.85 + s() * .3), k = .85 + s() * .25; por(x, c.terreno(x, z) - .4, z, h, h, cel, k * (.95 + s() * .1), k, k * (.92 + s() * .12)); feitas++; } }
    const g = new T.InstancedBufferGeometry(); g.index = quadro.index; g.setAttribute('position', quadro.attributes.position!); g.setAttribute('iPos', new T.InstancedBufferAttribute(new Float32Array(pos), 3)); g.setAttribute('iTam', new T.InstancedBufferAttribute(new Float32Array(tam), 4)); g.setAttribute('iTom', new T.InstancedBufferAttribute(new Float32Array(tom), 3)); g.instanceCount = pos.length / 3; const malha = new T.Mesh(g, matFigura); malha.frustumCulled = false; grupo.add(malha); soltar.push(() => g.dispose());
  }
  tela.addEventListener('webglcontextrestored', () => repintar?.());

  /** Perto da camera, o modelo bom; ate o corte, o simples; dali em diante, a figura; atras dela, nada. */
  function repartir(tudo = false) {
    const p = camera.position, d = camera.getWorldDirection(new T.Vector3()); if (!tudo && ultimaVista.p.distanceToSquared(p) < 2 && ultimaVista.d.dot(d) > .9994) return; ultimaVista.p.copy(p); ultimaVista.d.copy(d);
    const abre = Math.cos(Math.min(1.45, Math.atan(Math.tan(camera.fov * Math.PI / 360) * Math.max(1, camera.aspect) * 1.25) + .12)), nivel = uCorte.value / (leve ? 75 : 150), fator = (leve ? 1.9 : 4) * nivel, teto = (leve ? 38 : 130) * nivel, l2 = deCima ? 0 : (uCorte.value + 3) ** 2, r2 = (uCorte.value * .62) ** 2, dl = Math.hypot(d.x, d.z) || 1, dx = d.x / dl, dz = d.z / dl;
    for (const c of copias) { let a = 0, b = 0; const A = c.perto.instanceMatrix.array as Float32Array, B = c.longe.instanceMatrix.array as Float32Array, Ca = c.perto.instanceColor!.array as Float32Array, Cb = c.longe.instanceColor!.array as Float32Array, max = c.perto.instanceMatrix.count, vai2 = c.rasteira ? r2 : l2;
      for (const i of c.quais) { const o = i * 16, x = matrizes[o + 12]! - p.x, z = matrizes[o + 14]! - p.z, q = x * x + z * z; if (tudo) { if (c.rasteira || !dentroDaCaixa(campo!, matrizes[o + 12]!, matrizes[o + 14]!, 14)) continue; } else { if (q > vai2 || q < 20) continue; if (q > 324 && d.y > -.75 && x * dx + z * dz < abre * Math.sqrt(q)) continue; } const pr = !tudo && a < max && q < Math.min(teto, Math.max(10, matrizes[o + 5]! * fator)) ** 2, M = pr ? A : B, C = pr ? Ca : Cb, k = pr ? a++ : b++; for (let j = 0; j < 16; j++) M[k * 16 + j] = matrizes[o + j]!; C[k * 3] = tons[i * 3]!; C[k * 3 + 1] = tons[i * 3 + 1]!; C[k * 3 + 2] = tons[i * 3 + 2]!; }
      for (const [im, n] of [[c.perto, a], [c.longe, b]] as const) { im.count = n; im.visible = n > 0; if (!n) continue; for (const [at, passo] of [[im.instanceMatrix, 16], [im.instanceColor!, 3]] as const) { at.clearUpdateRanges(); at.addUpdateRange(0, n * passo); at.needsUpdate = true; } } }
    if (!tudo) plantarTufos();
  }

  // --- tufos de mato em volta da camera. O lugar de cada um vem da conta da casa em que ele cai: andar e voltar encontra os mesmos.
  const LADO_T = leve ? .85 : .62, ALCANCE_T = leve ? 11 : 19, MAX_T = leve ? 520 : 2400, tufos = new T.InstancedMesh(modeloDoTufo(), desenho({ side: T.DoubleSide, vertexColors: true }), MAX_T); tufos.instanceColor = new T.InstancedBufferAttribute(new Float32Array(MAX_T * 3), 3); tufos.frustumCulled = false; tufos.receiveShadow = true; tufos.count = 0; cena.add(tufos);
  (tufos.material as T.Material).onBeforeCompile = s => { s.uniforms.tempo = tempo; s.vertexShader = 'uniform float tempo;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=position;transformed.x+=sin(tempo*1.7+instanceMatrix[3].x*.9+instanceMatrix[3].z*.6)*position.y*position.y*.22;'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);'); };
  const casa = (i: number, j: number, k: number) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1103515245); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  function plantarTufos() {
    const c = campo; if (!c || deCima || camera.position.y - c.terreno(camera.position.x, camera.position.z) > 14) { tufos.count = 0; tufos.visible = false; return; }
    const { x0, z0, cx, cz, chaos } = c.dados, px = camera.position.x + ultimaVista.d.x * ALCANCE_T * .55, pz = camera.position.z + ultimaVista.d.z * ALCANCE_T * .55, M = tufos.instanceMatrix.array as Float32Array, C = tufos.instanceColor!.array as Float32Array, R = Math.ceil(ALCANCE_T / LADO_T), ci = Math.round(px / LADO_T), cj = Math.round(pz / LADO_T); let n = 0;
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R && n < MAX_T; i++) {
      const a = ci + i, b = cj + j, x = (a + casa(a, b, 1) - .5) * LADO_T, z = (b + casa(a, b, 2) - .5) * LADO_T, d = Math.hypot(x - px, z - pz) / ALCANCE_T; if (d > 1 || casa(a >> 2, b >> 2, 7) * .75 + casa(a, b, 8) * .25 < .42) continue; const u = Math.floor((x - x0) / CHAO), w = Math.floor((z - z0) / CHAO); if (u < 1 || w < 1 || u >= cx - 1 || w >= cz - 1) continue; const q = w * cx + u, nome = chaos[c.chaos[q]!]!, f = nome === 'rough' ? 1 : nome === 'native' ? 1.5 : 0; if (!f || chaos[c.chaos[q - 1]!] === 'fairway' || chaos[c.chaos[q + 1]!] === 'fairway') continue;
      const alto = f * (.09 + casa(a, b, 3) ** 2 * .17) * Math.min(1, (1 - d) * 3), larg = alto * (.9 + casa(a, b, 4) * .5), g = casa(a, b, 5) * 6.28, cs = Math.cos(g) * larg, sn = Math.sin(g) * larg, o = n * 16; M[o] = cs; M[o + 1] = 0; M[o + 2] = -sn; M[o + 3] = 0; M[o + 4] = 0; M[o + 5] = alto; M[o + 6] = 0; M[o + 7] = 0; M[o + 8] = sn; M[o + 9] = 0; M[o + 10] = cs; M[o + 11] = 0; M[o + 12] = x; M[o + 13] = c.terreno(x, z) - .01; M[o + 14] = z; M[o + 15] = 1;
      const tom = .9 + casa(a, b, 6) * .35; for (let k = 0; k < 3; k++) C[n * 3 + k] = (tapete[q * 4 + k]! / 255) ** 2.2 * tom * (k === 2 ? .85 : 1); n++;
    }
    tufos.count = n; tufos.visible = n > 0; if (n) for (const [at, passo] of [[tufos.instanceMatrix, 16], [tufos.instanceColor!, 3]] as const) { at.clearUpdateRanges(); at.addUpdateRange(0, n * passo); at.needsUpdate = true; }
  }

  // --- bandeira, bola, rastro, mira, capivaras e respingos: ficam de um buraco para o outro
  const solto = new T.Group(); cena.add(solto);
  const disco = new T.CircleGeometry(1, 24); disco.rotateX(-Math.PI / 2); const sombra = new T.MeshBasicMaterial({ color: '#0b140a', transparent: true, opacity: .34, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const cova = new T.Mesh(disco, new T.MeshBasicMaterial({ color: '#10160f', polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })), aro = new T.Mesh(new T.RingGeometry(1, 1.16, 28).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#fdfdf6', polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }));
  // A bandeira: mastro listrado com uma bola na ponta, e o pano com o numero do buraco, de barra clara e ponta em V, ondulando com luz e sombra nas dobras.
  const formaMastro = new T.CylinderGeometry(.017, .021, 2.5, 10, 10).toNonIndexed().translate(0, 1.25, 0); { const p = formaMastro.attributes.position!, c = new Float32Array(p.count * 3), t = new T.Color(); for (let i = 0; i < p.count; i += 3) { const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3; t.set(Math.floor(y / .5) % 2 ? '#e8433f' : '#ffffff'); for (let k = 0; k < 3; k++) t.toArray(c, (i + k) * 3); } formaMastro.setAttribute('color', new T.BufferAttribute(c, 3)); }
  const mastro = new T.Mesh(formaMastro, new T.MeshLambertMaterial({ vertexColors: true, emissive: '#3a3a3a' })), ponta = new T.Mesh(new T.SphereGeometry(.042, 14, 10).translate(0, 2.53, 0), new T.MeshLambertMaterial({ color: '#ffc933', emissive: '#7a5200' }));
  // Um pano para cada lado: por tras o numero tambem se le certo.
  const numeros = [1, -1].map(lado => { const tela = document.createElement('canvas'); tela.width = 256; tela.height = 160; const t = new T.CanvasTexture(tela); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return { lado, g: tela.getContext('2d')!, t }; });
  const pintarPano = (n: number) => { for (const { lado, g, t } of numeros) { g.clearRect(0, 0, 256, 160); g.beginPath(); g.moveTo(0, 0); g.lineTo(256, 0); g.lineTo(212, 80); g.lineTo(256, 160); g.lineTo(0, 160); g.closePath(); g.fillStyle = '#ffc933'; g.fill(); g.save(); g.clip(); g.fillStyle = '#fffaf0'; g.fillRect(0, 0, 256, 15); g.fillRect(0, 145, 256, 15); g.fillStyle = '#5b3fa0'; g.fillRect(0, 0, 16, 160); g.restore(); g.fillStyle = '#2a1745'; g.font = '800 104px Rubik, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.translate(112, 86); g.scale(lado, 1); g.fillText(String(n), 0, 0); g.restore(); t.needsUpdate = true; } };
  const pano = new T.PlaneGeometry(.96, .6, 18, 4).translate(.49, 2.17, 0), uPano = { tempo }, panos = numeros.map(({ lado, t }) => new T.MeshLambertMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .34, alphaTest: .5, side: lado > 0 ? T.FrontSide : T.BackSide }));
  for (const p of panos) p.onBeforeCompile = s => { Object.assign(s.uniforms, uPano); s.vertexShader = 'uniform float tempo;varying float vDobra;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=position;float f=position.x*7.5-tempo*5.5+position.y*.9;transformed.z+=(sin(f)*.05+sin(f*1.9+1.)*.014)*min(1.,position.x*1.8);transformed.y-=position.x*position.x*.1;vDobra=cos(f)*min(1.,position.x*1.8);'); s.fragmentShader = 'varying float vDobra;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight*=1.+vDobra*.2;\n#include <opaque_fragment>'); };
  let fora = false; const bandeira = new T.Group(), haste = new T.Group(); haste.add(mastro, ponta, ...panos.map(p => new T.Mesh(pano, p))); bandeira.add(haste, cova, aro); solto.add(bandeira);
  const bola = new T.Mesh(new T.SphereGeometry(1, 20, 14), new T.MeshLambertMaterial({ color: '#ffffff', emissive: '#a5a5a5' })), sombraBola = new T.Mesh(disco, sombra); solto.add(bola, sombraBola);
  const golfista = criarGolfista(), sombraDele = new T.Mesh(disco, sombra); solto.add(golfista.raiz, sombraDele); sombraDele.visible = false;
  const marcos = new T.Group(), matMarco = desenho({ color: '#ffc933' }), formaMarco = new T.SphereGeometry(.075, 18, 12); for (let i = 0; i < 2; i++) marcos.add(new T.Mesh(formaMarco, matMarco), new T.Mesh(disco, sombra)); solto.add(marcos);
  const N = 90, fita = new T.BufferGeometry(), fitaPos = new Float32Array(N * 6), fitaCor = new Float32Array(N * 8); { const ind: number[] = []; for (let i = 0; i < N - 1; i++) ind.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); fita.setIndex(ind); fita.setAttribute('position', new T.BufferAttribute(fitaPos, 3)); fita.setAttribute('color', new T.BufferAttribute(fitaCor, 4)); }
  const rastro = new T.Mesh(fita, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, fog: false })); rastro.frustumCulled = false; solto.add(rastro);
  const pontos = new T.InstancedMesh(disco, new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6, fog: false, toneMapped: false }), 80), alvo = new T.Mesh(new T.RingGeometry(.86, 1, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ffc933', transparent: true, opacity: .95, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); pontos.frustumCulled = false; pontos.count = 0; alvo.renderOrder = 5; solto.add(pontos, alvo);
  // Quando a mira nao e a bandeira, um facho mostra para onde ela aponta.
  const facho = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 10, 1, true).translate(0, .5, 0), new T.MeshBasicMaterial({ color: '#ffc933', transparent: true, opacity: .55, depthWrite: false, fog: false, toneMapped: false })); solto.add(facho);
  const bichos = new T.InstancedMesh(modeloDaCapivara(), desenho({ vertexColors: true }), 12), sombras = new T.InstancedMesh(disco, sombra, 12); bichos.frustumCulled = sombras.frustumCulled = false; solto.add(bichos, sombras);
  const bando: { x: number; z: number; rumo: number; pulo: number }[] = [];
  const GOTAS = 120, gotas = new T.InstancedMesh(new T.SphereGeometry(1, 6, 5), new T.MeshLambertMaterial({ color: '#ffffff', emissive: '#333333' }), GOTAS); gotas.instanceColor = new T.InstancedBufferAttribute(new Float32Array(GOTAS * 3).fill(1), 3); gotas.frustumCulled = false; gotas.count = 0; solto.add(gotas); let voando: { p: T.Vector3; v: T.Vector3; ate: number; r: number; cor: T.Color; pesa: number }[] = [];
  const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), esc = new T.Vector3(), normal = new T.Vector3(), CIMA = new T.Vector3(0, 1, 0);
  const deitar = (x: number, z: number, passo = .4) => { const c = campo!; normal.set(c.altura(x - passo, z) - c.altura(x + passo, z), 2 * passo, c.altura(x, z - passo) - c.altura(x, z + passo)).normalize(); return q.setFromUnitVectors(CIMA, normal); };

  return {
    renderer, camera,
    medir(l: number, a: number, dpr: number, nivel: number) { renderer.setPixelRatio(dpr); renderer.setSize(l, a, false); camera.aspect = l / a; camera.fov = a > l ? 62 : 48; camera.updateProjectionMatrix(); uCorte.value = (leve ? 75 : 150) * [1, .9, .8, .65, .5][nivel]!; ultimaVista.p.x = 1e9; },
    /** Troca o buraco. As sombras do campo saem uma vez so: o sol nao anda. */
    montar(c: Campo, a: Arvores, buraco = 1) {
      velhos.push(...soltar); soltar = []; cena.remove(grupo); grupo = new T.Group(); cena.add(grupo); campo = c; arvores = a; const { cores } = a, { nx, nz, x0, z0 } = c.dados;
      uCeu.baixo.value.set(cores.sky); uNevoa.cor.value.set(cores.sky); uBorda.value.set(cores.sky); (cena.fog as T.Fog).color.set(cores.sky); sol.color.set(cores.sunColor); uSolCor.value.set(cores.sunColor); uCeu.brilho.value.set(cores.sunColor); luz.groundColor.set('#777855').lerp(new T.Color(cores.volta), .5); tingirSombra(cores.sombra); renderer.toneMappingExposure = cores.exposicao;
      const alto = Math.max(34, Math.min(52, cores.sun + 12)) * Math.PI / 180; uSol.value.set(Math.cos(alto) * .8, Math.sin(alto), Math.cos(alto) * .6).normalize();
      const tCor = chaoPerto(c, cores); morros(c, cores); agua(c, cores, tCor); mata(c, a);
      const meio = z0 + nz * PASSO / 2, alcance = Math.max(nx, nz) * PASSO / 2 + 10; sol.target.position.set(0, c.terreno(0, meio), meio); sol.position.copy(uSol.value).multiplyScalar(420).add(sol.target.position); sol.target.updateMatrixWorld(); const s = sol.shadow.camera; s.left = -alcance; s.right = alcance; s.top = alcance * .8; s.bottom = -alcance * .8; s.near = 60; s.far = 900; s.updateProjectionMatrix(); void x0;
      const b = c.bandeira, y = c.terreno(b.x, b.z); bandeira.position.set(b.x, y, b.z); pintarPano(buraco); for (const d of [cova, aro]) { d.quaternion.copy(deitar(b.x, b.z, .1)); d.scale.setScalar(.054); d.position.y = .002; }
      { const [tx, tz] = c.dados.tee; [-1, 1].forEach((l, i) => { const x = tx! + l * 1.7, z = tz! + .5, y = c.altura(x, z), [bolota, chao] = [marcos.children[i * 2]!, marcos.children[i * 2 + 1]!]; bolota.position.set(x, y + .055, z); chao.position.set(x + .02, y + .012, z + .02); chao.quaternion.copy(deitar(x, z)); chao.scale.setScalar(.09); }); }
      golfista.esconder(); sombraDele.visible = false; bando.length = 0; voando = []; gotas.count = 0; repartir(true); renderer.shadowMap.needsUpdate = true;
    },
    /** Ate onde a bandeira vai, ja crescida pela distancia. */
    get topo() { return bandeira.position.y + 2.5 * haste.scale.y; },
    /** O desenho da grama, que chega junto com o campo. */
    grama(g: Grama) { const t = uGrama.value; if (t.image.width === g.lado) return; t.dispose(); t.image = { data: g.dados, width: g.lado, height: g.lado }; t.needsUpdate = true; },
    get pronta() { return !!campo && !!arvores; },
    hasteDentro(x: boolean, ja = true) { fora = !x; if (ja) { haste.visible = x; haste.position.y = 0; } },
    /** De longe, a bandeira cresce um pouco, para dar para ver. */
    virarPano(x: number, z: number) { haste.rotation.y = Math.atan2(-z, x); },
    bola(x: number, y: number, z: number, visivel = true) { bola.visible = sombraBola.visible = visivel; const d = camera.position.distanceTo(v.set(x, y, z)), r = Math.max(.0214, d * .0066); bola.position.set(x, y - .0214 + r, z); bola.scale.setScalar(r); const chao = campo!.altura(x, z), alto = Math.max(0, y - chao); sombraBola.position.set(x, chao + .004, z); sombraBola.quaternion.copy(deitar(x, z, .1)); sombraBola.scale.setScalar(r * 1.25 + Math.min(.5, alto * .02)); },
    /** O rastro da bola: os ultimos pontos, do mais velho para o mais novo. */
    rastro(l: { x: number; y: number; z: number }[]) {
      rastro.visible = l.length > 1; if (!rastro.visible) return; const n = Math.min(N, l.length), de = l.length - n; let px = 0, pz = 1;
      for (let i = 0; i < N; i++) { const p = l[de + Math.min(n - 1, i)]!, k = l[de + Math.min(n - 1, i + 1)]!, dx = k.x - p.x, dy = k.y - p.y, dz = k.z - p.z; if (Math.abs(dx) + Math.abs(dz) + Math.abs(dy) > 1e-4) { v.set(dx, dy, dz).cross(esc.set(p.x - camera.position.x, p.y - camera.position.y, p.z - camera.position.z)).normalize(); px = v.x; pz = v.z; } const larg = Math.max(.012, esc.set(p.x, p.y, p.z).distanceTo(camera.position) * .0021) * (i / n), y = v.y * larg; fitaPos.set([p.x + px * larg, p.y + y, p.z + pz * larg, p.x - px * larg, p.y - y, p.z - pz * larg], i * 6); const a = Math.min(1, i / n) * .8; fitaCor.set([1, .92, .55, a, 1, .92, .55, a], i * 8); }
      fita.attributes.position!.needsUpdate = fita.attributes.color!.needsUpdate = true;
    },
    /** Bolinhas no chao mostrando a mira, e o anel de onde a bola deve cair. */
    mira(l: { x: number; z: number }[], anel: { x: number; z: number; r: number } | null) {
      const c = campo!; pontos.count = Math.min(80, l.length); for (let i = 0; i < pontos.count; i++) { const p = l[i]!, y = c.altura(p.x, p.z), d = camera.position.distanceTo(v.set(p.x, y, p.z)), r = Math.max(.012, d * .006); m.compose(v.set(p.x, y + .02 + d * .0012, p.z), deitar(p.x, p.z), esc.setScalar(r)); pontos.setMatrixAt(i, m); } pontos.instanceMatrix.needsUpdate = true; pontos.visible = pontos.count > 0;
      alvo.visible = !!anel; if (anel) { alvo.position.set(anel.x, c.altura(anel.x, anel.z) + .15, anel.z); alvo.quaternion.copy(deitar(anel.x, anel.z, 2)); alvo.scale.setScalar(anel.r); }
      facho.visible = !!anel && !deCima && Math.hypot(anel.x - bandeira.position.x, anel.z - bandeira.position.z) > anel.r; if (facho.visible) { facho.position.copy(alvo.position); const d = camera.position.distanceTo(facho.position); facho.scale.set(d * .0016, d * .07, d * .0016); }
    },
    /** Leva cada capivara ate o lugar que a partida diz, andando. `olho`: para onde as curiosas olham. */
    capivaras(l: Capivara[], t: number, dt: number, olho: { x: number; z: number }) {
      const c = campo!; while (bando.length > l.length) bando.pop(); l.forEach((k, i) => { bando[i] ??= { x: k.x, z: k.z, rumo: k.rumo, pulo: 0 }; });
      bichos.count = sombras.count = l.length; l.forEach((k, i) => {
        const b = bando[i]!, dx = k.x - b.x, dz = k.z - b.z, d = Math.hypot(dx, dz), anda = d > .05; let rumo = anda ? Math.atan2(dx, dz) : k.jeito === 'olha' ? Math.atan2(olho.x - b.x, olho.z - b.z) : k.rumo;
        if (anda) { const p = Math.min(d, dt * (d > 9 ? 5.5 : 1.7)); b.x += dx / d * p; b.z += dz / d * p; } b.pulo = Math.max(0, b.pulo - dt); rumo = Math.atan2(Math.sin(rumo - b.rumo), Math.cos(rumo - b.rumo)); b.rumo += rumo * Math.min(1, dt * 4);
        const senta = k.jeito === 'senta' && !anda, y = c.altura(b.x, b.z), salta = b.pulo > 0 ? Math.sin(b.pulo / .6 * Math.PI) * .35 : 0, come = !anda && k.jeito === 'pasta' ? Math.max(0, Math.sin(t * .7 + i * 2)) * .16 : 0; e.set(senta ? -.3 : come + (anda ? Math.sin(t * 9 + i) * .03 : Math.sin(t * 1.8 + i) * .012), b.rumo, anda ? Math.sin(t * 9 + i) * .05 : 0, 'YXZ');
        m.compose(v.set(b.x, y - (senta ? .1 : 0) - come * .1 + salta + (anda ? Math.abs(Math.sin(t * 9 + i)) * .03 : 0), b.z), q.setFromEuler(e), esc.setScalar(k.tamanho)); bichos.setMatrixAt(i, m); m.compose(v.set(b.x, y + .02, b.z), deitar(b.x, b.z), esc.set(.38 * k.tamanho, 1, .5 * k.tamanho)); sombras.setMatrixAt(i, m);
      }); bichos.instanceMatrix.needsUpdate = sombras.instanceMatrix.needsUpdate = true; bichos.boundingSphere = null;
    },
    /** A capivara que joga. Fica do lado esquerdo da mira; `perto`: em tela estreita ela encolhe, para nao tapar o jogo. */
    golfista: {
      por(b: { x: number; y: number; z: number }, mira: number, tipo: 'madeira' | 'ferro' | 'putter') { const c = campo!, escala = camera.aspect < 1 ? .92 : 1.12, x = b.x + Math.cos(mira) * .92 * escala, z = b.z - Math.sin(mira) * .92 * escala, y = c.altura(b.x, b.z), y2 = c.altura(x, z); golfista.por(b.x, y, b.z, mira, tipo, escala, Math.max(-.25, Math.min(.25, y2 - y))); sombraDele.visible = true; sombraDele.position.set(x, y2 + .01, z); sombraDele.quaternion.copy(deitar(x, z)); sombraDele.scale.set(.36 * escala, 1, .36 * escala); },
      esconder() { golfista.esconder(); sombraDele.visible = false; }, preparar: golfista.preparar, bater: golfista.bater, festejar: golfista.festejar, passar: golfista.passar,
    },
    /** Papel picado no buraco. */
    festa(x: number, y: number, z: number, quantas: number) { const CORES = ['#ffc933', '#ffffff', '#e0457b', '#5b3fa0', '#39b36b']; for (let i = 0; i < quantas; i++) { const a = Math.random() * 6.28, f = 1 + Math.random() * 1.6; voando.push({ p: new T.Vector3(x, y, z), v: new T.Vector3(Math.sin(a) * f, 3 + Math.random() * 2.6, Math.cos(a) * f), ate: 1.5 + Math.random(), r: .022 + Math.random() * .02, cor: new T.Color(CORES[i % CORES.length]), pesa: .55 }); } voando = voando.slice(-GOTAS); },
    pular(x: number, z: number) { let i = -1, d = 9; bando.forEach((b, k) => { const e = Math.hypot(b.x - x, b.z - z); if (e < d) { d = e; i = k; } }); if (i >= 0) bando[i]!.pulo = .6; },
    respingar(x: number, y: number, z: number, cor: string, forca: number, quantas = 18, tam = 1) { const tinta = new T.Color(cor); for (let i = 0; i < quantas; i++) { const a = Math.random() * 6.28, f = forca * (.3 + Math.random() * .7); voando.push({ p: new T.Vector3(x, y, z), v: new T.Vector3(Math.sin(a) * f * .5, f * (1 + Math.random()), Math.cos(a) * f * .5), ate: .7 + Math.random() * .5, r: (.02 + Math.random() * .035) * tam, cor: tinta, pesa: 1 }); } voando = voando.slice(-GOTAS); },
    /** Vista de cima: sem nevoa e com todas as arvores. */
    longe(x: boolean) { const f = cena.fog as T.Fog; if ((f.near > 1000) === x) return; f.near = x ? 2000 : PERTO_NEVOA; f.far = x ? 9000 : LONGE_NEVOA; uNevoa.faixa.value.set(f.near, f.far); deCima = x; uDeCima.value = x ? 1 : 0; ultimaVista.p.x = 1e9; },
    projetar(x: number, y: number, z: number) { v.set(x, y, z).project(camera); return { x: (v.x + 1) / 2, y: (1 - v.y) / 2, frente: v.z < 1 }; },
    desenhar(t: number, dt = 0, preparando = false) {
      if (!campo) return; tempo.value = t; camera.updateMatrixWorld(); if (renderer.shadowMap.needsUpdate) { renderer.render(cena, camera); } repartir(); ceu.position.copy(camera.position); if (fora && haste.visible) { haste.position.y += dt * 5; if (haste.position.y > 2.6) haste.visible = false; } haste.scale.setScalar(Math.max(1, Math.min(2.6, camera.position.distanceTo(bandeira.position) * .014)));
      for (const g of voando) { g.ate -= dt; g.v.y -= 9.8 * g.pesa * dt; if (g.pesa < 1) g.v.multiplyScalar(1 - dt * 1.4); g.p.addScaledVector(g.v, dt); } voando = voando.filter(g => g.ate > 0); gotas.count = voando.length; voando.forEach((g, i) => { m.makeScale(g.r, g.r, g.r).setPosition(g.p); gotas.setMatrixAt(i, m); gotas.setColorAt(i, g.cor); }); gotas.instanceMatrix.needsUpdate = true; gotas.instanceColor!.needsUpdate = true; renderer.render(cena, camera); if (velhos.length && !preparando) { for (const f of velhos) f(); velhos = []; }
    },
  };
}
