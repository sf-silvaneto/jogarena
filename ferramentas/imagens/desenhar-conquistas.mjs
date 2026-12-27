// Desenha em public/img/conquistas as cartas das conquistas que valem para todos os jogos, com o mesmo traço de figurinha.
// As de cada jogo são cenas tiradas dele: ver cenas-conquistas.mjs.
// Uso: node ferramentas/imagens/desenhar-conquistas.mjs. Trocou um desenho que já está no ar? A pasta fica um dia guardada no navegador.
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CONQUISTAS } from '../../jogos/comum/album.ts';

const p = (d, f, x = '') => `<path d="${d}" fill="${f}"${x}/>`, c = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`, e = (x, y, a, b, f) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}"/>`;
const r = (x, y, w, h, k, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${k}" fill="${f}"/>`, g = (t, ...m) => `<g transform="${t}">${m.join('')}</g>`;
/** Linha solta: fica por cima, fora do contorno branco. */
const l = (d, cor, w) => `<path d="${d}" fill="none" stroke="${cor}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const n1 = v => String(Math.round(v * 10) / 10), pontas = (n, a, b, gira = -90) => 'M' + [...Array(n * 2)].map((_, i) => { const t = (gira + i * 180 / n) * Math.PI / 180, q = i % 2 ? b : a; return `${n1(Math.cos(t) * q)} ${n1(Math.sin(t) * q)}`; }).join('L') + 'z';
const estrela = (x, y, a, f) => g(`translate(${x} ${y})`, p(pontas(5, a, a * .46), f)), brilho = (x, y, a, f = '#fff') => g(`translate(${x} ${y})`, p(pontas(4, a, a * .28), f));
const ESCURO = '#2b0f3a', OURO = '#ffc933', OURO2 = '#e08e10', VERM = '#e23a34', VINHO = '#a01f3d', BRANCO = '#fff', CREME = '#ffe9b8';

// ---- fundos: cada jogo tem o seu cenário
const mar = (ceu, a1, a2) => r(0, 0, 200, 200, 0, ceu) + p('M24 24l-8 22M60 14l-8 22M108 20l-8 22M150 12l-8 22M184 30l-8 22M40 64l-8 22M168 72l-8 22', 'none', ' stroke="#ffffff40" stroke-width="4" stroke-linecap="round"') + p('M0 128q25-18 50 0t50 0 50 0 50 0v72H0z', a1) + p('M0 160q25-18 50 0t50 0 50 0 50 0v40H0z', a2);
const festa = (a, cores) => r(0, 0, 200, 200, 0, a) + [[18, 26], [54, 14], [104, 20], [150, 14], [184, 40], [14, 82], [188, 92], [20, 140], [184, 146], [40, 184], [98, 188], [156, 184]].map(([x, y], i) => g(`translate(${x} ${y}) rotate(${i * 37})`, i % 3 ? r(-7, -4, 14, 8, 2, cores[i % cores.length]) : c(0, 0, 5, cores[i % cores.length]))).join('');

const aviaozinho = (f, claro, y = 100) => g(`translate(${y ? 100 : 0} ${y})`, p('M0-40c7 0 9 10 9 20l38 20v11l-38-8-3 24 14 10v8L0 40l-20 5v-8l14-10-3-24-38 8V0l38-20c0-10 2-20 9-20z', f) + p('M-4-26q4-6 8 0v12h-8z', claro));

// ---- peças que se repetem
/** A prancha de neve vista de cima, com as duas presilhas. */
const prancha = (f, faixa) => r(-24, -78, 48, 156, 24, f) + p('M-24-30h48v12h-48zM-24 18h48v12h-48z', faixa) + r(-20, -46, 40, 12, 6, '#2b0f3a') + r(-20, 34, 40, 12, 6, '#2b0f3a') + p('M-8-66h16l-8 14zM-8 66h16l-8-14z', faixa);
const chama = (x, y, k, a = VERM, b = '#ff8a2b', d = OURO) => g(`translate(${x} ${y}) scale(${k})`, p('M0 0c-34 0-46-26-38-52 4-13 15-20 14-42 17 9 24 22 24 35 7-4 10-12 9-22 20 15 30 37 28 53C34-10 20 0 0 0z', a), p('M0 0c-24 0-32-18-26-36 3-9 10-13 10-28 12 8 16 16 16 26 5-3 7-8 7-14 13 11 19 23 18 34C24-6 14 0 0 0z', b), p('M0 0c-13 0-18-10-14-20 3-7 8-9 9-18 9 7 18 15 18 26C13-4 8 0 0 0z', d));
const coroa = (x, y, k) => g(`translate(${x} ${y}) scale(${k})`, p('M-40 0l-9-44 26 18L0-56l23 30 26-18-9 44Q0 10-40 0z', OURO), p('M-41-8Q0 2 41-8l-1 9Q0 11-40 1z', OURO2), c(0, -56, 7, VERM), c(-49, -44, 6, '#5cc0ee'), c(49, -44, 6, '#5cc0ee'));
const corrida = (x, y, k, a, b, t = 0) => g(`translate(${x} ${y}) rotate(${t}) scale(${k})`, r(-50, -8, 22, 34, 7, ESCURO), r(28, -8, 22, 34, 7, ESCURO), r(-40, -30, 80, 12, 4, a), r(-34, -20, 8, 16, 2, ESCURO), r(26, -20, 8, 16, 2, ESCURO), p('M-26 18c-2-22 8-32 26-32s28 10 26 32z', a), p('M-10 18l4-32h12l4 32z', b), c(0, -14, 9, OURO));
const flor = (x, y, k, a, b = OURO) => g(`translate(${x} ${y}) scale(${k})`, [0, 72, 144, 216, 288].map(t => g(`rotate(${t})`, p('M0-3c-13-6-13-24-5-29l5 5 5-5c8 5 8 23 0 29z', a))).join(''), c(0, 0, 6, b));
const carro = (x, y, k, a, b, gira = 0) => g(`translate(${x} ${y}) rotate(${gira}) scale(${k})`, p('M-66 14c-2-18 4-26 20-29l16-17c4-5 9-7 16-7h24c8 0 14 3 19 8l17 17 18 4c8 2 10 10 9 24z', a), p('M-24-16l10-12c2-3 5-4 9-4h6v16zM8-32h4c6 0 10 2 13 5l11 11H8z', '#bfeaf7'), p('M-66 2h139v7H-66z', b), r(60, -8, 12, 8, 3, '#fff3b0'), c(-36, 15, 15, ESCURO), c(40, 15, 15, ESCURO), c(-36, 15, 7, '#d5d9e4'), c(40, 15, 7, '#d5d9e4'));
const taca = (a, b, meio) => p('M54 48H30c-2 34 14 48 36 50l-3-12c-12-3-19-10-20-25h13zM146 48h24c2 34-14 48-36 50l3-12c12-3 19-10 20-25h-13z', b) + p('M50 34h100c2 50-12 76-40 82v18h-20v-18c-28-6-42-32-40-82z', a) + p('M62 42h13c0 32 5 48 15 60-20-9-28-30-28-60z', '#fff3c4') + r(72, 132, 56, 12, 4, b) + r(62, 144, 76, 22, 6, ESCURO) + meio;
const barco = (x, y, k, casco, dentro = '') => g(`translate(${x} ${y}) scale(${k})`, dentro, p('M-62 0H66L50 34h-94z', casco), p('M-62 0H66l-5 9H-57z', BRANCO), p('M-46 30h100l-4 8h-92z', '#7a1830'));
const calendario = (f, dentro) => r(42, 40, 116, 118, 12, BRANCO) + p('M42 74V52a12 12 0 0 1 12-12h92a12 12 0 0 1 12 12v22z', f) + r(66, 28, 10, 26, 5, ESCURO) + r(124, 28, 10, 26, 5, ESCURO) + dentro;
const visto = (x, y, k, f, w = 9) => l(`M${x - 12 * k} ${y}l${9 * k} ${10 * k} ${16 * k}-${20 * k}`, f, w);
const pata = (x, y, k, f, t = 0) => g(`translate(${x} ${y}) rotate(${t}) scale(${k})`, p('M0 0c10 0 20 12 19 21-1 10-11 9-19 7-8 2-18 3-19-7C-20 12-10 0 0 0z', f), e(-20, -4, 7, 10, f), e(-8, -16, 7, 11, f), e(8, -16, 7, 11, f), e(20, -4, 7, 10, f));

// ---- as cartas: [fundo, desenho com contorno branco, detalhes soltos por cima]
const DESENHOS = {
  'desafio-1': [festa('#d92c57', [OURO, BRANCO, '#ff9dc0']), estrela(100, 106, 80, OURO), visto(98, 108, 2, ESCURO, 13)],
  explorador: [festa('#2f8f7a', [OURO, '#8adcf5', BRANCO]), r(90, 18, 20, 22, 6, '#8a5a30') + c(100, 104, 66, '#b87a42') + c(100, 104, 53, '#fff6dc') + g('rotate(38 100 104)', p('M100 56l13 48H87z', VERM), p('M100 152l13-48H87z', '#3a4a66')) + c(100, 104, 7, OURO), l('M100 58v7M100 143v7M54 104h7M139 104h7', '#8a5a30', 5)],
  dupla: [festa('#5cc0ee', [BRANCO, OURO, '#ff7aa8']), p('M70 104h60l-30 74z', '#d99a4e') + c(100, 88, 34, '#ff9dc0') + c(100, 50, 28, '#8a5a3a') + p('M64 96c6 14 14 4 20 10s12 6 18 0 14 4 20-2 10-2 13-10z', '#ff9dc0') + c(110, 22, 9, VERM), l('M82 114l28 30M100 112l18 20M118 114l-28 30', '#a86a28', 4) + l('M86 40l6-6M104 54l7 3M90 60l-5 4', OURO, 5)],
  'dias-3': [festa('#ff8a2b', [BRANCO, VINHO, OURO]), calendario(VERM, ''), visto(66, 98, .8, '#2f9a5b', 7) + visto(100, 98, .8, '#2f9a5b', 7) + visto(134, 98, .8, '#2f9a5b', 7) + l('M58 132h12M94 132h12M130 132h12', '#cfd4e0', 9)],
  tripla: [festa('#6b3a8c', [OURO, '#5cc0ee', '#ff7aa8']), p('M62 62h76c30 0 44 32 46 62 2 26-22 34-36 16l-14-18H66l-14 18c-14 18-38 10-36-16 2-30 16-62 46-62z', '#efe6ff') + p('M54 80h14v12h12v14H68v12H54v-12H42V92h12z', ESCURO) + c(138, 82, 8, VERM) + c(154, 98, 8, OURO) + c(122, 98, 8, '#5cc0ee') + c(138, 114, 8, '#7ccf6a'), c(92, 88, 4, '#b49ad0') + c(106, 88, 4, '#b49ad0')],
  'desafio-10': [festa('#8a5a3a', [CREME, OURO, '#ff9dc0']), p('M140 92h12c30 0 30 46-2 48h-12v-13h10c14-2 14-22 2-22h-10z', '#d92c57') + p('M46 78h98v62c0 20-12 30-28 30H74c-16 0-28-10-28-30z', '#f0466e') + e(95, 78, 49, 13, '#ffd9e2') + e(95, 79, 40, 9, '#5a3420'), l('M76 54c-10-12 10-18 0-32M100 50c-10-12 10-18 0-32M124 54c-10-12 10-18 0-32', '#ffffffcc', 7) + c(80, 118, 5, ESCURO) + c(110, 118, 5, ESCURO) + l('M86 130q9 9 18 0', ESCURO, 5)],
  'dias-7': [festa('#3f7fd0', [BRANCO, OURO, '#ff9dc0']), ['#d41f4c', '#ff8a2b', '#ffc933', '#5ab85c', '#2fa8c8', '#3f5fc8', '#8a4ab0'].map((f, i) => p(`M${26 + i * 8} 134a${74 - i * 8} ${74 - i * 8} 0 0 1 ${148 - i * 16} 0z`, f)).join('') + p('M82 134a18 18 0 0 1 36 0z', '#3f7fd0') + c(34, 136, 17, BRANCO) + c(56, 130, 20, BRANCO) + c(74, 140, 14, BRANCO) + c(128, 140, 14, BRANCO) + c(146, 130, 20, BRANCO) + c(168, 136, 17, BRANCO), ''],
  'mes-10': [festa('#2f9a5b', [CREME, OURO, '#a8e08a']), pata(62, 66, 1.05, OURO, -18) + pata(134, 56, .85, '#ff8a2b', 14) + pata(108, 124, 1.35, CREME, -4) + pata(44, 142, .75, '#ff9dc0', -26), ''],
  reencontro: [festa('#e0608a', [BRANCO, OURO, '#ffd0de']), p('M58 156c-24-6-36-34-26-58 6-14 20-20 34-16l-10-16c16 2 30 12 34 28 4 24-6 54-32 62z', '#5cc0ee') + p('M142 156c24-6 36-34 26-58-6-14-20-20-34-16l10-16c-16 2-30 12-34 28-4 24 6 54 32 62z', OURO) + p('M88 96l14 6-14 8zM112 96l-14 6 14 8z', '#ff8a2b') + p('M100 62c-20-14-22-26-14-33 6-5 12-1 14 4 2-5 8-9 14-4 8 7 6 19-14 33z', VERM), c(68, 98, 6, ESCURO) + c(132, 98, 6, ESCURO) + l('M46 122q14 16 28 6M154 122q-14 16-28 6', '#ffffffaa', 6)],
  quatro: [festa('#1f6b4a', [OURO, '#a8e08a', BRANCO]), l('M104 112c4 22 12 40 30 56', '#8ed87a', 9) + [['#5ab85c', 0], ['#7ccf6a', 90], ['#5ab85c', 180], ['#7ccf6a', 270]].map(([f, t]) => g(`translate(100 96) rotate(${t})`, p('M0 0C-34-14-44-44-26-58c12-8 22-2 26 8 4-10 14-16 26-8C44-44 34-14 0 0z', f))).join('') + c(100, 96, 9, OURO), l('M100 82V60M100 110v22M86 96H64M114 96h22', '#ffffff88', 4)],
  'mes-20': [festa('#f0c04a', ['#2f9a5b', '#e2574a', BRANCO]), r(90, 96, 20, 78, 6, '#7a4a28') + p('M100 98C60 96 34 74 26 44c34 2 62 18 74 54zM100 98c40-2 66-24 74-54-34 2-62 18-74 54z', '#2f9a5b') + p('M100 96C78 74 78 40 100 16c22 24 22 58 0 80z', '#5ab85c') + p('M100 116c-26 10-52 4-68-16 26-10 52-4 68 16zM100 116c26 10 52 4 68-16-26-10-52-4-68 16z', '#3f8a4c'), l('M100 88V40M88 86L48 58M112 86l40-28', '#ffffff66', 4)],
  'dias-30': [festa('#1f2a6b', [OURO, '#8a9af0', BRANCO]), calendario('#5a3fc0', ''), [...Array(12)].map((_, i) => c(62 + (i % 4) * 25, 92 + Math.floor(i / 4) * 22, 8, i % 5 === 4 ? OURO : '#8a78e0')).join('') + estrela(150, 146, 26, OURO)],
  'desafio-50': [festa('#c22a4e', [OURO, BRANCO, '#ff9dc0']), taca(OURO, OURO2, estrela(100, 74, 25, BRANCO)), brilho(162, 34, 13)],
  colecao: [festa('#3a8fc4', [OURO, BRANCO, '#a8e08a']), p('M44 62l16-24h22l10 24zM156 62l-16-24h-22l-10 24z', '#5d6378') + p('M34 124l12-66h46v66zM166 124l-12-66h-46v66z', ESCURO) + r(84, 70, 32, 26, 6, '#5d6378') + c(62, 130, 36, ESCURO) + c(138, 130, 36, ESCURO) + c(62, 130, 26, '#8adcf5') + c(138, 130, 26, '#8adcf5'), pata(62, 126, .68, '#1f6b8f') + pata(138, 126, .68, '#1f6b8f') + l('M44 122q4-10 12-13M120 122q4-10 12-13', BRANCO, 5)],
  'mes-cheio': [festa('#8f1d4a', [OURO, '#ff9dc0', BRANCO]), p('M100 56C76 38 46 38 20 46v104c26-8 56-8 80 10 24-18 54-18 80-10V46c-26-8-56-8-80 10z', '#fff3d6') + p('M97 56h6v104h-6z', '#d9b98a') + r(34, 62, 24, 30, 4, '#5cc0ee') + r(64, 62, 24, 30, 4, '#7ccf6a') + r(34, 100, 24, 30, 4, '#ff8a2b') + r(64, 100, 24, 30, 4, '#ff7aa8') + r(112, 62, 24, 30, 4, OURO) + r(142, 62, 24, 30, 4, VERM) + r(112, 100, 24, 30, 4, '#8a4ab0') + r(142, 100, 24, 30, 4, '#2f9a5b'), [[46, 78], [76, 78], [46, 116], [76, 116], [124, 78], [154, 78], [124, 116], [154, 116]].map(([x, y]) => pata(x, y - 2, .36, BRANCO)).join('') + brilho(168, 28, 14)],
  dono: [festa('#4a1f8a', [OURO, '#ff7aa8', '#5cc0ee']), p('M36 134h128l10 36H26z', VERM) + p('M36 134h128l3 10H33z', OURO2) + coroa(100, 132, 1.5), c(100, 116, 8, VERM) + c(74, 112, 6, '#5cc0ee') + c(126, 112, 6, '#5cc0ee') + brilho(44, 34, 13) + brilho(164, 28, 11)],
};

const pasta = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'public', 'img', 'conquistas');
mkdirSync(pasta, { recursive: true });
const ids = CONQUISTAS.filter(x => !x.jogo).map(x => x.id), arquivo = Object.fromEntries(ids.map(x => [x, `${x}.svg`])), sobra = Object.keys(DESENHOS).filter(d => !ids.includes(d)), falta = ids.filter(i => !DESENHOS[i]);
if (sobra.length || falta.length) throw new Error(`desenhos a mais: ${sobra}; faltando: ${falta}`);
for (const f of readdirSync(pasta)) if (f.endsWith('.svg') && !Object.values(arquivo).includes(f)) rmSync(join(pasta, f));
let peso = 0;
for (const [id, [fundo, corpo, solto = '']] of Object.entries(DESENHOS)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 200 200"><defs><g id="m">${corpo}</g></defs>${fundo}<g stroke="#fff" stroke-width="11" stroke-linejoin="round"><use xlink:href="#m"/></g><use xlink:href="#m"/>${solto}</svg>\n`;
  if (/NaN|undefined/.test(svg)) throw new Error(`numero quebrado em ${id}`);
  peso += svg.length; writeFileSync(join(pasta, arquivo[id]), svg);
}
console.log(`ok  ${ids.length} cartas, ${Math.round(peso / 1024)} KB`);
