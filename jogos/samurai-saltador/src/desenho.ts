// A imagem da partida: junta cenario, bambus e samurai, segue o sim com a camera e solta folhas e respingos.
// As pecas em visual/ sao do Bamboozled, de Vladyslav Khrystych (MIT).
import * as THREE from 'three';
import type { Aviso, Partida } from './partida.ts';
import { FX } from './visual/fx.js';
import { World } from './visual/mundo.js';
import { GateView, LanternView, MALHA, PoleView, ZONE_BAM } from './visual/postes.js';
import { Samurai } from './visual/samurai.js';
import { shared, uFocus } from './visual/toon.js';

const chegar = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt)), giro = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), { clamp } = THREE.MathUtils;
const FOLHA = [0x7cc653, 0x4d9a42, 0xd8efb0], PETALA = [0xffb3c4, 0xffffff, 0xff8fa8], AGUA = [0xffffff, 0xbfeaf2, 0x7fd0e0], FESTA = [0xffc933, 0xffffff, 0x5ed08a];

export function criarDesenho(tela: HTMLCanvasElement, leve: boolean) {
  const r = new THREE.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NoToneMapping; r.autoClear = false; if (leve) MALHA.lados = 16;
  const camera = new THREE.PerspectiveCamera(56, 1, .1, 900), foco = new THREE.Vector3(), v3 = new THREE.Vector3(), w3 = new THREE.Vector3(), alvo = new THREE.Vector3(), dir = new THREE.Vector3();
  const ponta = new THREE.Vector3(), vel = new THREE.Vector3(), inclina = { x: 0, z: 0 };
  let cena: THREE.Scene, mundo: any, fx: any, heroi: any, postes: any[], cercas: any[], lanternas: any[], partida: Partida, T = 0, olha = 0, rosto = 0, treme = 0, abre = 0, longe = 9, aguaT = 0, festa = 0;
  const antes = { x: 0, y: 0, z: 0 };

  /** Para onde a camera aponta: os dois proximos bambus. */
  function rumo() { const F = partida.caminho.plats, i = partida.sim.foot, a = F[i]!, n = F[Math.min(F.length - 1, i + 1)]!, m = F[Math.min(F.length - 1, i + 2)]!; return Math.atan2(n.bx * .7 + m.bx * .3 - a.bx, -(n.bz * .7 + m.bz * .3 - a.bz)); }
  function encaixar() { const p = partida.sim.p; olha = rumo(); foco.set(p.x, p.y + .6, p.z); Object.assign(antes, p); heroi.yaw = rosto = Math.atan2(Math.sin(olha), -Math.cos(olha)); aguaT = 0; }
  /** Monta o cenario de um caminho, ou so recomeca quando o caminho e o mesmo. */
  function usar(p: Partida) {
    const mesmo = partida && partida.caminho === p.caminho; partida = p; festa = 0; treme = 0;
    if (!mesmo) {
      const velha = cena, l = p.caminho; cena = new THREE.Scene(); mundo = new World(cena, l, leve); fx = new FX(cena); heroi = new Samurai(cena);
      postes = l.plats.map((q: any) => new PoleView(q, cena, l)); cercas = l.gates.map((g: any) => new GateView(g, cena, l)); lanternas = l.lans.map((a: any) => new LanternView(a, cena, l));
      if (velha) velha.traverse((o: any) => { o.geometry?.dispose(); for (const m of [o.material].flat()) { m?.map?.dispose(); m?.dispose(); } o.dispose?.(); });
    }
    for (const v of postes) v.passou(false); mundo.z = 0; mundo.bv = 0; mundo.ba = 0; encaixar();
  }
  function avisar(a: Aviso, calmo: boolean) {
    const s = partida.sim, q = a.q; switch (a.type) {
      case 'land': {
        postes[q.i].hit(a.imp); heroi.kick(Math.min(a.imp, 20) * .62); v3.set(q.x + a.dx, q.y + .05, q.z + a.dz);
        fx.burst(v3, a.center ? 10 : 6, q.kind === 'panda' ? [0xfffaf0, 0x241c28] : q.kind === 'drum' ? [0xf6e6c4, 0xd3301f, 0xe9b23c] : q.kind === 'dry' ? [0xd8b070, 0xfff0cf] : q.zone === 4 ? [0xffffff, 0xdcecff] : ZONE_BAM[q.zone], 1.6 + a.imp * .16, { flat: true, r: .07 });
        if (a.center && a.novo) fx.burst(v3, 10, PETALA, 5, { r: .075, g: 7, life: 1.3 });
        if (a.ponto) { postes[q.i].passou(true); fx.burst(v3, 30, FESTA, 7, { r: .1 }); fx.ring(v3, w3.set(0, 1, 0), 2.4, 0xffc933); }
        if (q.kind === 'drum') treme = .3; break; }
      case 'jump': heroi.kick(-a.v * .3); if (a.auto) { abre = 1; treme = Math.max(treme, .2); } break;
      case 'dash': v3.set(s.p.x + a.x * 1.2, s.p.y + 1.15, s.p.z + a.z * 1.2); fx.slash(v3, Math.atan2(a.x, a.z)); abre = Math.max(abre, .45); break;
      case 'lantern': v3.set(a.l.x, a.l.y, a.l.z); fx.burst(v3, 34, [0xffd23f, 0xff6a3a, 0xfff3d0], 8, { r: .09 }); treme = .25; break;
      case 'gate': cercas[a.g.i].y = a.y; for (let k = -4; k <= 4; k++) { v3.set(a.g.x + a.g.nz * k * .84, a.y, a.g.z - a.g.nx * k * .84); fx.burst(v3, 5, FOLHA, 5, { r: .07 }); } treme = .35; break;
      case 'bonk': v3.set(s.p.x, s.p.y + .4, s.p.z); fx.burst(v3, 8, FOLHA, 3); heroi.kick(5); treme = Math.max(treme, .16); break;
      case 'crack': v3.set(q.x, q.y - .2, q.z); fx.burst(v3, 22, [0xd8b070, 0x9a6a38, 0xfff0cf], 4, { r: .1 }); break;
      case 'dead': v3.set(s.p.x, s.p.y + .1, s.p.z); fx.burst(v3, 46, AGUA, 7.5, { r: .11, g: 18, life: 1.1 }); fx.jet(v3, w3.set(0, 1, 0), 18, 0xffffff, 9, .3, .1); fx.ring(v3, w3, 3.2); fx.ring(v3, w3, 1.9); aguaT = 0; treme = .22; break;
      case 'volta': encaixar(); fx.burst(v3.set(s.p.x, s.p.y, s.p.z), 14, FESTA, 3, { r: .07 }); break;
      case 'win': mundo.bv = 1.5; fx.burst(v3.set(s.p.x, s.p.y + 1, s.p.z), 60, [0xffffff, 0xdcecff, 0xffc933], 9, { r: .12 }); treme = .7; festa = .01; break;
    }
    if (calmo) treme = 0;
  }
  function filmar(dt: number, p: THREE.Vector3, abertura: boolean) {
    const s = partida.sim, l = partida.caminho, em_pe = camera.aspect < 1; treme = Math.max(0, treme - dt * 1.5); const t = treme * treme * 1.3, sacode = () => (Math.random() - .5) * t;
    if (abertura) {
      const f = l.plats[0]!, n = l.plats[1]!, a = Math.atan2(n.bx - f.bx, -(n.bz - f.bz)) - .16 + Math.sin(T * .18) * .06, d = 7.2;
      camera.position.set(f.bx - Math.sin(a) * d + Math.cos(a) * .4, f.by + 1.5 + Math.sin(T * .25) * .12, f.bz + Math.cos(a) * d + Math.sin(a) * .4);
      alvo.set(f.bx + Math.sin(a) * 4 - Math.cos(a) * (em_pe ? 0 : 2.6), f.by + (em_pe ? -1.6 : 1.75), f.bz - Math.cos(a) * 4 - Math.sin(a) * (em_pe ? 0 : 2.6)); camera.lookAt(alvo); camera.fov = em_pe ? 74 : 58; camera.updateProjectionMatrix(); foco.copy(p); return;
    }
    const ganhou = s.state === 'win', caiu = s.state === 'fall' || s.state === 'dead'; olha += giro(rumo() - olha) * (1 - Math.exp(-dt * (s.state === 'contact' ? 4.5 : 2.6)));
    foco.x = chegar(foco.x, p.x, 13, dt); foco.z = chegar(foco.z, p.z, 13, dt); const base = l.plats[s.foot]!.y; foco.y = chegar(foco.y, (caiu ? Math.max(p.y, base - 3.4) : base * .45 + p.y * .55) + .95, caiu ? 9 : 7, dt);
    let sobe = .24, rumoCam = olha, d = 9; if (ganhou) { festa += dt; const k = Math.min(1, festa * .5); rumoCam -= .34 * k * k * (3 - 2 * k); sobe = .07; d = 10.8; }
    longe = chegar(longe, d, 4, dt); dir.set(-Math.sin(rumoCam) * Math.cos(sobe), Math.sin(sobe), Math.cos(rumoCam) * Math.cos(sobe)); alvo.copy(foco); alvo.y += ganhou ? .5 : 1.9 * Math.cos(sobe);
    camera.position.copy(alvo).addScaledVector(dir, longe); if (!ganhou) camera.position.y = Math.max(camera.position.y, l.ground(camera.position.x, camera.position.z) + 2.7); camera.position.x += sacode(); camera.position.y += sacode(); camera.lookAt(alvo);
    abre = Math.max(0, abre - dt * 1.6); const largo = em_pe ? Math.max(58, 2 * Math.atan(Math.tan(.4) / camera.aspect) * 180 / Math.PI) : 58; camera.fov = chegar(camera.fov, largo + 13 * abre * abre + (s.state === 'fall' ? 6 : 0), 9, dt); camera.updateProjectionMatrix();
  }
  /** O bambu logo abaixo dele, para a sombra que mostra onde vai cair. */
  function embaixo(p: THREE.Vector3) { const F = partida.caminho.plats, f = partida.sim.foot; for (let i = Math.max(0, f - 1); i < Math.min(F.length, f + 3); i++) { const q = F[i]!; if (!q.broken && q.kind !== 'panda' && q.kind !== 'bell' && p.y > q.y - .1 && Math.hypot(p.x - q.x, p.z - q.z) < q.r + .2) return q; } return null; }
  const perto = (o: any) => { if (o.to > partida.sim.foot) return false; const x = o.x - camera.position.x, z = o.z - camera.position.z; return Math.abs(x * Math.sin(olha) - z * Math.cos(olha)) < 4.6 && x * x + z * z < 90; };

  return {
    get olha() { return olha; }, usar, avisar,
    medir(l: number, a: number, nitidez: number) { r.setPixelRatio(nitidez); r.setSize(l, a, false); camera.aspect = l / a; camera.updateProjectionMatrix(); },
    /** Guarda onde ele estava antes de a partida andar. */
    antes() { Object.assign(antes, partida.sim.p); },
    /** Mexe tudo o que e so imagem. `mao`: para onde a pessoa aponta, no mundo. */
    mover(dt: number, abertura: boolean, calmo: boolean) {
      T += dt; shared.uTime.value = T; const s = partida.sim, c = s.c as any;
      ponta.set(s.p.x + s.v.x * partida.fracao / 120, s.p.y + s.v.y * partida.fracao / 120, s.p.z + s.v.z * partida.fracao / 120); if (s.state !== 'air' && s.state !== 'fall') ponta.set(s.p.x, s.p.y, s.p.z); vel.set(s.v.x, s.v.y, s.v.z); if (s.state === 'dead') vel.set(0, 0, 0);
      const mola = c ? .3 * Math.sin(Math.min(1, c.t / (c.q.auto ? .15 : .1)) * Math.PI) ** .7 : 0; if (c) ponta.y = postes[c.q.i].g.position.y - (c.q.kind === 'bam' || c.q.kind === 'dry' ? .05 : c.q.kind === 'panda' ? Math.max(0, postes[c.q.i].sq || 0) * 1.5 : 0);
      inclina.x = chegar(inclina.x, clamp(s.v.x * .05, -.42, .42), 12, dt); inclina.z = chegar(inclina.z, clamp(s.v.z * .05, -.42, .42), 12, dt);
      if (s.d) rosto = Math.atan2((s.d as any).x, (s.d as any).z); else if (Math.hypot(s.v.x, s.v.z) > 1) { const m = giro(Math.atan2(s.v.x, s.v.z) - rosto); if (Math.abs(m) < 2.4) rosto += m * (1 - Math.exp(-dt * 7)); }
      const frente = abertura || s.state === 'win' || s.state === 'dead'; if (frente && s.state !== 'dead') rosto = Math.atan2(camera.position.x - ponta.x, camera.position.z - ponta.z) - (abertura ? .5 : 0); if (s.state === 'dead') { aguaT += dt; rosto = Math.atan2(camera.position.x - ponta.x, camera.position.z - ponta.z); }
      heroi.update(dt, { tip: ponta, lean: inclina, v: vel, comp: mola, yaw: rosto, front: frente, st: s.state === 'dead' ? aguaT : s.st, mode: s.state === 'win' ? 'win' : s.state === 'dead' ? 'dead' : s.state === 'fall' ? 'fall' : s.d ? 'dash' : 'ride' });
      const ver = leve ? 66 : 105; for (const v of postes) { const d2 = (v.p.bx - foco.x) ** 2 + (v.p.bz - foco.z) ** 2; v.g.visible = d2 < ver * ver && !v.gone; if (d2 < 3600 || v.p.broken || v.bt) v.update(dt, T); }
      for (const g of cercas) { g.update(dt); g.root.visible = !(g.g.cut && perto(g.g)) && Math.hypot(g.g.x - foco.x, g.g.z - foco.z) < ver; } for (const l of lanternas) { l.update(dt, T); l.g.visible = !perto(l.l) && Math.hypot(l.l.x - foco.x, l.l.z - foco.z) < ver; }
      const q = !abertura && s.state === 'air' ? embaixo(ponta) : null; fx.blob.visible = !!q; if (q) fx.blob.position.set(ponta.x, q.y + .035, ponta.z);
      if (calmo) treme = abre = 0; filmar(dt, ponta, abertura); uFocus.value.set(foco.x, foco.y + .4, foco.z); fx.update(dt, T, camera);
      const z = partida.caminho.plats[s.foot]!.zone as number; mundo.update(T, dt, foco, camera, z + (z < 4 ? .85 * clamp((s.foot - z * 22 - 14) / 8, 0, 1) : 0));
    },
    /** Para as fotos: olha para ele de um lado (em radianos), de cima e de longe. `lado` e `alto` deslocam o assunto na imagem. */
    foto(gira: number, sobe: number, d: number, lado = 0, alto = 0, abertura = 50) {
      const a = olha + gira, x = ponta.x + Math.cos(a) * lado, z = ponta.z + Math.sin(a) * lado; camera.position.set(x - Math.sin(a) * d * Math.cos(sobe), ponta.y + 1 + alto + Math.sin(sobe) * d, z + Math.cos(a) * d * Math.cos(sobe)); camera.lookAt(x, ponta.y + 1 + alto, z);
      camera.fov = abertura; camera.updateProjectionMatrix(); this.desenhar();
    },
    desenhar() { r.clear(); r.render(mundo.bg, camera); r.render(cena, camera); },
    /** Prepara as pinturas antes da primeira partida, sem travar a tela de carregamento. */
    async preparar() { await r.compileAsync(cena, camera); },
    get info() { return { chamadas: r.info.render.calls, triangulos: r.info.render.triangles }; }, camera, get foco() { return foco; }, get cena() { return cena; },
  };
}
