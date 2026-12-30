// Refaz as imagens do jogo Basquete no Terraço, tiradas do proprio jogo: as do carregamento e as do portal.
//   node ferramentas/montar/construir-basquete-no-terraco.mjs --dev && node ferramentas/imagens/fotos-basquete-no-terraco.mjs        (com um pedaco do nome no fim, refaz so essas)
// Escolha a cena que mostra o jogo no melhor momento. As cenas da pagina (960x640) entram na mesma lista.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { acabar } from './acabamento.mjs';
import { capaDe, escreverCapa } from './capa-de-link.mjs';
import { carregarRascunho } from '../rascunhos.mjs';
import { abrirTeste, raiz } from '../testar/jogo-de-teste.mjs';

await carregarRascunho('basquete-no-terraco');
const { nav, base, fechar } = await abrirTeste('basquete-no-terraco'), img = 'public/img', jogo = 'jogos/basquete-no-terraco';
// pasta, nome, largura, altura, segundos de jogo antes da foto
const fotos = [
  [jogo, 'carga.webp', 1600, 900, 12], [jogo, 'carga-celular.webp', 800, 1200, 12],
  [img, 'basquete-no-terraco-figurinha.webp', 1000, 750, 20], [img, 'basquete-no-terraco-arte.webp', 1600, 900, 20], [img, 'basquete-no-terraco-arte-grande.webp', 2560, 1440, 20], [img, 'basquete-no-terraco-arte-celular.webp', 1200, 1200, 20],
  [img, 'capa-basquete-no-terraco-link-3.jpg', 1200, 630, 20],
].filter(([, nome]) => !process.argv[2] || nome.includes(process.argv[2]));
try {
  await Promise.all(fotos.map(async ([pasta, nome, width, height, seg]) => {
    const p = await nav.newPage({ viewport: { width, height } }), onde = join(raiz, pasta, nome);
    await p.goto(base + '#manual&dia=1'); await p.locator('#jogar').click({ timeout: 60000 });
    await p.evaluate(s => { __jogo.robo(s); __jogo.desenhar(); document.querySelectorAll('#hud,#tela,#toque,#aviso-tempo').forEach(e => { e.style.visibility = 'hidden'; }); }, seg);
    if (nome.endsWith('.jpg')) { await escreverCapa(p, capaDe('basquete-no-terraco')); await p.screenshot({ path: onde, type: 'jpeg', quality: 84 }); }
    else {
      const png = (await p.screenshot()).toString('base64');
      writeFileSync(onde, await acabar(nav, png, 'basquete-no-terraco', [width, height]));
    }
    await p.close();
  }));
} finally { await fechar(); }
