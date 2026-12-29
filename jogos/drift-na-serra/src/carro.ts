// Carro desenhado para o jogo: hatch de rali sem marca, com o caramelo de copiloto.
import * as T from 'three';
import type { Car } from './nucleo/driving.ts';
import { at, frame, meters, roadProfile } from './nucleo/map.ts';
import { afterfire } from './nucleo/powertrain.ts';
import { frontTrack, radius, rearTrack, wheelSteer, wheelbase } from './nucleo/ride.ts';
import { caixa, juntar, pintar, tela, torrao } from './formas.ts';

/** Contorno lateral [z, y] esticado na largura; quanto mais alto, mais estreito. */
function casco(lado: [number, number][], largura: number, afinar: (y: number) => number, cor: number) {
  const f = new T.Shape(lado.map(([z, y]) => new T.Vector2(-z, y)));
  const g = new T.ExtrudeGeometry(f, { depth: largura - .16, bevelEnabled: true, bevelThickness: .08, bevelSize: .06, bevelSegments: 2, curveSegments: 4 });
  g.translate(0, 0, -(largura - .16) / 2).rotateY(Math.PI / 2);
  const p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * afinar(p.getY(i)));
  return pintar(g, cor);
}

export function criarCarro() {
  const VERDE = 0x1f9d6b, CREME = 0xfff2d6, PRETO = 0x1b1720, raiz = new T.Group(), corpo = new T.Group();
  raiz.scale.setScalar(1 / meters); raiz.rotation.order = 'YXZ'; raiz.add(corpo);
  const lata = new T.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: 0x555047 }), vidro = new T.MeshPhongMaterial({ vertexColors: true, shininess: 120, specular: 0xffd9a0 }), fosco = new T.MeshLambertMaterial({ vertexColors: true });
  const baixo = casco([[-2.02, .42], [-2.08, .62], [-1.98, .82], [-1.05, .97], [1.75, 1.02], [1.98, .92], [2, .5], [1.86, .36], [-1.85, .32]], 1.72, () => 1, VERDE);
  const alto = casco([[-.98, .95], [-.36, 1.46], [1.32, 1.49], [1.86, .98]], 1.5, y => 1 - .2 * Math.max(0, y - .95) / .54, CREME);
  const pecas = [
    baixo, alto,
    caixa(1.8, .1, .5, 0, .32, -1.86, PRETO), caixa(1.76, .16, .3, 0, .4, 1.92, PRETO), caixa(1.82, .09, 2, 0, .3, 0, PRETO),
    caixa(.42, .02, 2.1, 0, 1.52, .5, 0xffc933), caixa(1.5, .06, .4, 0, 1.6, 1.62, VERDE), caixa(.08, .18, .22, -.55, 1.52, 1.6, PRETO), caixa(.08, .18, .22, .55, 1.52, 1.6, PRETO),
    caixa(1.2, .05, .06, 0, 1.56, -.2, PRETO), ...[-.45, -.15, .15, .45].map(x => pintar(new T.CylinderGeometry(.115, .115, .08, 10).rotateX(Math.PI / 2).translate(x, 1.66, -.22), 0xfff4c8)),
    ...[-.62, .62].map(x => pintar(new T.CylinderGeometry(.17, .17, .1, 12).rotateX(Math.PI / 2).translate(x, .7, -2.06), 0xfff7da)), caixa(.75, .16, .05, 0, .68, -2.11, PRETO), caixa(.56, .17, .04, 0, .58, 2.07, 0xf4efe4), caixa(.5, .11, .05, 0, .58, 2.07, 0x4a4650), caixa(1.05, .05, .05, 0, .92, 2.03, 0xffc933),
    ...[-.98, .98].map(x => caixa(.24, .15, .1, x, 1.06, -.62, VERDE)), caixa(.34, .1, .5, .5, .3, 1.95, 0x8f8a86),
    ...[-1, 1].flatMap(l => [-wheelbase / 2, wheelbase / 2].map(z => pintar(new T.CylinderGeometry(.41, .41, .05, 16, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).translate(l * .85, .34, z), PRETO))),
    ...[-1, 1].map(l => caixa(.02, .13, 1.75, l * .87, .62, 0, 0xffc933)),
  ];
  corpo.add(new T.Mesh(juntar(pecas), lata));
  // Vidros por fora da cabine.
  const quad = (a: number[][]) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([...a[0], ...a[1], ...a[2], ...a[0], ...a[2], ...a[3]], 3)); g.computeVertexNormals(); const e = [...new T.Color(0x16222e)], c = [...new T.Color(0x6f9fb4)]; g.setAttribute('color', new T.Float32BufferAttribute([...e, ...e, ...c, ...e, ...c, ...c], 3)); return g; }; // o ceu refletido no alto do vidro
  const vid = vidro.clone(); vid.side = T.DoubleSide;
  corpo.add(new T.Mesh(quad([[-.68, 1.04, -.955], [.68, 1.04, -.955], [.56, 1.42, -.5], [-.56, 1.42, -.5]]), vid), new T.Mesh(quad([[-.66, 1.06, 1.87], [.66, 1.06, 1.87], [.55, 1.43, 1.47], [-.55, 1.43, 1.47]]), vid));
  for (const l of [-1, 1]) corpo.add(new T.Mesh(quad([[l * .765, 1.05, -.72], [l * .765, 1.05, 1.5], [l * .65, 1.4, 1.2], [l * .65, 1.4, -.3]]), vid));
  // Numero na porta.
  const numero = new T.MeshLambertMaterial({ map: tela(128, 128, c => { c.fillStyle = '#fff6e0'; c.beginPath(); c.arc(64, 64, 62, 0, 7); c.fill(); c.fillStyle = '#2b0f3a'; c.font = '900 96px Rubik,system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('7', 64, 70); }), transparent: true });
  for (const l of [-1, 1]) { const o = new T.Mesh(new T.CircleGeometry(.3, 20), numero); o.position.set(l * .89, .66, .05); o.rotation.y = l * Math.PI / 2; corpo.add(o); }
  // Lanternas: acendem no freio.
  const lanterna = new T.MeshBasicMaterial({ color: 0x8c1420 });
  for (const x of [-.66, .66]) corpo.add(new T.Mesh(new T.BoxGeometry(.34, .2, .06).translate(x, .8, 2.05), lanterna));
  // O caramelo, com a cabeca para fora da janela.
  const cao = new T.Group(); cao.position.set(.8, 1.27, .12);
  cao.add(new T.Mesh(juntar([torrao(.19, 0, .05, 0, 0xd88a3d, 1), caixa(.15, .12, .2, 0, 0, -.2, 0xe6a45c), caixa(.07, .06, .05, 0, .04, -.31, PRETO), caixa(.04, .05, .03, -.08, .1, -.165, PRETO), caixa(.04, .05, .03, .08, .1, -.165, PRETO), caixa(.26, .1, .24, -.03, -.14, .03, 0xd41f4c)]), fosco));
  const orelhas = [-1, 1].map(l => { const o = new T.Mesh(caixa(.05, .2, .12, 0, l > 0 ? .08 : -.08, 0, 0xb06a28), fosco); o.position.set(l * .17, .15, .03); cao.add(o); return o; });
  corpo.add(cao);
  // Rodas.
  const roda = juntar([pintar(new T.CylinderGeometry(radius, radius, .24, 18).rotateZ(Math.PI / 2), 0x211d24), pintar(new T.CylinderGeometry(.2, .2, .26, 10).rotateZ(Math.PI / 2), 0xf4efe4), ...[0, 1, 2, 3, 4].map(i => caixa(.27, .07, .3, 0, 0, 0, 0xffc933).rotateX(i * 1.2566))]);
  const rodas = [[-1, 1], [1, 1], [-1, 0], [1, 0]].map(([l, f]) => { const g = new T.Group(), m = new T.Mesh(roda, fosco); g.add(m); g.position.set(l * ((f ? frontTrack : rearTrack) / 2 + .06), radius, (f ? -1 : 1) * wheelbase / 2); raiz.add(g); return { g, m, l, f }; });
  raiz.traverse(o => { o.castShadow = true; });
  const sombra = new T.Mesh(new T.PlaneGeometry(2.9, 5.2).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, map: tela(64, 64, c => { const g = c.createRadialGradient(32, 32, 6, 32, 32, 32); g.addColorStop(0, 'rgba(30,8,12,.62)'); g.addColorStop(1, 'rgba(30,8,12,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }) }));
  sombra.position.y = .05; raiz.add(sombra);

  // Clarao das lanternas no freio e fogo no escapamento: so luz somada por cima, sem sombra nem conta de luz.
  const luz = tela(64, 64, c => { const g = c.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.3, '#777'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
  const somado = (cor: number) => new T.MeshBasicMaterial({ color: cor, map: luz, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false });
  const claroes = [-.66, .66].map(x => { const o = new T.Mesh(new T.PlaneGeometry(1.5, 1.05), somado(0xff2a1c)); o.position.set(x, .8, 2.12); corpo.add(o); return o; });
  const lingua = (raio: number, longe: number, base: number) => { // a cor some na ponta, e somada ela desaparece
    const g = new T.ConeGeometry(raio, longe, 10, 1, true).translate(0, longe / 2, 0).rotateX(Math.PI / 2), p = g.getAttribute('position'), a = new Float32Array(p.count * 3), q = new T.Color(base);
    for (let i = 0; i < p.count; i++) { const k = p.getZ(i) < .01 ? 1 : 0; a.set([q.r * k, q.g * k, q.b * k], i * 3); }
    g.setAttribute('color', new T.BufferAttribute(a, 3)); return g;
  };
  const fogo = new T.Group(), chama = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false }), bafo = new T.Mesh(new T.PlaneGeometry(1.3, 1.3), somado(0xff8a2c));
  fogo.add(new T.Mesh(lingua(.17, 1.35, 0xb8480e), chama), new T.Mesh(lingua(.1, .75, 0x6f86a8), chama), bafo); fogo.position.set(.5, .3, 2.2); corpo.add(fogo);

  return {
    raiz, sombra, rodas,
    atualizar(c: Car, t: number) {
      const { p, dir, right } = frame(c.s), lado = (c.x - p.x) * right.x + (c.z - p.z) * right.z, sen = Math.sin(c.yaw), cos = Math.cos(c.yaw);
      raiz.position.set(c.x, at(c.s).y + roadProfile(c.s, lado), c.z);
      raiz.rotation.set(Math.asin(dir.y * (dir.x * sen - dir.z * cos)), -c.yaw, Math.asin(dir.y * (dir.x * cos + dir.z * sen)));
      corpo.position.y = c.heave; corpo.rotation.set(c.pitch * 1.5 + c.rake, 0, c.roll * 1.5 + c.camber);
      for (const { g, m, l, f } of rodas) {
        g.position.y = radius + (f ? (l < 0 ? c.fl : c.fr) : l < 0 ? c.rl : c.rr);
        g.rotation.y = f ? -wheelSteer(c.wheelAngle, l) : 0; m.rotation.x = f ? c.frontSpin : c.rearSpin;
      }
      lanterna.color.setHex(c.braking ? 0xff4338 : 0x8c1420); for (const o of claroes) o.visible = c.braking;
      const arde = c.nitroTicks ? 1 : Math.min(.6, afterfire(c) * .9); fogo.visible = arde > .04;
      if (fogo.visible) { const treme = 1 + .16 * Math.sin(t * 71) + .1 * Math.sin(t * 113); fogo.scale.set(.75 + .25 * arde, .75 + .25 * arde, arde * treme); bafo.scale.setScalar(arde * treme); }
      const v = Math.min(1, Math.hypot(c.forward, c.sideways) / 25);
      cao.rotation.set(.06 * Math.sin(t * 9) * v, -.25 - c.steering * .25, c.roll * 3);
      orelhas.forEach((o, i) => { o.rotation.x = -v * (.7 + .35 * Math.sin(t * 27 + i * 2)); });
    },
  };
}
