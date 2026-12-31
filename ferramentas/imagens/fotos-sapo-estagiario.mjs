// Refaz as imagens do jogo Sapo Estagiário, tiradas do proprio jogo: as do carregamento e as do portal.
//   node ferramentas/montar/construir-sapo-estagiario.mjs --dev && node ferramentas/imagens/fotos-sapo-estagiario.mjs        (com um pedaco do nome no fim, refaz so essas)
// Escolha a cena que mostra o jogo no melhor momento. As cenas da pagina (960x640) entram na mesma lista.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { acabar } from './acabamento.mjs';
import { capaDe, escreverCapa } from './capa-de-link.mjs';
import { abrirSapo, cenaDoSapo } from './lancar-sapo-estagiario.mjs';
import { abrirTeste, raiz } from '../testar/jogo-de-teste.mjs';

const { nav, base, fechar } = await abrirTeste('sapo-estagiario'), img = 'public/img', jogo = 'jogos/sapo-estagiario';
// pasta, nome, largura, altura, cena
const PE = { altura: 1.2 }, LINGUA = { altura: 24.6, x: 4.4, lingua: .35 }, ALTO = { altura: 80, x: -1.6, lingua: .35, lado: -1 };
const fotos = [
  [jogo, 'carga.webp', 1600, 900, LINGUA], [jogo, 'carga-celular.webp', 800, 1200, LINGUA],
  [img, 'sapo-estagiario-figurinha.webp', 1000, 750, LINGUA], [img, 'sapo-estagiario-arte.webp', 1600, 900, LINGUA], [img, 'sapo-estagiario-arte-grande.webp', 2560, 1440, LINGUA], [img, 'sapo-estagiario-arte-celular.webp', 1200, 1200, LINGUA],
  [img, 'sapo-estagiario-vale.webp', 960, 640, PE], [img, 'sapo-estagiario-lingua.webp', 960, 640, LINGUA], [img, 'sapo-estagiario-alto.webp', 960, 640, ALTO],
  [img, 'capa-sapo-estagiario-link-3.jpg', 1200, 630, LINGUA],
].filter(([, nome]) => !process.argv[2] || nome.includes(process.argv[2]));
try {
  const uma = async ([pasta, nome, width, height, cena]) => {
    const p = await nav.newPage({ viewport: { width, height } }), onde = join(raiz, pasta, nome);
    await abrirSapo(p, base); await p.evaluate(cenaDoSapo, cena);
    await p.evaluate(() => { document.querySelectorAll('#hud,#tela,#aviso-tempo,#fala').forEach(e => { e.style.visibility = 'hidden'; }); });
    if (nome.endsWith('.jpg')) { await escreverCapa(p, capaDe('sapo-estagiario')); await p.screenshot({ path: onde, type: 'jpeg', quality: 84 }); }
    else writeFileSync(onde, await acabar(nav, (await p.screenshot()).toString('base64'), 'sapo-estagiario', [width, height]));
    await p.close();
  };
  for (let i = 0; i < fotos.length; i += 2) await Promise.all(fotos.slice(i, i + 2).map(uma));
} finally { await fechar(); }
