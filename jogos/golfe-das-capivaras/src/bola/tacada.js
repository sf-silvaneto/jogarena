// Uma tacada, do taco ate parar: voo, quique, rolagem e buraco. Tirado de physics.js, de Fairway Golf Simulator 0.9.30, de Dustin Oberloh (MIT).
// O que mudou: o campo e um so, ja gravado; sairam casas, pontes, postes e o aparelho de medir; entraram as capivaras e a copa das arvores, que segura a bola.
import { G, R, makeAir, airAcceleration, spinDecay } from './aero.js';
import { turfOf, rollDecelerationAt, rollAt, restitution } from './turf.js';
import { bounce } from './bounce.js';
import { CUP_RADIUS, CUP_DEPTH, cupSim } from './cup.js';

const hypot = Math.hypot, limitar = (v, a, b) => Math.max(a, Math.min(b, v));
/** Mais devagar que isto, a bola nao quica mais: desliza ou rola. */
const ASSENTA = .3, ALCANCE = CUP_RADIUS + .012;
export const MASTRO = 8 * .3048;
const inclinacao = (campo, x, z, e) => [(campo.altura(x + e, z) - campo.altura(x - e, z)) / (2 * e), (campo.altura(x, z + e) - campo.altura(x, z - e)) / (2 * e)];

/** Um passo da bola no chao: desliza ate o giro alcancar o centro, e depois rola. Verdadeiro quando para. */
export function passoNoChao(campo, p, v, w, dt, grama) {
  const chao = campo.chao(p[0], p[2]), [dx, dz] = inclinacao(campo, p[0], p[2], .05), metrica = 1 + dx * dx + dz * dz;
  const sx = v[0] - w[0], sz = v[2] - w[1], solta = hypot(sx, sz);
  if (solta > .012) {
    const linha = turfOf(chao, grama), ux = sx / solta, uz = sz / solta, freio = linha.slide * G / Math.sqrt(metrica), gira = 2.5 * (w[0] * v[0] + w[1] * v[2] < -1e-9 ? linha.arm ?? 1 : 1);
    const gx = -G * dx / metrica, gz = -G * dz / metrica, vx0 = v[0], vz0 = v[2];
    v[0] += (gx - freio * ux) * dt; v[2] += (gz - freio * uz) * dt; w[0] += gira * freio * ux * dt; w[1] += gira * freio * uz * dt;
    p[0] += (vx0 + v[0]) * .5 * dt; p[2] += (vz0 + v[2]) * .5 * dt; p[1] = campo.altura(p[0], p[2]) + R;
    if ((v[0] - w[0]) * ux + (v[2] - w[1]) * uz <= 0) { w[0] = v[0]; w[1] = v[2]; }
    if (hypot(v[0], v[2]) < .005 && hypot(w[0], w[1]) < .02) { v.fill(0); w.fill(0); return true; }
    return false;
  }
  const rapidez = hypot(v[0], v[2]), antes = rollDecelerationAt(chao, grama, rapidez), resiste = rollDecelerationAt(chao, grama, Math.max(0, rapidez - antes * dt * .5));
  const ax = -(5 / 7) * G * dx / metrica, az = -(5 / 7) * G * dz / metrica, atrito = resiste / Math.sqrt(metrica);
  if (rapidez < .005 && hypot(ax, az) <= atrito) { v.fill(0); w.fill(0); return true; }
  const vx = v[0], vz = v[2], cx = vx + ax * dt, cz = vz + az * dt, k = Math.max(0, 1 - atrito * dt / Math.max(hypot(cx, cz), 1e-12));
  v[0] = cx * k; v[2] = cz * k; p[0] += (vx + v[0]) * .5 * dt; p[2] += (vz + v[2]) * .5 * dt; p[1] = campo.altura(p[0], p[2]) + R; w[0] = v[0]; w[1] = v[2];
  return false;
}

/** Por onde a bola rola, com esta forca e esta mira, sem contar o buraco. Devolve os pontos do caminho. */
export function preverRolagem(campo, de, mira, rapidez, grama, dt = 1 / 120) {
  const p = [de.x, campo.altura(de.x, de.z) + R, de.z], v = [Math.sin(mira) * rapidez, 0, Math.cos(mira) * rapidez], w = [0, 0], pontos = [{ x: p[0], z: p[2], v: rapidez }];
  for (let i = 0; i < 25 / dt; i++) { if (passoNoChao(campo, p, v, w, dt, grama)) break; if (i % 6 === 0) pontos.push({ x: p[0], z: p[2], v: hypot(v[0], v[2]) }); }
  pontos.push({ x: p[0], z: p[2], v: 0 }); return pontos;
}

/**
 * tiro: { x, z, mira (radianos), desvio (graus, + e direita), rapidez (m/s), subida (graus), giro (rpm), eixo (graus, + curva para a direita) }.
 * campo: { altura, chao, dentro, bandeira {x,z}, solidosPerto(x, z) -> [{ x, z, y, h, raio, tipo, copa }] }.
 * opcoes: { grama, vento [x,y,z], mastro (a haste esta no buraco), dt }.
 */
export function tacada(tiro, campo, opcoes = {}) {
  const dt = opcoes.dt || 1 / 240, rad = Math.PI / 180, rumo = tiro.mira - tiro.desvio * rad, sobe = tiro.subida * rad, grama = opcoes.grama;
  let v = [Math.sin(rumo) * Math.cos(sobe) * tiro.rapidez, Math.sin(sobe) * tiro.rapidez, Math.cos(rumo) * Math.cos(sobe) * tiro.rapidez];
  let p = [tiro.x, campo.altura(tiro.x, tiro.z) + R, tiro.z]; const saida = [...p], ar = makeAir({ altitude: opcoes.altitude || 0, temperature: 24, wind: opcoes.vento });
  const eixo = -tiro.eixo * rad, giro = tiro.giro * Math.PI / 30; let om = [-Math.cos(rumo) * Math.cos(eixo) * giro, Math.sin(eixo) * giro, Math.sin(rumo) * Math.cos(eixo) * giro];
  let rolando = tiro.subida < 2, w = [0, 0], voo = null, alto = 0, naCova = false, raspou = false, perigo = null, t = 0, hasteTocada = 0;
  if (rolando) v[1] = 0;
  const pontos = [{ x: p[0], y: p[1], z: p[2], t: 0 }], toques = [], tocar = (oque, forca) => toques.push({ t, oque, forca, x: p[0], y: p[1], z: p[2] });
  const normal = (x, z) => { const [gx, gz] = inclinacao(campo, x, z, .1), l = hypot(gx, 1, gz); return [-gx / l, 1 / l, -gz / l]; };
  const pousar = n => { const on = v[0] * n[0] + v[1] * n[1] + v[2] * n[2]; v[0] -= on * n[0]; v[1] = 0; v[2] -= on * n[2]; w = [R * (om[1] * n[2] - om[2] * n[1]), R * (om[0] * n[1] - om[1] * n[0])]; rolando = true; };
  const levantar = n => { const wy = -(n[0] * w[0] + n[2] * w[1]) / n[1]; om = [(n[1] * w[1] - n[2] * wy) / R, (n[2] * w[0] - n[0] * w[1]) / R, (n[0] * wy - n[1] * w[0]) / R]; rolando = false; };
  const a1 = [0, 0, 0], a2 = [0, 0, 0], vm = [0, 0, 0], cova = campo.bandeira, naAltura = cova ? campo.altura(cova.x, cova.z) : 0, vAntes = [0, 0, 0];
  for (let passo = 0; passo < 60 / dt; passo++) {
    t += dt; const de = [p[0], p[1], p[2]]; vAntes[0] = v[0]; vAntes[1] = v[1]; vAntes[2] = v[2];
    const rolava = rolando, wAntes = rolando ? [w[0], w[1]] : null, omAntes = rolando ? null : [om[0], om[1], om[2]]; let parou = false;
    if (!rolando) {
      const acima = p[1] - campo.altura(p[0], p[2]); airAcceleration(v, om, ar, acima, a1); for (let i = 0; i < 3; i++) vm[i] = v[i] + a1[i] * dt / 2;
      airAcceleration(vm, om, ar, acima + vm[1] * dt / 2, a2); for (let i = 0; i < 3; i++) { p[i] += vm[i] * dt; v[i] += a2[i] * dt; }
      const f = spinDecay(hypot(v[0], v[1], v[2]), dt, ar.rho); om[0] *= f; om[1] *= f; om[2] *= f;
    } else parou = passoNoChao(campo, p, v, w, dt, grama);
    // O buraco vem antes do chao: ali e o unico lugar em que nao ha chao.
    if (cova && hypot(p[0] - cova.x, p[2] - cova.z) < 2) {
      const sx = p[0] - de[0], sz = p[2] - de[2], andou = sx * sx + sz * sz, u = andou > 1e-12 ? limitar(((cova.x - de[0]) * sx + (cova.z - de[2]) * sz) / andou, 0, 1) : 0;
      const perto = hypot(de[0] + u * sx - cova.x, de[2] + u * sz - cova.z), vindo = (cova.x - de[0]) * vAntes[0] + (cova.z - de[2]) * vAntes[2] > 0 || hypot(de[0] - cova.x, de[2] - cova.z) < CUP_RADIUS;
      const baixa = de[1] + u * (p[1] - de[1]) - R <= naAltura + .006, sobreOVao = parou && hypot(p[0] - cova.x, p[2] - cova.z) < CUP_RADIUS;
      if (sobreOVao || (!parou && perto < (rolava ? ALCANCE : CUP_RADIUS) && vindo && (rolava || baixa))) {
        const [gx, gz] = inclinacao(campo, cova.x, cova.z, CUP_RADIUS), n = normal(de[0], de[2]); p = [de[0], de[1], de[2]]; v = [vAntes[0], vAntes[1], vAntes[2]];
        if (rolava) { w = wAntes; v[1] = gx * v[0] + gz * v[2]; levantar(n); p[1] = naAltura + gx * (p[0] - cova.x) + gz * (p[2] - cova.z) + R * hypot(gx, 1, gz); } else om = omAntes;
        if (voo === null) voo = rolava ? 0 : hypot(p[0] - saida[0], p[2] - saida[2]);
        const linha = turfOf('green', grama), r = cupSim({ p, v, w: om }, { x: cova.x, z: cova.z, y: naAltura, gx, gz }, { t: t - dt, rollAt: s => rollAt(linha, s), slide: linha.slide, e: restitution(linha, Math.max(.2, Math.abs(v[1]))), pin: opcoes.mastro ? .00635 : 0 });
        for (const c of r.contacts) toques.push({ t: c.t, oque: c.what === 'cup' ? 'cova' : c.what === 'flagstick' ? 'haste' : 'green', forca: c.speed, x: c.x, y: c.y, z: c.z });
        for (const q of r.points) pontos.push({ x: q.x, y: q.y, z: q.z, t: q.t }); hasteTocada += r.pinHits; t = r.t; if (r.holed) { naCova = true; break; } if (r.lipped) raspou = true;
        if (r.rest) { p[1] = campo.altura(p[0], p[2]) + R; break; }
        const chaoY = campo.altura(p[0], p[2]) + R, gn = normal(p[0], p[2]); if (p[1] - chaoY < .004 && v[0] * gn[0] + v[1] * gn[1] + v[2] * gn[2] < ASSENTA) { p[1] = chaoY; pousar(gn); } else rolando = false;
        continue;
      }
    }
    if (parou) break;
    const chaoY = campo.altura(p[0], p[2]) + R, chao = campo.chao(p[0], p[2]);
    if (!rolando && (p[1] < chaoY - 1e-6 || (p[1] <= chaoY && v[1] <= 0))) {
      if (voo === null) voo = hypot(p[0] - saida[0], p[2] - saida[2]);
      p[1] = chaoY; tocar(chao, hypot(...v)); if (chao === 'water') { perigo = 'agua'; break; }
      const n = normal(p[0], p[2]);
      if (v[0] * n[0] + v[1] * n[1] + v[2] * n[2] < 0) { const r = bounce(v, om, n, turfOf(chao, grama)); v = r.v; om = r.w; if (v[0] * n[0] + v[1] * n[1] + v[2] * n[2] < ASSENTA) pousar(n); }
    }
    if (rolando && chao === 'water') { tocar('water', hypot(...v)); perigo = 'agua'; break; }
    if (!campo.dentro(p[0], p[2])) { perigo = 'fora'; break; }
    for (const s of campo.solidosPerto(p[0], p[2])) {
      if (s.copa) { // folhas: seguram a bola aos poucos, conforme o caminho dentro delas
        const d = hypot(p[0] - s.x, (p[1] - s.copa.y) * s.copa.achata, p[2] - s.z); if (!rolando && d < s.copa.raio) { if (!s.copa.dentro || s.copa.dentro !== toques) { s.copa.dentro = toques; tocar('folhas', hypot(...v)); } const k = Math.exp(-.085 * hypot(...v) * dt); v[0] *= k; v[1] *= k; v[2] *= k; }
      }
      const raio = s.raio + R; if (s.raio <= 0 || Math.min(de[1], p[1]) > s.y + s.h || Math.max(de[1], p[1]) < s.y - .5) continue;
      const dx = p[0] - de[0], dz = p[2] - de[2], ox = de[0] - s.x, oz = de[2] - s.z, A = dx * dx + dz * dz, B = 2 * (ox * dx + oz * dz), C = ox * ox + oz * oz - raio * raio, D = B * B - 4 * A * C;
      const u = C < 0 ? 0 : A > 1e-12 && D >= 0 ? (-B - Math.sqrt(D)) / (2 * A) : -1; if (u < 0 || u > 1) continue;
      let nx = de[0] + u * dx - s.x, nz = de[2] + u * dz - s.z, n = hypot(nx, nz); if (n < 1e-8) { nx = -v[0] || 1; nz = -v[2]; n = hypot(nx, nz); } nx /= n; nz /= n;
      const vindo = v[0] * nx + v[2] * nz; if (vindo < 0) { tocar(s.tipo, -vindo); const volta = s.tipo === 'haste' ? 1.12 : s.tipo === 'capivara' ? 1.45 : 1.3; v[0] -= volta * vindo * nx; v[2] -= volta * vindo * nz; if (rolando) w = [v[0], v[2]]; else { om[0] *= .4; om[1] *= .4; om[2] *= .4; } if (s.tipo === 'haste') hasteTocada++; }
      p[0] = s.x + nx * (raio + .003) + v[0] * dt * (1 - u); p[2] = s.z + nz * (raio + .003) + v[2] * dt * (1 - u); if (rolando) p[1] = campo.altura(p[0], p[2]) + R; break;
    }
    alto = Math.max(alto, p[1] - saida[1]); if (passo % 4 === 0) pontos.push({ x: p[0], y: p[1], z: p[2], t });
    if (opcoes.soVoo && voo !== null) break;
  }
  pontos.push({ x: p[0], y: p[1], z: p[2], t });
  return { pontos, toques, fim: { x: p[0], y: p[1], z: p[2] }, voo: voo ?? 0, total: hypot(p[0] - saida[0], p[2] - saida[2]), alto, tempo: t, naCova, raspou, perigo, hasteTocada, noGreen: campo.chao(p[0], p[2]) === 'green' };
}
export { R, CUP_RADIUS, CUP_DEPTH };
