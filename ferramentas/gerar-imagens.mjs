// Refaz os icones (a partir de public/icone.svg) e as imagens de link compartilhado. Rode so quando a marca mudar.
//   node ferramentas/gerar-imagens.mjs     (precisa do Chrome)
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..'), img = n => join(raiz, 'public', 'img', n);
const b64 = (f, t) => `data:${t};base64,${readFileSync(f).toString('base64')}`;
const nav = await chromium.launch({ channel: 'chrome' });
async function foto(html, w, h, path, extra = {}) {
  const p = await nav.newPage({ viewport: { width: w, height: h } });
  await p.setContent(`<style>*{margin:0;box-sizing:border-box}svg{display:block}</style>${html}`);
  await p.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map(i => i.decode())); });
  await p.screenshot({ path, ...extra });
  await p.close();
}
const icone = readFileSync(join(raiz, 'public', 'icone.svg'), 'utf8'), quadrado = icone.replace('rx="15" ', '');
const largura = (svg, w) => svg.replace('<svg', `<svg width="${w}"`);
const fonte = b64(join(raiz, 'node_modules/@fontsource/londrina-solid/files/londrina-solid-latin-900-normal.woff2'), 'font/woff2');
const artes = ['capa-celular', 'vale-gelado', 'brejo-sombrio', 'rio-de-lava'].map(a => `<div style="background-image:url(${b64(img(a + '.webp'), 'image/webp')})"></div>`).join('');
await Promise.all([
  foto(largura(quadrado, 180), 180, 180, img('icone-180.png')),
  foto(largura(icone, 192), 192, 192, img('icone-192.png'), { omitBackground: true }),
  foto(largura(icone, 512), 512, 512, img('icone-512.png'), { omitBackground: true }),
  // Android corta as bordas deste: o desenho fica menor, no centro.
  foto(largura(quadrado.replace(/<g transform="[^"]*">/, '<g transform="translate(9.7 9.9) scale(.24)">'), 512), 512, 512, img('icone-inteiro-512.png')),
  foto(`<style>@font-face{font-family:L;src:url(${fonte})}body{width:1200px;height:630px;overflow:hidden;background:#ffc933;color:#2b0f3a;font-family:L;position:relative}
.t{position:absolute;left:70px;top:52px;font-size:150px;line-height:.9}.s{position:absolute;left:74px;top:204px;font-size:44px}.c{position:absolute;right:80px;top:42px;width:270px}
.f{position:absolute;left:50px;right:50px;top:305px;bottom:-30px;background:#fff;border-radius:28px;padding:24px;display:flex;gap:22px}.f div{flex:1;border:7px solid #fff;border-radius:18px;box-shadow:0 6px 16px #2b0f3a66;background-size:cover;background-position:60% 40%}</style>
<p class="t">jogarena</p><p class="s">Jogos grátis em português</p><img class="c" src="${b64(img('caramelo.svg'), 'image/svg+xml')}"><div class="f">${artes}</div>`, 1200, 630, img('capa-jogarena.jpg'), { type: 'jpeg', quality: 84 }),
  foto(`<img src="${b64(join(raiz, 'public/capa-brasa.jpg'), 'image/jpeg')}" style="width:1200px;height:630px;object-fit:cover;object-position:50% 20%">`, 1200, 630, img('capa-brasa-link.jpg'), { type: 'jpeg', quality: 80 }),
]);
await nav.close();
