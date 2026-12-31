// O pincel: junta tudo o que aparece em um lote so e manda para a placa de video de uma vez. Os desenhos sao os SVG de Rufus Crush, de Brandon Hoult (MIT),
// passados para uma folha unica quando o jogo abre. Tres jeitos de pintar, no mesmo lote: normal, luz (soma no que ja esta na tela) e brilho (o reflexo que cruza as pecas).
const FOLHA_L = 2048, FOLHA_A = 1024, FOLGA = 6, LIMITE = 4000;
const brutos = import.meta.glob<string>('../arte/*.svg', { query: '?raw', import: 'default', eager: true });
const cenarios = import.meta.glob<string>('../arte/cenarios/*.svg', { query: '?raw', import: 'default' });

/** Uma figura da folha. `l` e `a` sao o tamanho em pontos; `v*` e a janela em que foi desenhada, que diz onde cada parte do Toto se encaixa. */
export interface Fig { u0: number; v0: number; u1: number; v1: number; l: number; a: number; vx: number; vy: number; vl: number; va: number }
export const NORMAL = 0, LUZ = 1, BRILHO = 2;
export const BRANCO = 0xffffff;

export const misturar = (a: number, b: number, t: number): number => {
  const k = Math.min(1, Math.max(0, t)), c = (s: number) => { const x = a >> s & 255, y = b >> s & 255; return Math.round(x + (y - x) * k); };
  return c(16) << 16 | c(8) << 8 | c(0);
};
export const iluminar = (cor: number, luz: number): number => { const c = (s: number) => Math.round((cor >> s & 255) * (luz >> s & 255) / 255); return c(16) << 16 | c(8) << 8 | c(0); };

const imagem = async (svg: string): Promise<HTMLImageElement> => { const i = new Image(); i.src = 'data:image/svg+xml,' + encodeURIComponent(svg); await i.decode(); return i; };
/** Endereco do desenho, para o placar em HTML. */
export const enderecoDe = (nome: string): string => 'data:image/svg+xml,' + encodeURIComponent(brutos[`../arte/${nome}.svg`]!);

/** Junta os SVG em um so, arrumados em prateleiras: um arquivo unico abre bem mais rapido que sessenta. */
function arrumar() {
  const l = Object.entries(brutos).map(([caminho, svg]) => {
    const nome = caminho.slice(caminho.lastIndexOf('/') + 1, -4), abre = svg.match(/<svg[^>]*>/)![0], n = (a: string) => Number(abre.match(new RegExp(` ${a}="([\\d.]+)"`))![1]);
    const k = /_(run|swim)/.test(nome) ? .8 : 1; // aparecem pequenos, e assim tudo cabe na folha
    return { nome, svg, abre, l: Math.round(n('width') * k), a: Math.round(n('height') * k), v: abre.match(/viewBox="([^"]+)"/)![1]!.split(' ').map(Number) as [number, number, number, number] };
  }).sort((p, q) => q.a - p.a || q.l - p.l || (p.nome < q.nome ? -1 : 1));
  const figs: Record<string, Fig> = {}; let x = FOLGA, y = FOLGA, alto = 0, tudo = '';
  l.forEach((d, i) => {
    if (x + d.l + FOLGA > FOLHA_L) { x = FOLGA; y += alto + FOLGA; alto = 0; }
    alto = Math.max(alto, d.a); if (y + d.a + FOLGA > FOLHA_A) throw new Error('a folha de desenhos encheu');
    const dentro = d.svg.slice(d.svg.indexOf(d.abre) + d.abre.length, d.svg.lastIndexOf('</svg>')).replace(/ id="/g, ` id="f${i}-`).replace(/url\(#/g, `url(#f${i}-`);
    tudo += `<svg x="${x}" y="${y}" width="${d.l}" height="${d.a}" viewBox="${d.v.join(' ')}">${dentro}</svg>`;
    figs[d.nome] = { u0: x / FOLHA_L, v0: y / FOLHA_A, u1: (x + d.l) / FOLHA_L, v1: (y + d.a) / FOLHA_A, l: d.l, a: d.a, vx: d.v[0], vy: d.v[1], vl: d.v[2], va: d.v[3] };
    x += d.l + FOLGA;
  });
  return { figs, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${FOLHA_L}" height="${FOLHA_A}">${tudo}</svg>` };
}

const VERTICE = `attribute vec2 onde;attribute vec2 uv;attribute vec4 cor;attribute float modo;uniform vec2 tela;varying vec2 p;varying vec4 c;varying vec2 m;
void main(){gl_Position=vec4(onde.x/tela.x*2.-1.,1.-onde.y/tela.y*2.,0.,1.);p=uv;c=vec4(cor.rgb*cor.a,cor.a);m=vec2(modo==1.?1.:0.,modo==2.?1.:0.);}`;
const PONTO = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 p;varying vec4 c;varying vec2 m;uniform sampler2D folha;uniform vec3 faixa;
void main(){vec4 t=texture2D(folha,p,-.6);vec4 r=vec4(t.rgb*c.rgb,t.a*c.a);
if(m.y>.5)r.rgb+=(1.-smoothstep(0.,faixa.y,abs(gl_FragCoord.x-gl_FragCoord.y*.6-faixa.x)))*faixa.z*r.a;
gl_FragColor=vec4(r.rgb,r.a*(1.-m.x));}`;

export async function criarPincel(tela: HTMLCanvasElement) {
  const gl = tela.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('sem WebGL');
  const { figs, svg } = arrumar(), folha = document.createElement('canvas'); folha.width = FOLHA_L; folha.height = FOLHA_A; folha.getContext('2d')!.drawImage(await imagem(svg), 0, 0, FOLHA_L, FOLHA_A);

  const obra = gl.createProgram()!; for (const [tipo, texto] of [[gl.VERTEX_SHADER, VERTICE], [gl.FRAGMENT_SHADER, PONTO]] as const) { const s = gl.createShader(tipo)!; gl.shaderSource(s, texto); gl.compileShader(s); gl.attachShader(obra, s); }
  gl.linkProgram(obra); if (!gl.getProgramParameter(obra, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('o pincel nao montou: ' + gl.getProgramInfoLog(obra)); gl.useProgram(obra);
  const uTela = gl.getUniformLocation(obra, 'tela'), uFaixa = gl.getUniformLocation(obra, 'faixa');
  // Cada canto: lugar, ponto da folha, cor e jeito de pintar. 24 bytes.
  const dados = new ArrayBuffer(LIMITE * 4 * 24), F = new Float32Array(dados), U = new Uint32Array(dados), indices = new Uint16Array(LIMITE * 6); for (let i = 0; i < LIMITE; i++) indices.set([0, 1, 2, 0, 2, 3].map(k => k + i * 4), i * 6);
  const lote = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, lote); gl.bufferData(gl.ARRAY_BUFFER, dados.byteLength, gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
  ([['onde', 2, gl.FLOAT, 0], ['uv', 2, gl.FLOAT, 8], ['cor', 4, gl.UNSIGNED_BYTE, 16], ['modo', 1, gl.FLOAT, 20]] as const).forEach(([nome, n, tipo, em]) => { const a = gl.getAttribLocation(obra, nome); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, n, tipo, tipo === gl.UNSIGNED_BYTE, 24, em); });
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  function textura(de: TexImageSource, menores: boolean) {
    const t = gl!.createTexture(); gl!.bindTexture(gl!.TEXTURE_2D, t); gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, de); const p = (a: number, b: number) => gl!.texParameteri(gl!.TEXTURE_2D, a, b);
    p(gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE); p(gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE); p(gl!.TEXTURE_MAG_FILTER, gl!.LINEAR); p(gl!.TEXTURE_MIN_FILTER, menores ? gl!.LINEAR_MIPMAP_LINEAR : gl!.LINEAR); if (menores) gl!.generateMipmap(gl!.TEXTURE_2D); return t;
  }
  const daFolha = textura(folha, true), cheio = figs.tile!, cu = (cheio.u0 + cheio.u1) / 2, cv = (cheio.v0 + cheio.v1) / 2; folha.width = folha.height = 0;

  let n = 0, modo = NORMAL, larg = 1, alt = 1, fundo: WebGLTexture | null = null, fundoL = 1, fundoA = 1, qual = '', pedido = 0;
  const cor32 = (cor: number, a: number) => (Math.round(Math.min(1, a) * 255) << 24 | (cor & 255) << 16 | cor & 0xff00 | cor >> 16 & 255) >>> 0;
  function despejar(t: WebGLTexture | null) { if (!n) return; gl!.bindTexture(gl!.TEXTURE_2D, t); gl!.bufferSubData(gl!.ARRAY_BUFFER, 0, F.subarray(0, n * 24)); gl!.drawElements(gl!.TRIANGLES, n * 6, gl!.UNSIGNED_SHORT, 0); n = 0; }
  function canto(i: number, x: number, y: number, u: number, v: number, c: number) { F[i] = x; F[i + 1] = y; F[i + 2] = u; F[i + 3] = v; U[i + 4] = c; F[i + 5] = modo; }
  function caixa(x: number, y: number, l: number, a: number, u0: number, v0: number, u1: number, v1: number, cima: number, baixo: number) {
    if (n >= LIMITE) despejar(daFolha); const i = n++ * 24; canto(i, x, y, u0, v0, cima); canto(i + 6, x + l, y, u1, v0, cima); canto(i + 12, x + l, y + a, u1, v1, baixo); canto(i + 18, x, y + a, u0, v1, baixo);
  }
  return {
    figs, gl,
    get temFundo() { return !!fundo; },
    comecar(l: number, a: number, t: number, brilha: boolean) {
      larg = l; alt = a; n = 0; modo = NORMAL; gl.viewport(0, 0, tela.width, tela.height); gl.uniform2f(uTela, larg, alt);
      // O reflexo atravessa a tela a cada 4,6 segundos.
      const L = tela.width, A = tela.height, meia = .1 * L, k = t % 4.6; gl.uniform3f(uFaixa, brilha && k < 1 ? -.6 * A - meia + (L + .6 * A + 2 * meia) * k : -1e6, meia, .45);
    },
    terminar() { despejar(daFolha); },
    /** Tudo o que for pintado daqui em diante usa este jeito. */
    jeito(m: number) { modo = m; },
    /** A figura com o meio em (x, y). */
    fig(f: Fig, x: number, y: number, l: number, a: number, giro = 0, cor = BRANCO, forca = 1, espelho = false) {
      if (forca <= .003 || Math.abs(l) < .01 || Math.abs(a) < .01) return; if (n >= LIMITE) despejar(daFolha);
      const s = Math.sin(giro), c = Math.cos(giro), hx = l / 2 * c, hy = l / 2 * s, wx = -a / 2 * s, wy = a / 2 * c, q = cor32(cor, forca), i = n++ * 24, u0 = espelho ? f.u1 : f.u0, u1 = espelho ? f.u0 : f.u1;
      canto(i, x - hx - wx, y - hy - wy, u0, f.v0, q); canto(i + 6, x + hx - wx, y + hy - wy, u1, f.v0, q); canto(i + 12, x + hx + wx, y + hy + wy, u1, f.v1, q); canto(i + 18, x - hx + wx, y - hy + wy, u0, f.v1, q);
    },
    /** A figura inteira dentro de um quadrado, sem esticar. */
    cabe(f: Fig, x: number, y: number, lado: number, giro = 0, cor = BRANCO, forca = 1) { const k = lado / Math.max(f.l, f.a); this.fig(f, x, y, f.l * k, f.a * k, giro, cor, forca); },
    /** Painel que estica: os cantos guardam a forma. `de` e o canto na figura, `para` e o canto na tela. */
    nove(f: Fig, x: number, y: number, l: number, a: number, de: number, para: number, cor = BRANCO, forca = 1) {
      if (forca <= .003 || l <= 0 || a <= 0) return; const d = Math.min(para, l / 2, a / 2), q = cor32(cor, forca), ku = (f.u1 - f.u0) / f.l, kv = (f.v1 - f.v0) / f.a;
      const u = [f.u0, f.u0 + de * ku, f.u1 - de * ku, f.u1], v = [f.v0, f.v0 + de * kv, f.v1 - de * kv, f.v1], X = [x, x + d, x + l - d, x + l], Y = [y, y + d, y + a - d, y + a];
      for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const w = X[i + 1]! - X[i]!, h = Y[j + 1]! - Y[j]!; if (w > 0 && h > 0) caixa(X[i]!, Y[j]!, w, h, u[i]!, v[j]!, u[i + 1]!, v[j + 1]!, q, q); }
    },
    degrade(x: number, y: number, l: number, a: number, cima: number, forcaCima: number, baixo = cima, forcaBaixo = forcaCima) { caixa(x, y, l, a, cu, cv, cu, cv, cor32(cima, forcaCima), cor32(baixo, forcaBaixo)); },
    /** O cenario cobre a caixa sem esticar, com o chao inteiro. */
    cenario(x: number, y: number, l: number, a: number, luz: number) {
      if (!fundo) return; despejar(daFolha); const k = Math.max(l / fundoL, a / fundoA), du = l / k / fundoL, dv = a / k / fundoA, q = cor32(luz, 1); caixa(x, y, l, a, .5 - du / 2, 1 - dv, .5 + du / 2, 1, q, q); despejar(fundo);
    },
    /** Prepara o cenario no tamanho em que vai aparecer. Enquanto nao fica pronto, o anterior continua. */
    async trocarCenario(nome: string, l: number, a: number, nitidez: number) {
      const largura = Math.min(2048, Math.max(512, Math.ceil(Math.max(l, a * 2) * nitidez / 256) * 256)), chave = `${nome} ${largura}`; if (chave === qual) return; qual = chave; const meu = ++pedido;
      const i = await imagem((await cenarios[`../arte/cenarios/${nome}.svg`]!()).replace(/width="\d+" height="\d+"/, `width="${largura}" height="${largura / 2}"`)); if (meu !== pedido || gl.isContextLost()) return;
      const c = document.createElement('canvas'); c.width = largura; c.height = largura / 2; c.getContext('2d')!.drawImage(i, 0, 0, largura, largura / 2); if (fundo) gl.deleteTexture(fundo); fundo = textura(c, false); fundoL = largura; fundoA = largura / 2; c.width = c.height = 0;
    },
  };
}
export type Pincel = Awaited<ReturnType<typeof criarPincel>>;
