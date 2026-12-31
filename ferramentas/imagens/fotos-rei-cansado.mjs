// Refaz as imagens do jogo Rei Cansado, tiradas do proprio jogo: as do carregamento e as do portal.
//   node ferramentas/montar/construir-rei-cansado.mjs --dev && node ferramentas/imagens/fotos-rei-cansado.mjs        (com um pedaco do nome no fim, refaz so essas)
// Escolha a cena que mostra o jogo no melhor momento. As cenas da pagina (960x640) entram na mesma lista.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { acabar } from './acabamento.mjs';
import { capaDe, escreverCapa } from './capa-de-link.mjs';
import { abrirRei, cenaDoRei } from './lancar-rei-cansado.mjs';
import { carregarRascunho } from '../rascunhos.mjs';
import { abrirTeste, raiz } from '../testar/jogo-de-teste.mjs';

await carregarRascunho('rei-cansado').catch(() => {}); // depois de entrar no cadastro, nao ha mais rascunho
const { nav, base, fechar } = await abrirTeste('rei-cansado'), img = 'public/img', jogo = 'jogos/rei-cansado';
// pasta, nome, largura, altura, cena
const ABERTURA = { n: 12 }, JOGO = { n: 14, marca: 'f3' }, DESAFIO = { modo: 'desafios', resolve: 1 }, MATE = { linha: 'louco', n: 4 };
const fotos = [
  [jogo, 'carga.webp', 1600, 900, ABERTURA], [jogo, 'carga-celular.webp', 800, 1200, ABERTURA],
  [img, 'rei-cansado-figurinha.webp', 1000, 750, JOGO], [img, 'rei-cansado-arte.webp', 1600, 900, JOGO], [img, 'rei-cansado-arte-grande.webp', 2560, 1440, JOGO], [img, 'rei-cansado-arte-celular.webp', 1200, 1200, JOGO],
  [img, 'rei-cansado-desafio.webp', 960, 640, DESAFIO], [img, 'rei-cansado-partida.webp', 960, 640, JOGO], [img, 'rei-cansado-mate.webp', 960, 640, MATE],
  [img, 'capa-rei-cansado-link-3.jpg', 1200, 630, JOGO],
].filter(([, nome]) => !process.argv[2] || nome.includes(process.argv[2]));
try {
  const uma = async ([pasta, nome, width, height, cena]) => {
    const p = await nav.newPage({ viewport: { width, height } }), onde = join(raiz, pasta, nome);
    await abrirRei(p, base); await p.evaluate(cenaDoRei, cena);
    if (nome.endsWith('.jpg')) { await escreverCapa(p, capaDe('rei-cansado')); await p.screenshot({ path: onde, type: 'jpeg', quality: 84 }); }
    else writeFileSync(onde, await acabar(nav, (await p.screenshot()).toString('base64'), 'rei-cansado', [width, height]));
    await p.close();
  };
  for (let i = 0; i < fotos.length; i += 2) await Promise.all(fotos.slice(i, i + 2).map(uma));
} finally { await fechar(); }
