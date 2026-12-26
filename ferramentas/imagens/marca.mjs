// Refaz docs/marca/: as versoes do logo, do simbolo, do icone e do mascote, em SVG e PNG, e a previa com cores e letras. Rode quando a marca mudar.
//   node ferramentas/imagens/marca.mjs     (precisa do Chrome)
// Parte do que o site usa (public/img/logo.svg, public/icone.svg e public/img/caramelo.svg); nada e desenhado aqui.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), pasta = join(raiz, 'docs/marca'), ler = p => readFileSync(join(raiz, p), 'utf8').trim();
const escuro = ler('public/img/logo.svg'), icone = ler('public/icone.svg'), mascote = ler('public/img/caramelo.svg');
const trocar = (t, ...pares) => pares.reduce((s, [a, b]) => { if (!s.includes(a)) throw new Error(`O desenho mudou: nao achei ${a}`); return s.replaceAll(a, b); }, t);
const claro = trocar(escuro, ['stroke="#ffffff"', 'stroke="#2b0f3a"'], ['fill="#ffc933"', 'fill="#f2a233"']);
// Uma cor so: olhos e focinho viram furos no rosto, para funcionar em carimbo, bordado e impressao em preto.
const rosto = escuro.match(/<g transform="(translate\([^"]*)">(.*?<\/g>)<\/g>/s), [cara, , nariz] = [...rosto[2].matchAll(/ d="([^"]+)"/g)].map(m => m[1]);
const olhos = [...rosto[2].matchAll(/cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"/g)].map(([, x, y, r]) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`).join('');
const umaCor = trocar(escuro.replace(rosto[0], `<path fill="#000" fill-rule="evenodd" transform="${rosto[1]}" d="${cara}${olhos}${nariz}"/>`), ['#ffffff', '#000'], ['#ff5a7d', '#000']);
const simbolo = trocar(icone, ['<rect width="64" height="64" rx="15" fill="#2b0f3a"/>', ''], ['viewBox="0 0 64 64"', 'viewBox="6 3 52 52"']);
const artes = { 'logo-fundo-escuro': [escuro, 1600], 'logo-fundo-claro': [claro, 1600], 'logo-uma-cor': [umaCor, 1600], simbolo: [simbolo, 1024], icone: [icone, 1024], mascote: [mascote, 1024] };
mkdirSync(pasta, { recursive: true });

const largura = (svg, w) => svg.replace('<svg', `<svg width="${w}"`), fonte = f => `data:font/woff2;base64,${readFileSync(join(raiz, 'node_modules/@fontsource-variable', f)).toString('base64')}`;
const nav = await chromium.launch({ channel: 'chrome' });
async function foto(html, w, h, nome, omitBackground = false) {
  const p = await nav.newPage({ viewport: { width: w, height: h } });
  await p.setContent(`<style>*{margin:0;box-sizing:border-box}svg{display:block}</style>${html}`); await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: join(pasta, nome), omitBackground }); await p.close();
}
const altura = (svg, w) => { const [, , a, b] = svg.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number); return Math.round(w * b / a); };
const cores = [['Jabuticaba', '#1c0b28'], ['Uva', '#7a3fa6'], ['Ipê', '#ffc933'], ['Goiaba', '#d41f4c'], ['Lilás', '#f1e8f7']];
const uma = (svg, w) => `<div>${largura(svg, w)}</div>`;
await Promise.all([
  ...Object.entries(artes).map(([nome, [svg, w]]) => { writeFileSync(join(pasta, `${nome}.svg`), svg + '\n'); return foto(largura(svg, w), w, altura(svg, w), `${nome}.png`, true); }),
  foto(`<style>@font-face{font-family:Rubik;src:url(${fonte('rubik/files/rubik-latin-wght-normal.woff2')});font-weight:300 900}@font-face{font-family:Atkinson;src:url(${fonte('atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-normal.woff2')});font-weight:200 800}
body{width:1600px;font-family:Rubik;background:#fff;color:#2b0f3a}section{display:flex;align-items:center;justify-content:space-around;padding:0 70px}.e{height:300px;background:#1c0b28}.c{height:240px;background:#f1e8f7}.b{height:200px}
.p{height:210px;padding:0;align-items:stretch}.p div{flex:1;padding:26px 28px;font-weight:700;font-size:28px;display:flex;flex-direction:column;justify-content:flex-end}.p small{font-weight:500;font-size:22px;margin-top:4px}
.l{height:230px;background:#1c0b28;color:#fff;justify-content:space-between}.l b{display:block;font-weight:800;font-size:68px;letter-spacing:-.03em}.l i{font-style:normal;color:#ffd25c}.l p{font-family:Atkinson;font-size:32px;line-height:1.4;width:640px;color:#e6dcee}.l small{font-size:22px;color:#c4b5d0}</style>
<section class="e">${uma(escuro, 760)}${uma(mascote, 236)}</section><section class="c">${uma(claro, 620)}${uma(simbolo, 150)}</section>
<section class="b">${uma(umaCor, 420)}${[128, 64, 32, 16].map(t => uma(icone, t)).join('')}</section>
<section class="p">${cores.map(([n, c], i) => `<div style="background:${c};color:${[0, 1, 3].includes(i) ? '#fff' : '#2b0f3a'}">${n}<small>${c}</small></div>`).join('')}</section>
<section class="l"><div><b>Jogue <i>com amigos</i></b><small>Rubik: títulos, botões e menus</small></div><div><p>Textos longos usam uma letra feita para facilitar a leitura.</p><small>Atkinson Hyperlegible Next: textos do site</small></div></section>`, 1600, 1180, 'previa.png'),
]);
await nav.close(); console.log(`docs/marca: ${Object.keys(artes).length} artes em SVG e PNG, e a previa`);
