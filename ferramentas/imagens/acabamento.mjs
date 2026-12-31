// O acabamento das imagens do portal: um shader leve por cima da foto tirada do jogo. Roda só aqui, na hora de fazer a imagem: o site e os jogos não ficam mais pesados.
// Brilho em volta do que já é claro, um pouco de contraste, cor mais viva onde ela é fraca, nitidez e cantos mais escuros. De leve: a foto precisa parecer com o jogo.
const PADRAO = { brilho: .3, contraste: .12, cor: .2, nitidez: .3, cantos: .14, luz: 1 };
/** Os jogos em que o padrão passa do ponto, ou que pedem mais luz. */
const DE_CADA = {
  'vida-na-ilha': { brilho: .08, contraste: .06, cor: .1, nitidez: .1, cantos: .06 },
  'monstro-guloso': { brilho: .1, contraste: .05, cor: .05, nitidez: .15, cantos: .08 },
  'axolote-na-tinta': { brilho: .12, contraste: .08, cor: .05, cantos: .1 },
  'manobras-na-neve': { brilho: .1, contraste: .16 },
  'rali-na-chuva': { luz: 1.18, brilho: .22 },
  'robos-no-subsolo': { luz: 1.22, brilho: .45 },
  'golfe-das-capivaras': { luz: 1.08, brilho: .12, contraste: .06, cor: .05, cantos: .08 },
  'pula-pula-nas-nuvens': { brilho: .12, contraste: .06, cor: .08, cantos: .06 },
  'skate-no-expediente': { brilho: .08, contraste: .06, cor: .06, nitidez: .2, cantos: .06 },
  'pedra-no-rio': { brilho: .03, contraste: .06, cor: .08, nitidez: .2, cantos: .08 },
  'pingue-pongue-relampago': { brilho: .08, contraste: .06, cor: .08, nitidez: .2, cantos: .08 },
  'rei-cansado': { brilho: .04, contraste: .06, cor: .06, nitidez: .2, cantos: .12 },
  'xadrez-de-caderno': { brilho: .02, contraste: .05, cor: .06, nitidez: .2, cantos: .08 },
  'cata-certo': { brilho: .02, contraste: .05, cor: .06, nitidez: .2, cantos: .08 },
  'sapo-estagiario': { brilho: .06, contraste: .08, cor: .1, nitidez: .2, cantos: .1 },
  'trinca-do-toto': { brilho: .14, contraste: .08, cor: .08, cantos: .08 },
  'sinuca-do-caramelo': { luz: 1.22, brilho: .15, cantos: .08 },
  'basquete-no-terraco': { brilho: .16, contraste: .08, cor: .08, cantos: .1 },
};
const naPagina = async ([b, w, h, q, a]) => {
  const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode();
  // Reduz antes, com calma, e o shader trabalha já no tamanho final.
  const r = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = r.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, w, h);
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false }); if (!g) throw new Error('acabamento: o navegador nao abriu o WebGL 2');
  const peca = (tipo, codigo) => { const s = g.createShader(tipo); g.shaderSource(s, codigo); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(s)); return s; };
  const programa = codigo => { const p = g.createProgram(); g.attachShader(p, peca(g.VERTEX_SHADER, '#version 300 es\nout vec2 v;void main(){v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0,1);}')); g.attachShader(p, peca(g.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;in vec2 v;out vec4 o;' + codigo)); g.linkProgram(p); return p; };
  const textura = (W, H, fonte) => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); if (fonte) { g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, fonte); } else g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, W, H, 0, g.RGBA, g.UNSIGNED_BYTE, null); for (const [k, n] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, n); return t; };
  const passar = (p, entradas, saida, W, H, valores = {}) => { g.useProgram(p); g.bindFramebuffer(g.FRAMEBUFFER, saida ? f : null); if (saida) g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, saida, 0); g.viewport(0, 0, W, H); entradas.forEach((t, n) => { g.activeTexture(g.TEXTURE0 + n); g.bindTexture(g.TEXTURE_2D, t); g.uniform1i(g.getUniformLocation(p, 't' + n), n); }); for (const [k, n] of Object.entries(valores)) { const u = g.getUniformLocation(p, k); if (Array.isArray(n)) g.uniform2f(u, ...n); else g.uniform1f(u, n); } g.drawArrays(g.TRIANGLES, 0, 3); };
  const f = g.createFramebuffer(), W = Math.ceil(w / 4), H = Math.ceil(h / 4), foto = textura(w, h, r), A = textura(W, H), B = textura(W, H);
  const claro = programa('uniform sampler2D t0;void main(){vec3 c=texture(t0,v).rgb;float l=dot(c,vec3(.2126,.7152,.0722)),m=max(c.r,max(c.g,c.b));o=vec4(c*smoothstep(.72,1.,mix(l,m,.5)),1);}');
  const borra = programa('uniform sampler2D t0;uniform vec2 d;void main(){vec3 s=vec3(0);float n=0.;for(int i=-12;i<=12;i++){float k=exp(-float(i*i)/50.);s+=texture(t0,v+d*float(i)).rgb*k;n+=k;}o=vec4(s/n,1);}');
  const junta = programa(`uniform sampler2D t0,t1;uniform vec2 px;uniform float brilho,contraste,cor,nitidez,cantos,luz;
    float L(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
    void main(){vec3 c=texture(t0,v).rgb;
      vec3 e=(texture(t0,v+vec2(px.x,0)).rgb+texture(t0,v-vec2(px.x,0)).rgb+texture(t0,v+vec2(0,px.y)).rgb+texture(t0,v-vec2(0,px.y)).rgb)*.25;
      c+=clamp((L(c)-L(e))*nitidez*2.,-.07,.07);
      c=pow(clamp(c,0.,1.),vec3(1./luz));
      c=mix(c,c*c*(3.-2.*c),contraste);
      float l=L(c),s=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));
      c=mix(vec3(l),c,1.+cor*(1.-s));
      vec3 b=texture(t1,v).rgb*brilho;c=1.-(1.-clamp(c,0.,1.))*(1.-b);
      vec2 q=v-.5;c*=1.-cantos*smoothstep(.28,.85,length(q*vec2(1.,.86))*1.25);
      o=vec4(clamp(c,0.,1.),1);}`);
  const lado = Math.max(w, h) / 1600;
  passar(claro, [foto], A, W, H); for (let n = 0; n < 2; n++) { passar(borra, [A], B, W, H, { d: [lado * (1 + n) / W, 0] }); passar(borra, [B], A, W, H, { d: [0, lado * (1 + n) / H] }); }
  passar(junta, [foto, A], null, w, h, { px: [1 / w, 1 / h], ...a });
  return c.toDataURL('image/' + (q === 1 ? 'png' : 'webp'), q).split(',')[1];
};
/**
 * Passa o acabamento em uma foto e devolve o arquivo pronto. `nav`: o navegador aberto; a conta vai em uma folha em branco, porque o jogo aberto pesa e tem regras proprias.
 * png: a foto, em base64. q: a qualidade do webp; 1 devolve png.
 */
export async function acabar(nav, png, id, [w, h], q = .8, ajuste = {}) {
  const f = await nav.newPage();
  try { return Buffer.from(await f.evaluate(naPagina, [png, w, h, q, { ...PADRAO, ...DE_CADA[id], ...ajuste }]), 'base64'); } finally { await f.close(); }
}
