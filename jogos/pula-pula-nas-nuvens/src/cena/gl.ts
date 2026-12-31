// O desenhista do original: WebGL 2, formas geradas em codigo e todas as copias de cada forma pintadas de uma vez.
const { sin, cos, PI, hypot } = Math, T = PI * 2;
export type M = number[];
export interface Forma { vao: WebGLVertexArrayObject; copias: WebGLBuffer; n: number; dados: number[] }

const VERTICE = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 normal; layout(location=2) in mat4 model; layout(location=6) in vec3 tint;
uniform vec3 eye,right,up,forward; uniform vec2 lens; out vec3 col;
void main(){
 vec3 w=(model*vec4(p,1.)).xyz-eye; vec3 n=normalize(transpose(inverse(mat3(model)))*normal); float d=dot(w,forward);
 gl_Position=vec4(dot(w,right)*lens.x,dot(w,up)*lens.y,1.001*d-.20,d);
 float light=dot(n,normalize(vec3(-.5,1.,.45))); float rim=pow(1.-clamp(dot(n,-normalize(w)),0.,1.),3.);
 vec3 c=tint*(vec3(.76,.71,.83)+.32*light)+vec3(.067,.041,.09)+rim*.12;
 c+=.18*pow(max(0.,dot(n,normalize(normalize(vec3(-.5,1.,.45))-normalize(w)))),32.);
 col=mix(c,vec3(.76,.94,1.),smoothstep(27.,116.,d)*.98);
}`;
const FRAGMENTO = `#version 300 es
precision highp float;in vec3 col;out vec4 frag;void main(){frag=vec4(col,1.);}`;

export function matriz(x: number, y: number, z: number, a = 0, b = 0, c = 0): M {
  const A = cos(a), B = sin(a), C = cos(b), D = sin(b), E = cos(c), F = sin(c);
  return [A * E + B * D * F, C * F, -B * E + A * D * F, 0, -A * F + B * D * E, C * E, B * F + A * D * E, 0, B * C, -D, A * C, 0, x, y, z, 1];
}
function vezes(p: M, m: M): M { const o: M = []; for (let i = 0; i < 16; i += 4) for (let j = 0; j < 4; j++) o.push(p[j]! * m[i]! + p[j + 4]! * m[i + 1]! + p[j + 8]! * m[i + 2]! + p[j + 12]! * m[i + 3]!); return o; }

export function criarDesenhista(tela: HTMLCanvasElement) {
  const gl = tela.getContext('webgl2', { alpha: true, antialias: true })!;
  if (!gl) throw new Error('sem WebGL 2');
  const prog = gl.createProgram()!;
  for (const [tipo, fonte] of [[gl.VERTEX_SHADER, VERTICE], [gl.FRAGMENT_SHADER, FRAGMENTO]] as const) {
    const s = gl.createShader(tipo)!; gl.shaderSource(s, fonte); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)!); gl.attachShader(prog, s);
  }
  gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog)!);
  gl.useProgram(prog); gl.enable(gl.DEPTH_TEST);
  const u = Object.fromEntries(['eye', 'right', 'up', 'forward', 'lens'].map(n => [n, gl.getUniformLocation(prog, n)]));
  const formas: Forma[] = [], cores = new Map<number, [number, number, number]>();
  let raiz: M | null = null;

  function forma(vertices: number[]): Forma {
    const vao = gl.createVertexArray()!; gl.bindVertexArray(vao);
    const atributo = (i: number, n: number, passo: number, desvio: number, divisor: number) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, passo * 4, desvio * 4); gl.vertexAttribDivisor(i, divisor); };
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW); atributo(0, 3, 6, 0, 0); atributo(1, 3, 6, 3, 0);
    const copias = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, copias); for (let i = 0; i < 4; i++) atributo(i + 2, 4, 19, i * 4, 1); atributo(6, 3, 19, 16, 1);
    const f = { vao, copias, n: vertices.length / 6, dados: [] }; formas.push(f); return f;
  }
  function grade(saida: number[], n: number, m: number, f: (u: number, v: number) => number[]) {
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = f(i / n, j / m), b = f((i + 1) / n, j / m), c = f((i + 1) / n, (j + 1) / m), d = f(i / n, (j + 1) / m); saida.push(...a, ...b, ...c, ...a, ...c, ...d); }
  }
  function torno(n: number, m: number, f: (v: number) => [number, number, number, number]) {
    const saida: number[] = []; grade(saida, n, m, (a, v) => { const [r, y, nr, ny] = f(v); return [r * cos(T * a), y, r * sin(T * a), nr * cos(T * a), ny, nr * sin(T * a)]; }); return forma(saida);
  }
  const esfera = (n: number) => torno(n, n / 2, v => { const a = PI * (v - .5); return [cos(a), sin(a), cos(a), sin(a)]; });
  function cubo(r: number) {
    const saida: number[] = [];
    for (let i = 0; i < 3; i++) for (const lado of [-1, 1]) grade(saida, r ? 7 : 1, r ? 7 : 1, (a, b) => {
      const eixo = (x: number) => r ? [-.5, -.5 + r * .4, -.5 + r * .8, -.5 + r, .5 - r, .5 - r * .8, .5 - r * .4, .5][Math.round(x * 7)]! : x - .5;
      const p = [eixo(a), eixo(b), lado * .5]; for (let j = 0; j < i; j++) p.unshift(p.pop()!);
      const q = p.map(x => Math.max(r - .5, Math.min(.5 - r, x))), n = p.map((x, j) => x - q[j]!); if (!r) n[(2 + i) % 3] = lado;
      const l = hypot(...n); return [...q.map((x, j) => x + r * n[j]! / l), ...n.map(x => x / l)];
    });
    return forma(saida);
  }
  const lados: number[] = [];
  grade(lados, 32, 1, (a, v) => [cos(T * a), v - .5, sin(T * a), cos(T * a), 0, sin(T * a)]);
  for (const k of [-1, 1]) grade(lados, 32, 1, (a, v) => [v * cos(T * a), k * .5, v * sin(T * a), 0, k, 0]);
  const formasProntas = {
    bola: esfera(24), conta: esfera(12), aro: torno(32, 10, v => [1 + .115 * cos(T * v), .115 * sin(T * v), cos(T * v), sin(T * v)]),
    tubo: forma(lados), caixa: cubo(0), almofada: cubo(.14),
  };
  return {
    ...formasProntas,
    por(f: Forma, cor: number, x: number, y: number, z: number, w: number, h = w, d = w, a = 0, b = 0, c = 0) {
      let m = matriz(x, y, z, a, b, c); if (raiz) m = vezes(raiz, m);
      for (let i = 0; i < 3; i++) { m[i]! *= w; m[4 + i]! *= h; m[8 + i]! *= d; }
      let rgb = cores.get(cor); if (!rgb) cores.set(cor, rgb = [(cor >> 16) / 255, ((cor >> 8) & 255) / 255, (cor & 255) / 255]);
      f.dados.push(...m, ...rgb);
    },
    grupo(x: number, y: number, z: number, a: number, b: number, c: number, fazer: () => void) {
      const antes: M | null = raiz, m = matriz(x, y, z, a, b, c); raiz = antes ? vezes(antes, m) : m; fazer(); raiz = antes;
    },
    medir(largura: number, altura: number, escala: number) {
      const w = Math.round(largura * escala), h = Math.round(altura * escala);
      if (tela.width !== w || tela.height !== h) { tela.width = w; tela.height = h; gl.viewport(0, 0, w, h); }
    },
    /** Pinta tudo o que foi posto desde a ultima vez, visto de (x, y, z) olhando para (ax, ay, az). */
    pintar(x: number, y: number, z: number, ax: number, ay: number, az: number, lente = 1.65) {
      const razao = tela.width / tela.height, a = Math.atan2(ax - x, z - az), b = Math.atan2(ay - y, hypot(ax - x, z - az));
      gl.uniform3f(u.eye!, x, y, z); gl.uniform3f(u.right!, cos(a), 0, sin(a)); gl.uniform3f(u.forward!, sin(a) * cos(b), sin(b), -cos(a) * cos(b)); gl.uniform3f(u.up!, -sin(a) * sin(b), cos(b), cos(a) * sin(b));
      gl.uniform2f(u.lens!, lente / razao, lente);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      for (const f of formas) if (f.dados.length) { gl.bindVertexArray(f.vao); gl.bindBuffer(gl.ARRAY_BUFFER, f.copias); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(f.dados), gl.DYNAMIC_DRAW); gl.drawArraysInstanced(gl.TRIANGLES, 0, f.n, f.dados.length / 19); f.dados.length = 0; }
    },
  };
}
export type Desenhista = ReturnType<typeof criarDesenhista>;
