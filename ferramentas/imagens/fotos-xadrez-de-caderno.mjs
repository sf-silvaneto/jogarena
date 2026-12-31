// Refaz as imagens do jogo Xadrez de Caderno, tiradas do proprio jogo: as do carregamento e as do portal.
//   node ferramentas/montar/construir-xadrez-de-caderno.mjs --dev && node ferramentas/imagens/fotos-xadrez-de-caderno.mjs        (com um pedaco do nome no fim, refaz so essas)
// Escolha a cena que mostra o jogo no melhor momento. As cenas da pagina (960x640) entram na mesma lista.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { acabar } from './acabamento.mjs';
import { capaDe, escreverCapa } from './capa-de-link.mjs';
import { abrirXadrez, cenaDoXadrez } from './lancar-xadrez-de-caderno.mjs';
import { carregarRascunho } from '../rascunhos.mjs';
import { abrirTeste, raiz } from '../testar/jogo-de-teste.mjs';

await carregarRascunho('xadrez-de-caderno').catch(() => {}); // depois de entrar no cadastro, nao ha mais rascunho
const { nav, base, fechar } = await abrirTeste('xadrez-de-caderno'), img = 'public/img', jogo = 'jogos/xadrez-de-caderno';
// pasta, nome, largura, altura, cena
const ABERTURA = { n: 12 }, JOGO = { n: 18, marca: [2, 0] }, CHINES = { modo: 'xiangqi', linha: 'chines', n: 10, marca: [2, 2] }, PROBLEMA = { modo: 'problemas', resolve: 2 };
const fotos = [
  [jogo, 'carga.webp', 1600, 900, ABERTURA], [jogo, 'carga-celular.webp', 800, 1200, ABERTURA],
  [img, 'xadrez-de-caderno-figurinha.webp', 1000, 750, JOGO], [img, 'xadrez-de-caderno-arte.webp', 1600, 900, JOGO], [img, 'xadrez-de-caderno-arte-grande.webp', 2560, 1440, JOGO], [img, 'xadrez-de-caderno-arte-celular.webp', 1200, 1200, JOGO],
  [img, 'xadrez-de-caderno-problema.webp', 960, 640, PROBLEMA], [img, 'xadrez-de-caderno-partida.webp', 960, 640, JOGO], [img, 'xadrez-de-caderno-chines.webp', 960, 640, CHINES],
  [img, 'capa-xadrez-de-caderno-link-3.jpg', 1200, 630, JOGO],
].filter(([, nome]) => !process.argv[2] || nome.includes(process.argv[2]));
try {
  const uma = async ([pasta, nome, width, height, cena]) => {
    const p = await nav.newPage({ viewport: { width, height } }), onde = join(raiz, pasta, nome);
    await abrirXadrez(p, base); await p.evaluate(cenaDoXadrez, cena);
    if (nome.endsWith('.jpg')) { await escreverCapa(p, capaDe('xadrez-de-caderno')); await p.screenshot({ path: onde, type: 'jpeg', quality: 84 }); }
    else writeFileSync(onde, await acabar(nav, (await p.screenshot()).toString('base64'), 'xadrez-de-caderno', [width, height]));
    await p.close();
  };
  for (let i = 0; i < fotos.length; i += 2) await Promise.all(fotos.slice(i, i + 2).map(uma));
} finally { await fechar(); }
