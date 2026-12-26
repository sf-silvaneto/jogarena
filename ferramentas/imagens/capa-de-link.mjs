// O texto por cima das imagens de link dos jogos (1200 x 630): logo, nome e convite, iguais nos quatro.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MONTAGEM } from '../../jogos/cadastro.ts';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const fonte = readFileSync(join(raiz, 'node_modules/@fontsource-variable/rubik/files/rubik-latin-wght-normal.woff2')).toString('base64');
const logo = readFileSync(join(raiz, 'public/img/logo.svg'), 'utf8').replace('<svg', '<svg width="250" style="display:block"');

/** O que a capa de um jogo diz, de jogos/cadastro.ts. */
export const capaDe = id => ({ cor: MONTAGEM[id].cor, ...MONTAGEM[id].capa });
/** `cor`: a cor escura do jogo, em seis letras hexadecimais. */
export const escreverCapa = (pagina, { nome, frase, cor }) => pagina.evaluate(async ({ nome, frase, cor, fonte, logo }) => {
  document.fonts.add(await new FontFace('Capa', `url(data:font/woff2;base64,${fonte})`, { weight: '300 900' }).load());
  const d = document.createElement('div');
  d.style.cssText = `position:fixed;inset:0;z-index:99;box-sizing:border-box;padding:56px 60px;background:linear-gradient(90deg,${cor}f2 18%,${cor}b8 40%,${cor}00 66%);color:#fff;font:500 35px/1.3 Capa;text-align:left`;
  d.innerHTML = `${logo}<b style="position:absolute;left:60px;bottom:206px;font:800 92px/1 Capa;letter-spacing:-.035em">${nome}</b><p style="position:absolute;left:60px;top:448px;margin:0;width:12.5em">${frase}</p>`;
  document.body.append(d);
}, { nome, frase, cor, fonte, logo });
