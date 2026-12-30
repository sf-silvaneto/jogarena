// O desenho de Sunset Hoops (GPTGames), Copyright (c) 2023 Tobias Müller, licenca MIT: a quadra, a cidade, a cesta, a rede e a bola, em WebGL proprio.
// Mudamos: a nitidez vem de fora (medir), as caixas-d'agua azuis nos predios e a conta de cada quadro, que so refaz a rede quando ela se mexe.
// Tudo em metros, no mesmo lugar da fisica.
import { Hoops } from "./regras.js";
export function criarCena(canvas) {
  const gl = canvas.getContext("webgl", { antialias: true, alpha: false, powerPreference: "high-performance" });
  if (!gl) return null;
  const vs = `
 attribute vec3 pos,normal,color;
 attribute float surface;
 uniform vec3 eye,right,up,forward,ball;
 uniform vec2 lens;
 uniform float spin;
 varying vec3 p,n,c,local;
 varying float material;
 void main(){
   p=pos;n=normal;c=color;material=surface;local=normal;
   if(surface==3.){
 float a=cos(spin),b=sin(spin);
 mat3 rot=mat3(1.,0.,0.,0.,a,b,0.,-b,a);
 n=rot*normal;p=ball+rot*pos;
   }
   vec3 d=p-eye;
   float z=dot(d,forward);
   gl_Position=vec4(dot(d,right)*lens.x,dot(d,up)*lens.y,z*1.0004-.08002,z);
 }`;
  const derivatives = gl.getExtension("OES_standard_derivatives");
  const fs =
    (derivatives
      ? "#extension GL_OES_standard_derivatives : enable\n#define AA\n"
      : "") +
    `
 precision highp float;
 varying vec3 p,n,c,local;
 varying float material;
 uniform vec3 eye,ball;
 float noise(vec2 q){vec3 a=fract(vec3(q.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
 float band(float a,float w){
 #ifdef AA
   float blur=max(.001,.6*fwidth(a));
 #else
   float blur=.008;
 #endif
   return 1.-smoothstep(w-blur,w+blur,abs(a));
 }
 void main(){
   float mat=floor(material+0.5);vec3 N=normalize(n),V=normalize(eye-p);
   vec3 sun=normalize(vec3(-.648,.218,-1.));
   float dist=length(eye-p);
   float light=max(dot(N,sun),0.);
   float edge=pow(1.-abs(dot(N,V)),3.);
   vec3 col=c*(.74+.12*N.y+.38*light);
   float alpha=1.;
   if(mat==1.){
 float h=max(0.,-V.y),r=length(V+sun);
 col=mix(vec3(1.,.72,.38),vec3(.94,.33,.36),smoothstep(.0,.32,h));
 col=mix(col,vec3(.22,.15,.37),smoothstep(.23,.63,h));
 vec2 cloud=vec2(V.x*7.,(V.y+.025*sin(V.x*13.))*85.);vec2 cloudUV=smoothstep(vec2(0.),vec2(1.),fract(cloud));vec2 cell=floor(cloud);float streak=mix(mix(noise(cell),noise(cell+vec2(1.,0.)),cloudUV.x),mix(noise(cell+vec2(0.,1.)),noise(cell+vec2(1.,1.)),cloudUV.x),cloudUV.y);
 col+=vec3(.12,.071,.036)*smoothstep(.59,1.,streak)*(1.-smoothstep(.1,.5,h));
 col+=vec3(.48,.33,.08)*exp(-r*7.);
 col=mix(vec3(1.,.97,.69),col,smoothstep(.071,.074,r));
   }else if(mat==2.){
 vec2 q=p.xz;
 col=mix(vec3(.12,.22,.295),vec3(.56,.22,.19),step(abs(q.x),2.42)*step(q.y,4.2));
 float paint=max(band(abs(q.x)-2.42,.022)*step(q.y,4.2),band(q.y-4.2,.025)*step(abs(q.x),2.42));
 paint=max(paint,band(length(q-vec2(0.,4.2))-1.8,.022));
 paint=max(paint,band(length(q)-1.24,.024)*step(.0,q.y));
 paint=max(paint,band(q.y+1.3,.03));
 paint=max(paint,band(length(q)-6.75,.026));
 col=mix(col,vec3(.98,.80,.62),paint);
 col+=vec3(.49,.21,.10)*pow(max(0.,dot(normalize(vec3(-V.x,V.y,-V.z)),sun)),12.);
 col+=.022*(noise(floor(q*96.))-.5);
 col*=1.-.52*exp(-dot(q-ball.xz,q-ball.xz)/(.037+ball.y*.12))/(1.+ball.y);
 if(abs(q.x-.34*(q.y+1.4))<.095&&q.y> -1.5)col*=.57;
   }else if(mat==3.){
 vec3 a=normalize(local);
 a.xy=mat2(.91,.4146,-.4146,.91)*a.xy; float seam=min(abs(a.y),min(abs(a.x),abs(abs(a.z)-.59-.21*a.x*a.x)));
 float dots=length(fract(vec2(atan(a.x,a.z)*30.,asin(clamp(a.y,-1.,1.))*29.)/3.14159)-.5);
 vec3 leather=vec3(1.,.35,.055)*(.91+.15*smoothstep(.12,.36,dots));
 col=mix(vec3(.11,.055,.07),leather,smoothstep(.012,.026,seam));
 col*=.55+.58*max(0.,dot(N,normalize(vec3(-.45,.78,.62))));
 col+=vec3(1.,.53,.14)*edge*(.23+light);
   }else if(mat==4.){
 vec2 grid=vec2(p.x+p.z,p.y*.78)*9.;
 vec2 wire=abs(fract(vec2(grid.x+grid.y,grid.x-grid.y))-.5);
 col=vec3(.15,.105,.18);
 #ifdef AA
 float blur=max(.006,.55*fwidth(grid.x+grid.y));
 alpha=.5*min(1.,.075/blur)*(1.-smoothstep(.038-blur,.038+blur,min(wire.x,wire.y)));
 #else
 alpha=.42*(1.-smoothstep(.01,.08,min(wire.x,wire.y)));
 #endif
   }else if(mat==5.){
 col=mix(vec3(.15,.12,.23),vec3(.96,.54,.36),.23+edge*.4);
 alpha=.82;
   }else if(mat==6.){
 col=c;
   }else if(mat==7.){
 col=c*(.93+.26*light)+vec3(.21,.11,.08)*edge;
   }
   if(mat!=1.)col=mix(col,vec3(.94,.45,.43),smoothstep(10.,78.,dist)*.88);
   if(mat==1.||dist>10.){
 for(int i=0;i<2;i++){
   vec3 lamp=vec3(i==0?-4.45:4.45,5.25,-2.6);
   vec3 delta=(eye-lamp)-V*dot(eye-lamp,V);
   col+=vec3(.27,.19,.09)*exp(-dot(delta,delta)*.94);
 }
   }
   gl_FragColor=vec4(col+.006*(noise(gl_FragCoord.xy)-.5),alpha);
 }`;
  const program = gl.createProgram();
  for (const [type, src] of [
    [gl.VERTEX_SHADER, vs],
    [gl.FRAGMENT_SHADER, fs],
  ]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const U = {};
  for (const key of [
    "eye",
    "forward",
    "right",
    "up",
    "ball",
    "lens",
    "spin",
  ])
    U[key] = gl.getUniformLocation(program, key);
  const attrs = ["pos", "normal", "color", "surface"].map((k) =>
    gl.getAttribLocation(program, k),
  );
  const sub = (a, b) => a.map((v, i) => v - b[i]),
    unit = (a) => a.map((v) => v / Math.hypot(...a));
  const cross = ([x, y, z], [a, b, c]) => [
    y * c - z * b,
    z * a - x * c,
    x * b - y * a,
  ];
  const tau = Math.PI * 2;
  let vertices = [];
  function vertex(p, n, c, m) {
    vertices.push(...p, ...n, ...c, m);
  }
  function quad(a, b, c, d, color, m = 0) {
    const n = unit(cross(sub(b, a), sub(d, a)));
    for (const p of [a, b, c, c, d, a]) vertex(p, n, color, m);
  }
  function box(x, y, z, w, h, d, c, m = 0) {
    const pts = Array.from({ length: 8 }, (_, i) => [
      x + (i & 1 ? w : -w) / 2,
      y + (i & 2 ? h : -h) / 2,
      z + (i & 4 ? d : -d) / 2,
    ]);
    for (const f of [
      [4, 5, 7, 6],
      [1, 0, 2, 3],
      [2, 6, 7, 3],
      [0, 1, 5, 4],
      [0, 4, 6, 2],
      [5, 1, 3, 7],
    ])
      quad(...f.map((i) => pts[i]), c, m);
  }
  function tube(a, b, r, c, m = 0, sides = 7) {
    const w = unit(sub(b, a)),
      u = unit(cross(w, Math.abs(w[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])),
      v = cross(w, u);
    const point = (p, i) =>
      p.map(
        (x, j) =>
          x +
          r *
            (Math.cos((i * tau) / sides) * u[j] +
              Math.sin((i * tau) / sides) * v[j]),
      );
    for (let i = 0; i < sides; i++)
      quad(
        point(a, i),
        point(a, i + 1),
        point(b, i + 1),
        point(b, i),
        c,
        m,
      );
  }
  function upload(buf = gl.createBuffer()) {
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array(vertices),
      gl.STATIC_DRAW,
    );
    const batch = { buf, count: vertices.length / 10 };
    vertices = [];
    return batch;
  }
  function draw(batch) {
    gl.bindBuffer(gl.ARRAY_BUFFER, batch.buf);
    attrs.forEach((a, i) => {
      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(
        a,
        i === 3 ? 1 : 3,
        gl.FLOAT,
        false,
        40,
        i * 12,
      );
    });
    gl.drawArrays(gl.TRIANGLES, 0, batch.count);
  }
  const steel = [0.18, 0.13, 0.22],
    cream = [1, 0.94, 0.79],
    red = [1, 0.24, 0.055],
    ink = [0.105, 0.085, 0.16];
  box(0, 5, 0, 148, 125, 148, cream, 1);
  quad([-10, 0, -3], [-10, 0, 13], [10, 0, 13], [10, 0, -3], cream, 2);
  const random = Hoops.random(982), caixas = Hoops.random(77), azul = [0.13, 0.36, 0.66], azulClaro = [0.2, 0.47, 0.78];
  for (let row = 0; row < 3; row++) {
    for (let x = -62; x < 62;) {
      const w = 2 + random() * 4,
        z = -14 - row * 14 - random() * 5;
      const h = 1 + random() * (row * 4 + 3.1);
      const color = [
        0.22 + random() * 0.15,
        0.15 + random() * 0.11,
        0.29 + random() * 0.09,
      ];
      box(x, h - 13, z, w, 26, 3, color);
      box(x, h + 0.2, z, w * 0.62, 0.44, 2, color);
      if (random() < 0.36) tube([x, h, z], [x, h + 2.6, z], 0.05, ink);
      // Caixa-d'agua azul, como nos predios daqui. Tem sorteio proprio, para a cidade do original ficar igual.
      if (w > 2.6 && caixas() < 0.42) {
        const a = x - w * 0.36, r = 0.5, base = h + 0.16;
        tube([a, h, z + 0.4], [a, base, z + 0.4], r * 0.9, ink, 0, 16);
        tube([a, base, z + 0.4], [a, base + 0.78, z + 0.4], r, azul, 0, 16);
        tube([a, base + 0.78, z + 0.4], [a, base + 0.9, z + 0.4], r * 1.08, azulClaro, 0, 16);
        for (let i = 0; i < 16; i++) { const p = (k) => [a + r * 1.08 * Math.cos((k * tau) / 16), base + 0.9, z + 0.4 + r * 1.08 * Math.sin((k * tau) / 16)]; quad(p(i + 1), p(i), [a, base + 0.98, z + 0.4], [a, base + 0.98, z + 0.4001], azulClaro); }
      }
      for (let j = x - w / 2 + 0.24; j < x + w / 2 - 0.16; j += 0.52)
        for (let k = h - 0.44; k > -3; k -= 0.73)
          if (random() < 0.32)
            quad(
              [j, k, z + 1.52],
              [j + 0.24, k, z + 1.52],
              [j + 0.24, k + 0.3, z + 1.52],
              [j, k + 0.3, z + 1.52],
              [1, 0.68, 0.34],
              6,
            );
      x += w + 0.2 + random() * 1.7;
    }
  }
  // Rooftop tanks and their steel supports
  for (const [x, z, height] of [
    [-8, -10, 5.1],
    [15, -21, 4.87],
    [-29, -16, 5.7],
  ]) {
    box(x, -5, z, 5, 2 * (height + 2), 4, steel);
    for (const i of [-1, 1])
      for (const j of [-1, 1])
        tube(
          [x + i, height - 3, z + j],
          [x + i * 0.67, height - 1, z + j * 0.67],
          0.065,
          ink,
        );
    tube([x, height - 1, z], [x, height + 0.8, z], 1, steel, 0, 24);
    for (let i = 0; i < 24; i++) {
      const point = (a, r, y) => [
        x + r * Math.cos((a * tau) / 24),
        height + y,
        z + r * Math.sin((a * tau) / 24),
      ];
      quad(
        point(i, 1.15, 0.8),
        point(i + 1, 1.15, 0.8),
        point(i + 1, 0.04, 1.45),
        point(i, 0.04, 1.45),
        ink,
      );
      for (let y of [-0.8, 0.25])
        tube(point(i, 1, y), point(i + 1, 1, y), 0.04, ink, 0, 4);
    }
  }
  for (let x = -10; x <= 10; x += 2)
    tube([x, 0, -2.8], [x, 2.77, -2.8], 0.032, steel);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 8; i++)
      tube(
        [side * 10, 0, i * 2 - 2.8],
        [side * 10, 2.77, i * 2 - 2.8],
        0.032,
        steel,
      );
    tube([side * 10, 2.72, -2.8], [side * 10, 2.72, 12], 0.038, steel);
    box(side * 10, 0.22, 4.6, 0.24, 0.44, 14.8, steel);
  }
  for (const h of [0.12, 2.72])
    tube([-10, h, -2.8], [10, h, -2.8], 0.038, steel);
  for (const side of [-1, 1]) {
    const x = side * 4.45;
    tube([x, 0, -2.6], [x, 5.25, -2.6], 0.075, steel);
    box(x, 5.25, -2.6, 1.53, 0.67, 0.16, ink);
    for (let i = -2; i <= 2; i++)
      for (let j of [-1, 1])
        box(
          x + i * 0.29,
          5.25 + j * 0.15,
          -2.49,
          0.21,
          0.2,
          0.08,
          cream,
          6,
        );
    box(side * 5, 0.22, -2.4, 10, 0.44, 0.28, steel);
  }
  // Backboard stanchion, pads and bracing
  box(0, 1.86, -1.59, 0.18, 3.72, 0.18, steel);
  box(0, 0.92, -1.59, 0.32, 1.84, 0.32, [0.11, 0.16, 0.29]);
  for (let x of [-0.54, 0.54]) {
    tube([0, 2.32, -1.59], [x, 3.23, -0.47], 0.055, steel);
    tube([0, 3.65, -1.59], [x, 3.65, -0.47], 0.045, steel);
  }
  for (const [w, h, y, r, c, z] of [
    [1.8, 1.1, 3.44, 0.05, ink, -0.44],
    [1.68, 0.98, 3.44, 0.028, cream, -0.39],
    [0.58, 0.44, 3.278, 0.036, cream, -0.385],
  ]) {
    for (const sign of [-1, 1]) {
      box(0, y + (sign * h) / 2, z, w + r, r, 0.037, c, 7);
      box((sign * w) / 2, y, z, r, h, 0.037, c, 7);
    }
  }
  box(0, 2.895, -0.4, 1.84, 0.095, 0.115, [0.21, 0.13, 0.22]);
  box(0, 3, -0.31, 0.16, 0.09, 0.19, red);
  const polar = (i, r, h) => [
    r * Math.cos(tau * i),
    h,
    r * Math.sin(tau * i),
  ];
  for (let i = 0; i < 56; i++)
    tube(
      polar(i / 56, 0.235, 3.05),
      polar((i + 1) / 56, 0.235, 3.05),
      0.013,
      red,
      7,
      9,
    );
  const fixed = upload();
  const sphere = (a, b) => [
    Math.cos(a) * Math.cos(b),
    Math.sin(a),
    Math.cos(a) * Math.sin(b),
  ];
  for (let i = 0; i < 36; i++)
    for (let j = 0; j < 60; j++) {
      for (let [u, v] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [1, 1],
        [0, 1],
        [0, 0],
      ]) {
        const n = sphere(
          ((i + u) / 36 - 0.5) * Math.PI,
          ((j + v) * tau) / 60,
        );
        vertex(
          n.map((q) => q * Hoops.R),
          n,
          red,
          3,
        );
      }
    }
  const leather = upload();
  for (const x of [-10, 10])
    quad(
      [x, 0.2, -2.8],
      [x, 0.2, 12],
      [x, 2.72, 12],
      [x, 2.72, -2.8],
      ink,
      4,
    );
  quad(
    [-10, 0.2, -2.8],
    [10, 0.2, -2.8],
    [10, 2.72, -2.8],
    [-10, 2.72, -2.8],
    ink,
    4,
  );
  quad(
    [-0.9, 2.89, -0.4],
    [0.9, 2.89, -0.4],
    [0.9, 3.99, -0.4],
    [-0.9, 3.99, -0.4],
    steel,
    5,
  );
  const glass = upload();
  let net,
    oldPull = -1;
  function strings(pull, sway) {
    const node = (i, j) => {
      const f = j / 6;
      const radius =
        0.133 + 0.098 * (1 - f) ** 2 + 0.043 * pull * Math.sin(f * Math.PI);
      const p = polar(
        (i + (j % 2) * 0.5) / 12,
        radius,
        3.041 - f * (0.409 + 0.16 * pull),
      );
      p[0] += sway * f;
      p[2] -= pull * 0.062 * f;
      return p;
    };
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 6; j++) {
        for (let di of [0, j % 2 ? 1 : -1])
          tube(node(i, j), node(i + di, j + 1), 0.0055, cream, 7, 4);
      }
    return upload(net?.buf);
  }
  gl.enable(gl.DEPTH_TEST);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  let largura = 1, altura = 1;
  /** l e a: o tamanho na tela. pontos: quantos pontos de imagem para cada ponto da tela. */
  function medir(l, a, pontos) {
    const [maxW, maxH] = gl.getParameter(gl.MAX_VIEWPORT_DIMS), limite = gl.getParameter(gl.MAX_RENDERBUFFER_SIZE);
    const d = Math.min(pontos, Math.min(maxW, limite) / l, Math.min(maxH, limite) / a);
    largura = Math.max(1, Math.round(l * d)); altura = Math.max(1, Math.round(a * d));
    if (canvas.width !== largura || canvas.height !== altura) { canvas.width = largura; canvas.height = altura; }
  }
  function render(eye, target, b, spin, pull, sway) {
    const width = largura, height = altura;
    gl.viewport(0, 0, width, height);
    const forward = unit(sub(target, eye)),
      right = unit(cross(forward, [0, 1, 0])),
      up = cross(right, forward);
    for (const [k, v] of Object.entries({
      eye,
      forward,
      right,
      up,
      ball: b,
    }))
      gl.uniform3fv(U[k], v);
    gl.uniform2f(U.lens, (1.68 * height) / width, 1.68);
    gl.uniform1f(U.spin, spin);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    draw(fixed);
    if (pull !== oldPull || pull !== 0) {
      net = strings(pull, sway);
      oldPull = pull;
    }
    draw(net);
    draw(leather);
    gl.enable(gl.BLEND);
    gl.depthMask(false);
    draw(glass);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }
  return { medir, desenhar: render };
}
