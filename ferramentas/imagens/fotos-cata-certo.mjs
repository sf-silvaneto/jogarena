// Refaz as imagens do jogo Cata-Certo, tiradas do proprio jogo: as do carregamento e as do portal.
//   node ferramentas/montar/construir-cata-certo.mjs --dev && node ferramentas/imagens/fotos-cata-certo.mjs        (com um pedaco do nome no fim, refaz so essas)
// Escolha a cena que mostra o jogo no melhor momento. As cenas da pagina (960x640) entram na mesma lista.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { acabar } from './acabamento.mjs';
import { capaDe, escreverCapa } from './capa-de-link.mjs';
import { abrirCata, cenaDoCata } from './lancar-cata-certo.mjs';
import { abrirTeste, raiz } from '../testar/jogo-de-teste.mjs';

const { nav, base, fechar } = await abrirTeste('cata-certo'), img = 'public/img', jogo = 'jogos/cata-certo';
// pasta, nome, largura, altura, cena
const ESTEIRA = { seg: 14 }, CHEIA = { seg: 42, solta: 4 };
const fotos = [
  [jogo, 'carga.webp', 1600, 900, ESTEIRA], [jogo, 'carga-celular.webp', 800, 1200, ESTEIRA],
  [img, 'cata-certo-figurinha.webp', 1000, 750, CHEIA], [img, 'cata-certo-arte.webp', 1600, 900, CHEIA], [img, 'cata-certo-arte-grande.webp', 2560, 1440, CHEIA], [img, 'cata-certo-arte-celular.webp', 1200, 1200, CHEIA],
  [img, 'cata-certo-esteira.webp', 960, 640, ESTEIRA], [img, 'cata-certo-fardos.webp', 960, 640, CHEIA], [img, 'cata-certo-turnos.webp', 960, 640, null],
  [img, 'capa-cata-certo-link-3.jpg', 1200, 630, CHEIA],
].filter(([, nome]) => !process.argv[2] || nome.includes(process.argv[2]));
try {
  const uma = async ([pasta, nome, width, height, cena]) => {
    const p = await nav.newPage({ viewport: { width, height } }), onde = join(raiz, pasta, nome);
    if (cena) {
      await abrirCata(p, base); await p.evaluate(cenaDoCata, cena);
      await p.evaluate(() => { document.querySelectorAll('#hud,#tela,#aviso-tempo,#recado,#hudL,#pausar,#route,#loupe').forEach(e => { e.style.visibility = 'hidden'; }); });
    } else { // o quadro de turnos, aberto na abertura
      await p.goto(base); await p.locator('#op-turnos').click({ timeout: 180000 }); await p.waitForTimeout(6000);
    }
    if (nome.endsWith('.jpg')) { await escreverCapa(p, capaDe('cata-certo')); await p.screenshot({ path: onde, type: 'jpeg', quality: 84 }); }
    else writeFileSync(onde, await acabar(nav, (await p.screenshot()).toString('base64'), 'cata-certo', [width, height]));
    await p.close();
  };
  for (let i = 0; i < fotos.length; i += 2) await Promise.all(fotos.slice(i, i + 2).map(uma));
} finally { await fechar(); }
