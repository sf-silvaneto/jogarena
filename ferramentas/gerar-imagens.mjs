// Refaz os icones (a partir de public/icone.svg), o logo dos links (public/img/logo.svg) e as imagens de link compartilhado. Rode so quando a marca mudar.
//   node ferramentas/gerar-imagens.mjs     (precisa do Chrome)
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { escreverCapa } from './capa-de-link.mjs';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..'), img = n => join(raiz, 'public', 'img', n);
const b64 = (f, t) => `data:${t};base64,${readFileSync(f).toString('base64')}`;
const nav = await chromium.launch({ channel: 'chrome' });
async function foto(html, w, h, path, extra = {}, capa) {
  const p = await nav.newPage({ viewport: { width: w, height: h } });
  await p.setContent(`<style>*{margin:0;box-sizing:border-box}svg{display:block}</style>${html}`);
  await p.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map(i => i.decode())); });
  if (capa) await escreverCapa(p, capa);
  await p.screenshot({ path, ...extra });
  await p.close();
}
const icone = readFileSync(join(raiz, 'public', 'icone.svg'), 'utf8'), quadrado = icone.replace('rx="15" ', '');
const largura = (svg, w) => svg.replace('<svg', `<svg width="${w}"`);
const fonte = b64(join(raiz, 'node_modules/@fontsource-variable/rubik/files/rubik-latin-wght-normal.woff2'), 'font/woff2');
await Promise.all([
  foto(largura(quadrado, 180), 180, 180, img('icone-180.png')),
  foto(largura(icone, 192), 192, 192, img('icone-192.png'), { omitBackground: true }),
  foto(largura(icone, 512), 512, 512, img('icone-512.png'), { omitBackground: true }),
  // Android corta as bordas deste: o desenho fica menor, no centro.
  foto(largura(quadrado.replace(/<g transform="[^"]*">/, '<g transform="translate(8.6 9.3) scale(.73)">'), 512), 512, 512, img('icone-inteiro-512.png')),
  foto(`<style>@font-face{font-family:L;src:url(${fonte});font-weight:300 900}body{width:1200px;height:630px;overflow:hidden;background:linear-gradient(100deg,#1c0b28 30%,#5b2a82);color:#fff;font-family:L;font-weight:800;letter-spacing:-.03em;position:relative}
.m{position:absolute;left:70px;top:62px;width:400px}.t{position:absolute;left:70px;top:206px;font-size:78px;line-height:1.02}.c{position:absolute;left:112px;bottom:0;width:206px}
.f{position:absolute;right:56px;top:88px;width:560px;height:454px;border:12px solid #fff;border-radius:22px;box-shadow:0 14px 34px -8px #2b0f3a99;transform:rotate(2deg);object-fit:cover;object-position:42% 12%}</style>
<p class="m">${largura(readFileSync(img('logo.svg'), 'utf8'), 400)}</p><p class="t">Desafie<br>seus amigos</p><img class="c" src="${b64(img('caramelo.svg'), 'image/svg+xml')}"><img class="f" src="${b64(img('brasa-figurinha.webp'), 'image/webp')}">`, 1200, 630, img('capa-jogarena-2.jpg'), { type: 'jpeg', quality: 84 }),
  foto(`<style>body{background:#1c0b28}</style><img src="${b64(join(raiz, 'public/capa-brasa.jpg'), 'image/jpeg')}" style="width:1200px;height:630px;object-fit:cover;object-position:50% 20%;transform:translateX(200px);mask-image:linear-gradient(90deg,#0000,#000 30%)">`, 1200, 630, img('capa-brasa-link-2.jpg'), { type: 'jpeg', quality: 80 }, { nome: 'Defenda<br>o Fogo', frase: 'Construa torres e passe a onda dos amigos', cor: '#1c0b28' }),
]);
await nav.close();
